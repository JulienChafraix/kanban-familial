"""Outils communs aux tests, compatibles avec les deux paquets de test HA.

- ``pytest-homeassistant-custom-component`` (référence : Python 3.13, HA 2026.2.3) ;
- ``pytest-homeassistant`` (job informatif : Python 3.14, HA actuelle).
"""

from __future__ import annotations

from typing import Any

try:
    from pytest_homeassistant.common import MockConfigEntry
except ImportError:
    from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.kanban_familial.const import DOMAIN, STORAGE_KEY

__all__ = ["DOMAIN", "MEMBRES_NEUTRES", "MockConfigEntry", "fichier_stockage"]

# Jeu de membres neutres : aucun vrai prénom dans les tests.
MEMBRES_NEUTRES: tuple[dict[str, Any], ...] = (
    {"prenom": "Parent A", "role": "parent", "couleur": "#4f46e5"},
    {"prenom": "Parent B", "role": "parent", "couleur": "#b45309"},
    {"prenom": "Enfant 1", "role": "enfant", "couleur": "#0891b2"},
    {"prenom": "Enfant 2", "role": "enfant", "couleur": "#65a30d"},
)


def fichier_stockage(
    donnees: dict[str, Any], version: int = 1, mineure: int = 1
) -> dict[str, Any]:
    """Contenu d'un fichier .storage/kanban_familial, pour préremplir hass_storage."""
    return {
        "version": version,
        "minor_version": mineure,
        "key": STORAGE_KEY,
        "data": donnees,
    }
