"""API WebSocket des tâches récurrentes (lot P3-a, 3.9) : CA16 et CA17.

Tableau de test ``kanban_poubelles`` : Paris, lundi 30/11/2026 à 10 h, règle
« Sortir les poubelles » (lundi et jeudi à 20 h, Enfant 1 puis Enfant 2) et
sa carte n° 1.
"""

from __future__ import annotations

from typing import Any

import pytest

from .common import cartes
from .conftest import Kanban

TOUR = {"mode": "tour_de_role", "membres": ["enfant_1", "enfant_2"]}
# P3-d : ces tests décrivent la carte n° 1 créée tout de suite (mode « dès que
# la précédente est faite ») ; le mode par défaut a ses propres tests.
CREATION: dict[str, Any] = {
    "apparition": "des_que_faite",
    "regle": "FREQ=WEEKLY;BYDAY=TU",
    "base": "dates_fixes",
    "qui": TOUR,
    "modele": {"titre": "Changer les draps", "projet": "maison", "heure": "18:00"},
}


def _regle(kanban: Kanban) -> str:
    return kanban.regles["poubelles"]


# ---------------------------------------------------------------------------
# Instantané et abonnement
# ---------------------------------------------------------------------------


async def test_instantane_contient_les_regles(kanban_poubelles: Kanban) -> None:
    """CA17 : ``recurrences`` dans l'instantané, avec les champs de P3-a."""
    client = await kanban_poubelles.client("invite")
    tableau = await client.ok("tableau")
    (regle,) = tableau["recurrences"]
    assert regle["id"] == _regle(kanban_poubelles)
    assert (
        regle["version"],
        regle["derniere_occurrence"],
        regle["derniere_date"],
        regle["dernier_membre"],
        regle["terminee_le"],
        regle["active"],
    ) == (1, 1, "2026-11-30", "enfant_1", None, True)
    carte = next(
        t for t in tableau["tickets"] if t["id"] == kanban_poubelles.tickets["carte_1"]
    )
    assert (carte["recurrence_id"], carte["occurrence"]) == (regle["id"], 1)


async def test_abonnement_transmet_les_regles(kanban_poubelles: Kanban) -> None:
    """CA17 : un passage en Fait publie la carte, la suivante et la règle."""
    parent = await kanban_poubelles.client("parent_admin")
    abonnement, instantane = await parent.abonner()
    assert len(instantane["recurrences"]) == 1
    await parent.ok(
        "ticket/deplacer", **kanban_poubelles.cible("carte_1"), statut="fait"
    )
    (evenement,) = await parent.evenements_en_attente(abonnement)
    assert [(c["collection"], c["action"]) for c in evenement["changements"]] == [
        ("ticket", "modifie"),
        ("ticket", "cree"),
        ("recurrence", "modifie"),
        # P3-b : l'étoile d'Enfant 1 (la carte est un coup de main).
        ("etoiles", "modifie"),
    ]
    regle = evenement["changements"][2]["objet"]
    assert (regle["version"], regle["derniere_occurrence"]) == (2, 2)
    assert evenement["origine"] == {"membre_id": "parent_a", "ecran_partage": False}


# ---------------------------------------------------------------------------
# recurrence/creer
# ---------------------------------------------------------------------------


async def test_creer(kanban_poubelles: Kanban) -> None:
    """CA17 : la règle et la carte n° 1 dans la réponse ; cree_par = le parent."""
    parent = await kanban_poubelles.client("parent")
    resultat = await parent.ok(
        "recurrence/creer", **CREATION, fin={"type": "apres", "nombre": 4}
    )
    regle, ticket = resultat["recurrence"], resultat["ticket"]
    assert (regle["cree_par"], regle["fin"]["nombre"], regle["debut"]) == (
        "parent_b",
        4,
        "2026-11-30",
    )
    assert (ticket["occurrence"], ticket["cree_par"], ticket["assignes"]) == (
        1,
        "parent_b",
        ["enfant_1"],
    )
    assert ticket["echeance"] == {"date": "2026-12-01", "heure": "18:00"}


