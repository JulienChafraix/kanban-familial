"""Les vidéos dans la documentation (lot P4-b, analyse 8.1, CA12 et CA16).

Le README affiche le GIF français et renvoie aux présentations et aux
accroches ; chaque clip a son image fixe, qui renvoie à son MP4, dans sa
section des deux guides ; chaque lien vidéo pointe vers le tag de sa release
(``etapes.TAG``, sauf ``etapes.TAGS_REFAITES``), et vers un nom que produit
montage.toml.
"""

from __future__ import annotations

from pathlib import Path
import re
import sys
from typing import Any

import pytest

DEVELOPPEMENT = Path(__file__).parent.parent
DEPOT = DEVELOPPEMENT.parent
VIDEO = DEVELOPPEMENT / "outils" / "video"
sys.path[:0] = [str(VIDEO), str(VIDEO.parent)]

import etapes  # noqa: E402
import sequences  # noqa: E402

GUIDES = {
    "fr": DEPOT / "docs" / "guide" / "guide-utilisateur.md",
    "en": DEPOT / "docs" / "guide" / "user-guide.md",
}
README = DEPOT / "README.md"
# Lot P4-c : les pages des modes opératoires citent leurs MP4 et leurs VTT.
MODES_OPERATOIRES = DEPOT / "docs" / "modes-operatoires"
DOCUMENTS = (
    README,
    *GUIDES.values(),
    DEVELOPPEMENT / "README.md",
    *sorted(MODES_OPERATOIRES.rglob("*.md")),
)
MEDIAS = DEPOT / "docs" / "media"

MOTIF_VIDEO = re.compile(
    r"https://github\.com/[^)\s]+/releases/download/([^/]+)/([\w.-]+\.(?:mp4|vtt))"
)
# [![texte](image)](lien) : une image qui renvoie à une vidéo.
MOTIF_IMAGE_LIEN = re.compile(r"\[!\[([^\]]+)\]\(([^)\s]+)\)\]\(([^)\s]+)\)")


@pytest.fixture(scope="module")
def montage() -> dict[str, Any]:
    return sequences.lire_montage()


def section(texte: str, numero: str) -> str:
    """Le texte d'une section « ## 6. » ou « ### 4.1 », jusqu'au titre suivant."""
    debut = re.search(rf"^#{{2,3}} {re.escape(numero)}[. ].*$", texte, re.MULTILINE)
    assert debut, f"section {numero} introuvable"
    suite = re.search(r"^#{2,3} ", texte[debut.end() :], re.MULTILINE)
    fin = debut.end() + suite.start() if suite else len(texte)
    return texte[debut.end() : fin]


def test_readme() -> None:
    """Le GIF français en tête, dans un lien vers la présentation ; les autres vidéos citées."""
    texte = README.read_text(encoding="utf-8")
    images = MOTIF_IMAGE_LIEN.findall(texte)
    gif = [i for i in images if i[1] == "docs/media/accroche-fr.gif"]
    assert gif, "GIF absent"
    alternatif, _, lien = gif[0]
    assert alternatif.strip()
    assert lien == etapes.url_video("presentation-fr.mp4")
    # En tête : avant la première section.
    assert texte.index("docs/media/accroche-fr.gif") < texte.index("\n## ")
    for nom in ("presentation-en", "accroche-fr", "accroche-en"):
        assert etapes.url_video(f"{nom}.mp4") in texte, nom


def test_guides_presentation() -> None:
    en = GUIDES["en"].read_text(encoding="utf-8")
    fr = GUIDES["fr"].read_text(encoding="utf-8")
    assert any(
        image == "../media/accroche-en.gif"
        and lien == etapes.url_video("presentation-en.mp4")
        for _, image, lien in MOTIF_IMAGE_LIEN.findall(en)
    )
    assert etapes.url_video("presentation-fr.mp4") in fr


