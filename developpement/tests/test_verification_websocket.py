"""API WebSocket du lot P3-g : ``ticket/verifier``, ``mode_enfants`` (CA1, CA9,
CA10, CA14, CA15).

Comptes du jeu de test (``conftest.kanban``) : Parent A (lié, admin),
Parent B (lié), la tablette (écran partagé), un admin non lié, un invité,
Enfant 2 (compte lié). Enfant 1 et Enfant 2 sont soumis à vérification.
"""

from __future__ import annotations

from typing import Any

import pytest

from custom_components.kanban_familial.droits import MSG_VERIFIER
from custom_components.kanban_familial.manager import MSG_PLUS_EN_ATTENTE

from .common import appeler_action, appeler_todo, disponible, soumettre
from .conftest import Kanban

E1 = {"au_nom_de": "enfant_1"}


@pytest.fixture
async def soumis(kanban: Kanban) -> Kanban:
    """Enfant 1 et Enfant 2 soumis à vérification."""
    await soumettre(kanban.manager, "enfant_1")
    await soumettre(kanban.manager, "enfant_2")
    return kanban


async def _finir_sur_tablette(k: Kanban, nom: str = "e1") -> dict[str, Any]:
    tablette = await k.client("tablette")
    resultat = await tablette.ok(
        "ticket/deplacer", **k.cible(nom), statut="fait", mode_enfants=True, **E1
    )
    return resultat["ticket"]


# ---------------------------------------------------------------------------
# Passage en Fait (CA4, CA5, CA15)
# ---------------------------------------------------------------------------


async def test_tablette_met_en_attente(soumis: Kanban) -> None:
    """CA4 : la tablette au nom d'Enfant 1 : l'étoile attend."""
    ticket = await _finir_sur_tablette(soumis)
    assert ticket["verification"]["etat"] == "a_verifier"
    assert ticket["verification"]["enfants"] == ["enfant_1"]
    assert set(ticket["verification"]) == {"etat", "id", "enfants", "depuis"}
    assert disponible(soumis.manager, "enfant_1") == 0


async def test_enfant_lie_met_en_attente(soumis: Kanban) -> None:
    """CA4 : Enfant 2, avec son compte, sans drapeau : l'étoile attend."""
    enfant = await soumis.client("enfant_lie")
    resultat = await enfant.ok("ticket/deplacer", **soumis.cible("e2"), statut="fait")
    assert resultat["ticket"]["verification"]["enfants"] == ["enfant_2"]


async def test_enfant_lie_coche_l_element_todo(soumis: Kanban) -> None:
    """Relecture P3-g (M1) : Enfant 2 coche son élément ``todo`` : l'étoile attend."""
    await appeler_todo(
        soumis.hass,
        "update_item",
        "todo.kanban_maison",
        soumis.utilisateurs["enfant_lie"],
        item=soumis.tickets["e2"],
        status="completed",
    )
    ticket = soumis.manager.ticket(soumis.tickets["e2"])
    assert ticket.statut == "fait"
    assert ticket.verification is not None and ticket.verification.a_verifier
    assert list(ticket.verification.enfants) == ["enfant_2"]
    assert disponible(soumis.manager, "enfant_2") == 0


async def test_enfant_lie_action_move_ticket(soumis: Kanban) -> None:
    """Relecture P3-g (M1) : Enfant 2 passe son ticket dans Fait par l'action
    ``move_ticket`` : l'étoile attend."""
    await appeler_action(
        soumis.hass,
        "move_ticket",
        soumis.utilisateurs["enfant_lie"],
        ticket_id=soumis.tickets["e2"],
        statut="fait",
    )
    ticket = soumis.manager.ticket(soumis.tickets["e2"])
    assert ticket.statut == "fait"
    assert ticket.verification is not None and ticket.verification.a_verifier
    assert list(ticket.verification.enfants) == ["enfant_2"]
    assert disponible(soumis.manager, "enfant_2") == 0


async def test_parent_donne_l_etoile(soumis: Kanban) -> None:
    """CA5 : Parent A, sans drapeau : étoile tout de suite."""
    parent = await soumis.client("parent_admin")
    resultat = await parent.ok("ticket/deplacer", **soumis.cible("e1"), statut="fait")
    assert resultat["ticket"]["verification"] is None
    assert disponible(soumis.manager, "enfant_1") == 1


async def test_parent_en_mode_enfants(soumis: Kanban) -> None:
    """CA15 : le drapeau d'un parent (téléphone prêté) retient l'étoile."""
    parent = await soumis.client("parent")
    resultat = await parent.ok(
        "ticket/deplacer", **soumis.cible("e1"), statut="fait", mode_enfants=True
    )
    assert resultat["ticket"]["verification"]["etat"] == "a_verifier"
    assert disponible(soumis.manager, "enfant_1") == 0


