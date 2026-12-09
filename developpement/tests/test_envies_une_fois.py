"""Réponse à une envie proposée, et « Une seule fois » (lot P3-h) : CA12 à CA14."""

from __future__ import annotations

from typing import Any

import pytest

from custom_components.kanban_familial.changements import Publication
from custom_components.kanban_familial.const import EtatEnvie, TypeMouvement
from custom_components.kanban_familial.manager import KanbanManager
from custom_components.kanban_familial.models import Ticket

from .common import appeler_action, disponible, donner_etoiles, mouvements, reserve
from .conftest import Kanban

pytestmark = pytest.mark.usefixtures("langue_fr")


@pytest.fixture
async def tableau(kanban: Kanban) -> Kanban:
    """Le tableau de test ; Enfant 1 et Enfant 2 ont 10 étoiles."""
    await donner_etoiles(kanban.manager, "enfant_1", 10)
    await donner_etoiles(kanban.manager, "enfant_2", 10)
    return kanban


async def _proposee(manager: KanbanManager, *, une_seule_fois: bool) -> str:
    envie = await manager.async_creer_envie_proposee(
        "Choisir le film", "🎬", 3, une_seule_fois=une_seule_fois
    )
    return envie.id


async def _demander(
    manager: KanbanManager, envie_id: str, enfant: str = "enfant_1"
) -> Ticket:
    ticket, _ = await manager.async_proposer_envie(
        enfant, None, None, "quotidien", envie_proposee_id=envie_id
    )
    return ticket


def _ecouter(manager: KanbanManager) -> list[Publication]:
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    return recues


def _resume(publication: Publication) -> list[tuple[str, str]]:
    return [(c.collection.value, c.action.value) for c in publication.changements]


def _debite(manager: KanbanManager, ticket_id: str, prix: int) -> None:
    ticket = manager.ticket(ticket_id)
    assert ticket.envie is not None
    assert ticket.envie.etat == EtatEnvie.DEBITEE
    assert mouvements(manager, ticket_id)[-1].type == TypeMouvement.DEBIT
    assert mouvements(manager, ticket_id)[-1].reserve == -prix


# ---------------------------------------------------------------------------
# « Oui » : par toutes les voies, dans la même publication que le débit
# ---------------------------------------------------------------------------


async def _valider_ws(kanban: Kanban, ticket_id: str) -> None:
    parent = await kanban.client("parent_admin")
    version = kanban.manager.ticket(ticket_id).version
    await parent.ok("ticket/valider", ticket_id=ticket_id, version=version)


async def _glisser_ws(kanban: Kanban, ticket_id: str) -> None:
    parent = await kanban.client("parent_admin")
    version = kanban.manager.ticket(ticket_id).version
    await parent.ok(
        "ticket/deplacer", ticket_id=ticket_id, version=version, statut="a_faire"
    )


async def _action(kanban: Kanban, ticket_id: str) -> None:
    await appeler_action(
        kanban.hass, "move_ticket", ticket_id=ticket_id, statut="a_faire"
    )


@pytest.mark.parametrize("repondre", [_valider_ws, _glisser_ws, _action])
async def test_oui_retire_l_envie_une_seule_fois(
    tableau: Kanban, repondre: Any
) -> None:
    """CA13 : « Oui » (bouton, glisser, action HA) débite le prix figé et
    archive l'envie « Une seule fois » dans la même publication."""
    manager = tableau.manager
    envie_id = await _proposee(manager, une_seule_fois=True)
    ticket = await _demander(manager, envie_id)
    recues = _ecouter(manager)
    await repondre(tableau, ticket.id)
    _debite(manager, ticket.id, 3)
    assert (disponible(manager, "enfant_1"), reserve(manager, "enfant_1")) == (7, 0)
    sortie = manager.envie_proposee(envie_id)
    assert (sortie.archive, sortie.version) == (True, 2)
    (publication,) = recues
    assert _resume(publication) == [
        ("ticket", "modifie"),
        ("envie_proposee", "modifie"),
        ("etoiles", "modifie"),
    ]
    assert publication.changements[1].objet is sortie


