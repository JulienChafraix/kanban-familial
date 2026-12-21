"""Matrice exhaustive des commandes WebSocket (lot P4, CA3 ; analyse 3.1.3).

Chaque commande ``kanban_familial/*`` réellement enregistrée par HA doit être
classée dans une des tables ci-dessous. Une commande nouvelle et non classée
fait échouer ``test_toutes_les_commandes_sont_classees`` : un lot futur ne
peut donc pas ajouter une commande sans dire qui a le droit de l'appeler.

Pour chaque commande d'écriture, avec un message minimal valide :
- un lecteur (compte non lié, non admin), le Supervisor et un compte lié à un
  membre archivé (même parent) sont refusés (``unauthorized``), sans aucune
  écriture (données sérialisées, options et publications inchangées) ;
- le même message, envoyé par un compte autorisé, passe le schéma et les
  droits (preuve que le refus vient bien des droits, pas du schéma).

Pour les commandes réservées aux parents (écritures et lectures réservées),
l'enfant au compte lié et l'écran partagé (avec ou sans enfant choisi) sont
refusés eux aussi. ``test_websocket_droits.py`` garde les cas choisis et les
messages ; ce fichier garantit qu'aucune commande n'est oubliée.
"""

from __future__ import annotations

from collections.abc import Callable
import copy
from typing import Any

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial.changements import Publication
from custom_components.kanban_familial.const import OPTION_ECRANS_PARTAGES
from custom_components.kanban_familial.websocket import PREFIXE

from .conftest import Kanban

type Message = Callable[[Kanban], dict[str, Any]]

E1 = {"au_nom_de": "enfant_1"}


def _envie_cible(k: Kanban) -> dict[str, Any]:
    """P3-h : la première envie proposée (préremplie à l'installation)."""
    envie = k.manager.envies_proposees()[0]
    return {"envie_proposee_id": envie.id, "version": envie.version}


# ---------------------------------------------------------------------------
# Classement des commandes
# ---------------------------------------------------------------------------

# Écritures permises à un enfant (compte lié, ou tablette au nom d'un enfant),
# sous conditions (son ticket, son groupe, idée...). Message minimal valide.
ECRITURES_ENFANTS: dict[str, Message] = {
    "ticket/creer": lambda k: {"titre": "Matrice", "projet": "maison"},
    "ticket/deplacer": lambda k: {**k.cible("e1"), "statut": "en_cours"},
    "ticket/prendre": lambda k: {**k.cible("groupe_parents")},
    "ticket/rendre": lambda k: {**k.cible("groupe_enfants")},
    "envie/proposer": lambda k: {
        "titre": "Choisir le film",
        "picto": "mdi:movie",
        "projet": "quotidien",
    },
}

