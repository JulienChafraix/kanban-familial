"""Retrait des cartes récurrentes dépassées (lot P3-j), horloge figée.

CA3 à CA20 et CA22. La règle de référence : « Fermer les volets », tous les
jours, dates fixes, « le jour même », apparition 17:30, échéance 20:00, à tour
de rôle Parent A puis Enfant 1, ``si_depassee`` à « retirer ». Elle est créée
le dimanche 13/12/2026 à 18 h, heure de Paris (17 h UTC) : sa carte n° 1 est
celle du 13. Minuit à Paris vaut 23:00 UTC la veille.
"""

from __future__ import annotations

import copy
import dataclasses
from datetime import date, datetime
import logging
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util
import pytest
from pytest_homeassistant.common import (
    async_capture_events,
    async_fire_time_changed,
)

from custom_components.kanban_familial.changements import (
    Action,
    Collection,
    Publication,
)
from custom_components.kanban_familial.const import (
    DOMAIN,
    EVENEMENT_ARCHIVE,
    SiDepassee,
    Statut,
)
from custom_components.kanban_familial.exceptions import ConflitEtat
from custom_components.kanban_familial.manager import KanbanManager
from custom_components.kanban_familial.models import Echeance

from .common import (
    MEMBRES_NEUTRES,
    MockConfigEntry,
    cartes,
    creer_regle,
    disponible,
    finir,
    origine_enfant,
    origine_parent,
    soumettre,
)
from .conftest import recharger

LE_13 = date(2026, 12, 13)
LE_14 = date(2026, 12, 14)
LE_15 = date(2026, 12, 15)
MINUIT_14 = "2026-12-13T23:00:00+00:00"
HUIT_HEURES_14 = "2026-12-14T07:00:00+00:00"
MINUIT_15 = "2026-12-14T23:00:00+00:00"
VOLETS: dict[str, Any] = {
    "regle": "FREQ=DAILY",
    "debut": "2026-12-13",
    "apparition": "le_jour_meme",
    "heure_apparition": "17:30",
    "si_depassee": "retirer",
    "qui": {"mode": "tour_de_role", "membres": ["parent_a", "enfant_1"]},
    "modele": {"titre": "Fermer les volets", "projet": "maison", "heure": "20:00"},
}
# La même, sans heure d'apparition : la carte naît à minuit.
A_MINUIT: dict[str, Any] = {"heure_apparition": None}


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


@pytest.fixture
async def entree(
    hass: HomeAssistant, hass_storage: dict[str, Any], freezer: FrozenDateTimeFactory
) -> MockConfigEntry:
    """Entrée chargée à Paris le dimanche 13/12/2026 à 18 h."""
    return await _charger(hass, freezer, "Europe/Paris", "2026-12-13T17:00:00+00:00")


@pytest.fixture
def manager(entree: MockConfigEntry) -> KanbanManager:
    return entree.runtime_data


async def _volets(manager: KanbanManager, **surcharge: Any) -> str:
    regle = await creer_regle(manager, **{**VOLETS, **surcharge})
    return str(regle.id)


def _ouvertes(manager: KanbanManager, regle: str) -> list[Any]:
    """Cartes ouvertes de la règle : sur le tableau, pas dans Fait."""
    return [
        c
        for c in cartes(manager, regle)
        if c.archive_le is None and c.statut != Statut.FAIT
    ]


def _resume(manager: KanbanManager, regle: str) -> list[tuple[int, int, bool, bool]]:
    """(numéro, jour, archivée, retirée) de chaque carte."""
    return [
        (c.occurrence, c.echeance.date.day, c.archive_le is not None, c.retiree)
        for c in cartes(manager, regle)
    ]


def _ecouter(manager: KanbanManager) -> list[Publication]:
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    return recues


# ---------------------------------------------------------------------------
# Le retrait : CA3 à CA12
# ---------------------------------------------------------------------------


