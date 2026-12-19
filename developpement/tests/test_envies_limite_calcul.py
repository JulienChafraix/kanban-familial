"""Envies du jour et limite effective (lot P3-k), calculs purs.

CA1 : la limite de l'enfant l'emporte ; CA10 à CA12 : ce qui garde ou libère
une place ; CA15 et CA16 : le jour est celui de Home Assistant.
"""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
import random
from typing import Any
from zoneinfo import ZoneInfo

import pytest

from custom_components.kanban_familial import etoiles
from custom_components.kanban_familial.const import (
    CauseMouvement,
    Role,
    Statut,
    TypeMouvement,
)
from custom_components.kanban_familial.models import (
    Membre,
    MouvementEtoiles,
    Reglages,
    Ticket,
)

PARIS = ZoneInfo("Europe/Paris")
MIDI = datetime(2026, 12, 2, 12, 0, tzinfo=PARIS)


def _m(
    type_: TypeMouvement, le: datetime, ticket: str, membre: str = "enfant_1"
) -> MouvementEtoiles:
    return MouvementEtoiles(
        id=f"{type_}-{ticket}-{le.isoformat()}",
        membre=membre,
        type=type_,
        ticket_id=ticket,
        cause=CauseMouvement.ENVIE
        if type_ is TypeMouvement.RESERVATION
        else CauseMouvement.ECARTEE,
        le=le.astimezone(UTC),
    )


def _demande(le: datetime, ticket: str = "a", membre: str = "enfant_1") -> Any:
    return _m(TypeMouvement.RESERVATION, le, ticket, membre)


def _ticket(
    ident: str, statut: Statut = Statut.IDEE, *, archive: bool = False
) -> Ticket:
    horodatage = MIDI.isoformat()
    return Ticket.from_dict(
        {
            "id": ident,
            "titre": "Une envie",
            "projet": "quotidien",
            "statut": statut.value,
            "assignes": ["enfant_1"],
            "ordre": 1.0,
            "cree_le": horodatage,
            "maj_le": horodatage,
            "archive_le": horodatage if archive else None,
            "fait_le": horodatage if statut is Statut.FAIT else None,
        }
    )


def _compter(
    journal: list[MouvementEtoiles], *tickets: Ticket, quand: datetime = MIDI
) -> int:
    """Compte du jour ; le même que le journal soit réputé ordonné ou non."""
    par_id = {t.id: t for t in tickets}
    entier, court = (
        etoiles.envies_du_jour(journal, par_id, "enfant_1", quand, ordonne=ordonne)
        for ordonne in (False, True)
    )
    assert entier == court
    return entier


# ---------------------------------------------------------------------------
# Limite effective (CA1)
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("famille", "enfant", "attendue"),
    [
        ("aucune", "famille", "aucune"),
        (2, "famille", 2),
        ("aucune", "aucune", "aucune"),
        (2, "aucune", "aucune"),
        ("aucune", 1, 1),
        (2, 1, 1),
        (2, 5, 5),
    ],
)
def test_limite_effective(
    famille: int | str, enfant: int | str, attendue: int | str
) -> None:
    """CA1 : la valeur de l'enfant l'emporte, plus large ou plus stricte."""
    membre = Membre(
        id="e",
        prenom="Enfant 1",
        role=Role.ENFANT,
        couleur="#0891b2",
        limite_envies_jour=enfant,
    )
    reglages = Reglages(limite_envies_jour=famille)
    assert etoiles.limite_effective(membre, reglages) == attendue


@pytest.mark.parametrize(
    ("faites", "limite", "atteinte"),
    [(0, 1, False), (1, 1, True), (2, 1, True), (50, "aucune", False)],
)
def test_atteinte(faites: int, limite: int | str, atteinte: bool) -> None:
    """CA7, CA13 : atteinte dès que les demandes égalent la limite."""
    assert etoiles.EnviesJour(faites, limite, MIDI).atteinte is atteinte


