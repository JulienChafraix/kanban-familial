"""Montage des modes opératoires (lot P4-c, analyse 9.1 : CA1 à CA5, CA8, CA9,
CA11, CA12, CA17).

Sans ffmpeg ni HA : la structure (``modes.toml``), le plan d'un mode, le VTT,
le cadre des captures, la fiche, les contrôles de ``verifier.py --modes``,
la commande ``refaire.sh`` et la configuration des prises.
"""

from __future__ import annotations

import io
from pathlib import Path
import re
import shutil
import subprocess
import sys
from typing import Any

from PIL import Image
import pytest
import yaml

DEVELOPPEMENT = Path(__file__).parent.parent
VIDEO = DEVELOPPEMENT / "outils" / "video"
E2E = DEVELOPPEMENT / "e2e"
MODES_E2E = E2E / "videos" / "modes"
sys.path[:0] = [str(VIDEO), str(VIDEO.parent)]

import etapes  # noqa: E402
import habillage  # noqa: E402
import modes as atelier_modes  # noqa: E402
import sequences  # noqa: E402
import verifier  # noqa: E402

ORDRE = [
    "parents-01-premier-reglage",
    "parents-02-creer-un-ticket",
    "parents-03-tache-recurrente",
    "parents-04-modeles",
    "parents-05-tablette",
    "parents-06-valider",
    "parents-07-envies",
    "parents-08-notifications",
    "parents-09-langue",
    "enfants-01-qui-es-tu",
    "enfants-02-prendre-une-tache",
    "enfants-03-proposer-une-idee",
    "enfants-04-mes-etoiles",
    # Lot d (P3-n) : à la suite, pour ne pas refaire le lot b.
    "parents-10-assistant",
]


@pytest.fixture(scope="module")
def modes() -> dict[str, Any]:
    return etapes.lire_modes()


@pytest.fixture(scope="module")
def textes() -> dict[str, Any]:
    return etapes.lire_textes_modes("fr")


@pytest.fixture(scope="module")
def montage() -> dict[str, Any]:
    return sequences.lire_montage()


def test_quatorze_modes(modes: dict[str, Any]) -> None:
    """CA2, CA12 : 9 parents, 4 enfants, puis P10 (lot d) ; un lot chacun ; P1 en tête du lot a."""
    assert etapes.ids(modes) == ORDRE
    assert list(modes["modes"]) == ORDRE
    vus = [m for lot in modes["lots"].values() for m in lot]
    assert sorted(vus) == sorted(ORDRE) and len(vus) == len(set(vus))
    assert modes["lots"]["a"][0] == "parents-01-premier-reglage"
    publics = [modes["modes"][m]["public"] for m in ORDRE]
    assert publics == ["parents"] * 9 + ["enfants"] * 4 + ["parents"]
    assert modes["lots"]["d"] == ["parents-10-assistant"]


def test_durees(modes: dict[str, Any]) -> None:
    """CA3 : de 30 à 90 s (P1 : 120 au plus) ; 4 s par étape au moins ; vitesse ≤ 4."""
    reglages = modes["reglages"]
    for mode in ORDRE:
        duree = etapes.duree_prevue_mode(modes, mode)
        maxi = (
            reglages["duree_premier_reglage"]
            if mode == ORDRE[0]
            else reglages["duree"][1]
        )
        assert reglages["duree"][0] <= duree <= maxi, (mode, duree)
        for etape in modes["modes"][mode]["etapes"]:
            assert etape["duree"] >= reglages["duree_min_etape"], (mode, etape["id"])
            assert etape.get("vitesse_max", 3) <= 4
        affiche = modes["modes"][mode]["affiche"]
        assert 1 <= affiche["etape"] <= len(modes["modes"][mode]["etapes"])


