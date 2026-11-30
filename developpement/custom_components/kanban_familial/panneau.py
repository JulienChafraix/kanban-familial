"""Panneau « Kanban » : fichiers statiques et enregistrement (lot P1-c).

Le bundle du panneau (``frontend/kanban-familial-panel.js``) est construit
depuis ``developpement/frontend`` et commité. Il est servi sous
``/kanban_familial_static`` avec un paramètre ``v`` (empreinte du fichier)
qui casse le cache du navigateur et de l'app Companion à chaque construction.

Lot P3-c : le chargeur de la carte Lovelace (``frontend/kanban-familial-carte.js``)
est ajouté aux modules du frontend (``frontend.add_extra_js_url``), donc
importé sur chaque page de HA. Il est petit et n'importe le bundle du panneau,
à la même URL que le panneau, qu'à l'affichage d'une carte ou de son éditeur.
"""

from __future__ import annotations

import hashlib
import logging
from pathlib import Path

from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.core import HomeAssistant, callback

from .const import (
    COMPOSANT_PANNEAU,
    FICHIER_CARTE,
    FICHIER_PANNEAU,
    ICONE_PANNEAU,
    TITRE_PANNEAU,
    URL_PANNEAU,
    URL_STATIQUE,
)

_LOGGER = logging.getLogger(__name__)

DOSSIER_FRONTEND = Path(__file__).parent / "frontend"


async def async_enregistrer_statiques(hass: HomeAssistant) -> None:
    """Sert le dossier frontend/, une seule fois par démarrage de HA.

    Appelé par ``async_setup`` et non par entrée : une route aiohttp ne se
    retire pas, et l'enregistrer deux fois échouerait au rechargement.
    """
    await hass.http.async_register_static_paths(
        [StaticPathConfig(URL_STATIQUE, str(DOSSIER_FRONTEND), cache_headers=True)]
    )


def _empreinte(chemin: Path) -> str | None:
    """12 premiers caractères du SHA-256 d'un fichier construit (dans un exécuteur)."""
    try:
        return hashlib.sha256(chemin.read_bytes()).hexdigest()[:12]
    except FileNotFoundError:
        return None


async def async_enregistrer_panneau(hass: HomeAssistant) -> bool:
    """Enregistre le panneau « Kanban », visible de tous les utilisateurs.

    Renvoie faux, sans lever, si le bundle est absent : l'entrée se charge
    quand même et l'API WebSocket reste utilisable.
    """
    chemin = DOSSIER_FRONTEND / FICHIER_PANNEAU
    empreinte = await hass.async_add_executor_job(_empreinte, chemin)
    if empreinte is None:
        _LOGGER.error(
            "Panneau introuvable (%s) : lancez npm run build dans "
            "developpement/frontend. Le Kanban reste utilisable par l'API",
            chemin,
        )
        return False
    if frontend.async_panel_exists(hass, URL_PANNEAU):
        # Déchargement raté ou interrompu : on repart d'un panneau propre.
        frontend.async_remove_panel(hass, URL_PANNEAU, warn_if_unknown=False)
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=URL_PANNEAU,
        webcomponent_name=COMPOSANT_PANNEAU,
        sidebar_title=TITRE_PANNEAU,
        sidebar_icon=ICONE_PANNEAU,
        module_url=f"{URL_STATIQUE}/{FICHIER_PANNEAU}?v={empreinte}",
        embed_iframe=False,
        # La tablette (compte non administrateur) et tous les parents le voient.
        require_admin=False,
        config={"version": empreinte},
    )
    return True


async def async_enregistrer_carte(hass: HomeAssistant) -> bool:
    """Ajoute le chargeur de la carte aux modules du frontend (lot P3-c).

    Appelé par ``async_setup``, une fois par démarrage de HA, comme la route
    statique : recharger l'entrée n'ajoute pas l'URL une seconde fois. L'URL
    porte deux empreintes : ``v``, celle du chargeur (son cache se renouvelle
    s'il change), et ``b``, celle du bundle, identique au ``v`` du module du
    panneau : le chargeur importe le bundle à la même URL que le panneau.

    Renvoie faux, sans lever, si un fichier manque (erreur au journal) ou si
    l'intégration ``frontend`` n'est pas chargée (tests) :
    le panneau et l'API restent utilisables.
    """
    chargeur = DOSSIER_FRONTEND / FICHIER_CARTE
    bundle = DOSSIER_FRONTEND / FICHIER_PANNEAU
    e_chargeur = await hass.async_add_executor_job(_empreinte, chargeur)
    e_bundle = await hass.async_add_executor_job(_empreinte, bundle)
    if e_chargeur is None or e_bundle is None:
        _LOGGER.error(
            "Carte introuvable (%s) : lancez npm run build dans "
            "developpement/frontend. Le panneau et l'API restent utilisables",
            chargeur if e_chargeur is None else bundle,
        )
        return False
    if frontend.DATA_EXTRA_MODULE_URL not in hass.data:
        _LOGGER.debug("Intégration frontend non chargée : carte non enregistrée")
        return False
    frontend.add_extra_js_url(
        hass, f"{URL_STATIQUE}/{FICHIER_CARTE}?v={e_chargeur}&b={e_bundle}"
    )
    return True


@callback
def retirer_panneau(hass: HomeAssistant) -> None:
    """Retire le panneau (sans avertissement s'il n'existe pas)."""
    frontend.async_remove_panel(hass, URL_PANNEAU, warn_if_unknown=False)
