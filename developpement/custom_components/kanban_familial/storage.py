"""Stockage versionné du Kanban familial (.storage/kanban_familial).

Pour faire évoluer le format :
1. augmenter ``const.STORAGE_MINOR_VERSION`` (changement rétrocompatible) ou
   ``const.STORAGE_VERSION`` (changement incompatible) ;
2. enregistrer dans ``MIGRATIONS`` l'étape qui produit la nouvelle version à
   partir de la précédente, sous la clé (majeure, mineure) de la version cible.

Règles à respecter, car une version plus ancienne de l'intégration peut relire
un fichier écrit par une plus récente (retour arrière) :

- Après toute migration, y compris le chargement tel quel d'une mineure plus
  récente, HA réécrit le fichier avec la version du code qui tourne
  (``helpers/storage.py`` appelle ``async_save`` après ``_async_migrate_func``).
  Un fichier 1.2 relu par l'intégration 1.1 redevient donc un fichier 1.1, et
  sa prochaine écriture perd les champs que 1.1 ne connaît pas. Au retour en
  1.2, l'étape 1.1 -> 1.2 repasse sur ces données : **chaque étape doit être
  idempotente** (rejouée sur des données déjà migrées, elle ne change rien).
- **Une mineure n'ajoute que des champs facultatifs**, avec une valeur par
  défaut. Elle n'ajoute jamais de valeur à une énumération (statut, rôle,
  priorité...) : la version précédente refuserait le fichier au chargement.
  Ces changements-là demandent une nouvelle majeure.

Une étape reçoit les données seules. Exception (lot P3-h) : les étapes listées
dans ``ETAPES_AVEC_LANGUE`` reçoivent aussi le mot-clé ``langue_systeme``
(``hass.config.language``), pour écrire des textes dans la langue de la
famille.
"""

from __future__ import annotations

from collections.abc import Callable
import copy
from datetime import UTC, datetime
import logging
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from . import const, envies_proposees
from .exceptions import VersionStockageIncompatible
from .langues import langue_serveur

_LOGGER = logging.getLogger(__name__)

type EtapeMigration = Callable[..., dict[str, Any]]


def _migrer_1_2(donnees: dict[str, Any]) -> dict[str, Any]:
    """1.1 -> 1.2 (idempotente).

    - Tickets : ``version`` (1), ``archive_le`` et ``pris_par`` (null).
    - Réglages : la limite d'en-cours devient active par défaut (décision Q3
      du 28/11/2026). En 1.1, aucune interface ne permettait de la changer :
      ``limite_en_cours_active: false`` est forcément la valeur par défaut
      d'alors, et passe à ``true``. ``limite_en_cours`` est gardé tel quel.
    """
    if not isinstance(donnees, dict):
        return donnees
    tickets = donnees.get("tickets")
    if isinstance(tickets, dict):
        for ticket in tickets.values():
            if isinstance(ticket, dict):
                ticket.setdefault("version", 1)
                ticket.setdefault("archive_le", None)
                ticket.setdefault("pris_par", None)
    reglages = donnees.get("reglages")
    if isinstance(reglages, dict) and reglages.get("limite_en_cours_active") is False:
        reglages["limite_en_cours_active"] = True
    return donnees


def _migrer_1_3(donnees: dict[str, Any]) -> dict[str, Any]:
    """1.2 -> 1.3 (idempotente).

    - Projets : ``nature_par_defaut``, obligatoire pour « ecole », coup de main
      pour les autres (décision du 29/11/2026).
    - Tickets : ``picto`` null ; ``nature`` = nature par défaut de leur
      projet, ou obligatoire si le projet est inconnu (valeur sans étoile).
    - Règles de récurrence : ``modele.picto`` et ``modele.nature`` à null
      (P3-a).

    Retour arrière en 1.2 puis retour en 1.3 : les natures choisies à la main
    sont recalculées à partir des projets (risque R4 de l'analyse P1-d).
    """
    if not isinstance(donnees, dict):
        return donnees
    natures: dict[str, Any] = {}
    projets = donnees.get("projets")
    if isinstance(projets, dict):
        for ident, projet in projets.items():
            if isinstance(projet, dict):
                projet.setdefault(
                    "nature_par_defaut",
                    const.NATURES_PROJETS_PAR_DEFAUT.get(
                        ident, const.Nature.COUP_DE_MAIN
                    ).value,
                )
                natures[ident] = projet["nature_par_defaut"]
    tickets = donnees.get("tickets")
    if isinstance(tickets, dict):
        for ticket in tickets.values():
            if isinstance(ticket, dict):
                ticket.setdefault("picto", None)
                projet_id = ticket.get("projet")
                ticket.setdefault(
                    "nature",
                    natures.get(projet_id, const.Nature.OBLIGATOIRE.value)
                    if isinstance(projet_id, str)
                    else const.Nature.OBLIGATOIRE.value,
                )
    regles = donnees.get("recurrences")
    if isinstance(regles, dict):
        for regle in regles.values():
            modele = regle.get("modele") if isinstance(regle, dict) else None
            if isinstance(modele, dict):
                modele.setdefault("picto", None)
                modele.setdefault("nature", None)
    return donnees


