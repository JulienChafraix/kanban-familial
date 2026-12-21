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

Lot P4-c (analyse 7.5) : ``--modes --lot a|b|c|tout`` vérifie les modes
opératoires (``SORTIE`` = la sortie des modes) : MP4 (mêmes règles, durée
prévue par ``modes.toml``), VTT (strict, mêmes temps et textes que le plan),
un sous-titre par étape couvrant l'étape, le bouton noté à la prise, une
capture par étape, l'image fixe, et les fiches PDF des modes enfants. Une
étape montée avec son texte de repli est un avertissement, pas une erreur.

    python3 outils/video/verifier.py --modes --lot c --langue fr --sortie SORTIE/modes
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
sys.path.insert(0, str(ICI))

import etapes  # noqa: E402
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


# ---------------------------------------------------------------------------
# Lot P4-c : les modes opératoires

A4 = (595.28, 841.89)


def controler_vtt(
    contenu: str,
    etapes_plan: Sequence[Mapping[str, Any]],
    textes: Mapping[str, Any],
    duree: float,
) -> list[str]:
    """Le VTT d'un mode : strict, une réplique par étape, temps et textes du plan."""
    try:
        repliques = etapes.lire_vtt(contenu)
    except ValueError as erreur:
        return [f"VTT mal formé : {erreur}"]
    erreurs = []
    if len(repliques) != len(etapes_plan):
        erreurs.append(f"VTT : {len(repliques)} répliques, {len(etapes_plan)} étapes")
    for replique, etape in zip(repliques, etapes_plan, strict=False):
        debut = float(etape["debut"]) + float(etape["legende"][0])
        fin = float(etape["debut"]) + float(etape["legende"][1])
        if (
            abs(replique["debut"] - debut) > 0.0015
            or abs(replique["fin"] - fin) > 0.0015
        ):
            erreurs.append(f"VTT {replique['id']} : temps décalés du plan")
        attendu = etapes.echapper_vtt(
            etapes.avec_numero(textes, int(etape["rang"]), str(etape["texte"]))
        )
        if replique["texte"] != attendu:
            erreurs.append(f"VTT {replique['id']} : texte différent du sous-titre")
        if replique["id"] != f"etape-{etape['rang']}":
            erreurs.append(
                f"VTT {replique['id']} : numéro attendu etape-{etape['rang']}"
            )
    if repliques and repliques[-1]["fin"] > duree + 0.001:
        erreurs.append("VTT : la dernière réplique finit après la vidéo")
    return erreurs


def controler_etapes(
    etapes_plan: Sequence[Mapping[str, Any]],
    boutons: Mapping[str, str],
    pause: float,
) -> list[str]:
    """Un sous-titre par étape, qui la couvre (CA5) ; le bouton noté (CA6)."""
    erreurs = []
    for etape in etapes_plan:
        nom = f"étape {etape['rang']} ({etape.get('id', '?')})"
        if etape.get("legendes") != 1 or not etape.get("legende"):
            erreurs.append(
                f"{nom} : {etape.get('legendes', 0)} sous-titres, un attendu"
            )
            continue
        debut, fin = etape["legende"]
        if debut > 0.001 or abs(fin - (float(etape["duree"]) - pause)) > 0.01:
            erreurs.append(
                f"{nom} : le sous-titre ne couvre pas l'étape ({debut}, {fin})"
            )
        if float(etape["duree"]) < 4 - 1e-6:
            erreurs.append(f"{nom} : {etape['duree']} s, 4 au moins")
        cite = boutons.get(str(etape.get("id")))
        if cite and not etapes.bouton_note_ok(cite, etape.get("bouton")):
            erreurs.append(
                f"{nom} : bouton noté « {etape.get('bouton')} », « {cite} » cité"
            )
    return erreurs


