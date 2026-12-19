"""API WebSocket des étoiles et des envies (lot P3-b, 3.4) : CA2, CA9, CA16.

Les trois commandes ``envie/proposer``, ``etoiles/corriger`` et
``etoiles/journal`` ; la clé ``etoiles`` de l'instantané et la collection
``etoiles`` des événements ; les réglages et l'avatar kawaii ; ``envie``
refusé dans les schémas.
"""

from __future__ import annotations

from typing import Any

from homeassistant.exceptions import HomeAssistantError
import pytest
import voluptuous as vol

from custom_components.kanban_familial.const import AVATARS_KAWAII
from custom_components.kanban_familial.exceptions import ErreurValidation

from .common import appeler_action, donner_etoiles
from .conftest import Kanban

ENVIE = {"titre": "Choisir le film du vendredi", "picto": "🎬", "projet": "quotidien"}


@pytest.fixture
async def tableau(kanban: Kanban) -> Kanban:
    """Le tableau de test ; Enfant 2 (compte lié) a 6 étoiles."""
    await donner_etoiles(kanban.manager, "enfant_2", 6)
    return kanban


# ---------------------------------------------------------------------------
# envie/proposer
# ---------------------------------------------------------------------------


async def test_envie_proposer(tableau: Kanban) -> None:
    """CA16 : réponse {ticket, etoiles} ; le ticket porte l'envie réservée."""
    enfant = await tableau.client("enfant_lie")
    resultat = await enfant.ok("envie/proposer", **ENVIE)
    assert set(resultat) == {"ticket", "etoiles"}
    ticket = resultat["ticket"]
    assert (ticket["statut"], ticket["assignes"], ticket["nature"]) == (
        "idee",
        ["enfant_2"],
        "obligatoire",
    )
    # P3-h : une envie écrite porte ``proposee: null``.
    assert ticket["envie"] == {
        "membre": "enfant_2",
        "prix": 5,
        "etat": "reservee",
        "proposee": None,
    }
    assert ticket["picto"] == "🎬"
    assert resultat["etoiles"]["membre_id"] == "enfant_2"
    assert (resultat["etoiles"]["disponible"], resultat["etoiles"]["reserve"]) == (1, 5)
    assert set(resultat["etoiles"]) == {
        "membre_id",
        "disponible",
        "reserve",
        "semaine",
        "semaine_fin",
        # Lot P3-k.
        "envies_jour",
    }


async def test_envie_insuffisante(tableau: Kanban) -> None:
    """CA16 : etoiles_insuffisantes, message et clé manque ; rien n'est écrit."""
    enfant = await tableau.client("enfant_lie")
    await enfant.ok("envie/proposer", **ENVIE)
    nb = len(tableau.manager.tickets())
    erreur = await enfant.erreur("envie/proposer", **ENVIE)
    assert erreur == {
        "code": "etoiles_insuffisantes",
        "message": "Il manque 4 étoiles.",
        "manque": 4,
    }
    assert len(tableau.manager.tickets()) == nb


@pytest.mark.parametrize(
    ("champs", "champ"),
    [
        ({"picto": "abc"}, "picto"),
        ({"picto": "🎬 film"}, "picto"),
        ({"projet": "inconnu"}, "projet"),
        ({"titre": " "}, "titre"),
    ],
)
async def test_envie_valeurs_invalides(
    tableau: Kanban, champs: dict[str, Any], champ: str
) -> None:
    """CA16 : invalid_format avec le champ fautif (models)."""
    enfant = await tableau.client("enfant_lie")
    erreur = await enfant.erreur("envie/proposer", **{**ENVIE, **champs})
    assert erreur["code"] == "invalid_format"
    assert erreur["champs"] == [champ]


@pytest.mark.parametrize(
    ("champs", "attendu"),
    [
        ({"titre": ""}, "titre (longueur hors limites)"),
        ({"titre": "x" * 201}, "titre (longueur hors limites)"),
        ({"picto": ""}, "picto (longueur hors limites)"),
        ({"picto": None}, "picto (type incorrect)"),
        ({"projet": 3}, "projet (type incorrect)"),
        ({"envie": {"prix": 0}}, "envie (champ non autorisé)"),
        ({"prix": 1}, "prix (champ non autorisé)"),
    ],
)
async def test_envie_schema(
    tableau: Kanban, champs: dict[str, Any], attendu: str
) -> None:
    """CA16 : schéma fermé, sans coercition, messages en français."""
    enfant = await tableau.client("enfant_lie")
    erreur = await enfant.erreur("envie/proposer", **{**ENVIE, **champs})
    assert erreur["code"] == "invalid_format"
    assert erreur["message"] == f"Message mal formé : {attendu}."


