"""Droits des tâches récurrentes (lot P3-a, 3.7.7) : CA16 et CA5.

Tableau ``kanban_poubelles`` : la carte n° 1 de « Sortir les poubelles » est
pour Enfant 1 ; Enfant 2 a un compte lié (``enfant_lie``) ; la tablette agit
au nom de l'enfant choisi (``au_nom_de``).
"""

from __future__ import annotations

import copy
from typing import Any

import pytest

from custom_components.kanban_familial.changements import Publication

from .common import cartes, creer_regle
from .conftest import Kanban

E1 = {"au_nom_de": "enfant_1"}
MSG_PARENT = "Seul un parent peut gérer une tâche récurrente."


def _commandes(k: Kanban) -> dict[str, dict[str, Any]]:
    """Message valide de chaque commande d'écriture sur la règle."""
    cible = k.regle_cible("poubelles")
    return {
        "recurrence/creer": {
            "regle": "FREQ=DAILY",
            "base": "dates_fixes",
            "qui": {"mode": "tour_de_role", "membres": ["enfant_1"]},
            "modele": {"titre": "Arroser", "projet": "maison"},
        },
        "recurrence/modifier": {**cible, "regle": "FREQ=DAILY"},
        "recurrence/activer": {**cible, "active": False},
        "recurrence/supprimer": cible,
    }


COMMANDES = (
    "recurrence/creer",
    "recurrence/modifier",
    "recurrence/activer",
    "recurrence/supprimer",
)


@pytest.mark.parametrize("commande", COMMANDES)
@pytest.mark.parametrize("compte", ["parent", "parent_admin", "admin"])
async def test_parents_autorises(
    kanban_poubelles: Kanban, commande: str, compte: str
) -> None:
    """CA16 : parent lié (admin HA ou non) et admin non lié gèrent les règles."""
    client = await kanban_poubelles.client(compte)
    await client.ok(commande, **_commandes(kanban_poubelles)[commande])


@pytest.mark.parametrize("commande", COMMANDES)
@pytest.mark.parametrize(
    ("compte", "extra", "attendu"),
    [
        ("enfant_lie", {}, MSG_PARENT),
        ("tablette", E1, MSG_PARENT),
        ("tablette", {}, "choisissez d'abord l'enfant"),
        ("invite", {}, "Lecture seule"),
        ("supervisor", {}, "Lecture seule"),
    ],
)
async def test_refus_sans_effet(
    kanban_poubelles: Kanban,
    commande: str,
    compte: str,
    extra: dict[str, Any],
    attendu: str,
) -> None:
    """CA16 : refus profil par profil ; rien ne change (versions, fichier, publications)."""
    manager = kanban_poubelles.manager
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    avant = copy.deepcopy(manager._serialiser())
    client = await kanban_poubelles.client(compte)
    erreur = await client.erreur(
        commande, **_commandes(kanban_poubelles)[commande], **extra
    )
    assert erreur["code"] == "unauthorized"
    assert attendu in erreur["message"]
    assert manager._serialiser() == avant
    assert recues == []


async def test_membre_archive_lecture_seule(kanban_poubelles: Kanban) -> None:
    """CA16 : un compte lié à un membre archivé ne fait que lire."""
    await kanban_poubelles.manager.async_archiver_membre("parent_b")
    client = await kanban_poubelles.client("parent")
    erreur = await client.erreur(
        "recurrence/activer",
        **kanban_poubelles.regle_cible("poubelles"),
        active=False,
    )
    assert erreur["code"] == "unauthorized"
    assert "archivé" in erreur["message"]
    apercu = await client.ok(
        "recurrence/apercu", recurrence_id=kanban_poubelles.regles["poubelles"]
    )
    assert apercu["carte_ouverte"] == kanban_poubelles.tickets["carte_1"]


