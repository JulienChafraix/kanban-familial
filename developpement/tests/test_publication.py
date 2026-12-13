"""Garde-fou de publication (lot P4, analyse 3.1.4 et 3.7).

Première partie (étape 2, CA4) : les contournements Windows de
``developpement/outils/windows/`` ne servent qu'aux tests sur un poste
Windows. Ils n'entrent jamais dans l'intégration ni dans la CI.

Seconde partie (étape 7, CA21, analyse 3.7) : les fichiers publiés (README,
journal des versions, guides, intégration, vitrine HACS, workflows) ne
contiennent ni adresse IP privée, ni nom d'hôte de la maison, ni chemin du
poste, ni adresse e-mail (sauf ``noreply``), ni jeton. Les images des guides
sont en WebP ou en PNG, de 1280 px de large et 250 Ko au plus, sans
métadonnées ; chaque lien relatif des documents publiés mène à un fichier qui
existe, et chaque image a un texte alternatif.

Les vrais prénoms ne sont pas cherchés ici (ils ne quittent jamais le poste) :
``test_donnees_neutres.py`` et l'audit local s'en chargent.
"""

from __future__ import annotations

import io
import ipaddress
from pathlib import Path
import re
import struct

from PIL import Image, PngImagePlugin
import pytest

DEVELOPPEMENT = Path(__file__).parent.parent
DEPOT = DEVELOPPEMENT.parent
INTEGRATION = DEVELOPPEMENT / "custom_components" / "kanban_familial"
WORKFLOWS = DEPOT / ".github" / "workflows"

# Noms écrits en morceaux : ce fichier ne se signale pas lui-même s'il est un
# jour analysé.
MOTIF_CONTOURNEMENTS = re.compile(
    "|".join(
        (
            "outils" + r"[/\\]" + "windows",
            "shim_" + "windows",
            r"\bfcntl" + r"\.py\b",
            r"\bresource" + r"\.py\b",
        )
    )
)


def _citations(chemins: list[Path]) -> list[str]:
    trouves = []
    for chemin in chemins:
        try:
            texte = chemin.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue  # binaire (icône)
        for numero, ligne in enumerate(texte.splitlines(), start=1):
            if MOTIF_CONTOURNEMENTS.search(ligne):
                trouves.append(f"{chemin.relative_to(DEPOT)}:{numero}")
    return trouves


def test_motif_contournements() -> None:
    """Le motif trouve chaque contournement, et rien d'autre."""
    for texte in (
        "PYTHONPATH=outils/windows",
        r"developpement\outils\windows\fcntl.py",
        "pytest -p shim_" + "windows_pytest",
        "copie de resource" + ".py",
    ):
        assert MOTIF_CONTOURNEMENTS.search(texte), texte
    for texte in ("outils/paquet.py", "import resources", "windows-latest"):
        assert not MOTIF_CONTOURNEMENTS.search(texte), texte


def test_aucun_contournement_dans_les_workflows() -> None:
    """CA4 : aucun workflow ne cite les contournements Windows."""
    workflows = sorted(WORKFLOWS.glob("*.yml"))
    assert workflows, "aucun workflow trouvé"
    assert _citations(workflows) == []


def test_aucun_contournement_dans_l_integration() -> None:
    """CA4 : aucun fichier de l'intégration ne cite les contournements Windows."""
    fichiers = sorted(
        chemin
        for chemin in INTEGRATION.rglob("*")
        if chemin.is_file() and "__pycache__" not in chemin.parts
    )
    assert fichiers, "aucun fichier de l'intégration trouvé"
    assert _citations(fichiers) == []


# ---------------------------------------------------------------------------
# Seconde partie (étape 7, CA21) : les fichiers publiés.

DOCS = DEPOT / "docs"
IMAGES_GUIDE = DOCS / "guide" / "images"
VITRINE = DEPOT / "custom_components"

# Fichiers lus par tout visiteur du dépôt public, ou installés chez lui.
FICHIERS_PUBLIES_RACINE = ("README.md", "CHANGELOG.md", "LICENSE", "hacs.json")
FICHIERS_PUBLIES_DEVELOPPEMENT = (
    "README.md",
    "mise-en-service.md",
    "frontend/README.md",
    "frontend/CREDITS.md",
)

