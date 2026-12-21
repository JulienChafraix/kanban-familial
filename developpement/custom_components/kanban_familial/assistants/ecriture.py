"""Les sept gestes d'écriture (lot P3-n, 4.4 à 4.6 de l'analyse).

``creer``, ``deplacer``, ``prendre``, ``assigner``, ``modifier``, ``noter``
et ``archiver``. Sans ``confirm`` : un aperçu calculé par le serveur, rien
n'est écrit. Avec ``confirm: true`` : la même préparation
(``gestes.preparer_*``, celles du WebSocket), puis, **sans aucun ``await``
entre les deux**, la même méthode du gestionnaire.

``deplacer``, ``prendre``, ``assigner`` et ``modifier`` exigent la
``version`` lue dans l'aperçu ; ``creer``, ``noter`` et ``archiver`` n'en
ont pas (conception 9 bis) : ``noter`` et ``archiver`` lisent la version
courante et écrivent dans le même tour de boucle ; un lot d'archives se
protège par l'empreinte de sa liste (``fingerprint``, rendue par l'aperçu).
Aucun geste ne touche à une envie (``cible_assistant``).

Aucun geste ne supprime, ne gère la famille ni les réglages, ne touche aux
étoiles, aux modèles ou aux tâches récurrentes, ni n'agit au nom d'un enfant.
"""

from __future__ import annotations

from collections.abc import Sequence
import contextlib
import hashlib
from typing import Any, Final

from homeassistant.components import websocket_api
from homeassistant.util import dt as dt_util
import probatio as p

from ..const import (
    ARCHIVER_JOURS_MAX,
    DESCRIPTION_MAX,
    ERR_CONFLICT,
    ERR_VERSION_CONFLICT,
    NOTE_MAX,
    TACHES_MAX,
    Nature,
    Role,
    Statut,
)
from ..droits import Profil, verifier_parent
from ..exceptions import ConflitEtat, ElementIntrouvable
from ..gestes import (
    cible,
    preparer_archivage,
    preparer_assignation,
    preparer_creation,
    preparer_deplacement,
    preparer_modification,
    preparer_prise,
)
from ..models import Echeance, Ticket
from ..projections import tickets_a_archiver
from . import noms
from .noms import ReferenceInconnue
from .outil import Appel, GesteKanban, Issue, RefusGeste, apercu
from .presentation import COLONNES, PRIORITES, Vue, resume, visible

_REF = p.All(str, p.Length(min=1, max=100))
_TITRE = p.All(str, p.Length(min=1, max=200))
_DESCRIPTION = p.All(str, p.Length(max=DESCRIPTION_MAX))
_DATE = p.Any(None, p.All(str, p.Length(min=10, max=10)))
_HEURE = p.Any(None, p.All(str, p.Length(min=4, max=5)))
_VERSION = p.All(int, p.Range(min=1))
_POUR = p.All([_REF], p.Length(min=1, max=20))
_CONFIRM_TEXTE: Final = (
    "Without confirm (or false), nothing is written: you get a preview. Show it "
    "to the user and wait for an explicit yes before calling again with "
    "confirm: true"
)


def _confirmer(**options: Any) -> dict[Any, Any]:
    """Paramètres communs : ``confirm`` (et ``version`` si demandée)."""
    schema: dict[Any, Any] = {
        p.Optional("confirm", description="True only after the user said yes"): bool
    }
    if options.get("version"):
        schema[p.Optional("version", description="Version read in the preview")] = (
            _VERSION
        )
    return schema


def _version(args: dict[str, Any]) -> int:
    """Version exigée pour confirmer."""
    if args.get("version") is None:
        raise RefusGeste(
            websocket_api.ERR_INVALID_FORMAT,
            "version : required with confirm (take it from the preview)",
        )
    return int(args["version"])


