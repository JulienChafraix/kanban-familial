"""API WebSocket, lot P1-d : picto, nature, fiche complète, champ fautif.

CA6, CA8 à CA12, CA16, CA17, et CA11 par WebSocket.
"""

from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant
import pytest

from .conftest import Kanban

E1 = {"au_nom_de": "enfant_1"}
IDEE = {"titre": "Cabane", "projet": "maison"}


def _code(erreur: dict[str, Any], code: str) -> None:
    assert erreur["code"] == code, erreur


# ---------------------------------------------------------------------------
# CA6 : nature d'un ticket créé par un enfant
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("direct", [False, True])
async def test_enfant_cree_obligatoire(kanban: Kanban, direct: bool) -> None:
    """CA6, CA9 : enfant lié, tablette avec ou sans enfant : obligatoire, picto permis.

    Même dans un projet en coup de main (Maison) et avec la création directe.
    """
    await kanban.manager.async_modifier_reglages(enfants_creent_directement=direct)
    enfant = await kanban.client("enfant_lie")
    tablette = await kanban.client("tablette")
    for client, extra, statut in (
        (enfant, {"assignes": ["enfant_2"]}, "a_faire"),
        (tablette, {**E1, "assignes": ["enfant_1"]}, "a_faire"),
        (tablette, {}, None),
    ):
        champs = {**IDEE, "picto": "🧸", **extra}
        if statut:
            champs["statut"] = statut
        ticket = (await client.ok("ticket/creer", **champs))["ticket"]
        assert ticket["nature"] == "obligatoire"
        assert ticket["picto"] == "🧸"
        attendu = "a_faire" if direct and extra else "idee"
        assert ticket["statut"] == attendu


async def test_parent_cree_avec_ou_sans_nature(kanban: Kanban) -> None:
    """CA5 : un parent obtient la nature du projet, ou celle qu'il donne."""
    parent = await kanban.client("parent")
    sans = (await parent.ok("ticket/creer", **IDEE))["ticket"]
    assert sans["nature"] == "coup_de_main"
    ecole = (await parent.ok("ticket/creer", titre="Devoirs", projet="ecole"))["ticket"]
    assert ecole["nature"] == "obligatoire"
    avec = (
        await parent.ok(
            "ticket/creer", **IDEE, nature="obligatoire", picto="mdi:hammer"
        )
    )["ticket"]
    assert (avec["nature"], avec["picto"]) == ("obligatoire", "mdi:hammer")


async def test_nature_envoyee_par_un_enfant(kanban: Kanban) -> None:
    """CA6, CL1 : nature envoyée par un enfant ou un écran : unauthorized, rien créé."""
    nb = len(kanban.manager.tickets())
    enfant = await kanban.client("enfant_lie")
    erreur = await enfant.erreur("ticket/creer", **IDEE, nature="coup_de_main")
    _code(erreur, "unauthorized")
    assert erreur["message"] == "Un enfant ne peut pas renseigner le champ nature."
    tablette = await kanban.client("tablette")
    _code(
        await tablette.erreur("ticket/creer", **IDEE, nature="coup_de_main", **E1),
        "unauthorized",
    )
    _code(
        await tablette.erreur("ticket/creer", **IDEE, nature="coup_de_main"),
        "unauthorized",
    )
    lecteur = await kanban.client("invite")
    _code(await lecteur.erreur("ticket/creer", **IDEE, picto="🧸"), "unauthorized")
    assert len(kanban.manager.tickets()) == nb


# ---------------------------------------------------------------------------
# CA8 : aucune voie pour un enfant
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("cle", ["nature", "picto"])
async def test_cle_nature_ou_picto_dans_les_commandes_enfant(
    kanban: Kanban, cle: str
) -> None:
    """CA8, CL2 : nature ou picto dans deplacer, prendre ou rendre : invalid_format."""
    valeur = "coup_de_main" if cle == "nature" else "🧸"
    enfant = await kanban.client("enfant_lie")
    tablette = await kanban.client("tablette")
    avant = kanban.manager._serialiser()
    for client, commande, champs in (
        (enfant, "ticket/deplacer", {**kanban.cible("e2"), "statut": "en_cours"}),
        (
            tablette,
            "ticket/deplacer",
            {**kanban.cible("e1"), "statut": "en_cours", **E1},
        ),
        (tablette, "ticket/prendre", {**kanban.cible("groupe_enfants"), **E1}),
        (tablette, "ticket/rendre", {**kanban.cible("groupe_enfants"), **E1}),
    ):
        erreur = await client.erreur(commande, **champs, **{cle: valeur})
        _code(erreur, "invalid_format")
        assert erreur["champs"] == [cle]
    assert kanban.manager._serialiser() == avant


