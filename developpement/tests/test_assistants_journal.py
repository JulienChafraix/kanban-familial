"""Lot P3-n : journal des gestes et origine des changements (CA33, CA34)."""

from __future__ import annotations

from datetime import timedelta
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import Event, HomeAssistant, callback
import pytest
from pytest_homeassistant.common import async_fire_time_changed

from custom_components.kanban_familial.const import EVENEMENT_DEPLACE

from .aide_assistants import allumer, ok, refus
from .common import HORLOGE_FIXE
from .conftest import Kanban, recharger

pytestmark = pytest.mark.usefixtures("langue_fr")


@pytest.fixture
async def assistants(hass: HomeAssistant, kanban: Kanban) -> Kanban:
    """Le tableau de test, assistants allumés."""
    await allumer(hass, kanban.manager)
    return kanban


async def test_ce_qui_est_journalise(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA34 : lecture, écriture confirmée et refus ; pas l'aperçu réussi."""
    k = assistants
    parent = k.utilisateurs["parent"]
    await ok(hass, parent, "famille")
    await ok(hass, parent, "creer", title="Acheter du pain")
    cree = await ok(hass, parent, "creer", title="Acheter du pain", confirm=True)
    await refus(hass, k.utilisateurs["enfant_lie"], "taches")
    journal = k.manager.journal_assistants()
    assert [(g.geste, g.resultat.value) for g in journal] == [
        ("taches", "refus"),
        ("creer", "ok"),
        ("famille", "ok"),
    ]
    ecriture = journal[1]
    assert ecriture.membre_id == "parent_b"
    assert ecriture.compte is None
    assert ecriture.tickets == (cree["tache"]["ticket"],)
    assert ecriture.titre == "Acheter du pain"
    assert ecriture.via.as_dict() == {
        "plateforme": "conversation",
        "agent": "conversation.test",
        "client": None,
    }
    assert journal[0].code == "assistant_compte_refuse"


async def test_apercu_refuse_journalise(
    hass: HomeAssistant, assistants: Kanban
) -> None:
    """CA34 : un aperçu refusé est journalisé comme un refus."""
    k = assistants
    await ok(
        hass, k.utilisateurs["parent"], "prendre", ticket=k.tickets["groupe_enfants"]
    )
    ligne = k.manager.journal_assistants()[0]
    assert (ligne.geste, ligne.resultat.value, ligne.code) == (
        "prendre",
        "refus",
        "unauthorized",
    )


async def test_admin_non_lie(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA34 : le nom du compte, seulement pour un compte sans membre."""
    await ok(hass, assistants.utilisateurs["admin"], "famille")
    ligne = assistants.manager.journal_assistants()[0]
    assert (ligne.membre_id, ligne.compte) == (None, "Admin")


async def test_cent_lignes(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA34 : au 101e geste, le plus ancien sort."""
    parent = assistants.utilisateurs["parent"]
    await ok(hass, parent, "mes_taches")
    for _ in range(100):
        await ok(hass, parent, "famille")
    journal = assistants.manager.journal_assistants()
    assert len(journal) == 100
    assert {g.geste for g in journal} == {"famille"}


@HORLOGE_FIXE
async def test_survit_au_redemarrage(
    hass: HomeAssistant,
    assistants: Kanban,
    hass_storage: dict[str, Any],
    freezer: FrozenDateTimeFactory,
) -> None:
    """CA34 : lectures en sauvegarde différée, écrites aussi au déchargement."""
    k = assistants
    await ok(hass, k.utilisateurs["parent"], "famille")
    stocke = hass_storage["kanban_familial"]["data"]["journal_assistants"]
    assert stocke == []
    freezer.tick(timedelta(seconds=11))
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    stocke = hass_storage["kanban_familial"]["data"]["journal_assistants"]
    assert [g["geste"] for g in stocke] == ["famille"]
    await ok(hass, k.utilisateurs["parent"], "taches")
    manager = await recharger(hass, k.entree)
    assert [g.geste for g in manager.journal_assistants()] == ["taches", "famille"]


async def test_ecriture_sauvee_tout_de_suite(
    hass: HomeAssistant, assistants: Kanban, hass_storage: dict[str, Any]
) -> None:
    """CA34 : un geste confirmé est écrit sans attendre."""
    k = assistants
    await ok(hass, k.utilisateurs["parent"], "creer", title="Pain", confirm=True)
    await hass.async_block_till_done()
    stocke = hass_storage["kanban_familial"]["data"]["journal_assistants"]
    assert [g["geste"] for g in stocke] == ["creer"]


async def test_via_assistant(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA33 : un geste porte ``via_assistant`` ; le panneau, ``null``."""
    k = assistants
    recus: list[Event[Any]] = []

    @callback
    def ecouter(evenement: Event[Any]) -> None:
        recus.append(evenement)

    hass.bus.async_listen(EVENEMENT_DEPLACE, ecouter)
    parent = k.utilisateurs["parent"]
    await ok(
        hass,
        parent,
        "deplacer",
        ticket=k.tickets["e1"],
        column="doing",
        version=k.version("e1"),
        confirm=True,
    )
    client = await k.client("parent")
    await client.ok("ticket/deplacer", **k.cible("e2"), statut="en_cours")
    await hass.async_block_till_done()
    assert [e.data["via_assistant"] for e in recus] == [
        {"plateforme": "conversation", "agent": "conversation.test", "client": None},
        None,
    ]
    assert recus[0].context.user_id == parent.id
