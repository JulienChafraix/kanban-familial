"""Notifications aux parents par l'app Companion (lot P2-b, carte d10).

Trois étapes :

1. ``envois_de(manager, publication)`` (pur) : à partir d'une publication du
   gestionnaire, la liste des notifications à envoyer, avec leur type, leur
   destinataire, leur titre et leur message (sections 3.10 et 3.11 de
   l'analyse) ;
2. ``cibles(hass, membre)`` : les téléphones d'un parent, recalculés à chaque
   envoi (section 3.9) ;
3. ``async_envoyer(hass, envois, contexte)`` : les appels aux services
   ``notify``, chacun à part ; un échec est journalisé en avertissement et
   n'empêche pas les autres.

Seuls les parents actifs reçoivent quelque chose, jamais l'auteur de
l'action, et seulement les types activés pour la famille et non coupés par
le parent. Les messages sont en français, quelle que soit la langue de HA.

Lot P3-b : une envie est une idée (type ``idee``, même réglage), avec son
titre et son message ; « Tâche finie » annonce « +1 étoile » quand un gain
sur ce ticket figure dans la même publication.
"""

from __future__ import annotations

from collections.abc import Iterable, Iterator
from dataclasses import dataclass
from datetime import date
import logging
from typing import TYPE_CHECKING, Any

from homeassistant.core import Context, HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.util import slugify

from .changements import Action, Collection, Origine, Publication
from .const import (
    GROUPE_NOTIFICATIONS,
    STATUTS_OUVERTS,
    TAG_TEST,
    TITRE_NOTIFICATION_MAX,
    URL_PANNEAU,
    Role,
    Statut,
    TypeMouvement,
    TypeNotification,
)
from .evenements import relance_vient_d_etre_faite
from .models import Membre, Ticket

if TYPE_CHECKING:
    from .manager import KanbanManager

_LOGGER = logging.getLogger(__name__)

DOMAINE_NOTIFY = "notify"
DOMAINE_MOBILE_APP = "mobile_app"
# Repli sans lien : l'entité notify de l'app (titre et message seulement).
SERVICE_ENTITE = "send_message"

TITRE_TEST = "Kanban · Test"
MESSAGE_TEST = "Les notifications du Kanban arrivent bien sur ce téléphone."

_TITRES: dict[str, str] = {
    "assignation": "Kanban · Nouvelle tâche",
    "groupe": "Kanban · Tâche à prendre",
    # Lot P3-a : carte d'une tâche récurrente générée pour un parent.
    "tour": "Kanban · À votre tour",
    TypeNotification.FAIT_ENFANT: "Kanban · Tâche finie",
    TypeNotification.IDEE: "Kanban · Idée à valider",
    TypeNotification.RELANCE: "Kanban · Relance",
    # Lot P3-b : une envie d'un enfant (type idee).
    "envie": "Kanban · Envie à valider",
}


@dataclass(frozen=True, slots=True, kw_only=True)
class Envoi:
    """Une notification à envoyer à un parent."""

    type: TypeNotification
    membre: Membre
    titre: str
    message: str
    ticket_id: str

    @property
    def lien(self) -> str:
        """Chemin qui ouvre le panneau sur le ticket (3.12)."""
        return lien_ticket(self.ticket_id)

    @property
    def tag(self) -> str:
        """Remplace une notification précédente du même type sur ce ticket."""
        return f"{GROUPE_NOTIFICATIONS}_{self.type.value}_{self.ticket_id}"


@dataclass(frozen=True, slots=True, kw_only=True)
class Cible:
    """Un téléphone d'un parent.

    ``service`` : ``notify.mobile_app_<appareil>`` (service hérité, qui
    accepte le lien), quand il ne peut viser que cette app ; ou, en repli,
    ``entity_id`` de l'entité ``notify`` de l'app, appelée par
    ``notify.send_message``, sans lien.
    """

    service: str | None = None
    entity_id: str | None = None

    @property
    def lien(self) -> bool:
        """La cible accepte le lien vers le ticket."""
        return self.service is not None

    @property
    def nom(self) -> str:
        """Nom affiché (Paramètres, journal)."""
        return self.service or self.entity_id or ""

    def as_dict(self) -> dict[str, Any]:
        """Forme publiée par ``notifications/destinataires``."""
        return {"service": self.nom, "lien": self.lien}


