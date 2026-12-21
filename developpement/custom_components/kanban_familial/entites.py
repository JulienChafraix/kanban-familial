"""Base des entités et relais unique vers le gestionnaire (lot P2-a, 3.11).

Un seul relais par entrée écoute le gestionnaire (``KanbanManager.ecouter``).
À chaque publication, il :
1. rafraîchit tout de suite chaque entité existante, dans le rappel
   synchrone : l'entité recalcule sa projection **à partir du gestionnaire**
   et n'écrit son état que si son empreinte a changé ;
2. programme une réconciliation par plateforme : retrait des entités dont la
   clé n'est plus attendue (projet ou membre archivé ou supprimé), puis ajout
   des clés attendues sans entité. Une seule tâche par plateforme, qui boucle
   tant qu'une nouvelle demande arrive : un retrait est toujours fini avant
   l'ajout suivant au même ``unique_id``.

Le relais tient aussi l'horloge des capteurs qui dépendent de l'heure
(retard, semaine) et réagit au changement de configuration de HA (fuseau).
P2-b y branchera les événements du bus.
"""

from __future__ import annotations

from abc import abstractmethod
import asyncio
from collections.abc import Callable
from datetime import datetime
import logging
from typing import TYPE_CHECKING, Any

from homeassistant.config_entries import ConfigEntryState
from homeassistant.const import EVENT_CORE_CONFIG_UPDATE
from homeassistant.core import CALLBACK_TYPE, Context, Event, HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity import Entity
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.event import async_track_point_in_time
from homeassistant.util import dt as dt_util
from homeassistant.util.hass_dict import HassKey

from .changements import Collection, Publication
from .const import DOMAIN, ID_APPAREIL, NOM_APPAREIL, URL_PANNEAU
from .projections import prochain_instant

if TYPE_CHECKING:
    from . import KanbanConfigEntry
    from .manager import KanbanManager

_LOGGER = logging.getLogger(__name__)

# Relais de l'entrée chargée (intégration à une seule entrée), lu par les
# plateformes à leur chargement.
CLE_RELAIS: HassKey[RelaisEntites] = HassKey(f"{DOMAIN}_relais")

# Collections sans effet sur les entités.
_COLLECTIONS_IGNOREES = frozenset(
    {Collection.ECRANS, Collection.RECURRENCE, Collection.ASSISTANTS}
)
# États de l'entrée où le relais rafraîchit et réconcilie les entités.
_ETATS_ACTIFS = frozenset({ConfigEntryState.SETUP_IN_PROGRESS, ConfigEntryState.LOADED})

type Fabrique = Callable[[], EntiteKanban]


class EntiteKanban(Entity):
    """Entité du Kanban : rafraîchie par le relais, jamais interrogée."""

    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, relais: RelaisEntites) -> None:
        """Rattache l'entité au relais et à l'appareil « Kanban »."""
        self._relais = relais
        self._attr_device_info = relais.device_info
        self._empreinte: Any = None
        self._ajoutee = False

    @property
    def manager(self) -> KanbanManager:
        """Le gestionnaire de l'entrée."""
        return self._relais.manager

    @abstractmethod
    def attendue(self) -> bool:
        """L'objet de l'entité existe toujours et n'est pas archivé."""

    @abstractmethod
    def calculer(self) -> Any:
        """Met à jour les ``_attr_*`` depuis le gestionnaire ; renvoie l'empreinte."""

    async def async_added_to_hass(self) -> None:
        """Première projection ; l'état est écrit par la plateforme juste après."""
        await super().async_added_to_hass()
        self._ajoutee = True
        if self.attendue():
            self._empreinte = self.calculer()

    async def async_will_remove_from_hass(self) -> None:
        """Plus aucune écriture d'état après le retrait."""
        self._ajoutee = False
        await super().async_will_remove_from_hass()

    @callback
    def rafraichir(self, contexte: Context | None) -> None:
        """Recalcule ; écrit l'état seulement si l'empreinte a changé.

        Le contexte de la publication est posé par la méthode **de base**
        (``Entity.async_set_context``), pour que le journal attribue le
        changement : il ne passe pas par la surcharge des listes ``todo``.
        """
        if not self._ajoutee or not self.attendue():
            return
        empreinte = self.calculer()
        if empreinte == self._empreinte:
            return
        self._empreinte = empreinte
        if contexte is not None:
            Entity.async_set_context(self, contexte)
        self.async_write_ha_state()


