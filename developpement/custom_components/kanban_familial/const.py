"""Constantes de l'intégration Kanban familial."""

from __future__ import annotations

from datetime import time, timedelta
from enum import StrEnum
import re
from typing import Any, Final

from homeassistant.const import Platform

DOMAIN: Final = "kanban_familial"
TITRE_ENTREE: Final = "Kanban familial"

# Fichier .storage/kanban_familial. Toute évolution du format passe par une
# migration enregistrée dans storage.MIGRATIONS.
STORAGE_KEY: Final = DOMAIN
STORAGE_VERSION = 1
# 1.2 (lot P1-b) : champs version, archive_le et pris_par des tickets ; limite
# d'en-cours active par défaut.
# 1.3 (lot P1-d) : picto et nature des tickets, nature par défaut des projets,
# picto et nature du modèle des règles de récurrence.
# 1.4 (lot P2-a) : archivage des membres et des groupes (champ archive).
# 1.5 (lot P2-b) : cree_par_systeme des tickets, relance_faite de l'attente,
# notifications_coupees des membres, réglages notifier_*.
# 1.6 (lot P3-a) : version, derniere_date, dernier_membre et terminee_le des
# règles de récurrence.
# 1.7 (lot P3-b) : avatar_kawaii des membres, envie des tickets, journal
# mouvements_etoiles, réglages etoiles_actives et prix_envie.
# 1.8 (lot P3-d) : apparition et attendue_le des règles de récurrence,
# annonce_differee des tickets.
# 1.9 (lot P3-e) : collection modeles (modèles de tâches), modele_id des
# tickets.
# 1.10 (lot P3-f) : réglage langue.
# 1.11 (P3-g) : vérification des coups de main (verification des tickets,
# coups_de_main_a_verifier des membres, réglage notifier_verification).
# 1.12 (lot P3-h) : collection envies_proposees, proposee des envies.
# 1.13 (lot P3-i) : heure_apparition des règles de récurrence.
# 1.14 (lot P3-j) : si_depassee des règles de récurrence, retiree et sursis_le
# des tickets.
# 1.15 (lot P3-k) : limite_envies_jour des réglages et des membres.
# 1.16 (lot P3-n) : réglages des assistants IA (assistants) et journal des
# gestes faits par un assistant (journal_assistants).
# 1.17 (lot P3-p) : collection references_tickets (compte et référence des
# tickets créés par create_ticket avec une référence).
STORAGE_MINOR_VERSION = 17

# Options de l'entrée (flux d'options, réservé aux administrateurs HA) :
# identifiants des comptes HA des écrans partagés (tablette murale).
OPTION_ECRANS_PARTAGES: Final = "ecrans_partages"

# Version du format des messages de l'API WebSocket (champ protocole de
# l'instantané). À augmenter en cas de changement incompatible.
PROTOCOLE_WS: Final = 1

# Codes d'erreur WebSocket propres à l'intégration (unauthorized,
# invalid_format et not_found reprennent ceux de websocket_api).
ERR_VERSION_CONFLICT: Final = "version_conflict"
ERR_CONFLICT: Final = "conflict"
ERR_NOT_LOADED: Final = "not_loaded"
# Limite d'en-cours d'un enfant atteinte (décision Q3 du 28/11/2026).
ERR_LIMITE_EN_COURS: Final = "limite_en_cours"
# Lot P3-b : un enfant n'a pas assez d'étoiles pour une envie (clé manque).
ERR_ETOILES_INSUFFISANTES: Final = "etoiles_insuffisantes"
# Lot P3-k : un enfant a déjà demandé toutes ses envies du jour.
ERR_LIMITE_ENVIES: Final = "limite_envies"
# Lot P3-n : refus propres aux assistants IA (API LLM de HA).
ERR_ASSISTANT_ETEINT: Final = "assistant_eteint"
ERR_ASSISTANT_COMPTE_REFUSE: Final = "assistant_compte_refuse"
ERR_ASSISTANT_LECTURE_SEULE: Final = "assistant_lecture_seule"


