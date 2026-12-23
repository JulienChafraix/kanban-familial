"""Stockage 1.7 (lot P3-b) : étoiles, envies et avatars kawaii, CA1."""

from __future__ import annotations

import copy
from datetime import UTC, datetime
import logging
from typing import Any

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial import const, storage
from custom_components.kanban_familial.const import STORAGE_KEY, EtatEnvie
from custom_components.kanban_familial.exceptions import ErreurValidation
from custom_components.kanban_familial.manager import KanbanManager

from .common import HORLOGE_FIXE, MockConfigEntry, fichier_stockage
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
    assert (fichier["version"], fichier["minor_version"]) == (1, 17)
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
    assert fichier["minor_version"] == 17
    assert fichier["data"]["mouvements_etoiles"] == []
    for ticket in fichier["data"]["tickets"].values():
        assert ticket["envie"] is None


@HORLOGE_FIXE
async def test_mineure_1_18_acceptee(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA1 : une mineure 1.18 est acceptée telle quelle (journal, envie, avatar)."""
    donnees = storage._migrer_1_10(
        storage._migrer_1_9(storage._migrer_1_8(_donnees_1_7()))
    )
    # Un avatar inconnu (ajouté par une version plus récente) reste lisible.
    donnees["membres"]["enfant_1"]["avatar_kawaii"] = "licorne"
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
    assert fichier["minor_version"] == const.STORAGE_MINOR_VERSION == 17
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
    assert hass_storage[STORAGE_KEY]["minor_version"] == 17


# ---------------------------------------------------------------------------
# Relecture P3-b (tour 1) : M3 (disponible négatif chargé), M6 (retour arrière)
# ---------------------------------------------------------------------------


async def test_corriger_un_disponible_negatif_charge(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """M3 : disponible chargé à −4 (affiché 0) : un montant positif est
    toujours accepté ; un négatif est refusé tant que l'affiché est à 0."""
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
    entree = await _setup(hass)
    manager: KanbanManager = entree.runtime_data
    assert manager.compte_etoiles("enfant_1").disponible == -4
    compte = await manager.async_corriger_etoiles("enfant_1", 2, par="parent_a")
    assert (compte.disponible, compte.as_dict()["disponible"]) == (-2, 0)
    with pytest.raises(ErreurValidation, match=r"^Au plus −0 : ") as erreur:
        await manager.async_corriger_etoiles("enfant_1", -1, par="parent_a")
    assert erreur.value.champ == "montant"
    compte = await manager.async_corriger_etoiles("enfant_1", 5, par="parent_a")
    assert compte.disponible == 3
    with pytest.raises(ErreurValidation, match=r"^Au plus −3 : "):
        await manager.async_corriger_etoiles("enfant_1", -4, par="parent_a")
    compte = await manager.async_corriger_etoiles("enfant_1", -3, par="parent_a")
    assert compte.disponible == 0


# Clés que l'intégration 0.7.0 (stockage 1.6) lit et réécrit, par objet :
# copie figée, relevée sur la 0.7.0 (``_serialiser`` d'un fichier 1.7 relu).
CLES_0_7_0: dict[str, frozenset[str]] = {
    "racine": frozenset(
        {"membres", "groupes", "projets", "tickets", "recurrences", "reglages"}
    ),
    "membres": frozenset(
        {
            "id",
            "prenom",
            "role",
            "couleur",
            "avatar",
            "person",
            "utilisateur_id",
            "archive",
            "notifications_coupees",
        }
    ),
    "groupes": frozenset({"id", "nom", "regle_auto", "membres", "archive"}),
    "projets": frozenset(
        {"id", "nom", "icone", "couleur", "archive", "nature_par_defaut"}
    ),
    "tickets": frozenset(
        {
            "id",
            "titre",
            "description",
            "projet",
            "statut",
            "assignes",
            "groupe",
            "priorite",
            "echeance",
            "etiquettes",
            "attente",
            "ordre",
            "recurrence_id",
            "occurrence",
            "cree_par",
            "cree_par_systeme",
            "cree_le",
            "maj_le",
            "fait_le",
            "version",
            "archive_le",
            "picto",
            "nature",
            "pris_par",
        }
    ),
    "recurrences": frozenset(
        {
            "id",
            "modele",
            "regle",
            "base",
            "debut",
            "fin",
            "qui",
            "active",
            "derniere_date",
            "derniere_occurrence",
            "dernier_membre",
            "terminee_le",
            "cree_par",
            "cree_le",
            "maj_le",
            "version",
        }
    ),
    "reglages": frozenset(
        {
            "archiver_fait",
            "archiver_fait_apres_jours",
            "boite_a_idees",
            "enfants_creent_directement",
            "limite_en_cours",
            "limite_en_cours_active",
            "notifier_assignation",
            "notifier_fait_enfant",
            "notifier_idee",
            "notifier_relance",
        }
    ),
}

# Ce que la 1.7 ajoute (puis la 1.8, lot P3-d, la 1.9, lot P3-e, la 1.10,
# lot P3-f, la 1.11, lot P3-g, la 1.12, lot P3-h, la 1.13, lot P3-i, la
# 1.14, lot P3-j, et la 1.15, lot P3-k), et rien d'autre.
NOUVELLES_CLES_1_7 = {
    "racine": {
        "mouvements_etoiles",
        "modeles",
        "envies_proposees",
        # P3-n.
        "assistants",
        "journal_assistants",
        # P3-p.
        "references_tickets",
    },
    "membres": {
        "avatar_kawaii",
        "coups_de_main_a_verifier",
        "limite_envies_jour",
    },
    "tickets": {
        "envie",
        "annonce_differee",
        "modele_id",
        "verification",
        "retiree",
        "sursis_le",
    },
    "recurrences": {
        "apparition",
        "attendue_le",
        "heure_apparition",
        "si_depassee",
    },
    "reglages": {
        "etoiles_actives",
        "prix_envie",
        "langue",
        "notifier_verification",
        "limite_envies_jour",
    },
}


def _lecture_0_7_0(donnees: dict[str, Any]) -> dict[str, Any]:
    """Ce que garde la 0.7.0 d'un fichier 1.7 : ``migrer`` le rend tel quel
    (mineure plus récente), puis chaque ``from_dict`` ne lit que ses clés et
    la sauvegarde suivante n'écrit qu'elles."""

    def garder(objet: dict[str, Any], cles: frozenset[str]) -> dict[str, Any]:
        return {cle: valeur for cle, valeur in objet.items() if cle in cles}

    resultat: dict[str, Any] = {
        collection: {
            ident: garder(objet, CLES_0_7_0[collection])
            for ident, objet in donnees[collection].items()
        }
        for collection in ("membres", "groupes", "projets", "tickets", "recurrences")
    }
    resultat["reglages"] = garder(donnees["reglages"], CLES_0_7_0["reglages"])
    return resultat


async def test_fichier_1_7_relu_par_0_7_0(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """M6, R1 : un fichier 1.7 écrit par la 0.8.0 reste lisible par la 0.7.0.

    La 0.7.0 elle-même n'est pas embarquée (trop lourde à figer : gestionnaire,
    modèles et stockage) ; sa lecture est vérifiée à la main par le relecteur
    (script ``charger070.py`` : un fichier 1.7 relu par la 0.7.0 extraite de
    l'étiquette, « charge OK »). Ce test fige ce dont ce contrôle dépend :
    - les clés de la 1.7 sont celles de la 0.7.0 **plus** les seules nouvelles
      (aucune clé renommée, retirée ou changée de sens) ;
    - la migration 1.6 -> 1.7 ne touche aucune valeur que la 0.7.0 lit ;
    - ce que la 0.7.0 garde du fichier se relit en 0.8.0 sans erreur.
    """
    hass_storage[STORAGE_KEY] = fichier_stockage(_donnees_1_7(), 1, 7)
    entree = await _setup(hass)
    manager: KanbanManager = entree.runtime_data
    ecrit = manager._serialiser()

    assert set(ecrit) - CLES_0_7_0["racine"] == NOUVELLES_CLES_1_7["racine"]
    assert CLES_0_7_0["racine"] <= set(ecrit)
    for collection in ("membres", "groupes", "projets", "tickets", "recurrences"):
        cles: set[str] = set()
        for objet in ecrit[collection].values():
            cles |= set(objet)
        assert cles - CLES_0_7_0[collection] == NOUVELLES_CLES_1_7.get(
            collection, set()
        ), collection
    assert (
        set(ecrit["reglages"]) - CLES_0_7_0["reglages"]
        == NOUVELLES_CLES_1_7["reglages"]
    )
    assert CLES_0_7_0["reglages"] <= set(ecrit["reglages"])

    # La migration 1.6 -> 1.7 ne change aucune valeur lue par la 0.7.0.
    avant = _donnees_1_6()
    assert _lecture_0_7_0(storage._migrer_1_7(copy.deepcopy(avant))) == (
        _lecture_0_7_0(avant)
    )

    # Ce que la 0.7.0 réécrirait (fichier marqué 1.6) se relit en 0.8.0.
    retour = _lecture_0_7_0(ecrit)
    await hass.config_entries.async_unload(entree.entry_id)
    await hass.async_block_till_done()
    hass_storage[STORAGE_KEY] = fichier_stockage(retour, 1, 6)
    entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    relu: KanbanManager = entree.runtime_data
    assert {t.id for t in relu.tickets()} == set(ecrit["tickets"])
    assert relu.compte_etoiles("enfant_1").disponible == 0


# ---------------------------------------------------------------------------
# Relecture P3-b (tour 2) : journal hors de l'ordre chronologique
# ---------------------------------------------------------------------------


async def test_journal_desordonne_charge(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    caplog: pytest.LogCaptureFixture,
) -> None:
    """M1 : un journal dont un mouvement précède de plus d'un jour le mouvement
    écrit avant lui est chargé tel quel ; le total de la semaine le relit en
    entier (un parcours à rebours s'arrêterait sur ce mouvement ancien)."""
    donnees = _donnees_1_7()
    donnees["mouvements_etoiles"].append(
        _mouvement(
            id="m4",
            ticket_id="t_vieux",
            titre="Arroser",
            le="2026-11-10T09:00:00+00:00",
        )
    )
    hass_storage[STORAGE_KEY] = fichier_stockage(copy.deepcopy(donnees), 1, 7)
    with caplog.at_level(logging.INFO):
        entree = await _setup(hass)
    assert entree.state is ConfigEntryState.LOADED
    manager: KanbanManager = entree.runtime_data
    assert manager._ordre_journal.ordonne is False
    assert "journal des étoiles hors de l'ordre chronologique" in caplog.text
    # Mercredi 2/12/2026 : semaine du lundi 30/11 ; m1 et m2 comptent, la
    # réservation (m3) et le gain du 10/11 (m4) non.
    mercredi = datetime(2026, 12, 2, 12, tzinfo=UTC)
    compte = manager.compte_etoiles("enfant_1", maintenant=mercredi)
    assert compte.semaine == 2
    assert (compte.disponible, compte.reserve) == (2, 1)
    # Le journal n'est ni trié ni corrigé : il reprend le fichier.
    assert manager._serialiser()["mouvements_etoiles"] == donnees["mouvements_etoiles"]
    assert (
        hass_storage[STORAGE_KEY]["data"]["mouvements_etoiles"]
        == donnees["mouvements_etoiles"]
    )
