"""Stockage 1.15 (lot P3-k) : limite d'envies par jour, CA2 et CA4.

L'étape 1.14 -> 1.15 pose ``limite_envies_jour`` : ``aucune`` pour la
famille, ``famille`` pour chaque membre. Tout se comporte comme en 1.7.0.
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
from custom_components.kanban_familial.models import Membre, Reglages

from .common import HORLOGE_FIXE, MockConfigEntry, fichier_stockage
from .conftest import recharger
from .test_storage_p1d import _donnees_1_2
from .test_storage_p3j import _donnees_1_13

CLE = "limite_envies_jour"
ENFANT = {"id": "e", "prenom": "Enfant 1", "role": "enfant", "couleur": "#0891b2"}


def _donnees_1_14() -> dict[str, Any]:
    """Données 1.14, avec un parent et un enfant, sans aucune clé de P3-k."""
    donnees = storage._migrer_1_14(_donnees_1_13())
    # Le jeu 1.2 part de REGLAGES_PAR_DEFAUT, donc des réglages d'aujourd'hui.
    donnees["reglages"].pop(CLE, None)
    # Identifiants et dates tirés à chaque appel : rien à comparer ici.
    donnees["envies_proposees"] = {}
    donnees["membres"].update(
        {
            m["id"]: Membre.from_dict(m).as_dict()
            for m in (
                {
                    "id": "parent_z",
                    "prenom": "Parent Z",
                    "role": "parent",
                    "couleur": "#4f46e5",
                },
                ENFANT,
            )
        }
    )
    for membre in donnees["membres"].values():
        membre.pop(CLE, None)
    return donnees


async def _setup(hass: HomeAssistant) -> MockConfigEntry:
    entree = MockConfigEntry(domain=const.DOMAIN, data={})
    entree.add_to_hass(hass)
    await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    return entree


# ---------------------------------------------------------------------------
# L'étape seule
# ---------------------------------------------------------------------------


def test_etape_1_15() -> None:
    """CA4 : les deux clés, avec leur valeur neutre, et rien d'autre."""
    avant = _donnees_1_14()
    apres = storage._migrer_1_15(copy.deepcopy(avant))
    assert apres["reglages"].pop(CLE) == "aucune"
    assert apres["membres"]
    for membre in apres["membres"].values():
        assert membre.pop(CLE) == "famille"
    assert apres == avant


def test_etape_1_15_idempotente_et_tolerante() -> None:
    """CA4 : des valeurs déjà là sont gardées ; les données mal formées aussi."""
    une_fois = storage._migrer_1_15(_donnees_1_14())
    une_fois["reglages"][CLE] = 2
    next(iter(une_fois["membres"].values()))[CLE] = "aucune"
    assert storage._migrer_1_15(copy.deepcopy(une_fois)) == une_fois
    assert storage._migrer_1_15("pas un dict") == "pas un dict"  # type: ignore[arg-type]
    for donnees in (
        {},
        {"reglages": None, "membres": None},
        {"reglages": [], "membres": {"x": 1}},
    ):
        assert storage._migrer_1_15(copy.deepcopy(donnees)) == donnees


def test_etape_enregistree() -> None:
    """CA4 : l'étape mène à 1.15, sans langue ; la mineure courante est 15."""
    assert storage.MIGRATIONS[(1, 15)] is storage._migrer_1_15
    assert (1, 15) not in storage.ETAPES_AVEC_LANGUE
    assert const.STORAGE_MINOR_VERSION == 17


# ---------------------------------------------------------------------------
# Lecture des valeurs
# ---------------------------------------------------------------------------


def test_valeurs_absentes() -> None:
    """CA4 : clés absentes (fichier d'avant) : pas de limite, comme la famille."""
    assert Reglages.from_dict({}).limite_envies_jour == "aucune"
    assert Membre.from_dict(ENFANT).limite_envies_jour == "famille"


@pytest.mark.parametrize("valeur", ["aucune", 1, 10, 11])
def test_valeurs_lues(valeur: int | str) -> None:
    """CA4 : un entier au-delà de 10 déjà stocké reste lisible."""
    assert Reglages.from_dict({CLE: valeur}).as_dict()[CLE] == valeur
    assert Membre.from_dict({**ENFANT, CLE: valeur}).as_dict()[CLE] == valeur


