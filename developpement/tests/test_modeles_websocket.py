"""API WebSocket des modèles de tâches (lot P3-e) : CA18.

Le nombre de commandes (43), les schémas génériques (clé en trop, champ obligatoire, ``au_moins_un``) des
sept commandes sont couverts par ``test_websocket_api.py`` ; les droits par
profil, par ``test_matrice_commandes.py`` et ``test_modeles_droits.py``.
"""

from __future__ import annotations

from typing import Any

from freezegun.api import FrozenDateTimeFactory
import pytest

from custom_components.kanban_familial import websocket
from custom_components.kanban_familial.exceptions import NonAutorise

from .common import LUNDI_10H
from .conftest import Kanban

# Lot P3-f : textes français (système HA en français, réglage « auto »).
pytestmark = pytest.mark.usefixtures("langue_fr")

LINGE: dict[str, Any] = {
    "contenu": {"titre": "Ranger son linge", "projet": "maison", "picto": "🧺"},
    "pour": "chacun",
    "membres": ["enfant_1", "enfant_2"],
    "echeance": {"type": "aujourd_hui"},
}


@pytest.fixture
async def tableau(kanban: Kanban, freezer: FrozenDateTimeFactory) -> Kanban:
    """Le tableau de test, à Paris, le lundi 30/11/2026 à 10 h."""
    await kanban.hass.config.async_set_time_zone("Europe/Paris")
    freezer.move_to(LUNDI_10H)
    return kanban


async def _creer(kanban: Kanban, **champs: Any) -> dict[str, Any]:
    parent = await kanban.client("parent_admin")
    modele = (await parent.ok("modele/creer", **{**LINGE, **champs}))["modele"]
    kanban.modeles[modele["nom"]] = modele["id"]
    return modele


# ---------------------------------------------------------------------------
# Commandes
# ---------------------------------------------------------------------------


async def test_creer_et_modifier(tableau: Kanban) -> None:
    """CA18 : la réponse porte le modèle ; ``cree_par`` = le parent."""
    modele = await _creer(tableau)
    assert (modele["nom"], modele["version"], modele["cree_par"]) == (
        "Ranger son linge",
        1,
        "parent_a",
    )
    parent = await tableau.client("parent")
    modifie = (
        await parent.ok(
            "modele/modifier", modele_id=modele["id"], version=1, nom="Linge"
        )
    )["modele"]
    assert (modifie["nom"], modifie["version"]) == ("Linge", 2)
    perimee = await parent.erreur(
        "modele/modifier", modele_id=modele["id"], version=1, nom="X"
    )
    assert perimee["code"] == "version_conflict"
    assert perimee["message"].startswith("Ce modèle a été modifié entre-temps")
    absent = await parent.erreur("modele/modifier", modele_id="x", version=1, nom="X")
    assert absent["code"] == "not_found"


@pytest.mark.parametrize(
    ("champs", "code", "champ"),
    [
        ({"nom": "x" * 61}, "invalid_format", "nom"),
        ({"pour": "personne"}, "invalid_format", "pour"),
        ({"membres": [f"m{i}" for i in range(21)]}, "invalid_format", "membres"),
        (
            {"echeance": {"type": "dans_n_jours", "jours": 366}},
            "invalid_format",
            "echeance.jours",
        ),
        ({"echeance": {"type": "plus_tard"}}, "invalid_format", "echeance.type"),
        ({"membres": []}, "invalid_format", "membres"),
        ({"membres": ["inconnu"]}, "invalid_format", "membres"),
        (
            {"contenu": {"titre": "Linge", "projet": "maison", "groupe": "enfants"}},
            "invalid_format",
            "contenu.groupe",
        ),
        (
            {"echeance": {"type": "dans_n_jours"}},
            "invalid_format",
            "echeance.jours",
        ),
    ],
)
async def test_creer_refus(
    tableau: Kanban, champs: dict[str, Any], code: str, champ: str
) -> None:
    """CA18 : schéma et règles croisées refusés, avec le champ en cause."""
    parent = await tableau.client("parent_admin")
    erreur = await parent.erreur("modele/creer", **{**LINGE, **champs})
    assert erreur["code"] == code
    assert champ in erreur.get("champs", [champ]), erreur
    assert champ in erreur["message"] or erreur.get("champs") == [champ]
    assert tableau.manager.modeles() == []


