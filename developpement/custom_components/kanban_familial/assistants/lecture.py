"""Les six gestes de lecture (lot P3-n, 4.6 et 4.8 de l'analyse).

``mes_taches``, ``taches``, ``chercher``, ``tache``, ``famille`` et
``envies`` (seulement quand « Étoiles et envies » est partagé). Ils ne
changent rien, ne demandent pas de confirmation et rendent au plus 50 tâches
(10 pour une recherche), avec le total.
"""

from __future__ import annotations

from datetime import date, timedelta
from typing import Any, Final
import unicodedata

import probatio as p

from ..const import (
    RECHERCHE_MAX,
    RECHERCHE_TEXTE_MAX,
    TACHES_MAX,
    EtatEnvie,
    Role,
    Statut,
)
from ..exceptions import NonAutorise
from ..models import Ticket
from ..projections import en_retard
from . import noms
from .outil import Appel, GesteKanban, Issue
from .presentation import (
    COLONNES,
    PRIORITES,
    Vue,
    fiche,
    liste,
    resume,
    ticket_visible,
    trier,
    visible,
)

QUAND: Final = ("today", "week", "overdue", "all")
_REF = p.All(str, p.Length(min=1, max=100))
_OUVERTES: Final = (Statut.A_FAIRE, Statut.EN_COURS, Statut.EN_ATTENTE)
MSG_ETOILES_NON_PARTAGEES = (
    "Les étoiles et les envies ne sont pas partagées avec les assistants."
)


def normaliser(texte: str) -> str:
    """Minuscules sans accents (règle du mot de P3-l, ``vues.ts``)."""
    decompose = unicodedata.normalize("NFD", texte)
    sans_accents = "".join(c for c in decompose if not 0x300 <= ord(c) <= 0x36F)
    return sans_accents.lower().strip()


def correspond(ticket: Ticket, texte: str) -> bool:
    """Chaque mot de ``texte`` est dans le titre ou les étiquettes."""
    botte = normaliser(" ".join([ticket.titre, *ticket.etiquettes]))
    mots = normaliser(texte).split()
    return bool(mots) and all(mot in botte for mot in mots)


def dans_periode(ticket: Ticket, quand: str, vue: Vue) -> bool:
    """``today`` : échéance aujourd'hui ; ``week`` : d'aujourd'hui à dimanche ;
    ``overdue`` : en retard ; ``all`` : toutes."""
    if quand == "all":
        return True
    if quand == "overdue":
        return en_retard(ticket, vue.maintenant)
    if ticket.echeance is None:
        return False
    jour: date = ticket.echeance.date
    if quand == "today":
        return jour == vue.aujourd_hui
    dimanche = vue.aujourd_hui + timedelta(days=6 - vue.aujourd_hui.weekday())
    return vue.aujourd_hui <= jour <= dimanche


class MesTaches(GesteKanban):
    """Les tâches du membre qui parle, et celles de ses groupes à prendre."""

    nom = "mes_taches"
    titre = "My tasks"

    def decrire(self) -> str:
        """Description pour le modèle."""
        return (
            "List the tasks of the family member who is speaking: tasks assigned "
            "to them (key a_moi) and open group tasks they can take (key "
            "a_prendre). 'when': today (due today), week (due from today to "
            "Sunday), overdue, all (default). 'columns': default todo, doing, "
            "waiting."
        )

    def schema(self) -> dict[Any, Any]:
        """Paramètres."""
        return {
            p.Optional("when", description="Period of the due date"): p.In(QUAND),
            p.Optional("columns", description="Columns to include"): [
                p.In(list(COLONNES))
            ],
        }

    async def executer(self, appel: Appel, args: dict[str, Any]) -> Issue:
        """Lecture."""
        vue = appel.vue
        membre = appel.acteur.membre
        if membre is None:
            return Issue(
                donnees={
                    "message": appel.textes.pas_de_membre,
                    "a_moi": [],
                    "a_prendre": [],
                    "total": 0,
                    "tronque": False,
                }
            )
        quand = args.get("when", "all")
        statuts = {COLONNES[c] for c in args.get("columns") or ()} or set(_OUVERTES)
        actifs = [t for t in trier(appel.manager.tickets_actifs()) if visible(t, vue)]
        a_moi = [
            t
            for t in actifs
            if membre.id in t.assignes
            and t.statut in statuts
            and dans_periode(t, quand, vue)
        ]
        groupes = {
            g.id
            for g in appel.manager.groupes_actifs()
            if any(m.id == membre.id for m in appel.manager.membres_du_groupe(g.id))
        }
        a_prendre = [
            t
            for t in actifs
            if t.statut == Statut.A_FAIRE
            and not t.assignes
            and t.groupe in groupes
            and dans_periode(t, quand, vue)
        ]
        total = len(a_moi) + len(a_prendre)
        reste = max(TACHES_MAX - len(a_moi), 0)
        return Issue(
            donnees={
                "a_moi": [resume(t, vue) for t in a_moi[:TACHES_MAX]],
                "a_prendre": [resume(t, vue) for t in a_prendre[:reste]],
                "total": total,
                "tronque": total > TACHES_MAX,
            },
            tickets=[t.id for t in (a_moi + a_prendre)],
        )


