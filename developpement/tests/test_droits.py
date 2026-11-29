"""Tests unitaires des droits (droits.py, sans WebSocket), section 6.2.

CA1, CA2 (résolution de l'acteur, au_nom_de) et règles de CA4 à CA10.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any

import pytest

from custom_components.kanban_familial.const import Role, Statut
from custom_components.kanban_familial.droits import (
    Acteur,
    Profil,
    est_son_ticket,
    exiger_ecriture,
    resoudre_acteur,
    verifier_administration,
    verifier_creation,
    verifier_deplacement,
    verifier_liaison,
    verifier_limite_en_cours,
    verifier_membre_cible,
    verifier_parent,
    verifier_prise,
    verifier_rendu,
)
from custom_components.kanban_familial.exceptions import (
    ConflitEtat,
    ElementIntrouvable,
    LimiteEnCours,
    NonAutorise,
)
from custom_components.kanban_familial.models import Membre, Reglages, Ticket

INSTANT = datetime(2026, 11, 28, 9, 0, tzinfo=UTC)

PARENT_A = Membre(
    id="parent_a",
    prenom="Parent A",
    role=Role.PARENT,
    couleur="#111111",
    utilisateur_id="u-parent-admin",
)
PARENT_B = Membre(
    id="parent_b",
    prenom="Parent B",
    role=Role.PARENT,
    couleur="#222222",
    utilisateur_id="u-parent",
)
ENFANT_1 = Membre(id="enfant_1", prenom="Enfant 1", role=Role.ENFANT, couleur="#333333")
ENFANT_2 = Membre(
    id="enfant_2",
    prenom="Enfant 2",
    role=Role.ENFANT,
    couleur="#444444",
    utilisateur_id="u-enfant-lie",
)
ECRANS = frozenset({"u-tablette"})


@dataclass
class FauxUtilisateur:
    """Les trois attributs de User que lit droits.py."""

    id: str
    is_admin: bool = False
    system_generated: bool = False


class FauxGestionnaire:
    """Les deux lectures du gestionnaire que fait resoudre_acteur."""

    def __init__(self, *membres: Membre) -> None:
        self._membres = {m.id: m for m in membres}

    def membre(self, membre_id: str) -> Membre:
        try:
            return self._membres[membre_id]
        except KeyError:
            raise ElementIntrouvable("membre", membre_id) from None

    def membre_par_utilisateur(self, utilisateur_id: str) -> Membre | None:
        return next(
            (m for m in self._membres.values() if m.utilisateur_id == utilisateur_id),
            None,
        )


GESTIONNAIRE = FauxGestionnaire(PARENT_A, PARENT_B, ENFANT_1, ENFANT_2)


def _resoudre(
    user: FauxUtilisateur,
    au_nom_de: str | None = None,
    gestionnaire: FauxGestionnaire = GESTIONNAIRE,
) -> Acteur:
    return resoudre_acteur(gestionnaire, ECRANS, user, au_nom_de)  # type: ignore[arg-type]


def _acteur(
    profil: Profil,
    membre: Membre | None = None,
    *,
    admin: bool = False,
    ecran: bool = False,
) -> Acteur:
    return Acteur(
        profil=profil,
        membre=membre,
        utilisateur_id="u",
        ecran_partage=ecran,
        admin_ha=admin,
    )


def _ticket(**champs: Any) -> Ticket:
    valeurs: dict[str, Any] = {
        "id": "t1",
        "titre": "Ticket",
        "projet": "maison",
        "ordre": 1.0,
        "cree_le": INSTANT,
        "maj_le": INSTANT,
    }
    return Ticket(**{**valeurs, **champs})


PARENT = _acteur(Profil.PARENT, PARENT_A, admin=True)
PARENT_NON_ADMIN = _acteur(Profil.PARENT, PARENT_B)
ADMIN_NON_LIE = _acteur(Profil.PARENT, admin=True)
ENFANT = _acteur(Profil.ENFANT, ENFANT_1, ecran=True)
ECRAN = _acteur(Profil.ECRAN, ecran=True)
LECTEUR = _acteur(Profil.LECTEUR)


# ---------------------------------------------------------------------------
# resoudre_acteur : tableau 3.1, CL1 à CL4, CL6 à CL8, CL27
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("user", "au_nom_de", "attendu"),
    [
        # 1. utilisateur système (CL1), même admin
        (
            FauxUtilisateur("u-sup", is_admin=True, system_generated=True),
            None,
            (Profil.LECTEUR, None, False, False),
        ),
        # 2. écran partagé, sans puis avec au_nom_de
        (FauxUtilisateur("u-tablette"), None, (Profil.ECRAN, None, True, False)),
        (
            FauxUtilisateur("u-tablette"),
            "enfant_1",
            (Profil.ENFANT, "enfant_1", True, False),
        ),
        # 3. lié à un membre : rôle du membre
        (
            FauxUtilisateur("u-parent-admin", is_admin=True),
            None,
            (Profil.PARENT, "parent_a", False, True),
        ),
        # Q1 : un parent non administrateur HA a la gestion.
        (FauxUtilisateur("u-parent"), None, (Profil.PARENT, "parent_b", False, True)),
        (
            FauxUtilisateur("u-enfant-lie"),
            None,
            (Profil.ENFANT, "enfant_2", False, False),
        ),
        # 4. admin non lié
        (
            FauxUtilisateur("u-admin", is_admin=True),
            None,
            (Profil.PARENT, None, False, True),
        ),
        # 5. autre
        (FauxUtilisateur("u-invite"), None, (Profil.LECTEUR, None, False, False)),
    ],
)
def test_resoudre_acteur(
    user: FauxUtilisateur, au_nom_de: str | None, attendu: tuple[Any, ...]
) -> None:
    """CA1 : profil, membre, écran partagé et administration de chaque cas."""
    acteur = _resoudre(user, au_nom_de)
    profil, membre_id, ecran, administration = attendu
    assert acteur.profil is profil
    assert acteur.membre_id == membre_id
    assert acteur.ecran_partage is ecran
    assert acteur.administration is administration
    assert acteur.utilisateur_id == user.id
    assert acteur.moi() == {
        "profil": profil.value,
        "membre_id": membre_id,
        "ecran_partage": ecran,
        "administration": administration,
        "membre_archive": False,
    }


def test_ecran_admin_et_lie() -> None:
    """CL2, CL3 : un écran reste un écran, même admin et lié à un membre."""
    lie = Membre(
        id="parent_c",
        prenom="Parent C",
        role=Role.PARENT,
        couleur="#555555",
        utilisateur_id="u-tablette",
    )
    gestionnaire = FauxGestionnaire(lie, ENFANT_1)
    acteur = _resoudre(FauxUtilisateur("u-tablette", is_admin=True), None, gestionnaire)
    assert acteur.profil is Profil.ECRAN
    assert acteur.admin_ha is False
    assert acteur.membre is None


def test_admin_lie_a_un_enfant() -> None:
    """CL4 : le lien prime sur le statut d'administrateur."""
    acteur = _resoudre(FauxUtilisateur("u-enfant-lie", is_admin=True))
    assert acteur.profil is Profil.ENFANT
    assert acteur.administration is False