def controler_capture(chemin: Path, largeur_max: int, taille_max: int) -> list[str]:
    erreurs = []
    donnees = chemin.read_bytes()
    if len(donnees) > taille_max:
        erreurs.append(f"{chemin.name} : {len(donnees)} octets, {taille_max} au plus")
    interdits = images_guide.BLOCS_METADONNEES.intersection(
        images_guide.blocs_webp(donnees)
    )
    if interdits:
        erreurs.append(f"{chemin.name} : métadonnées {sorted(interdits)}")
    with Image.open(chemin) as image:
        if image.format != "WEBP":
            erreurs.append(f"{chemin.name} : {image.format}, WebP attendu")
        if image.width > largeur_max:
            erreurs.append(f"{chemin.name} : {image.width} px, {largeur_max} au plus")
    return erreurs


def controler_pdf(donnees: bytes, plafond: int) -> list[str]:
    """Une fiche : en-tête, fin, une seule page, A4, poids (CA11)."""
    import re

    erreurs = []
    if not donnees.startswith(b"%PDF-"):
        erreurs.append("en-tête %PDF- absent")
    if b"%%EOF" not in donnees[-1024:]:
        erreurs.append("fin %%EOF absente")
    pages = re.findall(rb"/Type\s*/Page(?![a-zA-Z])", donnees)
    if len(pages) != 1:
        erreurs.append(f"{len(pages)} pages, une attendue")
    boites = re.findall(
        rb"/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]", donnees
    )
    if not boites:
        erreurs.append("MediaBox absente")
    for boite in boites:
        x0, y0, x1, y1 = (float(v) for v in boite)
        if abs((x1 - x0) - A4[0]) > 2 or abs((y1 - y0) - A4[1]) > 2:
            erreurs.append(f"page de {x1 - x0:.0f}×{y1 - y0:.0f} pt, A4 attendu")
    if len(donnees) > plafond:
        erreurs.append(f"{len(donnees)} octets, {plafond} au plus")
    return erreurs


