"""Abonnement temps réel (section 6.5 de l'analyse P1-b).

CA15 (abonnement), CA16 (désabonnement), CA17 (reconnexion), CA19 (lot).
"""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
import pytest

from .common import HORLOGE_FIXE, NB_ECOUTEURS_INTERNES
from .conftest import Kanban

E1 = {"au_nom_de": "enfant_1"}


def _sans_type(evenement: dict[str, Any]) -> dict[str, Any]:
    return {cle: valeur for cle, valeur in evenement.items() if cle != "type"}


async def test_instantane(kanban: Kanban) -> None:
    """CA15 : résultat vide, puis un instantané égal au contenu de tableau."""
    for nom in ("parent_admin", "tablette", "invite"):
        client = await kanban.client(nom)
        _, instantane = await client.abonner()
        assert _sans_type(instantane) == await client.ok("tableau")
    assert kanban.manager.nb_ecouteurs == NB_ECOUTEURS_INTERNES + 3


async def test_deux_clients(kanban: Kanban) -> None:
    """CA15 : chaque écriture donne un événement identique à chaque abonné."""
    telephone = await kanban.client("parent_admin")
    tablette = await kanban.client("tablette")
    abo_tel, _ = await telephone.abonner()
    abo_tab, _ = await tablette.abonner()

    ticket = (await telephone.ok("ticket/creer", titre="Courses", projet="maison"))[
        "ticket"
    ]
    recus_tel = await telephone.evenements_en_attente(abo_tel)
    recus_tab = await tablette.evenements_en_attente(abo_tab)
    assert len(recus_tel) == len(recus_tab) == 1
    assert recus_tel == recus_tab
    assert recus_tel[0] == {
        "type": "changements",
        "origine": {"membre_id": "parent_a", "ecran_partage": False},
        "changements": [
            {
                "collection": "ticket",
                "action": "cree",
                "id": ticket["id"],
                "objet": ticket,
            }
        ],
    }

    deplace = (
        await tablette.ok(
            "ticket/deplacer", **kanban.cible("e1"), statut="en_cours", **E1
        )
    )["ticket"]
    recus_tel = await telephone.evenements_en_attente(abo_tel)
    recus_tab = await tablette.evenements_en_attente(abo_tab)
    assert recus_tel == recus_tab
    (evenement,) = recus_tel
    assert evenement["origine"] == {"membre_id": "enfant_1", "ecran_partage": True}
    assert evenement["changements"][0]["objet"] == deplace
    assert evenement["changements"][0]["objet"]["version"] == 2


async def test_lot_d_une_suppression(kanban: Kanban) -> None:
    """CA15, CA19 : supprimer un membre donne un seul événement avec tout le lot.

    P1-d : seul un membre sans historique se supprime ; il est retiré des
    groupes libres (configuration, pas historique).
    """
    await kanban.manager.async_creer_membre("Enfant 3", "enfant", "#0891b2")
    await kanban.manager.async_creer_groupe("Vaisselle", ["enfant_3", "enfant_1"])
    parent = await kanban.client("parent_admin")
    abonnement, _ = await parent.abonner()
    await parent.ok("membre/supprimer", membre_id="enfant_3")
    (evenement,) = await parent.evenements_en_attente(abonnement)
    resume = [(c["collection"], c["action"], c["id"]) for c in evenement["changements"]]
    assert resume == [
        ("membre", "supprime", "enfant_3"),
        ("groupe", "modifie", "vaisselle"),
        ("groupe", "modifie", "parents"),
        ("groupe", "modifie", "enfants"),
        ("groupe", "modifie", "tout_le_monde"),
    ]
    objets = {c["id"]: c["objet"] for c in evenement["changements"]}
    assert objets["enfant_3"] is None
    assert objets["vaisselle"]["membres"] == ["enfant_1"]
    assert objets["enfants"]["membres"] == ["enfant_1", "enfant_2"]

    # Un membre avec historique : refus, aucun événement.
    erreur = await parent.erreur("membre/supprimer", membre_id="enfant_2")
    assert erreur["code"] == "conflict"
    assert await parent.evenements_en_attente(abonnement) == []


