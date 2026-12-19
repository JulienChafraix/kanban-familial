"""Limite d'envies par jour dans le gestionnaire (lot P3-k) : CA6 à CA16, CA20.

Horloge figée à midi, heure de Paris : aucun test ne dépend du jour où la
suite tourne.
"""

from __future__ import annotations

import asyncio
from datetime import datetime, timedelta
from typing import Any
from zoneinfo import ZoneInfo

from freezegun.api import FrozenDateTimeFactory
import pytest

from custom_components.kanban_familial.changements import Publication
from custom_components.kanban_familial.const import Statut
from custom_components.kanban_familial.exceptions import (
    ErreurValidation,
    EtoilesInsuffisantes,
    LimiteEnvies,
)
from custom_components.kanban_familial.manager import KanbanManager
from custom_components.kanban_familial.models import Ticket

from .common import disponible, donner_etoiles, reserve
from .conftest import Kanban

PARIS = ZoneInfo("Europe/Paris")
MIDI = datetime(2026, 12, 2, 12, 0, tzinfo=PARIS)


@pytest.fixture
async def manager(kanban: Kanban, freezer: FrozenDateTimeFactory) -> KanbanManager:
    """Le gestionnaire, à Paris à midi ; 40 étoiles pour chaque enfant."""
    await kanban.hass.config.async_set_time_zone("Europe/Paris")
    freezer.move_to(MIDI)
    for enfant in ("enfant_1", "enfant_2"):
        await donner_etoiles(kanban.manager, enfant, 40)
    return kanban.manager


async def _demander(manager: KanbanManager, enfant: str = "enfant_1") -> Ticket:
    """Une envie écrite (5 étoiles) ; renvoie son ticket."""
    ticket, _ = await manager.async_proposer_envie(
        enfant, "Une glace", "🍦", "quotidien"
    )
    return ticket


async def _refusee(manager: KanbanManager) -> None:
    """La demande est refusée par la limite, sans rien écrire ni publier."""
    avant = manager._serialiser()
    recues: list[Publication] = []
    arreter = manager.ecouter(recues.append)
    with pytest.raises(LimiteEnvies) as erreur:
        await _demander(manager)
    arreter()
    assert str(erreur.value) == "C'est tout pour aujourd'hui, reviens demain !"
    assert manager._serialiser() == avant
    assert recues == []


def _jour(manager: KanbanManager, enfant: str = "enfant_1") -> tuple[int, int | str]:
    envies = manager.compte_etoiles(enfant).envies_jour
    return envies.faites, envies.limite


# ---------------------------------------------------------------------------
# Le contrôle
# ---------------------------------------------------------------------------


async def test_sans_limite(manager: KanbanManager) -> None:
    """CA4 : par défaut, rien ne limite, mais le compte est tenu."""
    for _ in range(4):
        await _demander(manager)
    assert _jour(manager) == (4, "aucune")


async def test_limite_de_la_famille(manager: KanbanManager) -> None:
    """CA7, CA12 : la demande N + 1 est refusée ; chaque enfant a son compte."""
    await manager.async_modifier_reglages(limite_envies_jour=2)
    await _demander(manager)
    await _demander(manager)
    assert _jour(manager) == (2, 2)
    await _refusee(manager)
    assert (disponible(manager, "enfant_1"), reserve(manager, "enfant_1")) == (30, 10)
    await _demander(manager, "enfant_2")
    assert _jour(manager, "enfant_2") == (1, 2)


async def test_limite_de_l_enfant_l_emporte(manager: KanbanManager) -> None:
    """CA1 : plus stricte, plus large ou absente."""
    await manager.async_modifier_reglages(limite_envies_jour=2)
    await manager.async_modifier_membre("enfant_1", limite_envies_jour=1)
    await _demander(manager)
    await _refusee(manager)
    await manager.async_modifier_membre("enfant_1", limite_envies_jour=3)
    await _demander(manager)
    await _demander(manager)
    await _refusee(manager)
    await manager.async_modifier_membre("enfant_1", limite_envies_jour="aucune")
    await _demander(manager)
    assert _jour(manager) == (4, "aucune")


