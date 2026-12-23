"""Compléments P1-b du gestionnaire : version, archivage, publication.

CA11 (tickets et projets archivés), CA18 (version des tickets) et CA19 (point
unique de publication), section 6.8 de l'analyse.
"""

from __future__ import annotations

import copy
import dataclasses
from datetime import UTC, datetime
from typing import Any

from freezegun.api import FrozenDateTimeFactory
import pytest

from custom_components.kanban_familial.changements import (
    Action,
    Collection,
    Origine,
    Publication,
)
from custom_components.kanban_familial.const import STORAGE_KEY, Statut
from custom_components.kanban_familial.exceptions import (
    ConflitEtat,
    ConflitReference,
    ConflitVersion,
    ElementIntrouvable,
    ErreurValidation,
)
from custom_components.kanban_familial.manager import KanbanManager
from custom_components.kanban_familial.models import Membre, ReferenceAppel

from .common import HORLOGE_FIXE, NB_ECOUTEURS_INTERNES, en_attente_de


async def _faire_naitre(m: KanbanManager, o: dict[str, Any]) -> Any:
    """P3-d : la règle attend une carte pour aujourd'hui, le passage la crée."""
    regle = m.recurrence(o["regle"])
    m._recurrences[regle.id] = dataclasses.replace(
        regle, attendue_le=m._maintenant_local().date()
    )
    return await m.async_faire_naitre_cartes(differer_annonce=True, origine=ORIGINE)


async def _annoncer(m: KanbanManager, o: dict[str, Any]) -> Any:
    """P3-d : une carte née la nuit est annoncée au passage de 8 h."""
    ticket = m.ticket(o["ticket"])
    m._tickets[ticket.id] = dataclasses.replace(ticket, annonce_differee=True)
    return await m.async_annoncer_cartes(origine=ORIGINE)


INSTANT = datetime(2026, 11, 28, 9, 0, tzinfo=UTC)
ORIGINE = Origine(utilisateur_id="u-test", membre_id="parent_a")


# ---------------------------------------------------------------------------
# CA18 : version des tickets
# ---------------------------------------------------------------------------


@HORLOGE_FIXE
async def test_version_augmente_a_chaque_changement(
    manager: KanbanManager, famille: dict[str, Membre], hass_storage: dict[str, Any]
) -> None:
    """CA18 : 1 à la création, + 1 à chaque changement, nettoyages compris.

    P1-d : supprimer un membre ou un groupe utilisé est refusé ; seul le
    détachement d'une règle supprimée reste un nettoyage.
    """
    enfant = famille["Enfant 2"]
    groupe = await manager.async_creer_groupe("Vaisselle", [enfant.id])
    # P3-a : règle inactive, pour qu'aucune carte ne soit générée ici.
    regle = await manager.async_creer_recurrence(
        "FREQ=DAILY",
        "2026-12-01",
        {"mode": "ensemble", "membres": [enfant.id]},
        {"titre": "Mettre la table", "projet": "quotidien"},
        active=False,
    )
    ticket = await manager.async_creer_ticket(
        "Vaisselle",
        "maison",
        assignes=[enfant.id],
        groupe=groupe.id,
        recurrence_id=regle.id,
        occurrence=1,
    )
    assert ticket.version == 1
    assert ticket.archive_le is None

    versions = [ticket.version]
    modifie = await manager.async_modifier_ticket(ticket.id, titre="Plats")
    versions.append(modifie.version)
    versions.append((await manager.async_archiver_ticket(ticket.id)).version)
    versions.append((await manager.async_archiver_ticket(ticket.id, False)).version)
    await manager.async_supprimer_recurrence(regle.id)
    versions.append(manager.ticket(ticket.id).version)
    versions.append(
        (await manager.async_modifier_ticket(ticket.id, groupe=None)).version
    )
    versions.append(
        (await manager.async_modifier_ticket(ticket.id, assignes=[])).version
    )
    assert versions == [1, 2, 3, 4, 5, 6, 7]
    assert hass_storage[STORAGE_KEY]["data"]["tickets"][ticket.id]["version"] == 7
    assert enfant.id in {m.id for m in manager.membres()}


