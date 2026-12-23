"""Droits parents/enfants, vérifiés côté serveur (lot P1-b, carte d14).

Le principe : le panneau masque, l'intégration refuse. Chaque commande
d'écriture résout son acteur (``resoudre_acteur``) puis appelle la
vérification qui la concerne, dans le même tour de boucle que l'écriture.

Module pur : il n'utilise pas ``hass``. De l'utilisateur HA, on ne lit que
``id``, ``is_admin`` et ``system_generated``.

Lot P2-a : les listes ``todo`` appliquent la même matrice
(``resoudre_acteur_action``). Une automatisation agit en système (profil
parent, sans membre). Un appel sans contexte frais (Assist) est « inconnu » :
il ne peut qu'ajouter une idée (Q1 de l'analyse P2-a, confirmé le 30/11/2026).

Lot P3-b : les étoiles ne sont jamais un droit. Ce sont des conséquences,
calculées par le gestionnaire, de gestes déjà contrôlés ici. Seules trois
commandes y touchent : proposer une envie (un enfant), corriger un solde (un
parent) et lire le journal. La boîte à idées fermée (``boite_a_idees`` faux)
coupe les idées et les envies des enfants, de l'écran partagé et d'Assist
(repli Q1 de l'analyse P3-b, à confirmer).

Lot P3-e : les modèles de tâches sont réservés aux parents sur toutes les
voies (WebSocket, action, bouton). Ni un enfant, ni l'écran partagé, ni un
lecteur ne les gèrent, ne les déclenchent ni ne les reçoivent.

Lot P3-h : seuls les parents gèrent les envies proposées. Un enfant reçoit
celles qui le visent, l'écran partagé toutes les actives (comme les étoiles,
3.3.2 de P3-b), un parent toutes, retirées comprises.
"""

from __future__ import annotations

from collections.abc import Callable, Collection as Ensemble, Iterable, Mapping
from dataclasses import dataclass
from enum import StrEnum
from typing import TYPE_CHECKING, Any

from .changements import Origine, ViaAssistant
from .const import (
    ERR_ASSISTANT_COMPTE_REFUSE,
    ERR_ASSISTANT_ETEINT,
    ERR_ASSISTANT_LECTURE_SEULE,
    Nature,
    Role,
    Statut,
)
from .envies_proposees import visible_pour
from .exceptions import ConflitEtat, LimiteEnCours, NonAutorise, RefusAssistant
from .models import EnvieProposee, Membre, Reglages, ReglagesAssistants, Ticket

if TYPE_CHECKING:
    from homeassistant.auth.models import User
    from homeassistant.core import Context

    from .manager import KanbanManager


class Profil(StrEnum):
    """Profil de l'acteur d'une commande."""

    PARENT = "parent"
    ENFANT = "enfant"
    # Écran partagé (tablette) sans enfant choisi.
    ECRAN = "ecran"
    LECTEUR = "lecteur"
    # Lot P2-a : appel d'une entité sans contexte frais (Assist,
    # ``todo/item/move``). Il ne fait qu'ajouter une idée, comme un écran sans
    # enfant choisi (Q1 de P2-a, confirmé le 30/11/2026). Jamais rendu par le WebSocket.
    INCONNU = "inconnu"


# Colonnes dans lesquelles un enfant déplace ses tickets : il ne sort pas un
# ticket de « Idées », ne l'y ramène pas et n'y réordonne rien.
COLONNES_ENFANT = frozenset(
    {Statut.A_FAIRE, Statut.EN_COURS, Statut.EN_ATTENTE, Statut.FAIT}
)
# Statuts dans lesquels un ticket de groupe peut être pris.
STATUTS_PRISE = frozenset({Statut.A_FAIRE, Statut.EN_COURS, Statut.EN_ATTENTE})
# Champs qu'un enfant peut renseigner à la création. Le picto est permis dès
# la création (décision du 28/11/2026) ; la nature jamais (décision du
# 29/11/2026) : elle est forcée à obligatoire (repli Q2 de l'analyse P1-d, à
# confirmer).
CHAMPS_CREATION_ENFANT = frozenset(
    {"titre", "projet", "description", "statut", "assignes", "picto"}
)
# Champs qu'un écran partagé sans enfant choisi peut renseigner (idée).
CHAMPS_CREATION_ECRAN = frozenset({"titre", "projet", "description", "statut", "picto"})

MSG_LECTURE_SEULE = "Lecture seule : votre compte n'est lié à aucun membre."
# Revue P2-a : compte lié à un membre archivé (CL15).
MSG_LECTURE_ARCHIVE = (
    "Lecture seule : votre membre est archivé ; un parent peut le réactiver."
)
MSG_CHOISIR_ENFANT = "Depuis un écran partagé, choisissez d'abord l'enfant (au_nom_de)."
MSG_ADMINISTRATION = "Gestion réservée aux parents."
MSG_AU_NOM_DE = (
    "au_nom_de n'est permis que depuis un écran partagé : personne n'agit au "
    "nom d'un autre en dehors de la tablette."
)
MSG_ASSIST = (
    "Depuis Assist, on ne peut qu'ajouter une idée. Cochez ou retirez depuis "
    "le panneau."
)
MSG_ECRAN_TODO = (
    "Depuis un écran partagé, passez par le panneau et choisissez l'enfant."
)
MSG_MEMBRE_ARCHIVE = "Ce membre est archivé."
MSG_ENFANT_TODO = "Un enfant ne peut que cocher ou décocher ses tickets."
# Lot P3-b.
MSG_BOITE_FERMEE = "La boîte à idées est fermée."
MSG_ETOILES_EN_PAUSE = "Les étoiles sont en pause."
MSG_ENVIE_PARENT = "Une envie se propose par un enfant."
MSG_JOURNAL_ENFANT = "Un enfant ne voit que ses étoiles."
MSG_JOURNAL_LECTEUR = "Les étoiles se lisent par un parent, ou par l'enfant lui-même."
# Lot P3-e.
MSG_MODELE = "Seul un parent peut gérer ou déclencher un modèle de tâche."
# Lot P3-g.
MSG_VERIFIER = "Seul un parent peut vérifier un coup de main."
# Lot P3-h.
MSG_ENVIES_PROPOSEES = "Seul un parent peut gérer les envies proposées."
# Lot P3-p.
MSG_MES_TACHES = "Vos tâches demandent un compte lié à un membre du Kanban."
MSG_REFERENCE = (
    "Une référence demande un compte Home Assistant : une automatisation n'en a pas."
)


