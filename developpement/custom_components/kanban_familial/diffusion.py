"""Diffusion des publications : événements du bus et notifications (lot P2-b).

Un écouteur unique du gestionnaire (``KanbanManager.ecouter``), enregistré
juste **après** le relais des entités : les écouteurs sont appelés dans
l'ordre d'enregistrement, donc les états des entités sont déjà écrits quand
l'événement est émis (une automatisation qui lit ``sensor.kanban_…`` voit la
valeur à jour).

À chaque publication, dans le rappel synchrone :
1. les événements (``evenements.evenements_de``) sont émis tout de suite,
   avec le contexte de l'écriture (le journal les attribue) ;
2. les notifications (``notifications.envois_de``, pur) sont calculées, puis
   envoyées dans une tâche de fond de l'entrée : elles ne bloquent ni
   l'écriture ni la réponse à la commande.

Comme le relais, la diffusion ne fait rien quand l'entrée n'est ni chargée
ni en cours de chargement.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.util.hass_dict import HassKey

from .changements import Publication
from .const import DOMAIN
from .evenements import evenements_de
from .notifications import async_envoyer, envois_de

if TYPE_CHECKING:
    from . import KanbanConfigEntry
    from .manager import KanbanManager

# Diffusion de l'entrée chargée (une seule entrée), arrêtée en tête du
# déchargement.
CLE_DIFFUSION: HassKey[Diffusion] = HassKey(f"{DOMAIN}_diffusion")

_ETATS_ACTIFS = frozenset({ConfigEntryState.SETUP_IN_PROGRESS, ConfigEntryState.LOADED})


class Diffusion:
    """Événements du bus et notifications d'une entrée."""

    def __init__(
        self, hass: HomeAssistant, entree: KanbanConfigEntry, manager: KanbanManager
    ) -> None:
        """Prépare la diffusion ; ``demarrer`` l'enregistre."""
        self.hass = hass
        self.entree = entree
        self.manager = manager
        self._retirer: CALLBACK_TYPE | None = None

    @callback
    def demarrer(self) -> None:
        """Écoute le gestionnaire ; retirée au déchargement de l'entrée."""
        self._retirer = self.manager.ecouter(self._sur_publication)
        self.entree.async_on_unload(self.arreter)

    @callback
    def arreter(self) -> None:
        """Retire l'écouteur (idempotent)."""
        retirer, self._retirer = self._retirer, None
        if retirer is not None:
            retirer()

    @property
    def actif(self) -> bool:
        """L'écouteur est enregistré et l'entrée chargée ou en chargement."""
        return self._retirer is not None and self.entree.state in _ETATS_ACTIFS

    @callback
    def _sur_publication(self, publication: Publication) -> None:
        if not self.actif:
            return
        contexte = None if publication.origine is None else publication.origine.contexte
        for type_, donnees in evenements_de(publication):
            self.hass.bus.async_fire(type_, donnees, context=contexte)
        envois = envois_de(self.manager, publication)
        if envois:
            self.entree.async_create_background_task(
                self.hass,
                async_envoyer(self.hass, envois, contexte),
                "kanban_familial : notifications",
                # Jamais dans le rappel synchrone de la publication.
                eager_start=False,
            )