def _etapes_appelees(spec: str) -> dict[str, list[str]]:
    """Les étapes posées par chaque prise d'un lot-x.spec.ts, dans l'ordre.

    Une fonction d'aide qui pose des étapes compte à l'endroit de son appel,
    sauf un appel « rapide » (dernier argument ``true``), qui n'en pose pas.
    """
    aides = {}
    for nom, corps in re.findall(
        r"^async function (\w+)\((.*?)^\}$", spec, flags=re.M | re.S
    ):
        trouvees = re.findall(r'\betape\("(\w+)"\)', corps)
        if trouvees:
            aides[nom] = trouvees
    motif = re.compile(
        r'\betape\("(\w+)"\)|\bawait (' + "|".join(aides or ["@"]) + r")\((.*?)\);",
        re.S,
    )
    resultat: dict[str, list[str]] = {}
    blocs = re.split(r'^test\("([\w-]+)"', spec, flags=re.M)
    for nom, corps in zip(blocs[1::2], blocs[2::2], strict=True):
        vues: list[str] = []
        for m in motif.finditer(corps):
            if m.group(1):
                vues.append(m.group(1))
            elif not re.search(r",\s*true\s*$", m.group(3)):
                vues += aides[m.group(2)]
        resultat[nom] = vues
    return resultat


def test_etapes_appelees(modes: dict[str, Any]) -> None:
    """CA1 : chaque étape est posée par la prise de son lot, dans l'ordre de modes.toml."""
    for lot, liste in modes["lots"].items():
        spec = (MODES_E2E / f"lot-{lot}.spec.ts").read_text(encoding="utf-8")
        appelees = _etapes_appelees(spec)
        assert list(appelees) == liste, lot
        for mode in liste:
            attendues = [e["id"] for e in modes["modes"][mode]["etapes"]]
            assert appelees[mode] == attendues, mode


def test_p5_sous_titres_poses_avant_le_geste() -> None:
    """Relecture : en P5, « Mode enfants » est posé avant le toucher sur
    « Tableau », et « l'éditeur » avant le changement de page, pas après."""
    spec = (MODES_E2E / "lot-b.spec.ts").read_text(encoding="utf-8")
    debut = spec.index('demarrer("parents-05-tablette"')
    corps = spec[debut : spec.index("await arreter()", debut)]
    assert corps.index('etape("mode_enfants")') < corps.index(
        '.tete-parametres button.retour"'
    )
    assert corps.index('etape("editeur")') < corps.index("kanban?edit=1")


def test_reparations_ignorees_a_chaque_prise() -> None:
    """Relecture : le badge « 1 » d'une réparation en attente restait sur
    « Paramètres » dans les lots b et c ; chaque prise les ignore au départ."""
    commun = (MODES_E2E / "commun.ts").read_text(encoding="utf-8")
    debut = commun.index("export async function demarrer(")
    corps = commun[debut : commun.index("return courante;", debut)]
    assert "await ignorerReparations();" in corps
    assert corps.index("await ignorerReparations();") < corps.index("Prise.demarrer(")
    assert '"repairs/ignore_issue"' in commun


def test_sortie_mode(modes: dict[str, Any], textes: dict[str, Any]) -> None:
    """CA5 : carton, un segment par étape, légende unique couvrant l'étape, carton de fin."""
    mode = "parents-02-creer-un-ticket"
    sortie = etapes.sortie_mode(modes, textes, mode)
    definitions = sortie.definitions
    liste = modes["modes"][mode]["etapes"]
    assert "carton" in definitions[0] and "carton" in definitions[-1]
    assert len(definitions) == len(liste) + 2
    for rang, (definition, etape) in enumerate(
        zip(definitions[1:-1], liste, strict=True), start=1
    ):
        assert definition["depuis"] == etape["id"]
        suivante = liste[rang]["id"] if rang < len(liste) else "fin"
        assert definition["jusqua"] == suivante
        assert definition["fondu"] == 0
        (legende,) = definition["legendes"]
        assert legende["a"] == 0 and legende["etape"] == rang
        assert legende["duree_legende"] == pytest.approx(etape["duree"] - 0.15)
        assert (
            legende["texte"]
            == textes["modes"][mode]["etapes"][etape["id"]]["sous_titre"]
        )
    assert sequences.duree_prevue(definitions) == etapes.duree_prevue_mode(modes, mode)


