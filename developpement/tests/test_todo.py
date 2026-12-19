"""Listes todo.kanban_<projet> (lot P2-a) : CA1, CA2, CA5 à CA7, CA9."""

from __future__ import annotations

from datetime import date
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.components.todo import (
    TodoItem,
    TodoItemStatus,
    TodoListEntityFeature as F,
)
from homeassistant.const import EVENT_STATE_CHANGED, EVENT_STATE_REPORTED
from homeassistant.core import Context, HomeAssistant, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import device_registry as dr, entity_registry as er
import pytest
from pytest_homeassistant.common import async_capture_events
from pytest_homeassistant.typing import WebSocketGenerator

from custom_components.kanban_familial.changements import Action, Publication
from custom_components.kanban_familial.const import DOMAIN

from .common import (
    appeler_methode_todo,
    appeler_todo,
    cartes,
    creer_regle,
    entite_todo,
    jeton,
)
from .conftest import Kanban

MAISON = "todo.kanban_maison"


def _items(hass: HomeAssistant, entity_id: str = MAISON) -> list[TodoItem]:
    return list(entite_todo(hass, entity_id).todo_items)


async def test_une_liste_par_projet_actif(kanban: Kanban) -> None:
    """CA1 : entity_id, unique_id, appareil, projet_id et état."""
    hass = kanban.hass
    registre = er.async_get(hass)
    appareils = dr.async_get(hass)
    (appareil,) = dr.async_entries_for_config_entry(appareils, kanban.entree.entry_id)
    assert (DOMAIN, "kanban") in appareil.identifiers
    for projet in ("quotidien", "maison", "vacances", "ecole"):
        entity_id = f"todo.kanban_{projet}"
        etat = hass.states.get(entity_id)
        assert etat is not None, entity_id
        assert etat.attributes["projet_id"] == projet
        entree = registre.async_get(entity_id)
        assert entree is not None
        assert entree.unique_id == f"projet_{projet}"
        assert entree.device_id == appareil.id
        assert entree.translation_key == "liste"
    # Maison : e1, e2, deux tickets de groupe et l'attente ; le fait est
    # completed, les deux idées sont absentes.
    assert hass.states.get(MAISON).state == "5"
    assert hass.states.get("todo.kanban_ecole").state == "0"
    assert hass.states.get(MAISON).attributes["friendly_name"] == "Kanban Maison"


async def test_contenu_et_fonctions(kanban: Kanban) -> None:
    """CA2 : contenu, ordre, fonctions déclarées (pas de déplacement)."""
    hass = kanban.hass
    items = _items(hass)
    assert [i.summary for i in items] == [
        "Ranger la chambre",
        "Mettre la table",
        "Vider le lave-vaisselle",
        "Payer la cantine",
        "Réparer le vélo",
        "Arroser",
    ]
    assert items[-1].status == TodoItemStatus.COMPLETED
    assert kanban.tickets["idee"] not in {i.uid for i in items}
    features = hass.states.get(MAISON).attributes["supported_features"]
    entite = entite_todo(hass, MAISON)
    assert features == entite.supported_features
    assert not features & F.MOVE_TODO_ITEM
    for fonction in (
        F.CREATE_TODO_ITEM,
        F.UPDATE_TODO_ITEM,
        F.DELETE_TODO_ITEM,
        F.SET_DUE_DATE_ON_ITEM,
        F.SET_DUE_DATETIME_ON_ITEM,
        F.SET_DESCRIPTION_ON_ITEM,
    ):
        assert features & fonction


async def test_get_items(kanban: Kanban) -> None:
    """CA2 : todo.get_items, filtré par statut."""
    reponse = await appeler_todo(
        kanban.hass,
        "get_items",
        MAISON,
        kanban.utilisateurs["invite"],
        reponse=True,
        status=["completed"],
    )
    assert [i["summary"] for i in reponse[MAISON]["items"]] == ["Arroser"]


