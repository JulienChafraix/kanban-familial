"""Outils communs aux tests (paquet ``pytest-homeassistant``, HA 2026.11.3)."""

from __future__ import annotations

from typing import Any

from pytest_homeassistant.common import MockConfigEntry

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
