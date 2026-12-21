"""API WebSocket du Kanban familial (lot P1-b, carte d03).

50 commandes ``kanban_familial/...`` : la lecture du tableau, l'abonnement en
temps réel et les écritures, avec les droits appliqués côté serveur
(``droits.py``). P1-d ajoute ``utilisateurs`` (comptes HA, pour les
Paramètres) et ``ecrans/modifier`` (écrans partagés), étend les commandes de
ticket (picto, nature, fiche complète) et donne le champ fautif des erreurs
(clé ``champs``). P2-a ajoute ``membre/archiver`` et ``groupe/archiver``.
P2-b ajoute ``notifications/destinataires`` et ``notifications/tester``, les
réglages ``notifier_*`` et les préférences ``notifications_coupees`` d'un
membre (protocole 1 inchangé : tout est additif).
P3-a ajoute les tâches récurrentes : la clé ``recurrences`` de l'instantané,
la collection ``recurrence`` dans les événements, et cinq commandes
``recurrence/creer``, ``modifier``, ``activer``, ``supprimer`` et ``apercu``
(protocole 1 inchangé).
P3-d ajoute ``apparition`` (« le_jour_meme » par défaut, ou
« des_que_faite ») à ``recurrence/creer`` et ``recurrence/modifier`` ; les
règles portent ``apparition`` et ``attendue_le``, les tickets
``annonce_differee`` (géré par l'intégration), les occurrences de l'aperçu
``attendue`` (protocole 1 inchangé : tout est additif).
P3-b ajoute les étoiles et les envies : la clé ``etoiles`` de l'instantané et
la collection ``etoiles`` des événements, **filtrées par abonné**
(``droits.etoiles_visibles``), trois commandes ``envie/proposer``,
``etoiles/corriger`` et ``etoiles/journal``, le code d'erreur
``etoiles_insuffisantes`` (clé ``manque``), les réglages ``etoiles_actives``
et ``prix_envie`` et l'``avatar_kawaii`` d'un membre (protocole 1 inchangé).
P3-e ajoute les modèles de tâches : la clé ``modeles`` de l'instantané et la
collection ``modele`` des événements, **réservées aux parents**
(``droits.modeles_visibles``), et sept commandes ``modele/creer``,
``modifier``, ``archiver``, ``supprimer``, ``ordonner``, ``appliquer`` et
``annuler`` ; les tickets portent ``modele_id`` (géré par l'intégration,
protocole 1 inchangé : tout est additif).
P3-g ajoute les coups de main à vérifier : la commande ``ticket/verifier``
(valider ou « Pas encore », parents seulement), le drapeau facultatif
``mode_enfants`` de ``ticket/deplacer``, le champ ``coups_de_main_a_verifier``
de ``membre/modifier``, le réglage ``notifier_verification`` ; les tickets
portent ``verification`` (géré par l'intégration, protocole 1 inchangé : tout
est additif).
P3-h ajoute les envies proposées par les parents : la clé
``envies_proposees`` de l'instantané et la collection ``envie_proposee`` des
événements, **filtrées par abonné** (``droits.envies_proposees_visibles`` :
une envie qui cesse d'être visible part en ``supprime``), quatre commandes
``envie_proposee/creer``, ``modifier``, ``archiver`` et ``ordonner``
(parents), et le champ ``envie_proposee_id`` de ``envie/proposer`` (titre,
picto et prix pris côté serveur) ; les envies portent ``proposee``
(protocole 1 inchangé : tout est additif).
P3-i ajoute ``heure_apparition`` (``HH:MM`` ou null, « le jour même »
seulement) à ``recurrence/creer``, ``modifier`` et ``apercu`` ; les règles le
portent (protocole 1 inchangé, toujours 48 commandes : tout est additif).
P3-j ajoute ``si_depassee`` (« garder » par défaut, ou « retirer ») à
``recurrence/creer``, ``modifier`` et ``apercu`` ; les règles le portent, les
tickets portent ``retiree`` et ``sursis_le`` (gérés par l'intégration) et
l'aperçu ``nb_retirees`` (protocole 1 inchangé, toujours 48 commandes : tout
est additif).
P3-k ajoute ``limite_envies_jour`` (« aucune », ou 1 à 10 ; « famille » aussi
pour un membre) à ``reglages/modifier`` et ``membre/modifier``, la clé
``envies_jour`` (``faites``, ``limite`` effective, ``fin``) des comptes
d'étoiles et le code d'erreur ``limite_envies``. Le réglage propre d'un
enfant est **retiré des membres** envoyés aux non-parents
(``droits.limites_envies_visibles`` ; protocole 1 inchangé, toujours 48
commandes : tout est additif).
P3-n ajoute les assistants IA : deux commandes ``assistants/etat`` et
``assistants/modifier`` (parents), la clé ``assistants`` de l'instantané et la
collection ``assistants`` des événements, **réservées aux parents** (``null``
et rien pour les autres), et les codes d'erreur ``assistant_*`` des gestes.
Les commandes de ticket passent par les mêmes fonctions ``gestes.preparer_*``
que les gestes des assistants (protocole 1 inchangé : tout est additif).
Le désabonnement passe par la commande standard ``unsubscribe_events``.

Le module s'appelle ``websocket.py`` (et non ``websocket_api.py``) pour éviter
toute confusion avec ``homeassistant.components.websocket_api``.

Ordre de traitement d'une commande d'écriture, toujours le même :
1. schéma (message d'erreur en français, construit à partir des codes stables
   de Probatio, jamais de leur texte anglais) ;
2. entrée chargée ;
3. les attentes nécessaires, s'il y en a (``hass.auth.async_get_user``) ;
4. puis, **sans aucun ``await`` jusqu'à l'appel du gestionnaire** : acteur,
   ticket visé (existence, version, archivage), droits, écriture. Le
   gestionnaire revérifie la version dans le même tour de boucle.
"""

from __future__ import annotations

from collections.abc import Awaitable, Callable, Mapping
from dataclasses import dataclass
import functools
import inspect
from typing import TYPE_CHECKING, Any, Final

from homeassistant.components import websocket_api
from homeassistant.components.websocket_api import ActiveConnection
from homeassistant.core import HomeAssistant, callback
import voluptuous as vol

from . import assistants, modeles as calcul_modeles
from .changements import Collection, Origine, Publication
from .const import (
    APERCU_DEFAUT,
    APERCU_MAX,
    CORRECTION_ETOILES_MAX,
    DESCRIPTION_MAX,
    DOMAIN,
    ENVIE_PROPOSEE_ENFANTS_MAX,
    ENVIE_PROPOSEE_TITRE_MAX,
    ENVIES_PROPOSEES_MAX,
    ERR_NOT_LOADED,
    JOURNAL_ETOILES_DEFAUT,
    JOURNAL_ETOILES_MAX,
    JOURS_FAIT_VISIBLES_MAX,
    LANGUES_REGLAGE,
    LIMITE_AUCUNE,
    LIMITE_EN_COURS_MAX,
    LIMITE_ENVIES_MAX,
    LIMITE_FAMILLE,
    MODELE_ANNULER_MAX,
    MODELE_JOURS_MAX,
    MODELE_MEMBRES_MAX,
    MODELE_NOM_MAX,
    MODELES_ORDONNER_MAX,
    MOT_MAX,
    MOTIF_CORRECTION_MAX,
    OPTION_ECRANS_PARTAGES,
    PRIX_ENVIE_MAX,
    PRIX_ENVIE_PROPOSEE_MAX,
    RECURRENCE_FOIS_MAX,
    RECURRENCE_MEMBRES_MAX,
    Apparition,
    BaseRecurrence,
    DecisionVerification,
    ModeAssistants,
    ModeQui,
    Nature,
    PourEnvie,
    PourModele,
    Priorite,
    Role,
    SiDepassee,
    Statut,
    TypeEcheanceModele,
    TypeFin,
    TypeNotification,
)
from .droits import (
    Acteur,
    comptes_candidats,
    envies_proposees_visibles,
    etoiles_visibles,
    limites_envies_visibles,
    modeles_visibles,
    resoudre_acteur,
    verifier_administration,
    verifier_archivage_membre,
    verifier_correction,
    verifier_envie,
    verifier_envies_proposees,
    verifier_journal,
    verifier_liaison,
    verifier_membre_cible,
    verifier_modele,
    verifier_parent,
    verifier_rendu,
    verifier_verification,
)
from .ecrans import comptes_lies, raisons_non_conforme, valider_ecrans
from .envies_proposees import CHAMPS_MODIFIABLES as _CHAMPS_ENVIE_PROPOSEE
from .exceptions import (
    ConflitEtat,
    ConflitVersion,
    ErreurValidation,
    EtoilesInsuffisantes,
    KanbanError,
)
from .gestes import (
    cible,
    preparer_archivage,
    preparer_assignation,
    preparer_creation,
    preparer_deplacement,
    preparer_modification,
    preparer_prise,
    traduire_erreur,
)
from .models import (
    EnvieProposee,
    ModeleTache,
    RegleRecurrence,
    Ticket,
    valider_person,
)
from .notifications import async_tester, cibles

if TYPE_CHECKING:
    from homeassistant.auth.models import User

    from . import KanbanConfigEntry
    from .manager import KanbanManager

PREFIXE: Final = f"{DOMAIN}/"

# ---------------------------------------------------------------------------
# Validateurs communs (aucune coercition ; formats et valeurs contrôlés par
# models.py)
# ---------------------------------------------------------------------------

_ENTIER_MAX = 2**53 - 1


def _entier_pos(valeur: Any) -> int:
    """Entier natif (pas un booléen), de 1 à 2**53 - 1."""
    if isinstance(valeur, bool) or not isinstance(valeur, int):
        raise vol.Invalid("entier attendu", code="type")
    if not 1 <= valeur <= _ENTIER_MAX:
        raise vol.Invalid("entier hors limites", code="range")
    return valeur


def _nombre(valeur: Any) -> int | float:
    """Nombre natif (pas un booléen) ; le modèle vérifie qu'il est fini."""
    if isinstance(valeur, bool) or not isinstance(valeur, int | float):
        raise vol.Invalid("nombre attendu", code="type")
    return valeur


def borne(minimum: int, maximum: int) -> Callable[[Any], int]:
    """Entier natif (pas un booléen) de ``minimum`` à ``maximum`` (code range)."""

    def valider(valeur: Any) -> int:
        if isinstance(valeur, bool) or not isinstance(valeur, int):
            raise vol.Invalid("entier attendu", code="type")
        if not minimum <= valeur <= maximum:
            raise vol.Invalid("entier hors limites", code="range")
        return valeur

    return valider


def limite_envies(*textes: str) -> Callable[[Any], int | str]:
    """Limite d'envies par jour (lot P3-k) : un des ``textes``, ou 1 à 10."""
    entier = borne(1, LIMITE_ENVIES_MAX)

    def valider(valeur: Any) -> int | str:
        if not isinstance(valeur, str):
            return entier(valeur)
        if valeur not in textes:
            raise vol.Invalid("valeur hors liste", code="not_in_list")
        return valeur

    return valider


