"""Gestionnaire du lot P3-g : attente, validation, refus (CA1, CA4 à CA11).

Jeu neutre : Parent A et Parent B, Enfant 1 et Enfant 2 (fixture ``famille``).
Les gestes d'enfant passent par l'origine de la tablette au nom de l'enfant.
"""

from __future__ import annotations

from typing import Any

import pytest

from custom_components.kanban_familial.changements import Publication
from custom_components.kanban_familial.const import (
    STORAGE_KEY,
    CauseMouvement,
    EtatVerification,
    Statut,
    TypeMouvement,
)
from custom_components.kanban_familial.exceptions import (
    ConflitEtat,
    ConflitVersion,
    ElementIntrouvable,
    ErreurValidation,
)
from custom_components.kanban_familial.manager import (
    MSG_PLUS_EN_ATTENTE,
    KanbanManager,
)

from .common import (
    coup_de_main,
    disponible,
    en_attente_de,
    finir,
    mouvements,
    origine_enfant,
    origine_parent,
    soumettre,
)

pytestmark = pytest.mark.usefixtures("famille")


def _ecouter(manager: KanbanManager) -> list[Publication]:
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    return recues


def _etapes(publications: list[Publication]) -> list[tuple[str, str]]:
    return [(e.ticket_id, e.etape) for p in publications for e in p.etapes]


# ---------------------------------------------------------------------------
# Réglage (CA1)
# ---------------------------------------------------------------------------


async def test_reglage_par_enfant(manager: KanbanManager) -> None:
    """CA1 : faux par défaut ; un parent le coche ; refusé à vrai sur un parent."""
    assert manager.membre("enfant_1").coups_de_main_a_verifier is False
    membre = await soumettre(manager, "enfant_1")
    assert membre.coups_de_main_a_verifier is True
    with pytest.raises(ErreurValidation) as err:
        await soumettre(manager, "parent_a")
    assert err.value.champ == "coups_de_main_a_verifier"
    assert manager.membre("parent_a").coups_de_main_a_verifier is False


async def test_enfant_passe_parent(manager: KanbanManager) -> None:
    """CA1, CA8 : un enfant passé parent perd le réglage et quitte l'attente."""
    ticket = await en_attente_de(manager, "enfant_1")
    recues = _ecouter(manager)
    membre = await manager.async_modifier_membre("enfant_1", role="parent")
    assert membre.coups_de_main_a_verifier is False
    assert manager.ticket(ticket.id).verification is None
    assert _etapes(recues) == [(ticket.id, "abandonnee")]
    assert disponible(manager, "enfant_1") == 0
    # Refus explicite : passer parent en gardant le réglage.
    await manager.async_modifier_membre("enfant_1", role="enfant")
    with pytest.raises(ErreurValidation):
        await manager.async_modifier_membre(
            "enfant_1", role="parent", coups_de_main_a_verifier=True
        )


async def test_changement_de_role_sans_attente(manager: KanbanManager) -> None:
    """Un changement de rôle sans attente ne touche aucun ticket."""
    await coup_de_main(manager, "enfant_2")
    recues = _ecouter(manager)
    await manager.async_modifier_membre("parent_b", role="enfant")
    assert _etapes(recues) == []


# ---------------------------------------------------------------------------
# Attente (CA4 à CA7)
# ---------------------------------------------------------------------------


async def test_enfant_soumis_attend(manager: KanbanManager) -> None:
    """CA4 : pas d'étoile, une attente avec l'enfant, comptée à part."""
    await soumettre(manager, "enfant_1")
    ticket = await coup_de_main(manager, "enfant_1")
    recues = _ecouter(manager)
    fait = await finir(manager, ticket.id, origine_enfant("enfant_1"))
    assert fait.statut == Statut.FAIT
    assert fait.verification is not None
    assert fait.verification.etat is EtatVerification.A_VERIFIER
    assert fait.verification.enfants == ("enfant_1",)
    assert fait.verification.id and len(fait.verification.id) == 12
    assert fait.verification.depuis == fait.fait_le
    assert mouvements(manager, ticket.id) == []
    assert disponible(manager, "enfant_1") == 0
    assert manager.etoiles_en_attente() == {"enfant_1": 1}
    assert [t.id for t in manager.tickets_a_verifier()] == [ticket.id]
    assert len(recues) == 1
    assert _etapes(recues) == [(ticket.id, "a_verifier")]
    assert recues[0].etapes[0].enfants == ("enfant_1",)


