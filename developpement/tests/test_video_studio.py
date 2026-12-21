"""Le studio des vidéos et l'émulateur Android (lot P4-b, complément du 11/12/2026).

Le poste et la CI refont les vidéos par la même commande, dans la même
image (``outils/video/studio/Dockerfile``), avec la même HA jetable
(``outils/video/compose.yml``). On fige ici ce qui garantit des sorties
pareilles et ce qui protège : versions épinglées, port publié sur la boucle
locale seulement, jamais ``network_mode: host``, émulateur Android hors des
conteneurs, avec un repli qui laisse le workflow vert.
"""

from __future__ import annotations

import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
from typing import Any

import pytest
import yaml

DEVELOPPEMENT = Path(__file__).parent.parent
RACINE = DEVELOPPEMENT.parent
VIDEO = DEVELOPPEMENT / "outils" / "video"
STUDIO = VIDEO / "studio"
ANDROID = DEVELOPPEMENT / "e2e" / "videos" / "android"
WORKFLOW = RACINE / ".github" / "workflows" / "videos.yml"

SCRIPTS = (
    VIDEO / "refaire.sh",
    VIDEO / "emulateur-ci.sh",
    STUDIO / "entree.sh",
)


def _texte(chemin: Path) -> str:
    return chemin.read_text(encoding="utf-8")


def _compose() -> dict[str, Any]:
    return yaml.safe_load(_texte(VIDEO / "compose.yml"))


def _workflow() -> dict[str, Any]:
    donnees = yaml.safe_load(_texte(WORKFLOW))
    donnees["on"] = donnees.pop(True)
    return donnees


def _etapes() -> list[dict[str, Any]]:
    return _workflow()["jobs"]["videos"]["steps"]


def _image_ha_par_defaut() -> str:
    """L'image de HA par défaut de refaire.sh (la référence), épinglée par son empreinte."""
    trouve = re.search(
        r'HA_IMAGE="\$\{HA_IMAGE:-([^}]+)\}"', _texte(VIDEO / "refaire.sh")
    )
    assert trouve
    assert re.fullmatch(
        r"ghcr\.io/home-assistant/home-assistant:\d{4}\.\d+\.\d+@sha256:[0-9a-f]{64}",
        trouve.group(1),
    )
    return trouve.group(1)


# ---------------------------------------------------------------------------
# L'image du studio


def test_studio_part_de_playwright_a_la_version_des_prises() -> None:
    """Même Playwright que ``e2e/package.json`` : mêmes navigateurs, mêmes images."""
    paquet = json.loads(_texte(DEVELOPPEMENT / "e2e" / "package.json"))
    version = paquet["devDependencies"]["@playwright/test"]
    assert re.fullmatch(r"\d+\.\d+\.\d+", version), "version de Playwright non épinglée"
    depart = re.search(r"^FROM (\S+)$", _texte(STUDIO / "Dockerfile"), re.MULTILINE)
    assert depart
    # Le tag, et l'empreinte de l'image (chaîne d'approvisionnement).
    assert re.fullmatch(
        rf"mcr\.microsoft\.com/playwright:v{re.escape(version)}-noble@sha256:[0-9a-f]{{64}}",
        depart.group(1),
    )


def test_studio_outils_du_montage_epingles() -> None:
    """ffmpeg, Pillow épinglé, Noto Sans, locales des dates, client adb."""
    dockerfile = _texte(STUDIO / "Dockerfile")
    assert re.search(r"^ARG PILLOW=\d+\.\d+\.\d+$", dockerfile, re.MULTILINE)
    assert '"pillow==${PILLOW}"' in dockerfile
    for paquet in ("ffmpeg", "fonts-noto-core", "locales", "adb", "unzip", "curl"):
        assert re.search(rf"\b{re.escape(paquet)}\b", dockerfile), paquet
    assert re.search(r"locale-gen .*fr_FR\.UTF-8", dockerfile)
    assert re.search(r"locale-gen .*en_GB\.UTF-8", dockerfile)
    # Les navigateurs de l'image, pas de téléchargement à chaque prise.
    assert re.search(r"^ENV STUDIO=1", dockerfile, re.MULTILINE)
    assert (
        'ENTRYPOINT ["bash", "developpement/outils/video/studio/entree.sh"]'
        in dockerfile
    )