@dataclass(frozen=True, slots=True, kw_only=True)
class Acteur:
    """Qui fait la commande, recalculé à chaque commande (aucun cache)."""

    profil: Profil
    membre: Membre | None
    # None pour l'acteur système (automatisation) et l'acteur inconnu (P2-a).
    utilisateur_id: str | None
    ecran_partage: bool
    # user.is_admin, sauf pour un écran partagé ou un utilisateur système.
    # Information seulement : depuis la décision Q1 du 28/11/2026, il ne
    # donne aucun droit (un admin non lié est un parent par son profil).
    admin_ha: bool
    # Lot P2-a : action lancée sans utilisateur (automatisation, script) ;
    # profil parent, sans membre, comme le demande le brief.
    systeme: bool = False
    # Revue P2-a : lecteur parce que son compte est lié à un membre archivé
    # (CL15) ; ``membre`` reste None, seul le message change.
    membre_archive: bool = False

    @property
    def administration(self) -> bool:
        """Gestion des membres, groupes, projets et réglages permise.

        Tout parent, administrateur HA ou non (décision Q1 du 28/11/2026).
        """
        return self.profil is Profil.PARENT

    @property
    def membre_id(self) -> str | None:
        """Identifiant du membre de l'acteur, s'il en a un."""
        return None if self.membre is None else self.membre.id

    def origine(
        self,
        contexte: Context | None = None,
        *,
        mode_enfants: bool = False,
        assistant: ViaAssistant | None = None,
    ) -> Origine:
        """Origine publiée avec les changements de la commande.

        `mode_enfants` (lot P3-g) : le geste vient d'une vue enfants du
        panneau ; il ne change aucun droit. `assistant` (lot P3-n) : le geste
        vient d'un assistant (événements ``via_assistant``) ; il ne change
        aucun droit non plus.
        """
        return Origine(
            utilisateur_id=self.utilisateur_id,
            membre_id=self.membre_id,
            ecran_partage=self.ecran_partage,
            contexte=contexte,
            profil=self.profil.value,
            systeme=self.systeme,
            mode_enfants=mode_enfants,
            assistant=assistant,
        )

    def moi(self) -> dict[str, Any]:
        """Champ ``moi`` de la lecture du tableau."""
        return {
            "profil": self.profil.value,
            "membre_id": self.membre_id,
            "ecran_partage": self.ecran_partage,
            "administration": self.administration,
            "membre_archive": self.membre_archive,
        }


def acteur_systeme() -> Acteur:
    """Acteur d'une action sans utilisateur (automatisation) : un parent."""
    return Acteur(
        profil=Profil.PARENT,
        membre=None,
        utilisateur_id=None,
        ecran_partage=False,
        admin_ha=False,
        systeme=True,
    )


def acteur_inconnu() -> Acteur:
    """Acteur d'un appel sans contexte frais (Assist) : idées seulement."""
    return Acteur(
        profil=Profil.INCONNU,
        membre=None,
        utilisateur_id=None,
        ecran_partage=False,
        admin_ha=False,
    )


def resoudre_acteur_action(
    manager: KanbanManager,
    ecrans_partages: Ensemble[str],
    contexte: Context | None,
    user: User | None,
) -> Acteur:
    """Acteur d'une action ``todo`` (tableau 3.2 de l'analyse P2-a).

    - aucun contexte frais (Assist, ``todo/item/move``) : inconnu ;
    - contexte sans utilisateur (automatisation, script) : système ;
    - utilisateur introuvable (compte supprimé entre-temps) : lecteur ;
    - sinon ``resoudre_acteur`` sans ``au_nom_de`` : le Supervisor (et donc les
      modules complémentaires) ne fait que lire (Q2 de P2-a, confirmé le 30/11/2026),
      un écran partagé n'a pas d'enfant choisi.
    """
    if contexte is None:
        return acteur_inconnu()
    if contexte.user_id is None:
        return acteur_systeme()
    if user is None:
        return Acteur(
            profil=Profil.LECTEUR,
            membre=None,
            utilisateur_id=contexte.user_id,
            ecran_partage=False,
            admin_ha=False,
        )
    return resoudre_acteur(manager, ecrans_partages, user, None)


