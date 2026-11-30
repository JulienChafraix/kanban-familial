"""Paquet de l'intégration Kanban familial (lot P4, analyse 3.3.5).

Bibliothèque standard seulement. Sert à la CI, au workflow de version et au
bout en bout, qui installent tous le même zip.

    python outils/paquet.py construire --sortie dist/kanban_familial.zip \
        [--version-attendue 1.0.0]
    python outils/paquet.py notes --version 1.0.0 [--sortie notes.md] \
        [--exiger-date]

Le zip contient les fichiers de l'intégration **à sa racine** (manifest.json,
__init__.py...) : HACS l'extrait tel quel dans
config/custom_components/kanban_familial/ (``zip_release``). Il est
déterministe partout : chemins triés, date fixe (SOURCE_DATE_EPOCH, sinon
1980-01-01), droits 0644, et sans compression (``ZIP_STORED``). Compressé, le
zip dépendrait de la version de zlib du poste, et la somme SHA-256 changerait
entre le local et la CI. Non compressé, il pèse environ 1 Mo, bien sous la
limite de 5 Mo.

Les chemins par défaut se calculent depuis l'emplacement de ce fichier
(``developpement/outils/``) : le script se lance depuis n'importe quel
dossier.
"""

from __future__ import annotations

import argparse
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import UTC, datetime
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import zipfile

DEVELOPPEMENT = Path(__file__).resolve().parent.parent
DEPOT = DEVELOPPEMENT.parent
INTEGRATION = DEVELOPPEMENT / "custom_components" / "kanban_familial"
PACKAGE_JSON = DEVELOPPEMENT / "frontend" / "package.json"
LICENCE = DEPOT / "LICENSE"
CHANGELOG = DEPOT / "CHANGELOG.md"

NOM_ZIP = "kanban_familial.zip"
EXTENSIONS_AUTORISEES = frozenset({".py", ".json", ".yaml", ".js", ".txt", ".png"})
# Ignorés sans erreur : caches de Python et cartes de sources du bundle.
DOSSIERS_IGNORES = frozenset({"__pycache__"})
EXTENSIONS_IGNOREES = frozenset({".pyc", ".pyo", ".map"})
FICHIERS_OBLIGATOIRES = (
    "manifest.json",
    "__init__.py",
    "services.yaml",
    "icons.json",
    "translations/fr.json",
    "translations/en.json",
    "frontend/kanban-familial-panel.js",
    "frontend/kanban-familial-carte.js",
    "frontend/LICENCES-TIERS.txt",
    "LICENCES-TIERS.txt",
    "brand/icon.png",
)
# Les contournements des tests sous Windows n'entrent jamais dans le paquet.
# Écrits en morceaux pour que ce fichier ne se signale pas lui-même.
MOTIF_INTERDIT = re.compile("shim_" + "windows|outils" + r"[/\\]" + "windows")
TAILLE_MAX = 5 * 1024 * 1024
DATE_PAR_DEFAUT = (1980, 1, 1, 0, 0, 0)
DROITS = 0o100644  # fichier ordinaire, rw-r--r--
RE_VERSION = re.compile(r"^\d+\.\d+\.\d+$")


class ErreurPaquet(Exception):
    """Le paquet ne peut pas être construit (message en français)."""


@dataclass(frozen=True, slots=True)
class Paquet:
    """Résultat d'une construction."""

    chemin: Path
    fichiers: tuple[str, ...]
    taille: int
    sha256: str
    version: str


def _date_zip() -> tuple[int, int, int, int, int, int]:
    """Date des entrées : SOURCE_DATE_EPOCH si défini, sinon 1980-01-01."""
    epoque = os.environ.get("SOURCE_DATE_EPOCH")
    if not epoque:
        return DATE_PAR_DEFAUT
    try:
        instant = datetime.fromtimestamp(int(epoque), tz=UTC)
    except (ValueError, OverflowError) as err:
        raise ErreurPaquet(f"SOURCE_DATE_EPOCH invalide : {epoque!r}") from err
    # Le format zip ne connaît pas les dates d'avant 1980.
    instant = max(instant, datetime(1980, 1, 1, tzinfo=UTC))
    return (
        instant.year,
        instant.month,
        instant.day,
        instant.hour,
        instant.minute,
        instant.second - instant.second % 2,
    )


