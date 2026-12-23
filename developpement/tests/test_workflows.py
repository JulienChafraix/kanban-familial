"""Workflows de version et de validation (lot P4, CA4, CA14, CA16).

Ces règles ne se voient qu'en relisant les workflows : on les fige ici pour
qu'un changement futur ne publie rien par mégarde.
"""

from __future__ import annotations

from collections.abc import Iterator
from pathlib import Path
import re
from typing import Any

import pytest
import yaml

WORKFLOWS = Path(__file__).parent.parent.parent / ".github" / "workflows"


def _charger(nom: str) -> dict[str, Any]:
    donnees = yaml.safe_load((WORKFLOWS / nom).read_text(encoding="utf-8"))
    # PyYAML lit la clé « on » comme le booléen True.
    donnees["on"] = donnees.pop(True)
    return donnees


def test_ci_reutilisable() -> None:
    """CA4 : ci.yml se lance aussi par workflow_call, en lecture seule."""
    ci = _charger("ci.yml")
    assert "workflow_call" in ci["on"]
    assert ci["permissions"] == {"contents": "read"}
    assert set(ci["jobs"]) == {"tests", "hassfest", "frontend"}
    for job in ci["jobs"].values():
        assert "continue-on-error" not in job


def test_version_ne_publie_qu_un_brouillon_sur_tag() -> None:
    """CA14 : seul « publier » écrit, sur un tag, en brouillon ; rien d'autre ne publie."""
    texte = (WORKFLOWS / "release.yml").read_text(encoding="utf-8")
    assert "git tag" not in texte
    assert "git push" not in texte
    version = _charger("release.yml")
    assert version["on"]["push"] == {"tags": ["v[0-9]+.[0-9]+.[0-9]+"]}
    assert "branches" not in version["on"]["push"]
    assert version["permissions"] == {"contents": "read"}

    jobs = version["jobs"]
    assert jobs["ci"]["uses"] == "./.github/workflows/ci.yml"
    assert jobs["ci"]["if"] == "startsWith(github.ref, 'refs/tags/v')"
    ecrivains = [nom for nom, job in jobs.items() if job.get("permissions")]
    assert ecrivains == ["publier"]
    assert jobs["publier"]["permissions"] == {"contents": "write"}
    assert jobs["publier"]["if"] == (
        "always() && needs.paquet.result == 'success' "
        "&& startsWith(github.ref, 'refs/tags/v')"
    )
    assert jobs["publier"]["needs"] == "paquet"

    commandes = [
        (nom, etape["run"])
        for nom, job in jobs.items()
        for etape in job.get("steps", [])
        if "run" in etape and "gh release create" in etape["run"]
    ]
    # Une seule création, dans « publier » : à blanc, la commande n'est
    # qu'affichée (echo).
    assert sorted(nom for nom, _ in commandes) == ["publier", "publier-a-blanc"]
    affichee = dict(commandes)["publier-a-blanc"]
    for ligne in affichee.splitlines():
        if "gh release create" in ligne:
            assert ligne.strip().startswith('echo "gh release create'), ligne
    creation = dict(commandes)["publier"]
    assert "--draft" in creation
    assert "--verify-tag" in creation
    assert "--notes-file" in creation
    etapes = " ".join(e.get("run", "") for e in jobs["publier"]["steps"])
    assert "git merge-base --is-ancestor" in etapes
    assert "gh release view" in etapes

    a_blanc = jobs["publier-a-blanc"]
    assert a_blanc["if"] == (
        "${{ always() && needs.paquet.result == 'success' "
        "&& !startsWith(github.ref, 'refs/tags/') }}"
    )
    assert "permissions" not in a_blanc
    assert "À blanc : aucune release, aucun tag" in texte