async def test_commandes_de_parent_refusees(kanban: Kanban) -> None:
    """CA8 : modifier, valider, projets et réglages refusés à tout non-parent."""
    avant = kanban.manager._serialiser()
    clients = [
        (await kanban.client("enfant_lie"), {}),
        (await kanban.client("tablette"), E1),
        (await kanban.client("tablette"), {}),
        (await kanban.client("invite"), {}),
    ]
    for client, extra in clients:
        for commande, champs in (
            ("ticket/modifier", {**kanban.cible("e2"), "nature": "coup_de_main"}),
            ("ticket/modifier", {**kanban.cible("e2"), "picto": "🧸"}),
            ("ticket/valider", {**kanban.cible("idee"), "nature": "coup_de_main"}),
            ("projet/creer", {"nom": "X", "icone": "mdi:x", "couleur": "#123456"}),
            (
                "projet/modifier",
                {"projet_id": "ecole", "nature_par_defaut": "coup_de_main"},
            ),
            ("reglages/modifier", {"limite_en_cours": 5}),
        ):
            _code(await client.erreur(commande, **champs, **extra), "unauthorized")
    assert kanban.manager._serialiser() == avant


# ---------------------------------------------------------------------------
# CA9, CA10 : picto, modification atomique, validation
# ---------------------------------------------------------------------------


async def test_parent_change_et_efface_le_picto(kanban: Kanban) -> None:
    """CA9 : seul un parent change ou efface le picto ; invalide : champs picto."""
    parent = await kanban.client("parent")
    ticket = (await parent.ok("ticket/modifier", **kanban.cible("e1"), picto="🧹"))[
        "ticket"
    ]
    assert ticket["picto"] == "🧹"
    ticket = (await parent.ok("ticket/modifier", **kanban.cible("e1"), picto=None))[
        "ticket"
    ]
    assert ticket["picto"] is None
    erreur = await parent.erreur("ticket/modifier", **kanban.cible("e1"), picto="balai")
    _code(erreur, "invalid_format")
    assert erreur["champs"] == ["picto"]
    assert erreur["message"].startswith("picto : un seul émoji ou une icône mdi:nom")
    erreur = await parent.erreur("ticket/creer", **IDEE, picto="🧸🧸")
    assert erreur["champs"] == ["picto"]


async def test_modifier_complet_atomique(kanban: Kanban) -> None:
    """CA10 : tous les champs en une commande, une version, un seul événement."""
    parent = await kanban.client("parent")
    abonnement, _ = await parent.abonner()
    pris = await kanban.manager.async_prendre_ticket(
        kanban.tickets["groupe_enfants"], "enfant_1"
    )
    await parent.evenements_en_attente(abonnement)
    ticket = (
        await parent.ok(
            "ticket/modifier",
            ticket_id=pris.id,
            version=pris.version,
            titre="Vider et ranger",
            description="**Vite**",
            projet="quotidien",
            priorite="haute",
            echeance={"date": "2026-12-06", "heure": "18:00"},
            etiquettes=["cuisine"],
            picto="🍽️",
            nature="obligatoire",
            assignes=["enfant_2"],
            groupe=None,
            statut="en_attente",
            attente={"motif": "Lave-vaisselle en panne", "relance_le": "2026-12-08"},
        )
    )["ticket"]
    assert ticket["version"] == pris.version + 1
    assert ticket["pris_par"] is None
    assert ticket["groupe"] is None
    assert ticket["statut"] == "en_attente"
    assert ticket["attente"]["motif"] == "Lave-vaisselle en panne"
    assert (ticket["picto"], ticket["nature"]) == ("🍽️", "obligatoire")
    (evenement,) = await parent.evenements_en_attente(abonnement)
    assert len(evenement["changements"]) == 1
    # Sortie de « En attente » : le motif est vidé ; « Fait » remplit fait_le.
    fait = (
        await parent.ok(
            "ticket/modifier",
            ticket_id=pris.id,
            version=ticket["version"],
            statut="fait",
        )
    )["ticket"]
    assert fait["attente"] is None
    assert fait["fait_le"] is not None


async def test_modifier_statut_attente_sans_motif(kanban: Kanban) -> None:
    """CA10, CA16 : passer en attente sans motif : invalid_format au champ attente."""
    parent = await kanban.client("parent")
    erreur = await parent.erreur(
        "ticket/modifier", **kanban.cible("e1"), statut="en_attente"
    )
    _code(erreur, "invalid_format")
    assert erreur["champs"] == ["attente"]
    erreur = await parent.erreur(
        "ticket/modifier",
        **kanban.cible("e1"),
        statut="en_attente",
        attente={"motif": "x" * 201},
    )
    assert erreur["champs"] == ["attente.motif"]