async def test_deplacement_non_supporte(
    kanban: Kanban, hass_ws_client: WebSocketGenerator
) -> None:
    """CA2, CL3 : todo/item/move répond not_supported, rien ne bouge."""
    hass = kanban.hass
    ws = await hass_ws_client(
        hass, await jeton(hass, kanban.utilisateurs["parent_admin"])
    )
    avant = kanban.version("e2")
    await ws.send_json_auto_id(
        {"type": "todo/item/move", "entity_id": MAISON, "uid": kanban.tickets["e2"]}
    )
    reponse = await ws.receive_json()
    assert not reponse["success"]
    assert reponse["error"]["code"] == "not_supported"
    assert kanban.version("e2") == avant


async def test_ajout_par_un_parent(kanban: Kanban) -> None:
    """CA3 : à faire, description, échéance, cree_par = membre lié."""
    hass = kanban.hass
    await appeler_todo(
        hass,
        "add_item",
        MAISON,
        kanban.utilisateurs["parent_admin"],
        item="Réparer la porte",
        description="Charnière",
        due_date="2026-12-05",
    )
    ticket = next(t for t in kanban.manager.tickets() if t.titre == "Réparer la porte")
    assert ticket.statut == "a_faire"
    assert ticket.projet == "maison"
    assert ticket.description == "Charnière"
    assert ticket.echeance is not None
    assert ticket.echeance.as_dict() == {"date": "2026-12-05", "heure": None}
    assert ticket.cree_par == "parent_a"
    assert ticket.nature == "coup_de_main"
    assert hass.states.get(MAISON).state == "6"


async def test_cocher_decocher(kanban: Kanban) -> None:
    """CA4 : completed passe en Fait, needs_action repasse en À faire."""
    hass = kanban.hass
    parent = kanban.utilisateurs["parent_admin"]
    e1 = kanban.tickets["e1"]
    await appeler_todo(hass, "update_item", MAISON, parent, item=e1, status="completed")
    ticket = kanban.manager.ticket(e1)
    assert ticket.statut == "fait"
    assert ticket.fait_le is not None
    assert hass.states.get(MAISON).state == "4"
    await appeler_todo(
        hass, "update_item", MAISON, parent, item=e1, status="needs_action"
    )
    ticket = kanban.manager.ticket(e1)
    assert ticket.statut == "a_faire"
    assert ticket.fait_le is None


async def test_cocher_une_attente_vide_le_motif(kanban: Kanban) -> None:
    """CA4 : un ticket en attente coché passe en Fait, motif vidé."""
    attente = kanban.tickets["attente"]
    await appeler_todo(
        kanban.hass,
        "update_item",
        MAISON,
        kanban.utilisateurs["parent"],
        item=attente,
        status="completed",
    )
    ticket = kanban.manager.ticket(attente)
    assert (ticket.statut, ticket.attente) == ("fait", None)


async def test_needs_action_garde_la_colonne(kanban: Kanban) -> None:
    """CA4, CL6 : renommer un ticket en attente ne change pas sa colonne."""
    attente = kanban.tickets["attente"]
    await appeler_todo(
        kanban.hass,
        "update_item",
        MAISON,
        kanban.utilisateurs["parent_admin"],
        item=attente,
        rename="Réparer le vélo rouge",
        status="needs_action",
    )
    ticket = kanban.manager.ticket(attente)
    assert ticket.statut == "en_attente"
    assert ticket.attente is not None
    assert ticket.titre == "Réparer le vélo rouge"


async def test_modifier_une_version_une_publication(kanban: Kanban) -> None:
    """CA5 : renommer, description et échéance en un appel : une version de plus."""
    hass = kanban.hass
    recues: list[Publication] = []
    kanban.manager.ecouter(recues.append)
    e2 = kanban.tickets["e2"]
    avant = kanban.version("e2")
    await appeler_todo(
        hass,
        "update_item",
        MAISON,
        kanban.utilisateurs["parent_admin"],
        item=e2,
        rename="Mettre le couvert",
        description="Pour quatre",
        due_datetime="2026-12-05T18:30:45",
    )
    ticket = kanban.manager.ticket(e2)
    assert ticket.version == avant + 1
    assert len(recues) == 1
    assert ticket.titre == "Mettre le couvert"
    assert ticket.description == "Pour quatre"
    # Heure locale de HA (US/Pacific dans les tests), secondes tronquées.
    assert ticket.echeance.as_dict() == {"date": "2026-12-05", "heure": "18:30"}
    await appeler_todo(
        hass,
        "update_item",
        MAISON,
        kanban.utilisateurs["parent_admin"],
        item=e2,
        due_date=None,
        description=None,
    )
    ticket = kanban.manager.ticket(e2)
    assert ticket.echeance is None
    assert ticket.description == ""


