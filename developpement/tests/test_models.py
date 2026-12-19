"""Tests du modèle : validateurs purs et sérialisation (CA10, CA12, CA14, CA15)."""

from __future__ import annotations

from datetime import UTC, date, datetime, time
from typing import Any

import pytest

from custom_components.kanban_familial.const import Apparition, BaseRecurrence, Statut
from custom_components.kanban_familial.exceptions import ErreurValidation
from custom_components.kanban_familial.models import (
    Echeance,
    FinRecurrence,
    Groupe,
    Membre,
    Projet,
    Reglages,
    RegleRecurrence,
    Ticket,
    nettoyer_etiquettes,
    valider_couleur,
    valider_icone,
    valider_person,
    valider_rrule,
)

MAINTENANT = datetime(2026, 11, 28, 9, 30, tzinfo=UTC)


def _membre(**changements: Any) -> dict[str, Any]:
    return {
        "id": "parent_a",
        "prenom": "Parent A",
        "role": "parent",
        "couleur": "#4f46e5",
        **changements,
    }


def _ticket(**changements: Any) -> dict[str, Any]:
    return {
        "id": "abc",
        "titre": "Faire les courses",
        "projet": "quotidien",
        "ordre": 1.0,
        "cree_le": MAINTENANT,
        "maj_le": MAINTENANT,
        **changements,
    }


def _regle(**changements: Any) -> dict[str, Any]:
    return {
        "id": "r1",
        "regle": "FREQ=WEEKLY;BYDAY=MO",
        "debut": "2026-12-01",
        "qui": {"mode": "ensemble", "membres": ["enfant_1"]},
        "modele": {"titre": "Vider le lave-vaisselle", "projet": "maison"},
        "cree_le": MAINTENANT,
        "maj_le": MAINTENANT,
        **changements,
    }


# ---------------------------------------------------------------------------
# Validateurs de format
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("valeur", ["#4f46e5", "#ABCDEF", "#000000"])
def test_couleur_acceptee(valeur: str) -> None:
    """CA10/CA12 : couleur #rrggbb."""
    assert valider_couleur(valeur) == valeur


@pytest.mark.parametrize("valeur", ["rouge", "#fff", "4f46e5", "#4f46e5ff", None, 12])
def test_couleur_refusee(valeur: Any) -> None:
    """CA10/CA12 : couleur mal formée refusée."""
    with pytest.raises(ErreurValidation):
        valider_couleur(valeur)


@pytest.mark.parametrize("valeur", ["mdi:home", "mdi:calendar-check", "mdi:numeric-1"])
def test_icone_acceptee(valeur: str) -> None:
    """CA12 : icône mdi:..."""
    assert valider_icone(valeur) == valeur


@pytest.mark.parametrize("valeur", ["beach", "mdi:", "mdi:Beach", "hass:home", None])
def test_icone_refusee(valeur: Any) -> None:
    """CA12 : icône sans préfixe mdi: refusée."""
    with pytest.raises(ErreurValidation):
        valider_icone(valeur)


@pytest.mark.parametrize("valeur", ["sensor.x", "person.", "person.Parent", "parent_a"])
def test_person_refusee(valeur: str) -> None:
    """CA10 : person au format person.<slug>."""
    with pytest.raises(ErreurValidation):
        valider_person(valeur)
    assert valider_person("person.parent_a") == "person.parent_a"


def test_etiquettes_nettoyees() -> None:
    """CA14 : espaces retirés, doublons supprimés dans l'ordre."""
    assert nettoyer_etiquettes(["  courses ", "école", "courses", "école "]) == [
        "courses",
        "école",
    ]
    assert nettoyer_etiquettes(None) == []
    for invalide in (["ok", "  "], [""], "courses", [3]):
        with pytest.raises(ErreurValidation):
            nettoyer_etiquettes(invalide)


# ---------------------------------------------------------------------------
# RRULE (CA15)
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    "regle",
    [
        "FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,TH",
        "FREQ=MONTHLY;BYMONTHDAY=5",
        "FREQ=DAILY;INTERVAL=2",
        "FREQ=DAILY;INTERVAL=999",
        "FREQ=MONTHLY;BYMONTHDAY=-1",
        "freq=weekly;byday=sa",
    ],
)
def test_rrule_acceptee(regle: str) -> None:
    """CA15 : sous-ensemble de RRULE accepté."""
    assert valider_rrule(regle) == regle.strip().upper()


