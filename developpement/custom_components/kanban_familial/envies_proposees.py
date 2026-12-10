"""Envies proposées par les parents (lot P3-h) : règles pures, sans ``hass``.

Une seule définition de « qui voit quoi » et de l'ordre d'affichage, utilisée
par les droits, le gestionnaire et les tests ; plus le préremplissage des
quatre envies d'avant 1.5.0, à la migration et à la première installation.
"""

from __future__ import annotations

from datetime import datetime
from typing import Any, Final
import uuid

from .const import PRIX_ENVIE_PROPOSEE_MAX, REGLAGES_PAR_DEFAUT, PourEnvie
from .langues import textes_pour
from .models import EnvieProposee

# Les quatre suggestions fixes du panneau jusqu'à 1.4.0, dans leur ordre, avec
# leur picto (le toboggan du parc, U+1F6DD, est celui du code : rien ne change
# à la migration).
IDS_INITIALES: Final[tuple[tuple[str, str], ...]] = (
    ("histoire", "\U0001f4d6"),
    ("dessert", "\U0001f368"),
    ("film", "\U0001f3ac"),
    ("parc", "\U0001f6dd"),
)
PRIX_DEFAUT: Final[int] = REGLAGES_PAR_DEFAUT["prix_envie"]
# Champs modifiables d'une envie proposée (l'ordre et le retrait ont leurs
# commandes) : une seule définition, pour le gestionnaire et l'API WebSocket.
CHAMPS_MODIFIABLES: Final[tuple[str, ...]] = (
    "titre",
    "picto",
    "prix",
    "pour",
    "enfants",
    "une_seule_fois",
)


def prix_initial(valeur: Any) -> int:
    """Prix des envies préremplies : ``prix_envie`` en vigueur, borné à 1..50.

    Un prix absent, mal typé ou inférieur à 1 vaut le prix par défaut (5).
    """
    if isinstance(valeur, bool) or not isinstance(valeur, int) or valeur < 1:
        return PRIX_DEFAUT
    return min(valeur, PRIX_ENVIE_PROPOSEE_MAX)


def initiales(
    prix: int, langue: str, maintenant: datetime
) -> dict[str, dict[str, Any]]:
    """Les quatre envies préremplies, en forme JSON, indexées par identifiant.

    Pour tous les enfants, sans « Une seule fois », ordre 1 à 4, version 1,
    sans auteur ; titres dans ``langue`` (l'anglais pour une langue sans
    textes).
    """
    textes = textes_pour(langue)
    horodatage = maintenant.isoformat()
    resultat: dict[str, dict[str, Any]] = {}
    for rang, (cle, picto) in enumerate(IDS_INITIALES, start=1):
        ident = uuid.uuid4().hex
        resultat[ident] = {
            "id": ident,
            "titre": textes.envie_initiale(cle),
            "picto": picto,
            "prix": prix,
            "pour": PourEnvie.TOUS.value,
            "enfants": [],
            "une_seule_fois": False,
            "ordre": float(rang),
            "archive": False,
            "version": 1,
            "cree_par": None,
            "cree_le": horodatage,
            "maj_le": horodatage,
        }
    return resultat


def visible_pour(envie: EnvieProposee, enfant_id: str) -> bool:
    """L'envie est proposée à cet enfant : active, et pour tous ou pour lui."""
    return not envie.archive and (
        envie.pour == PourEnvie.TOUS or enfant_id in envie.enfants
    )


def cle_tri_enfant(envie: EnvieProposee) -> tuple[int, float, datetime, str]:
    """Ordre de l'écran « Choisis une envie » : prix croissant, puis rang."""
    return (envie.prix, envie.ordre, envie.cree_le, envie.id)


def cle_tri_parents(envie: EnvieProposee) -> tuple[float, datetime, str]:
    """Ordre de la liste des Paramètres : le rang choisi par les parents."""
    return (envie.ordre, envie.cree_le, envie.id)