@pytest.mark.parametrize(
    "user",
    [
        FauxUtilisateur("u-parent-admin", is_admin=True),  # CL7 : un parent
        FauxUtilisateur("u-enfant-lie"),  # CL6
        FauxUtilisateur("u-admin", is_admin=True),
        FauxUtilisateur("u-invite"),
        FauxUtilisateur("u-sup", is_admin=True, system_generated=True),
    ],
)
def test_au_nom_de_hors_ecran_refuse(user: FauxUtilisateur) -> None:
    """CA2, CL6, CL7 : personne n'agit au nom d'un autre hors de la tablette."""
    with pytest.raises(NonAutorise):
        _resoudre(user, "enfant_1")


def test_au_nom_de_inconnu_ou_parent() -> None:
    """CA2, CL8, CL27 : membre inconnu ou supprimé, puis membre parent."""
    tablette = FauxUtilisateur("u-tablette")
    with pytest.raises(ElementIntrouvable):
        _resoudre(tablette, "inconnu")
    with pytest.raises(ElementIntrouvable):
        _resoudre(tablette, "enfant_1", FauxGestionnaire(PARENT_A))
    with pytest.raises(NonAutorise):
        _resoudre(tablette, "parent_a")


def test_origine() -> None:
    """L'origine reprend le compte, le membre et l'écran ; le client ne voit pas le compte."""
    origine = ENFANT.origine()
    assert (origine.utilisateur_id, origine.membre_id, origine.ecran_partage) == (
        "u",
        "enfant_1",
        True,
    )
    assert origine.as_dict() == {"membre_id": "enfant_1", "ecran_partage": True}


