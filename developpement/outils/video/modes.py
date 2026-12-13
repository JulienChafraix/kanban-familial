"""Les modes opératoires : montage, captures, images fixes, fiches, pages
(lot P4-c, analyse 7.4).

Usage :

    python3 outils/video/modes.py tout --langue fr --lot c --prises PRISES --sortie SORTIE
    python3 outils/video/modes.py pages            # docs/modes-operatoires/

Sous-commandes :
- ``assembler`` : normalise les prises du lot, puis un MP4 et un VTT par mode
  (``SORTIE/release/``), avec l'échelle de CRF ; le plan va dans
  ``SORTIE/montage-modes-<lot>.json`` ;
- ``captures`` : une image par étape, tirée de la vidéo normalisée de la
  prise (``SORTIE/medias/modes-operatoires/images/<id>/``), et les JPEG des
  fiches (``SORTIE/travail/fiches/``) ;
- ``affiches`` : l'image fixe de chaque mode (``SORTIE/medias/media/modes/``) ;
- ``fiches`` : les pages HTML des fiches des modes enfants
  (``SORTIE/travail/fiches/``), que ``e2e/videos/modes/pdf.ts`` imprime ;
- ``tout`` : les quatre à la suite ;
- ``pages`` : les pages de ``docs/modes-operatoires/`` (sans médias ni
  ffmpeg) ; ``--verifier`` dit seulement si elles sont à jour.
"""

from __future__ import annotations

import argparse
from collections.abc import Mapping, Sequence
import json
from pathlib import Path
import shutil
import sys
from typing import Any

from PIL import Image

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI.parent))
sys.path.insert(0, str(ICI))

import etapes  # noqa: E402
import habillage  # noqa: E402
import images_guide  # noqa: E402
import montage as montage_mod  # noqa: E402
import prises as prises_mod  # noqa: E402
import sequences  # noqa: E402

NOM_ETAPES = "etapes.json"


def nom_plan(lot: str) -> str:
    return f"montage-modes-{lot}.json"


# La carte du texte réel (habillage.carte_notification) : 378 px et son
# ombre, 20 px de chaque côté.
LARGEUR_CARTE_NOTIFICATION = 378 + 2 * habillage.MARGE_CARTE


def place_notification(disposition: str, montage: Mapping[str, Any]) -> tuple[int, int]:
    """Le coin de la carte du texte réel : sur le téléphone (côte à côte,
    comme P4-b), ou dans le coin haut droit de l'ordinateur seul, sans
    déborder de son cadre (relecture : en P8, elle en sortait à droite)."""
    mise_en_page = montage["mise_en_page"]
    place = mise_en_page["notification"]
    if disposition != "seul":
        return int(place["x"]), int(place["y"])
    ecran = habillage.rectangles("seul", mise_en_page)["seul"]
    x = ecran.x + ecran.largeur - LARGEUR_CARTE_NOTIFICATION - 12
    return x, int(place["y"])


def lots_demandes(modes: Mapping[str, Any], lot: str) -> list[str]:
    return sorted(modes["lots"]) if lot == "tout" else [lot]


class AtelierModes(montage_mod.Atelier):
    """L'atelier de P4-b, qui connaît aussi les textes des modes (« mo.… »)."""

    def __init__(self, sortie: Path, langue: str, montage: Mapping[str, Any]):
        super().__init__(sortie, langue, montage)
        self.textes_modes = etapes.lire_textes_modes(langue)
        self.textes = {**self.textes, etapes.ESPACE: etapes.a_plat(self.textes_modes)}
        self.forme_etape = str(self.textes_modes["commun"]["etape"])


def lire_plan(sortie: Path, lot: str) -> dict[str, Any]:
    return json.loads((sortie / nom_plan(lot)).read_text(encoding="utf-8"))


