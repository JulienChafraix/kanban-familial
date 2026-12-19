"""Droits de la limite d'envies, et voies hors compte (lot P3-k) : CA5, CA8."""

from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial.const import SERVICES
from custom_components.kanban_familial.droits import limites_envies_visibles

from .common import HORLOGE_FIXE, appeler_action, appeler_todo, donner_etoiles
from .conftest import Kanban
from .test_envies_proposees_droits import ACTEURS

pytestmark = [pytest.mark.usefixtures("langue_fr"), HORLOGE_FIXE]

CLE = "limite_envies_jour"


@pytest.mark.parametrize("nom", list(ACTEURS))
def test_limites_visibles(nom: str) -> None:
    """CA19 : parents, administrateurs et système seulement."""
    attendu = nom in ("parent", "admin_non_lie", "systeme")
    assert limites_envies_visibles(ACTEURS[nom]) is attendu


@pytest.mark.parametrize(
    ("compte", "extra"),
    [
        ("enfant_lie", {}),
        ("tablette", {}),
        ("tablette", {"au_nom_de": "enfant_1"}),
        # Un parent choisi sur la tablette n'en a pas les droits.
        ("tablette", {"au_nom_de": "parent_a"}),
        ("invite", {}),
        ("supervisor", {}),
    ],
)
async def test_non_parents_refuses(
    kanban: Kanban, compte: str, extra: dict[str, Any]
) -> None:
    """CA5 : ni le réglage de la famille, ni celui d'un enfant."""
    client = await kanban.client(compte)
    avant = kanban.manager._serialiser()
    for commande, champs in (
        ("reglages/modifier", {CLE: "aucune"}),
        ("membre/modifier", {"membre_id": "enfant_2", CLE: "aucune"}),
        ("membre/modifier", {"membre_id": "enfant_2", CLE: 10}),
    ):
        erreur = await client.erreur(commande, **champs, **extra)
        assert erreur["code"] == "unauthorized", (commande, erreur)
    assert kanban.manager._serialiser() == avant


async def test_membre_archive_refuse(kanban: Kanban) -> None:
    """CA5 : le compte d'un membre archivé est en lecture seule."""
    await kanban.manager.async_archiver_membre("parent_b")
    client = await kanban.client("parent")
    for commande, champs in (
        ("reglages/modifier", {CLE: 2}),
        ("membre/modifier", {"membre_id": "enfant_2", CLE: 2}),
    ):
        assert (await client.erreur(commande, **champs))["code"] == "unauthorized"
    membres = (await client.ok("tableau"))["membres"]
    assert all(CLE not in m for m in membres)


@pytest.mark.parametrize("compte", ["parent_admin", "parent", "admin"])
async def test_parents_permis(kanban: Kanban, compte: str) -> None:
    """CA5 : parent lié ou administrateur non lié."""
    client = await kanban.client(compte)
    await client.ok("reglages/modifier", **{CLE: 3})
    await client.ok("membre/modifier", membre_id="enfant_2", **{CLE: 1})
    assert kanban.manager.reglages().limite_envies_jour == 3
    assert kanban.manager.membre("enfant_2").limite_envies_jour == 1


async def test_ni_action_ni_entite_ne_l_expose(
    hass: HomeAssistant, kanban: Kanban
) -> None:
    """CA5 : aucun état ni attribut d'entité ; aucune action ne porte le champ."""
    await kanban.manager.async_modifier_reglages(**{CLE: 7})
    await hass.async_block_till_done()
    for etat in hass.states.async_all():
        assert CLE not in str(etat.as_dict()), etat.entity_id
    for service in SERVICES:
        schema = hass.services.async_services()["kanban_familial"][service].schema
        assert CLE not in str(schema), service


async def test_les_autres_voies_ne_comptent_pas(
    hass: HomeAssistant, kanban: Kanban
) -> None:
    """CA8 : idée gratuite, ``create_ticket``, liste ``todo`` et modèle de
    tâche, limite atteinte : permis, et le compte ne bouge pas."""
    manager = kanban.manager
    await donner_etoiles(manager, "enfant_1", 20)
    await manager.async_modifier_reglages(**{CLE: 1})
    await manager.async_proposer_envie("enfant_1", "Une glace", "🍦", "quotidien")
    nb = len(manager.tickets())

    tablette = await kanban.client("tablette")
    await tablette.ok(
        "ticket/creer",
        titre="Une cabane",
        projet="quotidien",
        statut="idee",
        picto="🏠",
        assignes=["enfant_1"],
        au_nom_de="enfant_1",
    )
    await appeler_action(
        hass,
        "create_ticket",
        titre="Une idée",
        projet="quotidien",
        statut="idee",
        assignes=["enfant_1"],
    )
    await appeler_todo(hass, "add_item", "todo.kanban_maison", item="Ranger le sac")
    modele = await manager.async_creer_modele(
        nom="Sac de sport",
        contenu={"titre": "Préparer le sac", "projet": "quotidien"},
        pour="chacun",
        membres=["enfant_1"],
    )
    await manager.async_appliquer_modele(modele.id)

    assert len(manager.tickets()) == nb + 4
    envies = manager.compte_etoiles("enfant_1").envies_jour
    assert (envies.faites, envies.limite) == (1, 1)
