"""Lot P3-n : gestes d'écriture, aperçu puis confirmation (CA14 à CA22)."""

from __future__ import annotations

from datetime import timedelta
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util
import pytest

from custom_components.kanban_familial.changements import Publication
from custom_components.kanban_familial.const import DESCRIPTION_MAX
from custom_components.kanban_familial.manager import KanbanManager

from .aide_assistants import allumer, appeler, ok, refus, regler
from .common import coup_de_main, soumettre
from .conftest import Kanban

pytestmark = pytest.mark.usefixtures("langue_fr")


@pytest.fixture
async def assistants(hass: HomeAssistant, kanban: Kanban) -> Kanban:
    """Le tableau de test, assistants allumés."""
    await allumer(hass, kanban.manager)
    return kanban


class Espion:
    """Publications du gestionnaire pendant un aperçu."""

    def __init__(self, manager: KanbanManager) -> None:
        self.publications: list[Publication] = []
        self._retirer = manager.ecouter(self.publications.append)

    def ecritures(self) -> list[Publication]:
        """Publications hors journal des assistants."""
        return [
            p
            for p in self.publications
            if any(c.collection.value != "assistants" for c in p.changements)
        ]


def _etat(manager: KanbanManager) -> dict[str, Any]:
    """Données du tableau, sans le journal des assistants."""
    donnees = manager._serialiser()
    donnees.pop("journal_assistants")
    return donnees


async def _apercu_sans_ecriture(
    hass: HomeAssistant, k: Kanban, geste: str, **args: Any
) -> dict[str, Any]:
    """CA14 : l'aperçu n'écrit rien et ne publie aucun changement du tableau."""
    avant = _etat(k.manager)
    espion = Espion(k.manager)
    donnees = await ok(hass, k.utilisateurs["parent"], geste, **args)
    assert donnees["apercu"] is True
    assert _etat(k.manager) == avant
    assert espion.ecritures() == []
    return donnees