async def test_oui_garde_l_envie_sans_la_case(tableau: Kanban) -> None:
    """CA13 : sans « Une seule fois », l'envie reste dans la liste."""
    manager = tableau.manager
    envie_id = await _proposee(manager, une_seule_fois=False)
    ticket = await _demander(manager, envie_id)
    recues = _ecouter(manager)
    await _valider_ws(tableau, ticket.id)
    _debite(manager, ticket.id, 3)
    assert not manager.envie_proposee(envie_id).archive
    assert manager.envie_proposee(envie_id).version == 1
    assert _resume(recues[0]) == [("ticket", "modifie"), ("etoiles", "modifie")]


async def test_pas_maintenant_rembourse_et_garde_l_envie(tableau: Kanban) -> None:
    """CA13 : « Pas maintenant » rembourse ; l'envie reste, même cochée."""
    manager = tableau.manager
    envie_id = await _proposee(manager, une_seule_fois=True)
    ticket = await _demander(manager, envie_id)
    parent = await tableau.client("parent_admin")
    await parent.ok("ticket/ecarter", ticket_id=ticket.id, version=ticket.version)
    assert manager.ticket(ticket.id).envie.etat == EtatEnvie.REMBOURSEE
    assert (disponible(manager, "enfant_1"), reserve(manager, "enfant_1")) == (10, 0)
    assert not manager.envie_proposee(envie_id).archive


async def test_case_cochee_apres_la_demande(tableau: Kanban) -> None:
    """Q2 : c'est la valeur de la case au moment du « Oui » qui compte."""
    manager = tableau.manager
    envie_id = await _proposee(manager, une_seule_fois=False)
    ticket = await _demander(manager, envie_id)
    await manager.async_modifier_envie_proposee(envie_id, une_seule_fois=True)
    await _valider_ws(tableau, ticket.id)
    assert manager.envie_proposee(envie_id).archive
    # Et l'inverse : décochée après la demande, elle reste.
    autre = await _proposee(manager, une_seule_fois=True)
    ticket = await _demander(manager, autre)
    await manager.async_modifier_envie_proposee(autre, une_seule_fois=False)
    await _valider_ws(tableau, ticket.id)
    assert not manager.envie_proposee(autre).archive


async def test_envie_deja_retiree_ou_absente(tableau: Kanban) -> None:
    """CA12 : une envie retirée (ou absente, après un retour arrière) pendant
    l'attente : « Oui » débite le prix figé, sans autre changement."""
    manager = tableau.manager
    envie_id = await _proposee(manager, une_seule_fois=True)
    ticket = await _demander(manager, envie_id)
    retiree = await manager.async_archiver_envie_proposee(envie_id)
    recues = _ecouter(manager)
    await _valider_ws(tableau, ticket.id)
    _debite(manager, ticket.id, 3)
    assert manager.envie_proposee(envie_id) is retiree
    assert _resume(recues[0]) == [("ticket", "modifie"), ("etoiles", "modifie")]
    # Absente : supprimée du fichier à la main (ou retour arrière).
    autre = await _proposee(manager, une_seule_fois=True)
    ticket = await _demander(manager, autre, "enfant_2")
    del manager._envies_proposees[autre]
    await _valider_ws(tableau, ticket.id)
    _debite(manager, ticket.id, 3)


async def test_envie_modifiee_pendant_l_attente(tableau: Kanban) -> None:
    """CA12 : modifier l'envie (titre, picto, prix) ne change pas la demande ;
    « Oui » débite le prix réservé."""
    manager = tableau.manager
    envie_id = await _proposee(manager, une_seule_fois=False)
    ticket = await _demander(manager, envie_id)
    await manager.async_modifier_envie_proposee(
        envie_id, titre="Choisir deux films", picto="📺", prix=9
    )
    demande = manager.ticket(ticket.id)
    assert (demande.titre, demande.picto, demande.envie.prix) == (
        "Choisir le film",
        "🎬",
        3,
    )
    assert demande.version == ticket.version
    await _valider_ws(tableau, ticket.id)
    _debite(manager, ticket.id, 3)
    assert disponible(manager, "enfant_1") == 7


