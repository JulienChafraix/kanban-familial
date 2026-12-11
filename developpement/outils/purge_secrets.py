"""Purge des secrets de la HA de test avant le dépôt des artefacts (lot P4).

Relecture du lot P4 (tour 1) : les traces de Playwright contiennent les
jetons des comptes de la HA jetable (script d'initialisation qui les pose
dans ``localStorage``, en-têtes ``Authorization`` du réseau). Le bout en
bout (e2e.yml) les révoque d'abord, puis lance ce script sur tout ce qu'il
va déposer :

- les secrets sont lus dans ``.auth/comptes.json`` (jetons d'accès, de
  rafraîchissement, longue durée, anciens jetons d'accès, mots de passe
  s'il y en a, et, depuis le lot P4-b, le ``webhook_id`` du téléphone
  d'essai des vidéos) ;
- chaque fichier est cherché tel quel, et chaque archive zip membre par
  membre (y compris les zips imbriqués, et le zip en base64 du rapport HTML
  de Playwright) ;
- une **archive** qui contient un secret (``trace.zip``,
  ``playwright-report/data/*.zip``) est supprimée ;
- une archive (suffixe ``.zip`` ou en-tête ``PK``) qu'on ne peut pas relire
  en entier (tronquée par un job annulé, corrompue, chiffrée) est supprimée
  elle aussi, comme si elle contenait un secret (relecture P4, tour 2) ;
- s'il reste un fichier qui en contient (un fichier ordinaire, qu'on ne
  supprime pas à l'aveugle), le script échoue : le workflow ne dépose alors
  rien.

Les valeurs ne sont jamais affichées. Dans GitHub Actions, elles sont
d'abord masquées (``::add-mask::``) par prudence.

    python3 outils/purge_secrets.py --comptes e2e/.auth/comptes.json CHEMIN...

Bibliothèque standard seulement (Python 3.12 du runner).
"""

from __future__ import annotations

import argparse
import base64
import binascii
from collections.abc import Iterable, Iterator, Sequence
import io
import json
import os
from pathlib import Path
import re
import sys
import zipfile
import zlib

# Clés de comptes.json dont les valeurs sont des secrets.
CLES_SECRETES = frozenset(
    {
        "access_token",
        "refresh_token",
        "longue_duree",
        "anciens_jetons",
        "mot_de_passe",
        "mots_de_passe",
        # Lot P4-b : le webhook du téléphone d'essai des vidéos.
        "webhook_id",
    }
)
# Une valeur plus courte n'est pas un jeton : on ne la cherche pas (faux
# positifs).
LONGUEUR_MIN = 16
# Rapport HTML de Playwright : un zip en base64 dans la page.
RE_ZIP_BASE64 = re.compile(rb"data:application/zip;base64,([A-Za-z0-9+/=]+)")
# Garde-fou contre une archive piégée (zips imbriqués).
PROFONDEUR_MAX = 4
# Signatures d'une archive zip (membre, archive vide, archive découpée).
SIGNATURES_ZIP = (b"PK\x03\x04", b"PK\x05\x06", b"PK\x07\x08")
# Ce que lève zipfile sur une archive tronquée, corrompue ou chiffrée.
ERREURS_ZIP = (
    zipfile.BadZipFile,
    zlib.error,
    EOFError,
    OSError,
    ValueError,
    NotImplementedError,
    RuntimeError,
)


class ArchiveIllisible(Exception):
    """Une archive qu'on ne peut pas relire en entier : on la tient pour suspecte."""


def lire_secrets(comptes: Path) -> list[str]:
    """Valeurs secrètes de ``comptes.json`` (vide si le fichier n'existe pas)."""
    if not comptes.is_file():
        return []
    donnees = json.loads(comptes.read_text(encoding="utf-8"))
    secrets: set[str] = set()

    def parcourir(valeur: object, secrete: bool) -> None:
        if isinstance(valeur, dict):
            for cle, sous in valeur.items():
                parcourir(sous, secrete or cle in CLES_SECRETES)
        elif isinstance(valeur, list):
            for sous in valeur:
                parcourir(sous, secrete)
        elif secrete and isinstance(valeur, str) and len(valeur) >= LONGUEUR_MIN:
            secrets.add(valeur)

    parcourir(donnees, False)
    return sorted(secrets)


def _contient(donnees: bytes, motifs: Sequence[bytes]) -> bool:
    return any(m in donnees for m in motifs)


