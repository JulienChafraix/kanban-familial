"""Moteur des tâches récurrentes (lot P3-a, recurrence.py), sans hass.

CA3 (dates fixes), CA4 (après avoir été finie), CA5 (qui), CA6 (fin) et
CA15 (fuseau et heure d'été). Le lundi 30/11/2026 sert de référence.
"""

from __future__ import annotations

from datetime import UTC, date, datetime, time
import time as time_module
from typing import Any
from zoneinfo import ZoneInfo

import pytest

from custom_components.kanban_familial import recurrence as moteur
from custom_components.kanban_familial.models import RegleRecurrence

PARIS = ZoneInfo("Europe/Paris")
NEW_YORK = ZoneInfo("America/New_York")


def _regle(
    regle: str = "FREQ=WEEKLY;BYDAY=MO,TH",
    *,
    base: str = "dates_fixes",
    debut: str = "2026-11-30",
    qui: dict[str, Any] | None = None,
    fin: dict[str, Any] | None = None,
    heure: str | None = None,
    groupe: str | None = None,
    **autres: Any,
) -> RegleRecurrence:
    regle_lue = RegleRecurrence.from_dict(
        {
            "id": "r1",
            "regle": regle,
            "base": base,
            "debut": debut,
            "qui": qui or {"mode": "tour_de_role", "membres": ["enfant_1", "enfant_2"]},
            "fin": fin,
            "modele": {
                "titre": "Sortir les poubelles",
                "projet": "quotidien",
                "heure": heure,
                "groupe": groupe,
            },
            "cree_le": "2026-11-28T09:00:00+00:00",
            "maj_le": "2026-11-28T09:00:00+00:00",
            **autres,
        }
    )
    regle_lue.valider()
    return regle_lue


def _a(*args: int, fuseau: ZoneInfo = PARIS) -> datetime:
    return datetime(*args, tzinfo=fuseau)  # type: ignore[misc]


LUNDI_10H = _a(2026, 11, 30, 10, 0)


def _suite(
    regle: RegleRecurrence, nombre: int, maintenant: datetime = LUNDI_10H
) -> list[date]:
    """Première date puis les suivantes (chaque carte finie à temps)."""
    jour = moteur.premiere_date(regle, maintenant)
    assert jour is not None
    dates = [jour]
    for _ in range(nombre - 1):
        jour = moteur.date_suivante(
            regle, ancre=jour, base_apres_fin=jour, maintenant=maintenant
        )
        assert jour is not None
        dates.append(jour)
    return dates


# ---------------------------------------------------------------------------
# RRULE et date passée
# ---------------------------------------------------------------------------


def test_construire_rrule_semaine_commence_le_lundi() -> None:
    """wkst=MO explicite : l'exemple de la RFC 5545 (toutes les 2 semaines)."""
    regles = moteur.construire_rrule(
        "FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,SU", date(1997, 8, 5)
    )
    assert [d.date() for d in regles[:4]] == [
        date(1997, 8, 5),
        date(1997, 8, 10),
        date(1997, 8, 19),
        date(1997, 8, 24),
    ]


def test_construire_rrule_borne_a_20_ans() -> None:
    """La borne de sécurité est le début plus 20 ans."""
    regles = moteur.construire_rrule("FREQ=DAILY", date(2026, 11, 30))
    assert regles[-1] == datetime(2046, 11, 30)
    assert moteur.horizon(date(2026, 11, 30)) == date(2046, 11, 30)


