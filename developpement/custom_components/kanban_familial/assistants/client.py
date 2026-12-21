"""Libellé du client d'un assistant (lot P3-n, 4.11 de l'analyse).

Pour un appel reçu par le serveur MCP de HA (``/api/mcp``), la requête HTTP
en cours porte le jeton de rafraîchissement du client : son ``client_id``
(OAuth, par exemple ``https://claude.ai/...``) donne l'hôte, et un jeton
longue durée donne le nom choisi à sa création. Sinon : « MCP ».

Seulement pour la plateforme ``mcp_server`` : un agent de conversation est
appelé depuis la connexion WebSocket du panneau, dont le jeton ne dit rien
de l'assistant.
"""

from __future__ import annotations

from urllib.parse import urlparse

from homeassistant.components.http import KEY_HASS_REFRESH_TOKEN_ID
from homeassistant.core import HomeAssistant
from homeassistant.helpers.http import current_request

PLATEFORME_MCP = "mcp_server"
CLIENT_PAR_DEFAUT = "MCP"
# Un libellé reste court : il s'affiche dans une ligne du journal.
_LIBELLE_MAX = 60


def libelle_client(hass: HomeAssistant, plateforme: str) -> str | None:
    """Libellé du client MCP ; None hors du serveur MCP."""
    if plateforme != PLATEFORME_MCP:
        return None
    requete = current_request.get()
    if requete is None:
        return CLIENT_PAR_DEFAUT
    ident = requete.get(KEY_HASS_REFRESH_TOKEN_ID)
    jeton = None if ident is None else hass.auth.async_get_refresh_token(ident)
    if jeton is None:
        return CLIENT_PAR_DEFAUT
    if jeton.client_id:
        hote = urlparse(jeton.client_id).hostname
        return (hote or jeton.client_id)[:_LIBELLE_MAX]
    if jeton.client_name:
        return jeton.client_name[:_LIBELLE_MAX]
    return CLIENT_PAR_DEFAUT
