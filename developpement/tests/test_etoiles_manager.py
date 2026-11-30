"""Étoiles côté gestionnaire (lot P3-b) : CA3 à CA6 et CA12.

Les gains et les retraits sont des conséquences des écritures de ticket,
calculées dans ``_async_ecrire_ticket``, par toutes les voies, dans la même
publication et la même sauvegarde.
"""

from __future__ import annotations

from typing import Any

from freezegun.api import FrozenDateTimeFactory
import pytest

from custom_components.kanban_familial.changements import Origine, Publication
from custom_components.kanban_familial.const import TypeMouvement
from custom_components.kanban_familial.exceptions import ConflitReference
from custom_components.kanban_familial.manager import KanbanManager

from .common import (
    LUNDI_10H,
    appeler_action,
    appeler_todo,
    cartes,
    coup_de_main,
    creer_regle,
    disponible,
    donner_etoiles,
    mouvements,
    reserve,
)
from .conftest import Kanban


def _ecouter(manager: KanbanManager) -> list[Publication]:
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    return recues


def _resume(publication: Publication) -> list[tuple[str, str | None]]:
    return [(c.collection.value, c.id) for c in publication.changements]


def _types(manager: KanbanManager, ticket_id: str) -> list[tuple[str, str, int]]:
    return [(m.membre, m.type.value, m.montant) for m in mouvements(manager, ticket_id)]


async def _faire(manager: KanbanManager, ticket_id: str, **origine: Any) -> None:
    await manager.async_modifier_ticket(ticket_id, statut="fait", **origine)


def _origine_parent(manager: KanbanManager) -> Origine:
    return Origine(utilisateur_id=None, membre_id="parent_a", profil="parent")


# ---------------------------------------------------------------------------
# CA3 : gain, par chacune des voies
# ---------------------------------------------------------------------------


async def test_gain_par_ticket_deplacer(kanban: Kanban) -> None:
    """CA3 : ticket/deplacer (l'enfant lui-même) : +1, cause fait, par l'enfant."""
    enfant = await kanban.client("enfant_lie")
    await enfant.ok("ticket/deplacer", **kanban.cible("e2"), statut="fait")
    (gain,) = mouvements(kanban.manager, kanban.tickets["e2"])
    assert (gain.membre, gain.type, gain.montant, gain.cause, gain.par) == (
        "enfant_2",
        TypeMouvement.GAIN,
        1,
        "fait",
        "enfant_2",
    )
    assert gain.titre == "Mettre la table"
    assert disponible(kanban.manager, "enfant_2") == 1


async def test_gain_par_ticket_modifier(kanban: Kanban) -> None:
    """CA3, CL4 : ticket/modifier par un parent : l'enfant gagne, par le parent."""
    parent = await kanban.client("parent_admin")
    await parent.ok("ticket/modifier", **kanban.cible("e1"), statut="fait")
    (gain,) = mouvements(kanban.manager, kanban.tickets["e1"])
    assert (gain.membre, gain.par) == ("enfant_1", "parent_a")
    assert disponible(kanban.manager, "enfant_1") == 1


async def test_gain_idee_validee_directement_en_fait(kanban: Kanban) -> None:
    """CA3 : une idée d'enfant passée directement en Fait par un parent prend la
    nature du projet (coup de main) et rapporte une étoile."""
    parent = await kanban.client("parent_admin")
    await parent.ok("ticket/deplacer", **kanban.cible("idee_e1"), statut="fait")
    ticket = kanban.manager.ticket(kanban.tickets["idee_e1"])
    assert ticket.nature == "coup_de_main"
    assert _types(kanban.manager, ticket.id) == [("enfant_1", "gain", 1)]


async def test_valider_ne_rapporte_rien_avant_fait(kanban: Kanban) -> None:
    """CA3 : valider une idée (À faire) ne rapporte rien ; la finir, oui."""
    parent = await kanban.client("parent_admin")
    await parent.ok("ticket/valider", **kanban.cible("idee_e1"))
    assert mouvements(kanban.manager) == []
    await parent.ok("ticket/deplacer", **kanban.cible("idee_e1"), statut="fait")
    assert disponible(kanban.manager, "enfant_1") == 1


