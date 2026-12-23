# Analyse du lot P4-d : le site de documentation FR/EN

- **Carte du suivi :** d24. **Branche :** `p4d-site-documentation`. **Version :** pas de nouvelle version de l'intégration.
- **Sources du besoin :** `developpement/brief-P4-d.md` (fait foi), `developpement/brief-commun.md`, maquette `conception/maquettes/site/accueil.html`, analyses P4-b et P4-c.
- **Analyse du 23/12/2026.** Elle repose sur la lecture du dépôt, de l'essai jetable du 22/12/2026 et des documentations officielles (section 9). Aucune construction ni aucun test n'ont été lancés pour l'écrire.

---

## 1. Contexte

L'utilisateur a demandé le 08/12/2026 une documentation complète, facile à montrer, publiée sur GitHub, en français et en anglais. Les guides, captures, vidéos et modes opératoires existent. Il manque un site qui les réunit, avec une recherche et une page d'accueil. Trois lecteurs : celui qui installe, le parent au quotidien, le parent qui montre la tablette aux enfants.

### Décisions qui s'appliquent

L'utilisateur a répondu « Oui » le 23/12/2026 au lancement avec les choix proposés. **Q1 à Q6 du brief sont donc tranchées selon leur repli** ; ce ne sont plus des questions.

| # | Décision |
|---|---|
| Q1 | Adresse gratuite : `https://julienchafraix.github.io/kanban-familial/` |
| Q2 | Pages anglaises aux mêmes adresses que les françaises, sous `/en/` |
| Q3 | Français à la racine, lien « EN » toujours visible |
| Q4 | Vidéos copiées dans le site à la construction |
| Q5 | Journal des versions en français sur le site anglais, avec un avertissement |
| Q6 | Mise à jour à chaque fusion dans `main` |

Autres décisions du brief : Starlight 0.43.4 sur Astro 7.5.3, versions exactes ; `docs/` reste la seule source ; aucun service extérieur ; aucun vrai prénom.

**Cet accord ne couvre ni l'envoi de la branche, ni la PR, ni l'activation de GitHub Pages, ni la fusion.** Chacun demande un nouvel accord de l'utilisateur.

---

## 2. Périmètre

### Dans le lot

- Le projet `developpement/site/` : préparation, configuration, accueil, page des vidéos, contrôle du site construit, tests.
- Le workflow `.github/workflows/site.yml`, dont le job de déploiement reste inactif.
- Une exception précise dans `developpement/tests/test_workflows.py` (4.8).
- La documentation : `developpement/README.md` et un paragraphe dans `developpement/brief-commun.md`.

### Hors du lot

| Sujet | Renvoi |
|---|---|
| Activer Pages, créer la variable `SITE_EN_LIGNE`, premier déploiement | L'utilisateur, après la fusion |
| Lien vers le site dans `README.md` et sur la page du dépôt | Après la mise en ligne |
| Nom de domaine, adresses anglaises traduites, journal en anglais, plusieurs versions du site | Écartés (Q1, Q2, Q5, Q6) |
| Refaire des vidéos ou des captures, dont des captures anglaises du guide | Lots P4-b et P4-c, à la demande |
| Optimisation des images, mesure d'audience, commentaires | Non demandés |

---

## 3. Critères d'acceptation

**Contenu**

- **CA1 · Pages.** Le site construit contient les 28 pages de la section 4.2 dans chaque langue, aux mêmes adresses sous `/en/`, plus `404.html`. Seule `/en/versions/` est un repli en français, avec l'avertissement de Starlight. Toute autre page anglaise manquante fait échouer le contrôle.
- **CA2 · Une seule source.** Aucune page, image ou vidéo copiée de `docs/` ou de `CHANGELOG.md` n'est suivie par git. `docs/` n'est pas modifié. Préparer deux fois de suite donne le même résultat, sans reste d'une préparation précédente.
- **CA3 · Découpage.** Le guide est coupé par titre de niveau 2. Un `#` dans un bloc de code n'est jamais un titre. Le sommaire et les liens d'une langue à l'autre disparaissent. L'avertissement anglais sur les captures en français est gardé, en tête de `/en/decouvrir/`.
- **CA4 · Liens.** Un lien vers une page du site reste dans le site et dans la même langue ; un lien vers un autre fichier du dépôt mène à GitHub. Un lien, une image ou une ancre introuvable arrête la construction, avec le fichier et la cible dans le message. Les liens vers la section 10 du guide mènent à `/assistants/`. Les renvois écrits « section 8.4 » du guide deviennent des liens.
- **CA5 · Accueil.** L'accueil reprend la maquette, dans l'ordre : phrase, « Installer » et « Voir la vidéo », tablette et téléphone, « Par où commencer ? » (3 colonnes de 3 liens), 4 clips, vie privée, prérequis, pied de page. Il existe en français et en anglais.
- **CA6 · Vidéos.** `/videos/` montre, par langue, la présentation, l'accroche, les 8 clips et les 14 modes opératoires, avec titre et durée. Dans ces pages comme dans les guides, une vidéo est lue sur place : commandes, affiche, `preload="none"`, aucune lecture automatique. Les vidéos des modes ont leurs sous-titres VTT.
- **CA7 · Vidéos absentes sur le poste.** Sans les MP4, la construction réussit. Chaque vidéo devient son affiche, avec un lien « Télécharger la vidéo » vers la release. En CI, une vidéo ou un VTT manquant fait échouer la construction.

