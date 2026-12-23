"""Gestionnaire des données du Kanban familial.

C'est l'API Python interne qu'appellent l'API WebSocket (d03) et
qu'appelleront les actions (P2). Chaque écriture :
1. valide tout (types, règles croisées, références entre collections, version
   attendue d'un ticket) ;
2. applique le changement en mémoire ;
3. publie le lot de changements (``_publier``, point unique de publication) ;
4. réécrit le fichier de stockage.

**Invariant de concurrence.** Aucun ``await`` ne sépare le premier contrôle de
l'application en mémoire et de ``_publier`` : la seule attente est
``await self._async_sauver()``, à la fin. Une erreur laisse donc l'état
intact, deux commandes concurrentes ne peuvent pas s'entrelacer, et l'ordre des
publications est celui des applications (les versions croissent toujours).
L'API WebSocket contrôle les droits dans le même tour de boucle, juste avant
d'appeler ces méthodes.

Les objets renvoyés sont immuables (dataclasses gelées) : on les modifie en
passant par les méthodes ``async_modifier_*``.

Lot P3-b : les étoiles sont des **conséquences** des écritures de ticket,
calculées ici dans la même écriture et la même publication (changements
``etoiles`` en fin de lot, après les tickets et la règle). Aucune méthode ne
pose un mouvement à la demande d'un client, sauf la correction d'un parent
(``async_corriger_etoiles``).
"""

from __future__ import annotations

import asyncio
from collections.abc import Callable, Iterable, Mapping
import contextlib
import dataclasses
from datetime import UTC, date, datetime, timedelta
import logging
from typing import Any, Protocol
import uuid

from homeassistant.core import HomeAssistant, callback
from homeassistant.util import dt as dt_util, slugify

from . import (
    envies_proposees as calcul_envies,
    etoiles as calcul_etoiles,
    modeles as calcul_modeles,
    recurrence as moteur,
)
from .changements import (
    Action,
    Changement,
    Collection,
    EtapeVerif,
    Origine,
    Publication,
)
from .const import (
    APERCU_DEFAUT,
    CORRECTION_ETOILES_MAX,
    DELAI_JOURNAL_ASSISTANTS,
    ENVIES_PROPOSEES_MAX,
    GROUPES_PAR_DEFAUT,
    JOURNAL_ASSISTANTS_MAX,
    LANGUE_AUTO,
    LANGUES_REGLAGE,
    LIMITE_AUCUNE,
    LIMITE_ENVIES_MAX,
    LIMITE_FAMILLE,
    MODELE_MEMBRES_MAX,
    MODELE_NOM_MAX,
    MOTIF_CORRECTION_MAX,
    NATURES_PROJETS_PAR_DEFAUT,
    PRIX_ENVIE_MAX,
    PRIX_ENVIE_PROPOSEE_MAX,
    PROJETS_PAR_DEFAUT,
    PROTOCOLE_WS,
    REGLAGES_PAR_DEFAUT,
    Apparition,
    BaseRecurrence,
    CauseMouvement,
    DecisionVerification,
    EtapeVerification,
    EtatEnvie,
    EtatVerification,
    ModeAssistants,
    ModeQui,
    Nature,
    PourEnvie,
    PourModele,
    RegleAuto,
    Role,
    SiDepassee,
    Statut,
    TypeEcheanceModele,
    TypeFin,
    TypeMouvement,
)
from .droits import MSG_ETOILES_EN_PAUSE, geste_parent
from .etoiles import CompteEtoiles, EnviesJour
from .exceptions import (
    ConflitEtat,
    ConflitReference,
    ConflitVersion,
    ElementIntrouvable,
    ErreurValidation,
    EtoilesInsuffisantes,
    LimiteEnvies,
    NonAutorise,
)
from .langues import TextesServeur, langue_serveur, textes_pour
from .modeles import ResultatApplication
from .models import (
    Echeance,
    EcheanceModele,
    Envie,
    EnvieProposee,
    FinRecurrence,
    GesteJournal,
    Groupe,
    Membre,
    ModeleTache,
    MouvementEtoiles,
    Projet,
    ReferenceAppel,
    Reglages,
    ReglagesAssistants,
    RegleRecurrence,
    Ticket,
    Verification,
    lire_journal_assistants,
    nettoyer_mot,
    valider_avatar_kawaii,
    valider_picto,
    valider_rrule,
)
from .storage import KanbanStore

_LOGGER = logging.getLogger(__name__)

# Attente maximale des sauvegardes en cours au déchargement (secondes), comme
# HA pour les tâches d'une entrée.
DELAI_SAUVEGARDES = 10.0

type SurPublication = Callable[[Publication], None]
type SurFin = Callable[[], None]


@dataclasses.dataclass(eq=False, slots=True)
class _Ecouteur:
    """Écouteur enregistré par ``ecouter`` (comparé par identité)."""

    sur_publication: SurPublication
    sur_fin: SurFin | None


class _AvecId(Protocol):
    @property
    def id(self) -> str: ...


_IDS_GROUPES_PAR_DEFAUT_ORDONNES = tuple(ident for ident, _, _ in GROUPES_PAR_DEFAUT)
_IDS_GROUPES_PAR_DEFAUT = frozenset(_IDS_GROUPES_PAR_DEFAUT_ORDONNES)

# Champs modifiables de l'extérieur. Les champs gérés par l'intégration (id,
# cree_par, cree_le, maj_le, fait_le, version, archive_le, pris_par,
# derniere_occurrence) n'y figurent pas.
_CHAMPS_MEMBRE = frozenset(
    {
        "prenom",
        "role",
        "couleur",
        "avatar",
        "person",
        "utilisateur_id",
        "notifications_coupees",
        # Lot P3-b : identifiant du catalogue, contrôlé à l'écriture.
        "avatar_kawaii",
        # Lot P3-g : enfant dont les coups de main sont vérifiés.
        "coups_de_main_a_verifier",
        # Lot P3-k : envies par jour de cet enfant.
        "limite_envies_jour",
    }
)
_CHAMPS_GROUPE = frozenset({"nom", "membres"})
_CHAMPS_PROJET = frozenset({"nom", "icone", "couleur", "archive", "nature_par_defaut"})
_CHAMPS_TICKET = frozenset(
    {
        "titre",
        "description",
        "projet",
        "statut",
        "assignes",
        "groupe",
        "priorite",
        "echeance",
        "etiquettes",
        "attente",
        "ordre",
        "recurrence_id",
        "occurrence",
        "picto",
        "nature",
    }
)
# cree_par et cree_par_systeme (P2-b) sont posés par droits.verifier_creation,
# jamais par un client (absents des schémas WebSocket et des actions).
_CHAMPS_CREATION_TICKET = (_CHAMPS_TICKET - {"titre", "projet"}) | {
    "cree_par",
    "cree_par_systeme",
}
# Champs dont le changement efface pris_par : le ticket n'est plus celui que
# le membre a pris lui-même (décision Q2 du 28/11/2026).
_CHAMPS_EFFACANT_PRISE = frozenset({"assignes", "groupe"})
_CHAMPS_RECURRENCE = frozenset(
    {
        "regle",
        "debut",
        "base",
        "qui",
        "fin",
        "modele",
        "active",
        "apparition",
        "heure_apparition",
        # Lot P3-j : garder ou retirer une carte dont le jour est passé.
        "si_depassee",
    }
)
_CHAMPS_REGLAGES = frozenset(REGLAGES_PAR_DEFAUT)
# Lot P3-n : ce qu'un parent règle dans « Assistants IA » (``declaree`` et
# ``version`` sont gérés par le gestionnaire).
_CHAMPS_ASSISTANTS = frozenset({"actif", "mode", "comptes", "etoiles"})
# Lot P3-e : champs modifiables d'un modèle de tâche (l'ordre et l'archivage
# ont leurs commandes).
_CHAMPS_MODELE = frozenset({"nom", "contenu", "pour", "membres", "echeance"})
# Lot P3-h : champs modifiables d'une envie proposée (l'ordre et le retrait
# ont leurs commandes).
_CHAMPS_ENVIE_PROPOSEE = frozenset(calcul_envies.CHAMPS_MODIFIABLES)
# Messages des envies proposées (lot P3-h, analyse 5.1 et 5.2).
MSG_ENVIE_INCONNUE = "Cette envie n'existe pas."
MSG_ENVIE_RETIREE = "Cette envie n'est plus proposée."
MSG_ENVIE_DEJA_DEMANDEE = "Tu l'as déjà demandée."
MSG_ENVIES_PROPOSEES_MAX = f"{ENVIES_PROPOSEES_MAX} envies proposées au plus."
# Recalcul de la carte ouverte refusé (relecture P3-a, tour 2, M-3).
_CARTE_APRES_FIN = (
    "La carte ouverte tomberait après la fin de la répétition : décochez "
    "« Recalculer aussi la carte ouverte » ou changez la fin."
)
# Même refus pour la carte attendue, pas encore créée (lot P3-d, 3.6.2).
_PROCHAINE_APRES_FIN = (
    "La prochaine carte tomberait après la fin de la répétition : décochez "
    "« Recalculer aussi la prochaine carte » ou changez la fin."
)


def _verifier_limite_envies(limite: int | str) -> None:
    """Lot P3-k : une limite **écrite** vaut au plus ``LIMITE_ENVIES_MAX``."""
    if isinstance(limite, int) and limite > LIMITE_ENVIES_MAX:
        raise ErreurValidation(
            f"limite_envies_jour : de 1 à {LIMITE_ENVIES_MAX} envies",
            "limite_envies_jour",
        )


def _verifier_champs(changements: Mapping[str, Any], permis: frozenset[str]) -> None:
    inconnus = sorted(set(changements) - permis)
    if inconnus:
        raise ErreurValidation(
            f"champ(s) inconnu(s) ou non modifiable(s) : {', '.join(inconnus)}",
            inconnus[0],
        )


def _nom_par_defaut(contenu: Any) -> Any:
    """Nom d'un modèle sans nom : son titre, coupé à ``MODELE_NOM_MAX``.

    Comme ``champsModele`` côté panneau : un titre peut aller jusqu'à 200
    caractères, un nom à 60 (relecture P3-e). Un titre absent ou mal typé
    est rendu tel quel, pour que la validation du contenu le signale.
    """
    titre = contenu.get("titre") if isinstance(contenu, Mapping) else None
    if isinstance(titre, str):
        return titre.strip()[:MODELE_NOM_MAX]
    return titre


def _en_dict(valeur: Any) -> Any:
    """Forme JSON d'un sous-objet passé en dataclass, sinon la valeur telle quelle."""
    if hasattr(valeur, "as_dict"):
        return valeur.as_dict()
    return valeur


def _meme_valeur(cle: str, ancienne: Any, nouvelle: Any) -> bool:
    """Un réglage d'un brouillon d'aperçu est-il celui de la règle enregistrée ?

    La RRULE est comparée sous forme canonique, ``qui`` comme objet JSON.
    """
    if nouvelle is None:
        return True
    if cle == "regle":
        try:
            return valider_rrule(nouvelle) == ancienne
        except ErreurValidation:
            return False
    if cle == "qui":
        nouvelle = _en_dict(nouvelle)
        return (
            isinstance(nouvelle, Mapping)
            and {
                "mode": nouvelle.get("mode"),
                "membres": list(nouvelle.get("membres") or []),
            }
            == ancienne
        )
    return bool(nouvelle == ancienne)


def _rythme_change(actuelle: RegleRecurrence, changements: Mapping[str, Any]) -> bool:
    """La RRULE ou la base change vraiment (valeur canonique, pas la seule clé)."""
    ancienne = actuelle.as_dict()
    return any(
        cle in changements and not _meme_valeur(cle, ancienne[cle], changements[cle])
        for cle in ("regle", "base")
    )


MSG_PLUS_EN_ATTENTE = "Ce coup de main n'attend plus de vérification."
MSG_MOT_VALIDER = "mot : un mot n'accompagne que « pas_encore »."


def _attente(ticket: Any) -> Verification | None:
    """L'attente d'un ticket (``a_verifier``), sinon None."""
    if not isinstance(ticket, Ticket):
        return None
    verification = ticket.verification
    return (
        verification if verification is not None and verification.a_verifier else None
    )


def _etapes_verification(
    changements: Iterable[Changement], decisions: Mapping[str, EtapeVerif]
) -> list[EtapeVerif]:
    """Étapes de vérification d'un lot (lot P3-g), calculées à la publication.

    Une attente qui disparaît (ou change de jeton) est tranchée par la
    décision de ``decisions`` (validation, refus), sinon abandonnée ; une
    attente neuve commence. Une attente dont seuls les enfants changent ne
    produit rien.
    """
    etapes: list[EtapeVerif] = []
    for changement in changements:
        if changement.collection is not Collection.TICKET or changement.id is None:
            continue
        ancienne = _attente(changement.avant)
        nouvelle = _attente(changement.objet)
        if ancienne is not None and (nouvelle is None or nouvelle.id != ancienne.id):
            etapes.append(
                decisions.get(changement.id)
                or EtapeVerif(
                    ticket_id=changement.id,
                    etape=EtapeVerification.ABANDONNEE.value,
                    jeton=ancienne.id,
                    enfants=ancienne.enfants,
                )
            )
        if nouvelle is not None and (ancienne is None or ancienne.id != nouvelle.id):
            etapes.append(
                EtapeVerif(
                    ticket_id=changement.id,
                    etape=EtapeVerification.A_VERIFIER.value,
                    jeton=nouvelle.id,
                    enfants=nouvelle.enfants,
                )
            )
    return etapes


def _nombre(n: int, singulier: str, pluriel: str) -> str:
    """« 1 ticket », « 2 tickets »."""
    return f"{n} {singulier if n == 1 else pluriel}"


def _references_en_clair(
    tickets: int,
    archives: int,
    regles: int,
    mouvements: int,
    modeles: int = 0,
    envies: int = 0,
) -> str:
    """Ce qui retient un membre, sans les compteurs nuls (relecture P3-b, M5).

    « 2 tickets, dont 1 archivé, 1 règle de récurrence et 3 mouvements
    d'étoiles » : une virgule entre les éléments, « et » avant le dernier.
    Lot P3-e : les modèles de tâches, après les règles. Lot P3-h : les
    envies proposées, après les modèles.
    """
    elements: list[str] = []
    if tickets:
        texte = _nombre(tickets, "ticket", "tickets")
        if archives:
            texte += f", dont {_nombre(archives, 'archivé', 'archivés')}"
        elements.append(texte)
    if regles:
        elements.append(_nombre(regles, "règle de récurrence", "règles de récurrence"))
    if modeles:
        elements.append(_nombre(modeles, "modèle de tâche", "modèles de tâches"))
    if envies:
        elements.append(_nombre(envies, "envie proposée", "envies proposées"))
    if mouvements:
        elements.append(
            _nombre(mouvements, "mouvement d'étoiles", "mouvements d'étoiles")
        )
    if len(elements) < 2:
        return "".join(elements)
    return f"{', '.join(elements[:-1])} et {elements[-1]}"


