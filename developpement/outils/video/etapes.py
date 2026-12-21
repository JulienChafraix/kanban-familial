"""Les modes opératoires : fonctions pures (lot P4-c, analyse 4 et 7).

Sans ffmpeg, sans HA, sans dépendance hors de la bibliothèque standard (et
de ``sequences``, ``habillage`` pour l'enveloppe des lignes) : tout ce qui se
teste dans ``ci.yml``, sur Linux comme sur Windows.

- ``lire_modes``, ``lire_textes_modes`` : la structure (``modes/modes.toml``)
  et les textes (``modes/<l>.toml``) ;
- ``sortie_mode`` : un mode en définitions de segments (carton, une étape par
  segment, carton de fin), que ``sequences.plan`` sait monter ;
- ``duree_prevue_mode`` : la durée de la vidéo, connue d'avance ;
- ``vtt`` et ``lire_vtt`` : les sous-titres WebVTT, et leur contrôle strict ;
- ``cadre_capture`` : le cadre d'une capture d'étape, en pixels de la vidéo ;
- ``page_md``, ``index_md``, ``accueil_md``, ``pages`` : les pages de
  ``docs/modes-operatoires/`` ;
- ``fiche_html`` : la fiche A4 d'un mode enfant, imprimée par Chromium ;
- ``boutons_attendus``, ``bouton_note_ok`` : le bouton cité par chaque étape,
  et sa comparaison avec le texte noté à la prise (CA6).
"""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from html import escape
from pathlib import Path
import re
from typing import Any

import sequences

ICI = Path(__file__).resolve().parent
DOSSIER = ICI / "modes"
MODES = DOSSIER / "modes.toml"
RACINE = ICI.parents[2]
DOCS = RACINE / "docs" / "modes-operatoires"
GUIDES = {"fr": "guide-utilisateur.md", "en": "user-guide.md"}
DEPOT = "https://github.com/JulienChafraix/kanban-familial"
# La release où est jointe chaque vidéo : ``TAG``, sauf celles refaites depuis
# (sans la langue). Seule source, lue par ``modes.py pages`` et par les tests.
TAG = "v1.6.0"
TAGS_REFAITES = {
    "presentation": "v1.7.0",
    "clip-envies": "v1.8.2",
    "clip-taches-recurrentes": "v1.7.0",
    "clip-vues": "v1.8.2",
    "mode-parents-03-tache-recurrente": "v1.7.0",
    # Lot P3-n : à joindre à la release v1.9.0 (hors lot).
    "mode-parents-10-assistant": "v1.9.0",
}
# Préfixe des clés des textes des modes dans l'atelier du montage.
ESPACE = "mo"


# ---------------------------------------------------------------------------
# Lecture


def lire_modes(chemin: Path = MODES) -> dict[str, Any]:
    return sequences.lire_toml(chemin)


def lire_textes_modes(langue: str, dossier: Path = DOSSIER) -> dict[str, Any]:
    return sequences.lire_toml(dossier / f"{langue}.toml")


def a_plat(textes: Mapping[str, Any], prefixe: str = "") -> dict[str, str]:
    """Les textes d'une langue à plat : « modes.<id>.titre » → texte.

    C'est la forme que lit ``sequences.texte`` sous l'espace « mo » :
    ``mo.modes.<id>.titre`` (section « mo », clé « modes.<id>.titre »).
    """
    resultat: dict[str, str] = {}
    for cle, valeur in textes.items():
        if isinstance(valeur, Mapping):
            resultat.update(a_plat(valeur, f"{prefixe}{cle}."))
        else:
            resultat[f"{prefixe}{cle}"] = str(valeur)
    return resultat


def ids(modes: Mapping[str, Any]) -> list[str]:
    """Les modes, dans l'ordre des lots (a, b, c)."""
    return [m for lot in sorted(modes["lots"]) for m in modes["lots"][lot]]


def lot_de(modes: Mapping[str, Any], mode: str) -> str:
    for lot, liste in modes["lots"].items():
        if mode in liste:
            return str(lot)
    raise sequences.ErreurMontage(f"mode {mode} dans aucun lot")


