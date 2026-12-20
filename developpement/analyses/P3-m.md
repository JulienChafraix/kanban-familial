# Analyse du lot P3-m : réduire et ouvrir les panneaux

- **Carte du suivi :** d35.
- **Branche :** `p3m-panneaux`, depuis `origin/integration-1.8.2`. PR vers `integration-1.8.2`, sans fusion, tag ni release.
- **Sources :** `developpement/brief-P3-m.md` (fait foi), `brief-commun.md`, `brief-P3-l.md`, conception sections 7 et 11, maquettes `PanneauxMobile`, `ParametresMobile`, `PanneauxCouloirs`, `FiltresBureau`.
- **Méthode :** lecture du code seulement. Aucun test n'a été lancé. « Vérifié » veut dire lu dans le code ou la documentation citée ; « Supposé » est à confirmer pendant le développement.
- **Chemins :** `F/` = `developpement/frontend/src/`, `T/` = `developpement/frontend/test/`, `E/` = `developpement/e2e/`.

## 1. Contexte

Au téléphone, quelques idées à valider suffisent à repousser les tâches hors de l'écran. Un panneau doit donc se réduire à une ligne (titre, nombre, résumé), et chaque écran retient ses choix.

Décisions appliquées (brief et conception, section 11) :

| Repli | Décision | Constat dans le code |
|---|---|---|
| Q1 | L'état de départ est celui du tableau du brief | Applicable tel quel |
| Q2 | Mémoire par écran, pas par compte | Même modèle que `F/etat/mode-enfants.ts:16-43` |
| Q3 | Une colonne réduite accepte une carte, posée en fin de colonne, et reste réduite | La branche « onglet » de `_deposer` fait déjà exactement cela (`F/socle/kanban-socle.ts:1125-1132`) |
| Q4 | Un couloir réduit n'accepte pas de carte | Déjà vrai entre couloirs : `trouverCible` refuse un autre couloir que celui d'origine (`F/glisser/cible.ts:57`) |
| Q5 | Rien en mode enfants ni sur la carte murale | Obtenu par un champ facultatif du contexte (4.2) |
| Q6 | Fiche ticket inchangée | Aucun fichier de la fiche touché |

Aucun repli n'est mauvais ni impossible : tous sont gardés.

## 2. Périmètre

**Dans le lot**

| Écran | Ce qui se réduit | Départ téléphone | Départ bureau |
|---|---|---|---|
| Mes tâches, par personne | « À vérifier », « À valider » | réduits | ouverts |
| Mes tâches, par personne | « À prendre », un bloc par groupe | ouvert | ouvert |
| Tableau sans couloirs | chaque colonne, en bande étroite | sans objet (onglets) | ouvertes |
| Tableau avec couloirs | chaque couloir | sans objet | ouverts |
| Envies des parents | « À répondre », « Envies proposées » | ouverts | ouverts |
| Paramètres | chaque bloc, avec « Tout réduire » / « Tout ouvrir » | réduits | ouverts |
| Paramètres, « Archivés » | prend la même apparence | réduit | réduit, comme aujourd'hui |

**Hors du lot**

