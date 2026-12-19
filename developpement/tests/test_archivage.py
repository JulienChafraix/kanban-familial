"""Archivage des membres et des groupes (lot P2-a, 3.12 à 3.15) : CA20 à CA24."""

from __future__ import annotations

from typing import Any

import pytest

from custom_components.kanban_familial.changements import (
    Action,
    Collection,
    Publication,
)
from custom_components.kanban_familial.droits import (
    MSG_LECTURE_ARCHIVE,
    MSG_LECTURE_SEULE,
)
from custom_components.kanban_familial.exceptions import (
    ConflitEtat,
    ConflitReference,
    ErreurValidation,
)
from custom_components.kanban_familial.manager import KanbanManager

from .common import HORLOGE_FIXE
from .conftest import Kanban

E1 = {"au_nom_de": "enfant_1"}


def _code(erreur: dict[str, Any], code: str) -> None:
    assert erreur["code"] == code, erreur


async def _liberer_enfant_1(kanban: Kanban) -> None:
    """Retire Enfant 1 de ses tickets ouverts (e1, idee_e1, attente)."""
    manager = kanban.manager
    for cle in ("e1", "idee_e1", "attente"):
        statut = {"statut": "a_faire"} if cle == "attente" else {}
        await manager.async_modifier_ticket(kanban.tickets[cle], assignes=[], **statut)


# ---------------------------------------------------------------------------
# Gestionnaire : membres
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("statut", ["idee", "a_faire", "en_cours", "en_attente"])
async def test_refus_avec_un_ticket_ouvert(manager: KanbanManager, statut: str) -> None:
    """CA20 : un ticket ouvert de chaque statut bloque l'archivage."""
    await manager.async_creer_membre("Enfant 1", "enfant", "#112233")
    attente = {"motif": "x"} if statut == "en_attente" else None
    await manager.async_creer_ticket(
        "Ranger la chambre",
        "maison",
        statut=statut,
        assignes=["enfant_1"],
        attente=attente,
    )
    with pytest.raises(ConflitReference) as erreur:
        await manager.async_archiver_membre("enfant_1")
    assert str(erreur.value) == (
        "Impossible d'archiver Enfant 1 : 1 ticket(s) ouvert(s) "
        "(Ranger la chambre) et 0 règle(s) active(s) le concernent encore. "
        "Réassignez-les ou finissez-les d'abord."
    )
    assert not manager.membre("enfant_1").archive


@HORLOGE_FIXE
async def test_faits_archives_et_regles_inactives_ne_bloquent_pas(
    manager: KanbanManager,
) -> None:
    """CA20 : fait, archivé, règle inactive et cree_par ne bloquent pas."""
    await manager.async_creer_membre("Enfant 1", "enfant", "#112233")
    await manager.async_creer_ticket(
        "Fait", "maison", statut="fait", assignes=["enfant_1"]
    )
    archive = await manager.async_creer_ticket("Vieux", "maison", assignes=["enfant_1"])
    await manager.async_archiver_ticket(archive.id)
    await manager.async_creer_ticket(
        "Idée", "maison", statut="idee", cree_par="enfant_1"
    )
    regle = await manager.async_creer_recurrence(
        "FREQ=DAILY",
        "2026-12-01",
        {"mode": "tour_de_role", "membres": ["enfant_1"]},
        {"titre": "Arroser", "projet": "maison"},
        active=False,
    )
    membre = await manager.async_archiver_membre("enfant_1")
    assert membre.archive
    # Une règle active, elle, bloque.
    await manager.async_archiver_membre("enfant_1", archive=False)
    await manager.async_modifier_recurrence(regle.id, active=True)
    with pytest.raises(ConflitReference, match="1 règle\\(s\\) active\\(s\\)"):
        await manager.async_archiver_membre("enfant_1")


