"""API WebSocket des envies proposées par les parents (lot P3-h) : CA4 à CA9.

Les quatre commandes de gestion, l'instantané et les événements par profil.
La demande d'une envie proposée (``envie/proposer``) est dans
``test_envies_demande_p3h.py``.
"""

from __future__ import annotations

from typing import Any

import pytest

from custom_components.kanban_familial import websocket
from custom_components.kanban_familial.exceptions import NonAutorise

from .common import ClientWS
from .conftest import Kanban

# Messages français du serveur (les refus).
pytestmark = pytest.mark.usefixtures("langue_fr")

PIZZA: dict[str, Any] = {"titre": "Pizza maison le samedi", "picto": "🍕", "prix": 8}


def _resume(evenement: dict[str, Any]) -> list[tuple[str, str]]:
    return [(c["collection"], c["action"]) for c in evenement["changements"]]


async def _creer(kanban: Kanban, **champs: Any) -> dict[str, Any]:
    parent = await kanban.client("parent_admin")
    return (await parent.ok("envie_proposee/creer", **{**PIZZA, **champs}))[
        "envie_proposee"
    ]


def _cible(envie: dict[str, Any]) -> dict[str, Any]:
    return {"envie_proposee_id": envie["id"], "version": envie["version"]}


# ---------------------------------------------------------------------------
# Les quatre commandes
# ---------------------------------------------------------------------------


async def test_creer(kanban: Kanban) -> None:
    """CA4 : la réponse porte l'envie ; ``cree_par`` = le parent ; défauts."""
    envie = await _creer(kanban)
    assert (envie["titre"], envie["picto"], envie["prix"]) == (
        "Pizza maison le samedi",
        "🍕",
        8,
    )
    assert (envie["pour"], envie["enfants"], envie["une_seule_fois"]) == (
        "tous",
        [],
        False,
    )
    assert (envie["cree_par"], envie["version"], envie["ordre"]) == (
        "parent_a",
        1,
        5.0,
    )
    admin = await kanban.client("admin")
    autre = (
        await admin.ok(
            "envie_proposee/creer",
            **PIZZA,
            pour="certains",
            enfants=["enfant_1"],
            une_seule_fois=True,
        )
    )["envie_proposee"]
    # Administrateur HA non lié : parent, sans membre.
    assert (autre["cree_par"], autre["enfants"], autre["une_seule_fois"]) == (
        None,
        ["enfant_1"],
        True,
    )


@pytest.mark.parametrize(
    ("champs", "champ"),
    [
        ({"prix": 0}, "prix"),
        ({"prix": 51}, "prix"),
        ({"prix": True}, "prix"),
        ({"titre": ""}, "titre"),
        ({"titre": "x" * 101}, "titre"),
        ({"titre": "   "}, "titre"),
        ({"picto": "pizza"}, "picto"),
        ({"pour": "quelques"}, "pour"),
        ({"pour": "certains"}, "enfants"),
        ({"pour": "certains", "enfants": ["parent_a"]}, "enfants"),
        ({"pour": "tous", "enfants": ["enfant_1"]}, "enfants"),
        ({"enfants": ["e"] * 21}, "enfants"),
        ({"une_seule_fois": "oui"}, "une_seule_fois"),
        ({"version": 3}, "version"),
    ],
)
async def test_creer_invalide(
    kanban: Kanban, champs: dict[str, Any], champ: str
) -> None:
    """CA5 : invalid_format, avec le champ fautif ; rien n'est écrit."""
    parent = await kanban.client("parent_admin")
    avant = kanban.manager._serialiser()
    erreur = await parent.erreur("envie_proposee/creer", **{**PIZZA, **champs})
    assert erreur["code"] == "invalid_format", erreur
    assert erreur["champs"] == [champ]
    assert kanban.manager._serialiser() == avant


async def test_modifier(kanban: Kanban) -> None:
    """CA5 : − et + par ``modifier`` avec la version ; version périmée ; inconnue."""
    envie = await _creer(kanban)
    parent = await kanban.client("parent")
    plus = (await parent.ok("envie_proposee/modifier", **_cible(envie), prix=9))[
        "envie_proposee"
    ]
    assert (plus["prix"], plus["version"]) == (9, 2)
    erreur = await parent.erreur("envie_proposee/modifier", **_cible(envie), prix=7)
    assert erreur["code"] == "version_conflict"
    assert erreur["message"] == (
        "Cette envie a été modifiée entre-temps (version 2, vous aviez la 1). "
        "Rechargez-la puis recommencez."
    )
    erreur = await parent.erreur(
        "envie_proposee/modifier", envie_proposee_id="inconnue", version=1, prix=7
    )
    assert (erreur["code"], erreur["message"]) == (
        "not_found",
        "Cette envie n'existe pas.",
    )
    erreur = await parent.erreur("envie_proposee/modifier", **_cible(plus))
    assert erreur["code"] == "invalid_format"
    erreur = await parent.erreur("envie_proposee/modifier", **_cible(plus), prix=51)
    assert (erreur["code"], erreur["champs"]) == ("invalid_format", ["prix"])
    certains = (
        await parent.ok(
            "envie_proposee/modifier",
            **_cible(plus),
            pour="certains",
            enfants=["enfant_2"],
            titre="Pizza",
            picto="mdi:pizza",
            une_seule_fois=True,
        )
    )["envie_proposee"]
    assert (certains["pour"], certains["enfants"], certains["titre"]) == (
        "certains",
        ["enfant_2"],
        "Pizza",
    )
    tous = (
        await parent.ok("envie_proposee/modifier", **_cible(certains), pour="tous")
    )["envie_proposee"]
    assert (tous["pour"], tous["enfants"]) == ("tous", [])