class Statut(StrEnum):
    """Colonnes du tableau."""

    IDEE = "idee"
    A_FAIRE = "a_faire"
    EN_COURS = "en_cours"
    EN_ATTENTE = "en_attente"
    FAIT = "fait"


# Statuts d'un ticket « ouvert » pour les entités (lot P2-a) : listes todo
# (needs_action), capteurs de retard et calendrier des échéances.
STATUTS_OUVERTS: Final = frozenset({Statut.A_FAIRE, Statut.EN_COURS, Statut.EN_ATTENTE})


class TypeNotification(StrEnum):
    """Types de notification aux parents (lot P2-b, 3.10)."""

    ASSIGNATION = "assignation"
    FAIT_ENFANT = "fait_enfant"
    IDEE = "idee"
    RELANCE = "relance"
    # Lot P3-g : un coup de main d'enfant attend la vérification d'un parent.
    VERIFICATION = "verification"


class Priorite(StrEnum):
    """Priorité d'un ticket."""

    BASSE = "basse"
    NORMALE = "normale"
    HAUTE = "haute"


class Nature(StrEnum):
    """Nature d'une tâche : seul un coup de main rapporte une étoile (P3-b)."""

    OBLIGATOIRE = "obligatoire"
    COUP_DE_MAIN = "coup_de_main"


class Role(StrEnum):
    """Rôle d'un membre de la famille."""

    PARENT = "parent"
    ENFANT = "enfant"


class RegleAuto(StrEnum):
    """Règle de calcul des membres d'un groupe par défaut."""

    PARENT = "parent"
    ENFANT = "enfant"
    TOUS = "tous"


class BaseRecurrence(StrEnum):
    """Point de départ du calcul de l'occurrence suivante."""

    DATES_FIXES = "dates_fixes"
    APRES_FIN = "apres_fin"


class ModeQui(StrEnum):
    """Qui fait une tâche récurrente."""

    TOUR_DE_ROLE = "tour_de_role"
    ENSEMBLE = "ensemble"
    PREMIER = "premier"


class Apparition(StrEnum):
    """Quand naît la carte suivante d'une tâche récurrente (lot P3-d)."""

    LE_JOUR_MEME = "le_jour_meme"
    DES_QUE_FAITE = "des_que_faite"


class SiDepassee(StrEnum):
    """Que devient une carte récurrente dont le jour est passé (lot P3-j)."""

    GARDER = "garder"
    RETIRER = "retirer"


class TypeFin(StrEnum):
    """Fin d'une règle de récurrence."""

    JAMAIS = "jamais"
    LE = "le"
    APRES = "apres"


GROUPE_PARENTS: Final = "parents"
GROUPE_ENFANTS: Final = "enfants"
GROUPE_TOUT_LE_MONDE: Final = "tout_le_monde"

# (id, nom, règle) des groupes par défaut, dans l'ordre d'affichage.
GROUPES_PAR_DEFAUT: Final[tuple[tuple[str, str, RegleAuto], ...]] = (
    (GROUPE_PARENTS, "Parents", RegleAuto.PARENT),
    (GROUPE_ENFANTS, "Enfants", RegleAuto.ENFANT),
    (GROUPE_TOUT_LE_MONDE, "Tout le monde", RegleAuto.TOUS),
)

# (id, nom, icône, couleur) des projets créés au premier démarrage.
PROJETS_PAR_DEFAUT: Final[tuple[tuple[str, str, str, str], ...]] = (
    ("quotidien", "Quotidien", "mdi:calendar-check", "#4f46e5"),
    ("maison", "Maison", "mdi:home", "#b45309"),
    ("vacances", "Vacances", "mdi:beach", "#0891b2"),
    ("ecole", "École", "mdi:school", "#65a30d"),
)

# Projets créés au premier démarrage dont la nature par défaut n'est pas
# coup_de_main (décision du 29/11/2026, maquette Parametres v18). Le projet est
# reconnu par son identifiant, qui ne change pas quand on le renomme.
NATURES_PROJETS_PAR_DEFAUT: Final[dict[str, Nature]] = {"ecole": Nature.OBLIGATOIRE}

