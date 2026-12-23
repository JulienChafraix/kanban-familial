"""Stockage 1.12 (lot P3-h) : envies proposées par les parents, CA1 à CA3.

L'étape 1.11 -> 1.12 vient après celle de P3-g (1.10 -> 1.11, coups de main
à vérifier) : le fichier 1.11 de départ porte donc les champs de P3-g, qui
doivent traverser la migration intacts.
"""

from __future__ import annotations

import copy
from typing import Any

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial import const, envies_proposees, storage
from custom_components.kanban_familial.const import STORAGE_KEY
from custom_components.kanban_familial.manager import KanbanManager

from .common import MockConfigEntry, fichier_stockage
from .test_storage_p1d import _donnees_1_2
from .test_storage_p3b import _donnees_1_7
from .test_storage_p3g import ATTENTE

TITRES_FR = [
    "Une histoire en plus ce soir",
    "Choisir le dessert",
    "Choisir le film du vendredi",
    "Sortie au parc avec papa ou maman",
]
TITRES_EN = [
    "An extra story tonight",
    "Choose dessert",
    "Pick the Friday film",
    "A trip to the park with Mum or Dad",
]
PICTOS = ["\U0001f4d6", "\U0001f368", "\U0001f3ac", "\U0001f6dd"]


def _donnees_1_11() -> dict[str, Any]:
    """Données 1.11 : le jeu de P3-b (une envie réservée t_envie), sans liste,
    avec les champs de P3-g (Enfant 1 soumis à vérification, notification
    « à vérifier » coupée, un ticket qui attend un parent).

    Le jeu de P3-b écrit ses réglages avec ``Reglages().as_dict()`` : la
    langue est retirée puis remise par l'étape 1.10, comme dans un vrai
    fichier.
    """
    donnees = storage._migrer_1_9(storage._migrer_1_8(_donnees_1_7()))
    donnees["reglages"].pop("langue", None)
    donnees = storage._migrer_1_11(storage._migrer_1_10(donnees))
    donnees.pop("envies_proposees", None)
    donnees["membres"]["enfant_1"]["coups_de_main_a_verifier"] = True
    donnees["reglages"]["notifier_verification"] = False
    donnees["tickets"]["carte_1"].update(
        statut="fait",
        fait_le="2026-11-30T19:00:00+00:00",
        verification=copy.deepcopy(ATTENTE),
    )
    return donnees


def _envies(donnees: dict[str, Any]) -> list[dict[str, Any]]:
    """Les envies proposées d'un fichier, dans l'ordre des parents."""
    return sorted(donnees["envies_proposees"].values(), key=lambda e: e["ordre"])


async def _setup(hass: HomeAssistant) -> MockConfigEntry:
    entree = MockConfigEntry(domain=const.DOMAIN, data={})
    entree.add_to_hass(hass)
    await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    return entree


# ---------------------------------------------------------------------------
# L'étape seule
# ---------------------------------------------------------------------------


def test_etape_1_12_quatre_envies() -> None:
    """CA1 : quatre envies (pictos, ordre, pour tous, pas « une seule fois »),
    au prix en vigueur ; ``proposee`` ajouté aux envies des tickets."""
    donnees = _donnees_1_11()
    donnees["reglages"]["prix_envie"] = 7
    assert "proposee" not in donnees["tickets"]["t_envie"]["envie"]
    resultat = storage._migrer_1_12(copy.deepcopy(donnees), langue_systeme="fr")
    assert resultat["tickets"]["t_envie"]["envie"] == {
        "membre": "enfant_1",
        "prix": 1,
        "etat": "reservee",
        "proposee": None,
    }
    # Les tickets ordinaires gardent ``envie: null``.
    assert {
        t["envie"] is None for i, t in resultat["tickets"].items() if i != "t_envie"
    } == {True}
    envies = _envies(resultat)
    assert [e["titre"] for e in envies] == TITRES_FR
    assert [e["picto"] for e in envies] == PICTOS
    assert [e["ordre"] for e in envies] == [1.0, 2.0, 3.0, 4.0]
    for envie in envies:
        assert envie["id"] in resultat["envies_proposees"]
        assert resultat["envies_proposees"][envie["id"]] is envie
        assert (envie["prix"], envie["pour"], envie["enfants"]) == (7, "tous", [])
        assert (envie["une_seule_fois"], envie["archive"], envie["version"]) == (
            False,
            False,
            1,
        )
        assert envie["cree_par"] is None
        assert envie["cree_le"] == envie["maj_le"]
    assert len({e["id"] for e in envies}) == 4