async def test_publication_membre(manager: KanbanManager) -> None:
    """3.15 : membre, groupes par défaut et groupes libres qui le contiennent."""
    await manager.async_creer_membre("Enfant 1", "enfant", "#112233")
    libre = await manager.async_creer_groupe("Les grands", ["enfant_1"])
    await manager.async_creer_groupe("Autre")
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    await manager.async_archiver_membre("enfant_1")
    (publication,) = recues
    resume = [(c.collection, c.action, c.id) for c in publication.changements]
    assert resume == [
        (Collection.MEMBRE, Action.ARCHIVE, "enfant_1"),
        (Collection.GROUPE, Action.MODIFIE, "parents"),
        (Collection.GROUPE, Action.MODIFIE, "enfants"),
        (Collection.GROUPE, Action.MODIFIE, "tout_le_monde"),
        (Collection.GROUPE, Action.MODIFIE, libre.id),
    ]
    assert manager.membres_du_groupe("enfants") == []
    assert manager.membres_du_groupe(libre.id) == []
    assert manager.groupe(libre.id).membres == ("enfant_1",)  # liste stockée
    instantane = manager.instantane()
    assert instantane["membres"][0]["archive"] is True
    assert (
        next(g for g in instantane["groupes"] if g["id"] == libre.id)["membres"] == []
    )
    recues.clear()
    await manager.async_archiver_membre("enfant_1", archive=False)
    assert recues[0].changements[0].action is Action.DESARCHIVE
    assert [m.id for m in manager.membres_du_groupe(libre.id)] == ["enfant_1"]


async def test_deja_archive_ou_actif(manager: KanbanManager) -> None:
    """3.12 : archiver un archivé ou réactiver un actif : conflit."""
    await manager.async_creer_membre("Enfant 1", "enfant", "#112233")
    with pytest.raises(ConflitEtat, match="n'est pas archivé"):
        await manager.async_archiver_membre("enfant_1", archive=False)
    await manager.async_archiver_membre("enfant_1")
    with pytest.raises(ConflitEtat, match="déjà archivé"):
        await manager.async_archiver_membre("enfant_1")


async def test_references_nouvelles_refusees(manager: KanbanManager) -> None:
    """CA21 : assigner un archivé ou l'ajouter à un groupe : invalid ; l'existant reste."""
    await manager.async_creer_membre("Enfant 1", "enfant", "#112233")
    await manager.async_creer_membre("Enfant 2", "enfant", "#112244")
    fait = await manager.async_creer_ticket(
        "Fait", "maison", statut="fait", assignes=["enfant_1"]
    )
    groupe = await manager.async_creer_groupe("Les grands", ["enfant_1"])
    await manager.async_archiver_membre("enfant_1")

    with pytest.raises(ErreurValidation) as erreur:
        await manager.async_creer_ticket("Neuf", "maison", assignes=["enfant_1"])
    assert erreur.value.champ == "assignes"
    assert str(erreur.value) == (
        "assignes : Enfant 1 est archivé ; réactivez-le d'abord."
    )
    autre = await manager.async_creer_ticket("Autre", "maison")
    with pytest.raises(ErreurValidation, match="assignes"):
        await manager.async_modifier_ticket(autre.id, assignes=["enfant_1"])
    with pytest.raises(ErreurValidation) as erreur:
        await manager.async_creer_groupe("Nouveau", ["enfant_1"])
    assert erreur.value.champ == "membres"
    # Références existantes tolérées : le ticket fait reste modifiable.
    modifie = await manager.async_modifier_ticket(fait.id, titre="Fait hier")
    assert modifie.assignes == ("enfant_1",)
    # groupe/modifier garde l'archivé dans la liste stockée.
    groupe = await manager.async_modifier_groupe(groupe.id, membres=["enfant_2"])
    assert groupe.membres == ("enfant_2", "enfant_1")
    with pytest.raises(ErreurValidation):
        await manager.async_modifier_groupe(
            (await manager.async_creer_groupe("Vide")).id, membres=["enfant_1"]
        )


# ---------------------------------------------------------------------------
# Gestionnaire : groupes
# ---------------------------------------------------------------------------


