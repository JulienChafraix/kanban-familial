"""Concurrence des tâches récurrentes (lot P3-a, 3.7.5) : CA11.

Deux écrans qui finissent la même carte ne créent qu'une seule suivante.
Lot P3-j (5.8), CA21 : un geste et le retrait de minuit, dans les deux ordres.
"""

from __future__ import annotations

import asyncio
from typing import Any

from freezegun.api import FrozenDateTimeFactory
import pytest

from custom_components.kanban_familial.exceptions import KanbanError
from custom_components.kanban_familial.travail import CLE_TRAVAIL

from .common import appeler_action, appeler_todo, cartes, creer_regle, disponible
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


# ---------------------------------------------------------------------------
# P3-j : un geste et le retrait de minuit (CA21)
# ---------------------------------------------------------------------------

MINUIT_MARDI = "2026-12-01T00:00:00+01:00"


async def _volets(k: Kanban, freezer: FrozenDateTimeFactory) -> str:
    """« Fermer les volets » pour Enfant 1, carte du lundi, horloge à minuit."""
    regle = await creer_regle(
        k.manager,
        regle="FREQ=DAILY",
        apparition="le_jour_meme",
        si_depassee="retirer",
        qui={"mode": "tour_de_role", "membres": ["enfant_1"]},
        modele={"titre": "Fermer les volets", "projet": "maison"},
    )
    k.regles["volets"] = regle.id
    (carte,) = cartes(k.manager, regle.id)
    k.tickets["volets"] = carte.id
    freezer.move_to(MINUIT_MARDI)
    return str(regle.id)


def _passage(k: Kanban) -> Any:
    return k.hass.data[CLE_TRAVAIL].async_passer(relancer=False, naissances_seules=True)


def _cartes(k: Kanban, regle: str) -> list[tuple[int, bool, bool]]:
    """(numéro, faite, retirée) de chaque carte."""
    return [
        (c.occurrence, c.fait_le is not None, c.retiree)
        for c in cartes(k.manager, regle)
    ]


async def test_fait_puis_passage(
    kanban_poubelles: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """CA21 : « Fait » d'abord : faite, étoile donnée, pas retirée, une suivante."""
    k = kanban_poubelles
    regle = await _volets(k, freezer)
    await asyncio.gather(
        k.manager.async_modifier_ticket(k.tickets["volets"], statut="fait"),
        _passage(k),
    )
    assert _cartes(k, regle) == [(1, True, False), (2, False, False)]
    assert disponible(k.manager, "enfant_1") == 1


@pytest.mark.parametrize("avec_version", [True, False])
async def test_passage_puis_fait(
    kanban_poubelles: Kanban, freezer: FrozenDateTimeFactory, avec_version: bool
) -> None:
    """CA21 : le passage d'abord : « Fait » est refusé, la carte n'est pas faite."""
    k = kanban_poubelles
    regle = await _volets(k, freezer)
    version = {"version_attendue": k.manager.ticket(k.tickets["volets"]).version}
    _, geste = await asyncio.gather(
        _passage(k),
        k.manager.async_modifier_ticket(
            k.tickets["volets"], statut="fait", **(version if avec_version else {})
        ),
        return_exceptions=True,
    )
    assert isinstance(geste, KanbanError)
    assert _cartes(k, regle) == [(1, False, True), (2, False, False)]
    assert disponible(k.manager, "enfant_1") == 0


async def test_echeance_repoussee_puis_passage(
    kanban_poubelles: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """CA21 : échéance repoussée d'abord : la carte reste, sans suivante."""
    k = kanban_poubelles
    regle = await _volets(k, freezer)
    await asyncio.gather(
        k.manager.async_modifier_ticket(
            k.tickets["volets"], echeance={"date": "2026-12-01"}
        ),
        _passage(k),
    )
    assert _cartes(k, regle) == [(1, False, False)]


async def test_deux_passages(
    kanban_poubelles: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """CA21 : deux passages de suite : le second ne trouve rien."""
    k = kanban_poubelles
    regle = await _volets(k, freezer)
    recues: list[Any] = []
    k.manager.ecouter(recues.append)
    await asyncio.gather(
        *(k.manager.async_faire_naitre_cartes(differer_annonce=True) for _ in range(2))
    )
    assert len(recues) == 1
    assert _cartes(k, regle) == [(1, False, True), (2, False, False)]


async def test_passage_puis_modification_perimee(
    kanban_poubelles: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """CA21 : une modification lue avant le passage : ``version_conflict``."""
    k = kanban_poubelles
    await _volets(k, freezer)
    lue = k.regle_cible("volets")
    await _passage(k)
    avant = k.manager._serialiser()
    parent = await k.client("parent_admin")
    erreur = await parent.erreur("recurrence/modifier", **lue, si_depassee="garder")
    assert erreur["code"] == "version_conflict"
    assert k.manager._serialiser() == avant
