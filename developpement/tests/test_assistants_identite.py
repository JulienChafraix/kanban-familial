"""Lot P3-n : identité et comptes autorisés (CA24 à CA26)."""

from __future__ import annotations

from typing import Any

from homeassistant.core import Context, HomeAssistant
from homeassistant.helpers import llm
import pytest

from custom_components.kanban_familial.const import PREFIXE_GESTE

from .aide_assistants import TOUS_LES_GESTES, allumer, appeler, ok, refus, regler
from .conftest import Kanban

pytestmark = pytest.mark.usefixtures("langue_fr")

# Arguments valides de chaque geste (aperçu : rien n'est écrit).
ARGS: dict[str, dict[str, Any]] = {
    "mes_taches": {},
    "taches": {},
    "chercher": {"text": "vélo"},
    "tache": {"ticket": "<e1>"},
    "famille": {},
    "envies": {},
    "creer": {"title": "Acheter du pain"},
    "deplacer": {"ticket": "<e1>", "column": "doing"},
    "prendre": {"ticket": "<groupe_parents>"},
    "assigner": {"ticket": "<e1>", "for": ["Enfant 2"]},
    "modifier": {"ticket": "<e1>", "title": "Ranger"},
    "noter": {"ticket": "<e1>", "note": "Bientôt"},
    "archiver": {"ticket": "<e1>"},
}


def _args(k: Kanban, geste: str) -> dict[str, Any]:
    return {
        cle: k.tickets[v[1:-1]] if isinstance(v, str) and v.startswith("<") else v
        for cle, v in ARGS[geste].items()
    }


@pytest.fixture
async def assistants(hass: HomeAssistant, kanban: Kanban) -> Kanban:
    """Assistants allumés, étoiles partagées (les 13 gestes)."""
    await allumer(hass, kanban.manager, etoiles=True)
    return kanban


@pytest.mark.parametrize("geste", TOUS_LES_GESTES)
@pytest.mark.parametrize("compte", ["enfant_lie", "invite", "tablette", "supervisor"])
async def test_comptes_refuses(
    hass: HomeAssistant, assistants: Kanban, compte: str, geste: str
) -> None:
    """CA25 : enfant lié, lecteur, écran partagé, compte système : refus poli
    pour chaque geste, journalisé."""
    code = await refus(
        hass, assistants.utilisateurs[compte], geste, **_args(assistants, geste)
    )
    assert code == "assistant_compte_refuse"
    ligne = assistants.manager.journal_assistants()[0]
    assert (ligne.geste, ligne.resultat.value, ligne.code) == (
        geste,
        "refus",
        "assistant_compte_refuse",
    )
    assert ligne.compte == assistants.utilisateurs[compte].name


@pytest.mark.parametrize("geste", TOUS_LES_GESTES)
async def test_parent_non_coche(
    hass: HomeAssistant, assistants: Kanban, geste: str
) -> None:
    """CA25 : un parent décoché est refusé pour chaque geste."""
    k = assistants
    await regler(hass, k.manager, comptes=[k.utilisateurs["parent_admin"].id])
    code = await refus(hass, k.utilisateurs["parent"], geste, **_args(k, geste))
    assert code == "assistant_compte_refuse"


@pytest.mark.parametrize("geste", TOUS_LES_GESTES)
@pytest.mark.parametrize("compte", ["parent", "parent_admin", "admin"])
async def test_parents_coches(
    hass: HomeAssistant, assistants: Kanban, compte: str, geste: str
) -> None:
    """CA24 : parent lié coché et admin non lié coché agissent en parent."""
    resultat = await appeler(
        hass, assistants.utilisateurs[compte], geste, **_args(assistants, geste)
    )
    if compte == "admin" and geste == "prendre":
        # Un parent sans membre ne prend pas une tâche de groupe.
        assert resultat.data["refus"]["code"] == "unauthorized"
        return
    assert not resultat.error, resultat.data
    assert resultat.data.get("refus") is None


async def test_utilisateur_inconnu(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA24 : un identifiant de compte qui n'existe pas : ``unauthorized``."""
    api = await llm.async_get_api(
        hass,
        "kanban_familial",
        llm.LLMContext(
            platform="conversation",
            context=Context(user_id="inexistant"),
            language="fr",
            assistant="conversation",
            device_id=None,
        ),
    )
    outil = next(t for t in api.tools if t.name == f"{PREFIXE_GESTE}creer")
    resultat = await outil.async_call(
        hass,
        llm.ToolInput(tool_name=outil.name, tool_args={"title": "X"}),
        api.llm_context,
    )
    assert resultat.data["code"] == "unauthorized"


async def test_satellite_idee(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA26 : sans compte, l'idée va dans Idées ; aucune lecture."""
    k = assistants
    apercu = await ok(hass, None, "creer", title="Faire un gâteau")
    assert apercu["tache"]["colonne"]["code"] == "idea"
    cree = await ok(hass, None, "creer", title="Faire un gâteau", confirm=True)
    ticket = k.manager.ticket(cree["tache"]["ticket"])
    assert (ticket.statut.value, ticket.cree_par, ticket.nature.value) == (
        "idee",
        None,
        "obligatoire",
    )
    for geste in ("mes_taches", "taches", "famille"):
        assert await refus(hass, None, geste) == "assistant_compte_refuse"
    # Un champ hors du schéma réduit est refusé par les droits.
    assert (
        await refus(hass, None, "creer", title="X", priority="high", confirm=True)
        == "unauthorized"
    )


async def test_satellite_boite_fermee(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA26 : boîte à idées fermée : refus."""
    await assistants.manager.async_modifier_reglages(boite_a_idees=False)
    apercu = await ok(hass, None, "creer", title="Faire un gâteau")
    assert apercu["refus"]["code"] == "conflict"
    assert (
        await refus(hass, None, "creer", title="Faire un gâteau", confirm=True)
        == "conflict"
    )


async def test_satellite_lecture_seule(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA26 : « Lire seulement » : même l'idée est refusée."""
    await regler(hass, assistants.manager, mode="lire")
    assert (
        await refus(hass, None, "creer", title="Faire un gâteau")
        == "assistant_lecture_seule"
    )