async def test_envie_picto_obligatoire(tableau: Kanban) -> None:
    """CA16 : sans picto, le message est mal formé."""
    enfant = await tableau.client("enfant_lie")
    erreur = await enfant.erreur("envie/proposer", titre="Film", projet="quotidien")
    assert (
        erreur["message"] == "Message mal formé : picto (champ obligatoire manquant)."
    )


async def test_envie_en_pause_ou_boite_fermee(tableau: Kanban) -> None:
    """CA16 : conflict quand les étoiles sont en pause ou la boîte fermée."""
    enfant = await tableau.client("enfant_lie")
    await tableau.manager.async_modifier_reglages(etoiles_actives=False)
    assert await enfant.erreur("envie/proposer", **ENVIE) == {
        "code": "conflict",
        "message": "Les étoiles sont en pause.",
    }
    await tableau.manager.async_modifier_reglages(
        etoiles_actives=True, boite_a_idees=False
    )
    assert await enfant.erreur("envie/proposer", **ENVIE) == {
        "code": "conflict",
        "message": "La boîte à idées est fermée.",
    }


# ---------------------------------------------------------------------------
# etoiles/corriger
# ---------------------------------------------------------------------------


async def test_corriger(tableau: Kanban) -> None:
    """CA9 : une correction tracée (par, motif) ; réponse {etoiles}."""
    parent = await tableau.client("parent_admin")
    resultat = await parent.ok(
        "etoiles/corriger", membre_id="enfant_2", montant=-2, motif="  anniversaire "
    )
    assert resultat["etoiles"]["disponible"] == 4
    correction = tableau.manager.journal_etoiles(["enfant_2"], 1)[0]
    assert (correction.type, correction.montant, correction.par, correction.motif) == (
        "correction",
        -2,
        "parent_a",
        "anniversaire",
    )
    # Admin non lié : par vaut None ; motif facultatif ou nul.
    admin = await tableau.client("admin")
    await admin.ok("etoiles/corriger", membre_id="enfant_1", montant=3, motif=None)
    correction = tableau.manager.journal_etoiles(["enfant_1"], 1)[0]
    assert (correction.par, correction.motif) == (None, None)
    # Un enfant archivé se corrige aussi.
    await tableau.manager.async_creer_membre("Enfant 3", "enfant", "#123456")
    await tableau.manager.async_archiver_membre("enfant_3")
    await admin.ok("etoiles/corriger", membre_id="enfant_3", montant=1)


async def test_corriger_sous_zero_refuse(tableau: Kanban) -> None:
    """CA9 : un solde qui deviendrait négatif est refusé, rien n'est écrit."""
    parent = await tableau.client("parent_admin")
    nb = len(tableau.manager._mouvements)
    erreur = await parent.erreur("etoiles/corriger", membre_id="enfant_2", montant=-7)
    assert erreur == {
        "code": "invalid_format",
        "message": "Au plus −6 : le solde ne descend pas sous zéro.",
        "champs": ["montant"],
    }
    assert len(tableau.manager._mouvements) == nb
    await parent.ok("etoiles/corriger", membre_id="enfant_2", montant=-6)


@pytest.mark.parametrize(
    ("champs", "attendu"),
    [
        ({"montant": 0}, "montant (valeur hors limites)"),
        ({"montant": 1000}, "montant (valeur hors limites)"),
        ({"montant": -1000}, "montant (valeur hors limites)"),
        ({"montant": "1"}, "montant (type incorrect)"),
        ({"montant": True}, "montant (type incorrect)"),
        ({"montant": 1.0}, "montant (type incorrect)"),
        ({"motif": "x" * 201}, "motif (valeur invalide)"),
        ({"motif": 3}, "motif (valeur invalide)"),
    ],
)
async def test_corriger_schema(
    tableau: Kanban, champs: dict[str, Any], attendu: str
) -> None:
    """CA9 : montant 0 ou hors bornes, motif trop long : champ nommé."""
    parent = await tableau.client("parent_admin")
    erreur = await parent.erreur(
        "etoiles/corriger", **{"membre_id": "enfant_1", "montant": 1, **champs}
    )
    assert erreur["code"] == "invalid_format"
    assert erreur["message"] == f"Message mal formé : {attendu}."
    assert erreur["champs"] == [next(iter(champs))]


async def test_corriger_un_parent_ou_un_inconnu(tableau: Kanban) -> None:
    """CA9, CL18 : un parent : invalid_format (membre_id) ; un inconnu : not_found."""
    parent = await tableau.client("parent_admin")
    erreur = await parent.erreur("etoiles/corriger", membre_id="parent_b", montant=1)
    assert erreur["code"] == "invalid_format"
    assert erreur["champs"] == ["membre_id"]
    erreur = await parent.erreur("etoiles/corriger", membre_id="personne", montant=1)
    assert erreur["code"] == "not_found"