async def test_creer_admin_non_lie(kanban_poubelles: Kanban) -> None:
    """CA16 : un admin non lié crée une règle, sans auteur."""
    admin = await kanban_poubelles.client("admin")
    resultat = await admin.ok("recurrence/creer", **CREATION)
    assert resultat["recurrence"]["cree_par"] is None
    assert resultat["ticket"]["cree_par"] is None
    assert resultat["ticket"]["cree_par_systeme"] is False


async def test_creer_en_rattachant_un_ticket(kanban_poubelles: Kanban) -> None:
    """CA7, CA17 : ``ticket_id`` et ``version`` : le ticket devient la carte n° 1."""
    parent = await kanban_poubelles.client("parent_admin")
    resultat = await parent.ok(
        "recurrence/creer", **CREATION, **kanban_poubelles.cible("e1")
    )
    ticket = resultat["ticket"]
    assert ticket["id"] == kanban_poubelles.tickets["e1"]
    assert (ticket["occurrence"], ticket["version"]) == (1, 2)
    assert ticket["echeance"] == {"date": "2026-12-01", "heure": "18:00"}


@pytest.mark.parametrize(
    ("nom", "attendu"),
    [
        ("idee", "Une idée se répète une fois validée."),
        ("carte_1", "Ce ticket est déjà une tâche récurrente."),
    ],
)
async def test_creer_rattachement_refuse(
    kanban_poubelles: Kanban, nom: str, attendu: str
) -> None:
    """CA7 : un ticket en idée ou déjà récurrent : conflict."""
    parent = await kanban_poubelles.client("parent_admin")
    erreur = await parent.erreur(
        "recurrence/creer", **CREATION, **kanban_poubelles.cible(nom)
    )
    assert (erreur["code"], erreur["message"]) == ("conflict", attendu)
    assert len(kanban_poubelles.manager.recurrences()) == 1


async def test_creer_rattachement_version_et_groupe(kanban_poubelles: Kanban) -> None:
    """CA17 : ``ticket_id`` sans ``version`` mal formé ; version périmée : conflit."""
    parent = await kanban_poubelles.client("parent_admin")
    erreur = await parent.erreur(
        "recurrence/creer", **CREATION, ticket_id=kanban_poubelles.tickets["e1"]
    )
    assert erreur["code"] == "invalid_format"
    erreur = await parent.erreur(
        "recurrence/creer",
        **CREATION,
        ticket_id=kanban_poubelles.tickets["e1"],
        version=9,
    )
    assert erreur["code"] == "version_conflict"
    erreur = await parent.erreur(
        "recurrence/creer", **CREATION, ticket_id="inconnu", version=1
    )
    assert erreur["code"] == "not_found"


@pytest.mark.parametrize(
    ("changement", "champ"),
    [
        ({"regle": "FREQ=YEARLY"}, "regle"),
        ({"qui": {"mode": "tour_de_role", "membres": []}}, "qui.membres"),
        ({"qui": {"mode": "tour_de_role", "membres": ["inconnu"]}}, "qui.membres"),
        ({"qui": {"mode": "premier"}}, "modele.groupe"),
        ({"fin": {"type": "le", "date": "2026-11-30"}}, "fin.date"),
        ({"fin": {"type": "le", "date": "2026-11-31"}}, "fin.date"),
        ({"debut": "30/11/2026"}, "debut"),
        (
            {"modele": {"titre": "x", "projet": "maison", "heure": "7h"}},
            "modele.heure",
        ),
        (
            {"modele": {"titre": "x", "projet": "maison", "groupe": "enfants"}},
            "modele.groupe",
        ),
        ({"modele": {"titre": "x", "projet": "inconnu"}}, "modele.projet"),
    ],
)
async def test_creer_invalide(
    kanban_poubelles: Kanban, changement: dict[str, Any], champ: str
) -> None:
    """CA17 : validation, champ fautif préfixé comme le chemin du modèle."""
    parent = await kanban_poubelles.client("parent_admin")
    avant = kanban_poubelles.manager._serialiser()
    erreur = await parent.erreur("recurrence/creer", **{**CREATION, **changement})
    assert erreur["code"] == "invalid_format"
    assert erreur["champs"] == [champ]
    assert kanban_poubelles.manager._serialiser() == avant