@pytest.mark.parametrize(
    "regle",
    [
        "FREQ=YEARLY",
        "FREQ=DAILY;INTERVAL=0",
        "FREQ=DAILY;INTERVAL=-1",
        "FREQ=DAILY;INTERVAL=x",
        "FREQ=WEEKLY;BYDAY=XX",
        "FREQ=WEEKLY;BYDAY=1MO",
        "FREQ=WEEKLY;BYDAY=MO,MO",
        "FREQ=DAILY;BYDAY=MO",
        "FREQ=WEEKLY;BYMONTHDAY=5",
        "FREQ=MONTHLY;BYMONTHDAY=0",
        "FREQ=MONTHLY;BYMONTHDAY=32",
        "FREQ=WEEKLY;COUNT=3",
        "FREQ=WEEKLY;UNTIL=20261231T000000Z",
        "FREQ=WEEKLY;BYHOUR=8",
        "FREQ=WEEKLY;FREQ=DAILY",
        "INTERVAL=2",
        "FREQ=WEEKLY;",
        "FREQ",
        "",
        "   ",
        None,
        # Chiffres non ASCII : isdigit()/\d les acceptaient, int() échouait.
        "FREQ=DAILY;INTERVAL=²",
        "FREQ=DAILY;INTERVAL=٣",
        "FREQ=MONTHLY;BYMONTHDAY=٥",
        "FREQ=MONTHLY;BYMONTHDAY=5,05",
        # Longueurs bornées : int() lève ValueError au-delà de 4300 chiffres.
        "FREQ=DAILY;INTERVAL=1000",
        "FREQ=DAILY;INTERVAL=0001",
        "FREQ=DAILY;INTERVAL=" + "1" * 5000,
        "FREQ=MONTHLY;BYMONTHDAY=005",
        "FREQ=MONTHLY;BYMONTHDAY=" + "0" * 5000 + "1",
    ],
)
def test_rrule_refusee(regle: Any) -> None:
    """CA15 : RRULE hors du sous-ensemble refusée (toujours ErreurValidation)."""
    with pytest.raises(ErreurValidation):
        valider_rrule(regle)


@pytest.mark.parametrize(
    ("regle", "canonique"),
    [
        ("FREQ = DAILY ; INTERVAL = 2", "FREQ=DAILY;INTERVAL=2"),
        ("FREQ=WEEKLY;BYDAY=MO, TH", "FREQ=WEEKLY;BYDAY=MO,TH"),
        ("byday=th,mo;freq=weekly", "FREQ=WEEKLY;BYDAY=MO,TH"),
        ("FREQ=DAILY;INTERVAL=02", "FREQ=DAILY;INTERVAL=2"),
        ("FREQ=MONTHLY;BYMONTHDAY=-1, 15,01", "FREQ=MONTHLY;BYMONTHDAY=1,15,-1"),
    ],
)
def test_rrule_forme_canonique(regle: str, canonique: str) -> None:
    """La RRULE renvoyée (et stockée) est canonique, sans espaces."""
    assert valider_rrule(regle) == canonique
    assert valider_rrule(canonique) == canonique


@pytest.mark.parametrize(
    ("valider", "valeur"),
    [
        (valider_couleur, "#aabbcc\n"),
        (valider_icone, "mdi:account\n"),
        (valider_person, "person.parent_a\n"),
    ],
)
def test_saut_de_ligne_final_refuse(valider: Any, valeur: str) -> None:
    """Les motifs portent sur toute la valeur : pas de saut de ligne final."""
    with pytest.raises(ErreurValidation):
        valider(valeur)


@pytest.mark.parametrize("regle", ["FREQ=WEEKLY;BYDAY=MO", "FREQ=MONTHLY;BYMONTHDAY=5"])
def test_rrule_apres_fin_sans_jours(regle: str) -> None:
    """CA15 : avec base apres_fin, BYDAY et BYMONTHDAY sont refusés."""
    assert valider_rrule(regle, BaseRecurrence.DATES_FIXES)
    with pytest.raises(ErreurValidation):
        valider_rrule(regle, BaseRecurrence.APRES_FIN)
    assert valider_rrule("FREQ=DAILY;INTERVAL=3", BaseRecurrence.APRES_FIN)


