"""Lot P3-n : identité et comptes autorisés (CA24 à CA26)."""

from __future__ import annotations

from typing import Any

from homeassistant.core import Context, HomeAssistant
from homeassistant.helpers import llm
import pytest

from custom_components.kanban_familial.const import PREFIXE_GESTE

from .aide_assistants import TOUS_LES_GESTES, allumer, appeler, ok, refus, regler
from .common import donner_etoiles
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


@pytest.mark.parametrize("geste", TOUS_LES_GESTES)
async def test_compte_d_un_membre_archive(
    hass: HomeAssistant, assistants: Kanban, geste: str
) -> None:
    """M7 : un compte lié à un membre archivé (encore coché) est refusé pour
    chaque geste, comme dans le panneau où il ne fait plus que lire."""
    k = assistants
    await k.manager.async_archiver_membre("parent_b")
    assert k.utilisateurs["parent"].id in k.manager.reglages_assistants().comptes
    code = await refus(hass, k.utilisateurs["parent"], geste, **_args(k, geste))
    assert code == "assistant_compte_refuse"


async def test_membre_et_groupe_du_meme_nom(
    hass: HomeAssistant, assistants: Kanban
) -> None:
    """M7 : ``for`` désigne un membre et un groupe du même nom : refus avec
    les deux choix, sans identifiant interne."""
    k = assistants
    parent = k.utilisateurs["parent"]
    groupe = await k.manager.async_creer_groupe(nom="Enfant 1", membres=["enfant_1"])
    resultat = await appeler(
        hass, parent, "creer", title="Ranger", **{"for": ["enfant 1"]}
    )
    assert resultat.data["code"] == "invalid_format"
    message = resultat.data["message"]
    assert (
        "membre Enfant 1 (enfant, groupes Enfants, Tout le monde et Enfant 1)"
        in message
    )
    assert "groupe Enfant 1 (Enfant 1)" in message
    assert "enfant_1" not in message
    assert groupe.id not in message
    # Même identifiant pour les deux (slug du nom) : toujours ambigu.
    assert groupe.id == "enfant_1"
    meme_id = await appeler(
        hass, parent, "creer", title="Ranger", **{"for": ["enfant_1"]}
    )
    assert meme_id.data["code"] == "invalid_format"
    # Le groupe renommé : « Enfant 1 » ne désigne plus que le membre.
    await k.manager.async_modifier_groupe(groupe.id, nom="Petits")
    seul = await ok(hass, parent, "creer", title="Ranger", **{"for": ["Enfant 1"]})
    assert (seul["tache"]["assignes"], seul["tache"]["groupe"]) == (["Enfant 1"], None)


async def test_identifiant_exact_d_un_seul(
    hass: HomeAssistant, assistants: Kanban
) -> None:
    """M7 : un nom porté par un membre et un groupe, mais identifiant exact
    de l'un seulement (renommages) : c'est celui-là."""
    k = assistants
    parent = k.utilisateurs["parent"]
    membre = await k.manager.async_creer_membre(
        prenom="Q", role="enfant", couleur="#123456"
    )
    await k.manager.async_modifier_membre(membre.id, prenom="Bob")
    bob = await k.manager.async_creer_groupe(nom="Bob", membres=["enfant_1"])
    au_groupe = await ok(hass, parent, "creer", title="X", **{"for": [bob.id]})
    assert au_groupe["tache"]["groupe"] == "Bob"
    autre = await k.manager.async_creer_groupe(nom="W", membres=["enfant_1"])
    await k.manager.async_modifier_groupe(autre.id, nom="Enfant 2")
    au_membre = await ok(hass, parent, "creer", title="X", **{"for": ["enfant_2"]})
    assert (au_membre["tache"]["assignes"], au_membre["tache"]["groupe"]) == (
        ["Enfant 2"],
        None,
    )


async def test_membre_archive_et_groupe_du_meme_nom(
    hass: HomeAssistant, assistants: Kanban
) -> None:
    """M7 : un membre archivé du même nom qu'un groupe : ambigu aussi, le
    membre marqué « archivé »."""
    k = assistants
    membre = await k.manager.async_creer_membre(
        prenom="Cousins", role="enfant", couleur="#123456"
    )
    await k.manager.async_archiver_membre(membre.id)
    await k.manager.async_creer_groupe(nom="Cousins", membres=["enfant_2"])
    resultat = await appeler(
        hass, k.utilisateurs["parent"], "creer", title="X", **{"for": ["Cousins"]}
    )
    assert "membre Cousins (enfant, archivé)" in resultat.data["message"]


