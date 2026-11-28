"""Intégration Kanban familial pour Home Assistant.

Lot P1-a : chargement du stockage dans un KanbanManager. L'API WebSocket, le
panneau et les entités viendront dans les lots suivants.
"""

from __future__ import annotations

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryError

from .exceptions import KanbanError
from .manager import KanbanManager
from .storage import creer_store

type KanbanConfigEntry = ConfigEntry[KanbanManager]


async def async_setup_entry(hass: HomeAssistant, entry: KanbanConfigEntry) -> bool:
    """Charge les données du Kanban."""
    manager = KanbanManager(hass, creer_store(hass))
    try:
        await manager.async_load()
    except KanbanError as err:
        # Version de stockage incompatible ou données illisibles : pas de
        # nouvelle tentative, et le fichier reste intact.
        raise ConfigEntryError(
            f"Impossible de charger les données du Kanban familial : {err}"
        ) from err
    entry.runtime_data = manager
    return True


async def async_unload_entry(hass: HomeAssistant, entry: KanbanConfigEntry) -> bool:
    """Décharge l'intégration.

    Chaque modification est écrite tout de suite : rien n'est en attente.
    Les données restent dans .storage, même si l'intégration est supprimée.
    """
    return True