# ---------------------------------------------------------------------------
# Classes
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    "changement",
    [
        {"prenom": ""},
        {"prenom": "   "},
        {"prenom": None},
        {"role": "admin"},
        {"couleur": "rouge"},
        {"person": "sensor.x"},
    ],
)
def test_membre_refuse(changement: dict[str, Any]) -> None:
    """CA10 : prénom vide, rôle hors liste, couleur ou person mal formés."""
    with pytest.raises(ErreurValidation):
        Membre.from_dict(_membre(**changement))


def test_membre_aller_retour() -> None:
    """CA10 : sérialisation complète d'un membre."""
    membre = Membre.from_dict(
        _membre(avatar="mdi:account", person="person.parent_a", utilisateur_id="u1")
    )
    assert Membre.from_dict(membre.as_dict()) == membre
    assert Membre.from_dict(_membre(person="", avatar="")).person is None


@pytest.mark.parametrize(
    "avatar",
    [
        "mdi:account-child",
        "https://exemple.test/avatar.png",
        "/local/avatars/enfant_1.png",
        "/api/image/serve/0123abcd/512x512",
        "/local/avatars/enfant..1.png",
        "https://exemple.test/a.png?v=..",
    ],
)
def test_avatar_accepte(avatar: str) -> None:
    """Avatar : icône mdi, URL https, image du dossier www ou téléversée."""
    assert Membre.from_dict(_membre(avatar=avatar)).avatar == avatar


@pytest.mark.parametrize(
    "avatar",
    [
        "javascript:alert(1)",
        "data:image/png;base64,AAAA",
        "http://exemple.test/avatar.png",
        "//exemple.test/avatar.png",
        "/config/secrets.yaml",
        "mdi:Pas Une Icone",
        'https://exemple.test/a.png" onerror="alert(1)',
        "https://exemple.test/a b.png",
        "https://",
        42,
        # Caractères de contrôle, parenthèses et remontée de dossier.
        "https://exemple.test/a\x00b.png",
        "https://exemple.test/a\x7fb.png",
        "https://exemple.test/a\x1bb.png",
        "https://exemple.test/a).png",
        "https://exemple.test/(a.png",
        "/local/../secrets.yaml",
        "/local/avatars/../../secrets.yaml",
        "/local/%2e%2e/secrets.yaml",
        "/api/image/..",
    ],
)
def test_avatar_refuse(avatar: Any) -> None:
    """Avatar : tout autre schéma ou chemin est refusé."""
    with pytest.raises(ErreurValidation):
        Membre.from_dict(_membre(avatar=avatar))


def test_groupe_par_defaut_sans_liste_de_membres() -> None:
    """CA11 : un groupe calculé ne stocke pas de membres."""
    groupe = Groupe.from_dict(
        {"id": "enfants", "nom": "Enfants", "regle_auto": "enfant", "membres": ["x"]}
    )
    assert groupe.membres == ()
    assert "membres" not in groupe.as_dict()
    libre = Groupe.from_dict({"id": "g", "nom": "G", "membres": ["a", "b", "a"]})
    assert libre.membres == ("a", "b")
    assert libre.as_dict()["membres"] == ["a", "b"]


def test_projet_archive_par_defaut() -> None:
    """CA12 : archive faux par défaut, booléen exigé."""
    projet = Projet.from_dict(
        {"id": "maison", "nom": "Maison", "icone": "mdi:home", "couleur": "#b45309"}
    )
    assert projet.archive is False
    with pytest.raises(ErreurValidation):
        Projet.from_dict({**projet.as_dict(), "archive": "oui"})