def _prise(
    nom: str, ecrans: dict[str, float], reperes: dict[str, float]
) -> dict[str, Any]:
    return {
        "nom": nom,
        "ecrans": {
            e: {
                "fichier": f"{e}.mp4",
                "debut": d,
                "duree": 200.0,
                "largeur": 1920,
                "hauteur": 1200,
            }
            for e, d in ecrans.items()
        },
        "reperes": reperes,
    }


def test_plan_mode(
    modes: dict[str, Any], textes: dict[str, Any], montage: dict[str, Any]
) -> None:
    """Plan réel : une légende par étape, de 0 à la fin moins la pause ; fondus aux bords."""
    mode = "parents-09-langue"
    liste = modes["modes"][mode]["etapes"]
    reperes = {"debut": 0.0}
    t = 1000.0
    for etape in liste:
        reperes[etape["id"]] = t
        t += 1000 * etape["duree"]
    reperes["fin"] = t
    prise = _prise(mode, {"ordinateur": 0.0}, reperes)
    segments = etapes.plan_mode(modes, textes, mode, {mode: prise}, montage, "fr")
    resume = etapes.etapes_du_plan(segments)
    assert [e["rang"] for e in resume] == list(range(1, len(liste) + 1))
    for e, etape in zip(resume, liste, strict=True):
        assert e["legendes"] == 1
        assert e["legende"] == [0.0, pytest.approx(etape["duree"] - 0.15)]
    etapes_seg = [s for s in segments if not s.carton]
    assert etapes_seg[0].fondu_entree > 0 and etapes_seg[-1].fondu_sortie > 0
    assert all(s.fondu_sortie == 0 for s in etapes_seg[:-1])
    assert all(s.vitesse == pytest.approx(1.0) for s in etapes_seg)


def test_segment_ecrans(montage: dict[str, Any]) -> None:
    """CA4 : un écran nommé passe en plein cadre ; ordinateur et téléphone côte à côte."""
    prise = _prise(
        "m",
        {"ordinateur": 0.0, "tablette": 0.0},
        {"debut": 0.0, "a": 1000.0, "b": 7000.0, "fin": 13_000.0},
    )
    definition = {
        "prise": "m",
        "depuis": "a",
        "jusqua": "b",
        "duree": 6,
        "ecrans": ["tablette"],
    }
    segment = sequences.calculer_segment(1, definition, {"m": prise}, montage)
    assert segment.disposition == "seul"
    assert [c.ecran for c in segment.coupes] == ["tablette"]

    prise = _prise(
        "n", {"ordinateur": 0.0, "telephone": 500.0}, {"a": 1000.0, "b": 7000.0}
    )
    definition = {"prise": "n", "depuis": "a", "jusqua": "b", "duree": 6}
    segment = sequences.calculer_segment(1, definition, {"n": prise}, montage)
    assert segment.disposition == "cote_a_cote"
    ordinateur, telephone = segment.coupes
    rects = habillage.rectangles("cote_a_cote", montage["mise_en_page"])
    assert ordinateur.ecran == "ordinateur" and ordinateur.rect == rects["tablette"]
    assert telephone.rect == rects["telephone"]
    # Les cadres de P4-b ne changent pas (CA17).
    assert set(rects) == {"tablette", "telephone"}


def test_vitesse_max(montage: dict[str, Any]) -> None:
    """Une étape répétitive peut aller jusqu'à sa vitesse plafond (4 au plus)."""
    prise = _prise("m", {"ordinateur": 0.0}, {"a": 0.0, "b": 40_000.0})
    base = {"prise": "m", "depuis": "a", "jusqua": "b", "duree": 10}
    assert sequences.calculer_segment(1, base, {"m": prise}, montage).vitesse == 3
    rapide = {**base, "vitesse_max": 4}
    assert sequences.calculer_segment(1, rapide, {"m": prise}, montage).vitesse == 4
    trop = {**base, "vitesse_max": 9}
    assert sequences.calculer_segment(1, trop, {"m": prise}, montage).vitesse == 4


def _resume(textes: dict[str, Any]) -> list[dict[str, Any]]:
    return [
        {
            "rang": 1,
            "debut": 3.0,
            "duree": 5.0,
            "legende": [0.0, 4.85],
            "texte": "Touchez « A & B »",
            "repli": False,
        },
        {
            "rang": 2,
            "debut": 8.0,
            "duree": 6.0,
            "legende": [0.0, 5.85],
            "texte": "x < y",
            "repli": True,
        },
    ]


