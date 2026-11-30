"""Génération des cartes récurrentes par le gestionnaire (lot P3-a).

CA6 à CA14, CA15 (fuseau, côté gestionnaire) et CA19. Horloge figée au lundi
30/11/2026, 10 h, heure de Paris ; règle de référence « Sortir les
poubelles », lundi et jeudi à 20 h, à tour de rôle entre Enfant 1 et
Enfant 2 (``common.POUBELLES``).
"""

from __future__ import annotations

import dataclasses
from datetime import date, time
import logging
import re
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util
import pytest
from pytest_homeassistant.common import async_fire_time_changed

from custom_components.kanban_familial.changements import Publication
from custom_components.kanban_familial.const import STORAGE_KEY, Nature, Statut
from custom_components.kanban_familial.exceptions import (
    ConflitEtat,
    ConflitReference,
    ConflitVersion,
    ErreurValidation,
)
from custom_components.kanban_familial.manager import KanbanManager
from custom_components.kanban_familial.models import Echeance

from .common import LUNDI_10H, cartes, creer_regle


@pytest.fixture
async def paris(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory
) -> FrozenDateTimeFactory:
    """Fuseau de Paris, horloge au lundi 30/11/2026 à 10 h."""
    await hass.config.async_set_time_zone("Europe/Paris")
    freezer.move_to(LUNDI_10H)
    return freezer


@pytest.fixture
async def gestion(
    manager: KanbanManager, famille: dict[str, Any], paris: FrozenDateTimeFactory
) -> KanbanManager:
    """Gestionnaire avec la famille neutre, à Paris, le lundi 30/11 à 10 h."""
    return manager


def _ecouter(manager: KanbanManager) -> list[Publication]:
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    return recues


def _resume(publication: Publication) -> list[tuple[str, str]]:
    return [(c.collection.value, c.action.value) for c in publication.changements]


async def _faire(manager: KanbanManager, ticket_id: str) -> None:
    await manager.async_modifier_ticket(ticket_id, statut="fait")


def _echeance(ticket: Any) -> tuple[date, time | None]:
    assert ticket.echeance is not None
    return ticket.echeance.date, ticket.echeance.heure


# ---------------------------------------------------------------------------
# CA7 : création
# ---------------------------------------------------------------------------


async def test_creation_regle_et_carte_1(gestion: KanbanManager) -> None:
    """CA7 : la règle et la carte n° 1 en une publication, dans cet ordre."""
    recues = _ecouter(gestion)
    await gestion.async_creer_ticket("Autre", "quotidien")
    regle = await creer_regle(gestion)
    assert _resume(recues[-1]) == [("recurrence", "cree"), ("ticket", "cree")]
    (carte,) = cartes(gestion, regle.id)
    assert carte.statut is Statut.A_FAIRE
    assert carte.ordre == 2.0
    assert (carte.titre, carte.projet, carte.description) == (
        "Sortir les poubelles",
        "quotidien",
        "Le bac jaune aussi",
    )
    assert (carte.picto, carte.etiquettes, carte.priorite.value) == (
        "mdi:delete",
        ("maison",),
        "haute",
    )
    # Nature : celle du projet (Quotidien : coup de main).
    assert carte.nature is Nature.COUP_DE_MAIN
    assert _echeance(carte) == (date(2026, 11, 30), time(20, 0))
    assert (carte.assignes, carte.groupe) == (("enfant_1",), None)
    assert (carte.occurrence, carte.cree_par, carte.cree_par_systeme) == (
        1,
        "parent_a",
        False,
    )
    assert (regle.derniere_occurrence, regle.version) == (1, 1)
    assert (regle.derniere_date, regle.dernier_membre) == (
        date(2026, 11, 30),
        "enfant_1",
    )


async def test_creation_nature_du_modele_et_modes(gestion: KanbanManager) -> None:
    """CA7 : la nature du modèle prime ; ensemble et premier."""
    ensemble = await creer_regle(
        gestion,
        qui={"mode": "ensemble", "membres": ["enfant_2", "enfant_1"]},
        modele={"titre": "Devoirs", "projet": "quotidien", "nature": "obligatoire"},
    )
    (carte,) = cartes(gestion, ensemble.id)
    assert carte.nature is Nature.OBLIGATOIRE
    assert carte.assignes == ("enfant_2", "enfant_1")
    premier = await creer_regle(
        gestion,
        qui={"mode": "premier"},
        modele={"titre": "Vaisselle", "projet": "ecole", "groupe": "enfants"},
    )
    (carte,) = cartes(gestion, premier.id)
    assert (carte.assignes, carte.groupe, carte.nature) == (
        (),
        "enfants",
        Nature.OBLIGATOIRE,
    )
    assert carte.echeance is not None
    assert carte.echeance.heure is None


async def test_creation_debut_par_defaut_aujourd_hui(gestion: KanbanManager) -> None:
    """Sans début : aujourd'hui, date locale de HA."""
    regle = await creer_regle(gestion, regle="FREQ=DAILY", debut=None)
    assert regle.debut == date(2026, 11, 30)


async def test_creation_fin_avant_la_premiere_carte(gestion: KanbanManager) -> None:
    """CA6 : une fin antérieure à la première carte est refusée, rien n'est écrit."""
    avant = gestion._serialiser()
    with pytest.raises(ErreurValidation) as erreur:
        await creer_regle(
            gestion,
            regle="FREQ=WEEKLY;BYDAY=TH",
            fin={"type": "le", "date": "2026-12-01"},
        )
    assert erreur.value.champ == "fin.date"
    assert gestion._serialiser() == avant


async def test_rattacher_un_ticket(gestion: KanbanManager) -> None:
    """CA7 : un ticket existant devient la carte n° 1 (échéance gardée ou complétée)."""
    avec = await gestion.async_creer_ticket(
        "Arroser",
        "maison",
        statut="en_cours",
        assignes=["enfant_2"],
        echeance={"date": "2026-12-02"},
    )
    recues = _ecouter(gestion)
    regle = await creer_regle(gestion, ticket_id=avec.id, version_attendue=1)
    assert _resume(recues[-1]) == [("recurrence", "cree"), ("ticket", "modifie")]
    carte = gestion.ticket(avec.id)
    assert (carte.recurrence_id, carte.occurrence, carte.version) == (regle.id, 1, 2)
    assert carte.statut is Statut.EN_COURS
    assert _echeance(carte) == (date(2026, 12, 2), None)
    assert regle.derniere_date == date(2026, 12, 2)
    # Son assignée est dans la rotation : c'était son tour.
    assert regle.dernier_membre == "enfant_2"
    assert len(cartes(gestion, regle.id)) == 1

    sans = await gestion.async_creer_ticket("Aérer", "maison")
    regle = await creer_regle(gestion, ticket_id=sans.id, version_attendue=1)
    assert _echeance(gestion.ticket(sans.id)) == (date(2026, 11, 30), time(20, 0))


