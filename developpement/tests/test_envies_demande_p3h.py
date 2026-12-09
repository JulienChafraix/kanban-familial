"""Demander une envie proposée par les parents (lot P3-h) : CA10, CA11, CA15.

``envie/proposer`` avec ``envie_proposee_id`` : titre, picto et prix pris
côté serveur ; les refus n'écrivent rien ; une envie écrite reste celle de
P3-b.
"""

from __future__ import annotations

from typing import Any

import pytest

from custom_components.kanban_familial.changements import Publication
from custom_components.kanban_familial.const import EtatEnvie, TypeMouvement
from custom_components.kanban_familial.exceptions import (
    ConflitEtat,
    ElementIntrouvable,
    EtoilesInsuffisantes,
    NonAutorise,
)
from custom_components.kanban_familial.manager import KanbanManager
from custom_components.kanban_familial.models import EnvieProposee

from .common import disponible, donner_etoiles, mouvements, reserve
from .conftest import Kanban

# Messages français du serveur (les refus).
pytestmark = pytest.mark.usefixtures("langue_fr")

E1 = {"au_nom_de": "enfant_1"}


# Identifiants des envies du jeu de test (nom -> id), remplis par ``tableau``.
IDS: dict[str, str] = {}


@pytest.fixture
async def tableau(kanban: Kanban) -> Kanban:
    """Le tableau de test ; Enfant 1 et Enfant 2 ont 10 étoiles ; une envie
    « Pizza » à 8 étoiles pour tous, une « Cinéma » pour Enfant 2 seulement."""
    manager = kanban.manager
    await donner_etoiles(manager, "enfant_1", 10)
    await donner_etoiles(manager, "enfant_2", 10)
    pizza = await manager.async_creer_envie_proposee("Pizza", "🍕", 8)
    cinema = await manager.async_creer_envie_proposee(
        "Cinéma", "🎬", 3, pour="certains", enfants=["enfant_2"]
    )
    IDS.clear()
    IDS.update(pizza=pizza.id, cinema=cinema.id)
    return kanban


def _demande(nom: str) -> dict[str, Any]:
    return {"envie_proposee_id": IDS[nom], "projet": "quotidien"}


def _etat(kanban: Kanban) -> Any:
    return kanban.manager._serialiser()


# ---------------------------------------------------------------------------
# La demande
# ---------------------------------------------------------------------------


async def test_demande_depuis_la_tablette(tableau: Kanban) -> None:
    """CA10 : ticket en Idées avec le titre, le picto et le prix de l'envie,
    ``envie.proposee`` = son id ; le prix est réservé ; une publication."""
    manager = tableau.manager
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    tablette = await tableau.client("tablette")
    resultat = await tablette.ok("envie/proposer", **_demande("pizza"), **E1)
    ticket = resultat["ticket"]
    assert (ticket["titre"], ticket["picto"], ticket["statut"]) == (
        "Pizza",
        "🍕",
        "idee",
    )
    assert (ticket["assignes"], ticket["cree_par"], ticket["nature"]) == (
        ["enfant_1"],
        "enfant_1",
        "obligatoire",
    )
    assert ticket["envie"] == {
        "membre": "enfant_1",
        "prix": 8,
        "etat": "reservee",
        "proposee": IDS["pizza"],
    }
    assert (resultat["etoiles"]["disponible"], resultat["etoiles"]["reserve"]) == (
        2,
        8,
    )
    (reservation,) = mouvements(manager, ticket["id"])
    assert (reservation.type, reservation.montant, reservation.reserve) == (
        TypeMouvement.RESERVATION,
        -8,
        8,
    )
    assert reservation.titre == "Pizza"
    (publication,) = recues
    assert [c.collection.value for c in publication.changements] == [
        "ticket",
        "etoiles",
    ]


async def test_demande_par_un_enfant_lie(tableau: Kanban) -> None:
    """CA10 : un enfant au compte lié demande une envie qui le vise."""
    enfant = await tableau.client("enfant_lie")
    resultat = await enfant.ok("envie/proposer", **_demande("cinema"))
    assert (resultat["ticket"]["titre"], resultat["ticket"]["envie"]["prix"]) == (
        "Cinéma",
        3,
    )
    assert disponible(tableau.manager, "enfant_2") == 7


@pytest.mark.parametrize(
    ("champs", "champ"),
    [
        ({"titre": "Gratuit"}, "envie_proposee_id"),
        ({"picto": "🎁"}, "envie_proposee_id"),
        ({"titre": "Gratuit", "picto": "🎁"}, "envie_proposee_id"),
        ({"prix": 1}, "prix"),
    ],
)
async def test_le_client_ne_fixe_ni_titre_ni_prix(
    tableau: Kanban, champs: dict[str, Any], champ: str
) -> None:
    """CA10, Q6 : avec ``envie_proposee_id``, aucun titre, picto ou prix du
    client n'est accepté ; rien n'est écrit."""
    avant = _etat(tableau)
    tablette = await tableau.client("tablette")
    erreur = await tablette.erreur(
        "envie/proposer", **_demande("pizza"), **champs, **E1
    )
    assert (erreur["code"], erreur["champs"]) == ("invalid_format", [champ])
    assert _etat(tableau) == avant


