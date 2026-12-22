"""Création et retrait dynamiques des entités (lot P2-a, 3.11) : CA15 à CA17."""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr, entity_registry as er

from custom_components.kanban_familial.const import CLES_CAPTEURS, DOMAIN
from custom_components.kanban_familial.manager import KanbanManager

from .common import MEMBRES_NEUTRES, NB_ECOUTEURS_INTERNES, MockConfigEntry
from .conftest import recharger


def _present(hass: HomeAssistant, entity_id: str) -> bool:
    return (
        hass.states.get(entity_id) is not None
        and er.async_get(hass).async_get(entity_id) is not None
    )


def _absent(hass: HomeAssistant, entity_id: str) -> bool:
    return (
        hass.states.get(entity_id) is None
        and er.async_get(hass).async_get(entity_id) is None
    )


def _nom(hass: HomeAssistant, entity_id: str) -> str:
    return hass.states.get(entity_id).attributes["friendly_name"]


async def test_projet_cycle_de_vie(hass: HomeAssistant, manager: KanbanManager) -> None:
    """CA15, CA16 : créé, renommé, archivé, désarchivé, supprimé."""
    projet = await manager.async_creer_projet("Jardin", "mdi:flower", "#22aa44")
    await hass.async_block_till_done()
    liste = "todo.kanban_jardin"
    assert _present(hass, liste)
    assert hass.states.get(liste).attributes["icon"] == "mdi:flower"

    await manager.async_modifier_projet(projet.id, nom="Potager")
    await hass.async_block_till_done()
    assert _nom(hass, liste) == "Kanban Potager"
    assert hass.states.get("todo.kanban_potager") is None

    await manager.async_modifier_projet(projet.id, archive=True)
    await hass.async_block_till_done()
    assert _absent(hass, liste)

    # CL12 : HA rend l'entity_id de l'entrée supprimée (même unique_id).
    await manager.async_modifier_projet(projet.id, archive=False)
    await hass.async_block_till_done()
    assert _present(hass, liste)
    assert _nom(hass, liste) == "Kanban Potager"

    await manager.async_supprimer_projet(projet.id)
    await hass.async_block_till_done()
    assert _absent(hass, liste)


async def test_reactivation_rend_les_reglages(
    hass: HomeAssistant, manager: KanbanManager
) -> None:
    """CL12, R6 : HA rend l'entity_id et les réglages de l'entrée supprimée.

    Le registre garde l'entrée retirée (``deleted_entities``) : à la
    réactivation, même ``unique_id``, l'ancien entity_id, le nom et la pièce
    choisis par l'utilisateur reviennent, même après un renommage.
    """
    projet = await manager.async_creer_projet("Jardin", "mdi:flower", "#22aa44")
    await hass.async_block_till_done()
    liste = "todo.kanban_jardin"
    registre = er.async_get(hass)
    registre.async_update_entity(liste, name="Mon jardin", area_id="exterieur")
    await manager.async_modifier_projet(projet.id, nom="Potager", archive=True)
    await hass.async_block_till_done()
    assert _absent(hass, liste)
    await manager.async_modifier_projet(projet.id, archive=False)
    await hass.async_block_till_done()
    entree = registre.async_get(liste)
    assert (entree.name, entree.area_id) == ("Mon jardin", "exterieur")
    assert hass.states.get("todo.kanban_potager") is None


async def test_membre_cycle_de_vie(hass: HomeAssistant, manager: KanbanManager) -> None:
    """CA15, CA16 : créé, renommé, archivé, réactivé, supprimé."""
    await manager.async_creer_membre("Enfant 1", "enfant", "#112233")
    await hass.async_block_till_done()
    capteurs = [f"sensor.kanban_enfant_1_{cle}" for cle in CLES_CAPTEURS]
    assert all(_present(hass, c) for c in capteurs)

    await manager.async_modifier_membre("enfant_1", prenom="Enfant Un")
    await hass.async_block_till_done()
    assert _nom(hass, capteurs[0]) == "Kanban Enfant Un to do"

    await manager.async_archiver_membre("enfant_1")
    await hass.async_block_till_done()
    assert all(_absent(hass, c) for c in capteurs)

    await manager.async_archiver_membre("enfant_1", archive=False)
    await hass.async_block_till_done()
    assert all(_present(hass, c) for c in capteurs)

    await manager.async_supprimer_membre("enfant_1")
    await hass.async_block_till_done()
    assert all(_absent(hass, c) for c in capteurs)


