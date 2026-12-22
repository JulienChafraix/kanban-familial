"""Champ ``reference`` de ``create_ticket`` (lot P3-p) : CA9 à CA17.

Un appel rejoué par le même compte rend le ticket déjà créé, sans rien écrire.
"""

from __future__ import annotations

import asyncio
from collections.abc import Awaitable, Callable
from typing import Any
from unittest.mock import AsyncMock

from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
import pytest
import voluptuous as vol

from custom_components.kanban_familial.const import DOMAIN
from custom_components.kanban_familial.manager import KanbanManager

from .common import appeler_action
from .conftest import Kanban, Telephones, recharger

REF = "idee-0001"


async def _creer(kanban: Kanban, nom: str | None = "parent", **champs: Any) -> Any:
    """``create_ticket`` avec une référence, en demandant la réponse."""
    return await appeler_action(
        kanban.hass,
        "create_ticket",
        None if nom is None else kanban.utilisateurs[nom],
        reponse=True,
        **{"titre": "Réserver", "projet": "vacances", "reference": REF, **champs},
    )


async def _rejouer(kanban: Kanban, premier: dict[str, Any], **champs: Any) -> str:
    """Rejoue l'appel : même ticket, aucun de plus ; renvoie son statut."""
    avant = kanban.manager._serialiser()
    second = await _creer(kanban, **champs)
    assert second["ticket_id"] == premier["ticket_id"]
    assert second["deja_cree"] is True
    assert kanban.manager._serialiser() == avant
    return second["statut"]


# ---------------------------------------------------------------------------
# CA9 et CA10 : appel rejoué
# ---------------------------------------------------------------------------


