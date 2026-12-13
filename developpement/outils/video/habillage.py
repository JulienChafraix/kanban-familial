"""Habillage des vidéos avec Pillow (lot P4-b, analyse 4.4 et 5.3).

Chaque texte devient une image (PNG transparent), superposée ensuite par
ffmpeg : on n'utilise pas le filtre ``drawtext`` (échappements, libfreetype).
Aucun texte n'est écrit ici : ils viennent de ``textes/<langue>.toml``.

- carton : titre, sous-titre, icône de l'intégration, sur le fond ;
- légende : une pastille blanche, texte sombre de 42 px, 56 caractères par
  ligne et 2 lignes au plus, dans la bande du bas ;
- cadres neutres autour des écrans (coins arrondis, bordure, ombre ; aucune
  marque) : un fond avec les ombres, et un calque du dessus qui arrondit les
  coins et trace la bordure ;
- carte de notification : le texte réel reçu, avec sa mention ;
- image fixe d'un clip : 1280×720, marque « lecture » au centre et durée.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from functools import cache
from pathlib import Path
import textwrap

from PIL import Image, ImageDraw, ImageFilter, ImageFont

RACINE = Path(__file__).resolve().parents[2]
ICONE = RACINE / "custom_components" / "kanban_familial" / "brand" / "icon@2x.png"

LARGEUR = 1920
HAUTEUR = 1080
FOND = (0xE9, 0xED, 0xF2)
TEXTE = (0x1B, 0x22, 0x30)
TEXTE_DOUX = (0x4A, 0x55, 0x68)
BORDURE = (0x2B, 0x33, 0x40)

CARACTERES_PAR_LIGNE = 56
MARGE_CARTE = 20
LIGNES_MAX = 2
TAILLE_LEGENDE = 42

# Polices : Noto Sans (fonts-noto-core), puis DejaVu, puis Liberation (celle
# qu'installe « playwright install --with-deps ») ; Arial pour un essai local.
POLICES: dict[bool, tuple[str, ...]] = {
    False: (
        "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
        "/Library/Fonts/Arial.ttf",
        "C:/Windows/Fonts/arial.ttf",
    ),
    True: (
        "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        "/Library/Fonts/Arial Bold.ttf",
        "C:/Windows/Fonts/arialbd.ttf",
    ),
}


class ErreurPolice(Exception):
    """Aucune police utilisable."""


_police_forcee: dict[bool, Path] = {}


def forcer_police(regular: Path | None, gras: Path | None = None) -> None:
    """``--police`` : une police donnée (et sa graisse, sinon la même)."""
    _police_forcee.clear()
    police.cache_clear()
    _rendu.cache_clear()
    if regular is not None:
        _police_forcee[False] = regular
        _police_forcee[True] = gras or regular


def chemin_police(gras: bool = False) -> Path:
    """Le fichier de la police ; ErreurPolice s'il n'y en a aucune."""
    if gras in _police_forcee:
        return _police_forcee[gras]
    for candidat in POLICES[gras]:
        if Path(candidat).is_file():
            return Path(candidat)
    raise ErreurPolice(
        "Aucune police trouvée (Noto Sans, DejaVu, Liberation) : "
        "installer fonts-noto-core ou passer --police."
    )


@cache
def police(taille: int, gras: bool = False) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(chemin_police(gras)), taille)


# Un caractère que la police n'a pas se dessine comme le glyphe .notdef (un
# carré) : Noto Sans, par exemple, n'a ni « ← » ni « ★ ». U+E000 (zone
# privée) n'existe dans aucune des polices retenues et donne ce glyphe.
_HORS_POLICE = "\ue000"


@cache
def _rendu(caractere: str, taille: int, gras: bool) -> bytes:
    image = Image.new("L", (2 * taille, 2 * taille), 0)
    ImageDraw.Draw(image).text(
        (taille // 4, taille // 4), caractere, font=police(taille, gras), fill=255
    )
    return image.tobytes()


def glyphes_absents(
    texte: str, gras: bool = False, taille: int = TAILLE_LEGENDE
) -> list[str]:
    """Les caractères de ``texte`` que la police dessine comme .notdef."""
    carre = _rendu(_HORS_POLICE, taille, gras)
    if not any(carre):
        return []  # .notdef vide : rien à comparer
    return sorted(
        {
            c
            for c in texte
            if not c.isspace()
            and c != _HORS_POLICE
            and _rendu(c, taille, gras) == carre
        }
    )


def verifier_glyphes(texte: str, gras: bool = False) -> None:
    """ValueError si un caractère de ``texte`` manque à la police (un carré)."""
    absents = glyphes_absents(texte, gras)
    if absents:
        noms = ", ".join(f"U+{ord(c):04X}" for c in absents)
        raise ValueError(
            f"caractère absent de la police {chemin_police(gras).name} ({noms}) : {texte}"
        )


# Espaces insécables de la typographie française : « » ne se retrouvent
# jamais seuls en début ou en fin de ligne, ni « ? », « ! » et « : ».
NBSP = "\u00a0"
INSECABLES = (
    ("« ", "«" + NBSP),
    (" »", NBSP + "»"),
    (" ?", NBSP + "?"),
    (" !", NBSP + "!"),
    (" :", NBSP + ":"),
)


def envelopper(texte: str, largeur: int = CARACTERES_PAR_LIGNE) -> list[str]:
    """Coupe un texte en lignes de ``largeur`` caractères au plus (mots entiers).

    ``textwrap`` ne coupe qu'aux espaces ASCII : les espaces insécables tiennent.
    """
    for avant, apres in INSECABLES:
        texte = texte.replace(avant, apres)
    return textwrap.wrap(texte, width=largeur, break_long_words=False) or [""]


@dataclass(frozen=True)
class Rect:
    x: int
    y: int
    largeur: int
    hauteur: int
    rayon: int


def rectangles(disposition: str, mise_en_page: dict) -> dict[str, Rect]:
    """Les rectangles des écrans d'une disposition (« seul » ou « cote_a_cote »)."""
    haut = int(mise_en_page["contenu_haut"])
    hauteur = int(mise_en_page["contenu_hauteur"])
    if disposition == "cote_a_cote":
        c = mise_en_page["cote_a_cote"]
        return {
            "tablette": Rect(
                int(c["tablette_x"]), haut, int(c["tablette_largeur"]), hauteur, 18
            ),
            "telephone": Rect(
                int(c["telephone_x"]), haut, int(c["telephone_largeur"]), hauteur, 34
            ),
        }
    s = mise_en_page["seul"]
    return {"seul": Rect(int(s["x"]), haut, int(s["largeur"]), hauteur, 18)}


