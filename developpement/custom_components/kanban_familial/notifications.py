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
le parent.

Lot P3-f : les phrases viennent de ``langues/`` (``TextesServeur``). Leur
langue est celle du réglage ``langue`` de la famille ; en ``auto``, celle du
système HA (``hass.config.language``) : le français si elle commence par
``fr``, l'anglais sinon. Le serveur ne connaît pas la langue du profil de
chaque parent.

Lot P3-b : une envie est une idée (type ``idee``, même réglage), avec son
titre et son message ; « Tâche finie » annonce « +1 étoile » quand un gain
sur ce ticket figure dans la même publication.
"""

from __future__ import annotations

from collections.abc import Callable, Iterable, Iterator
from dataclasses import dataclass
import logging
from typing import TYPE_CHECKING, Any

from homeassistant.core import Context, HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.util import slugify

from .changements import Action, Collection, Origine, Publication
from .const import (
    CHEMIN_A_VERIFIER,
    GROUPE_NOTIFICATIONS,
    PREFIXE_ACTION_NOTIF,
    STATUTS_OUVERTS,
    TAG_TEST,
    TITRE_NOTIFICATION_MAX,
    URL_PANNEAU,
    EtapeVerification,
    Role,
    Statut,
    TypeMouvement,
    TypeNotification,
)
from .evenements import relance_vient_d_etre_faite
from .langues import Gain, TextesServeur
from .models import Membre, Ticket

if TYPE_CHECKING:
    from .manager import KanbanManager

_LOGGER = logging.getLogger(__name__)

DOMAINE_NOTIFY = "notify"
DOMAINE_MOBILE_APP = "mobile_app"
# Repli sans lien : l'entité notify de l'app (titre et message seulement).
SERVICE_ENTITE = "send_message"


@dataclass(frozen=True, slots=True, kw_only=True)
class Envoi:
    """Une notification à envoyer à un parent.

    Lot P3-g : ``boutons`` (libellés Valider et Pas encore) et ``jeton``
    (celui de l'attente) pour la notification « à vérifier ».
    """

    type: TypeNotification
    membre: Membre
    titre: str
    message: str
    ticket_id: str
    jeton: str | None = None
    boutons: tuple[str, str] | None = None

    @property
    def lien(self) -> str:
        """Chemin qui ouvre le panneau sur le ticket (3.12), ou la liste « À
        vérifier » pour une notification de vérification (P3-g)."""
        if self.type is TypeNotification.VERIFICATION:
            return CHEMIN_A_VERIFIER
        return lien_ticket(self.ticket_id)

    @property
    def tag(self) -> str:
        """Remplace une notification précédente du même type sur ce ticket."""
        return tag_notification(self.type, self.ticket_id)

    def data(self) -> dict[str, Any]:
        """``data`` d'un service hérité ``notify.mobile_app_*`` (lien, tag).

        Lot P3-g : la notification « à vérifier » porte deux boutons. Valider
        renvoie ``mobile_app_notification_action`` avec le ticket et le jeton
        de l'attente (déverrouillage demandé) ; Pas encore ouvre le panneau
        sur le formulaire du refus de ce ticket.
        """
        data: dict[str, Any] = {
            "url": self.lien,
            "clickAction": self.lien,
            "tag": self.tag,
            "group": GROUPE_NOTIFICATIONS,
        }
        if self.boutons is not None and self.jeton is not None:
            valider, pas_encore = self.boutons
            data["actions"] = [
                {
                    "action": action_valider(self.ticket_id, self.jeton),
                    "title": valider,
                    "authenticationRequired": True,
                },
                {
                    "action": "URI",
                    "title": pas_encore,
                    "uri": f"{CHEMIN_A_VERIFIER}/{self.ticket_id}",
                },
            ]
        return data


def tag_notification(type_: TypeNotification, ticket_id: str) -> str:
    """``kanban_familial_<type>_<ticket>`` : une notification par type et ticket."""
    return f"{GROUPE_NOTIFICATIONS}_{type_.value}_{ticket_id}"


def action_valider(ticket_id: str, jeton: str) -> str:
    """Identifiant du bouton Valider : ``KANBAN_FAMILIAL_VALIDER_<ticket>_<jeton>``."""
    return f"{PREFIXE_ACTION_NOTIF}{ticket_id}_{jeton}"


def lire_action_valider(action: Any) -> tuple[str, str] | None:
    """(ticket, jeton) d'un identifiant de bouton Valider, sinon None.

    Le jeton est la dernière partie (sans ``_``) : l'identifiant d'un ticket
    peut en contenir.
    """
    if not isinstance(action, str) or not action.startswith(PREFIXE_ACTION_NOTIF):
        return None
    ticket_id, _, jeton = action.removeprefix(PREFIXE_ACTION_NOTIF).rpartition("_")
    if not ticket_id or not jeton:
        return None
    return ticket_id, jeton


@dataclass(frozen=True, slots=True, kw_only=True)
class Effacement:
    """Lot P3-g : effacer la notification « à vérifier » d'un ticket chez un
    parent, une fois l'attente tranchée ou abandonnée."""

    membre: Membre
    tag: str
    # Relecture P3-g (M3) : le ticket dont l'attente est tranchée, pour
    # sauter l'effacement s'il attend de nouveau quand la tâche de fond passe.
    ticket_id: str | None = None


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
    manager: KanbanManager,
    ticket: Ticket,
    origine: Origine | None,
    textes: TextesServeur,
) -> str:
    auteur = _membre(manager, origine.membre_id if origine else None)
    return textes.assignation(
        couper(ticket.titre),
        _nom_projet(manager, ticket),
        auteur.prenom if auteur is not None else None,
        origine is not None and origine.systeme,
    )


