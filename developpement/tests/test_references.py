"""Références par identifiant ou par nom (lot P2-b, 3.2) : CA4."""

from __future__ import annotations

from typing import Any

import pytest

from custom_components.kanban_familial.exceptions import ErreurValidation
from custom_components.kanban_familial.manager import KanbanManager
from custom_components.kanban_familial.references import (
    resoudre_groupe,
    resoudre_membre,
    resoudre_membres,
    resoudre_projet,
)


async def test_identifiant_exact(
    manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """CA4 : un identifiant exact désigne son objet."""
    assert resoudre_projet(manager, "ecole") == "ecole"
    assert resoudre_groupe(manager, "tout_le_monde") == "tout_le_monde"
    assert resoudre_membre(manager, "enfant_1") == "enfant_1"


@pytest.mark.parametrize("ref", ["École", "ECOLE", "ecole", "  école "])
async def test_nom_sans_casse_ni_accents(manager: KanbanManager, ref: str) -> None:
    """CA4 : le nom se compare sans casse ni accents."""
    assert resoudre_projet(manager, ref.strip()) == "ecole"


async def test_noms_de_groupes_et_de_membres(
    manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """CA4 : « Tout le monde » et un prénom désignent leur objet."""
    assert resoudre_groupe(manager, "Tout le monde") == "tout_le_monde"
    assert resoudre_groupe(manager, "ENFANTS") == "enfants"
    assert resoudre_membre(manager, "Enfant 1") == "enfant_1"
    assert resoudre_membre(manager, "parent b") == "parent_b"


async def test_identifiant_prioritaire(manager: KanbanManager) -> None:
    """CA4, CL3 : l'identifiant l'emporte sur le nom d'un autre objet."""
    await manager.async_modifier_projet("maison", nom="Atelier")
    nouveau = await manager.async_creer_projet("Maison", "mdi:home", "#123456")
    assert nouveau.id == "maison_2"
    assert resoudre_projet(manager, "maison") == "maison"
    assert resoudre_projet(manager, "Atelier") == "maison"


async def test_ambiguite(manager: KanbanManager) -> None:
    """CA4 : deux objets actifs au même nom donnent une erreur qui les cite."""
    await manager.async_creer_groupe("Les grands")
    await manager.async_creer_groupe("Les Grands")
    with pytest.raises(ErreurValidation) as erreur:
        resoudre_groupe(manager, "les GRANDS")
    message = str(erreur.value)
    assert "les_grands" in message and "les_grands_2" in message
    assert "utilisez l'identifiant" in message
    assert erreur.value.champ == "groupe"


async def test_actif_prefere_a_l_archive(manager: KanbanManager) -> None:
    """CA4 : un actif et un archivé au même nom : l'actif."""
    ancien = await manager.async_creer_groupe("Courses")
    await manager.async_archiver_groupe(ancien.id)
    nouveau = await manager.async_creer_groupe("courses")
    assert resoudre_groupe(manager, "COURSES") == nouveau.id


async def test_archive_seul(manager: KanbanManager) -> None:
    """CA4 : un archivé seul est désigné ; le gestionnaire refusera ensuite."""
    await manager.async_modifier_projet("vacances", archive=True)
    assert resoudre_projet(manager, "Vacances") == "vacances"
    assert resoudre_projet(manager, "vacances") == "vacances"


async def test_inconnu(manager: KanbanManager) -> None:
    """CA4 : une référence inconnue donne une erreur qui la cite."""
    with pytest.raises(ErreurValidation) as erreur:
        resoudre_projet(manager, "Jardin")
    assert str(erreur.value) == "projet : aucun projet ne s'appelle « Jardin »."
    with pytest.raises(ErreurValidation, match="aucun membre"):
        resoudre_membre(manager, "Personne")


async def test_liste_de_membres(
    manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """CA4 : une liste garde l'ordre, sans doublon ; une valeur ambiguë est citée."""
    assert resoudre_membres(manager, ["Enfant 1", "enfant_1", "Parent A"]) == [
        "enfant_1",
        "parent_a",
    ]
    await manager.async_creer_membre("enfant-2", "enfant", "#123456")
    with pytest.raises(ErreurValidation) as erreur:
        resoudre_membres(manager, ["parent_a", "Enfant 2!"])
    assert "« Enfant 2! »" in str(erreur.value)
    assert erreur.value.champ == "assignes"