# Adresses de documentation (RFC 5737) et boucle locale : permises.
RESEAUX_PERMIS = tuple(
    ipaddress.ip_network(r)
    for r in ("127.0.0.0/8", "192.0.2.0/24", "198.51.100.0/24", "203.0.113.0/24")
)
MOTIF_IPV4 = re.compile(r"(?<![\w.])(?:\d{1,3}\.){3}\d{1,3}(?![\w.])")
MOTIFS_INTERDITS: dict[str, re.Pattern[str]] = {
    # Un nom d'hôte termine son jeton : « serveur.lan. » en fin de phrase est
    # trouvé, mais pas « pipe-wrench.home.home-variant », liste d'icônes mdi
    # que le minifieur écrit pointée ("…".split(".")) dans le bundle.
    "nom d'hôte": re.compile(
        r"\b[\w-]+(?:\.[\w-]+)*\.(?:local|lan|home|internal)(?![\w-]|\.[\w-])"
        # RFC 8375 : « home.arpa » est réservé aux réseaux domestiques.
        r"|\b[\w-]+(?:\.[\w-]+)*\.home\.arpa\b"
        r"|\b[\w-]+\.(?:ui\.)?nabu\.casa\b"
        r"|\b[\w-]+\.duckdns\.org\b",
        re.IGNORECASE,
    ),
    "chemin du poste": re.compile(
        r"\b[A-Za-z]:[\\/](?:Users|Dev)\b"
        r"|\bAppData\b"
        r"|/home/(?!runner/)[\w.-]+/"
        r"|/Users/[\w.-]+/"
    ),
    # Une adresse e-mail ; « icon@2x.png » n'en est pas une.
    "adresse e-mail": re.compile(
        r"[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[A-Za-z]{2,}\b(?<!\.png)(?<!\.webp)(?<!\.svg)"
    ),
    "jeton": re.compile(
        r"eyJ[\w-]{8,}\.eyJ[\w-]{8,}"
        r"|\bgh[opsu]_[A-Za-z0-9]{20,}"
        r"|\bgithub_pat_\w{20,}"
        r"|-----BEGIN"
    ),
}

# Exceptions explicites et commentées : (motif, texte permis). Aucune pour
# l'instant.
EXCEPTIONS: tuple[tuple[str, str], ...] = ()


def fichiers_publies() -> list[Path]:
    """README, journal, guides, intégration, vitrine HACS et workflows."""
    fichiers = [DEPOT / nom for nom in FICHIERS_PUBLIES_RACINE]
    fichiers += [DEVELOPPEMENT / nom for nom in FICHIERS_PUBLIES_DEVELOPPEMENT]
    for dossier in (DOCS, VITRINE, INTEGRATION):
        fichiers += [p for p in dossier.rglob("*") if p.is_file()]
    fichiers += sorted(WORKFLOWS.glob("*.yml"))
    return sorted({p for p in fichiers if p.is_file() and "__pycache__" not in p.parts})


def problemes(texte: str) -> list[tuple[str, str]]:
    """(motif, extrait) de chaque élément interdit d'un texte."""
    trouves: list[tuple[str, str]] = []
    for brut in MOTIF_IPV4.findall(texte):
        try:
            adresse = ipaddress.ip_address(brut)
        except ValueError:
            continue  # pas une adresse (numéro de version à quatre nombres)
        if not any(adresse in reseau for reseau in RESEAUX_PERMIS):
            trouves.append(("adresse IP", brut))
    for nom, motif in MOTIFS_INTERDITS.items():
        for extrait in motif.findall(texte):
            if nom == "adresse e-mail" and "noreply" in extrait.lower():
                continue
            trouves.append((nom, extrait))
    return [t for t in trouves if t not in EXCEPTIONS]


