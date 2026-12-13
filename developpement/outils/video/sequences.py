"""Découpage des vidéos et commandes ffmpeg (lot P4-b, analyse 5.3 et 7).

Fonctions pures, sans ffmpeg ni fichier vidéo : elles sont testées
(``tests/test_video_montage.py``). ``montage.py`` les enchaîne.

**Un segment** de ``montage.toml`` est soit un carton (``carton = [clés]``),
soit un morceau d'une prise :

- ``depuis`` (un repère) + ``decalage`` (en secondes) : l'heure E du début ;
- ``duree`` : sa durée, en secondes de **sortie** ;
- ``jusqua`` (un repère) + ``apres`` : l'heure de fin voulue ; la vitesse est
  alors calculée pour faire tenir ce passage dans ``duree`` (bornée de
  ``VITESSE_MIN`` à ``VITESSE_MAX``). Sans ``jusqua``, ``vitesse`` (1 par
  défaut) ;
- chaque écran est coupé à ``E − debut`` de sa vidéo normalisée ; si c'est
  négatif, sa première image est tenue ; si la prise est trop courte, sa
  dernière image est tenue (gel), avec un avertissement ;
- ``legendes`` : ``a`` (secondes depuis le début du segment) ou
  ``a_repere`` (converti avec la vitesse), et ``duree`` ; ``cle_filmee``
  remplace ``cle`` quand la vraie notification a été filmée ;
- ``notification`` : la légende seule si la vraie notification a été
  filmée sur l'émulateur Android (``filmee``, complément du 11/12/2026) ;
  sinon la carte du texte réel (6.4) ; sinon la légende de repli.

Aucun texte à l'écran ici : seulement des clés de ``textes/<langue>.toml``.
"""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from dataclasses import dataclass, field, replace
from pathlib import Path
import tomllib
from typing import Any

from habillage import Rect, rectangles

ICI = Path(__file__).resolve().parent
MONTAGE = ICI / "montage.toml"
TEXTES = ICI / "textes"

LANGUES = ("fr", "en")
# Une prise n'est jamais ralentie beaucoup : au-delà, sa dernière image est
# tenue (gel), ce qui se voit moins qu'un geste au ralenti.
VITESSE_MIN = 0.85
VITESSE_MAX = 3.0
UNE_IMAGE = 1 / 30


class ErreurMontage(Exception):
    """Un montage impossible (clé, prise ou repère inconnus…)."""


def lire_toml(chemin: Path) -> dict[str, Any]:
    with chemin.open("rb") as fichier:
        return tomllib.load(fichier)


def lire_montage(chemin: Path = MONTAGE) -> dict[str, Any]:
    return lire_toml(chemin)


def lire_textes(langue: str, dossier: Path = TEXTES) -> dict[str, Any]:
    return lire_toml(dossier / f"{langue}.toml")


def texte(textes: Mapping[str, Any], cle: str) -> str:
    """Le texte d'une clé qualifiée (« legendes.glisser »)."""
    section, _, nom = cle.partition(".")
    try:
        valeur = textes[section][nom]
    except KeyError as erreur:
        raise ErreurMontage(f"texte inconnu : {cle}") from erreur
    return str(valeur)


# ---------------------------------------------------------------------------
# Les sorties et leurs segments


@dataclass(frozen=True)
class Coupe:
    """Ce qu'on prend d'un écran pour un segment."""

    ecran: str
    fichier: str
    depart: float
    source: float
    avance: float
    gel: float
    rect: Rect


@dataclass(frozen=True)
class Legende:
    cle: str
    debut: float
    fin: float
    # Lot P4-c : le sous-titre d'une étape de mode opératoire, déjà résolu
    # (``texte``), dessiné avec « Étape N · » (``etape`` > 0). Vides pour les
    # légendes de P4-b, qui passent par leur clé.
    texte: str = ""
    etape: int = 0


@dataclass(frozen=True)
class Incrustation:
    """La carte de la notification reçue, posée sur le haut du téléphone."""

    debut: float
    fin: float
    x: int
    y: int


@dataclass
class Segment:
    nom: str
    duree: float
    carton: tuple[str, ...] = ()
    roles: tuple[str, ...] = ()
    style: str = ""
    prise: str = ""
    heure: float = 0.0
    disposition: str = "seul"
    vitesse: float = 1.0
    coupes: tuple[Coupe, ...] = ()
    legendes: tuple[Legende, ...] = ()
    notification: Incrustation | None = None
    fondu_entree: float = 0.3
    fondu_sortie: float = 0.3
    avertissements: list[str] = field(default_factory=list)


