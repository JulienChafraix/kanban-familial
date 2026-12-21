"""Lot P3-n : déclaration de l'API LLM et gestes proposés (CA1 à CA6, CA27, CA32)."""

from __future__ import annotations

import logging

from homeassistant.core import HomeAssistant
from homeassistant.helpers import llm
from homeassistant.setup import async_setup_component
import pytest

from custom_components.kanban_familial.assistants import gestes_proposes
from custom_components.kanban_familial.assistants.api import INVITE_ETEINT
from custom_components.kanban_familial.const import (
    DOMAIN,
    LLM_API_ID,
    PREFIXE_GESTE,
)
from custom_components.kanban_familial.models import ReglagesAssistants

from .aide_assistants import (
    GESTES_ECRITURE,
    GESTES_LECTURE,
    TOUS_LES_GESTES,
    allumer,
    contexte,
    instance,
    noms,
    refus,
    regler,
)
from .conftest import Kanban, recharger


def _declaree(hass: HomeAssistant) -> bool:
    return any(api.id == LLM_API_ID for api in llm.async_get_apis(hass))


async def test_absente_au_depart(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA1 : éteint après installation, l'API n'est pas déclarée."""
    reglages = kanban.manager.reglages_assistants()
    assert (reglages.actif, reglages.declaree) == (False, False)
    assert not _declaree(hass)


async def test_allumage_sans_redemarrage(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA2 : allumée, l'API apparaît tout de suite ; parents liés et admin non
    lié cochés ; « Lire et agir » ; étoiles éteintes."""
    reglages = await allumer(hass, kanban.manager)
    assert _declaree(hass)
    api = next(a for a in llm.async_get_apis(hass) if a.id == LLM_API_ID)
    assert api.name == "Kanban familial"
    assert api.requires_admin is False
    u = kanban.utilisateurs
    comptes = set(reglages.comptes)
    assert {u["parent_admin"].id, u["parent"].id, u["admin"].id} <= comptes
    # Ni enfant lié, ni écran partagé, ni lecteur, ni compte système.
    for nom in ("enfant_lie", "tablette", "invite", "supervisor"):
        assert u[nom].id not in comptes
    # Les autres cochés sont des administrateurs non liés (compte du banc HA).
    for ident in comptes - {u["parent_admin"].id, u["parent"].id}:
        user = await hass.auth.async_get_user(ident)
        assert user is not None
        assert user.is_admin
    assert reglages.mode.value == "agir"
    assert reglages.etoiles is False
    assert reglages.declaree is True


async def test_eteint_apres_allumage(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA3 : éteinte, l'API reste déclarée, vide, et un agent qui l'a cochée
    fonctionne encore, aussi après un redémarrage."""
    await allumer(hass, kanban.manager)
    await regler(hass, kanban.manager, actif=False)
    assert _declaree(hass)
    api = await instance(hass, kanban.utilisateurs["parent"])
    assert api.tools == []
    assert api.api_prompt == INVITE_ETEINT
    assert await refus(hass, kanban.utilisateurs["parent"], "taches") == (
        "assistant_eteint"
    )
    # Fusion avec l'API d'Assist, comme un agent qui a coché les deux.
    assert await async_setup_component(hass, "llm", {})
    fusion = await llm.async_get_api(
        hass, ["assist", LLM_API_ID], contexte(kanban.utilisateurs["parent_admin"])
    )
    assert all(not t.name.startswith(PREFIXE_GESTE) for t in fusion.tools)
    await recharger(hass, kanban.entree)
    assert _declaree(hass)
    assert kanban.manager.reglages_assistants().declaree


async def test_dechargement(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA4 : retirée au déchargement, revenue au rechargement."""
    await allumer(hass, kanban.manager)
    assert await hass.config_entries.async_unload(kanban.entree.entry_id)
    await hass.async_block_till_done()
    assert not _declaree(hass)
    assert await hass.config_entries.async_setup(kanban.entree.entry_id)
    await hass.async_block_till_done()
    assert _declaree(hass)


async def test_outil_garde_apres_dechargement(
    hass: HomeAssistant, kanban: Kanban
) -> None:
    """Un outil gardé par un agent après le déchargement répond « non chargé »."""
    await allumer(hass, kanban.manager)
    api = await instance(hass, kanban.utilisateurs["parent"])
    outil = next(t for t in api.tools if t.name.endswith("famille"))
    assert await hass.config_entries.async_unload(kanban.entree.entry_id)
    resultat = await outil.async_call(
        hass,
        llm.ToolInput(tool_name=outil.name, tool_args={}),
        contexte(kanban.utilisateurs["parent"]),
    )
    assert resultat.error
    assert resultat.data["code"] == "not_loaded"


async def test_lire_seulement(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA5 : « Lire seulement » : pas d'écriture proposée, appel direct refusé."""
    await allumer(hass, kanban.manager, mode="lire")
    proposes = await noms(hass, kanban.utilisateurs["parent"])
    assert set(proposes) == set(GESTES_LECTURE) - {"envies"}
    code = await refus(
        hass, kanban.utilisateurs["parent"], "creer", title="Acheter du pain"
    )
    assert code == "assistant_lecture_seule"


async def test_etoiles(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA6 et CA27 : 12 gestes sans étoiles, 13 avec ``envies``."""
    await allumer(hass, kanban.manager)
    sans = await noms(hass, kanban.utilisateurs["parent"])
    assert sans == [g for g in TOUS_LES_GESTES if g != "envies"]
    await regler(hass, kanban.manager, etoiles=True)
    avec = await noms(hass, kanban.utilisateurs["parent"])
    assert avec == list(GESTES_LECTURE + GESTES_ECRITURE)
    assert len(avec) == 13


@pytest.mark.parametrize(
    ("champs", "lecture_seule", "attendu"),
    [
        ({"actif": False}, False, 0),
        ({"actif": True}, False, 12),
        ({"actif": True, "etoiles": True}, False, 13),
        ({"actif": True, "mode": "lire"}, False, 5),
        ({"actif": True, "mode": "lire", "etoiles": True}, False, 6),
        ({"actif": True}, True, 5),
    ],
)
def test_gestes_proposes(
    champs: dict[str, object], lecture_seule: bool, attendu: int
) -> None:
    """Nombre de gestes montré dans le bloc des Paramètres."""
    reglages = ReglagesAssistants.from_dict(champs)
    assert gestes_proposes(reglages, lecture_seule=lecture_seule) == attendu


async def test_forme_des_gestes(
    hass: HomeAssistant, kanban: Kanban, caplog: pytest.LogCaptureFixture
) -> None:
    """CA32 : nom préfixé, titre, description, intégration, annotations ; et
    aucun avertissement de dépréciation de HA."""
    caplog.set_level(logging.WARNING)
    await allumer(hass, kanban.manager, etoiles=True)
    api = await instance(hass, kanban.utilisateurs["parent"])
    for outil in api.tools:
        court = outil.name.removeprefix(PREFIXE_GESTE)
        assert outil.name == f"{PREFIXE_GESTE}{court}"
        assert outil.integration == DOMAIN
        assert outil.title
        assert outil.description
        assert outil.description.isascii()
        lecture = court in GESTES_LECTURE
        assert outil.annotations.read_only is lecture
        assert outil.annotations.idempotent is lecture
        assert outil.annotations.open_world is False
        assert outil.annotations.destructive is (court == "archiver")
        # Les paramètres sont en anglais (ASCII).
        assert all(str(cle).isascii() for cle in outil.parameters.schema)
    resultat = await api.async_call_tool(
        llm.ToolInput(tool_name=f"{PREFIXE_GESTE}famille", tool_args={})
    )
    assert isinstance(resultat, llm.ToolResult)
    assert not resultat.error
    assert "deprecated" not in caplog.text.lower()


async def test_satellite(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA26 : sans compte, seul ``creer`` réduit, en « Lire et agir »."""
    await allumer(hass, kanban.manager)
    api = await instance(hass, None)
    assert [t.name for t in api.tools] == [f"{PREFIXE_GESTE}creer"]
    assert set(map(str, api.tools[0].parameters.schema)) == {
        "title",
        "project",
        "description",
        "confirm",
    }
    await regler(hass, kanban.manager, mode="lire")
    assert (await instance(hass, None)).tools == []


async def test_aucun_geste_interdit(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA27 : exactement les 13 noms du catalogue, rien pour supprimer ni gérer."""
    await allumer(hass, kanban.manager, etoiles=True)
    proposes = set(await noms(hass, kanban.utilisateurs["parent_admin"]))
    assert proposes == set(TOUS_LES_GESTES)
    for interdit in ("supprimer", "membre", "groupe", "projet", "reglage", "modele"):
        assert not any(interdit in nom for nom in proposes)


async def test_api_deja_prise(
    hass: HomeAssistant, kanban: Kanban, caplog: pytest.LogCaptureFixture
) -> None:
    """Une API de même identifiant existe déjà : on ne la remplace pas."""

    class Autre(llm.API):
        async def async_get_api_instance(
            self, llm_context: llm.LLMContext
        ) -> llm.APIInstance:  # pragma: no cover - jamais appelée
            raise NotImplementedError

    retrait = llm.async_register_api(
        hass, Autre(hass=hass, id=LLM_API_ID, name="Autre")
    )
    await allumer(hass, kanban.manager)
    assert "existe déjà" in caplog.text
    retrait()
