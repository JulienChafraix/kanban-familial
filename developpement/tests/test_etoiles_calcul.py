"""Calculs purs des étoiles (lot P3-b, ``etoiles.py``) : CA3, CA4, CA5, CA7."""

from __future__ import annotations

from collections.abc import Iterator
import dataclasses
from datetime import UTC, datetime, timedelta
import itertools
from typing import Any
from zoneinfo import ZoneInfo

import pytest

from custom_components.kanban_familial import etoiles
from custom_components.kanban_familial.const import (
    CauseMouvement,
    EtatEnvie,
    Nature,
    Role,
    Statut,
    TypeMouvement,
)
from custom_components.kanban_familial.models import (
    Envie,
    Membre,
    MouvementEtoiles,
    Reglages,
    Ticket,
)

MAINTENANT = datetime(2026, 11, 30, 9, tzinfo=UTC)
ENFANT_1 = Membre(id="enfant_1", prenom="Enfant 1", role=Role.ENFANT, couleur="#000000")
ENFANT_2 = Membre(id="enfant_2", prenom="Enfant 2", role=Role.ENFANT, couleur="#000000")
PARENT = Membre(id="parent_a", prenom="Parent A", role=Role.PARENT, couleur="#000000")
MEMBRES = {m.id: m for m in (ENFANT_1, ENFANT_2, PARENT)}
REGLAGES = Reglages()

FAIT = Ticket(
    id="t1",
    titre="Mettre la table",
    projet="maison",
    statut=Statut.FAIT,
    assignes=("enfant_1",),
    ordre=1.0,
    nature=Nature.COUP_DE_MAIN,
    cree_le=MAINTENANT,
    maj_le=MAINTENANT,
    fait_le=MAINTENANT,
)
EN_COURS = dataclasses.replace(FAIT, statut=Statut.EN_COURS, fait_le=None)


def _ids() -> Iterator[str]:
    return (f"m{i}" for i in itertools.count(1))


def _rapprocher(
    avant: Ticket,
    apres: Ticket,
    *,
    credits: dict[tuple[str, str], int] | None = None,
    disponibles: dict[str, int] | None = None,
    par: str | None = "parent_a",
    reglages: Reglages = REGLAGES,
    membres: dict[str, Membre] | None = None,
) -> list[MouvementEtoiles]:
    ids = _ids()
    return etoiles.rapprocher(
        avant,
        apres,
        membres=MEMBRES if membres is None else membres,
        reglages=reglages,
        credits=credits or {},
        disponibles=disponibles or {},
        par=par,
        maintenant=MAINTENANT,
        nouvel_id=lambda: next(ids),
    )


def _resume(mouvements: list[MouvementEtoiles]) -> list[tuple[Any, ...]]:
    return [
        (m.membre, m.type.value, m.montant, m.cause.value, m.plancher)
        for m in mouvements
    ]


# ---------------------------------------------------------------------------
# etoile_due (3.1.2) : chaque condition isolée
# ---------------------------------------------------------------------------


def test_etoile_due_cas_de_base() -> None:
    """CA3 : un coup de main fait, assigné à un enfant actif, rapporte une étoile."""
    assert etoiles.etoile_due(FAIT, ENFANT_1, REGLAGES)


@pytest.mark.parametrize(
    ("ticket", "membre", "reglages"),
    [
        pytest.param(FAIT, ENFANT_1, Reglages(etoiles_actives=False), id="pause"),
        pytest.param(EN_COURS, ENFANT_1, REGLAGES, id="pas-fait"),
        pytest.param(
            dataclasses.replace(FAIT, archive_le=MAINTENANT),
            ENFANT_1,
            REGLAGES,
            id="archive",
        ),
        pytest.param(
            dataclasses.replace(FAIT, nature=Nature.OBLIGATOIRE),
            ENFANT_1,
            REGLAGES,
            id="obligatoire",
        ),
        pytest.param(
            dataclasses.replace(
                FAIT, envie=Envie(membre="enfant_1", prix=5, etat=EtatEnvie.DEBITEE)
            ),
            ENFANT_1,
            REGLAGES,
            id="envie",
        ),
        pytest.param(FAIT, ENFANT_2, REGLAGES, id="pas-assigne"),
        pytest.param(
            dataclasses.replace(FAIT, assignes=("parent_a",)),
            PARENT,
            REGLAGES,
            id="parent",
        ),
        pytest.param(
            FAIT, dataclasses.replace(ENFANT_1, archive=True), REGLAGES, id="archive"
        ),
        pytest.param(None, ENFANT_1, REGLAGES, id="sans-ticket"),
        pytest.param(FAIT, None, REGLAGES, id="sans-membre"),
    ],
)
def test_etoile_non_due(
    ticket: Ticket | None, membre: Membre | None, reglages: Reglages
) -> None:
    """CA3 : rien pour une pause, un ticket non fait ou archivé, une tâche
    obligatoire, une envie, un non-assigné, un parent ou un enfant archivé."""
    assert not etoiles.etoile_due(ticket, membre, reglages)