async def test_archiver_puis_reactiver_aussitot(
    hass: HomeAssistant, manager: KanbanManager
) -> None:
    """CA15, R9 : archivage et réactivation dans le même tour de boucle."""
    await manager.async_creer_membre("Enfant 1", "enfant", "#112233")
    await manager.async_creer_projet("Jardin", "mdi:flower", "#22aa44")
    await hass.async_block_till_done()
    registre = er.async_get(hass)
    avant = registre.async_get("sensor.kanban_enfant_1_a_faire").id

    hass.async_create_task(manager.async_archiver_membre("enfant_1"))
    hass.async_create_task(manager.async_archiver_membre("enfant_1", archive=False))
    hass.async_create_task(manager.async_modifier_projet("jardin", archive=True))
    hass.async_create_task(manager.async_modifier_projet("jardin", archive=False))
    await hass.async_block_till_done()
    assert _present(hass, "sensor.kanban_enfant_1_a_faire")
    assert registre.async_get("sensor.kanban_enfant_1_a_faire").id == avant
    assert _present(hass, "todo.kanban_jardin")

    # Archivage, attente du retrait commencé, puis réactivation.
    await manager.async_archiver_membre("enfant_1")
    await manager.async_archiver_membre("enfant_1", archive=False)
    await hass.async_block_till_done()
    assert _present(hass, "sensor.kanban_enfant_1_a_faire")


async def test_deux_prenoms_au_meme_slug(
    hass: HomeAssistant, manager: KanbanManager
) -> None:
    """CL11 : le registre suffixe le second entity_id."""
    await manager.async_creer_membre("Enfant 1", "enfant", "#112233")
    await manager.async_creer_membre("Enfant-1", "enfant", "#112244")
    await hass.async_block_till_done()
    assert _present(hass, "sensor.kanban_enfant_1_a_faire")
    assert _present(hass, "sensor.kanban_enfant_1_a_faire_2")


async def test_registre_nettoye_au_demarrage(
    hass: HomeAssistant, hass_storage: dict[str, Any], entree: MockConfigEntry
) -> None:
    """CA15 : une entrée de registre sans objet est retirée au démarrage."""
    entree.add_to_hass(hass)
    registre = er.async_get(hass)
    orpheline = registre.async_get_or_create(
        "todo", DOMAIN, "projet_disparu", config_entry=entree
    )
    capteur = registre.async_get_or_create(
        "sensor", DOMAIN, "membre_parti_a_faire", config_entry=entree
    )
    assert await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    assert registre.async_get(orpheline.entity_id) is None
    assert registre.async_get(capteur.entity_id) is None
    assert registre.async_get("todo.kanban_maison") is not None


async def test_appareil_unique(
    hass: HomeAssistant, entree_chargee: MockConfigEntry
) -> None:
    """CA17 : un seul appareil « Kanban », de type service, version, lien."""
    (appareil,) = dr.async_entries_for_config_entry(
        dr.async_get(hass), entree_chargee.entry_id
    )
    assert appareil.identifiers == {(DOMAIN, "kanban")}
    assert appareil.name == "Kanban"
    assert appareil.entry_type is dr.DeviceEntryType.SERVICE
    assert appareil.sw_version == "1.10.0"
    assert appareil.manufacturer == "Kanban familial"
    assert appareil.configuration_url == "homeassistant://kanban-familial"
    entites = er.async_entries_for_device(er.async_get(hass), appareil.id)
    # Quatre listes, le calendrier et le capteur « à vérifier » (aucun membre).
    assert {e.entity_id for e in entites} == {
        "todo.kanban_quotidien",
        "todo.kanban_maison",
        "todo.kanban_vacances",
        "todo.kanban_ecole",
        "calendar.kanban_echeances",
        "sensor.kanban_a_verifier",
    }