def test_vtt(textes: dict[str, Any]) -> None:
    """CA8 : en-tête, temps, une réplique par étape, numérotées, échappées."""
    contenu = etapes.vtt(_resume(textes), textes)
    assert contenu.startswith("WEBVTT\n\n")
    assert (
        "etape-1\n00:00:03.000 --> 00:00:07.850\nÉtape 1 · Touchez « A &amp; B »\n"
        in contenu
    )
    assert "etape-2\n00:00:08.000 --> 00:00:13.850\nÉtape 2 · x &lt; y\n" in contenu
    repliques = etapes.lire_vtt(contenu)
    assert [r["id"] for r in repliques] == ["etape-1", "etape-2"]
    assert repliques[1]["fin"] == pytest.approx(13.85)
    assert verifier.controler_vtt(contenu, _resume(textes), textes, 20.0) == []
    assert verifier.controler_vtt(
        contenu, _resume(textes), textes, 10.0
    )  # finit après la vidéo


@pytest.mark.parametrize(
    "mauvais",
    [
        "WEBVT\n\netape-1\n00:00:01.000 --> 00:00:02.000\nx\n",
        "WEBVTT\n\netape-1\n00:00:01.000 -> 00:00:02.000\nx\n",
        "WEBVTT\n\netape-1\n00:00:03.000 --> 00:00:02.000\nx\n",
        "WEBVTT\n\netape-1\n00:00:05.000 --> 00:00:06.000\nx\n\netape-2\n00:00:01.000 --> 00:00:02.000\ny\n",
        "WEBVTT\n\netape-1\n00:00:01.000 --> 00:00:02.000\na --> b\n",
        "WEBVTT\n\netape-1\n00:00:1.000 --> 00:00:02.000\nx\n",
    ],
)
def test_vtt_mal_forme(mauvais: str) -> None:
    with pytest.raises(ValueError):
        etapes.lire_vtt(mauvais)


def test_vtt_decale(textes: dict[str, Any]) -> None:
    contenu = etapes.vtt(_resume(textes), textes).replace(
        "00:00:03.000", "00:00:03.500"
    )
    assert verifier.controler_vtt(contenu, _resume(textes), textes, 20.0)


def test_cadre_capture() -> None:
    """CA9 : cadre CSS → pixels (densités 1,5 et 2), marge, bords, taille minimale."""
    capture = {"x": 100, "y": 100, "largeur": 200, "hauteur": 100,
               "vue": {"largeur": 1280, "hauteur": 800}, "densite": 1.5}  # fmt: skip
    # 200 + 2 × 24 = 248 < 480 : élargi autour du centre (200) ; hauteur 300.
    assert etapes.cadre_capture(capture, (1920, 1200)) == (0, 0, 720, 450)
    grand = {**capture, "x": 600, "y": 300, "largeur": 600, "hauteur": 400}
    assert etapes.cadre_capture(grand, (1920, 1200)) == (864, 414, 972, 672)
    bord = {**capture, "x": 1200, "y": 700, "largeur": 80, "hauteur": 100}
    x, y, w, h = etapes.cadre_capture(bord, (1920, 1200))
    assert x + w <= 1920 and y + h <= 1200 and w >= 720 and h >= 450
    telephone = {"x": 0, "y": 0, "largeur": 390, "hauteur": 300,
                 "vue": {"largeur": 390, "hauteur": 844}, "densite": 2}  # fmt: skip
    x, y, w, h = etapes.cadre_capture(telephone, (780, 1688))
    assert (x, y) == (0, 0) and w == 780 and h == 696
    assert w % 2 == 0 and h % 2 == 0
    # Un bandeau (l'en-tête) devient une image lisible : 2,2 fois plus large
    # que haute au plus.
    bandeau = {**capture, "x": 14, "y": 10, "largeur": 1252, "hauteur": 70}
    x, y, w, h = etapes.cadre_capture(bandeau, (1920, 1200))
    assert y == 0 and w / h <= etapes.RAPPORT_MAX + 0.01
    colonne = {**capture, "x": 600, "y": 50, "largeur": 60, "hauteur": 700}
    x, y, w, h = etapes.cadre_capture(colonne, (1920, 1200))
    assert h / w <= etapes.RAPPORT_MAX_HAUT + 0.01