async def test_envies_choisies_et_ecrites(manager: KanbanManager) -> None:
    """CA8 : elles comptent ensemble ; la limite vaut pour les deux."""
    pizza = await manager.async_creer_envie_proposee("Pizza", "🍕", 8)
    dessin = await manager.async_creer_envie_proposee("Dessin", "🎨", 1)
    await manager.async_modifier_reglages(limite_envies_jour=2)
    await manager.async_proposer_envie(
        "enfant_1", None, None, "quotidien", envie_proposee_id=pizza.id
    )
    await _demander(manager)
    await _refusee(manager)
    with pytest.raises(LimiteEnvies):
        await manager.async_proposer_envie(
            "enfant_1", None, None, "quotidien", envie_proposee_id=dessin.id
        )


async def test_demandes_simultanees(manager: KanbanManager) -> None:
    """CA9 : à une place de la limite, une seule passe."""
    await manager.async_modifier_reglages(limite_envies_jour=1)
    resultats = await asyncio.gather(
        *(_demander(manager) for _ in range(3)), return_exceptions=True
    )
    assert sum(isinstance(r, LimiteEnvies) for r in resultats) == 2
    assert _jour(manager) == (1, 1)
    assert reserve(manager, "enfant_1") == 5


async def test_limite_avant_les_etoiles(manager: KanbanManager) -> None:
    """CA14 : limite atteinte et étoiles insuffisantes : c'est la limite."""
    await manager.async_corriger_etoiles("enfant_1", -33, "test", par="parent_a")
    await manager.async_modifier_reglages(limite_envies_jour=1)
    await _demander(manager)
    assert disponible(manager, "enfant_1") == 2
    await _refusee(manager)
    await manager.async_modifier_reglages(limite_envies_jour=2)
    with pytest.raises(EtoilesInsuffisantes):
        await _demander(manager)


# ---------------------------------------------------------------------------
# La place d'une demande (CA10 à CA13)
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("geste", ["ecarter", "archiver", "plusieurs", "supprimer"])
async def test_refus_libere_la_place(manager: KanbanManager, geste: str) -> None:
    """CA10 : avant réponse, écarter, archiver ou supprimer rend la place."""
    await manager.async_modifier_reglages(limite_envies_jour=1)
    ticket = await _demander(manager)
    if geste == "supprimer":
        await manager.async_supprimer_ticket(ticket.id)
    elif geste == "plusieurs":
        await manager.async_archiver_tickets([ticket.id])
    else:
        await manager.async_archiver_ticket(ticket.id, ecarter=geste == "ecarter")
    assert _jour(manager) == (0, 1)
    await _demander(manager)
    await _refusee(manager)


@pytest.mark.parametrize("geste", ["rien", "ecarter", "archiver", "supprimer"])
async def test_acceptee_garde_la_place(manager: KanbanManager, geste: str) -> None:
    """CA10 : « Oui », puis écartée, archivée ou supprimée : la place reste prise."""
    await manager.async_modifier_reglages(limite_envies_jour=1)
    ticket = await _demander(manager)
    await manager.async_modifier_ticket(ticket.id, statut=Statut.A_FAIRE)
    if geste in ("ecarter", "archiver"):
        if geste == "ecarter":
            await manager.async_modifier_ticket(ticket.id, statut=Statut.IDEE)
        await manager.async_archiver_ticket(ticket.id, ecarter=geste == "ecarter")
    elif geste == "supprimer":
        await manager.async_supprimer_ticket(ticket.id)
    assert _jour(manager) == (1, 1)
    await _refusee(manager)


async def test_desarchiver_reprend_la_place(manager: KanbanManager) -> None:
    """CA11 : jamais refusé, même au-delà de la limite ; la place se libère
    de nouveau si le parent écarte encore."""
    await manager.async_modifier_reglages(limite_envies_jour=1)
    premiere = await _demander(manager)
    await manager.async_archiver_ticket(premiere.id, ecarter=True)
    await _demander(manager)
    await manager.async_archiver_ticket(premiere.id, False)
    assert _jour(manager) == (2, 1)
    await _refusee(manager)
    await manager.async_archiver_ticket(premiere.id, ecarter=True)
    assert _jour(manager) == (1, 1)
    await _refusee(manager)


