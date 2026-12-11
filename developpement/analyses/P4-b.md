# Analyse du lot P4-b : les vidéos de présentation

Lot P4-b du Kanban familial, carte **d28** (vidéos de présentation), qui prépare la carte **d24** (documentation complète : site, captures et vidéos).
Analyse rédigée le 10/12/2026 sur la branche `claude/p4b-videos-dddc78`, tirée de `main` à 2f7821c (version 1.5.0 publiée).

**Aucune nouvelle version de l'intégration.** Ni le stockage (1.12), ni l'API (48 commandes, protocole 1), ni le panneau ne changent. Le lot ajoute de l'outillage (prises Playwright, montage ffmpeg, workflow), des médias et de la documentation.

**Sources lues :**
- `developpement/brief-P4-b.md` (en entier) ; `developpement/brief-commun.md` (« Résumé des échanges » et « Environnement ») ; `CLAUDE.md` ; `README.md` ; `developpement/README.md` (bout en bout, captures) ;
- `docs/guide/guide-utilisateur.md` et `docs/guide/user-guide.md` (plan, sections 3.6, 4, 5, 6 et 8.4, images) ; le glossaire FR/EN de `developpement/brief-P3-f.md` ;
- tout `developpement/e2e/` : `playwright.config.ts`, `package.json`, `config/configuration.yaml`, `outils/ha.ts`, `outils/navigateur.ts`, `outils/revoquer.ts`, `donnees/exemple.ts`, `tests/parcours.spec.ts`, `fumee.spec.ts`, `captures.spec.ts`, `langue.spec.ts`, `verification.spec.ts`, `envies.spec.ts` ;
- `.github/workflows/e2e.yml` et `ci.yml` ; `.gitignore` ; `hacs.json` ; `developpement/outils/images_guide.py` et `purge_secrets.py` ;
- `developpement/tests/test_publication.py`, `test_guides.py`, `test_donnees_neutres.py`, `test_docs_langue.py`, `test_images_guide.py` (forme) ;
- les analyses `P4.md` (3.2, bout en bout et captures) et `P3-h.md` (sections 3, 4, 6.2 et 6.3) ; dans l'intégration, `notifications.py` (téléphones d'un parent, envoi), `const.py` (projets et groupes créés à l'installation, `CHEMIN_A_VERIFIER`), `langues/en.py`, `websocket.py` (liste des commandes) ; `frontend/src/textes/en.ts` (libellés anglais) ;
- `conception/conception.html`, sections 10 (feuille de route) et 11 (questions ouvertes de P3-f à P3-h). Elle ne parle pas encore de d24 ni de d28.

**Questions bloquantes du brief :** aucune. Les plans difficiles à filmer ont un remplacement (section 6.4), à signaler dans la PR.

---

## 1. Contexte

Le 09/12/2026, l'utilisateur a demandé « une petite vidéo d'utilisation » qui présente les fonctions du Kanban. Le 10/12/2026, il a fait ses choix :

| Décision qui s'applique | Source |
|---|---|
| Deux vidéos montées à partir des mêmes prises : une **présentation** d'environ 2 minutes et une **accroche** de 30 secondes au plus | brief P4-b, « Le besoin » |
| Un **clip de 20 à 40 s par fonction**, rattaché à une section des guides, avec le même habillage, en français et en anglais | brief P4-b (ajout du 10/12/2026) |
| Textes à l'écran seulement, sans voix, sans musique ni son | brief P4-b, « Le besoin » et « Comment » |
| Chaque vidéo existe en français et en anglais, avec l'interface du Kanban et les données de démonstration dans la langue de la vidéo | brief P4-b ; réglage Langue de P3-f |
| Un GIF court, tiré de l'accroche, en tête du README, qui renvoie aux MP4 | brief P4-b, « Diffusion » |
| Prises avec Playwright, à côté des tests de bout en bout ; formats tablette 1280×800, téléphone 390×844, ordinateur ; rythme lent, curseur ou point de toucher visible | brief P4-b, « Comment » |
| Montage reproductible avec ffmpeg, et les textes dans des fichiers FR et EN à part | brief P4-b, « Comment » |
| Aucun vrai prénom, rien de la maison : seulement la HA jetable et la famille fictive (Claire et Marc, parents ; Léa et Inès, enfants) | brief P4-b, « Règles » ; brief commun (28/11) |
| On ne change pas le comportement de l'intégration ni du panneau ; un réglage d'affichage reste dans l'outillage de test | brief P4-b, « Règles » |
| Légendes courtes, dans le ton des guides, conformes au glossaire FR/EN | brief P4-b ; `brief-P3-f.md` (glossaire), Q8 de P3-g |
| La capture `05-05-mes-etoiles.webp` est à refaire avec le même outillage : elle montre encore les quatre envies fixes d'avant la 1.5.0 | brief P4-b, « Au passage » ; analyse P3-h (section 12) |
| Docker et ffmpeg sont absents de ce poste : les prises et le montage tournent dans GitHub Actions. Un nouveau workflow tourne d'abord par la PR, puisque `workflow_dispatch` ne marche qu'une fois le fichier sur `main` | brief commun, « Environnement » ; consignes de l'orchestrateur |
| Pas de nouvelle version ; l'orchestrateur ne fusionne pas et ne crée ni tag ni release ; l'utilisateur regarde les vidéos avant la fusion | brief P4-b, « Après la PR » |

---

## 2. Périmètre

### 2.1 Dans le lot

1. **Les prises** : un jeu de scénarios Playwright (`developpement/e2e/videos/`), avec leur propre configuration et leurs données de démonstration en français et en anglais. Les images viennent de `page.screencast`, avec un curseur et un point de toucher de l'outillage (section 4).
2. **Le montage** : un outil Python + ffmpeg (`developpement/outils/video/`). Les textes sont dans `textes/fr.toml` et `textes/en.toml`, et le découpage dans `montage.toml`. L'outil fait les cartons, les légendes incrustées, le côte à côte tablette et téléphone, et les sorties : MP4, GIF et images fixes (section 5).
3. **Les sorties**, dans les deux langues :
   - `presentation-<l>.mp4` et `accroche-<l>.mp4` ;
   - 8 clips `clips/<fonction>-<l>.mp4`, chacun avec son image fixe WebP ;
   - `accroche-<l>.gif`.
4. **La vérification** : contrôle automatique des sorties (durées, tailles, codec, absence de son), planches d'images et échantillons en pleine définition pour le contrôle visuel.
5. **La CI** : un nouveau workflow `videos.yml`, avec révocation des jetons et purge avant tout dépôt d'artefact ; un ajustement des filtres de chemins de `e2e.yml`.
6. **La reproductibilité** : une commande unique, `developpement/outils/video/refaire.sh <fr|en>`, celle que lance la CI, documentée dans `developpement/README.md`.
7. **La capture `05-05`** refaite par `captures.spec.ts` (écran « Choisis une envie », avec des envies proposées), régénérée par `e2e.yml` et recopiée dans `docs/guide/images/`.
8. **La documentation** : le GIF et les liens dans `README.md`, la présentation et les clips dans les deux guides, une section « Les vidéos » dans `developpement/README.md`.
9. **Les tests** : textes, montage, documents, publication et purge (section 8).

### 2.2 Hors lot

| Élément | Lot, ou raison |
|---|---|
| Site de documentation FR/EN, avec vidéos lues dans la page | carte d24 : il reprendra cet outillage et ces sorties |
| Voix, musique, sous-titres séparés (`.vtt`) | exclus par le brief (textes incrustés seulement) ; un `.vtt` pourra venir avec d24 |
| Filmer l'app Companion et une vraie notification système | impossible dans la HA jetable : remplacement en 6.4 |
| Lecture des vidéos directement dans le README (pièce jointe `user-attachments` de GitHub) | geste manuel dans l'éditeur web de GitHub ; question facultative Q1 (section 11) |
| Joindre automatiquement les vidéos aux prochaines releases (`release.yml`) | à voir quand on refera les vidéos (risque R11) ; pour la 1.5.0, la session de pilotage les ajoute |
| Toute modification de l'intégration, du panneau, du stockage ou de l'API ; nouvelle version | règle du brief |
| Refaire les autres captures du guide | seule `05-05` est périmée ; les autres se régénèrent au même passage et ne se recopient que si l'orchestrateur le juge utile |

---

## 3. Critères d'acceptation

- **CA1 · Les prises tournent dans les deux langues.**
  - Le workflow `videos.yml` réussit sur la PR pour `fr` et pour `en`.
  - Ses 9 prises (6.1) passent sans erreur ; chacune écrit ses images, son index horodaté et ses repères.
- **CA2 · Qualité des prises.**
  - Les images viennent de `page.screencast.start({ onFrame, size, quality })` en JPEG, qualité 92 au moins. On n'utilise ni `recordVideo` ni l'option `video` de Playwright.
  - Définition : 1920×1200 pour l'ordinateur et la tablette (1280×800 CSS en densité 1,5), 780×1688 pour le téléphone (390×844 en densité 2).
  - La normalisation refuse une prise dont les images sont plus petites que prévu.
- **CA3 · Curseur, toucher et rythme.**
  - Chaque geste montre un curseur qui se déplace (ordinateur) ou un cercle de toucher (tablette, téléphone).
  - Chaque geste est suivi d'une pause d'au moins 1 s, et la saisie se fait caractère par caractère.
  - Précision (correction de la relecture) : quand un geste attend une réponse du serveur (enregistrer, « Fini ! », valider, demander, appliquer, changer de langue), sa pause propre peut être plus courte. L'attente du serveur suit alors aussitôt, puis une pause d'au moins 1 s une fois le résultat à l'écran. `tests/test_video_montage.py::test_pause_apres_chaque_geste` le vérifie.
  - Ce code vit seulement dans `developpement/e2e/videos/`.
  - `git diff main -- developpement/custom_components developpement/frontend` est vide.
- **CA4 · La langue de l'interface est celle de la vidéo.**
  - En français, HA est en `fr` et le navigateur en `fr-FR` ; en anglais, HA est en `en` et le navigateur en `en-GB`.
  - Le panneau, la carte et les notifications suivent la langue de la vidéo, avec le réglage Langue laissé sur « Comme Home Assistant ».
  - Les projets, groupes, tickets, envies, modèles et la tâche récurrente sont dans la langue de la vidéo (6.2).
- **CA5 · Les sorties respectent le brief.** Pour chaque langue :
  - `presentation-<l>.mp4` : H.264, `yuv420p`, 1920×1080, sans piste audio, de 110 à 130 s, 25 Mo au plus ;
  - `accroche-<l>.mp4` : mêmes formats, 30 s au plus, 6 Mo au plus ;
  - 8 clips de 20 à 40 s, 5 Mo au plus chacun ;
  - 8 images fixes WebP : 1280 px de large et 250 Ko au plus, sans métadonnées, avec la marque « lecture » ;
  - `accroche-<l>.gif` : moins de 5 Mo (5 000 000 octets), 800 px de large au plus, en boucle, sans bloc de commentaire ni XMP.
  - `verifier.py` contrôle tout cela et fait échouer le job sinon.
- **CA6 · Les textes sont à part et conformes.**
  - Aucun texte à l'écran n'est écrit dans les scripts : tous viennent de `textes/fr.toml` et `textes/en.toml`.
  - Les deux fichiers ont les mêmes clés. Chaque clé citée par `montage.toml` existe, et aucune n'est inutilisée.
  - Une légende fait 56 caractères par ligne au plus, sur 2 lignes au plus ; un titre de clip, 40 caractères au plus.
  - Ni émoji, ni prénom ; le glossaire de P3-f est respecté (8.1).
- **CA7 · Le contenu est complet.**
  - La présentation montre les 10 plans du brief. Les plans 5 et 9 forment une seule séquence, côte à côte (6.3).
  - L'accroche montre la tablette des enfants, l'étoile qui arrive, l'envie choisie et la vue globale.
  - Chacun des 8 clips est rattaché à une section des guides (7.3).
- **CA8 · La notification est honnête.**
  - Le plan de la notification montre le **texte réel** envoyé par l'intégration, reçu par un téléphone d'essai enregistré dans la HA jetable (6.4), dans une carte neutre marquée « Texte réel de la notification ».
  - Rien n'imite l'écran d'un téléphone ni l'app Companion.
  - Sans texte reçu, une légende de repli le dit. La PR signale ce remplacement.
- **CA9 · Les vidéos se refont d'une commande.**
  - `developpement/outils/video/refaire.sh <fr|en>` refait tout (HA en conteneur, prises, montage, vérification, planches) sur une machine avec Docker et ffmpeg.
  - Le workflow lance cette même commande. `montage.py tout` refait le montage seul, à partir des prises déposées en artefact.
- **CA10 · La CI est en place.**
  - `videos.yml` se déclenche par `pull_request` (filtres de chemins) et par `workflow_dispatch`, avec une matrice `fr` et `en`.
  - Chaque job révoque les jetons, arrête HA puis purge (`purge_secrets.py`) avant tout dépôt. Il ne dépose rien si la purge échoue.
  - Il dépose `videos-<l>`, `medias-<l>`, `planches-<l>` et `prises-<l>`, et écrit un tableau des sorties dans le résumé du job.
  - `e2e.yml` ne se déclenche plus pour un fichier propre aux vidéos.
- **CA11 · Les planches sont regardées.** Le job produit, pour chaque sortie :
  - une planche d'images (une toutes les 2 s, 1 par seconde pour les clips) ;
  - un échantillon en pleine définition par plan.
  - L'orchestrateur et le relecteur suivent la liste de contrôle de 8.3 et en rendent compte dans la PR.
- **CA12 · La documentation est à jour.**
  - `README.md` affiche `docs/media/accroche-fr.gif` en tête (texte alternatif), avec un lien vers `presentation-fr.mp4`, et des liens vers les deux présentations et les deux accroches.
  - `user-guide.md` affiche `accroche-en.gif`, avec un lien vers `presentation-en.mp4`. `guide-utilisateur.md` a un lien vers `presentation-fr.mp4`.
  - Dans chaque section rattachée, l'image fixe du clip renvoie au MP4.
  - `developpement/README.md` explique comment refaire les vidéos.
- **CA13 · La capture `05-05` est refaite.**
  - `captures.spec.ts` prépare six envies proposées et photographie « Choisis une envie » de Léa.
  - L'image vient de l'artefact `captures-guide` de `e2e.yml` et remplace `docs/guide/images/05-05-mes-etoiles.webp` (même nom).
  - Le texte alternatif est revu dans les deux guides.
- **CA14 · Garde-fous de publication.**
  - `test_publication.py` couvre `docs/media/` : WebP de 1280 px et 250 Ko au plus sans métadonnées ; GIF de moins de 5 Mo, sans commentaire ni XMP.
  - Les liens relatifs des nouveaux documents mènent à des fichiers qui existent.
  - `test_donnees_neutres.py` couvre `developpement/outils/video/`.
  - `test_purge_secrets.py` couvre la nouvelle clé `webhook_id`.
- **CA15 · Aucun changement de comportement ni de version.** Le manifeste, la vitrine, `frontend/package.json`, `CHANGELOG.md` et `hacs.json` ne bougent pas. Les tests Python et du panneau existants passent sans modification de leur fond.
- **CA16 · Les MP4 sont joints à la release v1.5.0.**
  - Les liens pointent vers `https://github.com/JulienChafraix/kanban-familial/releases/download/v1.5.0/<nom>.mp4`.
  - Les noms sont plats : `presentation-fr.mp4`, `clip-envies-fr.mp4`…
  - La commande d'envoi pour la session de pilotage (`gh release upload v1.5.0 … --clobber`) est écrite dans `developpement/README.md` et dans la PR.

---

## 4. Choix argumentés

### 4.1 Qualité des prises : `page.screencast` avec `onFrame`, pas `recordVideo`

| Méthode | Ce qu'elle donne | Verdict |
|---|---|---|
| `recordVideo` / option `video` de Playwright | WebM VP8. La taille par défaut tient dans 800×800 ([doc Playwright, Videos](https://playwright.dev/docs/videos)). Le débit est fixé à 1 Mbit/s pour Chromium ([demande #31424](https://github.com/microsoft/playwright/issues/31424)), et le ffmpeg embarqué ne connaît que libvpx ([article dev.to](https://dev.to/mutsuntsai/replacing-playwrights-hardcoded-vp8-encoder-a-deep-dive-into-pagescreencast-43ee), source non officielle). Le texte bave en 1080p | **écarté** |
| `page.screencast.start({ onFrame, size, quality })`, Playwright ≥ 1.59 ; le dépôt épingle **1.65.1** | Chaque image peinte arrive en JPEG, avec `timestamp` (ms depuis l'époque Unix), `viewportWidth` et `viewportHeight`. `quality` va de 0 à 100 ; `size` donne les dimensions maximales des images, par défaut le viewport ramené dans 800×800 ([doc Playwright, classe Screencast](https://playwright.dev/docs/api/class-screencast)). On encode ensuite soi-même en H.264, avec le débit voulu | **retenu** |
| CDP `Page.startScreencast`, par `context.newCDPSession(page)` | Le même mécanisme, plus bas niveau. Il permet aussi le PNG (sans perte), au prix d'un accusé par image | **repli** si l'API publique pose problème (risque R1) |
| Captures image par image (`page.screenshot` en boucle) | Net, mais 3 à 5 images par seconde au mieux : les glisser et les transitions saccadent | écarté pour le mouvement ; utilisé pour les captures du guide (inchangé) |

**Réglages retenus :**
- **Ordinateur et tablette** : viewport 1280×800, `deviceScaleFactor: 1.5`, `size: {width: 1920, height: 1200}`.
- **Téléphone** : 390×844, `deviceScaleFactor: 2`, `size: {width: 780, height: 1688}`.
- `quality: 92`.
- Ensuite, le montage réduit ces images vers 1080p, sans jamais les agrandir : le texte reste net. Exemple : le texte de 14 px CSS de la tablette fait environ 15 px à l'écran final.

**Images par seconde variables.** Le screencast n'envoie une image que quand la page se redessine. L'enregistreur (`videos/outils/prise.ts`) écrit chaque JPEG sur disque (`000001.jpg`…) et note `{fichier, t}` dans `index.json`. Il note aussi l'heure de `start()` et de `stop()`. La normalisation (`montage.py`) construit une liste `ffconcat` : chaque image dure jusqu'à la suivante, la première couvre depuis `start()`, et la dernière dure jusqu'à `stop()`. Elle en tire une vidéo intermédiaire à 30 i/s constants (libx264, CRF 12, `veryfast`). On découple ainsi la prise de l'encodage, sans contre-pression sur le navigateur. L'article cité plus haut décrit la même approche.

**Contrôle.**
- La normalisation lit les dimensions des images avec Pillow. Si la première image est plus petite que prévu, elle échoue avec un message clair : l'article signale que le premier client qui fixe `size` la verrouille pour la session.
- Les deux écrans d'une prise côte à côte (tablette et téléphone) ont chacun leur screencast. Ils sont alignés par leurs horodatages (5.3).

### 4.2 Curseur, toucher et rythme : un script de l'outillage seulement

`videos/outils/curseur.ts` est injecté par `context.addInitScript`, **seulement dans les contextes des prises**. Il ne touche ni au panneau ni à l'intégration. Il ajoute à `document.documentElement` un élément `position: fixed`, `pointer-events: none`, et écoute en capture `pointermove`, `pointerdown` et `pointerup` sur `window`.
- **Ordinateur** : une flèche (SVG en ligne) suit la souris. Un cercle bref marque chaque clic.
- **Tablette et téléphone** (`hasTouch: true`) : pas de flèche. Un cercle de toucher de 44 px, blanc cerclé de sombre, s'agrandit puis s'efface en 600 ms au point touché.
- **Au-dessus des dialogues.**
  - Les `<dialog>` ouverts en modal (par exemple la confirmation d'une envie) passent dans la *top layer*, au-dessus de tout `z-index`.
  - L'élément du curseur est donc un `popover="manual"` montré par `showPopover()`.
  - Avant chaque geste, l'outillage appelle `window.__curseurKanban.remonter()` (`hidePopover()` puis `showPopover()`) : le curseur repasse au-dessus du dernier dialogue ouvert. C'est le risque R2.

**Pourquoi pas `page.screencast.showActions()`.** Il existe depuis Playwright 1.59. Il anime un pointeur entre les actions (option `cursor`, 1.61) et son style se règle (`style.point`, 1.64) ([doc Playwright, classe Screencast](https://playwright.dev/docs/api/class-screencast)). Deux raisons de l'écarter :
- la page ne dit pas s'il suit les gestes faits avec `page.mouse`, dont dépend le glisser ;
- il ajoute par défaut des titres d'actions en anglais (« click »), à neutraliser.

Le script maison est court, déterministe et testable. `showActions({ cursor: "pointer", style: { point } })` reste le repli si le script pose problème.

**Rythme.** `videos/outils/geste.ts` fournit les gestes suivants :
- `toucher(locator)` :
  - la cible est d'abord amenée à l'écran ;
  - sur ordinateur, la souris y va en 25 pas, en 700 ms environ ;
  - le geste lui-même : `click()` sur ordinateur, `tap()` sur un écran tactile ;
  - pauses : 300 ms avant le geste, `PAUSE` après (1200 ms par défaut).
- `ecrire(locator, texte)` : `pressSequentially` avec 70 ms par caractère.
- `glisser(page, carte, colonne)` : souris enfoncée, 40 pas, pause au-dessus de la colonne, puis relâchée. Même contournement que `parcours.spec.ts` (sélection effacée, trois essais au plus) ; le repère `glisser` est posé au début de l'essai réussi.
- `pause(ms)`, et `repere(nom)`, qui note l'heure dans `reperes.json` de la prise.

Les contextes des prises suivent `prefers-reduced-motion: no-preference` : on voit les animations du panneau (« Bravo ! »). Le bout en bout garde `reduce`.

### 4.3 Données de démonstration : une HA neuve par langue

**Une HA jetable par langue, dans une matrice.** On écarte une seule HA réinitialisée entre les deux langues.
- Chaque langue part d'une instance neuve, ce qui évite tout mélange : les envies préremplies dans la langue du système, les étoiles, les tickets déjà déplacés.
- Les deux jobs tournent en parallèle : le temps total est celui d'un job.
- Le français et l'anglais deviennent une simple variable (`VIDEO_LANGUE`).

**Préparation par l'API, pas par le parcours.**
- `videos/preparer.ts` ajoute l'intégration par le flux de configuration REST, comme le repli de `parcours.spec.ts`. Il crée ensuite les membres (`membre/creer`, comptes et `person.claire` liés), déclare la tablette écran partagé (`ecrans/modifier`), puis crée les données de la langue (6.2).
- On ne lance pas `parcours.spec.ts` ni la fumée : leurs tickets de test (« Arroser le potager », « Bout en bout P3-h… ») se verraient à l'image.

**Langue.**
- Le workflow copie `config/configuration.yaml` et y règle `language: en`, `name: Demo home` pour l'anglais. C'est la langue des notifications et des envies préremplies (P3-f, P3-h Q4).
- Les contextes de navigateur prennent la locale `fr-FR` ou `en-GB`, et Chromium `--lang` de même. L'anglais britannique est celui du guide anglais (« colour », « Mum or Dad »).
- Sous Linux, Chromium ignore `--lang` pour le format des champs de date : il suit `LANG` et `LANGUAGE`. Le lancement leur donne donc `fr_FR.UTF-8` et `fr_FR:fr`, ou `en_GB.UTF-8` et `en_GB:en` (`lancementLangue`, `outils/navigateur.ts`). L'échéance s'affiche alors en jj/mm/aaaa dans les deux langues. Le workflow génère ces deux locales.
- Le frontend de HA suit la langue du navigateur, faute de langue enregistrée pour le compte. Le panneau, en « Comme Home Assistant », suit `hass.language`. Le réglage `langue` de la famille reste donc `auto`, comme chez un utilisateur.

**Projets et groupes.** Ils sont créés en français à l'installation (P3-f, Q2). En anglais, `projet/modifier` et `groupe/modifier` les renomment : Daily, Home, Holidays, School ; Parents, Kids, Everyone. Les identifiants (`quotidien`…) ne se voient pas.

**Famille.** Claire et Marc, parents ; Léa et Inès, enfants, comme le brief. Les prénoms restent identiques dans les deux langues : ce sont des données de la famille, qui ne se traduisent pas (P3-f).

### 4.4 Montage : Python, Pillow et ffmpeg, et des textes dans des fichiers TOML

- **Python, bibliothèque standard + Pillow.** `tomllib` lit les TOML, `subprocess` lance `ffmpeg` et `ffprobe`. Pillow (13.0.0, épinglé comme dans `e2e.yml`) dessine les cartons, les légendes, les cadres et les images fixes.
  - On n'utilise pas le filtre `drawtext` de ffmpeg : il faudrait échapper « : » , « ' », « % » et les guillemets dans le graphe de filtres, et dépendre de libfreetype.
  - Chaque texte devient un PNG transparent, superposé par `overlay=…:enable='between(t,a,b)'`, avec un fondu d'opacité.
- **Police** : Noto Sans (`fonts-noto-core`, installé par `apt` dans le workflow), en Regular et Bold. Elle couvre les accents, « », ’, œ et ….
  - L'outil prend `--police` ou une liste de chemins connus : Noto, puis DejaVu, puis Liberation, celle qu'installe `playwright install --with-deps`. Il échoue s'il n'en trouve aucune.
  - Les légendes n'ont pas d'émoji (CA6) : aucune police d'émoji n'est nécessaire pour le montage. Les pictos du panneau, eux, sont dans les images de la prise (police `fonts-noto-color-emoji` installée avec Chromium).
- **Les textes ne sont jamais dans le code.**
  - `textes/fr.toml` et `textes/en.toml` contiennent `[cartons]` (titre, sous-titre, fin, titres des clips), `[legendes]` et `[notification]` (libellé de la carte de 6.4, légende de repli).
  - `montage.toml` ne contient que des clés de texte, des prises, des repères, des durées et des positions.
- **TOML plutôt que JSON** : il accepte les commentaires, il est lisible par un humain et il est lu par la bibliothèque standard (`tomllib`). Le TypeScript des prises n'a pas besoin de ces fichiers.

### 4.5 Où ranger les MP4 : en pièces jointes de la release v1.5.0

**Poids estimé d'une génération** (H.264, CRF 22 à 26, contenu d'interface surtout immobile) :

| Sortie | Nombre | Poids unitaire estimé | Total |
|---|---|---|---|
| Présentation (2 min) | 2 | 6 à 12 Mo (25 au plus) | 12 à 24 Mo |
| Accroche (30 s) | 2 | 2 à 3 Mo | 4 à 6 Mo |
| Clips (20 à 40 s) | 16 | 1,5 à 3 Mo | 24 à 48 Mo |
| **MP4, total** | 20 | | **40 à 80 Mo** |
| GIF (dépôt) | 2 | 2 à 4,5 Mo | 4 à 9 Mo |
| Images fixes WebP (dépôt) | 16 | 80 à 200 Ko | 1,5 à 3 Mo |

**Choix : les MP4 en pièces jointes de la release v1.5.0, le GIF et les images fixes dans le dépôt (`docs/media/`).**
- **Durabilité et poids du dépôt.** Un binaire commité reste dans l'historique pour toujours : chaque génération (« à chaque version ») ajouterait 40 à 80 Mo à chaque clonage. GitHub recommande un dépôt de moins de 1 Go, avertit au-delà de 50 Mio par fichier et refuse au-delà de 100 Mio. Il conseille de distribuer les gros binaires par les releases, sans limite de taille totale ni de bande passante ([GitHub Docs, About large files](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github)). Une pièce jointe vit tant que la release existe.
- **Liens qui marchent sur GitHub.**
  - GitHub n'affiche aucun lecteur pour un fichier vidéo du dépôt : la liste des fichiers non-code qu'il sait montrer ne compte pas la vidéo ([GitHub Docs, Working with non-code files](https://docs.github.com/en/repositories/working-with-files/using-files/working-with-non-code-files)). Un lien vers un MP4 du dépôt mène à une page « View raw ».
  - Un lien `releases/download/v1.5.0/<nom>.mp4` télécharge le fichier ou l'ouvre dans le navigateur. Ce n'est pas pire, et c'est plus léger.
- **Forme des liens.** On lie à un tag précis, `releases/download/v1.5.0/…`, plutôt qu'à `releases/latest/download/…`. GitHub documente cette seconde forme pour les pièces jointes envoyées à la main ([GitHub Docs, Linking to releases](https://docs.github.com/en/repositories/releasing-projects-on-github/linking-to-releases)), mais elle casserait à la première release sans vidéos.
  - Refaire les vidéos à une version future veut dire : les joindre à cette release, puis une petite PR qui change `v1.5.0` dans les liens.
  - Un test (8.1) vérifie que tous les liens vidéo pointent vers le même tag.
- **Le futur site (d24)** pourra copier ces fichiers depuis la release, avec `gh release download`. Un `<video>` qui pointe directement vers une pièce jointe n'est pas garanti dans tous les navigateurs (risque R13) ; d24 en décidera.
- **Sans effet sur l'installation.** Le Marketplace ne télécharge que `kanban_familial.zip` (`hacs.json`, `filename`). Les pièces jointes en plus n'y changent rien. La liste des fichiers de la release s'allonge (21 fichiers) ; c'est le prix de la simplicité.
- **Noms plats**, puisque les pièces jointes n'ont pas de dossiers :
  - `presentation-fr.mp4`, `presentation-en.mp4`, `accroche-fr.mp4`, `accroche-en.mp4` ;
  - `clip-<fonction>-fr.mp4`, `clip-<fonction>-en.mp4`.
  - Le montage écrit directement ces noms dans `release/`, prêts pour `gh release upload v1.5.0 release/* --clobber` (session de pilotage).
  - Dans `docs/media/clips/`, les images fixes gardent la forme `<fonction>-<l>.webp` du brief.

### 4.6 CI : un workflow `videos.yml`, et `workflow_dispatch` ajouté

- **Déclencheurs :**
  - `pull_request` avec filtres de chemins : `developpement/e2e/videos/**`, `developpement/e2e/playwright.videos.config.ts`, `developpement/e2e/outils/**`, `developpement/e2e/package*.json`, `developpement/outils/video/**`, `developpement/outils/purge_secrets.py` et `.github/workflows/videos.yml` ;
  - **`workflow_dispatch`**, ajouté, avec une entrée `ha` (`2026.11.3` par défaut). Il ne servira qu'après la fusion (le fichier doit être sur `main`), pour refaire les vidéos à une nouvelle version : `gh workflow run videos.yml --ref main`. Pendant la PR, c'est le déclencheur `pull_request` qui produit les vidéos.
  - Ni `push` sur `main`, ni planification : ce sont des médias, pas un filet de non-régression.
- **Matrice** `langue: [fr, en]`, `fail-fast: false`, `timeout-minutes: 60`, `concurrency: videos-${{ github.ref }}` avec `cancel-in-progress`, `permissions: contents: read`.
- **Effet sur `e2e.yml`.** Son filtre `developpement/e2e/**` le relancerait pour chaque retouche d'une prise. On ajoute, **après** ce motif, `"!developpement/e2e/videos/**"` et `"!developpement/e2e/playwright.videos.config.ts"`. Un motif négatif placé après un motif positif exclut le chemin ([GitHub Docs, Workflow syntax, `paths`](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)).
  - `e2e/outils/**` (partagé) et `captures.spec.ts` relancent toujours `e2e.yml`.
  - Cette PR touche ces fichiers : `e2e.yml` tourne donc dessus, et produit la capture `05-05` (CA13).
- **Durée estimée d'un job :**
  - image de HA, 1 à 2 min ; `apt-get install ffmpeg fonts-noto-core`, 1 min ; Chromium, 1 min ;
  - préparation et 9 prises, 8 à 10 min ; normalisation, 4 à 6 min ;
  - montage, environ 6 min de sortie au total (présentation, accroche, 8 clips), 6 à 10 min ; GIF, images fixes, vérification et planches, 2 min.
  - Total : **25 à 35 min**, sous la limite de 60.
- **Secrets**, dans le même ordre que `e2e.yml` :
  - `refaire.sh` révoque les jetons (`node outils/revoquer.ts`) puis arrête HA, dans un `trap … EXIT` qui tourne aussi en cas d'échec ;
  - le workflow lance ensuite `purge_secrets.py` sur tout ce qu'il dépose ;
  - les dépôts n'ont lieu que si la purge a réussi.
  - Le `webhook_id` du téléphone d'essai (6.4) est écrit dans `.auth/comptes.json`, sous la clé `webhook_id`, ajoutée à `CLES_SECRETES`.
- **Artefacts** (`actions/upload-artifact@v6`) :
  - `videos-<l>` : `release/*.mp4`, 14 jours ;
  - `medias-<l>` : `accroche-<l>.gif` et `clips/<fonction>-<l>.webp`, à recopier dans `docs/media/` ; 14 jours ;
  - `planches-<l>` : les planches, les échantillons et `resume.md` ; 14 jours ;
  - `prises-<l>` : les prises normalisées en MP4, les repères et `notification.json` filtré, mais pas les JPEG ; 3 jours. Elles permettent de refaire le montage sans HA ;
  - diagnostic : rapport Playwright, `test-results-videos/`, journaux de HA ; 7 jours.
- **Résumé du job** : un tableau par sortie (durée, poids, CRF retenu, dimensions), plus les avertissements du montage (prise trop courte, gelée sur sa dernière image).
- **Journal de HA** : on cherche les erreurs de l'intégration à titre informatif, sans bloquer. C'est `e2e.yml` qui fait foi.

---

## 5. Plan technique

### 5.1 Fichiers à créer

| Fichier | Rôle |
|---|---|
| `developpement/e2e/playwright.videos.config.ts` | Configuration des prises :<br>- `testDir: "videos"`, `globalSetup: "./outils/ha.ts"`, `workers: 1`, `retries: 0` ;<br>- `timeout` de 6 min par prise, `globalTimeout` de 40 min, `outputDir: "test-results-videos"` ;<br>- rapporteur `list` + `html` dans `playwright-report-videos` ;<br>- `use` : `channel: "chromium"` (sauf `PW_CANAL`), `launchOptions.args: ["--lang=" + LOCALE]`, `trace: "retain-on-failure"`, `video: "off"` |
| `developpement/e2e/videos/prises.spec.ts` | Les 9 prises (6.1), en série. `beforeAll` : `preparer()`. Une prise = un test : contextes, `Prise.demarrer()`, gestes et repères, `Prise.arreter()` |
| `developpement/e2e/videos/preparer.ts` | Préparation par l'API (4.3) :<br>- ajout de l'intégration ;<br>- membres, écran partagé, renommages (anglais), données de la langue ;<br>- envies proposées, modèle, tâche récurrente, étoiles, Inès cochée « à vérifier » ;<br>- tableau de bord de la tablette (`retour_auto: 30`) ;<br>- téléphone d'essai de Claire (6.4).<br>Une seule fois, comme le témoin de `captures.spec.ts` |
| `developpement/e2e/videos/donnees/types.ts`, `fr.ts`, `en.ts` | Le jeu de démonstration par langue (6.2), de même forme (`JeuDemo`). Aussi les quelques libellés à cliquer par leur texte, s'il n'y a pas de sélecteur stable (sinon `data-*` et classes, comme les tests existants) |
| `developpement/e2e/videos/outils/prise.ts` | L'enregistreur :<br>- `page.screencast.start({ onFrame, size, quality: 92 })` pour chaque écran de la prise ;<br>- écritures dans une file de promesses, attendue à l'arrêt ;<br>- sorties : `index.json` (`debut`, `fin`, `images[{f, t}]`, `ecran`, `largeur`, `hauteur` attendues) et `reperes.json` ;<br>- dossier `prises/<langue>/<prise>/<ecran>/` (`VIDEO_PRISES`, sinon `developpement/e2e/prises/`) |
| `developpement/e2e/videos/outils/geste.ts` | `toucher`, `ecrire`, `glisser`, `pause`, `repere` (4.2) |
| `developpement/e2e/videos/outils/curseur.ts` | Le script injecté du curseur et du toucher (4.2) |
| `developpement/e2e/videos/outils/telephone.ts` | Le téléphone d'essai :<br>- enregistrement `mobile_app` pour Claire ;<br>- canal `mobile_app/push_notification_channel` ouvert pendant la prise ;<br>- écriture de `notification.json`, **filtré** : `title`, `message`, titres des boutons, chemin `url` ; ni jeton, ni `webhook_id`, ni identifiant d'action |
| `developpement/outils/video/montage.py` | Point d'entrée CLI (sous-commandes ci-dessous) |
| `developpement/outils/video/prises.py` | Normalisation :<br>- lecture et contrôle de `index.json` ;<br>- liste `ffconcat`, vidéo intermédiaire CFR ;<br>- `prise.json` : `debut` par écran, repères en secondes |
| `developpement/outils/video/habillage.py` | Pillow :<br>- carton (titre, sous-titre, icône `custom_components/kanban_familial/brand/icon@2x.png`) ;<br>- légende (pastille blanche, texte sombre, 42 px, retour à la ligne à 56 caractères) ;<br>- carte de notification ;<br>- cadres neutres (coins arrondis, bordure, ombre ; aucune marque) ;<br>- image fixe : 1280×720, marque « lecture », durée « 0:32 » ; conversion par `images_guide.convertir` |
| `developpement/outils/video/sequences.py` | Lecture de `montage.toml` ; calcul des segments (repères vers secondes, vitesse, gel) ; construction des commandes ffmpeg (fonctions pures, testées) |
| `developpement/outils/video/verifier.py` | `ffprobe` des sorties, avec les règles de CA5 ; tableau Markdown ; code de sortie |
| `developpement/outils/video/planches.py` | Planches (images extraites par ffmpeg, grille et horodatages par Pillow) et échantillons en pleine définition |
| `developpement/outils/video/montage.toml` | Format, mise en page, encodage, catalogue des prises (écrans, repères attendus), séquences `presentation`, `accroche` et `clips.<fonction>` (7) |
| `developpement/outils/video/textes/fr.toml`, `en.toml` | Tous les textes à l'écran (7) |
| `developpement/outils/video/refaire.sh` | La commande unique (5.4) |
| `.github/workflows/videos.yml` | Le workflow (4.6, 5.5) |
| `developpement/tests/test_video_textes.py`, `test_video_montage.py`, `test_video_docs.py` | Tests (8.1) |
| `docs/media/accroche-fr.gif`, `docs/media/accroche-en.gif`, `docs/media/clips/<fonction>-<l>.webp` (16) | Médias du dépôt, recopiés depuis l'artefact `medias-<l>` par l'orchestrateur |

**Sous-commandes de `montage.py`** :
- `normaliser` : JPEG vers MP4 intermédiaires ;
- `assembler` : séquences vers MP4 finaux, avec l'échelle de CRF ;
- `gif` ;
- `affiches` ;
- `tout`, qui enchaîne les quatre.

Les options : `--langue`, `--prises`, `--sortie`, `--police`.

### 5.2 Fichiers à modifier

| Fichier | Changement |
|---|---|
| `developpement/e2e/outils/navigateur.ts` | `OptionsContexte` gagne des options facultatives : `langue` (`fr` ou `en`, qui donne la locale `fr-FR` ou `en-GB`), `densite` (`deviceScaleFactor`), `tactile` (`hasTouch`) et `animations` (`reducedMotion`). Sans ces options, rien ne change pour le bout en bout |
| `developpement/e2e/outils/ha.ts` | La langue de l'assistant de démarrage (`language: "fr"`) devient `process.env.HA_LANGUE ?? "fr"`. Rien d'autre |
| `developpement/outils/purge_secrets.py` (+ `tests/test_purge_secrets.py`) | `"webhook_id"` entre dans `CLES_SECRETES`, avec un test |
| `developpement/e2e/tests/captures.spec.ts` | `preparer()` :<br>- les envies préremplies prennent les prix de 6.2 ;<br>- deux envies sont ajoutées (« Soirée pizza » 10, « Inviter une copine » 12) ;<br>- une envie proposée est demandée par Léa (`envie/proposer` avec `envie_proposee_id`), pour montrer « Demandée ».<br>Test `05-05` : `_ouvrirEcranEnfant({ type: "envies", membreId: "lea" })`, attendre `kf-choix-envie h1`, puis photographier `05-05-mes-etoiles`. L'en-tête du fichier signale que l'envie libre de Léa reste |
| `docs/guide/images/05-05-mes-etoiles.webp` | Régénérée (artefact `captures-guide`) |
| `docs/guide/guide-utilisateur.md`, `docs/guide/user-guide.md` | En tête, le lien vers la présentation (et, dans le guide anglais, le GIF anglais).<br>Les clips dans leurs sections (7.3).<br>En 5.6 : l'image `05-05` passe sous « Côté enfant », avec un nouveau texte alternatif : « « Choisis une envie » : la tirelire et les envies proposées par les parents » / “Pick a wish”: the piggy bank and the wishes parents suggest.<br>En 8.4 : une phrase renvoie à la vidéo de 5.7 |
| `README.md` | Le GIF français en tête, qui renvoie à la présentation française ; une ligne « Vidéos : présentation (2 min), accroche (30 s) ; in English: presentation, teaser » ; la première ligne en anglais renvoie aussi à la présentation anglaise |
| `developpement/README.md` | Organisation (dossiers `e2e/videos/` et `outils/video/`) ; « Les vidéos » (5.4) ; endroits permis des prénoms d'exemple (ajouter `docs/media/`) ; « Bout en bout » : les nouveaux filtres de chemins |
| `.github/workflows/e2e.yml` | Les deux motifs négatifs (4.6) |
| `.gitignore` | `developpement/e2e/prises/`, `developpement/e2e/videos-sortie/`, `developpement/e2e/test-results-videos/`, `developpement/e2e/playwright-report-videos/` |
| `developpement/tests/test_publication.py` | Les images de `docs/media/` (WebP, et GIF) entrent dans les contrôles (8.1) |
| `developpement/tests/test_donnees_neutres.py` | `RACINE / "outils" / "video"` entre dans `DOSSIERS` ; extensions `.toml` et `.sh` ajoutées |

**Pilotage, par l'orchestrateur et non par le développeur** :
- `developpement/brief-commun.md` : les décisions de P4-b (MP4 dans la release, outillage, replis) ;
- `conception/conception.html`, section 10 : P4-b ;
- `CLAUDE.md`, « Où en est le projet » ;
- la carte d28 du suivi, et le cockpit.

### 5.3 Côte à côte, mise en page et encodage

- **Toile** : 1920×1080, 30 i/s, fond `#e9edf2`.
- **Zone de contenu** : de y = 30 à y = 900 (870 px). **Bande des légendes** : de y = 915 à y = 1050.
- **Un écran** (ordinateur ou tablette) : 1392×870, centré (x = 264).
- **Côte à côte** : tablette 1392×870 à x = 40, téléphone 402×870 à x = 1478. 40 + 1392 + 46 + 402 + 40 = 1920.
- **Cadres** : coins arrondis de 18 px, bordure sombre de 2 px, ombre douce. Le cadre du téléphone est plus arrondi.
- **Alignement** :
  - chaque écran normalisé a son `debut` (horodatage de sa première image) ;
  - pour un segment qui commence à l'horodatage E, l'écran est coupé à `E − debut` ;
  - si cette valeur est négative, la première image est tenue (`tpad=start_mode=clone`).
- **Segment** :
  - `depuis` (un repère) + `decalage` ; `duree`, en secondes de sortie ; `vitesse` (1 par défaut, `setpts=PTS/vitesse`) ;
  - une prise trop courte est gelée sur sa dernière image (`tpad=stop_mode=clone`), avec un avertissement ;
  - fondu d'entrée et de sortie de 0,3 s depuis la couleur du fond.
- **Légende** : `a` (en secondes depuis le début du segment) ou `a_repere` (un repère de la prise, converti avec la vitesse), plus `duree`. Fondu de 0,25 s.
- **Encodage** :
  - segments intermédiaires : libx264, CRF 14, `veryfast` ;
  - assemblage : démultiplexeur `concat`, puis encodage final :
    ```
    libx264 -preset slow -crf 22 -pix_fmt yuv420p -profile:v high -level 4.1 -movflags +faststart -an
    ```
  - si le poids dépasse le plafond (25 Mo, 6 Mo ou 5 Mo), CRF 24, puis 26, puis 28 ; au-delà, échec. C'est le même principe que la qualité de `images_guide.py`.
- **GIF** :
  - à partir de l'accroche **sans son carton de fin** ;
  - `fps=10,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle`, en boucle (`-loop 0`) ;
  - paliers : (800 px, 10 i/s, 128 couleurs), puis (720, 10, 96), (640, 8, 96), (640, 8, 64), puis coupé à 20 s ; on s'arrête au premier palier sous 5 000 000 octets.
- **Images fixes** :
  - l'image du clip au temps `affiche` (`montage.toml`), légende comprise : l'image se comprend seule ;
  - réduite à 1280×720 ; un rond blanc à 75 % avec un triangle au centre, et la durée en bas à droite ;
  - puis `images_guide.convertir`, qui garantit le WebP de 250 Ko au plus sans métadonnées.

### 5.4 La commande unique : `developpement/outils/video/refaire.sh <fr|en>`

Prérequis : Linux, macOS ou WSL2, avec Docker, Node 26, Python 3.12 ou plus avec Pillow 13, ffmpeg et une des polices de 4.4. Variables : `HA_IMAGE` (par défaut `ghcr.io/home-assistant/home-assistant:2026.11.3`), `HA_PORT` (8123) et `SORTIE` (par défaut `developpement/e2e/videos-sortie/<l>`).

Les étapes :
1. `python3 outils/paquet.py construire` vers un dossier temporaire.
2. Configuration copiée, avec `language` et `name` de la langue.
3. Le zip est décompressé dans `custom_components/kanban_familial/`, puis `docker run`. On attend `/api/onboarding`.
4. `npm ci`, puis `npx playwright install chromium`, ou `--with-deps` si `CI` est défini.
5. `VIDEO_LANGUE=<l> HA_LANGUE=<l> npx playwright test -c playwright.videos.config.ts`.
6. `trap … EXIT` : `node outils/revoquer.ts`, puis `docker rm -f`. Ce piège tourne même en cas d'échec.
7. `python3 outils/video/montage.py tout --langue <l> --prises … --sortie "$SORTIE"`.
8. `verifier.py`, puis `planches.py`.

Le refaire en local et sans HA, à partir des prises de la CI :

```sh
gh run download <id> -n prises-fr -D prises-fr
python3 outils/video/montage.py tout --langue fr --prises prises-fr --sortie videos-fr
```

Sur le poste Windows du projet, sans Docker ni ffmpeg, **rien de cela ne tourne** : on passe par la CI, ce que `developpement/README.md` dit en toutes lettres. Pour mettre à jour les médias :
- lancer le workflow : par la PR, ou `gh workflow run videos.yml --ref <branche>` une fois le fichier sur `main` ;
- `gh run download <id> -n medias-fr -n medias-en -n planches-fr -n planches-en -n videos-fr -n videos-en` ;
- regarder les planches ;
- copier les médias dans `docs/media/` ;
- et, pour la session de pilotage, `gh release upload v1.5.0 videos-fr/*.mp4 videos-en/*.mp4 --clobber`.

### 5.5 Esquisse du job

```yaml
name: Vidéos
on:
  pull_request:
    paths: [ … voir 4.6 … ]
  workflow_dispatch:
    inputs:
      ha: { description: "Version de l'image de HA", default: "2026.11.3", required: true }
permissions: { contents: read }
concurrency: { group: videos-${{ github.ref }}, cancel-in-progress: true }
jobs:
  videos:
    name: Vidéos ${{ matrix.langue }}
    runs-on: ubuntu-latest
    timeout-minutes: 60
    strategy: { fail-fast: false, matrix: { langue: [fr, en] } }
    env:
      HA_IMAGE: ghcr.io/home-assistant/home-assistant:${{ inputs.ha || '2026.11.3' }}
      HA_URL: http://localhost:8123
      SORTIE: ${{ runner.temp }}/videos
      VIDEO_PRISES: ${{ runner.temp }}/prises
    steps:
      - checkout (persist-credentials: false), setup-node (.nvmrc, cache npm e2e), setup-python 3.14
      - run: sudo apt-get update && sudo apt-get install -y ffmpeg fonts-noto-core && pip install pillow==13.0.0
      - id: refaire
        run: developpement/outils/video/refaire.sh ${{ matrix.langue }}
      - name: Purger les secrets des artefacts
        id: purge
        if: always()
        run: python3 developpement/outils/purge_secrets.py --comptes developpement/e2e/.auth/comptes.json "$SORTIE" "$VIDEO_PRISES" developpement/e2e/test-results-videos developpement/e2e/playwright-report-videos "$RUNNER_TEMP"/*.log
      - upload videos-<l>, medias-<l>, planches-<l>, prises-<l> (si refaire et purge réussis)
      - upload diagnostic (always() && purge réussie)
```

`prises-<l>` ne contient que les MP4 normalisés, `prise.json`, `reperes.json` et `notification.json` : les JPEG sont effacés après la normalisation.

---

## 6. Les prises

### 6.1 Les 9 prises (une par test de `prises.spec.ts`)

| # | Prise | Écran(s) et compte | Déroulé | Repères |
|---|---|---|---|---|
| T1 | `globale` | ordinateur, Claire | Panneau, onglet Globale. Le curseur survole les colonnes et les puces de projet. Il glisse « Réserver le gîte en Bretagne » d'À faire à En cours | `debut`, `colonnes`, `glisser`, `depose`, `fin` |
| T2 | `vues` | ordinateur, Claire | Onglet Par projet, puce Maison (un couloir par personne). Puis Par personne, avec Léa | `debut`, `par_projet`, `par_personne`, `fin` |
| T3 | `fiche` | ordinateur, Claire | « Nouveau ticket » :<br>- titre saisi (« Ranger le garage ») ;<br>- projet Maison ;<br>- échéance : demain ;<br>- assignée à Léa ;<br>- picto 🧹 ;<br>- nature Coup de main.<br>Enregistrer, puis la carte apparaît avec son étoile | `debut`, `titre`, `echeance`, `assigne`, `picto`, `nature`, `enregistre`, `fin` |
| T4 | `tablette` | tablette (carte murale, compte Tablette, sans barre latérale) | « Qui es-tu ? », toucher Léa. Dans « Qui veut s'en occuper ? », « C'est moi ! » sur « Nourrir le chat ». Puis « Je m'y mets », « Fini ! » et « Bravo ! +1 étoile » | `debut`, `qui_es_tu`, `choisi`, `cest_moi`, `je_m_y_mets`, `fini`, `bravo`, `fin` |
| T5 | `verification` | tablette + téléphone de Claire, côte à côte | Tablette, Inès (cochée « à vérifier ») : « Fini ! » sur « Mettre la table ». L'étoile grise et « Papa ou maman va vérifier » apparaissent.<br>Le téléphone d'essai reçoit la notification (6.4).<br>Le téléphone ouvre le chemin de la notification (`/kanban-familial/a-verifier`), puis « Valider ».<br>Sur la tablette, l'étoile arrive (+1) | `debut`, `fini`, `attente`, `notification`, `liste`, `valide`, `etoile`, `fin` |
| T6 | `envies` | tablette + téléphone de Claire, côte à côte | Tablette, Léa (7 étoiles) : « Proposer une envie », puis « Choisis une envie » (prix, une envie grisée « encore 3 »). Elle touche « Choisir le film du vendredi » (5), puis « Je la demande ! » et « Demandé ! ».<br>Téléphone : « À valider », puis « Envies » et « Oui ».<br>Tablette : la tirelire baisse | `debut`, `liste`, `tuile`, `demande`, `demande_ok`, `envies_parent`, `oui`, `debit`, `fin` |
| T7 | `recurrente` | ordinateur, Claire | Fiche de « Arroser les plantes », section Répéter : Chaque semaine (samedi), À tour de rôle (Léa, Inès), Le jour prévu, pas avant. L'aperçu montre les 3 prochaines dates qui alternent les enfants. Enregistrer, puis Paramètres › Tâches récurrentes | `debut`, `repeter`, `rotation`, `apercu`, `enregistre`, `parametres`, `fin` |
| T8 | `modeles` | ordinateur, Claire | Vue globale, « Modèles », puis « Ranger son linge ». Le message dit « … créé pour Léa et Inès », avec Annuler ; les deux cartes « depuis un modèle » s'allument. Puis Paramètres › Modèles de tâches et l'encadré « En clair » | `debut`, `menu`, `applique`, `message`, `parametres`, `fin` |
| T9 | `langue` | ordinateur, Claire | Paramètres › Options › Langue.<br>En français : « English » ; tout le panneau passe en anglais ; retour au tableau (« New task ») ; puis « Comme Home Assistant ».<br>En anglais, symétrique : « Français », tableau en français, puis « Same as Home Assistant ».<br>Dans les deux cas, la prise finit dans la langue de la vidéo | `debut`, `options`, `bascule`, `autre_langue`, `retour`, `fin` |

Chaque prise dure de 20 à 45 s brutes. Le montage en prend des morceaux plus courts pour la présentation et l'accroche, et plus longs pour les clips.

Les prises ne s'appuient pas sur le texte de l'interface quand un sélecteur stable existe (`data-membre`, `data-ticket`, `data-langue`, `button.roue`, `kf-entete .a-verifier-entete`…, comme les tests existants). Sinon, le libellé vient du jeu de la langue (`donnees/<l>.ts`).

### 6.2 Le jeu de démonstration (FR / EN)

| Élément | Français | Anglais |
|---|---|---|
| Projets (identifiants inchangés) | Quotidien, Maison, Vacances, École | Daily, Home, Holidays, School |
| Groupes | Parents, Enfants, Tout le monde | Parents, Kids, Everyone |
| Membres | Claire (parent, hibou, compte et `person.claire`), Marc (parent, panda, compte), Léa (renard), Inès (lapin) | idem |
| Tickets |  |  |
| *Vacances* | Réserver le gîte en Bretagne (Claire, haute, J+17) ; Comparer les billets de train (Marc, en cours) | Book the holiday cottage ; Compare train tickets |
| *Maison* | Repeindre le portail (Marc) ; Changer l'ampoule du garage (groupe Parents) ; Réparer la fuite du lavabo (Marc, en attente : « Le plombier passe jeudi ») | Paint the gate ; Change the garage bulb ; Fix the leaking sink (“The plumber comes on Thursday”) |
| *Quotidien* | Nourrir le chat, Étendre le linge (groupe Enfants, coups de main) ; Mettre la table (Inès, en cours, coup de main) ; Jouer du piano 10 minutes (Léa, obligatoire) ; Vider le lave-vaisselle, Plier le linge (Léa, Fait) | Feed the cat ; Hang out the washing ; Set the table ; Practise the piano for 10 minutes ; Empty the dishwasher ; Fold the laundry |
| *École* | Exposé sur les volcans (Léa, en cours) | Volcano presentation |
| *Idée* (tablette, Léa) | Construire une cabane | Build a den |
| Tâche récurrente existante | Sortir les poubelles (lundi et jeudi, à tour de rôle Léa et Inès) | Take out the bins |
| Ticket pour T7 | Arroser les plantes (Maison, groupe Enfants) | Water the plants |
| Modèle | Ranger son linge (chacun : Léa et Inès ; aujourd'hui ; coup de main 🧺) | Put your clothes away |
| Envies proposées : les quatre préremplies, prix ajustés par `envie_proposee/modifier`, plus deux | Une histoire de plus ce soir 3 ; Choisir le dessert 4 ; Choisir le film du vendredi 5 ; Aller au parc avec papa ou maman 6 ; Soirée pizza 10 🍕 ; Inviter une copine 12 🧸 | les titres préremplis en anglais (`langues/en.py`), plus Pizza night ; Have a friend over |
| Étoiles | Léa 7 (correction « Démonstration »), Inès 2 | idem (« Demo ») |
| Réglages | Inès cochée « Coups de main à vérifier » ; langue `auto` ; tableau de bord « Tablette » avec la carte (`retour_auto: 30`) | idem |

Les dates sont relatives au jour de la prise, comme dans `captures.spec.ts`. « Sortir les poubelles » est créé d'abord en ticket, puis rattaché comme carte n° 1, ce qui garantit qu'une carte existe quel que soit le jour (P3-d).

### 6.3 La présentation : 10 plans, et la fusion de 5 et 9

Les plans 5 (« l'étoile en attente, puis validée par un parent sur son téléphone ») et 9 (« le téléphone d'un parent : la notification, la liste À vérifier ») racontent la même histoire. Ils forment donc **une seule séquence côte à côte** (T5) : la tablette à gauche, le téléphone à droite. Tout le contenu des deux plans y est, et l'ordre du brief est gardé, sauf le plan 9, qui vient juste après le 5. À signaler dans la PR.

### 6.4 Les plans impossibles à filmer, et leur remplacement

| Plan | Pourquoi | Remplacement retenu | Repli |
|---|---|---|---|
| La notification sur le téléphone d'un parent | Pas d'app Companion dans la HA jetable, donc pas de vraie notification système | On reçoit le **vrai** message de l'intégration :<br>- `telephone.ts` enregistre pour Claire un « téléphone d'essai » par l'API d'enregistrement des apps (`POST /api/mobile_app/registrations`, avec le jeton de Claire, `app_data.push_websocket_channel: true`) ;<br>- il ouvre le canal de *local push* (`mobile_app/push_notification_channel`, `webhook_id`) avant le geste d'Inès ([Home Assistant, Companion API : setup](https://contributors.home-assistant.io/companion/mobile-app-api/setup/), [notifications](https://contributors.home-assistant.io/companion/mobile-app-api/notifications/)) ;<br>- l'intégration trouve cette app par le compte de Claire (`_entrees_mobile_app`) et lui envoie la notification « À vérifier », avec ses boutons ;<br>- le texte reçu (titre, message, boutons) est montré dans une **carte neutre**, posée sur le haut du téléphone pendant 3 s, avec la mention « Texte réel de la notification » / “Actual notification text”. Pas d'habillage iOS ou Android, pas d'icône d'app : rien ne se fait passer pour une capture de téléphone ;<br>- le téléphone ouvre ensuite le chemin réel de la notification (`data.url` reçu), puis on y valide | Si rien n'est reçu en 15 s, la séquence garde la liste « À vérifier ». La légende de repli dit « Une notification prévient le parent (non montrée ici) ». La PR le signale |
| Le téléphone lui-même | Pas de téléphone : on filme une page de 390×844 en densité 2, en mode mobile et tactile | Un cadre neutre de téléphone, sans marque, autour de la page : c'est le même panneau que dans l'app | aucun |
| Le bouton Valider **dans** la notification | Il demande l'app | On valide dans la liste « À vérifier », vers laquelle la notification mène | aucun |

---

## 7. Découpage, durées et légendes

Les durées sont en secondes de sortie. « Clé » renvoie à `textes/<l>.toml`. Les légendes ne nomment personne (CA6), pour rester vraies dans les deux langues et pour toute famille.

### 7.1 La présentation (environ 2 min ; cible 119 s)

| # | Segment | Source | Durée | Légendes, FR / EN |
|---|---|---|---|---|
| 0 | Carton titre | | 4 | **Kanban familial** / **Family Kanban** ; sous-titre « Les tâches de toute la famille, dans Home Assistant » / “The whole family's tasks, in Home Assistant” |
| 1 | Vue globale, glisser | T1 | 12 | « Un tableau pour toute la famille, en cinq colonnes » / “One board for the whole family, in five columns” · « On glisse un ticket d'une colonne à l'autre » / “Drag a task from one column to the next” |
| 2 | Fiche | T3 (vitesse 1,6) | 14 | « Un ticket : un titre, un projet, une échéance » / “A task: a title, a project, a due date” · « Pour qui, avec quel picto » / “Who does it, with which icon” · « Un coup de main rapporte une étoile » / “A helping hand earns a star” |
| 3 | Vues | T2 | 9 | « Une vue par projet… » / “A view for each project…” · « …ou par personne » / “…or for each person” |
| 4 | Tablette des enfants | T4 | 15 | « Sur la tablette, chaque enfant touche son avatar » / “On the tablet, each child taps their avatar” · « « C'est moi ! » : l'enfant prend une tâche » / “‘It's me!’: the child takes a task” · « « Je m'y mets », puis « Fini ! » » / “‘Start’, then ‘Done!’” · « Bravo ! Une étoile de plus » / “Well done! One more star” |
| 5 + 9 | Étoile à vérifier (côte à côte) | T5 | 18 | « Pour certains enfants, un parent vérifie d'abord » / “For some children, a parent checks first” · « L'étoile attend : « Papa ou maman va vérifier » » / “The star waits: ‘Mum or Dad will check’” · « Le parent reçoit une notification » / “The parent gets a notification” · « Il valide dans « À vérifier » : l'étoile arrive » / “They approve it in ‘To check’: the star arrives” |
| 6 | Envies (côte à côte) | T6 | 16 | « Les étoiles s'échangent contre des envies » / “Stars buy wishes” · « Les parents proposent les envies et leur prix » / “Parents suggest wishes and set their price” · « L'enfant en choisit une et la demande » / “The child picks one and asks for it” · « Un parent dit oui : les étoiles sont dépensées » / “A parent says yes: the stars are spent” |
| 7 | Tâches récurrentes | T7 | 10 | « Une tâche qui revient se règle une fois » / “Set up a repeating task once” · « Les enfants la font à tour de rôle » / “The children take turns” |
| 8 | Modèles | T8 | 9 | « Un modèle : un ticket prérempli » / “A template: a prefilled task” · « Un toucher, et chaque enfant a le sien » / “One tap, and each child gets their own” |
| 10 | Langue | T9 | 6 | « En français ou en anglais, pour toute la famille » / “In English or French, for the whole family” |
| 11 | Carton de fin | | 6 | « Gratuit et libre (licence MIT) » / “Free and open source (MIT licence)” · « À installer depuis le Marketplace de Home Assistant » / “Install it from the Home Assistant Marketplace” · `github.com/JulienChafraix/kanban-familial` |
| | **Total** | | **119** | |

Pour le plan 10, la version anglaise finit sur le panneau en anglais, comme le demande le brief (T9).

### 7.2 L'accroche (30 s au plus ; cible 29 s)

| Segment | Source | Durée | Légende, FR / EN |
|---|---|---|---|
| Carton titre court | | 2 | **Kanban familial** / **Family Kanban** |
| Tablette : « Qui es-tu ? », Léa, « C'est moi ! » | T4 | 6 | « Les enfants prennent leurs tâches sur la tablette » / “Children take their tasks on the tablet” |
| L'étoile qui arrive (côte à côte, de « Valider » à +1) | T5 | 7 | « Un parent valide, l'étoile arrive » / “A parent approves, the star arrives” |
| L'envie choisie | T6 | 6 | « Les étoiles s'échangent contre des envies » / “Stars buy wishes” |
| Vue globale, glisser | T1 | 5 | « Toute la famille sur un seul tableau » / “The whole family on one board” |
| Carton de fin court | | 3 | « Kanban familial pour Home Assistant » / “Family Kanban for Home Assistant” + l'adresse du dépôt |
| **Total** | | **29** | |

Le GIF reprend les 26 premières secondes, sans le carton de fin.

### 7.3 Les 8 clips, et leur section des guides

Chaque clip commence par un carton de 2 s, avec son titre et « Kanban familial » en petit, et finit par un fondu de 0,5 s.

| Clip (`<fonction>`) | Source | Durée cible | Titre FR / EN | Section des guides | Image fixe (`affiche`) |
|---|---|---|---|---|---|
| `vues` | T1 puis T2 | 28 | « Le tableau et les vues » / “The board and its views” | 4.1 Les vues / Views | le glisser en cours |
| `creer-un-ticket` | T3 | 30 | « Créer un ticket » / “Create a task” | 4.2 Créer un ticket / Create a task | la fiche remplie |
| `modeles` | T8 | 22 | « Les modèles de tâches » / “Task templates” | 4.8 Les modèles de tâches / Task templates | le message « créé pour… » |
| `tablette` | T4 | 28 | « La tablette des enfants » / “The kids' tablet” | 5.3 Le tableau des enfants / The kids' board | « C'est moi ! » |
| `envies` | T6 | 32 | « Les envies » / “Wishes” | 5.6 Les étoiles et les envies / Stars and wishes | « Choisis une envie » |
| `etoiles-a-verifier` | T5 | 30 | « Les coups de main à vérifier » / “Helping hands to check” | 5.7 Les coups de main à vérifier / Helping hands to check | l'étoile grise, côte à côte |
| `taches-recurrentes` | T7 | 26 | « Les tâches récurrentes » / “Recurring tasks” | 6 Les tâches récurrentes / Recurring tasks | l'aperçu qui alterne les enfants |
| `langue` | T9 | 20 | « Français ou anglais » / “English or French” | 3.6 Les options / Options | le choix de la langue |

Les légendes des clips reprennent celles de 7.1, avec quelques ajouts propres à chaque clip :
- `vues` : « Les filtres et « Mes tâches » » / “Filters and ‘My tasks’” ;
- `modeles` : « « Choisir… » change qui et quand » / “‘Choose…’ changes who and when” ;
- `recurrente` : « La carte apparaît le jour prévu, pas avant » / “The card appears on the day, not before” ;
- `langue` : « Un réglage pour toute la famille » / “One setting for the whole family” ;
- `envies` : « Trop chère : il manque des étoiles » / “Too expensive: more stars needed”.

**Dans les guides**, juste sous le titre de la section :

```md
[![Vidéo (28 s) : le tableau et les vues](../media/clips/vues-fr.webp)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.5.0/clip-vues-fr.mp4)
```

Le guide anglais fait de même avec `-en` et “Video (28 s): …”. La section 8.4 (notifications) renvoie par une phrase à la vidéo de 5.7, sans dupliquer le clip.

**Glossaire** (`brief-P3-f.md`, Q8 de P3-g, `textes/en.ts`) : ticket → task ; coup de main → helping hand ; étoiles → stars ; envie → wish ; « C'est moi ! » → “It's me!” ; « Je m'y mets » → “Start” ; « Fini ! » → “Done!” ; « Papa ou maman va vérifier » → “Mum or Dad will check” ; « À vérifier » → “To check” ; modèles de tâches → task templates ; à tour de rôle → take turns ; « Le jour prévu, pas avant » → “On the day, not before” ; « Comme Home Assistant » → “Same as Home Assistant”.

Les citations dans les légendes anglaises prennent les guillemets anglais simples ‘…’ à l'intérieur, comme “…” dans `langues/en.py`. En français, « … ».

---

## 8. Tests attendus

### 8.1 Tests Python (dans `ci.yml`, sans ffmpeg ni HA)

| Test | Ce qu'il vérifie | CA |
|---|---|---|
| `test_video_textes.py::test_memes_cles` | `fr.toml` et `en.toml` ont exactement les mêmes clés | CA6 |
| `::test_cles_utilisees` | chaque clé de `montage.toml` existe ; aucune clé de texte n'est inutilisée | CA6 |
| `::test_longueurs` | légende ≤ 56 caractères par ligne, ≤ 2 lignes ; titre de clip ≤ 40 ; carton ≤ 60 | CA6 |
| `::test_jeu_de_caracteres` | pas d'émoji : seulement du latin, la ponctuation typographique (« » “ ” ‘ ’ … – · œ), les chiffres et les espaces | CA6 |
| `::test_aucun_prenom` | aucun prénom d'exemple (liste de `test_donnees_neutres`, écrite à l'envers) | CA6 |
| `::test_glossaire_anglais` | `en.toml` ne contient ni « ticket » ni « chore » ; « Mum or Dad will check » et « To check » apparaissent tels quels là où les clés les citent | CA6 |
| `::test_aucun_texte_dans_le_code` | aucun littéral de légende de `fr.toml` ou `en.toml` dans `outils/video/*.py` ni `e2e/videos/**/*.ts` | CA6 |
| `test_video_montage.py::test_duree_presentation` | somme des segments de la présentation entre 110 et 130 s | CA5, CA7 |
| `::test_duree_accroche` | entre 25 et 30 s | CA5, CA7 |
| `::test_duree_clips` | chaque clip entre 20 et 40 s ; 8 clips | CA5, CA7 |
| `::test_plans_de_la_presentation` | la présentation cite T1 à T9 (les 10 plans, 5 et 9 dans T5) ; l'accroche cite T4, T5, T6 et T1 | CA7 |
| `::test_reperes_connus` | chaque repère de `montage.toml` est déclaré dans le catalogue des prises, et appelé (`repere("…")`) dans `prises.spec.ts` | CA1 |
| `::test_ffconcat` | à partir d'un `index.json` synthétique : durées des images, première image tenue depuis `debut`, dernière jusqu'à `fin`, aucune durée négative | CA2 |
| `::test_dimensions_refusees` | la normalisation refuse des JPEG de 800 px quand 1920 sont attendus | CA2 |
| `::test_segment_aligne` | côte à côte : coupes calculées depuis les `debut` de chaque écran ; repère converti avec la vitesse ; gel si la prise est trop courte (avertissement) | CA2, CA7 |
| `::test_graphe_cote_a_cote` | la commande d'un segment côte à côte contient les échelles et positions de 5.3, et pas de piste audio (`-an`) | CA5 |
| `::test_echelle_crf` et `::test_paliers_gif` | fonctions pures : palier suivant, puis échec au-delà du dernier | CA5 |
| `::test_legende_tient` | la plus longue légende FR et EN, rendue avec la police trouvée, tient dans 1800 px (sauté sans police) | CA6 |
| `::test_affiche` | à partir d'une image 1920×1080 synthétique : WebP 1280×720, ≤ 250 Ko, sans métadonnées, marque « lecture » au centre (pixel clair) | CA5 |
| `::test_verifier` | `verifier.py` sur des sorties `ffprobe` d'exemple : refuse une piste audio, un codec autre que H.264, plus de 1080 lignes, une durée ou un poids hors bornes, un fichier manquant | CA5 |
| `test_video_docs.py::test_readme` | le README affiche `docs/media/accroche-fr.gif` (texte alternatif) dans un lien vers `…/releases/download/v1.5.0/presentation-fr.mp4` ; liens vers `presentation-en`, `accroche-fr` et `accroche-en` | CA12 |
| `::test_guides_presentation` | le guide anglais : `accroche-en.gif` et `presentation-en.mp4` ; le guide français : `presentation-fr.mp4` | CA12 |
| `::test_clips_dans_leurs_sections` | pour chaque clip de `montage.toml`, son image fixe et son lien sont dans la bonne section de chaque guide (`test_guides.section`), dans la bonne langue ; même ordre dans les deux guides | CA7, CA12 |
| `::test_un_seul_tag` | tous les liens vidéo des documents pointent vers le même tag (`v1.5.0`) et vers un nom produit par `montage.toml` | CA16 |
| `::test_medias_presents` | `docs/media/accroche-{fr,en}.gif` et les 16 images fixes existent | CA5 |
| `test_publication.py` (étendu) | `docs/media/` :<br>- WebP ≤ 1280 px, ≤ 250 Ko, sans métadonnées ;<br>- GIF < 5 000 000 octets, ≤ 800 px, sans extension de commentaire (`0x21 0xFE`) ni d'application XMP (seule `NETSCAPE2.0` est permise) ;<br>- les liens relatifs existent (test existant) | CA14 |
| `test_donnees_neutres.py` (étendu) | `outils/video/` est analysé (`.py`, `.toml`, `.sh`) | CA14 |
| `test_purge_secrets.py` (ajout) | une valeur sous `webhook_id` est cherchée, et l'archive qui la contient est supprimée | CA10, CA14 |
| Tests existants | `test_guides.py` (même plan, mêmes images `images/…` dans le même ordre : les images fixes de `../media/` n'y entrent pas), `test_docs_langue.py`, `test_publication.py`, et toute la suite : inchangés et verts | CA15 |

**Ordre dans la PR.** `test_medias_presents` et le contrôle des liens relatifs échouent tant que les médias ne sont pas commités. Le développeur écrit d'abord l'outillage et les tests. L'orchestrateur commite ensuite les médias de la CI, puis les documents qui les citent. Le test est vert à la fin de la PR.

### 8.2 Vérification des sorties dans la CI (`verifier.py`)

`ffprobe -show_streams -show_format` sur chaque MP4, avec les règles de CA5 :
- un seul flux, vidéo H.264 `yuv420p`, 1920×1080, 30 i/s, sans flux audio ;
- les durées et les plafonds de poids ;
- les 20 MP4, les 2 GIF et les 16 images fixes sont tous présents ;
- un tableau dans le résumé du job, et un code d'échec sinon.

### 8.3 Contrôle visuel des planches (orchestrateur, puis relecteur)

Le job dépose dans `planches-<l>` :
- `<sortie>.png` : une image toutes les 2 s (toutes les secondes pour les clips), en vignettes de 480 px, avec leur temps ;
- `net/<sortie>-<segment>.png` : une image en 1920×1080 au milieu de chaque segment.

À vérifier, et à rendre dans la PR :
1. **Lisibilité** : sur les échantillons, le texte de l'interface et des légendes est net (pas de bavure de compression).
2. **Rien de coupé** : les écrans entiers dans leurs cadres ; légendes dans la bande, sans recouvrir l'action ; carte de notification posée sur le haut du téléphone, sans cacher l'action filmée.
3. **Aucune page d'erreur** : ni page de connexion, ni « Impossible de se connecter », ni panneau vide, ni bandeau d'erreur du Kanban (sauf voulu).
4. **Prénoms** : seulement Claire, Marc, Léa et Inès (Tom ne doit pas apparaître) ; aucun autre prénom, nom d'hôte ou adresse.
5. **Langue** :
   - en anglais, l'interface est en anglais partout (« New task », « To do », « Who are you? », « Pick a wish », « To check »), sauf le passage voulu de T9 ;
   - les données sont en anglais (Daily, Home…) ;
   - en français, l'inverse.
6. **Curseur et toucher** visibles à chaque geste, y compris au-dessus du dialogue « Je la demande ! ».
7. **Côte à côte** : l'étoile arrive sur la tablette après « Valider » sur le téléphone, et non avant.
8. **Notification** : texte réel, carte neutre et sa mention ; ou bien la légende de repli.
9. **GIF et images fixes** : ouverts dans un navigateur, ils tournent ou s'affichent ; la marque « lecture » est visible.

L'utilisateur regarde ensuite les MP4 avant la fusion (brief).

---

## 9. Ordre de réalisation

1. Outillage partagé : options de `navigateur.ts`, `HA_LANGUE` dans `ha.ts`, `webhook_id` dans `purge_secrets.py` (+ test), `.gitignore`.
2. Enregistreur, curseur et gestes (`e2e/videos/outils/`), puis `playwright.videos.config.ts`.
3. Jeu de démonstration FR et EN, `preparer.ts`, téléphone d'essai.
4. Les 9 prises (`prises.spec.ts`).
5. Montage : `prises.py`, `sequences.py`, `habillage.py`, `montage.py`, `montage.toml`, `textes/fr.toml` et `en.toml`.
6. `verifier.py`, `planches.py`, `refaire.sh`.
7. `videos.yml` ; motifs négatifs de `e2e.yml`.
8. Tests Python (8.1), sauf ceux qui demandent les médias.
9. `captures.spec.ts` (05-05).
10. Pousser : `videos.yml` et `e2e.yml` tournent sur la PR. Télécharger les planches, regarder, corriger, recommencer.
11. Commiter les médias (`docs/media/`) et `05-05`, puis les documents (README, guides, `developpement/README.md`).
12. PR :
    - critères d'acceptation, liens vers les artefacts (`videos-*`, `planches-*`), tableau des durées et des poids ;
    - les replis de la section 10 ; la commande `gh release upload` pour la session de pilotage.

---

## 10. Risques, et replis appliqués

### 10.1 Risques

| # | Risque | Parade |
|---|---|---|
| R1 | `page.screencast` se comporte autrement que prévu : taille verrouillée, deux pages en même temps, images manquantes en mode sans interface | Contrôle des dimensions (CA2). Repli 1 : CDP `Page.startScreencast` direct par `newCDPSession`, en PNG si besoin. Repli 2 : deux prises successives au lieu de simultanées pour le côte à côte, alignées par repères |
| R2 | Curseur caché sous un `<dialog>` modal (*top layer*) | `popover` remonté avant chaque geste (4.2) ; contrôle visuel n° 6 |
| R3 | La notification n'arrive pas par le canal local (canal pas encore ouvert, préférences du parent, version de HA) | Attente de 15 s, puis légende de repli (6.4). La notification d'un envoi raté n'est qu'un avertissement dans le journal (`notifications.async_envoyer`), pas une erreur |
| R4 | Durées réelles des prises variables (latence du serveur) | Montage par repères, vitesse par segment, gel signalé, durées de sortie fixes (5.3) |
| R5 | Le glisser rate en CI (sélection de texte, déjà vu dans le parcours) | Trois essais, repère posé sur l'essai réussi (4.2) |
| R6 | Poids au-dessus des plafonds | Échelle de CRF et paliers du GIF (5.3) ; sinon réduire les durées des clips dans `montage.toml` |
| R7 | Job au-delà de 60 min | `veryfast` pour les intermédiaires ; au besoin, finales en `medium` ; montage en job séparé à partir des prises |
| R8 | Police absente ou incomplète sur le runner | `apt-get install fonts-noto-core` ; liste de repli ; échec clair ; contrôle visuel |
| R9 | Reste de français dans la version anglaise : textes de HA venus du serveur, comme le nom de l'instance ; messages d'erreur du serveur (P3-f Q1) | `name: Demo home` pour l'anglais ; barre latérale masquée ; aucune erreur provoquée dans les prises anglaises ; contrôle n° 5 |
| R10 | Données qui dépendent du jour : échéances, jour de la tâche récurrente « le jour même » | Dates relatives ; ticket rattaché comme carte n° 1 (6.2) |
| R11 | Liens morts tant que les MP4 ne sont pas joints à la release ; vidéos à refaire à une prochaine version | La session de pilotage joint les MP4 juste avant ou après la fusion (la release existe déjà) ; commande dans la PR. À la version suivante, `gh workflow run videos.yml`, envoi sur la nouvelle release, petite PR des liens (`test_un_seul_tag`) |
| R12 | Un vrai prénom à l'image | Impossible par construction (HA jetable, données de l'outillage) ; contrôle n° 4 ; `test_donnees_neutres` étendu |
| R13 | GitHub ne lit pas les MP4 dans la page ; la lecture directe d'une pièce jointe par `<video>` n'est pas garantie pour d24 | Liens de téléchargement, image fixe et GIF dans les documents ; Q1 (facultative) ; d24 copiera les fichiers |
| R14 | Le poids du dépôt grossit à chaque génération (GIF et images fixes, environ 6 à 12 Mo) | GIF plafonné ; générations rares |
| R15 | Le dossier `docs/media/` n'est pas un endroit permis des prénoms d'exemple dans `developpement/README.md` | Le README est mis à jour (5.2) |
| R16 | Le tableau de bord de la tablette (P3-c) revient à « Qui es-tu ? » en pleine prise | `retour_auto: 30` (30 minutes) dans la configuration de la carte |

### 10.2 Replis et hypothèses appliqués (à signaler dans la PR)

- **H1 · MP4 en pièces jointes de la release v1.5.0** (4.5), avec des noms plats. Le GIF et les images fixes vont dans `docs/media/`.
- **H2 · Plans 5 et 9 fusionnés** en une séquence côte à côte (6.3).
- **H3 · La notification** : texte réel reçu par un téléphone d'essai, montré dans une carte neutre et marquée comme telle, avec une légende de repli (6.4).
- **H4 · Capture `05-05`** : elle montre désormais « Choisis une envie », l'écran qui porte la tirelire et les envies depuis la 1.5.0. Elle garde son nom de fichier, et son texte alternatif est revu.
- **H5 · Une HA neuve par langue** (matrice), préparée par l'API, sans le parcours de test (4.3).
- **H6 · Anglais britannique** (`en-GB`), comme le guide anglais.
- **H7 · Légendes sans prénom** et sans émoji.
- **H8 · Carton de fin avec l'adresse du dépôt**, qui contient le nom du compte GitHub. Il est déjà public dans le README, la licence et les liens : ce n'est pas un prénom de la famille. On peut le retirer d'une ligne dans `textes/*.toml`.
- **H9 · `workflow_dispatch` ajouté** (avec `pull_request`), sans `push` ni planification.
- **H10 · 8 clips**, pas 10 : les vues avec la vue globale ; la notification avec les étoiles à vérifier. Pas de clip pour le plan 9 seul.
- **H11 · Le GIF anglais** est en tête du guide anglais, puisqu'il n'y a pas de README anglais. Le guide français n'a qu'un lien, le README ayant le GIF français.
- **H12 · Pas de fichiers de sous-titres** : les textes sont incrustés seulement.
- **H13 · Cadres neutres** autour des écrans (coins arrondis, sans marque), pour distinguer la tablette et le téléphone.

---

## 11. Questions pour l'utilisateur

Aucune n'est bloquante. Les replis ci-dessus suffisent pour livrer.

- **Q1 (facultative) · Lire la présentation directement dans le README ?**
  - GitHub ne lit dans une page que les vidéos déposées par son éditeur web : on glisse le MP4 dans l'éditeur, ce qui crée une adresse `github.com/user-attachments/…`. C'est un geste manuel, qu'aucun agent ne peut faire.
  - Si vous le souhaitez, vous le faites une fois après la fusion, et une petite PR remplace le lien de téléchargement par cette adresse.
  - Sinon, le GIF et les liens suffisent (repli).
- **Q2 (à confirmer en regardant les vidéos) · L'adresse du dépôt dans le carton de fin (H8)** et le remplacement de la notification (H3) vous conviennent-ils ?

---

## 12. Sources

- Playwright, classe `Screencast` : `start({ onFrame, size, quality, path, fps })`, `showActions` — https://playwright.dev/docs/api/class-screencast
- Playwright, Videos (taille par défaut de `recordVideo`, ramenée dans 800×800) — https://playwright.dev/docs/videos
- Playwright, demande #31424 (débit fixe de 1 Mbit/s des vidéos Chromium) — https://github.com/microsoft/playwright/issues/31424
- Article sur le remplacement de l'encodeur VP8 par `page.screencast` (source non officielle) — https://dev.to/mutsuntsai/replacing-playwrights-hardcoded-vp8-encoder-a-deep-dive-into-pagescreencast-43ee
- Home Assistant, Companion API : enregistrement (`POST /api/mobile_app/registrations`) — https://contributors.home-assistant.io/companion/mobile-app-api/setup/ (l'ancienne adresse developers.home-assistant.io/docs/api/native-app-integration/… y redirige)
- Home Assistant, Companion API : notifications, *local push* (`mobile_app/push_notification_channel`) — https://contributors.home-assistant.io/companion/mobile-app-api/notifications/
- GitHub Docs, About large files on GitHub — https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github
- GitHub Docs, Working with non-code files — https://docs.github.com/en/repositories/working-with-files/using-files/working-with-non-code-files
- GitHub Docs, Linking to releases — https://docs.github.com/en/repositories/releasing-projects-on-github/linking-to-releases
- GitHub Docs, Workflow syntax (`paths`, motifs négatifs et ordre) — https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax
- Dans le dépôt : `notifications.py` (`_entrees_mobile_app`, `async_envoyer`), `const.py` (`CHEMIN_A_VERIFIER`, projets et groupes par défaut), `langues/en.py`, `frontend/src/textes/en.ts`, analyses P4 (3.2) et P3-h (6.2, 6.3).

---

## 13. Complément du 11/12/2026 : studio Docker et vraie notification sur Android

Demandé le 11/12/2026 : refaire les vidéos par la même commande sur le poste et en CI, et filmer la vraie notification sur un téléphone Android avec l'app Companion officielle, au lieu de la carte du texte réel.

### 13.1 Le studio, commun au poste et à la CI

- **Image** `outils/video/studio/Dockerfile` : l'image officielle `mcr.microsoft.com/playwright:v<version>-noble`, à la version de `e2e/package.json` (1.65.1, mêmes navigateurs), épinglée par son empreinte `@sha256:`, plus ffmpeg, Pillow épinglé (13.0.0), `fonts-noto-core`, les locales `fr_FR.UTF-8` et `en_GB.UTF-8`, et le client `adb`. Point d'entrée `studio/entree.sh` : sorties dans `e2e/videos-sortie/<l>/`, prises dans `e2e/prises/`, propriétaire des fichiers rendu à celui du dépôt à la sortie.
- **Compose** `outils/video/compose.yml` : le service `ha` (image `ghcr.io/home-assistant/home-assistant:2026.11.3`, épinglée par son empreinte, la même dans `refaire.sh` et `videos.yml` ; les actions de `videos.yml` sont épinglées par le SHA de leur commit), réseau `studio` à part, port 8123 publié sur `127.0.0.1` seulement, jamais `network_mode: host` ; il attend que le studio ait écrit la configuration (`/config/.pret`) avant de lancer `/init`. Le service `studio` monte le dépôt, partage le volume de configuration et lance `refaire.sh`, qui saute Docker quand `HA_CONFIG` est donné et refuse une HA qui a déjà servi (une HA neuve par langue : `down -v` entre deux langues). Les modules Node du conteneur sont dans un volume à part.
- **Commande** : `docker compose -f developpement/outils/video/compose.yml run --rm --build studio fr`, puis `down -v`. Il ne faut que Docker sur le poste.
- **CI** : `videos.yml` construit le studio (`docker compose build studio`) et lance la même commande. Plus d'apt ni de pip sur le runner ; la purge des secrets et les conditions des dépôts restent les mêmes, sur les dossiers du studio.

### 13.2 La vraie notification

- **Émulateur hors des conteneurs**, sur le poste comme sur le runner (KVM sur ubuntu-latest, image `system-images;android-37.0;google_apis_playstore;x86_64` installée par `outils/video/emulateur-ci.sh`, réservé à la CI : un build « user », sans la notification « Serial console enabled » des images userdebug ; aucun compte Google ; révisions de sdkmanager non épinglables, écrites dans le journal). AVD dédié `kanban-video` (780×1688, 320 dpi, soit 390×844 dp comme le téléphone de Playwright), créé par `e2e/videos/android/avd.ts` sans rien installer, démarré sans instantané et données effacées. L'émulateur joint la HA jetable par `10.0.2.2:8123`.
- **Pilotage par adb, depuis le processus des prises** (studio) : le client `adb` du conteneur parle au serveur du poste (`ADB_SERVER_SOCKET=tcp:host.docker.internal:5037` ; en CI, serveur sur la boucle locale, relayé par socat sur la seule passerelle de Docker). Il ne retient que l'émulateur dont `ro.boot.qemu.avd_name` vaut `kanban-video` (`KF_SERIE` limite même la recherche à une série). Avant toute connexion, une requête `GET /api/` depuis l'émulateur, avec le jeton de la HA jetable, doit répondre 200 : la HA de la maison ne l'accepterait pas.
- **App** : `app-minimal-release.apk` de la release officielle 2026.11.1 (somme SHA-256 vérifiée, en cache dans `e2e/.android/`, ignoré par git) ; variante sans services Google, qui reçoit les notifications par la connexion directe (*local push*), sans compte Google. Données effacées à chaque prise (`pm clear`), permissions accordées d'avance (notifications, réseau local), app exemptée de la mise en veille. La connexion (adresse, page de connexion de HA avec le compte d'exemple de Claire, nom de l'appareil, écrans d'accueil) est pilotée par UI Automator ; les écrans inconnus sont photographiés dans `test-results-videos/android/` (artefact de diagnostic).
- **Prise T5** : l'écran de l'émulateur est filmé par `screenrecord` pendant la prise de la tablette (`EnregistreurExterne` de `prise.ts`), puis normalisé par `prises.py` (30 i/s, 780×1688) et monté dans le même cadre neutre de téléphone. Synchronisation : l'annonce de `screenrecord --verbose` ne donne qu'une heure approchée (la relecture du run 48749204517 a montré le toucher de « Valider » 0,5 à 0,75 s *après* l'étoile de la tablette). Mesuré ensuite, l'écart de cette annonce n'est que de 15 à 55 ms (poste et CI) : le retard venait surtout du toucher, un `input tap` sans appui, dont l'effet ne s'affichait qu'après le départ de l'action. Le film porte donc deux repères visibles datés par Node : l'heure de la barre d'état (mode démo) passe à 10:16 juste après le début et à 10:17 juste avant la fin, hors des plans montés. `prises.py` (`images_de_la_zone`, `changements`, `recaler`) retrouve les images où la zone de l'horloge change, en tire l'heure de la première image et, avec le second repère, la dérive de l'horloge du film (corrigée par `setpts` si elle reste sous 5 %) ; sans repère trouvé, l'heure annoncée est gardée avec un avertissement. `prise.json` garde l'écart (`recalage`, en ms) et la dérive (`echelle`). Le téléphone est mis dans la langue de la vidéo (`cmd locale set-device-locale`), l'app relancée dans cette langue, avec la barre d'état en mode démo (heure fixe, Wi-Fi validé) et les touchers visibles ; les autres notifications sont mises en sommeil (`cmd notification snooze`, réveillées après la prise) ; il ouvre le panneau du Kanban, puis, quand la notification arrive, ouvre le volet et appuie sur « Valider » / “Approve” (un appui de 450 ms, `input swipe` sur place : point de toucher et effet d'appui à l'écran avant que le doigt se lève ; l'émulateur de la CI, rendu en logiciel, affiche l'effet jusqu'à une demi-seconde après le toucher. Plus long, le volet le prend pour un appui long (1,5 × 400 ms) et ouvre les réglages de la notification, ce qu'un essai à 700 ms a montré ; changer `long_press_timeout` pendant la prise n'y fait rien, SystemUI le lit à son démarrage). Seul un bouton de la ligne de notification du Kanban peut être touché. La légende devient `legendes.verif_valide_notification`.
- **Synchronisation choisie** : tout est piloté depuis le processus de Playwright, sans second programme ; les repères (`notification`, `liste`, `valide`) sont posés sur l'horloge de la prise.

### 13.3 Replis

- **Pas d'émulateur** (`VIDEO_ANDROID=0`, aucun AVD `kanban-video` démarré, étape de l'émulateur en échec en CI, qui ne bloque pas) : la prise T5 reste celle d'avant, avec la carte « Texte réel de la notification ».
- **App non connectée, cible refusée ou notification absente en 15 s** : message `Android : … (repli)` dans le journal ; la validation passe par l'API et la carte du texte réel (reçu par le téléphone d'essai, toujours à l'écoute) est montrée. Si le toucher de « Valider » ne valide pas en 12 s, même repli. Le workflow reste vert.

### 13.4 Risques

| # | Risque | Parade |
|---|---|---|
| R17 | Une mise à jour de l'app change les écrans de connexion | APK épinglé ; photos des écrans inconnus ; repli sur la carte |
| R18 | L'émulateur ne démarre pas ou est lent sur le runner (KVM, mémoire) | `continue-on-error`, 10 min au plus ; repli ; image `google_apis_playstore` (build « user »), sans compte Google |
| R19 | Le serveur adb du runner joignable depuis le réseau | Serveur sur la boucle locale, relayé par socat sur la seule passerelle de Docker ; script refusé hors de GitHub Actions ; runner jetable ; serveur et relais arrêtés avec l'émulateur |
| R20 | Viser un autre appareil ou une autre HA | Sélection par nom d'AVD et `ro.boot.qemu`, `KF_SERIE`, contrôle du jeton de la HA jetable avant connexion ; port de la HA sur `127.0.0.1` seulement |
| R21 | Le mot de passe d'exemple de Claire est gardé dans `.auth/comptes.json` pour l'app | Seulement pendant les prises vidéo (`VIDEO_LANGUE`) ; clé `mot_de_passe` purgée avant tout dépôt ; compte d'une HA jetable |
| R22 | La notification « À vérifier » est de priorité normale : pas de bandeau en haut de l'écran | Le volet est ouvert d'un geste, la notification et ses boutons y sont lisibles |
| R23 | Décalage entre l'écran filmé et la tablette | Heure de début mesurée (13.2) ; repères posés après chaque étape vérifiée sur l'appareil |
| R24 | L'image du runner change (bibliothèques de l'émulateur, comme `libpulse0`, retirées) | `emulateur-ci.sh` les installe et signale par un avertissement celles qui manquent encore ; repli sinon |
| R25 | Un toucher perdu ouvre une autre app (la notification « clavier physique » de l'émulateur a ouvert les Réglages pendant un essai) | Avant la prise : volet vidé et contrôlé, Réglages fermés, app ramenée au premier plan et vérifiée (`topResumedActivity`) ; repli sinon |
| R26 | Des notifications étrangères dans le volet filmé (console série, téléchargement d'une langue, connexion directe de l'app dans une autre langue) | Image « user » en CI ; app relancée dans la langue de la vidéo ; tout sauf le Kanban mis en sommeil (`cmd notification snooze`) avant la prise, réveillé après |