async def test_rejoue_sans_effet(
    hass: HomeAssistant,
    kanban: Kanban,
    telephones: Telephones,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """CA9 : ni écriture, ni publication, ni événement, ni notification."""
    champs = {"assignes": ["parent_a"]}
    evenements: list[str] = []

    @callback
    def garder(event: Event[Any]) -> None:
        if event.event_type.startswith(DOMAIN):
            evenements.append(event.event_type)

    hass.bus.async_listen("*", garder)
    premier = await _creer(kanban, **champs)
    await hass.async_block_till_done()
    assert premier["deja_cree"] is False
    # Témoins : la vraie création émet et prévient Parent A.
    assert evenements and telephones.tous()

    evenements.clear()
    telephones.vider()
    publications: list[Any] = []
    kanban.manager.ecouter(publications.append)
    sauver = AsyncMock()
    monkeypatch.setattr(kanban.manager._store, "async_save", sauver)
    await _rejouer(kanban, premier, **champs)
    await hass.async_block_till_done()
    sauver.assert_not_called()
    assert (publications, evenements, telephones.tous()) == ([], [], [])


async def test_rejoue_sans_demander_la_reponse(
    hass: HomeAssistant, kanban: Kanban
) -> None:
    """CA9 : sans réponse demandée, aucun doublon non plus."""
    premier = await _creer(kanban)
    nombre = len(kanban.manager.tickets())
    reponse = await appeler_action(
        hass,
        "create_ticket",
        kanban.utilisateurs["parent"],
        titre="Réserver",
        projet="vacances",
        reference=REF,
    )
    assert reponse is None
    assert len(kanban.manager.tickets()) == nombre
    await _rejouer(kanban, premier)


async def test_rejoue_apres_changements(kanban: Kanban) -> None:
    """CA10 : colonne, titre, projet, assigné, puis archivage."""
    m = kanban.manager
    premier = await _creer(kanban, statut="idee")
    ident = premier["ticket_id"]
    assert premier["statut"] == "idee"
    await m.async_modifier_ticket(ident, statut="a_faire")
    assert await _rejouer(kanban, premier, statut="idee") == "a_faire"
    await m.async_modifier_ticket(
        ident, titre="Autre titre", projet="maison", assignes=["parent_a"]
    )
    assert await _rejouer(kanban, premier) == "a_faire"
    await m.async_modifier_ticket(ident, statut="fait")
    assert await _rejouer(kanban, premier) == "fait"
    await m.async_archiver_ticket(ident)
    assert await _rejouer(kanban, premier) == "fait"
    assert m.ticket(ident).archive_le is not None


async def test_rejoue_avec_un_autre_contenu(kanban: Kanban) -> None:
    """4.4 : le nouveau contenu est ignoré, le ticket reste comme il est."""
    premier = await _creer(kanban)
    await _rejouer(
        kanban, premier, titre="Autre chose", projet="maison", priorite="haute"
    )
    ticket = kanban.manager.ticket(premier["ticket_id"])
    assert (ticket.titre, ticket.projet, ticket.version) == ("Réserver", "vacances", 1)


async def test_rejoue_apres_rechargement(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA10 : la référence survit au redémarrage, ticket archivé compris."""
    premier = await _creer(kanban)
    await recharger(hass, kanban.entree)
    await _rejouer(kanban, premier)
    await kanban.manager.async_archiver_ticket(premier["ticket_id"])
    await recharger(hass, kanban.entree)
    await _rejouer(kanban, premier)


async def test_rejoue_references_archivees(kanban: Kanban) -> None:
    """CA10 : projet, membre et groupe archivés depuis : ticket existant."""
    m = kanban.manager
    groupe = await m.async_creer_groupe("Bricoleurs", ["parent_a"])
    champs = {"assignes": ["parent_a"], "groupe": groupe.id}
    premier = await _creer(kanban, **champs)
    await m.async_modifier_ticket(premier["ticket_id"], statut="fait")
    await m.async_modifier_projet("vacances", archive=True)
    await m.async_archiver_groupe(groupe.id)
    await m.async_archiver_membre("parent_a")
    assert await _rejouer(kanban, premier, **champs) == "fait"
    # Témoin : une vraie création y est refusée.
    with pytest.raises(ServiceValidationError, match="archivé"):
        await _creer(kanban, reference="autre")


async def test_rejoue_demande_illisible(kanban: Kanban) -> None:
    """4.4 : un nom de projet changé n'est plus lisible ; l'identifiant, si."""
    premier = await _creer(kanban, projet="Vacances")
    await kanban.manager.async_modifier_projet("vacances", nom="Congés")
    with pytest.raises(ServiceValidationError) as erreur:
        await _creer(kanban, projet="Vacances été")
    assert erreur.value.translation_key == "invalide"
    await _rejouer(kanban, premier, projet="vacances")


# ---------------------------------------------------------------------------
# CA11 : appels simultanés
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("nombre", [2, 10])
async def test_simultanes(kanban: Kanban, nombre: int) -> None:
    """CA11 : un seul ticket, un seul « false »."""
    avant = len(kanban.manager.tickets())
    reponses = await asyncio.gather(*(_creer(kanban) for _ in range(nombre)))
    assert len(kanban.manager.tickets()) == avant + 1
    assert len({r["ticket_id"] for r in reponses}) == 1
    assert sorted(r["deja_cree"] for r in reponses) == [False] + [True] * (nombre - 1)


async def test_simultanes_attendent_le_disque(
    kanban: Kanban, monkeypatch: pytest.MonkeyPatch
) -> None:
    """4.3 : le second ne répond qu'une fois le ticket sauvegardé."""
    manager: KanbanManager = kanban.manager
    sauver: Callable[[Any], Awaitable[None]] = manager._store.async_save
    debut, liberer = asyncio.Event(), asyncio.Event()

    async def lentement(donnees: Any) -> None:
        debut.set()
        await liberer.wait()
        await sauver(donnees)

    monkeypatch.setattr(manager._store, "async_save", lentement)
    premier = asyncio.create_task(_creer(kanban))
    await debut.wait()
    second = asyncio.create_task(_creer(kanban))
    for _ in range(20):
        await asyncio.sleep(0)
    assert not premier.done()
    assert not second.done()
    liberer.set()
    recus = [await premier, await second]
    assert [r["deja_cree"] for r in recus] == [False, True]
    assert recus[0]["ticket_id"] == recus[1]["ticket_id"]


# ---------------------------------------------------------------------------
# CA12 à CA14 : comptes et droits
# ---------------------------------------------------------------------------


async def test_deux_comptes(kanban: Kanban) -> None:
    """CA12 : chacun son ticket, sans rien apprendre de l'autre."""
    a = await _creer(kanban, "parent_admin")
    b = await _creer(kanban, "parent")
    assert a["ticket_id"] != b["ticket_id"]
    # La réponse du second est celle d'une création ordinaire.
    assert b == {
        "ticket_id": b["ticket_id"],
        "statut": "a_faire",
        "deja_cree": False,
    }
    assert (await _creer(kanban, "parent_admin"))["ticket_id"] == a["ticket_id"]
    assert (await _creer(kanban, "parent"))["ticket_id"] == b["ticket_id"]


async def test_systeme_sans_reference(kanban: Kanban) -> None:
    """CA13 : l'automatisation marche comme avant, sans référence."""
    with pytest.raises(ServiceValidationError):
        await _creer(kanban, None)
    reponse = await appeler_action(
        kanban.hass, "create_ticket", reponse=True, titre="Linge", projet="quotidien"
    )
    assert reponse["deja_cree"] is False
    assert kanban.manager.ticket(reponse["ticket_id"]).cree_par_systeme is True


async def test_compte_devenu_lecteur(kanban: Kanban) -> None:
    """CA14 : même refus, que la référence existe ou non."""
    await _creer(kanban)
    await kanban.manager.async_archiver_membre("parent_b")
    refus = []
    for reference in (REF, "jamais-vue"):
        with pytest.raises(ServiceValidationError) as erreur:
            await _creer(kanban, reference=reference)
        refus.append((erreur.value.translation_key, str(erreur.value)))
    assert refus[0] == refus[1]
    assert refus[0][0] == "non_autorise"


async def test_boite_fermee_depuis(kanban: Kanban) -> None:
    """4.4 : boîte à idées fermée : l'enfant est refusé comme à une création."""
    await _creer(kanban, "enfant_lie")
    await kanban.manager.async_modifier_reglages(boite_a_idees=False)
    for reference in (REF, "jamais-vue"):
        with pytest.raises(HomeAssistantError) as erreur:
            await _creer(kanban, "enfant_lie", reference=reference)
        assert erreur.value.translation_key == "conflit"


# ---------------------------------------------------------------------------
# CA15 à CA17 : bornes, sans référence, suppression
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("reference", ["", "   ", "x" * 65, None, 12, ["a"]])
async def test_bornes_refusees(kanban: Kanban, reference: Any) -> None:
    """CA15 : le schéma refuse, rien n'est créé."""
    avant = kanban.manager._serialiser()
    with pytest.raises(vol.Invalid):
        await _creer(kanban, reference=reference)
    assert kanban.manager._serialiser() == avant


async def test_bornes_acceptees(kanban: Kanban) -> None:
    """CA15 : 64 caractères ; espaces autour ignorés ; casse respectée."""
    longue = "x" * 64
    premier = await _creer(kanban, reference=longue)
    await _rejouer(kanban, premier, reference=f"  {longue} ")
    assert (await _creer(kanban, reference="X" * 64))["deja_cree"] is False


async def test_sans_reference(kanban: Kanban) -> None:
    """CA16 : deux appels identiques font deux tickets ; rien n'est retenu."""
    parent = kanban.utilisateurs["parent"]
    champs = {"titre": "Ranger", "projet": "maison"}
    recus = [
        await appeler_action(
            kanban.hass, "create_ticket", parent, reponse=True, **champs
        )
        for _ in range(2)
    ]
    assert [r["deja_cree"] for r in recus] == [False, False]
    assert recus[0]["ticket_id"] != recus[1]["ticket_id"]
    assert kanban.manager._serialiser()["references_tickets"] == {}


async def test_suppression(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA17, Q1 : la référence part avec le ticket, dans la même écriture."""
    premier = await _creer(kanban)
    await kanban.manager.async_supprimer_ticket(premier["ticket_id"])
    assert kanban.manager._serialiser()["references_tickets"] == {}
    await recharger(hass, kanban.entree)
    second = await _creer(kanban)
    assert second["deja_cree"] is False
    assert second["ticket_id"] != premier["ticket_id"]
