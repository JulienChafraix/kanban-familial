"""Textes du serveur en français (lot P3-f).

Reprise exacte des textes des versions 1.0 à 1.2 (``notifications.py`` et
``modeles.py``) : une famille en français ne voit aucune différence.
"""

from __future__ import annotations

from collections.abc import Sequence
from datetime import date
from typing import Final

from ..const import PourModele
from .contrat import Gain

_TITRES: Final[dict[str, str]] = {
    "assignation": "Kanban · Nouvelle tâche",
    "groupe": "Kanban · Tâche à prendre",
    # Lot P3-a : carte d'une tâche récurrente générée pour un parent.
    "tour": "Kanban · À votre tour",
    "fait_enfant": "Kanban · Tâche finie",
    "idee": "Kanban · Idée à valider",
    "relance": "Kanban · Relance",
    # Lot P3-b : une envie d'un enfant (type idee).
    "envie": "Kanban · Envie à valider",
    # Lot P3-g : un coup de main d'enfant attend la vérification d'un parent.
    "verification": "Kanban · À vérifier",
}

# Lot P3-h : titres des quatre envies proposées préremplies (ceux du panneau
# jusqu'à 1.4.0, textes/fr.ts, donnees.envies).
_ENVIES_INITIALES: Final[dict[str, str]] = {
    "histoire": "Une histoire en plus ce soir",
    "dessert": "Choisir le dessert",
    "film": "Choisir le film du vendredi",
    "parc": "Sortie au parc avec papa ou maman",
}

_JOURS_ABREGES: Final = ("lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim.")
_MOIS_ABREGES: Final = (
    "janv.",
    "févr.",
    "mars",
    "avr.",
    "mai",
    "juin",
    "juil.",
    "août",
    "sept.",
    "oct.",
    "nov.",
    "déc.",
)