def test_clips_dans_leurs_sections(montage: dict[str, Any]) -> None:
    """Chaque clip : son image fixe et son lien, dans sa section, dans la langue du guide."""
    ordres = {}
    for langue, guide in GUIDES.items():
        texte = guide.read_text(encoding="utf-8")
        for fonction, clip in montage["clips"].items():
            contenu = section(texte, clip["section"])
            image = f"../media/clips/{fonction}-{langue}.webp"
            lien = etapes.url_video(f"clip-{fonction}-{langue}.mp4")
            trouves = [
                (alt, img, cible)
                for alt, img, cible in MOTIF_IMAGE_LIEN.findall(contenu)
                if img == image
            ]
            assert trouves, (guide.name, fonction)
            alternatif, _, cible = trouves[0]
            assert cible == lien, (guide.name, fonction)
            # « Vidéo (28 s) » : la durée prévue par montage.toml, carton compris.
            duree = round(
                sequences.duree_prevue(
                    next(
                        s.definitions
                        for s in sequences.sorties(montage)
                        if s.fonction == fonction
                    )
                )
            )
            mot = "Vidéo" if langue == "fr" else "Video"
            assert alternatif.startswith(f"{mot} ({duree} s)"), alternatif
        ordres[langue] = sorted(
            montage["clips"],
            key=lambda f, t=texte, lg=langue: t.index(f"../media/clips/{f}-{lg}.webp"),
        )
    assert ordres["fr"] == ordres["en"]


def test_tag_de_chaque_video(montage: dict[str, Any]) -> None:
    """Chaque lien vidéo : le tag de sa release, et un nom produit par le montage."""
    noms = {
        f"{s.nom}-{langue}.mp4"
        for s in sequences.sorties(montage)
        for langue in ("fr", "en")
    }
    # Lot P4-c : les vidéos et les sous-titres des modes opératoires.
    modes = etapes.lire_modes()
    noms |= {
        nom(mode, langue)
        for mode in etapes.ids(modes)
        for langue in ("fr", "en")
        for nom in (etapes.nom_video, etapes.nom_vtt)
    }
    trouves = []
    for document in DOCUMENTS:
        trouves += MOTIF_VIDEO.findall(document.read_text(encoding="utf-8"))
    assert trouves
    assert [(t, nom) for t, nom in trouves if t != etapes.tag_video(nom)] == []
    assert {nom for _, nom in trouves} <= noms
    assert any(nom.endswith(".vtt") for _, nom in trouves)
    # Les exceptions nomment de vraies vidéos, et ne répètent pas le défaut.
    assert {f"{nom}-fr.mp4" for nom in etapes.TAGS_REFAITES} <= noms
    for tag in etapes.TAGS_REFAITES.values():
        assert re.fullmatch(r"v\d+\.\d+\.\d+", tag) and tag != etapes.TAG


def test_tag_video(monkeypatch: pytest.MonkeyPatch) -> None:
    """Le tag par défaut, sauf pour une vidéo refaite, MP4 et VTT, FR et EN."""
    monkeypatch.setattr(etapes, "TAG", "v1.0.0")
    monkeypatch.setattr(etapes, "TAGS_REFAITES", {"mode-a-b": "v2.0.0"})
    for fichier in ("mode-a-b-fr.mp4", "mode-a-b-en.vtt"):
        assert etapes.tag_video(fichier) == "v2.0.0"
        assert etapes.url_video(fichier).endswith(f"/download/v2.0.0/{fichier}")
    for fichier in ("mode-a-fr.mp4", "mode-a-b-c-fr.mp4", "presentation-en.mp4"):
        assert etapes.tag_video(fichier) == "v1.0.0"


def test_medias_presents(montage: dict[str, Any]) -> None:
    attendus = [MEDIAS / f"accroche-{lg}.gif" for lg in ("fr", "en")]
    attendus += [
        MEDIAS / "clips" / f"{f}-{lg}.webp"
        for f in montage["clips"]
        for lg in ("fr", "en")
    ]
    assert [p.relative_to(DEPOT).as_posix() for p in attendus if not p.is_file()] == []
