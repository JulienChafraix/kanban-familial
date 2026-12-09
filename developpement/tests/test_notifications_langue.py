"""Langue des notifications (lot P3-f) : CA18.

Réglage ``auto`` : la langue du système HA (``hass.config.language``), le
français si elle commence par ``fr``, l'anglais sinon. ``fr`` ou ``en`` forcé
l'emporte. Les textes français sont vérifiés en détail par les tests de P2-b
à P3-e (fixture ``langue_fr``) ; ici, la règle et chaque type en anglais.
"""

from __future__ import annotations

from homeassistant.core import Context, HomeAssistant
import pytest

from custom_components.kanban_familial.droits import acteur_systeme

from .common import appeler_action, cartes, creer_regle, donner_etoiles
from .conftest import TELEPHONE_A, TELEPHONE_B, Kanban, Telephones

E1 = {"au_nom_de": "enfant_1"}


async def _attendre(hass: HomeAssistant) -> None:
    await hass.async_block_till_done(wait_background_tasks=True)


def _messages(telephones: Telephones, service: str) -> list[tuple[str, str]]:
    return [(d["title"], d["message"]) for d in telephones.recus(service)]


async def _langue(
    hass: HomeAssistant, kanban: Kanban, systeme: str, reglage: str
) -> None:
    hass.config.language = systeme
    if reglage != "auto":
        await kanban.manager.async_modifier_reglages(langue=reglage)


FRANCAIS = (
    "Kanban · Nouvelle tâche",
    "Parent B vous confie « Ranger la chambre » (Maison).",
)
ANGLAIS = ("Kanban · New task", "Parent B gives you “Ranger la chambre” (Maison).")


@pytest.mark.parametrize(
    ("systeme", "reglage", "attendu"),
    [
        ("fr", "auto", FRANCAIS),
        ("fr-CA", "auto", FRANCAIS),
        ("en", "auto", ANGLAIS),
        ("de", "auto", ANGLAIS),
        ("en", "fr", FRANCAIS),
        ("fr", "en", ANGLAIS),
    ],
)
async def test_regle_de_langue(
    hass: HomeAssistant,
    kanban: Kanban,
    telephones: Telephones,
    systeme: str,
    reglage: str,
    attendu: tuple[str, str],
) -> None:
    """CA18 : ``auto`` suit le système ; ``fr`` ou ``en`` forcé l'emporte."""
    await _langue(hass, kanban, systeme, reglage)
    client = await kanban.client("parent")
    await client.ok("ticket/assigner", **kanban.cible("e1"), assignes=["parent_a"])
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_A) == [attendu]


async def test_changement_de_reglage_pris_en_compte(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA18 : la langue est relue à chaque publication, sans rechargement."""
    hass.config.language = "fr"
    client = await kanban.client("parent")
    await client.ok("reglages/modifier", langue="en")
    await client.ok("ticket/assigner", **kanban.cible("e1"), assignes=["parent_a"])
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_A) == [ANGLAIS]
    telephones.vider()
    await client.ok("reglages/modifier", langue="auto")
    await client.ok("ticket/assigner", **kanban.cible("e2"), assignes=["parent_a"])
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_A) == [
        (
            "Kanban · Nouvelle tâche",
            "Parent B vous confie « Mettre la table » (Maison).",
        )
    ]


@pytest.mark.parametrize(
    ("nom", "message"),
    [
        (None, "An automation gives you “Ranger la chambre” (Maison)."),
        ("admin", "New task for you: “Ranger la chambre” (Maison)."),
    ],
)
async def test_assignation_systeme_et_admin(
    hass: HomeAssistant,
    kanban: Kanban,
    telephones: Telephones,
    nom: str | None,
    message: str,
) -> None:
    """CA18 : « An automation gives you … », « New task for you: … »."""
    await _langue(hass, kanban, "en", "auto")
    utilisateur = None if nom is None else kanban.utilisateurs[nom]
    await appeler_action(
        hass,
        "assign_ticket",
        utilisateur,
        ticket_id=kanban.tickets["e1"],
        assignes=["parent_a", "parent_b"],
    )
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_A) == [("Kanban · New task", message)]


async def test_ticket_de_groupe(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA18 : « Kanban · Task up for grabs »."""
    await _langue(hass, kanban, "de", "auto")
    client = await kanban.client("parent_admin")
    await client.ok(
        "ticket/creer", titre="Payer la cantine", projet="ecole", groupe="parents"
    )
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_B) == [
        (
            "Kanban · Task up for grabs",
            "“Payer la cantine” (École) is waiting for someone from the Parents group.",
        )
    ]


