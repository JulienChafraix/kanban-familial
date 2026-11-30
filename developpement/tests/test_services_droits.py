"""Droits des actions kanban_familial.* (lot P2-b, 3.4) : CA8 et CA9.

Profil par profil : système (contexte sans utilisateur), parent lié (admin,
puis non admin), admin non lié, enfant lié, écran partagé, invité,
Supervisor, compte supprimé, compte lié à un membre archivé. Après un refus,
rien ne change (tickets, versions, publications).
"""

from __future__ import annotations

from typing import Any

from homeassistant.core import Context, HomeAssistant
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
import pytest

from custom_components.kanban_familial.const import DOMAIN
from custom_components.kanban_familial.droits import MSG_ECRAN_TODO

from .common import appeler_action, appeler_todo
from .conftest import Kanban

PARENTS = ("parent_admin", "parent", "admin", None)
LECTEURS = ("invite", "supervisor", "supprime", "archive")


def _etat(kanban: Kanban) -> dict[str, Any]:
    return {t.id: t.as_dict() for t in kanban.manager.tickets()}


async def _appeler(
    kanban: Kanban,
    nom: str | None,
    service: str,
    *,
    reponse: bool = False,
    **donnees: Any,
) -> Any:
    """Appel au nom d'un profil ; « supprime » : compte HA inexistant."""
    if nom == "supprime":
        return await kanban.hass.services.async_call(
            DOMAIN,
            service,
            donnees,
            blocking=True,
            context=Context(user_id="compte_supprime"),
            return_response=reponse,
        )
    if nom == "archive":
        # Compte de Parent B, dont le membre est archivé (CL15 de P2-a).
        if not kanban.manager.membre("parent_b").archive:
            await kanban.manager.async_archiver_membre("parent_b")
        nom = "parent"
    utilisateur = None if nom is None else kanban.utilisateurs[nom]
    return await appeler_action(
        kanban.hass, service, utilisateur, reponse=reponse, **donnees
    )


async def _refus(
    kanban: Kanban,
    nom: str | None,
    service: str,
    *,
    classe: type[HomeAssistantError] = ServiceValidationError,
    **donnees: Any,
) -> HomeAssistantError:
    """L'appel est refusé et rien ne change (tickets et publications)."""
    if nom == "archive" and not kanban.manager.membre("parent_b").archive:
        await kanban.manager.async_archiver_membre("parent_b")
    avant = _etat(kanban)
    publications: list[Any] = []
    retirer = kanban.manager.ecouter(publications.append)
    with pytest.raises(classe) as erreur:
        await _appeler(kanban, nom, service, **donnees)
    retirer()
    assert _etat(kanban) == avant
    assert publications == []
    return erreur.value


# ---------------------------------------------------------------------------
# create_ticket
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("nom", "cree_par", "systeme"),
    [
        ("parent_admin", "parent_a", False),
        ("parent", "parent_b", False),
        ("admin", None, False),
        (None, None, True),
    ],
)
async def test_creer_parents_et_systeme(
    kanban: Kanban, nom: str | None, cree_par: str | None, systeme: bool
) -> None:
    """CA8, CA9 : parent, admin non lié et système créent au statut demandé."""
    reponse = await _appeler(
        kanban,
        nom,
        "create_ticket",
        reponse=True,
        titre="Ranger",
        projet="maison",
        priorite="haute",
        assignes=["enfant_1"],
    )
    ticket = kanban.manager.ticket(reponse["ticket_id"])
    assert (ticket.statut, ticket.priorite) == ("a_faire", "haute")
    assert ticket.cree_par == cree_par
    assert ticket.cree_par_systeme is systeme


async def test_creer_enfant(kanban: Kanban) -> None:
    """CA8 : un enfant lié propose une idée, obligatoire, à son nom."""
    reponse = await _appeler(
        kanban,
        "enfant_lie",
        "create_ticket",
        reponse=True,
        titre="Parc",
        projet="maison",
    )
    ticket = kanban.manager.ticket(reponse["ticket_id"])
    assert reponse["statut"] == "idee"
    assert (ticket.cree_par, ticket.nature, ticket.cree_par_systeme) == (
        "enfant_2",
        "obligatoire",
        False,
    )


async def test_creer_enfant_option_directe(kanban: Kanban) -> None:
    """CA8 : avec l'option, un enfant crée à faire, assigné à lui-même."""
    await kanban.manager.async_modifier_reglages(enfants_creent_directement=True)
    reponse = await _appeler(
        kanban,
        "enfant_lie",
        "create_ticket",
        reponse=True,
        titre="Lire",
        projet="ecole",
        assignes=["Enfant 2"],
    )
    assert reponse["statut"] == "a_faire"
    assert kanban.manager.ticket(reponse["ticket_id"]).assignes == ("enfant_2",)


