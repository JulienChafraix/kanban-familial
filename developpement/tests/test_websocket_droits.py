"""Matrice des droits par l'API WebSocket (section 6.3 de l'analyse P1-b).

Au moins un test autorisé et un test refusé par ligne de la matrice
(CA2, CA4 à CA11), puis les cas limites qui n'en sont pas des lignes.
"""

from __future__ import annotations

from typing import Any

import pytest

from custom_components.kanban_familial.const import Statut

from .common import MockUser
from .conftest import Kanban

E1 = {"au_nom_de": "enfant_1"}
NOUVEAU = {"titre": "Construire une cabane", "projet": "maison"}


def _code(erreur: dict[str, Any], code: str) -> None:
    assert erreur["code"] == code, erreur


# ---------------------------------------------------------------------------
# Proposer une idée (CA5)
# ---------------------------------------------------------------------------


async def test_proposer_une_idee_autorise(kanban: Kanban) -> None:
    """CA5 : la tablette (avec ou sans enfant) et un parent créent une idée."""
    tablette = await kanban.client("tablette")
    idee = (await tablette.ok("ticket/creer", **NOUVEAU, statut="idee", **E1))["ticket"]
    assert (idee["statut"], idee["cree_par"], idee["version"]) == (
        "idee",
        "enfant_1",
        1,
    )

    idee = (
        await tablette.ok("ticket/creer", **NOUVEAU, description="Avec des planches")
    )["ticket"]
    assert (idee["statut"], idee["cree_par"]) == ("idee", None)

    parent = await kanban.client("parent")
    idee = (await parent.ok("ticket/creer", **NOUVEAU, statut="idee"))["ticket"]
    assert (idee["statut"], idee["cree_par"]) == ("idee", "parent_b")


async def test_proposer_une_idee_refuse(kanban: Kanban) -> None:
    """CA5 : lecteur et utilisateur système refusés ; champ interdit à l'écran."""
    nb = len(kanban.manager.tickets())
    for nom in ("invite", "supervisor"):
        client = await kanban.client(nom)
        erreur = await client.erreur("ticket/creer", **NOUVEAU, statut="idee")
        _code(erreur, "unauthorized")
        assert erreur["message"].startswith("Lecture seule")
    tablette = await kanban.client("tablette")
    erreur = await tablette.erreur("ticket/creer", **NOUVEAU, priorite="haute")
    _code(erreur, "unauthorized")
    assert "priorite" in erreur["message"]
    assert "choisissez d'abord l'enfant" in erreur["message"]
    assert len(kanban.manager.tickets()) == nb


# ---------------------------------------------------------------------------
# Valider ou écarter une idée (CA6)
# ---------------------------------------------------------------------------


async def test_valider_ecarter_autorise(kanban: Kanban) -> None:
    """CA6 : un parent valide (fin de colonne a_faire) ou écarte (archivage)."""
    fin = max(t.ordre for t in kanban.manager.tickets() if t.statut == Statut.A_FAIRE)
    parent = await kanban.client("parent")
    valide = (await parent.ok("ticket/valider", **kanban.cible("idee")))["ticket"]
    assert (valide["statut"], valide["ordre"], valide["version"]) == (
        "a_faire",
        fin + 1,
        2,
    )

    parent_admin = await kanban.client("parent_admin")
    ecarte = (await parent_admin.ok("ticket/ecarter", **kanban.cible("idee_e1")))[
        "ticket"
    ]
    assert ecarte["statut"] == "idee"
    assert ecarte["archive_le"] is not None
    assert kanban.manager.ticket(kanban.tickets["idee_e1"]).archive_le is not None


async def test_valider_ecarter_refuse(kanban: Kanban) -> None:
    """CA6 : l'enfant ne valide, n'écarte ni ne sort une idée ; conflit hors idée."""
    tablette = await kanban.client("tablette")
    for commande in ("ticket/valider", "ticket/ecarter"):
        erreur = await tablette.erreur(commande, **kanban.cible("idee_e1"), **E1)
        _code(erreur, "unauthorized")
        assert erreur["message"].startswith("Seul un parent")
    erreur = await tablette.erreur(
        "ticket/deplacer", **kanban.cible("idee_e1"), statut="a_faire", **E1
    )
    _code(erreur, "unauthorized")
    enfant = await kanban.client("enfant_lie")
    _code(await enfant.erreur("ticket/valider", **kanban.cible("idee")), "unauthorized")

    parent = await kanban.client("parent")
    for commande in ("ticket/valider", "ticket/ecarter"):
        erreur = await parent.erreur(commande, **kanban.cible("e1"))
        _code(erreur, "conflict")
    assert kanban.version("idee_e1") == 1
    assert kanban.version("e1") == 1


# ---------------------------------------------------------------------------
# Créer un ticket directement (CA4), option désactivée puis activée
# ---------------------------------------------------------------------------


async def test_creer_directement_option_desactivee(kanban: Kanban) -> None:
    """CA4 : option désactivée, l'enfant obtient une idée ; le parent tout statut."""
    assert kanban.manager.reglages().enfants_creent_directement is False
    parent = await kanban.client("parent_admin")
    ticket = (await parent.ok("ticket/creer", **NOUVEAU, statut="en_cours"))["ticket"]
    assert (ticket["statut"], ticket["cree_par"]) == ("en_cours", "parent_a")

    tablette = await kanban.client("tablette")
    ticket = (
        await tablette.ok(
            "ticket/creer", **NOUVEAU, statut="a_faire", assignes=["enfant_1"], **E1
        )
    )["ticket"]
    assert (ticket["statut"], ticket["assignes"]) == ("idee", ["enfant_1"])

    for champs in (
        {"statut": "en_cours"},
        {"statut": "en_attente"},
        {"statut": "fait"},
        {"assignes": ["enfant_2"]},
        {"groupe": "enfants"},
    ):
        erreur = await tablette.erreur("ticket/creer", **NOUVEAU, **champs, **E1)
        _code(erreur, "unauthorized")


