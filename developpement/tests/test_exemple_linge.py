"""L'exemple « Kanban – étendre le linge » de la conception (lot P2-b) : CA10.

L'automatisation est lue telle quelle dans ``conception/conception.html``
(section 9), puis chargée par l'intégration ``automation`` de HA. Le capteur
du lave-linge est simulé.
"""

from __future__ import annotations

import html
from pathlib import Path
import re
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant
from homeassistant.setup import async_setup_component
from pytest_homeassistant.common import async_capture_events
import yaml

from custom_components.kanban_familial.const import EVENEMENT_CREE

from .conftest import Kanban, Telephones

CONCEPTION = Path(__file__).parents[2] / "conception" / "conception.html"


def automatisation_de_la_conception() -> list[dict[str, Any]]:
    """Le bloc YAML de la section 9, sans balises ni commentaires HTML."""
    texte = CONCEPTION.read_text("utf-8")
    section = texte[texte.index('id="automatisations"') :]
    bloc = re.search(r"<pre><code>(.*?)</code></pre>", section, re.S)
    assert bloc is not None
    source = html.unescape(re.sub(r"<[^>]+>", "", bloc.group(1)))
    assert "kanban_familial.create_ticket" in source
    return yaml.safe_load(source)["automation"]


async def test_etendre_le_linge(
    hass: HomeAssistant,
    kanban: Kanban,
    telephones: Telephones,
    freezer: FrozenDateTimeFactory,
) -> None:
    """CA10 : le lave-linge a fini, un ticket pour le groupe Enfants."""
    await hass.config.async_set_time_zone("Europe/Paris")
    freezer.move_to("2026-11-30T17:00:00+00:00")  # 18:00 à Paris
    hass.states.async_set("sensor.lave_linge_etat", "lavage")
    automatisations = automatisation_de_la_conception()
    assert automatisations[0]["alias"] == "Kanban – étendre le linge"
    assert await async_setup_component(
        hass, "automation", {"automation": automatisations}
    )
    await hass.async_block_till_done()
    creations = async_capture_events(hass, EVENEMENT_CREE)
    avant = {t.id for t in kanban.manager.tickets()}

    hass.states.async_set("sensor.lave_linge_etat", "termine")
    await hass.async_block_till_done(wait_background_tasks=True)

    nouveaux = [t for t in kanban.manager.tickets() if t.id not in avant]
    assert len(nouveaux) == 1
    ticket = nouveaux[0]
    assert ticket.titre == "Étendre le linge"
    assert (ticket.statut, ticket.projet, ticket.groupe) == (
        "a_faire",
        "quotidien",
        "enfants",
    )
    assert ticket.assignes == ()
    assert ticket.echeance.as_dict() == {"date": "2026-11-30", "heure": None}
    assert (ticket.cree_par, ticket.cree_par_systeme) == (None, True)

    assert len(creations) == 1
    donnees = creations[0].data
    assert donnees["ticket_id"] == ticket.id
    assert donnees["acteur"] == {
        "membre_id": None,
        "profil": "parent",
        "systeme": True,
        "ecran_partage": False,
    }
    assert creations[0].context.user_id is None
    # Aucun parent n'est notifié : le ticket est pour les enfants.
    assert telephones.tous() == []

    # Une automatisation se redéclenche à chaque passage : un second ticket.
    hass.states.async_set("sensor.lave_linge_etat", "lavage")
    hass.states.async_set("sensor.lave_linge_etat", "termine")
    await hass.async_block_till_done(wait_background_tasks=True)
    assert len([t for t in kanban.manager.tickets() if t.id not in avant]) == 2