async def test_archiver_et_annuler(kanban: Kanban) -> None:
    """CA6 : « Retirer » puis « Annuler » à la même place ; déjà retirée."""
    envie = await _creer(kanban)
    parent = await kanban.client("parent_admin")
    retiree = (await parent.ok("envie_proposee/archiver", **_cible(envie)))[
        "envie_proposee"
    ]
    assert (retiree["archive"], retiree["ordre"]) == (True, envie["ordre"])
    erreur = await parent.erreur("envie_proposee/archiver", **_cible(retiree))
    assert erreur["code"] == "conflict"
    retablie = (
        await parent.ok("envie_proposee/archiver", **_cible(retiree), archive=False)
    )["envie_proposee"]
    assert (retablie["archive"], retablie["ordre"]) == (False, envie["ordre"])
    erreur = await parent.erreur("envie_proposee/archiver", **_cible(envie))
    assert erreur["code"] == "version_conflict"


async def test_ordonner(kanban: Kanban) -> None:
    """CA7 : liste complète des actives ; incomplète : conflict."""
    parent = await kanban.client("parent_admin")
    ids = [e.id for e in kanban.manager.envies_proposees()]
    nouvel_ordre = list(reversed(ids))
    resultat = await parent.ok("envie_proposee/ordonner", ids=nouvel_ordre)
    assert [e["id"] for e in resultat["envies_proposees"]] == nouvel_ordre
    assert [e["ordre"] for e in resultat["envies_proposees"]] == [1.0, 2.0, 3.0, 4.0]
    erreur = await parent.erreur("envie_proposee/ordonner", ids=ids[:2])
    assert (erreur["code"], erreur["message"]) == (
        "conflict",
        "La liste des envies a changé : rechargez.",
    )
    erreur = await parent.erreur("envie_proposee/ordonner", ids=["x"] * 51)
    assert (erreur["code"], erreur["champs"]) == ("invalid_format", ["ids"])


# ---------------------------------------------------------------------------
# Droits (CA8) : les messages ; l'exhaustivité est dans test_matrice_commandes
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("compte", "extra", "message"),
    [
        ("enfant_lie", {}, "Seul un parent peut gérer les envies proposées."),
        ("tablette", {}, "Seul un parent peut gérer les envies proposées."),
        (
            "tablette",
            {"au_nom_de": "enfant_1"},
            "Seul un parent peut gérer les envies proposées.",
        ),
        ("invite", {}, "Lecture seule : votre compte n'est lié à aucun membre."),
        ("supervisor", {}, "Lecture seule : votre compte n'est lié à aucun membre."),
    ],
)
async def test_gestion_refusee(
    kanban: Kanban, compte: str, extra: dict[str, Any], message: str
) -> None:
    """CA8 : les quatre commandes refusées, sans révéler l'envie visée."""
    envie = kanban.manager.envies_proposees()[0]
    cible = {"envie_proposee_id": envie.id, "version": envie.version}
    client = await kanban.client(compte)
    avant = kanban.manager._serialiser()
    for commande, champs in (
        ("envie_proposee/creer", PIZZA),
        ("envie_proposee/modifier", {**cible, "prix": 2}),
        ("envie_proposee/archiver", cible),
        # Une envie inconnue : toujours unauthorized, jamais not_found.
        ("envie_proposee/archiver", {"envie_proposee_id": "x", "version": 1}),
        ("envie_proposee/ordonner", {"ids": [envie.id]}),
    ):
        erreur = await client.erreur(commande, **champs, **extra)
        assert (erreur["code"], erreur["message"]) == ("unauthorized", message), (
            commande
        )
    assert kanban.manager._serialiser() == avant


# ---------------------------------------------------------------------------
# Instantané et événements (CA9)
# ---------------------------------------------------------------------------


