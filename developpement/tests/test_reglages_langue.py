"""Le réglage ``langue`` par l'API WebSocket (lot P3-f) : CA3, CA4."""

from __future__ import annotations

from dataclasses import replace
from typing import Any

import pytest

from custom_components.kanban_familial.exceptions import ErreurValidation

from .conftest import Kanban


async def test_langue_seule_acceptee_et_publiee(kanban: Kanban) -> None:
    """CA3 : ``{langue: "en"}`` seul est accepté, enregistré et publié."""
    parent = await kanban.client("parent")
    abonnement, instantane = await parent.abonner()
    assert instantane["reglages"]["langue"] == "auto"
    reglages = (await parent.ok("reglages/modifier", langue="en"))["reglages"]
    assert reglages["langue"] == "en"
    assert kanban.manager.reglages().langue == "en"
    (evenement,) = await parent.evenements_en_attente(abonnement)
    (changement,) = evenement["changements"]
    assert (changement["collection"], changement["action"]) == ("reglages", "modifie")
    assert changement["objet"]["langue"] == "en"
    # L'instantané ``tableau`` porte la langue.
    assert (await parent.ok("tableau"))["reglages"]["langue"] == "en"
    # Retour à « Comme Home Assistant », avec un autre réglage.
    reglages = (
        await parent.ok("reglages/modifier", langue="auto", archiver_fait=False)
    )["reglages"]
    assert (reglages["langue"], reglages["archiver_fait"]) == ("auto", False)


@pytest.mark.parametrize("valeur", ["de", "EN", "", None, "Français", 3])
async def test_valeurs_refusees(kanban: Kanban, valeur: Any) -> None:
    """CA3 : hors de auto, fr, en : ``invalid_format`` sur ``langue``, rien ne change."""
    parent = await kanban.client("parent_admin")
    erreur = await parent.erreur("reglages/modifier", langue=valeur)
    assert erreur["code"] == "invalid_format"
    assert erreur["champs"] == ["langue"]
    assert kanban.manager.reglages().langue == "auto"


@pytest.mark.parametrize("compte", ["parent_admin", "parent", "admin"])
async def test_parents_et_administrateur(kanban: Kanban, compte: str) -> None:
    """CA4 : un parent et un administrateur HA non lié changent la langue."""
    client = await kanban.client(compte)
    await client.ok("reglages/modifier", langue="fr")
    assert kanban.manager.reglages().langue == "fr"


@pytest.mark.parametrize(
    ("compte", "champs"),
    [
        ("enfant_lie", {}),
        ("tablette", {}),
        ("tablette", {"au_nom_de": "enfant_1"}),
        ("invite", {}),
        ("supervisor", {}),
    ],
)
async def test_refus(kanban: Kanban, compte: str, champs: dict[str, Any]) -> None:
    """CA4 : enfant, écran partagé, lecteur : ``unauthorized``, rien ne change."""
    client = await kanban.client(compte)
    erreur = await client.erreur("reglages/modifier", langue="en", **champs)
    assert erreur["code"] == "unauthorized"
    assert kanban.manager.reglages().langue == "auto"


@pytest.mark.parametrize(
    ("compte", "membre"), [("parent", "parent_b"), ("parent_admin", "parent_a")]
)
async def test_refus_compte_lie_a_un_membre_archive(
    kanban: Kanban, compte: str, membre: str
) -> None:
    """CA4 : un compte lié à un parent archivé est lecteur, même administrateur HA."""
    await kanban.manager.async_archiver_membre(membre)
    client = await kanban.client(compte)
    erreur = await client.erreur("reglages/modifier", langue="en")
    assert erreur["code"] == "unauthorized"
    assert kanban.manager.reglages().langue == "auto"


async def test_gestionnaire_n_ecrit_qu_une_langue_connue(kanban: Kanban) -> None:
    """Le gestionnaire refuse un code bien formé mais inconnu, sans rien changer."""
    with pytest.raises(ErreurValidation) as erreur:
        await kanban.manager.async_modifier_reglages(langue="de")
    assert erreur.value.champ == "langue"
    assert kanban.manager.reglages().langue == "auto"
    # Un autre réglage se modifie même si la langue relue est inconnue
    # (fichier écrit par une version plus récente) : elle est gardée.
    manager = kanban.manager
    manager._reglages = replace(manager.reglages(), langue="de")
    reglages = await manager.async_modifier_reglages(archiver_fait=False)
    assert (reglages.langue, reglages.archiver_fait) == ("de", False)