def _migrer_1_4(donnees: dict[str, Any]) -> dict[str, Any]:
    """1.3 -> 1.4 (idempotente) : ``archive`` à false pour les membres et les groupes.

    Retour arrière en 1.3 : les membres et groupes archivés redeviennent
    actifs, puis perdent le champ à la prochaine écriture (risque R5 de
    l'analyse P2-a) ; au retour en 1.4, ils sont actifs.
    """
    if not isinstance(donnees, dict):
        return donnees
    for cle in ("membres", "groupes"):
        collection = donnees.get(cle)
        if isinstance(collection, dict):
            for objet in collection.values():
                if isinstance(objet, dict):
                    objet.setdefault("archive", False)
    return donnees


def _migrer_1_5(donnees: dict[str, Any]) -> dict[str, Any]:
    """1.4 -> 1.5 (idempotente) : notifications et relances (lot P2-b).

    - Tickets : ``cree_par_systeme`` (false) ; ``attente.relance_faite``
      (false) quand le ticket a une attente.
    - Membres : ``notifications_coupees`` (liste vide).
    - Réglages : les quatre ``notifier_*`` (true).

    Retour arrière en 1.4 : ces champs sont perdus à la prochaine écriture ;
    au retour en 1.5, tout est activé et une relance déjà faite peut être
    refaite une fois (risque R6 de l'analyse P2-b).
    """
    if not isinstance(donnees, dict):
        return donnees
    tickets = donnees.get("tickets")
    if isinstance(tickets, dict):
        for ticket in tickets.values():
            if isinstance(ticket, dict):
                ticket.setdefault("cree_par_systeme", False)
                attente = ticket.get("attente")
                if isinstance(attente, dict):
                    attente.setdefault("relance_faite", False)
    membres = donnees.get("membres")
    if isinstance(membres, dict):
        for membre in membres.values():
            if isinstance(membre, dict):
                membre.setdefault("notifications_coupees", [])
    reglages = donnees.get("reglages")
    if isinstance(reglages, dict):
        for cle in (
            "notifier_assignation",
            "notifier_fait_enfant",
            "notifier_idee",
            "notifier_relance",
        ):
            reglages.setdefault(cle, True)
    return donnees


def _migrer_1_6(donnees: dict[str, Any]) -> dict[str, Any]:
    """1.5 -> 1.6 (idempotente) : règles de récurrence (lot P3-a).

    Règles : ``version`` (1), ``derniere_date``, ``dernier_membre`` et
    ``terminee_le`` (null). Avant P3-a, aucune règle ne pouvait être créée par
    l'interface : la collection est en pratique vide.

    Retour arrière en 1.5 : ces champs sont perdus à la prochaine écriture ;
    au retour en 1.6, les ancres nulles se recalculent depuis la dernière
    carte (``KanbanManager._ancres``, risque R6 de l'analyse P3-a).
    """
    if not isinstance(donnees, dict):
        return donnees
    regles = donnees.get("recurrences")
    if isinstance(regles, dict):
        for regle in regles.values():
            if isinstance(regle, dict):
                regle.setdefault("version", 1)
                regle.setdefault("derniere_date", None)
                regle.setdefault("dernier_membre", None)
                regle.setdefault("terminee_le", None)
    return donnees


