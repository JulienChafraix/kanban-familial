# frontend/ : le panneau « Kanban »

Le panneau de la barre latérale de Home Assistant, en TypeScript et Lit 3 (lot P1-c, voir `../analyses/P1-c.md`). Le lot P1-d y ajoute la fiche ticket, le picto et la nature des tickets, et l'écran Paramètres (voir `../analyses/P1-d.md`). Le lot P2-a y ajoute l'archivage des membres et des groupes (bouton « Archiver », carte « Archivés », archivés retirés de tous les choix) et l'entité `todo.kanban_…` de chaque projet dans les Paramètres (voir `../analyses/P2-a.md`). Le lot P2-b y ajoute la carte « Notifications aux parents » des Paramètres, l'ouverture d'un ticket par le lien d'une notification (`/kanban-familial/ticket/<id>`), la mise en évidence d'une relance échue et la mention « Créé par une automatisation » (voir `../analyses/P2-b.md`).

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

`npm run demo` sert la page sur **http://localhost:5173/demo/** (port fixe, local seulement). Elle monte le panneau avec un faux `hass` (personnes `person.*` comprises) et un faux serveur (`demo/faux-serveur.ts`) qui applique l'essentiel des règles de P1-b, P1-d et P2-a : versions, droits d'un enfant, limite d'en-cours, motif obligatoire, natures, refus des suppressions, comptes HA et écrans partagés, archivage des membres et des groupes, et, depuis P2-b, les téléphones des parents et le message de test (le premier réussit, le suivant échoue sur un téléphone). Le faux `hass` contient aussi les listes `todo.kanban_*` (attribut `projet_id`), et les données comptent un membre et un groupe libre archivés. Les onglets ouverts se synchronisent (BroadcastChannel), comme plusieurs écrans. Les données d'exemple (`demo/donnees-demo.ts`) reprennent la famille fictive des maquettes ; ce sont les seuls endroits du code où figurent ces prénoms.

Paramètres d'URL :

| Paramètre | Valeurs |
|---|---|
| `profil` | `parent` (défaut : le parent de démonstration), `enfant` (un enfant de démonstration), `ecran` (tablette), `lecteur`, `admin` (parent sans membre) |
| `theme` | `clair` (défaut), `sombre` |
| `scenario` | `refus`, `conflit`, `limite` (le prochain déplacement est refusé), `deconnexion` (coupure après 3 s, retour après 8 s), `hors-ligne` (coupure après 1 s, sans retour), `lent` (réponses après 2 s) |
| `vue` | `globale`, `projet`, `personne` (groupe Enfants), `mes-taches` ; avec `projet=<id>` (défaut `vacances`) et `regrouper=aucun\|projet\|personne` |
| `enfant` | identifiant d'un enfant de `demo/donnees-demo.ts` : sur l'écran partagé, enfant déjà choisi |
| `onglet` | colonne affichée sur téléphone : `a_faire`, `en_cours`, `en_attente`, `fait`, `idee` |
| `ouvrir` | `attente` (dialogue du motif), `apercu`, `refus` (déplacement refusé au bout de 0,5 s), `menu` (menu Vues). P1-d : `erreur-fiche` (l'enregistrement de la fiche est refusé au champ motif), `conflit-fiche` (le ticket ouvert est modifié sur un autre écran), `confirmer-supprimer`, `confirmer-ecarter`, `icones` (recherche d'icônes ouverte), `membre:<id>`, `projet:<id>`, `refus-membre` (suppression d'un membre refusée), `confirmer-ecran`. P2-a : `archiver-membre:<id>` et `archiver-groupe:<id>` (confirmation « Archiver »), `refus-archivage:<id>` (archivage refusé, tickets ouverts listés), `archives` (carte « Archivés » dépliée). P2-b : `notifications` (avec `ecran=parametres` : carte « Notifications aux parents » amenée à l'écran) |
| `route` | P2-b : `/ticket/<id>`, comme le lien d'une notification (`route.path` que HA passe au panneau) ; l'aperçu s'ouvre, puis l'URL perd ce paramètre |
| `fiche` | P1-d : `nouveau`, ou l'identifiant d'un ticket de `demo/donnees-demo.ts` (`lavabo` : en attente, comme la maquette) |
| `statut` | P1-d : colonne préremplie de `fiche=nouveau` (`idee`, `a_faire`…) |
| `ecran` | P1-d : `parametres` |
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

Captures du lot P1-d (analyse, section 11), dans `captures/P1-d/` ; `<enfant>` est l'identifiant du premier enfant de `demo/donnees-demo.ts` :