**Usage**

- **CA8 · Langue.** Le lien « EN » (ou « FR ») est visible sans ouvrir de menu, à 375 px comme au bureau, et mène à la même page dans l'autre langue.
- **CA9 · Recherche.** Une recherche trouve des pages françaises sur le site français, et anglaises sur le site anglais.
- **CA10 · Accessibilité.** Tout s'atteint au clavier avec un focus visible. Chaque image a un texte de remplacement (vide si elle est décorative). Les contrastes atteignent 4,5:1 pour le texte dans les deux thèmes. À 375 px, aucune page ne défile horizontalement.
- **CA11 · Rien d'extérieur.** Aucune page ne charge de ressource d'un autre site et aucun cookie n'est posé. Aucun vrai prénom ni donnée de la maison.

**Construction et mise en ligne**

- **CA12 · Contrôle en CI.** `site.yml` construit et contrôle le site sur chaque PR qui touche une de ses sources (4.7). Il échoue si une page, un lien interne, une ancre ou une vidéo manque, ou si le site dépasse 300 Mo.
- **CA13 · Déploiement gardé.** Le job de déploiement ne tourne que sur `main`, hors PR, et si `SITE_EN_LIGNE` vaut `oui`. Il a seulement `pages: write` et `id-token: write`. Toutes les actions sont épinglées à un SHA. Sans la variable, le workflow reste vert.
- **CA14 · Versions figées.** `package.json` ne contient que des versions exactes, et `package-lock.json` est commité.
- **CA15 · Existant.** Les tests des guides, des vidéos et des modes opératoires passent sans changement. Le seul test existant modifié est la règle des droits de `test_workflows.py`.
- **CA16 · Documentation.** `developpement/README.md` explique comment construire le site, avec et sans vidéos, et décrit le workflow. `brief-commun.md` résume les décisions. `README.md` n'est pas modifié.

---

## 4. Plan technique

### 4.1 Fichiers

```
developpement/site/
  package.json, package-lock.json, .nvmrc (26), .gitignore
  astro.config.mjs
  plan.mjs               pages, adresses, titres, menu (une seule liste)
  preparer.mjs           lit les sources, écrit les pages (entrées et sorties)
  preparation.mjs        fonctions pures : découper, réécrire, convertir
  telecharger.mjs        télécharge les MP4 et VTT des releases
  controler.mjs          contrôle dist/
  src/content.config.ts
  src/composants/Entete.astro       remplace Header
  src/composants/Accueil.astro      remplace Hero
  src/composants/textes-accueil.mjs textes FR et EN
  src/styles/site.css
  test/preparation.test.mjs, test/controler.test.mjs
  e2e/site.spec.ts, playwright.config.ts
  -- générés, ignorés par git --
  src/content/docs/   public/   videos-liste.json   dist/
.github/workflows/site.yml
```

