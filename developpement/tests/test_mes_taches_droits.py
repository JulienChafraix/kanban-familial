"""Droits de ``mes_taches`` et de ``reference`` (lot P3-p, 5.4) : CA7, CA13.

Chaque refus est une ``ServiceValidationError`` traduite (``non_autorise``) :
l'API REST en fait un 400.
"""

from __future__ import annotations

from typing import Any

from homeassistant.core import Context, HomeAssistant
from homeassistant.exceptions import ServiceValidationError
import pytest

from custom_components.kanban_familial.const import DOMAIN, OPTION_ECRANS_PARTAGES
from custom_components.kanban_familial.droits import (
    MSG_ECRAN_TODO,
    MSG_LECTURE_ARCHIVE,
    MSG_LECTURE_SEULE,
    MSG_MES_TACHES,
    MSG_REFERENCE,
    acteur_inconnu,
    verifier_mes_taches,
    verifier_reference,
)
from custom_components.kanban_familial.exceptions import NonAutorise

from .conftest import Kanban


async def _appeler(
    kanban: Kanban, nom: str | None, service: str, **donnees: Any
) -> dict[str, Any]:
    """Appel avec réponse ; « supprime » : compte HA inexistant ; None : système."""
    compte = nom if nom is None or nom == "supprime" else kanban.utilisateurs[nom].id
    return await kanban.hass.services.async_call(
        DOMAIN,
        service,
        donnees,
        blocking=True,
        context=Context(user_id=compte),
        return_response=True,
    )


async def _refus(kanban: Kanban, nom: str | None, service: str, **donnees: Any) -> str:
    avant = kanban.manager._serialiser()
    with pytest.raises(ServiceValidationError) as erreur:
        await _appeler(kanban, nom, service, **donnees)
    assert erreur.value.translation_domain == DOMAIN
    assert erreur.value.translation_key == "non_autorise"
    assert kanban.manager._serialiser() == avant
    return str(erreur.value)


def _ecrans(hass: HomeAssistant, kanban: Kanban, *noms: str) -> None:
    """Déclare des comptes en écran partagé."""
    hass.config_entries.async_update_entry(
        kanban.entree,
        options={OPTION_ECRANS_PARTAGES: [kanban.utilisateurs[n].id for n in noms]},
    )


@pytest.mark.parametrize(
    ("nom", "membre", "titres"),
    [
        ("parent_admin", "parent_a", []),
        ("parent", "parent_b", []),
        # Q2 : un enfant au compte lié, ses seules tâches.
        ("enfant_lie", "enfant_2", ["Mettre la table"]),
    ],
)
async def test_mes_taches_permises(
    kanban: Kanban, nom: str, membre: str, titres: list[str]
) -> None:
    """CA7 : un parent, administrateur ou non, et un enfant lié."""
    reponse = await _appeler(kanban, nom, "mes_taches")
    assert reponse["membre"] == membre
    assert [t["titre"] for t in reponse["taches"]] == titres


@pytest.mark.parametrize(
    ("nom", "message"),
    [
        (None, MSG_MES_TACHES),
        ("admin", MSG_MES_TACHES),
        ("tablette", MSG_ECRAN_TODO),
        ("invite", MSG_LECTURE_SEULE),
        ("supervisor", MSG_LECTURE_SEULE),
        ("supprime", MSG_LECTURE_SEULE),
    ],
)
async def test_mes_taches_refusees(
    kanban: Kanban, nom: str | None, message: str
) -> None:
    """CA7 : système, administrateur non lié, écran partagé et lecteurs."""
    assert await _refus(kanban, nom, "mes_taches") == message


@pytest.mark.parametrize("nom", ["parent", "parent_admin", "enfant_lie"])
async def test_mes_taches_ecran_lie(
    hass: HomeAssistant, kanban: Kanban, nom: str
) -> None:
    """CA7 : un écran partagé reste un écran, même lié ou administrateur."""
    _ecrans(hass, kanban, nom)
    assert await _refus(kanban, nom, "mes_taches") == MSG_ECRAN_TODO


@pytest.mark.parametrize(
    ("nom", "membre"), [("parent_admin", "parent_a"), ("parent", "parent_b")]
)
async def test_mes_taches_membre_archive(kanban: Kanban, nom: str, membre: str) -> None:
    """CA7 : compte d'un membre archivé, administrateur compris."""
    await kanban.manager.async_archiver_membre(membre)
    assert await _refus(kanban, nom, "mes_taches") == MSG_LECTURE_ARCHIVE


@pytest.mark.parametrize(
    ("nom", "statut"),
    [
        ("parent_admin", "a_faire"),
        ("parent", "a_faire"),
        ("admin", "a_faire"),
        ("enfant_lie", "idee"),
        ("tablette", "idee"),
    ],
)
async def test_reference_permise(kanban: Kanban, nom: str, statut: str) -> None:
    """5.4 : qui peut créer peut donner une référence, dans ses limites."""
    champs = {"titre": "Ranger", "projet": "maison", "reference": "r1"}
    premier = await _appeler(kanban, nom, "create_ticket", **champs)
    assert (premier["statut"], premier["deja_cree"]) == (statut, False)
    second = await _appeler(kanban, nom, "create_ticket", **champs)
    assert second == {**premier, "deja_cree": True}


async def test_reference_enfant_creation_directe(kanban: Kanban) -> None:
    """5.4 : l'option de création directe d'un enfant vaut avec une référence."""
    await kanban.manager.async_modifier_reglages(enfants_creent_directement=True)
    reponse = await _appeler(
        kanban,
        "enfant_lie",
        "create_ticket",
        titre="Ranger",
        projet="maison",
        reference="r1",
    )
    assert (reponse["statut"], reponse["deja_cree"]) == ("a_faire", False)


@pytest.mark.parametrize(
    ("nom", "message"),
    [
        (None, MSG_REFERENCE),
        ("invite", MSG_LECTURE_SEULE),
        ("supervisor", MSG_LECTURE_SEULE),
        ("supprime", MSG_LECTURE_SEULE),
    ],
)
async def test_reference_refusee(kanban: Kanban, nom: str | None, message: str) -> None:
    """CA13, 5.4 : le système et les lecteurs ; rien n'est créé."""
    recu = await _refus(
        kanban, nom, "create_ticket", titre="Ranger", projet="maison", reference="r1"
    )
    assert recu == message


async def test_acteur_inconnu_refuse() -> None:
    """5.4 : jamais produit par une action, refusé par prudence."""
    with pytest.raises(NonAutorise, match=MSG_MES_TACHES):
        verifier_mes_taches(acteur_inconnu())
    with pytest.raises(NonAutorise, match=MSG_REFERENCE):
        verifier_reference(acteur_inconnu())
