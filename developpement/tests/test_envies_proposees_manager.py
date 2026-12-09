"""Envies proposées par les parents (lot P3-h) : gestion par le gestionnaire.

CA4 à CA7, et la suppression d'un membre visé (5.4).
"""

from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial import envies_proposees as calcul
from custom_components.kanban_familial.changements import Publication
from custom_components.kanban_familial.const import PourEnvie
from custom_components.kanban_familial.exceptions import (
    ConflitEtat,
    ConflitReference,
    ConflitVersion,
    ElementIntrouvable,
    ErreurValidation,
)
from custom_components.kanban_familial.manager import KanbanManager
from custom_components.kanban_familial.models import EnvieProposee

from .conftest import recharger


def _ecouter(manager: KanbanManager) -> list[Publication]:
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    return recues


def _resume(publication: Publication) -> list[tuple[str, str]]:
    return [(c.collection.value, c.action.value) for c in publication.changements]


async def _vider(manager: KanbanManager) -> None:
    """Retire les quatre envies préremplies."""
    for envie in manager.envies_proposees():
        await manager.async_archiver_envie_proposee(envie.id)


@pytest.fixture
async def parents(manager: KanbanManager, famille: dict[str, Any]) -> KanbanManager:
    """La famille neutre, avec ses quatre envies préremplies."""
    return manager


async def _creer(manager: KanbanManager, **champs: Any) -> EnvieProposee:
    return await manager.async_creer_envie_proposee(
        champs.pop("titre", "Pizza maison le samedi"),
        champs.pop("picto", "\U0001f355"),
        champs.pop("prix", 8),
        **champs,
    )


# ---------------------------------------------------------------------------
# Créer
# ---------------------------------------------------------------------------


async def test_creer_en_fin_d_ordre(
    parents: KanbanManager, hass_storage: dict[str, Any]
) -> None:
    """CA4 : titre, picto, prix, cible, « Une seule fois » ; en fin d'ordre ;
    une publication ; écrite dans le fichier."""
    manager = parents
    recues = _ecouter(manager)
    envie = await _creer(
        manager,
        titre="  Inviter une copine  ",
        pour="certains",
        enfants=["enfant_1", "enfant_2", "enfant_1"],
        une_seule_fois=True,
        cree_par="parent_a",
    )
    assert (envie.titre, envie.prix, envie.pour, envie.enfants) == (
        "Inviter une copine",
        8,
        PourEnvie.CERTAINS,
        ("enfant_1", "enfant_2"),
    )
    assert (envie.une_seule_fois, envie.archive, envie.version) == (True, False, 1)
    assert (envie.ordre, envie.cree_par) == (5.0, "parent_a")
    (publication,) = recues
    assert _resume(publication) == [("envie_proposee", "cree")]
    assert publication.changements[0].objet is envie
    await hass_storage_sauve(manager.hass)
    assert (
        hass_storage["kanban_familial"]["data"]["envies_proposees"][envie.id]
        == envie.as_dict()
    )
    assert manager.envie_proposee(envie.id) is envie
    assert manager.envies_proposees()[-1] is envie


async def hass_storage_sauve(hass: HomeAssistant) -> None:
    """Laisse finir la sauvegarde (le Store écrit dans une tâche)."""
    await hass.async_block_till_done()


async def test_creer_bornes(parents: KanbanManager) -> None:
    """CA5 : prix 1 et 50 acceptés ; titre de 100 caractères accepté."""
    assert (await _creer(parents, prix=1)).prix == 1
    assert (await _creer(parents, prix=50)).prix == 50
    assert len((await _creer(parents, titre="x" * 100)).titre) == 100
    assert (await _creer(parents, picto="mdi:pizza")).picto == "mdi:pizza"


@pytest.mark.parametrize(
    ("champs", "champ"),
    [
        ({"prix": 0}, "prix"),
        ({"prix": 51}, "prix"),
        ({"prix": "5"}, "prix"),
        ({"titre": " "}, "titre"),
        ({"titre": "x" * 101}, "titre"),
        ({"picto": "abc"}, "picto"),
        ({"picto": ""}, "picto"),
        ({"pour": "quelques"}, "pour"),
        ({"pour": "certains"}, "enfants"),
        ({"pour": "certains", "enfants": []}, "enfants"),
        ({"pour": "certains", "enfants": ["inconnu"]}, "enfants"),
        ({"pour": "certains", "enfants": ["parent_a"]}, "enfants"),
        ({"pour": "tous", "enfants": ["enfant_1"]}, "enfants"),
        ({"cree_par": "inconnu"}, "cree_par"),
    ],
)
async def test_creer_invalide(
    parents: KanbanManager, champs: dict[str, Any], champ: str
) -> None:
    """CA5 : invalid_format sur le bon champ, et rien n'est écrit."""
    avant = parents._serialiser()
    recues = _ecouter(parents)
    with pytest.raises(ErreurValidation) as err:
        await _creer(parents, **champs)
    assert err.value.champ == champ
    assert parents._serialiser() == avant
    assert recues == []


