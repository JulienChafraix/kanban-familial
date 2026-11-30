"""Carte Lovelace : chargement automatique du chargeur (lot P3-c, CA1)."""

from __future__ import annotations

import hashlib
import logging
from pathlib import Path
import re
import shutil
from unittest.mock import Mock

from homeassistant.components import frontend
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
import pytest
from pytest_homeassistant.typing import ClientSessionGenerator

from custom_components.kanban_familial import panneau
from custom_components.kanban_familial.const import (
    FICHIER_CARTE,
    FICHIER_PANNEAU,
    URL_PANNEAU,
    URL_STATIQUE,
)

from .common import MockConfigEntry
from .conftest import recharger

DOSSIER = (
    Path(__file__).parent.parent / "custom_components" / "kanban_familial" / "frontend"
)
CHARGEUR = DOSSIER / FICHIER_CARTE
BUNDLE = DOSSIER / FICHIER_PANNEAU
MOTIF_URL = re.compile(
    r"^/kanban_familial_static/kanban-familial-carte\.js\?v=([0-9a-f]{12})&b=([0-9a-f]{12})$"
)


def _empreinte(chemin: Path) -> str:
    return hashlib.sha256(chemin.read_bytes()).hexdigest()[:12]


def _alertes(caplog: pytest.LogCaptureFixture) -> list[logging.LogRecord]:
    """Avertissements et erreurs de l'intégration (pas ceux du chargeur de HA)."""
    return [
        r
        for r in caplog.records
        if r.name.startswith("custom_components.kanban_familial")
        and r.levelname in ("ERROR", "WARNING")
    ]


def _modules(hass: HomeAssistant) -> tuple[frontend.UrlManager, Mock]:
    """Faux gestionnaire des modules du frontend, comme le crée frontend.async_setup."""
    sur_changement = Mock()
    gestionnaire = frontend.UrlManager(sur_changement, [])
    hass.data[frontend.DATA_EXTRA_MODULE_URL] = gestionnaire
    return gestionnaire, sur_changement


async def _charger(hass: HomeAssistant, entree: MockConfigEntry) -> None:
    entree.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    assert entree.state is ConfigEntryState.LOADED


async def test_url_du_chargeur(hass: HomeAssistant, entree: MockConfigEntry) -> None:
    """CA1 : une seule URL, v = empreinte du chargeur, b = v du panneau."""
    gestionnaire, sur_changement = _modules(hass)
    await _charger(hass, entree)

    assert len(gestionnaire.urls) == 1
    (url,) = gestionnaire.urls
    trouve = MOTIF_URL.match(url)
    assert trouve, url
    v, b = trouve.groups()
    assert v == _empreinte(CHARGEUR)
    assert b == _empreinte(BUNDLE)
    # Même fichier, même fonction : b est exactement le v du module du panneau.
    panel = hass.data[frontend.DATA_PANELS][URL_PANNEAU]
    assert panel.config["version"] == b
    assert panel.config["_panel_custom"]["module_url"].endswith(f"?v={b}")
    sur_changement.assert_called_once_with("added", url)


async def test_rechargements_sans_second_ajout(
    hass: HomeAssistant,
    entree: MockConfigEntry,
    caplog: pytest.LogCaptureFixture,
) -> None:
    """CA1 : recharger ou décharger l'entrée n'ajoute ni ne retire l'URL."""
    gestionnaire, sur_changement = _modules(hass)
    await _charger(hass, entree)
    urls = gestionnaire.urls

    await recharger(hass, entree)
    await recharger(hass, entree)
    assert await hass.config_entries.async_unload(entree.entry_id)
    await hass.async_block_till_done()

    assert gestionnaire.urls == urls
    assert sur_changement.call_count == 1
    assert not _alertes(caplog)


async def test_sans_frontend(
    hass: HomeAssistant,
    entree: MockConfigEntry,
    caplog: pytest.LogCaptureFixture,
) -> None:
    """CA1 : sans l'intégration frontend, aucune exception, rien d'ajouté."""
    assert frontend.DATA_EXTRA_MODULE_URL not in hass.data
    await _charger(hass, entree)
    assert frontend.async_panel_exists(hass, URL_PANNEAU)
    assert frontend.DATA_EXTRA_MODULE_URL not in hass.data
    assert await panneau.async_enregistrer_carte(hass) is False
    assert not _alertes(caplog)


@pytest.mark.parametrize("absent", [FICHIER_CARTE, FICHIER_PANNEAU])
async def test_fichier_absent(
    hass: HomeAssistant,
    entree: MockConfigEntry,
    caplog: pytest.LogCaptureFixture,
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
    absent: str,
) -> None:
    """CA1 : chargeur ou bundle absent : erreur au journal, entrée chargée."""
    for fichier in (FICHIER_CARTE, FICHIER_PANNEAU):
        if fichier != absent:
            shutil.copy(DOSSIER / fichier, tmp_path / fichier)
    monkeypatch.setattr(panneau, "DOSSIER_FRONTEND", tmp_path)
    gestionnaire, sur_changement = _modules(hass)
    await _charger(hass, entree)

    assert gestionnaire.urls == frozenset()
    sur_changement.assert_not_called()
    assert "Carte introuvable" in caplog.text
    assert [r.levelname for r in _alertes(caplog) if "Carte" in r.getMessage()] == [
        "ERROR"
    ]
    # Le panneau reste enregistré si son bundle est là.
    assert frontend.async_panel_exists(hass, URL_PANNEAU) is (absent == FICHIER_CARTE)


async def test_chargeur_servi(
    hass: HomeAssistant,
    entree: MockConfigEntry,
    hass_client_no_auth: ClientSessionGenerator,
) -> None:
    """CA1 : le chargeur est servi par la route statique, sans authentification."""
    gestionnaire, _ = _modules(hass)
    await _charger(hass, entree)
    (url,) = gestionnaire.urls
    assert url.startswith(f"{URL_STATIQUE}/{FICHIER_CARTE}?")

    client = await hass_client_no_auth()
    reponse = await client.get(url)
    assert reponse.status == 200
    assert reponse.content_type in ("text/javascript", "application/javascript")
    assert "max-age=2678400" in reponse.headers["Cache-Control"]
    assert "public" in reponse.headers["Cache-Control"]
    assert await reponse.read() == CHARGEUR.read_bytes()
