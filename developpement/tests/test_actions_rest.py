"""Les actions du lot P3-p par l'API REST de HA (CA7, CA11, CA21, 5.3).

Un vrai client HTTP et de vrais jetons, comme une application de téléphone.
"""

from __future__ import annotations

import asyncio
from http import HTTPStatus
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.setup import async_setup_component
import pytest
from pytest_homeassistant.typing import ClientSessionGenerator

from custom_components.kanban_familial.const import DOMAIN

from .common import jeton
from .conftest import Kanban

IDEE = {
    "titre": "Réserver le camping",
    "projet": "vacances",
    "statut": "idee",
    "reference": "idee-0001",
}


class ClientRest:
    """``POST /api/services/kanban_familial/<action>`` avec le jeton d'un compte."""

    def __init__(self, kanban: Kanban, http: Any) -> None:
        self.kanban = kanban
        self.http = http

    async def brut(
        self,
        nom: str | None,
        action: str,
        donnees: dict[str, Any] | None = None,
        *,
        reponse: bool = True,
        entetes: dict[str, str] | None = None,
    ) -> tuple[int, Any]:
        """Code HTTP et corps (JSON, sinon texte)."""
        if entetes is None:
            entetes = {}
            if nom is not None:
                valeur = await jeton(self.kanban.hass, self.kanban.utilisateurs[nom])
                entetes = {"Authorization": f"Bearer {valeur}"}
        url = f"/api/services/{DOMAIN}/{action}"
        if reponse:
            url += "?return_response"
        recu = await self.http.post(url, json=donnees, headers=entetes)
        if recu.content_type == "application/json":
            return recu.status, await recu.json()
        return recu.status, await recu.text()

    async def ok(self, nom: str, action: str, donnees: Any = None) -> Any:
        """Appel réussi : le corps entier."""
        code, corps = await self.brut(nom, action, donnees)
        assert code == HTTPStatus.OK, corps
        return corps


@pytest.fixture
async def rest(
    hass: HomeAssistant,
    kanban: Kanban,
    hass_client_no_auth: ClientSessionGenerator,
) -> ClientRest:
    """Client REST du tableau de test."""
    assert await async_setup_component(hass, "api", {})
    return ClientRest(kanban, await hass_client_no_auth())


@pytest.mark.parametrize(
    ("nom", "membre"),
    [("parent_admin", "parent_a"), ("parent", "parent_b"), ("enfant_lie", "enfant_2")],
)
async def test_mes_taches(rest: ClientRest, nom: str, membre: str) -> None:
    """CA7, CA21 : 200, la réponse du contrat, aucun état changé."""
    corps = await rest.ok(nom, "mes_taches")
    assert corps["changed_states"] == []
    reponse = corps["service_response"]
    assert (reponse["contrat"], reponse["membre"]) == (1, membre)
    assert set(reponse) == {"contrat", "membre", "taches", "projets", "groupes"}
    # Un corps JSON vide marche aussi.
    assert await rest.ok(nom, "mes_taches", {}) == corps


@pytest.mark.parametrize("nom", ["admin", "tablette", "invite", "supervisor"])
async def test_mes_taches_refusees(rest: ClientRest, nom: str) -> None:
    """CA7, CA21 : 400 avec un message, ni 401 ni 403."""
    code, corps = await rest.brut(nom, "mes_taches")
    assert code == HTTPStatus.BAD_REQUEST
    assert set(corps) == {"message"} and corps["message"]


@pytest.mark.parametrize(
    "entetes", [{}, {"Authorization": "Bearer faux"}], ids=["absent", "faux"]
)
async def test_jeton_refuse(rest: ClientRest, entetes: dict[str, str]) -> None:
    """CA21 : jeton absent ou faux : 401."""
    for action in ("mes_taches", "create_ticket"):
        code, _ = await rest.brut(None, action, IDEE, entetes=entetes)
        assert code == HTTPStatus.UNAUTHORIZED


async def test_return_response(rest: ClientRest) -> None:
    """CA21, D2 : obligatoire pour mes_taches, refusé par move_ticket."""
    code, corps = await rest.brut("parent", "mes_taches", reponse=False)
    assert code == HTTPStatus.BAD_REQUEST
    assert "return_response" in corps["message"]
    deplacer = {"ticket_id": rest.kanban.tickets["e1"], "statut": "en_cours"}
    code, corps = await rest.brut("parent", "move_ticket", deplacer)
    assert code == HTTPStatus.BAD_REQUEST
    assert "return_response" in corps["message"]
    code, _ = await rest.brut("parent", "move_ticket", deplacer, reponse=False)
    assert code == HTTPStatus.OK
    assert rest.kanban.manager.ticket(rest.kanban.tickets["e1"]).statut == "en_cours"
    # Facultatif pour create_ticket : la référence évite quand même le doublon.
    nombre = len(rest.kanban.manager.tickets())
    for _ in range(2):
        code, _ = await rest.brut("parent", "create_ticket", IDEE, reponse=False)
        assert code == HTTPStatus.OK
    assert len(rest.kanban.manager.tickets()) == nombre + 1


