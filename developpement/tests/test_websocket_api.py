"""Forme des messages, codes d'erreur et lecture (section 6.4 de l'analyse P1-b).

CA1 (``moi``), CA12 (commandes et schémas), CA13 (codes d'erreur) et CA14
(lecture du tableau).
"""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant
import pytest
import voluptuous as vol

from custom_components.kanban_familial import exceptions as exc, websocket

from .common import en_attente_de
from .conftest import Kanban

type Champs = Callable[[Kanban], dict[str, Any]]


# Commande -> (message minimal valide, champs obligatoires). Tous passent avec
# le compte de Parent A (parent, administrateur HA).
def _envie_cible(k: Kanban) -> dict[str, Any]:
    """P3-h : la première envie proposée et sa version."""
    envie = k.manager.envies_proposees()[0]
    return {"envie_proposee_id": envie.id, "version": envie.version}


COMMANDES: dict[str, tuple[Champs, tuple[str, ...]]] = {
    "tableau": (lambda k: {}, ()),
    "subscribe": (lambda k: {}, ()),
    "ticket/creer": (
        lambda k: {"titre": "Ranger", "projet": "maison"},
        ("titre", "projet"),
    ),
    "ticket/deplacer": (
        lambda k: {**k.cible("e1"), "statut": "en_cours"},
        ("ticket_id", "version", "statut"),
    ),
    "ticket/modifier": (
        lambda k: {**k.cible("e1"), "titre": "Autre"},
        ("ticket_id", "version"),
    ),
    "ticket/assigner": (
        lambda k: {**k.cible("e1"), "assignes": []},
        ("ticket_id", "version", "assignes"),
    ),
    "ticket/prendre": (lambda k: k.cible("groupe_parents"), ("ticket_id", "version")),
    "ticket/rendre": (lambda k: k.cible("pris_parent_a"), ("ticket_id", "version")),
    "ticket/valider": (lambda k: k.cible("idee"), ("ticket_id", "version")),
    "ticket/ecarter": (lambda k: k.cible("idee_e1"), ("ticket_id", "version")),
    "ticket/archiver": (lambda k: k.cible("e2"), ("ticket_id", "version")),
    "ticket/supprimer": (lambda k: k.cible("attente"), ("ticket_id", "version")),
    # P3-g : le coup de main d'Enfant 1, fini sur la tablette, attend.
    "ticket/verifier": (
        lambda k: {**k.cible("a_verifier"), "decision": "valider"},
        ("ticket_id", "version", "decision"),
    ),
    "membre/creer": (
        lambda k: {"prenom": "Enfant 3", "role": "enfant", "couleur": "#123456"},
        ("prenom", "role", "couleur"),
    ),
    "membre/modifier": (
        lambda k: {"membre_id": "enfant_1", "couleur": "#123456"},
        ("membre_id",),
    ),
    # P1-d : seul un membre sans historique se supprime (Enfant 4).
    "membre/supprimer": (lambda k: {"membre_id": "enfant_4"}, ("membre_id",)),
    "groupe/creer": (lambda k: {"nom": "Vaisselle"}, ("nom",)),
    "groupe/modifier": (
        lambda k: {"groupe_id": "enfants", "nom": "Les enfants"},
        ("groupe_id",),
    ),
    "groupe/supprimer": (lambda k: {"groupe_id": "libre"}, ("groupe_id",)),
    # P2-a : archivage (Enfant 4 n'a aucun ticket ouvert, « libre » non plus).
    "membre/archiver": (lambda k: {"membre_id": "enfant_4"}, ("membre_id",)),
    "groupe/archiver": (lambda k: {"groupe_id": "libre"}, ("groupe_id",)),
    "projet/creer": (
        lambda k: {"nom": "Jardin", "icone": "mdi:flower", "couleur": "#22aa44"},
        ("nom", "icone", "couleur"),
    ),
    "projet/modifier": (
        lambda k: {"projet_id": "maison", "nom": "Logis"},
        ("projet_id",),
    ),
    "projet/supprimer": (lambda k: {"projet_id": "ecole"}, ("projet_id",)),
    "reglages/modifier": (lambda k: {"archiver_fait": False}, ()),
    # P1-d : comptes HA et écrans partagés.
    "utilisateurs": (lambda k: {}, ()),
    "ecrans/modifier": (
        lambda k: {"ecrans_partages": [k.utilisateurs["tablette"].id]},
        ("ecrans_partages",),
    ),
    # P2-b : notifications aux parents.
    "notifications/destinataires": (lambda k: {}, ()),
    "notifications/tester": (lambda k: {"membre_id": "parent_a"}, ("membre_id",)),
    # P3-a : tâches récurrentes.
    "recurrence/creer": (
        lambda k: {
            "regle": "FREQ=DAILY",
            "base": "dates_fixes",
            "qui": {"mode": "tour_de_role", "membres": ["enfant_1"]},
            "modele": {"titre": "Arroser", "projet": "maison"},
        },
        ("regle", "base", "qui", "modele"),
    ),
    "recurrence/modifier": (
        lambda k: {**k.regle_cible("poubelles"), "regle": "FREQ=DAILY;INTERVAL=2"},
        ("recurrence_id", "version"),
    ),
    "recurrence/activer": (
        lambda k: {**k.regle_cible("poubelles"), "active": False},
        ("recurrence_id", "version", "active"),
    ),
    "recurrence/supprimer": (
        lambda k: k.regle_cible("poubelles"),
        ("recurrence_id", "version"),
    ),
    "recurrence/apercu": (
        lambda k: {"recurrence_id": k.regles["poubelles"]},
        (),
    ),
    # P3-b : étoiles et envies (envie/proposer par Enfant 2, compte lié).
    "envie/proposer": (
        lambda k: {"titre": "Choisir le film", "picto": "🎬", "projet": "quotidien"},
        ("titre", "picto", "projet"),
    ),
    "etoiles/corriger": (
        lambda k: {"membre_id": "enfant_1", "montant": 2},
        ("membre_id", "montant"),
    ),
    "etoiles/journal": (lambda k: {}, ()),
    # P3-e : modèles de tâches.
    "modele/creer": (
        lambda k: {
            "contenu": {"titre": "Ranger son linge", "projet": "maison"},
            "pour": "chacun",
            "membres": ["enfant_1"],
        },
        ("contenu", "pour"),
    ),
    "modele/modifier": (
        lambda k: {**k.modele_cible("linge"), "nom": "Linge"},
        ("modele_id", "version"),
    ),
    "modele/archiver": (lambda k: k.modele_cible("linge"), ("modele_id", "version")),
    "modele/supprimer": (lambda k: k.modele_cible("linge"), ("modele_id", "version")),
    "modele/ordonner": (
        lambda k: {"modele_ids": [k.modeles["linge"]]},
        ("modele_ids",),
    ),
    "modele/appliquer": (lambda k: {"modele_id": k.modeles["linge"]}, ("modele_id",)),
    "modele/annuler": (
        lambda k: {"tickets": [k.cible("linge")]},
        ("tickets",),
    ),
    # P3-h : envies proposées par les parents (préremplies à l'installation).
    "envie_proposee/creer": (
        lambda k: {"titre": "Pizza", "picto": "🍕", "prix": 3},
        ("titre", "picto", "prix"),
    ),
    "envie_proposee/modifier": (
        lambda k: {**_envie_cible(k), "prix": 6},
        ("envie_proposee_id", "version"),
    ),
    "envie_proposee/archiver": (
        lambda k: _envie_cible(k),
        ("envie_proposee_id", "version"),
    ),
    "envie_proposee/ordonner": (
        lambda k: {"ids": [e.id for e in k.manager.envies_proposees()]},
        ("ids",),
    ),
    # P3-n : réglage « Assistants IA » (parents).
    "assistants/etat": (lambda k: {}, ()),
    "assistants/modifier": (
        lambda k: {
            "version": k.manager.reglages_assistants().version,
            "etoiles": True,
        },
        ("version",),
    ),
}

