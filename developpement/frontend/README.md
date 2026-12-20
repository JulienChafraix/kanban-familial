# frontend/ : le panneau « Kanban » et la carte Lovelace

Le panneau de la barre latérale de Home Assistant, en TypeScript et Lit 3 (lot P1-c, voir `../analyses/P1-c.md`). Le lot P1-d y ajoute la fiche ticket, le picto et la nature des tickets, et l'écran Paramètres (voir `../analyses/P1-d.md`). Le lot P2-a y ajoute l'archivage des membres et des groupes (bouton « Archiver », carte « Archivés », archivés retirés de tous les choix) et l'entité `todo.kanban_…` de chaque projet dans les Paramètres (voir `../analyses/P2-a.md`). Le lot P2-b y ajoute la carte « Notifications aux parents » des Paramètres, l'ouverture d'un ticket par le lien d'une notification (`/kanban-familial/ticket/<id>`), la mise en évidence d'une relance échue et la mention « Créé par une automatisation » (voir `../analyses/P2-b.md`). Le lot P3-a y ajoute les tâches récurrentes : la section « Répéter » de la fiche (fréquence, base, jours, qui et ordre de la rotation, fin, résumé en clair et 3 prochaines dates lues au serveur), la fiche d'une carte récurrente (bloc « Cette carte », arrêter et reprendre la répétition), le picto « Ticket récurrent » sur la carte, la ligne « carte n° N · Prochaine » de l'aperçu et la carte « Tâches récurrentes » des Paramètres (voir `../analyses/P3-a.md`). Le lot P3-b y ajoute le mode enfants (tableau des enfants : couloirs, gros boutons, « Qui veut s'en occuper ? » et « C'est moi » par avatar, limite d'en-cours, félicitation, sélecteur « Qui es-tu ? » habillé ; allumé ou éteint par écran), les étoiles (tirelire, « Mes étoiles », envies), « J'ai une idée » par pictos, l'écran « Idées à valider » des parents, les avatars kawaii et, dans les Paramètres, les options des étoiles et la carte « Tirelires » (voir `../analyses/P3-b.md`). Le lot P3-c y ajoute la carte Lovelace `custom:kanban-familial-card` pour la tablette murale : un socle commun au panneau et à la carte, la carte et sa disposition « un enfant à la fois » (maquette Tablette), son éditeur visuel en français, le retour automatique réglable, la pause quand la carte est cachée, et un petit chargeur (voir `../analyses/P3-c.md`). Le lot P3-d y ajoute le choix « Quand la carte apparaît-elle ? » de la section « Répéter », la ligne « Prochaine … (apparaît ce jour-là) » de la fiche, de l'aperçu et des Paramètres (avec « Ouvrir la dernière carte » d'une règle qui attend sa carte) et, en mode enfants, le couloir de l'enfant choisi en premier (voir `../analyses/P3-d.md`). Le lot P3-e y ajoute les modèles de tâches : le bouton « Modèles » d'un parent (en-tête ; au téléphone, la paire « Modèles » et « Nouveau ticket » en bas), la feuille « Ajouter depuis un modèle » et son encadré « Choisir… », le message d'information avec « Annuler » (région `role="status"` à part des erreurs), les cartes créées mises en valeur, la page Paramètres › Modèles de tâches (liste ordonnée par poignée ou au clavier, fiche du modèle, archivés) et « Enregistrer comme modèle » dans la fiche d'un ticket (voir `../analyses/P3-e.md`). Le lot P3-f (version 1.3.0) traduit l'interface en anglais : tous les textes passent par deux dictionnaires jumeaux, la langue se règle dans Paramètres › Options (« Comme Home Assistant », « Français », « English ») et change sans rechargement (voir `../analyses/P3-f.md` et la section « Langues » ci-dessous). Le lot P3-i (version 1.6.0) ajoute le champ « À partir de » (l'heure d'apparition) sous « Le jour prévu, pas avant », avec « Vider », et l'heure dans le résumé, « Prochaine » et « La première carte apparaîtra … » (voir `../analyses/P3-i.md`). L'origine et la licence des illustrations sont dans `CREDITS.md`.

Le bundle construit, un module ES unique, est **commité** dans `../custom_components/kanban_familial/frontend/kanban-familial-panel.js` : l'intégration s'installe telle quelle. Depuis P3-c, il contient aussi la carte (`kf-carte-murale`) et son éditeur (`kanban-familial-card-editor`). Une seconde passe (`vite.chargeur.config.ts`) construit le chargeur `kanban-familial-carte.js` (moins de 10 Ko, sans Lit), que l'intégration ajoute à chaque page de HA : il déclare `kanban-familial-card`, valide la configuration et n'importe le bundle, à la même URL que le panneau, qu'à l'affichage d'une carte ou de son éditeur. La CI vérifie que les deux fichiers sont identiques à ceux qu'elle construit (job `frontend`).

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
| `npm run test:couverture` | P4 : Vitest avec la couverture de `src/` (rapport dans `coverage/`, ignoré par git) ; échoue sous les seuils de `vite.config.ts` (lignes 94 %, branches 86 %, fonctions 91 %, instructions 91 %). La CI lance cette commande |
| `npm run build` | Construit le bundle et le chargeur de la carte dans `../custom_components/kanban_familial/frontend/`. **À committer** après toute modification de `src/`. |
| `npm run build:dev` | Bundle de débogage avec source map, dans `dist/` (hors dépôt) |
| `npm run demo` | Page de démonstration sur http://localhost:5173/demo/ ; P3-c : tableau de bord sur http://localhost:5173/demo/tableau-de-bord.html |

Après `npm run build`, relancer les tests Python : l'empreinte du bundle sert de paramètre `v` dans l'URL du panneau.

### Bundle reproductible

Le même bundle doit sortir sous Windows et sous Linux : sources en LF (`.gitattributes`, `.editorconfig`), versions exactes, Node 26, pas de source map, pas de date ni de chemin absolu. Pour vérifier en local, construire deux fois et comparer :

```sh
npm run build && sha256sum ../custom_components/kanban_familial/frontend/kanban-familial-*.js
```

En cas d'écart en CI, le job `frontend` dépose le bundle construit en artefact (`bundle-construit`).

Si `package-lock.json` doit être régénéré, le faire depuis un dossier propre (`node_modules` supprimé) et vérifier que les binaires optionnels Linux (`@rolldown/binding-linux-x64-gnu`, `lightningcss-linux-x64-gnu`) y figurent, sinon `npm ci` échoue en CI.

## Page de démonstration

`npm run demo` sert la page sur **http://localhost:5173/demo/** (port fixe, local seulement). Elle monte le panneau avec un faux `hass` (personnes `person.*` comprises) et un faux serveur (`demo/faux-serveur.ts`) qui applique l'essentiel des règles de P1-b, P1-d et P2-a : versions, droits d'un enfant, limite d'en-cours, motif obligatoire, natures, refus des suppressions, comptes HA et écrans partagés, archivage des membres et des groupes, et, depuis P2-b, les téléphones des parents et le message de test (le premier réussit, le suivant échoue sur un téléphone). Depuis P3-a, il répond aux cinq commandes `recurrence/*` et génère les cartes, avec un moteur **simplifié** propre à la démonstration (`demo/recurrence-demo.ts`) ; les données comptent « Sortir les poubelles » (lundi et jeudi à 20 h, à tour de rôle, carte n° 15, déjà faite 14 fois), « Changer les draps » (2 semaines après avoir été finie, tous ensemble), une règle arrêtée et une règle terminée. Le faux `hass` contient aussi les listes `todo.kanban_*` (attribut `projet_id`), et les données comptent un membre et un groupe libre archivés. Depuis P3-b, il répond à `envie/proposer`, `etoiles/corriger`, `etoiles/journal` et `ticket/assigner`, et tient les comptes et le journal des étoiles avec un moteur **simplifié** propre à la démonstration (`demo/etoiles-demo.ts`) ; les données comptent les tickets de la maquette VueEnfants, une envie en attente et des avatars kawaii. Dans la console, `mesurerCibles()` liste les cibles du mode enfants de moins de 48 px. Les onglets ouverts se synchronisent (BroadcastChannel), comme plusieurs écrans. Les données d'exemple (`demo/donnees-demo.ts`) reprennent la famille fictive des maquettes ; avec les tests de bout en bout (`../e2e/`, lot P4), ce sont les seuls endroits du code où figurent ces prénoms.

