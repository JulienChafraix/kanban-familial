"""Panneau « Kanban » : enregistrement et fichiers statiques (lot P1-c)."""

from __future__ import annotations

import hashlib
from pathlib import Path
import re
from typing import Any

from homeassistant.components import frontend
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
import pytest
from pytest_homeassistant.typing import ClientSessionGenerator, WebSocketGenerator
from yarl import URL

from custom_components.kanban_familial import panneau
from custom_components.kanban_familial.const import (
    FICHIER_PANNEAU,
    URL_PANNEAU,
    URL_STATIQUE,
)

from .common import MockConfigEntry
from .conftest import recharger

BUNDLE = (
    Path(__file__).parent.parent
    / "custom_components"
    / "kanban_familial"
    / "frontend"
    / FICHIER_PANNEAU
)


def _empreinte_attendue() -> str:
    return hashlib.sha256(BUNDLE.read_bytes()).hexdigest()[:12]


def _panneau(hass: HomeAssistant) -> Any:
    return hass.data.get(frontend.DATA_PANELS, {}).get(URL_PANNEAU)


def test_modules_importables() -> None:
    """Étape 1 : frontend, panel_custom et StaticPathConfig existent dans HA."""
    from homeassistant.components import panel_custom
    from homeassistant.components.http import StaticPathConfig

    assert callable(panel_custom.async_register_panel)
    assert StaticPathConfig("/x", "y").cache_headers is True


async def test_panneau_enregistre(
    hass: HomeAssistant, entree_chargee: MockConfigEntry
) -> None:
    """CA1 : panneau visible de tous, module versionné par l'empreinte."""
    assert frontend.async_panel_exists(hass, URL_PANNEAU)
    panel = _panneau(hass)
    empreinte = _empreinte_attendue()
    assert panel.component_name == "custom"
    assert panel.sidebar_title == "Kanban"
    assert panel.sidebar_icon == "mdi:view-column"
    assert panel.require_admin is False
    config = panel.config
    assert config["version"] == empreinte
    assert config["_panel_custom"]["name"] == "kanban-familial-panel"
    assert config["_panel_custom"]["embed_iframe"] is False
    assert config["_panel_custom"]["module_url"] == (
        f"/kanban_familial_static/kanban-familial-panel.js?v={empreinte}"
    )
    assert len(empreinte) == 12
    assert all(c in "0123456789abcdef" for c in empreinte)


async def test_dechargement_et_rechargements(
    hass: HomeAssistant,
    entree_chargee: MockConfigEntry,
    caplog: pytest.LogCaptureFixture,
) -> None:
    """CA2 : retiré au déchargement, réenregistré au rechargement, sans erreur."""
    assert await hass.config_entries.async_unload(entree_chargee.entry_id)
    await hass.async_block_till_done()
    assert not frontend.async_panel_exists(hass, URL_PANNEAU)

    assert await hass.config_entries.async_setup(entree_chargee.entry_id)
    await hass.async_block_till_done()
    assert frontend.async_panel_exists(hass, URL_PANNEAU)

    # Deux rechargements de suite : la route statique n'est pas réenregistrée.
    await recharger(hass, entree_chargee)
    await recharger(hass, entree_chargee)
    assert frontend.async_panel_exists(hass, URL_PANNEAU)
    assert "Overwriting panel" not in caplog.text
    assert not [r for r in caplog.records if r.levelname in ("ERROR", "WARNING")]


async def test_retrait_puis_ajout_de_l_entree(
    hass: HomeAssistant, entree_chargee: MockConfigEntry
) -> None:
    """CA2 : supprimer puis rajouter l'entrée ne lève aucune erreur."""
    assert await hass.config_entries.async_remove(entree_chargee.entry_id)
    await hass.async_block_till_done()
    assert not frontend.async_panel_exists(hass, URL_PANNEAU)

    nouvelle = MockConfigEntry(domain="kanban_familial", title="Kanban", data={})
    nouvelle.add_to_hass(hass)
    assert await hass.config_entries.async_setup(nouvelle.entry_id)
    await hass.async_block_till_done()
    assert nouvelle.state is ConfigEntryState.LOADED
    assert frontend.async_panel_exists(hass, URL_PANNEAU)