async def test_mode_enfants_faux_ou_absent(soumis: Kanban) -> None:
    """CA15 : drapeau faux = absent ; non booléen : invalid_format."""
    parent = await soumis.client("parent_admin")
    erreur = await parent.erreur(
        "ticket/deplacer", **soumis.cible("e1"), statut="fait", mode_enfants="oui"
    )
    assert erreur["code"] == "invalid_format"
    assert erreur["champs"] == ["mode_enfants"]
    resultat = await parent.ok(
        "ticket/deplacer", **soumis.cible("e1"), statut="fait", mode_enfants=False
    )
    assert resultat["ticket"]["verification"] is None


async def test_drapeau_ne_donne_aucun_droit(soumis: Kanban) -> None:
    """CA15 : le drapeau ne permet pas à un enfant de déplacer le ticket d'un autre."""
    enfant = await soumis.client("enfant_lie")
    erreur = await enfant.erreur(
        "ticket/deplacer", **soumis.cible("e1"), statut="fait", mode_enfants=True
    )
    assert erreur["code"] == "unauthorized"


# ---------------------------------------------------------------------------
# ticket/verifier (CA9, CA10)
# ---------------------------------------------------------------------------


async def test_valider(soumis: Kanban) -> None:
    """CA9 : réponse avec le ticket et les gagnants ; l'abonné reçoit la mise à jour."""
    await _finir_sur_tablette(soumis)
    parent = await soumis.client("parent")
    abonnement, instantane = await parent.abonner()
    ticket = next(t for t in instantane["tickets"] if t["id"] == soumis.tickets["e1"])
    assert ticket["verification"]["etat"] == "a_verifier"
    resultat = await parent.ok(
        "ticket/verifier", **soumis.cible("e1"), decision="valider"
    )
    assert resultat["gagnants"] == ["enfant_1"]
    assert resultat["ticket"]["verification"] is None
    assert resultat["ticket"]["statut"] == "fait"
    evenement = await parent.evenement(abonnement)
    collections = [c["collection"] for c in evenement["changements"]]
    assert "ticket" in collections
    assert disponible(soumis.manager, "enfant_1") == 1
    # Une seconde validation : conflict, « n'attend plus ».
    erreur = await parent.erreur(
        "ticket/verifier", **soumis.cible("e1"), decision="valider"
    )
    assert (erreur["code"], erreur["message"]) == ("conflict", MSG_PLUS_EN_ATTENTE)


async def test_pas_encore_avec_mot(soumis: Kanban) -> None:
    """CA10 : « Pas encore » renvoie dans À faire, avec le mot et l'auteur."""
    await _finir_sur_tablette(soumis)
    parent = await soumis.client("parent_admin")
    resultat = await parent.ok(
        "ticket/verifier",
        **soumis.cible("e1"),
        decision="pas_encore",
        mot="Il manque les verres",
    )
    ticket = resultat["ticket"]
    assert resultat["gagnants"] == []
    assert ticket["statut"] == "a_faire"
    assert ticket["verification"]["etat"] == "refusee"
    assert ticket["verification"]["par"] == "parent_a"
    assert ticket["verification"]["mot"] == "Il manque les verres"
    assert set(ticket["verification"]) == {"etat", "par", "le", "mot"}


async def test_mot_null_permis(soumis: Kanban) -> None:
    """``mot`` nul : comme absent."""
    await _finir_sur_tablette(soumis)
    parent = await soumis.client("parent_admin")
    resultat = await parent.ok(
        "ticket/verifier", **soumis.cible("e1"), decision="pas_encore", mot=None
    )
    assert resultat["ticket"]["verification"]["mot"] is None


@pytest.mark.parametrize(
    ("champs", "champ"),
    [
        ({"decision": "valider", "mot": "Bravo"}, "mot"),
        ({"decision": "pas_encore", "mot": "x" * 201}, "mot"),
        ({"decision": "peut_etre"}, "decision"),
        ({"decision": "pas_encore", "mot": 3}, "mot"),
    ],
)
async def test_schema(soumis: Kanban, champs: dict[str, Any], champ: str) -> None:
    """Mot avec « valider », mot trop long, décision inconnue : invalid_format."""
    await _finir_sur_tablette(soumis)
    parent = await soumis.client("parent_admin")
    erreur = await parent.erreur("ticket/verifier", **soumis.cible("e1"), **champs)
    assert erreur["code"] == "invalid_format"
    assert erreur["champs"] == [champ]
    assert soumis.manager.ticket(soumis.tickets["e1"]).verification is not None


