"""Stockage 1.16 (lot P3-n) : réglage « Assistants IA » et journal (CA39).

L'étape 1.15 -> 1.16 ajoute ``assistants`` (éteint, jamais déclaré) et
``journal_assistants`` (vide). Rien d'autre ne change.
"""

from __future__ import annotations

import copy
from typing import Any

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial import const, storage
from custom_components.kanban_familial.const import STORAGE_KEY
from custom_components.kanban_familial.exceptions import ErreurValidation
from custom_components.kanban_familial.manager import KanbanManager
from custom_components.kanban_familial.models import (
    GesteJournal,
    ReglagesAssistants,
)

from .common import HORLOGE_FIXE, MockConfigEntry, fichier_stockage
from .test_storage_p3k import _donnees_1_14

DEFAUTS = {
    "actif": False,
    "mode": "agir",
    "comptes": [],
    "etoiles": False,
    "declaree": False,
    "version": 1,
}
LIGNE = {
    "le": "2026-12-01T10:00:00+00:00",
    "membre_id": "parent_z",
    "compte": None,
    "geste": "famille",
    "resultat": "ok",
    "code": None,
    "tickets": [],
    "titre": None,
    "via": {"plateforme": "mcp_server", "agent": None, "client": "MCP"},
}


def _donnees_1_15() -> dict[str, Any]:
    return storage._migrer_1_15(_donnees_1_14())


async def _setup(hass: HomeAssistant) -> MockConfigEntry:
    entree = MockConfigEntry(domain=const.DOMAIN, data={})
    entree.add_to_hass(hass)
    await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    return entree


def test_etape_1_16() -> None:
    """CA39 : les deux clés, par défaut ; rien d'autre ne change."""
    avant = _donnees_1_15()
    apres = storage._migrer_1_16(copy.deepcopy(avant))
    assert apres["assistants"] == DEFAUTS
    assert apres["journal_assistants"] == []
    del apres["assistants"], apres["journal_assistants"]
    assert apres == avant


def test_etape_idempotente_et_tolerante() -> None:
    """Appliquée deux fois, même résultat ; une valeur présente est gardée."""
    une_fois = storage._migrer_1_16(_donnees_1_15())
    assert storage._migrer_1_16(copy.deepcopy(une_fois)) == une_fois
    assert storage._migrer_1_16("pas un dict") == "pas un dict"  # type: ignore[arg-type]
    donnees = {**_donnees_1_15(), "assistants": {**DEFAUTS, "actif": True}}
    assert storage._migrer_1_16(copy.deepcopy(donnees))["assistants"]["actif"]


def test_etape_enregistree() -> None:
    """CA39 : l'étape mène à 1.16, sans langue ."""
    assert storage.MIGRATIONS[(1, 16)] is storage._migrer_1_16
    assert (1, 16) not in storage.ETAPES_AVEC_LANGUE


@HORLOGE_FIXE
async def test_fichier_1_15_migre(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA39 : un fichier 1.15 réel se charge ; l'étape 1.16 passe."""
    hass_storage[STORAGE_KEY] = fichier_stockage(_donnees_1_15(), 1, 15)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert (fichier["version"], fichier["minor_version"]) == (1, 17)
    assert fichier["data"]["assistants"] == DEFAUTS
    assert fichier["data"]["journal_assistants"] == []
    manager: KanbanManager = entree.runtime_data
    assert manager.reglages_assistants() == ReglagesAssistants()


@HORLOGE_FIXE
async def test_aller_retour(hass: HomeAssistant, hass_storage: dict[str, Any]) -> None:
    """Un réglage et un journal relus tels quels."""
    donnees = storage._migrer_1_16(_donnees_1_15())
    donnees["assistants"] = {
        **DEFAUTS,
        "actif": True,
        "mode": "lire",
        "comptes": ["abc123"],
        "declaree": True,
        "version": 4,
    }
    donnees["journal_assistants"] = [LIGNE]
    hass_storage[STORAGE_KEY] = fichier_stockage(copy.deepcopy(donnees), 1, 16)
    entree = await _setup(hass)
    manager: KanbanManager = entree.runtime_data
    # P3-p : l'étape 1.17 ajoute les références d'appel.
    assert manager._serialiser() == storage._migrer_1_17(donnees)
    assert manager.journal_assistants()[0] == GesteJournal.from_dict(LIGNE)


@pytest.mark.parametrize(
    ("cle", "valeur"),
    [
        ("journal_assistants", [LIGNE] * 101),
        ("journal_assistants", "pas une liste"),
        ("journal_assistants", [{**LIGNE, "resultat": "peut-etre"}]),
        ("assistants", {**DEFAUTS, "mode": "tout"}),
        ("assistants", {**DEFAUTS, "comptes": ["pas un id !"]}),
        ("assistants", {**DEFAUTS, "actif": "oui"}),
    ],
)
async def test_verifier_donnees_refuse(
    hass: HomeAssistant, cle: str, valeur: Any
) -> None:
    """CA39 : journal de plus de 100 lignes, mode inconnu... refusés."""
    donnees = storage._migrer_1_16(_donnees_1_15())
    donnees[cle] = valeur
    manager = KanbanManager(hass, storage.creer_store(hass))
    with pytest.raises(ErreurValidation):
        manager.verifier_donnees(donnees)


def test_ligne_bornee() -> None:
    """Une ligne garde 5 tâches et 60 caractères de titre au plus."""
    ligne = GesteJournal.from_dict(
        {**LIGNE, "tickets": [f"t{n}" for n in range(8)], "titre": "x" * 80}
    )
    assert len(ligne.tickets) == 5
    assert ligne.titre is not None
    assert len(ligne.titre) == 60
    assert GesteJournal.from_dict({**LIGNE, "via": None}).via.as_dict() == {
        "plateforme": None,
        "agent": None,
        "client": None,
    }