# ---------------------------------------------------------------------------
# verifier_creation : profil x statut x option x champ interdit
# ---------------------------------------------------------------------------

OPTION_OFF = Reglages()
OPTION_ON = Reglages(enfants_creent_directement=True)
BASE = {"titre": "Idée", "projet": "maison"}


@pytest.mark.parametrize("reglages", [OPTION_OFF, OPTION_ON])
@pytest.mark.parametrize("statut", [None, *Statut])
def test_creation_parent(reglages: Reglages, statut: Statut | None) -> None:
    """Un parent crée dans tout statut ; cree_par = son membre (ou None)."""
    champs = {**BASE, "priorite": "haute"} | (
        {} if statut is None else {"statut": statut}
    )
    assert verifier_creation(PARENT, reglages, champs) == {
        **champs,
        "cree_par": "parent_a",
    }
    assert verifier_creation(ADMIN_NON_LIE, reglages, champs)["cree_par"] is None


@pytest.mark.parametrize(
    ("statut", "option", "attendu"),
    [
        (None, False, "idee"),
        ("idee", False, "idee"),
        ("a_faire", False, "idee"),
        (None, True, "a_faire"),
        ("idee", True, "idee"),
        ("a_faire", True, "a_faire"),
        ("en_cours", False, None),
        ("en_attente", False, None),
        ("fait", False, None),
        ("en_cours", True, None),
        ("en_attente", True, None),
        ("fait", True, None),
    ],
)
def test_creation_enfant_statut(
    statut: str | None, option: bool, attendu: str | None
) -> None:
    """CA4, CL10 : statut forcé à idee sans l'option ; en_cours, en_attente, fait refusés."""
    reglages = OPTION_ON if option else OPTION_OFF
    champs = BASE | ({} if statut is None else {"statut": statut})
    if attendu is None:
        with pytest.raises(NonAutorise):
            verifier_creation(ENFANT, reglages, champs)
        return
    resultat = verifier_creation(ENFANT, reglages, champs)
    assert resultat["statut"] == attendu
    assert resultat["cree_par"] == "enfant_1"


@pytest.mark.parametrize("option", [False, True])
@pytest.mark.parametrize(
    "champ",
    [
        {"groupe": "enfants"},
        {"priorite": "haute"},
        {"echeance": {"date": "2026-12-01"}},
        {"etiquettes": ["x"]},
        {"attente": None},
        {"ordre": 1},
        {"cree_par": "enfant_2"},
    ],
)
def test_creation_enfant_champ_interdit(champ: dict[str, Any], option: bool) -> None:
    """CL10 : tout champ hors titre, projet, description, statut, assignes est refusé."""
    reglages = OPTION_ON if option else OPTION_OFF
    with pytest.raises(NonAutorise, match=next(iter(champ))):
        verifier_creation(ENFANT, reglages, BASE | champ)