async def test_panneau_existant_remplace(
    hass: HomeAssistant, entree_chargee: MockConfigEntry
) -> None:
    """Un panneau resté enregistré (déchargement raté) est remplacé sans erreur."""
    assert await panneau.async_enregistrer_panneau(hass)
    assert frontend.async_panel_exists(hass, URL_PANNEAU)


async def test_bundle_absent(
    hass: HomeAssistant,
    entree: MockConfigEntry,
    hass_ws_client: WebSocketGenerator,
    caplog: pytest.LogCaptureFixture,
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
) -> None:
    """CA2 : sans bundle, erreur journalisée, entrée chargée, API utilisable."""
    monkeypatch.setattr(panneau, "DOSSIER_FRONTEND", tmp_path)
    entree.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    assert entree.state is ConfigEntryState.LOADED
    assert not frontend.async_panel_exists(hass, URL_PANNEAU)
    assert "Panneau introuvable" in caplog.text
    assert any(r.levelname == "ERROR" for r in caplog.records)

    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "kanban_familial/tableau"})
    reponse = await client.receive_json()
    assert reponse["success"], reponse
    assert reponse["result"]["protocole"] == 1


async def test_fichiers_statiques(
    hass: HomeAssistant,
    entree_chargee: MockConfigEntry,
    hass_client_no_auth: ClientSessionGenerator,
) -> None:
    """CA3 : bundle servi sans authentification, avec un cache long."""
    client = await hass_client_no_auth()
    empreinte = _empreinte_attendue()
    reponse = await client.get(f"{URL_STATIQUE}/{FICHIER_PANNEAU}?v={empreinte}")
    assert reponse.status == 200
    assert reponse.content_type in ("text/javascript", "application/javascript")
    assert "max-age=2678400" in reponse.headers["Cache-Control"]
    assert "public" in reponse.headers["Cache-Control"]
    assert await reponse.read() == BUNDLE.read_bytes()

    inconnu = await client.get(f"{URL_STATIQUE}/inconnu.js")
    assert inconnu.status == 404


@pytest.mark.parametrize(
    "chemin",
    [
        "../manifest.json",
        "%2e%2e/manifest.json",
        "%2E%2E/manifest.json",
        "..%2fmanifest.json",
        "%2e%2e%2fmanifest.json",
        "..%5cmanifest.json",
    ],
)
async def test_fichiers_statiques_sans_traversee(
    hass: HomeAssistant,
    entree_chargee: MockConfigEntry,
    hass_client_no_auth: ClientSessionGenerator,
    chemin: str,
) -> None:
    """CA3 : aucun fichier hors du dossier du bundle n'est servi (relecture P1-c)."""
    client = await hass_client_no_auth()
    manifeste = (BUNDLE.parent.parent / "manifest.json").read_bytes()

    # URL construite d'un seul tenant avec encoded=True : ni yarl ni le client
    # ne la normalisent. (URL.join résoudrait « .. » avant l'envoi, et la
    # requête n'atteindrait jamais la route statique : relecture P1-c, tour 2.)
    def brute(suite: str) -> URL:
        return URL(f"{client.make_url('')}{URL_STATIQUE}/{suite}", encoded=True)

    # Témoin : la même construction d'URL atteint bien le dossier statique.
    temoin = await client.session.get(brute(FICHIER_PANNEAU))
    assert temoin.status == 200
    # Lire la réponse la libère : sinon la minuterie d'aiohttp survit au test
    # (« Lingering timer », vu en CI et sous Windows).
    await temoin.read()
    url = brute(chemin)
    # La séquence visée part bien telle quelle, sous la route statique.
    assert url.raw_path == f"{URL_STATIQUE}/{chemin}"
    reponse = await client.session.get(url)
    assert reponse.request_info.url.raw_path == f"{URL_STATIQUE}/{chemin}"
    assert reponse.status in (400, 403, 404), (chemin, reponse.status)
    assert await reponse.read() != manifeste