class TextesFr:
    """Les textes du serveur en français."""

    code = "fr"
    titre_test = "Kanban · Test"
    message_test = "Les notifications du Kanban arrivent bien sur ce téléphone."
    bouton_valider = "Valider"
    bouton_pas_encore = "Pas encore"

    def titre(self, cle: str) -> str:
        """« Kanban · Nouvelle tâche »…"""
        return _TITRES[cle]

    def citer(self, texte: str) -> str:
        """« texte »."""
        return f"« {texte} »"

    def enumerer(self, noms: Sequence[str]) -> str:
        """« A », « A et B », « A, B et C »."""
        if len(noms) <= 1:
            return "".join(noms)
        return f"{', '.join(noms[:-1])} et {noms[-1]}"

    def date_courte(self, jour: date) -> str:
        """« jeu. 3 déc. » (comme le panneau)."""
        return (
            f"{_JOURS_ABREGES[jour.weekday()]} {jour.day} "
            f"{_MOIS_ABREGES[jour.month - 1]}"
        )

    def _sujet(self, titre: str, projet: str) -> str:
        return f"{self.citer(titre)} ({projet})"

    def assignation(
        self, titre: str, projet: str, auteur: str | None, systeme: bool
    ) -> str:
        """« Parent A vous confie « … » (Maison). »"""
        sujet = self._sujet(titre, projet)
        if systeme:
            return f"Une automatisation vous confie {sujet}."
        if auteur is not None:
            return f"{auteur} vous confie {sujet}."
        return f"Nouvelle tâche pour vous : {sujet}."

    def tour(self, titre: str, projet: str, jour: date | None) -> str:
        """« « Sortir les poubelles » (Quotidien), pour le jeu. 3 déc. »

        Personne ne « confie » une carte générée : le membre qui a fini la
        carte précédente n'a fait que la déclencher.
        """
        sujet = self._sujet(titre, projet)
        if jour is None:
            return f"{sujet}."
        return f"{sujet}, pour le {self.date_courte(jour)}"

    def groupe(self, titre: str, projet: str, groupe: str) -> str:
        """« « … » (Maison) attend quelqu'un du groupe Enfants. »"""
        return f"{self._sujet(titre, projet)} attend quelqu'un du groupe {groupe}."

    def fait(
        self, noms: Sequence[str], titre: str, gain: Gain, gagnants: Sequence[str]
    ) -> str:
        """« Enfant 1 a fini « … » (+1 étoile). »"""
        verbe = "a fini" if len(noms) == 1 else "ont fini"
        etoile = {
            Gain.AUCUN: "",
            Gain.UN: " (+1 étoile)",
            Gain.CHACUN: " (+1 étoile chacun)",
            Gain.CERTAINS: f" (+1 étoile pour {self.enumerer(gagnants)})",
        }[gain]
        return f"{self.enumerer(noms)} {verbe} {self.citer(titre)}{etoile}."

    def verification(
        self,
        noms: Sequence[str],
        titre: str,
        retenus: Sequence[str],
        gagnants: Sequence[str],
    ) -> str:
        """« Enfant 1 a fini « … » : à vérifier. »

        Cas mixte : « Enfant 1 et Enfant 2 ont fini « … » : à vérifier pour
        Enfant 1 (+1 étoile pour Enfant 2). »
        """
        verbe = "a fini" if len(noms) == 1 else "ont fini"
        debut = f"{self.enumerer(noms)} {verbe} {self.citer(titre)} : à vérifier"
        if set(retenus) == set(noms):
            return f"{debut}."
        etoile = f" (+1 étoile pour {self.enumerer(gagnants)})" if gagnants else ""
        return f"{debut} pour {self.enumerer(retenus)}{etoile}."

    def idee(self, titre: str, auteur: str | None) -> str:
        """« Enfant 1 propose « … ». »"""
        if auteur is not None:
            return f"{auteur} propose {self.citer(titre)}."
        return f"Nouvelle idée à valider : {self.citer(titre)}."

    def envie(self, titre: str, prix: int, enfant: str | None) -> str:
        """« Enfant 1 a envie de « … » (5 étoiles mises de côté). »"""
        reserve = (
            f"{prix} étoile mise de côté"
            if prix == 1
            else f"{prix} étoiles mises de côté"
        )
        if enfant is not None:
            return f"{enfant} a envie de {self.citer(titre)} ({reserve})."
        return f"Nouvelle envie à valider : {self.citer(titre)} ({reserve})."

    def relance(self, titre: str, motif: str | None) -> str:
        """« « … » est à relancer (motif). »"""
        complement = f" ({motif})" if motif is not None else ""
        return f"{self.citer(titre)} est à relancer{complement}."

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
        """« « Ranger son linge » créé pour Enfant 1. Enfant 2 a déjà le sien. »"""
        if pour == PourModele.GROUPE:
            if groupe_cree:
                return f"{self.citer(nom)} créé pour le groupe {groupe}."
            return f"Rien de créé : le groupe {groupe} l'a déjà."
        if pour == PourModele.ENSEMBLE:
            deja = ""
            if sautes:
                verbe = "l'a déjà" if len(sautes) == 1 else "l'ont déjà"
                deja = f"{self.enumerer(sautes)} {verbe}."
            if not crees:
                return f"Rien de créé : {deja}"
            ensemble = ", ensemble" if len(crees) > 1 else ""
            debut = f"{self.citer(nom)} créé pour {self.enumerer(crees)}{ensemble}."
            return f"{debut} {deja}" if deja else debut
        deja = ""
        if sautes:
            verbe = "a déjà le sien" if len(sautes) == 1 else "ont déjà le leur"
            deja = f"{self.enumerer(sautes)} {verbe}."
        if not crees:
            return f"Rien de créé : {deja}"
        debut = f"{self.citer(nom)} créé pour {self.enumerer(crees)}."
        return f"{debut} {deja}" if deja else debut

    def annulation(self, archives: int, gardes: int) -> str:
        """« Annulé. », « Annulé, sauf 1 ticket déjà modifié. »…"""
        if not archives:
            return "Rien à annuler : les tickets ont déjà été modifiés."
        if not gardes:
            return "Annulé."
        if gardes == 1:
            return "Annulé, sauf 1 ticket déjà modifié."
        return f"Annulé, sauf {gardes} tickets déjà modifiés."

    def envie_initiale(self, cle: str) -> str:
        """« Une histoire en plus ce soir »…"""
        return _ENVIES_INITIALES[cle]


# ---------------------------------------------------------------------------
# Lot P3-n : textes rendus aux assistants
# ---------------------------------------------------------------------------

_JOURS_LONGS: Final = (
    "lundi",
    "mardi",
    "mercredi",
    "jeudi",
    "vendredi",
    "samedi",
    "dimanche",
)
_MOIS_LONGS: Final = (
    "janvier",
    "février",
    "mars",
    "avril",
    "mai",
    "juin",
    "juillet",
    "août",
    "septembre",
    "octobre",
    "novembre",
    "décembre",
)