async def test_enfant_non_soumis_gagne(manager: KanbanManager) -> None:
    """CA5 : un enfant non soumis gagne tout de suite, comme en 1.3.0."""
    ticket = await coup_de_main(manager, "enfant_1")
    fait = await finir(manager, ticket.id, origine_enfant("enfant_1"))
    assert fait.verification is None
    assert disponible(manager, "enfant_1") == 1


@pytest.mark.parametrize(
    "origine",
    [None, origine_parent("parent_a")],
    ids=["automatisation", "parent"],
)
async def test_geste_de_parent_donne_l_etoile(
    manager: KanbanManager, origine: Any
) -> None:
    """CA5 : un parent (hors mode enfants) ou une automatisation : étoile tout de suite."""
    await soumettre(manager, "enfant_1")
    ticket = await coup_de_main(manager, "enfant_1")
    fait = await finir(manager, ticket.id, origine)
    assert fait.verification is None
    assert disponible(manager, "enfant_1") == 1
    assert manager.etoiles_en_attente() == {}


async def test_parent_en_mode_enfants_retenu(manager: KanbanManager) -> None:
    """CA15 : le drapeau mode_enfants d'un parent retient l'étoile."""
    await soumettre(manager, "enfant_1")
    ticket = await coup_de_main(manager, "enfant_1")
    fait = await finir(manager, ticket.id, origine_parent(mode_enfants=True))
    assert fait.verification is not None and fait.verification.a_verifier
    assert disponible(manager, "enfant_1") == 0


async def test_drapeau_sur_enfant_non_soumis_sans_effet(
    manager: KanbanManager,
) -> None:
    """CA15 : le drapeau ne fait qu'ajouter une vérification à un enfant soumis."""
    ticket = await coup_de_main(manager, "enfant_1")
    fait = await finir(
        manager, ticket.id, origine_enfant("enfant_1", mode_enfants=True)
    )
    assert fait.verification is None
    assert disponible(manager, "enfant_1") == 1


async def test_cas_mixte(manager: KanbanManager) -> None:
    """CA6 : le non soumis gagne tout de suite ; une attente liste les soumis."""
    await soumettre(manager, "enfant_2")
    ticket = await coup_de_main(manager, "enfant_1", assignes=["enfant_2", "enfant_1"])
    fait = await finir(manager, ticket.id, origine_enfant("enfant_1"))
    assert fait.verification is not None
    assert fait.verification.enfants == ("enfant_2",)
    assert disponible(manager, "enfant_1") == 1
    assert disponible(manager, "enfant_2") == 0


async def test_cree_directement_dans_fait(manager: KanbanManager) -> None:
    """Un ticket créé dans Fait par un enfant soumis attend aussi."""
    await soumettre(manager, "enfant_1")
    ticket = await manager.async_creer_ticket(
        "Arroser",
        "maison",
        statut="fait",
        assignes=["enfant_1"],
        origine=origine_enfant("enfant_1"),
    )
    assert ticket.verification is not None and ticket.verification.a_verifier
    assert disponible(manager, "enfant_1") == 0


async def test_pause_obligatoire_envie(manager: KanbanManager) -> None:
    """CA7 : étoiles en pause ou tâche obligatoire : rien n'attend."""
    await soumettre(manager, "enfant_1")
    obligatoire = await coup_de_main(manager, "enfant_1", nature="obligatoire")
    fait = await finir(manager, obligatoire.id, origine_enfant("enfant_1"))
    assert fait.verification is None
    await manager.async_modifier_reglages(etoiles_actives=False)
    ticket = await coup_de_main(manager, "enfant_1", "Plier le linge")
    fait = await finir(manager, ticket.id, origine_enfant("enfant_1"))
    assert fait.verification is None
    assert manager.etoiles_en_attente() == {}


# ---------------------------------------------------------------------------
# Abandon (CA8)
# ---------------------------------------------------------------------------