# Exemples écrits en morceaux : ce fichier ne contient aucun vrai motif.
EXEMPLES_INTERDITS = (
    ("adresse IP", "Home Assistant est sur " + "192.168" + ".1.20:8123"),
    ("adresse IP", "le NAS en " + "10.0" + ".0.5"),
    ("nom d'hôte", "http://" + "homeassistant" + ".local:8123"),
    ("nom d'hôte", "serveur." + "lan"),
    ("nom d'hôte", "serveur." + "lan" + ". Fin de phrase."),
    ("nom d'hôte", "le NAS s'appelle nas." + "home"),
    ("nom d'hôte", "http://ha." + "local" + ":8123"),
    ("nom d'hôte", "ha." + "internal" + "/chemin"),
    ("nom d'hôte", "abcdef123." + "ui.nabu" + ".casa"),
    ("nom d'hôte", "maison." + "duckdns" + ".org"),
    ("nom d'hôte", "homeassistant." + "home" + ".arpa"),
    ("nom d'hôte", "http://nas." + "home" + ".arpa" + ":8123"),
    ("chemin du poste", "C:" + "\\Users\\" + "quelqu-un\\projet"),
    ("chemin du poste", "D:" + "\\Dev\\" + "Projets"),
    ("chemin du poste", "…\\" + "AppData" + "\\Local\\Temp"),
    ("chemin du poste", "/home/" + "quelqu-un/" + "projet"),
    ("chemin du poste", "/Users/" + "quelqu-un/" + "projet"),
    ("adresse e-mail", "écrire à " + "prenom.nom" + "@" + "exemple.fr"),
    ("jeton", "eyJ" + "hbGciOiJIUzI1" + "." + "eyJ" + "pc3MiOiJhYmMi" + ".sig"),
    ("jeton", "gh" + "p_" + "A" * 36),
    ("jeton", "github" + "_pat_" + "B" * 30),
    ("jeton", "-----" + "BEGIN OPENSSH PRIVATE KEY-----"),
)
EXEMPLES_PERMIS = (
    "http://localhost:8123",
    "http://" + "127.0.0.1" + ":8123",
    "par exemple http://" + "192.0.2" + ".10:8123",
    "Co-Authored-By: Claude <" + "noreply" + "@anthropic.com>",
    "brand/icon@2x.png",
    "Home Assistant 2026.11.3",
    "latitude 48.8566",
    "/home/runner/work",
    "config/.storage/kanban_familial",
    "@JulienChafraix",
    # Liste pointée du bundle minifié (icônes mdi), pas un nom d'hôte.
    '"water-pump.pipe-wrench.' + "home" + '.home-variant.sofa".split(".")',
    "mdi:" + "home" + "-variant",
)


@pytest.mark.parametrize(("motif", "texte"), EXEMPLES_INTERDITS)
def test_motif_interdit_trouve(motif: str, texte: str) -> None:
    """CA21 : chaque motif interdit est trouvé sur un exemple."""
    assert motif in {nom for nom, _ in problemes(texte)}, texte


@pytest.mark.parametrize("texte", EXEMPLES_PERMIS)
def test_texte_permis_accepte(texte: str) -> None:
    """Ce qui est permis (boucle locale, adresse de documentation, noreply…) passe."""
    assert problemes(texte) == []


def test_fichiers_publies_trouves() -> None:
    """La liste des fichiers analysés n'est pas vide par erreur de chemin."""
    noms = {p.relative_to(DEPOT).as_posix() for p in fichiers_publies()}
    assert "README.md" in noms
    assert "hacs.json" in noms
    assert "custom_components/kanban_familial/manifest.json" in noms
    assert "developpement/custom_components/kanban_familial/manifest.json" in noms
    assert ".github/workflows/ci.yml" in noms
    assert "docs/guide/guide-utilisateur.md" in noms
    assert "docs/guide/user-guide.md" in noms


def test_aucun_motif_interdit_dans_les_fichiers_publies() -> None:
    """CA21 : ni adresse, ni hôte, ni chemin, ni e-mail, ni jeton."""
    trouves = []
    for chemin in fichiers_publies():
        try:
            texte = chemin.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue  # binaire (images), vérifié plus bas
        for numero, ligne in enumerate(texte.splitlines(), start=1):
            trouves += [
                f"{chemin.relative_to(DEPOT).as_posix()}:{numero} : {nom}"
                for nom, _ in problemes(ligne)
            ]
    assert trouves == []