# ---------------------------------------------------------------------------
# rapprocher (3.1.3) : chaque ligne du tableau
# ---------------------------------------------------------------------------


def test_gain_au_passage_en_fait() -> None:
    """CA3 : non due -> due, sans crédit : +1, cause fait, auteur et titre gardés."""
    (gain,) = _rapprocher(EN_COURS, FAIT, par="enfant_1")
    assert _resume([gain]) == [("enfant_1", "gain", 1, "fait", False)]
    assert (gain.ticket_id, gain.titre, gain.par, gain.le) == (
        "t1",
        "Mettre la table",
        "enfant_1",
        MAINTENANT,
    )
    assert gain.reserve == 0


def test_deja_credite_ne_rapporte_rien() -> None:
    """CA4 : non due -> due avec un crédit >= 1 : rien."""
    assert _rapprocher(EN_COURS, FAIT, credits={("t1", "enfant_1"): 1}) == []


def test_retrait_a_la_sortie_de_fait() -> None:
    """CA4 : due -> non due, crédité, disponible >= 1 : -1, cause sortie_fait."""
    mouvements = _rapprocher(
        FAIT, EN_COURS, credits={("t1", "enfant_1"): 1}, disponibles={"enfant_1": 3}
    )
    assert _resume(mouvements) == [("enfant_1", "retrait", -1, "sortie_fait", False)]


@pytest.mark.parametrize("disponible", [0, -2])
def test_retrait_au_plancher(disponible: int) -> None:
    """CA4 : disponible vide (ou tout réservé) : retrait de 0, plancher vrai."""
    (retrait,) = _rapprocher(
        FAIT,
        EN_COURS,
        credits={("t1", "enfant_1"): 1},
        disponibles={"enfant_1": disponible},
    )
    assert _resume([retrait]) == [("enfant_1", "retrait", 0, "sortie_fait", True)]
    assert retrait.reserve == 0


def test_jamais_credite_ne_retire_rien() -> None:
    """CA4 : ticket fait avant le lot (aucun crédit) sorti de Fait : rien."""
    assert _rapprocher(FAIT, EN_COURS, disponibles={"enfant_1": 5}) == []


def test_inchange_ne_bouge_pas() -> None:
    """CA3 : due avant et après, ou non due avant et après : rien."""
    assert _rapprocher(FAIT, dataclasses.replace(FAIT, titre="Autre")) == []
    assert _rapprocher(EN_COURS, dataclasses.replace(EN_COURS, titre="Autre")) == []


def test_changement_de_nature() -> None:
    """CA5 : obligatoire -> coup de main sur un ticket fait : +1, cause nature."""
    obligatoire = dataclasses.replace(FAIT, nature=Nature.OBLIGATOIRE)
    assert _resume(_rapprocher(obligatoire, FAIT)) == [
        ("enfant_1", "gain", 1, "nature", False)
    ]
    assert _resume(
        _rapprocher(
            FAIT,
            obligatoire,
            credits={("t1", "enfant_1"): 1},
            disponibles={"enfant_1": 1},
        )
    ) == [("enfant_1", "retrait", -1, "nature", False)]


def test_changement_d_assignes() -> None:
    """CA5 : Enfant 1 remplacé par Enfant 2 sur un ticket fait : -1 et +1."""
    mouvements = _rapprocher(
        FAIT,
        dataclasses.replace(FAIT, assignes=("enfant_2",)),
        credits={("t1", "enfant_1"): 1},
        disponibles={"enfant_1": 2},
    )
    assert _resume(mouvements) == [
        ("enfant_1", "retrait", -1, "assignes", False),
        ("enfant_2", "gain", 1, "assignes", False),
    ]


