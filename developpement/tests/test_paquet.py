"""Paquet de l'intégration (lot P4, CA13, CA15, CA17 ; analyse 3.3.5).

Les tests construisent le zip à partir d'une copie de l'intégration dans un
dossier temporaire (pour y glisser un fichier interdit ou en retirer un),
puis une fois à partir du vrai dossier.
"""

from __future__ import annotations

import hashlib
import importlib.util
import json
from pathlib import Path
import shutil
import sys
from types import ModuleType
import zipfile

import pytest

DEVELOPPEMENT = Path(__file__).parent.parent
DEPOT = DEVELOPPEMENT.parent


def _charger() -> ModuleType:
    spec = importlib.util.spec_from_file_location(
        "paquet_kanban", DEVELOPPEMENT / "outils" / "paquet.py"
    )
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module  # dataclass : le module doit être connu
    spec.loader.exec_module(module)
    return module


paquet = _charger()


@pytest.fixture
def copie(tmp_path: Path) -> Path:
    """Copie de l'intégration (sans caches), à modifier librement."""
    cible = tmp_path / "kanban_familial"
    shutil.copytree(
        paquet.INTEGRATION, cible, ignore=shutil.ignore_patterns("__pycache__")
    )
    return cible


def _version_du_manifeste() -> str:
    """Version lue dans le manifeste du dépôt (aucune version en dur ici)."""
    manifeste = paquet.INTEGRATION / "manifest.json"
    return json.loads(manifeste.read_text(encoding="utf-8"))["version"]


def _construire(copie: Path, sortie: Path, **options: object) -> object:
    return paquet.construire(sortie, integration=copie, **options)


def test_zip_avec_les_fichiers_a_sa_racine(copie: Path, tmp_path: Path) -> None:
    """CA13 : manifest.json à la racine, aucun dossier custom_components/."""
    resultat = _construire(copie, tmp_path / "dist" / "kanban_familial.zip")
    with zipfile.ZipFile(resultat.chemin) as archive:
        noms = archive.namelist()
        assert noms == sorted(noms)
        for info in archive.infolist():
            assert info.date_time == (1980, 1, 1, 0, 0, 0)
            assert info.external_attr >> 16 == 0o100644
            # Sans compression : la somme ne dépend pas de zlib (local = CI).
            assert info.compress_type == zipfile.ZIP_STORED
        assert archive.testzip() is None
    assert "manifest.json" in noms
    assert "__init__.py" in noms
    assert not any(n.startswith("custom_components/") for n in noms)
    assert not any("__pycache__" in n or n.endswith((".pyc", ".map")) for n in noms)
    # CA17 : la licence MIT et les deux avis des tiers voyagent avec le code.
    assert {"LICENSE", "LICENCES-TIERS.txt", "frontend/LICENCES-TIERS.txt"} <= set(noms)
    assert "brand/icon.png" in noms
    assert "brand/icon@2x.png" in noms
    # Tous les fichiers de l'intégration, plus LICENSE.
    attendus = {
        p.relative_to(copie).as_posix()
        for p in copie.rglob("*")
        if p.is_file() and "__pycache__" not in p.parts
    }
    assert set(noms) == attendus | {"LICENSE"}


def test_somme_et_determinisme(copie: Path, tmp_path: Path) -> None:
    """CA13 : deux constructions donnent le même zip ; la somme est écrite."""
    premier = _construire(copie, tmp_path / "a" / "kanban_familial.zip")
    # Un cache Python et une carte de sources ne changent rien.
    (copie / "__pycache__").mkdir(exist_ok=True)
    (copie / "__pycache__" / "manager.cpython-314.pyc").write_bytes(b"\0")
    (copie / "frontend" / "kanban-familial-panel.js.map").write_text("{}")
    second = _construire(copie, tmp_path / "b" / "kanban_familial.zip")
    contenu = premier.chemin.read_bytes()
    assert contenu == second.chemin.read_bytes()
    assert premier.sha256 == hashlib.sha256(contenu).hexdigest()
    somme = premier.chemin.with_name("kanban_familial.zip.sha256")
    assert somme.read_text(encoding="utf-8") == (
        f"{premier.sha256}  kanban_familial.zip\n"
    )


