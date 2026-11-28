"""Gestionnaire des données du Kanban familial.

C'est l'API Python interne qu'appelleront l'API WebSocket (d03) et les actions
(P2). Chaque écriture :
1. valide tout (types, règles croisées, références entre collections) ;
2. applique le changement sans ``await`` entre la validation et l'application,
   si bien qu'une erreur laisse l'état intact ;
3. réécrit le fichier de stockage.

Les objets renvoyés sont immuables (dataclasses gelées) : on les modifie en
passant par les méthodes ``async_modifier_*``.
"""

from __future__ import annotations

from collections.abc import Callable, Iterable, Mapping
import dataclasses
from datetime import datetime
from typing import Any, Protocol
import uuid

from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util, slugify

from .const import (
    GROUPES_PAR_DEFAUT,
    PROJETS_PAR_DEFAUT,
    REGLAGES_PAR_DEFAUT,
    ModeQui,
    RegleAuto,
    Role,
    Statut,
    TypeFin,
)
from .exceptions import ConflitReference, ElementIntrouvable, ErreurValidation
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


class _AvecId(Protocol):
    @property
    def id(self) -> str: ...


_IDS_GROUPES_PAR_DEFAUT = frozenset(ident for ident, _, _ in GROUPES_PAR_DEFAUT)