@pytest.mark.parametrize(
    ("champs", "champ"),
    [
        ({}, "titre"),
        ({"picto": "🎁"}, "titre"),
        ({"titre": "Une glace"}, "picto"),
    ],
)
async def test_envie_ecrite_sans_titre_ou_picto(
    tableau: Kanban, champs: dict[str, Any], champ: str
) -> None:
    """CA15 : sans ``envie_proposee_id``, titre et picto restent obligatoires."""
    tablette = await tableau.client("tablette")
    erreur = await tablette.erreur("envie/proposer", projet="quotidien", **champs, **E1)
    assert (erreur["code"], erreur["champs"]) == ("invalid_format", [champ])
    assert erreur["message"].endswith("(champ obligatoire manquant).")


async def test_envie_ecrite_comme_en_1_3_0(tableau: Kanban) -> None:
    """CA15 : un client 1.3.0 (titre, picto, projet) propose toujours une
    envie écrite, au prix ``prix_envie``, avec ``proposee: null``."""
    tablette = await tableau.client("tablette")
    resultat = await tablette.ok(
        "envie/proposer", titre="Une glace", picto="🍦", projet="quotidien", **E1
    )
    assert resultat["ticket"]["envie"] == {
        "membre": "enfant_1",
        "prix": 5,
        "etat": "reservee",
        "proposee": None,
    }
    # Deux envies écrites de suite restent permises (P3-b).
    await tablette.ok(
        "envie/proposer", titre="Une glace", picto="🍦", projet="quotidien", **E1
    )
    assert reserve(tableau.manager, "enfant_1") == 10


# ---------------------------------------------------------------------------
# Les refus (CA11) : rien n'est écrit
# ---------------------------------------------------------------------------


async def _refus(
    kanban: Kanban, nom_ou_id: str, code: str, message: str, **extra: Any
) -> dict[str, Any]:
    ident = IDS.get(nom_ou_id, nom_ou_id)
    avant = _etat(kanban)
    tablette = await kanban.client("tablette")
    erreur = await tablette.erreur(
        "envie/proposer",
        envie_proposee_id=ident,
        projet="quotidien",
        **{**E1, **extra},
    )
    assert (erreur["code"], erreur["message"]) == (code, message)
    assert _etat(kanban) == avant
    return erreur


async def test_envie_inconnue(tableau: Kanban) -> None:
    """CA11 : not_found."""
    await _refus(tableau, "inconnue", "not_found", "Cette envie n'existe pas.")


async def test_envie_retiree(tableau: Kanban) -> None:
    """CA11 : une envie retirée ne se demande plus."""
    await tableau.manager.async_archiver_envie_proposee(IDS["pizza"])
    await _refus(tableau, "pizza", "conflict", "Cette envie n'est plus proposée.")


async def test_envie_qui_ne_vise_pas_l_enfant(tableau: Kanban) -> None:
    """CA11 : unauthorized, avec le prénom de l'enfant."""
    await _refus(
        tableau,
        "cinema",
        "unauthorized",
        "Cette envie n'est pas proposée à Enfant 1.",
    )


async def test_envie_deja_demandee(tableau: Kanban) -> None:
    """CA11, Q3 : une seconde demande de la même envie en attente : conflict ;
    une fois la première refusée, l'enfant peut la redemander."""
    manager = tableau.manager
    tablette = await tableau.client("tablette")
    premiere = (
        await tablette.ok("envie/proposer", **_demande("cinema"), au_nom_de="enfant_2")
    )["ticket"]
    await _refus(
        tableau,
        "cinema",
        "conflict",
        "Tu l'as déjà demandée.",
        au_nom_de="enfant_2",
    )
    # Une envie écrite ne compte pas comme une demande de l'envie proposée.
    await tablette.ok(
        "envie/proposer",
        titre="Cinéma",
        picto="🎬",
        projet="quotidien",
        au_nom_de="enfant_2",
    )
    await manager.async_archiver_ticket(premiere["id"], ecarter=True)
    assert manager.ticket(premiere["id"]).envie.etat == EtatEnvie.REMBOURSEE
    await tablette.ok("envie/proposer", **_demande("cinema"), au_nom_de="enfant_2")


async def test_etoiles_insuffisantes(tableau: Kanban) -> None:
    """CA11 : le manque se calcule sur le prix de l'envie proposée."""
    await tableau.manager.async_corriger_etoiles("enfant_1", -5, par="parent_a")
    erreur = await _refus(
        tableau, "pizza", "etoiles_insuffisantes", "Il manque 3 étoiles."
    )
    assert erreur["manque"] == 3