def test_ticket_aller_retour_complet() -> None:
    """CA7/CA13 : un ticket complet survit à la sérialisation JSON."""
    ticket = Ticket.from_dict(
        _ticket(
            description="**urgent**",
            statut="en_attente",
            assignes=["a", "b"],
            groupe="enfants",
            priorite="haute",
            echeance={"date": "2026-12-24", "heure": "08:05"},
            etiquettes=["noël"],
            attente={"motif": "Attendre la livraison", "relance_le": "2026-12-20"},
            recurrence_id="r1",
            occurrence=3,
            cree_par="a",
            fait_le=None,
        )
    )
    ticket.valider()
    donnees = ticket.as_dict()
    assert donnees["echeance"] == {"date": "2026-12-24", "heure": "08:05"}
    assert donnees["attente"] == {
        "motif": "Attendre la livraison",
        "relance_le": "2026-12-20",
        # P2-b : géré par l'intégration, faux tant que le travail n'a rien relancé.
        "relance_faite": False,
    }
    assert donnees["cree_le"] == "2026-11-28T09:30:00+00:00"
    assert Ticket.from_dict(donnees) == ticket


@pytest.mark.parametrize(
    ("changement", "champ"),
    [
        ({"titre": ""}, "titre"),
        ({"titre": None}, "titre"),
        ({"statut": "termine"}, "statut"),
        ({"priorite": "urgente"}, "priorite"),
        ({"assignes": ["a", "a"]}, "assignes"),
        ({"echeance": {"date": "24/12/2026"}}, "echeance.date"),
        ({"echeance": {"date": "2026-02-30"}}, "echeance.date"),
        ({"echeance": {"date": "2026-12-24", "heure": "8h"}}, "echeance.heure"),
        ({"echeance": {"date": "2026-12-24", "heure": "25:00"}}, "echeance.heure"),
        ({"echeance": {"heure": "08:00"}}, "echeance"),
        ({"etiquettes": ["ok", " "]}, "etiquettes"),
        ({"occurrence": 0, "recurrence_id": "r1"}, "occurrence"),
        ({"ordre": "premier"}, "ordre"),
        # float() lève OverflowError sur un entier aussi grand.
        ({"ordre": 10**400}, "ordre"),
        ({"occurrence": 2**53, "recurrence_id": "r1"}, "occurrence"),
    ],
)
def test_ticket_valeur_refusee(changement: dict[str, Any], champ: str) -> None:
    """CA14 : valeurs mal formées refusées, avec le champ fautif."""
    with pytest.raises(ErreurValidation) as err:
        Ticket.from_dict(_ticket(**changement))
    assert err.value.champ == champ


def test_ticket_regles_croisees() -> None:
    """CA14 : motif obligatoire en attente ; occurrence liée à une règle."""
    with pytest.raises(ErreurValidation):
        Ticket.from_dict(_ticket(statut="en_attente")).valider()
    with pytest.raises(ErreurValidation):
        Ticket.from_dict(_ticket(attente={"motif": "x"})).valider()
    with pytest.raises(ErreurValidation):
        Ticket.from_dict(_ticket(occurrence=1)).valider()
    Ticket.from_dict(
        _ticket(statut=Statut.EN_ATTENTE, attente={"motif": "x"})
    ).valider()


def test_echeance_types_natifs() -> None:
    """Une échéance accepte les types natifs et tronque les secondes."""
    echeance = Echeance.lire({"date": date(2026, 1, 2), "heure": time(7, 45, 12)})
    assert echeance == Echeance(date=date(2026, 1, 2), heure=time(7, 45))
    with pytest.raises(ErreurValidation):
        Echeance.lire({"date": datetime(2026, 1, 2, 7, 45)})


def test_regle_aller_retour_et_valeurs_par_defaut() -> None:
    """CA15 : valeurs par défaut et sérialisation d'une règle."""
    regle = RegleRecurrence.from_dict(_regle())
    regle.valider()
    assert regle.base == BaseRecurrence.DATES_FIXES
    assert regle.fin == FinRecurrence()
    assert regle.derniere_occurrence == 0
    assert regle.active is True
    assert RegleRecurrence.from_dict(regle.as_dict()) == regle


@pytest.mark.parametrize(
    "changement",
    [
        {"regle": "FREQ=YEARLY"},
        {"base": "apres_fin"},  # avec BYDAY=MO
        {"qui": {"mode": "tour_de_role", "membres": []}},
        {"fin": {"type": "le"}},
        {"fin": {"type": "apres"}},
    ],
)
def test_regle_regles_croisees(changement: dict[str, Any]) -> None:
    """CA15 : RRULE et base, rotation non vide, fin complète."""
    with pytest.raises(ErreurValidation):
        RegleRecurrence.from_dict(_regle(**changement)).valider()