| # | Capture | Taille | URL |
|---|---|---|---|
| 1 | Tableau d'un parent : pictos, étoiles | 1280 × 800 | `/demo/?profil=parent&vue=globale` |
| 2 | Fiche en création, grille de pictos | 1280 × 800 | `/demo/?profil=parent&fiche=nouveau&statut=a_faire` |
| 3 | Fiche en édition d'un ticket en attente | 1280 × 800 | `/demo/?profil=parent&fiche=lavabo` |
| 4 | Recherche d'icônes ouverte | 1280 × 800 | `/demo/?profil=parent&fiche=nouveau&ouvrir=icones` |
| 5 | Erreur au bon champ (motif) | 1280 × 800 | `/demo/?profil=parent&fiche=lavabo&ouvrir=erreur-fiche` (attendre 1 s) |
| 6 | Conflit de version, « Recharger » | 1280 × 800 | `/demo/?profil=parent&fiche=lavabo&ouvrir=conflit-fiche` (attendre 1 s) |
| 7 | Confirmation dans la page : Supprimer | 1280 × 800 | `/demo/?profil=parent&fiche=lavabo&ouvrir=confirmer-supprimer` |
| 8 | Tablette, enfant choisi : lecture | 1280 × 800 | `/demo/?profil=ecran&enfant=<enfant>&fiche=fournitures` |
| 9 | Tablette, enfant choisi : « J'ai une idée » | 1280 × 800 | `/demo/?profil=ecran&enfant=<enfant>&fiche=nouveau&statut=idee` |
| 10 | Paramètres | 1280 × 800 | `/demo/?profil=parent&ecran=parametres` |
| 11 | Paramètres : formulaire d'un membre | 1280 × 800 | `/demo/?profil=parent&ecran=parametres&ouvrir=membre:<enfant>` |
| 12 | Paramètres : formulaire d'un projet | 1280 × 800 | `/demo/?profil=parent&ecran=parametres&ouvrir=projet:vacances` |
| 13 | Paramètres : suppression d'un membre refusée | 1280 × 800 | `/demo/?profil=parent&ecran=parametres&ouvrir=refus-membre` |
| 14 | Paramètres : confirmation d'un écran partagé | 1280 × 800 | `/demo/?profil=parent&ecran=parametres&ouvrir=confirmer-ecran` |
| 15 | Paramètres, thème sombre | 1280 × 800 | `/demo/?profil=parent&ecran=parametres&theme=sombre` |
| 16 | Téléphone : fiche en plein écran | 390 × 844 | `/demo/?profil=parent&fiche=nouveau&narrow=1` |
| 17 | Téléphone : Paramètres | 390 × 844 | `/demo/?profil=parent&ecran=parametres&narrow=1` |

Captures du lot P2-a (analyse, section 11), dans `captures/P2-a/` :

| # | Écran | Taille | URL |
|---|---|---|---|
| 1 | Paramètres : entités `todo.kanban_…` des projets, carte « Archivés » ouverte | 1280 × 800 | `/demo/?profil=parent&ecran=parametres&ouvrir=archives` |
| 2 | Paramètres : confirmation « Archiver » d'un membre | 1280 × 800 | `/demo/?profil=parent&ecran=parametres&ouvrir=archiver-membre:<enfant>` |
| 3 | Paramètres : suppression refusée, « Archiver » proposé | 1280 × 800 | `/demo/?profil=parent&ecran=parametres&ouvrir=refus-membre` |
| 4 | Paramètres : archivage refusé, tickets ouverts listés | 1280 × 800 | `/demo/?profil=parent&ecran=parametres&ouvrir=refus-archivage:<enfant>` |
| 5 | Téléphone : carte « Archivés » | 390 × 844 | `/demo/?profil=parent&ecran=parametres&ouvrir=archives&narrow=1` |

Les entités elles-mêmes (listes, capteurs, calendrier) demandent une vraie instance de Home Assistant : leurs captures viendront avec l'instance de test.

Captures du lot P2-b (analyse, section 9), dans `captures/P2-b/` :

| # | Écran | Taille | URL |
|---|---|---|---|
| 1 | Paramètres : carte « Notifications aux parents » | 1280 × 800 | `/demo/?profil=parent&ecran=parametres&ouvrir=notifications` |
| 2 | Téléphone : la même carte | 390 × 844 | `/demo/?profil=parent&ecran=parametres&ouvrir=notifications&narrow=1` |
| 3 | Téléphone : aperçu ouvert par le lien d'une notification (« Créé par une automatisation ») | 390 × 844 | `/demo/?profil=parent&route=/ticket/linge&narrow=1` |
| 4 | Tableau : carte en attente « à relancer », en tête de colonne | 1280 × 800 | `/demo/?profil=parent&vue=globale` |

La notification elle-même (écran verrouillé, ouverture dans l'app Companion) demande un vrai téléphone.

Sans `<ha-icon>`, les icônes mdi s'affichent par leur nom en petit texte (ou pas du tout pour l'icône de projet d'une carte) ; les émojis dépendent de la police du navigateur.

## Organisation

| Dossier | Contenu |
|---|---|
| `src/api/` | Types de l'API WebSocket, client (abonnement, reconnexion, commandes), traduction des erreurs |
| `src/etat/` | Logique pure : réducteurs de l'état, droits, vues, ordre, temps, écran partagé, vues enregistrées, déplacements optimistes ; P1-d : brouillon de la fiche (`fiche.ts`), picto, markdown, étoile, Paramètres |
| `src/donnees/` | P1-d : grille d'émojis (`pictos.ts`) et icônes mdi avec leurs mots-clés français (`icones-mdi.ts`) |
| `src/glisser/` | Glisser-déposer : machine d'états, calcul de la cible, contrôleur Pointer Events |
| `src/composants/` | Composants `kf-*` (rendus dans la racine d'ombre du panneau) |
| `src/kanban-familial-panel.ts` | Élément racine enregistré par l'intégration |
| `test/` | Tests Vitest ; `test/outils/` : faux client WebSocket, données neutres |
| `demo/` | Page de démonstration |

## Licences

Seul Lit est embarqué dans le bundle (le lot P1-d n'ajoute aucune dépendance : le markdown et la recherche d'icônes sont écrits ici) ; son avis BSD-3-Clause est reproduit dans `../custom_components/kanban_familial/frontend/LICENCES-TIERS.txt`. Les autres paquets ne servent qu'à construire et tester. Licences vérifiées avec `npm view <paquet> license` le 28/11/2026 :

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