# P3-b : commandes qu'un parent n'a pas le droit d'envoyer (message valide
# minimal envoyé par un autre compte).
CLIENT_MINIMAL = {"envie/proposer": "enfant_lie"}

AU_MOINS_UN = {
    "ticket/modifier": lambda k: k.cible("e1"),
    "membre/modifier": lambda k: {"membre_id": "enfant_1"},
    "groupe/modifier": lambda k: {"groupe_id": "enfants"},
    "projet/modifier": lambda k: {"projet_id": "maison"},
    "reglages/modifier": lambda k: {},
    "recurrence/modifier": lambda k: k.regle_cible("poubelles"),
    "modele/modifier": lambda k: k.modele_cible("linge"),
    "envie_proposee/modifier": _envie_cible,
}


@pytest.fixture
async def kanban_libre(kanban: Kanban) -> Kanban:
    """Le tableau de test, avec un groupe libre supprimable.

    S'y ajoute un ticket du groupe des parents pris par Parent A, qu'il peut
    rendre (``ticket/rendre``), et une tâche récurrente (P3-a).
    """
    manager = kanban.manager
    await manager.async_creer_groupe("Libre")
    await manager.async_creer_membre("Enfant 4", "enfant", "#445566")
    pris = await manager.async_creer_ticket("Courrier", "maison", groupe="parents")
    await manager.async_prendre_ticket(pris.id, "parent_a")
    kanban.tickets["pris_parent_a"] = pris.id
    regle = await manager.async_creer_recurrence(
        "FREQ=WEEKLY;BYDAY=MO,TH",
        None,
        {"mode": "tour_de_role", "membres": ["enfant_1", "enfant_2"]},
        {"titre": "Sortir les poubelles", "projet": "quotidien", "heure": "20:00"},
        cree_par="parent_a",
    )
    kanban.regles["poubelles"] = regle.id
    # P3-b : assez d'étoiles à Enfant 2 pour une envie.
    await manager.async_corriger_etoiles("enfant_2", 5, par="parent_a")
    # P3-e : un modèle et le ticket né de lui.
    modele = await manager.async_creer_modele(
        {"titre": "Ranger son linge", "projet": "maison"},
        "chacun",
        membres=["enfant_1"],
    )
    resultat = await manager.async_appliquer_modele(modele.id)
    kanban.modeles["linge"] = modele.id
    kanban.tickets["linge"] = resultat.tickets[0].id
    # P3-g : un coup de main d'Enfant 1 (soumis) qui attend la vérification.
    attente = await en_attente_de(manager, "enfant_1", "Plier le linge")
    kanban.tickets["a_verifier"] = attente.id
    return kanban