def est_carte_generee(ticket: Ticket) -> bool:
    """Carte créée par une tâche récurrente, et non par un membre (lot P3-a)."""
    return ticket.recurrence_id is not None and ticket.cree_par_systeme


def _message_tour(manager: KanbanManager, ticket: Ticket, textes: TextesServeur) -> str:
    """« « Sortir les poubelles » (Quotidien), pour le jeu. 3 déc. »"""
    return textes.tour(
        couper(ticket.titre),
        _nom_projet(manager, ticket),
        ticket.echeance.date if ticket.echeance is not None else None,
    )


def _message_groupe(
    manager: KanbanManager, ticket: Ticket, textes: TextesServeur
) -> str:
    groupe = next((g for g in manager.groupes() if g.id == ticket.groupe), None)
    nom = groupe.nom if groupe is not None else str(ticket.groupe)
    return textes.groupe(couper(ticket.titre), _nom_projet(manager, ticket), nom)


def _enfants_assignes(manager: KanbanManager, ticket: Ticket) -> list[Membre]:
    membres = {m.id: m for m in manager.membres()}
    return [
        membres[i]
        for i in ticket.assignes
        if i in membres and membres[i].role == Role.ENFANT
    ]


def _message_fait(
    enfants: list[Membre],
    ticket: Ticket,
    textes: TextesServeur,
    gagnants: frozenset[str] = frozenset(),
) -> str:
    """« Enfant 1 a fini « … » », avec l'étoile gagnée dans cette publication.

    « (+1 étoile) » pour un enfant, « (+1 étoile chacun) » quand tous les
    enfants nommés en gagnent une ; sinon les gagnants sont nommés.
    """
    noms = [e.prenom for e in enfants]
    recompenses = [e.prenom for e in enfants if e.id in gagnants]
    if not recompenses:
        gain = Gain.AUCUN
    elif len(recompenses) == len(noms):
        gain = Gain.UN if len(noms) == 1 else Gain.CHACUN
    else:
        gain = Gain.CERTAINS
    return textes.fait(noms, couper(ticket.titre), gain, recompenses)


def _message_verification(
    manager: KanbanManager,
    enfants: list[Membre],
    ticket: Ticket,
    textes: TextesServeur,
    gagnants: frozenset[str],
) -> str:
    """« Enfant 1 a fini « … » : à vérifier. » (lot P3-g, 4.8)."""
    assert ticket.verification is not None
    retenus = [_membre(manager, i) for i in ticket.verification.enfants]
    return textes.verification(
        [e.prenom for e in enfants],
        couper(ticket.titre),
        [m.prenom for m in retenus if m is not None],
        [e.prenom for e in enfants if e.id in gagnants],
    )


