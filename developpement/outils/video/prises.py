"""Normalisation des prises vidéo (lot P4-b, analyse 4.1 et 5.1).

Une prise (``developpement/e2e/videos/outils/prise.ts``) laisse, pour
chaque écran, des JPEG (``000001.jpg``…) et un ``index.json`` : heure de
``start()`` (``debut``), heure de ``stop()`` (``fin``) et heure de chaque
image (``images[{f, t}]``), en millisecondes depuis l'époque Unix. Le
screencast n'envoie une image que quand la page se redessine : les images
arrivent à intervalles variables.

La normalisation en tire, pour chaque écran, une vidéo intermédiaire à
30 images par seconde constantes (libx264, CRF 12, ``veryfast``) :

- une liste ``ffconcat`` où chaque image dure jusqu'à la suivante ; la
  première couvre depuis ``debut``, la dernière jusqu'à ``fin`` ;
- le temps 0 de la vidéo est donc ``debut`` : ``prise.json`` le garde, avec
  les repères, pour aligner les écrans entre eux (sequences.py).

Une prise dont les images sont plus petites que prévu est refusée (CA2).

Complément du 11/12/2026 : un écran peut aussi être une **vidéo** déjà
enregistrée (le téléphone Android, filmé par ``adb shell screenrecord``,
``e2e/videos/android/``). Son ``index.json`` porte alors ``video`` (le nom
du MP4, à côté), ``debut`` (l'heure de sa première image, horloge de Node)
et ``fin``, sans ``images`` ; la normalisation la ramène à 30 images par
seconde constantes et à la durée ``fin − debut`` (dernière image tenue).

L'heure ``debut`` annoncée par screenrecord n'est qu'approchée (sa sortie
arrive en retard). Le film porte donc des **repères visibles** : l'heure de
la barre d'état change à des instants datés par Node (``marques``), dans une
zone connue (``zone_marques``). ``recaler`` retrouve les images où cette
zone change et en tire l'heure exacte de la première image, et la dérive
éventuelle de l'horloge du film (``echelle``).
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass, replace
import json
from pathlib import Path
import re
import shutil
import subprocess

from PIL import Image

NOM_INDEX = "index.json"
NOM_PRISE = "prise.json"
NOM_REPERES = "reperes.json"
NOM_NOTIFICATION = "notification.json"


class ErreurPrise(Exception):
    """Une prise inutilisable (index absent, images trop petites…)."""


@dataclass(frozen=True)
class ImagePrise:
    """Une image reçue : nom du fichier et heure (ms)."""

    fichier: str
    t: float


@dataclass(frozen=True)
class Index:
    """L'index d'un écran de prise."""

    ecran: str
    largeur: int
    hauteur: int
    debut: float
    fin: float
    images: tuple[ImagePrise, ...]


def lire_index(dossier: Path) -> Index:
    """Lit et contrôle ``index.json`` (au moins une image, heures cohérentes)."""
    chemin = dossier / NOM_INDEX
    if not chemin.is_file():
        raise ErreurPrise(f"{chemin} : index absent")
    donnees = json.loads(chemin.read_text(encoding="utf-8"))
    images = tuple(
        sorted(
            (ImagePrise(str(i["f"]), float(i["t"])) for i in donnees.get("images", [])),
            key=lambda i: i.t,
        )
    )
    if not images:
        raise ErreurPrise(f"{dossier.name} : aucune image reçue")
    debut = float(donnees["debut"])
    fin = max(float(donnees["fin"]), images[-1].t)
    return Index(
        ecran=str(donnees.get("ecran", dossier.name)),
        largeur=int(donnees["largeur"]),
        hauteur=int(donnees["hauteur"]),
        debut=min(debut, images[0].t),
        fin=fin,
        images=images,
    )


def durees(index: Index) -> list[tuple[str, float]]:
    """(fichier, durée en secondes) de chaque image : jusqu'à la suivante.

    La première couvre depuis ``debut`` (elle est tenue jusqu'à la
    deuxième) ; la dernière dure jusqu'à ``fin``. Aucune durée n'est
    négative.
    """
    images = index.images
    resultat = []
    for rang, image in enumerate(images):
        suivante = images[rang + 1].t if rang + 1 < len(images) else index.fin
        resultat.append((image.fichier, max(0.0, (suivante - image.t) / 1000)))
    # La première image couvre aussi le temps entre start() et son arrivée.
    premier, duree = resultat[0]
    resultat[0] = (premier, duree + max(0.0, (images[0].t - index.debut) / 1000))
    return resultat


def liste_ffconcat(index: Index) -> str:
    """La liste ``ffconcat`` des images, avec leurs durées.

    Le démultiplexeur concat ignore la durée de la dernière entrée : elle est
    donc répétée à la fin, comme le conseille la documentation de ffmpeg.
    """
    lignes = ["ffconcat version 1.0"]
    for fichier, duree in durees(index):
        lignes += [f"file '{fichier}'", f"duration {duree:.6f}"]
    lignes.append(f"file '{index.images[-1].fichier}'")
    return "\n".join(lignes) + "\n"


# Au-delà de cette part d'images trop petites, la prise est refusée.
PART_PETITES_MAX = 0.1


def taille(dossier: Path, image: ImagePrise) -> tuple[int, int]:
    with Image.open(dossier / image.fichier) as ouverte:
        return ouverte.size


def sans_petites_images(index: Index, dossier: Path) -> tuple[Index, list[str]]:
    """Écarte quelques images plus petites que prévu (avant que la taille ne prenne).

    Le screencast envoie parfois ses toutes premières images à la taille par
    défaut. Au-delà de ``PART_PETITES_MAX``, la prise est refusée (CA2).
    """
    petites = [
        i
        for i in index.images
        if (t := taille(dossier, i))[0] < index.largeur or t[1] < index.hauteur
    ]
    if not petites:
        return index, []
    nom = f"{dossier.parent.name}/{dossier.name}"
    largeur, hauteur = taille(dossier, petites[0])
    if len(petites) > PART_PETITES_MAX * len(index.images):
        raise ErreurPrise(
            f"{nom} : {len(petites)} images de {largeur}×{hauteur} sur "
            f"{len(index.images)}, {index.largeur}×{index.hauteur} attendues "
            "(screencast verrouillé à une taille plus petite ?)"
        )
    gardees = tuple(i for i in index.images if i not in petites)
    alerte = f"{nom} : {len(petites)} images de {largeur}×{hauteur} écartées"
    return replace(index, images=gardees), [alerte]


def verifier_dimensions(index: Index, dossier: Path) -> tuple[int, int]:
    """Refuse des images plus petites que la définition attendue (CA2)."""
    largeur, hauteur = taille(dossier, index.images[0])
    if largeur < index.largeur or hauteur < index.hauteur:
        raise ErreurPrise(
            f"{dossier.parent.name}/{dossier.name} : images de {largeur}×{hauteur}, "
            f"{index.largeur}×{index.hauteur} attendues (screencast verrouillé à une "
            "taille plus petite ?)"
        )
    return largeur, hauteur


def commande_normaliser(liste: Path, sortie: Path, ips: int = 30) -> list[str]:
    """La commande ffmpeg qui tire la vidéo intermédiaire de la liste."""
    return [
        "ffmpeg",
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        str(liste),
        "-vf",
        f"fps={ips},format=yuv420p",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "12",
        "-an",
        str(sortie),
    ]


def commande_normaliser_video(
    source: Path,
    sortie: Path,
    largeur: int,
    hauteur: int,
    duree: float,
    ips: int = 30,
    echelle: float = 1.0,
) -> list[str]:
    """La commande ffmpeg d'un écran filmé en vidéo (images à intervalles variables).

    Le temps 0 est la première image ; la dernière est tenue jusqu'à
    ``duree`` secondes, comme celle d'un écran en JPEG l'est jusqu'à ``fin``.
    ``echelle`` (durée réelle / durée du film, voir ``recaler``) corrige la
    dérive de l'horloge du film.
    """
    temps = "PTS-STARTPTS" if echelle == 1.0 else f"(PTS-STARTPTS)*{echelle:.6f}"
    filtre = (
        f"setpts={temps},fps={ips},"
        f"scale={largeur}:{hauteur}:flags=lanczos,setsar=1,"
        f"tpad=stop_mode=clone:stop_duration={duree:.3f},format=yuv420p"
    )
    return [
        "ffmpeg",
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-i",
        str(source),
        "-vf",
        filtre,
        "-t",
        f"{duree:.3f}",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "12",
        "-an",
        str(sortie),
    ]


def dimensions_video(chemin: Path) -> tuple[int, int]:
    """Largeur et hauteur de la première piste vidéo (ffprobe)."""
    sortie = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-select_streams",
            "v:0",
            "-show_entries",
            "stream=width,height",
            "-of",
            "csv=p=0:s=x",
            str(chemin),
        ],
        check=True,
        capture_output=True,
        text=True,
    ).stdout.strip()
    largeur, hauteur = sortie.split("x")[:2]
    return int(largeur), int(hauteur)


# Les repères visibles d'un écran filmé (l'heure de la barre d'état qui
# change) : un pixel compte s'il change de plus de SEUIL_PIXEL niveaux de
# gris, la zone change si PIXELS_MIN pixels au moins changent (un chiffre de
# l'horloge en change plusieurs dizaines ; le bruit d'encodage, aucun).
SEUIL_PIXEL = 64
PIXELS_MIN = 12
# Écart permis entre l'instant attendu d'un repère et l'image qui change (s) :
# le premier avec l'heure annoncée par screenrecord, le second une fois le
# premier trouvé.
TOLERANCE_PREMIER = 3.0
TOLERANCE_SECOND = 1.0
# Au-delà, la dérive mesurée est tenue pour une erreur et ignorée.
DERIVE_MAX = 0.05


@dataclass(frozen=True)
class Recalage:
    """L'heure (ms) de la première image du film et sa dérive."""

    debut: float
    echelle: float = 1.0
    alerte: str | None = None