@pytest.mark.parametrize(
    ("changement", "champ"),
    [
        ({"debut": "0001-01-01"}, "debut"),
        ({"debut": "9990-01-01"}, "debut"),
        ({"fin": {"type": "le", "date": "9999-12-31"}}, "fin.date"),
    ],
)
async def test_dates_hors_bornes(
    kanban_poubelles: Kanban, changement: dict[str, Any], champ: str
) -> None:
    """Relecture P3-a : creer, modifier et apercu refusent une date hors bornes.

    Erreur de validation lisible (``invalid_format``, champ fautif), jamais
    ``unknown_error`` (an 9979 et plus) ni un calcul de plusieurs secondes
    (an 1).
    """
    parent = await kanban_poubelles.client("parent_admin")
    avant = kanban_poubelles.manager._serialiser()
    message = "entre le 30/11/2025 et le 30/11/2031"
    for commande, champs in (
        ("recurrence/creer", {**CREATION, **changement}),
        (
            "recurrence/modifier",
            {**kanban_poubelles.regle_cible("poubelles"), **changement},
        ),
        ("recurrence/apercu", {**changement, **_sans_modele(CREATION)}),
        (
            "recurrence/apercu",
            {
                "recurrence_id": _regle(kanban_poubelles),
                **_sans_modele(CREATION),
                **changement,
            },
        ),
    ):
        erreur = await parent.erreur(commande, **champs)
        assert erreur["code"] == "invalid_format", commande
        assert erreur["champs"] == [champ], commande
        assert message in erreur["message"], commande
    assert kanban_poubelles.manager._serialiser() == avant


def _sans_modele(champs: dict[str, Any]) -> dict[str, Any]:
    """Brouillon d'aperçu : les réglages, sans le modèle ni le mode (P3-d)."""
    return {
        cle: valeur
        for cle, valeur in champs.items()
        if cle not in ("modele", "apparition")
    }


@pytest.mark.parametrize(
    ("changement", "chemin"),
    [
        ({"qui": {"mode": "tour_de_role", "membres": [], "x": 1}}, "qui.x"),
        ({"qui": {"mode": "chacun"}}, "qui.mode"),
        (
            {"qui": {"mode": "ensemble", "membres": [f"m{i}" for i in range(21)]}},
            "qui.membres",
        ),
        ({"fin": {"type": "apres", "nombre": 0}}, "fin"),
        ({"fin": {"type": "apres", "nombre": True}}, "fin"),
        ({"base": "toujours"}, "base"),
        ({"regle": ""}, "regle"),
        ({"modele": {"titre": "x"}}, "modele.projet"),
        ({"recurrence_id": "r1"}, "recurrence_id"),
    ],
)
async def test_creer_schema_ferme(
    kanban_poubelles: Kanban, changement: dict[str, Any], chemin: str
) -> None:
    """CA17 : schéma fermé, sans coercition, messages en français."""
    parent = await kanban_poubelles.client("parent_admin")
    erreur = await parent.erreur("recurrence/creer", **{**CREATION, **changement})
    assert erreur["code"] == "invalid_format"
    assert erreur["message"].startswith("Message mal formé : ")
    assert chemin in erreur["message"]


# ---------------------------------------------------------------------------
# recurrence/modifier, activer, supprimer
# ---------------------------------------------------------------------------


async def test_modifier(kanban_poubelles: Kanban) -> None:
    """CA17 : réponse sans carte, puis avec la carte recalée sur demande."""
    parent = await kanban_poubelles.client("parent_admin")
    cible = kanban_poubelles.regle_cible("poubelles")
    resultat = await parent.ok(
        "recurrence/modifier", **cible, regle="FREQ=WEEKLY;BYDAY=WE"
    )
    assert resultat["ticket"] is None
    assert resultat["recurrence"]["version"] == 2
    resultat = await parent.ok(
        "recurrence/modifier",
        **kanban_poubelles.regle_cible("poubelles"),
        regle="FREQ=WEEKLY;BYDAY=FR",
        modele={"titre": "Sortir le bac", "projet": "quotidien", "heure": "19:00"},
        recalculer_carte_ouverte=True,
    )
    ticket = resultat["ticket"]
    assert ticket["id"] == kanban_poubelles.tickets["carte_1"]
    assert ticket["echeance"] == {"date": "2026-12-04", "heure": "19:00"}
    # Le titre de la carte ne change pas : seul ticket/modifier le change.
    assert ticket["titre"] == "Sortir les poubelles"