async def test_version_perimee_ne_change_rien(
    manager: KanbanManager, hass_storage: dict[str, Any]
) -> None:
    """CA18 : une version attendue périmée lève ConflitVersion, état intact."""
    ticket = await manager.async_creer_ticket("Ranger", "maison")
    await manager.async_modifier_ticket(ticket.id, version_attendue=1, titre="Ranger 2")
    avant = manager.ticket(ticket.id)
    fichier = copy.deepcopy(hass_storage[STORAGE_KEY])
    for appel in (
        manager.async_modifier_ticket(ticket.id, version_attendue=1, titre="Autre"),
        manager.async_archiver_ticket(ticket.id, version_attendue=1),
        manager.async_supprimer_ticket(ticket.id, version_attendue=1),
    ):
        with pytest.raises(ConflitVersion) as erreur:
            await appel
        assert (erreur.value.version_actuelle, erreur.value.version_recue) == (2, 1)
        assert "version 2" in str(erreur.value)
        assert "vous aviez la 1" in str(erreur.value)
    assert manager.ticket(ticket.id) == avant
    assert hass_storage[STORAGE_KEY] == fichier


# ---------------------------------------------------------------------------
# CA11 : tickets et projets archivés
# ---------------------------------------------------------------------------


async def test_ticket_archive(
    manager: KanbanManager, freezer: FrozenDateTimeFactory
) -> None:
    """CA11, CL16 : un ticket archivé ne se modifie plus, mais se supprime."""
    freezer.move_to(INSTANT)
    ticket = await manager.async_creer_ticket("Ranger", "maison")
    archive = await manager.async_archiver_ticket(ticket.id)
    assert archive.archive_le == INSTANT
    assert archive.as_dict()["archive_le"] == INSTANT.isoformat()
    assert manager.tickets_actifs() == []
    assert manager.tickets() == [archive]
    assert manager.instantane()["tickets"] == []

    with pytest.raises(ConflitEtat):
        await manager.async_modifier_ticket(ticket.id, titre="Autre")
    with pytest.raises(ConflitEtat):
        await manager.async_archiver_ticket(ticket.id)

    desarchive = await manager.async_archiver_ticket(ticket.id, False)
    assert desarchive.archive_le is None
    assert manager.tickets_actifs() == [desarchive]
    with pytest.raises(ConflitEtat):
        await manager.async_archiver_ticket(ticket.id, False)

    await manager.async_archiver_ticket(ticket.id)
    await manager.async_supprimer_ticket(ticket.id)
    assert manager.tickets() == []


async def test_fin_de_colonne_ignore_les_archives(manager: KanbanManager) -> None:
    """Un ticket archivé ne repousse pas la fin de colonne des tickets actifs."""
    actif = await manager.async_creer_ticket("Ranger", "maison", ordre=2.0)
    archive = await manager.async_creer_ticket("Ancien", "maison", ordre=100.0)
    await manager.async_archiver_ticket(archive.id)
    nouveau = await manager.async_creer_ticket("Nouveau", "maison")
    assert nouveau.ordre == 3.0
    autre = await manager.async_creer_ticket("Autre", "maison", statut="en_cours")
    deplace = await manager.async_modifier_ticket(autre.id, statut="a_faire")
    assert deplace.ordre == 4.0
    assert actif.ordre == 2.0


async def test_projet_archive(manager: KanbanManager) -> None:
    """CA11, CL17 : ni création ni déplacement vers un projet archivé."""
    ticket = await manager.async_creer_ticket("Ranger", "maison")
    autre = await manager.async_creer_ticket("Tondre", "vacances")
    await manager.async_modifier_projet("vacances", archive=True)

    with pytest.raises(ErreurValidation) as erreur:
        await manager.async_creer_ticket("Valise", "vacances")
    assert erreur.value.champ == "projet"
    with pytest.raises(ErreurValidation) as erreur:
        await manager.async_modifier_ticket(ticket.id, projet="vacances")
    assert erreur.value.champ == "projet"
    assert manager.ticket(ticket.id).projet == "maison"

    # Les tickets déjà dans le projet archivé restent manipulables.
    modifie = await manager.async_modifier_ticket(autre.id, statut="en_cours")
    assert modifie.statut == Statut.EN_COURS


# ---------------------------------------------------------------------------
# CA19 : point unique de publication
# ---------------------------------------------------------------------------


