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
from custom_components.kanban_familial.travail import CLE_TRAVAIL

from .common import (
    JOUR_MEME,
    appeler_action,
    appeler_todo,
    cartes,
    creer_regle,
    entite_todo,
)
from .conftest import TELEPHONE_A, TELEPHONE_B, Kanban, Telephones, recharger

# Lot P3-f : textes français (système HA en français, réglage « auto »).
pytestmark = pytest.mark.usefixtures("langue_fr")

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


# ---------------------------------------------------------------------------
# Lot P3-d : la carte « le jour même » (CA4, CA7)
# ---------------------------------------------------------------------------

MINUIT_JEUDI = "2026-12-02T23:00:00+00:00"
HUIT_HEURES_JEUDI = "2026-12-03T07:00:00+00:00"
TOUR = ("Kanban · À votre tour", "« Arroser » (Maison), pour le jeu. 3 déc.")


async def _jour_meme(manager: Any, **surcharge: Any) -> Any:
    """« Arroser » lundi et jeudi, à tour de rôle Enfant 1 puis Parent B."""
    return await creer_regle(
        manager,
        **{
            **JOUR_MEME,
            "qui": {"mode": "tour_de_role", "membres": ["enfant_1", "parent_b"]},
            "modele": {"titre": "Arroser", "projet": "maison", "heure": "20:00"},
            **surcharge,
        },
    )


async def _finir_par_la_tablette(kanban: Kanban, carte: Any) -> None:
    tablette = await kanban.client("tablette")
    await tablette.ok(
        "ticket/deplacer",
        ticket_id=carte.id,
        version=carte.version,
        statut="fait",
        **E1,
    )


async def _passer(
    hass: HomeAssistant, freezer: Any, instant: str, **options: Any
) -> None:
    """Un passage du travail planifié à l'instant donné (minuteries non utilisées)."""
    freezer.move_to(instant)
    await hass.data[CLE_TRAVAIL].async_passer(**options)
    await _attendre(hass)


def _titres(telephones: Telephones, service: str) -> list[tuple[str, str]]:
    return [(d["title"], d["message"]) for d in telephones.recus(service)]


async def _attendre_jeudi(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones, **surcharge: Any
) -> Any:
    """Règle créée, carte n° 1 finie lundi par la tablette : attendue jeudi."""
    manager = kanban.manager
    regle = await _jour_meme(manager, **surcharge)
    await _attendre(hass)
    premiere = cartes(manager, regle.id)[0]
    if premiere.assignes:
        await _finir_par_la_tablette(kanban, premiere)
    else:
        # Carte de groupe (« le premier ») : finie par un parent.
        await manager.async_modifier_ticket(premiere.id, statut="fait")
    await _attendre(hass)
    telephones.vider()
    assert manager.recurrence(regle.id).attendue_le is not None
    return regle


async def test_jour_meme_fait_sans_created_ni_tour(
    hass: HomeAssistant,
    kanban_poubelles: Kanban,
    telephones: Telephones,
    bus: list[Event[Any]],
) -> None:
    """CA4 : au Fait, ni _created ni « À votre tour » ; la carte n'existe nulle part."""
    manager = kanban_poubelles.manager
    regle = await _jour_meme(manager)
    await _attendre(hass)
    telephones.vider()
    bus.clear()
    a_faire = hass.states.get("sensor.kanban_parent_b_a_faire").state  # type: ignore[union-attr]
    uids = {i.uid for i in entite_todo(hass, "todo.kanban_maison").todo_items}
    await _finir_par_la_tablette(kanban_poubelles, cartes(manager, regle.id)[0])
    await _attendre(hass)
    assert [e.event_type for e in bus] == [EVENEMENT_DEPLACE]
    assert _titres(telephones, TELEPHONE_B) == [
        ("Kanban · Tâche finie", "Enfant 1 a fini « Arroser » (+1 étoile).")
    ]
    # Rien au tableau, dans la liste, les capteurs ni le calendrier.
    assert len(cartes(manager, regle.id)) == 1
    assert {i.uid for i in entite_todo(hass, "todo.kanban_maison").todo_items} == uids
    assert hass.states.get("sensor.kanban_parent_b_a_faire").state == a_faire  # type: ignore[union-attr]
    reponse = await hass.services.async_call(
        "calendar",
        "get_events",
        {
            "start_date_time": "2026-12-01T00:00:00+01:00",
            "end_date_time": "2026-12-31T00:00:00+01:00",
        },
        target={"entity_id": CALENDRIER},
        blocking=True,
        return_response=True,
    )
    assert "Arroser" not in [e["summary"] for e in reponse[CALENDRIER]["events"]]


