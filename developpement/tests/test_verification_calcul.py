"""Calculs purs de la vérification (lot P3-g, ``etoiles.py``) : CA4 à CA8.

``rapprocher_avec_retenue``, ``suivre_verification`` (chaque ligne du
tableau 3.4 de l'analyse), ``gains_de_validation``, ``en_attente`` et
``tickets_a_verifier``.
"""

from __future__ import annotations

from collections.abc import Iterator
import dataclasses
from datetime import UTC, datetime, timedelta
import itertools

from custom_components.kanban_familial import etoiles
from custom_components.kanban_familial.const import (
    CauseMouvement,
    EtatVerification,
    Nature,
    Role,
    Statut,
    TypeMouvement,
)
from custom_components.kanban_familial.models import (
    Membre,
    Reglages,
    Ticket,
    Verification,
)

MAINTENANT = datetime(2026, 12, 9, 18, tzinfo=UTC)
PLUS_TARD = MAINTENANT + timedelta(hours=1)
ENFANT_1 = Membre(id="enfant_1", prenom="Enfant 1", role=Role.ENFANT, couleur="#000000")
ENFANT_2 = Membre(id="enfant_2", prenom="Enfant 2", role=Role.ENFANT, couleur="#000000")
PARENT = Membre(id="parent_a", prenom="Parent A", role=Role.PARENT, couleur="#000000")
MEMBRES = {m.id: m for m in (ENFANT_1, ENFANT_2, PARENT)}
REGLAGES = Reglages()
PAUSE = Reglages(etoiles_actives=False)

EN_COURS = Ticket(
    id="t1",
    titre="Mettre la table",
    projet="maison",
    statut=Statut.EN_COURS,
    assignes=("enfant_1", "enfant_2"),
    ordre=1.0,
    nature=Nature.COUP_DE_MAIN,
    cree_le=MAINTENANT,
    maj_le=MAINTENANT,
)
FAIT = dataclasses.replace(EN_COURS, statut=Statut.FAIT, fait_le=MAINTENANT)


def _attente(*enfants: str, jeton: str = "jeton1") -> Verification:
    return Verification(
        etat=EtatVerification.A_VERIFIER, id=jeton, enfants=enfants, depuis=MAINTENANT
    )


REFUS = Verification(
    etat=EtatVerification.REFUSEE, par="parent_a", le=MAINTENANT, mot="Encore"
)


def _ids() -> Iterator[str]:
    return (f"m{i}" for i in itertools.count(1))


def _jetons() -> Iterator[str]:
    return (f"neuf{i}" for i in itertools.count(1))


def _suivre(
    avant: Ticket,
    apres: Ticket,
    retenus: tuple[str, ...] = (),
    membres: dict[str, Membre] | None = None,
) -> Verification | None:
    jetons = _jetons()
    return etoiles.suivre_verification(
        avant,
        apres,
        retenus,
        membres=MEMBRES if membres is None else membres,
        maintenant=PLUS_TARD,
        nouveau_jeton=lambda: next(jetons),
    )


def _retenir(*soumis: str):  # type: ignore[no-untyped-def]
    return lambda membre_id: membre_id in soumis


def _rapprocher(
    avant: Ticket,
    apres: Ticket,
    *soumis: str,
    credits: dict[tuple[str, str], int] | None = None,
    reglages: Reglages = REGLAGES,
) -> etoiles.Rapprochement:
    ids = _ids()
    return etoiles.rapprocher_avec_retenue(
        avant,
        apres,
        membres=MEMBRES,
        reglages=reglages,
        credits=credits or {},
        disponibles={"enfant_1": 3, "enfant_2": 3},
        par="enfant_1",
        maintenant=MAINTENANT,
        nouvel_id=lambda: next(ids),
        retenir=_retenir(*soumis),
    )


# ---------------------------------------------------------------------------
# rapprocher_avec_retenue (CA4, CA5, CA6, CA7)
# ---------------------------------------------------------------------------


