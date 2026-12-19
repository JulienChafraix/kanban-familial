"""Notifications aux parents (lot P2-b, 3.10 et 3.11) : CA17 à CA20.

Parent A reçoit sur ``notify.mobile_app_telephone_a`` (sa personne), Parent B
sur ``notify.mobile_app_telephone_b`` (son compte). Les services sont
simulés.
"""

from __future__ import annotations

from typing import Any

from homeassistant.core import Context, HomeAssistant, ServiceCall
from homeassistant.exceptions import HomeAssistantError
import pytest

from custom_components.kanban_familial.changements import (
    Action,
    Changement,
    Collection,
    Publication,
)
from custom_components.kanban_familial.droits import acteur_systeme
from custom_components.kanban_familial.langues import TEXTES
from custom_components.kanban_familial.notifications import (
    couper,
    envois_de,
    lien_ticket,
)
from custom_components.kanban_familial.travail import CLE_TRAVAIL

from .common import appeler_action, appeler_todo, cartes, creer_regle
from .conftest import TELEPHONE_A, TELEPHONE_B, Kanban, Telephones

# Lot P3-f : textes français (système HA en français, réglage « auto »).
pytestmark = pytest.mark.usefixtures("langue_fr")


async def _attendre(hass: HomeAssistant) -> None:
    await hass.async_block_till_done(wait_background_tasks=True)


def _messages(telephones: Telephones, service: str) -> list[tuple[str, str]]:
    return [(d["title"], d["message"]) for d in telephones.recus(service)]


# ---------------------------------------------------------------------------
# Assignation
# ---------------------------------------------------------------------------


