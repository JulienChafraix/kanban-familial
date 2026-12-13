"""Images du guide utilisateur (lot P4, analyse 3.6.4, CA20).

Convertit les captures (PNG) en WebP pour ``docs/guide/images/`` :

- WebP avec perte, qualité 80, méthode 6 ; si l'image dépasse encore
  250 Ko, la qualité descend par paliers de 5 jusqu'à 60, puis le script
  échoue ;
- largeur ramenée à 1280 px au plus (les captures du téléphone, 780 px en
  double densité, ne bougent pas : le guide les affiche à 390 px) ;
- aucune métadonnée : ni EXIF, ni XMP, ni profil ICC ;
- chaque fichier écrit est relu : un bloc de métadonnées fait échouer.

    python outils/images_guide.py SOURCE DESTINATION

SOURCE est un dossier de PNG (ou un seul PNG) ; DESTINATION, un dossier.
Le nom est gardé, avec l'extension ``.webp``. Demande Pillow (installé avec
Home Assistant dans l'environnement de test ; épinglé dans e2e.yml).
"""

from __future__ import annotations

import argparse
from collections.abc import Sequence
from dataclasses import dataclass
import io
import os
from pathlib import Path
import struct
import sys

from PIL import Image

LARGEUR_MAX = 1280
TAILLE_MAX = 250 * 1024
QUALITE = 80
QUALITE_MIN = 60
METHODE = 6
# Blocs RIFF d'un WebP qui portent des métadonnées.
BLOCS_METADONNEES = frozenset({b"EXIF", b"XMP ", b"ICCP"})


class ErreurImage(Exception):
    """Une image ne respecte pas les règles du guide."""


@dataclass(frozen=True)
class Resultat:
    """Une image écrite."""

    nom: str
    largeur: int
    hauteur: int
    octets: int
    qualite: int


def blocs_webp(donnees: bytes) -> list[bytes]:
    """Noms des blocs RIFF d'un fichier WebP (lecture sans dépendance)."""
    if len(donnees) < 12 or donnees[:4] != b"RIFF" or donnees[8:12] != b"WEBP":
        raise ErreurImage("ce n'est pas un fichier WebP")
    blocs = []
    position = 12
    while position + 8 <= len(donnees):
        nom = donnees[position : position + 4]
        (taille,) = struct.unpack("<I", donnees[position + 4 : position + 8])
        blocs.append(nom)
        position += 8 + taille + (taille & 1)
    return blocs


def _encoder(image: Image.Image, qualite: int) -> bytes:
    tampon = io.BytesIO()
    # exif, xmp et icc_profile vides : rien n'est recopié de la source.
    image.save(
        tampon,
        "WEBP",
        quality=qualite,
        method=METHODE,
        exif=b"",
        xmp=b"",
        icc_profile=None,
    )
    return tampon.getvalue()


def convertir(
    source: Path,
    destination: Path,
    largeur_max: int = LARGEUR_MAX,
    taille_max: int = TAILLE_MAX,
) -> Resultat:
    """Convertit une capture ; lève ErreurImage si elle reste trop lourde.

    Lot P4-c : ``largeur_max`` et ``taille_max`` pour les captures des modes
    opératoires (1000 px, 100 Ko) ; les valeurs par défaut ne changent pas.
    """
    with Image.open(source) as ouverte:
        ouverte.load()
        mode = "RGBA" if "A" in ouverte.getbands() else "RGB"
        image = ouverte.convert(mode)
    image.info.clear()
    if image.width > largeur_max:
        hauteur = round(image.height * largeur_max / image.width)
        image = image.resize((largeur_max, hauteur), Image.Resampling.LANCZOS)
    qualite = QUALITE
    while True:
        donnees = _encoder(image, qualite)
        if len(donnees) <= taille_max:
            break
        if qualite <= QUALITE_MIN:
            raise ErreurImage(
                f"{source.name} : {len(donnees) // 1024} Ko en qualité {qualite}, "
                f"au-delà de {taille_max // 1024} Ko"
            )
        qualite -= 5
    interdits = BLOCS_METADONNEES.intersection(blocs_webp(donnees))
    if interdits:
        raise ErreurImage(f"{source.name} : métadonnées {sorted(interdits)}")
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_bytes(donnees)
    return Resultat(destination.name, image.width, image.height, len(donnees), qualite)


def sources(chemin: Path) -> list[Path]:
    """Les PNG à convertir, triés."""
    if chemin.is_file():
        return [chemin]
    return sorted(p for p in chemin.iterdir() if p.suffix.lower() == ".png")


def principal(arguments: Sequence[str] | None = None) -> int:
    """Point d'entrée : 0 si tout est converti, 1 sinon."""
    analyseur = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    analyseur.add_argument("source", type=Path)
    analyseur.add_argument("destination", type=Path)
    args = analyseur.parse_args(arguments)
    a_convertir = sources(args.source)
    if not a_convertir:
        print(f"Aucun PNG dans {args.source}", file=sys.stderr)
        return 1
    lignes = ["| Image | Taille | Poids | Qualité |", "|---|---|---|---|"]
    echecs = 0
    for png in a_convertir:
        try:
            r = convertir(png, args.destination / f"{png.stem}.webp")
        except ErreurImage as erreur:
            echecs += 1
            print(f"ÉCHEC {erreur}", file=sys.stderr)
            continue
        lignes.append(
            f"| {r.nom} | {r.largeur} × {r.hauteur} | {r.octets // 1024} Ko | {r.qualite} |"
        )
    texte = "\n".join(lignes)
    print(texte)
    resume = os.environ.get("GITHUB_STEP_SUMMARY")
    if resume:
        with open(resume, "a", encoding="utf-8") as f:
            f.write(f"\n### Captures du guide\n\n{texte}\n")
    return 1 if echecs else 0


if __name__ == "__main__":
    sys.exit(principal())
