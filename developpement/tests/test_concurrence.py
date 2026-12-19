"""Concurrence : numéro de version des tickets (section 6.6 de l'analyse P1-b).

CA18 : version obligatoire, conflit de versions, un seul événement publié,
aucune attente entre le contrôle et l'application.
"""

from __future__ import annotations

import asyncio

from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial.exceptions import ConflitVersion

from .common import HORLOGE_FIXE
from .conftest import Kanban, recharger

E1 = {"au_nom_de": "enfant_1"}


async def test_deux_deplacements_concurrents(kanban: Kanban) -> None:
    """CA18 : même version envoyée par deux clients : un succès, un conflit."""
    telephone = await kanban.client("parent_admin")
    tablette = await kanban.client("tablette")
    abo_tel, _ = await telephone.abonner()
    abo_tab, _ = await tablette.abonner()
    cible = kanban.cible("e1")
    assert cible["version"] == 1

    # Les deux commandes partent sans attendre la réponse de l'autre.
    id_tel = await telephone.envoyer_sans_attendre(
        "ticket/deplacer", **cible, statut="fait"
    )
    id_tab = await tablette.envoyer_sans_attendre(
        "ticket/deplacer", **cible, statut="en_cours", **E1
    )
    reponses = {
        "fait": await telephone.resultat(id_tel),
        "en_cours": await tablette.resultat(id_tab),
    }
    gagnants = [statut for statut, r in reponses.items() if r["success"]]
    assert len(gagnants) == 1
    (gagnant,) = gagnants
    (perdant,) = set(reponses) - {gagnant}
    assert reponses[gagnant]["result"]["ticket"]["version"] == 2
    erreur = reponses[perdant]["error"]
    assert erreur["code"] == "version_conflict"
    assert "version 2" in erreur["message"]
    assert "vous aviez la 1" in erreur["message"]

    ticket = kanban.manager.ticket(kanban.tickets["e1"])
    assert (ticket.statut, ticket.version) == (gagnant, 2)
    for client, abonnement in ((telephone, abo_tel), (tablette, abo_tab)):
        (evenement,) = await client.evenements_en_attente(abonnement)
        assert evenement["changements"][0]["objet"]["statut"] == gagnant


async def test_prises_concurrentes(kanban: Kanban) -> None:
    """CA18 : deux enfants prennent le même ticket : un seul l'obtient."""
    tablette = await kanban.client("tablette")
    enfant = await kanban.client("enfant_lie")
    cible = kanban.cible("groupe_enfants")
    id_tab = await tablette.envoyer_sans_attendre("ticket/prendre", **cible, **E1)
    id_enf = await enfant.envoyer_sans_attendre("ticket/prendre", **cible)
    reponses = [await tablette.resultat(id_tab), await enfant.resultat(id_enf)]
    succes = [r for r in reponses if r["success"]]
    echecs = [r for r in reponses if not r["success"]]
    assert len(succes) == len(echecs) == 1
    assert echecs[0]["error"]["code"] in ("version_conflict", "conflict")
    ticket = kanban.manager.ticket(kanban.tickets["groupe_enfants"])
    assert len(ticket.assignes) == 1
    assert ticket.version == 2


async def test_gestionnaire_sans_attente_entre_controle_et_application(
    kanban: Kanban, monkeypatch: pytest.MonkeyPatch
) -> None:
    """CA18 : deux écritures lancées ensemble sur la même version : une seule passe.

    La sauvegarde est rendue lente : la seconde écriture s'exécute pendant que
    la première attend, et la trouve déjà appliquée en mémoire.
    """
    manager = kanban.manager
    ident = kanban.tickets["e1"]
    journal: list[str] = []
    sauver = manager._async_sauver

    async def sauver_lentement() -> None:
        journal.append("sauvegarde-debut")
        for _ in range(3):
            await asyncio.sleep(0)
        await sauver()
        journal.append("sauvegarde-fin")

    monkeypatch.setattr(manager, "_async_sauver", sauver_lentement)

    async def seconde() -> None:
        try:
            await manager.async_modifier_ticket(
                ident, version_attendue=1, statut="en_cours"
            )
        except ConflitVersion:
            journal.append("conflit")
            raise

    resultats = await asyncio.gather(
        manager.async_modifier_ticket(ident, version_attendue=1, statut="fait"),
        seconde(),
        return_exceptions=True,
    )
    assert isinstance(resultats[1], ConflitVersion)
    assert journal == ["sauvegarde-debut", "conflit", "sauvegarde-fin"]
    assert manager.ticket(ident).statut == "fait"
    assert manager.ticket(ident).version == 2