def test_creation_enfant_assignes() -> None:
    """CL10 : un enfant n'assigne qu'à lui-même."""
    assert (
        verifier_creation(ENFANT, OPTION_ON, BASE | {"assignes": []})["assignes"] == []
    )
    assert verifier_creation(ENFANT, OPTION_ON, BASE | {"assignes": ["enfant_1"]})
    for assignes in (["enfant_2"], ["enfant_1", "enfant_2"]):
        with pytest.raises(NonAutorise):
            verifier_creation(ENFANT, OPTION_ON, BASE | {"assignes": assignes})


@pytest.mark.parametrize("option", [False, True])
def test_creation_ecran(option: bool) -> None:
    """CL9 : idée seulement, cree_par None ; autres champs ou statuts refusés."""
    reglages = OPTION_ON if option else OPTION_OFF
    for statut in (None, "idee", "a_faire"):
        champs = (
            BASE | {"description": "d"} | ({} if statut is None else {"statut": statut})
        )
        resultat = verifier_creation(ECRAN, reglages, champs)
        assert resultat["statut"] == "idee"
        assert resultat["cree_par"] is None
    for statut in ("en_cours", "en_attente", "fait"):
        with pytest.raises(NonAutorise, match="choisissez d'abord l'enfant"):
            verifier_creation(ECRAN, reglages, BASE | {"statut": statut})
    for champ in ({"priorite": "haute"}, {"assignes": []}, {"groupe": None}):
        with pytest.raises(NonAutorise, match="choisissez d'abord l'enfant"):
            verifier_creation(ECRAN, reglages, BASE | champ)


def test_creation_lecteur() -> None:
    """Un lecteur ne crée rien."""
    with pytest.raises(NonAutorise, match="Lecture seule"):
        verifier_creation(LECTEUR, OPTION_ON, BASE)
    with pytest.raises(NonAutorise):
        exiger_ecriture(LECTEUR)
    exiger_ecriture(ECRAN)


# ---------------------------------------------------------------------------
# verifier_deplacement : son ticket ou non, couples de statuts, attente
# ---------------------------------------------------------------------------

COLONNES = [Statut.A_FAIRE, Statut.EN_COURS, Statut.EN_ATTENTE, Statut.FAIT]


@pytest.mark.parametrize("actuel", list(Statut))
@pytest.mark.parametrize("demande", list(Statut))
def test_deplacement_parent(actuel: Statut, demande: Statut) -> None:
    """Un parent fait toute transition, sur tout ticket."""
    verifier_deplacement(PARENT_NON_ADMIN, _ticket(statut=actuel), demande, True)


@pytest.mark.parametrize("actuel", list(Statut))
@pytest.mark.parametrize("demande", list(Statut))
def test_deplacement_enfant_son_ticket(actuel: Statut, demande: Statut) -> None:
    """CA7, CL11 : un enfant reste entre a_faire, en_cours, en_attente et fait."""
    ticket = _ticket(statut=actuel, assignes=("enfant_1",))
    if actuel in COLONNES and demande in COLONNES:
        verifier_deplacement(ENFANT, ticket, demande, False)
    else:
        with pytest.raises(NonAutorise):
            verifier_deplacement(ENFANT, ticket, demande, False)


@pytest.mark.parametrize("actuel", COLONNES)
@pytest.mark.parametrize("demande", COLONNES)
def test_deplacement_enfant_attente(actuel: Statut, demande: Statut) -> None:
    """CL12 : un motif seulement en entrant en attente."""
    ticket = _ticket(statut=actuel, assignes=("enfant_1",))
    if demande == Statut.EN_ATTENTE and actuel != Statut.EN_ATTENTE:
        verifier_deplacement(ENFANT, ticket, demande, True)
    else:
        with pytest.raises(NonAutorise):
            verifier_deplacement(ENFANT, ticket, demande, True)