def _lire_version(chemin: Path, quoi: str) -> str:
    try:
        version = json.loads(chemin.read_text(encoding="utf-8"))["version"]
    except (OSError, ValueError, KeyError, TypeError) as err:
        raise ErreurPaquet(f"version illisible dans {quoi} ({chemin})") from err
    if not isinstance(version, str) or not RE_VERSION.match(version):
        raise ErreurPaquet(f"version invalide dans {quoi} : {version!r}")
    return version


def lister(integration: Path) -> list[str]:
    """Fichiers à mettre dans le zip, en chemins relatifs triés (séparateur /).

    Refuse tout fichier dont l'extension n'est pas autorisée, et tout fichier
    obligatoire manquant.
    """
    if not integration.is_dir():
        raise ErreurPaquet(f"dossier de l'intégration introuvable : {integration}")
    retenus: list[str] = []
    refuses: list[str] = []
    for chemin in integration.rglob("*"):
        relatif = chemin.relative_to(integration)
        if any(partie in DOSSIERS_IGNORES for partie in relatif.parts):
            continue
        if chemin.is_dir():
            continue
        if chemin.suffix in EXTENSIONS_IGNOREES:
            continue
        nom = relatif.as_posix()
        if chemin.suffix not in EXTENSIONS_AUTORISEES:
            refuses.append(nom)
            continue
        retenus.append(nom)
    if refuses:
        raise ErreurPaquet(
            "fichiers hors de la liste autorisée : " + ", ".join(sorted(refuses))
        )
    manquants = [f for f in FICHIERS_OBLIGATOIRES if f not in retenus]
    if manquants:
        raise ErreurPaquet("fichiers obligatoires manquants : " + ", ".join(manquants))
    return sorted(retenus)


def _verifier_contenu(integration: Path, fichiers: Sequence[str]) -> None:
    cites = []
    for nom in fichiers:
        if nom.endswith(".png"):
            continue
        texte = (integration / nom).read_text(encoding="utf-8")
        if MOTIF_INTERDIT.search(texte):
            cites.append(nom)
    if cites:
        raise ErreurPaquet(
            "les contournements Windows des tests sont cités dans : " + ", ".join(cites)
        )


def construire(
    sortie: Path,
    *,
    version_attendue: str | None = None,
    integration: Path = INTEGRATION,
    licence: Path = LICENCE,
    package_json: Path = PACKAGE_JSON,
) -> Paquet:
    """Construit le zip et sa somme SHA-256 ; renvoie ce qui a été écrit."""
    version = _lire_version(integration / "manifest.json", "manifest.json")
    version_panneau = _lire_version(package_json, "package.json")
    if version != version_panneau:
        raise ErreurPaquet(
            f"versions différentes : manifest.json {version}, "
            f"package.json {version_panneau}"
        )
    if version_attendue is not None and version != version_attendue:
        raise ErreurPaquet(
            f"version {version} dans le manifeste, {version_attendue} attendue (tag)"
        )
    if not licence.is_file():
        raise ErreurPaquet(f"LICENSE introuvable : {licence}")

    fichiers = lister(integration)
    if "LICENSE" in fichiers:
        raise ErreurPaquet("LICENSE ne doit pas être dans l'intégration")
    _verifier_contenu(integration, fichiers)

    date = _date_zip()
    entrees = sorted([*((f, integration / f) for f in fichiers), ("LICENSE", licence)])
    sortie.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(sortie, "w") as archive:
        for nom, source in entrees:
            info = zipfile.ZipInfo(nom, date_time=date)
            info.compress_type = zipfile.ZIP_STORED
            info.external_attr = DROITS << 16
            info.create_system = 3  # Unix : les droits ci-dessus sont lus
            archive.writestr(info, source.read_bytes())

    taille = sortie.stat().st_size
    if taille > TAILLE_MAX:
        sortie.unlink()
        raise ErreurPaquet(f"zip trop gros : {taille} octets (5 Mo au plus)")
    somme = hashlib.sha256(sortie.read_bytes()).hexdigest()
    sortie.with_name(sortie.name + ".sha256").write_text(
        f"{somme}  {sortie.name}\n", encoding="utf-8", newline="\n"
    )
    return Paquet(sortie, tuple(n for n, _ in entrees), taille, somme, version)


