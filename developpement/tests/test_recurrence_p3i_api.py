"""Heure d'apparition par l'API, droits, annonces et concurrence (lot P3-i).

CA7, CA13, CA15, CA16 et CA17. Tableau ``kanban_poubelles`` (Paris, lundi
30/11/2026 à 10 h). La règle « Fermer les volets » (tous les jours, échéance
18:00, apparition 17:30, à tour de rôle Parent B puis Enfant 1) est créée par
Parent A : Parent B a un téléphone (``TELEPHONE_B``). 17:30 à Paris vaut
16:30 UTC. Les passages du travail planifié sont appelés directement, à
l'instant voulu (comme ``test_recurrence_p2``) : la minuterie elle-même est
vérifiée par ``test_recurrence_heure``.
"""

from __future__ import annotations

import copy
from typing import Any

from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial.changements import Publication
from custom_components.kanban_familial.travail import CLE_TRAVAIL

from .common import appeler_action, appeler_todo, cartes, creer_regle
from .conftest import TELEPHONE_A, TELEPHONE_B, Kanban, Telephones

# Textes français (système HA en français, réglage « auto »).
pytestmark = pytest.mark.usefixtures("langue_fr")

E1 = {"au_nom_de": "enfant_1"}
MSG_PARENT = "Seul un parent peut gérer une tâche récurrente."
VOLETS: dict[str, Any] = {
    "regle": "FREQ=DAILY",
    "base": "dates_fixes",
    "qui": {"mode": "tour_de_role", "membres": ["parent_b", "enfant_1"]},
    "modele": {"titre": "Fermer les volets", "projet": "maison", "heure": "18:00"},
    "heure_apparition": "17:30",
}
TOUR = "Kanban · À votre tour"


async def _attendre(hass: HomeAssistant) -> None:
    await hass.async_block_till_done(wait_background_tasks=True)


async def _passer(
    hass: HomeAssistant, freezer: Any, instant: str, **options: Any
) -> None:
    """Un passage du travail planifié à l'instant donné."""
    freezer.move_to(instant)
    await hass.data[CLE_TRAVAIL].async_passer(**options)
    await _attendre(hass)


async def _volets(k: Kanban, **surcharge: Any) -> str:
    """La règle créée par le gestionnaire (Parent A) ; elle attend 17:30."""
    champs = {**VOLETS, **surcharge}
    regle = await creer_regle(
        k.manager,
        regle=champs.pop("regle"),
        debut="2026-11-30",
        qui=champs.pop("qui"),
        modele=champs.pop("modele"),
        apparition="le_jour_meme",
        **{c: v for c, v in champs.items() if c != "base"},
    )
    k.regles["volets"] = regle.id
    return str(regle.id)


def _titres(telephones: Telephones, service: str) -> list[str]:
    return [d["title"] for d in telephones.recus(service)]


# ---------------------------------------------------------------------------
# CA16 : WebSocket
# ---------------------------------------------------------------------------


async def test_creer_avec_heure(kanban_poubelles: Kanban) -> None:
    """CA8, CA16 : la carte n° 1 attend son heure : ``ticket`` null."""
    parent = await kanban_poubelles.client("parent_admin")
    resultat = await parent.ok("recurrence/creer", **VOLETS)
    regle = resultat["recurrence"]
    assert resultat["ticket"] is None
    assert (regle["heure_apparition"], regle["attendue_le"]) == ("17:30", "2026-11-30")


async def test_creer_heure_passee_ou_absente(kanban_poubelles: Kanban) -> None:
    """CA8, CA16 : heure passée : la carte n° 1 est renvoyée ; sans la clé, null."""
    parent = await kanban_poubelles.client("parent_admin")
    passee = await parent.ok(
        "recurrence/creer", **{**VOLETS, "heure_apparition": "09:00"}
    )
    assert passee["ticket"]["occurrence"] == 1
    sans = {c: v for c, v in VOLETS.items() if c != "heure_apparition"}
    resultat = await parent.ok("recurrence/creer", **sans)
    assert resultat["recurrence"]["heure_apparition"] is None
    assert resultat["ticket"]["occurrence"] == 1


