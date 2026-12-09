"""Messages des modèles de tâches en anglais (lot P3-f) : CA16, CA19.

Les mêmes cas que ``test_modeles_calcul.py`` (analyse P3-e, 3.4.5 et 3.5),
avec les textes anglais, les mêmes que le panneau (``CAS`` de
``frontend/test/modeles-message.test.ts``) ; puis le ``message`` de l'action ``appliquer_modele``
et des commandes ``modele/*`` selon la langue du serveur.
"""

from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial import modeles as calcul
from custom_components.kanban_familial.const import PourModele
from custom_components.kanban_familial.langues import TEXTES
from custom_components.kanban_familial.manager import KanbanManager

from .common import appeler_action
from .conftest import Kanban

EN = TEXTES["en"]


@pytest.mark.parametrize(
    ("pour", "crees", "sautes", "attendu"),
    [
        (
            PourModele.CHACUN,
            ["Enfant 1"],
            [],
            "“Ranger son linge” added for Enfant 1.",
        ),
        (
            PourModele.CHACUN,
            ["Enfant 1"],
            ["Enfant 2"],
            "“Ranger son linge” added for Enfant 1. Enfant 2 already has one.",
        ),
        (
            PourModele.CHACUN,
            ["Enfant 1"],
            ["Enfant 2", "Enfant 3"],
            "“Ranger son linge” added for Enfant 1. Enfant 2 and Enfant 3 already "
            "have one.",
        ),
        (
            PourModele.CHACUN,
            [],
            ["Enfant 1", "Enfant 2"],
            "Nothing created: Enfant 1 and Enfant 2 already have one.",
        ),
        (
            PourModele.CHACUN,
            [],
            ["Enfant 1"],
            "Nothing created: Enfant 1 already has one.",
        ),
        (
            PourModele.CHACUN,
            ["Enfant 1", "Enfant 2", "Enfant 3"],
            [],
            "“Ranger son linge” added for Enfant 1, Enfant 2 and Enfant 3.",
        ),
        (
            PourModele.ENSEMBLE,
            ["Enfant 1", "Enfant 2"],
            [],
            "“Ranger son linge” added for Enfant 1 and Enfant 2, together.",
        ),
        (
            PourModele.ENSEMBLE,
            ["Enfant 1"],
            [],
            "“Ranger son linge” added for Enfant 1.",
        ),
        (
            PourModele.ENSEMBLE,
            ["Enfant 2"],
            ["Enfant 1"],
            "“Ranger son linge” added for Enfant 2. Enfant 1 already has it.",
        ),
        (
            PourModele.ENSEMBLE,
            [],
            ["Enfant 1", "Enfant 2"],
            "Nothing created: Enfant 1 and Enfant 2 already have it.",
        ),
    ],
)
def test_message_application(
    pour: PourModele, crees: list[str], sautes: list[str], attendu: str
) -> None:
    """CA16 : chaque message de 3.4.5 en anglais, au singulier et au pluriel."""
    assert (
        calcul.message_application(
            EN, nom="Ranger son linge", pour=pour, crees=crees, sautes_=sautes
        )
        == attendu
    )


def test_message_groupe() -> None:
    """CA16 : le groupe créé, puis sauté."""
    commun: dict[str, Any] = {
        "nom": "Mettre la table",
        "pour": PourModele.GROUPE,
        "crees": [],
        "sautes_": [],
        "groupe": "Enfants",
    }
    assert (
        calcul.message_application(EN, **commun, groupe_cree=True)
        == "“Mettre la table” added for the Enfants group."
    )
    assert (
        calcul.message_application(EN, **commun)
        == "Nothing created: the Enfants group already has one."
    )


@pytest.mark.parametrize(
    ("archives", "gardes", "attendu"),
    [
        (2, 0, "Undone."),
        (1, 1, "Undone, except 1 task already changed."),
        (1, 2, "Undone, except 2 tasks already changed."),
        (0, 2, "Nothing to undo: the tasks have already been changed."),
    ],
)
def test_message_annulation(archives: int, gardes: int, attendu: str) -> None:
    """CA16 : chaque message de 3.5 en anglais."""
    assert calcul.message_annulation(EN, archives, gardes) == attendu


def test_message_identique_au_panneau() -> None:
    """CA16 : cas croisé, le même texte que le panneau en anglais.

    La chaîne attendue est écrite telle quelle dans
    ``frontend/test/modeles-message.test.ts`` (« le panneau affiche le message
    recomposé ») : serveur et panneau disent la même chose.
    """
    assert (
        calcul.message_application(
            EN,
            nom="Ranger son linge",
            pour=PourModele.CHACUN,
            crees=["Parent A"],
            sautes_=["Enfant 1"],
        )
        == "“Ranger son linge” added for Parent A. Enfant 1 already has one."
    )


@pytest.fixture
async def linge(manager: KanbanManager, famille: dict[str, Any]) -> str:
    """Le modèle « Ranger son linge » (Enfant 1, Enfant 2)."""
    modele = await manager.async_creer_modele(
        {"titre": "Ranger son linge", "projet": "maison"},
        "chacun",
        membres=["enfant_1", "enfant_2"],
    )
    return modele.id


@pytest.mark.parametrize(
    ("systeme", "reglage", "attendu"),
    [
        ("en", "auto", "“Ranger son linge” added for Enfant 1 and Enfant 2."),
        ("de", "auto", "“Ranger son linge” added for Enfant 1 and Enfant 2."),
        ("fr", "auto", "« Ranger son linge » créé pour Enfant 1 et Enfant 2."),
        ("en", "fr", "« Ranger son linge » créé pour Enfant 1 et Enfant 2."),
        ("fr", "en", "“Ranger son linge” added for Enfant 1 and Enfant 2."),
    ],
)
async def test_message_de_l_action(
    hass: HomeAssistant,
    manager: KanbanManager,
    linge: str,
    systeme: str,
    reglage: str,
    attendu: str,
) -> None:
    """CA19 : le ``message`` de l'action suit la langue du serveur."""
    hass.config.language = systeme
    await manager.async_modifier_reglages(langue=reglage)
    reponse = await appeler_action(hass, "appliquer_modele", reponse=True, modele=linge)
    assert reponse["message"] == attendu


async def test_commandes_websocket_en_anglais(
    hass: HomeAssistant, kanban: Kanban
) -> None:
    """CA16 : ``modele/appliquer`` et ``modele/annuler`` (champ ``message``)."""
    hass.config.language = "en"
    parent = await kanban.client("parent")
    modele = (
        await parent.ok(
            "modele/creer",
            contenu={"titre": "Ranger son linge", "projet": "maison"},
            pour="chacun",
            membres=["enfant_1"],
        )
    )["modele"]
    resultat = await parent.ok("modele/appliquer", modele_id=modele["id"])
    assert resultat["message"] == "“Ranger son linge” added for Enfant 1."
    annule = await parent.ok(
        "modele/annuler",
        tickets=[
            {"ticket_id": t["id"], "version": t["version"]} for t in resultat["tickets"]
        ],
    )
    assert annule["message"] == "Undone."