def _message_idee(
    manager: KanbanManager,
    ticket: Ticket,
    origine: Origine | None,
    textes: TextesServeur,
) -> str:
    auteur = _membre(manager, origine.membre_id if origine else None)
    return textes.idee(
        couper(ticket.titre), auteur.prenom if auteur is not None else None
    )


def _message_envie(
    manager: KanbanManager, ticket: Ticket, textes: TextesServeur
) -> str:
    """« Enfant 1 a envie de « … » (5 étoiles mises de côté). » (lot P3-b)."""
    assert ticket.envie is not None
    enfant = _membre(manager, ticket.envie.membre)
    return textes.envie(
        couper(ticket.titre),
        ticket.envie.prix,
        enfant.prenom if enfant is not None else None,
    )


def _message_relance(ticket: Ticket, textes: TextesServeur) -> str:
    motif = ticket.attente.motif if ticket.attente is not None else None
    return textes.relance(couper(ticket.titre), motif)


def _annonce(
    manager: KanbanManager,
    ticket: Ticket,
    parents: list[Membre],
    textes: TextesServeur,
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
                textes.titre("tour"),
                _message_tour(manager, ticket, textes),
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
                    textes.titre("groupe"),
                    _message_groupe(manager, ticket, textes),
                )
            ]
    return []


def _candidats(
    manager: KanbanManager,
    ticket: Ticket,
    avant: Ticket | None,
    action: Action,
    origine: Origine | None,
    textes: TextesServeur,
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
                titre = textes.titre("envie")
                message = _message_envie(manager, ticket, textes)
            else:
                titre = textes.titre(TypeNotification.IDEE)
                message = _message_idee(manager, ticket, origine, textes)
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
        return _annonce(manager, ticket, parents, textes)

    if action is Action.MODIFIE and avant is not None:
        if ticket.statut == Statut.FAIT and avant.statut != Statut.FAIT:
            enfants = _enfants_assignes(manager, ticket)
            attente = ticket.verification
            if enfants and attente is not None and attente.a_verifier:
                # Lot P3-g : « à vérifier » remplace « Tâche finie » ; un parent
                # qui l'a coupé reçoit « Tâche finie », sans bouton (filtre
                # par parent et par ticket de ``envois_de``).
                resultat.append(
                    (
                        TypeNotification.VERIFICATION,
                        parents,
                        textes.titre(TypeNotification.VERIFICATION),
                        _message_verification(
                            manager, enfants, ticket, textes, gagnants
                        ),
                    )
                )
            if enfants:
                resultat.append(
                    (
                        TypeNotification.FAIT_ENFANT,
                        parents,
                        textes.titre(TypeNotification.FAIT_ENFANT),
                        _message_fait(enfants, ticket, textes, gagnants),
                    )
                )
            return resultat
        if relance_vient_d_etre_faite(avant, ticket):
            assignes = [p for p in parents if p.id in ticket.assignes]
            resultat.append(
                (
                    TypeNotification.RELANCE,
                    assignes or parents,
                    textes.titre(TypeNotification.RELANCE),
                    _message_relance(ticket, textes),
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
                textes.titre("tour"),
                _message_tour(manager, ticket, textes),
            )
        )
    elif ajoutes:
        resultat.append(
            (
                TypeNotification.ASSIGNATION,
                ajoutes,
                textes.titre("assignation"),
                _message_assignation(manager, ticket, origine, textes),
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
                    textes.titre("groupe"),
                    _message_groupe(manager, ticket, textes),
                )
            )
    return resultat


def envois_de(
    manager: KanbanManager,
    publication: Publication,
    textes: TextesServeur | None = None,
) -> list[Envoi]:
    """Notifications d'une publication, filtrées (3.10), sans doublon.

    Filtres, dans l'ordre : parent actif, pas l'auteur, type activé pour la
    famille, type non coupé par le parent. Un parent reçoit au plus une
    notification par ticket et par publication.

    ``textes`` (P3-f) : la langue des phrases ; par défaut, celle du réglage
    ``langue`` de la famille, ou du système HA en ``auto``.
    """
    origine = publication.origine
    reglages = manager.reglages()
    if textes is None:
        textes = manager.textes_serveur()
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
            textes,
            frozenset(gains.get(ticket.id, ())),
        ):
            if not reglages.notifier(type_):
                continue
            verification = type_ is TypeNotification.VERIFICATION
            for membre in destinataires:
                if (
                    membre.archive
                    or membre.role != Role.PARENT
                    or (est_auteur(membre, origine) and not _mode_enfants(origine))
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
                        jeton=ticket.verification.id
                        if verification and ticket.verification is not None
                        else None,
                        boutons=(textes.bouton_valider, textes.bouton_pas_encore)
                        if verification
                        else None,
                    )
                )
    return envois