def lien_ticket(ticket_id: str) -> str:
    """``/kanban-familial/ticket/<id>``, relatif à l'instance."""
    return f"/{URL_PANNEAU}/ticket/{ticket_id}"


def couper(titre: str, maximum: int = TITRE_NOTIFICATION_MAX) -> str:
    """Titre d'un ticket coupé à ``maximum`` caractères (« … » compris)."""
    return titre if len(titre) <= maximum else titre[: maximum - 1] + "…"


def enumerer(noms: list[str]) -> str:
    """« A », « A et B », « A, B et C »."""
    if len(noms) <= 1:
        return "".join(noms)
    return f"{', '.join(noms[:-1])} et {noms[-1]}"


# ---------------------------------------------------------------------------
# Quoi envoyer, et à qui (pur)
# ---------------------------------------------------------------------------


def _parents_actifs(manager: KanbanManager) -> list[Membre]:
    return [m for m in manager.membres_actifs() if m.role == Role.PARENT]


def _membre(manager: KanbanManager, membre_id: str | None) -> Membre | None:
    if membre_id is None:
        return None
    return next((m for m in manager.membres() if m.id == membre_id), None)


def est_auteur(membre: Membre, origine: Origine | None) -> bool:
    """Le membre est l'auteur de l'action (par son membre ou par son compte)."""
    if origine is None:
        return False
    if origine.membre_id is not None and origine.membre_id == membre.id:
        return True
    return (
        origine.utilisateur_id is not None
        and membre.utilisateur_id == origine.utilisateur_id
    )


def _nom_projet(manager: KanbanManager, ticket: Ticket) -> str:
    projet = next((p for p in manager.projets() if p.id == ticket.projet), None)
    return projet.nom if projet is not None else ticket.projet


def _message_assignation(
    manager: KanbanManager, ticket: Ticket, origine: Origine | None
) -> str:
    sujet = f"« {couper(ticket.titre)} » ({_nom_projet(manager, ticket)})"
    if origine is not None and origine.systeme:
        return f"Une automatisation vous confie {sujet}."
    auteur = _membre(manager, origine.membre_id if origine else None)
    if auteur is not None:
        return f"{auteur.prenom} vous confie {sujet}."
    return f"Nouvelle tâche pour vous : {sujet}."


_JOURS_ABREGES = ("lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim.")
_MOIS_ABREGES = (
    "janv.",
    "févr.",
    "mars",
    "avr.",
    "mai",
    "juin",
    "juil.",
    "août",
    "sept.",
    "oct.",
    "nov.",
    "déc.",
)


def date_courte(jour: date) -> str:
    """« jeu. 3 déc. » (français, comme le panneau)."""
    return (
        f"{_JOURS_ABREGES[jour.weekday()]} {jour.day} {_MOIS_ABREGES[jour.month - 1]}"
    )


def est_carte_generee(ticket: Ticket) -> bool:
    """Carte créée par une tâche récurrente, et non par un membre (lot P3-a)."""
    return ticket.recurrence_id is not None and ticket.cree_par_systeme


def _message_tour(manager: KanbanManager, ticket: Ticket) -> str:
    """« « Sortir les poubelles » (Quotidien), pour le jeu. 3 déc. »

    Personne ne « confie » une carte générée : le membre qui a fini la carte
    précédente n'a fait que la déclencher.
    """
    sujet = f"« {couper(ticket.titre)} » ({_nom_projet(manager, ticket)})"
    if ticket.echeance is None:
        return f"{sujet}."
    return f"{sujet}, pour le {date_courte(ticket.echeance.date)}"


def _message_groupe(manager: KanbanManager, ticket: Ticket) -> str:
    groupe = next((g for g in manager.groupes() if g.id == ticket.groupe), None)
    nom = groupe.nom if groupe is not None else str(ticket.groupe)
    return (
        f"« {couper(ticket.titre)} » ({_nom_projet(manager, ticket)}) attend "
        f"quelqu'un du groupe {nom}."
    )


