"""Téléphones des parents et commandes de notification (lot P2-b, 3.9) : CA16, CA21."""

from __future__ import annotations

from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import entity_registry as er
import pytest
from pytest_homeassistant.common import async_mock_service

from custom_components.kanban_familial.const import TypeNotification
from custom_components.kanban_familial.langues import TEXTES
from custom_components.kanban_familial.notifications import (
    Cible,
    Envoi,
    async_envoyer,
    async_tester,
    cibles,
)

from .common import appeler_action
from .conftest import (
    TELEPHONE_A,
    TELEPHONE_B,
    Kanban,
    Telephones,
    installer_telephone,
)

# Lot P3-f : textes français (système HA en français, réglage « auto »).
pytestmark = pytest.mark.usefixtures("langue_fr")


async def test_par_la_personne_et_par_le_compte(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA16 : Parent A par sa personne, Parent B par son compte."""
    manager = kanban.manager
    assert cibles(hass, manager.membre("parent_a")) == [Cible(service=TELEPHONE_A)]
    assert cibles(hass, manager.membre("parent_b")) == [Cible(service=TELEPHONE_B)]


async def test_union_sans_doublon(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA16 : la même app trouvée par la personne et par le compte : une cible."""
    manager = kanban.manager
    tracker_b = er.async_get(hass).async_get_entity_id(
        "device_tracker", "mobile_app", "appareil_b"
    )
    hass.states.async_set("person.parent_b", "home", {"device_trackers": [tracker_b]})
    await manager.async_modifier_membre("parent_b", person="person.parent_b")
    # Un second téléphone enregistré par le compte de Parent B.
    await installer_telephone(
        hass, "Tablette perso", kanban.utilisateurs["parent"].id, "appareil_c"
    )
    assert cibles(hass, manager.membre("parent_b")) == [
        Cible(service=TELEPHONE_B),
        Cible(service="notify.mobile_app_tablette_perso"),
    ]


async def test_tracker_qui_n_est_pas_un_telephone(
    hass: HomeAssistant, kanban: Kanban
) -> None:
    """CA16 : un tracker GPS d'une autre intégration est ignoré."""
    registre = er.async_get(hass)
    gps = registre.async_get_or_create("device_tracker", "gpslogger", "gps_a")
    hass.states.async_set(
        "person.parent_a", "home", {"device_trackers": [gps.entity_id, "inconnu"]}
    )
    await kanban.manager.async_modifier_membre("parent_a", person="person.parent_a")
    assert cibles(hass, kanban.manager.membre("parent_a")) == []


async def test_repli_sur_l_entite_notify(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA16 : sans service hérité, l'entité notify de l'app, sans lien."""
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
    membre = kanban.manager.membre("parent_a")
    assert cibles(hass, membre) == [Cible(entity_id=entite.entity_id)]
    assert not cibles(hass, membre)[0].lien

    await appeler_action(
        hass, "assign_ticket", ticket_id=kanban.tickets["e1"], assignes=["parent_a"]
    )
    await hass.async_block_till_done(wait_background_tasks=True)
    assert [dict(a.data) for a in envoyes] == [
        {
            "entity_id": entite.entity_id,
            "title": "Kanban · Nouvelle tâche",
            "message": "Une automatisation vous confie « Ranger la chambre » (Maison).",
        }
    ]


async def test_aucun_telephone(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA16 : ni personne ni app : aucune cible, aucune erreur."""
    assert cibles(hass, kanban.manager.membre("parent_a")) == []
    await appeler_action(
        hass, "assign_ticket", ticket_id=kanban.tickets["e1"], assignes=["parent_a"]
    )
    await hass.async_block_till_done(wait_background_tasks=True)


async def test_jamais_un_enfant_ni_un_archive(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA16 : enfant, membre archivé : jamais destinataires, même avec une app."""
    manager = kanban.manager
    await installer_telephone(
        hass, "Telephone enfant", kanban.utilisateurs["enfant_lie"].id, "appareil_e"
    )
    assert cibles(hass, manager.membre("enfant_2")) == []
    await manager.async_archiver_membre("parent_b")
    assert cibles(hass, manager.membre("parent_b")) == []


async def test_nom_d_appareil_accentue(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA16 : le service vient du slug du nom de l'appareil."""
    await installer_telephone(
        hass, "Téléphone de Parent A", kanban.utilisateurs["parent_admin"].id, "x1"
    )
    assert cibles(hass, kanban.manager.membre("parent_a")) == [
        Cible(service="notify.mobile_app_telephone_de_parent_a")
    ]


async def _telephone_avec_entite(
    hass: HomeAssistant, nom: str, utilisateur_id: str | None, appareil: str
) -> str:
    """Une app sans service hérité propre, avec son entité notify ; son entity_id."""
    entree, _tracker, _ = await installer_telephone(
        hass, nom, utilisateur_id, appareil, service=False
    )
    return (
        er.async_get(hass)
        .async_get_or_create("notify", "mobile_app", appareil, config_entry=entree)
        .entity_id
    )


async def test_meme_nom_deux_fois(hass: HomeAssistant, kanban: Kanban) -> None:
    """CL11 : une app réinstallée (même nom) : chaque entrée par son entité."""
    utilisateur = kanban.utilisateurs["parent_admin"].id
    entites = [
        await _telephone_avec_entite(hass, "Telephone A", utilisateur, appareil)
        for appareil in ("x1", "x2")
    ]
    # Le service hérité existe, mais il ne vise qu'une des deux entrées.
    async_mock_service(hass, "notify", "mobile_app_telephone_a")
    assert cibles(hass, kanban.manager.membre("parent_a")) == [
        Cible(entity_id=entite) for entite in entites
    ]


@pytest.mark.parametrize("noms", [("Pixel 8", "Pixel 8"), ("Pixel 8", "Pixel-8")])
async def test_deux_parents_meme_appareil(
    hass: HomeAssistant, kanban: Kanban, noms: tuple[str, str]
) -> None:
    """CL11 : deux parents, deux apps au même nom (ou au même slug).

    Le service hérité ``notify.mobile_app_pixel_8`` ne vise qu'un des deux
    téléphones : chaque parent est notifié par l'entité de sa propre app, et
    le service partagé n'est jamais appelé.
    """
    entite_a = await _telephone_avec_entite(
        hass, noms[0], kanban.utilisateurs["parent_admin"].id, "pixel_a"
    )
    entite_b = await _telephone_avec_entite(
        hass, noms[1], kanban.utilisateurs["parent"].id, "pixel_b"
    )
    partage = async_mock_service(hass, "notify", "mobile_app_pixel_8")
    envoyes = async_mock_service(hass, "notify", "send_message")
    manager = kanban.manager
    assert cibles(hass, manager.membre("parent_a")) == [Cible(entity_id=entite_a)]
    assert cibles(hass, manager.membre("parent_b")) == [Cible(entity_id=entite_b)]

    await appeler_action(
        hass,
        "assign_ticket",
        ticket_id=kanban.tickets["e1"],
        assignes=["parent_a", "parent_b"],
    )
    await hass.async_block_till_done(wait_background_tasks=True)
    assert partage == []
    assert sorted(appel.data["entity_id"] for appel in envoyes) == sorted(
        [entite_a, entite_b]
    )

    client = await kanban.client("parent")
    destinataires = await client.ok("notifications/destinataires")
    assert [d["cibles"] for d in destinataires["destinataires"]] == [
        [{"service": entite_a, "lien": False}],
        [{"service": entite_b, "lien": False}],
    ]


@pytest.mark.parametrize("commande", ["envoyer", "tester"])
async def test_app_du_meme_nom_ajoutee_pendant_l_envoi(
    hass: HomeAssistant, kanban: Kanban, commande: str
) -> None:
    """CL11 : chaque cible est résolue juste avant son appel.

    Parent A a deux apps, « Tel A1 » puis « Pixel 8 ». Pendant l'envoi à la
    première, Parent B enregistre une app « Pixel 8 ». Le service hérité
    ``notify.mobile_app_pixel_8`` ne vise alors plus sûrement le téléphone de
    Parent A : il n'est plus appelé, et Parent A est notifié par l'entité de
    son app.
    """
    utilisateur_a = kanban.utilisateurs["parent_admin"].id
    utilisateur_b = kanban.utilisateurs["parent"].id
    membre_a = kanban.manager.membre("parent_a")
    await installer_telephone(hass, "Tel A1", utilisateur_a, "a1", service=False)
    entree_a2, _tracker, partage = await installer_telephone(
        hass, "Pixel 8", utilisateur_a, "a2"
    )
    entite_a2 = (
        er.async_get(hass)
        .async_get_or_create("notify", "mobile_app", "a2", config_entry=entree_a2)
        .entity_id
    )
    envoyes = async_mock_service(hass, "notify", "send_message")
    premiers: list[ServiceCall] = []

    async def premier(appel: ServiceCall) -> None:
        # L'app de Parent B s'enregistre pendant le premier envoi.
        premiers.append(appel)
        await installer_telephone(hass, "Pixel 8", utilisateur_b, "b1", service=False)

    hass.services.async_register("notify", "mobile_app_tel_a1", premier)
    assert cibles(hass, membre_a) == [
        Cible(service="notify.mobile_app_tel_a1"),
        Cible(service="notify.mobile_app_pixel_8"),
    ]

    if commande == "envoyer":
        envoi = Envoi(
            type=TypeNotification.ASSIGNATION,
            membre=membre_a,
            titre="Kanban",
            message="Un ticket",
            ticket_id=kanban.tickets["e1"],
        )
        assert await async_envoyer(hass, [envoi], None) == []
    else:
        assert await async_tester(hass, membre_a, None, TEXTES["fr"]) == {
            "envoyees": ["notify.mobile_app_tel_a1", entite_a2],
            "erreurs": [],
        }
    assert len(premiers) == 1
    assert partage == []
    assert [appel.data["entity_id"] for appel in envoyes] == [entite_a2]


# ---------------------------------------------------------------------------
# CA21 : commandes WebSocket
# ---------------------------------------------------------------------------


async def test_destinataires(kanban: Kanban, telephones: Telephones) -> None:
    """CA21 : chaque parent actif, ses cibles et ses préférences."""
    await kanban.manager.async_modifier_membre(
        "parent_b", notifications_coupees=["idee"]
    )
    client = await kanban.client("parent")
    assert await client.ok("notifications/destinataires") == {
        "destinataires": [
            {
                "membre_id": "parent_a",
                "cibles": [{"service": TELEPHONE_A, "lien": True}],
                "notifications_coupees": [],
            },
            {
                "membre_id": "parent_b",
                "cibles": [{"service": TELEPHONE_B, "lien": True}],
                "notifications_coupees": ["idee"],
            },
        ]
    }


async def test_tester(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA21 : message de test au parent visé, sans lien ; aucune donnée changée."""
    versions = {t.id: t.version for t in kanban.manager.tickets()}
    client = await kanban.client("parent")
    assert await client.ok("notifications/tester", membre_id="parent_a") == {
        "envoyees": [TELEPHONE_A],
        "erreurs": [],
    }
    assert telephones.recus(TELEPHONE_A) == [
        {
            "title": "Kanban · Test",
            "message": "Les notifications du Kanban arrivent bien sur ce téléphone.",
            "data": {"tag": "kanban_familial_test", "group": "kanban_familial"},
        }
    ]
    assert telephones.recus(TELEPHONE_B) == []
    assert {t.id: t.version for t in kanban.manager.tickets()} == versions


async def test_tester_en_erreur(
    hass: HomeAssistant, kanban: Kanban, telephones: Telephones
) -> None:
    """CA21 : un service en échec est rendu dans erreurs."""

    async def casse(_appel: ServiceCall) -> None:
        raise HomeAssistantError("hors ligne")

    hass.services.async_register("notify", "mobile_app_telephone_b", casse)
    client = await kanban.client("parent_admin")
    assert await client.ok("notifications/tester", membre_id="parent_b") == {
        "envoyees": [],
        "erreurs": [{"service": TELEPHONE_B, "message": "hors ligne"}],
    }


@pytest.mark.parametrize(
    ("membre_id", "code"),
    [("inconnu", "not_found"), ("enfant_1", "invalid_format")],
)
async def test_tester_membre_refuse(kanban: Kanban, membre_id: str, code: str) -> None:
    """CA21 : membre inconnu, ou pas un parent actif."""
    client = await kanban.client("parent")
    erreur = await client.erreur("notifications/tester", membre_id=membre_id)
    assert erreur["code"] == code
    if code == "invalid_format":
        assert erreur["champs"] == ["membre_id"]


@pytest.mark.parametrize("nom", ["enfant_lie", "tablette", "invite", "supervisor"])
@pytest.mark.parametrize(
    ("commande", "champs"),
    [
        ("notifications/destinataires", {}),
        ("notifications/tester", {"membre_id": "parent_a"}),
    ],
)
async def test_reserve_aux_parents(
    kanban: Kanban,
    telephones: Telephones,
    nom: str,
    commande: str,
    champs: dict[str, str],
) -> None:
    """CA21 : enfant, écran, lecteur, Supervisor : unauthorized, rien d'envoyé."""
    client = await kanban.client(nom)
    erreur = await client.erreur(commande, **champs)
    assert erreur["code"] == "unauthorized"
    assert telephones.tous() == []


async def test_reglages_et_preferences_websocket(kanban: Kanban) -> None:
    """CA23 : notifier_* et notifications_coupees par l'API ; refus de schéma."""
    client = await kanban.client("parent")
    resultat = await client.ok(
        "reglages/modifier", notifier_idee=False, notifier_relance=False
    )
    assert resultat["reglages"]["notifier_idee"] is False
    assert resultat["reglages"]["notifier_assignation"] is True
    erreur = await client.erreur("reglages/modifier", notifier_idee="non")
    assert erreur["code"] == "invalid_format"

    membre = await client.ok(
        "membre/modifier",
        membre_id="parent_a",
        notifications_coupees=["relance", "assignation"],
    )
    assert membre["membre"]["notifications_coupees"] == ["assignation", "relance"]
    for valeur in (["inconnu"], ["idee", "idee"], "idee"):
        erreur = await client.erreur(
            "membre/modifier", membre_id="parent_a", notifications_coupees=valeur
        )
        assert erreur["code"] == "invalid_format"
    cree = await client.ok(
        "membre/creer",
        prenom="Parent C",
        role="parent",
        couleur="#123456",
        notifications_coupees=["idee"],
    )
    assert cree["membre"]["notifications_coupees"] == ["idee"]
    # Seule notifications_coupees : un champ à modifier suffit.
    await client.ok("membre/modifier", membre_id="parent_c", notifications_coupees=[])


@pytest.mark.parametrize(
    ("commande", "champs"),
    [
        ("ticket/creer", {"titre": "x", "projet": "maison", "cree_par_systeme": True}),
        ("ticket/modifier", {"cree_par_systeme": True}),
        (
            "ticket/modifier",
            {"attente": {"motif": "m", "relance_le": None, "relance_faite": True}},
        ),
    ],
)
async def test_champs_geres_refuses(
    kanban: Kanban, commande: str, champs: dict[str, object]
) -> None:
    """CA9, CA23 : cree_par_systeme et relance_faite ne s'envoient pas."""
    client = await kanban.client("parent_admin")
    if commande == "ticket/modifier":
        champs = {**kanban.cible("attente"), **champs}
    erreur = await client.erreur(commande, **champs)
    assert erreur["code"] == "invalid_format"