# ---------------------------------------------------------------------------
# Le tableau 4.2 de l'analyse (CA10 à CA12)
# ---------------------------------------------------------------------------

DEMANDE = _demande(MIDI - timedelta(hours=2))
RENDUE = _m(TypeMouvement.REMBOURSEMENT, MIDI - timedelta(hours=1), "a")
PRISE = _m(TypeMouvement.DEBIT, MIDI - timedelta(hours=1), "a")


@pytest.mark.parametrize(
    ("journal", "tickets", "compte"),
    [
        pytest.param([DEMANDE], [_ticket("a")], 1, id="en attente"),
        pytest.param(
            [DEMANDE, PRISE], [_ticket("a", Statut.A_FAIRE)], 1, id="acceptee"
        ),
        pytest.param(
            [DEMANDE, PRISE],
            [_ticket("a", Statut.A_FAIRE, archive=True)],
            1,
            id="acceptee puis archivee",
        ),
        pytest.param([DEMANDE, PRISE], [], 1, id="acceptee puis supprimee"),
        pytest.param(
            [DEMANDE, PRISE],
            [_ticket("a", archive=True)],
            1,
            id="acceptee, ramenee dans Idees, ecartee",
        ),
        pytest.param([DEMANDE, RENDUE], [_ticket("a", archive=True)], 0, id="refusee"),
        pytest.param([DEMANDE, RENDUE], [], 0, id="supprimee avant reponse"),
        pytest.param([DEMANDE, RENDUE], [_ticket("a")], 1, id="refusee, desarchivee"),
        pytest.param(
            [DEMANDE, RENDUE],
            [_ticket("a", Statut.FAIT, archive=True)],
            1,
            id="refusee, desarchivee, acceptee, archivee",
        ),
    ],
)
def test_place_prise_ou_liberee(
    journal: list[MouvementEtoiles], tickets: list[Ticket], compte: int
) -> None:
    """CA10, CA11 : chaque ligne du tableau."""
    assert _compter(journal, *tickets) == compte


def test_demande_d_hier_refusee_aujourd_hui() -> None:
    """CA15 : seules les réservations d'aujourd'hui comptent."""
    journal = [
        _demande(MIDI - timedelta(days=1), "hier"),
        _m(TypeMouvement.REMBOURSEMENT, MIDI - timedelta(hours=3), "hier"),
        DEMANDE,
    ]
    assert _compter(journal, _ticket("a")) == 1


def test_autres_mouvements_et_autres_enfants() -> None:
    """CA12 : le compte d'un enfant ignore les autres et les autres mouvements."""
    journal = [
        _m(TypeMouvement.GAIN, MIDI, "a"),
        _demande(MIDI, "b", membre="enfant_2"),
        DEMANDE,
        # Le remboursement d'un autre enfant ne libère pas cette place.
        _m(TypeMouvement.REMBOURSEMENT, MIDI, "a", membre="enfant_2"),
    ]
    assert _compter(journal) == 1


# ---------------------------------------------------------------------------
# Le jour (CA15, CA16)
# ---------------------------------------------------------------------------


def test_minuit_coupe_le_compte() -> None:
    """CA15 : 23:59 et 00:00 sont deux jours."""
    minuit = datetime(2026, 12, 3, 0, 0, tzinfo=PARIS)
    veille = minuit - timedelta(minutes=1)
    tickets = (_ticket("a"), _ticket("b"))
    assert _compter([_demande(veille, "a")], *tickets, quand=veille) == 1
    assert _compter([_demande(veille, "a")], *tickets, quand=minuit) == 0
    journal = [_demande(veille, "a"), _demande(minuit, "b")]
    assert _compter(journal, *tickets, quand=minuit) == 1


