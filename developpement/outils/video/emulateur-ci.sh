#!/usr/bin/env bash
# L'émulateur Android des vidéos, sur le runner Ubuntu de videos.yml (lot
# P4-b, complément du 11/12/2026).
#
#   developpement/outils/video/emulateur-ci.sh demarrer|arreter
#
# demarrer : KVM, image système et émulateur (sdkmanager), AVD dédié
# (e2e/videos/android/avd.ts : 780×1688, 320 dpi), démarrage sans fenêtre
# ni instantané, données effacées. Le serveur adb reste sur la boucle
# locale ; socat le relaie sur l'adresse de la passerelle de Docker (celle de
# host.docker.internal), et seulement elle, pour le client adb du studio
# (conteneur).
#
# Image « google_apis_playstore » : un build « user », sans la notification
# « Serial console enabled » des images userdebug (google_apis), qui se
# verrait dans le volet filmé. Aucun compte Google n'y est ouvert.
#
# Les révisions de l'émulateur, de platform-tools et de l'image ne sont pas
# épinglées : sdkmanager n'installe que la dernière. Elles sont écrites dans
# le journal de l'étape.
#
# arreter : arrête l'émulateur (adb emu kill), le relais et le serveur adb.
#
# Si l'émulateur ne démarre pas, l'étape échoue sans bloquer le workflow
# (continue-on-error) : la prise T5 garde alors la carte du texte réel.
set -euo pipefail

# Réservé au runner jetable de la CI : sudo, udev, apt, serveur adb.
[ "${GITHUB_ACTIONS:-}" = true ] || { echo "CI seulement" >&2; exit 2; }

ANDROID_IMAGE="${ANDROID_IMAGE:-system-images;android-37.0;google_apis_playstore;x86_64}"
KF_AVD="${KF_AVD:-kanban-video}"
SERIE="emulator-5554"
sdk="${ANDROID_HOME:?ANDROID_HOME manquant}"
adb="$sdk/platform-tools/adb"
journal="${RUNNER_TEMP:-/tmp}/emulateur.log"

case "${1:-}" in
  demarrer) ;;
  arreter)
    "$adb" -s "$SERIE" emu kill > /dev/null 2>&1 || true
    pkill -f "socat TCP-LISTEN:5037" > /dev/null 2>&1 || true
    "$adb" kill-server > /dev/null 2>&1 || true
    exit 0
    ;;
  *)
    echo "Usage : $0 demarrer|arreter" >&2
    exit 2
    ;;
esac

echo "::group::KVM, émulateur et image système"
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' |
  sudo tee /etc/udev/rules.d/99-kvm4all.rules > /dev/null
sudo udevadm control --reload-rules
sudo udevadm trigger --name-match=kvm
# « yes » finit par SIGPIPE quand sdkmanager a fini de lire : sans effet.
sdkmanager="$sdk/cmdline-tools/latest/bin/sdkmanager"
{ yes || true; } | "$sdkmanager" --install emulator platform-tools "$ANDROID_IMAGE" > /dev/null
# Les révisions installées (non épinglables), pour la trace.
"$sdkmanager" --list_installed 2> /dev/null | grep -E "^ *(emulator|platform-tools|system-images;)" || true
# Bibliothèques de l'émulateur absentes de l'image du runner (libpulse, X),
# et socat pour le relais du serveur adb.
sudo apt-get update -q > /dev/null
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -q --no-install-recommends \
  libpulse0 libgl1 libnss3 libxcomposite1 libxcursor1 libxdamage1 libxi6 \
  libxtst6 libxkbfile1 libxrandr2 libxkbcommon-x11-0 libdbus-1-3 \
  socat > /dev/null
# Les bibliothèques propres à l'émulateur (lib64/) sont trouvées par son lanceur.
manque="$(ldd "$sdk/emulator/qemu/linux-x86_64/qemu-system-x86_64" | grep "not found" | grep -v "libandroid-emu" || true)"
if [ -n "$manque" ]; then
  echo "::warning::Bibliothèques manquantes pour l'émulateur : $manque"
fi
"$sdk/emulator/emulator" -version | head -n 1
echo "::endgroup::"

echo "::group::AVD $KF_AVD"
export ANDROID_AVD_HOME="${ANDROID_AVD_HOME:-$HOME/.android/avd}"
node developpement/e2e/videos/android/avd.ts --image "$ANDROID_IMAGE"
echo "::endgroup::"

echo "::group::Serveur adb et démarrage"
"$adb" kill-server > /dev/null 2>&1 || true
# Le serveur sur la boucle locale (l'émulateur s'y annonce), relayé par
# socat sur la passerelle de Docker seulement : le studio le joint par
# host.docker.internal:5037, et aucune autre interface du runner n'écoute.
"$adb" start-server
passerelle="$(docker network inspect bridge --format '{{(index .IPAM.Config 0).Gateway}}')"
echo "Relais adb sur $passerelle:5037"
nohup socat "TCP-LISTEN:5037,bind=$passerelle,reuseaddr,fork" TCP:127.0.0.1:5037 \
  > "${RUNNER_TEMP:-/tmp}/socat.log" 2>&1 &
sleep 1
nohup "$sdk/emulator/emulator" -avd "$KF_AVD" -port 5554 -no-window -no-snapshot -wipe-data \
  -no-boot-anim -no-audio -gpu swiftshader_indirect -accel on > "$journal" 2>&1 &
limite=$((SECONDS + 600))
until [ "$("$adb" -s "$SERIE" shell getprop sys.boot_completed 2> /dev/null | tr -d '\r')" = "1" ]; do
  if [ "$SECONDS" -ge "$limite" ]; then
    echo "::warning::L'émulateur n'a pas démarré en 10 min : repli sur la carte du texte réel."
    tail -n 30 "$journal" || true
    exit 1
  fi
  sleep 5
done
"$adb" -s "$SERIE" shell getprop ro.boot.qemu.avd_name
"$adb" -s "$SERIE" shell wm size
echo "::endgroup::"
