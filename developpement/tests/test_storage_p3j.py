"""Stockage 1.14 (lot P3-j) : cartes récurrentes dépassées, CA2.

L'étape 1.13 -> 1.14 pose ``si_depassee: garder`` sur chaque règle,
``retiree: false`` et ``sursis_le: null`` sur chaque ticket : tout se comporte
comme en 1.6.0.
"""

from __future__ import annotations

import copy
from datetime import date
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial import const, storage
from custom_components.kanban_familial.const import STORAGE_KEY, SiDepassee
from custom_components.kanban_familial.exceptions import ErreurValidation
from custom_components.kanban_familial.manager import KanbanManager
from custom_components.kanban_familial.models import RegleRecurrence, Ticket

from .common import HORLOGE_FIXE, MockConfigEntry, fichier_stockage
from .conftest import recharger
from .test_storage_p1d import _donnees_1_2
from .test_storage_p3i import _donnees_1_12

CLES_TICKET = ("retiree", "sursis_le")


def _donnees_1_13() -> dict[str, Any]:
    """Données 1.13 : la règle r1 (lundi et jeudi, échéance 20:00), sa carte n° 1."""
    return storage._migrer_1_13(_donnees_1_12())


async def _setup(hass: HomeAssistant) -> MockConfigEntry:
    entree = MockConfigEntry(domain=const.DOMAIN, data={})
    entree.add_to_hass(hass)
    await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    return entree


# ---------------------------------------------------------------------------
# L'étape seule
# ---------------------------------------------------------------------------


def test_etape_1_14() -> None:
    """CA2 : les trois clés, avec leur valeur neutre, et rien d'autre."""
    avant = _donnees_1_13()
    apres = storage._migrer_1_14(copy.deepcopy(avant))
    assert apres["recurrences"]["r1"].pop("si_depassee") == "garder"
    for ticket in apres["tickets"].values():
        assert (ticket.pop("retiree"), ticket.pop("sursis_le")) == (False, None)
    assert apres == avant


def test_etape_1_14_idempotente_et_tolerante() -> None:
    """CA2 : des valeurs déjà présentes sont gardées ; les données mal formées
    sont rendues telles quelles."""
    une_fois = storage._migrer_1_14(_donnees_1_13())
    une_fois["recurrences"]["r1"]["si_depassee"] = "retirer"
    une_fois["tickets"]["carte_1"].update(retiree=True, sursis_le="2026-12-01")
    assert storage._migrer_1_14(copy.deepcopy(une_fois)) == une_fois
    assert storage._migrer_1_14("pas un dict") == "pas un dict"  # type: ignore[arg-type]
    for donnees in (
        {},
        {"recurrences": None, "tickets": None},
        {"recurrences": {"x": 1}, "tickets": {"y": 2}},
    ):
        assert storage._migrer_1_14(copy.deepcopy(donnees)) == donnees


def test_etape_enregistree() -> None:
    """CA2 : l'étape mène à 1.14, sans langue ; la mineure courante est passée à 15 (P3-k)."""
    assert storage.MIGRATIONS[(1, 14)] is storage._migrer_1_14
    assert (1, 14) not in storage.ETAPES_AVEC_LANGUE
    assert const.STORAGE_MINOR_VERSION == 17


def test_valeurs_absentes_ou_inconnues() -> None:
    """CA2 : clés absentes : valeurs neutres ; valeurs inconnues : refusées."""
    donnees = _donnees_1_13()
    regle, ticket = donnees["recurrences"]["r1"], donnees["tickets"]["carte_1"]
    assert RegleRecurrence.from_dict(regle).si_depassee is SiDepassee.GARDER
    lu = Ticket.from_dict(ticket)
    assert (lu.retiree, lu.sursis_le) == (False, None)
    with pytest.raises(ErreurValidation) as erreur:
        RegleRecurrence.from_dict({**regle, "si_depassee": "jeter"})
    assert erreur.value.champ == "si_depassee"
    for cle, valeur in (("retiree", "oui"), ("sursis_le", "demain")):
        with pytest.raises(ErreurValidation) as erreur:
            Ticket.from_dict({**ticket, cle: valeur})
        assert erreur.value.champ == cle


# ---------------------------------------------------------------------------
# Au chargement
# ---------------------------------------------------------------------------


