#!/usr/bin/env bash
# Refait les vidéos d'une langue, de bout en bout (lot P4-b, analyse 5.4).
#
#   developpement/outils/video/refaire.sh fr|en [cible]
#
# Cible (lot P4-c, analyse 7.6) :
# - presentation (par défaut) : la présentation, l'accroche et les clips,
#   exactement comme avant ;
# - modes-a, modes-b, modes-c, modes-d : un lot des modes opératoires (d :
#   l'assistant, lot P3-n) ;
# - modes : les quatre lots à la suite, sur la même HA (le premier réglage, au
#   début du lot a, a besoin d'une HA vierge).
# Les modes opératoires sortent dans SORTIE/modes.
#
# Une Home Assistant jetable en conteneur, l'intégration installée depuis le
# zip du paquet, les 9 prises Playwright, le montage, la vérification et les
# planches. Rien n'est essayé sur une autre Home Assistant que ce conteneur.
#
# D'ordinaire, on la lance par le studio (complément du 11/12/2026), sur le
# poste comme dans la CI : l'image fournit tous les outils.
#
#   docker compose -f developpement/outils/video/compose.yml run --rm --build studio fr
#
# Elle tourne alors dans le conteneur « studio » (studio/entree.sh), et HA est
# le service « ha » du compose : HA_CONFIG désigne son dossier de
# configuration (un volume partagé), que la commande remplit avant de poser
# le fichier .pret qui démarre HA. Sans HA_CONFIG, la commande lance HA
# elle-même par « docker run ». Prérequis, hors du studio : Linux, macOS ou
# WSL2, avec Docker, Node 26, Python 3.12 ou plus avec Pillow, ffmpeg et une
# police (Noto Sans, DejaVu ou Liberation).
#
# Variables : HA_IMAGE (ghcr.io/home-assistant/home-assistant:2026.11.3, épinglée),
# HA_PORT (8123), HA_URL (http://localhost:$HA_PORT), HA_CONFIG (studio),
# SORTIE (developpement/e2e/videos-sortie/<langue>), VIDEO_PRISES
# (developpement/e2e/prises), TRAVAIL (un dossier temporaire), STUDIO (1 dans
# l'image du studio : les navigateurs y sont déjà).
set -euo pipefail

langue="${1:-}"
case "$langue" in
  fr) nom_maison="Maison de démonstration" ;;
  en) nom_maison="Demo home" ;;
  *)
    echo "Usage : $0 fr|en [presentation|modes|modes-a|modes-b|modes-c|modes-d]" >&2
    exit 2
    ;;
esac
cible="${2:-presentation}"
case "$cible" in
  presentation) lot="" ;;
  modes) lot="tout" ;;
  modes-a | modes-b | modes-c | modes-d) lot="${cible#modes-}" ;;
  *)
    echo "Cible inconnue : $cible (presentation, modes, modes-a, modes-b, modes-c ou modes-d)" >&2
    exit 2
    ;;
esac

ici="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
dev="$(cd "$ici/../.." && pwd)"
e2e="$dev/e2e"
python="${PYTHON:-python3}"

# 2026.11.3, épinglée par son empreinte (la même dans compose.yml et videos.yml).
HA_IMAGE="${HA_IMAGE:-ghcr.io/home-assistant/home-assistant:2026.11.3@sha256:24e541ddae5818bf8eb27898b9ba00d0c344a655aa5097e9e9bd4b19356be847}"
HA_PORT="${HA_PORT:-8123}"
HA_CONFIG="${HA_CONFIG:-}"
SORTIE="${SORTIE:-$e2e/videos-sortie/$langue}"
VIDEO_PRISES="${VIDEO_PRISES:-$e2e/prises}"
TRAVAIL="${TRAVAIL:-$(mktemp -d)}"
mkdir -p "$TRAVAIL"
conteneur="kanban-videos-$langue"
export HA_URL="${HA_URL:-http://localhost:$HA_PORT}"
export VIDEO_LANGUE="$langue" HA_LANGUE="$langue" VIDEO_PRISES

outils=(ffmpeg ffprobe node npx curl unzip "$python")
if [ -z "$HA_CONFIG" ]; then outils+=(docker); fi
for outil in ${outils[@]+"${outils[@]}"}; do
  command -v "$outil" > /dev/null || { echo "Outil introuvable : $outil" >&2; exit 2; }
done

# Studio : une HA qui a déjà servi (l'autre langue, une commande
# interrompue) n'est pas neuve. On la jette avec son volume.
if [ -n "$HA_CONFIG" ] && [ -e "$HA_CONFIG/.pret" ]; then
  echo "::error::La HA du studio a déjà servi : lancer « docker compose -f developpement/outils/video/compose.yml down -v », puis recommencer." >&2
  exit 2
fi