# Lot P3-k : limite d'envies par jour. Un entier, ou l'un de ces textes :
# « aucune » (pas de limite) et, pour un enfant, « famille » (celle du réglage
# de la famille). Jamais null : les trois états se lisent sans ambiguïté.
LIMITE_AUCUNE: Final = "aucune"
LIMITE_FAMILLE: Final = "famille"

REGLAGES_PAR_DEFAUT: Final[dict[str, Any]] = {
    "boite_a_idees": True,
    "enfants_creent_directement": False,
    # Active par défaut, pour les enfants seulement (décision Q3 du 28/11/2026).
    "limite_en_cours_active": True,
    "limite_en_cours": 3,
    "archiver_fait": True,
    "archiver_fait_apres_jours": 14,
    # Lot P2-b : notifications aux parents, par type, pour toute la famille.
    "notifier_assignation": True,
    "notifier_fait_enfant": True,
    "notifier_idee": True,
    "notifier_relance": True,
    # Lot P3-b : étoiles du mode enfants et prix d'une envie.
    "etoiles_actives": True,
    "prix_envie": 5,
    # Lot P3-f : langue du panneau, de la carte et des notifications.
    # « auto » : comme Home Assistant (le profil pour les écrans, la langue du
    # système pour les notifications).
    "langue": "auto",
    # Lot P3-g : « Un coup de main attend ma vérification ».
    "notifier_verification": True,
    # Lot P3-k : envies par jour et par enfant, pour toute la famille.
    "limite_envies_jour": LIMITE_AUCUNE,
}

# Lot P3-f : valeurs que reglages/modifier accepte pour « langue ». Une
# troisième langue s'ajoute ici, avec son module dans langues/ et son
# dictionnaire dans le panneau.
LANGUE_AUTO: Final = "auto"
LANGUES_REGLAGE: Final = (LANGUE_AUTO, "fr", "en")
# Forme d'un code de langue relu dans le stockage : une version plus récente
# peut en avoir écrit un que celle-ci ne connaît pas (traité comme « auto »).
RE_CODE_LANGUE: Final = re.compile(r"[a-z]{2,3}")

# Bornes des réglages acceptées par l'API (lot P1-d). Le modèle ne borne que
# le minimum : une valeur déjà stockée au-delà reste lisible.
LIMITE_EN_COURS_MAX: Final = 20
JOURS_FAIT_VISIBLES_MAX: Final = 365
# Lot P3-b : prix d'une envie (1 à 20, comme la maquette Parametres).
PRIX_ENVIE_MAX: Final = 20
# Lot P3-k : limite d'envies par jour, de 1 à 10 (famille et enfant).
LIMITE_ENVIES_MAX: Final = 10
# Lot P3-h : envies proposées par les parents. Prix de 1 à 50 (le modèle ne
# borne que le minimum), titre de 100 caractères au plus, 50 envies actives
# au plus, 20 enfants au plus pour une envie « pour certains ».
PRIX_ENVIE_PROPOSEE_MAX: Final = 50
ENVIE_PROPOSEE_TITRE_MAX: Final = 100
ENVIES_PROPOSEES_MAX: Final = 50
ENVIE_PROPOSEE_ENFANTS_MAX: Final = 20

# Tâches récurrentes (lot P3-a) : bornes de la rotation, de la fin « après N
# fois » et de l'aperçu des prochaines cartes ; horizon de calcul des dates.
RECURRENCE_MEMBRES_MAX: Final = 20
RECURRENCE_FOIS_MAX: Final = 999
APERCU_MAX: Final = 5
APERCU_DEFAUT: Final = 3
HORIZON_RECURRENCE_ANS: Final = 20
# Début et date de fin d'une règle acceptés à la saisie (création,
# modification, aperçu) : d'un an avant aujourd'hui à 5 ans après.
RECURRENCE_SAISIE_PASSE_ANS: Final = 1
RECURRENCE_SAISIE_FUTUR_ANS: Final = 5

# Longueur maximale d'un picto, en points de code (suites ZWJ comprises).
PICTO_LONGUEUR_MAX: Final = 32