async def test_modifier_fin_nulle(kanban_poubelles: Kanban) -> None:
    """``fin: null`` vaut « jamais »."""
    parent = await kanban_poubelles.client("parent_admin")
    resultat = await parent.ok(
        "recurrence/modifier", **kanban_poubelles.regle_cible("poubelles"), fin=None
    )
    assert resultat["recurrence"]["fin"]["type"] == "jamais"


async def test_modifier_erreurs(kanban_poubelles: Kanban) -> None:
    """CA11, CA17 : version périmée, règle inconnue, validation."""
    parent = await kanban_poubelles.client("parent_admin")
    regle = _regle(kanban_poubelles)
    erreur = await parent.erreur(
        "recurrence/modifier", recurrence_id=regle, version=9, regle="FREQ=DAILY"
    )
    assert erreur["code"] == "version_conflict"
    # Relecture P3-e : le message nomme la répétition, pas « ce ticket ».
    assert erreur["message"].startswith("Cette répétition a été modifiée entre-temps")
    erreur = await parent.erreur(
        "recurrence/modifier", recurrence_id="inconnue", version=1, regle="FREQ=DAILY"
    )
    assert erreur["code"] == "not_found"
    erreur = await parent.erreur(
        "recurrence/modifier",
        **kanban_poubelles.regle_cible("poubelles"),
        base="apres_fin",
    )
    assert (erreur["code"], erreur["champs"]) == ("invalid_format", ["regle"])


async def test_activer(kanban_poubelles: Kanban) -> None:
    """CA14, CA17 : arrêter (ticket nul), reprendre sans carte ouverte (la carte)."""
    parent = await kanban_poubelles.client("parent_admin")
    resultat = await parent.ok(
        "recurrence/activer", **kanban_poubelles.regle_cible("poubelles"), active=False
    )
    assert (resultat["recurrence"]["active"], resultat["ticket"]) == (False, None)
    await parent.ok(
        "ticket/deplacer", **kanban_poubelles.cible("carte_1"), statut="fait"
    )
    resultat = await parent.ok(
        "recurrence/activer", **kanban_poubelles.regle_cible("poubelles"), active=True
    )
    assert resultat["recurrence"]["active"] is True
    assert resultat["ticket"]["occurrence"] == 2
    erreur = await parent.erreur(
        "recurrence/activer", **kanban_poubelles.regle_cible("poubelles"), active=True
    )
    assert erreur["code"] == "conflict"


async def test_reprendre_fin_atteinte(kanban_poubelles: Kanban) -> None:
    """CA14 : reprendre une règle terminée dont la fin est atteinte : conflict."""
    parent = await kanban_poubelles.client("parent_admin")
    regle = (
        await parent.ok(
            "recurrence/creer", **CREATION, fin={"type": "apres", "nombre": 1}
        )
    )["recurrence"]
    carte = cartes(kanban_poubelles.manager, regle["id"])[0]
    await parent.ok(
        "ticket/deplacer", ticket_id=carte.id, version=carte.version, statut="fait"
    )
    version = kanban_poubelles.manager.recurrence(regle["id"]).version
    erreur = await parent.erreur(
        "recurrence/activer", recurrence_id=regle["id"], version=version, active=True
    )
    assert erreur == {
        "code": "conflict",
        "message": "La fin de cette répétition est atteinte : changez la fin d'abord.",
    }


