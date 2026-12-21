"""Base commune des gestes proposés aux assistants (lot P3-n, 4.3 à 4.12).

Un geste est un ``llm.Tool`` de HA. Son ``async_call`` suit toujours le même
chemin :

1. l'identité : ``llm_context.context.user_id``, puis le compte HA (le seul
   ``await`` avant les contrôles), puis ``resoudre_acteur`` ; sans compte,
   l'acteur inconnu (satellite, repli Q8). Jamais ``resoudre_acteur_action``,
   qui ferait d'un satellite un parent ;
2. le réglage « Assistants IA », **relu à chaque appel** (un agent de
   conversation garde ses outils d'un tour à l'autre) ;
3. les arguments, validés par le schéma du geste (HA ne le fait pas) ;
4. le geste lui-même : une lecture, ou une écriture qui prépare (les mêmes
   fonctions ``gestes.preparer_*`` que le WebSocket) puis appelle le
   gestionnaire sans ``await`` entre les deux ;
5. le journal (lectures, écritures confirmées, refus ; pas les aperçus
   réussis), puis un ``llm.ToolResult``.

Un refus connu rend ``ToolResult(error=True, data={code, message})`` dans la
langue du Kanban : l'assistant le dit simplement.
"""

from __future__ import annotations

from abc import abstractmethod
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import datetime
from typing import TYPE_CHECKING, Any, ClassVar, override

from homeassistant.auth.models import User
from homeassistant.components import websocket_api
from homeassistant.core import Context, HomeAssistant
from homeassistant.helpers import llm
from homeassistant.util import dt as dt_util
import probatio

from ..changements import Origine, ViaAssistant
from ..const import (
    DOMAIN,
    JOURNAL_TICKETS_MAX,
    JOURNAL_TITRE_MAX,
    OPTION_ECRANS_PARTAGES,
    PREFIXE_GESTE,
)
from ..droits import Acteur, Profil, acteur_inconnu, resoudre_acteur, verifier_assistant
from ..exceptions import KanbanError, NonAutorise
from ..gestes import traduire_erreur
from ..langues import TEXTES, TextesAssistants, langue_serveur, textes_assistants
from ..models import GesteJournal, ReglagesAssistants, ResultatGeste, ViaJournal
from ..references import ReferenceInconnue
from .client import libelle_client
from .presentation import Vue

if TYPE_CHECKING:
    from ..manager import KanbanManager
    from .api import KanbanLLMAPI

MSG_COMPTE_INCONNU = "Compte Home Assistant introuvable."
MSG_NON_CHARGE = "Le Kanban familial n'est pas chargé."


class RefusGeste(KanbanError):
    """Refus propre à un geste, avec son code et un message déjà localisé."""

    def __init__(self, code: str, message: str) -> None:
        """Garde le code (``invalid_format``, ``version_conflict``...)."""
        super().__init__(message)
        self.code = code


def langue_assistant(reglage: str, langue_appel: str | None, langue_ha: str) -> str:
    """Langue des réponses (4.9) : le réglage du Kanban s'il est forcé ; sinon
    la langue de l'appel si elle est prise en charge (pas ``*``, que donne le
    serveur MCP) ; sinon la langue de HA (``langue_serveur``)."""
    if reglage in TEXTES:
        return reglage
    primaire = (langue_appel or "").lower().replace("_", "-").split("-")[0]
    if primaire in TEXTES:
        return primaire
    return langue_serveur(reglage, langue_ha)


@dataclass(frozen=True, slots=True, kw_only=True)
class Appel:
    """Tout ce qu'un geste sait de l'appel en cours."""

    hass: HomeAssistant
    manager: KanbanManager
    acteur: Acteur
    utilisateur: User | None
    reglages: ReglagesAssistants
    vue: Vue
    via: ViaAssistant
    contexte: Context | None

    @property
    def textes(self) -> TextesAssistants:
        """Textes dans la langue du Kanban."""
        return self.vue.textes

    def origine(self) -> Origine:
        """Origine publiée avec les changements (``via_assistant``)."""
        return self.acteur.origine(self.contexte, assistant=self.via)

    @property
    def auteur(self) -> str:
        """Prénom du membre qui parle, sinon le nom de son compte HA."""
        if self.acteur.membre is not None:
            return self.acteur.membre.prenom
        if self.utilisateur is not None and self.utilisateur.name:
            return self.utilisateur.name
        return "?"

    @property
    def etoiles(self) -> bool:
        """« Étoiles et envies » partagées avec les assistants."""
        return self.reglages.etoiles