async def test_version_obligatoire(kanban: Kanban) -> None:
    """CA18, CL28 : toute commande qui vise un ticket existant exige version."""
    parent = await kanban.client("parent_admin")
    ident = kanban.tickets["e1"]
    for commande, champs in (
        ("ticket/deplacer", {"statut": "fait"}),
        ("ticket/modifier", {"titre": "x"}),
        ("ticket/assigner", {"assignes": []}),
        ("ticket/prendre", {}),
        ("ticket/valider", {}),
        ("ticket/ecarter", {}),
        ("ticket/archiver", {}),
        ("ticket/supprimer", {}),
    ):
        erreur = await parent.erreur(commande, ticket_id=ident, **champs)
        assert erreur["code"] == "invalid_format"
        assert "version (champ obligatoire manquant)" in erreur["message"]


@HORLOGE_FIXE
async def test_version_perimee_apres_nettoyage(kanban: Kanban) -> None:
    """CA18 : un nettoyage de références change la version du ticket.

    P1-d : la suppression d'un membre ne nettoie plus rien (refusée s'il a un
    historique) ; le nettoyage encore présent est celui de la suppression
    d'une règle, qui détache ses tickets.
    """
    manager = kanban.manager
    regle = await manager.async_creer_recurrence(
        "FREQ=DAILY",
        "2026-12-01",
        {"mode": "premier"},
        {"titre": "Arroser", "projet": "maison", "groupe": "enfants"},
    )
    ticket = await manager.async_creer_ticket(
        "Arroser", "maison", recurrence_id=regle.id, occurrence=1
    )
    parent = await kanban.client("parent_admin")
    ancienne = {"ticket_id": ticket.id, "version": 1}
    await manager.async_supprimer_recurrence(regle.id)
    assert manager.ticket(ticket.id).version == 2
    assert manager.ticket(ticket.id).recurrence_id is None
    erreur = await parent.erreur("ticket/deplacer", **ancienne, statut="fait")
    assert erreur["code"] == "version_conflict"
    await parent.ok("ticket/deplacer", ticket_id=ticket.id, version=2, statut="fait")


@pytest.mark.parametrize("commande", ["ticket/archiver", "ticket/supprimer"])
async def test_version_perimee_archive_supprime(kanban: Kanban, commande: str) -> None:
    """CA18 : archiver et supprimer contrôlent aussi la version."""
    parent = await kanban.client("parent_admin")
    ancienne = kanban.cible("e1")
    await parent.ok("ticket/modifier", **ancienne, titre="Autre")
    assert (await parent.erreur(commande, **ancienne))["code"] == "version_conflict"
    assert kanban.manager.ticket(kanban.tickets["e1"]).archive_le is None


async def test_version_persistee(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA18 : la version est conservée au rechargement."""
    parent = await kanban.client("parent_admin")
    ancienne = kanban.cible("e1")
    await parent.ok("ticket/deplacer", **ancienne, statut="en_cours")
    await parent.ok("ticket/deplacer", **kanban.cible("e1"), statut="fait")

    manager = await recharger(hass, kanban.entree)
    assert manager.ticket(kanban.tickets["e1"]).version == 3
    parent = await kanban.client("parent_admin")
    erreur = await parent.erreur("ticket/deplacer", **ancienne, statut="a_faire")
    assert erreur["code"] == "version_conflict"
    await parent.ok("ticket/deplacer", **kanban.cible("e1"), statut="a_faire")