Tout est en Node : ni Python ni Pillow à installer. Dépendances : `astro` 7.5.3, `@astrojs/starlight` 0.43.4, `sharp` et `github-slugger` (versions exactes de l'essai), et `@playwright/test` 1.65.1 en développement, comme l'e2e.

Commandes : `npm run preparer`, `npm run videos`, `npm run build` (préparer, construire, contrôler), `npm run dev`, `npm test`, `npm run e2e`.

### 4.2 `plan.mjs` : la liste des pages

| Adresse | Source FR / EN |
|---|---|
| `/` | page générée, sans texte ; contenu dans `Accueil.astro` |
| `/decouvrir/`, `/installer/`, `/premiers-pas/` | guide, sections 1, 2, 3 |
| `/guide/quotidien/`, `/guide/enfants/`, `/guide/recurrentes/`, `/guide/carte-murale/`, `/guide/home-assistant/` | guide, sections 4 à 8 |
| `/pas-a-pas/` et 14 pages `/pas-a-pas/<id>/` | `docs/modes-operatoires/<l>/README.md` et `<id>.md` |
| `/videos/` | générée (4.5) |
| `/assistants/` | `assistants.md` / `assistants-en.md` |
| `/depannage/` | guide, section 9 |
| `/versions/` | `CHANGELOG.md` / repli |

Soit 28 pages par langue. Les pages des modes sont lues dans le dossier : un mode ajouté plus tard entre seul dans le site. La même liste sert à la préparation, au menu de Starlight et au contrôle.

`docs/modes-operatoires/README.md`, l'accueil bilingue pour GitHub, n'est pas publié : ses liens entrants mènent à `/pas-a-pas/`.

### 4.3 `preparer.mjs` et `preparation.mjs` : la préparation

L'essai (`prep.mjs`) sert de point de départ. À reprendre : `github-slugger`, l'oubli des blocs de code, la copie des seuls fichiers cités. À changer : les erreurs y sont seulement écrites dans le journal.

Étapes :

1. **Vider** `src/content/docs/` et `public/medias/` (mais pas `public/videos/`).
2. **Découper** le guide aux titres de niveau 2, hors blocs ```` ``` ```` et `~~~`. La préparation échoue si elle ne trouve pas exactement les sections 1 à 10.
3. **Titrer.** Le titre de la page est celui de la section, sans son numéro. Les titres de niveau 3 gardent le leur (« 4.2 »), car le guide y renvoie.
4. **Nettoyer** : commentaires HTML, titre de niveau 1, sommaire, lien vers l'autre langue. Dans les assistants, retirer aussi le renvoi de tête vers la section 10, qui reviendrait sur la même page. En anglais, reporter l'avertissement sur les captures en tête de `/en/decouvrir/`. Chaque motif retiré est **obligatoire** : s'il n'est plus trouvé, la préparation échoue au lieu de publier un reste.
5. **Réécrire les liens**, hors code :
   - fichier et ancre du site : adresse avec `/kanban-familial`, dans la même langue ;
   - ancre d'un titre de niveau 2 du guide : adresse de sa page ; section 10 : `/assistants/` ;
   - autre fichier du dépôt : `https://github.com/…/blob/main/…`, après contrôle du fichier et de l'ancre ;
   - « section N » ou « section N.M » dans le guide : lien, sauf dans du code ou un lien existant. Dans `assistants*.md`, ces renvois visent la page elle-même et restent du texte.
6. **Copier** dans `public/medias/` les images et PDF cités, dont les 4 captures de `frontend/captures/P3-g/`, et les images de l'accueil, les avatars et l'icône.
7. **Convertir les vidéos** (4.5).
8. **Refuser une image extérieure.** Seule exception connue : le badge `my.home-assistant.io` de la section 2, remplacé par un lien texte avec la même cible. Le guide n'est pas modifié.
9. **Écrire l'en-tête** : `title`, `description`, `editUrl` vers le vrai fichier source, et `tableOfContents` limité au niveau 2 pour `/versions/`, où « Nouveautés » se répète.

Toutes les erreurs sont réunies, puis affichées ensemble avant l'arrêt.

« Désinstallation » : la section 9 du guide anglais dit déjà « (in French) » et résume déjà l'opération en anglais. Il n'y a rien à ajouter.

### 4.4 Configuration, en-tête et accueil

**`astro.config.mjs`** : `site` `https://julienchafraix.github.io`, `base` `/kanban-familial`, `defaultLocale: 'root'`, langues `root` (fr) et `en`, `title` par langue, menu tiré de `plan.mjs`, favicon, logo, `customCss`, et `components: { Header, Hero }`. Menu : Commencer (Découvrir, Installer, Premiers pas), Le guide (5 pages), Pas à pas (parents, enfants), Vidéos, Assistants IA, Dépannage, Journal.

**`Entete.astro`.** Par défaut, Starlight 0.43.4 cache le choix de langue et le thème sur téléphone, dans un menu que l'accueil n'a pas. On remplace donc `Header` : marque, `Search` et `ThemeSelect` de Starlight, un simple lien « EN » ou « FR » (`lang`, `hreflang`, nom accessible complet) et GitHub, masqué sous 600 px comme dans la maquette.

**`Accueil.astro`.** La préparation écrit un accueil par langue, avec `template: splash` et `hero`, sans contenu. Starlight affiche alors le composant `Hero`, que l'on remplace par tout l'accueil. Le composant rend le `Hero` d'origine sur toute autre page, en particulier la 404, dont les données peuvent aussi contenir un `hero` (à vérifier au premier essai).

- Les textes FR et EN sont côte à côte dans `textes-accueil.mjs`, avec les mêmes clés. Glossaire de `brief-P3-f.md` : *task*, *kids mode*, *helping hand*, *wish*, *wall card*.
- Les liens passent par la même fonction que les guides : une ancre renommée arrête la construction. « Ce qui part, ce qui ne part jamais » mène à la section 8 des assistants.
- « Voir la vidéo (2 min) » mène à la présentation, en tête de `/videos/`.
- Les clips de l'accueil sont `vues`, `tablette`, `envies` et `taches-recurrentes`.
- Les images sont `01-02-tablette-carte.webp` et `01-03-telephone-mes-taches.webp`. L'accueil anglais utilise les mêmes, avec la mention que les captures montrent l'interface française, comme le guide. Les captures anglaises de P3-f ont été regardées puis écartées : haut coupé et pictogrammes absents.

**404.** GitHub Pages sert un seul fichier pour tout le site. La préparation écrit un `404.md` bilingue, avec un lien vers chaque accueil.

**`site.css`** reprend les couleurs claires et sombres de la maquette dans les variables de Starlight, la police du système et le focus jaune. Un tableau large défile dans son propre cadre.

### 4.5 Les vidéos

**La liste vient des liens de `docs/` et de `README.md`.** Chacun porte déjà le titre, la durée, l'affiche, l'adresse et le tag. Les tests existants (`test_video_docs.py`, `test_modes_docs.py`) vérifient que ces liens correspondent à `montage.toml`, à `modes.toml` et à `etapes.py`. Relire ces fichiers depuis le site ferait une seconde copie de la même règle, et `sequences.py` demanderait Pillow. Le README fournit la présentation et l'accroche.

La préparation écrit `videos-liste.json` :

```json
{ "fichier": "clip-vues-fr.mp4", "tag": "v1.8.2", "langue": "fr", "groupe": "clip",
  "titre": "Le tableau et les vues", "duree": "39 s",
  "affiche": "medias/…/vues-fr.webp", "vtt": null, "page": "/guide/quotidien/" }
```

Contrôles sur cette liste : même nombre et mêmes noms dans les deux langues, un VTT pour chaque mode, une affiche pour chaque vidéo. Aujourd'hui : 24 MP4 par langue, soit 48 MP4 et 28 VTT.

**Affiches.** Celles des clips et des modes existent. La présentation et l'accroche n'en ont pas : on prend `01-01-vue-globale.webp` et `01-02-tablette-carte.webp`.

**Avec le MP4**, le lien devient :

```html
<video controls preload="none" playsinline poster="…" aria-label="Vidéo (39 s) : le tableau et les vues">
  <source src="/kanban-familial/videos/v1.8.2/clip-vues-fr.mp4" type="video/mp4">
  <!-- modes seulement -->
  <track kind="captions" srclang="fr" label="Français" src="…vtt">
</video>
```

Les sous-titres ne sont pas activés d'office, car le texte est déjà incrusté dans l'image. La ligne « Sous-titres (WebVTT) » des modes reste et pointe vers le fichier du site. Les affiches portent déjà un rond « lecture », qui s'ajoute au bouton du navigateur : à regarder sur les captures.

**`telecharger.mjs`** lit la liste, regroupe les fichiers par tag et lance `gh release download <tag> --repo JulienChafraix/kanban-familial -p <fichier> … -D public/videos/<tag> --clobber`. Les arguments sont passés en tableau, sans shell. Les noms et tags sont contrôlés par un motif strict. Seuls les fichiers absents sont demandés. En fin de course, il échoue si un fichier manque ou est vide.

**Un dossier par tag**, car une vidéo refaite garde son nom : l'ancienne ne peut pas passer pour la nouvelle. Les dossiers et fichiers qui ne sont plus dans la liste sont supprimés.

### 4.6 Sur le poste, sans les vidéos

| Situation | Résultat |
|---|---|
| `npm run build` sans vidéos | Réussit. Affiche et lien « Télécharger la vidéo » vers la release, et un avertissement : « N vidéos absentes ; `npm run videos` les télécharge » |
| `npm run videos`, puis `npm run build` | Lecteurs complets, comme en ligne. Demande `gh` connecté |
| Une partie seulement des vidéos | Chaque vidéo est traitée à part, selon sa présence |
| `VIDEOS=obligatoires` (posée par la CI) | Toute absence est une erreur |

Une release injoignable ne bloque donc jamais le travail sur les textes.

### 4.7 `controler.mjs` et `site.yml`

**`controler.mjs`** lit `dist/` :
- les pages de `plan.mjs`, dans les deux langues, et l'avis de repli sur `/en/versions/` seulement ;
- chaque `href`, `src`, `poster` et ancre interne (départ : `liens.mjs` de l'essai) ;
- chaque vidéo et VTT de la liste si `VIDEOS=obligatoires` ;
- aucune balise qui charge une adresse extérieure (`script`, `img`, `video`, `source`, `iframe`, feuille de style, police) ;
- la taille totale : échec au-delà de 300 Mo. On attend environ 110 Mo au plus ; la limite de Pages est de 1 Go.

**`site.yml`**

```yaml
on:
  pull_request: { paths: [...] }
  push: { branches: [main], paths: [...] }
  workflow_dispatch:
permissions:
  contents: read
```

Chemins : `docs/**`, `CHANGELOG.md`, `README.md`, `developpement/site/**`, `developpement/frontend/captures/P3-g/**`, `conception/maquettes/avatars/**`, `developpement/custom_components/kanban_familial/brand/**`, `.github/workflows/site.yml`. Le brief n'en cite que trois, mais le site lit aussi les autres.

- **Job `construire`** : checkout (`persist-credentials: false`), Node 26, `npm ci`, `npm test`, préparer, télécharger (`GH_TOKEN: ${{ github.token }}`), construire et contrôler avec `VIDEOS=obligatoires`, Playwright, puis `upload-pages-artifact`. Les captures de Playwright sont déposées à part.
- **Job `deployer`** : une seule étape, `deploy-pages`, sans checkout.

```yaml
  deployer:
    needs: construire
    if: github.event_name != 'pull_request' && github.ref == 'refs/heads/main' && vars.SITE_EN_LIGNE == 'oui'
    permissions: { pages: write, id-token: write }
    environment: { name: github-pages, url: "${{ steps.site.outputs.page_url }}" }
    concurrency: { group: pages, cancel-in-progress: false }
```

| Action | Version | SHA |
|---|---|---|
| `actions/checkout` | v5.1.0 | `fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09` (déjà utilisé) |
| `actions/setup-node` | v6.5.0 | `249970729cb0ef3589644e2896645e5dc5ba9c38` (déjà utilisé) |
| `actions/upload-artifact` | v6.0.0 | `b7c566a772e6b6bfb58ed0dc250532a479d7789f` (déjà utilisé) |
| `actions/upload-pages-artifact` | v5.0.1 | `184611a949513b20f61dfa428290541c8711cfdf` |
| `actions/deploy-pages` | v5.0.1 | `368f82528645a54fb793d4d04e342629a3f51346` |

Les deux derniers SHA ont été lus sur les pages de release : les confirmer avec `gh api` avant de les écrire.

### 4.8 Fichiers existants modifiés

- `developpement/tests/test_workflows.py` : la règle « aucun droit d'écrire sauf `release.yml/publier` » accepte aussi `site.yml/deployer`, avec exactement `{"pages": "write", "id-token": "write"}`.
- `developpement/README.md` : section « Le site », organisation des dossiers, et `developpement/site/` parmi les endroits permis pour les prénoms d'exemple. Éviter les tournures refusées par `test_docs_langue.py` (« en français seulement »).
- `developpement/brief-commun.md` : un paragraphe P4-d.
- `CLAUDE.md`, la conception et le suivi reviennent à la session de pilotage.

### 4.9 Ordre de réalisation

1. Projet, `plan.mjs`, `preparation.mjs` et ses tests.
2. `preparer.mjs`, configuration, première construction, `controler.mjs`.
3. En-tête, styles, accueil, 404.
4. Vidéos : conversion, page, téléchargement.
5. Playwright et captures à regarder.
6. `site.yml`, `test_workflows.py`, documentation.

---

## 5. Tests attendus

| Test | Vérifie | CA | Sur le poste |
|---|---|---|---|
| `preparation.test.mjs` : découpage | sections, `#` dans un bloc ```` ``` ```` et `~~~`, titres sans numéro, section manquante refusée | CA3 | oui |
| — : nettoyage | sommaire et liens de langue retirés, avertissement anglais gardé, motif absent refusé | CA3 | oui |
| — : liens | page, ancre, section 10, autre fichier, « section 8.4 », rien dans le code ; lien, ancre et image cassés refusés avec leur nom | CA4 | oui |
| — : vidéos | lecteur avec MP4, affiche et lien sans, erreur si obligatoires, VTT pour les modes, `preload="none"` sans `autoplay` | CA6, CA7 | oui |
| — : images extérieures | badge remplacé, toute autre image refusée | CA11 | oui |
| — : vraies sources | préparation de `docs/` sans erreur, deux fois, même résultat ; listes de vidéos égales en FR et EN | CA2, CA6 | oui |
| — : textes de l'accueil | mêmes clés FR et EN, toutes remplies | CA5 | oui |
| — : `package.json` | versions exactes seulement, verrou présent | CA14 | oui |
| `controler.test.mjs` | sur de petits sites factices : page manquante, repli inattendu, ancre cassée, ressource extérieure, vidéo absente, taille dépassée | CA1, CA12 | oui |
| `npm run build` | les mêmes contrôles sur le vrai site | CA1, CA4, CA12 | oui, sauf la présence des vidéos si elles ne sont pas téléchargées |
| `site.spec.ts` : accueil | blocs dans l'ordre, liens, FR et EN | CA5 | oui |
| — : langue | à 375 et 1280 px, lien visible, même page dans l'autre langue, aller et retour | CA8 | oui |
| — : recherche | un mot propre à chaque langue, résultats dans la bonne langue | CA9 | oui |
| — : thème et clavier | choix gardé au changement de page, parcours au clavier, focus visible, contrastes calculés de l'accueil et d'une page de guide | CA10 | oui |
| — : téléphone | aucune page de la liste ne dépasse 375 px | CA10 | oui |
| — : réseau | aucune requête hors du serveur local, aucun cookie | CA11 | oui |
| — : lecture | aucune requête MP4 avant le clic, puis la lecture avance ; le VTT d'un mode se charge | CA6 | si les vidéos sont téléchargées et Chrome installé ; sinon sauté, **jamais en CI** |
| `test_workflows.py` (étendu) | déclencheurs, chemins, condition, droits exacts et SHA de `site.yml` | CA12, CA13 | oui |
| Suite pytest complète | l'existant | CA15 | selon le poste ; en CI dans tous les cas |
| Relecture | documentation, `git status` propre après une construction | CA2, CA16 | oui |

**La lecture demande Google Chrome** (`channel: 'chrome'`). Les MP4 sont en H.264 et le Chromium de Playwright n'a pas tous les codecs de Chrome. L'image `ubuntu-24.04` de GitHub contient Chrome. Les autres tests utilisent Chromium.

**Playwright tourne sur `astro preview`, jamais sur `astro dev`** : la recherche n'existe que sur le site construit.

**Contrôle visuel** (développeur, puis relecteur) : accueil, page de guide, page des vidéos, mode opératoire, assistants et journal, au bureau et au téléphone, en clair et en sombre.

**Non vérifiable avant la mise en ligne** : le déploiement et l'adresse publique. Après l'activation, contrôler l'accueil, une page anglaise, une vidéo, la recherche et une adresse inconnue.

---

## 6. Risques

| # | Risque | Parade |
|---|---|---|
| R1 | Starlight est en 0.x : une mise à jour casse la construction ou un composant remplacé | Versions exactes, verrou, seulement deux composants remplacés, Playwright |
| R2 | Un guide change de forme et laisse un reste sur le site | Motifs obligatoires et 10 sections attendues : la PR échoue avec un message clair |
| R3 | Une PR de documentation échoue à cause d'une release injoignable | Relancer le job ; le travail sur le poste n'est pas bloqué |
| R4 | Une vidéo est citée avant d'être jointe à sa release | Échec voulu en CI. **Ordre à respecter : joindre d'abord, fusionner ensuite** |
| R5 | Le site suit `main` et peut précéder la version publiée | Accepté (Q6) ; le journal indique les versions |
| R6 | Bande passante de Pages, 100 Go par mois (limite souple) | `preload="none"` ; environ 92 Mo pour toutes les vidéos |
| R7 | Un lien oublie `/kanban-familial` et ne marche qu'en local | Même base en local et en ligne, contrôle de `dist/` |
| R8 | Une adresse du site change plus tard | Adresses fixées dans `plan.mjs`, sans lien avec les titres |
| R9 | `site.yml` ne peut pas être lancé à la main avant d'être sur `main` | La PR le lance déjà |
| R10 | `SITE_EN_LIGNE` créée avant l'activation de Pages : `main` au rouge | Ordre écrit dans `developpement/README.md` |

---

## 7. Écarts et contradictions du brief

| # | Le brief dit | Constat | Retenu |
|---|---|---|---|
| E1 | Droits `pages: write` et `id-token: write` | `test_workflows.py` refuse tout droit d'écrire hors `release.yml/publier` | Exception exacte. Les tests des guides, vidéos et modes restent inchangés, comme demandé |
| E2 | CI sur `docs/`, `CHANGELOG.md`, `developpement/site/` | Le site lit aussi le README, 4 captures, les avatars et l'icône | Chemins élargis (4.7) |
| E3 | Vidéos tirées de `montage.toml`, tags d'`etapes.py` | `montage.toml` n'a ni les titres ni les modes. Les liens des documents ont tout, et les tests existants les comparent à ces fichiers | Liste tirée des documents (4.5) |
| E4 | Aucun service extérieur | Le guide affiche un badge de `my.home-assistant.io` | Lien texte sur le site, guide inchangé |
| E5 | « EN » toujours visible | Starlight le cache sur téléphone | `Header` remplacé |
| E6 | Signaler ou traduire « Désinstallation » | Déjà signalé et résumé dans le guide anglais | Rien à faire |
| E7 | Rien sur la page d'erreur | GitHub Pages n'en sert qu'une pour les deux langues | `404.md` bilingue |

---

## 8. Points ouverts

**Aucune question bloquante.** Hypothèses retenues, à signaler dans la PR :

- **H1 · Captures de l'accueil anglais.** Les captures françaises avec une mention, en attendant des captures anglaises propres.
- **H2 · Affiches de la présentation et de l'accroche.** Deux captures existantes du guide.
- **H3 · Valeur de la variable.** `SITE_EN_LIGNE` = `oui` ; toute autre valeur, ou son absence, laisse le site hors ligne.
- **H4 · Seuil de taille.** 300 Mo, pour être averti bien avant la limite.
- **H5 · Renvois « section 8.4 ».** Changés en liens sur le site seulement, sans changer le texte.

---

## 9. Sources

- Starlight, configuration — https://starlight.astro.build/reference/configuration/
- Starlight, en-tête des pages (`template`, `hero`, `tableOfContents`) — https://starlight.astro.build/reference/frontmatter/
- Starlight, langues et repli — https://starlight.astro.build/guides/i18n/
- Starlight, recherche — https://starlight.astro.build/guides/site-search/
- Starlight, remplacer un composant — https://starlight.astro.build/guides/overriding-components/ et https://starlight.astro.build/reference/overrides/
- Starlight 0.43.4, code de `Header.astro` et `Page.astro` — https://unpkg.com/@astrojs/starlight@0.43.4/components/
- Pagefind, un index par langue — https://pagefind.app/docs/multilingual/
- Astro, déployer sur GitHub Pages — https://docs.astro.build/en/guides/deploy/github/
- GitHub Pages, limites — https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- GitHub Pages, publier par un workflow — https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- GitHub Actions, contexte `vars` — https://docs.github.com/en/actions/reference/workflows-and-actions/contexts
- `actions/deploy-pages` — https://github.com/actions/deploy-pages ; `actions/upload-pages-artifact` — https://github.com/actions/upload-pages-artifact
- `gh release download` — https://cli.github.com/manual/gh_release_download
- Playwright, codecs et `channel` — https://playwright.dev/docs/browsers
- Image `ubuntu-24.04` des runners — https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2404-Readme.md