@HORLOGE_FIXE
async def test_reglages_et_recurrences(kanban: Kanban) -> None:
    """Réglages publiés avec un id nul ; règles de récurrence transmises (P3-a)."""
    parent = await kanban.client("parent_admin")
    abonnement, _ = await parent.abonner()
    await parent.ok("reglages/modifier", enfants_creent_directement=True)
    (evenement,) = await parent.evenements_en_attente(abonnement)
    (changement,) = evenement["changements"]
    assert (changement["collection"], changement["action"], changement["id"]) == (
        "reglages",
        "modifie",
        None,
    )
    assert changement["objet"]["enfants_creent_directement"] is True

    regle = await kanban.manager.async_creer_recurrence(
        "FREQ=DAILY",
        "2026-12-01",
        {"mode": "premier"},
        {"titre": "x", "projet": "maison", "groupe": "enfants"},
    )
    # P3-a : la règle et sa carte n° 1, dans un seul événement.
    (evenement,) = await parent.evenements_en_attente(abonnement)
    assert [
        (c["collection"], c["action"], c["id"]) for c in evenement["changements"]
    ] == [
        ("recurrence", "cree", regle.id),
        ("ticket", "cree", kanban.manager.derniere_carte(regle).id),
    ]
    assert evenement["changements"][0]["objet"]["version"] == 1


async def test_ecriture_refusee_sans_evenement(kanban: Kanban) -> None:
    """CA15 : une écriture refusée ne produit aucun événement."""
    parent = await kanban.client("parent_admin")
    abonnement, _ = await parent.abonner()
    tablette = await kanban.client("tablette")
    await tablette.erreur("ticket/valider", **kanban.cible("idee"), **E1)
    await parent.erreur("ticket/deplacer", **kanban.cible("e1"), statut="en_attente")
    await parent.erreur(
        "ticket/deplacer", ticket_id=kanban.tickets["e1"], version=9, statut="fait"
    )
    assert await parent.evenements_en_attente(abonnement) == []


async def test_desabonnement(kanban: Kanban) -> None:
    """CA16 : unsubscribe_events n'arrête les envois qu'à ce client."""
    telephone = await kanban.client("parent_admin")
    tablette = await kanban.client("tablette")
    abo_tel, _ = await telephone.abonner()
    abo_tab, _ = await tablette.abonner()
    assert kanban.manager.nb_ecouteurs == NB_ECOUTEURS_INTERNES + 2

    assert await tablette.ok("unsubscribe_events", subscription=abo_tab) is None
    assert kanban.manager.nb_ecouteurs == NB_ECOUTEURS_INTERNES + 1
    await telephone.ok("ticket/creer", titre="Courses", projet="maison")
    assert len(await telephone.evenements_en_attente(abo_tel)) == 1
    assert await tablette.evenements_en_attente(abo_tab) == []
    erreur = await tablette.erreur("unsubscribe_events", subscription=abo_tab)
    assert erreur["code"] == "not_found"


async def test_fermeture_de_connexion(
    hass: HomeAssistant, kanban: Kanban, caplog: pytest.LogCaptureFixture
) -> None:
    """CA16 : la fermeture retire l'écouteur, sans erreur à l'écriture suivante."""
    tablette = await kanban.client("tablette")
    await tablette.abonner()
    assert kanban.manager.nb_ecouteurs == NB_ECOUTEURS_INTERNES + 1
    await tablette.fermer()
    await hass.async_block_till_done()
    assert kanban.manager.nb_ecouteurs == NB_ECOUTEURS_INTERNES
    caplog.clear()
    await kanban.manager.async_creer_ticket("Courses", "maison")
    await hass.async_block_till_done()
    assert "Error" not in caplog.text
    assert "Erreur" not in caplog.text


