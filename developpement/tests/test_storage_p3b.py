"""Stockage 1.7 (lot P3-b) : étoiles, envies et avatars kawaii, CA1."""

from __future__ import annotations

import copy
import logging
from typing import Any

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial import const, storage
from custom_components.kanban_familial.const import STORAGE_KEY, EtatEnvie
from custom_components.kanban_familial.manager import KanbanManager

from .common import MockConfigEntry, fichier_stockage
from .test_storage_p1d import _donnees_1_2
from .test_storage_p3a import _donnees_1_5


def _donnees_1_6() -> dict[str, Any]:
    """Données 1.6 : une règle, sa carte, un ticket fait d'Enfant 1."""
    donnees = storage._migrer_1_6(_donnees_1_5())
    fait = copy.deepcopy(donnees["tickets"]["carte_1"])
    fait.update(
        {
            "id": "t_fait",
            "titre": "Mettre la table",
            "statut": "fait",
            "nature": "coup_de_main",
            "fait_le": "2026-11-29T18:00:00+00:00",
            "recurrence_id": None,
            "occurrence": None,
            "echeance": None,
        }
    )
    donnees["tickets"]["t_fait"] = fait
    return donnees


def _mouvement(**surcharge: Any) -> dict[str, Any]:
    return {
        "id": "m1",
        "membre": "enfant_1",
        "type": "gain",
        "montant": 1,
        "reserve": 0,
        "ticket_id": "t_fait",
        "titre": "Mettre la table",
        "cause": "fait",
        "motif": None,
        "par": "enfant_1",
        "plancher": False,
        "le": "2026-11-30T09:00:00+00:00",
        **surcharge,
    }


def _donnees_1_7() -> dict[str, Any]:
    """Données 1.7 : un gain, une envie réservée, un avatar kawaii."""
    donnees = storage._migrer_1_7(_donnees_1_6())
    donnees["membres"]["enfant_1"]["avatar_kawaii"] = "chat"
    envie = copy.deepcopy(donnees["tickets"]["carte_1"])
    envie.update(
        {
            "id": "t_envie",
            "titre": "Choisir le film",
            "statut": "idee",
            "nature": "obligatoire",
            "recurrence_id": None,
            "occurrence": None,
            "echeance": None,
            "envie": {"membre": "enfant_1", "prix": 1, "etat": "reservee"},
        }
    )
    donnees["tickets"]["t_envie"] = envie
    donnees["mouvements_etoiles"] = [
        _mouvement(),
        _mouvement(
            id="m2",
            type="gain",
            ticket_id="t_autre",
            titre="Ranger",
            le="2026-11-30T09:30:00+00:00",
        ),
        _mouvement(
            id="m3",
            type="reservation",
            montant=-1,
            reserve=1,
            ticket_id="t_envie",
            titre="Choisir le film",
            cause="envie",
            le="2026-11-30T10:00:00+00:00",
        ),
    ]
    return donnees


async def _setup(hass: HomeAssistant) -> MockConfigEntry:
    entree = MockConfigEntry(domain=const.DOMAIN, data={})
    entree.add_to_hass(hass)
    await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    return entree


def test_etape_1_7() -> None:
    """CA1 : valeurs de 4.3 ; idempotente ; tolérante."""
    une_fois = storage._migrer_1_7(_donnees_1_6())
    assert une_fois["mouvements_etoiles"] == []
    assert all(m["avatar_kawaii"] is None for m in une_fois["membres"].values())
    assert all(t["envie"] is None for t in une_fois["tickets"].values())
    assert une_fois["reglages"]["etoiles_actives"] is True
    assert une_fois["reglages"]["prix_envie"] == 5
    # Une valeur déjà présente (retour d'une version plus récente) est gardée.
    une_fois["membres"]["enfant_1"]["avatar_kawaii"] = "renard"
    une_fois["reglages"]["prix_envie"] = 8
    une_fois["mouvements_etoiles"] = [_mouvement()]
    deux_fois = storage._migrer_1_7(copy.deepcopy(une_fois))
    assert deux_fois == une_fois
    # Tolérante : rien n'est inventé ni corrigé hors de son périmètre.
    assert storage._migrer_1_7("pas un dict") == "pas un dict"  # type: ignore[arg-type]
    assert storage._migrer_1_7({"mouvements_etoiles": "x"}) == {
        "mouvements_etoiles": "x"
    }
    assert storage._migrer_1_7({"membres": {"x": 1}, "tickets": None}) == {
        "membres": {"x": 1},
        "tickets": None,
        "mouvements_etoiles": [],
    }


async def test_fichier_1_6_migre(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : un fichier 1.6 est chargé et réécrit en 1.7, sans étoile rétroactive."""
    hass_storage[STORAGE_KEY] = fichier_stockage(_donnees_1_6(), 1, 6)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert (fichier["version"], fichier["minor_version"]) == (1, 7)
    donnees = fichier["data"]
    assert donnees["mouvements_etoiles"] == []
    assert donnees["membres"]["enfant_1"]["avatar_kawaii"] is None
    assert donnees["tickets"]["t_fait"]["envie"] is None
    assert donnees["reglages"]["etoiles_actives"] is True
    assert donnees["reglages"]["prix_envie"] == 5
    manager: KanbanManager = entree.runtime_data
    compte = manager.compte_etoiles("enfant_1")
    assert (compte.disponible, compte.reserve, compte.semaine) == (0, 0, 0)
    # Aucun crédit pour un ticket fait avant le lot.
    assert manager._credits == {}


async def test_fichier_1_1_migre_jusqu_a_1_7(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : un fichier 1.1 passe par toutes les étapes jusqu'à 1.7."""
    donnees = _donnees_1_2()
    for ticket in donnees["tickets"].values():
        for cle in ("version", "archive_le", "pris_par"):
            ticket.pop(cle, None)
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 1)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert fichier["minor_version"] == 7
    assert fichier["data"]["mouvements_etoiles"] == []
    for ticket in fichier["data"]["tickets"].values():
        assert ticket["envie"] is None


