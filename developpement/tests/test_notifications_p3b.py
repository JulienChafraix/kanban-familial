"""Notifications du lot P3-b (3.6) : envie à valider, étoile gagnée, CA14."""

from __future__ import annotations

from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial.notifications import lien_ticket

from .common import donner_etoiles
from .conftest import TELEPHONE_A, TELEPHONE_B, Kanban, Telephones

# Lot P3-f : textes français (système HA en français, réglage « auto »).
pytestmark = pytest.mark.usefixtures("langue_fr")

ENVIE = {"titre": "Choisir le film du vendredi", "picto": "🎬", "projet": "quotidien"}
TITRE_ENVIE = "Kanban · Envie à valider"
MESSAGE_ENVIE = (
    "Enfant 2 a envie de « Choisir le film du vendredi » (5 étoiles mises de côté)."
)


async def _attendre(hass: HomeAssistant) -> None:
    await hass.async_block_till_done(wait_background_tasks=True)


def _messages(telephones: Telephones, service: str) -> list[tuple[str, str]]:
    return [(d["title"], d["message"]) for d in telephones.recus(service)]


async def _proposer(kanban: Kanban) -> dict:
    await donner_etoiles(kanban.manager, "enfant_2", 5)
    client = await kanban.client("enfant_lie")
    return await client.ok("envie/proposer", **ENVIE)


# ---------------------------------------------------------------------------
# Envie à valider
# ---------------------------------------------------------------------------


async def test_envie_a_valider(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA14 : titre, message avec le prix, lien vers l'envie, type idee."""
    resultat = await _proposer(kanban)
    await _attendre(hass)
    attendu = [(TITRE_ENVIE, MESSAGE_ENVIE)]
    assert _messages(telephones, TELEPHONE_A) == attendu
    assert _messages(telephones, TELEPHONE_B) == attendu
    donnees = telephones.recus(TELEPHONE_A)[0]["data"]
    ident = resultat["ticket"]["id"]
    assert donnees["url"] == lien_ticket(ident)
    assert donnees["tag"] == f"kanban_familial_idee_{ident}"


async def test_envie_une_etoile(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA14 : « 1 étoile mise de côté » au singulier."""
    await kanban.manager.async_modifier_reglages(prix_envie=1)
    await _proposer(kanban)
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_A) == [
        (
            TITRE_ENVIE,
            "Enfant 2 a envie de « Choisir le film du vendredi » "
            "(1 étoile mise de côté).",
        )
    ]


async def test_envie_reglage_idee_coupe(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA14 : réglage « idée » coupé pour la famille : aucune notification."""
    await kanban.manager.async_modifier_reglages(notifier_idee=False)
    await _proposer(kanban)
    await _attendre(hass)
    assert telephones.tous() == []


async def test_envie_preference_d_un_parent(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA14 : Parent B a coupé les idées : Parent A seul la reçoit."""
    await kanban.manager.async_modifier_membre(
        "parent_b", notifications_coupees=["idee"]
    )
    await _proposer(kanban)
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_A) == [(TITRE_ENVIE, MESSAGE_ENVIE)]
    assert telephones.recus(TELEPHONE_B) == []


async def test_envie_parents_actifs_seulement(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA14 : parents actifs seulement : un parent archivé ne la reçoit pas."""
    await kanban.manager.async_archiver_membre("parent_b")
    await _proposer(kanban)
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_A) == [(TITRE_ENVIE, MESSAGE_ENVIE)]
    assert telephones.recus(TELEPHONE_B) == []


async def test_idee_ordinaire_inchangee(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA14 : une idée ordinaire garde « Idée à valider »."""
    client = await kanban.client("enfant_lie")
    await client.ok("ticket/creer", titre="Jouer", projet="quotidien", picto="🎲")
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_A) == [
        ("Kanban · Idée à valider", "Enfant 2 propose « Jouer ».")
    ]


# ---------------------------------------------------------------------------
# Tâche finie, avec ou sans étoile
# ---------------------------------------------------------------------------


async def test_tache_finie_avec_etoile(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA14 : un coup de main fini : « (+1 étoile) »."""
    client = await kanban.client("enfant_lie")
    await client.ok("ticket/deplacer", **kanban.cible("e2"), statut="fait")
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_A) == [
        ("Kanban · Tâche finie", "Enfant 2 a fini « Mettre la table » (+1 étoile).")
    ]


async def test_tache_finie_obligatoire_sans_etoile(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA14 : une tâche obligatoire finie : pas d'étoile annoncée."""
    ticket = await kanban.manager.async_creer_ticket(
        "Devoirs", "ecole", assignes=["enfant_2"]
    )
    client = await kanban.client("enfant_lie")
    await client.ok(
        "ticket/deplacer", ticket_id=ticket.id, version=ticket.version, statut="fait"
    )
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_A) == [
        ("Kanban · Tâche finie", "Enfant 2 a fini « Devoirs ».")
    ]


async def test_tache_refaite_au_plancher_sans_etoile(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA14 : un ticket refait sans nouvelle étoile (retrait au plancher) ne
    l'annonce pas."""
    manager = kanban.manager
    e2 = kanban.tickets["e2"]
    await manager.async_modifier_ticket(e2, statut="fait")
    await manager.async_corriger_etoiles("enfant_2", -1, par="parent_a")
    await manager.async_modifier_ticket(e2, statut="en_cours")
    await _attendre(hass)
    telephones.vider()
    client = await kanban.client("enfant_lie")
    await client.ok("ticket/deplacer", **kanban.cible("e2"), statut="fait")
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_A) == [
        ("Kanban · Tâche finie", "Enfant 2 a fini « Mettre la table ».")
    ]


async def test_deux_enfants_un_seul_recompense(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA14 : à deux, si un seul gagne une étoile, il est nommé."""
    manager = kanban.manager
    ticket = await manager.async_creer_ticket(
        "Ranger le salon", "maison", assignes=["enfant_1", "enfant_2"]
    )
    # Enfant 1 a déjà été crédité sur ce ticket (puis retrait au plancher).
    await manager.async_modifier_ticket(ticket.id, statut="fait")
    await manager.async_corriger_etoiles("enfant_1", -1, par="parent_a")
    await manager.async_modifier_ticket(ticket.id, assignes=["enfant_2"])
    await manager.async_modifier_ticket(
        ticket.id, assignes=["enfant_1", "enfant_2"], statut="en_cours"
    )
    await _attendre(hass)
    telephones.vider()
    client = await kanban.client("tablette")
    version = manager.ticket(ticket.id).version
    await client.ok(
        "ticket/deplacer",
        ticket_id=ticket.id,
        version=version,
        statut="fait",
        au_nom_de="enfant_2",
    )
    await _attendre(hass)
    assert _messages(telephones, TELEPHONE_A) == [
        (
            "Kanban · Tâche finie",
            "Enfant 1 et Enfant 2 ont fini « Ranger le salon » (+1 étoile pour Enfant 2).",
        )
    ]


async def test_changement_de_limite_sans_notification(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA20 (P3-k) : un changement « etoiles » sans mouvement ne notifie personne."""
    parent = await kanban.client("parent")
    recus: list[str] = []
    kanban.manager.ecouter(
        lambda lot: recus.extend(c.collection for c in lot.changements)
    )
    await parent.ok("reglages/modifier", limite_envies_jour=1)
    await parent.ok("membre/modifier", membre_id="enfant_2", limite_envies_jour=2)
    await _attendre(hass)
    assert "etoiles" in recus
    assert _messages(telephones, TELEPHONE_A) == []
    assert _messages(telephones, TELEPHONE_B) == []
