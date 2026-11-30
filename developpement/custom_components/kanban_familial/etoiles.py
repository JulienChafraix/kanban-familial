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

from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass
from datetime import datetime, time, timedelta
from typing import Any

from .const import CauseMouvement, Nature, Role, Statut, TypeMouvement
from .models import Membre, MouvementEtoiles, Reglages, Ticket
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
class CompteEtoiles:
    """Compte d'un enfant, publié aux clients.

    ``disponible`` et ``reserve`` sont les sommes du journal, gardées telles
    quelles (un fichier modifié à la main peut les rendre négatives) ;
    ``as_dict`` les affiche au plancher de 0. ``semaine_fin`` est le lundi
    suivant, 0 h locale : passé cet instant, le total de la semaine vaut 0.
    ``mouvements`` : ceux de la publication en cours (événements seulement).
    """

    membre_id: str
    disponible: int
    reserve: int
    semaine: int
    semaine_fin: datetime
    mouvements: tuple[MouvementEtoiles, ...] = ()

    def as_dict(self) -> dict[str, Any]:
        """Forme JSON du compte (instantané, réponses et événements)."""
        return {
            "membre_id": self.membre_id,
            "disponible": max(0, self.disponible),
            "reserve": max(0, self.reserve),
            "semaine": self.semaine,
            "semaine_fin": self.semaine_fin.isoformat(),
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
    """Gains et retraits dus à une écriture de ticket (3.1.3).

    Pour chaque enfant assigné avant ou après, on compare l'étoile due avant
    et après :
    - non due -> due, crédit < 1 : gain +1 ;
    - due -> non due, crédit >= 1 : retrait de 1 si le disponible le permet,
      sinon de 0 avec ``plancher`` (le réservé n'est jamais entamé) ;
    - sinon rien (déjà crédité, jamais crédité, ou inchangé).

    ``nouvel_id`` fabrique l'identifiant d'un mouvement. Rien n'est modifié :
    le gestionnaire applique les mouvements renvoyés.
    """
    mouvements: list[MouvementEtoiles] = []
    for membre_id in enfants_concernes(avant, apres, membres):
        membre = membres[membre_id]
        due_avant = etoile_due(avant, membre, reglages)
        due_apres = etoile_due(apres, membre, reglages)
        if due_avant == due_apres:
            continue
        credit = credits.get((apres.id, membre_id), 0)
        if due_apres and credit < 1:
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
    return mouvements
