"""Envies (lot P3-b, 3.2) : réservation, débit, remboursement, CA8."""

from __future__ import annotations

import logging
from typing import Any

import pytest

from custom_components.kanban_familial.changements import Publication
from custom_components.kanban_familial.const import EtatEnvie, Nature, TypeMouvement
from custom_components.kanban_familial.exceptions import (
    ConflitEtat,
    ErreurValidation,
    EtoilesInsuffisantes,
)
from custom_components.kanban_familial.manager import KanbanManager

from .common import appeler_action, disponible, donner_etoiles, mouvements, reserve
from .conftest import Kanban


def _ecouter(manager: KanbanManager) -> list[Publication]:
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    return recues


async def _envie(
    manager: KanbanManager, enfant: str = "enfant_1", **champs: Any
) -> Any:
    ticket, _ = await manager.async_proposer_envie(
        enfant,
        champs.pop("titre", "Choisir le film du vendredi"),
        champs.pop("picto", "🎬"),
        champs.pop("projet", "quotidien"),
        **champs,
    )
    return ticket


@pytest.fixture
async def riche(manager: KanbanManager, famille: dict[str, Any]) -> KanbanManager:
    """La famille neutre ; Enfant 1 a 7 étoiles."""
    await donner_etoiles(manager, "enfant_1", 7)
    return manager


@pytest.fixture
async def tableau_riche(kanban: Kanban) -> Kanban:
    """Le tableau de test ; Enfant 1 et Enfant 2 ont 7 étoiles chacun."""
    await donner_etoiles(kanban.manager, "enfant_1", 7)
    await donner_etoiles(kanban.manager, "enfant_2", 7)
    return kanban


# ---------------------------------------------------------------------------
# Proposition
# ---------------------------------------------------------------------------


async def test_proposition(riche: KanbanManager) -> None:
    """CA8 : idée assignée à l'enfant, obligatoire, envie réservée ; réservation ;
    une publication (ticket puis compte)."""
    manager = riche
    recues = _ecouter(manager)
    ticket, compte = await manager.async_proposer_envie(
        "enfant_1", "Choisir le film du vendredi", "🎬", "quotidien"
    )
    assert (ticket.statut, ticket.assignes, ticket.cree_par, ticket.nature) == (
        "idee",
        ("enfant_1",),
        "enfant_1",
        Nature.OBLIGATOIRE,
    )
    assert ticket.picto == "🎬"
    assert ticket.envie is not None
    assert (ticket.envie.membre, ticket.envie.prix, ticket.envie.etat) == (
        "enfant_1",
        5,
        EtatEnvie.RESERVEE,
    )
    (reservation,) = mouvements(manager, ticket.id)
    assert (
        reservation.type,
        reservation.montant,
        reservation.reserve,
        reservation.cause,
    ) == (TypeMouvement.RESERVATION, -5, 5, "envie")
    assert (compte.disponible, compte.reserve) == (2, 5)
    (publication,) = recues
    assert [(c.collection.value, c.action.value) for c in publication.changements] == [
        ("ticket", "cree"),
        ("etoiles", "modifie"),
    ]


async def test_etoiles_insuffisantes_rien_n_est_ecrit(
    manager: KanbanManager, famille: dict[str, Any], hass_storage: dict[str, Any]
) -> None:
    """CA8 : disponible inférieur au prix : manque, et rien n'est écrit."""
    await donner_etoiles(manager, "enfant_1", 2)
    avant = (len(manager.tickets()), len(mouvements(manager)))
    fichier = hass_storage["kanban_familial"]["data"]
    recues = _ecouter(manager)
    with pytest.raises(EtoilesInsuffisantes) as err:
        await _envie(manager)
    assert err.value.manque == 3
    assert str(err.value) == "Il manque 3 étoiles."
    assert (len(manager.tickets()), len(mouvements(manager))) == avant
    assert recues == []
    assert hass_storage["kanban_familial"]["data"] is fichier
    assert disponible(manager, "enfant_1") == 2


async def test_deux_propositions_de_suite(riche: KanbanManager) -> None:
    """CL10 : deux envies distinctes ; la seconde est refusée s'il ne reste pas
    assez d'étoiles."""
    await _envie(riche)
    with pytest.raises(EtoilesInsuffisantes) as err:
        await _envie(riche)
    assert err.value.manque == 3
    assert (disponible(riche, "enfant_1"), reserve(riche, "enfant_1")) == (2, 5)