@dataclass(frozen=True)
class Sortie:
    """Une vidéo à produire : ``presentation``, ``accroche`` ou ``clip-<f>``."""

    nom: str
    genre: str
    definitions: tuple[dict[str, Any], ...]
    fonction: str = ""


def sorties(montage: Mapping[str, Any]) -> list[Sortie]:
    """La présentation, l'accroche, puis un clip par fonction (carton compris)."""
    resultat = [
        Sortie("presentation", "presentation", tuple(montage["presentation"])),
        Sortie("accroche", "accroche", tuple(montage["accroche"])),
    ]
    reglages = montage["clips_reglages"]
    for fonction, clip in montage["clips"].items():
        carton = {
            "carton": [clip["titre"], reglages["marque"]],
            "roles": ["titre", "marque"],
            "style": "clip",
            "duree": float(reglages["carton"]),
        }
        definitions = [carton, *clip["segments"]]
        resultat.append(
            Sortie(f"clip-{fonction}", "clip", tuple(definitions), fonction=fonction)
        )
    return resultat


def duree_prevue(definitions: Sequence[Mapping[str, Any]]) -> float:
    """La somme des durées des segments, en secondes."""
    return round(sum(float(d["duree"]) for d in definitions), 3)


def _heure(prise: Mapping[str, Any], nom: str, avertir: list[str]) -> float:
    reperes = prise.get("reperes", {})
    if nom in reperes:
        return float(reperes[nom])
    avertir.append(f"{prise.get('nom', '?')} : repère « {nom} » absent")
    if "debut" in reperes:
        return float(reperes["debut"])
    return min(float(e["debut"]) for e in prise["ecrans"].values())


def _ordre_ecrans(ecrans: Mapping[str, Any]) -> list[str]:
    ordre = ["ordinateur", "tablette", "telephone"]
    return sorted(ecrans, key=lambda e: ordre.index(e) if e in ordre else 99)


def couper(
    ecran: str,
    info: Mapping[str, Any],
    heure_debut: float,
    besoin: float,
    rect: Rect,
    dossier: str = "",
) -> tuple[Coupe, str | None]:
    """La coupe d'un écran : départ, source, première image tenue, gel."""
    depart = (heure_debut - float(info["debut"])) / 1000
    avance = max(0.0, -depart)
    depart = max(0.0, depart)
    utile = max(0.0, besoin - avance)
    dispo = float(info["duree"]) - depart
    gel = 0.0
    alerte = None
    if dispo < utile:
        gel = utile - max(dispo, 0.0)
        if dispo <= UNE_IMAGE:
            depart = max(0.0, float(info["duree"]) - UNE_IMAGE)
            dispo = UNE_IMAGE
            gel = utile - dispo
        utile = dispo
        if gel > 0.1:
            alerte = f"{ecran} : prise trop courte, dernière image gelée {gel:.1f} s"
    fichier = str(Path(dossier) / info["fichier"]) if dossier else str(info["fichier"])
    return Coupe(
        ecran, fichier, depart, max(utile, UNE_IMAGE), avance, gel, rect
    ), alerte


def pour_langue(definition: Mapping[str, Any], langue: str) -> dict[str, Any]:
    """La définition, avec ses réglages propres à une langue (table ``fr`` ou ``en``).

    Par exemple, le plan de la langue finit sur le panneau dans la langue de
    la vidéo : il ne prend pas le même passage de la prise en anglais.
    """
    resultat = {k: v for k, v in definition.items() if k not in LANGUES}
    surcharge = definition.get(langue)
    if isinstance(surcharge, Mapping):
        resultat.update(surcharge)
    return resultat


