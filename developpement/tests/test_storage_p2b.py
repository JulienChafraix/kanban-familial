"""Stockage 1.5 (lot P2-b) : notifications et relances, CA22."""

from __future__ import annotations

import copy
from typing import Any

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial import const, storage
from custom_components.kanban_familial.const import STORAGE_KEY
from custom_components.kanban_familial.exceptions import ErreurValidation
from custom_components.kanban_familial.models import Membre

from .common import MockConfigEntry, fichier_stockage
from .test_storage_p2a import _donnees_1_3

NOTIFIER = (
    "notifier_assignation",
    "notifier_fait_enfant",
    "notifier_idee",
    "notifier_relance",
)


def _donnees_1_4() -> dict[str, Any]:
    """Données 1.4 : un ticket en attente, un ticket sans attente, sans P2-b."""
    donnees = storage._migrer_1_4(_donnees_1_3())
    for cle in NOTIFIER:
        donnees["reglages"].pop(cle, None)
    ticket = next(iter(donnees["tickets"].values()))
    attente = {
        **copy.deepcopy(ticket),
        "id": "t_attente",
        "statut": "en_attente",
        "attente": {"motif": "Pièce", "relance_le": "2099-12-04"},
    }
    donnees["tickets"]["t_attente"] = attente
    return donnees


async def _setup(hass: HomeAssistant) -> MockConfigEntry:
    entree = MockConfigEntry(domain=const.DOMAIN, data={})
    entree.add_to_hass(hass)
    await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    return entree


def test_etape_1_5() -> None:
    """CA22 : valeurs par défaut de 4.3 ; idempotente ; tolérante."""
    une_fois = storage._migrer_1_5(_donnees_1_4())
    for ticket in une_fois["tickets"].values():
        assert ticket["cree_par_systeme"] is False
    assert une_fois["tickets"]["t_attente"]["attente"]["relance_faite"] is False
    assert all(
        t["attente"] is None for i, t in une_fois["tickets"].items() if i != "t_attente"
    )
    for membre in une_fois["membres"].values():
        assert membre["notifications_coupees"] == []
    for cle in NOTIFIER:
        assert une_fois["reglages"][cle] is True
    une_fois["reglages"]["notifier_idee"] = False
    une_fois["tickets"]["t_attente"]["attente"]["relance_faite"] = True
    deux_fois = storage._migrer_1_5(copy.deepcopy(une_fois))
    assert deux_fois == une_fois
    assert storage._migrer_1_5("pas un dict") == "pas un dict"  # type: ignore[arg-type]
    assert storage._migrer_1_5({"tickets": {"x": 1}, "membres": None}) == {
        "tickets": {"x": 1},
        "membres": None,
    }


async def test_fichier_1_4_migre(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA22 : un fichier 1.4 est chargé et réécrit en 1.5."""
    hass_storage[STORAGE_KEY] = fichier_stockage(_donnees_1_4(), 1, 4)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert (fichier["version"], fichier["minor_version"]) == (1, 17)
    assert fichier["data"]["tickets"]["t_attente"]["attente"]["relance_faite"] is False
    assert fichier["data"]["membres"]["enfant_1"]["notifications_coupees"] == []
    manager = entree.runtime_data
    assert manager.reglages().notifier_relance is True
    assert manager.ticket("t_attente").cree_par_systeme is False


async def test_fichier_1_1_migre_jusqu_a_1_5(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA22 : un fichier 1.1 passe en 1.5 par toutes les étapes."""
    donnees = _donnees_1_3()
    for ticket in donnees["tickets"].values():
        for cle in ("version", "archive_le", "pris_par", "picto", "nature"):
            del ticket[cle]
    for projet in donnees["projets"].values():
        del projet["nature_par_defaut"]
    for cle in NOTIFIER:
        donnees["reglages"].pop(cle, None)
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 1)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert fichier["minor_version"] == 17
    assert fichier["data"]["reglages"]["notifier_assignation"] is True
    assert {t["cree_par_systeme"] for t in fichier["data"]["tickets"].values()} == {
        False
    }


async def test_mineure_1_18_acceptee(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA22 : une mineure 1.18 est acceptée telle quelle (valeurs P2-b gardées)."""
    donnees = storage._migrer_1_6(storage._migrer_1_5(_donnees_1_4()))
    donnees = storage._migrer_1_10(
        storage._migrer_1_9(storage._migrer_1_8(storage._migrer_1_7(donnees)))
    )
    donnees["membres"]["enfant_1"]["notifications_coupees"] = ["idee"]
    donnees["reglages"]["notifier_relance"] = False
    # De P3-g à P3-k : la 1.15 existe ; la mineure future est 1.16.
    donnees = storage._migrer_1_12(storage._migrer_1_11(donnees))
    donnees = storage._migrer_1_15(storage._migrer_1_14(storage._migrer_1_13(donnees)))
    # P3-p : la 1.17 existe ; la mineure future est 1.18.
    donnees = storage._migrer_1_16(storage._migrer_1_15(donnees))
    donnees = storage._migrer_1_17(donnees)
    hass_storage[STORAGE_KEY] = fichier_stockage(copy.deepcopy(donnees), 1, 18)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    assert entree.runtime_data._serialiser() == donnees


async def test_premier_demarrage_en_1_7(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA22 : le premier démarrage écrit en 1.6 (P3-a), notifications activées."""
    await _setup(hass)
    fichier = hass_storage[STORAGE_KEY]
    assert fichier["minor_version"] == const.STORAGE_MINOR_VERSION == 17
    for cle in NOTIFIER:
        assert fichier["data"]["reglages"][cle] is True


def test_valeur_inconnue_ignoree() -> None:
    """CA22 : une valeur inconnue de notifications_coupees est ignorée à la lecture."""
    membre = Membre.from_dict(
        {
            "id": "parent_a",
            "prenom": "Parent A",
            "role": "parent",
            "couleur": "#112233",
            "notifications_coupees": ["relance", "etoiles", "idee", "relance"],
        }
    )
    assert membre.notifications_coupees == ("idee", "relance")
    for invalide in ("idee", [1], {"idee": True}):
        with pytest.raises(ErreurValidation, match="notifications_coupees"):
            Membre.from_dict(
                {
                    "id": "x",
                    "prenom": "X",
                    "role": "parent",
                    "couleur": "#112233",
                    "notifications_coupees": invalide,
                }
            )