def ecrire_plan(sortie: Path, lot: str, plan: Mapping[str, Any]) -> None:
    (sortie / nom_plan(lot)).write_text(
        json.dumps(plan, indent=2, ensure_ascii=False), encoding="utf-8"
    )


def lire_etapes_notees(prise: Mapping[str, Any]) -> dict[str, Any]:
    chemin = Path(str(prise.get("dossier", ""))) / NOM_ETAPES
    if not chemin.is_file():
        return {}
    return json.loads(chemin.read_text(encoding="utf-8"))


def replis_de(
    modes: Mapping[str, Any], mode: str, prise: Mapping[str, Any]
) -> list[str]:
    """Les étapes de notification montées avec leur texte de repli."""
    if prise.get("notification", {}).get("filmee"):
        return []
    return [e["id"] for e in modes["modes"][mode]["etapes"] if e.get("repli")]


# ---------------------------------------------------------------------------
# assembler


def assembler(
    langue: str,
    lot: str,
    dossier: Path,
    sortie: Path,
    tolerant: bool = False,
) -> dict[str, Any]:
    modes = etapes.lire_modes()
    textes = etapes.lire_textes_modes(langue)
    montage = sequences.lire_montage()
    reglages = modes["reglages"]
    prises = prises_mod.lire_prises(dossier, modes["lots"][lot])
    atelier = AtelierModes(sortie, langue, montage)
    release = sortie / "release"
    release.mkdir(parents=True, exist_ok=True)
    plan: dict[str, Any] = {"langue": langue, "lot": lot, "modes": {}}
    avertissements: list[str] = []
    for mode in modes["lots"][lot]:
        prise = prises.get(mode)
        if prise is None:
            avertissements.append(f"prise « {mode} » absente")
            if not tolerant:
                raise sequences.ErreurMontage(f"prise « {mode} » absente")
            continue
        replis = replis_de(modes, mode, prise)
        segments = etapes.plan_mode(
            modes, textes, mode, prises, montage, langue, replis
        )
        recue = bool(prise.get("notification", {}).get("recue"))
        for segment in segments:
            legende = segment.legendes[0] if segment.legendes else None
            if legende and legende.cle.endswith(".repli") and recue:
                # Repli de P4-b : la carte du texte réel, sur le téléphone ou
                # en haut à droite de l'ordinateur.
                x, y = place_notification(segment.disposition, montage)
                segment.notification = sequences.Incrustation(
                    0.3, segment.duree - 0.2, x, y
                )
        travail = atelier.dossier / mode
        travail.mkdir(parents=True, exist_ok=True)
        lignes = ["ffconcat version 1.0"]
        for segment in segments:
            chemin = travail / f"{segment.nom}.mp4"
            montage_mod.rendre_segment(atelier, segment, prises, chemin, tolerant)
            lignes.append(f"file '{chemin.as_posix()}'")
            avertissements += [f"{mode} / {a}" for a in segment.avertissements]
        duree = sum(s.duree for s in segments)
        liste = travail / "liste.ffconcat"
        liste.write_text("\n".join(lignes) + "\n", encoding="utf-8")
        fichier = release / etapes.nom_video(mode, langue)
        plafond = int(reglages["plafond"])
        echelle = list(montage["encodage"]["crf"])
        crf = echelle[0]
        while True:
            montage_mod.executer(
                sequences.commande_assembler(
                    str(liste), str(fichier), crf, montage, duree
                )
            )
            poids = fichier.stat().st_size
            if poids <= plafond:
                break
            suivant = sequences.palier_suivant(echelle, crf)
            if suivant is None:
                raise sequences.ErreurMontage(
                    f"{fichier.name} : {poids} octets en CRF {crf}, au-delà de {plafond}"
                )
            crf = suivant
        resume = etapes.etapes_du_plan(segments)
        notees = lire_etapes_notees(prise)
        for etape, definition in zip(
            resume, modes["modes"][mode]["etapes"], strict=True
        ):
            note = notees.get(definition["id"], {})
            etape["id"] = definition["id"]
            etape["bouton"] = note.get("bouton")
            etape["capture"] = note.get("capture")
            segment = next(
                s
                for s in segments
                if s.prise and s.legendes and s.legendes[0].etape == etape["rang"]
            )
            etape["vitesse"] = segment.vitesse
            etape["gel"] = round(max((c.gel for c in segment.coupes), default=0.0), 2)
        vtt = release / etapes.nom_vtt(mode, langue)
        vtt.write_text(etapes.vtt(resume, textes), encoding="utf-8")
        plan["modes"][mode] = {
            "fichier": f"release/{fichier.name}",
            "vtt": f"release/{vtt.name}",
            "duree": round(duree, 3),
            "crf": crf,
            "poids": poids,
            "replis": replis,
            "notification": prise.get("notification", {}),
            "etapes": resume,
        }
        print(f"{fichier.name} : {duree:.1f} s, {poids / 1e6:.2f} Mo, CRF {crf}")
    plan["avertissements"] = avertissements
    ecrire_plan(sortie, lot, plan)
    return plan


