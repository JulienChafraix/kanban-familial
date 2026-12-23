"""Projections du tableau vers les entités Home Assistant (lot P2-a).

Module pur : il ne reçoit ni ``hass`` ni minuterie. Le fuseau de HA et
« maintenant » sont passés en paramètres, ce qui permet de tester tous les
calculs de date sans attendre.

- listes ``todo`` : ``elements_todo`` (Kanban vers todo) et
  ``changements_depuis_todo`` (todo vers Kanban), table 3.1 de l'analyse ;
- capteurs par membre : ``compteurs_membre`` (section 3.8) ;
- calendrier des échéances : ``evenements`` (section 3.9) ;
- horloge : ``prochain_instant`` (section 3.11) ;
- action ``mes_taches`` : ``mes_taches`` (lot P3-p).
"""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass, field
from datetime import UTC, date, datetime, time, timedelta, tzinfo
from typing import TYPE_CHECKING, Any

from homeassistant.components.calendar import CalendarEvent
from homeassistant.components.todo import TodoItem, TodoItemStatus

from .const import (
    CONTRAT_MES_TACHES,
    DUREE_ECHEANCE,
    STATUTS_OUVERTS,
    TITRES_MAX,
    Role,
    Statut,
)
from .models import Echeance, Groupe, Membre, Ticket

if TYPE_CHECKING:
    from .manager import KanbanManager

# Ordre des colonnes dans une liste todo (comme le tableau).
_RANG_COLONNE = {
    Statut.A_FAIRE: 0,
    Statut.EN_COURS: 1,
    Statut.EN_ATTENTE: 2,
    Statut.FAIT: 3,
    Statut.IDEE: 4,
}
_UNE_MINUTE = timedelta(minutes=1)


def cle_tableau(ticket: Ticket) -> tuple[Any, ...]:
    """Ordre du tableau : colonne, puis ordre, création et identifiant.

    Même règle que ``comparerTickets`` du panneau (P1-c), précédée de la
    colonne.
    """
    return (_RANG_COLONNE[ticket.statut], ticket.ordre, ticket.cree_le, ticket.id)


# ---------------------------------------------------------------------------
# Échéances
# ---------------------------------------------------------------------------


def echeance_locale(echeance: Echeance, fuseau: tzinfo) -> date | datetime:
    """Échéance vue par HA : une date sans heure, sinon un instant local.

    L'heure est une heure locale de la maison (fuseau de HA). Une heure
    locale inexistante ou ambiguë (changement d'heure) est résolue par
    ``zoneinfo`` avec ``fold=0``.
    """
    if echeance.heure is None:
        return echeance.date
    return datetime.combine(echeance.date, echeance.heure, tzinfo=fuseau)


def echeance_depuis_todo(due: date | datetime | None, fuseau: tzinfo) -> Any:
    """Échéance du modèle (forme JSON) à partir du champ ``due`` d'un élément.

    Un instant est ramené à l'heure locale de HA, minutes tronquées (format
    ``HH:MM`` du modèle) ; une date donne une échéance sans heure ; None
    efface l'échéance.
    """
    if due is None:
        return None
    if isinstance(due, datetime):
        local = due.astimezone(fuseau) if due.tzinfo is not None else due
        return {"date": local.date().isoformat(), "heure": local.strftime("%H:%M")}
    return {"date": due.isoformat(), "heure": None}


def instant_bascule(ticket: Ticket, fuseau: tzinfo) -> datetime | None:
    """Instant où le ticket passe en retard (règle ``estEnRetard`` du panneau).

    Sans heure : le lendemain de l'échéance, 0 h locale. Avec une heure : la
    minute qui suit. None sans échéance.
    """
    if ticket.echeance is None:
        return None
    if ticket.echeance.heure is None:
        return datetime.combine(
            ticket.echeance.date + timedelta(days=1), time(0), tzinfo=fuseau
        )
    return (
        datetime.combine(ticket.echeance.date, ticket.echeance.heure, tzinfo=fuseau)
        + _UNE_MINUTE
    )


def en_retard(ticket: Ticket, maintenant: datetime) -> bool:
    """Ticket ouvert dont l'échéance est dépassée, à l'heure locale de HA.

    ``maintenant`` porte le fuseau de HA.
    """
    if ticket.statut not in STATUTS_OUVERTS or ticket.archive_le is not None:
        return False
    bascule = instant_bascule(ticket, _fuseau(maintenant))
    return bascule is not None and maintenant >= bascule


def debut_semaine(maintenant: datetime) -> datetime:
    """Lundi 0 h locale de la semaine de ``maintenant`` (semaine ISO)."""
    jour = maintenant.date() - timedelta(days=maintenant.weekday())
    return datetime.combine(jour, time(0), tzinfo=_fuseau(maintenant))