def resoudre_pour(appel: Appel, refs: Sequence[str]) -> tuple[list[str], str | None]:
    """``for`` : des membres (prénoms ou ids) ou un groupe (nom ou id).

    Un nom porté à la fois par un membre et par un groupe est ambigu : refus
    avec les deux choix (« membre Enfant 1 (...) ; groupe Enfant 1 (...) »), sauf si
    c'est l'identifiant exact de l'un d'eux seulement (un groupe et un membre
    peuvent avoir le même identifiant).
    """
    manager, textes = appel.manager, appel.textes
    membres: list[str] = []
    groupes: list[str] = []
    for ref in refs:
        membre_id = groupe_id = None
        inconnu: ReferenceInconnue | None = None
        with contextlib.suppress(ReferenceInconnue):
            membre_id = noms.membre(manager, textes, ref, "for")
        try:
            groupe_id = noms.groupe(manager, textes, ref, "for")
        except ReferenceInconnue as err:
            inconnu = err
        if membre_id is not None and groupe_id is not None:
            if ref == membre_id and ref != groupe_id:
                groupe_id = None
            elif ref == groupe_id and ref != membre_id:
                membre_id = None
            else:
                raise RefusGeste(
                    websocket_api.ERR_INVALID_FORMAT,
                    textes.ambigu(
                        "for",
                        ref,
                        [
                            noms.decrire_membre(
                                manager, textes, manager.membre(membre_id)
                            ),
                            noms.decrire_groupe(
                                manager, textes, manager.groupe(groupe_id)
                            ),
                        ],
                    ),
                )
        if membre_id is not None:
            membres.append(membre_id)
        elif groupe_id is not None:
            groupes.append(groupe_id)
        else:
            assert inconnu is not None
            raise inconnu
    if groupes and (membres or len(set(groupes)) > 1):
        raise RefusGeste(
            websocket_api.ERR_INVALID_FORMAT,
            "for : un seul groupe, ou des membres, pas les deux.",
        )
    return list(dict.fromkeys(membres)), (groupes[0] if groupes else None)


def cible_assistant(
    appel: Appel, ticket_id: str, *, archive_permis: bool = False
) -> Ticket:
    """Ticket visé par un geste d'écriture, avant toute préparation.

    Une envie (``envie`` non vide) se traite dans le panneau, quel que soit
    le réglage « Étoiles et envies » : la sortir d'Idées débiterait ses
    étoiles, l'archiver les rendrait (``conflict``). Un ticket qu'un
    assistant ne voit pas (archivé depuis plus de 30 jours) est introuvable.
    Puis les contrôles de ``cible`` (archivé, sauf ``archive_permis``).
    """
    ticket = appel.manager.ticket(ticket_id)
    if ticket.envie is not None:
        raise RefusGeste(ERR_CONFLICT, appel.textes.envie_panneau)
    if not visible(ticket, appel.vue, archives=True):
        raise ElementIntrouvable("ticket", ticket_id)
    return cible(appel.manager, ticket_id, None, archive_permis=archive_permis)


def empreinte(tickets: Sequence[Ticket]) -> str:
    """Empreinte d'un lot : l'ensemble de ses identifiants, pas leur nombre."""
    ids = "\n".join(sorted(t.id for t in tickets))
    return hashlib.sha256(ids.encode()).hexdigest()[:16]


def a_archiver(appel: Appel, jours: int) -> list[Ticket]:
    """Tickets faits depuis ``jours`` jours, sans les envies (panneau)."""
    return [
        t
        for t in tickets_a_archiver(appel.manager, dt_util.utcnow(), jours)
        if t.envie is None
    ]


def _echeance(date_: str | None, heure: str | None) -> dict[str, Any] | None:
    """Échéance ``{date, heure}`` validée (même lecture que le modèle)."""
    if date_ is None or date_ == "":
        if heure:
            raise RefusGeste(
                websocket_api.ERR_INVALID_FORMAT,
                "due_time : une heure demande une date (due_date).",
            )
        return None
    brut = {"date": date_, "heure": heure or None}
    Echeance.lire(brut, "due_date")
    return brut


def _montrer_echeance(vue: Vue, brut: dict[str, Any] | None) -> dict[str, Any] | None:
    """Échéance d'un aperçu : date, jour en toutes lettres, heure."""
    if brut is None:
        return None
    echeance = Echeance.lire(brut)
    assert echeance is not None
    return {
        **vue.jour(echeance.date),
        "heure": None if echeance.heure is None else echeance.heure.strftime("%H:%M"),
    }


