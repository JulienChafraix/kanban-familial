"""Cartes dépassées par l'API et droits (lot P3-j) : CA1, CA17 et CA24.

Tableau ``kanban_poubelles`` (Paris, lundi 30/11/2026 à 10 h). La règle
« Fermer les volets » (tous les jours) est créée par Parent A, sans heure
d'apparition : sa carte n° 1 est sur le tableau dès le lundi.
"""

from __future__ import annotations

import copy
from typing import Any

from freezegun.api import FrozenDateTimeFactory
import pytest

from custom_components.kanban_familial.changements import Publication

from .common import cartes, creer_regle
from .conftest import Kanban

# Textes français (système HA en français, réglage « auto »).
pytestmark = pytest.mark.usefixtures("langue_fr")

E1 = {"au_nom_de": "enfant_1"}
MSG_PARENT = "Seul un parent peut gérer une tâche récurrente."
MARDI_10H = "2026-12-01T10:00:00+01:00"
VOLETS: dict[str, Any] = {
    "regle": "FREQ=DAILY",
    "base": "dates_fixes",
    "qui": {"mode": "tour_de_role", "membres": ["parent_b", "enfant_1"]},
    "modele": {"titre": "Fermer les volets", "projet": "maison", "heure": "18:00"},
}
COMMANDES = ("recurrence/creer", "recurrence/modifier", "recurrence/apercu")


async def _volets(k: Kanban, **surcharge: Any) -> str:
    regle = await creer_regle(
        k.manager,
        **{
            "debut": "2026-11-30",
            "apparition": "le_jour_meme",
            **VOLETS,
            **surcharge,
        },
    )
    k.regles["volets"] = regle.id
    return str(regle.id)


def _message(k: Kanban, commande: str) -> dict[str, Any]:
    if commande == "recurrence/creer":
        return dict(VOLETS)
    if commande == "recurrence/modifier":
        return k.regle_cible("volets")
    return {"recurrence_id": k.regles["volets"]}


async def test_creer(kanban_poubelles: Kanban) -> None:
    """CA1 : « garder » par défaut ; « retirer » est enregistré."""
    parent = await kanban_poubelles.client("parent_admin")
    resultat = await parent.ok("recurrence/creer", **VOLETS)
    assert resultat["recurrence"]["si_depassee"] == "garder"
    ticket = resultat["ticket"]
    assert (ticket["retiree"], ticket["sursis_le"]) == (False, None)
    resultat = await parent.ok("recurrence/creer", **VOLETS, si_depassee="retirer")
    assert resultat["recurrence"]["si_depassee"] == "retirer"


async def test_modifier_seul(kanban_poubelles: Kanban) -> None:
    """CA24 : l'option seule suffit ; absente, elle ne change pas."""
    await _volets(kanban_poubelles)
    parent = await kanban_poubelles.client("parent_admin")
    resultat = await parent.ok(
        "recurrence/modifier",
        **kanban_poubelles.regle_cible("volets"),
        si_depassee="retirer",
    )
    assert resultat["recurrence"]["si_depassee"] == "retirer"
    # La carte du jour n'a pas bougé.
    assert resultat["ticket"] is None
    resultat = await parent.ok(
        "recurrence/modifier",
        **kanban_poubelles.regle_cible("volets"),
        modele={**VOLETS["modele"], "titre": "Fermer les volets du salon"},
    )
    assert resultat["recurrence"]["si_depassee"] == "retirer"


