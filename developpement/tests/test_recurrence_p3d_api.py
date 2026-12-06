"""Tâche récurrente « le jour même » par l'API (lot P3-d) : CA16, CA18, CA19.

Tableau ``kanban_poubelles`` (Paris, lundi 30/11/2026 à 10 h). La règle
« Sortir les poubelles » y est créée en « dès que faite » ; ``_attendre``
la passe en « le jour même » et fait la carte n° 1 : la suivante est
attendue le jeudi 3/12.
"""

from __future__ import annotations

import copy
from typing import Any

from homeassistant.exceptions import HomeAssistantError
import pytest
import voluptuous as vol

from custom_components.kanban_familial.changements import Publication

from .common import appeler_action, appeler_todo, cartes
from .conftest import Kanban

E1 = {"au_nom_de": "enfant_1"}
MINUIT_JEUDI = "2026-12-02T23:00:00+00:00"
CREATION: dict[str, Any] = {
    "regle": "FREQ=WEEKLY;BYDAY=TU",
    "base": "dates_fixes",
    "qui": {"mode": "tour_de_role", "membres": ["enfant_1", "enfant_2"]},
    "modele": {"titre": "Changer les draps", "projet": "maison", "heure": "18:00"},
}


async def _attendre(k: Kanban) -> str:
    """La règle passe « le jour même » ; la carte n° 1 faite : attendue jeudi."""
    manager = k.manager
    regle = k.regles["poubelles"]
    await manager.async_modifier_recurrence(regle, apparition="le_jour_meme")
    await manager.async_modifier_ticket(k.tickets["carte_1"], statut="fait")
    assert manager.recurrence(regle).attendue_le.isoformat() == "2026-12-03"
    return regle


# ---------------------------------------------------------------------------
# CA18 : WebSocket
# ---------------------------------------------------------------------------


async def test_creer_par_defaut_le_jour_meme(kanban_poubelles: Kanban) -> None:
    """CA18 : sans apparition, le jour même ; la carte n° 1 (mardi) est attendue."""
    parent = await kanban_poubelles.client("parent_admin")
    resultat = await parent.ok("recurrence/creer", **CREATION)
    regle = resultat["recurrence"]
    assert resultat["ticket"] is None
    assert (
        regle["apparition"],
        regle["attendue_le"],
        regle["derniere_occurrence"],
    ) == (
        "le_jour_meme",
        "2026-12-01",
        0,
    )


async def test_creer_des_que_faite(kanban_poubelles: Kanban) -> None:
    """CA18 : « dès que faite » : la carte n° 1 est créée et renvoyée."""
    parent = await kanban_poubelles.client("parent_admin")
    resultat = await parent.ok(
        "recurrence/creer", **CREATION, apparition="des_que_faite"
    )
    assert resultat["recurrence"]["apparition"] == "des_que_faite"
    assert resultat["ticket"]["echeance"]["date"] == "2026-12-01"


@pytest.mark.parametrize("valeur", ["demain", None, 1])
async def test_apparition_invalide(kanban_poubelles: Kanban, valeur: Any) -> None:
    """CA18 : une valeur inconnue ou nulle : invalid_format, champ apparition."""
    parent = await kanban_poubelles.client("parent_admin")
    avant = kanban_poubelles.manager._serialiser()
    for commande, champs in (
        ("recurrence/creer", CREATION),
        ("recurrence/modifier", kanban_poubelles.regle_cible("poubelles")),
    ):
        erreur = await parent.erreur(commande, **champs, apparition=valeur)
        assert erreur["code"] == "invalid_format"
        assert erreur["champs"] == ["apparition"]
    assert kanban_poubelles.manager._serialiser() == avant


async def test_modifier_apparition_seule(kanban_poubelles: Kanban) -> None:
    """CA18 : modifier avec apparition seule est accepté ; rien d'autre ne change."""
    parent = await kanban_poubelles.client("parent_admin")
    resultat = await parent.ok(
        "recurrence/modifier",
        **kanban_poubelles.regle_cible("poubelles"),
        apparition="le_jour_meme",
    )
    assert resultat["recurrence"]["apparition"] == "le_jour_meme"
    assert resultat["ticket"] is None
    assert (
        len(cartes(kanban_poubelles.manager, kanban_poubelles.regles["poubelles"])) == 1
    )


