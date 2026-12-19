"""Outils communs aux tests (paquet ``pytest-homeassistant``, HA 2026.11.3)."""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Awaitable, Callable
from typing import Any

from homeassistant.auth.models import User
from homeassistant.components.todo.const import DATA_COMPONENT as TODO_COMPONENT
from homeassistant.core import Context, HomeAssistant
from homeassistant.util.async_ import create_eager_task
import pytest
from pytest_homeassistant.common import CLIENT_ID, MockConfigEntry, MockUser
from pytest_homeassistant.typing import MockHAClientWebSocket

from custom_components.kanban_familial.const import DOMAIN, STORAGE_KEY
from custom_components.kanban_familial.websocket import PREFIXE

__all__ = [
    "CLIENT_ID",
    "DOMAIN",
    "MEMBRES_NEUTRES",
    "NB_ECOUTEURS_INTERNES",
    "ClientWS",
    "MockConfigEntry",
    "MockUser",
    "appeler_action",
    "appeler_methode_todo",
    "appeler_todo",
    "entite_todo",
    "fichier_stockage",
    "jeton",
]

# P2-a et P2-b : écouteurs du gestionnaire enregistrés par l'intégration elle-même
# quand l'entrée est chargée (le relais des entités, puis la diffusion des
# événements et des notifications ; P3-i : le travail planifié, qui réarme la
# minuterie d'apparition). Les tests de fuite comparent à cette base.
NB_ECOUTEURS_INTERNES = 3

# Jeu de membres neutres : aucun vrai prénom dans les tests.
MEMBRES_NEUTRES: tuple[dict[str, Any], ...] = (
    {"prenom": "Parent A", "role": "parent", "couleur": "#4f46e5"},
    {"prenom": "Parent B", "role": "parent", "couleur": "#b45309"},
    {"prenom": "Enfant 1", "role": "enfant", "couleur": "#0891b2"},
    {"prenom": "Enfant 2", "role": "enfant", "couleur": "#65a30d"},
)


def fichier_stockage(
    donnees: dict[str, Any], version: int = 1, mineure: int = 1
) -> dict[str, Any]:
    """Contenu d'un fichier .storage/kanban_familial, pour préremplir hass_storage."""
    return {
        "version": version,
        "minor_version": mineure,
        "key": STORAGE_KEY,
        "data": donnees,
    }


async def jeton(hass: HomeAssistant, user: User) -> str:
    """Jeton d'accès d'un utilisateur HA (système : jeton système, sans client)."""
    client_id = None if user.system_generated else CLIENT_ID
    refresh = await hass.auth.async_create_refresh_token(user, client_id)
    return hass.auth.async_create_access_token(refresh)


class ClientWS:
    """Client WebSocket de test : garde les événements reçus par abonnement.

    Les messages d'une connexion arrivent dans l'ordre d'envoi. Un événement
    qui arrive avant le résultat attendu est mis de côté, par abonnement.
    """

    def __init__(self, ws: MockHAClientWebSocket) -> None:
        """Enveloppe le client du plugin."""
        self.ws = ws
        self._evenements: dict[int, list[dict[str, Any]]] = defaultdict(list)

    async def _recevoir(self) -> dict[str, Any]:
        return await self.ws.receive_json(timeout=5)

    async def envoyer(self, type_: str, **champs: Any) -> dict[str, Any]:
        """Envoie une commande et renvoie son message de résultat."""
        if not type_.startswith(PREFIXE) and type_ != "unsubscribe_events":
            type_ = PREFIXE + type_
        message = {"type": type_, **champs}
        await self.ws.send_json_auto_id(message)
        return await self.resultat(message["id"])

    async def envoyer_sans_attendre(self, type_: str, **champs: Any) -> int:
        """Envoie une commande sans lire la réponse ; renvoie son id."""
        message = {"type": f"kanban_familial/{type_}", **champs}
        await self.ws.send_json_auto_id(message)
        return message["id"]

    async def resultat(self, msg_id: int) -> dict[str, Any]:
        """Lit les messages jusqu'au résultat de ``msg_id``."""
        while True:
            message = await self._recevoir()
            if message["type"] == "result" and message["id"] == msg_id:
                return message
            assert message["type"] == "event", message
            self._evenements[message["id"]].append(message["event"])

    async def ok(self, type_: str, **champs: Any) -> Any:
        """Envoie une commande qui doit réussir ; renvoie son résultat."""
        reponse = await self.envoyer(type_, **champs)
        assert reponse["success"], reponse
        return reponse["result"]

    async def erreur(self, type_: str, **champs: Any) -> dict[str, Any]:
        """Envoie une commande qui doit échouer ; renvoie l'erreur (code, message)."""
        reponse = await self.envoyer(type_, **champs)
        assert not reponse["success"], reponse
        return reponse["error"]

    async def abonner(self) -> tuple[int, dict[str, Any]]:
        """``subscribe`` : renvoie l'id de l'abonnement et l'instantané."""
        message = {"type": "kanban_familial/subscribe"}
        await self.ws.send_json_auto_id(message)
        reponse = await self.resultat(message["id"])
        assert reponse["success"], reponse
        assert reponse["result"] is None
        instantane = await self.evenement(message["id"])
        assert instantane["type"] == "instantane"
        return message["id"], instantane

    async def evenement(self, abonnement: int) -> dict[str, Any]:
        """Prochain événement de l'abonnement."""
        while not self._evenements[abonnement]:
            message = await self._recevoir()
            assert message["type"] == "event", message
            self._evenements[message["id"]].append(message["event"])
        return self._evenements[abonnement].pop(0)

    async def evenements_en_attente(self, abonnement: int) -> list[dict[str, Any]]:
        """Événements reçus avant le résultat d'une lecture faite maintenant.

        Les messages arrivent dans l'ordre d'envoi : ce qui n'est pas arrivé
        avant ce résultat n'a pas été envoyé.
        """
        await self.ok("tableau")
        evenements, self._evenements[abonnement] = self._evenements[abonnement], []
        return evenements

    async def fermer(self) -> None:
        """Ferme la connexion."""
        await self.ws.close()