async def test_gain_par_case_todo(kanban: Kanban) -> None:
    """CA3 : la case d'une liste todo cochée par un parent."""
    await appeler_todo(
        kanban.hass,
        "update_item",
        "todo.kanban_maison",
        kanban.utilisateurs["parent"],
        item=kanban.tickets["e1"],
        status="completed",
    )
    (gain,) = mouvements(kanban.manager, kanban.tickets["e1"])
    assert (gain.membre, gain.par) == ("enfant_1", "parent_b")


async def test_gain_par_action_move_ticket(kanban: Kanban) -> None:
    """CA3, 3.3.1 : une automatisation (système) fait gagner, sans auteur."""
    await appeler_action(
        kanban.hass, "move_ticket", ticket_id=kanban.tickets["e1"], statut="fait"
    )
    (gain,) = mouvements(kanban.manager, kanban.tickets["e1"])
    assert (gain.membre, gain.par) == ("enfant_1", None)


async def test_rien_pour_obligatoire_parent_groupe_non_pris(
    kanban: Kanban,
) -> None:
    """CA3 : tâche obligatoire, parent assigné, ticket de groupe non pris : rien."""
    manager = kanban.manager
    obligatoire = await coup_de_main(manager, "enfant_1", nature="obligatoire")
    parent = await coup_de_main(manager, "parent_a")
    await _faire(manager, obligatoire.id)
    await _faire(manager, parent.id)
    await _faire(manager, kanban.tickets["groupe_enfants"])
    assert mouvements(manager) == []


async def test_ensemble(manager: KanbanManager, famille: dict[str, Any]) -> None:
    """CA3 : à plusieurs, chaque enfant gagne +1, pas le parent assigné avec eux."""
    ticket = await manager.async_creer_ticket(
        "Ranger le garage", "maison", assignes=["enfant_1", "parent_a", "enfant_2"]
    )
    await _faire(manager, ticket.id)
    assert _types(manager, ticket.id) == [
        ("enfant_1", "gain", 1),
        ("enfant_2", "gain", 1),
    ]


