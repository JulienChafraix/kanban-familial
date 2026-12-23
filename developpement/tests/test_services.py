"""Actions kanban_familial.* (lot P2-b, 3.1) : CA1 à CA7.

Appels sans utilisateur (système, droits d'un parent) sauf mention ; les
droits profil par profil sont dans ``test_services_droits.py``.
"""

from __future__ import annotations

from datetime import date, datetime, time, timedelta
from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant, SupportsResponse
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util
import pytest
import voluptuous as vol

from custom_components.kanban_familial.const import DOMAIN, SERVICES
from custom_components.kanban_familial.services import lire_echeance

from .common import MockConfigEntry, appeler_action
from .conftest import Kanban


def _ticket(kanban: Kanban, ident: str) -> Any:
    return kanban.manager.ticket(ident)


def _etat(kanban: Kanban) -> dict[str, Any]:
    return {t.id: t.as_dict() for t in kanban.manager.tickets()}


# ---------------------------------------------------------------------------
# CA1 : enregistrement
# ---------------------------------------------------------------------------


async def test_actions_sans_entree(hass: HomeAssistant) -> None:
    """CA1 : les quatre actions existent sans entrée chargée et le disent."""
    assert await async_setup_component(hass, DOMAIN, {})
    for service in SERVICES:
        assert hass.services.has_service(DOMAIN, service)
    with pytest.raises(ServiceValidationError) as erreur:
        await appeler_action(hass, "create_ticket", titre="Ranger", projet="maison")
    assert erreur.value.translation_key == "non_charge"
    with pytest.raises(ServiceValidationError):
        await appeler_action(hass, "archive_done")