def test_50_commandes_enregistrees(hass: HomeAssistant) -> None:
    """CA12 : 50 commandes sous le préfixe kanban_familial/ (P1-d : utilisateurs
    et ecrans/modifier ; P2-a, CA24 : membre/archiver et groupe/archiver ;
    P2-b, CA23 : notifications/destinataires et notifications/tester ; P3-a,
    CA17 : les cinq commandes recurrence/* ; P3-b, CA16 : envie/proposer,
    etoiles/corriger et etoiles/journal ; P3-e, CA18 : les sept commandes
    modele/* ; P3-g, CA14 : ticket/verifier ; P3-h, CA7 : les quatre commandes
    envie_proposee/* ; P3-n, CA40 : assistants/etat et assistants/modifier)."""
    noms = {g._ws_command for g in websocket._COMMANDES}
    assert noms == {f"kanban_familial/{c}" for c in COMMANDES}
    assert len(noms) == 50


async def test_commandes_dans_hass(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA12 : les commandes sont connues de websocket_api après le chargement."""
    gestionnaires = hass.data[websocket_api.DOMAIN]
    for commande in COMMANDES:
        assert f"kanban_familial/{commande}" in gestionnaires


@pytest.mark.parametrize("commande", sorted(COMMANDES))
async def test_message_minimal_valide(kanban_libre: Kanban, commande: str) -> None:
    """CA12 : un message valide minimal passe."""
    client = await kanban_libre.client(CLIENT_MINIMAL.get(commande, "parent_admin"))
    reponse = await client.envoyer(commande, **COMMANDES[commande][0](kanban_libre))
    assert reponse["success"], reponse


@pytest.mark.parametrize("commande", sorted(COMMANDES))
async def test_cle_en_trop(kanban_libre: Kanban, commande: str) -> None:
    """CA12 : une clé en trop donne invalid_format, en français."""
    client = await kanban_libre.client("parent_admin")
    champs = COMMANDES[commande][0](kanban_libre)
    erreur = await client.erreur(commande, **champs, inattendu=1)
    assert erreur["code"] == "invalid_format"
    assert erreur["message"] == "Message mal formé : inattendu (champ non autorisé)."


@pytest.mark.parametrize(
    ("commande", "champ"),
    [
        (c, champ)
        for c, (_, obligatoires) in sorted(COMMANDES.items())
        for champ in obligatoires
    ],
)
async def test_champ_obligatoire_manquant(
    kanban_libre: Kanban, commande: str, champ: str
) -> None:
    """CA12 : un champ obligatoire absent est nommé, en français."""
    client = await kanban_libre.client("parent_admin")
    champs = COMMANDES[commande][0](kanban_libre)
    del champs[champ]
    erreur = await client.erreur(commande, **champs)
    assert erreur["code"] == "invalid_format"
    assert erreur["message"].startswith("Message mal formé : ")
    assert f"{champ} (champ obligatoire manquant)" in erreur["message"]


@pytest.mark.parametrize("commande", sorted(AU_MOINS_UN))
async def test_aucun_champ_a_modifier(kanban_libre: Kanban, commande: str) -> None:
    """CA12 : une modification sans aucun champ est mal formée."""
    client = await kanban_libre.client("parent_admin")
    erreur = await client.erreur(commande, **AU_MOINS_UN[commande](kanban_libre))
    assert erreur == {
        "code": "invalid_format",
        "message": "Message mal formé : aucun champ à modifier.",
    }


@pytest.mark.parametrize(
    ("commande", "champs", "attendu"),
    [
        (
            "ticket/deplacer",
            {"version": True, "statut": "fait"},
            "version (type incorrect)",
        ),
        (
            "ticket/deplacer",
            {"version": 0, "statut": "fait"},
            "version (valeur hors limites)",
        ),
        (
            "ticket/deplacer",
            {"version": "1", "statut": "fait"},
            "version (type incorrect)",
        ),
        (
            "ticket/deplacer",
            {"version": 1, "statut": "x"},
            "statut (valeur hors liste)",
        ),
        (
            "ticket/deplacer",
            {"version": 1, "statut": "fait", "ordre": True},
            "ordre (type incorrect)",
        ),
        ("ticket/modifier", {"version": 1, "titre": 3}, "titre (type incorrect)"),
        (
            "ticket/modifier",
            {"version": 1, "titre": "x" * 201},
            "titre (longueur hors limites)",
        ),
        (
            "ticket/modifier",
            {"version": 1, "etiquettes": "a"},
            "etiquettes (type incorrect)",
        ),
        (
            "ticket/assigner",
            {"version": 1, "assignes": [3]},
            "assignes[0] (type incorrect)",
        ),
        (
            "ticket/archiver",
            {"version": 1, "archive": "oui"},
            "archive (type incorrect)",
        ),
        ("ticket/archiver", {"version": 1, "archive": 1}, "archive (type incorrect)"),
    ],
)
async def test_types_stricts(
    kanban: Kanban, commande: str, champs: dict[str, Any], attendu: str
) -> None:
    """CA12 : aucune coercition ; la nature de l'erreur vient du code Probatio."""
    client = await kanban.client("parent_admin")
    erreur = await client.erreur(commande, ticket_id=kanban.tickets["e1"], **champs)
    assert erreur["code"] == "invalid_format"
    assert attendu in erreur["message"]
    assert kanban.version("e1") == 1


async def test_plusieurs_erreurs(kanban: Kanban) -> None:
    """CA12 : toutes les erreurs sont citées, avec des chemins imbriqués."""
    client = await kanban.client("parent_admin")
    erreur = await client.erreur(
        "ticket/deplacer", ticket_id="", statut="en_attente", attente={"raison": "x"}
    )
    message = erreur["message"]
    assert message.startswith("Message mal formé : ")
    for morceau in (
        "ticket_id (longueur hors limites)",
        "version (champ obligatoire manquant)",
        "attente",
    ):
        assert morceau in message
    # Le texte anglais de la bibliothèque n'est jamais repris.
    for anglais in ("required", "expected", "not a valid", "extra keys"):
        assert anglais not in message


def test_message_invalide_valeur_invalide() -> None:
    """CA12 : un code inconnu ou absent donne « valeur invalide »."""
    assert (
        websocket.message_invalide(vol.Invalid("x", path=["a", 2, "b"]))
        == "Message mal formé : a[2].b (valeur invalide)."
    )
    assert websocket.message_invalide(vol.Invalid("x")) == (
        "Message mal formé : message (valeur invalide)."
    )


async def test_not_found(kanban: Kanban) -> None:
    """CA13 : ticket, membre, groupe et projet inconnus."""
    client = await kanban.client("parent_admin")
    cas: list[tuple[str, dict[str, Any], str]] = [
        (
            "ticket/deplacer",
            {"ticket_id": "inconnu", "version": 1, "statut": "fait"},
            "ticket",
        ),
        ("membre/modifier", {"membre_id": "inconnu", "couleur": "#000000"}, "membre"),
        ("groupe/modifier", {"groupe_id": "inconnu", "nom": "x"}, "groupe"),
        ("projet/modifier", {"projet_id": "inconnu", "nom": "x"}, "projet"),
        ("projet/supprimer", {"projet_id": "inconnu"}, "projet"),
    ]
    for commande, champs, collection in cas:
        erreur = await client.erreur(commande, **champs)
        assert erreur == {
            "code": "not_found",
            "message": f"{collection} introuvable : inconnu",
        }


async def test_conflict_et_version_conflict(kanban: Kanban) -> None:
    """CA13 : projet référencé, groupe par défaut, version périmée."""
    client = await kanban.client("parent_admin")
    erreur = await client.erreur("projet/supprimer", projet_id="maison")
    assert erreur["code"] == "conflict"
    assert "Archivez-le plutôt" in erreur["message"]
    erreur = await client.erreur("groupe/supprimer", groupe_id="enfants")
    assert erreur["code"] == "conflict"
    erreur = await client.erreur(
        "groupe/modifier", groupe_id="enfants", membres=["enfant_1"]
    )
    assert erreur["code"] == "conflict"
    erreur = await client.erreur(
        "ticket/deplacer", ticket_id=kanban.tickets["e1"], version=2, statut="fait"
    )
    assert erreur == {
        "code": "version_conflict",
        "message": "Ce ticket a été modifié entre-temps (version 1, vous aviez la 2). "
        "Rechargez-le puis recommencez.",
    }


async def test_invalid_format_du_modele(kanban: Kanban) -> None:
    """CA13 : les refus du modèle sortent en invalid_format, message de P1-a."""
    client = await kanban.client("parent_admin")
    for champs, debut in (
        ({"titre": "  ", "projet": "maison"}, "titre"),
        ({"titre": "x", "projet": "inconnu"}, "projet"),
        (
            {"titre": "x", "projet": "maison", "echeance": {"date": "demain"}},
            "echeance.date",
        ),
        ({"titre": "x", "projet": "maison", "assignes": ["inconnu"]}, "assignes"),
    ):
        erreur = await client.erreur("ticket/creer", **champs)
        assert erreur["code"] == "invalid_format"
        assert erreur["message"].startswith(debut)
    erreur = await client.erreur(
        "membre/creer", prenom="X", role="enfant", couleur="rouge"
    )
    assert erreur["code"] == "invalid_format"
    erreur = await client.erreur("reglages/modifier", limite_en_cours=0)
    assert (
        erreur["message"]
        == "Message mal formé : limite_en_cours (valeur hors limites)."
    )


async def test_not_loaded(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA13 : entrée déchargée, lecture et écriture répondent not_loaded."""
    client = await kanban.client("parent_admin")
    assert await hass.config_entries.async_unload(kanban.entree.entry_id)
    await hass.async_block_till_done()
    attendu = {"code": "not_loaded", "message": "Le Kanban familial n'est pas chargé."}
    assert await client.erreur("tableau") == attendu
    assert await client.erreur("subscribe") == attendu
    assert await client.erreur("ticket/creer", titre="x", projet="maison") == attendu
    # Une erreur de forme passe avant : invalid_format.
    assert (await client.erreur("tableau", x=1))["code"] == "invalid_format"


# ---------------------------------------------------------------------------
# CA14 : lecture ; CA1 : moi
# ---------------------------------------------------------------------------


async def test_tableau(kanban: Kanban) -> None:
    """CA14 : contenu complet, tickets archivés absents, groupes calculés."""
    parent = await kanban.client("parent_admin")
    await parent.ok("ticket/archiver", **kanban.cible("e2"))
    await parent.ok("projet/modifier", projet_id="vacances", archive=True)
    tableau = await parent.ok("tableau")
    assert set(tableau) == {
        "protocole",
        "moi",
        "reglages",
        "membres",
        "groupes",
        "projets",
        "tickets",
        "recurrences",
        # P3-b : comptes d'étoiles (filtrés par profil).
        "etoiles",
        # P3-e : modèles de tâches (parents seulement).
        "modeles",
        # P3-h : envies proposées (filtrées par profil).
        "envies_proposees",
        # P3-n : réglage « Assistants IA » (parents seulement, null sinon).
        "assistants",
    }
    assert tableau["protocole"] == 1
    assert tableau["reglages"]["enfants_creent_directement"] is False
    assert [m["id"] for m in tableau["membres"]] == [
        "parent_a",
        "parent_b",
        "enfant_1",
        "enfant_2",
    ]
    groupes = {g["id"]: g["membres"] for g in tableau["groupes"]}
    assert groupes == {
        "parents": ["parent_a", "parent_b"],
        "enfants": ["enfant_1", "enfant_2"],
        "tout_le_monde": ["parent_a", "parent_b", "enfant_1", "enfant_2"],
    }
    assert {p["id"]: p["archive"] for p in tableau["projets"]} == {
        "quotidien": False,
        "maison": False,
        "vacances": True,
        "ecole": False,
    }
    ids = [t["id"] for t in tableau["tickets"]]
    assert kanban.tickets["e2"] not in ids
    assert len(ids) == len(kanban.tickets) - 1
    for ticket in tableau["tickets"]:
        assert ticket["version"] == 1
        assert ticket["archive_le"] is None
    assert tableau["tickets"] == [t.as_dict() for t in kanban.manager.tickets_actifs()]

    await parent.ok("ticket/archiver", **kanban.cible("e2"), archive=False)
    assert kanban.tickets["e2"] in [
        t["id"] for t in (await parent.ok("tableau"))["tickets"]
    ]


@pytest.mark.parametrize(
    ("nom", "attendu"),
    [
        ("parent_admin", ("parent", "parent_a", False, True)),
        ("parent", ("parent", "parent_b", False, True)),  # Q1
        ("tablette", ("ecran", None, True, False)),
        ("admin", ("parent", None, False, True)),
        ("invite", ("lecteur", None, False, False)),
        ("enfant_lie", ("enfant", "enfant_2", False, False)),
        ("supervisor", ("lecteur", None, False, False)),
    ],
)
async def test_moi(kanban: Kanban, nom: str, attendu: tuple[Any, ...]) -> None:
    """CA1 : profil, membre, écran partagé et administration des 7 comptes."""
    client = await kanban.client(nom)
    moi = (await client.ok("tableau"))["moi"]
    assert (
        moi["profil"],
        moi["membre_id"],
        moi["ecran_partage"],
        moi["administration"],
    ) == (attendu)


def test_traduction_des_erreurs() -> None:
    """CA13 : chaque erreur de l'intégration a son code, jamais home_assistant_error."""
    cas = [
        (exc.NonAutorise("x"), "unauthorized"),
        (exc.ErreurValidation("x"), "invalid_format"),
        (exc.ElementIntrouvable("ticket", "t"), "not_found"),
        (exc.ConflitVersion(2, 1), "version_conflict"),
        (exc.ConflitEtat("x"), "conflict"),
        (exc.ConflitReference("x"), "conflict"),
        (exc.LimiteEnCours("x"), "limite_en_cours"),
        # Erreur non prévue dans une commande : jamais home_assistant_error.
        (exc.VersionStockageIncompatible("x"), "conflict"),
    ]
    for erreur, code in cas:
        assert websocket._traduire(erreur) == (code, str(erreur))
    assert websocket._traduire(ValueError("x")) is None