# ---------------------------------------------------------------------------
# P2-a : listes todo
# ---------------------------------------------------------------------------


async def appeler_todo(
    hass: HomeAssistant,
    service: str,
    entity_id: str | list[str],
    utilisateur: User | None = None,
    *,
    reponse: bool = False,
    **donnees: Any,
) -> Any:
    """Appelle une action ``todo.*`` ; sans utilisateur : contexte système."""
    return await hass.services.async_call(
        "todo",
        service,
        donnees,
        target={"entity_id": entity_id},
        blocking=True,
        context=Context(user_id=None if utilisateur is None else utilisateur.id),
        return_response=reponse,
    )


async def appeler_methode_todo(
    entite: Any, contexte: Context, methode: Callable[[], Awaitable[Any]]
) -> Any:
    """Appelle une méthode d'une liste en direct, comme le fait une action.

    HA 2026.11.3 pose le contexte dans la tâche de l'action, puis lance la
    méthode dans une tâche fille « eager » (``async_run_hass_job``) : la
    liste refuse un contexte lu dans la tâche même qui l'a posé.
    """
    entite.async_set_context(contexte)

    async def _methode() -> Any:
        return await methode()

    return await create_eager_task(_methode())


def entite_todo(hass: HomeAssistant, entity_id: str) -> Any:
    """L'objet entité d'une liste todo (pour appeler ses méthodes en direct)."""
    entite = hass.data[TODO_COMPONENT].get_entity(entity_id)
    assert entite is not None
    return entite


# ---------------------------------------------------------------------------
# P2-b : actions kanban_familial.*
# ---------------------------------------------------------------------------


async def appeler_action(
    hass: HomeAssistant,
    service: str,
    utilisateur: User | None = None,
    *,
    reponse: bool = False,
    **donnees: Any,
) -> Any:
    """Appelle une action ``kanban_familial.*`` ; sans utilisateur : système."""
    return await hass.services.async_call(
        DOMAIN,
        service,
        donnees,
        blocking=True,
        context=Context(user_id=None if utilisateur is None else utilisateur.id),
        return_response=reponse,
    )


# ---------------------------------------------------------------------------
# P3-a : tâches récurrentes
# ---------------------------------------------------------------------------

# Lundi 30 novembre 2026, 10 h, heure de Paris : l'horloge des tests P3-a.
LUNDI_10H = "2026-11-30T10:00:00+01:00"
# Horloge des tests aux dates en dur hors P3-a (début d'une règle au 1er
# décembre, ticket fini le 29 novembre) : sans elle, ils échoueraient un jour
# (un début à plus d'un an est refusé, un ticket fini est archivé après
# 14 jours). Elle avance.
HORLOGE_FIXE = pytest.mark.freeze_time("2026-12-01T10:00:00+01:00", tick=True)