async def test_creer_directement_option_activee(kanban: Kanban) -> None:
    """CA4 : option activée par reglages/modifier, l'enfant crée en a_faire."""
    parent = await kanban.client("parent_admin")
    reglages = (await parent.ok("reglages/modifier", enfants_creent_directement=True))[
        "reglages"
    ]
    assert reglages["enfants_creent_directement"] is True

    tablette = await kanban.client("tablette")
    ticket = (
        await tablette.ok(
            "ticket/creer", **NOUVEAU, statut="a_faire", assignes=["enfant_1"], **E1
        )
    )["ticket"]
    assert (ticket["statut"], ticket["cree_par"]) == ("a_faire", "enfant_1")
    enfant = await kanban.client("enfant_lie")
    ticket = (await enfant.ok("ticket/creer", **NOUVEAU))["ticket"]
    assert (ticket["statut"], ticket["cree_par"]) == ("a_faire", "enfant_2")
    ticket = (await enfant.ok("ticket/creer", **NOUVEAU, statut="idee"))["ticket"]
    assert ticket["statut"] == "idee"

    for champs in (
        {"statut": "fait"},
        {"statut": "en_cours"},
        {"statut": "en_attente"},
        {"echeance": {"date": "2026-12-24"}},
    ):
        erreur = await tablette.erreur("ticket/creer", **NOUVEAU, **champs, **E1)
        _code(erreur, "unauthorized")
    # L'écran sans enfant ne propose toujours que des idées.
    ticket = (await tablette.ok("ticket/creer", **NOUVEAU, statut="a_faire"))["ticket"]
    assert ticket["statut"] == "idee"


# ---------------------------------------------------------------------------
# Déplacer ses propres tickets (CA7)
# ---------------------------------------------------------------------------


async def test_deplacer_autorise(kanban: Kanban) -> None:
    """CA7 : l'enfant parcourt les colonnes avec son ticket, puis le réordonne."""
    tablette = await kanban.client("tablette")
    parcours: list[dict[str, Any]] = [
        {"statut": "en_cours"},
        {"statut": "en_attente", "attente": {"motif": "Pas de sac"}},
        {"statut": "fait"},
        {"statut": "fait", "ordre": 0.5},
        {"statut": "a_faire"},
    ]
    for etape in parcours:
        ticket = (
            await tablette.ok("ticket/deplacer", **kanban.cible("e1"), **etape, **E1)
        )["ticket"]
        assert ticket["statut"] == etape["statut"]
    assert kanban.version("e1") == 6
    assert ticket["attente"] is None

    # Réordonner un ticket en attente garde son motif.
    ticket = (
        await tablette.ok(
            "ticket/deplacer",
            **kanban.cible("attente"),
            statut="en_attente",
            ordre=9,
            **E1,
        )
    )["ticket"]
    assert (ticket["ordre"], ticket["attente"]["motif"]) == (9, "Pièce commandée")

    enfant = await kanban.client("enfant_lie")
    ticket = (
        await enfant.ok("ticket/deplacer", **kanban.cible("e2"), statut="en_cours")
    )["ticket"]
    assert ticket["statut"] == "en_cours"

    parent = await kanban.client("parent")
    for nom, statut in (
        ("e1", "idee"),
        ("idee", "fait"),
        ("groupe_enfants", "en_cours"),
    ):
        ticket = (
            await parent.ok("ticket/deplacer", **kanban.cible(nom), statut=statut)
        )["ticket"]
        assert ticket["statut"] == statut


async def test_deplacer_refuse(kanban: Kanban) -> None:
    """CA7, CL11, CL12 : pas le sien, groupe non pris, vers idee, motif seul."""
    tablette = await kanban.client("tablette")
    refus: list[tuple[str, dict[str, Any]]] = [
        ("e2", {"statut": "en_cours"}),
        ("groupe_enfants", {"statut": "en_cours"}),
        ("e1", {"statut": "idee"}),
        ("idee_e1", {"statut": "idee", "ordre": 3}),
        ("attente", {"statut": "en_attente", "attente": {"motif": "Autre motif"}}),
        ("e1", {"statut": "en_cours", "attente": {"motif": "Hors attente"}}),
    ]
    for nom, champs in refus:
        erreur = await tablette.erreur(
            "ticket/deplacer", **kanban.cible(nom), **champs, **E1
        )
        _code(erreur, "unauthorized")
    erreur = await tablette.erreur(
        "ticket/deplacer", **kanban.cible("e1"), statut="en_cours"
    )
    _code(erreur, "unauthorized")
    assert "choisissez d'abord l'enfant" in erreur["message"]
    invite = await kanban.client("invite")
    _code(
        await invite.erreur("ticket/deplacer", **kanban.cible("e1"), statut="en_cours"),
        "unauthorized",
    )

    # En attente sans motif : refusé pour tous par le modèle.
    erreur = await tablette.erreur(
        "ticket/deplacer", **kanban.cible("e1"), statut="en_attente", **E1
    )
    _code(erreur, "invalid_format")
    assert "motif" in erreur["message"]
    parent = await kanban.client("parent_admin")
    erreur = await parent.erreur(
        "ticket/deplacer", **kanban.cible("e2"), statut="en_attente"
    )
    _code(erreur, "invalid_format")
    for nom in ("e1", "e2", "groupe_enfants", "attente", "idee_e1"):
        assert kanban.version(nom) == 1, nom


