"""Droits des modèles de tâches (lot P3-e) : CA19.

Seul un parent (lié, ou admin non lié) et le système (automatisation, sans
utilisateur) gèrent ou déclenchent un modèle. L'enfant, l'écran partagé (avec
ou sans ``au_nom_de``), le lecteur, le Supervisor et le membre archivé sont
refusés, et rien ne change. La matrice commande par commande est dans
``test_matrice_commandes.py`` (``ECRITURES_PARENTS``).
"""

from __future__ import annotations

from typing import Any

from homeassistant.core import Context
from homeassistant.exceptions import ServiceValidationError
import pytest

from custom_components.kanban_familial.const import DOMAIN
from custom_components.kanban_familial.droits import MSG_MODELE

from .common import appeler_action, appeler_todo
from .conftest import Kanban

MAISON = "todo.kanban_maison"
BOUTON = "button.kanban_modele_ranger_son_linge"


@pytest.fixture
async def linge(kanban: Kanban) -> Kanban:
    """Le tableau de test et le modèle « Ranger son linge » (Enfant 1, Enfant 2)."""
    modele = await kanban.manager.async_creer_modele(
        {"titre": "Ranger son linge", "projet": "maison"},
        "chacun",
        membres=["enfant_1", "enfant_2"],
        cree_par="parent_a",
    )
    kanban.modeles["linge"] = modele.id
    await kanban.hass.async_block_till_done()
    return kanban


def _etat(kanban: Kanban) -> tuple[dict[str, Any], dict[str, Any]]:
    return (
        {t.id: t.as_dict() for t in kanban.manager.tickets()},
        {m.id: m.as_dict() for m in kanban.manager.modeles()},
    )


async def _contexte(kanban: Kanban, nom: str | None) -> Context:
    """Contexte d'un profil ; « archive » : Parent B, membre archivé."""
    if nom == "archive":
        if not kanban.manager.membre("parent_b").archive:
            await kanban.manager.async_archiver_membre("parent_b")
        nom = "parent"
    return Context(user_id=None if nom is None else kanban.utilisateurs[nom].id)


# ---------------------------------------------------------------------------
# WebSocket
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("compte", ["enfant_lie", "tablette", "invite", "supervisor"])
async def test_websocket_refus(linge: Kanban, compte: str) -> None:
    """CA19 : déclencher ou créer un modèle est refusé ; rien ne change."""
    client = await linge.client(compte)
    avant = _etat(linge)
    for commande, champs in (
        ("modele/appliquer", {"modele_id": linge.modeles["linge"]}),
        (
            "modele/creer",
            {"contenu": {"titre": "X", "projet": "maison"}, "pour": "chacun"},
        ),
        ("modele/ordonner", {"modele_ids": [linge.modeles["linge"]]}),
    ):
        erreur = await client.erreur(commande, **champs)
        assert erreur["code"] == "unauthorized", (compte, erreur)
    assert _etat(linge) == avant


@pytest.mark.parametrize("compte", ["enfant_lie", "tablette", "invite"])
@pytest.mark.parametrize("commande", ["modifier", "archiver", "supprimer"])
async def test_websocket_droits_avant_version(
    linge: Kanban, compte: str, commande: str
) -> None:
    """Relecture P3-e : les droits passent avant l'existence et la version.

    Un enfant qui connaît un ``modele_id`` par ses tickets n'apprend ni
    l'existence du modèle ni sa version : bon id, mauvais id ou mauvaise
    version, la réponse est la même, ``unauthorized``.
    """
    client = await linge.client(compte)
    avant = _etat(linge)
    champs = {"nom": "X"} if commande == "modifier" else {}
    reponses = []
    for modele_id, version in (
        (linge.modeles["linge"], 1),
        (linge.modeles["linge"], 7),
        ("inconnu", 1),
    ):
        erreur = await client.erreur(
            f"modele/{commande}", modele_id=modele_id, version=version, **champs
        )
        assert erreur["code"] == "unauthorized", (modele_id, version, erreur)
        reponses.append(erreur)
    assert reponses[0] == reponses[1] == reponses[2]
    assert _etat(linge) == avant


async def test_websocket_tablette_au_nom_de(linge: Kanban) -> None:
    """CA19 : l'écran partagé, même au nom d'un enfant, ne déclenche rien."""
    tablette = await linge.client("tablette")
    erreur = await tablette.erreur(
        "modele/appliquer", modele_id=linge.modeles["linge"], au_nom_de="enfant_1"
    )
    assert erreur["code"] == "unauthorized"
    assert erreur["message"] == MSG_MODELE