def _enfants_assignes(manager: KanbanManager, ticket: Ticket) -> list[Membre]:
    membres = {m.id: m for m in manager.membres()}
    return [
        membres[i]
        for i in ticket.assignes
        if i in membres and membres[i].role == Role.ENFANT
    ]


def _message_fait(
    enfants: list[Membre], ticket: Ticket, gagnants: frozenset[str] = frozenset()
) -> str:
    """« Enfant 1 a fini « … » », avec l'étoile gagnée dans cette publication.

    « (+1 étoile) » pour un enfant, « (+1 étoile chacun) » quand tous les
    enfants nommés en gagnent une ; sinon les gagnants sont nommés.
    """
    noms = [e.prenom for e in enfants]
    verbe = "a fini" if len(noms) == 1 else "ont fini"
    recompenses = [e.prenom for e in enfants if e.id in gagnants]
    if not recompenses:
        etoile = ""
    elif len(recompenses) == len(noms):
        etoile = " (+1 étoile)" if len(noms) == 1 else " (+1 étoile chacun)"
    else:
        etoile = f" (+1 étoile pour {enumerer(recompenses)})"
    return f"{enumerer(noms)} {verbe} « {couper(ticket.titre)} »{etoile}."


def _message_idee(
    manager: KanbanManager, ticket: Ticket, origine: Origine | None
) -> str:
    auteur = _membre(manager, origine.membre_id if origine else None)
    if auteur is not None:
        return f"{auteur.prenom} propose « {couper(ticket.titre)} »."
    return f"Nouvelle idée à valider : « {couper(ticket.titre)} »."


def _message_envie(manager: KanbanManager, ticket: Ticket) -> str:
    """« Enfant 1 a envie de « … » (5 étoiles mises de côté). » (lot P3-b)."""
    assert ticket.envie is not None
    prix = ticket.envie.prix
    reserve = (
        f"{prix} étoile mise de côté" if prix == 1 else f"{prix} étoiles mises de côté"
    )
    enfant = _membre(manager, ticket.envie.membre)
    if enfant is not None:
        return f"{enfant.prenom} a envie de « {couper(ticket.titre)} » ({reserve})."
    return f"Nouvelle envie à valider : « {couper(ticket.titre)} » ({reserve})."


def _message_relance(ticket: Ticket) -> str:
    motif = f" ({ticket.attente.motif})" if ticket.attente is not None else ""
    return f"« {couper(ticket.titre)} » est à relancer{motif}."


def _annonce(
    manager: KanbanManager, ticket: Ticket, parents: list[Membre]
) -> list[tuple[TypeNotification, list[Membre], str, str]]:
    """Annonce différée d'une carte née la nuit (lot P3-d, 3.5).

    Carte encore ouverte : « À votre tour » aux parents assignés, sauf celui
    qui l'a prise lui-même ; carte de groupe sans assigné : « Tâche à
    prendre » aux parents du groupe. Faite entre-temps : rien.
    """
    if ticket.statut not in STATUTS_OUVERTS:
        return []
    assignes = [
        p for p in parents if p.id in ticket.assignes and p.id != ticket.pris_par
    ]
    if assignes:
        return [
            (
                TypeNotification.ASSIGNATION,
                assignes,
                _TITRES["tour"],
                _message_tour(manager, ticket),
            )
        ]
    if ticket.groupe is not None and not ticket.assignes:
        membres_groupe = {m.id for m in manager.membres_du_groupe(ticket.groupe)}
        du_groupe = [p for p in parents if p.id in membres_groupe]
        if du_groupe:
            return [
                (
                    TypeNotification.ASSIGNATION,
                    du_groupe,
                    _TITRES["groupe"],
                    _message_groupe(manager, ticket),
                )
            ]
    return []