@pytest.mark.parametrize(
    ("prix", "attendu"),
    [(5, 5), (7, 7), (20, 20), (80, 50), (0, 5), (-3, 5), ("7", 5), (True, 5)],
)
def test_etape_1_12_prix(prix: Any, attendu: int) -> None:
    """CA1 : le prix d'une envie en vigueur, 5 s'il est invalide, 50 au plus."""
    donnees = _donnees_1_11()
    donnees["reglages"]["prix_envie"] = prix
    resultat = storage._migrer_1_12(donnees)
    assert {e["prix"] for e in _envies(resultat)} == {attendu}


def test_etape_1_12_prix_absent() -> None:
    """CA1 : prix absent (ou réglages absents) : 5 étoiles."""
    donnees = _donnees_1_11()
    del donnees["reglages"]["prix_envie"]
    assert {e["prix"] for e in _envies(storage._migrer_1_12(donnees))} == {5}
    resultat = storage._migrer_1_12({"reglages": "mal formé"})
    assert {e["prix"] for e in _envies(resultat)} == {5}
    assert {e["prix"] for e in _envies(storage._migrer_1_12({}))} == {5}


@pytest.mark.parametrize(
    ("reglage", "systeme", "titres"),
    [
        ("fr", "en", TITRES_FR),
        ("en", "fr", TITRES_EN),
        ("auto", "fr", TITRES_FR),
        ("auto", "fr-CA", TITRES_FR),
        ("auto", "en-GB", TITRES_EN),
        ("auto", "de", TITRES_EN),
        ("auto", None, TITRES_EN),
        # Code d'une version plus récente : lu comme « auto ».
        ("de", "fr", TITRES_FR),
        # Réglage mal typé : « auto » (le chargement refusera le fichier).
        (3, "fr", TITRES_FR),
    ],
)
def test_etape_1_12_langue(
    reglage: Any, systeme: str | None, titres: list[str]
) -> None:
    """CA2 : titres de la langue de la famille ; en « auto », celle du système,
    l'anglais pour une langue sans textes."""
    donnees = _donnees_1_11()
    donnees["reglages"]["langue"] = reglage
    resultat = storage._migrer_1_12(donnees, langue_systeme=systeme)
    assert [e["titre"] for e in _envies(resultat)] == titres


def test_etape_1_12_langue_sans_reglage() -> None:
    """CA2 : sans réglage de langue, celle du système."""
    donnees = _donnees_1_11()
    del donnees["reglages"]["langue"]
    resultat = storage._migrer_1_12(donnees, langue_systeme="fr")
    assert [e["titre"] for e in _envies(resultat)] == TITRES_FR


def test_etape_1_12_idempotente_et_tolerante() -> None:
    """CA1 : rejouée, elle ne change rien ; une liste présente, même vide, est
    gardée ; les entrées mal formées sont laissées telles quelles."""
    une_fois = storage._migrer_1_12(_donnees_1_11())
    deux_fois = storage._migrer_1_12(copy.deepcopy(une_fois), langue_systeme="fr")
    assert deux_fois == une_fois
    # Une famille qui a vidé sa liste la garde vide.
    vide = {**_donnees_1_11(), "envies_proposees": {}}
    assert storage._migrer_1_12(copy.deepcopy(vide)) == {
        **vide,
        "tickets": une_fois["tickets"],
    }
    # Une valeur qui n'est pas un objet est gardée (le chargement la refuse).
    assert storage._migrer_1_12({"envies_proposees": []}) == {"envies_proposees": []}
    # Une envie déjà liée (retour d'une version plus récente) garde son lien.
    une_fois["tickets"]["t_envie"]["envie"]["proposee"] = "abc"
    assert storage._migrer_1_12(copy.deepcopy(une_fois)) == une_fois
    assert storage._migrer_1_12("pas un dict") == "pas un dict"  # type: ignore[arg-type]
    tolerant = {
        "tickets": {"a": "pas un dict", "b": {"envie": "pas un dict"}, "c": {}},
        "envies_proposees": {},
    }
    assert storage._migrer_1_12(copy.deepcopy(tolerant)) == tolerant
    assert storage._migrer_1_12({"tickets": [], "envies_proposees": {}}) == {
        "tickets": [],
        "envies_proposees": {},
    }