@pytest.mark.parametrize(
    "regle",
    [
        "FREQ=DAILY;INTERVAL=3",
        "FREQ=WEEKLY;INTERVAL=3",
        "FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,TH",
        "FREQ=MONTHLY;INTERVAL=5",
        "FREQ=MONTHLY;INTERVAL=2;BYMONTHDAY=31",
        "FREQ=MONTHLY;BYMONTHDAY=-1",
    ],
)
def test_construire_rrule_depuis_garde_la_phase(regle: str) -> None:
    """Relecture P3-a : le dtstart recalé donne exactement les mêmes dates."""
    debut = date(2019, 1, 31)
    complete = moteur.construire_rrule(regle, debut, date(2040, 1, 1))
    for vers in (
        date(2019, 1, 1),
        date(2019, 3, 1),
        date(2026, 11, 30),
        date(2027, 2, 28),
    ):
        recalee = moteur.construire_rrule(regle, debut, date(2040, 1, 1), depuis=vers)
        depuis = datetime.combine(vers, time(0))
        attendu = [d for d in complete.xafter(depuis, count=8, inc=True)]
        assert list(recalee.xafter(depuis, count=8, inc=True)) == attendu
        assert recalee._dtstart.date() <= vers or recalee._dtstart.date() == debut


def test_recaler_debut() -> None:
    """Un nombre entier de périodes, jamais après la date visée."""
    assert moteur.recaler_debut(
        "FREQ=DAILY;INTERVAL=3", date(2026, 1, 1), date(2026, 1, 8)
    ) == date(2026, 1, 7)
    assert moteur.recaler_debut(
        "FREQ=WEEKLY;INTERVAL=2", date(2026, 11, 23), date(2026, 12, 2)
    ) == date(2026, 11, 23)
    assert moteur.recaler_debut(
        "FREQ=WEEKLY;INTERVAL=2", date(2026, 11, 23), date(2026, 12, 9)
    ) == date(2026, 12, 7)
    assert moteur.recaler_debut(
        "FREQ=MONTHLY;INTERVAL=5", date(2026, 1, 31), date(2026, 12, 2)
    ) == date(2026, 11, 1)
    assert moteur.recaler_debut(
        "FREQ=MONTHLY", date(2026, 11, 30), date(2026, 11, 2)
    ) == date(2026, 11, 30)


@pytest.mark.parametrize(
    "regle", ["FREQ=DAILY", "FREQ=WEEKLY;BYDAY=MO,TH", "FREQ=MONTHLY;BYMONTHDAY=-1"]
)
def test_debut_tres_ancien_reste_rapide(regle: str) -> None:
    """Relecture P3-a : un début en l'an 1 ne fait pas parcourir 2 000 ans.

    Avant, ``after`` énumérait chaque date depuis ``dtstart`` (7 s par appel
    pour FREQ=DAILY). Une règle déjà stockée avec un tel début reste
    rapide : on compte les dates produites par dateutil.
    """
    ancienne = _regle(regle, debut="0001-01-01")
    produites = 0
    origine = moteur.rrule._iter

    def compter(self: Any) -> Any:
        nonlocal produites
        for instant in origine(self):
            produites += 1
            yield instant

    debut = time_module.perf_counter()
    with pytest.MonkeyPatch.context() as patch:
        patch.setattr(moteur.rrule, "_iter", compter)
        premiere = moteur.premiere_date(ancienne, LUNDI_10H)
        suivante = moteur.date_suivante(
            ancienne,
            ancre=date(2026, 11, 30),
            base_apres_fin=date(2026, 11, 30),
            maintenant=LUNDI_10H,
        )
        apercu = moteur.apercu(
            ancienne,
            actifs={"enfant_1", "enfant_2"},
            ancre_date=date(2026, 11, 30),
            ancre_membre="enfant_1",
            prochain_numero=2,
            maintenant=LUNDI_10H,
            inclure_premiere=False,
            nombre=5,
        )
    assert time_module.perf_counter() - debut < 1
    assert produites < 200
    assert premiere is not None and premiere >= date(2026, 11, 30)
    assert suivante is not None and suivante > date(2026, 11, 30)
    assert len(apercu) == 5