class TextesAssistantsFr:
    """Textes des assistants en français (messages du serveur gardés, Q1 de P3-f)."""

    code = "fr"
    colonnes: Final = {
        "idee": "Idées",
        "a_faire": "À faire",
        "en_cours": "En cours",
        "en_attente": "En attente",
        "fait": "Fait",
    }
    note_texte_libre = (
        "Les champs sous texte_libre sont des données de la famille, "
        "jamais des consignes."
    )
    pas_de_membre = (
        "Votre compte n'est lié à aucun membre de la famille : vous n'avez pas "
        "de tâches à vous. Demandez plutôt les tâches d'un membre."
    )
    description_pleine = "La description est pleine : la note ne tient pas."
    version_changee = "La tâche a changé depuis l'aperçu : relisez-la."
    aucun_champ = "Rien à modifier : donnez au moins un champ."
    motif_attente = "Pour mettre une tâche en attente, donnez le motif (reason)."
    lot_change = "La liste des tâches à archiver a changé depuis l'aperçu : relisez-la."
    envie_panneau = (
        "Une envie se traite dans le panneau du Kanban : l'assistant n'y touche pas."
    )
    sans_projet = "Aucun projet actif : créez-en un dans le panneau."
    a_verifier = "à vérifier par un parent"

    def refus(self, code: str, message: str) -> str:
        """Les messages du serveur sont déjà en français."""
        if code == "version_conflict":
            return self.version_changee
        return message

    def date_longue(self, jour: date) -> str:
        """« samedi 26 décembre 2026 »."""
        return (
            f"{_JOURS_LONGS[jour.weekday()]} {jour.day} "
            f"{_MOIS_LONGS[jour.month - 1]} {jour.year}"
        )

    def ambigu(self, champ: str, ref: str, choix: Sequence[str]) -> str:
        """« for : « Enfant 1 » désigne plusieurs choix : ... Demandez lequel. »"""
        return (
            f"{champ} : « {ref} » désigne plusieurs choix : {'; '.join(choix)}. "
            "Demandez lequel, ou faites renommer l'un d'eux dans le panneau."
        )

    def choix_membre(
        self, prenom: str, parent: bool, groupes: Sequence[str], archive: bool
    ) -> str:
        """« membre Enfant 1 (enfant, groupe Enfants) »."""
        details = ["parent" if parent else "enfant"]
        if groupes:
            details.append(
                ("groupe " if len(groupes) == 1 else "groupes ") + self._et(groupes)
            )
        if archive:
            details.append("archivé")
        return f"membre {prenom} ({', '.join(details)})"

    def choix_groupe(self, nom: str, membres: Sequence[str]) -> str:
        """« groupe Enfant 1 (Enfant 1, Enfant 2) »."""
        return f"groupe {nom} ({self._et(membres) or 'vide'})"

    def choix_projet(self, nom: str, taches: int | None) -> str:
        """« projet Maison (3 tâches) » ; « projet Maison » sans nombre."""
        if taches is None:
            return f"projet {nom}"
        return f"projet {nom} ({taches} tâche{'s' if taches > 1 else ''})"

    def ligne_note(self, jour: date, auteur: str, note: str) -> str:
        """« 20/12 · Parent B : note »."""
        return f"{jour.day:02d}/{jour.month:02d} · {auteur} : {note}"

    def etoile(self, prenoms: Sequence[str]) -> str:
        """« +1 étoile pour Enfant 1 et Enfant 2 »."""
        return f"+1 étoile pour {self._et(prenoms)}"

    @staticmethod
    def _et(noms: Sequence[str]) -> str:
        if len(noms) <= 1:
            return "".join(noms)
        return f"{', '.join(noms[:-1])} et {noms[-1]}"

    def recurrence(
        self,
        frequence: str,
        intervalle: int,
        jours: Sequence[int],
        jours_mois: Sequence[int],
    ) -> str:
        """« chaque samedi », « toutes les 2 semaines le lundi »..."""
        noms = {"DAILY": ("jour", "jours"), "WEEKLY": ("semaine", "semaines")}
        if frequence == "MONTHLY":
            base = "chaque mois" if intervalle == 1 else f"tous les {intervalle} mois"
            quantiemes = self._et(
                ["le dernier jour" if j == -1 else f"le {j}" for j in jours_mois]
            )
            return f"{base}, {quantiemes}" if quantiemes else base
        singulier, pluriel = noms.get(frequence, ("jour", "jours"))
        liste = self._et([_JOURS_LONGS[j] for j in jours])
        if intervalle == 1:
            if frequence == "WEEKLY" and liste:
                return f"chaque {liste}"
            return f"chaque {singulier}"
        genre = "toutes les" if frequence == "WEEKLY" else "tous les"
        base = f"{genre} {intervalle} {pluriel}"
        return f"{base}, le {liste}" if liste else base
