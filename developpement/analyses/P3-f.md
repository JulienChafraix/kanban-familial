# Analyse du lot P3-f : l'interface en anglais

Lot P3-f du Kanban familial, carte **d25** (interface en anglais, choix de la langue).
Analyse rédigée le 09/12/2026 sur la branche `p3f-langue-anglaise`, tirée de `main` à jour (P1-a à P3-e fusionnés, intégration 1.2.0, stockage 1.9, API à 43 commandes, protocole 1).

**Version cible : 1.3.0.** C'est une fonction nouvelle avec une migration du stockage (1.9 → 1.10, voir 3.5), donc une *minor* selon la règle du projet (`CHANGELOG.md`, `brief-commun.md`). **HA de référence : 2026.11.3**, Python 3.14 ; Node 26 et npm 11 pour le panneau (Lit 3.3.3, Vite 8, Vitest et jsdom).

**Sources lues :**
- `CLAUDE.md`, `CHANGELOG.md`, `README.md`, `developpement/README.md`, `developpement/brief-commun.md`, `developpement/brief-P3-f.md` ;
- `conception/conception.html`, section 11 (note « Décidé le 09/12/2026 (lot P3-f) ») ;
- **les maquettes du lot** (`conception/maquettes/project/`) : `VueGlobaleEN`, `FicheTicketEN`, `ParametresEN`, `VueEnfantsEN`, `MobileEN` (traduction de référence), `Parametres` et `ParametresEN` (le choix « Langue ») ;
- l'analyse `P3-e.md` (forme du document, captures, messages des modèles) ;
- le panneau : `textes.ts` (en entier), `socle/kanban-socle.ts`, `composants/element-leger.ts`, `composants/contexte.ts`, `api/erreurs.ts`, `api/types.ts`, `etat/temps.ts`, `etat/recurrence.ts`, `etat/modeles.ts`, `etat/picto.ts`, `carte/chargeur.ts`, `carte/config.ts`, `carte/kf-editeur-carte.ts`, `composants/kf-param-options.ts`, `kanban-familial-panel.ts`, `donnees/*.ts`, `demo/demo.ts`, `demo/donnees-demo.ts`, `vite.config.ts`, `package.json`, les outils de test (`test/outils/monter.ts`, `monter-carte.ts`) ;
- l'intégration : `const.py`, `storage.py`, `models.py` (`Reglages`), `manager.py` (chargement, réglages, `async_appliquer_modele`), `websocket.py` (`reglages/modifier`, `modele/annuler`, `notifications/tester`), `droits.py`, `notifications.py`, `diffusion.py`, `modeles.py`, `exceptions.py`, `erreurs_actions.py`, `config_flow.py`, `translations/en.json` ; `outils/paquet.py` ;
- les tests `test_traductions.py`, `test_guides.py`, `test_donnees_neutres.py`, `conftest.py`, la liste des tests qui citent des textes français ; les deux guides ; la configuration du bout en bout (`e2e/`).

**Prénoms.** Le code et les tests gardent le jeu neutre (Parent A, Parent B, Enfant 1, Enfant 2) : `tests/test_donnees_neutres.py` refuse les prénoms d'exemple ailleurs que dans `frontend/demo/`, `e2e/`, `docs/guide/` et les captures. Les exemples d'écran de ce document reprennent la famille fictive des maquettes (Claire, Marc, Léa, Tom, Inès).

---

## 1. Contexte

L'utilisateur a demandé le 09/12/2026 : « On va ajouter la possibilité de changer de langue, pour passer le Kanban en anglais. » Aujourd'hui, le panneau, la carte murale, son éditeur et les notifications sont toujours en français. Seuls l'assistant d'installation, les options, les entités, les actions et leurs erreurs (`translations/`) existent déjà en anglais.

| Décision qui s'applique | Source |
|---|---|
| Un réglage de famille `langue` : `auto` (« Comme Home Assistant », par défaut), `fr`, `en` | brief P3-f (règles validées le 09/12/2026) ; conception, section 11 |
| `auto` : chaque écran suit `hass.language` du compte connecté ; le français si elle commence par `fr`, l'anglais sinon ; la tablette suit son propre compte | brief P3-f |
| Le réglage vaut pour le panneau, la carte murale, son éditeur et les notifications ; seuls les parents le modifient ; un changement s'applique tout de suite à tous les écrans abonnés | brief P3-f |
| Notifications en `auto` : la langue du système (`hass.config.language`) ; en `fr` ou `en` : le réglage | brief P3-f ; conception, section 11 |
| Les données de la famille (projets, groupes, tickets, modèles) ne se traduisent pas | brief P3-f ; conception, section 11 |
| Noms des langues dans leur propre langue, avec l'attribut `lang` | brief P3-f ; maquettes `Parametres` et `ParametresEN` |
| Dates, heures et nombres selon la langue (`Intl`, `fr-FR` ou `en-GB`) ; possessif anglais (« Inès's stars ») | brief P3-f |
| Une troisième langue = un fichier de textes et une entrée dans le choix ; pas de `if (fr)` dispersés | brief P3-f |
| Le glossaire du brief s'applique partout ; `translations/en.json` fait foi s'il diffère, l'écart est signalé dans la PR | brief P3-f |
| Le choix « Langue » est en tête de la section Options : trois boutons en `radiogroup` et une aide qui change selon le choix | maquettes `Parametres.dc.html`, `ParametresEN.dc.html` |
| Une mineure du Store n'ajoute que des champs facultatifs avec défaut ; étapes idempotentes | `storage.py` (contrat de P1-a) |
| Les droits sur les réglages : parents seulement ; enfant, écran partagé et lecteur refusés | brief commun (Droits) ; `droits.verifier_administration` |
| Version **1.3.0** ; l'orchestrateur ne fusionne pas ; la session de pilotage fusionne et publie, sur mandat | brief P3-f |

**Un fait du brief à corriger.** Le brief dit que « le contenu créé à l'installation (projets et groupes par défaut) suit déjà la langue de HA (`config_flow.py`) ». C'est inexact : `const.PROJETS_PAR_DEFAUT` et `GROUPES_PAR_DEFAUT` sont toujours en français, quelle que soit la langue (`manager.py` l. 420-432). Seuls les libellés « non conforme » du flux d'options dépendent de `hass.config.language` (`config_flow.py` l. 147). Voir 2.2 et la question Q2.

---

## 2. Périmètre

### 2.1 Dans le lot

- **Le réglage `langue`** : stockage (1.10), lecture, écriture par `reglages/modifier`, droits.
- **L'architecture de traduction du panneau** :
  - un dictionnaire par langue (`textes/fr.ts`, `textes/en.ts`) ;
  - la résolution de la langue et sa diffusion en direct ;
  - les formats `Intl` par langue.
- **La traduction complète** du panneau, de la carte murale, de son éditeur, du chargeur de la carte (nom dans le sélecteur de cartes, chargement, erreurs de configuration) et des données livrées (pictos, avatars, envies et idées proposées, mots-clés des icônes).
- **Le choix « Langue »** dans Paramètres › Options, conforme aux maquettes.
- **Les textes que le serveur envoie** :
  - notifications et notification de test ;
  - messages de `modele/appliquer` et `modele/annuler` (recomposés par le panneau, voir 3.7) ;
  - `message` de l'action `appliquer_modele`.
- **Les messages d'erreur du serveur** affichés dans le panneau : règle de repli en anglais (3.8).
- **Les tests** : dictionnaires, chaînes résiduelles, résolution, changement en direct, dates et pluriels, notifications, droits ; un scénario de bout en bout.
- **La démonstration en anglais et les captures** `captures/P3-f/`.
- **La version 1.3.0** et la documentation : CHANGELOG, guides, README, `developpement/README.md`, `frontend/README.md`.

### 2.2 Hors lot

- **Les noms des projets et groupes créés à l'installation** (Quotidien, Maison, Vacances, École ; Parents, Enfants, Tout le monde) restent en français, comme aujourd'hui. Ils se renomment dans les Paramètres. Question Q2 : à faire dans un lot ultérieur si l'utilisateur le souhaite. Le faire ici changerait les noms créés dans tous les tests Python, où `hass.config.language` vaut `en`.
- **La traduction des quelque 230 messages d'erreur du serveur** (`droits.py`, `manager.py`, `models.py`, `websocket.py`, `services.py`) : repli en 3.8, question Q1.
- **Les erreurs des actions HA** : elles passent par `erreur_ha` et des gabarits traduits, dont le paramètre `{message}` reste en français. Inchangées.
- **`translations/fr.json` et `en.json`** : le réglage n'apparaît ni dans les options (le flux d'options ne règle que les écrans partagés, `config_flow.py` l. 158) ni dans une entité, donc aucun ajout. Les écarts avec le glossaire sont signalés (section 11), pas corrigés.
- **Les noms des entités** suivent la langue du système HA, par le mécanisme de HA. Ils ne dépendent pas du réglage ; c'est documenté.
- **Le titre du panneau dans la barre latérale** (« Kanban ») est le même dans les deux langues. Le titre de l'entrée (« Kanban familial ») est une donnée posée à l'installation.
- **Les images des guides** : elles ne changent pas (`test_guides.py` exige les mêmes images, dans le même ordre, dans les deux guides). Les captures et vidéos en anglais relèvent de la carte d24.
- **Les tests de bout en bout existants** restent en français (HA configuré en `fr`, navigateur en `fr-FR`) ; un seul scénario anglais est ajouté (CA23).

---

## 3. Choix argumentés

### 3.1 Les dictionnaires du panneau

**Un fichier par langue, une structure imposée par le français.**

- `src/textes/fr.ts` reprend l'actuel `textes.ts` sans changement de valeur (`export const fr = {...} as const`), avec la fonction `de(prenom)` (élision) et une section `donnees` nouvelle (3.4).
- `src/textes/types.ts` déduit le type `Textes` du français en élargissant les littéraux :

  ```ts
  type Elargir<T> = T extends string ? string
    : T extends (...a: infer A) => infer R ? (...a: A) => Elargir<R>
    : T extends object ? { readonly [K in keyof T]: Elargir<T[K]> }
    : T;
  export type Textes = Elargir<typeof fr>;
  ```