async def test_modifier_retire_et_renvoie_la_suivante(
    kanban_poubelles: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """CA17, 5.10 : ``ticket`` est la carte créée par le retrait."""
    regle = await _volets(kanban_poubelles)
    freezer.move_to(MARDI_10H)
    parent = await kanban_poubelles.client("parent_admin")
    cible = kanban_poubelles.regle_cible("volets")
    resultat = await parent.ok("recurrence/modifier", **cible, si_depassee="retirer")
    retiree, suivante = cartes(kanban_poubelles.manager, regle)
    assert retiree.retiree is True
    assert resultat["ticket"]["id"] == suivante.id
    assert resultat["recurrence"]["version"] == cible["version"] + 1
    apercu = await parent.ok("recurrence/apercu", recurrence_id=regle)
    assert (apercu["nb_faites"], apercu["nb_retirees"]) == (0, 1)
    assert apercu["carte_ouverte"] == suivante.id


async def test_modifier_retire_sans_suivante_du_jour(
    kanban_poubelles: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """5.10 : la suivante est attendue : ``ticket`` est null, même en recalculant."""
    await _volets(kanban_poubelles, regle="FREQ=WEEKLY;BYDAY=MO")
    freezer.move_to(MARDI_10H)
    parent = await kanban_poubelles.client("parent_admin")
    resultat = await parent.ok(
        "recurrence/modifier",
        **kanban_poubelles.regle_cible("volets"),
        si_depassee="retirer",
        recalculer_carte_ouverte=True,
    )
    assert resultat["ticket"] is None
    assert resultat["recurrence"]["attendue_le"] == "2026-12-07"


async def test_apercu(kanban_poubelles: Kanban) -> None:
    """CA24 : l'aperçu accepte l'option, sans effet sur les dates si aucune carte
    n'est à retirer ; pour une règle pas encore créée, ``nb_retirees`` est null."""
    regle = await _volets(kanban_poubelles)
    parent = await kanban_poubelles.client("parent_admin")
    edition = {
        "recurrence_id": regle,
        "regle": "FREQ=DAILY",
        "base": "dates_fixes",
        "qui": VOLETS["qui"],
    }
    sans = await parent.ok("recurrence/apercu", **edition)
    avec = await parent.ok("recurrence/apercu", **edition, si_depassee="retirer")
    assert avec == sans
    assert sans["nb_retirees"] == 0
    brouillon = await parent.ok(
        "recurrence/apercu",
        regle="FREQ=DAILY",
        base="dates_fixes",
        qui=VOLETS["qui"],
        si_depassee="retirer",
    )
    assert brouillon["nb_retirees"] is None
    assert kanban_poubelles.manager.recurrence(regle).si_depassee == "garder"


@pytest.mark.parametrize("commande", COMMANDES)
@pytest.mark.parametrize("valeur", ["jeter", None, True, ""])
async def test_valeur_invalide(
    kanban_poubelles: Kanban, commande: str, valeur: Any
) -> None:
    """CA24 : valeur inconnue ou null : ``invalid_format``, rien n'est écrit."""
    await _volets(kanban_poubelles)
    avant = copy.deepcopy(kanban_poubelles.manager._serialiser())
    parent = await kanban_poubelles.client("parent_admin")
    erreur = await parent.erreur(
        commande, **_message(kanban_poubelles, commande), si_depassee=valeur
    )
    assert (erreur["code"], erreur["champs"]) == ("invalid_format", ["si_depassee"])
    assert kanban_poubelles.manager._serialiser() == avant


@pytest.mark.parametrize("cle", ["retiree", "sursis_le"])
async def test_champs_geres_par_l_integration(
    kanban_poubelles: Kanban, cle: str
) -> None:
    """5.1 : aucun client n'écrit ``retiree`` ni ``sursis_le``."""
    parent = await kanban_poubelles.client("parent_admin")
    valeur = True if cle == "retiree" else "2026-12-01"
    erreur = await parent.erreur(
        "ticket/modifier", **kanban_poubelles.cible("carte_1"), **{cle: valeur}
    )
    assert erreur["code"] == "invalid_format"


@pytest.mark.parametrize("commande", ["recurrence/creer", "recurrence/modifier"])
@pytest.mark.parametrize(
    ("compte", "extra", "attendu"),
    [
        ("enfant_lie", {}, MSG_PARENT),
        ("tablette", E1, MSG_PARENT),
        ("tablette", {}, "choisissez d'abord l'enfant"),
        ("invite", {}, "Lecture seule"),
        ("supervisor", {}, "Lecture seule"),
    ],
)
async def test_refusee_hors_parents(
    kanban_poubelles: Kanban,
    freezer: FrozenDateTimeFactory,
    commande: str,
    compte: str,
    extra: dict[str, Any],
    attendu: str,
) -> None:
    """CA24 : seul un parent règle l'option ; un refus ne retire aucune carte."""
    await _volets(kanban_poubelles)
    freezer.move_to(MARDI_10H)
    manager = kanban_poubelles.manager
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    avant = copy.deepcopy(manager._serialiser())
    client = await kanban_poubelles.client(compte)
    erreur = await client.erreur(
        commande,
        **_message(kanban_poubelles, commande),
        si_depassee="retirer",
        **extra,
    )
    assert erreur["code"] == "unauthorized"
    assert attendu in erreur["message"]
    assert manager._serialiser() == avant
    assert recues == []


async def test_tableau_et_abonnement(
    kanban_poubelles: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """5.10 : la règle porte ``si_depassee`` ; l'abonnement transmet la carte
    retirée, en un seul événement."""
    regle = await _volets(kanban_poubelles, si_depassee="retirer")
    freezer.move_to(MARDI_10H)
    client = await kanban_poubelles.client("parent")
    abonnement, instantane = await client.abonner()
    (recue,) = [r for r in instantane["recurrences"] if r["id"] == regle]
    assert recue["si_depassee"] == "retirer"
    await kanban_poubelles.manager.async_faire_naitre_cartes(differer_annonce=False)
    (evenement,) = await client.evenements_en_attente(abonnement)
    assert [(c["collection"], c["action"]) for c in evenement["changements"]] == [
        ("ticket", "archive"),
        ("ticket", "cree"),
        ("recurrence", "modifie"),
    ]
    assert evenement["changements"][0]["objet"]["retiree"] is True
