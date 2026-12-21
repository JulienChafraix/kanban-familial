"""Chemin d'écriture commun des tickets (lot P3-n, 4.4 de l'analyse).

Les commandes WebSocket (``websocket.py``) et les gestes des assistants
(``assistants/ecriture.py``) appellent les mêmes fonctions ``preparer_*``,
puis, **sans aucun ``await`` entre les deux**, la même méthode du
gestionnaire. Un aperçu d'assistant appelle la même fonction et s'arrête là :
un refus prévisible est exactement le refus de l'écriture.

Chaque fonction est synchrone et ne lit que le gestionnaire : ticket visé
(existence, version, archivage), droits (``droits.py``), limite d'en-cours.
Le gestionnaire revérifie la version dans le même tour de boucle.

``traduire_erreur`` donne le code et le message d'une erreur de
l'intégration, les mêmes pour le WebSocket et les assistants.
"""

from __future__ import annotations

from collections.abc import Iterable, Mapping
from typing import TYPE_CHECKING, Any

from homeassistant.components import websocket_api

from .const import (
    ERR_CONFLICT,
    ERR_ETOILES_INSUFFISANTES,
    ERR_LIMITE_EN_COURS,
    ERR_LIMITE_ENVIES,
    ERR_VERSION_CONFLICT,
    Statut,
)
from .droits import (
    Acteur,
    verifier_creation,
    verifier_deplacement,
    verifier_limite_en_cours,
    verifier_parent,
    verifier_prise,
)
from .exceptions import (
    ConflitEtat,
    ConflitReference,
    ConflitVersion,
    ElementIntrouvable,
    ErreurValidation,
    EtoilesInsuffisantes,
    KanbanError,
    LimiteEnCours,
    LimiteEnvies,
    NonAutorise,
    RefusAssistant,
)

if TYPE_CHECKING:
    from .manager import KanbanManager
    from .models import Ticket


def cible(
    manager: KanbanManager,
    ticket_id: str,
    version: int | None,
    *,
    archive_permis: bool = False,
) -> Ticket:
    """Ticket visé : existence, puis version, puis archivage.

    ``version`` None (aperçu d'un assistant, ``noter``, ``archiver``) : la
    version courante est prise, sans contrôle.
    """
    ticket = manager.ticket(ticket_id)
    if version is not None and ticket.version != version:
        raise ConflitVersion(ticket.version, version)
    if ticket.archive_le is not None and not archive_permis:
        raise ConflitEtat("Ce ticket est archivé.")
    return ticket


def verifier_limite(
    manager: KanbanManager,
    acteur: Acteur,
    ticket: Ticket,
    statut: Statut,
    assignes: Iterable[str],
) -> None:
    """Limite d'en-cours des enfants (Q3), sur l'état du tableau à cet instant.

    Seuls un déplacement et une prise peuvent faire entrer un enfant acteur
    dans un ticket en cours : il ne crée qu'en idée ou à faire, et les autres
    écritures qui changent statut ou assignés sont réservées aux parents, qui
    n'ont pas de limite.
    """
    verifier_limite_en_cours(
        acteur,
        manager.reglages(),
        ticket,
        statut,
        assignes,
        manager.tickets_actifs(),
        {m.id: m for m in manager.membres()},
    )


def preparer_creation(
    manager: KanbanManager, acteur: Acteur, donnees: Mapping[str, Any]
) -> dict[str, Any]:
    """Création : champs à transmettre au gestionnaire (``verifier_creation``)."""
    return verifier_creation(acteur, manager.reglages(), donnees)


def preparer_deplacement(
    manager: KanbanManager,
    acteur: Acteur,
    ticket_id: str,
    version: int | None,
    statut: Statut,
    attente_fournie: bool,
) -> Ticket:
    """Déplacement : ticket, droits, limite d'en-cours."""
    ticket = cible(manager, ticket_id, version)
    verifier_deplacement(acteur, ticket, statut, attente_fournie)
    verifier_limite(manager, acteur, ticket, statut, ticket.assignes)
    return ticket


def preparer_prise(
    manager: KanbanManager, acteur: Acteur, ticket_id: str, version: int | None
) -> tuple[Ticket, str]:
    """« C'est moi » : ticket et membre qui le prend."""
    ticket = cible(manager, ticket_id, version)
    membres = (
        [m.id for m in manager.membres_du_groupe(ticket.groupe)]
        if ticket.groupe is not None
        else []
    )
    verifier_prise(acteur, ticket, membres)
    assert acteur.membre is not None  # garanti par verifier_prise
    # P2-a (CL14) : un ticket désarchivé peut viser un groupe archivé.
    if ticket.groupe is not None and manager.groupe(ticket.groupe).archive:
        raise ConflitEtat(
            "Le groupe de ce ticket est archivé : un parent doit le réassigner."
        )
    # Prendre un ticket déjà en cours, c'est y entrer (limite d'en-cours).
    verifier_limite(manager, acteur, ticket, ticket.statut, [acteur.membre.id])
    return ticket, acteur.membre.id


def preparer_assignation(
    manager: KanbanManager, acteur: Acteur, ticket_id: str, version: int | None
) -> Ticket:
    """Assignation : parents seulement."""
    ticket = cible(manager, ticket_id, version)
    verifier_parent(acteur, "assigner")
    return ticket


def preparer_modification(
    manager: KanbanManager, acteur: Acteur, ticket_id: str, version: int | None
) -> Ticket:
    """Modification de la fiche : parents seulement."""
    ticket = cible(manager, ticket_id, version)
    verifier_parent(acteur, "modifier")
    return ticket


def preparer_archivage(
    manager: KanbanManager, acteur: Acteur, ticket_id: str, version: int | None
) -> Ticket:
    """Archivage (ou désarchivage) : parents seulement, ticket archivé permis."""
    ticket = cible(manager, ticket_id, version, archive_permis=True)
    verifier_parent(acteur, "archiver")
    return ticket


def traduire_erreur(err: Exception) -> tuple[str, str] | None:
    """Code et message d'une erreur de l'intégration (table 5.5 de P1-b).

    Les mêmes pour les commandes WebSocket et les gestes des assistants. Lot
    P3-n : un refus du réglage « Assistants IA » garde son propre code.
    """
    match err:
        case RefusAssistant():
            return err.code, str(err)
        case NonAutorise():
            return websocket_api.ERR_UNAUTHORIZED, str(err)
        case ErreurValidation():
            return websocket_api.ERR_INVALID_FORMAT, str(err)
        case ElementIntrouvable():
            return websocket_api.ERR_NOT_FOUND, str(err)
        case ConflitVersion():
            return ERR_VERSION_CONFLICT, str(err)
        case ConflitEtat() | ConflitReference():
            return ERR_CONFLICT, str(err)
        case LimiteEnCours():
            return ERR_LIMITE_EN_COURS, str(err)
        case EtoilesInsuffisantes():
            return ERR_ETOILES_INSUFFISANTES, str(err)
        case LimiteEnvies():
            return ERR_LIMITE_ENVIES, str(err)
        case KanbanError():
            # Aucune autre erreur de l'intégration n'est attendue ici ; elle
            # ne doit pas sortir en home_assistant_error.
            return ERR_CONFLICT, str(err)
    return None