async def test_assignation_par_un_autre_parent(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA17, CA20 : Parent B confie un ticket à Parent A : Parent A seul."""
    client = await kanban.client("parent")
    await client.ok("ticket/assigner", **kanban.cible("e1"), assignes=["parent_a"])
    await _attendre(hass)
    ident = kanban.tickets["e1"]
    assert telephones.recus(TELEPHONE_A) == [
        {
            "title": "Kanban · Nouvelle tâche",
            "message": "Parent B vous confie « Ranger la chambre » (Maison).",
            "data": {
                "url": f"/kanban-familial/ticket/{ident}",
                "clickAction": f"/kanban-familial/ticket/{ident}",
                "tag": f"kanban_familial_assignation_{ident}",
                "group": "kanban_familial",
            },
        }
    ]
    assert telephones.recus(TELEPHONE_B) == []
    # Contexte de la commande transmis à l'appel notify.
    appel: ServiceCall = telephones.appels[TELEPHONE_A][0]
    assert appel.context.user_id == kanban.utilisateurs["parent"].id


async def test_s_assigner_soi_meme(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA18 : Parent A s'assigne : personne n'est prévenu."""
    client = await kanban.client("parent_admin")
    await client.ok("ticket/assigner", **kanban.cible("e1"), assignes=["parent_a"])
    await _attendre(hass)
    assert telephones.tous() == []


@pytest.mark.parametrize(
    ("nom", "message"),
    [
        (None, "Une automatisation vous confie « Ranger la chambre » (Maison)."),
        ("admin", "Nouvelle tâche pour vous : « Ranger la chambre » (Maison)."),
    ],
)
async def test_assignation_systeme_et_admin(
    hass: HomeAssistant,
    kanban: Kanban,
    telephones: Telephones,
    nom: str | None,
    message: str,
) -> None:
    """CA17, CA20 : une automatisation ou un admin non lié assigne les deux parents."""
    utilisateur = None if nom is None else kanban.utilisateurs[nom]
    await appeler_action(
        hass,
        "assign_ticket",
        utilisateur,
        ticket_id=kanban.tickets["e1"],
        assignes=["parent_a", "parent_b"],
    )
    await _attendre(hass)
    attendu = [("Kanban · Nouvelle tâche", message)]
    assert _messages(telephones, TELEPHONE_A) == attendu
    assert _messages(telephones, TELEPHONE_B) == attendu


async def test_ticket_de_groupe(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA17, CA18, CL6 : un ticket du groupe Parents sans assigné ; pas l'auteur."""
    client = await kanban.client("parent_admin")
    resultat = await client.ok(
        "ticket/creer", titre="Payer la cantine", projet="ecole", groupe="parents"
    )
    await _attendre(hass)
    assert telephones.recus(TELEPHONE_A) == []
    assert _messages(telephones, TELEPHONE_B) == [
        (
            "Kanban · Tâche à prendre",
            "« Payer la cantine » (École) attend quelqu'un du groupe Parents.",
        )
    ]
    # Tout le monde, par une automatisation : les deux parents.
    telephones.vider()
    await appeler_action(
        hass, "create_ticket", titre="Arroser", projet="maison", groupe="tout_le_monde"
    )
    await _attendre(hass)
    assert len(telephones.recus(TELEPHONE_A)) == len(telephones.recus(TELEPHONE_B)) == 1
    # Prendre ce ticket de groupe : l'auteur n'est pas prévenu, l'autre non plus.
    telephones.vider()
    ident = resultat["ticket"]["id"]
    await client.ok(
        "ticket/prendre",
        ticket_id=ident,
        version=kanban.manager.ticket(ident).version,
    )
    await _attendre(hass)
    assert telephones.tous() == []


@pytest.mark.parametrize(
    "champs",
    [
        {"assignes": ["enfant_1"]},
        {"groupe": "enfants"},
        {"statut": "idee", "assignes": ["parent_a"]},
        {"statut": "fait", "assignes": ["parent_a"]},
    ],
)
async def test_assignation_sans_notification(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones, champs: dict[str, Any]
) -> None:
    """CA17 : confié à un enfant seul, au groupe Enfants, idée ou fait : rien."""
    await kanban.manager.async_creer_ticket(
        "Divers", "maison", origine=acteur_systeme().origine(Context()), **champs
    )
    await _attendre(hass)
    assert telephones.tous() == []


# ---------------------------------------------------------------------------
# Tâche finie par un enfant
# ---------------------------------------------------------------------------


async def test_fait_par_un_enfant(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA17 : Enfant 1 coche son ticket sur la tablette : les deux parents."""
    client = await kanban.client("tablette")
    await client.ok(
        "ticket/deplacer", **kanban.cible("e1"), statut="fait", au_nom_de="enfant_1"
    )
    await _attendre(hass)
    # P3-b : un coup de main (Maison) : l'étoile gagnée est annoncée.
    attendu = [
        ("Kanban · Tâche finie", "Enfant 1 a fini « Ranger la chambre » (+1 étoile).")
    ]
    assert _messages(telephones, TELEPHONE_A) == attendu
    assert _messages(telephones, TELEPHONE_B) == attendu
    assert telephones.recus(TELEPHONE_A)[0]["data"]["tag"] == (
        f"kanban_familial_fait_enfant_{kanban.tickets['e1']}"
    )


async def test_fait_par_un_parent(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA18, CL7 : Parent A passe le ticket d'un enfant en Fait : Parent B seul."""
    await appeler_todo(
        hass,
        "update_item",
        "todo.kanban_maison",
        kanban.utilisateurs["parent_admin"],
        item=kanban.tickets["e1"],
        status="completed",
    )
    await _attendre(hass)
    assert telephones.recus(TELEPHONE_A) == []
    assert len(telephones.recus(TELEPHONE_B)) == 1


async def test_fait_par_deux_enfants(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA20 : deux enfants assignés : « Enfant 1 et Enfant 2 ont fini »."""
    ticket = await kanban.manager.async_creer_ticket(
        "Ranger le salon", "maison", assignes=["enfant_1", "enfant_2"]
    )
    await appeler_action(hass, "move_ticket", ticket_id=ticket.id, statut="fait")
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_A) == [
        (
            "Kanban · Tâche finie",
            "Enfant 1 et Enfant 2 ont fini « Ranger le salon » (+1 étoile chacun).",
        )
    ]


async def test_fait_sans_enfant(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA17 : un ticket de groupe sans enfant assigné passe en Fait : rien."""
    await appeler_action(
        hass, "move_ticket", ticket_id=kanban.tickets["groupe_enfants"], statut="fait"
    )
    await _attendre(hass)
    assert telephones.tous() == []


# ---------------------------------------------------------------------------
# Idées
# ---------------------------------------------------------------------------


async def test_idee_d_un_enfant(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA17 : une idée d'Enfant 2 : les deux parents, lien vers l'idée."""
    client = await kanban.client("enfant_lie")
    resultat = await client.ok("ticket/creer", titre="Aller au parc", projet="maison")
    await _attendre(hass)
    attendu = [("Kanban · Idée à valider", "Enfant 2 propose « Aller au parc ».")]
    assert _messages(telephones, TELEPHONE_A) == attendu
    assert _messages(telephones, TELEPHONE_B) == attendu
    assert telephones.recus(TELEPHONE_B)[0]["data"]["url"] == lien_ticket(
        resultat["ticket"]["id"]
    )


async def test_idee_de_la_tablette(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA20 : la tablette sans enfant choisi : « Nouvelle idée à valider »."""
    client = await kanban.client("tablette")
    await client.ok("ticket/creer", titre="Piscine", projet="vacances")
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_A) == [
        ("Kanban · Idée à valider", "Nouvelle idée à valider : « Piscine ».")
    ]


@pytest.mark.parametrize("nom", ["parent_admin", None])
async def test_idee_d_un_parent_ou_du_systeme(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones, nom: str | None
) -> None:
    """CA17, CL16 : une idée d'un parent ou d'une automatisation : rien."""
    utilisateur = None if nom is None else kanban.utilisateurs[nom]
    await appeler_action(
        hass,
        "create_ticket",
        utilisateur,
        titre="Cabane",
        projet="maison",
        statut="idee",
    )
    await _attendre(hass)
    assert telephones.tous() == []


# ---------------------------------------------------------------------------
# Relance et archivage
# ---------------------------------------------------------------------------


async def test_relance(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA17, CA20 : relance d'un ticket sans parent assigné : tous les parents."""
    manager = kanban.manager
    ident = kanban.tickets["attente"]
    await manager.async_modifier_ticket(
        ident, attente={"motif": "Plombier le 4 décembre", "relance_le": "2026-01-01"}
    )
    await manager.async_relancer_tickets(
        [ident], origine=acteur_systeme().origine(Context())
    )
    await _attendre(hass)
    attendu = [
        (
            "Kanban · Relance",
            "« Réparer le vélo » est à relancer (Plombier le 4 décembre).",
        )
    ]
    assert _messages(telephones, TELEPHONE_A) == attendu
    assert _messages(telephones, TELEPHONE_B) == attendu


async def test_relance_parent_assigne(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA17 : un parent assigné : lui seul ; CL8 : parent archivé : tous les actifs."""
    manager = kanban.manager
    ticket = await manager.async_creer_ticket(
        "Appeler le plombier",
        "maison",
        statut="en_attente",
        assignes=["parent_b"],
        attente={"motif": "Devis", "relance_le": "2026-01-01"},
    )
    await _attendre(hass)
    telephones.vider()
    await manager.async_relancer_tickets(
        [ticket.id], origine=acteur_systeme().origine(Context())
    )
    await _attendre(hass)
    assert telephones.recus(TELEPHONE_A) == []
    assert len(telephones.recus(TELEPHONE_B)) == 1


async def test_archivage_sans_notification(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA17 : un archivage (archive_done) ne notifie personne."""
    await appeler_action(hass, "archive_done", jours=0)
    await _attendre(hass)
    assert telephones.tous() == []


# ---------------------------------------------------------------------------
# CA19 : réglages
# ---------------------------------------------------------------------------


async def test_reglage_famille_coupe(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA19 : un type coupé pour la famille n'est envoyé à personne."""
    await kanban.manager.async_modifier_reglages(notifier_assignation=False)
    await appeler_action(
        hass,
        "assign_ticket",
        ticket_id=kanban.tickets["e1"],
        assignes=["parent_a", "parent_b"],
    )
    await _attendre(hass)
    assert telephones.tous() == []


async def test_preference_d_un_parent(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA19 : Parent A coupe « tâche finie » : Parent B la reçoit seul."""
    client = await kanban.client("parent")
    await client.ok(
        "membre/modifier", membre_id="parent_a", notifications_coupees=["fait_enfant"]
    )
    await appeler_action(
        hass, "move_ticket", ticket_id=kanban.tickets["e1"], statut="fait"
    )
    await _attendre(hass)
    assert telephones.recus(TELEPHONE_A) == []
    assert len(telephones.recus(TELEPHONE_B)) == 1


async def test_valeurs_par_defaut(kanban: Kanban) -> None:
    """CA19 : tout est activé par défaut."""
    reglages = kanban.manager.reglages()
    assert all(
        reglages.notifier(t) for t in ("assignation", "fait_enfant", "idee", "relance")
    )
    assert kanban.manager.membre("parent_a").notifications_coupees == ()


# ---------------------------------------------------------------------------
# CA20 : contenu et envoi
# ---------------------------------------------------------------------------


def test_couper_et_enumerer() -> None:
    """CA20 : titre coupé à 80 caractères, énumération française."""
    assert couper("a" * 80) == "a" * 80
    assert couper("a" * 81) == "a" * 79 + "…"
    assert len(couper("b" * 200)) == 80
    assert TEXTES["fr"].enumerer(["A"]) == "A"
    assert TEXTES["fr"].enumerer(["A", "B", "C"]) == "A, B et C"


async def test_titre_long(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA20 : le titre du ticket est coupé dans le message."""
    titre = "Ranger " + "x" * 150
    await appeler_action(
        hass, "create_ticket", titre=titre, projet="maison", assignes=["parent_a"]
    )
    await _attendre(hass)
    ((_, message),) = _messages(telephones, TELEPHONE_A)
    assert f"« {titre[:79]}… »" in message


async def test_service_en_echec(
    hass: HomeAssistant,
    kanban: Kanban,
    telephones: Telephones,
    caplog: pytest.LogCaptureFixture,
) -> None:
    """CA20 : un service qui lève est journalisé ; l'autre parent reçoit ; écrit."""

    async def casse(_appel: ServiceCall) -> None:
        raise HomeAssistantError("téléphone injoignable")

    hass.services.async_register("notify", "mobile_app_telephone_a", casse)
    await appeler_action(
        hass,
        "assign_ticket",
        ticket_id=kanban.tickets["e1"],
        assignes=["parent_a", "parent_b"],
    )
    await _attendre(hass)
    assert kanban.manager.ticket(kanban.tickets["e1"]).assignes == (
        "parent_a",
        "parent_b",
    )
    assert len(telephones.recus(TELEPHONE_B)) == 1
    assert "notification à notify.mobile_app_telephone_a impossible" in caplog.text
    assert "téléphone injoignable" in caplog.text


async def test_envoi_non_bloquant(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA20 : la commande répond avant l'envoi (tâche de fond)."""
    client = await kanban.client("parent")
    await client.ok("ticket/assigner", **kanban.cible("e1"), assignes=["parent_a"])
    # La réponse est arrivée ; l'envoi part dans une tâche de fond.
    await _attendre(hass)
    assert len(telephones.recus(TELEPHONE_A)) == 1


# ---------------------------------------------------------------------------
# envois_de, fonction pure
# ---------------------------------------------------------------------------


async def test_pur_un_envoi_par_parent_et_ticket(kanban: Kanban) -> None:
    """3.10 : un parent reçoit au plus une notification par ticket et publication."""
    manager = kanban.manager
    ticket = manager.ticket(kanban.tickets["e1"])
    nouveau = type(ticket).from_dict(
        {**ticket.as_dict(), "assignes": ["parent_a", "parent_b"]}
    )
    changement = Changement(
        collection=Collection.TICKET,
        action=Action.MODIFIE,
        id=ticket.id,
        objet=nouveau,
        avant=ticket,
    )
    publication = Publication(
        changements=(changement, changement), origine=acteur_systeme().origine()
    )
    envois = envois_de(manager, publication)
    assert sorted(e.membre.id for e in envois) == ["parent_a", "parent_b"]
    assert {e.type.value for e in envois} == {"assignation"}


# ---------------------------------------------------------------------------
# P3-e : modèles de tâches
# ---------------------------------------------------------------------------


async def test_modele_chacun_avec_un_parent(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """P3-e, CA10 : un modèle « chacun » qui inclut l'auteur et l'autre parent."""
    modele = await kanban.manager.async_creer_modele(
        {"titre": "Ranger son linge", "projet": "maison"},
        "chacun",
        membres=["parent_a", "parent_b"],
    )
    client = await kanban.client("parent_admin")
    await client.ok("modele/appliquer", modele_id=modele.id)
    await _attendre(hass)
    assert telephones.recus(TELEPHONE_A) == []
    assert _messages(telephones, TELEPHONE_B) == [
        (
            "Kanban · Nouvelle tâche",
            "Parent A vous confie « Ranger son linge » (Maison).",
        )
    ]


async def test_modele_groupe_parents(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """P3-e, CA10 : un modèle pour le groupe Parents : « Tâche à prendre »."""
    modele = await kanban.manager.async_creer_modele(
        {"titre": "Payer la cantine", "projet": "ecole", "groupe": "parents"},
        "groupe",
    )
    client = await kanban.client("parent_admin")
    await client.ok("modele/appliquer", modele_id=modele.id)
    await _attendre(hass)
    assert telephones.recus(TELEPHONE_A) == []
    assert _messages(telephones, TELEPHONE_B) == [
        (
            "Kanban · Tâche à prendre",
            "« Payer la cantine » (École) attend quelqu'un du groupe Parents.",
        )
    ]


# ---------------------------------------------------------------------------
# P3-j : retrait d'une carte récurrente dépassée
# ---------------------------------------------------------------------------


async def test_retrait_sans_notification(
    hass: HomeAssistant,
    kanban_poubelles: Kanban,
    telephones: Telephones,
    freezer: Any,
) -> None:
    """CA20, CA23 (P3-j) : rien au retrait ; « À votre tour » pour la suivante, à
    08:00, une fois ; aucune relance de la carte retirée."""
    k = kanban_poubelles
    regle = await creer_regle(
        k.manager,
        regle="FREQ=DAILY",
        apparition="le_jour_meme",
        si_depassee="retirer",
        qui={"mode": "tour_de_role", "membres": ["parent_b"]},
        modele={"titre": "Fermer les volets", "projet": "maison"},
    )
    carte = cartes(k.manager, regle.id)[0]
    await k.manager.async_modifier_ticket(
        carte.id,
        statut="en_attente",
        attente={"motif": "Panne", "relance_le": "2026-12-01"},
    )
    await _attendre(hass)
    telephones.vider()
    travail = hass.data[CLE_TRAVAIL]
    freezer.move_to("2026-12-01T00:00:00+01:00")
    await travail.async_passer(relancer=False, naissances_seules=True)
    await _attendre(hass)
    assert k.manager.ticket(carte.id).retiree is True
    assert telephones.tous() == []
    freezer.move_to("2026-12-01T08:00:00+01:00")
    await travail.async_passer(relancer=True)
    await _attendre(hass)
    (recue,) = [d for _, d in telephones.tous()]
    assert "Fermer les volets" in recue["message"]
    assert recue["title"] == "Kanban · À votre tour"