@pytest.mark.parametrize("retrait", ["archiver", "supprimer"])
async def test_reprendre_une_regle_terminee_sans_carte_au_tableau(
    kanban_poubelles: Kanban, retrait: str
) -> None:
    """Relecture P3-a, tour 2 (I-1) : la reprise depuis les Paramètres.

    Règle terminée (« 1 fois », carte faite), dont la dernière carte a
    quitté le tableau (archivée ou supprimée). ``recurrence/modifier`` (la
    fin seule, avec la version), puis ``recurrence/activer`` : la carte
    suivante est créée, n° 2, le jeudi 3/12, au tour d'Enfant 2. Une fin
    encore atteinte est refusée sans rien écrire.
    """
    parent = await kanban_poubelles.client("parent_admin")
    manager = kanban_poubelles.manager
    regle = (
        await parent.ok(
            "recurrence/modifier",
            **kanban_poubelles.regle_cible("poubelles"),
            fin={"type": "apres", "nombre": 1},
        )
    )["recurrence"]
    await parent.ok(
        "ticket/deplacer", **kanban_poubelles.cible("carte_1"), statut="fait"
    )
    carte = manager.ticket(kanban_poubelles.tickets["carte_1"])
    if retrait == "archiver":
        await parent.ok("ticket/archiver", ticket_id=carte.id, version=carte.version)
    else:
        await parent.ok("ticket/supprimer", ticket_id=carte.id, version=carte.version)
    regle = manager.recurrence(regle["id"])
    assert (regle.active, regle.terminee_le is not None) == (False, True)
    assert manager.carte_ouverte(regle) is None
    assert cartes(manager, regle.id) == (
        [] if retrait == "supprimer" else [manager.ticket(carte.id)]
    )

    # Fin encore atteinte (le jeudi 3/12 est après le 2/12) : refus.
    modifiee = (
        await parent.ok(
            "recurrence/modifier",
            recurrence_id=regle.id,
            version=regle.version,
            fin={"type": "le", "date": "2026-12-02"},
        )
    )["recurrence"]
    avant = manager._serialiser()
    erreur = await parent.erreur(
        "recurrence/activer",
        recurrence_id=regle.id,
        version=modifiee["version"],
        active=True,
    )
    assert erreur["code"] == "conflict"
    assert manager._serialiser() == avant

    modifiee = (
        await parent.ok(
            "recurrence/modifier",
            recurrence_id=regle.id,
            version=modifiee["version"],
            fin={"type": "apres", "nombre": 3},
        )
    )["recurrence"]
    assert (modifiee["active"], modifiee["fin"]) == (
        False,
        {"type": "apres", "date": None, "nombre": 3},
    )
    resultat = await parent.ok(
        "recurrence/activer",
        recurrence_id=regle.id,
        version=modifiee["version"],
        active=True,
    )
    reprise, ticket = resultat["recurrence"], resultat["ticket"]
    assert (reprise["active"], reprise["terminee_le"]) == (True, None)
    assert (reprise["derniere_occurrence"], reprise["dernier_membre"]) == (
        2,
        "enfant_2",
    )
    assert (ticket["occurrence"], ticket["assignes"], ticket["statut"]) == (
        2,
        ["enfant_2"],
        "a_faire",
    )
    assert ticket["echeance"] == {"date": "2026-12-03", "heure": "20:00"}
    assert ticket["recurrence_id"] == regle.id


async def test_modifier_recalcul_apres_la_fin_refuse(kanban_poubelles: Kanban) -> None:
    """Relecture P3-a, tour 2 (M-3) : conflict, message clair, rien d'écrit."""
    parent = await kanban_poubelles.client("parent_admin")
    regle = (
        await parent.ok(
            "recurrence/modifier",
            **kanban_poubelles.regle_cible("poubelles"),
            fin={"type": "le", "date": "2026-12-01"},
        )
    )["recurrence"]
    avant = kanban_poubelles.manager._serialiser()
    erreur = await parent.erreur(
        "recurrence/modifier",
        recurrence_id=regle["id"],
        version=regle["version"],
        regle="FREQ=WEEKLY;BYDAY=FR",
        recalculer_carte_ouverte=True,
    )
    assert erreur == {
        "code": "conflict",
        "message": "La carte ouverte tomberait après la fin de la répétition : "
        "décochez « Recalculer aussi la carte ouverte » ou changez la fin.",
    }
    assert kanban_poubelles.manager._serialiser() == avant