def enfants(modes: Mapping[str, Any], mode: str) -> bool:
    return modes["modes"][mode]["public"] == "enfants"


def nom_video(mode: str, langue: str) -> str:
    return f"mode-{mode}-{langue}.mp4"


def nom_vtt(mode: str, langue: str) -> str:
    return f"mode-{mode}-{langue}.vtt"


def tag_video(fichier: str) -> str:
    """Le tag de la release d'un MP4 ou d'un VTT (« presentation-fr.mp4 »)."""
    nom = fichier.rsplit(".", 1)[0].rsplit("-", 1)[0]
    return TAGS_REFAITES.get(nom, TAG)


def url_video(fichier: str) -> str:
    """Le lien de téléchargement d'un MP4 ou d'un VTT."""
    return f"{DEPOT}/releases/download/{tag_video(fichier)}/{fichier}"


def nom_affiche(mode: str, langue: str) -> str:
    return f"{mode}-{langue}.webp"


def nom_capture(rang: int, langue: str) -> str:
    return f"etape-{rang:02d}-{langue}.webp"


def nom_fiche(mode: str, langue: str) -> str:
    return f"{mode}-{langue}.pdf"


def textes_etape(textes: Mapping[str, Any], mode: str, etape: str) -> dict[str, Any]:
    return dict(textes["modes"][mode]["etapes"][etape])


def sous_titre(
    textes: Mapping[str, Any], mode: str, etape: str, repli: bool = False
) -> str:
    champs = textes_etape(textes, mode, etape)
    if repli and "sous_titre_repli" in champs:
        return str(champs["sous_titre_repli"])
    return str(champs["sous_titre"])


def avec_numero(textes: Mapping[str, Any], rang: int, texte: str) -> str:
    """« Étape 3 · Touchez … » : le texte du sous-titre incrusté et du VTT."""
    return str(textes["commun"]["etape"]).format(n=rang, texte=texte)


# ---------------------------------------------------------------------------
# Plan


def duree_prevue_mode(modes: Mapping[str, Any], mode: str) -> float:
    reglages = modes["reglages"]
    etapes = modes["modes"][mode]["etapes"]
    return round(
        float(reglages["carton"])
        + sum(float(e["duree"]) for e in etapes)
        + float(reglages["fin"]),
        3,
    )


def sortie_mode(
    modes: Mapping[str, Any],
    textes: Mapping[str, Any],
    mode: str,
    replis: Sequence[str] = (),
) -> sequences.Sortie:
    """Un mode en segments : carton, une étape par segment, carton de fin.

    ``replis`` : les étapes montées avec leur texte de repli (notification
    non filmée). L'étape ``k`` va de son repère à celui de ``k + 1`` (``fin``
    pour la dernière) ; sa légende couvre tout le segment, moins la pause.
    """
    reglages = modes["reglages"]
    definition = modes["modes"][mode]
    etapes = definition["etapes"]
    pause = float(reglages["pause_legende"])
    public = "carton_parents" if definition["public"] == "parents" else "carton_enfants"
    resultat: list[dict[str, Any]] = [
        {
            "carton": [f"{ESPACE}.modes.{mode}.titre", f"{ESPACE}.commun.{public}"],
            "roles": ["titre", "sous_titre"],
            "style": "mode",
            "duree": float(reglages["carton"]),
        }
    ]
    for rang, etape in enumerate(etapes, start=1):
        suivante = etapes[rang]["id"] if rang < len(etapes) else "fin"
        duree = float(etape["duree"])
        texte = sous_titre(textes, mode, etape["id"], etape["id"] in replis)
        segment: dict[str, Any] = {
            "prise": mode,
            "depuis": etape["id"],
            "jusqua": suivante,
            "duree": duree,
            "fondu": 0.0,
            "vitesse_max": float(etape.get("vitesse_max", reglages["vitesse_max"])),
            "legendes": [
                {
                    "cle": f"{mode}.{etape['id']}{'.repli' if etape['id'] in replis else ''}",
                    "texte": texte,
                    "etape": rang,
                    "a": 0.0,
                    "duree_legende": duree - pause,
                }
            ],
        }
        if "ecrans" in etape:
            segment["ecrans"] = list(etape["ecrans"])
        resultat.append(segment)
    resultat.append(
        {
            "carton": [
                f"{ESPACE}.commun.fin_titre",
                f"{ESPACE}.commun.fin_texte",
                f"{ESPACE}.commun.fin_adresse",
            ],
            "roles": ["titre", "texte", "adresse"],
            "style": "mode",
            "duree": float(reglages["fin"]),
        }
    )
    return sequences.Sortie(
        nom=f"mode-{mode}", genre="mode", definitions=tuple(resultat)
    )


