"""Vérification des sorties vidéo (lot P4-b, analyse 8.2, CA5).

Usage :

    python3 outils/video/verifier.py --langue fr --sortie SORTIE [--resume FICHIER]

Pour chaque langue :
- les 10 MP4 (présentation, accroche, 8 clips) : un seul flux, vidéo H.264
  ``yuv420p``, 1920×1080, 30 i/s, sans piste audio, durée dans ses bornes,
  poids sous son plafond (``ffprobe -show_streams -show_format``) ;
- le GIF : moins de 5 000 000 octets, 800 px de large au plus, en boucle,
  sans bloc de commentaire ni extension d'application autre que
  ``NETSCAPE2.0`` (donc sans XMP) ;
- les 8 images fixes WebP : 1280 px de large, 250 Ko au plus, sans
  métadonnées.

Écrit un tableau Markdown (le résumé du job) et finit en échec au moindre
écart.
"""

from __future__ import annotations

import argparse
from collections.abc import Mapping, Sequence
from fractions import Fraction
import json
from pathlib import Path
import shutil
import subprocess
import sys
from typing import Any

from PIL import Image

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI.parent))

import images_guide  # noqa: E402
import sequences  # noqa: E402

LARGEUR_GIF_MAX = 800


def ffprobe(chemin: Path) -> dict[str, Any]:
    resultat = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_streams",
            "-show_format",
            "-of",
            "json",
            str(chemin),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    return json.loads(resultat.stdout)


def controler_mp4(
    info: Mapping[str, Any], poids: int, genre: str, montage: Mapping[str, Any]
) -> list[str]:
    """Les écarts d'un MP4 à CA5, d'après la sortie de ffprobe."""
    erreurs = []
    flux = list(info.get("streams", []))
    audio = [f for f in flux if f.get("codec_type") == "audio"]
    video = [f for f in flux if f.get("codec_type") == "video"]
    if audio:
        erreurs.append("piste audio présente")
    if len(flux) != 1 or len(video) != 1:
        erreurs.append(f"{len(flux)} flux ({len(video)} vidéo), un seul attendu")
    if video:
        v = video[0]
        if v.get("codec_name") != "h264":
            erreurs.append(f"codec {v.get('codec_name')}, h264 attendu")
        if v.get("pix_fmt") != "yuv420p":
            erreurs.append(f"format {v.get('pix_fmt')}, yuv420p attendu")
        largeur = int(montage["format"]["largeur"])
        hauteur = int(montage["format"]["hauteur"])
        if (v.get("width"), v.get("height")) != (largeur, hauteur):
            erreurs.append(
                f"{v.get('width')}×{v.get('height')}, {largeur}×{hauteur} attendus"
            )
        ips = v.get("avg_frame_rate") or v.get("r_frame_rate") or "0/1"
        try:
            valeur = float(Fraction(ips))
        except (ValueError, ZeroDivisionError):
            valeur = 0.0
        if abs(valeur - int(montage["format"]["ips"])) > 0.5:
            erreurs.append(f"{ips} i/s, {montage['format']['ips']} attendues")
    duree = float(info.get("format", {}).get("duration", 0.0))
    mini, maxi = montage["durees"][genre]
    if not mini - 0.25 <= duree <= maxi + 0.05:
        erreurs.append(f"durée {duree:.1f} s hors de {mini} à {maxi} s")
    plafond = int(montage["plafonds"][genre])
    if poids > plafond:
        erreurs.append(f"{poids} octets, plafond {plafond}")
    return erreurs