def test_paquet_construit_et_verifie_la_version_sur_tag() -> None:
    """CA14 : version du tag et notes datées exigées sur un tag."""
    paquet = _charger("release.yml")["jobs"]["paquet"]
    assert paquet["needs"] == "ci"
    assert "needs.ci.result == 'skipped'" in paquet["if"]
    etapes = " ".join(e.get("run", "") for e in paquet["steps"])
    assert '--version-attendue "${GITHUB_REF_NAME#v}"' in etapes
    assert "--exiger-date" in etapes
    depot = next(e for e in paquet["steps"] if "upload-artifact" in e.get("uses", ""))
    assert "dist/kanban_familial.zip" in depot["with"]["path"]


def test_validation_hacs_informative_et_epinglee() -> None:
    """CA16 : hacs/action épinglée à un commit, sans commentaire, informative."""
    validation = _charger("validate.yml")
    assert validation["permissions"] == {"contents": "read"}
    (job,) = validation["jobs"].values()
    assert job["continue-on-error"] is True
    (etape,) = job["steps"]
    action, _, reference = etape["uses"].partition("@")
    assert action == "hacs/action"
    assert len(reference) == 40 and int(reference, 16) >= 0  # SHA d'un commit
    assert etape["with"] == {"category": "integration", "comment": "false"}


def test_captures_du_guide_non_bloquantes_sur_la_reference() -> None:
    """CA20 : les captures tournent sur la HA de référence seulement, sans bloquer."""
    (job,) = _charger("e2e.yml")["jobs"].values()
    etapes = {e.get("name"): e for e in job["steps"]}
    captures = etapes["Captures du guide"]
    assert captures["if"] == "matrix.ha == '2026.11.3'"
    assert captures["continue-on-error"] is True
    assert "--project=captures" in captures["run"]
    images = etapes["Images du guide (WebP)"]
    assert images["continue-on-error"] is True
    assert "outils/images_guide.py" in images["run"]
    depot = etapes["Artefact des images du guide"]
    assert depot["with"]["name"] == "captures-guide"
    # Le parcours et la fumée restent bloquants.
    assert "continue-on-error" not in etapes["Parcours et fumée"]


# ---------------------------------------------------------------------------
# Relecture P4 (tour 1)
# ---------------------------------------------------------------------------


def _etapes_e2e() -> list[dict[str, Any]]:
    (job,) = _charger("e2e.yml")["jobs"].values()
    return job["steps"]


def test_jetons_revoques_et_traces_purgees_avant_tout_depot() -> None:
    """Jetons de la HA de test : révoqués, HA arrêtée, archives purgées, puis dépôts."""
    etapes = _etapes_e2e()

    def indice(predicat: Any) -> int:
        (trouve,) = [i for i, e in enumerate(etapes) if predicat(e)]
        return trouve

    revocation = indice(lambda e: "outils/revoquer.ts" in e.get("run", ""))
    arret = indice(lambda e: "docker rm -f ha" in e.get("run", ""))
    purge = indice(lambda e: e.get("id") == "purge")
    depots = [i for i, e in enumerate(etapes) if "upload-artifact" in e.get("uses", "")]
    assert depots, "aucun dépôt d'artefact trouvé"
    assert revocation < arret < purge < min(depots)

    for i in (revocation, arret, purge):
        assert etapes[i]["if"] == "always()", etapes[i]["name"]
    assert etapes[revocation]["working-directory"] == "developpement/e2e"
    commande = etapes[purge]["run"]
    assert "developpement/outils/purge_secrets.py" in commande
    assert "--comptes developpement/e2e/.auth/comptes.json" in commande
    # Ni la révocation ni la purge ne sont « continue-on-error ».
    for i in (revocation, purge):
        assert "continue-on-error" not in etapes[i]

    # Chaque dépôt attend le succès de la purge, et chacun de ses chemins
    # est purgé.
    for i in depots:
        depot = etapes[i]
        assert "steps.purge.outcome == 'success'" in depot["if"], depot["name"]
        chemins = depot["with"]["path"].replace("${{ runner.temp }}", "$RUNNER_TEMP")
        purges = commande.replace('"', "").split()
        for chemin in chemins.split():
            assert chemin.rstrip("/") in purges, (depot["name"], chemin)


