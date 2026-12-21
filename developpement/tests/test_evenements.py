"""Événements du bus (lot P2-b, 3.7) : CA11 et CA12."""

from __future__ import annotations

from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.components.todo import TodoItem
from homeassistant.core import Context, Event, HomeAssistant, callback
import pytest
from pytest_homeassistant.common import async_capture_events

from custom_components.kanban_familial.changements import (
    Action,
    Changement,
    Collection,
    Origine,
    Publication,
)
from custom_components.kanban_familial.const import (
    EVENEMENT_ARCHIVE,
    EVENEMENT_ASSIGNE,
    EVENEMENT_CREE,
    EVENEMENT_DEPLACE,
    EVENEMENT_RELANCE,
    EVENEMENTS,
)
from custom_components.kanban_familial.droits import acteur_systeme
from custom_components.kanban_familial.evenements import evenements_de

from .common import appeler_action, appeler_todo, cartes, creer_regle, entite_todo
from .conftest import Kanban

ORIGINE_PARENT = Origine(
    utilisateur_id="u1", membre_id="parent_a", profil="parent", contexte=Context()
)
ORIGINE_SYSTEME = Origine(utilisateur_id=None, membre_id=None, systeme=True)


@pytest.fixture
def bus(hass: HomeAssistant) -> list[Event[Any]]:
    """Tous les événements kanban_familial_ticket_*, dans l'ordre d'émission."""
    recus: list[Event[Any]] = []

    @callback
    def garder(event: Event[Any]) -> None:
        recus.append(event)

    for type_ in EVENEMENTS:
        hass.bus.async_listen(type_, garder)
    return recus


def _types(bus: list[Event[Any]]) -> list[str]:
    return [e.event_type for e in bus]


async def test_noms_courts() -> None:
    """CA11 : noms d'événements sous la limite de HA (64 caractères)."""
    assert EVENEMENTS == (
        "kanban_familial_ticket_created",
        "kanban_familial_ticket_moved",
        "kanban_familial_ticket_assigned",
        "kanban_familial_ticket_archived",
        "kanban_familial_ticket_reminder",
        # P3-g : étapes de la vérification d'un coup de main.
        "kanban_familial_ticket_review",
    )
    assert max(len(e) for e in EVENEMENTS) <= 31


async def test_created(
    hass: HomeAssistant, kanban: Kanban, bus: list[Event[Any]]
) -> None:
    """CA11 : création par un parent (WebSocket) : données communes et propres."""
    client = await kanban.client("parent_admin")
    resultat = await client.ok(
        "ticket/creer",
        titre="Réparer le vélo",
        projet="maison",
        description="Long texte",
        etiquettes=["atelier"],
        assignes=["parent_b"],
        groupe="parents",
    )
    await hass.async_block_till_done()
    assert _types(bus) == [EVENEMENT_CREE]
    assert bus[0].data == {
        "ticket_id": resultat["ticket"]["id"],
        "titre": "Réparer le vélo",
        "projet": "maison",
        "statut": "a_faire",
        "assignes": ["parent_b"],
        "groupe": "parents",
        "acteur": {
            "membre_id": "parent_a",
            "profil": "parent",
            "systeme": False,
            "ecran_partage": False,
        },
        # P3-n : nul hors d'un geste d'assistant.
        "via_assistant": None,
        "cree_par": "parent_a",
        "cree_par_systeme": False,
        # P3-a : nuls hors récurrence.
        "recurrence_id": None,
        "occurrence": None,
        # P3-e : nul hors modèle de tâche.
        "modele_id": None,
    }
    # Contexte de la commande : le journal attribue l'événement au compte.
    assert bus[0].context.user_id == kanban.utilisateurs["parent_admin"].id


async def test_moved_puis_assigned(
    hass: HomeAssistant, kanban: Kanban, bus: list[Event[Any]]
) -> None:
    """CA12 : une fiche qui change statut et assignés : moved puis assigned."""
    client = await kanban.client("parent")
    await client.ok(
        "ticket/modifier",
        **kanban.cible("e1"),
        statut="en_cours",
        assignes=["enfant_2"],
    )
    await hass.async_block_till_done()
    assert _types(bus) == [EVENEMENT_DEPLACE, EVENEMENT_ASSIGNE]
    deplace, assigne = (e.data for e in bus)
    assert deplace["ancien_statut"] == "a_faire"
    assert deplace["statut"] == "en_cours"
    assert assigne["anciens_assignes"] == ["enfant_1"]
    assert assigne["assignes"] == ["enfant_2"]
    assert assigne["ancien_groupe"] is None
    assert assigne["pris_par"] is None
    assert deplace["acteur"]["membre_id"] == "parent_b"
    assert "description" not in deplace and "etiquettes" not in deplace


