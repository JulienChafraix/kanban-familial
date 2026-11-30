# Analyse du lot P3-c : la carte Lovelace pour la tablette murale

Lot P3-c du Kanban familial, carte **d11** (carte Lovelace pour la tablette murale).
Analyse rédigée le 30/11/2026 sur la branche `p3c-carte-murale`, tirée de `main` à 29a093f (P1-a à P3-b fusionnés), plus le commit de conception db9ce89.

**Version cible unique : HA 2026.11.3.** Les tests Python tournent sous Python 3.14 avec `pytest-homeassistant==2026.11.3`. Le frontend se construit avec Node 26 et npm 11. Les trois jobs de la CI restent bloquants : `tests`, `hassfest` et `frontend` (fichiers construits identiques à la construction Linux). L'intégration passe en **0.9.0**. **Le stockage ne change pas (1.7), l'API non plus** (36 commandes, protocole 1) : ce lot est un lot d'interface, avec une seule modification côté serveur, l'enregistrement du module de la carte.

**Sources lues :**
- `CLAUDE.md`, `developpement/brief-commun.md` (en entier, avec le résumé des échanges), `developpement/brief-P3-c.md`, `developpement/README.md`, `developpement/frontend/README.md` ;
- les analyses `P1-c.md` (client WebSocket, reconnexion, sélecteur « Qui es-tu ? », délai de 2 minutes, bandeau « nouvelle version »), `P2-b.md` (lien `/kanban-familial/ticket/<id>`), `P3-b.md` (format ; mode enfants, `kf-vue-enfants` « conçu pour être repris par la carte de P3-c », écart E1) ;
- le code : `custom_components/kanban_familial/__init__.py`, `panneau.py`, `manifest.json`, `tests/test_panneau.py`, `tests/test_donnees_neutres.py` ; `frontend/vite.config.ts`, `package.json`, `src/kanban-familial-panel.ts` (en entier), `src/definir.ts`, `src/api/client.ts`, `src/api/connexion.ts`, `src/etat/ecran-partage.ts`, `src/etat/mode-enfants.ts`, `src/etat/vues.ts`, `src/etat/vues-enregistrees.ts`, `src/etat/temps.ts`, `src/composants/contexte.ts`, `element-leger.ts`, `kf-tableau.ts`, `kf-vue-enfants.ts`, `kf-apercu.ts`, `kf-entete.ts`, `kf-qui-es-tu.ts`, `src/glisser/controleur.ts`, `src/theme.ts` ; `test/outils/fausse-connexion.ts` et `monter.ts` ; `.github/workflows/ci.yml` ;
- dans `conception/conception.html` : sections 5 (architecture), 7 (vues, mode enfants), 10 (feuille de route) et 11 (questions, décisions) ;
- les maquettes, lues seulement : `Tablette.dc.html` (en entier) et `VueEnfants.dc.html` (par l'analyse P3-b) ;
- les sources de HA 2026.11.3 dans le venv de référence (`homeassistant/components/frontend/__init__.py`, `homeassistant/components/http/static.py`) et la documentation officielle (section 15).

**Question bloquante du brief :** aucune.

**Prénoms.** Le code et les tests gardent le jeu neutre (Parent A, Parent B, Enfant 1, Enfant 2 ; `parent_a`, `enfant_1`…). `tests/test_donnees_neutres.py` doit rester vert. Les prénoms fictifs des maquettes ne vont que dans `frontend/demo/` et les captures. Les exemples YAML de `developpement/README.md` n'utilisent que des identifiants de projets et de groupes (`maison`, `quotidien`, `enfants`). Aucun vrai prénom nulle part.

---

## 1. Contexte

La tablette murale de 10 pouces (1280 × 800, allumée en permanence, compte HA dédié « écran partagé ») doit pouvoir afficher le Kanban **dans un tableau de bord**, à côté d'autres cartes (météo, agenda…). Le panneau reste l'outil complet ; la carte montre le tableau, permet les gestes du quotidien (glisser, « C'est moi », gros boutons du mode enfants) et renvoie au panneau pour le reste.

| Décision qui s'applique | Source |
|---|---|
| Carte `custom:kanban-familial-card`, chargée automatiquement par l'intégration, sans ressource Lovelace à ajouter | brief P3-c |
| Réutiliser les composants du panneau (colonnes, cartes, mode enfants, « Qui es-tu ? ») sans les dupliquer ; même bundle ou bundle frère, au choix de l'analyste | brief P3-c |
| Options : vue (globale, projet, personne ou groupe, vue enregistrée), filtres, colonnes affichées, mode enfants (auto, oui, non), taille (compacte, confortable) ; éditeur visuel en français ; configuration par défaut raisonnable | brief P3-c |
| Gestes : glisser au doigt, « C'est moi », mêmes droits que le panneau ; toucher une carte ouvre l'aperçu ; un lien mène au panneau pour l'édition complète (parents) | brief P3-c |
| Grille des tableaux de bord « sections » : taille conseillée | brief P3-c |
| Reconnexion silencieuse (P1-c) vérifiée dans une carte ; retour automatique à la vue de départ et à « personne » après un délai réglable ; pas de minuterie gourmande ; animations arrêtées hors de la vue ; mémoire stable sur des jours | brief P3-c |
| Mode nuit hors lot | brief P3-c |
| La tablette est un écran partagé : droits d'un enfant, agit au nom de l'enfant choisi ; les droits sont vérifiés côté serveur, l'interface masque | brief commun (28/11) ; P1-b |
| Mode enfants : il habille, ne change aucun droit ; « La carte Lovelace (P3-c) aura son propre réglage (auto, oui, non), sur le même modèle » | brief commun ; analyse P3-b, 3.9.1 |
| `kf-vue-enfants` conçu pour être repris par la carte ; la disposition « une enfant à la fois » de la maquette `Tablette` renvoyée à P3-c (E1) | analyse P3-b, 3.9.2 et section 12 |
| Le panneau n'utilise que `hass.connection` (abonnement `kanban_familial/subscribe`, réabonnement géré par le client, délais croissants si `not_loaded`) | analyse P1-c ; `src/api/client.ts` |
| Écrans : tablette et téléphones comptent autant ; plusieurs écrans abonnés, reconnexions fréquentes | brief commun (28/11) |
| Le lien d'une notification ouvre l'**aperçu** (`/kanban-familial/ticket/<id>`), confirmé le 30/11/2026 | brief commun ; P2-b |
| Captures rangées dans `developpement/frontend/captures/<lot>/`, prénoms d'exemple seulement | brief commun |

---

## 2. Périmètre

### 2.1 Dans le lot

1. **Socle partagé** : extraction, sans changement de comportement, de la logique commune du panneau (client, état, écran partagé, mode enfants, déplacements, glisser, aperçu, dialogues) dans une classe de base que le panneau et la carte étendent (3.1).
2. **Chargement** : un petit module chargeur `kanban-familial-carte.js`, enregistré par l'intégration avec `frontend.add_extra_js_url`, qui définit la carte et importe **à la demande** le bundle unique du panneau (3.2).
3. **La carte** `custom:kanban-familial-card` : contrat Lovelace complet (3.3), options et schéma validé (3.4), rendu classique et mode enfants (3.6).
4. **La disposition « un enfant à la fois »** de la maquette `Tablette`, pour la carte (3.7) : écart E1 de P3-b soldé.
5. **L'éditeur visuel** en français (`getConfigElement`) et la configuration par défaut (`getStubConfig`) (3.5).
6. **Gestes et droits** identiques au panneau ; aperçu au toucher ; lien « Modifier dans le Kanban » pour les parents, qui ouvre la fiche dans le panneau (nouvelle route `/kanban-familial/ticket/<id>/modifier`) (3.8, 3.12).
7. **Tablette allumée en permanence** : connexion et reconnexion (3.9), retour automatique réglable (3.10), visibilité et performance (3.11), bandeau « nouvelle version » (3.13), test de non-fuite (6.3).
8. **Démonstration** d'un tableau de bord type à 1280 × 800 et captures (section 7).
9. **Documentation** : exemple YAML dans `developpement/README.md`, `frontend/README.md`, conception, brief commun (section 11).

### 2.2 Hors lot

| Élément | Lot, ou raison |
|---|---|
| Paquet HACS, guide d'installation | P4 (brief) |
| Mode nuit (extinction ou baisse de l'écran) | brief : relève de la tablette ou de HA ; piste en section 13 |
| Création d'un ticket depuis la carte par un parent ; fiche, Paramètres, « Idées à valider », menu des vues enregistrées | le panneau reste l'outil complet (brief) ; un lien y mène. Seul « J'ai une idée » des enfants reste dans la carte, en mode enfants |
| Interrupteur du mode enfants dans la carte | la configuration de la carte en tient lieu (3.6.4) |
| Disposition « un enfant à la fois » dans le panneau | le panneau suit `VueEnfants` (P3-b) ; le composant est réutilisable si la famille le demande |
| Abonnement partagé entre plusieurs cartes d'une même page | une carte par tableau de bord est le cas visé ; voir 3.9 et R9 |
| Rechargement automatique de la page après une mise à jour | bandeau seulement (3.13) ; à proposer après la mise en service |
| Hauteur fixe réglable hors tableaux de bord « sections » | non demandé ; en disposition « masonry », la carte prend la hauteur de son contenu (R10) |
| Mode « kiosque » (masquer la barre de HA) | relève de la tablette ou d'un module tiers |

---

## 3. Choix argumentés

### 3.1 Le code : un socle commun au panneau et à la carte

**Constat.** `src/kanban-familial-panel.ts` (1 495 lignes) porte toute l'orchestration : client WebSocket, état, écran partagé, mode enfants, félicitations, messages, déplacements optimistes, glisser-déposer, aperçu, dialogues, vues, plus ce qui est propre au panneau (fiche, Paramètres, vues enregistrées, lien de notification, « À valider »). Les composants `kf-*` sont légers (`ElementLeger`, sans racine d'ombre) et rendent dans la racine d'ombre de l'élément racine, dont ils reçoivent les styles ; le glisser cherche ses zones dans cette racine.

**Choix : une classe de base `KanbanSocle`** (`src/socle/kanban-socle.ts`, abstraite, étend `LitElement`), étendue par le panneau et par la carte.

| Va dans le socle | Reste dans le panneau | Propre à la carte |
|---|---|---|
| `hass` (setter sans rendu, redémarrage du client sur changement de connexion), `ClientKanban`, `_surInstantane`, `_surChangements`, `_surMoi`, `_majEtat` ; écran partagé (`EcranPartage`, `_choisirEnfant`, `_retourSelecteur`) ; mode enfants (`_modeEnfantsActif` lit un **choix** fourni par la sous-classe) ; félicitations ; messages ; `GestionDeplacements`, `ControleurGlisser`, `_deposer`, `_zoneAutorisee` ; `_agir`, `_prendrePour`, `_demanderDeplacement`, attente et confirmation ; `_contexte`, `_contenu` (vues), `_ecranPlein` (idée, étoiles) ; observateur de taille, minuterie de `_maintenant`, écouteurs d'activité ; bandeaux communs (protocole, lecture seule, sans membre) | fiche (`_fiche`, `_ouvrirCreation`, `_apiFiche`) ; Paramètres ; vues enregistrées (`StockageVues`, menu) ; lien `/ticket/<id>` ; « À valider » ; interrupteur du mode enfants et `localStorage` ; bandeau de version via `panel.config.version` ; rendu de l'en-tête complet | configuration ; retour automatique ; visibilité ; `ha-card` ; en-tête réduit ; disposition « un enfant à la fois » ; écrans pleins en dialogue ; aperçu au lieu de la fiche ; lien vers le panneau ; lecture seule en aperçu d'éditeur ; bandeau de version via `hass.panels` |

Points d'extension (méthodes `protected`, redéfinies) : `ouvrirTicket(id)` (panneau : fiche si l'acteur peut éditer, sinon aperçu ; carte : aperçu toujours), `vueInitiale(etat)` (panneau : `vueDeDepart` ; carte : la vue de la configuration), `choixModeEnfants()` (panneau : `localStorage` ; carte : la configuration), `ecritureAutorisee()` (carte : faux en aperçu d'éditeur), `delaiEcranPartage()` (panneau : 2 minutes ; carte : `null`, c'est le retour automatique qui oublie l'enfant, 3.10).

**Pourquoi l'héritage plutôt qu'un contrôleur.** Le code du panneau manipule ses propriétés réactives (`_etat`, `_vue`, `_apercu`…) partout ; les déplacer dans un `ReactiveController` obligerait à réécrire chaque accès. Une classe de base se fait par **déplacement** de méthodes (`private` devient `protected`), et Lit fusionne les `static properties` de la classe mère et de la fille. Les quelque 60 fichiers de tests du panneau servent de filet : **l'étape 1 du plan (6.1) est purement mécanique**, sans changement de comportement, et tous les tests existants doivent passer sans autre modification que leurs imports.

**Pourquoi pas la carte qui monte le panneau.** Monter `<kanban-familial-panel>` dans la carte avec un drapeau « mode carte » coûterait moins au départ, mais ajouterait des `if (carte)` dans tout le rendu du panneau (en-tête, fiche, Paramètres, liens) et mélangerait deux contrats d'hôte (panneau de HA et carte Lovelace). Le socle garde un seul code pour la logique et deux rendus lisibles.

**Petites retouches de composants** (propriétés facultatives, défaut = comportement actuel) :
- `Contexte.sansCreation?: boolean` : vrai dans la carte ; `boutonCreer` (`kf-colonne`) et le « + » flottant de `kf-mobile` ne rendent rien ;
- `kf-vue-enfants.statuts` et `kf-vue-projet`, `kf-vue-personne`, `kf-mobile` transmettent `statuts` à `kf-tableau` (qui l'accepte déjà) : colonnes affichées ;
- `kf-apercu.lienEdition: string | null` : bouton « Modifier dans le Kanban » (3.12) ;
- `kf-entete` : `titre` (texte, défaut « Kanban ») et `lienPanneau` (bouton « Ouvrir le Kanban ») ; tout le reste se désactive avec les propriétés existantes (`vue=null`, `menuVues=false`, `parametres=false`, `interrupteur=null`, `aValider=0`) ;
- `kf-carte-enfant.ligne: boolean` : variante horizontale de la maquette `Tablette` (3.7) ;
- `EcranPartage` : `delai: number | null` (null : pas de minuterie propre).

### 3.2 Le bundle et le chargement

#### 3.2.1 Ce que fait `add_extra_js_url` dans HA 2026.11.3

Lu dans `homeassistant/components/frontend/__init__.py` du venv de référence :
- `add_extra_js_url(hass, url, es5=False)` (l. 313) ajoute l'URL à `hass.data[DATA_EXTRA_MODULE_URL]`, un `UrlManager` (l. 136) ; `remove_extra_js_url` (l. 322) l'en retire. Les deux sont publiques (`__all__`, l. 115-133). La fonction n'est pas une coroutine.
- Le `UrlManager` n'existe que si l'intégration `frontend` est chargée (créé dans son `async_setup`, l. 536) : **dans les tests, où `frontend` n'est pas chargé, `add_extra_js_url` lèverait `KeyError`**. Le manifeste a déjà `frontend` en `after_dependencies`.
- La page d'accueil (`IndexView.get`, l. 659-689) insère ces URL dans `index.html` (`extra_modules`) : **le module est importé à chaque chargement du frontend, sur toutes les pages** (tableaux de bord, panneaux, Paramètres de HA), sauf en mode sans échec (`safe_mode` : aucun module, l. 672-674). La documentation de l'intégration `frontend` le confirme : « Modules will be loaded with `import('{{ extra_module_url }}')` ».
- Un ajout en cours de route est poussé aux pages ouvertes par `frontend/subscribe_extra_js` (l. 855-870).
- Les fichiers statiques (`CachingStaticResource`, `homeassistant/components/http/static.py`) sont servis avec `Cache-Control: public, max-age=2678400` (31 jours) : une URL versionnée (`?v=`) n'est téléchargée qu'une fois par version.

#### 3.2.2 Trois façons de livrer la carte

Le bundle du panneau pesait 236 Ko (non compressés) à la fin de P1-d ; après P2-a à P3-b, on l'estime entre 350 et 450 Ko (**à mesurer au début du lot**, `npm run build` l'affiche ; le chiffre va dans la PR).

| | A. Carte dans le bundle du panneau, chargé partout | B. Bundle frère complet (`kanban-familial-carte.js`, sa propre copie de Lit et des composants) | **C. Chargeur léger + bundle unique chargé à la demande** |
|---|---|---|---|
| Ce que charge **chaque page** de HA, sur chaque appareil | tout le bundle (≈ 400 Ko analysés et évalués à chaque ouverture de HA, même sur un téléphone qui n'ouvre jamais le tableau de bord) | presque autant (la carte reprend presque tous les composants) | **le chargeur seul, < 10 Ko**, sans Lit |
| Téléchargements quand on ouvre la carte puis le panneau | un | **deux** gros fichiers (code dupliqué, ≈ + 350 Ko) | un (le module est le même, à la même URL) |
| Duplication du code | aucune | Lit, composants, styles en double | aucune (seul `src/carte/config.ts`, pur et court, est dans les deux fichiers) |
| Deux définitions des mêmes éléments `kf-*` | non | oui, deux classes pour un nom : `definir` garde la première, l'autre fichier utilise des classes étrangères | non |
| Complexité | la plus faible | moyenne (deux constructions lourdes) | moyenne : un élément mandataire et un `import()` dynamique |

**Choix : C.** Un seul bundle (celui du panneau, qui contient désormais aussi la carte et son éditeur), importé seulement quand une carte s'affiche ou que son éditeur s'ouvre ; un chargeur de quelques Ko chargé partout. Le coût pour un tableau de bord qui n'affiche pas la carte est celui du chargeur (un fichier en cache, quelques Ko à évaluer), et le panneau ne coûte rien de plus.

#### 3.2.3 Le chargeur (`src/carte/chargeur.ts` → `kanban-familial-carte.js`)

Construit par une **seconde passe Vite** (`vite.chargeur.config.ts`, mode bibliothèque, format `es`, un seul fichier, `emptyOutDir: false`), sans Lit. Il :
1. ajoute une seule fois à `window.customCards` : `{ type: "kanban-familial-card", name: "Kanban familial", description: "Le tableau des tâches de la famille, avec le mode enfants pour la tablette.", preview: false, documentationURL: "https://github.com/JulienChafraix/kanban-familial" }`. `preview: false` : le sélecteur de cartes ne charge pas le bundle pour un aperçu ;
2. définit `kanban-familial-card` (si elle ne l'est pas déjà), un élément **mandataire** sans Lit :
   - `setConfig(config)` **valide tout de suite** avec `src/carte/config.ts` (inclus dans le chargeur) et lève une `Error` en français : HA affiche l'erreur à la place de la carte, sans attendre le bundle ;
   - `getCardSize()`, `getGridOptions()` : calculés depuis la configuration, sans le bundle ;
   - `static getStubConfig()` : la configuration par défaut (3.5) ;
   - `static async getConfigElement()` : attend le bundle, puis crée `kanban-familial-card-editor` ;
   - `connectedCallback()` : lance l'import du bundle (une seule promesse partagée), puis crée l'élément `kf-carte-murale` (défini par le bundle), lui passe `setConfig`, `hass` et `preview`, et le place comme unique enfant ; pendant le chargement : une `ha-card` « Chargement du Kanban… » ;
   - `set hass`, `set preview` : retenus, transmis à l'élément interne dès qu'il existe ;
   - échec de l'import : « Le Kanban n'a pas pu se charger. » et un bouton « Recharger la page » (`location.reload()`) : simple et sûr, un module dont l'import a échoué peut rester en échec dans le navigateur ;
3. calcule l'URL du bundle à partir de sa propre URL : `new URL("kanban-familial-panel.js?v=" + b, import.meta.url)`, où `b` est le paramètre `b` de l'URL du chargeur. C'est **exactement l'URL absolue du module du panneau** (`/kanban_familial_static/kanban-familial-panel.js?v=<empreinte>`) : le navigateur ne charge et n'évalue le module qu'une fois, que la carte ou le panneau s'ouvre en premier.

L'import est injectable (propriété statique de l'élément mandataire) pour les tests.

#### 3.2.4 L'enregistrement côté serveur (`panneau.py`)

```python
async def async_enregistrer_carte(hass: HomeAssistant) -> bool:
    """Ajoute le chargeur de la carte aux modules du frontend (une fois par démarrage)."""
    e_chargeur = await hass.async_add_executor_job(_empreinte, DOSSIER_FRONTEND / FICHIER_CARTE)
    e_bundle = await hass.async_add_executor_job(_empreinte, DOSSIER_FRONTEND / FICHIER_PANNEAU)
    if e_chargeur is None or e_bundle is None:
        _LOGGER.error("Carte introuvable (%s) : ...", ...)   # le panneau reste utilisable
        return False
    if frontend.DATA_EXTRA_MODULE_URL not in hass.data:
        _LOGGER.debug("frontend non chargé : carte non enregistrée")
        return False
    frontend.add_extra_js_url(
        hass, f"{URL_STATIQUE}/{FICHIER_CARTE}?v={e_chargeur}&b={e_bundle}"
    )
    return True
```

- Appelée par `async_setup`, juste après `async_enregistrer_statiques` : une fois par démarrage de HA, comme la route statique. Elle n'est pas retirée au déchargement de l'entrée : la carte reste définie et affiche « Kanban indisponible » (le client répond déjà à `not_loaded` par des essais espacés, P1-c) ; à la réactivation, elle se reconnecte seule.
- `v` : empreinte du chargeur (son cache se renouvelle s'il change) ; `b` : empreinte du bundle, identique au `v` du panneau (même fonction `_empreinte`, même fichier).
- Le fichier est servi par la route statique existante (`/kanban_familial_static`), sans authentification, comme le bundle : il ne contient aucune donnée.
- `const.py` : `FICHIER_CARTE = "kanban-familial-carte.js"`.
- `package.json` : `"build": "vite build && vite build --config vite.chargeur.config.ts"`. Le job `frontend` de la CI compare déjà tout le dossier `custom_components/kanban_familial/frontend` : les deux fichiers sont couverts.

### 3.3 Le contrat d'une carte Lovelace

D'après la documentation des contributeurs (section 15) :

| Élément | Contrat de HA | Notre carte |
|---|---|---|
| Type | `custom:<nom de l'élément>` | `custom:kanban-familial-card` |
| `setConfig(config)` | appelé à la création et à chaque changement ; lever une `Error` pour une configuration invalide | validation synchrone dans le mandataire (3.2.3) ; l'élément interne réapplique la vue si `vue`, `projets`, `membres`, `groupe` ou `regroupement` changent |
| `hass` | réaffecté à chaque changement d'état de la maison (souvent) : « Only update what changed » | aucun rendu au changement d'état ; seuls comptent `hass.connection` (redémarrage du client s'il change) et `hass.panels` (bandeau de version, 3.13) |
| `getCardSize()` | hauteur en unités de 50 px (tableaux « masonry ») | 12 en confortable, 8 en compacte |
| `getGridOptions()` | grille de 12 colonnes, rangées de 56 px séparées de 8 px ; `columns`, `rows`, `min_columns`, `max_columns`, `min_rows`, `max_rows` ; `rows: "auto"` suit le contenu sans redimensionnement | `{ columns: 12, rows: 10, min_columns: 6, min_rows: 5 }` en confortable (10 rangées = 632 px, la hauteur utile d'une tablette de 800 px sous la barre de HA), `rows: 8` en compacte. **Pas de `"auto"`** : un Kanban chargé déborderait la page ; la carte défile à l'intérieur |
| `static getStubConfig(hass, entities, entitiesFallback)` | configuration sans `type` ; sans elle, la carte démarre avec son seul type | 3.5 |
| `static getConfigElement()` | renvoie un élément ; HA lui passe `setConfig` et `hass` ; il émet `config-changed` avec `detail: { config }`, `bubbles` et `composed` | 3.5 ; asynchrone (HA attend la promesse) |
| `preview` | vrai quand la carte est affichée dans l'éditeur | la carte y est en **lecture seule** (3.8) |
| `window.customCards` | `type`, `name`, `description`, `preview`, `documentationURL` | 3.2.3 |

Hauteur : l'hôte et la `ha-card` prennent `height: 100%` ; l'en-tête est fixe, le contenu défile (`overflow: auto`, marqué `data-defile` pour le défilement automatique du glisser). En « sections », la hauteur vient de la grille (`grid_options` réglé par l'utilisateur, ou la valeur conseillée) ; en « masonry », la carte prend la hauteur de son contenu (R10).

### 3.4 Les options et le schéma de configuration

#### 3.4.1 Les clés

| Clé | Valeurs | Défaut | Rôle |
|---|---|---|---|
| `titre` | texte de 0 à 60 caractères ; `""` : pas de titre | « Kanban » | titre de l'en-tête de la carte |
| `vue` | `depart`, `globale`, `projet`, `personne` | `depart` | vue de départ (3.4.2) |
| `projets` | liste de 1 à 50 identifiants de projet | absent : tous | filtre projets (toutes les vues ; vue `projet` : les onglets proposés, le premier ouvert) |
| `membres` | liste de 1 à 50 identifiants de membre | absent | vue `personne` : les couloirs |
| `groupe` | un identifiant de groupe | absent | vue `personne` : le groupe (prime sur `membres`, comme le panneau) |
| `regroupement` | `aucun`, `projet`, `personne` | `aucun` | vue `globale` : couloirs |
| `colonnes` | liste non vide, sans doublon, parmi `idee`, `a_faire`, `en_cours`, `en_attente`, `fait` | les cinq | colonnes affichées, toujours dans l'ordre du Kanban, quel que soit l'ordre écrit |
| `mode_enfants` | `auto`, `oui`, `non` | `auto` | 3.6.4 |
| `disposition_enfants` | `un_enfant`, `couloirs` | `un_enfant` (*à confirmer*, Q1) | 3.7 |
| `taille` | `confortable`, `compacte` | `confortable` | 3.6.5 |
| `retour_auto` | entier, minutes, de 1 à 30 | 2 | 3.10 |
| `vue_enregistree` | texte de 1 à 40 caractères | absent | **indicatif** : le nom de la vue enregistrée dont l'éditeur a recopié les réglages (3.5) |

Les identifiants suivent `^[a-z0-9_-]{1,64}$` (les identifiants du Kanban sont des slugs du nom, `manager._slug_unique`). Ils sont stables quand on renomme.

**Vue enregistrée : une copie, pas une référence.** Les vues enregistrées sont rangées **par compte HA** (`frontend/set_user_data`, P1-c). Le parent qui configure la carte n'est pas le compte qui l'affiche (la tablette) : une référence vers la vue du parent serait introuvable sur la tablette. L'éditeur **recopie** donc ses réglages (`vue`, `projets`, `membres`, `groupe`, `regroupement`) dans la configuration de la carte, et garde son nom dans `vue_enregistree` pour l'afficher. Changer ensuite la vue enregistrée ne change pas la carte (dit dans l'éditeur).

#### 3.4.2 De la configuration à la vue (`vueDeLaCarte(config, moi, etat)`, pure)

| `vue` | Vue affichée |
|---|---|
| `depart` | celle du panneau : `vueDeDepart(moi, etat)` (« Mes tâches » d'un membre lié, groupe Enfants sur l'écran partagé, vue globale sinon) ; `projets` s'applique en plus |
| `globale` | `vueGlobale()` avec `projets` et `regroupement` |
| `projet` | `vueProjet` sur les `projets` donnés (actifs et connus), sinon le premier projet actif |
| `personne` | `groupe` s'il est connu ; sinon `membres` connus ; sinon « Mes tâches » d'un membre lié (hors écran partagé) ; sinon le groupe Enfants (comme `_choisirOnglet`) ; `projets` s'applique en plus |

Les identifiants inconnus ou archivés à l'affichage sont ignorés (comme `ouvrirVue`, P1-c) ; si plus rien ne reste, le filtre tombe (tous). Un bandeau discret le dit aux parents (« Un projet de cette carte n'existe plus : vérifiez sa configuration. ») ; les enfants ne le voient pas. **La configuration ne choisit jamais l'enfant au nom duquel la tablette agit** : `membres: [enfant_1]` filtre l'affichage, il ne remplit pas `au_nom_de`.

En mode enfants, les tableaux des enfants (couloirs ou un enfant) reçoivent les tickets visibles **filtrés par `projets`** (la carte d'une tablette peut ne montrer que « Quotidien » et « Maison »). Le panneau n'en a pas l'usage (ses vues par personne n'ont pas de filtre de projets) : le comportement du panneau ne change pas.

#### 3.4.3 La validation (`validerConfig`, pure, dans `src/carte/config.ts`)

- Fonction pure, sans Lit ni `textes.ts` (elle est aussi dans le chargeur) ; elle renvoie la configuration normalisée (défauts appliqués, `colonnes` remises dans l'ordre) ou lève `Error("Kanban familial : …")`.
- Messages, un par cas, nommant la clé : « « vue » doit valoir depart, globale, projet ou personne. », « « colonnes » doit lister au moins une colonne parmi idee, a_faire, en_cours, en_attente, fait, sans doublon. », « « retour_auto » est un nombre entier de minutes, de 1 à 30. », « « projets » : identifiant invalide « Maison » (lettres minuscules, chiffres, _ et -). »…
- Types stricts, sans conversion (« 2 » en texte est refusé pour `retour_auto`).
- **Clés gérées par HA acceptées** sans contrôle : `type`, `grid_options`, `layout_options`, `view_layout`, `visibility`.
- **Clés inconnues ignorées**, avec un avertissement unique dans la console et une ligne dans l'éditeur (« Clé inconnue ignorée : colones »). Raison : refuser toute clé inconnue casserait la carte si HA ajoutait un jour une clé commune à toutes les cartes.

### 3.5 L'éditeur visuel et la configuration par défaut

**`getStubConfig()`** renvoie `{ titre: "Kanban", vue: "depart", mode_enfants: "auto", taille: "confortable", retour_auto: 2 }` : la carte montre ce que montrerait le panneau au même compte (le tableau des enfants sur la tablette, « Mes tâches » sur le téléphone d'un parent), et le YAML affiché donne les clés principales à qui veut les retoucher.

**`kanban-familial-card-editor`** (défini par le bundle, `src/carte/kf-editeur-carte.ts`), en français, avec des contrôles HTML natifs stylés par les variables du thème (pas de composants internes de HA, qui ne sont pas un contrat public et peuvent ne pas être chargés) :

| Rubrique (`fieldset` et `legend`) | Champs |
|---|---|
| Affichage | Titre ; Taille (Confortable, Compacte) |
| Vue de départ | Choix : « Comme le panneau » (aide : « Mes tâches », ou le groupe Enfants sur l'écran partagé), « Globale », « Par projet », « Par personne ou groupe » ; « Partir d'une vue enregistrée » (liste des vues de ce compte : recopie leurs réglages, 3.4.1) |
| Filtres | Projets (cases) ; Personnes (cases) et Groupe (liste), pour la vue par personne ; Regroupement (vue globale) |
| Colonnes | cinq cases, avec les noms du panneau ; la dernière cochée ne peut pas être décochée (`aria-disabled` et aide « Au moins une colonne. ») |
| Mode enfants | Automatique, Oui, Non (aide : « Automatique : allumé sur l'écran partagé et pour la vue des enfants. ») ; Disposition, si le mode n'est pas « Non » : « Un enfant à la fois », « Tous les enfants » |
| Tablette | Retour automatique, en minutes (1 à 30), aide : « Sans qu'on touche la carte pendant ce délai, elle revient à sa vue de départ et, sur l'écran partagé, à « Qui es-tu ? ». » |

- **Données** : à la première réception de `hass`, une lecture `kanban_familial/tableau` (projets, membres, groupes actifs) et une lecture des vues enregistrées (`StockageVues` de P1-c). Si le Kanban est indisponible : « Le Kanban n'est pas joignable : les listes de projets et de personnes ne peuvent pas être lues. Le reste se règle ici, ou en YAML. »
- Un identifiant de la configuration absent des listes (supprimé, archivé) reste affiché, coché, avec « (introuvable) » : l'éditeur ne le retire pas en silence.
- **Chaque changement émet `config-changed`** (`bubbles: true`, `composed: true`, `detail: { config }`) avec la configuration **complète** : les clés connues modifiées, et **toutes les autres conservées telles quelles** (`type`, `grid_options`, `visibility`, `view_layout`, clés inconnues). Une valeur égale au défaut est retirée de la configuration (YAML court), sauf celles de `getStubConfig`.
- Les clés inconnues sont listées en haut (« Clé inconnue ignorée : … »).
- Accessibilité : chaque champ a une étiquette, chaque groupe une légende ; les aides sont reliées par `aria-describedby`.

### 3.6 Le rendu dans la carte

#### 3.6.1 La structure

```
<ha-card role="region" aria-label={titre ou « Kanban »}>
  en-tête (kf-entete réduit)
  bandeaux (version, protocole, lecture seule, connexion, configuration)
  contenu qui défile : Qui es-tu ? | tableau des enfants | un enfant à la fois | vue classique
  dialogues (aperçu, attente, confirmation, écrans pleins)
  messages
</ha-card>
```

- Styles : `theme.ts` et `theme-enfants.ts` du panneau, plus `theme-carte.ts` : l'hôte sans fond propre (`--kf-fond` = `--ha-card-background`, puis `--card-background-color`), la `ha-card` sur toute la hauteur, rayon `--ha-card-border-radius`. Dans la démonstration, où `ha-card` n'est pas défini, ces mêmes règles le dessinent.
- **En-tête** : le titre ; l'indicateur de connexion de P1-c ; **« Ouvrir le Kanban »** (icône et texte, `/kanban-familial`), **pour un parent seulement** (lié ou administrateur non lié : l'édition complète est le fait des parents ; un enfant ou la tablette n'y trouverait que les mêmes droits) ; sur l'écran partagé avec un enfant choisi, l'enfant et « Ce n'est pas moi » ; en mode enfants, « J'ai une idée » pour un enfant (règles de P3-b, boîte à idées comprise). Ni onglets de vues, ni recherche, ni menu, ni Paramètres, ni « À valider », ni interrupteur.
- **Contenu classique** : les vues du panneau (`kf-vue-projet`, `kf-vue-personne`, vue globale avec barre de filtres, `kf-mobile` sous 700 px de large), avec leurs filtres interactifs (puces, onglets de projets) : on peut explorer, le retour automatique ramène à la vue configurée.
- **Toucher une carte** ouvre l'**aperçu** (`kf-apercu`), pour tous les profils, avec ses boutons existants (Prendre, Rendre, Valider, Écarter, Déplacer vers…, selon les droits). Pour un acteur qui peut éditer : « Modifier dans le Kanban » (3.12).
- **Création** : pas de « + » (colonnes, en-tête, flottant), `Contexte.sansCreation`. « J'ai une idée » reste en mode enfants.

#### 3.6.2 L'écran partagé

Comme le panneau : sans enfant choisi, « Qui es-tu ? » plein (habillé en mode enfants) **dans la carte** ; une fois choisi, toutes les écritures portent `au_nom_de` ; « Ce n'est pas moi » et le retour automatique reviennent au sélecteur en fermant tout sans rien envoyer (CL6 de P1-c, CL11 de P3-b). S'il n'y a aucun enfant actif : vue globale en lecture et bandeau de P1-c.

#### 3.6.3 Les écrans pleins

« J'ai une idée » (`kf-idee-enfant`) et « Mes étoiles » (`kf-mes-etoiles`) s'ouvrent dans un **dialogue plein écran** (`<dialog>` ouvert par `showModal`, donc dans la couche supérieure, au-dessus du tableau de bord), et non dans la hauteur de la carte : leurs grandes tuiles (236 px) ne tiendraient pas dans 632 px. « Retour » et l'envoi referment le dialogue. Les règles de P3-b ne changent pas.

#### 3.6.4 Le mode enfants

- `mode_enfants: auto | oui | non` se traduit en `ChoixModeEnfants` (`auto`, `allume`, `eteint`) et passe par `modeEnfantsActif` de P3-b. **La carte ne lit ni n'écrit le `localStorage`** du panneau : sur un même navigateur, le choix du panneau et celui de la carte sont indépendants.
- **Pas d'interrupteur dans la carte.** La configuration est l'interrupteur : sur la tablette, un enfant ne peut pas éteindre le mode ; un parent change la configuration de la carte, ou passe par le panneau. Cela évite aussi la question de l'appui maintenu (Q2 de P3-b) dans la carte.
- Disposition (3.7) : `un_enfant` quand un enfant agit (écran partagé avec un enfant choisi, ou compte d'enfant lié) ; sinon (parent, lecteur), le tableau des enfants en couloirs (`kf-vue-enfants`, qui passe seul à un couloir à la fois sous 700 px).

#### 3.6.5 La taille

Classe `compacte` sur la racine :
- vue classique : marges et espacements réduits de moitié, texte de 13 px, avatars de 20 px, description et étiquettes masquées sur les cartes (titre, pastille, avatars, échéance gardés) ;
- mode enfants : pictos de 40 px (au lieu de 52), avatars de couloir de 56 px, en-tête plus bas ; **les cibles gardent 48 × 48 px au moins** (la règle CSS de P3-b est conservée, un test le vérifie).

#### 3.6.6 Le thème

Uniquement des variables du thème de HA (P1-c), comme le panneau : le thème clair ou sombre de chacun s'applique dans la carte. Une capture en thème sombre est demandée (section 7).

### 3.7 La disposition « un enfant à la fois » (maquette `Tablette`)

**Décision : elle entre dans ce lot, pour la carte.** La maquette `Tablette` a été dessinée pour cet écran précis ; dans un tableau de bord, la carte n'a pas toute la largeur (8 ou 9 colonnes sur 12 à côté de la météo et de l'agenda), et le tableau à cinq colonnes du mode enfants y devient étroit (environ 150 px par colonne). Une liste et une colonne « à prendre » tiennent mieux. Elle reste une **option** (`disposition_enfants`), et le tableau en couloirs reste disponible. Le défaut est *à confirmer* (Q1).

Nouveau composant `kf-vue-un-enfant` (`src/composants/`), qui reprend `kf-carte-enfant` (variante `ligne`), `kf-felicitation`, `badgeEnCours`, `ticketsDuCouloir`, `ticketsAPrendre`, `actionCarte`, `peutDirePasMoi`, `priseBloquee` :

1. **En-tête de l'enfant** : avatar (72 px), prénom, pastille d'étoiles (ouvre « Mes étoiles », si les étoiles sont actives), bulle de félicitation ; « J'ai une idée » et « Ce n'est pas moi » sont dans l'en-tête de la carte.
2. **« Mes tâches »** (fond teinté de la couleur de l'enfant) : jauge d'en-cours (pastilles et « 2/3 ») ; une ligne par ticket : **En cours, puis À faire, puis En pause** (écart E3) ; chaque ligne : picto de 68 px et étoile de coup de main en coin, titre, puce d'état (« Je m'y mets · pour demain ! », « À faire · avant le 5 janvier », « En pause »), épingle « à faire quand même », « Pas moi » (si permis), gros bouton d'action (≥ 170 × 60 px : « Je m'y mets », « Fini ! », « Je reprends », ou grisé « Finis d'abord une tâche » à la limite). Vide : « Rien à faire pour l'instant. Regarde ce qui est à prendre ! ».
3. **Pied de « Mes tâches »** : « Fini : » et les pictos (44 px) des tickets faits visibles, avec leur étoile ; à droite, « 2 idées attendent le oui » s'il y en a.
4. **« Qui veut s'en occuper ? »** (colonne de droite, fond jaune) : les tickets à prendre ; un seul bouton « C'est moi ! » avec l'avatar de **l'enfant choisi** (pas les autres enfants : ils passent par « Ce n'est pas moi », comme dans la maquette) ; grisé à la limite ; « Tout est pris, bravo ! » si vide.
5. **Largeurs** : grille `minmax(0, 1fr) minmax(300px, 38%)` ; sous 700 px de large, les deux blocs s'empilent (« Qui veut s'en occuper ? » en dessous).
6. Les colonnes masquées par `colonnes` disparaissent aussi ici (pas de ligne « Fini » sans `fait`, pas de compte d'idées sans `idee`, etc.).
7. Une phrase d'aide en pied (« Sans toucher l'écran un moment, la tablette revient à « Qui es-tu ? ». ») en taille confortable seulement.

### 3.8 Les gestes et les droits

**Aucune nouvelle commande, aucun nouveau droit.** La carte appelle les mêmes commandes que le panneau, avec les mêmes fonctions de droits côté client (`peutDeplacer`, `peutPrendre`, `limiteAtteinte`, `statutsAutorises`, `actionCarte`, `avatarsPrise`…) ; le serveur reste juge (P1-b).

| Geste dans la carte | Parent (lié, admin non lié) | Écran partagé, enfant choisi | Écran partagé, personne | Enfant lié | Lecteur, membre archivé |
|---|---|---|---|---|---|
| Glisser au doigt (appui long, P1-c), mode classique | oui, tout | ses tickets, zones permises seulement, `au_nom_de` | non (sélecteur) | ses tickets | non |
| « C'est moi » (classique ou mode enfants) | confie le ticket (`ticket/assigner`, P3-b) | `ticket/prendre` au nom de l'enfant | non | `ticket/prendre` | non |
| Boutons du mode enfants | sur tous les couloirs | sur le couloir de l'enfant choisi | non | sur le sien | non |
| Toucher une carte | aperçu, et « Modifier dans le Kanban » | aperçu | — | aperçu | aperçu |
| « J'ai une idée », « Mes étoiles », envies | non (« Mes étoiles » d'un enfant en lecture, comme P3-b) | oui (règles de P3-b) | non | oui | non |
| « Ouvrir le Kanban » | oui | non | non | non | non |

- **Aperçu de l'éditeur** (`preview` vrai) : la carte s'affiche avec les données réelles mais **n'écrit rien** (`actif` faux : boutons désactivés, glisser refusé, aucune commande d'écriture), avec la mention « Aperçu : lecture seule ». Raison : on règle une carte, on ne veut pas déplacer un ticket par mégarde.
- **La configuration ne donne aucun droit** : ni `au_nom_de`, ni mode enfants qui ouvrirait un geste. Le mode enfants habille, comme dans le panneau.
- **Contournements examinés** : modifier le YAML de la carte (sur la tablette, le compte n'est pas administrateur et ne peut pas éditer un tableau de bord ; et la configuration ne porte aucun droit) ; appeler les commandes depuis la console du navigateur de la tablette (mêmes droits que le panneau : enfant, `au_nom_de` contrôlé par le serveur) ; plusieurs cartes sur une page (chacune son enfant choisi, chacune contrôlée par le serveur).

### 3.9 La connexion WebSocket

- **Par `hass.connection`**, la connexion unique et authentifiée du frontend : aucune socket ni jeton à part, les droits sont ceux du compte qui regarde le tableau de bord (la tablette, un parent…).
- **Un abonnement `kanban_familial/subscribe` par carte affichée**, porté par le `ClientKanban` de P1-c, inchangé : réabonnement à `ready`, état `deconnecte` à `disconnected`, essais espacés (1, 2, 5, 10, 30 s) si `not_loaded`, `session_expiree` à `reconnect-error`, nouvel instantané à chaque réabonnement.
- **Pas de partage avec le panneau** : HA n'affiche qu'un panneau à la fois, et un tableau de bord quitté est retiré du document (la carte se désabonne à `disconnectedCallback`, ce que vérifie le test de non-fuite) ; au retour, un nouvel instantané arrive.
- **Pas de partage entre cartes** dans ce lot : une carte par tableau de bord est le cas visé, et un abonnement de plus ne coûte au serveur qu'un instantané filtré et l'envoi des événements. Si un jour une page en affiche plusieurs, un abonnement partagé par connexion, avec un compteur de références, se loge dans `src/api/` sans changer les composants (R9).
- **Nouvelle connexion** (objet `hass.connection` différent) : l'ancien client est arrêté (désabonné, écouteurs retirés), un nouveau démarre (code du panneau, `set hass`).
- **Écran caché** : le frontend de HA ferme lui-même la connexion d'un onglet caché depuis 5 minutes, sauf réglage contraire du navigateur (`suspendWhenHidden`), et la rouvre au retour (section 15 ; comportement relevé dans un correctif de 2020 et des retours d'usage, à vérifier sur l'instance). La carte n'a rien à faire de plus : `disconnected` puis `ready`, et nouvel instantané. Le guide de mise en service (P4) dira comment garder la connexion sur la tablette si on le préfère.

### 3.10 Le retour automatique

**Règle.** Après `retour_auto` minutes (1 à 30, défaut 2) sans interaction **avec la carte** (`pointerdown`, `keydown`, `wheel`, `touchstart`, écoutés en capture sur l'hôte, comme le panneau ; les dialogues de la carte sont dans sa racine d'ombre et comptent), la carte :
1. oublie l'enfant choisi (écran partagé) : `_retourSelecteur` de P1-c et P3-b (glisser annulé, aperçu, attente, confirmation, écrans pleins fermés **sans rien envoyer**, messages et félicitations fermés, `au_nom_de` vidé) ;
2. revient à la vue de la configuration (`vueDeLaCarte`), à l'onglet de colonne par défaut sur téléphone, « En pause » repliée ;
3. ramène ses zones qui défilent en haut et à gauche.

C'est **un seul délai** : sur la carte, il remplace les 2 minutes fixes de l'écran partagé de P1-c (`EcranPartage` y est construit sans minuterie propre). Le défaut garde les 2 minutes ; le parent qui configure la carte peut l'allonger, comme le demande le brief (« réglable »).

**Une minuterie, au plus, et seulement après une interaction** (`src/carte/inactivite.ts`, classe `Inactivite`) :
- `activite()` ne fait que noter l'instant (pas de `clearTimeout` à chaque geste) ; s'il n'y a pas de minuterie, elle en arme une pour `dernier + délai` ;
- quand la minuterie se déclenche, si le délai n'est pas écoulé depuis la dernière activité, elle se réarme pour le reste ; sinon, elle expire et **ne se réarme pas** : au repos, aucune minuterie ne tourne ;
- `verifier()` (appelée quand la page redevient visible, 3.11) expire tout de suite si le délai est passé pendant que l'écran dormait (les minuteries d'un onglet caché peuvent être retardées) ;
- horloge et « maintenant » injectables (tests avec `vi.useFakeTimers`).

Rien ne s'envoie au serveur au retour automatique. En aperçu d'éditeur, le retour automatique est coupé.

### 3.11 La performance et la visibilité

**Ce qui tourne en continu, au repos :** la minuterie de « maintenant » de P1-c (toutes les 5 minutes, pour minuit et le masquage des faits) et, s'il y en a une en cours, celle d'un nouvel essai d'abonnement. Pas de `requestAnimationFrame` hors glissement, pas d'animation infinie (relevé dans `theme-enfants.ts` : `kf-maintien`, 2 s, et `kf-etincelle`, 1,2 s, toutes deux bornées).

**Visibilité** (`src/carte/visibilite.ts`, injectable) :
- `IntersectionObserver` sur l'hôte (seuil 0) : la carte est-elle à l'écran ?
- `document.visibilitychange` : la page est-elle visible (écran éteint, application en arrière-plan) ?
- **Cachée** (l'un ou l'autre) : la minuterie de « maintenant » est arrêtée ; l'attribut `data-cachee` est posé sur l'hôte, et la feuille de style met en pause toute animation (`animation-play-state: paused`) ; le rendu de Lit continue sur événement (il est bon marché et garde l'état juste).
- **Visible de nouveau** : « maintenant » est relu tout de suite (le tableau du matin montre la bonne date et les bons retards), la minuterie repart, `Inactivite.verifier()` est appelée.
- Sans `IntersectionObserver` (jsdom, très vieux navigateur) : on ne suit que `visibilitychange`.

**Mémoire** : listes rendues avec `repeat` et des clés ; état remplacé à chaque instantané ; toutes les minuteries et tous les écouteurs retirés au détachement (déjà le cas du panneau, vérifié ici pour la carte, 6.3). Un point corrigé au passage : `EtatTableau.gains` (P3-b) garde une entrée par paire (ticket, enfant) gagnée depuis le dernier instantané ; ses entrées sont désormais retirées quand le ticket quitte l'état (archivé, supprimé). La croissance était déjà minime (quelques entrées par jour, remises à zéro à chaque reconnexion), mais une tablette peut rester connectée des semaines.

### 3.12 Le lien vers le panneau

- « Ouvrir le Kanban » (en-tête, parents) : `/kanban-familial`.
- « Modifier dans le Kanban » (aperçu, acteur qui peut éditer) : **`/kanban-familial/ticket/<id>/modifier`**, nouvelle route du panneau : elle ouvre **la fiche** si l'acteur peut éditer, l'aperçu sinon, puis l'URL revient au préfixe (même mécanisme que `_traiterLien` de P2-b). La route `/ticket/<id>` des notifications garde son comportement (aperçu, confirmé le 30/11/2026).
- Navigation à la manière du frontend de HA (`navigate` : `history.pushState`, puis l'événement `location-changed` sur `window`) : `src/carte/navigation.ts`, `naviguer(chemin)`.
- Si un administrateur a réservé le panneau aux administrateurs (possible dans HA, mise en garde déjà dans `developpement/README.md`), le lien mène à une page vide pour un parent non administrateur ; la carte, elle, fonctionne (son bundle est servi par la route statique, indépendante du panneau).

### 3.13 Le bandeau « nouvelle version »

Une tablette allumée en permanence ne recharge jamais sa page : après une mise à jour de l'intégration, elle garderait l'ancien bundle. Le panneau compare déjà `panel.config.version` et l'empreinte du module chargé (P1-c). La carte fait la même comparaison avec **`hass.panels["kanban-familial"].config.version`** (la configuration du panneau, que le frontend tient à jour) et l'empreinte de son bundle (`lireVersionModule(import.meta.url)`). Si elles diffèrent : le bandeau de P1-c « Une nouvelle version du Kanban est disponible. Recharger ». La présence de `hass.panels` dans l'objet `hass` d'une carte est **à vérifier sur l'instance** (l06) ; s'il manque, pas de bandeau (repli silencieux).

---

## 4. Critères d'acceptation

**Chargement et contrat**

- **CA1 : chargement automatique.**
  - Au démarrage, l'intégration ajoute une seule URL aux modules du frontend : `/kanban_familial_static/kanban-familial-carte.js?v=<empreinte du chargeur>&b=<empreinte du bundle>`, où `b` est égal au `v` du module du panneau.
  - Le fichier est servi par la route statique existante (200, `Cache-Control` long, sans authentification).
  - Sans l'intégration `frontend` (tests) ou sans l'un des deux fichiers : aucune exception ; un message au journal (erreur si un fichier manque) ; le panneau et l'API restent utilisables.
  - Recharger l'entrée n'ajoute pas l'URL une seconde fois.
- **CA2 : chargeur léger.** `kanban-familial-carte.js` fait moins de 10 Ko, ne contient pas Lit, aucune URL externe ni source map, et un seul `import()` dynamique, vers le bundle du panneau, à la même URL absolue que le panneau. Il définit `kanban-familial-card` et ajoute une seule entrée à `window.customCards` (`type`, `name`, `description` en français, `preview: false`, `documentationURL`), même s'il est évalué deux fois.
- **CA3 : bundle à la demande.** Le bundle n'est importé qu'à la première carte connectée ou à la première ouverture de l'éditeur, et une seule fois pour toutes les cartes. Si l'import échoue : « Le Kanban n'a pas pu se charger. » et « Recharger la page ».
- **CA4 : contrat Lovelace.**
  - `setConfig` lève une `Error` en français, avant tout chargement, pour une configuration invalide.
  - `hass` est transmis sans rendu à chaque changement d'état de la maison.
  - `getCardSize()` vaut 12 (confortable) ou 8 (compacte).
  - `getGridOptions()` vaut `{columns: 12, rows: 10, min_columns: 6, min_rows: 5}`, ou `rows: 8` en compacte.
  - `getStubConfig()` renvoie la configuration de 3.5 ; `getConfigElement()` renvoie l'éditeur.

**Configuration**

- **CA5 : schéma.** Les clés, valeurs et défauts de 3.4.1 ; chaque erreur a son message français, qui nomme la clé ; aucune conversion de type ; les clés de HA (`type`, `grid_options`, `layout_options`, `view_layout`, `visibility`) sont acceptées ; une clé inconnue est ignorée, avec un avertissement unique dans la console.
- **CA6 : vue.** Chaque valeur de `vue` donne la vue de 3.4.2, pour chaque profil (parent lié, admin non lié, enfant lié, écran partagé, lecteur). Les identifiants inconnus ou archivés sont ignorés, avec le bandeau pour un parent. La configuration ne remplit jamais `au_nom_de`.
- **CA7 : colonnes.** Seules les colonnes de `colonnes`, dans l'ordre du Kanban, s'affichent dans toutes les dispositions : tableau, couloirs, vue par projet, vue par personne, téléphone, tableau des enfants, un enfant à la fois.
- **CA8 : taille.** `compacte` et `confortable` changent la densité de 3.6.5 ; en mode enfants, toute cible garde au moins 48 × 48 px dans les deux tailles.
- **CA9 : mode enfants.** `auto`, `oui` et `non` suivent la règle de P3-b sans lire ni écrire le `localStorage`. La carte n'a pas d'interrupteur. La disposition `un_enfant` s'applique quand un enfant agit, et les couloirs sinon.

**Éditeur**

- **CA10 : éditeur visuel.**
  - Tous les textes sont en français, avec les rubriques et les champs de 3.5.
  - Il lit les projets, les membres, les groupes et les vues enregistrées ; une vue enregistrée choisie recopie ses réglages et son nom.
  - Chaque changement émet `config-changed` (`bubbles`, `composed`) avec la configuration complète, et conserve les clés de HA et les clés inconnues.
  - La dernière colonne cochée ne se décoche pas.
  - Un identifiant introuvable reste affiché avec « (introuvable) ».
  - Si le Kanban est indisponible, un message s'affiche et les autres réglages restent utilisables.
  - Les champs sont accessibles (étiquettes et légendes).

**Rendu et gestes**

- **CA11 : carte classique.**
  - L'en-tête montre le titre, l'état de la connexion et « Ouvrir le Kanban » (parents seulement).
  - Ni Paramètres, ni menu des vues, ni « À valider », ni « + ».
  - Toucher une carte ouvre l'aperçu pour tous les profils. Pour un parent, « Modifier dans le Kanban » mène à `/kanban-familial/ticket/<id>/modifier`.
  - Dans le panneau, cette route ouvre la fiche (parent) ou l'aperçu (autres), puis l'URL revient au préfixe. La route `/ticket/<id>` ne change pas.
- **CA12 : écran partagé dans la carte.**
  - « Qui es-tu ? » s'affiche dans la carte. Les écritures portent `au_nom_de`. « Ce n'est pas moi » fonctionne.
  - « J'ai une idée » et « Mes étoiles » s'ouvrent en dialogue plein écran, et se ferment sans rien envoyer au retour au sélecteur.
  - Sans enfant actif, la carte affiche la vue globale en lecture et le bandeau.
- **CA13 : un enfant à la fois.**
  - La disposition de 3.7 : lignes En cours, puis À faire, puis En pause, avec les bons boutons et « Pas moi » quand il est permis.
  - À la limite, le bouton est grisé, la jauge est pleine et le message reste doux.
  - La ligne « Fini », le nombre d'idées en attente et « Qui veut s'en occuper ? » avec le seul « C'est moi ! » de l'enfant choisi.
  - Les cas vides ont leurs messages ; les blocs s'empilent sous 700 px.
- **CA14 : gestes et droits.**
  - La matrice de 3.8 est respectée, profil par profil.
  - Le glisser au doigt (appui long) n'accepte que les zones permises, et un dépôt refusé n'envoie rien.
  - « C'est moi » et les boutons du mode enfants envoient les commandes de P3-b. Un refus du serveur affiche le message de P1-c, ou le message doux de P3-b.
  - En aperçu d'éditeur, aucune commande d'écriture ne part.

**Tablette allumée en permanence**

- **CA15 : retour automatique.**
  - Après `retour_auto` minutes sans interaction, la carte revient à sa vue, oublie l'enfant choisi, ferme les dialogues et écrans pleins sans rien envoyer, et revient en haut.
  - Une interaction avant l'échéance la repousse.
  - Au repos, aucune minuterie d'inactivité n'est armée.
  - Si le délai s'écoule pendant que la page est cachée, le retour se fait dès qu'elle redevient visible.
  - Le délai suit la configuration (1 et 30 testés). Le retour automatique est coupé en aperçu d'éditeur.
- **CA16 : reconnexion.**
  - `disconnected` affiche l'état hors ligne et désactive les écritures (surcouches annulées).
  - `ready` réabonne (un seul abonnement actif), et le nouvel instantané remplace l'état.
  - `not_loaded` donne des essais espacés ; `reconnect-error` donne « session expirée ».
  - Une nouvelle `hass.connection` désabonne l'ancienne.
- **CA17 : visibilité.** Quand la carte est cachée (hors de l'écran ou page cachée) : plus de minuterie de « maintenant », et `data-cachee` met les animations en pause. Quand elle redevient visible : « maintenant » est relu, la minuterie repart et le retour automatique est vérifié. Sans `IntersectionObserver`, la carte suit seulement `visibilitychange`.
- **CA18 : non-fuite.** Le test de 6.3 passe :
  - après 200 montages et démontages, il ne reste ni abonnement, ni écouteur de connexion, ni minuterie, ni observateur, ni écouteur de document ;
  - sur une simulation de 7 jours, les nombres d'abonnements, d'écouteurs et de minuteries, et la taille des collections de l'état, restent bornés.
- **CA19 : nouvelle version.** Quand `hass.panels["kanban-familial"].config.version` diffère de l'empreinte du bundle chargé, le bandeau de P1-c s'affiche avec « Recharger ». Sans `hass.panels`, rien ne s'affiche.

**Livraison**

- **CA20 : thème et accessibilité.**
  - La carte n'utilise que des variables du thème de HA, et reste lisible en thème sombre.
  - La `ha-card` porte `role="region"` et un `aria-label`.
  - Les contrôles d'accessibilité existants passent sur la carte, l'éditeur et la disposition « un enfant à la fois ».
- **CA21 : démonstration et captures.**
  - La page `demo/tableau-de-bord.html` simule un tableau de bord « sections » à 1280 × 800, avec la vraie carte, le faux serveur et d'autres cartes factices.
  - Les captures de la section 7 sont dans `captures/P3-c/`, avec la mesure des cibles.
- **CA22 : non-régression et documentation.**
  - Après l'extraction du socle, tous les tests existants du panneau passent sans autre changement que leurs imports.
  - Le manifeste et `package.json` passent en 0.9.0. Les deux fichiers construits sont reproductibles et identiques à la construction Linux. La CI est verte.
  - `developpement/README.md` contient l'exemple YAML, et `frontend/README.md` la page et les captures. La conception et le brief commun sont à jour (section 11).
  - `test_donnees_neutres.py` est vert.

---

## 5. Plan technique

### 5.1 Découpage : une PR, sept étapes commitées séparément

Chaque étape laisse la CI verte (tests compris).

| Étape | Contenu | CA |
|---|---|---|
| **1. Socle** | `src/socle/kanban-socle.ts` ; `kanban-familial-panel.ts` réduit à ce qui lui est propre ; déplacement **sans changement de comportement** ; tests du panneau inchangés (imports seulement) ; bundle reconstruit (empreinte nouvelle, comportement identique) | CA22 |
| **2. Configuration et chargement** | `src/carte/config.ts`, `src/carte/chargeur.ts`, `vite.chargeur.config.ts`, script `build` ; `const.py`, `panneau.py`, `__init__.py`, `manifest.json` (0.9.0) ; tests Python et frontend | CA1 à CA5 |
| **3. La carte** | `src/carte/kf-carte-murale.ts`, `src/carte/navigation.ts`, `src/theme-carte.ts` ; retouches de composants (3.1) ; route `/ticket/<id>/modifier` du panneau ; `textes.ts` | CA6 à CA9, CA11, CA12, CA14, CA20 |
| **4. Un enfant à la fois** | `src/composants/kf-vue-un-enfant.ts`, variante `ligne` de `kf-carte-enfant`, styles | CA13 |
| **5. Tablette** | `src/carte/inactivite.ts`, `src/carte/visibilite.ts`, retour automatique, bandeau de version, purge de `gains` ; tests de reconnexion et de non-fuite | CA15 à CA19 |
| **6. Éditeur** | `src/carte/kf-editeur-carte.ts` | CA10 |
| **7. Livraison** | démonstration du tableau de bord, captures, READMEs, conception, brief commun | CA21, CA22 |

### 5.2 Fichier par fichier

**Python (`developpement/custom_components/kanban_familial/`)**

| Fichier | Changement |
|---|---|
| `const.py` | `FICHIER_CARTE = "kanban-familial-carte.js"` |
| `panneau.py` | `async_enregistrer_carte(hass)` (3.2.4) ; docstring du module |
| `__init__.py` | `async_setup` : `await panneau.async_enregistrer_carte(hass)` après les fichiers statiques ; docstring (P3-c) |
| `manifest.json` | `"version": "0.9.0"` |
| `frontend/kanban-familial-carte.js` | **nouveau**, construit et commité |
| `frontend/kanban-familial-panel.js` | reconstruit (socle, carte, éditeur, un enfant à la fois) |
| `frontend/LICENCES-TIERS.txt` | inchangé (le chargeur n'embarque aucun code tiers) |

**Frontend (`developpement/frontend/`)**

| Fichier | Changement |
|---|---|
| `vite.chargeur.config.ts` (nouveau) | entrée `src/carte/chargeur.ts`, sortie `kanban-familial-carte.js`, même dossier, `emptyOutDir: false`, minifié, sans source map |
| `package.json` | `build` : les deux passes ; version 0.9.0 |
| `src/socle/kanban-socle.ts` (nouveau) | 3.1 |
| `src/kanban-familial-panel.ts` | étend le socle ; importe `./carte/kf-carte-murale.ts` et `./carte/kf-editeur-carte.ts` (le bundle les définit) ; route `/ticket/<id>/modifier` |
| `src/carte/config.ts` (nouveau, pur) | `ConfigCarte`, `CONFIG_PAR_DEFAUT`, `validerConfig`, `clesInconnues`, `optionsGrille`, `tailleMasonry`, `choixModeEnfants(config)` ; sans import de Lit ni de `textes.ts` |
| `src/carte/vue-carte.ts` (nouveau, pur) | `vueDeLaCarte(config, moi, etat)`, `referencesIntrouvables(config, etat)` |
| `src/carte/chargeur.ts` (nouveau) | 3.2.3 |
| `src/carte/kf-carte-murale.ts` (nouveau) | élément `kf-carte-murale`, étend le socle : `setConfig`, `preview`, rendu 3.6, écrans pleins en dialogue, lien, bandeaux, retour automatique, visibilité |
| `src/carte/kf-editeur-carte.ts` (nouveau) | élément `kanban-familial-card-editor` (3.5) |
| `src/carte/inactivite.ts`, `src/carte/visibilite.ts`, `src/carte/navigation.ts` (nouveaux) | 3.10, 3.11, 3.12 |
| `src/composants/kf-vue-un-enfant.ts` (nouveau) | 3.7 |
| `src/composants/kf-carte-enfant.ts` | variante `ligne` |
| `src/composants/kf-vue-enfants.ts` | propriété `statuts` |
| `src/composants/kf-vue-projet.ts`, `kf-vue-personne.ts`, `kf-mobile.ts`, `kf-colonne.ts` | `statuts` transmis ; `sansCreation` |
| `src/composants/kf-apercu.ts` | `lienEdition` |
| `src/composants/kf-entete.ts` | `titre`, `lienPanneau` |
| `src/composants/contexte.ts` | `sansCreation?: boolean` |
| `src/etat/ecran-partage.ts` | `delai: number \| null` |
| `src/etat/tableau.ts` | purge des `gains` d'un ticket retiré |
| `src/theme-carte.ts` (nouveau) | hôte, `ha-card`, `compacte`, `data-cachee`, dialogue plein écran |
| `src/textes.ts` | textes de la carte, de l'éditeur et de « un enfant à la fois » (section 9) |
| `demo/tableau-de-bord.html`, `demo/tableau-de-bord.ts` (nouveaux) ; `demo/faux-serveur.ts` | section 7 ; scénario `endurance` |
| `README.md` | carte, page de démonstration, captures P3-c |

### 5.3 Esquisses

**Configuration normalisée** (`src/carte/config.ts`) :

```ts
export interface ConfigCarte {
  titre: string;
  vue: "depart" | "globale" | "projet" | "personne";
  projets: string[] | null;
  membres: string[] | null;
  groupe: string | null;
  regroupement: "aucun" | "projet" | "personne";
  colonnes: Statut[];            // ordre du Kanban
  mode_enfants: "auto" | "oui" | "non";
  disposition_enfants: "un_enfant" | "couloirs";
  taille: "confortable" | "compacte";
  retour_auto: number;           // minutes, 1 à 30
  vue_enregistree: string | null;
}
export function validerConfig(brute: unknown): ConfigCarte;   // lève Error("Kanban familial : …")
export function optionsGrille(c: ConfigCarte): { columns: number; rows: number; min_columns: number; min_rows: number };
```

**Élément mandataire** (`src/carte/chargeur.ts`, sans Lit) :

```ts
class KanbanFamilialCard extends HTMLElement {
  static importer = (url: string) => import(/* @vite-ignore */ url);
  static getStubConfig() { return { ...CONFIG_STUB }; }
  static async getConfigElement() { await chargerBundle(); return document.createElement("kanban-familial-card-editor"); }
  setConfig(brute: unknown) { this._config = validerConfig(brute); this._brute = brute; this._interne?.setConfig(brute); }
  set hass(h) { this._hass = h; if (this._interne) this._interne.hass = h; }
  set preview(p) { this._preview = p; if (this._interne) this._interne.preview = p; }
  getCardSize() { return tailleMasonry(this._config); }
  getGridOptions() { return optionsGrille(this._config); }
  connectedCallback() { void this._monter(); }   // chargerBundle(), puis kf-carte-murale
}
```

**Inactivité** (`src/carte/inactivite.ts`) :

```ts
export class Inactivite {
  constructor(private delaiMs: number, private surExpiration: () => void,
              private horloge: Horloge = HORLOGE_REELLE, private maintenant = () => Date.now()) {}
  activite(): void   // note l'instant ; arme une minuterie s'il n'y en a pas
  verifier(): void   // expire tout de suite si le délai est passé (retour de veille)
  arreter(): void
  changerDelai(ms: number): void
}
```

### 5.4 Points d'attention pour le développeur

- **Étape 1 d'abord, seule.** Le déplacement vers le socle ne change aucun comportement ; si un test du panneau doit changer autrement que par ses imports, c'est un signal d'arrêt.
- **Une seule URL de bundle.** Le chargeur reconstruit l'URL du panneau à partir de `b` ; un test Python vérifie l'égalité des empreintes, un test frontend l'URL absolue produite.
- **Le chargeur reste petit.** Il n'importe ni Lit, ni `textes.ts`, ni un module qui les importe ; un test Python borne sa taille.
- **`test_bundle_autonome`** reste vrai pour le bundle du panneau (aucun `import(`) ; un test frère, `test_chargeur_autonome`, autorise exactement un `import(` dans le chargeur.
- **`definir`** protège déjà contre une double définition ; la carte et l'éditeur passent par lui.
- **Rien ne s'écrit en aperçu d'éditeur** : la garde est dans `_actif` du socle (`ecritureAutorisee()`), pas dans chaque bouton.
- **Langue** : tout est en français (`textes.ts`) ; l'éditeur n'utilise pas `hass.localize`.

---

## 6. Tests attendus

### 6.1 Tests frontend (Vitest, jsdom)

Nouvel outil `test/outils/monter-carte.ts` : monte `kf-carte-murale` (ou le mandataire) avec la `FausseConnexion`, une configuration, `preview`, de faux `IntersectionObserver` et `document.visibilityState` pilotables.

| Fichier | Tests | CA |
|---|---|---|
| `carte-config.test.ts` (nouveau) | chaque clé, valeur valide et invalide, message français qui nomme la clé ; types sans conversion ; défauts ; ordre des colonnes ; doublons ; clés de HA acceptées ; clés inconnues listées et ignorées, un seul avertissement ; `getStubConfig` ; `optionsGrille` et `tailleMasonry` par taille | CA4, CA5 |
| `carte-vue.test.ts` (nouveau) | `vueDeLaCarte` pour chaque `vue` × chaque profil ; identifiants inconnus ou archivés ; repli ; `projets` en vue par personne ; jamais d'`au_nom_de` | CA6 |
| `carte-chargeur.test.ts` (nouveau) | élément et entrée `customCards` définis une fois (module évalué deux fois) ; `setConfig` invalide lève avant tout import ; import (faux) appelé une seule fois pour deux cartes et l'éditeur ; `hass`, configuration et `preview` transmis après le chargement ; `getGridOptions` sans import ; URL absolue du bundle à partir de `b` ; échec d'import : message et bouton | CA2, CA3, CA4 |
| `carte.test.ts` (nouveau) | rendu de chaque option : vue, filtres, regroupement, colonnes dans chaque disposition, taille (classe et règle 48 px), mode enfants `auto`, `oui` et `non` × profils, disposition ; en-tête (titre vide, lien pour les parents seulement) ; pas de « + », de Paramètres, de menu ni de « À valider » ; aperçu pour un parent avec « Modifier dans le Kanban » (`location-changed`, chemin) ; bandeau de configuration ; `role="region"` | CA7 à CA9, CA11, CA20 |
| `carte-ecran-partage.test.ts` (nouveau) | « Qui es-tu ? » dans la carte, choix, `au_nom_de`, « Ce n'est pas moi » ; « J'ai une idée » et « Mes étoiles » en dialogue, fermés sans envoi ; sans enfant actif | CA12 |
| `carte-gestes.test.ts` (nouveau) | glisser (outil `test/outils/glisser.ts`) : zones permises seulement, dépôt refusé sans envoi ; « C'est moi » (écran : `ticket/prendre` et `au_nom_de` ; parent : `ticket/assigner` ; lecteur : rien) ; boutons du mode enfants ; refus du serveur ; **aperçu d'éditeur : aucune commande d'écriture** (glisser, boutons, aperçu) | CA14 |
| `vue-un-enfant.test.ts` (nouveau) | ordre des lignes, boutons, « Pas moi », limite (grisé, jauge, message doux), ligne « Fini », compte d'idées, « C'est moi ! » de l'enfant choisi seulement, cas vides, empilement sous 700 px, `colonnes` | CA13 |
| `carte-retour-auto.test.ts` (nouveau) | horloge simulée : retour après le délai (vue, enfant, dialogues, écrans pleins, défilement, aucune commande) ; une interaction repousse ; **`vi.getTimerCount()` au repos** : aucune minuterie d'inactivité ; délai écoulé page cachée, puis visible : retour immédiat ; 1 et 30 minutes ; coupé en aperçu | CA15 |
| `carte-reconnexion.test.ts` (nouveau) | `disconnected` (hors ligne, écritures désactivées, surcouches annulées) ; `ready` (un seul abonnement actif, instantané) ; `not_loaded` (délais 1, 2, 5 s) ; `reconnect-error` ; nouvelle `hass.connection` (ancienne désabonnée, écouteurs retirés) | CA16 |
| `carte-visibilite.test.ts` (nouveau) | faux `IntersectionObserver` et `visibilitychange` : minuterie de « maintenant » arrêtée et relancée, `data-cachee`, « maintenant » relu, `verifier()` appelée ; sans `IntersectionObserver` | CA17 |
| `carte-fuite.test.ts` (nouveau) | 6.3 | CA18 |
| `carte-version.test.ts` (nouveau) | bandeau si `hass.panels` diffère, rien s'il est égal ou absent | CA19 |
| `carte-editeur.test.ts` (nouveau) | textes français ; lectures (`kanban_familial/tableau`, `frontend/get_user_data`) ; chaque champ émet `config-changed` (`bubbles`, `composed`, configuration complète, `grid_options`, `visibility` et clés inconnues gardés) ; vue enregistrée recopiée ; dernière colonne ; identifiant « (introuvable) » ; Kanban indisponible ; étiquettes et légendes | CA10 |
| `lien-ticket.test.ts` (complété) | `/ticket/<id>/modifier` : fiche pour un parent, aperçu pour un enfant ; retour au préfixe ; `/ticket/<id>` inchangé | CA11 |
| `etat-tableau.test.ts` (complété) | `gains` d'un ticket retiré purgés | CA18 |
| `accessibilite.test.ts` (complété) | contrôles existants sur la carte, l'éditeur et « un enfant à la fois » | CA20 |
| tous les tests existants | inchangés à l'étape 1 (imports seulement) | CA22 |

### 6.2 Tests Python

| Fichier | Tests | CA |
|---|---|---|
| `test_carte.py` (nouveau) | avec un faux `UrlManager` (`frontend.UrlManager`) dans `hass.data[frontend.DATA_EXTRA_MODULE_URL]` : une seule URL ajoutée, forme `?v=…&b=…`, `v` = empreinte du chargeur, `b` = empreinte du bundle = `v` du panneau ; rechargements de l'entrée : pas de second ajout ; sans `frontend` : aucune erreur, rien d'ajouté ; chargeur absent (`DOSSIER_FRONTEND` remplacé) : erreur au journal, entrée chargée, panneau enregistré ; fichier servi (200, cache, sans authentification) | CA1 |
| `test_panneau.py` (complété) | `test_chargeur_autonome` : moins de 10 000 octets, un seul `import(`, aucune URL externe ni `sourceMappingURL`, pas de chaîne propre à Lit, fins de ligne LF, aucun chemin absolu ; `test_bundle_autonome` inchangé ; `kanban-familial-card` et `kanban-familial-card-editor` présents dans le bundle | CA2, CA22 |
| `test_init.py` (complété) | manifeste 0.9.0 | CA22 |

### 6.3 Le test de non-fuite (`carte-fuite.test.ts`)

Une mesure du tas dans jsdom ne dirait rien d'une tablette. Le test compte donc **ce qui retient la mémoire** :

1. **Montages répétés.** 200 fois : créer la carte (écran partagé, enfant choisi, mode enfants), recevoir un instantané, ouvrir l'aperçu, la détacher. Après chaque détachement :
   - `FausseConnexion` : aucun abonnement actif (chaque `desabonner` appelé), `nombreEcouteurs` à 0 pour `ready`, `disconnected` et `reconnect-error` ;
   - `vi.getTimerCount() === 0` ;
   - faux `IntersectionObserver` et `ResizeObserver` : autant de `disconnect` que de `observe` ;
   - espions sur `document.addEventListener` et `removeEventListener` (`visibilitychange`), et sur `window` (glisser) : autant d'ajouts que de retraits.
2. **Une semaine simulée.** Horloge simulée sur 7 jours, avec :
   - un changement de ticket par minute, soit 10 080 événements, dont des tickets créés puis archivés ;
   - une coupure et une reconnexion par heure, soit 168 ;
   - un enfant choisi puis un retour automatique toutes les 10 minutes ;
   - un passage en Fait avec félicitation par heure.

   Le test vérifie, à la fin et toutes les 24 heures simulées :
   - un seul abonnement actif ;
   - le même nombre d'écouteurs de connexion ;
   - au plus 2 minuteries (« maintenant », et un éventuel essai d'abonnement) ;
   - le nombre de tickets de l'état égal à celui du faux serveur, et `gains` borné par le nombre de tickets présents ;
   - au plus 3 messages et au plus 1 félicitation par enfant en mémoire ;
   - le même nombre de nœuds du DOM de la carte à état égal.
3. **Une semaine simulée sans reconnexion** (ajouté à la relecture, tour 1 ; section 16). Un seul instantané pour 7 jours : 2 184 tickets retirés (archivés ou supprimés) et un gain par heure. Toutes les 24 heures : un seul abonnement, au plus 2 minuteries, tickets égaux au faux serveur, `gains` borné, pierres tombales au plus `PIERRES_TOMBALES_MAX` (256, atteint dès le premier jour), nœuds du DOM constants ; à la fin, un résultat tardif d'un ticket récemment retiré reste écarté.

**Mesure manuelle (facultative, dans la PR si faite)** : la démonstration a un scénario `endurance` (un changement toutes les 2 s, une coupure par minute). On l'ouvre dans Edge, on regarde 30 minutes le moniteur de performance des outils de développement (tas JS, nœuds du DOM, écouteurs d'événements), et on vérifie que la courbe est plate après les ramasse-miettes. **Non vérifié** sur la vraie tablette pendant plusieurs jours (l06).

---

## 7. Démonstration et captures

**Page `demo/tableau-de-bord.html`** (servie par `npm run demo`) :
- un faux tableau de bord « sections » à 1280 × 800 : une barre de titre façon HA (56 px, « Maison »), une grille de sections ; à gauche (environ 2/3 de la largeur), la **vraie** carte `kf-carte-murale` branchée sur le faux `hass` et le faux serveur de la démonstration ; à droite, des cartes **factices et statiques** : météo (« Nuageux, 12 °C », pictogramme SVG simple), agenda (« Mercredi · Piscine 14:00 », « Jeudi · Dentiste 9:30 »), horloge (« 17:42 »).
- Paramètres d'URL : `profil` (`ecran`, `parent`, `enfant`, `lecteur`), `enfant=<id>`, `theme` (`clair`, `sombre`), `config` (JSON encodé) ou ses raccourcis `vue`, `projets`, `colonnes=a_faire,en_cours,fait`, `mode_enfants`, `disposition`, `taille`, `retour` (minutes) ; `largeur` (colonnes de la carte, 6 à 12) ; `ouvrir` (`apercu:<id>`, `idee`, `etoiles`) ; `editeur=1` (l'éditeur dans une fausse fenêtre « Modifier la carte », à côté de l'aperçu) ; `scenario` (`deconnexion`, `hors-ligne`, `endurance`) ; `version=autre` (bandeau de version).
- `mesurerCibles()` (P3-b) fonctionne sur la carte.

**Captures** (`developpement/frontend/captures/P3-c/`, PNG, prénoms d'exemple seulement), Edge sans interface (`--window-size=1280,800`, comme P3-a et P3-b), pour la PR et le guide utilisateur (d20) :

| # | Taille | Contenu |
|---|---|---|
| 1 | 1280 × 800 | tablette : la carte « Qui es-tu ? » à côté de la météo, de l'agenda et de l'horloge |
| 2 | 1280 × 800 | tablette : enfant choisi, « un enfant à la fois » (maquette `Tablette`) |
| 3 | 1280 × 800 | tablette : la même, disposition en couloirs |
| 4 | 1280 × 800 | tablette : la même qu'en 2, à la limite d'en-cours, avec « Bravo ! +1 étoile » (`--force-prefers-reduced-motion`) |
| 5 | 1280 × 800 | parent : vue globale classique, sans Idées ni En attente, confortable |
| 6 | 1280 × 800 | parent : vue par projet, compacte |
| 7 | 1280 × 800 | parent : aperçu ouvert depuis la carte, avec « Modifier dans le Kanban » |
| 8 | 1280 × 800 | éditeur visuel en français, avec l'aperçu « lecture seule » |
| 9 | 1280 × 800 | tablette, thème sombre (comme 2) |
| 10 | 1280 × 800 | connexion perdue (bandeau et état de l'en-tête) |
| 11 | 1280 × 800 | « J'ai une idée » en plein écran depuis la carte |

La mesure des cibles (`mesurerCibles()`, aucune sous 48 × 48 px en mode enfants, captures 1 à 4, 9 et 11) va dans la description de la PR. Comme en P3-b, sans `<ha-icon>` les icônes mdi s'affichent par leur repli : le README le rappelle pour le guide (P4).

---

## 8. Cas limites tranchés (du côté prudent)

| # | Cas | Décision |
|---|---|---|
| CL1 | Deux cartes Kanban sur la même page | chacune son abonnement, son enfant choisi, son retour automatique ; le bundle est chargé une fois |
| CL2 | La carte et le panneau ouverts l'un après l'autre | un seul téléchargement et une seule évaluation du bundle (même URL) |
| CL3 | Configuration qui vise un projet archivé ou supprimé | ignoré à l'affichage, bandeau pour les parents ; l'éditeur le montre « (introuvable) » |
| CL4 | `vue: personne` sur la tablette avec `membres: [enfant_1]` | les couloirs se limitent à cet enfant ; l'enfant au nom duquel on agit reste celui choisi dans « Qui es-tu ? » |
| CL5 | Glissement en cours quand le retour automatique tombe | glissement annulé, rien n'est envoyé |
| CL6 | Retour automatique pendant qu'une commande attend sa réponse | la commande part déjà au nom de l'enfant d'alors ; sa réponse s'applique ; le message éventuel est fermé |
| CL7 | `mode_enfants: oui` sur le téléphone d'un parent | tableau des enfants en couloirs, boutons sur tous les couloirs (P3-b) |
| CL8 | `mode_enfants: non` sur la tablette | interface classique de P1-c dans la carte (sélecteur puis tableau), droits d'un enfant |
| CL9 | `colonnes` sans `en_cours` en mode enfants | « Je m'y mets » reste possible ; le ticket quitte l'affichage (choix de qui configure) |
| CL10 | Carte en aperçu dans l'éditeur sur la tablette | lecture seule, pas de retour automatique |
| CL11 | Intégration déchargée pendant que la carte est affichée | « Kanban indisponible », essais espacés ; reprise seule au rechargement |
| CL12 | Mode sans échec de HA | aucun module chargé : HA affiche son erreur « élément inconnu » pour la carte (documenté) |
| CL13 | Ancien bundle sur une tablette après une mise à jour | bandeau « nouvelle version » (si `hass.panels` est disponible) |
| CL14 | Clé mal orthographiée (`colones`) | ignorée, avertie dans la console et dans l'éditeur |

---

## 9. Valeurs de départ des textes (extraits)

| Clé | Texte |
|---|---|
| carte | « Kanban » (titre par défaut), « Ouvrir le Kanban », « Modifier dans le Kanban », « Chargement du Kanban… », « Le Kanban n'a pas pu se charger. », « Recharger la page », « Aperçu : lecture seule », « Un projet de cette carte n'existe plus : vérifiez sa configuration. » |
| un enfant à la fois | « Mes tâches », « Rien à faire pour l'instant. Regarde ce qui est à prendre ! », « Fini : », « {n} idée attend le oui » / « {n} idées attendent le oui », « C'est moi ! », « Sans toucher l'écran un moment, la tablette revient à « Qui es-tu ? ». » |
| éditeur | rubriques « Affichage », « Vue de départ », « Filtres », « Colonnes », « Mode enfants », « Tablette » ; « Comme le panneau », « Partir d'une vue enregistrée », « Un enfant à la fois », « Tous les enfants », « Retour automatique (minutes) », « Au moins une colonne. », « (introuvable) », « Clé inconnue ignorée : {cle} », « Copiée de la vue « {nom} ». Changer cette vue ensuite ne change pas la carte. » |

---

## 10. Risques

| # | Risque | Hypothèse et parade |
|---|---|---|
| R1 | Le « fantôme » du glisser (`position: fixed`) se décale si un ancêtre de la carte dans la grille de HA crée un bloc conteneur (`transform`, `filter`, `contain: layout`, `container-type`) | non mesurable sans HA ; à essayer sur l'instance (l06). Parade prête : positionner le fantôme par rapport au rectangle de la carte quand `offsetParent` du fantôme n'est pas le document |
| R2 | Régression du panneau en extrayant le socle | étape 1 mécanique, isolée, tests du panneau inchangés |
| R3 | Le bundle grossit (carte, éditeur, nouvelle disposition : + 40 à 60 Ko estimés) pour les utilisateurs du panneau | mesuré dans la PR, sans seuil bloquant (comme R9 de P1-d) ; le chargeur, lui, est borné par un test |
| R4 | Un import de module échoué reste en échec dans le navigateur | « Recharger la page » (3.2.3) |
| R5 | `hass.panels` absent de l'objet `hass` d'une carte | pas de bandeau (repli silencieux) ; à vérifier (l06) |
| R6 | La connexion fermée par HA après 5 minutes d'écran caché | reconnexion et instantané au réveil (P1-c) ; option du navigateur documentée dans le guide (P4) |
| R7 | Les composants internes de HA changent | l'éditeur et la carte n'en utilisent aucun, à part `ha-card` (élément de base de toutes les cartes, sans lequel la carte reste lisible) |
| R8 | La tablette garde un enfant choisi plus longtemps si un parent allonge `retour_auto` | voulu par le brief (« réglable ») ; défaut de 2 minutes ; plafond de 30 |
| R9 | Plusieurs cartes, donc plusieurs abonnements | coût serveur faible ; abonnement partagé possible plus tard sans changer les composants |
| R10 | En disposition « masonry » ou « panneau » de HA, la hauteur suit le contenu | les tableaux de bord « sections » sont recommandés dans le README ; hauteur fixe réglable possible plus tard |
| R11 | Sans interrupteur dans la carte, un parent ne peut pas éteindre le mode enfants sur la tablette en un geste | voulu (un enfant ne peut pas l'éteindre) ; le panneau garde l'interrupteur à appui maintenu |
| R12 | Le panneau réservé aux administrateurs | le lien « Ouvrir le Kanban » n'aboutit pas pour un parent non administrateur ; mise en garde du README déjà présente ; la carte, elle, fonctionne |

**Non vérifié** (demande une vraie instance de HA, carte l06) :
- le chargement par `add_extra_js_url` dans un vrai frontend : sélecteur de cartes, éditeur visuel, aperçu, redimensionnement dans la grille, mode édition ;
- la carte sur la vraie tablette de 10 pouces (lisibilité, glisser au doigt dans un tableau de bord qui défile, fantôme, performance) et dans l'app Companion ;
- la mémoire sur plusieurs jours ; la coupure après 5 minutes d'écran caché, puis la reconnexion au réveil ;
- `hass.panels` et le bandeau de version après une vraie mise à jour ;
- les clés de vue `max_columns` et `column_span` de l'exemple YAML.

---

## 11. Mises à jour (à reporter dans la PR)

**Dans `conception/conception.html` :**
1. **Section 5**, Architecture, après « Le panneau et la carte sont écrits en Lit… » : « La carte `custom:kanban-familial-card` se charge toute seule : l'intégration ajoute un petit module à chaque page de HA, qui n'importe le code du Kanban (le même que celui du panneau) qu'à l'affichage de la carte ou de son éditeur. »
2. **Section 7**, nouveau paragraphe « Carte murale, lot P3-c » :
   - options : vue, filtres, colonnes, mode enfants auto, oui ou non, taille ;
   - pas d'interrupteur : la configuration décide ;
   - disposition « un enfant à la fois » (maquette Tablette) ou couloirs ;
   - retour automatique réglable, de 1 à 30 minutes ;
   - toucher une carte ouvre l'aperçu ; « Modifier dans le Kanban » mène à la fiche dans le panneau ;
   - écrans « J'ai une idée » et « Mes étoiles » en plein écran.
3. **Section 10** : P3-c livré à la fusion de la PR (par l'orchestrateur).
4. **Section 11** :
   - la question Q1 de la section 12, puis sa réponse ;
   - « Décidé dans le lot P3-c » : chargeur léger et bundle unique ; une configuration qui recopie la vue enregistrée ; pas d'interrupteur ; aperçu en lecture seule dans l'éditeur ; un seul délai de retour ; lien d'édition vers `/ticket/<id>/modifier`.

**Dans `developpement/brief-commun.md`** (décisions du 28/11, puce « Écrans ») :
5. ajouter : « Lot P3-c (intégration 0.9.0) : carte `custom:kanban-familial-card`, chargée automatiquement (module léger, code du panneau importé à la demande) ; options vue, filtres, colonnes, mode enfants (auto, oui, non, sans interrupteur), disposition (un enfant à la fois ou couloirs), taille, retour automatique (1 à 30 minutes, 2 par défaut, qui remplace sur la carte le délai de l'écran partagé) ; mêmes droits que le panneau ; aperçu au toucher, fiche dans le panneau par `/kanban-familial/ticket/<id>/modifier` ; lecture seule dans l'éditeur », puis la réponse à Q1.

**Dans `developpement/README.md`** : une section « Lot P3-c (version 0.9.0) » (rôle de `panneau.py` et des deux fichiers construits ; mode sans échec ; non vérifié), et cet exemple :

```yaml
# Tablette murale (compte de l'écran partagé) : le tableau des enfants,
# un enfant à la fois, retour à « Qui es-tu ? » après 2 minutes sans contact.
type: custom:kanban-familial-card
titre: Nos tâches
vue: depart
mode_enfants: auto
disposition_enfants: un_enfant
retour_auto: 2
grid_options:
  columns: 12
  rows: 11
```

```yaml
# Tableau de bord d'un parent : la maison et le quotidien, rangés par projet,
# sans les colonnes Idées et En attente, en taille compacte.
type: custom:kanban-familial-card
titre: Maison
vue: globale
projets: [maison, quotidien]
regroupement: projet
colonnes: [a_faire, en_cours, fait]
mode_enfants: non
taille: compacte
```

```yaml
# Une vue « sections » pour la tablette : le Kanban sur deux colonnes,
# la météo et l'agenda des échéances à côté. (max_columns et column_span se
# règlent aussi dans l'interface : « nombre de sections en largeur », « largeur
# de la section » ; à vérifier sur l'instance de test, l06.)
views:
  - title: Tablette
    type: sections
    max_columns: 3
    sections:
      - type: grid
        column_span: 2
        cards:
          - type: custom:kanban-familial-card
            titre: Nos tâches
      - type: grid
        cards:
          - type: weather-forecast
            entity: weather.maison
          - type: calendar
            entities:
              - calendar.kanban_echeances
```

Toutes les options sont listées dans un tableau (celui de 3.4.1), avec la mention : « la carte se configure aussi dans l'éditeur visuel ».

**Dans `developpement/frontend/README.md`** : la carte (chargeur, socle, éditeur), la page `demo/tableau-de-bord.html` et ses paramètres, les captures P3-c.

**Dans `CLAUDE.md`** : rien (la table des lots est juste).

---

## 12. Questions pour l'utilisateur

Une seule question ne se tranche pas avec les règles validées. Elle a un **repli prudent**, appliqué par défaut, qui se change par une ligne de configuration, sans migration ni perte.

- **Q1 : sur la tablette, quelle disposition par défaut quand une enfant a touché sa tête ?**
  *Repli, à confirmer :* « un enfant à la fois », comme la maquette `Tablette` : ses tâches en grand à gauche, « Qui veut s'en occuper ? » à droite. Cette disposition a été dessinée pour cet écran, et elle tient mieux dans une carte qui partage la largeur avec la météo et l'agenda. L'autre choix : le tableau des enfants du panneau (un couloir par enfant, cinq colonnes), que la famille a déjà aimé, au prix de colonnes plus étroites. Les deux sont disponibles (`disposition_enfants`). Pour un parent, la carte montre toujours les couloirs.

Les autres choix de ce document sont tranchés ici et ne demandent pas l'avis de l'utilisateur :
- chargeur léger et bundle unique ;
- recopie de la vue enregistrée ;
- pas d'interrupteur dans la carte ;
- aperçu en lecture seule dans l'éditeur ;
- un seul délai de retour, 2 minutes par défaut ;
- pas de création par un parent dans la carte ;
- lien « Ouvrir le Kanban » réservé aux parents ;
- route `/modifier`.

---

## 13. Piste pour le mode nuit (hors lot, pour le compte rendu)

La carte n'a rien à faire la nuit : écran caché, elle arrête sa minuterie, et HA ferme lui-même la connexion après 5 minutes ; au réveil, la reconnexion est silencieuse et le retour automatique a déjà ramené « Qui es-tu ? ». Si la tablette tourne sous **Fully Kiosk Browser**, l'intégration de HA du même nom expose l'allumage de l'écran, sa luminosité et l'écran de veille, ainsi que l'action `fully_kiosk.load_url` : une automatisation peut éteindre l'écran à 21 h et le rallumer à 7 h, ou au passage devant le détecteur de mouvement de la tablette. Avec l'app Companion, ce sont les réglages d'écran de l'appareil. À proposer dans le guide de mise en service (P4).

---

## 14. Écarts avec les maquettes (lues seulement, non modifiées)

- **E1.** La maquette `Tablette` occupe tout l'écran (1280 × 800). Dans la carte, la disposition tient dans la grille du tableau de bord : la colonne « Qui veut s'en occuper ? » prend 38 % de la largeur (300 px au moins), et non 420 px fixes ; sous 700 px, les deux blocs s'empilent.
- **E2.** Pas de police Fredoka ni Nunito : la police du système, en gras, comme P3-b (E4).
- **E3.** « Mes tâches » montre aussi les tickets **en pause** (après À faire, avec « Je reprends ») ; la maquette n'en a pas.
- **E4.** À la limite, le bouton dit « Finis d'abord une tâche » (texte de P3-b), et non « Finis-en une ».
- **E5.** La pastille d'étoiles ouvre « Mes étoiles » en dialogue plein écran, et « J'ai une idée » s'ouvre aussi en dialogue, au lieu de pages séparées.
- **E6.** Le titre « Tablette cuisine » de la maquette devient le titre configurable de la carte (« Kanban » par défaut).
- **E7.** La phrase d'aide en pied est raccourcie et masquée en taille compacte.
- **E8.** La carte n'a pas l'interrupteur « Mode enfants » de `VueEnfants` : sa configuration en tient lieu.
- **E9.** Les colonnes masquées par la configuration disparaissent aussi de cette disposition (ligne « Fini », compte des idées).

---

## 15. Sources

**Home Assistant (code de référence, HA 2026.11.3, venv de `pytest-homeassistant==2026.11.3`)**
- `homeassistant/components/frontend/__init__.py` : `add_extra_js_url` et `remove_extra_js_url` (l. 313-328), `UrlManager` (l. 136-161), `__all__` (l. 115-133), création des gestionnaires d'URL dans `async_setup` (l. 536-542), insertion dans `index.html` et mode sans échec (l. 659-689), `frontend/subscribe_extra_js` (l. 855-870).
- `homeassistant/components/http/static.py` : `CachingStaticResource`, `Cache-Control: public, max-age=2678400`.

**Home Assistant (documentation)**
- Cartes personnalisées (`setConfig`, `hass`, `getCardSize` en unités de 50 px, `getGridOptions` sur 12 colonnes et des rangées de 56 px séparées de 8 px, `rows: "auto"`, `preview`, `context-request`) : https://contributors.home-assistant.io/frontend/custom-ui/card/ (redirigée depuis https://developers.home-assistant.io/docs/frontend/custom-ui/custom-card/)
- Éditeur et sélecteur de cartes (`window.customCards` : `type`, `name`, `description`, `preview`, `documentationURL` ; `getStubConfig(hass, entities, entitiesFallback)` ; `getConfigForm` ; `getConfigElement`, `config-changed` avec `detail: { config }`, `bubbles` et `composed`) : https://contributors.home-assistant.io/frontend/custom-ui/card-editor/
- Prise en charge des « sections » par les cartes personnalisées (`getGridOptions`, exemple) : https://contributors.home-assistant.io/blog/2024/11/06/custom-card-sections-support
- `extra_module_url` (modules chargés par `import()`) : https://www.home-assistant.io/integrations/frontend/
- Vue « sections » (largeur maximale en sections, sections sur plusieurs colonnes) : https://www.home-assistant.io/dashboards/sections/
- Enregistrer une ressource à la main (ce que le chargement automatique évite) : https://developers.home-assistant.io/docs/frontend/custom-ui/registering-resources
- Fully Kiosk Browser (écran, luminosité, écran de veille, `fully_kiosk.load_url`) : https://www.home-assistant.io/integrations/fully_kiosk/

**Frontend de HA et usage**
- Navigation du frontend (`navigate` : `history.pushState` ou `replaceState`, puis `location-changed`) : https://github.com/home-assistant/frontend/blob/dev/src/common/navigate.ts
- Coupure de la connexion d'un onglet caché depuis 5 minutes (`suspendWhenHidden`) : correctif de 2020 relevé dans https://gist.github.com/balloob/3464f55b09442e5f71f72ecf81533ead et retours d'usage dans https://community.home-assistant.io/t/please-add-an-option-to-disable-the-automatically-disconnect-if-a-tab-has-been-hidden-for-5-minutes-feature-in-112/208811 (comportement actuel à vérifier sur l'instance, l06)
- Exemple d'usage de `add_extra_js_url` par une intégration (HACS, tiers, non officiel) : https://community.home-assistant.io/t/developer-guide-embedded-lovelace-card-in-a-home-assistant-integration/974909

**Web**
- Page Visibility API (`visibilitychange`, `document.visibilityState`) : https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API
- `IntersectionObserver` : https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API

**Projet**
- `developpement/brief-P3-c.md`, `brief-commun.md` ; analyses P1-c (client, reconnexion, sélecteur, bandeau de version), P2-b (lien de notification), P3-b (mode enfants, 3.9, E1) ; `conception/conception.html`, sections 5, 7, 10 et 11 ; maquettes `Tablette` et `VueEnfants`.

---

## 16. Décisions de la relecture (tour 1)

Un constat important et deux mineurs, tous corrigés avec un test qui échoue sur le code d'avant (`test/relecture-p3c.test.ts`, `test/etat-tableau.test.ts`, `test/carte-fuite.test.ts`).

- **« À prendre » de la vue par personne (CA6, CA7).** Les blocs « À prendre par le groupe X » recevaient tous les tickets visibles : un ticket d'un autre projet ou d'une colonne masquée s'y montrait. Ils suivent maintenant, sur la carte, les **projets de la configuration** et les **colonnes affichées**, en disposition large (`kf-vue-personne`) comme étroite (`kf-mobile`). Les projets passent par un crochet du socle, `ticketsDesProjets(etat, tickets)` : la carte garde ceux de `projetsDeLaCarte`, **même après une vue choisie à la main** (le sélecteur « Afficher » rend une vue sans filtre de projets) ; le panneau garde tous les tickets. Le même crochet sert au tableau des enfants (3.4.2). Les colonnes : les composants gardent les tickets des `statuts` reçus, les cinq par défaut. Le panneau ne change pas (test de non-régression, large et étroit).
- **Écrans pleins et rotation de la tablette.** « J'ai une idée » et « Mes étoiles » couvrent la fenêtre : leur disposition étroite (moins de 700 px) se lit par `matchMedia("(max-width: 699px)")`, écouté (`change`) **le seul temps où un écran plein est ouvert**, retiré à sa fermeture et au démontage. Sans `matchMedia` (jsdom), la largeur est lue au rendu, comme avant. Pas de règle CSS en `@media` : la disposition étroite tient à la classe `etroit`, posée sur de nombreux sélecteurs du thème des enfants ; les dupliquer serait fragile.
- **Pierres tombales bornées.** Entre deux instantanés, l'état garde au plus `PIERRES_TOMBALES_MAX` = 256 pierres tombales ; au-delà, les plus anciennes sont oubliées (une pierre de nouveau posée redevient la plus récente). Une borne en nombre plutôt qu'en durée : les réducteurs restent purs, sans horloge. Pas de ticket fantôme en pratique : une pierre ne sert qu'à écarter un résultat de commande ou un événement en retard de quelques secondes, et il faudrait 256 autres retraits entre-temps (des semaines d'usage familial) ; tout nouvel instantané, à chaque reconnexion, refait l'état depuis le serveur. Le test de non-fuite a un troisième scénario, une semaine **sans reconnexion** (6.3), où la borne est atteinte dès le premier jour.

## 17. Décisions de la relecture (tour 2)

Thème commun : **la carte respecte ses `projets` et ses `colonnes` partout ; le panneau ne change pas.** Deux constats importants et deux mineurs, tous corrigés avec un test qui échoue sur le code d'avant (`test/relecture-p3c.test.ts`, onze cas), et des tests de non-régression du panneau, large et étroit.

- **Ni « À valider » dans la carte (CA11).** « Mes tâches » d'un parent montrait le bloc `kf-a-valider` (avec les idées de tous les projets), en large comme en étroit. Un crochet du socle, `avecAValider()`, vrai dans le panneau et faux dans la carte, est passé en propriété à `kf-vue-personne` et `kf-mobile`. Les idées se valident dans le panneau.
- **Le tableau garde les projets de la carte après une vue choisie à la main (3.4.2).** Le sélecteur « Afficher » (`vueGroupe`, `vueMesTaches`, un membre) et les puces de projets de la vue globale ramenées à « tous » rendent une vue sans filtre de projets : le tableau montrait alors tous les projets, alors que les blocs « À prendre » restaient limités. La carte redéfinit `surVueChoisie()` : une vue choisie dont `projets` est nul reprend `projetsDeLaCarte`. Les onglets de projets (vue par projet, large et téléphone) ne proposent déjà que ceux de la carte et donnent toujours un projet : rien à reprendre (vérifié par un test). Une puce de la vue globale peut encore ajouter un projet hors de la carte (exploration, ramenée par le retour automatique) : non traité dans ce tour.
- **Mention de « Mes tâches ».** « 2 en cours · 1 à faire · 1 en attente » se calcule sur les tickets des projets de l'hôte (le même jeu que les blocs « À prendre ») et ne compte que les colonnes affichées : une colonne masquée disparaît de la mention (`resumeMembre(tickets, membre, statuts)`, `textes.personne.resumePartie`). Dans le panneau, toutes les colonnes : texte inchangé.
- **Sélecteur « Afficher ».** Sur une carte limitée à des projets, le libellé « Tous les projets » devient le nom des projets (« Projets : Quotidien, Maison », « Projet : École ») : plus exact qu'un libellé générique, et utile à la famille. Sans projets configurés, et dans le panneau : « Tous les projets ».
- **« Qui es-tu ? » (décision de l'orchestrateur).** Sur la carte, le nombre de tâches sous chaque avatar suit les projets de la carte (même crochet `ticketsDesProjets`, propriété `tickets` de `kf-qui-es-tu`) ; le panneau compte toujours tous les projets.
