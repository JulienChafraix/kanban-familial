"""Modèles du lot P3-g : ``Verification``, ``Ticket.verification``, réglages.

CA2 (``Ticket.valider`` refuse une vérification incohérente), CA3 (lecture
tolérante), CA1 (réglage refusé à vrai sur un parent).
"""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

import pytest

from custom_components.kanban_familial.const import (
    MOT_MAX,
    EtatVerification,
    Role,
)
from custom_components.kanban_familial.exceptions import ErreurValidation
from custom_components.kanban_familial.models import (
    Membre,
    Reglages,
    Ticket,
    Verification,
    nettoyer_mot,
)

LE = datetime(2026, 12, 9, 18, 0, tzinfo=UTC)

ATTENTE = {
    "etat": "a_verifier",
    "id": "abc123",
    "enfants": ["enfant_1", "enfant_2"],
    "depuis": "2026-12-09T18:00:00+00:00",
}
REFUS = {
    "etat": "refusee",
    "par": "parent_a",
    "le": "2026-12-09T18:00:00+00:00",
    "mot": "Il manque les verres",
}


def _ticket(**champs: Any) -> Ticket:
    base: dict[str, Any] = {
        "id": "t1",
        "titre": "Vider le lave-vaisselle",
        "projet": "maison",
        "statut": "fait",
        "ordre": 1.0,
        "assignes": ["enfant_1", "enfant_2"],
        "cree_le": "2026-12-09T10:00:00+00:00",
        "maj_le": "2026-12-09T18:00:00+00:00",
        "fait_le": "2026-12-09T18:00:00+00:00",
    }
    return Ticket.from_dict({**base, **champs})


# ---------------------------------------------------------------------------
# Verification
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("forme", [ATTENTE, REFUS])
def test_aller_retour(forme: dict[str, Any]) -> None:
    """La forme JSON se relit à l'identique."""
    verification = Verification.lire(forme)
    assert verification is not None
    assert verification.as_dict() == forme
    assert Verification.lire(verification) is verification


def test_attente_et_refus() -> None:
    """``a_verifier`` ne vaut que pour l'attente ; les enfants sont un tuple."""
    attente = Verification.lire(ATTENTE)
    refus = Verification.lire(REFUS)
    assert attente is not None and refus is not None
    assert attente.a_verifier and not refus.a_verifier
    assert attente.enfants == ("enfant_1", "enfant_2")
    assert attente.depuis == LE
    assert refus.etat is EtatVerification.REFUSEE
    assert refus.le == LE


def test_lecture_nulle_et_cles_en_trop() -> None:
    """None se lit None ; une clé inconnue est ignorée ; doublons retirés."""
    assert Verification.lire(None) is None
    lue = Verification.lire({**ATTENTE, "futur": 1, "enfants": ["e", "e"]})
    assert lue is not None and lue.enfants == ("e",)


def test_refus_sans_mot_ni_auteur() -> None:
    """Un refus d'automatisation n'a pas d'auteur ; un mot vide se lit None."""
    lue = Verification.lire({**REFUS, "par": None, "mot": ""})
    assert lue is not None
    assert lue.par is None and lue.mot is None
    assert lue.as_dict()["mot"] is None


@pytest.mark.parametrize(
    "forme",
    [
        {"etat": "inconnu"},
        {**ATTENTE, "id": None},
        {**ATTENTE, "depuis": None},
        {**ATTENTE, "enfants": "enfant_1"},
        {**REFUS, "le": "hier"},
        {**REFUS, "mot": 3},
        "a_verifier",
    ],
)
def test_lecture_stricte(forme: Any) -> None:
    """Un état inconnu ou une attente incomplète est refusé."""
    with pytest.raises(ErreurValidation):
        Verification.lire(forme)


# ---------------------------------------------------------------------------
# nettoyer_mot
# ---------------------------------------------------------------------------


def test_nettoyer_mot() -> None:
    """Espaces retirés ; vide : None ; 200 caractères au plus."""
    assert nettoyer_mot(None) is None
    assert nettoyer_mot("   ") is None
    assert nettoyer_mot("  Il manque les verres ") == "Il manque les verres"
    assert nettoyer_mot("x" * MOT_MAX) == "x" * MOT_MAX
    with pytest.raises(ErreurValidation) as err:
        nettoyer_mot("x" * (MOT_MAX + 1))
    assert err.value.champ == "mot"
    with pytest.raises(ErreurValidation):
        nettoyer_mot(12)


