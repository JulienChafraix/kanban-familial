"""Notifications « à vérifier » (lot P3-g, 4.8) : CA19, CA21, CA26.

Parent A reçoit sur ``notify.mobile_app_telephone_a``, Parent B sur
``notify.mobile_app_telephone_b`` (fixture ``telephones``). Enfant 2 a un
compte lié ; il est soumis à vérification.
"""

from __future__ import annotations

import logging
from typing import Any

from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import entity_registry as er
import pytest
from pytest_homeassistant.common import async_mock_service

from custom_components.kanban_familial import notifications
from custom_components.kanban_familial.const import (
    CHEMIN_A_VERIFIER,
    PREFIXE_ACTION_NOTIF,
    TypeNotification,
)
from custom_components.kanban_familial.diffusion import CLE_DIFFUSION, Diffusion
from custom_components.kanban_familial.notifications import (
    Cible,
    Effacement,
    action_valider,
    async_effacer,
    lire_action_valider,
    tag_notification,
)

from .common import origine_enfant, soumettre
from .conftest import TELEPHONE_A, TELEPHONE_B, Kanban, Telephones, installer_telephone

pytestmark = pytest.mark.usefixtures("langue_fr")

TITRE_FR = "Kanban · À vérifier"
MESSAGE_FR = "Enfant 2 a fini « Mettre la table » : à vérifier."


async def _attendre(hass: HomeAssistant) -> None:
    await hass.async_block_till_done(wait_background_tasks=True)


def _messages(telephones: Telephones, service: str) -> list[tuple[str, str]]:
    return [(d["title"], d["message"]) for d in telephones.recus(service)]


async def _finir_e2(kanban: Kanban) -> dict[str, Any]:
    """Enfant 2, soumis, finit « Mettre la table » avec son compte."""
    await soumettre(kanban.manager, "enfant_2")
    client = await kanban.client("enfant_lie")
    resultat = await client.ok("ticket/deplacer", **kanban.cible("e2"), statut="fait")
    return resultat["ticket"]


def _donnees_attendues(ticket: dict[str, Any], valider: str, pas_encore: str) -> dict:
    ident = ticket["id"]
    jeton = ticket["verification"]["id"]
    return {
        "url": CHEMIN_A_VERIFIER,
        "clickAction": CHEMIN_A_VERIFIER,
        "tag": f"kanban_familial_verification_{ident}",
        "group": "kanban_familial",
        "actions": [
            {
                "action": f"{PREFIXE_ACTION_NOTIF}{ident}_{jeton}",
                "title": valider,
                "authenticationRequired": True,
            },
            {
                "action": "URI",
                "title": pas_encore,
                "uri": f"{CHEMIN_A_VERIFIER}/{ident}",
            },
        ],
    }


# ---------------------------------------------------------------------------
# Envoi (CA19, CA26)
# ---------------------------------------------------------------------------