async def test_volets_de_l_utilisateur(
    hass: HomeAssistant, manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA3 : la carte du 13 part le 14 à 00:00 ; rien avant 17:30 ; puis une seule."""
    regle = await _volets(manager)
    assert _resume(manager, regle) == [(1, 13, False, False)]
    await _aller(hass, freezer, "2026-12-13T22:59:00+00:00")
    assert len(_ouvertes(manager, regle)) == 1
    await _aller(hass, freezer, MINUIT_14)
    assert _resume(manager, regle) == [(1, 13, True, True)]
    assert manager.recurrence(regle).attendue_le == LE_14
    await _aller(hass, freezer, HUIT_HEURES_14)
    await _aller(hass, freezer, "2026-12-14T16:29:00+00:00")
    assert _ouvertes(manager, regle) == []
    await _aller(hass, freezer, "2026-12-14T16:30:00+00:00")
    assert _resume(manager, regle) == [(1, 13, True, True), (2, 14, False, False)]


async def test_garder_comme_avant(
    hass: HomeAssistant, manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA1 : sans choix d'un parent, la carte en retard reste et bloque la suivante."""
    champs = {c: v for c, v in VOLETS.items() if c != "si_depassee"}
    regle = (await creer_regle(manager, **champs)).id
    assert manager.recurrence(regle).si_depassee is SiDepassee.GARDER
    avant = copy.deepcopy(manager._serialiser())
    for instant in (MINUIT_14, HUIT_HEURES_14, "2026-12-16T16:30:00+00:00"):
        await _aller(hass, freezer, instant)
    assert manager._serialiser() == avant
    assert _resume(manager, regle) == [(1, 13, False, False)]


async def test_sans_heure_meme_publication(
    hass: HomeAssistant, manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA4 : à minuit, le retrait et la naissance dans la même publication."""
    regle = await _volets(manager, **A_MINUIT)
    recues = _ecouter(manager)
    version = manager.recurrence(regle).version
    await _aller(hass, freezer, MINUIT_14)
    (publication,) = recues
    assert [(c.collection, c.action) for c in publication.changements] == [
        (Collection.TICKET, Action.ARCHIVE),
        (Collection.TICKET, Action.CREE),
        (Collection.RECURRENCE, Action.MODIFIE),
    ]
    assert _resume(manager, regle) == [(1, 13, True, True), (2, 14, False, False)]
    assert manager.recurrence(regle).version == version + 1
    # L'annonce de la suivante attend 8 h, comme toute naissance de nuit.
    assert _ouvertes(manager, regle)[0].annonce_differee is True


async def test_heure_d_echeance_sans_effet(
    hass: HomeAssistant, manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA5 : à faire avant 20:00, elle reste, en retard, jusqu'à minuit."""
    regle = await _volets(manager)
    for instant in ("2026-12-13T19:30:00+00:00", "2026-12-13T22:59:00+00:00"):
        await _aller(hass, freezer, instant)
        assert await manager.async_faire_naitre_cartes(differer_annonce=False) == []
        assert _resume(manager, regle) == [(1, 13, False, False)]
    await _aller(hass, freezer, MINUIT_14)
    assert _ouvertes(manager, regle) == []


@pytest.mark.parametrize(
    ("statut", "champs"),
    [
        ("a_faire", {}),
        ("en_cours", {}),
        ("en_attente", {"attente": {"motif": "Volet coincé"}}),
        ("idee", {}),
    ],
)
async def test_toutes_les_colonnes_ouvertes(
    hass: HomeAssistant,
    manager: KanbanManager,
    freezer: FrozenDateTimeFactory,
    statut: str,
    champs: dict[str, Any],
) -> None:
    """CA6, CA7 : retirée quelle que soit sa colonne, sans en changer."""
    regle = await _volets(manager)
    carte = _ouvertes(manager, regle)[0]
    await manager.async_modifier_ticket(carte.id, statut=statut, **champs)
    version = manager.ticket(carte.id).version
    await _aller(hass, freezer, MINUIT_14)
    retiree = manager.ticket(carte.id)
    assert (retiree.retiree, retiree.statut, retiree.fait_le) == (True, statut, None)
    assert retiree.archive_le == _utc(MINUIT_14)
    assert retiree.version == version + 1


@pytest.mark.parametrize("a_verifier", [False, True])
async def test_jamais_une_carte_faite(
    hass: HomeAssistant,
    manager: KanbanManager,
    freezer: FrozenDateTimeFactory,
    a_verifier: bool,
) -> None:
    """CA6 : une carte dans Fait, à vérifier ou non, n'est jamais touchée."""
    regle = await _volets(
        manager, qui={"mode": "tour_de_role", "membres": ["enfant_1"]}
    )
    await soumettre(manager, "enfant_1", a_verifier)
    carte = _ouvertes(manager, regle)[0]
    await finir(manager, carte.id, origine_enfant("enfant_1"))
    avant = manager.ticket(carte.id)
    assert (avant.verification is not None) is a_verifier
    await _aller(hass, freezer, MINUIT_14)
    await _aller(hass, freezer, HUIT_HEURES_14)
    assert manager.ticket(carte.id) == avant


async def test_ni_faite_ni_etoile(
    hass: HomeAssistant, manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA7 : aucune étoile ; comptée comme pas faite ; plus rien en retard."""
    regle = await _volets(
        manager, qui={"mode": "tour_de_role", "membres": ["enfant_1"]}
    )
    await _aller(hass, freezer, MINUIT_14)
    assert disponible(manager, "enfant_1") == 0
    assert manager._mouvements == []
    assert (manager.nb_faites(regle), manager.nb_retirees(regle)) == (0, 1)
    etat = hass.states.get("sensor.kanban_enfant_1_en_retard")
    assert etat is not None and etat.state == "0"


async def test_archivee_a_la_main_pas_retiree(manager: KanbanManager) -> None:
    """CA7 : la marque distingue le retrait d'un archivage ordinaire."""
    regle = await _volets(manager)
    await manager.async_archiver_ticket(_ouvertes(manager, regle)[0].id)
    assert _resume(manager, regle) == [(1, 13, True, False)]
    assert manager.nb_retirees(regle) == 0


async def test_echeance_repoussee_ou_effacee(
    hass: HomeAssistant, manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA8 : repoussée, elle reste jusqu'à la fin du nouveau jour ; effacée, aussi."""
    repoussee = await _volets(manager)
    effacee = await _volets(manager)
    await manager.async_modifier_ticket(
        _ouvertes(manager, repoussee)[0].id, echeance=Echeance(date=LE_14)
    )
    await manager.async_modifier_ticket(
        _ouvertes(manager, effacee)[0].id, echeance=None
    )
    await _aller(hass, freezer, MINUIT_14)
    assert len(_ouvertes(manager, repoussee)) == len(_ouvertes(manager, effacee)) == 1
    await _aller(hass, freezer, MINUIT_15)
    assert _ouvertes(manager, repoussee) == []
    assert _ouvertes(manager, effacee)[0].occurrence == 1
    assert manager.recurrence(effacee).attendue_le is None


async def test_hebdomadaire(
    hass: HomeAssistant, manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA9 : elle part le lendemain ; la suivante naît à sa date."""
    regle = await _volets(manager, regle="FREQ=WEEKLY;BYDAY=SU", **A_MINUIT)
    await _aller(hass, freezer, MINUIT_14)
    assert _resume(manager, regle) == [(1, 13, True, True)]
    assert manager.recurrence(regle).attendue_le == date(2026, 12, 20)
    await _aller(hass, freezer, "2026-12-18T23:00:00+00:00")
    assert _ouvertes(manager, regle) == []
    await _aller(hass, freezer, "2026-12-19T23:00:00+00:00")
    assert _resume(manager, regle)[1:] == [(2, 20, False, False)]


async def test_numero_et_tour(
    hass: HomeAssistant, manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA10 : le numéro est consommé et le tour passe au suivant."""
    regle = await _volets(manager, **A_MINUIT)
    await _aller(hass, freezer, MINUIT_14)
    await _aller(hass, freezer, MINUIT_15)
    assert [(c.occurrence, c.assignes) for c in cartes(manager, regle)] == [
        (1, ("parent_a",)),
        (2, ("enfant_1",)),
        (3, ("parent_a",)),
    ]
    assert manager.nb_retirees(regle) == 2


@pytest.mark.parametrize(
    "fin",
    [{"type": "le", "date": "2026-12-13"}, {"type": "apres", "nombre": 1}],
)
async def test_fin_atteinte(
    hass: HomeAssistant,
    manager: KanbanManager,
    freezer: FrozenDateTimeFactory,
    fin: dict[str, Any],
) -> None:
    """CA11 : dernière carte retirée et règle terminée dans la même écriture."""
    regle = await _volets(manager, fin=fin)
    recues = _ecouter(manager)
    await _aller(hass, freezer, MINUIT_14)
    (publication,) = recues
    assert [c.action for c in publication.changements] == [
        Action.ARCHIVE,
        Action.MODIFIE,
    ]
    objet = manager.recurrence(regle)
    assert (objet.active, objet.terminee_le) == (False, _utc(MINUIT_14))
    assert _resume(manager, regle) == [(1, 13, True, True)]


@pytest.mark.parametrize(
    ("rythme", "suivante"), [("FREQ=DAILY", LE_14), ("FREQ=DAILY;INTERVAL=7", None)]
)
async def test_apres_fin_part_de_l_echeance(
    hass: HomeAssistant,
    manager: KanbanManager,
    freezer: FrozenDateTimeFactory,
    rythme: str,
    suivante: date | None,
) -> None:
    """CA12 (R1) : la période part de l'échéance de la carte retirée."""
    regle = await _volets(manager, regle=rythme, base="apres_fin", **A_MINUIT)
    await _aller(hass, freezer, MINUIT_14)
    if suivante is not None:
        assert _resume(manager, regle)[1:] == [(2, suivante.day, False, False)]
    else:
        assert manager.recurrence(regle).attendue_le == date(2026, 12, 20)


async def test_apres_fin_jamais_passee(
    manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA12 : retirée plusieurs jours après, la suivante n'est jamais passée."""
    regle = await _volets(
        manager, regle="FREQ=DAILY;INTERVAL=2", base="apres_fin", **A_MINUIT
    )
    freezer.move_to(_utc("2026-12-18T09:00:00+00:00"))
    await manager.async_faire_naitre_cartes(differer_annonce=False)
    # 13, 15, 17 puis 19 : la première date non passée.
    assert manager.recurrence(regle).attendue_le == date(2026, 12, 19)


async def test_apres_fin_archivee_a_la_main(
    manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA12 : archivée à la main, la période part toujours du jour du geste."""
    regle = await _volets(
        manager, regle="FREQ=DAILY;INTERVAL=7", base="apres_fin", **A_MINUIT
    )
    freezer.move_to(_utc("2026-12-13T23:30:00+00:00"))
    await manager.async_archiver_ticket(_ouvertes(manager, regle)[0].id)
    assert manager.recurrence(regle).attendue_le == date(2026, 12, 21)


async def test_des_que_faite_suivante_tout_de_suite(
    hass: HomeAssistant, manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """5.4 : « dès que la précédente est faite » crée la suivante à l'avance."""
    regle = await _volets(
        manager,
        regle="FREQ=WEEKLY;BYDAY=SU",
        apparition="des_que_faite",
        **A_MINUIT,
    )
    await _aller(hass, freezer, MINUIT_14)
    assert _resume(manager, regle) == [(1, 13, True, True), (2, 20, False, False)]
    await _aller(hass, freezer, MINUIT_15)
    assert len(cartes(manager, regle)) == 2


async def test_regle_illisible_garde_sa_carte(
    hass: HomeAssistant,
    manager: KanbanManager,
    freezer: FrozenDateTimeFactory,
    caplog: pytest.LogCaptureFixture,
) -> None:
    """5.6 : règle illisible : arrêtée avec un avertissement ; sa carte reste."""
    regle = await _volets(manager)
    objet = manager.recurrence(regle)
    manager._recurrences[regle] = dataclasses.replace(objet, regle="FREQ=JAMAIS")
    with caplog.at_level(logging.WARNING):
        await _aller(hass, freezer, MINUIT_14)
    assert "« Fermer les volets » arrêtée" in caplog.text
    assert _resume(manager, regle) == [(1, 13, False, False)]
    assert (manager.recurrence(regle).active, manager.recurrence(regle).version) == (
        False,
        objet.version + 1,
    )
    caplog.clear()
    await _aller(hass, freezer, HUIT_HEURES_14)
    assert "arrêtée" not in caplog.text


# ---------------------------------------------------------------------------
# Le sursis : CA13 et CA14
# ---------------------------------------------------------------------------


async def _pas_encore(manager: KanbanManager, regle: str) -> str:
    """Faite par l'enfant le 13, refusée le 14 à 07:50."""
    carte = cartes(manager, regle)[0]
    await manager.async_verifier_coup_de_main(
        carte.id, decision="pas_encore", origine=origine_parent()
    )
    return str(carte.id)


async def _sortie_de_fait(manager: KanbanManager, regle: str) -> str:
    carte = cartes(manager, regle)[0]
    await manager.async_modifier_ticket(carte.id, statut="en_cours")
    return str(carte.id)


async def _desarchivage(manager: KanbanManager, regle: str) -> str:
    """La carte retirée à minuit est remise sur le tableau."""
    carte = cartes(manager, regle)[0]
    assert carte.retiree is True
    await manager.async_archiver_ticket(carte.id, archive=False)
    return str(carte.id)


async def _echeance_avancee(manager: KanbanManager, regle: str) -> str:
    carte = cartes(manager, regle)[0]
    await manager.async_modifier_ticket(carte.id, echeance=Echeance(date=LE_13))
    return str(carte.id)


GESTES: dict[str, Any] = {
    "pas_encore": _pas_encore,
    "sortie_de_fait": _sortie_de_fait,
    "desarchivage": _desarchivage,
    "echeance_avancee": _echeance_avancee,
}


@pytest.mark.parametrize("geste", sorted(GESTES))
@pytest.mark.parametrize("passage", ["huit_heures", "redemarrage", "modification"])
async def test_sursis_jusqu_au_minuit_suivant(
    hass: HomeAssistant,
    entree: MockConfigEntry,
    manager: KanbanManager,
    freezer: FrozenDateTimeFactory,
    geste: str,
    passage: str,
) -> None:
    """CA13 : une carte rouverte après son jour survit aux passages du jour et à
    une modification de la règle, puis part au minuit suivant."""
    regle = await _volets(
        manager,
        regle="FREQ=WEEKLY;BYDAY=SU",
        qui={"mode": "tour_de_role", "membres": ["enfant_1"]},
    )
    carte = cartes(manager, regle)[0]
    if geste == "echeance_avancee":
        await manager.async_modifier_ticket(carte.id, echeance=Echeance(date=LE_15))
    elif geste != "desarchivage":
        await soumettre(manager, "enfant_1", geste == "pas_encore")
        await finir(manager, carte.id, origine_enfant("enfant_1"))
    await _aller(hass, freezer, MINUIT_14)
    freezer.move_to(_utc("2026-12-14T06:50:00+00:00"))
    ident = await GESTES[geste](manager, regle)
    rouverte = manager.ticket(ident)
    assert (rouverte.sursis_le, rouverte.retiree) == (LE_14, False)

    if passage == "huit_heures":
        await _aller(hass, freezer, HUIT_HEURES_14)
    elif passage == "redemarrage":
        freezer.move_to(_utc("2026-12-14T10:00:00+00:00"))
        manager = await recharger(hass, entree)
    else:
        await manager.async_modifier_recurrence(
            regle, modele={**VOLETS["modele"], "titre": "Fermer tous les volets"}
        )
    # Un autre changement du ticket ne prolonge ni n'annule le sursis.
    await manager.async_modifier_ticket(ident, titre="Volets du salon")
    assert manager.ticket(ident).archive_le is None
    assert manager.ticket(ident).sursis_le == LE_14

    await _aller(hass, freezer, MINUIT_15)
    partie = manager.ticket(ident)
    assert (partie.retiree, partie.sursis_le) == (True, None)
    assert partie.archive_le == _utc(MINUIT_15)


async def test_titre_d_une_carte_en_retard_sans_sursis(
    manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """5.3 : changer le titre d'une carte déjà en retard ne donne pas de sursis ;
    repousser son échéance à un jour à venir l'efface."""
    regle = await _volets(manager, si_depassee="garder")
    freezer.move_to(_utc("2026-12-14T09:00:00+00:00"))
    carte = _ouvertes(manager, regle)[0]
    await manager.async_modifier_ticket(carte.id, titre="Volets du salon")
    assert manager.ticket(carte.id).sursis_le is None
    await manager.async_modifier_ticket(carte.id, statut="fait")
    await manager.async_modifier_ticket(carte.id, statut="a_faire")
    assert manager.ticket(carte.id).sursis_le == LE_14
    await manager.async_modifier_ticket(carte.id, echeance=Echeance(date=LE_15))
    assert manager.ticket(carte.id).sursis_le is None


async def test_rattachement_d_un_ticket_en_retard(
    hass: HomeAssistant, manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA13 : un ticket déjà en retard, rattaché à une règle, a un sursis du jour."""
    ticket = await manager.async_creer_ticket(
        "Fermer les volets", "maison", echeance=Echeance(date=LE_13)
    )
    freezer.move_to(_utc("2026-12-14T06:00:00+00:00"))
    assert manager.ticket(ticket.id).sursis_le is None
    regle = await _volets(manager, ticket_id=ticket.id, debut="2026-12-14")
    assert cartes(manager, regle)[0].id == ticket.id
    rattache = manager.ticket(ticket.id)
    assert (rattache.echeance, rattache.sursis_le) == (Echeance(date=LE_13), LE_14)
    await _aller(hass, freezer, HUIT_HEURES_14)
    assert manager.ticket(ticket.id).archive_le is None
    await _aller(hass, freezer, MINUIT_15)
    assert manager.ticket(ticket.id).retiree is True


async def test_ancienne_carte_rouverte(
    hass: HomeAssistant, manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA14 : retirer une ancienne carte ne fait ni avancer la règle, ni toucher
    la carte suivante."""
    regle = await _volets(manager, **A_MINUIT)
    await _aller(hass, freezer, MINUIT_14)
    await _aller(hass, freezer, HUIT_HEURES_14)
    ancienne, courante = cartes(manager, regle)
    await manager.async_archiver_ticket(ancienne.id, archive=False)
    # La carte n° 2 est repoussée : seule l'ancienne est dépassée le 15.
    await manager.async_modifier_ticket(
        courante.id, echeance=Echeance(date=date(2026, 12, 18))
    )
    avant = (manager.recurrence(regle), manager.ticket(courante.id))
    await _aller(hass, freezer, MINUIT_15)
    assert manager.ticket(ancienne.id).retiree is True
    assert (manager.recurrence(regle), manager.ticket(courante.id)) == avant
    assert len(cartes(manager, regle)) == 2


async def test_deux_cartes_retirees_une_suivante(
    hass: HomeAssistant, manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA14 : l'ancienne et la dernière partent ensemble ; une seule suivante."""
    regle = await _volets(manager, **A_MINUIT)
    await _aller(hass, freezer, MINUIT_14)
    await manager.async_archiver_ticket(cartes(manager, regle)[0].id, archive=False)
    await _aller(hass, freezer, HUIT_HEURES_14)
    recues = _ecouter(manager)
    await _aller(hass, freezer, MINUIT_15)
    assert len(recues) == 1
    assert _resume(manager, regle) == [
        (1, 13, True, True),
        (2, 14, True, True),
        (3, 15, False, False),
    ]


# ---------------------------------------------------------------------------
# L'arrêt de HA : CA15 et CA16
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("redemarrage", "cartes_attendues", "attendue"),
    [
        # Avant 17:30 : la carte du 17 est attendue.
        ("2026-12-17T09:00:00+00:00", [(1, 13, True, True)], date(2026, 12, 17)),
        # Entre 17:30 et 20:00 : elle naît au démarrage.
        (
            "2026-12-17T17:00:00+00:00",
            [(1, 13, True, True), (2, 17, False, False)],
            None,
        ),
    ],
)
async def test_arret_de_plusieurs_jours(
    hass: HomeAssistant,
    entree: MockConfigEntry,
    freezer: FrozenDateTimeFactory,
    redemarrage: str,
    cartes_attendues: list[Any],
    attendue: date | None,
) -> None:
    """CA15 : le démarrage retire la carte et prépare une seule carte."""
    regle = await _volets(entree.runtime_data)
    freezer.move_to(_utc(redemarrage))
    manager = await recharger(hass, entree)
    assert _resume(manager, regle) == cartes_attendues
    assert manager.recurrence(regle).attendue_le == attendue


@pytest.mark.parametrize(
    ("option", "numeros"),
    [
        ("retirer", [(1, 13, False, False), (2, 17, False, False)]),
        ("garder", [(1, 13, False, False), (2, 14, False, False)]),
    ],
)
async def test_attendue_manquee(
    hass: HomeAssistant,
    entree: MockConfigEntry,
    freezer: FrozenDateTimeFactory,
    option: str,
    numeros: list[Any],
) -> None:
    """CA16 : avec « retirer », la carte attendue le 14 ne naît pas en retard, sans
    numéro ni tour consommé ; avec « garder », elle naît en retard, comme avant."""
    regle = await _volets(entree.runtime_data, si_depassee=option, **A_MINUIT)
    await finir(entree.runtime_data, cartes(entree.runtime_data, regle)[0].id)
    assert entree.runtime_data.recurrence(regle).attendue_le == LE_14
    freezer.move_to(_utc("2026-12-17T09:00:00+00:00"))
    manager = await recharger(hass, entree)
    assert _resume(manager, regle) == numeros
    assert cartes(manager, regle)[1].assignes == ("enfant_1",)


async def test_attendue_manquee_recalee(
    hass: HomeAssistant, entree: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> None:
    """CA16 : la nouvelle date est attendue si elle est à venir ; rien n'est créé."""
    manager = entree.runtime_data
    regle = await _volets(manager, regle="FREQ=WEEKLY;BYDAY=SU,TU")
    await finir(manager, cartes(manager, regle)[0].id)
    assert manager.recurrence(regle).attendue_le == LE_15
    freezer.move_to(_utc("2026-12-17T09:00:00+00:00"))
    manager = await recharger(hass, entree)
    objet = manager.recurrence(regle)
    assert (objet.attendue_le, objet.derniere_occurrence) == (date(2026, 12, 20), 1)
    assert len(cartes(manager, regle)) == 1


async def test_attendue_manquee_fin_depassee(
    hass: HomeAssistant, entree: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> None:
    """CA16 : fin dépassée pendant l'arrêt : la règle est terminée, sans carte."""
    manager = entree.runtime_data
    regle = await _volets(manager, fin={"type": "le", "date": "2026-12-15"})
    await finir(manager, cartes(manager, regle)[0].id)
    freezer.move_to(_utc("2026-12-17T09:00:00+00:00"))
    manager = await recharger(hass, entree)
    objet = manager.recurrence(regle)
    assert (objet.active, objet.attendue_le) == (False, None)
    assert objet.terminee_le is not None
    assert len(cartes(manager, regle)) == 1


async def test_attendue_manquee_regle_illisible(
    manager: KanbanManager,
    freezer: FrozenDateTimeFactory,
    caplog: pytest.LogCaptureFixture,
) -> None:
    """5.6 : une règle illisible qui attend est arrêtée, avec un avertissement."""
    regle = await _volets(manager)
    await finir(manager, cartes(manager, regle)[0].id)
    manager._recurrences[regle] = dataclasses.replace(
        manager.recurrence(regle), regle="FREQ=JAMAIS"
    )
    freezer.move_to(_utc("2026-12-17T09:00:00+00:00"))
    await manager.async_faire_naitre_cartes(differer_annonce=False)
    assert "« Fermer les volets » arrêtée" in caplog.text
    assert manager.recurrence(regle).active is False


async def test_modifier_une_attendue_manquee(
    manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """5.5 : passer à « retirer » pendant qu'une date attendue est passée la recale."""
    regle = await _volets(manager, si_depassee="garder", **A_MINUIT)
    await finir(manager, cartes(manager, regle)[0].id)
    version = manager.recurrence(regle).version
    freezer.move_to(_utc("2026-12-17T09:00:00+00:00"))
    await manager.async_modifier_recurrence(regle, si_depassee="retirer")
    assert _resume(manager, regle) == [(1, 13, False, False), (2, 17, False, False)]
    assert manager.recurrence(regle).version == version + 1


# ---------------------------------------------------------------------------
# Les réglages : CA17 à CA19
# ---------------------------------------------------------------------------


async def test_activer_l_option_sur_une_carte_depassee(
    manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA17 (Q5) : retrait et suivante dans l'écriture, une version de plus."""
    regle = await _volets(manager, si_depassee="garder", **A_MINUIT)
    freezer.move_to(_utc("2026-12-14T09:00:00+00:00"))
    version = manager.recurrence(regle).version
    recues = _ecouter(manager)
    origine = origine_parent()
    objet = await manager.async_modifier_recurrence(
        regle, si_depassee="retirer", origine=origine
    )
    assert (objet.version, objet.si_depassee) == (version + 1, SiDepassee.RETIRER)
    assert _resume(manager, regle) == [(1, 13, True, True), (2, 14, False, False)]
    # Un geste : l'annonce n'est pas différée, et l'acteur est le parent.
    assert _ouvertes(manager, regle)[0].annonce_differee is False
    (publication,) = recues
    assert publication.origine is origine
    regles = [
        c for c in publication.changements if c.collection is Collection.RECURRENCE
    ]
    assert len(regles) == 1


async def test_activer_l_option_carte_du_jour(manager: KanbanManager) -> None:
    """CA17 : la carte du jour n'est pas dépassée : elle reste."""
    regle = await _volets(manager, si_depassee="garder")
    await manager.async_modifier_recurrence(regle, si_depassee="retirer")
    assert _resume(manager, regle) == [(1, 13, False, False)]


async def test_recalculer_passe_d_abord(
    manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """5.6 : recalée sur une date à venir, la carte reste."""
    regle = await _volets(manager, si_depassee="garder", **A_MINUIT)
    freezer.move_to(_utc("2026-12-14T09:00:00+00:00"))
    await manager.async_modifier_recurrence(
        regle,
        recalculer_carte_ouverte=True,
        regle="FREQ=WEEKLY;BYDAY=WE",
        si_depassee="retirer",
    )
    assert _resume(manager, regle) == [(1, 16, False, False)]


async def test_recalculer_qui_seul_retire(
    manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """5.6 : recalculer sans changer la date laisse la carte dépassée : retirée."""
    regle = await _volets(manager, si_depassee="garder", **A_MINUIT)
    freezer.move_to(_utc("2026-12-14T09:00:00+00:00"))
    version = manager.recurrence(regle).version
    objet = await manager.async_modifier_recurrence(
        regle,
        recalculer_carte_ouverte=True,
        qui={"mode": "tour_de_role", "membres": ["enfant_2"]},
        si_depassee="retirer",
    )
    assert objet.version == version + 1
    retiree, suivante = cartes(manager, regle)
    assert (retiree.retiree, retiree.assignes) == (True, ("parent_a",))
    assert (suivante.occurrence, suivante.assignes) == (2, ("enfant_2",))


async def test_regle_arretee_garde_sa_carte(
    hass: HomeAssistant, manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA18 : arrêtée, la carte reste ; reprise, elle part et la suivante naît."""
    regle = await _volets(manager, si_depassee="garder", **A_MINUIT)
    await manager.async_activer_recurrence(regle, False)
    await manager.async_modifier_recurrence(regle, si_depassee="retirer")
    await _aller(hass, freezer, MINUIT_14)
    assert _resume(manager, regle) == [(1, 13, False, False)]
    version = manager.recurrence(regle).version
    recues = _ecouter(manager)
    objet = await manager.async_activer_recurrence(regle, True)
    assert (objet.active, objet.version) == (True, version + 1)
    assert len(recues) == 1
    assert _resume(manager, regle) == [(1, 13, True, True), (2, 14, False, False)]


@pytest.mark.parametrize(
    "fin",
    [{"type": "le", "date": "2026-12-13"}, {"type": "apres", "nombre": 1}],
)
async def test_reprise_refusee_fin_atteinte(
    hass: HomeAssistant,
    manager: KanbanManager,
    freezer: FrozenDateTimeFactory,
    fin: dict[str, Any],
) -> None:
    """CA18 : fin atteinte : reprise refusée, rien n'est écrit."""
    regle = await _volets(manager, fin=fin)
    await manager.async_activer_recurrence(regle, False)
    await _aller(hass, freezer, MINUIT_14)
    avant = copy.deepcopy(manager._serialiser())
    recues = _ecouter(manager)
    with pytest.raises(ConflitEtat):
        await manager.async_activer_recurrence(regle, True)
    assert manager._serialiser() == avant
    assert recues == []


async def test_reprise_garde_une_ancienne_carte_du_jour(
    hass: HomeAssistant, manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA14, CA18 : à la reprise, seule l'ancienne carte dépassée part ; la carte
    courante, pas dépassée, reste et la règle ne prépare rien."""
    regle = await _volets(manager, **A_MINUIT)
    await _aller(hass, freezer, MINUIT_14)
    await manager.async_archiver_ticket(cartes(manager, regle)[0].id, archive=False)
    await manager.async_modifier_ticket(
        cartes(manager, regle)[1].id, echeance=Echeance(date=LE_15)
    )
    await manager.async_activer_recurrence(regle, False)
    await _aller(hass, freezer, MINUIT_15)
    assert len(_ouvertes(manager, regle)) == 2
    await manager.async_activer_recurrence(regle, True)
    assert _resume(manager, regle) == [(1, 13, True, True), (2, 15, False, False)]


async def test_regle_terminee_carte_rouverte(
    hass: HomeAssistant, manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """5.6 : règle terminée : la carte rouverte part au minuit suivant, et la
    règle reste terminée, à la même version."""
    regle = await _volets(manager, fin={"type": "apres", "nombre": 1})
    await _aller(hass, freezer, MINUIT_14)
    await manager.async_archiver_ticket(cartes(manager, regle)[0].id, archive=False)
    avant = manager.recurrence(regle)
    await _aller(hass, freezer, HUIT_HEURES_14)
    assert len(_ouvertes(manager, regle)) == 1
    await _aller(hass, freezer, MINUIT_15)
    assert _resume(manager, regle) == [(1, 13, True, True)]
    assert manager.recurrence(regle) == avant


async def test_regle_supprimee(
    hass: HomeAssistant, manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA19 : supprimer la règle détache sa carte, qui n'est plus jamais retirée."""
    regle = await _volets(manager)
    carte = cartes(manager, regle)[0].id
    await manager.async_supprimer_recurrence(regle)
    await _aller(hass, freezer, MINUIT_14)
    await _aller(hass, freezer, MINUIT_15)
    ticket = manager.ticket(carte)
    assert (ticket.archive_le, ticket.recurrence_id) == (None, None)


async def test_suppression_garde_la_marque(
    hass: HomeAssistant, manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """5.1 : la marque d'une carte retirée survit à la suppression de la règle."""
    regle = await _volets(manager)
    carte = cartes(manager, regle)[0].id
    await _aller(hass, freezer, MINUIT_14)
    await manager.async_supprimer_recurrence(regle)
    assert manager.ticket(carte).retiree is True


async def test_suppression_efface_le_sursis(
    manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """5.1 : une carte détachée devient un ticket ordinaire, sans sursis."""
    regle = await _volets(manager)
    carte = cartes(manager, regle)[0].id
    freezer.move_to(_utc("2026-12-14T09:00:00+00:00"))
    await finir(manager, carte)
    await manager.async_modifier_ticket(carte, statut="a_faire")
    assert manager.ticket(carte).sursis_le == LE_14
    await manager.async_supprimer_recurrence(regle)
    assert manager.ticket(carte).sursis_le is None


async def test_reprise_apres_fin_part_de_l_echeance(
    manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA18, R1 : la fin est contrôlée depuis l'échéance de la carte retirée (le 13
    plus 2 jours : le 15, dernier jour), et non depuis le jour de la reprise."""
    regle = await _volets(
        manager,
        regle="FREQ=DAILY;INTERVAL=2",
        base="apres_fin",
        fin={"type": "le", "date": "2026-12-15"},
        **A_MINUIT,
    )
    await manager.async_activer_recurrence(regle, False)
    freezer.move_to(_utc("2026-12-14T09:00:00+00:00"))
    objet = await manager.async_activer_recurrence(regle, True)
    assert (objet.active, objet.attendue_le) == (True, LE_15)
    assert _resume(manager, regle) == [(1, 13, True, True)]


# ---------------------------------------------------------------------------
# L'aperçu : les dates que l'enregistrement donnera (5.10)
# ---------------------------------------------------------------------------


def _apercu(
    manager: KanbanManager, regle_id: str, *, recalculer: bool = False, **brouillon: Any
) -> list[str]:
    """Dates de l'aperçu d'un brouillon d'édition de la règle."""
    objet = manager.recurrence(regle_id)
    resultat = manager.apercu_recurrence(
        recurrence_id=regle_id,
        brouillon={
            "regle": objet.regle,
            "base": objet.base,
            "qui": objet.qui.as_dict(),
            "heure": objet.modele.heure,
            **brouillon,
        },
        recalculer=recalculer,
    )
    return [str(o["date"]) for o in resultat["prochaines"]]


def _prochaine(manager: KanbanManager, regle: str) -> str:
    """Date de la carte ouverte, ou date attendue."""
    attendue = manager.recurrence(regle).attendue_le
    if attendue is not None:
        return attendue.isoformat()
    return str(_ouvertes(manager, regle)[-1].echeance.date.isoformat())


CHAQUE_JOUR = {"regle": "FREQ=DAILY"}
EN_7_JOURS = {"regle": "FREQ=DAILY;INTERVAL=7"}
DIMANCHES = {"regle": "FREQ=WEEKLY;BYDAY=SU"}
APRES_FIN = {"base": "apres_fin"}
QUI_SEUL = {"qui": {"mode": "tour_de_role", "membres": ["enfant_2"]}}


@pytest.mark.parametrize(
    ("depart", "changements", "recalculer", "dates"),
    [
        ({**CHAQUE_JOUR, **APRES_FIN}, {}, False, ["14", "15", "16"]),
        ({**EN_7_JOURS, **APRES_FIN}, {}, False, ["20", "27"]),
        # « Qui » seul : le recalcul ne change pas la date, la carte est retirée.
        ({**CHAQUE_JOUR, **APRES_FIN}, QUI_SEUL, True, ["14", "15", "16"]),
        # La base change, sans recalcul.
        (CHAQUE_JOUR, APRES_FIN, False, ["14", "15", "16"]),
        # Dates fixes : les dates ne dépendent pas de l'échéance.
        (CHAQUE_JOUR, {}, False, ["14", "15", "16"]),
        (DIMANCHES, {}, False, ["20", "27"]),
    ],
)
async def test_apercu_comme_l_enregistrement(
    manager: KanbanManager,
    freezer: FrozenDateTimeFactory,
    depart: dict[str, Any],
    changements: dict[str, Any],
    recalculer: bool,
    dates: list[str],
) -> None:
    """5.10 : carte en retard qui sera retirée : l'aperçu donne la vraie suite."""
    regle = await _volets(manager, si_depassee="garder", **depart, **A_MINUIT)
    freezer.move_to(_utc("2026-12-14T09:00:00+00:00"))
    prevues = _apercu(
        manager, regle, recalculer=recalculer, si_depassee="retirer", **changements
    )
    assert prevues[: len(dates)] == [f"2026-12-{j}" for j in dates]
    await manager.async_modifier_recurrence(
        regle,
        recalculer_carte_ouverte=recalculer,
        si_depassee="retirer",
        **changements,
    )
    assert cartes(manager, regle)[0].retiree is True
    assert _prochaine(manager, regle) == prevues[0]


async def test_apercu_carte_qui_reste(
    manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """5.10 : carte gardée, recalée ou en sursis : supposée finie aujourd'hui."""
    regle = await _volets(
        manager, si_depassee="garder", regle="FREQ=DAILY", **APRES_FIN, **A_MINUIT
    )
    freezer.move_to(_utc("2026-12-14T09:00:00+00:00"))
    assert _apercu(manager, regle, si_depassee="garder")[0] == "2026-12-15"
    assert _apercu(manager, regle)[0] == "2026-12-15"
    # Nouveau rythme, recalcul coché : la carte passe au 14, elle reste.
    deux_jours = {"regle": "FREQ=DAILY;INTERVAL=2", "si_depassee": "retirer"}
    assert _apercu(manager, regle, recalculer=True, **deux_jours)[0] == "2026-12-16"
    assert _apercu(manager, regle, **deux_jours)[0] == "2026-12-15"
    # Rouverte aujourd'hui : elle reste jusqu'à minuit.
    carte = cartes(manager, regle)[0].id
    await manager.async_modifier_ticket(carte, echeance=Echeance(date=LE_15))
    await manager.async_modifier_ticket(carte, echeance=Echeance(date=LE_13))
    assert manager.ticket(carte).sursis_le == LE_14
    assert _apercu(manager, regle, si_depassee="retirer")[0] == "2026-12-15"


# ---------------------------------------------------------------------------
# Le travail planifié : CA20 et CA22
# ---------------------------------------------------------------------------


async def test_passages_de_suite(
    hass: HomeAssistant,
    entree: MockConfigEntry,
    freezer: FrozenDateTimeFactory,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """CA20 : minuit, 08:00 et le démarrage : un retrait, une naissance, une
    publication et une sauvegarde pour les deux ; ni relance, ni annonce."""
    manager: KanbanManager = entree.runtime_data
    regle = await _volets(manager, **A_MINUIT)
    autre = await _volets(manager, **A_MINUIT)
    # En attente, à relancer le 14 : retirée à minuit, elle n'est pas relancée.
    carte = cartes(manager, regle)[0].id
    await manager.async_modifier_ticket(
        carte,
        statut="en_attente",
        attente={"motif": "Panne", "relance_le": "2026-12-14"},
    )
    sauvegardes: list[None] = []
    sauver = manager._async_sauver

    async def compter() -> None:
        sauvegardes.append(None)
        await sauver()

    monkeypatch.setattr(manager, "_async_sauver", compter)
    recues = _ecouter(manager)
    archives = async_capture_events(hass, EVENEMENT_ARCHIVE)
    await _aller(hass, freezer, MINUIT_14)
    assert (len(recues), len(sauvegardes)) == (1, 1)
    await _aller(hass, freezer, HUIT_HEURES_14)
    # 08:00 : l'annonce des deux cartes nées, rien d'autre.
    assert (len(recues), len(sauvegardes)) == (2, 2)
    assert {c.action for c in recues[1].changements} == {Action.MODIFIE}
    assert manager.ticket(carte).attente.relance_faite is False
    manager = await recharger(hass, entree)
    for ident in (regle, autre):
        assert _resume(manager, ident) == [(1, 13, True, True), (2, 14, False, False)]
    assert len(archives) == 2
    # Retrait par le système.
    assert {e.data["acteur"]["systeme"] for e in archives} == {True}


async def test_retiree_avant_son_annonce(
    hass: HomeAssistant, entree: MockConfigEntry, freezer: FrozenDateTimeFactory
) -> None:
    """CA20 : HA s'arrête après la naissance de minuit et redémarre le lendemain :
    la carte retirée n'est plus à annoncer, et 08:00 ne la touche pas."""
    manager: KanbanManager = entree.runtime_data
    regle = await _volets(manager, **A_MINUIT)
    await _aller(hass, freezer, MINUIT_14)
    nee = _ouvertes(manager, regle)[0]
    assert nee.annonce_differee is True
    assert await hass.config_entries.async_unload(entree.entry_id)
    freezer.move_to(_utc("2026-12-15T05:00:00+00:00"))
    assert await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done(wait_background_tasks=True)
    manager = entree.runtime_data
    retiree = manager.ticket(nee.id)
    assert (retiree.retiree, retiree.annonce_differee) == (True, False)
    recues = _ecouter(manager)
    await _aller(hass, freezer, "2026-12-15T07:00:00+00:00")
    # 08:00 : seule la carte du 15 est annoncée.
    assert [c.id for p in recues for c in p.changements] == [
        _ouvertes(manager, regle)[0].id
    ]


async def test_rien_a_faire_rien_d_ecrit(manager: KanbanManager) -> None:
    """CA20 : sans carte dépassée, ni publication ni sauvegarde."""
    await _volets(manager)
    recues = _ecouter(manager)
    assert await manager.async_faire_naitre_cartes(differer_annonce=True) == []
    assert recues == []


@pytest.mark.parametrize(
    ("samedi_10h", "veille_2359", "minuit", "samedi"),
    [
        # Passage à l'heure d'été le 29/03 (UTC+1 avant minuit).
        (
            "2026-03-28T09:00:00+00:00",
            "2026-03-28T22:59:00+00:00",
            "2026-03-28T23:00:00+00:00",
            date(2026, 3, 28),
        ),
        # Retour à l'heure d'hiver le 25/10 (UTC+2 à minuit).
        (
            "2026-10-24T08:00:00+00:00",
            "2026-10-24T21:59:00+00:00",
            "2026-10-24T22:00:00+00:00",
            date(2026, 10, 24),
        ),
    ],
)
async def test_changement_d_heure(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    freezer: FrozenDateTimeFactory,
    samedi_10h: str,
    veille_2359: str,
    minuit: str,
    samedi: date,
) -> None:
    """CA22 : le jour est celui du fuseau de HA, jours de changement d'heure compris."""
    entree = await _charger(hass, freezer, "Europe/Paris", samedi_10h)
    manager: KanbanManager = entree.runtime_data
    regle = await _volets(manager, debut=samedi.isoformat(), **A_MINUIT)
    await _aller(hass, freezer, veille_2359)
    assert _resume(manager, regle) == [(1, samedi.day, False, False)]
    await _aller(hass, freezer, minuit)
    assert _resume(manager, regle) == [
        (1, samedi.day, True, True),
        (2, samedi.day + 1, False, False),
    ]


async def test_minuit_inexistant(
    hass: HomeAssistant, hass_storage: dict[str, Any], freezer: FrozenDateTimeFactory
) -> None:
    """CA22 : à Santiago, le 6/9/2026 n'a pas de minuit : retrait à 08:00."""
    entree = await _charger(
        hass, freezer, "America/Santiago", "2026-09-05T14:00:00+00:00"
    )
    manager: KanbanManager = entree.runtime_data
    regle = await _volets(manager, debut="2026-09-05", **A_MINUIT)
    for instant in (
        "2026-09-06T03:59:00+00:00",
        "2026-09-06T04:00:00+00:00",
        "2026-09-06T10:59:00+00:00",
    ):
        await _aller(hass, freezer, instant)
        assert _resume(manager, regle) == [(1, 5, False, False)]
    await _aller(hass, freezer, "2026-09-06T11:00:00+00:00")
    assert _resume(manager, regle) == [(1, 5, True, True), (2, 6, False, False)]
