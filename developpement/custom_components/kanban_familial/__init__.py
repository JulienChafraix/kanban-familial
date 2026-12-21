"""Intégration Kanban familial pour Home Assistant.

- P1-a : chargement du stockage dans un KanbanManager.
- P1-b : droits parents/enfants et API WebSocket (``websocket.py``).
- P1-c : panneau « Kanban » de la barre latérale (``panneau.py``).
- P1-d : fiche ticket, Paramètres, écrans partagés réglables (``ecrans.py``).
- P2-a : entités ``todo``, ``sensor`` et ``calendar`` (``entites.py``), et
  archivage des membres et des groupes.
- P2-b : actions ``kanban_familial.*`` (``services.py``), événements du bus
  et notifications aux parents (``diffusion.py``), travail quotidien
  (``travail.py``).
- P3-c : carte Lovelace ``custom:kanban-familial-card``, chargée
  automatiquement (``panneau.async_enregistrer_carte``).
- P3-e : modèles de tâches (``modeles.py``), un bouton ``button`` par modèle
  actif (``button.py``) et l'action ``appliquer_modele``.
"""

from __future__ import annotations

import logging

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType
from homeassistant.loader import async_get_integration

from . import assistants, panneau, services, websocket
from .const import DOMAIN, PLATEFORMES
from .diffusion import CLE_DIFFUSION, Diffusion
from .entites import CLE_RELAIS, RelaisEntites
from .exceptions import KanbanError
from .manager import KanbanManager
from .storage import creer_store
from .travail import CLE_TRAVAIL, TravailQuotidien

_LOGGER = logging.getLogger(__name__)

type KanbanConfigEntry = ConfigEntry[KanbanManager]

# Aucune configuration YAML : tout passe par l'interface.
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Enregistre les commandes WebSocket, les actions, les fichiers du panneau et la carte.

    Une fois pour toutes : sans entrée chargée, les commandes répondent
    ``not_loaded``, les actions lèvent ``ServiceValidationError``
    (``non_charge``), et une route statique ne se retire pas.
    """
    websocket.async_enregistrer_commandes(hass)
    services.async_setup_services(hass)
    await panneau.async_enregistrer_statiques(hass)
    # P3-c : le chargeur de la carte, une fois par démarrage de HA (il ne se
    # retire pas au déchargement : la carte affiche alors « indisponible »).
    await panneau.async_enregistrer_carte(hass)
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
    # Lot P3-n : l'API LLM « Kanban familial », déclarée au tout début (avant
    # les plateformes), si les assistants ont déjà été allumés ; retirée au
    # déchargement (``async_on_unload``).
    assistants.async_installer(hass, entry, manager)
    # Écrans partagés changés (flux d'options ou Paramètres du panneau) : les
    # clients relisent moi, sans rechargement de l'entrée (P1-d, 3.3).
    entry.async_on_unload(entry.add_update_listener(_options_modifiees))
    # Entités (P2-a) : un relais unique écoute le gestionnaire, avant le
    # chargement des plateformes, qui s'y inscrivent.
    integration = await async_get_integration(hass, DOMAIN)
    relais = RelaisEntites(hass, entry, manager, str(integration.version or ""))
    hass.data[CLE_RELAIS] = relais
    relais.demarrer()
    # Événements et notifications (P2-b) : après le relais, pour que les
    # entités soient à jour quand l'événement est émis.
    diffusion = Diffusion(hass, entry, manager)
    hass.data[CLE_DIFFUSION] = diffusion
    diffusion.demarrer()
    await hass.config_entries.async_forward_entry_setups(entry, PLATEFORMES)
    # Travail quotidien (P2-b) : 08:00 et rattrapage au démarrage.
    travail = TravailQuotidien(hass, entry, manager)
    hass.data[CLE_TRAVAIL] = travail
    travail.demarrer()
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
    peuvent pas l'être, le déchargement échoue sans fermer le relais ni le
    gestionnaire. Le panneau est retiré ensuite.

    Le travail quotidien et la diffusion (P2-b) s'arrêtent en premier, même
    si le déchargement échoue ensuite : plus aucune minuterie, plus aucun
    événement ni notification.
    """
    if (travail := hass.data.pop(CLE_TRAVAIL, None)) is not None:
        travail.arreter()
    if (diffusion := hass.data.pop(CLE_DIFFUSION, None)) is not None:
        diffusion.arreter()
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