def verifier_modes(
    sortie: Path, langue: str, lot: str, sonde=ffprobe
) -> tuple[list[list[str]], list[str], list[str]]:
    """Les lignes du tableau, les écarts et les avertissements (replis)."""
    modes = etapes.lire_modes()
    textes = etapes.lire_textes_modes(langue)
    reglages = modes["reglages"]
    montage = sequences.lire_montage()
    lignes: list[list[str]] = []
    erreurs: list[str] = []
    avertissements: list[str] = []
    lots = sorted(modes["lots"]) if lot == "tout" else [lot]
    for nom_lot in lots:
        chemin_plan = sortie / f"montage-modes-{nom_lot}.json"
        plan = (
            json.loads(chemin_plan.read_text(encoding="utf-8"))
            if chemin_plan.is_file()
            else {}
        )
        if not plan:
            erreurs.append(f"{chemin_plan.name} : absent")
        avertissements += plan.get("avertissements", [])
        for mode in modes["lots"][nom_lot]:
            entree = plan.get("modes", {}).get(mode)
            mp4 = sortie / "release" / etapes.nom_video(mode, langue)
            ecarts: list[str] = []
            duree = 0.0
            poids = 0
            if entree is None or not mp4.is_file():
                ecarts.append("absent")
            else:
                prevue = etapes.duree_prevue_mode(modes, mode)
                bornes = {"format": montage["format"], "durees": {"mode": [prevue, prevue + 0.15]},
                          "plafonds": {"mode": int(reglages["plafond"])}}  # fmt: skip
                info = sonde(mp4)
                poids = mp4.stat().st_size
                duree = float(info.get("format", {}).get("duration", 0.0))
                ecarts += controler_mp4(info, poids, "mode", bornes)
                mini, maxi = reglages["duree"]
                if mode == modes["lots"]["a"][0]:
                    maxi = reglages["duree_premier_reglage"]
                if not mini <= prevue <= maxi:
                    ecarts.append(f"durée prévue {prevue} s hors de {mini} à {maxi} s")
                vtt = sortie / "release" / etapes.nom_vtt(mode, langue)
                if not vtt.is_file():
                    ecarts.append(f"{vtt.name} absent")
                else:
                    ecarts += controler_vtt(
                        vtt.read_text(encoding="utf-8"), entree["etapes"], textes, duree
                    )
                ecarts += controler_etapes(
                    entree["etapes"],
                    etapes.boutons_attendus(modes, textes, mode),
                    float(reglages["pause_legende"]),
                )
                for etape in entree["etapes"]:
                    if etape.get("repli"):
                        avertissements.append(
                            f"{mode} / étape {etape['rang']} : texte de repli (notification non filmée)"
                        )
            capture = reglages["capture"]
            for rang in range(1, len(modes["modes"][mode]["etapes"]) + 1):
                chemin = (sortie / "medias" / "modes-operatoires" / "images" / mode
                          / etapes.nom_capture(rang, langue))  # fmt: skip
                if not chemin.is_file():
                    ecarts.append(f"capture {chemin.name} absente")
                else:
                    ecarts += controler_capture(
                        chemin, int(capture["largeur_max"]), int(capture["taille_max"])
                    )
            affiche = (
                sortie / "medias" / "media" / "modes" / etapes.nom_affiche(mode, langue)
            )
            if not affiche.is_file():
                ecarts.append(f"image fixe {affiche.name} absente")
            else:
                ecarts += [f"{affiche.name} : {e}" for e in controler_webp(affiche)]
            if etapes.enfants(modes, mode):
                pdf = (
                    sortie
                    / "medias"
                    / "modes-operatoires"
                    / "fiches"
                    / etapes.nom_fiche(mode, langue)
                )
                if not pdf.is_file():
                    ecarts.append(f"fiche {pdf.name} absente")
                else:
                    ecarts += [
                        f"{pdf.name} : {e}"
                        for e in controler_pdf(
                            pdf.read_bytes(), int(reglages["fiche"]["taille_max"])
                        )
                    ]
            erreurs += [f"{mode} : {e}" for e in ecarts]
            lignes.append(
                [
                    etapes.nom_video(mode, langue),
                    f"{duree:.1f} s" if duree else "",
                    f"{poids / 1e6:.2f} Mo" if poids else "",
                    str(entree.get("crf", "")) if entree else "",
                    str(len(modes["modes"][mode]["etapes"])),
                    "oui" if not ecarts else "non : " + "; ".join(ecarts),
                ]
            )
    return lignes, erreurs, avertissements


def tableau_modes(
    langue: str,
    lot: str,
    lignes: Sequence[Sequence[str]],
    avertissements: Sequence[str],
) -> str:
    texte = [
        f"### Modes opératoires ({langue}, lot {lot})",
        "",
        "| Fichier | Durée | Poids | CRF | Étapes | Conforme |",
        "|---|---|---|---|---|---|",
        *("| " + " | ".join(ligne) + " |" for ligne in lignes),
        "",
    ]
    if avertissements:
        texte += [
            "Avertissements (replis compris) :",
            "",
            *(f"- {a}" for a in avertissements),
            "",
        ]
    return "\n".join(texte)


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
    analyseur.add_argument(
        "--modes", action="store_true", help="les modes opératoires (P4-c)"
    )
    analyseur.add_argument(
        "--lot", default="tout", help="avec --modes : a, b, c, d ou tout"
    )
    arguments = analyseur.parse_args(argv)
    if shutil.which("ffprobe") is None:
        print("ffprobe est introuvable.", file=sys.stderr)
        return 2
    if arguments.modes:
        lignes, erreurs, avertissements = verifier_modes(
            arguments.sortie, arguments.langue, arguments.lot
        )
        texte = tableau_modes(arguments.langue, arguments.lot, lignes, avertissements)
        print(texte)
        if arguments.resume:
            with arguments.resume.open("a", encoding="utf-8") as fichier:
                fichier.write(texte + "\n")
        for erreur in erreurs:
            print(f"Erreur : {erreur}", file=sys.stderr)
        return 1 if erreurs else 0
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