async def test_websocket_membre_archive(linge: Kanban) -> None:
    """CA19 : un parent dont le membre est archivé est en lecture seule."""
    await linge.manager.async_archiver_membre("parent_b")
    parent = await linge.client("parent")
    erreur = await parent.erreur("modele/appliquer", modele_id=linge.modeles["linge"])
    assert erreur["code"] == "unauthorized"
    assert "archivé" in erreur["message"]


async def test_admin_non_lie(linge: Kanban) -> None:
    """CA19 : un admin non lié déclenche, sans auteur."""
    admin = await linge.client("admin")
    resultat = await admin.ok("modele/appliquer", modele_id=linge.modeles["linge"])
    assert {t["cree_par"] for t in resultat["tickets"]} == {None}


@pytest.mark.parametrize(
    ("commande", "champs"),
    [
        ("ticket/creer", {"titre": "X", "projet": "maison"}),
        ("ticket/modifier", {"titre": "X"}),
    ],
)
async def test_modele_id_non_modifiable(
    linge: Kanban, commande: str, champs: dict[str, Any]
) -> None:
    """CA19 : ``modele_id`` est géré par l'intégration seule."""
    parent = await linge.client("parent_admin")
    if commande == "ticket/modifier":
        champs = {**champs, **linge.cible("e1")}
    erreur = await parent.erreur(commande, **champs, modele_id="m1")
    assert erreur["code"] == "invalid_format"


async def test_create_ticket_refuse_modele_id(linge: Kanban) -> None:
    """CA19 : l'action ``create_ticket`` ne connaît pas ``modele_id``."""
    with pytest.raises(Exception, match="modele_id"):
        await appeler_action(
            linge.hass, "create_ticket", titre="X", projet="maison", modele_id="m1"
        )


# ---------------------------------------------------------------------------
# Action et bouton, profil par profil
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("compte", ["parent_admin", "parent", "admin", None])
async def test_action_permise(linge: Kanban, compte: str | None) -> None:
    """CA19 : parent lié, admin non lié et système déclenchent."""
    await linge.hass.services.async_call(
        DOMAIN,
        "appliquer_modele",
        {"modele": linge.modeles["linge"]},
        blocking=True,
        context=await _contexte(linge, compte),
    )
    assert len([t for t in linge.manager.tickets() if t.modele_id]) == 2


@pytest.mark.parametrize(
    "compte", ["enfant_lie", "tablette", "invite", "supervisor", "archive"]
)
async def test_action_refusee(linge: Kanban, compte: str) -> None:
    """CA19 : l'action est refusée ; rien ne change."""
    contexte = await _contexte(linge, compte)
    avant = _etat(linge)
    with pytest.raises(ServiceValidationError):
        await linge.hass.services.async_call(
            DOMAIN,
            "appliquer_modele",
            {"modele": linge.modeles["linge"]},
            blocking=True,
            context=contexte,
        )
    assert _etat(linge) == avant


@pytest.mark.parametrize("compte", ["parent_admin", "admin", None])
async def test_bouton_permis(linge: Kanban, compte: str | None) -> None:
    """CA19 : appuyer sur le bouton, en parent ou par une automatisation."""
    await linge.hass.services.async_call(
        "button",
        "press",
        target={"entity_id": BOUTON},
        blocking=True,
        context=await _contexte(linge, compte),
    )
    tickets = [t for t in linge.manager.tickets() if t.modele_id]
    assert len(tickets) == 2
    assert {t.cree_par_systeme for t in tickets} == {compte is None}


@pytest.mark.parametrize(
    "compte", ["enfant_lie", "tablette", "invite", "supervisor", "archive"]
)
async def test_bouton_refuse(linge: Kanban, compte: str) -> None:
    """CA19 : l'appui est refusé ; aucun ticket créé."""
    contexte = await _contexte(linge, compte)
    avant = _etat(linge)
    with pytest.raises(ServiceValidationError):
        await linge.hass.services.async_call(
            "button",
            "press",
            target={"entity_id": BOUTON},
            blocking=True,
            context=contexte,
        )
    assert _etat(linge) == avant


async def test_enfant_coche_son_ticket(linge: Kanban) -> None:
    """CA19 : l'enfant coche dans ``todo`` le ticket né d'un modèle."""
    resultat = await linge.manager.async_appliquer_modele(linge.modeles["linge"])
    du_second = next(t for t in resultat.tickets if t.assignes == ("enfant_2",))
    await appeler_todo(
        linge.hass,
        "update_item",
        MAISON,
        linge.utilisateurs["enfant_lie"],
        item=du_second.id,
        status="completed",
    )
    assert linge.manager.ticket(du_second.id).statut == "fait"