def test_a_plusieurs_chaque_enfant() -> None:
    """CA3 : à plusieurs, chaque enfant assigné gagne une étoile, pas le parent."""
    apres = dataclasses.replace(FAIT, assignes=("enfant_1", "parent_a", "enfant_2"))
    avant = dataclasses.replace(apres, statut=Statut.EN_COURS)
    assert _resume(_rapprocher(avant, apres)) == [
        ("enfant_1", "gain", 1, "fait", False),
        ("enfant_2", "gain", 1, "fait", False),
    ]


def test_membre_inconnu_ignore() -> None:
    """Un assigné qui n'est pas (ou plus) un membre est ignoré."""
    apres = dataclasses.replace(FAIT, assignes=("disparu", "enfant_1"))
    avant = dataclasses.replace(apres, statut=Statut.EN_COURS)
    assert [m.membre for m in _rapprocher(avant, apres)] == ["enfant_1"]


def test_vingt_allers_retours_sans_effet() -> None:
    """CA4 : une étoile gagnée puis dépensée ; 20 allers-retours Fait <-> En cours.

    Chaque sortie donne un retrait au plancher (0), chaque retour rien : le
    disponible ne bouge pas.
    """
    journal: list[MouvementEtoiles] = []
    disponibles: dict[str, int] = {}
    reserves: dict[str, int] = {}
    credits: dict[tuple[str, str], int] = {}

    def appliquer(mouvements: list[MouvementEtoiles]) -> None:
        for mouvement in mouvements:
            journal.append(mouvement)
            etoiles.appliquer(mouvement, disponibles, reserves, credits)

    appliquer(_rapprocher(EN_COURS, FAIT))
    # L'étoile part dans une envie (réservée).
    appliquer(
        [
            MouvementEtoiles(
                id="envie",
                membre="enfant_1",
                type=TypeMouvement.RESERVATION,
                montant=-1,
                reserve=1,
                cause=CauseMouvement.ENVIE,
                le=MAINTENANT,
            )
        ]
    )
    assert (disponibles["enfant_1"], reserves["enfant_1"]) == (0, 1)
    for _ in range(20):
        appliquer(_rapprocher(FAIT, EN_COURS, credits=credits, disponibles=disponibles))
        appliquer(_rapprocher(EN_COURS, FAIT, credits=credits, disponibles=disponibles))
    assert (disponibles["enfant_1"], reserves["enfant_1"]) == (0, 1)
    retraits = [m for m in journal if m.type == TypeMouvement.RETRAIT]
    assert len(retraits) == 20
    assert all(m.plancher and m.montant == 0 for m in retraits)
    assert [m.type for m in journal].count(TypeMouvement.GAIN) == 1


def test_cause_transition() -> None:
    """CA5 : statut d'abord, puis nature, puis assignés."""
    obligatoire = dataclasses.replace(FAIT, nature=Nature.OBLIGATOIRE)
    assert etoiles.cause_transition(EN_COURS, FAIT, gain=True) is CauseMouvement.FAIT
    assert (
        etoiles.cause_transition(FAIT, EN_COURS, gain=False)
        is CauseMouvement.SORTIE_FAIT
    )
    assert (
        etoiles.cause_transition(obligatoire, FAIT, gain=True) is CauseMouvement.NATURE
    )
    assert (
        etoiles.cause_transition(
            FAIT, dataclasses.replace(FAIT, assignes=()), gain=False
        )
        is CauseMouvement.ASSIGNES
    )


# ---------------------------------------------------------------------------
# totaux et semaine (3.1.1, 3.1.5)
# ---------------------------------------------------------------------------


def _m(type_: str, montant: int, reserve: int = 0, **autres: Any) -> MouvementEtoiles:
    return MouvementEtoiles.from_dict(
        {
            "id": autres.pop("id", f"{type_}{montant}"),
            "membre": autres.pop("membre", "enfant_1"),
            "type": type_,
            "montant": montant,
            "reserve": reserve,
            "ticket_id": autres.pop("ticket_id", "t1"),
            "cause": autres.pop("cause", "fait"),
            "le": autres.pop("le", MAINTENANT),
            **autres,
        }
    )