def plan_mode(
    modes: Mapping[str, Any],
    textes: Mapping[str, Any],
    mode: str,
    prises: Mapping[str, Mapping[str, Any]],
    montage: Mapping[str, Any],
    langue: str,
    replis: Sequence[str] = (),
) -> list[sequences.Segment]:
    """Les segments d'un mode, avec le fondu à l'entrée et à la sortie seulement."""
    segments = sequences.plan(
        sortie_mode(modes, textes, mode, replis), prises, montage, langue
    )
    fondu = float(montage["encodage"]["fondu"])
    etapes = [s for s in segments if not s.carton]
    if etapes:
        etapes[0].fondu_entree = fondu
        etapes[-1].fondu_sortie = fondu
    return segments


def etapes_du_plan(segments: Sequence[sequences.Segment]) -> list[dict[str, Any]]:
    """Le résumé des étapes d'un plan : rang, début dans la vidéo, durée, texte."""
    resultat = []
    debut = 0.0
    for segment in segments:
        if not segment.carton:
            legende = segment.legendes[0] if segment.legendes else None
            resultat.append(
                {
                    "rang": legende.etape if legende else len(resultat) + 1,
                    "debut": round(debut, 3),
                    "duree": segment.duree,
                    "legende": [round(legende.debut, 3), round(legende.fin, 3)]
                    if legende
                    else None,
                    "texte": legende.texte if legende else "",
                    "repli": bool(legende and legende.cle.endswith(".repli")),
                    "legendes": len(segment.legendes),
                }
            )
        debut += segment.duree
    return resultat


# ---------------------------------------------------------------------------
# VTT


def _temps(secondes: float) -> str:
    millis = round(secondes * 1000)
    h, reste = divmod(millis, 3_600_000)
    m, reste = divmod(reste, 60_000)
    s, ms = divmod(reste, 1000)
    return f"{h:02d}:{m:02d}:{s:02d}.{ms:03d}"


def _secondes(temps: str) -> float:
    correspondance = re.fullmatch(r"(\d{2}):(\d{2}):(\d{2})\.(\d{3})", temps)
    if not correspondance:
        raise ValueError(f"temps mal formé : {temps!r}")
    h, m, s, ms = (int(x) for x in correspondance.groups())
    if m > 59 or s > 59:
        raise ValueError(f"temps mal formé : {temps!r}")
    return h * 3600 + m * 60 + s + ms / 1000


def echapper_vtt(texte: str) -> str:
    return texte.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def vtt(etapes: Sequence[Mapping[str, Any]], textes: Mapping[str, Any]) -> str:
    """Le WebVTT d'un mode : une réplique par étape, numérotée, dans l'ordre.

    ``etapes`` : le résumé du plan (``etapes_du_plan``). La réplique couvre la
    légende incrustée : du début du segment plus ``a`` à sa fin.
    """
    lignes = ["WEBVTT", ""]
    for etape in etapes:
        debut_legende, fin_legende = etape["legende"]
        texte = avec_numero(textes, int(etape["rang"]), str(etape["texte"]))
        if "-->" in texte or "\n" in texte:
            raise ValueError(f"texte de VTT interdit : {texte!r}")
        lignes += [
            f"etape-{etape['rang']}",
            f"{_temps(etape['debut'] + debut_legende)} --> "
            f"{_temps(etape['debut'] + fin_legende)}",
            echapper_vtt(texte),
            "",
        ]
    return "\n".join(lignes)


