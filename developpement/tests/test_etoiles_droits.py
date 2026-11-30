"""Droits des étoiles et des envies (lot P3-b, 3.3) : CA10 et CA11.

Profil par profil : parent lié (admin, puis non admin), admin non lié, enfant
lié, tablette avec et sans enfant choisi, lecteur, Supervisor, membre
archivé. Après un refus, rien n'a changé (journal, comptes, tickets, fichier,
publications).
"""

from __future__ import annotations

import copy
from typing import Any

from homeassistant.auth.const import GROUP_ID_USER
import pytest

from custom_components.kanban_familial.droits import (
    MSG_AU_NOM_DE,
    MSG_CHOISIR_ENFANT,
    MSG_ENVIE_PARENT,
    MSG_JOURNAL_ENFANT,
    MSG_LECTURE_ARCHIVE,
    MSG_LECTURE_SEULE,
)

from .common import MockUser, donner_etoiles
from .conftest import Kanban

ENVIE = {"titre": "Choisir le dessert", "picto": "🍨", "projet": "quotidien"}
MSG_CORRIGER = "Seul un parent peut corriger les étoiles."
MSG_JOURNAL_LECTEUR = "Les étoiles se lisent par un parent, ou par l'enfant lui-même."

# (compte HA, au_nom_de) de chaque profil.
PROFILS: dict[str, tuple[str, str | None]] = {
    "parent_admin": ("parent_admin", None),
    "parent": ("parent", None),
    "admin_non_lie": ("admin", None),
    "enfant_lie": ("enfant_lie", None),
    "tablette_enfant": ("tablette", "enfant_1"),
    "tablette": ("tablette", None),
    "lecteur": ("invite", None),
    "supervisor": ("supervisor", None),
    "archive": ("archive", None),
}
PARENTS = ("parent_admin", "parent", "admin_non_lie")


@pytest.fixture
async def droits(kanban: Kanban) -> Kanban:
    """Le tableau de test, avec des étoiles et un compte lié à un membre archivé.

    Enfant 1 et Enfant 2 ont 6 étoiles ; Enfant 3 (archivé, sans ticket) est
    lié au compte « archive ».
    """
    hass = kanban.hass
    groupe = await hass.auth.async_get_group(GROUP_ID_USER)
    utilisateur = MockUser(name="Ancien", groups=[groupe]).add_to_hass(hass)
    kanban.utilisateurs["archive"] = utilisateur
    manager = kanban.manager
    await manager.async_creer_membre(
        "Enfant 3", "enfant", "#123456", utilisateur_id=utilisateur.id
    )
    await manager.async_archiver_membre("enfant_3")
    await donner_etoiles(manager, "enfant_1", 6)
    await donner_etoiles(manager, "enfant_2", 6)
    return kanban


def _etat(kanban: Kanban, hass_storage: dict[str, Any]) -> Any:
    manager = kanban.manager
    return (
        [m.as_dict() for m in manager._mouvements],
        {i: c.as_dict() for i, c in manager.comptes_etoiles().items()},
        [t.as_dict() for t in manager.tickets()],
        copy.deepcopy(hass_storage["kanban_familial"]["data"]),
    )


async def _envoyer(
    kanban: Kanban, profil: str, commande: str, **champs: Any
) -> dict[str, Any]:
    compte, au_nom_de = PROFILS[profil]
    client = await kanban.client(compte)
    if au_nom_de is not None:
        champs["au_nom_de"] = au_nom_de
    return await client.envoyer(commande, **champs)


async def _refus(
    kanban: Kanban,
    hass_storage: dict[str, Any],
    profil: str,
    commande: str,
    message: str,
    **champs: Any,
) -> None:
    """La commande est refusée (unauthorized, message) ; rien ne change."""
    avant = _etat(kanban, hass_storage)
    publications: list[Any] = []
    retirer = kanban.manager.ecouter(publications.append)
    reponse = await _envoyer(kanban, profil, commande, **champs)
    retirer()
    assert not reponse["success"], reponse
    assert reponse["error"] == {"code": "unauthorized", "message": message}
    assert publications == []
    assert _etat(kanban, hass_storage) == avant