@pytest.mark.parametrize(
    ("etat", "message"),
    [
        ("idee", "Une idée se répète une fois validée."),
        ("fait", "Ce ticket est fait."),
        ("archive", "Ce ticket est archivé."),
        ("recurrent", "Ce ticket est déjà une tâche récurrente."),
    ],
)
async def test_rattacher_refuse(
    gestion: KanbanManager, etat: str, message: str
) -> None:
    """CA7 : idée, fait, archivé ou déjà récurrent : conflit, rien ne change."""
    if etat == "recurrent":
        ticket = cartes(gestion, (await creer_regle(gestion)).id)[0]
    else:
        ticket = await gestion.async_creer_ticket(
            "Ranger", "maison", statut="idee" if etat == "idee" else "a_faire"
        )
        if etat == "fait":
            ticket = await gestion.async_modifier_ticket(ticket.id, statut="fait")
        if etat == "archive":
            ticket = await gestion.async_archiver_ticket(ticket.id)
    avant = gestion._serialiser()
    with pytest.raises(ConflitEtat, match=message):
        await creer_regle(gestion, ticket_id=ticket.id, version_attendue=ticket.version)
    assert gestion._serialiser() == avant


async def test_rattacher_version_perimee(gestion: KanbanManager) -> None:
    """CA7 : la version du ticket rattaché est contrôlée."""
    ticket = await gestion.async_creer_ticket("Ranger", "maison")
    with pytest.raises(ConflitVersion):
        await creer_regle(gestion, ticket_id=ticket.id, version_attendue=7)
    assert gestion.recurrences() == []


# ---------------------------------------------------------------------------
# CA8 : passage en Fait
# ---------------------------------------------------------------------------


async def test_passage_en_fait(
    gestion: KanbanManager, monkeypatch: pytest.MonkeyPatch
) -> None:
    """CA8 : la carte suivante dans la même publication, une seule sauvegarde."""
    regle = await creer_regle(gestion)
    (carte,) = cartes(gestion, regle.id)
    sauvegardes: list[Any] = []
    origine = gestion._store.async_save

    async def compter(donnees: Any) -> None:
        sauvegardes.append(donnees)
        await origine(donnees)

    monkeypatch.setattr(gestion._store, "async_save", compter)
    recues = _ecouter(gestion)
    await _faire(gestion, carte.id)

    assert len(recues) == 1
    assert _resume(recues[0]) == [
        ("ticket", "modifie"),
        ("ticket", "cree"),
        ("recurrence", "modifie"),
        # P3-b : l'étoile de l'enfant (coup de main), en fin de lot.
        ("etoiles", "modifie"),
    ]
    assert len(sauvegardes) == 1
    premiere, suivante = cartes(gestion, regle.id)
    assert premiere.statut is Statut.FAIT
    assert suivante.statut is Statut.A_FAIRE
    assert (suivante.occurrence, suivante.cree_par, suivante.cree_par_systeme) == (
        2,
        None,
        True,
    )
    assert suivante.assignes == ("enfant_2",)
    assert _echeance(suivante) == (date(2026, 12, 3), time(20, 0))
    regle = gestion.recurrence(regle.id)
    assert (regle.derniere_occurrence, regle.version, regle.dernier_membre) == (
        2,
        2,
        "enfant_2",
    )
    assert recues[0].changements[2].avant.version == 1
    assert gestion.nb_faites(regle.id) == 1


async def test_toutes_les_voies_du_fait(gestion: KanbanManager) -> None:
    """CA8 : statut par modification, par prise puis Fait, par archivage en lot : idem."""
    regle = await creer_regle(gestion)
    (carte,) = cartes(gestion, regle.id)
    await gestion.async_modifier_ticket(carte.id, statut="en_cours")
    await gestion.async_modifier_ticket(
        carte.id, statut="en_attente", attente={"motif": "Pluie"}
    )
    assert len(cartes(gestion, regle.id)) == 1
    await gestion.async_modifier_ticket(carte.id, statut="fait", titre="Fini")
    assert len(cartes(gestion, regle.id)) == 2


async def test_carte_repoussee_ne_decale_pas_la_regle(gestion: KanbanManager) -> None:
    """CA3 : une échéance repoussée à la main ne décale pas la règle (CL2)."""
    regle = await creer_regle(gestion)
    (carte,) = cartes(gestion, regle.id)
    await gestion.async_modifier_ticket(
        carte.id, echeance={"date": "2026-12-02", "heure": "20:00"}
    )
    await _faire(gestion, carte.id)
    assert _echeance(cartes(gestion, regle.id)[1])[0] == date(2026, 12, 3)


async def test_carte_echangee_ne_decale_pas_la_rotation(gestion: KanbanManager) -> None:
    """CL3 : « cette fois, Enfant 2 » ne change pas le tour d'après."""
    regle = await creer_regle(gestion)
    (carte,) = cartes(gestion, regle.id)
    await gestion.async_modifier_ticket(carte.id, assignes=["enfant_2"])
    await _faire(gestion, carte.id)
    assert cartes(gestion, regle.id)[1].assignes == ("enfant_2",)


async def test_finie_en_retard_saute_les_dates_passees(
    gestion: KanbanManager, paris: FrozenDateTimeFactory
) -> None:
    """CA3 : finie le jeudi à 21 h, la suivante est le lundi, pas le jeudi passé."""
    regle = await creer_regle(gestion)
    (carte,) = cartes(gestion, regle.id)
    paris.move_to("2026-12-03T21:00:00+01:00")
    await _faire(gestion, carte.id)
    suivante = cartes(gestion, regle.id)[1]
    assert (suivante.occurrence, _echeance(suivante)[0]) == (2, date(2026, 12, 7))


