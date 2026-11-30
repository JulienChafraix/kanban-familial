"""Boîte à idées (lot P3-b, 3.5) : CA13.

Depuis la tablette, un enfant propose une idée (picto, titre, projet), qui
arrive dans « Mes idées » ; un parent la valide ou l'écarte. Avec la boîte
fermée (repli Q1, à confirmer), les enfants, la tablette et Assist ne
proposent plus ni idée ni envie.
"""

from __future__ import annotations

from typing import Any

from homeassistant.core import Context
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import intent
from homeassistant.setup import async_setup_component
import pytest

from custom_components.kanban_familial.droits import MSG_BOITE_FERMEE

from .common import appeler_action, appeler_todo, donner_etoiles
from .conftest import Kanban
from .test_todo_assist import _intention

IDEE = {
    "statut": "idee",
    "titre": "Jouer",
    "picto": "🎲",
    "projet": "quotidien",
    "assignes": ["enfant_1"],
}
MAISON = "todo.kanban_maison"


async def _creer(kanban: Kanban, compte: str, **champs: Any) -> dict[str, Any]:
    client = await kanban.client(compte)
    return await client.envoyer("ticket/creer", **champs)


async def test_idee_depuis_la_tablette(kanban: Kanban) -> None:
    """CA13 : au nom d'un enfant, idée obligatoire assignée à lui, picto gardé."""
    reponse = await _creer(kanban, "tablette", **IDEE, au_nom_de="enfant_1")
    assert reponse["success"], reponse
    ticket = reponse["result"]["ticket"]
    assert (
        ticket["statut"],
        ticket["nature"],
        ticket["assignes"],
        ticket["cree_par"],
        ticket["picto"],
        ticket["envie"],
    ) == ("idee", "obligatoire", ["enfant_1"], "enfant_1", "🎲", None)


@pytest.mark.parametrize(
    ("nature", "attendu"), [(None, "coup_de_main"), ("obligatoire", "obligatoire")]
)
async def test_parent_valide(kanban: Kanban, nature: str | None, attendu: str) -> None:
    """CA13 : validée, l'idée prend la nature du projet, ou celle choisie."""
    reponse = await _creer(kanban, "tablette", **IDEE, au_nom_de="enfant_1")
    ticket = reponse["result"]["ticket"]
    parent = await kanban.client("parent")
    champs = {} if nature is None else {"nature": nature}
    resultat = await parent.ok(
        "ticket/valider", ticket_id=ticket["id"], version=ticket["version"], **champs
    )
    assert (resultat["ticket"]["statut"], resultat["ticket"]["nature"]) == (
        "a_faire",
        attendu,
    )


async def test_parent_ecarte(kanban: Kanban) -> None:
    """CA13 : écartée, l'idée est archivée ; aucune étoile ne bouge."""
    reponse = await _creer(kanban, "tablette", **IDEE, au_nom_de="enfant_1")
    ticket = reponse["result"]["ticket"]
    parent = await kanban.client("parent_admin")
    resultat = await parent.ok(
        "ticket/ecarter", ticket_id=ticket["id"], version=ticket["version"]
    )
    assert resultat["ticket"]["archive_le"] is not None
    assert kanban.manager._mouvements == []


async def test_creation_directe_garde_son_effet(kanban: Kanban) -> None:
    """CA13 : avec enfants_creent_directement, l'idée reste une idée et la
    fiche simplifiée (à faire) crée toujours en À faire."""
    await kanban.manager.async_modifier_reglages(enfants_creent_directement=True)
    reponse = await _creer(kanban, "tablette", **IDEE, au_nom_de="enfant_1")
    assert reponse["result"]["ticket"]["statut"] == "idee"
    reponse = await _creer(
        kanban,
        "tablette",
        titre="Ranger",
        projet="maison",
        statut="a_faire",
        au_nom_de="enfant_1",
    )
    assert reponse["result"]["ticket"]["statut"] == "a_faire"


# ---------------------------------------------------------------------------
# Boîte fermée (repli Q1)
# ---------------------------------------------------------------------------


@pytest.fixture
async def fermee(kanban: Kanban) -> Kanban:
    """Le tableau de test, boîte à idées fermée ; Enfant 1 et 2 ont des étoiles."""
    await donner_etoiles(kanban.manager, "enfant_1", 5)
    await donner_etoiles(kanban.manager, "enfant_2", 5)
    await kanban.manager.async_modifier_reglages(boite_a_idees=False)
    return kanban


