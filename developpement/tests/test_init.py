"""Tests du manifeste, du chargement et du déchargement (CA1, CA4, CA5)."""

from __future__ import annotations

import asyncio
import json
from pathlib import Path
from typing import Any
from unittest.mock import patch

from homeassistant.config_entries import ConfigEntryState, OperationNotAllowed
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
import pytest

from custom_components.kanban_familial import manager as manager_module
from custom_components.kanban_familial.const import DOMAIN, STORAGE_KEY
from custom_components.kanban_familial.manager import KanbanManager
from custom_components.kanban_familial.storage import KanbanStore

from .common import NB_ECOUTEURS_INTERNES, MockConfigEntry
from .conftest import recharger

MANIFESTE = (
    Path(__file__).parent.parent
    / "custom_components"
    / "kanban_familial"
    / "manifest.json"
)


def test_manifeste() -> None:
    """CA1 (P1-a), CA4 (P1-c) : clés obligatoires, valeurs attendues et ordre exigé par hassfest."""
    manifeste = json.loads(MANIFESTE.read_text(encoding="utf-8"))
    attendu = {
        "domain": "kanban_familial",
        "name": "Kanban familial",
        "after_dependencies": ["frontend", "panel_custom"],
        "config_flow": True,
        # P1-c : hass.http sert le bundle du panneau (fichiers statiques).
        "dependencies": ["http"],
        "integration_type": "service",
        "iot_class": "local_push",
        # P3-a : dateutil, présent dans HA mais non déclaré par lui.
        "requirements": ["python-dateutil>=2.8.2"],
        "single_config_entry": True,
        # P3-c : carte Lovelace (chargeur ajouté aux modules du frontend).
        "version": "1.10.0",
    }
    for cle, valeur in attendu.items():
        assert manifeste[cle] == valeur, cle
    assert manifeste["codeowners"]
    assert manifeste["documentation"].startswith("https://")
    assert manifeste["issue_tracker"].startswith("https://")
    cles = list(manifeste)
    assert cles == ["domain", "name", *sorted(cles[2:])]


async def test_setup_charge_le_manager(
    hass: HomeAssistant, entree_chargee: MockConfigEntry
) -> None:
    """CA4 : l'entrée est chargée et porte un KanbanManager."""
    assert entree_chargee.state is ConfigEntryState.LOADED
    assert isinstance(entree_chargee.runtime_data, KanbanManager)
    assert hass.config_entries.async_entries(DOMAIN) == [entree_chargee]


async def test_ecouteur_des_options(
    hass: HomeAssistant, entree_chargee: MockConfigEntry
) -> None:
    """CA15 (P1-d) : écouteur de mise à jour posé au chargement, retiré au déchargement."""
    assert len(entree_chargee.update_listeners) == 1
    assert await hass.config_entries.async_unload(entree_chargee.entry_id)
    await hass.async_block_till_done()
    assert entree_chargee.update_listeners == []


async def test_unload_puis_reload_conserve_les_donnees(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    entree_chargee: MockConfigEntry,
) -> None:
    """CA5 : le déchargement garde les données, le rechargement les retrouve."""
    manager: KanbanManager = entree_chargee.runtime_data
    parent = await manager.async_creer_membre("Parent A", "parent", "#112233")
    ticket = await manager.async_creer_ticket(
        "Sortir les poubelles", "maison", assignes=[parent.id]
    )

    assert await hass.config_entries.async_unload(entree_chargee.entry_id)
    await hass.async_block_till_done()
    assert entree_chargee.state is ConfigEntryState.NOT_LOADED
    assert ticket.id in hass_storage[STORAGE_KEY]["data"]["tickets"]
    assert parent.id in hass_storage[STORAGE_KEY]["data"]["membres"]

    assert await hass.config_entries.async_setup(entree_chargee.entry_id)
    await hass.async_block_till_done()
    nouveau: KanbanManager = entree_chargee.runtime_data
    assert nouveau is not manager
    assert nouveau.membre(parent.id).as_dict() == parent.as_dict()
    assert nouveau.ticket(ticket.id).as_dict() == ticket.as_dict()


async def test_suppression_de_l_entree_garde_les_donnees(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    entree_chargee: MockConfigEntry,
) -> None:
    """H5 : supprimer l'intégration ne supprime pas le tableau de la famille."""
    manager: KanbanManager = entree_chargee.runtime_data
    await manager.async_creer_membre("Enfant 1", "enfant", "#112233")
    assert await hass.config_entries.async_remove(entree_chargee.entry_id)
    await hass.async_block_till_done()
    assert "enfant_1" in hass_storage[STORAGE_KEY]["data"]["membres"]