async def test_version_et_introuvable(soumis: Kanban) -> None:
    """Version périmée : version_conflict ; ticket inconnu : not_found ; sans
    attente : conflict."""
    await _finir_sur_tablette(soumis)
    parent = await soumis.client("parent_admin")
    erreur = await parent.erreur(
        "ticket/verifier",
        ticket_id=soumis.tickets["e1"],
        version=1,
        decision="valider",
    )
    assert erreur["code"] == "version_conflict"
    erreur = await parent.erreur(
        "ticket/verifier", ticket_id="inconnu", version=1, decision="valider"
    )
    assert erreur["code"] == "not_found"
    erreur = await parent.erreur(
        "ticket/verifier", **soumis.cible("e2"), decision="valider"
    )
    assert erreur["code"] == "conflict"


async def test_etoiles_en_pause(soumis: Kanban) -> None:
    """CA11 : en pause, valider répond conflict ; « Pas encore » reste possible."""
    await _finir_sur_tablette(soumis)
    parent = await soumis.client("parent_admin")
    await parent.ok("reglages/modifier", etoiles_actives=False)
    erreur = await parent.erreur(
        "ticket/verifier", **soumis.cible("e1"), decision="valider"
    )
    assert erreur["code"] == "conflict"
    await parent.ok("ticket/verifier", **soumis.cible("e1"), decision="pas_encore")


# ---------------------------------------------------------------------------
# Droits (CA14)
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("compte", "extra", "message"),
    [
        ("enfant_lie", {}, MSG_VERIFIER),
        ("tablette", {}, MSG_VERIFIER),
        ("tablette", E1, MSG_VERIFIER),
        ("invite", {}, None),
        ("supervisor", {}, None),
    ],
)
async def test_refus(
    soumis: Kanban, compte: str, extra: dict[str, Any], message: str | None
) -> None:
    """CA14 : enfant, tablette (avec ou sans enfant choisi), lecteurs : unauthorized."""
    await _finir_sur_tablette(soumis)
    client = await soumis.client(compte)
    erreur = await client.erreur(
        "ticket/verifier", **soumis.cible("e1"), decision="valider", **extra
    )
    assert erreur["code"] == "unauthorized"
    if message is not None:
        assert erreur["message"] == message
    assert soumis.manager.ticket(soumis.tickets["e1"]).verification is not None


async def test_admin_non_lie_valide(soumis: Kanban) -> None:
    """CA14 : un administrateur HA non lié a les droits d'un parent."""
    await _finir_sur_tablette(soumis)
    admin = await soumis.client("admin")
    resultat = await admin.ok(
        "ticket/verifier", **soumis.cible("e1"), decision="valider"
    )
    assert resultat["gagnants"] == ["enfant_1"]


# ---------------------------------------------------------------------------
# Réglages (CA1, CA19)
# ---------------------------------------------------------------------------


async def test_membre_modifier(kanban: Kanban) -> None:
    """CA1 : un parent coche ; refusé à vrai pour un parent ; enfant refusé."""
    parent = await kanban.client("parent_admin")
    resultat = await parent.ok(
        "membre/modifier", membre_id="enfant_1", coups_de_main_a_verifier=True
    )
    assert resultat["membre"]["coups_de_main_a_verifier"] is True
    erreur = await parent.erreur(
        "membre/modifier", membre_id="parent_b", coups_de_main_a_verifier=True
    )
    assert erreur["code"] == "invalid_format"
    assert erreur["champs"] == ["coups_de_main_a_verifier"]
    erreur = await parent.erreur(
        "membre/modifier", membre_id="enfant_1", coups_de_main_a_verifier="oui"
    )
    assert erreur["code"] == "invalid_format"
    for compte, extra in (("enfant_lie", {}), ("tablette", E1), ("invite", {})):
        client = await kanban.client(compte)
        erreur = await client.erreur(
            "membre/modifier",
            membre_id="enfant_2",
            coups_de_main_a_verifier=False,
            **extra,
        )
        assert erreur["code"] == "unauthorized", compte
    # Création : le champ n'existe pas (un enfant se crée sans).
    erreur = await parent.erreur(
        "membre/creer",
        prenom="Enfant 3",
        role="enfant",
        couleur="#123456",
        coups_de_main_a_verifier=True,
    )
    assert erreur["code"] == "invalid_format"


async def test_reglage_et_preference_de_notification(kanban: Kanban) -> None:
    """CA19 : ``notifier_verification`` (famille) et ``verification`` coupable."""
    parent = await kanban.client("parent_admin")
    resultat = await parent.ok("reglages/modifier", notifier_verification=False)
    assert resultat["reglages"]["notifier_verification"] is False
    resultat = await parent.ok(
        "membre/modifier", membre_id="parent_a", notifications_coupees=["verification"]
    )
    assert resultat["membre"]["notifications_coupees"] == ["verification"]
    tablette = await kanban.client("tablette")
    erreur = await tablette.erreur("reglages/modifier", notifier_verification=True)
    assert erreur["code"] == "unauthorized"
