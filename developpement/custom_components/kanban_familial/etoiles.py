"""Étoiles du mode enfants (lot P3-b) : calculs purs, sans ``hass``.

Chaque mouvement est une ligne d'un journal en ajout seul
(``MouvementEtoiles``). Les comptes ne sont pas stockés : ils se recalculent
à partir du journal (``totaux``), au chargement, puis le gestionnaire les
tient à jour à chaque mouvement. Il n'y a qu'une source de vérité.

Pour chaque enfant : ``disponible = Σ montant`` (les étoiles qu'il peut
dépenser) et ``reserve = Σ reserve`` (celles mises de côté pour des envies en
attente). Le **crédit** d'une paire (ticket, enfant) est la somme des
``montant`` de ses gains et retraits : une étoile n'est gagnée qu'une fois
par ticket et par enfant, même si le ticket ressort de Fait puis y revient.
"""

from __future__ import annotations

from collections.abc import Callable, Iterable, Mapping, Sequence
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from typing import Any

from .const import (
    LIMITE_FAMILLE,
    CauseMouvement,
    EtatVerification,
    Nature,
    Role,
    Statut,
    TypeMouvement,
)
from .models import Membre, MouvementEtoiles, Reglages, Ticket, Verification
from .projections import debut_semaine

# Mouvements qui comptent dans le total de la semaine et dans le crédit d'un
# ticket : « ce que j'ai gagné en aidant ».
TYPES_AIDE = frozenset({TypeMouvement.GAIN, TypeMouvement.RETRAIT})

type Credits = dict[tuple[str, str], int]

# Désordre toléré dans le journal (relecture P3-b, M1). Le journal est écrit
# en ajout seul, horodaté par l'horloge de HA : il est chronologique, sauf si
# l'horloge recule (resynchronisation) ou si le fichier est modifié à la main.
# Tant qu'aucun mouvement n'est antérieur de plus de cette marge à un
# mouvement écrit avant lui, ``semaine`` peut parcourir le journal à l'envers
# et s'arrêter tôt ; sinon, elle le parcourt en entier.
MARGE_ORDRE = timedelta(days=1)


@dataclass(frozen=True, slots=True)
class EnviesJour:
    """Envies demandées aujourd'hui par un enfant (lot P3-k).

    ``limite`` : la limite **effective** (« aucune », ou un nombre) ;
    ``faites`` peut la dépasser (limite abaissée, demande désarchivée par un
    parent). ``fin`` : le prochain minuit local ; passé cet instant, le compte
    vaut 0.
    """

    faites: int
    limite: int | str
    fin: datetime

    @property
    def atteinte(self) -> bool:
        """Vrai si plus aucune envie ne peut être demandée aujourd'hui."""
        return isinstance(self.limite, int) and self.faites >= self.limite

    def as_dict(self) -> dict[str, Any]:
        """Forme JSON (clé ``envies_jour`` du compte)."""
        return {
            "faites": self.faites,
            "limite": self.limite,
            "fin": self.fin.isoformat(),
        }


@dataclass(frozen=True, slots=True)
class CompteEtoiles:
    """Compte d'un enfant, publié aux clients.

    ``disponible`` et ``reserve`` sont les sommes du journal, gardées telles
    quelles (un fichier modifié à la main peut les rendre négatives) ;
    ``as_dict`` les affiche au plancher de 0. ``semaine_fin`` est le lundi
    suivant, 0 h locale : passé cet instant, le total de la semaine vaut 0.
    ``envies_jour`` : les envies demandées aujourd'hui et la limite (P3-k).
    ``mouvements`` : ceux de la publication en cours (événements seulement).
    """

    membre_id: str
    disponible: int
    reserve: int
    semaine: int
    semaine_fin: datetime
    envies_jour: EnviesJour
    mouvements: tuple[MouvementEtoiles, ...] = ()

    def as_dict(self) -> dict[str, Any]:
        """Forme JSON du compte (instantané, réponses et événements)."""
        return {
            "membre_id": self.membre_id,
            "disponible": max(0, self.disponible),
            "reserve": max(0, self.reserve),
            "semaine": self.semaine,
            "semaine_fin": self.semaine_fin.isoformat(),
            "envies_jour": self.envies_jour.as_dict(),
        }


