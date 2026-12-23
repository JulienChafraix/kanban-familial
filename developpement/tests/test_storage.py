"""Tests du stockage : premier démarrage, persistance, migrations (CA6 à CA9)."""

from __future__ import annotations

import copy
from datetime import date, time
from typing import Any

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial import const, storage
from custom_components.kanban_familial.const import REGLAGES_PAR_DEFAUT, STORAGE_KEY
from custom_components.kanban_familial.exceptions import VersionStockageIncompatible
from custom_components.kanban_familial.manager import KanbanManager

from .common import HORLOGE_FIXE, MockConfigEntry, fichier_stockage
from .conftest import recharger

COLLECTIONS = ("membres", "groupes", "projets", "tickets", "recurrences")


def _donnees_minimales() -> dict[str, Any]:
    """Données 1.1 valides, avec un membre."""
    return {
        "membres": {
            "parent_a": {
                "id": "parent_a",
                "prenom": "Parent A",
                "role": "parent",
                "couleur": "#4f46e5",
                "avatar": None,
                "person": None,
                "utilisateur_id": None,
            }
        },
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
            "maison": {
                "id": "maison",
                "nom": "Maison",
                "icone": "mdi:home",
                "couleur": "#b45309",
                "archive": False,
            }
        },
        "tickets": {},
        "recurrences": {},
        "reglages": dict(REGLAGES_PAR_DEFAUT),
    }


def _donnees_1_3() -> dict[str, Any]:
    """Données minimales au format 1.3 (nature par défaut des projets)."""
    donnees = _donnees_minimales()
    for projet in donnees["projets"].values():
        projet["nature_par_defaut"] = "coup_de_main"
    return donnees


def _donnees_1_4() -> dict[str, Any]:
    """Données minimales au format 1.4 (archive des membres et des groupes, P2-a)."""
    return storage._migrer_1_4(_donnees_1_3())


def _donnees_1_5() -> dict[str, Any]:
    """Données minimales au format 1.5 (notifications et relances, P2-b)."""
    return storage._migrer_1_5(_donnees_1_4())


async def _setup(hass: HomeAssistant) -> MockConfigEntry:
    entree = MockConfigEntry(domain=const.DOMAIN, data={})
    entree.add_to_hass(hass)
    await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    return entree


# ---------------------------------------------------------------------------
# CA6 : premier démarrage
# ---------------------------------------------------------------------------