def changements(
    images: Sequence[bytes],
    temps: Sequence[float],
    seuil: int = SEUIL_PIXEL,
    pixels_min: int = PIXELS_MIN,
) -> list[float]:
    """Les instants (s) des images où la zone diffère de l'image d'avant."""
    resultat = []
    for rang in range(1, min(len(images), len(temps))):
        avant, apres = images[rang - 1], images[rang]
        changes = sum(
            1 for a, b in zip(avant, apres, strict=False) if abs(a - b) > seuil
        )
        if changes >= pixels_min:
            resultat.append(temps[rang])
    return resultat


def recaler(
    marques: Sequence[float], instants: Sequence[float], debut_approche: float
) -> Recalage:
    """L'heure de la première image, d'après les repères visibles.

    ``marques`` : les heures (ms, Node) où l'horloge a changé ; ``instants`` :
    les instants (s, depuis la première image) où la zone change dans le film ;
    ``debut_approche`` : l'heure annoncée par screenrecord. Chaque marque est
    appariée au changement le plus proche de l'instant attendu. Avec deux
    marques, le rapport des écarts donne la dérive (``echelle``).
    """

    def proche(attendu: float, tolerance: float) -> float | None:
        candidats = [i for i in instants if abs(i - attendu) <= tolerance]
        return min(candidats, key=lambda i: abs(i - attendu)) if candidats else None

    if not marques:
        return Recalage(debut_approche)
    premier = proche((marques[0] - debut_approche) / 1000, TOLERANCE_PREMIER)
    if premier is None:
        return Recalage(
            debut_approche,
            alerte="repère visible introuvable : heure de début annoncée par screenrecord",
        )
    debut = marques[0] - premier * 1000
    if len(marques) < 2:
        return Recalage(debut)
    second = proche((marques[1] - debut) / 1000, TOLERANCE_SECOND)
    if second is None or second <= premier:
        return Recalage(
            debut, alerte="second repère visible introuvable : dérive non corrigée"
        )
    echelle = (marques[1] - marques[0]) / 1000 / (second - premier)
    if abs(echelle - 1) > DERIVE_MAX:
        return Recalage(
            debut, alerte=f"dérive invraisemblable ({echelle:.4f}), ignorée"
        )
    return Recalage(marques[0] - premier * echelle * 1000, echelle)


