"""Actions ``kanban_familial.*`` pour les automatisations (lot P2-b, carte d09).

Sept actions, enregistrées une fois dans ``async_setup`` (règle
« action-setup ») : elles existent même sans entrée chargée et lèvent alors
``ServiceValidationError`` (``non_charge``).

- ``create_ticket`` : crée un ticket, en ``a_faire`` par défaut ; réponse
  facultative ``{ticket_id, statut, deja_cree}``. Avec une ``reference`` (lot
  P3-p), un appel rejoué par le même compte rend le ticket déjà créé ;
- ``move_ticket`` : change le statut (motif obligatoire pour ``en_attente``) ;
- ``assign_ticket`` : remplace les assignés et/ou le groupe ;
- ``archive_done`` : archive les tickets faits depuis plus de N jours ;
  réponse facultative ``{nombre, ticket_ids}`` ;
- ``appliquer_modele`` (lot P3-e) : déclenche un modèle de tâche (parents
  seulement, ou une automatisation) ; réponse facultative ``{modele_id,
  ticket_ids, membres_sautes, tickets_existants, message}`` ;
- ``verifier_coup_de_main`` (lot P3-g) : valide ou refuse (« Pas encore »,
  avec un mot facultatif) un coup de main à vérifier ; parents seulement, ou
  une automatisation ; réponse facultative ``{ticket_id, statut,
  gagnants}`` ;
- ``mes_taches`` (lot P3-p) : lecture seule, réponse obligatoire ; les tâches
  ouvertes du membre lié au compte qui appelle.

Projets, membres et groupes se désignent par identifiant ou par nom
(``references.py``). Les schémas sont fermés et sans coercition surprenante.

**Qui appelle ?** ``ServiceRegistry.async_call`` appelle le gestionnaire
dans la même tâche, avec le contexte de l'appel (``call.context``). Sans
utilisateur (automatisation, script lancé par une automatisation), l'acteur
est le système, avec les droits d'un parent ; avec un utilisateur, la matrice
de P1-b s'applique (``droits.resoudre_acteur_action``). Le Supervisor ne fait
que lire.

**Invariant de concurrence** (P1-b) : ``hass.auth.async_get_user`` est la
seule attente ; ensuite, sans attente jusqu'au gestionnaire : entrée
toujours chargée, acteur, références, ticket visé, droits, écriture.
"""

from __future__ import annotations

from datetime import date, datetime, time
import re
from typing import TYPE_CHECKING, Any

from homeassistant.core import (
    HomeAssistant,
    ServiceCall,
    ServiceResponse,
    SupportsResponse,
    callback,
)
from homeassistant.helpers import config_validation as cv, entity_registry as er
from homeassistant.util import dt as dt_util
import voluptuous as vol

from .const import (
    DOMAIN,
    MODELE_JOURS_MAX,
    MODELE_MEMBRES_MAX,
    MOT_MAX,
    OPTION_ECRANS_PARTAGES,
    PREFIXE_BOUTON_MODELE,
    REFERENCE_MAX,
    SERVICE_APPLIQUER_MODELE,
    SERVICE_ARCHIVER_FAITS,
    SERVICE_ASSIGNER,
    SERVICE_CREER,
    SERVICE_DEPLACER,
    SERVICE_MES_TACHES,
    SERVICE_VERIFIER,
    DecisionVerification,
    Nature,
    Priorite,
    Statut,
    TypeEcheanceModele,
)
from .droits import (
    Acteur,
    refuser_ecran_hors_panneau,
    resoudre_acteur_action,
    verifier_creation,
    verifier_deplacement,
    verifier_limite_en_cours,
    verifier_mes_taches,
    verifier_modele,
    verifier_parent,
    verifier_reference,
    verifier_verification,
)
from .erreurs_actions import non_charge, vers_erreur_ha
from .exceptions import ConflitEtat, ErreurValidation, KanbanError
from .models import ReferenceAppel
from .projections import mes_taches, tickets_a_archiver
from .references import (
    resoudre_groupe,
    resoudre_membres,
    resoudre_modele,
    resoudre_projet,
)

if TYPE_CHECKING:
    from . import KanbanConfigEntry
    from .manager import KanbanManager
    from .models import Ticket

TITRE_MAX = 200
DESCRIPTION_MAX = 10_000
MOTIF_MAX = 200
JOURS_MAX = 365