# ---------------------------------------------------------------------------
# Le compose : HA jetable et studio


def test_compose_ha_jetable_sur_la_boucle_locale() -> None:
    """Port 8123 sur 127.0.0.1 seulement, réseau à part, même image que la CI."""
    compose = _compose()
    ha = compose["services"]["ha"]
    assert ha["image"] == f"${{HA_IMAGE:-{_image_ha_par_defaut()}}}"
    assert ha["ports"] == ["127.0.0.1:${HA_PORT:-8123}:8123"]
    assert ha["networks"] == ["studio"]
    # HA attend la configuration du studio, puis s6-overlay devient le PID 1.
    assert ".pret" in " ".join(ha["entrypoint"])
    assert "exec /init" in " ".join(ha["entrypoint"])
    assert "ha-config:/config" in ha["volumes"]


def test_compose_jamais_de_reseau_de_l_hote() -> None:
    compose = _compose()
    lignes = [
        ligne.split("#", 1)[0] for ligne in _texte(VIDEO / "compose.yml").splitlines()
    ]
    assert not any("network_mode" in ligne for ligne in lignes)
    for nom, service in compose["services"].items():
        assert "network_mode" not in service, nom
        assert not service.get("privileged"), nom
        assert service["networks"] == ["studio"], nom
    assert set(compose["networks"]) == {"studio"}


def test_compose_studio_vise_la_ha_du_compose() -> None:
    """Le studio parle au service « ha » et au serveur adb de l'hôte, rien d'autre."""
    studio = _compose()["services"]["studio"]
    env = studio["environment"]
    assert env["HA_URL"] == "http://ha:8123"
    assert env["HA_CONFIG"] == "/ha-config"
    assert (
        env["ADB_SERVER_SOCKET"]
        == "${ADB_SERVER_SOCKET:-tcp:host.docker.internal:5037}"
    )
    assert studio["build"]["context"] == "studio"
    assert studio["depends_on"] == ["ha"]
    assert "../../..:/depot" in studio["volumes"]
    assert "ha-config:/ha-config" in studio["volumes"]
    # Les modules Node du conteneur, à part de ceux du poste.
    assert any(
        v.endswith(":/depot/developpement/e2e/node_modules") for v in studio["volumes"]
    )
    assert "host.docker.internal:host-gateway" in studio["extra_hosts"]


def test_sorties_du_studio_ignorees_par_git() -> None:
    ignores = _texte(RACINE / ".gitignore")
    for chemin in (
        "developpement/e2e/videos-sortie/",
        "developpement/e2e/prises/",
        "developpement/e2e/.android/",
        "developpement/e2e/.auth/",
        "developpement/e2e/test-results-videos/",
    ):
        assert chemin in ignores, chemin


def test_refaire_refuse_une_ha_deja_servie() -> None:
    """Une HA neuve par langue : refaire.sh refuse une HA du studio qui a servi."""
    refaire = _texte(VIDEO / "refaire.sh")
    assert '[ -e "$HA_CONFIG/.pret" ]' in refaire
    assert "down -v" in refaire
    assert 'touch "$config/.pret"' in refaire


@pytest.mark.parametrize("chemin", SCRIPTS, ids=lambda c: c.name)
def test_scripts_shell_en_lf(chemin: Path) -> None:
    """Montés dans un conteneur Linux : fins de ligne LF, même sous Windows."""
    assert b"\r\n" not in chemin.read_bytes()
    assert chemin.read_bytes().startswith(b"#!/usr/bin/env bash\n")
    attributs = _texte(RACINE / ".gitattributes")
    assert re.search(r"^\*\.sh text eol=lf$", attributs, re.MULTILINE)


# ---------------------------------------------------------------------------
# Le workflow