@pytest.mark.parametrize("valeur", [None, True, False, 0, -1, 1.5, "2", "toutes", []])
def test_valeurs_abimees(valeur: Any) -> None:
    """CA2 : valeurs refusées, sur le bon champ."""
    with pytest.raises(ErreurValidation) as erreur:
        Reglages.from_dict({CLE: valeur})
    assert erreur.value.champ == CLE
    with pytest.raises(ErreurValidation) as erreur:
        Membre.from_dict({**ENFANT, CLE: valeur})
    assert erreur.value.champ == CLE


def test_famille_refusee_pour_la_famille() -> None:
    """CA2 : « famille » n'a de sens que pour un membre."""
    with pytest.raises(ErreurValidation) as erreur:
        Reglages.from_dict({CLE: "famille"})
    assert erreur.value.champ == CLE


# ---------------------------------------------------------------------------
# Au chargement
# ---------------------------------------------------------------------------


@HORLOGE_FIXE
async def test_fichier_1_14_migre(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA4 : un fichier 1.14 passe en 1.15, sans limite pour personne."""
    hass_storage[STORAGE_KEY] = fichier_stockage(_donnees_1_14(), 1, 14)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert (fichier["version"], fichier["minor_version"]) == (1, 17)
    assert fichier["data"] == storage._migrer_1_17(
        storage._migrer_1_16(storage._migrer_1_15(_donnees_1_14()))
    )


@HORLOGE_FIXE
async def test_fichier_1_1_migre_jusqu_a_1_15(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA4 : un fichier 1.1 passe par toutes les étapes."""
    donnees = _donnees_1_2()
    del donnees["reglages"][CLE]
    donnees["membres"]["e"] = {**ENFANT, "avatar": None, "person": None}
    for ticket in donnees["tickets"].values():
        for cle in ("version", "archive_le", "pris_par"):
            ticket.pop(cle, None)
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 1)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert fichier["minor_version"] == const.STORAGE_MINOR_VERSION == 17
    assert fichier["data"]["reglages"][CLE] == "aucune"
    assert {m[CLE] for m in fichier["data"]["membres"].values()} == {"famille"}


async def test_aller_retour(hass: HomeAssistant, hass_storage: dict[str, Any]) -> None:
    """CA4 : des limites écrites se relisent à l'identique après rechargement."""
    entree = await _setup(hass)
    manager: KanbanManager = entree.runtime_data
    await manager.async_creer_membre("Enfant 1", "enfant", "#0891b2")
    await manager.async_modifier_reglages(limite_envies_jour=3)
    await manager.async_modifier_membre("enfant_1", limite_envies_jour="aucune")
    avant = manager._serialiser()
    manager = await recharger(hass, entree)
    assert manager._serialiser() == avant
    assert manager.reglages().limite_envies_jour == 3
    assert manager.membre("enfant_1").limite_envies_jour == "aucune"


@HORLOGE_FIXE
async def test_mineure_1_18_acceptee(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA4 : une mineure plus récente garde les limites."""
    donnees = storage._migrer_1_15(_donnees_1_14())
    donnees["reglages"][CLE] = 4
    # P3-p : la 1.17 existe ; la mineure future est 1.18.
    donnees = storage._migrer_1_16(storage._migrer_1_15(donnees))
    donnees = storage._migrer_1_17(donnees)
    hass_storage[STORAGE_KEY] = fichier_stockage(copy.deepcopy(donnees), 1, 18)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    assert entree.runtime_data._serialiser() == donnees


@HORLOGE_FIXE
async def test_retour_par_la_1_7_0(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """R1 : la 1.7.0 perd les deux clés à sa première écriture ; au retour,
    rien d'autre ne change et plus personne n'a de limite."""
    donnees = storage._migrer_1_15(_donnees_1_14())
    donnees["reglages"][CLE] = 1
    del donnees["reglages"][CLE]
    for membre in donnees["membres"].values():
        del membre[CLE]
    assert donnees == _donnees_1_14()
    hass_storage[STORAGE_KEY] = fichier_stockage(copy.deepcopy(donnees), 1, 14)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    assert entree.runtime_data.reglages().limite_envies_jour == "aucune"
