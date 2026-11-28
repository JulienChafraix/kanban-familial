"""Fixtures des tests du Kanban familial."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from homeassistant.auth.const import GROUP_ID_ADMIN, GROUP_ID_USER
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
import pytest
from pytest_homeassistant.typing import WebSocketGenerator

from custom_components.kanban_familial.const import OPTION_ECRANS_PARTAGES
from custom_components.kanban_familial.manager import KanbanManager

from .common import (
    DOMAIN,
    MEMBRES_NEUTRES,
    ClientWS,
    MockConfigEntry,
    MockUser,
    jeton,
)


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations: None) -> None:
    """Rend les intégrations de custom_components/ visibles par HA."""


@pytest.fixture
def entree() -> MockConfigEntry:
    """Entrée de configuration du Kanban, pas encore ajoutée."""
    return MockConfigEntry(domain=DOMAIN, title="Kanban familial", data={})


@pytest.fixture
async def entree_chargee(
    hass: HomeAssistant, hass_storage: dict[str, Any], entree: MockConfigEntry
) -> MockConfigEntry:
    """Entrée ajoutée et chargée (stockage simulé par hass_storage)."""
    entree.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    assert entree.state is ConfigEntryState.LOADED
    return entree


@pytest.fixture
def manager(entree_chargee: MockConfigEntry) -> KanbanManager:
    """Gestionnaire de l'entrée chargée."""
    return entree_chargee.runtime_data


@pytest.fixture
async def famille(manager: KanbanManager) -> dict[str, Any]:
    """Crée les membres neutres Parent A, Parent B, Enfant 1 et Enfant 2."""
    return {m["prenom"]: await manager.async_creer_membre(**m) for m in MEMBRES_NEUTRES}


async def recharger(hass: HomeAssistant, entree: MockConfigEntry) -> KanbanManager:
    """Décharge puis recharge l'entrée et renvoie le nouveau gestionnaire."""
    assert await hass.config_entries.async_unload(entree.entry_id)
    await hass.async_block_till_done()
    assert entree.state is ConfigEntryState.NOT_LOADED
    assert await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    assert entree.state is ConfigEntryState.LOADED
    return entree.runtime_data


# ---------------------------------------------------------------------------
# P1-b : utilisateurs HA, écran partagé et clients WebSocket
# ---------------------------------------------------------------------------


@dataclass
class Kanban:
    """Tableau de test complet : entrée, utilisateurs, membres liés, tickets."""

    hass: HomeAssistant
    entree: MockConfigEntry
    utilisateurs: dict[str, MockUser]
    tickets: dict[str, str]
    _fabrique: WebSocketGenerator

    @property
    def manager(self) -> KanbanManager:
        """Gestionnaire de l'entrée (relu : il change au rechargement)."""
        return self.entree.runtime_data

    async def client(self, nom: str) -> ClientWS:
        """Client WebSocket connecté avec le compte HA ``nom``."""
        utilisateur = self.utilisateurs[nom]
        return ClientWS(
            await self._fabrique(self.hass, await jeton(self.hass, utilisateur))
        )

    def version(self, nom: str) -> int:
        """Version actuelle d'un ticket du jeu de test."""
        return self.manager.ticket(self.tickets[nom]).version

    def cible(self, nom: str) -> dict[str, Any]:
        """Champs ticket_id et version d'un ticket du jeu de test."""
        return {"ticket_id": self.tickets[nom], "version": self.version(nom)}


@pytest.fixture
async def utilisateurs(
    hass: HomeAssistant, local_auth: Any, hass_supervisor_user: MockUser
) -> dict[str, MockUser]:
    """Comptes HA de test (tableau 6.1 de l'analyse P1-b)."""
    admin = await hass.auth.async_get_group(GROUP_ID_ADMIN)
    simple = await hass.auth.async_get_group(GROUP_ID_USER)

    def creer(nom: str, groupe: Any) -> MockUser:
        return MockUser(name=nom, groups=[groupe]).add_to_hass(hass)

    return {
        "parent_admin": creer("Parent A", admin),
        "parent": creer("Parent B", simple),
        "tablette": creer("Tablette", simple),
        "admin": creer("Admin", admin),
        "invite": creer("Invité", simple),
        "enfant_lie": creer("Enfant 2", simple),
        "supervisor": hass_supervisor_user,
    }


@pytest.fixture
async def kanban(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
    utilisateurs: dict[str, MockUser],
) -> Kanban:
    """Entrée chargée avec la tablette en écran partagé, membres et tickets."""
    entree = MockConfigEntry(
        domain=DOMAIN,
        title="Kanban familial",
        data={},
        options={OPTION_ECRANS_PARTAGES: [utilisateurs["tablette"].id]},
    )
    entree.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    manager: KanbanManager = entree.runtime_data

    liens = {
        "Parent A": utilisateurs["parent_admin"].id,
        "Parent B": utilisateurs["parent"].id,
        "Enfant 2": utilisateurs["enfant_lie"].id,
    }
    for membre in MEMBRES_NEUTRES:
        await manager.async_creer_membre(
            **membre, utilisateur_id=liens.get(membre["prenom"])
        )

    async def ticket(titre: str, **champs: Any) -> str:
        return (await manager.async_creer_ticket(titre, "maison", **champs)).id

    tickets = {
        "e1": await ticket("Ranger la chambre", assignes=["enfant_1"]),
        "e2": await ticket("Mettre la table", assignes=["enfant_2"]),
        "groupe_enfants": await ticket("Vider le lave-vaisselle", groupe="enfants"),
        "groupe_parents": await ticket("Payer la cantine", groupe="parents"),
        "idee": await ticket("Cabane", statut="idee", groupe="enfants"),
        "idee_e1": await ticket("Jeu", statut="idee", assignes=["enfant_1"]),
        "attente": await ticket(
            "Réparer le vélo",
            statut="en_attente",
            assignes=["enfant_1"],
            attente={"motif": "Pièce commandée"},
        ),
        "fait_groupe": await ticket("Arroser", statut="fait", groupe="enfants"),
    }
    return Kanban(hass, entree, utilisateurs, tickets, hass_ws_client)
