"""Concurrence des tâches récurrentes (lot P3-a, 3.7.5) : CA11.

Deux écrans qui finissent la même carte ne créent qu'une seule suivante.
"""

from __future__ import annotations

from .common import appeler_action, appeler_todo, cartes
from .conftest import Kanban

QUOTIDIEN = "todo.kanban_quotidien"


async def test_deux_ecrans_meme_version(kanban_poubelles: Kanban) -> None:
    """CA11 : deux ticket/deplacer vers Fait avec la même version : un seul passe."""
    parent = await kanban_poubelles.client("parent_admin")
    tablette = await kanban_poubelles.client("tablette")
    cible = kanban_poubelles.cible("carte_1")
    premier = await parent.envoyer_sans_attendre(
        "ticket/deplacer", **cible, statut="fait"
    )
    second = await tablette.envoyer_sans_attendre(
        "ticket/deplacer", **cible, statut="fait", au_nom_de="enfant_1"
    )
    reponses = [await parent.resultat(premier), await tablette.resultat(second)]
    assert sorted(r["success"] for r in reponses) == [False, True]
    (refus,) = [r for r in reponses if not r["success"]]
    assert refus["error"]["code"] == "version_conflict"
    regle = kanban_poubelles.regles["poubelles"]
    assert [c.occurrence for c in cartes(kanban_poubelles.manager, regle)] == [1, 2]


async def test_todo_puis_move_ticket(kanban_poubelles: Kanban) -> None:
    """CA11 : case cochée puis action move_ticket (sans version) : une suivante."""
    hass = kanban_poubelles.hass
    carte = kanban_poubelles.tickets["carte_1"]
    await appeler_todo(
        hass,
        "update_item",
        QUOTIDIEN,
        kanban_poubelles.utilisateurs["parent_admin"],
        item=carte,
        status="completed",
    )
    await appeler_action(hass, "move_ticket", ticket_id=carte, statut="fait")
    regle = kanban_poubelles.regles["poubelles"]
    assert [c.occurrence for c in cartes(kanban_poubelles.manager, regle)] == [1, 2]


async def test_parent_modifie_pendant_qu_un_enfant_finit(
    kanban_poubelles: Kanban,
) -> None:
    """CA11 : la génération avance la version ; la modification du parent échoue."""
    parent = await kanban_poubelles.client("parent_admin")
    lue = kanban_poubelles.regle_cible("poubelles")
    tablette = await kanban_poubelles.client("tablette")
    await tablette.ok(
        "ticket/deplacer",
        **kanban_poubelles.cible("carte_1"),
        statut="fait",
        au_nom_de="enfant_1",
    )
    avant = kanban_poubelles.manager._serialiser()
    erreur = await parent.erreur("recurrence/modifier", **lue, regle="FREQ=DAILY")
    assert erreur["code"] == "version_conflict"
    assert kanban_poubelles.manager._serialiser() == avant
