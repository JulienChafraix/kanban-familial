#!/usr/bin/env bash
# Refait les vidéos d'une langue, de bout en bout (lot P4-b, analyse 5.4).
#
#   developpement/outils/video/refaire.sh fr|en
#
# Une Home Assistant jetable en conteneur, l'intégration installée depuis le
# zip du paquet, les 9 prises Playwright, le montage, la vérification et les
# planches. Prérequis : Linux, macOS ou WSL2, avec Docker, Node 26, Python 3.12
# ou plus avec Pillow, ffmpeg et une police (Noto Sans, DejaVu ou Liberation).
# Rien n'est essayé sur une autre Home Assistant que ce conteneur.
#
# Variables : HA_IMAGE (ghcr.io/home-assistant/home-assistant:2026.11.3),
# HA_PORT (8123), SORTIE (developpement/e2e/videos-sortie/<langue>),
# VIDEO_PRISES (developpement/e2e/prises), TRAVAIL (un dossier temporaire).
set -euo pipefail

langue="${1:-}"
case "$langue" in
  fr) nom_maison="Maison de démonstration" ;;
  en) nom_maison="Demo home" ;;
  *)
    echo "Usage : $0 fr|en" >&2
    exit 2
    ;;
esac

ici="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
dev="$(cd "$ici/../.." && pwd)"
e2e="$dev/e2e"
python="${PYTHON:-python3}"

HA_IMAGE="${HA_IMAGE:-ghcr.io/home-assistant/home-assistant:2026.11.3}"
HA_PORT="${HA_PORT:-8123}"
SORTIE="${SORTIE:-$e2e/videos-sortie/$langue}"
VIDEO_PRISES="${VIDEO_PRISES:-$e2e/prises}"
TRAVAIL="${TRAVAIL:-$(mktemp -d)}"
mkdir -p "$TRAVAIL"
conteneur="kanban-videos-$langue"
export HA_URL="http://localhost:$HA_PORT"
export VIDEO_LANGUE="$langue" HA_LANGUE="$langue" VIDEO_PRISES

for outil in docker ffmpeg ffprobe node npx "$python"; do
  command -v "$outil" > /dev/null || { echo "Outil introuvable : $outil" >&2; exit 2; }
done

# Toujours, même en cas d'échec : révoquer les jetons, puis arrêter HA.
nettoyer() {
  set +e
  docker logs "$conteneur" > "$TRAVAIL/ha-docker.log" 2>&1
  docker cp "$conteneur:/config/home-assistant.log" "$TRAVAIL/home-assistant.log" > /dev/null 2>&1
  (cd "$e2e" && node outils/revoquer.ts)
  docker rm -f "$conteneur" > /dev/null 2>&1
}
trap nettoyer EXIT

echo "::group::Paquet et configuration de HA ($langue)"
config="$TRAVAIL/ha"
rm -rf "$config"
mkdir -p "$config/custom_components/kanban_familial"
"$python" "$dev/outils/paquet.py" construire --sortie "$TRAVAIL/kanban_familial.zip"
unzip -q "$TRAVAIL/kanban_familial.zip" -d "$config/custom_components/kanban_familial"
test -f "$config/custom_components/kanban_familial/manifest.json"
sed -e "s/^  name: .*/  name: $nom_maison/" -e "s/^  language: .*/  language: $langue/" \
  "$e2e/config/configuration.yaml" > "$config/configuration.yaml"
grep -q "language: $langue" "$config/configuration.yaml"
echo "::endgroup::"

echo "::group::Home Assistant ($HA_IMAGE)"
docker rm -f "$conteneur" > /dev/null 2>&1 || true
docker run -d --name "$conteneur" -p "$HA_PORT:8123" -e TZ=Europe/Paris \
  -v "$config:/config" "$HA_IMAGE" > /dev/null
# Sans « timeout », absent de macOS : 240 s au plus.
limite=$((SECONDS + 240))
until curl -sf "$HA_URL/api/onboarding" > /dev/null; do
  if [ "$SECONDS" -ge "$limite" ]; then
    echo "::error::Home Assistant ne répond pas après 240 s." >&2
    exit 1
  fi
  sleep 3
done
echo "::endgroup::"

echo "::group::Playwright et Chromium"
cd "$e2e"
npm ci --no-audit --no-fund
if [ -n "${CI:-}" ]; then
  npx playwright install --with-deps chromium
else
  npx playwright install chromium
fi
echo "::endgroup::"

echo "::group::Les 9 prises ($langue)"
rm -rf "$VIDEO_PRISES/$langue"
# Une prise ratée n'arrête pas tout : le montage se fait quand même (le fond
# seul à la place de la prise absente) pour regarder les planches, puis la
# commande finit en échec.
statut_prises=0
npx playwright test -c playwright.videos.config.ts || statut_prises=$?
# Sous « set -u », bash 3.2 (macOS) refuse "${tolerant[@]}" sur un tableau
# vide : d'où la forme ${tolerant[@]+"${tolerant[@]}"} plus bas.
tolerant=()
if [ "$statut_prises" != 0 ]; then
  echo "::error::Des prises ont échoué ($langue) : vidéos incomplètes."
  tolerant=(--tolerant)
fi
echo "::endgroup::"

echo "::group::Montage ($langue)"
cd "$dev"
"$python" "$ici/montage.py" tout --langue "$langue" --prises "$VIDEO_PRISES" \
  --sortie "$SORTIE" --effacer-jpeg ${tolerant[@]+"${tolerant[@]}"}
echo "::endgroup::"

echo "::group::Vérification et planches ($langue)"
resume="$SORTIE/planches/resume.md"
mkdir -p "$SORTIE/planches"
: > "$resume"
statut=0
"$python" "$ici/verifier.py" --langue "$langue" --sortie "$SORTIE" --resume "$resume" || statut=$?
"$python" "$ici/planches.py" --sortie "$SORTIE"
echo "::endgroup::"
if [ "$statut_prises" != 0 ]; then exit "$statut_prises"; fi
exit "$statut"
