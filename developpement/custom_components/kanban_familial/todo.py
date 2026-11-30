"""Listes ``todo.kanban_<projet>`` : une par projet non archivé (lot P2-a).

Correspondance des statuts (section 3.1 de l'analyse) : à faire, en cours et
en attente donnent ``needs_action`` ; fait (non archivé) donne
``completed`` ; les idées et les tickets archivés n'apparaissent pas.
Ajouter crée en À faire, ou en Idées selon les droits ; cocher passe en Fait,
décocher repasse en À faire ; retirer **archive** le ticket. Pas de
réordonnancement depuis la liste (``MOVE_TODO_ITEM`` non déclaré) : la
commande ``todo/item/move`` ne porte pas de contexte, les droits ne
pourraient pas s'appliquer.

**Qui appelle ?** Une action (``todo.add_item``...) pose le contexte de
l'appel sur l'entité (``async_set_context``) juste avant de lancer la
méthode, sans rendre la main à la boucle entre les deux
(``helpers/service.py`` : ``_with_context`` puis ``async_run_hass_job``, qui
démarre la méthode tout de suite dans une tâche « eager »). Une intention
d'Assist appelle la méthode directement, sans contexte, alors que le contexte
d'un appel précédent reste posé sur l'entité (``Entity._context``) : le
lire tel quel donnerait à Assist l'identité de l'appel précédent.

On ne prend donc le contexte que s'il a été posé **pour cet appel** :
- il est transmis par une variable de contexte (``contextvars``), copiée dans
  la tâche de la méthode, et invisible des autres tâches (Assist,
  ``todo/item/move``) ;
- la méthode doit tourner dans une **tâche fille** de celle qui l'a posé :
  sous HA 2026.11.3, ``_handle_single_entity_call`` lance la méthode par
  ``async_run_hass_job``, dans une tâche « eager » créée pour elle. Dans la
  tâche qui a posé le contexte, il est refusé : une action qui n'appelle
  aucune méthode d'écriture (``todo.get_items``) ou qui échoue avant
  (``item_not_found``) y laisse un contexte frais, qu'une intention lancée
  ensuite dans la même tâche, sans rendre la main, reprendrait sinon ;
- il expire dès que la boucle reprend la main (``call_soon``) ;
- il est consommé par la première méthode qui le lit, et ne vaut que pour
  l'entité sur laquelle il a été posé.
Sinon l'acteur est « inconnu » et ne peut qu'ajouter une idée (repli de Q1).
"""

from __future__ import annotations

import asyncio
from contextvars import ContextVar
from dataclasses import dataclass
from typing import TYPE_CHECKING, Any

from homeassistant.components.todo import (
    TodoItem,
    TodoListEntity,
    TodoListEntityFeature,
)
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import Context, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import intent
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import dt as dt_util, slugify

from .const import OPTION_ECRANS_PARTAGES, PREFIXE_ENTITE, Statut
from .droits import (
    Acteur,
    resoudre_acteur_action,
    verifier_creation,
    verifier_maj_todo,
    verifier_retrait_todo,
)
from .entites import CLE_RELAIS, EntiteKanban, PlateformeKanban, RelaisEntites
from .erreurs_actions import element_introuvable, non_charge, vers_erreur_ha
from .exceptions import ErreurValidation, KanbanError
from .models import Projet, Ticket
from .projections import (
    changements_depuis_todo,
    echeance_depuis_todo,
    elements_todo,
)

if TYPE_CHECKING:
    from . import KanbanConfigEntry

# Aucun sémaphore entre la pose du contexte et la méthode (section 3.2).
PARALLEL_UPDATES = 0


@dataclass(eq=False, slots=True)
class _Appel:
    """Contexte posé par une action pour l'appel qui suit, sur une entité."""

    entite: ListeKanban
    contexte: Context
    # Tâche qui a posé le contexte : la méthode tourne dans une tâche fille.
    tache: asyncio.Task[Any] | None
    frais: bool = True

    @callback
    def expirer(self) -> None:
        """La boucle a repris la main : l'appel est passé."""
        self.frais = False