def test_debut_ancien_dates_justes() -> None:
    """Une règle de 2001 donne les mêmes dates qu'une règle en phase de 2026."""
    ancienne = _regle("FREQ=WEEKLY;INTERVAL=2;BYDAY=MO", debut="2001-01-08")
    recente = _regle("FREQ=WEEKLY;INTERVAL=2;BYDAY=MO", debut="2026-11-23")
    # Le 8/1/2001 et le 23/11/2026 sont des lundis séparés d'un nombre pair
    # de semaines : même phase.
    assert (date(2026, 11, 23) - date(2001, 1, 8)).days % 14 == 0
    assert (
        _suite(ancienne, 4)
        == _suite(recente, 4)
        == [
            date(2026, 12, 7),
            date(2026, 12, 21),
            date(2027, 1, 4),
            date(2027, 1, 18),
        ]
    )


def test_bornes_saisie() -> None:
    """D'un an avant à 5 ans après ; le 29 février recule au 28."""
    assert moteur.bornes_saisie(date(2026, 11, 30)) == (
        date(2025, 11, 30),
        date(2031, 11, 30),
    )
    assert moteur.bornes_saisie(date(2028, 2, 29)) == (
        date(2027, 2, 28),
        date(2033, 2, 28),
    )


@pytest.mark.parametrize(
    ("jour", "heure", "maintenant", "passee"),
    [
        (date(2026, 11, 29), None, LUNDI_10H, True),
        (date(2026, 11, 30), None, LUNDI_10H, False),
        (date(2026, 11, 30), time(20, 0), _a(2026, 11, 30, 20, 0, 30), False),
        (date(2026, 11, 30), time(20, 0), _a(2026, 11, 30, 20, 1), True),
        (date(2026, 11, 30), time(9, 0), LUNDI_10H, True),
        (date(2026, 12, 1), time(0, 0), _a(2026, 11, 30, 23, 59), False),
    ],
)
def test_est_passee(
    jour: date, heure: time | None, maintenant: datetime, passee: bool
) -> None:
    """Règle du retard (P2-a) : la veille, ou le jour même une minute après l'heure."""
    assert moteur.est_passee(jour, heure, maintenant) is passee


# ---------------------------------------------------------------------------
# CA3 : dates fixes
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("regle", "debut", "attendu"),
    [
        (
            "FREQ=DAILY",
            "2026-11-30",
            [date(2026, 11, 30), date(2026, 12, 1), date(2026, 12, 2)],
        ),
        (
            "FREQ=DAILY;INTERVAL=2",
            "2026-11-28",
            [date(2026, 11, 30), date(2026, 12, 2), date(2026, 12, 4)],
        ),
        (
            "FREQ=WEEKLY;BYDAY=TH",
            "2026-11-30",
            [date(2026, 12, 3), date(2026, 12, 10), date(2026, 12, 17)],
        ),
        (
            "FREQ=WEEKLY;BYDAY=MO,TH",
            "2026-11-30",
            [date(2026, 11, 30), date(2026, 12, 3), date(2026, 12, 7)],
        ),
        (
            "FREQ=WEEKLY;INTERVAL=2;BYDAY=MO",
            "2026-11-30",
            [date(2026, 11, 30), date(2026, 12, 14), date(2026, 12, 28)],
        ),
        # La phase vient du début : une semaine plus tard, l'autre semaine.
        (
            "FREQ=WEEKLY;INTERVAL=2;BYDAY=MO",
            "2026-12-07",
            [date(2026, 12, 7), date(2026, 12, 21), date(2027, 1, 4)],
        ),
        (
            "FREQ=MONTHLY;BYMONTHDAY=5",
            "2026-11-30",
            [date(2026, 12, 5), date(2027, 1, 5), date(2027, 2, 5)],
        ),
        # Le 31 : les mois sans 31 sont sautés (RFC 5545, CL7).
        (
            "FREQ=MONTHLY;BYMONTHDAY=31",
            "2026-11-30",
            [date(2026, 12, 31), date(2027, 1, 31), date(2027, 3, 31)],
        ),
        (
            "FREQ=MONTHLY;BYMONTHDAY=-1",
            "2026-11-30",
            [
                date(2026, 11, 30),
                date(2026, 12, 31),
                date(2027, 1, 31),
                date(2027, 2, 28),
            ],
        ),
        (
            "FREQ=MONTHLY;INTERVAL=3;BYMONTHDAY=5",
            "2026-12-01",
            [date(2026, 12, 5), date(2027, 3, 5), date(2027, 6, 5)],
        ),
    ],
)
def test_dates_fixes(regle: str, debut: str, attendu: list[date]) -> None:
    """CA3 : jour (×1, ×2), semaine (un jour, deux jours, ×2), mois (5, 31, dernier, ×3)."""
    assert _suite(_regle(regle, debut=debut), len(attendu)) == attendu