def _candidats(
    manager: KanbanManager,
    ticket: Ticket,
    avant: Ticket | None,
    action: Action,
    origine: Origine | None,
    gagnants: frozenset[str] = frozenset(),
) -> list[tuple[TypeNotification, list[Membre], str, str]]:
    """Déclencheurs de 3.10 : (type, destinataires bruts, titre, message).

    ``gagnants`` (P3-b) : enfants qui gagnent une étoile sur ce ticket dans
    cette publication.
    """
    parents = _parents_actifs(manager)
    resultat: list[tuple[TypeNotification, list[Membre], str, str]] = []

    if action is Action.CREE and ticket.statut == Statut.IDEE:
        # Une idée proposée par un non-parent : enfant, écran, Assist. Une
        # envie (P3-b) passe par le même type et le même réglage.
        if origine is not None and origine.profil not in (None, Role.PARENT.value):
            if ticket.envie is not None:
                titre, message = _TITRES["envie"], _message_envie(manager, ticket)
            else:
                titre = _TITRES[TypeNotification.IDEE]
                message = _message_idee(manager, ticket, origine)
            resultat.append((TypeNotification.IDEE, parents, titre, message))
        return resultat

    # Lot P3-d (repli Q1) : une carte née la nuit n'est pas annoncée à sa
    # création ; elle l'est au passage de 8 h, quand son drapeau s'efface.
    if action is Action.CREE and ticket.annonce_differee:
        return resultat
    if (
        action is Action.MODIFIE
        and avant is not None
        and avant.annonce_differee
        and not ticket.annonce_differee
    ):
        return _annonce(manager, ticket, parents)

    if action is Action.MODIFIE and avant is not None:
        if ticket.statut == Statut.FAIT and avant.statut != Statut.FAIT:
            enfants = _enfants_assignes(manager, ticket)
            if enfants:
                resultat.append(
                    (
                        TypeNotification.FAIT_ENFANT,
                        parents,
                        _TITRES[TypeNotification.FAIT_ENFANT],
                        _message_fait(enfants, ticket, gagnants),
                    )
                )
            return resultat
        if relance_vient_d_etre_faite(avant, ticket):
            assignes = [p for p in parents if p.id in ticket.assignes]
            resultat.append(
                (
                    TypeNotification.RELANCE,
                    assignes or parents,
                    _TITRES[TypeNotification.RELANCE],
                    _message_relance(ticket),
                )
            )
            return resultat

    if action not in (Action.CREE, Action.MODIFIE):
        return resultat
    if ticket.statut not in STATUTS_OUVERTS:
        return resultat
    anciens = set(avant.assignes) if avant is not None else set()
    ajoutes = [p for p in parents if p.id in ticket.assignes and p.id not in anciens]
    if ajoutes and action is Action.CREE and est_carte_generee(ticket):
        resultat.append(
            (
                TypeNotification.ASSIGNATION,
                ajoutes,
                _TITRES["tour"],
                _message_tour(manager, ticket),
            )
        )
    elif ajoutes:
        resultat.append(
            (
                TypeNotification.ASSIGNATION,
                ajoutes,
                _TITRES["assignation"],
                _message_assignation(manager, ticket, origine),
            )
        )
    elif (
        ticket.groupe is not None
        and not ticket.assignes
        and (avant is None or avant.groupe != ticket.groupe)
    ):
        membres_groupe = {m.id for m in manager.membres_du_groupe(ticket.groupe)}
        du_groupe = [p for p in parents if p.id in membres_groupe]
        if du_groupe:
            resultat.append(
                (
                    TypeNotification.ASSIGNATION,
                    du_groupe,
                    _TITRES["groupe"],
                    _message_groupe(manager, ticket),
                )
            )
    return resultat


def envois_de(manager: KanbanManager, publication: Publication) -> list[Envoi]:
    """Notifications d'une publication, filtrées (3.10), sans doublon.

    Filtres, dans l'ordre : parent actif, pas l'auteur, type activé pour la
    famille, type non coupé par le parent. Un parent reçoit au plus une
    notification par ticket et par publication.
    """
    origine = publication.origine
    reglages = manager.reglages()
    envois: list[Envoi] = []
    vus: set[tuple[str, str]] = set()
    # P3-b : gains de cette publication, par ticket (changements etoiles).
    gains: dict[str, set[str]] = {}
    for changement in publication.changements:
        if changement.collection is Collection.ETOILES and changement.objet:
            for mouvement in changement.objet.mouvements:
                if mouvement.type is TypeMouvement.GAIN and mouvement.ticket_id:
                    gains.setdefault(mouvement.ticket_id, set()).add(mouvement.membre)
    for changement in publication.changements:
        if changement.collection is not Collection.TICKET:
            continue
        ticket = changement.objet
        if not isinstance(ticket, Ticket) or ticket.archive_le is not None:
            continue
        avant = changement.avant if isinstance(changement.avant, Ticket) else None
        for type_, destinataires, titre, message in _candidats(
            manager,
            ticket,
            avant,
            changement.action,
            origine,
            frozenset(gains.get(ticket.id, ())),
        ):
            if not reglages.notifier(type_):
                continue
            for membre in destinataires:
                if (
                    membre.archive
                    or membre.role != Role.PARENT
                    or est_auteur(membre, origine)
                    or type_.value in membre.notifications_coupees
                    or (membre.id, ticket.id) in vus
                ):
                    continue
                vus.add((membre.id, ticket.id))
                envois.append(
                    Envoi(
                        type=type_,
                        membre=membre,
                        titre=titre,
                        message=message,
                        ticket_id=ticket.id,
                    )
                )
    return envois


