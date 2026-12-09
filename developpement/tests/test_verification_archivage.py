"""Archivage des faits et coups de main à vérifier (lot P3-g, 3.5) : CA13.

Le travail de 8 h et l'action ``archive_done`` sautent les tickets à
vérifier : les archiver abandonnerait l'étoile de l'enfant.
"""

from __future__ import annotations

from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from custom_components.kanban_familial.manager import KanbanManager
from custom_components.kanban_familial.projections import tickets_a_archiver

from .common import (
    MEMBRES_NEUTRES,
    MockConfigEntry,
    appeler_action,
    coup_de_main,
    finir,
    origine_enfant,
    soumettre,
)
from .test_travail import _aller, _utc, tableau  # noqa: F401  # fixture


async def _vieille_attente(
    manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> str:
    """Un coup de main d'Enfant 1 (soumis), fini le 20/11, toujours à vérifier."""
    for membre in MEMBRES_NEUTRES:
        await manager.async_creer_membre(**membre)
    await soumettre(manager, "enfant_1")
    maintenant = dt_util.utcnow()
    freezer.move_to(_utc("2026-11-20T10:00:00+00:00"))
    ticket = await coup_de_main(manager, "enfant_1", "Vider le lave-vaisselle")
    await finir(manager, ticket.id, origine_enfant("enfant_1"))
    freezer.move_to(maintenant)
    return ticket.id


async def test_travail_de_8h_saute_les_attentes(
    hass: HomeAssistant,
    tableau: tuple[MockConfigEntry, dict[str, str]],  # noqa: F811
    freezer: FrozenDateTimeFactory,
) -> None:
    """CA13 : le vieux fait ordinaire est archivé, l'attente reste dans Fait."""
    entree, tickets = tableau
    manager: KanbanManager = entree.runtime_data
    attente = await _vieille_attente(manager, freezer)
    await _aller(hass, freezer, "2026-12-10T07:00:00+00:00")
    assert manager.ticket(tickets["vieux"]).archive_le is not None
    ticket = manager.ticket(attente)
    assert ticket.archive_le is None
    assert ticket.verification is not None and ticket.verification.a_verifier
    assert [t.id for t in manager.tickets_a_verifier()] == [attente]


async def test_archive_done_saute_les_attentes(
    hass: HomeAssistant,
    tableau: tuple[MockConfigEntry, dict[str, str]],  # noqa: F811
    freezer: FrozenDateTimeFactory,
) -> None:
    """CA13 : ``archive_done`` (même à 0 jour) ne prend pas un ticket à vérifier."""
    entree, tickets = tableau
    manager: KanbanManager = entree.runtime_data
    attente = await _vieille_attente(manager, freezer)
    assert [t.id for t in tickets_a_archiver(manager, dt_util.utcnow(), 0)] == [
        tickets["vieux"],
        tickets["recent"],
    ]
    reponse: Any = await appeler_action(hass, "archive_done", reponse=True, jours=0)
    assert attente not in reponse["ticket_ids"]
    assert manager.ticket(attente).archive_le is None
    # Une fois validé, il redevient un fait ordinaire.
    await manager.async_verifier_coup_de_main(attente, decision="valider")
    assert [t.id for t in tickets_a_archiver(manager, dt_util.utcnow(), 0)] == [attente]