@pytest.mark.parametrize(
    "donnees",
    [
        {"priorite": "haute"},
        {"nature": "coup_de_main"},
        {"groupe": "enfants"},
        {"assignes": ["enfant_1"]},
        {"echeance": "2026-12-24"},
    ],
)
async def test_creer_enfant_champs_refuses(
    kanban: Kanban, donnees: dict[str, Any]
) -> None:
    """CA8 : un enfant ne renseigne que ses champs ; s'assigne à lui seul."""
    erreur = await _refus(
        kanban, "enfant_lie", "create_ticket", titre="Parc", projet="maison", **donnees
    )
    assert erreur.translation_key == "non_autorise"


async def test_creer_tablette(kanban: Kanban) -> None:
    """CA8 : l'écran partagé propose une idée, sans auteur."""
    reponse = await _appeler(
        kanban,
        "tablette",
        "create_ticket",
        reponse=True,
        titre="Piscine",
        projet="vacances",
        picto="🏊",
    )
    ticket = kanban.manager.ticket(reponse["ticket_id"])
    assert reponse["statut"] == "idee"
    assert (ticket.cree_par, ticket.cree_par_systeme) == (None, False)
    erreur = await _refus(
        kanban,
        "tablette",
        "create_ticket",
        titre="x",
        projet="maison",
        priorite="haute",
    )
    assert erreur.translation_key == "non_autorise"


@pytest.mark.parametrize("nom", LECTEURS)
async def test_creer_lecteurs(kanban: Kanban, nom: str) -> None:
    """CA8 : lecteur, Supervisor, compte supprimé, membre archivé : refus."""
    erreur = await _refus(kanban, nom, "create_ticket", titre="Ranger", projet="maison")
    assert erreur.translation_key == "non_autorise"
    assert "Lecture seule" in str(erreur)


# ---------------------------------------------------------------------------
# move_ticket
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("nom", PARENTS)
async def test_deplacer_parents(kanban: Kanban, nom: str | None) -> None:
    """CA8 : parents et système déplacent tout, idées comprises."""
    await _appeler(
        kanban, nom, "move_ticket", ticket_id=kanban.tickets["idee"], statut="a_faire"
    )
    assert kanban.manager.ticket(kanban.tickets["idee"]).statut == "a_faire"


async def test_deplacer_enfant(kanban: Kanban) -> None:
    """CA8 : un enfant déplace ses tickets, pas ceux des autres, pas les idées."""
    # Son ticket vers son statut actuel : succès silencieux.
    await _appeler(
        kanban,
        "enfant_lie",
        "move_ticket",
        ticket_id=kanban.tickets["e2"],
        statut="a_faire",
    )
    await _appeler(
        kanban,
        "enfant_lie",
        "move_ticket",
        ticket_id=kanban.tickets["e2"],
        statut="fait",
    )
    assert kanban.manager.ticket(kanban.tickets["e2"]).statut == "fait"
    # Le ticket d'un autre : refusé, même vers son statut actuel.
    for statut in ("fait", "a_faire"):
        erreur = await _refus(
            kanban,
            "enfant_lie",
            "move_ticket",
            ticket_id=kanban.tickets["e1"],
            statut=statut,
        )
        assert erreur.translation_key == "non_autorise"
    idee = await kanban.manager.async_creer_ticket(
        "Jeu", "maison", statut="idee", assignes=["enfant_2"]
    )
    await _refus(
        kanban, "enfant_lie", "move_ticket", ticket_id=idee.id, statut="a_faire"
    )


async def test_deplacer_enfant_limite(kanban: Kanban) -> None:
    """CA8 : la limite d'en-cours s'applique à l'enfant (conflit)."""
    for titre in ("Un", "Deux", "Trois"):
        await kanban.manager.async_creer_ticket(
            titre, "maison", statut="en_cours", assignes=["enfant_2"]
        )
    erreur = await _refus(
        kanban,
        "enfant_lie",
        "move_ticket",
        classe=HomeAssistantError,
        ticket_id=kanban.tickets["e2"],
        statut="en_cours",
    )
    assert not isinstance(erreur, ServiceValidationError)
    assert erreur.translation_key == "conflit"
    # Le système n'a pas de limite.
    await _appeler(
        kanban, None, "move_ticket", ticket_id=kanban.tickets["e2"], statut="en_cours"
    )


