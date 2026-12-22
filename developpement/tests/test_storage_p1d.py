"""Migration du stockage 1.2 -> 1.3 (lot P1-d, CA3)."""

from __future__ import annotations

import copy
from typing import Any

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant

from custom_components.kanban_familial import const, storage
from custom_components.kanban_familial.const import REGLAGES_PAR_DEFAUT, STORAGE_KEY

from .common import MockConfigEntry, fichier_stockage

HORODATAGE = "2026-11-28T09:00:00+00:00"


def _projet(ident: str, nom: str) -> dict[str, Any]:
    return {
        "id": ident,
        "nom": nom,
        "icone": "mdi:folder",
        "couleur": "#4f46e5",
        "archive": False,
    }


def _ticket(ident: str, projet: str) -> dict[str, Any]:
    """Ticket au format 1.2."""
    return {
        "id": ident,
        "titre": f"Ticket {ident}",
        "description": "",
        "projet": projet,
        "statut": "a_faire",
        "assignes": [],
        "groupe": None,
        "priorite": "normale",
        "echeance": None,
        "etiquettes": [],
        "attente": None,
        "ordre": 1.0,
        "recurrence_id": None,
        "occurrence": None,
        "cree_par": None,
        "cree_le": HORODATAGE,
        "maj_le": HORODATAGE,
        "fait_le": None,
        "version": 3,
        "archive_le": None,
        "pris_par": None,
    }


def _donnees_1_2() -> dict[str, Any]:
    """Données 1.2 : École, Maison, un projet libre, une règle."""
    return {
        "membres": {},
        "groupes": {
            "parents": {"id": "parents", "nom": "Parents", "regle_auto": "parent"},
            "enfants": {"id": "enfants", "nom": "Enfants", "regle_auto": "enfant"},
            "tout_le_monde": {
                "id": "tout_le_monde",
                "nom": "Tout le monde",
                "regle_auto": "tous",
            },
        },
        "projets": {
            # École renommé : reconnu par son identifiant.
            "ecole": _projet("ecole", "Collège"),
            "maison": _projet("maison", "Maison"),
            "jardin": _projet("jardin", "Jardin"),
        },
        "tickets": {
            "t_ecole": _ticket("t_ecole", "ecole"),
            "t_maison": _ticket("t_maison", "maison"),
            "t_jardin": _ticket("t_jardin", "jardin"),
        },
        "recurrences": {
            "r1": {
                "id": "r1",
                "regle": "FREQ=DAILY",
                "debut": "2026-12-01",
                "base": "dates_fixes",
                "qui": {"mode": "ensemble", "membres": []},
                "fin": {"type": "jamais", "date": None, "nombre": None},
                "modele": {
                    "titre": "Lit",
                    "projet": "maison",
                    "description": "",
                    "priorite": "normale",
                    "etiquettes": [],
                    "groupe": None,
                    "heure": None,
                },
                "derniere_occurrence": 0,
                # Arrêtée : « ensemble » sans membre est invalide, et une règle
                # active invalide est arrêtée au démarrage (relecture P3-d) ;
                # ces tests ne portent que sur la migration.
                "active": False,
                "cree_par": None,
                "cree_le": HORODATAGE,
                "maj_le": HORODATAGE,
            }
        },
        "reglages": dict(REGLAGES_PAR_DEFAUT),
    }


async def _setup(hass: HomeAssistant) -> MockConfigEntry:
    entree = MockConfigEntry(domain=const.DOMAIN, data={})
    entree.add_to_hass(hass)
    await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    return entree


