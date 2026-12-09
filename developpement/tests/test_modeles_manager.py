"""Modèles de tâches côté gestionnaire (lot P3-e) : CA4 à CA12, CA14.

Horloge figée au lundi 30/11/2026, 10 h, heure de Paris. Modèle de
référence : « Ranger son linge » (chacun : Enfant 1 et Enfant 2,
aujourd'hui, Maison, coup de main).
"""

from __future__ import annotations

from datetime import date, time, timedelta
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial.changements import Publication
from custom_components.kanban_familial.const import Nature, Statut
from custom_components.kanban_familial.exceptions import (
    ConflitEtat,
    ConflitReference,
    ConflitVersion,
    ElementIntrouvable,
    ErreurValidation,
)
from custom_components.kanban_familial.manager import KanbanManager
from custom_components.kanban_familial.models import Echeance, ModeleTache

from .common import LUNDI_10H

# Lot P3-f : textes français (système HA en français, réglage « auto »).
pytestmark = pytest.mark.usefixtures("langue_fr")

LINGE = {
    "titre": "Ranger son linge",
    "projet": "maison",
    "picto": "🧺",
    "etiquettes": ["linge"],
    "description": "Plier et ranger.",
    "priorite": "haute",
}


@pytest.fixture
async def gestion(
    hass: HomeAssistant,
    manager: KanbanManager,
    famille: dict[str, Any],
    freezer: FrozenDateTimeFactory,
) -> KanbanManager:
    """Gestionnaire avec la famille neutre, à Paris, le lundi 30/11 à 10 h."""
    await hass.config.async_set_time_zone("Europe/Paris")
    freezer.move_to(LUNDI_10H)
    return manager


async def _linge(manager: KanbanManager, **champs: Any) -> ModeleTache:
    return await manager.async_creer_modele(
        {**LINGE, **champs.pop("contenu", {})},
        champs.pop("pour", "chacun"),
        membres=champs.pop("membres", ["enfant_1", "enfant_2"]),
        echeance=champs.pop("echeance", {"type": "aujourd_hui"}),
        cree_par=champs.pop("cree_par", "parent_a"),
        **champs,
    )


async def _table(manager: KanbanManager) -> ModeleTache:
    """Modèle « groupe » : Mettre la table, pour le groupe Enfants."""
    return await manager.async_creer_modele(
        {"titre": "Mettre la table", "projet": "maison", "groupe": "enfants"},
        "groupe",
    )


def _ecouter(manager: KanbanManager) -> list[Publication]:
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    return recues


def _resume(publication: Publication) -> list[tuple[str, str]]:
    return [(c.collection.value, c.action.value) for c in publication.changements]


# ---------------------------------------------------------------------------
# CA4 à CA7 : créer, modifier, ordonner, archiver, supprimer
# ---------------------------------------------------------------------------


async def test_creer(gestion: KanbanManager) -> None:
    """CA4 : version 1, fin de liste, nom par défaut = titre, une publication."""
    recues = _ecouter(gestion)
    linge = await _linge(gestion)
    assert (linge.nom, linge.version, linge.ordre) == ("Ranger son linge", 1, 1.0)
    assert linge.cree_par == "parent_a"
    assert _resume(recues[0]) == [("modele", "cree")]
    table = await _table(gestion)
    assert table.ordre == 2.0
    assert [m.id for m in gestion.modeles()] == [linge.id, table.id]
    nomme = await gestion.async_creer_modele(
        {"titre": "Courses", "projet": "maison"},
        "ensemble",
        nom="  ",
        membres=["parent_a"],
    )
    assert nomme.nom == "Courses"
    assert gestion.modele(linge.id) == linge
    with pytest.raises(ElementIntrouvable):
        gestion.modele("absent")


@pytest.mark.parametrize(
    ("champs", "champ"),
    [
        ({"contenu": {"projet": "inconnu"}}, "contenu.projet"),
        ({"membres": ["inconnu"]}, "membres"),
        ({"cree_par": "inconnu"}, "cree_par"),
        ({"membres": []}, "membres"),
    ],
)
async def test_creer_references(
    gestion: KanbanManager, champs: dict[str, Any], champ: str
) -> None:
    """CA4 : référence inconnue refusée, avec son champ ; rien de créé."""
    with pytest.raises(ErreurValidation) as erreur:
        await _linge(gestion, **champs)
    assert erreur.value.champ == champ
    assert gestion.modeles() == []


