"""Contrat commun des langues du serveur (lot P3-f) : voir ``langues``."""

from __future__ import annotations

from collections.abc import Sequence
from datetime import date
from enum import StrEnum
from typing import Protocol

from ..const import PourModele


class Gain(StrEnum):
    """Étoiles gagnées sur une tâche finie, annoncées par la notification.

    ``un`` : le seul enfant nommé en gagne une ; ``chacun`` : tous les
    enfants nommés (plusieurs) en gagnent une ; ``certains`` : seuls certains,
    qui sont alors nommés.
    """

    AUCUN = "aucun"
    UN = "un"
    CHACUN = "chacun"
    CERTAINS = "certains"


class TextesServeur(Protocol):
    """Contrat d'une langue : les mêmes méthodes, de mêmes signatures.

    Les titres des tickets arrivent déjà coupés (``notifications.couper``) ;
    les prénoms, les noms de projets et de groupes sont des données de la
    famille et ne se traduisent pas.
    """

    code: str
    titre_test: str
    message_test: str
    # Lot P3-g : boutons de la notification « à vérifier ».
    bouton_valider: str
    bouton_pas_encore: str

    def titre(self, cle: str) -> str:
        """Titre d'une notification : ``assignation``, ``groupe``, ``tour``,
        ``fait_enfant``, ``idee``, ``envie``, ``relance``, ``verification``."""
        ...

    def citer(self, texte: str) -> str:
        """Un titre entre guillemets."""
        ...

    def enumerer(self, noms: Sequence[str]) -> str:
        """« A », « A et B », « A, B et C » dans la langue."""
        ...

    def date_courte(self, jour: date) -> str:
        """Jour de la semaine abrégé, jour et mois abrégé."""
        ...

    def assignation(
        self, titre: str, projet: str, auteur: str | None, systeme: bool
    ) -> str:
        """Nouvelle tâche confiée à un parent."""
        ...

    def tour(self, titre: str, projet: str, jour: date | None) -> str:
        """Carte d'une tâche récurrente pour un parent (« À votre tour »)."""
        ...

    def groupe(self, titre: str, projet: str, groupe: str) -> str:
        """Tâche de groupe à prendre."""
        ...

    def fait(
        self, noms: Sequence[str], titre: str, gain: Gain, gagnants: Sequence[str]
    ) -> str:
        """Tâche finie par un ou plusieurs enfants, avec les étoiles gagnées."""
        ...

    def verification(
        self,
        noms: Sequence[str],
        titre: str,
        retenus: Sequence[str],
        gagnants: Sequence[str],
    ) -> str:
        """Coup de main fini, à vérifier par un parent (lot P3-g).

        ``noms`` : les enfants assignés ; ``retenus`` : ceux dont l'étoile
        attend ; ``gagnants`` : ceux qui la gagnent tout de suite.
        """
        ...

    def idee(self, titre: str, auteur: str | None) -> str:
        """Idée à valider."""
        ...

    def envie(self, titre: str, prix: int, enfant: str | None) -> str:
        """Envie à valider, avec les étoiles mises de côté."""
        ...

    def relance(self, titre: str, motif: str | None) -> str:
        """Ticket en attente à relancer."""
        ...

    def application(
        self,
        *,
        nom: str,
        pour: PourModele,
        crees: Sequence[str],
        sautes: Sequence[str],
        groupe: str | None,
        groupe_cree: bool,
    ) -> str:
        """Message de l'application d'un modèle (analyse P3-e, 3.4.5)."""
        ...

    def annulation(self, archives: int, gardes: int) -> str:
        """Message de « Annuler » après un modèle (analyse P3-e, 3.5)."""
        ...

    def envie_initiale(self, cle: str) -> str:
        """Titre d'une des quatre envies proposées préremplies (lot P3-h).

        ``cle`` : ``histoire``, ``dessert``, ``film`` ou ``parc`` (mêmes
        titres que les suggestions fixes du panneau avant 1.5.0). Écrit une
        fois, à la migration ou à la première installation : ensuite, c'est
        une donnée de la famille, qui ne se retraduit pas.
        """
        ...


class TextesAssistants(Protocol):
    """Lot P3-n : textes rendus aux assistants (colonnes, refus, notes).

    Les descriptions des gestes et l'invite sont en anglais (une seule
    source, Q7) ; ce qui vient du Kanban (colonnes, messages, refus) suit la
    langue du Kanban. Les titres, prénoms et noms ne se traduisent jamais.
    """

    code: str
    # Libellés des cinq colonnes, par statut (``idee``, ``a_faire``...).
    colonnes: dict[str, str]
    # Note qui accompagne chaque réponse : les textes libres sont des données.
    note_texte_libre: str
    pas_de_membre: str
    description_pleine: str
    version_changee: str
    aucun_champ: str
    motif_attente: str
    lot_change: str
    sans_projet: str
    envie_panneau: str
    a_verifier: str

    def refus(self, code: str, message: str) -> str:
        """Message d'un refus, par code ; ``message`` : celui du serveur."""
        ...

    def date_longue(self, jour: date) -> str:
        """Jour de la semaine en toutes lettres, jour, mois et année."""
        ...

    def ambigu(self, champ: str, ref: str, choix: Sequence[str]) -> str:
        """Référence ambiguë : les choix, sans identifiant interne (M6)."""
        ...

    def choix_membre(
        self, prenom: str, parent: bool, groupes: Sequence[str], archive: bool
    ) -> str:
        """« membre Enfant 1 (enfant, groupe Enfants) »."""
        ...

    def choix_groupe(self, nom: str, membres: Sequence[str]) -> str:
        """« groupe Enfant 1 (Enfant 1, Enfant 2) »."""
        ...

    def choix_projet(self, nom: str, taches: int | None) -> str:
        """« projet Maison (3 tâches) » ; « projet Maison » sans nombre."""
        ...

    def ligne_note(self, jour: date, auteur: str, note: str) -> str:
        """Ligne ajoutée par ``noter`` (« 20/12 · Parent B : note »)."""
        ...

    def etoile(self, prenoms: Sequence[str]) -> str:
        """Étoile en jeu au passage en Fait (« +1 étoile pour Enfant 1 »)."""
        ...

    def recurrence(
        self,
        frequence: str,
        intervalle: int,
        jours: Sequence[int],
        jours_mois: Sequence[int],
    ) -> str:
        """Récurrence en clair : ``frequence`` DAILY, WEEKLY ou MONTHLY ;
        ``jours`` : 0 (lundi) à 6 ; ``jours_mois`` : 1 à 31, ou -1 (dernier)."""
        ...