def images_de_la_zone(
    source: Path, zone: dict[str, int]
) -> tuple[list[bytes], list[float]]:
    """Les images (niveaux de gris) de la zone, et leurs instants (s, depuis la première)."""
    largeur, hauteur = int(zone["largeur"]), int(zone["hauteur"])
    resultat = subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-nostats",
            "-loglevel",
            "info",
            "-i",
            str(source),
            "-vf",
            f"crop={largeur}:{hauteur}:{int(zone['x'])}:{int(zone['y'])},"
            "format=gray,showinfo",
            "-fps_mode",
            "passthrough",
            "-f",
            "rawvideo",
            "-",
        ],
        check=True,
        capture_output=True,
    )
    temps = [
        float(t)
        for t in re.findall(
            r"\bpts_time:\s*(-?[\d.]+)", resultat.stderr.decode("utf-8", "replace")
        )
    ]
    taille_image = largeur * hauteur
    donnees = resultat.stdout
    images = [
        donnees[i : i + taille_image]
        for i in range(0, len(donnees) - taille_image + 1, taille_image)
    ]
    if temps:
        temps = [t - temps[0] for t in temps]
    return images, temps


def normaliser_video(
    sous: Path, dossier: Path, avertissements: list[str] | None = None
) -> dict:
    """Normalise un écran filmé en vidéo (``index.json`` avec ``video``)."""
    donnees = json.loads((sous / NOM_INDEX).read_text(encoding="utf-8"))
    source = sous / str(donnees["video"])
    if not source.is_file():
        raise ErreurPrise(f"{dossier.name}/{sous.name} : vidéo absente")
    largeur, hauteur = int(donnees["largeur"]), int(donnees["hauteur"])
    reelle = dimensions_video(source)
    # Le même rapport largeur/hauteur, à 2 % près : pas de déformation.
    if abs(reelle[0] / reelle[1] - largeur / hauteur) > 0.02 * largeur / hauteur:
        raise ErreurPrise(
            f"{dossier.name}/{sous.name} : vidéo de {reelle[0]}×{reelle[1]}, "
            f"{largeur}×{hauteur} attendues"
        )
    annonce, fin = float(donnees["debut"]), float(donnees["fin"])
    recalage = Recalage(annonce)
    marques = [float(m) for m in donnees.get("marques", [])]
    if marques and "zone_marques" in donnees:
        images, temps = images_de_la_zone(source, donnees["zone_marques"])
        recalage = recaler(marques, changements(images, temps), annonce)
        if recalage.alerte and avertissements is not None:
            avertissements.append(f"{dossier.name}/{sous.name} : {recalage.alerte}")
    debut = recalage.debut
    duree = max(0.1, (fin - debut) / 1000)
    video = dossier / f"{sous.name}.mp4"
    subprocess.run(
        commande_normaliser_video(
            source, video, largeur, hauteur, duree, echelle=recalage.echelle
        ),
        check=True,
    )
    return {
        "fichier": video.name,
        "debut": debut,
        "fin": fin,
        "duree": duree,
        "largeur": largeur,
        "hauteur": hauteur,
        "source": str(donnees.get("source", "video")),
        # Diagnostic : l'écart entre l'heure annoncée et l'heure recalée (ms),
        # et la dérive appliquée.
        "recalage": round(debut - annonce, 1),
        "echelle": round(recalage.echelle, 6),
    }