@pytest.mark.parametrize(
    "changement",
    [
        {"fin": {"type": "apres", "nombre": 0}},
        {"fin": {"type": "apres", "nombre": 10**400}},
        {"derniere_occurrence": 2**53},
        {"fin": {"type": "le", "date": "demain"}},
        {"qui": {"mode": "chacun"}},
        {"base": "toujours"},
        {"modele": {"titre": "", "projet": "maison"}},
        {"modele": {"titre": "x", "projet": "maison", "heure": "7:00"}},
        {"debut": None},
    ],
)
def test_regle_valeur_refusee(changement: dict[str, Any]) -> None:
    """CA15 : valeurs mal formées refusées dès la lecture."""
    with pytest.raises(ErreurValidation):
        RegleRecurrence.from_dict(_regle(**changement))


def test_fin_sans_objet_remise_a_none() -> None:
    """CA15 : les champs de fin sans rapport avec le type sont ignorés."""
    fin = FinRecurrence.lire({"type": "jamais", "date": "2026-01-01", "nombre": 3})
    assert fin == FinRecurrence()
    fin = FinRecurrence.lire({"type": "le", "date": "2026-01-01", "nombre": 3})
    assert fin.nombre is None and fin.date == date(2026, 1, 1)


def test_reglages() -> None:
    """CA17 : valeurs par défaut, types et entiers >= 1."""
    assert Reglages.from_dict({}).as_dict() == {
        "boite_a_idees": True,
        "enfants_creent_directement": False,
        "limite_en_cours_active": True,  # Q3 : active par défaut
        "limite_en_cours": 3,
        "archiver_fait": True,
        "archiver_fait_apres_jours": 14,
        # P2-b : notifications aux parents, toutes activées par défaut.
        "notifier_assignation": True,
        "notifier_fait_enfant": True,
        "notifier_idee": True,
        "notifier_relance": True,
        # P3-b : étoiles actives, envie à 5 étoiles.
        "etoiles_actives": True,
        "prix_envie": 5,
        # P3-f : comme Home Assistant.
        "langue": "auto",
        # P3-g : notification « à vérifier », active.
        "notifier_verification": True,
        # P3-k : pas de limite d'envies par jour.
        "limite_envies_jour": "aucune",
    }
    for invalide in (
        {"limite_en_cours": 0},
        {"limite_en_cours": True},
        {"limite_en_cours": 10**400},
        {"archiver_fait_apres_jours": "14"},
        {"archiver_fait_apres_jours": 2**53},
        {"boite_a_idees": 1},
    ):
        with pytest.raises(ErreurValidation):
            Reglages.from_dict(invalide)


def test_ticket_pris_par() -> None:
    """Q2 : pris_par relu et écrit ; seul assigné d'un ticket de groupe."""
    ticket = Ticket.from_dict(_ticket(assignes=["a"], groupe="enfants", pris_par="a"))
    ticket.valider()
    assert ticket.as_dict()["pris_par"] == "a"
    assert Ticket.from_dict(ticket.as_dict()) == ticket
    assert Ticket.from_dict(_ticket()).pris_par is None
    for incoherent in (
        {"assignes": ["a"], "pris_par": "a"},  # sans groupe
        {"groupe": "enfants", "pris_par": "a"},  # pas assigné
        {"assignes": ["a", "b"], "groupe": "enfants", "pris_par": "a"},
        {"assignes": ["b"], "groupe": "enfants", "pris_par": "a"},
    ):
        with pytest.raises(ErreurValidation) as err:
            Ticket.from_dict(_ticket(**incoherent)).valider()
        assert err.value.champ == "pris_par"
    with pytest.raises(ErreurValidation):
        Ticket.from_dict(_ticket(pris_par=3))


# ---------------------------------------------------------------------------
# Lot P3-a : champs et règles croisées de la règle (CA2)
# ---------------------------------------------------------------------------