@dataclass(slots=True, kw_only=True)
class Issue:
    """Ce que rend un geste : la réponse et ce qu'il faut en journaliser."""

    donnees: dict[str, Any]
    apercu: bool = False
    # Refus prévu par un aperçu : (code, message localisé).
    refus: tuple[str, str] | None = None
    tickets: list[str] = field(default_factory=list)
    titre: str | None = None


def apercu(
    donnees: dict[str, Any],
    appel: Appel,
    preparer: Callable[[], object],
    *,
    tickets: list[str] | None = None,
    titre: str | None = None,
) -> Issue:
    """Aperçu d'une écriture : rien n'est écrit (4.5).

    ``preparer`` est la même préparation que l'écriture : un refus qu'elle
    lève est exactement le refus que rendrait la confirmation.
    """
    refus: tuple[str, str] | None = None
    try:
        preparer()
    except (KanbanError, probatio.Invalid) as err:
        refus = traduire(err, appel.textes)
    return Issue(
        donnees={
            "apercu": True,
            **donnees,
            "refus": None if refus is None else {"code": refus[0], "message": refus[1]},
        },
        apercu=True,
        refus=refus,
        tickets=tickets or [],
        titre=titre,
    )


def traduire(err: Exception, textes: TextesAssistants) -> tuple[str, str]:
    """Code et message localisé d'un refus."""
    if isinstance(err, RefusGeste):
        return err.code, str(err)
    if isinstance(err, probatio.Invalid):
        code, message = websocket_api.ERR_INVALID_FORMAT, str(err)
    elif isinstance(err, ReferenceInconnue):
        code, message = websocket_api.ERR_NOT_FOUND, str(err)
    else:
        traduit = traduire_erreur(err)
        assert traduit is not None  # toute KanbanError a un code
        code, message = traduit
    return code, textes.refus(code, message)


