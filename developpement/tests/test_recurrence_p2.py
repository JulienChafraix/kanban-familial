"""Tâches récurrentes et briques de P2 (lot P3-a, 3.8) : CA18.

Événements du bus, notification « À votre tour », listes ``todo``, action
``move_ticket``, calendrier des échéances et capteurs.
"""

from __future__ import annotations

from typing import Any

from homeassistant.core import Event, HomeAssistant, callback
import pytest

from custom_components.kanban_familial.const import (
    EVENEMENT_CREE,
    EVENEMENT_DEPLACE,
    EVENEMENTS,
)

from .common import appeler_action, appeler_todo, cartes, creer_regle, entite_todo
from .conftest import TELEPHONE_A, TELEPHONE_B, Kanban, Telephones

QUOTIDIEN = "todo.kanban_quotidien"
CALENDRIER = "calendar.kanban_echeances"
E1 = {"au_nom_de": "enfant_1"}


@pytest.fixture
def bus(hass: HomeAssistant) -> list[Event[Any]]:
    """Les événements kanban_familial_ticket_*, dans l'ordre d'émission."""
    recus: list[Event[Any]] = []

    @callback
    def garder(event: Event[Any]) -> None:
        recus.append(event)

    for type_ in EVENEMENTS:
        hass.bus.async_listen(type_, garder)
    return recus


async def _attendre(hass: HomeAssistant) -> None:
    await hass.async_block_till_done(wait_background_tasks=True)


# ---------------------------------------------------------------------------
# Événements
# ---------------------------------------------------------------------------


async def test_created_porte_la_recurrence(
    hass: HomeAssistant, kanban_poubelles: Kanban, bus: list[Event[Any]]
) -> None:
    """CA18 : carte n° 1 (par un parent) puis carte générée (moved, puis created)."""
    parent = await kanban_poubelles.client("parent_admin")
    resultat = await parent.ok(
        "recurrence/creer",
        regle="FREQ=DAILY",
        base="dates_fixes",
        apparition="des_que_faite",
        qui={"mode": "tour_de_role", "membres": ["enfant_1"]},
        modele={"titre": "Arroser", "projet": "maison"},
    )
    await hass.async_block_till_done()
    (cree,) = bus
    assert cree.event_type == EVENEMENT_CREE
    regle_id = resultat["recurrence"]["id"]
    assert (
        cree.data["recurrence_id"],
        cree.data["occurrence"],
        cree.data["cree_par"],
        cree.data["cree_par_systeme"],
    ) == (regle_id, 1, "parent_a", False)

    bus.clear()
    tablette = await kanban_poubelles.client("tablette")
    await tablette.ok(
        "ticket/deplacer",
        ticket_id=resultat["ticket"]["id"],
        version=resultat["ticket"]["version"],
        statut="fait",
        **E1,
    )
    await hass.async_block_till_done()
    assert [e.event_type for e in bus] == [EVENEMENT_DEPLACE, EVENEMENT_CREE]
    genere = bus[1].data
    assert (
        genere["recurrence_id"],
        genere["occurrence"],
        genere["cree_par"],
        genere["cree_par_systeme"],
        genere["assignes"],
    ) == (regle_id, 2, None, True, ["enfant_1"])
    # L'acteur est celui du geste qui a déclenché la génération.
    assert genere["acteur"] == {
        "membre_id": "enfant_1",
        "profil": "enfant",
        "systeme": False,
        "ecran_partage": True,
    }


async def test_move_ticket_genere(
    hass: HomeAssistant, kanban_poubelles: Kanban, bus: list[Event[Any]]
) -> None:
    """CA18 : l'action move_ticket (automatisation) fait avancer la carte."""
    carte = kanban_poubelles.tickets["carte_1"]
    await appeler_action(hass, "move_ticket", ticket_id=carte, statut="fait")
    await hass.async_block_till_done()
    regle = kanban_poubelles.regles["poubelles"]
    assert len(cartes(kanban_poubelles.manager, regle)) == 2
    assert bus[-1].data["acteur"]["systeme"] is True
    assert bus[-1].data["occurrence"] == 2


# ---------------------------------------------------------------------------
# Notifications
# ---------------------------------------------------------------------------


async def test_a_votre_tour(
    hass: HomeAssistant, kanban_poubelles: Kanban, telephones: Telephones
) -> None:
    """CA18 : la carte générée pour un parent lui envoie « À votre tour »."""
    manager = kanban_poubelles.manager
    regle = await creer_regle(
        manager,
        qui={"mode": "tour_de_role", "membres": ["enfant_1", "parent_b"]},
        modele={"titre": "Arroser", "projet": "maison", "heure": "20:00"},
    )
    await _attendre(hass)
    telephones.vider()
    carte = cartes(manager, regle.id)[0]
    tablette = await kanban_poubelles.client("tablette")
    await tablette.ok(
        "ticket/deplacer",
        ticket_id=carte.id,
        version=carte.version,
        statut="fait",
        **E1,
    )
    await _attendre(hass)
    # P3-b : la carte (Maison) est un coup de main : +1 étoile.
    fini = ("Kanban · Tâche finie", "Enfant 1 a fini « Arroser » (+1 étoile).")
    tour = ("Kanban · À votre tour", "« Arroser » (Maison), pour le jeu. 3 déc.")
    assert [(d["title"], d["message"]) for d in telephones.recus(TELEPHONE_A)] == [fini]
    assert [(d["title"], d["message"]) for d in telephones.recus(TELEPHONE_B)] == [
        fini,
        tour,
    ]
    suivante = cartes(manager, regle.id)[1]
    assert telephones.recus(TELEPHONE_B)[1]["data"]["url"].endswith(suivante.id)