# Images : format, poids, largeur et métadonnées.

TAILLE_MAX_IMAGE = 250 * 1024
LARGEUR_MAX_IMAGE = 1280
BLOCS_WEBP_INTERDITS = frozenset({b"EXIF", b"XMP ", b"ICCP"})
BLOCS_PNG_INTERDITS = frozenset({b"tEXt", b"iTXt", b"zTXt", b"eXIf", b"iCCP"})


def blocs(donnees: bytes) -> list[bytes]:
    """Noms des blocs d'un WebP (RIFF) ou d'un PNG, lus sans dépendance."""
    noms: list[bytes] = []
    if donnees[:4] == b"RIFF" and donnees[8:12] == b"WEBP":
        position = 12
        while position + 8 <= len(donnees):
            noms.append(donnees[position : position + 4])
            (taille,) = struct.unpack("<I", donnees[position + 4 : position + 8])
            position += 8 + taille + (taille & 1)
        return noms
    if donnees[:8] == b"\x89PNG\r\n\x1a\n":
        position = 8
        while position + 8 <= len(donnees):
            (taille,) = struct.unpack(">I", donnees[position : position + 4])
            noms.append(donnees[position + 4 : position + 8])
            position += 12 + taille
        return noms
    raise ValueError("ni WebP ni PNG")


def metadonnees(donnees: bytes) -> set[bytes]:
    """Blocs de métadonnées (EXIF, XMP, texte, profil ICC) d'une image."""
    return set(blocs(donnees)) & (BLOCS_WEBP_INTERDITS | BLOCS_PNG_INTERDITS)


def test_detection_des_metadonnees() -> None:
    """Le contrôle repère un bloc EXIF d'un WebP et un bloc texte d'un PNG."""
    image = Image.new("RGB", (8, 8), "white")
    propre, avec_exif = io.BytesIO(), io.BytesIO()
    image.save(propre, "WEBP", exif=b"")
    exif = Image.Exif()
    exif[0x010F] = "Appareil"  # Make
    image.save(avec_exif, "WEBP", exif=exif.tobytes())
    assert metadonnees(propre.getvalue()) == set()
    assert metadonnees(avec_exif.getvalue()) == {b"EXIF"}

    texte = PngImagePlugin.PngInfo()
    texte.add_text("Author", "quelqu'un")
    png_propre, png_texte = io.BytesIO(), io.BytesIO()
    image.save(png_propre, "PNG")
    image.save(png_texte, "PNG", pnginfo=texte)
    assert metadonnees(png_propre.getvalue()) == set()
    assert metadonnees(png_texte.getvalue()) == {b"tEXt"}


def test_images_du_guide() -> None:
    """CA20 : WebP ou PNG, 1280 px de large et 250 Ko au plus, sans métadonnées."""
    images = sorted(p for p in IMAGES_GUIDE.rglob("*") if p.is_file())
    assert images, "aucune image dans docs/guide/images/"
    erreurs = []
    for chemin in images:
        nom = chemin.relative_to(DEPOT).as_posix()
        if chemin.suffix not in {".webp", ".png"}:
            erreurs.append(f"{nom} : format")
            continue
        donnees = chemin.read_bytes()
        if len(donnees) > TAILLE_MAX_IMAGE:
            erreurs.append(f"{nom} : {len(donnees) // 1024} Ko")
        if metadonnees(donnees):
            erreurs.append(f"{nom} : métadonnées {sorted(metadonnees(donnees))}")
        with Image.open(chemin) as image:
            if image.width > LARGEUR_MAX_IMAGE:
                erreurs.append(f"{nom} : {image.width} px de large")
    assert erreurs == []


# Médias des vidéos (lot P4-b, CA14) : le GIF de l'accroche et les images
# fixes des clips, dans docs/media/. Les MP4 sont joints à la release.

MEDIAS = DOCS / "media"
TAILLE_MAX_GIF = 5_000_000
LARGEUR_MAX_GIF = 800


