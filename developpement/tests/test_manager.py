"""Tests du gestionnaire de données (CA10 à CA17)."""

from __future__ import annotations

from datetime import UTC, date, datetime, timedelta
from typing import Any

from freezegun.api import FrozenDateTimeFactory
import pytest

from custom_components.kanban_familial.const import STORAGE_KEY, Priorite, Statut
from custom_components.kanban_familial.exceptions import (
    ConflitReference,
    ElementIntrouvable,
    ErreurValidation,
)
from custom_components.kanban_familial.manager import KanbanManager
from custom_components.kanban_familial.models import Membre

from .common import HORLOGE_FIXE

INSTANT = datetime(2026, 11, 28, 9, 0, tzinfo=UTC)


def _ids(membres: list[Membre]) -> list[str]:
    return [m.id for m in membres]


# ---------------------------------------------------------------------------
# CA10 : membres
# ---------------------------------------------------------------------------


async def test_identifiants_des_membres(manager: KanbanManager) -> None:
    """CA10 : id = slug du prénom, suffixé en cas de collision, stable au renommage."""
    premier = await manager.async_creer_membre("Enfant 1", "enfant", "#112233")
    second = await manager.async_creer_membre("Enfant 1", "enfant", "#445566")
    troisieme = await manager.async_creer_membre("Enfant 1", "enfant", "#778899")
    assert (premier.id, second.id, troisieme.id) == (
        "enfant_1",
        "enfant_1_2",
        "enfant_1_3",
    )

    renomme = await manager.async_modifier_membre(premier.id, prenom="Enfant Un")
    assert renomme.id == "enfant_1"
    assert renomme.prenom == "Enfant Un"
    assert manager.membre("enfant_1").prenom == "Enfant Un"


async def test_membre_champs(manager: KanbanManager) -> None:
    """CA10 : champs d'un membre, facultatifs à None par défaut."""
    membre = await manager.async_creer_membre("Parent B", "parent", "#abcdef")
    assert membre.as_dict() == {
        "id": "parent_b",
        "prenom": "Parent B",
        "role": "parent",
        "couleur": "#abcdef",
        "avatar": None,
        "person": None,
        "utilisateur_id": None,
        # P2-a : un membre est actif à sa création.
        "archive": False,
        # P2-b : aucune notification coupée.
        "notifications_coupees": [],
        # P3-b : pas d'avatar kawaii.
        "avatar_kawaii": None,
        # P3-g : coups de main non vérifiés.
        "coups_de_main_a_verifier": False,
        "limite_envies_jour": "famille",
    }


@pytest.mark.parametrize(
    "changement",
    [
        {"prenom": ""},
        {"role": "admin"},
        {"couleur": "rouge"},
        {"person": "sensor.x"},
        {"utilisateur_id": "utilisateur-test-1"},
    ],
)
async def test_membre_invalide_ne_change_rien(
    manager: KanbanManager,
    hass_storage: dict[str, Any],
    changement: dict[str, Any],
) -> None:
    """CA10 : chaque valeur invalide est refusée et l'état reste le même."""
    await manager.async_creer_membre(
        "Parent A", "parent", "#112233", utilisateur_id="utilisateur-test-1"
    )
    enfant = await manager.async_creer_membre("Enfant 1", "enfant", "#445566")
    avant = manager._serialiser()
    fichier_avant = hass_storage[STORAGE_KEY]["data"]

    with pytest.raises(ErreurValidation):
        await manager.async_modifier_membre(enfant.id, **changement)
    parametres = {"prenom": "Enfant 2", "role": "enfant", "couleur": "#000000"}
    with pytest.raises(ErreurValidation):
        await manager.async_creer_membre(**{**parametres, **changement})

    assert manager._serialiser() == avant
    assert hass_storage[STORAGE_KEY]["data"] == fichier_avant


async def test_membre_champs_inconnus_ou_geres(manager: KanbanManager) -> None:
    """Les champs inconnus ou gérés par l'intégration sont refusés."""
    membre = await manager.async_creer_membre("Parent A", "parent", "#112233")
    for changement in ({"id": "autre"}, {"age": 40}):
        with pytest.raises(ErreurValidation):
            await manager.async_modifier_membre(membre.id, **changement)
    with pytest.raises(ElementIntrouvable):
        await manager.async_modifier_membre("inconnu", prenom="X")


