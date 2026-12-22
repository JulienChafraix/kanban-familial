"""Action ``mes_taches`` (lot P3-p) : contenu de la réponse (CA1 à CA6, CA8).

Les droits, profil par profil, sont dans ``test_mes_taches_droits.py``, et
l'appel par l'API REST dans ``test_actions_rest.py``.
"""

from __future__ import annotations

from datetime import UTC, datetime
import json
from typing import Any
from unittest.mock import AsyncMock

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.util import dt as dt_util
import pytest
import voluptuous as vol

from custom_components.kanban_familial.const import (
    CONTRAT_MES_TACHES,
    DOMAIN,
    EtatEnvie,
)
from custom_components.kanban_familial.projections import compteurs_membre

from .common import appeler_action, donner_etoiles
from .conftest import Kanban

CLES_TACHE = {
    "ticket_id",
    "titre",
    "projet",
    "statut",
    "echeance",
    "heure_echeance",
    "en_retard",
    "version",
}


async def _mes_taches(kanban: Kanban, nom: str = "parent") -> dict[str, Any]:
    """Réponse de l'action pour un compte du jeu de test (parent : Parent B)."""
    return await appeler_action(
        kanban.hass, "mes_taches", kanban.utilisateurs[nom], reponse=True
    )


def _titres(reponse: dict[str, Any]) -> list[str]:
    return [t["titre"] for t in reponse["taches"]]


async def test_reponse_exacte(kanban: Kanban) -> None:
    """CA1 : les clés du contrat, et elles seules ; listes vides présentes."""
    assert CONTRAT_MES_TACHES == 1
    assert await _mes_taches(kanban) == {
        "contrat": 1,
        "membre": "parent_b",
        "taches": [],
        "projets": [
            {"id": p.id, "nom": p.nom, "icone": p.icone, "couleur": p.couleur}
            for p in kanban.manager.projets()
        ],
        "groupes": [
            {"id": "parents", "nom": "Parents"},
            {"id": "tout_le_monde", "nom": "Tout le monde"},
        ],
    }
    ticket = await kanban.manager.async_creer_ticket(
        "Payer la cantine",
        "ecole",
        assignes=["parent_b"],
        echeance={"date": "2099-12-24", "heure": "18:30"},
    )
    reponse = await _mes_taches(kanban)
    assert reponse["taches"] == [
        {
            "ticket_id": ticket.id,
            "titre": "Payer la cantine",
            "projet": "ecole",
            "statut": "a_faire",
            "echeance": "2099-12-24",
            "heure_echeance": "18:30",
            "en_retard": False,
            "version": 1,
        }
    ]
    json.dumps(reponse)


async def test_reponse_obligatoire_et_sans_champ(
    hass: HomeAssistant, kanban: Kanban
) -> None:
    """CA1 : l'appel sans réponse est refusé, comme tout champ."""
    parent = kanban.utilisateurs["parent"]
    with pytest.raises(ServiceValidationError):
        await appeler_action(hass, "mes_taches", parent)
    for champs in ({"membre": "enfant_1"}, {"projet": "maison"}):
        with pytest.raises(vol.Invalid):
            await appeler_action(hass, "mes_taches", parent, reponse=True, **champs)


async def test_selection_et_ordre(kanban: Kanban) -> None:
    """CA2 : ouverts, assignés au membre, non archivés, dans l'ordre du tableau."""
    m = kanban.manager
    a_moi = {"assignes": ["parent_b"]}
    await m.async_creer_ticket(
        "Attente", "maison", statut="en_attente", attente={"motif": "Colis"}, **a_moi
    )
    await m.async_creer_ticket("En cours", "maison", statut="en_cours", **a_moi)
    second = await m.async_creer_ticket("Second", "maison", **a_moi)
    await m.async_creer_ticket(
        "Premier", "maison", ordre=second.ordre - 0.5, assignes=["parent_a", "parent_b"]
    )
    # Absents : idée, fait, archivé, ticket de groupe non pris, d'un autre.
    await m.async_creer_ticket("Idée", "maison", statut="idee", **a_moi)
    await m.async_creer_ticket("Fait", "maison", statut="fait", **a_moi)
    archive = await m.async_creer_ticket("Archivé", "maison", **a_moi)
    await m.async_archiver_ticket(archive.id)
    await m.async_creer_ticket("Du groupe", "maison", groupe="parents")
    await m.async_creer_ticket("D'un autre", "maison", assignes=["parent_a"])

    reponse = await _mes_taches(kanban)
    assert _titres(reponse) == ["Premier", "Second", "En cours", "Attente"]
    assert [t["statut"] for t in reponse["taches"]] == [
        "a_faire",
        "a_faire",
        "en_cours",
        "en_attente",
    ]
    # Plusieurs assignés : la tâche est chez chacun.
    assert _titres(await _mes_taches(kanban, "parent_admin")) == [
        "Premier",
        "D'un autre",
    ]


async def test_ticket_de_groupe_pris(kanban: Kanban) -> None:
    """CA2 : un ticket de groupe apparaît une fois pris."""
    assert _titres(await _mes_taches(kanban)) == []
    await kanban.manager.async_prendre_ticket(
        kanban.tickets["groupe_parents"], "parent_b"
    )
    assert _titres(await _mes_taches(kanban)) == ["Payer la cantine"]


