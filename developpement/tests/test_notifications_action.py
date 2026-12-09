"""Bouton « Valider » d'une notification (lot P3-g, 3.7) : CA20.

L'app Companion renvoie ``mobile_app_notification_action`` avec le compte
qui l'a enregistrée dans le contexte (vérification H1). Le Kanban écoute cet
événement et valide si l'utilisateur est un parent (ou une automatisation)
et si le jeton désigne toujours la même attente.
"""

from __future__ import annotations

import logging
from typing import Any

from homeassistant.core import Context, Event
import pytest

from custom_components.kanban_familial.const import EVENEMENT_ACTION_NOTIF
from custom_components.kanban_familial.diffusion import CLE_DIFFUSION, Diffusion
from custom_components.kanban_familial.notifications import action_valider

from .common import disponible, en_attente_de, finir, origine_enfant
from .conftest import Kanban

MSG_REFUS = "bouton « Valider » d'une notification refusé"


@pytest.fixture
async def attente(kanban: Kanban) -> tuple[str, str]:
    """(ticket, jeton) d'un coup de main d'Enfant 1 qui attend."""
    ticket = await en_attente_de(kanban.manager, "enfant_1", "Plier le linge")
    assert ticket.verification is not None
    return ticket.id, ticket.verification.id


async def _appuyer(
    kanban: Kanban, action: Any, compte: str | None = None, user_id: str | None = None
) -> None:
    if compte is not None:
        user_id = kanban.utilisateurs[compte].id
    kanban.hass.bus.async_fire(
        EVENEMENT_ACTION_NOTIF, {"action": action}, context=Context(user_id=user_id)
    )
    await kanban.hass.async_block_till_done()


def _attend(kanban: Kanban, ticket_id: str) -> bool:
    verification = kanban.manager.ticket(ticket_id).verification
    return verification is not None and verification.a_verifier


@pytest.mark.parametrize("compte", ["parent_admin", "parent", "admin", None])
async def test_parent_ou_automatisation_valide(
    kanban: Kanban, attente: tuple[str, str], compte: str | None
) -> None:
    """CA20 : le téléphone d'un parent (ou une automatisation) valide."""
    ticket_id, jeton = attente
    await _appuyer(kanban, action_valider(ticket_id, jeton), compte)
    assert not _attend(kanban, ticket_id)
    assert disponible(kanban.manager, "enfant_1") == 1


async def test_auteur_de_la_validation(
    kanban: Kanban, attente: tuple[str, str]
) -> None:
    """Le geste est celui de Parent A : il apparaît dans le journal des étoiles."""
    ticket_id, jeton = attente
    await _appuyer(kanban, action_valider(ticket_id, jeton), "parent_admin")
    (gain,) = kanban.manager.journal_etoiles(["enfant_1"], limite=1)
    assert (gain.ticket_id, gain.par) == (ticket_id, "parent_a")


@pytest.mark.parametrize(
    ("compte", "user_id"),
    [
        ("enfant_lie", None),
        ("tablette", None),
        ("invite", None),
        (None, "compte_supprime"),
    ],
)
async def test_refuse_et_journalise(
    kanban: Kanban,
    attente: tuple[str, str],
    caplog: pytest.LogCaptureFixture,
    compte: str | None,
    user_id: str | None,
) -> None:
    """CA20 : un enfant, la tablette, un lecteur, un compte supprimé : rien, avertissement."""
    ticket_id, jeton = attente
    with caplog.at_level(logging.WARNING):
        await _appuyer(kanban, action_valider(ticket_id, jeton), compte, user_id)
    assert _attend(kanban, ticket_id)
    assert disponible(kanban.manager, "enfant_1") == 0
    assert MSG_REFUS in caplog.text


async def test_jeton_perime(
    kanban: Kanban, attente: tuple[str, str], caplog: pytest.LogCaptureFixture
) -> None:
    """CA20 : un ancien bouton (attente refaite depuis) ne valide pas la nouvelle."""
    ticket_id, ancien = attente
    manager = kanban.manager
    await manager.async_verifier_coup_de_main(ticket_id, decision="pas_encore")
    nouveau = await finir(manager, ticket_id, origine_enfant("enfant_1"))
    assert nouveau.verification is not None and nouveau.verification.id != ancien
    with caplog.at_level(logging.WARNING):
        await _appuyer(kanban, action_valider(ticket_id, ancien), "parent_admin")
    assert _attend(kanban, ticket_id)
    assert MSG_REFUS in caplog.text


async def test_deja_tranche(
    kanban: Kanban, attente: tuple[str, str], caplog: pytest.LogCaptureFixture
) -> None:
    """Deux appuis (deux téléphones) : le second ne fait rien, sans erreur levée."""
    ticket_id, jeton = attente
    await _appuyer(kanban, action_valider(ticket_id, jeton), "parent_admin")
    with caplog.at_level(logging.WARNING):
        await _appuyer(kanban, action_valider(ticket_id, jeton), "parent")
    assert disponible(kanban.manager, "enfant_1") == 1
    assert MSG_REFUS in caplog.text


@pytest.mark.parametrize(
    "action", ["AUTRE_APPLI_ACTION", "KANBAN_FAMILIAL_VALIDER_", None, "URI"]
)
async def test_actions_etrangeres_ignorees(
    kanban: Kanban,
    attente: tuple[str, str],
    caplog: pytest.LogCaptureFixture,
    action: Any,
) -> None:
    """Le filtre du bus écarte les autres actions, sans journal."""
    ticket_id, _ = attente
    with caplog.at_level(logging.WARNING):
        await _appuyer(kanban, action, "parent_admin")
    assert _attend(kanban, ticket_id)
    assert MSG_REFUS not in caplog.text


async def test_appel_direct_mal_forme(kanban: Kanban, attente: tuple[str, str]) -> None:
    """Le gestionnaire relit l'action même si le filtre a été contourné."""
    diffusion: Diffusion = kanban.hass.data[CLE_DIFFUSION]
    await diffusion._async_sur_action(
        Event(EVENEMENT_ACTION_NOTIF, {"action": "autre"}, context=Context())
    )
    assert _attend(kanban, attente[0])


async def test_entree_inactive(kanban: Kanban, attente: tuple[str, str]) -> None:
    """Écouteurs retirés : l'appui n'a plus d'effet."""
    ticket_id, jeton = attente
    diffusion: Diffusion = kanban.hass.data[CLE_DIFFUSION]
    diffusion.arreter()
    await diffusion._async_sur_action(
        Event(
            EVENEMENT_ACTION_NOTIF,
            {"action": action_valider(ticket_id, jeton)},
            context=Context(user_id=kanban.utilisateurs["parent_admin"].id),
        )
    )
    assert _attend(kanban, ticket_id)


async def test_desabonne_au_dechargement(
    kanban: Kanban, attente: tuple[str, str]
) -> None:
    """CA20 : après le déchargement, plus aucun écouteur de l'événement."""
    hass = kanban.hass
    avant = hass.bus.async_listeners().get(EVENEMENT_ACTION_NOTIF, 0)
    assert avant >= 1
    assert await hass.config_entries.async_unload(kanban.entree.entry_id)
    await hass.async_block_till_done()
    assert hass.bus.async_listeners().get(EVENEMENT_ACTION_NOTIF, 0) == avant - 1