- Filtres, recherche, compteurs et vues enregistrées : lot P3-l.
- Mode enfants (« En pause » s'y replie déjà), carte murale, fiche ticket, dialogues, écrans pleins « Idées à valider » et « À vérifier », en-tête du projet.
- « Modèles de tâches » reste une ligne qui ouvre sa page. Ses archives, et celles des Tirelires, restent des `<details>`.
- Serveur : stockage 1.15, protocole 1 et 48 commandes inchangés.
- Version, CHANGELOG, CLAUDE.md, conception, maquettes, guides et médias. La PR porte les textes proposés.

## 3. Critères d'acceptation

**État de départ et mémoire**

- **CA1.** Sans choix retenu, chaque panneau a l'état de départ du tableau, au téléphone et au bureau.
- **CA2.** Un choix survit au rechargement et l'emporte dans les deux formats. Sans choix, un changement de format applique l'état de départ du nouveau format.
- **CA3.** La mémoire est propre au navigateur : deux comptes qui le partagent retrouvent les mêmes choix.
- **CA4.** Stockage absent, refusé ou illisible : état de départ, aucune erreur ; un choix vaut alors jusqu'au rechargement.
- **CA5.** Le stockage ne contient que des identifiants et des booléens, jamais un prénom ni un nom. Les entrées de membres, groupes ou projets disparus partent à l'écriture suivante, et le total est plafonné.

**Panneau réduit**

- **CA6.** Un bloc réduit garde son titre, son nombre s'il en a un, et un résumé court. Toute la ligne de titre bascule le bloc, hors boutons d'en-tête.
- **CA7.** Les boutons d'en-tête (« Envies », « Gérer », « + Ajouter un membre »…) marchent dans les deux états et ne sont jamais dans le bouton de repli. « + Ajouter… » ouvre aussi le bloc.
- **CA8.** Une arrivée ne rouvre rien : seuls le nombre et le résumé changent.
- **CA9.** Aucune saisie perdue : réduire puis ouvrir rend le mot « Pas encore » et les formulaires des Paramètres tels quels.

**Tableau**

- **CA10.** Une colonne réduite est une bande avec son nombre et son nom. Toutes les colonnes peuvent être réduites à la fois.
- **CA11.** Une carte déposée sur une bande va en fin de colonne et la colonne reste réduite. Droits et limite d'en-cours s'appliquent comme sur une colonne ouverte. « En attente » demande toujours son motif.
- **CA12.** Un couloir réduit montre le nombre de tickets de chaque colonne et n'accepte aucune carte.
- **CA13.** Réduire ou ouvrir un panneau pendant un glissement annule ce glissement, sans rien envoyer.

**Paramètres et liens**

- **CA14.** « Tout réduire » apparaît si au moins un bloc est ouvert, « Tout ouvrir » sinon. Le bouton agit sur tous les blocs affichés et le choix est retenu.
- **CA15.** Chaque lien direct vers les Paramètres (`ouvrir`) montre le bloc visé, sans changer le choix retenu : à l'ouverture suivante, le bloc retrouve son état.
- **CA16.** Un refus du serveur dans un bloc réduit rouvre ce bloc. Une erreur de lecture (comptes, téléphones) se signale dans le résumé.

**Garde-fous, accessibilité, apparence**

- **CA17.** Aucun bouton de repli en mode enfants ni sur la carte murale ; leur rendu ne change pas, même si des choix sont retenus sur cet écran.
- **CA18.** Le bouton de repli d'un bloc est seul dans son titre, avec `aria-expanded` et `aria-controls`. Entrée et Espace le basculent et le focus y reste.
- **CA19.** Cibles d'au moins 44 px au téléphone, aucune transition sous `prefers-reduced-motion: reduce`, contrastes tenus dans les quatre thèmes du test existant.
- **CA20.** Textes en français et en anglais, pluriels compris.
- **CA21.** Rien n'est envoyé au serveur par un repli : ni commande du Kanban, ni `frontend/set_user_data`.

## 4. Plan technique

### 4.1 `F/etat/panneaux.ts` (nouveau, fonctions pures)

```ts
export const CLE_PANNEAUX = "kanban-familial:panneaux";
export const MAX_PANNEAUX = 200;
export type ChoixPanneaux = ReadonlyMap<string, boolean>; // true : ouvert

/** Ce que les composants reçoivent par le contexte. Absent : aucun repli. */
export interface Panneaux {
  /** Type de la vue affichée, pour les identifiants de couloir. */
  readonly vue: TypeVue;
  ouvert(id: string): boolean;
  basculer(id: string): void;
  regler(ids: readonly string[], ouvert: boolean): void;
  /** Ouverture ponctuelle, non retenue ; résolue après le rendu de la racine. */
  montrer(id: string): Promise<void>;
}

export function depart(id: string, etroit: boolean): boolean;
export function lirePanneaux(stockage: Storage | null): ChoixPanneaux;
export function ecrirePanneaux(stockage: Storage | null, choix: ChoixPanneaux): void;
export function retenir(choix: ChoixPanneaux, ids: readonly string[], ouvert: boolean, etat: EtatTableau): ChoixPanneaux;
export function blocsParametres(etat: EtatTableau): string[];
```

Forme stockée : `{"v":1,"choix":{"a-valider":true,"colonne:fait":false}}`.

| Panneau | Identifiant |
|---|---|
| À vérifier, À valider | `a-verifier`, `a-valider` |
| À prendre | `prendre:<groupeId>` |
| Colonne | `colonne:<statut>` |
| Couloir | `couloir:<type de vue>:<cle du couloir>` |
| Envies | `envies:a-repondre`, `envies:proposees` |
| Paramètres | `param:` + `membres`, `ecrans`, `options`, `tirelires`, `notifications`, `groupes`, `projets`, `recurrences`, `archives` |

Règles :

- **`depart`** : `param:archives` réduit ; `a-verifier`, `a-valider` et les autres `param:*` ouverts si l'écran n'est pas étroit ; tout le reste ouvert.
- **`lirePanneaux`** : rend une table vide si la valeur manque, si le JSON est illisible ou si la version est inconnue. Une entrée au préfixe inconnu ou à la valeur non booléenne est ignorée seule.
- **`retenir`** : pose les choix en fin de table, retire les entrées dont le membre, le groupe ou le projet n'existe plus dans l'état, puis les plus anciennes au-delà de 200. Les identifiants qu'on vient de poser ne sont jamais retirés (couloir d'un groupe inconnu, par exemple). Un objet archivé existe encore : son entrée reste.
- **`blocsParametres`** : `param:tirelires` et `param:archives` seulement s'ils sont affichés, avec les mêmes conditions que `kf-param-etoiles.ts:281-282` et `kf-param-archives.ts:58-61`.

