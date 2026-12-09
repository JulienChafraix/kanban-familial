"""Droits des envies proposées par les parents (lot P3-h) : CA8, CA9.

``verifier_envies_proposees`` (gestion) et ``envies_proposees_visibles``
(instantané et événements), profil par profil. Les refus de bout en bout
sont dans ``test_envies_proposees_websocket.py`` et
``test_matrice_commandes.py``.
"""

from __future__ import annotations

from typing import Any

import pytest

from custom_components.kanban_familial.const import Role
from custom_components.kanban_familial.droits import (
    MSG_ASSIST,
    MSG_ENVIES_PROPOSEES,
    MSG_LECTURE_ARCHIVE,
    MSG_LECTURE_SEULE,
    Acteur,
    Profil,
    acteur_inconnu,
    acteur_systeme,
    envies_proposees_visibles,
    verifier_envies_proposees,
)
from custom_components.kanban_familial.exceptions import NonAutorise
from custom_components.kanban_familial.models import EnvieProposee, Membre

HORODATAGE = "2026-12-09T10:00:00+00:00"


def _membre(ident: str, role: Role) -> Membre:
    return Membre(id=ident, prenom=ident, role=role, couleur="#123456")


def _acteur(
    profil: Profil,
    membre: Membre | None = None,
    *,
    ecran: bool = False,
    archive: bool = False,
) -> Acteur:
    return Acteur(
        profil=profil,
        membre=membre,
        utilisateur_id="u",
        ecran_partage=ecran,
        admin_ha=False,
        membre_archive=archive,
    )


ENFANT_1 = _membre("enfant_1", Role.ENFANT)
ENFANT_2 = _membre("enfant_2", Role.ENFANT)
PARENT = _membre("parent_a", Role.PARENT)

ACTEURS: dict[str, Acteur] = {
    "parent": _acteur(Profil.PARENT, PARENT),
    "admin_non_lie": _acteur(Profil.PARENT),
    "systeme": acteur_systeme(),
    "enfant": _acteur(Profil.ENFANT, ENFANT_1),
    "ecran": _acteur(Profil.ECRAN, ecran=True),
    "ecran_enfant": _acteur(Profil.ENFANT, ENFANT_1, ecran=True),
    "lecteur": _acteur(Profil.LECTEUR),
    "supervisor": _acteur(Profil.LECTEUR),
    "archive": _acteur(Profil.LECTEUR, archive=True),
    "assist": acteur_inconnu(),
}


def _envie(ident: str, **champs: Any) -> EnvieProposee:
    return EnvieProposee.from_dict(
        {
            "id": ident,
            "titre": ident,
            "picto": "🎬",
            "prix": 3,
            "cree_le": HORODATAGE,
            "maj_le": HORODATAGE,
            **champs,
        }
    )


ENVIES = (
    _envie("tous"),
    _envie("pour_1", pour="certains", enfants=["enfant_1"]),
    _envie("pour_2", pour="certains", enfants=["enfant_2"]),
    _envie("retiree", archive=True),
    _envie("retiree_1", pour="certains", enfants=["enfant_1"], archive=True),
)


@pytest.mark.parametrize("nom", ["parent", "admin_non_lie", "systeme"])
def test_gestion_permise(nom: str) -> None:
    """CA8 : parent lié, admin HA non lié, acteur système."""
    verifier_envies_proposees(ACTEURS[nom])


@pytest.mark.parametrize(
    ("nom", "message"),
    [
        ("enfant", MSG_ENVIES_PROPOSEES),
        ("ecran", MSG_ENVIES_PROPOSEES),
        ("ecran_enfant", MSG_ENVIES_PROPOSEES),
        ("lecteur", MSG_LECTURE_SEULE),
        ("supervisor", MSG_LECTURE_SEULE),
        ("archive", MSG_LECTURE_ARCHIVE),
        ("assist", MSG_ASSIST),
    ],
)
def test_gestion_refusee(nom: str, message: str) -> None:
    """CA8 : messages de 5.4 (l'écran sans enfant n'est pas invité à en
    choisir un : ça ne donnerait pas le droit)."""
    with pytest.raises(NonAutorise) as err:
        verifier_envies_proposees(ACTEURS[nom])
    assert str(err.value) == message
    assert MSG_ENVIES_PROPOSEES == "Seul un parent peut gérer les envies proposées."


@pytest.mark.parametrize(
    ("nom", "attendues"),
    [
        ("parent", {"tous", "pour_1", "pour_2", "retiree", "retiree_1"}),
        ("admin_non_lie", {"tous", "pour_1", "pour_2", "retiree", "retiree_1"}),
        ("systeme", {"tous", "pour_1", "pour_2", "retiree", "retiree_1"}),
        ("ecran", {"tous", "pour_1", "pour_2"}),
        ("ecran_enfant", {"tous", "pour_1", "pour_2"}),
        ("enfant", {"tous", "pour_1"}),
        ("lecteur", set()),
        ("supervisor", set()),
        ("archive", set()),
        ("assist", set()),
    ],
)
def test_visibles(nom: str, attendues: set[str]) -> None:
    """CA9 : parent : tout ; écran : les actives ; enfant lié : les siennes ;
    lecteur, Supervisor, membre archivé, Assist : rien."""
    visible = envies_proposees_visibles(ACTEURS[nom])
    assert {e.id for e in ENVIES if visible(e)} == attendues


def test_enfant_sans_membre() -> None:
    """CA9 : un profil enfant sans membre (cas défensif) ne voit rien."""
    visible = envies_proposees_visibles(_acteur(Profil.ENFANT))
    assert not any(visible(e) for e in ENVIES)


def test_autre_enfant() -> None:
    """CA9 : Enfant 2 lié voit les envies pour tous et les siennes."""
    visible = envies_proposees_visibles(_acteur(Profil.ENFANT, ENFANT_2))
    assert {e.id for e in ENVIES if visible(e)} == {"tous", "pour_2"}