async def test_modifier_heure_seule(kanban_poubelles: Kanban) -> None:
    """CA10, CA16 : ``heure_apparition`` seule est acceptée ; plus tard, la règle
    attend toujours ; vidée, la carte née est dans la réponse (Q4)."""
    regle = await _volets(kanban_poubelles)
    parent = await kanban_poubelles.client("parent_admin")
    plus_tard = await parent.ok(
        "recurrence/modifier",
        **kanban_poubelles.regle_cible("volets"),
        heure_apparition="18:00",
    )
    assert (plus_tard["recurrence"]["heure_apparition"], plus_tard["ticket"]) == (
        "18:00",
        None,
    )
    videe = await parent.ok(
        "recurrence/modifier",
        **kanban_poubelles.regle_cible("volets"),
        heure_apparition=None,
    )
    assert videe["recurrence"]["heure_apparition"] is None
    assert videe["ticket"]["echeance"] == {"date": "2026-11-30", "heure": "18:00"}
    assert len(cartes(kanban_poubelles.manager, regle)) == 1


async def test_apercu_avec_heure(kanban_poubelles: Kanban) -> None:
    """CA16 : l'aperçu accepte l'heure (brouillon de création et d'édition, même
    d'une règle « dès que faite », écart E6) ; les dates n'en dépendent pas."""
    client = await kanban_poubelles.client("parent_admin")
    brouillon = {
        "regle": "FREQ=DAILY",
        "base": "dates_fixes",
        "qui": VOLETS["qui"],
        "heure": "18:00",
    }
    avec = await client.ok("recurrence/apercu", **brouillon, heure_apparition="17:30")
    sans = await client.ok("recurrence/apercu", **brouillon)
    assert avec == sans
    assert avec["prochaines"][0]["date"] == "2026-11-30"
    edition = await client.ok(
        "recurrence/apercu",
        recurrence_id=kanban_poubelles.regles["poubelles"],
        regle="FREQ=WEEKLY;BYDAY=MO,TH",
        base="dates_fixes",
        qui={"mode": "tour_de_role", "membres": ["enfant_1", "enfant_2"]},
        heure="20:00",
        heure_apparition="17:30",
    )
    assert edition["carte_ouverte"] == kanban_poubelles.tickets["carte_1"]


async def test_instantane_et_evenements(kanban_poubelles: Kanban) -> None:
    """CA16 : chaque règle porte ``heure_apparition``, dans l'instantané et dans
    les événements."""
    client = await kanban_poubelles.client("invite")
    abonnement, instantane = await client.abonner()
    assert [r["heure_apparition"] for r in instantane["recurrences"]] == [None]
    await _volets(kanban_poubelles)
    evenements = await client.evenements_en_attente(abonnement)
    regles = [
        c["objet"]
        for e in evenements
        for c in e["changements"]
        if c["collection"] == "recurrence"
    ]
    assert regles[-1]["heure_apparition"] == "17:30"


# ---------------------------------------------------------------------------
# CA15 : refus
# ---------------------------------------------------------------------------


def _messages(k: Kanban) -> dict[str, dict[str, Any]]:
    return {
        "recurrence/creer": dict(VOLETS),
        "recurrence/modifier": {**k.regle_cible("volets"), "heure_apparition": "17:30"},
        "recurrence/apercu": {
            "regle": "FREQ=DAILY",
            "base": "dates_fixes",
            "qui": VOLETS["qui"],
            "heure": "18:00",
            "heure_apparition": "17:30",
        },
    }


@pytest.mark.parametrize(
    "commande", ["recurrence/creer", "recurrence/modifier", "recurrence/apercu"]
)
@pytest.mark.parametrize("valeur", ["25:00", "7h30", 1730, "17:30:00", "", True])
async def test_format_invalide(
    kanban_poubelles: Kanban, commande: str, valeur: Any
) -> None:
    """CA15 : un format invalide : ``invalid_format``, champ ``heure_apparition``,
    rien n'est écrit."""
    await _volets(kanban_poubelles)
    avant = copy.deepcopy(kanban_poubelles.manager._serialiser())
    parent = await kanban_poubelles.client("parent_admin")
    message = {**_messages(kanban_poubelles)[commande], "heure_apparition": valeur}
    erreur = await parent.erreur(commande, **message)
    assert erreur["code"] == "invalid_format"
    assert erreur["champs"] == ["heure_apparition"]
    assert kanban_poubelles.manager._serialiser() == avant


