"""Calculs des modèles de tâches (lot P3-e).

Module pur, sans ``hass`` : échéance relative, membres visés, membres sautés
(doublon Q1) et messages en clair. Le gestionnaire (``manager.py``) s'en sert
dans la même écriture que la création des tickets.
"""

from __future__ import annotations

from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass
from datetime import date, time, timedelta
import logging

from .const import PourModele, Statut, TypeEcheanceModele
from .models import Echeance, EcheanceModele, Membre, Ticket

_LOGGER = logging.getLogger(__name__)


@dataclass(frozen=True, slots=True, kw_only=True)
class ResultatApplication:
    """Ce qu'a fait l'application d'un modèle (analyse P3-e, 3.4.3)."""

    modele_id: str
    tickets: tuple[Ticket, ...] = ()
    # Membres visés qui avaient déjà un ticket ouvert du modèle (Q1) ; pour
    # « groupe », vide (le groupe sauté se lit dans le message).
    membres_sautes: tuple[str, ...] = ()
    # Tickets ouverts qui ont causé un saut.
    tickets_existants: tuple[str, ...] = ()
    message: str = ""
    groupe_saute: bool = False


def echeance_de(
    echeance: EcheanceModele, heure: time | None, aujourd_hui: date
) -> Echeance | None:
    """Échéance réelle d'un ticket créé ``aujourd_hui`` (date locale de HA).

    « aucune » : pas d'échéance (l'heure est ignorée) ; « aujourd'hui »,
    « demain », « dans N jours » (jours calendaires), avec l'heure du modèle.
    """
    if echeance.type == TypeEcheanceModele.AUCUNE:
        return None
    if echeance.type == TypeEcheanceModele.AUJOURD_HUI:
        jour = aujourd_hui
    elif echeance.type == TypeEcheanceModele.DEMAIN:
        jour = aujourd_hui + timedelta(days=1)
    else:
        jour = aujourd_hui + timedelta(days=echeance.jours or 0)
    return Echeance(date=jour, heure=heure)


def membres_vises(ids: Iterable[str], membres: Mapping[str, Membre]) -> list[str]:
    """Membres actifs parmi ``ids``, dans leur ordre, sans doublon.

    Un membre archivé est ignoré (brief P3-e) ; un identifiant inconnu
    (fichier modifié à la main) aussi, avec un avertissement au journal.
    """
    resultat: list[str] = []
    for ident in ids:
        if ident in resultat:
            continue
        membre = membres.get(ident)
        if membre is None:
            _LOGGER.warning(
                "Kanban familial : membre inconnu %s dans un modèle ; ignoré", ident
            )
            continue
        if membre.archive:
            continue
        resultat.append(ident)
    return resultat


def est_ouvert(ticket: Ticket) -> bool:
    """Ticket ni fait ni archivé (Idées, À faire, En cours, En attente)."""
    return ticket.archive_le is None and ticket.statut != Statut.FAIT


def sautes(
    modele_id: str,
    pour: PourModele,
    cibles: Sequence[str],
    groupe: str | None,
    tickets: Iterable[Ticket],
) -> tuple[list[str], list[str], bool]:
    """Doublon Q1 : (membres sautés, tickets en cause, groupe sauté).

    - ``chacun`` et ``ensemble`` : un membre visé est sauté s'il est assigné à
      un ticket ouvert né du même modèle ;
    - ``groupe`` : le groupe est sauté s'il a un ticket ouvert du même modèle,
      pris ou non.

    Un ticket fait, archivé ou né d'un autre modèle ne bloque pas.
    """
    ouverts = [t for t in tickets if t.modele_id == modele_id and est_ouvert(t)]
    if pour == PourModele.GROUPE:
        en_cause = [t.id for t in ouverts if t.groupe == groupe]
        return [], en_cause, bool(en_cause)
    membres_sautes: list[str] = []
    en_cause: list[str] = []
    for ident in cibles:
        for ticket in ouverts:
            if ident in ticket.assignes:
                if ident not in membres_sautes:
                    membres_sautes.append(ident)
                if ticket.id not in en_cause:
                    en_cause.append(ticket.id)
    return membres_sautes, en_cause, False


def joindre(noms: Sequence[str]) -> str:
    """« A », « A et B », « A, B et C »."""
    if len(noms) < 2:
        return "".join(noms)
    return f"{', '.join(noms[:-1])} et {noms[-1]}"


def message_application(
    *,
    nom: str,
    pour: PourModele,
    crees: Sequence[str],
    sautes_: Sequence[str],
    groupe: str | None = None,
    groupe_cree: bool = False,
) -> str:
    """Message en clair d'une application (analyse P3-e, 3.4.5).

    ``crees`` et ``sautes_`` sont des prénoms ; ``groupe`` le nom du groupe.
    """
    if pour == PourModele.GROUPE:
        if groupe_cree:
            return f"« {nom} » créé pour le groupe {groupe}."
        return f"Rien de créé : le groupe {groupe} l'a déjà."
    if pour == PourModele.ENSEMBLE:
        deja = ""
        if sautes_:
            verbe = "l'a déjà" if len(sautes_) == 1 else "l'ont déjà"
            deja = f"{joindre(sautes_)} {verbe}."
        if not crees:
            return f"Rien de créé : {deja}"
        ensemble = ", ensemble" if len(crees) > 1 else ""
        debut = f"« {nom} » créé pour {joindre(crees)}{ensemble}."
        return f"{debut} {deja}" if deja else debut
    deja = ""
    if sautes_:
        verbe = "a déjà le sien" if len(sautes_) == 1 else "ont déjà le leur"
        deja = f"{joindre(sautes_)} {verbe}."
    if not crees:
        return f"Rien de créé : {deja}"
    debut = f"« {nom} » créé pour {joindre(crees)}."
    return f"{debut} {deja}" if deja else debut


def message_annulation(archives: int, gardes: int) -> str:
    """Message de « Annuler » (analyse P3-e, 3.5)."""
    if not archives:
        return "Rien à annuler : les tickets ont déjà été modifiés."
    if not gardes:
        return "Annulé."
    if gardes == 1:
        return "Annulé, sauf 1 ticket déjà modifié."
    return f"Annulé, sauf {gardes} tickets déjà modifiés."
