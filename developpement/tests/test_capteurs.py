"""Capteurs par membre actif (lot P2-a, section 3.8) : CA10 à CA12."""

from __future__ import annotations

from datetime import UTC, datetime

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
import pytest
from pytest_homeassistant.common import async_fire_time_changed

from custom_components.kanban_familial.const import CLES_CAPTEURS
from custom_components.kanban_familial.sensor import CompteurKanban

from .common import cartes, creer_regle
from .conftest import Kanban

MEMBRES = ("parent_a", "parent_b", "enfant_1", "enfant_2")


def _etat(hass: HomeAssistant, entity_id: str) -> tuple[str, dict]:
    etat = hass.states.get(entity_id)
    assert etat is not None, entity_id
    return etat.state, dict(etat.attributes)


async def test_quatre_capteurs_par_membre(kanban: Kanban) -> None:
    """CA10 : entity_id, unique_id, translation_key, state_class, membre_id."""
    hass = kanban.hass
    registre = er.async_get(hass)
    for membre in MEMBRES:
        for cle in CLES_CAPTEURS:
            entity_id = f"sensor.kanban_{membre}_{cle}"
            entree = registre.async_get(entity_id)
            assert entree is not None, entity_id
            assert entree.unique_id == f"membre_{membre}_{cle}"
            assert entree.translation_key == cle
            _, attributs = _etat(hass, entity_id)
            assert attributs["state_class"] == "measurement"
            assert attributs["membre_id"] == membre
            assert "unit_of_measurement" not in attributs
    capteurs = [e for e in registre.entities.values() if e.domain == "sensor"]
    # P3-b : plus les étoiles de la semaine des deux enfants ; P3-g : plus le
    # capteur global « à vérifier ».
    assert len(capteurs) == 19
    # Langue de HA en anglais dans les tests : nom traduit avec le prénom.
    _, attributs = _etat(hass, "sensor.kanban_enfant_1_en_cours")
    assert attributs["friendly_name"] == "Kanban Enfant 1 in progress"


async def test_valeurs_et_attributs(kanban: Kanban) -> None:
    """CA11 : a_faire, a_prendre, en_cours et limite, retard, semaine."""
    hass = kanban.hass
    etat, attributs = _etat(hass, "sensor.kanban_enfant_1_a_faire")
    assert etat == "1"
    assert attributs["titres"] == ["Ranger la chambre"]
    assert attributs["a_prendre"] == 1  # Vider le lave-vaisselle (Enfants)
    etat, attributs = _etat(hass, "sensor.kanban_enfant_1_en_cours")
    assert (etat, attributs["titres"], attributs["limite"]) == ("0", [], 3)
    _, attributs = _etat(hass, "sensor.kanban_parent_a_en_cours")
    assert "limite" not in attributs
    _, attributs = _etat(hass, "sensor.kanban_parent_a_a_faire")
    assert attributs["a_prendre"] == 1  # Payer la cantine (Parents)
    assert _etat(hass, "sensor.kanban_enfant_1_en_retard")[0] == "0"
    assert _etat(hass, "sensor.kanban_enfant_1_fait_semaine")[0] == "0"


async def test_limite_desactivee(kanban: Kanban) -> None:
    """CA11 : sans limite active, l'attribut disparaît."""
    await kanban.manager.async_modifier_reglages(limite_en_cours_active=False)
    _, attributs = _etat(kanban.hass, "sensor.kanban_enfant_1_en_cours")
    assert "limite" not in attributs


def test_titres_non_enregistres() -> None:
    """CA11 : titres n'est pas enregistré par l'historique."""
    assert "titres" in CompteurKanban._unrecorded_attributes


async def test_temps_reel(kanban: Kanban) -> None:
    """CA11 : un déplacement change les compteurs dans le même tour de boucle."""
    hass = kanban.hass
    manager = kanban.manager
    await manager.async_modifier_ticket(kanban.tickets["e1"], statut="en_cours")
    assert _etat(hass, "sensor.kanban_enfant_1_a_faire")[0] == "0"
    etat, attributs = _etat(hass, "sensor.kanban_enfant_1_en_cours")
    assert (etat, attributs["titres"]) == ("1", ["Ranger la chambre"])
    await manager.async_modifier_ticket(kanban.tickets["e1"], statut="fait")
    etat, attributs = _etat(hass, "sensor.kanban_enfant_1_fait_semaine")
    assert (etat, attributs["titres"]) == ("1", ["Ranger la chambre"])
    # Archivé : compte toujours dans la semaine.
    await manager.async_archiver_ticket(kanban.tickets["e1"])
    assert _etat(hass, "sensor.kanban_enfant_1_fait_semaine")[0] == "1"


async def test_renommer_un_membre(kanban: Kanban) -> None:
    """CA16 : le nom suit le prénom, l'entity_id ne change pas."""
    hass = kanban.hass
    await kanban.manager.async_modifier_membre("enfant_1", prenom="Enfant Un")
    _, attributs = _etat(hass, "sensor.kanban_enfant_1_a_faire")
    assert attributs["friendly_name"] == "Kanban Enfant Un to do"