# ---------------------------------------------------------------------------
# envie/proposer
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("profil", "message"),
    [
        ("parent_admin", MSG_ENVIE_PARENT),
        ("parent", MSG_ENVIE_PARENT),
        ("admin_non_lie", MSG_ENVIE_PARENT),
        ("tablette", MSG_CHOISIR_ENFANT),
        ("lecteur", MSG_LECTURE_SEULE),
        ("supervisor", MSG_LECTURE_SEULE),
        ("archive", MSG_LECTURE_ARCHIVE),
    ],
)
async def test_envie_refusee(
    droits: Kanban, hass_storage: dict[str, Any], profil: str, message: str
) -> None:
    """CA10 : seul un enfant propose une envie."""
    await _refus(droits, hass_storage, profil, "envie/proposer", message, **ENVIE)


@pytest.mark.parametrize(
    ("profil", "enfant"), [("enfant_lie", "enfant_2"), ("tablette_enfant", "enfant_1")]
)
async def test_envie_permise_pour_soi(droits: Kanban, profil: str, enfant: str) -> None:
    """CA10 : un enfant lié, ou la tablette au nom d'un enfant, pour lui-même."""
    reponse = await _envoyer(droits, profil, "envie/proposer", **ENVIE)
    assert reponse["success"], reponse
    ticket = reponse["result"]["ticket"]
    assert (ticket["cree_par"], ticket["envie"]["membre"]) == (enfant, enfant)
    (reservation,) = [
        m for m in droits.manager._mouvements if m.ticket_id == ticket["id"]
    ]
    assert reservation.par == enfant


async def test_au_nom_de_hors_tablette(
    droits: Kanban, hass_storage: dict[str, Any]
) -> None:
    """CA10 : personne n'agit au nom d'un enfant hors de la tablette."""
    for profil in ("parent_admin", "enfant_lie"):
        await _refus(
            droits,
            hass_storage,
            profil,
            "envie/proposer",
            MSG_AU_NOM_DE,
            **ENVIE,
            au_nom_de="enfant_1",
        )


async def test_tablette_au_nom_d_un_parent(droits: Kanban) -> None:
    """CA10 : la tablette n'agit qu'au nom d'un enfant actif."""
    client = await droits.client("tablette")
    for au_nom_de in ("parent_a", "enfant_3"):
        erreur = await client.erreur("envie/proposer", **ENVIE, au_nom_de=au_nom_de)
        assert erreur["code"] == "unauthorized"


# ---------------------------------------------------------------------------
# etoiles/corriger
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("profil", PARENTS)
async def test_correction_par_un_parent(droits: Kanban, profil: str) -> None:
    """CA10 : tout parent corrige le solde d'un enfant."""
    reponse = await _envoyer(
        droits, profil, "etoiles/corriger", membre_id="enfant_1", montant=1
    )
    assert reponse["success"], reponse
    assert droits.manager.compte_etoiles("enfant_1").disponible == 7


@pytest.mark.parametrize(
    ("profil", "message"),
    [
        ("enfant_lie", MSG_CORRIGER),
        ("tablette_enfant", MSG_CORRIGER),
        ("tablette", MSG_CHOISIR_ENFANT),
        ("lecteur", MSG_LECTURE_SEULE),
        ("supervisor", MSG_LECTURE_SEULE),
        ("archive", MSG_LECTURE_ARCHIVE),
    ],
)
async def test_correction_refusee(
    droits: Kanban, hass_storage: dict[str, Any], profil: str, message: str
) -> None:
    """CA10 : un enfant (même pour lui), l'écran et un lecteur ne corrigent pas."""
    for membre_id in ("enfant_1", "enfant_2"):
        await _refus(
            droits,
            hass_storage,
            profil,
            "etoiles/corriger",
            message,
            membre_id=membre_id,
            montant=5,
        )


# ---------------------------------------------------------------------------
# etoiles/journal
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("profil", PARENTS)
async def test_journal_parent(droits: Kanban, profil: str) -> None:
    """CA10 : un parent lit le journal de tous les enfants."""
    reponse = await _envoyer(droits, profil, "etoiles/journal")
    assert {m["membre"] for m in reponse["result"]["mouvements"]} == {
        "enfant_1",
        "enfant_2",
    }


@pytest.mark.parametrize(
    ("profil", "enfant"), [("enfant_lie", "enfant_2"), ("tablette_enfant", "enfant_1")]
)
async def test_journal_enfant_le_sien(droits: Kanban, profil: str, enfant: str) -> None:
    """CA10 : un enfant ne lit que son journal ; celui d'un autre est refusé."""
    reponse = await _envoyer(droits, profil, "etoiles/journal")
    assert {m["membre"] for m in reponse["result"]["mouvements"]} == {enfant}
    reponse = await _envoyer(droits, profil, "etoiles/journal", membre_id=enfant)
    assert reponse["success"]
    autre = "enfant_1" if enfant == "enfant_2" else "enfant_2"
    reponse = await _envoyer(droits, profil, "etoiles/journal", membre_id=autre)
    assert reponse["error"] == {"code": "unauthorized", "message": MSG_JOURNAL_ENFANT}