def test_journal_cherche_les_erreurs_d_autres_loggers() -> None:
    """« Setup failed for custom integration 'kanban_familial' » est vu aussi."""
    (journal,) = [e for e in _etapes_e2e() if e.get("name", "").startswith("Journal")]
    assert "grep -nE '(ERROR|CRITICAL) .*kanban_familial'" in journal["run"]


def test_publier_epingle_et_sans_jeton_persistant() -> None:
    """Le job qui écrit n'utilise que des actions épinglées à un commit."""
    jobs = _charger("release.yml")["jobs"]
    for nom in ("paquet", "publier", "publier-a-blanc"):
        for etape in jobs[nom]["steps"]:
            if "uses" not in etape:
                continue
            _, _, reference = etape["uses"].partition("@")
            assert len(reference) == 40 and int(reference, 16) >= 0, etape["uses"]
    for nom in ("publier", "publier-a-blanc"):
        (checkout,) = [
            e
            for e in jobs[nom]["steps"]
            if e.get("uses", "").startswith("actions/checkout@")
        ]
        assert checkout["with"]["persist-credentials"] is False, nom
        assert checkout["with"]["fetch-depth"] == 0, nom
    texte = " ".join(e.get("run", "") for e in jobs["publier"]["steps"])
    assert "git fetch" not in texte


# Donnée de l'événement interpolée, espaces ou non : ``${{github.event.x}}``.
RE_INJECTION = re.compile(r"\$\{\{\s*(github\.event\.|inputs\.|github\.head_ref)")


def _runs(donnees: Any) -> Iterator[str]:
    """Toutes les commandes ``run:`` des étapes d'un workflow."""
    for job in donnees.get("jobs", {}).values():
        for etape in job.get("steps", []):
            if "run" in etape:
                yield etape["run"]


# Les seuls jobs qui écrivent, avec leurs droits exacts : la release en
# brouillon (P4) et la mise en ligne du site sur GitHub Pages (P4-d).
DROITS_D_ECRIRE: dict[tuple[str, str], dict[str, str]] = {
    ("release.yml", "publier"): {"contents": "write"},
    ("site.yml", "deployer"): {"pages": "write", "id-token": "write"},
}


def _ecritures_refusees(nom: str, donnees: dict[str, Any]) -> list[str]:
    """Les endroits d'un workflow qui demandent un droit d'écrire non prévu."""

    def ecrit(permissions: Any) -> bool:
        if isinstance(permissions, str):
            return "write" in permissions
        return any("write" in str(v) for v in (permissions or {}).values())

    refuses = ["workflow"] if ecrit(donnees.get("permissions")) else []
    for job_nom, job in donnees["jobs"].items():
        permissions = job.get("permissions")
        if ecrit(permissions) and permissions != DROITS_D_ECRIRE.get((nom, job_nom)):
            refuses.append(job_nom)
    return refuses


@pytest.mark.parametrize(
    ("nom", "job", "permissions"),
    [
        # Les mêmes droits ailleurs : autre job, autre workflow.
        ("site.yml", "construire", {"pages": "write", "id-token": "write"}),
        ("ci.yml", "deployer", {"pages": "write", "id-token": "write"}),
        ("release.yml", "deployer", {"pages": "write", "id-token": "write"}),
        # Le bon job, avec un droit de plus, de moins, ou un autre.
        (
            "site.yml",
            "deployer",
            {"pages": "write", "id-token": "write", "contents": "write"},
        ),
        ("site.yml", "deployer", {"pages": "write"}),
        ("site.yml", "deployer", {"contents": "write"}),
        ("site.yml", "deployer", "write-all"),
        ("release.yml", "publier", {"contents": "write", "packages": "write"}),
    ],
)
def test_droit_d_ecrire_refuse(nom: str, job: str, permissions: Any) -> None:
    """P4-d, CA13 : hors des exceptions exactes, tout droit d'écrire est refusé."""
    donnees = {"permissions": {"contents": "read"}, "jobs": {job: {}}}
    assert _ecritures_refusees(nom, donnees) == []
    donnees["jobs"][job] = {"permissions": permissions}
    assert _ecritures_refusees(nom, donnees) == [job]