async def test_valider_avec_et_sans_nature(kanban: Kanban) -> None:
    """CA7 : une idée validée prend la nature du projet, ou celle donnée."""
    parent = await kanban.client("parent")
    assert kanban.manager.ticket(kanban.tickets["idee"]).nature.value == "coup_de_main"
    idee_enfant = (
        await (await kanban.client("tablette")).ok("ticket/creer", **IDEE, **E1)
    )["ticket"]
    assert idee_enfant["nature"] == "obligatoire"
    valide = (
        await parent.ok(
            "ticket/valider",
            ticket_id=idee_enfant["id"],
            version=idee_enfant["version"],
        )
    )["ticket"]
    assert (valide["statut"], valide["nature"]) == ("a_faire", "coup_de_main")
    valide = (
        await parent.ok(
            "ticket/valider", **kanban.cible("idee_e1"), nature="obligatoire"
        )
    )["ticket"]
    assert valide["nature"] == "obligatoire"


async def test_deplacer_hors_des_idees_par_un_parent(kanban: Kanban) -> None:
    """CA7 : une idée d'enfant déplacée par un parent prend la nature du projet."""
    tablette = await kanban.client("tablette")
    idee = (await tablette.ok("ticket/creer", **IDEE, **E1))["ticket"]
    parent = await kanban.client("parent")
    deplace = (
        await parent.ok(
            "ticket/deplacer",
            ticket_id=idee["id"],
            version=idee["version"],
            statut="en_cours",
        )
    )["ticket"]
    assert deplace["nature"] == "coup_de_main"


# ---------------------------------------------------------------------------
# CA12 : projets et bornes des réglages
# ---------------------------------------------------------------------------


async def test_projets_avec_nature(kanban: Kanban) -> None:
    """CA12 : projet/creer et projet/modifier acceptent nature_par_defaut."""
    parent = await kanban.client("parent")
    projet = (
        await parent.ok(
            "projet/creer",
            nom="Piano",
            icone="mdi:piano",
            couleur="#123456",
            nature_par_defaut="obligatoire",
        )
    )["projet"]
    assert projet["nature_par_defaut"] == "obligatoire"
    projet = (
        await parent.ok(
            "projet/modifier", projet_id=projet["id"], nature_par_defaut="coup_de_main"
        )
    )["projet"]
    assert projet["nature_par_defaut"] == "coup_de_main"
    erreur = await parent.erreur(
        "projet/modifier", projet_id=projet["id"], nature_par_defaut="bonus"
    )
    _code(erreur, "invalid_format")
    assert erreur["champs"] == ["nature_par_defaut"]


@pytest.mark.parametrize(
    ("champ", "valeur", "valide"),
    [
        ("limite_en_cours", 1, True),
        ("limite_en_cours", 20, True),
        ("limite_en_cours", 0, False),
        ("limite_en_cours", 21, False),
        ("limite_en_cours", True, False),
        ("archiver_fait_apres_jours", 1, True),
        ("archiver_fait_apres_jours", 365, True),
        ("archiver_fait_apres_jours", 366, False),
        ("archiver_fait_apres_jours", 0, False),
    ],
)
async def test_bornes_des_reglages(
    kanban: Kanban, champ: str, valeur: Any, valide: bool
) -> None:
    """CA12, CA34 : limite de 1 à 20, jours de 1 à 365 ; sinon invalid_format."""
    parent = await kanban.client("parent")
    reponse = await parent.envoyer("reglages/modifier", **{champ: valeur})
    if valide:
        assert reponse["success"], reponse
        assert getattr(kanban.manager.reglages(), champ) == valeur
    else:
        _code(reponse["error"], "invalid_format")
        assert reponse["error"]["champs"] == [champ]


async def test_reglages_pris_en_compte(kanban: Kanban) -> None:
    """CA34 : création directe et limite d'en-cours appliquées par le serveur."""
    parent = await kanban.client("parent")
    tablette = await kanban.client("tablette")
    await parent.ok("reglages/modifier", enfants_creent_directement=True)
    ticket = (
        await tablette.ok(
            "ticket/creer", **IDEE, statut="a_faire", assignes=["enfant_1"], **E1
        )
    )["ticket"]
    assert ticket["statut"] == "a_faire"
    await parent.ok("reglages/modifier", limite_en_cours=1)
    await tablette.ok("ticket/deplacer", **kanban.cible("e1"), statut="en_cours", **E1)
    _code(
        await tablette.erreur(
            "ticket/deplacer",
            ticket_id=ticket["id"],
            version=ticket["version"],
            statut="en_cours",
            **E1,
        ),
        "limite_en_cours",
    )
    await parent.ok("reglages/modifier", limite_en_cours_active=False)
    await tablette.ok(
        "ticket/deplacer",
        ticket_id=ticket["id"],
        version=ticket["version"],
        statut="en_cours",
        **E1,
    )
    await parent.ok(
        "reglages/modifier", archiver_fait=False, archiver_fait_apres_jours=30
    )
    reglages = kanban.manager.reglages()
    assert (reglages.archiver_fait, reglages.archiver_fait_apres_jours) == (False, 30)