def calculer_segment(
    rang: int,
    definition: Mapping[str, Any],
    prises: Mapping[str, Mapping[str, Any]],
    montage: Mapping[str, Any],
    langue: str = "fr",
) -> Segment:
    """Un segment de sortie, à partir de sa définition et des prises."""
    definition = pour_langue(definition, langue)
    duree = float(definition["duree"])
    fondu = float(definition.get("fondu", montage["encodage"]["fondu"]))
    if "carton" in definition:
        return Segment(
            nom=f"{rang:02d}-carton",
            duree=duree,
            carton=tuple(definition["carton"]),
            roles=tuple(
                definition.get(
                    "roles",
                    ["titre", *["sous_titre"] * (len(definition["carton"]) - 1)],
                )
            ),
            style=str(definition.get("style", "titre")),
            fondu_entree=fondu,
            fondu_sortie=fondu,
        )
    nom_prise = str(definition["prise"])
    # Lot P4-c : la vitesse plafond d'une étape répétitive (4 au plus).
    vitesse_max = min(4.0, float(definition.get("vitesse_max", VITESSE_MAX)))
    segment = Segment(
        nom=f"{rang:02d}-{nom_prise}",
        duree=duree,
        prise=nom_prise,
        fondu_entree=fondu,
        fondu_sortie=fondu,
    )
    prise = prises.get(nom_prise)
    if prise is None:
        segment.avertissements.append(f"prise « {nom_prise} » absente : segment vide")
        return segment
    alertes = segment.avertissements
    debut = _heure(
        prise, str(definition.get("depuis", "debut")), alertes
    ) + 1000 * float(definition.get("decalage", 0))
    if "jusqua" in definition:
        fin = _heure(prise, str(definition["jusqua"]), alertes) + 1000 * float(
            definition.get("apres", 0)
        )
        voulue = (fin - debut) / 1000 / duree
        vitesse = min(vitesse_max, max(VITESSE_MIN, voulue))
        if abs(vitesse - voulue) > 1e-6:
            alertes.append(f"{nom_prise} : vitesse {voulue:.2f} bornée à {vitesse:.2f}")
    else:
        vitesse = float(definition.get("vitesse", 1.0))
    segment.vitesse = round(vitesse, 4)
    segment.heure = debut
    besoin = duree * vitesse
    ecrans = _ordre_ecrans(prise["ecrans"])
    if "ecrans" in definition:
        # Lot P4-c : une étape ne montre que les écrans qu'elle nomme.
        ecrans = [e for e in ecrans if e in definition["ecrans"]]
    disposition = "cote_a_cote" if len(ecrans) == 2 else "seul"
    segment.disposition = disposition
    rects = rectangles(disposition, montage["mise_en_page"])
    coupes = []
    for ecran in ecrans:
        # Lot P4-c : l'ordinateur à côté du téléphone prend la place de la
        # tablette (les cadres de P4-b ne changent pas).
        place = "tablette" if ecran == "ordinateur" else ecran
        rect = rects["seul"] if disposition == "seul" else rects[place]
        coupe, alerte = couper(
            ecran,
            prise["ecrans"][ecran],
            debut,
            besoin,
            rect,
            str(prise.get("dossier", "")),
        )
        coupes.append(coupe)
        if alerte:
            alertes.append(f"{nom_prise} / {alerte}")
    segment.coupes = tuple(coupes)

    def instant(champs: Mapping[str, Any]) -> float:
        if "a_repere" in champs:
            heure = _heure(prise, str(champs["a_repere"]), alertes)
            t = (heure - debut) / 1000 / vitesse
        else:
            t = float(champs.get("a", 0.0))
        return t + float(champs.get("decalage", 0.0))

    # Une légende peut avoir sa variante pour la vraie notification filmée
    # (« cle_filmee », complément du 11/12/2026).
    filmee = bool(prise.get("notification", {}).get("filmee"))
    legendes = []
    for champs in definition.get("legendes", []):
        cle = (
            champs["cle_filmee"] if filmee and "cle_filmee" in champs else champs["cle"]
        )
        legendes.append(_legende(str(cle), instant(champs), champs, duree))

    if "notification" in definition:
        n = definition["notification"]
        t = instant(n)
        notif = prise.get("notification", {})
        recue = bool(notif.get("recue"))
        if recue and notif.get("filmee"):
            # Complément du 11/12/2026 : la vraie notification est à l'image
            # (émulateur Android, app Companion) : pas de carte, la légende.
            legendes.append(_legende(str(n["legende"]), t, n, duree))
        elif recue:
            place = montage["mise_en_page"]["notification"]
            segment.notification = Incrustation(
                max(0.0, t),
                min(duree - 0.2, t + float(n.get("duree", 3.5))),
                int(place["x"]),
                int(place["y"]),
            )
            legendes.append(_legende(str(n["legende"]), t, n, duree))
        else:
            alertes.append(f"{nom_prise} : aucune notification reçue, légende de repli")
            repli = str(montage["habillage"]["repli_notification"])
            legendes.append(_legende(repli, t, n, duree))
    segment.legendes = _sans_chevauchement(legendes, alertes, nom_prise)
    return segment