async def test_retard_au_fil_du_temps(
    kanban: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """CA12 : sans écriture, en_retard bascule (date seule, puis date-heure)."""
    hass = kanban.hass
    await hass.config.async_update(time_zone="Europe/Paris")
    freezer.move_to(datetime(2026, 12, 2, 9, 0, tzinfo=UTC))  # 10 h à Paris
    await kanban.manager.async_creer_ticket(
        "Devoirs",
        "ecole",
        assignes=["enfant_1"],
        echeance={"date": "2026-12-02", "heure": "18:00"},
    )
    await kanban.manager.async_creer_ticket(
        "Lettre", "maison", assignes=["enfant_1"], echeance={"date": "2026-12-03"}
    )
    capteur = "sensor.kanban_enfant_1_en_retard"
    assert _etat(hass, capteur)[0] == "0"

    instant = datetime(2026, 12, 2, 17, 0, 30, tzinfo=UTC)  # 18:00:30 à Paris
    freezer.move_to(instant)
    async_fire_time_changed(hass, instant)
    await hass.async_block_till_done()
    assert _etat(hass, capteur)[0] == "0"

    instant = datetime(2026, 12, 2, 17, 1, tzinfo=UTC)  # 18:01 à Paris
    freezer.move_to(instant)
    async_fire_time_changed(hass, instant)
    await hass.async_block_till_done()
    etat, attributs = _etat(hass, capteur)
    assert (etat, attributs["titres"]) == ("1", ["Devoirs"])

    instant = datetime(2026, 12, 3, 23, 0, tzinfo=UTC)  # 4 décembre, 0 h à Paris
    freezer.move_to(instant)
    async_fire_time_changed(hass, instant)
    await hass.async_block_till_done()
    etat, attributs = _etat(hass, capteur)
    assert (etat, attributs["titres"]) == ("2", ["Devoirs", "Lettre"])


async def test_semaine_remise_a_zero_le_lundi(
    kanban: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """CA12 : fait_semaine revient à 0 le lundi à 0 h locale."""
    hass = kanban.hass
    await hass.config.async_update(time_zone="Europe/Paris")
    freezer.move_to(datetime(2026, 12, 6, 20, 0, tzinfo=UTC))  # dimanche 21 h
    await kanban.manager.async_modifier_ticket(kanban.tickets["e1"], statut="fait")
    capteur = "sensor.kanban_enfant_1_fait_semaine"
    assert _etat(hass, capteur)[0] == "1"
    instant = datetime(2026, 12, 6, 22, 59, tzinfo=UTC)  # dimanche 23:59
    freezer.move_to(instant)
    async_fire_time_changed(hass, instant)
    await hass.async_block_till_done()
    assert _etat(hass, capteur)[0] == "1"
    instant = datetime(2026, 12, 6, 23, 0, tzinfo=UTC)  # lundi 0 h
    freezer.move_to(instant)
    async_fire_time_changed(hass, instant)
    await hass.async_block_till_done()
    assert _etat(hass, capteur)[0] == "0"


@pytest.mark.parametrize(
    ("fuseau", "attendu"), [("Europe/Paris", "1"), ("America/New_York", "0")]
)
async def test_changement_de_fuseau(
    kanban: Kanban, freezer: FrozenDateTimeFactory, fuseau: str, attendu: str
) -> None:
    """CA12, CL20 : changer le fuseau de HA recalcule les capteurs."""
    hass = kanban.hass
    # 23:30 UTC : déjà le 3 à Paris, encore le 2 à New York.
    freezer.move_to(datetime(2026, 12, 2, 23, 30, tzinfo=UTC))
    await kanban.manager.async_creer_ticket(
        "Lettre", "maison", assignes=["enfant_1"], echeance={"date": "2026-12-02"}
    )
    autre = "America/New_York" if fuseau == "Europe/Paris" else "Europe/Paris"
    await hass.config.async_update(time_zone=autre)
    await hass.config.async_update(time_zone=fuseau)
    await hass.async_block_till_done()
    assert _etat(hass, "sensor.kanban_enfant_1_en_retard")[0] == attendu


# ---------------------------------------------------------------------------
# P3-j : retrait d'une carte récurrente dépassée
# ---------------------------------------------------------------------------


async def test_carte_retiree_des_capteurs(
    kanban_poubelles: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """CA7 (P3-j) : la carte retirée n'est plus à faire ni en retard, et ne compte
    pas comme faite ; la suivante est à faire."""
    k = kanban_poubelles
    regle = await creer_regle(
        k.manager,
        regle="FREQ=DAILY",
        apparition="le_jour_meme",
        si_depassee="retirer",
        qui={"mode": "tour_de_role", "membres": ["parent_a"]},
        modele={"titre": "Fermer les volets", "projet": "maison"},
    )
    await k.hass.async_block_till_done()
    titres = _etat(k.hass, "sensor.kanban_parent_a_a_faire")[1]["titres"]
    assert titres == ["Fermer les volets"]
    faites = _etat(k.hass, "sensor.kanban_parent_a_fait_semaine")[0]
    freezer.move_to("2026-12-01T00:00:00+01:00")
    await k.manager.async_faire_naitre_cartes(differer_annonce=True)
    await k.hass.async_block_till_done()
    assert cartes(k.manager, regle.id)[0].retiree is True
    assert _etat(k.hass, "sensor.kanban_parent_a_a_faire")[1]["titres"] == titres
    assert _etat(k.hass, "sensor.kanban_parent_a_en_retard")[0] == "0"
    assert _etat(k.hass, "sensor.kanban_parent_a_fait_semaine")[0] == faites