# ---------------------------------------------------------------------------
# CA9 : retard sans doublon
# ---------------------------------------------------------------------------


async def test_retard_sans_doublon(
    hass: HomeAssistant, gestion: KanbanManager, paris: FrozenDateTimeFactory
) -> None:
    """CA9 : trois semaines plus tard, travail du matin passé : une seule carte."""
    regle = await creer_regle(gestion)
    for jour in range(1, 22):
        instant = dt_util.parse_datetime(f"2026-12-{jour:02d}T08:00:30+01:00")
        assert instant is not None
        paris.move_to(instant)
        async_fire_time_changed(hass, instant)
        await hass.async_block_till_done()
    (carte,) = cartes(gestion, regle.id)
    assert carte.statut is Statut.A_FAIRE
    assert gestion.recurrence(regle.id).derniere_occurrence == 1
    # Finie très en retard : la suivante n'est pas datée dans le passé.
    await _faire(gestion, carte.id)
    assert _echeance(cartes(gestion, regle.id)[1])[0] == date(2026, 12, 21)


# ---------------------------------------------------------------------------
# CA10 : retour en arrière
# ---------------------------------------------------------------------------


async def test_fait_en_cours_fait(gestion: KanbanManager) -> None:
    """CA10 (repli Q3) : une seule suivante, la rotation n'avance qu'une fois."""
    regle = await creer_regle(gestion)
    (carte,) = cartes(gestion, regle.id)
    await _faire(gestion, carte.id)
    await gestion.async_modifier_ticket(carte.id, statut="en_cours")
    # La suivante, déjà créée, reste.
    assert len(cartes(gestion, regle.id)) == 2
    await _faire(gestion, carte.id)
    _premiere, suivante = cartes(gestion, regle.id)
    assert suivante.assignes == ("enfant_2",)
    regle = gestion.recurrence(regle.id)
    assert (regle.derniere_occurrence, regle.dernier_membre) == (2, "enfant_2")


async def test_ancienne_carte_refaite_ou_supprimee(gestion: KanbanManager) -> None:
    """CA10, CA12 : une carte qui n'est plus la dernière ne génère rien."""
    regle = await creer_regle(gestion)
    (carte,) = cartes(gestion, regle.id)
    await _faire(gestion, carte.id)
    await gestion.async_modifier_ticket(carte.id, statut="a_faire")
    await gestion.async_supprimer_ticket(carte.id)
    assert [c.occurrence for c in cartes(gestion, regle.id)] == [2]
    assert gestion.recurrence(regle.id).derniere_occurrence == 2


# ---------------------------------------------------------------------------
# CA12 : carte sautée (repli Q1)
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("geste", ["supprimer", "archiver", "ecarter", "en_lot"])
async def test_carte_sautee(gestion: KanbanManager, geste: str) -> None:
    """CA12 : la suivante est créée dans la même publication, tour au suivant."""
    regle = await creer_regle(gestion)
    (carte,) = cartes(gestion, regle.id)
    if geste == "ecarter":
        # Ramenée dans Idées (CL1) puis écartée : un archivage.
        await gestion.async_modifier_ticket(carte.id, statut="idee")
    recues = _ecouter(gestion)
    match geste:
        case "supprimer":
            await gestion.async_supprimer_ticket(carte.id)
            premier = ("ticket", "supprime")
        case "en_lot":
            await gestion.async_archiver_tickets([carte.id])
            premier = ("ticket", "archive")
        case _:
            await gestion.async_archiver_ticket(carte.id)
            premier = ("ticket", "archive")
    assert _resume(recues[0]) == [
        premier,
        ("ticket", "cree"),
        ("recurrence", "modifie"),
    ]
    suivante = cartes(gestion, regle.id)[-1]
    assert (suivante.occurrence, suivante.assignes) == (2, ("enfant_2",))
    assert _echeance(suivante)[0] == date(2026, 12, 3)
    assert gestion.nb_faites(regle.id) == 0


async def test_carte_sautee_apres_fin(gestion: KanbanManager) -> None:
    """CA12 : en apres_fin, la base est aujourd'hui."""
    regle = await creer_regle(gestion, regle="FREQ=WEEKLY;INTERVAL=2", base="apres_fin")
    (carte,) = cartes(gestion, regle.id)
    await gestion.async_supprimer_ticket(carte.id)
    assert _echeance(cartes(gestion, regle.id)[0])[0] == date(2026, 12, 14)


async def test_rien_a_sauter(gestion: KanbanManager) -> None:
    """CA12 : carte faite archivée, règle arrêtée, désarchivage : rien n'est généré."""
    regle = await creer_regle(gestion)
    (carte,) = cartes(gestion, regle.id)
    await _faire(gestion, carte.id)
    await gestion.async_archiver_ticket(carte.id)
    assert len(cartes(gestion, regle.id)) == 2
    # Désarchiver puis la sauter n'a pas d'effet : ce n'est plus la dernière.
    await gestion.async_archiver_ticket(carte.id, False)
    assert len(cartes(gestion, regle.id)) == 2

    deuxieme = cartes(gestion, regle.id)[1]
    regle = await gestion.async_activer_recurrence(regle.id, False)
    await gestion.async_supprimer_ticket(deuxieme.id)
    assert [c.occurrence for c in cartes(gestion, regle.id)] == [1]


async def test_desarchiver_une_carte_sautee(gestion: KanbanManager) -> None:
    """CL8 : désarchivée, elle redevient ouverte ; rien n'est généré ni retiré."""
    regle = await creer_regle(gestion)
    (carte,) = cartes(gestion, regle.id)
    await gestion.async_archiver_ticket(carte.id)
    await gestion.async_archiver_ticket(carte.id, False)
    assert [c.archive_le for c in cartes(gestion, regle.id)] == [None, None]


# ---------------------------------------------------------------------------
# CA6 : fin
# ---------------------------------------------------------------------------