async def test_archiver_un_groupe(manager: KanbanManager) -> None:
    """CA23 : groupe libre archivé puis réactivé ; par défaut et utilisé refusés."""
    await manager.async_creer_membre("Enfant 1", "enfant", "#112233")
    groupe = await manager.async_creer_groupe("Les grands", ["enfant_1"])
    with pytest.raises(ConflitReference, match="groupe par défaut Enfants"):
        await manager.async_archiver_groupe("enfants")
    ticket = await manager.async_creer_ticket("Bois", "maison", groupe=groupe.id)
    with pytest.raises(ConflitReference) as erreur:
        await manager.async_archiver_groupe(groupe.id)
    assert str(erreur.value) == (
        "Impossible d'archiver le groupe Les grands : 1 ticket(s) ouvert(s) (Bois) "
        "et 0 règle(s) active(s) l'utilisent. Réassignez-les d'abord."
    )
    await manager.async_modifier_ticket(ticket.id, statut="fait")
    archive = await manager.async_archiver_groupe(groupe.id)
    assert archive.archive
    assert archive.membres == ("enfant_1",)
    assert [g.id for g in manager.groupes_actifs()] == [
        "parents",
        "enfants",
        "tout_le_monde",
    ]
    with pytest.raises(ErreurValidation) as erreur:
        await manager.async_creer_ticket("Neuf", "maison", groupe=groupe.id)
    assert erreur.value.champ == "groupe"
    reactive = await manager.async_archiver_groupe(groupe.id, archive=False)
    assert not reactive.archive


@HORLOGE_FIXE
async def test_groupe_regle_active(manager: KanbanManager) -> None:
    """CA23 : une règle active dont le modèle vise le groupe bloque."""
    groupe = await manager.async_creer_groupe("Les grands")
    await manager.async_creer_recurrence(
        "FREQ=DAILY",
        "2026-12-01",
        {"mode": "premier"},
        {"titre": "Arroser", "projet": "maison", "groupe": groupe.id},
    )
    with pytest.raises(ConflitReference, match="1 règle\\(s\\) active\\(s\\)"):
        await manager.async_archiver_groupe(groupe.id)


@HORLOGE_FIXE
async def test_regle_active_vers_un_archive(manager: KanbanManager) -> None:
    """Revue P2-a : une règle créée ou réactivée ne vise pas un archivé.

    Membre de la rotation ou groupe du modèle archivé : création active,
    modification qui l'ajoute et réactivation refusées (invalid_format avec
    le champ) ; une règle inactive reste libre.
    """
    await manager.async_creer_membre("Enfant 1", "enfant", "#112233")
    groupe = await manager.async_creer_groupe("Les grands")
    await manager.async_archiver_membre("enfant_1")
    await manager.async_archiver_groupe(groupe.id)
    qui = {"mode": "tour_de_role", "membres": ["enfant_1"]}
    modele = {"titre": "Arroser", "projet": "maison"}
    avec_groupe = {**modele, "groupe": groupe.id}

    with pytest.raises(ErreurValidation) as erreur:
        await manager.async_creer_recurrence("FREQ=DAILY", "2026-12-01", qui, modele)
    assert erreur.value.champ == "qui.membres"
    with pytest.raises(ErreurValidation) as erreur:
        await manager.async_creer_recurrence(
            "FREQ=DAILY", "2026-12-01", {"mode": "premier"}, avec_groupe
        )
    assert erreur.value.champ == "modele.groupe"
    assert manager.recurrences() == []

    # Inactive : permise, mais sa réactivation est refusée.
    inactive = await manager.async_creer_recurrence(
        "FREQ=DAILY", "2026-12-01", qui, modele, active=False
    )
    with pytest.raises(ErreurValidation) as erreur:
        await manager.async_modifier_recurrence(inactive.id, active=True)
    assert erreur.value.champ == "qui.membres"
    # Règle active à laquelle on ajoute un archivé : refusé.
    active = await manager.async_creer_recurrence(
        "FREQ=DAILY",
        "2026-12-01",
        {"mode": "premier"},
        {**modele, "groupe": "enfants"},
    )
    with pytest.raises(ErreurValidation) as erreur:
        await manager.async_modifier_recurrence(active.id, modele=avec_groupe)
    assert erreur.value.champ == "modele.groupe"
    # Réactivés, tout passe.
    await manager.async_archiver_membre("enfant_1", archive=False)
    await manager.async_archiver_groupe(groupe.id, archive=False)
    regle = await manager.async_modifier_recurrence(inactive.id, active=True)
    assert regle.active


