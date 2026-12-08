"""Modèle de données des modèles de tâches (lot P3-e, CA2)."""

from __future__ import annotations

from datetime import UTC, datetime, time
from typing import Any

import pytest

from custom_components.kanban_familial.const import (
    Nature,
    PourModele,
    TypeEcheanceModele,
)
from custom_components.kanban_familial.exceptions import ErreurValidation
from custom_components.kanban_familial.models import (
    EcheanceModele,
    ModeleTache,
    ModeleTicket,
    Ticket,
)

INSTANT = "2026-12-08T10:00:00+00:00"


def brut(**surcharge: Any) -> dict[str, Any]:
    """Un modèle « Ranger son linge » (chacun, Enfant 1 et Enfant 2)."""
    return {
        "id": "m1",
        "nom": "Ranger son linge",
        "contenu": {"titre": "Ranger son linge", "projet": "maison"},
        "pour": "chacun",
        "membres": ["enfant_1", "enfant_2"],
        "echeance": {"type": "aujourd_hui"},
        "cree_le": INSTANT,
        "maj_le": INSTANT,
        **surcharge,
    }


def test_lecture_et_ecriture() -> None:
    """CA2 : lecture avec les défauts, puis forme JSON stable."""
    modele = ModeleTache.from_dict(brut())
    assert modele.pour is PourModele.CHACUN
    assert modele.membres == ("enfant_1", "enfant_2")
    assert modele.echeance == EcheanceModele(type=TypeEcheanceModele.AUJOURD_HUI)
    assert (modele.ordre, modele.archive, modele.version) == (0.0, False, 1)
    assert modele.cree_par is None
    assert modele.cree_le == datetime(2026, 12, 8, 10, tzinfo=UTC)
    assert isinstance(modele.contenu, ModeleTicket)
    assert modele.contenu.nature is None
    forme = modele.as_dict()
    assert forme == {
        "id": "m1",
        "nom": "Ranger son linge",
        "contenu": {
            "titre": "Ranger son linge",
            "projet": "maison",
            "description": "",
            "priorite": "normale",
            "etiquettes": [],
            "groupe": None,
            "heure": None,
            "picto": None,
            "nature": None,
        },
        "pour": "chacun",
        "membres": ["enfant_1", "enfant_2"],
        "echeance": {"type": "aujourd_hui", "jours": None},
        "ordre": 0.0,
        "archive": False,
        "version": 1,
        "cree_par": None,
        "cree_le": INSTANT,
        "maj_le": INSTANT,
    }
    assert ModeleTache.from_dict(forme) == modele
    modele.valider()


def test_defauts_de_l_echeance() -> None:
    """CA2 : échéance absente : aucune ; jours remis à nul hors « dans N jours »."""
    sans = ModeleTache.from_dict({**brut(), "echeance": None})
    assert sans.echeance == EcheanceModele()
    assert EcheanceModele.lire(None).type is TypeEcheanceModele.AUCUNE
    lu = EcheanceModele.lire({"type": "demain", "jours": 4})
    assert lu.jours is None
    dans = EcheanceModele.lire({"type": "dans_n_jours", "jours": 3})
    assert dans.as_dict() == {"type": "dans_n_jours", "jours": 3}
    assert EcheanceModele.lire(dans) is dans
    assert EcheanceModele.lire({}).type is TypeEcheanceModele.AUCUNE


@pytest.mark.parametrize(
    ("valeur", "champ"),
    [
        ({"type": "plus_tard"}, "echeance.type"),
        ({"type": "dans_n_jours", "jours": 0}, "echeance.jours"),
        ({"type": "dans_n_jours", "jours": "3"}, "echeance.jours"),
        ("demain", "echeance"),
    ],
)
def test_echeance_illisible(valeur: Any, champ: str) -> None:
    """CA2 : type inconnu, nombre de jours mal formé."""
    with pytest.raises(ErreurValidation) as erreur:
        EcheanceModele.lire(valeur)
    assert erreur.value.champ == champ