def test_fiche_html(modes: dict[str, Any], textes: dict[str, Any]) -> None:
    """CA11 : un numéro, une phrase (le sous-titre exact) et une image par étape ; A4."""
    mode = "enfants-02-prendre-une-tache"
    liste = modes["modes"][mode]["etapes"]
    images = [f"{mode}-fr/etape-{i:02d}.jpg" for i in range(1, len(liste) + 1)]
    page = etapes.fiche_html(modes, textes, mode, "fr", images)
    assert "@page { size: A4" in page
    assert page.count('class="numero"') == len(liste)
    for rang, etape in enumerate(liste, start=1):
        phrase = textes["modes"][mode]["etapes"][etape["id"]]["sous_titre"]
        assert f'<span class="numero">{rang}</span>' in page
        # La phrase exacte, sans coupure avant « ! ? : » ni après « (insécables).
        affichee = etapes.insecables(etapes.escape(phrase))
        assert f'<p class="phrase">{affichee}</p>' in page
        assert affichee.replace(etapes.INSECABLE, " ") == etapes.escape(phrase)
        assert images[rang - 1] in page
    assert etapes.insecables("« Fini ! »") == "« Fini ! »"
    assert not re.search(r"https?://", page)
    # Relecture : les rangées se partagent tout l'espace restant de la page
    # (un cinquième de page restait vide à sept étapes), sans la dépasser.
    for rangees in (1, 2, 3, 4):
        hauteur = etapes.hauteur_rangee_fiche(rangees)
        occupe = (
            2 * etapes.FICHE_MARGE
            + etapes.FICHE_TITRE
            + etapes.FICHE_ECART_TITRE
            + etapes.FICHE_PIED
            + rangees * hauteur
            + (rangees - 1) * etapes.FICHE_ECART
        )
        assert etapes.FICHE_HAUTEUR - rangees - 0.5 <= occupe
        assert occupe <= etapes.FICHE_HAUTEUR - rangees + 0.01
    rangees_page = -(-len(liste) // 2)
    assert (
        f"grid-template-rows: repeat({rangees_page}, "
        f"{etapes.hauteur_rangee_fiche(rangees_page):g}mm)"
    ) in page
    assert '<div class="image"><img src=' in page
    assert "max-height: 100%" in page
    sept = etapes.fiche_html(
        modes, textes, "enfants-04-mes-etoiles", "fr", ["x.jpg"] * 7
    )
    assert f"repeat(4, {etapes.hauteur_rangee_fiche(4):g}mm)" in sept
    assert etapes.hauteur_rangee_fiche(4) >= 55
    assert "font-size: 17pt" in sept
    # Le titre tient sur une ligne (28 pt, 186 mm utiles).
    for langue in ("fr", "en"):
        t = etapes.lire_textes_modes(langue)
        for mode in etapes.ids(modes):
            if etapes.enfants(modes, mode):
                assert len(str(t["modes"][mode]["titre"])) <= 34, (langue, mode)
    with pytest.raises(ValueError):
        etapes.fiche_html(modes, textes, mode, "fr", images[:-1])


def test_captures_des_enfants_cadrees() -> None:
    """Relecture : une zone de toute la largeur (la tête de la vue d'un
    enfant) donnait tout le tableau, l'étoile minuscule ; une bulle seule
    coupait l'avatar et le prénom. Les zones réunissent ce qu'il faut voir."""
    spec = (MODES_E2E / "lot-c.spec.ts").read_text(encoding="utf-8")
    assert 'zone: carte.locator("kf-vue-un-enfant .tete-un-enfant") }' not in spec
    assert (
        'zone: [carte.locator("kf-vue-un-enfant .tete-un-enfant kf-avatar"), pastille]'
        in spec
    )
    assert 'capture("bravo", [vue.locator(".tete-un-enfant kf-avatar"), bravo])' in spec
    assert 'zone: [vue.locator(".tete-mes-taches"), prise1]' in spec
    geste = (E2E / "videos" / "outils" / "geste.ts").read_text(encoding="utf-8")
    assert "zone?: Locator | Locator[];" in geste
    assert "async capture(etape: string, zone: Locator | Locator[])" in geste
    # Une zone de toute la largeur (1280 px CSS) prend toute la vue.
    pleine = {"x": 0, "y": 80, "largeur": 1280, "hauteur": 90, "densite": 1.5}
    pleine["vue"] = {"largeur": 1280, "hauteur": 800}
    assert etapes.cadre_capture(pleine, (1920, 1200))[2] == 1920
    # L'avatar et la pastille : un cadre de 480 px CSS, l'étoile lisible.
    serree = {**pleine, "x": 12, "largeur": 230}
    assert etapes.cadre_capture(serree, (1920, 1200))[2] == 720


def test_carte_de_repli_dans_le_cadre() -> None:
    """Relecture : en P8 (ordinateur seul), la carte du texte réel débordait
    à droite du cadre ; côte à côte, elle reste sur le téléphone (P4-b)."""
    montage = sequences.lire_montage()
    ecran = habillage.rectangles("seul", montage["mise_en_page"])["seul"]
    x, y = atelier_modes.place_notification("seul", montage)
    largeur = atelier_modes.LARGEUR_CARTE_NOTIFICATION
    assert ecran.x <= x and x + largeur <= ecran.x + ecran.largeur
    assert ecran.y <= y
    place = montage["mise_en_page"]["notification"]
    assert atelier_modes.place_notification("cote_a_cote", montage) == (
        int(place["x"]),
        int(place["y"]),
    )
    try:
        habillage.chemin_police(True)
    except habillage.ErreurPolice:
        return
    carte = habillage.carte_notification("Titre", "Message", ["Valider"], "Mention")
    assert carte.width == largeur


def _webp(largeur: int, hauteur: int) -> bytes:
    tampon = io.BytesIO()
    Image.new("RGB", (largeur, hauteur), (200, 100, 50)).save(
        tampon, "WEBP", quality=80
    )
    return tampon.getvalue()


def _pdf(pages: int = 1, boite: str = "0 0 595.28 841.89") -> bytes:
    objets = "".join(
        f"{i + 3} 0 obj\n<< /Type /Page /MediaBox [{boite}] >>\nendobj\n"
        for i in range(pages)
    )
    return (
        b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n"
        b"2 0 obj\n<< /Type /Pages /Count 1 >>\nendobj\n"
        + objets.encode()
        + b"trailer\n<< /Root 1 0 R >>\n%%EOF\n"
    )


def test_verifier_modes(
    tmp_path: Path, modes: dict[str, Any], textes: dict[str, Any]
) -> None:
    """CA3 à CA11 : ce que refuse verifier.py --modes."""
    # Étapes : une légende chacune, qui couvre l'étape ; bouton noté.
    bonne = {
        "rang": 1,
        "id": "a",
        "duree": 5.0,
        "legende": [0.0, 4.85],
        "legendes": 1,
        "bouton": "+ Nouveau ticket",
    }
    assert verifier.controler_etapes([bonne], {"a": "Nouveau ticket"}, 0.15) == []
    assert verifier.controler_etapes(
        [{**bonne, "legendes": 0, "legende": None}], {}, 0.15
    )
    assert verifier.controler_etapes([{**bonne, "legende": [0.0, 3.0]}], {}, 0.15)
    assert verifier.controler_etapes(
        [{**bonne, "duree": 3.0, "legende": [0.0, 2.85]}], {}, 0.15
    )
    assert verifier.controler_etapes(
        [{**bonne, "bouton": "Annuler"}], {"a": "Nouveau ticket"}, 0.15
    )
    assert verifier.controler_etapes(
        [{**bonne, "bouton": None}], {"a": "Nouveau ticket"}, 0.15
    )
    # Normalisation : NBSP, apostrophe courbe, casse, « + » de tête.
    assert etapes.bouton_note_ok("Ajouter l'envie", "AJOUTER L’ENVIE · 8 étoiles")
    # Captures : WebP, 1000 px, 100 Ko.
    bonne_image = tmp_path / "ok.webp"
    bonne_image.write_bytes(_webp(800, 500))
    assert verifier.controler_capture(bonne_image, 1000, 102_400) == []
    large = tmp_path / "large.webp"
    large.write_bytes(_webp(1200, 500))
    assert verifier.controler_capture(large, 1000, 102_400)
    assert verifier.controler_capture(bonne_image, 1000, 10)
    # PDF : une page A4, en-tête, fin, poids.
    assert verifier.controler_pdf(_pdf(), 1_000_000) == []
    assert verifier.controler_pdf(_pdf(pages=2), 1_000_000)
    assert verifier.controler_pdf(_pdf(boite="0 0 612 792"), 1_000_000)
    assert verifier.controler_pdf(_pdf()[5:], 1_000_000)
    assert verifier.controler_pdf(_pdf(), 100)
    # Tout manque : chaque mode du lot est en écart.
    lignes, erreurs, _ = verifier.verifier_modes(
        tmp_path, "fr", "c", sonde=lambda _: {}
    )
    assert len(lignes) == 4 and any("absent" in e for e in erreurs)


def test_sous_titre_etape_dessine() -> None:
    """Le sous-titre d'étape tient dans la bande ; trop long, il est refusé."""
    image = habillage.sous_titre_etape("Étape 3 ·", "Touchez « Nouveau ticket »")
    assert image.size == (habillage.LARGEUR, 135)
    assert image.getbbox() is not None
    with pytest.raises(ValueError):
        habillage.sous_titre_etape("Étape 3 ·", "mot " * 40)


def test_glyphes_absents_refuses() -> None:
    """Un caractère hors police (carré .notdef à l'écran) est refusé au dessin."""
    try:
        habillage.chemin_police()
    except habillage.ErreurPolice:
        pytest.skip("aucune police sur ce poste")
    assert habillage.glyphes_absents("Touchez « Tableau » › ·") == []
    assert habillage.glyphes_absents("a\ue000b") == []  # le témoin lui-même
    # U+0378 n'est attribué à aucun caractère : aucune police ne l'a. (Pas un
    # emoji : DejaVu Sans, la police du runner de la CI, dessine U+1F600.)
    assert habillage.glyphes_absents("x\u0378y") == ["\u0378"]
    with pytest.raises(ValueError, match=r"U\+0378"):
        habillage.legende("Bravo \u0378")
    with pytest.raises(ValueError, match=r"U\+0378"):
        habillage.sous_titre_etape("Étape 1 ·", "Bravo \u0378")


def test_tous_les_sous_titres_dans_la_police() -> None:
    """Constat de relecture : chaque sous-titre (P4-c) et chaque légende (P4-b)
    se dessine sans carré .notdef, dans la police du montage (sautée sans police).

    Le studio utilise Noto Sans, qui n'a ni « ← » ni « ★ » ; le poste local
    peut en utiliser une autre : le test vaut pour celle qu'il trouve.
    """
    try:
        habillage.chemin_police()
        habillage.chemin_police(True)
    except habillage.ErreurPolice:
        pytest.skip("aucune police sur ce poste")
    modes = etapes.lire_modes()
    for langue in sequences.LANGUES:
        textes = etapes.lire_textes_modes(langue)
        forme = str(textes["commun"]["etape"])
        prefixe = forme.format(n=13, texte="").strip()
        assert habillage.glyphes_absents(prefixe, gras=True) == [], (langue, prefixe)
        vus = [str(v) for v in textes["commun"].values()]
        for mode in etapes.ids(modes):
            for etape in modes["modes"][mode]["etapes"]:
                champs = textes["modes"][mode]["etapes"][etape["id"]]
                vus += [str(champs["sous_titre"])]
                vus += (
                    [str(champs["sous_titre_repli"])]
                    if "sous_titre_repli" in champs
                    else []
                )
        p4b = sequences.lire_textes(langue)
        vus += [str(v) for v in p4b["legendes"].values()]
        vus += [str(v) for v in p4b["notification"].values()]
        for texte in vus:
            assert habillage.glyphes_absents(texte) == [], (langue, texte)


def test_refaire_cibles() -> None:
    """CA12 : sans cible, la présentation ; une cible inconnue est refusée ; « modes » enchaîne a, b, c."""
    script = (VIDEO / "refaire.sh").read_text(encoding="utf-8")
    assert 'cible="${2:-presentation}"' in script
    assert "modes-a | modes-b | modes-c | modes-d)" in script
    assert 'modes) lot="tout" ;;' in script
    assert (
        "playwright.videos.config.ts" in script
        and "playwright.modes.config.ts" in script
    )
    config = (E2E / "playwright.modes.config.ts").read_text(encoding="utf-8")
    assert '["a", "b", "c", "d"]' in config
    bash = shutil.which("bash")
    if bash is None:
        pytest.skip("bash absent")
    resultat = subprocess.run(
        [bash, str(VIDEO / "refaire.sh"), "fr", "inconnue"],
        capture_output=True,
        text=True,
    )
    assert resultat.returncode == 2 and "Cible inconnue" in resultat.stderr
    entree = (VIDEO / "studio" / "entree.sh").read_text(encoding="utf-8")
    assert 'refaire.sh "$langue" "${2:-presentation}"' in entree


def test_config_separee() -> None:
    """CA17, R12 : la configuration des vidéos ne ramasse pas les prises des modes."""
    videos = (E2E / "playwright.videos.config.ts").read_text(encoding="utf-8")
    assert 'testMatch: "prises.spec.ts"' in videos
    config = (E2E / "playwright.modes.config.ts").read_text(encoding="utf-8")
    assert 'testDir: "videos/modes"' in config
    assert 'outputDir: "test-results-modes"' in config


def test_delai_global_des_prises() -> None:
    """Relecture : en CI, un lot des modes s'arrête bien avant le délai du job
    (80 min), pour que les étapes « always() » (purge, dépôts) tournent."""
    config = (E2E / "playwright.modes.config.ts").read_text(encoding="utf-8")
    trouve = re.search(
        r'globalTimeout: \(CI && LOT !== "modes" \? (\d+) : (\d+)\) \* 60 \* 1000',
        config,
    )
    assert trouve, "globalTimeout attendu selon CI et le lot"
    par_lot, complet = int(trouve.group(1)), int(trouve.group(2))
    assert par_lot <= 45 and complet == 75
    workflow = yaml.safe_load(
        (DEVELOPPEMENT.parent / ".github/workflows/videos.yml").read_text(
            encoding="utf-8"
        )
    )
    job = int(workflow["jobs"]["videos"]["timeout-minutes"])
    assert job - par_lot >= 30, (job, par_lot)


def test_cles_des_cartons_resolues(
    modes: dict[str, Any], textes: dict[str, Any]
) -> None:
    """Les clés « mo.… » des cartons se lisent comme celles de P4-b."""
    espace = {etapes.ESPACE: etapes.a_plat(textes)}
    for mode in ORDRE:
        sortie = etapes.sortie_mode(modes, textes, mode)
        for definition in sortie.definitions:
            for cle in definition.get("carton", []):
                assert sequences.texte(espace, cle)
    with pytest.raises(sequences.ErreurMontage):
        sequences.texte(espace, "mo.modes.inconnu.titre")


def test_captures_manquantes() -> None:
    """Un mode sans image notée, ou dont l'écran manque, est signalé (sauté si tolérant)."""
    import modes as modes_cli

    prise = {"ecrans": {"ordinateur": {}}}
    entree = {
        "etapes": [
            {"id": "a", "capture": {"ecran": "ordinateur"}},
            {"id": "b"},
            {"id": "c", "capture": {"ecran": "telephone"}},
        ]
    }
    assert modes_cli.captures_manquantes(entree, prise) == [
        "b : aucune capture notée",
        "c : écran telephone absent de la prise",
    ]
    assert modes_cli.captures_manquantes({"etapes": entree["etapes"][:1]}, prise) == []