_ID = vol.All(str, vol.Length(min=1, max=64))
_TEXTE = vol.All(str, vol.Length(max=200))
_DESCRIPTION = vol.All(str, vol.Length(max=DESCRIPTION_MAX))
_URL = vol.All(str, vol.Length(max=2_000))
_IDS = vol.All([_ID], vol.Length(max=50))
_ETIQUETTES = vol.All([vol.All(str, vol.Length(max=50))], vol.Length(max=20))
_STATUT = vol.In([s.value for s in Statut])
_PRIORITE = vol.In([p.value for p in Priorite])
_ROLE = vol.In([r.value for r in Role])
_ECHEANCE = vol.Any(
    None, {vol.Required("date"): str, vol.Optional("heure"): vol.Any(None, str)}
)
_ATTENTE = vol.Any(
    None,
    {vol.Required("motif"): _TEXTE, vol.Optional("relance_le"): vol.Any(None, str)},
)
# Format contrôlé par models.valider_picto (un seul émoji ou mdi:nom).
_PICTO = vol.Any(None, vol.All(str, vol.Length(min=1, max=64)))
_NATURE = vol.In([n.value for n in Nature])
_GROUPE = vol.Any(None, _ID)
_AU_NOM_DE = {vol.Optional("au_nom_de"): _ID}
_CIBLE = {vol.Required("ticket_id"): _ID, vol.Required("version"): _entier_pos}

# Nature d'une erreur de schéma, d'après le code stable de Probatio.
_NATURES: Final = {
    "required": "champ obligatoire manquant",
    "extra_keys_not_allowed": "champ non autorisé",
    "type": "type incorrect",
    "not_a_dictionary": "type incorrect",
    "not_a_sequence": "type incorrect",
    "length": "longueur hors limites",
    "range": "valeur hors limites",
    "not_in_list": "valeur hors liste",
}
_LONGUEUR_MAX_SEGMENT = 64


class _MessageMalForme(Exception):
    """Erreur de forme détectée hors du schéma (aucun champ à modifier)."""


class _NonCharge(Exception):
    """Aucune entrée du Kanban n'est chargée."""


def _chemin(chemin: list[Any]) -> str:
    texte = ""
    for segment in chemin:
        if isinstance(segment, int) and not isinstance(segment, bool):
            texte += f"[{segment}]"
        else:
            morceau = str(segment)[:_LONGUEUR_MAX_SEGMENT]
            texte += f".{morceau}" if texte else morceau
    return texte or "message"


def message_invalide(err: vol.Invalid) -> str:
    """Message français d'une erreur de schéma : champs fautifs et nature."""
    erreurs = err.errors if isinstance(err, vol.MultipleInvalid) else [err]
    parties: list[str] = []
    for erreur in erreurs:
        partie = f"{_chemin(list(erreur.path))} ({_NATURES.get(erreur.code, 'valeur invalide')})"
        if partie not in parties:
            parties.append(partie)
    return f"Message mal formé : {' ; '.join(parties)}."


def _traduire(err: Exception) -> tuple[str, str] | None:
    """Code WebSocket et message d'une erreur de l'intégration (table 5.5)."""
    match err:
        case vol.Invalid():
            return websocket_api.ERR_INVALID_FORMAT, message_invalide(err)
        case _MessageMalForme():
            return websocket_api.ERR_INVALID_FORMAT, f"Message mal formé : {err}."
        case _NonCharge():
            return ERR_NOT_LOADED, "Le Kanban familial n'est pas chargé."
    # Lot P3-n : la table des erreurs de l'intégration est partagée avec les
    # gestes des assistants (gestes.traduire_erreur).
    return traduire_erreur(err)


_ERREURS_TRADUITES = (
    vol.Invalid,
    _MessageMalForme,
    _NonCharge,
    KanbanError,
)


# ---------------------------------------------------------------------------
# Requête et décorateur commun
# ---------------------------------------------------------------------------


@dataclass(slots=True)
class _Requete:
    """Une commande reçue, après validation de son schéma."""

    hass: HomeAssistant
    connection: ActiveConnection
    msg: dict[str, Any]
    # Champs du message, sans id, type ni au_nom_de.
    donnees: dict[str, Any]
    au_nom_de: str | None

    @property
    def entree(self) -> KanbanConfigEntry:
        """L'entrée chargée, relue à chaque accès."""
        entrees = self.hass.config_entries.async_loaded_entries(DOMAIN)
        if not entrees:
            raise _NonCharge
        return entrees[0]

    @property
    def manager(self) -> KanbanManager:
        """Le gestionnaire de l'entrée chargée."""
        return self.entree.runtime_data

    @property
    def ecrans_partages(self) -> list[str]:
        """Comptes HA déclarés écrans partagés (options de l'entrée)."""
        return list(self.entree.options.get(OPTION_ECRANS_PARTAGES, []))

    @property
    def utilisateur(self) -> User:
        """Utilisateur HA de la connexion."""
        return self.connection.user

    def acteur(self) -> Acteur:
        """Acteur de la commande, recalculé à chaque appel (aucun cache)."""
        return resoudre_acteur(
            self.manager, self.ecrans_partages, self.utilisateur, self.au_nom_de
        )

    def origine(self, acteur: Acteur, *, mode_enfants: bool = False) -> Origine:
        """Origine des changements, avec le contexte HA de la commande.

        ``mode_enfants`` (lot P3-g) : le geste vient d'une vue enfants.
        """
        return acteur.origine(
            self.connection.context(self.msg), mode_enfants=mode_enfants
        )

    def repondre(self, resultat: Any = None) -> None:
        """Résultat de la commande."""
        self.connection.send_result(self.msg["id"], resultat)


type _Fonction = Callable[[_Requete], None] | Callable[[_Requete], Awaitable[None]]

_COMMANDES: list[websocket_api.const.WebSocketCommandHandler] = []


def _preparer(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
    schema: vol.Schema,
    au_moins_un: frozenset[str] | None,
) -> _Requete:
    donnees = schema({k: v for k, v in msg.items() if k not in ("id", "type")})
    au_nom_de = donnees.pop("au_nom_de", None)
    if au_moins_un is not None and not au_moins_un & set(donnees):
        raise _MessageMalForme("aucun champ à modifier")
    requete = _Requete(hass, connection, msg, donnees, au_nom_de)
    requete.entree  # noqa: B018  # not_loaded avant tout le reste
    return requete


def champs_fautifs(err: Exception) -> list[str] | None:
    """Champs fautifs d'une erreur de validation, pour le panneau (P1-d, 5.7).

    Chemin de chaque erreur de schéma, ou champ d'une ``ErreurValidation`` ;
    None pour les autres erreurs (pas de clé ``champs``).
    """
    if isinstance(err, vol.Invalid):
        erreurs = err.errors if isinstance(err, vol.MultipleInvalid) else [err]
        return list(dict.fromkeys(_chemin(list(e.path)) for e in erreurs))
    if isinstance(err, ErreurValidation) and err.champ:
        return [err.champ]
    return None


def _envoyer_erreur(connection: ActiveConnection, msg_id: int, err: Exception) -> None:
    traduction = _traduire(err)
    if traduction is None:  # pragma: no cover - filtré par _ERREURS_TRADUITES
        raise err
    message = websocket_api.error_message(msg_id, *traduction)
    champs = champs_fautifs(err)
    if champs:
        # send_error n'accepte pas de clé de plus ; home-assistant-js-websocket
        # rejette la promesse avec tout l'objet error.
        message["error"]["champs"] = champs
    if isinstance(err, EtoilesInsuffisantes):
        # P3-b : le panneau montre le manque en étoiles, sans texte.
        message["error"]["manque"] = err.manque
    connection.send_message(message)


def _commande(
    type_: str,
    champs: Mapping[Any, Any] | None = None,
    *,
    ecriture: bool = True,
    au_moins_un: frozenset[str] | None = None,
) -> Callable[[_Fonction], websocket_api.const.WebSocketCommandHandler]:
    """Déclare une commande ``kanban_familial/<type_>``.

    HA ne valide que ``type`` (et ``id``) ; le reste du message est validé
    ici, pour renvoyer un message d'erreur en français. Les clés en trop sont
    refusées. ``au_nom_de`` n'existe que dans les commandes d'écriture.
    """
    schema = vol.Schema({**(champs or {}), **(_AU_NOM_DE if ecriture else {})})
    nom = PREFIXE + type_
    schema_ha = vol.All(vol.Schema({vol.Required("type"): nom}, extra=vol.ALLOW_EXTRA))

    def decorer(fonction: _Fonction) -> websocket_api.const.WebSocketCommandHandler:
        if inspect.iscoroutinefunction(fonction):

            @websocket_api.websocket_command(schema_ha)
            @websocket_api.async_response
            @functools.wraps(fonction)
            async def gestionnaire_async(
                hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
            ) -> None:
                try:
                    requete = _preparer(hass, connection, msg, schema, au_moins_un)
                    await fonction(requete)  # type: ignore[misc]
                except _ERREURS_TRADUITES as err:
                    _envoyer_erreur(connection, msg["id"], err)

            gestionnaire: websocket_api.const.WebSocketCommandHandler = (
                gestionnaire_async
            )
        else:

            @websocket_api.websocket_command(schema_ha)
            @callback
            @functools.wraps(fonction)
            def gestionnaire_sync(
                hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
            ) -> None:
                try:
                    fonction(_preparer(hass, connection, msg, schema, au_moins_un))
                except _ERREURS_TRADUITES as err:
                    _envoyer_erreur(connection, msg["id"], err)

            gestionnaire = gestionnaire_sync

        _COMMANDES.append(gestionnaire)
        return gestionnaire

    return decorer


@callback
def async_enregistrer_commandes(hass: HomeAssistant) -> None:
    """Enregistre les commandes auprès de websocket_api (dans async_setup)."""
    for gestionnaire in _COMMANDES:
        websocket_api.async_register_command(hass, gestionnaire)


# ---------------------------------------------------------------------------
# Lecture et abonnement
# ---------------------------------------------------------------------------


def _etoiles_instantane(
    manager: KanbanManager, visibles: frozenset[str] | None
) -> dict[str, Any]:
    """Clé ``etoiles`` : ``{membre_id: compte}``, filtrée (P3-b, 3.3)."""
    ids = manager.ids_a_etoiles()
    if visibles is not None:
        ids = [i for i in ids if i in visibles]
    return {i: c.as_dict() for i, c in manager.comptes_etoiles(ids).items()}


def _sans_limite_envies(membre: Mapping[str, Any]) -> dict[str, Any]:
    """Copie d'un membre pour un non-parent (lot P3-k) : sans son réglage
    ``limite_envies_jour``. L'original n'est jamais modifié."""
    return {cle: v for cle, v in membre.items() if cle != "limite_envies_jour"}