async def test_fin_apres_n_fois(gestion: KanbanManager) -> None:
    """CA6 : la carte 2 est la dernière ; au Fait, la règle est terminée."""
    regle = await creer_regle(gestion, fin={"type": "apres", "nombre": 2})
    await _faire(gestion, cartes(gestion, regle.id)[0].id)
    recues = _ecouter(gestion)
    await _faire(gestion, cartes(gestion, regle.id)[1].id)
    assert _resume(recues[0]) == [
        ("ticket", "modifie"),
        ("recurrence", "modifie"),
        # P3-b : l'étoile de l'enfant (coup de main), en fin de lot.
        ("etoiles", "modifie"),
    ]
    assert len(cartes(gestion, regle.id)) == 2
    regle = gestion.recurrence(regle.id)
    assert regle.active is False
    assert regle.terminee_le == dt_util.utcnow()
    assert regle.version == 3


async def test_fin_a_une_date(gestion: KanbanManager) -> None:
    """CA6 : aucune carte n'est datée après la date de fin (incluse)."""
    regle = await creer_regle(gestion, fin={"type": "le", "date": "2026-12-03"})
    await _faire(gestion, cartes(gestion, regle.id)[0].id)
    await _faire(gestion, cartes(gestion, regle.id)[1].id)
    assert [_echeance(c)[0] for c in cartes(gestion, regle.id)] == [
        date(2026, 11, 30),
        date(2026, 12, 3),
    ]
    assert gestion.recurrence(regle.id).terminee_le is not None


async def test_fin_jamais(gestion: KanbanManager) -> None:
    """CA6 : sans fin, les cartes continuent."""
    regle = await creer_regle(gestion, regle="FREQ=DAILY")
    for _ in range(5):
        await _faire(gestion, cartes(gestion, regle.id)[-1].id)
    assert len(cartes(gestion, regle.id)) == 6
    assert gestion.recurrence(regle.id).active


# ---------------------------------------------------------------------------
# CA14 : arrêter et reprendre
# ---------------------------------------------------------------------------


async def test_arreter_garde_la_carte(gestion: KanbanManager) -> None:
    """CA14 : la carte ouverte reste et ne génère plus rien."""
    regle = await creer_regle(gestion)
    regle = await gestion.async_activer_recurrence(regle.id, False, version_attendue=1)
    assert (regle.active, regle.version, regle.terminee_le) == (False, 2, None)
    (carte,) = cartes(gestion, regle.id)
    assert carte.recurrence_id == regle.id
    await _faire(gestion, carte.id)
    assert len(cartes(gestion, regle.id)) == 1
    with pytest.raises(ConflitEtat, match="déjà arrêtée"):
        await gestion.async_activer_recurrence(regle.id, False)


async def test_reprendre(gestion: KanbanManager) -> None:
    """CA14 : avec carte ouverte, rien ; sans carte ouverte, la suivante tout de suite."""
    regle = await creer_regle(gestion)
    await gestion.async_activer_recurrence(regle.id, False)
    recues = _ecouter(gestion)
    regle = await gestion.async_activer_recurrence(regle.id, True)
    assert _resume(recues[-1]) == [("recurrence", "modifie")]
    assert len(cartes(gestion, regle.id)) == 1
    assert regle.version == 3

    await gestion.async_activer_recurrence(regle.id, False)
    await _faire(gestion, cartes(gestion, regle.id)[0].id)
    regle = await gestion.async_activer_recurrence(regle.id, True)
    assert _resume(recues[-1]) == [("ticket", "cree"), ("recurrence", "modifie")]
    assert regle.version == 5
    suivante = cartes(gestion, regle.id)[1]
    assert (suivante.occurrence, _echeance(suivante)[0]) == (2, date(2026, 12, 3))
    with pytest.raises(ConflitEtat, match="déjà active"):
        await gestion.async_activer_recurrence(regle.id, True)


async def test_reprendre_fin_atteinte(gestion: KanbanManager) -> None:
    """CA14 : une règle terminée dont la fin est atteinte ne reprend pas."""
    regle = await creer_regle(gestion, fin={"type": "apres", "nombre": 1})
    await _faire(gestion, cartes(gestion, regle.id)[0].id)
    regle = gestion.recurrence(regle.id)
    assert regle.terminee_le is not None
    avant = gestion._serialiser()
    with pytest.raises(ConflitEtat, match="changez la fin d'abord"):
        await gestion.async_activer_recurrence(regle.id, True)
    assert gestion._serialiser() == avant
    # La fin changée, elle reprend : terminee_le est effacé.
    await gestion.async_modifier_recurrence(
        regle.id, fin={"type": "apres", "nombre": 3}
    )
    regle = await gestion.async_activer_recurrence(regle.id, True)
    assert (regle.active, regle.terminee_le) == (True, None)
    assert len(cartes(gestion, regle.id)) == 2


async def test_reprise_refusee_si_membre_archive(gestion: KanbanManager) -> None:
    """CL5, P2-a : un membre archivé de la rotation bloque la reprise."""
    regle = await creer_regle(gestion)
    await gestion.async_activer_recurrence(regle.id, False)
    await _faire(gestion, cartes(gestion, regle.id)[0].id)
    await gestion.async_archiver_membre("enfant_1")
    with pytest.raises(ErreurValidation) as erreur:
        await gestion.async_activer_recurrence(regle.id, True)
    assert erreur.value.champ == "qui.membres"


async def test_reprise_refusee_si_groupe_archive(gestion: KanbanManager) -> None:
    """P2-a : un groupe archivé du modèle bloque la reprise."""
    groupe = await gestion.async_creer_groupe("Les grands", ["enfant_1"])
    regle = await creer_regle(
        gestion,
        qui={"mode": "premier"},
        modele={"titre": "Vaisselle", "projet": "maison", "groupe": groupe.id},
    )
    await gestion.async_activer_recurrence(regle.id, False)
    await _faire(gestion, cartes(gestion, regle.id)[0].id)
    await gestion.async_archiver_groupe(groupe.id)
    with pytest.raises(ErreurValidation) as erreur:
        await gestion.async_activer_recurrence(regle.id, True)
    assert erreur.value.champ == "modele.groupe"


# ---------------------------------------------------------------------------
# CA13 : modifier la règle
# ---------------------------------------------------------------------------