# Champs modifiables de l'extérieur. Les champs gérés par l'intégration (id,
# cree_par, cree_le, maj_le, fait_le, derniere_occurrence) n'y figurent pas.
_CHAMPS_MEMBRE = frozenset(
    {"prenom", "role", "couleur", "avatar", "person", "utilisateur_id"}
)
_CHAMPS_GROUPE = frozenset({"nom", "membres"})
_CHAMPS_PROJET = frozenset({"nom", "icone", "couleur", "archive"})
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
    }
)
_CHAMPS_CREATION_TICKET = (_CHAMPS_TICKET - {"titre", "projet"}) | {"cree_par"}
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

    def _initialiser(self) -> None:
        """Groupes, projets et réglages par défaut."""
        self._membres = {}
        self._groupes = {
            ident: Groupe(id=ident, nom=nom, regle_auto=regle)
            for ident, nom, regle in GROUPES_PAR_DEFAUT
        }
        self._projets = {
            ident: Projet(id=ident, nom=nom, icone=icone, couleur=couleur)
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
        # l'on peut changer, est gardé).
        for ident, nom, regle in GROUPES_PAR_DEFAUT:
            groupe = groupes.get(ident)
            if groupe is None:
                groupes[ident] = Groupe(id=ident, nom=nom, regle_auto=regle)
                modifie = True
            elif groupe.regle_auto != regle or groupe.membres:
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
        await self._store.async_save(self._serialiser())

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

    def _fin_de_colonne(self, statut: Statut, sauf: str | None = None) -> float:
        ordres = [
            t.ordre
            for t in self._tickets.values()
            if t.statut == statut and t.id != sauf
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
        groupe = self.groupe(groupe_id)
        if groupe.regle_auto is None:
            return [self._membres[i] for i in groupe.membres if i in self._membres]
        if groupe.regle_auto == RegleAuto.TOUS:
            return self.membres()
        role = Role.PARENT if groupe.regle_auto == RegleAuto.PARENT else Role.ENFANT
        return [m for m in self._membres.values() if m.role == role]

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
            }
        )
        membre = dataclasses.replace(
            brouillon, id=self._slug_unique(brouillon.prenom, self._ids_membres_pris())
        )
        self._verifier_membre(membre)
        self._membres[membre.id] = membre
        await self._async_sauver()
        return membre

    async def async_modifier_membre(self, membre_id: str, **changements: Any) -> Membre:
        """Modifie un membre ; son id ne change pas, même si le prénom change."""
        _verifier_champs(changements, _CHAMPS_MEMBRE)
        actuel = self.membre(membre_id)
        membre = Membre.from_dict({**actuel.as_dict(), **changements})
        self._verifier_membre(membre)
        self._membres[membre_id] = membre
        await self._async_sauver()
        return membre

    async def async_supprimer_membre(self, membre_id: str) -> None:
        """Supprime un membre et le retire des tickets, groupes libres et rotations.

        ``cree_par`` est conservé comme trace. Une règle en tour de rôle dont
        la rotation devient vide est désactivée : elle devra être corrigée
        avant d'être réactivée.
        """
        self.membre(membre_id)
        maintenant = self._maintenant()
        for ticket in list(self._tickets.values()):
            if membre_id in ticket.assignes:
                self._tickets[ticket.id] = dataclasses.replace(
                    ticket,
                    assignes=tuple(i for i in ticket.assignes if i != membre_id),
                    maj_le=maintenant,
                )
        for groupe in list(self._groupes.values()):
            if membre_id in groupe.membres:
                self._groupes[groupe.id] = dataclasses.replace(
                    groupe, membres=tuple(i for i in groupe.membres if i != membre_id)
                )
        for regle in list(self._recurrences.values()):
            if membre_id in regle.qui.membres:
                qui = dataclasses.replace(
                    regle.qui,
                    membres=tuple(i for i in regle.qui.membres if i != membre_id),
                )
                self._recurrences[regle.id] = dataclasses.replace(
                    regle,
                    qui=qui,
                    active=regle.active
                    and (bool(qui.membres) or qui.mode != ModeQui.TOUR_DE_ROLE),
                    maj_le=maintenant,
                )
        del self._membres[membre_id]
        await self._async_sauver()

    # ------------------------------------------------------------------
    # Groupes
    # ------------------------------------------------------------------

    async def async_creer_groupe(
        self, nom: str, membres: Iterable[str] | None = None
    ) -> Groupe:
        """Crée un groupe libre ; les doublons de membres sont retirés."""
        brouillon = Groupe.from_dict({"id": "_", "nom": nom, "membres": membres})
        groupe = dataclasses.replace(
            brouillon, id=self._slug_unique(brouillon.nom, self._groupes)
        )
        self._verifier_membres_existent(groupe.membres, "membres")
        self._groupes[groupe.id] = groupe
        await self._async_sauver()
        return groupe

    async def async_modifier_groupe(self, groupe_id: str, **changements: Any) -> Groupe:
        """Renomme un groupe ou change les membres d'un groupe libre."""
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
        self._groupes[groupe_id] = groupe
        await self._async_sauver()
        return groupe

    async def async_supprimer_groupe(self, groupe_id: str) -> None:
        """Supprime un groupe libre et le retire des tickets et des modèles."""
        groupe = self.groupe(groupe_id)
        if groupe.regle_auto is not None or groupe_id in _IDS_GROUPES_PAR_DEFAUT:
            raise ConflitReference(
                f"Le groupe par défaut {groupe_id} ne peut pas être supprimé"
            )
        maintenant = self._maintenant()
        for ticket in list(self._tickets.values()):
            if ticket.groupe == groupe_id:
                self._tickets[ticket.id] = dataclasses.replace(
                    ticket, groupe=None, maj_le=maintenant
                )
        for regle in list(self._recurrences.values()):
            if regle.modele.groupe == groupe_id:
                self._recurrences[regle.id] = dataclasses.replace(
                    regle,
                    modele=dataclasses.replace(regle.modele, groupe=None),
                    maj_le=maintenant,
                )
        del self._groupes[groupe_id]
        await self._async_sauver()

    # ------------------------------------------------------------------
    # Projets
    # ------------------------------------------------------------------

    async def async_creer_projet(self, nom: str, icone: str, couleur: str) -> Projet:
        """Crée un projet ; son id est le slug du nom."""
        brouillon = Projet.from_dict(
            {"id": "_", "nom": nom, "icone": icone, "couleur": couleur}
        )
        projet = dataclasses.replace(
            brouillon, id=self._slug_unique(brouillon.nom, self._projets)
        )
        self._projets[projet.id] = projet
        await self._async_sauver()
        return projet

    async def async_modifier_projet(self, projet_id: str, **changements: Any) -> Projet:
        """Modifie un projet, y compris son archivage ; son id ne change pas."""
        _verifier_champs(changements, _CHAMPS_PROJET)
        actuel = self.projet(projet_id)
        projet = Projet.from_dict({**actuel.as_dict(), **changements})
        self._projets[projet_id] = projet
        await self._async_sauver()
        return projet

    async def async_supprimer_projet(self, projet_id: str) -> None:
        """Supprime un projet qui n'est référencé par aucun ticket ni aucune règle."""
        self.projet(projet_id)
        nb_tickets = sum(1 for t in self._tickets.values() if t.projet == projet_id)
        nb_regles = sum(
            1 for r in self._recurrences.values() if r.modele.projet == projet_id
        )
        if nb_tickets or nb_regles:
            raise ConflitReference(
                f"Le projet {projet_id} est utilisé par {nb_tickets} ticket(s) et "
                f"{nb_regles} règle(s) de récurrence : archivez-le plutôt"
            )
        del self._projets[projet_id]
        await self._async_sauver()

    # ------------------------------------------------------------------
    # Tickets
    # ------------------------------------------------------------------

    def _verifier_ticket(self, ticket: Ticket) -> None:
        ticket.valider()
        self._verifier_reference(self._projets, ticket.projet, "projet")
        self._verifier_membres_existent(ticket.assignes, "assignes")
        self._verifier_reference(self._groupes, ticket.groupe, "groupe")
        self._verifier_reference(
            self._recurrences, ticket.recurrence_id, "recurrence_id"
        )

    async def async_creer_ticket(
        self, titre: str, projet: str, **champs: Any
    ) -> Ticket:
        """Crée un ticket ; sans ``ordre``, il est placé en fin de colonne."""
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
        }
        ticket = Ticket.from_dict(donnees)
        self._verifier_ticket(ticket)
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
        )
        self._tickets[ticket.id] = ticket
        await self._async_sauver()
        return ticket

    async def async_modifier_ticket(self, ticket_id: str, **changements: Any) -> Ticket:
        """Modifie un ticket en tenant les invariants de statut.

        - ``maj_le`` avance à chaque modification ;
        - le passage en ``fait`` remplit ``fait_le``, la sortie le vide ;
        - la sortie de ``en_attente`` vide ``attente`` ;
        - un changement de statut sans ``ordre`` place le ticket en fin de
          sa nouvelle colonne.
        """
        _verifier_champs(changements, _CHAMPS_TICKET)
        actuel = self.ticket(ticket_id)
        maintenant = self._maintenant()
        donnees = {
            **actuel.as_dict(),
            **{cle: _en_dict(valeur) for cle, valeur in changements.items()},
            "maj_le": maintenant,
        }
        if "statut" in changements and "attente" not in changements:
            nouveau_statut = changements["statut"]
            if nouveau_statut != Statut.EN_ATTENTE:
                donnees["attente"] = None
        ticket = Ticket.from_dict(donnees)
        self._verifier_ticket(ticket)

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
        await self._async_sauver()
        return ticket

    async def async_supprimer_ticket(self, ticket_id: str) -> None:
        """Supprime un ticket."""
        self.ticket(ticket_id)
        del self._tickets[ticket_id]
        await self._async_sauver()

    # ------------------------------------------------------------------
    # Règles de récurrence (aucune occurrence n'est générée en P1-a)
    # ------------------------------------------------------------------

    def _verifier_recurrence(self, regle: RegleRecurrence) -> RegleRecurrence:
        """Valide une règle et la renvoie avec sa RRULE sous forme canonique."""
        regle.valider()
        self._verifier_membres_existent(regle.qui.membres, "qui.membres")
        self._verifier_reference(self._projets, regle.modele.projet, "modele.projet")
        self._verifier_reference(self._groupes, regle.modele.groupe, "modele.groupe")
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
        await self._async_sauver()
        return recurrence

    async def async_modifier_recurrence(
        self, recurrence_id: str, **changements: Any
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
        recurrence = self._verifier_recurrence(RegleRecurrence.from_dict(donnees))
        self._recurrences[recurrence_id] = recurrence
        await self._async_sauver()
        return recurrence

    async def async_supprimer_recurrence(self, recurrence_id: str) -> None:
        """Supprime une règle et détache ses tickets (recurrence_id, occurrence)."""
        self.recurrence(recurrence_id)
        maintenant = self._maintenant()
        for ticket in list(self._tickets.values()):
            if ticket.recurrence_id == recurrence_id:
                self._tickets[ticket.id] = dataclasses.replace(
                    ticket, recurrence_id=None, occurrence=None, maj_le=maintenant
                )
        del self._recurrences[recurrence_id]
        await self._async_sauver()

    # ------------------------------------------------------------------
    # Réglages
    # ------------------------------------------------------------------

    async def async_modifier_reglages(self, **changements: Any) -> Reglages:
        """Modifie un ou plusieurs réglages."""
        _verifier_champs(changements, _CHAMPS_REGLAGES)
        reglages = Reglages.from_dict({**self._reglages.as_dict(), **changements})
        self._reglages = reglages
        await self._async_sauver()
        return reglages
