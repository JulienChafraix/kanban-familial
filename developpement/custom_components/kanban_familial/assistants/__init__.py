"""Parler au Kanban avec un assistant (lot P3-n).

Le Kanban déclare une API LLM de Home Assistant (``api.py``), que servent le
serveur MCP de HA (Claude, Gemini CLI...) et les agents de conversation
d'Assist. Ce module l'installe et dit au panneau où en est le serveur MCP.

Déclaration (4.1 de l'analyse) : jamais tant que les assistants n'ont pas
été allumés ; dès le premier allumage, sans redémarrage ; ensuite toujours
(vide quand c'est éteint), pour ne pas casser le serveur MCP ni un agent
d'Assist qui l'a cochée. Retirée au déchargement de l'entrée.
"""

from __future__ import annotations

from collections.abc import Callable
import logging
from typing import TYPE_CHECKING, Any

from homeassistant.config_entries import ConfigEntry, ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import llm
from homeassistant.helpers.network import NoURLAvailableError, get_url

from ..const import LLM_API_ID
from ..models import ReglagesAssistants
from .api import KanbanLLMAPI, gestes_proposes

if TYPE_CHECKING:
    from ..manager import KanbanManager

_LOGGER = logging.getLogger(__name__)

DOMAINE_MCP = "mcp_server"
CHEMIN_MCP = "/api/mcp"

__all__ = [
    "CHEMIN_MCP",
    "DOMAINE_MCP",
    "KanbanLLMAPI",
    "adresse_mcp",
    "async_installer",
    "etat_serveur_mcp",
    "gestes_proposes",
    "gestes_proposes_maintenant",
]


@callback
def async_installer(
    hass: HomeAssistant, entry: ConfigEntry, manager: KanbanManager
) -> None:
    """Déclare l'API si elle l'a déjà été, et à l'allumage sinon."""
    api = KanbanLLMAPI(hass, entry)
    retraits: list[Callable[[], None]] = []

    @callback
    def declarer() -> None:
        if retraits:
            return
        try:
            retraits.append(llm.async_register_api(hass, api))
        except HomeAssistantError:
            # Une API de même identifiant existe déjà (cas anormal) : on ne
            # la remplace pas.
            _LOGGER.warning(
                "Kanban familial : une API LLM « %s » existe déjà ; les "
                "assistants ne sont pas déclarés",
                LLM_API_ID,
            )

    @callback
    def retirer() -> None:
        while retraits:
            retraits.pop()()

    manager.sur_declaration = declarer
    if manager.reglages_assistants().declaree:
        declarer()
    entry.async_on_unload(retirer)


def _bool(valeur: Any) -> bool | None:
    return valeur if isinstance(valeur, bool) else None


@callback
def etat_serveur_mcp(hass: HomeAssistant) -> dict[str, Any]:
    """État du serveur MCP de HA (4.13), lu sans rien exiger de ses données.

    Ce sont les options internes d'une autre intégration : une clé absente
    vaut ``None`` (« inconnu » à l'écran), jamais une erreur (R5).
    """
    entrees = hass.config_entries.async_entries(DOMAINE_MCP)
    chargees = [e for e in entrees if e.state is ConfigEntryState.LOADED]
    etat: dict[str, Any] = {
        "trouve": bool(chargees),
        "plusieurs": len(entrees) > 1,
        "tous_outils": None,
        "kanban_servi": None,
        "exiger_admin": None,
        "lecture_seule": None,
        "non_admin_refuse": None,
    }
    if not entrees:
        return etat
    entree = (chargees or entrees)[0]
    options = {**entree.data, **entree.options}
    tous = _bool(options.get("all_llm_apis"))
    apis = options.get("llm_hass_api")
    if isinstance(apis, str):
        apis = [apis]
    servi: bool | None = None
    if tous:
        servi = True
    elif isinstance(apis, list):
        servi = LLM_API_ID in apis
    exiger = _bool(options.get("require_admin"))
    etat.update(
        tous_outils=tous,
        kanban_servi=servi,
        exiger_admin=exiger,
        lecture_seule=_bool(options.get("read_only")),
        non_admin_refuse=(
            None if exiger is None and tous is None else bool(exiger or tous)
        ),
    )
    return etat


@callback
def adresse_mcp(hass: HomeAssistant) -> dict[str, Any] | None:
    """Adresse à donner aux assistants : l'URL externe de HA, sinon locale."""
    try:
        base = get_url(
            hass, allow_internal=False, prefer_external=True, allow_cloud=True
        )
    except NoURLAvailableError:
        pass
    else:
        return {"url": f"{base}{CHEMIN_MCP}", "externe": True}
    try:
        base = get_url(hass, allow_external=False)
    except NoURLAvailableError:
        return None
    return {"url": f"{base}{CHEMIN_MCP}", "externe": False}


@callback
def gestes_proposes_maintenant(
    hass: HomeAssistant, reglages: ReglagesAssistants
) -> int:
    """Gestes qu'un parent coché voit maintenant, « Read-only » du MCP compris."""
    etat = etat_serveur_mcp(hass)
    return gestes_proposes(reglages, lecture_seule=bool(etat["lecture_seule"]))
