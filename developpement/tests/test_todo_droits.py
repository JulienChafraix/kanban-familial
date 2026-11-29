"""Droits sur les actions todo (lot P2-a, section 3.3) : CA3 à CA6.

Profil par profil : parent lié (admin, puis non admin), admin non lié,
système (contexte sans utilisateur), écran partagé, non lié, Supervisor,
enfant lié. Après un refus, aucun ticket ne change.
"""

from __future__ import annotations

from typing import Any

from homeassistant.components.todo import TodoItem, TodoItemStatus
from homeassistant.core import Context
from homeassistant.exceptions import ServiceValidationError
import pytest

from .common import MockUser, appeler_methode_todo, appeler_todo, entite_todo
from .conftest import Kanban

MAISON = "todo.kanban_maison"
PARENTS = ("parent_admin", "parent", "admin", None)


def _utilisateur(kanban: Kanban, nom: str | None) -> MockUser | None:
    return None if nom is None else kanban.utilisateurs[nom]


def _etat(kanban: Kanban) -> dict[str, Any]:
    return {t.id: t.as_dict() for t in kanban.manager.tickets()}


async def _refus(kanban: Kanban, service: str, nom: str | None, **donnees: Any) -> str:
    """L'appel est refusé (ServiceValidationError) et rien ne change."""
    avant = _etat(kanban)
    with pytest.raises(ServiceValidationError) as erreur:
        await appeler_todo(
            kanban.hass, service, MAISON, _utilisateur(kanban, nom), **donnees
        )
    assert _etat(kanban) == avant
    return str(erreur.value.translation_key)


def _cree(kanban: Kanban, titre: str) -> Any:
    return next(t for t in kanban.manager.tickets() if t.titre == titre)


# ---------------------------------------------------------------------------
# Parents (lié admin, lié non admin, admin non lié, système)
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("nom", "cree_par"),
    [
        ("parent_admin", "parent_a"),
        ("parent", "parent_b"),
        ("admin", None),
        (None, None),
    ],
)
async def test_parent_ajoute_en_a_faire(
    kanban: Kanban, nom: str | None, cree_par: str | None
) -> None:
    """CA3 : à faire, échéance acceptée, cree_par = membre lié ou None."""
    await appeler_todo(
        kanban.hass,
        "add_item",
        MAISON,
        _utilisateur(kanban, nom),
        item="Tondre",
        due_datetime="2026-12-05T09:00:00",
    )
    ticket = _cree(kanban, "Tondre")
    assert ticket.statut == "a_faire"
    assert ticket.cree_par == cree_par
    assert ticket.echeance is not None


@pytest.mark.parametrize("nom", PARENTS)
async def test_parent_coche_modifie_retire(kanban: Kanban, nom: str | None) -> None:
    """CA4 à CA6 : un parent coche, renomme et retire tout ticket de la liste."""
    hass = kanban.hass
    utilisateur = _utilisateur(kanban, nom)
    e1, e2 = kanban.tickets["e1"], kanban.tickets["e2"]
    await appeler_todo(
        hass, "update_item", MAISON, utilisateur, item=e1, status="completed"
    )
    assert kanban.manager.ticket(e1).statut == "fait"
    await appeler_todo(hass, "update_item", MAISON, utilisateur, item=e2, rename="X")
    assert kanban.manager.ticket(e2).titre == "X"
    await appeler_todo(hass, "remove_item", MAISON, utilisateur, item=[e2])
    assert kanban.manager.ticket(e2).archive_le is not None


async def test_systeme_agit_en_parent_sans_membre(kanban: Kanban) -> None:
    """CA3 : l'automatisation (pas d'utilisateur) est publiée sans membre."""
    origines = []
    kanban.manager.ecouter(lambda p: origines.append(p.origine))
    await appeler_todo(kanban.hass, "add_item", MAISON, None, item="Poubelles")
    (origine,) = origines
    assert origine.membre_id is None
    assert origine.utilisateur_id is None
    assert not origine.ecran_partage


# ---------------------------------------------------------------------------
# Écran partagé
# ---------------------------------------------------------------------------


async def test_ecran_ajoute_une_idee(kanban: Kanban) -> None:
    """CA3 : idée, cree_par nul, nature obligatoire ; absente de la liste (CL7)."""
    await appeler_todo(
        kanban.hass,
        "add_item",
        MAISON,
        kanban.utilisateurs["tablette"],
        item="Cabane dans le jardin",
        description="Avec une échelle",
    )
    ticket = _cree(kanban, "Cabane dans le jardin")
    assert (ticket.statut, ticket.cree_par, ticket.nature) == (
        "idee",
        None,
        "obligatoire",
    )
    assert ticket.description == "Avec une échelle"
    assert kanban.hass.states.get(MAISON).state == "5"


async def test_ecran_refus(kanban: Kanban) -> None:
    """CA3, CA4, CL4 : échéance, coche et retrait refusés à l'écran."""
    e2 = kanban.tickets["e2"]
    assert (
        await _refus(
            kanban, "add_item", "tablette", item="Avec date", due_date="2026-12-05"
        )
        == "non_autorise"
    )
    with pytest.raises(ServiceValidationError, match="passez par le panneau"):
        await appeler_todo(
            kanban.hass,
            "update_item",
            MAISON,
            kanban.utilisateurs["tablette"],
            item=e2,
            status="completed",
        )
    await _refus(kanban, "update_item", "tablette", item=e2, status="completed")
    await _refus(kanban, "remove_item", "tablette", item=[e2])
    await _refus(kanban, "remove_completed_items", "tablette")