def resoudre_acteur(
    manager: KanbanManager,
    ecrans_partages: Ensemble[str],
    user: User,
    au_nom_de: str | None,
) -> Acteur:
    """Calcule l'acteur d'une commande (tableau 3.1 de l'analyse P1-b).

    Lève ``NonAutorise`` (``au_nom_de`` interdit ou membre non enfant) ou
    ``ElementIntrouvable`` (``au_nom_de`` inconnu).
    """

    def acteur(
        profil: Profil,
        membre: Membre | None = None,
        *,
        ecran: bool = False,
        admin: bool = False,
        archive: bool = False,
    ) -> Acteur:
        return Acteur(
            profil=profil,
            membre=membre,
            utilisateur_id=user.id,
            ecran_partage=ecran,
            admin_ha=admin,
            membre_archive=archive,
        )

    # 1. Utilisateur système (Supervisor...) : lecture seule en P1-b, même
    #    s'il est dans le groupe admin. Les appels système sont pour P2.
    if user.system_generated:
        if au_nom_de is not None:
            raise NonAutorise(MSG_AU_NOM_DE)
        return acteur(Profil.LECTEUR)

    # 2. Compte lié à un membre archivé (P2-a, CL15) : lecture seule, quel que
    #    soit le rôle du membre, même pour un administrateur HA ou un écran
    #    partagé. Il retrouve son rôle à la réactivation du membre.
    membre = manager.membre_par_utilisateur(user.id)
    if membre is not None and membre.archive:
        if au_nom_de is not None:
            raise NonAutorise(MSG_AU_NOM_DE)
        return acteur(Profil.LECTEUR, admin=user.is_admin, archive=True)

    # 3. Écran partagé : il reste un écran même s'il est lié à un membre ou
    #    administrateur ; il agit au nom de l'enfant choisi.
    if user.id in ecrans_partages:
        if au_nom_de is None:
            return acteur(Profil.ECRAN, ecran=True)
        membre = manager.membre(au_nom_de)
        if membre.archive:
            raise NonAutorise(MSG_MEMBRE_ARCHIVE)
        if membre.role != Role.ENFANT:
            raise NonAutorise(
                "Depuis un écran partagé, on n'agit qu'au nom d'un enfant."
            )
        return acteur(Profil.ENFANT, membre, ecran=True)

    if au_nom_de is not None:
        raise NonAutorise(MSG_AU_NOM_DE)

    # 4. Compte lié à un membre actif : le rôle vient du membre, même pour un
    #    admin.
    if membre is not None:
        profil = Profil.PARENT if membre.role == Role.PARENT else Profil.ENFANT
        return acteur(profil, membre, admin=user.is_admin)

    # 5. Administrateur HA non lié : parent, sans membre.
    if user.is_admin:
        return acteur(Profil.PARENT, admin=True)

    # 6. Tout autre compte : lecture seule.
    return acteur(Profil.LECTEUR)


def est_son_ticket(acteur: Acteur, ticket: Ticket) -> bool:
    """Ticket non archivé dont le membre de l'acteur fait partie des assignés."""
    return (
        acteur.membre is not None
        and ticket.archive_le is None
        and acteur.membre.id in ticket.assignes
    )


def message_lecteur(acteur: Acteur) -> str:
    """Refus d'un lecteur : compte non lié, ou lié à un membre archivé."""
    return MSG_LECTURE_ARCHIVE if acteur.membre_archive else MSG_LECTURE_SEULE


def exiger_ecriture(acteur: Acteur) -> None:
    """Refuse toute écriture à un lecteur."""
    if acteur.profil is Profil.LECTEUR:
        raise NonAutorise(message_lecteur(acteur))


def verifier_creation(
    acteur: Acteur, reglages: Reglages, champs: Mapping[str, Any]
) -> dict[str, Any]:
    """Contrôle une création de ticket ; renvoie les champs à transmettre.

    Le statut d'un enfant ou d'un écran est ajusté (forcé à ``idee`` quand la
    création directe est désactivée), et ``cree_par`` est toujours calculé à
    partir de l'acteur. La nature d'un ticket créé par un enfant ou un écran
    est forcée à ``obligatoire`` : aucun parent ne l'a choisie (CL3 de
    P1-d) ; elle prendra celle du projet quand un parent le sortira de
    « Idées ».

    Lot P3-b : boîte à idées fermée, une création d'un enfant, d'un écran
    partagé ou d'Assist qui finirait en « Idées » est refusée
    (``ConflitEtat``) ; la création directe d'un enfant (option activée)
    reste permise. Les parents et les automatisations ne sont pas concernés.
    """
    exiger_ecriture(acteur)
    resultat = dict(champs)

    if acteur.profil is Profil.PARENT:
        resultat["cree_par"] = acteur.membre_id
        # P2-b : une création sans utilisateur est marquée « créée par une
        # automatisation » (cree_par reste nul).
        if acteur.systeme:
            resultat["cree_par_systeme"] = True
        return resultat

    statut = champs.get("statut")
    if acteur.profil in (Profil.ECRAN, Profil.INCONNU):
        # P2-a : l'acteur inconnu (Assist) suit la branche de l'écran.
        for champ in champs:
            if champ not in CHAMPS_CREATION_ECRAN:
                if acteur.profil is Profil.INCONNU:
                    raise NonAutorise(
                        f"Depuis Assist, le champ {champ} n'est pas permis : "
                        "on ne propose que des idées."
                    )
                raise NonAutorise(
                    f"Depuis un écran partagé sans enfant choisi, le champ {champ} "
                    "n'est pas permis : choisissez d'abord l'enfant (au_nom_de)."
                )
        if statut not in (None, Statut.IDEE, Statut.A_FAIRE):
            raise NonAutorise(
                "Depuis un écran partagé sans enfant choisi, on ne propose que "
                "des idées : choisissez d'abord l'enfant (au_nom_de)."
            )
        if not reglages.boite_a_idees:
            raise ConflitEtat(MSG_BOITE_FERMEE)
        resultat["statut"] = Statut.IDEE.value
        resultat["cree_par"] = None
        resultat["nature"] = Nature.OBLIGATOIRE.value
        return resultat

    # Enfant (compte lié, ou écran partagé avec au_nom_de).
    assert acteur.membre is not None
    for champ in champs:
        if champ not in CHAMPS_CREATION_ENFANT:
            raise NonAutorise(f"Un enfant ne peut pas renseigner le champ {champ}.")
    if statut not in (None, Statut.IDEE, Statut.A_FAIRE):
        raise NonAutorise(
            "Un enfant ne crée un ticket qu'en idée ou, si c'est permis, à faire."
        )
    assignes = list(champs.get("assignes") or [])
    if assignes not in ([], [acteur.membre.id]):
        raise NonAutorise("Un enfant ne peut assigner un ticket qu'à lui-même.")
    direct = reglages.enfants_creent_directement and statut in (None, Statut.A_FAIRE)
    if not direct and not reglages.boite_a_idees:
        raise ConflitEtat(MSG_BOITE_FERMEE)
    resultat["statut"] = (Statut.A_FAIRE if direct else Statut.IDEE).value
    resultat["cree_par"] = acteur.membre.id
    resultat["nature"] = Nature.OBLIGATOIRE.value
    return resultat