async def test_creer_sans_nom_long_titre(tableau: Kanban) -> None:
    """Relecture P3-e : sans ``nom``, un titre de 80 caractères est accepté ;
    le nom est le titre coupé à 60 caractères."""
    titre = "Ranger " + "x" * 73
    parent = await tableau.client("parent_admin")
    modele = (
        await parent.ok(
            "modele/creer", **{**LINGE, "contenu": {**LINGE["contenu"], "titre": titre}}
        )
    )["modele"]
    assert modele["nom"] == titre[:60]
    assert modele["contenu"]["titre"] == titre


async def test_archiver_supprimer_ordonner(tableau: Kanban) -> None:
    """CA18 : archiver, désarchiver, ordonner (liste fausse : conflict), supprimer."""
    a = await _creer(tableau)
    b = await _creer(tableau, nom="Linge 2")
    parent = await tableau.client("parent_admin")
    ordre = await parent.ok("modele/ordonner", modele_ids=[b["id"], a["id"]])
    assert [m["id"] for m in ordre["modeles"]] == [b["id"], a["id"]]
    faux = await parent.erreur("modele/ordonner", modele_ids=[a["id"]])
    assert faux["code"] == "conflict"
    version = tableau.manager.modele(a["id"]).version
    archive = await parent.ok("modele/archiver", modele_id=a["id"], version=version)
    assert archive["modele"]["archive"] is True
    deja = await parent.erreur(
        "modele/archiver", modele_id=a["id"], version=version + 1
    )
    assert deja["code"] == "conflict"
    retour = await parent.ok(
        "modele/archiver", modele_id=a["id"], version=version + 1, archive=False
    )
    assert retour["modele"]["archive"] is False
    assert (
        await parent.ok("modele/supprimer", modele_id=a["id"], version=version + 2)
        is None
    )
    assert [m.id for m in tableau.manager.modeles()] == [b["id"]]


async def test_appliquer_et_annuler(tableau: Kanban) -> None:
    """CA18 : réponse d'application, puis « Annuler »."""
    modele = await _creer(tableau)
    parent = await tableau.client("parent")
    resultat = await parent.ok("modele/appliquer", modele_id=modele["id"])
    assert resultat["message"] == (
        "« Ranger son linge » créé pour Enfant 1 et Enfant 2."
    )
    assert resultat["ticket_ids"] == [t["id"] for t in resultat["tickets"]]
    assert (resultat["membres_sautes"], resultat["tickets_existants"]) == ([], [])
    premier = resultat["tickets"][0]
    assert (premier["modele_id"], premier["cree_par"], premier["echeance"]) == (
        modele["id"],
        "parent_b",
        {"date": "2026-11-30", "heure": None},
    )
    encore = await parent.ok(
        "modele/appliquer",
        modele_id=modele["id"],
        membres=["enfant_1", "parent_a"],
        echeance={"type": "demain"},
    )
    assert encore["membres_sautes"] == ["enfant_1"]
    assert encore["tickets_existants"] == [premier["id"]]
    assert encore["tickets"][0]["echeance"]["date"] == "2026-12-01"
    annule = await parent.ok(
        "modele/annuler",
        tickets=[
            {"ticket_id": t["id"], "version": t["version"]} for t in resultat["tickets"]
        ],
    )
    assert annule == {
        "archives": resultat["ticket_ids"],
        "gardes": [],
        "message": "Annulé.",
    }
    rien = await parent.ok(
        "modele/annuler", tickets=[{"ticket_id": premier["id"], "version": 1}]
    )
    assert rien["message"] == "Rien à annuler : les tickets ont déjà été modifiés."
    vide = await parent.erreur("modele/annuler", tickets=[])
    assert vide["code"] == "invalid_format"
    trop = await parent.erreur(
        "modele/annuler",
        tickets=[{"ticket_id": f"t{i}", "version": 1} for i in range(51)],
    )
    assert trop["code"] == "invalid_format"
    absent = await parent.erreur("modele/appliquer", modele_id="absent")
    assert absent["code"] == "not_found"
    aucun = await parent.erreur("modele/appliquer", modele_id=modele["id"], membres=[])
    assert aucun["code"] == "invalid_format"