def lire_vtt(contenu: str) -> list[dict[str, Any]]:
    """Les répliques d'un VTT ; ``ValueError`` s'il est mal formé (strict)."""
    contenu = contenu.removeprefix("﻿")
    blocs = re.split(r"\n\s*\n", contenu.replace("\r\n", "\n").strip("\n"))
    if not blocs or not blocs[0].startswith("WEBVTT"):
        raise ValueError("en-tête WEBVTT absent")
    repliques = []
    precedent = -1.0
    for bloc in blocs[1:]:
        lignes = bloc.split("\n")
        if len(lignes) < 3:
            raise ValueError(f"réplique incomplète : {bloc!r}")
        ident, temps, *texte = lignes
        morceaux = temps.split(" --> ")
        if len(morceaux) != 2:
            raise ValueError(f"ligne de temps mal formée : {temps!r}")
        debut, fin = (_secondes(m.strip()) for m in morceaux)
        if not debut < fin:
            raise ValueError(f"{ident} : début {debut} ≥ fin {fin}")
        if debut < precedent:
            raise ValueError(f"{ident} : réplique avant la précédente")
        if any("-->" in li or not li.strip() for li in texte):
            raise ValueError(f"{ident} : texte interdit")
        precedent = debut
        repliques.append(
            {"id": ident, "debut": debut, "fin": fin, "texte": "\n".join(texte)}
        )
    return repliques


# ---------------------------------------------------------------------------
# Captures


RAPPORT_MAX = 2.2
RAPPORT_MAX_HAUT = 1.4


def cadre_capture(
    capture: Mapping[str, Any],
    dimensions: tuple[int, int],
    marge: int = 24,
    minimum: tuple[int, int] = (480, 300),
) -> tuple[int, int, int, int]:
    """Le cadre (x, y, largeur, hauteur) d'une capture, en pixels de la vidéo.

    Le cadre noté (px CSS) reçoit la marge, est agrandi autour de son centre
    jusqu'à la taille minimale, puis ramené dans la fenêtre ; enfin multiplié
    par la densité et rogné à la vidéo. Dimensions paires (ffmpeg ``crop``).
    """
    vue = capture.get("vue", {})
    densite = float(capture.get("densite", 1.5))
    largeur_vue = float(vue.get("largeur", dimensions[0] / densite))
    hauteur_vue = float(vue.get("hauteur", dimensions[1] / densite))
    x0 = float(capture["x"]) - marge
    y0 = float(capture["y"]) - marge
    x1 = float(capture["x"]) + float(capture["largeur"]) + marge
    y1 = float(capture["y"]) + float(capture["hauteur"]) + marge

    def elargir(a: float, b: float, voulu: float, borne: float) -> tuple[float, float]:
        voulu = min(voulu, borne)
        if b - a < voulu:
            centre = (a + b) / 2
            a, b = centre - voulu / 2, centre + voulu / 2
        if a < 0:
            a, b = 0.0, b - a
        if b > borne:
            a, b = max(0.0, a - (b - borne)), borne
        return max(0.0, a), min(borne, b)

    x0, x1 = elargir(x0, x1, minimum[0], largeur_vue)
    y0, y1 = elargir(y0, y1, minimum[1], hauteur_vue)
    # Ni bandeau ni colonne : une image lisible dans une page et une fiche
    # (largeur au plus 2,2 fois la hauteur, hauteur au plus 1,4 fois la largeur).
    y0, y1 = elargir(y0, y1, (x1 - x0) / RAPPORT_MAX, hauteur_vue)
    x0, x1 = elargir(x0, x1, (y1 - y0) / RAPPORT_MAX_HAUT, largeur_vue)
    px = [round(v * densite) for v in (x0, y0, x1, y1)]
    px[2] = min(px[2], dimensions[0])
    px[3] = min(px[3], dimensions[1])
    largeur = (px[2] - px[0]) // 2 * 2
    hauteur = (px[3] - px[1]) // 2 * 2
    return px[0], px[1], max(2, largeur), max(2, hauteur)


# ---------------------------------------------------------------------------
# Boutons (CA6)