def test_sans_retenue_comme_avant() -> None:
    """CA5 : aucun enfant soumis, chacun gagne."""
    resultat = _rapprocher(EN_COURS, FAIT)
    assert [m.membre for m in resultat.mouvements] == ["enfant_1", "enfant_2"]
    assert resultat.retenus == []
    # Le rapprochement historique donne les mêmes gains.
    assert (
        len(
            etoiles.rapprocher(
                EN_COURS,
                FAIT,
                membres=MEMBRES,
                reglages=REGLAGES,
                credits={},
                disponibles={},
                par=None,
                maintenant=MAINTENANT,
                nouvel_id=lambda: "x",
            )
        )
        == 2
    )


def test_enfant_soumis_retenu() -> None:
    """CA4 : l'enfant soumis est retenu, sans gain."""
    resultat = _rapprocher(
        EN_COURS, dataclasses.replace(FAIT, assignes=("enfant_1",)), "enfant_1"
    )
    assert resultat.mouvements == []
    assert resultat.retenus == ["enfant_1"]


def test_cas_mixte() -> None:
    """CA6 : le non soumis gagne, le soumis est retenu."""
    resultat = _rapprocher(EN_COURS, FAIT, "enfant_2")
    assert [m.membre for m in resultat.mouvements] == ["enfant_1"]
    assert resultat.mouvements[0].type is TypeMouvement.GAIN
    assert resultat.retenus == ["enfant_2"]


def test_deja_credite_jamais_retenu() -> None:
    """Un enfant déjà crédité pour ce ticket n'est ni retenu ni recrédité."""
    resultat = _rapprocher(EN_COURS, FAIT, "enfant_1", credits={("t1", "enfant_1"): 1})
    assert resultat.retenus == []
    assert [m.membre for m in resultat.mouvements] == ["enfant_2"]


def test_pause_obligatoire_envie_rien_ne_retient() -> None:
    """CA7 : étoiles en pause, tâche obligatoire : aucune étoile due, rien retenu."""
    assert _rapprocher(EN_COURS, FAIT, "enfant_1", reglages=PAUSE).retenus == []
    obligatoire = dataclasses.replace(FAIT, nature=Nature.OBLIGATOIRE)
    avant = dataclasses.replace(EN_COURS, nature=Nature.OBLIGATOIRE)
    assert _rapprocher(avant, obligatoire, "enfant_1").retenus == []


def test_sortie_de_fait_retenu_ne_retire_rien() -> None:
    """Une étoile retenue n'a pas été créditée : la sortie de Fait ne retire rien."""
    resultat = _rapprocher(FAIT, EN_COURS, "enfant_1", credits={("t1", "enfant_2"): 1})
    assert [m.membre for m in resultat.mouvements] == ["enfant_2"]
    assert resultat.mouvements[0].type is TypeMouvement.RETRAIT
    assert resultat.mouvements[0].cause is CauseMouvement.SORTIE_FAIT


# ---------------------------------------------------------------------------
# suivre_verification : tableau 3.4
# ---------------------------------------------------------------------------


def test_entree_en_fait_avec_retenus() -> None:
    """Entrée en Fait : une attente neuve, jeton neuf, ordre des assignés."""
    verification = _suivre(EN_COURS, FAIT, ("enfant_2", "enfant_1"))
    assert verification == Verification(
        etat=EtatVerification.A_VERIFIER,
        id="neuf1",
        enfants=("enfant_1", "enfant_2"),
        depuis=PLUS_TARD,
    )


def test_entree_en_fait_sans_retenu() -> None:
    """Entrée en Fait sans retenu : rien n'attend ; un refus est effacé."""
    assert _suivre(EN_COURS, FAIT) is None
    refuse = dataclasses.replace(EN_COURS, statut=Statut.A_FAIRE, verification=REFUS)
    assert _suivre(refuse, FAIT) is None