async def test_modifier_vers_des_que_faite_renvoie_la_carte(
    kanban_poubelles: Kanban,
) -> None:
    """CA10, CA18 : la carte née du changement de mode est dans la réponse."""
    await _attendre(kanban_poubelles)
    parent = await kanban_poubelles.client("parent_admin")
    resultat = await parent.ok(
        "recurrence/modifier",
        **kanban_poubelles.regle_cible("poubelles"),
        apparition="des_que_faite",
    )
    assert (resultat["ticket"]["occurrence"], resultat["ticket"]["echeance"]) == (
        2,
        {"date": "2026-12-03", "heure": "20:00"},
    )
    assert resultat["recurrence"]["attendue_le"] is None


async def test_instantane_et_evenements(kanban_poubelles: Kanban) -> None:
    """CA18 : les règles portent apparition et attendue_le ; les tickets, le drapeau."""
    client = await kanban_poubelles.client("invite")
    abonnement, instantane = await client.abonner()
    (regle,) = instantane["recurrences"]
    assert (regle["apparition"], regle["attendue_le"]) == ("des_que_faite", None)
    assert {t["annonce_differee"] for t in instantane["tickets"]} == {False}
    await _attendre(kanban_poubelles)
    evenements = await client.evenements_en_attente(abonnement)
    regles = [
        c["objet"]
        for e in evenements
        for c in e["changements"]
        if c["collection"] == "recurrence"
    ]
    assert regles[-1]["attendue_le"] == "2026-12-03"
    assert regles[0]["apparition"] == "le_jour_meme"


async def test_apercu_d_une_regle_qui_attend(kanban_poubelles: Kanban) -> None:
    """CA18 : la carte attendue d'abord (attendue, membre estimé), puis les suivantes."""
    regle = await _attendre(kanban_poubelles)
    client = await kanban_poubelles.client("enfant_lie")
    apercu = await client.ok("recurrence/apercu", recurrence_id=regle, nombre=2)
    assert apercu["carte_ouverte"] is None
    assert [
        (o["occurrence"], o["date"], o["assignes"], o["attendue"])
        for o in apercu["prochaines"]
    ] == [(2, "2026-12-03", ["enfant_2"], True), (3, "2026-12-07", ["enfant_1"], False)]


async def test_recalcul_apres_retour_de_fait(kanban_poubelles: Kanban) -> None:
    """Relecture P3-d (constat 1) : carte remise de Fait à En cours, puis recalcul.

    La date attendue suit le nouveau rythme ; l'ancienne carte ne bouge pas
    et la réponse n'a pas de ``ticket`` (aucune carte recalée ni créée).
    """
    regle = await _attendre(kanban_poubelles)
    manager = kanban_poubelles.manager
    carte = kanban_poubelles.tickets["carte_1"]
    await manager.async_modifier_ticket(carte, statut="en_cours")
    rouverte = manager.ticket(carte)
    parent = await kanban_poubelles.client("parent_admin")
    resultat = await parent.ok(
        "recurrence/modifier",
        **kanban_poubelles.regle_cible("poubelles"),
        regle="FREQ=WEEKLY;BYDAY=TU,FR",
        recalculer_carte_ouverte=True,
    )
    assert resultat["ticket"] is None
    assert resultat["recurrence"]["attendue_le"] == "2026-12-01"
    assert manager.ticket(carte) == rouverte
    assert len(cartes(manager, regle)) == 1


async def test_apercu_avec_recalcul(kanban_poubelles: Kanban) -> None:
    """Relecture P3-d (constat 2) : ``recalculer`` dans l'aperçu (lecture)."""
    regle = await _attendre(kanban_poubelles)
    client = await kanban_poubelles.client("enfant_lie")
    brouillon = {
        "recurrence_id": regle,
        "regle": "FREQ=WEEKLY;BYDAY=WE",
        "base": "dates_fixes",
        "qui": {"mode": "tour_de_role", "membres": ["enfant_1", "enfant_2"]},
        "heure": "20:00",
        "nombre": 1,
    }
    sans = await client.ok("recurrence/apercu", **brouillon)
    avec = await client.ok("recurrence/apercu", **brouillon, recalculer=True)
    assert [o["date"] for o in sans["prochaines"]] == ["2026-12-03"]
    assert [o["date"] for o in avec["prochaines"]] == ["2026-12-02"]
    erreur = await client.erreur("recurrence/apercu", **brouillon, recalculer="oui")
    assert (erreur["code"], erreur["champs"]) == ("invalid_format", ["recalculer"])
    fin = await client.erreur(
        "recurrence/apercu",
        **{**brouillon, "regle": "FREQ=WEEKLY;BYDAY=FR"},
        fin={"type": "le", "date": "2026-12-03"},
        recalculer=True,
    )
    assert (fin["code"], fin["champs"]) == ("invalid_format", ["fin"])


