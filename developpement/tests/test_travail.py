"""Travail quotidien (lot P2-b, 3.8) : CA13 à CA15, horloge figée.

Fuseau de HA : Europe/Paris (UTC+1 en décembre, UTC+2 en été). Le travail
tourne à 08:00 heure locale et au démarrage de l'entrée.
"""

from __future__ import annotations

from datetime import datetime
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util
import pytest
from pytest_homeassistant.common import async_capture_events, async_fire_time_changed

from custom_components.kanban_familial.const import (
    DOMAIN,
    EVENEMENT_ARCHIVE,
    EVENEMENT_RELANCE,
)
from custom_components.kanban_familial.manager import KanbanManager

from .common import MockConfigEntry
from .conftest import recharger


def _utc(texte: str) -> datetime:
    valeur = dt_util.parse_datetime(texte)
    assert valeur is not None
    return valeur


async def _aller(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, texte: str
) -> None:
    """Avance l'horloge et déclenche les minuteries échues."""
    instant = _utc(texte)
    freezer.move_to(instant)
    async_fire_time_changed(hass, instant)
    await hass.async_block_till_done()


async def _creer_a(
    manager: KanbanManager,
    freezer: FrozenDateTimeFactory,
    texte: str,
    titre: str,
    **champs: Any,
) -> str:
    """Crée un ticket à un instant donné, puis revient à l'instant courant."""
    maintenant = dt_util.utcnow()
    freezer.move_to(_utc(texte))
    ticket = await manager.async_creer_ticket(titre, "maison", **champs)
    freezer.move_to(maintenant)
    return ticket.id


@pytest.fixture
async def tableau(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    freezer: FrozenDateTimeFactory,
) -> tuple[MockConfigEntry, dict[str, str]]:
    """Entrée chargée le 10/12/2026 à 06:00 (Paris), avec des tickets.

    - ``vieux`` : fait le 20/11 (plus de 14 jours) ; ``recent`` : fait le 9/12 ;
    - ``aujourd_hui``, ``passee`` (5/12) et ``futur`` (11/12) : en attente avec
      une date de relance ; ``sans_date`` : en attente sans relance.
    """
    await hass.config.async_set_time_zone("Europe/Paris")
    freezer.move_to(_utc("2026-12-10T05:00:00+00:00"))
    entree = MockConfigEntry(domain=DOMAIN, data={})
    entree.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    manager: KanbanManager = entree.runtime_data
    tickets = {
        "vieux": await _creer_a(
            manager, freezer, "2026-11-20T10:00:00+00:00", "Vieux", statut="fait"
        ),
        "recent": await _creer_a(
            manager, freezer, "2026-12-09T10:00:00+00:00", "Récent", statut="fait"
        ),
    }
    for nom, date in (
        ("sans_date", None),
        ("aujourd_hui", "2026-12-10"),
        ("passee", "2026-12-05"),
        ("futur", "2026-12-11"),
    ):
        ticket = await manager.async_creer_ticket(
            nom,
            "maison",
            statut="en_attente",
            attente={"motif": f"Motif {nom}", "relance_le": date},
        )
        tickets[nom] = ticket.id
    return entree, tickets


def _manager(entree: MockConfigEntry) -> KanbanManager:
    return entree.runtime_data


async def test_huit_heures(
    hass: HomeAssistant,
    tableau: tuple[MockConfigEntry, dict[str, str]],
    freezer: FrozenDateTimeFactory,
) -> None:
    """CA13 à CA15 : rien à 07:59 ; à 08:00, archivage puis relance."""
    entree, tickets = tableau
    manager = _manager(entree)
    archives = async_capture_events(hass, EVENEMENT_ARCHIVE)
    relances = async_capture_events(hass, EVENEMENT_RELANCE)
    await _aller(hass, freezer, "2026-12-10T06:59:00+00:00")
    assert archives == [] and relances == []

    await _aller(hass, freezer, "2026-12-10T07:00:00+00:00")
    assert [e.data["ticket_id"] for e in archives] == [tickets["vieux"]]
    assert manager.ticket(tickets["recent"]).archive_le is None
    assert [e.data["ticket_id"] for e in relances] == [
        tickets["passee"],
        tickets["aujourd_hui"],
    ]
    assert {e.data["acteur"]["systeme"] for e in archives + relances} == {True}
    # Relancés : toujours en attente, motif gardé, en tête de colonne.
    colonne = sorted(
        (t for t in manager.tickets_actifs() if t.statut == "en_attente"),
        key=lambda t: t.ordre,
    )
    assert [t.id for t in colonne[:2]] == [tickets["passee"], tickets["aujourd_hui"]]
    relance = manager.ticket(tickets["aujourd_hui"])
    assert relance.attente.motif == "Motif aujourd_hui"
    assert relance.attente.relance_faite is True
    assert manager.ticket(tickets["futur"]).attente.relance_faite is False
    assert manager.ticket(tickets["sans_date"]).attente.relance_faite is False

    # Le lendemain à 08:00 : le ticket « futur » ; les autres ne reviennent pas.
    await _aller(hass, freezer, "2026-12-11T07:00:00+00:00")
    assert [e.data["ticket_id"] for e in relances][2:] == [tickets["futur"]]