def fond(rects: Sequence[Rect]) -> Image.Image:
    """Le fond de la toile, avec l'ombre douce de chaque écran."""
    image = Image.new("RGB", (LARGEUR, HAUTEUR), FOND)
    ombre = Image.new("L", (LARGEUR, HAUTEUR), 0)
    dessin = ImageDraw.Draw(ombre)
    for r in rects:
        dessin.rounded_rectangle(
            (r.x, r.y + 8, r.x + r.largeur, r.y + r.hauteur + 10), r.rayon, fill=90
        )
    ombre = ombre.filter(ImageFilter.GaussianBlur(14))
    noir = Image.new("RGB", (LARGEUR, HAUTEUR), (0x55, 0x60, 0x70))
    image.paste(noir, (0, 0), ombre)
    return image


def cadre(rects: Sequence[Rect]) -> Image.Image:
    """Calque du dessus : coins arrondis (couleur du fond) et bordure sombre.

    Transparent partout ailleurs : le fond, les ombres et les écrans restent.
    """
    calque = Image.new("RGBA", (LARGEUR, HAUTEUR), (0, 0, 0, 0))
    coins = Image.new("L", (LARGEUR, HAUTEUR), 0)
    dessin = ImageDraw.Draw(coins)
    for r in rects:
        boite = (r.x, r.y, r.x + r.largeur - 1, r.y + r.hauteur - 1)
        dessin.rectangle(boite, fill=255)
        dessin.rounded_rectangle(boite, r.rayon, fill=0)
    calque.paste(Image.new("RGBA", calque.size, (*FOND, 255)), (0, 0), coins)
    bord = ImageDraw.Draw(calque)
    for r in rects:
        bord.rounded_rectangle(
            (r.x - 1, r.y - 1, r.x + r.largeur, r.y + r.hauteur),
            r.rayon + 1,
            outline=(*BORDURE, 255),
            width=2,
        )
    return calque


