"""Diffusion des publications : événements du bus et notifications (lot P2-b).

Un écouteur unique du gestionnaire (``KanbanManager.ecouter``), enregistré
juste **après** le relais des entités : les écouteurs sont appelés dans
l'ordre d'enregistrement, donc les états des entités sont déjà écrits quand
l'événement est émis (une automatisation qui lit ``sensor.kanban_…`` voit la
valeur à jour).

À chaque publication, dans le rappel synchrone :
1. les événements (``evenements.evenements_de``) sont émis tout de suite,
   avec le contexte de l'écriture (le journal les attribue) ;
2. les notifications (``notifications.envois_de``, pur) sont calculées, puis
   envoyées dans une tâche de fond de l'entrée : elles ne bloquent ni
   l'écriture ni la réponse à la commande. Lot P3-g : les notifications « à
   vérifier » d'une attente tranchée ou abandonnée sont effacées dans la
   même tâche (``notifications.effacements_de``).

Lot P3-g : la diffusion écoute aussi ``mobile_app_notification_action``,
l'appui sur le bouton « Valider » d'une notification « à vérifier ». L'app
Companion l'émet par le webhook ``fire_event`` de ``mobile_app``, avec le
contexte de l'utilisateur qui a enregistré l'app (construit par HA, pas par
le téléphone). L'acteur est résolu comme pour une action
(``resoudre_acteur_action``, après la seule attente ``async_get_user``), puis
la même vérification que la commande s'applique : un téléphone d'enfant ou de
tablette est refusé, un jeton périmé ne tranche rien ; un refus est journalisé
en avertissement.

Comme le relais, la diffusion ne fait rien quand l'entrée n'est ni chargée
ni en cours de chargement.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING, Any

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import CALLBACK_TYPE, Event, HomeAssistant, callback
from homeassistant.util.hass_dict import HassKey

from .changements import Publication
from .const import (
    DOMAIN,
    EVENEMENT_ACTION_NOTIF,
    OPTION_ECRANS_PARTAGES,
    DecisionVerification,
)
from .droits import resoudre_acteur_action, verifier_verification
from .evenements import evenements_de
from .exceptions import KanbanError
from .notifications import (
    async_effacer,
    async_envoyer,
    effacements_de,
    envois_de,
    lire_action_valider,
)

if TYPE_CHECKING:
    from . import KanbanConfigEntry
    from .manager import KanbanManager
    from .notifications import Effacement, Envoi

_LOGGER = logging.getLogger(__name__)

# Diffusion de l'entrée chargée (une seule entrée), arrêtée en tête du
# déchargement.
CLE_DIFFUSION: HassKey[Diffusion] = HassKey(f"{DOMAIN}_diffusion")

_ETATS_ACTIFS = frozenset({ConfigEntryState.SETUP_IN_PROGRESS, ConfigEntryState.LOADED})


@callback
def _est_bouton_valider(donnees: Any) -> bool:
    """Filtre du bus : seuls les boutons « Valider » du Kanban passent."""
    return lire_action_valider(donnees.get("action")) is not None


class Diffusion:
    """Événements du bus et notifications d'une entrée."""

    def __init__(
        self, hass: HomeAssistant, entree: KanbanConfigEntry, manager: KanbanManager
    ) -> None:
        """Prépare la diffusion ; ``demarrer`` l'enregistre."""
        self.hass = hass
        self.entree = entree
        self.manager = manager
        self._retirer: CALLBACK_TYPE | None = None
        self._retirer_action: CALLBACK_TYPE | None = None

    @callback
    def demarrer(self) -> None:
        """Écoute le gestionnaire et les boutons des notifications ; retirée au
        déchargement de l'entrée."""
        self._retirer = self.manager.ecouter(self._sur_publication)
        self._retirer_action = self.hass.bus.async_listen(
            EVENEMENT_ACTION_NOTIF,
            self._async_sur_action,
            event_filter=_est_bouton_valider,
        )
        self.entree.async_on_unload(self.arreter)

    @callback
    def arreter(self) -> None:
        """Retire les écouteurs (idempotent)."""
        retirer, self._retirer = self._retirer, None
        if retirer is not None:
            retirer()
        retirer_action, self._retirer_action = self._retirer_action, None
        if retirer_action is not None:
            retirer_action()

    @property
    def actif(self) -> bool:
        """L'écouteur est enregistré et l'entrée chargée ou en chargement."""
        return self._retirer is not None and self.entree.state in _ETATS_ACTIFS

    @callback
    def _sur_publication(self, publication: Publication) -> None:
        if not self.actif:
            return
        contexte = None if publication.origine is None else publication.origine.contexte
        for type_, donnees in evenements_de(publication):
            self.hass.bus.async_fire(type_, donnees, context=contexte)
        envois = envois_de(self.manager, publication)
        effacements = effacements_de(self.manager, publication)
        if envois or effacements:
            self.entree.async_create_background_task(
                self.hass,
                self._async_notifier(envois, effacements, contexte),
                "kanban_familial : notifications",
                # Jamais dans le rappel synchrone de la publication.
                eager_start=False,
            )

    async def _async_notifier(
        self,
        envois: list[Envoi],
        effacements: list[Effacement],
        contexte: Any,
    ) -> None:
        """Envoie puis efface, dans la même tâche de fond."""
        if envois:
            await async_envoyer(self.hass, envois, contexte)
        if effacements:
            await async_effacer(
                self.hass,
                effacements,
                contexte,
                attend_de_nouveau=self._attend_de_nouveau,
            )

    def _attend_de_nouveau(self, ticket_id: str) -> bool:
        """Relecture P3-g (M3) : le ticket attend-il de nouveau une vérification ?

        Entre la publication qui tranche une attente et la tâche de fond qui
        efface sa notification, le ticket peut repasser dans Fait : la
        notification neuve, de même ``tag``, ne doit pas être effacée.
        """
        try:
            verification = self.manager.ticket(ticket_id).verification
        except KanbanError:
            return False
        return verification is not None and verification.a_verifier

    async def _async_sur_action(self, event: Event[Any]) -> None:
        """Bouton « Valider » d'une notification « à vérifier » (lot P3-g, 3.7)."""
        lu = lire_action_valider(event.data.get("action"))
        if lu is None:  # filtre du bus contourné (appel direct)
            return
        ticket_id, jeton = lu
        contexte = event.context
        user = None
        if contexte.user_id is not None:
            # La seule attente, avant toute lecture des données.
            user = await self.hass.auth.async_get_user(contexte.user_id)
        if not self.actif:
            return
        acteur = resoudre_acteur_action(
            self.manager,
            list(self.entree.options.get(OPTION_ECRANS_PARTAGES, [])),
            contexte,
            user,
        )
        try:
            verifier_verification(acteur)
            await self.manager.async_verifier_coup_de_main(
                ticket_id,
                decision=DecisionVerification.VALIDER,
                jeton=jeton,
                origine=acteur.origine(contexte),
            )
        except KanbanError as err:
            _LOGGER.warning(
                "Kanban familial : bouton « Valider » d'une notification refusé "
                "(ticket %s) : %s",
                ticket_id,
                err,
            )
