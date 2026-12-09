"""Traductions FR et EN des entités et des erreurs (lot P2-a, CA18) et des
actions (lot P2-b, CA1)."""

from __future__ import annotations

import json
from pathlib import Path
import re
import string
from typing import Any

from homeassistant.helpers import selector
import pytest
import yaml

from custom_components.kanban_familial.const import (
    CLE_CAPTEUR_A_VERIFIER,
    CLE_CAPTEUR_ETOILES,
    CLES_CAPTEURS,
    SERVICES,
)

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
    # P3-b : étoiles de la semaine d'un enfant (membre_id seulement).
    etoiles = entites["sensor"][CLE_CAPTEUR_ETOILES]
    assert _parametres(etoiles["name"]) == {"prenom"}
    # P3-g : plus les étoiles en attente de vérification.
    assert set(etoiles["state_attributes"]) == {"membre_id", "en_attente"}
    # P3-g : le capteur global « à vérifier » (sans prénom).
    a_verifier = entites["sensor"][CLE_CAPTEUR_A_VERIFIER]
    assert a_verifier["name"]
    assert _parametres(a_verifier["name"]) == set()
    assert set(a_verifier["state_attributes"]) == {"titres"}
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
    assert set(icones["sensor"]) == {
        *CLES_CAPTEURS,
        CLE_CAPTEUR_ETOILES,
        # P3-g.
        CLE_CAPTEUR_A_VERIFIER,
    }
    assert icones["calendar"]["echeances"]["default"].startswith("mdi:")
    for icone in icones["sensor"].values():
        assert icone["default"].startswith("mdi:")


# ---------------------------------------------------------------------------
# P2-b : actions (services.yaml, services.*, selector.*, icônes) : CA1
# ---------------------------------------------------------------------------

# Clés de traduction acceptées par hassfest (translation_key_validator).
_RE_CLE = re.compile(r"^(?!.+[_-]{2})(?![_-])[a-z0-9-_]+(?<![_-])$")


def _services_yaml() -> dict[str, Any]:
    return yaml.safe_load((DOSSIER / "services.yaml").read_text("utf-8"))


def test_services_yaml_valide() -> None:
    """CA1 : quatre actions, chaque champ a un sélecteur valide pour HA."""
    services = _services_yaml()
    assert tuple(services) == SERVICES
    for service, description in services.items():
        assert set(description) == {"fields"}, service
        for champ, schema in description["fields"].items():
            assert _RE_CLE.match(champ), champ
            assert set(schema) <= {"required", "example", "default", "selector"}
            selector.validate_selector(schema["selector"])


@pytest.mark.parametrize("langue", LANGUES)
def test_actions_traduites(langue: str) -> None:
    """CA1 : nom et description de chaque action et de chaque champ."""
    services = _services_yaml()
    traductions = _lire(langue)["services"]
    assert set(traductions) == set(services)
    for service, description in services.items():
        texte = traductions[service]
        assert texte["name"] and texte["description"]
        assert set(texte["fields"]) == set(description["fields"])
        for champ in texte["fields"].values():
            assert set(champ) == {"name", "description"}
            assert champ["name"] and champ["description"]


@pytest.mark.parametrize("langue", LANGUES)
def test_options_des_selecteurs(langue: str) -> None:
    """CA1 : chaque translation_key de services.yaml a ses options traduites."""
    selecteurs = _lire(langue)["selector"]
    cles = set()
    for description in _services_yaml().values():
        for schema in description["fields"].values():
            choix = schema["selector"].get("select")
            if choix is None or "translation_key" not in choix:
                continue
            cle = choix["translation_key"]
            cles.add(cle)
            assert set(choix["options"]) <= set(selecteurs[cle]["options"]), cle
    assert (
        cles
        == set(selecteurs)
        == {
            "projet",
            "groupe",
            "statut",
            "statut_creation",
            "priorite",
            "nature",
            # P3-e : échéance d'un modèle de tâche.
            "echeance_modele",
            # P3-g : décision d'une vérification.
            "decision_verification",
        }
    )


@pytest.mark.parametrize("langue", LANGUES)
def test_textes_acceptes_par_hassfest(langue: str) -> None:
    """CA1 : ni espace autour, ni HTML, ni paramètre entre apostrophes."""
    for chemin, texte in _feuilles(_lire(langue)).items():
        if chemin.startswith(("services.", "selector.")):
            assert texte == texte.strip(), chemin
            assert "<" not in texte and ">" not in texte, chemin
            assert "{" not in texte, chemin
            for cle in chemin.split("."):
                assert _RE_CLE.match(cle), chemin


def test_icones_des_actions() -> None:
    """CA1 : une icône mdi par action (icons.json)."""
    icones = json.loads((DOSSIER / "icons.json").read_text("utf-8"))["services"]
    assert set(icones) == set(SERVICES)
    for icone in icones.values():
        assert set(icone) == {"service"}
        assert icone["service"].startswith("mdi:")