def _instantane(requete: _Requete) -> dict[str, Any]:
    acteur = requete.acteur()
    manager = requete.manager
    contenu = manager.instantane()
    if not limites_envies_visibles(acteur):
        contenu = {
            **contenu,
            "membres": [_sans_limite_envies(m) for m in contenu["membres"]],
        }
    return {
        **contenu,
        "etoiles": _etoiles_instantane(manager, etoiles_visibles(acteur)),
        # Lot P3-e : les modèles de tâches, pour les seuls parents.
        "modeles": [m.as_dict() for m in manager.modeles()]
        if modeles_visibles(acteur)
        else [],
        # Lot P3-h : les envies proposées que l'appelant peut voir, dans
        # l'ordre des parents.
        "envies_proposees": [
            e.as_dict()
            for e in filter(
                envies_proposees_visibles(acteur), manager.envies_proposees()
            )
        ],
        # Lot P3-n : le réglage « Assistants IA », pour les seuls parents
        # (sans le journal, lu par ``assistants/etat``).
        "assistants": manager.reglages_assistants().as_dict()
        if modeles_visibles(acteur)
        else None,
        "moi": acteur.moi(),
    }


def _objet_en_dict(manager: KanbanManager, collection: Collection, objet: Any) -> Any:
    if objet is None:
        return None
    if collection is Collection.GROUPE:
        return manager.groupe_en_dict(objet)
    return objet.as_dict()


def _changement_en_dict(manager: KanbanManager, changement: Any) -> dict[str, Any]:
    resultat = {
        "collection": changement.collection.value,
        "action": changement.action.value,
        "id": changement.id,
        "objet": _objet_en_dict(manager, changement.collection, changement.objet),
    }
    if changement.collection is Collection.ETOILES:
        # P3-b : les mouvements de cette publication (forme d'etoiles/journal),
        # pour la félicitation « +1 étoile » du panneau.
        resultat["mouvements"] = [m.as_dict() for m in changement.objet.mouvements]
    return resultat


def _changement_envie_proposee(
    manager: KanbanManager,
    changement: Any,
    envie_visible: Callable[[EnvieProposee], bool] | None,
) -> dict[str, Any] | None:
    """Changement ``envie_proposee`` vu par un abonné (lot P3-h, 5.3).

    Visible après : transmis tel quel. Visible avant seulement (retirée, ou
    cible changée) : ``supprime``, sans objet. Jamais visible : rien.
    """
    if envie_visible is None or (
        changement.objet is not None and envie_visible(changement.objet)
    ):
        return _changement_en_dict(manager, changement)
    if changement.avant is not None and envie_visible(changement.avant):
        return {
            "collection": changement.collection.value,
            "action": "supprime",
            "id": changement.id,
            "objet": None,
        }
    return None


# Collections envoyées aux seuls parents : modèles (P3-e), réglage des
# assistants (P3-n).
_COLLECTIONS_PARENTS: Final = frozenset({Collection.MODELE, Collection.ASSISTANTS})


def evenement_changements(
    manager: KanbanManager,
    publication: Publication,
    visibles: frozenset[str] | None = None,
    *,
    modeles_visibles: bool = True,
    envie_visible: Callable[[EnvieProposee], bool] | None = None,
    limites_visibles: bool = True,
) -> dict[str, Any] | None:
    """Événement ``changements`` d'une publication, ou None s'il est vide.

    Lot P3-a : les règles de récurrence sont transmises comme le reste
    (l'instantané les contient).

    Lot P3-b : ``visibles`` filtre les changements ``etoiles`` (None : tous
    les comptes). Un événement dont il ne reste aucun changement n'est pas
    envoyé.

    Lot P3-e : ``modeles_visibles`` faux retire les changements ``modele``
    (abonné qui n'est pas parent) ; lot P3-n : et ``assistants``.

    Lot P3-h : ``envie_visible`` filtre les changements ``envie_proposee``
    (None : tous) ; voir ``_changement_envie_proposee``.

    Lot P3-k : ``limites_visibles`` faux retire ``limite_envies_jour`` des
    membres (abonné qui n'est pas parent).
    """
    changements: list[dict[str, Any]] = []
    for c in publication.changements:
        if c.collection is Collection.ENVIE_PROPOSEE:
            filtre = _changement_envie_proposee(manager, c, envie_visible)
            if filtre is not None:
                changements.append(filtre)
            continue
        if (
            c.collection is not Collection.ETOILES
            or visibles is None
            or c.id in visibles
        ) and (modeles_visibles or c.collection not in _COLLECTIONS_PARENTS):
            changement = _changement_en_dict(manager, c)
            if (
                c.collection is Collection.MEMBRE
                and changement["objet"] is not None
                and not limites_visibles
            ):
                changement["objet"] = _sans_limite_envies(changement["objet"])
            changements.append(changement)
    if not changements:
        return None
    return {
        "type": "changements",
        "origine": None
        if publication.origine is None
        else publication.origine.as_dict(),
        "changements": changements,
    }


def _aucune_envie(_envie: EnvieProposee) -> bool:
    """Prédicat d'un abonné dont l'acteur ne se calcule plus (déchargement)."""
    return False


@_commande("tableau", ecriture=False)
@callback
def _tableau(requete: _Requete) -> None:
    """Instantané du tableau, avec le profil de l'appelant (``moi``)."""
    requete.repondre(_instantane(requete))


@_commande("subscribe", ecriture=False)
@callback
def _subscribe(requete: _Requete) -> None:
    """Résultat vide, puis instantané, puis un événement par écriture.

    Tout se passe dans le même appel synchrone : aucun changement ne peut se
    glisser entre l'instantané et l'enregistrement de l'écouteur.
    """
    contenu = _instantane(requete)
    manager = requete.manager
    connection = requete.connection
    msg_id = requete.msg["id"]

    def visibles() -> frozenset[str] | None:
        """Comptes visibles, l'acteur étant recalculé à chaque publication.

        Un changement de rôle, de liaison ou d'écran partagé s'applique sans
        réabonnement. En cas d'erreur (entrée en déchargement), aucun compte.
        """
        try:
            return etoiles_visibles(requete.acteur())
        except _ERREURS_TRADUITES:
            return frozenset()

    def parent() -> bool:
        """Lot P3-e : l'abonné reçoit-il les modèles ? Acteur recalculé."""
        try:
            return modeles_visibles(requete.acteur())
        except _ERREURS_TRADUITES:
            return False

    def limites() -> bool:
        """Lot P3-k : l'abonné reçoit-il les limites propres ? Acteur recalculé."""
        try:
            return limites_envies_visibles(requete.acteur())
        except _ERREURS_TRADUITES:
            return False

    def envie_visible() -> Callable[[EnvieProposee], bool]:
        """Lot P3-h : envies proposées visibles de l'abonné. Acteur recalculé."""
        try:
            return envies_proposees_visibles(requete.acteur())
        except _ERREURS_TRADUITES:
            return _aucune_envie

    @callback
    def sur_publication(publication: Publication) -> None:
        collections = {c.collection for c in publication.changements}
        filtre = visibles() if Collection.ETOILES in collections else None
        evenement = evenement_changements(
            manager,
            publication,
            filtre,
            modeles_visibles=parent() if collections & _COLLECTIONS_PARENTS else True,
            envie_visible=envie_visible()
            if Collection.ENVIE_PROPOSEE in collections
            else None,
            limites_visibles=limites() if Collection.MEMBRE in collections else True,
        )
        if evenement is not None:
            connection.send_event(msg_id, evenement)

    @callback
    def sur_fin() -> None:
        connection.send_event(msg_id, {"type": "fin", "raison": "dechargement"})

    connection.subscriptions[msg_id] = manager.ecouter(sur_publication, sur_fin)
    connection.send_result(msg_id)
    connection.send_event(msg_id, {"type": "instantane", **contenu})


# ---------------------------------------------------------------------------
# Tickets
# ---------------------------------------------------------------------------


def _cible(requete: _Requete, *, archive_permis: bool = False) -> Ticket:
    """Ticket visé : existence, puis version, puis archivage (gestes.cible)."""
    return cible(
        requete.manager,
        requete.donnees["ticket_id"],
        requete.donnees["version"],
        archive_permis=archive_permis,
    )


async def _modifier_ticket(
    requete: _Requete,
    acteur: Acteur,
    ticket: Ticket,
    *,
    mode_enfants: bool = False,
    **changements: Any,
) -> None:
    nouveau = await requete.manager.async_modifier_ticket(
        ticket.id,
        version_attendue=ticket.version,
        origine=requete.origine(acteur, mode_enfants=mode_enfants),
        **changements,
    )
    requete.repondre({"ticket": nouveau.as_dict()})


def _extraire(donnees: Mapping[str, Any], cles: tuple[str, ...]) -> dict[str, Any]:
    """Champs facultatifs présents dans le message (seul l'envoyé change)."""
    return {cle: donnees[cle] for cle in cles if cle in donnees}


@_commande(
    "ticket/creer",
    {
        vol.Required("titre"): _TEXTE,
        vol.Required("projet"): _ID,
        vol.Optional("description"): _DESCRIPTION,
        vol.Optional("statut"): _STATUT,
        vol.Optional("assignes"): _IDS,
        vol.Optional("groupe"): _GROUPE,
        vol.Optional("priorite"): _PRIORITE,
        vol.Optional("echeance"): _ECHEANCE,
        vol.Optional("etiquettes"): _ETIQUETTES,
        vol.Optional("attente"): _ATTENTE,
        vol.Optional("ordre"): _nombre,
        vol.Optional("picto"): _PICTO,
        vol.Optional("nature"): _NATURE,
    },
)
async def _ticket_creer(requete: _Requete) -> None:
    """Création ; un enfant ou un écran ne donne pas la nature (forcée)."""
    acteur = requete.acteur()
    manager = requete.manager
    champs = preparer_creation(manager, acteur, requete.donnees)
    ticket = await manager.async_creer_ticket(origine=requete.origine(acteur), **champs)
    requete.repondre({"ticket": ticket.as_dict()})


@_commande(
    "ticket/deplacer",
    {
        **_CIBLE,
        vol.Required("statut"): _STATUT,
        vol.Optional("ordre"): _nombre,
        vol.Optional("attente"): _ATTENTE,
        # Lot P3-g : geste fait depuis une vue enfants (couloirs, vue d'un
        # enfant, carte murale). Ne change aucun droit ; il ne peut que
        # faire attendre l'étoile d'un enfant soumis à vérification.
        vol.Optional("mode_enfants"): bool,
    },
)
async def _ticket_deplacer(requete: _Requete) -> None:
    acteur = requete.acteur()
    donnees = requete.donnees
    ticket = preparer_deplacement(
        requete.manager,
        acteur,
        donnees["ticket_id"],
        donnees["version"],
        Statut(donnees["statut"]),
        donnees.get("attente") is not None,
    )
    await _modifier_ticket(
        requete,
        acteur,
        ticket,
        mode_enfants=donnees.get("mode_enfants", False),
        **_extraire(donnees, ("statut", "ordre", "attente")),
    )


_CHAMPS_MODIFIER_TICKET = (
    "titre",
    "description",
    "projet",
    "priorite",
    "echeance",
    "etiquettes",
    "picto",
    "nature",
    "assignes",
    "groupe",
    "statut",
    "attente",
)


