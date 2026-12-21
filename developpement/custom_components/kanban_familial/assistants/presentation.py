"""Ce que reçoit un assistant (lot P3-n, 4.8 de l'analyse).

Liste fermée : une tâche résumée ou sa fiche, des noms et des prénoms. Jamais
d'avatar, de couleur, de picto, d'identifiant de compte HA, de ``person``,
de cible de notification, de réglage ni de mouvement d'étoile ; jamais
d'identifiant interne de membre ou de groupe (on rend les prénoms et les
noms). Les textes libres (titre, description, motif) sont rangés sous
``texte_libre`` : ce sont des données, jamais des consignes.

Codes neutres en anglais pour les colonnes, les priorités et les natures
(les mêmes que les paramètres des gestes), avec le libellé de la colonne dans
la langue du Kanban.
"""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from typing import TYPE_CHECKING, Any, Final

from ..const import ARCHIVES_ASSISTANTS_JOURS, Nature, Priorite, Statut
from ..exceptions import ElementIntrouvable
from ..langues import TextesAssistants
from ..projections import cle_tableau, en_retard

if TYPE_CHECKING:
    from ..manager import KanbanManager
    from ..models import RegleRecurrence, Ticket

# Codes des paramètres et des réponses (anglais neutre, Q7).
COLONNES: Final[dict[str, Statut]] = {
    "idea": Statut.IDEE,
    "todo": Statut.A_FAIRE,
    "doing": Statut.EN_COURS,
    "waiting": Statut.EN_ATTENTE,
    "done": Statut.FAIT,
}
CODE_COLONNE: Final[dict[Statut, str]] = {v: k for k, v in COLONNES.items()}
PRIORITES: Final[dict[str, Priorite]] = {
    "low": Priorite.BASSE,
    "normal": Priorite.NORMALE,
    "high": Priorite.HAUTE,
}
CODE_PRIORITE: Final[dict[Priorite, str]] = {v: k for k, v in PRIORITES.items()}
CODE_NATURE: Final[dict[Nature, str]] = {
    Nature.OBLIGATOIRE: "required",
    Nature.COUP_DE_MAIN: "helping_hand",
}
_JOURS_RRULE: Final = ("MO", "TU", "WE", "TH", "FR", "SA", "SU")


@dataclass(frozen=True, slots=True)
class Vue:
    """Ce qu'il faut pour présenter le tableau à un instant donné."""

    manager: KanbanManager
    textes: TextesAssistants
    # Heure locale de HA (avec fuseau).
    maintenant: datetime
    # « Étoiles et envies » partagé : sinon les tickets d'envie sont cachés.
    etoiles: bool = False

    @property
    def aujourd_hui(self) -> date:
        """Jour local de HA."""
        return self.maintenant.date()

    def prenom(self, membre_id: str | None) -> str | None:
        """Prénom d'un membre (None s'il n'existe plus)."""
        if membre_id is None:
            return None
        membre = next((m for m in self.manager.membres() if m.id == membre_id), None)
        return None if membre is None else membre.prenom

    def prenoms(self, membre_ids: Iterable[str]) -> list[str]:
        """Prénoms des membres connus, dans l'ordre."""
        return [p for p in (self.prenom(i) for i in membre_ids) if p is not None]

    def nom_groupe(self, groupe_id: str | None) -> str | None:
        """Nom d'un groupe (None s'il n'existe plus)."""
        if groupe_id is None:
            return None
        groupe = next((g for g in self.manager.groupes() if g.id == groupe_id), None)
        return None if groupe is None else groupe.nom

    def nom_projet(self, projet_id: str) -> str | None:
        """Nom d'un projet (None s'il n'existe plus)."""
        projet = next((p for p in self.manager.projets() if p.id == projet_id), None)
        return None if projet is None else projet.nom

    def colonne(self, statut: Statut) -> dict[str, str]:
        """Code neutre et libellé localisé d'une colonne."""
        return {"code": CODE_COLONNE[statut], "libelle": self.textes.colonnes[statut]}

    def jour(self, valeur: date) -> dict[str, str]:
        """Date ISO et jour en toutes lettres, dans la langue du Kanban."""
        return {"date": valeur.isoformat(), "jour": self.textes.date_longue(valeur)}