@pytest.mark.parametrize(
    ("compte", "au_nom_de", "champs"),
    [
        ("tablette", "enfant_1", IDEE),
        ("tablette", None, {"titre": "Cabane", "projet": "maison"}),
        ("enfant_lie", None, {"titre": "Cabane", "projet": "maison"}),
        (
            "enfant_lie",
            None,
            {"titre": "Cabane", "projet": "maison", "statut": "a_faire"},
        ),
    ],
)
async def test_fermee_idees_refusees(
    fermee: Kanban, compte: str, au_nom_de: str | None, champs: dict[str, Any]
) -> None:
    """CA13 : enfant, tablette (avec ou sans enfant) : conflict ; rien n'est créé.

    Sans création directe, un « à faire » d'enfant devient une idée : refusé.
    """
    nb = len(fermee.manager.tickets())
    if au_nom_de is not None:
        champs = {**champs, "au_nom_de": au_nom_de}
    reponse = await _creer(fermee, compte, **champs)
    assert reponse["error"] == {"code": "conflict", "message": MSG_BOITE_FERMEE}
    assert len(fermee.manager.tickets()) == nb


@pytest.mark.parametrize(
    ("compte", "au_nom_de"), [("tablette", "enfant_1"), ("enfant_lie", None)]
)
async def test_fermee_envies_refusees(
    fermee: Kanban, compte: str, au_nom_de: str | None
) -> None:
    """CA13 : boîte fermée, une envie est refusée (conflict)."""
    client = await fermee.client(compte)
    champs: dict[str, Any] = {"titre": "Film", "picto": "🎬", "projet": "quotidien"}
    if au_nom_de is not None:
        champs["au_nom_de"] = au_nom_de
    erreur = await client.erreur("envie/proposer", **champs)
    assert erreur == {"code": "conflict", "message": MSG_BOITE_FERMEE}
    assert fermee.manager.compte_etoiles("enfant_1").reserve == 0


async def test_fermee_creation_directe_permise(fermee: Kanban) -> None:
    """CA13 : la création directe d'un enfant (option activée) reste permise."""
    await fermee.manager.async_modifier_reglages(enfants_creent_directement=True)
    reponse = await _creer(
        fermee, "enfant_lie", titre="Ranger", projet="maison", statut="a_faire"
    )
    assert reponse["result"]["ticket"]["statut"] == "a_faire"
    # Mais une idée explicite reste refusée.
    reponse = await _creer(fermee, "enfant_lie", **{**IDEE, "assignes": ["enfant_2"]})
    assert reponse["error"]["code"] == "conflict"


async def test_fermee_parents_et_automatisations_non_concernes(fermee: Kanban) -> None:
    """CA13 : un parent et une automatisation proposent toujours une idée."""
    reponse = await _creer(
        fermee, "parent", titre="Repeindre", projet="maison", statut="idee"
    )
    assert reponse["result"]["ticket"]["statut"] == "idee"
    resultat = await appeler_action(
        fermee.hass,
        "create_ticket",
        reponse=True,
        titre="Vacances",
        projet="vacances",
        statut="idee",
    )
    assert resultat["statut"] == "idee"


async def test_fermee_todo_enfant_et_tablette(fermee: Kanban) -> None:
    """CA13 : ajout d'un élément todo par un enfant lié (idée) ou la tablette :
    refusé ; par un parent : permis."""
    for compte in ("enfant_lie", "tablette"):
        with pytest.raises(HomeAssistantError):
            await appeler_todo(
                fermee.hass,
                "add_item",
                MAISON,
                fermee.utilisateurs[compte],
                item="Toboggan",
            )
    await appeler_todo(
        fermee.hass, "add_item", MAISON, fermee.utilisateurs["parent"], item="Tondre"
    )
    assert any(t.titre == "Tondre" for t in fermee.manager.tickets())
    assert not any(t.titre == "Toboggan" for t in fermee.manager.tickets())


async def test_fermee_assist(fermee: Kanban) -> None:
    """CA13 : Assist (sans contexte frais) ne peut plus ajouter d'idée."""
    assert await async_setup_component(fermee.hass, "intent", {})
    await fermee.hass.async_block_till_done()
    parent = fermee.utilisateurs["parent_admin"]
    with pytest.raises(intent.IntentHandleError, match="boîte à idées est fermée"):
        await _intention(
            fermee.hass, "HassListAddItem", "toboggan", Context(user_id=parent.id)
        )
    assert not any(t.titre.lower() == "toboggan" for t in fermee.manager.tickets())
    # Rouverte, Assist ajoute de nouveau une idée.
    await fermee.manager.async_modifier_reglages(boite_a_idees=True)
    await _intention(
        fermee.hass, "HassListAddItem", "toboggan", Context(user_id=parent.id)
    )
    assert any(t.titre.lower() == "toboggan" for t in fermee.manager.tickets())