# ---------------------------------------------------------------------------
# CA16 : champ fautif dans les erreurs
# ---------------------------------------------------------------------------


async def test_champs_dans_les_erreurs(kanban: Kanban) -> None:
    """CA16 : schéma et ErreurValidation portent champs ; les autres erreurs non."""
    parent = await kanban.client("parent")
    erreur = await parent.erreur(
        "ticket/creer",
        titre="x",
        projet="maison",
        etiquettes=["a", "b", "c", "x" * 51],
        attente={"motif": 3},
    )
    assert erreur["code"] == "invalid_format"
    assert sorted(erreur["champs"]) == ["attente.motif", "etiquettes[3]"]
    assert erreur["message"].startswith("Message mal formé : ")
    erreur = await parent.erreur(
        "ticket/creer", titre="x", projet="maison", echeance={"date": "demain"}
    )
    assert erreur["champs"] == ["echeance.date"]
    erreur = await parent.erreur("ticket/creer", titre="  ", projet="maison")
    assert erreur == {
        "code": "invalid_format",
        "message": "titre : texte obligatoire",
        "champs": ["titre"],
    }
    # Autres erreurs : pas de clé champs.
    for commande, champs in (
        ("ticket/deplacer", {**kanban.cible("e1"), "version": 99, "statut": "fait"}),
        ("projet/supprimer", {"projet_id": "maison"}),
        ("ticket/modifier", kanban.cible("e1")),
    ):
        assert "champs" not in await parent.erreur(commande, **champs)
    enfant = await kanban.client("enfant_lie")
    assert "champs" not in await enfant.erreur(
        "ticket/modifier", **kanban.cible("e2"), titre="x"
    )


# ---------------------------------------------------------------------------
# CA17 : person
# ---------------------------------------------------------------------------


async def test_person_existante_ou_inconnue(
    hass: HomeAssistant, kanban: Kanban
) -> None:
    """CA17 : person inconnue refusée (champ person), existante acceptée, null délie."""
    hass.states.async_set(
        "person.parent_a",
        "home",
        {
            "user_id": kanban.utilisateurs["parent_admin"].id,
            "friendly_name": "Parent A",
        },
    )
    parent = await kanban.client("parent")
    erreur = await parent.erreur(
        "membre/modifier", membre_id="parent_a", person="person.inconnue"
    )
    assert erreur == {
        "code": "invalid_format",
        "message": "person : entité inconnue person.inconnue",
        "champs": ["person"],
    }
    erreur = await parent.erreur(
        "membre/creer",
        prenom="Enfant 3",
        role="enfant",
        couleur="#123456",
        person="person.x",
    )
    assert erreur["champs"] == ["person"]
    erreur = await parent.erreur(
        "membre/modifier", membre_id="parent_a", person="Personne A"
    )
    assert erreur["champs"] == ["person"]
    membre = (
        await parent.ok(
            "membre/modifier", membre_id="parent_a", person="person.parent_a"
        )
    )["membre"]
    assert membre["person"] == "person.parent_a"
    membre = (await parent.ok("membre/modifier", membre_id="parent_a", person=None))[
        "membre"
    ]
    assert membre["person"] is None


# ---------------------------------------------------------------------------
# CA11 : suppressions par WebSocket
# ---------------------------------------------------------------------------


async def test_suppressions_par_websocket(kanban: Kanban) -> None:
    """CA11 : membre et groupe utilisés : conflict ; non-parent : unauthorized."""
    manager = kanban.manager
    parent = await kanban.client("parent")
    erreur = await parent.erreur("membre/supprimer", membre_id="enfant_1")
    _code(erreur, "conflict")
    assert erreur["message"].startswith("Impossible de supprimer Enfant 1 :")
    groupe = await manager.async_creer_groupe("Les grands", ["enfant_1"])
    ticket = await manager.async_creer_ticket("Linge", "maison", groupe=groupe.id)
    await manager.async_archiver_ticket(ticket.id)
    erreur = await parent.erreur("groupe/supprimer", groupe_id=groupe.id)
    _code(erreur, "conflict")
    assert erreur["message"] == (
        "Impossible de supprimer le groupe Les grands : 1 ticket(s), dont 1 "
        "archivé(s), et 0 règle(s) l'utilisent. Son historique serait perdu. "
        "Archivez-le plutôt."
    )
    libre = await manager.async_creer_groupe("Libre")
    for nom, extra in (("enfant_lie", {}), ("tablette", E1), ("invite", {})):
        client = await kanban.client(nom)
        _code(
            await client.erreur("groupe/supprimer", groupe_id=libre.id, **extra),
            "unauthorized",
        )
    await parent.ok("groupe/supprimer", groupe_id=libre.id)