def etoile_en_jeu(appel: Appel, ticket: Ticket, statut: Statut) -> str | None:
    """« +1 étoile pour Enfant 1 » au passage en Fait (règle de P3-g, geste d'un
    parent : l'étoile est validée tout de suite). Rien quand « Étoiles et
    envies » n'est pas partagé (Q3 prime) ou que les étoiles sont en pause."""
    if (
        not appel.etoiles
        or not appel.manager.reglages().etoiles_actives
        or statut != Statut.FAIT
        or ticket.statut == Statut.FAIT
        or ticket.nature != Nature.COUP_DE_MAIN
        or ticket.envie is not None
    ):
        return None
    membres = {m.id: m for m in appel.manager.membres()}
    enfants = [
        membres[i].prenom
        for i in ticket.assignes
        if i in membres and membres[i].role == Role.ENFANT and not membres[i].archive
    ]
    return appel.textes.etoile(enfants) if enfants else None


class Creer(GesteKanban):
    """Ajouter une tâche (ou une idée, pour un satellite sans compte)."""

    nom = "creer"
    titre = "Add a task"
    ecriture = True

    def __init__(self, api: Any, *, reduit: bool = False) -> None:
        """``reduit`` : schéma d'un appel sans compte (repli Q8)."""
        self.reduit = reduit
        super().__init__(api)

    def decrire(self) -> str:
        """Description pour le modèle."""
        if self.reduit:
            return (
                "Suggest an idea for the family Kanban (it goes to the Ideas "
                f"column for a parent to approve). {_CONFIRM_TEXTE}."
            )
        return (
            "Add a task to the family Kanban. 'project': name (default: the "
            "first active project, shown in the preview). 'for': first names, "
            "or one group name. 'due_date': YYYY-MM-DD; 'due_time': HH:MM. "
            f"'column': idea or todo (default todo). {_CONFIRM_TEXTE}."
        )

    def schema(self) -> dict[Any, Any]:
        """Paramètres (réduits pour un satellite)."""
        schema: dict[Any, Any] = {
            p.Required("title", description="Task title"): _TITRE,
            p.Optional("project", description="Project name or id"): _REF,
            p.Optional("description"): _DESCRIPTION,
        }
        if not self.reduit:
            schema.update(
                {
                    p.Optional("for", description="First names or a group"): _POUR,
                    p.Optional("due_date", description="YYYY-MM-DD"): _DATE,
                    p.Optional("due_time", description="HH:MM"): _HEURE,
                    p.Optional("priority"): p.In(list(PRIORITES)),
                    p.Optional("column"): p.In(["idea", "todo"]),
                }
            )
        return {**schema, **_confirmer()}

    async def executer(self, appel: Appel, args: dict[str, Any]) -> Issue:
        """Aperçu ou création."""
        manager, vue = appel.manager, appel.vue
        if "project" in args:
            projet = noms.projet(manager, appel.textes, args["project"], "project")
        else:
            actifs = [pr for pr in manager.projets() if not pr.archive]
            if not actifs:
                raise RefusGeste(ERR_CONFLICT, appel.textes.sans_projet)
            projet = actifs[0].id
        donnees: dict[str, Any] = {"titre": args["title"], "projet": projet}
        if "description" in args:
            donnees["description"] = args["description"]
        assignes: list[str] = []
        groupe: str | None = None
        if "for" in args:
            assignes, groupe = resoudre_pour(appel, args["for"])
            donnees["assignes"] = assignes
            donnees["groupe"] = groupe
        echeance = _echeance(args.get("due_date"), args.get("due_time"))
        if echeance is not None:
            donnees["echeance"] = echeance
        if "priority" in args:
            donnees["priorite"] = PRIORITES[args["priority"]].value
        statut = Statut.A_FAIRE
        if "column" in args:
            statut = COLONNES[args["column"]]
            donnees["statut"] = statut.value
        if appel.acteur.profil is not Profil.PARENT:
            statut = Statut.IDEE
        if not args.get("confirm"):
            return apercu(
                {
                    "tache": {
                        "texte_libre": {"titre": args["title"]},
                        "projet": vue.nom_projet(projet),
                        "colonne": vue.colonne(statut),
                        "assignes": vue.prenoms(assignes),
                        "groupe": vue.nom_groupe(groupe),
                        "echeance": _montrer_echeance(vue, echeance),
                        "priorite": args.get("priority", "normal"),
                    }
                },
                appel,
                lambda: preparer_creation(manager, appel.acteur, donnees),
                titre=args["title"],
            )
        champs = preparer_creation(manager, appel.acteur, donnees)
        ticket = await manager.async_creer_ticket(origine=appel.origine(), **champs)
        return Issue(
            donnees={"tache": resume(ticket, vue)},
            tickets=[ticket.id],
            titre=ticket.titre,
        )


