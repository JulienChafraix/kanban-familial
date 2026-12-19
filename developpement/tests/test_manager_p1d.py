"""Gestionnaire, lot P1-d : natures, sortie de « Idées », suppressions, écrans.

CA5, CA7, CA11, CA15.
"""

from __future__ import annotations

from typing import Any

import pytest

from custom_components.kanban_familial.changements import (
    Action,
    Collection,
    Publication,
)
from custom_components.kanban_familial.const import Nature, Statut
from custom_components.kanban_familial.exceptions import (
    ConflitReference,
    ElementIntrouvable,
)
from custom_components.kanban_familial.manager import KanbanManager

from .common import HORLOGE_FIXE

# ---------------------------------------------------------------------------
# CA5 : nature à la création
# ---------------------------------------------------------------------------


async def test_nature_par_defaut_du_projet(manager: KanbanManager) -> None:
    """CA5 : sans nature, celle du projet ; avec, celle donnée."""
    assert (await manager.async_creer_ticket("Devoirs", "ecole")).nature is (
        Nature.OBLIGATOIRE
    )
    assert (await manager.async_creer_ticket("Vaisselle", "maison")).nature is (
        Nature.COUP_DE_MAIN
    )
    choisi = await manager.async_creer_ticket(
        "Exposé", "ecole", nature="coup_de_main", picto="📚"
    )
    assert (choisi.nature, choisi.picto) == (Nature.COUP_DE_MAIN, "📚")


async def test_nature_par_defaut_changee_sans_effet(manager: KanbanManager) -> None:
    """CA5, CL6 : changer la nature par défaut d'un projet ne touche aucun ticket."""
    ticket = await manager.async_creer_ticket("Vaisselle", "maison")
    avant = manager.ticket(ticket.id)
    projet = await manager.async_modifier_projet(
        "maison", nature_par_defaut="obligatoire"
    )
    assert projet.nature_par_defaut is Nature.OBLIGATOIRE
    assert manager.ticket(ticket.id) == avant
    assert (await manager.async_creer_ticket("Linge", "maison")).nature is (
        Nature.OBLIGATOIRE
    )


async def test_creer_projet_avec_nature(manager: KanbanManager) -> None:
    """CA5 : un projet créé est en coup de main par défaut, ou selon le choix."""
    jardin = await manager.async_creer_projet("Jardin", "mdi:flower", "#22aa44")
    assert jardin.nature_par_defaut is Nature.COUP_DE_MAIN
    piano = await manager.async_creer_projet(
        "Piano", "mdi:piano", "#22aa44", "obligatoire"
    )
    assert piano.nature_par_defaut is Nature.OBLIGATOIRE


# ---------------------------------------------------------------------------
# CA7 : sortie de « Idées »
# ---------------------------------------------------------------------------


async def _idee(manager: KanbanManager, projet: str = "maison") -> str:
    """Idée d'enfant : obligatoire, comme la force la création par un enfant."""
    ticket = await manager.async_creer_ticket(
        "Cabane", projet, statut="idee", nature="obligatoire"
    )
    return ticket.id


@pytest.mark.parametrize(
    ("changements", "attendue"),
    [
        ({"statut": "a_faire"}, Nature.COUP_DE_MAIN),
        ({"statut": "en_cours"}, Nature.COUP_DE_MAIN),
        ({"statut": "a_faire", "projet": "ecole"}, Nature.OBLIGATOIRE),
        ({"statut": "a_faire", "nature": "obligatoire"}, Nature.OBLIGATOIRE),
        ({"titre": "Grande cabane"}, Nature.OBLIGATOIRE),
    ],
)
async def test_sortie_d_idee(
    manager: KanbanManager, changements: dict[str, Any], attendue: Nature
) -> None:
    """CA7 : hors de « Idées » sans nature, celle du projet final ; sinon celle donnée.

    Une modification qui laisse le ticket en idée ne touche pas sa nature.
    """
    ident = await _idee(manager)
    ticket = await manager.async_modifier_ticket(ident, **changements)
    assert ticket.nature is attendue


async def test_ticket_existant_garde_sa_nature(manager: KanbanManager) -> None:
    """CL5 : changer le projet d'un ticket hors idée ne recalcule pas sa nature."""
    ticket = await manager.async_creer_ticket("Vaisselle", "maison")
    deplace = await manager.async_modifier_ticket(
        ticket.id, projet="ecole", statut="en_cours"
    )
    assert deplace.nature is Nature.COUP_DE_MAIN