# ---------------------------------------------------------------------------
# etoiles/journal
# ---------------------------------------------------------------------------


async def test_journal(tableau: Kanban) -> None:
    """CA9 : du plus récent au plus ancien, limite respectée, titre d'un ticket
    supprimé gardé, forme d'un mouvement."""
    manager = tableau.manager
    parent = await tableau.client("parent_admin")
    await parent.ok("ticket/deplacer", **tableau.cible("e2"), statut="fait")
    await parent.ok("ticket/supprimer", **tableau.cible("e2"))
    await parent.ok("etoiles/corriger", membre_id="enfant_1", montant=2, motif="bonus")
    resultat = await parent.ok("etoiles/journal")
    assert [(m["membre"], m["type"]) for m in resultat["mouvements"]] == [
        ("enfant_1", "correction"),
        ("enfant_2", "gain"),
        ("enfant_2", "correction"),
    ]
    gain = resultat["mouvements"][1]
    assert set(gain) == {
        "id",
        "membre",
        "type",
        "montant",
        "reserve",
        "ticket_id",
        "titre",
        "cause",
        "motif",
        "par",
        "plancher",
        "le",
    }
    assert (gain["titre"], gain["ticket_id"], gain["par"]) == (
        "Mettre la table",
        tableau.tickets["e2"],
        "parent_a",
    )
    limite = await parent.ok("etoiles/journal", limite=1)
    assert [m["type"] for m in limite["mouvements"]] == ["correction"]
    seul = await parent.ok("etoiles/journal", membre_id="enfant_2")
    assert {m["membre"] for m in seul["mouvements"]} == {"enfant_2"}
    assert len(manager.journal_etoiles()) == 3


@pytest.mark.parametrize(
    ("champs", "attendu"),
    [
        ({"limite": 0}, "limite (valeur hors limites)"),
        ({"limite": 201}, "limite (valeur hors limites)"),
        ({"limite": "5"}, "limite (type incorrect)"),
        ({"membre_id": ""}, "membre_id (longueur hors limites)"),
    ],
)
async def test_journal_schema(
    tableau: Kanban, champs: dict[str, Any], attendu: str
) -> None:
    """CA9 : limite de 1 à 200."""
    parent = await tableau.client("parent_admin")
    erreur = await parent.erreur("etoiles/journal", **champs)
    assert erreur["message"] == f"Message mal formé : {attendu}."


async def test_journal_membre_inconnu(tableau: Kanban) -> None:
    """CA9 : un membre inconnu : not_found."""
    parent = await tableau.client("parent_admin")
    assert (await parent.erreur("etoiles/journal", membre_id="personne"))[
        "code"
    ] == "not_found"


# ---------------------------------------------------------------------------
# Réglages et membres
# ---------------------------------------------------------------------------


async def test_reglages_prix_envie(tableau: Kanban) -> None:
    """CA16 : prix_envie de 1 à 20 ; etoiles_actives booléen."""
    parent = await tableau.client("parent_admin")
    for valeur in (0, 21):
        erreur = await parent.erreur("reglages/modifier", prix_envie=valeur)
        assert (
            erreur["message"] == "Message mal formé : prix_envie (valeur hors limites)."
        )
    erreur = await parent.erreur("reglages/modifier", etoiles_actives="oui")
    assert erreur["message"] == "Message mal formé : etoiles_actives (type incorrect)."
    resultat = await parent.ok(
        "reglages/modifier", prix_envie=20, etoiles_actives=False
    )
    assert (
        resultat["reglages"]["prix_envie"],
        resultat["reglages"]["etoiles_actives"],
    ) == (
        20,
        False,
    )


async def test_avatar_kawaii(tableau: Kanban) -> None:
    """CA2, CA16 : membre/modifier et membre/creer acceptent un avatar du
    catalogue, refusent un inconnu (champ avatar_kawaii), acceptent nul."""
    parent = await tableau.client("parent_admin")
    for ident in AVATARS_KAWAII:
        resultat = await parent.ok(
            "membre/modifier", membre_id="enfant_1", avatar_kawaii=ident
        )
        assert resultat["membre"]["avatar_kawaii"] == ident
    erreur = await parent.erreur(
        "membre/modifier", membre_id="enfant_1", avatar_kawaii="licorne"
    )
    assert erreur["code"] == "invalid_format"
    assert erreur["champs"] == ["avatar_kawaii"]
    erreur = await parent.erreur(
        "membre/modifier", membre_id="enfant_1", avatar_kawaii="x" * 33
    )
    assert erreur["message"] == "Message mal formé : avatar_kawaii (valeur invalide)."
    resultat = await parent.ok(
        "membre/modifier", membre_id="enfant_1", avatar_kawaii=None
    )
    assert resultat["membre"]["avatar_kawaii"] is None
    resultat = await parent.ok(
        "membre/creer",
        prenom="Enfant 3",
        role="enfant",
        couleur="#123456",
        avatar_kawaii="lapin",
    )
    assert resultat["membre"]["avatar_kawaii"] == "lapin"
    tableau_lu = await parent.ok("tableau")
    membres = {m["id"]: m for m in tableau_lu["membres"]}
    assert membres["enfant_3"]["avatar_kawaii"] == "lapin"
    # Un enfant ne choisit pas son avatar (P1-d).
    enfant = await tableau.client("enfant_lie")
    erreur = await enfant.erreur(
        "membre/modifier", membre_id="enfant_2", avatar_kawaii="chat"
    )
    assert erreur["code"] == "unauthorized"


