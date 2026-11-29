"""Calendrier calendar.kanban_echeances (lot P2-a, section 3.9) : CA13, CA14."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.components.calendar import CalendarEntityFeature
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from pytest_homeassistant.common import async_fire_time_changed
from pytest_homeassistant.typing import WebSocketGenerator

from .common import jeton
from .conftest import Kanban

CALENDRIER = "calendar.kanban_echeances"


async def _evenements(
    hass: HomeAssistant, debut: str, fin: str
) -> list[dict[str, Any]]:
    reponse = await hass.services.async_call(
        "calendar",
        "get_events",
        {"start_date_time": debut, "end_date_time": fin},
        target={"entity_id": CALENDRIER},
        blocking=True,
        return_response=True,
    )
    return reponse[CALENDRIER]["events"]


async def _paris(kanban: Kanban, freezer: FrozenDateTimeFactory) -> None:
    await kanban.hass.config.async_update(time_zone="Europe/Paris")
    freezer.move_to(datetime(2026, 12, 2, 9, 0, tzinfo=UTC))  # 10 h à Paris


async def test_entite_et_lecture_seule(kanban: Kanban) -> None:
    """CA13 : entity_id, unique_id, nom traduit, aucune fonction d'écriture."""
    hass = kanban.hass
    entree = er.async_get(hass).async_get(CALENDRIER)
    assert entree is not None
    assert entree.unique_id == "echeances"
    assert entree.translation_key == "echeances"
    etat = hass.states.get(CALENDRIER)
    assert etat.attributes["friendly_name"] == "Kanban Due dates"
    assert not etat.attributes.get("supported_features", 0) & (
        CalendarEntityFeature.CREATE_EVENT
        | CalendarEntityFeature.UPDATE_EVENT
        | CalendarEntityFeature.DELETE_EVENT
    )