def normaliser_prise(
    dossier: Path,
    *,
    effacer_jpeg: bool = False,
    avertissements: list[str] | None = None,
) -> dict:
    """Normalise chaque écran d'une prise et écrit ``prise.json``."""
    if avertissements is None:
        avertissements = []
    ecrans: dict[str, dict] = {}
    for sous in sorted(p for p in dossier.iterdir() if p.is_dir()):
        if not (sous / NOM_INDEX).is_file():
            continue
        if "video" in json.loads((sous / NOM_INDEX).read_text(encoding="utf-8")):
            ecrans[sous.name] = normaliser_video(sous, dossier, avertissements)
            if effacer_jpeg:
                shutil.rmtree(sous)
            continue
        index, alertes = sans_petites_images(lire_index(sous), sous)
        avertissements += alertes
        largeur, hauteur = verifier_dimensions(index, sous)
        liste = sous / "liste.ffconcat"
        liste.write_text(liste_ffconcat(index), encoding="utf-8")
        video = dossier / f"{sous.name}.mp4"
        subprocess.run(commande_normaliser(liste, video), check=True)
        ecrans[sous.name] = {
            "fichier": video.name,
            "debut": index.debut,
            "fin": index.fin,
            "duree": (index.fin - index.debut) / 1000,
            "largeur": largeur,
            "hauteur": hauteur,
            "images": len(index.images),
        }
        if effacer_jpeg:
            shutil.rmtree(sous)
    if not ecrans:
        raise ErreurPrise(f"{dossier.name} : aucun écran")
    reperes_chemin = dossier / NOM_REPERES
    reperes = (
        json.loads(reperes_chemin.read_text(encoding="utf-8"))
        if reperes_chemin.is_file()
        else {}
    )
    prise = {"nom": dossier.name, "ecrans": ecrans, "reperes": reperes}
    (dossier / NOM_PRISE).write_text(
        json.dumps(prise, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    return prise


def normaliser(racine: Path, *, effacer_jpeg: bool = False) -> list[str]:
    """Normalise toutes les prises d'un dossier ; renvoie les avertissements."""
    avertissements = []
    for dossier in sorted(p for p in racine.iterdir() if p.is_dir()):
        if (dossier / NOM_PRISE).is_file() and not any(
            (s / NOM_INDEX).is_file() for s in dossier.iterdir() if s.is_dir()
        ):
            continue  # déjà normalisée (prises téléchargées de la CI)
        try:
            normaliser_prise(
                dossier, effacer_jpeg=effacer_jpeg, avertissements=avertissements
            )
        except ErreurPrise as erreur:
            if "images de" in str(erreur):
                raise
            avertissements.append(str(erreur))
    return avertissements


def lire_prises(racine: Path, noms: Sequence[str] | None = None) -> dict[str, dict]:
    """Les ``prise.json`` des prises normalisées, par nom."""
    resultat = {}
    for chemin in sorted(racine.glob(f"*/{NOM_PRISE}")):
        prise = json.loads(chemin.read_text(encoding="utf-8"))
        prise["dossier"] = str(chemin.parent)
        notification = chemin.parent / NOM_NOTIFICATION
        if notification.is_file():
            prise["notification"] = json.loads(notification.read_text(encoding="utf-8"))
        resultat[chemin.parent.name] = prise
    if noms is not None:
        resultat = {n: p for n, p in resultat.items() if n in noms}
    return resultat