**Une seule clé, sans identifiant de compte (tranché).** Q2 dit « par écran, pas par compte ». Une clé par compte contredirait ce choix, écrirait un identifiant de compte dans le navigateur et demanderait un nettoyage de plus. C'est aussi le modèle du mode enfants. Conséquence assumée : deux parents sur le même ordinateur partagent leurs replis. `localStorage` est propre à l'origine et n'expire pas, et y accéder peut lever `SecurityError` ([MDN, localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)) : d'où les `try/catch`.

**Couloirs distingués par type de vue.** Le couloir d'un membre a la même clé dans « Par projet » et dans « Mes tâches » (`F/etat/vues.ts:262`). Sans distinction, réduire son couloir dans un projet cacherait ses propres tâches dans « Mes tâches ». Les colonnes, elles, partagent leur choix entre les vues.

### 4.2 `F/composants/contexte.ts` et `F/kanban-familial-panel.ts`

`contexte.ts` : une insertion, sur le modèle de `modeles?` (l.74-80).

```ts
  /** P3-m : replis des panneaux. Absent (mode enfants, carte murale) : aucun bouton de repli. */
  panneaux?: Panneaux;
```

`kanban-familial-panel.ts` :

- États `_choixPanneaux: ChoixPanneaux` (lu au constructeur, comme l.182) et `_panneauxMontres: ReadonlySet<string>` (ouvertures ponctuelles, jamais stockées).
- `_contexte` (l.234) ajoute `panneaux: this._panneaux(etat)`, qui rend `undefined` si `this.gesteEnfants(etat)` et que l'écran n'est pas les Paramètres. Les Paramètres n'ont pas l'habillage enfants (l.880) : leurs replis restent donc disponibles.
- `ouvert(id)` = montré ponctuellement, sinon choix retenu, sinon `depart(id, this._etroit())`.
- `basculer` et `regler` : annulent un glissement en cours (`this._glisser.annuler()`, sans effet au repos), retirent les identifiants des ouvertures ponctuelles, retiennent le choix, puis l'écrivent.
- `montrer` : ajoute l'identifiant s'il n'est pas déjà ouvert, puis rend `this.updateComplete`.
- `_ouvrirParametres` (l.560) vide d'abord les ouvertures ponctuelles en `param:`.
- `_fermerFiche` appelle `_focusSurTicket` (réuni avec P3-l) : la carte si elle est affichée ; sinon « Filtrer » si les filtres la masquent, car ouvrir son panneau ne la montrerait pas ; sinon le bouton de repli de sa colonne, de son couloir ou de son bloc « À prendre » ; sinon « Filtrer ».
- P3-l touche aussi ce fichier : `_contexte` et `_fermerFiche` ne reçoivent qu'une insertion courte ; le reste est dans un bloc de méthodes P3-m à part.

La carte murale ne surcharge rien : `ctx.panneaux` y est absent. Le socle, `kf-mobile.ts`, `kf-vue-personne.ts` et `kf-vue-projet.ts` ne changent pas, car les blocs lisent le contexte eux-mêmes.

### 4.3 `F/composants/repliable.ts` (nouveau)

Des fonctions de gabarit, pas un élément `kf-repliable`. Les composants rendent sans racine d'ombre (`element-leger.ts`), donc sans `<slot>`. Un élément intermédiaire rendrait aussi le contenu un cycle plus tard, ce qui casserait les `updateComplete.then(() => this.querySelector(…))` des Paramètres.

```ts
export interface TeteRepliable {
  id: string;            // identifiant du panneau
  classe: "tete-colonne" | "tete-param";
  titreId: string;       // visé par aria-labelledby de la section
  titre: string;
  nombre?: unknown;      // gabarit .nombre existant
  resume?: string;       // affiché seulement si le bloc est réduit
  erreur?: boolean;      // résumé remplacé par textes.panneaux.erreur
  actions?: unknown;     // boutons d'en-tête, hors du titre
}
export function classeRepliable(p: Panneaux | undefined, id: string): string;
export function teteRepliable(p: Panneaux | undefined, t: TeteRepliable): TemplateResult;
export function contenuRepliable(p: Panneaux | undefined, id: string, contenu: unknown): unknown;
export function ouvrirPourAjouter(ctx: Contexte, id: string, saisieEnCours: boolean): boolean;
export const chevron: TemplateResult;
```

Structure rendue :

```html
<div class="tete-param tete-repliable">
  <h2><button type="button" class="replier" data-replier="param:membres"
        aria-expanded="false" aria-controls="kf-contenu-param-membres">
    <span class="titre-panneau" id="kf-param-membres">Membres</span>
    <span class="nombre">4</span>
    <span class="resume-panneau">…</span>
    <svg aria-hidden="true">…</svg>
  </button></h2>
  <!-- actions -->
</div>
<div id="kf-contenu-param-membres" class="contenu-repliable" hidden>…</div>
```