def blocs_gif(donnees: bytes) -> list[tuple[str, bytes]]:
    """Les blocs d'un GIF : (« image », b"") ou (« extension », étiquette + nom).

    Pour une extension d'application, le nom (``NETSCAPE2.0``, ``XMP DataXMP``…)
    suit l'étiquette ``0xFF`` ; pour un commentaire, l'étiquette est ``0xFE``.
    """
    if donnees[:6] not in (b"GIF87a", b"GIF89a"):
        raise ValueError("pas un GIF")
    position = 13
    paquet = donnees[10]
    if paquet & 0x80:
        position += 3 * (2 ** ((paquet & 0x07) + 1))
    blocs: list[tuple[str, bytes]] = []

    def sauter_sous_blocs(i: int) -> int:
        while True:
            taille = donnees[i]
            i += 1
            if taille == 0:
                return i
            i += taille

    while position < len(donnees):
        octet = donnees[position]
        if octet == 0x3B:
            return blocs
        if octet == 0x21:
            etiquette = donnees[position + 1]
            if etiquette == 0xFF:
                taille = donnees[position + 2]
                nom = donnees[position + 3 : position + 3 + taille]
                blocs.append(("extension", bytes([etiquette]) + nom))
                position = sauter_sous_blocs(position + 3 + taille)
            else:
                blocs.append(("extension", bytes([etiquette])))
                position = sauter_sous_blocs(position + 2)
        elif octet == 0x2C:
            paquet_image = donnees[position + 9]
            position += 10
            if paquet_image & 0x80:
                position += 3 * (2 ** ((paquet_image & 0x07) + 1))
            position = sauter_sous_blocs(position + 1)
            blocs.append(("image", b""))
        else:
            raise ValueError(f"bloc inconnu 0x{octet:02x} à {position}")
    raise ValueError("GIF tronqué (pas de fin)")


def controler_gif(donnees: bytes, plafond: int) -> list[str]:
    """Les écarts d'un GIF : poids, largeur, boucle, commentaire, XMP."""
    erreurs = []
    if len(donnees) >= plafond:
        erreurs.append(f"{len(donnees)} octets, moins de {plafond} attendus")
    try:
        blocs = blocs_gif(donnees)
    except (ValueError, IndexError) as erreur:
        return [*erreurs, f"GIF illisible : {erreur}"]
    largeur = int.from_bytes(donnees[6:8], "little")
    if largeur > LARGEUR_GIF_MAX:
        erreurs.append(f"{largeur} px de large, {LARGEUR_GIF_MAX} au plus")
    extensions = [nom for genre, nom in blocs if genre == "extension"]
    if any(nom[:1] == b"\xfe" for nom in extensions):
        erreurs.append("bloc de commentaire présent")
    applications = [nom[1:] for nom in extensions if nom[:1] == b"\xff"]
    autres = [a for a in applications if a != b"NETSCAPE2.0"]
    if autres:
        erreurs.append(f"extensions d'application interdites : {autres}")
    if b"NETSCAPE2.0" not in applications:
        erreurs.append("pas de boucle (NETSCAPE2.0 absent)")
    if not any(genre == "image" for genre, _ in blocs):
        erreurs.append("aucune image")
    return erreurs


def controler_webp(chemin: Path) -> list[str]:
    erreurs = []
    donnees = chemin.read_bytes()
    if len(donnees) > images_guide.TAILLE_MAX:
        erreurs.append(f"{len(donnees)} octets, {images_guide.TAILLE_MAX} au plus")
    interdits = images_guide.BLOCS_METADONNEES.intersection(
        images_guide.blocs_webp(donnees)
    )
    if interdits:
        erreurs.append(f"métadonnées {sorted(interdits)}")
    with Image.open(chemin) as image:
        if image.width != images_guide.LARGEUR_MAX:
            erreurs.append(
                f"{image.width} px de large, {images_guide.LARGEUR_MAX} attendus"
            )
    return erreurs


def attendus(montage: Mapping[str, Any], langue: str) -> dict[str, list[str]]:
    """Les fichiers attendus dans la sortie d'une langue, par genre."""
    mp4 = [f"release/{s.nom}-{langue}.mp4" for s in sequences.sorties(montage)]
    return {
        "mp4": mp4,
        "gif": [f"medias/accroche-{langue}.gif"],
        "webp": [f"medias/clips/{f}-{langue}.webp" for f in montage["clips"]],
    }


def genre_de(nom: str) -> str:
    if nom.startswith("release/presentation"):
        return "presentation"
    if nom.startswith("release/accroche"):
        return "accroche"
    return "clip"