async def test_mineure_1_8_acceptee(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : une mineure 1.8 est acceptée telle quelle (journal, envie, avatar)."""
    donnees = _donnees_1_7()
    # Un avatar inconnu (ajouté par une version plus récente) reste lisible.
    donnees["membres"]["enfant_1"]["avatar_kawaii"] = "licorne"
    hass_storage[STORAGE_KEY] = fichier_stockage(copy.deepcopy(donnees), 1, 8)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    manager: KanbanManager = entree.runtime_data
    assert manager._serialiser() == donnees
    assert manager.membre("enfant_1").avatar_kawaii == "licorne"
    envie = manager.ticket("t_envie").envie
    assert envie is not None
    assert (envie.membre, envie.prix, envie.etat) == ("enfant_1", 1, EtatEnvie.RESERVEE)
    compte = manager.compte_etoiles("enfant_1")
    assert (compte.disponible, compte.reserve) == (1, 1)
    assert manager._credits == {("t_fait", "enfant_1"): 1, ("t_autre", "enfant_1"): 1}


async def test_premier_demarrage_en_1_7(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : le premier démarrage écrit en 1.7, journal vide."""
    await _setup(hass)
    fichier = hass_storage[STORAGE_KEY]
    assert fichier["minor_version"] == const.STORAGE_MINOR_VERSION == 7
    assert fichier["data"]["mouvements_etoiles"] == []
    assert fichier["data"]["reglages"]["etoiles_actives"] is True
    assert fichier["data"]["reglages"]["prix_envie"] == 5


@pytest.mark.parametrize(
    "illisible",
    [
        {"type": "bonus"},
        {"cause": "cadeau"},
        {"membre": None},
        {"montant": "1"},
        {"montant": True},
        {"le": "hier"},
        {"plancher": "non"},
    ],
)
async def test_journal_illisible_refuse(
    hass: HomeAssistant, hass_storage: dict[str, Any], illisible: dict[str, Any]
) -> None:
    """CA1 : un mouvement illisible refuse le chargement ; le fichier reste intact."""
    donnees = _donnees_1_7()
    donnees["mouvements_etoiles"][1].update(illisible)
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 7)
    initial = copy.deepcopy(hass_storage[STORAGE_KEY])
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.SETUP_ERROR
    assert hass_storage[STORAGE_KEY] == initial


async def test_journal_non_liste_refuse_a_la_migration(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : un journal qui n'est pas une liste (1.6 modifié) n'est pas réécrit."""
    donnees = _donnees_1_6()
    donnees["mouvements_etoiles"] = {"m1": _mouvement()}
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 6)
    initial = copy.deepcopy(hass_storage[STORAGE_KEY])
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.SETUP_ERROR
    assert hass_storage[STORAGE_KEY] == initial


async def test_compte_negatif_charge(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    caplog: pytest.LogCaptureFixture,
) -> None:
    """CA1 : un compte négatif (fichier modifié) est chargé, affiché à 0, signalé."""
    donnees = _donnees_1_7()
    donnees["mouvements_etoiles"].append(
        _mouvement(
            id="m4",
            type="correction",
            montant=-5,
            ticket_id=None,
            titre=None,
            cause="correction",
            motif="à la main",
            par="parent_a",
        )
    )
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 7)
    with caplog.at_level(logging.WARNING):
        entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    manager: KanbanManager = entree.runtime_data
    compte = manager.compte_etoiles("enfant_1")
    assert compte.disponible == -4
    assert compte.as_dict()["disponible"] == 0
    assert compte.as_dict()["reserve"] == 1
    assert "compte d'étoiles négatif pour enfant_1" in caplog.text
    # Gardé tel quel : le fichier n'est pas « corrigé ».
    assert len(hass_storage[STORAGE_KEY]["data"]["mouvements_etoiles"]) == 4


async def test_retour_arriere_simule(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """R1 : un fichier 1.7 réécrit par 0.7.0 (1.6) puis relu en 0.8.0.

    0.7.0 ignore les champs inconnus et les perd à sa prochaine écriture :
    tirelires à 0, envie redevenue une idée ordinaire, avatar en repli ; aucune
    erreur.
    """
    donnees = _donnees_1_7()
    del donnees["mouvements_etoiles"]
    for membre in donnees["membres"].values():
        del membre["avatar_kawaii"]
    for ticket in donnees["tickets"].values():
        del ticket["envie"]
    for cle in ("etoiles_actives", "prix_envie"):
        del donnees["reglages"][cle]
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 6)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    manager: KanbanManager = entree.runtime_data
    assert manager.compte_etoiles("enfant_1").disponible == 0
    assert manager.ticket("t_envie").envie is None
    assert manager.membre("enfant_1").avatar_kawaii is None
    assert hass_storage[STORAGE_KEY]["minor_version"] == 7
