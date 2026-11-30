"""Images du guide (lot P4, CA20 ; analyse 3.6.4) : outils/images_guide.py."""

from __future__ import annotations

import importlib.util
from pathlib import Path
import random
import sys
from types import ModuleType

from PIL import Image, PngImagePlugin
import pytest

DEVELOPPEMENT = Path(__file__).parent.parent


def _charger() -> ModuleType:
    spec = importlib.util.spec_from_file_location(
        "images_guide_kanban", DEVELOPPEMENT / "outils" / "images_guide.py"
    )
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module  # dataclass : le module doit être connu
    spec.loader.exec_module(module)
    return module


images_guide = _charger()


def _capture(chemin: Path, largeur: int, hauteur: int, *, bruit: bool = False) -> Path:
    """Une fausse capture PNG, avec un bloc de texte (métadonnée à retirer)."""
    image = Image.new("RGB", (largeur, hauteur), "#f5f5f5")
    if bruit:
        alea = random.Random(4)
        image.putdata(
            [
                tuple(alea.randrange(256) for _ in range(3))
                for _ in range(largeur * hauteur)
            ]
        )
    infos = PngImagePlugin.PngInfo()
    infos.add_text("Comment", "capture de test")
    image.save(chemin, "PNG", pnginfo=infos)
    return chemin


def test_large_capture_reduite_sans_metadonnees(tmp_path: Path) -> None:
    """Plus de 1280 px : réduite à 1280 de large ; aucun bloc EXIF, XMP ou ICC."""
    source = _capture(tmp_path / "01-01-vue.png", 2560, 1600)
    resultat = images_guide.convertir(source, tmp_path / "sortie" / "01-01-vue.webp")
    sortie = tmp_path / "sortie" / "01-01-vue.webp"
    with Image.open(sortie) as image:
        assert image.format == "WEBP"
        assert image.size == (1280, 800)
    donnees = sortie.read_bytes()
    assert not images_guide.BLOCS_METADONNEES.intersection(
        images_guide.blocs_webp(donnees)
    )
    assert resultat.octets == len(donnees) <= images_guide.TAILLE_MAX
    assert resultat.qualite == images_guide.QUALITE


def test_telephone_garde_sa_double_densite(tmp_path: Path) -> None:
    """780 px de large (390 en double densité) : la taille ne change pas."""
    source = _capture(tmp_path / "tel.png", 780, 1688)
    resultat = images_guide.convertir(source, tmp_path / "tel.webp")
    assert (resultat.largeur, resultat.hauteur) == (780, 1688)


def test_image_trop_lourde_refusee(tmp_path: Path) -> None:
    """Du bruit ne se compresse pas : au-delà de 250 Ko même en qualité 60, échec."""
    source = _capture(tmp_path / "bruit.png", 1280, 800, bruit=True)
    with pytest.raises(images_guide.ErreurImage, match="250 Ko"):
        images_guide.convertir(source, tmp_path / "bruit.webp")
    assert not (tmp_path / "bruit.webp").exists()


def test_principal_convertit_un_dossier(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    """Le script convertit chaque PNG du dossier et affiche le tableau."""
    sources = tmp_path / "png"
    sources.mkdir()
    _capture(sources / "a.png", 400, 300)
    _capture(sources / "b.png", 400, 300)
    (sources / "notes.txt").write_text("ignoré", encoding="utf-8")
    assert images_guide.principal([str(sources), str(tmp_path / "webp")]) == 0
    assert sorted(p.name for p in (tmp_path / "webp").iterdir()) == ["a.webp", "b.webp"]
    assert "| a.webp | 400 × 300 |" in capsys.readouterr().out


def test_principal_sans_png(tmp_path: Path) -> None:
    """Un dossier sans PNG est une erreur."""
    assert images_guide.principal([str(tmp_path), str(tmp_path / "webp")]) == 1


def test_blocs_webp_refuse_un_autre_format() -> None:
    with pytest.raises(images_guide.ErreurImage):
        images_guide.blocs_webp(b"\x89PNG\r\n\x1a\n")