class Deplacer(GesteKanban):
    """Changer une tâche de colonne."""

    nom = "deplacer"
    titre = "Move a task"
    ecriture = True

    def decrire(self) -> str:
        """Description pour le modèle."""
        return (
            "Move a task to another column (idea, todo, doing, waiting, done). "
            "'waiting' needs a 'reason' (and an optional 'follow_up' date, "
            "YYYY-MM-DD). The preview gives the task's version; confirming needs "
            f"it. {_CONFIRM_TEXTE}."
        )

    def schema(self) -> dict[Any, Any]:
        """Paramètres."""
        return {
            p.Required("ticket", description="Task id"): _REF,
            p.Required("column"): p.In(list(COLONNES)),
            p.Optional("reason", description="Why it waits"): p.All(
                str, p.Length(min=1, max=200)
            ),
            p.Optional("follow_up", description="YYYY-MM-DD"): _DATE,
            **_confirmer(version=True),
        }

    async def executer(self, appel: Appel, args: dict[str, Any]) -> Issue:
        """Aperçu ou déplacement."""
        manager, vue, acteur = appel.manager, appel.vue, appel.acteur
        statut = COLONNES[args["column"]]
        changements: dict[str, Any] = {"statut": statut.value}
        if statut == Statut.EN_ATTENTE:
            if not args.get("reason"):
                raise RefusGeste(
                    websocket_api.ERR_INVALID_FORMAT, appel.textes.motif_attente
                )
            changements["attente"] = {
                "motif": args["reason"],
                "relance_le": args.get("follow_up") or None,
            }
        attente = "attente" in changements
        if not args.get("confirm"):
            ticket = cible_assistant(appel, args["ticket"])
            donnees: dict[str, Any] = {
                "tache": resume(ticket, vue),
                "version": ticket.version,
                "vers": vue.colonne(statut),
            }
            if (etoile := etoile_en_jeu(appel, ticket, statut)) is not None:
                donnees["etoile"] = etoile
            return apercu(
                donnees,
                appel,
                lambda: preparer_deplacement(
                    manager, acteur, ticket.id, None, statut, attente
                ),
                tickets=[ticket.id],
                titre=ticket.titre,
            )
        cible_assistant(appel, args["ticket"], archive_permis=True)
        ticket = preparer_deplacement(
            manager, acteur, args["ticket"], _version(args), statut, attente
        )
        nouveau = await manager.async_modifier_ticket(
            ticket.id,
            version_attendue=ticket.version,
            origine=appel.origine(),
            **changements,
        )
        return Issue(
            donnees={"tache": resume(nouveau, vue)},
            tickets=[nouveau.id],
            titre=nouveau.titre,
        )


class Prendre(GesteKanban):
    """« C'est moi » sur une tâche de groupe."""

    nom = "prendre"
    titre = "Take a group task"
    ecriture = True

    def decrire(self) -> str:
        """Description pour le modèle."""
        return (
            "Take a group task for the member who is speaking (they must belong "
            f"to the group). Confirming needs the version. {_CONFIRM_TEXTE}."
        )

    def schema(self) -> dict[Any, Any]:
        """Paramètres."""
        return {
            p.Required("ticket", description="Task id"): _REF,
            **_confirmer(version=True),
        }

    async def executer(self, appel: Appel, args: dict[str, Any]) -> Issue:
        """Aperçu ou prise."""
        manager, vue, acteur = appel.manager, appel.vue, appel.acteur
        if not args.get("confirm"):
            ticket = cible_assistant(appel, args["ticket"])
            return apercu(
                {
                    "tache": resume(ticket, vue),
                    "version": ticket.version,
                    "pour": appel.auteur,
                },
                appel,
                lambda: preparer_prise(manager, acteur, ticket.id, None),
                tickets=[ticket.id],
                titre=ticket.titre,
            )
        cible_assistant(appel, args["ticket"], archive_permis=True)
        ticket, membre_id = preparer_prise(
            manager, acteur, args["ticket"], _version(args)
        )
        nouveau = await manager.async_prendre_ticket(
            ticket.id,
            membre_id,
            version_attendue=ticket.version,
            origine=appel.origine(),
        )
        return Issue(
            donnees={"tache": resume(nouveau, vue)},
            tickets=[nouveau.id],
            titre=nouveau.titre,
        )