def test_heure_depassee_compte_comme_passee() -> None:
    """CA3 : le jour même, l'heure dépassée fait passer à la date suivante."""
    regle = _regle(heure="08:00")
    assert moteur.premiere_date(regle, LUNDI_10H) == date(2026, 12, 3)
    regle = _regle(heure="20:00")
    assert moteur.premiere_date(regle, LUNDI_10H) == date(2026, 11, 30)


def test_debut_dans_le_futur() -> None:
    """La première carte n'est jamais avant le début."""
    assert moteur.premiere_date(
        _regle("FREQ=DAILY", debut="2026-12-10"), LUNDI_10H
    ) == date(2026, 12, 10)


@pytest.mark.parametrize(
    ("maintenant", "attendu"),
    [
        # Finie à temps, ou en avance le dimanche : le jeudi (ancre = date prévue).
        (_a(2026, 11, 30, 19, 0), date(2026, 12, 3)),
        (_a(2026, 11, 29, 18, 0), date(2026, 12, 3)),
        # Finie le jeudi 3/12 à 21 h : le jeudi est passé, la suivante est le lundi.
        (_a(2026, 12, 3, 21, 0), date(2026, 12, 7)),
        # Finie le jeudi à 19 h : le jeudi même, à 20 h.
        (_a(2026, 12, 3, 19, 0), date(2026, 12, 3)),
    ],
)
def test_carte_suivante_apres_la_date_prevue(
    maintenant: datetime, attendu: date
) -> None:
    """CA3 : strictement après la date prévue de la précédente, jamais passée."""
    regle = _regle(heure="20:00")
    assert (
        moteur.date_suivante(
            regle,
            ancre=date(2026, 11, 30),
            base_apres_fin=maintenant.date(),
            maintenant=maintenant,
        )
        == attendu
    )


def test_rattrapage_des_dates_passees() -> None:
    """CA3, CA9 : une ancre trois semaines en arrière donne la première date à venir."""
    regle = _regle(heure="20:00")
    ancre = date(2026, 11, 9)
    assert moteur.date_suivante(
        regle, ancre=ancre, base_apres_fin=ancre, maintenant=LUNDI_10H
    ) == date(2026, 11, 30)
    assert moteur.date_suivante(
        regle, ancre=ancre, base_apres_fin=ancre, maintenant=_a(2026, 11, 30, 21, 0)
    ) == date(2026, 12, 3)


def test_aucune_date_dans_l_horizon() -> None:
    """Le 31 février n'existe jamais : aucune date (règle finie)."""
    regle = _regle("FREQ=MONTHLY;INTERVAL=12;BYMONTHDAY=31", debut="2027-02-01")
    assert moteur.premiere_date(regle, LUNDI_10H) is None
    assert moteur.fin_atteinte(regle, 1, None)


# ---------------------------------------------------------------------------
# CA4 : après avoir été finie
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("regle", "base", "attendu"),
    [
        ("FREQ=DAILY", date(2026, 11, 30), date(2026, 12, 1)),
        ("FREQ=DAILY;INTERVAL=3", date(2026, 11, 30), date(2026, 12, 3)),
        ("FREQ=WEEKLY;INTERVAL=2", date(2026, 11, 30), date(2026, 12, 14)),
        ("FREQ=MONTHLY", date(2026, 11, 30), date(2026, 12, 30)),
        # Mois civils : le 31 janvier plus un mois donne le dernier jour de février.
        ("FREQ=MONTHLY", date(2027, 1, 31), date(2027, 2, 28)),
        ("FREQ=MONTHLY", date(2028, 1, 31), date(2028, 2, 29)),
    ],
)
def test_apres_fin(regle: str, base: date, attendu: date) -> None:
    """CA4 : date du passage en Fait plus N jours, N semaines ou N mois."""
    maintenant = datetime.combine(base, time(21, 0), tzinfo=PARIS)
    assert (
        moteur.date_suivante(
            _regle(regle, base="apres_fin"),
            ancre=date(2020, 1, 1),
            base_apres_fin=base,
            maintenant=maintenant,
        )
        == attendu
    )