@pytest.mark.parametrize(
    "ticket",
    [
        _ticket(assignes=("enfant_2",)),  # ticket d'un autre
        _ticket(groupe="enfants"),  # ticket de groupe non pris
        _ticket(assignes=("enfant_1",), archive_le=INSTANT),  # archivé
    ],
)
def test_deplacement_enfant_pas_son_ticket(ticket: Ticket) -> None:
    """CA7 : un enfant ne déplace que son ticket."""
    assert not est_son_ticket(ENFANT, ticket)
    with pytest.raises(NonAutorise, match="ses propres tickets"):
        verifier_deplacement(ENFANT, ticket, Statut.EN_COURS, False)


def test_deplacement_ecran_et_lecteur() -> None:
    """Écran sans enfant et lecteur ne déplacent rien."""
    ticket = _ticket(assignes=("enfant_1",))
    with pytest.raises(NonAutorise, match="choisissez d'abord l'enfant"):
        verifier_deplacement(ECRAN, ticket, Statut.EN_COURS, False)
    with pytest.raises(NonAutorise, match="Lecture seule"):
        verifier_deplacement(LECTEUR, ticket, Statut.EN_COURS, False)


# ---------------------------------------------------------------------------
# verifier_prise
# ---------------------------------------------------------------------------

ENFANTS = ["enfant_1", "enfant_2"]


def test_prise_autorisee() -> None:
    """CA8 : un membre du groupe prend un ticket non pris (enfant ou parent)."""
    for statut in (Statut.A_FAIRE, Statut.EN_COURS, Statut.EN_ATTENTE):
        verifier_prise(ENFANT, _ticket(groupe="enfants", statut=statut), ENFANTS)
    verifier_prise(PARENT, _ticket(groupe="parents"), ["parent_a", "parent_b"])


@pytest.mark.parametrize(
    ("acteur", "ticket", "membres", "erreur"),
    [
        (ENFANT, _ticket(groupe="parents"), ["parent_a"], NonAutorise),
        (
            ENFANT,
            _ticket(groupe="enfants", assignes=("enfant_2",)),
            ENFANTS,
            ConflitEtat,
        ),
        (ENFANT, _ticket(), [], ConflitEtat),  # sans groupe
        (ENFANT, _ticket(groupe="enfants", statut=Statut.IDEE), ENFANTS, ConflitEtat),
        (ENFANT, _ticket(groupe="enfants", statut=Statut.FAIT), ENFANTS, ConflitEtat),
        (ENFANT, _ticket(groupe="enfants", archive_le=INSTANT), ENFANTS, ConflitEtat),
        (ADMIN_NON_LIE, _ticket(groupe="parents"), ["parent_a"], NonAutorise),
        (ECRAN, _ticket(groupe="enfants"), ENFANTS, NonAutorise),
        (LECTEUR, _ticket(groupe="enfants"), ENFANTS, NonAutorise),
    ],
)
def test_prise_refusee(
    acteur: Acteur, ticket: Ticket, membres: list[str], erreur: type[Exception]
) -> None:
    """CA8, CL14, CL15 : hors du groupe, déjà pris, sans groupe, idée, fait."""
    with pytest.raises(erreur):
        verifier_prise(acteur, ticket, membres)


# ---------------------------------------------------------------------------
# verifier_rendu (Q2)
# ---------------------------------------------------------------------------

PRIS_E1 = {"groupe": "enfants", "assignes": ("enfant_1",), "pris_par": "enfant_1"}


def test_rendu_autorise() -> None:
    """Q2 : l'enfant rend le ticket qu'il a pris, encore à faire ; le parent aussi."""
    verifier_rendu(ENFANT, _ticket(**PRIS_E1))
    verifier_rendu(_acteur(Profil.ENFANT, ENFANT_1), _ticket(**PRIS_E1))  # enfant lié
    verifier_rendu(
        PARENT,
        _ticket(groupe="parents", assignes=("parent_a",), pris_par="parent_a"),
    )