- Le bouton est seul dans le titre et les autres boutons restent à côté : c'est ce que demande le modèle [Accordion de l'APG](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/), avec `aria-expanded` et `aria-controls`.
- Même gabarit dans les deux états : le nœud du bouton est gardé, donc le focus aussi.
- `hidden` cache le contenu à tous, lecteurs d'écran compris, sans le détruire. Un `display` posé en CSS l'annulerait ([MDN, hidden](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/hidden)) : d'où la règle `[hidden]` de 4.4.
- Sans `ctx.panneaux`, chaque composant garde son en-tête actuel et `contenuRepliable` rend le contenu sans enveloppe. Le DOM de la carte murale et du mode enfants est donc identique à aujourd'hui.
- L'identifiant du titre passe du `h2` au `span` : le nom de la section reste le titre seul.

### 4.4 `F/theme-panneaux.ts` (nouveau)

Ajouté par le panneau seul : `static override styles = [...KanbanSocle.styles, stylesPanneaux]` (le typage refuse le tableau imbriqué). Ni `theme.ts` ni le socle ne changent.

- `.contenu-repliable { display: contents }` et `.contenu-repliable[hidden] { display: none }` : ouvert, l'espacement actuel ne bouge pas.
- `.replier` : toute la largeur libre, sans bord ni fond, texte à gauche ; hauteur 36 px, 48 px sous `.etroit`, 58 px pour `.etroit .tete-param`.
- `.resume-panneau` : une ligne coupée par des points de suspension, `--kf-texte-2`. Au téléphone, dans les Paramètres, il passe sous le titre (maquette).
- `.resume-panneau.erreur` : `color-mix(in srgb, var(--kf-erreur) 60%, var(--kf-texte))`. `--kf-erreur` seul sur une surface blanche serait sous 4,5 dans le thème « HA clair » (calcul approché).
- Pastilles de nombre de la maquette, texte `#ffffff` : `#8a5a00` (À vérifier), `#6d3fc0` (À valider), `#3d4955` (À prendre).
- `.etroit .tete-repliable { flex-wrap: wrap }` : un bouton d'en-tête passe à la ligne au lieu de déborder à 360 px.
- `.colonne.reduite` : marge intérieure nulle, toute la hauteur de la rangée (240 px au moins) pour déposer à côté de n'importe quelle carte, bouton sur toute la bande, nom en `writing-mode: vertical-rl`.
- Téléphone, Paramètres : 8 px entre les blocs, et « Modèles de tâches » sur une ligne de 58 px, comme dans la maquette (elle s'affichait en colonne centrée).
- Rotation du chevron : transition seulement dans `@media (prefers-reduced-motion: no-preference)`.

### 4.5 Blocs de « Mes tâches » et écran Envies

| Fichier | Identifiant | Nombre | Résumé si réduit |
|---|---|---|---|
| `kf-coups-a-verifier.ts` (`KfAVerifier`, l.253) | `a-verifier` | tickets | prénoms (`prenomsEnAttente`, l.21) |
| `kf-a-valider.ts` | `a-valider` | idées | prénoms des auteurs, sans doublon ; « Rien à valider. » si vide |
| `kf-a-prendre.ts` | `prendre:<groupe.id>` | tickets (nouveau) | aucun : le titre porte déjà le groupe |
| `kf-envies-parents.ts` (l.166) | `envies:a-repondre` | `.nombre` actuel, avec son `aria-label` | prénoms ; `t.rien` si vide |
| `kf-envies-parents.ts` (l.179) | `envies:proposees` | la mention actuelle | aucun |

- `kf-idees-a-valider.ts` : exporter `auteur` (l.41) pour le résumé. `boutonEnvies` passe dans `actions`.
- La feuille « Ajouter une envie » et le bouton flottant restent hors des blocs.

### 4.6 `kf-tableau.ts` et `kf-colonne.ts`

**Colonnes**

- `_colonnes()` : la grille prend `52px` pour une colonne réduite, `minmax(180px, 1fr)` sinon. `kf-tableau` passe `.reduite` à `kf-colonne` (faux sans `ctx.panneaux`).
- Colonne ouverte avec `ctx.panneaux` : le `h2` contient le bouton (pastille, nom, nombre, indication, chevron) et « + » reste à côté. `title` : « Réduire la colonne … ».
- Colonne réduite : même `<section>`, classe `reduite`, mêmes `data-zone`, `data-statut`, `data-couloir`, plus **`data-onglet`**, sans `data-defile` ni carte. Dedans, un `h2` et son bouton : chevron, pastille, nombre, nom.
- `data-onglet` suffit pour Q3. Le contrôleur marque la zone « en fin de colonne » (`controleur.ts:244`), `_zoneAutorisee` applique droits et limite, et `_deposer` appelle `_demanderDeplacement(t, statut, undefined)`, qui ouvre le motif pour « En attente ». Sans `ordre`, le serveur pose le ticket en fin de colonne : c'est juste aussi avec les filtres de P3-l.
- En cours réduite et limite atteinte : le `title` de la bande est `textes.erreurs.limiteMessage(…)`. Pendant un glissement, la classe `interdite` s'applique comme aujourd'hui.
- Un seul gabarit pour la bande et l'en-tête (l'ordre change en CSS) : le bouton reste en place, donc le focus aussi, sans rien refaire dans `updated()`. Même principe pour les couloirs.

