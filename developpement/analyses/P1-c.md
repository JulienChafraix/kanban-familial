# Analyse du lot P1-c : le panneau Kanban et les vues

Lot P1-c du Kanban familial. Il couvre les cartes **d04** (panneau : colonnes, cartes, glisser-déposer) et **d05** (vues globale, par projet, par personne ou par groupe) du suivi.
Analyse rédigée le 28/11/2026 sur la branche `p1c-panneau-vues`, tirée de `main` à 7bf7247 (P1-a et P1-b fusionnés).

**Version cible unique : HA 2026.11.3.** Les tests Python tournent sous Python 3.14 avec `pytest-homeassistant==2026.11.3`. Le frontend se construit avec Node 26 et npm 11.

**Sources lues :**
- `developpement/brief-commun.md`, y compris le résumé des échanges ;
- `developpement/brief-P1-c.md` ;
- `CLAUDE.md`, `README.md`, `developpement/README.md` ;
- `developpement/analyses/P1-a.md` et `P1-b.md` ;
- le code de l'intégration (`__init__.py`, `const.py`, `models.py`, `manager.py`, `droits.py`, `websocket.py`, `manifest.json`), les tests (`conftest.py`, `common.py`, `test_donnees_neutres.py`, `test_init.py`) et `.github/workflows/ci.yml` ;
- dans `conception/conception.html`, les sections 2 (Process), 5 (Architecture), 6 (Données), 7 (Vues), 8 (Droits) et 11 (Questions ouvertes, notes « Tranché le… ») ;
- les maquettes `VueGlobale`, `VueProjet`, `VuePersonne`, `Mobile`, `Main` et `Tablette` (`conception/maquettes/project/*.dc.html`) ;
- dans le paquet installé `developpement/.venv/Lib/site-packages/homeassistant/` : `components/panel_custom/__init__.py`, `components/frontend/__init__.py` et `storage.py`, `components/http/server.py` et `static.py`, ainsi que `setup.py` ; le plugin `pytest_homeassistant/plugins.py` ;
- la documentation officielle et les sources citées en section 16.

---

## 1. Contexte

C'est le premier lot d'interface. Il pose la chaîne de construction du frontend et le panneau « Kanban » de la barre latérale. Le panneau affiche le tableau avec trois vues et se met à jour en temps réel. Il permet de déplacer les tickets au doigt comme à la souris. Il ne fait qu'appeler l'API WebSocket livrée en P1-b, et le principe reste le même : **le panneau masque, l'intégration refuse.**

| Décision qui s'applique | Source |
|---|---|
| Colonnes Idées, À faire, En cours, En attente (motif obligatoire, relance facultative), Fait ; les faits restent visibles 14 jours (réglable) | résumé des échanges ; conception, section 2 |
| Panneau en Lit avec les variables de thème de HA, clair et sombre | décisions du 27/11/2026 ; conception, section 5 |
| Écrans de référence : une tablette murale de 10 pouces allumée en permanence, et les téléphones par l'app Companion. Les deux comptent autant ; plusieurs écrans sont abonnés en même temps, avec des reconnexions fréquentes | décisions du 28/11/2026 |
| Vues globale, par projet, par personne ou par groupe, enregistrables ; à l'ouverture, « Mes tâches » | résumé des échanges ; conception, section 7 |
| Droits : un enfant déplace seulement ses tickets, prend un ticket de son groupe et rend celui qu'il a pris s'il est encore à faire. Un parent fait tout. Limite d'en-cours de 3 pour les enfants seulement | décisions du 28/11/2026 ; conception, section 8 ; P1-b, section 3 |
| Tablette = écran partagé : droits d'un enfant, actions au nom de l'enfant choisi (`au_nom_de`) ; sélecteur « Qui es-tu ? » ; retour à « personne » après un moment d'inactivité | décisions du 28/11/2026 ; conception, sections 7 et 8 ; maquette `Tablette` |
| Les vrais prénoms ne vont jamais dans le dépôt ; Claire, Marc, Léa, Tom et Inès sont les prénoms d'exemple | décisions du 28/11/2026 |
| Picto par ticket : décidé, mais **le champ n'existe pas** dans le modèle (`models.py`, classe `Ticket`). Le brief demande alors de l'ignorer. | conception, section 6 ; brief P1-c, « Questions bloquantes » |
| Dépôt public plus tard, sous licence MIT, installé par HACS en zip : le bundle doit être commité et l'intégration installable telle quelle | décisions du 28/11/2026 ; brief P1-c |

---

## 2. Périmètre

### 2.1 Dans le lot

1. **Chaîne frontend** dans `developpement/frontend/` : TypeScript, Lit 3, Vite, Vitest et ESLint. Le bundle, un module ES unique, est commité dans `custom_components/kanban_familial/frontend/`.
2. **Côté Python :** le service des fichiers statiques, avec un paramètre de version dans l'URL, et l'enregistrement du panneau « Kanban ». Le panneau n'est pas réservé aux administrateurs.
3. **Le panneau :**
   - les cinq colonnes ;
   - les cartes de ticket ;
   - l'aperçu en lecture ;
   - le glisser-déposer à la souris et au doigt, avec le dialogue du motif d'attente ;
   - les actions en un geste : « Je m'en occupe » ou « C'est moi ! », « Je le rends » ou « Pas moi », Valider et Écarter une idée, et les boutons « Go » et « Fini » sur téléphone ;
   - l'annulation d'un déplacement refusé par le serveur ;
   - l'indicateur de connexion et la reconnexion.
