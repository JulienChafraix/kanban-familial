"""Lot P3-n : commandes ``assistants/etat`` et ``assistants/modifier`` (CA2,
CA7, CA36, CA38)."""

from __future__ import annotations

from typing import Any
from unittest.mock import patch

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
from homeassistant.helpers.network import NoURLAvailableError
import pytest

from custom_components.kanban_familial.assistants import etat_serveur_mcp

from .aide_assistants import allumer, ok
from .common import MockConfigEntry
from .conftest import Kanban

pytestmark = pytest.mark.usefixtures("langue_fr")


def _mcp(
    hass: HomeAssistant,
    *,
    charge: bool = True,
    **donnees: Any,
) -> MockConfigEntry:
    """Une entrée ``mcp_server`` simulée (options dans ``data``, comme HA)."""
    entree = MockConfigEntry(domain="mcp_server", data=donnees)
    entree.add_to_hass(hass)
    if charge:
        entree.mock_state(hass, ConfigEntryState.LOADED)
    return entree


async def test_etat(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA36 : réglage, candidats, serveur MCP, adresse, gestes, journal."""
    hass.config.external_url = "https://kanban.example.com"
    client = await kanban.client("parent")
    etat = await client.ok("assistants/etat")
    assert etat["reglages"]["actif"] is False
    u = kanban.utilisateurs
    candidats = {c["id"]: c for c in etat["candidats"]}
    assert candidats[u["parent_admin"].id] == {
        "id": u["parent_admin"].id,
        "nom": "Parent A",
        "admin": True,
        "membre_id": "parent_a",
    }
    assert candidats[u["parent"].id]["admin"] is False
    assert candidats[u["admin"].id]["membre_id"] is None
    for nom in ("enfant_lie", "tablette", "invite", "supervisor"):
        assert u[nom].id not in candidats
    # Les parents liés d'abord, dans l'ordre des membres.
    assert [c["membre_id"] for c in etat["candidats"][:2]] == ["parent_a", "parent_b"]
    assert etat["serveur_mcp"]["trouve"] is False
    assert etat["adresse"] == {
        "url": "https://kanban.example.com/api/mcp",
        "externe": True,
    }
    assert etat["gestes_proposes"] == 0
    assert etat["journal"] == []


async def test_etat_journal(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA37 : le journal est lu par la commande, le plus récent en tête."""
    await allumer(hass, kanban.manager)
    await ok(hass, kanban.utilisateurs["parent"], "famille")
    client = await kanban.client("parent_admin")
    etat = await client.ok("assistants/etat")
    assert [g["geste"] for g in etat["journal"]] == ["famille"]
    assert etat["journal"][0]["membre_id"] == "parent_b"
    assert etat["gestes_proposes"] == 12


async def test_adresse_locale_puis_aucune(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA36 : sans URL externe, l'adresse locale ; sans rien, aucune."""
    hass.config.external_url = None
    hass.config.internal_url = "http://192.168.1.10:8123"
    client = await kanban.client("parent")
    with patch(
        "custom_components.kanban_familial.assistants.get_url",
        side_effect=[NoURLAvailableError, "http://192.168.1.10:8123"],
    ):
        etat = await client.ok("assistants/etat")
    assert etat["adresse"] == {
        "url": "http://192.168.1.10:8123/api/mcp",
        "externe": False,
    }
    with patch(
        "custom_components.kanban_familial.assistants.get_url",
        side_effect=NoURLAvailableError,
    ):
        etat = await client.ok("assistants/etat")
    assert etat["adresse"] is None


@pytest.mark.parametrize(
    ("donnees", "attendu"),
    [
        (
            {"all_llm_apis": True, "require_admin": True},
            {
                "tous_outils": True,
                "kanban_servi": True,
                "exiger_admin": True,
                "lecture_seule": None,
                "non_admin_refuse": True,
            },
        ),
        (
            {
                "all_llm_apis": False,
                "llm_hass_api": ["assist", "kanban_familial"],
                "require_admin": False,
                "read_only": False,
            },
            {
                "tous_outils": False,
                "kanban_servi": True,
                "exiger_admin": False,
                "lecture_seule": False,
                "non_admin_refuse": False,
            },
        ),
        (
            {"llm_hass_api": "assist", "read_only": True},
            {
                "tous_outils": None,
                "kanban_servi": False,
                "exiger_admin": None,
                "lecture_seule": True,
                "non_admin_refuse": None,
            },
        ),
        (
            {"llm_hass_api": 3, "all_llm_apis": "oui"},
            {
                "tous_outils": None,
                "kanban_servi": None,
                "exiger_admin": None,
                "lecture_seule": None,
                "non_admin_refuse": None,
            },
        ),
    ],
)
async def test_serveur_mcp(
    hass: HomeAssistant, donnees: dict[str, Any], attendu: dict[str, Any]
) -> None:
    """CA36 : options du serveur MCP lues sans rien exiger (R5)."""
    _mcp(hass, **donnees)
    assert etat_serveur_mcp(hass) == {"trouve": True, "plusieurs": False, **attendu}


async def test_serveur_mcp_non_charge_ou_double(hass: HomeAssistant) -> None:
    """CA36 : une entrée non chargée n'est pas « trouvée » ; deux : ``plusieurs``."""
    _mcp(hass, charge=False, all_llm_apis=True)
    etat = etat_serveur_mcp(hass)
    assert (etat["trouve"], etat["tous_outils"]) == (False, True)
    _mcp(hass, all_llm_apis=False)
    etat = etat_serveur_mcp(hass)
    assert (etat["trouve"], etat["plusieurs"]) == (True, True)


async def test_lecture_seule_du_mcp(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA36 : « Read-only » côté MCP : 5 gestes proposés."""
    _mcp(hass, all_llm_apis=False, llm_hass_api=["kanban_familial"], read_only=True)
    await allumer(hass, kanban.manager)
    client = await kanban.client("parent")
    assert (await client.ok("assistants/etat"))["gestes_proposes"] == 5


async def test_allumage(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA2, CA7 : allumage par le panneau, version, compte non candidat."""
    client = await kanban.client("parent")
    reponse = await client.ok("assistants/modifier", version=1, actif=True)
    reglages = reponse["reglages"]
    u = kanban.utilisateurs
    assert {u["parent_admin"].id, u["parent"].id, u["admin"].id} <= set(
        reglages["comptes"]
    )
    assert (reglages["mode"], reglages["etoiles"], reglages["declaree"]) == (
        "agir",
        False,
        True,
    )
    assert reglages["version"] == 2
    perime = await client.erreur("assistants/modifier", version=1, etoiles=True)
    assert perime["code"] == "version_conflict"
    assert perime["message"].startswith("Le réglage des assistants a été modifié")
    vide = await client.erreur("assistants/modifier", version=2)
    assert vide["code"] == "invalid_format"
    # Un compte non candidat envoyé est ignoré, sans refus (constat I2).
    intrus = await client.ok(
        "assistants/modifier",
        version=2,
        comptes=[u["parent"].id, u["enfant_lie"].id],
    )
    assert intrus["reglages"]["comptes"] == [u["parent"].id]
    # Éteint puis rallumé : les comptes choisis restent.
    await client.ok("assistants/modifier", version=3, actif=False)
    rallume = await client.ok("assistants/modifier", version=4, actif=True)
    assert rallume["reglages"]["comptes"] == [u["parent"].id]
    # Premier allumage en « Lire seulement » demandé : gardé.


async def test_compte_devenu_non_candidat(hass: HomeAssistant, kanban: Kanban) -> None:
    """I2 : un parent coché puis délié de son membre n'est plus candidat. Le
    panneau renvoie les comptes visibles ; le serveur retire l'ancien à la
    première écriture, au lieu de refuser toute la liste."""
    client = await kanban.client("parent_admin")
    u = kanban.utilisateurs
    allume = await client.ok("assistants/modifier", version=1, actif=True)
    assert u["parent"].id in allume["reglages"]["comptes"]
    await kanban.manager.async_modifier_membre("parent_b", utilisateur_id=None)
    etat = await client.ok("assistants/etat")
    assert u["parent"].id not in {c["id"] for c in etat["candidats"]}
    # La liste telle que l'avait le panneau (avec le compte devenu invisible).
    reponse = await client.ok(
        "assistants/modifier",
        version=2,
        comptes=[*allume["reglages"]["comptes"]],
    )
    assert u["parent"].id not in reponse["reglages"]["comptes"]
    assert u["parent_admin"].id in reponse["reglages"]["comptes"]
    # Une écriture d'un autre champ purge aussi.
    await kanban.manager.async_modifier_membre(
        "parent_b", utilisateur_id=u["parent"].id
    )
    await client.ok("assistants/modifier", version=3, comptes=[u["parent"].id])
    await kanban.manager.async_modifier_membre("parent_b", utilisateur_id=None)
    purge = await client.ok("assistants/modifier", version=4, etoiles=True)
    assert purge["reglages"]["comptes"] == []


async def test_premier_allumage_en_lecture(hass: HomeAssistant, kanban: Kanban) -> None:
    """Le mode envoyé au premier allumage est gardé."""
    client = await kanban.client("parent")
    reponse = await client.ok("assistants/modifier", version=1, actif=True, mode="lire")
    assert reponse["reglages"]["mode"] == "lire"


@pytest.mark.parametrize("compte", ["enfant_lie", "tablette", "invite"])
async def test_non_parents(kanban: Kanban, compte: str) -> None:
    """CA7 : enfant, écran, lecteur refusés pour les deux commandes."""
    client = await kanban.client(compte)
    assert (await client.erreur("assistants/etat"))["code"] == "unauthorized"
    erreur = await client.erreur("assistants/modifier", version=1, actif=True)
    assert erreur["code"] == "unauthorized"


async def test_temps_reel_parents_seulement(
    hass: HomeAssistant, kanban: Kanban
) -> None:
    """CA38 : un autre parent voit le changement ; un enfant ne reçoit rien."""
    parent = await kanban.client("parent")
    autre = await kanban.client("parent_admin")
    enfant = await kanban.client("enfant_lie")
    id_autre, instantane = await autre.abonner()
    assert instantane["assistants"]["actif"] is False
    id_enfant, instantane_enfant = await enfant.abonner()
    assert instantane_enfant["assistants"] is None
    await parent.ok("assistants/modifier", version=1, actif=True)
    evenement = await autre.evenement(id_autre)
    assert evenement["changements"] == [
        {
            "collection": "assistants",
            "action": "modifie",
            "id": None,
            "objet": kanban.manager.reglages_assistants().as_dict(),
        }
    ]
    await hass.async_block_till_done()
    assert await enfant.evenements_en_attente(id_enfant) == []