_RE_DATE = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}")
_RE_HEURE = re.compile(r"([0-9]{2}):([0-9]{2})(?::([0-9]{2}))?")


# ---------------------------------------------------------------------------
# Validateurs (schémas fermés, aucune coercition surprenante)
# ---------------------------------------------------------------------------


def _texte(maximum: int, *, minimum: int = 0) -> vol.All:
    """Texte, espaces autour retirés, de ``minimum`` à ``maximum`` caractères."""
    return vol.All(str, str.strip, vol.Length(min=minimum, max=maximum))


def _jours(valeur: Any) -> int:
    """Entier de 0 à 365 ; un nombre à virgule entier (14.0) est accepté."""
    if isinstance(valeur, bool) or not isinstance(valeur, int | float):
        raise vol.Invalid("entier attendu")
    if isinstance(valeur, float):
        if not valeur.is_integer():
            raise vol.Invalid("entier attendu")
        valeur = int(valeur)
    if not 0 <= valeur <= JOURS_MAX:
        raise vol.Invalid(f"entier de 0 à {JOURS_MAX} attendu")
    return valeur


_REF = vol.All(str, str.strip, vol.Length(min=1, max=200))
_REFS = vol.All(cv.ensure_list, [_REF], vol.Length(max=50))
_ID = vol.All(str, vol.Length(min=1, max=64))
_GROUPE = vol.Any(None, vol.All(str, str.strip, vol.Length(max=200)))
_DATE_OU_TEXTE = vol.Any(None, str, date)

SCHEMA_CREER = vol.Schema(
    {
        vol.Required("titre"): _texte(TITRE_MAX, minimum=1),
        vol.Required("projet"): _REF,
        vol.Optional("description"): vol.All(str, vol.Length(max=DESCRIPTION_MAX)),
        vol.Optional("statut"): vol.In([Statut.A_FAIRE.value, Statut.IDEE.value]),
        vol.Optional("assignes"): _REFS,
        vol.Optional("groupe"): _GROUPE,
        vol.Optional("priorite"): vol.In([p.value for p in Priorite]),
        vol.Optional("echeance"): _DATE_OU_TEXTE,
        vol.Optional("heure_echeance"): vol.Any(None, str, time),
        vol.Optional("etiquettes"): vol.All(
            cv.ensure_list, [vol.All(str, vol.Length(max=50))], vol.Length(max=20)
        ),
        vol.Optional("picto"): vol.Any(None, vol.All(str, vol.Length(max=64))),
        vol.Optional("nature"): vol.In([n.value for n in Nature]),
        vol.Optional("reference"): _texte(REFERENCE_MAX, minimum=1),
    }
)

SCHEMA_DEPLACER = vol.Schema(
    {
        vol.Required("ticket_id"): _ID,
        vol.Required("statut"): vol.In([s.value for s in Statut]),
        vol.Optional("motif"): _texte(MOTIF_MAX, minimum=1),
        vol.Optional("relance_le"): _DATE_OU_TEXTE,
    }
)

SCHEMA_ASSIGNER = vol.All(
    vol.Schema(
        {
            vol.Required("ticket_id"): _ID,
            vol.Optional("assignes"): vol.Any(None, _REFS),
            vol.Optional("groupe"): _GROUPE,
        }
    ),
    cv.has_at_least_one_key("assignes", "groupe"),
)

SCHEMA_ARCHIVER_FAITS = vol.Schema(
    {
        vol.Optional("jours"): _jours,
        vol.Optional("projet"): _REF,
    }
)


def _jours_modele(valeur: Any) -> int:
    """Nombre de jours d'une échéance « dans N jours » : 1 à 365."""
    jours = _jours(valeur)
    if not 1 <= jours <= MODELE_JOURS_MAX:
        raise vol.Invalid(f"entier de 1 à {MODELE_JOURS_MAX} attendu")
    return jours


SCHEMA_APPLIQUER_MODELE = vol.Schema(
    {
        vol.Required("modele"): _REF,
        vol.Optional("membres"): vol.All(
            cv.ensure_list, [_REF], vol.Length(min=1, max=MODELE_MEMBRES_MAX)
        ),
        vol.Optional("echeance"): vol.In([t.value for t in TypeEcheanceModele]),
        vol.Optional("jours"): _jours_modele,
    }
)