async def test_deplacer_enfant_motif(kanban: Kanban) -> None:
    """CL5 : un enfant met son ticket en attente, mais ne change pas le motif ensuite."""
    ident = kanban.tickets["e2"]
    await _appeler(
        kanban,
        "enfant_lie",
        "move_ticket",
        ticket_id=ident,
        statut="en_attente",
        motif="Pluie",
    )
    await _refus(
        kanban,
        "enfant_lie",
        "move_ticket",
        ticket_id=ident,
        statut="en_attente",
        motif="Vent",
    )


@pytest.mark.parametrize(
    ("service", "donnees"),
    [
        ("move_ticket", {"statut": "fait"}),
        ("assign_ticket", {"assignes": ["enfant_1"]}),
        ("archive_done", {}),
    ],
)
async def test_tablette_passe_par_le_panneau(
    kanban: Kanban, service: str, donnees: dict[str, Any]
) -> None:
    """CA8, CL2 : l'écran partagé n'agit hors du panneau que pour une idée."""
    if service != "archive_done":
        donnees = {"ticket_id": kanban.tickets["e1"], **donnees}
    erreur = await _refus(kanban, "tablette", service, **donnees)
    assert erreur.translation_key == "non_autorise"
    assert MSG_ECRAN_TODO in str(erreur)


@pytest.mark.parametrize("nom", LECTEURS)
@pytest.mark.parametrize(
    ("service", "donnees"),
    [
        ("move_ticket", {"statut": "fait"}),
        # Vers son statut actuel : refusé aussi, pas un succès silencieux.
        ("move_ticket", {"statut": "a_faire"}),
        ("assign_ticket", {"assignes": []}),
        ("archive_done", {"jours": 0}),
    ],
)
async def test_lecteurs_refuses(
    kanban: Kanban, nom: str, service: str, donnees: dict[str, Any]
) -> None:
    """CA8 : lecteur, Supervisor, compte supprimé, membre archivé : refus."""
    if service != "archive_done":
        donnees = {"ticket_id": kanban.tickets["e1"], **donnees}
    erreur = await _refus(kanban, nom, service, **donnees)
    assert erreur.translation_key == "non_autorise"


# ---------------------------------------------------------------------------
# assign_ticket et archive_done
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("nom", PARENTS)
async def test_assigner_et_archiver_parents(kanban: Kanban, nom: str | None) -> None:
    """CA8 : parents et système assignent et archivent."""
    await _appeler(
        kanban,
        nom,
        "assign_ticket",
        ticket_id=kanban.tickets["e1"],
        assignes=["enfant_2"],
    )
    assert kanban.manager.ticket(kanban.tickets["e1"]).assignes == ("enfant_2",)
    reponse = await _appeler(kanban, nom, "archive_done", reponse=True, jours=0)
    assert kanban.tickets["fait_groupe"] in reponse["ticket_ids"]


async def test_assigner_et_archiver_enfant(kanban: Kanban) -> None:
    """CA8 : un enfant n'assigne ni n'archive, même ses tickets."""
    erreur = await _refus(
        kanban,
        "enfant_lie",
        "assign_ticket",
        ticket_id=kanban.tickets["e2"],
        assignes=[],
    )
    assert "Seul un parent peut assigner" in str(erreur)
    erreur = await _refus(kanban, "enfant_lie", "archive_done", jours=0)
    assert "Seul un parent peut archiver" in str(erreur)


# ---------------------------------------------------------------------------
# CA9 : auteur système, aussi par todo.add_item
# ---------------------------------------------------------------------------


async def test_todo_add_item_systeme(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA9 : todo.add_item sans utilisateur marque aussi le ticket."""
    await appeler_todo(hass, "add_item", "todo.kanban_maison", item="Pain")
    await appeler_todo(
        hass,
        "add_item",
        "todo.kanban_maison",
        kanban.utilisateurs["parent"],
        item="Lait",
    )
    pain = next(t for t in kanban.manager.tickets() if t.titre == "Pain")
    lait = next(t for t in kanban.manager.tickets() if t.titre == "Lait")
    assert (pain.cree_par, pain.cree_par_systeme) == (None, True)
    assert (lait.cree_par, lait.cree_par_systeme) == ("parent_b", False)


async def test_cree_par_systeme_non_modifiable(kanban: Kanban) -> None:
    """CA9 : cree_par_systeme n'est pas un champ modifiable du gestionnaire."""
    with pytest.raises(HomeAssistantError):
        await kanban.manager.async_modifier_ticket(
            kanban.tickets["e1"], cree_par_systeme=True
        )
