"""Guides utilisateur (lot P4, relecture tour 1) : complets et de même contenu.

Le guide français et le guide anglais suivent le même plan, montrent les mêmes
images dans le même ordre, et décrivent toutes les options de la carte murale.
"""

from __future__ import annotations

from pathlib import Path
import re

DEVELOPPEMENT = Path(__file__).parent.parent
DEPOT = DEVELOPPEMENT.parent
GUIDES = (
    DEPOT / "docs" / "guide" / "guide-utilisateur.md",
    DEPOT / "docs" / "guide" / "user-guide.md",
)
CONFIG_CARTE = DEVELOPPEMENT / "frontend" / "src" / "carte" / "config.ts"

MOTIF_CLES_CARTE = re.compile(
    r"export const CLES_CARTE\b[^=]*=\s*\[(?P<cles>[^\]]*)\]", re.DOTALL
)
MOTIF_TITRE_NUMEROTE = re.compile(r"^(#{2,3}) (\d+(?:\.\d+)?)[. ]", re.MULTILINE)
MOTIF_IMAGE = re.compile(r"images/[\w.-]+\.(?:webp|png)")
MOTIF_LIGNE_OPTION = re.compile(r"^\| `(?P<cle>[a-z_]+)`", re.MULTILINE)


def cles_carte() -> list[str]:
    """Les clés de configuration de la carte, lues dans `CLES_CARTE`."""
    trouve = MOTIF_CLES_CARTE.search(CONFIG_CARTE.read_text(encoding="utf-8"))
    assert trouve, "CLES_CARTE introuvable dans config.ts"
    return re.findall(r'"([a-z_]+)"', trouve.group("cles"))


def section(texte: str, numero: str) -> str:
    """Le texte d'une section « ### <numero> », jusqu'au titre suivant."""
    debut = re.search(rf"^### {re.escape(numero)} .*$", texte, re.MULTILINE)
    assert debut, f"section {numero} introuvable"
    suite = re.search(r"^#{2,3} ", texte[debut.end() :], re.MULTILINE)
    fin = debut.end() + suite.start() if suite else len(texte)
    return texte[debut.end() : fin]


def test_lecture_des_cles_de_la_carte() -> None:
    """Le relevé trouve les clés de la carte, la dernière comprise."""
    cles = cles_carte()
    assert cles[0] == "titre"
    assert "vue_enregistree" in cles
    assert len(cles) == len(set(cles))


def test_options_de_la_carte_toutes_documentees() -> None:
    """Section 7.2 de chaque guide : une ligne par clé de la carte, ni plus ni moins."""
    attendues = cles_carte()
    for guide in GUIDES:
        tableau = section(guide.read_text(encoding="utf-8"), "7.2")
        documentees = MOTIF_LIGNE_OPTION.findall(tableau)
        assert documentees == attendues, guide.name


def test_guides_de_meme_plan() -> None:
    """Les deux guides ont les mêmes sections numérotées, dans le même ordre."""
    plans = [
        MOTIF_TITRE_NUMEROTE.findall(guide.read_text(encoding="utf-8"))
        for guide in GUIDES
    ]
    assert plans[0], "aucune section numérotée"
    assert plans[0] == plans[1]


def test_guides_memes_images_dans_le_meme_ordre() -> None:
    """Les deux guides montrent les mêmes captures, dans le même ordre."""
    images = [
        MOTIF_IMAGE.findall(guide.read_text(encoding="utf-8")) for guide in GUIDES
    ]
    assert images[0], "aucune image"
    assert images[0] == images[1]
