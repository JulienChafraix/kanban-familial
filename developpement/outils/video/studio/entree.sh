#!/usr/bin/env bash
# Entrée du studio (compose.yml) : refait les vidéos d'une langue contre la
# HA du service « ha » (lot P4-b, complément du 11/12/2026).
#
#   docker compose -f developpement/outils/video/compose.yml run --rm --build studio fr|en [cible]
#
# La cible (presentation par défaut, modes, modes-a, modes-b, modes-c, modes-d) passe
# telle quelle à refaire.sh (lot P4-c).
#
# Le dépôt est monté sur /depot. Les fichiers produits (prises, sorties,
# .auth) reviennent, à la sortie, au propriétaire du dépôt : sous Linux, le
# runner peut alors les purger et les déposer.
set -euo pipefail

langue="${1:-}"
case "$langue" in
  fr | en) ;;
  *)
    echo "Usage : docker compose -f developpement/outils/video/compose.yml run --rm studio fr|en [cible]" >&2
    exit 2
    ;;
esac

cd /depot
e2e=developpement/e2e
export SORTIE="${SORTIE:-/depot/$e2e/videos-sortie/$langue}"
export VIDEO_PRISES="${VIDEO_PRISES:-/depot/$e2e/prises}"
export TRAVAIL="${TRAVAIL:-/depot/$e2e/videos-sortie/travail-$langue}"

proprietaire="$(stat -c %u:%g /depot)"
rendre() {
  local statut=$?
  # Sous Docker Desktop (Windows, macOS), chown est sans effet : on ignore.
  for chemin in "$e2e/.auth" "$e2e/prises" "$e2e/videos-sortie" "$e2e/test-results-videos" \
    "$e2e/playwright-report-videos" "$e2e/test-results-modes" "$e2e/playwright-report-modes" \
    "$e2e/.android"; do
    [ -e "$chemin" ] && chown -R "$proprietaire" "$chemin" 2> /dev/null || true
  done
  exit "$statut"
}
trap rendre EXIT

bash developpement/outils/video/refaire.sh "$langue" "${2:-presentation}"