async def _preparer(manager: KanbanManager) -> dict[str, str]:
    """Objets visés par les écritures paramétrées."""
    parent = await manager.async_creer_membre("Parent A", "parent", "#112233")
    groupe = await manager.async_creer_groupe("Courses", [parent.id])
    projet = await manager.async_creer_projet("Jardin", "mdi:flower", "#22aa44")
    # P3-a : la règle vise « maison », pour que « Jardin » reste archivable.
    regle = await manager.async_creer_recurrence(
        "FREQ=DAILY",
        "2026-12-01",
        {"mode": "ensemble", "membres": [parent.id]},
        {"titre": "Arroser", "projet": "maison"},
    )
    ticket = await manager.async_creer_ticket("Ranger", "maison")
    ticket_groupe = await manager.async_creer_ticket("Pain", "maison", groupe=groupe.id)
    ticket_pris = await manager.async_creer_ticket("Lait", "maison", groupe=groupe.id)
    await manager.async_prendre_ticket(ticket_pris.id, parent.id)
    # P2-b : un ticket en attente dont la relance est due.
    ticket_attente = await manager.async_creer_ticket(
        "Plombier",
        "maison",
        statut="en_attente",
        attente={"motif": "Rappeler", "relance_le": "2026-01-01"},
    )
    # P1-d : seuls un membre et un groupe sans historique se suppriment.
    membre_libre = await manager.async_creer_membre("Enfant 3", "enfant", "#334455")
    groupe_libre = await manager.async_creer_groupe("Lessive du dimanche")
    # P3-b : un enfant qui a assez d'étoiles pour une envie.
    enfant = await manager.async_creer_membre("Enfant 4", "enfant", "#556677")
    await manager.async_corriger_etoiles(enfant.id, 5, par=parent.id)
    # P3-e : deux modèles de tâches, et un ticket né du premier.
    modele = await manager.async_creer_modele(
        {"titre": "Ranger son linge", "projet": "maison"},
        "chacun",
        membres=[enfant.id],
    )
    autre_modele = await manager.async_creer_modele(
        {"titre": "Mettre la table", "projet": "maison", "groupe": "enfants"},
        "groupe",
    )
    resultat = await manager.async_appliquer_modele(modele.id)
    # P3-g : un coup de main d'Enfant 4 (soumis) qui attend la vérification.
    attente = await en_attente_de(manager, enfant.id, "Plier le linge")
    return {
        "enfant": enfant.id,
        "membre": parent.id,
        "membre_libre": membre_libre.id,
        "groupe": groupe.id,
        "groupe_libre": groupe_libre.id,
        "projet": projet.id,
        "regle": regle.id,
        "ticket": ticket.id,
        "ticket_groupe": ticket_groupe.id,
        "ticket_pris": ticket_pris.id,
        "ticket_attente": ticket_attente.id,
        "modele": modele.id,
        "autre_modele": autre_modele.id,
        "ticket_modele": resultat.tickets[0].id,
        "ticket_a_verifier": attente.id,
    }