async def test_prise_et_rendu(
    hass: HomeAssistant, kanban: Kanban, bus: list[Event[Any]]
) -> None:
    """CA12 : la prise et le rendu émettent assigned, avec pris_par."""
    client = await kanban.client("enfant_lie")
    await client.ok("ticket/prendre", **kanban.cible("groupe_enfants"))
    await client.ok("ticket/rendre", **kanban.cible("groupe_enfants"))
    await hass.async_block_till_done()
    assert _types(bus) == [EVENEMENT_ASSIGNE, EVENEMENT_ASSIGNE]
    assert bus[0].data["pris_par"] == "enfant_2"
    assert bus[0].data["assignes"] == ["enfant_2"]
    assert bus[1].data["pris_par"] is None
    assert bus[1].data["anciens_assignes"] == ["enfant_2"]
    assert bus[0].data["acteur"]["profil"] == "enfant"


async def test_tablette_au_nom_d_un_enfant(
    hass: HomeAssistant, kanban: Kanban, bus: list[Event[Any]]
) -> None:
    """CA11 : l'acteur porte l'enfant choisi et l'écran partagé."""
    client = await kanban.client("tablette")
    await client.ok(
        "ticket/deplacer", **kanban.cible("e1"), statut="fait", au_nom_de="enfant_1"
    )
    await hass.async_block_till_done()
    assert bus[0].data["acteur"] == {
        "membre_id": "enfant_1",
        "profil": "enfant",
        "systeme": False,
        "ecran_partage": True,
    }


async def test_assist_inconnu(
    hass: HomeAssistant, kanban: Kanban, bus: list[Event[Any]]
) -> None:
    """CA11 : un ajout sans contexte frais (Assist) : acteur inconnu, idée."""
    entite = entite_todo(hass, "todo.kanban_maison")
    await entite.async_create_todo_item(TodoItem(summary="Parc"))
    await hass.async_block_till_done()
    assert bus[0].data["acteur"]["profil"] == "inconnu"
    assert bus[0].data["statut"] == "idee"


async def test_reordonner_et_autres_collections(
    hass: HomeAssistant, kanban: Kanban, bus: list[Event[Any]]
) -> None:
    """CA12 : réordonner, désarchiver, supprimer, membres, projets, réglages : rien."""
    manager = kanban.manager
    client = await kanban.client("parent_admin")
    await client.ok(
        "ticket/deplacer", **kanban.cible("e1"), statut="a_faire", ordre=0.5
    )
    await client.ok("ticket/modifier", **kanban.cible("e1"), titre="Ranger vite")
    await manager.async_archiver_ticket(kanban.tickets["e2"])
    bus.clear()
    await manager.async_archiver_ticket(kanban.tickets["e2"], archive=False)
    await manager.async_supprimer_ticket(kanban.tickets["e2"])
    await manager.async_creer_membre("Enfant 3", "enfant", "#123456")
    await manager.async_modifier_projet("maison", nom="Logis")
    await manager.async_modifier_reglages(boite_a_idees=False)
    await hass.async_block_till_done()
    assert bus == []


async def test_archivage_de_plusieurs(
    hass: HomeAssistant, kanban: Kanban, bus: list[Event[Any]]
) -> None:
    """CA12 : archive_done de 3 tickets : 3 archived, avec l'acteur système."""
    manager = kanban.manager
    for titre in ("Un", "Deux"):
        await manager.async_creer_ticket(titre, "maison", statut="fait")
    bus.clear()
    await appeler_action(hass, "archive_done", jours=0)
    await hass.async_block_till_done()
    assert _types(bus) == [EVENEMENT_ARCHIVE] * 3
    assert {e.data["acteur"]["systeme"] for e in bus} == {True}
    assert len({e.data["ticket_id"] for e in bus}) == 3


async def test_todo_cocher(
    hass: HomeAssistant, kanban: Kanban, bus: list[Event[Any]]
) -> None:
    """CA12 : cocher une liste todo émet moved (vers fait)."""
    await appeler_todo(
        hass,
        "update_item",
        "todo.kanban_maison",
        kanban.utilisateurs["parent"],
        item=kanban.tickets["e1"],
        status="completed",
    )
    await hass.async_block_till_done()
    assert _types(bus) == [EVENEMENT_DEPLACE]
    assert bus[0].data["statut"] == "fait"