4. **Les droits côté interface**, calculés à partir de `moi` (P1-b).
5. **L'écran partagé** : sélecteur « Qui es-tu ? », envoi de `au_nom_de`, délai d'inactivité. Le lot est seulement fonctionnel, sans l'habillage enfants.
6. **Les vues :**
   - globale (filtres, regroupement, recherche) ;
   - par projet (avancement, couloirs par personne) ;
   - par personne ou par groupe (tickets « à prendre », couloirs, badge d'en-cours) ;
   - « Mes tâches » au démarrage ;
   - vues enregistrées et épinglées ;
   - masquage des faits de plus de N jours.
7. **La page de démonstration** du panneau, avec des données d'exemple et un faux serveur, et les captures d'écran pour la PR.
8. **Tests** frontend et Python, et un nouveau job `frontend` dans la CI.

### 2.2 Hors lot

| Élément | Lot |
|---|---|
| Fiche d'édition, création de ticket (« Nouveau ticket », « + Proposer une idée »), modification d'un motif d'attente, écran Paramètres, rendu markdown de la description | P1-d. Les boutons de la maquette qui y mènent **ne sont pas affichés** dans ce lot. |
| Déplacer un ticket d'un couloir à l'autre par glisser-déposer, c'est-à-dire changer son assigné ou son projet (`ticket/assigner` et `ticket/modifier`, réservés aux parents) | P1-d, par la fiche. Ici, le glisser-déposer reste dans le couloir d'origine (CL9). |
| Entités, actions, événements du bus, archivage automatique des faits | P2. Ici, les faits anciens sont seulement **masqués** côté client. |
| Mode enfants (habillage, grands avatars, colonnes « Je m'y mets »…), avatars kawaii, étoiles, envies | P3-b |
| Carte Lovelace de la tablette | P3-c. Elle partagera le préfixe `kf-` : voir R11. |
| Picto par ticket | Le champ n'existe pas dans le modèle : il est ignoré, comme le prévoit le brief. On affiche la pastille du projet. Il viendra avec le lot qui ajoutera le champ (P1-d ou P3-b). |
| Historique des tickets archivés | plus tard (brief) |
| Liens profonds (vue dans l'URL du panneau) | non demandés. La vue est un état interne ; à l'ouverture, on arrive sur « Mes tâches ». |
| Vues partagées par toute la famille | non retenues : les vues enregistrées sont propres à chaque compte HA (section 3.4, question Q3). |

---

## 3. Choix techniques argumentés

### 3.1 La chaîne frontend

| Sujet | Choix | Pourquoi |
|---|---|---|
| Langage, composants | **TypeScript** (strict) et **Lit 3**, en dépendance d'exécution unique | Le brief le propose, et Lit est la bibliothèque du frontend HA. **Correction :** Lit est sous licence **BSD-3-Clause**, pas MIT (`packages/lit/package.json`, champ `license` ; version 3.3.3 au 28/11/2026). Cette licence est compatible avec un dépôt MIT, à condition de reproduire l'avis de copyright dans la distribution. Voir `LICENCES-TIERS.txt`, plus bas. |
| Bundler | **Vite** en mode bibliothèque (`build.lib`, format `es`, un seul fichier) | Vitest dépend de toute façon de Vite : une seule chaîne et une seule configuration (`vite.config.ts`) pour la construction, les tests et le serveur de la page de démonstration. Rollup seul demanderait un second outil pour un résultat équivalent. Vite 8 (12/03/2026) construit avec Rolldown. Version **exacte** épinglée par `package-lock.json`, avec la dernière 8.x stable à l'installation. |
| Tests | **Vitest** avec l'environnement **jsdom** | Même configuration que la construction, et rapide. jsdom gère les éléments personnalisés et le Shadow DOM ; Lit y retombe sur des balises `<style>`, faute d'`adoptedStyleSheets`. `@web/test-runner` lance de vrais navigateurs, ce qui demande Playwright et le téléchargement des navigateurs, en local comme en CI : c'est trop lourd ici. Ce que jsdom ne rend pas (mise en page, toucher réel) est vérifié par les captures et classé « non vérifié » (section 14). |
| Lint | **ESLint** (configuration à plat) avec `typescript-eslint` et `eslint-plugin-lit`, plus `tsc --noEmit` | Le brief demande ESLint. Pas de Prettier : une dépendance de moins, et `.editorconfig` suffit. |
| Glisser-déposer | **Fait maison, avec les Pointer Events** ; pas de SortableJS | Voir 3.5. |
| Client WebSocket | **`hass.connection`**, fourni par HA au panneau ; aucune bibliothèque embarquée | HA passe l'objet `hass` au panneau, avec sa connexion `home-assistant-js-websocket` déjà authentifiée. Le panneau se type sur une interface minimale `Connexion` (section 4.3), qu'un faux client remplace facilement dans les tests. |
| Décorateurs | **Aucun** : `static properties` et champs `declare` | Cela évite toute dépendance au support des décorateurs par le transpileur (Oxc ou esbuild). Avec `useDefineForClassFields` (cible ES2022), un champ initialisé dans la classe masquerait l'accesseur réactif de Lit. Les propriétés réactives sont donc déclarées (`declare hass: Hass`) et initialisées dans le constructeur. |
| Cible | `es2022`, module ES, sans source map dans le bundle commité | Le frontend HA ne vise que des navigateurs récents (Companion et navigateur de la tablette). Une source map commitée alourdirait le dépôt ; `npm run build:dev` en produit une pour le débogage local, hors dépôt. |
| Polices | celles de HA (`font-family: inherit`), aucune police externe | Les maquettes utilisent Figtree et Bricolage par Google Fonts. Le panneau ne fait **aucune requête hors de la maison** (conception, section 5 : « pas de service cloud »). |

**Dépendances** (`developpement/frontend/package.json`, `"private": true`, `"type": "module"`, `"license": "MIT"`, `engines.node` `>=26 <27`, `.npmrc` avec `save-exact=true`).

| Paquet | Rôle | Licence | Embarqué dans le bundle |
|---|---|---|---|
| `lit` (avec `lit-html`, `lit-element`, `@lit/reactive-element`) | composants | BSD-3-Clause | **oui** |
| `vite` | construction, serveur de démo | MIT | non |
| `vitest` | tests | MIT | non |
| `jsdom` | DOM des tests | MIT | non |
| `typescript` | typage | Apache-2.0 | non |
| `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-lit`, `globals` | lint | MIT | non |

- Le développeur vérifie les licences au moment de l'installation (`npm view <paquet> license`) et les reporte dans `developpement/frontend/README.md`.
- Seul Lit est redistribué. Son avis BSD-3-Clause (texte complet, copyright Google LLC) est reproduit dans `custom_components/kanban_familial/frontend/LICENCES-TIERS.txt`, un fichier écrit à la main et commité à côté du bundle. Ainsi, l'obligation de la licence ne dépend pas de la conservation des commentaires `@license` par le minificateur.

### 3.2 L'enregistrement du panneau (vérifié dans HA 2026.11.3)

On utilise `panel_custom.async_register_panel`, dans `homeassistant/components/panel_custom/__init__.py`. C'est une coroutine qui appelle `frontend.async_register_built_in_panel(hass, component_name="custom", …, require_admin=require_admin)`. Ses paramètres sont `frontend_url_path`, `webcomponent_name`, `sidebar_title`, `sidebar_icon`, `js_url`, `module_url`, `embed_iframe` (défaut `False`), `trust_external`, `config`, `require_admin` (défaut `False`), `config_panel_domain` et `handle_safe_area`.

| Paramètre | Valeur |
|---|---|
| `frontend_url_path` | `kanban-familial` (URL `/kanban-familial`) |
| `webcomponent_name` | `kanban-familial-panel` |
| `sidebar_title` | `Kanban` (brief) |
| `sidebar_icon` | `mdi:view-column` |
| `module_url` | `/kanban_familial_static/kanban-familial-panel.js?v=<empreinte>` |
| `embed_iframe` | `False` : le panneau reçoit `hass` directement |
| `require_admin` | **`False`** : la tablette et les parents non administrateurs le voient |
| `config` | `{"version": "<empreinte>"}` (section 4.10) |

Ce que fait HA :
- `async_register_built_in_panel` lève `ValueError("Overwriting panel …")` si l'URL est déjà prise.
- `frontend.async_panel_exists` et `frontend.async_remove_panel(hass, url, *, warn_if_unknown=True)` existent.
- La commande `get_panels` ne masque un panneau aux non-administrateurs que si `require_admin` est vrai (`websocket_get_panels`).
- Depuis peu, un administrateur peut changer `require_admin` d'un panneau depuis l'interface (`frontend/update_panel`, `@require_admin`), voir R5.

Documentation : « Creating custom panels », sur contributors.home-assistant.io/frontend/custom-ui/panel/. Elle décrit les propriétés `hass`, `narrow`, `route` et `panel` (avec `panel.config`), puis `module_url`, `require_admin` et `embed_iframe`. Elle ajoute que le panneau « possède toute sa page, y compris un en-tête et un moyen d'ouvrir la barre latérale sur écran étroit ». HA écoute pour cela l'événement `hass-toggle-menu` (`src/layouts/home-assistant-main.ts` du frontend HA).

**Quand :**
- au chargement de l'entrée (`async_setup_entry`), après le chargement du gestionnaire. Si le panneau existe déjà, par exemple après un déchargement raté, il est retiré avant d'être réenregistré ;
- au déchargement (`async_unload_entry`), il est retiré dès le début, par `frontend.async_remove_panel(…, warn_if_unknown=False)`.

Le panneau n'existe donc que si l'intégration est chargée.

### 3.3 Les fichiers statiques et le cache (vérifié dans HA 2026.11.3)

On utilise `await hass.http.async_register_static_paths([StaticPathConfig(url_path, path, cache_headers=True)])` (`components/http/server.py`) :
- `StaticPathConfig` est une dataclass (`url_path`, `path`, `cache_headers=True`), exportée par `homeassistant.components.http` ;
- pour un dossier, HA crée une `CachingStaticResource` (`static.py`), qui ajoute `Cache-Control: public, max-age=2678400`, soit 31 jours ;
- billet officiel : « Making http path registration async safe with `async_register_static_paths` » (developers.home-assistant.io, 18/06/2024).

Les choix :
- **URL** : `/kanban_familial_static`, qui pointe vers le dossier `custom_components/kanban_familial/frontend/`.
- **Une seule fois par démarrage de HA**, dans `async_setup` et non par entrée : aiohttp ne permet pas de retirer une route, et enregistrer deux fois le même chemin échoue. `async_setup` n'est appelé qu'une fois par instance de HA, contrairement à `async_setup_entry`, rappelé à chaque rechargement.
- **Casser le cache :**
  - le paramètre `v` vaut les 12 premiers caractères hexadécimaux du **SHA-256 du bundle**, calculé dans un exécuteur à chaque `async_setup_entry` ;
  - on préfère une empreinte à la version du manifeste : elle change à chaque construction, même sans changement de version, et reste stable sinon ;
  - le serveur statique ignore la chaîne de requête, et la nouvelle URL force le navigateur et Companion à recharger.
- **Bundle absent** (développement sans construction) : un message d'erreur est journalisé (« Panneau introuvable : lancez `npm run build` dans developpement/frontend »). L'entrée se charge quand même, sans panneau, et l'API WebSocket reste utilisable.
- **Accès :** les fichiers statiques sont servis **sans authentification**, comme ceux des autres intégrations. Le bundle ne contient que du code, aucune donnée familiale (R14).

### 3.4 Les vues enregistrées : stockées par compte HA, côté serveur, sans toucher au Store

Le modèle de P1-a ne stocke pas de vues : ni classe ni clé `vues` dans `models.py`. Trois options :

| Option | Pour | Contre |
|---|---|---|
| A. Store de l'intégration et nouvelles commandes WebSocket | partagé ou par membre, sauvegardé | migration du Store en 1.3, commandes, droits et tests Python supplémentaires, pour un réglage d'affichage. Hors de l'esprit d'un lot d'interface. |
| B. `localStorage` | aucun code serveur | propre à chaque appareil et à chaque WebView. Perdu si Companion vide son cache ; ne suit pas un parent de son téléphone à son ordinateur. |
| **C. Stockage utilisateur du frontend HA** (`frontend/get_user_data` et `frontend/set_user_data`) | côté serveur, **par compte HA**, inclus dans les sauvegardes, accessible à tout utilisateur authentifié, **sans code Python ni migration** | API du frontend HA plutôt que contrat public d'intégration (R4) |

**Choix : C, avec un repli sur B.**
- Les commandes sont vérifiées dans `components/frontend/storage.py` (HA 2026.11.3) :
  - `frontend/set_user_data` prend `key` (str) et `value` (JSON) ;
  - `frontend/get_user_data` prend `key`, facultatif, et renvoie `{"value": …}` ;
  - les données sont stockées dans `.storage/frontend.user_data_<user_id>`, sans exigence d'administrateur.
- La clé est `kanban_familial_vues`, et la valeur `{"version": 1, "vues": [VueEnregistree, …]}` (section 5.6).
- Si la lecture échoue (commande inconnue ou erreur), le panneau utilise `localStorage` avec la même clé et le signale dans la console, sans gêner l'utilisateur.

### 3.5 Le glisser-déposer : fait maison, avec les Pointer Events

SortableJS (MIT) est écarté pour quatre raisons :
- **Shadow DOM :** chaque colonne vit dans la racine d'ombre d'un composant Lit. SortableJS s'appuie sur des écouteurs globaux et sur `document.elementFromPoint`, qui renvoie l'hôte et non l'élément visé. Les glisser-déposer d'une racine à l'autre demandent des contournements.
- **Lit :** SortableJS déplace lui-même les nœuds du DOM, ce qui casse la réconciliation de `repeat()`. Le frontend HA (`ha-sortable`) doit annuler ce déplacement puis laisser Lit redessiner.
- **Testabilité :** une logique maison se découpe en fonctions pures (machine d'états et calcul de la cible à partir de rectangles), testables sans navigateur.
- **Taille :** environ 300 à 400 lignes, contre une dépendance de 40 Ko.

Principes (détails en 4.7) :
- **souris** : le glissement démarre après 4 px de mouvement ;
- **doigt** : le glissement démarre après un **appui long de 300 ms** sans bouger de plus de 8 px. Un mouvement plus tôt est un défilement, laissé au navigateur. Une fois le glissement lancé, un écouteur `touchmove` non passif appelle `preventDefault()` pour bloquer le défilement du geste en cours ;
- la cible se calcule à partir des rectangles des zones de dépôt (colonnes, cellules de couloir, onglets sur téléphone), relevés au début du glissement : on n'utilise pas `elementFromPoint` ;
- Lit dessine l'emplacement de dépôt à partir de l'état : aucun nœud n'est déplacé à la main ;
- défilement automatique près des bords, annulation par Échap, alternative sans glisser (« Déplacer vers… » dans l'aperçu) pour le clavier et le téléphone.

Si l'essai sur un vrai appareil (non vérifié, section 14) montrait un défaut bloquant, SortableJS resterait le plan B, embarqué dans le bundle, avec `LICENCES-TIERS.txt` complété.

### 3.6 Les noms dans la démonstration et dans les tests frontend

Le test `tests/test_donnees_neutres.py` (CA20 de P1-a) interdit les cinq prénoms d'exemple dans `custom_components/` et `tests/`, pour les extensions `.py`, `.json`, `.yaml`, `.yml`, `.md`, `.txt`, `.js` et `.ts`. Or l'utilisateur a demandé le 28/11/2026 d'utiliser ces prénoms dans les tests et les exemples. P1-a et P1-b ont gardé le test, avec un jeu neutre.

**Choix :**
- **Code et tests frontend** (`frontend/src/`, `frontend/test/`) : le jeu neutre déjà en place côté Python, **Parent A**, **Parent B**, **Enfant 1** et **Enfant 2**. Le test est **étendu** à `frontend/src` et `frontend/test` (pas à `node_modules`), avec les mêmes extensions plus `.html` et `.css`. Le code frontend suit ainsi la même règle que le code Python.
- **Bundle :** il est dans `custom_components/kanban_familial/frontend/`, donc déjà contrôlé (`.js`). Il est construit depuis `src/` seul et ne contient aucune donnée de démonstration.
- **Page de démonstration** (`frontend/demo/`), **hors des dossiers contrôlés** : on y met les prénoms d'exemple de l'utilisateur, une famille d'exemple avec des parents (Claire, Marc) et des enfants (Léa, Inès), comme dans les maquettes. Les captures ressemblent ainsi aux maquettes validées. Ces prénoms sont fictifs (`Main.dc.html` : « avec des prénoms fictifs »).
- La contradiction entre le test et la décision du 28/11 est remontée à l'utilisateur (Q2), avec ce repli.

---

## 4. Architecture du frontend

### 4.1 Arborescence

```
developpement/frontend/
  package.json  package-lock.json  .npmrc  .nvmrc  tsconfig.json
  vite.config.ts            # construction (bibliothèque), tests (section test), serveur de démo
  eslint.config.js  .editorconfig  README.md
  src/
    kanban-familial-panel.ts   # point d'entrée : élément racine du panneau
    definir.ts                 # customElements.define protégé (pas de double définition)
    textes.ts                  # tous les libellés français (repris des maquettes)
    theme.ts                   # styles partagés (css`…`), variables HA et repli
    api/
      types.ts                 # Instantane, Ticket, Membre, Groupe, Projet, Reglages, Moi, Evenement…
      connexion.ts             # interface Connexion (sous-ensemble de hass.connection)
      client.ts                # ClientKanban : abonnement, reconnexion, commandes, au_nom_de
      erreurs.ts               # traduction code -> titre du message
    etat/
      tableau.ts               # EtatTableau : réducteurs purs (instantané, changements, résultats)
      droits.ts                # miroir des règles de P1-b, pour masquer et désactiver
      vues.ts                  # filtres, colonnes, couloirs, compteurs (fonctions pures)
      vues-enregistrees.ts     # lecture et écriture (user_data, repli localStorage)
      ordre.ts                 # calcul de `ordre` au dépôt
      ecran-partage.ts         # enfant choisi, délai d'inactivité (horloge injectable)
      deplacements.ts          # déplacements optimistes, annulation, file des commandes
      temps.ts                 # « maintenant » rafraîchi, dates locales, retard
    glisser/
      machine.ts               # machine d'états du glissement (pure)
      cible.ts                 # zone et index de dépôt à partir des rectangles (pur)
      controleur.ts            # branchement Pointer Events, défilement automatique (ReactiveController)
    composants/
      kf-entete.ts             # titre, onglets de vues, vues épinglées, menu Vues, indicateur
      kf-barre-filtres.ts      # projets, personnes, regrouper, recherche, compteur
      kf-tableau.ts            # grille des 5 colonnes ou couloirs
      kf-colonne.ts            # une colonne (ou une cellule de couloir)
      kf-carte.ts              # carte de ticket (et variante idée)
      kf-avatar.ts             # initiales, image, ou icône mdi
      kf-icone.ts              # <ha-icon> si défini, sinon repli
      kf-apercu.ts             # aperçu en lecture (dialogue)
      kf-dialogue-attente.ts   # motif obligatoire, relance facultative
      kf-confirmation.ts       # « Écarter cette idée ? »
      kf-a-valider.ts          # bloc « À valider » (idées), pour les parents
      kf-a-prendre.ts          # bloc « À prendre par le groupe X »
      kf-vue-projet.ts         # onglets projets, en-tête du projet, avancement
      kf-vue-personne.ts       # sélecteur Afficher, blocs à prendre, couloirs
      kf-mobile.ts             # disposition téléphone : onglets de colonnes
      kf-qui-es-tu.ts          # sélecteur de l'écran partagé
      kf-notifications.ts      # messages (refus, erreurs), aria-live
  test/
    outils/fausse-connexion.ts   # faux hass.connection pilotable
    outils/donnees.ts            # instantanés neutres (Parent A, Enfant 1…)
    *.test.ts
  demo/
    index.html  demo.ts  faux-serveur.ts  donnees-demo.ts
  captures/P1-c/*.png
developpement/custom_components/kanban_familial/frontend/
  kanban-familial-panel.js     # bundle construit et commité
  LICENCES-TIERS.txt
```

Préfixe des éléments : `kanban-familial-panel` pour la racine, `kf-` pour les autres. Chaque définition passe par `definir(nom, classe)`, qui ne fait rien si le nom existe déjà. Cela évite l'exception `NotSupportedError` quand HA réimporte le module après une mise à jour (4.10).

### 4.2 L'élément racine `kanban-familial-panel`

Propriétés reçues de HA (« Creating custom panels ») : `hass`, `narrow`, `route` et `panel`.
- **`hass` est réaffecté à chaque changement d'état de HA**, soit plusieurs fois par seconde dans une maison équipée. Le panneau **ne redessine pas** à chaque affectation. Il ne lit `hass.connection` qu'à la première affectation, ou si l'objet connexion change, et `hass.user` pour l'affichage. Le setter de `hass` n'est donc pas une propriété réactive : c'est un accesseur maison qui ne déclenche aucune mise à jour.
- `narrow` et la largeur du conteneur (un `ResizeObserver`, en dessous de 700 px) choisissent la disposition téléphone.
- `panel.config.version` sert à détecter une nouvelle version (4.10).
- `connectedCallback` démarre le client et `disconnectedCallback` l'arrête : désabonnement, minuteries coupées. HA peut garder l'élément en mémoire et le rattacher plus tard ; on se réabonne alors et on reçoit un instantané neuf.
- Sur écran étroit, l'en-tête montre un bouton « Menu de Home Assistant » qui émet `new Event("hass-toggle-menu", {bubbles: true, composed: true})`.

### 4.3 Le client WebSocket (`api/client.ts`)

```ts
interface Connexion {                       // sous-ensemble de home-assistant-js-websocket
  subscribeMessage<T>(cb: (m: T) => void, msg: object,
                      opts?: { resubscribe?: boolean }): Promise<() => Promise<void>>;
  sendMessagePromise<T>(msg: object): Promise<T>;
  addEventListener(ev: "ready" | "disconnected" | "reconnect-error", cb: () => void): void;
  removeEventListener(ev: "ready" | "disconnected" | "reconnect-error", cb: () => void): void;
}
```

D'après `lib/connection.ts` de `home-assistant-js-websocket` :
- `subscribeMessage` se réabonne de lui-même après une reconnexion, sauf avec `resubscribe: false` ;
- les événements sont `ready`, `disconnected` et `reconnect-error` ;
- une commande en cours lors d'une coupure est rejetée avec le code `ERR_CONNECTION_LOST` (3) ;
- une erreur du serveur rejette la promesse avec `{code, message}`.

**Choix : `resubscribe: false`, et un réabonnement géré par le client.** Le réabonnement automatique renvoie le message, mais l'intégration peut répondre `not_loaded` pendant un redémarrage de HA. Le client doit alors réessayer avec un délai croissant : il garde donc la main sur ce cycle, qu'on teste avec le faux client.

États du client : `arrete`, `connexion`, `abonne`, `deconnecte`, `indisponible`.

1. `demarrer()` : `subscribeMessage(recevoir, {type: "kanban_familial/subscribe"}, {resubscribe: false})`. Le résultat vide arrive, puis l'événement `instantane`, qui fait passer à `abonne`.
2. `recevoir(evt)` :
   - `instantane` **remplace** tout l'état, y compris `moi`, et vide les pierres tombales (4.4) ;
   - `changements` est appliqué par le réducteur ;
   - `fin` (déchargement de l'entrée) fait passer à `indisponible` et lance le réabonnement avec délai.
3. `disconnected` fait passer à `deconnecte`. On oublie la fonction de désabonnement, sans l'appeler : l'identifiant ne vaut plus rien sur la nouvelle socket. Les déplacements en attente seront rejetés par la bibliothèque, puis annulés (4.8).
4. `ready` : nouvel abonnement.
5. Échec d'un abonnement (`not_loaded`, perte de connexion) : on réessaie après 1, 2, 5, 10, puis 30 s au plus, tant que le panneau est attaché. L'état `indisponible` affiche « Le Kanban familial n'est pas chargé dans Home Assistant. »
6. `reconnect-error` (authentification invalide) : message « Session expirée : rechargez la page. », sans nouvel essai.
7. Commandes : `deplacer`, `prendre`, `rendre`, `valider`, `ecarter` et `tableau`. Chacune ajoute `au_nom_de` quand l'écran partagé a un enfant choisi (4.6). Elles renvoient le ticket de la réponse (`{"ticket": …}`), qui est appliqué au réducteur.
8. Après un changement de la collection `membre`, le client relit `kanban_familial/tableau` **pour ne garder que `moi`** : une liaison peut avoir changé. Le reste de la réponse est ignoré, pour ne pas mélanger un instantané avec le flux d'événements.

### 4.4 L'état (`etat/tableau.ts`)

`EtatTableau` : `moi`, `reglages`, `membres` (Map), `groupes` (Map, avec les `membres` calculés), `projets` (Map, archivés compris), `tickets` (Map), `pierresTombales: Map<id, version>` et `protocole`. Un `ReactiveController` notifie les composants à chaque changement.

Réducteurs purs :

| Entrée | Effet |
|---|---|
| `instantane` | remplacement complet ; `pierresTombales` vidé |
| ticket `cree`, `modifie` ou `desarchive` | ajout ou remplacement **si `version` est plus grande** que la version connue (ou ticket inconnu), et si aucune pierre tombale de version supérieure ou égale n'existe |
| ticket `archive` | retrait ; pierre tombale = `objet.version` |
| ticket `supprime` (`objet` nul) | retrait ; pierre tombale = `+∞` |
| `membre`, `groupe` ou `projet` (`cree`, `modifie`, `supprime`) | ajout, remplacement ou retrait, dans l'ordre des événements, qui n'ont pas de version |
| `reglages` (`modifie`) | remplacement |
| résultat d'une commande (`{"ticket"}`) | même règle que `modifie` |

Les pierres tombales empêchent un résultat tardif de faire réapparaître un ticket archivé ou supprimé entre-temps : un abonné peut recevoir l'événement avant que l'auteur reçoive sa réponse (P1-b, R6).

Ordre d'affichage dans une colonne : `ordre` croissant, puis `cree_le`, puis `id` (P1-b, S3).

### 4.5 Les droits côté interface (`etat/droits.ts`)

L'**acteur effectif** se calcule à partir de `moi` et de l'écran partagé :
- `moi.profil` vaut `parent`, `enfant` ou `lecteur` : l'acteur est ce profil, avec `moi.membre_id` ;
- `moi.profil` vaut `ecran` : sans enfant choisi, l'acteur est l'écran (lecture seule dans ce lot). Avec un enfant choisi, l'acteur est `enfant`, avec l'id de cet enfant et `ecranPartage = true`.

Fonctions pures, calquées sur P1-b (sections 3.3 à 3.5) :

| Fonction | Vrai si |
|---|---|
| `peutDeplacer(a, t, vers)` | parent : toujours (y compris depuis ou vers `idee`). Enfant : `a.membre ∈ t.assignes`, `t.statut ≠ idee`, `vers ≠ idee`. Sinon faux. |
| `limiteAtteinte(a, t, vers, etat)` | enfant, `vers = en_cours`, `t.statut ≠ en_cours`, `limite_en_cours_active`, et au moins `limite_en_cours` tickets `en_cours` dont l'enfant est assigné. Le message reprend celui du serveur : « Limite atteinte : 3 tickets en cours au maximum. » |
| `peutPrendre(a, t, etat)` | parent ou enfant **avec un membre**, `t.groupe` non nul, `t.assignes` vide, statut `a_faire`, `en_cours` ou `en_attente`, et membre dans `groupes[t.groupe].membres` (plus la limite, si le ticket est en cours et l'acteur un enfant) |
| `peutRendre(a, t)` | membre, `t.pris_par = membre`, `t.assignes = [membre]`, `t.groupe` non nul, `t.statut = a_faire` |
| `peutValider(a, t)`, `peutEcarter(a, t)` | parent et `t.statut = idee` |
| `lectureSeule(a)` | `lecteur`, ou écran sans enfant choisi |

**Masquer ou désactiver :**
- une carte non déplaçable n'a pas de poignée et n'est pas déplaçable ;
- pendant un glissement, les zones interdites sont grisées et refusent le dépôt : la carte revient sans commande ;
- si la limite est atteinte, la colonne En cours est grisée avec le message ;
- les boutons d'action interdits ne sont pas affichés ;
- un lecteur voit le bandeau « Lecture seule : votre compte n'est lié à aucun membre. »

**Le serveur reste juge** : un refus inattendu est toujours possible (droits changés, limite d'un autre enfant assigné, version), et il est traité en 4.8.

### 4.6 L'écran partagé (`etat/ecran-partage.ts`, `kf-qui-es-tu`)

Il est actif quand `moi.profil === "ecran"`.

1. **Sans enfant choisi :** le sélecteur « Qui es-tu ? » occupe tout l'écran, comme dans la maquette `Tablette`, mais sans l'habillage enfants.
   - Il montre un bouton par membre de rôle `enfant`, dans l'ordre de l'instantané : un grand avatar (au moins 120 px) et le prénom.
   - Sous chaque bouton, le nombre de tâches (« 2 tâches » : à faire et en cours, assignées).
   - En bas : « Écran partagé : ce que tu fais ensuite est noté à ton nom. »
   - Sans enfant enregistré : « Aucun enfant n'est encore enregistré. Un parent peut en ajouter dans les Paramètres. », et le tableau s'affiche en lecture seule.
2. **Enfant choisi :** l'en-tête montre son avatar, « Tu es <prénom> » et le bouton « Ce n'est pas moi ».
   - La vue par défaut est celle du **groupe Enfants** (5.5).
   - Toutes les commandes d'écriture portent `au_nom_de: <id>`.
3. **Inactivité :** `DELAI_INACTIVITE_MS = 120_000`, soit 2 minutes (question Q1).
   - Le délai repart à chaque `pointerdown`, `keydown`, `wheel` ou `touchstart` dans le panneau.
   - À l'échéance, on revient au sélecteur : le glissement en cours est annulé et les dialogues (motif, aperçu, confirmation) sont fermés **sans rien envoyer**.
   - La minuterie passe par une horloge injectable, pour des tests avec `vi.useFakeTimers()`.
4. **L'enfant choisi disparaît** de l'instantané ou des changements (membre supprimé, ou passé parent) : retour au sélecteur.
5. **Rien n'est mémorisé** entre deux chargements de page : on repart toujours de « personne ».
6. **Écran partagé sans enfant choisi :** le serveur permet de proposer une idée, mais la création relève de P1-d. Ici, cet état est en lecture seule.

### 4.7 Le glisser-déposer (`glisser/`)

**Machine d'états** (`machine.ts`, pure). Entrées : `{type: "bas" | "deplace" | "haut" | "annule" | "echap" | "minuterie", x, y, pointeur: "souris" | "doigt" | "stylet", t}`.

```
repos --bas(souris)--> arme_souris --deplace>4px--> glisse
repos --bas(doigt)--> arme_doigt --minuterie 300ms--> glisse   (vibration courte si navigator.vibrate)
arme_doigt --deplace>8px--> repos           (c'est un défilement)
arme_* --haut--> repos + « clic » (ouvre l'aperçu)
glisse --deplace--> glisse (cible recalculée, défilement automatique)
glisse --haut--> depot(cible) | retour (cible nulle ou interdite)
glisse --echap|annule--> retour
```

**Cible** (`cible.ts`, pure) : `trouverCible(zones, x, y)`.
- `zones` : `{id, statut, couloir, autorisee, rect, cartes: [{id, rect}]}` ;
- résultat : `{zone, index}`. L'index vient de la position verticale par rapport au milieu des cartes ;
- une zone d'un **autre couloir** que celui d'origine est interdite (CL9) ;
- une zone dont `peutDeplacer` ou la limite refuse le statut est interdite.

**Contrôleur** (`controleur.ts`) :
- écouteurs `pointerdown` sur les cartes déplaçables, puis `pointermove`, `pointerup` et `pointercancel` sur `window` pendant le geste, avec `setPointerCapture` ;
- `touchmove` non passif avec `preventDefault()` pendant `glisse` ;
- `contextmenu` bloqué pendant l'appui long ;
- styles des cartes : `user-select: none`, `-webkit-touch-callout: none`, `touch-action: manipulation` ;
- un fantôme (copie visuelle de la carte, en `position: fixed`) suit le pointeur, et un emplacement est dessiné à l'index cible ;
- défilement automatique quand le pointeur est à moins de 48 px du bord du conteneur qui défile, horizontal (tableau) ou vertical (colonne), par `requestAnimationFrame` ;
- si le ticket glissé change de version ou disparaît pendant le geste, le glissement est annulé, avec le message « Ce ticket vient d'être modifié sur un autre écran. ».

**Au dépôt** (`etat/deplacements.ts`) :
1. Même zone et même place : rien.
2. Calcul de `ordre` (`ordre.ts`) à partir des voisins **visibles** de la zone cible, sans la carte déplacée :
   - entre `a` et `b` : `(a + b) / 2` ;
   - en tête : `premier − 1` ;
   - en fin : `dernier + 1` ;
   - zone vide : `ordre` omis, et le serveur met le ticket en fin de colonne (P1-b, `_fin_de_colonne`).
   Les tickets masqués par un filtre gardent leur ordre relatif. Égalité ou écart nul : voir R9.
3. Cible `en_attente` (depuis un autre statut) : le **dialogue du motif** s'ouvre (4.9). Annuler remet la carte en place, sans commande.
4. **Déplacement optimiste :** une surcouche locale `{ticketId → statut, ordre}` place la carte tout de suite, avec l'état « envoi » (opacité réduite, carte non déplaçable).
5. Envoi de `kanban_familial/ticket/deplacer` avec `{ticket_id, version, statut, ordre?, attente?, au_nom_de?}`.
6. Si l'envoi réussit, la surcouche est retirée et le ticket de la réponse appliqué (version croissante). S'il échoue, voir 4.8.

**Sur téléphone :**
- le glisser-déposer sert à réordonner dans la colonne affichée. Les onglets de colonnes sont aussi des zones de dépôt : un dépôt sur un onglet met le ticket en fin de cette colonne ;
- les changements de colonne passent surtout par les boutons « Go » et « Fini » (maquette `Mobile`) et par « Déplacer vers… » dans l'aperçu.

### 4.8 Le refus du serveur et l'annulation

Quand une commande échoue, la **surcouche est retirée** : la carte revient à la position de l'état serveur, qui a pu changer entre-temps. Puis un message s'affiche (`kf-notifications`, `role="alert"`, pendant 8 s, avec un bouton Fermer).

| Code | Titre | Texte |
|---|---|---|
| `unauthorized` | « Action refusée » | le message du serveur, déjà en français (P1-b, CA13) |
| `limite_en_cours` | « Limite atteinte » | le message du serveur |
| `version_conflict` | « Ticket modifié ailleurs » | « Ce ticket vient d'être modifié sur un autre écran. Il a été remis à jour : recommencez si besoin. » (sans nouvel essai automatique) |
| `conflict` | « Action impossible » | le message du serveur (« Ce ticket a déjà été pris. »…) |
| `invalid_format` | « Action refusée » | le message du serveur |
| `not_found` | « Introuvable » | le message du serveur |
| `not_loaded` | « Kanban indisponible » | « Le Kanban familial n'est pas chargé dans Home Assistant. » |
| `3` (connexion perdue) | « Connexion perdue » | « Le déplacement n'a pas été enregistré. » |
| autre | « Erreur » | le message reçu, ou « Erreur inattendue. » |

On ne répète jamais une commande automatiquement : un enfant ne doit pas voir une action se rejouer sans lui. Le même traitement vaut pour prendre, rendre, valider et écarter.

### 4.9 Le dialogue du motif d'attente (`kf-dialogue-attente`)

- Le titre est « Mettre en attente », suivi du titre du ticket.
- Champ « Motif » (obligatoire, 200 caractères au plus, comme `_TEXTE` côté serveur), avec en exemple : « Plombier le 4 déc. ».
- Champ « Relancer le » (facultatif), de type date, avec `min` = aujourd'hui.
- Boutons « Mettre en attente » (désactivé tant que le motif est vide, espaces retirés) et « Annuler ». Échap et un clic hors du dialogue annulent.
- Le message envoyé contient `attente: {motif, relance_le: "AAAA-MM-JJ" | null}`.
- Le dialogue est un `<dialog>` natif, ouvert par `showModal()`, avec le focus sur le motif. jsdom ne gère pas `showModal` : un repli par attribut `open` est prévu pour les tests.

### 4.10 L'aperçu en lecture et la détection de version

**`kf-apercu`**, ouvert par un clic (tap) ou par Entrée sur une carte :
- **Contenu :**
  - titre, projet (pastille et nom), statut ;
  - assignés (avatars et prénoms) ou groupe (« Enfants · à prendre ») ;
  - priorité, échéance (avec « En retard ») ;
  - motif d'attente et relance ;
  - étiquettes ;
  - description **en texte brut** (`white-space: pre-wrap`), le rendu markdown relevant de P1-d ;
  - « Proposée par » ou « Créé par », avec `cree_le`, `maj_le` et, pour un fait, `fait_le`.
- **Actions permises seulement** (4.5) :
  - « Déplacer vers… » (un bouton par statut autorisé, sauf le statut actuel) ;
  - « Je m'en occupe » ou « C'est moi ! » ;
  - « Je le rends » ou « Pas moi » ;
  - Valider et Écarter ;
  - aucun bouton « Modifier » (P1-d).
- **Mise à jour en direct :** l'aperçu suit l'état. Si le ticket disparaît (archivé, supprimé), il se ferme avec le message « Ce ticket n'est plus sur le tableau. »

**Aucune insertion de HTML** dans tout le panneau : pas de `unsafeHTML` ni d'`innerHTML`. Les avatars en URL passent par `<img src>`, et le modèle n'accepte que `https://`, `/local/` et `/api/image/` (`models.py`, `_RE_AVATAR_URL`).

**Nouvelle version :** le module connaît l'empreinte avec laquelle il a été chargé, `new URL(import.meta.url).searchParams.get("v")`, rendue injectable pour les tests. Si `panel.config.version` diffère (intégration mise à jour pendant que la page restait ouverte), un bandeau propose « Une nouvelle version du Kanban est disponible. » avec un bouton « Recharger » (`location.reload()`).

**Protocole :** si `instantane.protocole !== 1`, le bandeau « Version du serveur incompatible : rechargez la page. » s'affiche et le panneau passe en lecture seule.

### 4.11 L'indicateur de connexion

- C'est une puce discrète dans l'en-tête (`role="status"`, `aria-live="polite"`) :
  - « Connexion perdue · reconnexion… » en état `deconnecte` ;
  - « Kanban indisponible » en état `indisponible`.
- Pendant ce temps, l'état affiché reste le dernier connu, avec une opacité légèrement réduite. Le glisser-déposer et les boutons d'action sont désactivés.
- La puce disparaît à la réception d'un **nouvel instantané**, et pas au simple événement `ready`.
- Au premier chargement, le panneau affiche « Chargement du tableau… ».

### 4.12 Le temps (`etat/temps.ts`)

- `maintenant` est rafraîchi toutes les 5 minutes : la tablette reste allumée, et « demain » doit devenir « aujourd'hui » à minuit. Ce rafraîchissement recalcule aussi le masquage des faits.
- **Échéance :** une date locale sans fuseau, comparée à la date locale du navigateur (R10).
- **En retard :** `statut ≠ fait`, et `date < aujourd'hui`, ou `date = aujourd'hui` avec une `heure` passée.
- **Formats** (`Intl.DateTimeFormat("fr-FR")`) :
  - « aujourd'hui », « demain », « hier » ;
  - le nom du jour dans les 6 jours à venir (« samedi ») ;
  - sinon « 15 déc. » ;
  - « à 18:00 » si une heure est donnée.
- **Carte en retard :** « En retard · 12 nov. », en `--error-color`, en gras et avec une icône. Le texte double la couleur.
- **Fait :** « fait le 20 nov. ».

### 4.13 Le thème

Uniquement des variables CSS de HA, avec un repli sur les couleurs des maquettes :
- `--primary-color`, `--text-primary-color` ;
- `--primary-text-color`, `--secondary-text-color` ;
- `--primary-background-color`, `--secondary-background-color` ;
- `--card-background-color`, `--ha-card-border-radius`, `--divider-color` ;
- `--error-color`, `--warning-color`, `--success-color`.

Les pastilles de colonne gardent la palette des maquettes : `#7650c4`, `#56636f`, `#b56f00`, `#c0375b` et `#21804a`. La couleur d'un projet vient du modèle.

Les variables CSS se transmettent à travers le Shadow DOM : le thème clair ou sombre de chaque utilisateur s'applique sans code. Cibles tactiles d'au moins 44 px sur tablette et téléphone.

---

## 5. Les vues

Comme le dit la conception (section 7), c'est **la même vue avec deux réglages** : quels tickets (les filtres) et comment les ranger (le regroupement). Tout est fait par des fonctions pures dans `etat/vues.ts`.

### 5.1 Modèle d'une vue

```ts
type TypeVue = "globale" | "projet" | "personne";
interface Vue {
  type: TypeVue;
  projets: string[] | null;        // null = tous (globale) ; [id] (projet)
  membres: string[] | null;        // null = tout le monde
  groupe: string | null;           // groupe choisi (Parents, Enfants, groupe libre)
  regroupement: "aucun" | "projet" | "personne";
  recherche: string;               // globale seulement, non enregistrée
}
```

**Tickets visibles** (avant tout filtre), à partir des tickets de l'instantané, qui ne contient déjà pas les tickets archivés :
- si `reglages.archiver_fait` est vrai, un ticket `fait` dont le `fait_le` est plus ancien que `archiver_fait_apres_jours` × 24 h est masqué. Un `fait_le` absent laisse le ticket visible ;
- si `archiver_fait` est faux, tous les faits restent visibles (CL12) ;
- le compteur affiche « N tickets · Fait : 14 derniers jours », ou « Fait : tous » si `archiver_fait` est faux.

**Ticket concerné par une sélection de membres S** (`concerne(t, S)`) :
- `t.assignes ∩ S ≠ ∅` ;
- ou `t.assignes` vide, `t.groupe` non nul et `groupes[t.groupe].membres ∩ S ≠ ∅` (un ticket à prendre pour eux) ;
- ou `t.statut = idee`, `t.assignes` vide et `t.cree_par ∈ S` (son idée).

**Groupe choisi G** : `S = G.membres`, en ajoutant les tickets dont `t.groupe = G`, même si le groupe est vide.

**Recherche :** sur le titre et les étiquettes, sans tenir compte de la casse ni des accents (normalisation NFD).

### 5.2 Les couloirs (`couloirs(tickets, mode, contexte)`)

**Par projet :** un couloir par projet, dans l'ordre de l'instantané. Les projets archivés ne figurent que s'ils ont des tickets visibles, avec la mention « archivé ». Les couloirs vides sont masqués.

**Par personne :**
1. Un couloir par membre affiché M, dans l'ordre de l'instantané. Il contient les tickets dont M est assigné, plus les idées sans assigné dont M est l'auteur (`cree_par`). Un ticket à plusieurs assignés est montré **dans chaque couloir**, avec « avec <prénom> » pour les autres (maquette `VuePersonne`). Sa clé de rendu est `couloir:ticket`.
2. Un couloir « <groupe> · à prendre » par groupe qui a des tickets sans assigné (hors idées). L'avatar est en pointillé, comme dans la maquette `VueProjet`.
3. Un couloir « Sans responsable » pour les autres tickets : ni assigné, ni groupe, ni idée attribuable.

Propriété testée : en vue globale et en vue projet, chaque ticket visible apparaît dans au moins un couloir.

**Badge d'en-cours** (couloir d'un enfant, si `limite_en_cours_active`) : « 2 en cours sur 3 », en rouge à partir de la limite. Le décompte porte sur **tous** les tickets en cours de l'enfant, tous projets confondus, puisque la limite est globale (P1-b, 3.5).

### 5.3 Vue globale (maquette `VueGlobale`)

- **En-tête :**
  - « Kanban familial » ;
  - les onglets « Globale », « Par projet », « Par personne », suivis des vues épinglées ;
  - la recherche « Rechercher un ticket » ;
  - le menu « Vues » (5.6) ;
  - l'indicateur de connexion.
  - « Nouveau ticket » et la roue des Paramètres ne sont pas affichés (P1-d).
- **Barre de filtres :**
  - « Projets » : une puce par projet non archivé, toutes actives par défaut ;
  - « Personnes » : « Tout le monde », un bouton par groupe sauf « Tout le monde », puis un avatar par membre (choix multiple) ;
  - « Regrouper » : Aucun, Projet ou Personne ;
  - le compteur.
- **Le tableau :**
  - cinq colonnes, avec leur pastille, leur libellé, leur nombre et une indication (« à valider » pour Idées, « 14 jours » pour Fait) ;
  - les cartes d'idée ont une bordure en pointillé violet, la mention « Proposée par X » et, pour un parent, les boutons **Valider** et **Écarter**. Écarter demande une confirmation : « Écarter cette idée ? Elle sera archivée. » ;
  - les autres cartes suivent CA10.

### 5.4 Vue par projet (maquette `VueProjet`)

- **Onglets :** un par projet non archivé, avec le nombre de tickets ouverts (`a_faire`, `en_cours` et `en_attente`). Le premier projet est choisi par défaut.
- **En-tête du projet :**
  - icône (`kf-icone`), nom ;
  - « N tickets · M idées à valider » ;
  - « Avancement : F / T faits », avec une barre. T compte les tickets visibles hors idées, F les faits visibles ;
  - « Couloirs » : Aucun ou Par personne (par défaut).
- La maquette affiche aussi un sous-titre (« Bretagne 2027 », « Départ le 10 juillet ») : le modèle n'a pas ces champs, il n'est donc pas affiché.
- **Couloirs** : selon 5.2.

### 5.5 Vue par personne ou par groupe (maquettes `VuePersonne`, `Mobile` et `Tablette`)

- **« Afficher » :**
  - « Mes tâches », si l'acteur a un membre ;
  - un bouton par groupe, sauf « Tout le monde » ;
  - les avatars des membres, en choix multiple ;
  - « Tous les projets » est affiché comme rappel.
- **Blocs « À prendre par le groupe X »** (`kf-a-prendre`), un par groupe G tel que G est choisi ou que `G.membres ∩ S ≠ ∅` (« Tout le monde » compris), s'il a des tickets :
  - ce sont les tickets sans assigné, avec `t.groupe = G`, ni idée ni fait ;
  - sous-titre : « Le premier qui clique en devient responsable. » ;
  - le bouton **« Je m'en occupe »** (« C'est moi ! » sur l'écran partagé) n'apparaît que si `peutPrendre` ;
  - ces cartes ne se glissent pas.
- **Couloirs** : un par membre de S, **même vide**, avec le badge d'en-cours pour les enfants. Les tickets du couloir sont donnés en 5.2, point 1.
- **« Mes tâches »** = `S = [moi]`.
  - L'en-tête affiche « Mes tâches » et le résumé « 2 en cours · 1 à faire · 1 en attente ».
  - Pour un parent, un bloc **« À valider »** (`kf-a-valider`) liste les idées, avec Valider et Écarter, comme dans la maquette `Mobile`. Sans idée : « Rien à valider. »
  - Sur ses propres tickets à faire qu'il a pris lui-même, le bouton « Je le rends » (« Pas moi » sur l'écran partagé) n'apparaît que si `peutRendre`.

**Vue au démarrage** (`vueDeDepart(moi)`) :

| Profil | Vue |
|---|---|
| parent ou enfant lié (`membre_id` non nul) | « Mes tâches » |
| écran partagé | « Qui es-tu ? », puis la vue du groupe Enfants (`enfants`, ou le premier groupe à règle `enfant` s'il a été renommé) |
| parent sans membre (admin HA non lié) | Globale, avec le bandeau « Vous n'êtes lié à aucun membre : « Mes tâches » n'est pas disponible. » |
| lecteur | Globale, en lecture seule |

La dernière vue utilisée n'est pas mémorisée : à l'ouverture, chacun arrive sur « Mes tâches » (brief).

### 5.6 Les vues enregistrées

```ts
interface VueEnregistree {
  id: string;                 // aléatoire (crypto.randomUUID, repli horodatage)
  nom: string;                // 1 à 40 caractères
  type: TypeVue;
  projets: string[] | null; membres: string[] | null; groupe: string | null;
  regroupement: "aucun" | "projet" | "personne";
  epinglee: boolean;
}
```

- **Menu « Vues »** de l'en-tête :
  - « Enregistrer la vue actuelle… », qui ouvre un petit dialogue pour le nom ;
  - la liste des vues, chacune avec « Ouvrir », « Épingler » ou « Désépingler », et « Supprimer » ;
  - au plus 20 vues.
- **Vues épinglées :** elles s'ajoutent aux onglets de l'en-tête.
- **Persistance :** voir 3.4, avec la clé `kanban_familial_vues`.
  - Les données illisibles (version inconnue, champs invalides) sont ignorées une par une.
  - Les références disparues (projet ou membre supprimé) sont retirées au moment d'ouvrir la vue. Une vue vidée revient à « tous ».
- **Écran partagé :** le menu « Vues » n'est pas affiché, pour éviter qu'un enfant n'encombre le compte de la tablette. Les vues épinglées de ce compte restent visibles.

### 5.7 Disposition téléphone (maquette `Mobile`)

Elle s'active si `narrow` est vrai ou si le conteneur fait moins de 700 px de large.
- L'en-tête compact comprend le bouton Menu de HA, « Kanban familial », l'avatar de l'acteur et l'indicateur.
- Les onglets de vues passent dans une liste déroulante.
- **Une colonne à la fois** :
  - des onglets en haut (« À faire », « En cours », « Attente », « Fait »), avec le nombre de tickets, plus « Idées » dans les vues autres que « Mes tâches » ;
  - dans « Mes tâches », pour un parent, le bloc « À valider » remplace l'onglet Idées.
- Le regroupement en couloirs n'est pas appliqué sur téléphone. Les blocs « À prendre » et « À valider » restent en tête.
- **Boutons rapides** sur les cartes de l'acteur (maquette) :
  - « Go » (« Commencer ») : `a_faire` → `en_cours` ;
  - « Fini » (« Marquer comme fait ») : `en_cours` → `fait`.
  Ils ne s'affichent que si `peutDeplacer` (et si la limite n'est pas atteinte, pour « Go »).
- Le message « Rien ici pour l'instant. » s'affiche quand l'onglet est vide.

---

## 6. Modifications côté Python

### 6.1 Fichiers

| Fichier | Changement |
|---|---|
| `const.py` | `URL_PANNEAU = "kanban-familial"`, `COMPOSANT_PANNEAU = "kanban-familial-panel"`, `TITRE_PANNEAU = "Kanban"`, `ICONE_PANNEAU = "mdi:view-column"`, `URL_STATIQUE = "/kanban_familial_static"`, `FICHIER_PANNEAU = "kanban-familial-panel.js"` |
| `panneau.py` (nouveau) | voir 6.2 |
| `__init__.py` | `async_setup` : `await panneau.async_enregistrer_statiques(hass)` après les commandes. `async_setup_entry` : `await panneau.async_enregistrer_panneau(hass)` après le chargement du gestionnaire. `async_unload_entry` : `panneau.retirer_panneau(hass)` en premier. Mettre à jour la docstring du module. |
| `manifest.json` | `"after_dependencies": ["frontend", "panel_custom"]` ; `"dependencies": ["http"]` ; `"version": "0.3.0"`. hassfest exige l'ordre des clés : `domain`, `name`, puis l'ordre alphabétique (`after_dependencies` avant `codeowners`). |
| `frontend/kanban-familial-panel.js`, `frontend/LICENCES-TIERS.txt` | nouveaux (bundle construit, avis de licence) |
| `tests/test_init.py` | manifeste attendu (version, dépendances) |
| `tests/test_donnees_neutres.py` | `DOSSIERS` complété par `RACINE / "frontend" / "src"` et `RACINE / "frontend" / "test"` ; `EXTENSIONS` complété par `.html` et `.css` ; aucun changement de motif |
| `tests/test_panneau.py` (nouveau) | voir 10.2 |

### 6.2 `panneau.py`

```python
"""Panneau « Kanban » : fichiers statiques et enregistrement (lot P1-c)."""
from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig

DOSSIER_FRONTEND = Path(__file__).parent / "frontend"

async def async_enregistrer_statiques(hass: HomeAssistant) -> None:
    """Une seule fois par démarrage (async_setup) : une route aiohttp ne se retire pas."""
    await hass.http.async_register_static_paths(
        [StaticPathConfig(URL_STATIQUE, str(DOSSIER_FRONTEND), cache_headers=True)]
    )

def _empreinte(chemin: Path) -> str | None:          # exécuteur
    try:
        return hashlib.sha256(chemin.read_bytes()).hexdigest()[:12]
    except FileNotFoundError:
        return None

async def async_enregistrer_panneau(hass: HomeAssistant) -> bool:
    empreinte = await hass.async_add_executor_job(_empreinte, DOSSIER_FRONTEND / FICHIER_PANNEAU)
    if empreinte is None:
        _LOGGER.error("Panneau introuvable (%s) : lancez npm run build dans developpement/frontend", ...)
        return False
    if frontend.async_panel_exists(hass, URL_PANNEAU):
        frontend.async_remove_panel(hass, URL_PANNEAU, warn_if_unknown=False)
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=URL_PANNEAU,
        webcomponent_name=COMPOSANT_PANNEAU,
        sidebar_title=TITRE_PANNEAU,
        sidebar_icon=ICONE_PANNEAU,
        module_url=f"{URL_STATIQUE}/{FICHIER_PANNEAU}?v={empreinte}",
        embed_iframe=False,
        require_admin=False,
        config={"version": empreinte},
    )
    return True

@callback
def retirer_panneau(hass: HomeAssistant) -> None:
    frontend.async_remove_panel(hass, URL_PANNEAU, warn_if_unknown=False)
```

### 6.3 Pourquoi ces dépendances dans le manifeste

- **`http` en `dependencies`.** `hass.http` doit exister dans `async_setup`. De plus, hassfest refuse un import de `homeassistant.components.http` sans `http` en `dependencies` ou `after_dependencies` : `http` n'est **pas** dans `ALLOWED_USED_COMPONENTS` (`script/hassfest/dependencies.py`, étiquette 2026.11.3). Pour une intégration tierce, `_validate_dependency_imports` est la seule vérification de dépendances lancée.
- **`frontend` et `panel_custom` en `after_dependencies`, pas en `dependencies`.**
  - hassfest les autorise sans déclaration : ils sont dans `ALLOWED_USED_COMPONENTS`. On les déclare quand même par clarté.
  - `frontend.async_register_built_in_panel` ne fait qu'écrire dans `hass.data[DATA_PANELS]`, avec `setdefault`. Il fonctionne même si le composant `frontend` n'est pas encore chargé.
  - En `dependencies`, `frontend` devrait être chargé dans les tests, ce qui exige le paquet `home-assistant-frontend` (`hass_frontend`). Ce paquet **n'est pas installé** par `pytest-homeassistant` : vérifié, aucun `hass_frontend` dans `site-packages`. `frontend.async_setup` l'importerait (`_frontend_root`).
  - En `after_dependencies`, HA attend `frontend` s'il est en cours de chargement, sans le déclencher (`setup.py`, `_async_process_dependencies`). En production, `frontend` est toujours chargé.
- **Effet sur les tests existants :** charger l'entrée charge désormais `http`. Le plugin de test empêche le serveur d'écouter (fixture automatique `disable_http_server`, qui remplace `HomeAssistantHTTP.async_bind` et `start`), et les tests WebSocket de P1-b chargent déjà `http`. Le développeur commence par lancer toute la suite pour le confirmer (R12).
- **Premier test à écrire :** importer `homeassistant.components.frontend` et `panel_custom` dans le venv (test de fumée). Le module `frontend` importe `jinja2`, `onboarding`, etc., mais pas `hass_frontend` au chargement.

---

## 7. La CI

`.github/workflows/ci.yml` : les jobs `tests` et `hassfest` sont inchangés. Le job `hassfest` copie déjà tout `custom_components/`, bundle compris. On ajoute un job bloquant :

```yaml
  frontend:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: developpement/frontend
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v6          # version majeure à confirmer au moment du lot
        with:
          node-version-file: developpement/frontend/.nvmrc   # 26
          cache: npm
          cache-dependency-path: developpement/frontend/package-lock.json
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck
      - run: npm test
      - run: npm run build
      - name: Bundle commité identique à la construction
        run: |
          git diff --exit-code --stat -- ../custom_components/kanban_familial/frontend
          test -z "$(git status --porcelain -- ../custom_components/kanban_familial/frontend)"
      - name: Bundle construit (en cas d'écart)
        if: failure()
        uses: actions/upload-artifact@v5
        with:
          name: bundle-construit
          path: developpement/custom_components/kanban_familial/frontend/
```

**Reproductibilité entre Windows et Linux.** Le bundle est construit par le développeur sous Windows, puis comparé à la construction Linux de la CI.

| Source d'écart | Parade |
|---|---|
| Fins de ligne : un CRLF dans une source passerait tel quel dans les gabarits `html`/`css` de Lit, que le minificateur ne touche pas | `.gitattributes` a déjà `* text=auto eol=lf` : les sources sont en LF même sous Windows. Ajouter `.editorconfig` (`end_of_line = lf`) et, pour le bundle, `developpement/custom_components/kanban_familial/frontend/*.js -diff linguist-generated=true` (sans changer `eol=lf`). |
| Versions des outils | `package-lock.json` commité, `npm ci`, versions exactes (`save-exact`), Node 26 des deux côtés (`.nvmrc`) |
| Binaires natifs propres à chaque plateforme (Rolldown, esbuild…) dans le lockfile | Régénérer le lockfile depuis un dossier propre (`node_modules` supprimé) avec npm 11, puis vérifier que les paquets optionnels Linux (`…-linux-x64-gnu`) figurent dans `package-lock.json`. Sinon `npm ci` échoue en CI (R2). |
| Chemins absolus, horodatages | pas de source map dans le bundle, `emptyOutDir: false`, aucun `define` daté, aucune bannière avec une date |
| Minificateur | si l'écart persiste malgré tout, `build.minify: false` (bundle plus gros, environ ×3, mais déterministe), avant d'envisager Rollup (R15) |

Scripts de `package.json` :

| Script | Commande |
|---|---|
| `build` | `vite build` |
| `build:dev` | `vite build --mode development --sourcemap --outDir dist` (sortie hors du dépôt, ignorée par `dist/` dans `.gitignore`) |
| `lint` | `eslint .` |
| `typecheck` | `tsc --noEmit` |
| `test` | `vitest run` |
| `demo` | `vite --open /demo/` |

---

## 8. Critères d'acceptation

**Intégration (Python)**

- **CA1 : panneau enregistré.**
  - Après le chargement de l'entrée, le panneau `kanban-familial` existe (`frontend.async_panel_exists`), avec :
    - `component_name = "custom"`, `sidebar_title = "Kanban"`, `sidebar_icon = "mdi:view-column"` ;
    - **`require_admin = False`** ;
    - `config._panel_custom.name = "kanban-familial-panel"`, `embed_iframe = False` ;
    - `module_url = "/kanban_familial_static/kanban-familial-panel.js?v=<e>"`, où `<e>` est les 12 premiers caractères hexadécimaux du SHA-256 du bundle ;
    - `config.version = <e>`.
- **CA2 : cycle de vie.**
  - Le déchargement retire le panneau.
  - Un rechargement le réenregistre sans erreur.
  - La route statique est enregistrée une seule fois par instance de HA : rechargement et retrait puis ajout de l'entrée ne lèvent aucune erreur.
  - Bundle absent : erreur journalisée, entrée `LOADED`, aucun panneau, API WebSocket utilisable.
- **CA3 : fichiers statiques.**
  - Sans authentification, `GET /kanban_familial_static/kanban-familial-panel.js?v=…` répond 200, avec un type JavaScript (`text/javascript` ou `application/javascript`) et `Cache-Control: public, max-age=2678400`.
  - Le contenu est celui du fichier.
  - Un fichier inconnu répond 404.
- **CA4 : manifeste et CI Python.**
  - `dependencies = ["http"]`, `after_dependencies = ["frontend", "panel_custom"]`, version `0.3.0`.
  - Les jobs `tests` (ruff, pytest) et `hassfest` sont verts.
- **CA5 : données neutres.**
  - `test_donnees_neutres.py` couvre aussi `frontend/src` et `frontend/test` (`.html` et `.css` ajoutés).
  - Aucun prénom d'exemple dans ces dossiers ni dans le bundle.
  - Les prénoms d'exemple ne figurent que dans `frontend/demo/` et dans les captures.

**Chaîne frontend**

- **CA6 : construction.**
  - Sources TypeScript et Lit dans `developpement/frontend/`, sans décorateurs.
  - `npm ci`, `npm run lint`, `npm run typecheck`, `npm test` et `npm run build` réussissent sous Windows (Node 26, npm 11) et sous Linux en CI.
  - `build` écrit **un seul** fichier, `custom_components/kanban_familial/frontend/kanban-familial-panel.js` : un module ES sans aucun `import` externe, Lit compris.
- **CA7 : bundle à jour.** Le job `frontend` vérifie que le bundle commité est identique au bundle construit. Il échoue s'il diffère, et dépose alors le bundle construit en artefact.
- **CA8 : dépendances et licences.**
  - Seul `lit` est une dépendance d'exécution, et les versions sont exactes dans `package-lock.json`.
  - `LICENCES-TIERS.txt` reproduit la licence BSD-3-Clause de Lit.
  - `developpement/frontend/README.md` liste les licences des outils.
  - Aucune requête réseau hors de HA : ni police, ni CDN.

**Panneau**

- **CA9 : colonnes et dispositions.**
  - Cinq colonnes, dans l'ordre Idées, À faire, En cours, En attente, Fait, chacune avec sa pastille, son libellé et son nombre de tickets.
  - Avec au moins 1024 px de largeur utile (tablette en paysage, 1280 × 800), les cinq colonnes sont visibles.
  - Sur un écran étroit (`narrow`, ou moins de 700 px ; téléphone 390 × 844), une seule colonne est affichée, avec des onglets.
- **CA10 : carte de ticket.**
  - Elle affiche le titre et la pastille du projet (couleur et nom).
  - Elle affiche les avatars des assignés (3 au plus, puis « +N ») ou, pour un ticket de groupe non pris, « <groupe> · à prendre ».
  - Elle affiche l'échéance formatée. **En retard**, celle-ci passe en couleur d'erreur, avec le texte « En retard ».
  - Elle porte « Prioritaire » si la priorité est haute.
  - En attente, elle montre le motif avec une icône pause, et « relance le … » si une relance est prévue.
  - Une idée a une bordure en pointillé et « Proposée par <prénom> ». Un fait montre « fait le … ».
  - Un titre contenant du HTML s'affiche comme du texte.
- **CA11 : aperçu en lecture.**
  - Un clic ou Entrée sur une carte ouvre l'aperçu, avec tous les champs (section 4.10).
  - On ne peut rien y modifier. Seules les actions permises y figurent, dont « Déplacer vers… ».
  - L'aperçu suit les changements, et se ferme si le ticket disparaît.
- **CA12 : glisser-déposer.**
  - À la souris (après 4 px) et au doigt (appui long de 300 ms), un dépôt envoie `ticket/deplacer` avec `ticket_id`, `version`, `statut` et `ordre` calculé (omis dans une zone vide).
  - Un mouvement du doigt avant 300 ms laisse défiler la page.
  - Échap annule. Un dépôt à la même place n'envoie rien.
  - Un dépôt dans une zone interdite ou dans un autre couloir remet la carte en place sans commande.
  - Sur téléphone, un dépôt sur un onglet de colonne met le ticket en fin de cette colonne.
- **CA13 : motif d'attente.**
  - Un dépôt en « En attente » ouvre le dialogue. Le motif est obligatoire (200 caractères au plus) et la date de relance facultative.
  - Valider envoie `attente: {motif, relance_le}`. Annuler remet la carte en place sans commande.
- **CA14 : refus du serveur.**
  - Pour chaque code de la table 4.8, la carte revient à sa place selon l'état serveur.
  - Un message en français s'affiche, avec son titre et le texte du serveur, ou le texte propre à `version_conflict` et à la perte de connexion.
  - Aucune commande n'est relancée d'elle-même.
- **CA15 : temps réel.**
  - Un changement fait sur un autre écran (événement `changements`) apparaît sans rechargement.
  - Un ticket n'est remplacé que par une version plus grande.
  - Un résultat tardif ne fait pas réapparaître un ticket archivé ou supprimé (pierres tombales).
  - Les membres, groupes, projets et réglages sont mis à jour.
  - Un glissement en cours est annulé si son ticket change.
- **CA16 : actions en un geste.**
  - « Je m'en occupe » (« C'est moi ! » sur l'écran partagé) envoie `ticket/prendre`.
  - « Je le rends » (« Pas moi ») envoie `ticket/rendre`.
  - Valider et Écarter (avec confirmation) envoient `ticket/valider` et `ticket/ecarter`.
  - « Go » et « Fini » sur téléphone envoient `ticket/deplacer`.
  - Chaque commande porte la `version` connue du ticket.
- **CA17 : droits côté interface.**
  - Les poignées de glissement, les zones de dépôt et les boutons respectent la table 4.5, pour chaque profil : parent, enfant lié, écran avec enfant choisi, écran sans enfant, lecteur, parent sans membre.
  - Un lecteur voit le bandeau de lecture seule et ne peut rien déplacer.
  - Si la limite d'en-cours est atteinte, la colonne En cours est désactivée pour l'enfant, avec le message du serveur.
  - Le serveur reste juge : son refus est traité (CA14).
- **CA18 : écran partagé.**
  - Sans enfant choisi, « Qui es-tu ? » affiche un bouton par enfant (avatar, prénom, nombre de tâches).
  - Choisir un enfant ajoute `au_nom_de` à toutes les écritures, et affiche « Tu es <prénom> » et « Ce n'est pas moi ».
  - Après 120 s sans interaction, l'écran revient à « Qui es-tu ? » : le glissement est annulé et les dialogues fermés, sans commande.
  - Si l'enfant choisi est supprimé, l'écran revient au sélecteur.
  - Sans enfant enregistré, un message s'affiche, et le tableau en lecture seule.
  - Le choix n'est pas gardé d'un chargement à l'autre.
- **CA19 : reconnexion.**
  - Sur `disconnected` : l'indicateur « Connexion perdue · reconnexion… » apparaît, les actions sont désactivées et les déplacements en cours sont annulés.
  - Sur `ready` : le panneau se réabonne, et le **nouvel instantané remplace l'état**, avec les changements faits pendant l'absence.
  - Sur `fin`, ou en cas d'échec `not_loaded` : nouvel essai après 1, 2, 5, 10 puis 30 s.
  - Détacher le panneau le désabonne, et le rattacher le réabonne.
- **CA20 : thème.**
  - Le panneau n'utilise que les variables CSS de HA, avec un repli.
  - Il est lisible en clair et en sombre (captures).
  - Les cibles tactiles font au moins 44 px.
- **CA21 : version et protocole.**
  - Si `panel.config.version` diffère du paramètre `v` du module chargé, le bandeau « Nouvelle version… Recharger » s'affiche.
  - Si `protocole` diffère de 1, un bandeau s'affiche et le panneau passe en lecture seule.

**Vues**

- **CA22 : vue globale.**
  - Filtre « Projets » (puces) et filtre « Personnes » : « Tout le monde », groupes, avatars en choix multiple, selon la règle `concerne` (5.1).
  - « Regrouper » : Aucun, Projet ou Personne (couloirs, 5.2).
  - Recherche sans tenir compte de la casse ni des accents.
  - Compteur « N tickets · Fait : 14 derniers jours ».
- **CA23 : vue par projet.**
  - Onglets des projets non archivés, avec leur nombre de tickets ouverts.
  - En-tête : icône, nom, « N tickets · M idées à valider », avancement F / T.
  - Couloirs Aucun ou Par personne. Chaque ticket visible figure dans au moins un couloir.
- **CA24 : vue par personne ou par groupe.**
  - « Afficher » : Mes tâches, groupes, avatars.
  - Un bloc « À prendre par le groupe X » par groupe concerné.
  - Un couloir par personne choisie, même vide. Un ticket à plusieurs assignés figure dans chaque couloir, avec « avec X ».
  - Badge « N en cours sur L » pour les enfants quand la limite est active.
- **CA25 : démarrage.** Parent ou enfant lié : « Mes tâches », avec « À valider » pour un parent. Écran partagé : « Qui es-tu ? », puis le groupe Enfants. Parent sans membre et lecteur : vue globale, avec leur bandeau.
- **CA26 : vues enregistrées.**
  - On peut enregistrer (nom de 1 à 40 caractères, 20 vues au plus), ouvrir, épingler, désépingler et supprimer une vue.
  - Les vues sont persistées par `frontend/set_user_data` (clé `kanban_familial_vues`) et relues au démarrage, avec un repli sur `localStorage` si la commande échoue.
  - Les vues épinglées figurent dans les onglets. Les références disparues sont ignorées.
  - Le menu est absent sur l'écran partagé.
- **CA27 : faits masqués.**
  - Si `archiver_fait` est vrai, un fait dont le `fait_le` dépasse `archiver_fait_apres_jours` est masqué dans toutes les vues et dans les compteurs.
  - Si `archiver_fait` est faux, tous les faits restent visibles.
  - Le calcul est refait toutes les 5 minutes.
- **CA28 : téléphone.**
  - Une colonne à la fois, avec des onglets.
  - Bloc « À valider » pour un parent dans « Mes tâches ».
  - Boutons « Go » et « Fini » selon les droits.
  - Message « Rien ici pour l'instant. »

**Démonstration et accessibilité**

- **CA29 : page de démonstration.**
  - `npm run demo` sert `demo/index.html`. Celle-ci monte le panneau avec un faux `hass` et un faux serveur, qui applique l'essentiel des règles de P1-b (versions, droits d'un enfant, limite) et des refus que l'on peut provoquer.
  - Les paramètres d'URL de la section 11 sont pris en charge.
  - Les captures de la section 11 sont jointes à la PR.
- **CA30 : accessibilité.**
  - Les cartes sont atteignables au clavier (`tabindex=0`, Entrée), et « Déplacer vers… » remplace le glisser-déposer.
  - Les boutons d'icône ont un `aria-label`.
  - Les messages passent par `aria-live`.
  - La couleur n'est jamais le seul signal : « En retard » et « Prioritaire » sont écrits.

---

## 9. Plan technique (ordre de réalisation)

| # | Étape | Fichiers |
|---|---|---|
| 1 | Test de fumée : importer `homeassistant.components.frontend`, `panel_custom` et `http.StaticPathConfig` dans le venv | — |
| 2 | Python : constantes, `panneau.py`, `__init__.py`, `manifest.json` (ordre des clés), version 0.3.0. Bundle provisoire pour les tests (fichier minimal, remplacé à l'étape 12). | `const.py`, `panneau.py`, `__init__.py`, `manifest.json` |
| 3 | Tests Python : `test_panneau.py`, `test_init.py` (manifeste), `test_donnees_neutres.py` (dossiers). Lancer **toute** la suite (R12). | `tests/` |
| 4 | Squelette frontend : `package.json` (versions exactes), `.npmrc`, `.nvmrc`, `tsconfig.json` (strict, `useDefineForClassFields: true`, sans décorateurs), `vite.config.ts` (bibliothèque, test jsdom), `eslint.config.js`, `.editorconfig`. Lockfile régénéré depuis un dossier propre ; vérifier la présence des binaires Linux. | `developpement/frontend/` |
| 5 | Types de l'API et réducteurs de l'état, avec leurs tests | `api/types.ts`, `etat/tableau.ts` |
| 6 | Client WebSocket, fausse connexion, reconnexion, avec leurs tests | `api/connexion.ts`, `api/client.ts`, `api/erreurs.ts`, `test/outils/fausse-connexion.ts` |
| 7 | Droits, vues, ordre, temps, écran partagé (fonctions pures), avec leurs tests | `etat/*.ts` |
| 8 | Composants de base : avatar, icône, carte, colonne, tableau, notifications ; thème ; textes | `composants/`, `theme.ts`, `textes.ts` |
| 9 | Racine du panneau : cycle de vie, en-tête, indicateur, bandeaux, vue de départ | `kanban-familial-panel.ts`, `kf-entete.ts` |
| 10 | Vues : barre de filtres, projet, personne, À prendre, À valider, mobile, vues enregistrées | `composants/kf-vue-*.ts`, `kf-mobile.ts`, `etat/vues-enregistrees.ts` |
| 11 | Glisser-déposer (machine, cible, contrôleur), déplacements optimistes, dialogue d'attente, aperçu, confirmation, sélecteur « Qui es-tu ? » | `glisser/`, `etat/deplacements.ts`, `kf-dialogue-attente.ts`, `kf-apercu.ts`, `kf-confirmation.ts`, `kf-qui-es-tu.ts` |
| 12 | Construction du vrai bundle et de `LICENCES-TIERS.txt` ; relancer les tests Python (empreinte) | `custom_components/kanban_familial/frontend/` |
| 13 | Page de démonstration et faux serveur ; captures | `demo/`, `captures/P1-c/` |
| 14 | CI : job `frontend` ; `.gitattributes` (bundle) | `.github/workflows/ci.yml`, `.gitattributes` |
| 15 | Documentation : `developpement/README.md` (« Où en est le code », lot P1-c, commandes frontend), `developpement/frontend/README.md` (construire, tester, démo, licences), `README.md` à la racine (« Où en est le projet ») | — |

---

## 10. Tests attendus

### 10.1 Frontend (Vitest, jsdom), un fichier par module

| CA | Fichier | Tests |
|---|---|---|
| CA9 | `tableau.test.ts` | rendu des 5 colonnes dans l'ordre, avec libellés et nombres ; tri par `ordre`, puis `cree_le`, puis `id` ; colonne vide |
| CA9, CA28 | `mobile.test.ts` | `narrow` donne une colonne et des onglets ; changer d'onglet ; « Idées » absent de « Mes tâches » pour un parent, qui a « À valider » ; « Rien ici pour l'instant. » ; « Go » et « Fini » selon les droits et la limite |
| CA10 | `carte.test.ts` | titre, pastille, avatars (« +N » au-delà de 3) ; « Enfants · à prendre » ; échéance (aujourd'hui, demain, jour, date, heure) ; **carte en retard** (classe et texte « En retard ») ; « Prioritaire » ; **carte en attente avec son motif** et sa relance ; idée en pointillé avec « Proposée par » ; « fait le » ; titre `<img src=x onerror=…>` rendu en texte |
| CA11 | `apercu.test.ts` | tous les champs ; aucune action interdite ; « Déplacer vers… » envoie la commande ; mise à jour en direct ; fermeture si le ticket est archivé |
| CA12 | `glisser-machine.test.ts`, `glisser-cible.test.ts`, `ordre.test.ts` | seuil souris de 4 px ; appui long de 300 ms ; défilement avant 300 ms qui donne un retour au repos ; Échap ; un tap donne un clic ; index selon les milieux des cartes ; zone interdite ou d'un autre couloir qui donne une cible nulle ; ordre au milieu, en tête, en fin, zone vide (omis), égalités |
| CA12 à CA14 | `deplacements.test.ts` | dépôt : surcouche optimiste puis commande avec `version`, avec réussite (application du résultat) ; **refus `unauthorized` : la carte revient et le message du serveur s'affiche** ; `version_conflict` : texte propre ; `limite_en_cours` ; perte de connexion (code 3) ; même place : aucune commande ; dépôt en attente : le dialogue s'ouvre, Annuler n'envoie rien, Valider envoie `attente` |
| CA13 | `dialogue-attente.test.ts` | motif obligatoire (espaces retirés), 200 caractères au plus, relance facultative (`min` = aujourd'hui), Échap |
| CA15 | `etat-tableau.test.ts` | instantané ; `changements` dans l'ordre ; version plus petite ou égale ignorée ; `archive` et `supprime`, puis résultat tardif ignoré (pierre tombale) ; `desarchive` ; membres, groupes, projets, réglages ; nouvel instantané qui vide les pierres tombales |
| CA16 | `actions.test.ts` | prendre, rendre, valider, écarter (confirmation) : la bonne commande, avec `version` ; `au_nom_de` présent sur l'écran partagé et absent ailleurs |
| CA17 | `droits.test.ts` | table paramétrée profil × cas, à partir des cas de P1-b (son ticket, ticket d'un autre, ticket de groupe non pris ou pris, idée, `pris_par`, statuts, limite active, désactivée, atteinte) ; bandeau lecteur ; aucune poignée en lecture seule |
| CA18 | `ecran-partage.test.ts` | sélecteur limité aux enfants ; choix suivi d'une écriture avec `au_nom_de` ; **délai de 120 s (`vi.useFakeTimers`) : retour au sélecteur, dialogues fermés, aucune commande** ; une interaction relance le délai ; « Ce n'est pas moi » ; enfant supprimé ; aucun enfant |
| CA19 | `client.test.ts` | abonnement avec `resubscribe: false` ; `disconnected` (indicateur, actions désactivées, surcouches annulées) ; `ready` donne un nouvel abonnement et un nouvel instantané qui remplace l'état ; `fin` et `not_loaded` relancent avec les délais 1, 2, 5, 10 et 30 s ; `reconnect-error` ; détachement (désabonnement), rattachement ; relecture de `moi` après un changement de membre |
| CA21 | `panneau.test.ts` | bandeau « Nouvelle version » (empreinte injectée différente de `panel.config.version`) ; `protocole` à 2 qui donne la lecture seule ; `hass` réaffecté 100 fois sans nouveau rendu ni nouvel abonnement ; « Menu » qui émet `hass-toggle-menu` |
| CA22 à CA24, CA27 | `vues.test.ts` | filtres par projet, par personne (assigné, ticket de groupe à prendre, idée de l'auteur), par groupe ; recherche avec et sans accents ; couloirs par projet et par personne, avec la propriété « chaque ticket au moins une fois » ; ticket à deux assignés dans deux couloirs ; badge d'en-cours ; statistiques du projet ; blocs « À prendre » ; faits de plus de N jours masqués, ou visibles si `archiver_fait` est faux ; compteur |
| CA25 | `vue-depart.test.ts` | une vue par profil (table 5.5) |
| CA26 | `vues-enregistrees.test.ts` | lecture et écriture par `frontend/get_user_data` et `set_user_data` (fausse connexion) ; repli sur `localStorage` si la commande échoue ; données invalides ignorées ; limite de 20 ; épingler ; références disparues ; menu absent sur l'écran partagé |
| CA30 | `accessibilite.test.ts` | `tabindex` et Entrée ; `aria-label` des boutons d'icône ; région `aria-live` |

La fausse connexion (`test/outils/fausse-connexion.ts`) enregistre les messages envoyés. Elle permet de résoudre ou de rejeter chaque commande, d'émettre `instantane`, `changements` et `fin`, et de déclencher `ready`, `disconnected` et `reconnect-error`. Les données de test utilisent le jeu neutre : Parent A, Parent B, Enfant 1, Enfant 2.

### 10.2 Python (`tests/test_panneau.py`, `pytest-homeassistant`)

| CA | Test |
|---|---|
| CA1 | après `entree_chargee`, `hass.data[frontend.DATA_PANELS]["kanban-familial"]` a `require_admin` à faux, le bon titre, la bonne icône et `component_name == "custom"`. `config["_panel_custom"]` a le bon nom, `embed_iframe` à faux et `module_url` terminé par `?v=` suivi de l'empreinte, recalculée dans le test à partir du fichier. `config["version"]` vaut cette empreinte. |
| CA2 | `recharger()` : le panneau est absent après le déchargement, puis présent, sans erreur dans `caplog` ; deux rechargements de suite ; bundle absent (`DOSSIER_FRONTEND` remplacé par un dossier vide via `monkeypatch`) : erreur journalisée, entrée `LOADED`, aucun panneau, `kanban_familial/tableau` répond |
| CA3 | `hass_client_no_auth` : GET du bundle (200, type JavaScript, `Cache-Control` contenant `max-age=2678400`, contenu identique au fichier) ; GET d'un fichier inconnu (404) |
| CA4 | `test_init.py` : manifeste attendu |
| CA5 | `test_donnees_neutres.py` étendu, avec un test qui vérifie que les nouveaux dossiers sont bien analysés (au moins un fichier `.ts`) |

Sous Windows, on lance ces tests avec `pytest -p shim_windows_pytest` (`developpement/README.md`). La CI Linux fait foi.

---

## 11. Page de démonstration et captures

**Servir :** `cd developpement/frontend && npm run demo` sert la page sur http://localhost:5173/demo/ (serveur Vite, local seulement). Un navigateur intégré peut l'ouvrir et fixer la taille de la fenêtre.

**Contenu :**
- `demo.ts` crée `<kanban-familial-panel>` et lui donne :
  - un faux `hass` : `connection` = le faux serveur, `user`, `language: "fr"`, `themes.darkMode` ;
  - `narrow`, selon la largeur ;
  - `panel = {config: {version: "demo"}}`, et une empreinte injectée identique.
- Le thème clair ou sombre pose les variables HA sur `<html>`.
- `faux-serveur.ts` applique, en mémoire :
  - `subscribe` (résultat, puis `instantane`), en diffusant à tous les onglets ouverts par `BroadcastChannel` : on simule ainsi plusieurs écrans ;
  - `deplacer`, `prendre`, `rendre`, `valider`, `ecarter`, `tableau`, avec les versions ;
  - les droits d'un enfant et la limite d'en-cours, en réutilisant `src/etat/droits.ts` ;
  - `frontend/get_user_data` et `set_user_data`, dans `localStorage`.
- `donnees-demo.ts` reprend les tickets des maquettes avec des dates relatives à aujourd'hui (un en retard, un en attente avec son motif, des idées, des tickets de groupe, des faits récents et un fait de plus de 14 jours, masqué). Les membres sont Claire et Marc (parents), Léa et Inès (enfants), avec des avatars en initiales ; les projets sont ceux par défaut.

**Paramètres d'URL :**

| Paramètre | Valeurs |
|---|---|
| `profil` | `parent` (Claire, défaut), `enfant` (Léa, lié), `ecran`, `lecteur`, `admin` (parent sans membre) |
| `theme` | `clair` (défaut), `sombre` |
| `scenario` | `refus` (le prochain déplacement reçoit `unauthorized`), `conflit` (`version_conflict`), `limite`, `deconnexion` (`disconnected` après 3 s, puis `ready` après 8 s), `lent` (réponses après 2 s) |
| `vue` | `globale`, `projet`, `personne`, `mes-taches` (pour forcer l'écran de départ d'une capture) |

**Captures à joindre à la PR** (`developpement/frontend/captures/P1-c/`, en PNG). Dans la description de la PR, on les référence par leur URL GitHub `…/blob/p1c-panneau-vues/…?raw=true`.

| # | Taille | Contenu |
|---|---|---|
| 1 | 1280 × 800 | vue globale, parent, thème clair |
| 2 | 1280 × 800 | vue globale, thème sombre |
| 3 | 1280 × 800 | vue par projet (Vacances), couloirs par personne |
| 4 | 1280 × 800 | écran partagé : « Qui es-tu ? » |
| 5 | 1280 × 800 | écran partagé après le choix : vue du groupe Enfants, « À prendre », « C'est moi ! » |
| 6 | 1280 × 800 | dialogue « Mettre en attente » |
| 7 | 1280 × 800 | refus : carte remise en place et message « Action refusée » |
| 8 | 390 × 844 | téléphone : « Mes tâches » d'un parent, avec « À valider » et les onglets |
| 9 | 390 × 844 | téléphone : vue globale, onglet En cours, indicateur « Connexion perdue » |

---

## 12. Cas limites tranchés (du côté prudent)

| # | Cas | Décision |
|---|---|---|
| CL1 | `hass` réaffecté sans cesse | aucun rendu ni réabonnement ; seule une nouvelle `connection` relance le client |
| CL2 | Réponse et événement `changements` dans un ordre quelconque | règle de version croissante, et pierres tombales pour les tickets retirés |
| CL3 | Commande envoyée puis connexion perdue | annulation de la surcouche et message « Connexion perdue » ; le nouvel instantané dira ce qui a été enregistré. Pas de nouvel essai automatique. |
| CL4 | Ticket modifié ou retiré pendant qu'on le glisse | glissement annulé, avec un message |
| CL5 | Ticket modifié pendant que le dialogue du motif est ouvert | on envoie quand même avec la version connue ; le serveur répond `version_conflict`, et la carte revient |
| CL6 | Écran partagé : délai écoulé pendant un dialogue ou un glissement | tout est fermé ou annulé **sans envoi**, puis retour au sélecteur |
| CL7 | Enfant choisi supprimé, ou passé parent | retour au sélecteur |
| CL8 | `moi` périmé (liaison changée, option des écrans partagés modifiée) | `moi` est relu après tout changement de membre. L'option des écrans partagés ne publie aucun événement : le changement est pris en compte au prochain abonnement (reconnexion, rechargement). Entre-temps, le serveur refuse ce qui n'est plus permis (R7). |
| CL9 | Dépôt dans un autre couloir (personne ou projet) | interdit : la carte revient, sans commande. Changer d'assigné ou de projet se fera par la fiche (P1-d). |
| CL10 | Dépôt dans une zone qu'on sait interdite (droits, limite) | aucune commande ; la zone était grisée pendant le glissement |
| CL11 | Ticket à plusieurs assignés en vue par personne | affiché dans chaque couloir. Le glisser change le statut du ticket, donc dans tous les couloirs. |
| CL12 | `archiver_fait` faux | tous les faits sont visibles (le réglage de l'utilisateur prime) |
| CL13 | Fait sans `fait_le` (impossible selon les invariants de P1-a) | visible |
| CL14 | Projet archivé | absent des onglets et des puces ; ses tickets visibles restent dans la vue globale, avec la mention « archivé » dans les couloirs par projet |
| CL15 | Ticket dont le projet, l'assigné ou le groupe est inconnu de l'état (course entre événements) | affiché avec « Projet inconnu », sans avatar, ou avec le nom du groupe à la place ; aucune exception |
| CL16 | Avatar `mdi:…` et `<ha-icon>` non défini (page de démo, chargement précoce) | initiales sur la couleur du membre |
| CL17 | Égalité d'`ordre` entre voisins | départage par `cree_le` puis `id` ; voir R9 |
| CL18 | Parent qui utilise la tablette | il a les droits de l'enfant choisi (P1-b) : c'est voulu |
| CL19 | Clic ou glissement d'une carte en cours d'envoi | désactivé jusqu'à la réponse |
| CL20 | Écran partagé sans enfant choisi | lecture seule (pas de création dans ce lot) |
| CL21 | `frontend/get_user_data` indisponible ou en erreur | repli sur `localStorage`, sans message à l'utilisateur ; une écriture qui échoue est signalée par « Vue non enregistrée. » |
| CL22 | Bundle d'une version, serveur d'une autre | bandeau « Nouvelle version » (empreinte) ; `protocole` différent : lecture seule |
| CL23 | Plus de 20 vues, nom vide ou trop long | refusé dans le dialogue, avec un message |
| CL24 | Descriptions et titres avec HTML ou markdown | affichés en texte brut |

---

## 13. Risques

| # | Risque | Hypothèse retenue et parade |
|---|---|---|
| R1 | Le bundle construit sous Windows diffère de celui de Linux, et le job `frontend` échoue | LF partout (`.gitattributes` existant et `.editorconfig`), versions exactes, Node 26, pas de source map. En cas d'écart, l'artefact de la CI montre la différence ; dernier recours : `minify: false`. |
| R2 | `package-lock.json` sans les binaires optionnels Linux (bogue connu de npm quand le lockfile est généré sur une autre plateforme avec un `node_modules` existant) | lockfile généré depuis un dossier propre, présence de `…linux-x64…` vérifiée avant le commit ; la CI échoue tôt sinon |
| R3 | Glisser au doigt dans la WebView de Companion ou le navigateur de la tablette : menu contextuel, sélection, défilement | `touch-callout`, `user-select`, `contextmenu` bloqué, `touchmove` non passif. Alternatives sans glisser (« Déplacer vers… », boutons). Essai sur un vrai appareil : **non vérifié** (pas d'instance de test, carte l06). |
| R4 | API internes du frontend HA : `hass-toggle-menu`, `<ha-icon>`, `frontend/*_user_data` | chacune a un repli (bouton sans effet, initiales, `localStorage`). La présence de `hass-toggle-menu` a été vérifiée dans le frontend HA, branche `dev`. |
| R5 | Un administrateur change `require_admin` du panneau dans l'interface (`frontend/update_panel`), et la tablette ne le voit plus | à documenter dans `developpement/README.md` (« ne pas réserver le panneau aux administrateurs ») |
| R6 | HA garde l'ancien élément du panneau après une mise à jour | `definir()` sans double définition, et bandeau « Nouvelle version » |
| R7 | `moi` périmé après une modification des écrans partagés | le serveur refuse. Au besoin, P1-d pourra publier un événement. |
| R8 | Un identifiant minifié du bundle tombe sur un prénom interdit (mot entier « tom », « lea »…), et le test des données neutres échoue | très peu probable (noms de une ou deux lettres). Sinon, `build.minify` avec `mangle` désactivé pour les noms de premier niveau, ou `minify: false`. |
| R9 | Précision de `ordre` (flottants) après de très nombreuses insertions au même endroit, ou égalités | environ 50 insertions successives entre deux entiers avant l'égalité, ce qui est improbable dans un tableau familial. En cas d'égalité, départage stable. Une renumérotation côté serveur pourra venir plus tard. |
| R10 | Fuseau du navigateur différent de celui de HA | même maison, même fuseau. Les échéances sont des dates locales sans fuseau. |
| R11 | Le panneau et la future carte (P3-c) définissent les mêmes éléments `kf-…` dans le même document | `definir()` protège des exceptions. P3-c devra partager le bundle, ou prendre un autre préfixe : à noter dans l'analyse de P3-c. |
| R12 | La nouvelle dépendance `http` modifie le chargement de l'entrée dans tous les tests existants | le plugin désactive le serveur (`disable_http_server`), et P1-b charge déjà `http`. Lancer toute la suite dès l'étape 3. |
| R13 | jsdom ne fait pas de mise en page : les tests de composants ne vérifient ni les tailles ni les débordements | captures sur la page de démonstration ; contrôle visuel en relecture |
| R14 | Le bundle est public (statique sans authentification) | il ne contient que du code ; le dépôt sera public de toute façon |
| R15 | Vite 8 et Rolldown : minificateur récent | version exacte épinglée ; repli `minify: false`, puis Rollup |

---

## 14. Non vérifié (demande une vraie instance de HA)

- L'apparition de « Kanban » dans la barre latérale pour un parent non administrateur et pour le compte de la tablette.
- Le chargement du module avec `?v=` et l'effet sur le cache de Companion.
- Le bouton Menu (`hass-toggle-menu`) sur un écran étroit.
- `<ha-icon>` dans le panneau.
- Le thème réel de l'utilisateur.
- Le glisser au doigt sur la tablette de 10 pouces et sur un téléphone par Companion.
- La reconnexion après une veille de la tablette ou un redémarrage de HA, avec plusieurs écrans abonnés.
- `frontend/set_user_data` avec le compte de la tablette.

Les tests et la page de démonstration couvrent la logique. Le reste va dans « non vérifié » de la PR, jusqu'à l'instance de test (carte l06).

---

## 15. Questions pour l'utilisateur

L'orchestrateur avance avec les replis indiqués.

- **Q1 : délai d'inactivité de la tablette.** Au bout de combien de temps sans toucher l'écran la tablette revient-elle à « Qui es-tu ? » ?
  *Repli :* **2 minutes**, en constante. On pourra en faire un réglage dans les Paramètres (P1-d) si le délai ne convient pas.
- **Q2 : le test qui interdit les prénoms d'exemple.** Le 28/11, vous avez demandé d'utiliser Claire, Marc, Léa, Tom et Inès dans les tests et les exemples. Or un test de P1-a interdit justement ces cinq prénoms dans le code et les tests, qui utilisent donc « Parent A », « Enfant 1 »… Faut-il assouplir ce test ?
  *Repli :* on garde le test tel quel, et on l'étend au code du panneau. Les prénoms d'exemple ne figurent que dans la page de démonstration et sur les captures d'écran.
- **Q3 : vues enregistrées par compte ou pour toute la famille.**
  *Repli :* chaque compte HA a ses propres vues (téléphone de chaque parent, tablette), stockées par Home Assistant sans toucher aux données du Kanban. Des vues partagées par toute la famille demanderaient un stockage dans l'intégration, dans un lot ultérieur.

Aucune autre question n'est bloquante : les autres choix sont des hypothèses de travail, listées en sections 3, 12 et 13.

---

## 16. Sources

**Documentation officielle de Home Assistant**
- « Creating custom panels » : https://contributors.home-assistant.io/frontend/custom-ui/panel/ (redirigée depuis developers.home-assistant.io/docs/frontend/custom-ui/creating-custom-panels/)
- « Extending the WebSocket API » : https://contributors.home-assistant.io/frontend/extending/websocket-api/ (déjà citée par P1-b)
- « Making http path registration async safe with `async_register_static_paths` » : https://developers.home-assistant.io/blog/2024/06/18/async_register_static_paths

**Code de HA 2026.11.3, lu dans le paquet installé** (`developpement/.venv/Lib/site-packages/homeassistant/`)
- `components/panel_custom/__init__.py` : `async_register_panel`, paramètres et valeurs par défaut ; `manifest.json` (dépendance `frontend`)
- `components/frontend/__init__.py` : `async_register_built_in_panel` (`ValueError` si le panneau existe), `async_remove_panel(warn_if_unknown=)`, `async_panel_exists`, `websocket_get_panels` (filtre `require_admin`), `websocket_update_panel` ; import différé de `hass_frontend` ; `manifest.json` (dépendances et `home-assistant-frontend==20261028.8`)
- `components/frontend/storage.py` : `frontend/set_user_data`, `frontend/get_user_data` et `frontend/subscribe_user_data`
- `components/http/server.py` : `StaticPathConfig`, `async_register_static_paths` ; `components/http/static.py` : `CachingStaticResource`, `CACHE_TIME` de 31 jours
- `setup.py` : `_async_process_dependencies` (`after_dependencies`)
- `pytest_homeassistant/plugins.py` : `disable_http_server`, `hass_client_no_auth`, `hass_ws_client`

**hassfest**
- `script/hassfest/dependencies.py`, étiquette 2026.11.3 : `ALLOWED_USED_COMPONENTS` (contient `frontend`, `panel_custom` et `websocket_api`, mais pas `http`) et `_validate_dependency_imports` : https://github.com/home-assistant/core/blob/2026.11.3/script/hassfest/dependencies.py

**Frontend HA et `home-assistant-js-websocket`**
- `home-assistant-js-websocket`, `lib/connection.ts` : `subscribeMessage` (`resubscribe`, vrai par défaut), événements `ready`, `disconnected` et `reconnect-error`, `ERR_CONNECTION_LOST` : https://github.com/home-assistant/home-assistant-js-websocket/blob/master/lib/connection.ts
- frontend HA, `src/layouts/home-assistant-main.ts` : écouteur `hass-toggle-menu` : https://github.com/home-assistant/frontend/blob/dev/src/layouts/home-assistant-main.ts

**Outils frontend**
- Lit, licence BSD-3-Clause (`packages/lit/package.json`) : https://github.com/lit/lit/blob/main/packages/lit/package.json
- Vite 8 (Rolldown), annonce du 12/03/2026 : https://vite.dev/blog/announcing-vite8 ; Vite 8.1 : https://vite.dev/blog/announcing-vite8-1 ; maturité du minificateur de Rolldown : https://theregister.com/2026/03/16/vite_8_rolldown

---

## 17. Écarts constatés au développement (28/11/2026)

### 17.1 Écarts au plan, et pourquoi

| # | Analyse | Réalisé | Raison |
|---|---|---|---|
| E1 | Chaque composant `kf-*` a sa racine d'ombre (3.5) | Les composants `kf-*` rendent **dans la racine d'ombre du panneau** (`ElementLeger`, `createRenderRoot` = l'élément). Seul `kanban-familial-panel` a une racine d'ombre, avec tous les styles (`theme.ts`). | Une seule racine : le contrôleur de glissement relève zones et cartes par un simple `querySelectorAll`, les tests interrogent une seule racine, et les styles ne sont déclarés qu'une fois. L'encapsulation vis-à-vis de HA reste assurée par la racine du panneau. |
| E2 | Arborescence 4.1 | Fichiers ajoutés : `composants/contexte.ts` (contexte partagé et actions), `composants/element-leger.ts`, `composants/dialogue.ts` (ouverture des `<dialog>`, repli jsdom), `composants/kf-menu-vues.ts` (le menu « Vues » est un petit dialogue à part, pas un bloc de `kf-entete`) ; `test/outils/monter.ts` et `test/outils/glisser.ts`. | Lisibilité ; même comportement. |
| E3 | TypeScript, « dernière version » | **TypeScript 6.0.3**, pas 7.0.2 (dernière au 28/11/2026) | `typescript-eslint` 8.74 exige TypeScript `<6.1`. |
| E4 | Script `demo` : `vite --open /demo/` | `vite --port 5173 --strictPort`, sans ouvrir de navigateur ; la page est sur http://localhost:5173/demo/ | Port fixe demandé ; pas de lancement de navigateur depuis un script. |
| E5 | `vite.config.ts` | Chemins relatifs au dossier `frontend/` (les scripts npm y tournent), sans `node:url` | Évite la dépendance `@types/node` pour typer la configuration. |
| E6 | Minification | `build.rolldownOptions.output.minify: true` en plus de `build.minify` | En mode bibliothèque au format `es`, Vite ne retire pas les espaces. Bundle de 125,7 Ko, déterministe (17.3). |
| E7 | Grille : `align-items: start` (maquette) | `align-items: stretch` : les cinq colonnes ont la hauteur de la plus longue | Constaté sur la démonstration : on ne pouvait pas déposer sous la dernière carte d'une colonne courte. |
| E8 | Paramètres d'URL de la démonstration (11) | En plus : `enfant` (enfant déjà choisi sur l'écran partagé), `onglet` (colonne sur téléphone), `ouvrir` (`attente`, `apercu`, `refus`, `menu`), `projet`, `regrouper`, `narrow`, et le scénario `hors-ligne` (coupure sans retour). Disposition téléphone de la démo : largeur ≤ 870 px, comme `narrow` dans HA. | Rendre chaque capture accessible par une seule URL. |
| E9 | Client : nouvel essai après un échec d'abonnement | Si l'échec est une **perte de connexion** (code 3), le client attend `ready` au lieu de programmer un essai ; nouvel état `session_expiree` pour `reconnect-error`. | Éviter deux abonnements simultanés (minuterie et `ready`). |
| E10 | « Déplacer vers… », « Go », « Fini » | Ordre omis : le serveur place le ticket en fin de colonne (`_fin_de_colonne`). | Pas de position visée pour ces actions. |
| E11 | « Je le rends » | Affiché sur les cartes de l'acteur dans son propre couloir (vue par personne), dans la liste du téléphone et dans l'aperçu. | Les « propres tickets » de l'acteur, comme le prévoit 5.5. |
| E12 | En retard : « En retard · 12 nov. » | L'heure est ajoutée si elle existe (« En retard · 28 nov. à 18:00 ») | Un ticket du jour dont l'heure est passée serait sinon peu clair. |
| E13 | Idée sans auteur (écran partagé, admin non lié) | « Idée proposée » au lieu de « Proposée par X » | `cree_par` est nul. |
| E14 | Plan de tests 10.2 | Deux tests Python de plus dans `test_panneau.py` : bundle autonome (aucun `import`, ni CDN, ni source map, ni chemin absolu, LF) et présence de l'avis BSD de Lit (CA6, CA8). Le glisser-déposer est aussi testé de bout en bout dans jsdom, par des événements de pointeur et des rectangles simulés. | Couvrir CA6 et CA8 par un test, et le contrôleur au-delà des fonctions pures. |
| E15 | Nombres des colonnes en mode couloirs | Ils comptent les tickets distincts présents dans les couloirs (sans les tickets « à prendre », qui sont dans leurs blocs). | Constaté sur la démonstration. |
| E16 | `README.md` à la racine | Mis à jour : il disait encore « le code n'est pas encore commencé ». | Plan technique, étape 15. |

### 17.2 Vérifications

- `npm ci`, `npm run lint`, `npm run typecheck`, `npm test` (19 fichiers, 197 tests) et `npm run build` passent sous Windows (Node 26.13.0, npm 11.20.0).
- `package-lock.json` régénéré depuis un dossier propre : il contient `@rolldown/binding-linux-x64-gnu` et `lightningcss-linux-x64-gnu` (R2).
- pytest : 652 tests passent sous Windows (`-p shim_windows_pytest`) ; ruff propre.
- Glisser-déposer à la souris essayé dans un vrai Chromium (navigateur intégré, page de démonstration) : la carte change de colonne et la commande est appliquée.

### 17.3 Reproductibilité du bundle

- Deux constructions de suite : même SHA-256 (`81b0ef79…5eb4`).
- Construction depuis une copie propre placée ailleurs sur le disque (`npm ci`, autre chemin absolu) : même SHA-256. Aucun chemin, aucune date, aucun CR dans le bundle (vérifié aussi par `test_bundle_autonome`).
- **Non vérifié localement :** l'identité avec une construction Linux. C'est le job `frontend` de la CI qui le vérifie ; en cas d'écart, il dépose le bundle construit en artefact.

### 17.4 Non vérifié

En plus de la section 14 : le job `hassfest` (lancé seulement en CI), la construction sous Linux (17.3), le défilement automatique pendant un glissement (non testé dans jsdom, qui ne fait pas de mise en page) et les captures de la section 11, que l'orchestrateur prend sur la page de démonstration.

### 17.5 Relecture, tour 1 (28/11/2026)

Chaque correction a son test, qui échouait avant elle (sauf mention contraire).

| # | Constat | Décision |
|---|---|---|
| 1 | Écran partagé : au détachement, l'enfant choisi restait, sans délai d'inactivité ; au rattachement, la tablette agissait encore en son nom. | **Corrigé.** `disconnectedCallback` appelle `_ecran.oublier()` : retour à « personne », `au_nom_de` à null. Test : choisir un enfant, `remove()`, `appendChild()` → « Qui es-tu ? », et une écriture part sans `au_nom_de`. |
| 2 | Le code « connexion perdue » n'était lu qu'au premier niveau. | **Corrigé.** `codeErreur` et le message lisent aussi `error.code` et `error.message` (forme `{type: "result", success: false, error: {code: 3, …}}` de home-assistant-js-websocket), et le nombre 3 brut (levé quand la socket est fermée). La fausse connexion fournit `PERTE_CONNEXION` (forme réelle) et `PERTE_CONNEXION_BRUTE`. Les tests `client.test.ts` (abonnement perdu, commande perdue) et `deplacements.test.ts` (refus « connexion perdue ») échouaient avec l'ancien code ; nouveau `test/erreurs.test.ts`. |
| 3 | Glisser au doigt : écouteur `touchmove` non passif posé trop tard (au `pointerdown`). | **Corrigé.** `touchstart` et `touchmove` non passifs posés sur l'hôte dès `hostConnected`, retirés à `hostDisconnected` ; `preventDefault` seulement à l'état « glisse » (pas pendant l'appui de 300 ms, pour que le défilement reste possible). L'écouteur de `window` posé pendant le geste est retiré. Tests jsdom de l'enregistrement et du comportement. **La validation réelle (Chromium sur tablette ou téléphone) se fera sur appareil (carte l06).** |
| 4 | Réordonner à la souris ouvrait l'aperçu après le dépôt (click envoyé à la carte capturée). | **Corrigé.** Après un vrai glissement, le contrôleur ignore le click suivant (`CLIC_IGNORE_MS` = 400 ms au plus, écouteur en capture sur `window`). Décision : seul un click **sur la carte du ticket glissé** est ignoré. Une première version qui ignorait tout click a fait échouer deux tests existants (bouton Fermer d'un message, dialogue « En attente » ouvert par le dépôt) : sans click du navigateur après le dépôt (toucher), le premier vrai clic de l'utilisateur aurait été perdu. Tests : glisser puis click → pas d'aperçu ; un clic simple ouvre toujours l'aperçu. |
| 5 | Prénoms d'exemple dans `frontend/README.md`. | **Corrigé.** Formulations neutres et renvoi à `demo/donnees-demo.ts`. `test_donnees_neutres.py` analyse aussi `frontend/*.md` (sans les sous-dossiers : démo et captures). |
| 6 | À `fin`, la fonction de désabonnement était oubliée sans être appelée. | **Corrigé.** Appel, erreur ignorée, puis oubli ; `arreter()` ne désabonne pas une seconde fois. |
| 7 | Vues enregistrées : repli local sur toute erreur, pas de relecture, écrasement possible avant la fin de la lecture. | **Corrigé.** Repli sur localStorage seulement sur `unknown_command`. Erreur passagère : `charger()` renvoie `null`, la liste reste « non lue » et `enregistrer()` refuse (rien n'est écrit, ni serveur ni localStorage). Relecture à l'événement `ready` de la connexion. Toute écriture attend la lecture en cours et calcule la nouvelle liste à partir de la liste lue ; si la liste reste illisible, « Vue non enregistrée. ». |
| 8 | `<select>` de l'en-tête lié par `?selected`. | **Corrigé.** `.value=${live(choix)}` : `live` compare à la valeur réelle du `<select>` (un simple `.value` ne se réappliquerait pas quand l'utilisateur a changé la liste sans que le choix calculé change, par exemple « Par personne » qui ouvre « Mes tâches »). `?selected` est gardé pour le premier rendu et pour une option ajoutée dans le même rendu (Lit pose la valeur avant les options). |
| 9 | `_glisse` remplacé à chaque mouvement du pointeur. | **Corrigé.** Remplacé seulement si la zone ou l'index change. |
| 10 | Rôles ARIA incohérents dans la grille des couloirs. | **Corrigé.** Rôles de tableau gardés : `rowheader` sur l'en-tête de chaque couloir, `cell` sur chaque colonne. |
| 11 | Messages laissés au retour au sélecteur ; minuteries actives après détachement. | **Corrigé.** Les messages se ferment au retour au sélecteur ; au détachement, ils se ferment et leurs minuteries sont coupées (`vi.getTimerCount()` à 0). |
| S1 | Tests de traversée des fichiers statiques. | **Fait.** `../manifest.json` et variantes encodées (`%2e%2e`, `%2E%2E`, `..%2f`, `%2e%2e%2f`, `..%5c`) → 400, 403 ou 404, jamais le manifeste ; URL envoyée sans normalisation (`yarl`, `encoded=True`), avec un témoin qui sert bien le bundle par la même construction. Ces tests passaient déjà : ils protègent contre une régression. |
| S2 | `\bimport\s*\(` dans `test_bundle_autonome`. | **Fait.** |
| S3 | Disponibilité de « Mes tâches » quand `moi` change. | **Fait.** Quand le profil ou le membre lié change, le bandeau « sans membre » est recalculé ; la vue courante n'est pas touchée. L'option « Mes tâches » de la liste du téléphone était déjà calculée en direct : le test « administrateur lié ensuite » passait avant, il reste comme test de non-régression. |

Vérifications après ce tour (Windows) : `npm run lint` et `npm run typecheck` propres, `npm test` 20 fichiers et 220 tests, `npm run build` (bundle de 128,8 Ko) ; deux constructions de suite donnent le même SHA-256 (`f22a28ea…8fda`), identique au bundle commité. pytest : 658 tests ; ruff propre. Identité avec la construction Linux : vérifiée par la CI au prochain envoi.

### 17.6 Relecture, tour 2 (29/11/2026)

| # | Constat | Décision |
|---|---|---|
| M1 | Échec d'enregistrement d'une vue invisible pendant que le menu est ouvert : la nouvelle liste restait affichée, et la notification passait derrière le `<dialog>` modal. | **Corrigé.** En cas d'écriture refusée, `_sauverVues` remet la liste d'avant (seulement si rien ne l'a changée entre-temps, pour ne pas défaire une écriture suivante réussie) et renvoie « Vue non enregistrée. ». Le menu l'affiche pour enregistrer, épingler et supprimer (`surEpingler` et `surSupprimer` renvoient désormais un message ou null). La vue courante ne change qu'en cas de succès. La notification n'est émise que si le menu a été fermé entre-temps. Test : écriture refusée → erreur dans le menu, liste, épingle et onglets inchangés, aucune notification ; l'écriture repasse → l'erreur disparaît. Il échouait avant la correction. |
| M2 | Le cas `../manifest.json` du test de traversée ne visait pas la route statique : `URL.join` résolvait `..`, la requête partait vers `/manifest.json`. | **Corrigé.** URL construite d'un seul tenant (`URL(f"{client.make_url('')}{URL_STATIQUE}/{suite}", encoded=True)`) ; le test vérifie que `raw_path` (de l'URL et de `request_info`) contient la séquence visée. Les six cas passent : la route statique refuse bien `..`. |
| S1 | Écouteur `touchstart` non passif inutile. | **Fait.** Seul `touchmove` non passif est posé dès `hostConnected` ; le test vérifie qu'aucun `touchstart` non passif n'est posé sur l'hôte (l'écouteur d'activité du panneau, passif, reste). **À confirmer sur appareil (carte l06)** : le blocage du défilement pendant un glissement au doigt. |
| S2 | Lecture des vues sans délai : une écriture pouvait attendre sans fin. | **Fait.** `StockageVues.charger()` abandonne au bout de `DELAI_LECTURE_VUES` (10 s, horloge injectable du panneau) : la liste reste « non lue », aucune écriture, et la réponse tardive est ignorée. Une écriture attend au plus la lecture en cours puis une relecture (20 s), avant « Vue non enregistrée. ». Tests avec minuteries simulées : stockage seul (expiration, réponse tardive ignorée, minuterie annulée quand la lecture répond) et panneau (erreur dans le menu, rien n'est écrit). |

Vérifications après ce tour (Windows) : `npm run lint` et `npm run typecheck` propres, `npm test` 20 fichiers et 223 tests, `npm run build` (bundle de 129,24 Ko) ; deux constructions de suite donnent le même SHA-256 (`3ea6edc0…eb8f`), identique au bundle commité. pytest : 658 tests ; ruff propre (check et format).