@pytest.mark.parametrize(
    ("profil", "message"),
    [
        ("tablette", MSG_CHOISIR_ENFANT),
        ("lecteur", MSG_JOURNAL_LECTEUR),
        ("supervisor", MSG_JOURNAL_LECTEUR),
        ("archive", MSG_JOURNAL_LECTEUR),
    ],
)
async def test_journal_refuse(droits: Kanban, profil: str, message: str) -> None:
    """CA10 : l'écran sans enfant choisi et les lecteurs ne lisent rien."""
    reponse = await _envoyer(droits, profil, "etoiles/journal")
    assert reponse["error"] == {"code": "unauthorized", "message": message}


# ---------------------------------------------------------------------------
# CA11 : visibilité dans l'instantané et les événements
# ---------------------------------------------------------------------------

TOUS = {"enfant_1", "enfant_2", "enfant_3"}
VISIBLES = {
    "parent_admin": TOUS,
    "parent": TOUS,
    "admin_non_lie": TOUS,
    "tablette": TOUS,
    "enfant_lie": {"enfant_2"},
    "lecteur": set(),
    "supervisor": set(),
    "archive": set(),
}


@pytest.mark.parametrize("profil", sorted(VISIBLES))
async def test_instantane_filtre(droits: Kanban, profil: str) -> None:
    """CA11 : parents et écran partagé : tous les enfants ; un enfant lié : le
    sien ; un lecteur : aucun (tableau et subscribe)."""
    compte, _ = PROFILS[profil]
    client = await droits.client(compte)
    tableau = await client.ok("tableau")
    assert set(tableau["etoiles"]) == VISIBLES[profil]
    _, instantane = await client.abonner()
    assert set(instantane["etoiles"]) == VISIBLES[profil]


@pytest.mark.parametrize("profil", sorted(VISIBLES))
async def test_evenements_filtres(droits: Kanban, profil: str) -> None:
    """CA11 : un changement etoiles n'arrive qu'aux abonnés qui le voient ; un
    événement dont il ne reste rien n'est pas envoyé."""
    compte, _ = PROFILS[profil]
    client = await droits.client(compte)
    abonnement, _ = await client.abonner()
    manager = droits.manager
    # Une correction seule : un événement d'un seul changement etoiles.
    await manager.async_corriger_etoiles("enfant_1", 1, par="parent_a")
    recus = await client.evenements_en_attente(abonnement)
    if "enfant_1" in VISIBLES[profil]:
        (evenement,) = recus
        assert [c["id"] for c in evenement["changements"]] == ["enfant_1"]
    else:
        assert recus == []
    # Un ticket fait : le ticket arrive à tous, l'étoile aux seuls autorisés.
    await manager.async_modifier_ticket(droits.tickets["e1"], statut="fait")
    (evenement,) = await client.evenements_en_attente(abonnement)
    collections = [c["collection"] for c in evenement["changements"]]
    attendu = ["ticket", "etoiles"] if "enfant_1" in VISIBLES[profil] else ["ticket"]
    assert collections == attendu


async def test_filtre_suit_un_changement_de_role(droits: Kanban) -> None:
    """CA11 : le filtre suit un changement de rôle sans réabonnement."""
    client = await droits.client("enfant_lie")
    abonnement, _ = await client.abonner()
    manager = droits.manager
    await manager.async_corriger_etoiles("enfant_1", 1, par="parent_a")
    assert await client.evenements_en_attente(abonnement) == []
    # Enfant 2 devient parent : son compte voit désormais tous les enfants.
    await manager.async_modifier_membre("enfant_2", role="parent")
    await client.evenements_en_attente(abonnement)
    await manager.async_corriger_etoiles("enfant_1", 1, par="parent_a")
    (evenement,) = await client.evenements_en_attente(abonnement)
    assert [c["id"] for c in evenement["changements"]] == ["enfant_1"]
    # Délié, il devient lecteur : plus rien.
    await manager.async_modifier_membre("enfant_2", utilisateur_id=None)
    await client.evenements_en_attente(abonnement)
    await manager.async_corriger_etoiles("enfant_1", 1, par="parent_a")
    assert await client.evenements_en_attente(abonnement) == []
