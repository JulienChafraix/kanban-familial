"""Exceptions de l'intégration Kanban familial.

Elles héritent de HomeAssistantError pour que l'API WebSocket (d03) et les
actions (P2) puissent les renvoyer telles quelles.
"""

from __future__ import annotations

from homeassistant.exceptions import HomeAssistantError


class KanbanError(HomeAssistantError):
    """Erreur de base de l'intégration."""


class ErreurValidation(KanbanError):
    """Une valeur fournie est invalide."""

    def __init__(self, message: str, champ: str | None = None) -> None:
        """Garde le champ fautif pour l'interface."""
        super().__init__(message)
        self.champ = champ


class ElementIntrouvable(KanbanError):
    """L'élément demandé n'existe pas."""

    def __init__(self, collection: str, id_: str) -> None:
        """Garde la collection et l'identifiant cherchés."""
        super().__init__(f"{collection} introuvable : {id_}")
        self.collection = collection
        self.id = id_


class ConflitReference(KanbanError):
    """Suppression ou modification refusée (élément référencé ou par défaut)."""


class VersionStockageIncompatible(KanbanError):
    """Le fichier de stockage ne peut pas être lu par cette version."""