async def test_creer_enfant_archive_refuse(parents: KanbanManager) -> None:
    """CA5 : un enfant archivé ne se vise pas (message avec son prénom)."""
    await parents.async_archiver_membre("enfant_2")
    with pytest.raises(ErreurValidation) as err:
        await _creer(parents, pour="certains", enfants=["enfant_2"])
    assert str(err.value) == "enfants : Enfant 2 n'est pas un enfant actif"


async def test_creer_plus_de_vingt_enfants(parents: KanbanManager) -> None:
    """4.1 : 20 enfants au plus pour une envie."""
    for n in range(3, 23):
        await parents.async_creer_membre(f"Enfant {n}", "enfant", "#123456")
    enfants = [m.id for m in parents.membres() if m.role == "enfant"]
    assert len(enfants) == 22
    with pytest.raises(ErreurValidation) as err:
        await _creer(parents, pour="certains", enfants=enfants[:21])
    assert err.value.champ == "enfants"
    envie = await _creer(parents, pour="certains", enfants=enfants[:20])
    assert len(envie.enfants) == 20


async def test_cinquante_envies_actives(parents: KanbanManager) -> None:
    """CA6 : au plus 50 envies actives ; créer ou rétablir au-delà : conflict."""
    for n in range(46):
        await _creer(parents, titre=f"Envie {n}")
    assert len([e for e in parents.envies_proposees() if not e.archive]) == 50
    with pytest.raises(ConflitEtat) as err:
        await _creer(parents)
    assert str(err.value) == "50 envies proposées au plus."
    premiere = parents.envies_proposees()[0]
    retiree = await parents.async_archiver_envie_proposee(premiere.id)
    # La place libérée sert à une nouvelle envie : rétablir dépasserait 50.
    await _creer(parents, titre="Remplaçante")
    with pytest.raises(ConflitEtat) as err:
        await parents.async_archiver_envie_proposee(retiree.id, False)
    assert str(err.value) == "50 envies proposées au plus."


# ---------------------------------------------------------------------------
# Modifier
# ---------------------------------------------------------------------------


async def test_modifier(parents: KanbanManager) -> None:
    """CA5 : modification avec la version attendue ; version + 1 ; une
    publication ; « tous » vide la liste d'enfants."""
    envie = await _creer(parents, pour="certains", enfants=["enfant_1"])
    recues = _ecouter(parents)
    plus = await parents.async_modifier_envie_proposee(
        envie.id, version_attendue=1, prix=9
    )
    assert (plus.prix, plus.version, plus.ordre) == (9, 2, envie.ordre)
    assert plus.maj_le >= envie.maj_le
    tous = await parents.async_modifier_envie_proposee(
        envie.id,
        version_attendue=2,
        pour="tous",
        titre="Pizza",
        picto="mdi:pizza",
        une_seule_fois=True,
    )
    assert (tous.pour, tous.enfants, tous.titre, tous.picto) == (
        PourEnvie.TOUS,
        (),
        "Pizza",
        "mdi:pizza",
    )
    assert tous.une_seule_fois
    certains = await parents.async_modifier_envie_proposee(
        envie.id, version_attendue=3, pour="certains", enfants=["enfant_2"]
    )
    assert certains.enfants == ("enfant_2",)
    assert [_resume(p) for p in recues] == [[("envie_proposee", "modifie")]] * 3
    assert recues[0].changements[0].avant is envie


async def test_modifier_version_perimee(parents: KanbanManager) -> None:
    """CA5 : une version périmée donne version_conflict, rien n'est écrit."""
    envie = await _creer(parents)
    await parents.async_modifier_envie_proposee(envie.id, version_attendue=1, prix=3)
    with pytest.raises(ConflitVersion) as err:
        await parents.async_modifier_envie_proposee(
            envie.id, version_attendue=1, prix=4
        )
    assert str(err.value).startswith("Cette envie a été modifiée entre-temps")
    assert parents.envie_proposee(envie.id).prix == 3