# ---------------------------------------------------------------------------
# captures


def captures_manquantes(
    entree: Mapping[str, Any], prise: Mapping[str, Any]
) -> list[str]:
    """Les étapes d'un mode dont l'image ne peut pas être tirée de la prise."""
    manquantes = []
    for etape in entree["etapes"]:
        capture = etape.get("capture")
        if not capture:
            manquantes.append(f"{etape['id']} : aucune capture notée")
        elif capture["ecran"] not in prise["ecrans"]:
            manquantes.append(
                f"{etape['id']} : écran {capture['ecran']} absent de la prise"
            )
    return manquantes


def captures(
    langue: str, lot: str, dossier: Path, sortie: Path, tolerant: bool = False
) -> list[dict[str, Any]]:
    """Une image par étape, tirée de la prise ; et les JPEG des fiches.

    ``tolerant`` (une prise a échoué) : un mode incomplet est sauté, avec un
    avertissement, pour que les autres aient leurs images.
    """
    modes = etapes.lire_modes()
    reglages = modes["reglages"]["capture"]
    fiche = modes["reglages"]["fiche"]
    prises = prises_mod.lire_prises(dossier, modes["lots"][lot])
    plan = lire_plan(sortie, lot)
    travail = sortie / "travail" / "captures"
    travail.mkdir(parents=True, exist_ok=True)
    resultat = []
    for mode in modes["lots"][lot]:
        if mode not in prises or mode not in plan["modes"]:
            continue
        prise = prises[mode]
        manquantes = captures_manquantes(plan["modes"][mode], prise)
        if manquantes:
            message = f"{mode} / {manquantes[0]}"
            if not tolerant:
                raise sequences.ErreurMontage(message)
            print(
                f"Avertissement : {message} ; images du mode sautées", file=sys.stderr
            )
            continue
        for etape in plan["modes"][mode]["etapes"]:
            capture = etape["capture"]
            ecran = prise["ecrans"][capture["ecran"]]
            dimensions = (int(ecran["largeur"]), int(ecran["hauteur"]))
            x, y, largeur, hauteur = etapes.cadre_capture(
                capture,
                dimensions,
                int(reglages["marge"]),
                (int(reglages["largeur_min"]), int(reglages["hauteur_min"])),
            )
            temps = max(0.0, (float(capture["t"]) - float(ecran["debut"])) / 1000)
            temps = min(temps, max(0.0, float(ecran["duree"]) - 0.05))
            png = travail / f"{mode}-{etape['rang']:02d}-{langue}.png"
            source = Path(str(prise["dossier"])) / str(ecran["fichier"])
            montage_mod.executer(
                [
                    "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
                    "-ss", f"{temps:.3f}", "-i", str(source),
                    "-frames:v", "1",
                    "-vf", f"crop={largeur}:{hauteur}:{x}:{y}",
                    str(png),
                ]
            )  # fmt: skip
            destination = (
                sortie / "medias" / "modes-operatoires" / "images" / mode
                / etapes.nom_capture(int(etape["rang"]), langue)
            )  # fmt: skip
            converti = images_guide.convertir(
                png,
                destination,
                int(reglages["largeur_max"]),
                int(reglages["taille_max"]),
            )
            resultat.append(
                {"mode": mode, "etape": etape["rang"], "poids": converti.octets,
                 "largeur": converti.largeur, "hauteur": converti.hauteur}
            )  # fmt: skip
            if etapes.enfants(modes, mode):
                jpeg = (
                    sortie
                    / "travail"
                    / "fiches"
                    / f"{mode}-{langue}"
                    / f"etape-{etape['rang']:02d}.jpg"
                )
                jpeg.parent.mkdir(parents=True, exist_ok=True)
                with Image.open(png) as image:
                    image = image.convert("RGB")
                    if image.width > int(fiche["largeur_max"]):
                        image = image.resize(
                            (int(fiche["largeur_max"]),
                             round(image.height * int(fiche["largeur_max"]) / image.width)),
                            Image.Resampling.LANCZOS,
                        )  # fmt: skip
                    image.save(
                        jpeg, "JPEG", quality=int(fiche["qualite"]), optimize=True
                    )
    plan["captures"] = resultat
    ecrire_plan(sortie, lot, plan)
    return resultat