# ---------------------------------------------------------------------------
# Prendre un ticket de son groupe (CA8)
# ---------------------------------------------------------------------------


async def test_prendre_autorise(kanban: Kanban) -> None:
    """CA8 : prise par un membre du groupe, groupe conservé, puis déplacement."""
    tablette = await kanban.client("tablette")
    ticket = (
        await tablette.ok("ticket/prendre", **kanban.cible("groupe_enfants"), **E1)
    )["ticket"]
    assert (ticket["assignes"], ticket["groupe"], ticket["statut"]) == (
        ["enfant_1"],
        "enfants",
        "a_faire",
    )
    ticket = (
        await tablette.ok(
            "ticket/deplacer", **kanban.cible("groupe_enfants"), statut="en_cours", **E1
        )
    )["ticket"]
    assert ticket["statut"] == "en_cours"

    parent = await kanban.client("parent_admin")
    ticket = (await parent.ok("ticket/prendre", **kanban.cible("groupe_parents")))[
        "ticket"
    ]
    assert (ticket["assignes"], ticket["groupe"]) == (["parent_a"], "parents")


async def test_prendre_refuse(kanban: Kanban) -> None:
    """CA8, CL14, CL15 : hors du groupe, déjà pris, admin non lié, sans groupe..."""
    tablette = await kanban.client("tablette")
    erreur = await tablette.erreur(
        "ticket/prendre", **kanban.cible("groupe_parents"), **E1
    )
    _code(erreur, "unauthorized")
    await tablette.ok("ticket/prendre", **kanban.cible("groupe_enfants"), **E1)
    enfant = await kanban.client("enfant_lie")
    erreur = await enfant.erreur("ticket/prendre", **kanban.cible("groupe_enfants"))
    _code(erreur, "conflict")
    assert "déjà été pris" in erreur["message"]
    admin = await kanban.client("admin")
    erreur = await admin.erreur("ticket/prendre", **kanban.cible("groupe_parents"))
    _code(erreur, "unauthorized")
    assert "aucun membre lié" in erreur["message"]
    for nom in ("e1", "idee", "fait_groupe"):
        _code(await enfant.erreur("ticket/prendre", **kanban.cible(nom)), "conflict")
    _code(
        await tablette.erreur("ticket/prendre", **kanban.cible("groupe_parents")),
        "unauthorized",
    )


@pytest.mark.parametrize("nom", ["invite", "supervisor"])
@pytest.mark.parametrize(
    ("commande", "ticket"),
    [
        ("ticket/prendre", "groupe_enfants"),
        ("ticket/valider", "idee"),
        ("ticket/ecarter", "idee"),
    ],
)
async def test_lecteur_ne_prend_ni_ne_valide(
    kanban: Kanban, nom: str, commande: str, ticket: str
) -> None:
    """CA6, CA8, CL1 : lecteur et utilisateur système refusés, sans écriture."""
    client = await kanban.client(nom)
    erreur = await client.erreur(commande, **kanban.cible(ticket))
    _code(erreur, "unauthorized")
    assert erreur["message"].startswith("Lecture seule")
    assert kanban.version(ticket) == 1


# ---------------------------------------------------------------------------
# Rendre un ticket de groupe pris soi-même (Q2)
# ---------------------------------------------------------------------------


async def test_rendre_autorise(kanban: Kanban) -> None:
    """Q2 : l'enfant rend le ticket qu'il a pris ; il revient au groupe, sans assigné."""
    tablette = await kanban.client("tablette")
    pris = (
        await tablette.ok("ticket/prendre", **kanban.cible("groupe_enfants"), **E1)
    )["ticket"]
    assert pris["pris_par"] == "enfant_1"
    rendu = (
        await tablette.ok("ticket/rendre", **kanban.cible("groupe_enfants"), **E1)
    )["ticket"]
    assert (rendu["assignes"], rendu["groupe"], rendu["pris_par"]) == (
        [],
        "enfants",
        None,
    )
    assert (rendu["statut"], rendu["version"]) == ("a_faire", 3)
    # Un autre enfant (compte lié) peut alors le prendre, puis le rendre.
    enfant = await kanban.client("enfant_lie")
    await enfant.ok("ticket/prendre", **kanban.cible("groupe_enfants"))
    rendu = (await enfant.ok("ticket/rendre", **kanban.cible("groupe_enfants")))[
        "ticket"
    ]
    assert rendu["assignes"] == []
    # Un parent rend aussi un ticket qu'il a pris lui-même.
    parent = await kanban.client("parent_admin")
    await parent.ok("ticket/prendre", **kanban.cible("groupe_parents"))
    rendu = (await parent.ok("ticket/rendre", **kanban.cible("groupe_parents")))[
        "ticket"
    ]
    assert (rendu["assignes"], rendu["groupe"]) == ([], "parents")