async def test_dechargement_et_rechargement(
    hass: HomeAssistant, entree_chargee: MockConfigEntry
) -> None:
    """CA17, R8 : plateformes déchargées, écouteur et horloge retirés, mêmes entités."""
    manager: KanbanManager = entree_chargee.runtime_data
    for membre in MEMBRES_NEUTRES:
        await manager.async_creer_membre(**membre)
    await hass.async_block_till_done()
    avant = sorted(hass.states.async_entity_ids())
    relais = hass.data[f"{DOMAIN}_relais"]
    assert relais._minuterie is not None

    assert await hass.config_entries.async_unload(entree_chargee.entry_id)
    await hass.async_block_till_done()
    assert entree_chargee.state is ConfigEntryState.NOT_LOADED
    assert manager.nb_ecouteurs == 0
    assert relais._minuterie is None
    assert f"{DOMAIN}_relais" not in hass.data
    assert all(
        hass.states.get(e) is None or hass.states.get(e).state == "unavailable"
        for e in avant
        if e.startswith(("todo.kanban", "sensor.kanban", "calendar.kanban"))
    )

    nouveau = await recharger_apres_dechargement(hass, entree_chargee)
    assert sorted(hass.states.async_entity_ids()) == avant
    # Le relais, la diffusion (P2-b) et le travail planifié (P3-i).
    assert nouveau.nb_ecouteurs == NB_ECOUTEURS_INTERNES


async def test_publication_pendant_le_dechargement(
    hass: HomeAssistant, entree_chargee: MockConfigEntry
) -> None:
    """Revue P2-a : aucune entité ajoutée pendant ou après le déchargement.

    Le projet est créé juste avant le déchargement : la réconciliation qu'il
    programme ne tourne qu'une fois l'entrée en cours de déchargement, et
    ne doit plus rien ajouter.
    """
    manager: KanbanManager = entree_chargee.runtime_data
    hass.async_create_task(
        manager.async_creer_projet("Jardin", "mdi:flower", "#22aa44")
    )
    assert await hass.config_entries.async_unload(entree_chargee.entry_id)
    await hass.async_block_till_done()
    assert entree_chargee.state is ConfigEntryState.NOT_LOADED
    assert hass.states.get("todo.kanban_jardin") is None
    assert er.async_get(hass).async_get("todo.kanban_jardin") is None


async def test_reconciliation_suspendue_hors_chargement(
    hass: HomeAssistant, entree_chargee: MockConfigEntry
) -> None:
    """Revue P2-a : entrée non chargée, ni publication ni réconciliation.

    Une réconciliation déjà programmée qui tourne alors que l'entrée est en
    déchargement n'ajoute rien ; une publication reçue alors est ignorée.
    """
    manager: KanbanManager = entree_chargee.runtime_data
    # Réconciliation programmée (pas encore lancée), puis déchargement.
    hass.async_create_task(
        manager.async_creer_projet("Jardin", "mdi:flower", "#22aa44")
    )
    entree_chargee._async_set_state(hass, ConfigEntryState.UNLOAD_IN_PROGRESS, None)
    await hass.async_block_till_done()
    assert hass.states.get("todo.kanban_jardin") is None
    # Publication pendant le déchargement : ignorée.
    await manager.async_creer_projet("Verger", "mdi:tree", "#22aa55")
    await hass.async_block_till_done()
    assert hass.states.get("todo.kanban_verger") is None
    # De nouveau chargée : la publication suivante rattrape tout.
    entree_chargee._async_set_state(hass, ConfigEntryState.LOADED, None)
    await manager.async_modifier_projet("jardin", nom="Jardin")
    await hass.async_block_till_done()
    assert _present(hass, "todo.kanban_jardin")
    assert _present(hass, "todo.kanban_verger")