async def test_messages_de_suppression(manager: KanbanManager) -> None:
    """CA24 : les refus de suppression se terminent par « Archivez-le plutôt. »."""
    await manager.async_creer_membre("Enfant 1", "enfant", "#112233")
    groupe = await manager.async_creer_groupe("Les grands")
    await manager.async_creer_ticket(
        "Fait", "maison", statut="fait", assignes=["enfant_1"], groupe=groupe.id
    )
    with pytest.raises(ConflitReference) as erreur:
        await manager.async_supprimer_membre("enfant_1")
    assert str(erreur.value).endswith("Archivez-le plutôt.")
    with pytest.raises(ConflitReference) as erreur:
        await manager.async_supprimer_groupe(groupe.id)
    assert str(erreur.value).endswith("Archivez-le plutôt.")


# ---------------------------------------------------------------------------
# WebSocket et droits
# ---------------------------------------------------------------------------


async def test_membre_archiver_par_websocket(kanban: Kanban) -> None:
    """CA20, CA22 : refus avec tickets, archivage, capteurs, réactivation."""
    hass = kanban.hass
    parent = await kanban.client("parent_admin")
    erreur = await parent.erreur("membre/archiver", membre_id="enfant_1")
    _code(erreur, "conflict")
    assert erreur["message"].startswith(
        "Impossible d'archiver Enfant 1 : 3 ticket(s) ouvert(s) ("
    )
    await _liberer_enfant_1(kanban)
    abonnement, _ = await parent.abonner()
    resultat = await parent.ok("membre/archiver", membre_id="enfant_1")
    assert resultat["membre"]["archive"] is True
    evenement = await parent.evenement(abonnement)
    assert evenement["changements"][0] == {
        "collection": "membre",
        "action": "archive",
        "id": "enfant_1",
        "objet": resultat["membre"],
    }
    await hass.async_block_till_done()
    assert hass.states.get("sensor.kanban_enfant_1_a_faire") is None
    tableau = await parent.ok("tableau")
    assert next(m for m in tableau["membres"] if m["id"] == "enfant_1")["archive"]
    enfants = next(g for g in tableau["groupes"] if g["id"] == "enfants")
    assert enfants["membres"] == ["enfant_2"]

    resultat = await parent.ok("membre/archiver", membre_id="enfant_1", archive=False)
    assert resultat["membre"]["archive"] is False
    await hass.async_block_till_done()
    assert hass.states.get("sensor.kanban_enfant_1_a_faire") is not None


@pytest.mark.parametrize(
    ("nom", "extra"),
    [
        ("enfant_lie", {}),
        ("tablette", {}),
        ("tablette", E1),
        ("invite", {}),
        ("supervisor", {}),
    ],
)
async def test_non_parents_refuses(kanban: Kanban, nom: str, extra: dict) -> None:
    """CA20, CA23 : enfant, tablette (avec ou sans enfant), lecteur, Supervisor."""
    await _liberer_enfant_1(kanban)
    groupe = await kanban.manager.async_creer_groupe("Libre")
    client = await kanban.client(nom)
    _code(
        await client.erreur("membre/archiver", membre_id="enfant_1", **extra),
        "unauthorized",
    )
    _code(
        await client.erreur("groupe/archiver", groupe_id=groupe.id, **extra),
        "unauthorized",
    )
    assert not kanban.manager.membre("enfant_1").archive