def test_workflow_utilise_le_studio() -> None:
    """La CI construit et lance la même image que le poste."""
    commandes = "\n".join(e.get("run", "") for e in _etapes())
    assert (
        _workflow()["jobs"]["videos"]["env"]["COMPOSE"]
        == "developpement/outils/video/compose.yml"
    )
    assert 'docker compose -f "$COMPOSE" build studio' in commandes
    assert 'docker compose -f "$COMPOSE" run --rm studio "$LANGUE"' in commandes
    # Plus d'outils installés sur le runner : tout est dans l'image.
    assert "apt-get" not in commandes
    assert "pip install" not in commandes
    assert not any("setup-python" in e.get("uses", "") for e in _etapes())
    # La même image épinglée que refaire.sh et compose.yml, sauf version
    # demandée à la main.
    image = _workflow()["jobs"]["videos"]["env"]["HA_IMAGE"]
    assert image.endswith(f"'{_image_ha_par_defaut()}' }}}}")


def test_workflow_actions_epinglees() -> None:
    """Les actions de videos.yml sont épinglées par le SHA d'un commit, comme release.yml."""
    for etape in _etapes():
        if "uses" in etape:
            _action, _, reference = etape["uses"].partition("@")
            assert re.fullmatch(r"[0-9a-f]{40}", reference), etape["uses"]
    texte = _texte(WORKFLOW)
    assert all(
        re.search(r"@[0-9a-f]{40} # v\d+\.\d+\.\d+$", ligne)
        for ligne in texte.splitlines()
        if "uses:" in ligne
    )


def test_workflow_emulateur_sans_bloquer() -> None:
    """L'émulateur peut échouer : la prise T5 se replie, le workflow reste vert."""
    etapes = {e.get("id") or e.get("name"): e for e in _etapes()}
    emulateur = etapes["emulateur"]
    assert emulateur["continue-on-error"] is True
    assert emulateur["run"] == "developpement/outils/video/emulateur-ci.sh demarrer"
    refaire = etapes["refaire"]
    assert "steps.emulateur.outcome == 'success'" in refaire["env"]["VIDEO_ANDROID"]
    arret = etapes["Arrêter HA et l'émulateur"]
    assert arret["if"] == "always()"
    assert 'docker compose -f "$COMPOSE" down -v' in arret["run"]
    assert "emulateur-ci.sh arreter" in arret["run"]
    ordre = [e.get("id") or e.get("name") for e in _etapes()]
    assert ordre.index("Arrêter HA et l'émulateur") < ordre.index("purge")


def test_workflow_purge_les_dossiers_du_studio() -> None:
    """La purge couvre tout ce qui est déposé (chemins du studio)."""
    etapes = {e.get("id") or e.get("name"): e for e in _etapes()}
    purge = etapes["purge"]["run"]
    for chemin in (
        '"$SORTIE/release"',
        '"$SORTIE/medias"',
        '"$SORTIE/planches"',
        '"$PRISES"',
    ):
        assert chemin in purge, chemin
    deposes = [
        e["with"]["path"] for e in _etapes() if "upload-artifact" in e.get("uses", "")
    ]
    for chemin in deposes:
        for ligne in str(chemin).splitlines():
            assert ligne.strip().startswith("developpement/e2e/"), ligne


def test_emulateur_ci_serveur_adb_et_avd() -> None:
    script = _texte(VIDEO / "emulateur-ci.sh")
    # Build « user » (google_apis_playstore) : pas de console série à l'image.
    image = "system-images;android-37.0;google_apis_playstore;x86_64"
    assert f'ANDROID_IMAGE="${{ANDROID_IMAGE:-{image}}}"' in script
    assert _workflow()["jobs"]["videos"]["env"]["ANDROID_IMAGE"] == image
    assert "-no-snapshot -wipe-data" in script
    assert (
        'node developpement/e2e/videos/android/avd.ts --image "$ANDROID_IMAGE"'
        in script
    )
    # Réservé à la CI.
    assert (
        '[ "${GITHUB_ACTIONS:-}" = true ] || { echo "CI seulement" >&2; exit 2; }'
        in script
    )
    # Le serveur adb sur la boucle locale, relayé sur la passerelle de Docker
    # seulement : jamais sur toutes les interfaces.
    assert " -a " not in script and "-a -P" not in script
    assert 'socat "TCP-LISTEN:5037,bind=$passerelle,reuseaddr,fork"' in script
    arret = script.split("arreter)", 1)[1].split(";;", 1)[0]
    assert "emu kill" in arret
    assert '"$adb" kill-server' in arret
    assert "socat" in arret
    # La liste des paquets en continuations, une ligne courte chacune.
    installation = script.split("apt-get install", 1)[1].split("> /dev/null", 1)[0]
    assert installation.count("\\\n") >= 3
    assert all(len(ligne) <= 100 for ligne in installation.splitlines())