async def test_membre_par_utilisateur(manager: KanbanManager) -> None:
    """Retrouver le membre lié à un utilisateur HA (utile à d03)."""
    membre = await manager.async_creer_membre(
        "Parent A", "parent", "#112233", utilisateur_id="utilisateur-test-1"
    )
    assert manager.membre_par_utilisateur("utilisateur-test-1") == membre
    assert manager.membre_par_utilisateur("autre") is None
    # Le même utilisateur peut être gardé par le membre lui-même.
    await manager.async_modifier_membre(
        membre.id, prenom="Parent Alpha", utilisateur_id="utilisateur-test-1"
    )


# ---------------------------------------------------------------------------
# CA11 : groupes
# ---------------------------------------------------------------------------


async def test_groupes_calcules(
    manager: KanbanManager, hass_storage: dict[str, Any]
) -> None:
    """CA11 : membres des groupes par défaut calculés à partir du rôle."""
    parent = await manager.async_creer_membre("Parent A", "parent", "#112233")
    enfant1 = await manager.async_creer_membre("Enfant 1", "enfant", "#445566")
    enfant2 = await manager.async_creer_membre("Enfant 2", "enfant", "#778899")

    assert _ids(manager.membres_du_groupe("parents")) == [parent.id]
    assert _ids(manager.membres_du_groupe("enfants")) == [enfant1.id, enfant2.id]
    assert _ids(manager.membres_du_groupe("tout_le_monde")) == [
        parent.id,
        enfant1.id,
        enfant2.id,
    ]

    await manager.async_modifier_membre(enfant2.id, role="parent")
    assert _ids(manager.membres_du_groupe("parents")) == [parent.id, enfant2.id]
    assert _ids(manager.membres_du_groupe("enfants")) == [enfant1.id]

    groupes = hass_storage[STORAGE_KEY]["data"]["groupes"]
    for ident in ("parents", "enfants", "tout_le_monde"):
        assert "membres" not in groupes[ident]


async def test_groupes_par_defaut_proteges(manager: KanbanManager) -> None:
    """CA11 : ni suppression ni changement de règle ou de membres ; renommage permis."""
    enfant = await manager.async_creer_membre("Enfant 1", "enfant", "#445566")
    avant = manager._serialiser()
    with pytest.raises(ConflitReference):
        await manager.async_supprimer_groupe("enfants")
    with pytest.raises(ConflitReference):
        await manager.async_modifier_groupe("enfants", membres=[enfant.id])
    with pytest.raises(ConflitReference):
        await manager.async_modifier_groupe("enfants", regle_auto="tous")
    assert manager._serialiser() == avant

    renomme = await manager.async_modifier_groupe("enfants", nom="Les petits")
    assert renomme.nom == "Les petits"
    assert renomme.regle_auto == "enfant"
    assert _ids(manager.membres_du_groupe("enfants")) == [enfant.id]


async def test_groupe_libre(manager: KanbanManager) -> None:
    """CA11 : liste explicite de membres existants, sans doublon."""
    parent = await manager.async_creer_membre("Parent A", "parent", "#112233")
    enfant = await manager.async_creer_membre("Enfant 1", "enfant", "#445566")

    with pytest.raises(ErreurValidation):
        await manager.async_creer_groupe("Courses", [parent.id, "inconnu"])
    groupe = await manager.async_creer_groupe(
        "Courses", [enfant.id, parent.id, enfant.id]
    )
    assert groupe.id == "courses"
    assert groupe.regle_auto is None
    assert groupe.membres == (enfant.id, parent.id)
    assert _ids(manager.membres_du_groupe(groupe.id)) == [enfant.id, parent.id]

    groupe = await manager.async_modifier_groupe(groupe.id, membres=[parent.id])
    assert groupe.membres == (parent.id,)
    with pytest.raises(ErreurValidation):
        await manager.async_modifier_groupe(groupe.id, membres=["inconnu"])
    with pytest.raises(ErreurValidation):
        await manager.async_modifier_groupe(groupe.id, regle_auto="tous")

    # Un groupe libre nommé comme un groupe par défaut reçoit un suffixe.
    homonyme = await manager.async_creer_groupe("Parents")
    assert homonyme.id == "parents_2"


# ---------------------------------------------------------------------------
# CA12 : projets
# ---------------------------------------------------------------------------


async def test_projets(manager: KanbanManager) -> None:
    """CA12 : identifiants, icône, archivage et suppression protégée."""
    assert manager.projet("ecole").nom == "École"
    with pytest.raises(ErreurValidation):
        await manager.async_creer_projet("Plage", "beach", "#0891b2")

    doublon = await manager.async_creer_projet("Maison", "mdi:home", "#000000")
    assert doublon.id == "maison_2"

    await manager.async_creer_ticket("Changer une ampoule", "maison")
    with pytest.raises(ConflitReference):
        await manager.async_supprimer_projet("maison")
    assert manager.projet("maison")

    archive = await manager.async_modifier_projet("maison", archive=True)
    assert archive.archive is True
    renomme = await manager.async_modifier_projet("maison", nom="La maison")
    assert renomme.id == "maison"

    await manager.async_supprimer_projet("vacances")
    with pytest.raises(ElementIntrouvable):
        manager.projet("vacances")