def _sans_chevauchement(
    legendes: Sequence[Legende], alertes: list[str], nom: str
) -> tuple[Legende, ...]:
    """Une légende s'arrête avant la suivante : une seule pastille à la fois."""
    triees = sorted(legendes, key=lambda li: li.debut)
    resultat = []
    for rang, legende in enumerate(triees):
        fin = legende.fin
        if rang + 1 < len(triees):
            fin = min(fin, triees[rang + 1].debut - 0.15)
        if fin - legende.debut < 1.5:
            alertes.append(
                f"{nom} : légende « {legende.cle} » courte ({fin - legende.debut:.1f} s)"
            )
        resultat.append(replace(legende, fin=round(max(fin, legende.debut + 0.5), 3)))
    return tuple(resultat)


def _legende(
    cle: str, debut: float, champs: Mapping[str, Any], duree: float
) -> Legende:
    debut = min(max(0.0, debut), max(0.0, duree - 0.8))
    fin = min(
        debut + float(champs.get("duree_legende", champs.get("duree", 4.0))),
        duree - 0.15,
    )
    return Legende(
        cle,
        round(debut, 3),
        round(max(fin, debut + 0.5), 3),
        str(champs.get("texte", "")),
        int(champs.get("etape", 0)),
    )


def plan(
    sortie: Sortie,
    prises: Mapping[str, Mapping[str, Any]],
    montage: Mapping[str, Any],
    langue: str = "fr",
) -> list[Segment]:
    """Les segments d'une sortie ; un clip finit par un fondu plus long."""
    segments = [
        calculer_segment(rang, d, prises, montage, langue)
        for rang, d in enumerate(sortie.definitions, start=1)
    ]
    if sortie.genre == "clip" and segments:
        segments[-1].fondu_sortie = float(montage["clips_reglages"]["fondu_fin"])
    return segments


def temps_affiche(
    segments: Sequence[Segment],
    affiche: Mapping[str, Any],
    prises: Mapping[str, Mapping[str, Any]],
) -> float:
    """Le temps de l'image fixe d'un clip : un repère d'un de ses segments.

    ``affiche`` : ``segment`` (rang compté depuis 1, carton compris),
    ``a_repere`` ou ``a`` (secondes depuis le début du segment), ``decalage``.
    Le temps reste dans le segment.
    """
    rang = int(affiche.get("segment", 1)) - 1
    if not 0 <= rang < len(segments):
        raise ErreurMontage(f"affiche : segment {rang + 1} inconnu")
    debut = sum(s.duree for s in segments[:rang])
    segment = segments[rang]
    t = float(affiche.get("a", 0.0))
    if "a_repere" in affiche and segment.prise in prises:
        alertes: list[str] = []
        heure = _heure(prises[segment.prise], str(affiche["a_repere"]), alertes)
        t = (heure - segment.heure) / 1000 / segment.vitesse
    t += float(affiche.get("decalage", 0.0))
    return round(debut + min(max(t, 0.2), segment.duree - 0.2), 3)


def cles_citees(montage: Mapping[str, Any]) -> set[str]:
    """Toutes les clés de texte citées par ``montage.toml``."""
    cles: set[str] = set(montage["habillage"].values())
    cles.add(montage["clips_reglages"]["marque"])
    definitions = [*montage["presentation"], *montage["accroche"]]
    for clip in montage["clips"].values():
        cles.add(clip["titre"])
        definitions += clip["segments"]
    for brute in definitions:
        for lg in (None, *LANGUES):
            d = brute if lg is None else brute.get(lg)
            if not isinstance(d, Mapping):
                continue
            cles.update(d.get("carton", []))
            cles.update(str(li["cle"]) for li in d.get("legendes", []))
            cles.update(
                str(li["cle_filmee"])
                for li in d.get("legendes", [])
                if "cle_filmee" in li
            )
            if "notification" in d:
                cles.add(str(d["notification"]["legende"]))
    return cles