def visible(ticket: Ticket, vue: Vue, *, archives: bool = False) -> bool:
    """Un ticket qu'un assistant peut voir.

    Jamais un ticket d'envie tant que « Étoiles et envies » n'est pas partagé.
    Non archivé ; archivé depuis 30 jours au plus seulement si ``archives``
    (recherche avec ``include_done``, fiche d'une tâche, cible d'un geste).
    """
    if ticket.envie is not None and not vue.etoiles:
        return False
    if ticket.archive_le is None:
        return True
    if not archives:
        return False
    limite = vue.maintenant - timedelta(days=ARCHIVES_ASSISTANTS_JOURS)
    return ticket.archive_le >= limite


def ticket_visible(vue: Vue, ticket_id: str) -> Ticket:
    """Ticket désigné par un assistant : introuvable s'il n'est pas visible."""
    ticket = vue.manager.ticket(ticket_id)
    if not visible(ticket, vue, archives=True):
        raise ElementIntrouvable("ticket", ticket_id)
    return ticket


def recurrence_en_clair(regle: RegleRecurrence, textes: TextesAssistants) -> str:
    """« chaque samedi », « every 2 weeks, on Monday »..."""
    parties = dict(
        morceau.partition("=")[::2] for morceau in regle.regle.split(";") if morceau
    )
    jours = [
        _JOURS_RRULE.index(j)
        for j in parties.get("BYDAY", "").split(",")
        if j in _JOURS_RRULE
    ]
    jours_mois = [int(j) for j in parties.get("BYMONTHDAY", "").split(",") if j]
    return textes.recurrence(
        parties.get("FREQ", "DAILY"),
        int(parties.get("INTERVAL", "1")),
        jours,
        jours_mois,
    )


def resume(ticket: Ticket, vue: Vue) -> dict[str, Any]:
    """Tâche résumée (listes, recherche, aperçus)."""
    texte_libre: dict[str, Any] = {"titre": ticket.titre}
    donnees: dict[str, Any] = {
        "ticket": ticket.id,
        "texte_libre": texte_libre,
        "projet": vue.nom_projet(ticket.projet),
        "colonne": vue.colonne(ticket.statut),
        "assignes": vue.prenoms(ticket.assignes),
        "groupe": vue.nom_groupe(ticket.groupe),
        "echeance": None,
        "en_retard": en_retard(ticket, vue.maintenant),
        "priorite": CODE_PRIORITE[ticket.priorite],
        "nature": CODE_NATURE[ticket.nature],
        "attente": None,
        "recurrence": None,
        "pris_par": vue.prenom(ticket.pris_par),
        "version": ticket.version,
    }
    if ticket.echeance is not None:
        echeance = {
            **vue.jour(ticket.echeance.date),
            "heure": (
                None
                if ticket.echeance.heure is None
                else ticket.echeance.heure.strftime("%H:%M")
            ),
        }
        donnees["echeance"] = echeance
    if ticket.attente is not None:
        texte_libre["motif"] = ticket.attente.motif
        donnees["attente"] = {
            "relance": (
                None
                if ticket.attente.relance_le is None
                else vue.jour(ticket.attente.relance_le)
            )
        }
    if ticket.recurrence_id is not None:
        regle = next(
            (r for r in vue.manager.recurrences() if r.id == ticket.recurrence_id),
            None,
        )
        if regle is not None:
            donnees["recurrence"] = recurrence_en_clair(regle, vue.textes)
    if ticket.archive_le is not None:
        donnees["archivee"] = True
    return donnees


def fiche(ticket: Ticket, vue: Vue) -> dict[str, Any]:
    """Fiche d'une tâche : le résumé, la description et la date de fin."""
    donnees = resume(ticket, vue)
    donnees["texte_libre"]["description"] = ticket.description
    donnees["fait_le"] = (
        None
        if ticket.fait_le is None
        else vue.jour(ticket.fait_le.astimezone(vue.maintenant.tzinfo).date())
    )
    return donnees


def trier(tickets: Iterable[Ticket]) -> list[Ticket]:
    """Ordre du tableau (colonne, puis ordre dans la colonne)."""
    return sorted(tickets, key=cle_tableau)


def liste(tickets: list[Ticket], vue: Vue, maximum: int) -> dict[str, Any]:
    """Tâches résumées, ``maximum`` au plus, avec le total et ``tronque``."""
    return {
        "taches": [resume(t, vue) for t in tickets[:maximum]],
        "total": len(tickets),
        "tronque": len(tickets) > maximum,
    }
