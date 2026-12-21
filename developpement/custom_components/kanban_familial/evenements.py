"""Événements du bus tirés d'une publication (lot P2-b, 3.7).

Module pur : ``evenements_de`` calcule, à partir d'une ``Publication`` du
gestionnaire, la liste des événements à émettre, dans l'ordre des
changements. ``diffusion.py`` les émet sur le bus avec le contexte de
l'écriture.

- ``kanban_familial_ticket_created`` : un ticket est créé (lot P3-a : avec
  ``recurrence_id`` et ``occurrence``, nuls hors récurrence ; lot P3-e :
  ``modele_id``, nul hors modèle de tâche) ;
- ``kanban_familial_ticket_moved`` : son statut change ;
- ``kanban_familial_ticket_assigned`` : ses assignés (comme ensemble) ou
  son groupe changent, prise et rendu compris ;
- ``kanban_familial_ticket_archived`` : il est archivé (lot P3-j : avec
  ``retiree``, vrai pour le retrait automatique d'une carte récurrente
  dépassée) ;
- ``kanban_familial_ticket_reminder`` : le travail quotidien le relance ;
- ``kanban_familial_ticket_review`` (lot P3-g) : une étape de la
  vérification d'un coup de main (``a_verifier``, ``validee``, ``refusee``,
  ``abandonnee``), après les autres événements du lot.

Les données sont petites et sérialisables : ni description, ni étiquettes,
ni identifiant de compte HA (il est dans le contexte de l'événement).
"""

from __future__ import annotations

from typing import Any

from .changements import Action, Collection, Origine, Publication
from .const import (
    EVENEMENT_ARCHIVE,
    EVENEMENT_ASSIGNE,
    EVENEMENT_CREE,
    EVENEMENT_DEPLACE,
    EVENEMENT_RELANCE,
    EVENEMENT_VERIFICATION,
)
from .models import Ticket


def acteur_en_dict(origine: Origine | None) -> dict[str, Any] | None:
    """Acteur d'un événement ; None pour une écriture sans origine (interne)."""
    if origine is None:
        return None
    return {
        "membre_id": origine.membre_id,
        "profil": origine.profil,
        "systeme": origine.systeme,
        "ecran_partage": origine.ecran_partage,
    }


def donnees_communes(ticket: Ticket, origine: Origine | None) -> dict[str, Any]:
    """Données communes à tous les événements d'un ticket."""
    return {
        "ticket_id": ticket.id,
        "titre": ticket.titre,
        "projet": ticket.projet,
        "statut": ticket.statut.value,
        "assignes": list(ticket.assignes),
        "groupe": ticket.groupe,
        "acteur": acteur_en_dict(origine),
        # Lot P3-n : geste fait par un assistant (plateforme, agent, client),
        # nul sinon. Additif : protocole des événements inchangé.
        "via_assistant": None
        if origine is None or origine.assistant is None
        else origine.assistant.as_dict(),
    }


def relance_vient_d_etre_faite(avant: Ticket | None, apres: Ticket) -> bool:
    """``attente.relance_faite`` passe de faux à vrai (travail quotidien)."""
    if apres.attente is None or not apres.attente.relance_faite:
        return False
    return avant is None or avant.attente is None or not avant.attente.relance_faite


def assignation_changee(avant: Ticket, apres: Ticket) -> bool:
    """Assignés (comme ensemble) ou groupe changés."""
    return set(avant.assignes) != set(apres.assignes) or avant.groupe != apres.groupe


def evenements_de(publication: Publication) -> list[tuple[str, dict[str, Any]]]:
    """Événements ``(type, données)`` d'une publication, dans l'ordre.

    Un événement par changement observé : une création n'émet que
    ``created`` ; une modification peut émettre ``moved`` puis ``assigned``
    (puis ``reminder``). Désarchivage, suppression, réordonnancement et
    autres collections : rien.
    """
    origine = publication.origine
    resultat: list[tuple[str, dict[str, Any]]] = []
    for changement in publication.changements:
        if changement.collection is not Collection.TICKET:
            continue
        ticket = changement.objet
        if not isinstance(ticket, Ticket):
            continue
        communes = donnees_communes(ticket, origine)
        avant = changement.avant if isinstance(changement.avant, Ticket) else None
        match changement.action:
            case Action.CREE:
                resultat.append(
                    (
                        EVENEMENT_CREE,
                        {
                            **communes,
                            "cree_par": ticket.cree_par,
                            "cree_par_systeme": ticket.cree_par_systeme,
                            # Lot P3-a : carte d'une tâche récurrente.
                            "recurrence_id": ticket.recurrence_id,
                            "occurrence": ticket.occurrence,
                            # Lot P3-e : ticket né d'un modèle de tâche.
                            "modele_id": ticket.modele_id,
                        },
                    )
                )
            case Action.ARCHIVE:
                resultat.append(
                    # Lot P3-j : retrait automatique, ou archivage ordinaire.
                    (EVENEMENT_ARCHIVE, {**communes, "retiree": ticket.retiree})
                )
            case Action.MODIFIE if avant is not None:
                if avant.statut != ticket.statut:
                    resultat.append(
                        (
                            EVENEMENT_DEPLACE,
                            {**communes, "ancien_statut": avant.statut.value},
                        )
                    )
                if assignation_changee(avant, ticket):
                    resultat.append(
                        (
                            EVENEMENT_ASSIGNE,
                            {
                                **communes,
                                "anciens_assignes": list(avant.assignes),
                                "ancien_groupe": avant.groupe,
                                "pris_par": ticket.pris_par,
                            },
                        )
                    )
                if relance_vient_d_etre_faite(avant, ticket):
                    assert ticket.attente is not None
                    relance = ticket.attente.relance_le
                    resultat.append(
                        (
                            EVENEMENT_RELANCE,
                            {
                                **communes,
                                "motif": ticket.attente.motif,
                                "relance_le": None
                                if relance is None
                                else relance.isoformat(),
                            },
                        )
                    )
    resultat.extend(evenements_verification(publication))
    return resultat


def evenements_verification(
    publication: Publication,
) -> list[tuple[str, dict[str, Any]]]:
    """Lot P3-g : ``kanban_familial_ticket_review``, une par étape du lot.

    Données communes du ticket (après l'écriture, ou tel qu'il était s'il est
    supprimé), plus ``etape``, ``enfants`` (ceux de l'attente), ``gagnants``
    (à la validation) et ``mot`` (au refus).
    """
    tickets: dict[str, Ticket] = {}
    for changement in publication.changements:
        if changement.collection is not Collection.TICKET:
            continue
        ticket = changement.objet if changement.objet is not None else changement.avant
        if isinstance(ticket, Ticket):
            tickets[ticket.id] = ticket
    resultat: list[tuple[str, dict[str, Any]]] = []
    for etape in publication.etapes:
        # Une étape vient toujours d'un ticket du lot (KanbanManager._publier).
        ticket = tickets[etape.ticket_id]
        resultat.append(
            (
                EVENEMENT_VERIFICATION,
                {
                    **donnees_communes(ticket, publication.origine),
                    "etape": etape.etape,
                    "enfants": list(etape.enfants),
                    "gagnants": list(etape.gagnants),
                    "mot": etape.mot,
                },
            )
        )
    return resultat