@pytest.mark.parametrize(
    ("champs", "champ"),
    [
        ({"prix": 0}, "prix"),
        ({"prix": 51}, "prix"),
        ({"titre": ""}, "titre"),
        ({"titre": "x" * 101}, "titre"),
        ({"picto": "pizza"}, "picto"),
        ({"pour": "certains", "enfants": []}, "enfants"),
        ({"enfants": ["enfant_1"]}, "enfants"),
        ({"pour": "certains", "enfants": ["inconnu"]}, "enfants"),
        ({"version": 7}, "version"),
        ({"archive": True}, "archive"),
    ],
)
async def test_modifier_invalide(
    parents: KanbanManager, champs: dict[str, Any], champ: str
) -> None:
    """CA5 : invalid_format ; champs non modifiables refusés ; rien n'est écrit."""
    envie = await _creer(parents)
    avant = parents._serialiser()
    with pytest.raises(ErreurValidation) as err:
        await parents.async_modifier_envie_proposee(envie.id, **champs)
    assert err.value.champ == champ
    assert parents._serialiser() == avant


async def test_modifier_garde_un_enfant_devenu_inactif(parents: KanbanManager) -> None:
    """4.1 : un enfant déjà visé, archivé depuis, reste dans la liste ; un
    nouvel enfant archivé est refusé."""
    envie = await _creer(parents, pour="certains", enfants=["enfant_1", "enfant_2"])
    await parents.async_archiver_membre("enfant_2")
    modifiee = await parents.async_modifier_envie_proposee(envie.id, prix=2)
    assert modifiee.enfants == ("enfant_1", "enfant_2")
    autre = await _creer(parents, pour="certains", enfants=["enfant_1"])
    with pytest.raises(ErreurValidation):
        await parents.async_modifier_envie_proposee(
            autre.id, enfants=["enfant_1", "enfant_2"]
        )


async def test_modifier_prix_stocke_au_dela(parents: KanbanManager) -> None:
    """4.1 : un prix stocké au-delà de 50 reste lisible et ne bloque pas les
    autres modifications."""
    envie = await _creer(parents)
    parents._envies_proposees[envie.id] = EnvieProposee.from_dict(
        {**envie.as_dict(), "prix": 80}
    )
    modifiee = await parents.async_modifier_envie_proposee(envie.id, titre="Cinéma")
    assert (modifiee.prix, modifiee.titre) == (80, "Cinéma")


async def test_modifier_inconnue(parents: KanbanManager) -> None:
    """CA5 : envie inconnue : not_found, « Cette envie n'existe pas. »."""
    with pytest.raises(ElementIntrouvable) as err:
        await parents.async_modifier_envie_proposee("inconnue", prix=3)
    assert str(err.value) == "Cette envie n'existe pas."


async def test_modifier_une_envie_retiree(parents: KanbanManager) -> None:
    """5.2 : une envie retirée se modifie aussi (elle reste retirée)."""
    envie = await _creer(parents)
    await parents.async_archiver_envie_proposee(envie.id)
    modifiee = await parents.async_modifier_envie_proposee(envie.id, prix=2)
    assert (modifiee.archive, modifiee.prix) == (True, 2)


# ---------------------------------------------------------------------------
# Retirer, rétablir, ordonner
# ---------------------------------------------------------------------------


async def test_retirer_puis_annuler_a_la_meme_place(parents: KanbanManager) -> None:
    """CA6 : « Retirer » archive (l'ordre est gardé) ; « Annuler » la rétablit
    à la même place."""
    deuxieme = parents.envies_proposees()[1]
    recues = _ecouter(parents)
    retiree = await parents.async_archiver_envie_proposee(
        deuxieme.id, version_attendue=deuxieme.version
    )
    assert (retiree.archive, retiree.ordre, retiree.version) == (True, 2.0, 2)
    with pytest.raises(ConflitEtat):
        await parents.async_archiver_envie_proposee(deuxieme.id)
    with pytest.raises(ConflitVersion):
        await parents.async_archiver_envie_proposee(
            deuxieme.id, False, version_attendue=1
        )
    retablie = await parents.async_archiver_envie_proposee(
        deuxieme.id, False, version_attendue=2
    )
    assert (retablie.archive, retablie.ordre, retablie.version) == (False, 2.0, 3)
    assert parents.envies_proposees()[1] is retablie
    with pytest.raises(ConflitEtat):
        await parents.async_archiver_envie_proposee(deuxieme.id, False)
    assert [_resume(p) for p in recues] == [
        [("envie_proposee", "archive")],
        [("envie_proposee", "desarchive")],
    ]