async def test_modifier_vaut_pour_les_cartes_suivantes(gestion: KanbanManager) -> None:
    """CA13 : nouveau modèle et nouvelle règle pour la suivante ; carte ouverte inchangée."""
    regle = await creer_regle(gestion)
    (carte,) = cartes(gestion, regle.id)
    regle = await gestion.async_modifier_recurrence(
        regle.id,
        version_attendue=1,
        regle="FREQ=WEEKLY;BYDAY=TU",
        modele={"titre": "Sortir le bac", "projet": "quotidien", "heure": "19:00"},
    )
    assert regle.version == 2
    # Sans début fourni, la phase est calée sur la carte ouverte (30/11).
    assert regle.debut == date(2026, 11, 30)
    assert gestion.ticket(carte.id) == carte
    await _faire(gestion, carte.id)
    suivante = cartes(gestion, regle.id)[1]
    assert suivante.titre == "Sortir le bac"
    assert _echeance(suivante) == (date(2026, 12, 1), time(19, 0))


async def test_modifier_phase_calee_sur_la_carte_ouverte(
    gestion: KanbanManager,
) -> None:
    """CA13 : « toutes les 2 semaines » compte depuis la carte ouverte."""
    regle = await creer_regle(gestion, debut="2026-01-05")
    (carte,) = cartes(gestion, regle.id)
    await gestion.async_modifier_recurrence(
        regle.id, regle="FREQ=WEEKLY;INTERVAL=2;BYDAY=MO"
    )
    await _faire(gestion, carte.id)
    assert _echeance(cartes(gestion, regle.id)[1])[0] == date(2026, 12, 14)


async def test_modifier_rotation_recalee(gestion: KanbanManager) -> None:
    """CA5 : retirer le membre qui a la carte ouverte fait passer à celui qui le suivait."""
    regle = await creer_regle(
        gestion,
        qui={"mode": "tour_de_role", "membres": ["enfant_1", "enfant_2", "parent_b"]},
    )
    await _faire(gestion, cartes(gestion, regle.id)[0].id)
    assert cartes(gestion, regle.id)[1].assignes == ("enfant_2",)
    regle = await gestion.async_modifier_recurrence(
        regle.id, qui={"mode": "tour_de_role", "membres": ["enfant_1", "parent_b"]}
    )
    assert regle.dernier_membre == "enfant_1"
    await _faire(gestion, cartes(gestion, regle.id)[1].id)
    assert cartes(gestion, regle.id)[2].assignes == ("parent_b",)


async def test_recalculer_la_carte_ouverte(gestion: KanbanManager) -> None:
    """CA13 : sa date suit la nouvelle règle ; ses assignés aussi, si elle n'est pas commencée."""
    regle = await creer_regle(gestion)
    (carte,) = cartes(gestion, regle.id)
    recues = _ecouter(gestion)
    regle = await gestion.async_modifier_recurrence(
        regle.id,
        regle="FREQ=WEEKLY;BYDAY=WE",
        qui={"mode": "tour_de_role", "membres": ["enfant_2"]},
        recalculer_carte_ouverte=True,
    )
    assert _resume(recues[0]) == [("ticket", "modifie"), ("recurrence", "modifie")]
    recalee = gestion.ticket(carte.id)
    assert _echeance(recalee) == (date(2026, 12, 2), time(20, 0))
    assert recalee.assignes == ("enfant_2",)
    assert (regle.debut, regle.derniere_date, regle.dernier_membre) == (
        date(2026, 12, 2),
        date(2026, 12, 2),
        "enfant_2",
    )


async def test_recalculer_garde_les_assignes_d_une_carte_commencee(
    gestion: KanbanManager,
) -> None:
    """CA13 : une carte en cours garde ses assignés, mais change de date."""
    regle = await creer_regle(gestion)
    (carte,) = cartes(gestion, regle.id)
    await gestion.async_modifier_ticket(carte.id, statut="en_cours")
    await gestion.async_modifier_recurrence(
        regle.id,
        regle="FREQ=WEEKLY;BYDAY=WE",
        qui={"mode": "tour_de_role", "membres": ["enfant_2"]},
        recalculer_carte_ouverte=True,
    )
    recalee = gestion.ticket(carte.id)
    assert recalee.assignes == ("enfant_1",)
    assert _echeance(recalee)[0] == date(2026, 12, 2)


async def test_recalculer_qui_seul_garde_la_date_d_une_carte_finie_en_avance(
    gestion: KanbanManager, paris: FrozenDateTimeFactory
) -> None:
    """Relecture P3-a : « qui » seul ne ramène pas la carte sur une date déjà faite.

    Lundi et jeudi ; la carte du lundi 30/11 est finie en avance le dimanche
    29/11 (la suivante est celle du jeudi 3/12). Le même dimanche, un parent
    change « qui » en cochant « Recalculer aussi la carte ouverte » : la
    carte reste au jeudi, et le début de la règle ne bouge pas.
    """
    paris.move_to("2026-11-29T10:00:00+01:00")
    regle = await creer_regle(gestion)
    await _faire(gestion, cartes(gestion, regle.id)[0].id)
    ouverte = cartes(gestion, regle.id)[1]
    assert _echeance(ouverte) == (date(2026, 12, 3), time(20, 0))
    regle = await gestion.async_modifier_recurrence(
        regle.id,
        qui={"mode": "ensemble", "membres": ["enfant_1", "enfant_2"]},
        recalculer_carte_ouverte=True,
    )
    recalee = gestion.ticket(ouverte.id)
    assert _echeance(recalee) == (date(2026, 12, 3), time(20, 0))
    assert recalee.assignes == ("enfant_1", "enfant_2")
    assert (regle.debut, regle.derniere_date) == (
        date(2026, 11, 30),
        date(2026, 12, 3),
    )


async def test_recalculer_rythme_ne_reprend_pas_une_date_deja_faite(
    gestion: KanbanManager, paris: FrozenDateTimeFactory
) -> None:
    """Relecture P3-a : le recalcul part du lendemain de la carte précédente.

    Même dimanche que ci-dessus, mais la règle passe à « lundi et
    mercredi » : la carte ouverte va au mercredi 2/12, pas au lundi 30/11
    (déjà fait en avance).
    """
    paris.move_to("2026-11-29T10:00:00+01:00")
    regle = await creer_regle(gestion)
    await _faire(gestion, cartes(gestion, regle.id)[0].id)
    ouverte = cartes(gestion, regle.id)[1]
    regle = await gestion.async_modifier_recurrence(
        regle.id, regle="FREQ=WEEKLY;BYDAY=MO,WE", recalculer_carte_ouverte=True
    )
    assert _echeance(gestion.ticket(ouverte.id)) == (date(2026, 12, 2), time(20, 0))
    assert (regle.debut, regle.derniere_date) == (date(2026, 12, 2), date(2026, 12, 2))