async def test_creer_references_archivees(gestion: KanbanManager) -> None:
    """CA4 : une nouvelle référence archivée (membre, projet, groupe) est refusée."""
    await gestion.async_archiver_membre("enfant_2")
    with pytest.raises(ErreurValidation) as erreur:
        await _linge(gestion)
    assert erreur.value.champ == "membres"
    await gestion.async_modifier_projet("vacances", archive=True)
    with pytest.raises(ErreurValidation) as erreur:
        await _linge(gestion, membres=["enfant_1"], contenu={"projet": "vacances"})
    assert erreur.value.champ == "contenu.projet"
    groupe = await gestion.async_creer_groupe("Cuisine", ["enfant_1"])
    await gestion.async_archiver_groupe(groupe.id)
    with pytest.raises(ErreurValidation) as erreur:
        await gestion.async_creer_modele(
            {"titre": "Four", "projet": "maison", "groupe": groupe.id}, "groupe"
        )
    assert erreur.value.champ == "contenu.groupe"


async def test_modifier(gestion: KanbanManager) -> None:
    """CA5 : version + 1, contenu remplacé, version périmée, nom vidé = titre."""
    linge = await _linge(gestion)
    recues = _ecouter(gestion)
    modifie = await gestion.async_modifier_modele(
        linge.id,
        version_attendue=1,
        nom="Linge",
        contenu={"titre": "Ranger le linge", "projet": "maison"},
        echeance={"type": "demain"},
    )
    assert (modifie.nom, modifie.version) == ("Linge", 2)
    assert modifie.contenu.picto is None
    assert modifie.echeance.type == "demain"
    assert _resume(recues[0]) == [("modele", "modifie")]
    with pytest.raises(ConflitVersion):
        await gestion.async_modifier_modele(linge.id, version_attendue=1, nom="X")
    vide = await gestion.async_modifier_modele(linge.id, nom="")
    assert vide.nom == "Ranger le linge"
    with pytest.raises(ErreurValidation) as erreur:
        await gestion.async_modifier_modele(linge.id, ordre=3)
    assert erreur.value.champ == "ordre"
    with pytest.raises(ElementIntrouvable):
        await gestion.async_modifier_modele("absent", nom="X")


async def test_nom_par_defaut_coupe(gestion: KanbanManager) -> None:
    """Relecture P3-e : sans nom, un long titre donne un nom de 60 caractères.

    Le titre va jusqu'à 200 caractères, le nom jusqu'à 60 : le nom par
    défaut est coupé, comme ``champsModele`` côté panneau, à la création
    comme quand on vide le nom.
    """
    titre = "Ranger " + "x" * 73
    assert len(titre) == 80
    modele = await _linge(gestion, contenu={"titre": titre})
    assert modele.nom == titre[:60]
    assert modele.contenu.titre == titre
    renomme = await gestion.async_modifier_modele(modele.id, nom="Court")
    assert renomme.nom == "Court"
    vide = await gestion.async_modifier_modele(modele.id, nom="  ")
    assert vide.nom == titre[:60]
    long_titre = await gestion.async_modifier_modele(
        modele.id, nom=None, contenu={"titre": "y" * 200, "projet": "maison"}
    )
    assert long_titre.nom == "y" * 60


async def test_message_de_conflit_selon_l_objet(gestion: KanbanManager) -> None:
    """Relecture P3-e : le conflit de version nomme l'objet (pas « ce ticket »)."""
    linge = await _linge(gestion)
    with pytest.raises(ConflitVersion) as erreur:
        await gestion.async_modifier_modele(linge.id, version_attendue=5, nom="X")
    assert str(erreur.value) == (
        "Ce modèle a été modifié entre-temps (version 1, vous aviez la 5). "
        "Rechargez-le puis recommencez."
    )
    assert (erreur.value.version_actuelle, erreur.value.version_recue) == (1, 5)
    assert erreur.value.objet == "modele"


