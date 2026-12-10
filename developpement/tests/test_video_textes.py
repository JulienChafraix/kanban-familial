"""Textes à l'écran des vidéos (lot P4-b, analyse 8.1, CA6).

Tous les textes viennent de ``outils/video/textes/fr.toml`` et ``en.toml`` :
mêmes clés, toutes utilisées par ``montage.toml``, longueurs bornées, ni
émoji ni prénom, glossaire anglais de P3-f respecté.
"""

from __future__ import annotations

from pathlib import Path
import sys
from typing import Any
import unicodedata

import pytest

DEVELOPPEMENT = Path(__file__).parent.parent
VIDEO = DEVELOPPEMENT / "outils" / "video"
E2E_VIDEOS = DEVELOPPEMENT / "e2e" / "videos"
sys.path[:0] = [str(VIDEO), str(VIDEO.parent)]

import habillage  # noqa: E402
import sequences  # noqa: E402

LANGUES = ("fr", "en")

# Les prénoms d'exemple, écrits à l'envers (comme test_donnees_neutres.py).
_PRENOMS_A_L_ENVERS = ("erialC", "craM", "aéL", "moT", "sènI")

# Ponctuation permise en plus des lettres latines, des chiffres et des espaces.
PONCTUATION = set(".,;:!?'’‘“”«»…–-·()/+&")
ESPACES = {" ", " ", " "}


def _plat(textes: dict[str, Any]) -> dict[str, str]:
    return {
        f"{section}.{cle}": str(valeur)
        for section, contenu in textes.items()
        for cle, valeur in contenu.items()
    }


@pytest.fixture(scope="module")
def montage() -> dict[str, Any]:
    return sequences.lire_montage()


@pytest.fixture(scope="module", params=LANGUES)
def textes(request: pytest.FixtureRequest) -> dict[str, str]:
    return _plat(sequences.lire_textes(request.param))


def test_memes_cles() -> None:
    """fr.toml et en.toml ont exactement les mêmes clés."""
    fr, en = (set(_plat(sequences.lire_textes(lg))) for lg in LANGUES)
    assert fr == en


def test_cles_utilisees(montage: dict[str, Any], textes: dict[str, str]) -> None:
    """Chaque clé citée par montage.toml existe ; aucune n'est inutilisée."""
    citees = sequences.cles_citees(montage)
    assert citees - set(textes) == set()
    assert set(textes) - citees == set()


def _longueurs(textes: dict[str, str]) -> list[str]:
    erreurs = []
    for cle, texte in textes.items():
        if cle.startswith("cartons.clip_"):
            if len(texte) > 40:
                erreurs.append(f"{cle} : titre de clip de {len(texte)} caractères")
        elif cle.startswith("cartons."):
            if len(texte) > 60:
                erreurs.append(f"{cle} : carton de {len(texte)} caractères")
        else:
            lignes = habillage.envelopper(texte)
            if len(lignes) > 2 or any(len(li) > 56 for li in lignes):
                erreurs.append(f"{cle} : {lignes}")
    return erreurs


def test_longueurs(textes: dict[str, str]) -> None:
    """Légende : 56 caractères par ligne, 2 lignes ; titre de clip 40 ; carton 60."""
    assert _longueurs(textes) == []


def test_longueurs_refusent_une_legende_trop_longue() -> None:
    trop = {"legendes.x": "mot " * 40, "cartons.clip_x": "x" * 41}
    assert len(_longueurs(trop)) == 2


def _caracteres_interdits(texte: str) -> set[str]:
    interdits = set()
    for c in texte:
        if c in ESPACES or c in PONCTUATION or c.isdigit():
            continue
        if c.isalpha() and ord(c) < 0x250:  # latin, accents compris
            continue
        interdits.add(c)
    return interdits


def test_jeu_de_caracteres(textes: dict[str, str]) -> None:
    """Ni émoji ni symbole : lettres latines, chiffres, ponctuation typographique."""
    trouves = {cle: _caracteres_interdits(t) for cle, t in textes.items()}
    assert {k: v for k, v in trouves.items() if v} == {}
    assert _caracteres_interdits("Soirée pizza \U0001f355") == {"\U0001f355"}


def _sans_accents(texte: str) -> str:
    decompose = unicodedata.normalize("NFKD", texte)
    return "".join(c for c in decompose if not unicodedata.combining(c)).casefold()


def test_aucun_prenom(textes: dict[str, str]) -> None:
    """Les légendes ne nomment personne."""
    prenoms = [_sans_accents(p[::-1]) for p in _PRENOMS_A_L_ENVERS]
    for cle, texte in textes.items():
        mots = set(_sans_accents(texte).replace("’", " ").replace("'", " ").split())
        assert not mots.intersection(prenoms), cle


def test_glossaire_anglais() -> None:
    """Glossaire de P3-f : task, ‘It's me!’, ‘Mum or Dad will check’, ‘To check’."""
    en = _plat(sequences.lire_textes("en"))
    tout = " ".join(en.values()).casefold()
    assert "ticket" not in tout
    assert "chore" not in tout
    assert "Mum or Dad will check" in en["legendes.verif_attente"]
    assert "To check" in en["legendes.verif_valide"]
    assert "It's me!" in en["legendes.tablette_prendre"]
    assert "‘Start’" in en["legendes.tablette_faire"]
    assert "‘Done!’" in en["legendes.tablette_faire"]
    assert "helping hand" in en["legendes.fiche_etoile"].casefold()
    # Les citations anglaises prennent les guillemets simples, les
    # françaises les chevrons.
    assert "«" not in tout
    fr = " ".join(_plat(sequences.lire_textes("fr")).values())
    assert "‘" not in fr and "“" not in fr


def test_aucun_texte_dans_le_code() -> None:
    """Aucun texte des légendes n'est écrit dans les scripts du montage ou des prises."""
    fichiers = [*VIDEO.glob("*.py"), *E2E_VIDEOS.rglob("*.ts")]
    assert fichiers
    code = {f: f.read_text(encoding="utf-8") for f in fichiers}
    trouves = []
    for langue in LANGUES:
        for cle, texte in _plat(sequences.lire_textes(langue)).items():
            if cle.startswith("cartons.") and cle != "cartons.sous_titre":
                continue  # titres courts (« Les envies ») : trop communs
            for fichier, contenu in code.items():
                if texte in contenu:
                    trouves.append(f"{fichier.name} : {cle} ({langue})")
    assert trouves == []
