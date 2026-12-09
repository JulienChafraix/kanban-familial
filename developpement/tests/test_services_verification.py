"""Action ``kanban_familial.verifier_coup_de_main`` (lot P3-g, 4.7) : CA14, CA16.

Valider ou refuser, mot facultatif avec ``pas_encore`` seulement, réponse
facultative, erreurs traduites ; parents, administrateur non lié et
automatisations seulement.
"""

from __future__ import annotations

from typing import Any

from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
import pytest
import voluptuous as vol

from custom_components.kanban_familial.const import SERVICE_VERIFIER

from .common import appeler_action, disponible, en_attente_de
from .conftest import Kanban


@pytest.fixture
async def attente(kanban: Kanban) -> str:
    """Un coup de main d'Enfant 1 (soumis), fini sur la tablette : il attend."""
    ticket = await en_attente_de(kanban.manager, "enfant_1", "Plier le linge")
    return ticket.id


async def _appeler(
    kanban: Kanban, compte: str | None, *, reponse: bool = False, **donnees: Any
) -> Any:
    utilisateur = None if compte is None else kanban.utilisateurs[compte]
    return await appeler_action(
        kanban.hass, SERVICE_VERIFIER, utilisateur, reponse=reponse, **donnees
    )


@pytest.mark.parametrize("compte", [None, "parent_admin", "parent", "admin"])
async def test_valider(kanban: Kanban, attente: str, compte: str | None) -> None:
    """CA16 : un parent, un admin non lié ou une automatisation valide ; réponse."""
    reponse = await _appeler(
        kanban, compte, reponse=True, ticket_id=attente, decision="valider"
    )
    assert reponse == {"ticket_id": attente, "statut": "fait", "gagnants": ["enfant_1"]}
    assert disponible(kanban.manager, "enfant_1") == 1


async def test_pas_encore_sans_reponse(kanban: Kanban, attente: str) -> None:
    """CA16 : refus avec un mot ; sans réponse demandée, rien n'est renvoyé."""
    assert (
        await _appeler(
            kanban,
            "parent",
            ticket_id=attente,
            decision="pas_encore",
            mot="Il manque les verres",
        )
        is None
    )
    ticket = kanban.manager.ticket(attente)
    assert ticket.statut == "a_faire"
    assert ticket.verification is not None
    assert ticket.verification.mot == "Il manque les verres"
    assert ticket.verification.par == "parent_b"


async def test_refus_par_automatisation(kanban: Kanban, attente: str) -> None:
    """Un refus d'automatisation n'a pas d'auteur."""
    reponse = await _appeler(
        kanban, None, reponse=True, ticket_id=attente, decision="pas_encore"
    )
    assert reponse == {"ticket_id": attente, "statut": "a_faire", "gagnants": []}
    ticket = kanban.manager.ticket(attente)
    assert ticket.verification is not None and ticket.verification.par is None


@pytest.mark.parametrize("compte", ["enfant_lie", "tablette", "invite", "supervisor"])
async def test_refuses(kanban: Kanban, attente: str, compte: str) -> None:
    """CA14 : enfant, tablette (hors panneau), lecteurs : non_autorise, rien n'écrit."""
    with pytest.raises(ServiceValidationError) as erreur:
        await _appeler(kanban, compte, ticket_id=attente, decision="valider")
    assert erreur.value.translation_key == "non_autorise"
    assert kanban.manager.ticket(attente).verification is not None


@pytest.mark.parametrize(
    ("donnees", "cle"),
    [
        ({"decision": "valider", "mot": "Bravo"}, "invalide"),
        ({"ticket_id": "inconnu", "decision": "valider"}, "element_introuvable"),
    ],
)
async def test_erreurs_traduites(
    kanban: Kanban, attente: str, donnees: dict[str, Any], cle: str
) -> None:
    """CA16 : mot avec « valider », ticket inconnu : erreurs traduites."""
    with pytest.raises(ServiceValidationError) as erreur:
        await _appeler(kanban, "parent_admin", **{"ticket_id": attente, **donnees})
    assert erreur.value.translation_key == cle


async def test_conflit_traduit(kanban: Kanban, attente: str) -> None:
    """CA16 : plus rien n'attend : conflit (HomeAssistantError, comme P2-b)."""
    await _appeler(kanban, "parent_admin", ticket_id=attente, decision="valider")
    with pytest.raises(HomeAssistantError) as erreur:
        await _appeler(kanban, "parent_admin", ticket_id=attente, decision="valider")
    assert erreur.value.translation_key == "conflit"


@pytest.mark.parametrize(
    "donnees",
    [
        {"decision": "peut_etre"},
        {"decision": "pas_encore", "mot": "x" * 201},
        {},
    ],
)
async def test_schema(kanban: Kanban, attente: str, donnees: dict[str, Any]) -> None:
    """Décision inconnue ou absente, mot trop long : refusé par le schéma."""
    with pytest.raises(vol.Invalid):
        await _appeler(kanban, "parent_admin", ticket_id=attente, **donnees)