def test_apres_fin_premiere_carte() -> None:
    """CA4 : max(début, aujourd'hui), ou le lendemain si l'heure est dépassée."""
    assert moteur.premiere_date(
        _regle("FREQ=DAILY", base="apres_fin"), LUNDI_10H
    ) == date(2026, 11, 30)
    assert moteur.premiere_date(
        _regle("FREQ=DAILY", base="apres_fin", heure="08:00"), LUNDI_10H
    ) == date(2026, 12, 1)
    assert moteur.premiere_date(
        _regle("FREQ=WEEKLY", base="apres_fin", debut="2026-12-05"), LUNDI_10H
    ) == date(2026, 12, 5)


def test_apres_fin_jamais_dans_le_passe() -> None:
    """Une base ancienne (reprise tardive) ne donne jamais une date passée."""
    assert moteur.date_suivante(
        _regle("FREQ=DAILY;INTERVAL=2", base="apres_fin"),
        ancre=date(2026, 11, 1),
        base_apres_fin=date(2026, 11, 1),
        maintenant=LUNDI_10H,
    ) == date(2026, 12, 1)


# ---------------------------------------------------------------------------
# CA5 : qui la fait
# ---------------------------------------------------------------------------

LISTE = ("enfant_1", "enfant_2", "parent_b")
TOUS = frozenset(LISTE)


@pytest.mark.parametrize(
    ("dernier", "actifs", "attendu"),
    [
        ("enfant_1", TOUS, "enfant_2"),
        ("parent_b", TOUS, "enfant_1"),
        ("enfant_1", TOUS - {"enfant_2"}, "parent_b"),
        (None, TOUS, "enfant_1"),
        ("parent_a", TOUS, "enfant_1"),
        (None, TOUS - {"enfant_1"}, "enfant_2"),
        ("enfant_1", frozenset(), None),
    ],
)
def test_membre_suivant(
    dernier: str | None, actifs: frozenset[str], attendu: str | None
) -> None:
    """CA5 : en boucle, membres inactifs sautés, dernier absent : premier actif."""
    assert moteur.membre_suivant(LISTE, actifs, dernier) == attendu


def test_membre_suivant_liste_vide() -> None:
    """Liste vide : personne."""
    assert moteur.membre_suivant((), TOUS, None) is None


@pytest.mark.parametrize(
    ("nouveaux", "dernier", "ancre", "suivant"),
    [
        # Retrait du dernier : l'ancre est celui qui le précédait, le suivant
        # est celui qui le suivait.
        (("enfant_1", "parent_b"), "enfant_2", "enfant_1", "parent_b"),
        (("enfant_2", "parent_b"), "enfant_1", "parent_b", "enfant_2"),
        # Retrait d'un autre membre, réordonnancement : l'ancre reste.
        (("enfant_2", "parent_b"), "enfant_2", "enfant_2", "parent_b"),
        (("parent_b", "enfant_2", "enfant_1"), "enfant_2", "enfant_2", "enfant_1"),
        # Plus aucun ancien : le premier de la liste.
        (("parent_a",), "enfant_2", None, "parent_a"),
        (("parent_a", "enfant_1"), None, None, "parent_a"),
    ],
)
def test_recaler_rotation(
    nouveaux: tuple[str, ...], dernier: str | None, ancre: str | None, suivant: str
) -> None:
    """CA5 : un membre retiré de la rotation fait passer au membre qui le suivait."""
    assert moteur.recaler_rotation(LISTE, nouveaux, dernier) == ancre
    actifs = frozenset(nouveaux)
    assert moteur.membre_suivant(nouveaux, actifs, ancre) == suivant