@pytest.mark.parametrize(
    "nom", ["parent_admin", "parent", "admin", "enfant_lie", "tablette"]
)
async def test_creer_une_fois(hass: HomeAssistant, rest: ClientRest, nom: str) -> None:
    """CA9, CA21 : création, puis l'appel rejoué, sans état changé."""
    premier = (await rest.ok(nom, "create_ticket", IDEE))["service_response"]
    assert premier == {
        "ticket_id": premier["ticket_id"],
        "statut": "idee",
        "deja_cree": False,
    }
    await rest.kanban.manager.async_modifier_ticket(
        premier["ticket_id"], statut="a_faire"
    )
    await hass.async_block_till_done()
    assert await rest.ok(nom, "create_ticket", IDEE) == {
        "changed_states": [],
        "service_response": {
            "ticket_id": premier["ticket_id"],
            "statut": "a_faire",
            "deja_cree": True,
        },
    }


async def test_creer_simultanement(rest: ClientRest) -> None:
    """CA11 : deux requêtes en même temps, un seul ticket."""
    nombre = len(rest.kanban.manager.tickets())
    recus = await asyncio.gather(
        *(rest.ok("parent", "create_ticket", IDEE) for _ in range(2))
    )
    reponses = [r["service_response"] for r in recus]
    assert sorted(r["deja_cree"] for r in reponses) == [False, True]
    assert reponses[0]["ticket_id"] == reponses[1]["ticket_id"]
    assert len(rest.kanban.manager.tickets()) == nombre + 1


@pytest.mark.parametrize("nom", ["invite", "supervisor"])
async def test_creer_refuse(rest: ClientRest, nom: str) -> None:
    """CA21 : un lecteur reçoit 400, rien n'est créé."""
    avant = rest.kanban.manager._serialiser()
    code, corps = await rest.brut(nom, "create_ticket", IDEE)
    assert code == HTTPStatus.BAD_REQUEST
    assert corps["message"].startswith("Lecture seule")
    assert rest.kanban.manager._serialiser() == avant


@pytest.mark.parametrize(
    "champs",
    [
        {"reference": ""},
        {"reference": "x" * 65},
        {"reference": 12},
        {"reference": None},
        {"inconnu": 1},
    ],
)
async def test_schema_refuse(rest: ClientRest, champs: dict[str, Any]) -> None:
    """CA15, CA21 : 400 sans détail (page de texte, pas de JSON)."""
    code, corps = await rest.brut("parent", "create_ticket", {**IDEE, **champs})
    assert code == HTTPStatus.BAD_REQUEST
    assert isinstance(corps, str) and "Bad Request" in corps


async def test_autres_codes(rest: ClientRest) -> None:
    """CA21 : action inconnue, projet inconnu, conflit, Kanban déchargé."""
    code, corps = await rest.brut("parent", "action_inconnue")
    assert code == HTTPStatus.BAD_REQUEST and isinstance(corps, str)
    code, corps = await rest.brut("parent", "mes_taches", {"membre": "enfant_1"})
    assert code == HTTPStatus.BAD_REQUEST and isinstance(corps, str)
    for champs in ({"projet": "Jardin"}, {"echeance": "demain"}):
        code, corps = await rest.brut("parent", "create_ticket", {**IDEE, **champs})
        assert code == HTTPStatus.BAD_REQUEST
        assert corps["message"]
    await rest.kanban.manager.async_modifier_reglages(boite_a_idees=False)
    code, corps = await rest.brut("enfant_lie", "create_ticket", IDEE)
    assert code == HTTPStatus.INTERNAL_SERVER_ERROR
    assert corps["message"]
    hass = rest.kanban.hass
    assert await hass.config_entries.async_unload(rest.kanban.entree.entry_id)
    for action, donnees in (("mes_taches", None), ("create_ticket", IDEE)):
        code, corps = await rest.brut("parent", action, donnees)
        assert code == HTTPStatus.BAD_REQUEST
        assert "pas chargé" in corps["message"]