@pytest.mark.parametrize(
    "commande", ["recurrence/creer", "recurrence/modifier", "recurrence/apercu"]
)
async def test_echeance_plus_tot(kanban_poubelles: Kanban, commande: str) -> None:
    """CA15 : une échéance à 17:00 avec une apparition à 17:30 est refusée, dans
    les trois commandes ; l'égalité est acceptée."""
    await _volets(kanban_poubelles)
    avant = copy.deepcopy(kanban_poubelles.manager._serialiser())
    parent = await kanban_poubelles.client("parent_admin")
    message = _messages(kanban_poubelles)[commande]
    if commande == "recurrence/apercu":
        message["heure"] = "17:00"
    else:
        message["modele"] = {**VOLETS["modele"], "heure": "17:00"}
    erreur = await parent.erreur(commande, **message)
    assert erreur["code"] == "invalid_format"
    assert erreur["champs"] == ["heure_apparition"]
    assert kanban_poubelles.manager._serialiser() == avant
    if commande == "recurrence/apercu":
        message["heure"] = "17:30"
    else:
        message["modele"] = {**VOLETS["modele"], "heure": "17:30"}
    if commande == "recurrence/modifier":
        message.update(kanban_poubelles.regle_cible("volets"))
    await parent.ok(commande, **message)


async def test_echeance_seule_plus_tot_refusee(kanban_poubelles: Kanban) -> None:
    """CA15 : changer seulement l'échéance pour 17:00 est refusé sur le champ
    ``heure_apparition``."""
    await _volets(kanban_poubelles)
    parent = await kanban_poubelles.client("parent_admin")
    erreur = await parent.erreur(
        "recurrence/modifier",
        **kanban_poubelles.regle_cible("volets"),
        modele={**VOLETS["modele"], "heure": "17:00"},
    )
    assert (erreur["code"], erreur["champs"]) == (
        "invalid_format",
        ["heure_apparition"],
    )


async def test_des_que_faite_avec_heure_refuse(kanban_poubelles: Kanban) -> None:
    """CA15, H1 : une heure avec « dès que faite » (création, ou modification
    qui laisse l'heure) est refusée ; avec ``null``, le passage est accepté."""
    await _volets(kanban_poubelles)
    avant = copy.deepcopy(kanban_poubelles.manager._serialiser())
    parent = await kanban_poubelles.client("parent_admin")
    for commande, message in (
        ("recurrence/creer", {**VOLETS, "apparition": "des_que_faite"}),
        (
            "recurrence/modifier",
            {**kanban_poubelles.regle_cible("volets"), "apparition": "des_que_faite"},
        ),
        (
            "recurrence/modifier",
            {
                **kanban_poubelles.regle_cible("poubelles"),
                "heure_apparition": "17:30",
            },
        ),
    ):
        erreur = await parent.erreur(commande, **message)
        assert (erreur["code"], erreur["champs"]) == (
            "invalid_format",
            ["heure_apparition"],
        )
    assert kanban_poubelles.manager._serialiser() == avant
    resultat = await parent.ok(
        "recurrence/modifier",
        **kanban_poubelles.regle_cible("volets"),
        apparition="des_que_faite",
        heure_apparition=None,
    )
    assert resultat["ticket"]["occurrence"] == 1


# ---------------------------------------------------------------------------
# CA17 : droits
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("commande", ["recurrence/creer", "recurrence/modifier"])
@pytest.mark.parametrize(
    ("compte", "extra", "attendu"),
    [
        ("enfant_lie", {}, MSG_PARENT),
        ("tablette", E1, MSG_PARENT),
        ("tablette", {}, "choisissez d'abord l'enfant"),
        ("invite", {}, "Lecture seule"),
        ("supervisor", {}, "Lecture seule"),
    ],
)
async def test_heure_refusee_hors_parents(
    kanban_poubelles: Kanban,
    commande: str,
    compte: str,
    extra: dict[str, Any],
    attendu: str,
) -> None:
    """CA17 : seuls les parents règlent l'heure ; rien ne change après un refus."""
    await _volets(kanban_poubelles)
    manager = kanban_poubelles.manager
    recues: list[Publication] = []
    manager.ecouter(recues.append)
    avant = copy.deepcopy(manager._serialiser())
    client = await kanban_poubelles.client(compte)
    message = {**_messages(kanban_poubelles)[commande], "heure_apparition": "06:00"}
    erreur = await client.erreur(commande, **message, **extra)
    assert erreur["code"] == "unauthorized"
    assert attendu in erreur["message"]
    assert manager._serialiser() == avant
    assert recues == []