# Lot P3-g : le mot (facultatif) n'accompagne que « pas_encore » ; contrôlé
# par le gestionnaire, pour une erreur traduite.
SCHEMA_VERIFIER = vol.Schema(
    {
        vol.Required("ticket_id"): _ID,
        vol.Required("decision"): vol.In([d.value for d in DecisionVerification]),
        vol.Optional("mot"): vol.Any(None, vol.All(str, vol.Length(max=MOT_MAX))),
    }
)

# Lot P3-p : aucun champ, tout champ est refusé.
SCHEMA_MES_TACHES = vol.Schema({})


# ---------------------------------------------------------------------------
# Échéance (3.1.1 de l'analyse)
# ---------------------------------------------------------------------------


def lire_heure(valeur: Any) -> str:
    """``HH:MM`` ou ``HH:MM:SS`` (secondes tronquées), ou un objet ``time``."""
    if isinstance(valeur, time):
        return valeur.strftime("%H:%M")
    if isinstance(valeur, str) and (trouve := _RE_HEURE.fullmatch(valeur.strip())):
        heure, minute = int(trouve.group(1)), int(trouve.group(2))
        seconde = int(trouve.group(3) or 0)
        if heure < 24 and minute < 60 and seconde < 60:
            return f"{heure:02d}:{minute:02d}"
    raise ErreurValidation(
        f"heure_echeance : heure HH:MM attendue, reçu {valeur!r}", "heure_echeance"
    )


def lire_echeance(valeur: Any, heure: Any = None) -> dict[str, Any] | None:
    """Échéance ``{date, heure}`` d'une action, à l'heure locale de HA.

    - ``"AAAA-MM-JJ"`` ou une ``date`` : la date, sans heure ;
    - une ``datetime`` ou une chaîne date-heure (avec ou sans décalage) :
      ramenée à l'heure locale de HA (sans fuseau : déjà à l'heure de HA),
      minutes ;
    - ``""`` ou nul : aucune échéance ;
    - ``heure`` (``heure_echeance``) complète une date sans heure.

    Lève ``ErreurValidation`` sinon (``"None"`` rendu par un modèle compris,
    CL15).
    """
    if valeur is None or valeur == "":
        if heure is not None and heure != "":
            raise ErreurValidation(
                "heure_echeance : une heure demande une date (echeance)",
                "heure_echeance",
            )
        return None
    moment: datetime | None = None
    jour: date | None = None
    if isinstance(valeur, datetime):
        moment = valeur
    elif isinstance(valeur, date):
        jour = valeur
    elif isinstance(valeur, str):
        texte = valeur.strip()
        if _RE_DATE.fullmatch(texte):
            try:
                jour = date.fromisoformat(texte)
            except ValueError:
                jour = None
        else:
            moment = dt_util.parse_datetime(texte)
    if jour is None and moment is None:
        raise ErreurValidation(
            f"echeance : date AAAA-MM-JJ, ou date et heure, attendue ; reçu {valeur!r}",
            "echeance",
        )
    if moment is not None:
        if heure is not None and heure != "":
            raise ErreurValidation(
                "heure_echeance : l'échéance a déjà une heure", "heure_echeance"
            )
        if moment.tzinfo is None:
            moment = moment.replace(tzinfo=dt_util.get_default_time_zone())
        local = dt_util.as_local(moment)
        return {"date": local.date().isoformat(), "heure": local.strftime("%H:%M")}
    assert jour is not None
    return {
        "date": jour.isoformat(),
        "heure": None if heure is None or heure == "" else lire_heure(heure),
    }


def lire_date(valeur: Any, champ: str) -> str | None:
    """Date ``AAAA-MM-JJ`` (ou objet ``date``) ; nul ou vide : aucune."""
    if valeur is None or valeur == "":
        return None
    if isinstance(valeur, date) and not isinstance(valeur, datetime):
        return valeur.isoformat()
    if isinstance(valeur, str) and _RE_DATE.fullmatch(valeur.strip()):
        try:
            return date.fromisoformat(valeur.strip()).isoformat()
        except ValueError:
            pass
    raise ErreurValidation(
        f"{champ} : date attendue au format AAAA-MM-JJ, reçu {valeur!r}", champ
    )