def _refuser_non_parent(acteur: Acteur, message_enfant: str) -> None:
    if acteur.profil is Profil.PARENT:
        return
    if acteur.profil is Profil.LECTEUR:
        raise NonAutorise(message_lecteur(acteur))
    if acteur.profil is Profil.INCONNU:
        raise NonAutorise(MSG_ASSIST)
    if acteur.profil is Profil.ECRAN:
        raise NonAutorise(MSG_CHOISIR_ENFANT)
    raise NonAutorise(message_enfant)


def verifier_deplacement(
    acteur: Acteur, ticket: Ticket, statut: Statut, attente_fournie: bool
) -> None:
    """Contrôle un déplacement (statut, ordre, motif d'attente).

    Un parent déplace tout ticket. Un enfant ne déplace que son ticket, entre
    « À faire », « En cours », « En attente » et « Fait », et ne donne un motif
    qu'en faisant entrer le ticket en attente.
    """
    if acteur.profil is not Profil.ENFANT:
        _refuser_non_parent(acteur, "")
        return
    if not est_son_ticket(acteur, ticket):
        raise NonAutorise("Un enfant ne peut déplacer que ses propres tickets.")
    if ticket.statut not in COLONNES_ENFANT or statut not in COLONNES_ENFANT:
        raise NonAutorise(
            "Seul un parent peut sortir un ticket des idées ou l'y ramener."
        )
    if attente_fournie and not (
        statut == Statut.EN_ATTENTE and ticket.statut != Statut.EN_ATTENTE
    ):
        raise NonAutorise(
            "Un enfant ne donne un motif d'attente qu'en mettant le ticket en "
            "attente ; le changer ensuite revient à modifier le ticket."
        )


def verifier_prise(
    acteur: Acteur, ticket: Ticket, membres_du_groupe: Iterable[str]
) -> None:
    """Contrôle « Je m'en occupe » sur un ticket de groupe."""
    if acteur.profil is Profil.LECTEUR:
        raise NonAutorise(message_lecteur(acteur))
    if acteur.profil is Profil.INCONNU:
        raise NonAutorise(MSG_ASSIST)
    if acteur.profil is Profil.ECRAN:
        raise NonAutorise(MSG_CHOISIR_ENFANT)
    if acteur.membre is None:
        raise NonAutorise(
            "Prendre un ticket demande un compte lié à un membre : aucun membre lié."
        )
    if ticket.archive_le is not None:
        raise ConflitEtat("Ce ticket est archivé.")
    if ticket.groupe is None:
        raise ConflitEtat("Ce ticket n'est pas un ticket de groupe.")
    if acteur.membre.id not in set(membres_du_groupe):
        raise NonAutorise("Vous ne faites pas partie du groupe de ce ticket.")
    if ticket.assignes:
        raise ConflitEtat("Ce ticket a déjà été pris.")
    if ticket.statut not in STATUTS_PRISE:
        raise ConflitEtat(
            "Seul un ticket à faire, en cours ou en attente peut être pris."
        )