# Panneau « Kanban » de la barre latérale (lot P1-c).
URL_PANNEAU: Final = "kanban-familial"
COMPOSANT_PANNEAU: Final = "kanban-familial-panel"
TITRE_PANNEAU: Final = "Kanban"
ICONE_PANNEAU: Final = "mdi:view-column"
# Dossier frontend/ de l'intégration, servi sans authentification (code seul).
URL_STATIQUE: Final = "/kanban_familial_static"
FICHIER_PANNEAU: Final = "kanban-familial-panel.js"
# Chargeur léger de la carte Lovelace (lot P3-c), ajouté aux modules du
# frontend : il importe le bundle du panneau à la demande.
FICHIER_CARTE: Final = "kanban-familial-carte.js"

# Entités (lot P2-a). Un seul appareil « Kanban » (même titre que le panneau)
# regroupe les listes todo, les capteurs et le calendrier.
PLATEFORMES: Final = (
    Platform.BUTTON,
    Platform.CALENDAR,
    Platform.SENSOR,
    Platform.TODO,
)
ID_APPAREIL: Final = "kanban"
NOM_APPAREIL: Final = TITRE_PANNEAU
# todo.kanban_<projet>, sensor.kanban_<membre>_<clé>, calendar.kanban_echeances
PREFIXE_ENTITE: Final = "kanban"
CLES_CAPTEURS: Final = ("a_faire", "en_cours", "en_retard", "fait_semaine")
# Nombre de titres donnés en attribut d'un capteur.
TITRES_MAX: Final = 5
# Durée d'un événement du calendrier pour une échéance avec une heure : un
# événement de durée nulle ne passerait jamais à l'état « on ».
DUREE_ECHEANCE: Final = timedelta(minutes=30)

# Actions kanban_familial.* (lot P2-b, 3.1).
SERVICE_CREER: Final = "create_ticket"
SERVICE_DEPLACER: Final = "move_ticket"
SERVICE_ASSIGNER: Final = "assign_ticket"
SERVICE_ARCHIVER_FAITS: Final = "archive_done"
# Lot P3-e : déclencher un modèle de tâche (nom du brief).
SERVICE_APPLIQUER_MODELE: Final = "appliquer_modele"
# Lot P3-g : valider ou refuser un coup de main à vérifier (nom du brief).
SERVICE_VERIFIER: Final = "verifier_coup_de_main"
# Lot P3-p.
SERVICE_MES_TACHES: Final = "mes_taches"
SERVICES: Final = (
    SERVICE_CREER,
    SERVICE_DEPLACER,
    SERVICE_ASSIGNER,
    SERVICE_ARCHIVER_FAITS,
    SERVICE_APPLIQUER_MODELE,
    SERVICE_VERIFIER,
    SERVICE_MES_TACHES,
)
# Lot P3-p : longueur d'une référence de create_ticket (espaces autour
# retirés), et numéro du contrat de la réponse de mes_taches. Une clé de plus
# ne le change pas ; une clé retirée ou de sens différent l'augmente.
REFERENCE_MAX: Final = 64
CONTRAT_MES_TACHES: Final = 1

# Événements du bus (lot P2-b, 3.7).
EVENEMENT_CREE: Final = f"{DOMAIN}_ticket_created"
EVENEMENT_DEPLACE: Final = f"{DOMAIN}_ticket_moved"
EVENEMENT_ASSIGNE: Final = f"{DOMAIN}_ticket_assigned"
EVENEMENT_ARCHIVE: Final = f"{DOMAIN}_ticket_archived"
EVENEMENT_RELANCE: Final = f"{DOMAIN}_ticket_reminder"
# Lot P3-g : étapes de la vérification d'un coup de main.
EVENEMENT_VERIFICATION: Final = f"{DOMAIN}_ticket_review"
EVENEMENTS: Final = (
    EVENEMENT_CREE,
    EVENEMENT_DEPLACE,
    EVENEMENT_ASSIGNE,
    EVENEMENT_ARCHIVE,
    EVENEMENT_RELANCE,
    EVENEMENT_VERIFICATION,
)

