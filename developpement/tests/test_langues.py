"""Textes du serveur par langue (lot P3-f, ``langues/``) : CA18."""

from __future__ import annotations

from datetime import date
import inspect
import re
from typing import Any

import pytest

from custom_components.kanban_familial.const import PourModele
from custom_components.kanban_familial.langues import (
    TEXTES,
    Gain,
    langue_serveur,
    textes_pour,
)
from custom_components.kanban_familial.langues.contrat import TextesServeur

FR = TEXTES["fr"]
EN = TEXTES["en"]
JEUDI = date(2026, 12, 3)

# Lettres accentuées du français (un prénom passé en paramètre est exclu :
# les appels ci-dessous n'en passent pas).
ACCENTS = re.compile(r"[àâäçéèêëîïôöùûüÿœæÀÂÇÉÈÊËÎÏÔÖÙÛÜŸŒÆ]")


def _publics(objet: Any) -> set[str]:
    return {n for n in dir(objet) if not n.startswith("_")}


def _appels(textes: TextesServeur) -> list[str]:
    """Chaque méthode du contrat, avec des valeurs types (tous les cas)."""
    resultats = [
        textes.titre_test,
        textes.message_test,
        *(
            textes.titre(cle)
            for cle in (
                "assignation",
                "groupe",
                "tour",
                "fait_enfant",
                "idee",
                "envie",
                "relance",
                "verification",
            )
        ),
        textes.citer("Titre"),
        textes.enumerer(["A", "B", "C"]),
        textes.date_courte(JEUDI),
        textes.assignation("Titre", "Projet", None, True),
        textes.assignation("Titre", "Projet", "Parent A", False),
        textes.assignation("Titre", "Projet", None, False),
        textes.tour("Titre", "Projet", None),
        textes.tour("Titre", "Projet", JEUDI),
        textes.groupe("Titre", "Projet", "Groupe"),
        *(textes.fait(["A", "B"], "Titre", gain, ["A"]) for gain in Gain),
        textes.idee("Titre", "Enfant 1"),
        textes.idee("Titre", None),
        textes.envie("Titre", 1, "Enfant 1"),
        textes.envie("Titre", 5, None),
        textes.relance("Titre", "Motif"),
        textes.relance("Titre", None),
        textes.annulation(0, 1),
        textes.annulation(2, 0),
        textes.annulation(1, 1),
        textes.annulation(1, 2),
        # Lot P3-g : vérification (tous retenus, cas mixte avec ou sans
        # gagnant) et boutons de la notification.
        textes.verification(["A"], "Titre", ["A"], []),
        textes.verification(["A", "B"], "Titre", ["A"], ["B"]),
        textes.verification(["A", "B", "C"], "Titre", ["A", "B"], []),
        textes.bouton_valider,
        textes.bouton_pas_encore,
    ]
    for pour in PourModele:
        for crees, sautes in (([], ["A"]), (["A"], []), (["A", "B"], ["C", "D"])):
            for groupe_cree in (False, True):
                resultats.append(
                    textes.application(
                        nom="Nom",
                        pour=pour,
                        crees=crees,
                        sautes=sautes,
                        groupe="Groupe",
                        groupe_cree=groupe_cree,
                    )
                )
    return resultats


def test_langues_jumelles() -> None:
    """Les deux classes ont les mêmes méthodes et attributs, de mêmes signatures."""
    assert set(TEXTES) == {"fr", "en"}
    assert _publics(FR) == _publics(EN)
    for nom in _publics(FR):
        a, b = getattr(FR, nom), getattr(EN, nom)
        assert type(a) is type(b), nom
        if callable(a):
            assert inspect.signature(a) == inspect.signature(b), nom
    assert (FR.code, EN.code) == ("fr", "en")
    for cle, textes in TEXTES.items():
        assert textes.code == cle
        # Le contrat : chaque membre de ``TextesServeur`` existe.
        assert _publics(TextesServeur) - {"code", "titre_test", "message_test"} <= (
            _publics(textes)
        )


@pytest.mark.parametrize("code", ["fr", "en"])
def test_textes_non_vides(code: str) -> None:
    """Chaque méthode renvoie un texte non vide."""
    for texte in _appels(TEXTES[code]):
        assert isinstance(texte, str)
        assert texte.strip()