class GesteKanban(llm.Tool):
    """Un geste du Kanban proposé aux assistants."""

    # Nom court (``mes_taches``...), sans le préfixe ``kanban_familial__``.
    nom: ClassVar[str]
    titre: ClassVar[str]
    ecriture: ClassVar[bool] = False
    destructif: ClassVar[bool] = False
    integration = DOMAIN

    def __init__(self, api: KanbanLLMAPI) -> None:
        """Nom préfixé, titre, description, schéma et annotations (CA32)."""
        self.api = api
        self.name = f"{PREFIXE_GESTE}{self.nom}"
        self.title = self.titre
        self.description = self.decrire()
        self.parameters = probatio.Schema(self.schema())
        self.annotations = llm.ToolAnnotations(
            read_only=not self.ecriture,
            destructive=self.destructif,
            idempotent=not self.ecriture,
            open_world=False,
        )

    @abstractmethod
    def decrire(self) -> str:
        """Description en anglais pour le modèle (Q7)."""

    @abstractmethod
    def schema(self) -> dict[Any, Any]:
        """Paramètres (Probatio), noms en anglais."""

    @abstractmethod
    async def executer(self, appel: Appel, args: dict[str, Any]) -> Issue:
        """Le geste : lecture, aperçu ou écriture."""

    def __eq__(self, autre: object) -> bool:
        """Deux instances du même geste sont interchangeables (MergedAPI)."""
        return (
            isinstance(autre, GesteKanban)
            and type(autre) is type(self)
            and autre.parameters.schema == self.parameters.schema
        )

    def __hash__(self) -> int:
        """Même hachage pour le même geste."""
        return hash(self.name)

    @override
    async def async_call(
        self,
        hass: HomeAssistant,
        tool_input: llm.ToolInput,
        llm_context: llm.LLMContext,
    ) -> llm.ToolResult:
        """Identité, réglage, arguments, geste, journal (voir le module)."""
        manager = self.api.manager()
        if manager is None:
            return llm.ToolResult(
                data={"code": "not_loaded", "message": MSG_NON_CHARGE}, error=True
            )
        contexte = llm_context.context
        utilisateur: User | None = None
        if contexte is not None and contexte.user_id:
            utilisateur = await hass.auth.async_get_user(contexte.user_id)
        # Plus aucun await jusqu'à l'écriture (contrôles et préparation sur
        # l'état de cet instant).
        reglages = manager.reglages_assistants()
        textes = textes_assistants(
            langue_assistant(
                manager.reglages().langue, llm_context.language, hass.config.language
            )
        )
        via = ViaAssistant(
            plateforme=llm_context.platform or None,
            agent=getattr(llm_context, "agent_id", None) or None,
            client=libelle_client(hass, llm_context.platform),
        )
        maintenant = dt_util.as_local(dt_util.utcnow())
        vue = Vue(
            manager=manager,
            textes=textes,
            maintenant=maintenant,
            etoiles=reglages.etoiles,
        )
        acteur: Acteur | None = None
        try:
            if contexte is not None and contexte.user_id and utilisateur is None:
                raise NonAutorise(MSG_COMPTE_INCONNU)
            acteur = (
                acteur_inconnu()
                if utilisateur is None
                else resoudre_acteur(
                    manager, self.api.ecrans_partages(), utilisateur, None
                )
            )
            verifier_assistant(acteur, reglages, ecriture=self.ecriture)
            args = self.parameters(dict(tool_input.tool_args or {}))
            appel = Appel(
                hass=hass,
                manager=manager,
                acteur=acteur,
                utilisateur=utilisateur,
                reglages=reglages,
                vue=vue,
                via=via,
                contexte=contexte,
            )
            issue = await self.executer(appel, args)
        except (KanbanError, probatio.Invalid) as err:
            code, message = traduire(err, textes)
            self._journaliser(
                manager,
                maintenant,
                acteur,
                utilisateur,
                via,
                ResultatGeste.REFUS,
                code=code,
            )
            return llm.ToolResult(data={"code": code, "message": message}, error=True)
        if issue.apercu and issue.refus is None:
            return llm.ToolResult(data=issue.donnees)
        self._journaliser(
            manager,
            maintenant,
            acteur,
            utilisateur,
            via,
            ResultatGeste.REFUS if issue.refus is not None else ResultatGeste.OK,
            code=None if issue.refus is None else issue.refus[0],
            tickets=issue.tickets,
            titre=issue.titre,
            sauver=self.ecriture and issue.refus is None,
        )
        if not self.ecriture:
            issue.donnees["note"] = textes.note_texte_libre
        return llm.ToolResult(data=issue.donnees)

    def _journaliser(
        self,
        manager: KanbanManager,
        maintenant: datetime,
        acteur: Acteur | None,
        utilisateur: User | None,
        via: ViaAssistant,
        resultat: ResultatGeste,
        *,
        code: str | None = None,
        tickets: list[str] | None = None,
        titre: str | None = None,
        sauver: bool = False,
    ) -> None:
        """Une ligne du journal (4.12) ; le nom du compte HA seulement pour un
        compte sans membre (administrateur non lié, compte refusé)."""
        membre_id = None if acteur is None else acteur.membre_id
        compte = None
        if membre_id is None and utilisateur is not None:
            compte = utilisateur.name or None
        if (
            acteur is not None
            and acteur.profil is not Profil.PARENT
            and utilisateur is not None
        ):
            compte = utilisateur.name or None
        manager.journaliser_assistant(
            GesteJournal(
                le=maintenant,
                membre_id=membre_id,
                compte=compte,
                geste=self.nom,
                resultat=resultat,
                code=code,
                tickets=tuple((tickets or [])[:JOURNAL_TICKETS_MAX]),
                titre=None if titre is None else titre[:JOURNAL_TITRE_MAX],
                via=ViaJournal(
                    plateforme=via.plateforme, agent=via.agent, client=via.client
                ),
            ),
            sauver=sauver,
        )


def ecrans_partages(options: dict[str, Any]) -> list[str]:
    """Comptes HA déclarés écrans partagés (options de l'entrée)."""
    return list(options.get(OPTION_ECRANS_PARTAGES, []))
