"""Tâche récurrente « le jour même » (lot P3-d) : le gestionnaire, horloge figée.

CA4, CA8 à CA15. Règle de référence : « Sortir les poubelles », lundi et
jeudi à 20 h, à tour de rôle Enfant 1 puis Enfant 2, en mode ``le_jour_meme``
(``JOUR_MEME``). Le lundi 30/11/2026 à 10 h (Paris), la carte n° 1 naît tout
de suite ; faite, la suivante est **attendue** le jeudi 3/12, sans carte.

Les passages du travail planifié sont appelés directement ici
(``async_faire_naitre_cartes``) ; les minuteries sont testées dans
``test_recurrence_minuit.py``.
"""

from __future__ import annotations

import dataclasses
from datetime import date
import logging
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial import recurrence as moteur
from custom_components.kanban_familial.changements import (
    Action,
    Collection,
    Publication,
)
from custom_components.kanban_familial.const import Apparition, Statut, TypeFin
from custom_components.kanban_familial.exceptions import ConflitEtat, ErreurValidation
from custom_components.kanban_familial.manager import KanbanManager

from .common import JOUR_MEME, LUNDI_10H, cartes, creer_regle

JEUDI = date(2026, 12, 3)
# Minuit du jeudi 3/12 à Paris (UTC+1).
MINUIT_JEUDI = "2026-12-02T23:00:00+00:00"


@pytest.fixture
async def jm(
    hass: HomeAssistant,
    manager: KanbanManager,
    famille: dict[str, Any],
    freezer: FrozenDateTimeFactory,
) -> KanbanManager:
    """Le gestionnaire, à Paris, le lundi 30/11/2026 à 10 h, avec la famille."""
    await hass.config.async_set_time_zone("Europe/Paris")
    freezer.move_to(LUNDI_10H)
    return manager


async def _regle(manager: KanbanManager, **surcharge: Any) -> Any:
    """Règle « le jour même » (surchargeable)."""
    return await creer_regle(manager, **{**JOUR_MEME, **surcharge})


def _publications(manager: KanbanManager) -> list[Publication]:
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    return recues


def _resume(publication: Publication) -> list[tuple[Collection, Action]]:
    return [
        (c.collection, c.action)
        for c in publication.changements
        if c.collection is not Collection.ETOILES
    ]


async def _faire(manager: KanbanManager, ticket_id: str) -> None:
    await manager.async_modifier_ticket(ticket_id, statut="fait")


async def _attendre_jeudi(manager: KanbanManager) -> Any:
    """Règle créée lundi, carte n° 1 faite : la suivante attend jeudi."""
    regle = await _regle(manager)
    await _faire(manager, cartes(manager, regle.id)[0].id)
    regle = manager.recurrence(regle.id)
    assert regle.attendue_le == JEUDI
    return regle


# ---------------------------------------------------------------------------
# CA4 : passage en Fait
# ---------------------------------------------------------------------------


async def test_fait_la_veille_dates_fixes(jm: KanbanManager) -> None:
    """CA4 : la date suivante est jeudi : aucune carte, une date attendue."""
    regle = await _regle(jm)
    (carte,) = cartes(jm, regle.id)
    assert (carte.occurrence, carte.echeance.date) == (1, date(2026, 11, 30))
    recues = _publications(jm)
    await _faire(jm, carte.id)

    (publication,) = recues
    assert _resume(publication) == [
        (Collection.TICKET, Action.MODIFIE),
        (Collection.RECURRENCE, Action.MODIFIE),
    ]
    apres = jm.recurrence(regle.id)
    assert (
        apres.attendue_le,
        apres.version,
        apres.derniere_occurrence,
        apres.dernier_membre,
        apres.derniere_date,
    ) == (JEUDI, regle.version + 1, 1, "enfant_1", date(2026, 11, 30))
    assert [c.id for c in cartes(jm, regle.id)] == [carte.id]
    assert jm.carte_ouverte(apres) is None


async def test_fait_la_veille_apres_fin(jm: KanbanManager) -> None:
    """CA4 : base « après avoir été finie », tous les 2 jours : attendue mercredi."""
    regle = await _regle(jm, regle="FREQ=DAILY;INTERVAL=2", base="apres_fin")
    await _faire(jm, cartes(jm, regle.id)[0].id)
    apres = jm.recurrence(regle.id)
    assert apres.attendue_le == date(2026, 12, 2)
    assert len(cartes(jm, regle.id)) == 1


