"""Montage des vidéos de présentation (lot P4-b, analyse 5.1 à 5.4).

Usage :

    python3 outils/video/montage.py tout --langue fr --prises PRISES --sortie SORTIE

Sous-commandes :
- ``normaliser`` : JPEG des prises vers MP4 intermédiaires (prises.py) ;
- ``assembler`` : la présentation, l'accroche et les 8 clips, en MP4, avec
  l'échelle de CRF (``SORTIE/release/``) ;
- ``gif`` : l'accroche en GIF (``SORTIE/medias/accroche-<l>.gif``) ;
- ``affiches`` : les images fixes des clips (``SORTIE/medias/clips/``) ;
- ``tout`` : les quatre à la suite.

``--prises`` est le dossier des prises (``VIDEO_PRISES``) ou celui d'une
langue ; des prises déjà normalisées (artefact ``prises-<l>`` de la CI)
suffisent : on refait le montage sans HA. ``SORTIE/montage.json`` garde le
plan de chaque sortie (segments, CRF, avertissements) pour ``verifier.py``
et ``planches.py``.
"""

from __future__ import annotations

import argparse
from collections.abc import Mapping, Sequence
import json
from pathlib import Path
import shutil
import subprocess
import sys
from typing import Any

from PIL import Image

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI.parent))

import habillage  # noqa: E402
import images_guide  # noqa: E402
import prises as prises_mod  # noqa: E402
import sequences  # noqa: E402

NOM_PLAN = "montage.json"
NOM_AVERTISSEMENTS = "avertissements.txt"


def nom_fichier(sortie: sequences.Sortie, langue: str) -> str:
    """Les noms plats de la release : ``clip-vues-fr.mp4``…"""
    return f"{sortie.nom}-{langue}.mp4"


def dossier_prises(prises: Path, langue: str) -> Path:
    """Le dossier des prises d'une langue (``VIDEO_PRISES/<l>`` ou lui-même)."""
    return prises / langue if (prises / langue).is_dir() else prises


def executer(commande: Sequence[str]) -> None:
    resultat = subprocess.run(commande, capture_output=True, text=True)
    if resultat.returncode != 0:
        raise sequences.ErreurMontage(
            f"ffmpeg a échoué ({resultat.returncode}) :\n{resultat.stderr[-4000:]}"
        )


class Atelier:
    """Le dossier de travail : images de l'habillage, gardées en cache."""

    def __init__(self, sortie: Path, langue: str, montage: Mapping[str, Any]):
        self.dossier = sortie / "travail"
        self.dossier.mkdir(parents=True, exist_ok=True)
        self.langue = langue
        self.montage = montage
        self.textes = sequences.lire_textes(langue)
        self._cache: dict[str, Path] = {}
        # Lot P4-c : la forme du sous-titre d'étape (« Étape {n} · {texte} »).
        self.forme_etape = "{texte}"

    def _png(self, nom: str, fabrique) -> Path:
        if nom not in self._cache:
            chemin = self.dossier / f"{nom}.png"
            fabrique().save(chemin)
            self._cache[nom] = chemin
        return self._cache[nom]

    def texte(self, cle: str) -> str:
        return sequences.texte(self.textes, cle)

    def carton(self, segment: sequences.Segment) -> Path:
        lignes = [
            (self.texte(cle), role)
            for cle, role in zip(segment.carton, segment.roles, strict=True)
        ]
        nom = "carton-" + "-".join(c.replace(".", "_") for c in segment.carton)
        return self._png(nom, lambda: habillage.carton(lignes, segment.style))

    def fond_et_cadre(self, segment: sequences.Segment) -> tuple[Path, Path]:
        rects = list(
            habillage.rectangles(
                segment.disposition, self.montage["mise_en_page"]
            ).values()
        )
        fond = self._png(f"fond-{segment.disposition}", lambda: habillage.fond(rects))
        cadre = self._png(
            f"cadre-{segment.disposition}", lambda: habillage.cadre(rects)
        )
        return fond, cadre

    def legende(self, cle: str) -> Path:
        hauteur = int(self.montage["mise_en_page"]["legende_hauteur"])
        return self._png(
            "legende-" + cle.replace(".", "_"),
            lambda: habillage.legende(self.texte(cle), hauteur),
        )

    def legende_de(self, legende: sequences.Legende) -> Path:
        """La pastille d'une légende : par sa clé (P4-b) ou son texte (P4-c)."""
        if not legende.texte:
            return self.legende(legende.cle)
        hauteur = int(self.montage["mise_en_page"]["legende_hauteur"])
        prefixe = ""
        if legende.etape:
            # « Étape 3 · » : la forme vient de modes/<l>.toml ([commun] etape).
            prefixe = self.forme_etape.format(n=legende.etape, texte="").strip()
        return self._png(
            "sous-titre-" + legende.cle.replace(".", "_"),
            lambda: habillage.sous_titre_etape(prefixe, legende.texte, hauteur),
        )

    def notification(self, prise: Mapping[str, Any]) -> Path | None:
        recue = prise.get("notification", {})
        if not recue.get("recue"):
            return None
        mention = self.texte(str(self.montage["habillage"]["mention_notification"]))
        return self._png(
            f"notification-{prise['nom']}",
            lambda: habillage.carte_notification(
                str(recue.get("titre", "")),
                str(recue.get("message", "")),
                [str(b) for b in recue.get("boutons", [])],
                mention,
            ),
        )


