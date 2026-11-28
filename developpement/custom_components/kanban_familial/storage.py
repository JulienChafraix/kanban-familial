"""Stockage versionné du Kanban familial (.storage/kanban_familial).

Pour faire évoluer le format :
1. augmenter ``const.STORAGE_MINOR_VERSION`` (changement rétrocompatible) ou
   ``const.STORAGE_VERSION`` (changement incompatible) ;
2. enregistrer dans ``MIGRATIONS`` l'étape qui produit la nouvelle version à
   partir de la précédente, sous la clé (majeure, mineure) de la version cible.
"""

from __future__ import annotations

from collections.abc import Callable
import copy
import logging
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from . import const
from .exceptions import VersionStockageIncompatible

_LOGGER = logging.getLogger(__name__)

type EtapeMigration = Callable[[dict[str, Any]], dict[str, Any]]

# Version cible (majeure, mineure) -> étape qui y mène depuis la version
# précédente. Vide tant que le format n'a pas changé depuis la version 1.1.
MIGRATIONS: dict[tuple[int, int], EtapeMigration] = {}


def migrer(
    ancienne_majeure: int, ancienne_mineure: int, donnees: dict[str, Any]
) -> dict[str, Any]:
    """Amène des données d'une version antérieure à la version courante.

    Les versions et les étapes sont lues au moment de l'appel, ce qui permet
    aux tests de les remplacer.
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
        """Appelée par HA quand la version du fichier diffère."""
        return migrer(old_major_version, old_minor_version, old_data)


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
