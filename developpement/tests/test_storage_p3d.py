"""Stockage 1.8 (lot P3-d) : apparition, date attendue et annonce différée, CA1.

Aussi la réparation (CA15) d'un fichier réécrit par la 1.0.0 (retour arrière).
"""

from __future__ import annotations

import copy
from datetime import date
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant

from custom_components.kanban_familial import const, storage
from custom_components.kanban_familial.const import STORAGE_KEY, Apparition, Statut
from custom_components.kanban_familial.manager import KanbanManager

from .common import LUNDI_10H, MockConfigEntry, fichier_stockage
from .test_storage_p1d import _donnees_1_2
from .test_storage_p3a import _donnees_1_5


def _donnees_1_7() -> dict[str, Any]:
    """Données 1.7 : la règle r1 (lundi et jeudi) et sa carte n° 1 du lundi."""
    return storage._migrer_1_7(storage._migrer_1_6(_donnees_1_5()))


async def _setup(hass: HomeAssistant) -> MockConfigEntry:
    entree = MockConfigEntry(domain=const.DOMAIN, data={})
    entree.add_to_hass(hass)
    await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    return entree


def test_etape_1_8() -> None:
    """CA1 : valeurs de 3.2 ; idempotente ; tolérante."""
    une_fois = storage._migrer_1_8(_donnees_1_7())
    regle = une_fois["recurrences"]["r1"]
    assert (regle["apparition"], regle["attendue_le"]) == ("le_jour_meme", None)
    assert {t["annonce_differee"] for t in une_fois["tickets"].values()} == {False}
    # Une valeur déjà présente (retour d'une version plus récente) est gardée.
    regle["apparition"] = "des_que_faite"
    regle["attendue_le"] = "2026-12-03"
    deux_fois = storage._migrer_1_8(copy.deepcopy(une_fois))
    assert deux_fois == une_fois
    assert storage._migrer_1_8("pas un dict") == "pas un dict"  # type: ignore[arg-type]
    assert storage._migrer_1_8({"recurrences": {"x": 1}, "tickets": {"y": 2}}) == {
        "recurrences": {"x": 1},
        "tickets": {"y": 2},
    }
    assert storage._migrer_1_8({"recurrences": None}) == {"recurrences": None}


async def test_fichier_1_7_migre(
    hass: HomeAssistant, hass_storage: dict[str, Any], freezer: FrozenDateTimeFactory
) -> None:
    """CA1 : un fichier 1.7 passe en 1.8 ; toutes les règles en « le jour même »."""
    await hass.config.async_set_time_zone("Europe/Paris")
    freezer.move_to(LUNDI_10H)
    hass_storage[STORAGE_KEY] = fichier_stockage(_donnees_1_7(), 1, 7)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert (fichier["version"], fichier["minor_version"]) == (1, 17)
    assert fichier["data"]["recurrences"]["r1"]["apparition"] == "le_jour_meme"
    assert fichier["data"]["recurrences"]["r1"]["attendue_le"] is None
    assert {t["annonce_differee"] for t in fichier["data"]["tickets"].values()} == {
        False
    }


async def test_fichier_1_1_migre_jusqu_a_1_8(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : un fichier 1.1 passe par toutes les étapes jusqu'à 1.8."""
    donnees = _donnees_1_2()
    for ticket in donnees["tickets"].values():
        for cle in ("version", "archive_le", "pris_par"):
            ticket.pop(cle, None)
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 1)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert fichier["minor_version"] == const.STORAGE_MINOR_VERSION == 17
    for ticket in fichier["data"]["tickets"].values():
        assert ticket["annonce_differee"] is False
    for regle in fichier["data"]["recurrences"].values():
        assert regle["apparition"] == "le_jour_meme"


async def test_mineure_1_18_acceptee(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : une mineure 1.18 est acceptée telle quelle (valeurs P3-d gardées)."""
    donnees = storage._migrer_1_10(
        storage._migrer_1_9(storage._migrer_1_8(_donnees_1_7()))
    )
    donnees["recurrences"]["r1"]["apparition"] = "des_que_faite"
    # De P3-g à P3-k : la 1.15 existe ; la mineure future est 1.16.
    donnees = storage._migrer_1_12(storage._migrer_1_11(donnees))
    donnees = storage._migrer_1_15(storage._migrer_1_14(storage._migrer_1_13(donnees)))
    # P3-p : la 1.17 existe ; la mineure future est 1.18.
    donnees = storage._migrer_1_16(storage._migrer_1_15(donnees))
    donnees = storage._migrer_1_17(donnees)
    hass_storage[STORAGE_KEY] = fichier_stockage(copy.deepcopy(donnees), 1, 18)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    manager: KanbanManager = entree.runtime_data
    assert manager.recurrence("r1").apparition is Apparition.DES_QUE_FAITE
    assert manager._serialiser() == donnees


async def test_premier_demarrage_en_1_8(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : le premier démarrage écrit en 1.8."""
    await _setup(hass)
    assert hass_storage[STORAGE_KEY]["minor_version"] == 17


async def test_carte_future_gardee(
    hass: HomeAssistant, hass_storage: dict[str, Any], freezer: FrozenDateTimeFactory
) -> None:
    """CA1 : une règle 1.7 dont la carte ouverte est datée jeudi la garde, ouverte ;
    aucune date attendue. À son passage en Fait, la suivante est attendue."""
    await hass.config.async_set_time_zone("Europe/Paris")
    freezer.move_to(LUNDI_10H)
    donnees = _donnees_1_7()
    donnees["tickets"]["carte_1"]["echeance"] = {"date": "2026-12-03", "heure": "20:00"}
    donnees["recurrences"]["r1"]["derniere_date"] = "2026-12-03"
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 7)
    entree = await _setup(hass)
    manager: KanbanManager = entree.runtime_data
    regle = manager.recurrence("r1")
    assert (regle.apparition, regle.attendue_le) == (Apparition.LE_JOUR_MEME, None)
    carte = manager.carte_ouverte(regle)
    assert carte is not None
    assert (carte.id, carte.statut) == ("carte_1", Statut.A_FAIRE)
    await manager.async_modifier_ticket("carte_1", statut="fait")
    regle = manager.recurrence("r1")
    assert (regle.attendue_le, regle.derniere_occurrence) == (date(2026, 12, 7), 1)
    assert len([t for t in manager.tickets() if t.recurrence_id == "r1"]) == 1


async def test_reparation_apres_retour_arriere(
    hass: HomeAssistant, hass_storage: dict[str, Any], freezer: FrozenDateTimeFactory
) -> None:
    """CA15 : fichier 1.7 réécrit par la 1.0.0 : la règle attendait sa carte, sa
    dernière carte est faite. Au démarrage, la date attendue est recalculée."""
    await hass.config.async_set_time_zone("Europe/Paris")
    freezer.move_to(LUNDI_10H)
    donnees = _donnees_1_7()
    donnees["tickets"]["carte_1"].update(
        {"statut": "fait", "fait_le": "2026-11-30T08:30:00+00:00"}
    )
    donnees["recurrences"]["r1"]["derniere_date"] = "2026-11-30"
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 7)
    entree = await _setup(hass)
    manager: KanbanManager = entree.runtime_data
    regle = manager.recurrence("r1")
    assert (regle.attendue_le, regle.derniere_occurrence) == (date(2026, 12, 3), 1)
    assert hass_storage[STORAGE_KEY]["data"]["recurrences"]["r1"]["attendue_le"] == (
        "2026-12-03"
    )
