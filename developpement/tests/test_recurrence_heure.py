"""Heure d'apparition des tâches récurrentes (lot P3-i), horloge figée.

CA4 à CA6, CA8 à CA12 et CA14. La règle de référence : « Fermer les
volets », tous les jours, « le jour même », apparition 17:30, échéance
18:00, à tour de rôle Parent A puis Enfant 1. À Paris en décembre, 17:30 vaut
16:30 UTC. L'entrée est chargée **après** avoir figé l'horloge, pour que les
minuteries partent de l'instant du test (comme ``test_recurrence_minuit``).
"""

from __future__ import annotations

import dataclasses
from datetime import UTC, date, datetime, time
import logging
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.const import EVENT_CORE_CONFIG_UPDATE
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.util import dt as dt_util
import pytest
from pytest_homeassistant.common import async_fire_time_changed

from custom_components.kanban_familial.const import (
    DOMAIN,
    EVENEMENT_CREE,
    Apparition,
    Statut,
)
from custom_components.kanban_familial.exceptions import ConflitEtat
from custom_components.kanban_familial.manager import KanbanManager
from custom_components.kanban_familial.models import RegleRecurrence
from custom_components.kanban_familial.travail import CLE_TRAVAIL, TravailQuotidien

from .common import MEMBRES_NEUTRES, MockConfigEntry, cartes, creer_regle, entite_todo

LUNDI = date(2026, 11, 30)
MARDI = date(2026, 12, 1)
VOLETS: dict[str, Any] = {
    "regle": "FREQ=DAILY",
    "debut": "2026-11-30",
    "apparition": "le_jour_meme",
    "heure_apparition": "17:30",
    "qui": {"mode": "tour_de_role", "membres": ["parent_a", "enfant_1"]},
    "modele": {"titre": "Fermer les volets", "projet": "maison", "heure": "18:00"},
}


def _utc(texte: str) -> datetime:
    valeur = dt_util.parse_datetime(texte)
    assert valeur is not None
    return valeur


async def _aller(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, texte: str
) -> None:
    """Avance l'horloge et déclenche les minuteries échues."""
    instant = _utc(texte)
    freezer.move_to(instant)
    async_fire_time_changed(hass, instant)
    await hass.async_block_till_done(wait_background_tasks=True)


async def _charger(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, fuseau: str, instant: str
) -> MockConfigEntry:
    """Entrée chargée à l'instant donné, dans le fuseau donné, avec la famille."""
    await hass.config.async_set_time_zone(fuseau)
    freezer.move_to(_utc(instant))
    entree = MockConfigEntry(domain=DOMAIN, data={})
    entree.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    manager: KanbanManager = entree.runtime_data
    for membre in MEMBRES_NEUTRES:
        await manager.async_creer_membre(**membre)
    return entree


async def _volets(manager: KanbanManager, **surcharge: Any) -> Any:
    return await creer_regle(manager, **{**VOLETS, **surcharge})


def _travail(hass: HomeAssistant) -> TravailQuotidien:
    return hass.data[CLE_TRAVAIL]


@pytest.fixture
async def lundi(
    hass: HomeAssistant, hass_storage: dict[str, Any], freezer: FrozenDateTimeFactory
) -> MockConfigEntry:
    """Entrée chargée à Paris le lundi 30/11/2026 à 10 h."""
    return await _charger(hass, freezer, "Europe/Paris", "2026-11-30T09:00:00+00:00")


@pytest.fixture
def crees(hass: HomeAssistant) -> list[tuple[datetime, dict[str, Any]]]:
    """Les événements ``_created``, avec l'instant de leur émission."""
    recus: list[tuple[datetime, dict[str, Any]]] = []

    @callback
    def garder(event: Event[Any]) -> None:
        recus.append((dt_util.utcnow(), dict(event.data)))

    hass.bus.async_listen(EVENEMENT_CREE, garder)
    return recus


def _visible(hass: HomeAssistant) -> tuple[list[str], str | None]:
    """Titres de la liste Maison et « à faire » de Parent A et Enfant 1."""
    titres = [i.summary for i in entite_todo(hass, "todo.kanban_maison").todo_items]
    etats = [
        hass.states.get(f"sensor.kanban_{m}_a_faire") for m in ("parent_a", "enfant_1")
    ]
    return titres, "/".join("?" if e is None else e.state for e in etats)