class Taches(GesteKanban):
    """Les tâches du tableau, filtrées."""

    nom = "taches"
    titre = "Tasks"

    def decrire(self) -> str:
        """Description pour le modèle."""
        return (
            "List family Kanban tasks with filters: member (first name), group, "
            "project (name), column, when (today, week, overdue, all), priority. "
            "Without 'column', every column except done. At most 'limit' tasks "
            "(1 to 50, default 50), with the total and 'tronque' when cut."
        )

    def schema(self) -> dict[Any, Any]:
        """Paramètres."""
        return {
            p.Optional("member", description="First name or id"): _REF,
            p.Optional("group", description="Group name or id"): _REF,
            p.Optional("project", description="Project name or id"): _REF,
            p.Optional("column"): p.In(list(COLONNES)),
            p.Optional("when"): p.In(QUAND),
            p.Optional("priority"): p.In(list(PRIORITES)),
            p.Optional("limit"): p.All(int, p.Range(min=1, max=TACHES_MAX)),
        }

    async def executer(self, appel: Appel, args: dict[str, Any]) -> Issue:
        """Lecture."""
        manager, vue = appel.manager, appel.vue
        membre = (
            noms.membre(manager, appel.textes, args["member"], "member")
            if "member" in args
            else None
        )
        groupe = (
            noms.groupe(manager, appel.textes, args["group"], "group")
            if "group" in args
            else None
        )
        projet = (
            noms.projet(manager, appel.textes, args["project"], "project")
            if "project" in args
            else None
        )
        colonne = COLONNES[args["column"]] if "column" in args else None
        priorite = PRIORITES[args["priority"]] if "priority" in args else None
        quand = args.get("when", "all")
        tickets = [
            t
            for t in trier(manager.tickets_actifs())
            if visible(t, vue)
            and (membre is None or membre in t.assignes)
            and (groupe is None or t.groupe == groupe)
            and (projet is None or t.projet == projet)
            and (t.statut == colonne if colonne else t.statut != Statut.FAIT)
            and (priorite is None or t.priorite == priorite)
            and dans_periode(t, quand, vue)
        ]
        donnees = liste(tickets, vue, args.get("limit", TACHES_MAX))
        return Issue(donnees=donnees, tickets=[t["ticket"] for t in donnees["taches"]])


class Chercher(GesteKanban):
    """Recherche par mot (règle de P3-l)."""

    nom = "chercher"
    titre = "Search tasks"

    def decrire(self) -> str:
        """Description pour le modèle."""
        return (
            "Search tasks by words in the title or tags (case and accents "
            "ignored, every word must match). Returns at most 10 tasks with what "
            "tells them apart (project, assignees, due date, column). Done and "
            "recently archived tasks only with include_done. When several tasks "
            "match, list them and ask: never pick one yourself."
        )

    def schema(self) -> dict[Any, Any]:
        """Paramètres."""
        return {
            p.Required("text"): p.All(str, p.Length(min=1, max=RECHERCHE_TEXTE_MAX)),
            p.Optional("include_done"): bool,
        }

    async def executer(self, appel: Appel, args: dict[str, Any]) -> Issue:
        """Lecture."""
        vue = appel.vue
        avec_faites = args.get("include_done", False)
        tickets = [
            t
            for t in trier(appel.manager.tickets())
            if visible(t, vue, archives=avec_faites)
            and (avec_faites or t.statut != Statut.FAIT)
            and correspond(t, args["text"])
        ]
        donnees = liste(tickets, vue, RECHERCHE_MAX)
        return Issue(donnees=donnees, tickets=[t["ticket"] for t in donnees["taches"]])