def _mode_enfants(origine: Origine | None) -> bool:
    """Lot P3-g : geste fait en mode enfants. Le parent connecté a prêté son
    écran à un enfant : il n'est pas l'auteur, il est prévenu."""
    return origine is not None and origine.mode_enfants


def effacements_de(
    manager: KanbanManager, publication: Publication
) -> list[Effacement]:
    """Lot P3-g : notifications « à vérifier » à effacer (4.8, CA21).

    Une attente tranchée (validée, refusée) ou abandonnée efface sa
    notification chez chaque parent actif, auteur compris : il l'a peut-être
    encore sur un autre téléphone.
    """
    tickets = [
        etape.ticket_id
        for etape in publication.etapes
        if etape.etape != EtapeVerification.A_VERIFIER
    ]
    if not tickets:
        return []
    parents = _parents_actifs(manager)
    return [
        Effacement(
            membre=p,
            tag=tag_notification(TypeNotification.VERIFICATION, ticket_id),
            ticket_id=ticket_id,
        )
        for ticket_id in tickets
        for p in parents
    ]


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
        data = envoi.data()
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


async def async_effacer(
    hass: HomeAssistant,
    effacements: Iterable[Effacement],
    contexte: Context | None,
    *,
    attend_de_nouveau: Callable[[str], bool] | None = None,
) -> list[tuple[Cible, Exception]]:
    """Lot P3-g : ``clear_notification`` (même ``tag``) à chaque téléphone.

    Seul un service hérité ``notify.mobile_app_*`` accepte ``data`` : une
    cible entité ne peut pas être effacée (risque R5), elle est sautée. Une
    erreur est journalisée en avertissement, comme pour un envoi.

    ``attend_de_nouveau`` (relecture P3-g, M3) : relu avant chaque appel.
    Un ticket qui attend de nouveau a reçu (ou va recevoir) une notification
    neuve du même ``tag`` : l'effacer la ferait disparaître.
    """
    erreurs: list[tuple[Cible, Exception]] = []
    for effacement in effacements:
        for cible in _iter_cibles(hass, effacement.membre):
            if cible.service is None:
                continue
            if (
                attend_de_nouveau is not None
                and effacement.ticket_id is not None
                and attend_de_nouveau(effacement.ticket_id)
            ):
                break
            domaine, service = cible.service.split(".", 1)
            try:
                await hass.services.async_call(
                    domaine,
                    service,
                    {"message": "clear_notification", "data": {"tag": effacement.tag}},
                    blocking=True,
                    context=contexte,
                )
            except Exception as err:  # un service tiers peut lever n'importe quoi
                _LOGGER.warning(
                    "Kanban familial : effacement de notification sur %s "
                    "impossible : %s",
                    cible.nom,
                    err,
                )
                erreurs.append((cible, err))
    return erreurs


async def async_tester(
    hass: HomeAssistant,
    membre: Membre,
    contexte: Context | None,
    textes: TextesServeur,
) -> dict[str, Any]:
    """Message de test à tous les téléphones d'un parent, sans lien.

    ``textes`` (P3-f) : la langue des notifications
    (``KanbanManager.textes_serveur``).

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
                textes.titre_test,
                textes.message_test,
                {"tag": TAG_TEST, "group": GROUPE_NOTIFICATIONS},
                contexte,
            )
        except Exception as err:  # un service tiers peut lever n'importe quoi
            erreurs.append({"service": cible.nom, "message": str(err) or repr(err)})
        else:
            envoyees.append(cible.nom)
    return {"envoyees": envoyees, "erreurs": erreurs}
