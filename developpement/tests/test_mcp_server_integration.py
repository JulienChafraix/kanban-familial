"""Lot P3-n : le vrai serveur MCP de HA sert le Kanban (CA2, CA5, CA24, CA25, 4.11).

Le serveur ``mcp_server`` de HA 2026.11.3 tourne pour de bon (paquets
``mcp``, ``aiohttp_sse`` et ``anyio`` de ``requirements_test.txt``). Un client
HTTP de test parle le protocole MCP (Streamable HTTP, sans état) avec le
jeton d'un parent **non administrateur**, comme le ferait Claude.
"""

from __future__ import annotations

import json
from typing import Any

from homeassistant.auth.models import TOKEN_TYPE_LONG_LIVED_ACCESS_TOKEN, User
from homeassistant.config_entries import ConfigEntry, ConfigEntryState
from homeassistant.core import HomeAssistant
from homeassistant.setup import async_setup_component
import pytest
from pytest_homeassistant.typing import ClientSessionGenerator

from custom_components.kanban_familial.const import PREFIXE_GESTE

from .aide_assistants import TOUS_LES_GESTES, allumer, regler
from .conftest import Kanban

pytestmark = pytest.mark.usefixtures("langue_fr")

ENTETES = {"Accept": "application/json, text/event-stream"}


class ClientMCP:
    """Un client MCP minimal (JSON-RPC sur ``/api/mcp``, sans état)."""

    def __init__(self, http: Any, jeton: str, chemin: str = "/api/mcp") -> None:
        self.http = http
        self.chemin = chemin
        self.entetes = {**ENTETES, "Authorization": f"Bearer {jeton}"}
        self.n = 0

    async def brut(self, methode: str, params: dict[str, Any] | None = None) -> Any:
        """Une requête ; la réponse HTTP telle quelle."""
        self.n += 1
        return await self.http.post(
            self.chemin,
            json={
                "jsonrpc": "2.0",
                "id": self.n,
                "method": methode,
                "params": params or {},
            },
            headers=self.entetes,
        )

    async def appeler(self, methode: str, params: dict[str, Any] | None = None) -> Any:
        """Une requête qui réussit ; son résultat."""
        reponse = await self.brut(methode, params)
        assert reponse.status == 200, await reponse.text()
        corps = await reponse.json()
        assert "error" not in corps, corps
        return corps["result"]

    async def initialiser(self) -> dict[str, Any]:
        """``initialize``."""
        return await self.appeler(
            "initialize",
            {
                "protocolVersion": "2025-06-18",
                "capabilities": {},
                "clientInfo": {"name": "essai", "version": "1"},
            },
        )

    async def outils(self) -> list[str]:
        """Noms courts des outils."""
        resultat = await self.appeler("tools/list")
        return [t["name"].removeprefix(PREFIXE_GESTE) for t in resultat["tools"]]

    async def geste(self, nom: str, **args: Any) -> tuple[bool, Any]:
        """``tools/call`` : (erreur, données)."""
        resultat = await self.appeler(
            "tools/call", {"name": f"{PREFIXE_GESTE}{nom}", "arguments": args}
        )
        texte = resultat["content"][0]["text"]
        try:
            donnees = json.loads(texte)
        except ValueError:
            donnees = texte
        return bool(resultat.get("isError")), donnees


async def _jeton(hass: HomeAssistant, user: User, **options: Any) -> str:
    refresh = await hass.auth.async_create_refresh_token(user, **options)
    return hass.auth.async_create_access_token(refresh)


async def _jeton_longue_duree(hass: HomeAssistant, user: User, nom: str) -> str:
    return await _jeton(
        hass,
        user,
        client_name=nom,
        token_type=TOKEN_TYPE_LONG_LIVED_ACCESS_TOKEN,
    )


async def _serveur_mcp(hass: HomeAssistant, **options: Any) -> ConfigEntry:
    """Le serveur MCP, créé par son config flow, puis réglé par ses options."""
    assert await async_setup_component(hass, "homeassistant", {})
    assert await async_setup_component(hass, "llm", {})
    flux = await hass.config_entries.flow.async_init(
        "mcp_server", context={"source": "user"}
    )
    resultat = await hass.config_entries.flow.async_configure(flux["flow_id"], {})
    entree: ConfigEntry = resultat["result"]
    await hass.async_block_till_done()
    assert entree.state is ConfigEntryState.LOADED
    flux = await hass.config_entries.options.async_init(entree.entry_id)
    await hass.config_entries.options.async_configure(
        flux["flow_id"],
        {
            "all_llm_apis": False,
            "llm_hass_api": ["kanban_familial"],
            "require_admin": False,
            "read_only": False,
            **options,
        },
    )
    await hass.async_block_till_done()
    return entree