@_commande(
    "ticket/modifier",
    {
        **_CIBLE,
        vol.Optional("titre"): _TEXTE,
        vol.Optional("description"): _DESCRIPTION,
        vol.Optional("projet"): _ID,
        vol.Optional("priorite"): _PRIORITE,
        vol.Optional("echeance"): _ECHEANCE,
        vol.Optional("etiquettes"): _ETIQUETTES,
        vol.Optional("picto"): _PICTO,
        vol.Optional("nature"): _NATURE,
        vol.Optional("assignes"): _IDS,
        vol.Optional("groupe"): _GROUPE,
        vol.Optional("statut"): _STATUT,
        vol.Optional("attente"): _ATTENTE,
    },
    au_moins_un=frozenset(_CHAMPS_MODIFIER_TICKET),
)
async def _ticket_modifier(requete: _Requete) -> None:
    """Enregistrement de la fiche : une écriture atomique, parents seulement.

    Les invariants du gestionnaire s'appliquent (fin de colonne, fait_le,
    attente vidée, pris_par effacé, nature à la sortie de « Idées »).
    """
    acteur = requete.acteur()
    ticket = preparer_modification(
        requete.manager,
        acteur,
        requete.donnees["ticket_id"],
        requete.donnees["version"],
    )
    await _modifier_ticket(
        requete, acteur, ticket, **_extraire(requete.donnees, _CHAMPS_MODIFIER_TICKET)
    )


@_commande(
    "ticket/assigner",
    {
        **_CIBLE,
        vol.Required("assignes"): _IDS,
        vol.Optional("groupe"): _GROUPE,
    },
)
async def _ticket_assigner(requete: _Requete) -> None:
    acteur = requete.acteur()
    ticket = preparer_assignation(
        requete.manager,
        acteur,
        requete.donnees["ticket_id"],
        requete.donnees["version"],
    )
    await _modifier_ticket(
        requete, acteur, ticket, **_extraire(requete.donnees, ("assignes", "groupe"))
    )


@_commande("ticket/prendre", _CIBLE)
async def _ticket_prendre(requete: _Requete) -> None:
    acteur = requete.acteur()
    manager = requete.manager
    ticket, membre_id = preparer_prise(
        manager, acteur, requete.donnees["ticket_id"], requete.donnees["version"]
    )
    nouveau = await manager.async_prendre_ticket(
        ticket.id,
        membre_id,
        version_attendue=ticket.version,
        origine=requete.origine(acteur),
    )
    requete.repondre({"ticket": nouveau.as_dict()})


@_commande("ticket/rendre", _CIBLE)
async def _ticket_rendre(requete: _Requete) -> None:
    """Rend au groupe un ticket pris soi-même et pas encore commencé (Q2)."""
    acteur = requete.acteur()
    ticket = _cible(requete)
    verifier_rendu(acteur, ticket)
    assert acteur.membre is not None  # garanti par verifier_rendu
    nouveau = await requete.manager.async_rendre_ticket(
        ticket.id,
        acteur.membre.id,
        version_attendue=ticket.version,
        origine=requete.origine(acteur),
    )
    requete.repondre({"ticket": nouveau.as_dict()})


@_commande("ticket/valider", {**_CIBLE, vol.Optional("nature"): _NATURE})
async def _ticket_valider(requete: _Requete) -> None:
    """Sans ``nature``, l'idée prend la nature par défaut de son projet."""
    acteur = requete.acteur()
    ticket = _cible(requete)
    verifier_parent(acteur, "valider")
    if ticket.statut != Statut.IDEE:
        raise ConflitEtat("Seule une idée peut être validée.")
    await _modifier_ticket(
        requete,
        acteur,
        ticket,
        statut=Statut.A_FAIRE.value,
        **_extraire(requete.donnees, ("nature",)),
    )


async def _archiver(
    requete: _Requete,
    acteur: Acteur,
    ticket: Ticket,
    archive: bool,
    *,
    ecarter: bool = False,
) -> None:
    nouveau = await requete.manager.async_archiver_ticket(
        ticket.id,
        archive,
        version_attendue=ticket.version,
        origine=requete.origine(acteur),
        ecarter=ecarter,
    )
    requete.repondre({"ticket": nouveau.as_dict()})


@_commande("ticket/ecarter", _CIBLE)
async def _ticket_ecarter(requete: _Requete) -> None:
    acteur = requete.acteur()
    ticket = _cible(requete)
    verifier_parent(acteur, "ecarter")
    if ticket.statut != Statut.IDEE:
        raise ConflitEtat("Seule une idée peut être écartée.")
    await _archiver(requete, acteur, ticket, True, ecarter=True)


@_commande("ticket/archiver", {**_CIBLE, vol.Optional("archive", default=True): bool})
async def _ticket_archiver(requete: _Requete) -> None:
    acteur = requete.acteur()
    ticket = preparer_archivage(
        requete.manager,
        acteur,
        requete.donnees["ticket_id"],
        requete.donnees["version"],
    )
    await _archiver(requete, acteur, ticket, requete.donnees["archive"])


@_commande("ticket/supprimer", _CIBLE)
async def _ticket_supprimer(requete: _Requete) -> None:
    acteur = requete.acteur()
    ticket = _cible(requete, archive_permis=True)
    verifier_parent(acteur, "supprimer")
    await requete.manager.async_supprimer_ticket(
        ticket.id, version_attendue=ticket.version, origine=requete.origine(acteur)
    )
    requete.repondre()


@_commande(
    "ticket/verifier",
    {
        **_CIBLE,
        vol.Required("decision"): vol.In([d.value for d in DecisionVerification]),
        # Seulement avec « pas_encore » (sinon invalid_format, champ « mot »).
        vol.Optional("mot"): vol.Any(None, vol.All(str, vol.Length(max=MOT_MAX))),
    },
)
async def _ticket_verifier(requete: _Requete) -> None:
    """Lot P3-g : valider ou refuser (« Pas encore ») un coup de main.

    Parents seulement. Réponse : le ticket et les enfants qui gagnent une
    étoile (``gagnants``, vide pour un refus).
    """
    acteur = requete.acteur()
    ticket = _cible(requete)
    verifier_verification(acteur)
    nouveau, gagnants = await requete.manager.async_verifier_coup_de_main(
        ticket.id,
        decision=requete.donnees["decision"],
        mot=requete.donnees.get("mot"),
        version_attendue=ticket.version,
        origine=requete.origine(acteur),
    )
    requete.repondre({"ticket": nouveau.as_dict(), "gagnants": gagnants})


# ---------------------------------------------------------------------------
# Tâches récurrentes (lot P3-a)
# ---------------------------------------------------------------------------

_REGLE = vol.All(str, vol.Length(min=1, max=200))
_BASE = vol.In([b.value for b in BaseRecurrence])
# Lot P3-d : quand naît la carte suivante (null refusé).
_APPARITION = vol.In([a.value for a in Apparition])
# Lot P3-j : que devient une carte dont le jour est passé (null refusé).
_SI_DEPASSEE = vol.In([s.value for s in SiDepassee])
# Formats contrôlés par models.py (AAAA-MM-JJ, HH:MM).
_DATE = vol.All(str, vol.Length(max=10))
_HEURE = vol.Any(None, vol.All(str, vol.Length(max=5)))
_QUI = {
    vol.Required("mode"): vol.In([m.value for m in ModeQui]),
    vol.Optional("membres", default=list): vol.All(
        [_ID], vol.Length(max=RECURRENCE_MEMBRES_MAX)
    ),
}
_FIN = vol.Any(
    None,
    {
        vol.Required("type"): vol.In([t.value for t in TypeFin]),
        vol.Optional("date"): vol.Any(None, _DATE),
        vol.Optional("nombre"): vol.Any(None, borne(1, RECURRENCE_FOIS_MAX)),
    },
)
_MODELE = {
    vol.Required("titre"): _TEXTE,
    vol.Required("projet"): _ID,
    vol.Optional("description"): _DESCRIPTION,
    vol.Optional("priorite"): _PRIORITE,
    vol.Optional("etiquettes"): _ETIQUETTES,
    vol.Optional("groupe"): _GROUPE,
    vol.Optional("heure"): _HEURE,
    vol.Optional("picto"): _PICTO,
    vol.Optional("nature"): vol.Any(None, _NATURE),
}
_REGLE_CIBLE = {
    vol.Required("recurrence_id"): _ID,
    vol.Required("version"): _entier_pos,
}
# Réglages de la règle (création, modification) et du brouillon d'aperçu.
_CHAMPS_REGLE = (
    "regle",
    "base",
    "debut",
    "qui",
    "fin",
    "modele",
    "apparition",
    "heure_apparition",
    "si_depassee",
)
_CHAMPS_BROUILLON = (
    "regle",
    "base",
    "debut",
    "qui",
    "fin",
    "heure",
    "groupe",
    "heure_apparition",
    "si_depassee",
)


def _regle_cible(requete: _Requete) -> RegleRecurrence:
    """Règle visée : existence (``not_found``), puis version."""
    regle = requete.manager.recurrence(requete.donnees["recurrence_id"])
    version = requete.donnees["version"]
    if regle.version != version:
        raise ConflitVersion(regle.version, version, "recurrence")
    return regle


def _reponse_regle(regle: RegleRecurrence, ticket: Ticket | None) -> dict[str, Any]:
    return {
        "recurrence": regle.as_dict(),
        "ticket": None if ticket is None else ticket.as_dict(),
    }


@_commande(
    "recurrence/creer",
    {
        vol.Required("regle"): _REGLE,
        vol.Required("base"): _BASE,
        vol.Optional("debut"): _DATE,
        vol.Required("qui"): _QUI,
        vol.Optional("fin"): _FIN,
        vol.Required("modele"): _MODELE,
        vol.Optional("apparition", default=Apparition.LE_JOUR_MEME.value): _APPARITION,
        # Lot P3-i : heure d'apparition (« le jour même » seulement).
        vol.Optional("heure_apparition"): _HEURE,
        vol.Optional("si_depassee", default=SiDepassee.GARDER.value): _SI_DEPASSEE,
        # Rattacher un ticket existant : il devient la carte n° 1.
        vol.Inclusive("ticket_id", "rattachement"): _ID,
        vol.Inclusive("version", "rattachement"): _entier_pos,
    },
)
async def _recurrence_creer(requete: _Requete) -> None:
    """Crée la règle et sa carte n° 1 (ou rattache un ticket) : parents seulement.

    Lot P3-d : ``ticket`` est null quand la carte n° 1 est seulement attendue
    (date plus tard, ou, lot P3-i, heure d'apparition pas encore passée).
    """
    acteur = requete.acteur()
    manager = requete.manager
    donnees = requete.donnees
    ticket_id = donnees.get("ticket_id")
    if ticket_id is not None:
        _cible(requete)
    verifier_parent(acteur, "recurrence")
    regle = await manager.async_creer_recurrence(
        donnees["regle"],
        donnees.get("debut"),
        donnees["qui"],
        donnees["modele"],
        base=donnees["base"],
        fin=donnees.get("fin"),
        apparition=donnees["apparition"],
        heure_apparition=donnees.get("heure_apparition"),
        si_depassee=donnees["si_depassee"],
        cree_par=acteur.membre_id,
        ticket_id=ticket_id,
        version_attendue=donnees.get("version"),
        origine=requete.origine(acteur),
    )
    requete.repondre(_reponse_regle(regle, manager.derniere_carte(regle)))


