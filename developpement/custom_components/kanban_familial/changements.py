"""Changements publiés par le gestionnaire (point unique de publication).

Chaque écriture réussie du gestionnaire publie **une** ``Publication`` : la
liste des objets touchés par l'opération (nettoyages compris) et son origine.
L'API WebSocket (d03) la transmet aux abonnés ; les événements, les entités et
les notifications de P2 se brancheront au même endroit
(``KanbanManager.ecouter``), sans toucher aux méthodes d'écriture.

Module pur : il n'utilise pas ``hass``.
"""

from __future__ import annotations

from dataclasses import dataclass
from enum import StrEnum
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from homeassistant.core import Context


class Collection(StrEnum):
    """Collection de l'objet touché."""

    TICKET = "ticket"
    MEMBRE = "membre"
    GROUPE = "groupe"
    PROJET = "projet"
    REGLAGES = "reglages"
    # Règles de récurrence : publiées pour P2/P3, mais pas transmises aux
    # clients WebSocket, dont l'instantané ne les contient pas (P1-b).
    RECURRENCE = "recurrence"
    # Écrans partagés (options de l'entrée, lot P1-d) : changement publié sans
    # contenu ni identifiant (id et objet nuls), pour que les clients relisent
    # moi. P2 l'ignorera.
    ECRANS = "ecrans"
    # Lot P3-b : compte d'étoiles d'un enfant (id : le membre, objet : son
    # CompteEtoiles, avec les mouvements de la publication). Publié en fin de
    # lot, après les tickets et la règle ; filtré par abonné côté WebSocket.
    ETOILES = "etoiles"
    # Lot P3-e : modèles de tâches. Transmis aux seuls abonnés parents
    # (websocket.py) ; appliquer un modèle ne publie que des tickets.
    MODELE = "modele"
    # Lot P3-h : envies proposées par les parents. Filtrées par abonné
    # (websocket.py, droits.envies_proposees_visibles) : une envie qui cesse
    # d'être visible part en « supprime ».
    ENVIE_PROPOSEE = "envie_proposee"
    # Lot P3-n : réglage « Assistants IA » (objet : ReglagesAssistants), publié
    # aussi quand le journal des gestes change. Transmis aux seuls abonnés
    # parents (websocket.py) ; ignoré des entités et des événements.
    ASSISTANTS = "assistants"


class Action(StrEnum):
    """Nature du changement."""

    CREE = "cree"
    MODIFIE = "modifie"
    SUPPRIME = "supprime"
    ARCHIVE = "archive"
    DESARCHIVE = "desarchive"


@dataclass(frozen=True, slots=True, kw_only=True)
class ViaAssistant:
    """Lot P3-n : geste fait par un assistant (API LLM de HA).

    ``plateforme`` : l'intégration qui sert l'API (``llm_context.platform`` :
    ``mcp_server``, ``conversation``...) ; ``agent`` : l'agent de
    conversation, s'il y en a un (``conversation.claude``) ; ``client`` : le
    libellé du client MCP (hôte de son ``client_id`` OAuth, nom du jeton, ou
    « MCP »).
    """

    plateforme: str | None = None
    agent: str | None = None
    client: str | None = None

    def as_dict(self) -> dict[str, Any]:
        """Forme publiée dans les événements (``via_assistant``)."""
        return {
            "plateforme": self.plateforme,
            "agent": self.agent,
            "client": self.client,
        }


@dataclass(frozen=True, slots=True, kw_only=True)
class Origine:
    """Qui est à l'origine d'une opération."""

    # Compte HA (celui de la tablette s'il s'agit d'un écran partagé).
    utilisateur_id: str | None
    # Membre au nom duquel on agit (None : admin non lié, écran sans enfant).
    membre_id: str | None
    ecran_partage: bool = False
    # Contexte HA de la commande, passé à hass.bus.async_fire (P2-b).
    contexte: Context | None = None
    # Lot P2-b : profil de l'acteur (parent, enfant, ecran, inconnu) et action
    # sans utilisateur (automatisation). Ni l'un ni l'autre n'est publié aux
    # clients WebSocket (as_dict inchangé).
    profil: str | None = None
    systeme: bool = False
    # Lot P3-g : geste fait depuis une vue enfants du panneau (couloirs, vue
    # d'un enfant, carte murale), signalé par le client. Il ne peut
    # qu'ajouter une vérification : jamais un droit. Non publié.
    mode_enfants: bool = False
    # Lot P3-n : le geste vient d'un assistant (None : panneau, action,
    # automatisation...). Publié dans les événements (``via_assistant``),
    # pas aux clients WebSocket (as_dict inchangé).
    assistant: ViaAssistant | None = None

    def as_dict(self) -> dict[str, Any]:
        """Forme publiée aux clients (sans l'identifiant du compte HA)."""
        return {"membre_id": self.membre_id, "ecran_partage": self.ecran_partage}


@dataclass(frozen=True, slots=True, kw_only=True)
class Changement:
    """Un objet touché par une opération."""

    collection: Collection
    action: Action
    # None pour les réglages.
    id: str | None
    # Objet après le changement (dataclass du modèle) ; None s'il est supprimé.
    objet: Any | None = None
    # Objet avant le changement ; None s'il vient d'être créé, ou pour un
    # groupe par défaut dont seuls les membres calculés ont changé (l'objet
    # lui-même est inchangé : voir le changement du membre dans le même lot).
    avant: Any | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class EtapeVerif:
    """Lot P3-g : une étape de la vérification d'un coup de main.

    ``etape`` : ``a_verifier`` (une attente commence), ``validee``,
    ``refusee`` (décision d'un parent) ou ``abandonnee`` (le ticket n'attend
    plus rien : sorti de Fait, archivé, supprimé, plus aucun enfant).
    ``jeton`` : celui de l'attente (le tag et le bouton de la notification).
    Calculée par le gestionnaire au point de publication ; lue par les
    événements et l'effacement des notifications.
    """

    ticket_id: str
    etape: str
    jeton: str | None
    enfants: tuple[str, ...] = ()
    gagnants: tuple[str, ...] = ()
    mot: str | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class Publication:
    """Lot de changements d'une opération, dans l'ordre d'application."""

    changements: tuple[Changement, ...]
    origine: Origine | None
    # Lot P3-g : étapes de vérification de cette écriture (souvent vide).
    etapes: tuple[EtapeVerif, ...] = ()