async def test_annuler_apres_reordonnancement_s_insere_a_son_rang(
    parents: KanbanManager,
) -> None:
    """Relecture P3-h (7) : l'envie rétablie retrouve son rang même si une
    autre l'a pris entre-temps ; les suivantes sont décalées, une seule
    publication, aucun rang en double."""
    a, b, c, d = (e.id for e in parents.envies_proposees())
    await parents.async_archiver_envie_proposee(b)  # rang 2 libéré
    await parents.async_ordonner_envies_proposees([a, c, d])  # c prend le rang 2
    assert parents.envie_proposee(c).ordre == 2.0
    version_a = parents.envie_proposee(a).version
    recues = _ecouter(parents)
    retablie = await parents.async_archiver_envie_proposee(b, False)
    assert (retablie.archive, retablie.ordre) == (False, 2.0)
    actives = [e for e in parents.envies_proposees() if not e.archive]
    assert [e.id for e in actives] == [a, b, c, d]
    assert [e.ordre for e in actives] == [1.0, 2.0, 3.0, 4.0]
    # Seules les envies décalées changent de version.
    assert parents.envie_proposee(a).version == version_a
    (publication,) = recues
    assert _resume(publication) == [
        ("envie_proposee", "desarchive"),
        ("envie_proposee", "modifie"),
        ("envie_proposee", "modifie"),
    ]
    assert {ch.id for ch in publication.changements[1:]} == {c, d}


async def test_annuler_rang_libre_garde_l_ordre(parents: KanbanManager) -> None:
    """Relecture P3-h (7) : rang encore libre (ici le dernier, après un
    réordonnancement des autres) : l'ordre est gardé, rien d'autre ne bouge."""
    a, b, c, d = (e.id for e in parents.envies_proposees())
    await parents.async_archiver_envie_proposee(d)
    await parents.async_ordonner_envies_proposees([c, a, b])
    recues = _ecouter(parents)
    retablie = await parents.async_archiver_envie_proposee(d, False)
    assert retablie.ordre == 4.0
    assert [e.id for e in parents.envies_proposees() if not e.archive] == [c, a, b, d]
    (publication,) = recues
    assert _resume(publication) == [("envie_proposee", "desarchive")]


async def test_ordonner(parents: KanbanManager) -> None:
    """CA7 : la liste complète des actives ; seules les envies déplacées
    changent de version ; une publication."""
    ids = [e.id for e in parents.envies_proposees()]
    retiree = await parents.async_archiver_envie_proposee(ids[3])
    actives = ids[:3]
    recues = _ecouter(parents)
    nouvel_ordre = [actives[1], actives[0], actives[2]]
    resultat = await parents.async_ordonner_envies_proposees(nouvel_ordre)
    assert [e.id for e in resultat][:3] == nouvel_ordre
    assert retiree.id in [e.id for e in resultat]
    (publication,) = recues
    assert _resume(publication) == [("envie_proposee", "modifie")] * 2
    assert parents.envie_proposee(actives[2]).version == 1
    assert parents.envie_proposee(actives[1]).ordre == 1.0
    # Même ordre : rien n'est publié.
    await parents.async_ordonner_envies_proposees(nouvel_ordre)
    assert len(recues) == 1


@pytest.mark.parametrize(
    "liste",
    [
        lambda actives, retiree: actives[:2],
        lambda actives, retiree: [*actives, actives[0]],
        lambda actives, retiree: [*actives, "inconnue"],
        lambda actives, retiree: [*actives[:2], retiree],
    ],
    ids=["incomplete", "doublon", "inconnue", "retiree"],
)
async def test_ordonner_liste_perimee(parents: KanbanManager, liste: Any) -> None:
    """CA7 : une liste incomplète ou périmée donne conflict, rien ne change."""
    ids = [e.id for e in parents.envies_proposees()]
    await parents.async_archiver_envie_proposee(ids[3])
    avant = parents._serialiser()
    with pytest.raises(ConflitEtat) as err:
        await parents.async_ordonner_envies_proposees(liste(ids[:3], ids[3]))
    assert str(err.value) == "La liste des envies a changé : rechargez."
    assert parents._serialiser() == avant