# ---------------------------------------------------------------------------
# Contexte commun
# ---------------------------------------------------------------------------


def _entree(hass: HomeAssistant) -> KanbanConfigEntry:
    """L'entrée chargée, sinon ``ServiceValidationError`` (``non_charge``)."""
    entrees = hass.config_entries.async_loaded_entries(DOMAIN)
    if not entrees:
        raise non_charge(validation=True)
    return entrees[0]


async def _contexte_action(
    hass: HomeAssistant, call: ServiceCall
) -> tuple[KanbanManager, Acteur]:
    """Gestionnaire et acteur de l'appel ; ``async_get_user`` est la seule attente."""
    _entree(hass)
    user = None
    if call.context.user_id is not None:
        user = await hass.auth.async_get_user(call.context.user_id)
    entree = _entree(hass)  # toujours chargée après l'attente ?
    manager = entree.runtime_data
    acteur = resoudre_acteur_action(
        manager,
        list(entree.options.get(OPTION_ECRANS_PARTAGES, [])),
        call.context,
        user,
    )
    return manager, acteur


def _ticket(manager: KanbanManager, ticket_id: str) -> Ticket:
    """Ticket visé : existant et non archivé."""
    ticket = manager.ticket(ticket_id)
    if ticket.archive_le is not None:
        raise ConflitEtat("Ce ticket est archivé.")
    return ticket


# ---------------------------------------------------------------------------
# Gestionnaires
# ---------------------------------------------------------------------------


async def _creer(call: ServiceCall) -> ServiceResponse:
    """``create_ticket``.

    Lot P3-p : la référence n'entre pas dans les champs contrôlés par
    ``verifier_creation``. Les droits passent d'abord, puis la recherche d'un
    ticket déjà créé, sans attente jusqu'à la création.
    """
    manager, acteur = await _contexte_action(call.hass, call)
    donnees = call.data
    try:
        champs: dict[str, Any] = {
            "titre": donnees["titre"],
            "projet": resoudre_projet(manager, donnees["projet"]),
            "statut": donnees.get("statut", Statut.A_FAIRE.value),
        }
        for cle in ("description", "priorite", "etiquettes", "nature"):
            if cle in donnees:
                champs[cle] = donnees[cle]
        if donnees.get("picto") not in (None, ""):
            champs["picto"] = donnees["picto"]
        if donnees.get("assignes"):
            champs["assignes"] = resoudre_membres(manager, donnees["assignes"])
        if donnees.get("groupe") not in (None, ""):
            champs["groupe"] = resoudre_groupe(manager, donnees["groupe"])
        echeance = lire_echeance(donnees.get("echeance"), donnees.get("heure_echeance"))
        if echeance is not None:
            champs["echeance"] = echeance
        champs = verifier_creation(acteur, manager.reglages(), champs)
        origine = acteur.origine(call.context)
        deja_cree = False
        if "reference" in donnees:
            reference = ReferenceAppel(
                compte=verifier_reference(acteur), reference=donnees["reference"]
            )
            ticket, deja_cree = await manager.async_creer_ticket_une_fois(
                reference=reference, origine=origine, **champs
            )
        else:
            ticket = await manager.async_creer_ticket(origine=origine, **champs)
    except KanbanError as err:
        raise vers_erreur_ha(err) from err
    if not call.return_response:
        return None
    return {
        "ticket_id": ticket.id,
        "statut": ticket.statut.value,
        "deja_cree": deja_cree,
    }