def verifier_rendu(acteur: Acteur, ticket: Ticket) -> None:
    """Contrôle « Je le rends » : rendre au groupe un ticket pris soi-même.

    Décision Q2 du 28/11/2026. Le membre de l'acteur (enfant, ou parent par
    symétrie avec la prise) doit avoir pris ce ticket de groupe lui-même par
    ``ticket/prendre``, en être le seul assigné, et le ticket doit être
    encore à faire. Codes : ``unauthorized`` quand il s'agit de qui agit,
    ``conflict`` quand il s'agit de l'état du ticket (comme pour la prise).
    """
    if acteur.profil is Profil.LECTEUR:
        raise NonAutorise(message_lecteur(acteur))
    if acteur.profil is Profil.INCONNU:
        raise NonAutorise(MSG_ASSIST)
    if acteur.profil is Profil.ECRAN:
        raise NonAutorise(MSG_CHOISIR_ENFANT)
    if acteur.membre is None:
        raise NonAutorise(
            "Rendre un ticket demande un compte lié à un membre : aucun membre lié."
        )
    if ticket.archive_le is not None:
        raise ConflitEtat("Ce ticket est archivé.")
    if ticket.groupe is None:
        raise ConflitEtat("Ce ticket n'est pas un ticket de groupe.")
    if not ticket.assignes:
        raise ConflitEtat("Ce ticket n'a été pris par personne.")
    if ticket.pris_par != acteur.membre.id:
        raise NonAutorise(
            "Vous ne pouvez rendre qu'un ticket que vous avez pris vous-même "
            "(« C'est moi ») ; un parent peut le réassigner."
        )
    if ticket.assignes != (acteur.membre.id,):
        raise ConflitEtat("D'autres membres sont assignés à ce ticket.")
    if ticket.statut != Statut.A_FAIRE:
        raise ConflitEtat(
            "Seul un ticket encore à faire peut être rendu : il est déjà commencé."
        )


def verifier_limite_en_cours(
    acteur: Acteur,
    reglages: Reglages,
    ticket: Ticket,
    statut: Statut,
    assignes: Iterable[str],
    tickets_actifs: Iterable[Ticket],
    membres: Mapping[str, Membre],
) -> None:
    """Limite d'en-cours des enfants (décision Q3 du 28/11/2026).

    ``ticket`` est l'état actuel ; ``statut`` et ``assignes`` ceux qu'il
    aurait après la commande. Seul un acteur enfant est contrôlé : un parent
    n'a pas de limite et peut en faire dépasser une à un enfant.

    Un enfant **entre** dans ce ticket en cours s'il en sera assigné avec le
    statut ``en_cours`` sans l'être déjà (ticket déjà en cours et déjà
    assigné : un réordonnancement ne compte pas). Pour chaque enfant assigné
    qui entre, l'acteur ou un autre, on compte ses autres tickets en cours non
    archivés ; s'il en a déjà ``limite_en_cours``, la commande est refusée
    (``LimiteEnCours``). Un ticket à plusieurs assignés compte pour chacun.
    """
    if acteur.profil is not Profil.ENFANT or not reglages.limite_en_cours_active:
        return
    if statut != Statut.EN_COURS:
        return
    deja = set(ticket.assignes) if ticket.statut == Statut.EN_COURS else set()
    tickets = [t for t in tickets_actifs if t.id != ticket.id and t.archive_le is None]
    limite = reglages.limite_en_cours
    for membre_id in dict.fromkeys(assignes):
        membre = membres.get(membre_id)
        if membre is None or membre.role != Role.ENFANT or membre_id in deja:
            continue
        en_cours = sum(
            1
            for t in tickets
            if t.statut == Statut.EN_COURS and membre_id in t.assignes
        )
        if en_cours >= limite:
            maximum = f"{limite} ticket{'s' if limite > 1 else ''} en cours au maximum"
            if acteur.membre_id == membre_id:
                raise LimiteEnCours(f"Limite atteinte : {maximum}.")
            raise LimiteEnCours(f"Limite atteinte pour {membre.prenom} : {maximum}.")


_MESSAGES_PARENT = {
    "modifier": "Seul un parent peut modifier un ticket.",
    "assigner": "Seul un parent peut assigner un ticket.",
    "valider": "Seul un parent peut valider une idée.",
    "ecarter": "Seul un parent peut écarter une idée.",
    "archiver": "Seul un parent peut archiver un ticket.",
    "supprimer": "Seul un parent peut supprimer un ticket.",
    # Lot P3-a : créer, modifier, arrêter, reprendre ou supprimer une règle.
    "recurrence": "Seul un parent peut gérer une tâche récurrente.",
    # Lot P3-b : corriger le solde d'étoiles d'un enfant.
    "etoiles": "Seul un parent peut corriger les étoiles.",
    # Lot P3-g : valider ou refuser un coup de main à vérifier.
    "verifier": MSG_VERIFIER,
}


def verifier_parent(acteur: Acteur, action: str) -> None:
    """Action réservée aux parents (modifier, assigner, valider, écarter...)."""
    _refuser_non_parent(
        acteur, _MESSAGES_PARENT.get(action, "Action réservée aux parents.")
    )


def verifier_administration(acteur: Acteur) -> None:
    """Gestion des membres, groupes, projets et réglages : tout parent.

    Parent lié, administrateur HA ou non, ou administrateur HA non lié
    (décision Q1 du 28/11/2026). Enfant, écran et lecteur sont refusés.

    Un écran sans enfant choisi reçoit, comme pour toute autre écriture, le
    message « choisissez d'abord l'enfant » (CL9, E7), même si l'enfant
    n'aurait pas ce droit non plus.
    """
    if acteur.profil is Profil.LECTEUR:
        raise NonAutorise(message_lecteur(acteur))
    if acteur.profil is Profil.INCONNU:
        raise NonAutorise(MSG_ASSIST)
    if acteur.profil is Profil.ECRAN:
        raise NonAutorise(MSG_CHOISIR_ENFANT)
    if not acteur.administration:
        raise NonAutorise(MSG_ADMINISTRATION)