async def test_demarrage_la_nuit(
    hass: HomeAssistant,
    tableau: tuple[MockConfigEntry, dict[str, str]],
    freezer: FrozenDateTimeFactory,
) -> None:
    """CA13 : démarrage à 03:00 : archivage seul ; la relance attend 08:00."""
    entree, tickets = tableau
    freezer.move_to(_utc("2026-12-10T02:00:00+00:00"))
    manager = await recharger(hass, entree)
    assert manager.ticket(tickets["vieux"]).archive_le is not None
    assert manager.ticket(tickets["aujourd_hui"]).attente.relance_faite is False
    await _aller(hass, freezer, "2026-12-10T07:00:00+00:00")
    assert manager.ticket(tickets["aujourd_hui"]).attente.relance_faite is True


async def test_demarrage_dans_la_journee(
    hass: HomeAssistant,
    tableau: tuple[MockConfigEntry, dict[str, str]],
    freezer: FrozenDateTimeFactory,
) -> None:
    """CA13, CA15 : démarrage à 10:00 : les deux ; un second démarrage ne relance rien."""
    entree, tickets = tableau
    freezer.move_to(_utc("2026-12-10T09:00:00+00:00"))
    relances = async_capture_events(hass, EVENEMENT_RELANCE)
    manager = await recharger(hass, entree)
    assert manager.ticket(tickets["vieux"]).archive_le is not None
    assert len(relances) == 2
    versions = {t.id: t.version for t in manager.tickets()}
    manager = await recharger(hass, entree)
    assert len(relances) == 2
    assert {t.id: t.version for t in manager.tickets()} == versions


async def test_relance_faite_selon_la_date(
    hass: HomeAssistant,
    tableau: tuple[MockConfigEntry, dict[str, str]],
    freezer: FrozenDateTimeFactory,
) -> None:
    """CA15 : changer relance_le remet le drapeau ; un autre champ le garde."""
    entree, tickets = tableau
    manager = _manager(entree)
    ident = tickets["aujourd_hui"]
    await _aller(hass, freezer, "2026-12-10T07:00:00+00:00")
    await manager.async_modifier_ticket(ident, titre="Appeler le plombier")
    assert manager.ticket(ident).attente.relance_faite is True
    await manager.async_modifier_ticket(
        ident, attente={"motif": "Autre motif", "relance_le": "2026-12-10"}
    )
    assert manager.ticket(ident).attente.relance_faite is True
    await manager.async_modifier_ticket(
        ident, attente={"motif": "Autre motif", "relance_le": "2026-12-12"}
    )
    assert manager.ticket(ident).attente.relance_faite is False
    # Sortie puis retour en attente : drapeau à faux.
    await manager.async_modifier_ticket(ident, statut="a_faire")
    await manager.async_modifier_ticket(
        ident, statut="en_attente", attente={"motif": "x", "relance_le": "2026-12-10"}
    )
    assert manager.ticket(ident).attente.relance_faite is False


async def test_archivage_coupe(
    hass: HomeAssistant,
    tableau: tuple[MockConfigEntry, dict[str, str]],
    freezer: FrozenDateTimeFactory,
) -> None:
    """CA14 : archiver_fait faux : aucun archivage, la relance continue."""
    entree, tickets = tableau
    manager = _manager(entree)
    await manager.async_modifier_reglages(archiver_fait=False)
    await _aller(hass, freezer, "2026-12-10T07:00:00+00:00")
    assert manager.ticket(tickets["vieux"]).archive_le is None
    assert manager.ticket(tickets["passee"]).attente.relance_faite is True