# ---------------------------------------------------------------------------
# affiches et fiches


def temps_affiche(
    modes: Mapping[str, Any], mode: str, entree: Mapping[str, Any]
) -> float:
    affiche = modes["modes"][mode]["affiche"]
    etape = entree["etapes"][int(affiche["etape"]) - 1]
    decalage = min(float(affiche.get("decalage", 1.0)), float(etape["duree"]) - 0.2)
    return round(float(etape["debut"]) + max(0.2, decalage), 3)


def affiches(langue: str, lot: str, sortie: Path) -> list[dict[str, Any]]:
    modes = etapes.lire_modes()
    plan = lire_plan(sortie, lot)
    travail = sortie / "travail" / "affiches"
    travail.mkdir(parents=True, exist_ok=True)
    resultat = []
    for mode, entree in plan["modes"].items():
        image = travail / f"{mode}-image.png"
        montage_mod.executer(
            sequences.commande_image(
                str(sortie / entree["fichier"]),
                temps_affiche(modes, mode, entree),
                str(image),
            )
        )
        with Image.open(image) as ouverte:
            marquee = habillage.affiche(ouverte, float(entree["duree"]))
        png = travail / f"{mode}-{langue}.png"
        marquee.save(png)
        destination = (
            sortie / "medias" / "media" / "modes" / etapes.nom_affiche(mode, langue)
        )
        converti = images_guide.convertir(png, destination)
        resultat.append({"fichier": destination.name, "poids": converti.octets})
    plan["affiches"] = resultat
    ecrire_plan(sortie, lot, plan)
    return resultat


def fiches(langue: str, lot: str, sortie: Path, tolerant: bool = False) -> list[Path]:
    modes = etapes.lire_modes()
    textes = etapes.lire_textes_modes(langue)
    resultat = []
    for mode in modes["lots"][lot]:
        if not etapes.enfants(modes, mode):
            continue
        dossier = sortie / "travail" / "fiches"
        images = [
            f"{mode}-{langue}/etape-{rang:02d}.jpg"
            for rang in range(1, len(modes["modes"][mode]["etapes"]) + 1)
        ]
        manquantes = [i for i in images if not (dossier / i).is_file()]
        if manquantes:
            message = f"{mode} : images de la fiche absentes {manquantes}"
            if not tolerant:
                raise sequences.ErreurMontage(message)
            print(f"Avertissement : {message}", file=sys.stderr)
            continue
        page = dossier / f"{mode}-{langue}.html"
        page.write_text(
            etapes.fiche_html(modes, textes, mode, langue, images), encoding="utf-8"
        )
        resultat.append(page)
    return resultat