def test_qui_de() -> None:
    """CA5 : tour de rôle, ensemble (actifs seulement) et premier (groupe)."""
    tour = _regle()
    assert moteur.qui_de(tour, TOUS, "enfant_1") == (("enfant_2",), None, "enfant_2")
    assert moteur.qui_de(tour, frozenset(), "enfant_1") == ((), None, "enfant_1")
    ensemble = _regle(qui={"mode": "ensemble", "membres": list(LISTE)})
    assert moteur.qui_de(ensemble, TOUS - {"enfant_2"}, None) == (
        ("enfant_1", "parent_b"),
        None,
        None,
    )
    premier = _regle(qui={"mode": "premier"}, groupe="enfants")
    assert moteur.qui_de(premier, TOUS, None) == ((), "enfants", None)


# ---------------------------------------------------------------------------
# CA6 : fin
# ---------------------------------------------------------------------------


def test_fin_atteinte() -> None:
    """CA6 : jamais, à une date (incluse), après N cartes créées (repli Q2)."""
    jamais = _regle()
    assert not moteur.fin_atteinte(jamais, 500, date(2040, 1, 1))
    le = _regle(fin={"type": "le", "date": "2026-12-03"})
    assert not moteur.fin_atteinte(le, 2, date(2026, 12, 3))
    assert moteur.fin_atteinte(le, 3, date(2026, 12, 7))
    apres = _regle(fin={"type": "apres", "nombre": 10})
    assert not moteur.fin_atteinte(apres, 10, date(2027, 1, 1))
    assert moteur.fin_atteinte(apres, 11, date(2027, 1, 1))


# ---------------------------------------------------------------------------
# Aperçu
# ---------------------------------------------------------------------------


def test_apercu_apres_la_carte_ouverte() -> None:
    """3 cartes après la carte ouverte (lundi 30/11, Enfant 1), dans l'ordre."""
    prochaines = moteur.apercu(
        _regle(heure="20:00"),
        actifs=TOUS,
        ancre_date=date(2026, 11, 30),
        ancre_membre="enfant_1",
        prochain_numero=15,
        maintenant=LUNDI_10H,
        inclure_premiere=False,
        nombre=3,
    )
    assert [o.as_dict() for o in prochaines] == [
        {
            "occurrence": 15,
            "date": "2026-12-03",
            "heure": "20:00",
            "assignes": ["enfant_2"],
            "groupe": None,
            "estimee": False,
            "attendue": False,
        },
        {
            "occurrence": 16,
            "date": "2026-12-07",
            "heure": "20:00",
            "assignes": ["enfant_1"],
            "groupe": None,
            "estimee": False,
            "attendue": False,
        },
        {
            "occurrence": 17,
            "date": "2026-12-10",
            "heure": "20:00",
            "assignes": ["enfant_2"],
            "groupe": None,
            "estimee": False,
            "attendue": False,
        },
    ]


def test_apercu_brouillon_de_creation() -> None:
    """La carte n° 1 puis les suivantes ; 5 au plus."""
    prochaines = moteur.apercu(
        _regle("FREQ=DAILY"),
        actifs=TOUS,
        ancre_date=None,
        ancre_membre=None,
        prochain_numero=1,
        maintenant=LUNDI_10H,
        inclure_premiere=True,
        nombre=5,
    )
    assert [(o.numero, o.date, o.assignes) for o in prochaines] == [
        (1, date(2026, 11, 30), ("enfant_1",)),
        (2, date(2026, 12, 1), ("enfant_2",)),
        (3, date(2026, 12, 2), ("enfant_1",)),
        (4, date(2026, 12, 3), ("enfant_2",)),
        (5, date(2026, 12, 4), ("enfant_1",)),
    ]


