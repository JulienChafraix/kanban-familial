"""Planches de contrôle des vidéos (lot P4-b, analyse 8.3, CA11).

Usage :

    python3 outils/video/planches.py --sortie SORTIE [--dest SORTIE/planches]

Pour chaque MP4 de ``SORTIE/release/`` :
- ``<sortie>.png`` : une vignette de 480 px toutes les 2 s (toutes les
  secondes pour les clips), avec son temps ;
- ``net/<sortie>-<segment>.png`` : une image en pleine définition au milieu
  de chaque segment (d'après ``montage.json``).

Les planches se regardent avant de commiter les médias (liste de 8.3).

Lot P4-c : ``--modes`` (``SORTIE`` = la sortie des modes) fait, pour chaque
mode de ``montage-modes-*.json``, une planche d'une image par seconde
(``<mode>.png``) et une image nette au milieu de chaque étape
(``net/<mode>-etape-<EE>.png``).
"""

from __future__ import annotations

import argparse
from collections.abc import Sequence
import json
from pathlib import Path
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI.parent))

import habillage  # noqa: E402

VIGNETTE = 480
COLONNES = 5
BANDEAU = 30


def extraire(source: Path, intervalle: float, dossier: Path) -> list[Path]:
    subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-loglevel",
            "error",
            "-y",
            "-i",
            str(source),
            "-vf",
            f"fps=1/{intervalle},scale={VIGNETTE}:-2:flags=lanczos",
            str(dossier / "%04d.png"),
        ],
        check=True,
    )
    return sorted(dossier.glob("*.png"))


def planche(images: Sequence[Path], intervalle: float, titre: str) -> Image.Image:
    """La grille des vignettes, chacune avec son temps (« 0:12 »)."""
    with Image.open(images[0]) as premiere:
        largeur, hauteur = premiere.size
    lignes = (len(images) + COLONNES - 1) // COLONNES
    marge = 8
    toile = Image.new(
        "RGB",
        (
            COLONNES * (largeur + marge) + marge,
            50 + lignes * (hauteur + BANDEAU + marge),
        ),
        (40, 44, 52),
    )
    dessin = ImageDraw.Draw(toile)
    fonte = habillage.police(20, True)
    dessin.text((marge, 12), titre, font=fonte, fill=(255, 255, 255))
    for rang, chemin in enumerate(images):
        x = marge + (rang % COLONNES) * (largeur + marge)
        y = 50 + (rang // COLONNES) * (hauteur + BANDEAU + marge)
        with Image.open(chemin) as vignette:
            toile.paste(vignette.convert("RGB"), (x, y + BANDEAU))
        temps = habillage.duree_lisible(rang * intervalle + intervalle / 2)
        dessin.text((x + 4, y + 4), temps, font=fonte, fill=(255, 255, 255))
    return toile


def image_nette(source: Path, temps: float, destination: Path) -> None:
    subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-loglevel",
            "error",
            "-y",
            "-ss",
            f"{temps:.3f}",
            "-i",
            str(source),
            "-frames:v",
            "1",
            str(destination),
        ],
        check=True,
    )


def planches_modes(sortie: Path, dest: Path) -> int:
    """Une planche par mode (une image par seconde), une image nette par étape."""
    for chemin_plan in sorted(sortie.glob("montage-modes-*.json")):
        plan = json.loads(chemin_plan.read_text(encoding="utf-8"))
        for mode, entree in plan.get("modes", {}).items():
            source = sortie / entree["fichier"]
            if not source.is_file():
                continue
            with tempfile.TemporaryDirectory() as temporaire:
                images = extraire(source, 1.0, Path(temporaire))
                if images:
                    planche(images, 1.0, Path(entree["fichier"]).name).save(
                        dest / f"{mode}.png", optimize=True
                    )
            for etape in entree["etapes"]:
                milieu = float(etape["debut"]) + float(etape["duree"]) / 2
                image_nette(
                    source,
                    milieu,
                    dest / "net" / f"{mode}-etape-{int(etape['rang']):02d}.png",
                )
            print(f"{mode} : planche et {len(entree['etapes'])} images nettes")
    return 0


def main(argv: Sequence[str] | None = None) -> int:
    analyseur = argparse.ArgumentParser(description="Planches de contrôle des vidéos.")
    analyseur.add_argument("--sortie", type=Path, required=True)
    analyseur.add_argument("--dest", type=Path)
    analyseur.add_argument("--police", type=Path)
    analyseur.add_argument(
        "--modes", action="store_true", help="modes opératoires (P4-c)"
    )
    arguments = analyseur.parse_args(argv)
    if arguments.police:
        habillage.forcer_police(arguments.police)
    sortie: Path = arguments.sortie
    dest: Path = arguments.dest or sortie / "planches"
    (dest / "net").mkdir(parents=True, exist_ok=True)
    if arguments.modes:
        return planches_modes(sortie, dest)
    plan = json.loads((sortie / "montage.json").read_text(encoding="utf-8"))
    for nom, entree in plan["sorties"].items():
        source = sortie / entree["fichier"]
        intervalle = 1.0 if entree["genre"] == "clip" else 2.0
        with tempfile.TemporaryDirectory() as temporaire:
            images = extraire(source, intervalle, Path(temporaire))
            if images:
                planche(images, intervalle, Path(entree["fichier"]).name).save(
                    dest / f"{nom}.png", optimize=True
                )
        for segment in entree["segments"]:
            milieu = float(segment["debut"]) + float(segment["duree"]) / 2
            image_nette(source, milieu, dest / "net" / f"{nom}-{segment['nom']}.png")
        print(f"{nom} : planche et {len(entree['segments'])} images nettes")
    return 0


if __name__ == "__main__":
    sys.exit(main())
