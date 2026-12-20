# Analyse du lot P3-l : filtrer dans chaque vue

Sources : `brief-P3-l.md` (sa section « Travail à deux lots » l'emporte), `brief-commun.md`, la conception (sections 6, 7 et 11, Q1 à Q6 de P3-l), les maquettes FiltresMobile, PanneauxMobile et FiltresBureau, et le code de la branche `p3l-filtres`. Les numéros de ligne sont ceux de cette branche avant le lot.

Sauf mention, les chemins partent de `developpement/frontend/`. Les tests sont dans `test/` (et non `tests/`).

**Sommaire** : 1 contexte, 2 constats dans le code, 3 périmètre, 4 décisions, 5 textes, 6 critères d'acceptation, 7 plan technique, 8 tests, 9 risques et replis, 10 non vérifiable ici, 11 sources.

## 1. Contexte

Jusqu'à la 1.8.1, seule la vue globale se filtre, par projet et par personne, et seulement sur grand écran. Le lot ajoute un bouton « Filtrer » dans chaque vue, au téléphone et au bureau, avec sept critères : projet, personne, priorité, échéance, nature, étiquettes, un mot.

Décisions de l'utilisateur et replis retenus (conception, section 11) :

| Réf. | Règle |
|---|---|
| Q1 | « À vérifier » et « À valider » ne suivent pas les filtres ; « À prendre » les suit |
| Q2 | Changer de vue ou recharger la page efface ; changer de projet ou de personne dans la même vue garde |
| Q3 | « Ou » dans un critère, « et » entre deux critères |
| Q4 | Ni en mode enfants, ni sur la carte murale |
| Q5 | Ticket créé hors des filtres : un message le dit, avec « Tout effacer » |
| Q6 | Écartés : créé par, tâche récurrente, modèle, colonne |

C'est de l'affichage seulement. Invariants : stockage 1.15, protocole 1, 48 commandes, `VERSION_VUES` = 1, aucun droit changé, rien de neuf envoyé au serveur (les vues enregistrées passent par `frontend/set_user_data`, comme avant).

## 2. Constats dans le code

1. `filtrer()` (`src/etat/vues.ts` l.156) applique projets puis personnes ; le mot n'agit que si `vue.type === "globale"` (l.169).
2. `selection()` (l.150) : `groupe` prime sur `membres`. La barre globale les rend exclusifs.
3. `_contenu` (`src/socle/kanban-socle.ts` l.1206) passe `tickets` (filtrés) et `visibles` (tous) aux vues. Le panneau et la carte murale le partagent.
4. `kf-vue-projet.ts` l.59 calcule l'avancement sur `tickets` : il suivrait les filtres.
5. La propriété `aPrendre` sert à la fois aux blocs « À prendre » et à la mention « 2 en cours · 1 à faire » (`kf-mobile.ts` l.205 et 217, `kf-vue-personne.ts` l.135 et 140) : la filtrer fausserait la mention.
6. `selecteurAfficher` (`kf-vue-personne.ts` l.31, aussi utilisé par `kf-mobile`) repart de `vueMesTaches()` ou `vueGroupe()` : il perdrait les filtres.
7. `_choisirOnglet` (`src/kanban-familial-panel.ts` l.709) crée une vue neuve. Ouvrir une fiche, un aperçu, les Paramètres ou un lien `/ticket/<id>` ne touche pas `_vue`. `_surInstantane` ne pose `_vue` que si elle est nulle.
8. `lireVue` (`src/etat/vues-enregistrees.ts` l.40) rejette toute la vue si un champ connu est invalide, et reconstruit un objet à champs fixes : les champs inconnus sont perdus. La liste entière est réécrite à chaque changement.
9. Serveur : `_async_ecrire_ticket` (`manager.py` l.2221-2341) n'écrit que le ticket déplacé (plus, s'il y a lieu, les effets de récurrence et d'envie). **Aucun autre ticket n'est renuméroté.** Sans `ordre`, un changement de colonne place le ticket en fin de colonne, tous tickets actifs compris (`_fin_de_colonne`, l.911).
10. L'événement de notre propre écriture arrive avant la réponse de la commande (commentaire de `kf-fiche.ts` l.251) : à la résolution de la promesse, `_etat` est à jour.
11. `test/carte-vue.test.ts` compare les vues de la carte à six clés exactes (`type, projets, membres, groupe, regroupement, recherche`) : aucune clé nouvelle par défaut.
12. Aucun plafond de taille du bundle principal n'a été trouvé (README, workflows, `vite.config.ts`). Le chargeur de la carte (6 Ko) n'est pas touché.
13. Le brief ne cite pas `src/kanban-familial-panel.ts`, mais le lot doit l'éditer. **Fichier partagé avec P3-m** : insertions courtes.

## 3. Périmètre

### Dans le lot

- Le bouton, les sept critères, les puces, le compteur, la liste vide, au téléphone et au bureau, en français et en anglais.
- Les filtres gardés dans les vues enregistrées.
- Le message « masqué par les filtres » après une création, une modification ou un déplacement.
- Tests unitaires, un scénario de bout en bout, captures dans `captures/P3-l/`, bundle régénéré.

### Hors lot

- Mode enfants et carte murale (Q4). L'éditeur de la carte (`src/carte/kf-editeur-carte.ts` l.305) recopie d'une vue enregistrée ses projets, membres et groupe : il continue, sans les nouveaux critères.
- Critères écartés (Q6), choix « et / ou » (Q3), mémoire des derniers filtres (Q2).
- Réduire les panneaux (P3-m).
- Fichiers interdits (P3-m) : `kf-tableau.ts`, `kf-colonne.ts`, `kf-a-prendre.ts`, `kf-a-valider.ts`, `kf-coups-a-verifier.ts`, `kf-envies-parents.ts`, `kf-parametres.ts`, `kf-param-*.ts`. **Aucune insertion n'y est nécessaire.**
- Version, CHANGELOG, CLAUDE.md, conception, guides, vidéos, maquettes : la PR porte le texte proposé et la liste des captures et vidéos touchées (voir 7.8).

## 4. Décisions

### 4.1 L'état : un champ facultatif `filtres` sur `Vue`

```ts
export type FiltreEcheance = "en_retard" | "aujourdhui" | "sept_jours" | "sans_date";

export interface Filtres {
  groupes?: string[];        // groupes cumulés avec d'autres choix (4.2)
  sansResponsable?: true;
  priorites?: Priorite[];
  echeances?: FiltreEcheance[];
  natures?: Nature[];
  etiquettes?: string[];
}
// dans Vue :
filtres?: Filtres;
```

- Un critère vide est **absent**, et `filtres` est absent si tout est vide (constat 11). Toute écriture passe par une fonction qui retire les vides.
- Le projet reste dans `vue.projets`, les personnes dans `vue.membres` et `vue.groupe`, le mot dans `vue.recherche`.

Ce qui compte comme **filtre** dépend du type de vue :

| Vue | `projets` | `membres`, `groupe`, `filtres.groupes`, sans responsable | autres, mot |
|---|---|---|---|
| globale | filtre | filtre | filtre |
| projet | la vue elle-même | filtre | filtre |
| personne | filtre | la vue elle-même | filtre |

`vueSansFiltres(vue)` remet à vide ce qui est filtre et garde le reste (type, regroupement, projet ou personne affichés).

### 4.2 Personne : un vrai « ou »

`membres` et `groupe` sont exclusifs aujourd'hui, alors que Q3 demande « ou » dans un critère. On ajoute sans changer `selection()` :

- un seul groupe, sans membre ni « Sans responsable » : `groupe = id`, comme aujourd'hui (lisible par la 1.8.1) ;
- sinon : `groupe = null`, les membres dans `membres` (null si aucun), les groupes dans `filtres.groupes`.

Deux fonctions font foi, `lirePersonnes(vue)` et `poserPersonnes(vue, {membres, groupes, sansResponsable})`. Un ticket passe s'il répond à **l'un** des choix :

- membre : `concerne()`, règle actuelle (assigné, ticket à prendre d'un de ses groupes, idée dont il est l'auteur) ;
- groupe : règle actuelle (concerne un de ses membres, ou `t.groupe` est ce groupe) ;
- **sans responsable** : aucun assigné, aucun groupe, et pas une idée dont l'auteur existe encore. C'est le contenu du couloir du même nom ; une idée est rangée chez son auteur.

Couloirs par personne : `membres` reçoit `membresAffiches(vue, etat)`, l'union des membres choisis et de ceux des groupes choisis, ou null (tous) s'il n'y a ni l'un ni l'autre.

Dans la barre globale, les puces de groupe et de membre se cumulent donc désormais ; « Tout le monde » les retire toutes, « Sans responsable » compris.

### 4.3 Les autres critères

- **Échéance**, sur la date locale de `maintenant` :
  - `en_retard` : `estEnRetard()`, la règle de l'étiquette rouge des cartes. Elle comprend une échéance d'aujourd'hui dont l'heure est passée, et jamais un ticket Fait ;
  - `aujourdhui` : la date est aujourd'hui, heure passée ou non ;
  - `sept_jours` : `0 <= ecartJours(aujourd'hui, date) <= 7` (J à J+7 compris) ;
  - `sans_date` : pas d'échéance.
  Un ticket Fait répond aux trois derniers selon sa date.
- **Étiquettes** : comparées après `normaliser()` (« Jardin » et « jardin » sont une seule puce, à la première graphie rencontrée), triées. Proposées : celles des tickets de `vueSansFiltres(vue)`, plus celles déjà choisies. Aucune : le critère n'est pas rendu.
- **Un mot** : la recherche actuelle (titre et étiquettes, sans accents ni casse), étendue à toutes les vues. Au bureau, c'est le champ de l'en-tête, affiché dans les trois vues ; au téléphone, un champ en tête de la feuille.
- Tout cocher dans un critère n'équivaut pas à « aucun filtre » : les puces restent, l'utilisateur les retire.

### 4.4 Vie des filtres

| Événement | Effet |
|---|---|
| Onglet de l'en-tête (Globale, Par projet, Par personne, Mes tâches), y compris celui de la vue en cours | effacés (vue neuve, code actuel) |
| Page rechargée | effacés |
| Autre projet, autre personne, « Mes tâches » **dans le sélecteur** de la vue par personne | gardés |
| Regroupement changé | gardés |
| Fiche, aperçu, Paramètres, écran « À valider », feuille des modèles | gardés |
| Reconnexion, nouvel instantané | gardés, puis nettoyés (4.5) |
| Lien direct `/ticket/<id>` | gardés ; le ticket s'ouvre même masqué |
| Vue enregistrée ouverte | remplacés par les siens, mot vide |
| Tablette : enfant choisi ou retour à « Qui es-tu ? » | effacés (vue neuve, code actuel) |
| Mode enfants allumé | sans effet et invisibles ; de retour au tableau, gardés, avec leurs puces |

Aucun filtre n'agit sans être visible : partout où `filtrer()` sert au panneau, les puces sont affichées.

### 4.5 Éléments disparus ou archivés

- **Supprimé** (projet, membre, groupe absents de l'état) : retiré du filtre par `nettoyerFiltres(vue, etat)`, appelé dans `_majEtat` du panneau seulement. Un critère devenu vide n'est plus un filtre, au lieu de tout cacher sans raison visible. Ce qui n'est pas un filtre (projet affiché, personne affichée) n'est pas touché. La fonction rend le **même objet** si rien ne change.
- **Archivé** : le choix reste, la puce dit « Marc (archivé) » (`textes.archives.mention`), et il se retire. Il n'est plus proposé s'il n'est pas choisi.
- **Étiquette** que plus aucun ticket ne porte : la puce reste ; la liste vide le dit et propose « Tout effacer ».

### 4.6 Nombres

Deux notions : le **nombre de filtres** (bouton) et le **compteur** de tâches.

- Bouton : nombre de **valeurs** choisies, le mot comptant pour une. Même règle partout : dans la vue globale, les puces Projets et Personnes de la barre comptent aussi, avec leur puce retirable.
- Compteur « 3 tâches sur 6 », affiché dès qu'un filtre est actif. Sans filtre, la vue globale garde « 16 tickets · Fait : 14 derniers jours » ; ailleurs, rien.
- `n` et `total` comptent les tickets **que l'écran peut montrer**, chacun une fois, « À prendre » compris :
  - statut parmi les colonnes affichées (« Mes tâches » au téléphone n'a pas d'onglet Idées : `ongletsMobile`) ;
  - au bureau, dans la vue par personne, un ticket de groupe Fait et sans assigné n'est dans aucun couloir : il n'est pas compté.

| Nombre | Suit les filtres ? |
|---|---|
| En-tête de colonne, onglets de colonne du téléphone | **oui** : ce sont les cartes affichées |
| Blocs « À prendre » (cartes ; un bloc vide disparaît) | **oui** (Q1) |
| Limite d'en-cours et badge « N en cours sur L » | non (lisent l'état) |
| « À vérifier », « À valider (N) » | non (Q1) |
| Mention « 2 en cours · 1 à faire » de « Mes tâches » | non |
| Onglets de projet (tickets ouverts) | non |
| Avancement et résumé du projet | non |

### 4.7 Glisser-déposer

**Le calcul d'`ordre` ne change pas.** Avec un filtre, les voisins sont les cartes visibles de la zone : milieu de deux voisines, première − 1, dernière + 1. C'est déjà la règle des couloirs et de « Mes tâches », où d'autres tickets de la colonne sont hors de vue. Comme seul le ticket déplacé est écrit (constat 9), les tickets masqués gardent leur ordre entre eux et avec les autres ; la carte peut seulement s'intercaler différemment par rapport à eux. Une égalité se départage par `cree_le` puis `id` (R9). Zone visible vide : `ordre` omis, donc fin de colonne.

**Une correction** : déposer une carte sur l'onglet de **sa propre colonne**, au téléphone, veut dire « en fin de colonne ». `_ticketsColonneAffichee` (l.1150) doit y prendre la vue **sans** filtres, sinon la carte irait après la dernière visible seulement, ou nulle part si elle est seule visible.

« Déplacer vers… », « Go », « Fini » et le menu au clavier n'envoient pas d'`ordre` : rien à changer.

### 4.8 Ticket masqué après une action (Q5)

Après une écriture **réussie**, si le ticket est dans `vueSansFiltres(vue)` mais pas dans la vue filtrée, un message d'information le dit, avec le bouton « Tout effacer ». S'il n'est pas dans la vue même sans filtre (créé pour Marc depuis « Mes tâches » de Claire), aucun message : c'est le comportement actuel. Jamais en mode enfants.

| Geste | Texte | Quand |
|---|---|---|
| Création, tâche récurrente dont la carte est née | « Créé, mais masqué par les filtres » | à la fermeture de la fiche |
| Modification, validation dans la fiche | « Enregistré, mais masqué par les filtres » | à la fermeture de la fiche, si le ticket était visible avant |
| Glisser, menu, Go, Fini, motif d'attente | « Déplacé, mais masqué par les filtres » | à la réponse |
| Prendre, rendre, valider une idée | « C'est fait, mais le ticket est masqué par les filtres » | à la réponse |
| Modèle appliqué | phrase ajoutée au message existant, qui garde « Annuler » | à la réponse |

- Le message attend la fermeture de la fiche : un message affiché derrière un dialogue modal serait caché et inerte.
- Pour un modèle, un message n'a qu'un bouton et « Annuler » est plus utile ; « Tout effacer » reste à côté des puces.

### 4.9 Vues enregistrées et compatibilité avec la 1.8.1

`VueEnregistree` gagne `filtres?: Filtres`, même forme. `VERSION_VUES` reste 1 : passer à 2 ferait disparaître **toutes** les vues d'un écran resté en 1.8.1.

- **1.8.1 vers nouveau** : pas de champ `filtres`, la vue s'ouvre comme avant.
- **Nouveau vers 1.8.1** : la vue s'ouvre, avec ses projets, ses membres ou son groupe, sans les nouveaux critères. Une sélection cumulée montre ses membres seuls.
- **Réécriture par la 1.8.1** (enregistrer, épingler, supprimer) : elle réécrit la liste entière sans les champs inconnus ; **les nouveaux filtres de toutes les vues sont perdus**. Inévitable sans changer la 1.8.1. Le panneau affiche déjà « Une nouvelle version est disponible ». À dire dans la PR.
- **Valeur illisible** dans `filtres` : ignorée **valeur par valeur**, jamais la vue entière. Doublons retirés.
- Le mot n'est pas gardé.
- `ouvrirVue` retire les groupes disparus ; `vueVisible` masque aussi une vue dont `filtres.groupes` vise un groupe archivé, comme pour `groupe`.
- Changer un filtre dans une vue enregistrée la quitte (`_courante = null`, code actuel de l'action `vue`). Changer seulement le mot ne la quitte pas (comportement actuel de la recherche) : d'où une action `mot` à part.

### 4.10 Où le bouton apparaît

Un drapeau facultatif du contexte, `ctx.filtrable`, posé par le panneau seul, comme `ctx.modeles`. Absent : rien de nouveau n'est rendu. Il est vrai si :

- le mode enfants est éteint ;
- ce n'est pas un écran partagé sans enfant choisi (dans ce cas, `render()` affiche une vue globale neuve qui ignore `_vue` : un filtre n'aurait aucun effet).

La carte murale ne le pose jamais. Un enfant lié ou un lecteur, hors mode enfants, a le bouton : c'est de l'affichage.

### 4.11 Interface

Un composant, `kf-filtres`, rend dans l'ordre : bouton, compteur, panneau (bureau) ou feuille (téléphone), puces et « Tout effacer », message de liste vide (bureau).

- **Téléphone** : sous les blocs « À vérifier », « À valider », « À prendre » et le titre, juste avant les onglets de colonnes. Feuille du bas sur le modèle de `kf-menu-modeles` (`<dialog>` et `ouvrirDialogue`, `clicHorsDialogue`). Pied : « Voir 3 tâches », ou « Aucune tâche ».
- **Bureau** : dans la barre de la vue globale ; juste avant `<kf-tableau>` dans les deux autres vues. Le panneau se déplie dans le flux : il pousse le tableau, sans le recouvrir. Il ne répète pas ce qui est déjà à l'écran : ni le mot (en-tête), ni, en vue globale, projets et personnes (barre). « Sans responsable » s'ajoute à la barre globale.
- Chaque choix s'applique tout de suite.
- Le panneau se ferme quand `vue.type` change.

Accessibilité :

- bouton : `<button>` avec `aria-expanded` ; au bureau `aria-controls`, au téléphone `aria-haspopup="dialog"`. Nom accessible complet : « Filtrer, 3 filtres actifs » ;
- valeurs : `aria-pressed`, dans un `role="group"` nommé par le critère ;
- compteur : `role="status"`, présent dans le DOM dès le premier rendu, même vide, pour que le premier changement soit annoncé ;
- puce active : un bouton « Retirer le filtre Haute » ;
- focus : feuille fermée (bouton, Échap, fond) → bouton « Filtrer ». Puce retirée → puce suivante, sinon précédente, sinon « Filtrer ». « Tout effacer » → « Filtrer ». Fiche fermée alors que la carte est masquée → « Filtrer » ;
- cibles de 44 px au moins au téléphone.

## 5. Textes

Nouveau groupe `filtrer` dans `fr.ts` et `en.ts`. « Aujourd'hui », les priorités, les natures et « Sans responsable » reprennent les textes existants quand la casse convient (`apercu.priorites`, `natures`, `personne.sansResponsable`).

| Clé | Français | Anglais |
|---|---|---|
| `bouton(n)` | Filtrer / Filtrer · 3 | Filter / Filter · 3 |
| `boutonLu(n)` | Filtrer, 1 filtre actif / Filtrer, 3 filtres actifs | Filter, 1 active filter / Filter, 3 active filters |
| `titre(vue)` | Filtrer « Mes tâches » | Filter “My tasks” |
| `compteur(n, total)` | 3 tâches sur 6 (1 tâche, 0 tâche) | 3 of 6 tasks (1 of 1 task) |
| `toutEffacer` | Tout effacer | Clear all |
| `voir(n)` | Voir 3 tâches / Voir 1 tâche / Aucune tâche | Show 3 tasks / Show 1 task / No tasks |
| `fermer` | Fermer les filtres | Close filters |
| `retirer(nom)` | Retirer le filtre Haute | Remove the filter High |
| `actifs` | Filtres actifs | Active filters |
| `mot` | Un mot du titre ou une étiquette | A word from the title or a label |
| `motPuce(q)` | « pain » | “bread” |
| `projet`, `personne` | Projet, Personne | Project, Person |
| `priorite`, `echeance` | Priorité, Échéance | Priority, Due |
| `nature`, `etiquettes` | Nature, Étiquettes | Type, Labels |
| `echeances.en_retard` | En retard | Late |
| `echeances.aujourdhui` | Aujourd'hui | Today |
| `echeances.sept_jours` | 7 prochains jours | Next 7 days |
| `echeances.sans_date` | Sans date | No date |
| `vide` | Aucune tâche ne correspond aux filtres. | No tasks match the filters. |
| `videColonne` | Aucune tâche ici avec ces filtres. | No tasks here with these filters. |
| `masque.cree` | Créé, mais masqué par les filtres | Created, but hidden by the filters |
| `masque.enregistre` | Enregistré, mais masqué par les filtres | Saved, but hidden by the filters |
| `masque.deplace` | Déplacé, mais masqué par les filtres | Moved, but hidden by the filters |
| `masque.fait` | C'est fait, mais le ticket est masqué par les filtres | Done, but the task is hidden by the filters |
| `masque.modele(n)` | Masqué par les filtres. / 2 sont masqués par les filtres. | Hidden by the filters. / 2 are hidden by the filters. |

Les puces de priorité et de nature disent le critère à un lecteur d'écran par leur groupe ; dans la rangée des puces actives, la valeur seule suffit (maquette).

## 6. Critères d'acceptation

### Bouton et critères

- **CA1** Le bouton « Filtrer » est présent dans les vues globale, par projet, par personne et « Mes tâches », au téléphone et au bureau.
- **CA2** Les critères proposés sont ceux du tableau 4.1 : projet partout sauf par projet, personne en globale et par projet seulement. Au bureau, ce que la barre ou l'en-tête offre déjà n'est pas répété.
- **CA3** Projet : seuls les tickets des projets choisis restent.
- **CA4** Personne : membres, groupes et « Sans responsable » se cumulent selon 4.2 ; un ticket de groupe ou une idée d'un auteur connu n'est pas « Sans responsable ».
- **CA5** Priorité et nature : seules les valeurs choisies restent.
- **CA6** Échéance : les quatre valeurs suivent 4.3 ; J+7 est compris, J+8 exclu ; un ticket Fait n'est jamais en retard ; une heure passée aujourd'hui est en retard.
- **CA7** Échéance au passage de minuit : le résultat change au rafraîchissement de `maintenant`, sans action.
- **CA8** Étiquettes : celles des tickets de la vue sans filtres, une fois chacune sans tenir compte de la casse ni des accents ; critère absent s'il n'y en a pas.
- **CA9** Le mot cherche dans le titre et les étiquettes, sans accents ni casse, dans toutes les vues.
- **CA10** « Ou » dans un critère, « et » entre deux critères.

### Affichage

- **CA11** Le bouton montre le nombre de valeurs choisies, et son nom accessible le dit.
- **CA12** Chaque valeur a sa puce retirable ; « Tout effacer » les retire toutes, mot compris, sans changer de projet affiché, de personne affichée ni de regroupement.
- **CA13** Filtres actifs : « 3 tâches sur 6 », avec le décompte de 4.6. Sans filtre : la vue globale garde son compteur actuel.
- **CA14** Bureau, rien ne correspond : le message et « Tout effacer » s'affichent au-dessus du tableau. Téléphone : une colonne vidée par les filtres le dit avec « Tout effacer » ; une colonne vraiment vide garde « Rien ici pour l'instant. ».
- **CA15** Bureau : le panneau se déplie sous la barre et pousse le tableau.
- **CA16** Téléphone : une feuille du bas, choix appliqués tout de suite, « Voir N tâches » la ferme.

### Vie et portée

- **CA17** Chaque ligne du tableau 4.4 est respectée.
- **CA18** « À vérifier », « À valider », la mention de « Mes tâches », les onglets de projet, l'avancement et la limite d'en-cours comptent tous les tickets ; « À prendre », les colonnes et leurs onglets suivent les filtres.
- **CA19** Projet, membre ou groupe supprimé : retiré du filtre. Archivé : puce « (archivé) », retirable. Étiquette disparue : puce gardée.
- **CA20** Mode enfants et carte murale : aucun bouton, aucune puce, aucun filtre appliqué ; les vues fabriquées par la carte ont exactement les six clés actuelles.

### Déplacer et créer

- **CA21** Tableau filtré : déposer entre deux cartes visibles envoie le milieu de leurs ordres ; une seule commande part, pour le seul ticket déplacé.
- **CA22** Au téléphone, déposer une carte filtrée sur l'onglet de sa colonne la met après **tous** les tickets de la vue dans cette colonne.
- **CA23** Les messages de 4.8 s'affichent dans les cas prévus, et dans aucun autre ; « Tout effacer » y efface les filtres.

### Vues enregistrées

- **CA24** Une vue enregistrée garde tous ses filtres sauf le mot, et les rend à l'ouverture.
- **CA25** Une vue de la 1.8.1 s'ouvre comme avant. Une vue nouvelle garde les huit champs actuels, aux mêmes types, dans `{version: 1, vues}`.
- **CA26** Une valeur de filtre illisible est ignorée sans perdre la vue ni les autres valeurs.

### Qualité

- **CA27** Accessibilité : attributs, annonce et retours de focus de 4.11 ; cibles de 44 px au téléphone.
- **CA28** Contrastes de 4,5 (3 pour l'interface) dans les quatre thèmes du test.
- **CA29** Aucun texte hors de `src/textes/` ; français et anglais complets.
- **CA30** Seuils de couverture tenus (lignes 94, branches 86, fonctions 91, instructions 91) ; bundle régénéré et commité ; aucun fichier interdit modifié.
- **CA31** Scénario de bout en bout : filtrer au téléphone, retirer une puce, enregistrer la vue, la rouvrir.

## 7. Plan technique, dans l'ordre

### 7.1 `src/etat/filtres.ts` (nouveau, pur, sans DOM)

Les types `FiltreEcheance` et `Filtres` y sont définis. `vues.ts` importe `Filtres` par `import type` ; `filtres.ts` importe de `vues.ts` ses fonctions. Le test d'un ticket contre les critères vit donc dans `vues.ts` ou dans `filtres.ts`, mais **sans import de valeurs croisé à l'évaluation du module** (appels dans des fonctions seulement).

```ts
export function normaliserFiltres(f: Filtres): Filtres | undefined;       // retire les vides
export function avecFiltres(vue: Vue, f: Filtres): Vue;                    // ôte la clé si vide
export function lirePersonnes(vue: Vue): { membres: string[]; groupes: string[]; sansResponsable: boolean };
export function poserPersonnes(vue: Vue, p: ReturnType<typeof lirePersonnes>): Vue;
export function membresAffiches(vue: Vue, etat: EtatTableau): string[] | null;
export function passeCriteres(vue: Vue, etat: EtatTableau, maintenant: Date): (t: Ticket) => boolean;
export function vueSansFiltres(vue: Vue): Vue;
export function filtresActifs(vue: Vue): FiltreActif[];                    // {critere, valeur}, ordre des critères
export function retirerFiltre(vue: Vue, f: FiltreActif): Vue;
export function basculerFiltre(vue: Vue, f: FiltreActif): Vue;
export function libelleFiltre(f: FiltreActif, etat: EtatTableau): string;  // textes lus au rendu
export function etiquettesProposees(vue: Vue, etat: EtatTableau, maintenant: Date): string[];
export function compterTaches(etat: EtatTableau, vue: Vue, tickets: readonly Ticket[], o: { statuts: readonly Statut[]; etroit: boolean }): number;
export function nettoyerFiltres(vue: Vue, etat: EtatTableau): Vue;         // même objet si rien ne change
export function lireFiltres(v: unknown): Filtres | undefined;              // valeur par valeur
export function estMasque(etat: EtatTableau, vue: Vue, ticketId: string, maintenant: Date): boolean;
```

`FiltreActif["critere"]` : `projet`, `membre`, `groupe`, `sansResponsable`, `priorite`, `echeance`, `nature`, `etiquette`, `mot`. `basculerFiltre` ajoute ou retire une valeur **sans réduire la liste aux éléments proposés**, pour ne pas perdre un choix archivé (contrairement à `basculer`, qui reste tel quel pour les puces Projets de la barre et pour `selecteurAfficher`).

### 7.2 `src/etat/vues.ts`

- `Vue` : ajouter `filtres?: Filtres` ; corriger le commentaire de `recherche` (l.35 : « jamais enregistrée »). Les quatre fabriques de vues ne changent pas.
- `filtrer()` : les projets ne changent pas. Personnes : si `filtres.groupes` ou `sansResponsable` est présent, appliquer l'union de 4.2 ; sinon, le code actuel. Retirer la condition `vue.type === "globale"` du mot (l.169), puis appliquer les autres critères.
- `selection()`, `concerne()`, `blocsAPrendre()`, `couloirsParPersonne()` : inchangés.

### 7.3 `src/etat/vues-enregistrees.ts`

- `VueEnregistree` : `filtres?: Filtres`.
- `lireVue` : ajouter `filtres` au résultat seulement si `lireFiltres(o.filtres)` rend quelque chose. **Ne pas** l'ajouter à la condition de rejet.
- `creerVue` : copie profonde de `filtres`, clé absente si vide.
- `vueVisible` et `ouvrirVue` : selon 4.9.

### 7.4 Textes et styles

- `src/textes/fr.ts` et `en.ts` : groupe `filtrer` (section 5), inséré juste après le groupe `filtres`, pour limiter les conflits avec P3-m.
- `src/theme-filtres.ts` (nouveau), sur le modèle de `theme-modeles.ts`, ajouté à `KanbanSocle.styles` (l.179), en dernier. Ne pas l'ajouter aux styles de la carte murale.
- `kf-filtres { display: contents }` ; panneau, puces et message en `flex-basis: 100%`. Hors de la barre globale, la vue l'entoure d'un `<div class="filtres rang-filtrer">`.
- Texte en lien (« Tout effacer ») : `color-mix(in srgb, var(--kf-primaire) 50%, var(--kf-texte))` ; le bleu de HA seul est trop clair sur blanc. `test/contrastes.test.ts` ne comprend que `#rrggbb`, `var()` et `color-mix(in srgb, X N%, Y)`.
- `src/theme.ts` : aucun changement prévu.

### 7.5 Composants

**`src/composants/kf-filtres.ts`** (nouveau). Propriétés : `ctx`, `vue`, `n`, `total`, `compteurSansFiltre` (chaîne, vue globale), `avecProjets`, `avecPersonnes`, `avecMot`. État interne : `_ouvert`. Les changements partent par `ctx.action({type: "vue", vue})`, ceux du mot par `ctx.action({type: "mot", recherche})`. Bouton repérable par `data-filtrer`. Si `!ctx.filtrable`, rien n'est rendu, sauf `compteurSansFiltre` (4.6). « Tout effacer » envoie `vueSansFiltres(vue)`.

**`src/composants/contexte.ts`** : action `{ type: "mot"; recherche: string }` ; `filtrable?: boolean` dans `Contexte`, à côté de `modeles`.

**`src/composants/kf-barre-filtres.ts`** (à nous) :
- personnes lues par `lirePersonnes` et changées par `basculerFiltre` si `ctx.filtrable` ; sinon, le code actuel (la carte murale affiche cette barre) ;
- « Tout le monde » : `poserPersonnes` avec trois listes vides, actif si rien n'est choisi ;
- puce « Sans responsable » après les membres, si `ctx.filtrable` ;
- remplacer `<span class="compteur">` (l.122) par `<kf-filtres>` si `ctx.filtrable` ; sinon, garder la ligne actuelle. `kf-filtres` rend aussi une classe `compteur` : les tests l.243 de `vues.test.ts` et l.220 de `vues-enregistrees.test.ts` restent vrais.

**`src/composants/kf-vue-personne.ts`** (partagé) :
- `selecteurAfficher` l.46 et l.56 : si `ctx.filtrable`, `{...vue, groupe: null, membres: [moi]}` et `{...vue, groupe: g.id, membres: null}` ; sinon, le code actuel, pour ne rien changer à la carte ;
- nouvelle propriété `aPrendreFiltres: Ticket[] | null` ; l.135 : `(this.aPrendreFiltres ?? this.aPrendre ?? this.visibles)`. L.140 inchangée ;
- nouvelles propriétés `n` et `total` ; `<kf-filtres>` juste avant `<kf-tableau>` (l.152), si `ctx.filtrable`.

**`src/composants/kf-vue-projet.ts`** (partagé) :
- nouvelle propriété `complets: Ticket[] | null` ; l.59 : `statsProjet(this.complets ?? this.tickets)` ;
- l.65 : `membresAffiches(this.vue, etat)` au lieu de `selection` ;
- `n`, `total`, et `<kf-filtres>` entre `.entete-projet` (l.121) et `<kf-tableau>`.

**`src/composants/kf-mobile.ts`** (partagé) :
- propriétés `aPrendreFiltres`, `complets`, `n`, `total` ; l.209 comme ci-dessus ; l.217 inchangée ;
- `<kf-filtres>` entre le titre (l.219) et `.onglets-colonnes` (l.220), si `ctx.filtrable` ;
- l.264 : si la liste est vide alors que `complets` a des tickets de ce statut, `textes.filtrer.videColonne` et un bouton « Tout effacer » ; sinon, le texte actuel.

**`src/composants/kf-entete.ts`** : l.540, condition `vue && (vue.type === "globale" || this.ctx?.filtrable)`. Rien au téléphone (`_etroit()`) ni en mode enfants (`_enfants()`).

**`src/composants/kf-menu-vues.ts`** : aucun changement nécessaire.

### 7.6 `src/socle/kanban-socle.ts` (partagé)

- `_agir` : cas `"mot"` à côté de `"vue"` (l.964) : `if (this._vue) this._vue = {...this._vue, recherche: action.recherche}`, **sans** `surVueChoisie()`.
- `_contenu` (l.1206) : si `ctx.filtrable`, calculer `complets = filtrer(etat, vueSansFiltres(vue), maintenant)`, `n`, `total` et `aPrendreFiltres = aPrendre.filter(passeCriteres(...))`, puis les transmettre. Sinon, ne rien calculer de neuf.
- `_vueGlobale` (l.1186) : `membres: membresAffiches(vue, etat)` et passage de `n` et `total` à la barre.
- `_ticketsColonneAffichee` (l.1150) : `vueSansFiltres(vue)`, **seulement si le contexte est filtrable**. Les projets d'une carte murale globale seraient sinon pris pour des filtres. Passer par une méthode protégée `filtrable(etat): boolean`, fausse par défaut.
- Crochet protégé `apresGeste(ticketId: string, geste: "deplace" | "fait"): void {}`, appelé quand la promesse rend `true` :
  - `_demanderDeplacement` (l.1081 et 1086) et `_validerAttente` (l.1093) : `"deplace"` ;
  - `prendre`, `rendre`, `valider` (l.998 à 1004) : `"fait"` ;
  - ni `ecarter`, ni `_verifier`, qui a son propre message.

### 7.7 `src/kanban-familial-panel.ts` (partagé, non cité par le brief)

- `filtrable(etat)` selon 4.10, et `_contexte` (l.234) : `filtrable: this.filtrable(etat)`.
- `_majEtat` (l.385), après `super` : `if (this._vue) this._vue = nettoyerFiltres(this._vue, etat)`.
- `_effacerFiltres()` : `_vue = vueSansFiltres(_vue)`, `_courante = null`, focus sur `[data-filtrer]` après `updateComplete`.
- `_signalerMasque(ids, geste)` : si `filtrable` et `estMasque`, `informer(() => textes.filtrer.masque[geste], {libelle: () => textes.filtrer.toutEffacer, faire: () => this._effacerFiltres()})`. `apresGeste` l'appelle.
- `_apiFiche` (l.525) : envelopper `creer`, `modifier`, `valider`, `creerRecurrence` et `modifierRecurrence`. Après réussite, noter `{id, geste}` dans un champ privé (pour les récurrences, seulement si `resultat.ticket` existe). Pour un ticket existant, noter avant l'envoi s'il était visible. Une création suivie d'une autre commande reste une création. **Rendre la même valeur et laisser passer les erreurs** : la fiche en dépend.
- `_fermerFiche` (l.503) : à la fermeture, émettre le message noté, puis l'oublier. Si la fiche était déjà fermée quand la réponse arrive, l'émettre à la réponse. Focus : si la carte est absente du DOM, `[data-filtrer]`.
- `appliquerModele` (l.292) : ajouter `masque.modele(n)` au message si `n > 0` tickets créés sont masqués. Calculer `n` après `_majEtat`.
- `_choisirOnglet`, `_ouvrirVueEnregistree`, `surRecherche` : inchangés.

### 7.8 Finitions

- `demo/demo.ts` : un état filtré si la page de démonstration sert aux captures.
- `npm run build`, puis commiter le bundle de `custom_components/kanban_familial/frontend/`. **Conflit certain avec P3-m** : à la fusion du second lot, régénérer, ne jamais fusionner à la main.
- Captures `captures/P3-l/` : clair et sombre, téléphone et bureau, avec les prénoms fictifs seulement.
- Texte de la PR : proposition pour le journal et les guides FR et EN ; perte possible décrite en 4.9 ; captures de guide touchées : vues globale (01-01), par projet (04-01), « Mes tâches » (04-04), téléphone (01-03) et glisser (04-03) ; vidéos qui montrent ces vues, à vérifier dans `e2e/videos/prises.spec.ts` (l.180 cherche une puce de `kf-barre-filtres` : garder `button.puce` et l'ordre Projets d'abord).

## 8. Tests attendus

Données neutres des tests existants (`test/outils/donnees.ts`), montage par `monterPanneau`.

| Fichier | Contenu | CA |
|---|---|---|
| `test/filtres.test.ts` (nouveau) | chaque critère seul ; « ou » et « et » ; personnes cumulées, canonisation d'un seul groupe ; sans responsable (assigné, groupe, idée) | CA3 à CA5, CA10 |
| idem | échéance : hier, aujourd'hui sans heure, heure passée, J+7, J+8, sans date, Fait en retard ; 23:59 puis 00:01 ; passage à l'heure d'été | CA6, CA7 |
| idem | étiquettes proposées, casse et accents, aucune étiquette ; mot dans les trois types de vue | CA8, CA9 |
| idem | `filtresActifs`, `retirerFiltre`, `vueSansFiltres` par type ; `compterTaches` au téléphone et au bureau ; `nettoyerFiltres` (supprimé, archivé, même objet) | CA11 à CA13, CA19 |
| `test/filtrer-panneau.test.ts` (nouveau) | bouton dans les quatre vues, aux deux largeurs ; critères présents ou absents ; puces ; « Tout effacer » ; liste vide ; colonne vide ou vidée | CA1, CA2, CA11 à CA16 |
| idem | tableau 4.4, une assertion par ligne ; mode enfants ; écran partagé sans enfant | CA17, CA20 |
| idem | nombres de 4.6 avec un filtre actif | CA18 |
| idem | `aria-expanded`, `aria-pressed`, `role=status` présent avant le premier filtre, focus après fermeture, retrait et effacement | CA27 |
| `test/filtrer-gestes.test.ts` (nouveau) | dépôt entre deux visibles avec un masqué au milieu : une commande, ordre attendu ; zone vide ; dépôt sur l'onglet de sa colonne | CA21, CA22 |
| idem | messages : créé, enregistré, déplacé vers Fait sous « En retard », prise, modèle avec « Annuler » ; aucun message si visible, si hors de la vue, si refus du serveur, en mode enfants ; fiche fermée avant la réponse | CA23 |
| `test/vues-enregistrees.test.ts` | aller-retour ; mot non gardé ; vue 1.8.1 ; champs d'une vue nouvelle ; valeurs illisibles une par une ; groupe disparu ou archivé | CA24 à CA26 |
| `test/carte-vue.test.ts` | inchangé, plus : la carte ne rend ni `[data-filtrer]` ni puce, et sa barre garde ses choix exclusifs | CA20 |
| `test/contrastes.test.ts` | feuille `theme-filtres.ts` et ses couples | CA28 |
| `dictionnaires.test.ts`, `textes-residuels.test.ts` | inchangés, doivent passer | CA29 |
| `e2e/tests/filtres.spec.ts` (nouveau) | compte de Claire, téléphone ; tickets créés par l'API avec un préfixe ; filtrer, compteur, retirer une puce, enregistrer la vue, recharger (filtres effacés), rouvrir la vue ; ménage en `finally`, vue comprise | CA31 |

Le bureau et la feuille se mesurent mal dans jsdom (pas de mise en page) : CA15 et les 44 px de CA27 se vérifient dans le scénario de bout en bout (`boundingBox`) ou sur les captures.

**Tests existants qui changent à juste titre**

- `test/vues.test.ts` l.80 : le mot n'était ignoré hors de la vue globale que faute de champ ; attendu : 1 ticket au lieu de 3.
- `test/vues.test.ts` l.253 et l.259 : avec un filtre de la barre, le compteur devient « 1 tâche sur 2 ».
- Tout test qui vérifie qu'un groupe remplace les membres dans la barre du **panneau** (cumul, 4.2).

Tout autre test existant qui casse est un défaut à corriger, pas une attente à changer.

## 9. Risques et replis

| Risque | Parade |
|---|---|
| Conflits avec P3-m dans `kf-mobile.ts`, `kf-vue-personne.ts`, `kanban-socle.ts` (`_contenu`, `styles`), `kanban-familial-panel.ts`, `contexte.ts`, textes | insertions courtes, aux endroits de la section 7 ; pas de reformatage ni de déplacement de code |
| P3-m réduit des colonnes et des couloirs : un nombre affiché sur un panneau réduit doit suivre les tickets reçus | `kf-tableau` reçoit déjà les tickets filtrés ; rien à coordonner de plus |
| P3-m réduit « À prendre », que les filtres peuvent vider | un bloc vide disparaît, comme aujourd'hui |
| Carte murale changée par mégarde (code partagé) | tout passe par `ctx.filtrable` ou `filtrable()`, faux par défaut ; CA20 |
| Filtre oublié, tâche crue perdue | puces toujours visibles, compteur, message de liste vide, effacement au changement de vue |
| La 1.8.1 efface les nouveaux filtres en réécrivant la liste | documenté (4.9) ; les vues elles-mêmes ne sont pas perdues |
| Beaucoup d'étiquettes : feuille trop longue | zone de défilement dans la feuille, pied fixe |
| Retour du focus après `<dialog>` selon les navigateurs | focus posé explicitement, comme pour « Modèles » |

Écarts assumés au brief, aux maquettes ou au code actuel :

1. « En retard » comprend une tâche d'aujourd'hui dont l'heure est passée, comme l'étiquette des cartes.
2. Le compteur dit « tâches » (brief) aussi au bureau, où la maquette dit « tickets ».
3. Dans la barre globale, groupes et membres se cumulent (Q3), alors qu'ils étaient exclusifs.
4. Les puces Projets et Personnes de la barre globale comptent dans « Filtrer · N » et ont leur puce retirable.
5. La puce Projets de la barre garde son geste actuel (tout est coché, un toucher décoche), différent de celui de la feuille du téléphone (rien n'est coché, un toucher choisit).
6. Le message de Q5 couvre aussi prendre, rendre et valider.

Aucune question ne demande l'avis de l'utilisateur : les replis Q1 à Q6 restent à confirmer dans la conception.

## 10. Non vérifiable ici

- Aucun test, build ni commande git n'a été lancé pour cette analyse : elle vient de la lecture du code.
- Le rendu réel dans l'application Companion (iOS, Android) : clavier ouvert sur le champ de la feuille, zone sûre du bas.
- L'annonce réelle par VoiceOver et TalkBack.
- Le fuseau : « aujourd'hui » suit le navigateur, supposé dans le même fuseau que HA (R10). Un téléphone en voyage peut différer d'un jour. Au passage de minuit, l'affichage a jusqu'à 5 minutes de retard (`RAFRAICHISSEMENT_MS`).
- Le comportement d'un vrai panneau 1.8.1 resté ouvert : déduit du code de `lireVue`, à couvrir par un test sur la forme des données seulement.

## 11. Sources

- `<dialog>` modal (couche supérieure, reste de la page inerte) : https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal
- Échap et focus initial d'un `<dialog>` modal : https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog (la page ne dit pas où va le focus à la fermeture : on le pose nous-mêmes)
- Panneau dépliable (`button`, `aria-expanded`, `aria-controls` facultatif, Entrée et Espace) : https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/
- `role="status"` (annonce polie, entière, sans déplacer le focus) : https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/status_role