def _migrer_1_7(donnees: dict[str, Any]) -> dict[str, Any]:
    """1.6 -> 1.7 (idempotente) : étoiles, envies, avatars kawaii (lot P3-b).

    - Membres : ``avatar_kawaii`` (null).
    - Tickets : ``envie`` (null) : aucun ticket existant n'est une envie.
    - ``mouvements_etoiles`` : journal vide. Une valeur qui n'est pas une
      liste est laissée telle quelle (le chargement la refusera, sans
      réécrire le fichier).
    - Réglages : ``etoiles_actives`` (true) et ``prix_envie`` (5).

    Aucune étoile rétroactive : les tickets déjà faits n'ont pas de crédit.

    Retour arrière en 1.6 : le journal, l'état des envies et les avatars
    kawaii sont perdus à la prochaine écriture ; au retour en 1.7, les
    tirelires repartent de 0 et les envies redeviennent des idées
    ordinaires (risque R1 de l'analyse P3-b).
    """
    if not isinstance(donnees, dict):
        return donnees
    membres = donnees.get("membres")
    if isinstance(membres, dict):
        for membre in membres.values():
            if isinstance(membre, dict):
                membre.setdefault("avatar_kawaii", None)
    tickets = donnees.get("tickets")
    if isinstance(tickets, dict):
        for ticket in tickets.values():
            if isinstance(ticket, dict):
                ticket.setdefault("envie", None)
    donnees.setdefault("mouvements_etoiles", [])
    reglages = donnees.get("reglages")
    if isinstance(reglages, dict):
        reglages.setdefault("etoiles_actives", True)
        reglages.setdefault("prix_envie", 5)
    return donnees


def _migrer_1_8(donnees: dict[str, Any]) -> dict[str, Any]:
    """1.7 -> 1.8 (idempotente) : apparition des tâches récurrentes (lot P3-d).

    - Règles : ``apparition`` (« le_jour_meme ») et ``attendue_le`` (null).
      Toutes les règles existantes passent au mode « le jour même » ; une
      carte déjà créée pour une date future reste la carte ouverte.
    - Tickets : ``annonce_differee`` (false).

    Retour arrière en 1.7 : l'option et les dates attendues sont perdues à la
    prochaine écriture. Une règle qui attendait sa carte reste sans carte ; au
    retour en 1.8, cette étape remet « le_jour_meme » et le passage du travail
    planifié recalcule la date attendue (réparation, risque R6 de l'analyse
    P3-d).
    """
    if not isinstance(donnees, dict):
        return donnees
    regles = donnees.get("recurrences")
    if isinstance(regles, dict):
        for regle in regles.values():
            if isinstance(regle, dict):
                regle.setdefault("apparition", const.Apparition.LE_JOUR_MEME.value)
                regle.setdefault("attendue_le", None)
    tickets = donnees.get("tickets")
    if isinstance(tickets, dict):
        for ticket in tickets.values():
            if isinstance(ticket, dict):
                ticket.setdefault("annonce_differee", False)
    return donnees


def _migrer_1_9(donnees: dict[str, Any]) -> dict[str, Any]:
    """1.8 -> 1.9 (idempotente) : modèles de tâches (lot P3-e).

    - ``modeles`` : collection vide (objet indexé par identifiant). Une valeur
      qui n'est pas un objet est laissée telle quelle (le chargement la
      refusera, sans réécrire le fichier).
    - Tickets : ``modele_id`` (null) : aucun ticket existant n'est né d'un
      modèle.

    Retour arrière en 1.8 : les modèles et l'origine des tickets sont perdus à
    la prochaine écriture ; au retour en 1.9, cette étape remet une collection
    vide (il faut recréer les modèles). Les boutons restés au registre sont
    retirés au démarrage (risque R5 de l'analyse P3-e).
    """
    if not isinstance(donnees, dict):
        return donnees
    donnees.setdefault("modeles", {})
    tickets = donnees.get("tickets")
    if isinstance(tickets, dict):
        for ticket in tickets.values():
            if isinstance(ticket, dict):
                ticket.setdefault("modele_id", None)
    return donnees


def _migrer_1_10(donnees: dict[str, Any]) -> dict[str, Any]:
    """1.9 -> 1.10 (idempotente) : réglage de langue (lot P3-f).

    - Réglages : ``langue`` (``auto``, « Comme Home Assistant »). Une langue
      déjà présente (retour d'une version plus récente) est gardée.

    Retour arrière en 1.9 : le réglage est perdu à la prochaine écriture ; au
    retour en 1.10, cette étape le remet à ``auto`` (il faut le refaire).
    """
    if not isinstance(donnees, dict):
        return donnees
    reglages = donnees.get("reglages")
    if isinstance(reglages, dict):
        reglages.setdefault("langue", "auto")
    return donnees