async def _deplacer(call: ServiceCall) -> None:
    """``move_ticket`` : motif obligatoire pour ``en_attente``, refusé sinon."""
    manager, acteur = await _contexte_action(call.hass, call)
    donnees = call.data
    try:
        refuser_ecran_hors_panneau(acteur)
        ticket = _ticket(manager, donnees["ticket_id"])
        statut = Statut(donnees["statut"])
        motif = donnees.get("motif")
        relance = lire_date(donnees.get("relance_le"), "relance_le")
        changements: dict[str, Any] = {}
        if statut == Statut.EN_ATTENTE:
            if not motif:
                raise ErreurValidation(
                    "motif : obligatoire pour mettre un ticket en attente", "motif"
                )
            changements["attente"] = {"motif": motif, "relance_le": relance}
        else:
            if motif is not None:
                raise ErreurValidation(
                    "motif : seulement pour le statut en_attente", "motif"
                )
            if relance is not None:
                raise ErreurValidation(
                    "relance_le : seulement pour le statut en_attente", "relance_le"
                )
        if statut != ticket.statut:
            changements["statut"] = statut.value
        # Les droits d'abord : un lecteur, ou un enfant sur le ticket d'un
        # autre, est refusé même quand le ticket est déjà dans ce statut.
        verifier_deplacement(acteur, ticket, statut, "attente" in changements)
        if not changements:
            # Même statut, sans motif : rien à écrire (succès silencieux).
            return
        verifier_limite_en_cours(
            acteur,
            manager.reglages(),
            ticket,
            statut,
            ticket.assignes,
            manager.tickets_actifs(),
            {m.id: m for m in manager.membres()},
        )
        await manager.async_modifier_ticket(
            ticket.id,
            version_attendue=ticket.version,
            origine=acteur.origine(call.context),
            **changements,
        )
    except KanbanError as err:
        raise vers_erreur_ha(err) from err


async def _assigner(call: ServiceCall) -> None:
    """``assign_ticket`` : remplace les assignés et/ou le groupe."""
    manager, acteur = await _contexte_action(call.hass, call)
    donnees = call.data
    try:
        refuser_ecran_hors_panneau(acteur)
        ticket = _ticket(manager, donnees["ticket_id"])
        verifier_parent(acteur, "assigner")
        changements: dict[str, Any] = {}
        if "assignes" in donnees:
            changements["assignes"] = resoudre_membres(
                manager, donnees["assignes"] or []
            )
        if "groupe" in donnees:
            groupe = donnees["groupe"]
            changements["groupe"] = (
                None if groupe in (None, "") else resoudre_groupe(manager, groupe)
            )
        if all(
            (list(ticket.assignes) if cle == "assignes" else ticket.groupe) == valeur
            for cle, valeur in changements.items()
        ):
            # Rien ne change : aucune écriture (comme move_ticket).
            return
        await manager.async_modifier_ticket(
            ticket.id,
            version_attendue=ticket.version,
            origine=acteur.origine(call.context),
            **changements,
        )
    except KanbanError as err:
        raise vers_erreur_ha(err) from err


async def _archiver_faits(call: ServiceCall) -> ServiceResponse:
    """``archive_done`` : geste explicite, ``archiver_fait`` ne s'applique pas."""
    manager, acteur = await _contexte_action(call.hass, call)
    donnees = call.data
    try:
        refuser_ecran_hors_panneau(acteur)
        verifier_parent(acteur, "archiver")
        projet = (
            resoudre_projet(manager, donnees["projet"]) if "projet" in donnees else None
        )
        jours = donnees.get("jours", manager.reglages().archiver_fait_apres_jours)
        a_archiver = tickets_a_archiver(manager, dt_util.utcnow(), jours, projet)
        archives: list[Ticket] = []
        if a_archiver:
            archives = await manager.async_archiver_tickets(
                [t.id for t in a_archiver], origine=acteur.origine(call.context)
            )
    except KanbanError as err:
        raise vers_erreur_ha(err) from err
    if not call.return_response:
        return None
    return {"nombre": len(archives), "ticket_ids": [t.id for t in archives]}


def resoudre_modele_action(
    hass: HomeAssistant, manager: KanbanManager, ref: str
) -> str:
    """Modèle désigné par l'action (analyse P3-e, 3.8), dans l'ordre :

    1. l'identifiant exact d'un modèle (archivé compris : le gestionnaire le
       refusera ensuite) ;
    2. une entité ``button.*`` du Kanban dont le ``unique_id`` est
       ``modele_<id>`` (un ``entity_id`` renommé dans HA marche aussi) ;
    3. le nom, par la règle de ``references.py``.
    """
    if any(m.id == ref for m in manager.modeles()):
        return ref
    entree = er.async_get(hass).async_get(ref)
    prefixe = f"{PREFIXE_BOUTON_MODELE}_"
    if (
        entree is not None
        and entree.platform == DOMAIN
        and entree.domain == "button"
        and entree.unique_id.startswith(prefixe)
    ):
        return entree.unique_id.removeprefix(prefixe)
    return resoudre_modele(manager, ref)