async def test_prenoms_ambigus_sans_identifiant(
    hass: HomeAssistant, assistants: Kanban
) -> None:
    """M6 : deux membres du même prénom : le refus les distingue par le rôle
    et les groupes, jamais par leur identifiant interne ; idem en anglais."""
    k = assistants
    parent = k.utilisateurs["parent"]
    autre = await k.manager.async_creer_membre(
        prenom="Parent B", role="enfant", couleur="#123456"
    )
    resultat = await appeler(hass, parent, "taches", member="Parent B")
    message = resultat.data["message"]
    assert resultat.data["code"] == "invalid_format"
    assert "membre Parent B (parent, groupes Parents et Tout le monde)" in message
    assert "membre Parent B (enfant, groupes Enfants et Tout le monde)" in message
    assert "parent_b" not in message
    assert autre.id not in message
    await k.manager.async_modifier_reglages(langue="en")
    anglais = await appeler(hass, parent, "taches", member="Parent B")
    assert (
        "member Parent B (child, groups Enfants and Tout le monde)"
        in anglais.data["message"]
    )


async def test_groupes_et_projets_ambigus(
    hass: HomeAssistant, assistants: Kanban
) -> None:
    """M6 : groupes et projets homonymes, distingués sans identifiant."""
    k = assistants
    parent = k.utilisateurs["parent"]
    un = await k.manager.async_creer_groupe(nom="Équipe", membres=["enfant_1"])
    deux = await k.manager.async_creer_groupe(nom="ÉQUIPE", membres=[])
    resultat = await appeler(hass, parent, "taches", group="Equipe")
    message = resultat.data["message"]
    assert "groupe Équipe (Enfant 1)" in message
    assert "groupe ÉQUIPE (vide)" in message
    assert un.id not in message
    assert deux.id not in message
    projet = await k.manager.async_creer_projet("maison", "mdi:home", "#123456")
    resultat = await appeler(hass, parent, "creer", title="X", project="Maison")
    message = resultat.data["message"]
    assert "projet Maison (" in message
    assert "projet maison (0 tâche)" in message
    assert projet.id not in message


async def test_archives_homonymes_ambigus(
    hass: HomeAssistant, assistants: Kanban
) -> None:
    """m2 : aucun actif ne porte le nom, plusieurs archivés oui : ambigu,
    chaque choix marqué « archivé », sans identifiant interne."""
    k = assistants
    parent = k.utilisateurs["parent"]
    ids = []
    for _ in range(2):
        membre = await k.manager.async_creer_membre(
            prenom="Cousin", role="enfant", couleur="#123456"
        )
        await k.manager.async_archiver_membre(membre.id)
        ids.append(membre.id)
    resultat = await appeler(hass, parent, "taches", member="Cousin")
    assert resultat.data["code"] == "invalid_format"
    message = resultat.data["message"]
    assert message.count("membre Cousin (enfant, archivé)") == 2
    assert all(i not in message for i in ids)
    # Un seul archivé : c'est lui (règle commune), sans refus.
    await k.manager.async_archiver_membre(ids[1], False)
    await k.manager.async_modifier_membre(ids[1], prenom="Cousine")
    assert (await ok(hass, parent, "taches", member="Cousin"))["total"] == 0


async def test_projets_homonymes_sans_envie_ni_satellite(
    hass: HomeAssistant, assistants: Kanban
) -> None:
    """m3 : le nombre de tâches d'un projet homonyme ne compte pas les envies
    quand « Étoiles et envies » est éteint ; un appel sans compte n'a pas de
    nombre du tout."""
    k = assistants
    parent = k.utilisateurs["parent"]
    await regler(hass, k.manager, etoiles=False)
    await k.manager.async_creer_projet("maison", "mdi:home", "#123456")
    nombre = sum(1 for t in k.manager.tickets_actifs() if t.projet == "maison")
    await donner_etoiles(k.manager, "enfant_1", 5)
    await k.manager.async_proposer_envie("enfant_1", "Choisir le film", "🎬", "maison")
    eteint = await appeler(hass, parent, "creer", title="X", project="Maison")
    assert f"projet Maison ({nombre} tâches)" in eteint.data["message"]
    await regler(hass, k.manager, etoiles=True)
    allume = await appeler(hass, parent, "creer", title="X", project="Maison")
    assert f"projet Maison ({nombre + 1} tâches)" in allume.data["message"]
    satellite = await appeler(hass, None, "creer", title="X", project="Maison")
    assert satellite.data["code"] == "invalid_format"
    assert "projet Maison;" in satellite.data["message"] or (
        "projet Maison." in satellite.data["message"]
    )
    assert "tâche" not in satellite.data["message"]
