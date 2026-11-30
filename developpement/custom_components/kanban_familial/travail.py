"""Travail quotidien du Kanban (lot P2-b, 3.8).

Chaque jour à 08:00, heure locale de HA (``HEURE_TRAVAIL``, sans réglage :
confirmé le 30/11/2026), et une fois quand HA a fini de démarrer (ou au
rechargement de l'entrée) :

1. **archivage automatique** des tickets faits depuis plus de
   ``archiver_fait_apres_jours`` jours, si ``archiver_fait`` est vrai ;
2. **relance** des tickets en attente dont ``relance_le`` est aujourd'hui ou
   passée : ils restent en attente, avec leur motif, remontent en tête de la
   colonne et sont marqués (``relance_faite``), ce qui émet l'événement
   ``_reminder`` et la notification de relance.

Au démarrage, l'archivage tourne toujours, la relance seulement s'il est
déjà 08:00 passées : un redémarrage nocturne n'envoie pas de notification à
3 h. Le drapeau ``relance_faite`` rend chaque passage idempotent.

Le travail agit en système (``acteur_systeme``), avec un contexte neuf par
passage.
"""

from __future__ import annotations

from datetime import datetime
import logging
from typing import TYPE_CHECKING

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import CALLBACK_TYPE, Context, HomeAssistant, callback
from homeassistant.helpers.event import async_track_time_change
from homeassistant.helpers.start import async_at_started
from homeassistant.util import dt as dt_util
from homeassistant.util.hass_dict import HassKey

from .const import DOMAIN, HEURE_TRAVAIL
from .droits import acteur_systeme
from .exceptions import KanbanError
from .projections import tickets_a_archiver, tickets_a_relancer

if TYPE_CHECKING:
    from . import KanbanConfigEntry
    from .manager import KanbanManager

_LOGGER = logging.getLogger(__name__)

# Travail de l'entrée chargée (une seule entrée), arrêté en tête du
# déchargement.
CLE_TRAVAIL: HassKey[TravailQuotidien] = HassKey(f"{DOMAIN}_travail")

_ETATS_ACTIFS = frozenset({ConfigEntryState.SETUP_IN_PROGRESS, ConfigEntryState.LOADED})


class TravailQuotidien:
    """Minuterie de 08:00 et rattrapage au démarrage, pour une entrée."""

    def __init__(
        self, hass: HomeAssistant, entree: KanbanConfigEntry, manager: KanbanManager
    ) -> None:
        """Prépare le travail ; ``demarrer`` le programme."""
        self.hass = hass
        self.entree = entree
        self.manager = manager
        self._retraits: list[CALLBACK_TYPE] = []

    @callback
    def demarrer(self) -> None:
        """Programme 08:00 chaque jour et le rattrapage de démarrage."""
        self._retraits = [
            async_track_time_change(
                self.hass,
                self._sur_heure,
                hour=HEURE_TRAVAIL.hour,
                minute=HEURE_TRAVAIL.minute,
                second=0,
            ),
        ]
        self.entree.async_on_unload(self.arreter)
        self._retraits.append(async_at_started(self.hass, self._au_demarrage))

    @callback
    def arreter(self) -> None:
        """Retire les minuteries (idempotent)."""
        retraits, self._retraits = self._retraits, []
        for retirer in retraits:
            retirer()

    @property
    def actif(self) -> bool:
        """Les minuteries tournent et l'entrée est chargée ou en chargement."""
        return bool(self._retraits) and self.entree.state in _ETATS_ACTIFS

    @staticmethod
    def maintenant() -> datetime:
        """Maintenant, à l'heure locale de HA."""
        return dt_util.now()

    @callback
    def _sur_heure(self, _instant: datetime) -> None:
        self._lancer(relancer=True)

    @callback
    def _au_demarrage(self, _hass: HomeAssistant) -> None:
        self._lancer(relancer=self.maintenant().time() >= HEURE_TRAVAIL)

    @callback
    def _lancer(self, *, relancer: bool) -> None:
        if not self.actif:
            return
        self.entree.async_create_task(
            self.hass,
            self.async_passer(relancer=relancer),
            "kanban_familial : travail quotidien",
            eager_start=False,
        )

    async def async_passer(self, *, relancer: bool = True) -> None:
        """Un passage : archivage, puis relance si demandée.

        Chaque étape calcule sa liste juste avant d'appeler le gestionnaire,
        sans attente entre les deux. Une erreur est journalisée et n'empêche
        pas l'étape suivante.
        """
        if not self.actif:
            return
        origine = acteur_systeme().origine(Context())
        reglages = self.manager.reglages()
        if reglages.archiver_fait:
            a_archiver = tickets_a_archiver(
                self.manager, dt_util.utcnow(), reglages.archiver_fait_apres_jours
            )
            if a_archiver:
                try:
                    await self.manager.async_archiver_tickets(
                        [t.id for t in a_archiver], origine=origine
                    )
                except KanbanError as err:
                    _LOGGER.warning(
                        "Kanban familial : archivage automatique impossible : %s", err
                    )
        if not relancer or not self.actif:
            return
        dus = tickets_a_relancer(self.manager, self.maintenant().date())
        if dus:
            try:
                await self.manager.async_relancer_tickets(
                    [t.id for t in dus], origine=origine
                )
            except KanbanError as err:
                _LOGGER.warning("Kanban familial : relance impossible : %s", err)