def test_anglais_sans_francais() -> None:
    """L'anglais n'a ni accent français, ni guillemets « », ni texte français."""
    francais = _appels(FR)
    for i, texte in enumerate(_appels(EN)):
        assert not ACCENTS.search(texte), texte
        assert "«" not in texte
        assert "»" not in texte
        # Seul le titre du test est le même dans les deux langues.
        if texte != "Kanban · Test":
            assert texte != francais[i], texte


@pytest.mark.parametrize(
    ("reglage", "systeme", "attendu"),
    [
        ("auto", "fr", "fr"),
        ("auto", "fr-CA", "fr"),
        ("auto", "fr_BE", "fr"),
        ("auto", "FR", "fr"),
        ("auto", "en", "en"),
        ("auto", "en-GB", "en"),
        ("auto", "de", "en"),
        ("auto", "zh-Hans", "en"),
        ("auto", None, "en"),
        ("auto", "", "en"),
        ("fr", "en", "fr"),
        ("en", "fr", "en"),
        # Code d'une version plus récente : traité comme « auto ».
        ("de", "fr", "fr"),
        ("de", "it", "en"),
    ],
)
def test_langue_serveur(reglage: str, systeme: str | None, attendu: str) -> None:
    """La règle du brief : le réglage forcé, sinon ``fr*`` → français, sinon anglais."""
    assert langue_serveur(reglage, systeme) == attendu


def test_textes_pour() -> None:
    """Un code sans textes donne l'anglais."""
    assert textes_pour("fr") is FR
    assert textes_pour("en") is EN
    assert textes_pour("de") is EN


def test_dates_courtes() -> None:
    """« jeu. 3 déc. » ; « Thu 3 Dec »."""
    assert FR.date_courte(JEUDI) == "jeu. 3 déc."
    assert EN.date_courte(JEUDI) == "Thu 3 Dec"
    assert FR.date_courte(date(2026, 2, 1)) == "dim. 1 févr."
    assert EN.date_courte(date(2026, 2, 1)) == "Sun 1 Feb"


def test_enumerer_et_citer() -> None:
    """« A, B et C » ; « A, B and C » ; guillemets de chaque langue."""
    for textes, et in ((FR, "et"), (EN, "and")):
        assert textes.enumerer([]) == ""
        assert textes.enumerer(["A"]) == "A"
        assert textes.enumerer(["A", "B"]) == f"A {et} B"
        assert textes.enumerer(["A", "B", "C"]) == f"A, B {et} C"
    assert FR.citer("x") == "« x »"
    assert EN.citer("x") == "“x”"


def test_titres_anglais() -> None:
    """CA18 : les titres anglais des notifications (analyse, 11.3)."""
    assert {
        cle: EN.titre(cle)
        for cle in (
            "assignation",
            "groupe",
            "tour",
            "fait_enfant",
            "idee",
            "envie",
            "relance",
        )
    } == {
        "assignation": "Kanban · New task",
        "groupe": "Kanban · Task up for grabs",
        "tour": "Kanban · Your turn",
        "fait_enfant": "Kanban · Task done",
        "idee": "Kanban · Idea to approve",
        "envie": "Kanban · Wish to approve",
        "relance": "Kanban · Follow-up",
    }
    assert EN.message_test == "Kanban notifications reach this phone."


def test_verification_dans_les_deux_langues() -> None:
    """CA26 (P3-g) : titre, phrase et boutons de la notification « à vérifier »."""
    assert FR.titre("verification") == "Kanban · À vérifier"
    assert EN.titre("verification") == "Kanban · To check"
    assert (FR.bouton_valider, FR.bouton_pas_encore) == ("Valider", "Pas encore")
    assert (EN.bouton_valider, EN.bouton_pas_encore) == ("Approve", "Not yet")
    assert FR.verification(["Enfant 1"], "Titre", ["Enfant 1"], []) == (
        "Enfant 1 a fini « Titre » : à vérifier."
    )
    assert EN.verification(["Enfant 1"], "Title", ["Enfant 1"], []) == (
        "Enfant 1 finished “Title”: to check."
    )
    noms, retenus = ["Enfant 1", "Enfant 2"], ["Enfant 1"]
    assert FR.verification(noms, "Titre", retenus, ["Enfant 2"]) == (
        "Enfant 1 et Enfant 2 ont fini « Titre » : à vérifier pour Enfant 1 "
        "(+1 étoile pour Enfant 2)."
    )
    assert EN.verification(noms, "Title", retenus, []) == (
        "Enfant 1 and Enfant 2 finished “Title”: to check for Enfant 1."
    )