def test_emulateur_ci_refuse_le_poste(tmp_path: Path) -> None:
    """Hors de GitHub Actions, le script s'arrête avant toute commande."""
    bash = shutil.which("bash")
    if bash is None or sys.platform == "win32":
        pytest.skip(
            "script CI Linux ; le bash du poste Windows (WSL) ne lit pas les chemins Windows"
        )
    import os

    env = {k: v for k, v in os.environ.items() if k != "GITHUB_ACTIONS"}
    resultat = subprocess.run(
        [bash, str(VIDEO / "emulateur-ci.sh"), "arreter"],
        capture_output=True,
        text=True,
        env=env,
        cwd=tmp_path,
        timeout=30,
    )
    assert resultat.returncode == 2
    assert "CI seulement" in resultat.stderr


# ---------------------------------------------------------------------------
# L'outillage Android


def test_apk_companion_epingle() -> None:
    """La variante minimal, une version fixe, sa somme SHA-256 vérifiée."""
    companion = _texte(ANDROID / "companion.ts")
    assert re.search(r'version: "\d{4}\.\d{1,2}\.\d+"', companion)
    assert re.search(r'sha256: "[0-9a-f]{64}"', companion)
    assert 'fichier: "app-minimal-release.apk"' in companion
    assert "https://github.com/home-assistant/android/releases/download/" in companion
    assert "somme SHA-256 inattendue" in companion


def test_android_ne_vise_que_l_emulateur_dedie_et_la_ha_jetable() -> None:
    adb = _texte(ANDROID / "adb.ts")
    assert 'process.env.KF_AVD ?? "kanban-video"' in adb
    assert "ro.boot.qemu.avd_name" in adb
    assert 'qemu === "1"' in adb
    telephone = _texte(ANDROID / "telephone.ts")
    assert '"http://10.0.2.2:8123"' in telephone
    # La cible est vérifiée avant toute connexion (jeton de la HA jetable).
    corps = telephone.split("export async function preparerAndroid", 1)[1]
    assert corps.index("verifierCible") < corps.index("connecterCompanion")
    # Ni compte Google, ni autre AVD.
    for fichier in ANDROID.glob("*.ts"):
        assert "Medium_Phone" not in _texte(fichier), fichier.name
        assert "accounts.google" not in _texte(fichier), fichier.name


def test_mot_de_passe_de_claire_purge() -> None:
    """Le mot de passe gardé pour l'app de l'émulateur est une clé purgée."""
    import importlib.util

    chemin = DEVELOPPEMENT / "outils" / "purge_secrets.py"
    spec = importlib.util.spec_from_file_location("purge_secrets_studio", chemin)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    assert "mot_de_passe" in module.CLES_SECRETES
    assert "mot_de_passe: mdpClaire" in _texte(
        DEVELOPPEMENT / "e2e" / "outils" / "ha.ts"
    )


def _node_avec_types() -> str | None:
    node = shutil.which("node")
    if not node:
        return None
    version = subprocess.run([node, "--version"], capture_output=True, text=True).stdout
    trouve = re.match(r"v(\d+)\.(\d+)", version.strip())
    if not trouve or (int(trouve.group(1)), int(trouve.group(2))) < (22, 18):
        return None
    return node


def test_lectures_android_sous_node() -> None:
    """Lectures d'UI Automator et de dumpsys, AVD, APK (essais-node.ts)."""
    node = _node_avec_types()
    if node is None:
        pytest.skip("Node 22.18 ou plus absent (types TypeScript)")
    resultat = subprocess.run(
        [node, "--test", str(ANDROID / "essais-node.ts")],
        capture_output=True,
        text=True,
        encoding="utf-8",
        cwd=RACINE,
        timeout=120,
    )
    assert resultat.returncode == 0, resultat.stdout[-2000:] + resultat.stderr[-2000:]


# ---------------------------------------------------------------------------
# Lot P4-c : la matrice langue × cible (analyse 7.7, CA13)