async def test_entites_a_jour(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA12 : quand l'événement arrive, le capteur de l'enfant est déjà à jour."""
    lus: list[str] = []

    @callback
    def lire(_event: Event[Any]) -> None:
        lus.append(hass.states.get("sensor.kanban_enfant_1_en_cours").state)

    hass.bus.async_listen(EVENEMENT_DEPLACE, lire)
    avant = hass.states.get("sensor.kanban_enfant_1_en_cours").state
    await appeler_action(
        hass, "move_ticket", ticket_id=kanban.tickets["e1"], statut="en_cours"
    )
    await hass.async_block_till_done()
    assert lus == [str(int(avant) + 1)]


async def test_rien_en_dechargement(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA12 : entrée déchargée : la diffusion n'émet plus rien."""
    manager = kanban.manager
    recus = async_capture_events(hass, EVENEMENT_CREE)
    assert await hass.config_entries.async_unload(kanban.entree.entry_id)
    await manager.async_creer_ticket("Après", "maison")
    await hass.async_block_till_done()
    assert recus == []


# ---------------------------------------------------------------------------
# Fonction pure
# ---------------------------------------------------------------------------


async def test_pur_origine_nulle_et_relance(kanban: Kanban) -> None:
    """CA11 : origine nulle (écriture interne) : acteur None ; relance : reminder."""
    manager = kanban.manager
    ticket = manager.ticket(kanban.tickets["attente"])
    publication = Publication(
        changements=(
            Changement(
                collection=Collection.TICKET,
                action=Action.CREE,
                id=ticket.id,
                objet=ticket,
            ),
        ),
        origine=None,
    )
    ((type_, donnees),) = evenements_de(publication)
    assert type_ == EVENEMENT_CREE
    assert donnees["acteur"] is None

    await manager.async_modifier_ticket(
        ticket.id, attente={"motif": "Pièce commandée", "relance_le": "2026-01-02"}
    )
    recus: list[Publication] = []
    manager.ecouter(recus.append)
    await manager.async_relancer_tickets(
        [ticket.id], origine=acteur_systeme().origine(Context())
    )
    ((type_, donnees),) = evenements_de(recus[0])
    assert type_ == EVENEMENT_RELANCE
    assert donnees["motif"] == "Pièce commandée"
    assert donnees["relance_le"] == "2026-01-02"
    assert donnees["acteur"]["systeme"] is True


async def test_pur_autres_collections() -> None:
    """CA12 : une publication sans ticket ne donne rien."""
    publication = Publication(
        changements=(
            Changement(collection=Collection.ECRANS, action=Action.MODIFIE, id=None),
        ),
        origine=ORIGINE_PARENT,
    )
    assert evenements_de(publication) == []


async def test_created_par_un_modele(
    hass: HomeAssistant, kanban: Kanban, bus: list[Event[Any]]
) -> None:
    """P3-e, CA10 : un ticket né d'un modèle porte ``modele_id``."""
    modele = await kanban.manager.async_creer_modele(
        {"titre": "Ranger son linge", "projet": "maison"},
        "chacun",
        membres=["enfant_1"],
    )
    client = await kanban.client("parent_admin")
    await client.ok("modele/appliquer", modele_id=modele.id)
    await hass.async_block_till_done()
    assert _types(bus) == [EVENEMENT_CREE]
    assert bus[0].data["modele_id"] == modele.id
    assert bus[0].data["assignes"] == ["enfant_1"]


# ---------------------------------------------------------------------------
# P3-j : retrait d'une carte récurrente dépassée
# ---------------------------------------------------------------------------


async def test_archived_porte_retiree(
    hass: HomeAssistant,
    kanban_poubelles: Kanban,
    bus: list[Event[Any]],
    freezer: FrozenDateTimeFactory,
) -> None:
    """CA23 : ``retiree`` est vrai pour un retrait automatique seulement ; les
    autres clés ne changent pas, et la suivante émet ``_created``."""
    manager = kanban_poubelles.manager
    regle = await creer_regle(
        manager, regle="FREQ=DAILY", apparition="le_jour_meme", si_depassee="retirer"
    )
    await hass.async_block_till_done()
    bus.clear()
    await manager.async_archiver_ticket(kanban_poubelles.tickets["e2"])
    freezer.move_to("2026-12-01T00:00:00+01:00")
    await manager.async_faire_naitre_cartes(
        differer_annonce=True, origine=ORIGINE_SYSTEME
    )
    await hass.async_block_till_done()
    assert _types(bus) == [EVENEMENT_ARCHIVE, EVENEMENT_ARCHIVE, EVENEMENT_CREE]
    a_la_main, retrait, creation = (e.data for e in bus)
    assert (a_la_main["retiree"], retrait["retiree"]) == (False, True)
    assert set(a_la_main) == set(retrait)
    assert "retiree" not in creation
    retiree, suivante = cartes(manager, regle.id)
    assert (retrait["ticket_id"], creation["ticket_id"]) == (retiree.id, suivante.id)
    assert retrait["acteur"]["systeme"] is True