@pytest.mark.parametrize(
    ("champs", "champ"),
    [
        ({"picto": ""}, "picto"),
        ({"picto": "abc"}, "picto"),
        ({"titre": " "}, "titre"),
        ({"projet": "inconnu"}, "projet"),
    ],
)
async def test_proposition_invalide(
    riche: KanbanManager, champs: dict[str, Any], champ: str
) -> None:
    """CA8 : picto obligatoire, titre, projet connu ; rien n'est écrit."""
    with pytest.raises(ErreurValidation) as err:
        await _envie(riche, **champs)
    assert err.value.champ == champ
    assert reserve(riche, "enfant_1") == 0


async def test_projet_archive_refuse(riche: KanbanManager) -> None:
    """CA8 : un projet archivé est refusé."""
    await riche.async_modifier_projet("vacances", archive=True)
    with pytest.raises(ErreurValidation, match="archivé"):
        await _envie(riche, projet="vacances")


async def test_proposee_par_un_parent_ou_un_archive(riche: KanbanManager) -> None:
    """CA8 : le gestionnaire refuse aussi un parent et un enfant archivé."""
    with pytest.raises(ErreurValidation):
        await _envie(riche, "parent_a")
    await riche.async_archiver_membre("enfant_2")
    with pytest.raises(ErreurValidation):
        await _envie(riche, "enfant_2")


async def test_etoiles_en_pause_ou_boite_fermee(riche: KanbanManager) -> None:
    """CA8, CA13 : étoiles en pause ou boîte fermée : conflit, rien n'est écrit."""
    await riche.async_modifier_reglages(etoiles_actives=False)
    with pytest.raises(ConflitEtat, match=r"Les étoiles sont en pause."):
        await _envie(riche)
    await riche.async_modifier_reglages(etoiles_actives=True, boite_a_idees=False)
    with pytest.raises(ConflitEtat, match=r"La boîte à idées est fermée."):
        await _envie(riche)
    assert reserve(riche, "enfant_1") == 0


# ---------------------------------------------------------------------------
# Validation par chaque voie : débit
# ---------------------------------------------------------------------------


def _debit_verifie(manager: KanbanManager, ticket_id: str, par: str | None) -> None:
    ticket = manager.ticket(ticket_id)
    assert ticket.statut != "idee"
    assert ticket.envie is not None
    assert ticket.envie.etat == EtatEnvie.DEBITEE
    assert ticket.nature == Nature.OBLIGATOIRE
    _reservation, debit = mouvements(manager, ticket_id)
    assert (debit.type, debit.montant, debit.reserve, debit.cause, debit.par) == (
        TypeMouvement.DEBIT,
        0,
        -5,
        "validee",
        par,
    )
    assert (disponible(manager, "enfant_1"), reserve(manager, "enfant_1")) == (2, 0)


async def test_validation_par_ticket_valider(tableau_riche: Kanban) -> None:
    """CA8 : ticket/valider débite ; la nature reste obligatoire, même demandée."""
    kanban = tableau_riche
    ticket = await _envie(kanban.manager)
    parent = await kanban.client("parent_admin")
    version = kanban.manager.ticket(ticket.id).version
    await parent.ok(
        "ticket/valider", ticket_id=ticket.id, version=version, nature="coup_de_main"
    )
    _debit_verifie(kanban.manager, ticket.id, "parent_a")


async def test_validation_par_glisser(tableau_riche: Kanban) -> None:
    """CA8 : un parent glisse l'envie hors d'Idées (ticket/deplacer) : débit."""
    kanban = tableau_riche
    ticket = await _envie(kanban.manager)
    parent = await kanban.client("parent")
    version = kanban.manager.ticket(ticket.id).version
    await parent.ok(
        "ticket/deplacer", ticket_id=ticket.id, version=version, statut="en_cours"
    )
    _debit_verifie(kanban.manager, ticket.id, "parent_b")