@pytest.fixture
async def liste(kanban: Kanban) -> dict[str, str]:
    """Trois envies de plus : pour Enfant 1, pour Enfant 2, et une retirée."""
    pour_1 = await _creer(
        kanban, titre="Pour Enfant 1", pour="certains", enfants=["enfant_1"]
    )
    pour_2 = await _creer(
        kanban, titre="Pour Enfant 2", pour="certains", enfants=["enfant_2"]
    )
    retiree = await _creer(kanban, titre="Retirée")
    parent = await kanban.client("parent_admin")
    await parent.ok("envie_proposee/archiver", **_cible(retiree))
    return {"pour_1": pour_1["id"], "pour_2": pour_2["id"], "retiree": retiree["id"]}


@pytest.mark.parametrize(
    ("compte", "attendus"),
    [
        ("parent_admin", {"initiales", "pour_1", "pour_2", "retiree"}),
        ("parent", {"initiales", "pour_1", "pour_2", "retiree"}),
        ("admin", {"initiales", "pour_1", "pour_2", "retiree"}),
        ("tablette", {"initiales", "pour_1", "pour_2"}),
        ("enfant_lie", {"initiales", "pour_2"}),
        ("invite", set()),
    ],
)
async def test_instantane_par_profil(
    kanban: Kanban, liste: dict[str, str], compte: str, attendus: set[str]
) -> None:
    """CA9 : parent : tout ; tablette : les actives ; enfant lié : les siennes ;
    lecteur : rien. Liste dans l'ordre des parents."""
    initiales = {e.id for e in kanban.manager.envies_proposees()} - set(liste.values())
    client = await kanban.client(compte)
    resultat = await client.ok("tableau")
    recues = [e["id"] for e in resultat["envies_proposees"]]
    attendus_ids = {liste[n] for n in attendus - {"initiales"}}
    if "initiales" in attendus:
        attendus_ids |= initiales
    assert set(recues) == attendus_ids
    ordres = [e["ordre"] for e in resultat["envies_proposees"]]
    assert ordres == sorted(ordres)


async def test_instantane_supervisor(kanban: Kanban, liste: dict[str, str]) -> None:
    """CA9 : le Supervisor (lecteur) ne reçoit aucune envie."""
    client = await kanban.client("supervisor")
    assert (await client.ok("tableau"))["envies_proposees"] == []


async def test_tablette_au_nom_d_un_enfant(
    kanban: Kanban, liste: dict[str, str]
) -> None:
    """CA9 : la tablette reçoit toutes les actives, même au nom d'un enfant
    (le panneau filtre ; 3.3.2 de P3-b)."""
    tablette = await kanban.client("tablette")
    _, instantane = await tablette.abonner()
    ids = {e["id"] for e in instantane["envies_proposees"]}
    assert {liste["pour_1"], liste["pour_2"]} <= ids
    assert liste["retiree"] not in ids


async def _abonnes(kanban: Kanban) -> dict[str, tuple[ClientWS, int]]:
    abonnes: dict[str, tuple[ClientWS, int]] = {}
    for compte in ("parent", "enfant_lie", "tablette", "invite"):
        client = await kanban.client(compte)
        abonnement, _ = await client.abonner()
        abonnes[compte] = (client, abonnement)
    return abonnes


async def _recus(abonnes: dict[str, tuple[ClientWS, int]]) -> dict[str, list[Any]]:
    resultat: dict[str, list[Any]] = {}
    for compte, (client, abonnement) in abonnes.items():
        resultat[compte] = [
            (c["collection"], c["action"], c["objet"] is not None)
            for evenement in await client.evenements_en_attente(abonnement)
            for c in evenement["changements"]
        ]
    return resultat


async def test_evenements_par_profil(kanban: Kanban) -> None:
    """CA4, CA9 : un seul événement par écriture, filtré par abonné ; une
    envie qui cesse de viser un enfant lui arrive comme supprimée."""
    abonnes = await _abonnes(kanban)
    parent = await kanban.client("parent_admin")

    envie = (
        await parent.ok(
            "envie_proposee/creer", **PIZZA, pour="certains", enfants=["enfant_1"]
        )
    )["envie_proposee"]
    cree = ("envie_proposee", "cree", True)
    assert await _recus(abonnes) == {
        "parent": [cree],
        "enfant_lie": [],
        "tablette": [cree],
        "invite": [],
    }

    # La cible passe à Enfant 2 : il la reçoit.
    envie = (
        await parent.ok(
            "envie_proposee/modifier", **_cible(envie), enfants=["enfant_2"]
        )
    )["envie_proposee"]
    modifie = ("envie_proposee", "modifie", True)
    assert await _recus(abonnes) == {
        "parent": [modifie],
        "enfant_lie": [modifie],
        "tablette": [modifie],
        "invite": [],
    }

    # Elle revient à Enfant 1 : Enfant 2 la reçoit comme supprimée.
    envie = (
        await parent.ok(
            "envie_proposee/modifier", **_cible(envie), enfants=["enfant_1"]
        )
    )["envie_proposee"]
    supprime = ("envie_proposee", "supprime", False)
    assert await _recus(abonnes) == {
        "parent": [modifie],
        "enfant_lie": [supprime],
        "tablette": [modifie],
        "invite": [],
    }

    # Retirée : la tablette la reçoit comme supprimée, le parent comme archivée.
    envie = (await parent.ok("envie_proposee/archiver", **_cible(envie)))[
        "envie_proposee"
    ]
    assert await _recus(abonnes) == {
        "parent": [("envie_proposee", "archive", True)],
        "enfant_lie": [],
        "tablette": [supprime],
        "invite": [],
    }

    # Rétablie : la tablette la reçoit à nouveau.
    await parent.ok("envie_proposee/archiver", **_cible(envie), archive=False)
    desarchive = ("envie_proposee", "desarchive", True)
    assert await _recus(abonnes) == {
        "parent": [desarchive],
        "enfant_lie": [],
        "tablette": [desarchive],
        "invite": [],
    }


