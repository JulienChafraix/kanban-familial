# Le « studio » des vidéos (lot P4-b, complément du 11/12/2026).
#
# Une seule image pour le poste et pour la CI (videos.yml) : les vidéos
# sortent pareilles des deux côtés. Elle part de l'image officielle de
# Playwright, à la version de developpement/e2e/package.json (Node 26, les
# navigateurs dans /ms-playwright), et ajoute ce que le montage demande :
# ffmpeg, Python 3 avec Pillow (version de la CI), les polices du montage,
# les locales des dates, et le client adb, qui parle au serveur adb de
# l'émulateur Android (hors du conteneur) pour filmer la vraie notification.
#
# Construite par compose.yml (docker compose … run --build studio fr) ;
# tests/test_video_studio.py vérifie les versions.
# Image épinglée par son empreinte (index multi-architecture) ; le tag reste
# lisible : mcr.microsoft.com/playwright:v1.65.1-noble
FROM mcr.microsoft.com/playwright:v1.65.1-noble@sha256:1507cbfc550a63a6b7396791ca4f00df17beb56342d2447b3f106c306f525579

ARG PILLOW=13.0.0

# fonts-noto-core : Noto Sans, la police du montage (habillage.py) ;
# locales : Chromium prend dans LANG et LANGUAGE le format des champs de date
# (e2e/outils/navigateur.ts) ; adb : le client seulement (le serveur tourne
# sur l'hôte, à côté de l'émulateur) ; unzip et curl : refaire.sh.
RUN apt-get update -q \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y -q --no-install-recommends \
      adb ffmpeg fonts-noto-core locales python3-pip unzip curl \
 && sed -i -e 's/^# *\(fr_FR.UTF-8\)/\1/' -e 's/^# *\(en_GB.UTF-8\)/\1/' /etc/locale.gen \
 && locale-gen fr_FR.UTF-8 en_GB.UTF-8 \
 && python3 -m pip install --quiet --no-cache-dir --break-system-packages "pillow==${PILLOW}" \
 && rm -rf /var/lib/apt/lists/*

# Le studio n'installe pas de navigateur : ceux de l'image suffisent.
ENV STUDIO=1 \
    PYTHON=python3 \
    PYTHONDONTWRITEBYTECODE=1 \
    npm_config_update_notifier=false

WORKDIR /depot
ENTRYPOINT ["bash", "developpement/outils/video/studio/entree.sh"]