async def test_minuit_created_puis_tour_a_huit_heures(
    hass: HomeAssistant,
    kanban_poubelles: Kanban,
    telephones: Telephones,
    bus: list[Event[Any]],
    freezer: Any,
) -> None:
    """CA5, CA7 : _created à minuit (système) ; « À votre tour » à 08:00, une fois ;
    le changement du seul drapeau n'émet aucun événement."""
    regle = await _attendre_jeudi(hass, kanban_poubelles, telephones)
    bus.clear()
    await _passer(hass, freezer, MINUIT_JEUDI, relancer=False, naissances_seules=True)
    (cree,) = bus
    assert cree.event_type == EVENEMENT_CREE
    assert (
        cree.data["recurrence_id"],
        cree.data["occurrence"],
        cree.data["cree_par_systeme"],
        cree.data["acteur"]["systeme"],
        cree.data["assignes"],
    ) == (regle.id, 2, True, True, ["parent_b"])
    assert telephones.tous() == []
    await _passer(hass, freezer, "2026-12-03T06:59:00+00:00", relancer=False)
    assert telephones.tous() == []
    bus.clear()
    await _passer(hass, freezer, HUIT_HEURES_JEUDI, relancer=True)
    assert _titres(telephones, TELEPHONE_B) == [TOUR]
    assert telephones.recus(TELEPHONE_A) == []
    assert bus == []
    # Redémarrage à 10:00 après l'annonce : rien de plus.
    await _passer(hass, freezer, "2026-12-03T09:00:00+00:00", relancer=True)
    assert _titres(telephones, TELEPHONE_B) == [TOUR]


async def test_tache_a_prendre_differee(
    hass: HomeAssistant,
    kanban_poubelles: Kanban,
    telephones: Telephones,
    freezer: Any,
) -> None:
    """CA7 : une carte de groupe née la nuit : « Tâche à prendre » à 08:00."""
    await _attendre_jeudi(
        hass,
        kanban_poubelles,
        telephones,
        qui={"mode": "premier", "membres": []},
        modele={
            "titre": "Arroser",
            "projet": "maison",
            "heure": "20:00",
            "groupe": "tout_le_monde",
        },
    )
    await _passer(hass, freezer, MINUIT_JEUDI, relancer=False, naissances_seules=True)
    assert telephones.tous() == []
    await _passer(hass, freezer, HUIT_HEURES_JEUDI, relancer=True)
    attendu = [
        (
            "Kanban · Tâche à prendre",
            "« Arroser » (Maison) attend quelqu'un du groupe Tout le monde.",
        )
    ]
    assert _titres(telephones, TELEPHONE_A) == attendu
    assert _titres(telephones, TELEPHONE_B) == attendu


async def test_demarrage_avant_et_apres_huit_heures(
    hass: HomeAssistant,
    kanban_poubelles: Kanban,
    telephones: Telephones,
    freezer: Any,
) -> None:
    """CA7 : née au démarrage à 07:00, annoncée à 08:00 (pas au démarrage)."""
    regle = await _attendre_jeudi(hass, kanban_poubelles, telephones)
    freezer.move_to("2026-12-03T06:00:00+00:00")
    manager = await recharger(hass, kanban_poubelles.entree)
    await _attendre(hass)
    assert cartes(manager, regle.id)[1].annonce_differee is True
    assert telephones.tous() == []
    await _passer(hass, freezer, HUIT_HEURES_JEUDI, relancer=True)
    assert _titres(telephones, TELEPHONE_B) == [TOUR]


async def test_demarrage_apres_huit_heures_notifie_tout_de_suite(
    hass: HomeAssistant,
    kanban_poubelles: Kanban,
    telephones: Telephones,
    freezer: Any,
) -> None:
    """CA7 : née au démarrage à 10:00 : « À votre tour » tout de suite."""
    regle = await _attendre_jeudi(hass, kanban_poubelles, telephones)
    freezer.move_to("2026-12-03T09:00:00+00:00")
    manager = await recharger(hass, kanban_poubelles.entree)
    await _attendre(hass)
    assert cartes(manager, regle.id)[1].annonce_differee is False
    assert _titres(telephones, TELEPHONE_B) == [TOUR]


