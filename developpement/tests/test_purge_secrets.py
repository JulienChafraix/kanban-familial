"""Purge des secrets avant le dépôt des artefacts (relecture P4, tour 1).

outils/purge_secrets.py, sur de faux comptes et de fausses traces : les
archives qui contiennent un jeton sont supprimées, les autres gardées ; un
fichier ordinaire qui en contient un fait échouer le script ; aucune valeur
n'est affichée.
"""

from __future__ import annotations

import base64
import importlib.util
import io
import json
from pathlib import Path
import sys
from types import ModuleType
import zipfile

import pytest

DEVELOPPEMENT = Path(__file__).parent.parent

ACCES = "eyJhbGciOiJIUzI1NiJ9.faux-jeton-acces.signature"
RAFRAICHI = "f" * 64 + "0123456789abcdef"
LONGUE = "eyJhbGciOiJIUzI1NiJ9.faux-longue-duree.signature"
ANCIEN = "eyJhbGciOiJIUzI1NiJ9.ancien-jeton-acces.signature"
SECRETS = (ACCES, RAFRAICHI, LONGUE, ANCIEN)


def _charger() -> ModuleType:
    spec = importlib.util.spec_from_file_location(
        "purge_secrets_kanban", DEVELOPPEMENT / "outils" / "purge_secrets.py"
    )
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


purge = _charger()


@pytest.fixture(autouse=True)
def _hors_actions(monkeypatch: pytest.MonkeyPatch) -> None:
    """Hors de GitHub Actions par défaut, même quand la CI lance ces tests."""
    monkeypatch.delenv("GITHUB_ACTIONS", raising=False)


@pytest.fixture
def comptes(tmp_path: Path) -> Path:
    """Un comptes.json comme celui du globalSetup (valeurs factices)."""
    chemin = tmp_path / ".auth" / "comptes.json"
    chemin.parent.mkdir()
    jetons = {
        "access_token": ACCES,
        "refresh_token": RAFRAICHI,
        "expires_in": 1800,
        "token_type": "Bearer",
    }
    chemin.write_text(
        json.dumps(
            {
                "comptes": {
                    "parent": {
                        "nom": "Parent",
                        "identifiant": "parent",
                        "utilisateur_id": "0123456789abcdef0123456789abcdef",
                        "jetons": jetons,
                        "anciens_jetons": [ANCIEN],
                    }
                },
                "longue_duree": LONGUE,
                "version_ha": "2026.11.3",
            }
        ),
        encoding="utf-8",
    )
    return chemin


def _zip(chemin: Path, membres: dict[str, bytes]) -> Path:
    chemin.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(chemin, "w", zipfile.ZIP_DEFLATED) as archive:
        for nom, contenu in membres.items():
            archive.writestr(nom, contenu)
    return chemin


def _zip_en_octets(membres: dict[str, bytes]) -> bytes:
    tampon = io.BytesIO()
    with zipfile.ZipFile(tampon, "w", zipfile.ZIP_DEFLATED) as archive:
        for nom, contenu in membres.items():
            archive.writestr(nom, contenu)
    return tampon.getvalue()


def test_secrets_lus_dans_comptes(comptes: Path, tmp_path: Path) -> None:
    """Jetons d'accès, de rafraîchissement, longue durée et anciens ; rien d'autre."""
    assert sorted(purge.lire_secrets(comptes)) == sorted(SECRETS)
    assert purge.lire_secrets(tmp_path / "absent.json") == []


@pytest.mark.parametrize("secret", SECRETS)
def test_archives_avec_secret_supprimees(
    comptes: Path, tmp_path: Path, secret: str
) -> None:
    """trace.zip et copie du rapport : supprimées si un membre contient un jeton."""
    depot = tmp_path / "depot"
    # Le script d'initialisation, tel que la trace l'enregistre (JSON).
    source = json.dumps({"jetons": {"access_token": secret}}).encode()
    trace = _zip(
        depot / "test-results" / "parcours" / "trace.zip", {"trace.trace": source}
    )
    copie = _zip(
        depot / "playwright-report" / "data" / "abc.zip", {"trace.network": source}
    )
    imbrique = _zip(
        depot / "test-results" / "autre" / "trace.zip",
        {"resources/x.zip": _zip_en_octets({"y.txt": b"Bearer " + secret.encode()})},
    )
    saine = _zip(depot / "test-results" / "sain" / "trace.zip", {"trace.trace": b"{}"})
    capture = depot / "test-results" / "parcours" / "test-failed-1.png"
    capture.write_bytes(b"\x89PNG pas de secret")

    supprimees, illisibles, restants = purge.purger(
        [depot], purge.lire_secrets(comptes)
    )

    assert sorted(supprimees) == sorted([trace, copie, imbrique])
    assert illisibles == []
    assert restants == []
    for chemin in (trace, copie, imbrique):
        assert not chemin.exists()
    assert saine.exists()
    assert capture.exists()