def fin_semaine(maintenant: datetime) -> datetime:
    """Lundi suivant, 0 h locale (``semaine_fin`` d'un compte).

    ``maintenant`` porte le fuseau de HA ; le début de la semaine est celui
    des capteurs (``projections.debut_semaine``).
    """
    lundi = debut_semaine(maintenant).date() + timedelta(days=7)
    return datetime.combine(lundi, time(0), tzinfo=maintenant.tzinfo)


def totaux(
    journal: Iterable[MouvementEtoiles],
) -> tuple[dict[str, int], dict[str, int], Credits]:
    """(disponibles, réservés, crédits par (ticket, membre)) d'un journal."""
    disponibles: dict[str, int] = {}
    reserves: dict[str, int] = {}
    credits: Credits = {}
    for mouvement in journal:
        appliquer(mouvement, disponibles, reserves, credits)
    return disponibles, reserves, credits


def appliquer(
    mouvement: MouvementEtoiles,
    disponibles: dict[str, int],
    reserves: dict[str, int],
    credits: Credits,
) -> None:
    """Ajoute un mouvement aux comptes et aux crédits (en place)."""
    membre = mouvement.membre
    disponibles[membre] = disponibles.get(membre, 0) + mouvement.montant
    reserves[membre] = reserves.get(membre, 0) + mouvement.reserve
    if mouvement.type in TYPES_AIDE and mouvement.ticket_id is not None:
        cle = (mouvement.ticket_id, membre)
        credits[cle] = credits.get(cle, 0) + mouvement.montant


@dataclass(slots=True)
class OrdreJournal:
    """Suit l'ordre du journal, mouvement après mouvement (relecture P3-b, M1).

    ``ordonne`` reste vrai tant que chaque mouvement est postérieur, à
    ``MARGE_ORDRE`` près, à tous ceux écrits avant lui. Alors, pour tout
    mouvement *j* antérieur à ``lundi - MARGE_ORDRE``, tous ceux d'avant sont
    antérieurs à ``lundi`` : ``semaine`` peut s'arrêter à *j*.
    """

    le_max: datetime | None = None
    ordonne: bool = True

    def suivre(self, mouvement: MouvementEtoiles) -> None:
        """Tient compte d'un mouvement ajouté à la fin du journal."""
        if self.le_max is None:
            self.le_max = mouvement.le
            return
        if mouvement.le < self.le_max - MARGE_ORDRE:
            self.ordonne = False
        self.le_max = max(self.le_max, mouvement.le)


def semaine(
    journal: Sequence[MouvementEtoiles],
    membre_id: str,
    lundi: datetime,
    *,
    ordonne: bool = False,
) -> int:
    """Gains moins retraits de l'enfant depuis ``lundi`` (0 h locale), au plancher 0.

    Les corrections, réservations, débits et remboursements ne comptent pas.
    Un retrait cette semaine d'une étoile gagnée la semaine dernière diminue
    le total de cette semaine, d'où le plancher.

    ``ordonne`` (voir ``OrdreJournal``) : le journal est parcouru à l'envers
    et le parcours s'arrête au premier mouvement antérieur à
    ``lundi - MARGE_ORDRE`` ; le résultat est le même qu'en entier.
    """
    total = 0
    if ordonne:
        borne = lundi - MARGE_ORDRE
        for m in reversed(journal):
            if m.le < borne:
                break
            if m.membre == membre_id and m.type in TYPES_AIDE and m.le >= lundi:
                total += m.montant
    else:
        total = sum(
            m.montant
            for m in journal
            if m.membre == membre_id and m.type in TYPES_AIDE and m.le >= lundi
        )
    return max(0, total)


# ---------------------------------------------------------------------------
# Lot P3-k : envies par jour
# ---------------------------------------------------------------------------


def limite_effective(membre: Membre, reglages: Reglages) -> int | str:
    """Limite d'envies d'un enfant : la sienne, sinon celle de la famille."""
    if membre.limite_envies_jour == LIMITE_FAMILLE:
        return reglages.limite_envies_jour
    return membre.limite_envies_jour


def _minuit(jour: date, maintenant: datetime) -> datetime:
    return datetime.combine(jour, time(0), tzinfo=maintenant.tzinfo)