def test_totaux() -> None:
    """CA3 : disponible = Σ montant, réservé = Σ reserve ; crédit des gains et retraits."""
    journal = [
        _m("gain", 1),
        _m("gain", 1, ticket_id="t2"),
        _m("retrait", -1, ticket_id="t2", cause="sortie_fait"),
        _m("reservation", -2, 2, ticket_id="t3", cause="envie"),
        _m("debit", 0, -2, ticket_id="t3", cause="validee"),
        _m("correction", 5, ticket_id=None, cause="correction"),
        _m("gain", 1, membre="enfant_2", ticket_id="t1"),
    ]
    disponibles, reserves, credits = etoiles.totaux(journal)
    assert disponibles == {"enfant_1": 4, "enfant_2": 1}
    assert reserves == {"enfant_1": 0, "enfant_2": 0}
    assert credits == {
        ("t1", "enfant_1"): 1,
        ("t2", "enfant_1"): 0,
        ("t1", "enfant_2"): 1,
    }


@pytest.mark.parametrize("fuseau", ["Europe/Paris", "America/New_York"])
def test_semaine_bascule_du_lundi(fuseau: str) -> None:
    """CA7 : dimanche 23 h 59 pour la semaine finissante, lundi 0 h pour la nouvelle."""
    tz = ZoneInfo(fuseau)
    dimanche = datetime(2026, 12, 6, 23, 59, tzinfo=tz)
    lundi = datetime(2026, 12, 7, 0, 0, tzinfo=tz)
    journal = [
        _m("gain", 1, id="avant", le=datetime(2026, 11, 29, 23, 59, tzinfo=tz)),
        _m("gain", 1, id="a", le=datetime(2026, 11, 30, 0, 0, tzinfo=tz)),
        _m("gain", 1, id="b", le=dimanche),
    ]
    debut = etoiles.debut_semaine(dimanche)
    assert debut == datetime(2026, 11, 30, 0, 0, tzinfo=tz)
    # Le dimanche à 23 h 59 : les gains du lundi 0 h au dimanche 23 h 59.
    assert etoiles.semaine(journal, "enfant_1", debut) == 2
    # Le lundi à 0 h : la semaine repart, le gain de 0 h 00 compte.
    journal.append(_m("gain", 1, id="c", le=lundi))
    assert etoiles.semaine(journal, "enfant_1", etoiles.debut_semaine(lundi)) == 1
    # Une minute avant lundi 0 h : encore l'ancienne semaine.
    assert etoiles.debut_semaine(lundi - timedelta(minutes=1)) == debut
    assert etoiles.fin_semaine(dimanche) == lundi
    assert etoiles.fin_semaine(lundi) == datetime(2026, 12, 14, 0, 0, tzinfo=tz)


def test_semaine_sans_corrections_ni_envies_et_jamais_negative() -> None:
    """CA7 : corrections, réservations, débits et remboursements ne comptent pas ;
    un retrait d'une étoile de la semaine passée ne fait pas descendre sous 0."""
    tz = ZoneInfo("Europe/Paris")
    lundi = datetime(2026, 11, 30, 0, 0, tzinfo=tz)
    journal = [
        _m("gain", 1, id="ancien", le=lundi - timedelta(days=2)),
        _m("correction", 5, id="c", ticket_id=None, cause="correction"),
        _m("reservation", -2, 2, id="r", cause="envie"),
        _m("remboursement", 2, -2, id="rb", cause="ecartee"),
        _m("gain", 1, id="g"),
        _m("gain", 1, id="autre", membre="enfant_2"),
    ]
    assert etoiles.semaine(journal, "enfant_1", lundi) == 1
    journal.append(_m("retrait", -1, id="r1", cause="sortie_fait"))
    journal.append(_m("retrait", -1, id="r2", ticket_id="t9", cause="sortie_fait"))
    assert etoiles.semaine(journal, "enfant_1", lundi) == 0


def test_compte_affiche_au_plancher() -> None:
    """CA1 : un compte négatif s'affiche à 0 ; semaine_fin en ISO avec le fuseau."""
    fin = datetime(2026, 12, 7, 0, 0, tzinfo=ZoneInfo("Europe/Paris"))
    compte = etoiles.CompteEtoiles("enfant_1", -3, -1, 0, fin)
    assert compte.as_dict() == {
        "membre_id": "enfant_1",
        "disponible": 0,
        "reserve": 0,
        "semaine": 0,
        "semaine_fin": "2026-12-07T00:00:00+01:00",
    }