def _migrer_1_11(donnees: dict[str, Any]) -> dict[str, Any]:
    """1.10 -> 1.11 (idempotente) : coups de main à vérifier (lot P3-g).

    - Tickets : ``verification`` (null) : aucun ticket n'attend.
    - Membres : ``coups_de_main_a_verifier`` (false) : aucun enfant n'est
      soumis à vérification.
    - Réglages : ``notifier_verification`` (true).

    Retour arrière en 1.10 (intégration 1.3.0) : le fichier se charge, les
    clés inconnues sont ignorées. Les étoiles en attente sont perdues (le
    ticket reste dans Fait, sans gain : un parent corrige le solde), le
    réglage et le mot d'un refus aussi. Au retour en 1.11, cette étape remet
    les défauts (risque R2 de l'analyse P3-g).
    """
    if not isinstance(donnees, dict):
        return donnees
    tickets = donnees.get("tickets")
    if isinstance(tickets, dict):
        for ticket in tickets.values():
            if isinstance(ticket, dict):
                ticket.setdefault("verification", None)
    membres = donnees.get("membres")
    if isinstance(membres, dict):
        for membre in membres.values():
            if isinstance(membre, dict):
                membre.setdefault("coups_de_main_a_verifier", False)
    reglages = donnees.get("reglages")
    if isinstance(reglages, dict):
        reglages.setdefault("notifier_verification", True)
    return donnees


def _migrer_1_12(
    donnees: dict[str, Any], *, langue_systeme: str | None = None
) -> dict[str, Any]:
    """1.11 -> 1.12 (idempotente) : envies proposées par les parents (lot P3-h).

    - Tickets : ``envie.proposee`` (null) dans chaque envie : toutes les envies
      existantes ont été écrites (ou choisies parmi les suggestions fixes).
    - ``envies_proposees`` : si la clé est **absente**, les quatre suggestions
      fixes d'avant (histoire, dessert, film, parc), pour tous les enfants, au
      ``prix_envie`` en vigueur (5 s'il est invalide, 50 au plus), avec les
      titres de la langue de la famille (``langue_serveur`` : réglage forcé,
      sinon la langue du système, sinon l'anglais). Une clé présente, même
      vide, est gardée : une famille qui a vidé sa liste la garde vide. Une
      valeur qui n'est pas un objet est laissée telle quelle (le chargement
      la refusera, sans réécrire le fichier).

    Retour arrière en 1.11 (intégration 1.4.0) : la collection et
    ``proposee`` sont perdus à la prochaine écriture ; les envies en attente
    gardent leur prix et leur réservation. Au retour en 1.12, cette étape
    repréremplit la liste (les changements faits entre-temps sont perdus).
    """
    if not isinstance(donnees, dict):
        return donnees
    tickets = donnees.get("tickets")
    if isinstance(tickets, dict):
        for ticket in tickets.values():
            envie = ticket.get("envie") if isinstance(ticket, dict) else None
            if isinstance(envie, dict):
                envie.setdefault("proposee", None)
    if "envies_proposees" not in donnees:
        reglages = donnees.get("reglages")
        if not isinstance(reglages, dict):
            reglages = {}
        reglage_langue = reglages.get("langue", const.LANGUE_AUTO)
        langue = langue_serveur(
            reglage_langue if isinstance(reglage_langue, str) else const.LANGUE_AUTO,
            langue_systeme,
        )
        donnees["envies_proposees"] = envies_proposees.initiales(
            envies_proposees.prix_initial(reglages.get("prix_envie")),
            langue,
            datetime.now(UTC),
        )
    return donnees


def _migrer_1_13(donnees: dict[str, Any]) -> dict[str, Any]:
    """1.12 -> 1.13 (idempotente) : heure d'apparition des règles (lot P3-i).

    - Règles : ``heure_apparition`` (null) : toutes les règles gardent la
      naissance à minuit de P3-d.

    Retour arrière en 1.12 (intégration 1.5.0) : le fichier se charge, la
    clé est ignorée puis perdue à la prochaine écriture. Une carte attendue
    aujourd'hui ou avant naît au démarrage de la 1.5.0, les suivantes à
    minuit. Au retour en 1.13, cette étape remet null : l'heure est à
    ressaisir.
    """
    if not isinstance(donnees, dict):
        return donnees
    recurrences = donnees.get("recurrences")
    if isinstance(recurrences, dict):
        for regle in recurrences.values():
            if isinstance(regle, dict):
                regle.setdefault("heure_apparition", None)
    return donnees