def legende(texte: str, hauteur: int = 135) -> Image.Image:
    """Une légende : pastille blanche centrée dans la bande du bas."""
    lignes = envelopper(texte)
    if len(lignes) > LIGNES_MAX:
        raise ValueError(f"légende trop longue ({len(lignes)} lignes) : {texte}")
    verifier_glyphes(texte)
    fonte = police(TAILLE_LEGENDE)
    image = Image.new("RGBA", (LARGEUR, hauteur), (0, 0, 0, 0))
    dessin = ImageDraw.Draw(image)
    interligne = int(TAILLE_LEGENDE * 1.25)
    largeurs = [dessin.textlength(ligne, font=fonte) for ligne in lignes]
    largeur = int(max(largeurs)) + 2 * 40
    haut_texte = interligne * len(lignes)
    hauteur_pastille = haut_texte + 2 * 16
    x0 = (LARGEUR - largeur) // 2
    y0 = (hauteur - hauteur_pastille) // 2
    ombre = Image.new("L", image.size, 0)
    ImageDraw.Draw(ombre).rounded_rectangle(
        (x0, y0 + 4, x0 + largeur, y0 + hauteur_pastille + 4), 26, fill=70
    )
    ombre = ombre.filter(ImageFilter.GaussianBlur(6))
    image.paste(Image.new("RGBA", image.size, (20, 24, 32, 255)), (0, 0), ombre)
    dessin.rounded_rectangle(
        (x0, y0, x0 + largeur, y0 + hauteur_pastille), 26, fill=(255, 255, 255, 245)
    )
    for rang, ligne in enumerate(lignes):
        largeur_ligne = largeurs[rang]
        dessin.text(
            ((LARGEUR - largeur_ligne) / 2, y0 + 16 + rang * interligne + 2),
            ligne,
            font=fonte,
            fill=(*TEXTE, 255),
        )
    return image