# ---------------------------------------------------------------------------
# CA19 : droits
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("compte", "extra"),
    [
        ("enfant_lie", {}),
        ("tablette", E1),
        ("tablette", {}),
        ("invite", {}),
        ("supervisor", {}),
    ],
)
async def test_apparition_refusee_sans_effet(
    kanban_poubelles: Kanban, compte: str, extra: dict[str, Any]
) -> None:
    """CA19 : seul un parent règle apparition ; rien ne change après un refus."""
    manager = kanban_poubelles.manager
    await _attendre(kanban_poubelles)
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    avant = copy.deepcopy(manager._serialiser())
    client = await kanban_poubelles.client(compte)
    for commande, champs in (
        (
            "recurrence/modifier",
            {
                **kanban_poubelles.regle_cible("poubelles"),
                "apparition": "des_que_faite",
            },
        ),
        ("recurrence/creer", {**CREATION, "apparition": "des_que_faite"}),
    ):
        erreur = await client.erreur(commande, **champs, **extra)
        assert erreur["code"] == "unauthorized"
    assert manager._serialiser() == avant
    assert recues == []


async def test_apparition_refusee_au_membre_archive(kanban_poubelles: Kanban) -> None:
    """CA19 : un compte lié à un membre archivé ne règle pas apparition."""
    await kanban_poubelles.manager.async_archiver_membre("parent_b")
    client = await kanban_poubelles.client("parent")
    erreur = await client.erreur(
        "recurrence/modifier",
        **kanban_poubelles.regle_cible("poubelles"),
        apparition="le_jour_meme",
    )
    assert erreur["code"] == "unauthorized"


async def test_parent_regle_apparition(kanban_poubelles: Kanban) -> None:
    """CA19 : un parent lié et un administrateur non lié règlent apparition."""
    for compte in ("parent", "admin"):
        client = await kanban_poubelles.client(compte)
        await client.ok(
            "recurrence/modifier",
            **kanban_poubelles.regle_cible("poubelles"),
            apparition="le_jour_meme",
        )


async def test_enfant_fait_sa_carte_rien_en_avance(kanban_poubelles: Kanban) -> None:
    """CA19 : la tablette (Enfant 1) finit sa carte, la remet en cours, la refait :
    aucune carte future, la date attendue ne bouge pas."""
    manager = kanban_poubelles.manager
    regle = kanban_poubelles.regles["poubelles"]
    await manager.async_modifier_recurrence(regle, apparition="le_jour_meme")
    tablette = await kanban_poubelles.client("tablette")
    for statut in ("fait", "en_cours", "fait"):
        await tablette.ok(
            "ticket/deplacer", **kanban_poubelles.cible("carte_1"), statut=statut, **E1
        )
    assert len(cartes(manager, regle)) == 1
    assert manager.recurrence(regle).attendue_le.isoformat() == "2026-12-03"


async def test_enfant_lie_et_todo(kanban_poubelles: Kanban) -> None:
    """CA19 : Enfant 2 (lié) finit sa carte par la liste todo : date attendue seule."""
    manager = kanban_poubelles.manager
    regle = kanban_poubelles.regles["poubelles"]
    await manager.async_modifier_recurrence(
        regle,
        apparition="le_jour_meme",
        qui={"mode": "tour_de_role", "membres": ["enfant_2"]},
    )
    carte = kanban_poubelles.tickets["carte_1"]
    await manager.async_modifier_ticket(carte, assignes=["enfant_2"])
    await appeler_todo(
        kanban_poubelles.hass,
        "update_item",
        "todo.kanban_quotidien",
        kanban_poubelles.utilisateurs["enfant_lie"],
        item=carte,
        status="completed",
    )
    assert manager.ticket(carte).statut == "fait"
    assert len(cartes(manager, regle)) == 1
    assert manager.recurrence(regle).attendue_le is not None