async def test_validation_par_la_fiche(tableau_riche: Kanban) -> None:
    """CA8 : ticket/modifier (fiche) qui sort l'envie d'Idées : débit."""
    kanban = tableau_riche
    ticket = await _envie(kanban.manager)
    parent = await kanban.client("admin")
    version = kanban.manager.ticket(ticket.id).version
    await parent.ok(
        "ticket/modifier",
        ticket_id=ticket.id,
        version=version,
        statut="a_faire",
        titre="Film du vendredi",
    )
    _debit_verifie(kanban.manager, ticket.id, None)


async def test_validation_par_move_ticket(tableau_riche: Kanban) -> None:
    """CA8 : l'action move_ticket (automatisation) débite aussi."""
    kanban = tableau_riche
    ticket = await _envie(kanban.manager)
    await appeler_action(
        kanban.hass, "move_ticket", ticket_id=ticket.id, statut="a_faire"
    )
    _debit_verifie(kanban.manager, ticket.id, None)


async def test_envie_faite_ne_rapporte_rien(riche: KanbanManager) -> None:
    """CA8 : une envie validée puis faite ne rapporte aucune étoile."""
    ticket = await _envie(riche)
    await riche.async_modifier_ticket(ticket.id, statut="a_faire")
    await riche.async_modifier_ticket(ticket.id, nature="coup_de_main")
    await riche.async_modifier_ticket(ticket.id, statut="fait")
    assert [m.type for m in mouvements(riche, ticket.id)] == [
        TypeMouvement.RESERVATION,
        TypeMouvement.DEBIT,
    ]
    assert disponible(riche, "enfant_1") == 2


# ---------------------------------------------------------------------------
# Écart, archivage, suppression : remboursement
# ---------------------------------------------------------------------------


def _rembourse(manager: KanbanManager, ticket_id: str, cause: str) -> None:
    rendu = mouvements(manager, ticket_id)[-1]
    assert (rendu.type, rendu.montant, rendu.reserve, rendu.cause) == (
        TypeMouvement.REMBOURSEMENT,
        5,
        -5,
        cause,
    )
    assert (disponible(manager, "enfant_1"), reserve(manager, "enfant_1")) == (7, 0)


async def test_ecarter_rembourse(tableau_riche: Kanban) -> None:
    """CA8 : ticket/ecarter rend les étoiles (cause ecartee)."""
    kanban = tableau_riche
    ticket = await _envie(kanban.manager)
    parent = await kanban.client("parent_admin")
    recues = _ecouter(kanban.manager)
    version = kanban.manager.ticket(ticket.id).version
    await parent.ok("ticket/ecarter", ticket_id=ticket.id, version=version)
    _rembourse(kanban.manager, ticket.id, "ecartee")
    envie = kanban.manager.ticket(ticket.id).envie
    assert envie is not None
    assert envie.etat == EtatEnvie.REMBOURSEE
    assert [(c.collection.value, c.action.value) for c in recues[0].changements] == [
        ("ticket", "archive"),
        ("etoiles", "modifie"),
    ]


async def test_archiver_rembourse(tableau_riche: Kanban) -> None:
    """CA8 : ticket/archiver rend les étoiles (cause archivee)."""
    kanban = tableau_riche
    ticket = await _envie(kanban.manager)
    parent = await kanban.client("parent_admin")
    version = kanban.manager.ticket(ticket.id).version
    await parent.ok("ticket/archiver", ticket_id=ticket.id, version=version)
    _rembourse(kanban.manager, ticket.id, "archivee")


async def test_supprimer_rembourse(tableau_riche: Kanban) -> None:
    """CA8 : ticket/supprimer rend les étoiles (cause supprimee)."""
    kanban = tableau_riche
    ticket = await _envie(kanban.manager)
    parent = await kanban.client("parent_admin")
    version = kanban.manager.ticket(ticket.id).version
    await parent.ok("ticket/supprimer", ticket_id=ticket.id, version=version)
    _rembourse(kanban.manager, ticket.id, "supprimee")
    assert (
        mouvements(kanban.manager, ticket.id)[-1].titre == "Choisir le film du vendredi"
    )


async def test_archivage_en_lot_rembourse(riche: KanbanManager) -> None:
    """CA8 : l'archivage en lot (retrait todo, archive_done) rend les étoiles.

    Une envie, toujours en Idées, n'apparaît pas dans les listes todo : la
    voie n'est atteinte que par un appel du gestionnaire, gardé par prudence.
    """
    ticket = await _envie(riche)
    await riche.async_archiver_tickets([ticket.id])
    _rembourse(riche, ticket.id, "archivee")