def _fuseau(maintenant: datetime) -> tzinfo:
    if maintenant.tzinfo is None:  # pragma: no cover - toujours un instant local
        raise ValueError("maintenant doit porter un fuseau")
    return maintenant.tzinfo


# ---------------------------------------------------------------------------
# Listes todo
# ---------------------------------------------------------------------------


def tickets_de_liste(manager: KanbanManager, projet_id: str) -> list[Ticket]:
    """Tickets d'une liste : non archivés, du projet, sauf les idées ; triés."""
    return sorted(
        (
            t
            for t in manager.tickets_actifs()
            if t.projet == projet_id and t.statut != Statut.IDEE
        ),
        key=cle_tableau,
    )


def element_todo(ticket: Ticket, fuseau: tzinfo) -> TodoItem:
    """Projection d'un ticket en élément ``todo`` (table 3.1)."""
    fait = ticket.statut == Statut.FAIT
    return TodoItem(
        summary=ticket.titre,
        uid=ticket.id,
        status=TodoItemStatus.COMPLETED if fait else TodoItemStatus.NEEDS_ACTION,
        due=None
        if ticket.echeance is None
        else echeance_locale(ticket.echeance, fuseau),
        description=ticket.description or None,
        completed=ticket.fait_le if fait else None,
    )


def elements_todo(
    manager: KanbanManager, projet_id: str, fuseau: tzinfo
) -> list[TodoItem]:
    """Éléments d'une liste ``todo``, dans l'ordre du tableau."""
    return [element_todo(t, fuseau) for t in tickets_de_liste(manager, projet_id)]


def changements_depuis_todo(
    ticket: Ticket, element: TodoItem, fuseau: tzinfo
) -> dict[str, Any]:
    """Changements du ticket demandés par une mise à jour ``todo`` (diff).

    HA envoie une copie de l'élément tel qu'on l'a rendu, avec les champs
    changés remplis : seuls les champs qui diffèrent de la projection actuelle
    deviennent des changements. Un champ à None qui ne l'était pas veut dire
    « effacé ». Statut : ``completed`` passe en Fait, ``needs_action`` sur un
    ticket fait le repasse en À faire, et ``needs_action`` sur un ticket à
    faire, en cours ou en attente ne change pas sa colonne.

    Attention (Q1) : l'intention ``HassListCompleteItem`` n'envoie que
    ``uid``, ``summary`` et ``status`` ; description et échéance y valent
    None. Elle n'est permise à personne tant qu'Assist reste « inconnu ».
    """
    actuel = element_todo(ticket, fuseau)
    changements: dict[str, Any] = {}
    if element.summary is not None and element.summary != actuel.summary:
        changements["titre"] = element.summary
    if (element.description or None) != actuel.description:
        changements["description"] = element.description or ""
    if element.due != actuel.due or type(element.due) is not type(actuel.due):
        nouvelle = echeance_depuis_todo(element.due, fuseau)
        ancienne = None if ticket.echeance is None else ticket.echeance.as_dict()
        if nouvelle != ancienne:
            changements["echeance"] = nouvelle
    if element.status is not None and element.status != actuel.status:
        changements["statut"] = (
            Statut.FAIT.value
            if element.status == TodoItemStatus.COMPLETED
            else Statut.A_FAIRE.value
        )
    return changements


# ---------------------------------------------------------------------------
# Capteurs par membre
# ---------------------------------------------------------------------------


@dataclass(frozen=True, slots=True)
class Compteur:
    """État et attributs d'un capteur."""

    valeur: int
    attributs: dict[str, Any] = field(default_factory=dict)


def _titres(tickets: Iterable[Ticket]) -> list[str]:
    return [t.titre for t in list(tickets)[:TITRES_MAX]]


def groupes_du_membre(manager: KanbanManager, membre_id: str) -> list[Groupe]:
    """Groupes actifs dont le membre fait partie, groupes par défaut compris."""
    return [
        g
        for g in manager.groupes_actifs()
        if any(m.id == membre_id for m in manager.membres_du_groupe(g.id))
    ]