class PlateformeKanban:
    """Entités d'une plateforme, créées et retirées au fil du tableau."""

    def __init__(
        self,
        relais: RelaisEntites,
        domaine: str,
        ajouter: AddConfigEntryEntitiesCallback,
        attendus: Callable[[], dict[str, Fabrique]],
    ) -> None:
        """``attendus`` : clé (``unique_id``) -> fabrique, pour l'état actuel."""
        self._relais = relais
        self.domaine = domaine
        self._ajouter = ajouter
        self._attendus = attendus
        self.entites: dict[str, EntiteKanban] = {}
        self._demande = False
        self._tache: asyncio.Task[None] | None = None

    @callback
    def demarrer(self) -> None:
        """Nettoie le registre puis ajoute les entités attendues (au chargement).

        Une entrée du registre de cette entrée et de ce domaine dont le
        ``unique_id`` n'est plus attendu (projet supprimé pendant que HA était
        arrêté...) est retirée : appareils et entités périmés.
        """
        attendus = self._attendus()
        registre = er.async_get(self._relais.hass)
        for entree in er.async_entries_for_config_entry(
            registre, self._relais.entree.entry_id
        ):
            if entree.domain == self.domaine and entree.unique_id not in attendus:
                registre.async_remove(entree.entity_id)
        nouvelles = {cle: fabrique() for cle, fabrique in attendus.items()}
        self.entites.update(nouvelles)
        self._ajouter(list(nouvelles.values()))

    @callback
    def rafraichir(self, contexte: Context | None) -> None:
        """Rafraîchit chaque entité existante.

        Une entité qui échoue est journalisée et n'empêche ni les autres, ni
        la réconciliation, ni l'horloge.
        """
        for entite in list(self.entites.values()):
            try:
                entite.rafraichir(contexte)
            except Exception:
                _LOGGER.exception(
                    "Kanban familial : rafraîchissement de %s impossible",
                    entite.entity_id,
                )

    @callback
    def programmer_reconciliation(self) -> None:
        """Demande une réconciliation ; une seule tâche à la fois."""
        self._demande = True
        if self._tache is None or self._tache.done():
            self._tache = self._relais.entree.async_create_task(
                self._relais.hass,
                self._boucle(),
                f"kanban_familial : entités {self.domaine}",
                # Après le rappel de publication, jamais pendant.
                eager_start=False,
            )

    async def _boucle(self) -> None:
        while self._demande:
            self._demande = False
            await self._reconcilier()

    async def _reconcilier(self) -> None:
        # Entrée en cours de déchargement (ou déchargée) : on n'ajoute ni ne
        # retire plus rien, les plateformes s'en chargent.
        if not self._relais.actif:
            return
        attendus = self._attendus()
        registre = er.async_get(self._relais.hass)
        for cle in [c for c in self.entites if c not in attendus]:
            entite = self.entites.pop(cle)
            entity_id = entite.entity_id
            await entite.async_remove()
            # Retirer aussi l'entrée du registre : sinon elle resterait
            # « indisponible » (et une liste proposée à Assist). HA garde
            # l'entrée supprimée et lui rend son entity_id, son nom, sa pièce
            # et ses alias si le même unique_id revient (réactivation).
            if entity_id and registre.async_get(entity_id) is not None:
                registre.async_remove(entity_id)
            if not self._relais.actif:  # déchargement pendant l'attente
                return
        nouvelles = {
            cle: fabrique()
            for cle, fabrique in attendus.items()
            if cle not in self.entites
        }
        if nouvelles:
            self.entites.update(nouvelles)
            self._ajouter(list(nouvelles.values()))