async def test_creer(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA14 à CA16 : projet par défaut, membres, date exacte, puis création."""
    k = assistants
    demain = dt_util.now().date() + timedelta(days=1)
    args = {
        "title": "Acheter du pain",
        "for": ["Enfant 1", "Parent B"],
        "due_date": demain.isoformat(),
        "due_time": "17:30",
        "priority": "high",
    }
    apercu = await _apercu_sans_ecriture(hass, k, "creer", **args)
    tache = apercu["tache"]
    assert tache["projet"] == "Quotidien"
    assert tache["assignes"] == ["Enfant 1", "Parent B"]
    assert tache["colonne"] == {"code": "todo", "libelle": "À faire"}
    assert tache["echeance"]["date"] == demain.isoformat()
    assert tache["echeance"]["heure"] == "17:30"
    assert tache["echeance"]["jour"].endswith(str(demain.year))
    assert apercu["refus"] is None
    cree = await ok(hass, k.utilisateurs["parent"], "creer", **args, confirm=True)
    ticket = k.manager.ticket(cree["tache"]["ticket"])
    assert (ticket.titre, ticket.projet) == ("Acheter du pain", "quotidien")
    assert ticket.assignes == ("enfant_1", "parent_b")
    assert ticket.cree_par == "parent_b"
    assert ticket.echeance is not None
    assert ticket.echeance.date == demain


async def test_creer_pour_un_groupe(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA16 : ``for`` accepte un groupe, par son nom."""
    parent = assistants.utilisateurs["parent"]
    cree = await ok(
        hass,
        parent,
        "creer",
        title="Ranger le garage",
        project="Maison",
        column="idea",
        **{"for": ["Enfants"]},
        confirm=True,
    )
    ticket = assistants.manager.ticket(cree["tache"]["ticket"])
    assert (ticket.groupe, ticket.assignes, ticket.statut.value) == (
        "enfants",
        (),
        "idee",
    )


async def test_creer_references(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA16 : référence inconnue (``not_found``), ambiguë (liste des choix)."""
    k = assistants
    parent = k.utilisateurs["parent"]
    assert (
        await refus(hass, parent, "creer", title="X", project="Jardin") == "not_found"
    )
    await k.manager.async_creer_membre(
        prenom="Enfant 1", role="enfant", couleur="#123456"
    )
    resultat = await appeler(hass, parent, "creer", title="X", **{"for": ["Enfant 1"]})
    assert resultat.error
    assert resultat.data["code"] == "invalid_format"
    assert "plusieurs" in resultat.data["message"]
    deux = await appeler(
        hass, parent, "creer", title="X", **{"for": ["Enfants", "Parents"]}
    )
    assert deux.data["code"] == "invalid_format"
    assert (
        await refus(hass, parent, "creer", title="X", due_time="10:00")
        == "invalid_format"
    )
    assert (
        await refus(hass, parent, "creer", title="X", due_date="2026-02-30")
        == "invalid_format"
    )


async def test_creer_sans_projet(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA16 : aucun projet actif, refus propre."""
    for projet in assistants.manager.projets():
        await assistants.manager.async_modifier_projet(projet.id, archive=True)
    resultat = await appeler(
        hass, assistants.utilisateurs["parent"], "creer", title="X"
    )
    assert resultat.data["code"] == "conflict"
    assert "Aucun projet actif" in resultat.data["message"]


async def test_deplacer(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA14, CA15 : aperçu avec la version, confirmation, version périmée."""
    k = assistants
    ident = k.tickets["e1"]
    apercu = await _apercu_sans_ecriture(
        hass, k, "deplacer", ticket=ident, column="doing"
    )
    assert apercu["vers"] == {"code": "doing", "libelle": "En cours"}
    version = apercu["version"]
    parent = k.utilisateurs["parent"]
    sans_version = await refus(
        hass, parent, "deplacer", ticket=ident, column="doing", confirm=True
    )
    assert sans_version == "invalid_format"
    await ok(
        hass,
        parent,
        "deplacer",
        ticket=ident,
        column="doing",
        version=version,
        confirm=True,
    )
    assert k.manager.ticket(ident).statut.value == "en_cours"
    resultat = await appeler(
        hass,
        parent,
        "deplacer",
        ticket=ident,
        column="done",
        version=version,
        confirm=True,
    )
    assert resultat.data == {
        "code": "version_conflict",
        "message": "La tâche a changé depuis l'aperçu : relisez-la.",
    }
    assert k.manager.ticket(ident).statut.value == "en_cours"


async def test_deplacer_en_attente(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA17 : motif d'attente obligatoire, relance facultative."""
    k = assistants
    parent = k.utilisateurs["parent"]
    ident = k.tickets["e1"]
    resultat = await appeler(hass, parent, "deplacer", ticket=ident, column="waiting")
    assert resultat.data["code"] == "invalid_format"
    assert "motif" in resultat.data["message"]
    relance = (dt_util.now().date() + timedelta(days=3)).isoformat()
    await ok(
        hass,
        parent,
        "deplacer",
        ticket=ident,
        column="waiting",
        reason="Pièce commandée",
        follow_up=relance,
        version=k.version("e1"),
        confirm=True,
    )
    attente = k.manager.ticket(ident).attente
    assert attente is not None
    assert (attente.motif, attente.relance_le.isoformat()) == (
        "Pièce commandée",
        relance,
    )


async def test_limite_en_cours(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA17 : la limite d'en-cours vaut pour un enfant acteur, pas pour un
    parent (même règle qu'au panneau)."""
    k = assistants
    await k.manager.async_modifier_reglages(
        limite_en_cours_active=True, limite_en_cours=1
    )
    await k.manager.async_creer_ticket(
        "Devoirs", "ecole", assignes=["enfant_1"], statut="en_cours"
    )
    apercu = await ok(
        hass,
        k.utilisateurs["parent"],
        "deplacer",
        ticket=k.tickets["e1"],
        column="doing",
    )
    assert apercu["refus"] is None


async def test_etoile_en_jeu(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA6, CA17 : l'aperçu vers Fait dit l'étoile quand les étoiles sont
    partagées ; un parent valide l'étoile d'un coup de main à vérifier."""
    k = assistants
    await k.manager.async_modifier_reglages(etoiles_actives=True)
    await soumettre(k.manager, "enfant_1")
    ticket = await coup_de_main(k.manager, "enfant_1", "Plier le linge")
    parent = k.utilisateurs["parent"]
    sans = await ok(hass, parent, "deplacer", ticket=ticket.id, column="done")
    assert "etoile" not in sans
    await regler(hass, k.manager, etoiles=True)
    avec = await ok(hass, parent, "deplacer", ticket=ticket.id, column="done")
    assert avec["etoile"] == "+1 étoile pour Enfant 1"
    await ok(
        hass,
        parent,
        "deplacer",
        ticket=ticket.id,
        column="done",
        version=avec["version"],
        confirm=True,
    )
    fait = k.manager.ticket(ticket.id)
    assert fait.verification is None or not fait.verification.a_verifier
    assert k.manager.compte_etoiles("enfant_1").disponible == 1


async def test_prendre(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA18 : une tâche du groupe des parents ; pas celle des enfants."""
    k = assistants
    parent = k.utilisateurs["parent"]
    apercu = await _apercu_sans_ecriture(
        hass, k, "prendre", ticket=k.tickets["groupe_parents"]
    )
    assert apercu["pour"] == "Parent B"
    await ok(
        hass,
        parent,
        "prendre",
        ticket=k.tickets["groupe_parents"],
        version=apercu["version"],
        confirm=True,
    )
    assert k.manager.ticket(k.tickets["groupe_parents"]).pris_par == "parent_b"
    refuse = await ok(hass, parent, "prendre", ticket=k.tickets["groupe_enfants"])
    assert refuse["refus"]["code"] == "unauthorized"
    code = await refus(
        hass,
        parent,
        "prendre",
        ticket=k.tickets["groupe_enfants"],
        version=k.version("groupe_enfants"),
        confirm=True,
    )
    assert code == "unauthorized"


async def test_assigner(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA19 : avant et après, puis l'assignation."""
    k = assistants
    apercu = await _apercu_sans_ecriture(
        hass, k, "assigner", ticket=k.tickets["e1"], **{"for": ["Enfant 2"]}
    )
    assert apercu["avant"]["assignes"] == ["Enfant 1"]
    assert apercu["apres"]["assignes"] == ["Enfant 2"]
    await ok(
        hass,
        k.utilisateurs["parent"],
        "assigner",
        ticket=k.tickets["e1"],
        version=apercu["version"],
        confirm=True,
        **{"for": ["Enfant 2"]},
    )
    assert k.manager.ticket(k.tickets["e1"]).assignes == ("enfant_2",)


async def test_modifier(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA19 : au moins un champ ; avant et après ; écriture."""
    k = assistants
    parent = k.utilisateurs["parent"]
    ident = k.tickets["e1"]
    vide = await appeler(hass, parent, "modifier", ticket=ident)
    assert vide.data["code"] == "invalid_format"
    jour = (dt_util.now().date() + timedelta(days=2)).isoformat()
    apercu = await _apercu_sans_ecriture(
        hass,
        k,
        "modifier",
        ticket=ident,
        title="Ranger la chambre à fond",
        due_date=jour,
        priority="low",
        project="Quotidien",
        description="Sous le lit aussi",
    )
    assert apercu["avant"]["titre"] == "Ranger la chambre"
    assert apercu["apres"]["titre"] == "Ranger la chambre à fond"
    assert apercu["avant"]["echeance"] is None
    assert apercu["apres"]["echeance"]["date"] == jour
    assert (apercu["avant"]["priorite"], apercu["apres"]["priorite"]) == (
        "normal",
        "low",
    )
    assert apercu["apres"]["projet"] == "Quotidien"
    await ok(
        hass,
        parent,
        "modifier",
        ticket=ident,
        title="Ranger la chambre à fond",
        due_date=jour,
        version=apercu["version"],
        confirm=True,
    )
    ticket = k.manager.ticket(ident)
    assert ticket.titre == "Ranger la chambre à fond"
    # Seulement l'heure : garde la date.
    await ok(
        hass,
        parent,
        "modifier",
        ticket=ident,
        due_time="18:00",
        version=ticket.version,
        confirm=True,
    )
    ticket = k.manager.ticket(ident)
    assert ticket.echeance is not None
    assert (
        ticket.echeance.date.isoformat(),
        ticket.echeance.heure.strftime("%H:%M"),
    ) == (
        jour,
        "18:00",
    )
    # Retirer l'échéance.
    await ok(
        hass,
        parent,
        "modifier",
        ticket=ident,
        due_date=None,
        version=ticket.version,
        confirm=True,
    )
    assert k.manager.ticket(ident).echeance is None
    sans_date = await refus(hass, parent, "modifier", ticket=ident, due_time="09:00")
    assert sans_date == "invalid_format"


async def test_noter(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA20 : « JJ/MM · Prénom : note », en fin de description."""
    k = assistants
    parent = k.utilisateurs["parent"]
    ident = k.tickets["e1"]
    aujourd_hui = dt_util.now().date()
    apercu = await _apercu_sans_ecriture(
        hass, k, "noter", ticket=ident, note="Fait à moitié"
    )
    ligne = f"{aujourd_hui:%d/%m} · Parent B : Fait à moitié"
    assert apercu["ajout"] == ligne
    await ok(hass, parent, "noter", ticket=ident, note="Fait à moitié", confirm=True)
    assert k.manager.ticket(ident).description == ligne
    await ok(hass, parent, "noter", ticket=ident, note="Fini", confirm=True)
    assert k.manager.ticket(ident).description.endswith(
        f"\n\n{aujourd_hui:%d/%m} · Parent B : Fini"
    )


async def test_noter_en_anglais_par_un_admin(
    hass: HomeAssistant, assistants: Kanban
) -> None:
    """CA20 : format anglais ; un admin non lié signe du nom de son compte."""
    k = assistants
    await k.manager.async_modifier_reglages(langue="en")
    ident = k.tickets["e1"]
    await ok(
        hass, k.utilisateurs["admin"], "noter", ticket=ident, note="Done", confirm=True
    )
    aujourd_hui = dt_util.now().date()
    assert k.manager.ticket(ident).description == f"{aujourd_hui:%m/%d} · Admin: Done"


async def test_noter_description_pleine(
    hass: HomeAssistant, assistants: Kanban
) -> None:
    """CA20 : 280 caractères au plus ; description pleine, refus propre."""
    k = assistants
    parent = k.utilisateurs["parent"]
    ident = k.tickets["e1"]
    assert await refus(hass, parent, "noter", ticket=ident, note="x" * 281) == (
        "invalid_format"
    )
    await k.manager.async_modifier_ticket(
        ident, description="d" * (DESCRIPTION_MAX - 5)
    )
    apercu = await ok(hass, parent, "noter", ticket=ident, note="Une note")
    assert apercu["refus"] == {
        "code": "invalid_format",
        "message": "La description est pleine : la note ne tient pas.",
    }
    resultat = await appeler(
        hass, parent, "noter", ticket=ident, note="Une note", confirm=True
    )
    assert (
        resultat.data["message"] == "La description est pleine : la note ne tient pas."
    )


async def test_archiver_une(hass: HomeAssistant, assistants: Kanban) -> None:
    """CA21 : une tâche, puis plus rien à faire dessus (CA22)."""
    k = assistants
    parent = k.utilisateurs["parent"]
    ident = k.tickets["e1"]
    apercu = await _apercu_sans_ecriture(hass, k, "archiver", ticket=ident)
    assert apercu["nombre"] == 1
    await ok(hass, parent, "archiver", ticket=ident, confirm=True)
    assert k.manager.ticket(ident).archive_le is not None
    deja = await ok(hass, parent, "archiver", ticket=ident)
    assert deja["refus"]["code"] == "conflict"
    for geste, args in (
        ("deplacer", {"column": "done"}),
        ("prendre", {}),
        ("noter", {"note": "x"}),
        ("assigner", {"for": ["Enfant 2"]}),
        ("modifier", {"title": "Y"}),
    ):
        assert await refus(hass, parent, geste, ticket=ident, **args) == "conflict"


async def test_archiver_lot(
    hass: HomeAssistant, assistants: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """CA21 : les faites depuis N jours, empreinte de la liste, liste changée."""
    k = assistants
    parent = k.utilisateurs["parent"]
    freezer.tick(timedelta(days=8))
    apercu = await _apercu_sans_ecriture(hass, k, "archiver", done_since_days=7)
    assert apercu["nombre"] == 1
    assert [t["texte_libre"]["titre"] for t in apercu["taches"]] == ["Arroser"]
    empreinte = apercu["empreinte"]
    assert await refus(hass, parent, "archiver", done_since_days=7, confirm=True) == (
        "invalid_format"
    )
    change = await appeler(
        hass, parent, "archiver", done_since_days=7, fingerprint="0", confirm=True
    )
    assert change.data["code"] == "version_conflict"
    compte = await appeler(
        hass,
        parent,
        "archiver",
        done_since_days=7,
        fingerprint=empreinte,
        expected_count=2,
        confirm=True,
    )
    assert compte.data["code"] == "version_conflict"
    fait = await ok(
        hass,
        parent,
        "archiver",
        done_since_days=7,
        fingerprint=empreinte,
        expected_count=1,
        confirm=True,
    )
    assert fait["nombre"] == 1
    assert k.manager.ticket(k.tickets["fait_groupe"]).archive_le is not None
    vide = await ok(hass, parent, "archiver", done_since_days=7)
    rien = await ok(
        hass,
        parent,
        "archiver",
        done_since_days=7,
        fingerprint=vide["empreinte"],
        confirm=True,
    )
    assert rien == {"nombre": 0, "taches": []}
    assert await refus(hass, parent, "archiver") == "invalid_format"
    assert (
        await refus(hass, parent, "archiver", ticket="x", done_since_days=1)
        == "invalid_format"
    )


async def test_archiver_lot_meme_nombre_autre_liste(
    hass: HomeAssistant, assistants: Kanban
) -> None:
    """M1 : une tâche sort du lot, une autre y entre, le nombre ne change
    pas : la confirmation est refusée (``version_conflict``), rien n'est
    archivé."""
    k = assistants
    parent = k.utilisateurs["parent"]
    balayer = await k.manager.async_creer_ticket("Balayer", "maison", statut="fait")
    apercu = await ok(hass, parent, "archiver", done_since_days=0)
    assert apercu["nombre"] == 2
    await k.manager.async_modifier_ticket(balayer.id, statut="a_faire")
    laver = await k.manager.async_creer_ticket("Laver", "maison", statut="fait")
    change = await appeler(
        hass,
        parent,
        "archiver",
        done_since_days=0,
        fingerprint=apercu["empreinte"],
        expected_count=2,
        confirm=True,
    )
    assert change.data["code"] == "version_conflict"
    assert k.manager.ticket(laver.id).archive_le is None
    assert k.manager.ticket(k.tickets["fait_groupe"]).archive_le is None


async def test_archiver_lot_de_plusieurs(
    hass: HomeAssistant, assistants: Kanban
) -> None:
    """CA21 : un lot de plusieurs tâches, sans titre au journal."""
    k = assistants
    parent = k.utilisateurs["parent"]
    await k.manager.async_creer_ticket("Balayer", "maison", statut="fait")
    apercu = await ok(hass, parent, "archiver", done_since_days=0)
    fait = await ok(
        hass,
        parent,
        "archiver",
        done_since_days=0,
        fingerprint=apercu["empreinte"],
        expected_count=2,
        confirm=True,
    )
    assert fait["nombre"] == 2
    assert k.manager.journal_assistants()[0].titre is None


async def test_archiver_une_archivee_depuis_plus_de_30_jours(
    hass: HomeAssistant, assistants: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """M2 : l'aperçu d'``archiver`` suit la règle des lectures. Archivée
    depuis 30 jours au plus : montrée avec son refus ; au-delà : introuvable,
    comme pour tous les gestes."""
    k = assistants
    parent = k.utilisateurs["parent"]
    ident = k.tickets["e1"]
    await k.manager.async_archiver_ticket(ident)
    recente = await ok(hass, parent, "archiver", ticket=ident)
    assert recente["refus"]["code"] == "conflict"
    freezer.tick(timedelta(days=31))
    assert await refus(hass, parent, "archiver", ticket=ident) == "not_found"
    assert (
        await refus(hass, parent, "archiver", ticket=ident, confirm=True) == "not_found"
    )
    assert await refus(hass, parent, "noter", ticket=ident, note="x") == "not_found"


async def test_ticket_inconnu(hass: HomeAssistant, assistants: Kanban) -> None:
    """Une tâche inconnue : ``not_found``."""
    assert (
        await refus(
            hass,
            assistants.utilisateurs["parent"],
            "deplacer",
            ticket="x",
            column="done",
        )
        == "not_found"
    )