def boutons_attendus(
    modes: Mapping[str, Any], textes: Mapping[str, Any], mode: str
) -> dict[str, str]:
    """Le bouton cité par chaque étape qui en cite un."""
    resultat = {}
    for etape in modes["modes"][mode]["etapes"]:
        champs = textes_etape(textes, mode, etape["id"])
        if "bouton" in champs:
            resultat[etape["id"]] = str(champs["bouton"])
    return resultat


def normaliser_bouton(texte: str) -> str:
    """Casse, espaces (insécables compris), apostrophes, « + » de tête."""
    texte = texte.replace("’", "'").replace(" ", " ").replace(" ", " ")
    texte = re.sub(r"\s+", " ", texte).strip().casefold()
    return texte.removeprefix("+").strip()


def bouton_note_ok(cite: str, note: str | None) -> bool:
    """Le bouton cité figure dans le texte noté au geste (R2)."""
    if not note:
        return False
    return normaliser_bouton(cite) in normaliser_bouton(note)


# ---------------------------------------------------------------------------
# Pages


def ancre(titre: str) -> str:
    """L'ancre d'un titre, comme GitHub la calcule."""
    texte = titre.strip().lower()
    texte = "".join(c for c in texte if c.isalnum() or c in "-_ ")
    return texte.replace(" ", "-")


def titres_du_guide(langue: str, racine: Path = RACINE) -> dict[str, str]:
    """Les numéros de section du guide (« 4.2 », « 2 ») et leur titre complet."""
    chemin = racine / "docs" / "guide" / GUIDES[langue]
    resultat = {}
    for ligne in chemin.read_text(encoding="utf-8").splitlines():
        correspondance = re.match(r"^#{2,3} ((\d+)(?:\.(\d+))?\.? .+)$", ligne)
        if correspondance:
            numero = correspondance.group(2)
            if correspondance.group(3):
                numero += "." + correspondance.group(3)
            resultat.setdefault(numero, correspondance.group(1))
    return resultat


def _lien_section(langue: str, titre: str) -> str:
    return f"[{titre}](../../guide/{GUIDES[langue]}#{ancre(titre)})"


def page_md(
    modes: Mapping[str, Any],
    textes: Mapping[str, Any],
    mode: str,
    langue: str,
    titres_guide: Mapping[str, str],
) -> str:
    """La page d'un mode (gabarit 7.4)."""
    commun = textes["commun"]
    definition = modes["modes"][mode]
    t = textes["modes"][mode]
    autre = "en" if langue == "fr" else "fr"
    duree = round(duree_prevue_mode(modes, mode))
    sections = ", ".join(
        _lien_section(langue, titres_guide[s]) for s in definition["sections"]
    )
    separateur = " : " if langue == "fr" else ": "
    lignes = [
        f"<!-- {commun['genere']} -->",
        f"# {t['titre']}",
        "",
        f"[{commun['autre_langue']}](../{autre}/{mode}.md) · "
        f"[{commun['index']}](README.md) · {commun['guide']}{separateur}{sections}",
        "",
        str(t["resume"]),
        "",
        f"[![{commun['video'].format(s=duree, titre=t['titre'])}]"
        f"(../../media/modes/{nom_affiche(mode, langue)})]"
        f"({url_video(nom_video(mode, langue))})",
        "",
        f"[{commun['sous_titres']}]({url_video(nom_vtt(mode, langue))})",
    ]
    if enfants(modes, mode):
        lignes += ["", f"[{commun['fiche']}](../fiches/{nom_fiche(mode, langue)})"]
    if "avant" in t:
        lignes += ["", f"## {commun['avant']}", "", str(t["avant"])]
    lignes += ["", f"## {commun['etapes']}", ""]
    for rang, etape in enumerate(definition["etapes"], start=1):
        champs = textes_etape(textes, mode, etape["id"])
        texte = str(champs["sous_titre"])
        point = "" if texte.endswith(("?", "!", "…", ".")) else "."
        ligne = f"{rang}. **{texte}{point}**"
        if "detail" in champs:
            ligne += f" {champs['detail']}"
        alt = commun["etape_image"].format(n=rang, texte=texte)
        lignes += [
            ligne,
            "",
            f"   ![{alt}](../images/{mode}/{nom_capture(rang, langue)})",
            "",
        ]
    if "apres" in t:
        lignes += [f"## {commun['apres']}", "", str(t["apres"]), ""]
    return "\n".join(lignes).rstrip("\n") + "\n"


