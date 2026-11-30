"""Gestionnaire des données du Kanban familial.

C'est l'API Python interne qu'appellent l'API WebSocket (d03) et
qu'appelleront les actions (P2). Chaque écriture :
1. valide tout (types, règles croisées, références entre collections, version
   attendue d'un ticket) ;
2. applique le changement en mémoire ;
3. publie le lot de changements (``_publier``, point unique de publication) ;
4. réécrit le fichier de stockage.

**Invariant de concurrence.** Aucun ``await`` ne sépare le premier contrôle de
l'application en mémoire et de ``_publier`` : la seule attente est
``await self._async_sauver()``, à la fin. Une erreur laisse donc l'état
intact, deux commandes concurrentes ne peuvent pas s'entrelacer, et l'ordre des
publications est celui des applications (les versions croissent toujours).
L'API WebSocket contrôle les droits dans le même tour de boucle, juste avant
d'appeler ces méthodes.

Les objets renvoyés sont immuables (dataclasses gelées) : on les modifie en
passant par les méthodes ``async_modifier_*``.
"""

from __future__ import annotations

import asyncio
from collections.abc import Callable, Iterable, Mapping
import contextlib
import dataclasses
from datetime import datetime
import logging
from typing import Any, Protocol
import uuid

from homeassistant.core import HomeAssistant, callback
from homeassistant.util import dt as dt_util, slugify

from .changements import Action, Changement, Collection, Origine, Publication
from .const import (
    GROUPES_PAR_DEFAUT,
    NATURES_PROJETS_PAR_DEFAUT,
    PROJETS_PAR_DEFAUT,
    PROTOCOLE_WS,
    REGLAGES_PAR_DEFAUT,
    Nature,
    RegleAuto,
    Role,
    Statut,
    TypeFin,
)
from .exceptions import (
    ConflitEtat,
    ConflitReference,
    ConflitVersion,
    ElementIntrouvable,
    ErreurValidation,
)
from .models import (
    FinRecurrence,
    Groupe,
    Membre,
    Projet,
    Reglages,
    RegleRecurrence,
    Ticket,
    valider_rrule,
)
from .storage import KanbanStore

_LOGGER = logging.getLogger(__name__)

# Attente maximale des sauvegardes en cours au déchargement (secondes), comme
# HA pour les tâches d'une entrée.
DELAI_SAUVEGARDES = 10.0

type SurPublication = Callable[[Publication], None]
type SurFin = Callable[[], None]


@dataclasses.dataclass(eq=False, slots=True)
class _Ecouteur:
    """Écouteur enregistré par ``ecouter`` (comparé par identité)."""

    sur_publication: SurPublication
    sur_fin: SurFin | None


class _AvecId(Protocol):
    @property
    def id(self) -> str: ...


_IDS_GROUPES_PAR_DEFAUT_ORDONNES = tuple(ident for ident, _, _ in GROUPES_PAR_DEFAUT)
_IDS_GROUPES_PAR_DEFAUT = frozenset(_IDS_GROUPES_PAR_DEFAUT_ORDONNES)

# Champs modifiables de l'extérieur. Les champs gérés par l'intégration (id,
# cree_par, cree_le, maj_le, fait_le, version, archive_le, pris_par,
# derniere_occurrence) n'y figurent pas.
_CHAMPS_MEMBRE = frozenset(
    {
        "prenom",
        "role",
        "couleur",
        "avatar",
        "person",
        "utilisateur_id",
        "notifications_coupees",
    }
)
_CHAMPS_GROUPE = frozenset({"nom", "membres"})
_CHAMPS_PROJET = frozenset({"nom", "icone", "couleur", "archive", "nature_par_defaut"})
_CHAMPS_TICKET = frozenset(
    {
        "titre",
        "description",
        "projet",
        "statut",
        "assignes",
        "groupe",
        "priorite",
        "echeance",
        "etiquettes",
        "attente",
        "ordre",
        "recurrence_id",
        "occurrence",
        "picto",
        "nature",
    }
)
# cree_par et cree_par_systeme (P2-b) sont posés par droits.verifier_creation,
# jamais par un client (absents des schémas WebSocket et des actions).
_CHAMPS_CREATION_TICKET = (_CHAMPS_TICKET - {"titre", "projet"}) | {
    "cree_par",
    "cree_par_systeme",
}
# Champs dont le changement efface pris_par : le ticket n'est plus celui que
# le membre a pris lui-même (décision Q2 du 28/11/2026).
_CHAMPS_EFFACANT_PRISE = frozenset({"assignes", "groupe"})
_CHAMPS_RECURRENCE = frozenset(
    {"regle", "debut", "base", "qui", "fin", "modele", "active"}
)
_CHAMPS_REGLAGES = frozenset(REGLAGES_PAR_DEFAUT)


def _verifier_champs(changements: Mapping[str, Any], permis: frozenset[str]) -> None:
    inconnus = sorted(set(changements) - permis)
    if inconnus:
        raise ErreurValidation(
            f"champ(s) inconnu(s) ou non modifiable(s) : {', '.join(inconnus)}",
            inconnus[0],
        )


def _en_dict(valeur: Any) -> Any:
    """Forme JSON d'un sous-objet passé en dataclass, sinon la valeur telle quelle."""
    if hasattr(valeur, "as_dict"):
        return valeur.as_dict()
    return valeur