async def _appliquer_modele(call: ServiceCall) -> ServiceResponse:
    """``appliquer_modele`` : déclenche un modèle (lot P3-e, 3.8)."""
    manager, acteur = await _contexte_action(call.hass, call)
    donnees = call.data
    try:
        refuser_ecran_hors_panneau(acteur)
        verifier_modele(acteur)
        modele_id = resoudre_modele_action(call.hass, manager, donnees["modele"])
        membres = (
            resoudre_membres(manager, donnees["membres"], "membres")
            if "membres" in donnees
            else None
        )
        echeance: dict[str, Any] | None = None
        type_echeance = donnees.get("echeance")
        if type_echeance == TypeEcheanceModele.DANS_N_JOURS:
            if "jours" not in donnees:
                raise ErreurValidation(
                    "jours : obligatoire avec « dans_n_jours »", "jours"
                )
            echeance = {"type": type_echeance, "jours": donnees["jours"]}
        elif "jours" in donnees:
            raise ErreurValidation(
                "jours : seulement avec l'échéance « dans_n_jours »", "jours"
            )
        elif type_echeance is not None:
            echeance = {"type": type_echeance}
        resultat = await manager.async_appliquer_modele(
            modele_id,
            membres=membres,
            echeance=echeance,
            cree_par=acteur.membre_id,
            systeme=acteur.systeme,
            origine=acteur.origine(call.context),
        )
    except KanbanError as err:
        raise vers_erreur_ha(err) from err
    if not call.return_response:
        return None
    return {
        "modele_id": resultat.modele_id,
        "ticket_ids": [t.id for t in resultat.tickets],
        "membres_sautes": list(resultat.membres_sautes),
        "tickets_existants": list(resultat.tickets_existants),
        "message": resultat.message,
    }


async def _verifier(call: ServiceCall) -> ServiceResponse:
    """``verifier_coup_de_main`` : valide ou refuse (lot P3-g, 4.7).

    Ordre des contrôles, comme ``appliquer_modele`` : contexte (la seule
    attente), écran partagé refusé, droits (parents ou automatisation), puis
    l'écriture.
    """
    manager, acteur = await _contexte_action(call.hass, call)
    donnees = call.data
    try:
        refuser_ecran_hors_panneau(acteur)
        verifier_verification(acteur)
        ticket, gagnants = await manager.async_verifier_coup_de_main(
            donnees["ticket_id"],
            decision=donnees["decision"],
            mot=donnees.get("mot"),
            origine=acteur.origine(call.context),
        )
    except KanbanError as err:
        raise vers_erreur_ha(err) from err
    if not call.return_response:
        return None
    return {
        "ticket_id": ticket.id,
        "statut": ticket.statut.value,
        "gagnants": gagnants,
    }


async def _mes_taches(call: ServiceCall) -> ServiceResponse:
    """``mes_taches`` : lecture seule, pour le compte qui appelle (lot P3-p)."""
    manager, acteur = await _contexte_action(call.hass, call)
    try:
        membre = verifier_mes_taches(acteur)
    except KanbanError as err:
        raise vers_erreur_ha(err) from err
    return mes_taches(manager, membre, dt_util.now())


@callback
def async_setup_services(hass: HomeAssistant) -> None:
    """Les sept actions, enregistrées une fois (règle « action-setup »)."""
    hass.services.async_register(
        DOMAIN,
        SERVICE_CREER,
        _creer,
        schema=SCHEMA_CREER,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_DEPLACER, _deplacer, schema=SCHEMA_DEPLACER
    )
    hass.services.async_register(
        DOMAIN, SERVICE_ASSIGNER, _assigner, schema=SCHEMA_ASSIGNER
    )
    hass.services.async_register(
        DOMAIN,
        SERVICE_ARCHIVER_FAITS,
        _archiver_faits,
        schema=SCHEMA_ARCHIVER_FAITS,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN,
        SERVICE_APPLIQUER_MODELE,
        _appliquer_modele,
        schema=SCHEMA_APPLIQUER_MODELE,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN,
        SERVICE_VERIFIER,
        _verifier,
        schema=SCHEMA_VERIFIER,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN,
        SERVICE_MES_TACHES,
        _mes_taches,
        schema=SCHEMA_MES_TACHES,
        supports_response=SupportsResponse.ONLY,
    )