@pytest.fixture
async def mcp(
    hass: HomeAssistant,
    kanban: Kanban,
    hass_client_no_auth: ClientSessionGenerator,
) -> tuple[Kanban, Any]:
    """Assistants allumés, serveur MCP réglé pour un parent non admin."""
    await allumer(hass, kanban.manager)
    await _serveur_mcp(hass)
    return kanban, await hass_client_no_auth()


async def test_parent_non_admin(hass: HomeAssistant, mcp: tuple[Kanban, Any]) -> None:
    """CA2, CA24 : Parent B (non admin) liste les 12 gestes, lit et écrit."""
    kanban, http = mcp
    parent = kanban.utilisateurs["parent"]
    assert not parent.is_admin
    client = ClientMCP(http, await _jeton_longue_duree(hass, parent, "Claude Desktop"))
    init = await client.initialiser()
    assert init["serverInfo"]["name"] == "home-assistant"
    assert await client.outils() == [g for g in TOUS_LES_GESTES if g != "envies"]
    erreur, famille = await client.geste("famille")
    assert not erreur
    assert famille["colonnes"][1]["libelle"] == "À faire"
    erreur, apercu = await client.geste("creer", title="Acheter du pain")
    assert not erreur
    assert apercu["apercu"] is True
    assert apercu["tache"]["projet"] == "Quotidien"
    erreur, cree = await client.geste("creer", title="Acheter du pain", confirm=True)
    assert not erreur
    ticket = kanban.manager.ticket(cree["tache"]["ticket"])
    assert ticket.cree_par == "parent_b"
    ligne = kanban.manager.journal_assistants()[0]
    assert ligne.via.plateforme == "mcp_server"
    # Libellé du client (4.11) : le nom du jeton longue durée.
    assert ligne.via.client == "Claude Desktop"


async def test_client_oauth(hass: HomeAssistant, mcp: tuple[Kanban, Any]) -> None:
    """4.11 : un client OAuth est nommé par l'hôte de son ``client_id``."""
    kanban, http = mcp
    jeton = await _jeton(
        hass, kanban.utilisateurs["parent"], client_id="https://claude.ai/"
    )
    client = ClientMCP(http, jeton)
    erreur, _ = await client.geste("famille")
    assert not erreur
    assert kanban.manager.journal_assistants()[0].via.client == "claude.ai"


async def test_compte_non_coche(hass: HomeAssistant, mcp: tuple[Kanban, Any]) -> None:
    """CA25 : un parent décoché reçoit un refus poli par le MCP."""
    kanban, http = mcp
    await regler(hass, kanban.manager, comptes=[kanban.utilisateurs["parent_admin"].id])
    client = ClientMCP(
        http, await _jeton_longue_duree(hass, kanban.utilisateurs["parent"], "Essai")
    )
    erreur, donnees = await client.geste("mes_taches")
    assert erreur
    assert donnees == {
        "code": "assistant_compte_refuse",
        "message": "Les assistants ne sont pas autorisés pour votre compte.",
    }


async def test_url_dediee_reservee_aux_admins(
    hass: HomeAssistant, mcp: tuple[Kanban, Any]
) -> None:
    """``/api/mcp/kanban_familial`` : 403 pour un non-admin (règle de HA)."""
    kanban, http = mcp
    client = ClientMCP(
        http,
        await _jeton_longue_duree(hass, kanban.utilisateurs["parent"], "Essai"),
        "/api/mcp/kanban_familial",
    )
    assert (await client.brut("tools/list")).status == 403


async def test_lecture_seule_cote_mcp(
    hass: HomeAssistant, kanban: Kanban, hass_client_no_auth: ClientSessionGenerator
) -> None:
    """CA5 : « Read-only » du serveur MCP masque les écritures."""
    await allumer(hass, kanban.manager)
    await _serveur_mcp(hass, read_only=True)
    client = ClientMCP(
        await hass_client_no_auth(),
        await _jeton_longue_duree(hass, kanban.utilisateurs["parent"], "Essai"),
    )
    assert await client.outils() == [
        "mes_taches",
        "taches",
        "chercher",
        "tache",
        "famille",
    ]


async def test_eteint_ne_casse_pas_le_serveur(
    hass: HomeAssistant, mcp: tuple[Kanban, Any]
) -> None:
    """CA3 : éteint, le serveur MCP répond toujours, sans aucun geste."""
    kanban, http = mcp
    await regler(hass, kanban.manager, actif=False)
    client = ClientMCP(
        http, await _jeton_longue_duree(hass, kanban.utilisateurs["parent"], "Essai")
    )
    assert await client.outils() == []
