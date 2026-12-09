"""Calculs purs des modèles de tâches (lot P3-e, ``modeles.py``) : CA9, CA12."""

from __future__ import annotations

from datetime import UTC, date, datetime, time
import logging
from typing import Any

import pytest

from custom_components.kanban_familial import modeles as calcul
from custom_components.kanban_familial.const import (
    PourModele,
    Role,
    Statut,
    TypeEcheanceModele,
)
from custom_components.kanban_familial.langues import TEXTES
from custom_components.kanban_familial.models import (
    Echeance,
    EcheanceModele,
    Membre,
    Ticket,
)

# Lot P3-f : les fonctions pures reçoivent les textes ; ici, le français.
FR = TEXTES["fr"]
INSTANT = datetime(2026, 12, 8, 10, tzinfo=UTC)
LUNDI = date(2026, 11, 30)


def _membre(ident: str, archive: bool = False) -> Membre:
    return Membre(
        id=ident,
        prenom=ident.replace("_", " ").title(),
        role=Role.ENFANT,
        couleur="#123456",
        archive=archive,
    )


def _ticket(ident: str, **champs: Any) -> Ticket:
    return Ticket(
        id=ident,
        titre="Ranger son linge",
        projet="maison",
        ordre=1.0,
        cree_le=INSTANT,
        maj_le=INSTANT,
        **{"modele_id": "m1", **champs},
    )


# ---------------------------------------------------------------------------
# CA9 : échéance relative
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("echeance", "attendu"),
    [
        (EcheanceModele(), None),
        (EcheanceModele(type=TypeEcheanceModele.AUJOURD_HUI), date(2026, 11, 30)),
        (EcheanceModele(type=TypeEcheanceModele.DEMAIN), date(2026, 12, 1)),
        (
            EcheanceModele(type=TypeEcheanceModele.DANS_N_JOURS, jours=3),
            date(2026, 12, 3),
        ),
        (
            EcheanceModele(type=TypeEcheanceModele.DANS_N_JOURS, jours=365),
            date(2027, 11, 30),
        ),
    ],
)
def test_echeance_de(echeance: EcheanceModele, attendu: date | None) -> None:
    """CA9 : les quatre types, avec l'heure du modèle."""
    resultat = calcul.echeance_de(echeance, time(19, 0), LUNDI)
    if attendu is None:
        assert resultat is None
    else:
        assert resultat == Echeance(date=attendu, heure=time(19, 0))


def test_echeance_sans_heure() -> None:
    """CA9 : sans heure, la date seule."""
    resultat = calcul.echeance_de(
        EcheanceModele(type=TypeEcheanceModele.DEMAIN), None, LUNDI
    )
    assert resultat == Echeance(date=date(2026, 12, 1), heure=None)


# ---------------------------------------------------------------------------
# Membres visés
# ---------------------------------------------------------------------------


def test_membres_vises(caplog: pytest.LogCaptureFixture) -> None:
    """Ordre gardé, doublons retirés, archivés ignorés, inconnus journalisés."""
    membres = {
        "enfant_1": _membre("enfant_1"),
        "enfant_2": _membre("enfant_2", archive=True),
        "enfant_3": _membre("enfant_3"),
    }
    with caplog.at_level(logging.WARNING):
        vises = calcul.membres_vises(
            ["enfant_3", "inconnu", "enfant_1", "enfant_2", "enfant_3"], membres
        )
    assert vises == ["enfant_3", "enfant_1"]
    assert "inconnu" in caplog.text


# ---------------------------------------------------------------------------
# CA12 : doublon (Q1)
# ---------------------------------------------------------------------------


def test_sautes_chacun() -> None:
    """CA12 : un ticket ouvert du même modèle saute son assigné."""
    tickets = [
        _ticket("t_ouvert", assignes=("enfant_1",)),
        _ticket("t_fait", assignes=("enfant_2",), statut=Statut.FAIT),
        _ticket("t_archive", assignes=("enfant_2",), archive_le=INSTANT),
        _ticket("t_autre", assignes=("enfant_2",), modele_id="m2"),
        _ticket("t_ordinaire", assignes=("enfant_2",), modele_id=None),
    ]
    sautes, en_cause, groupe = calcul.sautes(
        "m1", PourModele.CHACUN, ["enfant_1", "enfant_2"], None, tickets
    )
    assert (sautes, en_cause, groupe) == (["enfant_1"], ["t_ouvert"], False)


@pytest.mark.parametrize(
    "statut", [Statut.IDEE, Statut.A_FAIRE, Statut.EN_COURS, Statut.EN_ATTENTE]
)
def test_statuts_ouverts_bloquent(statut: Statut) -> None:
    """CA12 : Idées, À faire, En cours et En attente bloquent."""
    tickets = [_ticket("t", assignes=("enfant_1",), statut=statut)]
    sautes, _, _ = calcul.sautes("m1", PourModele.CHACUN, ["enfant_1"], None, tickets)
    assert sautes == ["enfant_1"]