ECRITURES: dict[str, Any] = {
    "async_creer_membre": lambda m, o: m.async_creer_membre(
        "Enfant 1", "enfant", "#445566", origine=ORIGINE
    ),
    "async_modifier_membre": lambda m, o: m.async_modifier_membre(
        o["membre"], couleur="#445566", origine=ORIGINE
    ),
    "async_supprimer_membre": lambda m, o: m.async_supprimer_membre(
        o["membre_libre"], origine=ORIGINE
    ),
    "async_creer_groupe": lambda m, o: m.async_creer_groupe("Lessive", origine=ORIGINE),
    "async_modifier_groupe": lambda m, o: m.async_modifier_groupe(
        o["groupe"], nom="Grandes courses", origine=ORIGINE
    ),
    "async_supprimer_groupe": lambda m, o: m.async_supprimer_groupe(
        o["groupe_libre"], origine=ORIGINE
    ),
    "async_creer_projet": lambda m, o: m.async_creer_projet(
        "Bricolage", "mdi:hammer", "#123456", origine=ORIGINE
    ),
    "async_modifier_projet": lambda m, o: m.async_modifier_projet(
        o["projet"], archive=True, origine=ORIGINE
    ),
    "async_supprimer_projet": lambda m, o: m.async_supprimer_projet(
        "ecole", origine=ORIGINE
    ),
    "async_creer_ticket": lambda m, o: m.async_creer_ticket(
        "Valise", "maison", origine=ORIGINE
    ),
    "async_modifier_ticket": lambda m, o: m.async_modifier_ticket(
        o["ticket"], statut="fait", origine=ORIGINE
    ),
    "async_prendre_ticket": lambda m, o: m.async_prendre_ticket(
        o["ticket_groupe"], o["membre"], origine=ORIGINE
    ),
    "async_rendre_ticket": lambda m, o: m.async_rendre_ticket(
        o["ticket_pris"], o["membre"], origine=ORIGINE
    ),
    "async_archiver_ticket": lambda m, o: m.async_archiver_ticket(
        o["ticket"], origine=ORIGINE
    ),
    "async_supprimer_ticket": lambda m, o: m.async_supprimer_ticket(
        o["ticket"], origine=ORIGINE
    ),
    "async_creer_recurrence": lambda m, o: m.async_creer_recurrence(
        "FREQ=WEEKLY",
        "2026-12-01",
        {"mode": "tour_de_role", "membres": [o["membre"]]},
        {"titre": "Tondre", "projet": "maison"},
        origine=ORIGINE,
    ),
    "async_modifier_recurrence": lambda m, o: m.async_modifier_recurrence(
        o["regle"], active=False, origine=ORIGINE
    ),
    # P3-a : arrêter ou reprendre une règle.
    "async_activer_recurrence": lambda m, o: m.async_activer_recurrence(
        o["regle"], False, origine=ORIGINE
    ),
    "async_supprimer_recurrence": lambda m, o: m.async_supprimer_recurrence(
        o["regle"], origine=ORIGINE
    ),
    "async_modifier_reglages": lambda m, o: m.async_modifier_reglages(
        boite_a_idees=False, origine=ORIGINE
    ),
    # P2-a : archivage des membres, des groupes et de plusieurs tickets.
    "async_archiver_membre": lambda m, o: m.async_archiver_membre(
        o["membre_libre"], origine=ORIGINE
    ),
    "async_archiver_groupe": lambda m, o: m.async_archiver_groupe(
        o["groupe_libre"], origine=ORIGINE
    ),
    "async_archiver_tickets": lambda m, o: m.async_archiver_tickets(
        [o["ticket"], o["ticket_groupe"]], origine=ORIGINE
    ),
    # P2-b : relance des tickets en attente (travail quotidien).
    "async_relancer_tickets": lambda m, o: m.async_relancer_tickets(
        [o["ticket_attente"]], origine=ORIGINE
    ),
    # P3-b : envie d'un enfant et correction d'un solde.
    "async_proposer_envie": lambda m, o: m.async_proposer_envie(
        o["enfant"], "Choisir le film", "🎬", "maison", origine=ORIGINE
    ),
    "async_corriger_etoiles": lambda m, o: m.async_corriger_etoiles(
        o["enfant"], -1, "erreur", par=o["membre"], origine=ORIGINE
    ),
    # P3-d : naissance des cartes attendues et annonce de 8 h (travail planifié).
    "async_faire_naitre_cartes": _faire_naitre,
    "async_annoncer_cartes": _annoncer,
    # P3-e : modèles de tâches.
    "async_creer_modele": lambda m, o: m.async_creer_modele(
        {"titre": "Sortir les poubelles", "projet": "maison"},
        "chacun",
        membres=[o["membre"]],
        origine=ORIGINE,
    ),
    "async_modifier_modele": lambda m, o: m.async_modifier_modele(
        o["modele"], nom="Linge", origine=ORIGINE
    ),
    "async_archiver_modele": lambda m, o: m.async_archiver_modele(
        o["modele"], origine=ORIGINE
    ),
    "async_supprimer_modele": lambda m, o: m.async_supprimer_modele(
        o["modele"], origine=ORIGINE
    ),
    "async_ordonner_modeles": lambda m, o: m.async_ordonner_modeles(
        [o["autre_modele"], o["modele"]], origine=ORIGINE
    ),
    "async_appliquer_modele": lambda m, o: m.async_appliquer_modele(
        o["autre_modele"], origine=ORIGINE
    ),
    "async_annuler_application": lambda m, o: m.async_annuler_application(
        [(o["ticket_modele"], 1)], origine=ORIGINE
    ),
    "async_verifier_coup_de_main": lambda m, o: m.async_verifier_coup_de_main(
        o["ticket_a_verifier"], decision="valider", origine=ORIGINE
    ),
    # P3-h : envies proposées par les parents (préremplies à l'installation).
    "async_creer_envie_proposee": lambda m, o: m.async_creer_envie_proposee(
        "Pizza", "🍕", 3, origine=ORIGINE
    ),
    "async_modifier_envie_proposee": lambda m, o: m.async_modifier_envie_proposee(
        m.envies_proposees()[0].id, prix=6, origine=ORIGINE
    ),
    "async_archiver_envie_proposee": lambda m, o: m.async_archiver_envie_proposee(
        m.envies_proposees()[0].id, origine=ORIGINE
    ),
    "async_ordonner_envies_proposees": lambda m, o: m.async_ordonner_envies_proposees(
        [e.id for e in reversed(m.envies_proposees())], origine=ORIGINE
    ),
    # P3-n : réglage « Assistants IA » (aucun compte candidat ici).
    "async_modifier_assistants": lambda m, o: m.async_modifier_assistants(
        1, actif=True, origine=ORIGINE
    ),
    # P3-p : première création avec une référence d'appel.
    "async_creer_ticket_une_fois": lambda m, o: m.async_creer_ticket_une_fois(
        "Ranger",
        "maison",
        reference=ReferenceAppel(compte="compte", reference="r1"),
        origine=ORIGINE,
    ),
}