async def test_membre_archive_refuse(kanban_poubelles: Kanban) -> None:
    """CA17 : un compte lié à un membre archivé ne règle pas l'heure."""
    await _volets(
        kanban_poubelles, qui={"mode": "tour_de_role", "membres": ["enfant_1"]}
    )
    await kanban_poubelles.manager.async_archiver_membre("parent_b")
    client = await kanban_poubelles.client("parent")
    erreur = await client.erreur(
        "recurrence/modifier",
        **kanban_poubelles.regle_cible("volets"),
        heure_apparition=None,
    )
    assert erreur["code"] == "unauthorized"
    assert "archivé" in erreur["message"]
    assert cartes(kanban_poubelles.manager, kanban_poubelles.regles["volets"]) == []


async def test_parents_acceptes(kanban_poubelles: Kanban) -> None:
    """CA17 : parent lié (admin ou non) et admin non lié règlent l'heure."""
    await _volets(kanban_poubelles)
    for compte, heure in (
        ("parent", "17:45"),
        ("parent_admin", "17:50"),
        ("admin", "18:00"),
    ):
        client = await kanban_poubelles.client(compte)
        resultat = await client.ok(
            "recurrence/modifier",
            **kanban_poubelles.regle_cible("volets"),
            heure_apparition=heure,
        )
        assert resultat["recurrence"]["heure_apparition"] == heure


async def _carte_d_enfant(
    hass: HomeAssistant, k: Kanban, freezer: Any, membre: str = "enfant_1"
) -> Any:
    """Règle à tour de rôle d'un seul enfant, carte n° 1 née lundi à 17:30 ;
    mardi à 10 h, elle est encore ouverte."""
    regle = await _volets(k, qui={"mode": "tour_de_role", "membres": [membre]})
    await _passer(
        hass,
        freezer,
        "2026-11-30T16:30:00+00:00",
        relancer=False,
        naissances_seules=True,
    )
    freezer.move_to("2026-12-01T09:00:00+00:00")
    (carte,) = cartes(k.manager, regle)
    return regle, carte


@pytest.mark.parametrize(
    ("voie", "membre"),
    [
        ("tablette", "enfant_1"),
        ("carte_murale", "enfant_1"),
        ("enfant_lie", "enfant_2"),
        ("todo", "enfant_2"),
    ],
)
async def test_enfant_ne_fait_rien_naitre_avant_l_heure(
    hass: HomeAssistant, kanban_poubelles: Kanban, freezer: Any, voie: str, membre: str
) -> None:
    """CA17 : un enfant qui passe la dernière carte en Fait avant l'heure (tablette,
    carte murale, compte lié, case ``todo``) ne fait naître aucune carte avant
    l'heure ; la refaire après un retour en En cours non plus."""
    k = kanban_poubelles
    regle, carte = await _carte_d_enfant(hass, k, freezer, membre)

    async def deplacer(statut: str) -> None:
        cible = {"ticket_id": carte.id, "version": k.manager.ticket(carte.id).version}
        if voie == "todo":
            await appeler_todo(
                hass,
                "update_item",
                "todo.kanban_maison",
                k.utilisateurs["enfant_lie"],
                item=carte.id,
                status="completed" if statut == "fait" else "needs_action",
            )
        elif voie == "enfant_lie":
            client = await k.client("enfant_lie")
            await client.ok("ticket/deplacer", **cible, statut=statut)
        else:
            extra = {"mode_enfants": True} if voie == "carte_murale" else {}
            client = await k.client("tablette")
            await client.ok("ticket/deplacer", **cible, statut=statut, **E1, **extra)

    await deplacer("fait")
    assert k.manager.recurrence(regle).attendue_le.isoformat() == "2026-12-01"
    await deplacer("en_cours")
    await deplacer("fait")
    assert len(cartes(k.manager, regle)) == 1
    await _passer(
        hass,
        freezer,
        "2026-12-01T16:29:00+00:00",
        relancer=False,
        naissances_seules=True,
    )
    assert len(cartes(k.manager, regle)) == 1
    await _passer(
        hass,
        freezer,
        "2026-12-01T16:30:00+00:00",
        relancer=False,
        naissances_seules=True,
    )
    assert len(cartes(k.manager, regle)) == 2