class KanbanManager:
    """Tient les données en mémoire et les écrit dans le Store."""

    def __init__(self, hass: HomeAssistant, store: KanbanStore) -> None:
        """Prépare un gestionnaire vide ; appeler ``async_load`` ensuite."""
        self.hass = hass
        self._store = store
        self._membres: dict[str, Membre] = {}
        self._groupes: dict[str, Groupe] = {}
        self._projets: dict[str, Projet] = {}
        self._tickets: dict[str, Ticket] = {}
        self._recurrences: dict[str, RegleRecurrence] = {}
        self._reglages = Reglages()
        self._ecouteurs: list[_Ecouteur] = []
        self._sauvegardes: set[asyncio.Task[None]] = set()

    # ------------------------------------------------------------------
    # Publication des changements (point unique, pour d03 et P2)
    # ------------------------------------------------------------------

    @callback
    def ecouter(
        self, sur_publication: SurPublication, sur_fin: SurFin | None = None
    ) -> Callable[[], None]:
        """Enregistre un écouteur ; renvoie sa fonction de retrait (idempotente).

        ``sur_publication`` reçoit chaque ``Publication``, de façon synchrone,
        juste après l'application en mémoire. ``sur_fin`` est appelée par
        ``fermer`` (déchargement de l'entrée).
        """
        ecouteur = _Ecouteur(sur_publication, sur_fin)
        self._ecouteurs.append(ecouteur)

        @callback
        def retirer() -> None:
            with contextlib.suppress(ValueError):
                self._ecouteurs.remove(ecouteur)

        return retirer

    @callback
    def fermer(self) -> None:
        """Prévient chaque écouteur de la fin (``sur_fin``) puis les retire tous."""
        ecouteurs, self._ecouteurs = self._ecouteurs, []
        for ecouteur in ecouteurs:
            if ecouteur.sur_fin is None:
                continue
            try:
                ecouteur.sur_fin()
            except Exception:
                _LOGGER.exception("Erreur d'un écouteur du Kanban à la fermeture")

    @property
    def nb_ecouteurs(self) -> int:
        """Nombre d'écouteurs enregistrés (tests de fuite)."""
        return len(self._ecouteurs)

    @callback
    def _publier(
        self, changements: Iterable[Changement], origine: Origine | None
    ) -> None:
        """Seul endroit qui notifie les écouteurs.

        Appelé après l'application en mémoire et avant la sauvegarde. Un
        écouteur qui lève une exception n'empêche ni les autres ni l'écriture.
        """
        publication = Publication(changements=tuple(changements), origine=origine)
        for ecouteur in list(self._ecouteurs):
            try:
                ecouteur.sur_publication(publication)
            except Exception:
                _LOGGER.exception("Erreur d'un écouteur du Kanban")

    def _changements_groupes_par_defaut(self) -> list[Changement]:
        """Les groupes par défaut, dont les membres calculés viennent de changer.

        L'objet ``Groupe`` lui-même ne change pas : ses membres sont calculés
        à partir des rôles, pas stockés. ``avant`` vaut donc ``None`` (état
        antérieur non fourni) plutôt que le même objet, qui ferait croire à un
        changement nul. Les membres avant et après se lisent dans le
        changement du membre publié dans le même lot.
        """
        return [
            Changement(
                collection=Collection.GROUPE,
                action=Action.MODIFIE,
                id=ident,
                objet=self._groupes[ident],
                avant=None,
            )
            for ident in _IDS_GROUPES_PAR_DEFAUT_ORDONNES
            if ident in self._groupes
        ]

    # ------------------------------------------------------------------
    # Chargement et sauvegarde
    # ------------------------------------------------------------------

    async def async_load(self) -> None:
        """Charge le stockage, ou crée les données par défaut au premier démarrage."""
        donnees = await self._store.async_load()
        if donnees is None:
            self._initialiser()
            await self._async_sauver()
            return
        if self._charger(donnees):
            await self._async_sauver()

    def verifier_donnees(self, donnees: Any) -> None:
        """Lève ``ErreurValidation`` si les données ne peuvent pas être chargées.

        Utilisée par le Store avant de réécrire un fichier migré. À appeler sur
        un gestionnaire jetable : son état est remplacé.
        """
        self._charger(donnees)

    def _initialiser(self) -> None:
        """Groupes, projets et réglages par défaut."""
        self._membres = {}
        self._groupes = {
            ident: Groupe(id=ident, nom=nom, regle_auto=regle)
            for ident, nom, regle in GROUPES_PAR_DEFAUT
        }
        self._projets = {
            ident: Projet(
                id=ident,
                nom=nom,
                icone=icone,
                couleur=couleur,
                nature_par_defaut=NATURES_PROJETS_PAR_DEFAUT.get(
                    ident, Nature.COUP_DE_MAIN
                ),
            )
            for ident, nom, icone, couleur in PROJETS_PAR_DEFAUT
        }
        self._tickets = {}
        self._recurrences = {}
        self._reglages = Reglages()

    def _charger(self, donnees: Any) -> bool:
        """Lit les données et les normalise ; renvoie True si elles ont changé.

        Chaque objet passe par ``from_dict`` (types, formats, valeurs
        autorisées) et chaque clé doit être l'id de son objet ; une erreur à
        ce niveau lève ``ErreurValidation`` avant que l'état soit remplacé, et
        le fichier n'est pas réécrit. Les règles croisées (``valider``) et les
        références entre collections ne sont pas contrôlées ici : un état
        issu d'un nettoyage de références reste lisible.

        Normalisations : groupes par défaut et réglages manquants rétablis,
        RRULE remise sous forme canonique quand elle est valide (une RRULE
        invalide est gardée telle quelle).
        """
        if not isinstance(donnees, Mapping):
            raise ErreurValidation(
                f"stockage : objet attendu, reçu {type(donnees).__name__}", "stockage"
            )
        modifie = False

        def collection[T: _AvecId](cle: str, lire: Callable[[Any], T]) -> dict[str, T]:
            nonlocal modifie
            valeur = donnees.get(cle)
            if valeur is None:
                modifie = True
                return {}
            if not isinstance(valeur, Mapping):
                raise ErreurValidation(f"stockage : {cle} doit être un objet", cle)
            resultat: dict[str, T] = {}
            for ident, brut in valeur.items():
                objet = lire(brut)
                # La clé fait foi pour les références : elle doit être l'id.
                if objet.id != ident:
                    raise ErreurValidation(
                        f"stockage : {cle}.{ident} a l'id {objet.id!r}", cle
                    )
                resultat[ident] = objet
            return resultat

        membres = collection("membres", Membre.from_dict)
        groupes = collection("groupes", Groupe.from_dict)
        projets = collection("projets", Projet.from_dict)
        tickets = collection("tickets", Ticket.from_dict)
        recurrences = collection("recurrences", RegleRecurrence.from_dict)

        # Une RRULE valide écrite à la main (espaces, zéros de tête, ordre des
        # clés) est remise sous forme canonique ; une RRULE invalide reste
        # lisible et sera refusée à la prochaine modification de la règle.
        for ident, regle in list(recurrences.items()):
            try:
                canonique = valider_rrule(regle.regle, regle.base)
            except ErreurValidation:
                continue
            if canonique != regle.regle:
                recurrences[ident] = dataclasses.replace(regle, regle=canonique)
                modifie = True

        # Un groupe par défaut manquant est recréé avec son identifiant fixe ;
        # un groupe par défaut qui a perdu sa règle la retrouve (son nom, que
        # l'on peut changer, est gardé). Un groupe par défaut n'est jamais
        # archivé (P2-a, CL18) : un fichier modifié à la main est normalisé.
        for ident, nom, regle in GROUPES_PAR_DEFAUT:
            groupe = groupes.get(ident)
            if groupe is None:
                groupes[ident] = Groupe(id=ident, nom=nom, regle_auto=regle)
                modifie = True
            elif groupe.regle_auto != regle or groupe.membres or groupe.archive:
                groupes[ident] = Groupe(id=ident, nom=groupe.nom, regle_auto=regle)
                modifie = True

        # Une clé de réglage manquante prend sa valeur par défaut.
        brut = donnees.get("reglages")
        if not isinstance(brut, Mapping) or set(REGLAGES_PAR_DEFAUT) - set(brut):
            modifie = True
        reglages = Reglages.from_dict(brut if isinstance(brut, Mapping) else None)

        self._membres = membres
        self._groupes = groupes
        self._projets = projets
        self._tickets = tickets
        self._recurrences = recurrences
        self._reglages = reglages
        return modifie

    def _serialiser(self) -> dict[str, Any]:
        return {
            "membres": {i: m.as_dict() for i, m in self._membres.items()},
            "groupes": {i: g.as_dict() for i, g in self._groupes.items()},
            "projets": {i: p.as_dict() for i, p in self._projets.items()},
            "tickets": {i: t.as_dict() for i, t in self._tickets.items()},
            "recurrences": {i: r.as_dict() for i, r in self._recurrences.items()},
            "reglages": self._reglages.as_dict(),
        }

    async def _async_sauver(self) -> None:
        """Écrit l'état courant, dans une tâche gardée jusqu'à sa fin.

        Les données sont lues tout de suite (dans le même tour de boucle que
        l'écriture en mémoire). La tâche est protégée (``shield``) : si la
        commande qui l'attend est annulée, l'écriture va quand même au bout.
        ``async_attendre_sauvegardes`` l'attend au déchargement.
        """
        tache = self.hass.async_create_task(
            self._store.async_save(self._serialiser()),
            "kanban_familial : sauvegarde",
        )
        if not tache.done():
            self._sauvegardes.add(tache)
            tache.add_done_callback(self._sauvegardes.discard)
        await asyncio.shield(tache)

    async def async_attendre_sauvegardes(self) -> int:
        """Attend les sauvegardes en cours, au plus ``DELAI_SAUVEGARDES``.

        Appelée au déchargement : sans elle, un rechargement pourrait relire
        le fichier avant la fin d'une écriture et perdre le dernier changement.
        Renvoie le nombre de sauvegardes encore en cours après le délai (0 si
        toutes sont finies). Elles ne sont pas annulées : elles iront à leur
        terme.
        """
        if not self._sauvegardes:
            return 0
        _, restantes = await asyncio.wait(
            set(self._sauvegardes), timeout=DELAI_SAUVEGARDES
        )
        return len(restantes)

    # ------------------------------------------------------------------
    # Outils internes
    # ------------------------------------------------------------------

    @staticmethod
    def _maintenant() -> datetime:
        return dt_util.utcnow()

    @staticmethod
    def _slug_unique(nom: str, existants: Iterable[str]) -> str:
        """Slug du nom, suffixé _2, _3... en cas de collision."""
        pris = set(existants)
        base = slugify(nom) or "element"
        candidat, numero = base, 1
        while candidat in pris:
            numero += 1
            candidat = f"{base}_{numero}"
        return candidat

    @staticmethod
    def _obtenir[T](collection: dict[str, T], nom: str, ident: str) -> T:
        try:
            return collection[ident]
        except KeyError:
            raise ElementIntrouvable(nom, ident) from None

    def _verifier_membres_existent(self, idents: Iterable[str], champ: str) -> None:
        for ident in idents:
            if ident not in self._membres:
                raise ErreurValidation(f"{champ} : membre inconnu {ident}", champ)

    def _verifier_membres_actifs(
        self, idents: Iterable[str], champ: str, *, deja: Iterable[str] = ()
    ) -> None:
        """Lot P2-a : une référence **nouvelle** à un membre archivé est refusée.

        Les membres de ``deja`` (références existantes) ne sont pas contrôlés :
        un ticket ou un groupe qui pointe déjà vers un archivé reste modifiable.
        """
        anciens = set(deja)
        for ident in idents:
            membre = self._membres.get(ident)
            if membre is not None and membre.archive and ident not in anciens:
                raise ErreurValidation(
                    f"{champ} : {membre.prenom} est archivé ; réactivez-le d'abord.",
                    champ,
                )

    def _verifier_groupe_actif(
        self,
        groupe_id: str | None,
        *,
        ancien: str | None = None,
        champ: str = "groupe",
    ) -> None:
        """Lot P2-a : un nouveau ticket (ou règle) ne vise pas un groupe archivé."""
        if groupe_id is None or groupe_id == ancien:
            return
        groupe = self._groupes.get(groupe_id)
        if groupe is not None and groupe.archive:
            raise ErreurValidation(
                f"{champ} : {groupe.nom} est archivé ; réactivez-le d'abord.", champ
            )

    def _verifier_references_actives(
        self, ticket: Ticket, actuel: Ticket | None = None
    ) -> None:
        """Assignés ajoutés et groupe changé doivent être actifs (P2-a, 3.12)."""
        self._verifier_membres_actifs(
            ticket.assignes, "assignes", deja=actuel.assignes if actuel else ()
        )
        self._verifier_groupe_actif(
            ticket.groupe, ancien=actuel.groupe if actuel else None
        )

    def _ids_membres_pris(self) -> set[str]:
        """Ids de membre à ne pas attribuer : membres actuels et ``cree_par``.

        ``cree_par`` est gardé comme trace après la suppression d'un membre :
        redonner son id à un nouveau membre lui ferait hériter des tickets et
        des règles de l'ancien (et des droits qui en découleront en d03).
        """
        pris = set(self._membres)
        pris.update(t.cree_par for t in self._tickets.values() if t.cree_par)
        pris.update(r.cree_par for r in self._recurrences.values() if r.cree_par)
        return pris

    def _verifier_reference(
        self, collection: Mapping[str, Any], ident: str | None, champ: str
    ) -> None:
        if ident is not None and ident not in collection:
            raise ErreurValidation(f"{champ} : référence inconnue {ident}", champ)

    def _remplacer_ticket(self, ancien: Ticket, **changements: Any) -> Ticket:
        """Nouvelle version d'un ticket : ``version + 1`` et ``maj_le`` à jour.

        Un changement des assignés ou du groupe efface ``pris_par`` (Q2).
        """
        if _CHAMPS_EFFACANT_PRISE & changements.keys():
            changements.setdefault("pris_par", None)
        return dataclasses.replace(
            ancien,
            **{"maj_le": self._maintenant(), **changements},
            version=ancien.version + 1,
        )

    def _fin_de_colonne(self, statut: Statut, sauf: str | None = None) -> float:
        """Ordre juste après le dernier ticket actif de la colonne.

        Les tickets archivés, absents du tableau, ne repoussent pas la fin.
        """
        ordres = [
            t.ordre
            for t in self._tickets.values()
            if t.statut == statut and t.id != sauf and t.archive_le is None
        ]
        return max(ordres) + 1.0 if ordres else 1.0

    # ------------------------------------------------------------------
    # Lecture
    # ------------------------------------------------------------------

    def membres(self) -> list[Membre]:
        """Membres dans l'ordre d'insertion."""
        return list(self._membres.values())

    def membre(self, membre_id: str) -> Membre:
        """Un membre par son identifiant."""
        return self._obtenir(self._membres, "membre", membre_id)

    def membre_par_utilisateur(self, utilisateur_id: str) -> Membre | None:
        """Le membre lié à un utilisateur HA, s'il existe."""
        return next(
            (m for m in self._membres.values() if m.utilisateur_id == utilisateur_id),
            None,
        )

    def groupes(self) -> list[Groupe]:
        """Groupes dans l'ordre d'insertion (groupes par défaut en tête)."""
        return list(self._groupes.values())

    def groupe(self, groupe_id: str) -> Groupe:
        """Un groupe par son identifiant."""
        return self._obtenir(self._groupes, "groupe", groupe_id)

    def membres_du_groupe(self, groupe_id: str) -> list[Membre]:
        """Membres d'un groupe, calculés à partir du rôle pour les groupes par défaut."""
        return self._membres_de(self.groupe(groupe_id))

    def groupe_en_dict(self, groupe: Groupe) -> dict[str, Any]:
        """Forme JSON d'un groupe pour les clients, avec ses membres calculés."""
        return {**groupe.as_dict(), "membres": [m.id for m in self._membres_de(groupe)]}

    def _membres_de(self, groupe: Groupe) -> list[Membre]:
        """Membres calculés d'un groupe, sans les membres archivés (P2-a).

        Un groupe libre garde un membre archivé dans sa liste stockée (pour
        la réactivation), mais il n'en fait plus partie tant qu'il l'est.
        """
        if groupe.regle_auto is None:
            return [
                self._membres[i]
                for i in groupe.membres
                if i in self._membres and not self._membres[i].archive
            ]
        actifs = self.membres_actifs()
        if groupe.regle_auto == RegleAuto.TOUS:
            return actifs
        role = Role.PARENT if groupe.regle_auto == RegleAuto.PARENT else Role.ENFANT
        return [m for m in actifs if m.role == role]

    def membres_actifs(self) -> list[Membre]:
        """Membres non archivés, dans l'ordre d'insertion (entités, choix)."""
        return [m for m in self._membres.values() if not m.archive]

    def groupes_actifs(self) -> list[Groupe]:
        """Groupes non archivés, dans l'ordre d'insertion."""
        return [g for g in self._groupes.values() if not g.archive]

    def projets(self) -> list[Projet]:
        """Projets dans l'ordre d'insertion."""
        return list(self._projets.values())

    def projet(self, projet_id: str) -> Projet:
        """Un projet par son identifiant."""
        return self._obtenir(self._projets, "projet", projet_id)

    def tickets(self) -> list[Ticket]:
        """Tickets dans l'ordre d'insertion."""
        return list(self._tickets.values())

    def ticket(self, ticket_id: str) -> Ticket:
        """Un ticket par son identifiant."""
        return self._obtenir(self._tickets, "ticket", ticket_id)

    def tickets_actifs(self) -> list[Ticket]:
        """Tickets non archivés, dans l'ordre d'insertion."""
        return [t for t in self._tickets.values() if t.archive_le is None]

    def instantane(self) -> dict[str, Any]:
        """État complet du tableau pour les clients (forme JSON).

        Projets archivés compris, tickets archivés exclus, groupes avec leurs
        membres calculés. L'API WebSocket y ajoute ``moi``.
        """
        return {
            "protocole": PROTOCOLE_WS,
            "reglages": self._reglages.as_dict(),
            "membres": [m.as_dict() for m in self._membres.values()],
            "groupes": [self.groupe_en_dict(g) for g in self._groupes.values()],
            "projets": [p.as_dict() for p in self._projets.values()],
            "tickets": [t.as_dict() for t in self.tickets_actifs()],
        }

    def recurrences(self) -> list[RegleRecurrence]:
        """Règles de récurrence dans l'ordre d'insertion."""
        return list(self._recurrences.values())

    def recurrence(self, recurrence_id: str) -> RegleRecurrence:
        """Une règle de récurrence par son identifiant."""
        return self._obtenir(self._recurrences, "recurrence", recurrence_id)

    def reglages(self) -> Reglages:
        """Réglages courants."""
        return self._reglages

    # ------------------------------------------------------------------
    # Membres
    # ------------------------------------------------------------------

    def _verifier_membre(self, membre: Membre) -> None:
        membre.valider()
        if membre.utilisateur_id is not None and any(
            autre.utilisateur_id == membre.utilisateur_id and autre.id != membre.id
            for autre in self._membres.values()
        ):
            raise ErreurValidation(
                "utilisateur_id : cet utilisateur est déjà lié à un autre membre",
                "utilisateur_id",
            )

    async def async_creer_membre(
        self,
        prenom: str,
        role: Role | str,
        couleur: str,
        avatar: str | None = None,
        person: str | None = None,
        utilisateur_id: str | None = None,
        notifications_coupees: Iterable[str] | None = None,
        *,
        origine: Origine | None = None,
    ) -> Membre:
        """Ajoute un membre ; son id est le slug du prénom."""
        brouillon = Membre.from_dict(
            {
                "id": "_",
                "prenom": prenom,
                "role": role,
                "couleur": couleur,
                "avatar": avatar,
                "person": person,
                "utilisateur_id": utilisateur_id,
                "notifications_coupees": None
                if notifications_coupees is None
                else list(notifications_coupees),
            }
        )
        membre = dataclasses.replace(
            brouillon, id=self._slug_unique(brouillon.prenom, self._ids_membres_pris())
        )
        self._verifier_membre(membre)
        self._membres[membre.id] = membre
        self._publier(
            [
                Changement(
                    collection=Collection.MEMBRE,
                    action=Action.CREE,
                    id=membre.id,
                    objet=membre,
                ),
                *self._changements_groupes_par_defaut(),
            ],
            origine,
        )
        await self._async_sauver()
        return membre

    async def async_modifier_membre(
        self, membre_id: str, *, origine: Origine | None = None, **changements: Any
    ) -> Membre:
        """Modifie un membre ; son id ne change pas, même si le prénom change.

        Aucun nouveau lien de compte vers un membre archivé (CL15) : le compte
        deviendrait aussitôt lecteur, et un parent qui y lierait le sien ne
        pourrait plus revenir en arrière. Un lien existant reste toléré, et
        délier reste permis.
        """
        _verifier_champs(changements, _CHAMPS_MEMBRE)
        actuel = self.membre(membre_id)
        membre = Membre.from_dict({**actuel.as_dict(), **changements})
        if (
            actuel.archive
            and membre.utilisateur_id is not None
            and membre.utilisateur_id != actuel.utilisateur_id
        ):
            raise ErreurValidation(
                f"{actuel.prenom} est archivé : réactivez-le d'abord.",
                "utilisateur_id",
            )
        self._verifier_membre(membre)
        self._membres[membre_id] = membre
        lot = [
            Changement(
                collection=Collection.MEMBRE,
                action=Action.MODIFIE,
                id=membre_id,
                objet=membre,
                avant=actuel,
            )
        ]
        if membre.role != actuel.role:
            lot.extend(self._changements_groupes_par_defaut())
        self._publier(lot, origine)
        await self._async_sauver()
        return membre

    def _references_membre(self, membre_id: str) -> tuple[int, int, int]:
        """Tickets (dont archivés) et règles où le membre apparaît.

        Assigné, ``pris_par`` ou ``cree_par`` d'un ticket, archivé compris ;
        membre de la rotation ou ``cree_par`` d'une règle.
        """
        tickets = [
            t
            for t in self._tickets.values()
            if membre_id in t.assignes or membre_id in (t.pris_par, t.cree_par)
        ]
        regles = sum(
            1
            for r in self._recurrences.values()
            if membre_id in r.qui.membres or r.cree_par == membre_id
        )
        archives = sum(1 for t in tickets if t.archive_le is not None)
        return len(tickets), archives, regles

    async def async_supprimer_membre(
        self, membre_id: str, *, origine: Origine | None = None
    ) -> None:
        """Supprime un membre sans historique et le retire des groupes libres.

        Refus (``ConflitReference``) si le membre apparaît dans un ticket,
        archivé compris, ou dans une règle de récurrence : son historique
        serait faux (lot P1-d, section 7). Son id reste réservé
        (``_ids_membres_pris``).
        """
        actuel = self.membre(membre_id)
        nb_tickets, nb_archives, nb_regles = self._references_membre(membre_id)
        if nb_tickets or nb_regles:
            raise ConflitReference(
                f"Impossible de supprimer {actuel.prenom} : il apparaît dans "
                f"{nb_tickets} ticket(s), dont {nb_archives} archivé(s), et "
                f"{nb_regles} règle(s) de récurrence. Son historique serait perdu. "
                "Archivez-le plutôt."
            )
        lot: list[Changement] = [
            Changement(
                collection=Collection.MEMBRE,
                action=Action.SUPPRIME,
                id=membre_id,
                avant=actuel,
            )
        ]
        for groupe in list(self._groupes.values()):
            if membre_id in groupe.membres:
                nouveau_groupe = dataclasses.replace(
                    groupe, membres=tuple(i for i in groupe.membres if i != membre_id)
                )
                self._groupes[groupe.id] = nouveau_groupe
                lot.append(
                    Changement(
                        collection=Collection.GROUPE,
                        action=Action.MODIFIE,
                        id=groupe.id,
                        objet=nouveau_groupe,
                        avant=groupe,
                    )
                )
        del self._membres[membre_id]
        lot.extend(self._changements_groupes_par_defaut())
        self._publier(lot, origine)
        await self._async_sauver()

    def _tickets_ouverts(self, condition: Callable[[Ticket], bool]) -> list[Ticket]:
        """Tickets non archivés, pas encore faits, qui vérifient ``condition``.

        Ordre du tableau (colonne puis ordre), pour citer les titres.
        """
        rang = {s: i for i, s in enumerate(Statut)}
        return sorted(
            (
                t
                for t in self._tickets.values()
                if t.archive_le is None and t.statut != Statut.FAIT and condition(t)
            ),
            key=lambda t: (rang[t.statut], t.ordre, t.cree_le, t.id),
        )

    @staticmethod
    def _titres_cites(tickets: list[Ticket]) -> str:
        """Au plus trois titres entre parenthèses, pour un message de refus."""
        if not tickets:
            return ""
        titres = ", ".join(t.titre for t in tickets[:3])
        suite = ", …" if len(tickets) > 3 else ""
        return f" ({titres}{suite})"

    async def async_archiver_membre(
        self, membre_id: str, archive: bool = True, *, origine: Origine | None = None
    ) -> Membre:
        """Archive ou réactive un membre (lot P2-a, 3.12).

        L'archivage est refusé (``ConflitReference``) tant que le membre est
        assigné à un ticket ouvert (idée, à faire, en cours, en attente, non
        archivé) ou fait partie de la rotation d'une règle active : on ne
        change pas des tickets en silence. Les tickets faits ou archivés, les
        règles inactives et ``cree_par`` ne bloquent pas. La réactivation est
        toujours permise. Archiver un membre archivé, ou réactiver un membre
        actif, lève ``ConflitEtat``.

        Publie le membre, les groupes par défaut (membres calculés) et chaque
        groupe libre qui le contient (membres calculés changés, objet stocké
        inchangé : ``avant`` vaut None, comme pour les groupes par défaut).
        """
        actuel = self.membre(membre_id)
        if archive and actuel.archive:
            raise ConflitEtat("Ce membre est déjà archivé.")
        if not archive and not actuel.archive:
            raise ConflitEtat("Ce membre n'est pas archivé.")
        if archive:
            ouverts = self._tickets_ouverts(lambda t: membre_id in t.assignes)
            regles = sum(
                1
                for r in self._recurrences.values()
                if r.active and membre_id in r.qui.membres
            )
            if ouverts or regles:
                raise ConflitReference(
                    f"Impossible d'archiver {actuel.prenom} : "
                    f"{len(ouverts)} ticket(s) ouvert(s){self._titres_cites(ouverts)} "
                    f"et {regles} règle(s) active(s) le concernent encore. "
                    "Réassignez-les ou finissez-les d'abord."
                )
        membre = dataclasses.replace(actuel, archive=archive)
        self._membres[membre_id] = membre
        lot = [
            Changement(
                collection=Collection.MEMBRE,
                action=Action.ARCHIVE if archive else Action.DESARCHIVE,
                id=membre_id,
                objet=membre,
                avant=actuel,
            ),
            *self._changements_groupes_par_defaut(),
            *(
                Changement(
                    collection=Collection.GROUPE,
                    action=Action.MODIFIE,
                    id=groupe.id,
                    objet=groupe,
                    avant=None,
                )
                for groupe in self._groupes.values()
                if groupe.regle_auto is None and membre_id in groupe.membres
            ),
        ]
        self._publier(lot, origine)
        await self._async_sauver()
        return membre

    # ------------------------------------------------------------------
    # Groupes
    # ------------------------------------------------------------------

    async def async_creer_groupe(
        self,
        nom: str,
        membres: Iterable[str] | None = None,
        *,
        origine: Origine | None = None,
    ) -> Groupe:
        """Crée un groupe libre ; les doublons de membres sont retirés."""
        brouillon = Groupe.from_dict({"id": "_", "nom": nom, "membres": membres})
        groupe = dataclasses.replace(
            brouillon, id=self._slug_unique(brouillon.nom, self._groupes)
        )
        self._verifier_membres_existent(groupe.membres, "membres")
        self._verifier_membres_actifs(groupe.membres, "membres")
        self._groupes[groupe.id] = groupe
        self._publier(
            [
                Changement(
                    collection=Collection.GROUPE,
                    action=Action.CREE,
                    id=groupe.id,
                    objet=groupe,
                )
            ],
            origine,
        )
        await self._async_sauver()
        return groupe

    async def async_modifier_groupe(
        self, groupe_id: str, *, origine: Origine | None = None, **changements: Any
    ) -> Groupe:
        """Renomme un groupe ou change les membres d'un groupe libre.

        Lot P2-a : un membre archivé ne peut pas être ajouté, mais ceux qui
        sont déjà dans la liste stockée y restent (ajoutés à la fin s'ils
        manquent à la nouvelle liste) : le panneau ne les montre pas, et ils
        retrouvent leur place à la réactivation.
        """
        actuel = self.groupe(groupe_id)
        if actuel.regle_auto is not None and (
            "membres" in changements or "regle_auto" in changements
        ):
            raise ConflitReference(
                f"Le groupe par défaut {groupe_id} est calculé à partir du rôle : "
                "seul son nom peut changer"
            )
        _verifier_champs(changements, _CHAMPS_GROUPE)
        groupe = Groupe.from_dict({**actuel.as_dict(), **changements})
        self._verifier_membres_existent(groupe.membres, "membres")
        if "membres" in changements:
            self._verifier_membres_actifs(
                groupe.membres, "membres", deja=actuel.membres
            )
            gardes = tuple(
                i
                for i in actuel.membres
                if i not in groupe.membres
                and i in self._membres
                and self._membres[i].archive
            )
            if gardes:
                groupe = dataclasses.replace(groupe, membres=groupe.membres + gardes)
        self._groupes[groupe_id] = groupe
        self._publier(
            [
                Changement(
                    collection=Collection.GROUPE,
                    action=Action.MODIFIE,
                    id=groupe_id,
                    objet=groupe,
                    avant=actuel,
                )
            ],
            origine,
        )
        await self._async_sauver()
        return groupe

    async def async_supprimer_groupe(
        self, groupe_id: str, *, origine: Origine | None = None
    ) -> None:
        """Supprime un groupe libre qu'aucun ticket ni aucun modèle n'utilise.

        Les groupes par défaut ne se suppriment jamais. Un groupe libre
        référencé par un ticket (archivé compris) ou par le modèle d'une règle
        est refusé (``ConflitReference``) : on peut le renommer.
        """
        groupe = self.groupe(groupe_id)
        if groupe.regle_auto is not None or groupe_id in _IDS_GROUPES_PAR_DEFAUT:
            raise ConflitReference(
                f"Le groupe par défaut {groupe_id} ne peut pas être supprimé"
            )
        tickets = [t for t in self._tickets.values() if t.groupe == groupe_id]
        nb_regles = sum(
            1 for r in self._recurrences.values() if r.modele.groupe == groupe_id
        )
        if tickets or nb_regles:
            nb_archives = sum(1 for t in tickets if t.archive_le is not None)
            raise ConflitReference(
                f"Impossible de supprimer le groupe {groupe.nom} : "
                f"{len(tickets)} ticket(s), dont {nb_archives} archivé(s), et "
                f"{nb_regles} règle(s) l'utilisent. Son historique serait perdu. "
                "Archivez-le plutôt."
            )
        del self._groupes[groupe_id]
        self._publier(
            [
                Changement(
                    collection=Collection.GROUPE,
                    action=Action.SUPPRIME,
                    id=groupe_id,
                    avant=groupe,
                )
            ],
            origine,
        )
        await self._async_sauver()

    async def async_archiver_groupe(
        self, groupe_id: str, archive: bool = True, *, origine: Origine | None = None
    ) -> Groupe:
        """Archive ou réactive un groupe libre (lot P2-a, 3.13).

        Les groupes par défaut ne sont jamais archivés (``ConflitReference``).
        Un groupe libre utilisé par un ticket ouvert ou par le modèle d'une
        règle active est refusé (``ConflitReference``). Ses membres ne
        changent pas. La réactivation est toujours permise.
        """
        actuel = self.groupe(groupe_id)
        if actuel.regle_auto is not None or groupe_id in _IDS_GROUPES_PAR_DEFAUT:
            raise ConflitReference(
                f"Le groupe par défaut {actuel.nom} ne peut pas être archivé."
            )
        if archive and actuel.archive:
            raise ConflitEtat("Ce groupe est déjà archivé.")
        if not archive and not actuel.archive:
            raise ConflitEtat("Ce groupe n'est pas archivé.")
        if archive:
            ouverts = self._tickets_ouverts(lambda t: t.groupe == groupe_id)
            regles = sum(
                1
                for r in self._recurrences.values()
                if r.active and r.modele.groupe == groupe_id
            )
            if ouverts or regles:
                raise ConflitReference(
                    f"Impossible d'archiver le groupe {actuel.nom} : "
                    f"{len(ouverts)} ticket(s) ouvert(s){self._titres_cites(ouverts)} "
                    f"et {regles} règle(s) active(s) l'utilisent. Réassignez-les "
                    "d'abord."
                )
        groupe = dataclasses.replace(actuel, archive=archive)
        self._groupes[groupe_id] = groupe
        self._publier(
            [
                Changement(
                    collection=Collection.GROUPE,
                    action=Action.ARCHIVE if archive else Action.DESARCHIVE,
                    id=groupe_id,
                    objet=groupe,
                    avant=actuel,
                )
            ],
            origine,
        )
        await self._async_sauver()
        return groupe

    # ------------------------------------------------------------------
    # Projets
    # ------------------------------------------------------------------

    async def async_creer_projet(
        self,
        nom: str,
        icone: str,
        couleur: str,
        nature_par_defaut: Nature | str = Nature.COUP_DE_MAIN,
        *,
        origine: Origine | None = None,
    ) -> Projet:
        """Crée un projet ; son id est le slug du nom."""
        brouillon = Projet.from_dict(
            {
                "id": "_",
                "nom": nom,
                "icone": icone,
                "couleur": couleur,
                "nature_par_defaut": nature_par_defaut,
            }
        )
        projet = dataclasses.replace(
            brouillon, id=self._slug_unique(brouillon.nom, self._projets)
        )
        self._projets[projet.id] = projet
        self._publier(
            [
                Changement(
                    collection=Collection.PROJET,
                    action=Action.CREE,
                    id=projet.id,
                    objet=projet,
                )
            ],
            origine,
        )
        await self._async_sauver()
        return projet

    async def async_modifier_projet(
        self, projet_id: str, *, origine: Origine | None = None, **changements: Any
    ) -> Projet:
        """Modifie un projet, y compris son archivage ; son id ne change pas.

        Changer ``nature_par_defaut`` ne touche aucun ticket existant.
        """
        _verifier_champs(changements, _CHAMPS_PROJET)
        actuel = self.projet(projet_id)
        projet = Projet.from_dict({**actuel.as_dict(), **changements})
        self._projets[projet_id] = projet
        self._publier(
            [
                Changement(
                    collection=Collection.PROJET,
                    action=Action.MODIFIE,
                    id=projet_id,
                    objet=projet,
                    avant=actuel,
                )
            ],
            origine,
        )
        await self._async_sauver()
        return projet

    async def async_supprimer_projet(
        self, projet_id: str, *, origine: Origine | None = None
    ) -> None:
        """Supprime un projet qui n'est référencé par aucun ticket ni aucune règle."""
        actuel = self.projet(projet_id)
        nb_tickets = sum(1 for t in self._tickets.values() if t.projet == projet_id)
        nb_regles = sum(
            1 for r in self._recurrences.values() if r.modele.projet == projet_id
        )
        if nb_tickets or nb_regles:
            raise ConflitReference(
                f"Impossible de supprimer le projet {actuel.nom} : {nb_tickets} "
                f"ticket(s) et {nb_regles} règle(s) l'utilisent. Archivez-le plutôt."
            )
        del self._projets[projet_id]
        self._publier(
            [
                Changement(
                    collection=Collection.PROJET,
                    action=Action.SUPPRIME,
                    id=projet_id,
                    avant=actuel,
                )
            ],
            origine,
        )
        await self._async_sauver()

    # ------------------------------------------------------------------
    # Tickets
    # ------------------------------------------------------------------

    @staticmethod
    def _changement_ticket(
        action: Action, ticket: Ticket | None, avant: Ticket | None
    ) -> Changement:
        ident = ticket.id if ticket is not None else avant.id  # type: ignore[union-attr]
        return Changement(
            collection=Collection.TICKET,
            action=action,
            id=ident,
            objet=ticket,
            avant=avant,
        )

    def _verifier_ticket(self, ticket: Ticket) -> None:
        ticket.valider()
        self._verifier_reference(self._projets, ticket.projet, "projet")
        self._verifier_membres_existent(ticket.assignes, "assignes")
        self._verifier_reference(self._groupes, ticket.groupe, "groupe")
        self._verifier_reference(
            self._recurrences, ticket.recurrence_id, "recurrence_id"
        )

    def _verifier_projet_actif(self, projet_id: str) -> None:
        if self._projets[projet_id].archive:
            raise ErreurValidation(
                f"projet : le projet {projet_id} est archivé", "projet"
            )

    def _ticket_modifiable(
        self,
        ticket_id: str,
        version_attendue: int | None,
        *,
        archive_permis: bool = False,
    ) -> Ticket:
        """Le ticket visé, après les contrôles d'existence, d'archivage et de version."""
        actuel = self.ticket(ticket_id)
        if actuel.archive_le is not None and not archive_permis:
            raise ConflitEtat("Ce ticket est archivé.")
        if version_attendue is not None and version_attendue != actuel.version:
            raise ConflitVersion(actuel.version, version_attendue)
        return actuel

    async def async_creer_ticket(
        self,
        titre: str,
        projet: str,
        *,
        origine: Origine | None = None,
        **champs: Any,
    ) -> Ticket:
        """Crée un ticket (version 1) ; sans ``ordre``, il va en fin de colonne.

        Un projet archivé est refusé. Sans ``nature``, le ticket prend la
        nature par défaut de son projet.
        """
        _verifier_champs(champs, _CHAMPS_CREATION_TICKET)
        maintenant = self._maintenant()
        donnees: dict[str, Any] = {
            "ordre": 0.0,
            **champs,
            "id": uuid.uuid4().hex,
            "titre": titre,
            "projet": projet,
            "cree_le": maintenant,
            "maj_le": maintenant,
            "fait_le": None,
            "version": 1,
            "archive_le": None,
        }
        ticket = Ticket.from_dict(donnees)
        self._verifier_ticket(ticket)
        self._verifier_projet_actif(ticket.projet)
        self._verifier_references_actives(ticket)
        if ticket.cree_par is not None and ticket.cree_par not in self._membres:
            raise ErreurValidation(
                f"cree_par : membre inconnu {ticket.cree_par}", "cree_par"
            )
        ticket = dataclasses.replace(
            ticket,
            ordre=ticket.ordre
            if "ordre" in champs
            else self._fin_de_colonne(ticket.statut),
            fait_le=maintenant if ticket.statut == Statut.FAIT else None,
            nature=ticket.nature
            if "nature" in champs
            else self._projets[ticket.projet].nature_par_defaut,
        )
        self._tickets[ticket.id] = ticket
        self._publier([self._changement_ticket(Action.CREE, ticket, None)], origine)
        await self._async_sauver()
        return ticket

    async def async_modifier_ticket(
        self,
        ticket_id: str,
        *,
        version_attendue: int | None = None,
        origine: Origine | None = None,
        **changements: Any,
    ) -> Ticket:
        """Modifie un ticket en tenant les invariants de statut.

        Contrôles, dans l'ordre : ticket introuvable, archivé (``ConflitEtat``),
        version périmée (``ConflitVersion``, si ``version_attendue`` est
        fourni), validations, changement vers un projet archivé.

        - ``version`` augmente de 1 et ``maj_le`` avance ;
        - le passage en ``fait`` remplit ``fait_le``, la sortie le vide ;
        - la sortie de ``en_attente`` vide ``attente`` ;
        - un changement de statut sans ``ordre`` place le ticket en fin de
          sa nouvelle colonne ;
        - un changement des assignés ou du groupe efface ``pris_par`` ;
        - la sortie de ``idee`` sans ``nature`` applique la nature par défaut
          du projet final.
        """
        _verifier_champs(changements, _CHAMPS_TICKET)
        return await self._async_ecrire_ticket(
            ticket_id, version_attendue, origine, changements
        )

    async def async_prendre_ticket(
        self,
        ticket_id: str,
        membre_id: str,
        *,
        version_attendue: int | None = None,
        origine: Origine | None = None,
    ) -> Ticket:
        """« C'est moi » : le membre devient le seul assigné et ``pris_par``.

        Les droits (groupe, ticket non pris, statut) sont contrôlés par
        l'appelant (``droits.verifier_prise``). Le modèle refuse un ticket
        sans groupe. Le groupe et le statut sont conservés.
        """
        return await self._async_ecrire_ticket(
            ticket_id,
            version_attendue,
            origine,
            {"assignes": [membre_id], "pris_par": membre_id},
        )

    async def async_rendre_ticket(
        self,
        ticket_id: str,
        membre_id: str,
        *,
        version_attendue: int | None = None,
        origine: Origine | None = None,
    ) -> Ticket:
        """Rend au groupe un ticket que le membre a pris lui-même.

        Le ticket revient sans assigné, ``groupe`` et statut conservés. Les
        autres conditions (statut ``a_faire``...) sont contrôlées par
        l'appelant (``droits.verifier_rendu``). Un ticket que ce membre n'a
        pas pris lui-même lève ``ConflitEtat``.
        """
        actuel = self._ticket_modifiable(ticket_id, version_attendue)
        if actuel.pris_par is None or actuel.pris_par != membre_id:
            raise ConflitEtat("Ce ticket n'a pas été pris par ce membre.")
        return await self._async_ecrire_ticket(
            ticket_id,
            version_attendue,
            origine,
            {"assignes": [], "pris_par": None},
        )

    async def _async_ecrire_ticket(
        self,
        ticket_id: str,
        version_attendue: int | None,
        origine: Origine | None,
        changements: Mapping[str, Any],
    ) -> Ticket:
        """Écriture commune des modifications de ticket (invariants de statut).

        ``changements`` peut contenir ``pris_par``, que seules la prise et le
        rendu fixent ; sinon, un changement des assignés ou du groupe l'efface.
        """
        actuel = self._ticket_modifiable(ticket_id, version_attendue)
        maintenant = self._maintenant()
        donnees = {
            **actuel.as_dict(),
            **{cle: _en_dict(valeur) for cle, valeur in changements.items()},
            "maj_le": maintenant,
            "version": actuel.version + 1,
        }
        if "pris_par" not in changements and (
            _CHAMPS_EFFACANT_PRISE & changements.keys()
        ):
            donnees["pris_par"] = None
        if "statut" in changements and "attente" not in changements:
            nouveau_statut = changements["statut"]
            if nouveau_statut != Statut.EN_ATTENTE:
                donnees["attente"] = None
        ticket = Ticket.from_dict(donnees)
        # P2-b : relance_faite est géré ici. Il est gardé tant que relance_le
        # ne change pas, et remis à faux sinon (3.8 de l'analyse).
        if "attente" in changements and ticket.attente is not None:
            garde = (
                actuel.attente is not None
                and actuel.attente.relance_le == ticket.attente.relance_le
                and actuel.attente.relance_faite
            )
            ticket = dataclasses.replace(
                ticket,
                attente=dataclasses.replace(ticket.attente, relance_faite=garde),
            )
        self._verifier_ticket(ticket)
        if ticket.projet != actuel.projet:
            self._verifier_projet_actif(ticket.projet)
        self._verifier_references_actives(ticket, actuel)
        # Sortie de « Idées » (validation, déplacement ou modification par un
        # parent) : la nature d'une idée n'a été choisie par personne (une idée
        # d'enfant est obligatoire) ; elle prend celle du projet final, sauf si
        # la même écriture la fixe.
        if (
            actuel.statut == Statut.IDEE
            and ticket.statut != Statut.IDEE
            and "nature" not in changements
        ):
            ticket = dataclasses.replace(
                ticket, nature=self._projets[ticket.projet].nature_par_defaut
            )

        if ticket.statut != actuel.statut:
            if "ordre" not in changements:
                ticket = dataclasses.replace(
                    ticket, ordre=self._fin_de_colonne(ticket.statut, sauf=ticket_id)
                )
            if ticket.statut == Statut.FAIT:
                ticket = dataclasses.replace(ticket, fait_le=maintenant)
            elif actuel.statut == Statut.FAIT:
                ticket = dataclasses.replace(ticket, fait_le=None)

        self._tickets[ticket_id] = ticket
        self._publier(
            [self._changement_ticket(Action.MODIFIE, ticket, actuel)], origine
        )
        await self._async_sauver()
        return ticket

    async def async_archiver_ticket(
        self,
        ticket_id: str,
        archive: bool = True,
        *,
        version_attendue: int | None = None,
        origine: Origine | None = None,
    ) -> Ticket:
        """Archive (``archive_le`` = maintenant) ou désarchive un ticket.

        Archiver un ticket déjà archivé, ou désarchiver un ticket qui ne l'est
        pas, lève ``ConflitEtat``.
        """
        actuel = self._ticket_modifiable(
            ticket_id, version_attendue, archive_permis=True
        )
        if archive and actuel.archive_le is not None:
            raise ConflitEtat("Ce ticket est déjà archivé.")
        if not archive and actuel.archive_le is None:
            raise ConflitEtat("Ce ticket n'est pas archivé.")
        maintenant = self._maintenant()
        ticket = self._remplacer_ticket(
            actuel, archive_le=maintenant if archive else None, maj_le=maintenant
        )
        self._tickets[ticket_id] = ticket
        action = Action.ARCHIVE if archive else Action.DESARCHIVE
        self._publier([self._changement_ticket(action, ticket, actuel)], origine)
        await self._async_sauver()
        return ticket

    async def async_archiver_tickets(
        self, ticket_ids: Iterable[str], *, origine: Origine | None = None
    ) -> list[Ticket]:
        """Archive plusieurs tickets en une seule écriture (lot P2-a, 3.6).

        Tous les tickets sont contrôlés d'abord (existants, non archivés) : un
        seul refus et rien n'est archivé. Une publication (une action
        ``archive`` par ticket) et une sauvegarde. Les doublons sont ignorés.
        Sert aussi à l'action ``archive_done`` et au travail quotidien (P2-b).
        """
        actuels: list[Ticket] = []
        for ident in dict.fromkeys(ticket_ids):
            actuel = self.ticket(ident)
            if actuel.archive_le is not None:
                raise ConflitEtat(f"Le ticket {actuel.titre} est déjà archivé.")
            actuels.append(actuel)
        if not actuels:
            return []
        maintenant = self._maintenant()
        nouveaux: list[Ticket] = []
        lot: list[Changement] = []
        for actuel in actuels:
            ticket = self._remplacer_ticket(
                actuel, archive_le=maintenant, maj_le=maintenant
            )
            self._tickets[ticket.id] = ticket
            nouveaux.append(ticket)
            lot.append(self._changement_ticket(Action.ARCHIVE, ticket, actuel))
        self._publier(lot, origine)
        await self._async_sauver()
        return nouveaux

    async def async_relancer_tickets(
        self, ticket_ids: Iterable[str], *, origine: Origine | None = None
    ) -> list[Ticket]:
        """Relance des tickets en attente, en une écriture (lot P2-b, 3.8).

        Tous les tickets sont contrôlés d'abord (existants, non archivés, en
        attente, pas encore relancés) : un seul refus (``ConflitEtat``) et
        rien ne change. Chaque ticket reste en attente avec son motif, passe
        en tête de la colonne (dans l'ordre reçu) et ``relance_faite`` devient
        vrai. Une publication (une action ``modifie`` par ticket) et une
        sauvegarde. Les doublons sont ignorés.
        """
        actuels: list[Ticket] = []
        for ident in dict.fromkeys(ticket_ids):
            actuel = self.ticket(ident)
            if actuel.archive_le is not None:
                raise ConflitEtat(f"Le ticket {actuel.titre} est archivé.")
            if actuel.statut != Statut.EN_ATTENTE or actuel.attente is None:
                raise ConflitEtat(f"Le ticket {actuel.titre} n'est pas en attente.")
            if actuel.attente.relance_faite:
                raise ConflitEtat(f"Le ticket {actuel.titre} est déjà relancé.")
            actuels.append(actuel)
        if not actuels:
            return []
        ordres = [
            t.ordre
            for t in self._tickets.values()
            if t.statut == Statut.EN_ATTENTE and t.archive_le is None
        ]
        tete = min(ordres) if ordres else 1.0
        maintenant = self._maintenant()
        nouveaux: list[Ticket] = []
        lot: list[Changement] = []
        for rang, actuel in enumerate(actuels):
            assert actuel.attente is not None
            ticket = self._remplacer_ticket(
                actuel,
                attente=dataclasses.replace(actuel.attente, relance_faite=True),
                ordre=tete - len(actuels) + rang,
                maj_le=maintenant,
            )
            self._tickets[ticket.id] = ticket
            nouveaux.append(ticket)
            lot.append(self._changement_ticket(Action.MODIFIE, ticket, actuel))
        self._publier(lot, origine)
        await self._async_sauver()
        return nouveaux

    async def async_supprimer_ticket(
        self,
        ticket_id: str,
        *,
        version_attendue: int | None = None,
        origine: Origine | None = None,
    ) -> None:
        """Supprime un ticket, archivé ou non."""
        actuel = self._ticket_modifiable(
            ticket_id, version_attendue, archive_permis=True
        )
        del self._tickets[ticket_id]
        self._publier([self._changement_ticket(Action.SUPPRIME, None, actuel)], origine)
        await self._async_sauver()

    # ------------------------------------------------------------------
    # Règles de récurrence (aucune occurrence n'est générée en P1-a)
    # ------------------------------------------------------------------

    def _verifier_recurrence(
        self, regle: RegleRecurrence, actuelle: RegleRecurrence | None = None
    ) -> RegleRecurrence:
        """Valide une règle et la renvoie avec sa RRULE sous forme canonique.

        Lot P2-a : une règle active (créée, modifiée ou réactivée) ne vise pas
        un membre ou un groupe archivé. Comme pour un ticket, seules les
        références **nouvelles** sont contrôlées : celles d'une règle déjà
        active (``actuelle``) restent permises. Une règle inactive n'est pas
        contrôlée : elle n'empêche pas l'archivage, et le contrôle aura lieu
        à sa réactivation.
        """
        regle.valider()
        self._verifier_membres_existent(regle.qui.membres, "qui.membres")
        self._verifier_reference(self._projets, regle.modele.projet, "modele.projet")
        self._verifier_reference(self._groupes, regle.modele.groupe, "modele.groupe")
        if regle.active:
            deja = actuelle if actuelle is not None and actuelle.active else None
            self._verifier_membres_actifs(
                regle.qui.membres,
                "qui.membres",
                deja=deja.qui.membres if deja is not None else (),
            )
            self._verifier_groupe_actif(
                regle.modele.groupe,
                ancien=deja.modele.groupe if deja is not None else None,
                champ="modele.groupe",
            )
        return dataclasses.replace(regle, regle=valider_rrule(regle.regle, regle.base))

    async def async_creer_recurrence(
        self,
        regle: str,
        debut: Any,
        qui: Any,
        modele: Any,
        *,
        base: str = "dates_fixes",
        fin: Any = None,
        active: bool = True,
        cree_par: str | None = None,
        origine: Origine | None = None,
    ) -> RegleRecurrence:
        """Crée une règle de récurrence, sans générer de ticket."""
        maintenant = self._maintenant()
        recurrence = RegleRecurrence.from_dict(
            {
                "id": uuid.uuid4().hex,
                "regle": regle,
                "debut": debut,
                "base": base,
                "qui": _en_dict(qui),
                "fin": _en_dict(fin) if fin is not None else FinRecurrence().as_dict(),
                "modele": _en_dict(modele),
                "derniere_occurrence": 0,
                "active": active,
                "cree_par": cree_par,
                "cree_le": maintenant,
                "maj_le": maintenant,
            }
        )
        recurrence = self._verifier_recurrence(recurrence)
        if cree_par is not None and cree_par not in self._membres:
            raise ErreurValidation(f"cree_par : membre inconnu {cree_par}", "cree_par")
        self._recurrences[recurrence.id] = recurrence
        self._publier(
            [
                Changement(
                    collection=Collection.RECURRENCE,
                    action=Action.CREE,
                    id=recurrence.id,
                    objet=recurrence,
                )
            ],
            origine,
        )
        await self._async_sauver()
        return recurrence

    async def async_modifier_recurrence(
        self,
        recurrence_id: str,
        *,
        origine: Origine | None = None,
        **changements: Any,
    ) -> RegleRecurrence:
        """Modifie une règle ; ``qui``, ``fin`` et ``modele`` sont remplacés en entier."""
        _verifier_champs(changements, _CHAMPS_RECURRENCE)
        actuelle = self.recurrence(recurrence_id)
        donnees = {
            **actuelle.as_dict(),
            **{cle: _en_dict(valeur) for cle, valeur in changements.items()},
            "maj_le": self._maintenant(),
        }
        if donnees.get("fin") is None:
            donnees["fin"] = {"type": TypeFin.JAMAIS}
        recurrence = self._verifier_recurrence(
            RegleRecurrence.from_dict(donnees), actuelle
        )
        self._recurrences[recurrence_id] = recurrence
        self._publier(
            [
                Changement(
                    collection=Collection.RECURRENCE,
                    action=Action.MODIFIE,
                    id=recurrence_id,
                    objet=recurrence,
                    avant=actuelle,
                )
            ],
            origine,
        )
        await self._async_sauver()
        return recurrence

    async def async_supprimer_recurrence(
        self, recurrence_id: str, *, origine: Origine | None = None
    ) -> None:
        """Supprime une règle et détache ses tickets (recurrence_id, occurrence)."""
        actuelle = self.recurrence(recurrence_id)
        maintenant = self._maintenant()
        lot: list[Changement] = [
            Changement(
                collection=Collection.RECURRENCE,
                action=Action.SUPPRIME,
                id=recurrence_id,
                avant=actuelle,
            )
        ]
        for ticket in list(self._tickets.values()):
            if ticket.recurrence_id == recurrence_id:
                nouveau = self._remplacer_ticket(
                    ticket, recurrence_id=None, occurrence=None, maj_le=maintenant
                )
                self._tickets[ticket.id] = nouveau
                lot.append(self._changement_ticket(Action.MODIFIE, nouveau, ticket))
        del self._recurrences[recurrence_id]
        self._publier(lot, origine)
        await self._async_sauver()

    # ------------------------------------------------------------------
    # Écrans partagés (options de l'entrée)
    # ------------------------------------------------------------------

    @callback
    def signaler_ecrans(self, origine: Origine | None = None) -> None:
        """Les écrans partagés ont changé : les clients relisent ``moi``.

        Aucune donnée du Store ne change : rien n'est sauvegardé. Le
        changement n'a ni identifiant ni contenu (pas d'id de compte HA).
        """
        self._publier(
            [Changement(collection=Collection.ECRANS, action=Action.MODIFIE, id=None)],
            origine,
        )

    # ------------------------------------------------------------------
    # Réglages
    # ------------------------------------------------------------------

    async def async_modifier_reglages(
        self, *, origine: Origine | None = None, **changements: Any
    ) -> Reglages:
        """Modifie un ou plusieurs réglages."""
        _verifier_champs(changements, _CHAMPS_REGLAGES)
        avant = self._reglages
        reglages = Reglages.from_dict({**self._reglages.as_dict(), **changements})
        self._reglages = reglages
        self._publier(
            [
                Changement(
                    collection=Collection.REGLAGES,
                    action=Action.MODIFIE,
                    id=None,
                    objet=reglages,
                    avant=avant,
                )
            ],
            origine,
        )
        await self._async_sauver()
        return reglages