# ---------------------------------------------------------------------------
# Instantané et abonnement : les modèles ne vont qu'aux parents
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("compte", "voit"),
    [
        ("parent_admin", True),
        ("parent", True),
        ("admin", True),
        ("enfant_lie", False),
        ("tablette", False),
        ("invite", False),
    ],
)
async def test_instantane(tableau: Kanban, compte: str, voit: bool) -> None:
    """CA18 : ``modeles`` pour un parent (ou un admin non lié), ``[]`` sinon."""
    modele = await _creer(tableau)
    client = await tableau.client(compte)
    resultat = await client.envoyer("tableau")
    if not resultat["success"]:
        # Un compte sans droit de lecture ne reçoit rien du tout.
        assert not voit
        return
    attendus = [modele["id"]] if voit else []
    assert [m["id"] for m in resultat["result"]["modeles"]] == attendus


async def test_evenements_filtres(tableau: Kanban) -> None:
    """CA18 : les événements ``modele`` vont aux parents ; les tickets à tous."""
    parent = await tableau.client("parent")
    enfant = await tableau.client("enfant_lie")
    tablette = await tableau.client("tablette")
    abo_parent, instantane = await parent.abonner()
    assert instantane["modeles"] == []
    abo_enfant, instantane_enfant = await enfant.abonner()
    assert instantane_enfant["modeles"] == []
    abo_tablette, _ = await tablette.abonner()
    modele = await _creer(tableau)
    (cree,) = await parent.evenements_en_attente(abo_parent)
    assert [(c["collection"], c["action"]) for c in cree["changements"]] == [
        ("modele", "cree")
    ]
    assert await enfant.evenements_en_attente(abo_enfant) == []
    assert await tablette.evenements_en_attente(abo_tablette) == []
    await parent.ok("modele/appliquer", modele_id=modele["id"])
    for client, abonnement in (
        (parent, abo_parent),
        (enfant, abo_enfant),
        (tablette, abo_tablette),
    ):
        (evenement,) = await client.evenements_en_attente(abonnement)
        assert [c["objet"]["modele_id"] for c in evenement["changements"]] == [
            modele["id"],
            modele["id"],
        ]


async def test_parent_delie_en_cours(tableau: Kanban) -> None:
    """CA18, CL9 : un parent délié pendant l'abonnement ne reçoit plus les modèles."""
    parent = await tableau.client("parent")
    abonnement, _ = await parent.abonner()
    admin = await tableau.client("parent_admin")
    await admin.ok("membre/modifier", membre_id="parent_b", utilisateur_id=None)
    await parent.evenements_en_attente(abonnement)
    await _creer(tableau)
    assert await parent.evenements_en_attente(abonnement) == []


async def test_acteur_incalculable_ne_recoit_aucun_modele(
    tableau: Kanban, monkeypatch: pytest.MonkeyPatch
) -> None:
    """CA18 : si l'acteur d'un abonné ne se calcule plus (entrée en
    déchargement), il ne reçoit aucun modèle, sans erreur (relecture P3-h,
    couverture du repli de l'abonnement)."""
    parent = await tableau.client("parent")
    abonnement, _ = await parent.abonner()

    def refus(*_args: Any) -> Any:
        raise NonAutorise("Acteur incalculable.")

    monkeypatch.setattr(websocket, "resoudre_acteur", refus)
    await tableau.manager.async_creer_modele(
        LINGE["contenu"], LINGE["pour"], membres=LINGE["membres"]
    )
    # Les commandes suivantes du client recalculent l'acteur normalement.
    monkeypatch.undo()
    assert await parent.evenements_en_attente(abonnement) == []
