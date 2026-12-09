"""Action ``kanban_familial.appliquer_modele`` (lot P3-e) : CA17."""

from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers import entity_registry as er
import pytest

from custom_components.kanban_familial.manager import KanbanManager

from .common import MockConfigEntry, appeler_action

# Lot P3-f : textes français (système HA en français, réglage « auto »).
pytestmark = pytest.mark.usefixtures("langue_fr")

BOUTON = "button.kanban_modele_ranger_son_linge"


@pytest.fixture
async def linge(
    hass: HomeAssistant, manager: KanbanManager, famille: dict[str, Any]
) -> str:
    """Le modèle « Ranger son linge » (Enfant 1, Enfant 2), et son bouton."""
    modele = await manager.async_creer_modele(
        {"titre": "Ranger son linge", "projet": "maison"},
        "chacun",
        membres=["enfant_1", "enfant_2"],
    )
    await hass.async_block_till_done()
    return modele.id


def _nes(manager: KanbanManager) -> list[Any]:
    return [t for t in manager.tickets() if t.modele_id]


@pytest.mark.parametrize(
    "reference",
    ["id", BOUTON, "Ranger son linge", "ranger SON linge", "Rangér son linge"],
)
async def test_resolution(
    hass: HomeAssistant, manager: KanbanManager, linge: str, reference: str
) -> None:
    """CA17 : par id, par entité, par nom (casse, accents)."""
    ref = linge if reference == "id" else reference
    reponse = await appeler_action(hass, "appliquer_modele", reponse=True, modele=ref)
    assert reponse["modele_id"] == linge
    assert len(reponse["ticket_ids"]) == 2
    assert reponse["message"].startswith("« Ranger son linge » créé pour")


async def test_entite_renommee(
    hass: HomeAssistant, manager: KanbanManager, linge: str
) -> None:
    """CA17, CL11 : un ``entity_id`` renommé dans HA se résout par le registre."""
    registre = er.async_get(hass)
    registre.async_update_entity(BOUTON, new_entity_id="button.linge_des_enfants")
    await hass.async_block_till_done()
    await appeler_action(hass, "appliquer_modele", modele="button.linge_des_enfants")
    assert len(_nes(manager)) == 2


async def test_sans_reponse(
    hass: HomeAssistant, manager: KanbanManager, linge: str
) -> None:
    """CA17 : sans réponse demandée, l'action réussit aussi."""
    assert await appeler_action(hass, "appliquer_modele", modele=linge) is None
    assert len(_nes(manager)) == 2


async def test_inconnu_et_ambigu(
    hass: HomeAssistant, manager: KanbanManager, linge: str
) -> None:
    """CA17 : inconnu, puis deux modèles du même nom."""
    with pytest.raises(ServiceValidationError):
        await appeler_action(hass, "appliquer_modele", modele="Inconnu")
    await manager.async_creer_modele(
        {"titre": "Ranger son linge", "projet": "ecole"},
        "chacun",
        membres=["enfant_1"],
    )
    with pytest.raises(ServiceValidationError):
        await appeler_action(hass, "appliquer_modele", modele="Ranger son linge")
    with pytest.raises(ServiceValidationError):
        await appeler_action(hass, "appliquer_modele", modele="sensor.inconnu")


async def test_archive(hass: HomeAssistant, manager: KanbanManager, linge: str) -> None:
    """CA17 : un modèle archivé : conflit, rien de créé."""
    await manager.async_archiver_modele(linge)
    with pytest.raises(HomeAssistantError, match="archivé"):
        await appeler_action(hass, "appliquer_modele", modele=linge)
    assert _nes(manager) == []


async def test_remplacements(
    hass: HomeAssistant, manager: KanbanManager, linge: str
) -> None:
    """CA17 : ``membres`` (par prénom) et ``echeance`` remplacent ceux du modèle."""
    reponse = await appeler_action(
        hass,
        "appliquer_modele",
        reponse=True,
        modele=linge,
        membres=["Parent B"],
        echeance="dans_n_jours",
        jours=3,
    )
    (ticket_id,) = reponse["ticket_ids"]
    ticket = manager.ticket(ticket_id)
    assert ticket.assignes == ("parent_b",)
    assert ticket.echeance is not None
    reponse = await appeler_action(
        hass,
        "appliquer_modele",
        reponse=True,
        modele=linge,
        membres=["enfant_1"],
        echeance="aucune",
    )
    assert manager.ticket(reponse["ticket_ids"][0]).echeance is None


@pytest.mark.parametrize(
    "donnees",
    [
        {"echeance": "dans_n_jours"},
        {"echeance": "demain", "jours": 2},
        {"jours": 2},
        {"echeance": "dans_n_jours", "jours": 0},
        {"echeance": "dans_n_jours", "jours": 366},
        {"echeance": "plus_tard"},
        {"membres": []},
    ],
)
async def test_echeance_refusee(
    hass: HomeAssistant, manager: KanbanManager, linge: str, donnees: dict[str, Any]
) -> None:
    """CA17 : ``jours`` manquant, en trop, hors bornes ; rien de créé."""
    with pytest.raises(Exception):  # noqa: B017 - schéma ou validation
        await appeler_action(hass, "appliquer_modele", modele=linge, **donnees)
    assert _nes(manager) == []


async def test_membres_pour_un_groupe(
    hass: HomeAssistant, manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """CA17 : ``membres`` avec un modèle de groupe est refusé."""
    table = await manager.async_creer_modele(
        {"titre": "Mettre la table", "projet": "maison", "groupe": "enfants"},
        "groupe",
    )
    with pytest.raises(ServiceValidationError):
        await appeler_action(
            hass, "appliquer_modele", modele=table.id, membres=["Enfant 1"]
        )


async def test_non_charge(
    hass: HomeAssistant, linge: str, entree_chargee: MockConfigEntry
) -> None:
    """CA17 : entrée déchargée : ``non_charge``."""
    assert await hass.config_entries.async_unload(entree_chargee.entry_id)
    await hass.async_block_till_done()
    with pytest.raises(ServiceValidationError):
        await appeler_action(hass, "appliquer_modele", modele=linge)