async def test_modifier_garde_une_reference_archivee(gestion: KanbanManager) -> None:
    """CA5 : un membre archivé depuis reste permis ; un nouveau est refusé."""
    linge = await _linge(gestion)
    await gestion.async_archiver_membre("enfant_2")
    modifie = await gestion.async_modifier_modele(linge.id, nom="Linge")
    assert modifie.membres == ("enfant_1", "enfant_2")
    await gestion.async_modifier_projet("vacances", archive=True)
    with pytest.raises(ErreurValidation) as erreur:
        await gestion.async_modifier_modele(
            linge.id, contenu={"titre": "Linge", "projet": "vacances"}
        )
    assert erreur.value.champ == "contenu.projet"


async def test_ordonner(gestion: KanbanManager) -> None:
    """CA6 : 1, 2, 3 ; seuls les modèles déplacés changent ; liste fausse refusée."""
    a = await _linge(gestion)
    b = await _table(gestion)
    c = await _linge(gestion, nom="Linge 2")
    recues = _ecouter(gestion)
    ordre = await gestion.async_ordonner_modeles([a.id, c.id, b.id])
    assert [(m.id, m.ordre) for m in ordre] == [(a.id, 1.0), (c.id, 2.0), (b.id, 3.0)]
    assert gestion.modele(a.id).version == 1
    assert gestion.modele(b.id).version == 2
    assert len(recues) == 1
    assert _resume(recues[0]) == [("modele", "modifie"), ("modele", "modifie")]
    # Même ordre : rien ne se publie.
    await gestion.async_ordonner_modeles([a.id, c.id, b.id])
    assert len(recues) == 1
    for fausse in ([a.id, b.id], [a.id, b.id, c.id, c.id], [a.id, b.id, "x"]):
        with pytest.raises(ConflitEtat, match="rechargez"):
            await gestion.async_ordonner_modeles(fausse)
    # Un modèle archivé ne fait pas partie de la liste.
    await gestion.async_archiver_modele(c.id)
    await gestion.async_ordonner_modeles([b.id, a.id])
    assert [m.id for m in gestion.modeles() if not m.archive] == [b.id, a.id]


async def test_archiver_et_desarchiver(gestion: KanbanManager) -> None:
    """CA7 : archive ; désarchive en fin de liste ; déjà dans l'état : refus."""
    a = await _linge(gestion)
    b = await _table(gestion)
    recues = _ecouter(gestion)
    archive = await gestion.async_archiver_modele(a.id, version_attendue=1)
    assert (archive.archive, archive.version) == (True, 2)
    with pytest.raises(ConflitEtat):
        await gestion.async_archiver_modele(a.id)
    retour = await gestion.async_archiver_modele(a.id, False)
    assert retour.ordre > gestion.modele(b.id).ordre
    assert [m.id for m in gestion.modeles()] == [b.id, a.id]
    with pytest.raises(ConflitEtat):
        await gestion.async_archiver_modele(a.id, False)
    assert [_resume(p) for p in recues] == [
        [("modele", "archive")],
        [("modele", "desarchive")],
    ]


async def test_supprimer(gestion: KanbanManager) -> None:
    """CA7, CL6 : les tickets gardent ``modele_id`` et ne bloquent plus rien."""
    linge = await _linge(gestion)
    resultat = await gestion.async_appliquer_modele(linge.id)
    recues = _ecouter(gestion)
    with pytest.raises(ConflitVersion):
        await gestion.async_supprimer_modele(linge.id, version_attendue=2)
    await gestion.async_supprimer_modele(linge.id, version_attendue=1)
    assert _resume(recues[0]) == [("modele", "supprime")]
    assert gestion.modeles() == []
    for ticket in resultat.tickets:
        assert gestion.ticket(ticket.id).modele_id == linge.id
    autre = await _linge(gestion)
    assert len((await gestion.async_appliquer_modele(autre.id)).tickets) == 2


