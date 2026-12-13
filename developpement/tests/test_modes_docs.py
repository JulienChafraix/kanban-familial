"""Les modes opératoires dans la documentation (lot P4-c, analyse 9.1 : CA9 à
CA11, CA15, CA16).

Les pages de ``docs/modes-operatoires/`` sont générées par ``modes.py pages``
depuis ``modes.toml`` et ``<l>.toml`` : elles doivent être à jour, reprendre
les sous-titres mot pour mot et pointer vers des cibles qui existent. Les
guides et le README renvoient aux modes opératoires.
"""

from __future__ import annotations

from pathlib import Path
import re
import sys
from typing import Any

import pytest

DEVELOPPEMENT = Path(__file__).parent.parent
DEPOT = DEVELOPPEMENT.parent
VIDEO = DEVELOPPEMENT / "outils" / "video"
sys.path[:0] = [str(VIDEO), str(VIDEO.parent)]

import etapes  # noqa: E402

DOCS = DEPOT / "docs" / "modes-operatoires"
MEDIAS = DEPOT / "docs" / "media" / "modes"
GUIDES = {
    "fr": DEPOT / "docs" / "guide" / "guide-utilisateur.md",
    "en": DEPOT / "docs" / "guide" / "user-guide.md",
}
LANGUES = ("fr", "en")
LIEN = re.compile(r"\]\(([^)\s]+)\)")


@pytest.fixture(scope="module")
def modes() -> dict[str, Any]:
    return etapes.lire_modes()


@pytest.fixture(scope="module")
def textes() -> dict[str, dict[str, Any]]:
    return {langue: etapes.lire_textes_modes(langue) for langue in LANGUES}


def _lire(chemin: Path) -> str:
    return chemin.read_bytes().decode("utf-8")


def test_pages_a_jour() -> None:
    """CA10 : modes.py pages régénère exactement docs/modes-operatoires/*.md."""
    attendues = etapes.pages()
    presentes = {
        p.relative_to(DOCS).as_posix(): _lire(p)
        for p in DOCS.rglob("*.md")
        if p.is_file()
    }
    assert sorted(presentes) == sorted(attendues), (
        "Pages manquantes ou en trop : lancez « python developpement/outils/video/modes.py pages »."
    )
    perimees = [nom for nom, texte in attendues.items() if presentes[nom] != texte]
    assert perimees == [], (
        f"Pages périmées : {perimees}. Lancez « python developpement/outils/video/modes.py pages »."
    )
    assert len(attendues) == 1 + 2 * (1 + 13)


def _etapes_de_la_page(texte: str) -> list[str]:
    return re.findall(r"^\d+\. \*\*(.+?)\*\*", texte, flags=re.M)


def test_pages_reprennent_les_sous_titres(
    modes: dict[str, Any], textes: dict[str, Any]
) -> None:
    """CA7, CA10 : l'étape N commence par le sous-titre en gras, mot pour mot."""
    for langue in LANGUES:
        for mode in etapes.ids(modes):
            page = _lire(DOCS / langue / f"{mode}.md")
            vues = _etapes_de_la_page(page)
            attendues = [
                textes[langue]["modes"][mode]["etapes"][e["id"]]["sous_titre"]
                for e in modes["modes"][mode]["etapes"]
            ]
            assert len(vues) == len(attendues), (langue, mode)
            for vue, sous_titre in zip(vues, attendues, strict=True):
                assert vue.rstrip(".!?") == sous_titre.rstrip(".!?"), (
                    langue,
                    mode,
                    vue,
                )
            assert page.startswith("<!-- ")


def _cible(page: Path, lien: str) -> Path:
    return (page.parent / lien.split("#", 1)[0]).resolve()


def test_liens_des_pages(modes: dict[str, Any]) -> None:
    """CA10, CA16 : vidéo, VTT, autre langue, index, guide (ancre réelle), fiche."""
    for langue in LANGUES:
        autre = "en" if langue == "fr" else "fr"
        titres = etapes.titres_du_guide(langue)
        for mode in etapes.ids(modes):
            chemin = DOCS / langue / f"{mode}.md"
            liens = LIEN.findall(_lire(chemin))
            assert etapes.URL_RELEASE + etapes.nom_video(mode, langue) in liens
            assert etapes.URL_RELEASE + etapes.nom_vtt(mode, langue) in liens
            assert f"../{autre}/{mode}.md" in liens
            assert "README.md" in liens
            guide = GUIDES[langue].name
            for section in modes["modes"][mode]["sections"]:
                ancre = etapes.ancre(titres[section])
                assert f"../../guide/{guide}#{ancre}" in liens, (langue, mode, section)
            fiche = f"../fiches/{etapes.nom_fiche(mode, langue)}"
            enfant = modes["modes"][mode]["public"] == "enfants"
            assert (fiche in liens) == enfant, (langue, mode)
            for lien in liens:
                if lien.startswith("https://"):
                    assert lien.startswith(etapes.URL_RELEASE), lien
                    assert etapes.TAG in lien
                elif not lien.startswith(("../../media/", "../images/", "../fiches/")):
                    assert _cible(chemin, lien).is_file(), (chemin.name, lien)