@HORLOGE_FIXE
async def test_fichier_1_13_migre(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA2 : un fichier 1.13 passe en 1.14 ; la carte en retard reste."""
    hass_storage[STORAGE_KEY] = fichier_stockage(_donnees_1_13(), 1, 13)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert (fichier["version"], fichier["minor_version"]) == (1, 17)
    assert fichier["data"]["recurrences"]["r1"]["si_depassee"] == "garder"
    manager: KanbanManager = entree.runtime_data
    carte = manager.ticket("carte_1")
    assert (carte.archive_le, carte.retiree, carte.sursis_le) == (None, False, None)


@HORLOGE_FIXE
async def test_fichier_1_1_migre_jusqu_a_1_14(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA2 : un fichier 1.1 passe par toutes les étapes jusqu'à 1.14."""
    donnees = _donnees_1_2()
    for ticket in donnees["tickets"].values():
        for cle in ("version", "archive_le", "pris_par"):
            ticket.pop(cle, None)
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 1)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert fichier["minor_version"] == const.STORAGE_MINOR_VERSION == 17
    for regle in fichier["data"]["recurrences"].values():
        assert regle["si_depassee"] == "garder"
    for ticket in fichier["data"]["tickets"].values():
        assert (ticket["retiree"], ticket["sursis_le"]) == (False, None)


@HORLOGE_FIXE
async def test_mineure_1_18_acceptee(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA2 : une mineure 1.18 est acceptée telle quelle (valeurs P3-j gardées)."""
    donnees = storage._migrer_1_15(storage._migrer_1_14(_donnees_1_13()))
    donnees["recurrences"]["r1"]["si_depassee"] = "retirer"
    donnees["tickets"]["carte_1"]["sursis_le"] = "2026-12-01"
    # P3-p : la 1.17 existe ; la mineure future est 1.18.
    donnees = storage._migrer_1_16(storage._migrer_1_15(donnees))
    donnees = storage._migrer_1_17(donnees)
    hass_storage[STORAGE_KEY] = fichier_stockage(copy.deepcopy(donnees), 1, 18)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    manager: KanbanManager = entree.runtime_data
    assert manager.recurrence("r1").si_depassee is SiDepassee.RETIRER
    assert manager.ticket("carte_1").sursis_le == date(2026, 12, 1)
    assert manager._serialiser() == donnees


def _ecrit_par_la_1_6_0(donnees: dict[str, Any]) -> dict[str, Any]:
    """Ce qu'écrit la 1.6.0 après avoir lu un fichier 1.14 : elle ignore les
    trois clés, puis les perd (``from_dict`` ne lit que ses clés)."""
    resultat = copy.deepcopy(donnees)
    for regle in resultat["recurrences"].values():
        del regle["si_depassee"]
    for ticket in resultat["tickets"].values():
        for cle in CLES_TICKET:
            del ticket[cle]
    return resultat


async def test_aller_retour_par_la_1_6_0(
    hass: HomeAssistant, hass_storage: dict[str, Any], freezer: FrozenDateTimeFactory
) -> None:
    """CA2, 5.1 : après un passage par la 1.6.0, la carte retirée reste archivée et
    pas faite, la règle redevient « garder » et rien d'autre ne change."""
    await hass.config.async_set_time_zone("Europe/Paris")
    freezer.move_to("2026-11-30T10:00:00+01:00")
    donnees = storage._migrer_1_14(_donnees_1_13())
    donnees["recurrences"]["r1"]["si_depassee"] = "retirer"
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 14)
    entree = await _setup(hass)
    freezer.move_to("2026-12-01T10:00:00+01:00")
    manager = await recharger(hass, entree)
    assert manager.ticket("carte_1").retiree is True
    avant = copy.deepcopy(hass_storage[STORAGE_KEY]["data"])

    assert await hass.config_entries.async_unload(entree.entry_id)
    hass_storage[STORAGE_KEY] = fichier_stockage(_ecrit_par_la_1_6_0(avant), 1, 13)
    assert await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    manager = entree.runtime_data
    carte = manager.ticket("carte_1")
    assert carte.archive_le is not None
    assert (carte.fait_le, carte.retiree) == (None, False)
    assert manager.recurrence("r1").si_depassee is SiDepassee.GARDER
    attendu = copy.deepcopy(avant)
    attendu["recurrences"]["r1"]["si_depassee"] = "garder"
    attendu["tickets"]["carte_1"]["retiree"] = False
    assert manager._serialiser() == attendu
