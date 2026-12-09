"""Coups de main à vérifier et tâches récurrentes (lot P3-g, 3.6) : CA12.

Règle de référence : « Sortir les poubelles » (lundi et jeudi, Enfant 1 puis
Enfant 2), à Paris, le lundi 30/11/2026 à 10 h. Enfant 1 est soumis à
vérification ; il fait sa carte n° 1 sur la tablette.
"""

from __future__ import annotations

from datetime import date
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial.changements import Collection, Publication
from custom_components.kanban_familial.const import Statut
from custom_components.kanban_familial.manager import KanbanManager

from .common import (
    JOUR_MEME,
    LUNDI_10H,
    POUBELLES,
    cartes,
    creer_regle,
    disponible,
    finir,
    origine_enfant,
    soumettre,
)

JEUDI = date(2026, 12, 3)
JEUDI_MIDI = "2026-12-03T12:00:00+01:00"


@pytest.fixture
async def gestion(
    hass: HomeAssistant,
    manager: KanbanManager,
    famille: dict[str, Any],
    freezer: FrozenDateTimeFactory,
) -> KanbanManager:
    """Le gestionnaire à Paris, lundi 10 h ; Enfant 1 soumis."""
    await hass.config.async_set_time_zone("Europe/Paris")
    freezer.move_to(LUNDI_10H)
    await soumettre(manager, "enfant_1")
    return manager


def _regles_publiees(recues: list[Publication]) -> list[Any]:
    return [
        c.objet
        for p in recues
        for c in p.changements
        if c.collection is Collection.RECURRENCE
    ]


def _ouvertes(manager: KanbanManager, regle_id: str) -> list[Any]:
    return [t for t in cartes(manager, regle_id) if t.statut != Statut.FAIT]


async def test_refus_derniere_carte_le_jour_meme(gestion: KanbanManager) -> None:
    """CA12 : le refus efface la date attendue ; une seule carte ouverte ;
    la série repart au prochain passage en Fait."""
    manager = gestion
    regle = await creer_regle(manager, **JOUR_MEME)
    carte = cartes(manager, regle.id)[0]
    fait = await finir(manager, carte.id, origine_enfant("enfant_1"))
    assert fait.verification is not None and fait.verification.a_verifier
    assert manager.recurrence(regle.id).attendue_le == JEUDI
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    await manager.async_verifier_coup_de_main(carte.id, decision="pas_encore")
    regle_apres = manager.recurrence(regle.id)
    assert regle_apres.attendue_le is None
    assert regle_apres.version == regle.version + 2
    assert len(recues) == 1
    assert [r.id for r in _regles_publiees(recues)] == [regle.id]
    assert [t.id for t in _ouvertes(manager, regle.id)] == [carte.id]
    # Minuit jeudi : aucune carte ne naît (la date attendue est effacée).
    assert await manager.async_faire_naitre_cartes(differer_annonce=False) == []
    # L'enfant refait : la série repart, la suivante est attendue.
    await finir(manager, carte.id, origine_enfant("enfant_1"))
    assert manager.recurrence(regle.id).attendue_le == JEUDI
    await manager.async_verifier_coup_de_main(carte.id, decision="valider")
    assert disponible(manager, "enfant_1") == 1
    assert manager.recurrence(regle.id).attendue_le == JEUDI


async def test_refus_avec_carte_suivante_deja_nee(
    gestion: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA12 : si la carte suivante existe déjà, rien n'est supprimé ni effacé."""
    manager = gestion
    regle = await creer_regle(manager, **JOUR_MEME)
    premiere = cartes(manager, regle.id)[0]
    await finir(manager, premiere.id, origine_enfant("enfant_1"))
    freezer.move_to(JEUDI_MIDI)
    (seconde,) = await manager.async_faire_naitre_cartes(differer_annonce=False)
    # La carte n° 2 (Enfant 2, non soumis) est faite : la n° 3 est attendue.
    await finir(manager, seconde.id, origine_enfant("enfant_2"))
    attendue = manager.recurrence(regle.id).attendue_le
    assert attendue is not None
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    await manager.async_verifier_coup_de_main(premiere.id, decision="pas_encore")
    assert manager.recurrence(regle.id).attendue_le == attendue
    assert _regles_publiees(recues) == []
    assert len(cartes(manager, regle.id)) == 2


async def test_refus_des_que_faite_deux_cartes(gestion: KanbanManager) -> None:
    """CA12, Q6 : en « dès que faite », la suivante est née : deux cartes ouvertes."""
    manager = gestion
    regle = await creer_regle(manager, **POUBELLES)
    premiere = cartes(manager, regle.id)[0]
    await finir(manager, premiere.id, origine_enfant("enfant_1"))
    assert len(cartes(manager, regle.id)) == 2
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    await manager.async_verifier_coup_de_main(premiere.id, decision="pas_encore")
    assert _regles_publiees(recues) == []
    assert len(_ouvertes(manager, regle.id)) == 2


async def test_refus_regle_arretee(gestion: KanbanManager) -> None:
    """CA12 : une règle arrêtée ne change pas au refus."""
    manager = gestion
    regle = await creer_regle(manager, **JOUR_MEME)
    carte = cartes(manager, regle.id)[0]
    await finir(manager, carte.id, origine_enfant("enfant_1"))
    await manager.async_activer_recurrence(regle.id, False)
    avant = manager.recurrence(regle.id)
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    await manager.async_verifier_coup_de_main(carte.id, decision="pas_encore")
    assert manager.recurrence(regle.id) == avant
    assert _regles_publiees(recues) == []


async def test_refus_regle_supprimee(gestion: KanbanManager) -> None:
    """Une règle supprimée a détaché sa carte : le refus ne touche aucune règle."""
    manager = gestion
    regle = await creer_regle(manager, **JOUR_MEME)
    carte = cartes(manager, regle.id)[0]
    await finir(manager, carte.id, origine_enfant("enfant_1"))
    await manager.async_supprimer_recurrence(regle.id)
    refuse, _ = await manager.async_verifier_coup_de_main(
        carte.id, decision="pas_encore"
    )
    assert refuse.recurrence_id is None