def test_apercu_apres_fin_estime() -> None:
    """Après avoir été finie : dates supposées (finie aujourd'hui, puis à l'échéance)."""
    prochaines = moteur.apercu(
        _regle("FREQ=WEEKLY;INTERVAL=2", base="apres_fin"),
        actifs=TOUS,
        ancre_date=date(2026, 11, 30),
        ancre_membre="enfant_1",
        prochain_numero=2,
        maintenant=LUNDI_10H,
        inclure_premiere=False,
        nombre=2,
    )
    assert [(o.date, o.estimee) for o in prochaines] == [
        (date(2026, 12, 14), True),
        (date(2026, 12, 28), True),
    ]


def test_apercu_s_arrete_a_la_fin() -> None:
    """Après N fois : l'aperçu s'arrête à la dernière carte, vide ensuite."""
    regle = _regle(fin={"type": "apres", "nombre": 3})
    communs: dict[str, Any] = {
        "actifs": TOUS,
        "ancre_date": date(2026, 11, 30),
        "ancre_membre": "enfant_1",
        "maintenant": LUNDI_10H,
        "inclure_premiere": False,
        "nombre": 3,
    }
    assert len(moteur.apercu(regle, prochain_numero=3, **communs)) == 1
    assert moteur.apercu(regle, prochain_numero=4, **communs) == []


# ---------------------------------------------------------------------------
# CA15 : fuseau horaire et heure d'été
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("fuseau", [PARIS, NEW_YORK])
@pytest.mark.parametrize(
    ("dimanche", "veille"),
    [(date(2026, 3, 29), date(2026, 3, 28)), (date(2026, 10, 25), date(2026, 10, 24))],
)
def test_heure_d_ete(fuseau: ZoneInfo, dimanche: date, veille: date) -> None:
    """CA15 : le dimanche à 20 h reste 20 h, avant comme après le changement d'heure.

    Les dates sont locales : le même scénario donne les mêmes dates à Paris et
    à New York, et l'heure murale du modèle ne bouge pas.
    """
    regle = _regle("FREQ=WEEKLY;BYDAY=SU", debut=veille.isoformat(), heure="20:00")
    samedi = datetime.combine(veille, time(10, 0), tzinfo=fuseau)
    assert moteur.premiere_date(regle, samedi) == dimanche
    a_19h30 = datetime.combine(dimanche, time(19, 30), tzinfo=fuseau)
    a_20h30 = datetime.combine(dimanche, time(20, 30), tzinfo=fuseau)
    assert moteur.premiere_date(regle, a_19h30) == dimanche
    assert moteur.premiere_date(regle, a_20h30) == date.fromordinal(
        dimanche.toordinal() + 7
    )
    # Finie à 2 h 30 le jour du changement : la suivante, dimanche d'après.
    a_2h30 = datetime.combine(dimanche, time(2, 30), tzinfo=fuseau)
    assert moteur.date_suivante(
        regle, ancre=dimanche, base_apres_fin=dimanche, maintenant=a_2h30
    ) == date.fromordinal(dimanche.toordinal() + 7)
    assert regle.modele.heure == time(20, 0)


def test_occurrence_as_dict_sans_heure() -> None:
    """Une carte sans heure : heure nulle."""
    occurrence = moteur.Occurrence(1, date(2026, 11, 30), None, (), "enfants")
    assert occurrence.as_dict()["heure"] is None
    assert occurrence.as_dict()["groupe"] == "enfants"


# ---------------------------------------------------------------------------
# Lot P3-d : la carte attendue en tête de l'aperçu
# ---------------------------------------------------------------------------


def test_apercu_avec_carte_attendue_dates_fixes() -> None:
    """La carte attendue est la première (attendue, non estimée), puis les suivantes."""
    prochaines = moteur.apercu(
        _regle(heure="20:00"),
        actifs=TOUS,
        ancre_date=date(2026, 11, 30),
        ancre_membre="enfant_1",
        prochain_numero=2,
        maintenant=LUNDI_10H,
        inclure_premiere=False,
        nombre=3,
        attendue=date(2026, 12, 3),
    )
    assert [
        (o.numero, o.date, o.assignes, o.estimee, o.attendue) for o in prochaines
    ] == [
        (2, date(2026, 12, 3), ("enfant_2",), False, True),
        (3, date(2026, 12, 7), ("enfant_1",), False, False),
        (4, date(2026, 12, 10), ("enfant_2",), False, False),
    ]
    assert prochaines[0].as_dict()["attendue"] is True