# Toujours, même en cas d'échec : révoquer les jetons, puis arrêter HA (le
# studio la laisse à « docker compose down -v »).
nettoyer() {
  set +e
  if [ -n "$HA_CONFIG" ]; then
    cp "$HA_CONFIG/home-assistant.log" "$TRAVAIL/home-assistant.log" 2> /dev/null
  else
    docker logs "$conteneur" > "$TRAVAIL/ha-docker.log" 2>&1
    docker cp "$conteneur:/config/home-assistant.log" "$TRAVAIL/home-assistant.log" > /dev/null 2>&1
  fi
  (cd "$e2e" && node outils/revoquer.ts)
  if [ -z "$HA_CONFIG" ]; then docker rm -f "$conteneur" > /dev/null 2>&1; fi
}
trap nettoyer EXIT

echo "::group::Paquet et configuration de HA ($langue)"
if [ -n "$HA_CONFIG" ]; then
  config="$HA_CONFIG"
  find "$config" -mindepth 1 -delete
else
  config="$TRAVAIL/ha"
  rm -rf "$config"
fi
mkdir -p "$config/custom_components/kanban_familial"
"$python" "$dev/outils/paquet.py" construire --sortie "$TRAVAIL/kanban_familial.zip"
unzip -q "$TRAVAIL/kanban_familial.zip" -d "$config/custom_components/kanban_familial"
test -f "$config/custom_components/kanban_familial/manifest.json"
sed -e "s/^  name: .*/  name: $nom_maison/" -e "s/^  language: .*/  language: $langue/" \
  "$e2e/config/configuration.yaml" > "$config/configuration.yaml"
grep -q "language: $langue" "$config/configuration.yaml"
echo "::endgroup::"

if [ -n "$HA_CONFIG" ]; then
  echo "::group::Home Assistant (service « ha » du studio)"
  # Le service « ha » attend ce fichier pour démarrer.
  touch "$config/.pret"
else
  echo "::group::Home Assistant ($HA_IMAGE)"
  docker rm -f "$conteneur" > /dev/null 2>&1 || true
  docker run -d --name "$conteneur" -p "$HA_PORT:8123" -e TZ=Europe/Paris \
    -v "$config:/config" "$HA_IMAGE" > /dev/null
fi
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
if [ -n "${STUDIO:-}" ]; then
  echo "Studio : les navigateurs de l'image (${PLAYWRIGHT_BROWSERS_PATH:-})."
elif [ -n "${CI:-}" ]; then
  npx playwright install --with-deps chromium
else
  npx playwright install chromium
fi
echo "::endgroup::"

# Une prise ratée n'arrête pas tout : le montage se fait quand même (le fond
# seul à la place de la prise absente) pour regarder les planches, puis la
# commande finit en échec.
statut_prises=0
if [ -z "$lot" ]; then
  echo "::group::Les 9 prises ($langue)"
  rm -rf "$VIDEO_PRISES/$langue"
  npx playwright test -c playwright.videos.config.ts || statut_prises=$?
else
  echo "::group::Les prises des modes opératoires ($langue, $cible)"
  # Seulement celles des modes : les prises de P4-b, à côté, restent.
  rm -rf "$VIDEO_PRISES/$langue"/parents-* "$VIDEO_PRISES/$langue"/enfants-*
  if [ "$lot" = "tout" ]; then lot_pw="modes"; else lot_pw="$lot"; fi
  MODES_LOT="$lot_pw" npx playwright test -c playwright.modes.config.ts || statut_prises=$?
fi
# Sous « set -u », bash 3.2 (macOS) refuse "${tolerant[@]}" sur un tableau
# vide : d'où la forme ${tolerant[@]+"${tolerant[@]}"} plus bas.
tolerant=()
if [ "$statut_prises" != 0 ]; then
  echo "::error::Des prises ont échoué ($langue) : vidéos incomplètes."
  tolerant=(--tolerant)
fi
echo "::endgroup::"

if [ -z "$lot" ]; then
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
else
  # Les modes opératoires sortent à part : SORTIE/modes (lot P4-c).
  sortie_modes="$SORTIE/modes"
  echo "::group::Montage des modes opératoires ($langue, $cible)"
  cd "$dev"
  statut=0
  "$python" "$ici/modes.py" tout --langue "$langue" --lot "$lot" --prises "$VIDEO_PRISES" \
    --sortie "$sortie_modes" --effacer-jpeg ${tolerant[@]+"${tolerant[@]}"} || statut=$?
  if [ "$statut" = 0 ] && { [ "$lot" = "tout" ] || [ "$lot" = "c" ]; }; then
    (cd "$e2e" && node videos/modes/pdf.ts "$sortie_modes") || statut=$?
  fi
  echo "::endgroup::"

  echo "::group::Vérification et planches des modes ($langue, $cible)"
  resume="$sortie_modes/planches/resume.md"
  mkdir -p "$sortie_modes/planches"
  : > "$resume"
  "$python" "$ici/verifier.py" --modes --lot "$lot" --langue "$langue" --sortie "$sortie_modes" \
    --resume "$resume" || statut=$?
  "$python" "$ici/planches.py" --modes --sortie "$sortie_modes" || true
  echo "::endgroup::"
fi
if [ "$statut_prises" != 0 ]; then exit "$statut_prises"; fi
exit "$statut"