def _migrer_1_14(donnees: dict[str, Any]) -> dict[str, Any]:
    """1.13 -> 1.14 (idempotente) : cartes récurrentes dépassées (lot P3-j).

    - Règles : ``si_depassee`` (``garder``) : une carte en retard reste, comme
      avant, tant qu'un parent n'a pas choisi ;
    - Tickets : ``retiree`` (false) et ``sursis_le`` (null).

    Retour arrière en 1.13 (intégration 1.6.0) : le fichier se charge, les
    clés sont ignorées puis perdues à la prochaine écriture. Les cartes
    retirées restent archivées et non faites. Au retour en 1.14, cette étape
    remet ``garder`` : l'option est à ressaisir.
    """
    if not isinstance(donnees, dict):
        return donnees
    recurrences = donnees.get("recurrences")
    if isinstance(recurrences, dict):
        for regle in recurrences.values():
            if isinstance(regle, dict):
                regle.setdefault("si_depassee", const.SiDepassee.GARDER.value)
    tickets = donnees.get("tickets")
    if isinstance(tickets, dict):
        for ticket in tickets.values():
            if isinstance(ticket, dict):
                ticket.setdefault("retiree", False)
                ticket.setdefault("sursis_le", None)
    return donnees


def _migrer_1_15(donnees: dict[str, Any]) -> dict[str, Any]:
    """1.14 -> 1.15 (idempotente) : limite d'envies par jour (lot P3-k).

    - Réglages : ``limite_envies_jour`` (``aucune``) : pas de limite, comme
      avant, tant qu'un parent n'a pas choisi ;
    - Membres : ``limite_envies_jour`` (``famille``).

    Retour arrière en 1.14 (intégration 1.7.0) : le fichier se charge, les
    clés sont ignorées puis perdues à la prochaine écriture. Au retour en
    1.15, cette étape remet les valeurs par défaut : les limites sont à
    ressaisir.
    """
    if not isinstance(donnees, dict):
        return donnees
    reglages = donnees.get("reglages")
    if isinstance(reglages, dict):
        reglages.setdefault("limite_envies_jour", const.LIMITE_AUCUNE)
    membres = donnees.get("membres")
    if isinstance(membres, dict):
        for membre in membres.values():
            if isinstance(membre, dict):
                membre.setdefault("limite_envies_jour", const.LIMITE_FAMILLE)
    return donnees


def _migrer_1_16(donnees: dict[str, Any]) -> dict[str, Any]:
    """1.15 -> 1.16 (idempotente) : assistants IA (lot P3-n).

    - ``assistants`` : le réglage « Assistants IA », éteint (``actif``
      faux, ``declaree`` faux : l'API LLM n'est pas déclarée dans HA) ;
    - ``journal_assistants`` : vide.

    Retour arrière en 1.15 (intégration 1.8.2) : le fichier se charge, les
    clés sont ignorées puis perdues à la prochaine écriture. Au retour en
    1.16, cette étape remet les assistants éteints : à rallumer.
    """
    if not isinstance(donnees, dict):
        return donnees
    donnees.setdefault("assistants", copy.deepcopy(const.ASSISTANTS_PAR_DEFAUT))
    donnees.setdefault("journal_assistants", [])
    return donnees


def _migrer_1_17(donnees: dict[str, Any]) -> dict[str, Any]:
    """1.16 -> 1.17 (idempotente) : références des tickets créés (lot P3-p).

    ``references_tickets`` : vide. Aucun ticket d'avant n'a de référence.

    Retour arrière en 1.16 (intégration 1.9.0) : le fichier se charge, la clé
    est ignorée puis perdue à la prochaine écriture. Les tickets restent. Au
    retour en 1.17, un appel rejoué avec une référence d'avant crée un
    nouveau ticket.
    """
    if not isinstance(donnees, dict):
        return donnees
    donnees.setdefault("references_tickets", {})
    return donnees


