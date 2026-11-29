"""Comptes HA et écrans partagés réglables dans le panneau (lot P1-d).

CA13 (``utilisateurs``), CA14 (``ecrans/modifier``), CA15 (une seule source
de vérité : ``entry.options``, événement ``ecrans``).
"""

from __future__ import annotations

from typing import Any
from unittest.mock import patch

from homeassistant.auth.const import GROUP_ID_USER
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial.const import OPTION_ECRANS_PARTAGES
from custom_components.kanban_familial.ecrans import (
    comptes_refuses,
    raisons_non_conforme,
    valider_ecrans,
)
from custom_components.kanban_familial.exceptions import ErreurValidation

from .common import MockUser
from .conftest import Kanban

EVENEMENT_ECRANS = {
    "collection": "ecrans",
    "action": "modifie",
    "id": None,
    "objet": None,
}


def _code(erreur: dict[str, Any], code: str) -> None:
    assert erreur["code"] == code, erreur


async def _invite2(kanban: Kanban) -> MockUser:
    """Compte ordinaire non lié de plus (lecteur)."""
    groupe = await kanban.hass.auth.async_get_group(GROUP_ID_USER)
    utilisateur = MockUser(name="Invité 2", groups=[groupe]).add_to_hass(kanban.hass)
    kanban.utilisateurs["invite2"] = utilisateur
    return utilisateur


# ---------------------------------------------------------------------------
# CA13 : utilisateurs
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("nom", ["parent_admin", "parent", "admin"])
async def test_utilisateurs_pour_un_parent(kanban: Kanban, nom: str) -> None:
    """CA13 : liste des comptes non système, avec les indicateurs, sans login."""
    client = await kanban.client(nom)
    liste = (await client.ok("utilisateurs"))["utilisateurs"]
    par_id = {u["id"]: u for u in liste}
    u = kanban.utilisateurs
    assert u["supervisor"].id not in par_id
    assert not any(c.get("system_generated") for c in liste)
    for compte in liste:
        assert set(compte) == {
            "id",
            "nom",
            "admin",
            "actif",
            "ecran",
            "membre_id",
            "eligible_ecran",
            "raisons",
        }
    assert par_id[u["tablette"].id] == {
        "id": u["tablette"].id,
        "nom": "Tablette",
        "admin": False,
        "actif": True,
        "ecran": True,
        "membre_id": None,
        "eligible_ecran": True,
        "raisons": [],
    }
    assert par_id[u["parent_admin"].id]["raisons"] == ["admin", "lie"]
    assert par_id[u["parent_admin"].id]["membre_id"] == "parent_a"
    assert par_id[u["parent"].id]["raisons"] == ["lie"]
    assert par_id[u["admin"].id]["raisons"] == ["admin"]
    assert par_id[u["invite"].id]["eligible_ecran"] is True


async def test_utilisateurs_ecran_inexistant_signale(kanban: Kanban) -> None:
    """CA13 : un écran déclaré mais inexistant est ajouté à la fin, signalé."""
    kanban.hass.config_entries.async_update_entry(
        kanban.entree,
        options={
            OPTION_ECRANS_PARTAGES: [kanban.utilisateurs["tablette"].id, "fantome"]
        },
    )
    parent = await kanban.client("parent")
    liste = (await parent.ok("utilisateurs"))["utilisateurs"]
    assert liste[-1] == {
        "id": "fantome",
        "nom": "fantome",
        "admin": False,
        "actif": False,
        "ecran": True,
        "membre_id": None,
        "eligible_ecran": False,
        "raisons": ["inexistant"],
    }


async def test_utilisateurs_refuse(kanban: Kanban) -> None:
    """CA13 : enfant, écran, lecteur et utilisateur système refusés."""
    for nom in ("enfant_lie", "tablette", "invite", "supervisor"):
        client = await kanban.client(nom)
        _code(await client.erreur("utilisateurs"), "unauthorized")
    # Lecture : au_nom_de n'y est pas un champ (refus par le schéma).
    tablette = await kanban.client("tablette")
    erreur = await tablette.erreur("utilisateurs", au_nom_de="enfant_1")
    _code(erreur, "invalid_format")
    assert erreur["champs"] == ["au_nom_de"]


# ---------------------------------------------------------------------------
# CA14, CA15 : ecrans/modifier
# ---------------------------------------------------------------------------