@HORLOGE_FIXE
async def test_projet_reference_par_une_regle(manager: KanbanManager) -> None:
    """CA12 : un projet utilisé par une règle ne peut pas être supprimé."""
    await manager.async_creer_recurrence(
        "FREQ=DAILY",
        "2026-12-01",
        {"mode": "premier"},
        {"titre": "Faire son lit", "projet": "vacances", "groupe": "enfants"},
    )
    with pytest.raises(ConflitReference):
        await manager.async_supprimer_projet("vacances")


# ---------------------------------------------------------------------------
# CA13 : tickets, valeurs par défaut
# ---------------------------------------------------------------------------


async def test_ticket_valeurs_par_defaut(
    manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA13 : un ticket créé avec titre et projet reçoit les valeurs par défaut."""
    freezer.move_to(INSTANT)
    ticket = await manager.async_creer_ticket("Mettre la table", "quotidien")

    assert len(ticket.id) == 32
    int(ticket.id, 16)
    assert ticket.titre == "Mettre la table"
    assert ticket.projet == "quotidien"
    assert ticket.description == ""
    assert ticket.statut is Statut.A_FAIRE
    assert ticket.assignes == ()
    assert ticket.groupe is None
    assert ticket.priorite is Priorite.NORMALE
    assert ticket.echeance is None
    assert ticket.etiquettes == ()
    assert ticket.attente is None
    assert ticket.ordre == 1.0
    assert ticket.recurrence_id is None
    assert ticket.occurrence is None
    assert ticket.cree_par is None
    assert ticket.cree_le == ticket.maj_le == INSTANT
    assert ticket.fait_le is None

    second = await manager.async_creer_ticket("Débarrasser", "quotidien")
    assert second.ordre == 2.0
    assert second.id != ticket.id
    idee = await manager.async_creer_ticket("Une cabane", "maison", statut="idee")
    assert idee.ordre == 1.0


async def test_ticket_cree_par(manager: KanbanManager, famille: dict[str, Any]) -> None:
    """CA13 : cree_par vaut None ou un membre existant."""
    parent = famille["Parent A"]
    ticket = await manager.async_creer_ticket("Lire", "ecole", cree_par=parent.id)
    assert ticket.cree_par == parent.id
    with pytest.raises(ErreurValidation):
        await manager.async_creer_ticket("Lire", "ecole", cree_par="inconnu")
    with pytest.raises(ErreurValidation):
        await manager.async_modifier_ticket(ticket.id, cree_par="parent_b")


# ---------------------------------------------------------------------------
# CA14 : tickets, validations et invariants
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    "champs",
    [
        {"titre": ""},
        {"titre": None},
        {"projet": "inconnu"},
        {"statut": "termine"},
        {"priorite": "urgente"},
        {"assignes": ["inconnu"]},
        {"assignes": ["parent_a", "parent_a"]},
        {"groupe": "inconnu"},
        {"echeance": {"date": "2026-13-01"}},
        {"echeance": {"date": "2026-12-01", "heure": "7h30"}},
        {"echeance": {"heure": "07:30"}},
        {"etiquettes": ["  "]},
        {"statut": "en_attente"},
        {"recurrence_id": "inconnue", "occurrence": 1},
        {"champ_inconnu": 1},
    ],
)
async def test_ticket_invalide_ne_change_rien(
    manager: KanbanManager,
    hass_storage: dict[str, Any],
    famille: dict[str, Any],
    champs: dict[str, Any],
) -> None:
    """CA14 : chaque valeur invalide est refusée, à la création comme à la modification."""
    ticket = await manager.async_creer_ticket("Ranger", "maison")
    avant = manager._serialiser()
    fichier_avant = hass_storage[STORAGE_KEY]["data"]

    with pytest.raises(ErreurValidation):
        await manager.async_creer_ticket(
            **{"titre": "Nouveau", "projet": "maison", **champs}
        )
    with pytest.raises(ErreurValidation):
        await manager.async_modifier_ticket(ticket.id, **champs)

    assert manager._serialiser() == avant
    assert hass_storage[STORAGE_KEY]["data"] == fichier_avant


async def test_ticket_champs_geres_non_modifiables(manager: KanbanManager) -> None:
    """Les champs gérés par l'intégration ne se modifient pas de l'extérieur."""
    ticket = await manager.async_creer_ticket("Ranger", "maison")
    for champ in ("id", "cree_le", "maj_le", "fait_le", "cree_par"):
        with pytest.raises(ErreurValidation):
            await manager.async_modifier_ticket(ticket.id, **{champ: None})
    with pytest.raises(ElementIntrouvable):
        await manager.async_modifier_ticket("inconnu", titre="X")


async def test_etiquettes_nettoyees(manager: KanbanManager) -> None:
    """CA14 : étiquettes sans espaces autour et sans doublon, dans l'ordre."""
    ticket = await manager.async_creer_ticket(
        "Courses", "quotidien", etiquettes=[" lait ", "pain", "lait"]
    )
    assert ticket.etiquettes == ("lait", "pain")
    ticket = await manager.async_modifier_ticket(
        ticket.id, etiquettes=["pain ", " œufs", "pain"]
    )
    assert ticket.etiquettes == ("pain", "œufs")


async def test_maj_le_avance(
    manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA14 : toute modification met à jour maj_le, pas cree_le."""
    freezer.move_to(INSTANT)
    ticket = await manager.async_creer_ticket("Ranger", "maison")
    freezer.tick(timedelta(minutes=5))
    modifie = await manager.async_modifier_ticket(ticket.id, titre="Ranger le salon")
    assert modifie.cree_le == INSTANT
    assert modifie.maj_le == INSTANT + timedelta(minutes=5)


async def test_fait_le(manager: KanbanManager, freezer: FrozenDateTimeFactory) -> None:
    """CA14 : passer en fait remplit fait_le, en sortir le vide."""
    freezer.move_to(INSTANT)
    ticket = await manager.async_creer_ticket("Ranger", "maison")
    freezer.tick(timedelta(hours=1))
    fait = await manager.async_modifier_ticket(ticket.id, statut="fait")
    assert fait.fait_le == INSTANT + timedelta(hours=1)

    freezer.tick(timedelta(hours=1))
    encore = await manager.async_modifier_ticket(fait.id, titre="Ranger (bis)")
    assert encore.fait_le == INSTANT + timedelta(hours=1)

    repris = await manager.async_modifier_ticket(fait.id, statut="en_cours")
    assert repris.fait_le is None

    direct = await manager.async_creer_ticket("Déjà fait", "maison", statut="fait")
    assert direct.fait_le == INSTANT + timedelta(hours=2)


async def test_attente(manager: KanbanManager) -> None:
    """CA14 : motif obligatoire en attente, vidé à la sortie."""
    ticket = await manager.async_creer_ticket("Réparer le vélo", "maison")
    with pytest.raises(ErreurValidation):
        await manager.async_modifier_ticket(ticket.id, statut="en_attente")
    with pytest.raises(ErreurValidation):
        await manager.async_modifier_ticket(
            ticket.id, statut="en_attente", attente={"motif": "  "}
        )

    en_attente = await manager.async_modifier_ticket(
        ticket.id,
        statut="en_attente",
        attente={"motif": "Pièce commandée", "relance_le": "2026-12-05"},
    )
    assert en_attente.attente is not None
    assert en_attente.attente.motif == "Pièce commandée"
    assert en_attente.attente.relance_le == date(2026, 12, 5)

    # Une modification qui garde le statut garde l'attente.
    renomme = await manager.async_modifier_ticket(
        ticket.id, titre="Réparer le vélo rouge"
    )
    assert renomme.attente == en_attente.attente

    repris = await manager.async_modifier_ticket(ticket.id, statut="a_faire")
    assert repris.attente is None


async def test_changement_de_colonne_met_en_fin(manager: KanbanManager) -> None:
    """CA14 : un changement de statut sans ordre place le ticket en fin de colonne."""
    a = await manager.async_creer_ticket("A", "maison", statut="en_cours")
    b = await manager.async_creer_ticket("B", "maison", statut="en_cours")
    c = await manager.async_creer_ticket("C", "maison")
    assert (a.ordre, b.ordre, c.ordre) == (1.0, 2.0, 1.0)

    deplace = await manager.async_modifier_ticket(c.id, statut="en_cours")
    assert deplace.ordre == 3.0

    # Avec un ordre fourni, il est respecté (insertion entre deux tickets).
    insere = await manager.async_modifier_ticket(deplace.id, statut="fait", ordre=1.5)
    assert insere.ordre == 1.5
    entre = await manager.async_modifier_ticket(a.id, ordre=2.5)
    assert entre.ordre == 2.5

    # Une modification sans changement de statut ne touche pas l'ordre.
    assert (await manager.async_modifier_ticket(b.id, titre="B2")).ordre == 2.0


async def test_ticket_assignes_et_groupe(
    manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """H4 : assignés et groupe peuvent coexister."""
    ticket = await manager.async_creer_ticket(
        "Vider le lave-vaisselle",
        "quotidien",
        assignes=["enfant_1"],
        groupe="enfants",
        echeance={"date": "2026-12-01"},
    )
    assert ticket.assignes == ("enfant_1",)
    assert ticket.groupe == "enfants"
    assert ticket.echeance is not None and ticket.echeance.heure is None


async def test_supprimer_ticket(manager: KanbanManager) -> None:
    """Supprimer un ticket le retire ; un id inconnu lève ElementIntrouvable."""
    ticket = await manager.async_creer_ticket("Ranger", "maison")
    await manager.async_supprimer_ticket(ticket.id)
    assert manager.tickets() == []
    with pytest.raises(ElementIntrouvable):
        await manager.async_supprimer_ticket(ticket.id)


# ---------------------------------------------------------------------------
# CA15 : règles de récurrence
# ---------------------------------------------------------------------------


async def test_creer_regle_genere_la_premiere_carte(
    manager: KanbanManager, famille: dict[str, Any], freezer: FrozenDateTimeFactory
) -> None:
    """CA15, complété en P3-a : la règle est créée avec sa carte n° 1."""
    freezer.move_to(INSTANT)
    regle = await manager.async_creer_recurrence(
        "FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,TH",
        date(2026, 12, 1),
        {"mode": "tour_de_role", "membres": ["enfant_2", "enfant_1"]},
        {"titre": "Sortir le chien", "projet": "quotidien", "heure": "07:30"},
        fin={"type": "le", "date": "2027-06-30"},
        cree_par="parent_a",
        # P3-d : la carte n° 1 (jeudi) est créée tout de suite dans ce mode.
        apparition="des_que_faite",
    )
    assert len(regle.id) == 32
    assert regle.qui.membres == ("enfant_2", "enfant_1")
    assert regle.derniere_occurrence == 1
    assert regle.active is True
    assert regle.fin.date == date(2027, 6, 30)
    (carte,) = manager.tickets()
    assert (carte.recurrence_id, carte.occurrence) == (regle.id, 1)
    assert carte.assignes == ("enfant_2",)
    # Jeudi 3 décembre 2026 : première date de la règle après le début.
    assert carte.echeance is not None
    assert carte.echeance.date == date(2026, 12, 3)

    ticket = await manager.async_creer_ticket(
        "Sortir le chien", "quotidien", recurrence_id=regle.id, occurrence=1
    )
    assert ticket.recurrence_id == regle.id
    assert ticket.occurrence == 1


@HORLOGE_FIXE
async def test_regle_stockee_sous_forme_canonique(
    manager: KanbanManager, hass_storage: dict[str, Any]
) -> None:
    """La RRULE est stockée sans espaces, à la création comme à la modification."""
    regle = await manager.async_creer_recurrence(
        "FREQ = DAILY ; INTERVAL = 2",
        "2026-12-01",
        {"mode": "premier"},
        {"titre": "Arroser", "projet": "maison", "groupe": "enfants"},
    )
    assert regle.regle == "FREQ=DAILY;INTERVAL=2"
    stockee = hass_storage[STORAGE_KEY]["data"]["recurrences"][regle.id]
    assert stockee["regle"] == "FREQ=DAILY;INTERVAL=2"

    regle = await manager.async_modifier_recurrence(
        regle.id, regle="freq=weekly;byday=th, mo"
    )
    assert regle.regle == "FREQ=WEEKLY;BYDAY=MO,TH"
    assert manager.recurrence(regle.id).regle == "FREQ=WEEKLY;BYDAY=MO,TH"
    stockee = hass_storage[STORAGE_KEY]["data"]["recurrences"][regle.id]
    assert stockee["regle"] == "FREQ=WEEKLY;BYDAY=MO,TH"


@pytest.mark.parametrize(
    ("arguments", "options"),
    [
        (
            (
                "FREQ=YEARLY",
                "2026-12-01",
                {"mode": "ensemble", "membres": ["enfant_1"]},
            ),
            {},
        ),
        (
            (
                "FREQ=WEEKLY;COUNT=3",
                "2026-12-01",
                {"mode": "ensemble", "membres": ["enfant_1"]},
            ),
            {},
        ),
        (
            (
                "FREQ=WEEKLY;BYDAY=MO",
                "2026-12-01",
                {"mode": "ensemble", "membres": ["enfant_1"]},
            ),
            {"base": "apres_fin"},
        ),
        (("FREQ=DAILY", "2026-12-01", {"mode": "tour_de_role", "membres": []}), {}),
        (
            (
                "FREQ=DAILY",
                "2026-12-01",
                {"mode": "tour_de_role", "membres": ["inconnu"]},
            ),
            {},
        ),
        (
            ("FREQ=DAILY", "2026-12-01", {"mode": "ensemble", "membres": ["enfant_1"]}),
            {"fin": {"type": "le"}},
        ),
        (
            ("FREQ=DAILY", "2026-12-01", {"mode": "ensemble", "membres": ["enfant_1"]}),
            {"fin": {"type": "apres", "nombre": 0}},
        ),
        (
            ("FREQ=DAILY", "01/12/2026", {"mode": "ensemble", "membres": ["enfant_1"]}),
            {},
        ),
        (
            ("FREQ=DAILY", "2026-12-01", {"mode": "ensemble", "membres": ["enfant_1"]}),
            {"cree_par": "inconnu"},
        ),
    ],
)
async def test_regle_invalide(
    manager: KanbanManager,
    famille: dict[str, Any],
    arguments: tuple[Any, ...],
    options: dict[str, Any],
) -> None:
    """CA15 : règles invalides refusées sans rien écrire."""
    avant = manager._serialiser()
    with pytest.raises(ErreurValidation):
        await manager.async_creer_recurrence(
            *arguments, {"titre": "Tâche", "projet": "maison"}, **options
        )
    assert manager._serialiser() == avant


@pytest.mark.parametrize(
    "modele",
    [
        {"titre": "Tâche", "projet": "inconnu", "groupe": "enfants"},
        {"titre": "Tâche", "projet": "maison", "groupe": "inconnu"},
        {"titre": "", "projet": "maison", "groupe": "enfants"},
    ],
)
async def test_regle_modele_invalide(
    manager: KanbanManager, modele: dict[str, Any]
) -> None:
    """CA15 : le modèle référence un projet et un groupe existants."""
    with pytest.raises(ErreurValidation):
        await manager.async_creer_recurrence(
            "FREQ=DAILY", "2026-12-01", {"mode": "premier"}, modele
        )


async def test_modifier_regle(
    manager: KanbanManager,
    famille: dict[str, Any],
    freezer: FrozenDateTimeFactory,
) -> None:
    """CA15 : modification validée ; champs gérés non modifiables."""
    freezer.move_to(INSTANT)
    regle = await manager.async_creer_recurrence(
        "FREQ=DAILY",
        "2026-12-01",
        {"mode": "premier"},
        {"titre": "Arroser", "projet": "maison", "groupe": "enfants"},
    )
    freezer.tick(timedelta(minutes=1))
    modifiee = await manager.async_modifier_recurrence(
        regle.id, regle="FREQ=DAILY;INTERVAL=3", base="apres_fin", active=False
    )
    assert modifiee.base == "apres_fin"
    assert modifiee.active is False
    assert modifiee.maj_le == INSTANT + timedelta(minutes=1)
    assert modifiee.cree_le == INSTANT

    with pytest.raises(ErreurValidation):
        await manager.async_modifier_recurrence(regle.id, regle="FREQ=WEEKLY;BYDAY=MO")
    for champ in ("derniere_occurrence", "cree_le", "id"):
        with pytest.raises(ErreurValidation):
            await manager.async_modifier_recurrence(regle.id, **{champ: 1})
    assert manager.recurrence(regle.id) == modifiee


@HORLOGE_FIXE
async def test_occurrence_sans_regle_refusee(manager: KanbanManager) -> None:
    """CA15 : un numéro d'occurrence demande une règle, et vaut au moins 1."""
    with pytest.raises(ErreurValidation):
        await manager.async_creer_ticket("X", "maison", occurrence=1)
    regle = await manager.async_creer_recurrence(
        "FREQ=DAILY",
        "2026-12-01",
        {"mode": "premier"},
        {"titre": "X", "projet": "maison", "groupe": "enfants"},
    )
    with pytest.raises(ErreurValidation):
        await manager.async_creer_ticket(
            "X", "maison", recurrence_id=regle.id, occurrence=0
        )


# ---------------------------------------------------------------------------
# CA16 : nettoyage des références
# ---------------------------------------------------------------------------


async def test_supprimer_membre_refuse_si_historique(
    manager: KanbanManager, hass_storage: dict[str, Any], famille: dict[str, Any]
) -> None:
    """CA11 (P1-d) : un membre qui a un historique ne se supprime pas.

    Assigné, pris_par ou cree_par d'un ticket (archivé compris), membre d'une
    rotation ou auteur d'une règle : refus, et rien ne change.
    """
    groupe = await manager.async_creer_groupe("Vaisselle", ["enfant_1", "enfant_2"])
    ticket = await manager.async_creer_ticket(
        "Vaisselle", "quotidien", assignes=["enfant_1", "parent_a"]
    )
    avant = manager._serialiser()
    with pytest.raises(ConflitReference, match="Enfant 1 : il apparaît dans 1 ticket"):
        await manager.async_supprimer_membre("enfant_1")
    assert manager._serialiser() == avant
    assert manager.ticket(ticket.id).assignes == ("enfant_1", "parent_a")
    assert manager.groupe(groupe.id).membres == ("enfant_1", "enfant_2")
    assert "enfant_1" in hass_storage[STORAGE_KEY]["data"]["membres"]


async def test_supprimer_membre_sans_historique(
    manager: KanbanManager, hass_storage: dict[str, Any], famille: dict[str, Any]
) -> None:
    """CA11 (P1-d) : sans référence, le membre est supprimé et retiré des groupes libres."""
    groupe = await manager.async_creer_groupe("Vaisselle", ["enfant_1", "enfant_2"])
    await manager.async_supprimer_membre("enfant_1")
    with pytest.raises(ElementIntrouvable):
        manager.membre("enfant_1")
    assert manager.groupe(groupe.id).membres == ("enfant_2",)
    assert "enfant_1" not in hass_storage[STORAGE_KEY]["data"]["membres"]
    assert _ids(manager.membres_du_groupe("enfants")) == ["enfant_2"]


@HORLOGE_FIXE
@pytest.mark.parametrize("auteur_de", ["ticket", "recurrence"])
async def test_id_de_membre_supprime_non_reattribue(
    manager: KanbanManager, famille: dict[str, Any], auteur_de: str
) -> None:
    """Un nouveau membre de même prénom n'hérite pas du cree_par d'un ancien."""
    if auteur_de == "ticket":
        cree = await manager.async_creer_ticket("Ranger", "maison", cree_par="enfant_1")
        auteur = lambda: manager.ticket(cree.id).cree_par  # noqa: E731
    else:
        cree = await manager.async_creer_recurrence(
            "FREQ=DAILY",
            "2026-12-01",
            {"mode": "premier"},
            {"titre": "Ranger", "projet": "maison", "groupe": "enfants"},
            cree_par="enfant_1",
        )
        auteur = lambda: manager.recurrence(cree.id).cree_par  # noqa: E731
    # Depuis P1-d, un membre avec historique ne se supprime plus : on simule
    # des données d'avant P1-d, où il l'avait été (cree_par gardé en trace).
    del manager._membres["enfant_1"]

    nouveau = await manager.async_creer_membre("Enfant 1", "enfant", "#123456")

    assert nouveau.id == "enfant_1_2"
    assert auteur() == "enfant_1"
    # Sans trace dans cree_par, l'id libéré peut resservir.
    await manager.async_supprimer_membre("enfant_2")
    assert (await manager.async_creer_membre("Enfant 2", "enfant", "#654321")).id == (
        "enfant_2"
    )


@HORLOGE_FIXE
async def test_objets_renvoyes_non_modifiables(
    manager: KanbanManager, hass_storage: dict[str, Any], famille: dict[str, Any]
) -> None:
    """Les listes des objets renvoyés ne se modifient pas en place."""
    groupe = await manager.async_creer_groupe("Vaisselle", ["enfant_1"])
    regle = await manager.async_creer_recurrence(
        "FREQ=DAILY",
        "2026-12-01",
        {"mode": "tour_de_role", "membres": ["enfant_1"]},
        {"titre": "Vaisselle", "projet": "quotidien", "etiquettes": ["cuisine"]},
    )
    ticket = await manager.async_creer_ticket(
        "Vaisselle", "quotidien", assignes=["enfant_1"], etiquettes=["cuisine"]
    )
    avant = manager._serialiser()

    for liste in (
        manager.ticket(ticket.id).assignes,
        manager.ticket(ticket.id).etiquettes,
        manager.groupe(groupe.id).membres,
        manager.recurrence(regle.id).qui.membres,
        manager.recurrence(regle.id).modele.etiquettes,
    ):
        assert isinstance(liste, tuple)
        with pytest.raises(AttributeError):
            liste.append("fantome")  # type: ignore[attr-defined]

    assert manager._serialiser() == avant
    assert hass_storage[STORAGE_KEY]["data"]["tickets"][ticket.id]["assignes"] == [
        "enfant_1"
    ]
    await manager.async_modifier_ticket(ticket.id, titre="Vaisselle du soir")


@HORLOGE_FIXE
@pytest.mark.parametrize("reference", ["ticket", "archive", "regle"])
async def test_supprimer_groupe_libre_refuse_si_utilise(
    manager: KanbanManager, famille: dict[str, Any], reference: str
) -> None:
    """CA11 (P1-d) : un groupe libre utilisé (ticket, archivé compris, ou modèle) reste."""
    groupe = await manager.async_creer_groupe("Jardin", ["parent_a"])
    if reference == "regle":
        await manager.async_creer_recurrence(
            "FREQ=WEEKLY;BYDAY=SA",
            "2026-12-05",
            {"mode": "premier"},
            {"titre": "Tondre", "projet": "maison", "groupe": groupe.id},
        )
    else:
        ticket = await manager.async_creer_ticket("Tondre", "maison", groupe=groupe.id)
        if reference == "archive":
            await manager.async_archiver_ticket(ticket.id)
    avant = manager._serialiser()
    with pytest.raises(
        ConflitReference, match="Impossible de supprimer le groupe Jardin"
    ):
        await manager.async_supprimer_groupe(groupe.id)
    assert manager._serialiser() == avant


async def test_supprimer_groupe_libre_inutilise(
    manager: KanbanManager, famille: dict[str, Any]
) -> None:
    """CA11 (P1-d) : un groupe libre jamais utilisé se supprime."""
    groupe = await manager.async_creer_groupe("Jardin", ["parent_a"])
    await manager.async_creer_ticket("Balayer", "maison", groupe="parents")
    await manager.async_supprimer_groupe(groupe.id)
    with pytest.raises(ElementIntrouvable):
        manager.groupe(groupe.id)


@HORLOGE_FIXE
async def test_supprimer_regle_detache_les_tickets(manager: KanbanManager) -> None:
    """CA16 : supprimer une règle remet recurrence_id et occurrence à None."""
    regle = await manager.async_creer_recurrence(
        "FREQ=DAILY",
        "2026-12-01",
        {"mode": "premier"},
        {"titre": "Brosser les dents", "projet": "quotidien", "groupe": "enfants"},
    )
    ticket = await manager.async_creer_ticket(
        "Brosser les dents", "quotidien", recurrence_id=regle.id, occurrence=2
    )
    await manager.async_supprimer_recurrence(regle.id)
    detache = manager.ticket(ticket.id)
    assert detache.recurrence_id is None
    assert detache.occurrence is None
    assert manager.recurrences() == []


# ---------------------------------------------------------------------------
# CA17 : réglages
# ---------------------------------------------------------------------------


async def test_reglages(manager: KanbanManager, hass_storage: dict[str, Any]) -> None:
    """CA17 : valeurs par défaut, validation et persistance."""
    assert manager.reglages().as_dict() == {
        "boite_a_idees": True,
        "enfants_creent_directement": False,
        "limite_en_cours_active": True,  # Q3 : active par défaut
        "limite_en_cours": 3,
        "archiver_fait": True,
        "archiver_fait_apres_jours": 14,
        # P2-b : notifications aux parents, toutes activées par défaut.
        "notifier_assignation": True,
        "notifier_fait_enfant": True,
        "notifier_idee": True,
        "notifier_relance": True,
        # P3-b : étoiles actives, envie à 5 étoiles.
        "etoiles_actives": True,
        "prix_envie": 5,
        # P3-f : comme Home Assistant.
        "langue": "auto",
        "limite_envies_jour": "aucune",
        # P3-g : notification « à vérifier », active.
        "notifier_verification": True,
    }
    for invalide in (
        {"limite_en_cours": 0},
        {"archiver_fait_apres_jours": "14"},
        {"archiver_fait": "oui"},
        {"inconnu": True},
    ):
        with pytest.raises(ErreurValidation):
            await manager.async_modifier_reglages(**invalide)

    reglages = await manager.async_modifier_reglages(
        limite_en_cours_active=False, limite_en_cours=2, archiver_fait_apres_jours=7
    )
    assert reglages.limite_en_cours == 2
    ecrit = hass_storage[STORAGE_KEY]["data"]["reglages"]
    assert ecrit["limite_en_cours_active"] is False
    assert ecrit["limite_en_cours"] == 2
    assert ecrit["archiver_fait_apres_jours"] == 7
    assert ecrit["boite_a_idees"] is True
