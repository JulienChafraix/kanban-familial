"""Intégration Kanban familial pour Home Assistant.

- P1-a : chargement du stockage dans un KanbanManager.
- P1-b : droits parents/enfants et API WebSocket (``websocket.py``).

Le panneau, les entités et les actions viendront dans les lots suivants.
"""

from __future__ import annotations

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType

from . import websocket
from .const import DOMAIN
from .exceptions import KanbanError
from .manager import KanbanManager
from .storage import creer_store

type KanbanConfigEntry = ConfigEntry[KanbanManager]

# Aucune configuration YAML : tout passe par l'interface.
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Enregistre les commandes WebSocket, une fois pour toutes.

    Sans entrée chargée, elles répondent ``not_loaded``.
    """
    websocket.async_enregistrer_commandes(hass)
    return True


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

    Chaque abonné reçoit un événement ``fin`` et tous les écouteurs sont
    retirés. Chaque modification est écrite tout de suite ; une écriture
    encore en cours est attendue (au plus ``DELAI_SAUVEGARDES``), pour qu'un
    rechargement relise bien le dernier état. Les commandes arrivées pendant
    le déchargement répondent ``not_loaded``. Les données restent dans
    .storage, même si l'intégration est supprimée. Les options (écrans
    partagés) se changent sans rechargement.
    """
    entry.runtime_data.fermer()
    await entry.runtime_data.async_attendre_sauvegardes()
    return True