async def test_recalculer_qui_seul_garde_la_phase(
    gestion: KanbanManager, paris: FrozenDateTimeFactory
) -> None:
    """Relecture P3-a : toutes les 2 semaines, « qui » changé un mercredi.

    Début le lundi 23/11, carte ouverte le 7/12. Le mercredi 2/12, seul
    « qui » change, avec le recalcul : la carte reste au 7/12, le début au
    23/11, et la suivante tombe le 21/12.
    """
    paris.move_to("2026-11-23T10:00:00+01:00")
    regle = await creer_regle(
        gestion, regle="FREQ=WEEKLY;INTERVAL=2;BYDAY=MO", debut="2026-11-23"
    )
    await _faire(gestion, cartes(gestion, regle.id)[0].id)
    ouverte = cartes(gestion, regle.id)[1]
    assert _echeance(ouverte)[0] == date(2026, 12, 7)
    paris.move_to("2026-12-02T10:00:00+01:00")
    regle = await gestion.async_modifier_recurrence(
        regle.id,
        qui={"mode": "tour_de_role", "membres": ["enfant_2", "parent_b"]},
        recalculer_carte_ouverte=True,
    )
    recalee = gestion.ticket(ouverte.id)
    assert _echeance(recalee)[0] == date(2026, 12, 7)
    assert recalee.assignes == ("enfant_2",)
    assert regle.debut == date(2026, 11, 23)
    await _faire(gestion, ouverte.id)
    suivante = cartes(gestion, regle.id)[2]
    assert _echeance(suivante)[0] == date(2026, 12, 21)
    assert suivante.assignes == ("parent_b",)


async def test_recalculer_heure_seule(gestion: KanbanManager) -> None:
    """Sans changement de rythme, seule l'heure du modèle suit ; la date reste."""
    regle = await creer_regle(gestion, debut="2026-11-26")
    (carte,) = cartes(gestion, regle.id)
    regle = await gestion.async_modifier_recurrence(
        regle.id,
        modele={
            "titre": "Sortir les poubelles",
            "projet": "quotidien",
            "heure": "19:00",
        },
        recalculer_carte_ouverte=True,
    )
    assert _echeance(gestion.ticket(carte.id)) == (date(2026, 11, 30), time(19, 0))
    assert regle.debut == date(2026, 11, 26)


async def test_recalculer_sur_regle_arretee_ne_change_pas_le_debut(
    gestion: KanbanManager,
) -> None:
    """Relecture P3-a : règle arrêtée, le recalcul est sans effet.

    Le début ne prend pas la date du jour ; seule la règle de phase de
    3.7.1 s'applique (tour 2, M-4).
    """
    regle = await creer_regle(gestion, debut="2026-11-26")
    (carte,) = cartes(gestion, regle.id)
    await gestion.async_activer_recurrence(regle.id, False)
    regle = await gestion.async_modifier_recurrence(
        regle.id,
        regle="FREQ=WEEKLY;BYDAY=TU",
        recalculer_carte_ouverte=True,
    )
    # Le rythme change : la phase se cale sur la carte ouverte, pas sur
    # aujourd'hui, et la carte ne bouge pas.
    assert regle.debut == date(2026, 11, 30)
    regle = await gestion.async_modifier_recurrence(
        regle.id,
        qui={"mode": "ensemble", "membres": ["enfant_1", "enfant_2"]},
        recalculer_carte_ouverte=True,
    )
    assert regle.debut == date(2026, 11, 30)
    assert gestion.ticket(carte.id) == carte


async def test_recalculer_sur_regle_arretee_debut_ancien(
    gestion: KanbanManager,
) -> None:
    """Relecture P3-a : « qui » seul sur une règle arrêtée, début du 26/11 gardé."""
    regle = await creer_regle(gestion, debut="2026-11-26")
    await gestion.async_activer_recurrence(regle.id, False)
    regle = await gestion.async_modifier_recurrence(
        regle.id,
        qui={"mode": "ensemble", "membres": ["enfant_1", "enfant_2"]},
        recalculer_carte_ouverte=True,
    )
    assert regle.debut == date(2026, 11, 26)


async def test_recalculer_avec_debut_saisi_garde_sa_phase(
    gestion: KanbanManager, paris: FrozenDateTimeFactory
) -> None:
    """Relecture P3-a, tour 2 (M-1) : la date recalculée est une date de la règle.

    Toutes les 2 semaines le lundi, début le 23/11, carte ouverte le 7/12.
    Le mercredi 2/12, la règle passe au jeudi, début saisi le jeudi 26/11,
    avec le recalcul : la carte va au jeudi 10/12 (26/11 plus 2 semaines),
    pas au jeudi 3/12 (hors de la règle). La suivante tombe le 24/12.
    """
    paris.move_to("2026-11-23T10:00:00+01:00")
    regle = await creer_regle(
        gestion, regle="FREQ=WEEKLY;INTERVAL=2;BYDAY=MO", debut="2026-11-23"
    )
    await _faire(gestion, cartes(gestion, regle.id)[0].id)
    ouverte = cartes(gestion, regle.id)[1]
    assert _echeance(ouverte)[0] == date(2026, 12, 7)
    paris.move_to("2026-12-02T10:00:00+01:00")
    regle = await gestion.async_modifier_recurrence(
        regle.id,
        regle="FREQ=WEEKLY;INTERVAL=2;BYDAY=TH",
        debut="2026-11-26",
        recalculer_carte_ouverte=True,
    )
    assert _echeance(gestion.ticket(ouverte.id)) == (date(2026, 12, 10), time(20, 0))
    assert (regle.debut, regle.derniere_date) == (
        date(2026, 11, 26),
        date(2026, 12, 10),
    )
    await _faire(gestion, ouverte.id)
    assert _echeance(cartes(gestion, regle.id)[2])[0] == date(2026, 12, 24)


