"""Naissance des cartes attendues par le travail planifié (lot P3-d) : CA5, CA6, CA17.

Minuterie de minuit, filet de 08:00, démarrage et rechargement, arrêt de
plusieurs jours (repli Q2), fuseau sans minuit et heure d'été. L'entrée est
chargée **après** avoir figé l'horloge, pour que les minuteries partent de
l'instant du test.
"""

from __future__ import annotations

from datetime import date, datetime
import logging
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util
import pytest
from pytest_homeassistant.common import async_fire_time_changed

from custom_components.kanban_familial import travail as module_travail
from custom_components.kanban_familial.const import DOMAIN
from custom_components.kanban_familial.exceptions import ConflitEtat
from custom_components.kanban_familial.manager import KanbanManager
from custom_components.kanban_familial.travail import CLE_TRAVAIL

from .common import JOUR_MEME, MEMBRES_NEUTRES, MockConfigEntry, cartes, creer_regle
from .conftest import recharger

JEUDI = date(2026, 12, 3)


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
    await hass.async_block_till_done()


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


async def _attendre_jeudi(entree: MockConfigEntry) -> str:
    """Règle du lundi et du jeudi, carte n° 1 faite lundi : attendue jeudi."""
    manager: KanbanManager = entree.runtime_data
    regle = await creer_regle(manager, **JOUR_MEME)
    await manager.async_modifier_ticket(cartes(manager, regle.id)[0].id, statut="fait")
    assert manager.recurrence(regle.id).attendue_le == JEUDI
    return regle.id


@pytest.fixture
async def lundi(
    hass: HomeAssistant, hass_storage: dict[str, Any], freezer: FrozenDateTimeFactory
) -> MockConfigEntry:
    """Entrée chargée à Paris le lundi 30/11/2026 à 10 h."""
    return await _charger(hass, freezer, "Europe/Paris", "2026-11-30T09:00:00+00:00")