async def test_envie_jamais(kanban: Kanban) -> None:
    """CA3, Q4 : ni en attente, ni accordée, ni confiée à un parent."""
    m = kanban.manager
    await donner_etoiles(m, "enfant_2", 10)
    envie, _ = await m.async_proposer_envie("enfant_2", "Aller au parc", "🌳", "maison")
    avant = _titres(await _mes_taches(kanban, "enfant_lie"))
    assert "Aller au parc" not in avant
    accordee = await m.async_modifier_ticket(
        envie.id, statut="a_faire", assignes=["enfant_2", "parent_b"]
    )
    assert accordee.envie is not None
    assert accordee.envie.etat is EtatEnvie.DEBITEE
    assert _titres(await _mes_taches(kanban, "enfant_lie")) == avant
    assert _titres(await _mes_taches(kanban)) == []


async def test_en_retard(kanban: Kanban, freezer: FrozenDateTimeFactory) -> None:
    """CA4 : comme le capteur, avec et sans heure, à l'heure de HA."""
    await kanban.hass.config.async_set_time_zone("Europe/Paris")
    m = kanban.manager
    freezer.move_to(datetime(2026, 12, 2, 9, 0, tzinfo=UTC))  # 10 h à Paris
    for titre, heure in (("Avec heure", "18:30"), ("Sans heure", None)):
        await m.async_creer_ticket(
            titre,
            "maison",
            assignes=["parent_b"],
            echeance={"date": "2026-12-02", "heure": heure},
        )
    for instant, attendu in (
        (datetime(2026, 12, 2, 17, 30, 59, tzinfo=UTC), set()),
        (datetime(2026, 12, 2, 17, 31, tzinfo=UTC), {"Avec heure"}),
        # 23 h 59 à Paris, puis minuit : encore la veille en UTC.
        (datetime(2026, 12, 2, 22, 59, 59, tzinfo=UTC), {"Avec heure"}),
        (datetime(2026, 12, 2, 23, 0, tzinfo=UTC), {"Avec heure", "Sans heure"}),
    ):
        freezer.move_to(instant)
        taches = (await _mes_taches(kanban))["taches"]
        assert {t["titre"] for t in taches if t["en_retard"]} == attendu
        capteur = compteurs_membre(m, "parent_b", dt_util.now())["en_retard"]
        assert set(capteur.attributs["titres"]) == attendu
    assert {t["titre"]: t["heure_echeance"] for t in taches} == {
        "Avec heure": "18:30",
        "Sans heure": None,
    }


async def test_projets_et_groupes_actifs(kanban: Kanban) -> None:
    """CA5 : actifs seulement ; la tâche d'un projet archivé reste."""
    m = kanban.manager
    await m.async_creer_groupe("Bricoleurs", ["parent_b", "enfant_1"])
    vieux = await m.async_creer_groupe("Ancien", ["parent_b"])
    await m.async_archiver_groupe(vieux.id, archive=True)
    await m.async_creer_groupe("Sans moi", ["parent_a"])
    await m.async_creer_ticket("Valises", "vacances", assignes=["parent_b"])
    await m.async_modifier_projet("vacances", archive=True)

    reponse = await _mes_taches(kanban)
    assert [g["nom"] for g in reponse["groupes"]] == [
        "Parents",
        "Tout le monde",
        "Bricoleurs",
    ]
    assert "vacances" not in {p["id"] for p in reponse["projets"]}
    assert [(t["titre"], t["projet"]) for t in reponse["taches"]] == [
        ("Valises", "vacances")
    ]


async def test_rien_de_plus(kanban: Kanban) -> None:
    """CA6 : ni texte privé, ni autre membre, ni compte, ni personne."""
    m = kanban.manager
    await m.async_modifier_membre("parent_b", person="person.reconnaissable")
    ticket = await m.async_creer_ticket(
        "Rappeler le garage",
        "maison",
        statut="en_attente",
        assignes=["parent_b", "enfant_1"],
        groupe="tout_le_monde",
        description="description-privee",
        etiquettes=["etiquette-privee"],
        attente={"motif": "motif-prive"},
        nature="coup_de_main",
        cree_par="parent_a",
    )
    reponse = await _mes_taches(kanban)
    assert set(reponse) == {"contrat", "membre", "taches", "projets", "groupes"}
    assert [t["ticket_id"] for t in reponse["taches"]] == [ticket.id]
    assert set(reponse["taches"][0]) == CLES_TACHE
    assert all(set(p) == {"id", "nom", "icone", "couleur"} for p in reponse["projets"])
    assert all(set(g) == {"id", "nom"} for g in reponse["groupes"])
    texte = json.dumps(reponse, ensure_ascii=False)
    interdits = [
        "prive",
        "coup_de_main",
        "person.",
        *(u.id for u in kanban.utilisateurs.values()),
        *(
            valeur
            for membre in m.membres()
            for valeur in (membre.id, membre.prenom)
            if valeur != "parent_b"
        ),
    ]
    assert [mot for mot in interdits if mot in texte] == []


async def test_lecture_seule(
    hass: HomeAssistant, kanban: Kanban, monkeypatch: pytest.MonkeyPatch
) -> None:
    """CA8 : aucune sauvegarde, publication ni événement du Kanban."""
    avant = kanban.manager._serialiser()
    publications: list[Any] = []
    kanban.manager.ecouter(publications.append)
    sauver = AsyncMock()
    monkeypatch.setattr(kanban.manager._store, "async_save", sauver)
    evenements: list[str] = []

    @callback
    def garder(event: Event[Any]) -> None:
        if event.event_type.startswith(DOMAIN):
            evenements.append(event.event_type)

    hass.bus.async_listen("*", garder)
    await _mes_taches(kanban, "enfant_lie")
    await hass.async_block_till_done()
    assert publications == []
    assert evenements == []
    sauver.assert_not_called()
    assert kanban.manager._serialiser() == avant
