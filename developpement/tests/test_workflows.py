"""Workflows de version et de validation (lot P4, CA4, CA14, CA16).

Ces règles ne se voient qu'en relisant les workflows : on les fige ici pour
qu'un changement futur ne publie rien par mégarde.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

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