@pytest.mark.parametrize(
    ("acteur", "ticket", "erreur", "message"),
    [
        (LECTEUR, _ticket(**PRIS_E1), NonAutorise, "Lecture seule"),
        (ECRAN, _ticket(**PRIS_E1), NonAutorise, "choisissez d'abord"),
        (ADMIN_NON_LIE, _ticket(**PRIS_E1), NonAutorise, "aucun membre lié"),
        # Pris par un autre enfant.
        (
            ENFANT,
            _ticket(groupe="enfants", assignes=("enfant_2",), pris_par="enfant_2"),
            NonAutorise,
            "pris vous-même",
        ),
        # Assigné par un parent (pas de prise), avec ou sans groupe.
        (
            ENFANT,
            _ticket(groupe="enfants", assignes=("enfant_1",)),
            NonAutorise,
            "pris vous-même",
        ),
        (ENFANT, _ticket(assignes=("enfant_1",)), ConflitEtat, "ticket de groupe"),
        (ENFANT, _ticket(groupe="enfants"), ConflitEtat, "pris par personne"),
        (
            ENFANT,
            _ticket(
                groupe="enfants", assignes=("enfant_1", "enfant_2"), pris_par="enfant_1"
            ),
            ConflitEtat,
            "D'autres membres",
        ),
        (
            ENFANT,
            _ticket(**PRIS_E1, statut=Statut.EN_COURS),
            ConflitEtat,
            "encore à faire",
        ),
        (ENFANT, _ticket(**PRIS_E1, statut=Statut.FAIT), ConflitEtat, "encore à faire"),
        (ENFANT, _ticket(**PRIS_E1, archive_le=INSTANT), ConflitEtat, "archivé"),
    ],
)
def test_rendu_refuse(
    acteur: Acteur, ticket: Ticket, erreur: type[Exception], message: str
) -> None:
    """Q2 : rien d'autre que son propre ticket pris, seul et pas commencé."""
    with pytest.raises(erreur, match=message):
        verifier_rendu(acteur, ticket)


# ---------------------------------------------------------------------------
# verifier_parent, verifier_administration, verifier_membre_cible
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    "action", ["modifier", "assigner", "valider", "ecarter", "archiver", "supprimer"]
)
def test_actions_de_parent(action: str) -> None:
    """CA6, CA9 : réservées aux parents, admin ou non."""
    for acteur in (PARENT, PARENT_NON_ADMIN, ADMIN_NON_LIE):
        verifier_parent(acteur, action)
    with pytest.raises(NonAutorise, match="Seul un parent"):
        verifier_parent(ENFANT, action)
    with pytest.raises(NonAutorise, match="choisissez d'abord l'enfant"):
        verifier_parent(ECRAN, action)
    with pytest.raises(NonAutorise, match="Lecture seule"):
        verifier_parent(LECTEUR, action)


def test_administration() -> None:
    """CA10, CL5, CL22 : gestion pour tout parent, admin HA ou non (Q1)."""
    verifier_administration(PARENT)
    verifier_administration(PARENT_NON_ADMIN)
    verifier_administration(ADMIN_NON_LIE)
    for acteur in (
        ENFANT,
        ECRAN,
        LECTEUR,
        # Un écran ou un enfant reste refusé, même administrateur HA.
        _acteur(Profil.ENFANT, ENFANT_2, admin=True),
        _acteur(Profil.ECRAN, ecran=True, admin=True),
    ):
        with pytest.raises(NonAutorise):
            verifier_administration(acteur)