def test_toutes_les_ecritures_sont_couvertes() -> None:
    """CA19 : la liste paramétrée couvre toutes les écritures du gestionnaire."""
    ecritures = {
        nom
        for nom in dir(KanbanManager)
        if nom.startswith("async_")
        and nom not in ("async_load", "async_attendre_sauvegardes")
    }
    assert ecritures == set(ECRITURES)


@HORLOGE_FIXE
@pytest.mark.parametrize("nom", sorted(ECRITURES))
async def test_chaque_ecriture_publie(manager: KanbanManager, nom: str) -> None:
    """CA19 : chaque écriture publie une Publication, avec l'origine passée."""
    objets = await _preparer(manager)
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    await ECRITURES[nom](manager, objets)
    assert len(recues) == 1
    assert recues[0].origine is ORIGINE
    assert recues[0].changements
    for changement in recues[0].changements:
        assert isinstance(changement.collection, Collection)
        assert isinstance(changement.action, Action)


async def test_ecriture_refusee_ne_publie_rien(manager: KanbanManager) -> None:
    """CA15 : une écriture refusée ne publie rien."""
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    with pytest.raises(ErreurValidation):
        await manager.async_creer_ticket("", "maison")
    with pytest.raises(ElementIntrouvable):
        await manager.async_modifier_ticket("inconnu", titre="x")
    assert recues == []


async def test_contenu_des_publications(
    manager: KanbanManager, famille: dict[str, Membre]
) -> None:
    """CA19 : objets avant et après, groupes par défaut, ordre d'application."""
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    enfant = famille["Enfant 2"]
    ticket = await manager.async_creer_ticket("Ranger", "maison", assignes=[enfant.id])
    deplace = await manager.async_modifier_ticket(ticket.id, statut="en_cours")
    # P1-d : membre sans historique (Enfant 1), retiré d'un groupe libre.
    groupe = await manager.async_creer_groupe("Vaisselle", ["enfant_1"])
    recues.pop()
    await manager.async_supprimer_membre("enfant_1")

    (cree,), (modifie,), lot = (p.changements for p in recues)
    assert (cree.collection, cree.action, cree.id) == (
        Collection.TICKET,
        Action.CREE,
        ticket.id,
    )
    assert cree.objet == ticket
    assert cree.avant is None
    assert modifie.objet == deplace
    assert modifie.avant == ticket
    assert [(c.collection, c.action, c.id) for c in lot] == [
        (Collection.MEMBRE, Action.SUPPRIME, "enfant_1"),
        (Collection.GROUPE, Action.MODIFIE, groupe.id),
        (Collection.GROUPE, Action.MODIFIE, "parents"),
        (Collection.GROUPE, Action.MODIFIE, "enfants"),
        (Collection.GROUPE, Action.MODIFIE, "tout_le_monde"),
    ]
    assert lot[1].objet.membres == ()
    assert lot[1].avant.membres == ("enfant_1",)


