"""Traductions FR et EN des entités et des erreurs (lot P2-a) : CA18."""

from __future__ import annotations

import json
from pathlib import Path
import string
from typing import Any

import pytest

from custom_components.kanban_familial.const import CLES_CAPTEURS

DOSSIER = Path(__file__).parent.parent / "custom_components" / "kanban_familial"
LANGUES = ("fr", "en")


def _lire(langue: str) -> dict[str, Any]:
    return json.loads((DOSSIER / "translations" / f"{langue}.json").read_text("utf-8"))


def _parametres(texte: str) -> set[str]:
    return {nom for _, nom, _, _ in string.Formatter().parse(texte) if nom}


def _feuilles(arbre: Any, chemin: str = "") -> dict[str, str]:
    if isinstance(arbre, dict):
        resultat: dict[str, str] = {}
        for cle, valeur in arbre.items():
            resultat.update(_feuilles(valeur, f"{chemin}.{cle}" if chemin else cle))
        return resultat
    return {chemin: arbre}


@pytest.mark.parametrize("langue", LANGUES)
def test_entites_traduites(langue: str) -> None:
    """CA18 : noms des capteurs et du calendrier, noms des attributs."""
    entites = _lire(langue)["entity"]
    assert entites["calendar"]["echeances"]["name"]
    for cle in CLES_CAPTEURS:
        capteur = entites["sensor"][cle]
        assert _parametres(capteur["name"]) == {"prenom"}
        attributs = capteur["state_attributes"]
        assert {"titres", "membre_id"} <= set(attributs)
    assert "a_prendre" in entites["sensor"]["a_faire"]["state_attributes"]
    assert "limite" in entites["sensor"]["en_cours"]["state_attributes"]
    assert "projet_id" in entites["todo"]["liste"]["state_attributes"]


@pytest.mark.parametrize("langue", LANGUES)
def test_erreurs_traduites(langue: str) -> None:
    """CA18 : messages d'erreur des entités (exceptions.*)."""
    exceptions = _lire(langue)["exceptions"]
    assert set(exceptions) == {
        "non_autorise",
        "invalide",
        "element_introuvable",
        "conflit",
        "non_charge",
    }
    for cle in ("non_autorise", "invalide", "element_introuvable", "conflit"):
        assert _parametres(exceptions[cle]["message"]) == {"message"}


def test_memes_cles_et_parametres() -> None:
    """CA18 : FR et EN ont les mêmes clés et les mêmes paramètres."""
    fr, en = _feuilles(_lire("fr")), _feuilles(_lire("en"))
    assert set(fr) == set(en)
    for cle, texte in fr.items():
        assert _parametres(texte) == _parametres(en[cle]), cle


def test_icones() -> None:
    """Icônes des capteurs et du calendrier (icons.json)."""
    icones = json.loads((DOSSIER / "icons.json").read_text("utf-8"))["entity"]
    assert set(icones["sensor"]) == set(CLES_CAPTEURS)
    assert icones["calendar"]["echeances"]["default"].startswith("mdi:")
    for icone in icones["sensor"].values():
        assert icone["default"].startswith("mdi:")
