"""Calendrier ``calendar.kanban_echeances``, en lecture seule (lot P2-a).

Un événement par ticket ouvert (à faire, en cours, en attente, non archivé)
qui a une échéance : une journée sans heure, sinon de l'heure locale de HA à
30 minutes plus tard (section 3.9 de l'analyse). Titre du ticket, nom du
projet en description. La classe de base programme elle-même les passages à
« on » et « off ».
"""

from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING, Any

from homeassistant.components.calendar import CalendarEntity, CalendarEvent
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import dt as dt_util

from .const import PREFIXE_ENTITE
from .entites import CLE_RELAIS, EntiteKanban, PlateformeKanban, RelaisEntites
from .projections import evenement_courant, evenements, evenements_plage

if TYPE_CHECKING:
    from . import KanbanConfigEntry

PARALLEL_UPDATES = 0

UNIQUE_ID = "echeances"


async def async_setup_entry(
    hass: HomeAssistant,
    entry: KanbanConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Le calendrier des échéances (une seule entité)."""
    relais = hass.data[CLE_RELAIS]
    relais.inscrire(
        PlateformeKanban(
            relais,
            "calendar",
            async_add_entities,
            lambda: {UNIQUE_ID: lambda: CalendrierEcheances(relais)},
        )
    )


class CalendrierEcheances(EntiteKanban, CalendarEntity):
    """Les échéances des tickets ouverts. Aucune fonction d'écriture."""

    _attr_translation_key = "echeances"

    def __init__(self, relais: RelaisEntites) -> None:
        """``entity_id`` fixe : calendar.kanban_echeances."""
        super().__init__(relais)
        self._attr_unique_id = UNIQUE_ID
        self.entity_id = f"calendar.{PREFIXE_ENTITE}_echeances"
        self._evenements: list[CalendarEvent] = []

    def attendue(self) -> bool:
        """Toujours présent."""
        return True

    def calculer(self) -> Any:
        """Événements recalculés ; l'état est écrit s'ils ont changé.

        L'écriture d'état relance aussi les abonnés du calendrier
        (``calendar/event/subscribe``), comme le demande la documentation.
        """
        self._evenements = evenements(self.manager, dt_util.get_default_time_zone())
        return list(self._evenements)

    @property
    def event(self) -> CalendarEvent | None:
        """L'événement en cours, ou le prochain (relu à chaque écriture)."""
        return evenement_courant(self._evenements, dt_util.now())

    async def async_get_events(
        self, hass: HomeAssistant, start_date: datetime, end_date: datetime
    ) -> list[CalendarEvent]:
        """Événements qui chevauchent la plage (bornes exclusives)."""
        fuseau = dt_util.get_default_time_zone()
        return evenements_plage(
            evenements(self.manager, fuseau), start_date, end_date, fuseau
        )