@pytest.mark.parametrize(
    ("reglage", "message"),
    [
        ({"boite_a_idees": False}, "La boîte à idées est fermée."),
        ({"etoiles_actives": False}, "Les étoiles sont en pause."),
    ],
)
async def test_boite_fermee_ou_etoiles_en_pause(
    tableau: Kanban, reglage: dict[str, bool], message: str
) -> None:
    """CA20 : boîte fermée, étoiles en pause : conflict, comme en P3-b."""
    await tableau.manager.async_modifier_reglages(**reglage)
    await _refus(tableau, "pizza", "conflict", message)


async def test_un_parent_ne_demande_pas(tableau: Kanban) -> None:
    """5.4 : un parent ne demande pas d'envie (message de P3-b)."""
    parent = await tableau.client("parent_admin")
    erreur = await parent.erreur("envie/proposer", **_demande("pizza"))
    assert (erreur["code"], erreur["message"]) == (
        "unauthorized",
        "Une envie se propose par un enfant.",
    )


# ---------------------------------------------------------------------------
# Par le gestionnaire
# ---------------------------------------------------------------------------


async def test_gestionnaire_ignore_titre_et_picto(tableau: Kanban) -> None:
    """CA10 : avec une envie proposée, le gestionnaire ne prend ni le titre ni
    le picto donnés : ceux de l'envie, à cet instant."""
    manager: KanbanManager = tableau.manager
    ticket, compte = await manager.async_proposer_envie(
        "enfant_1",
        "Titre du client",
        "🎁",
        "quotidien",
        envie_proposee_id=IDS["pizza"],
    )
    assert (ticket.titre, ticket.picto) == ("Pizza", "🍕")
    assert ticket.envie is not None
    assert (ticket.envie.prix, ticket.envie.proposee) == (8, IDS["pizza"])
    assert compte.reserve == 8


async def test_gestionnaire_refus(tableau: Kanban) -> None:
    """CA11 : les mêmes refus, en exceptions du gestionnaire."""
    manager: KanbanManager = tableau.manager
    with pytest.raises(ElementIntrouvable):
        await manager.async_proposer_envie(
            "enfant_1", None, None, "quotidien", envie_proposee_id="x"
        )
    with pytest.raises(NonAutorise):
        await manager.async_proposer_envie(
            "enfant_1",
            None,
            None,
            "quotidien",
            envie_proposee_id=IDS["cinema"],
        )
    await manager.async_archiver_envie_proposee(IDS["pizza"])
    with pytest.raises(ConflitEtat):
        await manager.async_proposer_envie(
            "enfant_1", None, None, "quotidien", envie_proposee_id=IDS["pizza"]
        )
    await manager.async_corriger_etoiles("enfant_2", -10, par="parent_a")
    with pytest.raises(EtoilesInsuffisantes):
        await manager.async_proposer_envie(
            "enfant_2",
            None,
            None,
            "quotidien",
            envie_proposee_id=IDS["cinema"],
        )


async def test_demande_sur_un_ticket_archive_ne_compte_pas(tableau: Kanban) -> None:
    """Q3 : seule une demande en attente (réservée, non archivée) bloque."""
    manager: KanbanManager = tableau.manager
    ticket, _ = await manager.async_proposer_envie(
        "enfant_2", None, None, "quotidien", envie_proposee_id=IDS["cinema"]
    )
    # Fichier modifié à la main : un ticket archivé dont l'envie reste réservée.
    manager._tickets[ticket.id] = type(ticket).from_dict(
        {**ticket.as_dict(), "archive_le": ticket.cree_le.isoformat()}
    )
    ticket2, _ = await manager.async_proposer_envie(
        "enfant_2", None, None, "quotidien", envie_proposee_id=IDS["cinema"]
    )
    assert ticket2.id != ticket.id


def test_envie_proposee_forme_json() -> None:
    """4.1 : forme JSON d'une envie proposée (contrat du panneau)."""
    envie = EnvieProposee.from_dict(
        {
            "id": "e1",
            "titre": "Film",
            "picto": "🎬",
            "prix": 3,
            "pour": "certains",
            "enfants": ["enfant_1"],
            "une_seule_fois": True,
            "ordre": 2,
            "cree_le": "2026-12-09T10:00:00+00:00",
            "maj_le": "2026-12-09T10:00:00+00:00",
        }
    )
    assert envie.as_dict() == {
        "id": "e1",
        "titre": "Film",
        "picto": "🎬",
        "prix": 3,
        "pour": "certains",
        "enfants": ["enfant_1"],
        "une_seule_fois": True,
        "ordre": 2.0,
        "archive": False,
        "version": 1,
        "cree_par": None,
        "cree_le": "2026-12-09T10:00:00+00:00",
        "maj_le": "2026-12-09T10:00:00+00:00",
    }
