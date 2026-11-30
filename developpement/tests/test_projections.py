"""Projections du tableau vers les entités (lot P2-a), sans minuterie.

CA2 et CA4 (correspondance des statuts dans les deux sens), CA11 (compteurs),
CA12 (instants de bascule), CA13 (événements du calendrier).
"""

from __future__ import annotations

from datetime import UTC, date, datetime, time, timedelta
from typing import Any
from zoneinfo import ZoneInfo

from freezegun.api import FrozenDateTimeFactory
from homeassistant.components.todo import TodoItem, TodoItemStatus
import pytest

from custom_components.kanban_familial import projections as p
from custom_components.kanban_familial.manager import KanbanManager

PARIS = ZoneInfo("Europe/Paris")
NEW_YORK = ZoneInfo("America/New_York")
# Mercredi 2 décembre 2026, 10 h à Paris.
MAINTENANT = datetime(2026, 12, 2, 10, 0, tzinfo=PARIS)


async def _famille(manager: KanbanManager) -> None:
    for prenom, role in (("Parent A", "parent"), ("Enfant 1", "enfant")):
        await manager.async_creer_membre(prenom, role, "#112233")


# ---------------------------------------------------------------------------
# Kanban vers todo
# ---------------------------------------------------------------------------


async def test_correspondance_des_statuts(manager: KanbanManager) -> None:
    """CA2 : idées et archivés absents, ouverts en needs_action, faits en completed."""
    creer = manager.async_creer_ticket
    a_faire = await creer("A", "maison", statut="a_faire")
    en_cours = await creer("B", "maison", statut="en_cours")
    attente = await creer("C", "maison", statut="en_attente", attente={"motif": "x"})
    fait = await creer("D", "maison", statut="fait")
    await creer("Idée", "maison", statut="idee")
    archive = await creer("Archivé", "maison")
    await manager.async_archiver_ticket(archive.id)
    await creer("Autre projet", "ecole")

    elements = p.elements_todo(manager, "maison", PARIS)
    assert [e.uid for e in elements] == [a_faire.id, en_cours.id, attente.id, fait.id]
    assert [e.status for e in elements] == [
        TodoItemStatus.NEEDS_ACTION,
        TodoItemStatus.NEEDS_ACTION,
        TodoItemStatus.NEEDS_ACTION,
        TodoItemStatus.COMPLETED,
    ]
    fait = manager.ticket(fait.id)
    assert elements[3].completed == fait.fait_le
    assert elements[0].completed is None


async def test_champs_de_l_element(manager: KanbanManager) -> None:
    """CA2 : summary, description (None si vide), uid et due."""
    sans = await manager.async_creer_ticket("Sans", "maison")
    jour = await manager.async_creer_ticket(
        "Jour", "maison", description="Détail", echeance={"date": "2026-12-05"}
    )
    heure = await manager.async_creer_ticket(
        "Heure", "maison", echeance={"date": "2026-12-05", "heure": "18:30"}
    )
    elements = {e.uid: e for e in p.elements_todo(manager, "maison", PARIS)}
    assert elements[sans.id] == TodoItem(
        summary="Sans",
        uid=sans.id,
        status=TodoItemStatus.NEEDS_ACTION,
        due=None,
        description=None,
        completed=None,
    )
    assert elements[jour.id].due == date(2026, 12, 5)
    assert elements[jour.id].description == "Détail"
    due = elements[heure.id].due
    assert due == datetime(2026, 12, 5, 18, 30, tzinfo=PARIS)
    assert isinstance(due, datetime)
    assert due.tzinfo is PARIS
    # Même échéance vue depuis New York : même heure locale, autre fuseau.
    ny = {e.uid: e for e in p.elements_todo(manager, "maison", NEW_YORK)}
    assert ny[heure.id].due == datetime(2026, 12, 5, 18, 30, tzinfo=NEW_YORK)


async def test_ordre_colonne_puis_ordre(manager: KanbanManager) -> None:
    """CA2 : colonne (à faire, en cours, en attente, fait), puis ordre."""
    fait = await manager.async_creer_ticket("Fait", "maison", statut="fait")
    deux = await manager.async_creer_ticket("Deux", "maison", ordre=2.0)
    un = await manager.async_creer_ticket("Un", "maison", ordre=1.0)
    cours = await manager.async_creer_ticket("Cours", "maison", statut="en_cours")
    assert [e.uid for e in p.elements_todo(manager, "maison", PARIS)] == [
        un.id,
        deux.id,
        cours.id,
        fait.id,
    ]