def reperes_cites(montage: Mapping[str, Any]) -> set[tuple[str, str]]:
    """(prise, repère) de chaque repère cité par les segments."""
    resultat: set[tuple[str, str]] = set()
    definitions = [*montage["presentation"], *montage["accroche"]]
    for clip in montage["clips"].values():
        definitions += clip["segments"]
    for brute in definitions:
        if "prise" not in brute:
            continue
        p = str(brute["prise"])
        for d in [
            brute,
            *(brute[lg] for lg in LANGUES if isinstance(brute.get(lg), Mapping)),
        ]:
            resultat |= _reperes_definition(p, d)
    for clip in montage["clips"].values():
        affiche = clip.get("affiche", {})
        rang = (
            int(affiche.get("segment", 1)) - 2
        )  # le carton n'est pas dans « segments »
        if "a_repere" in affiche and 0 <= rang < len(clip["segments"]):
            resultat.add(
                (str(clip["segments"][rang]["prise"]), str(affiche["a_repere"]))
            )
    return resultat


def _reperes_definition(p: str, d: Mapping[str, Any]) -> set[tuple[str, str]]:
    resultat: set[tuple[str, str]] = set()
    for champ in ("depuis", "jusqua"):
        if champ in d:
            resultat.add((p, str(d[champ])))
    for li in [*d.get("legendes", []), d.get("notification", {})]:
        if "a_repere" in li:
            resultat.add((p, str(li["a_repere"])))
    return resultat


# ---------------------------------------------------------------------------
# Commandes ffmpeg (listes d'arguments, sans shell)

BASE = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y"]


def _couleur(hexa: str) -> str:
    return "0x" + hexa.lstrip("#").upper()


def _fondus(duree: float, entree: float, sortie: float, couleur: str) -> str:
    parties = []
    if entree > 0:
        parties.append(f"fade=t=in:st=0:d={entree:.3f}:color={_couleur(couleur)}")
    if sortie > 0:
        parties.append(
            f"fade=t=out:st={max(0.0, duree - sortie):.3f}:d={sortie:.3f}:color={_couleur(couleur)}"
        )
    return ",".join(parties)


def _encodage_intermediaire(montage: Mapping[str, Any], duree: float) -> list[str]:
    ips = int(montage["format"]["ips"])
    return [
        "-t",
        f"{duree:.3f}",
        "-r",
        str(ips),
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        str(montage["encodage"]["crf_intermediaire"]),
        "-pix_fmt",
        "yuv420p",
        "-an",
    ]


def _image_bouclee(chemin: str, duree: float, ips: int) -> list[str]:
    return ["-loop", "1", "-framerate", str(ips), "-t", f"{duree:.3f}", "-i", chemin]


def commande_carton(
    segment: Segment, image: str, sortie: str, montage: Mapping[str, Any]
) -> list[str]:
    """Un carton : l'image tenue, avec ses fondus depuis la couleur du fond."""
    ips = int(montage["format"]["ips"])
    filtres = ",".join(
        f
        for f in (
            "format=rgb24",
            _fondus(
                segment.duree,
                segment.fondu_entree,
                segment.fondu_sortie,
                montage["format"]["fond"],
            ),
            "format=yuv420p",
        )
        if f
    )
    return [
        *BASE,
        *_image_bouclee(image, segment.duree, ips),
        "-vf",
        filtres,
        *_encodage_intermediaire(montage, segment.duree),
        sortie,
    ]


