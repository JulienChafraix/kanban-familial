# frontend/ : le panneau « Kanban »

Le panneau de la barre latérale de Home Assistant, en TypeScript et Lit 3 (lot P1-c, voir `../analyses/P1-c.md`).

Le bundle construit, un module ES unique, est **commité** dans `../custom_components/kanban_familial/frontend/kanban-familial-panel.js` : l'intégration s'installe telle quelle. La CI vérifie qu'il est identique à celui qu'elle construit (job `frontend`).

## Prérequis

Node 26 et npm 11 (`.nvmrc`). Les paquets s'installent dans ce dossier (`node_modules/`, ignoré par git), avec les versions exactes de `package-lock.json` :

```sh
cd developpement/frontend
npm ci
```

## Commandes

| Commande | Effet |
|---|---|
| `npm run lint` | ESLint (TypeScript et règles Lit ; `innerHTML` et `unsafeHTML` interdits) |
| `npm run typecheck` | `tsc --noEmit` (mode strict, sans décorateurs) |
| `npm test` | Vitest dans jsdom (`test/*.test.ts`) |
| `npm run build` | Construit le bundle dans `../custom_components/kanban_familial/frontend/`. **À committer** après toute modification de `src/`. |
| `npm run build:dev` | Bundle de débogage avec source map, dans `dist/` (hors dépôt) |
| `npm run demo` | Page de démonstration sur http://localhost:5173/demo/ |

Après `npm run build`, relancer les tests Python : l'empreinte du bundle sert de paramètre `v` dans l'URL du panneau.

### Bundle reproductible

Le même bundle doit sortir sous Windows et sous Linux : sources en LF (`.gitattributes`, `.editorconfig`), versions exactes, Node 26, pas de source map, pas de date ni de chemin absolu. Pour vérifier en local, construire deux fois et comparer :

```sh
npm run build && sha256sum ../custom_components/kanban_familial/frontend/kanban-familial-panel.js
```

En cas d'écart en CI, le job `frontend` dépose le bundle construit en artefact (`bundle-construit`).

Si `package-lock.json` doit être régénéré, le faire depuis un dossier propre (`node_modules` supprimé) et vérifier que les binaires optionnels Linux (`@rolldown/binding-linux-x64-gnu`, `lightningcss-linux-x64-gnu`) y figurent, sinon `npm ci` échoue en CI.

## Page de démonstration

`npm run demo` sert la page sur **http://localhost:5173/demo/** (port fixe, local seulement). Elle monte le panneau avec un faux `hass` et un faux serveur (`demo/faux-serveur.ts`) qui applique l'essentiel des règles de P1-b : versions, droits d'un enfant, limite d'en-cours, motif obligatoire. Les onglets ouverts se synchronisent (BroadcastChannel), comme plusieurs écrans. Les données d'exemple (`demo/donnees-demo.ts`) reprennent la famille fictive des maquettes ; ce sont les seuls endroits du code où figurent ces prénoms.

Paramètres d'URL :

| Paramètre | Valeurs |
|---|---|
| `profil` | `parent` (défaut : le parent de démonstration), `enfant` (un enfant de démonstration), `ecran` (tablette), `lecteur`, `admin` (parent sans membre) |
| `theme` | `clair` (défaut), `sombre` |
| `scenario` | `refus`, `conflit`, `limite` (le prochain déplacement est refusé), `deconnexion` (coupure après 3 s, retour après 8 s), `hors-ligne` (coupure après 1 s, sans retour), `lent` (réponses après 2 s) |
| `vue` | `globale`, `projet`, `personne` (groupe Enfants), `mes-taches` ; avec `projet=<id>` (défaut `vacances`) et `regrouper=aucun\|projet\|personne` |
| `enfant` | identifiant d'un enfant de `demo/donnees-demo.ts` : sur l'écran partagé, enfant déjà choisi |
| `onglet` | colonne affichée sur téléphone : `a_faire`, `en_cours`, `en_attente`, `fait`, `idee` |
| `ouvrir` | `attente` (dialogue du motif), `apercu`, `refus` (déplacement refusé au bout de 0,5 s), `menu` (menu Vues) |
| `narrow` | `1` ou `0` pour forcer la disposition ; sinon téléphone si la largeur est d'au plus 870 px, comme HA |

Exemples (captures de l'analyse, section 11) :

| Capture | Taille | URL |
|---|---|---|
| Vue globale, clair | 1280 × 800 | `/demo/?vue=globale` |
| Vue globale, sombre | 1280 × 800 | `/demo/?vue=globale&theme=sombre` |
| Vue par projet, couloirs par personne | 1280 × 800 | `/demo/?vue=projet&projet=vacances` |
| Écran partagé : « Qui es-tu ? » | 1280 × 800 | `/demo/?profil=ecran` |
| Écran partagé, enfant choisi | 1280 × 800 | `/demo/?profil=ecran&enfant=<id>` (`<id>` : premier enfant de `demo/donnees-demo.ts`) |
| Dialogue « Mettre en attente » | 1280 × 800 | `/demo/?vue=globale&ouvrir=attente` |
| Refus du serveur | 1280 × 800 | `/demo/?vue=globale&ouvrir=refus` (attendre 1 s ; le message reste 8 s) |
| Téléphone : « Mes tâches » d'un parent | 390 × 844 | `/demo/` |
| Téléphone : vue globale, En cours, connexion perdue | 390 × 844 | `/demo/?vue=globale&onglet=en_cours&scenario=hors-ligne` (attendre 1 s) |

Les captures vont dans `captures/P1-c/`.

## Organisation

| Dossier | Contenu |
|---|---|
| `src/api/` | Types de l'API WebSocket, client (abonnement, reconnexion, commandes), traduction des erreurs |
| `src/etat/` | Logique pure : réducteurs de l'état, droits, vues, ordre, temps, écran partagé, vues enregistrées, déplacements optimistes |
| `src/glisser/` | Glisser-déposer : machine d'états, calcul de la cible, contrôleur Pointer Events |
| `src/composants/` | Composants `kf-*` (rendus dans la racine d'ombre du panneau) |
| `src/kanban-familial-panel.ts` | Élément racine enregistré par l'intégration |
| `test/` | Tests Vitest ; `test/outils/` : faux client WebSocket, données neutres |
| `demo/` | Page de démonstration |

## Licences

Seul Lit est embarqué dans le bundle ; son avis BSD-3-Clause est reproduit dans `../custom_components/kanban_familial/frontend/LICENCES-TIERS.txt`. Les autres paquets ne servent qu'à construire et tester. Licences vérifiées avec `npm view <paquet> license` le 28/11/2026 :

| Paquet | Version | Licence | Dans le bundle |
|---|---|---|---|
| `lit` (avec `lit-html` 3.3.3, `lit-element` 4.2.2, `@lit/reactive-element` 2.1.2) | 3.3.3 | BSD-3-Clause | oui |
| `vite` | 8.4.0 | MIT | non |
| `vitest` | 5.1.2 | MIT | non |
| `jsdom` | 31.0.1 | MIT | non |
| `typescript` | 6.0.3 | Apache-2.0 | non |
| `eslint` | 10.16.0 | MIT | non |
| `@eslint/js` | 10.0.1 | MIT | non |
| `typescript-eslint` | 8.74.0 | MIT | non |
| `eslint-plugin-lit` | 2.3.1 | MIT | non |
| `globals` | 17.14.0 | MIT | non |

TypeScript reste en 6.0 : `typescript-eslint` 8.74 n'accepte pas TypeScript 7.