def test_sautes_ensemble() -> None:
    """CA12 : ``ensemble`` retire les membres déjà servis ; un ticket compte une fois."""
    tickets = [_ticket("t", assignes=("enfant_1", "enfant_2"))]
    sautes, en_cause, _ = calcul.sautes(
        "m1", PourModele.ENSEMBLE, ["enfant_1", "enfant_2", "enfant_3"], None, tickets
    )
    assert sautes == ["enfant_1", "enfant_2"]
    assert en_cause == ["t"]


def test_sautes_groupe() -> None:
    """CA12 : le ticket de groupe ouvert, pris ou non, bloque ; un autre groupe non."""
    pris = _ticket(
        "t_pris", groupe="enfants", assignes=("enfant_1",), pris_par="enfant_1"
    )
    autre = _ticket("t_autre_groupe", groupe="parents")
    assert calcul.sautes("m1", PourModele.GROUPE, [], "enfants", [pris, autre]) == (
        [],
        ["t_pris"],
        True,
    )
    fait = _ticket("t_fait", groupe="enfants", statut=Statut.FAIT)
    assert calcul.sautes("m1", PourModele.GROUPE, [], "enfants", [fait]) == (
        [],
        [],
        False,
    )


# ---------------------------------------------------------------------------
# Messages en clair (3.4.5 et 3.5)
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("pour", "crees", "sautes", "attendu"),
    [
        (
            PourModele.CHACUN,
            ["Enfant 1", "Enfant 2"],
            [],
            "« Ranger son linge » créé pour Enfant 1 et Enfant 2.",
        ),
        (
            PourModele.CHACUN,
            ["Enfant 1"],
            ["Enfant 2"],
            "« Ranger son linge » créé pour Enfant 1. Enfant 2 a déjà le sien.",
        ),
        (
            PourModele.CHACUN,
            ["Enfant 1"],
            ["Enfant 2", "Enfant 3"],
            "« Ranger son linge » créé pour Enfant 1. Enfant 2 et Enfant 3 ont "
            "déjà le leur.",
        ),
        (
            PourModele.CHACUN,
            [],
            ["Enfant 1", "Enfant 2"],
            "Rien de créé : Enfant 1 et Enfant 2 ont déjà le leur.",
        ),
        (
            PourModele.CHACUN,
            [],
            ["Enfant 1"],
            "Rien de créé : Enfant 1 a déjà le sien.",
        ),
        (
            PourModele.CHACUN,
            ["Enfant 1", "Enfant 2", "Enfant 3"],
            [],
            "« Ranger son linge » créé pour Enfant 1, Enfant 2 et Enfant 3.",
        ),
        (
            PourModele.ENSEMBLE,
            ["Enfant 1", "Enfant 2"],
            [],
            "« Ranger son linge » créé pour Enfant 1 et Enfant 2, ensemble.",
        ),
        (
            PourModele.ENSEMBLE,
            ["Enfant 1"],
            [],
            "« Ranger son linge » créé pour Enfant 1.",
        ),
        (
            PourModele.ENSEMBLE,
            ["Enfant 2"],
            ["Enfant 1"],
            "« Ranger son linge » créé pour Enfant 2. Enfant 1 l'a déjà.",
        ),
        (
            PourModele.ENSEMBLE,
            [],
            ["Enfant 1", "Enfant 2"],
            "Rien de créé : Enfant 1 et Enfant 2 l'ont déjà.",
        ),
    ],
)
def test_message_application(
    pour: PourModele, crees: list[str], sautes: list[str], attendu: str
) -> None:
    """Chaque message de 3.4.5, au singulier et au pluriel."""
    assert (
        calcul.message_application(
            FR, nom="Ranger son linge", pour=pour, crees=crees, sautes_=sautes
        )
        == attendu
    )


def test_message_groupe() -> None:
    """Le groupe créé, puis sauté."""
    assert (
        calcul.message_application(
            FR,
            nom="Mettre la table",
            pour=PourModele.GROUPE,
            crees=[],
            sautes_=[],
            groupe="Enfants",
            groupe_cree=True,
        )
        == "« Mettre la table » créé pour le groupe Enfants."
    )
    assert (
        calcul.message_application(
            FR,
            nom="Mettre la table",
            pour=PourModele.GROUPE,
            crees=[],
            sautes_=[],
            groupe="Enfants",
        )
        == "Rien de créé : le groupe Enfants l'a déjà."
    )


@pytest.mark.parametrize(
    ("archives", "gardes", "attendu"),
    [
        (2, 0, "Annulé."),
        (1, 1, "Annulé, sauf 1 ticket déjà modifié."),
        (1, 2, "Annulé, sauf 2 tickets déjà modifiés."),
        (0, 2, "Rien à annuler : les tickets ont déjà été modifiés."),
    ],
)
def test_message_annulation(archives: int, gardes: int, attendu: str) -> None:
    """Chaque message de 3.5."""
    assert calcul.message_annulation(FR, archives, gardes) == attendu


def test_joindre() -> None:
    """Virgules, puis « et » avant le dernier (``enumerer`` depuis P3-f)."""
    assert FR.enumerer([]) == ""
    assert FR.enumerer(["A"]) == "A"
    assert FR.enumerer(["A", "B", "C"]) == "A, B et C"