async def test_recharger_deux_fois(
    hass: HomeAssistant, entree_chargee: MockConfigEntry
) -> None:
    """Le cycle déchargement/rechargement est répétable."""
    manager = await recharger(hass, entree_chargee)
    manager = await recharger(hass, entree_chargee)
    assert [g.id for g in manager.groupes()] == ["parents", "enfants", "tout_le_monde"]


async def test_dechargement_attend_la_sauvegarde_en_cours(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    entree_chargee: MockConfigEntry,
) -> None:
    """Une sauvegarde ralentie pendant un rechargement ne perd pas le changement."""
    manager: KanbanManager = entree_chargee.runtime_data
    liberer = asyncio.Event()
    originale = KanbanStore.async_save

    async def lente(self: KanbanStore, data: dict[str, Any]) -> None:
        await liberer.wait()
        await originale(self, data)

    with patch.object(KanbanStore, "async_save", lente):
        creation = hass.async_create_task(
            manager.async_creer_membre("Enfant 1", "enfant", "#112233")
        )
        dechargement = hass.async_create_task(
            hass.config_entries.async_unload(entree_chargee.entry_id)
        )
        # Sans attente des sauvegardes, le déchargement finirait ici, avant
        # l'écriture du membre.
        for _ in range(100):
            if dechargement.done():
                break
            await asyncio.sleep(0)
        liberer.set()
        assert await dechargement
        assert "enfant_1" in hass_storage[STORAGE_KEY]["data"]["membres"]
        await creation

    assert await hass.config_entries.async_setup(entree_chargee.entry_id)
    await hass.async_block_till_done()
    assert entree_chargee.runtime_data.membre("enfant_1").prenom == "Enfant 1"


async def test_ecriture_va_au_bout_si_la_commande_est_annulee(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    entree_chargee: MockConfigEntry,
) -> None:
    """L'écriture d'une commande annulée en cours de sauvegarde va à son terme.

    Le changement est déjà en mémoire et publié : sans ``shield``, l'annulation
    de la commande annulerait aussi l'écriture, et le disque divergerait.
    """
    manager: KanbanManager = entree_chargee.runtime_data
    commencee = asyncio.Event()
    liberer = asyncio.Event()
    originale = KanbanStore.async_save

    async def lente(self: KanbanStore, data: dict[str, Any]) -> None:
        commencee.set()
        await liberer.wait()
        await originale(self, data)

    with patch.object(KanbanStore, "async_save", lente):
        creation = hass.async_create_task(
            manager.async_creer_membre("Enfant 1", "enfant", "#112233")
        )
        await commencee.wait()
        creation.cancel()
        with pytest.raises(asyncio.CancelledError):
            await creation
        assert manager.membre("enfant_1").prenom == "Enfant 1"
        assert "enfant_1" not in hass_storage[STORAGE_KEY]["data"]["membres"]
        liberer.set()
        assert await manager.async_attendre_sauvegardes() == 0

    assert "enfant_1" in hass_storage[STORAGE_KEY]["data"]["membres"]


async def test_dechargement_ne_bloque_pas_indefiniment(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    entree_chargee: MockConfigEntry,
    caplog: pytest.LogCaptureFixture,
) -> None:
    """Une sauvegarde qui dépasse le délai fait échouer le déchargement.

    Le déchargement ne dure que le délai prévu, puis échoue (failed_unload)
    au lieu de laisser un rechargement relire un état antérieur à l'écriture
    tardive. Les écouteurs sont tout de même prévenus et retirés, HA refuse
    de recharger l'entrée, et l'écriture en cours va à son terme.
    """
    manager: KanbanManager = entree_chargee.runtime_data
    liberer = asyncio.Event()
    originale = KanbanStore.async_save
    fins: list[bool] = []
    manager.ecouter(lambda _publication: None, lambda: fins.append(True))

    async def bloquee(self: KanbanStore, data: dict[str, Any]) -> None:
        await liberer.wait()
        await originale(self, data)

    with (
        patch.object(KanbanStore, "async_save", bloquee),
        patch.object(manager_module, "DELAI_SAUVEGARDES", 0.05),
    ):
        creation = hass.async_create_task(
            manager.async_creer_membre("Enfant 1", "enfant", "#112233")
        )
        await asyncio.sleep(0)
        assert not await hass.config_entries.async_unload(entree_chargee.entry_id)
        assert entree_chargee.state is ConfigEntryState.FAILED_UNLOAD
        assert "redémarrage de Home Assistant" in caplog.text
        assert fins == [True]
        assert manager.nb_ecouteurs == 0
        assert not hass.config_entries.async_loaded_entries(DOMAIN)
        with pytest.raises(OperationNotAllowed):
            await hass.config_entries.async_reload(entree_chargee.entry_id)
        assert not creation.done()
        liberer.set()
        await creation

    assert "enfant_1" in hass_storage[STORAGE_KEY]["data"]["membres"]