# ---------------------------------------------------------------------------
# Les téléphones d'un parent (3.9)
# ---------------------------------------------------------------------------


def _entrees_mobile_app(hass: HomeAssistant, membre: Membre) -> list[Any]:
    """Entrées ``mobile_app`` de la personne du membre, puis de son compte."""
    entrees = hass.config_entries.async_entries(DOMAINE_MOBILE_APP)
    par_id = {e.entry_id: e for e in entrees}
    trouvees: dict[str, Any] = {}
    registre = er.async_get(hass)
    if membre.person and (etat := hass.states.get(membre.person)) is not None:
        trackers = etat.attributes.get("device_trackers") or []
        for tracker in trackers if isinstance(trackers, list | tuple) else []:
            inscrit = registre.async_get(tracker) if isinstance(tracker, str) else None
            if inscrit is None or inscrit.platform != DOMAINE_MOBILE_APP:
                continue
            entree = par_id.get(inscrit.config_entry_id or "") or next(
                (e for e in entrees if e.data.get("device_id") == inscrit.unique_id),
                None,
            )
            if entree is not None:
                trouvees.setdefault(entree.entry_id, entree)
    if membre.utilisateur_id:
        for entree in entrees:
            if entree.data.get("user_id") == membre.utilisateur_id:
                trouvees.setdefault(entree.entry_id, entree)
    return list(trouvees.values())


def _service_herite(entree: Any) -> str | None:
    """Nom du service hérité d'une app : ``mobile_app_<slug de l'appareil>``."""
    nom = entree.data.get("device_name")
    if not isinstance(nom, str) or not nom:
        return None
    return slugify(f"{DOMAINE_MOBILE_APP}_{nom}")


def _cible(hass: HomeAssistant, entree: Any) -> Cible | None:
    """Cible d'une app, lue dans l'état présent de HA (voir ``cibles``)."""
    service = _service_herite(entree)
    if (
        service is not None
        and hass.services.has_service(DOMAINE_NOTIFY, service)
        and sum(
            1
            for e in hass.config_entries.async_entries(DOMAINE_MOBILE_APP)
            if _service_herite(e) == service
        )
        == 1
    ):
        return Cible(service=f"{DOMAINE_NOTIFY}.{service}")
    entite = next(
        (
            r
            for r in er.async_entries_for_config_entry(
                er.async_get(hass), entree.entry_id
            )
            if r.domain == DOMAINE_NOTIFY
            and r.platform == DOMAINE_MOBILE_APP
            and r.disabled_by is None
        ),
        None,
    )
    return Cible(entity_id=entite.entity_id) if entite is not None else None


def _iter_cibles(hass: HomeAssistant, membre: Membre) -> Iterator[Cible]:
    """Téléphones d'un parent, chacun résolu au moment où on le demande.

    Les envois s'enchaînent avec des ``await`` : pendant l'un, une app peut
    s'enregistrer ou être renommée. Chaque cible est donc calculée juste
    avant son appel, et l'appelant n'attend rien entre le ``next`` et
    ``hass.services.async_call`` : la vérification du slug et l'appel se
    font dans le même pas de la boucle d'événements.
    """
    if membre.archive or membre.role != Role.PARENT:
        return
    vues: set[Cible] = set()
    for entree in _entrees_mobile_app(hass, membre):
        cible = _cible(hass, entree)
        if cible is not None and cible not in vues:
            vues.add(cible)
            yield cible