**Couloirs**

- Identifiant `couloir:${ctx.panneaux.vue}:${c.cle}`.
- `_teteCouloir` : avatar ou pastille, nom et chevron dans un bouton, avec `aria-label` = titre du couloir et `aria-expanded`. Le badge d'en-cours et la mention « archivé » restent à côté.
- Réduit : à la place des `kf-colonne`, une `<span role="cell" class="compte-couloir">` par colonne : le nombre, ou « – », avec un texte caché (« 2 tickets »). Ces cellules n'ont pas de `data-zone`.

Les cartes d'une colonne ou d'un couloir réduit ne sont pas rendues. `kf-carte` n'a aucun état propre (aucun `state: true`) : rien ne se perd. `aria-controls` est donc omis sur ces deux boutons ; il est facultatif dans le modèle [Disclosure](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/).

### 4.7 Paramètres

| Fichier | Identifiant | Résumé si réduit |
|---|---|---|
| `kf-param-membres.ts` | `param:membres` | prénoms actifs |
| `kf-param-options.ts`, écrans | `param:ecrans` | nombre de comptes déclarés ; vide pendant la lecture |
| `kf-param-options.ts`, options | `param:options` | « Langue, limites, étoiles et envies » |
| `kf-param-etoiles.ts` | `param:tirelires` | prénoms |
| `kf-param-notifications.ts` | `param:notifications` | nombre de parents |
| `kf-param-groupes.ts` | `param:groupes` | noms des groupes actifs |
| `kf-param-projets.ts` | `param:projets` | noms des projets non archivés |
| `kf-param-recurrences.ts` | `param:recurrences` | nombre de règles |
| `kf-param-archives.ts` | `param:archives` | noms archivés |

- **Archivés :** le bouton « Afficher les archivés » et `_ouvert` disparaissent, ainsi que `deplier()` : `firstUpdated` montre le bloc.
- **« + Ajouter un membre », « + Créer un groupe », « + Nouveau projet » :** le bouton passe par `ouvrirPourAjouter`, sinon le formulaire s'ouvrirait caché. Si le bloc réduit cachait déjà un formulaire, il est montré tel quel : l'ouvrir vide effacerait la saisie (CA9).
- **Refus du serveur :** `kf-parametres` donne à chaque bloc un `appel` enveloppé (`_appelDe(bloc)`) : une commande refusée montre le bloc, puis le refus suit son chemin. `ecrans/modifier` vise `param:ecrans` ; les sections d'« Options » (envies, limite, vérification) passent par celui d'Options. La relecture des comptes (`lireComptes`) et le test d'une notification ont la même enveloppe. Un seul endroit remplace donc un `updated()` par composant, et aucune boucle de rendu n'est possible. Rouvrir a été préféré à un simple signal, car le message dit quoi corriger. L'utilisateur peut réduire de nouveau : seul un nouveau refus rouvre.
- **Erreurs de lecture** (`erreurComptes`, `erreurDestinataires`) : `erreur: true` dans l'en-tête, sans rouvrir.
- **`kf-parametres.ts` :** bouton `button.tout-replier` dans `.tete-parametres`, avec `regler(blocsParametres(etat), …)`.

`firstUpdated` (l.97-149) montre le bloc avant d'agir : `await this.ctx.panneaux?.montrer(id)`, puis `await this.updateComplete`, puis `updateComplete` du composant visé, et seulement ensuite l'ouverture, le focus ou `scrollIntoView`.

| `ouvrir` | Bloc montré |
|---|---|
| `membre`, `archiver-membre`, `refus-archivage`, `refus-membre` | `param:membres` |
| `archiver-groupe` | `param:groupes` |
| `projet` | `param:projets` |
| `archives` | `param:archives` |
| `recurrences`, `reprise` | `param:recurrences` |
| `tirelires`, `tirelire` | `param:tirelires` |
| `options`, `envies`, `envies:ajouter`, `envies:<id>` | `param:options` |
| `notifications` | `param:notifications` |
| `confirmer-ecran` | `param:ecrans` |

Les liens de notification (`/ticket/<id>`, `/a-verifier`) et les boutons « À valider » et « À vérifier » de l'en-tête ouvrent l'aperçu ou un écran plein (`kanban-familial-panel.ts:611-676`, `910-913`). Ils ne visent aucun bloc réductible : rien à changer.

### 4.8 Textes : groupe `panneaux` de `fr.ts` et `en.ts`

