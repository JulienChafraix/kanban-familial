"""CA25, CA24 (P3-b) : les pictos des idées et des envies du panneau passent le serveur.

Les tuiles de « J'ai une idée » (frontend/src/donnees/idees.ts) et les envies
suggérées (frontend/src/donnees/envies.ts) sont lues dans leur source unique :
chaque émoji envoyé par le panneau doit être accepté par ``valider_picto``.

Lot P3-h : ``envies.ts`` tient les huit idées du formulaire d'une envie
proposée ; les quatre premières sont les envies que le serveur préremplit.
"""

from __future__ import annotations

from pathlib import Path
import re

import pytest

from custom_components.kanban_familial.envies_proposees import IDS_INITIALES
from custom_components.kanban_familial.models import valider_picto

_DONNEES = Path(__file__).parents[1] / "frontend" / "src" / "donnees"


def _pictos(fichier: str) -> tuple[str, ...]:
    texte = (_DONNEES / fichier).read_text("utf-8")
    return tuple(re.findall(r'picto: "([^"]+)"', texte))


IDEES = _pictos("idees.ts")
ENVIES = _pictos("envies.ts")


def test_sources_lues() -> None:
    """Huit tuiles d'idées et huit idées d'envies (P3-h), dont les quatre
    envies préremplies par le serveur, dans le même ordre."""
    assert len(IDEES) == 8
    assert len(ENVIES) == 8
    assert ENVIES[:4] == tuple(picto for _, picto in IDS_INITIALES)


@pytest.mark.parametrize("picto", (*IDEES, *ENVIES))
def test_picto_du_panneau_accepte(picto: str) -> None:
    """Chaque picto proposé à un enfant est un picto valide pour le serveur."""
    assert valider_picto(picto) == picto