Paramètres d'URL :

| Paramètre | Valeurs |
|---|---|
| `profil` | `parent` (défaut : le parent de démonstration), `enfant` (un enfant de démonstration), `ecran` (tablette), `lecteur`, `admin` (parent sans membre) |
| `theme` | `clair` (défaut), `sombre` |
| `scenario` | `refus`, `conflit`, `limite` (le prochain déplacement est refusé), `deconnexion` (coupure après 3 s, retour après 8 s), `hors-ligne` (coupure après 1 s, sans retour), `lent` (réponses après 2 s) ; P3-c : `endurance` (un changement toutes les 2 s, une coupure de 2 s par minute) |
| `vue` | `globale`, `projet`, `personne` (groupe Enfants), `mes-taches` ; avec `projet=<id>` (défaut `vacances`) et `regrouper=aucun\|projet\|personne` |
| `enfant` | identifiant d'un enfant de `demo/donnees-demo.ts` : sur l'écran partagé, enfant déjà choisi |
| `onglet` | colonne affichée sur téléphone : `a_faire`, `en_cours`, `en_attente`, `fait`, `idee` |
| `ouvrir` | `attente` (dialogue du motif), `apercu`, `refus` (déplacement refusé au bout de 0,5 s), `menu` (menu Vues). P1-d : `erreur-fiche` (l'enregistrement de la fiche est refusé au champ motif), `conflit-fiche` (le ticket ouvert est modifié sur un autre écran), `confirmer-supprimer`, `confirmer-ecarter`, `icones` (recherche d'icônes ouverte), `membre:<id>`, `projet:<id>`, `refus-membre` (suppression d'un membre refusée), `confirmer-ecran`. P2-a : `archiver-membre:<id>` et `archiver-groupe:<id>` (confirmation « Archiver »), `refus-archivage:<id>` (archivage refusé, tickets ouverts listés), `archives` (carte « Archivés » dépliée). P2-b : `notifications` (avec `ecran=parametres` : carte « Notifications aux parents » amenée à l'écran). P3-a : `recurrences` (avec `ecran=parametres` : carte « Tâches récurrentes »), `apercu-recurrente` (aperçu de la carte n° 15 des poubelles), `reprise:<id>` (avec `ecran=parametres` : éditeur de la fin d'une règle terminée ouvert, par exemple `reprise:piano`) |
| `route` | P2-b : `/ticket/<id>`, comme le lien d'une notification (`route.path` que HA passe au panneau) ; l'aperçu s'ouvre, puis l'URL perd ce paramètre |
| `fiche` | P1-d : `nouveau`, ou l'identifiant d'un ticket de `demo/donnees-demo.ts` (`lavabo` : en attente, comme la maquette). P3-a : `recurrente-creation` (chaque semaine, lundi et jeudi, à tour de rôle), `recurrente-apres` (2 semaines après avoir été finie, tous ensemble), `recurrente-edition` (carte n° 15 des poubelles). P3-d : `recurrente-attente` (carte n° 5, faite, de « Nourrir le poisson », dont la carte n° 6 attend son jour). P3-i : `recurrente-heure` (dernière carte, faite, de « Fermer les volets », dont la suivante apparaît à 17:30). P3-j : `recurrente-depassee` (carte en retard de « Vider le compost »), et `si-depassee=retirer`, avec toute fiche récurrente, choisit « Elle disparaît le lendemain » |
| `defiler` | P3-a : `repeter` (section « Répéter » de la fiche), `resume` (son encadré), `historique` (bas de la fiche), amenés à l'écran. P3-j : `depassee` (« Si elle n'est pas faite à temps ? » et la suite). P3-k : `envies-jour` (« Envies par jour et par enfant ») |
| `envies-jour` | P3-k : limite de la famille, `aucune` (par défaut) ou 1 à 10 |
| `envies-jour-enfant` | P3-k : limite propre d'un enfant, `<id>:<valeur>` (`<enfant>:1`, `<enfant>:aucune`) |
| `envies-faites` | P3-k : nombre d'envies que l'enfant choisi a déjà demandées aujourd'hui |
| `statut` | P1-d : colonne préremplie de `fiche=nouveau` (`idee`, `a_faire`…) |
| `ecran` | P1-d : `parametres` |
| `narrow` | `1` ou `0` pour forcer la disposition ; sinon téléphone si la largeur est d'au plus 870 px, comme HA |
| `mode` | P3-b : `auto`, `allume`, `eteint` (mode enfants mémorisé pour cet écran, comme dans le panneau ; sans ce paramètre, le choix mémorisé est gardé) |
| `ouvrir` (P3-b) | `idee` (« J'ai une idée »), `envie` (« Une autre envie »), `etoiles` (« Mes étoiles »), `a-valider` (« Idées à valider ») ; avec `ecran=parametres` : `tirelires`, `tirelire:<id>` (correction et historique ouverts), `options` |
| `etape` | P3-b : `2` (avec `ouvrir=idee` : une tuile choisie) |
| `menu` | P3-e : `modeles` (feuille « Ajouter depuis un modèle » ouverte) |
| `appliquer` | P3-e : identifiant d'un modèle de `demo/donnees-demo.ts` (`linge`, `table`, `cartable`, `courses`), appliqué au chargement : message avec « Annuler », cartes mises en valeur |
| `fois` | P3-e : `2` (avec `appliquer` : appliqué deux fois, « Rien de créé … ») |
| `choisir` | P3-e : identifiant d'un modèle (feuille ouverte sur son encadré « Choisir… ») |
| `ouvrir` (P3-e) | `modeles` (avec `ecran=parametres` : page Paramètres › Modèles de tâches) |
| `modele` | P3-e : identifiant d'un modèle (avec `ecran=parametres&ouvrir=modeles` : sa fiche ouverte) |
| `modele-depuis` | P3-e : identifiant d'un ticket (sa fiche, puis le dialogue « Enregistrer comme modèle » prérempli) |
| `defiler` (P3-e) | `crees` (la première carte créée par `appliquer`, amenée au centre) |
| `limite` | P3-b : `atteinte` (le premier enfant atteint sa limite d'en-cours ; « En pause » repliée) |
| `felicitation` | P3-b : `1` (bulle « Bravo ! +1 étoile » dans le couloir de l'enfant choisi) |
| `prix` | P3-b : prix d'une envie au départ (1 à 20) |
| `defiler` (P3-b) | `couloirs`, `tirelires`, `avatars` |
| `langue` | P3-f : langue du profil et du système HA (`hass.language`, `hass.config.language`) : `fr` (défaut), `en`, ou une langue sans dictionnaire comme `de` (repli anglais) |
| `reglage-langue` | P3-f : réglage « Langue » du Kanban au départ : `auto` (défaut), `fr`, `en` |
| `ouvrir` (P3-g) | `a-verifier` (écran « À vérifier »), `a-verifier:<id>` (le même, formulaire « Pas encore » du ticket ouvert, comme le lien `/a-verifier/<id>` d'une notification) |
| `defiler` (P3-g) | `verification` (avec `ecran=parametres&ouvrir=options` : bloc « Coups de main à vérifier » amené au centre) |
| `donnees` | P3-f : `fr` ou `en`, langue des données de la famille (titres, projets, groupes, prénoms d'exemple ; `demo/donnees-anglais.ts`) ; par défaut, celle de l'interface. Aussi sur le tableau de bord, avec `langue` et `reglage-langue` |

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

Captures du lot P3-a (analyse, section 9), dans `captures/P3-a/`. Les captures de bureau viennent d'Edge sans interface (`msedge --headless=new --window-size=1280,800 --screenshot=…`) ; celles du téléphone, du panneau Navigateur de l'application Claude à 390 × 844 (la fenêtre sans interface ne descend pas sous 500 px de large) :

| # | Écran | Taille | URL |
|---|---|---|---|
| 1 | Fiche de création : chaque semaine, lundi et jeudi, à tour de rôle, résumé et 3 dates | 1280 × 800 | `/demo/?profil=parent&fiche=recurrente-creation&defiler=resume` |
| 2 | Téléphone : la même fiche, section « Répéter » | 390 × 844 | `/demo/?profil=parent&fiche=recurrente-creation&narrow=1&defiler=repeter` |
| 3 | Fiche d'une carte récurrente : « Répéter », historique, « Arrêter la répétition » | 1280 × 800 | `/demo/?profil=parent&fiche=recurrente-edition&defiler=historique` |
| 4 | Téléphone : « Après avoir été finie », 2 semaines, exemple de date | 390 × 844 | `/demo/?profil=parent&fiche=recurrente-apres&narrow=1&defiler=resume` |
| 5 | Tableau : carte avec le picto « Ticket récurrent » | 1280 × 800 | `/demo/?profil=parent&vue=projet&projet=quotidien` |
| 5b | Aperçu « carte n° 15 · Prochaine », « Créée par la répétition » | 1280 × 800 | `/demo/?profil=parent&vue=globale&ouvrir=apercu-recurrente` |
| 6 | Paramètres : « Tâches récurrentes » (active, arrêtée, terminée) | 1280 × 800 | `/demo/?profil=parent&ecran=parametres&ouvrir=recurrences` |
| 7 | Paramètres : reprendre une règle terminée, éditeur de la nouvelle fin | 1280 × 800 | `/demo/?profil=parent&ecran=parametres&ouvrir=reprise:piano` |

Captures du lot P3-b (analyse, section 10), dans `captures/P3-b/` ; `<enfant>` est l'identifiant du premier enfant de `demo/donnees-demo.ts`. Les captures de bureau viennent d'Edge sans interface, sur une fenêtre de 1280 × 3200 recadrée à 1280 × 800 (la fenêtre sans interface ne fait pas défiler la page avant la capture) ; celles du téléphone, du panneau Navigateur à 390 × 844 (double densité) :

| # | Écran | Taille | URL |
|---|---|---|---|
| 1 | Tablette : « Qui es-tu ? » plein écran, grands avatars kawaii | 1280 × 800 | `/demo/?profil=ecran&mode=auto` |
| 2 | Tablette : tableau des enfants, enfant choisi (sélecteur compact, tirelire, « Qui veut s'en occuper ? ») | 1280 × 800 | `/demo/?profil=ecran&enfant=<enfant>&mode=auto` |
| 2b | Tablette : couloirs, « En pause » dépliée | 1280 × 800 | la même, recadrée sur les couloirs |
| 3 | Tablette : « En pause » repliée, « Finis d'abord une tâche » à la limite | 1280 × 800 | `/demo/?profil=ecran&enfant=<enfant>&mode=auto&limite=atteinte` |
| 4 | Tablette : « Bravo ! +1 étoile », sans animation (`--force-prefers-reduced-motion`) | 1280 × 800 | `/demo/?profil=ecran&enfant=<enfant>&mode=auto&felicitation=1` |
| 5 | « J'ai une idée », étape 1 (grille des pictos) | 1280 × 800 | `/demo/?profil=ecran&enfant=<enfant>&mode=auto&ouvrir=idee` |
| 6 | « J'ai une idée », étape 2 (aperçu, « J'envoie ») | 1280 × 800 | `/demo/?profil=ecran&enfant=<enfant>&mode=auto&ouvrir=idee&etape=2` |
| 7 | « Mes étoiles » : envies, l'une demandée, les autres hors de portée (étoiles grises) | 1280 × 800 | `/demo/?profil=ecran&enfant=<enfant>&mode=auto&ouvrir=etoiles&prix=10` |
| 8 | Paramètres : grille des 12 avatars kawaii | 1280 × 800 | `/demo/?ecran=parametres&ouvrir=membre:<enfant>&mode=auto` |
| 9 | Paramètres : options (boîte à idées, étoiles, prix d'une envie) | 1280 × 800 | `/demo/?ecran=parametres&ouvrir=tirelire:<enfant>&mode=auto` |
| 9b | Paramètres : carte « Tirelires », correction et historique | 1280 × 800 | la même, recadrée sur la carte |
| 10 | Téléphone d'un parent : « Idées à valider » (deux idées, une envie) | 390 × 844 | `/demo/?ouvrir=a-valider&narrow=1&mode=auto` |
| 11 | Téléphone de la tablette : haut du tableau des enfants | 390 × 844 | `/demo/?profil=ecran&enfant=<enfant>&mode=auto&narrow=1` |
| 11b | Téléphone : un couloir à la fois, colonnes empilées | 390 × 844 | la même, défilée jusqu'au couloir |

Cibles mesurées avec `mesurerCibles()` : tableau des enfants (tablette, 31 cibles), « Mes étoiles », « J'ai une idée » (étapes 1 et 2), téléphone : aucune sous 48 × 48 px.

Sans `<ha-icon>`, les icônes mdi s'affichent par leur nom en petit texte (ou pas du tout pour l'icône de projet d'une carte) ; les émojis dépendent de la police du navigateur.

**À savoir avant de reprendre ces captures dans le guide utilisateur (P4)** : la démonstration n'a pas de `<ha-icon>`, et les pictos mdi du mode enfants (picto d'un ticket ou d'une envie, icône de projet d'une idée à valider, cartes du tableau des enfants) s'y affichent par leur repli, un simple « • ». Dans Home Assistant, ce sont les vraies icônes. Pour le guide, refaire ces captures dans une instance de HA, ou choisir des tickets dont le picto est un émoji.

Relecture P3-b, tour 1 : les captures 01, 02, 05, 06, 07, 10 et 11 ont été refaites, avec les mêmes URL que ci-dessus : en 07, les étoiles manquantes ne sont plus réduites à des points (B2) ; partout, l'interrupteur « Mode enfants » porte un visage et « À valider » une ampoule. Celles du bureau viennent d'Edge sans interface, comme avant ; celles du téléphone (10 et 11), d'Edge sans interface piloté par le protocole DevTools (390 × 844, double densité, émulation d'un téléphone). Les autres (02b, 03 et 04, recadrées sous l'en-tête, refaites à l'identique ; 08, 09, 09b et 11b) n'ont pas changé.

## Tableau de bord de démonstration (P3-c)

`npm run demo` sert aussi **http://localhost:5173/demo/tableau-de-bord.html** : un faux tableau de bord « sections » de HA à 1280 × 800 (barre de titre « Maison », grille de 12 colonnes, rangées de 56 px). À gauche, la **vraie** carte (`kf-carte-murale`), branchée sur le faux `hass` et le faux serveur de la page du panneau ; à droite, des cartes factices et statiques (météo, agenda, horloge). La carte y prend sa hauteur conseillée (10 rangées, 8 en compacte). Dans la console, `mesurerCibles()` liste les cibles du mode enfants de la carte de moins de 48 × 48 px.

| Paramètre | Valeurs |
|---|---|
| `profil` | `ecran` (la tablette, défaut), `parent`, `enfant`, `lecteur` |
| `enfant` | identifiant d'un enfant de `demo/donnees-demo.ts` : sur l'écran partagé, enfant déjà choisi |
| `theme` | `clair` (défaut), `sombre` |
| `config` | configuration complète de la carte, en JSON encodé ; ou ses raccourcis : `titre`, `vue`, `projets` (`maison,quotidien`), `colonnes` (`a_faire,en_cours,fait`), `regroupement`, `mode_enfants`, `disposition` (`un_enfant`, `couloirs`), `taille`, `retour` (minutes). Titre par défaut : « Nos tâches » |
| `largeur` | colonnes de la carte sur 12 (6 à 12, défaut 8) |
| `ouvrir` | `apercu:<id>` (aperçu d'un ticket), `idee` (« J'ai une idée »), `etoiles` (« Mes étoiles ») |
| `editeur` | `1` : l'éditeur visuel dans une fausse fenêtre « Modifier la carte », à côté de l'aperçu en lecture seule ; chaque changement repart vers l'éditeur et l'aperçu, comme dans HA |
| `scenario` | `deconnexion`, `hors-ligne` (comme la page du panneau), `endurance` (un changement toutes les 2 s, une coupure de 2 s par minute : mesure manuelle de la mémoire) |
| `version` | `autre` : bandeau « nouvelle version » |
| `limite`, `felicitation` | `atteinte`, `1` : comme la page du panneau |

**Mesure manuelle de la mémoire** (facultative, analyse 6.3) : ouvrir `/demo/tableau-de-bord.html?profil=ecran&scenario=endurance` dans Edge, regarder 30 minutes le moniteur de performance des outils de développement (tas JS, nœuds du DOM, écouteurs d'événements) : la courbe doit rester plate après les ramasse-miettes. Le test automatique est `test/carte-fuite.test.ts` (200 montages et démontages, une semaine simulée).

Captures du lot P3-c (analyse, section 7), dans `captures/P3-c/`, toutes à 1280 × 800, prises avec Edge sans interface (`msedge --headless=new --window-size=1280,800 --virtual-time-budget=6000 --screenshot=… <URL>`, sur un profil vide). Les URL sont relatives à `/demo/tableau-de-bord.html` ; `<enfant>` est l'identifiant du premier enfant de `demo/donnees-demo.ts` :

| # | Écran | URL |
|---|---|---|
| 1 | Tablette : « Qui es-tu ? » à côté de la météo, de l'agenda et de l'horloge | `?profil=ecran` |
| 2 | Tablette : enfant choisi, « un enfant à la fois » (maquette Tablette) | `?profil=ecran&enfant=<enfant>` |
| 3 | Tablette : la même, disposition en couloirs | `?profil=ecran&enfant=<enfant>&disposition=couloirs` |
| 4 | Tablette : à la limite d'en-cours (3/3), « Bravo ! +1 étoile » (`--force-prefers-reduced-motion`, `--virtual-time-budget=2000` : la bulle dure 4 s) | `?profil=ecran&enfant=<enfant>&limite=atteinte&felicitation=1` |
| 5 | Parent : vue globale classique, sans Idées ni En attente, confortable | `?profil=parent&vue=globale&mode_enfants=non&colonnes=a_faire,en_cours,fait` |
| 6 | Parent : vue par projet, compacte | `?profil=parent&vue=projet&mode_enfants=non&taille=compacte` |
| 7 | Parent : aperçu ouvert depuis la carte, avec « Modifier dans le Kanban » | `?profil=parent&vue=globale&mode_enfants=non&ouvrir=apercu:gite` |
| 8 | Éditeur visuel en français, avec l'aperçu « lecture seule » | `?profil=parent&editeur=1&vue=globale&projets=maison,quotidien&regroupement=projet&mode_enfants=non` |
| 9 | Tablette, thème sombre (comme 2) | `?profil=ecran&enfant=<enfant>&theme=sombre` |
| 10 | Connexion perdue (indicateur de l'en-tête) | `?profil=parent&vue=globale&mode_enfants=non&scenario=hors-ligne` |
| 11 | « J'ai une idée » en plein écran depuis la carte | `?profil=ecran&enfant=<enfant>&ouvrir=idee` |

Cibles mesurées avec `mesurerCibles()` à 1280 × 800 : « Qui es-tu ? » (2 cibles), un enfant à la fois (19), couloirs (29), limite et « Bravo ! » (19), thème sombre (19), « J'ai une idée » (28) : aucune sous 48 × 48 px.

Dans l'aperçu de l'éditeur (capture 8), la carte est étroite (moins de 700 px) : elle prend la disposition du téléphone, avec ses onglets de colonnes. Comme pour P3-b, sans `<ha-icon>` les icônes mdi s'affichent par leur repli : refaire ces captures dans une instance de HA pour le guide utilisateur (P4).

## Captures du lot P3-d

Captures du lot P3-d (analyse, section 9.2), dans `captures/P3-d/`. Celles du bureau viennent d'Edge sans interface (`msedge --headless=new --window-size=1280,800 --virtual-time-budget=6000 --screenshot=… <URL>`) ; la capture 6, d'une fenêtre de 1280 × 2000 recadrée à 1280 × 800. Celles du téléphone viennent de Playwright en local, avec Edge (`npx playwright screenshot --channel msedge --viewport-size "390,844" --wait-for-timeout 1500 <URL> <fichier>`, depuis `../e2e/` après `npm ci`). Les URL sont relatives à `/demo/` ; `<enfant>` est l'identifiant du second enfant de `demo/donnees-demo.ts` :

| # | Écran | Taille | URL |
|---|---|---|---|
| 1 | Fiche de création : résumé « … ; la carte apparaît le jour même », 3 dates, « La première carte apparaîtra le … » | 1280 × 800 | `?profil=parent&fiche=recurrente-creation&defiler=resume` |
| 2 | Téléphone : « Quand la carte apparaît-elle ? » sous les jours | 390 × 844 | `?profil=parent&fiche=recurrente-creation&narrow=1&defiler=repeter` |
| 3 | Fiche de la dernière carte faite d'une règle qui attend : le choix, l'historique « Prochaine : … (apparaît ce jour-là) » | 1280 × 800 | `?profil=parent&fiche=recurrente-attente&defiler=historique` |
| 4 | Paramètres › Tâches récurrentes : une règle qui attend (« Prochaine », « Ouvrir la dernière carte »), les autres avec leur carte | 1280 × 800 | `?profil=parent&ecran=parametres&ouvrir=recurrences` |
| 5 | Téléphone : les mêmes Paramètres | 390 × 844 | `?profil=parent&ecran=parametres&ouvrir=recurrences&narrow=1` |
| 6 | Tablette, mode enfants : le couloir de l'enfant choisi en premier (CA28) | 1280 × 800 | `?profil=ecran&enfant=<enfant>&mode=allume` |

## Captures du lot P3-m

Captures du lot P3-m (panneaux réduits ou ouverts), dans `captures/P3-m/`, prises comme celles du lot P3-k : un petit script Playwright en local, avec Edge, sur la page de démonstration, qui touche les boutons indiqués. Téléphone : 390 × 844 ; bureau : 1280 × 800. Chaque écran existe en clair et en sombre (`-sombre`, `&theme=sombre`). Les URL sont relatives à `/demo/`.

| Fichier | Écran | URL, puis gestes | Maquette |
|---|---|---|---|
| `mobile-mes-taches` | « Mes tâches » au départ : « À vérifier » et « À valider » réduits | `?profil=parent&narrow=1` | PanneauxMobile |
| `mobile-mes-taches-ouvert` | « À valider » ouvert, « À prendre » réduit | idem, puis les deux en-têtes | PanneauxMobile |
| `mobile-parametres` | Paramètres au départ : tout est réduit, avec les résumés | `?profil=parent&narrow=1&ecran=parametres` | ParametresMobile |
| `mobile-parametres-ouvert` | « Membres » ouvert, « Tout réduire » | idem, puis « Membres » | ParametresMobile |
| `mobile-envies` | Écran « Envies », « Envies proposées » réduit | `?profil=parent&narrow=1&ouvrir=envies-parents`, puis l'en-tête | — |
| `bureau-colonnes` | Vue globale, colonnes ouvertes | `?profil=parent&narrow=0&vue=globale` | FiltresBureau |
| `bureau-colonnes-reduites` | « Idées » et « Fait » en bandes | idem, puis les deux titres | FiltresBureau |
| `bureau-couloirs` | Deux couloirs réduits : un nombre par colonne | `?profil=parent&narrow=0&vue=projet&regrouper=personne`, puis deux noms | PanneauxCouloirs |
| `bureau-mes-taches` | « À vérifier » réduit, au-dessus des autres blocs | `?profil=parent&narrow=0`, puis l'en-tête | — |
| `bureau-parametres` | « Membres », « Groupes » et « Options » réduits | `?profil=parent&narrow=0&ecran=parametres`, puis les trois en-têtes | — |

## Captures du lot P3-l

Captures du lot P3-l (analyse, section 8), dans `captures/P3-l/`, prises comme celles du lot P3-k : un petit script Playwright en local, avec Edge, sur la page de démonstration. Téléphone : 390 × 844, double densité ; bureau : 1440 × 900. Les URL sont relatives à `/demo/` et commencent par `?profil=parent&mode=eteint` ; les suffixes `-clair` et `-sombre` (`&theme=sombre`) donnent les deux thèmes.

| Fichier | Écran | URL et gestes |
|---|---|---|
| `telephone-01-sans-filtre` | « Mes tâches », sans filtre | `&vue=mes-taches&onglet=a_faire&narrow=1` |
| `telephone-02-feuille` | La feuille « Filtrer » | idem, « Filtrer », Haute, Normale et 7 prochains jours |
| `telephone-03-puces-compteur` | Puces et compteur | idem, « Voir N tâches » |
| `telephone-04-vide` | Liste vide | idem, avec Basse seulement |
| `telephone-05-feuille-globale-en` | La feuille de la vue globale, en anglais | `&vue=globale&langue=en&narrow=1`, « Late » |
| `bureau-01-sans-filtre` | Vue globale, sans filtre | `&vue=globale` |
| `bureau-02-panneau` | Panneau ouvert, il pousse le tableau | idem, Haute, Normale et 7 prochains jours |
| `bureau-03-puces-compteur` | Panneau refermé : puces et compteur | idem, « Filtrer » |
| `bureau-04-vide` | Aucune tâche ne correspond | `&vue=globale`, Basse |
| `bureau-05-projet` | Vue par projet | `&vue=projet`, un groupe |
| `bureau-06-mes-taches` | « Mes tâches » | `&vue=mes-taches`, un projet |

## Captures du lot P3-k

Captures du lot P3-k (analyse, section 7.3), dans `captures/P3-k/`, prises comme celles du lot P3-j : un petit script Playwright en local, avec Edge, sur la page de démonstration. Chaque écran existe en tablette (1280 × 800, `-tablette`) et au téléphone (390 × 844, `-telephone`), en français (`-fr`) et en anglais (`-en`, `&langue=en`). Les URL sont relatives à `/demo/` ; les écrans de l'enfant commencent par `?profil=ecran&enfant=<enfant>&mode=allume` (tablette) ou `?profil=enfant&mode=allume` (téléphone).

| Fichier | Écran | URL |
|---|---|---|
| `jetons` | « Choisis une envie » : deux envies restent sur trois | `&ouvrir=envies&envies-jour=3&envies-faites=1` |
| `fini` | Limite atteinte : jetons vides, lune et « C'est tout pour aujourd'hui, reviens demain ! » | `&ouvrir=envies&envies-jour=2&envies-faites=2` |
| `fini-etoiles-manquantes` | Le même écran avec 2 étoiles seulement : ni pointillé, ni « encore N » | idem, après une correction de −7 étoiles |
| `ecriture-libre` | « Une autre envie », limite atteinte | `&ouvrir=envie&envies-jour=1&envies-faites=1` |
| `reglages` | Paramètres › Options : la famille, chaque enfant, « En clair » | `?profil=parent&ecran=parametres&ouvrir=options&envies-jour=2&envies-jour-enfant=<enfant>:1&defiler=envies-jour` |

`fini-tablette-fr-sombre` et `reglages-tablette-fr-sombre` montrent les mêmes écrans avec `&theme=sombre`.

## Captures du lot P3-j

Captures du lot P3-j (analyse, section 9), dans `captures/P3-j/`, prises comme celles du lot P3-i : un petit script Playwright en local, avec Edge, sur la page de démonstration. Les URL sont relatives à `/demo/`.

| # | Écran | Taille | URL |
|---|---|---|---|
| 1 | Fiche de création : « Elle disparaît le lendemain » et le résumé | 1280 × 800 | `?profil=parent&fiche=recurrente-creation&a-partir-de=17:30&si-depassee=retirer&defiler=depassee` |
| 2 | Téléphone : la même section | 390 × 844 | idem, `&narrow=1` |
| 3 | Téléphone : le résumé | 390 × 844 | idem, `&defiler=resume` |
| 4 | Capture 1 en anglais | 1280 × 800 | capture 1, `&langue=en` |
| 5 | Capture 2 en anglais | 390 × 844 | capture 2, `&langue=en` |
| 6 | « Modifier la règle » : l'option de « Fermer les volets » | 1280 × 800 | `?profil=parent&ecran=parametres&ouvrir=recurrences`, clic sur « Modifier la règle » de la tâche |
| 7 | Carte en retard : « La carte en retard (…) disparaîtra tout de suite. » | 1280 × 800 | `?profil=parent&fiche=recurrente-depassee&si-depassee=retirer&defiler=depassee` |
| 8 | Téléphone : la même annonce | 390 × 844 | idem, `&narrow=1` |
| 9 | Historique de « Fermer les volets » : « Pas faite 2 fois » | 1280 × 800 | `?profil=parent&fiche=recurrente-heure&defiler=historique` |

## Captures du lot P3-i

Captures du lot P3-i (analyse, section 9), dans `captures/P3-i/`. Toutes viennent d'un petit script Playwright en local, avec Edge (`chromium.launch({ channel: "msedge" })`, depuis `../e2e/` après `npm ci`), sur la page de démonstration ; les URL sont relatives à `/demo/`. La capture 3 clique sur « Enregistrer » (l'erreur locale passe sous le champ) ; les captures 5 et 6 amènent la ligne « Fermer les volets » au centre ; les captures 11 à 14 (Q5 et débordement du bloc, dernier tour) viennent du Chromium de l'image Docker `mcr.microsoft.com/playwright:v1.65.1-noble`, avec le même script ; les captures 8 à 10 (en-tête du téléphone, constat de relecture) viennent de `npx playwright screenshot --channel msedge --viewport-size "<taille>" --wait-for-timeout 2500 <URL> <fichier>` :

| # | Écran | Taille | URL |
|---|---|---|---|
| 1 | Fiche de création : « Le jour prévu, pas avant », « À partir de 17:30 », résumé « … le jour même à 17 h 30 » | 1280 × 800 | `?profil=parent&fiche=recurrente-creation&a-partir-de=17:30&defiler=apparition` |
| 2 | Téléphone : la même section, « À partir de » juste sous « Le jour prévu, pas avant », avant le second choix | 390 × 844 | idem, `&narrow=1` |
| 3 | Erreur : échéance 17:00, apparition 17:30, message sous le champ | 1280 × 800 | `?profil=parent&fiche=recurrente-creation&a-partir-de=17:30&avant=17:00`, puis « Enregistrer » |
| 4 | Fiche de la dernière carte de « Fermer les volets » : « Prochaine : … à 17:30, … (apparaît ce jour-là) » | 1280 × 800 | `?profil=parent&fiche=recurrente-heure&defiler=historique` |
| 5 | Paramètres › Tâches récurrentes : résumé et « Prochaine » avec l'heure | 1280 × 800 | `?profil=parent&ecran=parametres&ouvrir=recurrences` |
| 6 | Téléphone : les mêmes Paramètres, sans débordement à droite (1.6.0) | 390 × 844 | idem, `&narrow=1` |
| 7 | Capture 1 en anglais (« From », « Clear », « … at 17:30 ») | 1280 × 800 | capture 1, `&langue=en` |
| 8 | 1.6.0, téléphone, thème clair : l'en-tête (le titre pour les lecteurs d'écran seulement, « + » à droite, la roue `mdi:cog` à droite de la dernière ligne) | 390 × 844 | `?profil=parent&narrow=1` |
| 9 | La même, thème sombre | 412 × 844 | idem, `&theme=sombre` |
| 10 | La même, thème sombre, petit téléphone | 360 × 844 | idem, `&theme=sombre` |
| 11 | Q5 : Paramètres › Tâches récurrentes, « Modifier la règle » sur chaque règle sans carte ouverte (qui attend, arrêtée, terminée) | 1280 × 900 | `?profil=parent&ecran=parametres&ouvrir=recurrences`, la section seule |
| 12 | Téléphone : le même bloc avec un titre long (« Fermer les volets du salon… », posé dans l'état pour la capture), « Supprimer » dans la carte | 390 × 844 | idem, appareil mobile |
| 13 | Téléphone : la fiche de la règle seule, ouverte par « Modifier la règle » | 390 × 844 | idem, clic sur « Modifier la règle » |
| 14 | La fiche de la règle seule de « Nourrir le poisson » (attend sa carte), par-dessus les Paramètres | 1280 × 900 | capture 11, clic sur « Modifier la règle » |

## Captures du lot P3-e

Captures du lot P3-e (analyse, section 9.2), dans `captures/P3-e/`. Toutes viennent de Playwright en local, avec Edge (`npx playwright screenshot --channel msedge --viewport-size "<taille>" --wait-for-timeout 2500 [--full-page] <URL> <fichier>`, depuis `../e2e/` après `npm ci`), sur la page de démonstration. Les URL sont relatives à `/demo/`. Les captures 2, 3 et 7 montrent le projet Maison, où la carte créée se voit (dans la vue « Mes tâches » d'un parent, la carte d'un enfant n'apparaît pas) :

| # | Écran | Taille | URL |
|---|---|---|---|
| 1 | Téléphone : la feuille « Ajouter depuis un modèle » (quatre modèles, « Gérer », « Choisir… ») | 390 × 844 | `?profil=parent&menu=modeles&narrow=1` |
| 2 | Téléphone : le message avec « Annuler », la carte créée mise en valeur (« depuis un modèle ») | 390 × 844 | `?profil=parent&appliquer=linge&narrow=1&vue=projet&projet=maison&mode=eteint&onglet=a_faire&defiler=crees` |
| 3 | Téléphone : « Rien de créé : … ont déjà le leur. » | 390 × 844 | `?profil=parent&appliquer=linge&fois=2&narrow=1&vue=projet&projet=maison&mode=eteint&onglet=a_faire` |
| 4 | Téléphone : l'encadré « Choisir… » du linge | 390 × 844 | `?profil=parent&choisir=linge&narrow=1` |
| 5 | Téléphone : Paramètres › Modèles de tâches | 390 × 844 | `?profil=parent&ecran=parametres&ouvrir=modeles&narrow=1` |
| 6 | Tablette d'un parent : le bouton « Modèles » et le dialogue ouvert | 1280 × 800 | `?profil=parent&menu=modeles&narrow=0` |
| 7 | Tablette : le message avec « Annuler » et la carte créée | 1280 × 800 | `?profil=parent&appliquer=linge&narrow=0&vue=projet&projet=maison&regrouper=aucun&mode=eteint&defiler=crees` |
| 8 | Paramètres › Modèles de tâches : la liste et la fiche du linge (pleine page) | 1280 × 800 | `?profil=parent&ecran=parametres&ouvrir=modeles&modele=linge&narrow=0` |
| 9 | La fiche du cartable, avec l'avertissement du membre archivé (pleine page) | 1280 × 800 | `?profil=parent&ecran=parametres&ouvrir=modeles&modele=cartable&narrow=0` |
| 10 | La fiche d'un ticket et le dialogue prérempli par « Enregistrer comme modèle » | 1280 × 800 | `?profil=parent&modele-depuis=<ticket>&narrow=0` (`<ticket>` : le « Ranger son linge » ouvert de `demo/donnees-demo.ts`) |

## Captures du guide utilisateur (P4)

Les images du guide (`docs/guide/images/` à la racine du dépôt) ne viennent plus de cette page : elles sont prises dans une vraie Home Assistant, par le bout en bout (`../e2e/tests/captures.spec.ts`, job de référence de `e2e.yml`, artefact `captures-guide`), où les icônes mdi s'affichent vraiment. La page de démonstration reste le repli pour un écran que la vraie HA ne sait pas montrer. Voir `../README.md`, section « Bout en bout ».

## Langues (P3-f)

**Architecture.**

- `src/textes/fr.ts` est le dictionnaire de référence. `src/textes/types.ts` en déduit le type `Textes` (littéraux élargis en `string`) ; `src/textes/en.ts` le respecte (`satisfies Textes`) : une clé manquante, en trop ou une signature différente est une erreur de compilation, et `test/dictionnaires.test.ts` le revérifie à l'exécution.
- Chaque dictionnaire porte ses règles de langue sous forme de fonctions : pluriel (« 2 étoiles » / « 2 stars »), ordinaux (« le 1er » / « the 1st »), possessif, énumération (« A, B et C » / « A, B and C »), messages des modèles recomposés par le panneau.
- `src/i18n/codes.ts`, sans import : codes des langues, locales (`fr-FR`, `en-GB`) et règle de résolution (réglage connu, sinon langue du profil HA, sinon anglais ; sans profil, français). Le chargeur et `carte/config.ts` l'utilisent sans charger les dictionnaires ; ils ont leur propre petite table par langue.
- `src/i18n/langue.ts` : langue courante de la page, `definirLangue`, `ecouterLangue`. `src/textes.ts` exporte `textes`, une liaison vivante réaffectée au changement de langue : un composant lit toujours `textes.…` au rendu, jamais dans une constante du module. Les éléments (`ElementLeger`, le socle, l'éditeur de la carte) se redessinent au changement ; les messages affichés se recalculent (`vivant()` dans `api/erreurs.ts`).
- Dates et tris : `formatDate()` (`etat/temps.ts`) garde un `Intl.DateTimeFormat` par locale ; `localeCompare` et `Intl.Segmenter` prennent `localeCourante()`.
- Refus du serveur (repli Q1) : en français, son message ; dans une autre langue, un texte du dictionnaire choisi par le code (`texteServeur`).
- Deux tests gardent la règle : `test/textes-residuels.test.ts` (aucune chaîne française hors de `src/textes/`, exemptions listées) et la recherche de `=== "fr"` ou de locales écrites en dur hors de `src/i18n/`, `src/textes/` et des deux tables de la carte.

**Ajouter une langue** (par exemple l'allemand) :

1. ajouter `"de"` à `CODES_LANGUES` et sa locale à `LOCALES` (`src/i18n/codes.ts`) ;
2. créer `src/textes/de.ts` (`export const de = {...} satisfies Textes`), en partant de `en.ts`, règles de langue comprises ;
3. l'ajouter à `DICTIONNAIRES` et à `LANGUES` (nom écrit dans sa langue) dans `src/i18n/langue.ts`, et son nom dans `langues.noms` de chaque dictionnaire ;
4. ajouter son entrée aux tables `TEXTES_CHARGEUR` (`carte/chargeur.ts`) et `ERREURS` (`carte/config.ts`) ;
5. côté serveur, un `langues/de.py` (notifications, messages des modèles), son entrée dans `langues.TEXTES` (`langues/__init__.py`) et la valeur dans la validation du réglage `langue` ;
6. `npm test` : le test des dictionnaires jumeaux compare toutes les langues au français.

## Captures du lot P3-f

Captures du lot P3-f (analyse, section 9.2), dans `captures/P3-f/`. Toutes viennent de Playwright en local, avec Edge (`npx playwright screenshot --channel msedge --viewport-size "<taille>" --wait-for-timeout 2500 <URL> <fichier>`, depuis `../e2e/` après `npm ci`), sur la page de démonstration, sur un profil vide (mode enfants automatique). Les URL sont relatives à `/demo/`. En anglais, les données de la famille viennent de `demo/donnees-anglais.ts` ; les prénoms restent ceux de la démonstration, qui ne se traduisent pas :

| # | Écran | Taille | URL | Maquette |
|---|---|---|---|---|
| 1 | Vue globale d'un parent | 1280 × 800 | `?profil=parent&langue=en&vue=globale&narrow=0` | VueGlobaleEN |
| 2 | Fiche d'un ticket en attente (coup de main, picto, échéance) | 1280 × 800 | `?profil=parent&langue=en&fiche=lavabo&narrow=0` | FicheTicketEN |
| 3 | Paramètres › Options, « Language » en tête, « Same as Home Assistant » coché | 1280 × 800 | `?profil=parent&langue=en&ecran=parametres&ouvrir=options&narrow=0` | ParametresEN |
| 4 | Le même écran en français | 1280 × 800 | `?profil=parent&langue=fr&ecran=parametres&ouvrir=options&narrow=0` | Parametres |
| 5 | Mode enfants, couloirs | 1280 × 800 | `?profil=ecran&langue=en&enfant=<enfant>&mode=allume&narrow=0&defiler=couloirs` (`<enfant>` : premier enfant de `demo/donnees-demo.ts`) | VueEnfantsEN |
| 6 | Téléphone : « My tasks » | 390 × 844 | `?profil=parent&langue=en&narrow=1&vue=mes-taches&onglet=a_faire` | MobileEN |
| 7 | Téléphone : « Ideas to approve » (deux idées, une envie) | 390 × 844 | `?profil=parent&langue=en&narrow=1&ouvrir=a-valider` | MobileEN |

Écarts avec les maquettes EN : les champs date et heure de la fiche suivent la langue du navigateur (« 15/12/2026 »), pas celle du Kanban ; au téléphone, le titre « Family Kanban » est tronqué, comme le titre français ; comme pour P3-b, les pictos mdi s'affichent par leur repli (« • ») faute de `<ha-icon>` dans la démonstration.

## Captures du lot P3-g

Captures du lot P3-g (analyse, section 9), dans `captures/P3-g/`. Toutes viennent de Playwright en local, avec Edge (`npx playwright screenshot --channel msedge --viewport-size "<taille>" --wait-for-timeout 2500 <URL> <fichier>`, depuis `../e2e/` après `npm ci`), sur la page de démonstration. Les URL sont relatives à `/demo/`. Dans les données, un enfant est coché (`<enfant>` : le troisième enfant de `demo/donnees-demo.ts`) : « Vider le lave-vaisselle » attend la vérification, « Plier les serviettes » est revenu dans À faire avec un mot du parent :

| # | Fichier | Écran | Taille | URL | Maquette |
|---|---|---|---|---|---|
| 1 | `enfants-attente.png` | Mode enfants : étoile grise et « Papa ou maman va vérifier », « à refaire » avec le mot et l'avatar du parent, « +1 » sous la tirelire | 1280 × 800 | `?profil=ecran&enfant=<enfant>&mode=allume&narrow=0&defiler=couloirs` | ValidationEnfants |
| 2 | `parametres-verification.png` | Paramètres › Options › Étoiles : une case par enfant, « 1 en attente », « En clair » | 1280 × 800 | `?profil=parent&narrow=0&ecran=parametres&ouvrir=options&defiler=verification` | ParametresValidation |
| 3 | `mobile-a-verifier.png` | Téléphone : la liste « À vérifier » | 390 × 844 | `?profil=parent&narrow=1&ouvrir=a-verifier` | ValidationMobile |
| 4 | `globale-attente.png` | Vue globale : bouton « À vérifier 1 », carte en attente (bord pointillé, étoile grise et sablier) dans Fait | 1280 × 800 | `?profil=parent&narrow=0&vue=globale` | ValidationMobile (repère des cartes) |

Écarts avec les maquettes : le bloc des Paramètres est dans Options › Étoiles, sous l'interrupteur « Étoiles en mode enfants » (la carte « Tirelires » n'a pas de réglages) ; l'avatar du parent dans la bulle du mot est son avatar du Kanban (kawaii ou initiales), pas une photo ; la carte en attente de la vue globale garde la mise en page des autres cartes (seuls le bord, l'étoile et le sablier changent) ; comme pour P3-b, les pictos mdi s'affichent par leur repli (« • ») faute de `<ha-icon>` dans la démonstration.

## Captures du lot P3-h

Captures du lot P3-h (envies proposées par les parents), dans `captures/P3-h/`. Elles viennent de Playwright en local, avec Edge, sur la page de démonstration (`npx playwright screenshot --channel msedge --viewport-size "<taille>" --wait-for-timeout 2500 <URL> <fichier>`, depuis `../e2e/` après `npm ci` ; les captures 3, 6, 8, 9 et 10 avec un petit script Playwright qui touche les boutons indiqués). Les URL sont relatives à `/demo/` ; `<enfant>` est le premier enfant de `demo/donnees-demo.ts`. Paramètres de la démonstration ajoutés : `ouvrir=envies`, `envies:<id>`, `envies-parents`, `envies-ajout`, et avec `ecran=parametres` : `envies`, `envies:ajouter`, `envies:<id>` ; `envies=vide` (liste vide au départ).

| # | Écran | Taille | URL | Maquette |
|---|---|---|---|---|
| 1 | Tablette : « Choisis une envie » (tirelire, envies triées par prix, une « Demandée ») | 1280 × 800 | `?profil=ecran&enfant=<enfant>&mode=allume&narrow=0&ouvrir=envies` | EnviesEnfant |
| 2 | La confirmation d'une envie à portée | 1280 × 800 | `…&ouvrir=envies:dessert` | EnviesEnfant (confirmation) |
| 3 | « Demandé ! » après « Je la demande ! » | 1280 × 800 | la même, puis « Je la demande ! » | EnviesEnfant (fait) |
| 4 | Une envie trop chère : « encore 3 » et « Retour » | 1280 × 800 | `…&ouvrir=envies:parc` | EnviesEnfant (court) |
| 5 | Liste vide : l'écriture libre directement | 1280 × 800 | `?profil=ecran&enfant=<enfant>&mode=allume&narrow=0&envies=vide`, puis le bouton de la tirelire | — |
| 6 | Téléphone d'un enfant : la même liste, en une colonne | 390 × 844 | `?profil=enfant&mode=allume&narrow=1&ouvrir=envies` | EnviesEnfant |
| 7 | Paramètres › Options : « Envies proposées par les parents » | 1280 × 800 | `?profil=parent&ecran=parametres&ouvrir=envies&narrow=0` | ParametresEnvies |
| 8 | Le formulaire : une idée, « Certains », un enfant décoché | 1280 × 800 | `?profil=parent&ecran=parametres&ouvrir=envies:ajouter&narrow=0` | ParametresEnvies |
| 9 | Téléphone d'un parent : l'écran « Envies » | 390 × 844 | `?profil=parent&narrow=1&ouvrir=envies-parents` | EnviesMobile |
| 10 | La feuille « Ajouter une envie » | 390 × 844 | `?profil=parent&narrow=1&ouvrir=envies-ajout` | EnviesMobile |
| 11 | Tablette en anglais : « Pick a wish » | 1280 × 800 | `?profil=ecran&langue=en&enfant=<enfant>&mode=allume&narrow=0&ouvrir=envies` | — |
| 12 | Paramètres en anglais : « Wishes offered by parents » | 1280 × 800 | `?profil=parent&langue=en&ecran=parametres&ouvrir=envies&narrow=0` | — |

Écarts avec les maquettes :

- au téléphone, la tirelire de « Choisis une envie » tient sur une ligne (sans la grille ni la règle), pour que les envies restent à l'écran ; « Demandée » s'y réduit au sablier, le bord violet et le nom accessible le disent ;
- une envie trop chère reste touchable : elle ouvre la confirmation courte (« encore N », « Retour »), comme la maquette ;
- les boutons de réponse gardent les libellés du panneau, « Oui » et « Pas maintenant » (la maquette disait « Oui » / « Non ») ;
- en cas de refus, le message s'affiche dans la confirmation (pas dans un message en bas d'écran) ;
- dans les Paramètres, la section suit la ligne « Étoiles en mode enfants » au lieu d'être imbriquée dans l'encadré du prix.

## Organisation

| Dossier | Contenu |
|---|---|
| `src/api/` | Types de l'API WebSocket, client (abonnement, reconnexion, commandes), traduction des erreurs |
| `src/etat/` | Logique pure : réducteurs de l'état, droits, vues, ordre, temps, écran partagé, vues enregistrées, déplacements optimistes ; P1-d : brouillon de la fiche (`fiche.ts`), picto, markdown, étoile, Paramètres ; P3-a : formulaire « Répéter » (`recurrence.ts` : RRULE, résumé en clair, validation, champs envoyés) ; P3-b : mode enfants (`mode-enfants.ts` : allumage, couloirs, boutons, « C'est moi »), étoiles (`etoiles.ts` : semaine, manque, visibilité, journal en clair) |
| `src/donnees/` | P1-d : grille d'émojis (`pictos.ts`) et icônes mdi (`icones-mdi.ts`) ; P3-b : avatars kawaii (`avatars.ts`), tuiles de « J'ai une idée » (`idees.ts`), envies suggérées (`envies.ts`). P3-f : seulement des identifiants ; libellés et mots-clés sont dans les dictionnaires (`textes.donnees`) |
| `src/textes/`, `src/textes.ts` | P3-f : dictionnaires `fr.ts` et `en.ts`, type `Textes` (`types.ts`) ; `textes.ts` : la liaison vivante vers le dictionnaire courant |
| `src/i18n/` | P3-f : codes, locales et règle de résolution (`codes.ts`, sans import) ; langue courante et écouteurs (`langue.ts`) |
| `src/avatars/` | P3-b : les 12 avatars kawaii (SVG, voir `CREDITS.md`) |
| `src/marque/` | P4 : `icone.svg`, la source de l'icône de marque (`brand/icon.png` et `icon@2x.png` de l'intégration), hors bundle |
| `src/theme.ts`, `src/theme-enfants.ts` | Styles du panneau ; P3-b : mode enfants (cibles de 48 px, `prefers-reduced-motion`) |
| `src/etat/panneaux.ts`, `src/composants/repliable.ts`, `src/theme-panneaux.ts` | P3-m : panneaux réduits ou ouverts (choix de l'écran, en-tête et contenu, styles) ; le panneau seul les fournit, par `ctx.panneaux` |
| `src/glisser/` | Glisser-déposer : machine d'états, calcul de la cible, contrôleur Pointer Events |
| `src/composants/` | Composants `kf-*` (rendus dans la racine d'ombre du panneau ou de la carte) ; P3-c : `kf-vue-un-enfant.ts` (« un enfant à la fois ») |
| `src/socle/` | P3-c : `kanban-socle.ts`, la classe de base commune au panneau et à la carte (client, état, écran partagé, mode enfants, glisser, aperçu, dialogues) et ses points d'extension |
| `src/carte/` | P3-c : configuration pure (`config.ts`, aussi dans le chargeur), vue de la carte (`vue-carte.ts`), chargeur (`chargeur.ts`), carte (`kf-carte-murale.ts`), éditeur (`kf-editeur-carte.ts`), retour automatique (`inactivite.ts`), visibilité (`visibilite.ts`), navigation vers le panneau (`navigation.ts`) ; styles dans `src/theme-carte.ts` |
| `src/kanban-familial-panel.ts` | Élément racine enregistré par l'intégration ; il importe la carte et son éditeur, que le bundle définit |
| `test/` | Tests Vitest ; `test/outils/` : faux client WebSocket, données neutres ; P3-c : montage de la carte (`monter-carte.ts`), faux observateurs et visibilité de la page (`visibilite.ts`) |
| `demo/` | Page de démonstration du panneau ; P3-c : tableau de bord (`tableau-de-bord.html`, `tableau-de-bord.ts`), thème sombre partagé (`theme-demo.ts`), scénario `endurance` du faux serveur |

## Licences

Seul Lit est embarqué dans le bundle (le lot P1-d n'ajoute aucune dépendance : le markdown et la recherche d'icônes sont écrits ici ; les avatars kawaii du lot P3-b sont des œuvres originales du projet, sous la licence MIT du dépôt, tracées dans `CREDITS.md`) ; son avis BSD-3-Clause est reproduit dans `../custom_components/kanban_familial/frontend/LICENCES-TIERS.txt`. Les autres paquets ne servent qu'à construire et tester. Licences vérifiées avec `npm view <paquet> license` le 28/11/2026 :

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