@pytest.mark.parametrize(
    "champ",
    [
        {"annonce_differee": True},
        {"attendue_le": "2026-12-01"},
        {"apparition": "des_que_faite"},
    ],
)
async def test_champs_refuses_par_les_tickets(
    kanban_poubelles: Kanban, champ: dict[str, Any]
) -> None:
    """CA19 : ni ticket/creer, ni ticket/modifier, ni create_ticket ne les acceptent."""
    parent = await kanban_poubelles.client("parent_admin")
    erreur = await parent.erreur(
        "ticket/creer", titre="Ranger", projet="maison", **champ
    )
    assert erreur["code"] == "invalid_format"
    erreur = await parent.erreur(
        "ticket/modifier", **kanban_poubelles.cible("carte_1"), **champ
    )
    assert erreur["code"] == "invalid_format"
    with pytest.raises((vol.Invalid, HomeAssistantError)):
        await appeler_action(
            kanban_poubelles.hass,
            "create_ticket",
            titre="Ranger",
            projet="maison",
            **champ,
        )


# ---------------------------------------------------------------------------
# CA16 : concurrence entre le passage et un geste
# ---------------------------------------------------------------------------


async def test_passage_puis_modifier_version_perimee(
    kanban_poubelles: Kanban, freezer: Any
) -> None:
    """CA16 : le parent a lu la règle avant le passage : version_conflict."""
    await _attendre(kanban_poubelles)
    lue = kanban_poubelles.regle_cible("poubelles")
    freezer.move_to(MINUIT_JEUDI)
    await kanban_poubelles.manager.async_faire_naitre_cartes(differer_annonce=True)
    avant = kanban_poubelles.manager._serialiser()
    parent = await kanban_poubelles.client("parent_admin")
    erreur = await parent.erreur(
        "recurrence/modifier", **lue, apparition="des_que_faite"
    )
    assert erreur["code"] == "version_conflict"
    assert kanban_poubelles.manager._serialiser() == avant


@pytest.mark.parametrize("ordre", ["geste_puis_passage", "passage_puis_geste"])
async def test_changement_de_mode_et_passage(
    kanban_poubelles: Kanban, freezer: Any, ordre: str
) -> None:
    """CA16 : changement de mode et passage, dans les deux ordres : une carte."""
    regle = await _attendre(kanban_poubelles)
    manager = kanban_poubelles.manager
    freezer.move_to(MINUIT_JEUDI)
    if ordre == "geste_puis_passage":
        await manager.async_modifier_recurrence(regle, apparition="des_que_faite")
        await manager.async_faire_naitre_cartes(differer_annonce=True)
    else:
        await manager.async_faire_naitre_cartes(differer_annonce=True)
        await manager.async_modifier_recurrence(regle, apparition="des_que_faite")
    assert [c.occurrence for c in cartes(manager, regle)] == [1, 2]


async def test_arret_puis_passage(kanban_poubelles: Kanban, freezer: Any) -> None:
    """CA16 : arrêtée à 23:59:59, la règle n'a plus rien à faire naître."""
    regle = await _attendre(kanban_poubelles)
    manager = kanban_poubelles.manager
    freezer.move_to("2026-12-02T22:59:59+00:00")
    await manager.async_activer_recurrence(regle, False)
    freezer.move_to(MINUIT_JEUDI)
    assert await manager.async_faire_naitre_cartes(differer_annonce=True) == []
    assert len(cartes(manager, regle)) == 1


async def test_recalcul_aujourd_hui_puis_passage(
    kanban_poubelles: Kanban, freezer: Any
) -> None:
    """CA16 : la carte née d'un recalcul n'est pas recréée par le passage."""
    regle = await _attendre(kanban_poubelles)
    manager = kanban_poubelles.manager
    freezer.move_to("2026-12-01T10:00:00+01:00")
    await manager.async_modifier_recurrence(
        regle, regle="FREQ=DAILY", recalculer_carte_ouverte=True
    )
    assert await manager.async_faire_naitre_cartes(differer_annonce=False) == []
    assert [c.occurrence for c in cartes(manager, regle)] == [1, 2]