class Assigner(GesteKanban):
    """Assigner une tâche à des membres ou à un groupe."""

    nom = "assigner"
    titre = "Assign a task"
    ecriture = True

    def decrire(self) -> str:
        """Description pour le modèle."""
        return (
            "Assign a task to family members (first names) or to one group, "
            "replacing the current assignees. On a recurring task, this card "
            f"only. Confirming needs the version. {_CONFIRM_TEXTE}."
        )

    def schema(self) -> dict[Any, Any]:
        """Paramètres."""
        return {
            p.Required("ticket", description="Task id"): _REF,
            p.Required("for", description="First names or a group"): _POUR,
            **_confirmer(version=True),
        }

    async def executer(self, appel: Appel, args: dict[str, Any]) -> Issue:
        """Aperçu ou assignation."""
        manager, vue, acteur = appel.manager, appel.vue, appel.acteur
        assignes, groupe = resoudre_pour(appel, args["for"])
        if not args.get("confirm"):
            ticket = cible_assistant(appel, args["ticket"])
            return apercu(
                {
                    "tache": resume(ticket, vue),
                    "version": ticket.version,
                    "avant": {
                        "assignes": vue.prenoms(ticket.assignes),
                        "groupe": vue.nom_groupe(ticket.groupe),
                    },
                    "apres": {
                        "assignes": vue.prenoms(assignes),
                        "groupe": vue.nom_groupe(groupe),
                    },
                },
                appel,
                lambda: preparer_assignation(manager, acteur, ticket.id, None),
                tickets=[ticket.id],
                titre=ticket.titre,
            )
        cible_assistant(appel, args["ticket"], archive_permis=True)
        ticket = preparer_assignation(manager, acteur, args["ticket"], _version(args))
        nouveau = await manager.async_modifier_ticket(
            ticket.id,
            version_attendue=ticket.version,
            origine=appel.origine(),
            assignes=assignes,
            groupe=groupe,
        )
        return Issue(
            donnees={"tache": resume(nouveau, vue)},
            tickets=[nouveau.id],
            titre=nouveau.titre,
        )


_CHAMPS_MODIFIER: Final = (
    "title",
    "due_date",
    "due_time",
    "priority",
    "project",
    "description",
)


class Modifier(GesteKanban):
    """Changer le titre, l'échéance, la priorité, le projet ou la description."""

    nom = "modifier"
    titre = "Edit a task"
    ecriture = True

    def decrire(self) -> str:
        """Description pour le modèle."""
        return (
            "Change a task: at least one of title, due_date (YYYY-MM-DD, or null "
            "to remove it), due_time (HH:MM), priority, project, description. "
            "The preview shows before and after. Confirming needs the version. "
            f"{_CONFIRM_TEXTE}."
        )

    def schema(self) -> dict[Any, Any]:
        """Paramètres."""
        return {
            p.Required("ticket", description="Task id"): _REF,
            p.Optional("title"): _TITRE,
            p.Optional("due_date", description="YYYY-MM-DD or null"): _DATE,
            p.Optional("due_time", description="HH:MM"): _HEURE,
            p.Optional("priority"): p.In(list(PRIORITES)),
            p.Optional("project", description="Project name or id"): _REF,
            p.Optional("description"): _DESCRIPTION,
            **_confirmer(version=True),
        }

    def _changements(
        self, appel: Appel, ticket: Ticket, args: dict[str, Any]
    ) -> dict[str, Any]:
        """Champs du ticket à écrire."""
        changements: dict[str, Any] = {}
        if "title" in args:
            changements["titre"] = args["title"]
        if "due_date" in args:
            changements["echeance"] = _echeance(args["due_date"], args.get("due_time"))
        elif "due_time" in args:
            if ticket.echeance is None:
                raise RefusGeste(
                    websocket_api.ERR_INVALID_FORMAT,
                    "due_time : une heure demande une date (due_date).",
                )
            changements["echeance"] = _echeance(
                ticket.echeance.date.isoformat(), args["due_time"]
            )
        if "priority" in args:
            changements["priorite"] = PRIORITES[args["priority"]].value
        if "project" in args:
            changements["projet"] = noms.projet(
                appel.manager, appel.textes, args["project"], "project"
            )
        if "description" in args:
            changements["description"] = args["description"]
        return changements

    @staticmethod
    def _montrer(vue: Vue, cle: str, valeur: Any) -> Any:
        if cle == "echeance":
            return _montrer_echeance(vue, valeur)
        if cle == "projet":
            return vue.nom_projet(valeur)
        if cle == "priorite":
            return next(c for c, pr in PRIORITES.items() if pr.value == valeur)
        return valeur

    async def executer(self, appel: Appel, args: dict[str, Any]) -> Issue:
        """Aperçu ou modification."""
        manager, vue, acteur = appel.manager, appel.vue, appel.acteur
        if not any(cle in args for cle in _CHAMPS_MODIFIER):
            raise RefusGeste(websocket_api.ERR_INVALID_FORMAT, appel.textes.aucun_champ)
        if not args.get("confirm"):
            ticket = cible_assistant(appel, args["ticket"])
            changements = self._changements(appel, ticket, args)
            actuel = ticket.as_dict()
            return apercu(
                {
                    "tache": resume(ticket, vue),
                    "version": ticket.version,
                    "avant": {
                        cle: self._montrer(vue, cle, actuel.get(cle))
                        for cle in changements
                    },
                    "apres": {
                        cle: self._montrer(vue, cle, valeur)
                        for cle, valeur in changements.items()
                    },
                },
                appel,
                lambda: preparer_modification(manager, acteur, ticket.id, None),
                tickets=[ticket.id],
                titre=ticket.titre,
            )
        cible_assistant(appel, args["ticket"], archive_permis=True)
        ticket = preparer_modification(manager, acteur, args["ticket"], _version(args))
        changements = self._changements(appel, ticket, args)
        nouveau = await manager.async_modifier_ticket(
            ticket.id,
            version_attendue=ticket.version,
            origine=appel.origine(),
            **changements,
        )
        return Issue(
            donnees={"tache": resume(nouveau, vue)},
            tickets=[nouveau.id],
            titre=nouveau.titre,
        )