# ---------------------------------------------------------------------------
# CA4, CA8, CA14 : création avant l'heure, puis naissance à l'heure
# ---------------------------------------------------------------------------


async def test_creation_avant_l_heure_puis_naissance(
    hass: HomeAssistant,
    lundi: MockConfigEntry,
    freezer: FrozenDateTimeFactory,
    crees: list[tuple[datetime, dict[str, Any]]],
) -> None:
    """CA4, CA8 : créée à 10 h, la carte n° 1 attend 17:30 ; à 17:29 elle
    n'existe nulle part ; à 17:30 elle naît (système), datée du jour."""
    manager: KanbanManager = lundi.runtime_data
    await hass.async_block_till_done()
    visible_avant = _visible(hass)
    regle = await _volets(manager)
    assert (regle.attendue_le, regle.derniere_occurrence) == (LUNDI, 0)
    assert regle.heure_apparition == time(17, 30)
    assert _travail(hass).apparition_visee == _utc("2026-11-30T16:30:00+00:00")
    await _aller(hass, freezer, "2026-11-30T16:29:00+00:00")
    assert cartes(manager, regle.id) == []
    assert _visible(hass) == visible_avant
    assert crees == []
    await _aller(hass, freezer, "2026-11-30T16:30:00+00:00")
    (carte,) = cartes(manager, regle.id)
    assert (
        carte.titre,
        carte.statut,
        carte.occurrence,
        carte.assignes,
        carte.echeance.date,
        carte.echeance.heure,
        carte.cree_par_systeme,
        carte.annonce_differee,
    ) == (
        "Fermer les volets",
        Statut.A_FAIRE,
        1,
        ("parent_a",),
        LUNDI,
        time(18, 0),
        True,
        False,
    )
    assert manager.recurrence(regle.id).attendue_le is None
    ((instant, donnees),) = crees
    assert instant == _utc("2026-11-30T16:30:00+00:00")
    assert (donnees["recurrence_id"], donnees["cree_par_systeme"]) == (regle.id, True)
    assert "Fermer les volets" in _visible(hass)[0]
    # La carte est née : plus rien à viser.
    assert _travail(hass).apparition_visee is None