async def test_titre_responsable_et_prix_sans_effet(manager: KanbanManager) -> None:
    """CA12 : le compte suit l'enfant qui a demandé, pas le ticket."""
    ticket = await _demander(manager)
    await manager.async_modifier_ticket(
        ticket.id, titre="Autre chose", assignes=["enfant_2"]
    )
    await manager.async_modifier_reglages(prix_envie=2)
    assert _jour(manager) == (1, "aucune")
    assert _jour(manager, "enfant_2") == (0, "aucune")


async def test_limite_abaissee_puis_relevee(manager: KanbanManager) -> None:
    """CA13 : les demandes faites restent ; relevée, la suivante passe."""
    tickets = [await _demander(manager) for _ in range(3)]
    await manager.async_modifier_reglages(limite_envies_jour=2)
    assert _jour(manager) == (3, 2)
    assert all(manager.ticket(t.id).archive_le is None for t in tickets)
    await _refusee(manager)
    await manager.async_modifier_reglages(limite_envies_jour=4)
    await _demander(manager)
    await _refusee(manager)


# ---------------------------------------------------------------------------
# Le jour (CA15, CA16)
# ---------------------------------------------------------------------------


async def test_minuit(manager: KanbanManager, freezer: FrozenDateTimeFactory) -> None:
    """CA15 : 23:59 puis 00:00, sans report ; refuser celle d'hier est sans
    effet sur aujourd'hui."""
    minuit = datetime(2026, 12, 3, tzinfo=PARIS)
    await manager.async_modifier_reglages(limite_envies_jour=1)
    freezer.move_to(minuit - timedelta(minutes=1))
    hier = await _demander(manager)
    await _refusee(manager)
    freezer.move_to(minuit)
    assert _jour(manager) == (0, 1)
    await _demander(manager)
    await _refusee(manager)
    await manager.async_archiver_ticket(hier.id, ecarter=True)
    assert _jour(manager) == (1, 1)
    await _refusee(manager)


