"""Capteurs par membre actif : ``sensor.kanban_<membre>_<clé>`` (lot P2-a).

Quatre compteurs par membre non archivé, parents et enfants compris
(section 3.8 de l'analyse) : ``a_faire``, ``en_cours``, ``en_retard`` et
``fait_semaine``. L'attribut ``titres`` (5 titres au plus) sert aux tableaux
de bord ; il n'est pas enregistré par l'historique.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from homeassistant.components.sensor import (
    SensorEntity,
    SensorEntityDescription,
    SensorStateClass,
)
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import slugify

from .const import CLES_CAPTEURS, PREFIXE_ENTITE
from .entites import CLE_RELAIS, EntiteKanban, PlateformeKanban, RelaisEntites
from .models import Membre
from .projections import compteurs_membre

if TYPE_CHECKING:
    from . import KanbanConfigEntry

PARALLEL_UPDATES = 0

# measurement, sans unité : fait_semaine peut baisser quand on décoche
# (total_increasing ne convient pas).
DESCRIPTIONS: dict[str, SensorEntityDescription] = {
    cle: SensorEntityDescription(
        key=cle, translation_key=cle, state_class=SensorStateClass.MEASUREMENT
    )
    for cle in CLES_CAPTEURS
}


async def async_setup_entry(
    hass: HomeAssistant,
    entry: KanbanConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Quatre capteurs par membre actif, créés et retirés au fil du tableau."""
    relais = hass.data[CLE_RELAIS]

    def attendus() -> dict[str, Any]:
        return {
            f"membre_{m.id}_{cle}": (
                lambda m=m, cle=cle: CompteurKanban(relais, m, cle)
            )
            for m in relais.manager.membres_actifs()
            for cle in CLES_CAPTEURS
        }

    relais.inscrire(PlateformeKanban(relais, "sensor", async_add_entities, attendus))


class CompteurKanban(EntiteKanban, SensorEntity):
    """Un compteur d'un membre."""

    _unrecorded_attributes = frozenset({"titres"})

    def __init__(self, relais: RelaisEntites, membre: Membre, cle: str) -> None:
        """``entity_id`` suggéré à partir du prénom ; ``unique_id`` stable (id)."""
        super().__init__(relais)
        self.entity_description = DESCRIPTIONS[cle]
        self._membre_id = membre.id
        self._cle = cle
        self._attr_unique_id = f"membre_{membre.id}_{cle}"
        self.entity_id = f"sensor.{PREFIXE_ENTITE}_{slugify(membre.prenom)}_{cle}"
        self._attr_translation_placeholders = {"prenom": membre.prenom}

    def attendue(self) -> bool:
        """Le membre existe et n'est pas archivé."""
        return any(m.id == self._membre_id for m in self.manager.membres_actifs())

    def calculer(self) -> Any:
        """Valeur et attributs ; le nom suit le prénom."""
        membre = self.manager.membre(self._membre_id)
        if self._attr_translation_placeholders.get("prenom") != membre.prenom:
            self._attr_translation_placeholders = {"prenom": membre.prenom}
            # Le nom traduit est mis en cache par HA à partir des
            # paramètres : il faut l'invalider aussi.
            self.__dict__.pop("name", None)
        compteur = compteurs_membre(
            self.manager, self._membre_id, self._relais.maintenant()
        )[self._cle]
        self._attr_native_value = compteur.valeur
        self._attr_extra_state_attributes = compteur.attributs
        return (membre.prenom, compteur.valeur, compteur.attributs)