async def test_sortie_de_fait_abandonne(manager: KanbanManager) -> None:
    """CA8 : un déplacement hors de Fait retire l'attente, sans étoile."""
    ticket = await en_attente_de(manager, "enfant_1")
    recues = _ecouter(manager)
    sorti = await manager.async_modifier_ticket(
        ticket.id, statut="en_cours", origine=origine_enfant("enfant_1")
    )
    assert sorti.verification is None
    assert mouvements(manager, ticket.id) == []
    assert _etapes(recues) == [(ticket.id, "abandonnee")]
    assert recues[0].etapes[0].enfants == ("enfant_1",)


async def test_archivage_et_suppression_abandonnent(manager: KanbanManager) -> None:
    """CA8 : archiver ou supprimer à la main abandonne l'attente."""
    premier = await en_attente_de(manager, "enfant_1")
    second = await coup_de_main(manager, "enfant_1", "Plier le linge")
    await finir(manager, second.id, origine_enfant("enfant_1"))
    recues = _ecouter(manager)
    archive = await manager.async_archiver_ticket(premier.id)
    assert archive.verification is None
    await manager.async_supprimer_ticket(second.id)
    assert _etapes(recues) == [(premier.id, "abandonnee"), (second.id, "abandonnee")]
    assert manager.etoiles_en_attente() == {}
    # Désarchiver ne recrée pas d'attente.
    desarchive = await manager.async_archiver_ticket(premier.id, False)
    assert desarchive.verification is None


async def test_archivage_groupe_abandonne(manager: KanbanManager) -> None:
    """CA8 : ``async_archiver_tickets`` (main d'un parent) abandonne aussi."""
    ticket = await en_attente_de(manager, "enfant_1")
    recues = _ecouter(manager)
    (archive,) = await manager.async_archiver_tickets([ticket.id])
    assert archive.verification is None
    assert _etapes(recues) == [(ticket.id, "abandonnee")]


async def test_nature_et_assignes(manager: KanbanManager) -> None:
    """CA8 : nature obligatoire ou enfant désassigné : l'attente s'en va."""
    ticket = await en_attente_de(manager, "enfant_1")
    modifie = await manager.async_modifier_ticket(ticket.id, nature="obligatoire")
    assert modifie.verification is None
    autre = await coup_de_main(manager, "enfant_1", "Plier le linge")
    await finir(manager, autre.id, origine_enfant("enfant_1"))
    modifie = await manager.async_modifier_ticket(autre.id, assignes=["enfant_2"])
    assert modifie.verification is None
    # Enfant 2 (non soumis) gagne, assigné par un parent dans Fait.
    assert disponible(manager, "enfant_2") == 1
    assert disponible(manager, "enfant_1") == 0


async def test_modifier_sans_toucher_l_attente(manager: KanbanManager) -> None:
    """Changer le titre en Fait garde l'attente et son jeton (aucune étape)."""
    ticket = await en_attente_de(manager, "enfant_1")
    jeton = ticket.verification.id  # type: ignore[union-attr]
    recues = _ecouter(manager)
    modifie = await manager.async_modifier_ticket(ticket.id, titre="Mettre le couvert")
    assert modifie.verification is not None
    assert modifie.verification.id == jeton
    assert _etapes(recues) == []


async def test_enfant_ajoute_en_fait(manager: KanbanManager) -> None:
    """Un enfant soumis ajouté par l'enfant lui-même rejoint l'attente."""
    await soumettre(manager, "enfant_2")
    ticket = await en_attente_de(manager, "enfant_1")
    modifie = await manager.async_modifier_ticket(
        ticket.id,
        assignes=["enfant_1", "enfant_2"],
        origine=origine_enfant("enfant_2"),
    )
    assert modifie.verification is not None
    assert modifie.verification.enfants == ("enfant_1", "enfant_2")
    assert modifie.verification.id == ticket.verification.id  # type: ignore[union-attr]


async def test_decocher_ne_tranche_rien(manager: KanbanManager) -> None:
    """CA8 : décocher le réglage ne valide ni ne retire ce qui attend."""
    ticket = await en_attente_de(manager, "enfant_1")
    await soumettre(manager, "enfant_1", False)
    assert manager.ticket(ticket.id).verification is not None
    assert disponible(manager, "enfant_1") == 0


