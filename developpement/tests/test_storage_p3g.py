"""Stockage 1.11 (lot P3-g) : coups de main à vérifier, CA2 et CA3."""

from __future__ import annotations

import copy
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial import const, storage
from custom_components.kanban_familial.const import STORAGE_KEY
from custom_components.kanban_familial.manager import KanbanManager
from custom_components.kanban_familial.models import Membre, Ticket

from .common import MockConfigEntry, fichier_stockage
from .test_storage_p3f import _donnees_1_9

# Ce que la 1.11 ajoute, et rien d'autre (simulation du retour arrière).
NOUVELLES_CLES_1_11 = {
    "tickets": "verification",
    "membres": "coups_de_main_a_verifier",
}

ATTENTE = {
    "etat": "a_verifier",
    "id": "jeton0000001",
    "enfants": ["enfant_1"],
    "depuis": "2026-11-30T19:00:00+00:00",
}


def _donnees_1_10() -> dict[str, Any]:
    """Données 1.10 (jeu de P3-a), sans les clés de la 1.11.

    Le jeu écrit ses objets avec ``as_dict()``, qui porte les clés 1.11 depuis
    P3-g : on les retire, comme dans un vrai fichier 1.10.
    """
    donnees = storage._migrer_1_10(_donnees_1_9())
    for collection, cle in NOUVELLES_CLES_1_11.items():
        for objet in donnees[collection].values():
            objet.pop(cle, None)
    donnees["reglages"].pop("notifier_verification", None)
    return donnees


def _carte(donnees: dict[str, Any]) -> dict[str, Any]:
    """La carte n° 1 de la règle, assignée à Enfant 1."""
    return next(t for t in donnees["tickets"].values() if t["recurrence_id"])


def _donnees_1_11_avec_attente() -> dict[str, Any]:
    """Un fichier 1.11 : Enfant 1 soumis, sa carte n° 1 faite et à vérifier."""
    donnees = storage._migrer_1_11(_donnees_1_10())
    donnees["membres"]["enfant_1"]["coups_de_main_a_verifier"] = True
    carte = _carte(donnees)
    carte.update(
        statut="fait",
        fait_le="2026-11-30T19:00:00+00:00",
        verification=copy.deepcopy(ATTENTE),
    )
    return donnees


async def _setup(hass: HomeAssistant) -> MockConfigEntry:
    entree = MockConfigEntry(domain=const.DOMAIN, data={})
    entree.add_to_hass(hass)
    await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    return entree


def test_etape_1_11() -> None:
    """CA2 : rien n'attend, aucun enfant soumis, notification active ;
    idempotente ; tolérante."""
    donnees = _donnees_1_10()
    une_fois = storage._migrer_1_11(copy.deepcopy(donnees))
    assert {t["verification"] for t in une_fois["tickets"].values()} == {None}
    assert {m["coups_de_main_a_verifier"] for m in une_fois["membres"].values()} == {
        False
    }
    assert une_fois["reglages"] == {
        **donnees["reglages"],
        "notifier_verification": True,
    }
    # Des valeurs déjà posées (retour d'une version plus récente) sont gardées.
    premier = next(iter(une_fois["tickets"]))
    une_fois["tickets"][premier]["verification"] = {"etat": "refusee"}
    une_fois["membres"]["enfant_1"]["coups_de_main_a_verifier"] = True
    une_fois["reglages"]["notifier_verification"] = False
    deux_fois = storage._migrer_1_11(copy.deepcopy(une_fois))
    assert deux_fois == une_fois
    # Données mal formées : laissées telles quelles (le chargement tranche).
    assert storage._migrer_1_11("pas un dict") == "pas un dict"  # type: ignore[arg-type]
    assert storage._migrer_1_11({}) == {}
    mal_formees = {"tickets": [], "membres": {"m": 1}, "reglages": []}
    assert storage._migrer_1_11(copy.deepcopy(mal_formees)) == mal_formees
    assert storage._migrer_1_11({"tickets": {"t": 1}}) == {"tickets": {"t": 1}}