def test_droit_d_ecrire_refuse_au_niveau_du_workflow() -> None:
    """P4-d, CA13 : un droit d'écrire ne se donne jamais à tout un workflow."""
    donnees = {"permissions": {"pages": "write"}, "jobs": {}}
    assert _ecritures_refusees("site.yml", donnees) == ["workflow"]


def test_site_construit_sur_pr_et_deploie_sous_condition() -> None:
    """P4-d, CA12 et CA13 : déclencheurs, chemins, condition, droits et SHA."""
    site = _charger("site.yml")
    assert set(site["on"]) == {"pull_request", "push", "workflow_dispatch"}
    assert site["on"]["push"]["branches"] == ["main"]
    chemins = site["on"]["pull_request"]["paths"]
    assert site["on"]["push"]["paths"] == chemins
    assert set(chemins) == {
        "docs/**",
        "CHANGELOG.md",
        "README.md",
        "developpement/site/**",
        "developpement/frontend/captures/P3-g/**",
        "conception/maquettes/avatars/**",
        "developpement/custom_components/kanban_familial/brand/**",
        ".github/workflows/site.yml",
    }
    assert site["permissions"] == {"contents": "read"}
    assert set(site["jobs"]) == {"construire", "deployer"}

    construire = site["jobs"]["construire"]
    assert "permissions" not in construire
    assert "if" not in construire
    for etape in construire["steps"]:
        assert "continue-on-error" not in etape
    construction = next(
        e for e in construire["steps"] if e.get("run") == "npm run build"
    )
    assert construction["env"] == {"VIDEOS": "obligatoires"}

    deployer = site["jobs"]["deployer"]
    assert deployer["needs"] == "construire"
    assert deployer["if"] == (
        "github.event_name != 'pull_request' && github.ref == 'refs/heads/main' "
        "&& vars.SITE_EN_LIGNE == 'oui'"
    )
    assert deployer["permissions"] == {"pages": "write", "id-token": "write"}
    # Une seule étape : le job qui a les droits n'exécute rien du dépôt.
    (etape,) = deployer["steps"]
    assert etape["uses"].startswith("actions/deploy-pages@")

    for job in site["jobs"].values():
        for etape in job["steps"]:
            if "uses" in etape:
                _, _, reference = etape["uses"].partition("@")
                assert re.fullmatch(r"[0-9a-f]{40}", reference), etape["uses"]


@pytest.mark.parametrize(
    "nom", sorted(p.name for p in WORKFLOWS.glob("*.yml")), ids=str
)
def test_regles_communes_des_workflows(nom: str) -> None:
    """Déclencheurs, droits et injections : les mêmes règles pour tous."""
    donnees = _charger(nom)
    declencheurs = donnees["on"]
    if isinstance(declencheurs, str):
        declencheurs = [declencheurs]
    # Pas de déclencheur qui lance du code d'une PR avec des droits.
    assert "pull_request_target" not in declencheurs
    assert "workflow_run" not in declencheurs

    # Des droits déclarés au niveau du workflow (sinon, ceux du dépôt).
    assert "permissions" in donnees, nom
    assert donnees["permissions"], nom

    # Aucun droit d'écrire, sauf les exceptions exactes de DROITS_D_ECRIRE.
    assert _ecritures_refusees(nom, donnees) == []

    # Aucune donnée de l'événement interpolée dans un script.
    for commande in _runs(donnees):
        assert not RE_INJECTION.search(commande), (nom, commande)

    # Aucun checkout ne garde le jeton dans .git/config : aucun job ne pousse.
    for job_nom, job in donnees["jobs"].items():
        for etape in job.get("steps", []):
            if etape.get("uses", "").startswith("actions/checkout@"):
                assert etape["with"]["persist-credentials"] is False, (nom, job_nom)


