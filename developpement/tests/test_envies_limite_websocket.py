"""API WebSocket de la limite d'envies (lot P3-k) : CA2, CA3, CA7, CA18 à CA21.

Le réglage propre d'un enfant ne doit atteindre aucun non-parent, ni dans
l'instantané ni dans les événements ; le compte du jour suit la visibilité
des étoiles.
"""

from __future__ import annotations

from typing import Any

import pytest

from custom_components.kanban_familial import websocket
from custom_components.kanban_familial.exceptions import ErreurValidation, NonAutorise

from .common import HORLOGE_FIXE, donner_etoiles, reserve
from .conftest import Kanban

# Messages français du serveur, et une horloge loin de minuit.
pytestmark = [pytest.mark.usefixtures("langue_fr"), HORLOGE_FIXE]

CLE = "limite_envies_jour"
ENVIE = {"titre": "Une glace", "picto": "🍦", "projet": "quotidien"}
E1 = {"au_nom_de": "enfant_1"}


@pytest.fixture
async def tableau(kanban: Kanban) -> Kanban:
    """Le tableau de test, à Paris ; 20 étoiles pour chaque enfant."""
    await kanban.hass.config.async_set_time_zone("Europe/Paris")
    for enfant in ("enfant_1", "enfant_2"):
        await donner_etoiles(kanban.manager, enfant, 20)
    return kanban


def _resume(evenement: dict[str, Any]) -> list[tuple[str, str | None]]:
    return [(c["collection"], c["id"]) for c in evenement["changements"]]


# ---------------------------------------------------------------------------
# Les deux commandes (CA1 à CA3)
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("valeur", ["aucune", 1, 10])
async def test_valeurs_acceptees(tableau: Kanban, valeur: int | str) -> None:
    """CA1 : la réponse porte la valeur, pour la famille et pour un enfant."""
    parent = await tableau.client("parent")
    reglages = (await parent.ok("reglages/modifier", **{CLE: valeur}))["reglages"]
    assert reglages[CLE] == valeur
    for choix in (valeur, "famille"):
        membre = (
            await parent.ok("membre/modifier", membre_id="enfant_1", **{CLE: choix})
        )["membre"]
        assert membre[CLE] == choix


@pytest.mark.parametrize("valeur", [None, True, False, 0, 11, 1.5, "toutes", "2", [1]])
async def test_valeurs_refusees(tableau: Kanban, valeur: Any) -> None:
    """CA2 : invalid_format sur le bon champ ; rien n'est écrit."""
    parent = await tableau.client("parent")
    avant = tableau.manager._serialiser()
    for commande, extra in (
        ("reglages/modifier", {}),
        ("membre/modifier", {"membre_id": "enfant_1"}),
    ):
        erreur = await parent.erreur(commande, **extra, **{CLE: valeur})
        assert (erreur["code"], erreur["champs"]) == ("invalid_format", [CLE])
    assert tableau.manager._serialiser() == avant


async def test_refus_propres_a_chaque_commande(tableau: Kanban) -> None:
    """CA2, CA6 : « famille » pour la famille ; une limite pour un parent ; le
    champ n'existe pas à la création d'un membre."""
    parent = await tableau.client("parent")
    for commande, champs in (
        ("reglages/modifier", {CLE: "famille"}),
        ("membre/modifier", {"membre_id": "parent_a", CLE: 2}),
        (
            "membre/creer",
            {"prenom": "Enfant 3", "role": "enfant", "couleur": "#be185d", CLE: 2},
        ),
    ):
        erreur = await parent.erreur(commande, **champs)
        assert (erreur["code"], erreur["champs"]) == ("invalid_format", [CLE])


async def test_champ_absent(tableau: Kanban) -> None:
    """CA3 : une commande d'un panneau 1.7.0 laisse les limites inchangées."""
    parent = await tableau.client("parent")
    await parent.ok("reglages/modifier", **{CLE: 2})
    await parent.ok("membre/modifier", membre_id="enfant_1", **{CLE: 3})
    assert (await parent.ok("reglages/modifier", prix_envie=4))["reglages"][CLE] == 2
    membre = await parent.ok("membre/modifier", membre_id="enfant_1", couleur="#123456")
    assert membre["membre"][CLE] == 3


# ---------------------------------------------------------------------------
# Le refus (CA7, CA21)
# ---------------------------------------------------------------------------


async def test_refus_limite_envies(tableau: Kanban) -> None:
    """CA7, CA21 : code et message exacts, sans autre clé ; rien n'est écrit et
    aucun abonné ne reçoit d'événement."""
    parent = await tableau.client("parent")
    await parent.ok("reglages/modifier", **{CLE: 1})
    tablette = await tableau.client("tablette")
    reponse = await tablette.ok("envie/proposer", **ENVIE, **E1)
    assert reponse["etoiles"]["envies_jour"] == {
        "faites": 1,
        "limite": 1,
        "fin": "2026-12-02T00:00:00+01:00",
    }
    abonnement, _ = await parent.abonner()
    avant = tableau.manager._serialiser()
    erreur = await tablette.erreur("envie/proposer", **ENVIE, **E1)
    assert erreur == {
        "code": "limite_envies",
        "message": "C'est tout pour aujourd'hui, reviens demain !",
    }
    assert tableau.manager._serialiser() == avant
    assert await parent.evenements_en_attente(abonnement) == []


