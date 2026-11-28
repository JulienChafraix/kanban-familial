"""Tests du config flow (CA2, CA3)."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from homeassistant.config_entries import SOURCE_USER
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType

from .common import DOMAIN, MockConfigEntry

TRADUCTIONS = (
    Path(__file__).parent.parent
    / "custom_components"
    / "kanban_familial"
    / "translations"
)


async def test_flux_utilisateur_cree_une_entree(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA2 : une étape de confirmation sans champ, puis une entrée sans données."""
    resultat = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": SOURCE_USER}
    )
    assert resultat["type"] is FlowResultType.FORM
    assert resultat["step_id"] == "user"
    assert resultat["data_schema"] is None or not resultat["data_schema"].schema

    resultat = await hass.config_entries.flow.async_configure(resultat["flow_id"], {})
    await hass.async_block_till_done()
    assert resultat["type"] is FlowResultType.CREATE_ENTRY
    assert resultat["title"] == "Kanban familial"
    assert resultat["data"] == {}
    assert len(hass.config_entries.async_entries(DOMAIN)) == 1


async def test_une_seule_instance(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """CA3 : un deuxième flux est interrompu avec single_instance_allowed."""
    MockConfigEntry(domain=DOMAIN, data={}).add_to_hass(hass)

    resultat = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": SOURCE_USER}
    )
    assert resultat["type"] is FlowResultType.ABORT
    assert resultat["reason"] == "single_instance_allowed"
    assert len(hass.config_entries.async_entries(DOMAIN)) == 1


def _cles(arbre: dict[str, Any], prefixe: str = "") -> set[str]:
    cles: set[str] = set()
    for cle, valeur in arbre.items():
        chemin = f"{prefixe}{cle}"
        if isinstance(valeur, dict):
            cles |= _cles(valeur, f"{chemin}.")
        else:
            assert isinstance(valeur, str) and valeur.strip(), chemin
            assert "[%key:" not in valeur, chemin
            cles.add(chemin)
    return cles


def test_traductions() -> None:
    """CA2 (P1-a), CA3 (P1-b) : mêmes clés en anglais et en français.

    La section options (flux d'options des écrans partagés) est comprise.
    """
    en = json.loads((TRADUCTIONS / "en.json").read_text(encoding="utf-8"))
    fr = json.loads((TRADUCTIONS / "fr.json").read_text(encoding="utf-8"))
    cles_en = _cles(en)
    assert cles_en == _cles(fr)
    assert {
        "config.step.user.title",
        "config.step.user.description",
        "config.abort.single_instance_allowed",
        "options.step.init.title",
        "options.step.init.description",
        "options.step.init.data.ecrans_partages",
        "options.step.init.data_description.ecrans_partages",
    } <= cles_en