async def test_apercu_d_un_enfant_ne_cree_rien(kanban_poubelles: Kanban) -> None:
    """CA17 : ``recurrence/apercu`` d'un enfant, avec une heure passée, n'écrit rien."""
    regle = await _volets(kanban_poubelles)
    avant = copy.deepcopy(kanban_poubelles.manager._serialiser())
    client = await kanban_poubelles.client("enfant_lie")
    apercu = await client.ok(
        "recurrence/apercu",
        recurrence_id=regle,
        regle="FREQ=DAILY",
        base="dates_fixes",
        qui=VOLETS["qui"],
        heure="18:00",
        heure_apparition="06:00",
    )
    assert apercu["prochaines"][0]["attendue"] is True
    assert kanban_poubelles.manager._serialiser() == avant


async def test_move_ticket_systeme_ne_fait_rien_naitre(
    hass: HomeAssistant, kanban_poubelles: Kanban, freezer: Any
) -> None:
    """CA17 : l'action ``move_ticket`` sans utilisateur pose la date attendue."""
    regle, carte = await _carte_d_enfant(hass, kanban_poubelles, freezer)
    await appeler_action(hass, "move_ticket", ticket_id=carte.id, statut="fait")
    assert len(cartes(kanban_poubelles.manager, regle)) == 1


# ---------------------------------------------------------------------------
# CA7 : annonces
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("heure", "echeance", "naissance", "differee", "annonce"),
    [
        ("17:30", "18:00", "2026-11-30T16:30:00+00:00", False, None),
        ("22:00", "22:30", "2026-11-30T21:00:00+00:00", False, None),
        (
            "06:00",
            "18:00",
            "2026-11-30T05:00:00+00:00",
            True,
            "2026-11-30T07:00:00+00:00",
        ),
    ],
)
async def test_annonce(
    hass: HomeAssistant,
    kanban_poubelles: Kanban,
    telephones: Telephones,
    freezer: Any,
    heure: str,
    echeance: str,
    naissance: str,
    differee: bool,
    annonce: str | None,
) -> None:
    """CA7 : à partir de 08:00, « À votre tour » part à la naissance (22:00 aussi,
    repli Q2) ; avant 08:00, la carte naît avec l'annonce différée, annoncée à
    08:00, une seule fois. Les parents seulement (Q1)."""
    k = kanban_poubelles
    # La règle est créée le dimanche soir : sa carte n° 1 attend lundi.
    freezer.move_to("2026-11-29T20:00:00+00:00")
    regle = await _volets(
        k,
        heure_apparition=heure,
        modele={**VOLETS["modele"], "heure": echeance},
    )
    assert cartes(k.manager, regle) == []
    await _attendre(hass)
    telephones.vider()
    await _passer(hass, freezer, naissance, relancer=False, naissances_seules=True)
    (carte,) = cartes(k.manager, regle)
    assert (carte.assignes, carte.annonce_differee) == (("parent_b",), differee)
    if annonce is not None:
        assert telephones.tous() == []
        await _passer(hass, freezer, annonce, relancer=True)
    assert _titres(telephones, TELEPHONE_B) == [TOUR]
    assert telephones.recus(TELEPHONE_A) == []
    await _passer(hass, freezer, "2026-11-30T23:30:00+00:00", relancer=True)
    assert _titres(telephones, TELEPHONE_B) == [TOUR]


async def test_tache_a_prendre_a_l_heure(
    hass: HomeAssistant, kanban_poubelles: Kanban, telephones: Telephones, freezer: Any
) -> None:
    """CA7 : une carte de groupe suit la même règle : « Tâche à prendre » à 17:30."""
    k = kanban_poubelles
    await _volets(
        k,
        qui={"mode": "premier", "membres": []},
        modele={**VOLETS["modele"], "groupe": "tout_le_monde"},
    )
    await _attendre(hass)
    telephones.vider()
    await _passer(
        hass,
        freezer,
        "2026-11-30T16:29:00+00:00",
        relancer=False,
        naissances_seules=True,
    )
    assert telephones.tous() == []
    await _passer(
        hass,
        freezer,
        "2026-11-30T16:30:00+00:00",
        relancer=False,
        naissances_seules=True,
    )
    assert "Kanban · Tâche à prendre" in _titres(telephones, TELEPHONE_B)