# Écritures réservées aux parents (parent lié, admin HA ou non, ou admin HA
# non lié).
ECRITURES_PARENTS: dict[str, Message] = {
    "ticket/modifier": lambda k: {**k.cible("e1"), "titre": "Ranger le bureau"},
    "ticket/assigner": lambda k: {**k.cible("e1"), "assignes": ["enfant_2"]},
    "ticket/valider": lambda k: {**k.cible("idee")},
    "ticket/ecarter": lambda k: {**k.cible("idee")},
    "ticket/archiver": lambda k: {**k.cible("fait_groupe")},
    "ticket/supprimer": lambda k: {**k.cible("e1")},
    # P3-g : valider ou refuser un coup de main (parents seulement).
    "ticket/verifier": lambda k: {**k.cible("e1"), "decision": "pas_encore"},
    "recurrence/creer": lambda k: {
        "regle": "FREQ=DAILY",
        "base": "dates_fixes",
        "qui": {"mode": "tour_de_role", "membres": ["enfant_1"]},
        "modele": {"titre": "Arroser", "projet": "maison"},
    },
    "recurrence/modifier": lambda k: {
        **k.regle_cible("poubelles"),
        "regle": "FREQ=DAILY",
    },
    "recurrence/activer": lambda k: {**k.regle_cible("poubelles"), "active": False},
    "recurrence/supprimer": lambda k: {**k.regle_cible("poubelles")},
    "membre/creer": lambda k: {
        "prenom": "Enfant 3",
        "role": "enfant",
        "couleur": "#123456",
    },
    "membre/modifier": lambda k: {"membre_id": "enfant_1", "couleur": "#000000"},
    "membre/supprimer": lambda k: {"membre_id": "enfant_1"},
    "membre/archiver": lambda k: {"membre_id": "enfant_2"},
    "groupe/creer": lambda k: {"nom": "Cousins"},
    "groupe/modifier": lambda k: {"groupe_id": "enfants", "nom": "Les petits"},
    "groupe/supprimer": lambda k: {"groupe_id": "enfants"},
    "groupe/archiver": lambda k: {"groupe_id": "enfants"},
    "projet/creer": lambda k: {
        "nom": "Jardin",
        "icone": "mdi:flower",
        "couleur": "#16a34a",
    },
    "projet/modifier": lambda k: {"projet_id": "maison", "nom": "La maison"},
    "projet/supprimer": lambda k: {"projet_id": "ecole"},
    "reglages/modifier": lambda k: {"limite_en_cours": 4},
    "etoiles/corriger": lambda k: {"membre_id": "enfant_1", "montant": 1},
    "ecrans/modifier": lambda k: {
        OPTION_ECRANS_PARTAGES: [k.utilisateurs["tablette"].id]
    },
    # P3-e : modèles de tâches, parents seulement.
    "modele/creer": lambda k: {
        "contenu": {
            "titre": "Mettre la table",
            "projet": "quotidien",
            "groupe": "enfants",
        },
        "pour": "groupe",
    },
    "modele/modifier": lambda k: {**k.modele_cible("linge"), "nom": "Linge"},
    "modele/archiver": lambda k: {**k.modele_cible("linge")},
    "modele/supprimer": lambda k: {**k.modele_cible("linge")},
    "modele/ordonner": lambda k: {"modele_ids": [k.modeles["linge"]]},
    "modele/appliquer": lambda k: {"modele_id": k.modeles["linge"]},
    "modele/annuler": lambda k: {"tickets": [k.cible("linge")]},
    # P3-h : envies proposées, parents seulement.
    "envie_proposee/creer": lambda k: {"titre": "Pizza", "picto": "🍕", "prix": 3},
    "envie_proposee/modifier": lambda k: {**_envie_cible(k), "prix": 6},
    "envie_proposee/archiver": lambda k: {**_envie_cible(k)},
    "envie_proposee/ordonner": lambda k: {
        "ids": [e.id for e in k.manager.envies_proposees() if not e.archive]
    },
    # P3-n : réglage « Assistants IA », parents seulement.
    "assistants/modifier": lambda k: {
        "version": k.manager.reglages_assistants().version,
        "etoiles": True,
    },
}

# Lectures réservées aux parents : elles n'écrivent rien, mais montrent des
# comptes HA ou des téléphones (ou envoient un message de test).
LECTURES_PARENTS: dict[str, Message] = {
    "utilisateurs": lambda k: {},
    "notifications/destinataires": lambda k: {},
    "notifications/tester": lambda k: {"membre_id": "parent_a"},
    # P3-n : comptes HA candidats et journal des assistants.
    "assistants/etat": lambda k: {},
}

# Lecture des étoiles : parents et enfants (le sien) ; ni lecteur, ni
# Supervisor, ni compte lié à un membre archivé.
LECTURES_ENFANTS: dict[str, Message] = {
    "etoiles/journal": lambda k: {},
}

# Lectures ouvertes à tout compte connecté, lecteur compris.
LECTURES_LIBRES: dict[str, Message] = {
    "tableau": lambda k: {},
    "subscribe": lambda k: {},
    "recurrence/apercu": lambda k: {"recurrence_id": k.regles["poubelles"]},
}

ECRITURES = {**ECRITURES_ENFANTS, **ECRITURES_PARENTS}
RESERVEES_PARENTS = {**ECRITURES_PARENTS, **LECTURES_PARENTS}
CLASSEES = {
    **ECRITURES,
    **LECTURES_PARENTS,
    **LECTURES_ENFANTS,
    **LECTURES_LIBRES,
}

