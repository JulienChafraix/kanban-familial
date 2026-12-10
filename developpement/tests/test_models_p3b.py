"""Modèle du lot P3-b : avatar kawaii, envie, mouvement d'étoiles, réglages (CA2)."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

import pytest

from custom_components.kanban_familial.const import (
    AVATARS_KAWAII,
    CauseMouvement,
    EtatEnvie,
    Statut,
    TypeMouvement,
)
from custom_components.kanban_familial.exceptions import (
    ErreurValidation,
    EtoilesInsuffisantes,
)
from custom_components.kanban_familial.manager import KanbanManager
from custom_components.kanban_familial.models import (
    Envie,
    Membre,
    MouvementEtoiles,
    Reglages,
    Ticket,
    valider_avatar_kawaii,
)

from .test_models import MAINTENANT, _membre, _ticket


def _mouvement(**changements: Any) -> dict[str, Any]:
    return {
        "id": "m1",
        "membre": "enfant_1",
        "type": "gain",
        "montant": 1,
        "reserve": 0,
        "ticket_id": "t1",
        "titre": "Mettre la table",
        "cause": "fait",
        "motif": None,
        "par": None,
        "plancher": False,
        "le": "2026-11-30T09:00:00+00:00",
        **changements,
    }


# ---------------------------------------------------------------------------
# Avatar kawaii
# ---------------------------------------------------------------------------


def test_catalogue_avatars() -> None:
    """CA2 : douze avatars, identifiants bien formés et distincts."""
    assert len(AVATARS_KAWAII) == 12
    assert len(set(AVATARS_KAWAII)) == 12
    for ident in AVATARS_KAWAII:
        assert valider_avatar_kawaii(ident) == ident
        assert Membre.from_dict(_membre(avatar_kawaii=ident)).avatar_kawaii == ident


def test_avatar_kawaii_lecture() -> None:
    """CA2 : à la lecture, toute forme [a-z0-9_-]{1,32} passe ; None par défaut."""
    assert Membre.from_dict(_membre()).avatar_kawaii is None
    membre = Membre.from_dict(_membre(avatar_kawaii="licorne_2"))
    assert membre.avatar_kawaii == "licorne_2"
    assert membre.as_dict()["avatar_kawaii"] == "licorne_2"
    assert Membre.from_dict(membre.as_dict()) == membre
    for invalide in ("", "Chat", "chat!", "a" * 33, 3, ["chat"], "kawaii:chat"):
        with pytest.raises(ErreurValidation) as err:
            Membre.from_dict(_membre(avatar_kawaii=invalide))
        assert err.value.champ == "avatar_kawaii"


def test_avatar_kawaii_ecriture() -> None:
    """CA2 : à l'écriture, seul un identifiant du catalogue est accepté."""
    for invalide in ("licorne", "", None, "CHAT", 1):
        with pytest.raises(ErreurValidation) as err:
            valider_avatar_kawaii(invalide)
        assert err.value.champ == "avatar_kawaii"


async def test_avatar_kawaii_gestionnaire(manager: KanbanManager) -> None:
    """CA2 : création et modification contrôlées ; un inconnu stocké reste."""
    membre = await manager.async_creer_membre(
        "Enfant 1", "enfant", "#0891b2", avatar_kawaii="chat"
    )
    assert membre.avatar_kawaii == "chat"
    with pytest.raises(ErreurValidation) as err:
        await manager.async_creer_membre(
            "Enfant 2", "enfant", "#65a30d", avatar_kawaii="licorne"
        )
    assert err.value.champ == "avatar_kawaii"
    assert [m.id for m in manager.membres()] == ["enfant_1"]
    with pytest.raises(ErreurValidation):
        await manager.async_modifier_membre("enfant_1", avatar_kawaii="licorne")
    assert manager.membre("enfant_1").avatar_kawaii == "chat"
    membre = await manager.async_modifier_membre("enfant_1", avatar_kawaii="hibou")
    assert membre.avatar_kawaii == "hibou"
    membre = await manager.async_modifier_membre("enfant_1", avatar_kawaii=None)
    assert membre.avatar_kawaii is None
    # Un identifiant inconnu déjà stocké (version plus récente) n'empêche pas
    # de modifier un autre champ.
    manager._membres["enfant_1"] = Membre.from_dict(
        {**manager.membre("enfant_1").as_dict(), "avatar_kawaii": "licorne"}
    )
    membre = await manager.async_modifier_membre("enfant_1", couleur="#123456")
    assert (membre.couleur, membre.avatar_kawaii) == ("#123456", "licorne")


# ---------------------------------------------------------------------------
# Envie
# ---------------------------------------------------------------------------


def test_envie_lecture_ecriture() -> None:
    """CA2 : l'envie se lit et s'écrit ; absente, elle vaut None."""
    assert Ticket.from_dict(_ticket()).envie is None
    assert Ticket.from_dict(_ticket()).as_dict()["envie"] is None
    ticket = Ticket.from_dict(
        _ticket(
            statut="idee",
            envie={"membre": "enfant_1", "prix": 5, "etat": "reservee"},
        )
    )
    ticket.valider()
    assert ticket.envie == Envie(membre="enfant_1", prix=5, etat=EtatEnvie.RESERVEE)
    assert ticket.as_dict()["envie"] == {
        "membre": "enfant_1",
        "prix": 5,
        "etat": "reservee",
        # P3-h : une envie écrite (ou lue d'un fichier 1.10).
        "proposee": None,
    }
    assert Ticket.from_dict(ticket.as_dict()) == ticket
    for invalide in (
        {"membre": "enfant_1", "prix": 0, "etat": "reservee"},
        {"membre": "enfant_1", "prix": "5", "etat": "reservee"},
        {"membre": "", "prix": 5, "etat": "reservee"},
        {"membre": "enfant_1", "prix": 5, "etat": "offerte"},
        {"membre": "enfant_1", "prix": 5},
        "envie",
    ):
        with pytest.raises(ErreurValidation):
            Ticket.from_dict(_ticket(statut="idee", envie=invalide))