async def test_deux_ecrans_pour_une_place(tableau: Kanban) -> None:
    """CA9 : la tablette, au nom de l'enfant, et son propre compte demandent en
    même temps : une seule demande passe, l'autre ne réserve rien."""
    manager = tableau.manager
    await manager.async_modifier_reglages(**{CLE: 1})
    tablette = await tableau.client("tablette")
    enfant = await tableau.client("enfant_lie")
    id_tab = await tablette.envoyer_sans_attendre(
        "envie/proposer", **ENVIE, au_nom_de="enfant_2"
    )
    id_enf = await enfant.envoyer_sans_attendre("envie/proposer", **ENVIE)
    reponses = [await tablette.resultat(id_tab), await enfant.resultat(id_enf)]
    assert sorted(r["success"] for r in reponses) == [False, True]
    (refus,) = [r["error"]["code"] for r in reponses if not r["success"]]
    assert refus == "limite_envies"
    assert manager.compte_etoiles("enfant_2").envies_jour.faites == 1
    assert reserve(manager, "enfant_2") == 5


# ---------------------------------------------------------------------------
# Ce que chacun reçoit (CA18, CA19)
# ---------------------------------------------------------------------------

PARENTS = ("parent_admin", "parent", "admin")
AUTRES = ("tablette", "enfant_lie", "invite", "supervisor")
COMPTES = {
    **{nom: {"enfant_1", "enfant_2"} for nom in (*PARENTS, "tablette")},
    "enfant_lie": {"enfant_2"},
    "invite": set(),
    "supervisor": set(),
}


@pytest.mark.parametrize("compte", [*PARENTS, *AUTRES])
async def test_instantane_par_profil(tableau: Kanban, compte: str) -> None:
    """CA18, CA19 : tableau et subscribe suivent la matrice 4.5."""
    manager = tableau.manager
    await manager.async_modifier_reglages(**{CLE: 5})
    await manager.async_modifier_membre("enfant_1", **{CLE: 1})
    client = await tableau.client(compte)
    contenus = [await client.ok("tableau"), (await client.abonner())[1]]
    for contenu in contenus:
        presents = {m["id"] for m in contenu["membres"] if CLE in m}
        tous = {m["id"] for m in contenu["membres"]}
        assert len(tous) == 4
        assert presents == (tous if compte in PARENTS else set())
        # Rien d'autre que cette clé n'est retiré.
        for membre in contenu["membres"]:
            complet = manager.membre(membre["id"]).as_dict()
            assert {**complet, **membre} == complet
            assert set(complet) - set(membre) <= {CLE}
        assert contenu["reglages"][CLE] == 5
        assert set(contenu["etoiles"]) == COMPTES[compte]
        limites = {i: c["envies_jour"]["limite"] for i, c in contenu["etoiles"].items()}
        attendues = {"enfant_1": 1, "enfant_2": 5}
        assert limites == {i: attendues[i] for i in COMPTES[compte]}
    # L'objet du gestionnaire n'a pas été touché par le filtre.
    assert manager.membre("enfant_1").as_dict()[CLE] == 1


async def test_evenements_par_profil(tableau: Kanban) -> None:
    """CA18 à CA20 : une publication, un événement ; un non-parent reçoit le
    membre sans son réglage, et le compte seulement s'il le voit déjà."""
    clients = {}
    for nom in (*PARENTS, *AUTRES):
        client = await tableau.client(nom)
        clients[nom] = (client, (await client.abonner())[0])
    parent = await tableau.client("parent_admin")
    await parent.ok("membre/modifier", membre_id="enfant_1", **{CLE: 1})
    for nom, (client, abonnement) in clients.items():
        (evenement,) = await client.evenements_en_attente(abonnement)
        attendu = [("membre", "enfant_1")]
        if "enfant_1" in COMPTES[nom]:
            attendu.append(("etoiles", "enfant_1"))
        assert _resume(evenement) == attendu, nom
        membre = evenement["changements"][0]["objet"]
        assert membre["prenom"] == "Enfant 1"
        assert membre.get(CLE) == (1 if nom in PARENTS else None), nom
        assert (CLE in membre) is (nom in PARENTS), nom
        if len(attendu) == 2:
            compte = evenement["changements"][1]
            assert compte["objet"]["envies_jour"]["limite"] == 1
            assert compte["mouvements"] == []


async def test_evenement_du_reglage_de_la_famille(tableau: Kanban) -> None:
    """CA18, CA20 : tous reçoivent le réglage ; un enfant lié, son seul compte."""
    enfant = await tableau.client("enfant_lie")
    abonnement, _ = await enfant.abonner()
    await tableau.manager.async_modifier_reglages(**{CLE: 2})
    evenement = await enfant.evenement(abonnement)
    assert _resume(evenement) == [("reglages", None), ("etoiles", "enfant_2")]
    assert evenement["changements"][0]["objet"][CLE] == 2


