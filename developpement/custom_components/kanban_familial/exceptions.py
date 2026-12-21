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

    def __init__(self, collection: str, id_: str, message: str | None = None) -> None:
        """Garde la collection et l'identifiant cherchés.

        ``message`` remplace le texte par défaut (lot P3-h : « Cette envie
        n'existe pas. », montré tel quel à un enfant).
        """
        super().__init__(message or f"{collection} introuvable : {id_}")
        self.collection = collection
        self.id = id_


class ConflitReference(KanbanError):
    """Suppression ou modification refusée (élément référencé ou par défaut)."""


class NonAutorise(KanbanError):
    """L'acteur n'a pas le droit de faire cette action (code ``unauthorized``)."""


class RefusAssistant(NonAutorise):
    """Lot P3-n : geste d'un assistant refusé par le réglage « Assistants IA ».

    ``code`` : ``assistant_eteint``, ``assistant_compte_refuse`` ou
    ``assistant_lecture_seule`` (rendu tel quel à l'assistant).
    """

    def __init__(self, code: str, message: str) -> None:
        """Garde le code du refus."""
        super().__init__(message)
        self.code = code


# Début du message de conflit selon l'objet visé (relecture P3-e) : un modèle
# ou une règle de récurrence ne se dit pas « ce ticket ».
_SUJETS_CONFLIT: dict[str, tuple[str, str]] = {
    "ticket": ("Ce ticket a été modifié", "Rechargez-le"),
    "modele": ("Ce modèle a été modifié", "Rechargez-le"),
    "recurrence": ("Cette répétition a été modifiée", "Rechargez-la"),
    # Lot P3-h : une envie proposée par les parents.
    "envie_proposee": ("Cette envie a été modifiée", "Rechargez-la"),
    # Lot P3-n : le réglage « Assistants IA ».
    "assistants": ("Le réglage des assistants a été modifié", "Rechargez-le"),
}


class ConflitVersion(KanbanError):
    """L'objet (ticket, modèle, règle) a changé depuis la version connue du client."""

    def __init__(
        self, version_actuelle: int, version_recue: int, objet: str = "ticket"
    ) -> None:
        """Garde les deux versions pour le message et l'interface."""
        sujet, recharger = _SUJETS_CONFLIT[objet]
        super().__init__(
            f"{sujet} entre-temps (version {version_actuelle}, "
            f"vous aviez la {version_recue}). {recharger} puis recommencez."
        )
        self.version_actuelle = version_actuelle
        self.version_recue = version_recue
        self.objet = objet


class ConflitEtat(KanbanError):
    """L'état du ticket ne permet pas l'action (déjà pris, archivé, statut)."""


class LimiteEnCours(KanbanError):
    """Un enfant dépasserait sa limite de tickets en cours (code ``limite_en_cours``)."""


class EtoilesInsuffisantes(KanbanError):
    """Pas assez d'étoiles pour une envie (code ``etoiles_insuffisantes``, P3-b)."""

    def __init__(self, manque: int) -> None:
        """Garde le nombre d'étoiles qui manquent (clé ``manque`` de l'erreur)."""
        super().__init__(
            "Il manque 1 étoile." if manque == 1 else f"Il manque {manque} étoiles."
        )
        self.manque = manque


class LimiteEnvies(KanbanError):
    """Toutes les envies du jour sont déjà demandées (code ``limite_envies``, P3-k)."""

    def __init__(self) -> None:
        """Message lu tel quel par l'enfant sur un panneau plus ancien."""
        super().__init__("C'est tout pour aujourd'hui, reviens demain !")


class VersionStockageIncompatible(KanbanError):
    """Le fichier de stockage ne peut pas être lu par cette version."""
