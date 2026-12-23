"""La référence et son compte ne sortent d'aucune sortie (lot P3-p, CA18).

Le ticket est créé par un administrateur non lié : son compte n'est celui
d'aucun membre, il ne peut donc venir que de la collection des références.
"""

from __future__ import annotations

import json
from typing import Any

from homeassistant.core import Event, HomeAssistant, callback
import pytest

from custom_components.kanban_familial.const import DOMAIN

from .aide_assistants import allumer, ok
from .common import appeler_action, appeler_todo
from .conftest import Kanban, Telephones

pytestmark = pytest.mark.usefixtures("langue_fr")

SECRETE = "reference-reconnaissable-7f3a"


def _texte(valeur: Any) -> str:
    return json.dumps(valeur, ensure_ascii=False, default=str)


async def test_aucune_fuite(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA18 : après création, modification et archivage, chaque sortie."""
    manager = kanban.manager
    # Le réglage « Assistants IA » cite les comptes cochés : pas celui-ci.
    await allumer(hass, manager, comptes=[kanban.utilisateurs["parent"].id])
    compte = kanban.utilisateurs["admin"].id
    evenements: list[Any] = []

    @callback
    def garder(event: Event[Any]) -> None:
        if event.event_type.startswith(DOMAIN):
            evenements.append((event.event_type, dict(event.data)))

    hass.bus.async_listen("*", garder)
    clients = {
        nom: await kanban.client(nom)
        for nom in ("parent_admin", "tablette", "enfant_lie", "invite")
    }
    abonnements = {nom: (await c.abonner())[0] for nom, c in clients.items()}

    sorties: dict[str, list[Any]] = {}

    def noter(nom: str, valeur: Any) -> None:
        sorties.setdefault(nom, []).append(valeur)

    ident = (
        await appeler_action(
            hass,
            "create_ticket",
            kanban.utilisateurs["admin"],
            reponse=True,
            titre="Réserver le camping",
            projet="vacances",
            groupe="parents",
            reference=SECRETE,
        )
    )["ticket_id"]

    parent = kanban.utilisateurs["parent"]
    ws = clients["parent_admin"]

    async def relever() -> None:
        await hass.async_block_till_done()
        noter("as_dict", manager.ticket(ident).as_dict())
        noter("instantane", manager.instantane())
        for nom, client in clients.items():
            noter("ws tableau", await client.ok("tableau"))
            noter(
                "ws changements",
                await client.evenements_en_attente(abonnements[nom]),
            )
        noter("etats", [(e.state, dict(e.attributes)) for e in hass.states.async_all()])
        noter(
            "todo",
            await appeler_todo(hass, "get_items", "todo.kanban_vacances", reponse=True),
        )
        for geste in ("mes_taches", "taches", "famille"):
            noter("assistants", await ok(hass, parent, geste))
        noter("journal", [g.as_dict() for g in manager.journal_assistants()])
        noter(
            "mes_taches", await appeler_action(hass, "mes_taches", parent, reponse=True)
        )

    await relever()
    noter("fiche assistant", await ok(hass, parent, "tache", ticket=ident))
    noter(
        "ws reponse",
        await ws.ok(
            "ticket/modifier",
            ticket_id=ident,
            version=manager.ticket(ident).version,
            titre="Réserver le gîte",
            assignes=["parent_b"],
        ),
    )
    await relever()
    noter(
        "ws reponse",
        await ws.ok(
            "ticket/deplacer",
            ticket_id=ident,
            version=manager.ticket(ident).version,
            statut="fait",
        ),
    )
    await manager.async_archiver_ticket(ident)
    await relever()
    noter("evenements", evenements)
    noter("notifications", telephones.tous())

    # Témoins : les sorties parlent bien de ce ticket, et la référence est là.
    for nom in ("as_dict", "ws changements", "ws reponse", "evenements"):
        assert ident in _texte(sorties[nom]), nom
    assert "camping" in _texte(sorties["notifications"])
    assert "camping" in _texte(sorties["assistants"])
    assert "gîte" in _texte(sorties["mes_taches"])
    assert SECRETE in _texte(manager._serialiser())

    for nom, valeurs in sorties.items():
        texte = _texte(valeurs)
        assert SECRETE not in texte, nom
        assert compte not in texte, nom
    # Cette commande propose tous les comptes à cocher, jamais la référence.
    assert SECRETE not in _texte(await ws.ok("assistants/etat"))
    for client in clients.values():
        await client.fermer()