# ---------------------------------------------------------------------------
# envie refusée dans les schémas des tickets et des actions (CA10)
# ---------------------------------------------------------------------------


async def test_envie_refusee_dans_les_schemas(tableau: Kanban) -> None:
    """CA10 : envie n'est dans aucun schéma de ticket/creer ni de ticket/modifier."""
    parent = await tableau.client("parent_admin")
    envie = {"membre": "enfant_1", "prix": 1, "etat": "debitee"}
    erreur = await parent.erreur(
        "ticket/creer", titre="Film", projet="maison", envie=envie
    )
    assert erreur["message"] == "Message mal formé : envie (champ non autorisé)."
    erreur = await parent.erreur("ticket/modifier", **tableau.cible("e1"), envie=envie)
    assert erreur["message"] == "Message mal formé : envie (champ non autorisé)."
    with pytest.raises(ErreurValidation, match="envie"):
        await tableau.manager.async_creer_ticket("Film", "maison", envie=envie)


@pytest.mark.parametrize(
    ("service", "donnees"),
    [
        ("create_ticket", {"titre": "Film", "projet": "maison"}),
        ("move_ticket", {"statut": "fait"}),
        ("assign_ticket", {"assignes": []}),
    ],
)
async def test_envie_refusee_dans_les_actions(
    tableau: Kanban, service: str, donnees: dict[str, Any]
) -> None:
    """CA10 : les actions refusent la clé envie (schéma fermé)."""
    if service != "create_ticket":
        donnees = {**donnees, "ticket_id": tableau.tickets["e1"]}
    with pytest.raises((vol.Invalid, HomeAssistantError)):
        await appeler_action(
            tableau.hass, service, **donnees, envie={"membre": "enfant_1", "prix": 1}
        )


# ---------------------------------------------------------------------------
# Instantané et événements
# ---------------------------------------------------------------------------


async def test_instantane_et_evenement(tableau: Kanban) -> None:
    """CA16 : clé etoiles de l'instantané ; changement etoiles avec ses
    mouvements, après le ticket, dans le même événement."""
    parent = await tableau.client("parent_admin")
    abonnement, instantane = await parent.abonner()
    assert set(instantane["etoiles"]) == {"enfant_1", "enfant_2"}
    assert instantane["etoiles"]["enfant_2"]["disponible"] == 6
    await parent.ok("ticket/deplacer", **tableau.cible("e1"), statut="fait")
    (evenement,) = await parent.evenements_en_attente(abonnement)
    ticket, etoiles = evenement["changements"]
    assert ticket["collection"] == "ticket"
    assert etoiles["collection"] == "etoiles"
    assert (etoiles["action"], etoiles["id"]) == ("modifie", "enfant_1")
    assert etoiles["objet"]["disponible"] == 1
    assert etoiles["objet"]["semaine"] == 1
    assert [(m["type"], m["ticket_id"]) for m in etoiles["mouvements"]] == [
        ("gain", tableau.tickets["e1"])
    ]
    assert "mouvements" not in ticket


# ---------------------------------------------------------------------------
# Relecture P3-b (tour 1) : M4 (M3 : test_storage_p3b.py)
# ---------------------------------------------------------------------------


async def test_corriger_un_enfant_passe_parent(tableau: Kanban) -> None:
    """M4 : un enfant passé parent garde son compte publié : il se corrige ; un
    parent sans compte, non."""
    manager = tableau.manager
    await manager.async_modifier_membre("enfant_2", role="parent")
    assert "enfant_2" in manager.ids_a_etoiles()
    parent = await tableau.client("parent_admin")
    resultat = await parent.ok("etoiles/corriger", membre_id="enfant_2", montant=-2)
    compte = resultat["etoiles"]
    assert (compte["membre_id"], compte["disponible"]) == ("enfant_2", 4)
    erreur = await parent.erreur("etoiles/corriger", membre_id="parent_b", montant=1)
    assert (erreur["code"], erreur["champs"]) == ("invalid_format", ["membre_id"])
