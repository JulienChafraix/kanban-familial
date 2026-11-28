"""Installe requirements_test.txt dans le venv sous Windows (tests locaux seulement).

HA 2026.2.3 épingle ``lru-dict==1.3.0``, qui n'a pas de roue Windows pour
Python 3.13 et demande un compilateur C. Ce script :
1. résout l'ensemble des dépendances sans rien installer ;
2. remplace seulement lru-dict par 1.4.1 (roue binaire, même API) ;
3. installe la liste obtenue sans nouvelle résolution.

Usage, depuis developpement/ :
    .venv\\Scripts\\python outils\\windows\\installer_dependances.py

La CI (Linux) installe requirements_test.txt normalement.
"""

from __future__ import annotations

import json
from pathlib import Path
import subprocess
import sys
import tempfile

REMPLACEMENTS = {"lru-dict": "1.4.1"}
EXIGENCES = Path(__file__).resolve().parents[2] / "requirements_test.txt"


def main() -> int:
    """Résout, remplace et installe."""
    with tempfile.TemporaryDirectory() as dossier:
        rapport = Path(dossier) / "rapport.json"
        figees = Path(dossier) / "figees.txt"
        subprocess.run(
            [
                sys.executable,
                "-m",
                "pip",
                "install",
                "--dry-run",
                "--ignore-installed",
                "--quiet",
                "--report",
                str(rapport),
                "-r",
                str(EXIGENCES),
            ],
            check=True,
        )
        lignes = []
        for paquet in json.loads(rapport.read_text(encoding="utf-8"))["install"]:
            nom = paquet["metadata"]["name"]
            version = REMPLACEMENTS.get(nom.lower(), paquet["metadata"]["version"])
            lignes.append(f"{nom}=={version}")
        figees.write_text("\n".join(lignes) + "\n", encoding="utf-8")
        subprocess.run(
            [
                sys.executable,
                "-m",
                "pip",
                "install",
                "--no-deps",
                "--only-binary=lru-dict",
                "-r",
                str(figees),
            ],
            check=True,
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