async def test_son_propre_membre(kanban: Kanban) -> None:
    """CA20 : on n'archive pas son propre membre."""
    parent = await kanban.client("parent_admin")
    erreur = await parent.erreur("membre/archiver", membre_id="parent_a")
    _code(erreur, "unauthorized")
    assert erreur["message"] == "Vous ne pouvez pas archiver votre propre membre."


async def test_compte_lie_d_un_membre_archive(kanban: Kanban) -> None:
    """CA21, CL15 : compte lié à un membre archivé = lecteur, même admin."""
    parent_b = await kanban.client("parent")
    parent_a = await kanban.client("parent_admin")
    await parent_b.ok("membre/archiver", membre_id="parent_a")
    assert (await parent_a.ok("tableau"))["moi"] == {
        "profil": "lecteur",
        "membre_id": None,
        "ecran_partage": False,
        "administration": False,
        "membre_archive": True,
    }
    # Lecteur : il ne peut plus se réactiver lui-même. Le message dit pourquoi
    # (revue P2-a), pour la gestion comme pour les tickets.
    erreur = await parent_a.erreur(
        "membre/archiver", membre_id="parent_a", archive=False
    )
    _code(erreur, "unauthorized")
    assert erreur["message"] == MSG_LECTURE_ARCHIVE
    erreur = await parent_a.erreur("ticket/valider", **kanban.cible("idee"))
    assert erreur["message"] == MSG_LECTURE_ARCHIVE
    # Un compte non lié garde son message.
    invite = await kanban.client("invite")
    erreur = await invite.erreur("ticket/valider", **kanban.cible("idee"))
    assert erreur["message"] == MSG_LECTURE_SEULE
    assert (await invite.ok("tableau"))["moi"]["membre_archive"] is False
    await parent_b.ok("membre/archiver", membre_id="parent_a", archive=False)
    assert (await parent_a.ok("tableau"))["moi"]["profil"] == "parent"
    await parent_a.ok("membre/archiver", membre_id="parent_b")
    moi = (await parent_b.ok("tableau"))["moi"]
    assert moi["profil"] == "lecteur"
    # Réactivé : il retrouve son rôle.
    await parent_a.ok("membre/archiver", membre_id="parent_b", archive=False)
    assert (await parent_b.ok("tableau"))["moi"]["membre_id"] == "parent_b"


async def test_au_nom_de_un_archive(kanban: Kanban) -> None:
    """CA21 : la tablette n'agit pas au nom d'un enfant archivé."""
    await _liberer_enfant_1(kanban)
    await kanban.manager.async_archiver_membre("enfant_1")
    tablette = await kanban.client("tablette")
    erreur = await tablette.erreur("ticket/creer", titre="Idée", projet="maison", **E1)
    _code(erreur, "unauthorized")
    assert erreur["message"] == "Ce membre est archivé."


async def test_assigner_un_archive_par_websocket(kanban: Kanban) -> None:
    """CA21 : invalid_format avec champs ; groupe libre refusé aussi."""
    await _liberer_enfant_1(kanban)
    await kanban.manager.async_archiver_membre("enfant_1")
    parent = await kanban.client("parent_admin")
    erreur = await parent.erreur(
        "ticket/assigner", **kanban.cible("e2"), assignes=["enfant_1"]
    )
    _code(erreur, "invalid_format")
    assert erreur["champs"] == ["assignes"]
    erreur = await parent.erreur("groupe/creer", nom="X", membres=["enfant_1"])
    assert erreur["champs"] == ["membres"]