async def test_reglage_desactive_gele_les_etoiles(
    manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """CA3, 3.1.3 : étoiles en pause, rien ne bouge ; à la reprise, rien n'est
    rattrapé, et le ticket n'ayant jamais été crédité, sa sortie ne retire rien."""
    ticket = await coup_de_main(manager, "enfant_1")
    await manager.async_modifier_reglages(etoiles_actives=False)
    await _faire(manager, ticket.id)
    assert mouvements(manager) == []
    await manager.async_modifier_reglages(etoiles_actives=True)
    assert mouvements(manager) == []
    await manager.async_modifier_ticket(ticket.id, statut="en_cours")
    assert mouvements(manager) == []
    # Refait, il rapporte son étoile.
    await _faire(manager, ticket.id)
    assert disponible(manager, "enfant_1") == 1
    # Crédité puis mis en pause : sortir de Fait ne retire rien non plus.
    await manager.async_modifier_reglages(etoiles_actives=False)
    await manager.async_modifier_ticket(ticket.id, statut="en_cours")
    assert disponible(manager, "enfant_1") == 1


async def test_enfant_archive_ne_gagne_ni_ne_perd(
    manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """CA12, CL6 : un enfant archivé garde ses étoiles, n'en gagne ni n'en perd."""
    ticket = await coup_de_main(manager, "enfant_1")
    await _faire(manager, ticket.id)
    obligatoire = await coup_de_main(manager, "enfant_1", nature="obligatoire")
    await _faire(manager, obligatoire.id)
    await manager.async_archiver_membre("enfant_1")
    assert disponible(manager, "enfant_1") == 1
    # Un parent change la nature d'un ticket fait de l'enfant archivé : rien.
    await manager.async_modifier_ticket(obligatoire.id, nature="coup_de_main")
    await manager.async_modifier_ticket(ticket.id, nature="obligatoire")
    await manager.async_modifier_ticket(ticket.id, statut="en_cours")
    assert disponible(manager, "enfant_1") == 1
    assert len(mouvements(manager)) == 1
    # Réactivé, il garde ses comptes.
    await manager.async_archiver_membre("enfant_1", False)
    assert manager.compte_etoiles("enfant_1").disponible == 1


async def test_enfant_passe_parent(
    manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """CL7 : un enfant passé parent garde ses étoiles et n'en gagne plus."""
    ticket = await coup_de_main(manager, "enfant_1")
    await _faire(manager, ticket.id)
    await manager.async_modifier_membre("enfant_1", role="parent")
    autre = await coup_de_main(manager, "enfant_1", titre="Arroser")
    await _faire(manager, autre.id)
    await manager.async_modifier_ticket(ticket.id, statut="en_cours")
    assert disponible(manager, "enfant_1") == 1
    assert "enfant_1" in manager.ids_a_etoiles()


# ---------------------------------------------------------------------------
# CA4 : retour de Fait et plancher
# ---------------------------------------------------------------------------


async def test_sortie_de_fait_retire_une_etoile(
    manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """CA4 : sortir de Fait retire 1 (cause sortie_fait)."""
    ticket = await coup_de_main(manager, "enfant_1")
    await _faire(manager, ticket.id)
    await manager.async_modifier_ticket(ticket.id, statut="en_cours", origine=None)
    assert _types(manager, ticket.id) == [
        ("enfant_1", "gain", 1),
        ("enfant_1", "retrait", -1),
    ]
    assert mouvements(manager, ticket.id)[1].cause == "sortie_fait"
    assert disponible(manager, "enfant_1") == 0


async def test_plancher_et_reserve_intact(
    manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """CA4 : tout réservé : retrait à 0 (plancher), réservé inchangé ; refaire ne
    rapporte rien, vingt allers-retours ne changent rien."""
    await manager.async_modifier_reglages(prix_envie=1)
    ticket = await coup_de_main(manager, "enfant_1")
    await _faire(manager, ticket.id)
    await manager.async_proposer_envie("enfant_1", "Choisir le film", "🎬", "maison")
    assert (disponible(manager, "enfant_1"), reserve(manager, "enfant_1")) == (0, 1)
    await manager.async_modifier_ticket(ticket.id, statut="en_cours")
    retrait = mouvements(manager, ticket.id)[-1]
    assert (retrait.type, retrait.montant, retrait.plancher) == (
        TypeMouvement.RETRAIT,
        0,
        True,
    )
    assert (disponible(manager, "enfant_1"), reserve(manager, "enfant_1")) == (0, 1)
    for _ in range(20):
        await _faire(manager, ticket.id)
        await manager.async_modifier_ticket(ticket.id, statut="en_cours")
    assert (disponible(manager, "enfant_1"), reserve(manager, "enfant_1")) == (0, 1)
    assert [m.type for m in mouvements(manager, ticket.id)].count(
        TypeMouvement.GAIN
    ) == 1


async def test_ticket_fait_avant_le_lot(
    manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """CA4, CL1 : un ticket déjà fait (aucun crédit) sorti de Fait : rien ;
    remis en Fait, il est refait : +1."""
    ticket = await manager.async_creer_ticket(
        "Ranger", "maison", assignes=["enfant_1"], statut="fait"
    )
    assert mouvements(manager) == []
    await donner_etoiles(manager, "enfant_1", 3)
    await manager.async_modifier_ticket(ticket.id, statut="a_faire")
    assert mouvements(manager, ticket.id) == []
    assert disponible(manager, "enfant_1") == 3
    await _faire(manager, ticket.id)
    assert disponible(manager, "enfant_1") == 4


# ---------------------------------------------------------------------------
# CA5 : changement après coup
# ---------------------------------------------------------------------------


async def test_nature_changee_apres_coup(
    manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """CA5 : obligatoire -> coup de main sur un ticket fait : +1 (cause nature,
    par le parent) ; l'inverse : -1."""
    ticket = await coup_de_main(manager, "enfant_1", nature="obligatoire")
    await _faire(manager, ticket.id)
    origine = _origine_parent(manager)
    await manager.async_modifier_ticket(
        ticket.id, nature="coup_de_main", origine=origine
    )
    (gain,) = mouvements(manager, ticket.id)
    assert (gain.type, gain.cause, gain.par) == (
        TypeMouvement.GAIN,
        "nature",
        "parent_a",
    )
    await manager.async_modifier_ticket(
        ticket.id, nature="obligatoire", origine=origine
    )
    retrait = mouvements(manager, ticket.id)[-1]
    assert (retrait.type, retrait.montant, retrait.cause) == (
        TypeMouvement.RETRAIT,
        -1,
        "nature",
    )


async def test_assignes_changes_apres_coup(
    manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """CA5 : Enfant 1 remplacé par Enfant 2 sur un ticket fait : -1 et +1."""
    ticket = await coup_de_main(manager, "enfant_1")
    await _faire(manager, ticket.id)
    await manager.async_modifier_ticket(ticket.id, assignes=["enfant_2"])
    assert _types(manager, ticket.id) == [
        ("enfant_1", "gain", 1),
        ("enfant_1", "retrait", -1),
        ("enfant_2", "gain", 1),
    ]
    assert {m.cause for m in mouvements(manager, ticket.id)[1:]} == {"assignes"}
    assert (disponible(manager, "enfant_1"), disponible(manager, "enfant_2")) == (0, 1)


async def test_archiver_ou_supprimer_un_ticket_fait_ne_retire_rien(
    manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """CA5 : archiver ou supprimer un ticket fait garde l'étoile ; désarchivé puis
    sorti de Fait, il retrouve son crédit et donne un retrait."""
    premier = await coup_de_main(manager, "enfant_1")
    second = await coup_de_main(manager, "enfant_1", titre="Arroser")
    await _faire(manager, premier.id)
    await _faire(manager, second.id)
    await manager.async_archiver_ticket(premier.id)
    await manager.async_supprimer_ticket(second.id)
    assert disponible(manager, "enfant_1") == 2
    await manager.async_archiver_ticket(premier.id, False)
    assert disponible(manager, "enfant_1") == 2
    await manager.async_modifier_ticket(premier.id, statut="en_cours")
    assert disponible(manager, "enfant_1") == 1
    # Le journal garde le titre du ticket supprimé.
    assert mouvements(manager, second.id)[0].titre == "Arroser"


# ---------------------------------------------------------------------------
# CA6 : atomicité, ordre du lot et récurrence
# ---------------------------------------------------------------------------


async def test_une_publication_une_sauvegarde(
    manager: KanbanManager,
    famille: dict[str, Any],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """CA6 : les étoiles sont dans la publication du ticket, après lui ; une
    seule sauvegarde."""
    ticket = await manager.async_creer_ticket(
        "Ranger", "maison", assignes=["enfant_1", "enfant_2"]
    )
    sauvegardes: list[Any] = []
    origine = manager._store.async_save

    async def compter(donnees: Any) -> None:
        sauvegardes.append(donnees)
        await origine(donnees)

    monkeypatch.setattr(manager._store, "async_save", compter)
    recues = _ecouter(manager)
    await _faire(manager, ticket.id)
    assert len(recues) == 1
    assert _resume(recues[0]) == [
        ("ticket", ticket.id),
        ("etoiles", "enfant_1"),
        ("etoiles", "enfant_2"),
    ]
    compte = recues[0].changements[1].objet
    assert (compte.disponible, compte.semaine) == (1, 1)
    assert [m.type for m in compte.mouvements] == [TypeMouvement.GAIN]
    assert len(sauvegardes) == 1
    assert len(sauvegardes[0]["mouvements_etoiles"]) == 2


async def test_rien_a_publier_sans_mouvement(
    manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """CA6 : une écriture sans étoile ne publie aucun changement etoiles."""
    ticket = await coup_de_main(manager, "enfant_1")
    recues = _ecouter(manager)
    await manager.async_modifier_ticket(ticket.id, titre="Autre")
    assert _resume(recues[0]) == [("ticket", ticket.id)]


@pytest.fixture
async def recurrence(kanban: Kanban, freezer: FrozenDateTimeFactory) -> KanbanManager:
    """Le tableau de test, le lundi 30/11/2026 à 10 h, à Paris."""
    await kanban.hass.config.async_set_time_zone("Europe/Paris")
    freezer.move_to(LUNDI_10H)
    return kanban.manager


async def test_recurrence_ensemble(recurrence: KanbanManager) -> None:
    """CA6 : une carte « ensemble » faite donne +1 à chaque enfant ; ordre du
    lot : ticket modifié, carte suivante créée, règle, étoiles."""
    manager = recurrence
    regle = await creer_regle(
        manager, qui={"mode": "ensemble", "membres": ["enfant_1", "enfant_2"]}
    )
    (carte,) = cartes(manager, regle.id)
    recues = _ecouter(manager)
    await _faire(manager, carte.id)
    (publication,) = recues
    assert [(c.collection.value, c.action.value) for c in publication.changements] == [
        ("ticket", "modifie"),
        ("ticket", "cree"),
        ("recurrence", "modifie"),
        ("etoiles", "modifie"),
        ("etoiles", "modifie"),
    ]
    assert (disponible(manager, "enfant_1"), disponible(manager, "enfant_2")) == (1, 1)
    # La carte générée ne rapporte rien à sa création.
    assert len(mouvements(manager)) == 2


async def test_recurrence_carte_sautee_et_remise(recurrence: KanbanManager) -> None:
    """CA6 : une carte sautée ne rapporte rien ; une carte remise de Fait à En
    cours perd son étoile, et la carte suivante reste."""
    manager = recurrence
    regle = await creer_regle(manager)
    (carte,) = cartes(manager, regle.id)
    await manager.async_archiver_ticket(carte.id)
    assert mouvements(manager) == []
    deuxieme = cartes(manager, regle.id)[1]
    assert deuxieme.assignes == ("enfant_2",)
    await _faire(manager, deuxieme.id)
    assert disponible(manager, "enfant_2") == 1
    assert len(cartes(manager, regle.id)) == 3
    await manager.async_modifier_ticket(deuxieme.id, statut="en_cours")
    assert disponible(manager, "enfant_2") == 0
    assert len(cartes(manager, regle.id)) == 3
    # Refaite (la paire n'est plus créditée) : une étoile, sans nouvelle carte.
    await _faire(manager, deuxieme.id)
    assert disponible(manager, "enfant_2") == 1
    assert len(cartes(manager, regle.id)) == 3


async def test_recurrence_premier_qui_la_prend(kanban: Kanban) -> None:
    """3.1.4 : « le premier » récompense l'enfant qui a pris la carte."""
    manager = kanban.manager
    regle = await creer_regle(
        manager,
        qui={"mode": "premier", "membres": []},
        modele={
            "titre": "Vider le lave-vaisselle",
            "projet": "maison",
            "groupe": "enfants",
        },
    )
    (carte,) = cartes(manager, regle.id)
    enfant = await kanban.client("enfant_lie")
    await enfant.ok(
        "ticket/prendre", ticket_id=carte.id, version=manager.ticket(carte.id).version
    )
    await enfant.ok(
        "ticket/deplacer",
        ticket_id=carte.id,
        version=manager.ticket(carte.id).version,
        statut="fait",
    )
    assert _types(manager, carte.id) == [("enfant_2", "gain", 1)]


# ---------------------------------------------------------------------------
# CA12 : historique d'un enfant
# ---------------------------------------------------------------------------


async def test_enfant_avec_etoiles_non_supprimable(
    manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """CA12 : un enfant qui a des mouvements ne se supprime pas ; on l'archive."""
    await donner_etoiles(manager, "enfant_2", 2)
    with pytest.raises(ConflitReference, match="mouvement\\(s\\) d'étoiles"):
        await manager.async_supprimer_membre("enfant_2")
    membre = await manager.async_archiver_membre("enfant_2")
    assert membre.archive
    assert manager.compte_etoiles("enfant_2").disponible == 2
    # Un enfant sans aucun mouvement se supprime toujours.
    await manager.async_supprimer_membre("enfant_1")