async def test_minuit_puis_annonce(
    hass: HomeAssistant, lundi: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> None:
    """CA5 : 23:59 rien ; 00:00 la carte (annonce différée) ; 08:00 l'annonce."""
    regle_id = await _attendre_jeudi(lundi)
    manager: KanbanManager = lundi.runtime_data
    await _aller(hass, freezer, "2026-12-01T23:00:00+00:00")
    await _aller(hass, freezer, "2026-12-02T22:59:00+00:00")
    assert len(cartes(manager, regle_id)) == 1
    await _aller(hass, freezer, "2026-12-02T23:00:00+00:00")
    carte = cartes(manager, regle_id)[1]
    assert (carte.echeance.date, carte.occurrence, carte.annonce_differee) == (
        JEUDI,
        2,
        True,
    )
    assert manager.recurrence(regle_id).attendue_le is None
    await _aller(hass, freezer, "2026-12-03T07:00:00+00:00")
    assert manager.ticket(carte.id).annonce_differee is False
    assert len(cartes(manager, regle_id)) == 2


async def test_demarrage_la_nuit(
    hass: HomeAssistant, lundi: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> None:
    """CA6 : HA démarre jeudi à 02:00 : la carte naît, annoncée à 08:00."""
    regle_id = await _attendre_jeudi(lundi)
    freezer.move_to(_utc("2026-12-03T01:00:00+00:00"))
    manager = await recharger(hass, lundi)
    carte = cartes(manager, regle_id)[1]
    assert carte.annonce_differee is True
    await _aller(hass, freezer, "2026-12-03T07:00:00+00:00")
    assert manager.ticket(carte.id).annonce_differee is False


async def test_demarrage_apres_huit_heures(
    hass: HomeAssistant, lundi: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> None:
    """CA6 : HA démarre jeudi à 10:00 : la carte naît, sans annonce différée."""
    regle_id = await _attendre_jeudi(lundi)
    freezer.move_to(_utc("2026-12-03T09:00:00+00:00"))
    manager = await recharger(hass, lundi)
    carte = cartes(manager, regle_id)[1]
    assert (carte.echeance.date, carte.annonce_differee) == (JEUDI, False)


async def test_trois_passages_une_carte(
    hass: HomeAssistant, lundi: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> None:
    """CA6 : minuit, puis un rechargement à 02:00, puis 08:00 : une seule carte."""
    regle_id = await _attendre_jeudi(lundi)
    await _aller(hass, freezer, "2026-12-01T23:00:00+00:00")
    await _aller(hass, freezer, "2026-12-02T23:00:00+00:00")
    freezer.move_to(_utc("2026-12-03T01:00:00+00:00"))
    manager = await recharger(hass, lundi)
    await _aller(hass, freezer, "2026-12-03T07:00:00+00:00")
    assert [c.occurrence for c in cartes(manager, regle_id)] == [1, 2]


async def test_arret_de_plusieurs_jours(
    hass: HomeAssistant, lundi: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> None:
    """CA6, Q2 : HA arrêté jusqu'au mardi 8/12 : une carte, en retard ; la suivante
    saute les dates passées ; les dates sautées ne consomment aucun numéro."""
    regle_id = await _attendre_jeudi(lundi)
    assert await hass.config_entries.async_unload(lundi.entry_id)
    await hass.async_block_till_done()
    freezer.move_to(_utc("2026-12-08T09:00:00+00:00"))
    assert await hass.config_entries.async_setup(lundi.entry_id)
    await hass.async_block_till_done()
    manager: KanbanManager = lundi.runtime_data
    (_, carte) = cartes(manager, regle_id)
    assert (carte.occurrence, carte.echeance.date, carte.assignes) == (
        2,
        JEUDI,
        ("enfant_2",),
    )
    assert hass.states.get("sensor.kanban_enfant_2_en_retard").state == "1"
    await manager.async_modifier_ticket(carte.id, statut="fait")
    regle = manager.recurrence(regle_id)
    assert (regle.attendue_le, regle.derniere_occurrence) == (date(2026, 12, 10), 2)


async def test_dechargement_retire_minuit(
    hass: HomeAssistant, lundi: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> None:
    """Les minuteries et les écouteurs sont retirés au déchargement."""
    regle_id = await _attendre_jeudi(lundi)
    manager: KanbanManager = lundi.runtime_data
    travail = hass.data[CLE_TRAVAIL]
    # minuit, 08:00, écouteur des règles et changement de configuration
    # (P3-i), démarrage.
    assert len(travail._retraits) == 5
    assert await hass.config_entries.async_unload(lundi.entry_id)
    await hass.async_block_till_done()
    assert travail._retraits == []
    await _aller(hass, freezer, "2026-12-01T23:00:00+00:00")
    await _aller(hass, freezer, "2026-12-02T23:00:00+00:00")
    assert len(cartes(manager, regle_id)) == 1


async def test_etapes_dans_l_ordre_malgre_les_erreurs(
    hass: HomeAssistant,
    lundi: MockConfigEntry,
    monkeypatch: pytest.MonkeyPatch,
    caplog: pytest.LogCaptureFixture,
) -> None:
    """Naissances, archivage, relance, annonces : une erreur n'arrête pas la suite."""
    manager: KanbanManager = lundi.runtime_data
    ticket = await manager.async_creer_ticket("Ranger", "maison")
    appels: list[str] = []

    def refus(nom: str) -> Any:
        async def etape(*_args: Any, **_kwargs: Any) -> None:
            appels.append(nom)
            raise ConflitEtat(f"{nom} refusé")

        return etape

    monkeypatch.setattr(module_travail, "tickets_a_archiver", lambda *_: [ticket])
    monkeypatch.setattr(module_travail, "tickets_a_relancer", lambda *_: [ticket])
    for nom, methode in (
        ("naissance", "async_faire_naitre_cartes"),
        ("archivage", "async_archiver_tickets"),
        ("relance", "async_relancer_tickets"),
        ("annonce", "async_annoncer_cartes"),
    ):
        monkeypatch.setattr(manager, methode, refus(nom))
    caplog.set_level(logging.WARNING)
    await hass.data[CLE_TRAVAIL].async_passer(relancer=True)
    assert appels == ["naissance", "archivage", "relance", "annonce"]
    assert "retrait et naissance des tâches récurrentes impossibles" in caplog.text
    assert "annonce des tâches récurrentes impossible" in caplog.text

    appels.clear()
    await hass.data[CLE_TRAVAIL].async_passer(relancer=False, naissances_seules=True)
    assert appels == ["naissance"]


async def test_dechargee_pendant_la_relance(
    hass: HomeAssistant, lundi: MockConfigEntry, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Entrée déchargée pendant la relance : pas d'annonce ensuite (garde ``actif``)."""
    manager: KanbanManager = lundi.runtime_data
    ticket = await manager.async_creer_ticket("Ranger", "maison")
    travail = hass.data[CLE_TRAVAIL]
    appels: list[str] = []

    async def relancer(*_args: Any, **_kwargs: Any) -> None:
        appels.append("relance")
        travail.arreter()

    async def annoncer(*_args: Any, **_kwargs: Any) -> None:
        appels.append("annonce")

    monkeypatch.setattr(module_travail, "tickets_a_relancer", lambda *_: [ticket])
    monkeypatch.setattr(manager, "async_relancer_tickets", relancer)
    monkeypatch.setattr(manager, "async_annoncer_cartes", annoncer)
    await travail.async_passer(relancer=True)
    assert appels == ["relance"]
    assert not travail.actif


async def test_minuit_inexistant(
    hass: HomeAssistant, hass_storage: dict[str, Any], freezer: FrozenDateTimeFactory
) -> None:
    """CA6 : à Santiago, le dimanche 6/9/2026 n'a pas de minuit (passage de 00:00 à
    01:00) : la carte naît au passage de 08:00, le jour prévu."""
    entree = await _charger(
        hass, freezer, "America/Santiago", "2026-09-05T14:00:00+00:00"
    )
    manager: KanbanManager = entree.runtime_data
    regle = await creer_regle(
        manager, **{**JOUR_MEME, "regle": "FREQ=DAILY", "debut": "2026-09-05"}
    )
    await manager.async_modifier_ticket(cartes(manager, regle.id)[0].id, statut="fait")
    assert manager.recurrence(regle.id).attendue_le == date(2026, 9, 6)
    # 23:59 le samedi (UTC-4), puis 01:00 le dimanche (UTC-3) : pas de minuit.
    await _aller(hass, freezer, "2026-09-06T03:59:00+00:00")
    await _aller(hass, freezer, "2026-09-06T04:00:00+00:00")
    await _aller(hass, freezer, "2026-09-06T10:59:00+00:00")
    assert len(cartes(manager, regle.id)) == 1
    await _aller(hass, freezer, "2026-09-06T11:00:00+00:00")
    carte = cartes(manager, regle.id)[1]
    assert (carte.echeance.date, carte.annonce_differee) == (date(2026, 9, 6), False)


@pytest.mark.parametrize(
    ("fuseau", "samedi_10h", "veille_2359", "minuit", "dimanche"),
    [
        # Paris, passage à l'heure d'été le 29/03 (UTC+1 avant minuit).
        (
            "Europe/Paris",
            "2026-03-28T09:00:00+00:00",
            "2026-03-28T22:59:00+00:00",
            "2026-03-28T23:00:00+00:00",
            date(2026, 3, 29),
        ),
        # Paris, retour à l'heure d'hiver le 25/10 (UTC+2 à minuit).
        (
            "Europe/Paris",
            "2026-10-24T08:00:00+00:00",
            "2026-10-24T21:59:00+00:00",
            "2026-10-24T22:00:00+00:00",
            date(2026, 10, 25),
        ),
        # New York, mêmes dates locales (UTC-4).
        (
            "America/New_York",
            "2026-03-28T14:00:00+00:00",
            "2026-03-29T03:59:00+00:00",
            "2026-03-29T04:00:00+00:00",
            date(2026, 3, 29),
        ),
        (
            "America/New_York",
            "2026-10-24T14:00:00+00:00",
            "2026-10-25T03:59:00+00:00",
            "2026-10-25T04:00:00+00:00",
            date(2026, 10, 25),
        ),
    ],
)
async def test_heure_d_ete(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    freezer: FrozenDateTimeFactory,
    fuseau: str,
    samedi_10h: str,
    veille_2359: str,
    minuit: str,
    dimanche: date,
) -> None:
    """CA17 : la carte du dimanche naît à 00:00 heure locale, jamais à la date UTC."""
    entree = await _charger(hass, freezer, fuseau, samedi_10h)
    manager: KanbanManager = entree.runtime_data
    samedi = dimanche.replace(day=dimanche.day - 1)
    regle = await creer_regle(
        manager,
        **{
            **JOUR_MEME,
            "regle": "FREQ=WEEKLY;BYDAY=SA,SU",
            "debut": samedi.isoformat(),
        },
    )
    (carte_1,) = cartes(manager, regle.id)
    assert carte_1.echeance.date == samedi
    await manager.async_modifier_ticket(carte_1.id, statut="fait")
    assert manager.recurrence(regle.id).attendue_le == dimanche
    await _aller(hass, freezer, veille_2359)
    assert len(cartes(manager, regle.id)) == 1
    await _aller(hass, freezer, minuit)
    carte_2 = cartes(manager, regle.id)[1]
    assert (carte_2.echeance.date, carte_2.annonce_differee) == (dimanche, True)