def test_migrer_passe_la_langue_a_la_seule_etape_qui_la_demande() -> None:
    """Q4 : ``migrer`` donne ``langue_systeme`` aux étapes de
    ``ETAPES_AVEC_LANGUE`` ; les autres gardent un seul argument (sinon, un
    fichier 1.9 lèverait TypeError dans ``_migrer_1_10``)."""
    etapes = storage.ETAPES_AVEC_LANGUE
    assert etapes == frozenset({(1, 12)})
    donnees = _donnees_1_11()
    donnees["reglages"].pop("langue")
    resultat = storage.migrer(1, 9, donnees, langue_systeme="fr")
    assert resultat["reglages"]["langue"] == "auto"
    assert [e["titre"] for e in _envies(resultat)] == TITRES_FR
    # Sans langue : l'anglais.
    resultat = storage.migrer(1, 11, _donnees_1_11())
    assert [e["titre"] for e in _envies(resultat)] == TITRES_EN


def test_prix_initial() -> None:
    """Q4 : prix des envies préremplies."""
    assert envies_proposees.prix_initial(12) == 12
    assert envies_proposees.prix_initial(None) == 5
    assert envies_proposees.prix_initial(1.5) == 5
    assert envies_proposees.prix_initial(51) == 50


# ---------------------------------------------------------------------------
# Par Home Assistant (Store)
# ---------------------------------------------------------------------------


async def test_fichier_1_11_migre(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1, CA2 : un fichier 1.11 passe en 1.12 ; titres dans la langue du
    système (anglais dans les tests) ; l'envie réservée garde son prix."""
    donnees = _donnees_1_11()
    donnees["reglages"]["prix_envie"] = 8
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 11)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert (fichier["version"], fichier["minor_version"]) == (1, 17)
    assert [e["titre"] for e in _envies(fichier["data"])] == TITRES_EN
    assert {e["prix"] for e in _envies(fichier["data"])} == {8}
    assert fichier["data"]["tickets"]["t_envie"]["envie"]["proposee"] is None
    manager: KanbanManager = entree.runtime_data
    assert [e.titre for e in manager.envies_proposees()] == TITRES_EN
    envie = manager.ticket("t_envie").envie
    assert envie is not None
    assert (envie.prix, envie.etat, envie.proposee) == (1, "reservee", None)
    # Les champs de P3-g (1.11) traversent l'étape 1.12 intacts.
    assert fichier["data"]["membres"]["enfant_1"]["coups_de_main_a_verifier"]
    assert fichier["data"]["reglages"]["notifier_verification"] is False
    assert fichier["data"]["tickets"]["carte_1"]["verification"] == ATTENTE
    assert [t.id for t in manager.tickets_a_verifier()] == ["carte_1"]


async def test_fichier_1_11_migre_en_francais(
    hass: HomeAssistant, hass_storage: dict[str, Any], langue_fr: None
) -> None:
    """CA2 : système en français et réglage « auto » : titres français (la
    langue vient de ``hass.config.language``, passée par le Store)."""
    hass_storage[STORAGE_KEY] = fichier_stockage(_donnees_1_11(), 1, 11)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    assert [e.titre for e in entree.runtime_data.envies_proposees()] == TITRES_FR


async def test_fichier_1_11_langue_forcee(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA2 : réglage « fr » forcé, système en anglais : titres français."""
    donnees = _donnees_1_11()
    donnees["reglages"]["langue"] = "fr"
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 11)
    entree = await _setup(hass)
    assert [e.titre for e in entree.runtime_data.envies_proposees()] == TITRES_FR


async def test_fichier_1_1_migre_jusqu_a_1_12(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : un fichier 1.1 passe par toutes les étapes jusqu'à 1.12."""
    donnees = _donnees_1_2()
    for ticket in donnees["tickets"].values():
        for cle in ("version", "archive_le", "pris_par"):
            ticket.pop(cle, None)
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 1)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert fichier["minor_version"] == const.STORAGE_MINOR_VERSION == 17
    assert [e["titre"] for e in _envies(fichier["data"])] == TITRES_EN
    assert {e["prix"] for e in _envies(fichier["data"])} == {5}