def test_entree_en_fait_apres_refus() -> None:
    """Refaire après un refus : nouvelle attente (jeton neuf), le mot s'efface."""
    refuse = dataclasses.replace(EN_COURS, statut=Statut.A_FAIRE, verification=REFUS)
    verification = _suivre(refuse, FAIT, ("enfant_1",))
    assert verification is not None
    assert verification.a_verifier and verification.id == "neuf1"
    assert verification.mot is None


def test_reste_en_fait_garde_le_jeton() -> None:
    """Reste en Fait : l'attente garde son jeton et son début."""
    avant = dataclasses.replace(FAIT, verification=_attente("enfant_1"))
    apres = dataclasses.replace(avant, titre="Mettre la table (soir)")
    assert _suivre(avant, apres) == _attente("enfant_1")


def test_reste_en_fait_nouveau_retenu_ajoute() -> None:
    """Reste en Fait : un retenu de l'écriture rejoint l'attente, même jeton."""
    avant = dataclasses.replace(
        FAIT, assignes=("enfant_1",), verification=_attente("enfant_1")
    )
    apres = dataclasses.replace(avant, assignes=("enfant_2", "enfant_1"))
    verification = _suivre(avant, apres, ("enfant_2", "enfant_1"))
    assert verification is not None
    assert verification.id == "jeton1"
    assert verification.enfants == ("enfant_2", "enfant_1")


def test_reste_en_fait_enfant_desassigne() -> None:
    """CA8 : un enfant désassigné quitte la liste ; plus personne : rien."""
    avant = dataclasses.replace(FAIT, verification=_attente("enfant_1", "enfant_2"))
    apres = dataclasses.replace(avant, assignes=("enfant_2",))
    assert _suivre(avant, apres) == _attente("enfant_2")
    vide = dataclasses.replace(avant, assignes=())
    assert _suivre(avant, vide) is None


def test_reste_en_fait_nature_obligatoire() -> None:
    """CA8 : la nature passée à obligatoire retire l'attente."""
    avant = dataclasses.replace(FAIT, verification=_attente("enfant_1"))
    assert _suivre(avant, dataclasses.replace(avant, nature=Nature.OBLIGATOIRE)) is None


def test_reste_en_fait_enfant_archive_ou_parent() -> None:
    """CA8 : un enfant archivé ou passé parent quitte la liste."""
    avant = dataclasses.replace(FAIT, verification=_attente("enfant_1", "enfant_2"))
    membres = {
        **MEMBRES,
        "enfant_1": dataclasses.replace(ENFANT_1, archive=True),
        "enfant_2": dataclasses.replace(ENFANT_2, role=Role.PARENT),
    }
    assert _suivre(avant, avant, membres=membres) is None
    sans_enfant_1 = {k: v for k, v in MEMBRES.items() if k != "enfant_1"}
    assert _suivre(avant, avant, membres=sans_enfant_1) == _attente("enfant_2")


def test_pause_ne_retire_pas_l_attente() -> None:
    """Q4 : la pause des étoiles ne touche pas une attente (etoile_possible)."""
    avant = dataclasses.replace(FAIT, verification=_attente("enfant_1"))
    assert etoiles.etoile_possible(avant, ENFANT_1)
    assert _suivre(avant, avant) == _attente("enfant_1")


def test_reste_en_fait_sans_attente_avant() -> None:
    """Reste en Fait sans attente : un retenu en crée une (enfant ajouté)."""
    apres = dataclasses.replace(FAIT, titre="Autre")
    verification = _suivre(FAIT, apres, ("enfant_2",))
    assert verification is not None and verification.id == "neuf1"
    assert _suivre(FAIT, apres) is None


def test_sortie_de_fait() -> None:
    """Sortie de Fait : une attente est abandonnée ; un refus reste."""
    avant = dataclasses.replace(FAIT, verification=_attente("enfant_1"))
    assert _suivre(avant, EN_COURS) is None
    refuse = dataclasses.replace(EN_COURS, statut=Statut.A_FAIRE, verification=REFUS)
    assert _suivre(refuse, dataclasses.replace(refuse, statut=Statut.EN_COURS)) == REFUS
    assert _suivre(EN_COURS, EN_COURS) is None