async def test_rendre_refuse(kanban: Kanban) -> None:
    """Q2 : écran, lecteur, admin non lié, autre enfant, ticket assigné, commencé."""
    tablette = await kanban.client("tablette")
    enfant = await kanban.client("enfant_lie")
    parent = await kanban.client("parent")
    await tablette.ok("ticket/prendre", **kanban.cible("groupe_enfants"), **E1)
    version = kanban.version("groupe_enfants")

    refus: list[tuple[str, dict[str, Any], str, str]] = [
        ("tablette", {}, "unauthorized", "choisissez d'abord l'enfant"),
        ("invite", {}, "unauthorized", "Lecture seule"),
        ("supervisor", {}, "unauthorized", "Lecture seule"),
        ("admin", {}, "unauthorized", "aucun membre lié"),
        ("enfant_lie", {}, "unauthorized", "pris vous-même"),  # pris par Enfant 1
        ("parent", {}, "unauthorized", "pris vous-même"),  # pris par Enfant 1
    ]
    for nom, extra, code, message in refus:
        client = await kanban.client(nom)
        erreur = await client.erreur(
            "ticket/rendre", **kanban.cible("groupe_enfants"), **extra
        )
        _code(erreur, code)
        assert message in erreur["message"], (nom, erreur)
    assert kanban.version("groupe_enfants") == version

    # Ticket assigné par un parent, sans groupe : conflict.
    _code(
        await tablette.erreur("ticket/rendre", **kanban.cible("e1"), **E1), "conflict"
    )
    # Ticket de groupe assigné par un parent (pas pris) : unauthorized.
    await parent.ok(
        "ticket/assigner",
        **kanban.cible("fait_groupe"),
        assignes=["enfant_2"],
        groupe="enfants",
    )
    await parent.ok("ticket/deplacer", **kanban.cible("fait_groupe"), statut="a_faire")
    erreur = await enfant.erreur("ticket/rendre", **kanban.cible("fait_groupe"))
    _code(erreur, "unauthorized")
    # Ticket de groupe non pris : conflict.
    _code(
        await tablette.erreur("ticket/rendre", **kanban.cible("idee"), **E1),
        "conflict",
    )
    # Ticket pris puis commencé : conflict.
    await tablette.ok(
        "ticket/deplacer", **kanban.cible("groupe_enfants"), statut="en_cours", **E1
    )
    erreur = await tablette.erreur(
        "ticket/rendre", **kanban.cible("groupe_enfants"), **E1
    )
    _code(erreur, "conflict")
    assert "encore à faire" in erreur["message"]
    # Revenu à faire, il peut de nouveau être rendu (statut a_faire au moment du rendu).
    await tablette.ok(
        "ticket/deplacer", **kanban.cible("groupe_enfants"), statut="a_faire", **E1
    )
    # Un parent ajoute Enfant 2 : la prise est effacée, plus de rendu possible.
    await parent.ok(
        "ticket/assigner",
        **kanban.cible("groupe_enfants"),
        assignes=["enfant_1", "enfant_2"],
    )
    assert kanban.manager.ticket(kanban.tickets["groupe_enfants"]).pris_par is None
    erreur = await tablette.erreur(
        "ticket/rendre", **kanban.cible("groupe_enfants"), **E1
    )
    _code(erreur, "unauthorized")
    # Ticket archivé : conflict.
    await parent.ok("ticket/archiver", **kanban.cible("groupe_enfants"))
    _code(
        await tablette.erreur("ticket/rendre", **kanban.cible("groupe_enfants"), **E1),
        "conflict",
    )


# ---------------------------------------------------------------------------
# Modifier, assigner, archiver, supprimer (CA9)
# ---------------------------------------------------------------------------


async def test_modifier_supprimer_autorise(kanban: Kanban) -> None:
    """CA9 : un parent non admin modifie, assigne, archive et supprime tout ticket."""
    parent = await kanban.client("parent")
    ticket = (
        await parent.ok(
            "ticket/modifier",
            **kanban.cible("e1"),
            titre="Ranger le bureau",
            priorite="haute",
        )
    )["ticket"]
    assert (ticket["titre"], ticket["priorite"]) == ("Ranger le bureau", "haute")
    ticket = (
        await parent.ok(
            "ticket/assigner",
            **kanban.cible("e1"),
            assignes=["enfant_2"],
            groupe="enfants",
        )
    )["ticket"]
    assert (ticket["assignes"], ticket["groupe"]) == (["enfant_2"], "enfants")
    ticket = (await parent.ok("ticket/archiver", **kanban.cible("e1")))["ticket"]
    assert ticket["archive_le"] is not None
    ticket = (await parent.ok("ticket/archiver", **kanban.cible("e1"), archive=False))[
        "ticket"
    ]
    assert ticket["archive_le"] is None
    assert await parent.ok("ticket/supprimer", **kanban.cible("e1")) is None
    assert kanban.tickets["e1"] not in {t.id for t in kanban.manager.tickets()}


async def test_modifier_supprimer_refuse(kanban: Kanban) -> None:
    """CA9 : enfant (même sur son ticket), écran et lecteur refusés."""
    commandes: list[tuple[str, dict[str, Any]]] = [
        ("ticket/modifier", {"titre": "Autre"}),
        ("ticket/assigner", {"assignes": []}),
        ("ticket/archiver", {}),
        ("ticket/supprimer", {}),
    ]
    tablette = await kanban.client("tablette")
    enfant = await kanban.client("enfant_lie")
    invite = await kanban.client("invite")
    for commande, champs in commandes:
        _code(
            await tablette.erreur(commande, **kanban.cible("e1"), **champs, **E1),
            "unauthorized",
        )
        _code(
            await tablette.erreur(commande, **kanban.cible("e1"), **champs),
            "unauthorized",
        )
        _code(
            await enfant.erreur(commande, **kanban.cible("e2"), **champs),
            "unauthorized",
        )
        _code(
            await invite.erreur(commande, **kanban.cible("e1"), **champs),
            "unauthorized",
        )
    assert kanban.version("e1") == kanban.version("e2") == 1