async def test_arret_a_huit_heures_annonce_au_demarrage(
    hass: HomeAssistant,
    kanban_poubelles: Kanban,
    telephones: Telephones,
    freezer: Any,
) -> None:
    """CA7 : née à minuit, HA arrêté à 08:00 et redémarré à 10:00 : annoncée."""
    await _attendre_jeudi(hass, kanban_poubelles, telephones)
    await _passer(hass, freezer, MINUIT_JEUDI, relancer=False, naissances_seules=True)
    freezer.move_to("2026-12-03T09:00:00+00:00")
    await recharger(hass, kanban_poubelles.entree)
    await _attendre(hass)
    assert _titres(telephones, TELEPHONE_B) == [TOUR]


async def test_carte_faite_avant_huit_heures(
    hass: HomeAssistant,
    kanban_poubelles: Kanban,
    telephones: Telephones,
    freezer: Any,
) -> None:
    """CA7 : carte faite à 07:30 : aucune annonce ; le drapeau est effacé."""
    regle = await _attendre_jeudi(hass, kanban_poubelles, telephones)
    await _passer(hass, freezer, MINUIT_JEUDI, relancer=False, naissances_seules=True)
    manager = kanban_poubelles.manager
    carte = cartes(manager, regle.id)[1]
    freezer.move_to("2026-12-03T06:30:00+00:00")
    await manager.async_modifier_ticket(carte.id, statut="fait")
    await _attendre(hass)
    telephones.vider()
    await _passer(hass, freezer, HUIT_HEURES_JEUDI, relancer=True)
    assert telephones.tous() == []
    assert manager.ticket(carte.id).annonce_differee is False


async def test_parent_qui_l_a_prise(
    hass: HomeAssistant,
    kanban_poubelles: Kanban,
    telephones: Telephones,
    freezer: Any,
) -> None:
    """CA7 : la carte de groupe prise par un parent avant 08:00 : pas d'annonce."""
    regle = await _attendre_jeudi(
        hass,
        kanban_poubelles,
        telephones,
        qui={"mode": "premier", "membres": []},
        modele={
            "titre": "Arroser",
            "projet": "maison",
            "heure": "20:00",
            "groupe": "parents",
        },
    )
    await _passer(hass, freezer, MINUIT_JEUDI, relancer=False, naissances_seules=True)
    manager = kanban_poubelles.manager
    carte = cartes(manager, regle.id)[1]
    await manager.async_prendre_ticket(carte.id, "parent_b")
    await _attendre(hass)
    telephones.vider()
    await _passer(hass, freezer, HUIT_HEURES_JEUDI, relancer=True)
    assert telephones.tous() == []


async def test_annonce_coupee_par_le_reglage(
    hass: HomeAssistant,
    kanban_poubelles: Kanban,
    telephones: Telephones,
    freezer: Any,
) -> None:
    """CA7 : notifier_assignation coupé : rien à 08:00, le drapeau s'efface."""
    regle = await _attendre_jeudi(hass, kanban_poubelles, telephones)
    manager = kanban_poubelles.manager
    await manager.async_modifier_reglages(notifier_assignation=False)
    await _passer(hass, freezer, MINUIT_JEUDI, relancer=False, naissances_seules=True)
    await _passer(hass, freezer, HUIT_HEURES_JEUDI, relancer=True)
    assert telephones.tous() == []
    assert cartes(manager, regle.id)[1].annonce_differee is False


async def test_todo_et_move_ticket_le_jour_meme(
    hass: HomeAssistant, kanban_poubelles: Kanban
) -> None:
    """CA4 : cocher la case todo ou move_ticket : une date attendue, pas de carte."""
    manager = kanban_poubelles.manager
    regle = await _jour_meme(manager)
    carte = cartes(manager, regle.id)[0]
    await appeler_todo(
        hass,
        "update_item",
        "todo.kanban_maison",
        kanban_poubelles.utilisateurs["parent_admin"],
        item=carte.id,
        status="completed",
    )
    await hass.async_block_till_done()
    assert len(cartes(manager, regle.id)) == 1
    assert manager.recurrence(regle.id).attendue_le is not None

    autre = await _jour_meme(manager)
    await appeler_action(
        hass, "move_ticket", ticket_id=cartes(manager, autre.id)[0].id, statut="fait"
    )
    await hass.async_block_till_done()
    assert len(cartes(manager, autre.id)) == 1
    assert manager.recurrence(autre.id).attendue_le is not None
