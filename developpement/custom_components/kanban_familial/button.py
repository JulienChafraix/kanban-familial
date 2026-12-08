"""Boutons ``button.kanban_modele_<slug>`` : un par modèle de tâche actif (P3-e).

Appuyer déclenche le modèle, comme ``modele/appliquer`` sans remplacement :
pour un tableau de bord, une étiquette NFC (par une automatisation) ou Assist
(si on lui expose le bouton).

**Qui appuie ?** Le seul chemin vers ``async_press`` est l'action
``button.press``. HA pose le contexte de l'appel sur l'entité juste avant de
lancer la coroutine (``helpers/service.py``, ``_with_context``), et
``ButtonEntity._async_press_action`` écrit l'état puis appelle
``async_press`` sans rendre la main à la boucle. ``async_press`` lit donc
``self._context`` en première instruction. Sans utilisateur (automatisation,
satellite vocal), l'acteur est le système, avec les droits d'un parent ;
l'enfant, l'écran partagé et un lecteur sont refusés.

Limite connue : HA écrit l'état du bouton (date du dernier appui) avant
``async_press`` (méthode ``final``) ; un appui refusé change donc aussi
l'état. Les automatisations se déclenchent sur ``kanban_familial_ticket_created``
(``modele_id``), pas sur l'état du bouton.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from homeassistant.components.button import ButtonEntity
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import Context, HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import slugify

from .const import OPTION_ECRANS_PARTAGES, PREFIXE_BOUTON_MODELE, PREFIXE_ENTITE
from .droits import Acteur, resoudre_acteur_action, verifier_modele
from .entites import CLE_RELAIS, EntiteKanban, PlateformeKanban, RelaisEntites
from .erreurs_actions import non_charge, vers_erreur_ha
from .exceptions import KanbanError
from .models import ModeleTache

if TYPE_CHECKING:
    from . import KanbanConfigEntry

# Aucun sémaphore entre la pose du contexte et async_press.
PARALLEL_UPDATES = 0


def cle_bouton(modele_id: str) -> str:
    """``unique_id`` du bouton d'un modèle : il ne change jamais."""
    return f"{PREFIXE_BOUTON_MODELE}_{modele_id}"


async def async_setup_entry(
    hass: HomeAssistant,
    entry: KanbanConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Un bouton par modèle non archivé, créé et retiré au fil des modèles."""
    relais = hass.data[CLE_RELAIS]

    def attendus() -> dict[str, Any]:
        return {
            cle_bouton(m.id): (lambda m=m: BoutonModele(relais, m))
            for m in relais.manager.modeles()
            if not m.archive
        }

    relais.inscrire(PlateformeKanban(relais, "button", async_add_entities, attendus))


class BoutonModele(EntiteKanban, ButtonEntity):
    """Bouton d'un modèle de tâche."""

    # Nom : celui du modèle (_attr_name) ; la clé sert à l'attribut traduit.
    _attr_translation_key = "modele"

    def __init__(self, relais: RelaisEntites, modele: ModeleTache) -> None:
        """``entity_id`` suggéré à partir du nom ; ``unique_id`` stable (id)."""
        super().__init__(relais)
        self._modele_id = modele.id
        self._attr_unique_id = cle_bouton(modele.id)
        # Un nom fait d'un seul émoji donne le slug « unknown » (HA) : l'id
        # le remplace. Le registre ajoute _2, _3... en cas de collision, puis
        # garde l'entity_id (un renommage ne casse pas les automatisations).
        slug = slugify(modele.nom)
        if not slug or (slug == "unknown" and slugify(f"x {modele.nom}") == "x"):
            slug = modele.id[:8]
        self.entity_id = f"button.{PREFIXE_ENTITE}_{PREFIXE_BOUTON_MODELE}_{slug}"
        self._attr_extra_state_attributes = {"modele_id": modele.id}

    def attendue(self) -> bool:
        """Le modèle existe et n'est pas archivé."""
        modele = next(
            (m for m in self.manager.modeles() if m.id == self._modele_id), None
        )
        return modele is not None and not modele.archive

    def calculer(self) -> Any:
        """Nom du modèle ; icône du picto mdi, sinon celle du projet."""
        modele = self.manager.modele(self._modele_id)
        self._attr_name = modele.nom
        picto = modele.contenu.picto
        icone = None
        if picto is not None and picto.startswith("mdi:"):
            icone = picto
        else:
            projet = next(
                (p for p in self.manager.projets() if p.id == modele.contenu.projet),
                None,
            )
            icone = None if projet is None else projet.icone
        self._attr_icon = icone
        return (modele.nom, icone)

    async def _acteur(self, contexte: Context | None) -> Acteur:
        """Acteur de l'appui ; ``async_get_user`` est la seule attente."""
        user = None
        if contexte is not None and contexte.user_id is not None:
            user = await self.hass.auth.async_get_user(contexte.user_id)
        entree = self._relais.entree
        if entree.state is not ConfigEntryState.LOADED:
            raise non_charge()
        return resoudre_acteur_action(
            self.manager,
            list(entree.options.get(OPTION_ECRANS_PARTAGES, [])),
            contexte,
            user,
        )

    async def async_press(self) -> None:
        """Déclenche le modèle ; tout le monde déjà servi : rien, sans erreur."""
        contexte = self._context  # posé par button.press, lu avant toute attente
        acteur = await self._acteur(contexte)
        try:
            verifier_modele(acteur)
            await self.manager.async_appliquer_modele(
                self._modele_id,
                cree_par=acteur.membre_id,
                systeme=acteur.systeme,
                origine=acteur.origine(contexte),
            )
        except KanbanError as err:
            raise vers_erreur_ha(err) from err