RE_TITRE_VERSION = re.compile(r"^## \[(?P<version>[^\]]+)\](?P<reste>.*)$")
RE_DATE = re.compile(r"^ - (\d{4})-(\d{2})-(\d{2})\s*$")


def notes(
    version: str, *, changelog: Path = CHANGELOG, exiger_date: bool = False
) -> str:
    """Section ``## [version]`` du journal des versions, sans son titre.

    Échoue si la section manque ou est vide. Avec ``exiger_date`` (publication
    sur un tag), le titre doit porter une vraie date ``AAAA-MM-JJ``.
    """
    try:
        lignes = changelog.read_text(encoding="utf-8").splitlines()
    except OSError as err:
        raise ErreurPaquet(f"journal des versions illisible : {changelog}") from err
    debut = None
    reste = ""
    for numero, ligne in enumerate(lignes):
        trouve = RE_TITRE_VERSION.match(ligne)
        if trouve and trouve["version"] == version:
            debut, reste = numero + 1, trouve["reste"]
            break
    if debut is None:
        raise ErreurPaquet(f"section [{version}] absente de {changelog.name}")
    fin = next(
        (n for n in range(debut, len(lignes)) if lignes[n].startswith("## ")),
        len(lignes),
    )
    texte = "\n".join(lignes[debut:fin]).strip()
    if not texte:
        raise ErreurPaquet(f"section [{version}] vide dans {changelog.name}")
    if exiger_date:
        date = RE_DATE.match(reste)
        if date is None:
            raise ErreurPaquet(
                f"section [{version}] non datée (attendu : ## [{version}] - AAAA-MM-JJ)"
            )
        try:
            datetime(int(date[1]), int(date[2]), int(date[3]))
        except ValueError as err:
            raise ErreurPaquet(f"date impossible pour [{version}]") from err
    return texte + "\n"


def _main(arguments: Sequence[str] | None = None) -> int:
    analyseur = argparse.ArgumentParser(
        prog="paquet.py", description="Paquet de l'intégration Kanban familial."
    )
    commandes = analyseur.add_subparsers(dest="commande", required=True)
    c = commandes.add_parser("construire", help="construit le zip et sa somme")
    c.add_argument("--sortie", type=Path, default=DEVELOPPEMENT / "dist" / NOM_ZIP)
    c.add_argument("--version-attendue")
    n = commandes.add_parser("notes", help="extrait les notes d'une version")
    n.add_argument("--version", required=True)
    n.add_argument("--sortie", type=Path)
    n.add_argument("--exiger-date", action="store_true")
    args = analyseur.parse_args(arguments)

    try:
        if args.commande == "construire":
            paquet = construire(args.sortie, version_attendue=args.version_attendue)
            for nom in paquet.fichiers:
                print(nom)
            print(
                f"{paquet.chemin.name} : version {paquet.version}, "
                f"{len(paquet.fichiers)} fichiers, {paquet.taille} octets, "
                f"sha256 {paquet.sha256}"
            )
        else:
            texte = notes(args.version, exiger_date=args.exiger_date)
            if args.sortie:
                args.sortie.write_text(texte, encoding="utf-8", newline="\n")
            else:
                sys.stdout.write(texte)
    except ErreurPaquet as err:
        print(f"Erreur : {err}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(_main())
