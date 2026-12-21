"""Outils des tests des assistants (lot P3-n)."""

from __future__ import annotations

from typing import Any

from homeassistant.auth.models import User
from homeassistant.core import Context, HomeAssistant
from homeassistant.helpers import llm

from custom_components.kanban_familial.assistants.ecriture import (
    GESTES_ECRITURE as CLASSES_ECRITURE,
)
from custom_components.kanban_familial.assistants.lecture import (
    GESTES_LECTURE as CLASSES_LECTURE,
)
from custom_components.kanban_familial.const import LLM_API_ID, PREFIXE_GESTE
from custom_components.kanban_familial.droits import comptes_candidats
from custom_components.kanban_familial.manager import KanbanManager

GESTES_LECTURE = ("mes_taches", "taches", "chercher", "tache", "famille", "envies")
GESTES_ECRITURE = (
    "creer",
    "deplacer",
    "prendre",
    "assigner",
    "modifier",
    "noter",
    "archiver",
)
TOUS_LES_GESTES = GESTES_LECTURE + GESTES_ECRITURE


async def candidats(hass: HomeAssistant, manager: KanbanManager) -> list[str]:
    """Comptes candidats, comme le calcule la commande ``assistants/modifier``."""
    ecrans = list(
        manager.hass.config_entries.async_entries("kanban_familial")[0].options.get(
            "ecrans_partages", []
        )
    )
    return [
        c.utilisateur_id
        for c in comptes_candidats(manager, ecrans, await hass.auth.async_get_users())
    ]


async def allumer(hass: HomeAssistant, manager: KanbanManager, **champs: Any) -> Any:
    """Allume les assistants (premier allumage : tous les candidats cochés)."""
    return await manager.async_modifier_assistants(
        manager.reglages_assistants().version,
        candidats=await candidats(hass, manager),
        **{"actif": True, **champs},
    )


async def regler(hass: HomeAssistant, manager: KanbanManager, **champs: Any) -> Any:
    """Change le réglage des assistants."""
    return await manager.async_modifier_assistants(
        manager.reglages_assistants().version,
        candidats=await candidats(hass, manager),
        **champs,
    )


def contexte(
    user: User | None,
    *,
    plateforme: str = "conversation",
    langue: str | None = "fr",
    agent: str | None = "conversation.test",
) -> llm.LLMContext:
    """Contexte LLM d'un appel (``user`` None : satellite sans compte)."""
    return llm.LLMContext(
        platform=plateforme,
        context=Context(user_id=None if user is None else user.id),
        language=langue,
        assistant="conversation",
        device_id=None,
        agent_id=agent,
    )


async def instance(
    hass: HomeAssistant, user: User | None, **options: Any
) -> llm.APIInstance:
    """Instance de l'API pour ``user``."""
    return await llm.async_get_api(hass, LLM_API_ID, contexte(user, **options))


async def noms(hass: HomeAssistant, user: User | None, **options: Any) -> list[str]:
    """Noms courts des gestes proposés à ``user``."""
    api = await instance(hass, user, **options)
    return [t.name.removeprefix(PREFIXE_GESTE) for t in api.tools]


async def appeler(
    hass: HomeAssistant,
    user: User | None,
    geste: str,
    *,
    options: dict[str, Any] | None = None,
    **args: Any,
) -> llm.ToolResult:
    """Appelle un geste par l'outil de l'API (comme un agent ou le MCP).

    L'outil est pris tel quel, même s'il n'est pas proposé à ``user`` (outil
    gardé d'un tour précédent) : le geste doit refuser lui-même.
    """

    api = llm.async_get_apis(hass)
    kanban = next(a for a in api if a.id == LLM_API_ID)
    classe = next(c for c in (*CLASSES_LECTURE, *CLASSES_ECRITURE) if c.nom == geste)
    outil = classe(kanban)
    return await outil.async_call(
        hass,
        llm.ToolInput(tool_name=outil.name, tool_args=args),
        contexte(user, **(options or {})),
    )


async def ok(hass: HomeAssistant, user: User | None, geste: str, **args: Any) -> Any:
    """Appel réussi : ses données."""
    resultat = await appeler(hass, user, geste, **args)
    assert not resultat.error, resultat.data
    return resultat.data


async def refus(hass: HomeAssistant, user: User | None, geste: str, **args: Any) -> str:
    """Appel refusé : son code."""
    resultat = await appeler(hass, user, geste, **args)
    assert resultat.error, resultat.data
    return resultat.data["code"]