async def test_publication_pendant_le_chargement(
    hass: HomeAssistant, entree_chargee: MockConfigEntry
) -> None:
    """Revue P2-a : une publication pendant ``setup_in_progress`` est relayée.

    Un travail lancé au démarrage (avant ``loaded``) ne doit pas laisser les
    entités en retard. Les états d'échec, eux, restent ignorés : après un
    déchargement des plateformes refusé (``failed_unload``), le relais écoute
    encore mais n'ajoute plus rien.
    """
    manager: KanbanManager = entree_chargee.runtime_data
    entree_chargee._async_set_state(hass, ConfigEntryState.SETUP_IN_PROGRESS, None)
    await manager.async_creer_projet("Jardin", "mdi:flower", "#22aa44")
    await hass.async_block_till_done()
    assert _present(hass, "todo.kanban_jardin")
    entree_chargee._async_set_state(hass, ConfigEntryState.FAILED_UNLOAD, None)
    await manager.async_creer_projet("Verger", "mdi:tree", "#22aa55")
    await hass.async_block_till_done()
    assert hass.states.get("todo.kanban_verger") is None
    entree_chargee._async_set_state(hass, ConfigEntryState.LOADED, None)


async def test_une_entite_en_erreur_n_arrete_pas_les_autres(
    hass: HomeAssistant, entree_chargee: MockConfigEntry, caplog: Any
) -> None:
    """Revue P2-a : une projection qui lève est journalisée, le reste suit.

    Les autres entités sont rafraîchies, la réconciliation ajoute le nouveau
    projet et l'horloge est reprogrammée.
    """
    manager: KanbanManager = entree_chargee.runtime_data
    relais = hass.data[f"{DOMAIN}_relais"]
    (todo,) = (p for p in relais.plateformes if p.domaine == "todo")
    en_panne = todo.entites["projet_maison"]

    def panne() -> Any:
        raise RuntimeError("projection en panne")

    en_panne.calculer = panne
    relais._arreter_horloge()
    await manager.async_creer_ticket("Arroser", "ecole")
    await manager.async_creer_projet("Jardin", "mdi:flower", "#22aa44")
    await hass.async_block_till_done()
    assert hass.states.get("todo.kanban_ecole").state == "1"
    assert _present(hass, "todo.kanban_jardin")
    assert relais._minuterie is not None
    assert "rafraîchissement de todo.kanban_maison impossible" in caplog.text
    assert "projection en panne" in caplog.text
    # Le rafraîchissement de l'horloge (ou du fuseau) passe aussi.
    await manager.async_modifier_ticket(
        next(t.id for t in manager.tickets() if t.titre == "Arroser"),
        titre="Arroser les fleurs",
    )
    relais._arreter_horloge()
    relais._tout_rafraichir()
    assert relais._minuterie is not None
    (element,) = hass.data["todo"].get_entity("todo.kanban_ecole").todo_items
    assert element.summary == "Arroser les fleurs"


async def recharger_apres_dechargement(
    hass: HomeAssistant, entree: MockConfigEntry
) -> KanbanManager:
    """Recharge une entrée déjà déchargée."""
    assert await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    return entree.runtime_data


async def test_rechargement_complet(
    hass: HomeAssistant, entree_chargee: MockConfigEntry
) -> None:
    """CA17 : recharger redonne les mêmes entités (outil commun recharger)."""
    avant = sorted(hass.states.async_entity_ids())
    await recharger(hass, entree_chargee)
    assert sorted(hass.states.async_entity_ids()) == avant


async def test_entity_id_independant_de_la_langue(
    hass: HomeAssistant, hass_storage: dict[str, Any], entree: MockConfigEntry
) -> None:
    """CA16 : en français, mêmes entity_id ; noms traduits en français."""
    hass.config.language = "fr"
    entree.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    manager: KanbanManager = entree.runtime_data
    await manager.async_creer_membre("Enfant 1", "enfant", "#112233")
    await hass.async_block_till_done()
    assert _nom(hass, "sensor.kanban_enfant_1_en_cours") == "Kanban Enfant 1 en cours"
    assert _nom(hass, "calendar.kanban_echeances") == "Kanban Échéances"
    assert _nom(hass, "todo.kanban_ecole") == "Kanban École"