@_commande(
    "recurrence/modifier",
    {
        **_REGLE_CIBLE,
        vol.Optional("regle"): _REGLE,
        vol.Optional("base"): _BASE,
        vol.Optional("debut"): _DATE,
        vol.Optional("qui"): _QUI,
        vol.Optional("fin"): _FIN,
        vol.Optional("modele"): _MODELE,
        vol.Optional("apparition"): _APPARITION,
        # Lot P3-i : null vide le champ ; absent, il ne change pas.
        vol.Optional("heure_apparition"): _HEURE,
        # Lot P3-j : absent, l'option ne change pas.
        vol.Optional("si_depassee"): _SI_DEPASSEE,
        vol.Optional("recalculer_carte_ouverte", default=False): bool,
    },
    au_moins_un=frozenset(_CHAMPS_REGLE),
)
async def _recurrence_modifier(requete: _Requete) -> None:
    """Modifie la règle (cartes suivantes) ; la carte ouverte seulement sur demande."""
    acteur = requete.acteur()
    regle = _regle_cible(requete)
    verifier_parent(acteur, "recurrence")
    manager = requete.manager
    recalculer = requete.donnees["recalculer_carte_ouverte"]
    nouvelle = await manager.async_modifier_recurrence(
        regle.id,
        version_attendue=regle.version,
        recalculer_carte_ouverte=recalculer,
        origine=requete.origine(acteur),
        **_extraire(requete.donnees, _CHAMPS_REGLE),
    )
    # P3-d : la carte recalée, ou celle que la modification a fait naître.
    # Une règle qui attendait ne recale que sa date attendue : une ancienne
    # carte rouverte n'a pas bougé (relecture P3-d).
    recalee = recalculer and regle.attendue_le is None
    carte = (
        manager.carte_ouverte(nouvelle)
        if recalee or nouvelle.derniere_occurrence > regle.derniere_occurrence
        else None
    )
    requete.repondre(_reponse_regle(nouvelle, carte))


@_commande("recurrence/activer", {**_REGLE_CIBLE, vol.Required("active"): bool})
async def _recurrence_activer(requete: _Requete) -> None:
    """Arrête ou reprend la règle ; ``ticket`` : la carte créée à la reprise."""
    acteur = requete.acteur()
    regle = _regle_cible(requete)
    verifier_parent(acteur, "recurrence")
    manager = requete.manager
    nouvelle = await manager.async_activer_recurrence(
        regle.id,
        requete.donnees["active"],
        version_attendue=regle.version,
        origine=requete.origine(acteur),
    )
    carte = (
        manager.derniere_carte(nouvelle)
        if nouvelle.derniere_occurrence > regle.derniere_occurrence
        else None
    )
    requete.repondre(_reponse_regle(nouvelle, carte))


@_commande("recurrence/supprimer", _REGLE_CIBLE)
async def _recurrence_supprimer(requete: _Requete) -> None:
    """Supprime la règle ; ses cartes sont détachées (deviennent ordinaires)."""
    acteur = requete.acteur()
    regle = _regle_cible(requete)
    verifier_parent(acteur, "recurrence")
    await requete.manager.async_supprimer_recurrence(
        regle.id, version_attendue=regle.version, origine=requete.origine(acteur)
    )
    requete.repondre()


@_commande(
    "recurrence/apercu",
    {
        vol.Optional("recurrence_id"): _ID,
        vol.Optional("regle"): _REGLE,
        vol.Optional("base"): _BASE,
        vol.Optional("debut"): _DATE,
        vol.Optional("qui"): _QUI,
        vol.Optional("fin"): _FIN,
        vol.Optional("heure"): _HEURE,
        vol.Optional("groupe"): _GROUPE,
        vol.Optional("heure_apparition"): _HEURE,
        vol.Optional("si_depassee"): _SI_DEPASSEE,
        vol.Optional("nombre", default=APERCU_DEFAUT): borne(1, APERCU_MAX),
        vol.Optional("recalculer", default=False): bool,
    },
    ecriture=False,
)
@callback
def _recurrence_apercu(requete: _Requete) -> None:
    """Prochaines cartes d'une règle ou d'un brouillon (lecture, comme ``tableau``).

    Soit ``recurrence_id`` seul ; soit un brouillon (``regle``, ``base`` et
    ``qui`` obligatoires), avec ``recurrence_id`` pour en reprendre les ancres
    (édition). Rien n'est écrit. ``recalculer`` (facultatif, relecture P3-d) :
    la case « Recalculer aussi la prochaine carte » du brouillon d'édition.
    """
    donnees = requete.donnees
    brouillon = {c: donnees[c] for c in _CHAMPS_BROUILLON if c in donnees}
    if brouillon:
        manquants = [c for c in ("regle", "base", "qui") if c not in brouillon]
        if manquants:
            raise _MessageMalForme(
                f"brouillon incomplet ({', '.join(manquants)} manquant)"
            )
    elif "recurrence_id" not in donnees:
        raise _MessageMalForme("recurrence_id ou brouillon attendu")
    requete.repondre(
        requete.manager.apercu_recurrence(
            recurrence_id=donnees.get("recurrence_id"),
            brouillon=brouillon or None,
            nombre=donnees["nombre"],
            recalculer=donnees["recalculer"],
        )
    )


# ---------------------------------------------------------------------------
# Modèles de tâches (lot P3-e) : parents seulement
# ---------------------------------------------------------------------------

_POUR = vol.In([p.value for p in PourModele])
_NOM_MODELE = vol.All(str, vol.Length(max=MODELE_NOM_MAX))
_MEMBRES_MODELE = vol.All([_ID], vol.Length(max=MODELE_MEMBRES_MAX))
_ECHEANCE_MODELE = {
    vol.Required("type"): vol.In([t.value for t in TypeEcheanceModele]),
    vol.Optional("jours"): vol.Any(None, borne(1, MODELE_JOURS_MAX)),
}
_MODELE_CIBLE = {
    vol.Required("modele_id"): _ID,
    vol.Required("version"): _entier_pos,
}
_CHAMPS_MODELE = ("nom", "contenu", "pour", "membres", "echeance")


def _modele_cible(requete: _Requete) -> ModeleTache:
    """Modèle visé : existence (``not_found``), puis version.

    Toujours appelé **après** ``verifier_modele`` : un non-parent ne doit
    apprendre ni l'existence d'un modèle ni sa version (relecture P3-e).
    """
    modele = requete.manager.modele(requete.donnees["modele_id"])
    version = requete.donnees["version"]
    if modele.version != version:
        raise ConflitVersion(modele.version, version, "modele")
    return modele


@_commande(
    "modele/creer",
    {
        vol.Optional("nom"): _NOM_MODELE,
        vol.Required("contenu"): _MODELE,
        vol.Required("pour"): _POUR,
        vol.Optional("membres", default=list): _MEMBRES_MODELE,
        vol.Optional("echeance"): _ECHEANCE_MODELE,
    },
)
async def _modele_creer(requete: _Requete) -> None:
    """Crée un modèle de tâche (en fin de liste)."""
    acteur = requete.acteur()
    verifier_modele(acteur)
    donnees = requete.donnees
    modele = await requete.manager.async_creer_modele(
        donnees["contenu"],
        donnees["pour"],
        nom=donnees.get("nom"),
        membres=donnees["membres"],
        echeance=donnees.get("echeance"),
        cree_par=acteur.membre_id,
        origine=requete.origine(acteur),
    )
    requete.repondre({"modele": modele.as_dict()})


@_commande(
    "modele/modifier",
    {
        **_MODELE_CIBLE,
        vol.Optional("nom"): _NOM_MODELE,
        vol.Optional("contenu"): _MODELE,
        vol.Optional("pour"): _POUR,
        vol.Optional("membres"): _MEMBRES_MODELE,
        vol.Optional("echeance"): _ECHEANCE_MODELE,
    },
    au_moins_un=frozenset(_CHAMPS_MODELE),
)
async def _modele_modifier(requete: _Requete) -> None:
    """Modifie un modèle (contenu remplacé en entier) ; les tickets ne changent pas."""
    acteur = requete.acteur()
    verifier_modele(acteur)
    modele = _modele_cible(requete)
    nouveau = await requete.manager.async_modifier_modele(
        modele.id,
        version_attendue=modele.version,
        origine=requete.origine(acteur),
        **_extraire(requete.donnees, _CHAMPS_MODELE),
    )
    requete.repondre({"modele": nouveau.as_dict()})


@_commande(
    "modele/archiver",
    {**_MODELE_CIBLE, vol.Optional("archive", default=True): bool},
)
async def _modele_archiver(requete: _Requete) -> None:
    """Archive (plus de bouton) ou désarchive (en fin de liste) un modèle."""
    acteur = requete.acteur()
    verifier_modele(acteur)
    modele = _modele_cible(requete)
    nouveau = await requete.manager.async_archiver_modele(
        modele.id,
        requete.donnees["archive"],
        version_attendue=modele.version,
        origine=requete.origine(acteur),
    )
    requete.repondre({"modele": nouveau.as_dict()})


@_commande("modele/supprimer", _MODELE_CIBLE)
async def _modele_supprimer(requete: _Requete) -> None:
    """Supprime un modèle ; les tickets nés de lui gardent leur ``modele_id``."""
    acteur = requete.acteur()
    verifier_modele(acteur)
    modele = _modele_cible(requete)
    await requete.manager.async_supprimer_modele(
        modele.id, version_attendue=modele.version, origine=requete.origine(acteur)
    )
    requete.repondre()


@_commande(
    "modele/ordonner",
    {
        vol.Required("modele_ids"): vol.All(
            [_ID], vol.Length(max=MODELES_ORDONNER_MAX)
        ),
    },
)
async def _modele_ordonner(requete: _Requete) -> None:
    """Range les modèles actifs (liste complète, dans le nouvel ordre)."""
    acteur = requete.acteur()
    verifier_modele(acteur)
    modeles = await requete.manager.async_ordonner_modeles(
        requete.donnees["modele_ids"], origine=requete.origine(acteur)
    )
    requete.repondre({"modeles": [m.as_dict() for m in modeles]})