async def test_reglage_de_jours(
    hass: HomeAssistant,
    tableau: tuple[MockConfigEntry, dict[str, str]],
    freezer: FrozenDateTimeFactory,
) -> None:
    """CA14 : le nombre de jours vient des réglages ; une seule publication."""
    entree, tickets = tableau
    manager = _manager(entree)
    await manager.async_modifier_reglages(archiver_fait_apres_jours=1)
    publications: list[Any] = []
    manager.ecouter(publications.append)
    await _aller(hass, freezer, "2026-12-10T07:00:00+00:00")
    assert manager.ticket(tickets["vieux"]).archive_le is not None
    # Fenêtre glissante : fait il y a 21 heures, pas encore un jour.
    assert manager.ticket(tickets["recent"]).archive_le is None
    # Une publication pour l'archivage, une pour la relance.
    assert len(publications) == 2
    await _aller(hass, freezer, "2026-12-11T07:00:00+00:00")
    assert manager.ticket(tickets["recent"]).archive_le is not None


async def test_fait_sans_fait_le(
    hass: HomeAssistant,
    tableau: tuple[MockConfigEntry, dict[str, str]],
    freezer: FrozenDateTimeFactory,
) -> None:
    """CL10 : un fait sans fait_le n'est jamais archivé automatiquement."""
    entree, tickets = tableau
    manager = _manager(entree)
    vieux = manager.ticket(tickets["vieux"])
    manager._tickets[vieux.id] = type(vieux).from_dict(
        {**vieux.as_dict(), "fait_le": None}
    )
    await _aller(hass, freezer, "2026-12-10T07:00:00+00:00")
    assert manager.ticket(tickets["vieux"]).archive_le is None


async def test_changement_d_heure(
    hass: HomeAssistant, hass_storage: dict[str, Any], freezer: FrozenDateTimeFactory
) -> None:
    """CA13 : fin de l'heure d'été (25/10/2026) : toujours 08:00 heure locale."""
    await hass.config.async_set_time_zone("Europe/Paris")
    freezer.move_to(_utc("2026-10-24T04:00:00+00:00"))  # 06:00 CEST
    entree = MockConfigEntry(domain=DOMAIN, data={})
    entree.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    manager: KanbanManager = entree.runtime_data
    ids = {}
    for date in ("2026-10-24", "2026-10-25"):
        ticket = await manager.async_creer_ticket(
            date,
            "maison",
            statut="en_attente",
            attente={"motif": "m", "relance_le": date},
        )
        ids[date] = ticket.id
    await _aller(hass, freezer, "2026-10-24T06:00:00+00:00")  # 08:00 CEST
    assert manager.ticket(ids["2026-10-24"]).attente.relance_faite is True
    await _aller(hass, freezer, "2026-10-25T06:00:00+00:00")  # 07:00 CET
    assert manager.ticket(ids["2026-10-25"]).attente.relance_faite is False
    await _aller(hass, freezer, "2026-10-25T07:00:00+00:00")  # 08:00 CET
    assert manager.ticket(ids["2026-10-25"]).attente.relance_faite is True


async def test_dechargement_et_rechargement(
    hass: HomeAssistant,
    tableau: tuple[MockConfigEntry, dict[str, str]],
    freezer: FrozenDateTimeFactory,
) -> None:
    """CA13 : déchargée, plus de minuterie ; rechargée, le travail reprend."""
    entree, tickets = tableau
    manager = _manager(entree)
    assert f"{DOMAIN}_travail" in hass.data
    assert await hass.config_entries.async_unload(entree.entry_id)
    await hass.async_block_till_done()
    assert entree.state is ConfigEntryState.NOT_LOADED
    assert f"{DOMAIN}_travail" not in hass.data
    await _aller(hass, freezer, "2026-12-10T07:00:00+00:00")
    assert manager.ticket(tickets["passee"]).attente.relance_faite is False

    assert await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    nouveau = _manager(entree)
    # Rechargée à 08:00 passées : rattrapage immédiat.
    assert nouveau.ticket(tickets["passee"]).attente.relance_faite is True
    assert nouveau.ticket(tickets["vieux"]).archive_le is not None