async def test_recalculer_apres_la_fin_est_refuse(gestion: KanbanManager) -> None:
    """Relecture P3-a, tour 2 (M-3) : la carte ouverte ne passe pas après la fin.

    Fin « le 1/12 », carte ouverte le lundi 30/11 ; la règle passe au
    vendredi avec le recalcul : la carte tomberait le 4/12, la modification
    est refusée et rien n'est écrit. Sans le recalcul, elle passe.
    """
    regle = await creer_regle(gestion, fin={"type": "le", "date": "2026-12-01"})
    (carte,) = cartes(gestion, regle.id)
    recues = _ecouter(gestion)
    avant = gestion._serialiser()
    with pytest.raises(ConflitEtat) as erreur:
        await gestion.async_modifier_recurrence(
            regle.id,
            regle="FREQ=WEEKLY;BYDAY=FR",
            recalculer_carte_ouverte=True,
            version_attendue=1,
        )
    assert str(erreur.value) == (
        "La carte ouverte tomberait après la fin de la répétition : décochez "
        "« Recalculer aussi la carte ouverte » ou changez la fin."
    )
    assert gestion._serialiser() == avant
    assert recues == []
    regle = await gestion.async_modifier_recurrence(
        regle.id, regle="FREQ=WEEKLY;BYDAY=FR", version_attendue=1
    )
    assert gestion.ticket(carte.id) == carte
    assert regle.version == 2


async def test_meme_regle_renvoyee_ne_recale_pas_la_phase(
    gestion: KanbanManager,
) -> None:
    """Une RRULE renvoyée à l'identique (autre écriture) ne change pas le début."""
    regle = await creer_regle(gestion, debut="2026-11-26")
    regle = await gestion.async_modifier_recurrence(
        regle.id, regle="freq=weekly; byday=TH,MO"
    )
    assert regle.debut == date(2026, 11, 26)


@pytest.mark.parametrize(
    ("champs", "champ"),
    [
        ({"debut": "0001-01-01"}, "debut"),
        ({"debut": "2025-11-29"}, "debut"),
        ({"debut": "2031-12-01"}, "debut"),
        ({"debut": "9990-01-01"}, "debut"),
        ({"fin": {"type": "le", "date": "2031-12-01"}}, "fin.date"),
        ({"fin": {"type": "le", "date": "9999-12-31"}}, "fin.date"),
    ],
)
async def test_dates_saisies_bornees(
    gestion: KanbanManager, champs: dict[str, Any], champ: str
) -> None:
    """Relecture P3-a : début et fin d'un an avant à 5 ans après.

    À la création comme à la modification ; rien n'est écrit.
    """
    avant = gestion._serialiser()
    with pytest.raises(ErreurValidation) as erreur:
        await creer_regle(gestion, **champs)
    assert erreur.value.champ == champ
    assert "entre le 30/11/2025 et le 30/11/2031" in str(erreur.value)
    assert gestion._serialiser() == avant
    regle = await creer_regle(gestion)
    avant = gestion._serialiser()
    with pytest.raises(ErreurValidation) as erreur:
        await gestion.async_modifier_recurrence(regle.id, **champs)
    assert erreur.value.champ == champ
    assert gestion._serialiser() == avant


async def test_dates_saisies_bornes_incluses(gestion: KanbanManager) -> None:
    """Les bornes elles-mêmes sont permises ; une règle ancienne reste modifiable."""
    regle = await creer_regle(
        gestion, debut="2025-11-30", fin={"type": "le", "date": "2031-11-30"}
    )
    assert (regle.debut, regle.fin.date) == (date(2025, 11, 30), date(2031, 11, 30))
    # Une règle plus ancienne (fichier d'il y a des années) : son début et sa
    # fin renvoyés tels quels restent permis.
    ancienne = dataclasses.replace(regle, debut=date(2020, 1, 6))
    gestion._recurrences[regle.id] = ancienne
    regle = await gestion.async_modifier_recurrence(
        regle.id,
        debut="2020-01-06",
        fin={"type": "le", "date": "2031-11-30"},
        qui={"mode": "ensemble", "membres": ["enfant_1"]},
    )
    assert regle.debut == date(2020, 1, 6)


async def test_version_de_regle_perimee(gestion: KanbanManager) -> None:
    """CA11 : une génération avance la version ; une modification périmée est refusée."""
    regle = await creer_regle(gestion)
    await _faire(gestion, cartes(gestion, regle.id)[0].id)
    avant = gestion._serialiser()
    for appel in (
        gestion.async_modifier_recurrence(
            regle.id, version_attendue=1, regle="FREQ=DAILY"
        ),
        gestion.async_activer_recurrence(regle.id, False, version_attendue=1),
        gestion.async_supprimer_recurrence(regle.id, version_attendue=1),
    ):
        with pytest.raises(ConflitVersion):
            await appel
    assert gestion._serialiser() == avant


async def test_supprimer_regle_detache_la_carte_ouverte(gestion: KanbanManager) -> None:
    """CL9 : la carte ouverte devient un ticket ordinaire."""
    regle = await creer_regle(gestion)
    (carte,) = cartes(gestion, regle.id)
    await gestion.async_supprimer_recurrence(regle.id, version_attendue=1)
    detachee = gestion.ticket(carte.id)
    assert (detachee.recurrence_id, detachee.occurrence) == (None, None)


# ---------------------------------------------------------------------------
# CA19 et 3.6.4 : projet archivé
# ---------------------------------------------------------------------------


async def test_projet_d_une_regle_active(gestion: KanbanManager) -> None:
    """CA19 : archivage refusé (avec le nombre de règles), permis une fois arrêtée."""
    regle = await creer_regle(gestion)
    avant = gestion._serialiser()
    with pytest.raises(
        ConflitReference,
        match=re.escape(
            "Impossible d'archiver le projet Quotidien : 1 tâche récurrente active "
            "l'utilise. Arrêtez-la d'abord."
        ),
    ):
        await gestion.async_modifier_projet("quotidien", archive=True)
    assert gestion._serialiser() == avant
    await creer_regle(gestion, regle="FREQ=DAILY")
    with pytest.raises(ConflitReference, match="2 tâches récurrentes actives"):
        await gestion.async_modifier_projet("quotidien", archive=True)
    await gestion.async_activer_recurrence(regle.id, False)
    for autre in gestion.recurrences():
        if autre.active:
            await gestion.async_activer_recurrence(autre.id, False)
    projet = await gestion.async_modifier_projet("quotidien", archive=True)
    assert projet.archive