class Noter(GesteKanban):
    """Ajouter une note en fin de description (repli Q5)."""

    nom = "noter"
    titre = "Add a note"
    ecriture = True

    def decrire(self) -> str:
        """Description pour le modèle."""
        return (
            "Add a short note (up to 280 characters) at the end of a task's "
            "description, dated and signed with the speaker's first name. "
            f"{_CONFIRM_TEXTE}."
        )

    def schema(self) -> dict[Any, Any]:
        """Paramètres."""
        return {
            p.Required("ticket", description="Task id"): _REF,
            p.Required("note"): p.All(str, p.Length(min=1, max=NOTE_MAX)),
            **_confirmer(),
        }

    @staticmethod
    def _description(appel: Appel, ticket: Ticket, note: str) -> tuple[str, str]:
        """Ligne ajoutée et nouvelle description (refus si elle déborde)."""
        ligne = appel.textes.ligne_note(appel.vue.aujourd_hui, appel.auteur, note)
        description = (
            f"{ticket.description}\n\n{ligne}" if ticket.description else ligne
        )
        if len(description) > DESCRIPTION_MAX:
            raise RefusGeste(
                websocket_api.ERR_INVALID_FORMAT, appel.textes.description_pleine
            )
        return ligne, description

    async def executer(self, appel: Appel, args: dict[str, Any]) -> Issue:
        """Aperçu ou note."""
        manager, vue, acteur = appel.manager, appel.vue, appel.acteur
        if not args.get("confirm"):
            ticket = cible_assistant(appel, args["ticket"])
            ligne = appel.textes.ligne_note(vue.aujourd_hui, appel.auteur, args["note"])

            def preparer() -> None:
                preparer_modification(manager, acteur, ticket.id, None)
                self._description(appel, ticket, args["note"])

            return apercu(
                {"tache": resume(ticket, vue), "ajout": ligne},
                appel,
                preparer,
                tickets=[ticket.id],
                titre=ticket.titre,
            )
        cible_assistant(appel, args["ticket"], archive_permis=True)
        ticket = preparer_modification(manager, acteur, args["ticket"], None)
        _, description = self._description(appel, ticket, args["note"])
        nouveau = await manager.async_modifier_ticket(
            ticket.id,
            version_attendue=ticket.version,
            origine=appel.origine(),
            description=description,
        )
        return Issue(
            donnees={"tache": resume(nouveau, vue)},
            tickets=[nouveau.id],
            titre=nouveau.titre,
        )


