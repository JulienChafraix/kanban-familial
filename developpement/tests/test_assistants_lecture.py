"""Lot P3-n : gestes de lecture et données envoyées (CA8 à CA13, CA28, CA29)."""

from __future__ import annotations

from datetime import timedelta
import json
from pathlib import Path
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util
import pytest

from custom_components.kanban_familial.assistants.lecture import (
    correspond,
    normaliser,
)
from custom_components.kanban_familial.models import Ticket

from .aide_assistants import allumer, appeler, ok, refus, regler
from .common import donner_etoiles
from .conftest import Kanban

pytestmark = pytest.mark.usefixtures("langue_fr")

CAS_RECHERCHE = json.loads(
    (Path(__file__).parent / "cas_recherche.json").read_text("utf-8")
)

# Clés qui ne doivent jamais partir chez un fournisseur d'IA (CA28).
CLES_INTERDITES = {
    "avatar",
    "avatar_kawaii",
    "couleur",
    "picto",
    "icone",
    "utilisateur_id",
    "person",
    "notifications_coupees",
    "reglages",
    "mouvements",
    "mouvements_etoiles",
    "comptes",
}
CLES_ETOILES = {"etoile", "etoiles", "envie", "envies", "soldes", "prix"}


def _cles(valeur: Any) -> set[str]:
    """Toutes les clés d'une réponse, à toute profondeur."""
    if isinstance(valeur, dict):
        return set(valeur) | {c for v in valeur.values() for c in _cles(v)}
    if isinstance(valeur, list):
        return {c for v in valeur for c in _cles(v)}
    return set()


def _valeurs(valeur: Any) -> list[Any]:
    """Toutes les valeurs simples d'une réponse."""
    if isinstance(valeur, dict):
        return [x for v in valeur.values() for x in _valeurs(v)]
    if isinstance(valeur, list):
        return [x for v in valeur for x in _valeurs(v)]
    return [valeur]


def _titres(donnees: dict[str, Any], cle: str = "taches") -> list[str]:
    return [t["texte_libre"]["titre"] for t in donnees[cle]]


@pytest.fixture
async def assistants(hass: HomeAssistant, kanban: Kanban) -> Kanban:
    """Le tableau de test, assistants allumés."""
    await allumer(hass, kanban.manager)
    return kanban