async def test_date_suivante_aujourd_hui(
    jm: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA4 : carte du lundi faite en retard le jeudi à 9 h : la suivante naît."""
    regle = await _regle(jm)
    freezer.move_to("2026-12-03T09:00:00+01:00")
    await _faire(jm, cartes(jm, regle.id)[0].id)
    apres = jm.recurrence(regle.id)
    assert apres.attendue_le is None
    deuxieme = cartes(jm, regle.id)[1]
    assert (
        deuxieme.occurrence,
        deuxieme.echeance.date,
        deuxieme.assignes,
        deuxieme.annonce_differee,
    ) == (2, JEUDI, ("enfant_2",), False)


async def test_des_que_faite_inchange(jm: KanbanManager) -> None:
    """CA4 : en « dès que la précédente est faite », la suivante naît au Fait."""
    regle = await _regle(jm, apparition="des_que_faite")
    assert regle.apparition is Apparition.DES_QUE_FAITE
    await _faire(jm, cartes(jm, regle.id)[0].id)
    assert jm.recurrence(regle.id).attendue_le is None
    assert [c.echeance.date for c in cartes(jm, regle.id)] == [
        date(2026, 11, 30),
        JEUDI,
    ]


# ---------------------------------------------------------------------------
# CA5 : naissance (passage appelé directement)
# ---------------------------------------------------------------------------


async def test_naissance(jm: KanbanManager, freezer: FrozenDateTimeFactory) -> None:
    """CA5 : la carte naît datée du jour prévu, numéro suivant, membre suivant."""
    regle = await _attendre_jeudi(jm)
    assert await jm.async_faire_naitre_cartes(differer_annonce=True) == []
    freezer.move_to(MINUIT_JEUDI)
    recues = _publications(jm)
    (carte,) = await jm.async_faire_naitre_cartes(differer_annonce=True)
    (publication,) = recues
    assert _resume(publication) == [
        (Collection.TICKET, Action.CREE),
        (Collection.RECURRENCE, Action.MODIFIE),
    ]
    assert (
        carte.occurrence,
        carte.echeance.date,
        carte.echeance.heure.strftime("%H:%M"),
        carte.statut,
        carte.assignes,
        carte.cree_par,
        carte.cree_par_systeme,
        carte.annonce_differee,
        carte.titre,
    ) == (
        2,
        JEUDI,
        "20:00",
        Statut.A_FAIRE,
        ("enfant_2",),
        None,
        True,
        True,
        "Sortir les poubelles",
    )
    apres = jm.recurrence(regle.id)
    assert (
        apres.attendue_le,
        apres.derniere_occurrence,
        apres.derniere_date,
        apres.dernier_membre,
        apres.version,
    ) == (None, 2, JEUDI, "enfant_2", regle.version + 1)
    # Idempotent : un second passage le même jour ne crée rien.
    assert await jm.async_faire_naitre_cartes(differer_annonce=False) == []
    assert len(recues) == 1


async def test_naissance_modele_et_rotation_du_jour(
    jm: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA5 : qui la fait et le modèle sont ceux du jour de la naissance."""
    regle = await _attendre_jeudi(jm)
    await jm.async_modifier_recurrence(
        regle.id,
        qui={"mode": "tour_de_role", "membres": ["enfant_1", "parent_a"]},
        modele={**JOUR_MEME["modele"], "titre": "Sortir le bac jaune"},
    )
    freezer.move_to(MINUIT_JEUDI)
    (carte,) = await jm.async_faire_naitre_cartes(differer_annonce=True)
    assert (carte.titre, carte.assignes) == ("Sortir le bac jaune", ("parent_a",))


async def test_naissance_saute_un_membre_archive(
    jm: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CL3 (filet) : un membre archivé entre-temps est sauté."""
    await _attendre_jeudi(jm)
    enfant = jm._membres["enfant_2"]
    jm._membres["enfant_2"] = dataclasses.replace(enfant, archive=True)
    freezer.move_to(MINUIT_JEUDI)
    (carte,) = await jm.async_faire_naitre_cartes(differer_annonce=True)
    assert carte.assignes == ("enfant_1",)


async def test_deux_regles_une_publication(
    jm: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CL6 : deux règles attendues le même jour : une publication, deux cartes."""
    await _attendre_jeudi(jm)
    await _attendre_jeudi(jm)
    freezer.move_to(MINUIT_JEUDI)
    recues = _publications(jm)
    nees = await jm.async_faire_naitre_cartes(differer_annonce=True)
    assert len(nees) == 2
    assert len(recues) == 1


async def test_des_que_faite_avec_date_attendue(
    jm: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CL10 : une règle « dès que faite » avec une date attendue (fichier modifié)."""
    regle = await _attendre_jeudi(jm)
    jm._recurrences[regle.id] = dataclasses.replace(
        jm.recurrence(regle.id), apparition=Apparition.DES_QUE_FAITE
    )
    freezer.move_to(MINUIT_JEUDI)
    (carte,) = await jm.async_faire_naitre_cartes(differer_annonce=False)
    assert carte.echeance.date == JEUDI


# ---------------------------------------------------------------------------
# CA8 : création
# ---------------------------------------------------------------------------


async def test_creation_premiere_date_plus_tard(
    jm: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA8 : première date jeudi : aucune carte ; à sa date, la carte n° 1 naît."""
    recues = _publications(jm)
    regle = await _regle(jm, regle="FREQ=WEEKLY;BYDAY=TH")
    assert (regle.attendue_le, regle.derniere_occurrence, regle.derniere_date) == (
        JEUDI,
        0,
        None,
    )
    assert cartes(jm, regle.id) == []
    assert jm.derniere_carte(regle) is None
    (publication,) = recues
    assert _resume(publication) == [(Collection.RECURRENCE, Action.CREE)]
    freezer.move_to(MINUIT_JEUDI)
    (carte,) = await jm.async_faire_naitre_cartes(differer_annonce=True)
    assert (
        carte.occurrence,
        carte.echeance.date,
        carte.assignes,
        carte.cree_par,
        carte.cree_par_systeme,
    ) == (1, JEUDI, ("enfant_1",), None, True)


async def test_creation_aujourd_hui(jm: KanbanManager) -> None:
    """CA8 : première date aujourd'hui : carte n° 1 tout de suite, par le parent."""
    regle = await _regle(jm)
    (carte,) = cartes(jm, regle.id)
    assert (carte.cree_par, carte.cree_par_systeme, regle.attendue_le) == (
        "parent_a",
        False,
        None,
    )


async def test_creation_rattachement_inchange(jm: KanbanManager) -> None:
    """CA8 : un ticket rattaché devient la carte n° 1, même daté plus tard."""
    ticket = await jm.async_creer_ticket(
        "Sortir les poubelles",
        "quotidien",
        assignes=["enfant_1"],
        echeance={"date": "2026-12-07", "heure": "20:00"},
    )
    regle = await _regle(jm, ticket_id=ticket.id, version_attendue=ticket.version)
    assert (regle.attendue_le, regle.derniere_occurrence) == (None, 1)
    (carte,) = cartes(jm, regle.id)
    assert (carte.id, carte.echeance.date) == (ticket.id, date(2026, 12, 7))


# ---------------------------------------------------------------------------
# CA9 : modifier une règle qui attend
# ---------------------------------------------------------------------------


async def test_recalculer_la_date_attendue(jm: KanbanManager) -> None:
    """CA9 : nouveau rythme et « Recalculer » : la date attendue suit (mercredi)."""
    regle = await _attendre_jeudi(jm)
    apres = await jm.async_modifier_recurrence(
        regle.id, regle="FREQ=WEEKLY;BYDAY=WE", recalculer_carte_ouverte=True
    )
    assert (apres.attendue_le, apres.debut) == (date(2026, 12, 2), date(2026, 12, 2))
    assert len(cartes(jm, regle.id)) == 1


async def test_recalculer_avec_debut_saisi(jm: KanbanManager) -> None:
    """CA9 : un début saisi garde sa phase (toutes les 2 semaines)."""
    regle = await _attendre_jeudi(jm)
    apres = await jm.async_modifier_recurrence(
        regle.id,
        regle="FREQ=WEEKLY;INTERVAL=2;BYDAY=WE",
        debut="2026-11-25",
        recalculer_carte_ouverte=True,
    )
    assert (apres.attendue_le, apres.debut) == (date(2026, 12, 9), date(2026, 11, 25))


async def test_recalculer_tombe_aujourd_hui(
    jm: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA9 : la nouvelle date est aujourd'hui : la carte naît dans la même écriture."""
    regle = await _attendre_jeudi(jm)
    freezer.move_to("2026-12-01T10:00:00+01:00")
    recues = _publications(jm)
    apres = await jm.async_modifier_recurrence(
        regle.id, regle="FREQ=DAILY", recalculer_carte_ouverte=True
    )
    (publication,) = recues
    assert _resume(publication) == [
        (Collection.TICKET, Action.CREE),
        (Collection.RECURRENCE, Action.MODIFIE),
    ]
    assert (apres.attendue_le, apres.derniere_occurrence, apres.version) == (
        None,
        2,
        regle.version + 1,
    )
    carte = cartes(jm, regle.id)[1]
    assert (carte.echeance.date, carte.annonce_differee) == (date(2026, 12, 1), False)


async def test_recalculer_apres_la_fin_refuse(jm: KanbanManager) -> None:
    """CA9 : la nouvelle date passe après la fin « le … » : conflict, rien d'écrit."""
    regle = await _attendre_jeudi(jm)
    avant = jm._serialiser()
    with pytest.raises(ConflitEtat, match="prochaine carte tomberait après la fin"):
        await jm.async_modifier_recurrence(
            regle.id,
            regle="FREQ=WEEKLY;BYDAY=FR",
            fin={"type": "le", "date": "2026-12-03"},
            recalculer_carte_ouverte=True,
        )
    assert jm._serialiser() == avant


async def test_sans_recalcul_la_date_reste(jm: KanbanManager) -> None:
    """CA9 : sans recalcul, la date attendue reste ; la phase se cale sur elle."""
    regle = await _attendre_jeudi(jm)
    apres = await jm.async_modifier_recurrence(regle.id, regle="FREQ=WEEKLY;BYDAY=WE")
    assert (apres.attendue_le, apres.debut) == (JEUDI, JEUDI)
    # Rythme inchangé avec la case : rien ne bouge.
    encore = await jm.async_modifier_recurrence(
        regle.id,
        modele={**JOUR_MEME["modele"], "heure": "19:00"},
        recalculer_carte_ouverte=True,
    )
    assert encore.attendue_le == JEUDI


@pytest.mark.parametrize(
    "fin",
    [{"type": "apres", "nombre": 1}, {"type": "le", "date": "2026-12-02"}],
)
async def test_fin_changee_termine_la_regle(
    jm: KanbanManager, fin: dict[str, Any]
) -> None:
    """CA9 : une fin que la carte attendue dépasse termine la règle tout de suite."""
    regle = await _attendre_jeudi(jm)
    apres = await jm.async_modifier_recurrence(regle.id, fin=fin)
    assert (apres.active, apres.attendue_le, apres.version) == (
        False,
        None,
        regle.version + 1,
    )
    assert apres.terminee_le is not None
    assert len(cartes(jm, regle.id)) == 1


# ---------------------------------------------------------------------------
# CA10 : changement de mode (repli Q3)
# ---------------------------------------------------------------------------


async def test_vers_des_que_faite_la_carte_nait(jm: KanbanManager) -> None:
    """CA10 : la carte attendue naît tout de suite, datée du jour prévu."""
    regle = await _attendre_jeudi(jm)
    apres = await jm.async_modifier_recurrence(regle.id, apparition="des_que_faite")
    assert (apres.apparition, apres.attendue_le, apres.derniere_occurrence) == (
        Apparition.DES_QUE_FAITE,
        None,
        2,
    )
    carte = jm.carte_ouverte(apres)
    assert carte is not None
    assert (
        carte.echeance.date,
        carte.assignes,
        carte.annonce_differee,
        carte.cree_par_systeme,
    ) == (JEUDI, ("enfant_2",), False, True)


async def test_vers_le_jour_meme_la_carte_reste(jm: KanbanManager) -> None:
    """CA10 : une carte déjà créée pour plus tard reste la carte ouverte."""
    regle = await _regle(jm, apparition="des_que_faite")
    await _faire(jm, cartes(jm, regle.id)[0].id)
    ouverte = cartes(jm, regle.id)[1]
    apres = await jm.async_modifier_recurrence(regle.id, apparition="le_jour_meme")
    assert (apres.apparition, apres.attendue_le) == (Apparition.LE_JOUR_MEME, None)
    assert jm.carte_ouverte(apres) == ouverte
    assert len(cartes(jm, regle.id)) == 2


# ---------------------------------------------------------------------------
# CA11 : arrêter, reprendre, supprimer
# ---------------------------------------------------------------------------


async def test_arreter_efface_la_date(
    jm: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA11 : arrêter efface la date attendue ; le passage ne crée rien."""
    regle = await _attendre_jeudi(jm)
    apres = await jm.async_activer_recurrence(regle.id, False)
    assert (apres.active, apres.attendue_le) == (False, None)
    freezer.move_to(MINUIT_JEUDI)
    assert await jm.async_faire_naitre_cartes(differer_annonce=True) == []


async def test_arreter_par_modifier_efface_la_date(jm: KanbanManager) -> None:
    """CA11 : l'arrêt par un appel interne (``active`` faux) l'efface aussi."""
    regle = await _attendre_jeudi(jm)
    apres = await jm.async_modifier_recurrence(regle.id, active=False)
    assert (apres.active, apres.attendue_le) == (False, None)


async def test_reprendre_plus_tard(jm: KanbanManager) -> None:
    """CA11 : reprendre recalcule : jeudi, la date est attendue."""
    regle = await _attendre_jeudi(jm)
    await jm.async_activer_recurrence(regle.id, False)
    apres = await jm.async_activer_recurrence(regle.id, True)
    assert (apres.active, apres.attendue_le) == (True, JEUDI)
    assert len(cartes(jm, regle.id)) == 1


async def test_reprendre_aujourd_hui(
    jm: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA11 : reprise le jeudi : la carte naît tout de suite."""
    regle = await _attendre_jeudi(jm)
    await jm.async_activer_recurrence(regle.id, False)
    freezer.move_to("2026-12-03T09:00:00+01:00")
    apres = await jm.async_activer_recurrence(regle.id, True)
    assert (apres.attendue_le, apres.derniere_occurrence) == (None, 2)
    assert cartes(jm, regle.id)[1].echeance.date == JEUDI


async def test_supprimer_ne_laisse_rien(
    jm: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA11 : la règle supprimée n'a plus de date attendue."""
    regle = await _attendre_jeudi(jm)
    await jm.async_supprimer_recurrence(regle.id)
    freezer.move_to(MINUIT_JEUDI)
    assert await jm.async_faire_naitre_cartes(differer_annonce=True) == []
    assert jm.recurrences() == []


# ---------------------------------------------------------------------------
# CA12 : retour de Fait (Q3 de P3-a)
# ---------------------------------------------------------------------------


async def test_fait_en_cours_fait(
    jm: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA12 : remise en cours puis refaite : la date reste, rien n'est créé."""
    regle = await _attendre_jeudi(jm)
    version = jm.recurrence(regle.id).version
    (carte,) = cartes(jm, regle.id)
    await jm.async_modifier_ticket(carte.id, statut="en_cours")
    assert jm.recurrence(regle.id).attendue_le == JEUDI
    await _faire(jm, carte.id)
    assert (jm.recurrence(regle.id).attendue_le, jm.recurrence(regle.id).version) == (
        JEUDI,
        version,
    )
    assert len(cartes(jm, regle.id)) == 1
    freezer.move_to(MINUIT_JEUDI)
    (carte_2,) = await jm.async_faire_naitre_cartes(differer_annonce=True)
    assert carte_2.occurrence == 2


async def test_supprimer_la_carte_faite_pendant_l_attente(jm: KanbanManager) -> None:
    """CA12 : supprimer l'ancienne carte (remise en cours) ne saute rien."""
    regle = await _attendre_jeudi(jm)
    (carte,) = cartes(jm, regle.id)
    await jm.async_modifier_ticket(carte.id, statut="en_cours")
    await jm.async_supprimer_ticket(carte.id)
    apres = jm.recurrence(regle.id)
    assert (apres.attendue_le, apres.derniere_occurrence) == (JEUDI, 1)


# ---------------------------------------------------------------------------
# CA13 : saut de la carte ouverte
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("geste", ["supprimer", "archiver", "ecarter", "en_lot"])
async def test_saut_plus_tard(jm: KanbanManager, geste: str) -> None:
    """CA13 : la carte ouverte sautée lundi : la suivante est attendue jeudi."""
    regle = await _regle(jm)
    (carte,) = cartes(jm, regle.id)
    match geste:
        case "supprimer":
            await jm.async_supprimer_ticket(carte.id)
        case "archiver":
            await jm.async_archiver_ticket(carte.id)
        case "ecarter":
            await jm.async_archiver_ticket(carte.id, ecarter=True)
        case _:
            await jm.async_archiver_tickets([carte.id])
    apres = jm.recurrence(regle.id)
    assert (apres.attendue_le, apres.derniere_occurrence) == (JEUDI, 1)
    assert jm.carte_ouverte(apres) is None


async def test_saut_aujourd_hui(
    jm: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA13 : la carte du lundi supprimée le jeudi : la suivante naît tout de suite."""
    regle = await _regle(jm)
    freezer.move_to("2026-12-03T09:00:00+01:00")
    await jm.async_supprimer_ticket(cartes(jm, regle.id)[0].id)
    (carte,) = cartes(jm, regle.id)
    assert (carte.occurrence, carte.echeance.date) == (2, JEUDI)


# ---------------------------------------------------------------------------
# CA14 : fin
# ---------------------------------------------------------------------------


async def test_fin_apres_n_fois(
    jm: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA14 : « après 2 fois » : au Fait de la carte 2, la règle est terminée."""
    regle = await _regle(jm, regle="FREQ=DAILY", fin={"type": "apres", "nombre": 2})
    await _faire(jm, cartes(jm, regle.id)[0].id)
    assert jm.recurrence(regle.id).attendue_le == date(2026, 12, 1)
    freezer.move_to("2026-11-30T23:00:00+00:00")
    (carte_2,) = await jm.async_faire_naitre_cartes(differer_annonce=True)
    await _faire(jm, carte_2.id)
    apres = jm.recurrence(regle.id)
    assert (apres.active, apres.attendue_le, apres.derniere_occurrence) == (
        False,
        None,
        2,
    )
    assert apres.terminee_le is not None


async def test_fin_le(jm: KanbanManager) -> None:
    """CA14 : « le 30/11 » : la date suivante est après la fin, règle terminée."""
    regle = await _regle(
        jm, regle="FREQ=DAILY", fin={"type": "le", "date": "2026-11-30"}
    )
    await _faire(jm, cartes(jm, regle.id)[0].id)
    apres = jm.recurrence(regle.id)
    assert (apres.active, apres.attendue_le) == (False, None)


async def test_fin_controlee_a_la_naissance(
    jm: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA14 : une règle changée entre le Fait et la naissance est contrôlée."""
    regle = await _attendre_jeudi(jm)
    actuelle = jm.recurrence(regle.id)
    jm._recurrences[regle.id] = dataclasses.replace(
        actuelle, fin=dataclasses.replace(actuelle.fin, type=TypeFin.APRES, nombre=1)
    )
    freezer.move_to(MINUIT_JEUDI)
    assert await jm.async_faire_naitre_cartes(differer_annonce=True) == []
    apres = jm.recurrence(regle.id)
    assert (apres.active, apres.attendue_le) == (False, None)
    assert apres.terminee_le is not None


# ---------------------------------------------------------------------------
# CA15 : réparation ; génération impossible
# ---------------------------------------------------------------------------


async def test_reparation(jm: KanbanManager, caplog: pytest.LogCaptureFixture) -> None:
    """CA15 : règle sans carte ouverte ni date attendue : date recalculée, une fois."""
    regle = await _attendre_jeudi(jm)
    # Retour en 1.0.0 puis en 1.1.0 : la date attendue est perdue.
    jm._recurrences[regle.id] = dataclasses.replace(
        jm.recurrence(regle.id), attendue_le=None
    )
    recues = _publications(jm)
    with caplog.at_level(logging.INFO):
        assert await jm.async_faire_naitre_cartes(differer_annonce=True) == []
    assert jm.recurrence(regle.id).attendue_le == JEUDI
    assert "sans carte ni date attendue" in caplog.text
    assert await jm.async_faire_naitre_cartes(differer_annonce=True) == []
    assert len(recues) == 1


async def test_reparation_d_une_regle_jamais_generee(jm: KanbanManager) -> None:
    """CA15 : règle active sans aucune carte (date perdue) : la carte n° 1 naît."""
    regle = await _regle(jm, regle="FREQ=WEEKLY;BYDAY=MO")
    jm._recurrences[regle.id] = dataclasses.replace(
        jm.recurrence(regle.id), derniere_occurrence=0, attendue_le=None
    )
    for carte in cartes(jm, regle.id):
        del jm._tickets[carte.id]
    (carte,) = await jm.async_faire_naitre_cartes(differer_annonce=False)
    assert (carte.occurrence, carte.echeance.date) == (1, date(2026, 11, 30))


async def test_reparation_regle_invalide(
    jm: KanbanManager, caplog: pytest.LogCaptureFixture
) -> None:
    """Règle invalide (fichier modifié à la main) : arrêtée, un avertissement.

    Relecture P3-d (constat 4) : laissée telle quelle, elle avertissait à
    chaque passage (minuit, 8 h, démarrage) ; elle est arrêtée comme une
    génération impossible (3.6.4).
    """
    regle = await _attendre_jeudi(jm)
    invalide = dataclasses.replace(
        jm.recurrence(regle.id), attendue_le=None, regle="FREQ=YEARLY"
    )
    jm._recurrences[regle.id] = invalide
    recues = _publications(jm)
    assert await jm.async_faire_naitre_cartes(differer_annonce=True) == []
    apres = jm.recurrence(regle.id)
    assert (apres.active, apres.attendue_le, apres.terminee_le, apres.version) == (
        False,
        None,
        None,
        invalide.version + 1,
    )
    assert caplog.text.count("arrêtée") == 1
    (publication,) = recues
    assert _resume(publication) == [(Collection.RECURRENCE, Action.MODIFIE)]
    # Le passage suivant ne la voit plus : ni écriture ni avertissement.
    caplog.clear()
    assert await jm.async_faire_naitre_cartes(differer_annonce=True) == []
    assert len(recues) == 1
    assert "arrêtée" not in caplog.text


async def test_naissance_impossible_arrete_la_regle(
    jm: KanbanManager, freezer: FrozenDateTimeFactory, caplog: pytest.LogCaptureFixture
) -> None:
    """CL4 (filet) : projet archivé entre-temps : règle arrêtée, avertissement."""
    regle = await _attendre_jeudi(jm)
    projet = jm._projets["quotidien"]
    jm._projets["quotidien"] = dataclasses.replace(projet, archive=True)
    freezer.move_to(MINUIT_JEUDI)
    assert await jm.async_faire_naitre_cartes(differer_annonce=True) == []
    apres = jm.recurrence(regle.id)
    assert (apres.active, apres.attendue_le, apres.terminee_le) == (False, None, None)
    assert "arrêtée" in caplog.text


# ---------------------------------------------------------------------------
# Aperçu (CA18, côté gestionnaire)
# ---------------------------------------------------------------------------


async def test_apercu_d_une_regle_qui_attend(jm: KanbanManager) -> None:
    """La carte attendue est la première de l'aperçu, avec son membre estimé."""
    regle = await _attendre_jeudi(jm)
    apercu = jm.apercu_recurrence(recurrence_id=regle.id, nombre=2)
    assert apercu["carte_ouverte"] is None
    assert apercu["prochaines"] == [
        {
            "occurrence": 2,
            "date": "2026-12-03",
            "heure": "20:00",
            "assignes": ["enfant_2"],
            "groupe": None,
            "estimee": False,
            "attendue": True,
        },
        {
            "occurrence": 3,
            "date": "2026-12-07",
            "heure": "20:00",
            "assignes": ["enfant_1"],
            "groupe": None,
            "estimee": False,
            "attendue": False,
        },
    ]
    # Brouillon d'édition qui change le rythme (CL12) : la date attendue reste.
    brouillon = jm.apercu_recurrence(
        recurrence_id=regle.id,
        brouillon={
            "regle": "FREQ=WEEKLY;BYDAY=WE",
            "base": "dates_fixes",
            "qui": JOUR_MEME["qui"],
            "heure": "20:00",
        },
        nombre=2,
    )
    assert [o["date"] for o in brouillon["prochaines"]] == ["2026-12-03", "2026-12-09"]


async def test_apercu_carte_n1_attendue(jm: KanbanManager) -> None:
    """Règle créée sans carte : la carte n° 1 attendue, puis les suivantes."""
    regle = await _regle(jm, regle="FREQ=WEEKLY;BYDAY=TH")
    apercu = jm.apercu_recurrence(recurrence_id=regle.id, nombre=2)
    assert [
        (o["occurrence"], o["date"], o["attendue"]) for o in apercu["prochaines"]
    ] == [
        (1, "2026-12-03", True),
        (2, "2026-12-10", False),
    ]


# ---------------------------------------------------------------------------
# Après relecture (constats 1, 2, 3 et 5)
# ---------------------------------------------------------------------------


async def test_recalcul_apres_retour_de_fait(
    jm: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """Constat 1 : carte remise de Fait à En cours, puis « Recalculer ».

    La règle attend sa carte n° 2 (jeudi) : c'est elle, la prochaine. La
    date attendue suit le nouveau rythme (mardi) ; l'ancienne carte rouverte
    ne bouge pas.
    """
    regle = await _attendre_jeudi(jm)
    (carte,) = cartes(jm, regle.id)
    await jm.async_modifier_ticket(carte.id, statut="en_cours")
    rouverte = jm.ticket(carte.id)
    recues = _publications(jm)
    apres = await jm.async_modifier_recurrence(
        regle.id, regle="FREQ=WEEKLY;BYDAY=TU,FR", recalculer_carte_ouverte=True
    )
    (publication,) = recues
    assert _resume(publication) == [(Collection.RECURRENCE, Action.MODIFIE)]
    assert jm.ticket(carte.id) == rouverte
    assert (
        apres.attendue_le,
        apres.debut,
        apres.derniere_date,
        apres.derniere_occurrence,
    ) == (date(2026, 12, 1), date(2026, 12, 1), date(2026, 11, 30), 1)
    freezer.move_to("2026-11-30T23:00:00+00:00")  # minuit du mardi 1/12
    (carte_2,) = await jm.async_faire_naitre_cartes(differer_annonce=True)
    assert (carte_2.occurrence, carte_2.echeance.date) == (2, date(2026, 12, 1))


async def test_recalcul_apres_retour_de_fait_qui_seul(jm: KanbanManager) -> None:
    """Constat 1 : sans changement de rythme, ni la date ni l'ancienne carte."""
    regle = await _attendre_jeudi(jm)
    (carte,) = cartes(jm, regle.id)
    await jm.async_modifier_ticket(carte.id, statut="a_faire")
    rouverte = jm.ticket(carte.id)
    apres = await jm.async_modifier_recurrence(
        regle.id,
        qui={"mode": "tour_de_role", "membres": ["enfant_2", "enfant_1"]},
        recalculer_carte_ouverte=True,
    )
    assert apres.attendue_le == JEUDI
    assert jm.ticket(carte.id) == rouverte


async def test_apercu_avec_recalcul(jm: KanbanManager) -> None:
    """Constat 2 : l'aperçu d'un brouillon suit la case « Recalculer »."""
    regle = await _attendre_jeudi(jm)
    brouillon = {
        "regle": "FREQ=WEEKLY;BYDAY=WE",
        "base": "dates_fixes",
        "qui": JOUR_MEME["qui"],
        "heure": "20:00",
    }
    apercu = jm.apercu_recurrence(
        recurrence_id=regle.id, brouillon=brouillon, nombre=2, recalculer=True
    )
    assert [(o["date"], o["attendue"]) for o in apercu["prochaines"]] == [
        ("2026-12-02", True),
        ("2026-12-09", False),
    ]
    # Même date que l'enregistrement.
    apres = await jm.async_modifier_recurrence(
        regle.id, regle="FREQ=WEEKLY;BYDAY=WE", recalculer_carte_ouverte=True
    )
    assert apres.attendue_le == date(2026, 12, 2)


async def test_apercu_avec_recalcul_rythme_inchange(jm: KanbanManager) -> None:
    """Constat 2 : rythme inchangé, la case ne change rien à l'aperçu."""
    regle = await _attendre_jeudi(jm)
    brouillon = {
        "regle": JOUR_MEME["regle"],
        "base": "dates_fixes",
        "qui": JOUR_MEME["qui"],
        "heure": "19:00",
    }
    avec = jm.apercu_recurrence(
        recurrence_id=regle.id, brouillon=brouillon, nombre=2, recalculer=True
    )
    sans = jm.apercu_recurrence(recurrence_id=regle.id, brouillon=brouillon, nombre=2)
    assert avec == sans
    assert avec["prochaines"][0]["date"] == "2026-12-03"


async def test_apercu_avec_recalcul_apres_la_fin(jm: KanbanManager) -> None:
    """Constat 2 : recalculée après la fin « le … » : erreur du champ fin."""
    regle = await _attendre_jeudi(jm)
    brouillon = {
        "regle": "FREQ=WEEKLY;BYDAY=FR",
        "base": "dates_fixes",
        "qui": JOUR_MEME["qui"],
        "fin": {"type": "le", "date": "2026-12-03"},
        "heure": "20:00",
    }
    with pytest.raises(ErreurValidation, match="prochaine carte tomberait") as err:
        jm.apercu_recurrence(
            recurrence_id=regle.id, brouillon=brouillon, recalculer=True
        )
    assert err.value.champ == "fin"


async def test_apercu_avec_recalcul_sans_attente(jm: KanbanManager) -> None:
    """Constat 2 : une règle qui n'attend pas (carte ouverte) : la case est ignorée."""
    regle = await _regle(jm)
    brouillon = {
        "regle": "FREQ=WEEKLY;BYDAY=WE",
        "base": "dates_fixes",
        "qui": JOUR_MEME["qui"],
        "heure": "20:00",
    }
    avec = jm.apercu_recurrence(
        recurrence_id=regle.id, brouillon=brouillon, nombre=2, recalculer=True
    )
    sans = jm.apercu_recurrence(recurrence_id=regle.id, brouillon=brouillon, nombre=2)
    assert avec == sans


@pytest.mark.parametrize(
    ("debut", "attendue"),
    [(None, date(2026, 12, 6)), ("2026-12-08", date(2026, 12, 8))],
)
async def test_recalcul_apres_fin_part_du_fait(
    jm: KanbanManager,
    freezer: FrozenDateTimeFactory,
    debut: str | None,
    attendue: date,
) -> None:
    """Constat 3 : « après avoir été finie », la date part du passage en Fait.

    Carte n° 1 prévue lundi 30/11, faite jeudi 3/12 : attendue le 10/12.
    Passage à « tous les 3 jours » avec la case : le 6/12 (3/12 + 3 jours),
    pas aujourd'hui ; un début saisi plus tard l'emporte.
    """
    regle = await _regle(jm, regle="FREQ=WEEKLY", base="apres_fin")
    freezer.move_to("2026-12-03T10:00:00+01:00")
    await _faire(jm, cartes(jm, regle.id)[0].id)
    assert jm.recurrence(regle.id).attendue_le == date(2026, 12, 10)
    freezer.move_to("2026-12-04T10:00:00+01:00")
    changements: dict[str, Any] = {"regle": "FREQ=DAILY;INTERVAL=3"}
    if debut is not None:
        changements["debut"] = debut
    apres = await jm.async_modifier_recurrence(
        regle.id, recalculer_carte_ouverte=True, **changements
    )
    assert (apres.attendue_le, apres.derniere_occurrence) == (attendue, 1)
    assert apres.debut == (attendue if debut is None else date(2026, 12, 8))
    assert len(cartes(jm, regle.id)) == 1


async def test_recalcul_apres_fin_jamais_dans_le_passe(
    jm: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """Constat 3 : faite il y a longtemps, la date ne descend pas sous aujourd'hui."""
    regle = await _regle(jm, regle="FREQ=MONTHLY", base="apres_fin")
    await _faire(jm, cartes(jm, regle.id)[0].id)
    assert jm.recurrence(regle.id).attendue_le == date(2026, 12, 30)
    freezer.move_to("2026-12-20T10:00:00+01:00")
    apres = await jm.async_modifier_recurrence(
        regle.id, regle="FREQ=WEEKLY", recalculer_carte_ouverte=True
    )
    # 30/11 + 7 jours est passé : la période s'ajoute jusqu'au 21/12.
    assert apres.attendue_le == date(2026, 12, 21)


async def test_recalcul_carte_n1_attendue(jm: KanbanManager) -> None:
    """Constat 5 : une règle qui attend sa carte n° 1 (pas de dernière date)."""
    regle = await _regle(jm, regle="FREQ=WEEKLY;BYDAY=TH")
    assert (regle.attendue_le, regle.derniere_date) == (JEUDI, None)
    apres = await jm.async_modifier_recurrence(
        regle.id, regle="FREQ=WEEKLY;BYDAY=WE", recalculer_carte_ouverte=True
    )
    assert (apres.attendue_le, apres.derniere_occurrence) == (date(2026, 12, 2), 0)
    assert cartes(jm, regle.id) == []


async def test_recalcul_sans_date_trouvee(
    jm: KanbanManager, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Constat 5 : aucune date dans l'horizon (cas théorique) : la date reste."""
    regle = await _attendre_jeudi(jm)
    monkeypatch.setattr(moteur, "premiere_date", lambda *_args, **_kw: None)
    apres = await jm.async_modifier_recurrence(
        regle.id, regle="FREQ=WEEKLY;BYDAY=WE", recalculer_carte_ouverte=True
    )
    assert apres.attendue_le == JEUDI
