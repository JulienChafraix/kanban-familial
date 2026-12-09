"""Plus d'affirmation « en français seulement » (lot P3-f) : CA21.

Depuis la 1.3.0, le panneau, la carte murale, son éditeur et les
notifications existent en français et en anglais.
"""

from __future__ import annotations

from pathlib import Path
import re

import pytest

DEVELOPPEMENT = Path(__file__).parent.parent
RACINE = DEVELOPPEMENT.parent

FICHIERS = [
    RACINE / "README.md",
    *sorted((RACINE / "docs" / "guide").glob("*.md")),
    DEVELOPPEMENT / "README.md",
    *sorted((DEVELOPPEMENT / "custom_components").rglob("*.py")),
]

# Phrases devenues fausses (casse et espaces ignorées).
INTERDITES = [
    r"en fran[çc]ais seulement",
    r"seulement en fran[çc]ais",
    r"n'existent qu'en fran[çc]ais",
    r"french only",
    r"only in french",
    r"interface is in french\.",
    r"quelle que soit la langue de (ha|home assistant)",
    r"les messages sont en fran[çc]ais",
    r"[ée]diteur visuel \(en fran[çc]ais\)",
    r"visual editor \(in french\)",
    r"`message` \(in french\)",
]


def test_fichiers_trouves() -> None:
    """Les fichiers visés existent (garde-fou contre un chemin erroné)."""
    assert (RACINE / "README.md").is_file()
    assert len(FICHIERS) > 20


@pytest.mark.parametrize("chemin", FICHIERS, ids=lambda p: p.name)
def test_aucune_phrase_interdite(chemin: Path) -> None:
    """CA21 : aucune phrase « en français seulement » ni « French only »."""
    texte = re.sub(r"\s+", " ", chemin.read_text(encoding="utf-8")).lower()
    for motif in INTERDITES:
        assert not re.search(motif, texte), (chemin, motif)