- `src/textes/en.ts` : `export const en = {...} satisfies Textes;`.
  - Le typage refuse une clé manquante, un type de feuille différent (texte ou fonction) et une fonction de paramètres incompatibles.
  - `satisfies` vérifie aussi les clés en trop dans les littéraux imbriqués.
  - Un test le revérifie à l'exécution (CA11).
- Chaque fichier porte ses propres règles de langue, sous forme de fonctions de même signature :
  - le pluriel : français `n > 1` (« 0 étoile », « 1 étoile », « 2 étoiles ») ; anglais `n === 1` (« 0 stars », « 1 star », « 2 stars ») ;
  - le possessif : `de(p)` en français (« les étoiles d'Inès ») ; `${p}'s` en anglais, toujours (« Inès's stars »), comme le dit le brief ;
  - les ordinaux : « le 1er », « le 2 » ; « the 1st », « the 2nd », « the 3rd », « the 22nd », par `Intl.PluralRules("en-GB", { type: "ordinal" })` ;
  - l'énumération : « A, B et C » ; « A, B and C » (sans virgule d'Oxford, usage britannique cohérent avec `en-GB`).
- Les phrases qui changent d'ordre d'une langue à l'autre deviennent des fonctions du dictionnaire. Un composant ne concatène plus deux morceaux de textes avec du texte à lui (3.3).

**Pourquoi pas une bibliothèque d'i18n** (lit-localize, i18next) : le projet n'a qu'un bundle sans morceaux séparés (`codeSplitting: false`), deux langues, des textes déjà rangés en objet typé et des fonctions pour les pluriels. Une bibliothèque ajouterait une dépendance, un format et une étape d'extraction, pour rien de plus que ce qu'apporte le typage.

### 3.2 La langue courante et sa diffusion en direct

**Le module `src/i18n/langue.ts`** est la seule source de vérité :

```ts
import { fr } from "../textes/fr.ts";
import { en } from "../textes/en.ts";
import type { Textes } from "../textes/types.ts";

export const DICTIONNAIRES = { fr, en } satisfies Record<string, Textes>;
export type CodeLangue = keyof typeof DICTIONNAIRES;
export type ReglageLangue = "auto" | CodeLangue;

/** Ordre du choix dans les Paramètres ; nom écrit dans sa propre langue. */
export const LANGUES: readonly { code: CodeLangue; nom: string; locale: string }[] = [
  { code: "fr", nom: "Français", locale: "fr-FR" },
  { code: "en", nom: "English", locale: "en-GB" },
];
const REPLI: CodeLangue = "en";        // profil dans une langue inconnue (brief : « l'anglais sinon »)
const SANS_PROFIL: CodeLangue = "fr";  // hass.language absent : comportement historique

export function resoudreLangue(reglage: string | undefined, langueHA: string | undefined): CodeLangue {
  if (reglage && reglage in DICTIONNAIRES) return reglage as CodeLangue;
  if (!langueHA) return SANS_PROFIL;
  const primaire = langueHA.toLowerCase().split(/[-_]/)[0];
  return primaire in DICTIONNAIRES ? (primaire as CodeLangue) : REPLI;
}
export function langueCourante(): CodeLangue;
export function localeCourante(): string;                  // "fr-FR" | "en-GB"
export function definirLangue(code: CodeLangue): void;     // ne notifie que si le code change
export function ecouterLangue(rappel: () => void): () => void; // renvoie le désabonnement
```

- Avec deux langues, la règle donne exactement celle du brief : `fr*` → français, tout le reste → anglais. Une troisième langue est reconnue d'elle-même dès qu'elle a son dictionnaire.
- **`hass.language` absent** ne se produit pas dans HA (« The language of the interface », toujours fourni ; documentation du `hass` object). Le repli `fr` garde le comportement actuel pour les montages de test qui ne le fournissent pas. Les outils de test le fourniront quand même explicitement (`language: "fr"`).
- **Un réglage inconnu** (une valeur écrite par une version future, par exemple `de`) est traité comme `auto`.

**`src/textes.ts` devient une liaison vivante** :

```ts
export let textes: Textes = DICTIONNAIRES.fr;
ecouterLangue(() => { textes = DICTIONNAIRES[langueCourante()]; });
```

- Les quelque 55 fichiers qui font `import { textes } from "../textes.ts"` ne changent pas : en module ES, un importateur voit la nouvelle valeur d'une liaison réaffectée par le module qui l'exporte (MDN, `export` : « when a module updates the value of a binding that it exports, the update will be visible in its imported value »).
- Il faut seulement supprimer les captures au niveau du module :
  - `kf-editeur-carte.ts:69` `const T = textes.editeurCarte;` devient une lecture à chaque rendu ;
  - `etat/modeles.ts:46` lit déjà par une fonction (`const t = () => textes.modeles`), c'est correct ;
  - la revue a vérifié que les autres constantes du module (`NATURES`, `PRIORITES`, `STATUTS`…) ne contiennent que des identifiants.
- Un `Proxy` a été écarté : il marcherait aussi, mais il est plus opaque à déboguer, il casse l'autocomplétion de certains outils, et il complique la couverture.

**Le rendu en direct.**

- Le socle reconstruit un `Contexte` neuf à chaque rendu, mais des éléments ne reçoivent pas `.ctx` (pictos, icônes, confirmations…). Le plus sûr est donc que **chaque élément Lit du projet s'abonne** :
  - `ElementLeger` (la base de presque tous les composants) ;
  - `KanbanSocle` ;
  - `KfEditeurCarte`.
- Ils appellent `ecouterLangue(() => this.requestUpdate())` dans `connectedCallback` et se désabonnent dans `disconnectedCallback`.
- Lit regroupe les mises à jour en une seule passe par élément. Quelques centaines de rappels par changement de langue, une fois de temps en temps, ne posent aucun problème.

**Qui décide de la langue.**

- **Le socle** (panneau et carte murale) appelle `_appliquerLangue()` :
  - dans `set hass`, quand `hass.language` a changé (HA crée un objet `hass` neuf à chaque changement : comparer avec `!==`) ;
  - dans `_majEtat`, quand `etat.reglages.langue` a changé (instantané ou changement `reglages` reçu par l'abonnement).
- `_appliquerLangue()` :
  - calcule `resoudreLangue(this._etat?.reglages.langue, this._hass?.language)` ;
  - pose l'attribut `lang` sur l'hôte (lecteurs d'écran, césure) ;
  - appelle `definirLangue(code)`.
- Avant le premier instantané, le réglage est inconnu : l'écran de chargement suit `hass.language`, puis bascule si la famille a forcé une autre langue. Ce passage est bref et accepté (risque R3).
- **L'éditeur de la carte** lit `reglages.langue` dans l'instantané `kanban_familial/tableau` qu'il demande déjà une fois par connexion, sinon `hass.language`. Il applique la même résolution et suit aussi les changements diffusés par une carte abonnée dans la même page.
- **L'état est global à la page, et c'est voulu.** Tous les socles d'une page ont le même compte HA et la même famille, donc les mêmes entrées et la même langue. Le seul cas divergent est la page de démonstration, si on y monte deux socles avec des paramètres de langue différents : le dernier l'emporte. Les captures se font une page à la fois.

**Le chargeur de la carte et `carte/config.ts`** ne doivent importer ni les dictionnaires ni Lit (le chargeur reste léger ; `test/carte-chargeur.test.ts` lit leurs sources en texte pour le vérifier).

- Ils gardent chacun **une petite table** `satisfies Record<CodeLangue, …>`, avec un import de type seulement. L'oubli d'une langue casse donc la compilation.
- La langue vient de `hass.language` quand le chargeur l'a reçu, sinon de `document.documentElement.lang`. Le frontend de HA le pose à la langue de l'utilisateur, dans `_applyTranslations` : `document.querySelector("html")!.setAttribute("lang", hass.language)` (`src/state/translations-mixin.ts` du frontend). À défaut, `navigator.language`.
- **Limite documentée** : le nom de la carte dans le sélecteur de cartes est enregistré dès le chargement du module, avant toute connexion. Il suit donc la langue du profil, pas un réglage forcé.

**Ce que coûte une troisième langue** (à écrire dans `frontend/README.md`) :

- `textes/xx.ts`, puis une entrée dans `DICTIONNAIRES` et dans `LANGUES` ;
- une entrée dans les deux petites tables du chargeur et de `config.ts`, imposée par le typage ;
- côté serveur, `langues/xx.py` et une entrée dans le registre (3.6) ;
- la valeur dans `LANGUES_REGLAGE` (`const.py`), pour que `reglages/modifier` l'accepte.

Aucun composant ne change.

### 3.3 Les chaînes françaises restées hors de `textes.ts`

**Recensement**, par recherche des littéraux accentués et des mots français dans `src/` hors `textes.ts` et `theme*.ts` :

| Fichier | Ce qui reste | Nombre |
|---|---|---|
| `etat/temps.ts` | « aujourd'hui », « demain », « hier », `` `${jour} à ${heure}` `` ; 3 `Intl.DateTimeFormat("fr-FR")` au niveau du module | 4 textes, 3 formats |
| `etat/recurrence.ts` l. 453-454 | `FORMAT_FIN`, `FORMAT_PUCE` en `fr-FR` | 2 formats |
| `etat/modeles.ts` l. 97 | « à » devant l'heure | 1 |
| `composants/kf-carte.ts` l. 150 | « à » devant l'heure | 1 |
| `composants/kf-markdown.ts` l. 39 | `aria-label` « fait » / « à faire » des cases | 2 |
| `carte/config.ts` l. 137, 167, 172, 183, 192 | erreurs de configuration montrées à la place de la carte | 5 (+1 `console.warn`, exempté) |
| `carte/chargeur.ts` l. 29-35 | `TEXTES_CHARGEUR` : nom, description, chargement, échec, recharger | 5 |
| `kf-param-recurrences.ts:439`, `etat/fiche.ts:313`, `etat/parametres.ts:44` | `localeCompare(…, "fr")` | 3 tris |
| `etat/picto.ts` | `Intl.Segmenter("fr")` (graphèmes, sans effet de langue) | 1 |
| `kanban-familial-panel.ts` l. 282 et 301 | `r.message` du serveur (modèles) | 2 (3.7) |
| `api/erreurs.ts` et 5 appelants | message du serveur relayé | 6 (3.8) |
| `donnees/pictos.ts` | 28 `libelle` | 28 |
| `donnees/avatars.ts` | 12 `libelle` (texte alternatif) | 12 |
| `donnees/envies.ts` | 4 `titre` | 4 |
| `donnees/idees.ts` | 8 `mot` | 8 |
| `donnees/icones-mdi.ts` | environ 173 listes de mots-clés français | ~173 |
| `kf-param-recurrences.ts`, `kf-parametres.ts`, `kf-repeter.ts` | `new Error("aperçu indisponible")`, raison interne jamais affichée | 3 (exemptés) |
| `etat/vues-enregistrees.ts`, `socle/kanban-socle.ts` | `console.warn`, `new Error("état absent")` | 3 (exemptés) |

Le test des chaînes résiduelles (CA12) trouvera ce que cette recherche a manqué, notamment les mots sans accent dans les gabarits `html`.

**Le test des chaînes résiduelles** (`test/textes-residuels.test.ts`) :

- **Lecture** des sources par `import.meta.glob("../src/**/*.ts", { query: "?raw", import: "default", eager: true })` (Vite, « Glob Import », requêtes personnalisées), hors `src/textes/**` et `src/theme*.ts` (CSS).
- **Retrait des commentaires** (`/* … */`, `// …`), puis extraction :
  - des littéraux `"…"`, `'…'` et des morceaux de gabarits `` `…` `` hors `${…}` ;
  - des textes entre balises dans les gabarits `html`.
- **Signalement** d'un littéral s'il contient :
  - une lettre accentuée française (`[àâäçéèêëîïôöùûüÿœæ]`) ;
  - ou un mot isolé d'une liste courte (`le, la, les, des, du, une, pour, avec, sans, dans, est, sont, pas, à, au, aux, ou, ce, cette, mes, tes, ses, votre, vos, fait, faire, ticket, tâche`), avec des frontières de mot. `\b` traite `_` comme une lettre, donc `un_enfant` ou `a_faire` ne déclenchent rien ; les classes CSS à tiret comme `en-retard` ne contiennent aucun mot de la liste.
- **Exemptions**, écrites dans le test avec leur raison :
  - les arguments de `console.*(` ;
  - les `new Error(` dont le message n'est jamais affiché (liste nommée : les trois « aperçu indisponible », « état absent ») ;
  - `donnees/icones-mdi.ts` : les noms `mdi:` seulement, les mots-clés partant au dictionnaire ;
  - une liste `fichier → extrait` pour les vrais faux positifs, vide au départ si possible.
- **Auto-test** de l'heuristique : elle trouve `"Bonjour à tous"`, `` html`<span>Paramètres</span>` `` et `"fait"`, et ignore `class="en-retard"`, `"a_faire"`, `"un_enfant"` et `"mdi:broom"`.
- **Un second test** (`CA13`) refuse `=== "fr"`, `=== "en"`, `"fr-FR"` et `"en-GB"` dans `src/` hors de `src/i18n/`, `src/textes/`, `carte/chargeur.ts` et `carte/config.ts` : c'est la garantie « pas de `if (fr)` dispersés ».

### 3.4 Les données livrées

- **`donnees/*.ts` gardent les emojis et les identifiants**. Les tests Python les lisent en texte :
  - `test_models_p1d.py` extrait les `emoji: "…"` des pictos et en attend 28 ;
  - `test_pictos_p3b.py` extrait les `picto: "…"` des idées.
- **Les textes passent au dictionnaire**, dans une section `donnees` :
  - `donnees.pictos: Record<IdPicto, string>` ;
  - `donnees.avatars: Record<IdAvatar, string>` ;
  - `donnees.envies: Record<IdEnvie, string>` ;
  - `donnees.idees: Record<IdIdee, string>` ;
  - `donnees.motsIcones: Record<NomMdi, string>`.
- Les clés sont typées par les identifiants des fichiers `donnees/`. Il faut donc donner un `id` stable aux envies et aux idées qui n'en ont pas, sans toucher aux emojis.
- **La recherche d'icônes** cherche dans le nom `mdi:` et les mots-clés **de la langue courante**. « dishes » trouve l'icône de la vaisselle en anglais ; « vaisselle » la trouve en français. La recherche de pictos fait de même sur leurs libellés.
- **Les titres des envies et idées proposées** deviennent, une fois envoyés, des données de la famille, dans la langue de l'écran qui les a envoyés. Une idée proposée sur une tablette en anglais reste « Pancakes » pour un parent en français : c'est la règle « les données ne se traduisent pas ».

### 3.5 Le stockage : migration explicite 1.9 → 1.10

**Décision : une migration explicite**, `_migrer_1_10` (`reglages.setdefault("langue", "auto")`), avec `STORAGE_MINOR_VERSION = 10`. Trois raisons :

1. **Le précédent du projet.** Chaque réglage ajouté a eu son étape : `notifier_*` en 1.5, `etoiles_actives` et `prix_envie` en 1.7. Le fichier dit toujours quels champs il porte.
2. **Le retour arrière.**
   - La 1.2.0 lit un fichier 1.10 comme une mineure plus récente (`Reglages.from_dict` ignore les clés inconnues, `models.py` l. 1410). Elle le réécrit en 1.9 et perd `langue`.
   - Au retour en 1.3.0, l'étape rejouée remet `auto`. C'est la règle « idempotente » du contrat. Le CHANGELOG le dit : le réglage forcé est perdu, il faut le refaire.
3. **Le coût est nul** (une ligne et deux tests), et `_charger` réécrit de toute façon un état auquel manque une clé de `REGLAGES_PAR_DEFAUT` (`manager.py` l. 515-519).

**Lecture tolérante, écriture contrôlée.**

- **Lecture** (`Reglages.from_dict`) :
  - absent → `auto` ;
  - un texte `auto`, ou un code de 2 à 3 lettres minuscules (`^[a-z]{2,3}$`), est gardé tel quel, même inconnu de cette version : le retour arrière depuis une version future à trois langues ne casse rien, et la résolution le traite comme `auto` ;
  - autre chose (pas un texte, texte mal formé) → refus comme pour les autres champs (`_booleen`, `_entier`).
- **Écriture** : `reglages/modifier` n'accepte que `vol.In(LANGUES_REGLAGE)`, avec `LANGUES_REGLAGE = ("auto", "fr", "en")` dans `const.py`.

**Protocole et API.** Le protocole reste 1 et l'API garde ses 43 commandes : un champ facultatif de plus dans `reglages` et dans le schéma de `reglages/modifier` est compatible. Les droits sont ceux de la commande : `verifier_administration(acteur)` refuse le lecteur, l'inconnu, l'écran partagé et tout acteur sans `administration`, donc un enfant.

### 3.6 Les textes du serveur : des modules Python plutôt que `translations/`

**Décision : un paquet `langues/`** dans l'intégration :

- `langues/__init__.py` :
  - le contrat `TextesServeur` (une `Protocol`) ;
  - le registre `TEXTES: dict[str, TextesServeur]` ;
  - `langue_serveur(reglage: str, langue_systeme: str | None) -> str` ;
  - `textes_pour(code) -> TextesServeur`.
- `langues/fr.py` et `langues/en.py` : une classe chacun, mêmes méthodes.

`langue_serveur` suit la même règle que le panneau :

- un code connu du registre l'emporte ;
- sinon, la sous-étiquette primaire de `hass.config.language` si elle est connue ;
- sinon `en`.

`hass.config.language` vaut `en` par défaut (`core_config.py` l. 568 du venv de référence) ; c'est aussi sa valeur dans les tests.

**Pourquoi pas `translations/*.json` et `async_get_translations`**, pourtant le mécanisme officiel :

- **Pas de catégorie libre.** Les catégories documentées sont `title`, `common`, `config`, `options`, `config_subentries`, `selector`, `entity`, `entity_component`, `device`, `exceptions`, `issues`, `services`, `triggers`, `conditions`, `device_automation`, `system_health`, `application_credentials` et `preview_features`. hassfest valide les fichiers et « gagne » en cas de doute. Il faudrait loger les notifications dans `exceptions` ou `selector`, ce qui est un détournement.
- **Seulement des paramètres nommés** : pas de pluriel, pas d'énumération, pas de date, alors que les notifications en ont besoin (« +1 étoile chacun », « A, B et C », « jeu. 3 déc. »).
- **`async_get_translations(hass, language, category, integrations)` est une coroutine** (`helpers/translation.py` l. 377), alors que la diffusion calcule les envois dans un rappel synchrone (`diffusion._sur_publication`, « jamais dans le rappel synchrone de la publication »). Il faudrait un cache préchargé et rafraîchi à chaque changement de langue, donc plus de code que les deux modules.
- **Le précédent du projet** : `config_flow.py` choisit déjà ses libellés dans le code selon `hass.config.language`.

**Branchement.**

- `notifications.envois_de(manager, publication, textes=None)` : sans `textes`, il les calcule depuis `manager.hass.config.language` et `manager.reglages().langue`. La fonction reste pure pour les tests, qui peuvent passer `textes` directement.
- La logique (quel cas, quels destinataires) reste dans `notifications.py`. Seules les phrases passent dans `langues/`.
- `date_courte` devient une méthode des textes : « jeu. 3 déc. » ; « Thu 3 Dec ».
- `enumerer`, `couper` (sans texte) et les guillemets suivent la langue : « … » en français ; “…” en anglais, comme dans `en.json`.
- `async_tester` envoie titre et message de test dans la langue du serveur.
- `modeles.message_application` et `message_annulation` reçoivent les textes. Le gestionnaire les calcule une fois par application, pour la réponse de l'action `appliquer_modele` et de `modele/appliquer` (la réponse WebSocket garde son `message`, que le panneau n'affiche plus : 3.7).
- La phrase « Les messages sont en français, quelle que soit la langue de HA » disparaît de `notifications.py` et des guides.