class KanbanManager:
    """Tient les données en mémoire et les écrit dans le Store."""

    def __init__(self, hass: HomeAssistant, store: KanbanStore) -> None:
        """Prépare un gestionnaire vide ; appeler ``async_load`` ensuite."""
        self.hass = hass
        self._store = store
        self._membres: dict[str, Membre] = {}
        self._groupes: dict[str, Groupe] = {}
        self._projets: dict[str, Projet] = {}
        self._tickets: dict[str, Ticket] = {}
        # Lot P3-p : référence d'appel d'un ticket, par identifiant de ticket.
        # À part du ticket : aucune sortie ne la montre.
        self._references: dict[str, ReferenceAppel] = {}
        self._recurrences: dict[str, RegleRecurrence] = {}
        # Lot P3-e : modèles de tâches.
        self._modeles: dict[str, ModeleTache] = {}
        # Lot P3-h : envies proposées par les parents.
        self._envies_proposees: dict[str, EnvieProposee] = {}
        self._reglages = Reglages()
        # Lot P3-b : journal des étoiles (ajout seul) et comptes calculés à
        # partir de lui, tenus à jour à chaque mouvement.
        self._mouvements: list[MouvementEtoiles] = []
        # Relecture P3-b (M1) : forme JSON de chaque mouvement, calculée une
        # fois (un mouvement ne change jamais), et ordre du journal.
        self._mouvements_json: list[dict[str, Any]] = []
        self._ordre_journal = calcul_etoiles.OrdreJournal()
        self._disponibles: dict[str, int] = {}
        self._reserves: dict[str, int] = {}
        self._credits: calcul_etoiles.Credits = {}
        self._ecouteurs: list[_Ecouteur] = []
        self._sauvegardes: set[asyncio.Task[None]] = set()
        # Lot P3-n : réglage « Assistants IA » et journal des gestes (le plus
        # récent en tête), sauvegarde différée du journal en attente.
        self._assistants = ReglagesAssistants()
        self._journal_assistants: list[GesteJournal] = []
        self._journal_differe = False
        # Appelée quand l'API LLM doit être déclarée (premier allumage), par
        # le paquet assistants (``assistants.async_installer``).
        self.sur_declaration: Callable[[], None] | None = None

    # ------------------------------------------------------------------
    # Publication des changements (point unique, pour d03 et P2)
    # ------------------------------------------------------------------

    @callback
    def ecouter(
        self, sur_publication: SurPublication, sur_fin: SurFin | None = None
    ) -> Callable[[], None]:
        """Enregistre un écouteur ; renvoie sa fonction de retrait (idempotente).

        ``sur_publication`` reçoit chaque ``Publication``, de façon synchrone,
        juste après l'application en mémoire. ``sur_fin`` est appelée par
        ``fermer`` (déchargement de l'entrée).
        """
        ecouteur = _Ecouteur(sur_publication, sur_fin)
        self._ecouteurs.append(ecouteur)

        @callback
        def retirer() -> None:
            with contextlib.suppress(ValueError):
                self._ecouteurs.remove(ecouteur)

        return retirer

    @callback
    def fermer(self) -> None:
        """Prévient chaque écouteur de la fin (``sur_fin``) puis les retire tous."""
        ecouteurs, self._ecouteurs = self._ecouteurs, []
        self.sur_declaration = None
        # Lot P3-n : une sauvegarde différée du journal des assistants est
        # écrite maintenant (attendue par ``async_attendre_sauvegardes``) :
        # sinon elle écrirait plus tard l'état de ce gestionnaire par-dessus
        # celui d'un rechargement.
        if self._journal_differe:
            self._lancer_sauvegarde()
        for ecouteur in ecouteurs:
            if ecouteur.sur_fin is None:
                continue
            try:
                ecouteur.sur_fin()
            except Exception:
                _LOGGER.exception("Erreur d'un écouteur du Kanban à la fermeture")

    @property
    def nb_ecouteurs(self) -> int:
        """Nombre d'écouteurs enregistrés (tests de fuite)."""
        return len(self._ecouteurs)

    @callback
    def _publier(
        self,
        changements: Iterable[Changement],
        origine: Origine | None,
        decisions: Mapping[str, EtapeVerif] | None = None,
    ) -> None:
        """Seul endroit qui notifie les écouteurs.

        Appelé après l'application en mémoire et avant la sauvegarde. Un
        écouteur qui lève une exception n'empêche ni les autres ni l'écriture.

        Lot P3-g : les étapes de vérification du lot sont calculées ici, à
        partir des tickets publiés ; ``decisions`` (ticket -> étape) nomme la
        validation ou le refus d'un parent.
        """
        lot = tuple(changements)
        publication = Publication(
            changements=lot,
            origine=origine,
            etapes=tuple(_etapes_verification(lot, decisions or {})),
        )
        for ecouteur in list(self._ecouteurs):
            try:
                ecouteur.sur_publication(publication)
            except Exception:
                _LOGGER.exception("Erreur d'un écouteur du Kanban")

    def _changements_groupes_par_defaut(self) -> list[Changement]:
        """Les groupes par défaut, dont les membres calculés viennent de changer.

        L'objet ``Groupe`` lui-même ne change pas : ses membres sont calculés
        à partir des rôles, pas stockés. ``avant`` vaut donc ``None`` (état
        antérieur non fourni) plutôt que le même objet, qui ferait croire à un
        changement nul. Les membres avant et après se lisent dans le
        changement du membre publié dans le même lot.
        """
        return [
            Changement(
                collection=Collection.GROUPE,
                action=Action.MODIFIE,
                id=ident,
                objet=self._groupes[ident],
                avant=None,
            )
            for ident in _IDS_GROUPES_PAR_DEFAUT_ORDONNES
            if ident in self._groupes
        ]

    # ------------------------------------------------------------------
    # Chargement et sauvegarde
    # ------------------------------------------------------------------

    async def async_load(self) -> None:
        """Charge le stockage, ou crée les données par défaut au premier démarrage."""
        donnees = await self._store.async_load()
        if donnees is None:
            self._initialiser()
            await self._async_sauver()
            return
        if self._charger(donnees):
            await self._async_sauver()

    def verifier_donnees(self, donnees: Any) -> None:
        """Lève ``ErreurValidation`` si les données ne peuvent pas être chargées.

        Utilisée par le Store avant de réécrire un fichier migré. À appeler sur
        un gestionnaire jetable : son état est remplacé.
        """
        self._charger(donnees)

    def _initialiser(self) -> None:
        """Groupes, projets et réglages par défaut."""
        self._membres = {}
        self._groupes = {
            ident: Groupe(id=ident, nom=nom, regle_auto=regle)
            for ident, nom, regle in GROUPES_PAR_DEFAUT
        }
        self._projets = {
            ident: Projet(
                id=ident,
                nom=nom,
                icone=icone,
                couleur=couleur,
                nature_par_defaut=NATURES_PROJETS_PAR_DEFAUT.get(
                    ident, Nature.COUP_DE_MAIN
                ),
            )
            for ident, nom, icone, couleur in PROJETS_PAR_DEFAUT
        }
        self._tickets = {}
        self._references = {}
        self._recurrences = {}
        self._modeles = {}
        # Lot P3-h : les quatre envies d'avant, à 5 étoiles, dans la langue du
        # système (comme à la migration, avec le réglage « auto »).
        self._envies_proposees = {
            ident: EnvieProposee.from_dict(brut)
            for ident, brut in calcul_envies.initiales(
                calcul_envies.PRIX_DEFAUT,
                langue_serveur(LANGUE_AUTO, self.hass.config.language),
                self._maintenant(),
            ).items()
        }
        self._reglages = Reglages()
        self._assistants = ReglagesAssistants()
        self._journal_assistants = []
        self._mouvements = []
        self._mouvements_json = []
        self._ordre_journal = calcul_etoiles.OrdreJournal()
        self._disponibles, self._reserves, self._credits = {}, {}, {}

    def _charger(self, donnees: Any) -> bool:
        """Lit les données et les normalise ; renvoie True si elles ont changé.

        Chaque objet passe par ``from_dict`` (types, formats, valeurs
        autorisées) et chaque clé doit être l'id de son objet ; une erreur à
        ce niveau lève ``ErreurValidation`` avant que l'état soit remplacé, et
        le fichier n'est pas réécrit. Les règles croisées (``valider``) et les
        références entre collections ne sont pas contrôlées ici : un état
        issu d'un nettoyage de références reste lisible.

        Normalisations : groupes par défaut et réglages manquants rétablis,
        RRULE remise sous forme canonique quand elle est valide (une RRULE
        invalide est gardée telle quelle), vérification incohérente d'un
        ticket retirée (lot P3-g), référence d'appel sans ticket ou en double
        retirée (lot P3-p).
        """
        if not isinstance(donnees, Mapping):
            raise ErreurValidation(
                f"stockage : objet attendu, reçu {type(donnees).__name__}", "stockage"
            )
        modifie = False

        def collection[T: _AvecId](cle: str, lire: Callable[[Any], T]) -> dict[str, T]:
            nonlocal modifie
            valeur = donnees.get(cle)
            if valeur is None:
                modifie = True
                return {}
            if not isinstance(valeur, Mapping):
                raise ErreurValidation(f"stockage : {cle} doit être un objet", cle)
            resultat: dict[str, T] = {}
            for ident, brut in valeur.items():
                objet = lire(brut)
                # La clé fait foi pour les références : elle doit être l'id.
                if objet.id != ident:
                    raise ErreurValidation(
                        f"stockage : {cle}.{ident} a l'id {objet.id!r}", cle
                    )
                resultat[ident] = objet
            return resultat

        membres = collection("membres", Membre.from_dict)
        groupes = collection("groupes", Groupe.from_dict)
        projets = collection("projets", Projet.from_dict)
        tickets = collection("tickets", Ticket.from_dict)
        recurrences = collection("recurrences", RegleRecurrence.from_dict)
        # Lot P3-e : un modèle n'est contrôlé (valider) qu'au déclenchement.
        modeles = collection("modeles", ModeleTache.from_dict)
        # Lot P3-h : une clé absente d'un fichier déjà migré donne une liste
        # vide (on ne préremplit qu'à la migration).
        envies_proposees = collection("envies_proposees", EnvieProposee.from_dict)

        # Une RRULE valide écrite à la main (espaces, zéros de tête, ordre des
        # clés) est remise sous forme canonique ; une RRULE invalide reste
        # lisible et sera refusée à la prochaine modification de la règle.
        for ident, regle in list(recurrences.items()):
            try:
                canonique = valider_rrule(regle.regle, regle.base)
            except ErreurValidation:
                continue
            if canonique != regle.regle:
                recurrences[ident] = dataclasses.replace(regle, regle=canonique)
                modifie = True

        # Lot P3-g : une vérification incohérente (fichier modifié à la main :
        # attente hors de Fait ou archivée, refus dans Fait, mot trop long)
        # est retirée, pour que le ticket reste modifiable.
        for ident, ticket in list(tickets.items()):
            try:
                ticket.valider_verification()
            except ErreurValidation:
                _LOGGER.warning(
                    "Kanban familial : vérification incohérente du ticket %s "
                    "retirée au chargement",
                    ident,
                )
                tickets[ident] = dataclasses.replace(ticket, verification=None)
                modifie = True

        references, references_modifiees = self._lire_references(
            donnees.get("references_tickets"), tickets
        )
        modifie = modifie or references_modifiees

        # Un groupe par défaut manquant est recréé avec son identifiant fixe ;
        # un groupe par défaut qui a perdu sa règle la retrouve (son nom, que
        # l'on peut changer, est gardé). Un groupe par défaut n'est jamais
        # archivé (P2-a, CL18) : un fichier modifié à la main est normalisé.
        for ident, nom, regle in GROUPES_PAR_DEFAUT:
            groupe = groupes.get(ident)
            if groupe is None:
                groupes[ident] = Groupe(id=ident, nom=nom, regle_auto=regle)
                modifie = True
            elif groupe.regle_auto != regle or groupe.membres or groupe.archive:
                groupes[ident] = Groupe(id=ident, nom=groupe.nom, regle_auto=regle)
                modifie = True

        # Une clé de réglage manquante prend sa valeur par défaut.
        brut = donnees.get("reglages")
        if not isinstance(brut, Mapping) or set(REGLAGES_PAR_DEFAUT) - set(brut):
            modifie = True
        reglages = Reglages.from_dict(brut if isinstance(brut, Mapping) else None)

        # Lot P3-b : journal des étoiles, lu ligne à ligne ; un mouvement
        # illisible (type inconnu, champ manquant) refuse tout le fichier.
        journal = donnees.get("mouvements_etoiles")
        if journal is None:
            journal = []
            modifie = True
        if not isinstance(journal, list):
            raise ErreurValidation(
                "stockage : mouvements_etoiles doit être une liste",
                "mouvements_etoiles",
            )
        mouvements = [MouvementEtoiles.from_dict(brut) for brut in journal]

        # Lot P3-n : réglage « Assistants IA » et journal de ses gestes (100
        # lignes au plus). Une clé absente prend sa valeur par défaut.
        brut_assistants = donnees.get("assistants")
        if brut_assistants is None:
            modifie = True
        assistants = ReglagesAssistants.from_dict(brut_assistants)
        brut_journal = donnees.get("journal_assistants")
        if brut_journal is None:
            brut_journal = []
            modifie = True
        journal_assistants = lire_journal_assistants(brut_journal)
        disponibles, reserves, credits = calcul_etoiles.totaux(mouvements)
        ordre = calcul_etoiles.OrdreJournal()
        for mouvement in mouvements:
            ordre.suivre(mouvement)
        if not ordre.ordonne:
            _LOGGER.info(
                "Kanban familial : journal des étoiles hors de l'ordre "
                "chronologique ; le total de la semaine le relira en entier"
            )
        for membre_id in sorted(set(disponibles) | set(reserves)):
            if disponibles.get(membre_id, 0) < 0 or reserves.get(membre_id, 0) < 0:
                # Fichier modifié à la main : le compte est gardé tel quel et
                # affiché à 0 ; le plancher s'applique aux mouvements suivants.
                _LOGGER.warning(
                    "Kanban familial : compte d'étoiles négatif pour %s "
                    "(disponible %s, réservé %s) ; affiché à 0",
                    membre_id,
                    disponibles.get(membre_id, 0),
                    reserves.get(membre_id, 0),
                )

        self._membres = membres
        self._groupes = groupes
        self._projets = projets
        self._tickets = tickets
        self._references = references
        self._recurrences = recurrences
        self._modeles = modeles
        self._envies_proposees = envies_proposees
        self._reglages = reglages
        self._assistants = assistants
        self._journal_assistants = journal_assistants
        self._mouvements = mouvements
        self._mouvements_json = [m.as_dict() for m in mouvements]
        self._ordre_journal = ordre
        self._disponibles, self._reserves, self._credits = (
            disponibles,
            reserves,
            credits,
        )
        return modifie

    @staticmethod
    def _lire_references(
        valeur: Any, tickets: Mapping[str, Ticket]
    ) -> tuple[dict[str, ReferenceAppel], bool]:
        """Références d'appel du stockage (lot P3-p), et si elles ont changé.

        Une entrée mal formée refuse le fichier. Une entrée sans ticket, ou un
        couple (compte, référence) déjà vu (fichier modifié à la main), est
        retirée ; le journal ne cite que le ticket, jamais la référence.
        """
        if valeur is None:
            return {}, True
        if not isinstance(valeur, Mapping):
            raise ErreurValidation(
                "stockage : references_tickets doit être un objet",
                "references_tickets",
            )
        references: dict[str, ReferenceAppel] = {}
        vues: set[ReferenceAppel] = set()
        for ident, brut in valeur.items():
            reference = ReferenceAppel.from_dict(brut)
            if ident not in tickets or reference in vues:
                _LOGGER.warning(
                    "Kanban familial : référence d'appel du ticket %s retirée au "
                    "chargement (%s)",
                    ident,
                    "en double" if ident in tickets else "ticket absent",
                )
                continue
            vues.add(reference)
            references[ident] = reference
        return references, len(references) != len(valeur)

    def _serialiser(self) -> dict[str, Any]:
        return {
            "membres": {i: m.as_dict() for i, m in self._membres.items()},
            "groupes": {i: g.as_dict() for i, g in self._groupes.items()},
            "projets": {i: p.as_dict() for i, p in self._projets.items()},
            "tickets": {i: t.as_dict() for i, t in self._tickets.items()},
            "recurrences": {i: r.as_dict() for i, r in self._recurrences.items()},
            "modeles": {i: m.as_dict() for i, m in self._modeles.items()},
            "envies_proposees": {
                i: e.as_dict() for i, e in self._envies_proposees.items()
            },
            "reglages": self._reglages.as_dict(),
            # Copie de la liste seulement : les formes JSON sont figées.
            "mouvements_etoiles": list(self._mouvements_json),
            # Lot P3-n.
            "assistants": self._assistants.as_dict(),
            "journal_assistants": [g.as_dict() for g in self._journal_assistants],
            # Lot P3-p : écrite ici et nulle part ailleurs.
            "references_tickets": {i: r.as_dict() for i, r in self._references.items()},
        }

    def _lancer_sauvegarde(self) -> asyncio.Task[None]:
        """Lance l'écriture de l'état courant, lu tout de suite.

        Une écriture immédiate remplace la sauvegarde différée du journal des
        assistants, s'il y en avait une (``Store.async_save`` l'annule).
        """
        self._journal_differe = False
        tache = self.hass.async_create_task(
            self._store.async_save(self._serialiser()),
            "kanban_familial : sauvegarde",
        )
        if not tache.done():
            self._sauvegardes.add(tache)
            tache.add_done_callback(self._sauvegardes.discard)
        return tache

    async def _async_sauver(self) -> None:
        """Écrit l'état courant, dans une tâche gardée jusqu'à sa fin.

        Les données sont lues tout de suite (dans le même tour de boucle que
        l'écriture en mémoire). La tâche est protégée (``shield``) : si la
        commande qui l'attend est annulée, l'écriture va quand même au bout.
        ``async_attendre_sauvegardes`` l'attend au déchargement.
        """
        await asyncio.shield(self._lancer_sauvegarde())

    async def async_attendre_sauvegardes(self) -> int:
        """Attend les sauvegardes en cours, au plus ``DELAI_SAUVEGARDES``.

        Appelée au déchargement : sans elle, un rechargement pourrait relire
        le fichier avant la fin d'une écriture et perdre le dernier changement.
        Renvoie le nombre de sauvegardes encore en cours après le délai (0 si
        toutes sont finies). Elles ne sont pas annulées : elles iront à leur
        terme.
        """
        if not self._sauvegardes:
            return 0
        _, restantes = await asyncio.wait(
            set(self._sauvegardes), timeout=DELAI_SAUVEGARDES
        )
        return len(restantes)

    # ------------------------------------------------------------------
    # Outils internes
    # ------------------------------------------------------------------

    @staticmethod
    def _maintenant() -> datetime:
        return dt_util.utcnow()

    def _maintenant_local(self) -> datetime:
        """Maintenant, à l'heure locale de HA (même horloge que ``_maintenant``)."""
        return dt_util.as_local(self._maintenant())

    @staticmethod
    def _slug_unique(nom: str, existants: Iterable[str]) -> str:
        """Slug du nom, suffixé _2, _3... en cas de collision."""
        pris = set(existants)
        base = slugify(nom) or "element"
        candidat, numero = base, 1
        while candidat in pris:
            numero += 1
            candidat = f"{base}_{numero}"
        return candidat

    @staticmethod
    def _obtenir[T](collection: dict[str, T], nom: str, ident: str) -> T:
        try:
            return collection[ident]
        except KeyError:
            raise ElementIntrouvable(nom, ident) from None

    def _verifier_membres_existent(self, idents: Iterable[str], champ: str) -> None:
        for ident in idents:
            if ident not in self._membres:
                raise ErreurValidation(f"{champ} : membre inconnu {ident}", champ)

    def _verifier_membres_actifs(
        self, idents: Iterable[str], champ: str, *, deja: Iterable[str] = ()
    ) -> None:
        """Lot P2-a : une référence **nouvelle** à un membre archivé est refusée.

        Les membres de ``deja`` (références existantes) ne sont pas contrôlés :
        un ticket ou un groupe qui pointe déjà vers un archivé reste modifiable.
        """
        anciens = set(deja)
        for ident in idents:
            membre = self._membres.get(ident)
            if membre is not None and membre.archive and ident not in anciens:
                raise ErreurValidation(
                    f"{champ} : {membre.prenom} est archivé ; réactivez-le d'abord.",
                    champ,
                )

    def _verifier_groupe_actif(
        self,
        groupe_id: str | None,
        *,
        ancien: str | None = None,
        champ: str = "groupe",
    ) -> None:
        """Lot P2-a : un nouveau ticket (ou règle) ne vise pas un groupe archivé."""
        if groupe_id is None or groupe_id == ancien:
            return
        groupe = self._groupes.get(groupe_id)
        if groupe is not None and groupe.archive:
            raise ErreurValidation(
                f"{champ} : {groupe.nom} est archivé ; réactivez-le d'abord.", champ
            )

    def _verifier_references_actives(
        self, ticket: Ticket, actuel: Ticket | None = None
    ) -> None:
        """Assignés ajoutés et groupe changé doivent être actifs (P2-a, 3.12)."""
        self._verifier_membres_actifs(
            ticket.assignes, "assignes", deja=actuel.assignes if actuel else ()
        )
        self._verifier_groupe_actif(
            ticket.groupe, ancien=actuel.groupe if actuel else None
        )

    def _ids_membres_pris(self) -> set[str]:
        """Ids de membre à ne pas attribuer : membres actuels et ``cree_par``.

        ``cree_par`` est gardé comme trace après la suppression d'un membre :
        redonner son id à un nouveau membre lui ferait hériter des tickets et
        des règles de l'ancien (et des droits qui en découleront en d03).
        """
        pris = set(self._membres)
        pris.update(t.cree_par for t in self._tickets.values() if t.cree_par)
        pris.update(r.cree_par for r in self._recurrences.values() if r.cree_par)
        pris.update(m.cree_par for m in self._modeles.values() if m.cree_par)
        pris.update(e.cree_par for e in self._envies_proposees.values() if e.cree_par)
        return pris

    def _verifier_reference(
        self, collection: Mapping[str, Any], ident: str | None, champ: str
    ) -> None:
        if ident is not None and ident not in collection:
            raise ErreurValidation(f"{champ} : référence inconnue {ident}", champ)

    def _remplacer_ticket(self, ancien: Ticket, **changements: Any) -> Ticket:
        """Nouvelle version d'un ticket : ``version + 1`` et ``maj_le`` à jour.

        Un changement des assignés ou du groupe efface ``pris_par`` (Q2).
        """
        if _CHAMPS_EFFACANT_PRISE & changements.keys():
            changements.setdefault("pris_par", None)
        return dataclasses.replace(
            ancien,
            **{"maj_le": self._maintenant(), **changements},
            version=ancien.version + 1,
        )

    def _avec_sursis(self, avant: Ticket | None, apres: Ticket) -> Ticket:
        """Le ticket à écrire, avec son ``sursis_le`` à jour (lot P3-j, 5.3).

        Point unique de toutes les écritures qui peuvent rouvrir une carte
        récurrente ou changer son échéance (``recurrence.sursis``).
        """
        jour = moteur.sursis(avant, apres, self._maintenant_local().date())
        if jour == apres.sursis_le:
            return apres
        return dataclasses.replace(apres, sursis_le=jour)

    def _fin_de_colonne(self, statut: Statut, sauf: str | None = None) -> float:
        """Ordre juste après le dernier ticket actif de la colonne.

        Les tickets archivés, absents du tableau, ne repoussent pas la fin.
        """
        ordres = [
            t.ordre
            for t in self._tickets.values()
            if t.statut == statut and t.id != sauf and t.archive_le is None
        ]
        return max(ordres) + 1.0 if ordres else 1.0

    # ------------------------------------------------------------------
    # Étoiles : mouvements (lot P3-b)
    # ------------------------------------------------------------------

    @staticmethod
    def _nouvel_id() -> str:
        return uuid.uuid4().hex

    # ------------------------------------------------------------------
    # Coups de main à vérifier (lot P3-g)
    # ------------------------------------------------------------------

    def _nouveau_jeton(self) -> str:
        """Jeton d'une attente : 12 chiffres hexadécimaux (même générateur
        que les mouvements, remplaçable dans les tests)."""
        return self._nouvel_id()[:12]

    def _retenue(self, origine: Origine | None) -> Callable[[str], bool]:
        """Prédicat ``retenir`` du rapprochement (3.3 et 3.4 de l'analyse).

        Un geste de parent (hors mode enfants) ne retient rien ; sinon,
        l'étoile d'un enfant soumis à vérification attend.
        """
        if geste_parent(origine):
            return lambda _membre_id: False

        def retenir(membre_id: str) -> bool:
            membre = self._membres.get(membre_id)
            return membre is not None and membre.coups_de_main_a_verifier

        return retenir

    def _verification_ecrite(
        self,
        actuel: Ticket,
        ticket: Ticket,
        origine: Origine | None,
        maintenant: datetime,
    ) -> tuple[Ticket, list[MouvementEtoiles]]:
        """Rapprochement et vérification d'une écriture de ticket, sans rien
        appliquer : le ticket (``verification`` à jour, contrôlé) et les
        gains et retraits."""
        rapprochement = calcul_etoiles.rapprocher_avec_retenue(
            actuel,
            ticket,
            membres=self._membres,
            reglages=self._reglages,
            credits=self._credits,
            disponibles=self._disponibles,
            par=None if origine is None else origine.membre_id,
            maintenant=maintenant,
            nouvel_id=self._nouvel_id,
            retenir=self._retenue(origine),
        )
        verification = calcul_etoiles.suivre_verification(
            actuel,
            ticket,
            rapprochement.retenus,
            membres=self._membres,
            maintenant=maintenant,
            nouveau_jeton=self._nouveau_jeton,
        )
        ticket = dataclasses.replace(ticket, verification=verification)
        ticket.valider()
        return ticket, rapprochement.mouvements

    def _filtrer_attentes(self) -> list[Changement]:
        """Retire des attentes les enfants qui ne peuvent plus gagner l'étoile.

        Après l'archivage d'un membre ou son passage parent (3.4) : chaque
        ticket à vérifier garde les enfants pour qui ``etoile_possible`` est
        vrai ; plus personne : l'attente est abandonnée. Aucun mouvement.
        """
        lot: list[Changement] = []
        maintenant = self._maintenant()
        for actuel in list(self._tickets.values()):
            attente = _attente(actuel)
            if attente is None:
                continue
            enfants = tuple(
                e
                for e in attente.enfants
                if calcul_etoiles.etoile_possible(actuel, self._membres.get(e))
            )
            if enfants == attente.enfants:
                continue
            ticket = self._remplacer_ticket(
                actuel,
                verification=dataclasses.replace(attente, enfants=enfants)
                if enfants
                else None,
                maj_le=maintenant,
            )
            self._tickets[ticket.id] = ticket
            lot.append(self._changement_ticket(Action.MODIFIE, ticket, actuel))
        return lot

    def _abandonner_attente(self, ticket: Ticket) -> Ticket:
        """Ticket archivé ou supprimé : son attente n'attend plus rien."""
        if _attente(ticket) is None:
            return ticket
        return dataclasses.replace(ticket, verification=None)

    def tickets_a_verifier(self) -> list[Ticket]:
        """Tickets non archivés qui attendent un parent, du plus ancien."""
        return calcul_etoiles.tickets_a_verifier(self._tickets.values())

    def etoiles_en_attente(self) -> dict[str, int]:
        """Étoiles en attente de vérification, par enfant."""
        return calcul_etoiles.en_attente(self._tickets.values())

    def _appliquer_mouvements(
        self, mouvements: Iterable[MouvementEtoiles]
    ) -> list[Changement]:
        """Ajoute des mouvements au journal, **sans publier**.

        Met à jour les comptes et les crédits, puis renvoie un changement
        ``etoiles`` (action ``modifie``) par membre touché, dans l'ordre de
        son premier mouvement : l'objet est son compte, avec les mouvements
        de cette écriture.
        """
        par_membre: dict[str, list[MouvementEtoiles]] = {}
        for mouvement in mouvements:
            self._mouvements.append(mouvement)
            self._mouvements_json.append(mouvement.as_dict())
            self._ordre_journal.suivre(mouvement)
            calcul_etoiles.appliquer(
                mouvement, self._disponibles, self._reserves, self._credits
            )
            par_membre.setdefault(mouvement.membre, []).append(mouvement)
        if not par_membre:
            return []
        local = self._maintenant_local()
        return [
            Changement(
                collection=Collection.ETOILES,
                action=Action.MODIFIE,
                id=membre_id,
                objet=self.compte_etoiles(membre_id, local, liste),
            )
            for membre_id, liste in par_membre.items()
        ]

    def _envies_jour_comparees(
        self, local: datetime
    ) -> dict[str, tuple[int, int | str]]:
        """(faites, limite) de chaque compte, pour ``_comptes_envies_changes``."""
        return {
            i: (e.faites, e.limite)
            for i in self.ids_a_etoiles()
            for e in (self._envies_jour(i, local),)
        }

    def _comptes_envies_changes(
        self,
        avant: Mapping[str, tuple[int, int | str]],
        local: datetime,
        lot: Iterable[Changement],
    ) -> list[Changement]:
        """Comptes dont les envies du jour changent **sans mouvement** (P3-k).

        ``avant`` : ``_envies_jour_comparees`` juste avant l'écriture. Un
        réglage, un rôle, un désarchivage, l'archivage ou la suppression d'une
        demande déjà remboursée ne touchent pas au journal : les écrans
        ouverts doivent pourtant se mettre à jour. Un enfant dont le compte
        est déjà dans le ``lot`` n'y est pas ajouté une seconde fois.
        """
        publies = {c.id for c in lot if c.collection is Collection.ETOILES}
        return [
            Changement(
                collection=Collection.ETOILES,
                action=Action.MODIFIE,
                id=membre_id,
                objet=self.compte_etoiles(membre_id, local),
            )
            for membre_id, apres in self._envies_jour_comparees(local).items()
            if membre_id not in publies
            and apres != avant.get(membre_id, (0, LIMITE_AUCUNE))
        ]

    def _mouvement_envie(
        self,
        ticket: Ticket,
        type_: TypeMouvement,
        cause: CauseMouvement,
        origine: Origine | None,
        maintenant: datetime,
        reserves: dict[str, int] | None = None,
    ) -> MouvementEtoiles:
        """Débit ou remboursement d'une envie réservée (3.2.2).

        Défensif : si le réservé de l'enfant est inférieur au prix (fichier
        modifié à la main), on ne prend que ce qui est réservé.

        ``reserves`` (relecture P3-b, M7) : réservés tenus à jour par
        l'appelant quand plusieurs mouvements sont calculés avant d'être
        appliqués ; ils sont décomptés ici. Par défaut : les réservés courants.
        """
        assert ticket.envie is not None
        membre_id = ticket.envie.membre
        source = self._reserves if reserves is None else reserves
        reserve = max(0, source.get(membre_id, 0))
        quantite = min(ticket.envie.prix, reserve)
        if reserves is not None:
            reserves[membre_id] = reserves.get(membre_id, 0) - quantite
        if quantite < ticket.envie.prix:
            _LOGGER.warning(
                "Kanban familial : envie « %s » : %s étoile(s) réservée(s) au "
                "lieu de %s ; seules celles-ci sont %s",
                ticket.titre,
                reserve,
                ticket.envie.prix,
                "prises" if type_ == TypeMouvement.DEBIT else "rendues",
            )
        return MouvementEtoiles(
            id=self._nouvel_id(),
            membre=membre_id,
            type=type_,
            montant=quantite if type_ == TypeMouvement.REMBOURSEMENT else 0,
            reserve=-quantite,
            ticket_id=ticket.id,
            titre=ticket.titre,
            cause=cause,
            par=None if origine is None else origine.membre_id,
            le=maintenant,
        )

    def _rembourser_si_reservee(
        self,
        actuel: Ticket,
        ticket: Ticket | None,
        cause: CauseMouvement,
        origine: Origine | None,
        maintenant: datetime,
        reserves: dict[str, int] | None = None,
    ) -> tuple[Ticket | None, list[MouvementEtoiles]]:
        """Envie réservée écartée, archivée ou supprimée : étoiles rendues.

        Renvoie le ticket (état ``remboursee``) et le mouvement. Une envie
        déjà débitée n'est pas remboursée (question Q3, repli : un parent
        corrige le solde s'il le faut). ``reserves`` : voir
        ``_mouvement_envie``.
        """
        envie = actuel.envie
        if envie is None or envie.etat != EtatEnvie.RESERVEE:
            return ticket, []
        mouvement = self._mouvement_envie(
            actuel, TypeMouvement.REMBOURSEMENT, cause, origine, maintenant, reserves
        )
        if ticket is not None:
            ticket = dataclasses.replace(
                ticket, envie=dataclasses.replace(envie, etat=EtatEnvie.REMBOURSEE)
            )
        return ticket, [mouvement]

    # ------------------------------------------------------------------
    # Lecture
    # ------------------------------------------------------------------

    def membres(self) -> list[Membre]:
        """Membres dans l'ordre d'insertion."""
        return list(self._membres.values())

    def membre(self, membre_id: str) -> Membre:
        """Un membre par son identifiant."""
        return self._obtenir(self._membres, "membre", membre_id)

    def membre_par_utilisateur(self, utilisateur_id: str) -> Membre | None:
        """Le membre lié à un utilisateur HA, s'il existe."""
        return next(
            (m for m in self._membres.values() if m.utilisateur_id == utilisateur_id),
            None,
        )

    def groupes(self) -> list[Groupe]:
        """Groupes dans l'ordre d'insertion (groupes par défaut en tête)."""
        return list(self._groupes.values())

    def groupe(self, groupe_id: str) -> Groupe:
        """Un groupe par son identifiant."""
        return self._obtenir(self._groupes, "groupe", groupe_id)

    def membres_du_groupe(self, groupe_id: str) -> list[Membre]:
        """Membres d'un groupe, calculés à partir du rôle pour les groupes par défaut."""
        return self._membres_de(self.groupe(groupe_id))

    def groupe_en_dict(self, groupe: Groupe) -> dict[str, Any]:
        """Forme JSON d'un groupe pour les clients, avec ses membres calculés."""
        return {**groupe.as_dict(), "membres": [m.id for m in self._membres_de(groupe)]}

    def _membres_de(self, groupe: Groupe) -> list[Membre]:
        """Membres calculés d'un groupe, sans les membres archivés (P2-a).

        Un groupe libre garde un membre archivé dans sa liste stockée (pour
        la réactivation), mais il n'en fait plus partie tant qu'il l'est.
        """
        if groupe.regle_auto is None:
            return [
                self._membres[i]
                for i in groupe.membres
                if i in self._membres and not self._membres[i].archive
            ]
        actifs = self.membres_actifs()
        if groupe.regle_auto == RegleAuto.TOUS:
            return actifs
        role = Role.PARENT if groupe.regle_auto == RegleAuto.PARENT else Role.ENFANT
        return [m for m in actifs if m.role == role]

    def membres_actifs(self) -> list[Membre]:
        """Membres non archivés, dans l'ordre d'insertion (entités, choix)."""
        return [m for m in self._membres.values() if not m.archive]

    def groupes_actifs(self) -> list[Groupe]:
        """Groupes non archivés, dans l'ordre d'insertion."""
        return [g for g in self._groupes.values() if not g.archive]

    def projets(self) -> list[Projet]:
        """Projets dans l'ordre d'insertion."""
        return list(self._projets.values())

    def projet(self, projet_id: str) -> Projet:
        """Un projet par son identifiant."""
        return self._obtenir(self._projets, "projet", projet_id)

    def tickets(self) -> list[Ticket]:
        """Tickets dans l'ordre d'insertion."""
        return list(self._tickets.values())

    def ticket(self, ticket_id: str) -> Ticket:
        """Un ticket par son identifiant."""
        return self._obtenir(self._tickets, "ticket", ticket_id)

    def ticket_par_reference(self, reference: ReferenceAppel) -> Ticket | None:
        """Le ticket créé par ce compte avec cette référence, archivé ou non."""
        return next(
            (self._tickets[i] for i, r in self._references.items() if r == reference),
            None,
        )

    def tickets_actifs(self) -> list[Ticket]:
        """Tickets non archivés, dans l'ordre d'insertion."""
        return [t for t in self._tickets.values() if t.archive_le is None]

    def instantane(self) -> dict[str, Any]:
        """État complet du tableau pour les clients (forme JSON).

        Projets archivés compris, tickets archivés exclus, groupes avec leurs
        membres calculés. L'API WebSocket y ajoute ``moi``.
        """
        return {
            "protocole": PROTOCOLE_WS,
            "reglages": self._reglages.as_dict(),
            "membres": [m.as_dict() for m in self._membres.values()],
            "groupes": [self.groupe_en_dict(g) for g in self._groupes.values()],
            "projets": [p.as_dict() for p in self._projets.values()],
            "tickets": [t.as_dict() for t in self.tickets_actifs()],
            # Lot P3-a : toutes les règles (actives, arrêtées, terminées).
            "recurrences": [r.as_dict() for r in self._recurrences.values()],
        }

    def recurrences(self) -> list[RegleRecurrence]:
        """Règles de récurrence dans l'ordre d'insertion."""
        return list(self._recurrences.values())

    def recurrence(self, recurrence_id: str) -> RegleRecurrence:
        """Une règle de récurrence par son identifiant."""
        return self._obtenir(self._recurrences, "recurrence", recurrence_id)

    def reglages(self) -> Reglages:
        """Réglages courants."""
        return self._reglages

    def textes_serveur(self) -> TextesServeur:
        """Langue des textes que le serveur envoie tels quels (lot P3-f).

        Notifications et messages des modèles : le réglage ``langue`` s'il
        est forcé ; en ``auto``, la langue du système HA
        (``hass.config.language``) : le français si elle commence par ``fr``,
        l'anglais sinon.
        """
        return textes_pour(
            langue_serveur(self._reglages.langue, self.hass.config.language)
        )

    def modeles(self) -> list[ModeleTache]:
        """Modèles de tâches (lot P3-e), actifs et archivés, par ordre."""
        return sorted(self._modeles.values(), key=lambda m: (m.ordre, m.cree_le, m.id))

    def modele(self, modele_id: str) -> ModeleTache:
        """Un modèle de tâche par son identifiant."""
        return self._obtenir(self._modeles, "modele", modele_id)

    def envies_proposees(self) -> list[EnvieProposee]:
        """Envies proposées (lot P3-h), actives et retirées, dans l'ordre des
        parents."""
        return sorted(
            self._envies_proposees.values(), key=calcul_envies.cle_tri_parents
        )

    def envie_proposee(self, envie_id: str) -> EnvieProposee:
        """Une envie proposée par son identifiant (« Cette envie n'existe pas. »)."""
        try:
            return self._envies_proposees[envie_id]
        except KeyError:
            raise ElementIntrouvable(
                "envie_proposee", envie_id, MSG_ENVIE_INCONNUE
            ) from None

    # ------------------------------------------------------------------
    # Étoiles : lecture (lot P3-b)
    # ------------------------------------------------------------------

    def ids_a_etoiles(self) -> list[str]:
        """Membres qui ont un compte : les enfants (archivés compris), et tout
        membre qui a déjà des mouvements (un enfant passé parent garde ses
        étoiles). Ordre d'insertion des membres."""
        avec_mouvements = set(self._disponibles) | set(self._reserves)
        return [
            m.id
            for m in self._membres.values()
            if m.role == Role.ENFANT or m.id in avec_mouvements
        ]

    def compte_etoiles(
        self,
        membre_id: str,
        maintenant: datetime | None = None,
        mouvements: Iterable[MouvementEtoiles] = (),
    ) -> CompteEtoiles:
        """Compte d'un membre ; ``maintenant`` (local) : l'heure de HA par défaut.

        ``mouvements`` : ceux de la publication en cours (événements).
        """
        local = self._maintenant_local() if maintenant is None else maintenant
        return CompteEtoiles(
            membre_id=membre_id,
            disponible=self._disponibles.get(membre_id, 0),
            reserve=self._reserves.get(membre_id, 0),
            semaine=calcul_etoiles.semaine(
                self._mouvements,
                membre_id,
                calcul_etoiles.debut_semaine(local),
                ordonne=self._ordre_journal.ordonne,
            ),
            semaine_fin=calcul_etoiles.fin_semaine(local),
            envies_jour=self._envies_jour(membre_id, local),
            mouvements=tuple(mouvements),
        )

    def _envies_jour(self, membre_id: str, local: datetime) -> EnviesJour:
        """Envies demandées aujourd'hui et limite effective (lot P3-k).

        Défensif : un membre disparu (fichier modifié à la main) est sans
        limite ; lever ici laisserait une écriture à moitié faite.
        """
        membre = self._membres.get(membre_id)
        return EnviesJour(
            faites=calcul_etoiles.envies_du_jour(
                self._mouvements,
                self._tickets,
                membre_id,
                local,
                ordonne=self._ordre_journal.ordonne,
            ),
            limite=(
                LIMITE_AUCUNE
                if membre is None
                else calcul_etoiles.limite_effective(membre, self._reglages)
            ),
            fin=calcul_etoiles.fin_jour(local),
        )

    def comptes_etoiles(
        self,
        membre_ids: Iterable[str] | None = None,
        maintenant: datetime | None = None,
    ) -> dict[str, CompteEtoiles]:
        """Comptes de ``membre_ids`` (par défaut ``ids_a_etoiles``), dans l'ordre."""
        local = self._maintenant_local() if maintenant is None else maintenant
        ids = self.ids_a_etoiles() if membre_ids is None else list(membre_ids)
        return {i: self.compte_etoiles(i, local) for i in ids}

    def journal_etoiles(
        self, membre_ids: Iterable[str] | None = None, limite: int | None = None
    ) -> list[MouvementEtoiles]:
        """Mouvements du plus récent au plus ancien (ordre d'écriture inversé).

        ``membre_ids`` None : tous les membres ; ``limite`` None : tous.
        """
        filtre = None if membre_ids is None else set(membre_ids)
        resultat: list[MouvementEtoiles] = []
        for mouvement in reversed(self._mouvements):
            if filtre is not None and mouvement.membre not in filtre:
                continue
            resultat.append(mouvement)
            if limite is not None and len(resultat) >= limite:
                break
        return resultat

    # ------------------------------------------------------------------
    # Membres
    # ------------------------------------------------------------------

    def _verifier_membre(self, membre: Membre) -> None:
        membre.valider()
        if membre.utilisateur_id is not None and any(
            autre.utilisateur_id == membre.utilisateur_id and autre.id != membre.id
            for autre in self._membres.values()
        ):
            raise ErreurValidation(
                "utilisateur_id : cet utilisateur est déjà lié à un autre membre",
                "utilisateur_id",
            )

    async def async_creer_membre(
        self,
        prenom: str,
        role: Role | str,
        couleur: str,
        avatar: str | None = None,
        person: str | None = None,
        utilisateur_id: str | None = None,
        notifications_coupees: Iterable[str] | None = None,
        avatar_kawaii: str | None = None,
        *,
        origine: Origine | None = None,
    ) -> Membre:
        """Ajoute un membre ; son id est le slug du prénom.

        ``avatar_kawaii`` (P3-b) doit être un identifiant du catalogue.
        """
        brouillon = Membre.from_dict(
            {
                "id": "_",
                "prenom": prenom,
                "role": role,
                "couleur": couleur,
                "avatar": avatar,
                "person": person,
                "utilisateur_id": utilisateur_id,
                "notifications_coupees": None
                if notifications_coupees is None
                else list(notifications_coupees),
                "avatar_kawaii": avatar_kawaii,
            }
        )
        if brouillon.avatar_kawaii is not None:
            valider_avatar_kawaii(brouillon.avatar_kawaii)
        membre = dataclasses.replace(
            brouillon, id=self._slug_unique(brouillon.prenom, self._ids_membres_pris())
        )
        self._verifier_membre(membre)
        self._membres[membre.id] = membre
        self._publier(
            [
                Changement(
                    collection=Collection.MEMBRE,
                    action=Action.CREE,
                    id=membre.id,
                    objet=membre,
                ),
                *self._changements_groupes_par_defaut(),
            ],
            origine,
        )
        await self._async_sauver()
        return membre

    async def async_modifier_membre(
        self, membre_id: str, *, origine: Origine | None = None, **changements: Any
    ) -> Membre:
        """Modifie un membre ; son id ne change pas, même si le prénom change.

        Aucun nouveau lien de compte vers un membre archivé (CL15) : le compte
        deviendrait aussitôt lecteur, et un parent qui y lierait le sien ne
        pourrait plus revenir en arrière. Un lien existant reste toléré, et
        délier reste permis.
        """
        _verifier_champs(changements, _CHAMPS_MEMBRE)
        actuel = self.membre(membre_id)
        membre = Membre.from_dict({**actuel.as_dict(), **changements})
        # Lot P3-g : un enfant qui passe parent n'a plus ses coups de main
        # vérifiés (même écriture) ; le demander pour un parent est refusé
        # (``Membre.valider``).
        if (
            membre.role != Role.ENFANT
            and membre.coups_de_main_a_verifier
            and "coups_de_main_a_verifier" not in changements
        ):
            membre = dataclasses.replace(membre, coups_de_main_a_verifier=False)
        # Lot P3-k : de même pour sa limite d'envies.
        if membre.role != Role.ENFANT and "limite_envies_jour" not in changements:
            membre = dataclasses.replace(membre, limite_envies_jour=LIMITE_FAMILLE)
        if "limite_envies_jour" in changements:
            _verifier_limite_envies(membre.limite_envies_jour)
        # P3-b : un avatar kawaii **nouveau** doit être du catalogue ; un
        # identifiant inconnu déjà stocké (version plus récente) reste permis.
        if (
            membre.avatar_kawaii is not None
            and membre.avatar_kawaii != actuel.avatar_kawaii
        ):
            valider_avatar_kawaii(membre.avatar_kawaii)
        if (
            actuel.archive
            and membre.utilisateur_id is not None
            and membre.utilisateur_id != actuel.utilisateur_id
        ):
            raise ErreurValidation(
                f"{actuel.prenom} est archivé : réactivez-le d'abord.",
                "utilisateur_id",
            )
        self._verifier_membre(membre)
        local = self._maintenant_local()
        envies_avant = self._envies_jour_comparees(local)
        self._membres[membre_id] = membre
        lot = [
            Changement(
                collection=Collection.MEMBRE,
                action=Action.MODIFIE,
                id=membre_id,
                objet=membre,
                avant=actuel,
            )
        ]
        if membre.role != actuel.role:
            lot.extend(self._changements_groupes_par_defaut())
            # Lot P3-g : un enfant passé parent quitte les attentes.
            lot.extend(self._filtrer_attentes())
        # Lot P3-k : la limite propre ou le rôle changent la limite effective.
        lot.extend(self._comptes_envies_changes(envies_avant, local, lot))
        self._publier(lot, origine)
        await self._async_sauver()
        return membre

    def _references_membre(self, membre_id: str) -> tuple[int, int, int, int, int, int]:
        """Tickets (dont archivés), règles, mouvements, modèles et envies.

        Assigné, ``pris_par`` ou ``cree_par`` d'un ticket, archivé compris ;
        membre de la rotation ou ``cree_par`` d'une règle ; lot P3-b :
        mouvements d'étoiles dont il est l'enfant ou l'auteur ; lot P3-e :
        membre ou ``cree_par`` d'un modèle de tâche, archivé compris ; lot
        P3-h : enfant visé ou ``cree_par`` d'une envie proposée, retirée
        comprise.
        """
        tickets = [
            t
            for t in self._tickets.values()
            if membre_id in t.assignes or membre_id in (t.pris_par, t.cree_par)
        ]
        regles = sum(
            1
            for r in self._recurrences.values()
            if membre_id in r.qui.membres or r.cree_par == membre_id
        )
        archives = sum(1 for t in tickets if t.archive_le is not None)
        mouvements = sum(1 for m in self._mouvements if membre_id in (m.membre, m.par))
        modeles = sum(
            1
            for m in self._modeles.values()
            if membre_id in m.membres or m.cree_par == membre_id
        )
        envies = sum(
            1
            for e in self._envies_proposees.values()
            if membre_id in e.enfants or e.cree_par == membre_id
        )
        return len(tickets), archives, regles, mouvements, modeles, envies

    async def async_supprimer_membre(
        self, membre_id: str, *, origine: Origine | None = None
    ) -> None:
        """Supprime un membre sans historique et le retire des groupes libres.

        Refus (``ConflitReference``) si le membre apparaît dans un ticket,
        archivé compris, ou dans une règle de récurrence : son historique
        serait faux (lot P1-d, section 7). Son id reste réservé
        (``_ids_membres_pris``).
        """
        actuel = self.membre(membre_id)
        nb_tickets, nb_archives, nb_regles, nb_mouvements, nb_modeles, nb_envies = (
            self._references_membre(membre_id)
        )
        if nb_tickets or nb_regles or nb_mouvements or nb_modeles or nb_envies:
            references = _references_en_clair(
                nb_tickets,
                nb_archives,
                nb_regles,
                nb_mouvements,
                nb_modeles,
                nb_envies,
            )
            raise ConflitReference(
                f"Impossible de supprimer {actuel.prenom} : il apparaît dans "
                f"{references}. Son historique serait perdu. Archivez-le plutôt."
            )
        lot: list[Changement] = [
            Changement(
                collection=Collection.MEMBRE,
                action=Action.SUPPRIME,
                id=membre_id,
                avant=actuel,
            )
        ]
        for groupe in list(self._groupes.values()):
            if membre_id in groupe.membres:
                nouveau_groupe = dataclasses.replace(
                    groupe, membres=tuple(i for i in groupe.membres if i != membre_id)
                )
                self._groupes[groupe.id] = nouveau_groupe
                lot.append(
                    Changement(
                        collection=Collection.GROUPE,
                        action=Action.MODIFIE,
                        id=groupe.id,
                        objet=nouveau_groupe,
                        avant=groupe,
                    )
                )
        del self._membres[membre_id]
        lot.extend(self._changements_groupes_par_defaut())
        self._publier(lot, origine)
        await self._async_sauver()

    def _tickets_ouverts(self, condition: Callable[[Ticket], bool]) -> list[Ticket]:
        """Tickets non archivés, pas encore faits, qui vérifient ``condition``.

        Ordre du tableau (colonne puis ordre), pour citer les titres.
        """
        rang = {s: i for i, s in enumerate(Statut)}
        return sorted(
            (
                t
                for t in self._tickets.values()
                if t.archive_le is None and t.statut != Statut.FAIT and condition(t)
            ),
            key=lambda t: (rang[t.statut], t.ordre, t.cree_le, t.id),
        )

    @staticmethod
    def _titres_cites(tickets: list[Ticket]) -> str:
        """Au plus trois titres entre parenthèses, pour un message de refus."""
        if not tickets:
            return ""
        titres = ", ".join(t.titre for t in tickets[:3])
        suite = ", …" if len(tickets) > 3 else ""
        return f" ({titres}{suite})"

    async def async_archiver_membre(
        self, membre_id: str, archive: bool = True, *, origine: Origine | None = None
    ) -> Membre:
        """Archive ou réactive un membre (lot P2-a, 3.12).

        L'archivage est refusé (``ConflitReference``) tant que le membre est
        assigné à un ticket ouvert (idée, à faire, en cours, en attente, non
        archivé) ou fait partie de la rotation d'une règle active : on ne
        change pas des tickets en silence. Les tickets faits ou archivés, les
        règles inactives et ``cree_par`` ne bloquent pas. La réactivation est
        toujours permise. Archiver un membre archivé, ou réactiver un membre
        actif, lève ``ConflitEtat``.

        Publie le membre, les groupes par défaut (membres calculés) et chaque
        groupe libre qui le contient (membres calculés changés, objet stocké
        inchangé : ``avant`` vaut None, comme pour les groupes par défaut).
        """
        actuel = self.membre(membre_id)
        if archive and actuel.archive:
            raise ConflitEtat("Ce membre est déjà archivé.")
        if not archive and not actuel.archive:
            raise ConflitEtat("Ce membre n'est pas archivé.")
        if archive:
            ouverts = self._tickets_ouverts(lambda t: membre_id in t.assignes)
            regles = sum(
                1
                for r in self._recurrences.values()
                if r.active and membre_id in r.qui.membres
            )
            if ouverts or regles:
                raise ConflitReference(
                    f"Impossible d'archiver {actuel.prenom} : "
                    f"{len(ouverts)} ticket(s) ouvert(s){self._titres_cites(ouverts)} "
                    f"et {regles} règle(s) active(s) le concernent encore. "
                    "Réassignez-les ou finissez-les d'abord."
                )
        membre = dataclasses.replace(actuel, archive=archive)
        self._membres[membre_id] = membre
        lot = [
            Changement(
                collection=Collection.MEMBRE,
                action=Action.ARCHIVE if archive else Action.DESARCHIVE,
                id=membre_id,
                objet=membre,
                avant=actuel,
            ),
            *self._changements_groupes_par_defaut(),
            *(
                Changement(
                    collection=Collection.GROUPE,
                    action=Action.MODIFIE,
                    id=groupe.id,
                    objet=groupe,
                    avant=None,
                )
                for groupe in self._groupes.values()
                if groupe.regle_auto is None and membre_id in groupe.membres
            ),
        ]
        if archive:
            # Lot P3-g : un enfant archivé quitte les attentes (ses tickets
            # faits ne bloquent pas l'archivage).
            lot.extend(self._filtrer_attentes())
        self._publier(lot, origine)
        await self._async_sauver()
        return membre

    # ------------------------------------------------------------------
    # Groupes
    # ------------------------------------------------------------------

    async def async_creer_groupe(
        self,
        nom: str,
        membres: Iterable[str] | None = None,
        *,
        origine: Origine | None = None,
    ) -> Groupe:
        """Crée un groupe libre ; les doublons de membres sont retirés."""
        brouillon = Groupe.from_dict({"id": "_", "nom": nom, "membres": membres})
        groupe = dataclasses.replace(
            brouillon, id=self._slug_unique(brouillon.nom, self._groupes)
        )
        self._verifier_membres_existent(groupe.membres, "membres")
        self._verifier_membres_actifs(groupe.membres, "membres")
        self._groupes[groupe.id] = groupe
        self._publier(
            [
                Changement(
                    collection=Collection.GROUPE,
                    action=Action.CREE,
                    id=groupe.id,
                    objet=groupe,
                )
            ],
            origine,
        )
        await self._async_sauver()
        return groupe

    async def async_modifier_groupe(
        self, groupe_id: str, *, origine: Origine | None = None, **changements: Any
    ) -> Groupe:
        """Renomme un groupe ou change les membres d'un groupe libre.

        Lot P2-a : un membre archivé ne peut pas être ajouté, mais ceux qui
        sont déjà dans la liste stockée y restent (ajoutés à la fin s'ils
        manquent à la nouvelle liste) : le panneau ne les montre pas, et ils
        retrouvent leur place à la réactivation.
        """
        actuel = self.groupe(groupe_id)
        if actuel.regle_auto is not None and (
            "membres" in changements or "regle_auto" in changements
        ):
            raise ConflitReference(
                f"Le groupe par défaut {groupe_id} est calculé à partir du rôle : "
                "seul son nom peut changer"
            )
        _verifier_champs(changements, _CHAMPS_GROUPE)
        groupe = Groupe.from_dict({**actuel.as_dict(), **changements})
        self._verifier_membres_existent(groupe.membres, "membres")
        if "membres" in changements:
            self._verifier_membres_actifs(
                groupe.membres, "membres", deja=actuel.membres
            )
            gardes = tuple(
                i
                for i in actuel.membres
                if i not in groupe.membres
                and i in self._membres
                and self._membres[i].archive
            )
            if gardes:
                groupe = dataclasses.replace(groupe, membres=groupe.membres + gardes)
        self._groupes[groupe_id] = groupe
        self._publier(
            [
                Changement(
                    collection=Collection.GROUPE,
                    action=Action.MODIFIE,
                    id=groupe_id,
                    objet=groupe,
                    avant=actuel,
                )
            ],
            origine,
        )
        await self._async_sauver()
        return groupe

    async def async_supprimer_groupe(
        self, groupe_id: str, *, origine: Origine | None = None
    ) -> None:
        """Supprime un groupe libre qu'aucun ticket ni aucun modèle n'utilise.

        Les groupes par défaut ne se suppriment jamais. Un groupe libre
        référencé par un ticket (archivé compris) ou par le modèle d'une règle
        est refusé (``ConflitReference``) : on peut le renommer.
        """
        groupe = self.groupe(groupe_id)
        if groupe.regle_auto is not None or groupe_id in _IDS_GROUPES_PAR_DEFAUT:
            raise ConflitReference(
                f"Le groupe par défaut {groupe_id} ne peut pas être supprimé"
            )
        tickets = [t for t in self._tickets.values() if t.groupe == groupe_id]
        nb_regles = sum(
            1 for r in self._recurrences.values() if r.modele.groupe == groupe_id
        )
        nb_modeles = sum(
            1 for m in self._modeles.values() if m.contenu.groupe == groupe_id
        )
        if tickets or nb_regles or nb_modeles:
            nb_archives = sum(1 for t in tickets if t.archive_le is not None)
            modeles = (
                f", et {_nombre(nb_modeles, 'modèle de tâche', 'modèles de tâches')}"
                if nb_modeles
                else ""
            )
            raise ConflitReference(
                f"Impossible de supprimer le groupe {groupe.nom} : "
                f"{len(tickets)} ticket(s), dont {nb_archives} archivé(s), et "
                f"{nb_regles} règle(s){modeles} l'utilisent. Son historique "
                "serait perdu. Archivez-le plutôt."
            )
        del self._groupes[groupe_id]
        self._publier(
            [
                Changement(
                    collection=Collection.GROUPE,
                    action=Action.SUPPRIME,
                    id=groupe_id,
                    avant=groupe,
                )
            ],
            origine,
        )
        await self._async_sauver()

    async def async_archiver_groupe(
        self, groupe_id: str, archive: bool = True, *, origine: Origine | None = None
    ) -> Groupe:
        """Archive ou réactive un groupe libre (lot P2-a, 3.13).

        Les groupes par défaut ne sont jamais archivés (``ConflitReference``).
        Un groupe libre utilisé par un ticket ouvert ou par le modèle d'une
        règle active est refusé (``ConflitReference``). Ses membres ne
        changent pas. La réactivation est toujours permise.
        """
        actuel = self.groupe(groupe_id)
        if actuel.regle_auto is not None or groupe_id in _IDS_GROUPES_PAR_DEFAUT:
            raise ConflitReference(
                f"Le groupe par défaut {actuel.nom} ne peut pas être archivé."
            )
        if archive and actuel.archive:
            raise ConflitEtat("Ce groupe est déjà archivé.")
        if not archive and not actuel.archive:
            raise ConflitEtat("Ce groupe n'est pas archivé.")
        if archive:
            ouverts = self._tickets_ouverts(lambda t: t.groupe == groupe_id)
            regles = sum(
                1
                for r in self._recurrences.values()
                if r.active and r.modele.groupe == groupe_id
            )
            if ouverts or regles:
                raise ConflitReference(
                    f"Impossible d'archiver le groupe {actuel.nom} : "
                    f"{len(ouverts)} ticket(s) ouvert(s){self._titres_cites(ouverts)} "
                    f"et {regles} règle(s) active(s) l'utilisent. Réassignez-les "
                    "d'abord."
                )
        groupe = dataclasses.replace(actuel, archive=archive)
        self._groupes[groupe_id] = groupe
        self._publier(
            [
                Changement(
                    collection=Collection.GROUPE,
                    action=Action.ARCHIVE if archive else Action.DESARCHIVE,
                    id=groupe_id,
                    objet=groupe,
                    avant=actuel,
                )
            ],
            origine,
        )
        await self._async_sauver()
        return groupe

    # ------------------------------------------------------------------
    # Projets
    # ------------------------------------------------------------------

    async def async_creer_projet(
        self,
        nom: str,
        icone: str,
        couleur: str,
        nature_par_defaut: Nature | str = Nature.COUP_DE_MAIN,
        *,
        origine: Origine | None = None,
    ) -> Projet:
        """Crée un projet ; son id est le slug du nom."""
        brouillon = Projet.from_dict(
            {
                "id": "_",
                "nom": nom,
                "icone": icone,
                "couleur": couleur,
                "nature_par_defaut": nature_par_defaut,
            }
        )
        projet = dataclasses.replace(
            brouillon, id=self._slug_unique(brouillon.nom, self._projets)
        )
        self._projets[projet.id] = projet
        self._publier(
            [
                Changement(
                    collection=Collection.PROJET,
                    action=Action.CREE,
                    id=projet.id,
                    objet=projet,
                )
            ],
            origine,
        )
        await self._async_sauver()
        return projet

    async def async_modifier_projet(
        self, projet_id: str, *, origine: Origine | None = None, **changements: Any
    ) -> Projet:
        """Modifie un projet, y compris son archivage ; son id ne change pas.

        Changer ``nature_par_defaut`` ne touche aucun ticket existant.

        Lot P3-a : archiver un projet qu'utilise le modèle d'une règle de
        récurrence **active** est refusé (``ConflitReference``) : sa carte
        suivante ne pourrait pas être créée.
        """
        _verifier_champs(changements, _CHAMPS_PROJET)
        actuel = self.projet(projet_id)
        projet = Projet.from_dict({**actuel.as_dict(), **changements})
        if projet.archive and not actuel.archive:
            regles = sum(
                1
                for r in self._recurrences.values()
                if r.active and r.modele.projet == projet_id
            )
            if regles == 1:
                raise ConflitReference(
                    f"Impossible d'archiver le projet {actuel.nom} : 1 tâche "
                    "récurrente active l'utilise. Arrêtez-la d'abord."
                )
            if regles:
                raise ConflitReference(
                    f"Impossible d'archiver le projet {actuel.nom} : {regles} tâches "
                    "récurrentes actives l'utilisent. Arrêtez-les d'abord."
                )
        self._projets[projet_id] = projet
        self._publier(
            [
                Changement(
                    collection=Collection.PROJET,
                    action=Action.MODIFIE,
                    id=projet_id,
                    objet=projet,
                    avant=actuel,
                )
            ],
            origine,
        )
        await self._async_sauver()
        return projet

    async def async_supprimer_projet(
        self, projet_id: str, *, origine: Origine | None = None
    ) -> None:
        """Supprime un projet qui n'est référencé par aucun ticket ni aucune règle."""
        actuel = self.projet(projet_id)
        nb_tickets = sum(1 for t in self._tickets.values() if t.projet == projet_id)
        nb_regles = sum(
            1 for r in self._recurrences.values() if r.modele.projet == projet_id
        )
        nb_modeles = sum(
            1 for m in self._modeles.values() if m.contenu.projet == projet_id
        )
        if nb_tickets or nb_regles or nb_modeles:
            modeles = (
                f", et {_nombre(nb_modeles, 'modèle de tâche', 'modèles de tâches')}"
                if nb_modeles
                else ""
            )
            raise ConflitReference(
                f"Impossible de supprimer le projet {actuel.nom} : {nb_tickets} "
                f"ticket(s) et {nb_regles} règle(s){modeles} l'utilisent. "
                "Archivez-le plutôt."
            )
        del self._projets[projet_id]
        self._publier(
            [
                Changement(
                    collection=Collection.PROJET,
                    action=Action.SUPPRIME,
                    id=projet_id,
                    avant=actuel,
                )
            ],
            origine,
        )
        await self._async_sauver()

    # ------------------------------------------------------------------
    # Tickets
    # ------------------------------------------------------------------

    @staticmethod
    def _changement_ticket(
        action: Action, ticket: Ticket | None, avant: Ticket | None
    ) -> Changement:
        ident = ticket.id if ticket is not None else avant.id  # type: ignore[union-attr]
        return Changement(
            collection=Collection.TICKET,
            action=action,
            id=ident,
            objet=ticket,
            avant=avant,
        )

    def _verifier_ticket(self, ticket: Ticket) -> None:
        ticket.valider()
        self._verifier_reference(self._projets, ticket.projet, "projet")
        self._verifier_membres_existent(ticket.assignes, "assignes")
        self._verifier_reference(self._groupes, ticket.groupe, "groupe")
        self._verifier_reference(
            self._recurrences, ticket.recurrence_id, "recurrence_id"
        )

    def _verifier_projet_actif(self, projet_id: str) -> None:
        if self._projets[projet_id].archive:
            raise ErreurValidation(
                f"projet : le projet {projet_id} est archivé", "projet"
            )

    def _ticket_modifiable(
        self,
        ticket_id: str,
        version_attendue: int | None,
        *,
        archive_permis: bool = False,
    ) -> Ticket:
        """Le ticket visé, après les contrôles d'existence, d'archivage et de version."""
        actuel = self.ticket(ticket_id)
        if actuel.archive_le is not None and not archive_permis:
            raise ConflitEtat("Ce ticket est archivé.")
        if version_attendue is not None and version_attendue != actuel.version:
            raise ConflitVersion(actuel.version, version_attendue)
        return actuel

    async def async_creer_ticket(
        self,
        titre: str,
        projet: str,
        *,
        origine: Origine | None = None,
        reference: ReferenceAppel | None = None,
        **champs: Any,
    ) -> Ticket:
        """Crée un ticket (version 1) ; sans ``ordre``, il va en fin de colonne.

        Un projet archivé est refusé. Sans ``nature``, le ticket prend la
        nature par défaut de son projet. ``reference`` (lot P3-p) est rangée
        dans la même écriture ; passer par ``async_creer_ticket_une_fois``,
        qui cherche d'abord le ticket existant.
        """
        _verifier_champs(champs, _CHAMPS_CREATION_TICKET)
        maintenant = self._maintenant()
        donnees: dict[str, Any] = {
            "ordre": 0.0,
            **champs,
            "id": uuid.uuid4().hex,
            "titre": titre,
            "projet": projet,
            "cree_le": maintenant,
            "maj_le": maintenant,
            "fait_le": None,
            "version": 1,
            "archive_le": None,
        }
        ticket = Ticket.from_dict(donnees)
        self._verifier_ticket(ticket)
        self._verifier_projet_actif(ticket.projet)
        self._verifier_references_actives(ticket)
        if ticket.cree_par is not None and ticket.cree_par not in self._membres:
            raise ErreurValidation(
                f"cree_par : membre inconnu {ticket.cree_par}", "cree_par"
            )
        ticket = dataclasses.replace(
            ticket,
            ordre=ticket.ordre
            if "ordre" in champs
            else self._fin_de_colonne(ticket.statut),
            fait_le=maintenant if ticket.statut == Statut.FAIT else None,
            nature=ticket.nature
            if "nature" in champs
            else self._projets[ticket.projet].nature_par_defaut,
        )
        mouvements: list[MouvementEtoiles] = []
        if ticket.statut == Statut.FAIT:
            # Relecture P3-b (M2) : un ticket créé directement en Fait (par un
            # parent ou une automatisation : un enfant ou un écran ne le
            # peuvent pas) rapporte son étoile comme un passage en Fait. Le
            # rapprochement part d'un « avant » identique, mais à faire. Lot
            # P3-g : même règle de vérification qu'un passage en Fait.
            ticket, mouvements = self._verification_ecrite(
                dataclasses.replace(ticket, statut=Statut.A_FAIRE),
                ticket,
                origine,
                maintenant,
            )
        self._tickets[ticket.id] = ticket
        if reference is not None:
            self._references[ticket.id] = reference
        lot = [self._changement_ticket(Action.CREE, ticket, None)]
        lot.extend(self._appliquer_mouvements(mouvements))
        self._publier(lot, origine)
        await self._async_sauver()
        return ticket

    async def async_creer_ticket_une_fois(
        self,
        titre: str,
        projet: str,
        *,
        reference: ReferenceAppel,
        origine: Origine | None = None,
        **champs: Any,
    ) -> tuple[Ticket, bool]:
        """Crée un ticket, ou rend celui que cet appel a déjà créé (lot P3-p).

        Renvoie ``(ticket, deja_cree)``. La recherche et la création sont dans
        le même tour de boucle : deux appels simultanés ne créent qu'un
        ticket. Un ticket existant est rendu tel quel, sans écriture ni
        publication, après la fin des sauvegardes en cours, réussies ou non :
        le ``Store`` de HA journalise un échec d'écriture sans le lever.

        Les droits de création sont contrôlés avant, par l'appelant.
        """
        existant = self.ticket_par_reference(reference)
        if existant is not None:
            await self.async_attendre_sauvegardes()
            return existant, True
        ticket = await self.async_creer_ticket(
            titre, projet, origine=origine, reference=reference, **champs
        )
        return ticket, False

    async def async_modifier_ticket(
        self,
        ticket_id: str,
        *,
        version_attendue: int | None = None,
        origine: Origine | None = None,
        **changements: Any,
    ) -> Ticket:
        """Modifie un ticket en tenant les invariants de statut.

        Contrôles, dans l'ordre : ticket introuvable, archivé (``ConflitEtat``),
        version périmée (``ConflitVersion``, si ``version_attendue`` est
        fourni), validations, changement vers un projet archivé.

        - ``version`` augmente de 1 et ``maj_le`` avance ;
        - le passage en ``fait`` remplit ``fait_le``, la sortie le vide ;
        - la sortie de ``en_attente`` vide ``attente`` ;
        - un changement de statut sans ``ordre`` place le ticket en fin de
          sa nouvelle colonne ;
        - un changement des assignés ou du groupe efface ``pris_par`` ;
        - la sortie de ``idee`` sans ``nature`` applique la nature par défaut
          du projet final.
        """
        _verifier_champs(changements, _CHAMPS_TICKET)
        return await self._async_ecrire_ticket(
            ticket_id, version_attendue, origine, changements
        )

    async def async_prendre_ticket(
        self,
        ticket_id: str,
        membre_id: str,
        *,
        version_attendue: int | None = None,
        origine: Origine | None = None,
    ) -> Ticket:
        """« C'est moi » : le membre devient le seul assigné et ``pris_par``.

        Les droits (groupe, ticket non pris, statut) sont contrôlés par
        l'appelant (``droits.verifier_prise``). Le modèle refuse un ticket
        sans groupe. Le groupe et le statut sont conservés.
        """
        return await self._async_ecrire_ticket(
            ticket_id,
            version_attendue,
            origine,
            {"assignes": [membre_id], "pris_par": membre_id},
        )

    async def async_rendre_ticket(
        self,
        ticket_id: str,
        membre_id: str,
        *,
        version_attendue: int | None = None,
        origine: Origine | None = None,
    ) -> Ticket:
        """Rend au groupe un ticket que le membre a pris lui-même.

        Le ticket revient sans assigné, ``groupe`` et statut conservés. Les
        autres conditions (statut ``a_faire``...) sont contrôlées par
        l'appelant (``droits.verifier_rendu``). Un ticket que ce membre n'a
        pas pris lui-même lève ``ConflitEtat``.
        """
        actuel = self._ticket_modifiable(ticket_id, version_attendue)
        if actuel.pris_par is None or actuel.pris_par != membre_id:
            raise ConflitEtat("Ce ticket n'a pas été pris par ce membre.")
        return await self._async_ecrire_ticket(
            ticket_id,
            version_attendue,
            origine,
            {"assignes": [], "pris_par": None},
        )

    async def _async_ecrire_ticket(
        self,
        ticket_id: str,
        version_attendue: int | None,
        origine: Origine | None,
        changements: Mapping[str, Any],
    ) -> Ticket:
        """Écriture commune des modifications de ticket (invariants de statut).

        ``changements`` peut contenir ``pris_par``, que seules la prise et le
        rendu fixent ; sinon, un changement des assignés ou du groupe l'efface.
        """
        actuel = self._ticket_modifiable(ticket_id, version_attendue)
        maintenant = self._maintenant()
        donnees = {
            **actuel.as_dict(),
            **{cle: _en_dict(valeur) for cle, valeur in changements.items()},
            "maj_le": maintenant,
            "version": actuel.version + 1,
            # Lot P3-g : recalculée plus bas (_verification_ecrite).
            "verification": None,
        }
        if "pris_par" not in changements and (
            _CHAMPS_EFFACANT_PRISE & changements.keys()
        ):
            donnees["pris_par"] = None
        if "statut" in changements and "attente" not in changements:
            nouveau_statut = changements["statut"]
            if nouveau_statut != Statut.EN_ATTENTE:
                donnees["attente"] = None
        ticket = Ticket.from_dict(donnees)
        # P2-b : relance_faite est géré ici. Il est gardé tant que relance_le
        # ne change pas, et remis à faux sinon (3.8 de l'analyse).
        if "attente" in changements and ticket.attente is not None:
            garde = (
                actuel.attente is not None
                and actuel.attente.relance_le == ticket.attente.relance_le
                and actuel.attente.relance_faite
            )
            ticket = dataclasses.replace(
                ticket,
                attente=dataclasses.replace(ticket.attente, relance_faite=garde),
            )
        # Lot P3-b : une envie qui quitte « Idées », par n'importe quelle voie,
        # est validée. Ses étoiles réservées sont débitées (état debitee), et
        # sa nature reste obligatoire : une envie ne rapporte jamais d'étoile.
        sortie_idee = actuel.statut == Statut.IDEE and ticket.statut != Statut.IDEE
        debit = False
        if sortie_idee and ticket.envie is not None:
            ticket = dataclasses.replace(ticket, nature=Nature.OBLIGATOIRE)
            if ticket.envie.etat == EtatEnvie.RESERVEE:
                ticket = dataclasses.replace(
                    ticket,
                    envie=dataclasses.replace(ticket.envie, etat=EtatEnvie.DEBITEE),
                )
                debit = True
        self._verifier_ticket(ticket)
        if ticket.projet != actuel.projet:
            self._verifier_projet_actif(ticket.projet)
        self._verifier_references_actives(ticket, actuel)
        # Sortie de « Idées » (validation, déplacement ou modification par un
        # parent) : la nature d'une idée n'a été choisie par personne (une idée
        # d'enfant est obligatoire) ; elle prend celle du projet final, sauf si
        # la même écriture la fixe. Pas pour une envie (ci-dessus).
        if sortie_idee and ticket.envie is None and "nature" not in changements:
            ticket = dataclasses.replace(
                ticket, nature=self._projets[ticket.projet].nature_par_defaut
            )

        if ticket.statut != actuel.statut:
            if "ordre" not in changements:
                ticket = dataclasses.replace(
                    ticket, ordre=self._fin_de_colonne(ticket.statut, sauf=ticket_id)
                )
            if ticket.statut == Statut.FAIT:
                ticket = dataclasses.replace(ticket, fait_le=maintenant)
            elif actuel.statut == Statut.FAIT:
                ticket = dataclasses.replace(ticket, fait_le=None)

        # Lot P3-b : gains et retraits dus au changement (rapprochement par
        # ticket et par enfant, 3.1.3). Lot P3-g : l'étoile d'un enfant soumis
        # attend un parent quand le geste n'en vient pas ; le champ
        # ``verification`` suit (attente neuve, filtrée, abandonnée).
        ticket, rapproches = self._verification_ecrite(
            actuel, ticket, origine, maintenant
        )
        ticket = self._avec_sursis(actuel, ticket)

        self._tickets[ticket_id] = ticket
        lot = [self._changement_ticket(Action.MODIFIE, ticket, actuel)]
        # Lot P3-h : une envie proposée « Une seule fois » sort de la liste
        # quand la demande est accordée, dans la même publication.
        lot.extend(self._sortir_envie_une_fois(actuel, ticket, maintenant))
        # Lot P3-a : la dernière carte d'une règle active passe en Fait (une
        # transition, pas un état) : la carte suivante est créée dans la même
        # écriture et la même publication (3.6). Toutes les voies passent ici :
        # glisser, fiche, case todo, action move_ticket.
        if actuel.statut != Statut.FAIT and ticket.statut == Statut.FAIT:
            lot.extend(
                self._generer_si_derniere(
                    ticket, base_apres_fin=dt_util.as_local(maintenant).date()
                )
            )
        # Lot P3-b : débit d'une envie validée, puis gains et retraits du
        # rapprochement. Les changements ``etoiles`` viennent en fin de lot.
        mouvements: list[MouvementEtoiles] = []
        if debit:
            mouvements.append(
                self._mouvement_envie(
                    ticket,
                    TypeMouvement.DEBIT,
                    CauseMouvement.VALIDEE,
                    origine,
                    maintenant,
                )
            )
        mouvements.extend(rapproches)
        lot.extend(self._appliquer_mouvements(mouvements))
        self._publier(lot, origine)
        await self._async_sauver()
        return ticket

    async def async_archiver_ticket(
        self,
        ticket_id: str,
        archive: bool = True,
        *,
        version_attendue: int | None = None,
        origine: Origine | None = None,
        ecarter: bool = False,
    ) -> Ticket:
        """Archive (``archive_le`` = maintenant) ou désarchive un ticket.

        Archiver un ticket déjà archivé, ou désarchiver un ticket qui ne l'est
        pas, lève ``ConflitEtat``.

        Lot P3-a : archiver la carte ouverte d'une règle active sans l'avoir
        faite passe à la carte suivante (``_sauter_si_derniere``).
        Désarchiver ne génère ni ne retire rien. Lot P3-j : désarchiver
        efface la marque ``retiree`` ; une carte dont le jour est passé a un
        sursis jusqu'au minuit suivant.

        Lot P3-b : archiver une envie réservée rend ses étoiles (cause
        ``ecartee`` avec ``ecarter``, sinon ``archivee``). Archiver ou
        désarchiver un ticket fait ne retire ni ne rend aucune étoile.
        """
        actuel = self._ticket_modifiable(
            ticket_id, version_attendue, archive_permis=True
        )
        if archive and actuel.archive_le is not None:
            raise ConflitEtat("Ce ticket est déjà archivé.")
        if not archive and actuel.archive_le is None:
            raise ConflitEtat("Ce ticket n'est pas archivé.")
        maintenant = self._maintenant()
        local = dt_util.as_local(maintenant)
        envies_avant = self._envies_jour_comparees(local)
        mouvements: list[MouvementEtoiles] = []
        if archive:
            ticket, mouvements = self._archiver_en_memoire(
                actuel,
                CauseMouvement.ECARTEE if ecarter else CauseMouvement.ARCHIVEE,
                origine,
                maintenant,
            )
        else:
            ticket = self._avec_sursis(
                actuel,
                self._remplacer_ticket(
                    actuel, archive_le=None, retiree=False, maj_le=maintenant
                ),
            )
            self._tickets[ticket_id] = ticket
        action = Action.ARCHIVE if archive else Action.DESARCHIVE
        lot = [self._changement_ticket(action, ticket, actuel)]
        if archive:
            lot.extend(self._sauter_si_derniere(actuel))
        lot.extend(self._appliquer_mouvements(mouvements))
        # Lot P3-k : désarchiver une demande refusée reprend sa place ;
        # l'archiver de nouveau la libère, sans mouvement dans les deux cas.
        lot.extend(self._comptes_envies_changes(envies_avant, local, lot))
        self._publier(lot, origine)
        await self._async_sauver()
        return ticket

    def _archiver_en_memoire(
        self,
        actuel: Ticket,
        cause: CauseMouvement,
        origine: Origine | None,
        maintenant: datetime,
        reserves: dict[str, int] | None = None,
        **champs: Any,
    ) -> tuple[Ticket, list[MouvementEtoiles]]:
        """Archive un ticket en mémoire, **sans publier** (voie unique).

        Lot P3-g : archiver un ticket à vérifier abandonne l'attente, sans
        étoile (elle n'avait pas été créditée). Lot P3-b : une envie réservée
        rend ses étoiles (mouvements renvoyés, à appliquer par l'appelant).
        Lot P3-j : ``champs`` complète l'écriture (``retiree`` du retrait
        automatique) ; un ticket archivé n'a plus de sursis.
        """
        ticket = self._abandonner_attente(
            self._remplacer_ticket(
                actuel,
                archive_le=maintenant,
                maj_le=maintenant,
                sursis_le=None,
                **champs,
            )
        )
        archive, mouvements = self._rembourser_si_reservee(
            actuel, ticket, cause, origine, maintenant, reserves
        )
        assert archive is not None
        self._tickets[archive.id] = archive
        return archive, mouvements

    async def async_archiver_tickets(
        self, ticket_ids: Iterable[str], *, origine: Origine | None = None
    ) -> list[Ticket]:
        """Archive plusieurs tickets en une seule écriture (lot P2-a, 3.6).

        Tous les tickets sont contrôlés d'abord (existants, non archivés) : un
        seul refus et rien n'est archivé. Une publication (une action
        ``archive`` par ticket) et une sauvegarde. Les doublons sont ignorés.
        Sert aussi à l'action ``archive_done`` et au travail quotidien (P2-b).

        Lot P3-a : une carte ouverte de règle active, archivée sans être
        faite (retrait d'une liste ``todo``), passe à la suivante, dans la
        même publication.
        """
        actuels: list[Ticket] = []
        for ident in dict.fromkeys(ticket_ids):
            actuel = self.ticket(ident)
            if actuel.archive_le is not None:
                raise ConflitEtat(f"Le ticket {actuel.titre} est déjà archivé.")
            actuels.append(actuel)
        if not actuels:
            return []
        maintenant = self._maintenant()
        local = dt_util.as_local(maintenant)
        envies_avant = self._envies_jour_comparees(local)
        nouveaux: list[Ticket] = []
        lot: list[Changement] = []
        mouvements: list[MouvementEtoiles] = []
        # Les remboursements ne s'appliquent qu'après la boucle : les réservés
        # sont décomptés au fil de la boucle, pour qu'aucun ne passe sous
        # zéro (relecture P3-b, M7 : fichier modifié à la main).
        reserves = dict(self._reserves)
        for actuel in actuels:
            ticket, rendus = self._archiver_en_memoire(
                actuel, CauseMouvement.ARCHIVEE, origine, maintenant, reserves
            )
            mouvements.extend(rendus)
            nouveaux.append(ticket)
            lot.append(self._changement_ticket(Action.ARCHIVE, ticket, actuel))
            lot.extend(self._sauter_si_derniere(actuel))
        lot.extend(self._appliquer_mouvements(mouvements))
        lot.extend(self._comptes_envies_changes(envies_avant, local, lot))
        self._publier(lot, origine)
        await self._async_sauver()
        return nouveaux

    async def async_relancer_tickets(
        self, ticket_ids: Iterable[str], *, origine: Origine | None = None
    ) -> list[Ticket]:
        """Relance des tickets en attente, en une écriture (lot P2-b, 3.8).

        Tous les tickets sont contrôlés d'abord (existants, non archivés, en
        attente, pas encore relancés) : un seul refus (``ConflitEtat``) et
        rien ne change. Chaque ticket reste en attente avec son motif, passe
        en tête de la colonne (dans l'ordre reçu) et ``relance_faite`` devient
        vrai. Une publication (une action ``modifie`` par ticket) et une
        sauvegarde. Les doublons sont ignorés.
        """
        actuels: list[Ticket] = []
        for ident in dict.fromkeys(ticket_ids):
            actuel = self.ticket(ident)
            if actuel.archive_le is not None:
                raise ConflitEtat(f"Le ticket {actuel.titre} est archivé.")
            if actuel.statut != Statut.EN_ATTENTE or actuel.attente is None:
                raise ConflitEtat(f"Le ticket {actuel.titre} n'est pas en attente.")
            if actuel.attente.relance_faite:
                raise ConflitEtat(f"Le ticket {actuel.titre} est déjà relancé.")
            actuels.append(actuel)
        if not actuels:
            return []
        ordres = [
            t.ordre
            for t in self._tickets.values()
            if t.statut == Statut.EN_ATTENTE and t.archive_le is None
        ]
        tete = min(ordres) if ordres else 1.0
        maintenant = self._maintenant()
        nouveaux: list[Ticket] = []
        lot: list[Changement] = []
        for rang, actuel in enumerate(actuels):
            assert actuel.attente is not None
            ticket = self._remplacer_ticket(
                actuel,
                attente=dataclasses.replace(actuel.attente, relance_faite=True),
                ordre=tete - len(actuels) + rang,
                maj_le=maintenant,
            )
            self._tickets[ticket.id] = ticket
            nouveaux.append(ticket)
            lot.append(self._changement_ticket(Action.MODIFIE, ticket, actuel))
        self._publier(lot, origine)
        await self._async_sauver()
        return nouveaux

    async def async_supprimer_ticket(
        self,
        ticket_id: str,
        *,
        version_attendue: int | None = None,
        origine: Origine | None = None,
    ) -> None:
        """Supprime un ticket, archivé ou non.

        Lot P3-a : supprimer la carte ouverte d'une règle active sans l'avoir
        faite passe à la carte suivante, dans la même publication.

        Lot P3-b : supprimer une envie réservée rend ses étoiles ; supprimer
        un ticket fait ne retire aucune étoile (le journal garde son titre).
        """
        actuel = self._ticket_modifiable(
            ticket_id, version_attendue, archive_permis=True
        )
        maintenant = self._maintenant()
        local = dt_util.as_local(maintenant)
        envies_avant = self._envies_jour_comparees(local)
        _, mouvements = self._rembourser_si_reservee(
            actuel, None, CauseMouvement.SUPPRIMEE, origine, maintenant
        )
        del self._tickets[ticket_id]
        # Lot P3-p (Q1) : la référence part avec le ticket.
        self._references.pop(ticket_id, None)
        lot = [self._changement_ticket(Action.SUPPRIME, None, actuel)]
        lot.extend(self._sauter_si_derniere(actuel))
        lot.extend(self._appliquer_mouvements(mouvements))
        lot.extend(self._comptes_envies_changes(envies_avant, local, lot))
        self._publier(lot, origine)
        await self._async_sauver()

    async def async_verifier_coup_de_main(
        self,
        ticket_id: str,
        *,
        decision: DecisionVerification | str,
        mot: str | None = None,
        version_attendue: int | None = None,
        jeton: str | None = None,
        origine: Origine | None = None,
    ) -> tuple[Ticket, list[str]]:
        """Valide ou refuse un coup de main à vérifier (lot P3-g, 3.4).

        Les droits (parents seulement) sont contrôlés par l'appelant
        (``droits.verifier_verification``). Contrôles, dans l'ordre : ticket
        introuvable, archivé (``ConflitEtat``), version périmée
        (``ConflitVersion``, si ``version_attendue`` est fourni), décision
        inconnue, mot ; puis le ticket doit attendre une vérification, du
        jeton ``jeton`` s'il est fourni (bouton d'une notification), sinon
        ``ConflitEtat``.

        - ``valider`` : refusé quand les étoiles sont en pause (l'attente
          reste) ; chaque enfant de l'attente encore dû gagne son étoile (une
          fois par paire), avec le parent pour auteur ; l'attente s'efface ;
        - ``pas_encore`` : la carte revient en fin de « À faire », sans
          étoile, avec le mot et son auteur ; le rapprochement s'applique
          (un enfant non soumis déjà crédité subit le retrait) ; la carte
          suivante attendue d'une tâche récurrente ne naîtra pas (3.6).

        Une publication, une sauvegarde. Renvoie le ticket et les gagnants.
        """
        actuel = self._ticket_modifiable(ticket_id, version_attendue)
        try:
            choix = DecisionVerification(decision)
        except ValueError:
            permis = ", ".join(d.value for d in DecisionVerification)
            raise ErreurValidation(
                f"decision : valeur {decision!r} hors liste ({permis})", "decision"
            ) from None
        mot_propre = nettoyer_mot(mot)
        if choix is DecisionVerification.VALIDER and mot_propre is not None:
            raise ErreurValidation(MSG_MOT_VALIDER, "mot")
        attente = _attente(actuel)
        if attente is None or (jeton is not None and jeton != attente.id):
            raise ConflitEtat(MSG_PLUS_EN_ATTENTE)
        maintenant = self._maintenant()
        par = None if origine is None else origine.membre_id
        if choix is DecisionVerification.VALIDER:
            if not self._reglages.etoiles_actives:
                raise ConflitEtat(MSG_ETOILES_EN_PAUSE)
            mouvements = calcul_etoiles.gains_de_validation(
                actuel,
                membres=self._membres,
                reglages=self._reglages,
                credits=self._credits,
                par=par,
                maintenant=maintenant,
                nouvel_id=self._nouvel_id,
            )
            ticket = self._remplacer_ticket(
                actuel, verification=None, maj_le=maintenant
            )
            gagnants = [m.membre for m in mouvements]
            etape = EtapeVerif(
                ticket_id=ticket_id,
                etape=EtapeVerification.VALIDEE.value,
                jeton=attente.id,
                enfants=attente.enfants,
                gagnants=tuple(gagnants),
            )
            self._tickets[ticket_id] = ticket
            lot = [self._changement_ticket(Action.MODIFIE, ticket, actuel)]
        else:
            ticket = self._remplacer_ticket(
                actuel,
                statut=Statut.A_FAIRE,
                ordre=self._fin_de_colonne(Statut.A_FAIRE, sauf=ticket_id),
                fait_le=None,
                verification=Verification(
                    etat=EtatVerification.REFUSEE,
                    par=par,
                    le=maintenant,
                    mot=mot_propre,
                ),
                maj_le=maintenant,
            )
            ticket.valider()
            # Lot P3-j (repli Q2) : refusée après son jour, la carte reste
            # jusqu'au minuit suivant.
            ticket = self._avec_sursis(actuel, ticket)
            # Rapprochement ordinaire d'une sortie de Fait : les enfants
            # retenus n'ont rien reçu, un enfant non soumis crédité perd son
            # étoile (règle actuelle, repli Q7).
            mouvements = calcul_etoiles.rapprocher(
                actuel,
                ticket,
                membres=self._membres,
                reglages=self._reglages,
                credits=self._credits,
                disponibles=self._disponibles,
                par=par,
                maintenant=maintenant,
                nouvel_id=self._nouvel_id,
            )
            gagnants = []
            etape = EtapeVerif(
                ticket_id=ticket_id,
                etape=EtapeVerification.REFUSEE.value,
                jeton=attente.id,
                enfants=attente.enfants,
                mot=mot_propre,
            )
            self._tickets[ticket_id] = ticket
            lot = [self._changement_ticket(Action.MODIFIE, ticket, actuel)]
            lot.extend(self._effacer_attendue_si_derniere(ticket, maintenant))
        lot.extend(self._appliquer_mouvements(mouvements))
        self._publier(lot, origine, {ticket_id: etape})
        await self._async_sauver()
        return ticket, gagnants

    def _effacer_attendue_si_derniere(
        self, ticket: Ticket, maintenant: datetime
    ) -> list[Changement]:
        """Refus de la dernière carte d'une règle qui attend la suivante (3.6).

        La date attendue s'efface : il ne reste qu'une carte ouverte, et la
        série repart quand cette carte repasse dans Fait. Une carte suivante
        déjà née reste (deux cartes ouvertes, comme la Q3 de P3-a) ; une
        règle terminée ou arrêtée ne change pas.
        """
        if ticket.recurrence_id is None:
            return []
        regle = self._recurrences.get(ticket.recurrence_id)
        if (
            regle is None
            or not regle.active
            or regle.attendue_le is None
            or ticket.occurrence != regle.derniere_occurrence
        ):
            return []
        nouvelle = dataclasses.replace(
            regle, attendue_le=None, version=regle.version + 1, maj_le=maintenant
        )
        self._recurrences[regle.id] = nouvelle
        return [self._changement_regle(Action.MODIFIE, nouvelle, regle)]

    # ------------------------------------------------------------------
    # Règles de récurrence (lot P3-a : les cartes sont générées ici)
    # ------------------------------------------------------------------
    #
    # Toute génération se fait dans la même écriture que le geste qui la
    # déclenche, sans ``await`` avant l'unique ``_publier`` : l'invariant de
    # concurrence tient, et une seule publication contient la carte touchée,
    # la carte créée puis la règle (ancres, version).

    def _actifs(self) -> frozenset[str]:
        """Identifiants des membres non archivés (rotation)."""
        return frozenset(m.id for m in self._membres.values() if not m.archive)

    def derniere_carte(self, regle: RegleRecurrence) -> Ticket | None:
        """La carte de numéro ``derniere_occurrence``, si elle existe encore."""
        if regle.derniere_occurrence == 0:
            return None
        return next(
            (
                t
                for t in self._tickets.values()
                if t.recurrence_id == regle.id
                and t.occurrence == regle.derniere_occurrence
            ),
            None,
        )

    def carte_ouverte(self, regle: RegleRecurrence) -> Ticket | None:
        """La dernière carte générée, si elle n'est ni archivée ni faite."""
        carte = self.derniere_carte(regle)
        if carte is None or carte.archive_le is not None or carte.statut == Statut.FAIT:
            return None
        return carte

    def nb_faites(self, recurrence_id: str) -> int:
        """Cartes de la règle passées en Fait (``fait_le``), archivées comprises."""
        return sum(
            1
            for t in self._tickets.values()
            if t.recurrence_id == recurrence_id and t.fait_le is not None
        )

    def nb_retirees(self, recurrence_id: str) -> int:
        """Cartes de la règle retirées sans avoir été faites (lot P3-j)."""
        return sum(
            1
            for t in self._tickets.values()
            if t.recurrence_id == recurrence_id and t.retiree
        )

    def _ancres(
        self, regle: RegleRecurrence, aujourd_hui: date
    ) -> tuple[date, str | None]:
        """(date prévue, membre prévu) de la dernière carte, avec le repli de 4.3.

        Ancres nulles (fichier migré, retour arrière puis retour) :
        - date : l'échéance de la dernière carte si elle existe encore,
          sinon aujourd'hui ;
        - membre : le premier assigné de cette carte s'il est dans la
          rotation, sinon aucun (le suivant sera le premier de la liste).
        """
        jour = regle.derniere_date
        membre = regle.dernier_membre
        if jour is None or (membre is None and regle.qui.mode == ModeQui.TOUR_DE_ROLE):
            carte = self.derniere_carte(regle)
            if jour is None:
                jour = (
                    carte.echeance.date
                    if carte is not None and carte.echeance is not None
                    else aujourd_hui
                )
            if (
                membre is None
                and carte is not None
                and carte.assignes
                and carte.assignes[0] in regle.qui.membres
            ):
                membre = carte.assignes[0]
        return jour, membre

    def _regle_de_derniere_carte(self, ticket: Ticket) -> RegleRecurrence | None:
        """La règle **active** dont ``ticket`` est la dernière carte générée.

        Lot P3-d : une règle qui a déjà une date attendue ne génère plus rien
        (carte remise de Fait à En cours puis refaite, ou supprimée pendant
        l'attente) : la suivante est déjà prévue.
        """
        if ticket.recurrence_id is None:
            return None
        regle = self._recurrences.get(ticket.recurrence_id)
        if (
            regle is None
            or not regle.active
            or ticket.occurrence != regle.derniere_occurrence
            or regle.attendue_le is not None
        ):
            return None
        return regle

    @staticmethod
    def _changement_regle(
        action: Action, regle: RegleRecurrence | None, avant: RegleRecurrence | None
    ) -> Changement:
        ident = regle.id if regle is not None else avant.id  # type: ignore[union-attr]
        return Changement(
            collection=Collection.RECURRENCE,
            action=action,
            id=ident,
            objet=regle,
            avant=avant,
        )

    def _construire_carte(
        self,
        regle: RegleRecurrence,
        numero: int,
        jour: date,
        assignes: tuple[str, ...],
        groupe: str | None,
        maintenant: datetime,
        *,
        cree_par: str | None = None,
        systeme: bool = True,
        annonce_differee: bool = False,
    ) -> Ticket:
        """Carte générée (3.6.3), validée comme toute création, **sans publier**.

        ``annonce_differee`` (lot P3-d) : carte née d'un passage de nuit,
        annoncée aux parents au passage de 8 h. Seul endroit qui le pose.

        La règle doit déjà être dans ``self._recurrences`` (référence
        contrôlée). Lève ``ErreurValidation`` (projet archivé, groupe
        archivé...).
        """
        modele = regle.modele
        projet = self._projets.get(modele.projet)
        if projet is None:
            raise ErreurValidation(
                f"modele.projet : référence inconnue {modele.projet}", "modele.projet"
            )
        ticket = Ticket(
            id=uuid.uuid4().hex,
            titre=modele.titre,
            description=modele.description,
            projet=modele.projet,
            statut=Statut.A_FAIRE,
            assignes=assignes,
            groupe=groupe,
            priorite=modele.priorite,
            echeance=Echeance(date=jour, heure=modele.heure),
            etiquettes=modele.etiquettes,
            ordre=self._fin_de_colonne(Statut.A_FAIRE),
            recurrence_id=regle.id,
            occurrence=numero,
            cree_par=cree_par,
            cree_le=maintenant,
            maj_le=maintenant,
            picto=modele.picto,
            nature=modele.nature or projet.nature_par_defaut,
            cree_par_systeme=systeme,
            annonce_differee=annonce_differee,
        )
        self._verifier_ticket(ticket)
        self._verifier_projet_actif(ticket.projet)
        self._verifier_references_actives(ticket)
        return ticket

    @staticmethod
    def _carte_due(jour: date, regle: RegleRecurrence, local: datetime) -> bool:
        """La carte prévue le ``jour`` doit-elle exister à l'instant ``local`` ?

        Règle unique de toutes les voies « le jour même » (lot P3-i) : passage
        en Fait, saut, reprise, création, modification, naissances, réparation.

        - jour passé : oui (rattrapage, repli Q3) ;
        - jour futur : non ;
        - aujourd'hui : oui sans heure d'apparition (minuit, P3-d) ; avec une
          heure, oui dès l'instant ``instant_apparition(jour, heure)``.
        """
        aujourd_hui = local.date()
        if jour != aujourd_hui:
            return jour < aujourd_hui
        if regle.heure_apparition is None:
            return True
        assert local.tzinfo is not None
        # Comparaison en UTC : entre deux heures du même fuseau, Python ignore
        # ``fold`` ; le jour du passage à l'heure d'hiver, 02:10 (second
        # passage) serait vu avant 02:30 (premier passage).
        instant = moteur.instant_apparition(jour, regle.heure_apparition, local.tzinfo)
        return local.astimezone(UTC) >= instant.astimezone(UTC)

    def prochaine_apparition(self, maintenant: datetime) -> datetime | None:
        """Plus proche instant (UTC), strictement après ``maintenant``, où naît
        une carte attendue d'une règle active qui a une heure d'apparition.

        Sert à la minuterie d'apparition du travail planifié (lot P3-i). None :
        aucune règle n'attend une heure. Un instant déjà passé n'est jamais
        renvoyé : la carte due est rattrapée par le prochain passage (filets
        de minuit, de 08:00 et du démarrage), sans boucle.
        """
        fuseau = dt_util.get_default_time_zone()
        prochain: datetime | None = None
        for regle in self._recurrences.values():
            if (
                not regle.active
                or regle.attendue_le is None
                or regle.heure_apparition is None
                or regle.apparition != Apparition.LE_JOUR_MEME
            ):
                continue
            instant = moteur.instant_apparition(
                regle.attendue_le, regle.heure_apparition, fuseau
            ).astimezone(UTC)
            if instant > maintenant and (prochain is None or instant < prochain):
                prochain = instant
        return prochain

    def _suivante(
        self,
        regle: RegleRecurrence,
        *,
        base_apres_fin: date,
        avant: RegleRecurrence | None = None,
        differer_annonce: bool = False,
    ) -> tuple[list[Changement], Ticket | None]:
        """Génère la carte suivante de ``regle``, en mémoire, sans publier.

        Renvoie les changements à ajouter au lot (carte créée puis règle) et
        la carte. Fin atteinte : aucune carte, la règle est terminée
        (``active`` faux, ``terminee_le``). Génération impossible (fichier
        modifié à la main, projet archivé avant ce lot) : aucune carte, la
        règle est arrêtée et un avertissement est journalisé (3.6.4) ; le
        geste qui l'a déclenchée réussit quand même.

        Lot P3-d : en mode « le jour même », une date suivante plus tard
        qu'aujourd'hui (date locale de HA) ne crée aucune carte : la règle
        retient la date attendue (``attendue_le``), et la carte naîtra ce
        jour-là (``async_faire_naitre_cartes``). La fin est décidée ici,
        même quand la carte ne naîtrait que plus tard.

        Lot P3-i : une date d'aujourd'hui dont l'heure d'apparition n'est pas
        passée est retenue de la même façon (``_carte_due``) ; la carte naîtra
        à l'heure.
        """
        maintenant = self._maintenant()
        local = dt_util.as_local(maintenant)
        numero = regle.derniere_occurrence + 1
        ancre_date, ancre_membre = self._ancres(regle, local.date())
        if regle.derniere_occurrence == 0:
            jour = moteur.premiere_date(regle, local)
        else:
            jour = moteur.date_suivante(
                regle, ancre=ancre_date, base_apres_fin=base_apres_fin, maintenant=local
            )
        precedente = regle if avant is None else avant
        if jour is None or moteur.fin_atteinte(regle, numero, jour):
            return self._terminer(regle, precedente, maintenant), None
        if regle.apparition == Apparition.LE_JOUR_MEME and not self._carte_due(
            jour, regle, local
        ):
            attente = dataclasses.replace(
                regle,
                attendue_le=jour,
                version=precedente.version + 1,
                maj_le=maintenant,
            )
            self._recurrences[regle.id] = attente
            return [self._changement_regle(Action.MODIFIE, attente, precedente)], None
        return self._generer(
            regle,
            numero=numero,
            jour=jour,
            ancre_membre=ancre_membre,
            precedente=precedente,
            maintenant=maintenant,
            differer_annonce=differer_annonce,
        )

    def _terminer(
        self,
        regle: RegleRecurrence,
        precedente: RegleRecurrence,
        maintenant: datetime,
    ) -> list[Changement]:
        """La fin est atteinte : règle terminée, sans carte ni date attendue."""
        terminee = dataclasses.replace(
            regle,
            active=False,
            terminee_le=maintenant,
            attendue_le=None,
            version=precedente.version + 1,
            maj_le=maintenant,
        )
        self._recurrences[regle.id] = terminee
        return [self._changement_regle(Action.MODIFIE, terminee, precedente)]

    def _generer(
        self,
        regle: RegleRecurrence,
        *,
        numero: int,
        jour: date,
        ancre_membre: str | None,
        precedente: RegleRecurrence,
        maintenant: datetime,
        differer_annonce: bool = False,
    ) -> tuple[list[Changement], Ticket | None]:
        """Crée la carte ``numero`` datée ``jour``, en mémoire, sans publier.

        Qui la fait se calcule ici, avec les membres actifs de l'instant ; le
        modèle est celui de la règle à cet instant. La règle avance
        (``derniere_occurrence``, ``derniere_date``, ``dernier_membre``) et
        perd sa date attendue, dans la même écriture que la carte.
        Génération impossible : règle arrêtée, avertissement (3.6.4).
        """
        version = precedente.version + 1
        assignes, groupe, membre = moteur.qui_de(regle, self._actifs(), ancre_membre)
        if regle.qui.mode != ModeQui.PREMIER and not assignes:
            _LOGGER.warning(
                "Kanban familial : tâche récurrente « %s » : aucun membre actif, "
                "carte créée sans assigné",
                regle.modele.titre,
            )
        self._recurrences[regle.id] = regle
        try:
            carte = self._construire_carte(
                regle,
                numero,
                jour,
                assignes,
                groupe,
                maintenant,
                annonce_differee=differer_annonce,
            )
        except ErreurValidation as err:
            _LOGGER.warning(
                "Kanban familial : tâche récurrente « %s » arrêtée : %s",
                regle.modele.titre,
                err,
            )
            arretee = dataclasses.replace(
                regle,
                active=False,
                attendue_le=None,
                version=version,
                maj_le=maintenant,
            )
            self._recurrences[regle.id] = arretee
            return [self._changement_regle(Action.MODIFIE, arretee, precedente)], None
        self._tickets[carte.id] = carte
        nouvelle = dataclasses.replace(
            regle,
            derniere_occurrence=numero,
            derniere_date=jour,
            dernier_membre=membre,
            attendue_le=None,
            version=version,
            maj_le=maintenant,
        )
        self._recurrences[regle.id] = nouvelle
        return [
            self._changement_ticket(Action.CREE, carte, None),
            self._changement_regle(Action.MODIFIE, nouvelle, precedente),
        ], carte

    def _naissance(
        self,
        regle: RegleRecurrence,
        *,
        avant: RegleRecurrence | None = None,
        differer_annonce: bool = False,
    ) -> tuple[list[Changement], Ticket | None]:
        """La carte attendue de ``regle`` naît, en mémoire, sans publier (P3-d).

        Elle est datée de ``attendue_le`` (sa date prévue, donc en retard
        après un arrêt de HA : repli Q2) et porte le numéro suivant. La fin
        est contrôlée de nouveau (règle changée entre-temps) : atteinte, la
        règle est terminée, sans carte. Sert au passage du travail planifié,
        au changement de mode et au recalcul qui tombe aujourd'hui.
        """
        assert regle.attendue_le is not None
        maintenant = self._maintenant()
        local = dt_util.as_local(maintenant)
        numero = regle.derniere_occurrence + 1
        jour = regle.attendue_le
        precedente = regle if avant is None else avant
        if moteur.fin_atteinte(regle, numero, jour):
            return self._terminer(regle, precedente, maintenant), None
        _, ancre_membre = self._ancres(regle, local.date())
        return self._generer(
            regle,
            numero=numero,
            jour=jour,
            ancre_membre=ancre_membre,
            precedente=precedente,
            maintenant=maintenant,
            differer_annonce=differer_annonce,
        )

    def _cartes_a_retirer(
        self, regle: RegleRecurrence, aujourd_hui: date
    ) -> list[Ticket]:
        """Cartes dépassées qu'une règle « retirer » doit retirer (P3-j, 5.2).

        Dans l'ordre des numéros. La règle est active ou terminée : une règle
        arrêtée par un parent garde sa carte.
        """
        if regle.si_depassee != SiDepassee.RETIRER or not (
            regle.active or regle.terminee_le is not None
        ):
            return []
        return sorted(
            (
                t
                for t in self._tickets.values()
                if t.recurrence_id == regle.id and moteur.est_a_retirer(t, aujourd_hui)
            ),
            key=lambda t: t.occurrence or 0,
        )

    def _retirer_depassees(
        self,
        regle: RegleRecurrence,
        *,
        origine: Origine | None,
        mouvements: list[MouvementEtoiles],
        avant: RegleRecurrence | None = None,
        differer_annonce: bool = False,
    ) -> tuple[list[Changement], Ticket | None, bool]:
        """Retire les cartes dépassées de ``regle``, **sans publier** (P3-j, 5.4).

        Chaque carte est archivée, marquée ``retiree``, sans changer de statut
        ni devenir faite. Si la dernière carte en fait partie, la règle avance
        dans la même écriture (``_suivante``) : rotation, numéro et fin comme
        pour une carte archivée à la main. Seule la base « après avoir été
        finie » diffère : la carte expire à la fin de son jour, la période
        part donc de son échéance (amendement R1). Une carte plus ancienne,
        ou une règle qui attend déjà sa carte, ne fait rien avancer.

        Les mouvements d'étoiles s'ajoutent à ``mouvements`` ; l'appelant les
        applique en fin de lot. Renvoie les changements, la carte créée et si
        la règle a avancé (elle est alors déjà dans le lot).
        """
        maintenant = self._maintenant()
        aujourd_hui = dt_util.as_local(maintenant).date()
        lot: list[Changement] = []
        derniere: Ticket | None = None
        for actuel in self._cartes_a_retirer(regle, aujourd_hui):
            ticket, rendus = self._archiver_en_memoire(
                actuel,
                CauseMouvement.ARCHIVEE,
                origine,
                maintenant,
                retiree=True,
                annonce_differee=False,
            )
            mouvements.extend(rendus)
            lot.append(self._changement_ticket(Action.ARCHIVE, ticket, actuel))
            if actuel.occurrence == regle.derniere_occurrence:
                derniere = actuel
        if derniere is None or not regle.active or regle.attendue_le is not None:
            return lot, None, False
        assert derniere.echeance is not None
        changements, carte = self._suivante(
            regle,
            base_apres_fin=derniere.echeance.date,
            avant=avant,
            differer_annonce=differer_annonce,
        )
        return [*lot, *changements], carte, True

    @staticmethod
    def _attendue_manquee(regle: RegleRecurrence, aujourd_hui: date) -> bool:
        """Règle « retirer » dont la carte attendue a manqué son jour (P3-j)."""
        return (
            regle.si_depassee == SiDepassee.RETIRER
            and regle.attendue_le is not None
            and regle.attendue_le < aujourd_hui
        )

    def _rattraper_attendue(
        self,
        regle: RegleRecurrence,
        *,
        avant: RegleRecurrence | None = None,
        differer_annonce: bool = False,
    ) -> tuple[list[Changement], Ticket | None]:
        """Carte attendue d'une règle « retirer » dont le jour est passé (P3-j, 5.5).

        HA était arrêté : la carte ne naît pas en retard. La date attendue
        devient la première date non passée de la règle, sans consommer ni
        numéro ni tour. Due, la carte naît ; sinon la règle l'attend ; la fin
        dépassée, la règle est terminée. **Sans publier.**
        """
        maintenant = self._maintenant()
        local = dt_util.as_local(maintenant)
        precedente = regle if avant is None else avant
        jour = moteur.premiere_date(regle, local)
        if jour is None or moteur.fin_atteinte(
            regle, regle.derniere_occurrence + 1, jour
        ):
            return self._terminer(regle, precedente, maintenant), None
        recalee = dataclasses.replace(
            regle,
            attendue_le=jour,
            version=precedente.version + 1,
            maj_le=maintenant,
        )
        if regle.apparition == Apparition.DES_QUE_FAITE or self._carte_due(
            jour, recalee, local
        ):
            return self._naissance(
                recalee, avant=precedente, differer_annonce=differer_annonce
            )
        self._recurrences[regle.id] = recalee
        return [self._changement_regle(Action.MODIFIE, recalee, precedente)], None

    def _arreter_si_illisible(self, regle: RegleRecurrence) -> list[Changement]:
        """Arrête une règle qui ne se calcule pas (fichier modifié à la main).

        Rien n'est calculé ; la règle est arrêtée avec un avertissement, comme
        une génération impossible (3.6.4), pour ne pas avertir à chaque
        passage. Règle valide : aucun changement.
        """
        try:
            regle.valider()
        except ErreurValidation as err:
            _LOGGER.warning(
                "Kanban familial : tâche récurrente « %s » arrêtée : %s",
                regle.modele.titre,
                err,
            )
            arretee = dataclasses.replace(
                regle,
                active=False,
                attendue_le=None,
                version=regle.version + 1,
                maj_le=self._maintenant(),
            )
            self._recurrences[regle.id] = arretee
            return [self._changement_regle(Action.MODIFIE, arretee, regle)]
        return []

    async def async_faire_naitre_cartes(
        self, *, differer_annonce: bool, origine: Origine | None = None
    ) -> list[Ticket]:
        """Retire les cartes dépassées (P3-j), puis crée les cartes attendues
        dues : date passée, ou aujourd'hui (P3-d) et heure d'apparition
        atteinte (P3-i, ``_carte_due``).

        Appelée par le travail planifié (minuit, 8 h, heure d'apparition,
        démarrage et rechargement). La sélection des règles et l'écriture se font dans le
        même tour de boucle (aucune attente avant ``_publier``) : une
        publication pour toutes les règles, une sauvegarde. Rien à faire : ni
        publication ni sauvegarde. Idempotente : la date attendue est effacée
        dans la même écriture que la création de la carte.

        ``differer_annonce`` : passage de nuit (avant 8 h) ; les cartes nées
        ne notifient pas tout de suite, elles sont annoncées à 8 h.

        **Réparation** (3.4.4) : une règle active sans carte ouverte ni date
        attendue (retour arrière en 1.0.0 puis retour, fichier modifié à la
        main) reçoit sa suite (date attendue, ou carte si elle tombe
        aujourd'hui), une seule fois.

        **Retrait** (lot P3-j) : les cartes dépassées des règles « retirer »
        sont archivées d'abord (``_retirer_depassees``) ; une règle qui vient
        d'avancer n'est pas reprise dans le même passage. Une carte attendue
        dont le jour est passé ne naît pas en retard
        (``_rattraper_attendue``).
        """
        local = self._maintenant_local()
        aujourd_hui = local.date()
        lot: list[Changement] = []
        cartes: list[Ticket] = []
        mouvements: list[MouvementEtoiles] = []
        for regle in list(self._recurrences.values()):
            if self._cartes_a_retirer(regle, aujourd_hui):
                # Une règle illisible est arrêtée, et sa carte reste.
                if regle.active and (arret := self._arreter_si_illisible(regle)):
                    lot.extend(arret)
                    continue
                retraits, carte, avancee = self._retirer_depassees(
                    regle,
                    origine=origine,
                    mouvements=mouvements,
                    differer_annonce=differer_annonce,
                )
                lot.extend(retraits)
                if carte is not None:
                    cartes.append(carte)
                if avancee:
                    continue
            if not regle.active:
                continue
            if self._attendue_manquee(regle, aujourd_hui):
                if arret := self._arreter_si_illisible(regle):
                    lot.extend(arret)
                    continue
                changements, carte = self._rattraper_attendue(
                    regle, differer_annonce=differer_annonce
                )
            elif regle.attendue_le is not None:
                if not self._carte_due(regle.attendue_le, regle, local):
                    continue
                changements, carte = self._naissance(
                    regle, differer_annonce=differer_annonce
                )
            elif self.carte_ouverte(regle) is None:
                if arret := self._arreter_si_illisible(regle):
                    lot.extend(arret)
                    continue
                derniere = self.derniere_carte(regle)
                base = (
                    dt_util.as_local(derniere.fait_le).date()
                    if derniere is not None and derniere.fait_le is not None
                    else aujourd_hui
                )
                _LOGGER.info(
                    "Kanban familial : tâche récurrente « %s » sans carte ni date "
                    "attendue ; date recalculée",
                    regle.modele.titre,
                )
                changements, carte = self._suivante(
                    regle, base_apres_fin=base, differer_annonce=differer_annonce
                )
            else:
                continue
            lot.extend(changements)
            if carte is not None:
                cartes.append(carte)
        if not lot:
            return []
        lot.extend(self._appliquer_mouvements(mouvements))
        self._publier(lot, origine)
        await self._async_sauver()
        return cartes

    async def async_annoncer_cartes(
        self, *, origine: Origine | None = None
    ) -> list[Ticket]:
        """Efface ``annonce_differee`` de toutes les cartes qui l'ont (P3-d, 3.5).

        Appelée au passage de 8 h (et au démarrage après 8 h). Le passage du
        drapeau de vrai à faux déclenche « À votre tour » (ou « Tâche à
        prendre ») pour une carte encore ouverte (``notifications``). Une
        publication et une sauvegarde ; rien à faire : ni l'une ni l'autre.
        """
        maintenant = self._maintenant()
        lot: list[Changement] = []
        nouveaux: list[Ticket] = []
        for actuel in list(self._tickets.values()):
            if not actuel.annonce_differee:
                continue
            ticket = self._remplacer_ticket(
                actuel, annonce_differee=False, maj_le=maintenant
            )
            self._tickets[ticket.id] = ticket
            nouveaux.append(ticket)
            lot.append(self._changement_ticket(Action.MODIFIE, ticket, actuel))
        if not lot:
            return []
        self._publier(lot, origine)
        await self._async_sauver()
        return nouveaux

    def _generer_si_derniere(
        self, ticket: Ticket, *, base_apres_fin: date
    ) -> list[Changement]:
        """Garde d'idempotence (3.6.2), puis carte suivante.

        L'appelant a vérifié la **transition** vers Fait. Il faut en plus que
        le ticket soit la dernière carte générée d'une règle active : remettre
        en Fait une ancienne carte, ou une carte déjà suivie d'une autre, ne
        génère rien et ne fait pas tourner la rotation deux fois.
        """
        regle = self._regle_de_derniere_carte(ticket)
        if regle is None:
            return []
        changements, _ = self._suivante(regle, base_apres_fin=base_apres_fin)
        return changements

    def _sauter_si_derniere(self, actuel: Ticket) -> list[Changement]:
        """Carte ouverte supprimée ou archivée sans être faite (3.7.3, repli Q1).

        On passe à l'occurrence suivante : en dates fixes, la date qui suit
        celle de la carte sautée ; en ``apres_fin``, aujourd'hui plus la
        période. Le tour passe au suivant, et la carte sautée ne compte pas
        comme faite (mais consomme son numéro, repli Q2).
        """
        if actuel.statut == Statut.FAIT or actuel.archive_le is not None:
            return []
        regle = self._regle_de_derniere_carte(actuel)
        if regle is None:
            return []
        changements, _ = self._suivante(
            regle, base_apres_fin=self._maintenant_local().date()
        )
        return changements

    @staticmethod
    def _verifier_dates_saisies(
        regle: RegleRecurrence,
        aujourd_hui: date,
        *,
        debut_saisi: bool,
        actuelle: RegleRecurrence | None = None,
    ) -> None:
        """Début et date de fin saisis : d'un an avant aujourd'hui à 5 ans après.

        Seules les dates **saisies** sont contrôlées : un début saisi
        (``debut_saisi``) différent de celui de la règle ``actuelle``, une
        date de fin nouvelle. Un début recalé par le gestionnaire, ou la date
        d'une règle ancienne renvoyée telle quelle, reste permis. Lève
        ``ErreurValidation`` (champ ``debut`` ou ``fin.date``).
        """
        mini, maxi = moteur.bornes_saisie(aujourd_hui)
        bornes = f"entre le {mini:%d/%m/%Y} et le {maxi:%d/%m/%Y}"
        if (
            debut_saisi
            and (actuelle is None or regle.debut != actuelle.debut)
            and not mini <= regle.debut <= maxi
        ):
            raise ErreurValidation(f"debut : choisissez un début {bornes}", "debut")
        fin = regle.fin.date if regle.fin.type == TypeFin.LE else None
        if (
            fin is not None
            and (actuelle is None or fin != actuelle.fin.date)
            and not mini <= fin <= maxi
        ):
            raise ErreurValidation(
                f"fin.date : choisissez une fin {bornes}", "fin.date"
            )

    def _verifier_recurrence(
        self, regle: RegleRecurrence, actuelle: RegleRecurrence | None = None
    ) -> RegleRecurrence:
        """Valide une règle et la renvoie avec sa RRULE sous forme canonique.

        Lot P2-a : une règle active (créée, modifiée ou réactivée) ne vise pas
        un membre ou un groupe archivé. Comme pour un ticket, seules les
        références **nouvelles** sont contrôlées : celles d'une règle déjà
        active (``actuelle``) restent permises. Une règle inactive n'est pas
        contrôlée : elle n'empêche pas l'archivage, et le contrôle aura lieu
        à sa réactivation.

        Lot P3-a : le projet du modèle d'une règle active n'est pas archivé
        (contrôlé quand la règle devient active ou change de projet).
        """
        regle.valider()
        self._verifier_membres_existent(regle.qui.membres, "qui.membres")
        self._verifier_reference(self._projets, regle.modele.projet, "modele.projet")
        self._verifier_reference(self._groupes, regle.modele.groupe, "modele.groupe")
        if regle.active:
            deja = actuelle if actuelle is not None and actuelle.active else None
            self._verifier_membres_actifs(
                regle.qui.membres,
                "qui.membres",
                deja=deja.qui.membres if deja is not None else (),
            )
            self._verifier_groupe_actif(
                regle.modele.groupe,
                ancien=deja.modele.groupe if deja is not None else None,
                champ="modele.groupe",
            )
            if (
                deja is None or deja.modele.projet != regle.modele.projet
            ) and self._projets[regle.modele.projet].archive:
                raise ErreurValidation(
                    f"modele.projet : le projet {regle.modele.projet} est archivé",
                    "modele.projet",
                )
        return dataclasses.replace(regle, regle=valider_rrule(regle.regle, regle.base))

    async def async_creer_recurrence(
        self,
        regle: str,
        debut: Any,
        qui: Any,
        modele: Any,
        *,
        base: str = "dates_fixes",
        fin: Any = None,
        active: bool = True,
        apparition: str = Apparition.LE_JOUR_MEME,
        heure_apparition: Any = None,
        si_depassee: str = SiDepassee.GARDER,
        cree_par: str | None = None,
        ticket_id: str | None = None,
        version_attendue: int | None = None,
        origine: Origine | None = None,
    ) -> RegleRecurrence:
        """Crée une règle **et** sa carte n° 1, en une publication (3.6, 3.9).

        Lot P3-d : en mode « le jour même » (``apparition``, par défaut), une
        première date plus tard qu'aujourd'hui ne crée pas de carte : la règle
        attend (``attendue_le``), et la carte n° 1 naîtra ce jour-là, créée
        par le système. Le rattachement d'un ticket ne change pas.

        Lot P3-i : une première date d'aujourd'hui dont l'heure d'apparition
        n'est pas passée est aussi seulement attendue (``_carte_due``) ; la
        carte n° 1 naîtra à l'heure.

        - ``debut`` nul : aujourd'hui (date locale de HA) ;
        - la carte n° 1 est créée en À faire, en fin de colonne, à la
          première date de la règle, par ``cree_par`` (un parent) ;
        - avec ``ticket_id`` (et ``version_attendue``), le ticket existant
          devient la carte n° 1 : il garde son échéance, ou reçoit la
          première date et l'heure du modèle. Un ticket en idée, fait,
          archivé ou déjà récurrent est refusé (``ConflitEtat``) ;
        - une règle créée inactive (appel interne) n'a pas de carte ;
        - une fin dépassée par la première carte est refusée
          (``ErreurValidation``, champ ``fin.date``).

        Publication : la règle (créée), puis la carte (créée, ou modifiée
        pour un ticket rattaché).
        """
        maintenant = self._maintenant()
        local = dt_util.as_local(maintenant)
        rattache: Ticket | None = None
        if ticket_id is not None:
            rattache = self._ticket_modifiable(ticket_id, version_attendue)
            if rattache.recurrence_id is not None:
                raise ConflitEtat("Ce ticket est déjà une tâche récurrente.")
            if rattache.statut == Statut.IDEE:
                raise ConflitEtat("Une idée se répète une fois validée.")
            if rattache.statut == Statut.FAIT:
                raise ConflitEtat("Ce ticket est fait.")
            if not active:
                raise ErreurValidation(
                    "active : un ticket ne se rattache qu'à une règle active", "active"
                )
        recurrence = RegleRecurrence.from_dict(
            {
                "id": uuid.uuid4().hex,
                "regle": regle,
                "debut": local.date() if debut is None else debut,
                "base": base,
                "qui": _en_dict(qui),
                "fin": _en_dict(fin) if fin is not None else FinRecurrence().as_dict(),
                "modele": _en_dict(modele),
                "derniere_occurrence": 0,
                "active": active,
                "cree_par": cree_par,
                "cree_le": maintenant,
                "maj_le": maintenant,
                "version": 1,
                "apparition": apparition,
                "heure_apparition": heure_apparition,
                "si_depassee": si_depassee,
            }
        )
        self._verifier_dates_saisies(recurrence, local.date(), debut_saisi=True)
        recurrence = self._verifier_recurrence(recurrence)
        if cree_par is not None and cree_par not in self._membres:
            raise ErreurValidation(f"cree_par : membre inconnu {cree_par}", "cree_par")
        if not active:
            self._recurrences[recurrence.id] = recurrence
            self._publier(
                [self._changement_regle(Action.CREE, recurrence, None)], origine
            )
            await self._async_sauver()
            return recurrence

        jour = moteur.premiere_date(recurrence, local)
        if rattache is not None and rattache.echeance is not None:
            jour = rattache.echeance.date
        if jour is None:
            raise ErreurValidation(
                "regle : aucune date dans les 20 prochaines années", "regle"
            )
        if moteur.fin_atteinte(recurrence, 1, jour):
            raise ErreurValidation(
                "fin.date : la fin est avant la première carte", "fin.date"
            )
        if (
            rattache is None
            and recurrence.apparition == Apparition.LE_JOUR_MEME
            and not self._carte_due(jour, recurrence, local)
        ):
            # Lot P3-d : la carte n° 1 est seulement attendue.
            recurrence = dataclasses.replace(recurrence, attendue_le=jour)
            self._recurrences[recurrence.id] = recurrence
            self._publier(
                [self._changement_regle(Action.CREE, recurrence, None)], origine
            )
            await self._async_sauver()
            return recurrence
        assignes, groupe, membre = moteur.qui_de(recurrence, self._actifs(), None)
        if (
            rattache is not None
            and recurrence.qui.mode == ModeQui.TOUR_DE_ROLE
            and rattache.assignes
            and rattache.assignes[0] in recurrence.qui.membres
        ):
            membre = rattache.assignes[0]
        recurrence = dataclasses.replace(
            recurrence, derniere_occurrence=1, derniere_date=jour, dernier_membre=membre
        )
        # La carte référence la règle : elle est insérée d'abord, puis retirée
        # si la carte est refusée (rien n'est publié entre les deux).
        self._recurrences[recurrence.id] = recurrence
        try:
            if rattache is None:
                carte = self._construire_carte(
                    recurrence,
                    1,
                    jour,
                    assignes,
                    groupe,
                    maintenant,
                    cree_par=cree_par,
                    systeme=False,
                )
                action = Action.CREE
            else:
                echeance = rattache.echeance or Echeance(
                    date=jour, heure=recurrence.modele.heure
                )
                carte = self._remplacer_ticket(
                    rattache,
                    recurrence_id=recurrence.id,
                    occurrence=1,
                    echeance=echeance,
                    maj_le=maintenant,
                )
                # Lot P3-j : déjà en retard, elle n'est pas retirée le jour même.
                carte = self._avec_sursis(rattache, carte)
                self._verifier_ticket(carte)
                action = Action.MODIFIE
        except ErreurValidation:
            del self._recurrences[recurrence.id]
            raise
        self._tickets[carte.id] = carte
        self._publier(
            [
                self._changement_regle(Action.CREE, recurrence, None),
                self._changement_ticket(action, carte, rattache),
            ],
            origine,
        )
        await self._async_sauver()
        return recurrence

    def _regle_modifiee(
        self,
        actuelle: RegleRecurrence,
        changements: Mapping[str, Any],
        local: datetime,
    ) -> RegleRecurrence:
        """Règle après ``changements`` (non validée), ancres recalées (3.7.1).

        - phase : si ``regle`` ou ``base`` change vraiment sans ``debut``,
          ``debut`` devient la date prévue de la carte ouverte (le recalcul
          de la carte ouverte la déplace ensuite, ``_recaler_carte_ouverte``),
          ou la date attendue d'une règle qui attend sa carte (P3-d) ;
        - rotation : si ``qui`` change, l'ancre est recalée
          (``recaler_rotation``) ;
        - ``qui``, ``fin`` et ``modele`` sont remplacés en entier.
        """
        ancre_date, ancre_membre = self._ancres(actuelle, local.date())
        donnees = {
            **actuelle.as_dict(),
            **{cle: _en_dict(valeur) for cle, valeur in changements.items()},
            "maj_le": self._maintenant(),
            "version": actuelle.version + 1,
        }
        if donnees.get("fin") is None:
            donnees["fin"] = {"type": TypeFin.JAMAIS}
        if "debut" not in changements or changements["debut"] is None:
            if _rythme_change(actuelle, changements):
                # P3-d : la carte attendue joue le rôle de la carte ouverte.
                donnees["debut"] = actuelle.attendue_le or ancre_date
            else:
                donnees["debut"] = actuelle.debut
        regle = RegleRecurrence.from_dict(donnees)
        if "qui" in changements:
            regle = dataclasses.replace(
                regle,
                dernier_membre=moteur.recaler_rotation(
                    actuelle.qui.membres, regle.qui.membres, ancre_membre
                ),
            )
        elif regle.dernier_membre is None and ancre_membre is not None:
            regle = dataclasses.replace(regle, dernier_membre=ancre_membre)
        if regle.derniere_date is None and regle.derniere_occurrence:
            regle = dataclasses.replace(regle, derniere_date=ancre_date)
        return regle

    def _date_carte_precedente(self, regle: RegleRecurrence) -> date | None:
        """Échéance de la carte qui précède la carte ouverte, si elle existe encore."""
        numero = regle.derniere_occurrence - 1
        precedente = next(
            (
                t
                for t in self._tickets.values()
                if t.recurrence_id == regle.id and t.occurrence == numero
            ),
            None,
        )
        if precedente is None or precedente.echeance is None:
            return None
        return precedente.echeance.date

    def _recaler_carte_ouverte(
        self,
        regle: RegleRecurrence,
        carte: Ticket,
        local: datetime,
        *,
        rythme: bool,
        heure_changee: bool,
        debut_saisi: bool,
    ) -> tuple[RegleRecurrence, Ticket | None]:
        """Carte ouverte recalée sur la nouvelle règle (``recalculer``, 3.7.1).

        - ``rythme`` (la RRULE ou la base a changé) : sa date devient la
          première date non passée de la nouvelle règle, en partant du plus
          tard d'aujourd'hui et du lendemain de la carte précédente (une
          occurrence déjà faite en avance n'est pas reprise) ; son heure
          devient celle du modèle. ``derniere_date`` et ``debut`` prennent
          la nouvelle date. Un ``debut`` saisi reste, et la date est cherchée
          dans **sa** phase (toutes les 2 semaines : ses semaines). Une date
          après la fin (« le … ») est refusée (``ConflitEtat``), sans rien
          écrire ;
        - sinon (« qui » seul, par exemple), ni sa date ni ``debut`` ne
          changent : la phase de la règle est gardée. Seule son heure suit
          celle du modèle, si elle a changé (``heure_changee``).

        Ses assignés et son groupe ne sont recalculés que si elle est en À
        faire et que personne ne l'a prise : une carte commencée garde ses
        assignés. La carte renvoyée est None si rien ne change.
        """
        champs: dict[str, Any] = {}
        jour: date | None = None
        if rythme:
            depart = local.date()
            precedente = self._date_carte_precedente(regle)
            if precedente is not None:
                depart = max(depart, precedente + timedelta(days=1))
            if debut_saisi:
                # La phase reste celle du début saisi (relecture, tour 2).
                jour = moteur.premiere_date(regle, local, depuis=depart)
            else:
                jour = moteur.premiere_date(
                    dataclasses.replace(regle, debut=depart), local
                )
            if jour is None:
                return regle, None
            if (
                regle.fin.type == TypeFin.LE
                and regle.fin.date is not None
                and jour > regle.fin.date
            ):
                raise ConflitEtat(_CARTE_APRES_FIN)
            champs["echeance"] = Echeance(date=jour, heure=regle.modele.heure)
        elif heure_changee and carte.echeance is not None:
            champs["echeance"] = Echeance(
                date=carte.echeance.date, heure=regle.modele.heure
            )
        membre = regle.dernier_membre
        if carte.statut == Statut.A_FAIRE and carte.pris_par is None:
            actifs = self._actifs()
            if regle.qui.mode == ModeQui.TOUR_DE_ROLE:
                if membre not in regle.qui.membres or membre not in actifs:
                    membre = moteur.membre_suivant(regle.qui.membres, actifs, membre)
                champs["assignes"] = (membre,) if membre is not None else ()
                champs["groupe"] = None
            elif regle.qui.mode == ModeQui.ENSEMBLE:
                champs["assignes"] = tuple(m for m in regle.qui.membres if m in actifs)
                champs["groupe"] = None
            else:
                champs["assignes"] = ()
                champs["groupe"] = regle.modele.groupe
        regle = dataclasses.replace(regle, dernier_membre=membre)
        if jour is not None:
            regle = dataclasses.replace(regle, derniere_date=jour)
            if not debut_saisi:
                regle = dataclasses.replace(regle, debut=jour)
        if all(getattr(carte, cle) == valeur for cle, valeur in champs.items()):
            return regle, None
        nouvelle_carte = self._avec_sursis(
            carte, self._remplacer_ticket(carte, **champs)
        )
        self._verifier_ticket(nouvelle_carte)
        self._verifier_references_actives(nouvelle_carte, carte)
        return regle, nouvelle_carte

    def _recaler_attendue(
        self,
        regle: RegleRecurrence,
        local: datetime,
        *,
        debut_saisi: bool,
        apercu: bool = False,
    ) -> RegleRecurrence:
        """Date attendue recalée sur un nouveau rythme (``recalculer``, P3-d).

        Même règle que la carte ouverte (``_recaler_carte_ouverte``) : la
        première date non passée de la nouvelle règle, à partir du plus tard
        d'aujourd'hui et du lendemain de la date prévue de la dernière carte
        créée ; dans la phase d'un début saisi, sinon ``debut`` prend la
        nouvelle date.

        Base « après avoir été finie » (relecture P3-d) : si la dernière
        carte a été faite, la date part de son passage en Fait (date locale)
        plus la nouvelle période, jamais dans le passé, comme
        ``date_suivante`` ; un début saisi plus tard l'emporte. Sinon (carte
        sautée, supprimée, règle qui attend sa carte n° 1), la règle
        ci-dessus.

        Une date après la fin « le … » est refusée, sans rien écrire :
        ``ConflitEtat`` à l'enregistrement, ``ErreurValidation`` du champ
        ``fin`` dans l'aperçu (``apercu``).
        """
        derniere = self.derniere_carte(regle) if regle.derniere_occurrence else None
        jour: date | None
        if (
            regle.base == BaseRecurrence.APRES_FIN
            and derniere is not None
            and derniere.fait_le is not None
        ):
            jour = moteur.date_suivante(
                regle,
                ancre=regle.derniere_date or local.date(),
                base_apres_fin=dt_util.as_local(derniere.fait_le).date(),
                maintenant=local,
            )
            if debut_saisi:
                jour = max(jour, regle.debut)
        else:
            depart = local.date()
            if regle.derniere_date is not None:
                depart = max(depart, regle.derniere_date + timedelta(days=1))
            if debut_saisi:
                jour = moteur.premiere_date(regle, local, depuis=depart)
            else:
                jour = moteur.premiere_date(
                    dataclasses.replace(regle, debut=depart), local
                )
        if jour is None:
            return regle
        if (
            regle.fin.type == TypeFin.LE
            and regle.fin.date is not None
            and jour > regle.fin.date
        ):
            if apercu:
                raise ErreurValidation(_PROCHAINE_APRES_FIN, "fin")
            raise ConflitEtat(_PROCHAINE_APRES_FIN)
        regle = dataclasses.replace(regle, attendue_le=jour)
        if not debut_saisi:
            regle = dataclasses.replace(regle, debut=jour)
        return regle

    def _verifier_reprise(self, regle: RegleRecurrence, local: datetime) -> None:
        """Reprise sans carte ouverte : la carte suivante doit exister (3.7.2).

        Lot P3-j : une carte ouverte que la reprise va retirer compte comme
        absente ; la suivante se calcule alors comme au retrait.
        """
        base = local.date()
        carte = self.carte_ouverte(regle)
        if carte is not None:
            if carte not in self._cartes_a_retirer(regle, local.date()):
                return
            assert carte.echeance is not None
            base = carte.echeance.date
        ancre_date, _ = self._ancres(regle, local.date())
        if regle.derniere_occurrence == 0:
            jour = moteur.premiere_date(regle, local)
        else:
            jour = moteur.date_suivante(
                regle, ancre=ancre_date, base_apres_fin=base, maintenant=local
            )
        if moteur.fin_atteinte(regle, regle.derniere_occurrence + 1, jour):
            raise ConflitEtat(
                "La fin de cette répétition est atteinte : changez la fin d'abord."
            )

    def _lot_reprise(
        self,
        regle: RegleRecurrence,
        avant: RegleRecurrence,
        origine: Origine | None,
        mouvements: list[MouvementEtoiles],
    ) -> list[Changement]:
        """Règle reprise : carte suivante tout de suite s'il n'y a plus de carte ouverte.

        Lot P3-j : les cartes dépassées d'une règle « retirer » partent
        d'abord, dans le même lot.

        ``regle`` est la règle active, à la version de ``avant`` + 1 ; si une
        carte est générée, c'est la génération qui porte la version.
        """
        retraits, _, avancee = self._retirer_depassees(
            regle, origine=origine, mouvements=mouvements, avant=avant
        )
        if avancee:
            return retraits
        if self.carte_ouverte(regle) is not None:
            self._recurrences[regle.id] = regle
            return [*retraits, self._changement_regle(Action.MODIFIE, regle, avant)]
        changements, _ = self._suivante(
            dataclasses.replace(regle, version=avant.version),
            base_apres_fin=self._maintenant_local().date(),
            avant=avant,
        )
        return [*retraits, *changements]

    async def async_modifier_recurrence(
        self,
        recurrence_id: str,
        *,
        version_attendue: int | None = None,
        recalculer_carte_ouverte: bool = False,
        origine: Origine | None = None,
        **changements: Any,
    ) -> RegleRecurrence:
        """Modifie une règle ; ``qui``, ``fin`` et ``modele`` sont remplacés en entier.

        La règle s'applique aux cartes **suivantes** : la carte ouverte ne
        change pas, sauf avec ``recalculer_carte_ouverte`` (3.7.1). Contrôle
        de version (``ConflitVersion``) si ``version_attendue`` est fourni ;
        ``version`` augmente de 1.

        ``active`` reste modifiable par les appels internes : le passer à
        vrai vaut une reprise (``async_activer_recurrence``).

        Lot P3-d, pour une règle qui attend sa carte (``attendue_le``) :
        ``recalculer_carte_ouverte`` recale la date attendue sur un nouveau
        rythme, et seulement elle : une ancienne carte remise de Fait à En
        cours (3.6.6) reste où elle est (relecture P3-d) ; la carte naît dans la même écriture si cette date est
        aujourd'hui, ou si la règle passe à « dès que la précédente est
        faite » (repli Q3, datée de la date attendue) ; une fin que la carte
        attendue dépasse termine la règle.

        Lot P3-i (repli Q4) : la carte attendue naît aussi quand elle devient
        due (``_carte_due`` : heure d'apparition vidée, ou déjà passée) ; une
        heure plus tard la fait attendre. Une carte déjà née ne bouge pas.

        Lot P3-j (repli Q5) : avec ``si_depassee`` à « retirer », une carte
        ouverte dont le jour est passé est retirée dans la même écriture, et
        la suivante préparée, sauf sursis du jour. Le recalcul de la carte
        ouverte passe d'abord : recalée sur une date à venir, elle reste.
        """
        _verifier_champs(changements, _CHAMPS_RECURRENCE)
        actuelle = self.recurrence(recurrence_id)
        if version_attendue is not None and version_attendue != actuelle.version:
            raise ConflitVersion(actuelle.version, version_attendue, "recurrence")
        local = self._maintenant_local()
        regle = self._regle_modifiee(actuelle, changements, local)
        debut_saisi = changements.get("debut") is not None
        self._verifier_dates_saisies(
            regle, local.date(), debut_saisi=debut_saisi, actuelle=actuelle
        )
        reprise = regle.active and not actuelle.active
        if reprise:
            regle = dataclasses.replace(regle, terminee_le=None)
        if not regle.active:
            regle = dataclasses.replace(regle, attendue_le=None)
        regle = self._verifier_recurrence(regle, actuelle)
        if reprise:
            self._verifier_reprise(regle, local)

        lot: list[Changement] = []
        carte = self.carte_ouverte(actuelle)
        if recalculer_carte_ouverte and regle.attendue_le is not None:
            # P3-d : la règle attend ; la prochaine carte est la carte
            # attendue. Une ancienne carte rouverte (remise de Fait à En
            # cours, 3.6.6) n'est pas la prochaine : elle ne bouge pas.
            if _rythme_change(actuelle, changements):
                regle = self._recaler_attendue(regle, local, debut_saisi=debut_saisi)
        elif recalculer_carte_ouverte and regle.active and carte is not None:
            recalee, nouvelle_carte = self._recaler_carte_ouverte(
                regle,
                carte,
                local,
                rythme=_rythme_change(actuelle, changements),
                heure_changee=regle.modele.heure != actuelle.modele.heure,
                debut_saisi=debut_saisi,
            )
            # Lot P3-j : une carte encore à retirer après le recalcul (« qui »
            # seul a changé) ne change pas : elle est retirée plus bas.
            reste = carte not in self._cartes_a_retirer(regle, local.date()) or (
                nouvelle_carte is not None
                and not moteur.est_a_retirer(nouvelle_carte, local.date())
            )
            if reste:
                regle = recalee
                if nouvelle_carte is not None:
                    self._tickets[carte.id] = nouvelle_carte
                    lot.append(
                        self._changement_ticket(Action.MODIFIE, nouvelle_carte, carte)
                    )
        mouvements: list[MouvementEtoiles] = []
        avancee = False
        if not reprise:
            retraits, _, avancee = self._retirer_depassees(
                regle, origine=origine, mouvements=mouvements, avant=actuelle
            )
            lot.extend(retraits)
        if avancee:
            pass  # La règle est déjà dans le lot, avec sa suite.
        elif reprise:
            lot.extend(self._lot_reprise(regle, actuelle, origine, mouvements))
        elif self._attendue_manquee(regle, local.date()):
            changements_naissance, _ = self._rattraper_attendue(regle, avant=actuelle)
            lot.extend(changements_naissance)
        elif regle.attendue_le is not None and (
            regle.apparition == Apparition.DES_QUE_FAITE
            or self._carte_due(regle.attendue_le, regle, local)
            or moteur.fin_atteinte(
                regle, regle.derniere_occurrence + 1, regle.attendue_le
            )
        ):
            # P3-d : la carte attendue naît maintenant (geste : sans annonce
            # différée), ou la fin l'empêche et la règle est terminée.
            changements_naissance, _ = self._naissance(
                dataclasses.replace(regle, version=actuelle.version), avant=actuelle
            )
            lot.extend(changements_naissance)
        else:
            self._recurrences[recurrence_id] = regle
            lot.append(self._changement_regle(Action.MODIFIE, regle, actuelle))
        lot.extend(self._appliquer_mouvements(mouvements))
        self._publier(lot, origine)
        await self._async_sauver()
        return self._recurrences[recurrence_id]

    async def async_activer_recurrence(
        self,
        recurrence_id: str,
        active: bool,
        *,
        version_attendue: int | None = None,
        origine: Origine | None = None,
    ) -> RegleRecurrence:
        """Arrête ou reprend une règle (3.7.2).

        - arrêter : la carte ouverte reste, avec son numéro ; rien ne sera
          généré à son passage en Fait ;
        - reprendre : refusé (``ConflitEtat``) si la fin est atteinte ; sinon
          la règle redevient active (``terminee_le`` effacé) et, s'il n'y a
          plus de carte ouverte, la suivante est créée tout de suite ;
        - les contrôles de P2-a s'appliquent à la reprise (ni membre ni
          groupe archivé, projet actif).

        Lot P3-d : arrêter efface la date attendue ; reprendre suit le mode
        (« le jour même » : carte tout de suite si sa date est aujourd'hui,
        sinon date attendue).

        Lot P3-j : arrêter garde la carte ouverte, même dépassée ; reprendre
        une règle « retirer » retire la carte dépassée et prépare la suivante.

        Arrêter une règle inactive, ou reprendre une règle active, lève
        ``ConflitEtat``.
        """
        actuelle = self.recurrence(recurrence_id)
        if version_attendue is not None and version_attendue != actuelle.version:
            raise ConflitVersion(actuelle.version, version_attendue, "recurrence")
        if active == actuelle.active:
            raise ConflitEtat(
                "Cette répétition est déjà active."
                if active
                else "Cette répétition est déjà arrêtée."
            )
        maintenant = self._maintenant()
        regle = dataclasses.replace(
            actuelle,
            active=active,
            terminee_le=None if active else actuelle.terminee_le,
            attendue_le=actuelle.attendue_le if active else None,
            version=actuelle.version + 1,
            maj_le=maintenant,
        )
        mouvements: list[MouvementEtoiles] = []
        if active:
            regle = self._verifier_recurrence(regle, actuelle)
            self._verifier_reprise(regle, self._maintenant_local())
            lot = self._lot_reprise(regle, actuelle, origine, mouvements)
        else:
            self._recurrences[recurrence_id] = regle
            lot = [self._changement_regle(Action.MODIFIE, regle, actuelle)]
        lot.extend(self._appliquer_mouvements(mouvements))
        self._publier(lot, origine)
        await self._async_sauver()
        return self._recurrences[recurrence_id]

    async def async_supprimer_recurrence(
        self,
        recurrence_id: str,
        *,
        version_attendue: int | None = None,
        origine: Origine | None = None,
    ) -> None:
        """Supprime une règle et détache ses tickets (recurrence_id, occurrence).

        La carte ouverte devient un ticket ordinaire (CL9).
        """
        actuelle = self.recurrence(recurrence_id)
        if version_attendue is not None and version_attendue != actuelle.version:
            raise ConflitVersion(actuelle.version, version_attendue, "recurrence")
        maintenant = self._maintenant()
        lot: list[Changement] = [
            self._changement_regle(Action.SUPPRIME, None, actuelle)
        ]
        for ticket in list(self._tickets.values()):
            if ticket.recurrence_id == recurrence_id:
                nouveau = self._remplacer_ticket(
                    ticket,
                    recurrence_id=None,
                    occurrence=None,
                    # Lot P3-j : un ticket ordinaire n'est jamais retiré.
                    sursis_le=None,
                    maj_le=maintenant,
                )
                self._tickets[ticket.id] = nouveau
                lot.append(self._changement_ticket(Action.MODIFIE, nouveau, ticket))
        del self._recurrences[recurrence_id]
        self._publier(lot, origine)
        await self._async_sauver()

    def apercu_recurrence(
        self,
        *,
        recurrence_id: str | None = None,
        brouillon: Mapping[str, Any] | None = None,
        nombre: int = APERCU_DEFAUT,
        recalculer: bool = False,
    ) -> dict[str, Any]:
        """Prochaines cartes d'une règle enregistrée ou d'un brouillon (3.9).

        - ``recurrence_id`` seul : les cartes après la carte ouverte, en
          supposant celle-ci finie maintenant ;
        - brouillon d'édition (``recurrence_id`` et ``brouillon``) : les
          mêmes, avec les réglages du brouillon et les ancres de la règle ;
        - brouillon de création : la carte n° 1 et les suivantes.

        Lot P3-d : la carte attendue d'une règle qui attend est la première
        (``attendue``), avec son membre estimé ; les suivantes partent d'elle.
        Brouillon d'édition avec ``recalculer`` (case « Recalculer aussi la
        prochaine carte », relecture P3-d) : la date attendue est recalée
        comme à l'enregistrement (``_recaler_attendue``) si le rythme change ;
        une date après la fin « le … » lève ``ErreurValidation`` (``fin``).
        Sans effet sur une règle qui n'attend pas.

        Le brouillon contient ``regle``, ``base``, ``qui`` et, facultatifs,
        ``debut``, ``fin``, ``heure``, ``groupe`` (« le premier ») et
        ``heure_apparition`` (lot P3-i : absente, nulle ; non nulle, elle met
        le brouillon en « le jour même », le brouillon ne portant pas
        ``apparition``) et ``si_depassee`` (lot P3-j). Ils sont validés
        (format, échéance plus tôt).

        Lot P3-j : avec ``si_depassee`` à « retirer », une carte ouverte que
        l'enregistrement retirerait n'est pas supposée finie : la période de
        « après avoir été finie » part de son échéance, comme au retrait
        (``_retirer_depassees``). Sinon l'option ne change pas les dates.

        Lecture seule : rien n'est écrit. Lève ``ErreurValidation`` (champ fautif)
        ou ``ElementIntrouvable``.
        """
        local = self._maintenant_local()
        actuelle = None if recurrence_id is None else self.recurrence(recurrence_id)
        carte_recalee = False
        if brouillon is None:
            if actuelle is None:
                raise ErreurValidation(
                    "recurrence_id : règle ou brouillon attendu", "recurrence_id"
                )
            regle = actuelle
        else:
            modele_base = (
                actuelle.modele.as_dict()
                if actuelle is not None
                else {"titre": "Aperçu", "projet": "_"}
            )
            modele = {
                **modele_base,
                "heure": brouillon.get("heure"),
                "groupe": brouillon.get("groupe"),
            }
            changements = {
                "regle": brouillon.get("regle"),
                "base": brouillon.get("base"),
                "qui": brouillon.get("qui"),
                "fin": brouillon.get("fin"),
                "modele": modele,
                "heure_apparition": brouillon.get("heure_apparition"),
            }
            if changements["heure_apparition"] is not None:
                changements["apparition"] = Apparition.LE_JOUR_MEME
            if "si_depassee" in brouillon:
                changements["si_depassee"] = brouillon["si_depassee"]
            if brouillon.get("debut") is not None:
                changements["debut"] = brouillon["debut"]
            if actuelle is not None:
                # Seuls les réglages changés recalent la phase ou la rotation.
                ancienne = actuelle.as_dict()
                for cle in ("regle", "base", "qui"):
                    if _meme_valeur(cle, ancienne[cle], changements[cle]):
                        del changements[cle]
                regle = self._regle_modifiee(actuelle, changements, local)
                self._verifier_dates_saisies(
                    regle,
                    local.date(),
                    debut_saisi=brouillon.get("debut") is not None,
                    actuelle=actuelle,
                )
            else:
                regle = RegleRecurrence.from_dict(
                    {
                        "id": "apercu",
                        "debut": local.date(),
                        "cree_le": self._maintenant(),
                        "maj_le": self._maintenant(),
                        **changements,
                        "fin": changements["fin"] or {"type": TypeFin.JAMAIS},
                    }
                )
                self._verifier_dates_saisies(regle, local.date(), debut_saisi=True)
            regle.valider()
            regle = dataclasses.replace(
                regle, regle=valider_rrule(regle.regle, regle.base)
            )
            self._verifier_membres_existent(regle.qui.membres, "qui.membres")
            self._verifier_reference(
                self._groupes, regle.modele.groupe, "modele.groupe"
            )
            if (
                recalculer
                and actuelle is not None
                and actuelle.active
                and _rythme_change(actuelle, changements)
            ):
                if regle.attendue_le is not None:
                    regle = self._recaler_attendue(
                        regle,
                        local,
                        debut_saisi=brouillon.get("debut") is not None,
                        apercu=True,
                    )
                else:
                    # P3-j : la carte ouverte change de date, elle n'est pas
                    # retirée.
                    carte_recalee = True

        carte = None if actuelle is None else self.carte_ouverte(actuelle)
        nb_faites = None if actuelle is None else self.nb_faites(actuelle.id)
        nb_retirees = None if actuelle is None else self.nb_retirees(actuelle.id)
        if actuelle is not None and not actuelle.active:
            prochaines: list[moteur.Occurrence] = []
        else:
            premiere = actuelle is None or regle.derniere_occurrence == 0
            ancre_date, ancre_membre = (
                (None, None) if premiere else self._ancres(regle, local.date())
            )
            base_apres_fin: date | None = None
            if (
                carte is not None
                and not carte_recalee
                and carte in self._cartes_a_retirer(regle, local.date())
            ):
                assert carte.echeance is not None
                base_apres_fin = carte.echeance.date
            prochaines = moteur.apercu(
                regle,
                actifs=self._actifs(),
                ancre_date=ancre_date,
                ancre_membre=ancre_membre,
                prochain_numero=regle.derniere_occurrence + 1,
                maintenant=local,
                inclure_premiere=premiere,
                nombre=nombre,
                attendue=regle.attendue_le,
                base_apres_fin=base_apres_fin,
            )
        return {
            "prochaines": [o.as_dict() for o in prochaines],
            "terminee": not prochaines,
            "carte_ouverte": None if carte is None else carte.id,
            "nb_faites": nb_faites,
            # Lot P3-j : cartes retirées sans avoir été faites.
            "nb_retirees": nb_retirees,
        }

    # ------------------------------------------------------------------
    # Envies et corrections d'étoiles (lot P3-b)
    # ------------------------------------------------------------------

    async def async_proposer_envie(
        self,
        enfant_id: str,
        titre: str | None,
        picto: str | None,
        projet: str,
        *,
        envie_proposee_id: str | None = None,
        origine: Origine | None = None,
    ) -> tuple[Ticket, CompteEtoiles]:
        """Un enfant demande une envie : ticket en Idées et réservation (3.2).

        Deux modes (lot P3-h) :
        - envie écrite (``envie_proposee_id`` None) : ``titre`` et ``picto``
          de l'enfant, au prix ``prix_envie`` (P3-b) ;
        - envie proposée par les parents : ``titre`` et ``picto`` sont
          ignorés ; le titre, le picto et le prix sont ceux de l'envie
          proposée **à cet instant**, recopiés (figés) dans le ticket, avec
          son identifiant dans ``envie.proposee``.

        Contrôles, sans attente avant la publication : étoiles actives et
        boîte à idées ouverte (``ConflitEtat``), enfant actif ; pour une
        envie proposée, existence (``ElementIntrouvable``), retrait
        (``ConflitEtat``), cible (``NonAutorise``), demande déjà en attente
        du même enfant (``ConflitEtat``, Q3) ; titre, picto (obligatoire) et
        projet actif (``ErreurValidation``) ; limite d'envies du jour
        (``LimiteEnvies``, lot P3-k : avant les étoiles, car en gagner n'y
        changerait rien) ; enfin disponible au moins égal au prix
        (``EtoilesInsuffisantes``). Un refus n'écrit rien.

        Le ticket est assigné à l'enfant, créé par lui, de nature
        obligatoire, avec ``envie = {enfant, prix, reservee, proposee}``. Une
        publication : le ticket créé, puis le compte de l'enfant.
        """
        if not self._reglages.etoiles_actives:
            raise ConflitEtat("Les étoiles sont en pause.")
        if not self._reglages.boite_a_idees:
            raise ConflitEtat("La boîte à idées est fermée.")
        enfant = self.membre(enfant_id)
        if enfant.role != Role.ENFANT or enfant.archive:
            raise ErreurValidation(
                "membre : une envie se propose par un enfant actif", "membre"
            )
        if envie_proposee_id is not None:
            proposee = self._envie_demandable(enfant, envie_proposee_id)
            titre, picto, prix = proposee.titre, proposee.picto, proposee.prix
        else:
            # Le picto est obligatoire : c'est ce que l'enfant a choisi.
            valider_picto(picto)
            prix = self._reglages.prix_envie
        maintenant = self._maintenant()
        ticket = Ticket.from_dict(
            {
                "id": uuid.uuid4().hex,
                "titre": titre,
                "projet": projet,
                "statut": Statut.IDEE,
                "assignes": [enfant_id],
                "ordre": 0.0,
                "cree_par": enfant_id,
                "cree_le": maintenant,
                "maj_le": maintenant,
                "picto": picto,
                "nature": Nature.OBLIGATOIRE,
                "envie": Envie(
                    membre=enfant_id, prix=prix, proposee=envie_proposee_id
                ).as_dict(),
            }
        )
        self._verifier_ticket(ticket)
        self._verifier_projet_actif(ticket.projet)
        self._verifier_references_actives(ticket)
        # Même instant que le mouvement : une demande compte pour un seul jour.
        if self._envies_jour(enfant_id, dt_util.as_local(maintenant)).atteinte:
            raise LimiteEnvies
        disponible = self._disponibles.get(enfant_id, 0)
        if disponible < prix:
            raise EtoilesInsuffisantes(prix - max(0, disponible))
        ticket = dataclasses.replace(ticket, ordre=self._fin_de_colonne(Statut.IDEE))
        self._tickets[ticket.id] = ticket
        lot = [self._changement_ticket(Action.CREE, ticket, None)]
        lot.extend(
            self._appliquer_mouvements(
                [
                    MouvementEtoiles(
                        id=self._nouvel_id(),
                        membre=enfant_id,
                        type=TypeMouvement.RESERVATION,
                        montant=-prix,
                        reserve=prix,
                        ticket_id=ticket.id,
                        titre=ticket.titre,
                        cause=CauseMouvement.ENVIE,
                        par=None if origine is None else origine.membre_id,
                        le=maintenant,
                    )
                ]
            )
        )
        self._publier(lot, origine)
        await self._async_sauver()
        return ticket, self.compte_etoiles(enfant_id)

    def _envie_demandable(self, enfant: Membre, envie_id: str) -> EnvieProposee:
        """L'envie proposée qu'un enfant demande, après les contrôles 5.1 (P3-h).

        Inconnue (``ElementIntrouvable``), retirée (``ConflitEtat``), pas
        pour cet enfant (``NonAutorise``), déjà demandée par lui et en
        attente (``ConflitEtat``, Q3 : un double toucher ne réserve pas deux
        fois le prix).
        """
        proposee = self.envie_proposee(envie_id)
        if proposee.archive:
            raise ConflitEtat(MSG_ENVIE_RETIREE)
        if not calcul_envies.visible_pour(proposee, enfant.id):
            raise NonAutorise(f"Cette envie n'est pas proposée à {enfant.prenom}.")
        if any(
            t.envie is not None
            and t.archive_le is None
            and t.envie.membre == enfant.id
            and t.envie.etat == EtatEnvie.RESERVEE
            and t.envie.proposee == envie_id
            for t in self._tickets.values()
        ):
            raise ConflitEtat(MSG_ENVIE_DEJA_DEMANDEE)
        return proposee

    # ------------------------------------------------------------------
    # Envies proposées par les parents (lot P3-h)
    # ------------------------------------------------------------------
    #
    # Le prix d'une envie demandée est figé dans son ticket : aucune de ces
    # écritures ne touche aux tickets. Seul « Une seule fois » relie les deux,
    # à l'accord (``_sortir_envie_une_fois``).

    def _sortir_envie_une_fois(
        self, actuel: Ticket, ticket: Ticket, maintenant: datetime
    ) -> list[Changement]:
        """Accord d'une envie proposée « Une seule fois » : elle sort de la liste.

        Rend un changement ``envie_proposee`` (l'envie archivée) quand la
        demande réservée quitte Idées par cette écriture (même condition que
        le débit), et que l'envie d'origine existe, n'est pas retirée et a la
        case cochée **maintenant** (Q2). Sinon, rien. Pas d'attente : même
        écriture et même publication que le débit.
        """
        envie = actuel.envie
        if (
            envie is None
            or envie.etat != EtatEnvie.RESERVEE
            or envie.proposee is None
            or actuel.statut != Statut.IDEE
            or ticket.statut == Statut.IDEE
        ):
            return []
        proposee = self._envies_proposees.get(envie.proposee)
        if proposee is None or proposee.archive or not proposee.une_seule_fois:
            return []
        sortie = dataclasses.replace(
            proposee, archive=True, version=proposee.version + 1, maj_le=maintenant
        )
        self._envies_proposees[sortie.id] = sortie
        return [self._changement_envie_proposee(Action.MODIFIE, sortie, proposee)]

    @staticmethod
    def _changement_envie_proposee(
        action: Action, envie: EnvieProposee, avant: EnvieProposee | None
    ) -> Changement:
        return Changement(
            collection=Collection.ENVIE_PROPOSEE,
            action=action,
            id=envie.id,
            objet=envie,
            avant=avant,
        )

    def _nb_envies_actives(self) -> int:
        return sum(1 for e in self._envies_proposees.values() if not e.archive)

    def _fin_des_envies(self) -> float:
        """Ordre juste après la dernière envie proposée active."""
        ordres = [e.ordre for e in self._envies_proposees.values() if not e.archive]
        return max(ordres) + 1.0 if ordres else 1.0

    def _verifier_envie_proposee(
        self, envie: EnvieProposee, actuel: EnvieProposee | None = None
    ) -> None:
        """Règles d'écriture d'une envie proposée (analyse P3-h, 4.1).

        Prix de 1 à 50 (un prix stocké au-delà et inchangé reste permis),
        titre et cible (``valider``) ; chaque enfant **ajouté** à la cible
        doit être un enfant actif : un enfant déjà visé, archivé ou passé
        parent depuis, reste dans la liste sans effet.
        """
        envie.valider()
        if envie.prix > PRIX_ENVIE_PROPOSEE_MAX and (
            actuel is None or envie.prix != actuel.prix
        ):
            raise ErreurValidation(
                f"prix : de 1 à {PRIX_ENVIE_PROPOSEE_MAX} étoiles", "prix"
            )
        deja = set(actuel.enfants) if actuel is not None else set()
        for ident in envie.enfants:
            if ident in deja:
                continue
            membre = self._membres.get(ident)
            if membre is None or membre.role != Role.ENFANT or membre.archive:
                nom = ident if membre is None else membre.prenom
                raise ErreurValidation(
                    f"enfants : {nom} n'est pas un enfant actif", "enfants"
                )

    async def async_creer_envie_proposee(
        self,
        titre: str,
        picto: str,
        prix: int,
        *,
        pour: PourEnvie | str = PourEnvie.TOUS,
        enfants: Iterable[str] | None = None,
        une_seule_fois: bool = False,
        cree_par: str | None = None,
        origine: Origine | None = None,
    ) -> EnvieProposee:
        """Ajoute une envie proposée (version 1, en fin d'ordre).

        Au plus 50 envies actives (``ConflitEtat``).
        """
        maintenant = self._maintenant()
        envie = EnvieProposee.from_dict(
            {
                "id": uuid.uuid4().hex,
                "titre": titre,
                "picto": picto,
                "prix": prix,
                "pour": pour,
                "enfants": None if enfants is None else list(enfants),
                "une_seule_fois": une_seule_fois,
                "ordre": self._fin_des_envies(),
                "archive": False,
                "version": 1,
                "cree_par": cree_par,
                "cree_le": maintenant,
                "maj_le": maintenant,
            }
        )
        self._verifier_envie_proposee(envie)
        if cree_par is not None and cree_par not in self._membres:
            raise ErreurValidation(f"cree_par : membre inconnu {cree_par}", "cree_par")
        if self._nb_envies_actives() >= ENVIES_PROPOSEES_MAX:
            raise ConflitEtat(MSG_ENVIES_PROPOSEES_MAX)
        self._envies_proposees[envie.id] = envie
        self._publier(
            [self._changement_envie_proposee(Action.CREE, envie, None)], origine
        )
        await self._async_sauver()
        return envie

    def _envie_proposee_modifiable(
        self, envie_id: str, version_attendue: int | None
    ) -> EnvieProposee:
        actuel = self.envie_proposee(envie_id)
        if version_attendue is not None and version_attendue != actuel.version:
            raise ConflitVersion(actuel.version, version_attendue, "envie_proposee")
        return actuel

    async def async_modifier_envie_proposee(
        self,
        envie_id: str,
        *,
        version_attendue: int | None = None,
        origine: Origine | None = None,
        **changements: Any,
    ) -> EnvieProposee:
        """Modifie une envie proposée (retirée comprise) : ``version + 1``.

        Passer à « tous » sans donner ``enfants`` vide la liste d'enfants.
        Une demande déjà faite garde son titre, son picto et son prix.
        """
        _verifier_champs(changements, _CHAMPS_ENVIE_PROPOSEE)
        actuel = self._envie_proposee_modifiable(envie_id, version_attendue)
        donnees = {**actuel.as_dict(), **changements}
        if (
            "enfants" not in changements
            and "pour" in changements
            and changements["pour"] == PourEnvie.TOUS
        ):
            donnees["enfants"] = []
        envie = EnvieProposee.from_dict(
            {
                **donnees,
                "version": actuel.version + 1,
                "maj_le": self._maintenant(),
            }
        )
        self._verifier_envie_proposee(envie, actuel)
        self._envies_proposees[envie_id] = envie
        self._publier(
            [self._changement_envie_proposee(Action.MODIFIE, envie, actuel)], origine
        )
        await self._async_sauver()
        return envie

    async def async_archiver_envie_proposee(
        self,
        envie_id: str,
        archive: bool = True,
        *,
        version_attendue: int | None = None,
        origine: Origine | None = None,
    ) -> EnvieProposee:
        """« Retirer » (archive) ou « Annuler » (rétablit, à la même place).

        ``ConflitEtat`` si l'envie est déjà dans cet état, ou si la rétablir
        dépasserait 50 envies actives. L'ordre est gardé ; si, entre-temps,
        une envie active a pris ce rang (réordonnancement, ajout), l'envie
        rétablie s'insère à ce rang et les suivantes sont renumérotées
        (``version + 1``), dans la même publication (relecture P3-h, 7).
        """
        actuel = self._envie_proposee_modifiable(envie_id, version_attendue)
        if archive and actuel.archive:
            raise ConflitEtat("Cette envie est déjà retirée de la liste.")
        if not archive and not actuel.archive:
            raise ConflitEtat("Cette envie est déjà dans la liste.")
        if not archive and self._nb_envies_actives() >= ENVIES_PROPOSEES_MAX:
            raise ConflitEtat(MSG_ENVIES_PROPOSEES_MAX)
        maintenant = self._maintenant()
        envie = dataclasses.replace(
            actuel,
            archive=archive,
            version=actuel.version + 1,
            maj_le=maintenant,
        )
        decalees: list[Changement] = []
        if not archive:
            envie, decalees = self._inserer_envie_retablie(envie, maintenant)
        self._envies_proposees[envie_id] = envie
        self._publier(
            [
                self._changement_envie_proposee(
                    Action.ARCHIVE if archive else Action.DESARCHIVE, envie, actuel
                ),
                *decalees,
            ],
            origine,
        )
        await self._async_sauver()
        return envie

    def _inserer_envie_retablie(
        self, envie: EnvieProposee, maintenant: datetime
    ) -> tuple[EnvieProposee, list[Changement]]:
        """Rang d'une envie rétablie : le sien s'il est libre ; sinon elle
        s'insère avant l'envie active qui l'occupe, et la liste active est
        renumérotée 1, 2, 3... (seules les envies déplacées changent de
        version). Écrit les envies décalées et renvoie l'envie rétablie (non
        écrite) avec les changements des autres."""
        actives = sorted(
            (
                e
                for e in self._envies_proposees.values()
                if not e.archive and e.id != envie.id
            ),
            key=calcul_envies.cle_tri_parents,
        )
        if all(e.ordre != envie.ordre for e in actives):
            return envie, []
        avant = [e for e in actives if e.ordre < envie.ordre]
        apres = [e for e in actives if e.ordre >= envie.ordre]
        envie = dataclasses.replace(envie, ordre=float(len(avant) + 1))
        decalees: list[Changement] = []
        for rang, actuelle in enumerate([*avant, envie, *apres], start=1):
            if actuelle.id == envie.id or actuelle.ordre == float(rang):
                continue
            deplacee = dataclasses.replace(
                actuelle,
                ordre=float(rang),
                version=actuelle.version + 1,
                maj_le=maintenant,
            )
            self._envies_proposees[deplacee.id] = deplacee
            decalees.append(
                self._changement_envie_proposee(Action.MODIFIE, deplacee, actuelle)
            )
        return envie, decalees

    async def async_ordonner_envies_proposees(
        self, envie_ids: Iterable[str], *, origine: Origine | None = None
    ) -> list[EnvieProposee]:
        """Range les envies actives dans l'ordre donné (1, 2, 3...).

        La liste doit être exactement celle des envies actives, sans doublon :
        sinon ``ConflitEtat`` et rien ne change. Chaque envie dont l'ordre
        change prend ``version + 1`` ; une seule publication. Renvoie toutes
        les envies, dans l'ordre des parents.
        """
        ids = list(envie_ids)
        actives = {e.id for e in self._envies_proposees.values() if not e.archive}
        if len(ids) != len(set(ids)) or set(ids) != actives:
            raise ConflitEtat("La liste des envies a changé : rechargez.")
        maintenant = self._maintenant()
        lot: list[Changement] = []
        for rang, ident in enumerate(ids, start=1):
            actuel = self._envies_proposees[ident]
            if actuel.ordre == float(rang):
                continue
            envie = dataclasses.replace(
                actuel,
                ordre=float(rang),
                version=actuel.version + 1,
                maj_le=maintenant,
            )
            self._envies_proposees[ident] = envie
            lot.append(self._changement_envie_proposee(Action.MODIFIE, envie, actuel))
        if lot:
            self._publier(lot, origine)
            await self._async_sauver()
        return self.envies_proposees()

    async def async_corriger_etoiles(
        self,
        membre_id: str,
        montant: int,
        motif: str | None = None,
        *,
        par: str | None = None,
        origine: Origine | None = None,
    ) -> CompteEtoiles:
        """Un parent corrige le disponible d'un enfant, avec une trace (3.1.6).

        ``montant`` : de -999 à 999, jamais 0. Un montant positif est
        toujours accepté ; un montant négatif ne fait pas descendre le
        disponible affiché (au plancher de 0) sous zéro. Enfant actif ou
        archivé, ou tout membre qui a un compte (un enfant passé parent garde
        ses étoiles : ``ids_a_etoiles``) ; le réservé ne se corrige pas (il
        suit les envies). Les corrections sont permises même quand les étoiles
        sont en pause.
        """
        membre = self.membre(membre_id)
        if membre.role != Role.ENFANT and membre_id not in self.ids_a_etoiles():
            raise ErreurValidation(
                "membre_id : seul le solde d'un enfant se corrige", "membre_id"
            )
        if (
            isinstance(montant, bool)
            or not isinstance(montant, int)
            or montant == 0
            or not -CORRECTION_ETOILES_MAX <= montant <= CORRECTION_ETOILES_MAX
        ):
            raise ErreurValidation(
                f"montant : entier non nul de -{CORRECTION_ETOILES_MAX} à "
                f"{CORRECTION_ETOILES_MAX}",
                "montant",
            )
        if motif is not None and not isinstance(motif, str):
            raise ErreurValidation("motif : texte attendu", "motif")
        motif = (motif or "").strip() or None
        if motif is not None and len(motif) > MOTIF_CORRECTION_MAX:
            raise ErreurValidation(
                f"motif : {MOTIF_CORRECTION_MAX} caractères au plus", "motif"
            )
        # Relecture P3-b (M3) : un disponible négatif (fichier modifié à la
        # main) est affiché à 0 ; le plancher se contrôle sur cet affichage,
        # et seulement pour un retrait.
        disponible = max(0, self._disponibles.get(membre_id, 0))
        if montant < 0 and disponible + montant < 0:
            raise ErreurValidation(
                f"Au plus −{disponible} : le solde ne descend pas sous zéro.",
                "montant",
            )
        mouvement = MouvementEtoiles(
            id=self._nouvel_id(),
            membre=membre_id,
            type=TypeMouvement.CORRECTION,
            montant=montant,
            cause=CauseMouvement.CORRECTION,
            motif=motif,
            par=par,
            le=self._maintenant(),
        )
        lot = self._appliquer_mouvements([mouvement])
        self._publier(lot, origine)
        await self._async_sauver()
        return self.compte_etoiles(membre_id)

    # ------------------------------------------------------------------
    # Écrans partagés (options de l'entrée)
    # ------------------------------------------------------------------

    @callback
    def signaler_ecrans(self, origine: Origine | None = None) -> None:
        """Les écrans partagés ont changé : les clients relisent ``moi``.

        Aucune donnée du Store ne change : rien n'est sauvegardé. Le
        changement n'a ni identifiant ni contenu (pas d'id de compte HA).
        """
        self._publier(
            [Changement(collection=Collection.ECRANS, action=Action.MODIFIE, id=None)],
            origine,
        )

    # ------------------------------------------------------------------
    # Réglages
    # ------------------------------------------------------------------

    async def async_modifier_reglages(
        self, *, origine: Origine | None = None, **changements: Any
    ) -> Reglages:
        """Modifie un ou plusieurs réglages."""
        _verifier_champs(changements, _CHAMPS_REGLAGES)
        avant = self._reglages
        reglages = Reglages.from_dict({**self._reglages.as_dict(), **changements})
        # P3-b : le prix d'une envie se règle de 1 à 20 (le modèle ne borne
        # que le minimum : une valeur stockée au-delà reste lisible).
        if "prix_envie" in changements and reglages.prix_envie > PRIX_ENVIE_MAX:
            raise ErreurValidation(
                f"prix_envie : de 1 à {PRIX_ENVIE_MAX} étoiles", "prix_envie"
            )
        # P3-f : on n'écrit qu'une langue connue (le modèle relit aussi un
        # code d'une version plus récente).
        if "langue" in changements and reglages.langue not in LANGUES_REGLAGE:
            raise ErreurValidation(
                f"langue : {', '.join(LANGUES_REGLAGE)} attendu", "langue"
            )
        if "limite_envies_jour" in changements:
            _verifier_limite_envies(reglages.limite_envies_jour)
        local = self._maintenant_local()
        envies_avant = self._envies_jour_comparees(local)
        self._reglages = reglages
        lot = [
            Changement(
                collection=Collection.REGLAGES,
                action=Action.MODIFIE,
                id=None,
                objet=reglages,
                avant=avant,
            )
        ]
        # Lot P3-k : la limite de la famille vaut pour les enfants qui la suivent.
        lot.extend(self._comptes_envies_changes(envies_avant, local, lot))
        self._publier(lot, origine)
        await self._async_sauver()
        return reglages

    # ------------------------------------------------------------------
    # Assistants IA (lot P3-n)
    # ------------------------------------------------------------------

    def reglages_assistants(self) -> ReglagesAssistants:
        """Réglage « Assistants IA » courant."""
        return self._assistants

    def journal_assistants(self) -> list[GesteJournal]:
        """Journal des gestes des assistants, le plus récent en tête."""
        return list(self._journal_assistants)

    def _publier_assistants(
        self, avant: ReglagesAssistants | None, origine: Origine | None
    ) -> None:
        self._publier(
            [
                Changement(
                    collection=Collection.ASSISTANTS,
                    action=Action.MODIFIE,
                    id=None,
                    objet=self._assistants,
                    avant=avant,
                )
            ],
            origine,
        )

    async def async_modifier_assistants(
        self,
        version_attendue: int | None = None,
        *,
        origine: Origine | None = None,
        candidats: Iterable[str] | None = None,
        **changements: Any,
    ) -> ReglagesAssistants:
        """Modifie le réglage « Assistants IA » (``actif``, ``mode``, ``comptes``,
        ``etoiles``).

        ``candidats`` : les comptes HA qui peuvent être cochés, calculés par
        l'appelant (``droits.comptes_candidats``). Les comptes gardés sont
        toujours l'intersection avec les candidats : un compte envoyé qui n'en
        est pas est ignoré, un compte coché qui ne l'est plus (parent délié,
        administrateur rétrogradé, membre archivé) est retiré, à toute
        écriture ; le panneau ne se bloque donc jamais sur un compte devenu
        invisible. ``None`` (appel interne) : pas de filtre. Au premier allumage (jamais déclarée, aucun compte
        coché ni envoyé), tous les candidats sont cochés et le mode passe à
        « Lire et agir ». À tout allumage, l'API LLM est déclarée
        (``sur_declaration``), et le reste ensuite.
        """
        _verifier_champs(changements, _CHAMPS_ASSISTANTS)
        avant = self._assistants
        if version_attendue is not None and version_attendue != avant.version:
            raise ConflitVersion(avant.version, version_attendue, "assistants")
        liste = None if candidats is None else list(candidats)
        brut = {**avant.as_dict(), **changements}
        if (
            changements.get("actif") is True
            and not avant.declaree
            and not avant.comptes
            and "comptes" not in changements
        ):
            brut["comptes"] = liste or []
            if "mode" not in changements:
                brut["mode"] = ModeAssistants.AGIR.value
        if liste is not None:
            brut["comptes"] = [c for c in brut["comptes"] if c in liste]
        reglages = ReglagesAssistants.from_dict(brut)
        declarer = reglages.actif and not avant.declaree
        self._assistants = dataclasses.replace(
            reglages,
            declaree=avant.declaree or reglages.actif,
            version=avant.version + 1,
        )
        self._publier_assistants(avant, origine)
        if declarer and self.sur_declaration is not None:
            self.sur_declaration()
        await self._async_sauver()
        return self._assistants

    def journaliser_assistant(
        self, entree: GesteJournal, *, sauver: bool = False
    ) -> None:
        """Ajoute une ligne en tête du journal (100 au plus) et la publie.

        Synchrone. ``sauver`` : écriture immédiate (geste confirmé) ; sinon
        sauvegarde différée (lecture, refus), pour ne pas écrire le disque à
        chaque question.
        """
        self._journal_assistants.insert(0, entree)
        del self._journal_assistants[JOURNAL_ASSISTANTS_MAX:]
        self._publier_assistants(self._assistants, None)
        if sauver:
            self._lancer_sauvegarde()
            return
        self._journal_differe = True
        self._store.async_delay_save(self._serialiser, DELAI_JOURNAL_ASSISTANTS)

    # ------------------------------------------------------------------
    # Modèles de tâches (lot P3-e)
    # ------------------------------------------------------------------
    #
    # Un modèle ne crée rien tout seul. L'appliquer crée ses tickets dans une
    # seule écriture, sans ``await`` avant l'unique ``_publier`` : le doublon
    # (Q1) se vérifie sur l'état en mémoire de cet instant, et deux
    # déclenchements simultanés ne créent qu'un ticket par membre.

    @staticmethod
    def _changement_modele(
        action: Action, modele: ModeleTache | None, avant: ModeleTache | None
    ) -> Changement:
        ident = modele.id if modele is not None else avant.id  # type: ignore[union-attr]
        return Changement(
            collection=Collection.MODELE,
            action=action,
            id=ident,
            objet=modele,
            avant=avant,
        )

    def _fin_des_modeles(self, sauf: str | None = None) -> float:
        """Ordre juste après le dernier modèle actif."""
        ordres = [
            m.ordre for m in self._modeles.values() if not m.archive and m.id != sauf
        ]
        return max(ordres) + 1.0 if ordres else 1.0

    def _verifier_modele(
        self, modele: ModeleTache, actuel: ModeleTache | None = None
    ) -> None:
        """Règles croisées et références d'un modèle (analyse P3-e, 4.4).

        Projet, groupe et membres doivent exister ; une référence **nouvelle**
        à un projet, un groupe ou un membre archivé est refusée (P2-a).
        """
        modele.valider()
        contenu = modele.contenu
        self._verifier_reference(self._projets, contenu.projet, "contenu.projet")
        self._verifier_reference(self._groupes, contenu.groupe, "contenu.groupe")
        self._verifier_membres_existent(modele.membres, "membres")
        self._verifier_membres_actifs(
            modele.membres, "membres", deja=actuel.membres if actuel else ()
        )
        self._verifier_groupe_actif(
            contenu.groupe,
            ancien=actuel.contenu.groupe if actuel else None,
            champ="contenu.groupe",
        )
        if (actuel is None or actuel.contenu.projet != contenu.projet) and (
            self._projets[contenu.projet].archive
        ):
            raise ErreurValidation(
                f"contenu.projet : le projet {self._projets[contenu.projet].nom} "
                "est archivé",
                "contenu.projet",
            )

    async def async_creer_modele(
        self,
        contenu: Any,
        pour: PourModele | str,
        *,
        nom: str | None = None,
        membres: Iterable[str] | None = None,
        echeance: Any = None,
        cree_par: str | None = None,
        origine: Origine | None = None,
    ) -> ModeleTache:
        """Crée un modèle (version 1, en fin de liste).

        ``nom`` vide ou absent : le titre du contenu.
        """
        maintenant = self._maintenant()
        contenu = _en_dict(contenu)
        if nom is None or (isinstance(nom, str) and not nom.strip()):
            nom = _nom_par_defaut(contenu)
        modele = ModeleTache.from_dict(
            {
                "id": uuid.uuid4().hex,
                "nom": nom,
                "contenu": contenu,
                "pour": pour,
                "membres": None if membres is None else list(membres),
                "echeance": _en_dict(echeance),
                "ordre": self._fin_des_modeles(),
                "archive": False,
                "version": 1,
                "cree_par": cree_par,
                "cree_le": maintenant,
                "maj_le": maintenant,
            }
        )
        self._verifier_modele(modele)
        if cree_par is not None and cree_par not in self._membres:
            raise ErreurValidation(f"cree_par : membre inconnu {cree_par}", "cree_par")
        self._modeles[modele.id] = modele
        self._publier([self._changement_modele(Action.CREE, modele, None)], origine)
        await self._async_sauver()
        return modele

    def _modele_modifiable(
        self, modele_id: str, version_attendue: int | None
    ) -> ModeleTache:
        actuel = self.modele(modele_id)
        if version_attendue is not None and version_attendue != actuel.version:
            raise ConflitVersion(actuel.version, version_attendue, "modele")
        return actuel

    async def async_modifier_modele(
        self,
        modele_id: str,
        *,
        version_attendue: int | None = None,
        origine: Origine | None = None,
        **changements: Any,
    ) -> ModeleTache:
        """Modifie un modèle : ``version + 1``, contenu remplacé en entier.

        Un nom vidé redevient le titre du contenu. Les tickets déjà créés ne
        changent pas (aucun lien vivant).
        """
        _verifier_champs(changements, _CHAMPS_MODELE)
        actuel = self._modele_modifiable(modele_id, version_attendue)
        donnees = {
            **actuel.as_dict(),
            **{c: _en_dict(v) for c, v in changements.items()},
        }
        nom = donnees.get("nom")
        if nom is None or (isinstance(nom, str) and not nom.strip()):
            donnees["nom"] = _nom_par_defaut(donnees.get("contenu"))
        modele = ModeleTache.from_dict(
            {
                **donnees,
                "version": actuel.version + 1,
                "maj_le": self._maintenant(),
            }
        )
        self._verifier_modele(modele, actuel)
        self._modeles[modele_id] = modele
        self._publier(
            [self._changement_modele(Action.MODIFIE, modele, actuel)], origine
        )
        await self._async_sauver()
        return modele

    async def async_archiver_modele(
        self,
        modele_id: str,
        archive: bool = True,
        *,
        version_attendue: int | None = None,
        origine: Origine | None = None,
    ) -> ModeleTache:
        """Archive un modèle (plus de bouton ni de place dans le menu) ou le
        désarchive (en fin de liste). ``ConflitEtat`` s'il est déjà dans cet
        état."""
        actuel = self._modele_modifiable(modele_id, version_attendue)
        if archive and actuel.archive:
            raise ConflitEtat("Ce modèle est déjà archivé.")
        if not archive and not actuel.archive:
            raise ConflitEtat("Ce modèle n'est pas archivé.")
        modele = dataclasses.replace(
            actuel,
            archive=archive,
            ordre=actuel.ordre if archive else self._fin_des_modeles(modele_id),
            version=actuel.version + 1,
            maj_le=self._maintenant(),
        )
        self._modeles[modele_id] = modele
        self._publier(
            [
                self._changement_modele(
                    Action.ARCHIVE if archive else Action.DESARCHIVE, modele, actuel
                )
            ],
            origine,
        )
        await self._async_sauver()
        return modele

    async def async_supprimer_modele(
        self,
        modele_id: str,
        *,
        version_attendue: int | None = None,
        origine: Origine | None = None,
    ) -> None:
        """Supprime un modèle ; les tickets nés de lui gardent leur ``modele_id``."""
        actuel = self._modele_modifiable(modele_id, version_attendue)
        del self._modeles[modele_id]
        self._publier([self._changement_modele(Action.SUPPRIME, None, actuel)], origine)
        await self._async_sauver()

    async def async_ordonner_modeles(
        self, modele_ids: Iterable[str], *, origine: Origine | None = None
    ) -> list[ModeleTache]:
        """Range les modèles actifs dans l'ordre donné (1, 2, 3...).

        La liste doit être exactement celle des modèles actifs, sans doublon :
        sinon ``ConflitEtat`` et rien ne change. Chaque modèle dont l'ordre
        change prend ``version + 1`` ; une seule publication.
        """
        ids = list(modele_ids)
        actifs = {m.id for m in self._modeles.values() if not m.archive}
        if len(ids) != len(set(ids)) or set(ids) != actifs:
            raise ConflitEtat("La liste des modèles a changé : rechargez.")
        maintenant = self._maintenant()
        lot: list[Changement] = []
        for rang, ident in enumerate(ids, start=1):
            actuel = self._modeles[ident]
            if actuel.ordre == float(rang):
                continue
            modele = dataclasses.replace(
                actuel,
                ordre=float(rang),
                version=actuel.version + 1,
                maj_le=maintenant,
            )
            self._modeles[ident] = modele
            lot.append(self._changement_modele(Action.MODIFIE, modele, actuel))
        if lot:
            self._publier(lot, origine)
            await self._async_sauver()
        return [self._modeles[i] for i in ids]

    def _cibles_application(
        self,
        modele: ModeleTache,
        membres: Iterable[str] | None,
    ) -> list[str]:
        """Membres visés (chacun, ensemble) : contrôles de 3.3.3 et 3.4.4."""
        if membres is None:
            vises = calcul_modeles.membres_vises(modele.membres, self._membres)
        else:
            choisis = list(membres)
            if not choisis:
                raise ErreurValidation(
                    "membres : choisissez au moins un membre", "membres"
                )
            if len(choisis) > MODELE_MEMBRES_MAX:
                raise ErreurValidation(
                    f"membres : {MODELE_MEMBRES_MAX} membres au plus", "membres"
                )
            self._verifier_membres_existent(choisis, "membres")
            self._verifier_membres_actifs(choisis, "membres")
            vises = list(dict.fromkeys(choisis))
        if not vises:
            raise ConflitEtat("Aucun membre actif dans ce modèle : modifiez-le.")
        return vises

    async def async_appliquer_modele(
        self,
        modele_id: str,
        *,
        membres: Iterable[str] | None = None,
        echeance: Any = None,
        cree_par: str | None = None,
        systeme: bool = False,
        origine: Origine | None = None,
    ) -> ResultatApplication:
        """Déclenche un modèle : crée ses tickets en une écriture (3.4).

        ``membres`` et ``echeance`` remplacent ceux du modèle sans le
        modifier. Un membre qui a déjà un ticket ouvert du modèle est sauté
        (Q1) ; si tout est sauté, rien n'est créé (pas d'erreur). Le modèle ne
        change pas.
        """
        modele = self.modele(modele_id)
        if modele.archive:
            raise ConflitEtat("Ce modèle est archivé.")
        try:
            modele.valider()
        except ErreurValidation as err:
            raise ConflitEtat(f"Ce modèle n'est pas valide : {err}") from None
        contenu = modele.contenu
        projet = self._projets.get(contenu.projet)
        if projet is None:
            raise ConflitEtat(
                f"Ce modèle n'est pas valide : projet inconnu {contenu.projet}"
            )
        if projet.archive:
            raise ConflitEtat(
                f"Le projet {projet.nom} est archivé : modifiez le modèle."
            )
        groupe = None
        if modele.pour == PourModele.GROUPE:
            if membres is not None:
                raise ErreurValidation(
                    "Ce modèle est pour un groupe : on ne choisit pas les membres.",
                    "membres",
                )
            groupe = self._groupes.get(contenu.groupe or "")
            if groupe is None:
                raise ConflitEtat(
                    f"Ce modèle n'est pas valide : groupe inconnu {contenu.groupe}"
                )
            if groupe.archive:
                raise ConflitEtat(
                    f"Le groupe {groupe.nom} est archivé : modifiez le modèle."
                )
            cibles: list[str] = []
        else:
            cibles = self._cibles_application(modele, membres)
        regle_echeance = modele.echeance
        if echeance is not None:
            regle_echeance = EcheanceModele.lire(_en_dict(echeance), "echeance")
            regle_echeance.valider()
        if cree_par is not None and cree_par not in self._membres:
            raise ErreurValidation(f"cree_par : membre inconnu {cree_par}", "cree_par")

        sautes, existants, groupe_saute = calcul_modeles.sautes(
            modele.id,
            modele.pour,
            cibles,
            None if groupe is None else groupe.id,
            self._tickets.values(),
        )
        maintenant = self._maintenant()
        jour = calcul_modeles.echeance_de(
            regle_echeance,
            contenu.heure if regle_echeance.type != TypeEcheanceModele.AUCUNE else None,
            dt_util.as_local(maintenant).date(),
        )
        restants = [i for i in cibles if i not in sautes]
        if modele.pour == PourModele.CHACUN:
            repartition: list[tuple[tuple[str, ...], str | None]] = [
                ((i,), None) for i in restants
            ]
        elif modele.pour == PourModele.ENSEMBLE:
            repartition = [(tuple(restants), None)] if restants else []
        else:
            assert groupe is not None
            repartition = [] if groupe_saute else [((), groupe.id)]
        debut = self._fin_de_colonne(Statut.A_FAIRE)
        tickets: list[Ticket] = []
        for rang, (assignes, groupe_id) in enumerate(repartition):
            ticket = Ticket(
                id=uuid.uuid4().hex,
                titre=contenu.titre,
                description=contenu.description,
                projet=contenu.projet,
                statut=Statut.A_FAIRE,
                assignes=assignes,
                groupe=groupe_id,
                priorite=contenu.priorite,
                echeance=jour,
                etiquettes=contenu.etiquettes,
                ordre=debut + rang,
                cree_par=cree_par,
                cree_le=maintenant,
                maj_le=maintenant,
                picto=contenu.picto,
                nature=contenu.nature or projet.nature_par_defaut,
                cree_par_systeme=systeme,
                modele_id=modele.id,
            )
            self._verifier_ticket(ticket)
            self._verifier_references_actives(ticket)
            tickets.append(ticket)

        def prenom(ident: str) -> str:
            membre = self._membres.get(ident)
            return ident if membre is None else membre.prenom

        message = calcul_modeles.message_application(
            self.textes_serveur(),
            nom=modele.nom,
            pour=modele.pour,
            crees=[prenom(i) for i in restants],
            sautes_=[prenom(i) for i in sautes],
            groupe=None if groupe is None else groupe.nom,
            groupe_cree=bool(tickets) and groupe is not None,
        )
        for ticket in tickets:
            self._tickets[ticket.id] = ticket
        if tickets:
            self._publier(
                [self._changement_ticket(Action.CREE, t, None) for t in tickets],
                origine,
            )
            await self._async_sauver()
        return ResultatApplication(
            modele_id=modele.id,
            tickets=tuple(tickets),
            membres_sautes=tuple(sautes),
            tickets_existants=tuple(existants),
            message=message,
            groupe_saute=groupe_saute,
        )

    async def async_annuler_application(
        self,
        cibles: Iterable[tuple[str, int]],
        *,
        origine: Origine | None = None,
    ) -> tuple[list[Ticket], list[str]]:
        """« Annuler » : archive les tickets donnés s'ils sont inchangés (3.5).

        Pour chaque ``(ticket_id, version)`` : un ticket existant, non
        archivé, né d'un modèle et à la même version est archivé ; sinon il
        est gardé, sans erreur. Une écriture ; rien à archiver : ni
        publication ni sauvegarde. Renvoie (archivés, identifiants gardés).
        """
        maintenant = self._maintenant()
        archives: list[Ticket] = []
        gardes: list[str] = []
        lot: list[Changement] = []
        vus: set[str] = set()
        for ticket_id, version in cibles:
            if ticket_id in vus:
                continue
            vus.add(ticket_id)
            actuel = self._tickets.get(ticket_id)
            if (
                actuel is None
                or actuel.archive_le is not None
                or actuel.modele_id is None
                or actuel.version != version
            ):
                gardes.append(ticket_id)
                continue
            ticket = self._remplacer_ticket(
                actuel, archive_le=maintenant, maj_le=maintenant
            )
            self._tickets[ticket_id] = ticket
            archives.append(ticket)
            lot.append(self._changement_ticket(Action.ARCHIVE, ticket, actuel))
        if lot:
            self._publier(lot, origine)
            await self._async_sauver()
        return archives, gardes