def test_ancres_du_guide() -> None:
    """Les ancres calculées correspondent à de vrais titres du guide."""
    assert etapes.ancre("4.2 Créer un ticket") == "42-créer-un-ticket"
    assert (
        etapes.ancre("5.2 La tablette et « Qui es-tu ? »")
        == "52-la-tablette-et--qui-es-tu--"
    )
    for langue in LANGUES:
        titres = etapes.titres_du_guide(langue)
        assert {"2", "3", "4.2", "5.6", "8.4"} <= set(titres), langue


def _medias(modes: dict[str, Any]) -> list[Path]:
    attendus = []
    for langue in LANGUES:
        for mode in etapes.ids(modes):
            attendus.append(MEDIAS / etapes.nom_affiche(mode, langue))
            for rang in range(1, len(modes["modes"][mode]["etapes"]) + 1):
                attendus.append(
                    DOCS / "images" / mode / etapes.nom_capture(rang, langue)
                )
            if modes["modes"][mode]["public"] == "enfants":
                attendus.append(DOCS / "fiches" / etapes.nom_fiche(mode, langue))
    return attendus


def _aucun_media() -> bool:
    return not any(p.is_file() for p in _medias(etapes.lire_modes()))


# Relecture : le test ne se saute plus. Tant qu'aucun média n'est commité, il
# est « xfail » (visible comme tel) ; dès qu'il y en a un, il tourne et
# refuse un dépôt partiel (analyse 9.1, « Ordre dans la PR »).
@pytest.mark.xfail(
    _aucun_media(),
    reason="médias des modes opératoires pas encore commités",
    strict=True,
)
def test_medias_presents(modes: dict[str, Any]) -> None:
    """CA9, CA11 : 26 images fixes, une capture par étape et par langue, 8 PDF.

    Rouge tant que l'orchestrateur n'a pas commité les médias tournés sans
    repli (analyse 9.1, « Ordre dans la PR »).
    """
    attendus = _medias(modes)
    assert sum(p.suffix == ".pdf" for p in attendus) == 8
    assert sum(p.parent == MEDIAS for p in attendus) == 26
    manquants = [p.relative_to(DEPOT).as_posix() for p in attendus if not p.is_file()]
    assert manquants == []


def test_guides(modes: dict[str, Any], textes: dict[str, Any]) -> None:
    """CA15 : l'index en tête de chaque guide ; le lien de chaque mode dans ses sections."""
    ordres = {}
    for langue, guide in GUIDES.items():
        texte = _lire(guide)
        tete = texte[: texte.index("\n## 1.")]
        assert f"../modes-operatoires/{langue}/README.md" in tete, langue
        for mode in etapes.ids(modes):
            for section in modes["modes"][mode]["sections"]:
                corps = _section(texte, section)
                lien = f"[{textes[langue]['modes'][mode]['titre']}](../modes-operatoires/{langue}/{mode}.md)"
                assert lien in corps, (langue, mode, section)
        ordres[langue] = re.findall(r"\.\./modes-operatoires/\w+/([\w-]+)\.md", texte)
        for lien in LIEN.findall(texte):
            if "modes-operatoires" in lien:
                assert _cible(guide, lien).is_file(), lien
    assert ordres["fr"] == ordres["en"]


def _section(texte: str, numero: str) -> str:
    """Le début d'une section, jusqu'au titre suivant de même niveau ou plus haut."""
    debut = re.search(rf"^(#{{2,3}}) {re.escape(numero)}[. ].*$", texte, re.M)
    assert debut, numero
    niveau = len(debut.group(1))
    suite = re.search(rf"^#{{2,{niveau}}} ", texte[debut.end() :], re.M)
    return texte[debut.end() : debut.end() + suite.start() if suite else len(texte)]


def test_readme() -> None:
    """CA15 : le README a les liens des deux index, qui existent."""
    texte = _lire(DEPOT / "README.md")
    for langue in LANGUES:
        lien = f"docs/modes-operatoires/{langue}/README.md"
        assert f"]({lien})" in texte
        assert (DEPOT / lien).is_file()