def test_regle_p3a_aller_retour() -> None:
    """CA2 : version, derniere_date, dernier_membre et terminee_le lus et écrits."""
    regle = RegleRecurrence.from_dict(_regle())
    assert (
        regle.version,
        regle.derniere_date,
        regle.dernier_membre,
        regle.terminee_le,
    ) == (1, None, None, None)
    remplie = RegleRecurrence.from_dict(
        _regle(
            version=4,
            derniere_date="2026-12-03",
            dernier_membre="enfant_2",
            terminee_le="2026-12-10T19:00:00+01:00",
        )
    )
    assert remplie.derniere_date == date(2026, 12, 3)
    assert remplie.terminee_le == datetime(2026, 12, 10, 18, 0, tzinfo=UTC)
    assert remplie.as_dict()["derniere_date"] == "2026-12-03"
    assert remplie.as_dict()["terminee_le"] == "2026-12-10T18:00:00+00:00"
    assert RegleRecurrence.from_dict(remplie.as_dict()) == remplie


@pytest.mark.parametrize(
    ("changement", "champ"),
    [
        ({"version": 0}, "version"),
        ({"derniere_date": "jeudi"}, "derniere_date"),
        ({"dernier_membre": 3}, "dernier_membre"),
        ({"terminee_le": "hier"}, "terminee_le"),
    ],
)
def test_regle_p3a_champs_invalides(changement: dict[str, Any], champ: str) -> None:
    """CA2 : chaque nouveau champ est contrôlé à la lecture."""
    with pytest.raises(ErreurValidation) as erreur:
        RegleRecurrence.from_dict(_regle(**changement))
    assert erreur.value.champ == champ


@pytest.mark.parametrize(
    ("changement", "champ"),
    [
        ({"qui": {"mode": "tour_de_role", "membres": []}}, "qui.membres"),
        ({"qui": {"mode": "ensemble", "membres": []}}, "qui.membres"),
        (
            {"qui": {"mode": "tour_de_role", "membres": [f"m{i}" for i in range(21)]}},
            "qui.membres",
        ),
        (
            {
                "qui": {"mode": "ensemble", "membres": ["enfant_1"]},
                "modele": {"titre": "x", "projet": "maison", "groupe": "enfants"},
            },
            "modele.groupe",
        ),
        ({"qui": {"mode": "premier"}}, "modele.groupe"),
        (
            {
                "qui": {"mode": "premier", "membres": ["enfant_1"]},
                "modele": {"titre": "x", "projet": "maison", "groupe": "enfants"},
            },
            "qui.membres",
        ),
        ({"fin": {"type": "le", "date": "2026-11-30"}}, "fin.date"),
        ({"fin": {"type": "apres", "nombre": 1000}}, "fin.nombre"),
    ],
)
def test_regle_p3a_regles_croisees(changement: dict[str, Any], champ: str) -> None:
    """CA2 : règles croisées de 3.2, chacune refusée avec son champ."""
    with pytest.raises(ErreurValidation) as erreur:
        RegleRecurrence.from_dict(_regle(**changement)).valider()
    assert erreur.value.champ == champ


def test_regle_p3a_cas_acceptes() -> None:
    """CA2 : 20 membres, fin le jour du début, 999 fois, premier avec un groupe."""
    for changement in (
        {"qui": {"mode": "tour_de_role", "membres": [f"m{i}" for i in range(20)]}},
        {"fin": {"type": "le", "date": "2026-12-01"}},
        {"fin": {"type": "apres", "nombre": 999}},
        {
            "qui": {"mode": "premier"},
            "modele": {"titre": "x", "projet": "maison", "groupe": "enfants"},
        },
    ):
        RegleRecurrence.from_dict(_regle(**changement)).valider()


# ---------------------------------------------------------------------------
# Lot P3-d : apparition, attendue_le, annonce_differee (CA2)
# ---------------------------------------------------------------------------