@pytest.mark.parametrize(
    ("compte", "extra"),
    [
        ("invite", {}),
        ("supervisor", {}),
        ("enfant_lie", {}),
        ("tablette", {}),
    ],
)
async def test_apercu_en_lecture(
    kanban_poubelles: Kanban, compte: str, extra: dict[str, Any]
) -> None:
    """CA16 : recurrence/apercu est une lecture (comme tableau), sans au_nom_de."""
    client = await kanban_poubelles.client(compte)
    apercu = await client.ok(
        "recurrence/apercu", recurrence_id=kanban_poubelles.regles["poubelles"]
    )
    assert len(apercu["prochaines"]) == 3
    erreur = await client.erreur(
        "recurrence/apercu", recurrence_id=kanban_poubelles.regles["poubelles"], **E1
    )
    assert "au_nom_de (champ non autorisé)" in erreur["message"]


async def test_un_enfant_fait_avancer_sa_carte(kanban_poubelles: Kanban) -> None:
    """CA16 : la tablette (Enfant 1) puis Enfant 2 (lié) finissent leur carte."""
    manager = kanban_poubelles.manager
    regle = kanban_poubelles.regles["poubelles"]
    tablette = await kanban_poubelles.client("tablette")
    await tablette.ok(
        "ticket/deplacer", **kanban_poubelles.cible("carte_1"), statut="fait", **E1
    )
    deuxieme = cartes(manager, regle)[1]
    assert (deuxieme.assignes, deuxieme.cree_par_systeme) == (("enfant_2",), True)
    # Ce n'est pas sa carte : la tablette au nom d'Enfant 1 ne la déplace pas.
    erreur = await tablette.erreur(
        "ticket/deplacer",
        ticket_id=deuxieme.id,
        version=deuxieme.version,
        statut="fait",
        **E1,
    )
    assert erreur["code"] == "unauthorized"
    enfant = await kanban_poubelles.client("enfant_lie")
    await enfant.ok(
        "ticket/deplacer",
        ticket_id=deuxieme.id,
        version=deuxieme.version,
        statut="en_cours",
    )
    await enfant.ok(
        "ticket/deplacer",
        ticket_id=deuxieme.id,
        version=deuxieme.version + 1,
        statut="fait",
    )
    assert [c.assignes for c in cartes(manager, regle)] == [
        ("enfant_1",),
        ("enfant_2",),
        ("enfant_1",),
    ]


async def test_un_enfant_ne_saute_pas_sa_carte(kanban_poubelles: Kanban) -> None:
    """CA16 : supprimer ou archiver la carte (la sauter) est réservé aux parents."""
    tablette = await kanban_poubelles.client("tablette")
    for commande in ("ticket/supprimer", "ticket/archiver"):
        erreur = await tablette.erreur(
            commande, **kanban_poubelles.cible("carte_1"), **E1
        )
        assert erreur["code"] == "unauthorized"
    assert (
        len(cartes(kanban_poubelles.manager, kanban_poubelles.regles["poubelles"])) == 1
    )


async def test_c_est_moi_sur_une_carte_premier(kanban_poubelles: Kanban) -> None:
    """CA5 : « C'est moi » donne la carte à l'enfant ; la suivante revient au groupe."""
    manager = kanban_poubelles.manager
    regle = await creer_regle(
        manager,
        qui={"mode": "premier"},
        modele={
            "titre": "Vider le lave-vaisselle",
            "projet": "maison",
            "groupe": "enfants",
        },
    )
    carte = cartes(manager, regle.id)[0]
    assert (carte.assignes, carte.groupe) == ((), "enfants")
    tablette = await kanban_poubelles.client("tablette")
    prise = await tablette.ok(
        "ticket/prendre", ticket_id=carte.id, version=carte.version, **E1
    )
    assert prise["ticket"]["assignes"] == ["enfant_1"]
    await tablette.ok(
        "ticket/deplacer",
        ticket_id=carte.id,
        version=prise["ticket"]["version"],
        statut="fait",
        **E1,
    )
    suivante = cartes(manager, regle.id)[1]
    assert (suivante.assignes, suivante.groupe, suivante.pris_par) == (
        (),
        "enfants",
        None,
    )