async def test_geste_avant_huit_heures_annonce_tout_de_suite(
    hass: HomeAssistant, kanban_poubelles: Kanban, telephones: Telephones, freezer: Any
) -> None:
    """CA7, H3 : à 06:30, Parent A vide l'heure : la carte naît (geste) et Parent B
    est prévenu tout de suite."""
    k = kanban_poubelles
    freezer.move_to("2026-11-29T20:00:00+00:00")
    await _volets(k)
    await _attendre(hass)
    telephones.vider()
    freezer.move_to("2026-11-30T05:30:00+00:00")
    parent = await k.client("parent_admin")
    resultat = await parent.ok(
        "recurrence/modifier", **k.regle_cible("volets"), heure_apparition=None
    )
    assert resultat["ticket"]["annonce_differee"] is False
    await _attendre(hass)
    assert _titres(telephones, TELEPHONE_B) == [TOUR]


# ---------------------------------------------------------------------------
# CA13 : concurrence
# ---------------------------------------------------------------------------


async def test_modification_entre_declenchement_et_passage(
    hass: HomeAssistant, kanban_poubelles: Kanban, freezer: Any
) -> None:
    """CA13 : la minuterie de 17:30 part ; avant que le passage s'exécute, un
    parent avance l'heure à 18:00 : rien à 17:30, une carte à 18:00."""
    k = kanban_poubelles
    regle = await _volets(k)
    travail = hass.data[CLE_TRAVAIL]
    freezer.move_to("2026-11-30T16:30:00+00:00")
    travail._sur_apparition(None)  # tâche du passage créée, pas encore lancée
    await k.manager.async_modifier_recurrence(regle, heure_apparition="18:00")
    await _attendre(hass)
    assert cartes(k.manager, regle) == []
    assert travail.apparition_visee.isoformat() == "2026-11-30T17:00:00+00:00"
    await _passer(
        hass,
        freezer,
        "2026-11-30T17:00:00+00:00",
        relancer=False,
        naissances_seules=True,
    )
    assert len(cartes(k.manager, regle)) == 1


async def test_passage_puis_modification_perimee(
    hass: HomeAssistant, kanban_poubelles: Kanban, freezer: Any
) -> None:
    """CA13 : la carte naît, puis une modification lue avant : version_conflict."""
    k = kanban_poubelles
    regle = await _volets(k)
    lue = k.regle_cible("volets")
    await _passer(
        hass,
        freezer,
        "2026-11-30T16:30:00+00:00",
        relancer=False,
        naissances_seules=True,
    )
    avant = k.manager._serialiser()
    parent = await k.client("parent_admin")
    erreur = await parent.erreur("recurrence/modifier", **lue, heure_apparition="18:00")
    assert erreur["code"] == "version_conflict"
    assert k.manager._serialiser() == avant
    assert len(cartes(k.manager, regle)) == 1


@pytest.mark.parametrize("geste", ["vider", "arreter", "des_que_faite"])
async def test_geste_puis_passage(
    hass: HomeAssistant, kanban_poubelles: Kanban, freezer: Any, geste: str
) -> None:
    """CA13 : vider l'heure, passer en « dès que faite » (la carte naît au
    geste) ou arrêter la règle, puis le passage : jamais deux cartes."""
    k = kanban_poubelles
    regle = await _volets(k)
    freezer.move_to("2026-11-30T16:29:59+00:00")
    if geste == "vider":
        await k.manager.async_modifier_recurrence(regle, heure_apparition=None)
    elif geste == "des_que_faite":
        await k.manager.async_modifier_recurrence(
            regle, apparition="des_que_faite", heure_apparition=None
        )
    else:
        await k.manager.async_activer_recurrence(regle, False)
    await _passer(
        hass,
        freezer,
        "2026-11-30T16:30:00+00:00",
        relancer=False,
        naissances_seules=True,
    )
    assert len(cartes(k.manager, regle)) == (0 if geste == "arreter" else 1)
