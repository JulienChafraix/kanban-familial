"""Titres des envies préremplies, par langue (lot P3-h, Q4) : CA2."""

from __future__ import annotations

import pytest

from custom_components.kanban_familial.envies_proposees import IDS_INITIALES
from custom_components.kanban_familial.langues import TEXTES, textes_pour

ATTENDUS = {
    "fr": {
        "histoire": "Une histoire en plus ce soir",
        "dessert": "Choisir le dessert",
        "film": "Choisir le film du vendredi",
        "parc": "Sortie au parc avec papa ou maman",
    },
    "en": {
        "histoire": "An extra story tonight",
        "dessert": "Choose dessert",
        "film": "Pick the Friday film",
        "parc": "A trip to the park with Mum or Dad",
    },
}


@pytest.mark.parametrize("langue", sorted(TEXTES))
def test_envie_initiale(langue: str) -> None:
    """CA2 : un titre par envie préremplie, dans chaque langue (ceux du
    panneau jusqu'à 1.4.0)."""
    textes = TEXTES[langue]
    assert {cle: textes.envie_initiale(cle) for cle, _ in IDS_INITIALES} == (
        ATTENDUS[langue]
    )


def test_langue_sans_textes() -> None:
    """CA2 : une langue sans textes prend l'anglais."""
    assert textes_pour("de").envie_initiale("film") == "Pick the Friday film"
