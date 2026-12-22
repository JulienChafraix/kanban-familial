"""Stockage 1.9 (lot P3-e) : modèles de tâches et origine des tickets, CA1."""

from __future__ import annotations

import copy
from typing import Any

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant

from custom_components.kanban_familial import const, storage
from custom_components.kanban_familial.const import STORAGE_KEY
from custom_components.kanban_familial.manager import KanbanManager

from .common import MockConfigEntry, fichier_stockage
from .test_storage_p1d import _donnees_1_2
from .test_storage_p3a import _donnees_1_5


def _donnees_1_8() -> dict[str, Any]:
    """Données 1.8 : la règle r1 et sa carte n° 1 (jeu de P3-a)."""
    return storage._migrer_1_8(storage._migrer_1_7(storage._migrer_1_6(_donnees_1_5())))


def _modele(ident: str = "m1") -> dict[str, Any]:
    """Un modèle « Ranger son linge » au format 1.9."""
    return {
        "id": ident,
        "nom": "Ranger son linge",
        "contenu": {
            "titre": "Ranger son linge",
            "projet": "maison",
            "description": "",
            "priorite": "normale",
            "etiquettes": [],
            "groupe": None,
            "heure": None,
            "picto": "🧺",
            "nature": "coup_de_main",
        },
        "pour": "chacun",
        "membres": [],
        "echeance": {"type": "aujourd_hui", "jours": None},
        "ordre": 1.0,
        "archive": False,
        "version": 1,
        "cree_par": None,
        "cree_le": "2026-12-01T10:00:00+00:00",
        "maj_le": "2026-12-01T10:00:00+00:00",
    }


async def _setup(hass: HomeAssistant) -> MockConfigEntry:
    entree = MockConfigEntry(domain=const.DOMAIN, data={})
    entree.add_to_hass(hass)
    await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    return entree


def test_etape_1_9() -> None:
    """CA1 : collection vide, modele_id nul ; idempotente ; tolérante."""
    une_fois = storage._migrer_1_9(_donnees_1_8())
    assert une_fois["modeles"] == {}
    assert {t["modele_id"] for t in une_fois["tickets"].values()} == {None}
    # Une collection déjà présente (retour d'une version plus récente) est
    # gardée telle quelle, comme une origine déjà posée.
    une_fois["modeles"] = {"m1": _modele()}
    premier = next(iter(une_fois["tickets"]))
    une_fois["tickets"][premier]["modele_id"] = "m1"
    deux_fois = storage._migrer_1_9(copy.deepcopy(une_fois))
    assert deux_fois == une_fois
    assert storage._migrer_1_9("pas un dict") == "pas un dict"  # type: ignore[arg-type]
    assert storage._migrer_1_9({"tickets": {"x": 1}}) == {
        "tickets": {"x": 1},
        "modeles": {},
    }
    # Une valeur qui n'est pas un objet est laissée telle quelle.
    assert storage._migrer_1_9({"modeles": [], "tickets": None}) == {
        "modeles": [],
        "tickets": None,
    }


async def test_fichier_1_8_migre(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : un fichier 1.8 passe en 1.9."""
    hass_storage[STORAGE_KEY] = fichier_stockage(_donnees_1_8(), 1, 8)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert (fichier["version"], fichier["minor_version"]) == (1, 17)
    assert fichier["data"]["modeles"] == {}
    assert {t["modele_id"] for t in fichier["data"]["tickets"].values()} == {None}


async def test_fichier_1_1_migre_jusqu_a_1_9(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : un fichier 1.1 passe par toutes les étapes jusqu'à 1.10 (P3-f)."""
    donnees = _donnees_1_2()
    for ticket in donnees["tickets"].values():
        for cle in ("version", "archive_le", "pris_par"):
            ticket.pop(cle, None)
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 1)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert fichier["minor_version"] == const.STORAGE_MINOR_VERSION == 17
    assert fichier["data"]["modeles"] == {}
    for ticket in fichier["data"]["tickets"].values():
        assert ticket["modele_id"] is None


async def test_mineure_1_18_acceptee(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : une mineure 1.18 est acceptée telle quelle (modèles gardés)."""
    donnees = storage._migrer_1_10(storage._migrer_1_9(_donnees_1_8()))
    donnees["modeles"] = {"m1": _modele()}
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
    assert manager.modele("m1").nom == "Ranger son linge"
    assert manager._serialiser() == donnees


async def test_premier_demarrage_en_1_9(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : le premier démarrage écrit en 1.10 (P3-f), avec une collection vide."""
    await _setup(hass)
    fichier = hass_storage[STORAGE_KEY]
    assert fichier["minor_version"] == 17
    assert fichier["data"]["modeles"] == {}


async def test_modeles_pas_un_objet_refuse(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : un ``modeles`` qui n'est pas un objet refuse le fichier, sans le réécrire."""
    donnees = _donnees_1_8()
    donnees["modeles"] = ["pas", "un", "objet"]
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 8)
    initial = copy.deepcopy(hass_storage[STORAGE_KEY])
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.SETUP_ERROR
    assert hass_storage[STORAGE_KEY] == initial


async def test_modeles_absents_d_un_fichier_1_9(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """Un fichier 1.9 sans ``modeles`` (modifié à la main) est relu, puis complété."""
    donnees = storage._migrer_1_9(_donnees_1_8())
    del donnees["modeles"]
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 9)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    assert hass_storage[STORAGE_KEY]["data"]["modeles"] == {}