async def test_mes_taches(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA8 : les tâches de Parent B et celles de son groupe à prendre."""
    manager = assistants.manager
    aujourd_hui = dt_util.now().date()
    await manager.async_creer_ticket(
        "Appeler le plombier",
        "maison",
        assignes=["parent_b"],
        echeance={"date": aujourd_hui.isoformat()},
    )
    await manager.async_creer_ticket(
        "Trier les papiers",
        "maison",
        assignes=["parent_b"],
        echeance={"date": (aujourd_hui + timedelta(days=40)).isoformat()},
    )
    parent = assistants.utilisateurs["parent"]
    tout = await ok(hass, parent, "mes_taches")
    assert _titres(tout, "a_moi") == ["Appeler le plombier", "Trier les papiers"]
    assert _titres(tout, "a_prendre") == ["Payer la cantine"]
    assert (tout["total"], tout["tronque"]) == (3, False)
    jour = await ok(hass, parent, "mes_taches", when="today")
    assert _titres(jour, "a_moi") == ["Appeler le plombier"]
    assert jour["a_prendre"] == []
    semaine = await ok(hass, parent, "mes_taches", when="week")
    assert _titres(semaine, "a_moi") == ["Appeler le plombier"]
    retard = await ok(hass, parent, "mes_taches", when="overdue")
    assert retard["a_moi"] == []
    faites = await ok(hass, parent, "mes_taches", columns=["done"])
    assert faites["a_moi"] == []


async def test_mes_taches_admin_non_lie(
    hass: HomeAssistant, assistants: Kanban
) -> None:
    """CA8 : un administrateur non lié n'a pas de tâches à lui."""
    donnees = await ok(hass, assistants.utilisateurs["admin"], "mes_taches")
    assert "aucun membre" in donnees["message"]
    assert donnees["a_moi"] == donnees["a_prendre"] == []


async def test_taches_filtres(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA9 : membre, groupe, projet, colonne, priorité ; Fait exclu par défaut."""
    parent = assistants.utilisateurs["parent"]
    enfant = await ok(hass, parent, "taches", member="Enfant 1")
    assert set(_titres(enfant)) == {"Ranger la chambre", "Jeu", "Réparer le vélo"}
    attente = await ok(hass, parent, "taches", member="enfant_1", column="waiting")
    assert _titres(attente) == ["Réparer le vélo"]
    groupe = await ok(hass, parent, "taches", group="Enfants")
    assert set(_titres(groupe)) == {"Vider le lave-vaisselle", "Cabane"}
    faites = await ok(hass, parent, "taches", column="done")
    assert _titres(faites) == ["Arroser"]
    projet = await ok(hass, parent, "taches", project="Quotidien")
    assert projet["taches"] == []
    haute = await ok(hass, parent, "taches", priority="high")
    assert haute["total"] == 0
    assert await refus(hass, parent, "taches", member="Personne") == "not_found"
    assert await refus(hass, parent, "taches", limit=0) == "invalid_format"


async def test_taches_au_plus_50(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA9 : 50 tâches au plus, avec le total et ``tronque``."""
    for n in range(55):
        await assistants.manager.async_creer_ticket(f"Tâche {n}", "quotidien")
    parent = assistants.utilisateurs["parent"]
    donnees = await ok(hass, parent, "taches", project="quotidien")
    assert len(donnees["taches"]) == 50
    assert (donnees["total"], donnees["tronque"]) == (55, True)
    court = await ok(hass, parent, "taches", project="quotidien", limit=3)
    assert len(court["taches"]) == 3


async def test_mes_taches_au_plus_50(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA8 : à moi d'abord, puis à prendre, 50 en tout."""
    for n in range(48):
        await assistants.manager.async_creer_ticket(
            f"Course {n}", "quotidien", assignes=["parent_b"]
        )
    for n in range(4):
        await assistants.manager.async_creer_ticket(
            f"Commun {n}", "quotidien", groupe="parents"
        )
    donnees = await ok(hass, assistants.utilisateurs["parent"], "mes_taches")
    assert len(donnees["a_moi"]) == 48
    assert len(donnees["a_prendre"]) == 2
    assert (donnees["total"], donnees["tronque"]) == (53, True)


@pytest.mark.parametrize("cas", CAS_RECHERCHE, ids=lambda c: c["texte"])
def test_regle_du_mot(cas: dict[str, Any]) -> None:
    """CA10 : même table de cas que le panneau (``vues.ts``)."""
    ticket = Ticket.from_dict(
        {
            "id": "t",
            "titre": cas["titre"],
            "projet": "maison",
            "etiquettes": cas["etiquettes"],
            "ordre": 1,
            "cree_le": "2026-01-01T00:00:00+00:00",
            "maj_le": "2026-01-01T00:00:00+00:00",
        }
    )
    assert correspond(ticket, cas["texte"]) is cas["attendu"]


def test_normaliser() -> None:
    """Casse et accents ignorés, comme ``normaliser`` du panneau."""
    assert normaliser("  Ça Évolue ") == "ca evolue"


async def test_chercher(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA10 : mots dans le désordre, accents ignorés, 10 au plus, Fait à part."""
    parent = assistants.utilisateurs["parent"]
    velo = await ok(hass, parent, "chercher", text="VELO reparer")
    assert _titres(velo) == ["Réparer le vélo"]
    trouvee = velo["taches"][0]
    assert {"projet", "assignes", "echeance", "colonne"} <= set(trouvee)
    assert await ok(hass, parent, "chercher", text="arroser") == {
        "taches": [],
        "total": 0,
        "tronque": False,
        "note": pytest.approx(velo["note"]),
    }
    faites = await ok(hass, parent, "chercher", text="arroser", include_done=True)
    assert _titres(faites) == ["Arroser"]
    for n in range(12):
        await assistants.manager.async_creer_ticket(f"Lessive {n}", "maison")
    lessives = await ok(hass, parent, "chercher", text="lessive")
    assert len(lessives["taches"]) == 10
    assert (lessives["total"], lessives["tronque"]) == (12, True)


async def test_archives_de_plus_de_30_jours(
    hass: HomeAssistant, assistants: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """CA28 : une tâche archivée depuis plus de 30 jours ne part jamais."""
    manager = assistants.manager
    ticket = await manager.async_creer_ticket("Ranger le grenier", "maison")
    await manager.async_archiver_ticket(ticket.id)
    parent = assistants.utilisateurs["parent"]
    recente = await ok(hass, parent, "chercher", text="grenier", include_done=True)
    assert recente["taches"][0]["archivee"] is True
    assert (await ok(hass, parent, "tache", ticket=ticket.id))["tache"]
    freezer.tick(timedelta(days=31))
    ancienne = await ok(hass, parent, "chercher", text="grenier", include_done=True)
    assert ancienne["taches"] == []
    assert await refus(hass, parent, "tache", ticket=ticket.id) == "not_found"


async def test_tache(hass: HomeAssistant, kanban_poubelles: Kanban) -> None:
    """CA11 : fiche filtrée, récurrence en clair, motif et relance."""
    await allumer(hass, kanban_poubelles.manager)
    parent = kanban_poubelles.utilisateurs["parent"]
    carte = await ok(hass, parent, "tache", ticket=kanban_poubelles.tickets["carte_1"])
    fiche = carte["tache"]
    assert fiche["texte_libre"] == {
        "titre": "Sortir les poubelles",
        "description": "Le bac jaune aussi",
    }
    assert fiche["recurrence"] == "chaque lundi et jeudi"
    assert fiche["assignes"] == ["Enfant 1"]
    assert fiche["colonne"] == {"code": "todo", "libelle": "À faire"}
    assert fiche["priorite"] == "high"
    assert fiche["echeance"]["heure"] == "20:00"
    assert fiche["echeance"]["jour"].startswith("lundi ")
    assert fiche["fait_le"] is None
    attente = await ok(
        hass, parent, "tache", ticket=kanban_poubelles.tickets["attente"]
    )
    assert attente["tache"]["texte_libre"]["motif"] == "Pièce commandée"
    assert attente["tache"]["attente"] == {"relance": None}
    assert attente["note"].startswith("Les champs sous texte_libre")


async def test_tache_prise(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA11 : qui l'a prise, par son prénom."""
    manager = assistants.manager
    ident = assistants.tickets["groupe_parents"]
    await manager.async_prendre_ticket(ident, "parent_a")
    fiche = await ok(hass, assistants.utilisateurs["parent"], "tache", ticket=ident)
    assert fiche["tache"]["pris_par"] == "Parent A"
    assert fiche["tache"]["groupe"] == "Parents"


async def test_famille(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA12 : projets actifs, membres, groupes, colonnes ; sans identifiant."""
    await assistants.manager.async_modifier_projet("vacances", archive=True)
    donnees = await ok(hass, assistants.utilisateurs["parent"], "famille")
    assert [p["nom"] for p in donnees["projets"]] == ["Quotidien", "Maison", "École"]
    assert donnees["membres"] == [
        {"prenom": "Parent A", "role": "parent"},
        {"prenom": "Parent B", "role": "parent"},
        {"prenom": "Enfant 1", "role": "child"},
        {"prenom": "Enfant 2", "role": "child"},
    ]
    assert {"nom": "Enfants", "membres": ["Enfant 1", "Enfant 2"]} in donnees["groupes"]
    assert [c["libelle"] for c in donnees["colonnes"]] == [
        "Idées",
        "À faire",
        "En cours",
        "En attente",
        "Fait",
    ]


async def test_famille_en_anglais(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA31 : colonnes dans la langue du Kanban (réglage forcé)."""
    await assistants.manager.async_modifier_reglages(langue="en")
    donnees = await ok(hass, assistants.utilisateurs["parent"], "famille")
    assert [c["libelle"] for c in donnees["colonnes"]] == [
        "Ideas",
        "To do",
        "In progress",
        "Waiting",
        "Done",
    ]


async def test_envies(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA13 : envies en attente et soldes, pour un enfant ou tous."""
    manager = assistants.manager
    await donner_etoiles(manager, "enfant_1", 5)
    envie, _ = await manager.async_proposer_envie(
        "enfant_1", "Choisir le film", "🎬", "maison"
    )
    parent = assistants.utilisateurs["parent"]
    assert await refus(hass, parent, "envies") == "unauthorized"
    await regler(hass, manager, etoiles=True)
    tous = await ok(hass, parent, "envies")
    assert tous["envies"] == [
        {
            "ticket": envie.id,
            "texte_libre": {"titre": "Choisir le film"},
            "enfant": "Enfant 1",
            "prix": envie.envie.prix,
            "version": envie.version,
        }
    ]
    assert [s["enfant"] for s in tous["soldes"]] == ["Enfant 1", "Enfant 2"]
    un = await ok(hass, parent, "envies", child="Enfant 2")
    assert un["envies"] == []
    assert un["soldes"] == [{"enfant": "Enfant 2", "disponible": 0, "reserve": 0}]


async def test_aucune_donnee_interdite(
    hass: HomeAssistant, kanban_poubelles: Kanban
) -> None:
    """CA28, CA29 et CA6 : aucune clé interdite, aucun identifiant interne de
    membre ni de compte, rien sur les étoiles quand elles ne sont pas
    partagées ; textes libres sous ``texte_libre``, avec la note."""
    k = kanban_poubelles
    await allumer(hass, k.manager)
    parent = k.utilisateurs["parent"]
    reponses = [
        await ok(hass, parent, "mes_taches"),
        await ok(hass, parent, "taches"),
        await ok(hass, parent, "chercher", text="poubelles"),
        await ok(hass, parent, "tache", ticket=k.tickets["carte_1"]),
        await ok(hass, parent, "tache", ticket=k.tickets["attente"]),
        await ok(hass, parent, "famille"),
        await ok(hass, parent, "deplacer", ticket=k.tickets["e1"], column="done"),
    ]
    ids_interdits = {
        *(m.id for m in k.manager.membres()),
        *(u.id for u in k.utilisateurs.values()),
        "parents",
        "enfants",
        "tout_le_monde",
    }
    for reponse in reponses:
        cles = _cles(reponse)
        assert not cles & CLES_INTERDITES, cles & CLES_INTERDITES
        assert not cles & CLES_ETOILES, cles & CLES_ETOILES
        assert not set(map(str, _valeurs(reponse))) & ids_interdits
    for reponse in reponses[:5]:
        assert "Les champs sous texte_libre" in reponse["note"]


async def test_refus_traduit_en_anglais(
    hass: HomeAssistant, assistants: Kanban
) -> None:
    """CA31 : en anglais, le refus est traduit par code."""
    await assistants.manager.async_modifier_reglages(langue="en")
    resultat = await appeler(hass, assistants.utilisateurs["enfant_lie"], "famille")
    assert resultat.data == {
        "code": "assistant_compte_refuse",
        "message": "Assistants are not allowed for your account.",
    }
