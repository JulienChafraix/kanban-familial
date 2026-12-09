"""Droits de la vérification (lot P3-g, 3.3) : CA14, CA15, à la source.

``verifier_verification`` est la règle commune aux trois voies (commande,
action, bouton de notification), testées chacune à part ailleurs
(``test_verification_websocket``, ``test_services_verification``,
``test_notifications_action``). ``geste_parent`` décide si un passage en
Fait vaut celui d'un parent.
"""

from __future__ import annotations

from homeassistant.core import Context
import pytest

from custom_components.kanban_familial.droits import (
    MSG_ASSIST,
    MSG_VERIFIER,
    Acteur,
    acteur_inconnu,
    acteur_systeme,
    geste_parent,
    resoudre_acteur_action,
    verifier_verification,
)
from custom_components.kanban_familial.exceptions import NonAutorise

from .common import origine_enfant, origine_parent
from .conftest import Kanban


def _acteur(kanban: Kanban, compte: str) -> Acteur:
    utilisateur = kanban.utilisateurs[compte]
    return resoudre_acteur_action(
        kanban.manager,
        [kanban.utilisateurs["tablette"].id],
        Context(user_id=utilisateur.id),
        utilisateur,
    )


@pytest.mark.parametrize("compte", ["parent_admin", "parent", "admin"])
async def test_parents_autorises(kanban: Kanban, compte: str) -> None:
    """CA14 : parent lié ou administrateur non lié."""
    verifier_verification(_acteur(kanban, compte))


def test_automatisation_autorisee() -> None:
    """CA14 : une automatisation (acteur système) peut valider."""
    verifier_verification(acteur_systeme())


@pytest.mark.parametrize(
    ("compte", "message"),
    [("enfant_lie", MSG_VERIFIER), ("tablette", MSG_VERIFIER), ("invite", None)],
)
async def test_refus(kanban: Kanban, compte: str, message: str | None) -> None:
    """CA14 : enfant, tablette, lecteur refusés."""
    with pytest.raises(NonAutorise) as erreur:
        verifier_verification(_acteur(kanban, compte))
    if message is not None:
        assert str(erreur.value) == message


async def test_membre_archive_refuse(kanban: Kanban) -> None:
    """CA14 : un parent dont le membre est archivé est lecteur."""
    manager = kanban.manager
    for ticket in manager.tickets_actifs():
        if "parent_b" in ticket.assignes:
            await manager.async_modifier_ticket(ticket.id, assignes=[])
    await manager.async_archiver_membre("parent_b")
    with pytest.raises(NonAutorise):
        verifier_verification(_acteur(kanban, "parent"))


def test_assist_refuse() -> None:
    """CA14 : Assist (utilisateur inconnu) : message d'Assist."""
    with pytest.raises(NonAutorise) as erreur:
        verifier_verification(acteur_inconnu())
    assert str(erreur.value) == MSG_ASSIST


@pytest.mark.parametrize(
    ("origine", "attendu"),
    [
        (None, True),
        (origine_parent(), True),
        (origine_parent(mode_enfants=True), False),
        (origine_enfant("enfant_1"), False),
        (origine_enfant("enfant_1", mode_enfants=True), False),
    ],
)
def test_geste_parent(origine: object, attendu: bool) -> None:
    """CA15 : automatisation ou parent hors mode enfants : geste de parent."""
    assert geste_parent(origine) is attendu  # type: ignore[arg-type]
