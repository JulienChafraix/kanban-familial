"""Droits du lot P2-a (module pur) : acteur d'une action todo, matrice todo."""

from __future__ import annotations

from homeassistant.core import Context
import pytest

from custom_components.kanban_familial.const import Statut
from custom_components.kanban_familial.droits import (
    MSG_ASSIST,
    MSG_ECRAN_TODO,
    MSG_LECTURE_ARCHIVE,
    MSG_LECTURE_SEULE,
    Profil,
    acteur_inconnu,
    acteur_systeme,
    exiger_ecriture,
    resoudre_acteur,
    resoudre_acteur_action,
    verifier_archivage_membre,
    verifier_creation,
    verifier_liaison,
    verifier_maj_todo,
    verifier_retrait_todo,
)
from custom_components.kanban_familial.exceptions import NonAutorise

from .conftest import Kanban


async def test_resoudre_acteur_action(kanban: Kanban) -> None:
    """Table 3.2 : sans contexte, sans utilisateur, inconnu, Supervisor, autres."""
    manager = kanban.manager
    ecrans = [kanban.utilisateurs["tablette"].id]
    u = kanban.utilisateurs

    def resoudre(contexte: Context | None, nom: str | None) -> Profil:
        user = None if nom is None else u[nom]
        return resoudre_acteur_action(manager, ecrans, contexte, user).profil

    assert resoudre(None, "parent_admin") is Profil.INCONNU
    systeme = resoudre_acteur_action(manager, ecrans, Context(), None)
    assert (systeme.profil, systeme.systeme, systeme.membre) == (
        Profil.PARENT,
        True,
        None,
    )
    assert resoudre(Context(user_id="supprime"), None) is Profil.LECTEUR
    assert resoudre(Context(user_id=u["supervisor"].id), "supervisor") is (
        Profil.LECTEUR
    )
    assert resoudre(Context(user_id=u["tablette"].id), "tablette") is Profil.ECRAN
    assert resoudre(Context(user_id=u["admin"].id), "admin") is Profil.PARENT
    assert resoudre(Context(user_id=u["enfant_lie"].id), "enfant_lie") is (
        Profil.ENFANT
    )
    assert resoudre(Context(user_id=u["invite"].id), "invite") is Profil.LECTEUR


async def test_compte_lie_a_un_membre_archive_est_lecteur(kanban: Kanban) -> None:
    """CL15 : compte lié à un membre archivé = lecteur, même administrateur.

    Admin lié à un enfant archivé, admin lié à un parent archivé, non-admin
    lié à un archivé, écran partagé lié à un archivé ; la réactivation rend
    le rôle.
    """
    manager = kanban.manager
    u = kanban.utilisateurs
    ecrans = [u["tablette"].id]

    def acteur(nom: str, au_nom_de: str | None = None) -> tuple[Profil, str | None]:
        resultat = resoudre_acteur(manager, ecrans, u[nom], au_nom_de)
        return resultat.profil, resultat.membre_id

    # Admin HA lié à un enfant, puis l'enfant archivé.
    await manager.async_creer_membre(
        "Enfant 3", "enfant", "#123456", utilisateur_id=u["admin"].id
    )
    assert acteur("admin") == (Profil.ENFANT, "enfant_3")
    await manager.async_archiver_membre("enfant_3")
    assert acteur("admin") == (Profil.LECTEUR, None)
    archive = resoudre_acteur(manager, ecrans, u["admin"], None)
    assert (archive.administration, archive.admin_ha) == (False, True)
    # Revue P2-a : le refus dit que le membre est archivé.
    assert archive.membre_archive
    assert archive.moi()["membre_archive"] is True
    with pytest.raises(NonAutorise, match="^" + MSG_LECTURE_ARCHIVE):
        exiger_ecriture(archive)
    invite = resoudre_acteur(manager, ecrans, u["invite"], None)
    assert not invite.membre_archive
    with pytest.raises(NonAutorise, match="^" + MSG_LECTURE_SEULE):
        exiger_ecriture(invite)
    # Admin HA lié à un parent archivé.
    await manager.async_archiver_membre("parent_a")
    assert acteur("parent_admin") == (Profil.LECTEUR, None)
    # Non-admin lié à un archivé.
    await manager.async_archiver_membre("parent_b")
    assert acteur("parent") == (Profil.LECTEUR, None)
    # Par une action todo aussi.
    action = resoudre_acteur_action(
        manager, ecrans, Context(user_id=u["parent_admin"].id), u["parent_admin"]
    )
    assert action.profil is Profil.LECTEUR
    # Écran partagé lié à un membre archivé : lecteur, et pas d'au_nom_de.
    await manager.async_creer_membre(
        "Enfant 4", "enfant", "#654321", utilisateur_id=u["tablette"].id
    )
    assert acteur("tablette") == (Profil.ECRAN, None)
    await manager.async_archiver_membre("enfant_4")
    assert acteur("tablette") == (Profil.LECTEUR, None)
    with pytest.raises(NonAutorise):
        acteur("tablette", "enfant_2")
    # Réactivation : chacun retrouve son rôle.
    for membre_id in ("enfant_3", "parent_a", "parent_b", "enfant_4"):
        await manager.async_archiver_membre(membre_id, archive=False)
    assert acteur("admin") == (Profil.ENFANT, "enfant_3")
    assert acteur("parent_admin") == (Profil.PARENT, "parent_a")
    assert acteur("parent") == (Profil.PARENT, "parent_b")
    assert acteur("tablette") == (Profil.ECRAN, None)
    assert acteur("tablette", "enfant_2") == (Profil.ENFANT, "enfant_2")