async def test_references_des_modeles(gestion: KanbanManager) -> None:
    """CA7 : un membre, un groupe, un projet utilisés par un modèle ne se
    suppriment pas ; l'archivage reste permis."""
    groupe = await gestion.async_creer_groupe("Cuisine", ["enfant_1"])
    projet = await gestion.async_creer_projet("Jardin", "mdi:flower", "#123456")
    await gestion.async_creer_membre(
        prenom="Enfant 3", role="enfant", couleur="#111111"
    )
    await _linge(gestion, membres=["enfant_3"], contenu={"projet": projet.id})
    await gestion.async_creer_modele(
        {"titre": "Four", "projet": "maison", "groupe": groupe.id}, "groupe"
    )
    with pytest.raises(ConflitReference, match="modèle"):
        await gestion.async_supprimer_membre("enfant_3")
    with pytest.raises(ConflitReference, match="modèle"):
        await gestion.async_supprimer_groupe(groupe.id)
    with pytest.raises(ConflitReference, match="modèle"):
        await gestion.async_supprimer_projet(projet.id)
    await gestion.async_archiver_membre("enfant_3")
    await gestion.async_archiver_groupe(groupe.id)
    await gestion.async_modifier_projet(projet.id, archive=True)


async def test_auteur_d_un_modele_reste_reserve(gestion: KanbanManager) -> None:
    """L'auteur d'un modèle ne se supprime pas en silence (référence gardée)."""
    await gestion.async_creer_membre(
        prenom="Parent C", role="parent", couleur="#222222"
    )
    await gestion.async_creer_modele(
        {"titre": "Courses", "projet": "maison"},
        "ensemble",
        membres=["parent_a"],
        cree_par="parent_c",
    )
    with pytest.raises(ConflitReference):
        await gestion.async_supprimer_membre("parent_c")


# ---------------------------------------------------------------------------
# CA8 à CA11 : application
# ---------------------------------------------------------------------------


async def test_appliquer_chacun(gestion: KanbanManager) -> None:
    """CA8, CA10 : un ticket par membre, contenu copié, une publication."""
    linge = await _linge(gestion, contenu={"heure": "19:00"})
    existant = await gestion.async_creer_ticket("Avant", "maison")
    recues = _ecouter(gestion)
    resultat = await gestion.async_appliquer_modele(linge.id, cree_par="parent_b")
    assert resultat.message == "« Ranger son linge » créé pour Enfant 1 et Enfant 2."
    assert (resultat.membres_sautes, resultat.tickets_existants) == ((), ())
    assert len(recues) == 1
    assert _resume(recues[0]) == [("ticket", "cree"), ("ticket", "cree")]
    premier, second = resultat.tickets
    assert (premier.assignes, second.assignes) == (("enfant_1",), ("enfant_2",))
    for ticket in resultat.tickets:
        assert gestion.ticket(ticket.id) == ticket
        assert ticket.titre == "Ranger son linge"
        assert ticket.description == "Plier et ranger."
        assert ticket.priorite == "haute"
        assert ticket.etiquettes == ("linge",)
        assert ticket.picto == "🧺"
        assert ticket.statut is Statut.A_FAIRE
        assert ticket.groupe is None
        assert ticket.nature is Nature.COUP_DE_MAIN
        assert ticket.modele_id == linge.id
        assert ticket.cree_par == "parent_b"
        assert ticket.cree_par_systeme is False
        assert ticket.version == 1
        assert ticket.echeance == Echeance(date=date(2026, 11, 30), heure=time(19))
    assert existant.ordre < premier.ordre < second.ordre
    # Le modèle ne change pas.
    assert gestion.modele(linge.id).version == 1


async def test_appliquer_ensemble(gestion: KanbanManager) -> None:
    """CA8 : un seul ticket, tous les membres assignés."""
    linge = await _linge(gestion, pour="ensemble")
    resultat = await gestion.async_appliquer_modele(linge.id)
    (ticket,) = resultat.tickets
    assert ticket.assignes == ("enfant_1", "enfant_2")
    assert resultat.message.endswith(", ensemble.")


async def test_appliquer_groupe(gestion: KanbanManager) -> None:
    """CA8 : un ticket de groupe non pris ; second appel sauté (Q1)."""
    table = await _table(gestion)
    resultat = await gestion.async_appliquer_modele(table.id)
    (ticket,) = resultat.tickets
    assert (ticket.groupe, ticket.assignes, ticket.pris_par) == ("enfants", (), None)
    assert ticket.echeance is None
    assert resultat.message == "« Mettre la table » créé pour le groupe Enfants."
    recues = _ecouter(gestion)
    deuxieme = await gestion.async_appliquer_modele(table.id)
    assert deuxieme.tickets == ()
    assert deuxieme.groupe_saute is True
    assert deuxieme.tickets_existants == (ticket.id,)
    assert deuxieme.message == "Rien de créé : le groupe Enfants l'a déjà."
    assert recues == []
    with pytest.raises(ErreurValidation) as erreur:
        await gestion.async_appliquer_modele(table.id, membres=["enfant_1"])
    assert erreur.value.champ == "membres"