def test_bundle_autonome() -> None:
    """CA6, CA8 : un module ES unique, sans import ni requête hors de HA."""
    contenu = BUNDLE.read_text(encoding="utf-8")
    assert "customElements" in contenu
    assert "kanban-familial-panel" in contenu
    # Aucun import statique ou dynamique : Lit est embarqué.
    assert re.search(r"(^|[;\s])import\s*[\w{*\"'(]", contenu) is None
    assert re.search(r"\bimport\s*\(", contenu) is None
    assert "export{" in contenu.replace(" ", "")
    # Ni police, ni CDN, ni source map.
    for interdit in (
        "fonts.googleapis",
        "cdn.",
        "unpkg",
        "jsdelivr",
        "sourceMappingURL",
    ):
        assert interdit not in contenu, interdit
    # Construit sous Windows ou Linux : fins de ligne LF, aucun chemin absolu.
    assert "\r" not in contenu
    for chemin in ("developpement", "node_modules", "/home/", "/Users/", "\\Users\\"):
        assert chemin not in contenu, chemin


def test_licences_tiers() -> None:
    """CA8 : l'avis BSD-3-Clause de Lit accompagne le bundle.

    1.6.0 : l'avis Apache 2.0 de l'icône mdi:cog aussi, et l'avis de
    l'intégration la cite comme troisième élément tiers.
    """
    texte = (BUNDLE.parent / "LICENCES-TIERS.txt").read_text(encoding="utf-8")
    assert "BSD 3-Clause License" in texte
    assert "Copyright (c) 2017 Google LLC" in texte
    assert "lit 3.3.3" in texte
    assert "Apache License" in texte
    assert "mdi:cog" in texte
    integration = (BUNDLE.parent.parent / "LICENCES-TIERS.txt").read_text(
        encoding="utf-8"
    )
    assert "trois éléments tiers" in integration
    assert "mdi:cog" in integration
    assert "Apache 2.0" in integration


CHARGEUR = BUNDLE.parent / "kanban-familial-carte.js"


def test_chargeur_autonome() -> None:
    """P3-c, CA2 : chargeur léger, sans Lit, un seul import() vers le bundle."""
    brut = CHARGEUR.read_bytes()
    assert len(brut) < 10_000, len(brut)
    contenu = brut.decode("utf-8")
    assert "kanban-familial-card" in contenu
    assert "customCards" in contenu
    # Un seul import dynamique (le bundle du panneau), aucun import statique.
    assert len(re.findall(r"\bimport\s*\(", contenu)) == 1
    # (import{…}from"…", import"…", import * as …, import x from … ; pas
    # « importer », le nom de la fonction injectable.)
    statique = r"(^|[;\s}])import(\s*[{*\"']|\s+\w)"
    assert re.search(statique, contenu) is None
    # Aucune chaîne propre à Lit (Lit est dans le bundle, pas dans le chargeur).
    for lit in (
        "lit-html",
        "litElement",
        "_$lit",
        "reactiveElementVersions",
        "litHtmlVersions",
    ):
        assert lit not in contenu, lit
    # La seule URL absolue est celle de la documentation (window.customCards).
    urls = re.findall(r"https?://[^\s`'\"]+", contenu)
    assert urls == ["https://github.com/JulienChafraix/kanban-familial"], urls
    assert "sourceMappingURL" not in contenu
    assert "\r" not in contenu
    for chemin in ("developpement", "node_modules", "/home/", "/Users/", "\\Users\\"):
        assert chemin not in contenu, chemin


def test_bundle_definit_la_carte() -> None:
    """P3-c, CA2 : le bundle définit la carte que le chargeur attend, pas le mandataire."""
    contenu = BUNDLE.read_text(encoding="utf-8")
    assert "kf-carte-murale" in contenu
    # Et son éditeur visuel, créé par getConfigElement() du chargeur (CA10).
    assert "kanban-familial-card-editor" in contenu
    # Le mandataire kanban-familial-card n'est défini que par le chargeur.
    chargeur = CHARGEUR.read_text(encoding="utf-8")
    assert "kf-carte-murale" in chargeur
    assert 'define("kanban-familial-card"' not in contenu.replace("`", '"')