async def test_archivage_d_un_membre(tableau: Kanban) -> None:
    """CA19 : archiver ou réactiver un enfant ne montre pas non plus sa limite."""
    manager = tableau.manager
    membre = await manager.async_creer_membre("Enfant 3", "enfant", "#be185d")
    await manager.async_modifier_membre(membre.id, **{CLE: 4})
    tablette = await tableau.client("tablette")
    abonnement, _ = await tablette.abonner()
    await manager.async_archiver_membre(membre.id)
    await manager.async_archiver_membre(membre.id, False)
    for _ in range(2):
        evenement = await tablette.evenement(abonnement)
        objets = [
            c["objet"] for c in evenement["changements"] if c["collection"] == "membre"
        ]
        assert [o["id"] for o in objets] == [membre.id]
        assert CLE not in objets[0]


async def test_acteur_recalcule_a_chaque_publication(tableau: Kanban) -> None:
    """CA19, R5 : le compte d'un enfant devient parent (puis l'inverse) sans se
    réabonner. Il reçoit aussitôt le réglage propre des autres, ou plus du
    tout ; un instantané relu est complet."""
    manager = tableau.manager
    await manager.async_modifier_membre("enfant_1", **{CLE: 1})
    client = await tableau.client("enfant_lie")
    abonnement, instantane = await client.abonner()
    assert all(CLE not in m for m in instantane["membres"])

    await manager.async_modifier_membre("enfant_2", role="parent")
    (evenement,) = await client.evenements_en_attente(abonnement)
    assert evenement["changements"][0]["objet"][CLE] == "famille"
    # Les membres déjà reçus, eux, n'ont pas été renvoyés : le panneau doit
    # relire l'instantané (client.ts le fait au changement de profil).
    assert ("membre", "enfant_1") not in _resume(evenement)
    relu = {m["id"]: m for m in (await client.ok("tableau"))["membres"]}
    assert relu["enfant_1"][CLE] == 1

    await manager.async_modifier_membre("enfant_1", **{CLE: 2})
    (evenement,) = await client.evenements_en_attente(abonnement)
    assert evenement["changements"][0]["objet"][CLE] == 2

    await manager.async_modifier_membre("enfant_2", role="enfant")
    await manager.async_modifier_membre("enfant_1", **{CLE: 3})
    for evenement in await client.evenements_en_attente(abonnement):
        for changement in evenement["changements"]:
            if changement["collection"] == "membre":
                assert CLE not in changement["objet"]


async def test_acteur_incalculable(
    tableau: Kanban, monkeypatch: pytest.MonkeyPatch
) -> None:
    """CA19 : si l'acteur ne se calcule plus (déchargement), le réglage propre
    n'est pas envoyé, même à un parent."""
    parent = await tableau.client("parent")
    abonnement, _ = await parent.abonner()

    def _erreur(*_args: Any, **_kwargs: Any) -> None:
        raise NonAutorise("plus d'acteur")

    with monkeypatch.context() as contexte:
        contexte.setattr(websocket, "resoudre_acteur", _erreur)
        await tableau.manager.async_modifier_membre("enfant_1", **{CLE: 1})
    evenement = await parent.evenement(abonnement)
    assert CLE not in evenement["changements"][0]["objet"]


# ---------------------------------------------------------------------------
# Les écrans ouverts suivent (CA20)
# ---------------------------------------------------------------------------


async def test_refuser_desarchiver_rearchiver(tableau: Kanban) -> None:
    """CA10, CA11, CA20 : la tablette reçoit le compte à chaque geste, une
    fois par publication."""
    manager = tableau.manager
    await manager.async_modifier_reglages(**{CLE: 1})
    tablette = await tableau.client("tablette")
    parent = await tableau.client("parent")
    abonnement, _ = await tablette.abonner()
    ticket = (await tablette.ok("envie/proposer", **ENVIE, **E1))["ticket"]

    async def faites() -> int:
        (evenement,) = await tablette.evenements_en_attente(abonnement)
        assert _resume(evenement) == [
            ("ticket", ticket["id"]),
            ("etoiles", "enfant_1"),
        ]
        ticket.update(evenement["changements"][0]["objet"])
        return evenement["changements"][1]["objet"]["envies_jour"]["faites"]

    assert await faites() == 1
    for commande, extra, attendu in (
        ("ticket/ecarter", {}, 0),
        ("ticket/archiver", {"archive": False}, 1),
        ("ticket/archiver", {}, 0),
    ):
        await parent.ok(
            commande, ticket_id=ticket["id"], version=ticket["version"], **extra
        )
        assert await faites() == attendu, commande


async def test_borne_du_schema() -> None:
    """CA2 : le gestionnaire borne aussi, pour un appel interne."""
    from custom_components.kanban_familial.manager import _verifier_limite_envies

    _verifier_limite_envies(10)
    _verifier_limite_envies("aucune")
    with pytest.raises(ErreurValidation):
        _verifier_limite_envies(11)