@pytest.mark.parametrize(
    ("acteur", "message"),
    [
        (ECRAN, "choisissez d'abord l'enfant"),
        (LECTEUR, "Lecture seule"),
        (ENFANT, "Gestion réservée aux parents"),
    ],
)
def test_administration_message(acteur: Acteur, message: str) -> None:
    """CL9, E7 : l'écran sans enfant choisi reçoit « choisissez d'abord l'enfant »."""
    with pytest.raises(NonAutorise, match=message):
        verifier_administration(acteur)


def test_membre_cible() -> None:
    """CL19 : ni se rétrograder en enfant, ni supprimer son propre membre."""
    verifier_membre_cible(PARENT, "parent_a", {"couleur": "#000000"})
    verifier_membre_cible(PARENT, "parent_a", {"role": "parent"})
    verifier_membre_cible(PARENT, "parent_b", {"role": "enfant"})
    verifier_membre_cible(PARENT, "parent_b", None)
    verifier_membre_cible(ADMIN_NON_LIE, "parent_a", None)
    with pytest.raises(NonAutorise):
        verifier_membre_cible(PARENT, "parent_a", {"role": "enfant"})
    with pytest.raises(NonAutorise):
        verifier_membre_cible(PARENT, "parent_a", None)


def test_membre_cible_deliaison() -> None:
    """CL19 étendu (Q1) : on ne délie pas son propre membre de son compte."""
    # PARENT_NON_ADMIN a pour compte HA « u » (voir _acteur).
    verifier_membre_cible(PARENT_NON_ADMIN, "parent_b", {"utilisateur_id": "u"})
    verifier_membre_cible(PARENT_NON_ADMIN, "parent_a", {"utilisateur_id": None})
    for acteur in (PARENT_NON_ADMIN, _acteur(Profil.PARENT, PARENT_B, admin=True)):
        for compte in (None, "u-autre"):
            with pytest.raises(NonAutorise, match="délier votre propre membre"):
                verifier_membre_cible(acteur, "parent_b", {"utilisateur_id": compte})


def test_liaison() -> None:
    """CL19 étendu : l'acteur ne lie pas son propre compte à un membre enfant."""
    # ADMIN_NON_LIE et PARENT ont pour compte HA « u » (voir _acteur).
    verifier_liaison(ADMIN_NON_LIE, Role.PARENT, "u")
    verifier_liaison(ADMIN_NON_LIE, Role.ENFANT, "u-autre")
    verifier_liaison(ADMIN_NON_LIE, Role.ENFANT, None)
    verifier_liaison(PARENT, "parent", "u")
    for acteur in (ADMIN_NON_LIE, PARENT):
        for role in (Role.ENFANT, "enfant"):
            with pytest.raises(NonAutorise, match="votre propre compte"):
                verifier_liaison(acteur, role, "u")


# ---------------------------------------------------------------------------
# verifier_limite_en_cours (Q3)
# ---------------------------------------------------------------------------

LIMITE_2 = Reglages(limite_en_cours_active=True, limite_en_cours=2)
MEMBRES = {m.id: m for m in (PARENT_A, PARENT_B, ENFANT_1, ENFANT_2)}


def _en_cours(ident: str, *assignes: str, **champs: Any) -> Ticket:
    return _ticket(id=ident, statut=Statut.EN_COURS, assignes=assignes, **champs)


def _limite(
    acteur: Acteur,
    ticket: Ticket,
    tickets: list[Ticket],
    *,
    statut: Statut = Statut.EN_COURS,
    assignes: tuple[str, ...] | None = None,
    reglages: Reglages = LIMITE_2,
) -> None:
    verifier_limite_en_cours(
        acteur,
        reglages,
        ticket,
        statut,
        ticket.assignes if assignes is None else assignes,
        tickets,
        MEMBRES,
    )


def test_limite_active_par_defaut() -> None:
    """Q3 : active par défaut, à 3."""
    assert (Reglages().limite_en_cours_active, Reglages().limite_en_cours) == (True, 3)


