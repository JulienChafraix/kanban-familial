"""Travail planifié du Kanban (lots P2-b, P3-d, P3-i et P3-j).

Quatre déclencheurs, à l'heure locale de HA :

- **00:00** (``HEURE_NAISSANCE``) : naissance des cartes attendues des tâches
  récurrentes « le jour même » (lot P3-d), avec annonce différée. Lot P3-j :
  les cartes dépassées des règles « retirer » sont d'abord retirées, dans la
  même écriture ; toute naissance ci-dessous commence ainsi ;
- **08:00** (``HEURE_TRAVAIL``, sans réglage : confirmé le 30/11/2026) :
  1. retraits et naissances (filet, sans annonce différée : un minuit manqué, ou un
     fuseau où minuit n'existe pas le jour du changement d'heure) ;
  2. **archivage automatique** des tickets faits depuis plus de
     ``archiver_fait_apres_jours`` jours, si ``archiver_fait`` est vrai ;
  3. **relance** des tickets en attente dont ``relance_le`` est aujourd'hui
     ou passée : ils restent en attente, avec leur motif, remontent en tête
     de la colonne et sont marqués (``relance_faite``), ce qui émet
     l'événement ``_reminder`` et la notification de relance ;
  4. **annonces** (lot P3-d) : les cartes nées la nuit sont annoncées aux
     parents (« À votre tour »), le drapeau ``annonce_differee`` s'efface ;
- **le démarrage de HA ou le rechargement de l'entrée** : naissances (annonce
  différée s'il est avant 08:00), archivage, puis, s'il est déjà 08:00
  passées, relance et annonces. Un redémarrage nocturne n'envoie donc pas de
  notification à 3 h ;
- **l'heure d'apparition** (lot P3-i) : une seule minuterie
  (``async_track_point_in_utc_time``) vers la prochaine apparition parmi les
  règles qui ont une heure (``KanbanManager.prochaine_apparition``). Elle fait
  naître les cartes dues (comme minuit ; annonce différée avant 08:00). Elle
  est réarmée à chaque publication qui touche une règle, au démarrage du
  travail, à la fin de chaque passage et quand la configuration de HA change
  (fuseau). Minuit, 08:00 et le démarrage restent des filets : ils ne font
  naître que les cartes dues (``_carte_due``).

Chaque étape est idempotente (carte retirée archivée, date attendue effacée
à la naissance, ``relance_faite``, ``annonce_differee``) : minuit, 08:00 et le démarrage
peuvent se suivre sans doublon. Une erreur d'une étape est journalisée et
n'empêche pas la suivante.

Le travail agit en système (``acteur_systeme``), avec un contexte neuf par
passage.
"""

from __future__ import annotations

from datetime import datetime
import logging
from typing import TYPE_CHECKING

from homeassistant.config_entries import ConfigEntryState
from homeassistant.const import EVENT_CORE_CONFIG_UPDATE
from homeassistant.core import CALLBACK_TYPE, Context, Event, HomeAssistant, callback
from homeassistant.helpers.event import (
    async_track_point_in_utc_time,
    async_track_time_change,
)
from homeassistant.helpers.start import async_at_started
from homeassistant.util import dt as dt_util
from homeassistant.util.hass_dict import HassKey