async def test_modification_atomique(
    manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """CA10 : une écriture, une version de plus, un seul changement publié."""
    ticket = await manager.async_creer_ticket("Pain", "maison", groupe="enfants")
    pris = await manager.async_prendre_ticket(ticket.id, "enfant_1")
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    nouveau = await manager.async_modifier_ticket(
        ticket.id,
        version_attendue=pris.version,
        titre="Pain et lait",
        picto="🛒",
        nature="obligatoire",
        assignes=["enfant_2"],
        statut="en_attente",
        attente={"motif": "Boulangerie fermée"},
        priorite="haute",
    )
    assert nouveau.version == pris.version + 1
    assert nouveau.pris_par is None
    assert nouveau.attente is not None
    assert nouveau.attente.motif == "Boulangerie fermée"
    assert (nouveau.picto, nouveau.nature) == ("🛒", Nature.OBLIGATOIRE)
    assert len(recues) == 1
    assert len(recues[0].changements) == 1
    fait = await manager.async_modifier_ticket(ticket.id, statut="fait")
    assert fait.attente is None
    assert fait.fait_le is not None
    assert fait.statut is Statut.FAIT


# ---------------------------------------------------------------------------
# CA11 : suppressions
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("reference", ["assigne", "pris_par", "cree_par", "archive"])
async def test_membre_avec_ticket_refuse(
    manager: KanbanManager, famille: dict[str, Any], reference: str
) -> None:
    """CA11 : assigné, pris_par, cree_par ou ticket archivé : refus, rien ne change."""
    if reference == "assigne":
        await manager.async_creer_ticket("A", "maison", assignes=["enfant_1"])
    elif reference == "pris_par":
        ticket = await manager.async_creer_ticket("A", "maison", groupe="enfants")
        await manager.async_prendre_ticket(ticket.id, "enfant_1")
    elif reference == "cree_par":
        await manager.async_creer_ticket("A", "maison", cree_par="enfant_1")
    else:
        ticket = await manager.async_creer_ticket("A", "maison", assignes=["enfant_1"])
        await manager.async_modifier_ticket(ticket.id, assignes=[])
        await manager.async_modifier_ticket(ticket.id, assignes=["enfant_1"])
        await manager.async_archiver_ticket(ticket.id)
    avant = manager._serialiser()
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    with pytest.raises(ConflitReference) as erreur:
        await manager.async_supprimer_membre("enfant_1")
    assert "Son historique serait perdu" in str(erreur.value)
    if reference == "archive":
        assert "1 ticket, dont 1 archivé." in str(erreur.value)
    assert manager._serialiser() == avant
    assert recues == []


@HORLOGE_FIXE
@pytest.mark.parametrize("reference", ["rotation", "auteur"])
async def test_membre_dans_une_regle_refuse(
    manager: KanbanManager, famille: dict[str, Any], reference: str
) -> None:
    """CA11 : membre d'une rotation ou auteur d'une règle : refus."""
    await manager.async_creer_recurrence(
        "FREQ=DAILY",
        "2026-12-01",
        {
            "mode": "tour_de_role",
            "membres": ["enfant_1" if reference == "rotation" else "enfant_2"],
        },
        {"titre": "Lit", "projet": "maison"},
        cree_par="enfant_1" if reference == "auteur" else None,
    )
    with pytest.raises(ConflitReference, match="1 règle"):
        await manager.async_supprimer_membre("enfant_1")
    assert manager.membre("enfant_1")


async def test_membre_sans_reference_supprime(
    manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """CA11 : sans référence, supprimé et retiré des groupes libres."""
    groupe = await manager.async_creer_groupe("Jardin", ["enfant_1", "parent_a"])
    await manager.async_supprimer_membre("enfant_1")
    with pytest.raises(ElementIntrouvable):
        manager.membre("enfant_1")
    assert manager.groupe(groupe.id).membres == ("parent_a",)


async def test_supprimer_projet_message(manager: KanbanManager) -> None:
    """CA11 : le refus pour un projet est inchangé ; message aligné."""
    await manager.async_creer_ticket("A", "maison")
    with pytest.raises(ConflitReference) as erreur:
        await manager.async_supprimer_projet("maison")
    assert str(erreur.value) == (
        "Impossible de supprimer le projet Maison : 1 ticket(s) et 0 règle(s) "
        "l'utilisent. Archivez-le plutôt."
    )
    await manager.async_supprimer_projet("vacances")
    with pytest.raises(ElementIntrouvable):
        manager.projet("vacances")


# ---------------------------------------------------------------------------
# CA15 : signaler les écrans
# ---------------------------------------------------------------------------


async def test_signaler_ecrans(
    manager: KanbanManager, hass_storage: dict[str, Any]
) -> None:
    """CA15 : un changement « ecrans » sans id ni objet, sans sauvegarde."""
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    avant = manager._serialiser()
    manager.signaler_ecrans()
    ((changement,),) = (p.changements for p in recues)
    assert (changement.collection, changement.action) == (
        Collection.ECRANS,
        Action.MODIFIE,
    )
    assert (changement.id, changement.objet) == (None, None)
    assert manager._serialiser() == avant