# ---------------------------------------------------------------------------
# Lecteurs : non lié, Supervisor, compte supprimé
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("nom", ["invite", "supervisor"])
async def test_lecteurs_refuses(kanban: Kanban, nom: str) -> None:
    """CA3 à CA6 : le non lié et le Supervisor (Q2) ne font que lire."""
    e2 = kanban.tickets["e2"]
    assert await _refus(kanban, "add_item", nom, item="Non") == "non_autorise"
    await _refus(kanban, "update_item", nom, item=e2, status="completed")
    await _refus(kanban, "update_item", nom, item=e2, rename="Non")
    await _refus(kanban, "remove_item", nom, item=[e2])
    await _refus(kanban, "remove_completed_items", nom)
    # Lire reste permis.
    reponse = await appeler_todo(
        kanban.hass,
        "get_items",
        MAISON,
        kanban.utilisateurs[nom],
        reponse=True,
    )
    assert reponse[MAISON]["items"]


async def test_compte_supprime_lecteur(kanban: Kanban) -> None:
    """3.2 : un utilisateur introuvable (supprimé entre-temps) est lecteur.

    HA refuse déjà l'action d'un compte inconnu (UnknownUser) : on appelle
    la méthode en direct, comme une action (contexte posé, puis méthode dans
    une tâche fille).
    """
    entite = entite_todo(kanban.hass, MAISON)
    with pytest.raises(ServiceValidationError) as erreur:
        await appeler_methode_todo(
            entite,
            Context(user_id="compte-supprime"),
            lambda: entite.async_create_todo_item(
                TodoItem(summary="Non", status=TodoItemStatus.NEEDS_ACTION)
            ),
        )
    assert erreur.value.translation_key == "non_autorise"
    assert not any(t.titre == "Non" for t in kanban.manager.tickets())


# ---------------------------------------------------------------------------
# Enfant lié
# ---------------------------------------------------------------------------


async def test_enfant_ajoute_une_idee(kanban: Kanban) -> None:
    """CA3 : option désactivée : idée, cree_par = l'enfant, obligatoire."""
    await appeler_todo(
        kanban.hass,
        "add_item",
        MAISON,
        kanban.utilisateurs["enfant_lie"],
        item="Faire un gâteau",
    )
    ticket = _cree(kanban, "Faire un gâteau")
    assert (ticket.statut, ticket.cree_par, ticket.nature) == (
        "idee",
        "enfant_2",
        "obligatoire",
    )


async def test_enfant_cree_directement_si_permis(kanban: Kanban) -> None:
    """CA3 : option activée : à faire, toujours obligatoire."""
    await kanban.manager.async_modifier_reglages(enfants_creent_directement=True)
    await appeler_todo(
        kanban.hass,
        "add_item",
        MAISON,
        kanban.utilisateurs["enfant_lie"],
        item="Ranger les jouets",
    )
    ticket = _cree(kanban, "Ranger les jouets")
    assert (ticket.statut, ticket.nature) == ("a_faire", "obligatoire")


async def test_enfant_echeance_refusee(kanban: Kanban) -> None:
    """CA3 : une échéance envoyée par un enfant est refusée, sans création."""
    await _refus(kanban, "add_item", "enfant_lie", item="Daté", due_date="2026-12-05")


async def test_enfant_coche_ses_tickets(kanban: Kanban) -> None:
    """CA4 : l'enfant coche et décoche son ticket."""
    hass = kanban.hass
    enfant = kanban.utilisateurs["enfant_lie"]
    e2 = kanban.tickets["e2"]
    await appeler_todo(hass, "update_item", MAISON, enfant, item=e2, status="completed")
    assert kanban.manager.ticket(e2).statut == "fait"
    await appeler_todo(
        hass, "update_item", MAISON, enfant, item=e2, status="needs_action"
    )
    assert kanban.manager.ticket(e2).statut == "a_faire"


async def test_enfant_refus(kanban: Kanban) -> None:
    """CA4 à CA6, CL5 : ticket d'un autre, groupe non pris, renommage, mélange."""
    e1, e2 = kanban.tickets["e1"], kanban.tickets["e2"]
    groupe = kanban.tickets["groupe_enfants"]
    await _refus(kanban, "update_item", "enfant_lie", item=e1, status="completed")
    await _refus(kanban, "update_item", "enfant_lie", item=groupe, status="completed")
    await _refus(kanban, "update_item", "enfant_lie", item=e2, rename="Autre")
    await _refus(
        kanban, "update_item", "enfant_lie", item=e2, description="Pourquoi pas"
    )
    with pytest.raises(ServiceValidationError, match="que cocher ou décocher"):
        await appeler_todo(
            kanban.hass,
            "update_item",
            MAISON,
            kanban.utilisateurs["enfant_lie"],
            item=e2,
            status="completed",
            rename="Fini",
        )
    await _refus(
        kanban,
        "update_item",
        "enfant_lie",
        item=e2,
        status="completed",
        rename="Fini",
    )
    await _refus(kanban, "remove_item", "enfant_lie", item=[e2])
    await _refus(kanban, "remove_completed_items", "enfant_lie")