from .changements import Collection, Publication
from .const import DOMAIN, HEURE_NAISSANCE, HEURE_TRAVAIL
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
    """Minuteries de 00:00, 08:00 et d'apparition, et rattrapage au démarrage."""

    def __init__(
        self, hass: HomeAssistant, entree: KanbanConfigEntry, manager: KanbanManager
    ) -> None:
        """Prépare le travail ; ``demarrer`` le programme."""
        self.hass = hass
        self.entree = entree
        self.manager = manager
        self._retraits: list[CALLBACK_TYPE] = []
        # Lot P3-i : minuterie vers la prochaine apparition (une au plus).
        self._minuterie_apparition: CALLBACK_TYPE | None = None
        self._instant_apparition: datetime | None = None

    @callback
    def demarrer(self) -> None:
        """Programme 00:00, 08:00, l'apparition et le rattrapage de démarrage."""
        self._retraits = [
            async_track_time_change(
                self.hass,
                self._sur_minuit,
                hour=HEURE_NAISSANCE.hour,
                minute=HEURE_NAISSANCE.minute,
                second=0,
            ),
            async_track_time_change(
                self.hass,
                self._sur_heure,
                hour=HEURE_TRAVAIL.hour,
                minute=HEURE_TRAVAIL.minute,
                second=0,
            ),
        ]
        self._retraits.append(self.manager.ecouter(self._sur_publication))
        self._retraits.append(
            self.hass.bus.async_listen(EVENT_CORE_CONFIG_UPDATE, self._sur_config)
        )
        self.entree.async_on_unload(self.arreter)
        self._retraits.append(async_at_started(self.hass, self._au_demarrage))
        self._armer_apparition()

    @callback
    def arreter(self) -> None:
        """Retire les minuteries (idempotent)."""
        self._retirer_apparition()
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

    @property
    def apparition_visee(self) -> datetime | None:
        """Instant (UTC) visé par la minuterie d'apparition, s'il y en a une."""
        return self._instant_apparition

    @callback
    def _retirer_apparition(self) -> None:
        if self._minuterie_apparition is not None:
            self._minuterie_apparition()
            self._minuterie_apparition = None
        self._instant_apparition = None

    @callback
    def _armer_apparition(self) -> None:
        """(Ré)arme la minuterie vers la prochaine apparition, ou la retire.

        Synchrone : ne publie rien et n'attend rien (appelée depuis un
        écouteur de publications).
        """
        self._retirer_apparition()
        if not self.actif:
            return
        instant = self.manager.prochaine_apparition(dt_util.utcnow())
        if instant is not None:
            self._instant_apparition = instant
            self._minuterie_apparition = async_track_point_in_utc_time(
                self.hass, self._sur_apparition, instant
            )

    @callback
    def _sur_apparition(self, _instant: datetime) -> None:
        self._minuterie_apparition = None
        self._instant_apparition = None
        self._lancer(relancer=False, naissances_seules=True)

    @callback
    def _sur_publication(self, publication: Publication) -> None:
        if any(c.collection is Collection.RECURRENCE for c in publication.changements):
            self._armer_apparition()

    @callback
    def _sur_config(self, _evenement: Event) -> None:
        # Fuseau changé : l'instant de la prochaine apparition aussi.
        self._armer_apparition()

    @callback
    def _sur_minuit(self, _instant: datetime) -> None:
        self._lancer(relancer=False, naissances_seules=True)

    @callback
    def _sur_heure(self, _instant: datetime) -> None:
        self._lancer(relancer=True)

    @callback
    def _au_demarrage(self, _hass: HomeAssistant) -> None:
        self._lancer(relancer=self.maintenant().time() >= HEURE_TRAVAIL)

    @callback
    def _lancer(self, *, relancer: bool, naissances_seules: bool = False) -> None:
        if not self.actif:
            return
        self.entree.async_create_task(
            self.hass,
            self.async_passer(relancer=relancer, naissances_seules=naissances_seules),
            "kanban_familial : travail quotidien",
            eager_start=False,
        )

    async def async_passer(
        self, *, relancer: bool = True, naissances_seules: bool = False
    ) -> None:
        """Un passage : naissances, archivage, puis relance et annonces si demandées.

        ``naissances_seules`` (minuit, heure d'apparition) : seulement les
        naissances. Le retrait des cartes dépassées (lot P3-j) en fait
        partie : il les précède, dans la même écriture. ``relancer`` : relance
        et annonces après l'archivage. Les naissances sont différées (annoncées
        à 08:00) quand le passage a lieu avant 08:00.

        Chaque étape calcule sa liste juste avant d'écrire, sans attente
        entre les deux (les naissances et les annonces choisissent leurs
        cartes dans le gestionnaire). Une erreur est journalisée et
        n'empêche pas l'étape suivante.

        Lot P3-i : la minuterie d'apparition est réarmée à la fin, même si le
        passage n'a rien publié ; elle ne vise jamais un instant passé, donc
        une erreur ne relance pas de passage en boucle.
        """
        if not self.actif:
            return
        try:
            await self._async_etapes(
                relancer=relancer, naissances_seules=naissances_seules
            )
        finally:
            self._armer_apparition()

    async def _async_etapes(self, *, relancer: bool, naissances_seules: bool) -> None:
        origine = acteur_systeme().origine(Context())
        try:
            await self.manager.async_faire_naitre_cartes(
                differer_annonce=self.maintenant().time() < HEURE_TRAVAIL,
                origine=origine,
            )
        except KanbanError as err:
            _LOGGER.warning(
                "Kanban familial : retrait et naissance des tâches récurrentes "
                "impossibles : %s",
                err,
            )
        if naissances_seules or not self.actif:
            return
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
        if not self.actif:
            return
        try:
            await self.manager.async_annoncer_cartes(origine=origine)
        except KanbanError as err:
            _LOGGER.warning(
                "Kanban familial : annonce des tâches récurrentes impossible : %s", err
            )
