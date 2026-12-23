"""Stockage 1.6 (lot P3-a) : ancres et état des règles de récurrence, CA1."""

from __future__ import annotations

import copy
from datetime import date
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant

from custom_components.kanban_familial import const, storage
from custom_components.kanban_familial.const import STORAGE_KEY
from custom_components.kanban_familial.manager import KanbanManager

from .common import LUNDI_10H, MockConfigEntry, fichier_stockage
from .test_storage_p1d import _donnees_1_2
from .test_storage_p2b import _donnees_1_4


def _donnees_1_5() -> dict[str, Any]:
    """Données 1.5 avec une règle active, rotation Enfant 1, et sa carte n° 1."""
    donnees = storage._migrer_1_5(_donnees_1_4())
    donnees["recurrences"] = {
        "r1": {
            "id": "r1",
            "regle": "FREQ=WEEKLY;BYDAY=MO,TH",
            "debut": "2026-11-30",
            "base": "dates_fixes",
            "qui": {"mode": "tour_de_role", "membres": ["enfant_1"]},
            "fin": {"type": "jamais", "date": None, "nombre": None},
            "modele": {
                "titre": "Sortir les poubelles",
                "projet": "maison",
                "description": "",
                "priorite": "normale",
                "etiquettes": [],
                "groupe": None,
                "heure": "20:00",
                "picto": None,
                "nature": None,
            },
            "derniere_occurrence": 1,
            "active": True,
            "cree_par": None,
            "cree_le": "2026-11-28T09:00:00+00:00",
            "maj_le": "2026-11-28T09:00:00+00:00",
        }
    }
    carte = copy.deepcopy(next(iter(donnees["tickets"].values())))
    carte.update(
        {
            "id": "carte_1",
            "projet": "maison",
            "statut": "a_faire",
            "assignes": ["enfant_1"],
            "groupe": None,
            "attente": None,
            "echeance": {"date": "2026-11-30", "heure": "20:00"},
            "recurrence_id": "r1",
            "occurrence": 1,
        }
    )
    donnees["tickets"]["carte_1"] = carte
    return donnees


async def _setup(hass: HomeAssistant) -> MockConfigEntry:
    entree = MockConfigEntry(domain=const.DOMAIN, data={})
    entree.add_to_hass(hass)
    await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    return entree


def test_etape_1_6() -> None:
    """CA1 : valeurs de 4.3 ; idempotente ; tolérante."""
    une_fois = storage._migrer_1_6(_donnees_1_5())
    regle = une_fois["recurrences"]["r1"]
    assert (
        regle["version"],
        regle["derniere_date"],
        regle["dernier_membre"],
        regle["terminee_le"],
    ) == (1, None, None, None)
    # Une valeur déjà présente (retour d'une version plus récente) est gardée.
    regle["version"] = 4
    regle["dernier_membre"] = "enfant_1"
    deux_fois = storage._migrer_1_6(copy.deepcopy(une_fois))
    assert deux_fois == une_fois
    assert storage._migrer_1_6("pas un dict") == "pas un dict"  # type: ignore[arg-type]
    assert storage._migrer_1_6({"recurrences": {"x": 1}}) == {"recurrences": {"x": 1}}
    assert storage._migrer_1_6({"recurrences": None}) == {"recurrences": None}


async def test_fichier_1_5_migre(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : un fichier 1.5 est chargé et réécrit en 1.6."""
    hass_storage[STORAGE_KEY] = fichier_stockage(_donnees_1_5(), 1, 5)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert (fichier["version"], fichier["minor_version"]) == (1, 17)
    assert fichier["data"]["recurrences"]["r1"]["version"] == 1
    assert fichier["data"]["recurrences"]["r1"]["derniere_date"] is None
    manager: KanbanManager = entree.runtime_data
    assert manager.recurrence("r1").version == 1


async def test_fichier_1_1_migre_jusqu_a_1_6(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : un fichier 1.1 passe par toutes les étapes jusqu'à 1.6."""
    donnees = _donnees_1_2()
    for ticket in donnees["tickets"].values():
        for cle in ("version", "archive_le", "pris_par"):
            ticket.pop(cle, None)
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 1)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert fichier["minor_version"] == 17
    for regle in fichier["data"]["recurrences"].values():
        assert regle["version"] == 1
        assert regle["terminee_le"] is None


async def test_mineure_1_18_acceptee(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : une mineure 1.18 est acceptée telle quelle (ancres gardées)."""
    donnees = storage._migrer_1_6(_donnees_1_5())
    donnees = storage._migrer_1_10(
        storage._migrer_1_9(storage._migrer_1_8(storage._migrer_1_7(donnees)))
    )
    donnees["recurrences"]["r1"].update(
        {"version": 3, "derniere_date": "2026-11-30", "dernier_membre": "enfant_1"}
    )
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
    assert manager.recurrence("r1").derniere_date == date(2026, 11, 30)
    assert manager._serialiser() == donnees


async def test_premier_demarrage_en_1_7(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : le premier démarrage écrit en 1.7 (depuis P3-b)."""
    await _setup(hass)
    fichier = hass_storage[STORAGE_KEY]
    assert fichier["minor_version"] == const.STORAGE_MINOR_VERSION == 17
    assert fichier["data"]["recurrences"] == {}


async def test_regle_migree_aux_ancres_nulles(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    freezer: FrozenDateTimeFactory,
) -> None:
    """CA1, 4.3 : une règle migrée se calcule depuis sa dernière carte."""
    await hass.config.async_set_time_zone("Europe/Paris")
    freezer.move_to(LUNDI_10H)
    hass_storage[STORAGE_KEY] = fichier_stockage(_donnees_1_5(), 1, 5)
    entree = await _setup(hass)
    manager: KanbanManager = entree.runtime_data
    apercu = manager.apercu_recurrence(recurrence_id="r1", nombre=1)
    assert apercu["prochaines"][0]["date"] == "2026-12-03"
    assert apercu["carte_ouverte"] == "carte_1"
    await manager.async_modifier_ticket("carte_1", statut="fait")
    regle = manager.recurrence("r1")
    # P3-d : la règle migrée passe « le jour même » ; la carte du jeudi est
    # attendue (calculée depuis la dernière carte), pas encore créée.
    assert (regle.derniere_occurrence, regle.attendue_le, regle.version) == (
        1,
        date(2026, 12, 3),
        2,
    )
