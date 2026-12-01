"""Vitrine HACS et icône de marque (lot P4, CA10 à CA12 ; analyse 3.3.2 à 3.3.4).

HACS lit ``custom_components/<domaine>/manifest.json`` dans l'arbre du dépôt,
même quand il installe le zip d'une release. Le code vit dans
``developpement/`` : la racine porte donc une vitrine, copie exacte du
manifeste et de l'icône. Un changement de version oublié dans la vitrine
échoue ici.
"""

from __future__ import annotations

import json
from pathlib import Path
import re
import struct

DEVELOPPEMENT = Path(__file__).parent.parent
DEPOT = DEVELOPPEMENT.parent
INTEGRATION = DEVELOPPEMENT / "custom_components" / "kanban_familial"
VITRINE = DEPOT / "custom_components" / "kanban_familial"
SIGNATURE_PNG = b"\x89PNG\r\n\x1a\n"


def test_hacs_json_exact() -> None:
    """CA10 : hacs.json à la racine, exactement celui de l'analyse."""
    assert json.loads((DEPOT / "hacs.json").read_text(encoding="utf-8")) == {
        "name": "Kanban familial",
        "homeassistant": "2026.11.0",
        "zip_release": True,
        "filename": "kanban_familial.zip",
        "hide_default_branch": True,
    }


def test_vitrine_ne_contient_que_le_necessaire() -> None:
    """CA11 : manifeste, deux icônes et LISEZMOI.md, rien d'autre."""
    fichiers = {
        p.relative_to(VITRINE).as_posix() for p in VITRINE.rglob("*") if p.is_file()
    }
    assert fichiers == {
        "manifest.json",
        "brand/icon.png",
        "brand/icon@2x.png",
        "LISEZMOI.md",
    }
    # Seul dossier sous custom_components/ : HACS prend le premier.
    assert [p.name for p in (DEPOT / "custom_components").iterdir()] == [
        "kanban_familial"
    ]


def test_vitrine_identique_a_l_integration() -> None:
    """CA11 : manifeste et icônes identiques, octet pour octet."""
    for nom in ("manifest.json", "brand/icon.png", "brand/icon@2x.png"):
        assert (VITRINE / nom).read_bytes() == (INTEGRATION / nom).read_bytes(), nom
    lisezmoi = (VITRINE / "LISEZMOI.md").read_text(encoding="utf-8")
    assert "developpement/custom_components/kanban_familial/" in lisezmoi
    assert "kanban_familial.zip" in lisezmoi


def test_manifeste_versionne() -> None:
    """CA12 : version X.Y.Z, la même dans package.json ; les clés exigées par HACS.

    La version est lue dans le manifeste : une montée de version ne casse pas
    ce test, seul un écart entre les deux fichiers le fait.
    """
    manifeste = json.loads((INTEGRATION / "manifest.json").read_text(encoding="utf-8"))
    panneau = json.loads(
        (DEVELOPPEMENT / "frontend" / "package.json").read_text(encoding="utf-8")
    )
    assert re.fullmatch(r"\d+\.\d+\.\d+", manifeste["version"])
    assert manifeste["version"] == panneau["version"]
    for cle in ("domain", "documentation", "issue_tracker", "codeowners", "name"):
        assert manifeste[cle], cle
    assert manifeste["domain"] == "kanban_familial"


def _entete_png(chemin: Path) -> tuple[int, int, int, int, list[bytes]]:
    """Largeur, hauteur, profondeur, type de couleur et blocs d'un PNG."""
    donnees = chemin.read_bytes()
    assert donnees.startswith(SIGNATURE_PNG), chemin
    blocs = []
    position = len(SIGNATURE_PNG)
    largeur = hauteur = profondeur = couleur = 0
    while position < len(donnees):
        (longueur,) = struct.unpack(">I", donnees[position : position + 4])
        type_bloc = donnees[position + 4 : position + 8]
        if type_bloc == b"IHDR":
            largeur, hauteur, profondeur, couleur = struct.unpack(
                ">IIBB", donnees[position + 8 : position + 18]
            )
        blocs.append(type_bloc)
        position += 12 + longueur
    return largeur, hauteur, profondeur, couleur, blocs


def test_icones_png_rgba_aux_bonnes_tailles() -> None:
    """CA12 : 256 × 256 et 512 × 512, RGBA (fond transparent), sans métadonnées."""
    for nom, taille in (("icon.png", 256), ("icon@2x.png", 512)):
        largeur, hauteur, profondeur, couleur, blocs = _entete_png(
            INTEGRATION / "brand" / nom
        )
        assert (largeur, hauteur) == (taille, taille), nom
        assert (profondeur, couleur) == (8, 6), nom  # RGBA 8 bits
        assert not {b"tEXt", b"iTXt", b"zTXt", b"eXIf"} & set(blocs), nom


def test_source_de_l_icone_hors_bundle() -> None:
    """L'icône a sa source SVG, créditée, et le panneau ne l'importe pas."""
    source = DEVELOPPEMENT / "frontend" / "src" / "marque" / "icone.svg"
    assert source.is_file()
    credits = (DEVELOPPEMENT / "frontend" / "CREDITS.md").read_text(encoding="utf-8")
    assert "src/marque/icone.svg" in credits
    assert "brand/icon.png" in credits
    for fichier in (DEVELOPPEMENT / "frontend" / "src").rglob("*.ts"):
        assert "marque/icone" not in fichier.read_text(encoding="utf-8"), fichier
