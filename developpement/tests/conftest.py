"""Fixtures des tests du Kanban familial."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.auth.const import GROUP_ID_ADMIN, GROUP_ID_USER
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.helpers import entity_registry as er
from homeassistant.util import slugify
import pytest
from pytest_homeassistant.common import async_mock_service
from pytest_homeassistant.typing import WebSocketGenerator

from custom_components.kanban_familial.const import OPTION_ECRANS_PARTAGES
from custom_components.kanban_familial.manager import KanbanManager

from .common import (
    DOMAIN,
    LUNDI_10H,
    MEMBRES_NEUTRES,
    ClientWS,
    MockConfigEntry,
    MockUser,
    cartes,
    creer_regle,
    jeton,
)


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations: None) -> None:
    """Rend les intégrations de custom_components/ visibles par HA."""


@pytest.fixture
def langue_fr(hass: HomeAssistant) -> None:
    """Système HA en français (lot P3-f).

    ``hass.config.language`` vaut ``en`` dans les tests : sans cette fixture,
    les notifications et les messages des modèles (réglage ``auto``) seraient
    en anglais. Non automatique : les fichiers qui vérifient les textes
    français la demandent (``pytestmark``) ; les tests anglais sont à part.
    """
    hass.config.language = "fr"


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
    # P3-a : règles de récurrence du jeu de test (nom -> id).
    regles: dict[str, str] = field(default_factory=dict)
    # P3-e : modèles de tâches du jeu de test (nom -> id).
    modeles: dict[str, str] = field(default_factory=dict)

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

    def regle_cible(self, nom: str) -> dict[str, Any]:
        """Champs recurrence_id et version d'une règle du jeu de test (P3-a)."""
        ident = self.regles[nom]
        return {
            "recurrence_id": ident,
            "version": self.manager.recurrence(ident).version,
        }

    def modele_cible(self, nom: str) -> dict[str, Any]:
        """Champs modele_id et version d'un modèle du jeu de test (P3-e)."""
        ident = self.modeles[nom]
        return {"modele_id": ident, "version": self.manager.modele(ident).version}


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


@pytest.fixture
async def kanban_poubelles(kanban: Kanban, freezer: FrozenDateTimeFactory) -> Kanban:
    """P3-a : le tableau de test, à Paris le lundi 30/11/2026 à 10 h.

    S'y ajoute la règle « Sortir les poubelles » (``regles["poubelles"]``),
    créée par Parent A, et sa carte n° 1 pour Enfant 1 (``tickets["carte_1"]``).
    """
    await kanban.hass.config.async_set_time_zone("Europe/Paris")
    freezer.move_to(LUNDI_10H)
    regle = await creer_regle(kanban.manager)
    kanban.regles["poubelles"] = regle.id
    kanban.tickets["carte_1"] = cartes(kanban.manager, regle.id)[0].id
    return kanban


# ---------------------------------------------------------------------------
# P2-b : téléphones des parents (app Companion simulée)
# ---------------------------------------------------------------------------


@dataclass
class Telephones:
    """Apps Companion simulées et appels reçus par leurs services ``notify``."""

    hass: HomeAssistant
    # Service (notify.mobile_app_...) -> appels reçus.
    appels: dict[str, list[ServiceCall]]
    entrees: dict[str, MockConfigEntry]

    def recus(self, service: str) -> list[dict[str, Any]]:
        """Données des appels reçus par un service."""
        return [dict(appel.data) for appel in self.appels[service]]

    def tous(self) -> list[tuple[str, dict[str, Any]]]:
        """(service, données) de tous les appels, service par service."""
        return [
            (service, dict(appel.data))
            for service, appels in self.appels.items()
            for appel in appels
        ]

    def vider(self) -> None:
        """Oublie les appels reçus."""
        for appels in self.appels.values():
            appels.clear()


TELEPHONE_A = "notify.mobile_app_telephone_a"
TELEPHONE_B = "notify.mobile_app_telephone_b"


async def installer_telephone(
    hass: HomeAssistant,
    nom: str,
    utilisateur_id: str | None,
    device_id: str,
    *,
    service: bool = True,
) -> tuple[MockConfigEntry, str, list[ServiceCall]]:
    """Une app Companion : entrée mobile_app, tracker et service notify hérité.

    Renvoie l'entrée, l'entity_id du tracker et les appels du service (vide
    si ``service`` est faux : seule l'entité notify de repli existe alors).
    """
    entree = MockConfigEntry(
        domain="mobile_app",
        data={
            "device_name": nom,
            "user_id": utilisateur_id,
            "device_id": device_id,
            "webhook_id": f"webhook_{device_id}",
            "app_data": {},
        },
    )
    entree.add_to_hass(hass)
    registre = er.async_get(hass)
    tracker = registre.async_get_or_create(
        "device_tracker",
        "mobile_app",
        device_id,
        config_entry=entree,
        suggested_object_id=slugify(nom),
    )
    appels: list[ServiceCall] = []
    if service:
        appels = async_mock_service(hass, "notify", slugify(f"mobile_app_{nom}"))
    return entree, tracker.entity_id, appels


@pytest.fixture
async def telephones(hass: HomeAssistant, kanban: Kanban) -> Telephones:
    """Un téléphone par parent lié : Parent A par sa personne, Parent B par son compte.

    Parent A : ``person.parent_a`` (tracker de son téléphone), sans lien de
    compte pour son téléphone ; Parent B : l'app enregistrée par son compte,
    sans personne renseignée.
    """
    entree_a, tracker_a, appels_a = await installer_telephone(
        hass, "Telephone A", None, "appareil_a"
    )
    entree_b, _tracker_b, appels_b = await installer_telephone(
        hass, "Telephone B", kanban.utilisateurs["parent"].id, "appareil_b"
    )
    hass.states.async_set("person.parent_a", "home", {"device_trackers": [tracker_a]})
    await kanban.manager.async_modifier_membre("parent_a", person="person.parent_a")
    await hass.async_block_till_done()
    return Telephones(
        hass,
        {TELEPHONE_A: appels_a, TELEPHONE_B: appels_b},
        {"parent_a": entree_a, "parent_b": entree_b},
    )