async def test_parent_non_admin_declare_un_ecran(kanban: Kanban) -> None:
    """CA14, CA15 : options mises à jour sans rechargement ; profil écran tout de suite."""
    manager = kanban.manager
    invite = kanban.utilisateurs["invite"]
    tablette_id = kanban.utilisateurs["tablette"].id
    client_invite = await kanban.client("invite")
    abo_invite, instantane = await client_invite.abonner()
    assert instantane["moi"]["profil"] == "lecteur"
    parent = await kanban.client("parent")
    abo_parent, _ = await parent.abonner()

    resultat = await parent.ok(
        "ecrans/modifier", ecrans_partages=[tablette_id, invite.id, invite.id]
    )
    assert resultat == {OPTION_ECRANS_PARTAGES: [tablette_id, invite.id]}
    await kanban.hass.async_block_till_done()
    assert kanban.entree.options[OPTION_ECRANS_PARTAGES] == [tablette_id, invite.id]
    assert kanban.entree.state is ConfigEntryState.LOADED
    assert kanban.manager is manager

    # Événement « ecrans » reçu par chaque abonné, puis moi relu sans réabonnement.
    (evenement,) = await client_invite.evenements_en_attente(abo_invite)
    assert evenement["changements"] == [EVENEMENT_ECRANS]
    assert (await client_invite.ok("tableau"))["moi"]["profil"] == "ecran"
    (evenement,) = await parent.evenements_en_attente(abo_parent)
    assert evenement["changements"] == [EVENEMENT_ECRANS]
    # L'abonnement de l'invité continue : un changement lui parvient.
    await parent.ok("ticket/modifier", **kanban.cible("e1"), titre="Ranger")
    (evenement,) = await client_invite.evenements_en_attente(abo_invite)
    assert evenement["changements"][0]["collection"] == "ticket"

    # Retrait : l'invité redevient lecteur.
    await parent.ok("ecrans/modifier", ecrans_partages=[tablette_id])
    await kanban.hass.async_block_till_done()
    assert (await client_invite.ok("tableau"))["moi"]["profil"] == "lecteur"


@pytest.mark.parametrize(
    "compte", ["admin", "parent", "supervisor", "desactive", "inconnu"]
)
async def test_compte_non_conforme_refuse(kanban: Kanban, compte: str) -> None:
    """CA14, CL18 : administrateur, lié, système, désactivé ou inconnu : refus."""
    if compte == "desactive":
        groupe = await kanban.hass.auth.async_get_group(GROUP_ID_USER)
        ident = (
            MockUser(name="Ancien", groups=[groupe], is_active=False)
            .add_to_hass(kanban.hass)
            .id
        )
    elif compte == "inconnu":
        ident = "inconnu"
    else:
        ident = kanban.utilisateurs[compte].id
    avant = dict(kanban.entree.options)
    parent = await kanban.client("parent")
    erreur = await parent.erreur(
        "ecrans/modifier",
        ecrans_partages=[kanban.utilisateurs["tablette"].id, ident],
    )
    _code(erreur, "invalid_format")
    assert erreur["champs"] == ["ecrans_partages"]
    assert erreur["message"].startswith("ecrans_partages : compte non conforme : ")
    assert dict(kanban.entree.options) == avant


async def test_message_compte_admin(kanban: Kanban) -> None:
    """Message de la table 5.8 : nom du compte et raison en clair."""
    parent = await kanban.client("parent")
    erreur = await parent.erreur(
        "ecrans/modifier", ecrans_partages=[kanban.utilisateurs["admin"].id]
    )
    assert erreur["message"] == (
        "ecrans_partages : compte non conforme : Admin (administrateur)"
    )


async def test_ecran_devenu_non_conforme_garde(kanban: Kanban) -> None:
    """CA14, CL19 : un écran déjà déclaré, devenu lié, reste accepté et signalé."""
    tablette_id = kanban.utilisateurs["tablette"].id
    await kanban.manager.async_creer_membre(
        "Parent C", "parent", "#777777", utilisateur_id=tablette_id
    )
    invite2 = await _invite2(kanban)
    parent = await kanban.client("parent")
    liste = (await parent.ok("utilisateurs"))["utilisateurs"]
    tablette = next(u for u in liste if u["id"] == tablette_id)
    assert (tablette["ecran"], tablette["eligible_ecran"], tablette["raisons"]) == (
        True,
        False,
        ["lie"],
    )
    resultat = await parent.ok(
        "ecrans/modifier", ecrans_partages=[tablette_id, invite2.id]
    )
    assert resultat[OPTION_ECRANS_PARTAGES] == [tablette_id, invite2.id]
    await parent.ok("ecrans/modifier", ecrans_partages=[invite2.id])
    assert kanban.entree.options[OPTION_ECRANS_PARTAGES] == [invite2.id]