async def test_enfant_archive_quitte_l_attente(manager: KanbanManager) -> None:
    """CA8 : un enfant archivé quitte la liste ; plus personne : abandon."""
    await soumettre(manager, "enfant_2")
    ticket = await coup_de_main(manager, "enfant_1", assignes=["enfant_1", "enfant_2"])
    await soumettre(manager, "enfant_1")
    await finir(manager, ticket.id, origine_enfant("enfant_1"))
    await manager.async_archiver_membre("enfant_2")
    attente = manager.ticket(ticket.id).verification
    assert attente is not None and attente.enfants == ("enfant_1",)
    recues = _ecouter(manager)
    await manager.async_archiver_membre("enfant_1")
    assert manager.ticket(ticket.id).verification is None
    assert _etapes(recues) == [(ticket.id, "abandonnee")]
    # Réactiver un membre ne touche pas les attentes.
    await manager.async_archiver_membre("enfant_1", False)


# ---------------------------------------------------------------------------
# Décision (CA9 à CA11)
# ---------------------------------------------------------------------------


async def test_valider(manager: KanbanManager) -> None:
    """CA9 : chaque enfant gagne une fois, horodaté, le parent pour auteur."""
    await soumettre(manager, "enfant_2")
    ticket = await coup_de_main(manager, "enfant_1", assignes=["enfant_1", "enfant_2"])
    await soumettre(manager, "enfant_1")
    ticket = await finir(manager, ticket.id, origine_enfant("enfant_1"))
    recues = _ecouter(manager)
    valide, gagnants = await manager.async_verifier_coup_de_main(
        ticket.id,
        decision="valider",
        version_attendue=ticket.version,
        origine=origine_parent("parent_a"),
    )
    assert gagnants == ["enfant_1", "enfant_2"]
    assert valide.verification is None
    assert valide.statut == Statut.FAIT
    assert valide.version == ticket.version + 1
    gains = mouvements(manager, ticket.id)
    assert [(m.membre, m.type, m.cause, m.par) for m in gains] == [
        ("enfant_1", TypeMouvement.GAIN, CauseMouvement.FAIT, "parent_a"),
        ("enfant_2", TypeMouvement.GAIN, CauseMouvement.FAIT, "parent_a"),
    ]
    assert disponible(manager, "enfant_1") == 1
    assert len(recues) == 1
    (etape,) = recues[0].etapes
    assert (etape.etape, etape.gagnants, etape.enfants) == (
        "validee",
        ("enfant_1", "enfant_2"),
        ("enfant_1", "enfant_2"),
    )
    assert etape.jeton == ticket.verification.id  # type: ignore[union-attr]
    # Une seconde validation : plus rien n'attend.
    with pytest.raises(ConflitEtat) as err:
        await manager.async_verifier_coup_de_main(ticket.id, decision="valider")
    assert str(err.value) == MSG_PLUS_EN_ATTENTE
    # Sortir puis repasser dans Fait par un parent ne redonne rien.
    await manager.async_modifier_ticket(ticket.id, statut="en_cours")
    await manager.async_modifier_ticket(ticket.id, statut="fait")
    assert disponible(manager, "enfant_1") == 1


async def test_valider_avec_le_jeton(manager: KanbanManager) -> None:
    """CA20 : le bon jeton valide ; un jeton périmé ne tranche rien."""
    ticket = await en_attente_de(manager, "enfant_1")
    jeton = ticket.verification.id  # type: ignore[union-attr]
    with pytest.raises(ConflitEtat):
        await manager.async_verifier_coup_de_main(
            ticket.id, decision="valider", jeton="perime"
        )
    _, gagnants = await manager.async_verifier_coup_de_main(
        ticket.id, decision="valider", jeton=jeton
    )
    assert gagnants == ["enfant_1"]