def test_champs_p3d_par_defaut_et_aller_retour() -> None:
    """CA2 : défauts (champs absents) et aller-retour des trois champs."""
    regle = RegleRecurrence.from_dict(_regle())
    assert (regle.apparition, regle.attendue_le) == (Apparition.LE_JOUR_MEME, None)
    assert (regle.as_dict()["apparition"], regle.as_dict()["attendue_le"]) == (
        "le_jour_meme",
        None,
    )
    attente = RegleRecurrence.from_dict(
        _regle(apparition="des_que_faite", attendue_le="2026-12-03")
    )
    assert (attente.apparition, attente.attendue_le) == (
        Apparition.DES_QUE_FAITE,
        date(2026, 12, 3),
    )
    assert RegleRecurrence.from_dict(attente.as_dict()) == attente
    ticket = Ticket.from_dict(_ticket())
    assert ticket.annonce_differee is False
    marque = Ticket.from_dict(_ticket(annonce_differee=True))
    assert marque.as_dict()["annonce_differee"] is True
    assert Ticket.from_dict(marque.as_dict()) == marque


@pytest.mark.parametrize(
    ("changement", "champ"),
    [
        ({"apparition": "demain"}, "apparition"),
        ({"apparition": None}, "apparition"),
        ({"attendue_le": "03/12/2026"}, "attendue_le"),
    ],
)
def test_champs_p3d_refuses(changement: dict[str, Any], champ: str) -> None:
    """CA2 : une valeur inconnue est refusée, avec son champ."""
    with pytest.raises(ErreurValidation) as erreur:
        RegleRecurrence.from_dict(_regle(**changement))
    assert erreur.value.champ == champ


def test_annonce_differee_non_booleenne() -> None:
    """CA2 : annonce_differee est un booléen."""
    with pytest.raises(ErreurValidation) as erreur:
        Ticket.from_dict(_ticket(annonce_differee="oui"))
    assert erreur.value.champ == "annonce_differee"


# ---------------------------------------------------------------------------
# Lot P3-i : heure d'apparition (CA2, CA15)
# ---------------------------------------------------------------------------


def test_heure_apparition_lecture_ecriture() -> None:
    """CA2 : absente, nulle ; lue et écrite au format HH:MM."""
    regle = RegleRecurrence.from_dict(_regle())
    assert regle.heure_apparition is None
    assert regle.as_dict()["heure_apparition"] is None
    regle = RegleRecurrence.from_dict(_regle(heure_apparition="17:30"))
    assert regle.heure_apparition == time(17, 30)
    assert regle.as_dict()["heure_apparition"] == "17:30"
    assert RegleRecurrence.from_dict(regle.as_dict()) == regle
    regle.valider()


@pytest.mark.parametrize("valeur", ["25:00", "7h30", "7:30", 1730, "17:30:00", ""])
def test_heure_apparition_format_refuse(valeur: Any) -> None:
    """CA2, CA15 : un format invalide est refusé, avec le champ."""
    with pytest.raises(ErreurValidation) as erreur:
        RegleRecurrence.from_dict(_regle(heure_apparition=valeur))
    assert erreur.value.champ == "heure_apparition"


def _avec_heures(echeance: str | None, apparition: str) -> RegleRecurrence:
    return RegleRecurrence.from_dict(
        _regle(
            modele={
                "titre": "Fermer les volets",
                "projet": "maison",
                "heure": echeance,
            },
            heure_apparition=apparition,
        )
    )


def test_heure_apparition_apres_echeance_refusee() -> None:
    """CA15 : une échéance à 17:00 avec une apparition à 17:30 est refusée."""
    with pytest.raises(ErreurValidation) as erreur:
        _avec_heures("17:00", "17:30").valider()
    assert erreur.value.champ == "heure_apparition"
    assert "17:00" in str(erreur.value)


@pytest.mark.parametrize("echeance", ["17:30", "18:00", None])
def test_heure_apparition_egalite_ou_sans_echeance(echeance: str | None) -> None:
    """CA15 : l'égalité est acceptée, comme une échéance plus tard ou absente."""
    _avec_heures(echeance, "17:30").valider()


def test_heure_apparition_refusee_avec_des_que_faite() -> None:
    """CA15 : l'heure ne va qu'avec « le jour prévu, pas avant »."""
    regle = RegleRecurrence.from_dict(
        _regle(apparition=Apparition.DES_QUE_FAITE, heure_apparition="17:30")
    )
    with pytest.raises(ErreurValidation) as erreur:
        regle.valider()
    assert erreur.value.champ == "heure_apparition"
    RegleRecurrence.from_dict(_regle(apparition=Apparition.DES_QUE_FAITE)).valider()