def verifier_membre_cible(
    acteur: Acteur, membre_id: str, changements: Mapping[str, Any] | None
) -> None:
    """CL19 : ne pas se rétrograder en enfant ni supprimer son propre membre.

    Ni délier son propre membre de son compte, ni le lier à un autre compte :
    depuis la décision Q1, un parent non administrateur gère les membres, et
    il deviendrait lecteur en se déliant. ``changements`` vaut None pour une
    suppression.
    """
    if acteur.membre_id != membre_id:
        return
    if changements is None:
        raise NonAutorise("Vous ne pouvez pas supprimer votre propre membre.")
    if changements.get("role") == Role.ENFANT:
        raise NonAutorise("Vous ne pouvez pas passer votre propre membre en enfant.")
    if (
        "utilisateur_id" in changements
        and changements["utilisateur_id"] != acteur.utilisateur_id
    ):
        raise NonAutorise(
            "Vous ne pouvez pas délier votre propre membre de votre compte."
        )


def verifier_liaison(
    acteur: Acteur, role: Role | str, utilisateur_id: str | None
) -> None:
    """CL19 étendu : ne pas lier son propre compte HA à un membre enfant.

    ``role`` et ``utilisateur_id`` sont ceux du membre **après** la création
    ou la modification. Sans cette règle, un administrateur non lié (parent,
    avec gestion) perdrait ses droits en se liant à un enfant (CL4).
    """
    # L'acteur système (P2-a) n'a pas de compte : rien à comparer.
    if (
        acteur.utilisateur_id is not None
        and utilisateur_id == acteur.utilisateur_id
        and role == Role.ENFANT
    ):
        raise NonAutorise(
            "Vous ne pouvez pas lier votre propre compte à un membre enfant."
        )


def verifier_archivage_membre(acteur: Acteur, membre_id: str) -> None:
    """Lot P2-a : on n'archive pas son propre membre (miroir de CL19).

    Celui qui agit deviendrait lecteur s'il n'est pas administrateur.
    """
    if acteur.membre_id == membre_id:
        raise NonAutorise("Vous ne pouvez pas archiver votre propre membre.")


def verifier_maj_todo(
    acteur: Acteur, ticket: Ticket, champs_changes: Ensemble[str], statut: Statut
) -> None:
    """Mise à jour d'un élément ``todo`` (lot P2-a, 3.3).

    ``champs_changes`` : les champs du ticket que la mise à jour change ;
    ``statut`` : le statut après la mise à jour. Un parent (lié, admin non lié
    ou système) change tout. Un enfant lié ne fait que cocher ou décocher son
    propre ticket ; une mise à jour qui mêle le statut et un autre champ est
    refusée en entier. L'écran partagé (pas d'enfant choisi), l'acteur
    inconnu et le lecteur sont refusés.
    """
    if acteur.profil is Profil.PARENT:
        return
    if acteur.profil is Profil.ENFANT:
        if set(champs_changes) - {"statut"}:
            raise NonAutorise(MSG_ENFANT_TODO)
        verifier_deplacement(acteur, ticket, statut, False)
        return
    if acteur.profil is Profil.ECRAN:
        raise NonAutorise(MSG_ECRAN_TODO)
    _refuser_non_parent(acteur, MSG_ENFANT_TODO)


def refuser_ecran_hors_panneau(acteur: Acteur) -> None:
    """Lot P2-b : un écran partagé n'agit hors du panneau que pour une idée.

    Appelée par ``move_ticket``, ``assign_ticket`` et ``archive_done`` avant
    les autres contrôles : sur la tablette, l'enfant se choisit dans le
    panneau.
    """
    if acteur.profil is Profil.ECRAN:
        raise NonAutorise(MSG_ECRAN_TODO)


def verifier_mes_taches(acteur: Acteur) -> Membre:
    """Lot P3-p : le membre dont ``mes_taches`` rend les tâches.

    Parent ou enfant dont le compte est lié à un membre actif. Refusés : un
    lecteur (compte non lié, membre archivé, Supervisor), un écran partagé
    même lié à un membre, et tout acteur sans membre (automatisation,
    administrateur non lié).
    """
    if acteur.profil is Profil.LECTEUR:
        raise NonAutorise(message_lecteur(acteur))
    if acteur.ecran_partage:
        raise NonAutorise(MSG_ECRAN_TODO)
    if acteur.membre is None:
        raise NonAutorise(MSG_MES_TACHES)
    return acteur.membre


def verifier_reference(acteur: Acteur) -> str:
    """Lot P3-p : le compte HA auquel appartient une référence d'appel.

    À appeler après ``verifier_creation`` : les droits passent avant la
    recherche, pour ne pas dire à un lecteur qu'une référence existe.
    """
    exiger_ecriture(acteur)
    if acteur.systeme or acteur.utilisateur_id is None:
        raise NonAutorise(MSG_REFERENCE)
    return acteur.utilisateur_id


def verifier_retrait_todo(acteur: Acteur) -> None:
    """Retirer un élément ``todo`` archive le ticket : parents seulement."""
    if acteur.profil is Profil.ECRAN:
        raise NonAutorise(MSG_ECRAN_TODO)
    verifier_parent(acteur, "archiver")


# ---------------------------------------------------------------------------
# Étoiles et envies (lot P3-b)
# ---------------------------------------------------------------------------