def fin_jour(maintenant: datetime) -> datetime:
    """Prochain minuit local : calculé sur la date, jamais en ajoutant 24 h
    (les jours de changement d'heure en ont 23 ou 25)."""
    return _minuit(maintenant.date() + timedelta(days=1), maintenant)


def envies_du_jour(
    journal: Sequence[MouvementEtoiles],
    tickets: Mapping[str, Ticket],
    membre_id: str,
    maintenant: datetime,
    *,
    ordonne: bool = False,
) -> int:
    """Envies demandées par l'enfant aujourd'hui, à l'heure locale de HA.

    Chaque mouvement ``reservation`` daté d'aujourd'hui compte, sauf si sa
    place est libérée : étoiles rendues, **et** ticket supprimé ou archivé
    sans avoir quitté Idées. Une demande refusée puis désarchivée reprend
    donc sa place ; une demande acceptée la garde, ses étoiles n'étant pas
    rendues.

    Le journal est lu à l'envers : un remboursement se lit avant sa
    réservation. ``ordonne`` (voir ``OrdreJournal``) permet de s'arrêter au
    premier mouvement antérieur au début du jour, à ``MARGE_ORDRE`` près.
    """
    aujourd_hui = maintenant.date()
    borne = _minuit(aujourd_hui, maintenant) - MARGE_ORDRE
    rendues: set[str] = set()
    total = 0
    for m in reversed(journal):
        if ordonne and m.le < borne:
            break
        if m.membre != membre_id:
            continue
        if m.type == TypeMouvement.REMBOURSEMENT and m.ticket_id is not None:
            rendues.add(m.ticket_id)
        elif (
            m.type == TypeMouvement.RESERVATION
            and m.le.astimezone(maintenant.tzinfo).date() == aujourd_hui
            and not (
                m.ticket_id in rendues and _place_libre(tickets.get(m.ticket_id or ""))
            )
        ):
            total += 1
    return total


def _place_libre(ticket: Ticket | None) -> bool:
    """Ticket d'une demande remboursée : supprimé, ou archivé dans Idées."""
    return ticket is None or (
        ticket.archive_le is not None and ticket.statut == Statut.IDEE
    )


def etoile_due(
    ticket: Ticket | None, membre: Membre | None, reglages: Reglages
) -> bool:
    """Le ticket, dans cet état, doit une étoile à ce membre (3.1.2).

    Il faut : les étoiles actives ; le ticket en Fait et non archivé ; un coup
    de main ; pas une envie ; le membre assigné ; un enfant non archivé.
    L'auteur du geste ne compte pas : un parent qui passe en Fait la tâche
    d'un enfant lui fait gagner son étoile.
    """
    return (
        ticket is not None
        and membre is not None
        and reglages.etoiles_actives
        and ticket.statut == Statut.FAIT
        and ticket.archive_le is None
        and ticket.nature == Nature.COUP_DE_MAIN
        and ticket.envie is None
        and membre.id in ticket.assignes
        and membre.role == Role.ENFANT
        and not membre.archive
    )


def enfants_concernes(
    avant: Ticket | None, apres: Ticket, membres: Mapping[str, Membre]
) -> list[str]:
    """Membres assignés avant ou après l'écriture, dans l'ordre, sans doublon."""
    anciens = avant.assignes if avant is not None else ()
    return [m for m in dict.fromkeys((*anciens, *apres.assignes)) if m in membres]


def cause_transition(avant: Ticket, apres: Ticket, *, gain: bool) -> CauseMouvement:
    """Cause d'un gain ou d'un retrait : statut, puis nature, puis assignés."""
    if avant.statut != apres.statut and Statut.FAIT in (avant.statut, apres.statut):
        return CauseMouvement.FAIT if gain else CauseMouvement.SORTIE_FAIT
    if avant.nature != apres.nature:
        return CauseMouvement.NATURE
    return CauseMouvement.ASSIGNES


@dataclass(frozen=True, slots=True)
class Rapprochement:
    """Résultat du rapprochement (lot P3-g) : mouvements et enfants retenus.

    ``retenus`` : enfants dont l'étoile vient d'être due mais attend la
    vérification d'un parent (aucun gain), dans l'ordre des assignés.
    """

    mouvements: list[MouvementEtoiles]
    retenus: list[str]


