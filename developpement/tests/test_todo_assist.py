"""Identité de l'appelant et Assist (lot P2-a, section 3.2) : CA8.

Une intention d'Assist appelle l'entité sans contexte : l'acteur est
« inconnu » et ne peut qu'ajouter une idée (repli de Q1, à confirmer), même
juste après une action d'un parent sur la même liste (contexte périmé).
"""

from __future__ import annotations

import asyncio
from typing import Any

from homeassistant.core import Context, HomeAssistant
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import intent
from homeassistant.setup import async_setup_component
import pytest

from custom_components.kanban_familial.droits import MSG_ASSIST

from .common import appeler_todo
from .conftest import Kanban

MAISON = "todo.kanban_maison"


@pytest.fixture
async def assist(kanban: Kanban) -> Kanban:
    """Le tableau de test, avec les intentions chargées (dont celles de todo)."""
    assert await async_setup_component(kanban.hass, "intent", {})
    await kanban.hass.async_block_till_done()
    return kanban


async def _intention(
    hass: HomeAssistant, nom: str, item: str, contexte: Context | None = None
) -> Any:
    return await intent.async_handle(
        hass,
        "test",
        nom,
        {"item": {"value": item}, "name": {"value": "Kanban Maison"}},
        context=contexte or Context(),
    )


def _etat(kanban: Kanban) -> dict[str, Any]:
    return {t.id: t.as_dict() for t in kanban.manager.tickets()}


async def test_ajout_par_assist_cree_une_idee(assist: Kanban) -> None:
    """CA8 : HassListAddItem crée une idée, sans auteur, même pour un parent."""
    parent = assist.utilisateurs["parent_admin"]
    await _intention(
        assist.hass, "HassListAddItem", "réparer la porte", Context(user_id=parent.id)
    )
    ticket = next(t for t in assist.manager.tickets() if t.titre == "Réparer la porte")
    assert (ticket.statut, ticket.cree_par, ticket.nature) == (
        "idee",
        None,
        "obligatoire",
    )


@pytest.mark.parametrize("nom", ["HassListCompleteItem", "HassListRemoveItem"])
async def test_cocher_et_retirer_refuses(assist: Kanban, nom: str) -> None:
    """CA8 : cocher et retirer par Assist sont refusés (IntentHandleError)."""
    avant = _etat(assist)
    with pytest.raises(intent.IntentHandleError, match="Depuis Assist"):
        await _intention(assist.hass, nom, "Ranger la chambre")
    assert _etat(assist) == avant
    assert MSG_ASSIST.startswith("Depuis Assist")


async def test_contexte_perime_apres_une_action_reussie(assist: Kanban) -> None:
    """CA8, CL1 : juste après une action d'un parent, Assist reste inconnu."""
    hass = assist.hass
    parent = assist.utilisateurs["parent_admin"]
    await appeler_todo(
        hass, "update_item", MAISON, parent, item=assist.tickets["e1"], rename="Ranger"
    )
    avant = _etat(assist)
    # Sans rendre la main à la boucle : le contexte a été consommé.
    with pytest.raises(intent.IntentHandleError):
        await _intention(hass, "HassListCompleteItem", "Ranger")
    assert _etat(assist) == avant
    await _intention(hass, "HassListAddItem", "Bricoler")
    assert next(
        t for t in assist.manager.tickets() if t.titre == "Bricoler"
    ).statut == ("idee")


async def test_contexte_perime_apres_une_action_echouee(assist: Kanban) -> None:
    """CA8, CL2 : une action qui échoue avant la méthode ne laisse rien derrière.

    L'action pose le contexte puis échoue (item_not_found) avant d'appeler
    l'entité. L'intention qui suit (dans une autre tâche, comme Assist)
    reste inconnue.
    """
    hass = assist.hass
    parent = assist.utilisateurs["parent_admin"]
    with pytest.raises(ServiceValidationError):
        await appeler_todo(
            hass, "update_item", MAISON, parent, item="absent", status="completed"
        )
    await hass.async_block_till_done()
    avant = _etat(assist)
    tache = hass.async_create_task(
        _intention(hass, "HassListCompleteItem", "Ranger la chambre")
    )
    with pytest.raises(intent.IntentHandleError):
        await tache
    assert _etat(assist) == avant
    await _intention(hass, "HassListAddItem", "Planter des fleurs")
    ticket = next(
        t for t in assist.manager.tickets() if t.titre == "Planter des fleurs"
    )
    assert ticket.statut == "idee"


async def test_contexte_dans_une_autre_tache(assist: Kanban) -> None:
    """CA8 : le contexte posé dans une tâche n'est visible que d'elle.

    Mécanisme vérifié en direct : une action en attente dans une tâche ne
    prête pas son contexte à une autre (Assist), même sans que la boucle
    reprenne la main ; dans la tâche qui l'a posé, il est lu une seule fois.
    """
    hass = assist.hass
    entite = hass.data["todo"].get_entity(MAISON)
    contexte = Context(user_id=assist.utilisateurs["parent_admin"].id)
    lus: list[Context | None] = []
    fin = asyncio.Event()

    async def action() -> None:
        entite.async_set_context(contexte)
        await fin.wait()

    tache = hass.async_create_task(action())  # démarre tout de suite (eager)
    assert entite._contexte_de_l_appel() is None  # autre tâche : invisible
    fin.set()
    await tache

    entite.async_set_context(contexte)
    lus.append(entite._contexte_de_l_appel())
    lus.append(entite._contexte_de_l_appel())  # déjà consommé
    assert lus == [contexte, None]
    entite.async_set_context(contexte)
    await asyncio.sleep(0)  # la boucle a repris la main : expiré
    assert entite._contexte_de_l_appel() is None


async def test_actions_concurrentes_chacune_son_acteur(assist: Kanban) -> None:
    """CA8 : deux actions concurrentes, sur deux listes ou la même."""
    hass = assist.hass
    parent = assist.utilisateurs["parent_admin"]
    tablette = assist.utilisateurs["tablette"]
    await asyncio.gather(
        appeler_todo(hass, "add_item", MAISON, parent, item="Parent maison"),
        appeler_todo(
            hass, "add_item", "todo.kanban_ecole", tablette, item="Écran école"
        ),
        appeler_todo(hass, "add_item", MAISON, tablette, item="Écran maison"),
        appeler_todo(
            hass, "add_item", "todo.kanban_ecole", parent, item="Parent école"
        ),
    )
    tickets = {t.titre: t for t in assist.manager.tickets()}
    assert tickets["Parent maison"].statut == "a_faire"
    assert tickets["Parent maison"].cree_par == "parent_a"
    assert tickets["Parent école"].statut == "a_faire"
    assert tickets["Écran école"].statut == "idee"
    assert tickets["Écran maison"].statut == "idee"
