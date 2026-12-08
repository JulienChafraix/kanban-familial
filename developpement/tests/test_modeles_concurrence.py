"""Concurrence des modèles de tâches (lot P3-e) : CA13.

Les vérifications et l'écriture se font dans le même tour de boucle : deux
déclenchements simultanés ne créent qu'un ticket par membre (Q1).
"""

from __future__ import annotations

import asyncio
from typing import Any

from homeassistant.core import Context
import pytest

from custom_components.kanban_familial.const import DOMAIN

from .conftest import Kanban

BOUTON = "button.kanban_modele_ranger_son_linge"


@pytest.fixture
async def linge(kanban: Kanban) -> Kanban:
    """Le tableau de test et le modèle « Ranger son linge »."""
    modele = await kanban.manager.async_creer_modele(
        {"titre": "Ranger son linge", "projet": "maison"},
        "chacun",
        membres=["enfant_1", "enfant_2"],
    )
    kanban.modeles["linge"] = modele.id
    await kanban.hass.async_block_till_done()
    return kanban


def _nes(kanban: Kanban) -> list[Any]:
    return [t for t in kanban.manager.tickets() if t.modele_id and not t.archive_le]


async def test_deux_clients_simultanes(linge: Kanban) -> None:
    """CA13 : deux parents touchent en même temps : deux tickets en tout."""
    a = await linge.client("parent_admin")
    b = await linge.client("parent")
    ra, rb = await asyncio.gather(
        a.ok("modele/appliquer", modele_id=linge.modeles["linge"]),
        b.ok("modele/appliquer", modele_id=linge.modeles["linge"]),
    )
    assert len(ra["tickets"]) + len(rb["tickets"]) == 2
    assert len(_nes(linge)) == 2


async def test_bouton_et_action_simultanes(linge: Kanban) -> None:
    """CA13 : bouton et action en même temps, puis deux appuis."""
    hass = linge.hass
    await asyncio.gather(
        hass.services.async_call(
            "button",
            "press",
            target={"entity_id": BOUTON},
            blocking=True,
            context=Context(),
        ),
        hass.services.async_call(
            DOMAIN,
            "appliquer_modele",
            {"modele": linge.modeles["linge"]},
            blocking=True,
            context=Context(),
        ),
    )
    assert len(_nes(linge)) == 2
    await asyncio.gather(
        *(
            hass.services.async_call(
                "button",
                "press",
                target={"entity_id": BOUTON},
                blocking=True,
                context=Context(),
            )
            for _ in range(2)
        )
    )
    assert len(_nes(linge)) == 2


async def test_appliquer_annuler_appliquer(linge: Kanban) -> None:
    """CA13, CA14 : après « Annuler », on peut de nouveau appliquer."""
    parent = await linge.client("parent_admin")
    resultat = await parent.ok("modele/appliquer", modele_id=linge.modeles["linge"])
    await parent.ok(
        "modele/annuler",
        tickets=[
            {"ticket_id": t["id"], "version": t["version"]} for t in resultat["tickets"]
        ],
    )
    assert _nes(linge) == []
    encore = await parent.ok("modele/appliquer", modele_id=linge.modeles["linge"])
    assert len(encore["tickets"]) == 2


async def test_modifier_version_perimee(linge: Kanban) -> None:
    """CA13 : deux modifications à la même version : la seconde est refusée."""
    a = await linge.client("parent_admin")
    b = await linge.client("parent")
    cible = linge.modele_cible("linge")
    resultats = await asyncio.gather(
        a.envoyer("modele/modifier", **cible, nom="A"),
        b.envoyer("modele/modifier", **cible, nom="B"),
    )
    assert sorted(r["success"] for r in resultats) == [False, True]
    echec = next(r for r in resultats if not r["success"])
    assert echec["error"]["code"] == "version_conflict"


async def test_ordonner_pendant_une_creation(linge: Kanban) -> None:
    """CA13 : une création entre la lecture et l'ordre : « rechargez »."""
    a = await linge.client("parent_admin")
    b = await linge.client("parent")
    ids = [m.id for m in linge.manager.modeles()]
    await b.ok(
        "modele/creer",
        contenu={"titre": "Courses", "projet": "maison"},
        pour="ensemble",
        membres=["parent_a"],
    )
    erreur = await a.erreur("modele/ordonner", modele_ids=ids)
    assert erreur["code"] == "conflict"
