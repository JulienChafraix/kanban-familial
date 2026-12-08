"""Boutons des modèles de tâches (lot P3-e) : CA15, CA16."""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import Context, HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import device_registry as dr, entity_registry as er
import pytest

from custom_components.kanban_familial.const import DOMAIN, ID_APPAREIL, NOM_APPAREIL
from custom_components.kanban_familial.manager import KanbanManager

from .common import MockConfigEntry
from .conftest import recharger

BOUTON = "button.kanban_modele_ranger_son_linge"


async def _modele(
    manager: KanbanManager, nom: str = "Ranger son linge", **contenu: Any
):
    return await manager.async_creer_modele(
        {"titre": "Ranger son linge", "projet": "maison", **contenu},
        "chacun",
        nom=nom,
        membres=["enfant_1"],
    )


async def _appuyer(hass: HomeAssistant, entity_id: str = BOUTON) -> None:
    await hass.services.async_call(
        "button",
        "press",
        target={"entity_id": entity_id},
        blocking=True,
        context=Context(),
    )


async def test_naissance(
    hass: HomeAssistant, manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """CA15 : entity_id, unique_id, appareil, attribut, icône du projet."""
    modele = await _modele(manager)
    await hass.async_block_till_done()
    etat = hass.states.get(BOUTON)
    assert etat is not None
    assert etat.attributes["friendly_name"].endswith("Ranger son linge")
    assert etat.attributes["modele_id"] == modele.id
    assert etat.attributes["icon"] == "mdi:home"
    entree = er.async_get(hass).async_get(BOUTON)
    assert entree is not None
    assert (entree.platform, entree.unique_id) == (DOMAIN, f"modele_{modele.id}")
    appareil = dr.async_get(hass).async_get(entree.device_id)
    assert appareil is not None
    assert appareil.identifiers == {(DOMAIN, ID_APPAREIL)}
    assert appareil.name == NOM_APPAREIL
    # Le même appareil « Kanban » que les listes todo.kanban_*.
    liste = er.async_get(hass).async_get("todo.kanban_maison")
    assert liste is not None
    assert liste.device_id == entree.device_id


async def test_icone_mdi_et_nom_emoji(
    hass: HomeAssistant, manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """CA15, CL10 : picto ``mdi:`` repris ; nom d'un émoji seul : id."""
    modele = await _modele(manager, nom="🧺", picto="mdi:basket")
    await hass.async_block_till_done()
    entity_id = f"button.kanban_modele_{modele.id[:8]}"
    etat = hass.states.get(entity_id)
    assert etat is not None
    assert etat.attributes["icon"] == "mdi:basket"


async def test_deux_noms_identiques(
    hass: HomeAssistant, manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """CA15 : deux modèles du même nom : ``_2``."""
    await _modele(manager)
    await _modele(manager)
    await hass.async_block_till_done()
    assert hass.states.get(BOUTON) is not None
    assert hass.states.get(f"{BOUTON}_2") is not None


async def test_cycle_de_vie(
    hass: HomeAssistant,
    manager: KanbanManager,
    famille: dict[str, Any],
    entree_chargee: MockConfigEntry,
) -> None:
    """CA15 : renommage (entity_id gardé), archivage, désarchivage, suppression."""
    modele = await _modele(manager)
    await hass.async_block_till_done()
    modele = await manager.async_modifier_modele(modele.id, nom="Linge")
    await hass.async_block_till_done()
    etat = hass.states.get(BOUTON)
    assert etat is not None
    assert etat.attributes["friendly_name"].endswith("Linge")
    registre = er.async_get(hass)
    modele = await manager.async_archiver_modele(modele.id)
    await hass.async_block_till_done()
    assert hass.states.get(BOUTON) is None
    assert registre.async_get(BOUTON) is None
    modele = await manager.async_archiver_modele(modele.id, False)
    await hass.async_block_till_done()
    assert hass.states.get(BOUTON) is not None
    await manager.async_supprimer_modele(modele.id)
    await hass.async_block_till_done()
    assert hass.states.get(BOUTON) is None
    assert registre.async_get(BOUTON) is None
    # Un modèle supprimé hors ligne : son bouton est nettoyé au démarrage.
    autre = await _modele(manager)
    await hass.async_block_till_done()
    assert hass.states.get(BOUTON) is not None
    manager._modeles.pop(autre.id)
    await manager._async_sauver()
    await recharger(hass, entree_chargee)
    assert registre.async_get(BOUTON) is None


async def test_appui(
    hass: HomeAssistant, manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """CA16 : appui (système) : un ticket ; second appui : rien, sans erreur."""
    await _modele(manager)
    await hass.async_block_till_done()
    await _appuyer(hass)
    tickets = [t for t in manager.tickets() if t.modele_id]
    assert len(tickets) == 1
    assert tickets[0].cree_par_systeme is True
    await _appuyer(hass)
    assert len([t for t in manager.tickets() if t.modele_id]) == 1


async def test_appui_refuse_traduit(
    hass: HomeAssistant, manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """CA16 : un modèle invalide au déclenchement : erreur HA, rien de créé."""
    await _modele(manager)
    await hass.async_block_till_done()
    await manager.async_archiver_membre("enfant_1")
    with pytest.raises(HomeAssistantError, match="Aucun membre actif"):
        await _appuyer(hass)


async def test_entree_dechargee(
    hass: HomeAssistant,
    manager: KanbanManager,
    famille: dict[str, Any],
    entree_chargee: MockConfigEntry,
) -> None:
    """CA16 : entrée en déchargement : ``non_charge``."""
    await _modele(manager)
    await hass.async_block_till_done()
    entite = hass.data["entity_components"]["button"].get_entity(BOUTON)
    assert entite is not None
    etat = entree_chargee.state
    entree_chargee.mock_state(hass, ConfigEntryState.NOT_LOADED)
    try:
        with pytest.raises(HomeAssistantError, match="pas chargé"):
            await entite.async_press()
    finally:
        entree_chargee.mock_state(hass, etat)
