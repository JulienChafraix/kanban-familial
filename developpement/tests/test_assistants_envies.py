"""Lot P3-n, constat B1 de la relecture : les envies et les assistants.

Une envie est un ticket d'Idées avec un champ ``envie`` : la sortir d'Idées
débite les étoiles réservées, l'archiver les rend. Les assistants ne la
lisent que si « Étoiles et envies » est partagé, et n'y touchent jamais :
chaque geste d'écriture est refusé (``conflict``) dès l'aperçu.
"""

from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial.const import EtatEnvie, Statut
from custom_components.kanban_familial.models import Ticket

from .aide_assistants import allumer, appeler, ok, refus, regler
from .common import disponible, donner_etoiles, reserve
from .conftest import Kanban

pytestmark = pytest.mark.usefixtures("langue_fr")

ECRITURES: tuple[tuple[str, dict[str, Any]], ...] = (
    ("deplacer", {"column": "todo"}),
    ("deplacer", {"column": "done"}),
    ("prendre", {}),
    ("assigner", {"for": ["Enfant 2"]}),
    ("modifier", {"title": "Autre chose"}),
    ("noter", {"note": "vu"}),
    ("archiver", {}),
)


@pytest.fixture
async def envie(hass: HomeAssistant, kanban: Kanban) -> Ticket:
    """Assistants allumés, une envie réservée par Enfant 1."""
    await allumer(hass, kanban.manager)
    await donner_etoiles(kanban.manager, "enfant_1", 5)
    ticket, _ = await kanban.manager.async_proposer_envie(
        "enfant_1", "Choisir le film", "🎬", "maison"
    )
    return ticket


def _ids(donnees: dict[str, Any]) -> list[str]:
    return [t["ticket"] for t in donnees["taches"]]


async def test_lectures_sans_envie_quand_eteint(
    hass: HomeAssistant, kanban: Kanban, envie: Ticket
) -> None:
    """Éteint : l'envie n'apparaît dans aucune lecture, ni dans les totaux."""
    parent = kanban.utilisateurs["parent"]
    idees = await ok(hass, parent, "taches", column="idea")
    assert envie.id not in _ids(idees)
    enfant = await ok(hass, parent, "taches", member="Enfant 1", column="idea")
    assert envie.id not in _ids(enfant)
    sans = enfant["total"]
    trouve = await ok(hass, parent, "chercher", text="film", include_done=True)
    assert (trouve["taches"], trouve["total"]) == ([], 0)
    assert await refus(hass, parent, "tache", ticket=envie.id) == "not_found"
    # Allumé : la même envie se lit.
    await regler(hass, kanban.manager, etoiles=True)
    enfant = await ok(hass, parent, "taches", member="Enfant 1", column="idea")
    assert envie.id in _ids(enfant)
    assert enfant["total"] == sans + 1
    trouve = await ok(hass, parent, "chercher", text="film")
    assert _ids(trouve) == [envie.id]
    fiche = await ok(hass, parent, "tache", ticket=envie.id)
    assert fiche["tache"]["texte_libre"]["titre"] == "Choisir le film"


@pytest.mark.parametrize("etoiles", [False, True])
@pytest.mark.parametrize(("geste", "args"), ECRITURES)
async def test_ecritures_refusees(
    hass: HomeAssistant,
    kanban: Kanban,
    envie: Ticket,
    etoiles: bool,
    geste: str,
    args: dict[str, Any],
) -> None:
    """Quel que soit le réglage : refus poli dès l'aperçu, et à la
    confirmation ; ni étoile débitée ou rendue, ni ticket changé."""
    manager = kanban.manager
    if etoiles:
        await regler(hass, manager, etoiles=True)
    parent = kanban.utilisateurs["parent"]
    avant = (disponible(manager, "enfant_1"), reserve(manager, "enfant_1"))
    assert envie.envie is not None
    assert avant == (5 - envie.envie.prix, envie.envie.prix)
    apercu = await appeler(hass, parent, geste, ticket=envie.id, **args)
    assert apercu.error
    assert apercu.data == {
        "code": "conflict",
        "message": (
            "Une envie se traite dans le panneau du Kanban : "
            "l'assistant n'y touche pas."
        ),
    }
    assert (
        await refus(
            hass,
            parent,
            geste,
            ticket=envie.id,
            **args,
            **({} if geste in ("noter", "archiver") else {"version": envie.version}),
            confirm=True,
        )
        == "conflict"
    )
    ticket = manager.ticket(envie.id)
    assert ticket == envie
    assert ticket.envie is not None
    assert ticket.envie.etat == EtatEnvie.RESERVEE
    assert (disponible(manager, "enfant_1"), reserve(manager, "enfant_1")) == avant
    assert manager.journal_assistants()[0].code == "conflict"


async def test_refus_en_anglais(
    hass: HomeAssistant, kanban: Kanban, envie: Ticket
) -> None:
    """Le refus suit la langue du Kanban."""
    await kanban.manager.async_modifier_reglages(langue="en")
    resultat = await appeler(
        hass, kanban.utilisateurs["parent"], "deplacer", ticket=envie.id, column="done"
    )
    assert resultat.data["message"].startswith("A wish is handled in the Kanban panel")


async def test_archiver_par_lot_sans_les_envies(
    hass: HomeAssistant, kanban: Kanban, envie: Ticket
) -> None:
    """Le lot des tâches faites laisse les envies (même accordées et faites)
    au panneau : ni dans l'aperçu, ni dans l'archivage."""
    manager = kanban.manager
    await regler(hass, manager, etoiles=True)
    accordee = await manager.async_modifier_ticket(envie.id, statut=Statut.FAIT.value)
    assert accordee.envie is not None
    etoiles = (disponible(manager, "enfant_1"), reserve(manager, "enfant_1"))
    parent = kanban.utilisateurs["parent"]
    apercu = await ok(hass, parent, "archiver", done_since_days=0)
    assert envie.id not in [t["ticket"] for t in apercu["taches"]]
    assert apercu["nombre"] == 1
    fait = await ok(
        hass,
        parent,
        "archiver",
        done_since_days=0,
        fingerprint=apercu["empreinte"],
        confirm=True,
    )
    assert fait["nombre"] == 1
    assert manager.ticket(envie.id).archive_le is None
    assert (disponible(manager, "enfant_1"), reserve(manager, "enfant_1")) == etoiles