def test_workflow_matrice_langue_cible() -> None:
    """Le job « plan » tire les cibles de l'entrée ; une PR refait tout."""
    workflow = _workflow()
    plan = workflow["jobs"]["plan"]
    assert not any("uses" in e for e in plan["steps"])
    script = plan["steps"][0]["run"]
    assert '["presentation","modes-a","modes-b","modes-c","modes-d"]' in script
    assert 'modes) cibles=\'["modes-a","modes-b","modes-c","modes-d"]\'' in script
    assert "inputs.cible || 'tout'" in plan["steps"][0]["env"]["DEMANDE"]
    entree = workflow["on"]["workflow_dispatch"]["inputs"]["cible"]
    assert entree["options"] == ["tout", "presentation", "modes"]
    assert entree["default"] == "tout"
    videos = workflow["jobs"]["videos"]
    assert videos["needs"] == "plan"
    assert videos["strategy"]["fail-fast"] is False
    assert videos["strategy"]["matrix"]["langue"] == ["fr", "en"]
    assert "needs.plan.outputs.cibles" in videos["strategy"]["matrix"]["cible"]
    assert videos["timeout-minutes"] == 80
    commandes = "\n".join(e.get("run", "") for e in _etapes())
    assert (
        'docker compose -f "$COMPOSE" run --rm studio "$LANGUE" "$CIBLE"' in commandes
    )
    chemins = workflow["on"]["pull_request"]["paths"]
    for chemin in (
        "developpement/e2e/playwright.modes.config.ts",
        "developpement/outils/images_guide.py",
    ):
        assert chemin in chemins


def test_workflow_emulateur_seulement_pour_les_notifications() -> None:
    """L'émulateur ne démarre que pour la présentation et le lot b (P6, P8)."""
    etapes = {e.get("id") or e.get("name"): e for e in _etapes()}
    condition = etapes["emulateur"]["if"]
    assert "matrix.cible == 'presentation'" in condition
    assert "matrix.cible == 'modes-b'" in condition
    for lot in ("a", "c", "d"):
        assert f"modes-{lot}" not in condition


def test_workflow_purge_et_artefacts_des_modes() -> None:
    """Purge des sorties et des rapports des modes ; artefacts nommés par lot."""
    etapes = {e.get("id") or e.get("name"): e for e in _etapes()}
    purge = etapes["purge"]["run"]
    for chemin in (
        '"$SORTIE/modes/release"',
        '"$SORTIE/modes/medias"',
        '"$SORTIE/modes/planches"',
        "developpement/e2e/test-results-modes",
        "developpement/e2e/playwright-report-modes",
    ):
        assert chemin in purge, chemin
    noms = etapes["Noms de la cible"]["run"]
    assert 'echo "SUFFIXE=modes-$LANGUE-${CIBLE#modes-}"' in noms
    assert 'echo "VIDEOS=videos-$LANGUE"' in noms
    depots = {
        e["with"]["name"]: e
        for e in _etapes()
        if "upload-artifact" in e.get("uses", "")
    }
    assert set(depots) == {
        "${{ env.VIDEOS }}",
        "medias-${{ env.SUFFIXE }}${{ steps.replis.outputs.suffixe }}",
        "planches-${{ env.SUFFIXE }}",
        "prises-${{ env.SUFFIXE }}",
        "diagnostic-videos-${{ env.SUFFIXE }}",
    }
    assert "steps.refaire.outcome == 'success'" in depots["${{ env.VIDEOS }}"]["if"]
    assert depots["prises-${{ env.SUFFIXE }}"]["with"]["retention-days"] == 3
    assert (
        "test-results-modes"
        in depots["diagnostic-videos-${{ env.SUFFIXE }}"]["with"]["path"]
    )


def test_e2e_ne_lance_pas_les_modes() -> None:
    """e2e.yml ignore la configuration des prises des modes."""
    e2e = _texte(RACINE / ".github" / "workflows" / "e2e.yml")
    assert '"!developpement/e2e/playwright.modes.config.ts"' in e2e
    ignores = _texte(RACINE / ".gitignore")
    assert "developpement/e2e/test-results-modes/" in ignores
    assert "developpement/e2e/playwright-report-modes/" in ignores