def sous_titre_etape(prefixe: str, texte: str, hauteur: int = 135) -> Image.Image:
    """Lot P4-c : le sous-titre d'une étape, « Étape N · texte ».

    La même pastille que ``legende`` (bande du bas, 42 px, 56 caractères par
    ligne, deux lignes au plus), avec le préfixe « Étape N · » en gras.
    """
    complet = f"{prefixe} {texte}" if prefixe else texte
    lignes = envelopper(complet)
    if len(lignes) > LIGNES_MAX:
        raise ValueError(f"sous-titre trop long ({len(lignes)} lignes) : {complet}")
    verifier_glyphes(prefixe, gras=True)
    verifier_glyphes(texte)
    fonte = police(TAILLE_LEGENDE)
    grasse = police(TAILLE_LEGENDE, True)
    image = Image.new("RGBA", (LARGEUR, hauteur), (0, 0, 0, 0))
    dessin = ImageDraw.Draw(image)
    interligne = int(TAILLE_LEGENDE * 1.25)
    # Chaque ligne en morceaux (texte, police) : le préfixe en gras.
    morceaux: list[list[tuple[str, ImageFont.FreeTypeFont]]] = []
    for rang, ligne in enumerate(lignes):
        if rang == 0 and prefixe and ligne.startswith(prefixe):
            morceaux.append([(prefixe, grasse), (ligne[len(prefixe) :], fonte)])
        else:
            morceaux.append([(ligne, fonte)])
    largeurs = [
        sum(dessin.textlength(m, font=f) for m, f in ligne) for ligne in morceaux
    ]
    largeur = int(max(largeurs)) + 2 * 40
    hauteur_pastille = interligne * len(lignes) + 2 * 16
    x0 = (LARGEUR - largeur) // 2
    y0 = (hauteur - hauteur_pastille) // 2
    ombre = Image.new("L", image.size, 0)
    ImageDraw.Draw(ombre).rounded_rectangle(
        (x0, y0 + 4, x0 + largeur, y0 + hauteur_pastille + 4), 26, fill=70
    )
    ombre = ombre.filter(ImageFilter.GaussianBlur(6))
    image.paste(Image.new("RGBA", image.size, (20, 24, 32, 255)), (0, 0), ombre)
    dessin.rounded_rectangle(
        (x0, y0, x0 + largeur, y0 + hauteur_pastille), 26, fill=(255, 255, 255, 245)
    )
    for rang, ligne in enumerate(morceaux):
        x = (LARGEUR - largeurs[rang]) / 2
        y = y0 + 16 + rang * interligne + 2
        for morceau, police_morceau in ligne:
            dessin.text((x, y), morceau, font=police_morceau, fill=(*TEXTE, 255))
            x += dessin.textlength(morceau, font=police_morceau)
    return image


def largeur_legende(texte: str) -> int:
    """Largeur de la pastille d'une légende (pour les tests : ≤ 1800 px)."""
    fonte = police(TAILLE_LEGENDE)
    dessin = ImageDraw.Draw(Image.new("RGBA", (8, 8)))
    return int(max(dessin.textlength(li, font=fonte) for li in envelopper(texte))) + 80


def _icone(taille: int) -> Image.Image | None:
    if not ICONE.is_file():
        return None
    with Image.open(ICONE) as ouverte:
        return ouverte.convert("RGBA").resize(
            (taille, taille), Image.Resampling.LANCZOS
        )