def verifier_envie(acteur: Acteur, reglages: Reglages) -> None:
    """``envie/proposer`` : un enfant (compte lié, ou tablette avec un enfant).

    Un parent ne propose pas d'envie (conception, section 8). Puis, une fois
    les droits passés : étoiles actives et boîte à idées ouverte
    (``ConflitEtat``).
    """
    if acteur.profil is not Profil.ENFANT:
        _refuser_non_parent(acteur, "")
        raise NonAutorise(MSG_ENVIE_PARENT)
    if not reglages.etoiles_actives:
        raise ConflitEtat(MSG_ETOILES_EN_PAUSE)
    if not reglages.boite_a_idees:
        raise ConflitEtat(MSG_BOITE_FERMEE)


def verifier_envies_proposees(acteur: Acteur) -> None:
    """Gestion des envies proposées (lot P3-h) : parents seulement.

    Parent lié, administrateur HA non lié ou acteur système. Un lecteur
    reçoit son message habituel, Assist le sien ; un enfant et l'écran
    partagé, avec ou sans enfant choisi, le même refus (choisir un enfant
    sur la tablette ne donnerait pas le droit : le message ne le suggère
    pas).
    """
    if acteur.profil is Profil.PARENT:
        return
    if acteur.profil is Profil.LECTEUR:
        raise NonAutorise(message_lecteur(acteur))
    if acteur.profil is Profil.INCONNU:
        raise NonAutorise(MSG_ASSIST)
    raise NonAutorise(MSG_ENVIES_PROPOSEES)


def _toutes(_envie: EnvieProposee) -> bool:
    return True


def _actives(envie: EnvieProposee) -> bool:
    return not envie.archive


def _aucune(_envie: EnvieProposee) -> bool:
    return False


def envies_proposees_visibles(acteur: Acteur) -> Callable[[EnvieProposee], bool]:
    """Envies proposées qu'un client reçoit (instantané et événements, P3-h).

    Un parent : toutes, retirées comprises (Paramètres, « Annuler »).
    L'écran partagé, avec ou sans enfant choisi : toutes les actives (le
    panneau ne montre que celles de l'enfant choisi). Un enfant au compte
    lié : les actives qui le visent. Un lecteur, Assist : aucune.
    """
    if acteur.profil is Profil.PARENT:
        return _toutes
    if acteur.ecran_partage:
        return _actives
    if acteur.profil is Profil.ENFANT and acteur.membre is not None:
        enfant_id = acteur.membre.id
        return lambda envie: visible_pour(envie, enfant_id)
    return _aucune


def verifier_correction(acteur: Acteur) -> None:
    """``etoiles/corriger`` : parents seulement (lié, admin non lié)."""
    verifier_parent(acteur, "etoiles")


def verifier_journal(acteur: Acteur, membre_id: str | None) -> str | None:
    """``etoiles/journal`` : renvoie le membre à lire (None : tous les visibles).

    Un parent lit tout ; un enfant (compte lié, ou tablette avec un enfant
    choisi) ne lit que le sien ; l'écran sans enfant choisi, le lecteur et
    Assist sont refusés.
    """
    if acteur.profil is Profil.PARENT:
        return membre_id
    if acteur.profil is Profil.ENFANT:
        assert acteur.membre is not None
        if membre_id is not None and membre_id != acteur.membre.id:
            raise NonAutorise(MSG_JOURNAL_ENFANT)
        return acteur.membre.id
    if acteur.profil is Profil.ECRAN:
        raise NonAutorise(MSG_CHOISIR_ENFANT)
    if acteur.profil is Profil.INCONNU:
        raise NonAutorise(MSG_ASSIST)
    raise NonAutorise(MSG_JOURNAL_LECTEUR)


def etoiles_visibles(acteur: Acteur) -> frozenset[str] | None:
    """Comptes d'étoiles qu'un client reçoit (instantané et événements).

    None : tous. Un parent et l'écran partagé voient tous les enfants : sur
    la tablette, choisir un avatar n'est pas une authentification, filtrer
    n'y protégerait rien (3.3.2) ; le panneau n'affiche que l'enfant choisi.
    Un enfant au compte lié ne reçoit que le sien ; un lecteur, aucun.
    """
    if acteur.profil is Profil.PARENT or acteur.ecran_partage:
        return None
    if acteur.profil is Profil.ENFANT and acteur.membre is not None:
        return frozenset({acteur.membre.id})
    return frozenset()


# ---------------------------------------------------------------------------
# Modèles de tâches (lot P3-e)
# ---------------------------------------------------------------------------


def verifier_modele(acteur: Acteur) -> None:
    """Modèles de tâches : parents seulement (lié, admin non lié, système).

    Un enfant, l'écran partagé (avec ou sans enfant choisi) et Assist sans
    contexte sont refusés ; un lecteur reçoit son message habituel. Choisir
    un enfant sur la tablette ne donnerait pas le droit : le message ne le
    suggère pas.
    """
    if acteur.profil is Profil.PARENT:
        return
    if acteur.profil is Profil.LECTEUR:
        raise NonAutorise(message_lecteur(acteur))
    raise NonAutorise(MSG_MODELE)


def limites_envies_visibles(acteur: Acteur) -> bool:
    """Le réglage propre d'un enfant (``limite_envies_jour`` d'un membre, lot
    P3-k) n'est envoyé qu'aux parents ; les autres ne voient que la limite
    effective, dans les comptes d'étoiles qu'ils reçoivent déjà."""
    return acteur.profil is Profil.PARENT


def modeles_visibles(acteur: Acteur) -> bool:
    """Les modèles ne sont envoyés qu'aux parents (ni enfant, ni écran, ni lecteur)."""
    return acteur.profil is Profil.PARENT


