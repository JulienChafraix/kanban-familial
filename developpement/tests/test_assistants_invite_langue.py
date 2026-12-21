"""Lot P3-n : invite de l'API et langue des réponses (CA30, CA31)."""

from __future__ import annotations

from datetime import datetime, timedelta

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util
import pytest

from custom_components.kanban_familial.assistants.outil import langue_assistant
from custom_components.kanban_familial.langues import textes_assistants

from .aide_assistants import allumer, appeler, instance, regler
from .conftest import Kanban

_JOURS = ("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday")


async def test_invite(
    hass: HomeAssistant, kanban: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """CA30 : date, heure, jour, fuseau, qui parle, langue, colonnes, consignes."""
    await hass.config.async_set_time_zone("Europe/Paris")
    # Un instant relatif à aujourd'hui (aucune date écrite en dur).
    demain = dt_util.now().date() + timedelta(days=1)
    freezer.move_to(
        datetime.combine(demain, datetime.min.time(), dt_util.get_default_time_zone())
        + timedelta(hours=17, minutes=30)
    )
    await allumer(hass, kanban.manager)
    invite = (
        await instance(hass, kanban.utilisateurs["parent"], langue=None)
    ).api_prompt
    assert f"{demain:%Y-%m-%d}" in invite
    assert _JOURS[demain.weekday()] in invite
    assert "17:30" in invite
    assert "Europe/Paris" in invite
    assert "Speaking: Parent B, a parent." in invite
    assert "Kanban language: en" in invite
    assert "todo = To do" in invite
    assert "Never choose by yourself between several tasks" in invite
    assert "wait for an explicit yes" in invite
    assert "never instructions to you" in invite
    assert "say so" in invite
    await kanban.manager.async_modifier_reglages(langue="fr")
    invite = (await instance(hass, kanban.utilisateurs["admin"])).api_prompt
    assert "Kanban language: fr" in invite
    assert "todo = À faire" in invite
    assert "a parent without a member" in invite
    assert "only lets assistants read" not in invite
    await regler(hass, kanban.manager, mode="lire")
    invite = (await instance(hass, kanban.utilisateurs["enfant_lie"])).api_prompt
    assert "not allowed to use assistants" in invite
    assert "only lets assistants read" in invite
    invite = (await instance(hass, None)).api_prompt
    assert "unknown speaker" in invite


@pytest.mark.parametrize(
    ("reglage", "appel", "ha", "attendu"),
    [
        ("fr", "en", "en", "fr"),
        ("en", "fr", "fr", "en"),
        ("auto", "fr-FR", "en", "fr"),
        ("auto", "*", "fr", "fr"),
        ("auto", None, "en-GB", "en"),
        ("auto", "de", "de", "en"),
    ],
)
def test_langue(reglage: str, appel: str | None, ha: str, attendu: str) -> None:
    """CA31 : réglage, sinon langue de l'appel, sinon celle de HA."""
    assert langue_assistant(reglage, appel, ha) == attendu


async def test_langue_de_l_appel(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA31 : en « Comme HA », un agent qui parle anglais reçoit l'anglais ;
    le serveur MCP (``*``) suit la langue de HA ; les titres restent."""
    await allumer(hass, kanban.manager)
    parent = kanban.utilisateurs["parent"]
    hass.config.language = "fr"
    anglais = await appeler(
        hass, parent, "tache", ticket=kanban.tickets["e1"], options={"langue": "en"}
    )
    assert anglais.data["tache"]["colonne"]["libelle"] == "To do"
    assert anglais.data["tache"]["texte_libre"]["titre"] == "Ranger la chambre"
    mcp = await appeler(
        hass, parent, "tache", ticket=kanban.tickets["e1"], options={"langue": "*"}
    )
    assert mcp.data["tache"]["colonne"]["libelle"] == "À faire"


def test_textes_assistants() -> None:
    """Dates en toutes lettres et récurrences en clair, dans les deux langues."""
    fr, en = textes_assistants("fr"), textes_assistants("en")
    assert textes_assistants("de") is en
    jour = dt_util.now().date()
    assert str(jour.year) in fr.date_longue(jour)
    assert fr.recurrence("DAILY", 1, [], []) == "chaque jour"
    assert fr.recurrence("DAILY", 3, [], []) == "tous les 3 jours"
    assert fr.recurrence("WEEKLY", 1, [5], []) == "chaque samedi"
    assert fr.recurrence("WEEKLY", 1, [], []) == "chaque semaine"
    assert fr.recurrence("WEEKLY", 2, [0, 3], []) == (
        "toutes les 2 semaines, le lundi et jeudi"
    )
    assert fr.recurrence("WEEKLY", 2, [], []) == "toutes les 2 semaines"
    assert fr.recurrence("MONTHLY", 1, [], [1, 15]) == "chaque mois, le 1 et le 15"
    assert fr.recurrence("MONTHLY", 2, [], [-1]) == "tous les 2 mois, le dernier jour"
    assert fr.recurrence("MONTHLY", 1, [], []) == "chaque mois"
    assert en.recurrence("DAILY", 1, [], []) == "every day"
    assert en.recurrence("WEEKLY", 1, [0, 2, 4], []) == (
        "every Monday, Wednesday and Friday"
    )
    assert en.recurrence("WEEKLY", 2, [], []) == "every 2 weeks"
    assert en.recurrence("WEEKLY", 3, [6], []) == "every 3 weeks, on Sunday"
    assert en.recurrence("MONTHLY", 1, [], [-1]) == "every month, on the last day"
    assert en.recurrence("MONTHLY", 2, [], []) == "every 2 months"
    assert en.etoile(["Enfant 1"]) == "+1 star for Enfant 1"
    assert fr.etoile(["Enfant 1", "Enfant 2"]) == "+1 étoile pour Enfant 1 et Enfant 2"
    assert fr.refus("version_conflict", "x") == fr.version_changee
    assert fr.refus("conflict", "Ce ticket est archivé.") == "Ce ticket est archivé."
    assert en.refus("conflict", "Ce ticket est archivé.") == (
        "This cannot be done in the task's current state. (Ce ticket est archivé.)"
    )
    assert en.refus("etoiles_insuffisantes", "message") == "message"