_APPEL: ContextVar[_Appel | None] = ContextVar(
    "kanban_familial_appel_todo", default=None
)

# Limites de longueur, les mêmes que l'API WebSocket.
TITRE_MAX = 200
DESCRIPTION_MAX = 10_000


async def async_setup_entry(
    hass: HomeAssistant,
    entry: KanbanConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Une liste par projet non archivé, créée et retirée au fil du tableau."""
    relais = hass.data[CLE_RELAIS]

    def attendus() -> dict[str, Any]:
        return {
            f"projet_{p.id}": (lambda p=p: ListeKanban(relais, p))
            for p in relais.manager.projets()
            if not p.archive
        }

    relais.inscrire(PlateformeKanban(relais, "todo", async_add_entities, attendus))


class ListeKanban(EntiteKanban, TodoListEntity):
    """Liste ``todo`` d'un projet."""

    _attr_supported_features = (
        TodoListEntityFeature.CREATE_TODO_ITEM
        | TodoListEntityFeature.UPDATE_TODO_ITEM
        | TodoListEntityFeature.DELETE_TODO_ITEM
        | TodoListEntityFeature.SET_DUE_DATE_ON_ITEM
        | TodoListEntityFeature.SET_DUE_DATETIME_ON_ITEM
        | TodoListEntityFeature.SET_DESCRIPTION_ON_ITEM
    )  # pas de MOVE_TODO_ITEM (section 3.7)

    # Nom : celui du projet (_attr_name) ; la clé sert aux attributs traduits.
    _attr_translation_key = "liste"

    def __init__(self, relais: RelaisEntites, projet: Projet) -> None:
        """``entity_id`` suggéré à partir du nom ; ``unique_id`` stable (id)."""
        super().__init__(relais)
        self._projet_id = projet.id
        self._attr_unique_id = f"projet_{projet.id}"
        # Suggestion, sans préfixe de pièce ni d'appareil, quelle que soit la
        # langue ; le registre garde ensuite l'entity_id (renommage sans
        # effet sur les automatisations).
        self.entity_id = f"todo.{PREFIXE_ENTITE}_{slugify(projet.nom)}"
        self._attr_extra_state_attributes = {"projet_id": projet.id}

    # ------------------------------------------------------------------
    # Projection
    # ------------------------------------------------------------------

    def attendue(self) -> bool:
        """Le projet existe et n'est pas archivé."""
        projet = next(
            (p for p in self.manager.projets() if p.id == self._projet_id), None
        )
        return projet is not None and not projet.archive

    def calculer(self) -> Any:
        """Nom et icône du projet, éléments dans l'ordre du tableau."""
        projet = self.manager.projet(self._projet_id)
        self._attr_name = projet.nom
        self._attr_icon = projet.icone
        self._attr_todo_items = elements_todo(
            self.manager, self._projet_id, dt_util.get_default_time_zone()
        )
        return (projet.nom, projet.icone, self._attr_todo_items)

    # ------------------------------------------------------------------
    # Identité de l'appelant (section 3.2)
    # ------------------------------------------------------------------

    @callback
    def async_set_context(self, context: Context) -> None:
        """Posé par HA juste avant de lancer la méthode (chemin d'une action).

        Le contexte n'est valable que pour le pas de boucle en cours : il
        expire dès que la boucle reprend la main (``call_soon``), et la
        méthode le lit en première instruction, avant toute attente. Il
        retient la tâche qui l'a posé : la méthode, elle, tourne dans une
        tâche fille (``async_run_hass_job``).
        """
        super().async_set_context(context)
        appel = _Appel(self, context, asyncio.current_task())
        _APPEL.set(appel)
        if self.hass is not None:
            self.hass.loop.call_soon(appel.expirer)

    def _contexte_de_l_appel(self) -> Context | None:
        """Consomme le contexte ; None s'il n'a pas été posé pour cet appel.

        Refusé dans la tâche même qui l'a posé : une intention qui y suit une
        action sans écriture (``get_items``) ou échouée ne le reprend pas.
        """
        appel = _APPEL.get()
        if (
            appel is None
            or appel.entite is not self
            or not appel.frais
            or asyncio.current_task() is appel.tache
        ):
            return None
        appel.frais = False
        return appel.contexte

    async def _acteur(self, contexte: Context | None) -> Acteur:
        """Acteur de l'appel ; ``async_get_user`` est la seule attente.

        Après elle, plus rien n'attend jusqu'à l'appel du gestionnaire.
        """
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

    @staticmethod
    def _erreur(err: KanbanError, contexte: Context | None) -> HomeAssistantError:
        """Erreur traduite ; sans contexte (Assist), une erreur d'intention.

        ``helpers/intent.py`` laisse remonter les ``IntentError`` sans pile
        journalisée.
        """
        if contexte is None:
            return intent.IntentHandleError(str(err))
        return vers_erreur_ha(err)

    def _ticket(self, uid: str | None, contexte: Context | None) -> Ticket:
        """Ticket de cette liste : du projet, non archivé, pas une idée."""
        ticket = next(
            (t for t in self.manager.tickets_actifs() if t.id == uid),
            None,
        )
        if (
            ticket is None
            or ticket.projet != self._projet_id
            or ticket.statut == Statut.IDEE
        ):
            erreur = element_introuvable(str(uid))
            if contexte is None:
                raise intent.IntentHandleError(str(erreur))
            raise erreur
        return ticket

    @staticmethod
    def _verifier_longueurs(champs: dict[str, Any]) -> None:
        if len(champs.get("titre") or "") > TITRE_MAX:
            raise ErreurValidation(f"titre : {TITRE_MAX} caractères au plus", "titre")
        if len(champs.get("description") or "") > DESCRIPTION_MAX:
            raise ErreurValidation(
                f"description : {DESCRIPTION_MAX} caractères au plus", "description"
            )

    # ------------------------------------------------------------------
    # Écritures
    # ------------------------------------------------------------------

    async def async_create_todo_item(self, item: TodoItem) -> None:
        """Ajoute un ticket en À faire, ou en Idées selon les droits (3.4)."""
        contexte = self._contexte_de_l_appel()
        acteur = await self._acteur(contexte)
        champs: dict[str, Any] = {
            "titre": item.summary or "",
            "projet": self._projet_id,
            "statut": Statut.A_FAIRE.value,
        }
        if item.description:
            champs["description"] = item.description
        if item.due is not None:
            champs["echeance"] = echeance_depuis_todo(
                item.due, dt_util.get_default_time_zone()
            )
        try:
            self._verifier_longueurs(champs)
            champs = verifier_creation(acteur, self.manager.reglages(), champs)
            await self.manager.async_creer_ticket(
                origine=acteur.origine(contexte), **champs
            )
        except KanbanError as err:
            raise self._erreur(err, contexte) from err

    async def async_update_todo_item(self, item: TodoItem) -> None:
        """Coche, décoche, renomme, change la description ou l'échéance (3.5).

        Une seule écriture du gestionnaire, donc une version et une
        publication de plus.
        """
        contexte = self._contexte_de_l_appel()
        acteur = await self._acteur(contexte)
        ticket = self._ticket(item.uid, contexte)
        changements = changements_depuis_todo(
            ticket, item, dt_util.get_default_time_zone()
        )
        statut = Statut(changements.get("statut", ticket.statut))
        try:
            self._verifier_longueurs(changements)
            verifier_maj_todo(acteur, ticket, changements.keys(), statut)
            if not changements:
                return
            await self.manager.async_modifier_ticket(
                ticket.id,
                version_attendue=ticket.version,
                origine=acteur.origine(contexte),
                **changements,
            )
        except KanbanError as err:
            raise self._erreur(err, contexte) from err

    async def async_delete_todo_items(self, uids: list[str]) -> None:
        """Retirer archive les tickets, en une écriture (3.6) : parents seulement."""
        contexte = self._contexte_de_l_appel()
        acteur = await self._acteur(contexte)
        tickets = [self._ticket(uid, contexte) for uid in uids]
        try:
            verifier_retrait_todo(acteur)
            await self.manager.async_archiver_tickets(
                [t.id for t in tickets], origine=acteur.origine(contexte)
            )
        except KanbanError as err:
            raise self._erreur(err, contexte) from err
