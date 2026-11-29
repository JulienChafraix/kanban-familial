"""Intégration Kanban familial pour Home Assistant.

- P1-a : chargement du stockage dans un KanbanManager.
- P1-b : droits parents/enfants et API WebSocket (``websocket.py``).
- P1-c : panneau « Kanban » de la barre latérale (``panneau.py``).
- P1-d : fiche ticket, Paramètres, écrans partagés réglables (``ecrans.py``).
- P2-a : entités ``todo``, ``sensor`` et ``calendar`` (``entites.py``), et
  archivage des membres et des groupes.

Les actions et les événements viendront en P2-b.
"""

from __future__ import annotations

import logging

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType
from homeassistant.loader import async_get_integration

from . import panneau, websocket
from .const import DOMAIN, PLATEFORMES
from .entites import CLE_RELAIS, RelaisEntites
from .exceptions import KanbanError
from .manager import KanbanManager
from .storage import creer_store

_LOGGER = logging.getLogger(__name__)

type KanbanConfigEntry = ConfigEntry[KanbanManager]

# Aucune configuration YAML : tout passe par l'interface.
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Enregistre les commandes WebSocket et les fichiers du panneau.

    Une fois pour toutes : sans entrée chargée, les commandes répondent
    ``not_loaded``, et une route statique ne se retire pas.
    """
    websocket.async_enregistrer_commandes(hass)
    await panneau.async_enregistrer_statiques(hass)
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
    # Écrans partagés changés (flux d'options ou Paramètres du panneau) : les
    # clients relisent moi, sans rechargement de l'entrée (P1-d, 3.3).
    entry.async_on_unload(entry.add_update_listener(_options_modifiees))
    # Entités (P2-a) : un relais unique écoute le gestionnaire, avant le
    # chargement des plateformes, qui s'y inscrivent.
    integration = await async_get_integration(hass, DOMAIN)
    relais = RelaisEntites(hass, entry, manager, str(integration.version or ""))
    hass.data[CLE_RELAIS] = relais
    relais.demarrer()
    await hass.config_entries.async_forward_entry_setups(entry, PLATEFORMES)
    # Le panneau n'existe que si l'intégration est chargée.
    await panneau.async_enregistrer_panneau(hass)
    return True


async def _options_modifiees(hass: HomeAssistant, entry: KanbanConfigEntry) -> None:
    """Options changées (panneau ou flux) : les clients relisent moi.

    Pas de rechargement : les abonnements continuent, et chaque commande
    relit les options (P1-b, aucun cache).
    """
    entry.runtime_data.signaler_ecrans()


async def async_unload_entry(hass: HomeAssistant, entry: KanbanConfigEntry) -> bool:
    """Décharge l'intégration.

    Chaque abonné reçoit un événement ``fin`` et tous les écouteurs sont
    retirés. Chaque modification est écrite tout de suite ; une écriture
    encore en cours est attendue (au plus ``DELAI_SAUVEGARDES``), pour qu'un
    rechargement relise bien le dernier état. Les commandes arrivées pendant
    le déchargement répondent ``not_loaded``. Les données restent dans
    .storage, même si l'intégration est supprimée. Les options (écrans
    partagés) se changent sans rechargement.

    Si une écriture dure plus que le délai, le déchargement échoue (``False``,
    état ``failed_unload``) : un rechargement relirait sinon un fichier
    antérieur, puis l'écriture tardive le remplacerait, et la mémoire et le
    disque divergeraient. HA ne recharge pas une entrée dans cet état ; il
    faut redémarrer Home Assistant. Les abonnés ont déjà reçu ``fin`` et les
    écouteurs sont retirés (``fermer`` passe avant l'attente).

    Les plateformes (entités, P2-a) sont déchargées d'abord ; si elles ne
    peuvent pas l'être, le déchargement échoue sans rien fermer. Le panneau
    est retiré ensuite.
    """
    if not await hass.config_entries.async_unload_platforms(entry, PLATEFORMES):
        return False
    if (relais := hass.data.pop(CLE_RELAIS, None)) is not None:
        relais.arreter()
    panneau.retirer_panneau(hass)
    entry.runtime_data.fermer()
    restantes = await entry.runtime_data.async_attendre_sauvegardes()
    if restantes:
        _LOGGER.error(
            "Kanban familial : %d sauvegarde(s) toujours en cours à la fin du "
            "délai d'attente. Le déchargement échoue pour ne pas recharger un "
            "état périmé : l'intégration reste arrêtée jusqu'au redémarrage de "
            "Home Assistant. L'écriture en cours ira à son terme",
            restantes,
        )
        return False
    return True