async def test_reconnexion(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA17 : après reconnexion, l'instantané contient les changements manqués."""
    tablette = await kanban.client("tablette")
    await tablette.abonner()
    await tablette.fermer()
    await hass.async_block_till_done()

    parent = await kanban.client("parent_admin")
    await parent.ok("ticket/modifier", **kanban.cible("e1"), titre="Ranger le bureau")
    await parent.ok("ticket/deplacer", **kanban.cible("e2"), statut="fait")

    tablette = await kanban.client("tablette")
    _, instantane = await tablette.abonner()
    tickets = {t["id"]: t for t in instantane["tickets"]}
    e1, e2 = tickets[kanban.tickets["e1"]], tickets[kanban.tickets["e2"]]
    assert (e1["titre"], e1["version"]) == ("Ranger le bureau", 2)
    assert (e2["statut"], e2["version"]) == ("fait", 2)


async def test_dechargement_et_rechargement(
    hass: HomeAssistant, kanban: Kanban
) -> None:
    """CA16, CA17 : fin à chaque abonné au déchargement, puis réabonnement."""
    telephone = await kanban.client("parent_admin")
    tablette = await kanban.client("tablette")
    abo_tel, _ = await telephone.abonner()
    abo_tab, _ = await tablette.abonner()
    ancien = kanban.manager

    assert await hass.config_entries.async_unload(kanban.entree.entry_id)
    await hass.async_block_till_done()
    assert await telephone.evenement(abo_tel) == {
        "type": "fin",
        "raison": "dechargement",
    }
    assert await tablette.evenement(abo_tab) == {
        "type": "fin",
        "raison": "dechargement",
    }
    assert ancien.nb_ecouteurs == 0
    assert (await tablette.erreur("subscribe"))["code"] == "not_loaded"
    # La fonction de retrait restée dans la connexion ne fait plus rien.
    assert await tablette.ok("unsubscribe_events", subscription=abo_tab) is None

    assert await hass.config_entries.async_setup(kanban.entree.entry_id)
    await hass.async_block_till_done()
    assert kanban.entree.state is ConfigEntryState.LOADED
    await kanban.manager.async_modifier_ticket(kanban.tickets["e1"], titre="Après")
    _, instantane = await tablette.abonner()
    titres = {t["id"]: t["titre"] for t in instantane["tickets"]}
    assert titres[kanban.tickets["e1"]] == "Après"
    assert kanban.manager.nb_ecouteurs == NB_ECOUTEURS_INTERNES + 1


async def test_archivage(kanban: Kanban) -> None:
    """CA11, CA15 : événements archive et desarchive ; absent de l'instantané."""
    parent = await kanban.client("parent_admin")
    abonnement, _ = await parent.abonner()
    await parent.ok("ticket/archiver", **kanban.cible("e1"))
    (evenement,) = await parent.evenements_en_attente(abonnement)
    (changement,) = evenement["changements"]
    assert (changement["action"], changement["id"]) == ("archive", kanban.tickets["e1"])
    assert changement["objet"]["archive_le"] is not None

    autre = await kanban.client("tablette")
    _, instantane = await autre.abonner()
    assert kanban.tickets["e1"] not in {t["id"] for t in instantane["tickets"]}

    await parent.ok("ticket/archiver", **kanban.cible("e1"), archive=False)
    (evenement,) = await parent.evenements_en_attente(abonnement)
    assert evenement["changements"][0]["action"] == "desarchive"

    await parent.ok("ticket/supprimer", **kanban.cible("e1"))
    (evenement,) = await parent.evenements_en_attente(abonnement)
    assert evenement["changements"] == [
        {
            "collection": "ticket",
            "action": "supprime",
            "id": kanban.tickets["e1"],
            "objet": None,
        }
    ]