def index_md(modes: Mapping[str, Any], textes: Mapping[str, Any], langue: str) -> str:
    """L'index d'une langue : les deux publics, titre, résumé, durée."""
    commun = textes["commun"]
    autre = "en" if langue == "fr" else "fr"
    separateur = " : " if langue == "fr" else ": "
    lignes = [
        f"<!-- {commun['genere']} -->",
        f"# {commun['index_titre']}",
        "",
        f"[{commun['autre_langue']}](../{autre}/README.md) · "
        f"[{commun['guide']}](../../guide/{GUIDES[langue]})",
        "",
        str(commun["index_intro"]),
    ]
    for public, cle in (("parents", "index_parents"), ("enfants", "index_enfants")):
        lignes += ["", f"## {commun[cle]}", ""]
        for mode in ids(modes):
            if modes["modes"][mode]["public"] != public:
                continue
            t = textes["modes"][mode]
            duree = commun["index_duree"].format(
                s=round(duree_prevue_mode(modes, mode))
            )
            lignes.append(
                f"- [{t['titre']}]({mode}.md) ({duree}){separateur}{t['resume']}"
            )
    return "\n".join(lignes) + "\n"


def accueil_md(textes: Mapping[str, Mapping[str, Any]]) -> str:
    """``docs/modes-operatoires/README.md`` : deux liens, Français et English."""
    fr, en = textes["fr"]["commun"], textes["en"]["commun"]
    return "\n".join(
        [
            f"<!-- {fr['genere']} -->",
            f"# {fr['index_titre']} · {en['index_titre']}",
            "",
            f"{fr['index_langues']}",
            "",
            f"- [{fr['langue_fr']}](fr/README.md)",
            f"- [{en['langue_en']}](en/README.md)",
            "",
        ]
    )


def pages(
    modes: Mapping[str, Any] | None = None,
    textes: Mapping[str, Mapping[str, Any]] | None = None,
    racine: Path = RACINE,
) -> dict[str, str]:
    """Tous les fichiers de ``docs/modes-operatoires/`` : chemin relatif → texte."""
    modes = modes or lire_modes()
    textes = textes or {lang: lire_textes_modes(lang) for lang in sequences.LANGUES}
    resultat = {"README.md": accueil_md(textes)}
    for langue in sequences.LANGUES:
        titres = titres_du_guide(langue, racine)
        resultat[f"{langue}/README.md"] = index_md(modes, textes[langue], langue)
        for mode in ids(modes):
            resultat[f"{langue}/{mode}.md"] = page_md(
                modes, textes[langue], mode, langue, titres
            )
    return resultat


# ---------------------------------------------------------------------------
# Fiche


INSECABLE = "\u00a0"


def insecables(texte: str) -> str:
    """Espaces insécables du français : « … », et avant ! ? : (aucune coupure là)."""
    texte = texte.replace("« ", "«" + INSECABLE)
    return re.sub(r" ([»!?:;])", INSECABLE + r"\1", texte)


# La page A4 d'une fiche, en mm : 297 de haut, une marge de 12 en haut et en
# bas, le titre (et l'espace sous lui), le pied, l'espace entre deux rangées.
FICHE_HAUTEUR = 297
FICHE_MARGE = 12
FICHE_TITRE = 12
FICHE_ECART_TITRE = 5
FICHE_PIED = 6
FICHE_ECART = 6


def hauteur_rangee_fiche(rangees: int) -> float:
    """La hauteur d'une rangée (mm) : l'espace restant de la page, partagé."""
    reste = (
        FICHE_HAUTEUR
        - 2 * FICHE_MARGE
        - FICHE_TITRE
        - FICHE_ECART_TITRE
        - FICHE_PIED
        - (rangees - 1) * FICHE_ECART
    )
    # Au dixième de mm inférieur, avec 1 mm de sûreté (arrondis de Chromium).
    return int((reste / rangees - 1) * 10) / 10