### 3.7 Les messages des modèles : recomposés par le panneau

Le panneau affiche aujourd'hui tel quel le `message` de `modele/appliquer` et `modele/annuler` (`kanban-familial-panel.ts` l. 281-286 et 301). En `auto`, le serveur ne connaît pas la langue du profil : un parent en anglais sur une maison en français lirait du français.

**Décision.**

- Le panneau compose le message lui-même, par une fonction pure `messageApplication(modele, resultat, etat)` dans `etat/modeles.ts`. Il dispose de tout le nécessaire :
  - le modèle (`pour`, `nom`, `groupe`) est dans l'état ;
  - les créés se lisent sur `r.tickets` (assignés, ou groupe) ;
  - les sautés sont dans `r.membres_sautes` ;
  - les prénoms et le nom du groupe sont dans l'état.
- `messageAnnulation(r.archives.length, r.gardes.length)` fait de même.
- Les phrases sont dans le dictionnaire, avec **en français exactement les textes de `modeles.py`** (« « Ranger son linge » créé pour Léa. Tom a déjà le sien. », « Rien de créé : le groupe Enfants l'a déjà. », « Annulé, sauf 1 ticket déjà modifié. »).
- Un test compare la fonction française du panneau aux cas de `test_modeles_calcul.py`.
- Le protocole ne change pas : le champ `message` reste dans les réponses.

### 3.8 Les erreurs du serveur : repli en anglais

Environ 230 `raise` du serveur portent un message français (`droits.py` 64, `manager.py` 78, `models.py` 57, `websocket.py` 13, `services.py` 11…). Le panneau en montre certains tels quels : `traduireErreur` pour `unauthorized`, `invalid_format`, `limite_en_cours`, `conflict`, `not_found`, et cinq appelants de `messageServeur` (fiche, récurrence, Paramètres, modèles). Les traduire tous doublerait le lot, et le panneau valide déjà presque tout avant d'envoyer : ces refus sont rares en pratique.

**Repli retenu (question Q1).**

- Une seule règle, dans `api/erreurs.ts` : `LANGUE_MESSAGES_SERVEUR: CodeLangue = "fr"`.
- Une nouvelle fonction `texteServeur(erreur)` :
  - renvoie le message du serveur si `langueCourante() === LANGUE_MESSAGES_SERVEUR` ;
  - sinon, un texte du dictionnaire choisi par le code (`erreurs.serveur.unauthorized` : « You're not allowed to do this. », `invalid_format` : « Some fields aren't valid. », `conflict`, `not_found`…).
- `traduireErreur` et les cinq appelants passent par elle.
- Les champs fautifs (`champs`) restent surlignés dans les formulaires dans les deux langues.
- Le panneau reconstruit lui-même les refus qu'il sait expliquer :
  - `limite_en_cours`, avec la limite tirée des réglages ;
  - `etoiles_insuffisantes`, avec `manque` ;
  - `version_conflict`, `not_loaded` et la connexion perdue, déjà locaux.

Le jour où le serveur saura parler anglais, il suffira de changer cette règle : un lot ultérieur pourra envoyer un `code_message` et des paramètres.

### 3.9 Le choix « Langue » dans les Paramètres

Conforme à `Parametres.dc.html` et `ParametresEN.dc.html` :

- **Place** : en tête de la section Options (`kf-param-options.ts`), avant les interrupteurs.
- **Structure** : un titre « Langue » / « Language », puis un `role="radiogroup"` relié au titre par `aria-labelledby`. Il contient trois `<button role="radio" aria-checked>` :
  - « Comme Home Assistant » / « Same as Home Assistant », dans la langue de l'interface ;
  - « Français », avec `lang="fr"` ;
  - « English », avec `lang="en"`.
- **Clavier** (motif « Radio Group » de l'APG du W3C) :
  - un seul bouton dans l'ordre de tabulation (`tabindex` itinérant) ;
  - les flèches déplacent et choisissent ;
  - Espace et Entrée choisissent.
- **Effet** : un choix envoie `reglages/modifier { langue }` par le `_reglage` existant. La valeur affichée vient toujours de l'état, comme les autres options. L'écran bascule à la réception du changement.
- **Aide sous le groupe**, dans la langue de l'interface :
  - `auto` : « Panneau, carte murale et notifications. Chaque compte suit la langue de son profil Home Assistant (ici : français). » / « Panel, wall card and notifications. Each account follows the language of its Home Assistant profile (here: English). »
    - « ici » est le nom, dans la langue affichée, de la langue résolue du profil : la section `langues.noms: Record<CodeLangue, string>` de chaque dictionnaire (« français », « anglais » ; « French », « English »).
    - Repli de Q3 : on ajoute « Les notifications suivent la langue du système Home Assistant (ici : …). », d'après `hass.config.language`. `HassConfig.language` existe dans `home-assistant-js-websocket` (`lib/types.ts`).
  - `fr` ou `en` : « Panneau, carte murale et notifications, en français pour toute la famille, quel que soit le profil. » / « Panel, wall card and notifications, in English for the whole family, whatever the profile. »
- **Qui le voit** : les Paramètres ne s'ouvrent qu'aux parents, et le serveur refuse les autres (3.5).

### 3.10 Dates, heures, tris

- **`etat/temps.ts`** : des formats `Intl.DateTimeFormat` mis en cache par locale (`Map<string, Intl.DateTimeFormat>`), créés à la demande avec `localeCourante()`.
  - « 15 déc. » / « 15 Dec » ;
  - « samedi » / « Saturday » ;
  - « 15 décembre 2026 » / « 15 December 2026 ».
- Les jours relatifs et « à 18:00 » / « at 18:00 » passent dans le dictionnaire : `temps.aujourdhui`, `demain`, `hier`, `aHeure(jour, heure)`.
- **L'heure reste `HH:MM` sur 24 h** dans les deux langues (`en-GB`).
- **`etat/recurrence.ts`** : même cache pour `FORMAT_FIN` et `FORMAT_PUCE`.
- **Les tris** `localeCompare(a, b, "fr")` deviennent `localeCompare(a, b, localeCourante())`. `Intl.Segmenter` reçoit aussi `langueCourante()`, sans effet sur les graphèmes, pour l'uniformité.

### 3.11 La démonstration et les captures

- **`demo/demo.ts` lit deux nouveaux paramètres :**
  - `?langue=fr|en|de` : `hass.language` et `hass.config.language` de la démo, défaut `fr`, comme aujourd'hui ;
  - `?reglage-langue=auto|fr|en` : `REGLAGES_DEMO.langue`, défaut `auto`.
  - Mêmes paramètres pour `tableau-de-bord.ts`.
- **Avec `langue=en`, la démo charge un jeu de données anglais**, tiré des maquettes EN :
  - projets Daily, Home, Holidays, School ;
  - groupes Parents, Kids, Everyone ;
  - titres des tickets des maquettes ;
  - mêmes prénoms Claire, Marc, Léa, Tom, Inès.
- Les prénoms d'exemple restent autorisés dans `frontend/demo/` seulement (`test_donnees_neutres.py`).

---

## 4. Détail par module

### 4.1 Intégration (Python)

| Fichier | Changement |
|---|---|
| `const.py` | `STORAGE_MINOR_VERSION = 10` (historique : « 1.10 (lot P3-f) : réglage langue ») ; `REGLAGES_PAR_DEFAUT["langue"] = "auto"` ; `LANGUES_REGLAGE = ("auto", "fr", "en")` ; `RE_CODE_LANGUE` |
| `storage.py` | `_migrer_1_10`, ajouté à `MIGRATIONS` sous `(1, 10)` |
| `models.py` | `Reglages.langue: str` ; `_langue(valeur)` (3.5) ; `as_dict` l'écrit |
| `manager.py` | rien de spécial pour `async_modifier_reglages` (`_CHAMPS_REGLAGES` dérive de `REGLAGES_PAR_DEFAUT`) ; `async_appliquer_modele` passe `textes_pour(langue_serveur(...))` à `message_application` |
| `websocket.py` | `reglages/modifier` : `vol.Optional("langue"): vol.In(LANGUES_REGLAGE)`, ajouté à `au_moins_un` ; `modele/annuler` passe les textes à `message_annulation` ; `notifications/tester` inchangé (c'est `async_tester` qui choisit) |
| `langues/__init__.py`, `langues/fr.py`, `langues/en.py` | nouveaux (3.6) ; `fr.py` reprend mot pour mot les textes actuels |
| `notifications.py` | les phrases passent par `TextesServeur` ; docstring corrigée ; `TITRE_TEST`, `MESSAGE_TEST`, `_TITRES`, `_JOURS_ABREGES`, `_MOIS_ABREGES` partent dans `langues/fr.py` |
| `modeles.py` | `joindre`, `message_application`, `message_annulation` reçoivent `textes: TextesServeur` |
| `diffusion.py` | inchangé (`envois_de` calcule ses textes) |
| `manifest.json` | `"version": "1.3.0"` |
| `outils/paquet.py` | rien : `rglob` prend les `.py` du sous-dossier `langues/` ; vérifier que le zip contient `langues/fr.py` (CA20) |

### 4.2 Panneau (TypeScript)

| Fichier | Changement |
|---|---|
| `textes/fr.ts` | nouveau : l'actuel `textes.ts`, plus les sections `temps`, `donnees`, `langues`, `erreurs.serveur`, `modeles.message*`, `markdown`, `carte.aHeure` |
| `textes/en.ts` | nouveau : la traduction (`satisfies Textes`) |
| `textes/types.ts` | `Elargir`, `Textes` |
| `textes.ts` | liaison vivante `export let textes` (3.2) |
| `i18n/langue.ts` | nouveau (3.2) |
| `composants/element-leger.ts` | abonnement à `ecouterLangue` |
| `socle/kanban-socle.ts` | interface `Hass` : `language?`, `config?: { language?: string }` ; `_appliquerLangue()` dans `set hass` et `_majEtat` ; abonnement ; attribut `lang` |
| `carte/kf-editeur-carte.ts` | suppression de `const T` ; résolution de la langue ; abonnement |
| `carte/chargeur.ts` | `TEXTES_CHARGEUR: Record<CodeLangue, …>`, langue lue à l'usage |
| `carte/config.ts` | erreurs par langue (table locale) ; `erreur(…)` choisit à l'appel |
| `api/types.ts` | `Reglages.langue?: string` |
| `api/erreurs.ts` | `LANGUE_MESSAGES_SERVEUR`, `texteServeur` (3.8) |
| `etat/temps.ts`, `etat/recurrence.ts` | formats par locale, textes au dictionnaire (3.10) |
| `etat/modeles.ts` | `messageApplication`, `messageAnnulation` ; « à » → `textes.carte.aHeure` |
| `etat/fiche.ts`, `etat/parametres.ts`, `kf-param-recurrences.ts`, `etat/picto.ts` | locale courante |
| `composants/kf-carte.ts`, `kf-markdown.ts` | textes au dictionnaire |
| `composants/kf-param-options.ts` | choix « Langue » (3.9) |
| `kanban-familial-panel.ts` | messages des modèles recomposés (3.7) |
| `donnees/*.ts` | identifiants et emojis seulement ; libellés au dictionnaire ; `chercherIcones` sur les mots de la langue courante |
| `demo/demo.ts`, `demo/tableau-de-bord.ts`, `demo/donnees-demo.ts` (+ `donnees-demo-en.ts`) | paramètres `langue` et `reglage-langue`, jeu anglais (3.11) |
| `package.json`, `package-lock.json` | `1.3.0` |
| bundle `custom_components/kanban_familial/frontend/kanban-familial-panel.js` et `kanban-familial-carte.js` | reconstruits |

---

## 5. Critères d'acceptation

**Stockage, API et droits**

- **CA1 : le réglage.**
  - `REGLAGES_PAR_DEFAUT["langue"] == "auto"` ; `Reglages.from_dict({})` donne `langue == "auto"`, que `as_dict` écrit.
  - `"fr"`, `"en"` et `"de"` (code bien formé, inconnu) sont lus tels quels.
  - `3`, `""` et `"Français"` sont refusés comme les autres champs invalides.
- **CA2 : Store 1.10.**
  - Un fichier 1.9 sans `langue` passe en 1.10 avec `langue: "auto"`. L'étape est idempotente : un `langue: "en"` déjà présent est gardé.
  - Un fichier 1.1 passe en 1.10 par toutes les étapes ; une mineure 1.11 est acceptée telle quelle ; le premier démarrage écrit en 1.10.
- **CA3 : `reglages/modifier`.**
  - `{langue: "en"}` seul est accepté (`au_moins_un`), enregistré, et publié aux abonnés (changement `reglages`).
  - L'instantané `tableau` porte `reglages.langue`.
  - `"de"`, `"EN"`, `""` et `null` sont refusés (`invalid_format`, champ `langue`), sans rien changer.
- **CA4 : droits.**
  - Un parent et un administrateur HA non lié changent la langue.
  - Un enfant lié, l'écran partagé (tablette) et un compte en lecture reçoivent `unauthorized`, et le réglage ne change pas.
- **CA5 : compatibilité.** Protocole 1, 43 commandes (`test_matrice_commandes.py` inchangé, sauf le schéma de `reglages/modifier`).

**La langue du panneau, de la carte et de l'éditeur**

- **CA6 : résolution.** `resoudreLangue(reglage, langueHA)` :

  | Réglage | `hass.language` | Langue résolue |
  |---|---|---|
  | `auto` | `fr` | `fr` |
  | `auto` | `fr-CA` | `fr` |
  | `auto` | `en` | `en` |
  | `auto` | `en-GB` | `en` |
  | `auto` | `de` | `en` |
  | `auto` | `zh-Hans` | `en` |
  | `auto` | absent | `fr` |
  | absent | `en` | `en` |
  | `de` (inconnu) | `fr` | `fr` |
  | `fr` | `en` | `fr` |
  | `en` | `fr` | `en` |

- **CA7 : le panneau en direct.**
  - Panneau monté avec `hass.language = "en"` et le réglage `auto` : le texte visible est anglais (« New task », les cinq colonnes Ideas, To do, In progress, Waiting, Done, « Family Kanban ») et l'hôte porte `lang="en"`.
  - Un changement `reglages` reçu par l'abonnement (`langue: "fr"`) fait basculer **sans rechargement** toutes les zones : en-tête, colonnes, cartes, fiche ouverte, dialogue ouvert, message affiché. `lang` devient `fr`.
  - En `auto`, un nouvel objet `hass` avec `language = "fr"` fait basculer.
  - En `en` forcé, il ne change rien.
- **CA8 : la carte murale et son éditeur.**
  - La carte suit les mêmes règles (mode enfants compris : « Who are you? », « My ideas », « Doing it », « Paused », « All done! »).
  - L'éditeur s'affiche dans la langue résolue à partir de `reglages.langue` (instantané `tableau`), sinon de `hass.language`, et bascule quand la langue change. `kf-editeur-carte.ts` n'a plus de `const T` au niveau du module.
- **CA9 : le chargeur.**
  - Avec `document.documentElement.lang = "en"`, la carte s'enregistre dans `window.customCards` sous « Family Kanban » avec une description anglaise.
  - Le chargement, l'échec, « Reload » et les erreurs de configuration (`carte/config.ts`) sont en anglais quand `hass.language` vaut `en`.
  - Le chargeur n'importe toujours ni `textes` ni `lit` (`carte-chargeur.test.ts`).
- **CA10 : le choix « Langue ».**
  - En tête de Paramètres › Options :
    - un `radiogroup` nommé « Langue » / « Language », avec trois `radio` dans l'ordre des maquettes ;
    - « Français » avec `lang="fr"`, « English » avec `lang="en"` ;
    - `aria-checked` suit le réglage, et l'aide change selon le choix (textes de 3.9).
  - Un clic sur « English » envoie `reglages/modifier {langue: "en"}`. Les flèches déplacent le choix et un seul bouton est tabulable.
  - L'aide en `auto` nomme la langue du profil (« ici : français » ; « here: English »).

**Les textes**

- **CA11 : deux dictionnaires jumeaux.**
  - `en` et `fr` ont exactement les mêmes clés, à toute profondeur ; chaque feuille a le même type, et les fonctions le même nombre de paramètres.
  - Chaque fonction, appelée avec des valeurs types (0, 1, 2, 5 ; « Inès » ; un titre ; une date), renvoie un texte non vide dans les deux langues.
  - Aucune valeur anglaise n'est vide, ni égale à la valeur française. Liste d'exceptions justifiée : « Kanban », « OK », les noms de langues, les symboles comme `${n} ★`.
  - Aucune valeur anglaise ne contient de lettre accentuée française ni de mot de la liste de 3.3. Exceptions : « Français » (nom de langue) et les prénoms passés en paramètre.
- **CA12 : pas de reste.** Le test de 3.3 ne trouve aucune chaîne française visible hors de `src/textes/` ; ses exemptions sont listées et justifiées ; son auto-test passe.
- **CA13 : pas de `if (fr)`.** Aucune comparaison à `"fr"`, `"en"` ni locale écrite en dur hors de `src/i18n/`, `src/textes/`, `carte/chargeur.ts` et `carte/config.ts`.
- **CA14 : les données.**
  - Les pictos, avatars, envies et idées proposées s'affichent dans la langue courante.
  - En anglais, la recherche d'icônes trouve l'icône de la vaisselle avec « dishes », et la recherche de pictos le picto des dents avec « teeth ». En français, « vaisselle » et « dents » marchent toujours.
  - Emojis et identifiants inchangés ; les tests Python des pictos (28) et des idées passent sans modification.
- **CA15 : dates, nombres, pluriels.** À horloge figée :
  - en anglais :
    - « 15 Dec », « Saturday », « today », « tomorrow », « yesterday », « tomorrow at 18:00 » ;
    - « 1 star », « 2 stars », « 0 stars » ;
    - « in 1 day », « in 2 days », « Every day », « Every 2 days », « the 1st », « the 2nd », « the 3rd », « the 22nd », « the last day » ;
    - « Inès's stars », « Léa's idea » ;
  - en français, les sorties actuelles sont inchangées (« 15 déc. », « 0 étoile », « 2 étoiles », « le 1er », « les étoiles d'Inès ») ;
  - les tris des membres et des projets suivent la locale courante.

**Les textes du serveur**

- **CA16 : messages des modèles.**
  - Après « Modèles » puis un modèle, le message affiché est celui de `messageApplication` dans la langue de l'écran : « “Tidy away laundry” added for Léa. Tom already has one. » ; « Nothing created: the Kids group already has one. ». (Choix fait en cours de lot : forme non genrée « already has one » plutôt que « already has his », et « Nothing created: » comme dans le code.)
  - En français, il est identique, caractère pour caractère, à celui de `modeles.message_application` pour les mêmes cas.
  - « Annuler » suit la même règle (« Undone. », « Undone, except 1 task already changed. »).
- **CA17 : erreurs.**
  - En français, rien ne change : le message du serveur est affiché.
  - En anglais, un refus `unauthorized`, `invalid_format`, `conflict` ou `not_found` affiche un texte anglais du dictionnaire, jamais le message français, et les champs fautifs restent surlignés.
  - `limite_en_cours` et `etoiles_insuffisantes` donnent la phrase anglaise reconstruite (« Finish a task first », « 2 more stars needed »).
- **CA18 : notifications.**
  - `auto` et `hass.config.language = "fr"` : les titres et messages actuels, mot pour mot.
  - `auto` avec `"en"` ou `"de"` : la version anglaise de chaque type :
    - « Kanban · New task » : « Claire gives you “…” (Home). » / « An automation gives you … » ;
    - « Kanban · Task up for grabs » ;
    - « Kanban · Your turn », avec « for Thu 3 Dec » ;
    - « Kanban · Task done », avec « (+1 star) » et « (+1 star each) » ;
    - « Kanban · Idea to approve » ;
    - « Kanban · Wish to approve », avec « 5 stars set aside » ;
    - « Kanban · Follow-up ».
  - `fr` ou `en` forcé l'emporte sur `hass.config.language`. La notification de test suit la même règle.
- **CA19 : action `appliquer_modele`.** Son `message` suit la langue du serveur (règle de CA18) ; en `fr`, il est inchangé.

**Version, documentation, captures, qualité**

- **CA20 : version 1.3.0.**
  - Le manifeste, la vitrine `custom_components/kanban_familial/manifest.json`, `package.json` et `package-lock.json` valent 1.3.0.
  - `CHANGELOG.md` a une section `[1.3.0] - <date de la PR>` (Nouveautés, Changements, À savoir : stockage 1.10, retour arrière), lue par `paquet.notes("1.3.0", exiger_date=True)`.
  - Le zip contient `langues/`.
  - Tests de version et de stockage mis à jour.
- **CA21 : documentation.**
  - Plus aucune affirmation « en français seulement » : `README.md` l. 3, `user-guide.md` l. 7, 40 et 615, `guide-utilisateur.md` l. 38 et 612-613, `notifications.py`, `developpement/README.md` l. 291 et 308.
  - Les deux guides expliquent le réglage (section 3.6, Les options) et corrigent la FAQ.
  - Le user-guide cite les libellés anglais de l'interface (glossaire) ; son exemple de `message` (l. 451) n'est plus dit « in French ».
  - `test_guides.py` passe : même plan, mêmes images.
  - Un test refuse les phrases interdites dans `README.md`, `docs/guide/*.md` et `custom_components/**/*.py`.
- **CA22 : captures.** Au moins 5 PNG anglais dans `developpement/frontend/captures/P3-f/` (vue globale, fiche, Paramètres avec le choix « Language », mode enfants, téléphone), relus contre les maquettes EN, avec seulement des prénoms d'exemple. Les écarts sont listés dans la PR.
- **CA23 : qualité.**
  - ruff, mypy (si configuré), ESLint, `tsc`, Vitest, pytest et hassfest sont verts.
  - La couverture reste au-dessus des seuils : Python 97 % ; panneau 94 % des lignes, 86 % des branches, 91 % des fonctions et des instructions.
  - Le bundle commité est à jour.
  - Les tests de bout en bout existants passent sans changement. Un scénario nouveau, `e2e/tests/langue.spec.ts`, passe en CI : un parent choisit « English », l'en-tête montre « New task », puis il revient à « Comme Home Assistant » et l'en-tête montre de nouveau « Nouveau ticket ».

---

## 6. Plan technique

### 6.1 Ordre de réalisation

Chaque étape laisse la suite de tests verte.

1. **Serveur, stockage et API** : `const.py`, `models.py`, `storage.py`, `websocket.py`, avec leurs tests (CA1 à CA5).
2. **Serveur, textes** :
   - `langues/` (fr d'abord, reprise exacte) ;
   - branchement de `notifications.py`, `modeles.py` et du gestionnaire ;
   - fixture `langue_fr` pour les tests existants (6.3) ;
   - puis `langues/en.py` et ses tests (CA18, CA19).
3. **Panneau, infrastructure** :
   - `textes/fr.ts` (déplacement sans changement de valeur), `textes/types.ts`, `i18n/langue.ts`, liaison vivante dans `textes.ts` ;
   - abonnement dans `ElementLeger`, le socle et l'éditeur ;
   - outils de test (`language: "fr"`, remise à `fr` après chaque test, 6.3).
   - Tous les tests existants doivent passer à ce stade, sans autre changement.
4. **Panneau, restes** : 3.3 et 3.10 (temps, récurrence, tris, carte, markdown, `donnees/`, chargeur, config), avec le test des chaînes résiduelles (CA12, CA13).
5. **Panneau, comportements** : résolution dans le socle et l'éditeur (CA6 à CA9), choix « Langue » (CA10), messages des modèles (CA16), erreurs (CA17).
6. **`textes/en.ts`** : le gros morceau (environ 1 100 lignes). On suit le glossaire puis les maquettes EN, écran par écran, avec le test des dictionnaires jumeaux (CA11, CA14, CA15).
7. **Démonstration anglaise** (3.11), captures (CA22).
8. **Bout en bout** : `langue.spec.ts` (CA23).
9. **Version, CHANGELOG, guides, README**, bundle reconstruit (CA20, CA21) ; dernière passe de couverture.

### 6.2 Esquisses

**Migration** (`storage.py`) :

```python
def _migrer_1_10(donnees: dict[str, Any]) -> dict[str, Any]:
    """1.9 -> 1.10 (lot P3-f) : réglage langue, « Comme Home Assistant »."""
    reglages = donnees.setdefault("reglages", {})
    if isinstance(reglages, dict):
        reglages.setdefault("langue", "auto")
    return donnees
```

(À aligner sur la forme exacte des étapes 1.5 et 1.7, qui traitent déjà un `reglages` absent ou mal formé.)

**Lecture** (`models.py`) :

```python
def _langue(valeur: Any) -> str:
    if isinstance(valeur, str) and (valeur == "auto" or RE_CODE_LANGUE.fullmatch(valeur)):
        return valeur
    raise ErreurValidation(...)  # même exception et même forme que _booleen et _entier
```

**Textes du serveur** (`langues/__init__.py`) :

```python
class TextesServeur(Protocol):
    code: str
    titre_test: str
    message_test: str
    def titre(self, cle: str) -> str: ...            # "assignation", "groupe", "tour", ...
    def citer(self, titre: str) -> str: ...          # « x » / “x”
    def enumerer(self, noms: Sequence[str]) -> str: ...
    def date_courte(self, jour: date) -> str: ...
    def assignation(self, sujet: str, auteur: str | None, systeme: bool) -> str: ...
    def tour(self, sujet: str, jour: date | None) -> str: ...
    def groupe(self, sujet: str, groupe: str) -> str: ...
    def fait(self, noms: Sequence[str], titre: str, gagnants: Sequence[str]) -> str: ...
    def idee(self, titre: str, auteur: str | None) -> str: ...
    def envie(self, titre: str, prix: int, enfant: str | None) -> str: ...
    def relance(self, titre: str, motif: str | None) -> str: ...
    def application(self, *, nom: str, pour: PourModele, crees: Sequence[str],
                    sautes: Sequence[str], groupe: str | None, groupe_cree: bool) -> str: ...
    def annulation(self, archives: int, gardes: int) -> str: ...

TEXTES: Final[dict[str, TextesServeur]] = {"fr": TextesFr(), "en": TextesEn()}

def langue_serveur(reglage: str, langue_systeme: str | None) -> str:
    if reglage in TEXTES:
        return reglage
    primaire = (langue_systeme or "").lower().replace("_", "-").split("-")[0]
    return primaire if primaire in TEXTES else "en"
```

Le développeur affine les signatures. `_message_fait` garde le calcul de « tous les gagnants, un seul, certains » et passe le résultat à `fait`.

**Socle** :

```ts
set hass(hass) {
  const avant = this._hass?.language;
  this._hass = hass;
  if (hass?.language !== avant) this._appliquerLangue();
  // ... relance du client inchangée
}
protected _majEtat(etat) {
  const avant = this._etat?.reglages.langue;
  // ... inchangé
  if (etat.reglages.langue !== avant) this._appliquerLangue();
}
private _appliquerLangue(): void {
  const code = resoudreLangue(this._etat?.reglages.langue, this._hass?.language);
  this.lang = code;
  definirLangue(code);
}
```

**`ElementLeger`** :

```ts
private _arreterLangue?: () => void;
override connectedCallback() { super.connectedCallback(); this._arreterLangue = ecouterLangue(() => this.requestUpdate()); }
override disconnectedCallback() { super.disconnectedCallback(); this._arreterLangue?.(); this._arreterLangue = undefined; }
```

### 6.3 Points d'attention pour le développeur

- **Tests du panneau.**
  - `test/outils/monter.ts` et `monter-carte.ts` posent `hass = { connection }` sans `language`. Ajouter `language: options.langue ?? "fr"`.
  - Ajouter `setupFiles` dans `vite.config.ts` (un fichier `test/outils/installation.ts`) qui remet `definirLangue("fr")` après chaque test. Sans cela, un test anglais déteint sur les suivants (état global, 3.2).
  - Les 14 autres `hass = {…}` des tests restent valides grâce au repli « absent → fr ».
- **Tests Python.** `hass.config.language` vaut `en` dans `pytest-homeassistant-custom-component`. Les 8 fichiers qui citent des textes de notification ou de modèle passeraient en anglais :
  - `test_notifications.py`, `test_notifications_destinataires.py`, `test_notifications_p3b.py` ;
  - `test_modeles_calcul.py`, `test_modeles_manager.py`, `test_modeles_websocket.py` ;
  - `test_recurrence_p2.py`, `test_services_modele.py`.

  Ajouter dans `conftest.py` une fixture **non automatique** `langue_fr` (`hass.config.language = "fr"`), utilisée par ces fichiers (`pytestmark = pytest.mark.usefixtures("langue_fr")`). Les fonctions pures reçoivent `TEXTES["fr"]` explicitement. Les nouveaux tests anglais vont dans des fichiers à part.
- **Phrases composées.** Repérer en revue les gabarits qui collent deux textes avec un mot ou une ponctuation à eux (`${a} · ${b}` reste neutre, `${a} de ${b}` ne l'est pas). En faire des fonctions du dictionnaire.
- **Typographie.**
  - Le français garde ses espaces insécables et guillemets actuels.
  - L'anglais n'a pas d'espace avant `:` `?` `!`.
  - **Apostrophe droite `'`** dans les deux langues, comme le code actuel ; les maquettes emploient `’` (section 11).
- **`Intl` en jsdom** : Node embarque l'ICU complet, donc `en-GB` est disponible. Les tests de dates fixent l'horloge (`vi.setSystemTime`) et le fuseau, comme les tests existants.
- **Le bundle grossit** d'environ le poids d'un dictionnaire (de l'ordre de 50 à 70 Ko non compressés). Le mesurer et le noter dans la PR. Pas de chargement paresseux possible avec `codeSplitting: false`, et ce n'est pas utile.
- **`test_donnees_neutres.py`** analyse aussi `custom_components/**/*.py` : les exemples de `langues/en.py` (docstrings) utilisent Parent A ou Enfant 1.
- **`d24`** (documentation) peut avancer dans une autre session : rebaser avant la PR, garder ses changements dans `docs/`, ne pas refaire ses captures.

---

## 7. Tests attendus

### 7.1 Tests Python

| Fichier | Tests | CA |
|---|---|---|
| `tests/test_storage_p3f.py` (nouveau) | 1.9 → 1.10 (`langue: auto`) ; idempotence (`en` gardé) ; 1.1 → 1.10 ; 1.11 acceptée ; premier démarrage en 1.10 | CA2 |
| `tests/test_models_p3f.py` (nouveau) | défaut `auto` ; `fr`, `en`, `de` lus ; `3`, `""`, `"Français"` refusés ; `as_dict` | CA1 |
| `tests/test_reglages_langue.py` (nouveau, WebSocket) | `{langue: "en"}` seul accepté, publié et présent dans `tableau` ; valeurs refusées (`de`, `EN`, `""`, `null`) ; droits : parent, administrateur non lié acceptés ; enfant, écran, lecteur refusés et rien ne change | CA3, CA4 |
| `tests/test_matrice_commandes.py` | 43 commandes, protocole 1 ; schéma de `reglages/modifier` | CA5 |
| `tests/test_langues.py` (nouveau) | les deux classes ont les mêmes méthodes publiques et attributs ; chaque méthode renvoie un texte non vide ; `en` ne contient ni accent français ni guillemets « » ; `langue_serveur` : (`auto`, `fr`) → fr, (`auto`, `fr-CA`) → fr, (`auto`, `en`) → en, (`auto`, `de`) → en, (`auto`, `None`) → en, (`fr`, `en`) → fr, (`en`, `fr`) → en, (`de`, `fr`) → fr ; `date_courte` (« jeu. 3 déc. », « Thu 3 Dec ») ; `enumerer` (« A, B et C », « A, B and C ») | CA18 |
| `tests/test_notifications_langue.py` (nouveau) | pour chaque type : `auto` + système `fr` = textes actuels ; `auto` + `en` et `de` = anglais ; `fr` et `en` forcés ; « +1 star », « +1 star each », « 1 star set aside », « 5 stars set aside » ; notification de test | CA18 |
| `tests/test_modeles_langue.py` (nouveau) | `message_application` et `message_annulation` en anglais (tous les cas de P3-e 3.4.5) ; `message` de l'action en `auto` + `en`, et en `fr` forcé | CA16, CA19 |
| `tests/test_notifications*.py`, `test_modeles_*.py`, `test_recurrence_p2.py`, `test_services_modele.py` | fixture `langue_fr` ; contenu inchangé | CA18 |
| `tests/test_docs_langue.py` (nouveau) | aucune phrase « en français seulement », « in French only », « quelle que soit la langue de HA » dans `README.md`, `docs/guide/*.md`, `custom_components/**/*.py` | CA21 |
| `tests/test_init.py`, `test_entites_dynamiques.py`, `test_paquet.py`, `test_vitrine_hacs.py` | version 1.3.0 ; le zip contient `langues/__init__.py`, `fr.py`, `en.py` ; `notes("1.3.0", exiger_date=True)` | CA20 |
| `tests/test_guides.py` | inchangé, doit passer | CA21 |

### 7.2 Tests du panneau (Vitest, jsdom)

| Fichier | Tests | CA |
|---|---|---|
| `test/langue.test.ts` (nouveau) | table de `resoudreLangue` (CA6) ; `definirLangue` notifie seulement sur changement ; `ecouterLangue` se désabonne ; `textes` (liaison vivante) change d'objet ; `localeCourante` | CA6 |
| `test/dictionnaires.test.ts` (nouveau) | mêmes clés à toute profondeur ; mêmes types de feuilles et nombre de paramètres ; chaque fonction appelée avec des valeurs types donne un texte non vide dans les deux langues (ce test couvre toutes les fonctions des deux fichiers) ; valeurs anglaises non vides, différentes du français (sauf liste), sans accent français ni mot de la liste ; pluriels (« 1 star », « 2 stars », « 0 stars » ; « 0 étoile », « 2 étoiles ») ; ordinaux (1st, 2nd, 3rd, 11th, 22nd) ; possessif « Inès's » | CA11, CA15 |
| `test/textes-residuels.test.ts` (nouveau) | heuristique de 3.3 sur `src/**/*.ts` ; auto-test ; test « pas de `if (fr)` » | CA12, CA13 |
| `test/temps.test.ts` (complété) | en anglais : « 15 Dec », « Saturday », « today », « tomorrow », « yesterday », « tomorrow at 18:00 », format long ; en français : sorties inchangées | CA15 |
| `test/recurrence*.test.ts` (complétés) | résumés anglais : « Every 2 days », « the 1st », « the last day », fin et puces datées en `en-GB` | CA15 |
| `test/panneau-langue.test.ts` (nouveau) | panneau `hass.language = "en"` : « New task », colonnes, « Family Kanban », `lang="en"` ; changement `reglages` reçu → bascule de l'en-tête, d'une carte, de la fiche ouverte, d'un dialogue ouvert ; nouvel objet `hass` en `auto` → bascule ; en forcé → rien | CA7 |
| `test/carte-langue.test.ts` (nouveau) | carte murale en anglais, mode enfants compris (« Who are you? », « All done! ») ; bascule en direct | CA8 |
| `test/carte-editeur.test.ts` (complété) | éditeur en anglais d'après `reglages.langue`, sinon `hass.language` ; bascule | CA8 |
| `test/carte-chargeur.test.ts` (complété) | `customCards` en anglais avec `document.documentElement.lang = "en"` ; erreurs de `config.ts` en anglais ; toujours ni `textes` ni `lit` importés | CA9 |
| `test/parametres-langue.test.ts` (nouveau) | groupe en tête des Options, rôles, `lang`, `aria-checked`, aides des trois choix dans les deux langues ; clic → `reglages/modifier {langue}` ; flèches et `tabindex` itinérant | CA10 |
| `test/pictos.test.ts`, `test/icones.test.ts` (complétés) | libellés anglais ; « dishes » et « teeth » trouvent ; « vaisselle » et « dents » en français | CA14 |
| `test/modeles-message.test.ts` (nouveau) | `messageApplication` : en français, les mêmes sorties que les cas de `test_modeles_calcul.py`, recopiés ; en anglais, les mêmes cas ; `messageAnnulation` ; le panneau affiche le message recomposé, et non `r.message` | CA16 |
| `test/erreurs.test.ts` (complété) | en français, message du serveur ; en anglais, texte du dictionnaire par code, jamais le message français ; limite et étoiles reconstruits ; champs gardés | CA17 |
| `test/accessibilite.test.ts` (complété) | `lang` de l'hôte ; noms accessibles anglais des cases markdown (« done », « to do ») | CA7 |

### 7.3 Bout en bout

| Fichier | Test | CA |
|---|---|---|
| `e2e/tests/langue.spec.ts` (nouveau) | un parent ouvre Paramètres › Options, choisit « English » : l'en-tête montre « New task » ; il revient à « Comme Home Assistant » : « Nouveau ticket ». Le réglage est remis à `auto` en fin de test, même en échec, pour ne pas fausser les autres scénarios | CA23 |

---

## 8. Documentation

- **`CHANGELOG.md`**, section `[1.3.0] - <date>` :
  - **Nouveautés** : « Le Kanban parle anglais. Paramètres › Options › Langue : Comme Home Assistant (par défaut), Français, English. Panneau, carte murale, son éditeur et notifications. »
  - **Changements** :
    - les notifications suivent la langue du système en `auto` (elles étaient toujours en français) ;
    - les dates suivent la langue ;
    - les données de la famille ne changent pas.
  - **À savoir** :
    - stockage en version 1.10, migration automatique depuis 1.9 ;
    - revenir en 1.2.0 perd le réglage, qui reviendra à « Comme Home Assistant » ;
    - avec une maison en anglais, les notifications passent en anglais dès la mise à jour.
- **`docs/guide/guide-utilisateur.md`** :
  - l. 38 : « L'interface est en français ou en anglais (Paramètres › Options › Langue). » ;
  - 3.6 : le réglage, ses trois choix, les notifications en `auto` ;
  - FAQ 9.2 (l. 612-613) : la réponse devient « Oui » et dit où se règle la langue.
- **`docs/guide/user-guide.md`** :
  - l. 7 et 40 : plus de « French only » ;
  - les libellés sont cités en anglais, d'après le glossaire et le dictionnaire (`**Settings**` au lieu de `**Paramètres** (*Settings*)`) ;
  - une note dit que les captures montrent l'interface française, en attendant la carte d24 ;
  - 3.6 explique « Language » ; FAQ (l. 615) ; l. 451 : « a plain `message` ».
- **`README.md`** : l. 3 « The Kanban interface is in French and English. » et une ligne dans les fonctions.
- **`developpement/README.md`** :
  - l. 291 (« éditeur visuel (en français) ») et l. 308 (« une erreur en français ») ;
  - le paquet `langues/` dans la table des modules ;
  - la migration 1.10.
- **`frontend/README.md`** : l'architecture de 3.2 et « ajouter une langue ».
- **`notifications.py`** : docstring corrigée.

---

## 9. Captures

### 9.1 Démonstration

- `npm run demo` depuis `developpement/frontend/`, puis les adresses de la démo avec `?langue=en` (3.11).
- Les captures du réglage lui-même utilisent `?reglage-langue=en` pour montrer « English » coché.

### 9.2 Captures (`developpement/frontend/captures/P3-f/`, PNG, prénoms d'exemple)

| Fichier | Écran | Maquette |
|---|---|---|
| `01-tablette-vue-globale-en.png` | vue globale d'un parent, 1280 × 800 | `VueGlobaleEN` |
| `02-tablette-fiche-en.png` | fiche d'un ticket (coup de main, picto, échéance) | `FicheTicketEN` |
| `03-tablette-parametres-langue-en.png` | Paramètres › Options, « Language » en tête, « Same as Home Assistant » coché | `ParametresEN` |
| `04-tablette-parametres-langue-fr.png` | le même écran en français, « English » non coché, pour montrer l'aide | `Parametres` |
| `05-tablette-mode-enfants-en.png` | mode enfants, couloirs | `VueEnfantsEN` |
| `06-telephone-mes-taches-en.png` | téléphone 390 × 844, « My tasks » | `MobileEN` |
| `07-telephone-a-valider-en.png` | téléphone, « To approve » avec une idée et une envie | `MobileEN` |

**Comment les produire**, comme en P3-e, avec les outils déjà utilisés et rien à installer :

- **bureau** : Edge sans interface, `msedge --headless=new --window-size=1280,800 --virtual-time-budget=6000 --screenshot=<fichier> <URL>` ;
- **téléphone** : Playwright avec Edge, `npx playwright screenshot --channel msedge --viewport-size "390,844" --wait-for-timeout 1500 "<URL>" <fichier>`, depuis `developpement/e2e/` après `npm ci`.

Regarder chaque image, comparer aux maquettes EN et lister les écarts dans la PR. Rien ne s'essaie sur le Home Assistant de la maison.

---

## 10. Risques

| # | Risque | Parade |
|---|---|---|
| R1 | Volume : environ 1 100 lignes de textes anglais, cohérence du vocabulaire | Glossaire du brief, puis maquettes EN, puis `en.json` ; le test des jumeaux attrape les oublis ; relecture par l'utilisateur des choix de la section 11 |
| R2 | Phrases composées dans les composants : ordre des mots faux en anglais | Revue ciblée (6.3) ; test résiduel ; captures |
| R3 | En langue forcée, l'écran de chargement s'affiche un instant dans la langue du profil | Accepté ; pas de cache local du réglage (il pourrait se tromper de famille) |
| R4 | État de langue global à la page | Entrées identiques pour tous les socles d'une page ; remise à `fr` entre les tests (6.3) |
| R5 | Tests existants : Python en `en` par défaut, panneau sans `language` | Fixture `langue_fr` ; repli « absent → fr » ; outils de montage explicites |
| R6 | Couverture : `en.ts` ajoute environ 250 fonctions | `dictionnaires.test.ts` appelle chaque fonction des deux fichiers. Si la mesure baisse quand même sous un seuil, le relever ou le justifier dans `vite.config.ts` et la PR (jamais le baisser en silence) |
| R7 | Les erreurs du serveur en anglais perdent leur détail | Texte par code, champs surlignés, refus fréquents reconstruits ; Q1 |
| R8 | Le nom de la carte dans le sélecteur suit le profil, pas le réglage forcé | Documenté ; HA l'enregistre avant toute connexion |
| R9 | Des idées et envies dans deux langues pour une même famille | Ce sont des données : règle « on ne traduit pas » |
| R10 | Mots-clés anglais des icônes incomplets | Le nom `mdi:` est déjà anglais et cherché aussi ; compléter les mots les plus courants (ménage, cuisine, école, linge) |
| R11 | Bundle plus lourd | Mesuré et noté ; acceptable pour un panneau chargé une fois |
| R12 | La session d24 modifie `docs/` en parallèle | Rebaser ; garder ses changements ; ne pas toucher à ses images |
| R13 | Une maison en anglais reçoit ses notifications en anglais dès la mise à jour | C'est la règle validée ; le CHANGELOG le dit ; `fr` forcé rétablit le français |
| R14 | hassfest | Aucun fichier `translations/` ni clé du manifeste ne change ; le sous-paquet Python est permis |

---

## 11. Écarts et choix de traduction (à lister dans la PR)

### 11.1 Écarts entre le glossaire du brief et `translations/en.json` (qui fait foi, non modifié)

| Glossaire (panneau) | `en.json` | Où |
|---|---|---|
| task (« New task ») | ticket (« Create a ticket », « Move a ticket », « Archive done tickets ») | noms et descriptions des actions |
| Kids (groupe) | Children | `selector.groupe.enfants` |
| Type (nature) | Kind | champ `nature` de `create_ticket` |
| Icon | Picto | champ `picto` de `create_ticket` |
| late | overdue | capteur « {prenom} overdue » |
| It's me! | Me! | description du champ `groupe` |
| Follow up on (maquette `FicheTicketEN`) | Remind on | champ `relance_le` de `move_ticket` |
| Daily (projets de la démo EN) | Daily life | `selector.projet.quotidien` |

Les noms de projets et de groupes affichés sont des données, et les entrées de `en.json` ne nomment que des identifiants par défaut : l'écart se voit seulement dans l'éditeur d'automatisations.

L'ancien user-guide employait aussi « That's me! », « Children » et « up for grabs » ; il s'aligne sur le dictionnaire (« It's me! », « Kids », « up for grabs »).

### 11.2 Écarts entre le glossaire et les maquettes EN

- « Mandatory » (glossaire, `en.json`) pour la nature, mais « must do » sur l'étiquette du mode enfants (`VueEnfantsEN`). On garde les deux : « Mandatory » dans la fiche et les Paramètres, « must do » sur la carte enfant.
- « I'll do it » (Je m'en occupe), mais « Start » sur les boutons des maquettes (Je m'y mets, Commencer) : on suit les maquettes écran par écran.

### 11.3 Choix de traduction sans équivalent évident (à relire par l'utilisateur)

1. **Apostrophe droite `'`** dans les deux langues (code actuel), alors que les maquettes ont `’`.
2. **Dates en `en-GB`** : « 15 Dec », « Saturday 15 December 2026 », heure sur 24 h.
3. **Titres des notifications** : « Kanban · New task », « Task up for grabs », « Your turn », « Task done », « Idea to approve », « Wish to approve », « Follow-up ».
4. **Messages des notifications** : « Claire gives you “Empty the dishwasher” (Home). », « An automation gives you … », « … is waiting for someone from the Kids group », « Léa finished “…” (+1 star). », « Léa wants “…” (5 stars set aside). », « “…” needs a follow-up (waiting for the plumber). ».
5. **Guillemets anglais “…”** dans les notifications et les messages des modèles, comme `en.json`.
6. **Message de test** : « Kanban notifications reach this phone. ».
7. **Messages des modèles** : « “X” added for Léa and Tom. », « Tom already has one. » ; pour plusieurs sautés, « Léa and Tom already have one. » ; « Nothing created: … » (forme non genrée, choisie en cours de lot), « Undone. ».
8. **Erreurs génériques** (3.8) : « You're not allowed to do this. », « Some fields aren't valid. », « This can't be done right now. », « Not found: it may have been deleted. ».
9. **« 0 stars »** au pluriel en anglais (le français garde « 0 étoile »).
10. **« Inès's »** toujours, jamais « Inès' ».
11. **Aide « Comme Home Assistant »** complétée par une phrase sur les notifications (Q3).

---

## 12. Mises à jour de la conception et du brief commun (à reporter dans la PR)

- **Conception, section 11, note P3-f** :
  - ajouter les replis Q1 à Q3 et la migration 1.10 ;
  - corriger l. 645 (« un éditeur visuel en français ») ;
  - ajouter que les erreurs du serveur restent en français, remplacées en anglais par un texte générique.
- **Conception, feuille de route** : P3-f « en développement », puis « livré ».
- **`brief-commun.md`** :
  - décision « Langue » (règles, `auto`, notifications selon le système) ;
  - stockage 1.10 ;
  - « ajouter une langue » (3.2).
- **Le brief P3-f** se trompe sur les projets et groupes par défaut (section 1) : le noter, sans réécrire le brief.

---

## 13. Questions pour l'utilisateur

Aucune ne bloque : chaque question a un repli, appliqué par défaut.

- **Q1 (P3-f) · Les messages d'erreur du serveur en anglais.** Environ 230 messages restent en français côté serveur.
  - *Repli :* en anglais, le panneau montre un texte générique par type de refus, garde les champs surlignés et reconstruit les refus fréquents (limite d'en-cours, étoiles). La traduction complète sera un lot à part.
  - *Autre choix :* tout traduire dans ce lot, ce qui le double à peu près.
- **Q2 (P3-f) · Les projets et groupes créés à l'installation.** Ils sont toujours en français (Quotidien, Maison, Vacances, École ; Parents, Enfants, Tout le monde), contrairement à ce que dit le brief.
  - *Repli :* inchangés dans ce lot ; ils se renomment dans les Paramètres.
  - *Autre choix :* dans un lot ultérieur, les créer en anglais quand HA n'est pas en français, à la première installation seulement.
- **Q3 (P3-f) · L'aide de « Comme Home Assistant ».** La maquette dit que chaque compte suit la langue de son profil, ce qui est faux pour les notifications (langue du système).
  - *Repli :* ajouter « Les notifications suivent la langue du système Home Assistant (ici : …). » / « Notifications follow the Home Assistant system language (here: …). ».
  - *Autre choix :* garder le texte de la maquette tel quel.
- **Relecture, sans décision attendue :** l'alignement éventuel de `en.json` sur le glossaire (« ticket » → « task », « Children » → « Kids », « Kind » → « Type », « Picto » → « Icon »).
  - *Repli :* `en.json` fait foi et n'est pas modifié ; écarts listés en 11.1.

---

## 14. Sources

- Home Assistant, traductions des intégrations (catégories, `en.json` obligatoire pour une intégration personnalisée, paramètres nommés seulement, hassfest) : https://contributors.home-assistant.io/core/integrations/translations/ (developers.home-assistant.io y redirige).
- Home Assistant, l'objet `hass` du frontend (`language` : « The language of the interface » ; un nouvel objet `hass` à chaque changement, comparer avec `!==`) : https://contributors.home-assistant.io/frontend/reference/hass-object/ (developers.home-assistant.io y redirige).
- Frontend de Home Assistant, `src/state/translations-mixin.ts` (`_applyTranslations` pose `lang` sur `<html>`) : https://github.com/home-assistant/frontend/blob/dev/src/state/translations-mixin.ts.
- `home-assistant-js-websocket`, `lib/types.ts` (`HassConfig.language`) : https://github.com/home-assistant/home-assistant-js-websocket/blob/master/lib/types.ts.
- Venv de référence HA 2026.11.3 : `homeassistant/core_config.py` l. 568 (langue par défaut `en`), `homeassistant/helpers/translation.py` l. 377 (`async_get_translations`, coroutine).
- MDN, `export` (liaisons vivantes) : https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/export.
- Vite, « Glob Import » (requêtes personnalisées `?raw`, `import: "default"`, `eager`) : https://vite.dev/guide/features#glob-import.
- W3C ARIA Authoring Practices, motif « Radio Group » : https://www.w3.org/WAI/ARIA/apg/patterns/radio/.
- `Intl.PluralRules` (ordinaux) et `Intl.DateTimeFormat` : https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl.