def _zip_contient(donnees: bytes, motifs: Sequence[bytes], profondeur: int) -> bool:
    """Un membre de l'archive (ou d'une archive imbriquée) contient un secret."""
    if profondeur > PROFONDEUR_MAX:
        # Trop profond pour être honnête : on le traite comme suspect.
        return True
    try:
        with zipfile.ZipFile(io.BytesIO(donnees)) as archive:
            for info in archive.infolist():
                if info.is_dir():
                    continue
                membre = archive.read(info)
                if _contenu_contient(membre, motifs, profondeur + 1):
                    return True
    except ERREURS_ZIP as erreur:
        # Tronquée (job annulé pendant l'écriture d'une trace), corrompue ou
        # chiffrée : un membre qu'on ne lit pas peut contenir un jeton.
        raise ArchiveIllisible from erreur
    return False


def _contenu_contient(donnees: bytes, motifs: Sequence[bytes], profondeur: int) -> bool:
    """Le contenu brut, une archive zip ou un zip en base64 contient un secret.

    Lève ``ArchiveIllisible`` si une archive qu'il contient ne se relit pas.
    """
    if _contient(donnees, motifs):
        return True
    if donnees.startswith(SIGNATURES_ZIP) and _zip_contient(
        donnees, motifs, profondeur
    ):
        return True
    for trouve in RE_ZIP_BASE64.finditer(donnees):
        try:
            interne = base64.b64decode(trouve[1], validate=True)
        except binascii.Error:
            continue
        if _zip_contient(interne, motifs, profondeur + 1):
            return True
    return False


def fichiers(chemins: Iterable[Path]) -> Iterator[Path]:
    """Fichiers des chemins donnés (dossiers parcourus ; absents ignorés)."""
    for chemin in chemins:
        if chemin.is_file():
            yield chemin
        elif chemin.is_dir():
            yield from sorted(p for p in chemin.rglob("*") if p.is_file())


def _est_archive(chemin: Path, donnees: bytes) -> bool:
    return (
        chemin.suffix.lower() == ".zip"
        or donnees.startswith(SIGNATURES_ZIP)
        or zipfile.is_zipfile(io.BytesIO(donnees))
    )


def _suspect(donnees: bytes, motifs: Sequence[bytes]) -> bool:
    """Contient un secret, ou une archive illisible (qui pourrait en contenir)."""
    try:
        return _contenu_contient(donnees, motifs, 0)
    except ArchiveIllisible:
        return True


def purger(
    chemins: Sequence[Path], secrets: Sequence[str]
) -> tuple[list[Path], list[Path], list[Path]]:
    """Supprime les archives qui contiennent un secret ou qu'on ne relit pas.

    Renvoie (archives supprimées, dont illisibles, fichiers qui contiennent
    encore un secret). Les illisibles sont comptées parmi les supprimées. La
    dernière liste vient d'une relecture complète après la suppression.
    """
    motifs = [s.encode("utf-8") for s in secrets]
    if not motifs:
        return [], [], []
    supprimees: list[Path] = []
    illisibles: list[Path] = []
    for chemin in fichiers(chemins):
        donnees = chemin.read_bytes()
        if not _est_archive(chemin, donnees):
            continue
        try:
            # L'archive elle-même, puis chacun de ses membres (même un
            # « .zip » sans en-tête PK, qui ne s'ouvre pas : illisible).
            suspecte = _contient(donnees, motifs) or _zip_contient(donnees, motifs, 0)
        except ArchiveIllisible:
            suspecte = True
            illisibles.append(chemin)
        if suspecte:
            chemin.unlink()
            supprimees.append(chemin)
    restants = [
        chemin for chemin in fichiers(chemins) if _suspect(chemin.read_bytes(), motifs)
    ]
    return supprimees, illisibles, restants


def _main(arguments: Sequence[str] | None = None) -> int:
    analyseur = argparse.ArgumentParser(
        prog="purge_secrets.py",
        description="Supprime les archives qui contiennent un secret de la HA de test.",
    )
    analyseur.add_argument("--comptes", type=Path, required=True)
    analyseur.add_argument("chemins", type=Path, nargs="+")
    args = analyseur.parse_args(arguments)

    secrets = lire_secrets(args.comptes)
    if not secrets:
        print("Aucun compte de la HA de test : rien à purger.")
        return 0
    if os.environ.get("GITHUB_ACTIONS") == "true":
        for secret in secrets:
            print(f"::add-mask::{secret}")
    supprimees, illisibles, restants = purger(args.chemins, secrets)
    for chemin in supprimees:
        if chemin in illisibles:
            print(f"Supprimé (archive illisible, traitée comme un secret) : {chemin}")
        else:
            print(f"Supprimé (contenait un secret) : {chemin}")
    print(
        f"{len(secrets)} secrets cherchés, {len(supprimees)} archive(s) supprimée(s)"
        f" (dont {len(illisibles)} illisible(s))."
    )
    if restants:
        for chemin in restants:
            print(f"Contient encore un secret : {chemin}", file=sys.stderr)
        print(
            "Erreur : des fichiers contiennent encore un secret ; rien ne doit être déposé.",
            file=sys.stderr,
        )
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(_main())
