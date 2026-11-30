"""Branches d'erreur que le rapport de couverture montrait non couvertes (lot P4).

Analyse P4, 3.1.3 : le travail quotidien qui échoue (une étape n'empêche pas
la suivante), le travail arrêté, la lecture d'une date par les actions et le
service ``notify`` d'une app Companion sans nom d'appareil.
"""

from __future__ import annotations

from datetime import date
import logging
from types import SimpleNamespace
from typing import Any

from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial import travail as module_travail
from custom_components.kanban_familial.exceptions import ConflitEtat, ErreurValidation
from custom_components.kanban_familial.manager import KanbanManager
from custom_components.kanban_familial.notifications import _service_herite
from custom_components.kanban_familial.services import lire_date
from custom_components.kanban_familial.travail import CLE_TRAVAIL

from .common import MockConfigEntry


async def test_travail_une_erreur_n_arrete_pas_la_suite(
    hass: HomeAssistant,
    manager: KanbanManager,
    monkeypatch: pytest.MonkeyPatch,
    caplog: pytest.LogCaptureFixture,
) -> None:
    """L'archivage échoue : il est journalisé, et la relance est tentée quand même."""
    ticket = await manager.async_creer_ticket("Ranger", "maison")
    appels: list[str] = []

    async def archiver(*_args: Any, **_kwargs: Any) -> None:
        appels.append("archiver")
        raise ConflitEtat("archivage refusé")

    async def relancer(*_args: Any, **_kwargs: Any) -> None:
        appels.append("relancer")
        raise ConflitEtat("relance refusée")

    monkeypatch.setattr(module_travail, "tickets_a_archiver", lambda *_: [ticket])
    monkeypatch.setattr(module_travail, "tickets_a_relancer", lambda *_: [ticket])
    monkeypatch.setattr(manager, "async_archiver_tickets", archiver)
    monkeypatch.setattr(manager, "async_relancer_tickets", relancer)

    caplog.set_level(logging.WARNING)
    await hass.data[CLE_TRAVAIL].async_passer(relancer=True)

    assert appels == ["archiver", "relancer"]
    assert "archivage automatique impossible : archivage refusé" in caplog.text
    assert "relance impossible : relance refusée" in caplog.text


async def test_travail_arrete_ne_fait_rien(
    hass: HomeAssistant,
    manager: KanbanManager,
    entree_chargee: MockConfigEntry,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Minuteries retirées : ni passage, ni tâche lancée."""
    travail = hass.data[CLE_TRAVAIL]
    travail.arreter()
    assert not travail.actif

    def interdit(*_args: Any, **_kwargs: Any) -> Any:
        raise AssertionError("aucune étape ne doit tourner")

    monkeypatch.setattr(module_travail, "tickets_a_archiver", interdit)
    monkeypatch.setattr(entree_chargee, "async_create_task", interdit)
    await travail.async_passer(relancer=True)
    travail._lancer(relancer=True)


def test_lire_date() -> None:
    """Date objet, texte valide, vide ; une date impossible est refusée."""
    assert lire_date(date(2026, 12, 3), "echeance") == "2026-12-03"
    assert lire_date(" 2026-12-03 ", "echeance") == "2026-12-03"
    assert lire_date("", "echeance") is None
    with pytest.raises(ErreurValidation) as err:
        lire_date("2026-02-30", "echeance")
    assert err.value.champ == "echeance"


@pytest.mark.parametrize("donnees", [{}, {"device_name": ""}, {"device_name": 3}])
def test_service_herite_sans_nom(donnees: dict[str, Any]) -> None:
    """Une app Companion sans nom d'appareil n'a pas de service hérité."""
    assert _service_herite(SimpleNamespace(data=donnees)) is None