async def test_retirer_archive_en_une_publication(kanban: Kanban) -> None:
    """CA6 : remove_item (plusieurs) archive en une publication, sans supprimer."""
    hass = kanban.hass
    recues: list[Publication] = []
    kanban.manager.ecouter(recues.append)
    ids = [kanban.tickets["e1"], kanban.tickets["e2"]]
    await appeler_todo(
        hass, "remove_item", MAISON, kanban.utilisateurs["parent_admin"], item=ids
    )
    assert len(recues) == 1
    assert [c.action for c in recues[0].changements] == [Action.ARCHIVE] * 2
    for ident in ids:
        assert kanban.manager.ticket(ident).archive_le is not None
    assert hass.states.get(MAISON).state == "3"


async def test_retirer_les_termines(kanban: Kanban) -> None:
    """CA6 : remove_completed_items archive les faits."""
    hass = kanban.hass
    await appeler_todo(
        hass, "remove_completed_items", MAISON, kanban.utilisateurs["admin"]
    )
    assert kanban.manager.ticket(kanban.tickets["fait_groupe"]).archive_le is not None
    assert all(i.status == TodoItemStatus.NEEDS_ACTION for i in _items(hass))


async def test_un_refus_et_rien_n_est_archive(kanban: Kanban) -> None:
    """CA6 : un seul ticket déjà archivé, et rien n'est archivé (méthode directe)."""
    manager = kanban.manager
    e1, e2 = kanban.tickets["e1"], kanban.tickets["e2"]
    await manager.async_archiver_ticket(e2)
    with pytest.raises(Exception, match="déjà archivé"):
        await manager.async_archiver_tickets([e1, e2])
    assert manager.ticket(e1).archive_le is None


@pytest.mark.parametrize("cle", ["idee", "archive", "autre_projet", "inconnu"])
async def test_element_hors_liste(kanban: Kanban, cle: str) -> None:
    """CA7 : idée, archivé, autre projet, uid inconnu : element_introuvable."""
    hass = kanban.hass
    manager = kanban.manager
    if cle == "archive":
        await manager.async_archiver_ticket(kanban.tickets["e2"])
        uid = kanban.tickets["e2"]
    elif cle == "autre_projet":
        uid = (await manager.async_creer_ticket("Cahier", "ecole")).id
    elif cle == "inconnu":
        uid = "inconnu"
    else:
        uid = kanban.tickets["idee"]
    avant = {t.id: t.version for t in manager.tickets()}

    # Par l'action : HA ne trouve pas l'élément dans la liste.
    with pytest.raises(ServiceValidationError):
        await appeler_todo(
            hass,
            "update_item",
            MAISON,
            kanban.utilisateurs["parent_admin"],
            item=uid,
            status="completed",
        )
    # En direct, avec le contexte d'un parent posé pour l'appel.
    entite = entite_todo(hass, MAISON)
    for appel in (
        lambda: entite.async_update_todo_item(
            TodoItem(uid=uid, summary="X", status=TodoItemStatus.COMPLETED)
        ),
        lambda: entite.async_delete_todo_items([uid]),
    ):
        contexte = Context(user_id=kanban.utilisateurs["parent_admin"].id)
        with pytest.raises(ServiceValidationError) as erreur:
            await appeler_methode_todo(entite, contexte, appel)
        assert erreur.value.translation_key == "element_introuvable"
    assert {t.id: t.version for t in manager.tickets()} == avant