async def test_fait_un_enfant_et_deux(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA18 : « (+1 star) » et « (+1 star each) »."""
    await _langue(hass, kanban, "en", "auto")
    tablette = await kanban.client("tablette")
    await tablette.ok("ticket/deplacer", **kanban.cible("e1"), statut="fait", **E1)
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_A) == [
        ("Kanban · Task done", "Enfant 1 finished “Ranger la chambre” (+1 star).")
    ]
    telephones.vider()
    ticket = await kanban.manager.async_creer_ticket(
        "Ranger le salon", "maison", assignes=["enfant_1", "enfant_2"]
    )
    await appeler_action(hass, "move_ticket", ticket_id=ticket.id, statut="fait")
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_A) == [
        (
            "Kanban · Task done",
            "Enfant 1 and Enfant 2 finished “Ranger le salon” (+1 star each).",
        )
    ]


async def test_idees(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA18 : « Kanban · Idea to approve », d'un enfant puis de la tablette."""
    await _langue(hass, kanban, "en", "auto")
    enfant = await kanban.client("enfant_lie")
    await enfant.ok("ticket/creer", titre="Aller au parc", projet="maison")
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_A) == [
        ("Kanban · Idea to approve", "Enfant 2 suggests “Aller au parc”.")
    ]
    telephones.vider()
    tablette = await kanban.client("tablette")
    await tablette.ok("ticket/creer", titre="Piscine", projet="vacances")
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_A) == [
        ("Kanban · Idea to approve", "New idea to approve: “Piscine”.")
    ]


@pytest.mark.parametrize(
    ("prix", "reserve"), [(5, "5 stars set aside"), (1, "1 star set aside")]
)
async def test_envie(
    hass: HomeAssistant,
    kanban: Kanban,
    telephones: Telephones,
    prix: int,
    reserve: str,
) -> None:
    """CA18 : « Kanban · Wish to approve », avec les étoiles mises de côté."""
    await _langue(hass, kanban, "en", "auto")
    await kanban.manager.async_modifier_reglages(prix_envie=prix)
    await donner_etoiles(kanban.manager, "enfant_2", 5)
    client = await kanban.client("enfant_lie")
    await client.ok(
        "envie/proposer",
        titre="Choisir le film du vendredi",
        picto="🎬",
        projet="quotidien",
    )
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_A) == [
        (
            "Kanban · Wish to approve",
            f"Enfant 2 wants “Choisir le film du vendredi” ({reserve}).",
        )
    ]


async def test_relance(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA18 : « Kanban · Follow-up »."""
    await _langue(hass, kanban, "en", "auto")
    manager = kanban.manager
    ident = kanban.tickets["attente"]
    await manager.async_modifier_ticket(
        ident, attente={"motif": "Plombier le 4 décembre", "relance_le": "2026-01-01"}
    )
    await manager.async_relancer_tickets(
        [ident], origine=acteur_systeme().origine(Context())
    )
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_A) == [
        (
            "Kanban · Follow-up",
            "“Réparer le vélo” needs a follow-up (Plombier le 4 décembre).",
        )
    ]


async def test_a_votre_tour(
    hass: HomeAssistant, kanban_poubelles: Kanban, telephones: Telephones
) -> None:
    """CA18 : « Kanban · Your turn », « for Thu 3 Dec »."""
    kanban = kanban_poubelles
    await _langue(hass, kanban, "en", "auto")
    manager = kanban.manager
    regle = await creer_regle(
        manager,
        qui={"mode": "tour_de_role", "membres": ["enfant_1", "parent_b"]},
        modele={"titre": "Arroser", "projet": "maison", "heure": "20:00"},
    )
    await _attendre(hass)
    telephones.vider()
    carte = cartes(manager, regle.id)[0]
    tablette = await kanban.client("tablette")
    await tablette.ok(
        "ticket/deplacer",
        ticket_id=carte.id,
        version=carte.version,
        statut="fait",
        **E1,
    )
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_B) == [
        ("Kanban · Task done", "Enfant 1 finished “Arroser” (+1 star)."),
        ("Kanban · Your turn", "“Arroser” (Maison), for Thu 3 Dec"),
    ]


@pytest.mark.parametrize(
    ("systeme", "reglage", "attendu"),
    [
        (
            "fr",
            "auto",
            "Les notifications du Kanban arrivent bien sur ce téléphone.",
        ),
        ("de", "auto", "Kanban notifications reach this phone."),
        ("fr", "en", "Kanban notifications reach this phone."),
        (
            "en",
            "fr",
            "Les notifications du Kanban arrivent bien sur ce téléphone.",
        ),
    ],
)
async def test_notification_de_test(
    hass: HomeAssistant,
    kanban: Kanban,
    telephones: Telephones,
    systeme: str,
    reglage: str,
    attendu: str,
) -> None:
    """CA18 : la notification de test suit la même règle."""
    await _langue(hass, kanban, systeme, reglage)
    client = await kanban.client("parent")
    await client.ok("notifications/tester", membre_id="parent_a")
    assert _messages(telephones, TELEPHONE_A) == [("Kanban · Test", attendu)]