async def test_membres_calcules_publies(manager: KanbanManager) -> None:
    """Créer un membre ou changer son rôle publie les groupes par défaut."""
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    membre = await manager.async_creer_membre("Enfant 1", "enfant", "#112233")
    await manager.async_modifier_membre(membre.id, couleur="#445566")
    await manager.async_modifier_membre(membre.id, role="parent")
    collections = [[c.collection for c in p.changements] for p in recues]
    groupes = [Collection.GROUPE] * 3
    assert collections == [
        [Collection.MEMBRE, *groupes],
        [Collection.MEMBRE],
        [Collection.MEMBRE, *groupes],
    ]
    # L'objet d'un groupe par défaut ne change pas (seuls ses membres calculés
    # changent) : son état antérieur n'est pas fourni (avant=None), plutôt
    # qu'un « avant » identique à l'objet qui ferait croire à un changement nul.
    for publication in (recues[0], recues[2]):
        for changement in publication.changements[1:]:
            assert changement.action is Action.MODIFIE
            assert changement.objet == manager.groupe(changement.id)
            assert changement.avant is None


async def test_ecouteur_en_erreur(
    manager: KanbanManager, caplog: pytest.LogCaptureFixture
) -> None:
    """CA19 : un écouteur qui lève n'empêche ni les autres ni l'écriture."""
    recues: list[Publication] = []

    def en_erreur(publication: Publication) -> None:
        raise RuntimeError("écouteur cassé")

    manager.ecouter(en_erreur)
    manager.ecouter(recues.append)
    ticket = await manager.async_creer_ticket("Ranger", "maison")
    assert len(recues) == 1
    assert manager.ticket(ticket.id) == ticket
    assert "écouteur cassé" in caplog.text


async def test_retrait_et_fermeture(
    manager: KanbanManager, caplog: pytest.LogCaptureFixture
) -> None:
    """CA16, CA19 : retrait idempotent ; fermer appelle sur_fin et vide la liste."""
    recues: list[Publication] = []
    fins: list[str] = []
    retirer = manager.ecouter(recues.append)
    manager.ecouter(recues.append, lambda: fins.append("b"))
    assert manager.nb_ecouteurs == NB_ECOUTEURS_INTERNES + 2
    retirer()
    retirer()
    assert manager.nb_ecouteurs == NB_ECOUTEURS_INTERNES + 1
    await manager.async_creer_ticket("Ranger", "maison")
    assert len(recues) == 1

    def fin_en_erreur() -> None:
        raise RuntimeError("fin cassée")

    manager.ecouter(recues.append, fin_en_erreur)
    manager.ecouter(recues.append, lambda: fins.append("c"))
    manager.fermer()
    assert fins == ["b", "c"]
    assert "fin cassée" in caplog.text
    assert manager.nb_ecouteurs == 0
    retirer()
    await manager.async_creer_ticket("Ranger", "maison")
    assert len(recues) == 1


async def test_instantane(manager: KanbanManager, famille: dict[str, Membre]) -> None:
    """CA14 : groupes avec membres calculés, projets archivés compris."""
    await manager.async_modifier_projet("vacances", archive=True)
    libre = await manager.async_creer_groupe("Vaisselle", [famille["Enfant 1"].id])
    instantane = manager.instantane()
    assert instantane["protocole"] == 1
    assert instantane["reglages"] == manager.reglages().as_dict()
    assert [m["id"] for m in instantane["membres"]] == [
        "parent_a",
        "parent_b",
        "enfant_1",
        "enfant_2",
    ]
    groupes = {g["id"]: g for g in instantane["groupes"]}
    assert groupes["parents"]["membres"] == ["parent_a", "parent_b"]
    assert groupes["enfants"]["membres"] == ["enfant_1", "enfant_2"]
    assert len(groupes["tout_le_monde"]["membres"]) == 4
    assert groupes[libre.id]["membres"] == ["enfant_1"]
    assert {p["id"]: p["archive"] for p in instantane["projets"]}["vacances"] is True


# ---------------------------------------------------------------------------
# Q2 : prise et rendu d'un ticket de groupe (pris_par)
# ---------------------------------------------------------------------------