def test_fichier_ordinaire_avec_secret_fait_echouer(
    comptes: Path, tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    """Un journal qui contient un jeton n'est pas supprimé : le script échoue."""
    journal = tmp_path / "home-assistant.log"
    journal.write_text(f"INFO jeton {LONGUE}\n", encoding="utf-8")
    trace = _zip(tmp_path / "trace.zip", {"trace.trace": RAFRAICHI.encode()})

    code = purge._main(["--comptes", str(comptes), str(journal), str(trace)])

    assert code == 1
    assert journal.exists()
    assert not trace.exists()
    sortie = capsys.readouterr()
    assert str(journal) in sortie.err
    # Aucune valeur affichée, ni sur la sortie, ni sur les erreurs.
    for secret in SECRETS:
        assert secret not in sortie.out
        assert secret not in sortie.err


def test_rapport_html_avec_zip_en_base64(comptes: Path, tmp_path: Path) -> None:
    """Le zip en base64 du rapport HTML de Playwright est relu lui aussi."""
    rapport = tmp_path / "playwright-report" / "index.html"
    rapport.parent.mkdir()
    interne = base64.b64encode(_zip_en_octets({"report.json": ACCES.encode()}))
    rapport.write_bytes(
        b'<template id="playwrightReportBase64">data:application/zip;base64,'
        + interne
        + b"</template>"
    )
    supprimees, _, restants = purge.purger(
        [rapport.parent], purge.lire_secrets(comptes)
    )
    assert supprimees == []
    assert restants == [rapport]

    interne = base64.b64encode(_zip_en_octets({"report.json": b"{}"}))
    rapport.write_bytes(b"data:application/zip;base64," + interne)
    assert purge.purger([rapport.parent], purge.lire_secrets(comptes)) == ([], [], [])


def test_sans_secret_rien_ne_bouge(
    comptes: Path,
    tmp_path: Path,
    capsys: pytest.CaptureFixture[str],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Rien de touché sans secret ; dans Actions, les valeurs sont masquées d'abord."""
    monkeypatch.setenv("GITHUB_ACTIONS", "true")
    trace = _zip(tmp_path / "test-results" / "trace.zip", {"trace.trace": b"{}"})
    absent = tmp_path / "test-results-captures"
    assert purge._main(["--comptes", str(comptes), str(trace.parent), str(absent)]) == 0
    assert trace.exists()
    sortie = capsys.readouterr().out
    masques = [
        ligne for ligne in sortie.splitlines() if ligne.startswith("::add-mask::")
    ]
    assert sorted(m.removeprefix("::add-mask::") for m in masques) == sorted(SECRETS)
    # Hors des lignes de masque (cachées par Actions), aucune valeur.
    reste = "\n".join(ligne for ligne in sortie.splitlines() if ligne not in masques)
    for secret in SECRETS:
        assert secret not in reste


def test_sans_comptes_rien_a_purger(tmp_path: Path) -> None:
    """HA pas encore démarrée (aucun compte) : succès, rien de touché."""
    trace = _zip(tmp_path / "trace.zip", {"trace.trace": b"x"})
    assert purge._main(["--comptes", str(tmp_path / "absent.json"), str(tmp_path)]) == 0
    assert trace.exists()


# ---------------------------------------------------------------------------
# Relecture P4 (tour 2)
# ---------------------------------------------------------------------------


def _tronque(membres: dict[str, bytes]) -> bytes:
    """Un zip coupé au milieu, comme une trace écrite par un job annulé."""
    entier = _zip_en_octets(membres)
    return entier[: len(entier) // 2]


def test_archive_tronquee_supprimee_comme_un_secret(
    comptes: Path, tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    """Une archive qu'on ne relit pas peut cacher un jeton : supprimée, annoncée."""
    depot = tmp_path / "depot"
    # Membre compressé : le jeton n'apparaît pas en clair dans les octets.
    source = json.dumps({"jetons": {"access_token": ACCES}}).encode() * 200
    octets = _tronque({"trace.trace": source})
    assert ACCES.encode() not in octets
    with pytest.raises(zipfile.BadZipFile):
        zipfile.ZipFile(io.BytesIO(octets))
    tronquee = depot / "test-results" / "parcours" / "trace.zip"
    tronquee.parent.mkdir(parents=True)
    tronquee.write_bytes(octets)
    # Sans suffixe .zip mais avec l'en-tête PK.
    sans_suffixe = depot / "playwright-report" / "data" / "abc"
    sans_suffixe.parent.mkdir(parents=True)
    sans_suffixe.write_bytes(octets)
    # Un .zip vide (écriture interrompue tout de suite).
    vide = depot / "test-results" / "autre" / "trace.zip"
    vide.parent.mkdir(parents=True)
    vide.write_bytes(b"")
    # Une archive lisible qui en contient une tronquée.
    englobante = _zip(
        depot / "test-results" / "imbrique" / "trace.zip",
        {"resources/x.zip": _tronque({"y.txt": b"rien " * 500})},
    )
    saine = _zip(depot / "test-results" / "sain" / "trace.zip", {"trace.trace": b"{}"})

    code = purge._main(["--comptes", str(comptes), str(depot)])

    assert code == 0
    for chemin in (tronquee, sans_suffixe, vide, englobante):
        assert not chemin.exists(), chemin
    assert saine.exists()
    sortie = capsys.readouterr()
    for chemin in (tronquee, sans_suffixe, vide, englobante):
        assert (
            f"Supprimé (archive illisible, traitée comme un secret) : {chemin}"
            in sortie.out
        )
    assert "4 archive(s) supprimée(s) (dont 4 illisible(s))." in sortie.out
    for secret in SECRETS:
        assert secret not in sortie.out
        assert secret not in sortie.err


def test_rapport_html_avec_zip_illisible_fait_echouer(
    comptes: Path, tmp_path: Path
) -> None:
    """Un zip en base64 illisible dans le rapport HTML : rien n'est déposé."""
    rapport = tmp_path / "playwright-report" / "index.html"
    rapport.parent.mkdir()
    interne = base64.b64encode(_tronque({"report.json": ACCES.encode() * 50}))
    rapport.write_bytes(b"data:application/zip;base64," + interne)
    assert purge.purger([rapport.parent], purge.lire_secrets(comptes)) == (
        [],
        [],
        [rapport],
    )
    assert rapport.exists()


# ---------------------------------------------------------------------------
# Lot P4-b : le webhook du téléphone d'essai des vidéos
# ---------------------------------------------------------------------------

WEBHOOK = "0123456789abcdef" * 4


def test_webhook_du_telephone_d_essai(comptes: Path, tmp_path: Path) -> None:
    """CA10, CA14 : ``webhook_id`` est un secret ; l'archive qui le contient part."""
    donnees = json.loads(comptes.read_text(encoding="utf-8"))
    donnees["telephone"] = {"webhook_id": WEBHOOK, "nom": "Telephone essai"}
    comptes.write_text(json.dumps(donnees), encoding="utf-8")
    assert WEBHOOK in purge.lire_secrets(comptes)
    assert "Telephone essai" not in purge.lire_secrets(comptes)

    depot = tmp_path / "prises"
    trace = _zip(
        depot / "test-results" / "trace.zip",
        {"trace.network": b"/api/webhook/" + WEBHOOK.encode()},
    )
    filtre = depot / "verification" / "notification.json"
    filtre.parent.mkdir(parents=True)
    filtre.write_text('{"title": "A verifier"}', encoding="utf-8")

    supprimees, illisibles, restants = purge.purger(
        [depot], purge.lire_secrets(comptes)
    )

    assert supprimees == [trace]
    assert illisibles == []
    assert restants == []
    assert filtre.exists()
