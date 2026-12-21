"""Références d'un projet, d'un membre, d'un groupe ou d'un modèle (P2-b, 3.2).

Les actions ``kanban_familial.*`` acceptent un identifiant **ou** un nom,
pour que les automatisations restent lisibles (``projet: quotidien``,
``groupe: enfants``). Règle, la même pour les trois :

1. un identifiant exact d'un objet existant (archivé compris) : c'est lui.
   L'identifiant ne change jamais, même quand on renomme : une automatisation
   écrite avec un identifiant ne casse pas (CL3) ;
2. sinon le nom, comparé par slug (``slugify``) : casse et accents ignorés.
   Parmi les objets actifs, un seul : c'est lui ; plusieurs : ambiguïté.
   Aucun actif mais un archivé : c'est lui, et le gestionnaire refusera
   ensuite avec son propre message ;
3. sinon : référence inconnue.

Module pur : il ne lit que le gestionnaire.
"""

from __future__ import annotations

from collections.abc import Callable, Iterable
from typing import TYPE_CHECKING

from homeassistant.util import slugify

from .exceptions import ErreurValidation


class ReferenceInconnue(ErreurValidation):
    """Aucun objet ne porte ce nom ni cet identifiant (lot P3-n).

    Toujours ``invalid_format`` pour les actions et le WebSocket ; les gestes
    des assistants la rendent en ``not_found``.
    """


if TYPE_CHECKING:
    from .manager import KanbanManager


def _resoudre[T](
    ref: str,
    objets: Iterable[T],
    *,
    ident: Callable[[T], str],
    nom: Callable[[T], str],
    archive: Callable[[T], bool],
    champ: str,
    genre: str,
    pluriel: str,
) -> str:
    """Identifiant désigné par ``ref`` (règle du module)."""
    liste = list(objets)
    if any(ident(o) == ref for o in liste):
        return ref
    cle = slugify(ref)
    memes = [o for o in liste if cle and slugify(nom(o)) == cle]
    actifs = [o for o in memes if not archive(o)]
    if len(actifs) == 1:
        return ident(actifs[0])
    if len(actifs) > 1:
        idents = ", ".join(ident(o) for o in actifs)
        raise ErreurValidation(
            f"{champ} : « {ref} » désigne plusieurs {pluriel} ({idents}) ; "
            "utilisez l'identifiant.",
            champ,
        )
    if memes:
        return ident(memes[0])
    raise ReferenceInconnue(f"{champ} : aucun {genre} ne s'appelle « {ref} ».", champ)


def resoudre_projet(manager: KanbanManager, ref: str, champ: str = "projet") -> str:
    """Identifiant du projet désigné par son identifiant ou son nom."""
    return _resoudre(
        ref,
        manager.projets(),
        ident=lambda p: p.id,
        nom=lambda p: p.nom,
        archive=lambda p: p.archive,
        champ=champ,
        genre="projet",
        pluriel="projets",
    )


def resoudre_groupe(manager: KanbanManager, ref: str, champ: str = "groupe") -> str:
    """Identifiant du groupe désigné par son identifiant ou son nom."""
    return _resoudre(
        ref,
        manager.groupes(),
        ident=lambda g: g.id,
        nom=lambda g: g.nom,
        archive=lambda g: g.archive,
        champ=champ,
        genre="groupe",
        pluriel="groupes",
    )


def resoudre_membre(manager: KanbanManager, ref: str, champ: str = "assignes") -> str:
    """Identifiant du membre désigné par son identifiant ou son prénom."""
    return _resoudre(
        ref,
        manager.membres(),
        ident=lambda m: m.id,
        nom=lambda m: m.prenom,
        archive=lambda m: m.archive,
        champ=champ,
        genre="membre",
        pluriel="membres",
    )


def resoudre_membres(
    manager: KanbanManager, refs: Iterable[str], champ: str = "assignes"
) -> list[str]:
    """Identifiants des membres, dans l'ordre, doublons retirés."""
    return list(dict.fromkeys(resoudre_membre(manager, r, champ) for r in refs))


def resoudre_modele(manager: KanbanManager, ref: str, champ: str = "modele") -> str:
    """Identifiant du modèle de tâche désigné par son identifiant ou son nom.

    Lot P3-e. L'entité ``button.kanban_modele_*`` est résolue avant, par le
    registre (``services.py``).
    """
    return _resoudre(
        ref,
        manager.modeles(),
        ident=lambda m: m.id,
        nom=lambda m: m.nom,
        archive=lambda m: m.archive,
        champ=champ,
        genre="modèle",
        pluriel="modèles",
    )