async def test_naissance_le_lendemain_et_filets(
    hass: HomeAssistant, lundi: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> None:
    """CA4, CA5 : faite lundi soir, la carte de mardi ne naît ni à minuit, ni à
    08:00, ni à 17:29, mais à 17:30, pour le suivant de la rotation."""
    manager: KanbanManager = lundi.runtime_data
    regle = await _volets(manager, heure_apparition="09:00")
    (premiere,) = cartes(manager, regle.id)
    await manager.async_modifier_recurrence(regle.id, heure_apparition="17:30")
    await _aller(hass, freezer, "2026-11-30T18:00:00+00:00")
    await manager.async_modifier_ticket(premiere.id, statut="fait")
    assert manager.recurrence(regle.id).attendue_le == MARDI
    for instant in (
        "2026-11-30T23:00:00+00:00",  # minuit
        "2026-12-01T07:00:00+00:00",  # 08:00
        "2026-12-01T16:29:00+00:00",
    ):
        await _aller(hass, freezer, instant)
        assert len(cartes(manager, regle.id)) == 1, instant
    await _aller(hass, freezer, "2026-12-01T16:30:00+00:00")
    carte = cartes(manager, regle.id)[1]
    assert (carte.occurrence, carte.assignes, carte.echeance.date) == (
        2,
        ("enfant_1",),
        MARDI,
    )
    assert (carte.cree_par_systeme, carte.annonce_differee) == (True, False)


async def test_sans_heure_comme_p3d(
    hass: HomeAssistant, lundi: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> None:
    """CA5, CA14 : sans heure, aucune minuterie d'apparition ; la carte naît à
    minuit, avec l'annonce différée."""
    manager: KanbanManager = lundi.runtime_data
    regle = await _volets(manager, heure_apparition=None)
    (premiere,) = cartes(manager, regle.id)
    assert _travail(hass).apparition_visee is None
    await manager.async_modifier_ticket(premiere.id, statut="fait")
    assert manager.recurrence(regle.id).attendue_le == MARDI
    assert _travail(hass).apparition_visee is None
    await _aller(hass, freezer, "2026-11-30T23:00:00+00:00")
    carte = cartes(manager, regle.id)[1]
    assert (carte.echeance.date, carte.annonce_differee) == (MARDI, True)


# ---------------------------------------------------------------------------
# CA6 : passage en Fait, saut, reprise
# ---------------------------------------------------------------------------


async def _carte_de_lundi(
    hass: HomeAssistant, manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> Any:
    """La règle et sa carte n° 1 de lundi, née à 17:30 et restée ouverte."""
    regle = await _volets(manager)
    await _aller(hass, freezer, "2026-11-30T16:30:00+00:00")
    (carte,) = cartes(manager, regle.id)
    return regle, carte


async def test_fait_le_jour_meme_avant_l_heure(
    hass: HomeAssistant, lundi: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> None:
    """CA6 : la carte de lundi faite mardi à 10 h : celle de mardi attend 17:30."""
    manager: KanbanManager = lundi.runtime_data
    regle, carte = await _carte_de_lundi(hass, manager, freezer)
    await _aller(hass, freezer, "2026-12-01T09:00:00+00:00")
    await manager.async_modifier_ticket(carte.id, statut="fait")
    assert manager.recurrence(regle.id).attendue_le == MARDI
    assert len(cartes(manager, regle.id)) == 1
    await _aller(hass, freezer, "2026-12-01T16:29:00+00:00")
    assert len(cartes(manager, regle.id)) == 1
    await _aller(hass, freezer, "2026-12-01T16:30:00+00:00")
    assert cartes(manager, regle.id)[1].echeance.date == MARDI


async def test_fait_le_jour_meme_apres_l_heure(
    hass: HomeAssistant, lundi: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> None:
    """CA6 : faite mardi à 17:45 (heure passée, échéance non passée) : la carte
    de mardi naît tout de suite, dans la même écriture."""
    manager: KanbanManager = lundi.runtime_data
    regle, carte = await _carte_de_lundi(hass, manager, freezer)
    await _aller(hass, freezer, "2026-12-01T16:45:00+00:00")
    await manager.async_modifier_ticket(carte.id, statut="fait")
    suivante = cartes(manager, regle.id)[1]
    assert (suivante.echeance.date, suivante.occurrence) == (MARDI, 2)
    assert manager.recurrence(regle.id).attendue_le is None


async def test_saut_avant_l_heure(
    hass: HomeAssistant, lundi: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> None:
    """CA6 : la carte de lundi archivée mardi à 10 h : celle de mardi attend."""
    manager: KanbanManager = lundi.runtime_data
    regle, carte = await _carte_de_lundi(hass, manager, freezer)
    await _aller(hass, freezer, "2026-12-01T09:00:00+00:00")
    await manager.async_archiver_tickets([carte.id])
    assert manager.recurrence(regle.id).attendue_le == MARDI
    assert manager.carte_ouverte(manager.recurrence(regle.id)) is None
    await _aller(hass, freezer, "2026-12-01T16:30:00+00:00")
    assert cartes(manager, regle.id)[1].occurrence == 2


async def test_arreter_reprendre_supprimer(
    hass: HomeAssistant, lundi: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> None:
    """CA6, CA11 : arrêtée avant l'heure, rien ne naît ; reprise avant l'heure,
    elle attend ; reprise après, la carte naît ; supprimée, la minuterie ne la
    vise plus."""
    manager: KanbanManager = lundi.runtime_data
    regle = await _volets(manager)
    assert _travail(hass).apparition_visee is not None
    await manager.async_activer_recurrence(regle.id, False)
    assert _travail(hass).apparition_visee is None
    assert manager.recurrence(regle.id).heure_apparition == time(17, 30)
    await _aller(hass, freezer, "2026-11-30T16:30:00+00:00")
    assert cartes(manager, regle.id) == []
    # Reprise mardi à 10 h : la carte n° 1 de mardi attend 17:30.
    await _aller(hass, freezer, "2026-12-01T09:00:00+00:00")
    await manager.async_activer_recurrence(regle.id, True)
    assert manager.recurrence(regle.id).attendue_le == MARDI
    assert _travail(hass).apparition_visee == _utc("2026-12-01T16:30:00+00:00")
    # Arrêt et reprise après l'heure : la carte naît à la reprise.
    await manager.async_activer_recurrence(regle.id, False)
    await _aller(hass, freezer, "2026-12-01T16:40:00+00:00")
    assert cartes(manager, regle.id) == []
    await manager.async_activer_recurrence(regle.id, True)
    (carte,) = cartes(manager, regle.id)
    assert carte.echeance.date == MARDI
    # Suppression d'une règle qui attend : plus de minuterie, rien ne naît.
    await manager.async_modifier_ticket(carte.id, statut="fait")
    assert manager.recurrence(regle.id).attendue_le == date(2026, 12, 2)
    assert _travail(hass).apparition_visee == _utc("2026-12-02T16:30:00+00:00")
    await manager.async_supprimer_recurrence(regle.id)
    assert _travail(hass).apparition_visee is None
    await _aller(hass, freezer, "2026-12-02T16:30:00+00:00")
    assert [t.id for t in manager.tickets() if t.titre == "Fermer les volets"] == [
        carte.id
    ]


# ---------------------------------------------------------------------------
# CA8 : création
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("heure", "instant"),
    [("17:30", "2026-11-30T16:45:00+00:00"), (None, "2026-11-30T09:00:00+00:00")],
)
async def test_creation_heure_passee_ou_vide(
    hass: HomeAssistant,
    lundi: MockConfigEntry,
    freezer: FrozenDateTimeFactory,
    heure: str | None,
    instant: str,
) -> None:
    """CA8 : heure passée ou vide : la carte n° 1 tout de suite, par le parent."""
    manager: KanbanManager = lundi.runtime_data
    freezer.move_to(_utc(instant))
    regle = await _volets(manager, heure_apparition=heure)
    (carte,) = cartes(manager, regle.id)
    assert (carte.echeance.date, carte.cree_par, carte.cree_par_systeme) == (
        LUNDI,
        "parent_a",
        False,
    )
    assert regle.attendue_le is None


async def test_creation_demain_et_rattachement(
    hass: HomeAssistant, lundi: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> None:
    """CA8 : un début demain attend demain ; un ticket rattaché devient la carte
    n° 1 quelle que soit l'heure, et l'heure vaut pour les suivantes."""
    manager: KanbanManager = lundi.runtime_data
    demain = await _volets(manager, debut="2026-12-01")
    assert (demain.attendue_le, cartes(manager, demain.id)) == (MARDI, [])
    ticket = await manager.async_creer_ticket("Fermer les volets", "maison")
    rattachee = await _volets(manager, ticket_id=ticket.id)
    (carte,) = cartes(manager, rattachee.id)
    assert (carte.id, carte.occurrence) == (ticket.id, 1)
    assert manager.recurrence(rattachee.id).heure_apparition == time(17, 30)
    assert _travail(hass).apparition_visee == _utc("2026-12-01T16:30:00+00:00")


# ---------------------------------------------------------------------------
# CA10 : modification (repli Q4)
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("heure", ["09:00", None])
async def test_modifier_heure_passee_ou_videe(
    hass: HomeAssistant, lundi: MockConfigEntry, heure: str | None
) -> None:
    """CA10 : à 10 h, une heure déjà passée (ou vidée) fait naître la carte dans
    la même écriture, sans annonce différée (geste)."""
    manager: KanbanManager = lundi.runtime_data
    regle = await _volets(manager)
    recues: list[Any] = []
    manager.ecouter(recues.append)
    nouvelle = await manager.async_modifier_recurrence(
        regle.id, heure_apparition=heure, version_attendue=regle.version
    )
    (carte,) = cartes(manager, regle.id)
    assert (carte.echeance.date, carte.annonce_differee) == (LUNDI, False)
    assert (nouvelle.attendue_le, nouvelle.derniere_occurrence) == (None, 1)
    assert len(recues) == 1
    assert _travail(hass).apparition_visee is None


async def test_modifier_heure_plus_tard(
    hass: HomeAssistant, lundi: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> None:
    """CA10 : une heure plus tard fait attendre la nouvelle heure ; rien à
    l'ancienne."""
    manager: KanbanManager = lundi.runtime_data
    regle = await _volets(manager)
    await manager.async_modifier_recurrence(regle.id, heure_apparition="18:00")
    assert manager.recurrence(regle.id).attendue_le == LUNDI
    assert _travail(hass).apparition_visee == _utc("2026-11-30T17:00:00+00:00")
    await _aller(hass, freezer, "2026-11-30T16:30:00+00:00")
    assert cartes(manager, regle.id) == []
    await _aller(hass, freezer, "2026-11-30T17:00:00+00:00")
    assert len(cartes(manager, regle.id)) == 1


async def test_modifier_attente_d_un_autre_jour(
    hass: HomeAssistant, lundi: MockConfigEntry
) -> None:
    """CA10 : une règle qui attend demain : seule la règle change."""
    manager: KanbanManager = lundi.runtime_data
    regle = await _volets(manager, debut="2026-12-01")
    nouvelle = await manager.async_modifier_recurrence(regle.id, heure_apparition=None)
    assert (nouvelle.attendue_le, nouvelle.heure_apparition) == (MARDI, None)
    assert cartes(manager, regle.id) == []


async def test_carte_deja_nee_ne_bouge_pas(
    hass: HomeAssistant, lundi: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> None:
    """CA10 : une carte déjà née garde échéance, assignés, numéro et version."""
    manager: KanbanManager = lundi.runtime_data
    regle, carte = await _carte_de_lundi(hass, manager, freezer)
    for heure in ("12:00", None, "18:00"):
        await manager.async_modifier_recurrence(
            regle.id, heure_apparition=heure, recalculer_carte_ouverte=True
        )
    assert manager.ticket(carte.id) == carte


async def test_passage_a_des_que_faite_puis_retour(
    hass: HomeAssistant, lundi: MockConfigEntry
) -> None:
    """CA10 : « dès que faite » (avec l'heure vidée) fait naître la carte
    attendue ; le retour au « jour même » laisse l'heure vide."""
    manager: KanbanManager = lundi.runtime_data
    regle = await _volets(manager)
    nouvelle = await manager.async_modifier_recurrence(
        regle.id, apparition="des_que_faite", heure_apparition=None
    )
    (carte,) = cartes(manager, regle.id)
    assert carte.echeance.date == LUNDI
    assert (nouvelle.attendue_le, nouvelle.heure_apparition) == (None, None)
    retour = await manager.async_modifier_recurrence(
        regle.id, apparition="le_jour_meme"
    )
    assert retour.heure_apparition is None


# ---------------------------------------------------------------------------
# CA9 : démarrage (repli Q3)
# ---------------------------------------------------------------------------


async def _attendre_mardi(
    hass: HomeAssistant, entree: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> str:
    """Carte de lundi née puis faite à 19 h : celle de mardi attend 17:30.
    L'entrée est ensuite déchargée (HA arrêté)."""
    manager: KanbanManager = entree.runtime_data
    regle, carte = await _carte_de_lundi(hass, manager, freezer)
    await _aller(hass, freezer, "2026-11-30T18:00:00+00:00")
    await manager.async_modifier_ticket(carte.id, statut="fait")
    assert manager.recurrence(regle.id).attendue_le == MARDI
    assert await hass.config_entries.async_unload(entree.entry_id)
    await hass.async_block_till_done()
    return regle.id


async def _demarrer(
    hass: HomeAssistant, entree: MockConfigEntry, freezer: FrozenDateTimeFactory, a: str
) -> KanbanManager:
    freezer.move_to(_utc(a))
    assert await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done(wait_background_tasks=True)
    return entree.runtime_data


async def test_demarrage_avant_l_heure(
    hass: HomeAssistant, lundi: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> None:
    """CA9 : HA démarre mardi à 16 h : pas de carte ; elle naît à 17:30."""
    regle_id = await _attendre_mardi(hass, lundi, freezer)
    manager = await _demarrer(hass, lundi, freezer, "2026-12-01T15:00:00+00:00")
    assert len(cartes(manager, regle_id)) == 1
    assert _travail(hass).apparition_visee == _utc("2026-12-01T16:30:00+00:00")
    await _aller(hass, freezer, "2026-12-01T16:30:00+00:00")
    assert cartes(manager, regle_id)[1].echeance.date == MARDI


async def test_demarrage_apres_l_heure(
    hass: HomeAssistant, lundi: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> None:
    """CA9 : HA démarre mardi à 19 h : la carte naît tout de suite, annoncée."""
    regle_id = await _attendre_mardi(hass, lundi, freezer)
    manager = await _demarrer(hass, lundi, freezer, "2026-12-01T18:00:00+00:00")
    carte = cartes(manager, regle_id)[1]
    assert (carte.echeance.date, carte.annonce_differee) == (MARDI, False)


async def test_demarrage_apres_plusieurs_jours(
    hass: HomeAssistant, lundi: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> None:
    """CA9 : HA démarre jeudi à 07:00 : une carte, datée de mardi (en retard),
    annoncée à 08:00 ; la suivante saute les dates passées."""
    regle_id = await _attendre_mardi(hass, lundi, freezer)
    manager = await _demarrer(hass, lundi, freezer, "2026-12-03T06:00:00+00:00")
    (_, carte) = cartes(manager, regle_id)
    assert (carte.occurrence, carte.echeance.date, carte.annonce_differee) == (
        2,
        MARDI,
        True,
    )
    await _aller(hass, freezer, "2026-12-03T07:00:00+00:00")
    assert manager.ticket(carte.id).annonce_differee is False
    assert len(cartes(manager, regle_id)) == 2


# ---------------------------------------------------------------------------
# CA15 : réparation
# ---------------------------------------------------------------------------


async def test_reparation_respecte_l_heure(
    hass: HomeAssistant,
    lundi: MockConfigEntry,
    freezer: FrozenDateTimeFactory,
    caplog: pytest.LogCaptureFixture,
) -> None:
    """La réparation (règle sans carte ni date attendue) suit l'heure ; une règle
    incohérente (fichier modifié à la main) est arrêtée, avec un avertissement."""
    manager: KanbanManager = lundi.runtime_data
    regle, carte = await _carte_de_lundi(hass, manager, freezer)
    await _aller(hass, freezer, "2026-11-30T18:00:00+00:00")
    await manager.async_modifier_ticket(carte.id, statut="fait")
    await _aller(hass, freezer, "2026-12-01T09:00:00+00:00")
    # Retour arrière simulé : la date attendue est perdue.
    regle = manager.recurrence(regle.id)
    manager._recurrences[regle.id] = dataclasses.replace(regle, attendue_le=None)
    await manager.async_faire_naitre_cartes(differer_annonce=False)
    assert manager.recurrence(regle.id).attendue_le == MARDI
    assert len(cartes(manager, regle.id)) == 1
    # Fichier modifié à la main : échéance 17:00, apparition 17:30.
    regle = manager.recurrence(regle.id)
    incoherente = dataclasses.replace(
        regle,
        attendue_le=None,
        modele=dataclasses.replace(regle.modele, heure=time(17, 0)),
    )
    manager._recurrences[regle.id] = incoherente
    caplog.set_level(logging.WARNING)
    await manager.async_faire_naitre_cartes(differer_annonce=False)
    assert manager.recurrence(regle.id).active is False
    assert "heure_apparition" in caplog.text


# ---------------------------------------------------------------------------
# CA12 : heure d'été et d'hiver
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("fuseau", "samedi", "avant", "naissance", "apres"),
    [
        # Paris, passage à l'heure d'été : 02:30 n'existe pas, naissance à 03:00.
        (
            "Europe/Paris",
            "2026-03-28T09:00:00+00:00",
            ["2026-03-28T23:00:00+00:00", "2026-03-29T00:59:00+00:00"],
            "2026-03-29T01:00:00+00:00",
            ["2026-03-29T06:00:00+00:00"],
        ),
        # Paris, retour à l'heure d'hiver : 02:30 existe deux fois, une naissance.
        (
            "Europe/Paris",
            "2026-10-24T08:00:00+00:00",
            ["2026-10-24T22:00:00+00:00", "2026-10-25T00:29:00+00:00"],
            "2026-10-25T00:30:00+00:00",
            ["2026-10-25T01:30:00+00:00", "2026-10-25T07:00:00+00:00"],
        ),
        # New York, mêmes dates : 02:30 locale, sans changement d'heure.
        (
            "America/New_York",
            "2026-03-28T14:00:00+00:00",
            ["2026-03-29T04:00:00+00:00", "2026-03-29T06:29:00+00:00"],
            "2026-03-29T06:30:00+00:00",
            ["2026-03-29T12:00:00+00:00"],
        ),
        (
            "America/New_York",
            "2026-10-24T14:00:00+00:00",
            ["2026-10-25T04:00:00+00:00", "2026-10-25T06:29:00+00:00"],
            "2026-10-25T06:30:00+00:00",
            ["2026-10-25T12:00:00+00:00"],
        ),
    ],
)
async def test_heure_d_ete_et_d_hiver(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    freezer: FrozenDateTimeFactory,
    fuseau: str,
    samedi: str,
    avant: list[str],
    naissance: str,
    apres: list[str],
) -> None:
    """CA12 : une heure qui n'existe pas donne la première minute qui existe ;
    une heure doublée, une seule naissance ; l'annonce attend 08:00."""
    entree = await _charger(hass, freezer, fuseau, samedi)
    manager: KanbanManager = entree.runtime_data
    jour = dt_util.as_local(_utc(samedi)).date()
    regle = await _volets(
        manager,
        debut=jour.isoformat(),
        heure_apparition="02:30",
        modele={"titre": "Fermer les volets", "projet": "maison"},
    )
    (premiere,) = cartes(manager, regle.id)
    await manager.async_modifier_ticket(premiere.id, statut="fait")
    dimanche = manager.recurrence(regle.id).attendue_le
    assert dimanche == date(jour.year, jour.month, jour.day + 1)
    assert _travail(hass).apparition_visee == _utc(naissance)
    for instant in avant:
        await _aller(hass, freezer, instant)
        assert len(cartes(manager, regle.id)) == 1, instant
    await _aller(hass, freezer, naissance)
    carte = cartes(manager, regle.id)[1]
    assert (carte.echeance.date, carte.annonce_differee) == (dimanche, True)
    for instant in apres:
        await _aller(hass, freezer, instant)
    assert len(cartes(manager, regle.id)) == 2
    assert manager.ticket(carte.id).annonce_differee is False


async def test_heure_d_hiver_second_passage(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    freezer: FrozenDateTimeFactory,
) -> None:
    """CA12, suite : Paris, 25/10/2026, apparition 02:30. À 02:10 du second
    passage (``fold=1``, 01:10 UTC), 02:30 du premier passage (00:30 UTC) est
    déjà passée : la carte est due et naît tout de suite à la création."""
    entree = await _charger(hass, freezer, "Europe/Paris", "2026-10-25T01:10:00+00:00")
    manager: KanbanManager = entree.runtime_data
    jour = date(2026, 10, 25)
    local = dt_util.as_local(dt_util.utcnow())
    assert (local.hour, local.minute, local.fold) == (2, 10, 1)
    regle = await _volets(
        manager,
        debut=jour.isoformat(),
        heure_apparition="02:30",
        modele={"titre": "Fermer les volets", "projet": "maison"},
    )
    assert KanbanManager._carte_due(jour, regle, local) is True
    assert KanbanManager._carte_due(jour, regle, local.replace(fold=0)) is False
    (carte,) = cartes(manager, regle.id)
    assert carte.echeance.date == jour


# ---------------------------------------------------------------------------
# CA14 : la minuterie
# ---------------------------------------------------------------------------


async def test_minuterie_vise_la_plus_proche(
    hass: HomeAssistant, lundi: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> None:
    """CA14 : aucune minuterie sans règle à heure ; deux règles à des heures
    différentes : la plus proche ; deux à la même heure : une publication."""
    manager: KanbanManager = lundi.runtime_data
    travail = _travail(hass)
    assert travail.apparition_visee is None
    soir = await _volets(manager, heure_apparition="18:00")
    assert travail.apparition_visee == _utc("2026-11-30T17:00:00+00:00")
    volets = await _volets(manager)
    assert travail.apparition_visee == _utc("2026-11-30T16:30:00+00:00")
    jumelle = await _volets(
        manager, qui={"mode": "tour_de_role", "membres": ["enfant_2"]}
    )
    recues: list[Any] = []
    manager.ecouter(recues.append)
    await _aller(hass, freezer, "2026-11-30T16:30:00+00:00")
    assert (len(cartes(manager, volets.id)), len(cartes(manager, jumelle.id))) == (1, 1)
    assert len(recues) == 1
    assert travail.apparition_visee == _utc("2026-11-30T17:00:00+00:00")
    await _aller(hass, freezer, "2026-11-30T17:00:00+00:00")
    assert len(cartes(manager, soir.id)) == 1
    assert travail.apparition_visee is None


async def test_minuterie_suit_le_fuseau(
    hass: HomeAssistant, lundi: MockConfigEntry
) -> None:
    """CA14, R2 : un changement de fuseau de HA réarme la minuterie."""
    manager: KanbanManager = lundi.runtime_data
    await _volets(manager, debut="2026-12-01")
    travail = _travail(hass)
    assert travail.apparition_visee == _utc("2026-12-01T16:30:00+00:00")
    await hass.config.async_update(time_zone="America/New_York")
    await hass.async_block_till_done()
    assert travail.apparition_visee == _utc("2026-12-01T22:30:00+00:00")
    # L'événement seul suffit (aucune autre écriture).
    await hass.config.async_set_time_zone("Europe/Paris")
    hass.bus.async_fire(EVENT_CORE_CONFIG_UPDATE)
    await hass.async_block_till_done()
    assert travail.apparition_visee == _utc("2026-12-01T16:30:00+00:00")


async def test_minuterie_retiree_au_dechargement(
    hass: HomeAssistant, lundi: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> None:
    """CA14 : déchargée, l'entrée ne vise plus rien, et rien ne naît."""
    manager: KanbanManager = lundi.runtime_data
    regle = await _volets(manager)
    travail = _travail(hass)
    assert await hass.config_entries.async_unload(lundi.entry_id)
    await hass.async_block_till_done()
    assert travail.apparition_visee is None
    assert travail._minuterie_apparition is None
    travail._armer_apparition()  # inactif : sans effet
    assert travail.apparition_visee is None
    await _aller(hass, freezer, "2026-11-30T16:30:00+00:00")
    assert cartes(manager, regle.id) == []


async def test_erreur_du_passage_sans_boucle(
    hass: HomeAssistant,
    lundi: MockConfigEntry,
    freezer: FrozenDateTimeFactory,
    monkeypatch: pytest.MonkeyPatch,
    caplog: pytest.LogCaptureFixture,
) -> None:
    """CA14, R3 : une erreur de la naissance est journalisée ; la minuterie ne
    vise pas d'instant passé (pas de passage en boucle) ; le filet suivant
    (08:00) fait naître la carte."""
    manager: KanbanManager = lundi.runtime_data
    regle = await _volets(manager)
    appels: list[datetime] = []
    reelle = manager.async_faire_naitre_cartes

    async def refus(**_kwargs: Any) -> list[Any]:
        appels.append(dt_util.utcnow())
        raise ConflitEtat("naissance refusée")

    monkeypatch.setattr(manager, "async_faire_naitre_cartes", refus)
    caplog.set_level(logging.WARNING)
    await _aller(hass, freezer, "2026-11-30T16:30:00+00:00")
    assert appels == [_utc("2026-11-30T16:30:00+00:00")]
    assert "retrait et naissance des tâches récurrentes impossibles" in caplog.text
    assert _travail(hass).apparition_visee is None
    await _aller(hass, freezer, "2026-11-30T16:31:00+00:00")
    assert len(appels) == 1
    monkeypatch.setattr(manager, "async_faire_naitre_cartes", reelle)
    await _aller(hass, freezer, "2026-12-01T07:00:00+00:00")
    assert cartes(manager, regle.id)[0].echeance.date == LUNDI


async def test_prochaine_apparition_ignore_le_reste(hass: HomeAssistant) -> None:
    """CA14 : seules les règles actives, « le jour même », qui attendent et ont
    une heure comptent ; un instant passé n'est jamais renvoyé."""
    await hass.config.async_set_time_zone("Europe/Paris")
    base = RegleRecurrence.from_dict(
        {
            "id": "r",
            "regle": "FREQ=DAILY",
            "debut": "2026-11-30",
            "qui": {"mode": "ensemble", "membres": ["enfant_1"]},
            "modele": {"titre": "Fermer les volets", "projet": "maison"},
            "cree_le": "2026-11-30T09:00:00+00:00",
            "maj_le": "2026-11-30T09:00:00+00:00",
            "attendue_le": "2026-11-30",
            "heure_apparition": "17:30",
        }
    )
    manager = KanbanManager.__new__(KanbanManager)
    manager._recurrences = {
        "a": dataclasses.replace(base, id="a", active=False),
        "b": dataclasses.replace(base, id="b", attendue_le=None),
        "c": dataclasses.replace(base, id="c", heure_apparition=None),
        "d": dataclasses.replace(base, id="d", apparition=Apparition.DES_QUE_FAITE),
        "e": dataclasses.replace(base, id="e", attendue_le=date(2026, 12, 1)),
        "f": base,
    }
    assert manager.prochaine_apparition(
        datetime(2026, 11, 30, 9, 0, tzinfo=UTC)
    ) == datetime(2026, 11, 30, 16, 30, tzinfo=UTC)
    assert manager.prochaine_apparition(
        datetime(2026, 11, 30, 16, 30, tzinfo=UTC)
    ) == datetime(2026, 12, 1, 16, 30, tzinfo=UTC)
    del manager._recurrences["e"]
    assert (
        manager.prochaine_apparition(datetime(2026, 11, 30, 16, 30, tzinfo=UTC)) is None
    )