# « Sortir les poubelles », lundi et jeudi à 20 h, à tour de rôle entre
# Enfant 1 et Enfant 2 (jeu neutre). Lot P3-d : les tests de P3-a décrivent le
# mode « dès que la précédente est faite » (la carte suivante est créée au
# passage en Fait) ; JOUR_MEME est la même règle dans le mode par défaut.
POUBELLES: dict[str, Any] = {
    "apparition": "des_que_faite",
    "regle": "FREQ=WEEKLY;BYDAY=MO,TH",
    "debut": "2026-11-30",
    "qui": {"mode": "tour_de_role", "membres": ["enfant_1", "enfant_2"]},
    "modele": {
        "titre": "Sortir les poubelles",
        "projet": "quotidien",
        "heure": "20:00",
        "picto": "mdi:delete",
        "description": "Le bac jaune aussi",
        "etiquettes": ["maison"],
        "priorite": "haute",
    },
}


JOUR_MEME: dict[str, Any] = {**POUBELLES, "apparition": "le_jour_meme"}


async def creer_regle(manager: Any, **surcharge: Any) -> Any:
    """Crée par le gestionnaire la règle « Sortir les poubelles » (surchargeable)."""
    champs = {**POUBELLES, "cree_par": "parent_a", **surcharge}
    return await manager.async_creer_recurrence(
        champs.pop("regle"),
        champs.pop("debut"),
        champs.pop("qui"),
        champs.pop("modele"),
        **champs,
    )


def cartes(manager: Any, regle_id: str) -> list[Any]:
    """Cartes d'une règle, par numéro d'occurrence."""
    return sorted(
        (t for t in manager.tickets() if t.recurrence_id == regle_id),
        key=lambda t: t.occurrence or 0,
    )


# ---------------------------------------------------------------------------
# P3-b : étoiles et envies
# ---------------------------------------------------------------------------


async def coup_de_main(
    manager: Any, enfant: str, titre: str = "Mettre la table", **surcharge: Any
) -> Any:
    """Crée un ticket Maison (coup de main) assigné à un enfant."""
    return await manager.async_creer_ticket(
        titre, "maison", **{"assignes": [enfant], **surcharge}
    )


async def donner_etoiles(manager: Any, enfant: str, n: int) -> None:
    """Donne ``n`` étoiles à un enfant (correction d'un parent, par le gestionnaire)."""
    await manager.async_corriger_etoiles(enfant, n, "départ du test", par="parent_a")


def disponible(manager: Any, enfant: str) -> int:
    """Étoiles disponibles d'un enfant."""
    return manager.compte_etoiles(enfant).disponible


def reserve(manager: Any, enfant: str) -> int:
    """Étoiles mises de côté d'un enfant."""
    return manager.compte_etoiles(enfant).reserve


def mouvements(manager: Any, ticket_id: str | None = None) -> list[Any]:
    """Mouvements du journal (ordre d'écriture), d'un ticket si donné."""
    return [
        m for m in manager._mouvements if ticket_id is None or m.ticket_id == ticket_id
    ]


# ---------------------------------------------------------------------------
# P3-g : coups de main à vérifier
# ---------------------------------------------------------------------------


def origine_enfant(enfant: str, *, mode_enfants: bool = False) -> Any:
    """Origine d'un geste d'enfant (tablette au nom de l'enfant)."""
    from custom_components.kanban_familial.changements import Origine

    return Origine(
        utilisateur_id="tablette",
        membre_id=enfant,
        ecran_partage=True,
        profil="enfant",
        mode_enfants=mode_enfants,
    )


def origine_parent(parent: str = "parent_a", *, mode_enfants: bool = False) -> Any:
    """Origine d'un geste de parent (compte lié), en mode enfants ou non."""
    from custom_components.kanban_familial.changements import Origine

    return Origine(
        utilisateur_id=f"compte_{parent}",
        membre_id=parent,
        profil="parent",
        mode_enfants=mode_enfants,
    )


async def soumettre(manager: Any, enfant: str, valeur: bool = True) -> Any:
    """Coche (ou décoche) « Coups de main à vérifier » pour un enfant."""
    return await manager.async_modifier_membre(enfant, coups_de_main_a_verifier=valeur)


async def finir(manager: Any, ticket_id: str, origine: Any = None) -> Any:
    """Passe un ticket dans Fait, avec l'origine donnée."""
    return await manager.async_modifier_ticket(
        ticket_id, statut="fait", origine=origine
    )


async def en_attente_de(
    manager: Any, enfant: str, titre: str = "Mettre la table"
) -> Any:
    """Un coup de main d'un enfant soumis, fini par lui : il attend."""
    await soumettre(manager, enfant)
    ticket = await coup_de_main(manager, enfant, titre)
    return await finir(manager, ticket.id, origine_enfant(enfant))