@_commande(
    "modele/appliquer",
    {
        vol.Required("modele_id"): _ID,
        vol.Optional("membres"): vol.All(
            [_ID], vol.Length(min=1, max=MODELE_MEMBRES_MAX)
        ),
        vol.Optional("echeance"): _ECHEANCE_MODELE,
    },
)
async def _modele_appliquer(requete: _Requete) -> None:
    """Déclenche un modèle : ses tickets, créés en une écriture (sans version).

    Un toucher ne doit pas échouer parce qu'un autre parent a renommé le
    modèle : le serveur applique le modèle de cet instant.
    """
    acteur = requete.acteur()
    verifier_modele(acteur)
    donnees = requete.donnees
    resultat = await requete.manager.async_appliquer_modele(
        donnees["modele_id"],
        membres=donnees.get("membres"),
        echeance=donnees.get("echeance"),
        cree_par=acteur.membre_id,
        systeme=acteur.systeme,
        origine=requete.origine(acteur),
    )
    requete.repondre(
        {
            "tickets": [t.as_dict() for t in resultat.tickets],
            "ticket_ids": [t.id for t in resultat.tickets],
            "membres_sautes": list(resultat.membres_sautes),
            "tickets_existants": list(resultat.tickets_existants),
            "message": resultat.message,
        }
    )


@_commande(
    "modele/annuler",
    {
        vol.Required("tickets"): vol.All(
            [_CIBLE], vol.Length(min=1, max=MODELE_ANNULER_MAX)
        ),
    },
)
async def _modele_annuler(requete: _Requete) -> None:
    """« Annuler » : archive les tickets nés d'un modèle, s'ils sont inchangés."""
    acteur = requete.acteur()
    verifier_modele(acteur)
    archives, gardes = await requete.manager.async_annuler_application(
        [(c["ticket_id"], c["version"]) for c in requete.donnees["tickets"]],
        origine=requete.origine(acteur),
    )
    requete.repondre(
        {
            "archives": [t.id for t in archives],
            "gardes": gardes,
            "message": calcul_modeles.message_annulation(
                requete.manager.textes_serveur(), len(archives), len(gardes)
            ),
        }
    )


# ---------------------------------------------------------------------------
# Membres
# ---------------------------------------------------------------------------


def _sans_doublon(valeur: list[Any]) -> list[Any]:
    """Liste sans doublon (code ``range`` : valeur hors limites)."""
    if len(set(valeur)) != len(valeur):
        raise vol.Invalid("doublon", code="range")
    return valeur


# Lot P2-b : types de notification qu'un parent ne veut pas recevoir.
_NOTIFICATIONS_COUPEES = vol.All(
    [vol.In([t.value for t in TypeNotification])],
    vol.Length(max=len(TypeNotification)),
    _sans_doublon,
)

_CHAMPS_MEMBRE = {
    vol.Optional("avatar"): vol.Any(None, _URL),
    # P3-b : identifiant du catalogue, contrôlé par le gestionnaire.
    vol.Optional("avatar_kawaii"): vol.Any(None, vol.All(str, vol.Length(max=32))),
    vol.Optional("person"): vol.Any(None, _TEXTE),
    vol.Optional("utilisateur_id"): vol.Any(None, _ID),
    vol.Optional("notifications_coupees"): _NOTIFICATIONS_COUPEES,
}
_NOMS_CHAMPS_MEMBRE = (
    "prenom",
    "role",
    "couleur",
    "avatar",
    "person",
    "utilisateur_id",
    "notifications_coupees",
    "avatar_kawaii",
    # Lot P3-g : seulement à la modification (un enfant se crée sans).
    "coups_de_main_a_verifier",
    # Lot P3-k : de même (un nouvel enfant suit la famille).
    "limite_envies_jour",
)


async def _utilisateur_lie(requete: _Requete) -> tuple[str, User | None] | None:
    """Lit l'utilisateur HA à lier, s'il y en a un (seule attente permise)."""
    utilisateur_id = requete.donnees.get("utilisateur_id")
    if utilisateur_id is None:
        return None
    return utilisateur_id, await requete.hass.auth.async_get_user(utilisateur_id)


def _verifier_person(requete: _Requete) -> None:
    """``person``, s'il est fourni et non nul, doit exister dans hass.states.

    Le modèle ne contrôle que le format : une personne supprimée plus tard
    n'empêche pas le chargement.
    """
    person = requete.donnees.get("person")
    if person is None or person == "":
        return
    valider_person(person)
    if requete.hass.states.get(person) is None:
        raise ErreurValidation(f"person : entité inconnue {person}", "person")


def _verifier_utilisateur(
    requete: _Requete, lien: tuple[str, User | None] | None
) -> None:
    """CL20 : l'utilisateur existe, est actif, n'est pas système ni écran partagé."""
    if lien is None:
        return
    utilisateur_id, utilisateur = lien
    if utilisateur is None:
        raise ErreurValidation(
            f"utilisateur_id : utilisateur Home Assistant inconnu {utilisateur_id}",
            "utilisateur_id",
        )
    if utilisateur.system_generated:
        raise ErreurValidation(
            "utilisateur_id : un utilisateur système ne peut pas être lié à un membre",
            "utilisateur_id",
        )
    if not utilisateur.is_active:
        raise ErreurValidation(
            "utilisateur_id : un compte Home Assistant désactivé ne peut pas être "
            "lié à un membre",
            "utilisateur_id",
        )
    if utilisateur_id in requete.ecrans_partages:
        raise ErreurValidation(
            "utilisateur_id : un écran partagé ne peut pas être lié à un membre",
            "utilisateur_id",
        )


async def _administration_apres_attente(
    requete: _Requete,
) -> tuple[Acteur, tuple[str, User | None] | None]:
    """Droits contrôlés avant l'attente (prudence) puis de nouveau après.

    Rien n'est attendu entre le second contrôle et l'écriture.
    """
    verifier_administration(requete.acteur())
    lien = await _utilisateur_lie(requete)
    acteur = requete.acteur()
    verifier_administration(acteur)
    return acteur, lien


@_commande(
    "membre/creer",
    {
        vol.Required("prenom"): _TEXTE,
        vol.Required("role"): _ROLE,
        vol.Required("couleur"): _TEXTE,
        **_CHAMPS_MEMBRE,
    },
)
async def _membre_creer(requete: _Requete) -> None:
    acteur, lien = await _administration_apres_attente(requete)
    donnees = requete.donnees
    verifier_liaison(acteur, donnees["role"], donnees.get("utilisateur_id"))
    _verifier_utilisateur(requete, lien)
    _verifier_person(requete)
    membre = await requete.manager.async_creer_membre(
        origine=requete.origine(acteur), **requete.donnees
    )
    requete.repondre({"membre": membre.as_dict()})


@_commande(
    "membre/modifier",
    {
        vol.Required("membre_id"): _ID,
        vol.Optional("prenom"): _TEXTE,
        vol.Optional("role"): _ROLE,
        vol.Optional("couleur"): _TEXTE,
        **_CHAMPS_MEMBRE,
        # Lot P3-g : refusé à vrai pour un parent (gestionnaire).
        vol.Optional("coups_de_main_a_verifier"): bool,
        # Lot P3-k : autre chose que « famille » est refusé pour un parent.
        vol.Optional("limite_envies_jour"): limite_envies(
            LIMITE_FAMILLE, LIMITE_AUCUNE
        ),
    },
    au_moins_un=frozenset(_NOMS_CHAMPS_MEMBRE),
)
async def _membre_modifier(requete: _Requete) -> None:
    acteur, lien = await _administration_apres_attente(requete)
    changements = dict(requete.donnees)
    membre_id = changements.pop("membre_id")
    verifier_membre_cible(acteur, membre_id, changements)
    actuel = requete.manager.membre(membre_id)
    verifier_liaison(
        acteur,
        changements.get("role", actuel.role),
        changements.get("utilisateur_id", actuel.utilisateur_id),
    )
    _verifier_utilisateur(requete, lien)
    _verifier_person(requete)
    membre = await requete.manager.async_modifier_membre(
        membre_id, origine=requete.origine(acteur), **changements
    )
    requete.repondre({"membre": membre.as_dict()})


@_commande("membre/supprimer", {vol.Required("membre_id"): _ID})
async def _membre_supprimer(requete: _Requete) -> None:
    acteur = requete.acteur()
    verifier_administration(acteur)
    membre_id = requete.donnees["membre_id"]
    verifier_membre_cible(acteur, membre_id, None)
    await requete.manager.async_supprimer_membre(
        membre_id, origine=requete.origine(acteur)
    )
    requete.repondre()


@_commande(
    "membre/archiver",
    {vol.Required("membre_id"): _ID, vol.Optional("archive", default=True): bool},
)
async def _membre_archiver(requete: _Requete) -> None:
    """Archive ou réactive un membre (P2-a) : tout parent, pas son propre membre.

    Le résultat n'est qu'un accusé : l'événement ``changements`` fait foi.
    """
    acteur = requete.acteur()
    verifier_administration(acteur)
    membre_id = requete.donnees["membre_id"]
    archive = requete.donnees["archive"]
    if archive:
        verifier_archivage_membre(acteur, membre_id)
    membre = await requete.manager.async_archiver_membre(
        membre_id, archive, origine=requete.origine(acteur)
    )
    requete.repondre({"membre": membre.as_dict()})


# ---------------------------------------------------------------------------
# Groupes
# ---------------------------------------------------------------------------


@_commande("groupe/creer", {vol.Required("nom"): _TEXTE, vol.Optional("membres"): _IDS})
async def _groupe_creer(requete: _Requete) -> None:
    acteur = requete.acteur()
    verifier_administration(acteur)
    manager = requete.manager
    groupe = await manager.async_creer_groupe(
        origine=requete.origine(acteur), **requete.donnees
    )
    requete.repondre({"groupe": manager.groupe_en_dict(groupe)})


@_commande(
    "groupe/modifier",
    {
        vol.Required("groupe_id"): _ID,
        vol.Optional("nom"): _TEXTE,
        vol.Optional("membres"): _IDS,
    },
    au_moins_un=frozenset({"nom", "membres"}),
)
async def _groupe_modifier(requete: _Requete) -> None:
    acteur = requete.acteur()
    verifier_administration(acteur)
    manager = requete.manager
    changements = dict(requete.donnees)
    groupe_id = changements.pop("groupe_id")
    groupe = await manager.async_modifier_groupe(
        groupe_id, origine=requete.origine(acteur), **changements
    )
    requete.repondre({"groupe": manager.groupe_en_dict(groupe)})


@_commande("groupe/supprimer", {vol.Required("groupe_id"): _ID})
async def _groupe_supprimer(requete: _Requete) -> None:
    acteur = requete.acteur()
    verifier_administration(acteur)
    await requete.manager.async_supprimer_groupe(
        requete.donnees["groupe_id"], origine=requete.origine(acteur)
    )
    requete.repondre()


@_commande(
    "groupe/archiver",
    {vol.Required("groupe_id"): _ID, vol.Optional("archive", default=True): bool},
)
async def _groupe_archiver(requete: _Requete) -> None:
    """Archive ou réactive un groupe libre (P2-a) : tout parent."""
    acteur = requete.acteur()
    verifier_administration(acteur)
    manager = requete.manager
    groupe = await manager.async_archiver_groupe(
        requete.donnees["groupe_id"],
        requete.donnees["archive"],
        origine=requete.origine(acteur),
    )
    requete.repondre({"groupe": manager.groupe_en_dict(groupe)})


