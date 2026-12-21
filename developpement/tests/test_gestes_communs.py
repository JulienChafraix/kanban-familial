"""Lot P3-n : un seul chemin d'écriture pour le WebSocket et les assistants (CA23)."""

from __future__ import annotations

import ast
from pathlib import Path
from typing import Any

from homeassistant.core import HomeAssistant
import pytest

from custom_components.kanban_familial import gestes
from custom_components.kanban_familial.exceptions import ConflitEtat, ConflitVersion

from .aide_assistants import allumer, ok
from .conftest import Kanban

pytestmark = pytest.mark.usefixtures("langue_fr")

K = Path(__file__).parent.parent / "custom_components" / "kanban_familial"
# Appels qui écrivent tout de suite par le gestionnaire (WebSocket).
_ENVELOPPES = {"_modifier_ticket", "_archiver"}


def _nom(appel: ast.expr) -> str:
    if isinstance(appel, ast.Call):
        appel = appel.func
    if isinstance(appel, ast.Attribute):
        return appel.attr
    if isinstance(appel, ast.Name):
        return appel.id
    return ""


def _ordonnes(fonction: ast.AST) -> list[ast.AST]:
    noeuds = [n for n in ast.walk(fonction) if hasattr(n, "lineno")]
    return sorted(noeuds, key=lambda n: (n.lineno, n.col_offset))


def _verifier(fichier: Path) -> int:
    """Chaque préparation est suivie, comme premier ``await``, de l'écriture."""
    arbre = ast.parse(fichier.read_text("utf-8"))
    vues = 0
    for fonction in ast.walk(arbre):
        if not isinstance(fonction, ast.AsyncFunctionDef):
            continue
        noeuds = _ordonnes(fonction)
        for i, noeud in enumerate(noeuds):
            if not (isinstance(noeud, ast.Call) and _nom(noeud).startswith("preparer")):
                continue
            suivant = next(
                (n for n in noeuds[i + 1 :] if isinstance(n, ast.Await)), None
            )
            if suivant is None:
                continue
            vues += 1
            nom = _nom(suivant.value)
            assert nom.startswith("async_") or nom in _ENVELOPPES, (
                f"{fichier.name}:{suivant.lineno} : « await {nom} » entre "
                f"{_nom(noeud)} et l'écriture ({fonction.name})"
            )
    return vues


def test_aucun_await_entre_preparation_et_ecriture() -> None:
    """CA23 : inspection du code du WebSocket et des gestes."""
    assert _verifier(K / "websocket.py") >= 6
    assert _verifier(K / "assistants" / "ecriture.py") >= 7


def test_enveloppes_du_websocket() -> None:
    """Les enveloppes du WebSocket écrivent par le gestionnaire au premier await."""
    arbre = ast.parse((K / "websocket.py").read_text("utf-8"))
    for fonction in ast.walk(arbre):
        if isinstance(fonction, ast.AsyncFunctionDef) and fonction.name in _ENVELOPPES:
            premier = next(n for n in _ordonnes(fonction) if isinstance(n, ast.Await))
            assert _nom(premier.value).startswith("async_")


def test_les_deux_voies_utilisent_gestes() -> None:
    """CA23 : les commandes et les gestes importent les mêmes ``preparer_*``."""
    for chemin in (K / "websocket.py", K / "assistants" / "ecriture.py"):
        texte = chemin.read_text("utf-8")
        for nom in (
            "preparer_creation",
            "preparer_deplacement",
            "preparer_prise",
            "preparer_assignation",
            "preparer_modification",
            "preparer_archivage",
        ):
            assert nom in texte, (chemin.name, nom)


async def test_cible(kanban: Kanban) -> None:
    """``cible`` : version contrôlée si donnée, archivage refusé sauf permis."""
    manager = kanban.manager
    ident = kanban.tickets["e1"]
    assert gestes.cible(manager, ident, None).id == ident
    assert gestes.cible(manager, ident, 1).id == ident
    with pytest.raises(ConflitVersion):
        gestes.cible(manager, ident, 7)
    await manager.async_archiver_ticket(ident)
    with pytest.raises(ConflitEtat):
        gestes.cible(manager, ident, None)
    assert gestes.cible(manager, ident, None, archive_permis=True).id == ident


@pytest.mark.parametrize(
    ("commande", "champs", "geste", "args"),
    [
        (
            "ticket/prendre",
            {"cible": "groupe_enfants"},
            "prendre",
            {"ticket": "groupe_enfants"},
        ),
        (
            "ticket/prendre",
            {"cible": "groupe_parents"},
            "prendre",
            {"ticket": "groupe_parents"},
        ),
    ],
    ids=["groupe_d_enfants", "deja_prise"],
)
async def test_memes_refus(
    hass: HomeAssistant,
    kanban: Kanban,
    commande: str,
    champs: dict[str, Any],
    geste: str,
    args: dict[str, Any],
) -> None:
    """CA23 : le refus prévu par l'aperçu est celui de la commande WebSocket."""
    await allumer(hass, kanban.manager)
    # Une tâche des parents déjà prise par Parent A.
    await kanban.manager.async_prendre_ticket(
        kanban.tickets["groupe_parents"], "parent_a"
    )
    client = await kanban.client("parent")
    cible = champs.pop("cible")
    erreur = await client.erreur(commande, **kanban.cible(cible), **champs)
    apercu = await ok(
        hass,
        kanban.utilisateurs["parent"],
        geste,
        **{**args, "ticket": kanban.tickets[args["ticket"]]},
    )
    assert apercu["refus"]["code"] == erreur["code"]
    assert apercu["refus"]["message"] == erreur["message"]