async def test_a_votre_tour_pas_a_l_auteur(
    hass: HomeAssistant, kanban_poubelles: Kanban, telephones: Telephones
) -> None:
    """CA18 : le parent qui finit sa propre carte n'est pas prévenu de la suivante."""
    manager = kanban_poubelles.manager
    regle = await creer_regle(
        manager,
        qui={"mode": "tour_de_role", "membres": ["parent_b"]},
        modele={"titre": "Arroser", "projet": "maison"},
    )
    await _attendre(hass)
    telephones.vider()
    carte = cartes(manager, regle.id)[0]
    parent = await kanban_poubelles.client("parent")
    await parent.ok(
        "ticket/deplacer", ticket_id=carte.id, version=carte.version, statut="fait"
    )
    await _attendre(hass)
    assert len(cartes(manager, regle.id)) == 2
    assert telephones.tous() == []


async def test_a_votre_tour_reglage_coupe(
    hass: HomeAssistant, kanban_poubelles: Kanban, telephones: Telephones
) -> None:
    """CA18 : le réglage « Un ticket confié à un parent » coupe « À votre tour »."""
    manager = kanban_poubelles.manager
    await manager.async_modifier_reglages(notifier_assignation=False)
    regle = await creer_regle(
        manager,
        qui={"mode": "tour_de_role", "membres": ["parent_b"]},
        modele={"titre": "Arroser", "projet": "maison"},
    )
    await _attendre(hass)
    carte = cartes(manager, regle.id)[0]
    await appeler_action(hass, "move_ticket", ticket_id=carte.id, statut="fait")
    await _attendre(hass)
    assert telephones.tous() == []


# ---------------------------------------------------------------------------
# Entités
# ---------------------------------------------------------------------------


async def test_todo_cocher_fait_apparaitre_la_suivante(
    hass: HomeAssistant, kanban_poubelles: Kanban
) -> None:
    """CA18 : la liste montre la carte ouverte ; la cocher fait apparaître la suivante."""
    carte = kanban_poubelles.tickets["carte_1"]
    items = {i.uid: i for i in entite_todo(hass, QUOTIDIEN).todo_items}
    assert items[carte].status == "needs_action"
    await appeler_todo(
        hass,
        "update_item",
        QUOTIDIEN,
        kanban_poubelles.utilisateurs["parent_admin"],
        item=carte,
        status="completed",
    )
    await hass.async_block_till_done()
    suivante = cartes(kanban_poubelles.manager, kanban_poubelles.regles["poubelles"])[1]
    items = {i.uid: i for i in entite_todo(hass, QUOTIDIEN).todo_items}
    assert items[carte].status == "completed"
    assert items[suivante.id].status == "needs_action"
    assert items[suivante.id].due is not None
    assert items[suivante.id].due.isoformat().startswith("2026-12-03T20:00")


async def test_calendrier_sans_dates_futures(
    hass: HomeAssistant, kanban_poubelles: Kanban
) -> None:
    """CA18 : l'échéance de la carte ouverte seulement, aucune date prévue."""

    async def evenements() -> list[dict[str, Any]]:
        reponse = await hass.services.async_call(
            "calendar",
            "get_events",
            {
                "start_date_time": "2026-11-29T00:00:00+01:00",
                "end_date_time": "2027-01-31T00:00:00+01:00",
            },
            target={"entity_id": CALENDRIER},
            blocking=True,
            return_response=True,
        )
        return reponse[CALENDRIER]["events"]

    assert [(e["summary"], e["start"]) for e in await evenements()] == [
        ("Sortir les poubelles", "2026-11-30T20:00:00+01:00")
    ]
    await kanban_poubelles.manager.async_modifier_ticket(
        kanban_poubelles.tickets["carte_1"], statut="fait"
    )
    await hass.async_block_till_done()
    assert [(e["summary"], e["start"]) for e in await evenements()] == [
        ("Sortir les poubelles", "2026-12-03T20:00:00+01:00")
    ]


async def test_capteurs_a_jour(hass: HomeAssistant, kanban_poubelles: Kanban) -> None:
    """CA18, R3 : la carte suivante compte dans « à faire » dès sa création."""
    avant = int(hass.states.get("sensor.kanban_enfant_2_a_faire").state)  # type: ignore[union-attr]
    await kanban_poubelles.manager.async_modifier_ticket(
        kanban_poubelles.tickets["carte_1"], statut="fait"
    )
    await hass.async_block_till_done()
    apres = int(hass.states.get("sensor.kanban_enfant_2_a_faire").state)  # type: ignore[union-attr]
    assert apres == avant + 1