def carton(lignes: Sequence[tuple[str, str]], style: str = "titre") -> Image.Image:
    """Un carton plein écran. ``lignes`` : (texte, rôle) avec le rôle parmi
    « titre », « sous_titre », « texte », « adresse » et « marque »."""
    image = Image.new("RGB", (LARGEUR, HAUTEUR), FOND)
    dessin = ImageDraw.Draw(image)
    tailles = {
        "titre": (104 if style == "titre" else 84, True, TEXTE),
        "sous_titre": (50, False, TEXTE_DOUX),
        "texte": (52, False, TEXTE),
        "adresse": (40, False, TEXTE_DOUX),
        "marque": (38, True, TEXTE_DOUX),
    }
    rendus = []
    for texte, role in lignes:
        taille, gras, couleur = tailles[role]
        fonte = police(taille, gras)
        rendus.append((texte, fonte, couleur, int(taille * 1.45)))
    icone = _icone(150 if style == "titre" else 110) if style != "clip" else None
    hauteur_totale = sum(h for *_, h in rendus) + (
        (icone.height + 40) if icone is not None else 0
    )
    y = (HAUTEUR - hauteur_totale) // 2
    if icone is not None:
        image.paste(icone, ((LARGEUR - icone.width) // 2, y), icone)
        y += icone.height + 40
    for texte, fonte, couleur, hauteur in rendus:
        largeur = dessin.textlength(texte, font=fonte)
        dessin.text(((LARGEUR - largeur) / 2, y), texte, font=fonte, fill=couleur)
        y += hauteur
    return image


def carte_notification(
    titre: str, message: str, boutons: Sequence[str], mention: str, largeur: int = 378
) -> Image.Image:
    """Le texte réel d'une notification, dans une carte neutre (aucune marque)."""
    petite = police(19, True)
    fonte_titre = police(24, True)
    fonte = police(22)
    lignes_message = envelopper(message, 30)[:4]
    lignes_titre = envelopper(titre, 26)[:2]
    hauteur = (
        22
        + 30
        + 34 * len(lignes_titre)
        + 31 * len(lignes_message)
        + (58 if boutons else 10)
        + 18
    )
    m = MARGE_CARTE
    image = Image.new("RGBA", (largeur + 2 * m, hauteur + 2 * m), (0, 0, 0, 0))
    ombre = Image.new("L", image.size, 0)
    ImageDraw.Draw(ombre).rounded_rectangle(
        (m, m + 4, largeur + m, hauteur + m + 4), 22, fill=100
    )
    ombre = ombre.filter(ImageFilter.GaussianBlur(6))
    image.paste(Image.new("RGBA", image.size, (20, 24, 32, 255)), (0, 0), ombre)
    dessin = ImageDraw.Draw(image)
    dessin.rounded_rectangle(
        (m, m, largeur + m, hauteur + m),
        22,
        fill=(255, 255, 255, 250),
        outline=(*BORDURE, 255),
        width=2,
    )
    x = m + 22
    y = m + 20
    dessin.text((x, y), mention.upper(), font=petite, fill=(0x6B, 0x72, 0x80, 255))
    y += 32
    for ligne in lignes_titre:
        dessin.text((x, y), ligne, font=fonte_titre, fill=(*TEXTE, 255))
        y += 34
    for ligne in lignes_message:
        dessin.text((x, y), ligne, font=fonte, fill=(*TEXTE_DOUX, 255))
        y += 31
    if boutons:
        y += 10
        bx = x
        for bouton in boutons[:2]:
            largeur_bouton = int(dessin.textlength(bouton, font=petite)) + 32
            dessin.rounded_rectangle(
                (bx, y, bx + largeur_bouton, y + 38),
                19,
                outline=(*BORDURE, 255),
                width=2,
            )
            dessin.text((bx + 16, y + 8), bouton, font=petite, fill=(*TEXTE, 255))
            bx += largeur_bouton + 12
    return image


def duree_lisible(secondes: float) -> str:
    """« 0:28 » pour 28 secondes."""
    total = round(secondes)
    return f"{total // 60}:{total % 60:02d}"


def affiche(image: Image.Image, duree: float) -> Image.Image:
    """Image fixe d'un clip : 1280×720, rond « lecture » au centre, durée en bas."""
    base = image.convert("RGB").resize((1280, 720), Image.Resampling.LANCZOS)
    calque = Image.new("RGBA", base.size, (0, 0, 0, 0))
    dessin = ImageDraw.Draw(calque)
    cx, cy, rayon = 640, 360, 74
    dessin.ellipse(
        (cx - rayon - 4, cy - rayon - 2, cx + rayon + 4, cy + rayon + 6),
        fill=(0, 0, 0, 60),
    )
    dessin.ellipse(
        (cx - rayon, cy - rayon, cx + rayon, cy + rayon), fill=(255, 255, 255, 191)
    )
    dessin.polygon(
        [(cx - 22, cy - 34), (cx - 22, cy + 34), (cx + 36, cy)],
        fill=(*TEXTE, 255),
    )
    texte = duree_lisible(duree)
    fonte = police(30, True)
    largeur = int(dessin.textlength(texte, font=fonte)) + 28
    x1, y1 = 1280 - 24, 720 - 24
    dessin.rounded_rectangle(
        (x1 - largeur, y1 - 46, x1, y1), 12, fill=(17, 21, 28, 210)
    )
    dessin.text(
        (x1 - largeur + 14, y1 - 42), texte, font=fonte, fill=(255, 255, 255, 255)
    )
    return Image.alpha_composite(base.convert("RGBA"), calque).convert("RGB")