def test_archivage_abandonne() -> None:
    """Un ticket archivé n'attend plus."""
    avant = dataclasses.replace(FAIT, verification=_attente("enfant_1"))
    archive = dataclasses.replace(avant, archive_le=PLUS_TARD)
    assert _suivre(avant, archive) is None


# ---------------------------------------------------------------------------
# gains_de_validation (CA9)
# ---------------------------------------------------------------------------


def _gains(
    ticket: Ticket,
    *,
    credits: dict[tuple[str, str], int] | None = None,
    membres: dict[str, Membre] | None = None,
) -> list[str]:
    ids = _ids()
    mouvements = etoiles.gains_de_validation(
        ticket,
        membres=MEMBRES if membres is None else membres,
        reglages=REGLAGES,
        credits=credits or {},
        par="parent_a",
        maintenant=PLUS_TARD,
        nouvel_id=lambda: next(ids),
    )
    for mouvement in mouvements:
        assert mouvement.type is TypeMouvement.GAIN
        assert mouvement.cause is CauseMouvement.FAIT
        assert mouvement.montant == 1
        assert mouvement.par == "parent_a"
        assert mouvement.le == PLUS_TARD
    return [m.membre for m in mouvements]


def test_gains_un_par_enfant() -> None:
    """CA9 : chaque enfant de l'attente gagne une étoile, horodatée à la validation."""
    ticket = dataclasses.replace(FAIT, verification=_attente("enfant_1", "enfant_2"))
    assert _gains(ticket) == ["enfant_1", "enfant_2"]


def test_gains_credit_deja_pose() -> None:
    """Une paire déjà créditée ne gagne pas deux fois."""
    ticket = dataclasses.replace(FAIT, verification=_attente("enfant_1", "enfant_2"))
    assert _gains(ticket, credits={("t1", "enfant_1"): 1}) == ["enfant_2"]


def test_gains_enfant_plus_du() -> None:
    """Un enfant désassigné ou inconnu entre-temps ne gagne rien."""
    ticket = dataclasses.replace(
        FAIT, assignes=("enfant_2",), verification=_attente("enfant_1", "enfant_2")
    )
    assert _gains(ticket) == ["enfant_2"]
    assert _gains(ticket, membres={"parent_a": PARENT}) == []


def test_gains_sans_attente() -> None:
    """Sans attente (ou un refus) : aucun gain."""
    assert _gains(FAIT) == []
    refuse = dataclasses.replace(EN_COURS, statut=Statut.A_FAIRE, verification=REFUS)
    assert _gains(refuse) == []


# ---------------------------------------------------------------------------
# en_attente et tickets_a_verifier (CA4, CA18)
# ---------------------------------------------------------------------------


def test_en_attente_et_liste() -> None:
    """Étoiles en attente par enfant ; tickets du plus ancien, archivés exclus."""
    vieux = dataclasses.replace(
        FAIT,
        id="t_vieux",
        verification=dataclasses.replace(
            _attente("enfant_1"), depuis=MAINTENANT - timedelta(days=1)
        ),
    )
    recent = dataclasses.replace(
        FAIT, id="t_recent", verification=_attente("enfant_1", "enfant_2")
    )
    archive = dataclasses.replace(
        FAIT, id="t_archive", archive_le=PLUS_TARD, verification=_attente("enfant_2")
    )
    refuse = dataclasses.replace(
        EN_COURS, id="t_refuse", statut=Statut.A_FAIRE, verification=REFUS
    )
    tickets = [recent, archive, refuse, vieux, FAIT]
    assert etoiles.en_attente(tickets) == {"enfant_1": 2, "enfant_2": 1}
    assert [t.id for t in etoiles.tickets_a_verifier(tickets)] == [
        "t_vieux",
        "t_recent",
    ]
    assert etoiles.en_attente([]) == {}