# Travail quotidien (lot P2-b, 3.8) : archivage et relance, à l'heure locale
# de HA. 8 h fixe, sans réglage (confirmé le 30/11/2026).
HEURE_TRAVAIL: Final = time(8, 0)
# Naissance des cartes attendues des tâches récurrentes (lot P3-d) : minuit,
# heure locale de HA. Le passage de 8 h et le démarrage servent de filet.
HEURE_NAISSANCE: Final = time(0, 0)

# Notifications (lot P2-b, 3.11).
TITRE_NOTIFICATION_MAX: Final = 80
GROUPE_NOTIFICATIONS: Final = "kanban_familial"
TAG_TEST: Final = "kanban_familial_test"

# ---------------------------------------------------------------------------
# Lot P3-b : étoiles, envies et avatars kawaii
# ---------------------------------------------------------------------------

# Correction d'un solde par un parent : de -999 à 999, jamais 0 ; motif
# facultatif. Journal : 200 mouvements au plus par lecture, 50 par défaut.
CORRECTION_ETOILES_MAX: Final = 999
MOTIF_CORRECTION_MAX: Final = 200
JOURNAL_ETOILES_MAX: Final = 200
JOURNAL_ETOILES_DEFAUT: Final = 50

# Avatars kawaii embarqués dans le panneau (champ avatar_kawaii d'un membre).
# Contrôlés à l'écriture ; à la lecture, tout identifiant bien formé passe
# (une version plus récente peut en ajouter).
AVATARS_KAWAII: Final = (
    "renard",
    "ours",
    "chat",
    "lapin",
    "panda",
    "grenouille",
    "poussin",
    "koala",
    "chien",
    "souris",
    "pingouin",
    "hibou",
)

# Capteur sensor.kanban_<enfant>_etoiles_semaine (enfants actifs seulement).
CLE_CAPTEUR_ETOILES: Final = "etoiles_semaine"


class TypeMouvement(StrEnum):
    """Type d'un mouvement du journal des étoiles (champ nouveau en 1.7)."""

    GAIN = "gain"
    RETRAIT = "retrait"
    RESERVATION = "reservation"
    DEBIT = "debit"
    REMBOURSEMENT = "remboursement"
    CORRECTION = "correction"


class CauseMouvement(StrEnum):
    """Ce qui a causé un mouvement d'étoiles."""

    FAIT = "fait"
    SORTIE_FAIT = "sortie_fait"
    NATURE = "nature"
    ASSIGNES = "assignes"
    ENVIE = "envie"
    VALIDEE = "validee"
    ECARTEE = "ecartee"
    ARCHIVEE = "archivee"
    SUPPRIMEE = "supprimee"
    CORRECTION = "correction"


class EtatEnvie(StrEnum):
    """État d'une envie : étoiles mises de côté, prises, ou rendues."""

    RESERVEE = "reservee"
    DEBITEE = "debitee"
    REMBOURSEE = "remboursee"


class PourEnvie(StrEnum):
    """À qui s'adresse une envie proposée par les parents (lot P3-h)."""

    TOUS = "tous"
    CERTAINS = "certains"


# ---------------------------------------------------------------------------
# Lot P3-e : modèles de tâches
# ---------------------------------------------------------------------------


class PourModele(StrEnum):
    """À qui s'adresse un modèle de tâche (lot P3-e)."""

    CHACUN = "chacun"
    ENSEMBLE = "ensemble"
    GROUPE = "groupe"


class TypeEcheanceModele(StrEnum):
    """Échéance relative d'un modèle, calculée au déclenchement (lot P3-e)."""

    AUCUNE = "aucune"
    AUJOURD_HUI = "aujourd_hui"
    DEMAIN = "demain"
    DANS_N_JOURS = "dans_n_jours"


MODELE_NOM_MAX: Final = 60
MODELE_MEMBRES_MAX: Final = 20
MODELE_JOURS_MAX: Final = 365
# Tickets qu'un « Annuler » peut archiver en une fois.
MODELE_ANNULER_MAX: Final = 50
# Modèles qu'accepte modele/ordonner.
MODELES_ORDONNER_MAX: Final = 200
# button.kanban_modele_<slug>, unique_id modele_<id>.
PREFIXE_BOUTON_MODELE: Final = "modele"