# ---------------------------------------------------------------------------
# Projets
# ---------------------------------------------------------------------------


@_commande(
    "projet/creer",
    {
        vol.Required("nom"): _TEXTE,
        vol.Required("icone"): _TEXTE,
        vol.Required("couleur"): _TEXTE,
        vol.Optional("nature_par_defaut"): _NATURE,
    },
)
async def _projet_creer(requete: _Requete) -> None:
    acteur = requete.acteur()
    verifier_administration(acteur)
    projet = await requete.manager.async_creer_projet(
        origine=requete.origine(acteur), **requete.donnees
    )
    requete.repondre({"projet": projet.as_dict()})


@_commande(
    "projet/modifier",
    {
        vol.Required("projet_id"): _ID,
        vol.Optional("nom"): _TEXTE,
        vol.Optional("icone"): _TEXTE,
        vol.Optional("couleur"): _TEXTE,
        vol.Optional("archive"): bool,
        vol.Optional("nature_par_defaut"): _NATURE,
    },
    au_moins_un=frozenset({"nom", "icone", "couleur", "archive", "nature_par_defaut"}),
)
async def _projet_modifier(requete: _Requete) -> None:
    acteur = requete.acteur()
    verifier_administration(acteur)
    changements = dict(requete.donnees)
    projet_id = changements.pop("projet_id")
    projet = await requete.manager.async_modifier_projet(
        projet_id, origine=requete.origine(acteur), **changements
    )
    requete.repondre({"projet": projet.as_dict()})


@_commande("projet/supprimer", {vol.Required("projet_id"): _ID})
async def _projet_supprimer(requete: _Requete) -> None:
    acteur = requete.acteur()
    verifier_administration(acteur)
    await requete.manager.async_supprimer_projet(
        requete.donnees["projet_id"], origine=requete.origine(acteur)
    )
    requete.repondre()


# ---------------------------------------------------------------------------
# Réglages
# ---------------------------------------------------------------------------

_REGLAGES_BOOLEENS = (
    "boite_a_idees",
    "enfants_creent_directement",
    "limite_en_cours_active",
    "archiver_fait",
    # Lot P2-b : notifications aux parents, par type.
    "notifier_assignation",
    "notifier_fait_enfant",
    "notifier_idee",
    "notifier_relance",
    # Lot P3-b : étoiles du mode enfants.
    "etoiles_actives",
    # Lot P3-g : notification « Un coup de main attend ma vérification ».
    "notifier_verification",
)
# Bornes des réglages entiers (P1-d) : hors bornes, invalid_format (range).
_REGLAGES_ENTIERS = {
    "limite_en_cours": borne(1, LIMITE_EN_COURS_MAX),
    "archiver_fait_apres_jours": borne(1, JOURS_FAIT_VISIBLES_MAX),
    # Lot P3-b : prix d'une envie, de 1 à 20 étoiles.
    "prix_envie": borne(1, PRIX_ENVIE_MAX),
}


@_commande(
    "reglages/modifier",
    {
        **{vol.Optional(cle): bool for cle in _REGLAGES_BOOLEENS},
        **{vol.Optional(cle): v for cle, v in _REGLAGES_ENTIERS.items()},
        # Lot P3-f : « auto » (comme Home Assistant), « fr » ou « en ».
        vol.Optional("langue"): vol.In(LANGUES_REGLAGE),
        # Lot P3-k : envies par jour et par enfant, « aucune » ou 1 à 10.
        vol.Optional("limite_envies_jour"): limite_envies(LIMITE_AUCUNE),
    },
    au_moins_un=frozenset(
        (*_REGLAGES_BOOLEENS, *_REGLAGES_ENTIERS, "langue", "limite_envies_jour")
    ),
)
async def _reglages_modifier(requete: _Requete) -> None:
    acteur = requete.acteur()
    verifier_administration(acteur)
    reglages = await requete.manager.async_modifier_reglages(
        origine=requete.origine(acteur), **requete.donnees
    )
    requete.repondre({"reglages": reglages.as_dict()})


# ---------------------------------------------------------------------------
# Étoiles et envies (lot P3-b)
# ---------------------------------------------------------------------------


def _non_nul(valeur: int) -> int:
    """Montant d'une correction : jamais 0 (code ``range``)."""
    if valeur == 0:
        raise vol.Invalid("montant nul", code="range")
    return valeur


@_commande(
    "envie/proposer",
    {
        # Envie écrite : titre et picto obligatoires (le picto est ce que
        # l'enfant a choisi ; format contrôlé par models.valider_picto).
        # Envie proposée par les parents (lot P3-h) : envie_proposee_id seul ;
        # titre, picto et prix viennent du serveur.
        vol.Optional("titre"): vol.All(str, vol.Length(min=1, max=200)),
        vol.Optional("picto"): vol.All(str, vol.Length(min=1, max=64)),
        vol.Required("projet"): _ID,
        vol.Optional("envie_proposee_id"): _ID,
    },
)
async def _envie_proposer(requete: _Requete) -> None:
    """Un enfant demande une envie : idée assignée à lui, étoiles réservées.

    Exactement un des deux modes (lot P3-h, Q6) : ``envie_proposee_id``, ou
    ``titre`` et ``picto`` (``invalid_format`` sinon). Réponse : le ticket et
    le compte de l'enfant. Limite du jour atteinte : ``limite_envies`` (lot
    P3-k) ; pas assez d'étoiles : ``etoiles_insuffisantes`` (clé ``manque``) ;
    rien n'est alors écrit.
    """
    donnees = requete.donnees
    _verifier_mode_envie(donnees)
    acteur = requete.acteur()
    manager = requete.manager
    verifier_envie(acteur, manager.reglages())
    assert acteur.membre is not None  # garanti par verifier_envie
    ticket, compte = await manager.async_proposer_envie(
        acteur.membre.id,
        donnees.get("titre"),
        donnees.get("picto"),
        donnees["projet"],
        envie_proposee_id=donnees.get("envie_proposee_id"),
        origine=requete.origine(acteur),
    )
    requete.repondre({"ticket": ticket.as_dict(), "etoiles": compte.as_dict()})


def _verifier_mode_envie(donnees: Mapping[str, Any]) -> None:
    """``envie/proposer`` : une envie proposée **ou** une envie écrite (P3-h).

    Avec ``envie_proposee_id``, ``titre`` et ``picto`` sont refusés : jamais
    le client ne fixe le titre ou le prix d'une envie proposée. Sans lui,
    ``titre`` et ``picto`` sont obligatoires (comme en P3-b).
    """
    if "envie_proposee_id" in donnees:
        en_trop = [c for c in ("titre", "picto") if c in donnees]
        if en_trop:
            raise ErreurValidation(
                f"Message mal formé : {', '.join(en_trop)} (interdit avec "
                "envie_proposee_id).",
                "envie_proposee_id",
            )
        return
    for champ in ("titre", "picto"):
        if champ not in donnees:
            raise ErreurValidation(
                f"Message mal formé : {champ} (champ obligatoire manquant).", champ
            )


# ---------------------------------------------------------------------------
# Envies proposées par les parents (lot P3-h) : gestion réservée aux parents
# ---------------------------------------------------------------------------

_TITRE_ENVIE_PROPOSEE = vol.All(str, vol.Length(min=1, max=ENVIE_PROPOSEE_TITRE_MAX))
_PICTO_ENVIE_PROPOSEE = vol.All(str, vol.Length(min=1, max=64))
_PRIX_ENVIE_PROPOSEE = borne(1, PRIX_ENVIE_PROPOSEE_MAX)
_POUR_ENVIE = vol.In([p.value for p in PourEnvie])
_ENFANTS_ENVIE = vol.All([_ID], vol.Length(max=ENVIE_PROPOSEE_ENFANTS_MAX))
_ENVIE_PROPOSEE_CIBLE = {
    vol.Required("envie_proposee_id"): _ID,
    vol.Required("version"): _entier_pos,
}


def _envie_proposee_cible(requete: _Requete) -> EnvieProposee:
    """Envie visée : existence (``not_found``), puis version.

    Toujours appelé **après** ``verifier_envies_proposees`` : un non-parent
    n'apprend ni l'existence d'une envie retirée ni sa version.
    """
    envie = requete.manager.envie_proposee(requete.donnees["envie_proposee_id"])
    version = requete.donnees["version"]
    if envie.version != version:
        raise ConflitVersion(envie.version, version, "envie_proposee")
    return envie


@_commande(
    "envie_proposee/creer",
    {
        vol.Required("titre"): _TITRE_ENVIE_PROPOSEE,
        vol.Required("picto"): _PICTO_ENVIE_PROPOSEE,
        vol.Required("prix"): _PRIX_ENVIE_PROPOSEE,
        vol.Optional("pour", default=PourEnvie.TOUS.value): _POUR_ENVIE,
        vol.Optional("enfants", default=list): _ENFANTS_ENVIE,
        vol.Optional("une_seule_fois", default=False): bool,
    },
)
async def _envie_proposee_creer(requete: _Requete) -> None:
    """Ajoute une envie proposée (en fin d'ordre)."""
    acteur = requete.acteur()
    verifier_envies_proposees(acteur)
    donnees = requete.donnees
    envie = await requete.manager.async_creer_envie_proposee(
        donnees["titre"],
        donnees["picto"],
        donnees["prix"],
        pour=donnees["pour"],
        enfants=donnees["enfants"],
        une_seule_fois=donnees["une_seule_fois"],
        cree_par=acteur.membre_id,
        origine=requete.origine(acteur),
    )
    requete.repondre({"envie_proposee": envie.as_dict()})


@_commande(
    "envie_proposee/modifier",
    {
        **_ENVIE_PROPOSEE_CIBLE,
        vol.Optional("titre"): _TITRE_ENVIE_PROPOSEE,
        vol.Optional("picto"): _PICTO_ENVIE_PROPOSEE,
        vol.Optional("prix"): _PRIX_ENVIE_PROPOSEE,
        vol.Optional("pour"): _POUR_ENVIE,
        vol.Optional("enfants"): _ENFANTS_ENVIE,
        vol.Optional("une_seule_fois"): bool,
    },
    au_moins_un=frozenset(_CHAMPS_ENVIE_PROPOSEE),
)
async def _envie_proposee_modifier(requete: _Requete) -> None:
    """Modifie une envie proposée ; une demande déjà faite garde son prix."""
    acteur = requete.acteur()
    verifier_envies_proposees(acteur)
    envie = _envie_proposee_cible(requete)
    nouvelle = await requete.manager.async_modifier_envie_proposee(
        envie.id,
        version_attendue=envie.version,
        origine=requete.origine(acteur),
        **_extraire(requete.donnees, _CHAMPS_ENVIE_PROPOSEE),
    )
    requete.repondre({"envie_proposee": nouvelle.as_dict()})