async def test_premier_demarrage(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA6 : sans fichier, le setup écrit les valeurs par défaut (version courante)."""
    assert STORAGE_KEY not in hass_storage
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED

    fichier = hass_storage[STORAGE_KEY]
    assert fichier["version"] == 1
    # P3-a : premier démarrage écrit en 1.6 (CA1).
    assert fichier["minor_version"] == const.STORAGE_MINOR_VERSION == 17
    donnees = fichier["data"]
    assert donnees["groupes"] == {
        "parents": {
            "id": "parents",
            "nom": "Parents",
            "regle_auto": "parent",
            "archive": False,
        },
        "enfants": {
            "id": "enfants",
            "nom": "Enfants",
            "regle_auto": "enfant",
            "archive": False,
        },
        "tout_le_monde": {
            "id": "tout_le_monde",
            "nom": "Tout le monde",
            "regle_auto": "tous",
            "archive": False,
        },
    }
    assert list(donnees["projets"]) == ["quotidien", "maison", "vacances", "ecole"]
    assert donnees["projets"]["ecole"] == {
        "id": "ecole",
        "nom": "École",
        "icone": "mdi:school",
        "couleur": "#65a30d",
        "archive": False,
        # CA4 (P1-d) : École en obligatoire, les autres en coup de main.
        "nature_par_defaut": "obligatoire",
    }
    assert {i: p["nature_par_defaut"] for i, p in donnees["projets"].items()} == {
        "quotidien": "coup_de_main",
        "maison": "coup_de_main",
        "vacances": "coup_de_main",
        "ecole": "obligatoire",
    }
    assert donnees["reglages"] == REGLAGES_PAR_DEFAUT
    # Q3 : la limite d'en-cours des enfants est active par défaut, à 3.
    assert donnees["reglages"]["limite_en_cours_active"] is True
    assert donnees["reglages"]["limite_en_cours"] == 3
    assert donnees["membres"] == donnees["tickets"] == donnees["recurrences"] == {}


# ---------------------------------------------------------------------------
# CA7 : persistance
# ---------------------------------------------------------------------------


async def _remplir(manager: KanbanManager) -> None:
    """Crée des objets avec tous les champs remplis."""
    parent = await manager.async_creer_membre(
        "Parent A",
        "parent",
        "#4f46e5",
        avatar="mdi:account",
        person="person.parent_a",
        utilisateur_id="utilisateur-test-1",
    )
    enfant = await manager.async_creer_membre("Enfant 1", "enfant", "#0891b2")
    groupe = await manager.async_creer_groupe(
        "Équipe vaisselle", [enfant.id, parent.id]
    )
    projet = await manager.async_creer_projet("Jardin d'été", "mdi:flower", "#22aa44")
    regle = await manager.async_creer_recurrence(
        "FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,TH",
        date(2026, 12, 1),
        {"mode": "tour_de_role", "membres": [enfant.id, parent.id]},
        {
            "titre": "Arroser les plantes",
            "projet": projet.id,
            "description": "Avec l'arrosoir **vert**",
            "priorite": "haute",
            "etiquettes": ["extérieur"],
            "heure": "18:30",
        },
        fin={"type": "apres", "nombre": 10},
        cree_par=parent.id,
    )
    await manager.async_creer_ticket(
        "Préparer le goûter",
        "ecole",
        description="- pain\n- chocolat",
        statut="en_attente",
        assignes=[enfant.id, parent.id],
        groupe=groupe.id,
        priorite="basse",
        echeance={"date": "2026-12-24", "heure": "16:15"},
        etiquettes=["cuisine", "école"],
        attente={"motif": "Plus de pain", "relance_le": "2099-12-20"},
        recurrence_id=regle.id,
        occurrence=1,
        cree_par=enfant.id,
    )
    ticket = await manager.async_creer_ticket("Ranger la chambre", "maison")
    await manager.async_modifier_ticket(ticket.id, statut="fait")
    await manager.async_modifier_reglages(
        limite_en_cours_active=True, limite_en_cours=2
    )


@HORLOGE_FIXE
@pytest.mark.parametrize("collection", [*COLLECTIONS, "reglages"])
async def test_aller_retour_complet(
    hass: HomeAssistant, entree_chargee: MockConfigEntry, collection: str
) -> None:
    """CA7 : après rechargement, chaque collection est identique (ordre compris)."""
    manager: KanbanManager = entree_chargee.runtime_data
    await _remplir(manager)
    avant = manager._serialiser()[collection]

    nouveau = await recharger(hass, entree_chargee)
    apres = nouveau._serialiser()[collection]
    assert apres == avant
    if collection != "reglages":
        assert list(apres) == list(avant)


@HORLOGE_FIXE
async def test_aller_retour_types_natifs(
    hass: HomeAssistant, entree_chargee: MockConfigEntry
) -> None:
    """CA7 : dates, heures et accents reviennent avec leur type natif."""
    manager: KanbanManager = entree_chargee.runtime_data
    await _remplir(manager)
    nouveau = await recharger(hass, entree_chargee)
    ticket = next(t for t in nouveau.tickets() if t.titre == "Préparer le goûter")
    assert ticket.echeance is not None
    assert ticket.echeance.date == date(2026, 12, 24)
    assert ticket.echeance.heure == time(16, 15)
    assert ticket.attente is not None
    assert ticket.attente.relance_le == date(2099, 12, 20)
    assert ticket.etiquettes == ("cuisine", "école")
    assert ticket.cree_le.tzinfo is not None
    assert nouveau.projet("ecole").nom == "École"
    assert nouveau.groupe("equipe_vaisselle").nom == "Équipe vaisselle"


@HORLOGE_FIXE
async def test_chaque_mutation_est_ecrite(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    entree_chargee: MockConfigEntry,
) -> None:
    """CA7 : chaque écriture est visible dans le stockage sans recharger."""
    manager: KanbanManager = entree_chargee.runtime_data

    def fichier() -> dict[str, Any]:
        return hass_storage[STORAGE_KEY]["data"]

    membre = await manager.async_creer_membre("Parent A", "parent", "#112233")
    assert fichier()["membres"][membre.id]["prenom"] == "Parent A"
    await manager.async_modifier_membre(membre.id, couleur="#445566")
    assert fichier()["membres"][membre.id]["couleur"] == "#445566"

    groupe = await manager.async_creer_groupe("Courses", [membre.id])
    assert fichier()["groupes"][groupe.id]["membres"] == [membre.id]
    await manager.async_modifier_groupe(groupe.id, nom="Grandes courses")
    assert fichier()["groupes"][groupe.id]["nom"] == "Grandes courses"

    projet = await manager.async_creer_projet("Bricolage", "mdi:hammer", "#123456")
    assert projet.id in fichier()["projets"]
    # P1-b : un ticket ne peut plus être créé dans un projet archivé (CL17).
    ticket = await manager.async_creer_ticket("Réparer la porte", projet.id)
    assert fichier()["tickets"][ticket.id]["titre"] == "Réparer la porte"
    await manager.async_modifier_projet(projet.id, archive=True)
    assert fichier()["projets"][projet.id]["archive"] is True
    await manager.async_modifier_ticket(ticket.id, statut="en_cours")
    assert fichier()["tickets"][ticket.id]["statut"] == "en_cours"

    regle = await manager.async_creer_recurrence(
        "FREQ=DAILY",
        "2026-12-01",
        {"mode": "premier"},
        {"titre": "Mettre la table", "projet": "quotidien", "groupe": "enfants"},
    )
    assert regle.id in fichier()["recurrences"]
    await manager.async_modifier_recurrence(regle.id, active=False)
    assert fichier()["recurrences"][regle.id]["active"] is False

    await manager.async_modifier_reglages(boite_a_idees=False)
    assert fichier()["reglages"]["boite_a_idees"] is False

    await manager.async_supprimer_ticket(ticket.id)
    assert ticket.id not in fichier()["tickets"]
    await manager.async_supprimer_recurrence(regle.id)
    assert regle.id not in fichier()["recurrences"]
    await manager.async_supprimer_groupe(groupe.id)
    assert groupe.id not in fichier()["groupes"]
    await manager.async_supprimer_projet(projet.id)
    assert projet.id not in fichier()["projets"]
    await manager.async_supprimer_membre(membre.id)
    assert membre.id not in fichier()["membres"]


# ---------------------------------------------------------------------------
# CA8 : migrations
# ---------------------------------------------------------------------------


async def test_migration_appliquee(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """CA8a : une étape enregistrée est appliquée et le fichier réécrit.

    P3-n : l'étape fictive vise 1.18, après les étapes réelles 1.2 à 1.17.
    """

    def etape_1_18(donnees: dict[str, Any]) -> dict[str, Any]:
        donnees["vues"] = {}
        return donnees

    monkeypatch.setattr(const, "STORAGE_MINOR_VERSION", 18)
    monkeypatch.setattr(
        storage, "MIGRATIONS", {**storage.MIGRATIONS, (1, 18): etape_1_18}
    )
    hass_storage[STORAGE_KEY] = fichier_stockage(_donnees_minimales(), 1, 1)

    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    assert hass_storage[STORAGE_KEY]["minor_version"] == 18
    assert hass_storage[STORAGE_KEY]["data"]["vues"] == {}
    assert entree.runtime_data.membre("parent_a").prenom == "Parent A"


def _ticket_1_1(ident: str) -> dict[str, Any]:
    """Ticket au format 1.1 (sans version, archive_le ni pris_par)."""
    return {
        "id": ident,
        "titre": f"Ticket {ident}",
        "description": "",
        "projet": "maison",
        "statut": "a_faire",
        "assignes": ["parent_a"],
        "groupe": None,
        "priorite": "normale",
        "echeance": None,
        "etiquettes": [],
        "attente": None,
        "ordre": 1.0,
        "recurrence_id": None,
        "occurrence": None,
        "cree_par": None,
        "cree_le": "2026-11-28T09:00:00+00:00",
        "maj_le": "2026-11-28T09:00:00+00:00",
        "fait_le": None,
    }


async def test_migration_1_1_vers_1_2(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA20 (P1-b) : version 1, archive_le et pris_par null ; limite active (Q3).

    P1-d : le fichier va jusqu'à 1.3 (picto, nature, nature par défaut).
    """
    donnees = _donnees_minimales()
    donnees["tickets"] = {"t1": _ticket_1_1("t1"), "t2": _ticket_1_1("t2")}
    # Réglages tels que 1.1 les écrivait : limite inactive par défaut.
    donnees["reglages"]["limite_en_cours_active"] = False
    hass_storage[STORAGE_KEY] = fichier_stockage(copy.deepcopy(donnees), 1, 1)

    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    fichier = hass_storage[STORAGE_KEY]
    assert (fichier["version"], fichier["minor_version"]) == (1, 17)
    for ident in ("t1", "t2"):
        attendu = {
            **donnees["tickets"][ident],
            "version": 1,
            "archive_le": None,
            "pris_par": None,
            "picto": None,
            "nature": "coup_de_main",
            "cree_par_systeme": False,
            "envie": None,
            "annonce_differee": False,
            # P3-e (1.9).
            "modele_id": None,
            # P3-g (1.11).
            "verification": None,
            # P3-j (1.14).
            "retiree": False,
            "sursis_le": None,
        }
        assert fichier["data"]["tickets"][ident] == attendu
    # Q3 : la limite devient active, avec la même valeur (3).
    assert fichier["data"]["reglages"] == {
        **donnees["reglages"],
        "limite_en_cours_active": True,
        # P3-b (1.7).
        "etoiles_actives": True,
        "prix_envie": 5,
        # P3-f (1.10).
        "langue": "auto",
        # P3-g (1.11).
        "notifier_verification": True,
        # P3-k (1.15).
        "limite_envies_jour": "aucune",
    }
    assert fichier["data"]["reglages"]["limite_en_cours"] == 3
    # Les autres données sont inchangées (sauf la nature par défaut, 1.3, et
    # l'archivage des membres et des groupes, 1.4, et les notifications
    # coupées des membres, 1.5).
    assert fichier["data"]["recurrences"] == donnees["recurrences"]
    assert fichier["data"]["groupes"] == {
        i: {**o, "archive": False} for i, o in donnees["groupes"].items()
    }
    assert fichier["data"]["membres"] == {
        i: {
            **o,
            "archive": False,
            "notifications_coupees": [],
            "avatar_kawaii": None,
            # P3-g (1.11).
            "coups_de_main_a_verifier": False,
            # P3-k (1.15).
            "limite_envies_jour": "famille",
        }
        for i, o in donnees["membres"].items()
    }
    assert fichier["data"]["mouvements_etoiles"] == []
    assert fichier["data"]["projets"]["maison"] == {
        **donnees["projets"]["maison"],
        "nature_par_defaut": "coup_de_main",
    }
    manager: KanbanManager = entree.runtime_data
    assert manager.ticket("t1").version == 1
    assert manager.ticket("t1").archive_le is None
    assert manager.ticket("t1").pris_par is None
    assert manager.reglages().limite_en_cours_active is True


async def test_migration_1_2_garde_une_limite_reglee(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """Q3 : la limite d'en-cours d'un fichier 1.1 garde sa valeur (5)."""
    donnees = _donnees_minimales()
    donnees["reglages"]["limite_en_cours_active"] = False
    donnees["reglages"]["limite_en_cours"] = 5
    hass_storage[STORAGE_KEY] = fichier_stockage(copy.deepcopy(donnees), 1, 1)
    entree = await _setup(hass)
    reglages = entree.runtime_data.reglages()
    assert (reglages.limite_en_cours_active, reglages.limite_en_cours) == (True, 5)


async def test_limite_desactivee_en_1_2_conservee(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """Q3 : un fichier 1.2 où un parent a désactivé la limite n'est pas migré."""
    donnees = _donnees_minimales()
    donnees["reglages"]["limite_en_cours_active"] = False
    hass_storage[STORAGE_KEY] = fichier_stockage(copy.deepcopy(donnees), 1, 2)
    entree = await _setup(hass)
    assert entree.runtime_data.reglages().limite_en_cours_active is False


def test_migration_1_2_idempotente() -> None:
    """CA20 (P1-b) : l'étape rejouée sur des données 1.2 ne change rien."""
    etape = storage.MIGRATIONS[(1, 2)]
    donnees = _donnees_minimales()
    donnees["tickets"] = {
        "t1": {
            **_ticket_1_1("t1"),
            "version": 4,
            "archive_le": "2026-11-28T10:00:00+00:00",
            "pris_par": None,
        }
    }
    attendu = copy.deepcopy(donnees)
    assert etape(copy.deepcopy(donnees)) == attendu
    assert etape(etape(copy.deepcopy(donnees))) == attendu
    # Q3 : réglages 1.1 (limite inactive) : une fois migrés, rejouer l'étape
    # ne change plus rien.
    ancien = _donnees_minimales()
    ancien["reglages"]["limite_en_cours_active"] = False
    une_fois = etape(copy.deepcopy(ancien))
    assert une_fois["reglages"]["limite_en_cours_active"] is True
    assert etape(copy.deepcopy(une_fois)) == une_fois
    # Données sans tickets ou qui ne sont pas un objet : rendues telles quelles.
    assert etape({"tickets": None}) == {"tickets": None}
    assert etape(["x"]) == ["x"]  # type: ignore[arg-type]


async def test_mineure_plus_recente_acceptee(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA8b : des données 1.18 sont chargées telles quelles (CA1 de P3-e)."""
    donnees = storage._migrer_1_6(_donnees_1_5())
    donnees = storage._migrer_1_7(donnees)
    donnees = storage._migrer_1_8(donnees)
    donnees = storage._migrer_1_10(storage._migrer_1_9(donnees))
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
    assert manager._serialiser() == donnees
    assert hass_storage[STORAGE_KEY]["data"] == donnees


async def test_majeure_plus_recente_refusee(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA8c : des données 2.1 font échouer le setup sans toucher au fichier."""
    hass_storage[STORAGE_KEY] = fichier_stockage(_donnees_minimales(), 2, 1)
    initial = copy.deepcopy(hass_storage[STORAGE_KEY])

    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.SETUP_ERROR
    assert hass_storage[STORAGE_KEY] == initial


async def test_etape_manquante(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """CA8d : passer à une version majeure sans étape fait échouer le setup."""
    monkeypatch.setattr(const, "STORAGE_VERSION", 2)
    monkeypatch.setattr(storage, "MIGRATIONS", {})
    hass_storage[STORAGE_KEY] = fichier_stockage(_donnees_minimales(), 1, 1)
    initial = copy.deepcopy(hass_storage[STORAGE_KEY])

    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.SETUP_ERROR
    assert hass_storage[STORAGE_KEY] == initial


def test_migrer_ordre_des_etapes(monkeypatch: pytest.MonkeyPatch) -> None:
    """CA8a : les étapes s'appliquent dans l'ordre croissant des versions."""
    appels: list[tuple[int, int]] = []

    def etape(cible: tuple[int, int]):
        def appliquer(donnees: dict[str, Any]) -> dict[str, Any]:
            appels.append(cible)
            donnees.setdefault("trace", []).append(f"{cible[0]}.{cible[1]}")
            return donnees

        return appliquer

    monkeypatch.setattr(const, "STORAGE_MINOR_VERSION", 3)
    # Enregistrées dans le désordre exprès.
    monkeypatch.setattr(
        storage, "MIGRATIONS", {(1, 3): etape((1, 3)), (1, 2): etape((1, 2))}
    )
    origine: dict[str, Any] = {"membres": {}}
    resultat = storage.migrer(1, 1, origine)
    assert appels == [(1, 2), (1, 3)]
    assert resultat["trace"] == ["1.2", "1.3"]
    assert "trace" not in origine  # les données d'origine ne sont pas modifiées

    appels.clear()
    storage.migrer(1, 2, {})
    assert appels == [(1, 3)]


def test_migrer_changement_de_majeure(monkeypatch: pytest.MonkeyPatch) -> None:
    """CA8a/d : une étape vers la majeure suivante est appliquée, son absence refusée."""
    monkeypatch.setattr(const, "STORAGE_VERSION", 2)
    monkeypatch.setattr(const, "STORAGE_MINOR_VERSION", 1)
    monkeypatch.setattr(storage, "MIGRATIONS", {(2, 1): lambda d: {**d, "format": 2}})
    assert storage.migrer(1, 1, {"a": 1}) == {"a": 1, "format": 2}

    monkeypatch.setattr(storage, "MIGRATIONS", {})
    with pytest.raises(VersionStockageIncompatible):
        storage.migrer(1, 1, {})
    with pytest.raises(VersionStockageIncompatible):
        storage.migrer(3, 1, {})


# ---------------------------------------------------------------------------
# CA9 : normalisation au chargement
# ---------------------------------------------------------------------------


async def test_normalisation(hass: HomeAssistant, hass_storage: dict[str, Any]) -> None:
    """CA9 : groupe par défaut et réglage manquants rétablis, le reste intact."""
    donnees = _donnees_minimales()
    del donnees["groupes"]["enfants"]
    del donnees["reglages"]["archiver_fait_apres_jours"]
    membre_avant = copy.deepcopy(donnees["membres"]["parent_a"])
    # La migration 1.3 ajoute la nature par défaut (coup de main pour Maison).
    projets_avant = {
        i: {**p, "nature_par_defaut": "coup_de_main"}
        for i, p in copy.deepcopy(donnees["projets"]).items()
    }
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 1)

    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    ecrit = hass_storage[STORAGE_KEY]["data"]
    assert ecrit["groupes"]["enfants"] == {
        "id": "enfants",
        "nom": "Enfants",
        "regle_auto": "enfant",
        "archive": False,
    }
    assert ecrit["reglages"]["archiver_fait_apres_jours"] == 14
    assert ecrit["membres"]["parent_a"] == {
        **membre_avant,
        "archive": False,
        "notifications_coupees": [],
        "avatar_kawaii": None,
        "coups_de_main_a_verifier": False,
        "limite_envies_jour": "famille",
    }
    assert ecrit["projets"] == projets_avant
    manager: KanbanManager = entree.runtime_data
    assert [m.prenom for m in manager.membres_du_groupe("enfants")] == []
    assert manager.reglages().archiver_fait_apres_jours == 14


async def test_rrule_canonique_au_chargement(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """Une RRULE valide est remise sous forme canonique ; une invalide est gardée."""
    donnees = _donnees_minimales()
    commun = {
        "debut": "2026-12-01",
        "qui": {"mode": "ensemble"},
        "modele": {"titre": "Ranger", "projet": "maison"},
        "cree_le": "2026-11-28T09:00:00+00:00",
        "maj_le": "2026-11-28T09:00:00+00:00",
    }
    donnees["recurrences"] = {
        "r1": {"id": "r1", "regle": "byday=th, mo;freq=weekly;interval=01", **commun},
        "r2": {"id": "r2", "regle": "FREQ=YEARLY", **commun},
    }
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 1)

    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    ecrit = hass_storage[STORAGE_KEY]["data"]["recurrences"]
    assert ecrit["r1"]["regle"] == "FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,TH"
    assert ecrit["r2"]["regle"] == "FREQ=YEARLY"
    manager: KanbanManager = entree.runtime_data
    assert manager.recurrence("r1").regle == "FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,TH"


async def test_donnees_illisibles_refusees(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """Un contenu invalide fait échouer le setup sans réécrire le fichier.

    Le fichier est en 1.1 : la migration vers 1.2 relit les données avant que
    HA ne réécrive le fichier, qui reste donc intact.
    """
    donnees = _donnees_minimales()
    donnees["membres"]["parent_a"]["role"] = "inconnu"
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 1)
    initial = copy.deepcopy(hass_storage[STORAGE_KEY])

    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.SETUP_ERROR
    assert hass_storage[STORAGE_KEY] == initial


async def test_groupe_par_defaut_sans_regle_retabli(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA9 : un groupe par défaut stocké sans règle (ou avec une autre) la retrouve."""
    donnees = _donnees_minimales()
    donnees["groupes"]["parents"] = {
        "id": "parents",
        "nom": "Les parents",
        "regle_auto": None,
        "membres": [],
    }
    donnees["groupes"]["enfants"]["regle_auto"] = "tous"
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 1)

    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    ecrit = hass_storage[STORAGE_KEY]["data"]["groupes"]
    assert ecrit["parents"] == {
        "id": "parents",
        "nom": "Les parents",
        "regle_auto": "parent",
        "archive": False,
    }
    assert ecrit["enfants"]["regle_auto"] == "enfant"
    manager: KanbanManager = entree.runtime_data
    assert [m.id for m in manager.membres_du_groupe("parents")] == ["parent_a"]


@pytest.mark.parametrize("collection", COLLECTIONS)
async def test_cle_differente_de_l_id_refusee(
    hass: HomeAssistant, hass_storage: dict[str, Any], collection: str
) -> None:
    """Une clé qui n'est pas l'id de l'objet fait échouer le setup, fichier intact."""
    donnees = _donnees_minimales()
    donnees["tickets"]["t1"] = {
        "id": "t1",
        "titre": "Ranger",
        "projet": "maison",
        "ordre": 1.0,
        "cree_le": "2026-11-28T09:00:00+00:00",
        "maj_le": "2026-11-28T09:00:00+00:00",
    }
    donnees["recurrences"]["r1"] = {
        "id": "r1",
        "regle": "FREQ=DAILY",
        "debut": "2026-12-01",
        "qui": {"mode": "ensemble"},
        "modele": {"titre": "Ranger", "projet": "maison"},
        "cree_le": "2026-11-28T09:00:00+00:00",
        "maj_le": "2026-11-28T09:00:00+00:00",
    }
    # Un deuxième objet porte l'id du premier sous une autre clé.
    premier = next(iter(donnees[collection].values()))
    donnees[collection]["copie"] = copy.deepcopy(premier)
    hass_storage[STORAGE_KEY] = fichier_stockage(donnees, 1, 1)
    initial = copy.deepcopy(hass_storage[STORAGE_KEY])

    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.SETUP_ERROR
    assert hass_storage[STORAGE_KEY] == initial


@pytest.mark.parametrize("contenu", [["x"], "texte", 3])
async def test_donnees_non_objet_refusees(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    caplog: pytest.LogCaptureFixture,
    contenu: Any,
) -> None:
    """Des données qui ne sont pas un objet donnent une erreur explicite."""
    hass_storage[STORAGE_KEY] = fichier_stockage(contenu, 1, 1)  # type: ignore[arg-type]
    initial = copy.deepcopy(hass_storage[STORAGE_KEY])

    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.SETUP_ERROR
    assert hass_storage[STORAGE_KEY] == initial
    assert "Impossible de charger les données du Kanban familial" in caplog.text
    assert "AttributeError" not in caplog.text
