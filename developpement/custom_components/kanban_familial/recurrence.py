"""Moteur des tâches récurrentes (lot P3-a) : dates, rotation, fin, aperçu.

Module pur : il n'utilise pas ``hass``. Le gestionnaire l'appelle dans le
même tour de boucle que l'écriture qui déclenche la génération.

**Dates locales.** Toutes les dates de la récurrence sont des dates locales
de HA, sans fuseau : la RRULE est calculée sur des ``datetime`` naïfs à
minuit. Le changement d'heure n'a donc aucun effet sur le calcul, car aucune
durée ni aucun instant UTC n'y entre. L'heure du modèle est une heure murale
(``HH:MM``). ``maintenant`` est toujours un instant **local** (avec le fuseau
de HA), fourni par l'appelant : une seule horloge.

**Rattrapage.** Il n'y a jamais qu'une carte ouverte par règle : une carte
générée n'est jamais datée dans le passé, les dates passées sont sautées.

Le lot P3-j ajoute ``est_a_retirer`` : la carte d'une règle « retirer » part
à la fin du jour de son échéance.

**Heure d'apparition** (lot P3-i). ``instant_apparition`` est le seul calcul
qui fait entrer un fuseau : l'instant où naît la carte prévue un jour donné,
à une heure murale donnée, changements d'heure compris.
"""

from __future__ import annotations

from collections.abc import Sequence, Set
from dataclasses import dataclass
from datetime import UTC, date, datetime, time, timedelta, tzinfo

from dateutil.relativedelta import relativedelta
from dateutil.rrule import DAILY, FR, MO, MONTHLY, SA, SU, TH, TU, WE, WEEKLY, rrule

from .const import (
    HORIZON_RECURRENCE_ANS,
    RECURRENCE_SAISIE_FUTUR_ANS,
    RECURRENCE_SAISIE_PASSE_ANS,
    BaseRecurrence,
    ModeQui,
    Statut,
    TypeFin,
)
from .models import RegleRecurrence, Ticket

_FREQUENCES = {"DAILY": DAILY, "WEEKLY": WEEKLY, "MONTHLY": MONTHLY}
_JOURS = {"MO": MO, "TU": TU, "WE": WE, "TH": TH, "FR": FR, "SA": SA, "SU": SU}
_MINUIT = time(0, 0)
_UNE_MINUTE = timedelta(minutes=1)


@dataclass(frozen=True, slots=True)
class Occurrence:
    """Une carte à venir (aperçu) ou à générer."""

    numero: int
    date: date
    heure: time | None
    assignes: tuple[str, ...]
    groupe: str | None
    # apres_fin : date supposée (carte finie le jour de son échéance, ou
    # aujourd'hui pour la carte ouverte).
    estimee: bool = False
    # Lot P3-d : la carte attendue d'une règle « le jour même », pas encore
    # créée (sa date est fixée, elle n'est pas estimée).
    attendue: bool = False

    def as_dict(self) -> dict[str, object]:
        """Forme JSON (réponse de ``recurrence/apercu``)."""
        return {
            "occurrence": self.numero,
            "date": self.date.isoformat(),
            "heure": None if self.heure is None else self.heure.strftime("%H:%M"),
            "assignes": list(self.assignes),
            "groupe": self.groupe,
            "estimee": self.estimee,
            "attendue": self.attendue,
        }


# ---------------------------------------------------------------------------
# RRULE
# ---------------------------------------------------------------------------


def lire_rrule(regle: str) -> dict[str, str]:
    """Clés d'une RRULE sous forme canonique (``models.valider_rrule``)."""
    parties: dict[str, str] = {}
    for morceau in regle.split(";"):
        cle, _, valeur = morceau.partition("=")
        parties[cle.strip().upper()] = valeur.strip().upper()
    return parties


def intervalle(regle: str) -> int:
    """INTERVAL de la RRULE (1 par défaut)."""
    return int(lire_rrule(regle).get("INTERVAL", "1"))


def horizon(depart: date) -> date:
    """Borne de sécurité des calculs : ``depart`` plus 20 ans."""
    return depart + relativedelta(years=HORIZON_RECURRENCE_ANS)