async def test_deux_enfants_une_seule_fois(tableau: Kanban) -> None:
    """CA14 : deux demandes en attente ; le « Oui » au premier retire l'envie ;
    la seconde peut encore recevoir « Oui » ou « Pas maintenant »."""
    manager = tableau.manager
    envie_id = await _proposee(manager, une_seule_fois=True)
    premiere = await _demander(manager, envie_id, "enfant_1")
    seconde = await _demander(manager, envie_id, "enfant_2")
    assert reserve(manager, "enfant_2") == 3
    await _valider_ws(tableau, premiere.id)
    assert manager.envie_proposee(envie_id).archive
    assert manager.ticket(seconde.id).envie.etat == EtatEnvie.RESERVEE
    recues = _ecouter(manager)
    await _valider_ws(tableau, seconde.id)
    _debite(manager, seconde.id, 3)
    assert disponible(manager, "enfant_2") == 7
    # L'envie, déjà retirée, n'est pas touchée une seconde fois.
    assert manager.envie_proposee(envie_id).version == 2
    assert _resume(recues[0]) == [("ticket", "modifie"), ("etoiles", "modifie")]


async def test_deux_enfants_pas_maintenant_au_second(tableau: Kanban) -> None:
    """CA14 : après le « Oui » au premier, « Pas maintenant » au second
    rembourse."""
    manager = tableau.manager
    envie_id = await _proposee(manager, une_seule_fois=True)
    premiere = await _demander(manager, envie_id, "enfant_1")
    seconde = await _demander(manager, envie_id, "enfant_2")
    await _valider_ws(tableau, premiere.id)
    await manager.async_archiver_ticket(seconde.id, ecarter=True)
    assert (disponible(manager, "enfant_2"), reserve(manager, "enfant_2")) == (10, 0)


async def test_une_envie_ecrite_n_a_pas_d_effet(tableau: Kanban) -> None:
    """CA15 : une envie écrite (``proposee`` nul) ne touche à aucune envie
    proposée quand elle est accordée."""
    manager = tableau.manager
    await _proposee(manager, une_seule_fois=True)
    ticket, _ = await manager.async_proposer_envie(
        "enfant_1", "Une glace", "🍦", "quotidien"
    )
    avant = [e.as_dict() for e in manager.envies_proposees()]
    await _valider_ws(tableau, ticket.id)
    assert [e.as_dict() for e in manager.envies_proposees()] == avant


async def test_modifier_une_envie_reservee_sans_quitter_idees(tableau: Kanban) -> None:
    """4.4 : une écriture qui ne fait pas quitter Idées (titre changé par un
    parent) ne retire pas l'envie."""
    manager = tableau.manager
    envie_id = await _proposee(manager, une_seule_fois=True)
    ticket = await _demander(manager, envie_id)
    await manager.async_modifier_ticket(
        ticket.id, description="Le film du vendredi soir"
    )
    assert not manager.envie_proposee(envie_id).archive


async def test_evenement_unique_vu_par_la_tablette(tableau: Kanban) -> None:
    """CA13 : la tablette reçoit, dans le même événement, le ticket validé et
    l'envie retirée comme supprimée."""
    manager = tableau.manager
    envie_id = await _proposee(manager, une_seule_fois=True)
    ticket = await _demander(manager, envie_id)
    tablette = await tableau.client("tablette")
    abonnement, _ = await tablette.abonner()
    await _valider_ws(tableau, ticket.id)
    (evenement,) = await tablette.evenements_en_attente(abonnement)
    changements: list[dict[str, Any]] = evenement["changements"]
    assert [(c["collection"], c["action"]) for c in changements] == [
        ("ticket", "modifie"),
        ("envie_proposee", "supprime"),
        ("etoiles", "modifie"),
    ]
    assert changements[1]["id"] == envie_id
    assert changements[1]["objet"] is None