# ---------------------------------------------------------------------------
# Gérer membres, groupes, projets et réglages (CA10)
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("nom", ["parent_admin", "parent", "admin"])
async def test_gestion_autorisee(kanban: Kanban, nom: str) -> None:
    """CA10, Q1 : tout parent gère tout, administrateur HA ou non, lié ou non."""
    client = await kanban.client(nom)
    projet = (
        await client.ok(
            "projet/creer", nom="Jardin", icone="mdi:flower", couleur="#22aa44"
        )
    )["projet"]
    projet = (await client.ok("projet/modifier", projet_id=projet["id"], archive=True))[
        "projet"
    ]
    assert projet["archive"] is True
    groupe = (await client.ok("groupe/creer", nom="Vaisselle", membres=["enfant_1"]))[
        "groupe"
    ]
    assert groupe["membres"] == ["enfant_1"]
    groupe = (await client.ok("groupe/modifier", groupe_id=groupe["id"], nom="Plats"))[
        "groupe"
    ]
    assert groupe["nom"] == "Plats"
    membre = (
        await client.ok(
            "membre/creer", prenom="Enfant 3", role="enfant", couleur="#123456"
        )
    )["membre"]
    membre = (
        await client.ok("membre/modifier", membre_id=membre["id"], couleur="#654321")
    )["membre"]
    assert membre["couleur"] == "#654321"
    reglages = (await client.ok("reglages/modifier", limite_en_cours=5))["reglages"]
    assert reglages["limite_en_cours"] == 5
    assert await client.ok("membre/supprimer", membre_id=membre["id"]) is None
    assert await client.ok("groupe/supprimer", groupe_id=groupe["id"]) is None
    assert await client.ok("projet/supprimer", projet_id=projet["id"]) is None


@pytest.mark.parametrize(
    "nom", ["tablette", "tablette_e1", "enfant_lie", "invite", "supervisor"]
)
async def test_gestion_refusee(kanban: Kanban, nom: str) -> None:
    """CA10 : enfant, écran (avec ou sans enfant), lecteur et système refusés."""
    client = await kanban.client(nom.removesuffix("_e1"))
    extra = E1 if nom.endswith("_e1") else {}
    commandes: list[tuple[str, dict[str, Any]]] = [
        (
            "projet/creer",
            {"nom": "Jardin", "icone": "mdi:flower", "couleur": "#22aa44"},
        ),
        ("projet/modifier", {"projet_id": "maison", "nom": "Logis"}),
        ("projet/supprimer", {"projet_id": "ecole"}),
        ("groupe/creer", {"nom": "Vaisselle"}),
        ("groupe/modifier", {"groupe_id": "enfants", "nom": "Les enfants"}),
        ("groupe/supprimer", {"groupe_id": "enfants"}),
        (
            "membre/creer",
            {"prenom": "Enfant 3", "role": "enfant", "couleur": "#123456"},
        ),
        ("membre/modifier", {"membre_id": "enfant_1", "couleur": "#123456"}),
        ("membre/supprimer", {"membre_id": "enfant_1"}),
        ("reglages/modifier", {"enfants_creent_directement": True}),
    ]
    attendu = {
        "tablette": "Depuis un écran partagé, choisissez d'abord l'enfant",
        "tablette_e1": "Gestion réservée",
        "enfant_lie": "Gestion réservée",
        "invite": "Lecture seule",
        "supervisor": "Lecture seule",
    }[nom]
    for commande, champs in commandes:
        erreur = await client.erreur(commande, **champs, **extra)
        _code(erreur, "unauthorized")
        assert erreur["message"].startswith(attendu), (commande, erreur)
    assert kanban.manager.reglages().enfants_creent_directement is False
    assert len(kanban.manager.membres()) == 4


# ---------------------------------------------------------------------------
# au_nom_de (CA2) et cas limites hors matrice
# ---------------------------------------------------------------------------


async def test_au_nom_de(kanban: Kanban) -> None:
    """CA2, CL7, CL8 : parent, inconnu, hors écran, dans une lecture."""
    tablette = await kanban.client("tablette")
    _code(
        await tablette.erreur("ticket/creer", **NOUVEAU, au_nom_de="parent_a"),
        "unauthorized",
    )
    erreur = await tablette.erreur("ticket/creer", **NOUVEAU, au_nom_de="inconnu")
    _code(erreur, "not_found")
    parent = await kanban.client("parent_admin")
    _code(await parent.erreur("ticket/creer", **NOUVEAU, **E1), "unauthorized")
    for commande in ("tableau", "subscribe"):
        erreur = await tablette.erreur(commande, **E1)
        _code(erreur, "invalid_format")
        assert "au_nom_de (champ non autorisé)" in erreur["message"]


async def test_membre_supprime_pendant_la_tablette(kanban: Kanban) -> None:
    """CL27 : au_nom_de d'un membre supprimé : not_found à la commande suivante.

    P1-d : seul un enfant sans historique se supprime (Enfant 3).
    """
    await kanban.manager.async_creer_membre("Enfant 3", "enfant", "#0891b2")
    tablette = await kanban.client("tablette")
    await tablette.ok("tableau", **{})
    await kanban.manager.async_supprimer_membre("enfant_3")
    E3 = {"au_nom_de": "enfant_3"}
    _code(await tablette.erreur("ticket/creer", **NOUVEAU, **E3), "not_found")