def test_limite_autorisee_jusqu_a_n() -> None:
    """Q3 : un enfant entre en cours tant qu'il en a moins de N."""
    nouveau = _ticket(id="n", assignes=("enfant_1",))
    _limite(ENFANT, nouveau, [nouveau])
    _limite(ENFANT, nouveau, [nouveau, _en_cours("a", "enfant_1")])  # atteint N


def test_limite_refusee_au_n_plus_un() -> None:
    """Q3 : au N+1, refus avec un message clair."""
    nouveau = _ticket(id="n", assignes=("enfant_1",))
    tickets = [nouveau, _en_cours("a", "enfant_1"), _en_cours("b", "enfant_1")]
    with pytest.raises(LimiteEnCours, match=r"^Limite atteinte : 2 tickets en cours"):
        _limite(ENFANT, nouveau, tickets)
    # Même refus depuis le compte lié de l'enfant, et pour une autre entrée.
    lie = _acteur(Profil.ENFANT, ENFANT_1)
    attente = _ticket(id="w", statut=Statut.EN_ATTENTE, assignes=("enfant_1",))
    with pytest.raises(LimiteEnCours):
        _limite(lie, attente, [*tickets, attente])
    # Singulier pour une limite de 1.
    with pytest.raises(LimiteEnCours, match="1 ticket en cours au maximum"):
        _limite(
            ENFANT,
            nouveau,
            tickets,
            reglages=Reglages(limite_en_cours_active=True, limite_en_cours=1),
        )


def test_limite_sans_effet() -> None:
    """Q3 : limite inactive, parent, autre statut, réordonnancement, archivés."""
    nouveau = _ticket(id="n", assignes=("enfant_1",))
    pleins = [_en_cours(c, "enfant_1") for c in "abcde"]
    _limite(ENFANT, nouveau, pleins, reglages=Reglages(limite_en_cours_active=False))
    for parent in (PARENT, PARENT_NON_ADMIN, ADMIN_NON_LIE):
        _limite(parent, nouveau, pleins)
        _limite(parent, nouveau, pleins, assignes=("enfant_1", "enfant_2"))
    _limite(ENFANT, nouveau, pleins, statut=Statut.FAIT)
    # Réordonner un ticket déjà en cours n'est pas une entrée.
    _limite(ENFANT, pleins[0], pleins)
    # Les tickets archivés et ceux des parents ne comptent pas.
    archives = [_en_cours(c, "enfant_1", archive_le=INSTANT) for c in "xy"]
    _limite(ENFANT, nouveau, [nouveau, *archives])
    _limite(ENFANT, _ticket(id="n", assignes=("enfant_1", "parent_a")), pleins[:1])


def test_limite_ticket_a_deux_assignes() -> None:
    """Q3 : refus si l'un des enfants assignés dépasserait, même pas l'acteur."""
    partage = _ticket(id="p", assignes=("enfant_1", "enfant_2"))
    pleins_e2 = [_en_cours("a", "enfant_2"), _en_cours("b", "enfant_2")]
    with pytest.raises(LimiteEnCours, match="pour Enfant 2 : 2 tickets"):
        _limite(ENFANT, partage, [partage, *pleins_e2])
    # Un ticket à deux assignés compte pour chacun.
    pleins_communs = [
        _en_cours("a", "enfant_1", "enfant_2"),
        _en_cours("b", "enfant_2"),
    ]
    nouveau_e1 = _ticket(id="n", assignes=("enfant_1",))
    _limite(ENFANT, nouveau_e1, pleins_communs)
    with pytest.raises(LimiteEnCours):
        _limite(_acteur(Profil.ENFANT, ENFANT_2), partage, pleins_communs)
    # Déjà en cours pour Enfant 2 : seul Enfant 1 entre, et il a de la place.
    en_cours_e2 = _en_cours("p", "enfant_2")
    _limite(
        ENFANT,
        en_cours_e2,
        [*pleins_e2, en_cours_e2],
        assignes=("enfant_1", "enfant_2"),
    )
