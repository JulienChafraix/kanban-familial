"""Envies proposées (P3-h) et coups de main à vérifier (P3-g), ensemble.

Après le rebase sur P3-g : une envie ne rapporte jamais d'étoile, donc
jamais d'attente, même pour un enfant soumis et un geste du mode enfants ;
le retrait « Une seule fois » se fait dans la même écriture que le débit ;
les étoiles en attente ne se dépensent pas (le prix se mesure au disponible).

Jeu neutre : Parent A et Parent B, Enfant 1 et Enfant 2 (fixture ``famille``).
"""

from __future__ import annotations

import pytest

from custom_components.kanban_familial.changements import Publication
from custom_components.kanban_familial.const import EtatEnvie, Nature, Statut
from custom_components.kanban_familial.exceptions import EtoilesInsuffisantes
from custom_components.kanban_familial.manager import KanbanManager

from .common import (
    disponible,
    donner_etoiles,
    en_attente_de,
    origine_enfant,
    origine_parent,
    reserve,
    soumettre,
)

pytestmark = pytest.mark.usefixtures("famille", "langue_fr")


def _ecouter(manager: KanbanManager) -> list[Publication]:
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    return recues


async def test_oui_en_mode_enfants_debite_et_retire_sans_attente(
    manager: KanbanManager,
) -> None:
    """Un parent en mode enfants dit oui à l'envie d'un enfant soumis : débit,
    retrait « Une seule fois » dans la même publication, aucune attente."""
    await soumettre(manager, "enfant_1")
    await donner_etoiles(manager, "enfant_1", 10)
    envie = await manager.async_creer_envie_proposee(
        "Choisir le film", "🎬", 3, une_seule_fois=True
    )
    ticket, _ = await manager.async_proposer_envie(
        "enfant_1",
        None,
        None,
        "quotidien",
        envie_proposee_id=envie.id,
        origine=origine_enfant("enfant_1"),
    )
    recues = _ecouter(manager)
    accorde = await manager.async_modifier_ticket(
        ticket.id,
        statut=Statut.A_FAIRE,
        origine=origine_parent(mode_enfants=True),
    )
    assert accorde.envie is not None
    assert accorde.envie.etat == EtatEnvie.DEBITEE
    assert accorde.nature == Nature.OBLIGATOIRE
    assert accorde.verification is None
    assert manager.envie_proposee(envie.id).archive is True
    (publication,) = recues
    assert [c.collection.value for c in publication.changements] == [
        "ticket",
        "envie_proposee",
        "etoiles",
    ]
    assert publication.etapes == ()
    assert (disponible(manager, "enfant_1"), reserve(manager, "enfant_1")) == (7, 0)

    # L'enfant la passe dans Fait : ni étoile, ni attente.
    fait = await manager.async_modifier_ticket(
        ticket.id, statut=Statut.FAIT, origine=origine_enfant("enfant_1")
    )
    assert fait.verification is None
    assert manager.tickets_a_verifier() == []
    assert manager.etoiles_en_attente() == {}
    assert disponible(manager, "enfant_1") == 7


async def test_etoile_en_attente_ne_se_depense_pas(manager: KanbanManager) -> None:
    """Le prix d'une envie proposée se mesure au disponible, sans l'étoile
    qui attend un parent ; validée, elle rend l'envie accessible."""
    attente = await en_attente_de(manager, "enfant_1")
    await donner_etoiles(manager, "enfant_1", 4)
    envie = await manager.async_creer_envie_proposee("Choisir le dessert", "🍨", 5)
    assert manager.etoiles_en_attente() == {"enfant_1": 1}
    with pytest.raises(EtoilesInsuffisantes) as err:
        await manager.async_proposer_envie(
            "enfant_1", None, None, "quotidien", envie_proposee_id=envie.id
        )
    assert err.value.manque == 1
    assert reserve(manager, "enfant_1") == 0

    await manager.async_verifier_coup_de_main(
        attente.id, decision="valider", origine=origine_parent()
    )
    assert manager.etoiles_en_attente() == {}
    ticket, compte = await manager.async_proposer_envie(
        "enfant_1", None, None, "quotidien", envie_proposee_id=envie.id
    )
    assert ticket.envie is not None
    assert (ticket.envie.prix, ticket.envie.proposee) == (5, envie.id)
    assert (compte.disponible, compte.reserve) == (0, 5)