# Compte qui prouve que le message est valide : un parent, sauf pour une
# envie (un parent n'en propose pas).
PREUVE: dict[str, tuple[str, dict[str, Any]]] = {
    "envie/proposer": ("tablette", E1),
    "ticket/rendre": ("tablette", E1),
}
# Issue attendue de la preuve, commande par commande : ``None`` pour un
# succès, sinon le code exact d'un refus qui vient de l'état des données
# (après le schéma et les droits). Une issue qui change (un ``not_found`` à
# cause d'une cible mal écrite, par exemple) fait échouer la preuve.
SUCCES = None
ISSUE_ATTENDUE: dict[str, str | None] = {
    **dict.fromkeys(CLASSEES, SUCCES),
    # L'enfant n'a pas assez d'étoiles pour proposer une envie.
    "envie/proposer": "etoiles_insuffisantes",
    # Le ticket du groupe des enfants n'a été pris par personne.
    "ticket/rendre": "conflict",
    # Enfant 1 a un historique (tickets, règle) : on l'archive, on ne le
    # supprime pas.
    "membre/supprimer": "conflict",
    # Enfant 2 a encore un ticket ouvert et une règle active.
    "membre/archiver": "conflict",
    # « Enfants » est un groupe par défaut : ni supprimé, ni archivé.
    "groupe/supprimer": "conflict",
    "groupe/archiver": "conflict",
    # P3-g : le ticket d'Enfant 1 n'attend aucune vérification.
    "ticket/verifier": "conflict",
}

# Comptes qui ne peuvent rien écrire : (compte, champs ajoutés).
LECTEURS = ("invite", "supervisor", "archive")


def non_classees(enregistrees: set[str]) -> set[str]:
    """Commandes ``kanban_familial/*`` enregistrées sans place dans la matrice."""
    return {
        nom.removeprefix(PREFIXE)
        for nom in enregistrees
        if nom.startswith(PREFIXE) and nom.removeprefix(PREFIXE) not in CLASSEES
    }


def _enregistrees(hass: HomeAssistant) -> set[str]:
    return set(hass.data[websocket_api.DOMAIN])


# ---------------------------------------------------------------------------
# Outils
# ---------------------------------------------------------------------------


@pytest.fixture
async def matrice(kanban_poubelles: Kanban) -> Kanban:
    """Le tableau de test, avec un compte lié à un membre archivé.

    Le compte « parent » (Parent B, parent lié et non admin) devient celui
    d'un membre archivé : il n'a plus que le droit de lire. Le compte
    « archive » le désigne ci-dessous. Parent A reste parent.
    """
    await kanban_poubelles.manager.async_archiver_membre("parent_b")
    kanban_poubelles.utilisateurs["archive"] = kanban_poubelles.utilisateurs["parent"]
    # P3-e : un modèle « Ranger son linge » et le ticket qu'il a créé.
    manager = kanban_poubelles.manager
    modele = await manager.async_creer_modele(
        {"titre": "Ranger son linge", "projet": "maison"},
        "chacun",
        membres=["enfant_1"],
        cree_par="parent_a",
    )
    resultat = await manager.async_appliquer_modele(modele.id)
    kanban_poubelles.modeles["linge"] = modele.id
    kanban_poubelles.tickets["linge"] = resultat.tickets[0].id
    return kanban_poubelles


def _issue(reponse: dict[str, Any]) -> str | None:
    """``None`` pour un succès, sinon le code d'erreur."""
    return None if reponse["success"] else reponse["error"]["code"]


def _etat(k: Kanban) -> Any:
    return (
        copy.deepcopy(k.manager._serialiser()),
        copy.deepcopy(dict(k.entree.options)),
    )


async def _refus_sans_effet(
    k: Kanban, commande: str, message: Message, compte: str, extra: dict[str, Any]
) -> None:
    manager = k.manager
    recues: list[Publication] = []
    desabonner = manager.ecouter(recues.append)
    avant = _etat(k)
    client = await k.client(compte)
    erreur = await client.erreur(commande, **message(k), **extra)
    assert erreur["code"] == "unauthorized", (commande, compte, erreur)
    assert erreur["message"], (commande, compte)
    await k.hass.async_block_till_done()
    assert _etat(k) == avant, (commande, compte)
    assert recues == [], (commande, compte)
    if callable(desabonner):
        desabonner()


# ---------------------------------------------------------------------------
# Classement exhaustif
# ---------------------------------------------------------------------------


async def test_toutes_les_commandes_sont_classees(matrice: Kanban) -> None:
    """CA3 : chaque commande enregistrée par HA est classée, et réciproquement."""
    enregistrees = {
        nom.removeprefix(PREFIXE)
        for nom in _enregistrees(matrice.hass)
        if nom.startswith(PREFIXE)
    }
    assert non_classees(_enregistrees(matrice.hass)) == set()
    # Une entrée de la matrice qui ne correspond plus à rien est aussi une
    # erreur (commande renommée ou retirée).
    assert set(CLASSEES) == enregistrees
    # 50 commandes au protocole 1 (P3-n) : un changement doit être voulu.
    assert len(enregistrees) == 50