# ---------------------------------------------------------------------------
# pages


def ecrire_pages(docs: Path, verifier: bool = False) -> list[str]:
    """Écrit les pages (ou, avec ``verifier``, liste celles qui diffèrent)."""
    attendues = etapes.pages()
    ecarts = []
    for relatif, texte in attendues.items():
        chemin = docs / relatif
        actuel = chemin.read_text(encoding="utf-8") if chemin.is_file() else None
        if actuel != texte:
            ecarts.append(relatif)
            if not verifier:
                chemin.parent.mkdir(parents=True, exist_ok=True)
                chemin.write_text(texte, encoding="utf-8", newline="\n")
    return ecarts


def main(argv: Sequence[str] | None = None) -> int:
    analyseur = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    analyseur.add_argument(
        "commande",
        choices=["assembler", "captures", "affiches", "fiches", "tout", "pages"],
    )
    analyseur.add_argument("--langue", choices=sequences.LANGUES)
    analyseur.add_argument("--lot", default="tout", help="a, b, c ou tout")
    analyseur.add_argument("--prises", type=Path, help="dossier des prises")
    analyseur.add_argument("--sortie", type=Path)
    analyseur.add_argument("--docs", type=Path, default=etapes.DOCS)
    analyseur.add_argument(
        "--verifier", action="store_true", help="pages : contrôle seul"
    )
    analyseur.add_argument("--police", type=Path)
    analyseur.add_argument("--police-grasse", type=Path)
    analyseur.add_argument("--effacer-jpeg", action="store_true")
    analyseur.add_argument("--tolerant", action="store_true")
    arguments = analyseur.parse_args(argv)
    if arguments.commande == "pages":
        ecarts = ecrire_pages(arguments.docs, arguments.verifier)
        for relatif in ecarts:
            print(("À refaire : " if arguments.verifier else "Écrit : ") + relatif)
        return 1 if arguments.verifier and ecarts else 0
    if arguments.langue is None or arguments.sortie is None:
        analyseur.error("--langue et --sortie sont demandés")
    if arguments.police:
        habillage.forcer_police(arguments.police, arguments.police_grasse)
    if shutil.which("ffmpeg") is None:
        print("ffmpeg est introuvable.", file=sys.stderr)
        return 2
    modes = etapes.lire_modes()
    sortie: Path = arguments.sortie
    sortie.mkdir(parents=True, exist_ok=True)
    commande = arguments.commande
    try:
        for lot in lots_demandes(modes, arguments.lot):
            if (
                commande in ("assembler", "captures", "tout")
                and arguments.prises is None
            ):
                analyseur.error("--prises est demandé")
            dossier = (
                montage_mod.dossier_prises(arguments.prises, arguments.langue)
                if arguments.prises
                else Path()
            )
            if commande in ("assembler", "tout"):
                for alerte in prises_mod.normaliser(
                    dossier, effacer_jpeg=arguments.effacer_jpeg
                ):
                    print(f"Avertissement : {alerte}", file=sys.stderr)
                plan = assembler(
                    arguments.langue, lot, dossier, sortie, arguments.tolerant
                )
                for alerte in plan["avertissements"]:
                    print(f"Avertissement : {alerte}", file=sys.stderr)
            if commande in ("captures", "tout"):
                captures(arguments.langue, lot, dossier, sortie, arguments.tolerant)
            if commande in ("affiches", "tout"):
                affiches(arguments.langue, lot, sortie)
            if commande in ("fiches", "tout"):
                fiches(arguments.langue, lot, sortie, arguments.tolerant)
    except (
        sequences.ErreurMontage,
        prises_mod.ErreurPrise,
        habillage.ErreurPolice,
        images_guide.ErreurImage,
    ) as erreur:
        print(f"Erreur : {erreur}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
