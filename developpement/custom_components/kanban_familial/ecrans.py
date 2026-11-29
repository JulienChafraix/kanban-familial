"""Règles des écrans partagés (lot P1-d), communes à leurs deux points d'écriture.

Les comptes HA des écrans partagés vivent dans une seule clé,
``entry.options["ecrans_partages"]``, écrite par le flux d'options
(``config_flow.py``, administrateurs HA) et par la commande WebSocket
``ecrans/modifier`` (tout parent, Paramètres du panneau). Les deux appellent
les fonctions de ce module : les règles sont donc les mêmes.

- Un compte **nouvellement** ajouté doit être actif, ni système, ni
  administrateur, et lié à aucun membre.
- Un compte déjà déclaré reste accepté, même s'il n'est plus conforme : il est
  signalé, et ne disparaît pas en silence (P1-b, M1). Le retirer sans le dire
  pourrait donner à la tablette les droits d'un parent.

Module pur : de l'utilisateur HA, on ne lit que ``id``, ``name``,
``is_active``, ``system_generated`` et ``is_admin``.
"""

from __future__ import annotations

from collections.abc import Iterable, Mapping, Sequence, Set
from typing import TYPE_CHECKING

from .const import OPTION_ECRANS_PARTAGES
from .exceptions import ErreurValidation

if TYPE_CHECKING:
    from homeassistant.auth.models import User

    from .models import Membre

# Libellés français des raisons (message d'erreur de ecrans/modifier).
LIBELLES_RAISONS: dict[str, str] = {
    "inexistant": "inexistant",
    "desactive": "désactivé",
    "systeme": "compte système",
    "admin": "administrateur",
    "lie": "lié à un membre",
}


def comptes_lies(membres: Iterable[Membre]) -> set[str]:
    """Comptes HA liés à un membre."""
    return {m.utilisateur_id for m in membres if m.utilisateur_id is not None}


def raisons_non_conforme(
    ident: str, utilisateur: User | None, lies: Set[str]
) -> list[str]:
    """Ce qui empêche ce compte d'être un écran partagé (liste vide s'il le peut).

    Codes : ``inexistant``, ``desactive``, ``systeme``, ``admin``, ``lie``.
    """
    if utilisateur is None:
        return ["inexistant"]
    return [
        cle
        for cle, vrai in (
            ("desactive", not utilisateur.is_active),
            ("systeme", utilisateur.system_generated),
            ("admin", utilisateur.is_admin),
            ("lie", ident in lies),
        )
        if vrai
    ]


def comptes_refuses(
    choisis: Sequence[str],
    actuels: Sequence[str],
    utilisateurs: Mapping[str, User],
    lies: Set[str],
) -> list[str]:
    """Comptes nouvellement ajoutés qui ne sont pas conformes."""
    return [
        ident
        for ident in dict.fromkeys(choisis)
        if ident not in actuels
        and raisons_non_conforme(ident, utilisateurs.get(ident), lies)
    ]


def valider_ecrans(
    choisis: Sequence[str],
    actuels: Sequence[str],
    utilisateurs: Mapping[str, User],
    lies: Set[str],
) -> list[str]:
    """Liste à enregistrer (dédoublonnée dans l'ordre).

    Lève ``ErreurValidation`` (champ ``ecrans_partages``) si un compte
    nouvellement ajouté n'est pas conforme.
    """
    refuses = comptes_refuses(choisis, actuels, utilisateurs, lies)
    if refuses:
        details = ", ".join(
            f"{nom_compte(i, utilisateurs)} ("
            + ", ".join(
                LIBELLES_RAISONS[r]
                for r in raisons_non_conforme(i, utilisateurs.get(i), lies)
            )
            + ")"
            for i in refuses
        )
        raise ErreurValidation(
            f"{OPTION_ECRANS_PARTAGES} : compte non conforme : {details}",
            OPTION_ECRANS_PARTAGES,
        )
    return list(dict.fromkeys(choisis))


def nom_compte(ident: str, utilisateurs: Mapping[str, User]) -> str:
    """Nom affiché d'un compte (son identifiant s'il n'a pas de nom)."""
    utilisateur = utilisateurs.get(ident)
    return (utilisateur.name if utilisateur else None) or ident