async def test_debitee_puis_ecartee_non_remboursee(riche: KanbanManager) -> None:
    """CA8, Q3 : une envie validée, remise en Idées puis écartée, ne rend rien."""
    ticket = await _envie(riche)
    await riche.async_modifier_ticket(ticket.id, statut="a_faire")
    await riche.async_modifier_ticket(ticket.id, statut="idee")
    await riche.async_archiver_ticket(ticket.id, ecarter=True)
    assert [m.type for m in mouvements(riche, ticket.id)] == [
        TypeMouvement.RESERVATION,
        TypeMouvement.DEBIT,
    ]
    assert (disponible(riche, "enfant_1"), reserve(riche, "enfant_1")) == (2, 0)
    # Revalidée, elle ne coûte rien de plus.
    await riche.async_archiver_ticket(ticket.id, False)
    await riche.async_modifier_ticket(ticket.id, statut="a_faire")
    assert len(mouvements(riche, ticket.id)) == 2


async def test_remboursee_desarchivee_puis_validee_gratuite(
    riche: KanbanManager,
) -> None:
    """CA8 : une envie remboursée, désarchivée puis validée ne coûte rien."""
    ticket = await _envie(riche)
    await riche.async_archiver_ticket(ticket.id)
    await riche.async_archiver_ticket(ticket.id, False)
    assert riche.ticket(ticket.id).statut == "idee"
    assert reserve(riche, "enfant_1") == 0
    await riche.async_modifier_ticket(ticket.id, statut="a_faire")
    ticket = riche.ticket(ticket.id)
    assert ticket.envie is not None
    assert ticket.envie.etat == EtatEnvie.REMBOURSEE
    assert ticket.nature == Nature.OBLIGATOIRE
    assert len(mouvements(riche, ticket.id)) == 2
    assert disponible(riche, "enfant_1") == 7


async def test_prix_change_entre_temps(riche: KanbanManager) -> None:
    """CA8 : changer le prix ne change pas les envies déjà réservées."""
    premiere = await _envie(riche)
    await riche.async_modifier_reglages(prix_envie=2)
    deuxieme = await _envie(riche, titre="Choisir le dessert", picto="🍨")
    assert (disponible(riche, "enfant_1"), reserve(riche, "enfant_1")) == (0, 7)
    await riche.async_modifier_ticket(premiere.id, statut="a_faire")
    await riche.async_archiver_ticket(deuxieme.id, ecarter=True)
    assert mouvements(riche, premiere.id)[-1].reserve == -5
    assert mouvements(riche, deuxieme.id)[-1].montant == 2
    assert (disponible(riche, "enfant_1"), reserve(riche, "enfant_1")) == (2, 0)


async def test_reservees_se_reglent_meme_en_pause(riche: KanbanManager) -> None:
    """CA8, CL12 : étoiles en pause, les envies réservées se débitent et se
    remboursent toujours."""
    premiere = await _envie(riche, titre="Une histoire en plus", picto="📖")
    await riche.async_modifier_reglages(prix_envie=1)
    deuxieme = await _envie(riche, titre="Choisir le dessert", picto="🍨")
    await riche.async_modifier_reglages(etoiles_actives=False)
    await riche.async_modifier_ticket(premiere.id, statut="a_faire")
    await riche.async_supprimer_ticket(deuxieme.id)
    assert (disponible(riche, "enfant_1"), reserve(riche, "enfant_1")) == (2, 0)


async def test_reserve_insuffisant_defensif(
    riche: KanbanManager, caplog: pytest.LogCaptureFixture
) -> None:
    """3.2.2 : réservé inférieur au prix (fichier modifié) : on ne prend que ce
    qui est réservé, avec un avertissement."""
    ticket = await _envie(riche)
    riche._reserves["enfant_1"] = 2
    with caplog.at_level(logging.WARNING):
        await riche.async_modifier_ticket(ticket.id, statut="a_faire")
    assert mouvements(riche, ticket.id)[-1].reserve == -2
    assert "seules celles-ci sont prises" in caplog.text