def _jamais(_membre_id: str) -> bool:
    return False


def rapprocher(
    avant: Ticket,
    apres: Ticket,
    *,
    membres: Mapping[str, Membre],
    reglages: Reglages,
    credits: Mapping[tuple[str, str], int],
    disponibles: Mapping[str, int],
    par: str | None,
    maintenant: datetime,
    nouvel_id: Any,
) -> list[MouvementEtoiles]:
    """Gains et retraits dus à une écriture de ticket (3.1.3), sans retenue.

    Voir ``rapprocher_avec_retenue`` ; aucun enfant n'est retenu.
    """
    return rapprocher_avec_retenue(
        avant,
        apres,
        membres=membres,
        reglages=reglages,
        credits=credits,
        disponibles=disponibles,
        par=par,
        maintenant=maintenant,
        nouvel_id=nouvel_id,
    ).mouvements


def rapprocher_avec_retenue(
    avant: Ticket,
    apres: Ticket,
    *,
    membres: Mapping[str, Membre],
    reglages: Reglages,
    credits: Mapping[tuple[str, str], int],
    disponibles: Mapping[str, int],
    par: str | None,
    maintenant: datetime,
    nouvel_id: Any,
    retenir: Callable[[str], bool] = _jamais,
) -> Rapprochement:
    """Gains et retraits dus à une écriture de ticket (3.1.3).

    Pour chaque enfant assigné avant ou après, on compare l'étoile due avant
    et après :
    - non due -> due, crédit < 1 : gain +1, sauf si ``retenir(enfant)`` est
      vrai (lot P3-g) : l'enfant est alors **retenu**, sans gain ; son
      étoile attend la vérification d'un parent ;
    - due -> non due, crédit >= 1 : retrait de 1 si le disponible le permet,
      sinon de 0 avec ``plancher`` (le réservé n'est jamais entamé) ;
    - sinon rien (déjà crédité, jamais crédité, ou inchangé). Une étoile
      retenue n'a pas été créditée : sa sortie de Fait ne retire rien.

    ``nouvel_id`` fabrique l'identifiant d'un mouvement. Rien n'est modifié :
    le gestionnaire applique les mouvements renvoyés.
    """
    mouvements: list[MouvementEtoiles] = []
    retenus: list[str] = []
    for membre_id in enfants_concernes(avant, apres, membres):
        membre = membres[membre_id]
        due_avant = etoile_due(avant, membre, reglages)
        due_apres = etoile_due(apres, membre, reglages)
        if due_avant == due_apres:
            continue
        credit = credits.get((apres.id, membre_id), 0)
        if due_apres and credit < 1 and retenir(membre_id):
            retenus.append(membre_id)
        elif due_apres and credit < 1:
            mouvements.append(
                MouvementEtoiles(
                    id=nouvel_id(),
                    membre=membre_id,
                    type=TypeMouvement.GAIN,
                    montant=1,
                    ticket_id=apres.id,
                    titre=apres.titre,
                    cause=cause_transition(avant, apres, gain=True),
                    par=par,
                    le=maintenant,
                )
            )
        elif due_avant and credit >= 1:
            plancher = disponibles.get(membre_id, 0) < 1
            mouvements.append(
                MouvementEtoiles(
                    id=nouvel_id(),
                    membre=membre_id,
                    type=TypeMouvement.RETRAIT,
                    montant=0 if plancher else -1,
                    ticket_id=apres.id,
                    titre=apres.titre,
                    cause=cause_transition(avant, apres, gain=False),
                    par=par,
                    plancher=plancher,
                    le=maintenant,
                )
            )
    return Rapprochement(mouvements, retenus)


# ---------------------------------------------------------------------------
# Lot P3-g : coups de main à vérifier
# ---------------------------------------------------------------------------


_REGLAGES_ACTIFS = Reglages(etoiles_actives=True)


def etoile_possible(ticket: Ticket | None, membre: Membre | None) -> bool:
    """``etoile_due`` sans la condition « étoiles actives » (lot P3-g).

    Une attente survit à la mise en pause des étoiles (repli Q4) : seule une
    raison propre au ticket ou au membre la retire.
    """
    return etoile_due(ticket, membre, _REGLAGES_ACTIFS)