def test_fuseau_change() -> None:
    """CA16 : le même journal, lu dans un autre fuseau, change de jour."""
    instant = datetime(2026, 12, 2, 23, 30, tzinfo=UTC)
    journal = [_demande(instant)]
    quand = instant + timedelta(hours=1)
    assert _compter(journal, _ticket("a"), quand=quand.astimezone(PARIS)) == 1
    assert _compter(journal, _ticket("a"), quand=quand) == 0


@pytest.mark.parametrize(
    ("zone", "jour", "heures"),
    [
        ("Europe/Paris", (2026, 3, 29), 23),
        ("Europe/Paris", (2026, 10, 25), 25),
        ("Europe/Paris", (2026, 12, 2), 24),
        # Minuit n'existe pas le 8/9/2024 à Santiago (0 h devient 1 h).
        ("America/Santiago", (2024, 9, 8), 23),
        ("America/Santiago", (2024, 9, 7), 24),
    ],
)
def test_jours_de_23_et_25_heures(
    zone: str, jour: tuple[int, int, int], heures: int
) -> None:
    """CA16 : la première et la dernière minute du jour comptent, pas leurs
    voisines ; ``fin_jour`` est l'instant exact du changement de date."""
    fuseau = ZoneInfo(zone)
    midi = datetime(*jour, 12, 0, tzinfo=fuseau)
    fin = etoiles.fin_jour(midi).astimezone(UTC)
    debut = fin - timedelta(hours=heures)
    minute = timedelta(minutes=1)
    assert (debut - minute).astimezone(fuseau).date() < midi.date()
    assert debut.astimezone(fuseau).date() == midi.date()
    assert (fin - minute).astimezone(fuseau).date() == midi.date()
    assert fin.astimezone(fuseau).date() > midi.date()
    instants = (debut - minute, debut, fin - minute, fin)
    journal = [_demande(le, f"t{i}") for i, le in enumerate(instants)]
    assert _compter(journal, *(_ticket(f"t{i}") for i in range(4)), quand=midi) == 2


def test_fin_jour_en_iso() -> None:
    """4.4 : même forme que ``semaine_fin``, avec le décalage du lendemain."""
    assert etoiles.EnviesJour(1, 2, etoiles.fin_jour(MIDI)).as_dict() == {
        "faites": 1,
        "limite": 2,
        "fin": "2026-12-03T00:00:00+01:00",
    }


@pytest.mark.parametrize("graine", range(5))
def test_parcours_court_egal_au_parcours_entier(graine: int) -> None:
    """R7 : sur un journal presque ordonné, s'arrêter tôt ne change rien."""
    hasard = random.Random(graine)
    debut = MIDI - timedelta(days=12)
    journal: list[MouvementEtoiles] = []
    tickets: list[Ticket] = []
    for i in range(320):
        le = debut + timedelta(hours=i)
        if hasard.random() < 0.1:
            le -= timedelta(hours=hasard.randint(1, 20))
        journal.append(_demande(le, f"t{i}"))
        if hasard.random() < 0.3:
            journal.append(_m(TypeMouvement.REMBOURSEMENT, le, f"t{i}"))
        tickets.append(_ticket(f"t{i}", archive=hasard.random() < 0.5))
    suivi = etoiles.OrdreJournal()
    for mouvement in journal:
        suivi.suivre(mouvement)
    assert suivi.ordonne
    assert _compter(journal, *tickets) > 0


def test_horloge_qui_recule() -> None:
    """R7 : un mouvement très antérieur écrit après coup impose le parcours
    entier ; s'arrêter dessus raterait la demande du jour."""
    journal = [DEMANDE, _m(TypeMouvement.GAIN, MIDI - timedelta(days=5), "z")]
    suivi = etoiles.OrdreJournal()
    for mouvement in journal:
        suivi.suivre(mouvement)
    assert not suivi.ordonne
    tickets = {"a": _ticket("a")}
    assert (
        etoiles.envies_du_jour(
            journal, tickets, "enfant_1", MIDI, ordonne=suivi.ordonne
        )
        == 1
    )
