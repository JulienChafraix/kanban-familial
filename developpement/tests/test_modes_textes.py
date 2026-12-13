"""Textes des modes opératoires (lot P4-c, analyse 9.1 : CA5 à CA7, CA14, CA18).

Une seule source par langue, ``outils/video/modes/fr.toml`` et ``en.toml`` :
mêmes clés, un texte par étape de ``modes.toml``, longueurs bornées, le
bouton cité entre guillemets et présent dans le dictionnaire de l'interface,
le ton de chaque public, le glossaire anglais, ni émoji ni prénom.
"""

from __future__ import annotations

from collections.abc import Iterator
from pathlib import Path
import re
import sys
from typing import Any
import unicodedata

import pytest

DEVELOPPEMENT = Path(__file__).parent.parent
VIDEO = DEVELOPPEMENT / "outils" / "video"
E2E_VIDEOS = DEVELOPPEMENT / "e2e" / "videos"
FRONTEND = DEVELOPPEMENT / "frontend" / "src"
LANGUES_PY = DEVELOPPEMENT / "custom_components" / "kanban_familial" / "langues"
sys.path[:0] = [str(VIDEO), str(VIDEO.parent)]

import etapes  # noqa: E402
import habillage  # noqa: E402

LANGUES = ("fr", "en")
_PRENOMS_A_L_ENVERS = ("erialC", "craM", "aéL", "moT", "sènI")
PONCTUATION = set(".,;:!?'’‘“”«»…–-·()/+&›")
ESPACES = {" ", " ", " "}


@pytest.fixture(scope="module")
def modes() -> dict[str, Any]:
    return etapes.lire_modes()


@pytest.fixture(scope="module")
def textes() -> dict[str, dict[str, Any]]:
    return {langue: etapes.lire_textes_modes(langue) for langue in LANGUES}


def _cles(valeur: Any, prefixe: str = "") -> set[str]:
    if isinstance(valeur, dict):
        resultat: set[str] = set()
        for cle, sous in valeur.items():
            resultat |= _cles(sous, f"{prefixe}{cle}.")
        return resultat
    return {prefixe.rstrip(".")}


def _etapes(modes: dict[str, Any]) -> Iterator[tuple[str, dict[str, Any], int]]:
    for mode in etapes.ids(modes):
        for rang, etape in enumerate(modes["modes"][mode]["etapes"], start=1):
            yield mode, etape, rang


def _affiches(modes: dict[str, Any], t: dict[str, Any]) -> Iterator[tuple[str, str]]:
    """Les textes vus à l'écran : titres, résumés, sous-titres (et replis)."""
    for mode in etapes.ids(modes):
        yield f"{mode}.titre", str(t["modes"][mode]["titre"])
        yield f"{mode}.resume", str(t["modes"][mode]["resume"])
    for mode, etape, _ in _etapes(modes):
        champs = t["modes"][mode]["etapes"][etape["id"]]
        yield f"{mode}.{etape['id']}", str(champs["sous_titre"])
        if "sous_titre_repli" in champs:
            yield f"{mode}.{etape['id']}.repli", str(champs["sous_titre_repli"])


def test_memes_cles(textes: dict[str, dict[str, Any]]) -> None:
    """CA7 : fr.toml et en.toml ont exactement les mêmes clés."""
    assert _cles(textes["fr"]) == _cles(textes["en"])


def test_chaque_etape_a_son_texte(
    modes: dict[str, Any], textes: dict[str, Any]
) -> None:
    """CA7, CA14 : un texte par mode et par étape ; aucun texte orphelin."""
    for langue, t in textes.items():
        assert set(t["modes"]) == set(etapes.ids(modes)), langue
        for mode in etapes.ids(modes):
            assert t["modes"][mode].get("titre") and t["modes"][mode].get("resume")
            attendues = {e["id"] for e in modes["modes"][mode]["etapes"]}
            assert set(t["modes"][mode]["etapes"]) == attendues, (langue, mode)
        for mode, etape, _ in _etapes(modes):
            champs = t["modes"][mode]["etapes"][etape["id"]]
            assert champs.get("sous_titre"), (langue, mode, etape["id"])
            assert ("sous_titre_repli" in champs) == bool(etape.get("repli")), (
                langue,
                mode,
                etape["id"],
            )


def test_longueurs(modes: dict[str, Any], textes: dict[str, Any]) -> None:
    """CA5 : « Étape N · » et le sous-titre en 2 lignes de 56 ; titre ≤ 40 ; résumé ≤ 120."""
    for langue, t in textes.items():
        for mode in etapes.ids(modes):
            assert len(t["modes"][mode]["titre"]) <= 40, (langue, mode)
            assert len(t["modes"][mode]["resume"]) <= 120, (langue, mode)
        for mode, etape, rang in _etapes(modes):
            champs = t["modes"][mode]["etapes"][etape["id"]]
            for cle in ("sous_titre", "sous_titre_repli"):
                if cle in champs:
                    complet = etapes.avec_numero(t, rang, champs[cle])
                    assert len(habillage.envelopper(complet)) <= 2, (
                        langue,
                        mode,
                        complet,
                    )


def test_bouton_cite(modes: dict[str, Any], textes: dict[str, Any]) -> None:
    """CA6 : le bouton est cité entre « » (français) ou ‘ ’ (anglais)."""
    guillemets = {"fr": ("« ", " »"), "en": ("‘", "’")}
    for langue, t in textes.items():
        ouvrant, fermant = guillemets[langue]
        for mode, etape, _ in _etapes(modes):
            champs = t["modes"][mode]["etapes"][etape["id"]]
            if "bouton" in champs:
                cite = f"{ouvrant}{champs['bouton']}{fermant}"
                assert cite in champs["sous_titre"], (langue, mode, etape["id"])