def suivre_verification(
    avant: Ticket,
    apres: Ticket,
    retenus: Sequence[str],
    *,
    membres: Mapping[str, Membre],
    maintenant: datetime,
    nouveau_jeton: Callable[[], str],
) -> Verification | None:
    """Champ ``verification`` du ticket écrit (tableau 3.4 de l'analyse P3-g).

    - entrée en Fait : une attente neuve (jeton neuf) s'il y a des retenus,
      sinon rien ; un refus précédent est effacé ;
    - reste en Fait : l'attente garde son jeton, ses enfants filtrés par
      ``etoile_possible`` (nature changée, enfant désassigné, archivé ou
      passé parent) ; vide : rien. Un retenu de cette écriture s'y ajoute ;
    - sortie de Fait : une attente est abandonnée (aucune étoile) ; un refus
      reste, jusqu'au prochain passage en Fait.
    """
    ancienne = avant.verification
    if apres.statut == Statut.FAIT and apres.archive_le is None:
        if avant.statut != Statut.FAIT or ancienne is None or not ancienne.a_verifier:
            enfants: list[str] = []
            jeton = None
            depuis = maintenant
        else:
            enfants = [
                e for e in ancienne.enfants if etoile_possible(apres, membres.get(e))
            ]
            jeton = ancienne.id
            depuis = ancienne.depuis or maintenant
        enfants.extend(e for e in retenus if e not in enfants)
        if not enfants:
            return None
        ordre = {m: i for i, m in enumerate(apres.assignes)}
        enfants.sort(key=lambda e: ordre.get(e, len(ordre)))
        return Verification(
            etat=EtatVerification.A_VERIFIER,
            id=jeton or nouveau_jeton(),
            enfants=tuple(enfants),
            depuis=depuis,
        )
    if ancienne is not None and ancienne.a_verifier:
        return None
    return ancienne


def gains_de_validation(
    ticket: Ticket,
    *,
    membres: Mapping[str, Membre],
    reglages: Reglages,
    credits: Mapping[tuple[str, str], int],
    par: str | None,
    maintenant: datetime,
    nouvel_id: Callable[[], str],
) -> list[MouvementEtoiles]:
    """Gains d'une validation (lot P3-g, 3.4) : un par enfant encore dû.

    Chaque enfant de l'attente à qui l'étoile est due (``etoile_due``) et
    dont le crédit de la paire est inférieur à 1 gagne une étoile, cause
    ``fait``, horodatée à la validation, avec le parent pour auteur.
    """
    verification = ticket.verification
    if verification is None or not verification.a_verifier:
        return []
    mouvements: list[MouvementEtoiles] = []
    for membre_id in verification.enfants:
        if not etoile_due(ticket, membres.get(membre_id), reglages):
            continue
        if credits.get((ticket.id, membre_id), 0) >= 1:
            continue
        mouvements.append(
            MouvementEtoiles(
                id=nouvel_id(),
                membre=membre_id,
                type=TypeMouvement.GAIN,
                montant=1,
                ticket_id=ticket.id,
                titre=ticket.titre,
                cause=CauseMouvement.FAIT,
                par=par,
                le=maintenant,
            )
        )
    return mouvements


def en_attente(tickets: Iterable[Ticket]) -> dict[str, int]:
    """Étoiles en attente de vérification, par enfant (tickets non archivés)."""
    resultat: dict[str, int] = {}
    for ticket in tickets:
        verification = ticket.verification
        if (
            ticket.archive_le is not None
            or verification is None
            or not verification.a_verifier
        ):
            continue
        for membre_id in verification.enfants:
            resultat[membre_id] = resultat.get(membre_id, 0) + 1
    return resultat


def tickets_a_verifier(tickets: Iterable[Ticket]) -> list[Ticket]:
    """Tickets non archivés qui attendent une vérification, du plus ancien."""
    return sorted(
        (
            t
            for t in tickets
            if t.archive_le is None
            and t.verification is not None
            and t.verification.a_verifier
        ),
        key=_cle_attente,
    )


def _cle_attente(ticket: Ticket) -> tuple[datetime, str]:
    """Ordre de la liste « À vérifier » : début de l'attente, puis id."""
    depuis = ticket.verification.depuis if ticket.verification else None
    return (depuis or ticket.maj_le, ticket.id)