async def test_supprimer(kanban_poubelles: Kanban) -> None:
    """CA17, CL9 : null ; les cartes sont détachées."""
    parent = await kanban_poubelles.client("parent_admin")
    erreur = await parent.erreur(
        "recurrence/supprimer", recurrence_id=_regle(kanban_poubelles), version=2
    )
    assert erreur["code"] == "version_conflict"
    resultat = await parent.ok(
        "recurrence/supprimer", **kanban_poubelles.regle_cible("poubelles")
    )
    assert resultat is None
    assert kanban_poubelles.manager.recurrences() == []
    carte = kanban_poubelles.manager.ticket(kanban_poubelles.tickets["carte_1"])
    assert carte.recurrence_id is None


# ---------------------------------------------------------------------------
# recurrence/apercu
# ---------------------------------------------------------------------------


async def test_apercu_regle_enregistree(kanban_poubelles: Kanban) -> None:
    """CA17 : les cartes après la carte ouverte, avec numéro, date, heure et qui."""
    client = await kanban_poubelles.client("invite")
    apercu = await client.ok(
        "recurrence/apercu", recurrence_id=_regle(kanban_poubelles)
    )
    assert apercu == {
        "prochaines": [
            {
                "occurrence": 2,
                "date": "2026-12-03",
                "heure": "20:00",
                "assignes": ["enfant_2"],
                "groupe": None,
                "estimee": False,
                "attendue": False,
            },
            {
                "occurrence": 3,
                "date": "2026-12-07",
                "heure": "20:00",
                "assignes": ["enfant_1"],
                "groupe": None,
                "estimee": False,
                "attendue": False,
            },
            {
                "occurrence": 4,
                "date": "2026-12-10",
                "heure": "20:00",
                "assignes": ["enfant_2"],
                "groupe": None,
                "estimee": False,
                "attendue": False,
            },
        ],
        "terminee": False,
        "carte_ouverte": kanban_poubelles.tickets["carte_1"],
        "nb_faites": 0,
        # P3-j : cartes retirées sans avoir été faites.
        "nb_retirees": 0,
    }
    apercu = await client.ok(
        "recurrence/apercu", recurrence_id=_regle(kanban_poubelles), nombre=5
    )
    assert len(apercu["prochaines"]) == 5


async def test_apercu_nb_faites_compte_les_archivees(kanban_poubelles: Kanban) -> None:
    """CA17 : nb_faites compte les cartes faites, archivées comprises."""
    manager = kanban_poubelles.manager
    regle = _regle(kanban_poubelles)
    for _ in range(3):
        await manager.async_modifier_ticket(
            cartes(manager, regle)[-1].id, statut="fait"
        )
    await manager.async_archiver_ticket(cartes(manager, regle)[0].id)
    # Une carte sautée ne compte pas.
    await manager.async_supprimer_ticket(cartes(manager, regle)[-1].id)
    client = await kanban_poubelles.client("parent")
    apercu = await client.ok("recurrence/apercu", recurrence_id=regle, nombre=1)
    assert apercu["nb_faites"] == 3
    assert apercu["prochaines"][0]["occurrence"] == 6


async def test_apercu_brouillon_de_creation(kanban_poubelles: Kanban) -> None:
    """CA17 : un brouillon donne la carte n° 1 et les suivantes, sans rien écrire."""
    client = await kanban_poubelles.client("parent_admin")
    avant = kanban_poubelles.manager._serialiser()
    apercu = await client.ok(
        "recurrence/apercu",
        regle="FREQ=WEEKLY;INTERVAL=2",
        base="apres_fin",
        qui={"mode": "premier"},
        groupe="enfants",
        heure="18:00",
    )
    assert [
        (p["occurrence"], p["date"], p["groupe"], p["estimee"])
        for p in apercu["prochaines"]
    ] == [
        (1, "2026-11-30", "enfants", False),
        (2, "2026-12-14", "enfants", True),
        (3, "2026-12-28", "enfants", True),
    ]
    assert (apercu["carte_ouverte"], apercu["nb_faites"], apercu["terminee"]) == (
        None,
        None,
        False,
    )
    assert kanban_poubelles.manager._serialiser() == avant