async def test_une_commande_non_classee_fait_echouer(matrice: Kanban) -> None:
    """CA3 : une commande factice enregistrée et non classée est détectée."""

    @websocket_api.websocket_command({"type": f"{PREFIXE}factice"})
    @websocket_api.async_response
    async def _factice(hass: HomeAssistant, connection: Any, msg: dict) -> None:
        connection.send_result(msg["id"])  # pragma: no cover - jamais appelée

    websocket_api.async_register_command(matrice.hass, _factice)
    assert non_classees(_enregistrees(matrice.hass)) == {"factice"}


def test_issue_attendue_pour_chaque_commande() -> None:
    """Chaque commande classée a son issue attendue, et rien d'autre."""
    assert set(ISSUE_ATTENDUE) == set(CLASSEES)


def test_tables_disjointes() -> None:
    """Une commande n'a qu'une place dans la matrice."""
    tables = (
        ECRITURES_ENFANTS,
        ECRITURES_PARENTS,
        LECTURES_PARENTS,
        LECTURES_ENFANTS,
        LECTURES_LIBRES,
    )
    assert sum(len(t) for t in tables) == len(CLASSEES)


# ---------------------------------------------------------------------------
# Écritures : lecteur, Supervisor, compte lié à un membre archivé
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("commande", sorted(ECRITURES))
async def test_ecriture_refusee_aux_lecteurs(matrice: Kanban, commande: str) -> None:
    """CA3 : refus ``unauthorized`` sans écriture, puis preuve que le message est valide."""
    message = ECRITURES[commande]
    for compte in LECTEURS:
        await _refus_sans_effet(matrice, commande, message, compte, {})
        # Au nom d'un enfant, un lecteur reste un lecteur.
        await _refus_sans_effet(matrice, commande, message, compte, E1)

    compte, extra = PREUVE.get(commande, ("parent_admin", {}))
    client = await matrice.client(compte)
    reponse = await client.envoyer(commande, **message(matrice), **extra)
    assert _issue(reponse) == ISSUE_ATTENDUE[commande], (commande, reponse)


# ---------------------------------------------------------------------------
# Réservé aux parents : enfant lié et écran partagé refusés aussi
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("commande", sorted(RESERVEES_PARENTS))
async def test_reserve_aux_parents(matrice: Kanban, commande: str) -> None:
    """CA3 : enfant lié, tablette (avec ou sans enfant choisi), lecteurs refusés."""
    message = RESERVEES_PARENTS[commande]
    ecriture = commande in ECRITURES_PARENTS
    comptes: list[tuple[str, dict[str, Any]]] = [
        ("enfant_lie", {}),
        ("tablette", {}),
    ]
    if ecriture:
        comptes.append(("tablette", E1))
    else:
        comptes.extend((compte, {}) for compte in LECTEURS)
    for compte, extra in comptes:
        await _refus_sans_effet(matrice, commande, message, compte, extra)

    # Preuve par un administrateur HA non lié, traité comme un parent.
    client = await matrice.client("admin")
    reponse = await client.envoyer(commande, **message(matrice))
    assert _issue(reponse) == ISSUE_ATTENDUE[commande], (commande, reponse)


# ---------------------------------------------------------------------------
# Lectures
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("commande", sorted(LECTURES_ENFANTS))
async def test_lecture_des_etoiles(matrice: Kanban, commande: str) -> None:
    """Le journal des étoiles : refusé aux lecteurs, permis à l'enfant et au parent."""
    message = LECTURES_ENFANTS[commande]
    for compte in LECTEURS:
        await _refus_sans_effet(matrice, commande, message, compte, {})
    await _refus_sans_effet(matrice, commande, message, "tablette", {})
    for compte, extra in (("enfant_lie", {}), ("tablette", E1), ("parent_admin", {})):
        client = await matrice.client(compte)
        await client.ok(commande, **message(matrice), **extra)


@pytest.mark.parametrize("commande", sorted(LECTURES_LIBRES))
@pytest.mark.parametrize("compte", ["invite", "supervisor", "archive", "tablette"])
async def test_lecture_libre(matrice: Kanban, commande: str, compte: str) -> None:
    """Tout compte connecté lit le tableau, s'y abonne et voit un aperçu."""
    avant = _etat(matrice)
    client = await matrice.client(compte)
    await client.ok(commande, **LECTURES_LIBRES[commande](matrice))
    assert _etat(matrice) == avant