async def test_fichier_1_10_migre(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA2 : un fichier 1.10 passe en 1.11 ; rien n'attend.

    P3-h : l'étape 1.12 suit dans la même migration."""
    hass_storage[STORAGE_KEY] = fichier_stockage(_donnees_1_10(), 1, 10)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert (fichier["version"], fichier["minor_version"]) == (1, 16)
    assert fichier["data"]["reglages"]["notifier_verification"] is True
    manager: KanbanManager = entree.runtime_data
    assert manager.tickets_a_verifier() == []
    assert manager.etoiles_en_attente() == {}
    assert not any(m.coups_de_main_a_verifier for m in manager.membres())
    assert manager.reglages().notifier_verification is True


async def test_fichier_1_11_relu_a_l_identique(
    hass: HomeAssistant, hass_storage: dict[str, Any], freezer: FrozenDateTimeFactory
) -> None:
    """CA2 : un fichier 1.11 avec une attente se relit à l'identique.

    L'horloge est gelée au lendemain de la carte faite : sinon, une fois la
    date de la carte suivante passée, la règle la crée au chargement et le
    test dépend du jour où il tourne.
    """
    freezer.move_to("2026-12-01T10:00:00+00:00")
    donnees = _donnees_1_11_avec_attente()
    hass_storage[STORAGE_KEY] = fichier_stockage(copy.deepcopy(donnees), 1, 11)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    manager: KanbanManager = entree.runtime_data
    relu = manager._serialiser()
    # P3-j et P3-k : les étapes 1.14 et 1.15 ajoutent leurs clés.
    donnees = storage._migrer_1_15(storage._migrer_1_14(donnees))
    # La règle répare sa date attendue (P3-d : sa dernière carte est faite).
    for cle in ("tickets", "membres", "reglages"):
        assert relu[cle] == donnees[cle], cle
    assert [t.id for t in manager.tickets_a_verifier()] == [_carte(donnees)["id"]]
    assert manager.etoiles_en_attente() == {"enfant_1": 1}
    assert manager.membre("enfant_1").coups_de_main_a_verifier is True


async def test_verification_incoherente_retiree(
    hass: HomeAssistant, hass_storage: dict[str, Any], caplog: Any
) -> None:
    """CA2 : une attente hors de Fait (fichier modifié à la main) est retirée
    au chargement, avec un avertissement ; le fichier est réécrit."""
    donnees = _donnees_1_11_avec_attente()
    carte = _carte(donnees)
    carte.update(statut="a_faire", fait_le=None)
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 11)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    manager: KanbanManager = entree.runtime_data
    assert manager.ticket(carte["id"]).verification is None
    assert (
        hass_storage[STORAGE_KEY]["data"]["tickets"][carte["id"]]["verification"]
        is None
    )
    assert "vérification incohérente" in caplog.text


def _lecteurs_1_3_0(monkeypatch: pytest.MonkeyPatch) -> None:
    """Fige les ``from_dict`` du ticket et du membre tels qu'en 1.3.0.

    La 1.3.0 lit chaque champ connu par ``d.get`` et ne regarde pas les
    autres : ses lecteurs ignorent ``verification`` et
    ``coups_de_main_a_verifier``. On le simule en retirant ces clés à
    l'entrée des lecteurs actuels, le fichier lu gardant les siennes.
    """
    for classe, cle in ((Ticket, "verification"), (Membre, "coups_de_main_a_verifier")):
        lire = classe.from_dict.__func__

        def _sans_cle(cls: Any, d: Any, _lire: Any = lire, _cle: str = cle) -> Any:
            assert _cle in d  # la clé 1.11 est bien dans le fichier lu
            return _lire(cls, {k: v for k, v in d.items() if k != _cle})

        monkeypatch.setattr(classe, "from_dict", classmethod(_sans_cle))


async def test_retour_arriere_1_3_0_lit_un_fichier_1_11(
    hass: HomeAssistant, hass_storage: dict[str, Any], monkeypatch: pytest.MonkeyPatch
) -> None:
    """CA3 : un fichier 1.11, avec un ticket à vérifier et un enfant soumis,
    se charge avec des lecteurs qui ignorent les clés nouvelles (ceux de la
    1.3.0) : le chargement ne casse pas, l'attente est perdue, la carte
    reste dans Fait (R2)."""
    donnees = _donnees_1_11_avec_attente()
    carte_id = _carte(donnees)["id"]
    hass_storage[STORAGE_KEY] = fichier_stockage(copy.deepcopy(donnees), 1, 11)
    _lecteurs_1_3_0(monkeypatch)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    manager: KanbanManager = entree.runtime_data
    assert manager.tickets_a_verifier() == []
    carte = manager.ticket(carte_id)
    assert carte.statut == "fait" and carte.verification is None
    assert manager.membre("enfant_1").coups_de_main_a_verifier is False


async def test_retour_arriere_puis_1_4_0(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """R2 : ce que la 1.3.0 réécrit (sans les clés de la 1.11, en mineure
    1.10) se recharge en 1.4.0 : l'attente est perdue, l'enfant n'est plus
    soumis, la carte reste dans Fait."""
    donnees = _donnees_1_11_avec_attente()
    for collection, cle in NOUVELLES_CLES_1_11.items():
        for objet in donnees[collection].values():
            objet.pop(cle)
    donnees["reglages"].pop("notifier_verification")
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 10)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    manager: KanbanManager = entree.runtime_data
    assert manager.tickets_a_verifier() == []
    carte = manager.ticket(_carte(donnees)["id"])
    assert carte.statut == "fait" and carte.verification is None
    assert manager.membre("enfant_1").coups_de_main_a_verifier is False


async def test_premier_demarrage_en_1_11(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA2 : le premier démarrage écrit les clés de la 1.11 (en 1.12 depuis
    P3-h)."""
    await _setup(hass)
    fichier = hass_storage[STORAGE_KEY]
    assert fichier["minor_version"] == const.STORAGE_MINOR_VERSION == 16
    assert fichier["data"]["reglages"]["notifier_verification"] is True
