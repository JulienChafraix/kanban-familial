"""Capteurs par membre actif : ``sensor.kanban_<membre>_<clé>`` (lot P2-a).

Quatre compteurs par membre non archivé, parents et enfants compris
(section 3.8 de l'analyse) : ``a_faire``, ``en_cours``, ``en_retard`` et
``fait_semaine``. L'attribut ``titres`` (5 titres au plus) sert aux tableaux
de bord ; il n'est pas enregistré par l'historique.

Lot P3-b : ``etoiles_semaine`` pour chaque **enfant** actif, les étoiles
gagnées depuis lundi 0 h (heure de HA). Pas d'attribut de solde : la
tirelire reste dans le panneau.

Lot P3-g : un capteur global ``sensor.kanban_a_verifier``, le nombre de
tickets à vérifier par un parent (attribut ``titres``) ; l'attribut
``en_attente`` d'``etoiles_semaine`` donne les étoiles d'un enfant qui
attendent la vérification (l'état n'en tient pas compte).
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

from .const import (
    CLE_CAPTEUR_A_VERIFIER,
    CLE_CAPTEUR_ETOILES,
    CLES_CAPTEURS,
    PREFIXE_ENTITE,
    TITRES_MAX,
    Role,
)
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
    for cle in (*CLES_CAPTEURS, CLE_CAPTEUR_ETOILES, CLE_CAPTEUR_A_VERIFIER)
}


async def async_setup_entry(
    hass: HomeAssistant,
    entry: KanbanConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Quatre capteurs par membre actif, et les étoiles de la semaine de chaque
    enfant actif (P3-b), créés et retirés au fil du tableau."""
    relais = hass.data[CLE_RELAIS]

    def attendus() -> dict[str, Any]:
        actifs = relais.manager.membres_actifs()
        resultat: dict[str, Any] = {
            f"membre_{m.id}_{cle}": (
                lambda m=m, cle=cle: CompteurKanban(relais, m, cle)
            )
            for m in actifs
            for cle in CLES_CAPTEURS
        }
        resultat.update(
            {
                f"membre_{m.id}_{CLE_CAPTEUR_ETOILES}": (
                    lambda m=m: CompteurEtoiles(relais, m)
                )
                for m in actifs
                if m.role == Role.ENFANT
            }
        )
        # Lot P3-g : un seul capteur, pour toute la famille.
        resultat[CLE_CAPTEUR_A_VERIFIER] = lambda: CompteurAVerifier(relais)
        return resultat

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

    def _suivre_prenom(self) -> Membre:
        """Le nom suit le prénom ; renvoie le membre."""
        membre = self.manager.membre(self._membre_id)
        if self._attr_translation_placeholders.get("prenom") != membre.prenom:
            self._attr_translation_placeholders = {"prenom": membre.prenom}
            # Le nom traduit est mis en cache par HA à partir des
            # paramètres : il faut l'invalider aussi.
            self.__dict__.pop("name", None)
        return membre

    def calculer(self) -> Any:
        """Valeur et attributs ; le nom suit le prénom."""
        membre = self._suivre_prenom()
        compteur = compteurs_membre(
            self.manager, self._membre_id, self._relais.maintenant()
        )[self._cle]
        self._attr_native_value = compteur.valeur
        self._attr_extra_state_attributes = compteur.attributs
        return (membre.prenom, compteur.valeur, compteur.attributs)


class CompteurEtoiles(CompteurKanban):
    """Étoiles gagnées cette semaine par un enfant (lot P3-b, 3.7).

    Gains moins retraits depuis lundi 0 h locale, jamais négatif ; revient à 0
    le lundi (horloge du relais). Attributs : ``membre_id`` et, depuis le
    lot P3-g, ``en_attente`` (étoiles qui attendent la vérification d'un
    parent, hors du total).
    """

    def __init__(self, relais: RelaisEntites, membre: Membre) -> None:
        """``unique_id`` : ``membre_<id>_etoiles_semaine``."""
        super().__init__(relais, membre, CLE_CAPTEUR_ETOILES)

    def attendue(self) -> bool:
        """Un enfant qui existe et n'est pas archivé."""
        return any(
            m.id == self._membre_id and m.role == Role.ENFANT
            for m in self.manager.membres_actifs()
        )

    def calculer(self) -> Any:
        """Total de la semaine, à l'heure de HA."""
        membre = self._suivre_prenom()
        semaine = self.manager.compte_etoiles(
            self._membre_id, self._relais.maintenant()
        ).semaine
        self._attr_native_value = semaine
        en_attente = self.manager.etoiles_en_attente().get(self._membre_id, 0)
        self._attr_extra_state_attributes = {
            "membre_id": self._membre_id,
            "en_attente": en_attente,
        }
        return (membre.prenom, semaine, en_attente)


class CompteurAVerifier(EntiteKanban, SensorEntity):
    """Coups de main à vérifier par un parent (lot P3-g, 4.7).

    État : le nombre de tickets non archivés qui attendent une vérification ;
    attribut ``titres`` (les ``TITRES_MAX`` plus anciens), non enregistré.
    ``entity_id`` fixe, ``sensor.kanban_a_verifier``, comme le calendrier.
    """

    _unrecorded_attributes = frozenset({"titres"})

    def __init__(self, relais: RelaisEntites) -> None:
        """``unique_id`` : ``a_verifier``."""
        super().__init__(relais)
        self.entity_description = DESCRIPTIONS[CLE_CAPTEUR_A_VERIFIER]
        self._attr_unique_id = CLE_CAPTEUR_A_VERIFIER
        self.entity_id = f"sensor.{PREFIXE_ENTITE}_{CLE_CAPTEUR_A_VERIFIER}"

    def attendue(self) -> bool:
        """Toujours là, tant que l'entrée est chargée."""
        return True

    def calculer(self) -> Any:
        """Nombre de tickets à vérifier et leurs titres."""
        tickets = self.manager.tickets_a_verifier()
        titres = [t.titre for t in tickets[:TITRES_MAX]]
        self._attr_native_value = len(tickets)
        self._attr_extra_state_attributes = {"titres": titres}
        return (len(tickets), tuple(titres))