async def test_apercu_brouillon_d_edition(kanban_poubelles: Kanban) -> None:
    """CA17 : un brouillon d'édition reprend les ancres de la règle enregistrée."""
    client = await kanban_poubelles.client("parent_admin")
    apercu = await client.ok(
        "recurrence/apercu",
        recurrence_id=_regle(kanban_poubelles),
        regle="FREQ=WEEKLY;BYDAY=MO,TH",
        base="dates_fixes",
        qui={"mode": "tour_de_role", "membres": ["enfant_2", "enfant_1", "parent_b"]},
        heure="20:00",
        nombre=2,
    )
    assert [
        (p["occurrence"], p["date"], p["assignes"]) for p in apercu["prochaines"]
    ] == [
        (2, "2026-12-03", ["parent_b"]),
        (3, "2026-12-07", ["enfant_2"]),
    ]
    assert apercu["nb_faites"] == 0


async def test_apercu_fin_et_regle_arretee(kanban_poubelles: Kanban) -> None:
    """CA17, CL14 : terminee vrai si plus aucune carte, ou règle arrêtée."""
    client = await kanban_poubelles.client("parent_admin")
    apercu = await client.ok(
        "recurrence/apercu",
        recurrence_id=_regle(kanban_poubelles),
        regle="FREQ=WEEKLY;BYDAY=MO,TH",
        base="dates_fixes",
        qui=TOUR,
        fin={"type": "apres", "nombre": 1},
    )
    assert (apercu["prochaines"], apercu["terminee"]) == ([], True)
    await kanban_poubelles.manager.async_activer_recurrence(
        _regle(kanban_poubelles), False
    )
    apercu = await client.ok(
        "recurrence/apercu", recurrence_id=_regle(kanban_poubelles)
    )
    assert (apercu["prochaines"], apercu["terminee"]) == ([], True)
    assert apercu["carte_ouverte"] == kanban_poubelles.tickets["carte_1"]


@pytest.mark.parametrize(
    ("champs", "code", "attendu"),
    [
        ({}, "invalid_format", "recurrence_id ou brouillon attendu"),
        ({"regle": "FREQ=DAILY"}, "invalid_format", "brouillon incomplet"),
        ({"recurrence_id": "inconnue"}, "not_found", ""),
        ({"recurrence_id": "x", "nombre": 6}, "invalid_format", "nombre"),
        ({"recurrence_id": "x", "nombre": 0}, "invalid_format", "nombre"),
        (
            {"regle": "FREQ=DAILY", "base": "dates_fixes", "qui": {"mode": "premier"}},
            "invalid_format",
            "modele.groupe",
        ),
        (
            {"regle": "FREQ=DAILY", "base": "dates_fixes", "qui": TOUR, "groupe": "x"},
            "invalid_format",
            "modele.groupe",
        ),
    ],
)
async def test_apercu_erreurs(
    kanban_poubelles: Kanban, champs: dict[str, Any], code: str, attendu: str
) -> None:
    """CA17 : brouillon incomplet ou invalide, règle inconnue, nombre de 1 à 5."""
    client = await kanban_poubelles.client("parent_admin")
    erreur = await client.erreur("recurrence/apercu", **champs)
    assert erreur["code"] == code
    assert attendu in erreur["message"]


# ---------------------------------------------------------------------------
# CA16 : les schémas de ticket ignorent la récurrence
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("champ", ["recurrence_id", "occurrence", "cree_par_systeme"])
async def test_ticket_ne_se_rattache_pas_par_les_commandes_de_ticket(
    kanban_poubelles: Kanban, champ: str
) -> None:
    """CA16 : recurrence_id, occurrence et cree_par_systeme refusés par les schémas."""
    parent = await kanban_poubelles.client("parent_admin")
    valeur = {"recurrence_id": _regle(kanban_poubelles), "occurrence": 2}.get(
        champ, True
    )
    erreur = await parent.erreur(
        "ticket/creer", titre="x", projet="maison", **{champ: valeur}
    )
    assert f"{champ} (champ non autorisé)" in erreur["message"]
    erreur = await parent.erreur(
        "ticket/modifier", **kanban_poubelles.cible("e1"), **{champ: valeur}
    )
    assert f"{champ} (champ non autorisé)" in erreur["message"]