async def test_groupe_archiver_par_websocket(kanban: Kanban) -> None:
    """CA23 : par défaut refusé, utilisé refusé, prise refusée sur un archivé."""
    manager = kanban.manager
    parent = await kanban.client("parent_admin")
    _code(await parent.erreur("groupe/archiver", groupe_id="enfants"), "conflict")
    groupe = await manager.async_creer_groupe("Les grands", ["enfant_2"])
    ticket = await manager.async_creer_ticket("Bois", "maison", groupe=groupe.id)
    _code(await parent.erreur("groupe/archiver", groupe_id=groupe.id), "conflict")
    await manager.async_archiver_ticket(ticket.id)
    resultat = await parent.ok("groupe/archiver", groupe_id=groupe.id)
    assert resultat["groupe"]["archive"] is True
    assert resultat["groupe"]["membres"] == ["enfant_2"]
    # CL14 : ticket désarchivé dont le groupe est archivé : « C'est moi » refusé.
    ticket = await manager.async_archiver_ticket(ticket.id, archive=False)
    enfant = await kanban.client("enfant_lie")
    erreur = await enfant.erreur(
        "ticket/prendre", ticket_id=ticket.id, version=ticket.version
    )
    _code(erreur, "conflict")
    resultat = await parent.ok("groupe/archiver", groupe_id=groupe.id, archive=False)
    assert resultat["groupe"]["archive"] is False


async def test_archive_refuse_dans_modifier(kanban: Kanban) -> None:
    """CA24 : archive n'est pas accepté par membre/modifier ni groupe/modifier."""
    parent = await kanban.client("parent_admin")
    erreur = await parent.erreur("membre/modifier", membre_id="enfant_1", archive=True)
    _code(erreur, "invalid_format")
    erreur = await parent.erreur("groupe/modifier", groupe_id="enfants", archive=True)
    _code(erreur, "invalid_format")


async def test_membre_archive_reste_modifiable(kanban: Kanban) -> None:
    """3.15 : on modifie toujours un membre archivé (prénom)."""
    await _liberer_enfant_1(kanban)
    await kanban.manager.async_archiver_membre("enfant_1")
    parent = await kanban.client("parent_admin")
    resultat = await parent.ok("membre/modifier", membre_id="enfant_1", prenom="E. Un")
    assert resultat["membre"] == {**resultat["membre"], "archive": True}


async def test_aucun_nouveau_lien_vers_un_archive(kanban: Kanban) -> None:
    """CL15 (revue P2-a) : pas de nouveau lien de compte vers un membre archivé.

    Un parent qui lierait ainsi son propre compte deviendrait aussitôt lecteur
    sans pouvoir revenir en arrière. Un lien existant reste toléré, et on peut
    toujours délier.
    """
    manager = kanban.manager
    u = kanban.utilisateurs
    await manager.async_creer_membre("Parent C", "parent", "#123456")
    await manager.async_archiver_membre("parent_c")
    admin = await kanban.client("admin")
    erreur = await admin.erreur(
        "membre/modifier", membre_id="parent_c", utilisateur_id=u["admin"].id
    )
    _code(erreur, "invalid_format")
    assert erreur["champs"] == ["utilisateur_id"]
    assert erreur["message"] == "Parent C est archivé : réactivez-le d'abord."
    assert manager.membre("parent_c").utilisateur_id is None
    assert (await admin.ok("tableau"))["moi"]["profil"] == "parent"
    # Gestionnaire : même refus, quel que soit le chemin.
    with pytest.raises(ErreurValidation) as refus:
        await manager.async_modifier_membre("parent_c", utilisateur_id=u["invite"].id)
    assert refus.value.champ == "utilisateur_id"
    # Lien existant toléré (même valeur renvoyée), délier permis.
    await manager.async_modifier_membre("enfant_2", utilisateur_id=None)
    await manager.async_modifier_ticket(kanban.tickets["e2"], assignes=[])
    await manager.async_modifier_membre("enfant_2", utilisateur_id=u["enfant_lie"].id)
    await manager.async_archiver_membre("enfant_2")
    parent = await kanban.client("parent_admin")
    await parent.ok(
        "membre/modifier", membre_id="enfant_2", utilisateur_id=u["enfant_lie"].id
    )
    resultat = await parent.ok(
        "membre/modifier", membre_id="enfant_2", utilisateur_id=None
    )
    assert resultat["membre"]["utilisateur_id"] is None
    # Réactivé : le lien redevient possible.
    await parent.ok("membre/archiver", membre_id="parent_c", archive=False)
    await admin.ok(
        "membre/modifier", membre_id="parent_c", utilisateur_id=u["admin"].id
    )