@pytest.mark.parametrize(
    "commande",
    [
        'echo "${{ github.event.pull_request.title }}"',
        'echo "${{github.event.issue.body}}"',
        "echo ${{inputs.ha}}",
        "git checkout ${{   github.head_ref }}",
    ],
)
def test_motif_d_injection(commande: str) -> None:
    """Le motif attrape les interpolations avec ou sans espaces."""
    assert RE_INJECTION.search(commande)
    assert not RE_INJECTION.search("echo ${{ github.sha }} ${{ matrix.ha }}")


def test_videos_deposees_seulement_si_refaire_reussit() -> None:
    """Vidéos et médias : seulement après un refaire.sh réussi (P4-b, relecture M2).

    Un dépôt ``videos-<l>`` ou ``medias-<l>`` issu d'une exécution ratée
    pourrait être recommité dans docs/media/. Les planches, les prises et le
    diagnostic restent déposés dès que la purge a réussi.
    """
    etapes = _charger("videos.yml")["jobs"]["videos"]["steps"]
    depots = {
        e["with"]["name"].split("-${{")[0]: e["if"]
        for e in etapes
        if "upload-artifact" in e.get("uses", "")
    }
    # Lot P4-c : le nom des vidéos vient de la cible (videos-<l> pour la
    # présentation, modes-<l>-<lot> pour les modes opératoires).
    videos = "${{ env.VIDEOS }}"
    assert set(depots) == {
        videos,
        "medias",
        "planches",
        "prises",
        "diagnostic-videos",
    }
    for nom, condition in depots.items():
        assert "steps.purge.outcome == 'success'" in condition, nom
        reussite = "steps.refaire.outcome == 'success'" in condition
        assert reussite == (nom in {videos, "medias"}), nom


def test_medias_des_modes_de_repli_marques() -> None:
    """Lot P4-c (relecture) : les médias d'un lot monté avec un repli de
    notification sont déposés sous ``medias-…-repli``, pour qu'on ne les
    recopie pas dans docs/modes-operatoires par erreur."""
    etapes = _charger("videos.yml")["jobs"]["videos"]["steps"]
    noms = [e.get("name") for e in etapes]
    replis = next(e for e in etapes if e.get("id") == "replis")
    medias = next(
        e
        for e in etapes
        if "upload-artifact" in e.get("uses", "")
        and e["with"]["name"].startswith("medias-")
    )
    assert noms.index(replis["name"]) < noms.index(medias["name"])
    assert "steps.refaire.outcome == 'success'" in replis["if"]
    assert "startsWith(matrix.cible, 'modes-')" in replis["if"]
    assert "montage-modes-${CIBLE#modes-}.json" in replis["run"]
    assert '"replis"' in replis["run"]
    assert 'echo "suffixe=-repli" >> "$GITHUB_OUTPUT"' in replis["run"]
    assert medias["with"]["name"].endswith("${{ steps.replis.outputs.suffixe }}")


def test_videos_locales_des_dates() -> None:
    """Les locales fr_FR et en_GB existent pour les prises (P4-b, relecture I1).

    Depuis le complément du 11/12/2026, elles sont dans l'image du studio,
    que videos.yml construit et lance (voir aussi tests/test_video_studio.py).
    """
    dockerfile = (
        WORKFLOWS.parent.parent / "developpement/outils/video/studio/Dockerfile"
    )
    texte = dockerfile.read_text(encoding="utf-8")
    assert re.search(r"locale-gen .*fr_FR\.UTF-8", texte)
    assert re.search(r"locale-gen .*en_GB\.UTF-8", texte)
    etapes = _charger("videos.yml")["jobs"]["videos"]["steps"]
    commandes = "\n".join(e.get("run", "") for e in etapes)
    assert 'docker compose -f "$COMPOSE" run --rm studio' in commandes