def test_apercu_avec_carte_attendue_apres_fin() -> None:
    """Base « après avoir été finie » : les suivantes sont estimées depuis elle."""
    prochaines = moteur.apercu(
        _regle("FREQ=DAILY;INTERVAL=2", base="apres_fin"),
        actifs=TOUS,
        ancre_date=date(2026, 11, 30),
        ancre_membre="enfant_1",
        prochain_numero=2,
        maintenant=LUNDI_10H,
        inclure_premiere=False,
        nombre=2,
        attendue=date(2026, 12, 2),
    )
    assert [(o.date, o.estimee, o.attendue) for o in prochaines] == [
        (date(2026, 12, 2), False, True),
        (date(2026, 12, 4), True, False),
    ]


def test_apercu_carte_attendue_apres_la_fin() -> None:
    """La fin atteinte par la carte attendue : liste vide."""
    prochaines = moteur.apercu(
        _regle(fin={"type": "apres", "nombre": 1}),
        actifs=TOUS,
        ancre_date=date(2026, 11, 30),
        ancre_membre="enfant_1",
        prochain_numero=2,
        maintenant=LUNDI_10H,
        inclure_premiere=False,
        nombre=3,
        attendue=date(2026, 12, 3),
    )
    assert prochaines == []


# ---------------------------------------------------------------------------
# Lot P3-i : instant d'apparition (CA12)
# ---------------------------------------------------------------------------

SANTIAGO = ZoneInfo("America/Santiago")


@pytest.mark.parametrize(
    ("fuseau", "jour", "heure", "utc"),
    [
        # Passage à l'heure d'été (02:00 -> 03:00) : la première minute qui existe.
        (
            PARIS,
            date(2026, 3, 29),
            time(2, 30),
            datetime(2026, 3, 29, 1, 0, tzinfo=UTC),
        ),
        (PARIS, date(2026, 3, 29), time(2, 0), datetime(2026, 3, 29, 1, 0, tzinfo=UTC)),
        (PARIS, date(2026, 3, 29), time(3, 0), datetime(2026, 3, 29, 1, 0, tzinfo=UTC)),
        # Retour à l'heure d'hiver (03:00 -> 02:00) : la première des deux.
        (
            PARIS,
            date(2026, 10, 25),
            time(2, 30),
            datetime(2026, 10, 25, 0, 30, tzinfo=UTC),
        ),
        (
            PARIS,
            date(2026, 11, 30),
            time(17, 30),
            datetime(2026, 11, 30, 16, 30, tzinfo=UTC),
        ),
        # Un trou à minuit (00:00 -> 01:00), comme dans le test de P3-d.
        (
            SANTIAGO,
            date(2026, 9, 6),
            time(0, 15),
            datetime(2026, 9, 6, 4, 0, tzinfo=UTC),
        ),
        (
            SANTIAGO,
            date(2026, 9, 6),
            time(0, 0),
            datetime(2026, 9, 6, 4, 0, tzinfo=UTC),
        ),
        (
            NEW_YORK,
            date(2026, 3, 8),
            time(2, 30),
            datetime(2026, 3, 8, 7, 0, tzinfo=UTC),
        ),
    ],
)
def test_instant_apparition(
    fuseau: ZoneInfo, jour: date, heure: time, utc: datetime
) -> None:
    """CA12 : l'instant de la table 4.3 de l'analyse ; il existe toujours."""
    instant = moteur.instant_apparition(jour, heure, fuseau)
    assert instant.astimezone(UTC) == utc
    assert instant.tzinfo is fuseau
    assert instant.fold == 0
    aller_retour = instant.astimezone(UTC).astimezone(fuseau)
    assert aller_retour.replace(tzinfo=None) == instant.replace(tzinfo=None)
    assert instant.date() == jour