# ---------------------------------------------------------------------------
# todo vers Kanban
# ---------------------------------------------------------------------------


def _copie(manager: KanbanManager, ticket_id: str, **champs: Any) -> TodoItem:
    """Copie de l'élément tel qu'on l'a rendu, avec des champs changés (HA)."""
    ticket = manager.ticket(ticket_id)
    element = p.element_todo(ticket, PARIS)
    for cle, valeur in champs.items():
        setattr(element, cle, valeur)
    return element


@pytest.mark.parametrize(
    ("statut", "envoye", "attendu"),
    [
        ("a_faire", TodoItemStatus.NEEDS_ACTION, None),
        ("en_cours", TodoItemStatus.NEEDS_ACTION, None),
        ("en_attente", TodoItemStatus.NEEDS_ACTION, None),
        ("a_faire", TodoItemStatus.COMPLETED, "fait"),
        ("en_cours", TodoItemStatus.COMPLETED, "fait"),
        ("en_attente", TodoItemStatus.COMPLETED, "fait"),
        ("fait", TodoItemStatus.NEEDS_ACTION, "a_faire"),
        ("fait", TodoItemStatus.COMPLETED, None),
    ],
)
async def test_statut_depuis_todo(
    manager: KanbanManager, statut: str, envoye: TodoItemStatus, attendu: str | None
) -> None:
    """CA4 : table 3.1 entière ; needs_action ne change pas une colonne ouverte."""
    attente = {"motif": "x"} if statut == "en_attente" else None
    ticket = await manager.async_creer_ticket(
        "T", "maison", statut=statut, attente=attente
    )
    changements = p.changements_depuis_todo(
        manager.ticket(ticket.id), _copie(manager, ticket.id, status=envoye), PARIS
    )
    assert changements == ({} if attendu is None else {"statut": attendu})


async def test_champs_depuis_todo(manager: KanbanManager) -> None:
    """CA5 : renommer, description, échéance (date, date-heure, effacement)."""
    ticket = await manager.async_creer_ticket(
        "T", "maison", description="D", echeance={"date": "2026-12-05"}
    )
    t = manager.ticket(ticket.id)
    assert p.changements_depuis_todo(t, _copie(manager, t.id), PARIS) == {}
    assert p.changements_depuis_todo(
        t, _copie(manager, t.id, summary="Nouveau"), PARIS
    ) == {"titre": "Nouveau"}
    assert p.changements_depuis_todo(
        t, _copie(manager, t.id, description=None), PARIS
    ) == {"description": ""}
    assert p.changements_depuis_todo(t, _copie(manager, t.id, due=None), PARIS) == {
        "echeance": None
    }
    assert p.changements_depuis_todo(
        t, _copie(manager, t.id, due=date(2026, 12, 6)), PARIS
    ) == {"echeance": {"date": "2026-12-06", "heure": None}}
    # Un instant en UTC est ramené à l'heure locale de HA, secondes tronquées.
    instant = datetime(2026, 12, 5, 17, 45, 59, tzinfo=UTC)
    assert p.changements_depuis_todo(t, _copie(manager, t.id, due=instant), PARIS) == {
        "echeance": {"date": "2026-12-05", "heure": "18:45"}
    }
    assert p.changements_depuis_todo(
        t, _copie(manager, t.id, due=instant), NEW_YORK
    ) == {"echeance": {"date": "2026-12-05", "heure": "12:45"}}


async def test_meme_echeance_avec_secondes_sans_changement(
    manager: KanbanManager,
) -> None:
    """CL8 : une date-heure qui tronquée à la minute est la même ne change rien."""
    ticket = await manager.async_creer_ticket(
        "T", "maison", echeance={"date": "2026-12-05", "heure": "18:30"}
    )
    element = _copie(
        manager, ticket.id, due=datetime(2026, 12, 5, 18, 30, 42, tzinfo=PARIS)
    )
    assert p.changements_depuis_todo(manager.ticket(ticket.id), element, PARIS) == {}


def test_echeance_depuis_todo() -> None:
    """CA5 : formes du modèle à partir de due."""
    assert p.echeance_depuis_todo(None, PARIS) is None
    assert p.echeance_depuis_todo(date(2026, 3, 1), PARIS) == {
        "date": "2026-03-01",
        "heure": None,
    }
    assert p.echeance_depuis_todo(datetime(2026, 3, 1, 23, 30, tzinfo=UTC), PARIS) == {
        "date": "2026-03-02",
        "heure": "00:30",
    }


