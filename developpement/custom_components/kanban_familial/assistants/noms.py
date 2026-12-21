"""Références des assistants : noms et prénoms, jamais d'identifiant interne.

Lot P3-n, constat M6 de la relecture. Les actions HA et le WebSocket gardent
``references.py`` (« utilisez l'identifiant ») ; un assistant, lui, ne reçoit
jamais d'identifiant de membre, de groupe ou de projet. Une référence ambiguë
est refusée avec ce qui distingue les choix : rôle, groupes et « archivé »
pour un membre, membres pour un groupe, nombre de tâches pour un projet.
Puis la règle commune (``references._resoudre``) pour tout le reste.
"""

from __future__ import annotations

from collections.abc import Callable, Iterable
from typing import TYPE_CHECKING

from homeassistant.components import websocket_api
from homeassistant.util import slugify

from ..const import Role
from ..references import (
    ReferenceInconnue,
    resoudre_groupe,
    resoudre_membre,
    resoudre_projet,
)
from .outil import RefusGeste

if TYPE_CHECKING:
    from ..langues import TextesAssistants
    from ..manager import KanbanManager
    from ..models import Groupe, Membre, Projet


def _homonymes[T](
    ref: str,
    objets: Iterable[T],
    ident: Callable[[T], str],
    nom: Callable[[T], str],
    archive: Callable[[T], bool],
) -> list[T]:
    """Objets actifs du même nom (vide si ``ref`` est un identifiant exact)."""
    liste = list(objets)
    if any(ident(o) == ref for o in liste):
        return []
    cle = slugify(ref)
    return [o for o in liste if cle and slugify(nom(o)) == cle and not archive(o)]


def decrire_membre(
    manager: KanbanManager, textes: TextesAssistants, membre: Membre
) -> str:
    """« membre Enfant 1 (enfant, groupe Enfants) »."""
    groupes = [
        g.nom
        for g in manager.groupes_actifs()
        if any(m.id == membre.id for m in manager.membres_du_groupe(g.id))
    ]
    return textes.choix_membre(
        membre.prenom, membre.role == Role.PARENT, groupes, membre.archive
    )


def decrire_groupe(
    manager: KanbanManager, textes: TextesAssistants, groupe: Groupe
) -> str:
    """« groupe Enfant 1 (Enfant 1, Enfant 2) »."""
    return textes.choix_groupe(
        groupe.nom, [m.prenom for m in manager.membres_du_groupe(groupe.id)]
    )


def _decrire_projet(
    manager: KanbanManager, textes: TextesAssistants, projet: Projet
) -> str:
    taches = sum(1 for t in manager.tickets_actifs() if t.projet == projet.id)
    return textes.choix_projet(projet.nom, taches)


def _refus(textes: TextesAssistants, champ: str, ref: str, choix: list[str]) -> None:
    raise RefusGeste(websocket_api.ERR_INVALID_FORMAT, textes.ambigu(champ, ref, choix))


def membre(
    manager: KanbanManager, textes: TextesAssistants, ref: str, champ: str
) -> str:
    """Identifiant du membre désigné par son prénom (ou son identifiant)."""
    memes = _homonymes(
        ref, manager.membres(), lambda m: m.id, lambda m: m.prenom, lambda m: m.archive
    )
    if len(memes) > 1:
        _refus(textes, champ, ref, [decrire_membre(manager, textes, m) for m in memes])
    return resoudre_membre(manager, ref, champ)


def groupe(
    manager: KanbanManager, textes: TextesAssistants, ref: str, champ: str
) -> str:
    """Identifiant du groupe désigné par son nom (ou son identifiant)."""
    memes = _homonymes(
        ref, manager.groupes(), lambda g: g.id, lambda g: g.nom, lambda g: g.archive
    )
    if len(memes) > 1:
        _refus(textes, champ, ref, [decrire_groupe(manager, textes, g) for g in memes])
    return resoudre_groupe(manager, ref, champ)


def projet(
    manager: KanbanManager, textes: TextesAssistants, ref: str, champ: str
) -> str:
    """Identifiant du projet désigné par son nom (ou son identifiant)."""
    memes = _homonymes(
        ref, manager.projets(), lambda p: p.id, lambda p: p.nom, lambda p: p.archive
    )
    if len(memes) > 1:
        _refus(textes, champ, ref, [_decrire_projet(manager, textes, p) for p in memes])
    return resoudre_projet(manager, ref, champ)


__all__ = ["ReferenceInconnue", "groupe", "membre", "projet"]
