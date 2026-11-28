"""Flux d'options « écrans partagés » (section 6.7 de l'analyse P1-b, CA3)."""

from __future__ import annotations

from typing import Any

from homeassistant.auth.const import GROUP_ID_ADMIN
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType, InvalidData
import pytest

from custom_components.kanban_familial.const import OPTION_ECRANS_PARTAGES

from .common import DOMAIN, MockConfigEntry, MockUser
from .conftest import Kanban


def _libelles(resultat: dict[str, Any]) -> dict[str, str]:
    """Libellé de chaque compte proposé."""
    ((_, selecteur),) = resultat["data_schema"].schema.items()
    return {o["value"]: o["label"] for o in selecteur.config["options"]}


def _choix(resultat: dict[str, Any]) -> tuple[list[str], list[str] | None]:
    """Valeurs proposées et valeur suggérée du champ ecrans_partages."""
    ((cle, selecteur),) = resultat["data_schema"].schema.items()
    assert str(cle) == OPTION_ECRANS_PARTAGES
    assert selecteur.config["multiple"] is True
    valeurs = [option["value"] for option in selecteur.config["options"]]
    suggestion = (cle.description or {}).get("suggested_value")
    return valeurs, suggestion


async def test_formulaire(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA3 : ni administrateurs, ni utilisateurs système, ni comptes liés."""
    u = kanban.utilisateurs
    inactif = MockUser(name="Ancien compte", is_active=False).add_to_hass(hass)
    resultat = await hass.config_entries.options.async_init(kanban.entree.entry_id)
    assert resultat["type"] is FlowResultType.FORM
    assert resultat["step_id"] == "init"
    valeurs, suggestion = _choix(resultat)
    assert set(valeurs) == {u["tablette"].id, u["invite"].id}
    for exclu in ("parent_admin", "parent", "admin", "enfant_lie", "supervisor"):
        assert u[exclu].id not in valeurs, exclu
    assert inactif.id not in valeurs
    assert suggestion == [u["tablette"].id]


async def test_enregistrement_sans_rechargement(
    hass: HomeAssistant, kanban: Kanban
) -> None:
    """CA3 : options à jour, entrée non rechargée, prise en compte immédiate."""
    invite = kanban.utilisateurs["invite"]
    client = await kanban.client("invite")
    abonnement, _ = await client.abonner()
    assert (await client.ok("tableau"))["moi"]["profil"] == "lecteur"
    manager = kanban.manager

    resultat = await hass.config_entries.options.async_init(kanban.entree.entry_id)
    resultat = await hass.config_entries.options.async_configure(
        resultat["flow_id"],
        {OPTION_ECRANS_PARTAGES: [kanban.utilisateurs["tablette"].id, invite.id]},
    )
    await hass.async_block_till_done()
    assert resultat["type"] is FlowResultType.CREATE_ENTRY
    assert kanban.entree.options[OPTION_ECRANS_PARTAGES] == [
        kanban.utilisateurs["tablette"].id,
        invite.id,
    ]
    assert kanban.manager is manager
    assert manager.nb_ecouteurs == 1

    # Même connexion, sans réabonnement : la commande suivante en tient compte.
    assert (await client.ok("tableau"))["moi"]["profil"] == "ecran"
    ticket = (
        await client.ok(
            "ticket/creer", titre="x", projet="maison", au_nom_de="enfant_1"
        )
    )["ticket"]
    assert ticket["cree_par"] == "enfant_1"
    (evenement,) = await client.evenements_en_attente(abonnement)
    assert evenement["origine"] == {"membre_id": "enfant_1", "ecran_partage": True}

    # Liste vide : la tablette et l'invité redeviennent lecteurs.
    resultat = await hass.config_entries.options.async_init(kanban.entree.entry_id)
    resultat = await hass.config_entries.options.async_configure(
        resultat["flow_id"], {OPTION_ECRANS_PARTAGES: []}
    )
    assert resultat["type"] is FlowResultType.CREATE_ENTRY
    assert kanban.entree.options == {OPTION_ECRANS_PARTAGES: []}
    assert (await client.ok("tableau"))["moi"]["profil"] == "lecteur"
    tablette = await kanban.client("tablette")
    assert (await tablette.ok("tableau"))["moi"]["profil"] == "lecteur"
    assert kanban.manager is manager


async def test_formulaire_vide(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA3 : sans valeur saisie, la liste est vide."""
    resultat = await hass.config_entries.options.async_init(kanban.entree.entry_id)
    resultat = await hass.config_entries.options.async_configure(
        resultat["flow_id"], {}
    )
    assert resultat["type"] is FlowResultType.CREATE_ENTRY
    assert kanban.entree.options == {OPTION_ECRANS_PARTAGES: []}


async def test_compte_hors_liste_refuse(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA3 : un compte administrateur (hors liste) est refusé par le formulaire."""
    resultat = await hass.config_entries.options.async_init(kanban.entree.entry_id)
    with pytest.raises(InvalidData):
        await hass.config_entries.options.async_configure(
            resultat["flow_id"],
            {OPTION_ECRANS_PARTAGES: [kanban.utilisateurs["admin"].id]},
        )
    assert kanban.entree.options[OPTION_ECRANS_PARTAGES] == [
        kanban.utilisateurs["tablette"].id
    ]


async def test_entree_non_chargee(
    hass: HomeAssistant, utilisateurs: dict[str, MockUser]
) -> None:
    """Entrée non chargée : le formulaire s'affiche (sans filtre des comptes liés)."""
    entree = MockConfigEntry(
        domain=DOMAIN,
        data={},
        options={OPTION_ECRANS_PARTAGES: ["compte-supprime"]},
    )
    entree.add_to_hass(hass)
    resultat = await hass.config_entries.options.async_init(entree.entry_id)
    valeurs, suggestion = _choix(resultat)
    assert utilisateurs["tablette"].id in valeurs
    assert utilisateurs["parent"].id in valeurs
    assert utilisateurs["admin"].id not in valeurs
    # Un compte qui n'existe plus reste suggéré, marqué non conforme : un
    # administrateur le retire lui-même.
    assert suggestion == ["compte-supprime"]
    assert _libelles(resultat)["compte-supprime"] == (
        "compte-supprime (non-compliant: not found)"
    )


async def test_ecran_devenu_non_conforme_reste_declare(
    hass: HomeAssistant, kanban: Kanban
) -> None:
    """M1 : un écran devenu non conforme n'est pas retiré par un simple « Valider ».

    Sinon la tablette devenue administrateur serait un parent avec gestion,
    et un compte lié prendrait les droits de son membre.
    """
    hass.config.language = "fr"
    u = kanban.utilisateurs
    tablette, invite = u["tablette"], u["invite"]
    desactive = MockUser(name="Ancien écran").add_to_hass(hass)
    declares = [tablette.id, invite.id, desactive.id, "compte-supprime"]
    hass.config_entries.async_update_entry(
        kanban.entree, options={OPTION_ECRANS_PARTAGES: declares}
    )
    await hass.auth.async_update_user(tablette, group_ids=[GROUP_ID_ADMIN])
    assert tablette.is_admin
    await kanban.manager.async_modifier_membre("enfant_1", utilisateur_id=invite.id)
    await hass.auth.async_update_user(desactive, is_active=False)

    resultat = await hass.config_entries.options.async_init(kanban.entree.entry_id)
    valeurs, suggestion = _choix(resultat)
    assert suggestion == declares
    assert valeurs == declares
    libelles = _libelles(resultat)
    assert libelles[tablette.id] == "Tablette (non conforme : administrateur)"
    assert libelles[invite.id] == "Invité (non conforme : lié à un membre)"
    assert libelles[desactive.id] == "Ancien écran (non conforme : désactivé)"
    assert libelles["compte-supprime"] == "compte-supprime (non conforme : inexistant)"

    # « Valider » sans rien changer garde les écrans déclarés.
    resultat = await hass.config_entries.options.async_configure(
        resultat["flow_id"], {OPTION_ECRANS_PARTAGES: suggestion}
    )
    assert resultat["type"] is FlowResultType.CREATE_ENTRY
    assert kanban.entree.options[OPTION_ECRANS_PARTAGES] == declares
    client = await kanban.client("tablette")
    assert (await client.ok("tableau"))["moi"]["profil"] == "ecran"

    # Il faut les décocher pour les retirer ; un non-conforme non déclaré
    # (l'administrateur « admin ») n'est toujours pas proposé.
    resultat = await hass.config_entries.options.async_init(kanban.entree.entry_id)
    with pytest.raises(InvalidData):
        await hass.config_entries.options.async_configure(
            resultat["flow_id"], {OPTION_ECRANS_PARTAGES: [u["admin"].id]}
        )
    resultat = await hass.config_entries.options.async_configure(
        resultat["flow_id"], {OPTION_ECRANS_PARTAGES: [invite.id]}
    )
    assert kanban.entree.options[OPTION_ECRANS_PARTAGES] == [invite.id]
    resultat = await hass.config_entries.options.async_init(kanban.entree.entry_id)
    assert _choix(resultat)[0] == [invite.id]