def test_source_date_epoch(
    copie: Path, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """La date des entrées suit SOURCE_DATE_EPOCH (secondes paires)."""
    monkeypatch.setenv("SOURCE_DATE_EPOCH", "1795000001")  # 18/11/2026
    resultat = _construire(copie, tmp_path / "kanban_familial.zip")
    with zipfile.ZipFile(resultat.chemin) as archive:
        assert archive.infolist()[0].date_time[:3] == (2026, 11, 18)
        assert archive.infolist()[0].date_time[5] % 2 == 0
    monkeypatch.setenv("SOURCE_DATE_EPOCH", "demain")
    with pytest.raises(paquet.ErreurPaquet, match="SOURCE_DATE_EPOCH"):
        _construire(copie, tmp_path / "x.zip")


def test_version_verifiee(copie: Path, tmp_path: Path) -> None:
    """CA13 : manifeste = package.json, et = la version attendue (le tag)."""
    sortie = tmp_path / "kanban_familial.zip"
    version = _construire(copie, sortie).version
    assert version == _version_du_manifeste()
    assert _construire(copie, sortie, version_attendue=version).version == version
    with pytest.raises(paquet.ErreurPaquet, match="attendue"):
        _construire(copie, sortie, version_attendue="9.9.9")

    autre = tmp_path / "package.json"
    autre.write_text('{"version": "1.0.1"}', encoding="utf-8")
    with pytest.raises(paquet.ErreurPaquet, match="versions différentes"):
        _construire(copie, sortie, package_json=autre)
    autre.write_text('{"version": "un"}', encoding="utf-8")
    with pytest.raises(paquet.ErreurPaquet, match="version invalide"):
        _construire(copie, sortie, package_json=autre)
    autre.write_text("pas du json", encoding="utf-8")
    with pytest.raises(paquet.ErreurPaquet, match="version illisible"):
        _construire(copie, sortie, package_json=autre)


@pytest.mark.parametrize("nom", ["notes.md", "image.svg", "frontend/demo.html", ".env"])
def test_fichier_interdit_refuse(copie: Path, tmp_path: Path, nom: str) -> None:
    """CA13 : un fichier hors de la liste autorisée fait échouer le paquet."""
    (copie / nom).write_text("x", encoding="utf-8")
    with pytest.raises(paquet.ErreurPaquet, match="hors de la liste autorisée"):
        _construire(copie, tmp_path / "kanban_familial.zip")


@pytest.mark.parametrize(
    "nom", ["manifest.json", "brand/icon.png", "LICENCES-TIERS.txt", "services.yaml"]
)
def test_fichier_obligatoire_manquant(copie: Path, tmp_path: Path, nom: str) -> None:
    """CA13 : un fichier obligatoire manquant fait échouer le paquet."""
    (copie / nom).unlink()
    with pytest.raises(paquet.ErreurPaquet):
        _construire(copie, tmp_path / "kanban_familial.zip")


def test_contournements_windows_refuses(copie: Path, tmp_path: Path) -> None:
    """Un fichier qui cite les contournements des tests Windows est refusé."""
    (copie / "aide.py").write_text(
        "# voir developpement/outils/" + "windows\n", encoding="utf-8"
    )
    with pytest.raises(paquet.ErreurPaquet, match="contournements"):
        _construire(copie, tmp_path / "kanban_familial.zip")


def test_licence_absente_ou_dans_l_integration(copie: Path, tmp_path: Path) -> None:
    """LICENSE vient de la racine du dépôt, jamais de l'intégration."""
    sortie = tmp_path / "kanban_familial.zip"
    with pytest.raises(paquet.ErreurPaquet, match="LICENSE introuvable"):
        _construire(copie, sortie, licence=tmp_path / "absente")
    (copie / "LICENSE.txt").write_text("MIT", encoding="utf-8")
    shutil.move(copie / "LICENSE.txt", copie / "LICENSE")
    with pytest.raises(paquet.ErreurPaquet):
        _construire(copie, sortie)


def test_taille_maximale(
    copie: Path, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Au-delà de la taille maximale, le zip est refusé et effacé."""
    monkeypatch.setattr(paquet, "TAILLE_MAX", 1000)
    sortie = tmp_path / "kanban_familial.zip"
    with pytest.raises(paquet.ErreurPaquet, match="trop gros"):
        _construire(copie, sortie)
    assert not sortie.exists()


def test_paquet_du_depot(tmp_path: Path, capsys: pytest.CaptureFixture[str]) -> None:
    """Le vrai dossier de l'intégration se construit par la ligne de commande."""
    sortie = tmp_path / "kanban_familial.zip"
    assert paquet._main(["construire", "--sortie", str(sortie)]) == 0
    sortie_texte = capsys.readouterr().out
    assert "manifest.json" in sortie_texte
    assert f"version {_version_du_manifeste()}" in sortie_texte
    assert sortie.with_name("kanban_familial.zip.sha256").is_file()
    # P3-f, CA20 : le sous-paquet des textes du serveur est dans le zip.
    with zipfile.ZipFile(sortie) as archive:
        noms = set(archive.namelist())
    assert {
        "langues/__init__.py",
        "langues/contrat.py",
        "langues/fr.py",
        "langues/en.py",
    } <= noms
    assert (
        paquet._main(
            ["construire", "--sortie", str(sortie), "--version-attendue", "0.0.1"]
        )
        == 1
    )
    assert "Erreur" in capsys.readouterr().err


# ---------------------------------------------------------------------------
# Notes de version (CA15)
# ---------------------------------------------------------------------------

JOURNAL = """# Journal des versions

## [1.1.0] - 2027-01-15

### Nouveautés

- Une fonction.

## [1.0.1] - AAAA-MM-JJ

### Corrections

- Un correctif.

## [1.0.0] - 2026-12-01

## [0.9.0] - 2026-11-30

- Version interne.
"""


@pytest.fixture
def journal(tmp_path: Path) -> Path:
    chemin = tmp_path / "CHANGELOG.md"
    chemin.write_text(JOURNAL, encoding="utf-8")
    return chemin


def test_notes_extraites(journal: Path) -> None:
    """CA15 : la section de la version, sans son titre ni la suivante."""
    texte = paquet.notes("1.1.0", changelog=journal, exiger_date=True)
    assert texte == "### Nouveautés\n\n- Une fonction.\n"
    assert paquet.notes("0.9.0", changelog=journal) == "- Version interne.\n"


def test_notes_absentes_vides_ou_non_datees(journal: Path, tmp_path: Path) -> None:
    """CA14, CA15 : section absente ou vide refusée ; date exigée sur un tag."""
    with pytest.raises(paquet.ErreurPaquet, match="absente"):
        paquet.notes("2.0.0", changelog=journal)
    with pytest.raises(paquet.ErreurPaquet, match="vide"):
        paquet.notes("1.0.0", changelog=journal)
    # À blanc, une section non datée passe ; sur un tag, elle est refusée.
    assert "Un correctif" in paquet.notes("1.0.1", changelog=journal)
    with pytest.raises(paquet.ErreurPaquet, match="non datée"):
        paquet.notes("1.0.1", changelog=journal, exiger_date=True)
    journal.write_text("## [1.2.0] - 2027-02-30\n\n- x\n", encoding="utf-8")
    with pytest.raises(paquet.ErreurPaquet, match="date impossible"):
        paquet.notes("1.2.0", changelog=journal, exiger_date=True)
    with pytest.raises(paquet.ErreurPaquet, match="illisible"):
        paquet.notes("1.0.0", changelog=tmp_path / "absent.md")


def test_notes_du_journal_du_depot(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    """CA15 : le journal du dépôt a une section 1.0.0 en français, datée pour la publication."""
    texte = paquet.notes("1.0.0")
    assert "Première version publique" in texte
    assert "2026.11" in texte
    assert "1.7" in texte
    assert "HACS" in texte
    # Datée le 06/12/2026 : la publication sur tag l'accepte.
    assert paquet.notes("1.0.0", exiger_date=True) == texte
    sortie = tmp_path / "notes.md"
    assert paquet._main(["notes", "--version", "1.0.0", "--sortie", str(sortie)]) == 0
    assert sortie.read_text(encoding="utf-8") == texte
    assert paquet._main(["notes", "--version", "1.0.0"]) == 0
    assert capsys.readouterr().out == texte
    journal = (DEPOT / "CHANGELOG.md").read_text(encoding="utf-8")
    assert journal.startswith("# Journal des versions")
    assert "sauvegarde" in journal


def test_notes_de_la_version_du_manifeste() -> None:
    """P3-d, CA3 : la version du manifeste a sa section datée dans le journal."""
    version = _version_du_manifeste()
    texte = paquet.notes(version, exiger_date=True)
    assert "### À savoir avant de mettre à jour" in texte
    if version.split(".")[2] == "0":
        assert "### Nouveautés" in texte
        assert "### Changements" in texte
    else:
        # x.y.z, z > 0 : des corrections, ou des nouveautés de pur affichage (1.8.2).
        assert "### Corrigé" in texte or "### Nouveautés" in texte


def test_notes_1_1_0_du_journal() -> None:
    """P3-d, CA3 : la section 1.1.0, datée, dit l'option et le stockage 1.8."""
    texte = paquet.notes("1.1.0", exiger_date=True)
    assert "Le jour prévu, pas avant" in texte
    assert "**1.8**" in texte
    assert "1.0.0" in texte


def test_notes_1_2_0_du_journal() -> None:
    """P3-e : la section 1.2.0, datée, dit les modèles, le bouton et le stockage 1.9."""
    texte = paquet.notes("1.2.0", exiger_date=True)
    assert "Modèles de tâches" in texte
    assert "button.kanban_modele_" in texte
    assert "appliquer_modele" in texte
    assert "**1.9**" in texte
    assert "1.1.0" in texte


def test_notes_1_3_0_du_journal() -> None:
    """P3-f, CA20 : la section 1.3.0, datée, dit la langue, le stockage 1.10."""
    texte = paquet.notes("1.3.0", exiger_date=True)
    assert "Langue" in texte
    assert "English" in texte
    assert "**1.10**" in texte
    assert "1.2.0" in texte


def test_notes_1_4_0_du_journal() -> None:
    """P3-g, CA27 : la section 1.4.0, datée, dit la vérification, le stockage 1.11
    et le retour arrière."""
    texte = paquet.notes("1.4.0", exiger_date=True)
    assert "Coups de main à vérifier" in texte
    assert "verifier_coup_de_main" in texte
    assert "kanban_familial_ticket_review" in texte
    assert "**1.11**" in texte
    assert "1.3.0" in texte


def test_notes_1_5_0_du_journal() -> None:
    """P3-h, CA24 : la section 1.5.0, datée, dit les envies proposées, le
    stockage 1.12 et le retour en arrière."""
    texte = paquet.notes("1.5.0", exiger_date=True)
    assert "Envies proposées par les parents" in texte
    assert "Une seule fois" in texte
    assert "**1.12**" in texte
    assert "1.4.0" in texte


def test_notes_1_6_0_du_journal() -> None:
    """P3-i : la section 1.6.0, datée, dit l'heure d'apparition, l'annonce de
    08:00, le stockage 1.13 et le retour en arrière."""
    texte = paquet.notes("1.6.0", exiger_date=True)
    assert "heure d'apparition" in texte
    assert "À partir de" in texte
    assert "8 h" in texte
    assert "**1.13**" in texte
    assert "1.5.0" in texte