# ---------------------------------------------------------------------------
# Coups de main à vérifier (lot P3-g)
# ---------------------------------------------------------------------------


def verifier_verification(acteur: Acteur) -> None:
    """Valider ou refuser un coup de main : parents seulement, sur toute voie.

    Parent lié, administrateur HA non lié, automatisation (acteur système).
    Refusés : enfant lié, tablette (avec ou sans enfant choisi : choisir un
    enfant ne donnerait pas le droit, le message ne le suggère pas, comme
    pour les modèles), lecteur ou membre archivé (message du lecteur),
    Assist.
    """
    if acteur.profil is Profil.PARENT:
        return
    if acteur.profil is Profil.LECTEUR:
        raise NonAutorise(message_lecteur(acteur))
    if acteur.profil is Profil.INCONNU:
        raise NonAutorise(MSG_ASSIST)
    raise NonAutorise(MSG_VERIFIER)


def geste_parent(origine: Origine | None) -> bool:
    """Le geste vaut-il celui d'un parent (lot P3-g, 3.3) ?

    Vrai pour une écriture interne (``origine`` None) et pour un profil
    parent hors mode enfants : parent lié, administrateur HA non lié,
    automatisation. Tout le reste (enfant lié, tablette, lecteur, Assist,
    parent en mode enfants) est un geste d'enfant : l'étoile d'un enfant
    soumis attend alors la vérification.
    """
    return origine is None or (
        origine.profil == Profil.PARENT.value and not origine.mode_enfants
    )


# ---------------------------------------------------------------------------
# Assistants IA (lot P3-n)
# ---------------------------------------------------------------------------

MSG_ASSISTANT_ETEINT = "Les assistants sont coupés dans le Kanban."
MSG_ASSISTANT_COMPTE = "Les assistants ne sont pas autorisés pour votre compte."
MSG_ASSISTANT_LECTURE = "Le Kanban n'autorise que la lecture aux assistants."


@dataclass(frozen=True, slots=True, kw_only=True)
class Candidat:
    """Compte HA qui peut être coché dans « Qui peut s'en servir »."""

    utilisateur_id: str
    nom: str
    admin: bool
    # Membre parent lié ; None : administrateur non lié (parent sans membre).
    membre_id: str | None

    def as_dict(self) -> dict[str, Any]:
        """Forme de la commande ``assistants/etat``."""
        return {
            "id": self.utilisateur_id,
            "nom": self.nom,
            "admin": self.admin,
            "membre_id": self.membre_id,
        }


def comptes_candidats(
    manager: KanbanManager,
    ecrans_partages: Ensemble[str],
    utilisateurs: Iterable[User],
) -> list[Candidat]:
    """Comptes HA proposés aux assistants (repli Q2 de P3-n, 4.3).

    Ceux qui agiraient en parent : un compte lié à un parent actif, ou un
    administrateur non lié (parent sans membre). Jamais : un compte système,
    inactif, d'écran partagé, lié à un enfant ou à un membre archivé. L'ordre
    est celui des membres, puis des administrateurs non liés par nom.
    """
    parents: list[Candidat] = []
    admins: list[Candidat] = []
    rang = {m.id: i for i, m in enumerate(manager.membres())}
    for user in utilisateurs:
        if user.system_generated or not user.is_active or user.id in ecrans_partages:
            continue
        membre = manager.membre_par_utilisateur(user.id)
        if membre is None:
            if user.is_admin:
                admins.append(
                    Candidat(
                        utilisateur_id=user.id,
                        nom=user.name or "",
                        admin=True,
                        membre_id=None,
                    )
                )
            continue
        if membre.archive or membre.role != Role.PARENT:
            continue
        parents.append(
            Candidat(
                utilisateur_id=user.id,
                nom=user.name or "",
                admin=user.is_admin,
                membre_id=membre.id,
            )
        )
    parents.sort(key=lambda c: rang.get(c.membre_id or "", 0))
    admins.sort(key=lambda c: (c.nom.casefold(), c.utilisateur_id))
    return parents + admins


def verifier_assistant(
    acteur: Acteur, reglages: ReglagesAssistants, *, ecriture: bool
) -> None:
    """Contrôle d'un geste d'assistant, avant les contrôles du geste lui-même.

    Dans l'ordre : réglage éteint (``assistant_eteint``) ; acteur inconnu
    (satellite sans compte, repli Q8) : seule l'idée passe, et seulement en
    « Lire et agir » ; un compte qui n'est pas un parent coché
    (``assistant_compte_refuse``) ; un geste d'écriture en « Lire seulement »
    (``assistant_lecture_seule``). Ensuite, le geste suit les contrôles de
    ``droits.py``, comme le panneau.
    """
    if not reglages.actif:
        raise RefusAssistant(ERR_ASSISTANT_ETEINT, MSG_ASSISTANT_ETEINT)
    if acteur.profil is Profil.INCONNU:
        if not ecriture:
            raise RefusAssistant(ERR_ASSISTANT_COMPTE_REFUSE, MSG_ASSISTANT_COMPTE)
    elif (
        acteur.profil is not Profil.PARENT
        or acteur.utilisateur_id is None
        or acteur.utilisateur_id not in reglages.comptes
    ):
        raise RefusAssistant(ERR_ASSISTANT_COMPTE_REFUSE, MSG_ASSISTANT_COMPTE)
    if ecriture and not reglages.ecriture:
        raise RefusAssistant(ERR_ASSISTANT_LECTURE_SEULE, MSG_ASSISTANT_LECTURE)