async def test_fuseau_de_ha_change(
    manager: KanbanManager, kanban: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """CA16 : à 0 h 30 à Paris, il est encore hier en UTC."""
    await manager.async_modifier_reglages(limite_envies_jour=1)
    await _demander(manager)
    freezer.move_to(datetime(2026, 12, 3, 0, 30, tzinfo=PARIS))
    assert _jour(manager) == (0, 1)
    await kanban.hass.config.async_set_time_zone("UTC")
    assert _jour(manager) == (1, 1)


# ---------------------------------------------------------------------------
# Les réglages (CA2, CA6)
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("valeur", [None, True, 0, 11, "toutes"])
async def test_valeurs_refusees(manager: KanbanManager, valeur: Any) -> None:
    """CA2 : refusées sur le bon champ, rien n'est écrit."""
    avant = manager._serialiser()
    with pytest.raises(ErreurValidation) as erreur:
        await manager.async_modifier_reglages(limite_envies_jour=valeur)
    assert erreur.value.champ == "limite_envies_jour"
    with pytest.raises(ErreurValidation) as erreur:
        await manager.async_modifier_membre("enfant_1", limite_envies_jour=valeur)
    assert erreur.value.champ == "limite_envies_jour"
    assert manager._serialiser() == avant


async def test_enfant_devenu_parent(manager: KanbanManager) -> None:
    """CA6 : sa limite propre tombe dans la même écriture ; elle est refusée
    pour un parent, même demandée avec le changement de rôle."""
    await manager.async_modifier_membre("enfant_1", limite_envies_jour=1)
    with pytest.raises(ErreurValidation) as erreur:
        await manager.async_modifier_membre(
            "enfant_1", role="parent", limite_envies_jour=2
        )
    assert erreur.value.champ == "limite_envies_jour"
    membre = await manager.async_modifier_membre("enfant_1", role="parent")
    assert membre.limite_envies_jour == "famille"
    with pytest.raises(ErreurValidation):
        await manager.async_modifier_membre("parent_a", limite_envies_jour="aucune")
    # « famille » est déjà la valeur d'un parent : permis.
    await manager.async_modifier_membre("parent_a", limite_envies_jour="famille")


async def test_enfant_archive_puis_reactive(manager: KanbanManager) -> None:
    """CA6 : un nouvel enfant suit la famille ; réactivé, il retrouve sa limite."""
    membre = await manager.async_creer_membre("Enfant 3", "enfant", "#be185d")
    assert membre.limite_envies_jour == "famille"
    await manager.async_modifier_membre(membre.id, limite_envies_jour=4)
    archive = await manager.async_archiver_membre(membre.id)
    assert (archive.archive, archive.limite_envies_jour) == (True, 4)
    reactive = await manager.async_archiver_membre(membre.id, False)
    assert (reactive.archive, reactive.limite_envies_jour) == (False, 4)


# ---------------------------------------------------------------------------
# La publication (CA20, R6)
# ---------------------------------------------------------------------------


def _vider(recues: list[Publication]) -> list[tuple[str, str | None]]:
    """(collection, id) de la seule publication reçue ; vide la liste."""
    (publication,) = recues
    recues.clear()
    return [(c.collection.value, c.id) for c in publication.changements]


async def test_membre_disparu(manager: KanbanManager) -> None:
    """Fichier modifié à la main : l'envie d'un membre qui n'existe plus
    s'archive et se publie ; son compte est sans limite."""
    await manager.async_modifier_reglages(limite_envies_jour=1)
    ticket = await _demander(manager)
    del manager._membres["enfant_1"]
    recues: list[Publication] = []
    arreter = manager.ecouter(recues.append)
    await manager.async_archiver_ticket(ticket.id)
    arreter()
    assert len(recues) == 1
    assert manager.ticket(ticket.id).archive_le is not None
    assert reserve(manager, "enfant_1") == 0
    jour = manager.compte_etoiles("enfant_1").envies_jour
    assert (jour.faites, jour.limite) == (0, "aucune")


async def test_comptes_publies_sans_mouvement(manager: KanbanManager) -> None:
    """CA20 : chaque écriture qui change le compte le publie, une seule fois."""
    recues: list[Publication] = []
    ticket = await _demander(manager)
    manager.ecouter(recues.append)
    e1, e2 = ("etoiles", "enfant_1"), ("etoiles", "enfant_2")

    await manager.async_modifier_reglages(limite_envies_jour=1)
    assert _vider(recues) == [("reglages", None), e1, e2]
    # Rien ne change pour les envies du jour : aucun compte n'est publié.
    await manager.async_modifier_reglages(limite_envies_jour=1, prix_envie=4)
    assert _vider(recues) == [("reglages", None)]

    await manager.async_modifier_membre("enfant_2", limite_envies_jour=2)
    assert _vider(recues) == [("membre", "enfant_2"), e2]
    # Enfant 2 a sa propre limite : celle de la famille ne le touche plus.
    await manager.async_modifier_reglages(limite_envies_jour=3)
    assert _vider(recues) == [("reglages", None), e1]

    # Écarter : le remboursement publie déjà le compte, sans doublon (R6).
    # Ensuite, ni désarchiver ni archiver de nouveau n'écrit de mouvement.
    ticket_et_compte = [("ticket", ticket.id), e1]
    await manager.async_archiver_ticket(ticket.id, ecarter=True)
    assert _vider(recues) == ticket_et_compte
    await manager.async_archiver_ticket(ticket.id, False)
    assert _vider(recues) == ticket_et_compte
    await manager.async_archiver_ticket(ticket.id)
    assert _vider(recues) == ticket_et_compte
    await manager.async_archiver_ticket(ticket.id, False)
    assert _vider(recues) == ticket_et_compte
    await manager.async_archiver_tickets([ticket.id])
    assert _vider(recues) == ticket_et_compte
    await manager.async_archiver_ticket(ticket.id, False)
    assert _vider(recues) == ticket_et_compte
    await manager.async_supprimer_ticket(ticket.id)
    assert _vider(recues) == ticket_et_compte


async def test_role_change_publie_le_compte(manager: KanbanManager) -> None:
    """CA20 : sa limite propre tombe, la limite effective change."""
    await manager.async_modifier_membre("enfant_1", limite_envies_jour=1)
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    await manager.async_modifier_membre("enfant_1", role="parent")
    (publication,) = recues
    (compte,) = [c for c in publication.changements if c.collection.value == "etoiles"]
    assert (compte.id, compte.objet.envies_jour.limite) == ("enfant_1", "aucune")
    assert compte.objet.mouvements == ()
