"""Stockage 1.10 (lot P3-f) : réglage de langue, CA2."""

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
from .test_storage_p3e import _donnees_1_8


def _donnees_1_9() -> dict[str, Any]:
    """Données 1.9 (jeu de P3-a) : la règle r1 et sa carte n° 1, sans langue.

    Le jeu de P3-a écrit ses réglages avec ``Reglages().as_dict()``, qui porte
    la langue depuis P3-f : on la retire, comme dans un vrai fichier 1.9.
    """
    donnees = storage._migrer_1_9(_donnees_1_8())
    donnees["reglages"].pop("langue", None)
    return donnees


async def _setup(hass: HomeAssistant) -> MockConfigEntry:
    entree = MockConfigEntry(domain=const.DOMAIN, data={})
    entree.add_to_hass(hass)
    await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    return entree


def test_etape_1_10() -> None:
    """CA2 : ``langue`` à « auto » ; idempotente ; tolérante."""
    donnees = _donnees_1_9()
    assert "langue" not in donnees["reglages"]
    une_fois = storage._migrer_1_10(copy.deepcopy(donnees))
    assert une_fois["reglages"] == {**donnees["reglages"], "langue": "auto"}
    # Une langue déjà présente (retour d'une version plus récente) est gardée.
    une_fois["reglages"]["langue"] = "en"
    deux_fois = storage._migrer_1_10(copy.deepcopy(une_fois))
    assert deux_fois == une_fois
    assert deux_fois["reglages"]["langue"] == "en"
    assert storage._migrer_1_10("pas un dict") == "pas un dict"  # type: ignore[arg-type]
    # Réglages absents ou mal formés : laissés tels quels (le chargement
    # prend les valeurs par défaut, ou refuse le fichier).
    assert storage._migrer_1_10({}) == {}
    assert storage._migrer_1_10({"reglages": []}) == {"reglages": []}


async def test_fichier_1_9_migre(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA2 : un fichier 1.9 sans langue passe en 1.10 avec « auto »."""
    hass_storage[STORAGE_KEY] = fichier_stockage(_donnees_1_9(), 1, 9)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert (fichier["version"], fichier["minor_version"]) == (1, 17)
    assert fichier["data"]["reglages"]["langue"] == "auto"
    manager: KanbanManager = entree.runtime_data
    assert manager.reglages().langue == "auto"


async def test_fichier_1_9_langue_gardee(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA2 : idempotente au chargement : une langue déjà posée est gardée."""
    donnees = _donnees_1_9()
    donnees["reglages"]["langue"] = "en"
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 9)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    assert hass_storage[STORAGE_KEY]["data"]["reglages"]["langue"] == "en"
    assert entree.runtime_data.reglages().langue == "en"


async def test_fichier_1_1_migre_jusqu_a_1_10(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA2 : un fichier 1.1 passe par toutes les étapes jusqu'à 1.10."""
    donnees = _donnees_1_2()
    for ticket in donnees["tickets"].values():
        for cle in ("version", "archive_le", "pris_par"):
            ticket.pop(cle, None)
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 1)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert fichier["minor_version"] == const.STORAGE_MINOR_VERSION == 17
    assert fichier["data"]["reglages"]["langue"] == "auto"
    assert fichier["data"]["modeles"] == {}


async def test_mineure_1_18_acceptee(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA2 : une mineure 1.18 est acceptée telle quelle, langue inconnue comprise.

    Retour arrière depuis une version future à trois langues : le code ``de``
    est relu et gardé ; il se lit comme « auto ».
    """
    donnees = storage._migrer_1_10(_donnees_1_9())
    donnees["reglages"]["langue"] = "de"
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
    assert manager.reglages().langue == "de"
    assert manager._serialiser() == donnees


async def test_premier_demarrage_en_1_10(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA2 : le premier démarrage écrit en 1.10, langue « auto »."""
    await _setup(hass)
    fichier = hass_storage[STORAGE_KEY]
    assert fichier["minor_version"] == 17
    assert fichier["data"]["reglages"]["langue"] == "auto"


async def test_langue_mal_formee_refusee(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : une langue mal formée refuse le fichier, sans le réécrire."""
    donnees = storage._migrer_1_10(_donnees_1_9())
    donnees["reglages"]["langue"] = "Français"
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 10)
    initial = copy.deepcopy(hass_storage[STORAGE_KEY])
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.SETUP_ERROR
    assert hass_storage[STORAGE_KEY] == initial