def commande_segment(
    segment: Segment,
    images: Mapping[str, Any],
    sortie: str,
    montage: Mapping[str, Any],
) -> list[str]:
    """Un segment d'une prise : fond, écrans, cadre, légendes, notification.

    ``images`` : ``fond`` et ``cadre`` (chemins), ``legendes`` (un chemin par
    légende du segment, dans l'ordre) et ``notification`` (ou absent).
    """
    ips = int(montage["format"]["ips"])
    fondu_legende = float(montage["encodage"]["fondu_legende"])
    haut_legende = int(montage["mise_en_page"]["legende_haut"])
    entrees: list[str] = [*_image_bouclee(str(images["fond"]), segment.duree, ips)]
    graphe: list[str] = []
    courant = "[0:v]"
    n = 1
    for rang, coupe in enumerate(segment.coupes):
        entrees += [
            "-ss",
            f"{coupe.depart:.3f}",
            "-t",
            f"{coupe.source:.3f}",
            "-i",
            coupe.fichier,
        ]
        r = coupe.rect
        graphe.append(
            f"[{n}:v]setpts=PTS-STARTPTS,"
            f"tpad=start_duration={coupe.avance:.3f}:start_mode=clone:"
            f"stop_duration={coupe.gel + 0.2:.3f}:stop_mode=clone,"
            f"setpts=PTS/{segment.vitesse},fps={ips},"
            f"scale={r.largeur}:{r.hauteur}:flags=lanczos,format=rgba[e{rang}]"
        )
        graphe.append(f"{courant}[e{rang}]overlay={r.x}:{r.y}:eof_action=repeat[b{n}]")
        courant = f"[b{n}]"
        n += 1
    entrees += _image_bouclee(str(images["cadre"]), segment.duree, ips)
    graphe.append(f"{courant}[{n}:v]overlay=0:0[b{n}]")
    courant = f"[b{n}]"
    n += 1
    calques = list(zip(segment.legendes, images.get("legendes", []), strict=True))
    for rang, (legende, chemin) in enumerate(calques):
        entrees += _image_bouclee(str(chemin), segment.duree, ips)
        a, b = legende.debut, legende.fin
        graphe.append(
            f"[{n}:v]format=rgba,"
            f"fade=t=in:st={a:.3f}:d={fondu_legende}:alpha=1,"
            f"fade=t=out:st={max(a, b - fondu_legende):.3f}:d={fondu_legende}:alpha=1[l{rang}]"
        )
        graphe.append(
            f"{courant}[l{rang}]overlay=0:{haut_legende}:enable='between(t,{a:.3f},{b:.3f})'[b{n}]"
        )
        courant = f"[b{n}]"
        n += 1
    if segment.notification is not None and images.get("notification"):
        incr = segment.notification
        entrees += _image_bouclee(str(images["notification"]), segment.duree, ips)
        graphe.append(
            f"[{n}:v]format=rgba,"
            f"fade=t=in:st={incr.debut:.3f}:d=0.3:alpha=1,"
            f"fade=t=out:st={max(incr.debut, incr.fin - 0.3):.3f}:d=0.3:alpha=1[n0]"
        )
        graphe.append(
            f"{courant}[n0]overlay={incr.x}:{incr.y}:enable='between(t,{incr.debut:.3f},{incr.fin:.3f})'[b{n}]"
        )
        courant = f"[b{n}]"
        n += 1
    fondus = _fondus(
        segment.duree,
        segment.fondu_entree,
        segment.fondu_sortie,
        montage["format"]["fond"],
    )
    graphe.append(f"{courant}{fondus + ',' if fondus else ''}format=yuv420p[v]")
    return [
        *BASE,
        *entrees,
        "-filter_complex",
        ";".join(graphe),
        "-map",
        "[v]",
        *_encodage_intermediaire(montage, segment.duree),
        sortie,
    ]


def commande_assembler(
    liste: str,
    sortie: str,
    crf: int,
    montage: Mapping[str, Any],
    duree: float | None = None,
) -> list[str]:
    """L'encodage final : H.264 high, yuv420p, faststart, sans piste audio."""
    encodage = montage["encodage"]
    return [
        *BASE,
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        liste,
        *(["-t", f"{duree:.3f}"] if duree else []),
        "-r",
        str(montage["format"]["ips"]),
        "-c:v",
        "libx264",
        "-preset",
        str(encodage["preset"]),
        "-crf",
        str(crf),
        "-pix_fmt",
        "yuv420p",
        "-profile:v",
        "high",
        "-level",
        "4.1",
        "-movflags",
        "+faststart",
        "-an",
        sortie,
    ]


def palier_suivant(echelle: Sequence[Any], courant: Any) -> Any | None:
    """Le palier qui suit ``courant`` dans l'échelle, ou None après le dernier."""
    rang = list(echelle).index(courant)
    return echelle[rang + 1] if rang + 1 < len(echelle) else None


def commande_gif(
    source: str,
    sortie: str,
    largeur: int,
    ips: int,
    couleurs: int,
    duree: float,
) -> list[str]:
    """Le GIF de l'accroche : palette propre à la vidéo, en boucle."""
    graphe = (
        f"[0:v]fps={ips},scale={largeur}:-1:flags=lanczos,split[a][b];"
        f"[a]palettegen=max_colors={couleurs}:stats_mode=diff[p];"
        "[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle[g]"
    )
    return [
        *BASE,
        "-t",
        f"{duree:.3f}",
        "-i",
        source,
        "-filter_complex",
        graphe,
        "-map",
        "[g]",
        "-loop",
        "0",
        "-map_metadata",
        "-1",
        sortie,
    ]


def commande_image(source: str, temps: float, sortie: str) -> list[str]:
    """Une image d'une vidéo, au temps donné (PNG)."""
    return [*BASE, "-ss", f"{temps:.3f}", "-i", source, "-frames:v", "1", sortie]