def cibles(hass: HomeAssistant, membre: Membre) -> list[Cible]:
    """Téléphones d'un parent actif ; rien pour un enfant ou un archivé.

    Pour chaque app : le service ``notify.mobile_app_<appareil>`` s'il
    existe et si aucune autre app ``mobile_app`` n'a le même slug ; sinon
    l'entité ``notify`` de l'app (sans lien) ; sinon rien (CL11).

    Le service hérité est indexé par le nom de l'appareil : deux apps au
    même nom ou au même slug (deux parents qui ont le même modèle, ou une
    app réinstallée) le partagent, et il n'en vise qu'une. L'entité
    ``notify`` est liée à son entrée. Le service de base de ``mobile_app``,
    qui accepterait le ``webhook_id`` en ``target``, ne convient pas : HA
    l'enregistre sous le nom générique ``notify.notify``, pris par la
    première plateforme héritée chargée.

    Pour envoyer, passer par ``_iter_cibles``, qui résout chaque cible
    juste avant son appel.
    """
    return list(_iter_cibles(hass, membre))


# ---------------------------------------------------------------------------
# Envoi
# ---------------------------------------------------------------------------


async def _async_appeler(
    hass: HomeAssistant,
    cible: Cible,
    titre: str,
    message: str,
    data: dict[str, Any] | None,
    contexte: Context | None,
) -> None:
    """Appelle une cible ; lève l'erreur du service.

    Aucun ``await`` avant ``hass.services.async_call`` : la cible, résolue
    par ``_iter_cibles``, doit l'être dans le même pas (voir ce dernier).
    """
    if cible.service is not None:
        domaine, service = cible.service.split(".", 1)
        donnees: dict[str, Any] = {"title": titre, "message": message}
        if data:
            donnees["data"] = data
        await hass.services.async_call(
            domaine, service, donnees, blocking=True, context=contexte
        )
        return
    await hass.services.async_call(
        DOMAINE_NOTIFY,
        SERVICE_ENTITE,
        {"entity_id": cible.entity_id, "title": titre, "message": message},
        blocking=True,
        context=contexte,
    )


async def async_envoyer(
    hass: HomeAssistant, envois: Iterable[Envoi], contexte: Context | None
) -> list[tuple[Cible, Exception]]:
    """Envoie chaque notification à chaque téléphone de son destinataire.

    Chaque cible est appelée à part. Une erreur est journalisée en
    avertissement et n'empêche ni les autres cibles ni les autres envois.
    Renvoie les erreurs (tests).
    """
    erreurs: list[tuple[Cible, Exception]] = []
    for envoi in envois:
        data = {
            "url": envoi.lien,
            "clickAction": envoi.lien,
            "tag": envoi.tag,
            "group": GROUPE_NOTIFICATIONS,
        }
        for cible in _iter_cibles(hass, envoi.membre):
            try:
                await _async_appeler(
                    hass, cible, envoi.titre, envoi.message, data, contexte
                )
            except Exception as err:  # un service tiers peut lever n'importe quoi
                _LOGGER.warning(
                    "Kanban familial : notification à %s impossible : %s",
                    cible.nom,
                    err,
                )
                erreurs.append((cible, err))
    return erreurs


async def async_tester(
    hass: HomeAssistant, membre: Membre, contexte: Context | None
) -> dict[str, Any]:
    """Message de test à tous les téléphones d'un parent, sans lien.

    Réponse de ``notifications/tester`` : ``envoyees`` (cibles atteintes) et
    ``erreurs`` (``service``, ``message``).
    """
    envoyees: list[str] = []
    erreurs: list[dict[str, str]] = []
    for cible in _iter_cibles(hass, membre):
        try:
            await _async_appeler(
                hass,
                cible,
                TITRE_TEST,
                MESSAGE_TEST,
                {"tag": TAG_TEST, "group": GROUPE_NOTIFICATIONS},
                contexte,
            )
        except Exception as err:  # un service tiers peut lever n'importe quoi
            erreurs.append({"service": cible.nom, "message": str(err) or repr(err)})
        else:
            envoyees.append(cible.nom)
    return {"envoyees": envoyees, "erreurs": erreurs}
