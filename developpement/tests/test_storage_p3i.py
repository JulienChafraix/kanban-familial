"""Stockage 1.13 (lot P3-i) : heure d'apparition des règles, CA1 et CA5.

L'étape 1.12 -> 1.13 pose ``heure_apparition: null`` sur chaque règle : toutes
les règles gardent la naissance à minuit de P3-d.
"""

from __future__ import annotations

import copy
from datetime import date, time
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util
from pytest_homeassistant.common import async_fire_time_changed

from custom_components.kanban_familial import const, storage
from custom_components.kanban_familial.const import STORAGE_KEY
from custom_components.kanban_familial.manager import KanbanManager

from .common import MockConfigEntry, fichier_stockage
from .test_storage_p1d import _donnees_1_2
from .test_storage_p3d import _donnees_1_7


def _donnees_1_12() -> dict[str, Any]:
    """Données 1.12 : la règle r1 (lundi et jeudi, échéance 20:00) et sa carte n° 1."""
    donnees = storage._migrer_1_10(
        storage._migrer_1_9(storage._migrer_1_8(_donnees_1_7()))
    )
    return storage._migrer_1_12(storage._migrer_1_11(donnees))


async def _setup(hass: HomeAssistant) -> MockConfigEntry:
    entree = MockConfigEntry(domain=const.DOMAIN, data={})
    entree.add_to_hass(hass)
    await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    return entree


# ---------------------------------------------------------------------------
# L'étape seule
# ---------------------------------------------------------------------------


def test_etape_1_13() -> None:
    """CA1 : ``heure_apparition: null`` sur chaque règle, et rien d'autre."""
    avant = _donnees_1_12()
    assert "heure_apparition" not in avant["recurrences"]["r1"]
    apres = storage._migrer_1_13(copy.deepcopy(avant))
    assert apres["recurrences"]["r1"]["heure_apparition"] is None
    del apres["recurrences"]["r1"]["heure_apparition"]
    assert apres == avant


def test_etape_1_13_idempotente_et_tolerante() -> None:
    """CA1 : une heure déjà présente (retour d'une version plus récente) est
    gardée ; les données mal formées sont rendues telles quelles."""
    une_fois = storage._migrer_1_13(_donnees_1_12())
    une_fois["recurrences"]["r1"]["heure_apparition"] = "17:30"
    deux_fois = storage._migrer_1_13(copy.deepcopy(une_fois))
    assert deux_fois == une_fois
    assert storage._migrer_1_13("pas un dict") == "pas un dict"  # type: ignore[arg-type]
    assert storage._migrer_1_13({"recurrences": None}) == {"recurrences": None}
    assert storage._migrer_1_13({"recurrences": {"x": 1}}) == {"recurrences": {"x": 1}}
    assert storage._migrer_1_13({}) == {}


def test_etape_enregistree() -> None:
    """CA1 : l'étape mène à 1.13, sans langue."""
    assert storage.MIGRATIONS[(1, 13)] is storage._migrer_1_13
    assert (1, 13) not in storage.ETAPES_AVEC_LANGUE


# ---------------------------------------------------------------------------
# Au chargement
# ---------------------------------------------------------------------------


async def test_fichier_1_12_migre(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : un fichier 1.12 est migré ; la règle n'a pas d'heure."""
    hass_storage[STORAGE_KEY] = fichier_stockage(_donnees_1_12(), 1, 12)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert (fichier["version"], fichier["minor_version"]) == (1, 17)
    assert fichier["data"]["recurrences"]["r1"]["heure_apparition"] is None
    manager: KanbanManager = entree.runtime_data
    assert manager.recurrence("r1").heure_apparition is None


async def test_fichier_1_1_migre_jusqu_a_la_courante(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : un fichier 1.1 passe par toutes les étapes jusqu'à la version courante."""
    donnees = _donnees_1_2()
    for ticket in donnees["tickets"].values():
        for cle in ("version", "archive_le", "pris_par"):
            ticket.pop(cle, None)
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 1)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert fichier["minor_version"] == const.STORAGE_MINOR_VERSION == 17
    for regle in fichier["data"]["recurrences"].values():
        assert regle["heure_apparition"] is None


async def test_mineure_1_18_acceptee(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : une mineure 1.18 est acceptée telle quelle (heure gardée)."""
    donnees = storage._migrer_1_15(
        storage._migrer_1_14(storage._migrer_1_13(_donnees_1_12()))
    )
    donnees["recurrences"]["r1"]["heure_apparition"] = "17:30"
    # P3-p : la 1.17 existe ; la mineure future est 1.18.
    donnees = storage._migrer_1_16(storage._migrer_1_15(donnees))
    donnees = storage._migrer_1_17(donnees)
    hass_storage[STORAGE_KEY] = fichier_stockage(copy.deepcopy(donnees), 1, 18)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    manager: KanbanManager = entree.runtime_data
    assert manager.recurrence("r1").heure_apparition == time(17, 30)
    assert manager._serialiser() == donnees


async def test_premier_demarrage(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : le premier démarrage écrit la version courante."""
    await _setup(hass)
    assert hass_storage[STORAGE_KEY]["minor_version"] == 17


async def test_regle_1_12_qui_attend_nait_a_minuit(
    hass: HomeAssistant, hass_storage: dict[str, Any], freezer: FrozenDateTimeFactory
) -> None:
    """CA1, CA5 : une règle 1.12 qui attend sa carte jeudi la voit naître à
    minuit, comme avant, avec l'annonce différée."""
    await hass.config.async_set_time_zone("Europe/Paris")
    freezer.move_to("2026-12-02T10:00:00+01:00")
    donnees = _donnees_1_12()
    donnees["tickets"]["carte_1"].update(
        {"statut": "fait", "fait_le": "2026-11-30T18:00:00+00:00"}
    )
    donnees["recurrences"]["r1"].update(
        {"derniere_date": "2026-11-30", "attendue_le": "2026-12-03"}
    )
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 12)
    entree = await _setup(hass)
    manager: KanbanManager = entree.runtime_data
    assert len([t for t in manager.tickets() if t.recurrence_id == "r1"]) == 1
    for texte in ("2026-12-02T22:59:00+00:00", "2026-12-02T23:00:00+00:00"):
        instant = dt_util.parse_datetime(texte)
        assert instant is not None
        freezer.move_to(instant)
        async_fire_time_changed(hass, instant)
        await hass.async_block_till_done()
    (carte,) = [t for t in manager.tickets() if t.occurrence == 2]
    assert (carte.echeance.date, carte.annonce_differee) == (date(2026, 12, 3), True)
    assert manager.recurrence("r1").attendue_le is None
