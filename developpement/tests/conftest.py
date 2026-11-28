"""Fixtures des tests du Kanban familial."""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial.manager import KanbanManager

from .common import DOMAIN, MEMBRES_NEUTRES, MockConfigEntry


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations: None) -> None:
    """Rend les intégrations de custom_components/ visibles par HA."""


@pytest.fixture
def entree() -> MockConfigEntry:
    """Entrée de configuration du Kanban, pas encore ajoutée."""
    return MockConfigEntry(domain=DOMAIN, title="Kanban familial", data={})


@pytest.fixture
async def entree_chargee(
    hass: HomeAssistant, hass_storage: dict[str, Any], entree: MockConfigEntry
) -> MockConfigEntry:
    """Entrée ajoutée et chargée (stockage simulé par hass_storage)."""
    entree.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    assert entree.state is ConfigEntryState.LOADED
    return entree


@pytest.fixture
def manager(entree_chargee: MockConfigEntry) -> KanbanManager:
    """Gestionnaire de l'entrée chargée."""
    return entree_chargee.runtime_data


@pytest.fixture
async def famille(manager: KanbanManager) -> dict[str, Any]:
    """Crée les membres neutres Parent A, Parent B, Enfant 1 et Enfant 2."""
    return {m["prenom"]: await manager.async_creer_membre(**m) for m in MEMBRES_NEUTRES}


async def recharger(hass: HomeAssistant, entree: MockConfigEntry) -> KanbanManager:
    """Décharge puis recharge l'entrée et renvoie le nouveau gestionnaire."""
    assert await hass.config_entries.async_unload(entree.entry_id)
    await hass.async_block_till_done()
    assert entree.state is ConfigEntryState.NOT_LOADED
    assert await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    assert entree.state is ConfigEntryState.LOADED
    return entree.runtime_data