class Tache(GesteKanban):
    """La fiche d'une tâche."""

    nom = "tache"
    titre = "Task details"

    def decrire(self) -> str:
        """Description pour le modèle."""
        return (
            "Full card of one task (id from a list or a search): description, "
            "waiting reason and follow-up, recurrence in plain words, who took it, "
            "done date, and its version (needed to change it)."
        )

    def schema(self) -> dict[Any, Any]:
        """Paramètres."""
        return {p.Required("ticket", description="Task id"): _REF}

    async def executer(self, appel: Appel, args: dict[str, Any]) -> Issue:
        """Lecture."""
        ticket = ticket_visible(appel.vue, args["ticket"])
        return Issue(
            donnees={"tache": fiche(ticket, appel.vue)},
            tickets=[ticket.id],
            titre=ticket.titre,
        )


class Famille(GesteKanban):
    """Projets, membres, groupes et colonnes."""

    nom = "famille"
    titre = "Family and board"

    def decrire(self) -> str:
        """Description pour le modèle."""
        return (
            "The family board: active projects, members (first name, parent or "
            "child), groups and their members, and the five columns with their "
            "labels in the Kanban's language."
        )

    def schema(self) -> dict[Any, Any]:
        """Aucun paramètre."""
        return {}

    async def executer(self, appel: Appel, args: dict[str, Any]) -> Issue:
        """Lecture."""
        manager, vue = appel.manager, appel.vue
        return Issue(
            donnees={
                "projets": [
                    {"nom": pr.nom} for pr in manager.projets() if not pr.archive
                ],
                "membres": [
                    {
                        "prenom": m.prenom,
                        "role": "parent" if m.role == Role.PARENT else "child",
                    }
                    for m in manager.membres_actifs()
                ],
                "groupes": [
                    {
                        "nom": g.nom,
                        "membres": [m.prenom for m in manager.membres_du_groupe(g.id)],
                    }
                    for g in manager.groupes_actifs()
                ],
                "colonnes": [vue.colonne(s) for s in Statut],
            }
        )


class Envies(GesteKanban):
    """Envies en attente et soldes d'étoiles (« Étoiles et envies » partagé)."""

    nom = "envies"
    titre = "Wishes and stars"

    def decrire(self) -> str:
        """Description pour le modèle."""
        return (
            "Children's wishes waiting for a parent's answer, and each child's "
            "stars (available and set aside). Optional 'child': first name."
        )

    def schema(self) -> dict[Any, Any]:
        """Paramètres."""
        return {p.Optional("child", description="Child's first name"): _REF}

    async def executer(self, appel: Appel, args: dict[str, Any]) -> Issue:
        """Lecture."""
        if not appel.etoiles:
            raise NonAutorise(MSG_ETOILES_NON_PARTAGEES)
        manager, vue = appel.manager, appel.vue
        enfants = [m for m in manager.membres_actifs() if m.role == Role.ENFANT]
        if "child" in args:
            ident = noms.membre(manager, appel.textes, args["child"], "child")
            enfants = [m for m in enfants if m.id == ident]
        ids = {m.id for m in enfants}
        envies = [
            t
            for t in trier(manager.tickets_actifs())
            if t.envie is not None
            and t.envie.etat == EtatEnvie.RESERVEE
            and t.envie.membre in ids
        ]
        comptes = manager.comptes_etoiles([m.id for m in enfants])
        return Issue(
            donnees={
                "envies": [
                    {
                        "ticket": t.id,
                        "texte_libre": {"titre": t.titre},
                        "enfant": vue.prenom(t.envie.membre if t.envie else None),
                        "prix": t.envie.prix if t.envie else 0,
                        "version": t.version,
                    }
                    for t in envies
                ],
                "soldes": [
                    {
                        "enfant": m.prenom,
                        "disponible": max(comptes[m.id].disponible, 0),
                        "reserve": max(comptes[m.id].reserve, 0),
                    }
                    for m in enfants
                ],
            },
            tickets=[t.id for t in envies],
        )


GESTES_LECTURE: Final = (MesTaches, Taches, Chercher, Tache, Famille, Envies)