# ---------------------------------------------------------------------------
# Ticket.verification (CA2)
# ---------------------------------------------------------------------------


def test_ticket_porte_la_verification() -> None:
    """Le champ se lit, s'écrit, et vaut None par défaut."""
    assert _ticket().verification is None
    assert _ticket().as_dict()["verification"] is None
    ticket = _ticket(verification=ATTENTE)
    ticket.valider()
    assert ticket.verification is not None and ticket.verification.a_verifier
    assert ticket.as_dict()["verification"] == ATTENTE
    assert Ticket.from_dict(ticket.as_dict()) == ticket


def test_refus_hors_de_fait() -> None:
    """Un refus vit hors de Fait, avec ou sans mot."""
    ticket = _ticket(statut="a_faire", fait_le=None, verification=REFUS)
    ticket.valider()
    _ticket(
        statut="en_cours", fait_le=None, verification={**REFUS, "mot": None}
    ).valider()


@pytest.mark.parametrize(
    ("champs", "texte"),
    [
        ({"statut": "a_faire", "fait_le": None, "verification": ATTENTE}, "fait"),
        (
            {"archive_le": "2026-12-09T19:00:00+00:00", "verification": ATTENTE},
            "archivé",
        ),
        ({"verification": {**ATTENTE, "enfants": []}}, "aucun enfant"),
        ({"verification": REFUS}, "refusé"),
        (
            {
                "statut": "a_faire",
                "fait_le": None,
                "verification": {**REFUS, "mot": "x" * (MOT_MAX + 1)},
            },
            "200",
        ),
    ],
)
def test_verification_incoherente(champs: dict[str, Any], texte: str) -> None:
    """CA2 : attente hors de Fait ou archivée, liste vide, refus dans Fait,
    mot trop long : ``Ticket.valider`` refuse."""
    ticket = _ticket(**champs)
    with pytest.raises(ErreurValidation) as err:
        ticket.valider()
    assert texte in str(err.value)
    assert err.value.champ.startswith("verification")


def test_mot_trop_long_reste_lisible() -> None:
    """Un fichier modifié à la main se relit ; seule la validation refuse."""
    lue = Verification.lire({**REFUS, "mot": "x" * (MOT_MAX + 1)})
    assert lue is not None and len(lue.mot or "") == MOT_MAX + 1


# ---------------------------------------------------------------------------
# Membre et réglages
# ---------------------------------------------------------------------------


def _membre(**champs: Any) -> Membre:
    return Membre.from_dict(
        {
            "id": "enfant_1",
            "prenom": "Enfant 1",
            "role": "enfant",
            "couleur": "#0891b2",
            **champs,
        }
    )


def test_membre_soumis() -> None:
    """Le réglage par enfant : faux par défaut, relu, écrit."""
    assert _membre().coups_de_main_a_verifier is False
    membre = _membre(coups_de_main_a_verifier=True)
    membre.valider()
    assert membre.as_dict()["coups_de_main_a_verifier"] is True
    assert Membre.from_dict(membre.as_dict()) == membre


def test_membre_soumis_refuse_pour_un_parent() -> None:
    """CA1 : seul un enfant peut avoir ses coups de main vérifiés."""
    membre = _membre(role=Role.PARENT.value, coups_de_main_a_verifier=True)
    with pytest.raises(ErreurValidation) as err:
        membre.valider()
    assert err.value.champ == "coups_de_main_a_verifier"
    _membre(role=Role.PARENT.value).valider()


def test_membre_soumis_type() -> None:
    """Le réglage est un booléen."""
    with pytest.raises(ErreurValidation):
        _membre(coups_de_main_a_verifier="oui")


def test_reglage_notifier_verification() -> None:
    """Vrai par défaut ; relu et écrit."""
    assert Reglages().notifier_verification is True
    assert Reglages.from_dict({}).notifier_verification is True
    reglages = Reglages.from_dict({"notifier_verification": False})
    assert reglages.notifier_verification is False
    assert reglages.as_dict()["notifier_verification"] is False