async def test_retablir_decale_par_profil(kanban: Kanban) -> None:
    """CA6, CA9 (relecture P3-h, second tour) : « Annuler » sur un rang pris
    renumérote les envies suivantes dans une seule publication, filtrée par
    abonné ; une envie décalée qui ne vise qu'Enfant 1 n'arrive pas à
    l'enfant lié (Enfant 2), mais arrive au parent et à la tablette."""
    parent = await kanban.client("parent_admin")
    initiales = [e.id for e in kanban.manager.envies_proposees()]
    pour_1 = await _creer(
        kanban, titre="Pour Enfant 1", pour="certains", enfants=["enfant_1"]
    )
    retiree = (
        await parent.ok(
            "envie_proposee/archiver",
            envie_proposee_id=initiales[0],
            version=kanban.manager.envies_proposees()[0].version,
        )
    )["envie_proposee"]
    # L'envie d'Enfant 1 prend le rang 1, celui de l'envie retirée.
    await parent.ok("envie_proposee/ordonner", ids=[pour_1["id"], *initiales[1:]])
    abonnes = await _abonnes(kanban)

    await parent.ok("envie_proposee/archiver", **_cible(retiree), archive=False)

    recus: dict[str, list[list[tuple[str, str]]]] = {}
    for compte, (client, abonnement) in abonnes.items():
        recus[compte] = [
            [(c["id"], c["action"]) for c in evenement["changements"]]
            for evenement in await client.evenements_en_attente(abonnement)
        ]
    retablie = (retiree["id"], "desarchive")
    decalees_tous = [(i, "modifie") for i in initiales[1:]]
    assert recus == {
        "parent": [[retablie, (pour_1["id"], "modifie"), *decalees_tous]],
        "enfant_lie": [[retablie, *decalees_tous]],
        "tablette": [[retablie, (pour_1["id"], "modifie"), *decalees_tous]],
        "invite": [],
    }
    ordres = {e.id: e.ordre for e in kanban.manager.envies_proposees()}
    assert [ordres[i] for i in (retiree["id"], pour_1["id"], *initiales[1:])] == [
        1.0,
        2.0,
        3.0,
        4.0,
        5.0,
    ]


async def test_enfant_delie_en_cours_d_abonnement(kanban: Kanban) -> None:
    """5.3 : l'acteur se recalcule à chaque publication ; un enfant délié en
    cours d'abonnement ne reçoit plus les envies (il devient lecteur)."""
    enfant = await kanban.client("enfant_lie")
    abonnement, instantane = await enfant.abonner()
    assert len(instantane["envies_proposees"]) == 4
    parent = await kanban.client("parent_admin")
    await parent.ok("membre/modifier", membre_id="enfant_2", utilisateur_id=None)
    await enfant.evenements_en_attente(abonnement)
    await _creer(kanban)
    assert await enfant.evenements_en_attente(abonnement) == []


async def test_acteur_incalculable_ne_recoit_aucune_envie(
    kanban: Kanban, monkeypatch: pytest.MonkeyPatch
) -> None:
    """5.3 : si l'acteur d'un abonné ne se calcule plus (entrée en
    déchargement), il ne reçoit aucune envie proposée, sans erreur."""
    parent = await kanban.client("parent")
    abonnement, _ = await parent.abonner()

    def refus(*_args: Any) -> Any:
        raise NonAutorise("Acteur incalculable.")

    monkeypatch.setattr(websocket, "resoudre_acteur", refus)
    await kanban.manager.async_creer_envie_proposee("Pizza", "🍕", 8)
    # Les commandes suivantes du client recalculent l'acteur normalement.
    monkeypatch.undo()
    assert await parent.evenements_en_attente(abonnement) == []
    assert websocket._aucune_envie(kanban.manager.envies_proposees()[0]) is False
