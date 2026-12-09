"""Événement et capteurs du lot P3-g (4.6, 4.7) : CA17, CA18.

- ``kanban_familial_ticket_review`` : une étape par attente (à vérifier,
  validée, refusée, abandonnée) ;
- ``sensor.kanban_a_verifier`` : nombre et titres ;
- ``sensor.kanban_<enfant>_etoiles_semaine`` : attribut ``en_attente``, état
  inchangé avant la validation.
"""

from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
import pytest
from pytest_homeassistant.common import async_capture_events

from custom_components.kanban_familial.const import EVENEMENT_VERIFICATION, TITRES_MAX

from .common import coup_de_main, finir, origine_enfant, soumettre
from .conftest import Kanban

A_VERIFIER = "sensor.kanban_a_verifier"
ETOILES_E1 = "sensor.kanban_enfant_1_etoiles_semaine"


@pytest.fixture
async def soumis(kanban: Kanban) -> Kanban:
    """Enfant 1 soumis à vérification."""
    await soumettre(kanban.manager, "enfant_1")
    await kanban.hass.async_block_till_done()
    return kanban


def _etat(hass: HomeAssistant, entity_id: str) -> tuple[str, dict[str, Any]]:
    etat = hass.states.get(entity_id)
    assert etat is not None, entity_id
    return etat.state, dict(etat.attributes)


async def _finir_e1(kanban: Kanban) -> str:
    ticket_id = kanban.tickets["e1"]
    await finir(kanban.manager, ticket_id, origine_enfant("enfant_1"))
    await kanban.hass.async_block_till_done()
    return ticket_id


# ---------------------------------------------------------------------------
# Événement (CA17)
# ---------------------------------------------------------------------------


async def test_etapes_validee(soumis: Kanban) -> None:
    """CA17 : « a_verifier » au passage en Fait, puis « validee » avec gagnants."""
    hass = soumis.hass
    recus = async_capture_events(hass, EVENEMENT_VERIFICATION)
    ticket_id = await _finir_e1(soumis)
    await soumis.manager.async_verifier_coup_de_main(ticket_id, decision="valider")
    await hass.async_block_till_done()
    donnees = [dict(e.data) for e in recus]
    assert [d["etape"] for d in donnees] == ["a_verifier", "validee"]
    premiere, seconde = donnees
    assert premiere["ticket_id"] == ticket_id
    assert premiere["titre"] == "Ranger la chambre"
    assert premiere["statut"] == "fait"
    assert premiere["assignes"] == ["enfant_1"]
    assert premiere["enfants"] == ["enfant_1"]
    assert premiere["gagnants"] == []
    assert premiere["mot"] is None
    assert premiere["acteur"]["membre_id"] == "enfant_1"
    assert seconde["enfants"] == ["enfant_1"]
    assert seconde["gagnants"] == ["enfant_1"]
    # Une automatisation a validé : pas d'acteur.
    assert seconde["acteur"] is None


async def test_etape_refusee_avec_mot(soumis: Kanban) -> None:
    """CA17 : « refusee » porte le mot ; le ticket est revenu dans À faire."""
    hass = soumis.hass
    ticket_id = await _finir_e1(soumis)
    recus = async_capture_events(hass, EVENEMENT_VERIFICATION)
    await soumis.manager.async_verifier_coup_de_main(
        ticket_id, decision="pas_encore", mot="Le lit n'est pas fait"
    )
    await hass.async_block_till_done()
    (evenement,) = recus
    assert evenement.data["etape"] == "refusee"
    assert evenement.data["mot"] == "Le lit n'est pas fait"
    assert evenement.data["statut"] == "a_faire"
    assert evenement.data["gagnants"] == []


async def test_etape_abandonnee_a_la_suppression(soumis: Kanban) -> None:
    """CA17 : supprimer un ticket qui attend : « abandonnee », données d'avant."""
    hass = soumis.hass
    ticket_id = await _finir_e1(soumis)
    recus = async_capture_events(hass, EVENEMENT_VERIFICATION)
    await soumis.manager.async_supprimer_ticket(ticket_id)
    await hass.async_block_till_done()
    (evenement,) = recus
    assert evenement.data["etape"] == "abandonnee"
    assert evenement.data["ticket_id"] == ticket_id
    assert evenement.data["titre"] == "Ranger la chambre"


async def test_sans_attente_pas_d_evenement(kanban: Kanban) -> None:
    """Un enfant non soumis finit : aucun événement de vérification."""
    hass = kanban.hass
    recus = async_capture_events(hass, EVENEMENT_VERIFICATION)
    await finir(kanban.manager, kanban.tickets["e1"], origine_enfant("enfant_1"))
    await hass.async_block_till_done()
    assert recus == []


# ---------------------------------------------------------------------------
# Capteurs (CA18)
# ---------------------------------------------------------------------------


async def test_capteur_a_verifier(soumis: Kanban) -> None:
    """CA18 : entité fixe, état et titres (les plus anciens), mis à jour."""
    hass = soumis.hass
    entree = er.async_get(hass).async_get(A_VERIFIER)
    assert entree is not None
    assert entree.unique_id == "a_verifier"
    assert entree.translation_key == "a_verifier"
    etat, attributs = _etat(hass, A_VERIFIER)
    assert (etat, attributs["titres"]) == ("0", [])
    ticket_id = await _finir_e1(soumis)
    etat, attributs = _etat(hass, A_VERIFIER)
    assert etat == "1"
    assert attributs["titres"] == ["Ranger la chambre"]
    await soumis.manager.async_verifier_coup_de_main(ticket_id, decision="valider")
    await hass.async_block_till_done()
    assert _etat(hass, A_VERIFIER)[0] == "0"


async def test_titres_limites(soumis: Kanban) -> None:
    """CA18 : au plus ``TITRES_MAX`` titres ; l'état compte tout."""
    hass = soumis.hass
    manager = soumis.manager
    for i in range(TITRES_MAX + 1):
        ticket = await coup_de_main(manager, "enfant_1", f"Tâche {i}")
        await finir(manager, ticket.id, origine_enfant("enfant_1"))
    await hass.async_block_till_done()
    etat, attributs = _etat(hass, A_VERIFIER)
    assert etat == str(TITRES_MAX + 1)
    assert len(attributs["titres"]) == TITRES_MAX


async def test_etoiles_semaine_et_en_attente(soumis: Kanban) -> None:
    """CA18 : l'étoile qui attend n'entre pas dans la semaine ; elle est
    dans ``en_attente``, puis passe dans l'état à la validation."""
    hass = soumis.hass
    ticket_id = await _finir_e1(soumis)
    etat, attributs = _etat(hass, ETOILES_E1)
    assert (etat, attributs["en_attente"]) == ("0", 1)
    await soumis.manager.async_verifier_coup_de_main(ticket_id, decision="valider")
    await hass.async_block_till_done()
    etat, attributs = _etat(hass, ETOILES_E1)
    assert (etat, attributs["en_attente"]) == ("1", 0)