async def test_a_verifier_remplace_tache_finie(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA19 : chaque parent reçoit « À vérifier », deux boutons, lien vers la liste."""
    ticket = await _finir_e2(kanban)
    await _attendre(hass)
    attendu = {
        "title": TITRE_FR,
        "message": MESSAGE_FR,
        "data": _donnees_attendues(ticket, "Valider", "Pas encore"),
    }
    assert telephones.recus(TELEPHONE_A) == [attendu]
    assert telephones.recus(TELEPHONE_B) == [attendu]


async def test_en_anglais(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA26 : réglage English : titre, message et boutons en anglais."""
    await kanban.manager.async_modifier_reglages(langue="en")
    ticket = await _finir_e2(kanban)
    await _attendre(hass)
    (recu,) = telephones.recus(TELEPHONE_A)
    assert recu["title"] == "Kanban · To check"
    assert recu["message"] == "Enfant 2 finished “Mettre la table”: to check."
    assert recu["data"] == _donnees_attendues(ticket, "Approve", "Not yet")


async def test_parent_qui_a_coupe_recoit_tache_finie(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA19 : Parent A a coupé « à vérifier » : il reçoit « Tâche finie », sans bouton."""
    await kanban.manager.async_modifier_membre(
        "parent_a", notifications_coupees=["verification"]
    )
    await _finir_e2(kanban)
    await _attendre(hass)
    (recu,) = telephones.recus(TELEPHONE_A)
    assert (recu["title"], recu["message"]) == (
        "Kanban · Tâche finie",
        "Enfant 2 a fini « Mettre la table ».",
    )
    assert "actions" not in recu["data"]
    assert _messages(telephones, TELEPHONE_B) == [(TITRE_FR, MESSAGE_FR)]


async def test_reglage_famille_coupe(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA19 : ``notifier_verification`` faux : « Tâche finie » pour tous."""
    await kanban.manager.async_modifier_reglages(notifier_verification=False)
    await _finir_e2(kanban)
    await _attendre(hass)
    attendu = [("Kanban · Tâche finie", "Enfant 2 a fini « Mettre la table ».")]
    assert _messages(telephones, TELEPHONE_A) == attendu
    assert _messages(telephones, TELEPHONE_B) == attendu


async def test_cas_mixte(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA19 : deux enfants, un seul soumis : la phrase nomme le retenu et le gagnant."""
    manager = kanban.manager
    await soumettre(manager, "enfant_1")
    ticket = await manager.async_creer_ticket(
        "Ranger le garage", "maison", assignes=["enfant_1", "enfant_2"]
    )
    await manager.async_modifier_ticket(
        ticket.id, statut="fait", origine=origine_enfant("enfant_1")
    )
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_A) == [
        (
            TITRE_FR,
            "Enfant 1 et Enfant 2 ont fini « Ranger le garage » : à vérifier "
            "pour Enfant 1 (+1 étoile pour Enfant 2).",
        )
    ]


async def test_parent_qui_prete_son_telephone(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA15, CA19 : Parent B en mode enfants n'est pas l'auteur : il est prévenu."""
    await soumettre(kanban.manager, "enfant_2")
    client = await kanban.client("parent")
    await client.ok(
        "ticket/deplacer", **kanban.cible("e2"), statut="fait", mode_enfants=True
    )
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_B) == [(TITRE_FR, MESSAGE_FR)]
    assert _messages(telephones, TELEPHONE_A) == [(TITRE_FR, MESSAGE_FR)]


async def test_cible_entite_sans_bouton(hass: HomeAssistant, kanban: Kanban) -> None:
    """Repli sur l'entité notify : ni lien ni bouton (``send_message``)."""
    entree, _tracker, _ = await installer_telephone(
        hass,
        "Telephone A",
        kanban.utilisateurs["parent_admin"].id,
        "appareil_a",
        service=False,
    )
    entite = er.async_get(hass).async_get_or_create(
        "notify", "mobile_app", "appareil_a", config_entry=entree
    )
    envoyes = async_mock_service(hass, "notify", "send_message")
    await _finir_e2(kanban)
    await _attendre(hass)
    assert [dict(a.data) for a in envoyes] == [
        {"entity_id": entite.entity_id, "title": TITRE_FR, "message": MESSAGE_FR}
    ]


# ---------------------------------------------------------------------------
# Effacement (CA21)
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("decision", ["valider", "pas_encore"])
async def test_effacee_apres_la_decision(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones, decision: str
) -> None:
    """CA21 : la décision d'un parent efface la notification chez les deux."""
    ticket = await _finir_e2(kanban)
    await _attendre(hass)
    telephones.vider()
    parent = await kanban.client("parent_admin")
    await parent.ok("ticket/verifier", **kanban.cible("e2"), decision=decision)
    await _attendre(hass)
    efface = {
        "message": "clear_notification",
        "data": {"tag": f"kanban_familial_verification_{ticket['id']}"},
    }
    assert telephones.recus(TELEPHONE_A) == [efface]
    assert telephones.recus(TELEPHONE_B) == [efface]


async def test_effacee_a_l_abandon(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA21 : un parent sort le ticket de Fait : l'attente s'abandonne, effacée."""
    await _finir_e2(kanban)
    await _attendre(hass)
    telephones.vider()
    await kanban.manager.async_modifier_ticket(kanban.tickets["e2"], statut="a_faire")
    await _attendre(hass)
    assert [d["message"] for d in telephones.recus(TELEPHONE_A)] == [
        "clear_notification"
    ]


async def test_rien_a_effacer_sans_attente(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """Un ticket ordinaire qui bouge n'efface rien."""
    await kanban.manager.async_modifier_ticket(kanban.tickets["e1"], statut="en_cours")
    await _attendre(hass)
    assert telephones.tous() == []


async def test_effacement_erreur_et_entite(
    hass: HomeAssistant,
    kanban: Kanban,
    monkeypatch: pytest.MonkeyPatch,
    caplog: pytest.LogCaptureFixture,
) -> None:
    """Une entité est sautée ; un service qui lève est journalisé, les autres suivent."""

    async def _boum(_appel: ServiceCall) -> None:
        raise HomeAssistantError("hors ligne")

    hass.services.async_register("notify", "mobile_app_boum", _boum)
    recus = async_mock_service(hass, "notify", "mobile_app_ok")
    cibles = [
        Cible(entity_id="notify.telephone"),
        Cible(service="notify.mobile_app_boum"),
        Cible(service="notify.mobile_app_ok"),
    ]
    monkeypatch.setattr(notifications, "_iter_cibles", lambda _h, _m: iter(cibles))
    membre = kanban.manager.membre("parent_a")
    with caplog.at_level(logging.WARNING):
        erreurs = await async_effacer(
            hass, [Effacement(membre=membre, tag="kanban_familial_x")], None
        )
    assert [c.nom for c, _ in erreurs] == ["notify.mobile_app_boum"]
    assert "effacement de notification sur notify.mobile_app_boum" in caplog.text
    assert [dict(a.data) for a in recus] == [
        {"message": "clear_notification", "data": {"tag": "kanban_familial_x"}}
    ]


async def test_effacement_saute_une_attente_revenue(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """Relecture P3-g (M3) : course entre l'effacement et une attente neuve.

    La tâche de fond qui efface la notification d'une attente tranchée passe
    alors que le ticket attend de nouveau (même ``tag``) : elle saute
    l'effacement, la notification neuve reste. Un ticket qui n'attend plus,
    ou disparu, est effacé comme avant.
    """
    ticket = await _finir_e2(kanban)
    await _attendre(hass)
    telephones.vider()
    diffusion: Diffusion = hass.data[CLE_DIFFUSION]
    parent_a = kanban.manager.membre("parent_a")
    tag = tag_notification(TypeNotification.VERIFICATION, ticket["id"])
    await diffusion._async_notifier(
        [], [Effacement(membre=parent_a, tag=tag, ticket_id=ticket["id"])], None
    )
    assert telephones.recus(TELEPHONE_A) == []
    await diffusion._async_notifier(
        [],
        [Effacement(membre=parent_a, tag="kanban_familial_x", ticket_id="absent")],
        None,
    )
    assert [d["message"] for d in telephones.recus(TELEPHONE_A)] == [
        "clear_notification"
    ]


async def test_effacements_portent_le_ticket(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """Relecture P3-g (M3) : chaque effacement nomme son ticket."""
    ticket = await _finir_e2(kanban)
    await _attendre(hass)
    vus: list[list[Effacement]] = []
    reel = notifications.effacements_de

    def _espion(manager: Any, publication: Any) -> list[Effacement]:
        resultat = reel(manager, publication)
        vus.append(resultat)
        return resultat

    with pytest.MonkeyPatch.context() as patch:
        patch.setattr(
            "custom_components.kanban_familial.diffusion.effacements_de", _espion
        )
        parent = await kanban.client("parent_admin")
        await parent.ok("ticket/verifier", **kanban.cible("e2"), decision="valider")
        await _attendre(hass)
    effaces = [e for lot in vus for e in lot]
    assert effaces
    assert {e.ticket_id for e in effaces} == {ticket["id"]}


# ---------------------------------------------------------------------------
# Identifiant du bouton Valider
# ---------------------------------------------------------------------------


def test_action_aller_retour() -> None:
    """Le jeton est la dernière partie ; l'identifiant du ticket peut avoir des ``_``."""
    action = action_valider("ticket_avec_tirets", "abc123")
    assert action == "KANBAN_FAMILIAL_VALIDER_ticket_avec_tirets_abc123"
    assert lire_action_valider(action) == ("ticket_avec_tirets", "abc123")
    assert tag_notification(TypeNotification.VERIFICATION, "t1") == (
        "kanban_familial_verification_t1"
    )


@pytest.mark.parametrize(
    "action",
    [
        None,
        42,
        "AUTRE_APPLI_t1_j1",
        "KANBAN_FAMILIAL_VALIDER_",
        "KANBAN_FAMILIAL_VALIDER_sansjeton",
        "KANBAN_FAMILIAL_VALIDER_t1_",
        "KANBAN_FAMILIAL_VALIDER__j1",
    ],
)
def test_action_mal_formee(action: Any) -> None:
    """Autre appli, préfixe seul, ticket ou jeton manquant : None."""
    assert lire_action_valider(action) is None
