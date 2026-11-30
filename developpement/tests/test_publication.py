"""Garde-fou de publication (lot P4, analyse 3.1.4 et 3.7).

Première partie (étape 2, CA4) : les contournements Windows de
``developpement/outils/windows/`` ne servent qu'aux tests sur un poste
Windows. Ils n'entrent jamais dans l'intégration ni dans la CI.

La seconde partie (étape 7, CA21 : adresses, noms d'hôtes, chemins de poste,
e-mails, jetons, images des guides) complète ce fichier.
"""

from __future__ import annotations

from pathlib import Path
import re

DEVELOPPEMENT = Path(__file__).parent.parent
DEPOT = DEVELOPPEMENT.parent
INTEGRATION = DEVELOPPEMENT / "custom_components" / "kanban_familial"
WORKFLOWS = DEPOT / ".github" / "workflows"

# Noms écrits en morceaux : ce fichier ne se signale pas lui-même s'il est un
# jour analysé.
MOTIF_CONTOURNEMENTS = re.compile(
    "|".join(
        (
            "outils" + r"[/\\]" + "windows",
            "shim_" + "windows",
            r"\bfcntl" + r"\.py\b",
            r"\bresource" + r"\.py\b",
        )
    )
)


def _citations(chemins: list[Path]) -> list[str]:
    trouves = []
    for chemin in chemins:
        try:
            texte = chemin.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue  # binaire (icône)
        for numero, ligne in enumerate(texte.splitlines(), start=1):
            if MOTIF_CONTOURNEMENTS.search(ligne):
                trouves.append(f"{chemin.relative_to(DEPOT)}:{numero}")
    return trouves


def test_motif_contournements() -> None:
    """Le motif trouve chaque contournement, et rien d'autre."""
    for texte in (
        "PYTHONPATH=outils/windows",
        r"developpement\outils\windows\fcntl.py",
        "pytest -p shim_" + "windows_pytest",
        "copie de resource" + ".py",
    ):
        assert MOTIF_CONTOURNEMENTS.search(texte), texte
    for texte in ("outils/paquet.py", "import resources", "windows-latest"):
        assert not MOTIF_CONTOURNEMENTS.search(texte), texte


def test_aucun_contournement_dans_les_workflows() -> None:
    """CA4 : aucun workflow ne cite les contournements Windows."""
    workflows = sorted(WORKFLOWS.glob("*.yml"))
    assert workflows, "aucun workflow trouvé"
    assert _citations(workflows) == []


def test_aucun_contournement_dans_l_integration() -> None:
    """CA4 : aucun fichier de l'intégration ne cite les contournements Windows."""
    fichiers = sorted(
        chemin
        for chemin in INTEGRATION.rglob("*")
        if chemin.is_file() and "__pycache__" not in chemin.parts
    )
    assert fichiers, "aucun fichier de l'intégration trouvé"
    assert _citations(fichiers) == []