@pytest.mark.parametrize(
    ("surcharge", "champ"),
    [
        ({"pour": "personne"}, "pour"),
        ({"nom": ""}, "nom"),
        ({"contenu": None}, "contenu"),
        ({"contenu": {"projet": "maison"}}, "contenu.titre"),
        ({"membres": ["enfant_1", "enfant_1"]}, "membres"),
        ({"archive": "oui"}, "archive"),
        ({"version": 0}, "version"),
    ],
)
def test_lecture_refusee(surcharge: dict[str, Any], champ: str) -> None:
    """CA2 : chaque champ mal formé est refusé avec son nom."""
    with pytest.raises(ErreurValidation) as erreur:
        ModeleTache.from_dict(brut(**surcharge))
    assert erreur.value.champ == champ


@pytest.mark.parametrize(
    ("surcharge", "champ"),
    [
        # chacun et ensemble : au moins un membre, au plus 20, pas de groupe.
        ({"membres": []}, "membres"),
        ({"pour": "ensemble", "membres": []}, "membres"),
        ({"membres": [f"m{i}" for i in range(21)]}, "membres"),
        (
            {"contenu": {"titre": "Linge", "projet": "maison", "groupe": "enfants"}},
            "contenu.groupe",
        ),
        # groupe : un groupe, aucun membre.
        ({"pour": "groupe", "membres": []}, "contenu.groupe"),
        (
            {
                "pour": "groupe",
                "contenu": {"titre": "Linge", "projet": "maison", "groupe": "enfants"},
            },
            "membres",
        ),
        # « dans N jours » : 1 à 365.
        ({"echeance": {"type": "dans_n_jours"}}, "echeance.jours"),
        ({"echeance": {"type": "dans_n_jours", "jours": 366}}, "echeance.jours"),
        # Une heure demande une échéance.
        (
            {
                "echeance": {"type": "aucune"},
                "contenu": {"titre": "Linge", "projet": "maison", "heure": "19:00"},
            },
            "contenu.heure",
        ),
        ({"nom": "x" * 61}, "nom"),
    ],
)
def test_regles_croisees(surcharge: dict[str, Any], champ: str) -> None:
    """CA2 : chaque règle croisée de 3.1 est refusée avec son champ."""
    modele = ModeleTache.from_dict(brut(**surcharge))
    with pytest.raises(ErreurValidation) as erreur:
        modele.valider()
    assert erreur.value.champ == champ


def test_modeles_valides() -> None:
    """CA2 : groupe, ensemble, dans N jours avec une heure."""
    ModeleTache.from_dict(
        brut(
            pour="groupe",
            membres=[],
            contenu={"titre": "Table", "projet": "maison", "groupe": "enfants"},
        )
    ).valider()
    modele = ModeleTache.from_dict(
        brut(
            pour="ensemble",
            echeance={"type": "dans_n_jours", "jours": 365},
            contenu={
                "titre": "Courses",
                "projet": "maison",
                "heure": "19:00",
                "nature": "coup_de_main",
            },
        )
    )
    modele.valider()
    assert modele.contenu.heure == time(19, 0)
    assert modele.contenu.nature is Nature.COUP_DE_MAIN


def test_membres_figes() -> None:
    """Les membres sont un tuple : pas de modification en place."""
    modele = ModeleTache.from_dict(brut())
    assert isinstance(modele.membres, tuple)


def test_ticket_modele_id() -> None:
    """CA2 : ``modele_id`` d'un ticket se lit (nul par défaut) et s'écrit."""
    base = {
        "id": "t1",
        "titre": "Ranger son linge",
        "projet": "maison",
        "ordre": 1.0,
        "cree_le": INSTANT,
        "maj_le": INSTANT,
    }
    ordinaire = Ticket.from_dict(base)
    assert ordinaire.modele_id is None
    assert ordinaire.as_dict()["modele_id"] is None
    ne = Ticket.from_dict({**base, "modele_id": "m1"})
    assert ne.modele_id == "m1"
    assert Ticket.from_dict(ne.as_dict()) == ne
    assert Ticket.from_dict({**base, "modele_id": ""}).modele_id is None
    with pytest.raises(ErreurValidation) as erreur:
        Ticket.from_dict({**base, "modele_id": 3})
    assert erreur.value.champ == "modele_id"