async def test_evenements_avec_et_sans_heure(
    kanban: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """CA13 : journée et horaire de 30 min, fuseau de HA, filtres."""
    hass = kanban.hass
    await _paris(kanban, freezer)
    manager = kanban.manager
    await manager.async_modifier_ticket(
        kanban.tickets["e1"], echeance={"date": "2026-12-05"}
    )
    await manager.async_modifier_ticket(
        kanban.tickets["e2"], echeance={"date": "2026-12-04", "heure": "18:30"}
    )
    # Ni idée ni fait au calendrier.
    await manager.async_modifier_ticket(
        kanban.tickets["idee"], echeance={"date": "2026-12-04"}
    )
    await manager.async_modifier_ticket(
        kanban.tickets["fait_groupe"], echeance={"date": "2026-12-04"}
    )
    # L'action ne rend pas l'uid ; il est vérifié dans test_projections.
    evenements = await _evenements(
        hass, "2026-12-01T00:00:00+01:00", "2026-12-31T00:00:00+01:00"
    )
    assert evenements == [
        {
            "start": "2026-12-04T18:30:00+01:00",
            "end": "2026-12-04T19:00:00+01:00",
            "summary": "Mettre la table",
            "description": "Maison",
        },
        {
            "start": "2026-12-05",
            "end": "2026-12-06",
            "summary": "Ranger la chambre",
            "description": "Maison",
        },
    ]


async def test_fuseau_new_york(kanban: Kanban, freezer: FrozenDateTimeFactory) -> None:
    """CA13 : l'heure de l'échéance est l'heure locale de HA."""
    hass = kanban.hass
    await hass.config.async_update(time_zone="America/New_York")
    freezer.move_to(datetime(2026, 12, 2, 9, 0, tzinfo=UTC))
    await kanban.manager.async_modifier_ticket(
        kanban.tickets["e2"], echeance={"date": "2026-12-04", "heure": "18:30"}
    )
    (evenement,) = await _evenements(
        hass, "2026-12-04T00:00:00-05:00", "2026-12-05T00:00:00-05:00"
    )
    assert evenement["start"] == "2026-12-04T18:30:00-05:00"


async def test_jour_du_changement_d_heure(
    kanban: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """CA13, CL9 : passage à l'heure d'été, 02:30 n'existe pas à Paris."""
    hass = kanban.hass
    await _paris(kanban, freezer)
    await kanban.manager.async_modifier_ticket(
        kanban.tickets["e2"], echeance={"date": "2026-03-29", "heure": "02:30"}
    )
    (evenement,) = await _evenements(
        hass, "2026-03-29T00:00:00+01:00", "2026-03-30T00:00:00+02:00"
    )
    debut = datetime.fromisoformat(evenement["start"])
    fin = datetime.fromisoformat(evenement["end"])
    assert (fin - debut).total_seconds() == 30 * 60


async def test_plage_bornes_exclusives(
    kanban: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """CA14 : un événement qui touche la plage sans la chevaucher est exclu."""
    hass = kanban.hass
    await _paris(kanban, freezer)
    await kanban.manager.async_modifier_ticket(
        kanban.tickets["e2"], echeance={"date": "2026-12-04", "heure": "18:30"}
    )
    assert not await _evenements(
        hass, "2026-12-04T19:00:00+01:00", "2026-12-04T20:00:00+01:00"
    )
    assert not await _evenements(
        hass, "2026-12-04T17:00:00+01:00", "2026-12-04T18:30:00+01:00"
    )
    assert await _evenements(
        hass, "2026-12-04T18:59:00+01:00", "2026-12-04T20:00:00+01:00"
    )


async def test_etat_on_off_et_prochain(
    kanban: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """CA14 : event = en cours ou prochain ; on pendant, off après ; retard ignoré."""
    hass = kanban.hass
    await _paris(kanban, freezer)
    manager = kanban.manager
    # Un retard d'hier n'est pas « le prochain ».
    await manager.async_modifier_ticket(
        kanban.tickets["e1"], echeance={"date": "2026-12-01", "heure": "08:00"}
    )
    await manager.async_modifier_ticket(
        kanban.tickets["e2"], echeance={"date": "2026-12-02", "heure": "18:00"}
    )
    etat = hass.states.get(CALENDRIER)
    assert etat.state == "off"
    assert etat.attributes["message"] == "Mettre la table"
    assert etat.attributes["start_time"] == "2026-12-02 18:00:00"

    instant = datetime(2026, 12, 2, 17, 0, 1, tzinfo=UTC)  # 18:00:01 à Paris
    freezer.move_to(instant)
    async_fire_time_changed(hass, instant)
    await hass.async_block_till_done()
    assert hass.states.get(CALENDRIER).state == "on"

    instant = datetime(2026, 12, 2, 17, 30, 1, tzinfo=UTC)
    freezer.move_to(instant)
    async_fire_time_changed(hass, instant)
    await hass.async_block_till_done()
    etat = hass.states.get(CALENDRIER)
    assert etat.state == "off"
    assert "message" not in etat.attributes


async def test_mise_a_jour_et_abonnes(
    kanban: Kanban,
    freezer: FrozenDateTimeFactory,
    hass_ws_client: WebSocketGenerator,
) -> None:
    """CA14 : une écriture qui change les échéances prévient les abonnés."""
    hass = kanban.hass
    await _paris(kanban, freezer)
    ws = await hass_ws_client(
        hass, await jeton(hass, kanban.utilisateurs["parent_admin"])
    )
    await ws.send_json_auto_id(
        {
            "type": "calendar/event/subscribe",
            "entity_id": CALENDRIER,
            "start": "2026-12-01T00:00:00+01:00",
            "end": "2026-12-31T00:00:00+01:00",
        }
    )
    reponse = await ws.receive_json()
    assert reponse["success"], reponse
    premier = await ws.receive_json()
    assert premier["event"]["events"] == []

    await kanban.manager.async_modifier_ticket(
        kanban.tickets["e1"], echeance={"date": "2026-12-05"}
    )
    await hass.async_block_till_done()
    suivant = await ws.receive_json()
    assert [e["summary"] for e in suivant["event"]["events"]] == ["Ranger la chambre"]
    assert hass.states.get(CALENDRIER).attributes["message"] == "Ranger la chambre"