# ---------------------------------------------------------------------------
# Lot P3-g : coups de main à vérifier
# ---------------------------------------------------------------------------


class EtatVerification(StrEnum):
    """État de la vérification d'un coup de main (champ ``verification``)."""

    A_VERIFIER = "a_verifier"
    REFUSEE = "refusee"


class DecisionVerification(StrEnum):
    """Décision d'un parent sur un coup de main à vérifier."""

    VALIDER = "valider"
    PAS_ENCORE = "pas_encore"


class EtapeVerification(StrEnum):
    """Étape publiée par l'événement ``kanban_familial_ticket_review``."""

    A_VERIFIER = "a_verifier"
    VALIDEE = "validee"
    REFUSEE = "refusee"
    ABANDONNEE = "abandonnee"


# Mot facultatif du parent qui dit « Pas encore » (caractères).
MOT_MAX: Final = 200
# Capteur global sensor.kanban_a_verifier (unique_id a_verifier, comme le calendrier).
CLE_CAPTEUR_A_VERIFIER: Final = "a_verifier"
# Identifiant d'action du bouton « Valider » d'une notification :
# KANBAN_FAMILIAL_VALIDER_<ticket_id>_<jeton>.
PREFIXE_ACTION_NOTIF: Final = "KANBAN_FAMILIAL_VALIDER_"
# Événement de l'app Companion à l'appui d'un bouton de notification.
EVENEMENT_ACTION_NOTIF: Final = "mobile_app_notification_action"
# Liens du panneau ouverts par la notification « à vérifier ».
CHEMIN_A_VERIFIER: Final = f"/{URL_PANNEAU}/a-verifier"


# ---------------------------------------------------------------------------
# Lot P3-n : assistants IA (API LLM de Home Assistant, servie par le serveur
# MCP et les agents de conversation d'Assist)
# ---------------------------------------------------------------------------

# Identifiant et nom de l'API LLM déclarée dans HA (une seule par
# installation : l'intégration n'a qu'une entrée).
LLM_API_ID: Final = DOMAIN
LLM_API_NOM: Final = "Kanban familial"
# Préfixe des noms des gestes (obligatoire pour une intégration en 2027.3).
PREFIXE_GESTE: Final = f"{DOMAIN}__"
# Journal des gestes faits par un assistant : les 100 derniers.
JOURNAL_ASSISTANTS_MAX: Final = 100
# Longueur maximale d'une description (schéma des commandes WebSocket).
DESCRIPTION_MAX: Final = 10_000
# Une note ajoutée par ``noter`` : 280 caractères au plus.
NOTE_MAX: Final = 280
# Tâches par réponse : 50 au plus (10 pour une recherche), avec le total.
TACHES_MAX: Final = 50
RECHERCHE_MAX: Final = 10
RECHERCHE_TEXTE_MAX: Final = 100
# Tâches archivées lisibles par un assistant (recherche avec les faites).
ARCHIVES_ASSISTANTS_JOURS: Final = 30
# Archivage par lot : faites depuis 0 à 365 jours.
ARCHIVER_JOURS_MAX: Final = 365
# Sauvegarde différée du journal (lectures et refus), en secondes.
DELAI_JOURNAL_ASSISTANTS: Final = 10
# Titre d'une tâche dans le journal : 60 caractères au plus.
JOURNAL_TITRE_MAX: Final = 60
# Tickets cités par une ligne du journal : 5 au plus.
JOURNAL_TICKETS_MAX: Final = 5


class ModeAssistants(StrEnum):
    """Ce que les assistants peuvent faire (réglage « Assistants IA »)."""

    LIRE = "lire"
    AGIR = "agir"


ASSISTANTS_PAR_DEFAUT: Final[dict[str, Any]] = {
    "actif": False,
    "mode": ModeAssistants.AGIR.value,
    "comptes": [],
    "etoiles": False,
    "declaree": False,
    "version": 1,
}