def _dictionnaires(langue: str) -> dict[str, str]:
    autre = "en" if langue == "fr" else "fr"
    return {
        "P": (FRONTEND / "textes" / f"{langue}.ts").read_text(encoding="utf-8"),
        "P:autre": (FRONTEND / "textes" / f"{autre}.ts").read_text(encoding="utf-8"),
        "L": (FRONTEND / "i18n" / "langue.ts").read_text(encoding="utf-8"),
        "N": (LANGUES_PY / f"{langue}.py").read_text(encoding="utf-8"),
    }


def _dans(bouton: str, source: str) -> bool:
    """Le texte du bouton dans un dictionnaire (« + » de tête permis : « + ${…} »)."""
    return bouton in source or bouton.removeprefix("+ ") in source


def test_bouton_dans_le_dictionnaire(
    modes: dict[str, Any], textes: dict[str, Any]
) -> None:
    """CA6 : un bouton du panneau, de la langue ou d'une notification existe vraiment."""
    manquants = []
    for langue, t in textes.items():
        sources = _dictionnaires(langue)
        for mode, etape, _ in _etapes(modes):
            champs = t["modes"][mode]["etapes"][etape["id"]]
            origine = etape.get("origine")
            if "bouton" not in champs or origine in (None, "HA"):
                continue
            assert origine in sources, (mode, etape["id"], origine)
            if not _dans(champs["bouton"], sources[origine]):
                manquants.append(f"{langue} {mode}.{etape['id']} : {champs['bouton']}")
    assert manquants == []
    # Cas négatif : un texte inventé n'y est pas.
    assert not _dans("Bouton qui n'existe pas", _dictionnaires("fr")["P"])


def test_origine_pour_chaque_bouton(
    modes: dict[str, Any], textes: dict[str, Any]
) -> None:
    """Un bouton cité a une origine (P, P:autre, L, N, HA)."""
    for mode, etape, _ in _etapes(modes):
        if "bouton" in textes["fr"]["modes"][mode]["etapes"][etape["id"]]:
            assert etape.get("origine") in {"P", "P:autre", "L", "N", "HA"}, (
                mode,
                etape["id"],
            )


def _sans_citations(texte: str) -> str:
    return re.sub(r"«[^»]*»", "", texte)


def test_ton(modes: dict[str, Any], textes: dict[str, Any]) -> None:
    """CA7 : parents vouvoyés, enfants tutoyés (français)."""
    t = textes["fr"]
    for mode, etape, _ in _etapes(modes):
        texte = _sans_citations(t["modes"][mode]["etapes"][etape["id"]]["sous_titre"])
        mots = set(re.findall(r"\w+", texte.lower()))
        if modes["modes"][mode]["public"] == "parents":
            assert not mots & {"touche", "ta", "ton", "tu", "tes"}, (mode, texte)
        else:
            assert "vous" not in mots and "touchez" not in mots, (mode, texte)


def test_glossaire_anglais(modes: dict[str, Any], textes: dict[str, Any]) -> None:
    """CA7 : glossaire de P3-f ; guillemets de chaque langue."""
    for cle, texte in _affiches(modes, textes["en"]):
        mots = set(re.findall(r"\w+", texte.lower()))
        assert not mots & {"ticket", "tickets", "chore", "chores"}, (cle, texte)
        assert "«" not in texte and "»" not in texte, cle
    for cle, texte in _affiches(modes, textes["fr"]):
        assert "‘" not in texte and "“" not in texte, cle
    tout = " ".join(texte for _, texte in _affiches(modes, textes["en"]))
    for terme in ("To check", "Approve", "Not yet", "Kids mode", "Helping hand"):
        assert terme in tout, terme


def test_jeu_de_caracteres(modes: dict[str, Any], textes: dict[str, Any]) -> None:
    """CA5 : ni émoji ni symbole hors de › + · … et de la ponctuation.

    Ni ← ni ★ : Noto Sans, la police du studio, ne les a pas (un carré
    à l'écran) ; ``habillage.glyphes_absents`` le vérifie à part.
    """
    for t in textes.values():
        for cle, texte in _affiches(modes, t):
            for c in texte:
                ok = (
                    unicodedata.category(c)[0] in "LN"
                    or c in ESPACES
                    or c in PONCTUATION
                )
                assert ok, (cle, c, texte)


def test_aucun_prenom(modes: dict[str, Any], textes: dict[str, Any]) -> None:
    """CA18 : titres, résumés et sous-titres ne nomment personne."""
    prenoms = [p[::-1] for p in _PRENOMS_A_L_ENVERS]
    for t in textes.values():
        for cle, texte in _affiches(modes, t):
            for prenom in prenoms:
                assert not re.search(rf"\b{prenom}\b", texte), (cle, prenom)


def test_aucun_texte_dans_le_code(
    modes: dict[str, Any], textes: dict[str, Any]
) -> None:
    """CA7 : aucun sous-titre n'est recopié dans le code du montage ni des prises."""
    fichiers = [*VIDEO.glob("*.py"), *E2E_VIDEOS.rglob("*.ts")]
    code = {f: f.read_text(encoding="utf-8") for f in fichiers}
    trouves = []
    for langue, t in textes.items():
        for mode, etape, _ in _etapes(modes):
            texte = t["modes"][mode]["etapes"][etape["id"]]["sous_titre"]
            for fichier, contenu in code.items():
                if texte in contenu:
                    trouves.append(f"{fichier.name} : {mode}.{etape['id']} ({langue})")
    assert trouves == []