async def test_generation_impossible(
    gestion: KanbanManager, caplog: pytest.LogCaptureFixture
) -> None:
    """3.6.4, CL6 : Fait accepté, règle arrêtée, avertissement journalisé."""
    regle = await creer_regle(gestion)
    (carte,) = cartes(gestion, regle.id)
    # Fichier modifié à la main : le projet est archivé malgré la règle.
    projet = gestion.projet("quotidien")
    gestion._projets["quotidien"] = dataclasses.replace(projet, archive=True)
    with caplog.at_level(logging.WARNING):
        await _faire(gestion, carte.id)
    assert gestion.ticket(carte.id).statut is Statut.FAIT
    assert len(cartes(gestion, regle.id)) == 1
    regle = gestion.recurrence(regle.id)
    assert (regle.active, regle.terminee_le, regle.version) == (False, None, 2)
    assert "tâche récurrente « Sortir les poubelles » arrêtée" in caplog.text


async def test_aucun_membre_actif(
    gestion: KanbanManager, caplog: pytest.LogCaptureFixture
) -> None:
    """3.4 : défensif ; sans membre actif, la carte est créée sans assigné."""
    regle = await creer_regle(gestion)
    gestion._membres = {
        i: dataclasses.replace(m, archive=True) if i.startswith("enfant") else m
        for i, m in gestion._membres.items()
    }
    with caplog.at_level(logging.WARNING):
        await _faire(gestion, cartes(gestion, regle.id)[0].id)
    assert cartes(gestion, regle.id)[1].assignes == ()
    assert "aucun membre actif" in caplog.text


# ---------------------------------------------------------------------------
# CA1 (repli 4.3) : ancres nulles
# ---------------------------------------------------------------------------


async def test_ancres_nulles(
    gestion: KanbanManager, hass_storage: dict[str, Any]
) -> None:
    """Retour arrière puis retour : date et membre repris de la dernière carte."""
    regle = await creer_regle(gestion)
    gestion._recurrences[regle.id] = dataclasses.replace(
        regle, derniere_date=None, dernier_membre=None
    )
    await _faire(gestion, cartes(gestion, regle.id)[0].id)
    suivante = cartes(gestion, regle.id)[1]
    assert (_echeance(suivante)[0], suivante.assignes) == (
        date(2026, 12, 3),
        ("enfant_2",),
    )
    stockee = hass_storage[STORAGE_KEY]["data"]["recurrences"][regle.id]
    assert (stockee["derniere_date"], stockee["dernier_membre"]) == (
        "2026-12-03",
        "enfant_2",
    )


async def test_ancres_nulles_sans_carte(gestion: KanbanManager) -> None:
    """Sans carte restante : aujourd'hui, et le premier de la liste."""
    regle = await creer_regle(gestion)
    await gestion.async_activer_recurrence(regle.id, False)
    await gestion.async_supprimer_ticket(cartes(gestion, regle.id)[0].id)
    regle = gestion.recurrence(regle.id)
    gestion._recurrences[regle.id] = dataclasses.replace(
        regle, derniere_date=None, dernier_membre=None
    )
    await gestion.async_activer_recurrence(regle.id, True)
    (carte,) = cartes(gestion, regle.id)
    assert (carte.occurrence, _echeance(carte)[0], carte.assignes) == (
        2,
        date(2026, 12, 3),
        ("enfant_1",),
    )


# ---------------------------------------------------------------------------
# CA15 : fuseau horaire (côté gestionnaire)
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("fuseau", ["Europe/Paris", "America/New_York"])
async def test_finie_a_minuit_et_demie(
    hass: HomeAssistant,
    manager: KanbanManager,
    famille: dict[str, Any],
    freezer: FrozenDateTimeFactory,
    fuseau: str,
) -> None:
    """CA15 : une tâche finie à 0 h 30 locale compte pour le jour local."""
    await hass.config.async_set_time_zone(fuseau)
    freezer.move_to(
        dt_util.parse_datetime("2026-03-29T10:00:00").replace(  # type: ignore[union-attr]
            tzinfo=dt_util.get_default_time_zone()
        )
    )
    regle = await creer_regle(
        manager, regle="FREQ=DAILY", base="apres_fin", debut="2026-03-29"
    )
    (carte,) = cartes(manager, regle.id)
    minuit_et_demie = dt_util.parse_datetime("2026-03-30T00:30:00")
    assert minuit_et_demie is not None
    freezer.move_to(minuit_et_demie.replace(tzinfo=dt_util.get_default_time_zone()))
    await _faire(manager, carte.id)
    assert _echeance(cartes(manager, regle.id)[1]) == (date(2026, 3, 31), time(20, 0))


@pytest.mark.parametrize("fuseau", ["Europe/Paris", "America/New_York"])
async def test_dimanche_20h_autour_des_changements_d_heure(
    hass: HomeAssistant,
    manager: KanbanManager,
    famille: dict[str, Any],
    freezer: FrozenDateTimeFactory,
    fuseau: str,
) -> None:
    """CA15 : une règle du dimanche à 20 h garde 20 h, en mars comme en octobre."""
    await hass.config.async_set_time_zone(fuseau)
    zone = dt_util.get_default_time_zone()

    def aller(texte: str) -> None:
        instant = dt_util.parse_datetime(texte)
        assert instant is not None
        freezer.move_to(instant.replace(tzinfo=zone))

    aller("2026-03-28T10:00:00")
    regle = await creer_regle(manager, regle="FREQ=WEEKLY;BYDAY=SU", debut="2026-03-28")
    aller("2026-03-29T21:00:00")
    await _faire(manager, cartes(manager, regle.id)[0].id)
    aller("2026-10-25T02:30:00")
    await _faire(manager, cartes(manager, regle.id)[1].id)
    assert [_echeance(c) for c in cartes(manager, regle.id)] == [
        (date(2026, 3, 29), time(20, 0)),
        (date(2026, 4, 5), time(20, 0)),
        (date(2026, 10, 25), time(20, 0)),
    ]


async def test_echeance_garde_l_heure_inexistante(gestion: KanbanManager) -> None:
    """CL13 : une heure inexistante le jour du changement reste « 02:30 »."""
    carte = Echeance.lire({"date": "2026-03-29", "heure": "02:30"})
    assert carte is not None
    assert carte.as_dict() == {"date": "2026-03-29", "heure": "02:30"}