def compteurs_membre(
    manager: KanbanManager, membre_id: str, maintenant: datetime
) -> dict[str, Compteur]:
    """Les quatre compteurs d'un membre (section 3.8 de l'analyse).

    Un ticket « à moi » est un ticket dont le membre fait partie des
    assignés (un ticket pris au groupe compte, un ticket de groupe non pris
    ne compte pas). Les tickets des projets archivés comptent : ils sont sur
    le tableau.
    """
    membre = manager.membre(membre_id)
    actifs = sorted(manager.tickets_actifs(), key=cle_tableau)
    a_moi = [t for t in actifs if membre_id in t.assignes]

    a_faire = [t for t in a_moi if t.statut == Statut.A_FAIRE]
    groupes = {g.id for g in groupes_du_membre(manager, membre_id)}
    a_prendre = sum(
        1
        for t in actifs
        if t.statut == Statut.A_FAIRE and not t.assignes and t.groupe in groupes
    )

    en_cours = [t for t in a_moi if t.statut == Statut.EN_COURS]
    attributs_en_cours: dict[str, Any] = {"titres": _titres(en_cours)}
    reglages = manager.reglages()
    if membre.role == Role.ENFANT and reglages.limite_en_cours_active:
        attributs_en_cours["limite"] = reglages.limite_en_cours

    fuseau = _fuseau(maintenant)
    retard = sorted(
        (t for t in a_moi if en_retard(t, maintenant)),
        key=lambda t: (instant_bascule(t, fuseau), *cle_tableau(t)),
    )

    lundi = debut_semaine(maintenant)
    faits = sorted(
        (
            t
            for t in manager.tickets()
            if membre_id in t.assignes
            and t.statut == Statut.FAIT
            and t.fait_le is not None
            and t.fait_le >= lundi
        ),
        key=lambda t: (t.fait_le, t.id),
        reverse=True,
    )

    commun = {"membre_id": membre_id}
    return {
        "a_faire": Compteur(
            len(a_faire),
            {"titres": _titres(a_faire), "a_prendre": a_prendre, **commun},
        ),
        "en_cours": Compteur(len(en_cours), {**attributs_en_cours, **commun}),
        "en_retard": Compteur(len(retard), {"titres": _titres(retard), **commun}),
        "fait_semaine": Compteur(len(faits), {"titres": _titres(faits), **commun}),
    }


def mes_taches(
    manager: KanbanManager, membre: Membre, maintenant: datetime
) -> dict[str, Any]:
    """Réponse de l'action ``mes_taches`` (lot P3-p, contrat 1).

    Les tickets ouverts dont le membre est un des assignés, dans l'ordre du
    tableau. Une envie n'en est pas une, même accordée (Q4). La tâche d'un
    projet archivé reste, comme dans les capteurs, alors que ``projets`` n'a
    que les actifs.

    Chaque clé est écrite ici, jamais tirée d'``as_dict`` : un champ ajouté
    plus tard au modèle ne partira pas de lui-même vers une application.
    """
    tickets = sorted(
        (
            t
            for t in manager.tickets_actifs()
            if membre.id in t.assignes
            and t.statut in STATUTS_OUVERTS
            and t.envie is None
        ),
        key=cle_tableau,
    )
    return {
        "contrat": CONTRAT_MES_TACHES,
        "membre": membre.id,
        "taches": [_ma_tache(t, maintenant) for t in tickets],
        "projets": [
            {"id": p.id, "nom": p.nom, "icone": p.icone, "couleur": p.couleur}
            for p in manager.projets()
            if not p.archive
        ],
        "groupes": [
            {"id": g.id, "nom": g.nom} for g in groupes_du_membre(manager, membre.id)
        ],
    }


def _ma_tache(ticket: Ticket, maintenant: datetime) -> dict[str, Any]:
    """Une tâche de ``mes_taches``."""
    echeance = ticket.echeance
    heure = None if echeance is None else echeance.heure
    return {
        "ticket_id": ticket.id,
        "titre": ticket.titre,
        "projet": ticket.projet,
        "statut": ticket.statut.value,
        "echeance": None if echeance is None else echeance.date.isoformat(),
        "heure_echeance": None if heure is None else heure.strftime("%H:%M"),
        "en_retard": en_retard(ticket, maintenant),
        "version": ticket.version,
    }


def prochain_instant(manager: KanbanManager, maintenant: datetime) -> datetime:
    """Prochain instant où un capteur change sans écriture (horloge).

    Le plus proche entre la bascule en retard d'un ticket ouvert d'un membre
    actif et le lundi suivant, 0 h locale (``fait_semaine`` revient à 0).
    """
    fuseau = _fuseau(maintenant)
    lundi_suivant = datetime.combine(
        debut_semaine(maintenant).date() + timedelta(days=7), time(0), tzinfo=fuseau
    )
    actifs = {m.id for m in manager.membres_actifs()}
    candidats = [lundi_suivant]
    for ticket in manager.tickets_actifs():
        if ticket.statut not in STATUTS_OUVERTS or not actifs & set(ticket.assignes):
            continue
        bascule = instant_bascule(ticket, fuseau)
        if bascule is not None and bascule > maintenant:
            candidats.append(bascule)
    return min(candidats)


# ---------------------------------------------------------------------------
# Calendrier des échéances
# ---------------------------------------------------------------------------