@pytest.mark.parametrize("statut", [s for s in Statut if s != Statut.IDEE])
def test_envie_reservee_reste_en_idee(statut: Statut) -> None:
    """CA2 : une envie réservée est forcément en Idées ; débitée, elle peut sortir."""
    attente = {"motif": "Plus tard"} if statut == Statut.EN_ATTENTE else None
    reservee = Ticket.from_dict(
        _ticket(
            statut=statut,
            attente=attente,
            envie={"membre": "enfant_1", "prix": 5, "etat": "reservee"},
        )
    )
    with pytest.raises(ErreurValidation) as err:
        reservee.valider()
    assert err.value.champ == "envie"
    for etat in ("debitee", "remboursee"):
        Ticket.from_dict(
            _ticket(
                statut=statut,
                attente=attente,
                envie={"membre": "enfant_1", "prix": 5, "etat": etat},
            )
        ).valider()


# ---------------------------------------------------------------------------
# Mouvement d'étoiles
# ---------------------------------------------------------------------------


def test_mouvement_aller_retour() -> None:
    """CA2 : un mouvement se lit et s'écrit ; montant et réservé signés."""
    mouvement = MouvementEtoiles.from_dict(
        _mouvement(type="reservation", montant=-5, reserve=5, cause="envie")
    )
    assert mouvement.type is TypeMouvement.RESERVATION
    assert mouvement.cause is CauseMouvement.ENVIE
    assert (mouvement.montant, mouvement.reserve) == (-5, 5)
    assert mouvement.le == datetime(2026, 11, 30, 9, tzinfo=UTC)
    assert MouvementEtoiles.from_dict(mouvement.as_dict()) == mouvement
    assert mouvement.as_dict() == _mouvement(
        type="reservation", montant=-5, reserve=5, cause="envie"
    )
    correction = MouvementEtoiles.from_dict(
        _mouvement(
            type="correction",
            montant=-2,
            ticket_id=None,
            titre=None,
            cause="correction",
            motif="anniversaire",
            par="parent_a",
        )
    )
    correction.valider()
    assert (correction.ticket_id, correction.motif) == (None, "anniversaire")
    plancher = MouvementEtoiles.from_dict(
        _mouvement(type="retrait", montant=0, cause="sortie_fait", plancher=True)
    )
    assert plancher.plancher is True
    # Champs facultatifs absents : valeurs par défaut.
    minimal = {
        "id": "m9",
        "membre": "enfant_2",
        "type": "debit",
        "cause": "validee",
        "le": MAINTENANT,
    }
    lu = MouvementEtoiles.from_dict(minimal)
    assert (lu.montant, lu.reserve, lu.plancher, lu.par) == (0, 0, False, None)


@pytest.mark.parametrize(
    "invalide",
    [
        {"type": "bonus"},
        {"cause": "cadeau"},
        {"id": ""},
        {"membre": None},
        {"montant": 1.5},
        {"montant": True},
        {"reserve": "2"},
        {"montant": 2**53},
        {"montant": -(2**53)},
        {"plancher": 1},
        {"le": "hier"},
        {"titre": 3},
    ],
)
def test_mouvement_invalide(invalide: dict[str, Any]) -> None:
    """CA1, CA2 : un mouvement mal formé est refusé à la lecture."""
    with pytest.raises(ErreurValidation):
        MouvementEtoiles.from_dict(_mouvement(**invalide))


def test_mouvement_motif_trop_long() -> None:
    """CA2 : le motif d'une correction fait 200 caractères au plus."""
    MouvementEtoiles.from_dict(_mouvement(motif="x" * 200)).valider()
    with pytest.raises(ErreurValidation) as err:
        MouvementEtoiles.from_dict(_mouvement(motif="x" * 201)).valider()
    assert err.value.champ == "motif"


# ---------------------------------------------------------------------------
# Réglages et erreur
# ---------------------------------------------------------------------------


def test_reglages_etoiles() -> None:
    """CA2 : etoiles_actives (vrai) et prix_envie (5, au moins 1 à la lecture)."""
    reglages = Reglages.from_dict({})
    assert (reglages.etoiles_actives, reglages.prix_envie) == (True, 5)
    lus = Reglages.from_dict({"etoiles_actives": False, "prix_envie": 30})
    assert (lus.etoiles_actives, lus.prix_envie) == (False, 30)
    assert Reglages.from_dict(lus.as_dict()) == lus
    for invalide in (
        {"prix_envie": 0},
        {"prix_envie": "5"},
        {"prix_envie": True},
        {"etoiles_actives": 1},
    ):
        with pytest.raises(ErreurValidation):
            Reglages.from_dict(invalide)


def test_etoiles_insuffisantes() -> None:
    """CA8 : l'erreur garde le manque et le dit en français."""
    assert EtoilesInsuffisantes(2).manque == 2
    assert str(EtoilesInsuffisantes(2)) == "Il manque 2 étoiles."
    assert str(EtoilesInsuffisantes(1)) == "Il manque 1 étoile."