async def test_ecran_lie_a_un_membre(kanban: Kanban) -> None:
    """CL2 : l'écran prime ; lier un membre à un écran partagé est refusé."""
    tablette_id = kanban.utilisateurs["tablette"].id
    await kanban.manager.async_creer_membre(
        "Parent C", "parent", "#777777", utilisateur_id=tablette_id
    )
    tablette = await kanban.client("tablette")
    moi = (await tablette.ok("tableau"))["moi"]
    assert moi == {
        "profil": "ecran",
        "membre_id": None,
        "ecran_partage": True,
        "administration": False,
        "membre_archive": False,
    }
    _code(
        await tablette.erreur("ticket/valider", **kanban.cible("idee")), "unauthorized"
    )

    parent = await kanban.client("parent_admin")
    erreur = await parent.erreur(
        "membre/modifier", membre_id="enfant_1", utilisateur_id=tablette_id
    )
    _code(erreur, "invalid_format")
    assert "écran partagé" in erreur["message"]


async def test_admin_lie_a_un_enfant(kanban: Kanban) -> None:
    """CL4 : un admin lié à un enfant a le profil enfant, sans gestion."""
    await kanban.manager.async_creer_membre(
        "Enfant 3", "enfant", "#777777", utilisateur_id=kanban.utilisateurs["admin"].id
    )
    admin = await kanban.client("admin")
    moi = (await admin.ok("tableau"))["moi"]
    assert (moi["profil"], moi["membre_id"], moi["administration"]) == (
        "enfant",
        "enfant_3",
        False,
    )
    _code(await admin.erreur("reglages/modifier", archiver_fait=False), "unauthorized")
    _code(await admin.erreur("ticket/valider", **kanban.cible("idee")), "unauthorized")


async def test_ticket_archive(kanban: Kanban) -> None:
    """CL16 : sur un ticket archivé, seuls désarchiver et supprimer passent."""
    parent = await kanban.client("parent_admin")
    await parent.ok("ticket/archiver", **kanban.cible("groupe_enfants"))
    tablette = await kanban.client("tablette")
    refus: list[tuple[Any, str, dict[str, Any]]] = [
        (parent, "ticket/deplacer", {"statut": "en_cours"}),
        (parent, "ticket/modifier", {"titre": "Autre"}),
        (parent, "ticket/assigner", {"assignes": []}),
        (parent, "ticket/prendre", {}),
        (parent, "ticket/valider", {}),
        (parent, "ticket/ecarter", {}),
        (parent, "ticket/archiver", {"archive": True}),
        (tablette, "ticket/prendre", E1),
    ]
    for client, commande, champs in refus:
        erreur = await client.erreur(
            commande, **kanban.cible("groupe_enfants"), **champs
        )
        _code(erreur, "conflict")
    assert "archivé" in erreur["message"]
    ticket = (
        await parent.ok(
            "ticket/archiver", **kanban.cible("groupe_enfants"), archive=False
        )
    )["ticket"]
    assert ticket["archive_le"] is None
    _code(
        await parent.erreur(
            "ticket/archiver", **kanban.cible("groupe_enfants"), archive=False
        ),
        "conflict",
    )
    await parent.ok("ticket/archiver", **kanban.cible("groupe_enfants"))
    assert await parent.ok("ticket/supprimer", **kanban.cible("groupe_enfants")) is None


async def test_projet_archive(kanban: Kanban) -> None:
    """CL17 : ni création ni déplacement vers un projet archivé."""
    parent = await kanban.client("parent_admin")
    await parent.ok("projet/modifier", projet_id="vacances", archive=True)
    erreur = await parent.erreur("ticket/creer", titre="Valise", projet="vacances")
    _code(erreur, "invalid_format")
    assert "archivé" in erreur["message"]
    erreur = await parent.erreur(
        "ticket/modifier", **kanban.cible("e1"), projet="vacances"
    )
    _code(erreur, "invalid_format")
    # Un ticket déjà dans le projet archivé reste manipulable.
    await parent.ok("projet/modifier", projet_id="maison", archive=True)
    ticket = (
        await parent.ok("ticket/deplacer", **kanban.cible("e1"), statut="en_cours")
    )["ticket"]
    assert ticket["statut"] == "en_cours"


async def test_se_retrograder_ou_se_supprimer(kanban: Kanban) -> None:
    """CL19 : un parent admin ne se rétrograde pas et ne se supprime pas."""
    parent = await kanban.client("parent_admin")
    _code(
        await parent.erreur("membre/modifier", membre_id="parent_a", role="enfant"),
        "unauthorized",
    )
    _code(await parent.erreur("membre/supprimer", membre_id="parent_a"), "unauthorized")
    await parent.ok("membre/modifier", membre_id="parent_a", couleur="#000000")
    await parent.ok("membre/modifier", membre_id="parent_b", role="enfant")
    assert kanban.manager.membre("parent_a").role == "parent"


async def test_parent_non_admin_garde_fous(kanban: Kanban) -> None:
    """Q1, CL19, M3 : un parent non admin gère, sans pouvoir se rétrograder."""
    parent = await kanban.client("parent")
    moi = kanban.utilisateurs["parent"].id
    refus: list[tuple[str, dict[str, Any], str]] = [
        ("membre/modifier", {"membre_id": "parent_b", "role": "enfant"}, "en enfant"),
        ("membre/supprimer", {"membre_id": "parent_b"}, "supprimer votre propre"),
        (
            "membre/modifier",
            {"membre_id": "parent_b", "utilisateur_id": None},
            "délier votre propre membre",
        ),
        (
            "membre/modifier",
            {
                "membre_id": "parent_b",
                "utilisateur_id": kanban.utilisateurs["invite"].id,
            },
            "délier votre propre membre",
        ),
        (
            "membre/modifier",
            {"membre_id": "enfant_1", "utilisateur_id": moi},
            "votre propre compte",
        ),
    ]
    for commande, champs, message in refus:
        erreur = await parent.erreur(commande, **champs)
        _code(erreur, "unauthorized")
        assert message in erreur["message"], (commande, erreur)
    assert kanban.manager.membre("parent_b").role == "parent"
    assert kanban.manager.membre("parent_b").utilisateur_id == moi
    assert kanban.manager.membre("enfant_1").utilisateur_id is None
    assert (await parent.ok("tableau"))["moi"]["administration"] is True
    # Un autre parent peut, lui, délier Parent B.
    admin = await kanban.client("parent_admin")
    await admin.ok("membre/modifier", membre_id="parent_b", utilisateur_id=None)
    assert (await parent.ok("tableau"))["moi"]["profil"] == "lecteur"