async def test_ecrans_modifier_refuse_aux_non_parents(kanban: Kanban) -> None:
    """CA14 : enfant, écran (avec ou sans enfant) et lecteur : unauthorized."""
    avant = dict(kanban.entree.options)
    invite_id = kanban.utilisateurs["invite"].id
    for nom, extra in (
        ("enfant_lie", {}),
        ("tablette", {"au_nom_de": "enfant_1"}),
        ("tablette", {}),
        ("invite", {}),
        ("supervisor", {}),
    ):
        client = await kanban.client(nom)
        _code(
            await client.erreur(
                "ecrans/modifier", ecrans_partages=[invite_id], **extra
            ),
            "unauthorized",
        )
    assert dict(kanban.entree.options) == avant


async def test_reverification_apres_l_attente(kanban: Kanban) -> None:
    """R13 : le parent perd ses droits pendant async_get_users : refus, rien écrit."""
    manager = kanban.manager
    auth = kanban.hass.auth
    origine = auth.async_get_users

    async def lecture_lente() -> Any:
        await manager.async_modifier_membre("parent_b", utilisateur_id=None)
        return await origine()

    parent = await kanban.client("parent")
    avant = dict(kanban.entree.options)
    with patch.object(auth, "async_get_users", lecture_lente):
        erreur = await parent.erreur(
            "ecrans/modifier", ecrans_partages=[kanban.utilisateurs["invite"].id]
        )
    _code(erreur, "unauthorized")
    assert dict(kanban.entree.options) == avant


async def test_evenement_depuis_le_flux_d_options(
    hass: HomeAssistant, kanban: Kanban
) -> None:
    """CA15 : le flux d'options publie aussi « ecrans », avec la même clé."""
    tablette = await kanban.client("tablette")
    abonnement, _ = await tablette.abonner()
    resultat = await hass.config_entries.options.async_init(kanban.entree.entry_id)
    await hass.config_entries.options.async_configure(
        resultat["flow_id"], {OPTION_ECRANS_PARTAGES: []}
    )
    await hass.async_block_till_done()
    (evenement,) = await tablette.evenements_en_attente(abonnement)
    assert evenement["changements"] == [EVENEMENT_ECRANS]
    assert (await tablette.ok("tableau"))["moi"]["profil"] == "lecteur"


# ---------------------------------------------------------------------------
# Module ecrans (règles communes)
# ---------------------------------------------------------------------------


class _Compte:
    def __init__(
        self,
        ident: str,
        *,
        actif: bool = True,
        admin: bool = False,
        systeme: bool = False,
        nom: str | None = None,
    ) -> None:
        self.id = ident
        self.name = nom
        self.is_active = actif
        self.is_admin = admin
        self.system_generated = systeme


def test_valider_ecrans_unitaire() -> None:
    """CA15 : raisons, nouveaux comptes contrôlés, anciens gardés, dédoublonnage."""
    comptes: dict[str, Any] = {
        "tab": _Compte("tab", nom="Tablette"),
        "adm": _Compte("adm", admin=True, nom="Admin"),
        "off": _Compte("off", actif=False),
        "sys": _Compte("sys", systeme=True),
        "lie": _Compte("lie"),
    }
    lies = {"lie"}
    assert raisons_non_conforme("tab", comptes["tab"], lies) == []
    assert raisons_non_conforme("x", None, lies) == ["inexistant"]
    assert raisons_non_conforme("adm", comptes["adm"], lies) == ["admin"]
    assert raisons_non_conforme("off", comptes["off"], lies) == ["desactive"]
    assert raisons_non_conforme("sys", comptes["sys"], lies) == ["systeme"]
    assert raisons_non_conforme("lie", comptes["lie"], lies) == ["lie"]
    assert valider_ecrans(["tab", "tab"], [], comptes, lies) == ["tab"]
    # Un compte déjà déclaré, même non conforme, est gardé.
    assert valider_ecrans(["adm", "tab"], ["adm"], comptes, lies) == ["adm", "tab"]
    assert comptes_refuses(["adm", "off", "tab"], [], comptes, lies) == ["adm", "off"]
    with pytest.raises(ErreurValidation) as erreur:
        valider_ecrans(["off", "x"], [], comptes, lies)
    assert erreur.value.champ == "ecrans_partages"
    assert str(erreur.value) == (
        "ecrans_partages : compte non conforme : off (désactivé), x (inexistant)"
    )