async def test_actions_apres_dechargement(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA1 : entrée déchargée : ServiceValidationError, rien n'est écrit."""
    assert await hass.config_entries.async_unload(kanban.entree.entry_id)
    for service, donnees in (
        ("create_ticket", {"titre": "Ranger", "projet": "maison"}),
        ("move_ticket", {"ticket_id": kanban.tickets["e1"], "statut": "fait"}),
        ("assign_ticket", {"ticket_id": kanban.tickets["e1"], "assignes": []}),
        ("archive_done", {}),
    ):
        with pytest.raises(ServiceValidationError) as erreur:
            await appeler_action(hass, service, **donnees)
        assert erreur.value.translation_key == "non_charge"


async def test_reponses_declarees(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA1 : create_ticket et archive_done ont une réponse facultative."""
    services = hass.services.async_services_for_domain(DOMAIN)
    assert set(services) == set(SERVICES)
    reponses = {nom: hass.services.supports_response(DOMAIN, nom) for nom in SERVICES}
    assert reponses == {
        "create_ticket": SupportsResponse.OPTIONAL,
        "move_ticket": SupportsResponse.NONE,
        "assign_ticket": SupportsResponse.NONE,
        "archive_done": SupportsResponse.OPTIONAL,
        # P3-e.
        "appliquer_modele": SupportsResponse.OPTIONAL,
        # P3-g.
        "verifier_coup_de_main": SupportsResponse.OPTIONAL,
        # P3-p : lecture seule.
        "mes_taches": SupportsResponse.ONLY,
    }
    with pytest.raises(ServiceValidationError):
        await appeler_action(
            hass, "move_ticket", reponse=True, ticket_id="x", statut="fait"
        )


# ---------------------------------------------------------------------------
# CA2 : create_ticket
# ---------------------------------------------------------------------------


async def test_creer_complet(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA2 : tous les champs, références par nom, réponse."""
    reponse = await appeler_action(
        hass,
        "create_ticket",
        reponse=True,
        titre="  Réparer le vélo ",
        projet="Maison",
        description="Pneu **arrière**",
        assignes=["Parent A", "enfant_1"],
        groupe="Tout le monde",
        priorite="haute",
        echeance="2026-12-24",
        heure_echeance="18:30:00",
        etiquettes=["vélo", "atelier"],
        picto="🚲",
        nature="obligatoire",
    )
    ticket = _ticket(kanban, reponse["ticket_id"])
    assert reponse == {
        "ticket_id": ticket.id,
        "statut": "a_faire",
        "deja_cree": False,
    }
    assert ticket.titre == "Réparer le vélo"
    assert ticket.projet == "maison"
    assert ticket.description == "Pneu **arrière**"
    assert ticket.assignes == ("parent_a", "enfant_1")
    assert ticket.groupe == "tout_le_monde"
    assert ticket.priorite == "haute"
    assert ticket.echeance.as_dict() == {"date": "2026-12-24", "heure": "18:30"}
    assert ticket.etiquettes == ("vélo", "atelier")
    assert ticket.picto == "🚲"
    assert ticket.nature == "obligatoire"
    assert ticket.cree_par is None
    assert ticket.cree_par_systeme is True


async def test_creer_valeurs_par_defaut(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA2 : à faire, fin de colonne, nature du projet ; sans réponse : rien."""
    fin = max(t.ordre for t in kanban.manager.tickets_actifs() if t.statut == "a_faire")
    assert (
        await appeler_action(hass, "create_ticket", titre="Valise", projet="vacances")
        is None
    )
    ticket = next(t for t in kanban.manager.tickets() if t.titre == "Valise")
    assert ticket.statut == "a_faire"
    assert ticket.ordre == fin + 1
    assert ticket.nature == "coup_de_main"  # nature par défaut de Vacances
    assert ticket.echeance is None and ticket.groupe is None
    ecole = await appeler_action(
        hass, "create_ticket", reponse=True, titre="Cartable", projet="École"
    )
    assert _ticket(kanban, ecole["ticket_id"]).nature == "obligatoire"


async def test_creer_en_idee(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA2 : statut idee sur demande."""
    reponse = await appeler_action(
        hass,
        "create_ticket",
        reponse=True,
        titre="Cabane",
        projet="maison",
        statut="idee",
    )
    assert reponse["statut"] == "idee"
    assert _ticket(kanban, reponse["ticket_id"]).statut == "idee"


@pytest.mark.parametrize(
    "donnees",
    [
        {"titre": "", "projet": "maison"},
        {"titre": "   ", "projet": "maison"},
        {"titre": "x" * 201, "projet": "maison"},
        {"titre": "Ranger", "projet": "maison", "statut": "fait"},
        {"titre": "Ranger", "projet": "maison", "statut": "en_attente"},
        {"titre": "Ranger", "projet": "maison", "inconnu": 1},
        {"titre": "Ranger", "projet": "maison", "cree_par_systeme": False},
        {"titre": "Ranger", "projet": "maison", "cree_par": "parent_a"},
        {"titre": "Ranger"},
        {"titre": 3, "projet": "maison"},
        {"titre": "Ranger", "projet": "maison", "priorite": "urgente"},
    ],
)
async def test_creer_schema_refuse(
    hass: HomeAssistant, kanban: Kanban, donnees: dict[str, Any]
) -> None:
    """CA2 : schéma fermé ; rien n'est créé."""
    avant = _etat(kanban)
    with pytest.raises(vol.Invalid):
        await appeler_action(hass, "create_ticket", **donnees)
    assert _etat(kanban) == avant


@pytest.mark.parametrize(
    ("donnees", "cle"),
    [
        ({"projet": "Jardin"}, "invalide"),
        ({"groupe": "Inconnus"}, "invalide"),
        ({"assignes": ["Personne"]}, "invalide"),
        ({"picto": "pas un émoji"}, "invalide"),
    ],
)
async def test_creer_refus_traduit(
    hass: HomeAssistant, kanban: Kanban, donnees: dict[str, Any], cle: str
) -> None:
    """CA2, CA4 : erreurs de l'intégration traduites (exceptions.*)."""
    avant = _etat(kanban)
    with pytest.raises(ServiceValidationError) as erreur:
        await appeler_action(
            hass, "create_ticket", **{"titre": "Ranger", "projet": "maison", **donnees}
        )
    assert erreur.value.translation_key == cle
    assert erreur.value.translation_domain == DOMAIN
    assert _etat(kanban) == avant


async def test_creer_projet_archive(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA4 : un projet archivé désigné par son nom : refus du gestionnaire."""
    await kanban.manager.async_modifier_projet("vacances", archive=True)
    with pytest.raises(ServiceValidationError, match="archivé"):
        await appeler_action(hass, "create_ticket", titre="Valise", projet="Vacances")


# ---------------------------------------------------------------------------
# CA3 : échéance
# ---------------------------------------------------------------------------


@pytest.fixture
async def paris(hass: HomeAssistant) -> None:
    """Fuseau de HA : Europe/Paris."""
    await hass.config.async_set_time_zone("Europe/Paris")


@pytest.mark.parametrize(
    ("valeur", "heure", "attendu"),
    [
        ("2026-11-30", None, {"date": "2026-11-30", "heure": None}),
        (date(2026, 11, 30), None, {"date": "2026-11-30", "heure": None}),
        ("2026-11-30", "07:05", {"date": "2026-11-30", "heure": "07:05"}),
        ("2026-11-30", time(7, 5, 59), {"date": "2026-11-30", "heure": "07:05"}),
        ("2026-11-30 18:30", None, {"date": "2026-11-30", "heure": "18:30"}),
        ("2026-11-30T18:30:45", None, {"date": "2026-11-30", "heure": "18:30"}),
        # Avec décalage : ramenée à l'heure de Paris (UTC+1 en hiver).
        ("2026-11-30T23:30:00+00:00", None, {"date": "2026-12-01", "heure": "00:30"}),
        ("2026-11-30T12:00:00-05:00", None, {"date": "2026-11-30", "heure": "18:00"}),
        ("", None, None),
        (None, None, None),
    ],
)
async def test_lire_echeance(
    paris: None, valeur: Any, heure: Any, attendu: dict[str, Any] | None
) -> None:
    """CA3 : table 3.1.1, fuseau de Paris."""
    assert lire_echeance(valeur, heure) == attendu


async def test_echeance_objet_datetime(paris: None) -> None:
    """CA3 : un objet datetime avec ou sans fuseau."""
    avec = datetime(2026, 11, 30, 17, 0, tzinfo=dt_util.UTC)
    assert lire_echeance(avec) == {"date": "2026-11-30", "heure": "18:00"}
    sans = datetime(2026, 11, 30, 17, 0)
    assert lire_echeance(sans) == {"date": "2026-11-30", "heure": "17:00"}


async def test_echeance_autre_fuseau(hass: HomeAssistant) -> None:
    """CA3 : à New York, la même date-heure UTC tombe la veille."""
    await hass.config.async_set_time_zone("America/New_York")
    assert lire_echeance("2026-12-01T02:00:00+00:00") == {
        "date": "2026-11-30",
        "heure": "21:00",
    }


@pytest.mark.parametrize(
    ("donnees", "champ"),
    [
        ({"echeance": "demain"}, "echeance"),
        ({"echeance": "None"}, "echeance"),  # CL15
        ({"echeance": "2026-13-45"}, "echeance"),
        ({"heure_echeance": "18:30"}, "heure_echeance"),
        ({"echeance": "2026-11-30 18:30", "heure_echeance": "19:00"}, "heure_echeance"),
        ({"echeance": "2026-11-30", "heure_echeance": "25:00"}, "heure_echeance"),
        ({"echeance": "2026-11-30", "heure_echeance": "midi"}, "heure_echeance"),
    ],
)
async def test_echeance_refusee(
    hass: HomeAssistant,
    kanban: Kanban,
    paris: None,
    donnees: dict[str, Any],
    champ: str,
) -> None:
    """CA3 : valeur mal formée ou combinaison refusée : invalide, rien de créé."""
    avant = _etat(kanban)
    with pytest.raises(ServiceValidationError) as erreur:
        await appeler_action(
            hass, "create_ticket", titre="Ranger", projet="maison", **donnees
        )
    assert erreur.value.translation_key == "invalide"
    assert champ in str(erreur.value)
    assert _etat(kanban) == avant


async def test_echeance_stockee(
    hass: HomeAssistant, kanban: Kanban, paris: None
) -> None:
    """CA3 : une date-heure avec décalage est stockée à l'heure de HA."""
    reponse = await appeler_action(
        hass,
        "create_ticket",
        reponse=True,
        titre="Train",
        projet="vacances",
        echeance="2026-12-20T07:15:00+00:00",
    )
    assert _ticket(kanban, reponse["ticket_id"]).echeance.as_dict() == {
        "date": "2026-12-20",
        "heure": "08:15",
    }


# ---------------------------------------------------------------------------
# CA5 : move_ticket
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("statut", ["idee", "a_faire", "en_cours", "fait"])
async def test_deplacer_chaque_statut(
    hass: HomeAssistant, kanban: Kanban, statut: str
) -> None:
    """CA5 : chaque statut ; fin de colonne ; fait_le ; attente vidée."""
    ident = kanban.tickets["attente"]
    autres = [t.ordre for t in kanban.manager.tickets_actifs() if t.statut == statut]
    version = kanban.version("attente")
    await appeler_action(hass, "move_ticket", ticket_id=ident, statut=statut)
    ticket = _ticket(kanban, ident)
    assert ticket.statut == statut
    assert ticket.attente is None
    assert ticket.version == version + 1
    assert ticket.ordre == (max(autres) + 1 if autres else 1.0)
    assert (ticket.fait_le is not None) is (statut == "fait")


async def test_deplacer_en_attente(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA5 : en attente avec motif et date de relance."""
    ident = kanban.tickets["e1"]
    await appeler_action(
        hass,
        "move_ticket",
        ticket_id=ident,
        statut="en_attente",
        motif=" Plombier le 4 décembre ",
        relance_le="2026-12-04",
    )
    attente = _ticket(kanban, ident).attente
    assert attente.as_dict() == {
        "motif": "Plombier le 4 décembre",
        "relance_le": "2026-12-04",
        "relance_faite": False,
    }


@pytest.mark.parametrize(
    ("donnees", "champ"),
    [
        ({"statut": "en_attente"}, "motif"),
        ({"statut": "fait", "motif": "Pourquoi"}, "motif"),
        ({"statut": "fait", "relance_le": "2026-12-04"}, "relance_le"),
        ({"statut": "en_attente", "motif": "x", "relance_le": "demain"}, "relance_le"),
    ],
)
async def test_deplacer_motif(
    hass: HomeAssistant, kanban: Kanban, donnees: dict[str, Any], champ: str
) -> None:
    """CA5 : motif obligatoire pour en_attente, refusé sinon ; relance_le aussi."""
    avant = _etat(kanban)
    with pytest.raises(ServiceValidationError) as erreur:
        await appeler_action(
            hass, "move_ticket", ticket_id=kanban.tickets["e1"], **donnees
        )
    assert erreur.value.translation_key == "invalide"
    assert champ in str(erreur.value)
    assert _etat(kanban) == avant


async def test_deplacer_meme_statut(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA5 : même statut sans motif : aucune écriture."""
    avant = _etat(kanban)
    await appeler_action(
        hass, "move_ticket", ticket_id=kanban.tickets["e1"], statut="a_faire"
    )
    assert _etat(kanban) == avant


async def test_deplacer_meme_statut_nouveau_motif(
    hass: HomeAssistant, kanban: Kanban
) -> None:
    """CL5 : déjà en attente, nouveau motif : écrit (parent ou système)."""
    ident = kanban.tickets["attente"]
    await appeler_action(
        hass, "move_ticket", ticket_id=ident, statut="en_attente", motif="Autre pièce"
    )
    assert _ticket(kanban, ident).attente.motif == "Autre pièce"


async def test_valider_une_idee(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA5 : une idée déplacée en à faire prend la nature du projet."""
    ident = kanban.tickets["idee_e1"]
    await kanban.manager.async_modifier_ticket(ident, nature="obligatoire")
    await appeler_action(hass, "move_ticket", ticket_id=ident, statut="a_faire")
    ticket = _ticket(kanban, ident)
    assert (ticket.statut, ticket.nature) == ("a_faire", "coup_de_main")


async def test_deplacer_inconnu_ou_archive(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA5 : ticket inconnu : element_introuvable ; archivé : conflit."""
    with pytest.raises(ServiceValidationError) as erreur:
        await appeler_action(hass, "move_ticket", ticket_id="inconnu", statut="fait")
    assert erreur.value.translation_key == "element_introuvable"
    ident = kanban.tickets["e2"]
    await kanban.manager.async_archiver_ticket(ident)
    with pytest.raises(HomeAssistantError) as erreur_conflit:
        await appeler_action(hass, "move_ticket", ticket_id=ident, statut="fait")
    assert not isinstance(erreur_conflit.value, ServiceValidationError)
    assert erreur_conflit.value.translation_key == "conflit"


async def test_deplacer_schema(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA5 : statut hors liste, clé inconnue, ticket_id manquant : schéma."""
    for donnees in (
        {"ticket_id": kanban.tickets["e1"], "statut": "termine"},
        {"ticket_id": kanban.tickets["e1"], "statut": "fait", "ordre": 1},
        {"statut": "fait"},
    ):
        with pytest.raises(vol.Invalid):
            await appeler_action(hass, "move_ticket", **donnees)


# ---------------------------------------------------------------------------
# CA6 : assign_ticket
# ---------------------------------------------------------------------------


async def test_assigner(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA6 : remplace les assignés et le groupe, par identifiant ou par nom."""
    ident = kanban.tickets["e1"]
    version = kanban.version("e1")
    await appeler_action(
        hass,
        "assign_ticket",
        ticket_id=ident,
        assignes=["Enfant 2", "parent_b"],
        groupe="Enfants",
    )
    ticket = _ticket(kanban, ident)
    assert (ticket.assignes, ticket.groupe) == (("enfant_2", "parent_b"), "enfants")
    assert ticket.version == version + 1


async def test_assigner_une_valeur_seule(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA6 : une valeur seule est acceptée (cv.ensure_list)."""
    ident = kanban.tickets["e1"]
    await appeler_action(hass, "assign_ticket", ticket_id=ident, assignes="Enfant 2")
    assert _ticket(kanban, ident).assignes == ("enfant_2",)


async def test_assigner_vider(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA6, CL4 : [] et "" retirent ; pris_par effacé."""
    ident = kanban.tickets["groupe_enfants"]
    await kanban.manager.async_prendre_ticket(ident, "enfant_1")
    await appeler_action(hass, "assign_ticket", ticket_id=ident, assignes=[], groupe="")
    ticket = _ticket(kanban, ident)
    assert (ticket.assignes, ticket.groupe, ticket.pris_par) == ((), None, None)


async def test_assigner_pris_par_efface(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA6 : un changement d'assignés efface pris_par, en une écriture."""
    ident = kanban.tickets["groupe_enfants"]
    await kanban.manager.async_prendre_ticket(ident, "enfant_1")
    version = _ticket(kanban, ident).version
    await appeler_action(hass, "assign_ticket", ticket_id=ident, assignes=["enfant_2"])
    ticket = _ticket(kanban, ident)
    assert (ticket.assignes, ticket.pris_par) == (("enfant_2",), None)
    assert ticket.version == version + 1


async def test_assigner_sans_changement(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA6 : les mêmes valeurs : aucune écriture."""
    avant = _etat(kanban)
    await appeler_action(
        hass, "assign_ticket", ticket_id=kanban.tickets["e1"], assignes=["enfant_1"]
    )
    assert _etat(kanban) == avant


async def test_assigner_sans_champ(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA6 : sans assignes ni groupe : refus de schéma."""
    with pytest.raises(vol.Invalid):
        await appeler_action(hass, "assign_ticket", ticket_id=kanban.tickets["e1"])


async def test_assigner_membre_archive(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA4 : un membre archivé désigné par son nom : refus du gestionnaire."""
    await kanban.manager.async_archiver_membre("parent_b")
    with pytest.raises(ServiceValidationError, match="archivé"):
        await appeler_action(
            hass, "assign_ticket", ticket_id=kanban.tickets["e1"], assignes=["Parent B"]
        )


# ---------------------------------------------------------------------------
# CA7 : archive_done
# ---------------------------------------------------------------------------


async def _faits(kanban: Kanban, freezer: FrozenDateTimeFactory) -> dict[str, str]:
    """Trois faits : il y a 20 jours (maison), 20 jours (vacances), 2 jours."""
    manager = kanban.manager
    maintenant = dt_util.utcnow()
    idents = {}
    for nom, projet, age in (
        ("vieux_maison", "maison", 20),
        ("vieux_vacances", "vacances", 20),
        ("recent", "maison", 2),
    ):
        freezer.move_to(maintenant - timedelta(days=age))
        ticket = await manager.async_creer_ticket(nom, projet, statut="fait")
        idents[nom] = ticket.id
    freezer.move_to(maintenant)
    return idents


async def test_archiver_faits_defaut(
    hass: HomeAssistant, kanban: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """CA7 : défaut du réglage (14 jours), tous projets, une publication."""
    faits = await _faits(kanban, freezer)
    publications: list[Any] = []
    kanban.manager.ecouter(publications.append)
    reponse = await appeler_action(hass, "archive_done", reponse=True)
    vieux = {faits["vieux_maison"], faits["vieux_vacances"]}
    assert reponse["nombre"] == 2
    assert set(reponse["ticket_ids"]) == vieux
    assert len(publications) == 1
    for ident in vieux:
        assert _ticket(kanban, ident).archive_le is not None
    assert _ticket(kanban, faits["recent"]).archive_le is None
    # Le fait du jeu de test (aujourd'hui) reste aussi.
    assert _ticket(kanban, kanban.tickets["fait_groupe"]).archive_le is None


async def test_archiver_faits_projet_et_jours(
    hass: HomeAssistant, kanban: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """CA7 : un projet par son nom, un nombre de jours."""
    faits = await _faits(kanban, freezer)
    reponse = await appeler_action(
        hass, "archive_done", reponse=True, projet="Maison", jours=1
    )
    assert set(reponse["ticket_ids"]) == {faits["vieux_maison"], faits["recent"]}


async def test_archiver_tous_les_faits(
    hass: HomeAssistant, kanban: Kanban, freezer: FrozenDateTimeFactory
) -> None:
    """CA7 : jours 0 archive tous les faits, même avec l'archivage auto coupé."""
    faits = await _faits(kanban, freezer)
    await kanban.manager.async_modifier_reglages(archiver_fait=False)
    reponse = await appeler_action(hass, "archive_done", reponse=True, jours=0.0)
    assert set(reponse["ticket_ids"]) == {
        *faits.values(),
        kanban.tickets["fait_groupe"],
    }


async def test_archiver_rien(hass: HomeAssistant, kanban: Kanban) -> None:
    """CA7 : aucun fait à archiver : aucune écriture, nombre 0 ; sans réponse : rien."""
    publications: list[Any] = []
    kanban.manager.ecouter(publications.append)
    assert await appeler_action(hass, "archive_done", reponse=True) == {
        "nombre": 0,
        "ticket_ids": [],
    }
    assert await appeler_action(hass, "archive_done") is None
    assert publications == []


async def test_archiver_sans_fait_le(hass: HomeAssistant, kanban: Kanban) -> None:
    """CL10 : un fait sans fait_le n'est jamais archivé."""
    ident = kanban.tickets["fait_groupe"]
    kanban.manager._tickets[ident] = kanban.manager.ticket(ident).__class__.from_dict(
        {**kanban.manager.ticket(ident).as_dict(), "fait_le": None}
    )
    reponse = await appeler_action(hass, "archive_done", reponse=True, jours=0)
    assert ident not in reponse["ticket_ids"]


@pytest.mark.parametrize("jours", [-1, 366, 1.5, "14", True])
async def test_archiver_jours_refuses(
    hass: HomeAssistant, kanban: Kanban, jours: Any
) -> None:
    """CA7 : jours de 0 à 365, entier."""
    with pytest.raises(vol.Invalid):
        await appeler_action(hass, "archive_done", jours=jours)


async def test_entree_rechargee_entre_deux(
    hass: HomeAssistant, entree: MockConfigEntry
) -> None:
    """CA1 : une action marche après un rechargement de l'entrée."""
    entree.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entree.entry_id)
    await hass.async_block_till_done()
    assert await hass.config_entries.async_reload(entree.entry_id)
    await hass.async_block_till_done()
    reponse = await appeler_action(
        hass, "create_ticket", reponse=True, titre="Ranger", projet="maison"
    )
    assert entree.runtime_data.ticket(reponse["ticket_id"]).titre == "Ranger"
