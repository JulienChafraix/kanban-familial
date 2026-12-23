"""Stockage 1.4 (lot P2-a) : archivage des membres et des groupes, CA19."""

from __future__ import annotations

import copy
from typing import Any

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant

from custom_components.kanban_familial import const, storage
from custom_components.kanban_familial.const import STORAGE_KEY

from .common import MockConfigEntry, fichier_stockage
from .test_storage_p1d import _donnees_1_2


def _donnees_1_3() -> dict[str, Any]:
    donnees = storage._migrer_1_3(_donnees_1_2())
    donnees["membres"] = {
        "enfant_1": {
            "id": "enfant_1",
            "prenom": "Enfant 1",
            "role": "enfant",
            "couleur": "#112233",
            "avatar": None,
            "person": None,
            "utilisateur_id": None,
        }
    }
    donnees["groupes"]["les_grands"] = {
        "id": "les_grands",
        "nom": "Les grands",
        "regle_auto": None,
        "membres": ["enfant_1"],
    }
    return donnees


async def _setup(hass: HomeAssistant) -> MockConfigEntry:
    entree = MockConfigEntry(domain=const.DOMAIN, data={})
    entree.add_to_hass(hass)
    await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    return entree


def test_etape_1_4_idempotente() -> None:
    """CA19 : archive à false partout ; rejouée, l'étape ne change rien."""
    une_fois = storage._migrer_1_4(_donnees_1_3())
    assert une_fois["membres"]["enfant_1"]["archive"] is False
    assert {g["archive"] for g in une_fois["groupes"].values()} == {False}
    # Une valeur déjà présente (retour d'une version plus récente) est gardée.
    une_fois["membres"]["enfant_1"]["archive"] = True
    deux_fois = storage._migrer_1_4(copy.deepcopy(une_fois))
    assert deux_fois == une_fois
    assert storage._migrer_1_4("pas un dict") == "pas un dict"  # type: ignore[arg-type]
    assert storage._migrer_1_4({"membres": None, "groupes": {"x": 1}}) == {
        "membres": None,
        "groupes": {"x": 1},
    }


async def test_fichier_1_3_migre(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA19 : un fichier 1.3 est chargé et réécrit en 1.4 (puis 1.5, P2-b)."""
    hass_storage[STORAGE_KEY] = fichier_stockage(_donnees_1_3(), 1, 3)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert (fichier["version"], fichier["minor_version"]) == (1, 17)
    assert fichier["data"]["membres"]["enfant_1"]["archive"] is False
    assert fichier["data"]["groupes"]["les_grands"]["archive"] is False
    manager = entree.runtime_data
    assert not manager.membre("enfant_1").archive


async def test_fichier_1_1_migre_jusqu_a_1_4(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA19 : un fichier 1.1 passe en 1.4 (puis 1.5) par toutes les étapes."""
    donnees = _donnees_1_3()
    for ticket in donnees["tickets"].values():
        for cle in ("version", "archive_le", "pris_par", "picto", "nature"):
            del ticket[cle]
    for projet in donnees["projets"].values():
        del projet["nature_par_defaut"]
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 1)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert fichier["minor_version"] == 17
    assert fichier["data"]["tickets"]["t_ecole"]["nature"] == "obligatoire"
    assert fichier["data"]["membres"]["enfant_1"]["archive"] is False


async def test_mineure_1_18_acceptee(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA19 : une mineure 1.18 est acceptée telle quelle (archivé gardé)."""
    donnees = storage._migrer_1_6(
        storage._migrer_1_5(storage._migrer_1_4(_donnees_1_3()))
    )
    donnees = storage._migrer_1_10(
        storage._migrer_1_9(storage._migrer_1_8(storage._migrer_1_7(donnees)))
    )
    donnees["membres"]["enfant_1"]["archive"] = True
    # De P3-g à P3-k : la 1.15 existe ; la mineure future est 1.16.
    donnees = storage._migrer_1_12(storage._migrer_1_11(donnees))
    donnees = storage._migrer_1_15(storage._migrer_1_14(storage._migrer_1_13(donnees)))
    # P3-p : la 1.17 existe ; la mineure future est 1.18.
    donnees = storage._migrer_1_16(storage._migrer_1_15(donnees))
    donnees = storage._migrer_1_17(donnees)
    hass_storage[STORAGE_KEY] = fichier_stockage(copy.deepcopy(donnees), 1, 18)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    assert entree.runtime_data.membre("enfant_1").archive
    assert entree.runtime_data._serialiser() == donnees


async def test_premier_demarrage_en_1_7(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA19 : le premier démarrage écrit en 1.6 (P3-a), groupes par défaut actifs."""
    await _setup(hass)
    fichier = hass_storage[STORAGE_KEY]
    assert fichier["minor_version"] == 17
    assert {g["archive"] for g in fichier["data"]["groupes"].values()} == {False}


async def test_groupe_par_defaut_archive_normalise(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CL18 : un groupe par défaut lu archivé est remis actif, et réécrit."""
    donnees = storage._migrer_1_4(_donnees_1_3())
    donnees["groupes"]["enfants"]["archive"] = True
    donnees["groupes"]["les_grands"]["archive"] = True
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 4)
    entree = await _setup(hass)
    manager = entree.runtime_data
    assert not manager.groupe("enfants").archive
    assert manager.groupe("les_grands").archive  # un groupe libre reste archivé
    assert hass_storage[STORAGE_KEY]["data"]["groupes"]["enfants"]["archive"] is False