@pytest.mark.parametrize(
    ("echeance", "attendu"),
    [
        ({"type": "aucune"}, None),
        ({"type": "aujourd_hui"}, date(2026, 11, 30)),
        ({"type": "demain"}, date(2026, 12, 1)),
        ({"type": "dans_n_jours", "jours": 7}, date(2026, 12, 7)),
    ],
)
@pytest.mark.parametrize("pour", ["chacun", "ensemble", "groupe"])
async def test_quatre_echeances(
    gestion: KanbanManager,
    pour: str,
    echeance: dict[str, Any],
    attendu: date | None,
) -> None:
    """CA9 : chaque ``pour`` × chaque échéance, en date locale (Paris)."""
    if pour == "groupe":
        modele = await gestion.async_creer_modele(
            {"titre": "Table", "projet": "maison", "groupe": "enfants"},
            "groupe",
            echeance=echeance,
        )
    else:
        modele = await _linge(gestion, pour=pour, echeance=echeance)
    resultat = await gestion.async_appliquer_modele(modele.id)
    for ticket in resultat.tickets:
        assert (ticket.echeance and ticket.echeance.date) == attendu


async def test_echeance_juste_avant_minuit(
    gestion: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA9, CL13 : 23:59:59 à Paris (22:59:59 UTC) donne la date de Paris."""
    linge = await _linge(gestion, membres=["enfant_1"])
    freezer.move_to("2026-11-30T23:59:59+01:00")
    resultat = await gestion.async_appliquer_modele(linge.id)
    assert resultat.tickets[0].echeance.date == date(2026, 11, 30)
    await gestion.async_modifier_ticket(resultat.tickets[0].id, statut="fait")
    freezer.tick(timedelta(seconds=1))
    resultat = await gestion.async_appliquer_modele(linge.id)
    assert resultat.tickets[0].echeance.date == date(2026, 12, 1)


async def test_nature_lue_sur_le_projet(gestion: KanbanManager) -> None:
    """CA10 : nature nulle : celle du projet ; nature donnée : gardée."""
    devoirs = await _linge(gestion, contenu={"projet": "ecole"}, membres=["enfant_1"])
    (ticket,) = (await gestion.async_appliquer_modele(devoirs.id)).tickets
    assert ticket.nature is Nature.OBLIGATOIRE
    aide = await _linge(
        gestion,
        contenu={"projet": "ecole", "nature": "coup_de_main"},
        membres=["enfant_2"],
    )
    (ticket,) = (await gestion.async_appliquer_modele(aide.id)).tickets
    assert ticket.nature is Nature.COUP_DE_MAIN


async def test_systeme_et_admin_non_lie(gestion: KanbanManager) -> None:
    """CA10 : le système marque ``cree_par_systeme`` ; sans membre, auteur nul."""
    linge = await _linge(gestion, membres=["enfant_1"])
    (ticket,) = (await gestion.async_appliquer_modele(linge.id, systeme=True)).tickets
    assert (ticket.cree_par, ticket.cree_par_systeme) == (None, True)
    with pytest.raises(ErreurValidation) as erreur:
        await gestion.async_appliquer_modele(linge.id, cree_par="inconnu")
    assert erreur.value.champ == "cree_par"


async def test_membre_archive_ignore(gestion: KanbanManager) -> None:
    """CA11 : un membre archivé depuis est ignoré ; aucun actif : refus."""
    linge = await _linge(gestion)
    await gestion.async_archiver_membre("enfant_2")
    resultat = await gestion.async_appliquer_modele(linge.id)
    assert [t.assignes for t in resultat.tickets] == [("enfant_1",)]
    assert resultat.message == "« Ranger son linge » créé pour Enfant 1."
    seul = await _linge(gestion, membres=["enfant_1"], nom="Seul")
    await gestion.async_modifier_ticket(resultat.tickets[0].id, statut="fait")
    await gestion.async_archiver_membre("enfant_1")
    with pytest.raises(ConflitEtat, match="Aucun membre actif"):
        await gestion.async_appliquer_modele(seul.id)


async def test_refus_d_application(gestion: KanbanManager) -> None:
    """CA11 : modèle archivé, projet archivé, groupe archivé, modèle invalide."""
    linge = await _linge(gestion, contenu={"projet": "vacances"})
    await gestion.async_modifier_projet("vacances", archive=True)
    with pytest.raises(ConflitEtat, match="Le projet Vacances est archivé"):
        await gestion.async_appliquer_modele(linge.id)
    await gestion.async_modifier_projet("vacances", archive=False)
    await gestion.async_archiver_modele(linge.id)
    with pytest.raises(ConflitEtat, match="archivé"):
        await gestion.async_appliquer_modele(linge.id)
    groupe = await gestion.async_creer_groupe("Cuisine", ["enfant_1"])
    four = await gestion.async_creer_modele(
        {"titre": "Four", "projet": "maison", "groupe": groupe.id}, "groupe"
    )
    await gestion.async_archiver_groupe(groupe.id)
    with pytest.raises(ConflitEtat, match="Le groupe Cuisine est archivé"):
        await gestion.async_appliquer_modele(four.id)
    with pytest.raises(ElementIntrouvable):
        await gestion.async_appliquer_modele("absent")


async def test_modele_invalide_en_memoire(gestion: KanbanManager) -> None:
    """CL14 : un modèle modifié à la main (groupe sans groupe, projet ou groupe
    inconnus) est refusé en ``conflict``."""
    linge = await _linge(gestion)
    gestion._modeles[linge.id] = ModeleTache.from_dict(
        {**linge.as_dict(), "pour": "groupe", "membres": []}
    )
    with pytest.raises(ConflitEtat, match="pas valide"):
        await gestion.async_appliquer_modele(linge.id)
    gestion._modeles[linge.id] = ModeleTache.from_dict(
        {**linge.as_dict(), "contenu": {"titre": "X", "projet": "inconnu"}}
    )
    with pytest.raises(ConflitEtat, match="projet inconnu"):
        await gestion.async_appliquer_modele(linge.id)
    gestion._modeles[linge.id] = ModeleTache.from_dict(
        {
            **linge.as_dict(),
            "pour": "groupe",
            "membres": [],
            "contenu": {"titre": "X", "projet": "maison", "groupe": "inconnu"},
        }
    )
    with pytest.raises(ConflitEtat, match="groupe inconnu"):
        await gestion.async_appliquer_modele(linge.id)


async def test_remplacements(gestion: KanbanManager) -> None:
    """CA8 : ``membres`` et ``echeance`` remplacent ceux du modèle, sans le modifier."""
    linge = await _linge(gestion)
    resultat = await gestion.async_appliquer_modele(
        linge.id,
        membres=["parent_b", "parent_b"],
        echeance={"type": "dans_n_jours", "jours": 3},
    )
    (ticket,) = resultat.tickets
    assert ticket.assignes == ("parent_b",)
    assert ticket.echeance == Echeance(date=date(2026, 12, 3), heure=None)
    assert gestion.modele(linge.id).version == 1
    for membres, champ in (
        ([], "membres"),
        ([f"m{i}" for i in range(21)], "membres"),
        (["inconnu"], "membres"),
    ):
        with pytest.raises(ErreurValidation) as erreur:
            await gestion.async_appliquer_modele(linge.id, membres=membres)
        assert erreur.value.champ == champ
    await gestion.async_archiver_membre("enfant_2")
    with pytest.raises(ErreurValidation):
        await gestion.async_appliquer_modele(linge.id, membres=["enfant_2"])
    with pytest.raises(ErreurValidation) as erreur:
        await gestion.async_appliquer_modele(
            linge.id, echeance={"type": "dans_n_jours"}
        )
    assert erreur.value.champ == "echeance.jours"


async def test_ticket_invalide_ne_cree_rien(
    gestion: KanbanManager, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Le second ticket refusé : aucun n'est écrit ni publié (une écriture)."""
    linge = await _linge(gestion)
    verifier = gestion._verifier_ticket
    vus: list[str] = []

    def refuser_le_second(ticket: Any) -> None:
        vus.append(ticket.id)
        if len(vus) == 2:
            raise ErreurValidation("titre : refusé", "titre")
        verifier(ticket)

    monkeypatch.setattr(gestion, "_verifier_ticket", refuser_le_second)
    avant = dict(gestion._tickets)
    recues = _ecouter(gestion)
    with pytest.raises(ErreurValidation):
        await gestion.async_appliquer_modele(linge.id)
    assert gestion._tickets == avant
    assert recues == []


# ---------------------------------------------------------------------------
# CA12 : doublon (Q1)
# ---------------------------------------------------------------------------


async def test_doublon(gestion: KanbanManager) -> None:
    """CA12 : un sauté, puis tous ; Fait ne bloque pas ; rouvert bloque (CL7)."""
    linge = await _linge(gestion)
    premier = await gestion.async_appliquer_modele(linge.id, membres=["enfant_1"])
    deuxieme = await gestion.async_appliquer_modele(linge.id)
    assert [t.assignes for t in deuxieme.tickets] == [("enfant_2",)]
    assert deuxieme.membres_sautes == ("enfant_1",)
    assert deuxieme.tickets_existants == (premier.tickets[0].id,)
    assert deuxieme.message == (
        "« Ranger son linge » créé pour Enfant 2. Enfant 1 a déjà le sien."
    )
    recues = _ecouter(gestion)
    tous = await gestion.async_appliquer_modele(linge.id)
    assert tous.tickets == ()
    assert tous.message == "Rien de créé : Enfant 1 et Enfant 2 ont déjà le leur."
    assert recues == []
    # Fait : ne bloque plus.
    await gestion.async_modifier_ticket(premier.tickets[0].id, statut="fait")
    encore = await gestion.async_appliquer_modele(linge.id)
    assert [t.assignes for t in encore.tickets] == [("enfant_1",)]
    # Un ticket rouvert bloque de nouveau.
    await gestion.async_modifier_ticket(encore.tickets[0].id, statut="fait")
    await gestion.async_modifier_ticket(premier.tickets[0].id, statut="a_faire")
    rouvert = await gestion.async_appliquer_modele(linge.id)
    assert rouvert.tickets == ()


async def test_modifier_le_modele_ensuite(gestion: KanbanManager) -> None:
    """CA10 : modifier le modèle ne change pas les tickets déjà créés."""
    linge = await _linge(gestion)
    resultat = await gestion.async_appliquer_modele(linge.id)
    await gestion.async_modifier_modele(
        linge.id, contenu={"titre": "Autre", "projet": "ecole"}
    )
    for ticket in resultat.tickets:
        assert gestion.ticket(ticket.id) == ticket


# ---------------------------------------------------------------------------
# CA14 : annuler
# ---------------------------------------------------------------------------


async def test_annuler(gestion: KanbanManager) -> None:
    """CA14 : archive les inchangés ; garde modifiés, ordinaires, archivés, inconnus."""
    linge = await _linge(gestion)
    resultat = await gestion.async_appliquer_modele(linge.id)
    intact, modifie = resultat.tickets
    await gestion.async_modifier_ticket(modifie.id, statut="en_cours")
    ordinaire = await gestion.async_creer_ticket("Ordinaire", "maison")
    autre = await gestion.async_creer_ticket("Autre", "maison")
    recues = _ecouter(gestion)
    archives, gardes = await gestion.async_annuler_application(
        [
            (intact.id, 1),
            (intact.id, 1),
            (modifie.id, 1),
            (ordinaire.id, 1),
            ("inconnu", 1),
        ]
    )
    assert [t.id for t in archives] == [intact.id]
    assert gestion.ticket(intact.id).archive_le is not None
    assert gardes == [modifie.id, ordinaire.id, "inconnu"]
    assert len(recues) == 1
    assert _resume(recues[0]) == [("ticket", "archive")]
    assert gestion.ticket(modifie.id).archive_le is None
    assert gestion.ticket(autre.id) == autre
    # Déjà archivé : gardé ; rien à archiver : ni publication ni erreur.
    archives, gardes = await gestion.async_annuler_application([(intact.id, 2)])
    assert (archives, gardes) == ([], [intact.id])
    assert len(recues) == 1