# Version cible (majeure, mineure) -> étape qui y mène depuis la version
# précédente.
MIGRATIONS: dict[tuple[int, int], EtapeMigration] = {
    (1, 2): _migrer_1_2,
    (1, 3): _migrer_1_3,
    (1, 4): _migrer_1_4,
    (1, 5): _migrer_1_5,
    (1, 6): _migrer_1_6,
    (1, 7): _migrer_1_7,
    (1, 8): _migrer_1_8,
    (1, 9): _migrer_1_9,
    (1, 10): _migrer_1_10,
    (1, 11): _migrer_1_11,
    (1, 12): _migrer_1_12,
    (1, 13): _migrer_1_13,
    (1, 14): _migrer_1_14,
    (1, 15): _migrer_1_15,
    (1, 16): _migrer_1_16,
    (1, 17): _migrer_1_17,
}

# Étapes qui reçoivent ``langue_systeme`` (lot P3-h) ; les autres gardent leur
# signature à un argument.
ETAPES_AVEC_LANGUE: frozenset[tuple[int, int]] = frozenset({(1, 12)})


def migrer(
    ancienne_majeure: int,
    ancienne_mineure: int,
    donnees: dict[str, Any],
    *,
    langue_systeme: str | None = None,
) -> dict[str, Any]:
    """Amène des données d'une version antérieure à la version courante.

    Les versions et les étapes sont lues au moment de l'appel, ce qui permet
    aux tests de les remplacer. ``langue_systeme`` (``hass.config.language``)
    n'est passée qu'aux étapes de ``ETAPES_AVEC_LANGUE``.
    """
    courante = (const.STORAGE_VERSION, const.STORAGE_MINOR_VERSION)
    ancienne = (ancienne_majeure, ancienne_mineure)

    if ancienne_majeure > const.STORAGE_VERSION:
        raise VersionStockageIncompatible(
            f"Données en version {ancienne_majeure}.{ancienne_mineure}, plus "
            f"récente que la version {courante[0]}.{courante[1]} prise en charge : "
            "mettez à jour l'intégration Kanban familial"
        )
    if ancienne_majeure == const.STORAGE_VERSION and ancienne > courante:
        # Version mineure plus récente : rétrocompatible par contrat.
        return donnees

    etapes = sorted(cible for cible in MIGRATIONS if ancienne < cible <= courante)
    majeures_couvertes = {cible[0] for cible in etapes}
    for majeure in range(ancienne_majeure + 1, const.STORAGE_VERSION + 1):
        if majeure not in majeures_couvertes:
            raise VersionStockageIncompatible(
                f"Aucune migration des données {ancienne_majeure}."
                f"{ancienne_mineure} vers la version {majeure}"
            )

    resultat = copy.deepcopy(donnees)
    for cible in etapes:
        _LOGGER.info("Migration du stockage vers la version %s.%s", *cible)
        if cible in ETAPES_AVEC_LANGUE:
            resultat = MIGRATIONS[cible](resultat, langue_systeme=langue_systeme)
        else:
            resultat = MIGRATIONS[cible](resultat)
    return resultat


class KanbanStore(Store[dict[str, Any]]):
    """Store dont la migration passe par ``migrer``."""

    async def _async_migrate_func(
        self,
        old_major_version: int,
        old_minor_version: int,
        old_data: dict[str, Any],
    ) -> dict[str, Any]:
        """Appelée par HA quand la version du fichier diffère.

        HA réécrit le fichier juste après cette méthode. Les données migrées
        sont donc d'abord relues comme au chargement : un fichier illisible
        lève ``ErreurValidation`` ici et reste intact sur le disque.
        """
        resultat = migrer(
            old_major_version,
            old_minor_version,
            old_data,
            langue_systeme=self.hass.config.language,
        )
        # Import tardif : manager.py importe ce module.
        from .manager import KanbanManager

        KanbanManager(self.hass, self).verifier_donnees(resultat)
        return resultat


def creer_store(hass: HomeAssistant) -> KanbanStore:
    """Crée le Store du fichier .storage/kanban_familial."""
    return KanbanStore(
        hass,
        const.STORAGE_VERSION,
        const.STORAGE_KEY,
        private=True,
        atomic_writes=True,
        minor_version=const.STORAGE_MINOR_VERSION,
    )