# ---------------------------------------------------------------------------
# P2-a : plateformes des entités (CA17)
# ---------------------------------------------------------------------------


async def test_plateformes_chargees(
    hass: HomeAssistant, entree_chargee: MockConfigEntry
) -> None:
    """CA17 : todo, sensor et calendar sont chargés pour l'entrée."""
    entites = er.async_entries_for_config_entry(
        er.async_get(hass), entree_chargee.entry_id
    )
    # Aucun membre ; P3-g : le capteur global « à vérifier » est toujours là.
    assert {e.domain for e in entites} == {"todo", "calendar", "sensor"}
    assert hass.states.get("sensor.kanban_a_verifier") is not None
    assert {"todo", "sensor", "calendar"} <= hass.config.components
    assert hass.states.get("calendar.kanban_echeances") is not None
    assert hass.states.get("todo.kanban_maison") is not None


async def test_plateformes_dechargees_d_abord(
    hass: HomeAssistant, entree_chargee: MockConfigEntry
) -> None:
    """CA17 : les plateformes sont déchargées avant la fermeture du gestionnaire."""
    manager: KanbanManager = entree_chargee.runtime_data
    ordre: list[str] = []
    originale = hass.config_entries.async_unload_platforms

    async def decharger(entree: Any, plateformes: Any) -> bool:
        ordre.append(f"plateformes:{manager.nb_ecouteurs}")
        return await originale(entree, plateformes)

    with patch.object(hass.config_entries, "async_unload_platforms", decharger):
        assert await hass.config_entries.async_unload(entree_chargee.entry_id)
    # Le relais écoutait encore au moment du déchargement des plateformes ;
    # la diffusion (P2-b) est arrêtée en tête du déchargement.
    assert ordre == ["plateformes:1"]
    assert manager.nb_ecouteurs == 0


async def test_echec_du_dechargement_des_plateformes(
    hass: HomeAssistant, entree_chargee: MockConfigEntry
) -> None:
    """CA17 : si les plateformes refusent, False sans fermer le gestionnaire."""
    manager: KanbanManager = entree_chargee.runtime_data
    fins: list[bool] = []
    manager.ecouter(lambda _p: None, lambda: fins.append(True))

    async def refuser(_entree: Any, _plateformes: Any) -> bool:
        return False

    with patch.object(hass.config_entries, "async_unload_platforms", refuser):
        assert not await hass.config_entries.async_unload(entree_chargee.entry_id)
    assert fins == []
    assert manager.nb_ecouteurs == 2
    assert entree_chargee.state is ConfigEntryState.FAILED_UNLOAD
    # Le relais n'est pas arrêté : il faudra redémarrer HA (comme P1-b).
    relais = hass.data[f"{DOMAIN}_relais"]
    relais.arreter()


async def test_dechargement_arrete_diffusion_et_travail(
    hass: HomeAssistant, entree_chargee: MockConfigEntry
) -> None:
    """CA1, CA13 (P2-b) : actions gardées ; diffusion et travail arrêtés.

    Les actions restent enregistrées (async_setup), la diffusion et le travail
    quotidien sont retirés en tête du déchargement, et plus aucun écouteur ne
    reste sur le gestionnaire.
    """
    manager: KanbanManager = entree_chargee.runtime_data
    # Entités, diffusion et (P3-i) travail planifié, qui réarme sa minuterie.
    assert manager.nb_ecouteurs == NB_ECOUTEURS_INTERNES
    diffusion = hass.data[f"{DOMAIN}_diffusion"]
    travail = hass.data[f"{DOMAIN}_travail"]
    assert diffusion.actif and travail.actif
    assert await hass.config_entries.async_unload(entree_chargee.entry_id)
    await hass.async_block_till_done()
    assert f"{DOMAIN}_diffusion" not in hass.data
    assert f"{DOMAIN}_travail" not in hass.data
    assert not diffusion.actif and not travail.actif
    assert manager.nb_ecouteurs == 0
    assert hass.services.has_service(DOMAIN, "create_ticket")


def test_dateutil_disponible() -> None:
    """CA2 (P3-a) : python-dateutil, déclaré au manifeste, est importable."""
    from dateutil import relativedelta, rrule

    assert rrule.rrule is not None
    assert relativedelta.relativedelta is not None
