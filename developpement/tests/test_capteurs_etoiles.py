"""Capteur ``sensor.kanban_<enfant>_etoiles_semaine`` (lot P3-b, 3.7) : CA15."""

from __future__ import annotations

from datetime import UTC, datetime

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from pytest_homeassistant.common import async_fire_time_changed

from custom_components.kanban_familial.manager import KanbanManager

from .conftest import Kanban


def _etat(hass: HomeAssistant, entity_id: str) -> tuple[str, dict]:
    etat = hass.states.get(entity_id)
    assert etat is not None, entity_id
    return etat.state, dict(etat.attributes)


def _absent(hass: HomeAssistant, entity_id: str) -> bool:
    return (
        hass.states.get(entity_id) is None
        and er.async_get(hass).async_get(entity_id) is None
    )


ENFANT_1 = "sensor.kanban_enfant_1_etoiles_semaine"


async def test_un_capteur_par_enfant_actif(kanban: Kanban) -> None:
    """CA15 : entity_id, unique_id, clé de traduction, measurement, sans unité ;
    rien pour un parent."""
    hass = kanban.hass
    registre = er.async_get(hass)
    for enfant in ("enfant_1", "enfant_2"):
        entity_id = f"sensor.kanban_{enfant}_etoiles_semaine"
        entree = registre.async_get(entity_id)
        assert entree is not None, entity_id
        assert entree.unique_id == f"membre_{enfant}_etoiles_semaine"
        assert entree.translation_key == "etoiles_semaine"
        etat, attributs = _etat(hass, entity_id)
        assert etat == "0"
        assert attributs["state_class"] == "measurement"
        assert attributs["membre_id"] == enfant
        assert "unit_of_measurement" not in attributs
        # Pas de solde en attribut : la tirelire reste dans le panneau.
        assert set(attributs) - {"friendly_name", "icon", "state_class"} == {
            "membre_id",
            # P3-g : étoiles qui attendent la vérification d'un parent.
            "en_attente",
        }
        assert attributs["en_attente"] == 0
    for parent in ("parent_a", "parent_b"):
        assert _absent(hass, f"sensor.kanban_{parent}_etoiles_semaine")


async def test_nom_traduit(kanban: Kanban) -> None:
    """CA15 : nom traduit avec le prénom (HA en anglais dans les tests) ; il
    suit un changement de prénom."""
    hass = kanban.hass
    assert (
        _etat(hass, ENFANT_1)[1]["friendly_name"] == "Kanban Enfant 1's stars this week"
    )
    await kanban.manager.async_modifier_membre("enfant_1", prenom="Enfant Un")
    await hass.async_block_till_done()
    assert (
        _etat(hass, ENFANT_1)[1]["friendly_name"]
        == "Kanban Enfant Un's stars this week"
    )


async def test_suit_gains_et_retraits(kanban: Kanban) -> None:
    """CA15 : +1 au gain, -1 au retrait ; les corrections ne comptent pas."""
    hass = kanban.hass
    manager: KanbanManager = kanban.manager
    e1 = kanban.tickets["e1"]
    await manager.async_modifier_ticket(e1, statut="fait")
    assert _etat(hass, ENFANT_1)[0] == "1"
    await manager.async_corriger_etoiles("enfant_1", 5, par="parent_a")
    assert _etat(hass, ENFANT_1)[0] == "1"
    await manager.async_modifier_ticket(e1, statut="en_cours")
    assert _etat(hass, ENFANT_1)[0] == "0"
    assert _etat(hass, "sensor.kanban_enfant_2_etoiles_semaine")[0] == "0"


async def test_remise_a_zero_le_lundi(
    kanban: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """CA15 : revient à 0 le lundi à 0 h, heure locale de HA."""
    hass = kanban.hass
    await hass.config.async_update(time_zone="Europe/Paris")
    freezer.move_to(datetime(2026, 12, 6, 20, 0, tzinfo=UTC))  # dimanche 21 h
    await kanban.manager.async_modifier_ticket(kanban.tickets["e1"], statut="fait")
    assert _etat(hass, ENFANT_1)[0] == "1"
    instant = datetime(2026, 12, 6, 22, 59, tzinfo=UTC)  # dimanche 23:59
    freezer.move_to(instant)
    async_fire_time_changed(hass, instant)
    await hass.async_block_till_done()
    assert _etat(hass, ENFANT_1)[0] == "1"
    instant = datetime(2026, 12, 6, 23, 0, tzinfo=UTC)  # lundi 0 h
    freezer.move_to(instant)
    async_fire_time_changed(hass, instant)
    await hass.async_block_till_done()
    assert _etat(hass, ENFANT_1)[0] == "0"


async def test_archive_ou_passe_parent(kanban: Kanban) -> None:
    """CA15 : l'entité disparaît quand l'enfant est archivé ou passe parent, et
    revient à la réactivation."""
    hass = kanban.hass
    manager: KanbanManager = kanban.manager
    capteur = "sensor.kanban_enfant_2_etoiles_semaine"
    await manager.async_modifier_membre("enfant_2", role="parent")
    await hass.async_block_till_done()
    assert _absent(hass, capteur)
    await manager.async_modifier_membre("enfant_2", role="enfant")
    await hass.async_block_till_done()
    assert _etat(hass, capteur)[0] == "0"
    # Enfant 3, sans ticket : archivé puis réactivé.
    await manager.async_creer_membre("Enfant 3", "enfant", "#123456")
    await hass.async_block_till_done()
    capteur = "sensor.kanban_enfant_3_etoiles_semaine"
    assert _etat(hass, capteur)[0] == "0"
    await manager.async_archiver_membre("enfant_3")
    await hass.async_block_till_done()
    assert _absent(hass, capteur)
    await manager.async_archiver_membre("enfant_3", archive=False)
    await hass.async_block_till_done()
    assert _etat(hass, capteur)[0] == "0"