class Archiver(GesteKanban):
    """Archiver une tâche, ou les tâches faites depuis N jours."""

    nom = "archiver"
    titre = "Archive tasks"
    ecriture = True
    destructif = True

    def decrire(self) -> str:
        """Description pour le modèle."""
        return (
            "Archive one task ('ticket'), or every task done for at least "
            "'done_since_days' days (0 to 365; 0: all done tasks). Archived "
            "tasks leave the board but a parent can bring them back in the "
            "panel. For a batch, the preview gives the list, its count and its "
            "fingerprint; confirming needs fingerprint. Wishes are never "
            f"archived here. {_CONFIRM_TEXTE}."
        )

    def schema(self) -> dict[Any, Any]:
        """Paramètres."""
        return {
            p.Exclusive("ticket", "cible", description="Task id"): _REF,
            p.Exclusive("done_since_days", "cible"): p.All(
                int, p.Range(min=0, max=ARCHIVER_JOURS_MAX)
            ),
            p.Optional("expected_count", description="Count from the preview"): p.All(
                int, p.Range(min=0)
            ),
            p.Optional(
                "fingerprint", description="Fingerprint from the preview"
            ): p.All(str, p.Length(min=1, max=64)),
            **_confirmer(),
        }

    async def executer(self, appel: Appel, args: dict[str, Any]) -> Issue:
        """Aperçu ou archivage."""
        if "ticket" in args:
            return await self._une(appel, args)
        if "done_since_days" not in args:
            raise RefusGeste(
                websocket_api.ERR_INVALID_FORMAT,
                "ticket ou done_since_days : l'un des deux est obligatoire.",
            )
        return await self._lot(appel, args)

    async def _une(self, appel: Appel, args: dict[str, Any]) -> Issue:
        manager, vue, acteur = appel.manager, appel.vue, appel.acteur

        def preparer() -> Ticket:
            ticket = preparer_archivage(manager, acteur, args["ticket"], None)
            if ticket.archive_le is not None:
                raise ConflitEtat("Ce ticket est archivé.")
            return ticket

        if not args.get("confirm"):
            ticket = cible_assistant(appel, args["ticket"], archive_permis=True)
            return apercu(
                {"taches": [resume(ticket, vue)], "nombre": 1},
                appel,
                preparer,
                tickets=[ticket.id],
                titre=ticket.titre,
            )
        cible_assistant(appel, args["ticket"], archive_permis=True)
        ticket = preparer()
        nouveau = await manager.async_archiver_ticket(
            ticket.id,
            True,
            version_attendue=ticket.version,
            origine=appel.origine(),
        )
        return Issue(
            donnees={"nombre": 1, "taches": [resume(nouveau, vue)]},
            tickets=[nouveau.id],
            titre=nouveau.titre,
        )

    async def _lot(self, appel: Appel, args: dict[str, Any]) -> Issue:
        manager, vue, acteur = appel.manager, appel.vue, appel.acteur
        jours = args["done_since_days"]
        if not args.get("confirm"):
            tickets = a_archiver(appel, jours)
            return apercu(
                {
                    "taches": [resume(t, vue) for t in tickets[:TACHES_MAX]],
                    "nombre": len(tickets),
                    "tronque": len(tickets) > TACHES_MAX,
                    "empreinte": empreinte(tickets),
                },
                appel,
                lambda: verifier_parent(acteur, "archiver"),
                tickets=[t.id for t in tickets],
            )
        verifier_parent(acteur, "archiver")
        tickets = a_archiver(appel, jours)
        if args.get("fingerprint") is None:
            raise RefusGeste(
                websocket_api.ERR_INVALID_FORMAT,
                "fingerprint : required with confirm (take it from the preview)",
            )
        # Même ensemble de tâches que l'aperçu, pas seulement le même nombre.
        if args["fingerprint"] != empreinte(tickets) or args.get(
            "expected_count", len(tickets)
        ) != len(tickets):
            raise RefusGeste(ERR_VERSION_CONFLICT, appel.textes.lot_change)
        if not tickets:
            return Issue(donnees={"nombre": 0, "taches": []})
        archives = await manager.async_archiver_tickets(
            [t.id for t in tickets], origine=appel.origine()
        )
        return Issue(
            donnees={"nombre": len(archives)},
            tickets=[t.id for t in archives],
            titre=archives[0].titre if len(archives) == 1 else None,
        )


GESTES_ECRITURE: Final = (Creer, Deplacer, Prendre, Assigner, Modifier, Noter, Archiver)