async def test_mineure_1_18_acceptee(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA3 : une mineure 1.18 est relue telle quelle, champs inconnus ignorés."""
    donnees = storage._migrer_1_13(storage._migrer_1_12(_donnees_1_11()))
    donnees = storage._migrer_1_14(donnees)
    for envie in donnees["envies_proposees"].values():
        envie["champ_futur"] = 1
    donnees["tickets"]["t_envie"]["envie"]["champ_futur"] = "x"
    # P3-p : la 1.17 existe ; la mineure future est 1.18.
    donnees = storage._migrer_1_16(storage._migrer_1_15(donnees))
    donnees = storage._migrer_1_17(donnees)
    hass_storage[STORAGE_KEY] = fichier_stockage(copy.deepcopy(donnees), 1, 18)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    manager: KanbanManager = entree.runtime_data
    assert len(manager.envies_proposees()) == 4
    serialise = manager._serialiser()
    for envie in donnees["envies_proposees"].values():
        del envie["champ_futur"]
    del donnees["tickets"]["t_envie"]["envie"]["champ_futur"]
    assert serialise["envies_proposees"] == donnees["envies_proposees"]
    assert serialise["tickets"]["t_envie"] == donnees["tickets"]["t_envie"]


async def test_fichier_1_12_sans_liste(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """4.3 : un fichier déjà en 1.12 sans la clé donne une liste vide (on ne
    repréremplit qu'à la migration)."""
    donnees = storage._migrer_1_12(_donnees_1_11())
    del donnees["envies_proposees"]
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 12)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    assert entree.runtime_data.envies_proposees() == []
    assert hass_storage[STORAGE_KEY]["data"]["envies_proposees"] == {}


async def test_premier_demarrage_en_1_12(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA2 : la première installation préremplit les quatre envies, à 5 étoiles,
    dans la langue du système (anglais dans les tests)."""
    entree = await _setup(hass)
    fichier = hass_storage[STORAGE_KEY]
    assert fichier["minor_version"] == 17
    envies = _envies(fichier["data"])
    assert [e["titre"] for e in envies] == TITRES_EN
    assert [e["picto"] for e in envies] == PICTOS
    assert {e["prix"] for e in envies} == {5}
    assert {e["pour"] for e in envies} == {"tous"}
    manager: KanbanManager = entree.runtime_data
    assert [e.ordre for e in manager.envies_proposees()] == [1.0, 2.0, 3.0, 4.0]


async def test_premier_demarrage_en_francais(
    hass: HomeAssistant, hass_storage: dict[str, Any], langue_fr: None
) -> None:
    """CA2 : système en français : titres français à la première installation."""
    await _setup(hass)
    assert [e["titre"] for e in _envies(hass_storage[STORAGE_KEY]["data"])] == (
        TITRES_FR
    )


def _mal_formee(modifier: Any) -> dict[str, Any]:
    donnees = storage._migrer_1_12(_donnees_1_11())
    premiere = _envies(donnees)[0]
    modifier(donnees, premiere)
    return donnees


@pytest.mark.parametrize(
    "modifier",
    [
        lambda d, e: e.update(picto="abc"),
        lambda d, e: e.update(picto=None),
        lambda d, e: e.update(prix=0),
        lambda d, e: e.update(prix="5"),
        lambda d, e: e.update(pour="quelques"),
        lambda d, e: e.update(pour="certains", enfants=[]),
        lambda d, e: e.update(titre=" "),
        lambda d, e: e.update(id="autre"),
        lambda d, e: d.update(envies_proposees=[]),
        lambda d, e: d["tickets"]["t_envie"]["envie"].update(proposee=3),
    ],
    ids=[
        "picto",
        "picto_absent",
        "prix_0",
        "prix_texte",
        "pour",
        "certains_sans_enfant",
        "titre_vide",
        "cle_differente",
        "liste",
        "proposee",
    ],
)
async def test_fichier_1_12_mal_forme_refuse(
    hass: HomeAssistant, hass_storage: dict[str, Any], modifier: Any
) -> None:
    """CA3 : un fichier 1.12 mal formé refuse le chargement sans être réécrit."""
    hass_storage[STORAGE_KEY] = fichier_stockage(_mal_formee(modifier), 1, 12)
    initial = copy.deepcopy(hass_storage[STORAGE_KEY])
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.SETUP_ERROR
    assert hass_storage[STORAGE_KEY] == initial


async def test_fichier_1_11_mal_forme_garde(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA3 : une liste mal formée dans un fichier 1.11 (retour arrière d'une
    version future) refuse la migration, et le fichier reste intact."""
    donnees = _donnees_1_11()
    donnees["envies_proposees"] = {"x": {"id": "x", "titre": "Film"}}
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 11)
    initial = copy.deepcopy(hass_storage[STORAGE_KEY])
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.SETUP_ERROR
    assert hass_storage[STORAGE_KEY] == initial
