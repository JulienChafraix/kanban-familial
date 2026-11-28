"""Constantes de l'intégration Kanban familial."""

from __future__ import annotations

from enum import StrEnum
from typing import Any, Final

DOMAIN: Final = "kanban_familial"
TITRE_ENTREE: Final = "Kanban familial"

# Fichier .storage/kanban_familial. Toute évolution du format passe par une
# migration enregistrée dans storage.MIGRATIONS.
STORAGE_KEY: Final = DOMAIN
STORAGE_VERSION = 1
STORAGE_MINOR_VERSION = 1


class Statut(StrEnum):
    """Colonnes du tableau."""

    IDEE = "idee"
    A_FAIRE = "a_faire"
    EN_COURS = "en_cours"
    EN_ATTENTE = "en_attente"
    FAIT = "fait"


class Priorite(StrEnum):
    """Priorité d'un ticket."""

    BASSE = "basse"
    NORMALE = "normale"
    HAUTE = "haute"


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

REGLAGES_PAR_DEFAUT: Final[dict[str, Any]] = {
    "boite_a_idees": True,
    "enfants_creent_directement": False,
    "limite_en_cours_active": False,
    "limite_en_cours": 3,
    "archiver_fait": True,
    "archiver_fait_apres_jours": 14,
}