| Clé | Français | Anglais |
|---|---|---|
| `toutReduire` | Tout réduire | Collapse all |
| `toutOuvrir` | Tout ouvrir | Expand all |
| `reduireColonne(nom)` | Réduire la colonne {nom} | Collapse the {nom} column |
| `ouvrirColonne(nom, n)` | Ouvrir la colonne {nom}, {tickets(n)} | Expand the {nom} column, {tickets(n)} |
| `reduireCouloir(nom)` | Réduire le couloir {nom} | Collapse the {nom} lane |
| `ouvrirCouloir(nom)` | Ouvrir le couloir {nom} | Expand the {nom} lane |
| `tickets(n)` | aucun ticket / 1 ticket / {n} tickets | no tasks / 1 task / {n} tasks |
| `ecrans(n)` | aucun écran / 1 écran / {n} écrans | no screens / 1 screen / {n} screens |
| `parents(n)` | aucun parent / 1 parent / {n} parents | no parents / 1 parent / {n} parents |
| `regles(n)` | aucune règle / 1 règle / {n} règles | no rules / 1 rule / {n} rules |
| `options` | Langue, limites, étoiles et envies | Language, limits, stars and wishes |
| `erreur` | Erreur à voir | Error to review |

Les listes de noms sont jointes par « , ». Retirer `parametres.archives.afficher` et `masquer` s'ils ne servent plus.

### 4.9 Fichiers partagés avec P3-l

| Fichier | Insertion |
|---|---|
| `contexte.ts` | un import et un champ facultatif |
| `textes/fr.ts`, `textes/en.ts` | le groupe `panneaux` ; retrait éventuel de deux clés |
| `kanban-socle.ts`, `theme.ts`, `kf-mobile.ts`, `kf-vue-personne.ts`, `kf-vue-projet.ts` | aucune |

`kanban-familial-panel.ts` n'est pas dans la liste du brief, mais P3-l y touche aussi : insertions d'une ou deux lignes, méthodes groupées à part. Interdits et non touchés : `etat/vues.ts`, `etat/vues-enregistrees.ts`, `kf-barre-filtres.ts`, `kf-menu-vues.ts`, `kf-entete.ts`. Le bundle se régénère après fusion, il ne se fusionne jamais à la main.

Après la fusion de P3-l, `test/panneaux-filtres.test.ts` couvre les points de rencontre :

- le nombre d'une colonne, d'un couloir ou d'un bloc « À prendre » réduit est celui des tickets filtrés, comme ouvert ; « À vérifier » et « À valider » ne suivent pas les filtres ;
- le compteur « n tâches sur m » compte aussi les tâches des panneaux réduits ;
- un dépôt sur une bande part sans `ordre`, donc derrière les cartes masquées, et le message « masqué par les filtres » s'affiche comme ailleurs ;
- changer ou effacer les filtres ne touche pas aux replis, et inversement ;
- ni filtre ni repli en mode enfants et sur la carte murale.

### 4.10 Ordre de développement

1. `etat/panneaux.ts`, ses tests, les textes.
2. `contexte.ts`, panneau, `repliable.ts`, `theme-panneaux.ts`.
3. Blocs de « Mes tâches », écran Envies.
4. Colonnes, puis couloirs.
5. Paramètres : en-têtes, liens directs, erreurs, « Tout réduire ».
6. Tests existants à adapter (5.2), bout en bout (5.3 et 5.4).
7. Captures clair et sombre, téléphone et bureau, dans `developpement/frontend/captures/P3-m/`.
8. Si P3-l est déjà fusionné : fusion d'`origin/integration-1.8.2`, bundle régénéré, tests et relecture.

## 5. Tests attendus

### 5.1 Tests unitaires nouveaux