def rendre_segment(
    atelier: Atelier,
    segment: sequences.Segment,
    prises: Mapping[str, Mapping[str, Any]],
    chemin: Path,
    tolerant: bool = False,
) -> None:
    montage = atelier.montage
    if segment.carton:
        commande = sequences.commande_carton(
            segment, str(atelier.carton(segment)), str(chemin), montage
        )
    else:
        if not segment.coupes:
            if not tolerant:
                raise sequences.ErreurMontage(
                    f"{segment.nom} : prise « {segment.prise} » absente"
                )
            # --tolerant : le fond seul, pour regarder le reste des planches.
            fond, _ = atelier.fond_et_cadre(segment)
            executer(
                sequences.commande_carton(segment, str(fond), str(chemin), montage)
            )
            return
        fond, cadre = atelier.fond_et_cadre(segment)
        images: dict[str, Any] = {
            "fond": fond,
            "cadre": cadre,
            "legendes": [atelier.legende_de(li) for li in segment.legendes],
        }
        if segment.notification is not None:
            images["notification"] = atelier.notification(prises[segment.prise])
        commande = sequences.commande_segment(segment, images, str(chemin), montage)
    executer(commande)


def assembler(
    langue: str,
    dossier: Path,
    sortie: Path,
    montage: Mapping[str, Any],
    seulement: Sequence[str] | None = None,
    tolerant: bool = False,
) -> dict[str, Any]:
    """Les MP4 finaux de la langue ; renvoie le plan (écrit dans montage.json)."""
    prises = prises_mod.lire_prises(dossier)
    atelier = Atelier(sortie, langue, montage)
    release = sortie / "release"
    release.mkdir(parents=True, exist_ok=True)
    plan_global: dict[str, Any] = {"langue": langue, "sorties": {}}
    avertissements: list[str] = []
    for nom, attendue in montage["prises"].items():
        if nom not in prises:
            avertissements.append(f"prise « {nom} » absente")
            continue
        manquants = set(attendue["reperes"]) - set(prises[nom].get("reperes", {}))
        if manquants:
            avertissements.append(f"{nom} : repères absents {sorted(manquants)}")
    for sortie_def in sequences.sorties(montage):
        if seulement and sortie_def.nom not in seulement:
            continue
        segments = sequences.plan(sortie_def, prises, montage, langue)
        travail = atelier.dossier / sortie_def.nom
        travail.mkdir(parents=True, exist_ok=True)
        lignes = ["ffconcat version 1.0"]
        resume_segments = []
        debut = 0.0
        for segment in segments:
            chemin = travail / f"{segment.nom}.mp4"
            rendre_segment(atelier, segment, prises, chemin, tolerant)
            lignes.append(f"file '{chemin.as_posix()}'")
            avertissements += [
                f"{sortie_def.nom} / {a}" for a in segment.avertissements
            ]
            resume_segments.append(
                {
                    "nom": segment.nom,
                    "prise": segment.prise,
                    "debut": round(debut, 3),
                    "duree": segment.duree,
                    "vitesse": segment.vitesse,
                    "gel": round(max((c.gel for c in segment.coupes), default=0.0), 2),
                    "notification": segment.notification is not None,
                }
            )
            debut += segment.duree
        liste = travail / "liste.ffconcat"
        liste.write_text("\n".join(lignes) + "\n", encoding="utf-8")
        fichier = release / nom_fichier(sortie_def, langue)
        plafond = int(montage["plafonds"][sortie_def.genre])
        echelle = list(montage["encodage"]["crf"])
        crf = echelle[0]
        while True:
            executer(
                sequences.commande_assembler(
                    str(liste), str(fichier), crf, montage, debut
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
        entree: dict[str, Any] = {
            "fichier": f"release/{fichier.name}",
            "genre": sortie_def.genre,
            "duree": round(debut, 3),
            "crf": crf,
            "poids": poids,
            "segments": resume_segments,
        }
        if sortie_def.fonction:
            clip = montage["clips"][sortie_def.fonction]
            entree["fonction"] = sortie_def.fonction
            entree["affiche"] = sequences.temps_affiche(
                segments, clip["affiche"], prises
            )
        plan_global["sorties"][sortie_def.nom] = entree
        print(f"{fichier.name} : {debut:.1f} s, {poids / 1e6:.2f} Mo, CRF {crf}")
    plan_global["avertissements"] = avertissements
    ecrire_plan(sortie, plan_global)
    return plan_global


def ecrire_plan(sortie: Path, plan: Mapping[str, Any]) -> None:
    (sortie / NOM_PLAN).write_text(
        json.dumps(plan, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    (sortie / NOM_AVERTISSEMENTS).write_text(
        "\n".join(plan.get("avertissements", [])) + "\n", encoding="utf-8"
    )


def lire_plan(sortie: Path) -> dict[str, Any]:
    return json.loads((sortie / NOM_PLAN).read_text(encoding="utf-8"))


def gif(langue: str, sortie: Path, montage: Mapping[str, Any]) -> dict[str, Any]:
    """Le GIF de l'accroche : premier palier sous le plafond, sinon coupé."""
    plan = lire_plan(sortie)
    accroche = plan["sorties"]["accroche"]
    source = sortie / accroche["fichier"]
    reglages = montage["gif"]
    plafond = int(montage["plafonds"]["gif"])
    duree = float(accroche["duree"]) - float(reglages["sans_fin"])
    destination = sortie / "medias" / f"accroche-{langue}.gif"
    destination.parent.mkdir(parents=True, exist_ok=True)
    paliers = list(reglages["paliers"])
    essais = [(p, duree) for p in paliers] + [(paliers[-1], float(reglages["coupe"]))]
    for palier, longueur in essais:
        executer(
            sequences.commande_gif(
                str(source),
                str(destination),
                int(palier["largeur"]),
                int(palier["ips"]),
                int(palier["couleurs"]),
                longueur,
            )
        )
        poids = destination.stat().st_size
        if poids < plafond:
            plan["gif"] = {
                "fichier": f"medias/{destination.name}",
                "poids": poids,
                "duree": longueur,
                **{k: palier[k] for k in ("largeur", "ips", "couleurs")},
            }
            ecrire_plan(sortie, plan)
            print(f"{destination.name} : {poids / 1e6:.2f} Mo, {palier}, {longueur} s")
            return plan["gif"]
    raise sequences.ErreurMontage(
        f"{destination.name} : {poids} octets au dernier palier"
    )


def affiches(langue: str, sortie: Path) -> list[dict[str, Any]]:
    """Les images fixes des clips : 1280×720, marque « lecture », durée, WebP."""
    plan = lire_plan(sortie)
    resultat = []
    travail = sortie / "travail" / "affiches"
    travail.mkdir(parents=True, exist_ok=True)
    for entree in plan["sorties"].values():
        if entree["genre"] != "clip":
            continue
        fonction = entree["fonction"]
        image = travail / f"{fonction}-image.png"
        executer(
            sequences.commande_image(
                str(sortie / entree["fichier"]), entree["affiche"], str(image)
            )
        )
        with Image.open(image) as ouverte:
            marquee = habillage.affiche(ouverte, float(entree["duree"]))
        png = travail / f"{fonction}-{langue}.png"
        marquee.save(png)
        destination = sortie / "medias" / "clips" / f"{fonction}-{langue}.webp"
        converti = images_guide.convertir(png, destination)
        resultat.append(
            {"fichier": f"medias/clips/{destination.name}", "poids": converti.octets}
        )
    plan["affiches"] = resultat
    ecrire_plan(sortie, plan)
    return resultat


def main(argv: Sequence[str] | None = None) -> int:
    analyseur = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    analyseur.add_argument(
        "commande", choices=["normaliser", "assembler", "gif", "affiches", "tout"]
    )
    analyseur.add_argument("--langue", choices=sequences.LANGUES, required=True)
    analyseur.add_argument("--prises", type=Path, help="dossier des prises")
    analyseur.add_argument("--sortie", type=Path, required=True)
    analyseur.add_argument("--police", type=Path, help="police des textes (TTF)")
    analyseur.add_argument("--police-grasse", type=Path)
    analyseur.add_argument(
        "--effacer-jpeg",
        action="store_true",
        help="efface les JPEG d'une prise une fois normalisée",
    )
    analyseur.add_argument(
        "--seulement", nargs="*", help="noms des sorties à assembler (essais)"
    )
    analyseur.add_argument(
        "--tolerant",
        action="store_true",
        help="une prise absente laisse le fond seul (diagnostic), au lieu d'échouer",
    )
    arguments = analyseur.parse_args(argv)
    if arguments.police:
        habillage.forcer_police(arguments.police, arguments.police_grasse)
    if shutil.which("ffmpeg") is None:
        print("ffmpeg est introuvable.", file=sys.stderr)
        return 2
    montage = sequences.lire_montage()
    sortie: Path = arguments.sortie
    sortie.mkdir(parents=True, exist_ok=True)
    commande = arguments.commande
    try:
        if commande in ("normaliser", "assembler", "tout") and arguments.prises is None:
            analyseur.error("--prises est demandé")
        if commande in ("normaliser", "tout"):
            dossier = dossier_prises(arguments.prises, arguments.langue)
            for alerte in prises_mod.normaliser(
                dossier, effacer_jpeg=arguments.effacer_jpeg
            ):
                print(f"Avertissement : {alerte}", file=sys.stderr)
        if commande in ("assembler", "tout"):
            dossier = dossier_prises(arguments.prises, arguments.langue)
            plan = assembler(
                arguments.langue,
                dossier,
                sortie,
                montage,
                arguments.seulement,
                arguments.tolerant,
            )
            for alerte in plan["avertissements"]:
                print(f"Avertissement : {alerte}", file=sys.stderr)
        if commande in ("gif", "tout"):
            gif(arguments.langue, sortie, montage)
        if commande in ("affiches", "tout"):
            affiches(arguments.langue, sortie)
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