def verifier(
    sortie: Path,
    langue: str,
    montage: Mapping[str, Any],
    sonde=ffprobe,
) -> tuple[list[list[str]], list[str]]:
    """Les lignes du tableau et la liste des écarts."""
    lignes: list[list[str]] = []
    erreurs: list[str] = []
    plan = {}
    chemin_plan = sortie / "montage.json"
    if chemin_plan.is_file():
        plan = json.loads(chemin_plan.read_text(encoding="utf-8")).get("sorties", {})
    crf_par_fichier = {e["fichier"]: e.get("crf", "") for e in plan.values()}
    fichiers = attendus(montage, langue)
    for nom in fichiers["mp4"]:
        chemin = sortie / nom
        if not chemin.is_file():
            erreurs.append(f"{nom} : absent")
            lignes.append([nom, "absent", "", "", "", "non"])
            continue
        info = sonde(chemin)
        poids = chemin.stat().st_size
        ecarts = controler_mp4(info, poids, genre_de(nom), montage)
        erreurs += [f"{nom} : {e}" for e in ecarts]
        duree = float(info.get("format", {}).get("duration", 0.0))
        video = next(
            (f for f in info.get("streams", []) if f.get("codec_type") == "video"), {}
        )
        lignes.append(
            [
                nom,
                f"{duree:.1f} s",
                f"{poids / 1e6:.2f} Mo",
                str(crf_par_fichier.get(nom, "")),
                f"{video.get('width', '?')}×{video.get('height', '?')}",
                "oui" if not ecarts else "non : " + "; ".join(ecarts),
            ]
        )
    for nom in fichiers["gif"]:
        chemin = sortie / nom
        if not chemin.is_file():
            erreurs.append(f"{nom} : absent")
            lignes.append([nom, "absent", "", "", "", "non"])
            continue
        donnees = chemin.read_bytes()
        ecarts = controler_gif(donnees, int(montage["plafonds"]["gif"]))
        erreurs += [f"{nom} : {e}" for e in ecarts]
        largeur = int.from_bytes(donnees[6:8], "little")
        hauteur = int.from_bytes(donnees[8:10], "little")
        lignes.append(
            [
                nom,
                "",
                f"{len(donnees) / 1e6:.2f} Mo",
                "",
                f"{largeur}×{hauteur}",
                "oui" if not ecarts else "non : " + "; ".join(ecarts),
            ]
        )
    for nom in fichiers["webp"]:
        chemin = sortie / nom
        if not chemin.is_file():
            erreurs.append(f"{nom} : absent")
            lignes.append([nom, "absent", "", "", "", "non"])
            continue
        ecarts = controler_webp(chemin)
        erreurs += [f"{nom} : {e}" for e in ecarts]
        with Image.open(chemin) as image:
            dimensions = f"{image.width}×{image.height}"
        lignes.append(
            [
                nom,
                "",
                f"{chemin.stat().st_size / 1e3:.0f} Ko",
                "",
                dimensions,
                "oui" if not ecarts else "non : " + "; ".join(ecarts),
            ]
        )
    return lignes, erreurs


def tableau(
    langue: str, lignes: Sequence[Sequence[str]], avertissements: Sequence[str]
) -> str:
    texte = [
        f"### Vidéos ({langue})",
        "",
        "| Fichier | Durée | Poids | CRF | Dimensions | Conforme |",
        "|---|---|---|---|---|---|",
        *("| " + " | ".join(ligne) + " |" for ligne in lignes),
        "",
    ]
    if avertissements:
        texte += [
            "Avertissements du montage :",
            "",
            *(f"- {a}" for a in avertissements),
            "",
        ]
    return "\n".join(texte)


def main(argv: Sequence[str] | None = None) -> int:
    analyseur = argparse.ArgumentParser(description="Vérifie les sorties vidéo (CA5).")
    analyseur.add_argument("--langue", choices=sequences.LANGUES, required=True)
    analyseur.add_argument("--sortie", type=Path, required=True)
    analyseur.add_argument("--resume", type=Path, help="fichier Markdown complété")
    arguments = analyseur.parse_args(argv)
    if shutil.which("ffprobe") is None:
        print("ffprobe est introuvable.", file=sys.stderr)
        return 2
    montage = sequences.lire_montage()
    lignes, erreurs = verifier(arguments.sortie, arguments.langue, montage)
    avertissements = []
    chemin_plan = arguments.sortie / "montage.json"
    if chemin_plan.is_file():
        avertissements = json.loads(chemin_plan.read_text(encoding="utf-8")).get(
            "avertissements", []
        )
    texte = tableau(arguments.langue, lignes, avertissements)
    print(texte)
    if arguments.resume:
        with arguments.resume.open("a", encoding="utf-8") as fichier:
            fichier.write(texte + "\n")
    if erreurs:
        for erreur in erreurs:
            print(f"Erreur : {erreur}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