async def test_prise_et_rendu(
    manager: KanbanManager, famille: dict[str, Membre], hass_storage: dict[str, Any]
) -> None:
    """Q2 : la prise pose pris_par, le rendu vide les assignés et le garde au groupe."""
    ticket = await manager.async_creer_ticket("Pain", "maison", groupe="enfants")
    pris = await manager.async_prendre_ticket(ticket.id, "enfant_1", version_attendue=1)
    assert (pris.assignes, pris.groupe, pris.pris_par, pris.version) == (
        ("enfant_1",),
        "enfants",
        "enfant_1",
        2,
    )
    with pytest.raises(ConflitEtat):
        await manager.async_rendre_ticket(ticket.id, "enfant_2")
    with pytest.raises(ConflitVersion):
        await manager.async_rendre_ticket(ticket.id, "enfant_1", version_attendue=1)
    rendu = await manager.async_rendre_ticket(ticket.id, "enfant_1", version_attendue=2)
    assert (rendu.assignes, rendu.groupe, rendu.pris_par, rendu.statut) == (
        (),
        "enfants",
        None,
        Statut.A_FAIRE,
    )
    await manager.async_attendre_sauvegardes()
    assert hass_storage[STORAGE_KEY]["data"]["tickets"][ticket.id]["pris_par"] is None
    with pytest.raises(ConflitEtat):
        await manager.async_rendre_ticket(ticket.id, "enfant_1")
    # Le modèle refuse une prise sur un ticket sans groupe.
    seul = await manager.async_creer_ticket("Seul", "maison")
    with pytest.raises(ErreurValidation):
        await manager.async_prendre_ticket(seul.id, "enfant_1")


@pytest.mark.parametrize(
    "changements",
    [
        {"assignes": ["enfant_1"]},  # même valeur : réassigné par un parent
        {"assignes": ["enfant_1", "enfant_2"]},
        {"groupe": "tout_le_monde"},
        {"groupe": None},
    ],
)
async def test_pris_par_efface_quand_les_assignes_changent(
    manager: KanbanManager, famille: dict[str, Membre], changements: dict[str, Any]
) -> None:
    """Q2 : toute autre écriture des assignés ou du groupe efface pris_par."""
    ticket = await manager.async_creer_ticket("Pain", "maison", groupe="enfants")
    await manager.async_prendre_ticket(ticket.id, "enfant_1")
    nouveau = await manager.async_modifier_ticket(ticket.id, **changements)
    assert nouveau.pris_par is None


async def test_pris_par_garde_et_nettoyages(
    manager: KanbanManager, famille: dict[str, Membre]
) -> None:
    """Q2 : statut et titre gardent pris_par ; assignes et groupe l'effacent.

    P1-d : la suppression d'un membre ou d'un groupe utilisé est refusée ; le
    ticket pris garde son membre, et pris_par compte dans l'historique.
    """
    groupe = await manager.async_creer_groupe("Vaisselle", ["enfant_1", "enfant_2"])
    t1 = await manager.async_creer_ticket("Pain", "maison", groupe=groupe.id)
    t2 = await manager.async_creer_ticket("Lait", "maison", groupe=groupe.id)
    await manager.async_prendre_ticket(t1.id, "enfant_1")
    await manager.async_prendre_ticket(t2.id, "enfant_2")
    garde = await manager.async_modifier_ticket(t1.id, statut="en_cours", titre="Pains")
    assert garde.pris_par == "enfant_1"
    with pytest.raises(ConflitReference):
        await manager.async_supprimer_membre("enfant_2")
    assert manager.ticket(t2.id).pris_par == "enfant_2"
    with pytest.raises(ConflitReference):
        await manager.async_supprimer_groupe(groupe.id)
    assert manager.ticket(t1.id).groupe == groupe.id
    retire = await manager.async_modifier_ticket(t1.id, groupe=None)
    assert retire.pris_par is None


async def test_pris_par_refuse_en_entree(manager: KanbanManager) -> None:
    """CL21, Q2 : pris_par est géré par le gestionnaire, jamais fourni."""
    with pytest.raises(ErreurValidation):
        await manager.async_creer_ticket("Pain", "maison", pris_par="enfant_1")
    ticket = await manager.async_creer_ticket("Pain", "maison", groupe="enfants")
    with pytest.raises(ErreurValidation):
        await manager.async_modifier_ticket(ticket.id, pris_par="enfant_1")