@_commande(
    "envie_proposee/archiver",
    {**_ENVIE_PROPOSEE_CIBLE, vol.Optional("archive", default=True): bool},
)
async def _envie_proposee_archiver(requete: _Requete) -> None:
    """« Retirer » (archive) ou « Annuler » (``archive: false``, même place)."""
    acteur = requete.acteur()
    verifier_envies_proposees(acteur)
    envie = _envie_proposee_cible(requete)
    nouvelle = await requete.manager.async_archiver_envie_proposee(
        envie.id,
        requete.donnees["archive"],
        version_attendue=envie.version,
        origine=requete.origine(acteur),
    )
    requete.repondre({"envie_proposee": nouvelle.as_dict()})


@_commande(
    "envie_proposee/ordonner",
    {vol.Required("ids"): vol.All([_ID], vol.Length(max=ENVIES_PROPOSEES_MAX))},
)
async def _envie_proposee_ordonner(requete: _Requete) -> None:
    """Range les envies actives (liste complète, dans le nouvel ordre)."""
    acteur = requete.acteur()
    verifier_envies_proposees(acteur)
    envies = await requete.manager.async_ordonner_envies_proposees(
        requete.donnees["ids"], origine=requete.origine(acteur)
    )
    requete.repondre({"envies_proposees": [e.as_dict() for e in envies]})


@_commande(
    "etoiles/corriger",
    {
        vol.Required("membre_id"): _ID,
        vol.Required("montant"): vol.All(
            borne(-CORRECTION_ETOILES_MAX, CORRECTION_ETOILES_MAX), _non_nul
        ),
        vol.Optional("motif"): vol.Any(
            None, vol.All(str, vol.Length(max=MOTIF_CORRECTION_MAX))
        ),
    },
)
async def _etoiles_corriger(requete: _Requete) -> None:
    """Un parent corrige le disponible d'un enfant, avec une trace."""
    acteur = requete.acteur()
    verifier_correction(acteur)
    donnees = requete.donnees
    compte = await requete.manager.async_corriger_etoiles(
        donnees["membre_id"],
        donnees["montant"],
        donnees.get("motif"),
        par=acteur.membre_id,
        origine=requete.origine(acteur),
    )
    requete.repondre({"etoiles": compte.as_dict()})


@_commande(
    "etoiles/journal",
    {
        vol.Optional("membre_id"): _ID,
        vol.Optional("limite", default=JOURNAL_ETOILES_DEFAUT): borne(
            1, JOURNAL_ETOILES_MAX
        ),
        # Lecture, mais au nom d'un enfant depuis la tablette (son journal).
        **_AU_NOM_DE,
    },
    ecriture=False,
)
@callback
def _etoiles_journal(requete: _Requete) -> None:
    """Mouvements du plus récent au plus ancien (parents ; un enfant, le sien).

    Sans ``membre_id`` : tous les enfants visibles. Le titre d'un ticket
    supprimé depuis reste dans le mouvement.
    """
    acteur = requete.acteur()
    manager = requete.manager
    membre_id = verifier_journal(acteur, requete.donnees.get("membre_id"))
    if membre_id is not None:
        manager.membre(membre_id)  # not_found pour un membre inconnu
    mouvements = manager.journal_etoiles(
        None if membre_id is None else [membre_id], requete.donnees["limite"]
    )
    requete.repondre({"mouvements": [m.as_dict() for m in mouvements]})


# ---------------------------------------------------------------------------
# Comptes HA et écrans partagés (lot P1-d)
# ---------------------------------------------------------------------------


def _compte_en_dict(
    ident: str,
    utilisateur: User | None,
    ecrans: list[str],
    lies: set[str],
    membres_par_compte: dict[str, str],
) -> dict[str, Any]:
    """Un compte HA pour les Paramètres : jamais son nom de connexion."""
    raisons = raisons_non_conforme(ident, utilisateur, lies)
    return {
        "id": ident,
        "nom": (utilisateur.name if utilisateur else None) or ident,
        "admin": bool(utilisateur and utilisateur.is_admin),
        "actif": bool(utilisateur and utilisateur.is_active),
        "ecran": ident in ecrans,
        "membre_id": membres_par_compte.get(ident),
        "eligible_ecran": not raisons,
        "raisons": raisons,
    }


@_commande("utilisateurs", ecriture=False)
async def _utilisateurs(requete: _Requete) -> None:
    """Comptes HA (sans les comptes système), pour lier un membre ou un écran.

    ``config/auth/list`` est réservé aux administrateurs HA ; un parent non
    administrateur gère pourtant les membres (Q1 de P1-b). Droits contrôlés
    avant et après l'attente. Un compte système n'apparaît que s'il est
    déclaré écran (pour pouvoir le retirer) ; un écran déclaré inexistant est
    ajouté à la fin, avec la raison ``inexistant``.
    """
    verifier_administration(requete.acteur())
    tous = await requete.hass.auth.async_get_users()
    verifier_administration(requete.acteur())
    ecrans = list(dict.fromkeys(requete.ecrans_partages))
    membres = requete.manager.membres()
    lies = comptes_lies(membres)
    par_compte = {m.utilisateur_id: m.id for m in membres if m.utilisateur_id}
    connus = {u.id for u in tous}
    liste = [
        _compte_en_dict(u.id, u, ecrans, lies, par_compte)
        for u in tous
        if not u.system_generated or u.id in ecrans
    ]
    liste.extend(
        _compte_en_dict(ident, None, ecrans, lies, par_compte)
        for ident in ecrans
        if ident not in connus
    )
    requete.repondre({"utilisateurs": liste})


@_commande("ecrans/modifier", {vol.Required(OPTION_ECRANS_PARTAGES): _IDS})
async def _ecrans_modifier(requete: _Requete) -> None:
    """Déclare les écrans partagés depuis le panneau (tout parent, Q3 de P1-d).

    Même stockage et mêmes règles que le flux d'options (``ecrans.py``). Seul
    un compte lecteur peut devenir écran : il gagne les droits d'un enfant.
    L'entrée n'est pas rechargée : l'écouteur de mise à jour publie
    ``ecrans``, et la commande suivante de ce compte résout son nouveau
    profil.
    """
    verifier_administration(requete.acteur())
    utilisateurs = {u.id: u for u in await requete.hass.auth.async_get_users()}
    # Rien n'est attendu entre ce second contrôle et l'écriture.
    verifier_administration(requete.acteur())
    entree = requete.entree
    liste = valider_ecrans(
        requete.donnees[OPTION_ECRANS_PARTAGES],
        list(entree.options.get(OPTION_ECRANS_PARTAGES, [])),
        utilisateurs,
        comptes_lies(requete.manager.membres()),
    )
    requete.hass.config_entries.async_update_entry(
        entree, options={**entree.options, OPTION_ECRANS_PARTAGES: liste}
    )
    requete.repondre({OPTION_ECRANS_PARTAGES: liste})


# ---------------------------------------------------------------------------
# Notifications aux parents (lot P2-b)
# ---------------------------------------------------------------------------


@_commande("notifications/destinataires", ecriture=False)
@callback
def _notifications_destinataires(requete: _Requete) -> None:
    """Chaque parent actif, ses téléphones et ses préférences (parents seulement).

    Les noms d'appareils ne sont ni pour les enfants ni pour l'écran partagé.
    Les cibles sont recalculées à chaque lecture (aucun cache).
    """
    verifier_administration(requete.acteur())
    destinataires = [
        {
            "membre_id": membre.id,
            "cibles": [c.as_dict() for c in cibles(requete.hass, membre)],
            "notifications_coupees": list(membre.notifications_coupees),
        }
        for membre in requete.manager.membres_actifs()
        if membre.role == Role.PARENT
    ]
    requete.repondre({"destinataires": destinataires})


@_commande("notifications/tester", {vol.Required("membre_id"): _ID}, ecriture=False)
async def _notifications_tester(requete: _Requete) -> None:
    """Message de test aux téléphones d'un parent actif.

    Ne modifie aucune donnée. Droits contrôlés avant **et** après l'attente
    des envois ; la réponse donne les envois réussis et les erreurs.
    """
    verifier_administration(requete.acteur())
    membre_id = requete.donnees["membre_id"]
    membre = requete.manager.membre(membre_id)
    if membre.role != Role.PARENT or membre.archive:
        raise ErreurValidation(
            "membre_id : seul un parent actif reçoit les notifications", "membre_id"
        )
    resultat = await async_tester(
        requete.hass,
        membre,
        requete.connection.context(requete.msg),
        requete.manager.textes_serveur(),
    )
    verifier_administration(requete.acteur())
    requete.repondre(resultat)


# ---------------------------------------------------------------------------
# Assistants IA (lot P3-n)
# ---------------------------------------------------------------------------


@_commande("assistants/etat", ecriture=False)
async def _assistants_etat(requete: _Requete) -> None:
    """Réglage, comptes candidats, serveur MCP, adresse, journal (parents).

    Droits contrôlés avant et après l'attente des comptes HA.
    """
    verifier_administration(requete.acteur())
    utilisateurs = await requete.hass.auth.async_get_users()
    verifier_administration(requete.acteur())
    manager = requete.manager
    reglages = manager.reglages_assistants()
    candidats = comptes_candidats(manager, requete.ecrans_partages, utilisateurs)
    requete.repondre(
        {
            "reglages": reglages.as_dict(),
            "candidats": [c.as_dict() for c in candidats],
            "serveur_mcp": assistants.etat_serveur_mcp(requete.hass),
            "adresse": assistants.adresse_mcp(requete.hass),
            "gestes_proposes": assistants.gestes_proposes_maintenant(
                requete.hass, reglages
            ),
            "journal": [g.as_dict() for g in manager.journal_assistants()],
        }
    )


_CHAMPS_ASSISTANTS = ("actif", "mode", "comptes", "etoiles")


@_commande(
    "assistants/modifier",
    {
        vol.Required("version"): _entier_pos,
        vol.Optional("actif"): bool,
        vol.Optional("mode"): vol.In([m.value for m in ModeAssistants]),
        vol.Optional("comptes"): _IDS,
        vol.Optional("etoiles"): bool,
    },
    au_moins_un=frozenset(_CHAMPS_ASSISTANTS),
)
async def _assistants_modifier(requete: _Requete) -> None:
    """Change le réglage « Assistants IA » (tout parent).

    Au premier allumage, tous les comptes candidats sont cochés et le mode
    passe à « Lire et agir » ; l'API LLM est déclarée sans redémarrage. Rien
    n'est attendu entre le second contrôle des droits et l'écriture.
    """
    verifier_administration(requete.acteur())
    utilisateurs = await requete.hass.auth.async_get_users()
    acteur = requete.acteur()
    verifier_administration(acteur)
    manager = requete.manager
    candidats = comptes_candidats(manager, requete.ecrans_partages, utilisateurs)
    reglages = await manager.async_modifier_assistants(
        requete.donnees["version"],
        origine=requete.origine(acteur),
        candidats=[c.utilisateur_id for c in candidats],
        **_extraire(requete.donnees, _CHAMPS_ASSISTANTS),
    )
    requete.repondre({"reglages": reglages.as_dict()})