async def test_pas_encore(manager: KanbanManager) -> None:
    """CA10 : retour en fin de « À faire », sans étoile, avec le mot et l'auteur."""
    autre = await coup_de_main(manager, "enfant_2", "Ranger la chambre")
    ticket = await en_attente_de(manager, "enfant_1")
    recues = _ecouter(manager)
    refuse, gagnants = await manager.async_verifier_coup_de_main(
        ticket.id,
        decision="pas_encore",
        mot="  Il manque les verres  ",
        origine=origine_parent("parent_b"),
    )
    assert gagnants == []
    assert refuse.statut == Statut.A_FAIRE
    assert refuse.fait_le is None
    assert refuse.ordre > manager.ticket(autre.id).ordre
    assert refuse.verification is not None
    assert refuse.verification.etat is EtatVerification.REFUSEE
    assert refuse.verification.par == "parent_b"
    assert refuse.verification.mot == "Il manque les verres"
    assert refuse.verification.le is not None
    assert mouvements(manager, ticket.id) == []
    (etape,) = recues[0].etapes
    assert (etape.etape, etape.mot) == ("refusee", "Il manque les verres")
    assert manager.etoiles_en_attente() == {}


async def test_pas_encore_sans_mot(manager: KanbanManager) -> None:
    """Le mot est facultatif ; un mot vide se lit None."""
    ticket = await en_attente_de(manager, "enfant_1")
    refuse, _ = await manager.async_verifier_coup_de_main(
        ticket.id, decision="pas_encore", mot="   "
    )
    assert refuse.verification is not None and refuse.verification.mot is None
    assert refuse.verification.par is None


async def test_refaire_apres_refus(manager: KanbanManager) -> None:
    """CA10 : l'enfant refait : nouvelle attente (jeton neuf), le mot s'efface."""
    ticket = await en_attente_de(manager, "enfant_1")
    premier = ticket.verification.id  # type: ignore[union-attr]
    await manager.async_verifier_coup_de_main(
        ticket.id, decision="pas_encore", mot="Encore"
    )
    # Le refus reste affiché tant que la carte n'est pas refaite.
    en_cours = await manager.async_modifier_ticket(
        ticket.id, statut="en_cours", origine=origine_enfant("enfant_1")
    )
    assert en_cours.verification is not None and en_cours.verification.mot == "Encore"
    refait = await finir(manager, ticket.id, origine_enfant("enfant_1"))
    assert refait.verification is not None and refait.verification.a_verifier
    assert refait.verification.id != premier
    assert refait.verification.mot is None
    # Un jeton ancien ne tranche pas la nouvelle attente.
    with pytest.raises(ConflitEtat):
        await manager.async_verifier_coup_de_main(
            ticket.id, decision="valider", jeton=premier
        )


async def test_parent_repasse_en_fait_apres_refus(manager: KanbanManager) -> None:
    """CA10 : un parent qui repasse la carte dans Fait donne l'étoile, efface le mot."""
    ticket = await en_attente_de(manager, "enfant_1")
    await manager.async_verifier_coup_de_main(
        ticket.id, decision="pas_encore", mot="Encore"
    )
    fait = await finir(manager, ticket.id, origine_parent("parent_a"))
    assert fait.verification is None
    assert disponible(manager, "enfant_1") == 1


async def test_pas_encore_cas_mixte_retire(manager: KanbanManager) -> None:
    """CA10, R9 : l'enfant non soumis déjà crédité subit le retrait habituel."""
    await soumettre(manager, "enfant_2")
    ticket = await coup_de_main(manager, "enfant_1", assignes=["enfant_1", "enfant_2"])
    await finir(manager, ticket.id, origine_enfant("enfant_1"))
    assert disponible(manager, "enfant_1") == 1
    await manager.async_verifier_coup_de_main(ticket.id, decision="pas_encore")
    assert disponible(manager, "enfant_1") == 0
    retrait = mouvements(manager, ticket.id)[-1]
    assert (retrait.membre, retrait.type, retrait.cause) == (
        "enfant_1",
        TypeMouvement.RETRAIT,
        CauseMouvement.SORTIE_FAIT,
    )
    assert disponible(manager, "enfant_2") == 0