async def test_a_prix_egal_l_ordre_des_parents(parents: KanbanManager) -> None:
    """CA7 : à prix égal, l'enfant voit l'ordre des parents ; sinon le prix."""
    await _vider(parents)
    a = await _creer(parents, titre="A", prix=4)
    b = await _creer(parents, titre="B", prix=4)
    c = await _creer(parents, titre="C", prix=2)
    actives = [e.id for e in parents.envies_proposees() if not e.archive]
    assert actives == [a.id, b.id, c.id]
    pour_enfant = sorted(
        (e for e in parents.envies_proposees() if calcul.visible_pour(e, "enfant_1")),
        key=calcul.cle_tri_enfant,
    )
    assert [e.titre for e in pour_enfant] == ["C", "A", "B"]
    await parents.async_ordonner_envies_proposees([b.id, a.id, c.id])
    pour_enfant = sorted(
        (e for e in parents.envies_proposees() if calcul.visible_pour(e, "enfant_1")),
        key=calcul.cle_tri_enfant,
    )
    assert [e.titre for e in pour_enfant] == ["C", "B", "A"]


def test_visible_pour() -> None:
    """4.1 : active, et pour tous ou pour cet enfant."""
    base = {
        "id": "e",
        "titre": "Film",
        "picto": "mdi:movie",
        "prix": 3,
        "cree_le": "2026-12-09T10:00:00+00:00",
        "maj_le": "2026-12-09T10:00:00+00:00",
    }
    tous = EnvieProposee.from_dict(base)
    certains = EnvieProposee.from_dict(
        {**base, "pour": "certains", "enfants": ["enfant_1"]}
    )
    retiree = EnvieProposee.from_dict({**base, "archive": True})
    assert calcul.visible_pour(tous, "enfant_2")
    assert calcul.visible_pour(certains, "enfant_1")
    assert not calcul.visible_pour(certains, "enfant_2")
    assert not calcul.visible_pour(retiree, "enfant_1")


# ---------------------------------------------------------------------------
# Rechargement et membres
# ---------------------------------------------------------------------------


async def test_rechargement(
    hass: HomeAssistant, parents: KanbanManager, entree_chargee: Any
) -> None:
    """La liste survit à un rechargement (ordre, retrait, cible)."""
    envie = await _creer(parents, pour="certains", enfants=["enfant_2"])
    await parents.async_archiver_envie_proposee(parents.envies_proposees()[0].id)
    avant = [e.as_dict() for e in parents.envies_proposees()]
    manager = await recharger(hass, entree_chargee)
    assert [e.as_dict() for e in manager.envies_proposees()] == avant
    assert manager.envie_proposee(envie.id).enfants == ("enfant_2",)


async def test_supprimer_un_enfant_vise_refuse(parents: KanbanManager) -> None:
    """5.4 : un enfant visé par une envie proposée (même retirée) ne se
    supprime pas ; le message compte les envies."""
    envie = await _creer(parents, pour="certains", enfants=["enfant_2"])
    await parents.async_archiver_envie_proposee(envie.id)
    with pytest.raises(ConflitReference) as err:
        await parents.async_supprimer_membre("enfant_2")
    assert str(err.value) == (
        "Impossible de supprimer Enfant 2 : il apparaît dans 1 envie proposée. "
        "Son historique serait perdu. Archivez-le plutôt."
    )
    await _creer(parents, pour="certains", enfants=["enfant_2"])
    with pytest.raises(ConflitReference, match="2 envies proposées"):
        await parents.async_supprimer_membre("enfant_2")


async def test_supprimer_l_auteur_refuse(parents: KanbanManager) -> None:
    """5.4 : le parent auteur d'une envie proposée ne se supprime pas ; son id
    reste réservé."""
    await _creer(parents, cree_par="parent_b")
    with pytest.raises(ConflitReference, match="1 envie proposée"):
        await parents.async_supprimer_membre("parent_b")
    assert "parent_b" in parents._ids_membres_pris()


async def test_supprimer_un_membre_non_vise(parents: KanbanManager) -> None:
    """5.4 : les envies « pour tous » ne retiennent personne."""
    await parents.async_supprimer_membre("enfant_2")
    assert "enfant_2" not in [m.id for m in parents.membres()]