class RelaisEntites:
    """Écouteur unique du gestionnaire pour toutes les entités d'une entrée."""

    def __init__(
        self,
        hass: HomeAssistant,
        entree: KanbanConfigEntry,
        manager: KanbanManager,
        version: str | None,
    ) -> None:
        """Prépare le relais ; ``demarrer`` l'enregistre."""
        self.hass = hass
        self.entree = entree
        self.manager = manager
        self.plateformes: list[PlateformeKanban] = []
        self._minuterie: CALLBACK_TYPE | None = None
        self._retraits: list[CALLBACK_TYPE] = []
        self.device_info = DeviceInfo(
            identifiers={(DOMAIN, ID_APPAREIL)},
            entry_type=DeviceEntryType.SERVICE,
            name=NOM_APPAREIL,
            manufacturer="Kanban familial",
            model="Kanban familial",
            sw_version=version,
            configuration_url=f"homeassistant://{URL_PANNEAU}",
        )

    @callback
    def demarrer(self) -> None:
        """Écoute le gestionnaire et la configuration de HA ; lance l'horloge.

        ``arreter`` retire tout ; il est appelé par ``async_unload_entry``
        (même si le déchargement échoue ensuite) et au déchargement de
        l'entrée (``async_on_unload``).
        """
        self._retraits = [
            self.manager.ecouter(self._sur_publication),
            self.hass.bus.async_listen(EVENT_CORE_CONFIG_UPDATE, self._sur_config),
        ]
        self.entree.async_on_unload(self.arreter)
        self._programmer_horloge()

    @callback
    def arreter(self) -> None:
        """Retire l'écouteur, l'horloge et l'écoute de la configuration (idempotent)."""
        retraits, self._retraits = self._retraits, []
        for retirer in retraits:
            retirer()
        self._arreter_horloge()

    @callback
    def inscrire(self, plateforme: PlateformeKanban) -> None:
        """Inscrit une plateforme et ajoute ses entités."""
        self.plateformes.append(plateforme)
        plateforme.demarrer()

    @property
    def actif(self) -> bool:
        """Le relais écoute et l'entrée est chargée ou en cours de chargement.

        ``setup_in_progress`` compte (revue P2-a) : un travail lancé au
        démarrage publie parfois avant ``loaded``. En déchargement et dans les
        états d'échec (``failed_unload`` après un refus des plateformes, où le
        relais écoute encore), plus rien n'est relayé.
        """
        return bool(self._retraits) and self.entree.state in _ETATS_ACTIFS

    @staticmethod
    def maintenant() -> datetime:
        """Maintenant, à l'heure locale de HA."""
        return dt_util.now()

    @callback
    def _sur_publication(self, publication: Publication) -> None:
        if not self.actif:
            return
        if all(c.collection in _COLLECTIONS_IGNOREES for c in publication.changements):
            return
        contexte = None if publication.origine is None else publication.origine.contexte
        for plateforme in self.plateformes:
            plateforme.rafraichir(contexte)
            plateforme.programmer_reconciliation()
        self._programmer_horloge()

    @callback
    def _sur_config(self, _event: Event[Any]) -> None:
        """Configuration de HA changée (fuseau compris) : tout est recalculé."""
        self._tout_rafraichir()

    @callback
    def _tout_rafraichir(self) -> None:
        for plateforme in self.plateformes:
            plateforme.rafraichir(None)
        self._programmer_horloge()

    @callback
    def _programmer_horloge(self) -> None:
        """Une seule minuterie, au prochain instant où un capteur change."""
        self._arreter_horloge()
        instant = prochain_instant(self.manager, self.maintenant())
        self._minuterie = async_track_point_in_time(
            self.hass, self._sur_horloge, instant
        )

    @callback
    def _sur_horloge(self, _instant: datetime) -> None:
        self._minuterie = None
        self._tout_rafraichir()

    @callback
    def _arreter_horloge(self) -> None:
        if self._minuterie is not None:
            self._minuterie()
            self._minuterie = None
