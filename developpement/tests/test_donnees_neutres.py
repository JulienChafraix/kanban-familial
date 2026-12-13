"""CA20 : aucun prénom d'exemple des maquettes dans le code ni dans les tests.

La liste des prénoms à exclure n'existe que dans ce fichier, écrite à l'envers :
ce fichier peut donc être analysé comme les autres.
"""

from __future__ import annotations

from pathlib import Path
import re
import unicodedata

RACINE = Path(__file__).parent.parent
# P1-c : le code et les tests du panneau suivent la même règle. Les prénoms
# d'exemple ne figurent que dans frontend/demo/ (page de démonstration).
DOSSIERS_FRONTEND = (RACINE / "frontend" / "src", RACINE / "frontend" / "test")
# P4-b : l'outillage du montage des vidéos (scripts, textes à l'écran).
DOSSIER_VIDEO = RACINE / "outils" / "video"
DOSSIERS = (
    RACINE / "custom_components",
    RACINE / "tests",
    *DOSSIERS_FRONTEND,
    DOSSIER_VIDEO,
)
# Documentation du panneau (frontend/*.md, sans les sous-dossiers : la page
# de démonstration et ses captures gardent la famille fictive des maquettes).
DOCUMENTATION_FRONTEND = RACINE / "frontend"
EXTENSIONS = {
    ".py",
    ".json",
    ".yaml",
    ".yml",
    ".md",
    ".txt",
    ".js",
    ".ts",
    ".html",
    ".css",
    ".toml",
    ".sh",
}

# Prénoms d'exemple des maquettes : ils ne doivent apparaître nulle part. Ils
# sont écrits à l'envers pour que ce fichier n'en contienne pas non plus.
_PRENOMS_A_L_ENVERS = ("erialC", "craM", "aéL", "moT", "sènI")
PRENOMS_EXCLUS = tuple(p[::-1] for p in _PRENOMS_A_L_ENVERS)


def _sans_accents(texte: str) -> str:
    decompose = unicodedata.normalize("NFKD", texte)
    return "".join(c for c in decompose if not unicodedata.combining(c)).casefold()


MOTIF = re.compile(
    r"\b(" + "|".join(re.escape(_sans_accents(p)) for p in PRENOMS_EXCLUS) + r")\b"
)


def _fichiers() -> list[Path]:
    code = (
        chemin
        for dossier in DOSSIERS
        for chemin in dossier.rglob("*")
        if chemin.is_file()
        and chemin.suffix in EXTENSIONS
        and "__pycache__" not in chemin.parts
        and "node_modules" not in chemin.parts
    )
    documentation = DOCUMENTATION_FRONTEND.glob("*.md")
    return sorted({*code, *documentation})


def test_motif_insensible_a_la_casse_et_aux_accents() -> None:
    """Le motif trouve les variantes et ignore les mots qui ne font que contenir un prénom."""
    for prenom in PRENOMS_EXCLUS:
        for texte in (prenom, prenom.upper(), _sans_accents(prenom), f"({prenom}.)"):
            assert MOTIF.search(_sans_accents(texte)), texte
    for texte in ("tomate", "marche", "clairement", "Parent A", "Enfant 1"):
        assert not MOTIF.search(_sans_accents(texte)), texte


def test_aucun_prenom_reel() -> None:
    """Aucun fichier du code ni des tests ne contient un prénom d'exemple."""
    fichiers = _fichiers()
    assert fichiers, "aucun fichier analysé"
    trouves = []
    for chemin in fichiers:
        texte = _sans_accents(chemin.read_text(encoding="utf-8"))
        for numero, ligne in enumerate(texte.splitlines(), start=1):
            if MOTIF.search(ligne):
                trouves.append(f"{chemin.relative_to(RACINE)}:{numero}")
    assert trouves == []


def test_dossiers_du_panneau_analyses() -> None:
    """CA5 (P1-c) : le code et les tests du panneau sont bien analysés."""
    fichiers = _fichiers()
    for dossier in DOSSIERS_FRONTEND:
        assert any(f.suffix == ".ts" and dossier in f.parents for f in fichiers), (
            dossier
        )
    bundle = RACINE / "custom_components" / "kanban_familial" / "frontend"
    assert any(f.suffix == ".js" and bundle in f.parents for f in fichiers)
    assert DOCUMENTATION_FRONTEND / "README.md" in fichiers
    assert not any(DOCUMENTATION_FRONTEND / "demo" in f.parents for f in fichiers)


def test_outillage_video_analyse() -> None:
    """CA14 (P4-b) : les scripts et les textes du montage sont analysés."""
    fichiers = _fichiers()
    for suffixe in (".py", ".toml", ".sh"):
        assert any(f.suffix == suffixe and DOSSIER_VIDEO in f.parents for f in fichiers)


def test_textes_des_modes_operatoires_analyses() -> None:
    """CA18 (P4-c) : la structure et les textes des modes opératoires sont analysés.

    Les prises (e2e/videos/modes/) ne le sont pas, comme celles de P4-b : elles
    visent les membres de la famille d'exemple par leur identifiant.
    """
    fichiers = _fichiers()
    modes = DOSSIER_VIDEO / "modes"
    for nom in ("modes.toml", "fr.toml", "en.toml"):
        assert modes / nom in fichiers, nom
    assert DOSSIER_VIDEO / "etapes.py" in fichiers