def debut_local(evenement: CalendarEvent, fuseau: tzinfo) -> datetime:
    """Début d'un événement en instant local (une journée commence à 0 h)."""
    return _instant_local(evenement.start, fuseau)


def fin_locale(evenement: CalendarEvent, fuseau: tzinfo) -> datetime:
    """Fin d'un événement en instant local (fin exclue)."""
    return _instant_local(evenement.end, fuseau)


def _instant_local(valeur: date | datetime, fuseau: tzinfo) -> datetime:
    if isinstance(valeur, datetime):
        return valeur.astimezone(fuseau)
    return datetime.combine(valeur, time(0), tzinfo=fuseau)


def evenements(manager: KanbanManager, fuseau: tzinfo) -> list[CalendarEvent]:
    """Un événement par ticket ouvert avec échéance, trié par début puis titre.

    Tickets non archivés, à faire, en cours ou en attente (projets archivés
    compris). Sans heure : un événement d'une journée. Avec une heure : de
    l'heure locale à ``DUREE_ECHEANCE`` plus tard, dans le fuseau de HA.
    """
    resultat: list[CalendarEvent] = []
    for ticket in manager.tickets_actifs():
        if ticket.statut not in STATUTS_OUVERTS or ticket.echeance is None:
            continue
        debut = echeance_locale(ticket.echeance, fuseau)
        fin: date | datetime
        if isinstance(debut, datetime):
            # Durée réelle (en UTC) : le jour du changement d'heure, l'heure
            # murale ajoutée à une heure inexistante finirait avant le début.
            fin = (debut.astimezone(UTC) + DUREE_ECHEANCE).astimezone(fuseau)
        else:
            fin = debut + timedelta(days=1)
        projet = manager.projet(ticket.projet)
        resultat.append(
            CalendarEvent(
                start=debut,
                end=fin,
                summary=ticket.titre,
                description=projet.nom,
                uid=ticket.id,
            )
        )
    resultat.sort(key=lambda e: (debut_local(e, fuseau), e.summary, e.uid or ""))
    return resultat


def evenements_plage(
    liste: Iterable[CalendarEvent], debut: datetime, fin: datetime, fuseau: tzinfo
) -> list[CalendarEvent]:
    """Événements qui chevauchent la plage (bornes exclusives, documentation)."""
    return [
        e
        for e in liste
        if debut_local(e, fuseau) < fin and fin_locale(e, fuseau) > debut
    ]


def evenement_courant(
    liste: Iterable[CalendarEvent], maintenant: datetime
) -> CalendarEvent | None:
    """L'événement en cours, ou le prochain (fin après maintenant)."""
    fuseau = _fuseau(maintenant)
    return next((e for e in liste if fin_locale(e, fuseau) > maintenant), None)


# ---------------------------------------------------------------------------
# Lot P2-b : archivage des faits et relance des tickets en attente
# ---------------------------------------------------------------------------


def tickets_a_archiver(
    manager: KanbanManager,
    maintenant: datetime,
    jours: int,
    projet_id: str | None = None,
) -> list[Ticket]:
    """Tickets faits, non archivés, dont ``fait_le`` a plus de ``jours`` jours.

    Fenêtre glissante, la même que le panneau (``faitTropAncien``) :
    ``maintenant - fait_le > jours``. ``jours = 0`` prend tous les faits. Un
    ticket fait sans ``fait_le`` (fichier modifié à la main) n'est jamais
    pris (CL10). Ordre du tableau.

    Lot P3-g : un ticket à vérifier n'est jamais pris (repli Q5) : il attend
    un parent, et l'archiver abandonnerait l'étoile.
    """
    limite = timedelta(days=jours)
    return sorted(
        (
            t
            for t in manager.tickets_actifs()
            if t.statut == Statut.FAIT
            and t.fait_le is not None
            and (t.verification is None or not t.verification.a_verifier)
            and (projet_id is None or t.projet == projet_id)
            and (jours == 0 or maintenant - t.fait_le > limite)
        ),
        key=cle_tableau,
    )


def tickets_a_relancer(manager: KanbanManager, aujourd_hui: date) -> list[Ticket]:
    """Tickets en attente dont la relance est due et pas encore faite.

    ``relance_le`` aujourd'hui ou passée (un jour d'arrêt de HA est
    rattrapé), ``relance_faite`` faux. Ordre de traitement : par
    ``relance_le``, puis par ordre actuel dans la colonne.
    """
    dus = [
        t
        for t in manager.tickets_actifs()
        if t.statut == Statut.EN_ATTENTE
        and t.attente is not None
        and t.attente.relance_le is not None
        and t.attente.relance_le <= aujourd_hui
        and not t.attente.relance_faite
    ]
    return sorted(
        dus,
        key=lambda t: (t.attente.relance_le, t.ordre, t.id),  # type: ignore[union-attr]
    )