async def test_admin_non_lie_ne_se_lie_pas_a_un_enfant(kanban: Kanban) -> None:
    """CL19 étendu : un admin non lié ne se rétrograde pas en se liant à un enfant."""
    admin = await kanban.client("admin")
    moi = kanban.utilisateurs["admin"].id
    erreur = await admin.erreur(
        "membre/creer",
        prenom="Enfant 3",
        role="enfant",
        couleur="#123456",
        utilisateur_id=moi,
    )
    _code(erreur, "unauthorized")
    assert "votre propre compte" in erreur["message"]
    _code(
        await admin.erreur("membre/modifier", membre_id="enfant_1", utilisateur_id=moi),
        "unauthorized",
    )
    # Lier son compte à un parent tout en le passant en enfant : refusé aussi.
    _code(
        await admin.erreur(
            "membre/modifier", membre_id="parent_b", utilisateur_id=moi, role="enfant"
        ),
        "unauthorized",
    )
    assert len(kanban.manager.membres()) == 4
    assert kanban.manager.membre("enfant_1").utilisateur_id is None
    assert kanban.manager.membre_par_utilisateur(moi) is None
    assert (await admin.ok("tableau"))["moi"]["administration"] is True

    # Se lier à un membre parent reste permis ; ensuite, CL19 s'applique.
    membre = (
        await admin.ok(
            "membre/creer",
            prenom="Parent C",
            role="parent",
            couleur="#123456",
            utilisateur_id=moi,
        )
    )["membre"]
    _code(
        await admin.erreur("membre/modifier", membre_id=membre["id"], role="enfant"),
        "unauthorized",
    )
    # Lier un autre compte à un enfant reste permis.
    await admin.ok(
        "membre/modifier",
        membre_id="enfant_1",
        utilisateur_id=kanban.utilisateurs["invite"].id,
    )


async def test_utilisateur_id_controle(kanban: Kanban) -> None:
    """CL20 : utilisateur inexistant, système ou écran partagé refusé."""
    parent = await kanban.client("parent_admin")
    desactive = MockUser(name="Ancien compte", is_active=False).add_to_hass(kanban.hass)
    for utilisateur_id in (
        "inconnu",
        kanban.utilisateurs["supervisor"].id,
        kanban.utilisateurs["tablette"].id,
        desactive.id,
    ):
        erreur = await parent.erreur(
            "membre/creer",
            prenom="Enfant 3",
            role="enfant",
            couleur="#123456",
            utilisateur_id=utilisateur_id,
        )
        _code(erreur, "invalid_format")
        assert erreur["message"].startswith("utilisateur_id")
    # Un compte déjà lié à un autre membre : refusé par le gestionnaire.
    erreur = await parent.erreur(
        "membre/modifier",
        membre_id="enfant_1",
        utilisateur_id=kanban.utilisateurs["parent"].id,
    )
    _code(erreur, "invalid_format")
    erreur = await parent.erreur(
        "membre/modifier", membre_id="enfant_1", utilisateur_id=desactive.id
    )
    _code(erreur, "invalid_format")
    assert "désactivé" in erreur["message"]
    membre = (
        await parent.ok(
            "membre/creer",
            prenom="Enfant 3",
            role="enfant",
            couleur="#123456",
            utilisateur_id=kanban.utilisateurs["invite"].id,
        )
    )["membre"]
    assert membre["utilisateur_id"] == kanban.utilisateurs["invite"].id
    invite = await kanban.client("invite")
    assert (await invite.ok("tableau"))["moi"]["profil"] == "enfant"
    # Délier : None est accepté.
    membre = (
        await parent.ok("membre/modifier", membre_id="enfant_3", utilisateur_id=None)
    )["membre"]
    assert membre["utilisateur_id"] is None


@pytest.mark.parametrize(
    "champ",
    [
        {"cree_par": "enfant_1"},
        {"version": 3},
        {"archive_le": None},
        {"cree_le": "2026-11-28T09:00:00+00:00"},
        {"recurrence_id": None},
        {"occurrence": 1},
        {"pris_par": "enfant_1"},
    ],
)
async def test_champs_geres_par_l_integration(
    kanban: Kanban, champ: dict[str, Any]
) -> None:
    """CL21 : les champs gérés par l'intégration sont refusés par le schéma.

    (``id`` est celui du message WebSocket : il ne peut pas désigner le ticket.)
    """
    parent = await kanban.client("parent_admin")
    erreur = await parent.erreur("ticket/creer", **NOUVEAU, **champ)
    _code(erreur, "invalid_format")
    assert f"{next(iter(champ))} (champ non autorisé)" in erreur["message"]


# ---------------------------------------------------------------------------
# Limite d'en-cours des enfants (Q3 : active par défaut, à 3)
# ---------------------------------------------------------------------------


async def _en_cours(kanban: Kanban, nombre: int, *assignes: str) -> list[str]:
    """Tickets en cours créés directement (sans limite) pour ces assignés."""
    return [
        (
            await kanban.manager.async_creer_ticket(
                f"En cours {i}", "maison", statut="en_cours", assignes=list(assignes)
            )
        ).id
        for i in range(nombre)
    ]