def _controle_gif(monkeypatch: pytest.MonkeyPatch) -> object:
    """``verifier.controler_gif`` de l'outillage des vidéos (sans ffmpeg).

    Les dossiers de l'outillage ne sont dans ``sys.path`` que le temps du
    test (``monkeypatch``), pas pour le reste de la suite.
    """
    import importlib.util

    chemin = DEVELOPPEMENT / "outils" / "video" / "verifier.py"
    monkeypatch.syspath_prepend(str(chemin.parent.parent))
    monkeypatch.syspath_prepend(str(chemin.parent))
    spec = importlib.util.spec_from_file_location("verifier_videos", chemin)
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.controler_gif


def test_medias_des_videos(monkeypatch: pytest.MonkeyPatch) -> None:
    """WebP de 1280 px et 250 Ko au plus sans métadonnées ; GIF sous 5 Mo, sans commentaire ni XMP."""
    controler_gif = _controle_gif(monkeypatch)
    erreurs = []
    for chemin in sorted(p for p in MEDIAS.rglob("*") if p.is_file()):
        nom = chemin.relative_to(DEPOT).as_posix()
        donnees = chemin.read_bytes()
        if chemin.suffix == ".webp":
            if len(donnees) > TAILLE_MAX_IMAGE:
                erreurs.append(f"{nom} : {len(donnees) // 1024} Ko")
            if metadonnees(donnees):
                erreurs.append(f"{nom} : métadonnées {sorted(metadonnees(donnees))}")
            with Image.open(chemin) as image:
                if image.width > LARGEUR_MAX_IMAGE:
                    erreurs.append(f"{nom} : {image.width} px de large")
        elif chemin.suffix == ".gif":
            erreurs += [f"{nom} : {e}" for e in controler_gif(donnees, TAILLE_MAX_GIF)]
            with Image.open(chemin) as image:
                if image.width > LARGEUR_MAX_GIF:
                    erreurs.append(f"{nom} : {image.width} px de large")
        else:
            erreurs.append(f"{nom} : format")
    assert erreurs == []


# Liens relatifs et textes alternatifs des documents publiés (CA18, CA19).

MOTIF_LIEN_MD = re.compile(r"(!?)\[([^\]]*)\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)")
MOTIF_IMG_HTML = re.compile(r"<img\b[^>]*>", re.IGNORECASE)
MOTIF_ATTRIBUT = re.compile(r'\b(src|alt)="([^"]*)"', re.IGNORECASE)


def cibles(texte: str) -> list[tuple[str, str, bool]]:
    """(cible, texte alternatif, image ?) de chaque lien et image, hors code."""
    sans_code = re.sub(r"```.*?```", "", texte, flags=re.DOTALL)
    resultat = [
        (m.group(3), m.group(2), m.group(1) == "!")
        for m in MOTIF_LIEN_MD.finditer(sans_code)
    ]
    for balise in MOTIF_IMG_HTML.findall(sans_code):
        attributs = {k.lower(): v for k, v in MOTIF_ATTRIBUT.findall(balise)}
        resultat.append((attributs.get("src", ""), attributs.get("alt", ""), True))
    return resultat


def test_cibles_des_liens() -> None:
    """Le relevé trouve liens, images Markdown et balises img, pas le code."""
    texte = (
        '[Guide](docs/guide.md) ![Vue globale](images/a.webp) <img src="b.webp" alt="">\n'
        "```\n[ignoré](nulle-part.md)\n```\n"
    )
    assert cibles(texte) == [
        ("docs/guide.md", "Guide", False),
        ("images/a.webp", "Vue globale", True),
        ("b.webp", "", True),
    ]


def test_liens_relatifs_et_textes_alternatifs() -> None:
    """Chaque lien relatif mène à un fichier ; chaque image a un texte alternatif."""
    erreurs = []
    for document in (p for p in fichiers_publies() if p.suffix == ".md"):
        nom = document.relative_to(DEPOT).as_posix()
        for cible, alternatif, image in cibles(document.read_text(encoding="utf-8")):
            if image and not alternatif.strip():
                erreurs.append(f"{nom} : image sans texte alternatif ({cible})")
            if re.match(r"^[a-z][a-z0-9+.-]*:", cible) or cible.startswith("#"):
                continue  # adresse web, ou ancre dans la page
            if not (document.parent / cible.split("#", 1)[0]).exists():
                erreurs.append(f"{nom} : lien cassé {cible}")
    assert erreurs == []