def bornes_saisie(aujourd_hui: date) -> tuple[date, date]:
    """Dates de début et de fin acceptées à la saisie : un an avant, 5 ans après.

    Une date hors de ces bornes est une faute de frappe (« 0001 », « 9999 ») ;
    plus loin que l'an 9979, l'horizon de 20 ans dépasserait l'an 9999.
    """
    return (
        aujourd_hui - relativedelta(years=RECURRENCE_SAISIE_PASSE_ANS),
        aujourd_hui + relativedelta(years=RECURRENCE_SAISIE_FUTUR_ANS),
    )


def recaler_debut(regle: str, debut: date, vers: date) -> date:
    """Début équivalent à ``debut``, au plus tard ``vers``, de même phase.

    dateutil parcourt la RRULE depuis son ``dtstart`` : partir d'un début
    ancien ferait énumérer toutes les dates passées. On avance donc le début
    d'un nombre entier de périodes : N jours (``DAILY``), 7 × N jours
    (``WEEKLY`` : même jour de la semaine, même semaine du cycle) ou N mois
    (``MONTHLY`` : le 1er du mois, le jour du mois étant fixé à part par
    ``construire_rrule``). Les dates de la règle à partir de ``vers`` ne
    changent pas.
    """
    if vers <= debut:
        return debut
    parties = lire_rrule(regle)
    nombre = int(parties.get("INTERVAL", "1"))
    match parties["FREQ"]:
        case "DAILY" | "WEEKLY":
            pas = timedelta(days=nombre if parties["FREQ"] == "DAILY" else 7 * nombre)
            return debut + ((vers - debut) // pas) * pas
        case _:
            mois = (vers.year - debut.year) * 12 + vers.month - debut.month
            periodes = mois // nombre
            if periodes == 0:
                return debut
            return debut.replace(day=1) + relativedelta(months=periodes * nombre)


def construire_rrule(
    regle: str,
    debut: date,
    jusqu_a: date | None = None,
    *,
    depuis: date | None = None,
) -> rrule:
    """``dateutil.rrule`` d'une RRULE canonique, à partir de ``debut``.

    ``wkst=MO`` est explicite : le défaut de dateutil est
    ``calendar.firstweekday()``. Les dates invalides (le 31 d'un mois de 30
    jours) sont ignorées, comme le veut la RFC 5545. ``jusqu_a`` borne le
    calcul (par défaut le départ du parcours plus 20 ans).

    ``depuis`` : seules les dates à partir de ce jour seront lues. Le
    ``dtstart`` est alors recalé juste avant (``recaler_debut``), pour ne
    pas parcourir les années passées. Le jour de la semaine (``WEEKLY``) ou
    du mois (``MONTHLY``) que dateutil déduirait du ``dtstart`` est donné
    explicitement : il reste celui de ``debut``.
    """
    parties = lire_rrule(regle)
    options: dict[str, object] = {}
    if "BYDAY" in parties:
        options["byweekday"] = [_JOURS[j] for j in parties["BYDAY"].split(",")]
    elif parties["FREQ"] == "WEEKLY":
        options["byweekday"] = [debut.weekday()]
    if "BYMONTHDAY" in parties:
        options["bymonthday"] = [int(j) for j in parties["BYMONTHDAY"].split(",")]
    elif parties["FREQ"] == "MONTHLY":
        options["bymonthday"] = [debut.day]
    depart = debut if depuis is None else recaler_debut(regle, debut, depuis)
    return rrule(
        _FREQUENCES[parties["FREQ"]],
        dtstart=datetime.combine(depart, _MINUIT),
        interval=int(parties.get("INTERVAL", "1")),
        wkst=MO,
        until=datetime.combine(jusqu_a or horizon(depart), _MINUIT),
        **options,  # type: ignore[arg-type]
    )


def est_passee(jour: date, heure: time | None, maintenant: datetime) -> bool:
    """La date (avec l'heure facultative) est passée à l'instant local donné.

    Même règle que le retard d'un ticket (P2-a) : la veille ou avant, ou le
    jour même une minute après l'heure. Une date sans heure n'est passée
    que le lendemain.
    """
    aujourd_hui = maintenant.date()
    if jour != aujourd_hui:
        return jour < aujourd_hui
    if heure is None:
        return False
    return (
        maintenant.replace(tzinfo=None) >= datetime.combine(jour, heure) + _UNE_MINUTE
    )


def est_depassee(ticket: Ticket, aujourd_hui: date) -> bool:
    """Carte ouverte dont le jour d'échéance est entièrement passé (lot P3-j).

    C'est l'échéance **actuelle** du ticket qui compte, et son jour seulement :
    l'heure n'entre pas en jeu (repli Q1), contrairement à ``est_passee``. Une
    carte sans échéance n'est jamais dépassée.
    """
    return (
        ticket.archive_le is None
        and ticket.statut != Statut.FAIT
        and ticket.echeance is not None
        and ticket.echeance.date < aujourd_hui
    )


def est_a_retirer(ticket: Ticket, aujourd_hui: date) -> bool:
    """Carte dépassée, sans sursis du jour (lot P3-j).

    ``aujourd_hui`` est la date locale de HA. L'option de la règle est
    contrôlée par le gestionnaire.
    """
    return est_depassee(ticket, aujourd_hui) and (
        ticket.sursis_le is None or ticket.sursis_le < aujourd_hui
    )


def sursis(avant: Ticket | None, apres: Ticket, aujourd_hui: date) -> date | None:
    """``sursis_le`` d'un ticket après une écriture (lot P3-j, repli Q2).

    - carte hors d'une règle, ou pas dépassée : aucun ;
    - déjà une carte dépassée avant l'écriture : inchangé (changer le titre
      d'une carte en retard ne la garde pas un jour de plus) ;
    - elle le devient par ce geste (« Pas encore », sortie de Fait,
      désarchivage, échéance avancée, rattachement) : aujourd'hui, donc elle
      n'est retirée qu'au minuit suivant.

    Calculé quelle que soit l'option de la règle.
    """
    if apres.recurrence_id is None or not est_depassee(apres, aujourd_hui):
        return None
    if (
        avant is not None
        and avant.recurrence_id is not None
        and est_depassee(avant, aujourd_hui)
    ):
        return avant.sursis_le
    return aujourd_hui


def _existe(instant: datetime) -> bool:
    """L'heure murale de ``instant`` existe dans son fuseau.

    Aller-retour en UTC : une heure qui tombe dans le trou du passage à
    l'heure d'été en revient décalée (comme ``_datetime_exists`` de HA).
    """
    retour = instant.astimezone(UTC).astimezone(instant.tzinfo)
    return retour.replace(tzinfo=None) == instant.replace(tzinfo=None)


def instant_apparition(jour: date, heure: time, fuseau: tzinfo) -> datetime:
    """Instant local (avec fuseau) où naît la carte prévue le ``jour`` à ``heure``.

    - heure qui n'existe pas ce jour-là (passage à l'heure d'été) : la
      première minute qui existe après elle (02:30 -> 03:00 à Paris le
      29/03/2026). On avance minute par minute, en heure murale : la façon
      dont ``zoneinfo`` lit une heure du trou n'entre pas en jeu ;
    - heure doublée (passage à l'heure d'hiver) : la première des deux
      (``fold=0``) ; la naissance efface la date attendue, il n'y en a donc
      qu'une.
    """
    mur = datetime.combine(jour, heure)
    for _ in range(24 * 60):
        instant = mur.replace(tzinfo=fuseau, fold=0)
        if _existe(instant):
            return instant
        mur += _UNE_MINUTE
    # Inatteignable : aucun fuseau n'a de trou de 24 heures.
    return datetime.combine(jour, heure, tzinfo=fuseau)  # pragma: no cover


def ajouter_periode(jour: date, regle: str) -> date:
    """Base ``apres_fin`` : N jours, N semaines ou N mois (civils) plus tard.

    ``relativedelta`` ne déborde jamais du mois : le 31 janvier plus un mois
    donne le 28 (ou 29) février.
    """
    parties = lire_rrule(regle)
    nombre = int(parties.get("INTERVAL", "1"))
    match parties["FREQ"]:
        case "DAILY":
            return jour + timedelta(days=nombre)
        case "WEEKLY":
            return jour + timedelta(weeks=nombre)
        case _:
            return jour + relativedelta(months=nombre)


def _premiere_rrule_non_passee(
    regle: RegleRecurrence, apres: date, inclus: bool, maintenant: datetime
) -> date | None:
    """Première date de la RRULE à partir de ``apres`` qui n'est pas passée.

    La RRULE est parcourue à partir de ``apres`` (``dtstart`` recalé) : le
    coût ne dépend pas de l'ancienneté de ``debut``.
    """
    regles = construire_rrule(
        regle.regle, regle.debut, horizon(max(apres, regle.debut)), depuis=apres
    )
    heure = regle.modele.heure
    instant = regles.after(datetime.combine(apres, _MINUIT), inc=inclus)
    while instant is not None and est_passee(instant.date(), heure, maintenant):
        instant = regles.after(instant, inc=False)
    return None if instant is None else instant.date()


def premiere_date(
    regle: RegleRecurrence, maintenant: datetime, *, depuis: date | None = None
) -> date | None:
    """Date de la carte n° 1 (création de la règle, ou règle jamais générée).

    - ``dates_fixes`` : la première date de la RRULE au plus tôt
      ``max(debut, aujourd'hui, depuis)`` qui n'est pas passée ; la phase
      reste celle de ``debut`` (toutes les 2 semaines : les semaines de
      ``debut``), même quand ``depuis`` est plus tard ;
    - ``apres_fin`` : ``max(debut, aujourd'hui, depuis)``, ou le lendemain si
      l'heure est dépassée.

    ``depuis`` sert au recalcul de la carte ouverte avec un début saisi
    (3.7.1, relecture P3-a, tour 2). None : aucune date dans l'horizon de
    20 ans (cas théorique).
    """
    depart = max(regle.debut, maintenant.date())
    if depuis is not None:
        depart = max(depart, depuis)
    if regle.base == BaseRecurrence.DATES_FIXES:
        return _premiere_rrule_non_passee(regle, depart, True, maintenant)
    if est_passee(depart, regle.modele.heure, maintenant):
        return depart + timedelta(days=1)
    return depart


def date_suivante(
    regle: RegleRecurrence,
    *,
    ancre: date,
    base_apres_fin: date,
    maintenant: datetime,
) -> date | None:
    """Date de la carte suivante.

    - ``dates_fixes`` : la première date de la RRULE **strictement après**
      ``ancre`` (la date prévue de la carte précédente) et non passée. La
      recherche part de ``max(ancre, aujourd'hui - 1 jour)``, et la RRULE
      n'est parcourue qu'à partir de là (``dtstart`` recalé, même phase) :
      une ancre ou un début anciens ne font pas énumérer les dates passées ;
    - ``apres_fin`` : ``base_apres_fin`` (date locale du passage en Fait, ou
      aujourd'hui) plus la période ; jamais dans le passé.
    """
    heure = regle.modele.heure
    if regle.base == BaseRecurrence.DATES_FIXES:
        depart = max(ancre, maintenant.date() - timedelta(days=1))
        return _premiere_rrule_non_passee(regle, depart, False, maintenant)
    jour = ajouter_periode(base_apres_fin, regle.regle)
    while est_passee(jour, heure, maintenant):
        jour = ajouter_periode(jour, regle.regle)
    return jour


# ---------------------------------------------------------------------------
# Qui la fait
# ---------------------------------------------------------------------------


def membre_suivant(
    liste: Sequence[str], actifs: Set[str], dernier: str | None
) -> str | None:
    """Membre suivant de la rotation, en boucle, en sautant les inactifs.

    On part de la position de ``dernier`` ; s'il est nul ou absent de la
    liste, on prend le premier actif. None si aucun membre n'est actif.
    """
    if not liste:
        return None
    depart = liste.index(dernier) if dernier in liste else -1
    for pas in range(1, len(liste) + 1):
        candidat = liste[(depart + pas) % len(liste)]
        if candidat in actifs:
            return candidat
    return None


def recaler_rotation(
    anciens: Sequence[str], nouveaux: Sequence[str], dernier: str | None
) -> str | None:
    """Nouvelle ancre de la rotation quand la liste change.

    - ``dernier`` encore dans la nouvelle liste : il reste l'ancre ;
    - sinon, le membre qui le **précédait** dans l'ancienne liste (en
      boucle) et qui est encore là : le suivant sera celui qui venait après
      le membre retiré ;
    - sinon None : le suivant sera le premier de la liste.
    """
    if dernier is None:
        return None
    if dernier in nouveaux:
        return dernier
    if dernier not in anciens:
        return None
    position = anciens.index(dernier)
    for pas in range(1, len(anciens)):
        candidat = anciens[(position - pas) % len(anciens)]
        if candidat in nouveaux:
            return candidat
    return None


def qui_de(
    regle: RegleRecurrence, actifs: Set[str], dernier: str | None
) -> tuple[tuple[str, ...], str | None, str | None]:
    """(assignés, groupe, nouvelle ancre de rotation) de la carte suivante.

    - ``tour_de_role`` : le membre suivant ; il devient l'ancre ;
    - ``ensemble`` : les membres actifs de la liste, dans l'ordre ;
    - ``premier`` : aucun assigné, la carte est confiée au groupe du modèle.
    """
    match regle.qui.mode:
        case ModeQui.TOUR_DE_ROLE:
            membre = membre_suivant(regle.qui.membres, actifs, dernier)
            if membre is None:
                return (), None, dernier
            return (membre,), None, membre
        case ModeQui.ENSEMBLE:
            return (
                tuple(m for m in regle.qui.membres if m in actifs),
                None,
                dernier,
            )
        case _:
            return (), regle.modele.groupe, dernier


# ---------------------------------------------------------------------------
# Fin et aperçu
# ---------------------------------------------------------------------------


def fin_atteinte(regle: RegleRecurrence, numero: int, jour: date | None) -> bool:
    """La carte ``numero`` datée ``jour`` dépasse la fin de la règle.

    ``apres N`` compte les cartes **créées** (numéros d'occurrence), comme le
    COUNT de la RFC 5545 (repli Q2, à confirmer). Aucune date (horizon
    atteint) : la règle est finie.
    """
    if jour is None:
        return True
    match regle.fin.type:
        case TypeFin.APRES:
            return regle.fin.nombre is not None and numero > regle.fin.nombre
        case TypeFin.LE:
            return regle.fin.date is not None and jour > regle.fin.date
        case _:
            return False


def apercu(
    regle: RegleRecurrence,
    *,
    actifs: Set[str],
    ancre_date: date | None,
    ancre_membre: str | None,
    prochain_numero: int,
    maintenant: datetime,
    inclure_premiere: bool,
    nombre: int,
    attendue: date | None = None,
    base_apres_fin: date | None = None,
) -> list[Occurrence]:
    """Les ``nombre`` prochaines cartes, ou moins si la fin arrive avant.

    - ``inclure_premiere`` (brouillon de création, règle jamais générée) :
      la carte n° 1 puis les suivantes ;
    - sinon, les cartes **après la carte ouverte**, en supposant celle-ci
      finie maintenant.

    Avec ``apres_fin``, chaque date suivante est estimée en supposant la
    carte précédente finie le jour de son échéance (``estimee``).

    ``attendue`` (lot P3-d) : la date de la carte attendue d'une règle « le
    jour même ». Elle est la première (``attendue``, non estimée), à la place
    de ``premiere_date`` ou de ``date_suivante`` ; les suivantes partent
    d'elle.

    ``base_apres_fin`` (lot P3-j) : l'échéance de la carte ouverte qui va être
    retirée ; la période de la première date en part, et non d'aujourd'hui.
    """
    resultat: list[Occurrence] = []
    aujourd_hui = maintenant.date()
    numero = prochain_numero
    dernier = ancre_membre
    precedente = ancre_date if ancre_date is not None else aujourd_hui
    for rang in range(nombre):
        est_attendue = rang == 0 and attendue is not None
        if est_attendue:
            jour = attendue
            estimee = False
        elif rang == 0 and inclure_premiere:
            jour = premiere_date(regle, maintenant)
            estimee = False
        else:
            base = (base_apres_fin or aujourd_hui) if rang == 0 else precedente
            jour = date_suivante(
                regle, ancre=precedente, base_apres_fin=base, maintenant=maintenant
            )
            estimee = regle.base == BaseRecurrence.APRES_FIN
        if jour is None or fin_atteinte(regle, numero, jour):
            break
        assignes, groupe, dernier = qui_de(regle, actifs, dernier)
        resultat.append(
            Occurrence(
                numero,
                jour,
                regle.modele.heure,
                assignes,
                groupe,
                estimee,
                attendue=est_attendue,
            )
        )
        precedente = jour
        numero += 1
    return resultat