| Fichier | Cas | CA |
|---|---|---|
| `T/panneaux-etat.test.ts` | `depart` pour chaque ligne du tableau, deux formats | CA1 |
| | Aller-retour ; JSON illisible, version inconnue, valeur non booléenne ; stockage nul ; `getItem` et `setItem` qui lèvent | CA2, CA4 |
| | Purge des disparus, archivés gardés, identifiant posé gardé, plafond de 200 ; aucun prénom dans la valeur écrite | CA5 |
| `T/panneaux-blocs.test.ts` | Départ téléphone et bureau ; réduire, remonter, retrouver ; passage de `narrow` à faux avec et sans choix | CA1, CA2 |
| | Second montage avec un autre `moi` : mêmes choix | CA3 |
| | Titre, nombre, résumé ; « Envies » cliquable réduit et absent du `h2` | CA6, CA7 |
| | Événement d'une nouvelle idée : bloc toujours réduit, nombre à jour | CA8 |
| | Mot « Pas encore » saisi, réduit, ouvert : mot présent | CA9 |
| | `aria-expanded`, `aria-controls` qui vise un élément présent, focus gardé | CA18 |
| | Aucune commande ni `frontend/set_user_data` après une série de bascules | CA21 |
| `T/panneaux-tableau.test.ts` | Bande : nombre, nom, `52px` ; les cinq colonnes réduites | CA10 |
| | Dépôt sur une bande : commande sans `ordre`, colonne toujours réduite ; refus d'un enfant sans droit et limite atteinte : rien d'envoyé ; « En attente » : dialogue du motif | CA11 |
| | Couloir réduit : nombres et « – », aucun `data-zone` ; couloir réduit dans « Par projet », ouvert dans « Mes tâches » | CA12 |
| | Bascule pendant un glissement : fantôme retiré, rien d'envoyé | CA13 |
| | Focus gardé en réduisant puis en ouvrant ; focus après la fermeture d'une fiche dont la colonne est réduite | CA18 |
| `T/panneaux-parametres.test.ts` | « Tout réduire » / « Tout ouvrir », libellé et mémoire | CA14 |
| | Chaque valeur de `ouvrir` de 4.7 au téléphone : bloc visible, stockage inchangé, réduit à l'ouverture suivante | CA15 |
| | Réduire pendant un envoi refusé : bloc rouvert ; `erreurComptes` : résumé d'erreur, bloc réduit | CA16 |
| | Formulaire d'un membre en cours, réduit puis ouvert ; « + Ajouter » depuis un bloc réduit | CA7, CA9 |
| `T/panneaux-garde-fous.test.ts` | Mode enfants et carte murale, avec des choix déjà stockés : aucun `[data-replier]` ni `.contenu-repliable` | CA17 |

À compléter :

- `T/contrastes.test.ts` : ajouter `stylesPanneaux` à la liste (l.35) et les couples résumé sur surface, résumé d'erreur sur surface, trois pastilles, nom et nombre de la bande sur `--kf-surface-2`, compte de couloir (CA19).
- Même endroit ou `panneaux-blocs` : hauteurs de 48 et 58 px, transition sous `prefers-reduced-motion` (CA19).
- `T/dictionnaires.test.ts` et `T/textes-residuels.test.ts` couvrent la parité et les chaînes en dur ; ajouter les pluriels 0, 1 et 2 (CA20).

Seuils de couverture inchangés.

### 5.2 Tests unitaires existants à adapter

| Où | Pourquoi |
|---|---|
| `T/parametres-archives.test.ts:197-198` | « Afficher les archivés » remplacé par le bouton de repli ; la liste existe, cachée |
| `T/parametres-langue.test.ts:33` | `.tete-param + *` est maintenant l'enveloppe du contenu |
| `T/panneau-langue.test.ts:28` | `kf-colonne h2` contient aussi le nombre : viser `.titre-panneau` |
| `T/coups-a-verifier.test.ts:283` | idem pour le `h2` du bloc |
| `T/vues.test.ts:304` | idem pour « À prendre par le groupe … » |
| `T/parametres-recurrences.test.ts:53` | idem si la section a des règles |

`T/mobile.test.ts:33-39` lit `textContent`, qui comprend le contenu caché : il devrait passer, à compléter par une vérification de `hidden`. La liste vient d'une recherche par motifs : la suite complète peut en révéler d'autres.

### 5.3 Bout en bout

Nouveau fichier `E/tests/panneaux.spec.ts`, avec la mise en place de `envies.spec.ts` :

1. Claire, au téléphone, ouvre « Mes tâches » avec une idée de Léa : « À valider » est réduit, avec le nombre et « Léa ».
2. Elle l'ouvre, valide l'idée ; le serveur montre le ticket dans « À faire ».
3. Elle recharge : le bloc est toujours ouvert.
4. Au bureau, elle réduit « Fait », recharge, la retrouve réduite, y glisse une carte : le ticket est dans Fait et la bande reste réduite.

### 5.4 Tests de bout en bout et prises existants

| Où | Action |
|---|---|
| `E/tests/captures.spec.ts:619-655` | **À adapter.** Paramètres au téléphone à 360, 390 et 412 px : toucher « Tout ouvrir » s'il est affiché, avant les mesures. Le choix reste entre les tours. Mesurer aussi l'absence de débordement, blocs réduits |
| `captures.spec.ts:679-681`, `688-691`, `698-701` | Passent par `ouvrir` au bureau : à relancer, sans changement attendu |
| `captures.spec.ts:760-766` (« À prendre », bureau) | Ouvert au départ ; le texte cherché reste dans le titre |
| `E/tests/parcours.spec.ts:116-165`, `280-290`, `verification.spec.ts:64-72`, `envies.spec.ts:49-60`, `langue.spec.ts:25` | Paramètres au bureau (1280 px) : ouverts, sans changement attendu |
| `E/videos/prises.spec.ts:523-546` (T6, téléphone) | Passe par l'écran plein puis « Envies », dont les blocs sont ouverts : sélecteurs valables |
| `E/videos/prises.spec.ts:616`, `643-646`, `664-683` ; `modes/lot-a.spec.ts:162-220`, `380-382` ; `modes/lot-b.spec.ts:132-145`, `350-393`, `439-472`, `522-541` | Paramètres au bureau, blocs ouverts : sélecteurs valables |
| `modes/lot-b.spec.ts:412-415` | Le XPath cherche une classe contenant `a-repondre` : ne pas donner ce mot à une classe de l'enveloppe |