# ---------------------------------------------------------------------------
# Retard, semaine, horloge
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("echeance", "instant", "attendu"),
    [
        # Sans heure : en retard à partir du lendemain, 0 h.
        ({"date": "2026-12-02"}, datetime(2026, 12, 1, 23, 59), False),
        ({"date": "2026-12-02"}, datetime(2026, 12, 2, 23, 59), False),
        ({"date": "2026-12-02"}, datetime(2026, 12, 3, 0, 0), True),
        # Avec une heure : dès la minute qui suit.
        ({"date": "2026-12-02", "heure": "18:00"}, datetime(2026, 12, 2, 18, 0), False),
        (
            {"date": "2026-12-02", "heure": "18:00"},
            datetime(2026, 12, 2, 18, 0, 59),
            False,
        ),
        ({"date": "2026-12-02", "heure": "18:00"}, datetime(2026, 12, 2, 18, 1), True),
    ],
)
async def test_en_retard_aux_bornes(
    manager: KanbanManager, echeance: dict[str, Any], instant: datetime, attendu: bool
) -> None:
    """CA11 : règle du panneau (estEnRetard), à l'heure locale de HA."""
    ticket = await manager.async_creer_ticket("T", "maison", echeance=echeance)
    assert p.en_retard(manager.ticket(ticket.id), instant.replace(tzinfo=PARIS)) is (
        attendu
    )


async def test_en_retard_ignore_faits_et_idees(manager: KanbanManager) -> None:
    """CA11 : seul un ticket ouvert est en retard."""
    echeance = {"date": "2026-11-01"}
    fait = await manager.async_creer_ticket(
        "F", "maison", statut="fait", echeance=echeance
    )
    idee = await manager.async_creer_ticket(
        "I", "maison", statut="idee", echeance=echeance
    )
    assert not p.en_retard(manager.ticket(fait.id), MAINTENANT)
    assert not p.en_retard(manager.ticket(idee.id), MAINTENANT)


@pytest.mark.parametrize(
    ("instant", "lundi"),
    [
        (datetime(2026, 12, 6, 23, 59), date(2026, 11, 30)),  # dimanche 23:59
        (datetime(2026, 12, 7, 0, 0), date(2026, 12, 7)),  # lundi 0:00
        (datetime(2026, 12, 2, 10, 0), date(2026, 11, 30)),
    ],
)
def test_debut_semaine(instant: datetime, lundi: date) -> None:
    """CA11 : semaine ISO, du lundi 0 h au dimanche."""
    assert p.debut_semaine(instant.replace(tzinfo=PARIS)) == datetime.combine(
        lundi, time(0), tzinfo=PARIS
    )


async def test_prochain_instant(manager: KanbanManager) -> None:
    """CA12 : bascule la plus proche d'un membre actif, sinon lundi suivant."""
    await _famille(manager)
    lundi = datetime(2026, 12, 7, 0, 0, tzinfo=PARIS)
    assert p.prochain_instant(manager, MAINTENANT) == lundi
    # Ticket sans assigné : aucune bascule de capteur.
    await manager.async_creer_ticket(
        "Libre", "maison", echeance={"date": "2026-12-02", "heure": "12:00"}
    )
    assert p.prochain_instant(manager, MAINTENANT) == lundi
    await manager.async_creer_ticket(
        "Jour",
        "maison",
        assignes=["enfant_1"],
        echeance={"date": "2026-12-03"},
    )
    assert p.prochain_instant(manager, MAINTENANT) == datetime(
        2026, 12, 4, 0, 0, tzinfo=PARIS
    )
    await manager.async_creer_ticket(
        "Heure",
        "maison",
        assignes=["parent_a"],
        echeance={"date": "2026-12-02", "heure": "15:00"},
    )
    assert p.prochain_instant(manager, MAINTENANT) == datetime(
        2026, 12, 2, 15, 1, tzinfo=PARIS
    )


# ---------------------------------------------------------------------------
# Compteurs
# ---------------------------------------------------------------------------