async def test_matrice_todo(kanban: Kanban) -> None:
    """3.3 : mise à jour et retrait selon le profil."""
    manager = kanban.manager
    ecrans = [kanban.utilisateurs["tablette"].id]
    u = kanban.utilisateurs
    e2 = manager.ticket(kanban.tickets["e2"])
    enfant = resoudre_acteur_action(
        manager, ecrans, Context(user_id=u["enfant_lie"].id), u["enfant_lie"]
    )
    verifier_maj_todo(enfant, e2, {"statut"}, Statut.FAIT)
    with pytest.raises(NonAutorise, match="que cocher ou décocher"):
        verifier_maj_todo(enfant, e2, {"statut", "titre"}, e2.statut)
    ecran = resoudre_acteur_action(
        manager, ecrans, Context(user_id=u["tablette"].id), u["tablette"]
    )
    with pytest.raises(NonAutorise, match=MSG_ECRAN_TODO):
        verifier_maj_todo(ecran, e2, {"statut"}, e2.statut)
    with pytest.raises(NonAutorise, match=MSG_ECRAN_TODO):
        verifier_retrait_todo(ecran)
    with pytest.raises(NonAutorise) as erreur:
        verifier_maj_todo(acteur_inconnu(), e2, {"statut"}, e2.statut)
    assert str(erreur.value) == MSG_ASSIST
    with pytest.raises(NonAutorise):
        verifier_retrait_todo(acteur_inconnu())
    verifier_maj_todo(acteur_systeme(), e2, {"titre"}, e2.statut)
    verifier_retrait_todo(acteur_systeme())


async def test_creation_par_l_inconnu(kanban: Kanban) -> None:
    """3.3 : l'inconnu suit la branche de l'écran (idée, sans auteur)."""
    reglages = kanban.manager.reglages()
    champs = verifier_creation(
        acteur_inconnu(),
        reglages,
        {"titre": "X", "projet": "maison", "statut": "a_faire"},
    )
    assert (champs["statut"], champs["cree_par"], champs["nature"]) == (
        "idee",
        None,
        "obligatoire",
    )
    with pytest.raises(NonAutorise, match="Depuis Assist, le champ echeance"):
        verifier_creation(
            acteur_inconnu(),
            reglages,
            {"titre": "X", "projet": "maison", "echeance": {"date": "2026-12-01"}},
        )


def test_systeme_et_liaison() -> None:
    """4.5 : l'acteur système n'a pas de compte à comparer (verifier_liaison)."""
    verifier_liaison(acteur_systeme(), "enfant", None)
    verifier_archivage_membre(acteur_systeme(), "enfant_1")