def fiche_html(
    modes: Mapping[str, Any],
    textes: Mapping[str, Any],
    mode: str,
    langue: str,
    images: Sequence[str],
) -> str:
    """La fiche A4 d'un mode enfant : un numéro, une phrase, une image par étape.

    ``images`` : les noms des images (JPEG) à côté de la page, une par étape.
    Aucune ressource extérieure : la police est celle du système (Noto Sans
    dans le studio).
    """
    etapes = modes["modes"][mode]["etapes"]
    if len(images) != len(etapes):
        raise ValueError(f"{mode} : {len(images)} images pour {len(etapes)} étapes")
    t = textes["modes"][mode]
    cases = []
    for rang, (etape, image) in enumerate(zip(etapes, images, strict=True), start=1):
        phrase = sous_titre(textes, mode, etape["id"])
        cases.append(
            f'<section class="etape"><div class="tete"><span class="numero">{rang}</span>'
            f'<p class="phrase">{insecables(escape(phrase))}</p></div>'
            f'<div class="image"><img src="{escape(image)}" alt="{escape(phrase)}">'
            "</div></section>"
        )
    # Une seule page A4, remplie : chaque rangée reçoit une part égale de
    # l'espace qui reste sous le titre et au-dessus du pied (relecture : une
    # estimation fixe laissait un cinquième de page vide à sept étapes).
    # Dans sa rangée, l'image prend la place que laisse la phrase.
    rangees = -(-len(etapes) // 2)
    hauteur_rangee = hauteur_rangee_fiche(rangees)
    taille_phrase = 20 if rangees <= 3 else 17
    style = """
@page { size: A4; margin: MARGEmm; }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
html, body { margin: 0; padding: 0; }
body { font-family: "Noto Sans", "DejaVu Sans", sans-serif; color: #1b2230; }
h1 { font-size: 28pt; height: TITREmm; line-height: TITREmm; margin: 0 0 ECART_TITREmm;
  white-space: nowrap; overflow: hidden; }
.grille { display: grid; grid-template-columns: 1fr 1fr;
  grid-template-rows: repeat(RANGEES, RANGEEmm); gap: ECARTmm 8mm; }
.etape { break-inside: avoid; display: flex; flex-direction: column; min-height: 0; }
.tete { flex: none; display: flex; align-items: center; gap: 4mm; margin-bottom: 2mm; }
.numero { flex: none; width: 18mm; height: 18mm; border-radius: 50%; background: #7c3aed;
  color: #fff; font-size: 40pt; font-weight: 700; display: flex; align-items: center;
  justify-content: center; line-height: 1; }
.phrase { font-size: PHRASEpt; font-weight: 600; margin: 0; line-height: 1.15; }
.image { flex: 1 1 0; min-height: 0; display: flex; justify-content: center;
  align-items: flex-start; }
img { display: block; max-width: 100%; max-height: 100%; object-fit: contain;
  border: 0.4mm solid #cbd2dc; border-radius: 3mm; background: #e9edf2; }
footer { position: fixed; bottom: 0; left: 0; right: 0; height: PIEDmm; text-align: center;
  font-size: 9pt; color: #4a5568; }
"""
    for nom, valeur in (
        ("ECART_TITRE", FICHE_ECART_TITRE),
        ("MARGE", FICHE_MARGE),
        ("TITRE", FICHE_TITRE),
        ("RANGEES", rangees),
        ("RANGEE", hauteur_rangee),
        ("ECART", FICHE_ECART),
        ("PIED", FICHE_PIED),
        ("PHRASE", taille_phrase),
    ):
        style = style.replace(nom, f"{valeur:g}")
    return (
        f'<!DOCTYPE html>\n<html lang="{langue}"><head><meta charset="utf-8">'
        f"<title>{escape(str(t['titre']))}</title><style>{style}</style></head>"
        f"<body><h1>{escape(str(t['titre']))}</h1>"
        f'<div class="grille">{"".join(cases)}</div>'
        f"<footer>{escape(str(textes['commun']['fiche_pied']))}</footer></body></html>\n"
    )