# Modes opératoires (lot P4-c, CA9, CA11, CA18) : les captures des étapes
# (1000 px et 100 Ko au plus) et les fiches PDF (une page, 1 Mo au plus).
# Les images fixes de docs/media/modes/ suivent la règle des clips (plus haut).

MODES_OPERATOIRES = DOCS / "modes-operatoires"
LARGEUR_MAX_CAPTURE = 1000
TAILLE_MAX_CAPTURE = 102_400
TAILLE_MAX_FICHE = 1_000_000


def erreurs_des_modes(dossier: Path) -> list[str]:
    erreurs = []
    for chemin in sorted(p for p in dossier.rglob("*") if p.is_file()):
        nom = chemin.relative_to(dossier).as_posix()
        donnees = chemin.read_bytes()
        if chemin.suffix == ".md":
            continue
        if chemin.suffix == ".webp" and chemin.parent.parent.name == "images":
            if len(donnees) > TAILLE_MAX_CAPTURE:
                erreurs.append(f"{nom} : {len(donnees) // 1024} Ko")
            if metadonnees(donnees):
                erreurs.append(f"{nom} : métadonnées {sorted(metadonnees(donnees))}")
            with Image.open(chemin) as image:
                if image.width > LARGEUR_MAX_CAPTURE:
                    erreurs.append(f"{nom} : {image.width} px de large")
        elif chemin.suffix == ".pdf" and chemin.parent.name == "fiches":
            if not donnees.startswith(b"%PDF-"):
                erreurs.append(f"{nom} : en-tête")
            if b"%%EOF" not in donnees[-1024:]:
                erreurs.append(f"{nom} : fin")
            if len(donnees) > TAILLE_MAX_FICHE:
                erreurs.append(f"{nom} : {len(donnees) // 1024} Ko")
        else:
            erreurs.append(f"{nom} : format ou dossier")
    return erreurs


def test_medias_des_modes_operatoires() -> None:
    """Captures WebP de 1000 px et 100 Ko au plus, sans métadonnées ; PDF de 1 Mo au plus."""
    assert erreurs_des_modes(MODES_OPERATOIRES) == []


# Relecture : le poids total des modes opératoires commités (pages, captures
# et fiches, les deux langues) reste sous 8 Mo, la cible du README.
POIDS_MAX_MODES = 8_000_000


def poids_des_modes(dossier: Path) -> int:
    return sum(p.stat().st_size for p in dossier.rglob("*") if p.is_file())


def test_poids_total_des_modes_operatoires(tmp_path: Path) -> None:
    """Tout docs/modes-operatoires/ pèse moins de 8 Mo ; un dossier trop lourd est refusé."""
    assert poids_des_modes(MODES_OPERATOIRES) <= POIDS_MAX_MODES
    (tmp_path / "fiches").mkdir()
    (tmp_path / "fiches" / "a.pdf").write_bytes(b"0" * 5_000_000)
    (tmp_path / "b.webp").write_bytes(b"0" * 3_000_001)
    assert poids_des_modes(tmp_path) > POIDS_MAX_MODES


def test_medias_des_modes_operatoires_refuses(tmp_path: Path) -> None:
    """Le contrôle refuse une capture trop large, un PDF tronqué, un fichier égaré."""
    (tmp_path / "images" / "m").mkdir(parents=True)
    (tmp_path / "fiches").mkdir()
    large = io.BytesIO()
    Image.new("RGB", (1200, 400), (10, 20, 30)).save(large, "WEBP")
    (tmp_path / "images" / "m" / "etape-01-fr.webp").write_bytes(large.getvalue())
    (tmp_path / "fiches" / "m-fr.pdf").write_bytes(b"%PDF-1.4\n")
    (tmp_path / "images" / "m" / "note.txt").write_text("x", encoding="utf-8")
    erreurs = erreurs_des_modes(tmp_path)
    assert any("1200 px" in e for e in erreurs)
    assert any("fin" in e for e in erreurs)
    assert any("note.txt" in e for e in erreurs)