async def test_pause_pendant_l_attente(manager: KanbanManager) -> None:
    """CA11 : en pause, l'attente reste ; valider refusé ; « Pas encore » permis."""
    ticket = await en_attente_de(manager, "enfant_1")
    await manager.async_modifier_reglages(etoiles_actives=False)
    assert manager.ticket(ticket.id).verification is not None
    # Une écriture pendant la pause garde l'attente.
    await manager.async_modifier_ticket(ticket.id, titre="Mettre le couvert")
    assert manager.ticket(ticket.id).verification is not None
    with pytest.raises(ConflitEtat) as err:
        await manager.async_verifier_coup_de_main(ticket.id, decision="valider")
    assert "pause" in str(err.value)
    assert manager.ticket(ticket.id).verification is not None
    refuse, _ = await manager.async_verifier_coup_de_main(
        ticket.id, decision="pas_encore"
    )
    assert refuse.statut == Statut.A_FAIRE


@pytest.mark.parametrize(
    ("champs", "erreur", "champ"),
    [
        ({"decision": "peut_etre"}, ErreurValidation, "decision"),
        ({"decision": "valider", "mot": "Bravo"}, ErreurValidation, "mot"),
        ({"decision": "pas_encore", "mot": "x" * 201}, ErreurValidation, "mot"),
        ({"decision": "valider", "version_attendue": 99}, ConflitVersion, None),
    ],
)
async def test_erreurs(
    manager: KanbanManager,
    champs: dict[str, Any],
    erreur: type[Exception],
    champ: str | None,
) -> None:
    """Décision inconnue, mot avec valider ou trop long, version périmée."""
    ticket = await en_attente_de(manager, "enfant_1")
    recues = _ecouter(manager)
    with pytest.raises(erreur) as err:
        await manager.async_verifier_coup_de_main(ticket.id, **champs)
    if champ is not None:
        assert err.value.champ == champ  # type: ignore[attr-defined]
    assert recues == []
    assert manager.ticket(ticket.id).verification is not None


async def test_mot_vide_permis_avec_valider(manager: KanbanManager) -> None:
    """Un mot vide n'est pas un mot : valider l'accepte."""
    ticket = await en_attente_de(manager, "enfant_1")
    _, gagnants = await manager.async_verifier_coup_de_main(
        ticket.id, decision="valider", mot=" "
    )
    assert gagnants == ["enfant_1"]


async def test_ticket_introuvable_ou_archive(manager: KanbanManager) -> None:
    """Ticket inconnu, archivé, ou sans attente."""
    with pytest.raises(ElementIntrouvable):
        await manager.async_verifier_coup_de_main("inconnu", decision="valider")
    ticket = await en_attente_de(manager, "enfant_1")
    await manager.async_archiver_ticket(ticket.id)
    with pytest.raises(ConflitEtat):
        await manager.async_verifier_coup_de_main(ticket.id, decision="valider")
    libre = await coup_de_main(manager, "enfant_2")
    with pytest.raises(ConflitEtat):
        await manager.async_verifier_coup_de_main(libre.id, decision="pas_encore")


async def test_validation_apres_desassignation(manager: KanbanManager) -> None:
    """Un enfant qui n'a plus droit à l'étoile ne gagne rien à la validation."""
    await soumettre(manager, "enfant_2")
    ticket = await coup_de_main(manager, "enfant_1", assignes=["enfant_1", "enfant_2"])
    await soumettre(manager, "enfant_1")
    await finir(manager, ticket.id, origine_enfant("enfant_1"))
    # Enfant 2, désassigné par un parent entre-temps, quitte l'attente.
    await manager.async_modifier_ticket(ticket.id, assignes=["enfant_1"])
    _, gagnants = await manager.async_verifier_coup_de_main(
        ticket.id, decision="valider"
    )
    assert gagnants == ["enfant_1"]


async def test_sauvegarde(manager: KanbanManager, hass_storage: dict[str, Any]) -> None:
    """La décision est écrite sur disque."""
    ticket = await en_attente_de(manager, "enfant_1")
    await manager.async_verifier_coup_de_main(
        ticket.id, decision="pas_encore", mot="Non"
    )
    await manager.async_attendre_sauvegardes()
    ecrit = hass_storage[STORAGE_KEY]["data"]["tickets"][ticket.id]["verification"]
    assert ecrit["etat"] == "refusee" and ecrit["mot"] == "Non"
