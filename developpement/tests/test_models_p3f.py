"""Réglage ``langue`` du modèle (lot P3-f) : CA1."""

from __future__ import annotations

from typing import Any

import pytest

from custom_components.kanban_familial.const import (
    LANGUES_REGLAGE,
    REGLAGES_PAR_DEFAUT,
)
from custom_components.kanban_familial.exceptions import ErreurValidation
from custom_components.kanban_familial.models import Reglages


def test_defaut_auto() -> None:
    """CA1 : « auto » par défaut, écrit par ``as_dict``."""
    assert REGLAGES_PAR_DEFAUT["langue"] == "auto"
    assert LANGUES_REGLAGE == ("auto", "fr", "en")
    reglages = Reglages.from_dict({})
    assert reglages.langue == "auto"
    assert reglages.as_dict()["langue"] == "auto"
    assert Reglages().langue == "auto"


@pytest.mark.parametrize("valeur", ["auto", "fr", "en", "de", "zho"])
def test_codes_lus_tels_quels(valeur: str) -> None:
    """CA1 : un code bien formé, même inconnu (version plus récente), est gardé."""
    reglages = Reglages.from_dict({"langue": valeur})
    assert reglages.langue == valeur
    assert Reglages.from_dict(reglages.as_dict()) == reglages


@pytest.mark.parametrize(
    "valeur", [3, None, True, "", "Français", "EN", "fr-FR", "e", "abcd", "fr\n"]
)
def test_valeurs_refusees(valeur: Any) -> None:
    """CA1 : pas un texte, ou un texte mal formé : refusé, champ ``langue``."""
    with pytest.raises(ErreurValidation) as erreur:
        Reglages.from_dict({"langue": valeur})
    assert erreur.value.champ == "langue"