async def test_compteurs(
    manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA11 : assigné, pris au groupe, groupe non pris, archivé, retard, semaine."""
    freezer.move_to(datetime(2026, 11, 29, 12, 0, tzinfo=UTC))  # dimanche dernier
    await _famille(manager)
    creer = manager.async_creer_ticket
    ancien = await creer("Ancien", "maison", assignes=["enfant_1"], statut="fait")
    freezer.move_to(datetime(2026, 12, 1, 9, 0, tzinfo=UTC))  # mardi
    a1 = await creer("Ranger", "maison", assignes=["enfant_1"], ordre=2.0)
    a2 = await creer(
        "Devoirs",
        "ecole",
        assignes=["enfant_1", "parent_a"],
        ordre=1.0,
        echeance={"date": "2026-12-01"},
    )
    pris = await creer("Vaisselle", "maison", groupe="enfants")
    await manager.async_prendre_ticket(pris.id, "enfant_1")
    await creer("Linge", "maison", groupe="enfants")  # à prendre
    await creer("Courses", "maison", groupe="parents")  # pas son groupe
    await creer("Lire", "maison", assignes=["enfant_1"], statut="en_cours")
    archive = await creer("Vieux", "maison", assignes=["enfant_1"])
    await manager.async_archiver_ticket(archive.id)
    fait = await creer("Arroser", "maison", assignes=["enfant_1"], statut="fait")
    freezer.tick(60)
    fait_archive = await creer("Trier", "maison", assignes=["enfant_1"], statut="fait")
    await manager.async_archiver_ticket(fait_archive.id)
    decoche = await creer("Plier", "maison", assignes=["enfant_1"], statut="fait")
    await manager.async_modifier_ticket(decoche.id, statut="a_faire")

    compteurs = p.compteurs_membre(manager, "enfant_1", MAINTENANT)
    assert compteurs["a_faire"].valeur == 4
    assert compteurs["a_faire"].attributs == {
        "titres": ["Devoirs", "Ranger", "Vaisselle", "Plier"],
        "a_prendre": 1,
        "membre_id": "enfant_1",
    }
    assert compteurs["en_cours"].valeur == 1
    assert compteurs["en_cours"].attributs == {
        "titres": ["Lire"],
        "limite": 3,
        "membre_id": "enfant_1",
    }
    assert compteurs["en_retard"].valeur == 1
    assert compteurs["en_retard"].attributs["titres"] == ["Devoirs"]
    # Archivés compris, décoché et semaine précédente exclus.
    assert compteurs["fait_semaine"].valeur == 2
    assert compteurs["fait_semaine"].attributs["titres"] == ["Trier", "Arroser"]
    assert manager.ticket(ancien.id).fait_le < manager.ticket(fait.id).fait_le

    parent = p.compteurs_membre(manager, "parent_a", MAINTENANT)
    assert parent["a_faire"].valeur == 1
    assert parent["a_faire"].attributs["a_prendre"] == 1  # Courses (Parents)
    assert "limite" not in parent["en_cours"].attributs
    assert parent["a_faire"].attributs["titres"] == ["Devoirs"]
    assert {a1.id, a2.id} <= {t.id for t in manager.tickets_actifs()}


async def test_titres_limites_a_cinq(manager: KanbanManager) -> None:
    """CA11 : 5 titres au plus, dans l'ordre du tableau."""
    await _famille(manager)
    for i in range(7):
        await manager.async_creer_ticket(f"T{i}", "maison", assignes=["enfant_1"])
    compteurs = p.compteurs_membre(manager, "enfant_1", MAINTENANT)
    assert compteurs["a_faire"].valeur == 7
    assert compteurs["a_faire"].attributs["titres"] == [f"T{i}" for i in range(5)]


async def test_limite_desactivee_et_groupe_archive(manager: KanbanManager) -> None:
    """CA11 : limite absente si désactivée ; un groupe archivé n'a rien à prendre."""
    await _famille(manager)
    await manager.async_modifier_reglages(limite_en_cours_active=False)
    groupe = await manager.async_creer_groupe("Les grands", ["enfant_1"])
    ticket = await manager.async_creer_ticket("Bois", "maison", groupe=groupe.id)
    compteurs = p.compteurs_membre(manager, "enfant_1", MAINTENANT)
    assert "limite" not in compteurs["en_cours"].attributs
    assert compteurs["a_faire"].attributs["a_prendre"] == 1
    await manager.async_archiver_ticket(ticket.id)
    await manager.async_archiver_groupe(groupe.id)
    await manager.async_archiver_ticket(ticket.id, archive=False)
    compteurs = p.compteurs_membre(manager, "enfant_1", MAINTENANT)
    assert compteurs["a_faire"].attributs["a_prendre"] == 0


# ---------------------------------------------------------------------------
# Calendrier
# ---------------------------------------------------------------------------


async def test_evenements(manager: KanbanManager) -> None:
    """CA13 : journée, horaire de 30 min, filtres de statut, tri, description."""
    creer = manager.async_creer_ticket
    jour = await creer("Jour", "maison", echeance={"date": "2026-12-05"})
    heure = await creer(
        "Heure", "ecole", echeance={"date": "2026-12-04", "heure": "08:15"}
    )
    await creer("Sans", "maison")
    await creer("Idée", "maison", statut="idee", echeance={"date": "2026-12-05"})
    await creer("Fait", "maison", statut="fait", echeance={"date": "2026-12-05"})
    archive = await creer("Archivé", "maison", echeance={"date": "2026-12-05"})
    await manager.async_archiver_ticket(archive.id)
    # CL10 : un projet archivé garde ses échéances au calendrier.
    vacances = await creer("Valise", "vacances", echeance={"date": "2026-12-06"})
    await manager.async_modifier_projet("vacances", archive=True)

    evenements = p.evenements(manager, PARIS)
    assert [e.uid for e in evenements] == [heure.id, jour.id, vacances.id]
    horaire, journee, _ = evenements
    assert horaire.start == datetime(2026, 12, 4, 8, 15, tzinfo=PARIS)
    assert horaire.end == datetime(2026, 12, 4, 8, 45, tzinfo=PARIS)
    assert horaire.summary == "Heure"
    assert horaire.description == "École"
    assert not horaire.all_day
    assert journee.start == date(2026, 12, 5)
    assert journee.end == date(2026, 12, 6)
    assert journee.all_day
    assert journee.description == "Maison"


async def test_evenement_jour_du_passage_a_l_heure_d_ete(
    manager: KanbanManager,
) -> None:
    """CA13, CL9 : 02:30 n'existe pas le 29 mars 2026 à Paris (fold=0)."""
    await manager.async_creer_ticket(
        "Nuit", "maison", echeance={"date": "2026-03-29", "heure": "02:30"}
    )
    (evenement,) = p.evenements(manager, PARIS)
    assert evenement.start.tzinfo is PARIS
    assert evenement.end.tzinfo is PARIS
    # Durée réelle de 30 minutes (une soustraction au même tzinfo serait murale).
    assert evenement.end.astimezone(UTC) - evenement.start.astimezone(UTC) == timedelta(
        minutes=30
    )
    assert evenement.end > evenement.start
    # zoneinfo résout l'heure inexistante avec l'ancien décalage (+01:00).
    assert evenement.start.utcoffset() == timedelta(hours=1)


async def test_plage_et_evenement_courant(manager: KanbanManager) -> None:
    """CA14 : chevauchement à bornes exclusives ; en cours ou prochain."""
    creer = manager.async_creer_ticket
    await creer("Matin", "maison", echeance={"date": "2026-12-02", "heure": "09:50"})
    await creer("Soir", "maison", echeance={"date": "2026-12-02", "heure": "18:00"})
    await creer("Hier", "maison", echeance={"date": "2026-12-01", "heure": "08:00"})
    evenements = p.evenements(manager, PARIS)

    # Matin finit à 10:20 et Soir commence à 18:00 : bornes exclusives.
    debut = datetime(2026, 12, 2, 10, 20, tzinfo=PARIS)
    fin = datetime(2026, 12, 2, 18, 0, tzinfo=PARIS)
    assert p.evenements_plage(evenements, debut, fin, PARIS) == []
    plage = p.evenements_plage(
        evenements, debut, datetime(2026, 12, 2, 18, 1, tzinfo=PARIS), PARIS
    )
    assert [e.summary for e in plage] == ["Soir"]
    plage = p.evenements_plage(
        evenements,
        datetime(2026, 12, 2, 10, 19, tzinfo=PARIS),
        datetime(2026, 12, 2, 18, 0, tzinfo=PARIS),
        PARIS,
    )
    assert [e.summary for e in plage] == ["Matin"]

    courant = p.evenement_courant(evenements, MAINTENANT)  # 10:00 : Matin en cours
    assert courant is not None
    assert courant.summary == "Matin"
    # Le retard d'hier, passé, n'est pas « le prochain ».
    apres = datetime(2026, 12, 2, 10, 30, tzinfo=PARIS)
    courant = p.evenement_courant(evenements, apres)
    assert courant is not None
    assert courant.summary == "Soir"
    assert p.evenement_courant(evenements, apres + timedelta(days=1)) is None