Chaque contexte Playwright a son propre stockage : aucun choix ne passe d'un test à l'autre.

### 5.5 Médias que le lot change

Au bureau, rien n'est réduit au départ : les images ne gagnent que les chevrons et « Tout réduire ». Aucune ne devient fausse.

| Médias | Changement |
|---|---|
| Captures `03-01`, `03-02`, `03-03`, `03-04`, `05-07`, `06-03`, `08-04` | chevrons des blocs ; « Tout réduire » si l'en-tête est visible |
| Captures `01-01`, `04-01`, `04-03`, `04-04`, `08-05` | chevrons des colonnes ou des couloirs ; nombre dans « À prendre » |
| Captures `04-02`, `04-05`, `06-01`, `06-02` | les mêmes, derrière un dialogue |
| Clip `envies` (FR et EN) | le téléphone part de « Mes tâches », blocs réduits : **seul vrai changement d'image** |
| Clip `etoiles-a-verifier` | idem, seulement si la prise de repli sans Android est utilisée |
| Clips `vues`, `creer-un-ticket`, `taches-recurrentes`, `modeles`, `langue`, accroche, présentation, modes opératoires `parents-*` | chevrons seulement |
| `01-03`, `04-06`, `05-01` à `05-06`, `07-01`, `07-02`, clip `tablette`, modes `enfants-*` | aucun |

Priorité proposée pour la PR : refaire le clip `envies`, puis les captures `01-01`, `03-01` et `04-01`. Le guide gagnerait deux captures neuves : « Mes tâches » réduit au téléphone, et une colonne réduite.

Sections du guide à compléter (textes FR et EN dans la PR) : 3 (blocs des Paramètres, « Tout réduire »), 4 (réduire une colonne, un couloir), 4.7 (téléphone).

### 5.6 Droits

Les replis n'appellent ni `ctx.action` ni le client : ils ne touchent que l'état du panneau et `localStorage`. Vérification : CA21 en test unitaire, aucun fichier modifié hors `developpement/` et du bundle, aucune commande ajoutée. Un dépôt sur une bande passe par `ticket/deplacer`, comme aujourd'hui, et le serveur garde le dernier mot.

## 6. Risques et questions ouvertes

| Risque ou question | Hypothèse retenue |
|---|---|
| Le résumé des Paramètres est toujours visible dans la maquette | Affiché seulement si le bloc est réduit, comme dans « Mes tâches » et dans la règle du brief |
| La maquette montre « À prendre » avec « groupe Parents » en résumé | Le titre actuel est gardé : il nomme déjà le groupe |
| La maquette met un petit bouton de 28 px sur les colonnes et les couloirs | Toute la ligne de titre bascule, selon le brief ; le chevron garde sa place |
| Pas de « + » sur une bande | « Nouveau ticket » reste dans l'en-tête |
| Deux onglets du même navigateur | Le dernier qui écrit l'emporte |
| Choix fait au téléphone, puis écran large | Le choix l'emporte dans les deux formats, comme le demande le brief |
| P3-l change `_deposer` ou `_ticketsColonneAffichee` | La bande passe par la branche « onglet », sans `ordre` ; relancer les tests de dépôt après fusion |
| Rendu de la bande verticale sous Safari iOS | Supposé correct ; peu exposé, le téléphone n'a pas de colonnes |

**Questions pour l'utilisateur : aucune.** Les replis Q1 à Q6 restent à confirmer dans la section 11 de la conception, sans bloquer.

## Résumé

**Choix structurants**

- Un champ facultatif `ctx.panneaux`, fourni par le panneau seul et hors mode enfants, porte tout le lot. Absent, le rendu actuel ne change pas.
- Une seule clé `localStorage`, sans compte, avec les seuls choix faits. Les ouvertures ponctuelles restent en mémoire.
- Contenu des blocs caché par `hidden`, donc saisies gardées. Colonne réduite traitée comme un onglet du téléphone : le dépôt en fin de colonne existe déjà.
- Aucune insertion dans le socle, `theme.ts`, `kf-mobile.ts`, `kf-vue-personne.ts` et `kf-vue-projet.ts`.

**Écarts au brief**

- Des fonctions de gabarit (`repliable.ts`) au lieu d'un élément `kf-repliable`.
- Les cartes d'une colonne ou d'un couloir réduit ne sont pas rendues, au lieu d'être cachées : elles ne portent aucune saisie.
- « Archivés » reste réduit au départ au bureau aussi, comme aujourd'hui.
- Les choix de couloirs sont distincts selon le type de vue.

**Questions restantes :** aucune.