def test_etape_1_3() -> None:
    """CA3 : École obligatoire, autres coup de main ; tickets et modèles complétés."""
    donnees = _donnees_1_2()
    # Ticket dont le projet est inconnu (référence cassée) : obligatoire.
    donnees["tickets"]["t_perdu"] = _ticket("t_perdu", "disparu")
    resultat = storage._migrer_1_3(copy.deepcopy(donnees))
    natures = {i: p["nature_par_defaut"] for i, p in resultat["projets"].items()}
    assert natures == {
        "ecole": "obligatoire",
        "maison": "coup_de_main",
        "jardin": "coup_de_main",
    }
    assert {i: t["nature"] for i, t in resultat["tickets"].items()} == {
        "t_ecole": "obligatoire",
        "t_maison": "coup_de_main",
        "t_jardin": "coup_de_main",
        "t_perdu": "obligatoire",
    }
    assert all(t["picto"] is None for t in resultat["tickets"].values())
    modele = resultat["recurrences"]["r1"]["modele"]
    assert (modele["picto"], modele["nature"]) == (None, None)
    # Les autres données sont inchangées.
    for ident, ticket in resultat["tickets"].items():
        sans = {k: v for k, v in ticket.items() if k not in ("picto", "nature")}
        assert sans == donnees["tickets"][ident]
    assert resultat["groupes"] == donnees["groupes"]
    assert resultat["reglages"] == donnees["reglages"]


def test_etape_1_3_idempotente() -> None:
    """CA3 : f(f(x)) == f(x), et une nature choisie n'est pas recalculée."""
    une_fois = storage._migrer_1_3(_donnees_1_2())
    une_fois["tickets"]["t_maison"]["nature"] = "obligatoire"
    deux_fois = storage._migrer_1_3(copy.deepcopy(une_fois))
    assert deux_fois == une_fois
    assert storage._migrer_1_3("pas un dict") == "pas un dict"  # type: ignore[arg-type]


async def test_fichier_1_2_migre(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA3 : un fichier 1.2 est chargé et réécrit en 1.3 (puis 1.4 et 1.5, P2-a et P2-b)."""
    hass_storage[STORAGE_KEY] = fichier_stockage(_donnees_1_2(), 1, 2)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert (fichier["version"], fichier["minor_version"]) == (1, 17)
    assert fichier["data"]["tickets"]["t_ecole"]["nature"] == "obligatoire"
    manager = entree.runtime_data
    assert manager.ticket("t_maison").nature.value == "coup_de_main"
    assert manager.projet("ecole").nature_par_defaut.value == "obligatoire"
    assert manager.recurrence("r1").modele.nature is None


async def test_fichier_1_1_migre_en_deux_etapes(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA3 : un fichier 1.1 passe en 1.3 par les deux étapes (puis 1.4 et 1.5)."""
    donnees = _donnees_1_2()
    for ticket in donnees["tickets"].values():
        for cle in ("version", "archive_le", "pris_par"):
            del ticket[cle]
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 1)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    ticket = hass_storage[STORAGE_KEY]["data"]["tickets"]["t_ecole"]
    assert (ticket["version"], ticket["nature"], ticket["picto"]) == (
        1,
        "obligatoire",
        None,
    )
    assert hass_storage[STORAGE_KEY]["minor_version"] == 17


async def test_mineure_1_18_acceptee(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA3 : une mineure plus récente (1.15 depuis P3-j) est acceptée telle quelle."""
    donnees = storage._migrer_1_6(
        storage._migrer_1_5(storage._migrer_1_4(storage._migrer_1_3(_donnees_1_2())))
    )
    donnees = storage._migrer_1_10(
        storage._migrer_1_9(storage._migrer_1_8(storage._migrer_1_7(donnees)))
    )
    # P3-g, P3-h, P3-i puis P3-j : la 1.14 existe ; la mineure future est 1.15.
    donnees = storage._migrer_1_12(storage._migrer_1_11(donnees))
    donnees = storage._migrer_1_14(storage._migrer_1_13(donnees))
    # P3-p : la 1.17 existe ; la mineure future est 1.18.
    donnees = storage._migrer_1_16(storage._migrer_1_15(donnees))
    donnees = storage._migrer_1_17(donnees)
    hass_storage[STORAGE_KEY] = fichier_stockage(copy.deepcopy(donnees), 1, 18)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    assert entree.runtime_data._serialiser() == donnees


async def test_fichier_1_3_illisible_non_reecrit(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA3 : une nature invalide fait échouer le setup sans toucher au fichier."""
    donnees = storage._migrer_1_3(_donnees_1_2())
    donnees["tickets"]["t_maison"]["nature"] = "bonus"
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 2)
    initial = copy.deepcopy(hass_storage[STORAGE_KEY])
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.SETUP_ERROR
    assert hass_storage[STORAGE_KEY] == initial