async def test_limite_en_cours_deplacer(kanban: Kanban) -> None:
    """Q3 : autorisé jusqu'à 3, refusé au 4e ; réordonner ne compte pas."""
    assert kanban.manager.reglages().limite_en_cours_active is True
    await _en_cours(kanban, 2, "enfant_1")
    tablette = await kanban.client("tablette")
    ticket = (
        await tablette.ok(
            "ticket/deplacer", **kanban.cible("e1"), statut="en_cours", **E1
        )
    )["ticket"]
    assert ticket["statut"] == "en_cours"  # 3e : autorisé
    erreur = await tablette.erreur(
        "ticket/deplacer", **kanban.cible("attente"), statut="en_cours", **E1
    )
    _code(erreur, "limite_en_cours")
    assert erreur["message"] == "Limite atteinte : 3 tickets en cours au maximum."
    assert kanban.manager.ticket(kanban.tickets["attente"]).statut == "en_attente"
    # Réordonner un ticket déjà en cours reste permis.
    await tablette.ok(
        "ticket/deplacer", **kanban.cible("e1"), statut="en_cours", ordre=0.5, **E1
    )
    # Le créer directement en cours n'est pas permis à un enfant.
    _code(
        await tablette.erreur(
            "ticket/creer", **NOUVEAU, statut="en_cours", assignes=["enfant_1"], **E1
        ),
        "unauthorized",
    )


async def test_limite_en_cours_parent_au_dela(kanban: Kanban) -> None:
    """Q3 : un parent fait passer un enfant au-delà de la limite, sans refus."""
    await _en_cours(kanban, 3, "enfant_1")
    parent = await kanban.client("parent")
    await parent.ok("ticket/deplacer", **kanban.cible("e1"), statut="en_cours")
    (autre,) = await _en_cours(kanban, 1, "enfant_2")
    kanban.tickets["autre"] = autre
    ticket = (
        await parent.ok(
            "ticket/assigner",
            **kanban.cible("autre"),
            assignes=["enfant_2", "enfant_1"],
        )
    )["ticket"]
    assert ticket["assignes"] == ["enfant_2", "enfant_1"]
    en_cours = [
        t
        for t in kanban.manager.tickets_actifs()
        if t.statut == "en_cours" and "enfant_1" in t.assignes
    ]
    assert len(en_cours) == 5


async def test_limite_en_cours_reglee_par_un_parent(kanban: Kanban) -> None:
    """Q3 : un parent (non admin, Q1) baisse la limite, puis la désactive."""
    parent = await kanban.client("parent")
    await parent.ok("reglages/modifier", limite_en_cours=1)
    await _en_cours(kanban, 1, "enfant_1")
    tablette = await kanban.client("tablette")
    erreur = await tablette.erreur(
        "ticket/deplacer", **kanban.cible("e1"), statut="en_cours", **E1
    )
    _code(erreur, "limite_en_cours")
    assert "1 ticket en cours au maximum" in erreur["message"]
    await parent.ok("reglages/modifier", limite_en_cours_active=False)
    await _en_cours(kanban, 5, "enfant_1")
    await tablette.ok("ticket/deplacer", **kanban.cible("e1"), statut="en_cours", **E1)
    await tablette.ok(
        "ticket/deplacer", **kanban.cible("attente"), statut="en_cours", **E1
    )


async def test_limite_en_cours_deux_assignes(kanban: Kanban) -> None:
    """Q3 : refus si l'un des enfants assignés dépasserait sa limite."""
    partage = await kanban.manager.async_creer_ticket(
        "Laver la voiture", "maison", assignes=["enfant_1", "enfant_2"]
    )
    kanban.tickets["partage"] = partage.id
    await _en_cours(kanban, 3, "enfant_2")
    tablette = await kanban.client("tablette")
    erreur = await tablette.erreur(
        "ticket/deplacer", **kanban.cible("partage"), statut="en_cours", **E1
    )
    _code(erreur, "limite_en_cours")
    assert erreur["message"] == (
        "Limite atteinte pour Enfant 2 : 3 tickets en cours au maximum."
    )
    enfant = await kanban.client("enfant_lie")
    erreur = await enfant.erreur(
        "ticket/deplacer", **kanban.cible("partage"), statut="en_cours"
    )
    _code(erreur, "limite_en_cours")
    assert erreur["message"].startswith("Limite atteinte : 3")
    assert kanban.version("partage") == 1


async def test_limite_en_cours_prise(kanban: Kanban) -> None:
    """Q3 : prendre un ticket de groupe déjà en cours, c'est y entrer."""
    groupe = await kanban.manager.async_creer_ticket(
        "Ranger le garage", "maison", statut="en_cours", groupe="enfants"
    )
    kanban.tickets["groupe_en_cours"] = groupe.id
    await _en_cours(kanban, 3, "enfant_1")
    tablette = await kanban.client("tablette")
    erreur = await tablette.erreur(
        "ticket/prendre", **kanban.cible("groupe_en_cours"), **E1
    )
    _code(erreur, "limite_en_cours")
    # Prendre un ticket à faire n'entre pas en cours : permis.
    await tablette.ok("ticket/prendre", **kanban.cible("groupe_enfants"), **E1)
    # Enfant 2 a de la place : il prend le ticket en cours.
    enfant = await kanban.client("enfant_lie")
    ticket = (await enfant.ok("ticket/prendre", **kanban.cible("groupe_en_cours")))[
        "ticket"
    ]
    assert (ticket["assignes"], ticket["statut"]) == (["enfant_2"], "en_cours")