async def test_temps_reel_et_changement_de_projet(kanban: Kanban) -> None:
    """CA9 : écriture du gestionnaire = éléments à jour ; changement de projet."""
    hass = kanban.hass
    manager = kanban.manager
    e1 = kanban.tickets["e1"]
    await manager.async_modifier_ticket(e1, titre="Ranger le bureau")
    assert _items(hass)[0].summary == "Ranger le bureau"
    await manager.async_modifier_ticket(e1, projet="ecole")
    assert e1 not in {i.uid for i in _items(hass)}
    assert [i.uid for i in _items(hass, "todo.kanban_ecole")] == [e1]
    assert hass.states.get(MAISON).state == "4"
    assert hass.states.get("todo.kanban_ecole").state == "1"


async def test_temps_reel_par_websocket(kanban: Kanban) -> None:
    """CA9 : une écriture WebSocket met la liste à jour."""
    client = await kanban.client("parent_admin")
    await client.ok("ticket/deplacer", **kanban.cible("e2"), statut="fait")
    item = next(i for i in _items(kanban.hass) if i.uid == kanban.tickets["e2"])
    assert item.status == TodoItemStatus.COMPLETED


async def test_pas_de_reecriture_sans_changement(kanban: Kanban) -> None:
    """CA9 : une écriture qui ne touche pas une liste ne réécrit pas son état."""
    hass = kanban.hass
    # Une écriture d'état sans changement visible donne state_reported.
    ecritures: list[list[Any]] = [async_capture_events(hass, EVENT_STATE_CHANGED), []]
    hass.bus.async_listen(
        EVENT_STATE_REPORTED,
        callback(lambda evenement: ecritures[1].append(evenement)),
        event_filter=callback(lambda _donnees: True),
    )

    def ecrits() -> set[str]:
        return {e.data["entity_id"] for liste in ecritures for e in liste}

    await kanban.manager.async_modifier_ticket(kanban.tickets["e1"], titre="Autre")
    await hass.async_block_till_done()
    assert MAISON in ecrits()
    assert "todo.kanban_ecole" not in ecrits()
    assert "calendar.kanban_echeances" not in ecrits()
    # Écriture sans effet visible (réglage) : aucune liste réécrite.
    for liste in ecritures:
        liste.clear()
    await kanban.manager.async_modifier_reglages(boite_a_idees=False)
    await hass.async_block_till_done()
    assert not {e for e in ecrits() if e.startswith("todo.")}


async def test_contexte_de_la_publication(kanban: Kanban) -> None:
    """CA9 : l'état écrit porte le contexte de la commande (journal)."""
    hass = kanban.hass
    parent = kanban.utilisateurs["parent_admin"]
    await appeler_todo(
        hass,
        "update_item",
        MAISON,
        parent,
        item=kanban.tickets["e1"],
        status="completed",
    )
    assert hass.states.get(MAISON).state == "4"
    assert hass.states.get(MAISON).context.user_id == parent.id


def _dates(items: list[TodoItem]) -> dict[str, Any]:
    return {i.summary: i.due for i in items}


async def test_echeance_dans_la_liste(kanban: Kanban) -> None:
    """CA2 : due en date ou en date-heure locale."""
    hass = kanban.hass
    await kanban.manager.async_modifier_ticket(
        kanban.tickets["e2"], echeance={"date": "2026-12-05"}
    )
    assert _dates(_items(hass))["Mettre la table"] == date(2026, 12, 5)


# ---------------------------------------------------------------------------
# P3-j : retrait d'une carte récurrente dépassée
# ---------------------------------------------------------------------------


async def test_carte_retiree_de_la_liste(
    kanban_poubelles: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """CA7 (P3-j) : la liste perd la carte retirée et gagne la suivante."""
    k = kanban_poubelles
    regle = await creer_regle(
        k.manager,
        regle="FREQ=DAILY",
        apparition="le_jour_meme",
        si_depassee="retirer",
        modele={"titre": "Fermer les volets", "projet": "maison"},
    )
    freezer.move_to("2026-12-01T00:00:00+01:00")
    await k.manager.async_faire_naitre_cartes(differer_annonce=True)
    await k.hass.async_block_till_done()
    retiree, suivante = cartes(k.manager, regle.id)
    uids = {item.uid for item in _items(k.hass)}
    assert retiree.id not in uids
    assert suivante.id in uids
