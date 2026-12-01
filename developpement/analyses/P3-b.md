# Analyse du lot P3-b : le mode enfants, la boîte à idées, les étoiles et les avatars kawaii

Lot P3-b du Kanban familial, cartes **d18** (mode enfants), **d12** (boîte à idées), **d19** (avatars kawaii) et **c11** (étoiles, mécanisme tranché le 28 et le 29/11/2026).
Analyse rédigée le 30/11/2026 sur la branche `p3b-mode-enfants`, tirée de `main` à f1499b4 (P1-a à P3-a fusionnés).

**Version cible unique : HA 2026.11.3.** Les tests Python tournent sous Python 3.14 avec `pytest-homeassistant==2026.11.3`. Le frontend se construit avec Node 26 et npm 11. Les trois jobs de la CI restent bloquants : `tests`, `hassfest` et `frontend` (bundle commité identique à la construction Linux). L'intégration passe en **0.8.0** et le stockage en **1.7**.

**Sources lues :**
- `CLAUDE.md`, `developpement/brief-commun.md` (en entier, avec le résumé des échanges), `developpement/brief-P3-b.md` ;
- les analyses `P1-b.md` (R3 : confiance dans la tablette ; CL24 : `boite_a_idees` sans effet avant P3), `P1-c.md` (sélecteur « Qui es-tu ? », 2 minutes d'inactivité), `P1-d.md` (picto, nature, emplacement des avatars kawaii, R15), `P2-a.md` (membre archivé : étoiles gardées), `P2-b.md` (notifications, E6 et Q3 : pas de boutons dans la notification avant P3-b), `P3-a.md` (format, génération des cartes dans la même écriture) ;
- le code : `custom_components/kanban_familial/*.py` (`models`, `storage` en 1.6, `manager` et `_async_ecrire_ticket`, `droits`, `websocket` et ses 33 commandes, `changements`, `notifications`, `sensor`, `projections`, `entites`), `frontend/src/**` (`kanban-familial-panel.ts`, `kf-qui-es-tu.ts`, `etat/ecran-partage.ts`, `kf-avatar.ts`, `kf-param-membres.ts` et son bloc « Avatars kawaii · bientôt », `kf-param-options.ts`, `kf-a-valider.ts`, `kf-vue-personne.ts`, `kf-a-prendre.ts`, `etat/etoile.ts`, `etat/droits.ts`, `api/types.ts`, `textes.ts`) ;
- dans `conception/conception.html` : sections 2 (règles, schémas « Les idées et les envies » et « Gagner une étoile »), 6 (Ticket, Membre, Étoiles, Réglages), 7 (« Mode enfants »), 8 (Droits) et 11 (dont « Tranché le 29/11/2026 ») ;
- les maquettes, lues seulement : `VueEnfants.dc.html`, `Tablette.dc.html`, `IdeeEnfant.dc.html`, `EtoilesA.dc.html`, `Parametres.dc.html`, `Mobile.dc.html` ; les 8 avatars SVG de `conception/maquettes/avatars/` et leur `README.md` ;
- la documentation officielle (section 15).

**Question bloquante du brief.** Les cartes logistiques c05 (atelier famille) et c06 (présenter les maquettes à la famille) sont encore « à faire » au 30/11/2026, sans retour noté dans la conception ni dans le suivi. **On suit donc les maquettes** ; les écarts sont listés en section 12.

**Prénoms.** Le code et les tests gardent le jeu neutre : Parent A, Parent B, Enfant 1, Enfant 2 (`parent_a`, `parent_b`, `enfant_1`, `enfant_2`). `tests/test_donnees_neutres.py` doit rester vert. Les prénoms fictifs des maquettes (Claire, Marc, Léa, Tom, Inès) ne vont que dans `frontend/demo/` et les captures. Aucun vrai prénom nulle part.

---

## 1. Contexte

L'utilisateur veut que ses deux filles (7 ans, lectrice débutante ; 3 ans ½, non-lectrice) se servent du Kanban **seules, sur la tablette murale**, sans savoir lire : de grands avatars, de grands pictos, peu de texte, de gros boutons. Elles doivent pouvoir proposer une idée, prendre une tâche du groupe, l'avancer jusqu'à « Bravo, fini ! », et gagner des étoiles qu'elles dépensent pour une « envie » qu'un parent accepte depuis son téléphone. Les membres reçoivent des avatars kawaii.

| Décision qui s'applique | Source |
|---|---|
| Mode enfants : s'allume quand on choisit le groupe Enfants ou un enfant, et par défaut sur un écran partagé ; un parent l'éteint et le rallume ; choix mémorisé par écran | brief P3-b ; brief commun (27/11) ; conception, section 7 |
| Habillage : grands avatars, pictos en grand, colonnes « Mes idées », « Je m'y mets », « Bravo, fini ! », cibles d'au moins 48 px, couleurs gaies dans le thème, peu de texte | brief P3-b ; maquette `VueEnfants` |
| « C'est moi » : un bouton avatar par enfant sur un ticket de groupe | brief P3-b ; conception, section 2 (« Un ticket pour le groupe ») |
| Limite d'en-cours : 3 par enfant, réglable, appliquée par le serveur, refus visuel doux | décision Q3 du 28/11 (P1-b) ; brief P3-b |
| Félicitation discrète, respecte `prefers-reduced-motion`, pas de son au premier jet | brief P3-b |
| Avatars kawaii : au moins 12, SVG embarqués, originaux ou sous licence libre, droits tracés ; initiales en repli | brief P3-b ; brief commun (28/11) |
| Boîte à idées : formulaire par pictos, titre facultatif, projet deviné ; un parent valide ou écarte ; vue « Idées à valider » ; `enfants_creent_directement` garde son effet | brief P3-b ; P1-b |
| Une étoile par **coup de main** fini par un enfant ; rien pour une tâche **obligatoire** ; chacun en gagne une pour une tâche à plusieurs ; changement de nature après coup : étoile ajoutée ou retirée avec trace ; sortie de Fait : étoile retirée, jamais sous zéro | décisions du 28 et du 29/11 ; brief P3-b ; conception, section 2 |
| L'étoile n'apparaît que sur un ticket confié à un enfant, ou à un groupe qui compte un enfant | décision du 29/11 (conception, section 11) ; `etat/etoile.ts` (P1-d) |
| Un ticket créé par un enfant reste obligatoire tant qu'un parent ne l'a pas validé ; une idée validée prend la nature du projet | décision du 29/11 ; `droits.verifier_creation` |
| Tirelire cumulée, total de la semaine (lundi-dimanche, fuseau HA) en appui | brief P3-b |
| Envie : 5 étoiles (réglable), réservées à la proposition, débitées à la validation, rendues au refus ; sans assez d'étoiles, le manque se voit sans texte | décision du 28/11 ; brief P3-b ; conception, schéma « Les idées et les envies » |
| Chaque enfant ne voit que ses étoiles ; les parents voient tout et corrigent un solde, avec une trace | brief P3-b ; conception, section 7 |
| Stockage côté serveur, migration du Store, chaque mouvement historisé | brief P3-b |
| Un membre archivé garde ses étoiles et ne peut plus en gagner | analyse P2-a (section 3.4) ; conception, section 6 |
| Une mineure du Store n'ajoute que des champs facultatifs avec une valeur par défaut, jamais une valeur à une énumération existante ; chaque étape idempotente | `storage.py` (contrat de P1-a) |
| Notifications : envie à valider par le réglage « Une idée ou une envie attend ma réponse » ; « avec l'étoile gagnée » pour une tâche finie | maquette `Parametres` ; analyse P2-b (E6) |

---

## 2. Périmètre

### 2.1 Dans le lot

1. **Store 1.7** : avatar kawaii des membres, envie des tickets, journal des mouvements d'étoiles, réglages `etoiles_actives` et `prix_envie` (section 4).
2. **Étoiles côté serveur** : gain, retrait, changement de nature ou d'assignés après coup, plancher à zéro, total de la semaine, correction par un parent, journal ; dans la même écriture que le geste qui les cause (section 3.1).
3. **Envies** : proposition, réservation, débit, remboursement (section 3.2).
4. **Droits** : trois nouvelles commandes et la visibilité des étoiles, profil par profil (section 3.3).
5. **API WebSocket** : `envie/proposer`, `etoiles/corriger`, `etoiles/journal` (36 commandes, protocole 1), clé `etoiles` de l'instantané et collection `etoiles` des événements, filtrées par profil (section 3.4).
6. **Boîte à idées** : effet du réglage `boite_a_idees` côté serveur ; formulaire « J'ai une idée » par pictos ; vue « Idées à valider » (sections 3.5 et 3.9).
7. **Notifications** : « Envie à valider » ; « +1 étoile » dans « Tâche finie » (section 3.6).
8. **Capteur** `sensor.kanban_<enfant>_etoiles_semaine` par enfant actif (section 3.7).
9. **Avatars kawaii** : 12 SVG dans le bundle (les 8 des maquettes et 4 nouveaux), choix dans les Paramètres, affichage partout, `CREDITS.md` (section 3.8).
10. **Mode enfants du panneau** : allumage et mémorisation par écran, tableau des enfants, carte enfant (récurrente comprise), « C'est moi » par avatar, limite visuelle, félicitation, sélecteur habillé, tirelire, écran « Mes étoiles » et envies (section 3.9).
11. **Paramètres** : options « Boîte à idées », « Étoiles en mode enfants », « Prix d'une envie » ; carte « Tirelires » (soldes, journal, correction) ; grille d'avatars (section 3.10).
12. **Tests** Python et frontend, CI verte, bundle reconstruit, démonstration, captures 1280 × 800 et 390 × 844, READMEs, mises à jour de la conception et du brief commun (section 13).

### 2.2 Hors lot

| Élément | Lot, ou raison |
|---|---|
| Carte Lovelace pour la tablette murale, avec la disposition « une enfant à la fois » de la maquette `Tablette` | P3-c (brief) ; elle reprendra les composants de ce lot |
| Boutons « Valider » et « Écarter » **dans** la notification (notification actionnable) | non demandé par le brief, qui demande une vue rapide. Il faudrait vérifier l'auteur des événements `mobile_app_notification_action` (tout appareil enregistré peut en émettre). À proposer après la mise en service si la famille le demande |
| Son de félicitation | « pas de son au premier jet » (brief). Proposition pour plus tard en 3.9.8 |
| Dictée du titre d'une idée (« Je la dis ») | « dicté plus tard » (brief) |
| Avatar dans les notifications | les pièces jointes de l'app Companion n'acceptent que JPEG, GIF et PNG (section 15) ; les avatars sont des SVG |
| Catalogue d'envies réglable par les parents | non demandé ; liste fixe de 4 suggestions plus « Une autre envie » libre (question Q4) |
| Photo d'un membre | demande un stockage de fichiers (P1-d) |
| Événement du bus pour les étoiles | non demandé ; le capteur suffit aux automatisations |
| Purge du journal des étoiles | volume faible (risque R4) |

---

## 3. Choix argumentés

### 3.1 Les étoiles

#### 3.1.1 Un journal, et des comptes calculés

Chaque mouvement est une ligne d'un **journal en ajout seul**, stocké dans le Store. Les comptes ne sont **pas stockés** : ils sont recalculés au chargement, puis tenus à jour en mémoire à chaque mouvement. Il n'y a donc qu'une source de vérité, et aucune dérive possible entre un solde et son historique.

Chaque mouvement porte deux effets, signés :
- `montant` : l'effet sur le **disponible** (les étoiles que l'enfant peut dépenser) ;
- `reserve` : l'effet sur le **réservé** (les étoiles mises de côté pour des envies en attente).

| Type | `montant` | `reserve` | Quand |
|---|---|---|---|
| `gain` | +1 | 0 | un coup de main d'un enfant passe en Fait (3.1.2) |
| `retrait` | −1, ou 0 au plancher | 0 | ce ticket sort de Fait, change de nature ou perd l'enfant (3.1.3) |
| `reservation` | −prix | +prix | l'enfant propose une envie (3.2) |
| `debit` | 0 | −prix | un parent valide l'envie |
| `remboursement` | +prix | −prix | un parent écarte, archive ou supprime l'envie en attente |
| `correction` | ±n | 0 | un parent corrige un solde (3.1.6) |

Pour chaque enfant : `disponible = Σ montant` et `reserve = Σ reserve`. La **tirelire** affichée est le disponible ; le réservé s'affiche à côté (« 5 mises de côté »).

Les autres champs du mouvement : l'enfant (`membre`), le ticket et son titre au moment du mouvement (`ticket_id`, `titre`, gardés même si le ticket est supprimé ensuite), la **cause** (`fait`, `sortie_fait`, `nature`, `assignes`, `envie`, `validee`, `ecartee`, `archivee`, `supprimee`, `correction`), l'auteur (`par`, le membre qui a fait le geste, ou nul pour une automatisation, un administrateur non lié ou un écran sans enfant choisi), le motif d'une correction, le drapeau `plancher` et l'horodatage `le` (UTC).

#### 3.1.2 Quand une étoile est due

Fonction pure `etoile_due(ticket, membre, reglages)`. Elle est vraie si **toutes** ces conditions le sont :
1. le réglage `etoiles_actives` est vrai ;
2. le ticket est en Fait et non archivé ;
3. sa nature est `coup_de_main` ;
4. ce n'est pas une envie (`ticket.envie` est nul) ;
5. le membre est un des assignés ;
6. le membre est un enfant, non archivé.

Conséquences, qui suivent la conception (« Confié à un enfant ? ») :
- un parent assigné ne gagne rien, même sur un coup de main fini avec un enfant ;
- un ticket de groupe fini **sans** avoir été pris ne rapporte rien (personne n'est assigné) ;
- l'auteur du geste ne compte pas : un parent qui passe en Fait la tâche d'un enfant, depuis son téléphone, lui fait gagner son étoile. C'est « un coup de main fini **par** l'enfant », que l'enfant ait appuyé ou non ;
- pour une tâche à plusieurs (`ensemble`, ou plusieurs assignés), chaque enfant assigné en gagne une.

#### 3.1.3 Le rapprochement par ticket et par enfant

À chaque écriture d'un ticket, on compare l'étoile due **avant** et **après** l'écriture, pour chaque enfant présent dans les assignés d'avant ou d'après. Le gestionnaire tient, en mémoire, le **crédit** de chaque paire (ticket, enfant) : la somme des `montant` de ses `gain` et `retrait`.

| Avant | Après | Crédit | Mouvement |
|---|---|---|---|
| non due | due | < 1 | `gain` +1 |
| non due | due | ≥ 1 | rien (déjà crédité) |
| due | non due | ≥ 1 | `retrait` : −1 si le disponible est ≥ 1, sinon 0 avec `plancher` vrai |
| due | non due | < 1 | rien (jamais crédité : ticket fait avant le lot) |
| inchangé | inchangé | — | rien |

Ce rapprochement donne toutes les règles du brief avec un seul mécanisme :
- **gain sur un coup de main** : Fait avec un enfant assigné ;
- **pas de gain sur une tâche obligatoire** : jamais due ;
- **changement de nature après coup** : un parent passe un ticket fait de « obligatoire » à « coup de main » : gain, cause `nature`, `par` le parent ; l'inverse : retrait ;
- **changement d'assignés après coup** : un parent remplace Enfant 1 par Enfant 2 sur un ticket fait : retrait pour l'un, gain pour l'autre, cause `assignes` ;
- **retour de Fait** : retrait, cause `sortie_fait` ;
- **plancher à zéro** : le retrait ne descend jamais le disponible sous zéro, et n'entame jamais le réservé ;
- **pas de rétroactivité** : un ticket fait avant ce lot n'a pas de crédit ; le sortir de Fait ne retire rien. Le repasser en Fait rapporte une étoile, puisqu'il est refait. Cela règle le risque R15 de P1-d (tickets créés directement par un enfant avant 1.3, dont la nature migrée peut être `coup_de_main`) : seuls les passages en Fait postérieurs à ce lot comptent. Un ticket **créé directement en Fait** (par un parent ou une automatisation : un enfant ou la tablette ne le peuvent pas) compte comme un passage en Fait : le rapprochement part d'un « avant » identique mais à faire, donc non dû (relecture, tour 1, M2).

**Pourquoi un crédit par paire, plutôt que +1 et −1 à chaque passage.** Le brief permet à un enfant de déplacer ses tickets entre En cours et Fait. Sans crédit, un enfant qui a dépensé ses étoiles pourrait faire sortir un ticket de Fait (retrait à 0, au plancher) puis l'y remettre (+1), et gagner une étoile à chaque aller-retour. Avec le crédit, un retrait au plancher laisse la paire créditée, et le retour en Fait ne rapporte rien. Le retrait au plancher est quand même écrit dans le journal (montant 0, `plancher` vrai) : la trace existe, et le parent voit pourquoi rien n'a été retiré.

**Où.** Dans `KanbanManager._async_ecrire_ticket`, après le calcul du ticket et la génération de la carte suivante (P3-a), **avant** l'unique `_publier`, sans `await`. Toutes les voies y passent : glisser et boutons (`ticket/deplacer`), fiche (`ticket/modifier`), validation (`ticket/valider`), case d'une liste `todo`, action `move_ticket`. L'archivage, le désarchivage et la suppression d'un ticket ne déclenchent **pas** de rapprochement : un ticket fait archivé au bout de 14 jours, ou supprimé par un parent, garde ses étoiles (on ne punit pas un ménage de l'historique). Un ticket désarchivé puis sorti de Fait retrouve son crédit et donne un retrait.

**Réglage `etoiles_actives` à faux.** Aucune étoile n'est due, avant comme après : rien ne bouge, ni gain ni retrait. Les étoiles sont gelées. À la réactivation, rien n'est rattrapé. Les envies déjà réservées se débitent ou se remboursent toujours (3.2) ; aucune nouvelle envie n'est acceptée.

#### 3.1.4 Avec la récurrence (P3-a)

- La carte générée reçoit la nature du modèle, ou celle du projet à la génération (P3-a, inchangé). Elle ne rapporte rien à sa création.
- Passée en Fait, elle suit 3.1.2 : `tour_de_role` récompense l'enfant de la carte, `ensemble` chacun des enfants assignés, `premier` l'enfant qui l'a prise (« C'est moi »).
- **Une publication** contient, dans l'ordre : le ticket fait (`ticket MODIFIE`), la carte suivante (`ticket CREE`), la règle (`recurrence MODIFIE`), puis un changement `etoiles` par enfant touché. Une seule sauvegarde.
- Une carte sautée (supprimée ou archivée sans être faite) ne rapporte rien.
- Une carte remise de Fait à En cours (question Q3 de P3-a) perd son étoile ; la carte suivante, déjà créée, reste. Refaite, elle ne rapporte rien de plus si le retrait était au plancher, et une étoile sinon.

#### 3.1.5 Le total de la semaine

`semaine(enfant) = Σ montant` des `gain` et `retrait` de l'enfant datés depuis le **lundi 0 h, heure locale de HA** (`projections.debut_semaine`, déjà utilisé par `fait_semaine`), ramené à 0 s'il est négatif.
- Les corrections, réservations, débits et remboursements ne comptent pas : la semaine dit « ce que j'ai gagné en aidant ».
- Un retrait cette semaine d'une étoile gagnée la semaine dernière diminue le total de cette semaine (d'où le plancher d'affichage à 0).
- Le compte publié porte `semaine_fin` : l'instant du lundi suivant, 0 h locale. Passé cet instant, le panneau affiche 0 sans attendre de nouvel événement. Le capteur se recalcule à cet instant (horloge de `entites.py`, déjà programmée pour le lundi).

#### 3.1.6 La correction par un parent

`etoiles/corriger` ajoute une `correction` de `montant` ±n (1 à 999, jamais 0) au disponible d'un **enfant** (actif ou archivé), ou de tout membre qui a un compte publié (un enfant passé parent garde ses étoiles ; relecture, tour 1, M4), avec un `motif` facultatif (200 caractères au plus) et `par` = le parent. Un montant positif est toujours accepté ; pour un montant négatif, le disponible affiché (au plancher de 0) qui en résulte doit rester ≥ 0, sinon la commande est refusée (`invalid_format`, champ `montant`, « Au plus −N : le solde ne descend pas sous zéro. » ; relecture, tour 1, M3). Le réservé ne se corrige pas : il suit les envies.

#### 3.1.7 Le chargement

- Le journal est lu ligne à ligne (`MouvementEtoiles.from_dict`). Un journal illisible (type inconnu, champ manquant) lève `ErreurValidation`, et le fichier n'est pas réécrit, comme pour les autres collections.
- Les comptes et les crédits sont recalculés. Un compte négatif (fichier modifié à la main) est gardé tel quel, journalisé en avertissement, et affiché à 0. Le plancher s'applique aux mouvements suivants.
- Un mouvement qui vise un membre ou un ticket disparu reste lisible.

### 3.2 Les envies

#### 3.2.1 Le modèle

Une envie est un **ticket en Idées** qui porte un champ `envie` (conception, section 6 : « envie : oui / non ») :

```json
"envie": {"membre": "enfant_1", "prix": 5, "etat": "reservee"}
```

- `membre` : l'enfant qui paie ;
- `prix` : le prix au moment de la proposition. Un parent qui change ensuite le prix ne change pas les envies en attente : on débite ou on rembourse exactement ce qui a été réservé ;
- `etat` : `reservee`, `debitee` ou `remboursee`.

Le champ est **géré par l'intégration** : il est absent de tous les schémas de `ticket/creer` et `ticket/modifier` (clé inconnue refusée) et des actions, comme `recurrence_id`. Règle croisée ajoutée à `Ticket.valider` : une envie `reservee` est forcément en Idées.

#### 3.2.2 Le cycle

| Geste | Effet, dans la même écriture et la même publication |
|---|---|
| `envie/proposer` par un enfant (3.4) | contrôles (3.3) ; disponible ≥ prix, sinon `etoiles_insuffisantes` et **rien n'est écrit** ; ticket créé en Idées : titre, picto, projet, `assignes = [enfant]`, `cree_par = enfant`, nature `obligatoire`, `envie = {enfant, prix, reservee}` ; mouvement `reservation` (cause `envie`) |
| Le ticket quitte Idées, par **n'importe quelle voie** (`ticket/valider`, glisser d'un parent, fiche, action `move_ticket`) | si `reservee` : mouvement `debit` (cause `validee`, `par` le parent), `etat = debitee`, et la nature reste `obligatoire` (une envie validée ne rapporte jamais d'étoile, et la règle de P1-d qui donne la nature du projet à la sortie d'Idées ne s'applique pas aux envies) |
| `ticket/ecarter`, `ticket/archiver`, `ticket/supprimer`, retrait d'un élément `todo`, archivage en lot | si `reservee` : mouvement `remboursement` (cause `ecartee`, `archivee` ou `supprimee`), `etat = remboursee` |
| Envie `debitee` remise dans Idées, puis écartée | rien n'est rendu (question Q3) ; un parent peut corriger le solde |
| Désarchiver une envie `remboursee` | elle revient en Idées sans rien réserver ; validée ensuite, elle ne coûte rien : un parent l'a choisie |

Le débit se fait dans `_async_ecrire_ticket` (transition `actuel.statut == idee` et `ticket.statut != idee`), le remboursement dans `async_archiver_ticket`, `async_archiver_tickets` et `async_supprimer_ticket`. Les deux suivent l'invariant de concurrence (aucun `await` avant `_publier`).

**Défensif.** Si le réservé de l'enfant est inférieur au prix au moment du débit ou du remboursement (fichier modifié à la main), on ne prend que ce qui est réservé, et un avertissement est journalisé.

**Concurrence.** Deux propositions rapides (double appui) sont deux envies distinctes : chacune contrôle le disponible dans le même tour de boucle que son écriture. La seconde est refusée s'il ne reste pas assez d'étoiles. Le panneau désactive le bouton pendant l'envoi.

#### 3.2.3 Le titre, le picto et le projet

- Le **picto est obligatoire** : c'est ce que l'enfant a choisi. Le **titre** est envoyé par le panneau : le titre de la suggestion (« Choisir le film du vendredi »), ou le libellé du picto pour « Une autre envie », ou ce qu'un grand a tapé.
- Le **projet** est envoyé par le panneau : `quotidien` s'il existe et n'est pas archivé, sinon le projet par défaut de la fiche (`projetParDefaut`). Un parent le change à la validation s'il le faut.

### 3.3 Les droits

#### 3.3.1 La matrice

| Geste | Parent lié, admin non lié | Système (action sans utilisateur) | Enfant (compte lié, ou tablette avec un enfant choisi) | Écran sans enfant choisi | Lecteur, Supervisor, membre archivé |
|---|---|---|---|---|---|
| `envie/proposer` | refus : « Une envie se propose par un enfant. » (conception, section 8 : « Proposer une envie : parent non ») | aucune action ne le permet | oui, pour lui-même | refus : « choisissez d'abord l'enfant » | refus : lecture seule |
| Valider ou écarter une envie | oui (commandes existantes) | oui (`move_ticket` vers À faire débite) | refus (P1-b) | refus | refus |
| `etoiles/corriger` | oui, sur un enfant | aucune action | refus : « Seul un parent peut corriger les étoiles. » | refus : « choisissez d'abord l'enfant » | refus |
| `etoiles/journal` (lecture) | oui, tous les enfants | — | son propre journal seulement | refus | refus |
| Lire les comptes (instantané, événements) | tous les enfants | — | le sien seulement | **tous les enfants** (3.3.2) | aucun |
| Choisir l'avatar d'un membre (`membre/creer`, `membre/modifier`) | oui (P1-d) | — | refus (P1-d) | refus | refus |
| `etoiles_actives`, `prix_envie`, `boite_a_idees` (`reglages/modifier`) | oui (P1-d) | — | refus | refus | refus |
| Proposer une idée | oui | oui | oui, sauf boîte fermée (3.5) | oui, sauf boîte fermée | refus |

- Nouvelles fonctions de `droits.py` : `verifier_envie(acteur, reglages)`, `verifier_correction(acteur)` (passe par `verifier_parent`, message ajouté à `_MESSAGES_PARENT`), `verifier_journal(acteur, membre_id)` et `etoiles_visibles(acteur, membres) -> frozenset[str] | None` (None : tous).
- Rien ne change pour les gestes existants : un enfant ne déplace que ses tickets, ne modifie aucun champ, ne choisit jamais la nature (forcée à `obligatoire` à la création). **Les étoiles ne sont jamais un droit** : ce sont des conséquences, calculées par le serveur, de gestes déjà contrôlés. Aucune commande ne permet à un client de poser un mouvement, sauf `etoiles/corriger` (parents).
- Contournements examinés :
  - **aller-retour Fait ↔ En cours** : sans effet grâce au crédit par paire (3.1.3) ;
  - **un enfant qui s'assigne un coup de main d'un autre** : impossible, il ne change pas les assignés ; il ne prend que les tickets de son groupe (P1-b) ;
  - **création directe d'un coup de main** (option activée) : la nature est forcée à `obligatoire` ;
  - **envie sans payer** : `envie` n'est dans aucun schéma ; une idée ordinaire validée n'est pas une envie et ne coûte rien (c'est voulu : « les idées ordinaires restent gratuites ») ;
  - **une automatisation** (système) peut faire gagner des étoiles en passant un coup de main en Fait, comme le panneau : c'est le droit d'un parent (décision du 30/11/2026). Le guide de mise en service rappellera la mise en garde de la conception sur `automation.trigger`.

#### 3.3.2 Ce que voit la tablette

Sur la tablette, choisir un avatar n'est pas une authentification : n'importe qui peut toucher l'avatar de sa sœur (R3 de P1-b, accepté le 28/11/2026). Filtrer côté serveur les comptes envoyés à l'écran partagé ne protégerait donc rien. **L'écran partagé reçoit les comptes de tous les enfants**, et le panneau n'affiche que celui de l'enfant choisi (« une fois le sélecteur passé »). Le filtrage serveur s'applique là où il protège quelque chose : un compte d'enfant lié ne reçoit que le sien, un lecteur aucun.

### 3.4 L'API WebSocket

**36 commandes** : les 33 de P3-a, plus trois. **Le protocole reste 1** : tout est additif. Le panneau de P3-a ignore la clé `etoiles` et la collection `etoiles` (branche `default` de `appliquerUn`).

**Instantané (`tableau`, `subscribe`).** Nouvelle clé `"etoiles": {<membre_id>: compte, …}`, **filtrée** par `etoiles_visibles` (3.3) : elle n'est plus dans `KanbanManager.instantane()` mais ajoutée par `websocket._instantane`, qui connaît l'acteur.

```json
{"membre_id": "enfant_1", "disponible": 9, "reserve": 5, "semaine": 4,
 "semaine_fin": "2026-12-07T00:00:00+01:00"}
```

**Événements.** Nouvelle collection `etoiles` : un changement `modifie` par enfant touché, `id` = l'enfant, `objet` = son compte, plus `mouvements` (les mouvements de cette publication, forme de `etoiles/journal`). Dans `_subscribe`, l'écouteur **filtre** ces changements par abonné : l'acteur est recalculé à chaque publication (`requete.acteur()`), pour suivre un changement de rôle ou d'écran. Un événement dont il ne reste aucun changement n'est pas envoyé.

Les tickets portent le champ `envie` (lecture), les membres `avatar_kawaii`, les réglages `etoiles_actives` et `prix_envie`.

| Commande | Champs | Réponse | Droits |
|---|---|---|---|
| `envie/proposer` | `titre` (texte, 1 à 200), `picto` (obligatoire, règle de P1-d), `projet` (identifiant), `au_nom_de` | `{ticket, etoiles}` (le compte de l'enfant) | enfant (3.3) |
| `etoiles/corriger` | `membre_id`, `montant` (entier, −999 à 999, non nul), `motif` (facultatif, 0 à 200) | `{etoiles}` | parent |
| `etoiles/journal` (lecture) | `membre_id` (facultatif : tous les enfants visibles), `limite` (1 à 200, défaut 50) | `{mouvements: [...]}`, du plus récent au plus ancien | parent ; enfant lié pour lui-même |

Forme d'un mouvement :

```json
{"id": "…", "membre": "enfant_1", "type": "retrait", "montant": 0, "reserve": 0,
 "ticket_id": "…", "titre": "Mettre la table", "cause": "sortie_fait",
 "motif": null, "par": "enfant_1", "plancher": true, "le": "2026-11-30T17:02:11+00:00"}
```

**Schémas.** Fermés (clé inconnue refusée), sans coercition, messages en français et champ fautif (`champs`), comme les commandes existantes. `reglages/modifier` accepte `etoiles_actives` (booléen) et `prix_envie` (1 à 20, comme la maquette). `membre/creer` et `membre/modifier` acceptent `avatar_kawaii` (nul ou un identifiant du catalogue).

**Erreurs.**
- Pas assez d'étoiles : nouveau code **`etoiles_insuffisantes`**, avec le message « Il manque N étoiles. » et une clé `manque` (entier) dans l'objet d'erreur, comme `champs` (le panneau l'affiche en étoiles, sans texte).
- Étoiles désactivées, ou boîte à idées fermée : `conflict` (« Les étoiles sont en pause. », « La boîte à idées est fermée. »).
- Membre inconnu : `not_found` ; membre non enfant pour une correction : `invalid_format` (champ `membre_id`).
- Droits : `unauthorized`.

**Déroulé d'une commande d'écriture** (invariant de P1-b, inchangé) : schéma, entrée chargée, puis, **sans aucune attente**, acteur, contrôles, droits, écriture.

### 3.5 La boîte à idées

- **Proposer une idée** reste `ticket/creer` : depuis le formulaire enfant (3.9.6), le panneau envoie `statut: "idee"`, `titre`, `picto`, `projet` et `assignes: [enfant]` (pour que l'idée apparaisse dans la colonne « Mes idées » de son couloir), avec `au_nom_de`. Tout cela est déjà permis à un enfant (`CHAMPS_CREATION_ENFANT`). La nature est forcée à `obligatoire`, et l'idée validée prend celle du projet (inchangé).
- **`enfants_creent_directement` garde son effet** : le formulaire envoie toujours `statut: "idee"`, donc une idée reste une idée ; la fiche simplifiée de P1-d continue de créer en À faire si l'option est activée.
- **Le réglage `boite_a_idees`** (vrai par défaut, sans effet depuis P1-b, CL24) prend effet. *Repli confirmé le 01/12/2026 (question Q1)* : quand il est faux,
  - le serveur refuse, à un enfant, à l'écran partagé et à Assist, toute création qui finirait en Idées, et toute envie (`conflict`, « La boîte à idées est fermée. ») ;
  - la création directe d'un enfant (option activée, statut À faire) reste permise ;
  - les parents et les automatisations ne sont pas concernés ;
  - le panneau masque « J'ai une idée » et « Proposer une envie ».
  Le contrôle va dans `droits.verifier_creation` (qui reçoit déjà les réglages), donc s'applique aussi aux listes `todo` et à Assist.
- **Valider ou écarter** : commandes existantes. La vue « Idées à valider » est en 3.9.7.

### 3.6 Les notifications

Pas de nouveau type ni de nouveau réglage : une envie est une idée (`TypeNotification.IDEE`, réglage « Une idée ou une envie attend ma réponse »). Seuls les textes changent :

| Cas | Titre | Message |
|---|---|---|
| idée d'un enfant (inchangé) | « Kanban · Idée à valider » | « Enfant 1 propose « Jouer ». » |
| envie | « Kanban · Envie à valider » | « Enfant 1 a envie de « Choisir le film du vendredi » (5 étoiles mises de côté). » |
| tâche finie par un enfant, avec étoile | « Kanban · Tâche finie » | « Enfant 1 a fini « Mettre la table » (+1 étoile). » ; à plusieurs : « Enfant 1 et Enfant 2 ont fini « … » (+1 étoile chacun). » |

- L'étoile n'est annoncée que si un `gain` sur ce ticket figure **dans la même publication** (changement `etoiles`, champ `mouvements`) : un ticket refait sans nouvelle étoile ne l'annonce pas. Si seuls certains enfants gagnent, ils sont nommés : « (+1 étoile pour Enfant 2) ».
- Le lien reste `/kanban-familial/ticket/<id>` (P2-b, confirmé le 30/11/2026) : le panneau ouvre l'aperçu, où « Valider » et « Écarter » sont à portée de doigt.
- Jamais à l'auteur, parents actifs seulement, préférences par parent : inchangé.

### 3.7 Le capteur `etoiles_semaine`

C'est simple, donc on le fait :
- une entité `sensor.kanban_<prenom>_etoiles_semaine` par **enfant actif** (pas pour les parents) ; `unique_id` = `membre_<id>_etoiles_semaine` ;
- la valeur est `semaine(enfant)` (3.1.5) ; `state_class: measurement` (elle peut baisser avec un retrait, comme `fait_semaine`) ; pas d'unité ; icône `mdi:star` dans `icons.json` ;
- pas d'attribut de solde : la tirelire reste dans le panneau (« chaque enfant ne voit que ses étoiles ») ;
- nom traduit avec le prénom en paramètre (`translation_key` `etoiles_semaine`, comme les capteurs de P2-a) : « Étoiles de la semaine de {prenom} » ;
- créé et retiré au fil du tableau par le mécanisme de P2-a (`PlateformeKanban`, `attendus()` filtré sur le rôle enfant) : un enfant archivé ou passé parent perd l'entité ;
- recalculé à chaque publication qui contient des changements `etoiles` (la collection n'est pas dans `_COLLECTIONS_IGNOREES`), et au lundi 0 h (horloge existante).

### 3.8 Les avatars kawaii

#### 3.8.1 Le stockage : un champ à part

L'avatar actuel (`avatar`) accepte une icône `mdi:`, une URL `https://`, `/local/` ou `/api/image/` (`models.valider_avatar`). Y ranger une valeur nouvelle (« kawaii:chat ») casserait le retour arrière : la version 0.7.0 refuserait le membre, donc tout le fichier, au chargement. On ajoute donc un **champ séparé et facultatif**, `avatar_kawaii` : nul, ou l'identifiant d'un avatar du catalogue.

- À l'écriture, l'identifiant doit être dans `const.AVATARS_KAWAII` (`ErreurValidation`, champ `avatar_kawaii`).
- À la lecture, tout identifiant de la forme `[a-z0-9_-]{1,32}` est accepté : une version plus récente pourra en ajouter ; le panneau ignore un identifiant inconnu et passe au repli.
- **Ordre d'affichage** : l'avatar kawaii s'il est connu, sinon l'avatar actuel (image ou icône), sinon les **initiales** sur la couleur du membre (repli de P1-d, inchangé).
- Les Paramètres proposent un seul choix (`radiogroup`) : « Initiales » (`avatar` et `avatar_kawaii` à nul), « Avatar actuel » s'il existe (`avatar_kawaii` à nul), puis les 12 avatars (`avatar_kawaii` = l'identifiant).

#### 3.8.2 Le jeu

Douze avatars, dans le style des maquettes (SVG 120 × 120, fond transparent, cercle teinté posé par l'interface, moins de 2 Ko chacun) :

| Identifiant | Libellé (aria) | Origine |
|---|---|---|
| `renard`, `ours`, `chat`, `lapin`, `panda`, `grenouille`, `poussin`, `koala` | Renard, Ours, Chat, Lapin, Panda, Grenouille, Poussin, Koala | copiés tels quels depuis `conception/maquettes/avatars/` (dessinés pour le projet, session de conception du 28/11/2026). Les fichiers des maquettes ne sont **pas** modifiés |
| `chien`, `souris`, `pingouin`, `hibou` | Chien, Souris, Pingouin, Hibou | **à dessiner dans ce lot**, à la main, dans le même style : formes simples (ellipses, chemins courts), yeux noirs avec reflet, joues roses, palette pastel. Sans reprendre ni décalquer aucune illustration existante |

Ils vivent dans `developpement/frontend/src/avatars/<id>.svg`, importés comme textes (`?raw`, documenté par Vite) dans `src/donnees/avatars.ts`, et affichés dans `kf-avatar` par une image `data:image/svg+xml` (chaînes constantes du bundle, aucune URL externe, aucun contenu fourni par un utilisateur). Le bundle grossit d'environ 20 Ko.

#### 3.8.3 Les droits des illustrations : `developpement/frontend/CREDITS.md`

Nouveau fichier, une ligne par avatar : fichier, auteur (« dessiné pour le projet Kanban familial »), date, commit d'origine (celui qui a ajouté le fichier aux maquettes, ou celui de ce lot), licence. Les illustrations sont des œuvres originales du projet, publiées sous la **licence MIT du dépôt** ; aucune ressource tierce n'y entre. Le fichier le dit, et rappelle la règle pour toute illustration future : œuvre originale, ou licence libre compatible avec un dépôt public sous MIT (CC0, CC BY avec attribution notée ici), avec la source et la licence de chaque fichier. `custom_components/kanban_familial/frontend/LICENCES-TIERS.txt` ne change pas (aucune ressource tierce).

#### 3.8.4 Où ils s'affichent

Partout où `kf-avatar` sert déjà : cartes, couloirs, puces de filtre, sélecteur « Qui es-tu ? », aperçu, fiche, Paramètres, « Idées à valider ». Pas dans les notifications (section 2.2).

### 3.9 Le mode enfants du panneau

#### 3.9.1 Allumage et mémorisation par écran

Module pur `etat/mode-enfants.ts`. Une valeur par écran, dans `localStorage` (clé `kanban-familial:mode-enfants`) : absente (**automatique**), `"allume"` ou `"eteint"`.

| Valeur | Mode enfants |
|---|---|
| automatique | allumé si l'écran est un **écran partagé**, ou si la vue affichée est la vue par personne filtrée sur le **groupe Enfants**, ou sur un ou plusieurs membres **tous enfants** ; éteint sinon |
| `"allume"` | allumé, quelle que soit la vue |
| `"eteint"` | éteint, quelle que soit la vue |

- « Par écran » veut dire par navigateur ou par application : chaque téléphone et la tablette ont leur propre choix. Rien ne va au serveur : le mode enfants ne change **aucun droit**, il ne fait qu'habiller.
- **L'interrupteur « Mode enfants »** (maquette) est dans l'en-tête :
  - pour un **parent**, un simple appui bascule et mémorise ;
  - sur un **écran partagé**, il faut **maintenir l'appui 2 secondes** (anneau de progression, « Maintenir pour éteindre ») : un enfant qui touche l'interrupteur par mégarde ne l'éteint pas. Ce n'est pas une sécurité : éteint, l'écran garde les droits d'un enfant. *Repli confirmé le 01/12/2026 (question Q2).* ;
  - pour un **enfant lié** (compte d'enfant, cas théorique), il n'est pas affiché.
- Mode allumé, le tableau affiché est le **tableau des enfants** (3.9.2) : tous les enfants actifs, ou le seul enfant de la vue si elle n'en vise qu'un.
- Mode éteint sur l'écran partagé : l'interface de P1-c, inchangée (sélecteur puis tableau).
- La carte Lovelace (P3-c) aura son propre réglage (auto, oui, non), sur le même modèle.

#### 3.9.2 Le tableau des enfants

Nouveau composant `kf-vue-enfants`, conçu pour être repris par la carte de P3-c. Disposition de la maquette `VueEnfants` :

1. **En-tête** : titre « Le tableau des enfants », interrupteur, et pour un enfant (tablette avec un enfant choisi, ou compte lié) le gros bouton violet « J'ai une idée » (≥ 48 px).
2. **« Qui es-tu ? » compact** (écran partagé, enfant choisi) : avatars de 92 px (`radiogroup`) ; toucher un autre avatar change d'enfant ; « Ce n'est pas moi » (en-tête) revient au sélecteur plein écran. Délai de 2 minutes sans interaction : retour au sélecteur (P1-c, inchangé).
3. **Tirelire** (3.9.5), à côté.
4. **« Qui veut s'en occuper ? »** : les tickets de groupe à prendre (groupes qui comptent un enfant, sans assigné, statut À faire, En cours ou En attente) ; « Tout est pris, bravo ! » si vide ; « C'est moi » par avatar (3.9.3).
5. **Couloirs**, un par enfant : grand avatar (76 px), prénom, jauge d'en-cours (3 pastilles, « 2/3 »), pastille d'étoiles (3.9.5), bulle de félicitation (3.9.4) ; puis les colonnes.

| Statut | Colonne en mode enfants | Icône |
|---|---|---|
| `idee` | **Mes idées** | ampoule |
| `a_faire` | **À faire** | liste |
| `en_cours` | **Je m'y mets** | lecture ▶ |
| `en_attente` | **En pause**, repliée (ci-dessous) | pause ‖ |
| `fait` | **Bravo, fini !** | étoile |

**En attente → « En pause », repliée.** La colonne est **repliée** en une bande étroite (56 px : icône pause et nombre) quand aucun couloir affiché n'a de ticket en attente, et **dépliée** à la largeur normale dès qu'il y en a un (comme dans la maquette). Toucher la bande la déplie. Raison : un enfant ne met jamais une tâche en pause (il faudrait écrire un motif) ; seuls les parents le font, rarement ; la place gagnée sert aux autres colonnes sur 1280 px.

**Les gestes.** En mode enfants, **pas de glisser-déposer** : de gros boutons (≥ 48 px de haut, ≥ 48 px de large), sur les cartes du couloir de l'enfant choisi seulement (tablette), de l'enfant lui-même (compte lié), ou de tous les couloirs (parent) :

| Carte en | Bouton | Commande |
|---|---|---|
| À faire | « Je m'y mets » ▶ | `ticket/deplacer` → `en_cours` |
| Je m'y mets | « Fini ! » ★ | `ticket/deplacer` → `fait` |
| En pause | « Je reprends » ▶ | `ticket/deplacer` → `en_cours` |
| À faire, prise par cet enfant au groupe (`pris_par`) | « Pas moi » ↩ | `ticket/rendre` |
| Mes idées, Bravo fini | aucun | — |

Toucher le corps d'une carte ouvre l'aperçu (P1-c), ou la fiche pour un parent (P1-d).

**Téléphone (étroit, < 700 px).** Un couloir à la fois : une rangée d'avatars au-dessus choisit l'enfant (le sien pour un enfant lié, l'enfant choisi sur un écran partagé) ; les colonnes s'empilent, « En pause » absente si vide ; « Qui veut s'en occuper ? » en tête.

**La carte enfant** (`kf-carte-enfant`) :
- **picto en grand** (52 px ; 64 px dans « Qui veut s'en occuper ? ») : le picto du ticket (émoji, ou icône mdi), **sinon l'icône du projet** sur sa teinte (repli demandé par le brief) ;
- **coup de main** : pastille étoile en coin (`role="img"`, « Coup de main : rapporte une étoile ») et puce « +1 étoile » dans « Qui veut s'en occuper ? » ; **obligatoire** : puce épingle « à faire quand même » (sauf en Idées et en Fait) ; ces deux repères suivent `afficheEtoile`, qui exclut désormais les envies et le réglage `etoiles_actives` à faux ;
- titre (16 à 18 px, gras), puce d'échéance (« ce soir », « demain », « en retard » en orange), « avec Enfant 2 » pour une tâche à plusieurs ;
- **idée** : bord pointillé violet ; **envie** : puce « 5 ★ » et, en attente, « Demandée : papa ou maman va dire oui » (sablier) ;
- **carte récurrente** (P3-a) : petite icône de répétition (`role="img"`, « Tâche qui revient »), sans numéro ni « Prochaine » ; une carte `premier` apparaît dans « Qui veut s'en occuper ? » avec ses avatars « C'est moi » ;
- bouton d'action et « Pas moi ».

**Police et couleurs.** Pas de police externe (la maquette charge Fredoka et Nunito depuis Google Fonts) : la police du système, en gras (700 à 800), en 16 px au moins pour le texte et 22 à 34 px pour les titres. Couleurs « gaies dans le thème » : teintes calculées par `color-mix()` à partir de la couleur de chaque membre et projet et des variables du thème HA (`--kf-surface`, `--primary-color`), pour rester lisibles en thème sombre ; les couples texte et fond des puces reprennent ceux de la maquette.

**Cibles tactiles.** Dans le mode enfants, toute cible a au moins 48 × 48 px (règle CSS sur `.mode-enfants` pour `button`, `[role=radio]`, `a`).

#### 3.9.3 « C'est moi » par avatar

Sur chaque carte de « Qui veut s'en occuper ? », un bouton avatar (60 px) par **enfant actif membre du groupe du ticket**, `aria-label` « Enfant 1 s'en occupe ».

| Acteur | Toucher l'avatar de X |
|---|---|
| Écran partagé | X devient l'enfant choisi (s'il ne l'était pas), puis `ticket/prendre` au nom de X (le serveur contrôle le groupe et la limite) |
| Enfant lié | seul son propre avatar est affiché ; `ticket/prendre` |
| Parent | `ticket/assigner` avec `assignes: [X]` et le groupe gardé : le parent confie la tâche à X (un parent n'agit au nom de personne). X ne pourra pas faire « Pas moi » (pas de `pris_par`) |

#### 3.9.4 La limite et la félicitation

**Limite d'en-cours** (le serveur l'applique depuis P1-b) :
- « Je m'y mets » et « Je reprends » sont désactivés pour un enfant qui a déjà `limite_en_cours` tickets en cours (`limiteAtteinte`, P1-c) : bouton gris, icône main levée, libellé « Finis d'abord une tâche » (`aria-disabled`) ; la jauge du couloir est pleine ;
- un parent n'a pas de limite et peut la dépasser pour un enfant : ses boutons restent actifs ;
- si le serveur refuse quand même (`limite_en_cours`, autre écran plus rapide), un **message doux** s'affiche : fond jaune pâle, icône de la jauge pleine, « Termine d'abord une tâche », sans rouge ni mot « erreur ».

**Félicitation.** Quand un passage en Fait demandé **depuis cet écran** réussit :
- une bulle « Bravo ! » apparaît dans le couloir (et dans l'en-tête sur téléphone), avec « +1 étoile » si un `gain` sur ce ticket pour cet enfant est arrivé par les événements (la publication précède toujours la réponse) ; sinon « Bravo, c'est fait ! » ;
- elle est annoncée (`aria-live="polite"`) et disparaît au bout de 4 secondes ;
- **animation** : quelques étoiles qui grossissent et s'effacent, 1,2 s, transformations et opacité seulement ;
- **`prefers-reduced-motion: reduce`** : aucune animation, la bulle seule. Double garde : le composant ne pose pas la classe `animee` quand `matchMedia('(prefers-reduced-motion: reduce)').matches`, et la feuille de style coupe toute animation sous la même requête média ;
- **aucun son** (3.9.8).

#### 3.9.5 Les étoiles à l'écran

- **Qui voit quoi** : sur la tablette, seul l'enfant choisi a sa pastille d'étoiles et sa tirelire ; sans enfant choisi : « Touche ta tête pour voir tes étoiles. ». Un enfant lié voit les siennes. Un parent voit la pastille de chaque couloir. Rien n'est affiché si `etoiles_actives` est faux.
- **Tirelire** (`kf-tirelire`) : cochon, « La tirelire de Enfant 1 », le disponible en grand, « cette semaine : 4 » (0 passé `semaine_fin`), le réservé (« 5 mises de côté ») s'il y en a, et le bouton « Proposer une envie » qui ouvre « Mes étoiles ».
- **Le manque sans texte** : sous « Proposer une envie », une rangée de `prix` étoiles, pleines pour celles que l'enfant a, grises pour celles qui manquent ; le bouton est atténué s'il manque des étoiles. L'`aria-label` le dit (« Proposer une envie : 5 étoiles, il en manque 2 »).

**Écran « Mes étoiles »** (`kf-mes-etoiles`, maquette `EtoilesA`), plein écran dans le panneau :
- « Retour », titre, et pour un parent la rangée d'avatars des enfants (sur la tablette, l'enfant choisi seulement : changer d'enfant passe par « Qui es-tu ? ») ;
- la tirelire : le disponible en grand, une grille d'étoiles (pleines : disponibles ; pâles : mises de côté ; vides : places), « Cette semaine : +4 », « 5 étoiles mises de côté pour ta demande » ;
- « Comment j'en gagne » : « Un coup de main fini = 1 étoile » et « Devoirs, instrument : à faire quand même, sans étoile » ;
- « Proposer une envie » : 4 suggestions fixes (`donnees/envies.ts`, picto émoji et titre : 📖 « Une histoire en plus ce soir », 🍨 « Choisir le dessert », 🎬 « Choisir le film du vendredi », 🛝 « Sortie au parc avec papa ou maman »), chacune avec son prix en étoiles et :
  - assez d'étoiles : « Je la veux ! » (≥ 58 px) → `envie/proposer` ;
  - pas assez : la rangée d'étoiles pleines et grises, et « Encore 2 étoiles » ;
  - déjà demandée (une envie `reservee` de même titre) : « Demandée : papa ou maman va dire oui » ;
- « Une autre envie » : le formulaire de 3.9.6, en mode envie ;
- pour un parent : les suggestions sont affichées sans « Je la veux ! » (un parent ne propose pas d'envie).

#### 3.9.6 « J'ai une idée » (et « Une autre envie »)

Composant `kf-idee-enfant`, plein écran (maquette `IdeeEnfant`), pour un enfant seulement (tablette avec un enfant choisi, ou compte lié). Indicateur d'étapes en points (`role="img"`, « Étape 2 sur 3 : pour quoi »).

1. **« C'est une idée pour… »** : 8 grandes tuiles (236 px de haut sur la tablette, 2 colonnes au téléphone), un picto émoji et un mot : 🎲 Jouer, 🌳 Sortir, 🍰 Manger, 🎬 Un film, 🖍️ Dessiner, 🐾 Un animal, 🏠 La maison, ✨ Autre chose (`donnees/idees.ts`).
2. **« Tu veux la raconter ? »** : champ facultatif « Ou écris-la (un grand peut aider) » (200 caractères), aperçu de la carte (picto, titre, avatar de l'enfant), « Pas obligé : le picto suffit, un parent complète. », gros bouton vert « J'envoie » (96 px). Pas de micro (dictée hors lot).
3. **« Ton idée est partie ! »** : « Papa ou maman va la regarder. », « Une autre idée », « Retour au tableau ».

Envoi :
- **idée** : `ticket/creer` (3.5), titre = le texte saisi, sinon le mot du picto (« Jouer ») ; projet deviné : `maison` pour « La maison », `quotidien` pour les autres, avec repli sur le projet par défaut s'ils n'existent pas ou sont archivés ;
- **envie** (depuis « Une autre envie ») : l'en-tête montre le prix, l'étape 3 dit « Demandée : papa ou maman va dire oui », et l'envoi est `envie/proposer`. Sans assez d'étoiles, « J'envoie » est remplacé par la rangée d'étoiles du manque.
- L'étape « C'est qui ? » de la maquette n'existe pas : l'enfant est déjà choisi.
- Retour au sélecteur (délai, « Ce n'est pas moi ») : le formulaire se ferme sans rien envoyer (comme la fiche, CL6 de P1-c).

#### 3.9.7 « Idées à valider »

Pour les parents (lié ou admin non lié), sur téléphone d'abord :
- un bouton **« À valider »** avec le nombre d'idées et d'envies en attente, dans l'en-tête du panneau (masqué à 0) ; il ouvre l'écran `kf-idees-a-valider` ;
- une ligne par idée, la plus ancienne d'abord : avatar de l'auteur (ou « la tablette », ou « Assist »), picto en grand, titre, projet, « Idée d'Enfant 1 » ou « **Envie d'Enfant 1 · 5 étoiles** » (maquette `Mobile`) ;
- **idée** : « Valider » (avec un petit choix étoile ou épingle, prérempli par la nature du projet, envoyé dans `ticket/valider`), « Écarter » (confirmation de P1-c), « Ouvrir » (fiche, pour compléter le titre ou le projet avant de valider) ;
- **envie** : « Oui » (« 5 étoiles seront prises dans la tirelire d'Enfant 1 ») et « Pas maintenant » (« Les 5 étoiles reviennent à Enfant 1 »), libellés de la maquette `Mobile` ; pas de choix de nature ;
- la liste se met à jour par les événements ; « Rien à valider. » quand elle est vide ;
- le bloc « À valider » de « Mes tâches » (`kf-a-valider`, P1-c) reçoit les mêmes lignes.

#### 3.9.8 Le son : proposition pour plus tard

Non livré dans ce lot. Proposition : un réglage **par écran** « Son de félicitation », désactivé par défaut, à côté de l'interrupteur du mode enfants ; un son court (deux notes, 300 ms, volume bas) synthétisé par l'API Web Audio, sans fichier ni licence ; jamais joué si l'onglet est en arrière-plan.

### 3.10 Les Paramètres

- **Membres** : le bloc « Avatars kawaii · bientôt » devient la grille de 3.8.1 (composant `kf-choix-avatar` : 8 colonnes sur bureau, 4 au téléphone, boutons ronds de 44 px au moins, `aria-label` et `title` = le libellé, coche sur la couleur du membre). Aide : « Le cercle prend la couleur du membre. ».
- **Options** (`kf-param-options`) : trois réglages de plus, dans l'ordre de la maquette :
  - « Boîte à idées » (« Tout le monde propose, un parent valide ou écarte. ») ;
  - « Étoiles en mode enfants » (« Un coup de main fini rapporte une étoile. Chaque enfant ne voit que les siennes. ») ;
  - quand elles sont actives, l'encadré jaune « Prix d'une envie » avec « − » et « + » (1 à 20 ; `aria-label` « Moins cher », « Plus cher »).
- **Tirelires** (nouvelle carte `kf-param-etoiles`, sous « Options », visible si au moins un enfant existe) : une ligne par enfant (archivés à part, repliés) avec avatar, disponible, réservé, semaine ; « Corriger » ouvre une correction en ligne (− et +, motif facultatif, aperçu « 9 → 7 », « Enregistrer ») ; « Historique » déplie les 20 derniers mouvements (`etoiles/journal`) : date, type en clair (« +1 · Mettre la table », « −1 · ressortie de Fait », « 0 · ressortie de Fait (tirelire vide) », « −5 réservées · Choisir le film », « Correction +2 · anniversaire », avec l'auteur).

---

## 4. Modèle et migration (Store 1.7)

### 4.1 `const.py`

```python
# 1.7 (lot P3-b) : avatar_kawaii des membres, envie des tickets, journal
# mouvements_etoiles, réglages etoiles_actives et prix_envie.
STORAGE_MINOR_VERSION = 7

REGLAGES_PAR_DEFAUT = {..., "etoiles_actives": True, "prix_envie": 5}
PRIX_ENVIE_MAX: Final = 20
CORRECTION_ETOILES_MAX: Final = 999
JOURNAL_ETOILES_MAX: Final = 200
MOTIF_CORRECTION_MAX: Final = 200
AVATARS_KAWAII: Final = ("renard", "ours", "chat", "lapin", "panda", "grenouille",
                         "poussin", "koala", "chien", "souris", "pingouin", "hibou")
ERR_ETOILES_INSUFFISANTES: Final = "etoiles_insuffisantes"
CLE_CAPTEUR_ETOILES: Final = "etoiles_semaine"

class TypeMouvement(StrEnum):   # gain, retrait, reservation, debit, remboursement, correction
class EtatEnvie(StrEnum):       # reservee, debitee, remboursee
class CauseMouvement(StrEnum):  # fait, sortie_fait, nature, assignes, envie, validee,
                                # ecartee, archivee, supprimee, correction
```

Ces énumérations sont **nouvelles**, dans des champs nouveaux : une version antérieure ne les lit pas. Le contrat du Store est respecté (aucune valeur ajoutée à une énumération existante).

### 4.2 `models.py`

| Classe | Champ | Type et défaut | Lecture |
|---|---|---|---|
| `Membre` | `avatar_kawaii` | `str \| None = None` | `[a-z0-9_-]{1,32}` ; le catalogue est contrôlé à l'écriture par le gestionnaire |
| `Envie` (nouvelle) | `membre`, `prix`, `etat` | `str`, `int ≥ 1`, `EtatEnvie` | `Envie.lire` (objet ou None) |
| `Ticket` | `envie` | `Envie \| None = None` | `Envie.lire(d.get("envie"))` ; règle croisée : `reservee` ⇒ statut `idee` |
| `MouvementEtoiles` (nouvelle) | `id`, `membre`, `type`, `montant`, `reserve`, `ticket_id`, `titre`, `cause`, `motif`, `par`, `plancher`, `le` | voir 3.1.1 ; `montant` et `reserve` entiers signés (±`_ENTIER_MAX`), `plancher: bool = False` | `from_dict` ; `as_dict` |
| `Reglages` | `etoiles_actives`, `prix_envie` | `bool = True`, `int = 5` (minimum 1 à la lecture) | comme les autres réglages |

### 4.3 Migration 1.6 → 1.7 (`storage.py`)

```python
def _migrer_1_7(donnees):
    """1.6 -> 1.7 (idempotente) : étoiles, envies, avatars kawaii (lot P3-b)."""
    membres : setdefault("avatar_kawaii", None)
    tickets : setdefault("envie", None)
    setdefault("mouvements_etoiles", [])       # liste ; une valeur non-liste est laissée telle quelle
    reglages : setdefault("etoiles_actives", True) ; setdefault("prix_envie", 5)
MIGRATIONS = {..., (1, 7): _migrer_1_7}
```

**Aucune étoile rétroactive** : le journal part vide, et les tickets déjà faits n'ont pas de crédit (3.1.3).

**Retour arrière vers 0.7.0 (Store 1.6).** 0.7.0 relit le fichier 1.7 (mineure plus récente acceptée, champs inconnus ignorés), puis le réécrit en 1.6 à la prochaine écriture : **le journal, l'état des envies et les avatars kawaii sont perdus**. Au retour en 0.8.0, la migration repasse : tirelires à 0, envies redevenues des idées ordinaires (rien à rembourser), avatars en repli (risque R1). Le guide de mise en service (P4) recommandera une sauvegarde de HA avant une mise à jour.

### 4.4 Module pur `etoiles.py` (nouveau, sans `hass`)

```python
@dataclass(frozen=True, slots=True)
class CompteEtoiles:
    membre_id: str
    disponible: int
    reserve: int
    semaine: int
    semaine_fin: datetime
    mouvements: tuple[MouvementEtoiles, ...] = ()   # ceux de la publication
    def as_dict(self) -> dict[str, Any]: ...

def etoile_due(ticket: Ticket | None, membre: Membre | None, reglages: Reglages) -> bool: ...
def enfants_concernes(avant: Ticket | None, apres: Ticket, membres: Mapping[str, Membre]) -> list[str]: ...
def cause_transition(avant: Ticket, apres: Ticket) -> CauseMouvement: ...  # statut, puis nature, puis assignes
def rapprocher(avant: Ticket, apres: Ticket, *, membres, reglages, credits, disponibles,
               par: str | None, maintenant: datetime) -> list[MouvementEtoiles]: ...
def totaux(journal: Iterable[MouvementEtoiles]) -> tuple[dict[str, int], dict[str, int], dict[tuple[str, str], int]]:
    """(disponibles, reserves, credits par (ticket, membre))."""
def semaine(journal: Iterable[MouvementEtoiles], membre_id: str, lundi: datetime) -> int: ...
```

### 4.5 Gestionnaire (`manager.py`)

| Changement | Détail |
|---|---|
| `_charger`, `_serialiser`, `_initialiser` | lecture et écriture de `mouvements_etoiles` (liste) ; calcul de `_disponibles`, `_reserves`, `_credits` |
| `instantane()` | sans les étoiles (ajoutées et filtrées par `websocket._instantane`) |
| `_CHAMPS_MEMBRE` | + `avatar_kawaii`, contrôlé contre `AVATARS_KAWAII` |
| `_appliquer_mouvements(mvts) -> list[Changement]` | ajoute au journal, met à jour totaux et crédits, renvoie un changement `etoiles` par enfant (compte et mouvements) ; **sans publier** |
| `_async_ecrire_ticket` | après la génération P3-a : débit d'une envie qui quitte Idées (`envie.etat`, nature gardée), puis `etoiles.rapprocher` ; changements `etoiles` en fin de lot ; un seul `_publier` |
| `async_archiver_ticket`, `async_archiver_tickets`, `async_supprimer_ticket` | remboursement d'une envie `reservee`, même publication |
| **nouvelle** `async_proposer_envie(enfant_id, titre, picto, projet, *, origine)` | contrôles (réglage, boîte, projet actif, disponible ≥ prix), ticket et `reservation` en une publication ; lève `EtoilesInsuffisantes(manque)` |
| **nouvelle** `async_corriger_etoiles(membre_id, montant, motif, *, par, origine)` | membre enfant, plancher, une publication |
| **nouvelles** `compte_etoiles(membre_id, maintenant)`, `comptes_etoiles(ids, maintenant)`, `journal_etoiles(membre_ids, limite)` | lectures |
| `_references_membre` | + nombre de mouvements : un enfant qui a des étoiles a un historique (suppression refusée, archivage proposé) |
| `async_modifier_reglages` | bornes de `prix_envie` (1 à 20) |

`exceptions.py` : `EtoilesInsuffisantes(KanbanError)` avec l'attribut `manque`, traduite par `websocket._traduire` en `etoiles_insuffisantes`.

---

## 5. Critères d'acceptation

**Stockage et modèle**

- **CA1 : Store 1.7.**
  - Un fichier 1.6 passe en 1.7 avec les valeurs de 4.3 ; l'étape est idempotente.
  - Un fichier 1.1 passe en 1.7 par toutes les étapes ; une mineure 1.8 est acceptée telle quelle ; le premier démarrage écrit en 1.7.
  - Un journal illisible (type inconnu) est refusé sans réécriture du fichier ; un compte négatif est chargé et affiché à 0.
- **CA2 : modèle et version.**
  - `Membre.avatar_kawaii`, `Ticket.envie` (règle `reservee` ⇒ Idées), `MouvementEtoiles`, `Reglages.etoiles_actives` et `prix_envie` se lisent et s'écrivent ; un identifiant d'avatar hors catalogue est refusé à l'écriture et accepté à la lecture.
  - Le manifeste et `package.json` passent en 0.8.0 ; hassfest reste vert.

**Étoiles**

- **CA3 : gain.** Un coup de main assigné à un enfant actif qui passe en Fait lui rapporte +1, par chacune des voies : `ticket/deplacer`, `ticket/modifier`, `ticket/valider` direct, case `todo`, action `move_ticket`. Rien pour : une tâche obligatoire, un parent assigné, un ticket de groupe non pris, une envie, un enfant archivé, le réglage désactivé. À plusieurs enfants, chacun gagne +1.
- **CA4 : retour de Fait et plancher.**
  - Sortir de Fait retire 1 (cause `sortie_fait`).
  - Avec un disponible à 0 (ou tout réservé), le retrait vaut 0, `plancher` vrai, et le réservé ne bouge pas.
  - Après un retrait au plancher, repasser en Fait ne rapporte rien ; vingt allers-retours ne changent pas le disponible.
  - Un ticket fait avant le lot, sorti de Fait, ne retire rien.
- **CA5 : changement après coup.** Sur un ticket fait, passer la nature à `coup_de_main` donne +1 (cause `nature`, `par` = le parent) et l'inverse −1 ; remplacer l'enfant assigné donne −1 à l'un et +1 à l'autre (cause `assignes`). Archiver ou supprimer un ticket fait ne retire rien.
- **CA6 : atomicité et récurrence.**
  - Les changements `etoiles` sont dans la même publication que le ticket, après lui, et il n'y a qu'une sauvegarde.
  - Une carte récurrente `ensemble` faite donne +1 à chaque enfant ; la publication contient, dans l'ordre : ticket modifié, carte suivante créée, règle, étoiles.
  - Une carte sautée ne rapporte rien ; une carte remise de Fait à En cours perd son étoile et la carte suivante reste.
- **CA7 : semaine.** Le total compte les gains et retraits depuis le lundi 0 h locale ; un gain le dimanche à 23 h 59 compte pour la semaine finissante, un gain le lundi à 0 h 00 pour la nouvelle ; même résultat en `America/New_York` ; les corrections ne comptent pas ; `semaine_fin` est le lundi suivant, 0 h locale ; le total n'est jamais négatif.
- **CA8 : envies.**
  - `envie/proposer` crée l'envie en Idées (assignée à l'enfant, nature obligatoire, `envie.reservee`) et la réservation, en une publication.
  - Disponible inférieur au prix : `etoiles_insuffisantes` avec `manque`, et rien n'est écrit.
  - Validation par n'importe quelle voie : débit, `etat = debitee`, nature toujours obligatoire, et l'envie faite plus tard ne rapporte rien.
  - Écart, archivage, suppression ou retrait `todo` d'une envie réservée : remboursement, `etat = remboursee`.
  - Une envie débitée puis écartée n'est pas remboursée ; une envie remboursée désarchivée puis validée ne coûte rien.
  - Changer le prix ne change pas les envies réservées.
  - Réglage `etoiles_actives` faux : `conflict` ; les envies déjà réservées se débitent et se remboursent toujours.
- **CA9 : correction et journal.**
  - `etoiles/corriger` ajoute une correction tracée (`par`, `motif`) ; un résultat négatif est refusé ; `montant` 0, hors bornes ou visant un parent est refusé avec son champ.
  - `etoiles/journal` rend les mouvements du plus récent au plus ancien, `limite` respectée, avec le titre du ticket même supprimé.
- **CA10 : droits.** La matrice de 3.3.1 est respectée, profil par profil : parent lié, admin non lié, enfant lié, tablette avec et sans enfant, lecteur, Supervisor, membre archivé. Après un refus, rien n'a changé (journal, comptes, tickets, fichier, publications). `envie` est refusé par les schémas de `ticket/creer`, `ticket/modifier` et des actions.
- **CA11 : visibilité.** L'instantané et les événements contiennent les comptes de tous les enfants pour un parent et pour l'écran partagé, le seul compte de l'enfant pour un enfant lié, aucun pour un lecteur. Un événement dont tous les changements sont filtrés n'est pas envoyé. Le filtre suit un changement de rôle sans réabonnement.
- **CA12 : historique.** Un enfant qui a des mouvements d'étoiles ne se supprime pas (on propose de l'archiver) ; archivé, il garde ses comptes et ne gagne plus rien.

**Boîte à idées, notifications, capteur, API**

- **CA13 : boîte à idées.** Depuis l'écran partagé (au nom d'un enfant), `ticket/creer` avec `statut: idee`, picto, titre, projet et `assignes: [enfant]` crée une idée obligatoire ; un parent la valide (nature du projet, ou celle choisie) ou l'écarte. Avec `enfants_creent_directement`, l'idée reste une idée et la fiche simplifiée crée toujours en À faire. Avec `boite_a_idees` faux : refus (`conflict`) des idées et des envies d'un enfant, de l'écran partagé et d'Assist, création directe toujours permise, parents et automatisations non concernés (repli Q1).
- **CA14 : notifications.** Une envie envoie « Kanban · Envie à valider » avec le prix, au type `idee` (réglage et préférences respectés, jamais à l'auteur). « Tâche finie » ajoute « (+1 étoile) » seulement si un gain sur ce ticket est dans la publication, et nomme les enfants récompensés s'ils ne le sont pas tous.
- **CA15 : capteur.** `sensor.kanban_<prenom>_etoiles_semaine` existe pour chaque enfant actif et pas pour un parent ; il suit gains et retraits, revient à 0 le lundi 0 h locale, disparaît quand l'enfant est archivé ou passe parent ; son nom est traduit en français et en anglais.
- **CA16 : WebSocket.** 36 commandes, protocole 1 ; les trois commandes ont les schémas, réponses et erreurs de 3.4 ; `reglages/modifier` borne `prix_envie` de 1 à 20 ; `membre/modifier` accepte `avatar_kawaii`.

**Panneau**

- **CA17 : avatars.** Douze avatars, choisis dans les Paramètres (radiogroup étiqueté, initiales, avatar actuel), affichés dans les cartes, couloirs, puces, sélecteur, aperçu, fiche et « À valider » ; un identifiant inconnu passe à l'avatar actuel puis aux initiales. `CREDITS.md` liste les 12 fichiers avec leur origine et leur licence.
- **CA18 : allumage.** Le mode suit la règle automatique de 3.9.1 (écran partagé, groupe Enfants, enfants seuls) ; l'interrupteur l'éteint ou l'allume ; le choix est mémorisé par écran (`localStorage`) et relu au chargement ; sur l'écran partagé, un appui bref ne change rien et un appui de 2 s l'éteint ; un enfant lié n'a pas d'interrupteur.
- **CA19 : habillage.**
  - Colonnes « Mes idées », « À faire », « Je m'y mets », « En pause », « Bravo, fini ! » ; « En pause » repliée sans ticket en attente et dépliée sinon.
  - Picto du ticket en grand, sinon icône du projet ; étoile et « +1 étoile » sur un coup de main, épingle « à faire quand même » sur une tâche obligatoire, rien sur une envie ni avec les étoiles désactivées ; icône de répétition sur une carte récurrente, sans numéro.
  - Pas de glisser ; boutons « Je m'y mets », « Fini ! », « Je reprends », « Pas moi » selon 3.9.2, sur les seuls couloirs permis.
  - Toute cible du mode enfants a au moins 48 × 48 px (règle CSS vérifiée, et mesurée dans le navigateur pour les captures).
- **CA20 : « C'est moi ».** Sur la tablette, toucher l'avatar de X choisit X puis envoie `ticket/prendre` au nom de X ; un enfant lié n'a que son avatar ; un parent envoie `ticket/assigner` à X avec le groupe gardé.
- **CA21 : limite.** À la limite, « Je m'y mets » et « Je reprends » sont désactivés avec « Finis d'abord une tâche » et la jauge pleine ; un parent garde ses boutons ; un refus `limite_en_cours` du serveur affiche le message doux, sans rouge.
- **CA22 : félicitation.** Un passage en Fait réussi affiche « Bravo ! » (avec « +1 étoile » si le gain est arrivé) dans une zone `aria-live`, animée ; sous `prefers-reduced-motion: reduce`, aucune classe ni règle d'animation n'est active ; aucun son n'est joué (aucun `AudioContext` créé).
- **CA23 : sélecteur.** Sur l'écran partagé en mode enfants, « Qui es-tu ? » plein écran montre de grands avatars (≥ 200 px sur la tablette) et le nombre de tâches ; puis le sélecteur compact permet de changer d'enfant ; « Ce n'est pas moi » et le délai de 2 minutes reviennent au sélecteur et ferment formulaires et écrans sans rien envoyer.
- **CA24 : tirelire et « Mes étoiles ».** Disponible, réservé et semaine (0 passé `semaine_fin`) de l'enfant choisi seulement sur la tablette, de chaque enfant pour un parent ; le manque se voit en étoiles grises ; « Je la veux ! » envoie `envie/proposer` ; « Demandée » après la réservation ; un parent ne voit pas « Je la veux ! ».
- **CA25 : « J'ai une idée ».** Trois étapes ; une tuile envoie le bon picto ; titre saisi ou mot du picto ; projet deviné avec repli ; envoi au nom de l'enfant ; écran « Ton idée est partie ! » ; en mode envie, `envie/proposer` et le prix ; rien n'est envoyé si l'on revient au sélecteur.
- **CA26 : « Idées à valider ».** Bouton avec le nombre, liste des idées et envies (auteur, picto, « Envie d'Enfant 1 · 5 étoiles »), « Valider » avec le choix de nature, « Écarter » confirmé, « Oui » et « Pas maintenant » pour une envie avec l'annonce des étoiles, « Ouvrir », mise à jour par événement ; même contenu dans le bloc de « Mes tâches » ; utilisable à 390 × 844.
- **CA27 : Paramètres.** « Boîte à idées », « Étoiles en mode enfants » et « Prix d'une envie » (1 à 20) envoient `reglages/modifier` ; « Tirelires » montre les comptes, corrige avec motif et aperçu, refuse localement un solde négatif, et déplie le journal.
- **CA28 : livraison.** Le faux serveur de démonstration gère les trois commandes et les étoiles (moteur simplifié dans `demo/` seulement) ; captures de la section 10 ; bundle reconstruit, identique sous Linux ; READMEs à jour ; les contrôles d'accessibilité existants passent sur les nouveaux écrans.

---

## 6. Plan technique

### 6.1 Découpage : une PR, sept étapes commitées séparément

Le lot touche le stockage, le serveur et une grande partie du panneau. Pour une relecture possible, le développeur commite **par étape**, chaque étape laissant la CI verte (tests compris) :

| Étape | Contenu | CA |
|---|---|---|
| **1. Modèle et Store 1.7** | `const.py`, `models.py`, `storage.py`, `exceptions.py` ; tests de stockage et de modèle | CA1, CA2 |
| **2. Étoiles et envies côté serveur** | `etoiles.py`, `manager.py`, `droits.py`, `websocket.py` (trois commandes, instantané et abonnement filtrés, réglages, membre) ; tests | CA3 à CA13, CA16 |
| **3. Notifications et capteur** | `notifications.py`, `sensor.py`, `icons.json`, `translations/*.json`, `manifest.json` (0.8.0) ; tests | CA14, CA15 |
| **4. Avatars kawaii** | `frontend/src/avatars/*.svg` (12), `donnees/avatars.ts`, `kf-avatar.ts`, `kf-choix-avatar.ts`, `kf-param-membres.ts`, `frontend/CREDITS.md` ; tests | CA17 |
| **5. Données du panneau et mode enfants** | `api/*`, `etat/tableau.ts`, `etat/etoiles.ts`, `etat/etoile.ts`, `etat/mode-enfants.ts`, `kf-vue-enfants.ts`, `kf-carte-enfant.ts`, `kf-tirelire.ts`, `kf-felicitation.ts`, `kf-qui-es-tu.ts`, `kf-entete.ts`, panneau, `theme.ts`, `textes.ts` ; tests | CA18 à CA23 |
| **6. Idées, envies, validation, Paramètres** | `donnees/idees.ts`, `donnees/envies.ts`, `kf-idee-enfant.ts`, `kf-mes-etoiles.ts`, `kf-idees-a-valider.ts`, `kf-a-valider.ts`, `kf-param-options.ts`, `kf-param-etoiles.ts` ; tests | CA24 à CA27 |
| **7. Livraison** | démonstration, bundle, captures, READMEs, conception et brief commun (section 13) | CA28 |

### 6.2 Fichier par fichier

**Python (`developpement/custom_components/kanban_familial/`)**

| Fichier | Changement |
|---|---|
| `const.py` | 4.1 |
| `models.py` | 4.2 ; `valider_avatar_kawaii` |
| `storage.py` | `_migrer_1_7`, `MIGRATIONS` ; docstring |
| `exceptions.py` | `EtoilesInsuffisantes` |
| `etoiles.py` (nouveau) | 4.4, pur |
| `manager.py` | 4.5 |
| `droits.py` | `verifier_envie`, `verifier_correction`, `verifier_journal`, `etoiles_visibles` ; boîte fermée dans `verifier_creation` (statut final `idee` pour un enfant, un écran ou l'acteur inconnu) ; messages |
| `websocket.py` | `_instantane` (étoiles filtrées), `_subscribe` (filtre des changements `etoiles`), `_objet_en_dict` (compte), trois commandes, schémas des réglages et des membres, traduction de `EtoilesInsuffisantes` (code et clé `manque`) ; docstring « 36 commandes » |
| `todo.py`, `services.py` | rien : l'ajout `todo` (l. 285) et `create_ticket` (l. 319) passent déjà par `verifier_creation`, qui portera le contrôle de la boîte fermée |
| `notifications.py` | 3.6 : titre et message d'une envie ; gains de la publication dans « Tâche finie » (`envois_de` lit les changements `etoiles`) |
| `sensor.py` | `CompteurEtoiles` (ou `CompteurKanban` avec une clé de plus) pour les enfants actifs |
| `icons.json`, `translations/fr.json`, `translations/en.json` | entité `etoiles_semaine` ; code d'erreur si les traductions en ont |
| `manifest.json` | 0.8.0 |

**Frontend (`developpement/frontend/`)**

| Fichier | Changement |
|---|---|
| `src/api/types.ts` | `Membre.avatar_kawaii`, `Ticket.envie`, `Reglages.etoiles_actives` et `prix_envie`, `CompteEtoiles`, `MouvementEtoiles`, `Instantane.etoiles?`, collection `etoiles` |
| `src/api/client.ts` | `proposerEnvie`, `corrigerEtoiles`, `journalEtoiles` ; `prendre` au nom d'un enfant donné |
| `src/api/erreurs.ts` | `etoiles_insuffisantes` (avec `manque`) ; message doux pour `limite_en_cours` en mode enfants |
| `src/etat/tableau.ts` | `etoiles: Map<string, CompteEtoiles>` depuis l'instantané ; changements `etoiles` appliqués ; derniers gains par ticket (félicitation) |
| `src/etat/etoile.ts` | `afficheEtoile` : exclut les envies et le réglage désactivé |
| `src/etat/etoiles.ts` (nouveau) | `semaineAffichee(compte, maintenant)`, `manque(compte, prix)`, `rangeeEtoiles(compte, prix)`, `gainRecu(etat, ticketId, membreId)`, `etoilesVisibles(acteur, etat)` |
| `src/etat/mode-enfants.ts` (nouveau) | lecture et écriture de la valeur par écran, `modeEnfantsActif(valeur, moi, vue, etat)`, `colonnesEnfants`, `enPauseRepliee`, `actionCarte(acteur, ticket, etat)`, `avatarsPrise(ticket, acteur, etat)` |
| `src/etat/droits.ts` | `peutProposerEnvie`, `peutCorrigerEtoiles`, `peutProposerIdee` (boîte) |
| `src/donnees/avatars.ts`, `src/avatars/*.svg` (nouveaux) | 3.8.2 |
| `src/donnees/idees.ts`, `src/donnees/envies.ts` (nouveaux) | 3.9.5, 3.9.6 |
| `src/composants/kf-avatar.ts` | avatar kawaii en premier (3.8.1) |
| `src/composants/kf-choix-avatar.ts` (nouveau), `kf-param-membres.ts` | 3.10 |
| `src/composants/kf-vue-enfants.ts`, `kf-carte-enfant.ts`, `kf-tirelire.ts`, `kf-felicitation.ts` (nouveaux) | 3.9.2 à 3.9.5 |
| `src/composants/kf-qui-es-tu.ts` | habillage enfants (plein écran) et variante compacte |
| `src/composants/kf-entete.ts` | interrupteur (appui long sur l'écran partagé), « J'ai une idée », « À valider (N) » |
| `src/composants/kf-idee-enfant.ts`, `kf-mes-etoiles.ts`, `kf-idees-a-valider.ts`, `kf-param-etoiles.ts` (nouveaux) ; `kf-a-valider.ts`, `kf-param-options.ts`, `kf-parametres.ts` | 3.9.5 à 3.10 |
| `src/composants/contexte.ts` | `modeEnfants`, `enfantChoisi`, actions `prendre-pour`, `idee`, `etoiles` |
| `src/kanban-familial-panel.ts` | écrans `idee`, `etoiles`, `a-valider` ; mode enfants ; « C'est moi » par avatar ; félicitation ; fermeture de ces écrans au retour au sélecteur |
| `src/textes.ts`, `src/theme.ts` | textes en français ; styles `.mode-enfants` (48 px, teintes, animation et `prefers-reduced-motion`) |
| `CREDITS.md` (nouveau) | 3.8.3 |
| `demo/faux-serveur.ts`, `demo/donnees-demo.ts`, `demo/demo.ts` | 3 commandes, comptes et journal, envies ; paramètres de démonstration (section 10) |
| `README.md`, `developpement/README.md` | « Où en est le code », mode enfants, étoiles, avatars, captures P3-b |

### 6.3 Esquisses

**Rapprochement dans `_async_ecrire_ticket`** (aucune attente avant `_publier`) :

```python
lot = [self._changement_ticket(Action.MODIFIE, ticket, actuel)]
if actuel.statut != Statut.FAIT and ticket.statut == Statut.FAIT:
    lot.extend(self._generer_si_derniere(ticket, base_apres_fin=...))   # P3-a
mouvements = self._debit_envie(actuel, ticket, origine, maintenant)      # quitte Idées
mouvements += etoiles.rapprocher(actuel, ticket, membres=self._membres,
                                 reglages=self._reglages, credits=self._credits,
                                 disponibles=self._disponibles,
                                 par=origine.membre_id if origine else None,
                                 maintenant=maintenant)
lot.extend(self._appliquer_mouvements(mouvements))
self._publier(lot, origine)
await self._async_sauver()
```

`_debit_envie` remplace aussi `ticket` (état `debitee`, nature obligatoire) **avant** l'enregistrement en mémoire et le changement du ticket : le développeur place ce calcul juste après la règle « sortie de Idées » existante.

**Filtre de l'abonnement :**

```python
@callback
def sur_publication(publication: Publication) -> None:
    visibles = etoiles_visibles(requete.acteur(), manager.membres())
    evenement = evenement_changements(manager, publication, etoiles_visibles=visibles)
    if evenement is not None:
        connection.send_event(msg_id, evenement)
```

### 6.4 Points d'attention pour le développeur

- **Invariant de concurrence.** Mouvements calculés et appliqués entre le premier contrôle et `_publier`, sans `await`. `async_proposer_envie` contrôle le disponible dans le même tour que l'écriture.
- **Ordre du lot publié.** Tickets, puis règle (P3-a), puis étoiles. Les notifications lisent les gains dans la même publication.
- **Une seule horloge.** `self._maintenant()` et `_maintenant_local()` ; `semaine` et `semaine_fin` au fuseau de HA ; jamais `datetime.now()`.
- **Pas de rétroactivité.** Ne jamais créditer un ticket sans transition (pas de « rattrapage » au chargement). La création directe en Fait compte comme une transition (relecture, tour 1, M2).
- **Tests existants à adapter.** 36 commandes ; mineure 7 dans `test_storage*.py` ; instantané sans étoiles côté gestionnaire ; `test_donnees_neutres.py` (aucun prénom dans les SVG ni dans `CREDITS.md`) ; `kf-param-membres` (le bloc « bientôt » disparaît) ; `afficheEtoile`.
- **Avatars.** SVG sans script, sans lien externe, sans police : un test le vérifie sur les 12 fichiers.
- **Langue.** Les textes sont en français ; `hass.config.language` vaut `en` dans les tests (les traductions d'entités existent dans les deux langues).

---

## 7. Tests attendus

### 7.1 Tests Python

Fixtures existantes (`kanban`, `utilisateurs`, `famille`, `ClientWS`, `appeler_todo`, `appeler_action`, `telephones`, `evenements`, `freezer`). Ajouts dans `common.py` : `coup_de_main(kanban, enfant, **surcharge)` (ticket Maison assigné à un enfant) et `donner_etoiles(kanban, enfant, n)` (corrections par le gestionnaire).

| Fichier | Tests | CA |
|---|---|---|
| `test_storage_p3b.py` | 1.6 → 1.7 (valeurs, idempotence), 1.1 → 1.7, mineure 1.8 acceptée, premier démarrage en 1.7, journal illisible refusé sans réécriture, compte négatif chargé, retour arrière simulé (fichier 1.7 relu en 1.6 puis remigré : comptes à 0, aucune erreur) | CA1 |
| `test_models_p3b.py` | `avatar_kawaii` (format à la lecture), `Envie` et règle `reservee` ⇒ Idées, `MouvementEtoiles` aller-retour, réglages et bornes | CA2 |
| `test_etoiles_calcul.py` (pur) | `etoile_due` (chaque condition de 3.1.2 isolée) ; `rapprocher` : chaque ligne du tableau de 3.1.3 ; plancher et réservé intact ; anti-boucle (20 allers-retours) ; ticket sans crédit ; `cause_transition` ; `totaux` ; `semaine` (dimanche 23 h 59, lundi 0 h 00, Paris et New York, corrections exclues, plancher d'affichage) | CA3, CA4, CA5, CA7 |
| `test_etoiles_manager.py` | gain par `ticket/deplacer`, `ticket/modifier`, `ticket/valider` direct, case `todo`, `move_ticket` ; obligatoire, parent, groupe non pris, envie, enfant archivé, réglage désactivé ; ensemble ; nature et assignés après coup (`par`, cause) ; archivage et suppression d'un ticket fait sans effet ; désarchivage puis sortie de Fait ; une publication, ordre du lot, une sauvegarde ; récurrence (`ensemble`, carte sautée, Fait puis En cours) ; enfant avec mouvements non supprimable | CA3 à CA6, CA12 |
| `test_envies.py` | proposition (ticket, réservation, publication) ; insuffisant (`manque`, rien d'écrit) ; validation par chaque voie (débit, nature obligatoire, faite plus tard : aucune étoile) ; écart, archivage, suppression, retrait `todo` (remboursement) ; débitée puis écartée ; remboursée désarchivée puis validée ; prix changé entre-temps ; réglage désactivé ; deux propositions de suite | CA8 |
| `test_etoiles_websocket.py` | trois commandes : succès, réponses, schémas fermés (clé inconnue, types, bornes, `montant` 0, `picto` manquant), erreurs (`etoiles_insuffisantes` et `manque`, `conflict`, `not_found`, `invalid_format` et `champs`) ; `etoiles/journal` (ordre, limite, titre d'un ticket supprimé) ; `reglages/modifier` (`prix_envie` 0 et 21 refusés) ; `membre/modifier` (`avatar_kawaii` connu, inconnu, nul) ; `envie` refusé dans `ticket/creer` et `ticket/modifier` ; 36 commandes | CA9, CA16, CA2 |
| `test_etoiles_droits.py` | matrice de 3.3.1, profil par profil, pour chaque commande ; rien ne change après un refus ; visibilité de l'instantané et des événements par profil ; événement vide non envoyé ; changement de rôle pendant l'abonnement | CA10, CA11 |
| `test_boite_a_idees.py` | idée depuis l'écran partagé au nom d'un enfant (champs, nature, assignée) ; validation et écart ; `enfants_creent_directement` ; boîte fermée : enfant, écran, Assist (`todo` sans contexte) refusés, création directe permise, parent et action système permis | CA13 |
| `test_notifications_p3b.py` | envie (titre, message, prix, type `idee`, réglage coupé, préférence du parent, pas à l'auteur) ; « Tâche finie (+1 étoile) », sans étoile (obligatoire, refaite au plancher), deux enfants dont un seul récompensé | CA14 |
| `test_capteurs_etoiles.py` | entité par enfant actif, pas pour un parent ; valeur après gain et retrait ; lundi 0 h (`freezer`) ; archivage et changement de rôle (entité retirée) ; nom en français et en anglais | CA15 |
| Tests adaptés | 36 commandes ; mineure 7 ; instantané ; `kf` neutres | — |

**Horloge figée** : `freezer.move_to("2026-11-30 10:00:00+01:00")` avec `hass.config.async_set_time_zone("Europe/Paris")` ; bascule de semaine : `2026-12-06 23:59:00+01:00` puis `2026-12-07 00:00:00+01:00`.

### 7.2 Tests frontend (Vitest, jsdom)

| Fichier | Tests | CA |
|---|---|---|
| `avatars.test.ts` (nouveau) | 12 avatars, identifiants du serveur, SVG sans `<script>`, sans `href` externe, sans `<text>` ; `kf-avatar` : kawaii, avatar actuel, initiales, identifiant inconnu ; choix dans les Paramètres (radiogroup, envoi de `avatar_kawaii`, « Initiales » remet les deux à nul) | CA17 |
| `mode-enfants-etat.test.ts` (nouveau) | règle automatique (écran, groupe Enfants, enfants seuls, vue mixte), valeurs mémorisées, `localStorage` absent ou en erreur ; colonnes renommées ; `enPauseRepliee` ; `actionCarte` (chaque ligne de 3.9.2, couloir non permis) ; `avatarsPrise` (écran, enfant lié, parent) | CA18, CA19, CA20 |
| `vue-enfants.test.ts` (nouveau) | rendu des couloirs et colonnes ; picto en grand et repli sur le projet ; étoile, épingle, envie, récurrente ; pas de glisser ; boutons et commandes envoyées ; « C'est moi » par avatar (choix de l'enfant puis `ticket/prendre` au nom de X ; parent : `ticket/assigner`) ; limite (bouton désactivé, jauge, parent non bridé, refus serveur : message doux) ; règle CSS 48 px présente dans les styles du mode ; téléphone (un couloir, avatars) | CA19 à CA21 |
| `felicitation.test.ts` (nouveau) | bulle après Fait réussi, « +1 étoile » si le gain est reçu, sinon « Bravo, c'est fait ! » ; `aria-live` ; `matchMedia` simulé à `reduce` : pas de classe `animee` ; aucun `AudioContext` créé ; disparition après 4 s (minuteries simulées) | CA22 |
| `ecran-partage.test.ts`, `panneau.test.ts` (complétés) | interrupteur : appui bref sans effet sur l'écran partagé, appui de 2 s qui éteint et mémorise ; sélecteur habillé, variante compacte, « Ce n'est pas moi » et délai qui ferment « J'ai une idée » et « Mes étoiles » sans envoi | CA18, CA23 |
| `etoiles.test.ts` (nouveau) | `semaineAffichee` (avant et après `semaine_fin`), `manque`, `rangeeEtoiles` ; tirelire (enfant choisi seulement, parent : tous) ; « Mes étoiles » (suggestions, « Je la veux ! », manque, « Demandée », parent sans bouton) ; erreur `etoiles_insuffisantes` | CA24 |
| `idee-enfant.test.ts` (nouveau) | trois étapes ; picto et titre envoyés ; projet deviné et repli ; `au_nom_de` ; mode envie (`envie/proposer`) ; boîte fermée : bouton absent | CA25, CA13 |
| `idees-a-valider.test.ts` (nouveau) | bouton et nombre ; lignes idée et envie ; « Valider » avec nature ; « Oui » et « Pas maintenant » ; « Écarter » confirmé ; « Ouvrir » ; mise à jour par événement ; bloc de « Mes tâches » ; disposition étroite | CA26 |
| `parametres-etoiles.test.ts` (nouveau) | options (trois réglages, bornes du prix) ; tirelires (comptes, correction, aperçu, refus local d'un solde négatif, erreur serveur) ; journal déplié | CA27 |
| `etat-tableau.test.ts`, `client.test.ts`, `carte.test.ts`, `accessibilite.test.ts` (complétés) | étoiles de l'instantané et des changements ; trois méthodes du client ; `afficheEtoile` (envie, réglage) ; contrôles d'accessibilité sur les nouveaux écrans (noms accessibles, `radiogroup`, `aria-live`, `aria-disabled`) | CA11, CA16, CA19, CA28 |

---

## 8. Cas limites tranchés (du côté prudent)

| # | Cas | Décision |
|---|---|---|
| CL1 | Ticket fait avant le lot, sorti puis remis en Fait | aucun retrait (pas de crédit), puis +1 (refait) |
| CL2 | Retrait au plancher puis retour en Fait | rien (paire toujours créditée) ; le retrait à 0 reste dans le journal |
| CL3 | Retrait alors que tout le disponible est réservé pour une envie | retrait à 0 ; le réservé n'est jamais entamé |
| CL4 | Coup de main d'un enfant passé en Fait par un parent ou par une automatisation | l'enfant gagne son étoile (`par` = le parent, ou nul) |
| CL5 | Ticket de groupe fini sans avoir été pris | aucune étoile (personne n'est assigné) |
| CL6 | Ticket fait d'un enfant archivé, dont un parent change la nature | rien : un archivé ne gagne ni ne perd |
| CL7 | Enfant passé parent | ses étoiles restent ; il ne gagne plus ; son capteur disparaît ; ses envies réservées se débitent ou se remboursent normalement |
| CL8 | Envie validée puis remise dans Idées et écartée | pas de remboursement (Q3) ; correction possible |
| CL9 | Envie dont le projet est archivé avant la validation | la validation suit les règles existantes (projet archivé : un parent change le projet) ; l'écart rembourse |
| CL10 | Deux appuis rapides sur « Je la veux ! » | bouton désactivé pendant l'envoi ; côté serveur, deux envies distinctes, la seconde refusée s'il ne reste pas assez d'étoiles |
| CL11 | Retour au sélecteur pendant « J'ai une idée » | le formulaire se ferme sans rien envoyer |
| CL12 | Réglage des étoiles coupé pendant qu'une envie attend | elle se débite ou se rembourse normalement ; les étoiles et l'envie restent affichées aux parents |
| CL13 | Panneau resté ouvert le lundi à 0 h | « cette semaine » passe à 0 grâce à `semaine_fin`, sans événement |
| CL14 | Identifiant d'avatar inconnu (version plus récente, puis retour) | lisible ; le panneau passe à l'avatar actuel ou aux initiales |
| CL15 | Mode enfants allumé sur un téléphone de parent dans « Mes tâches » | le tableau des enfants s'affiche (« allumé » l'emporte sur la vue) ; l'interrupteur le rend |
| CL16 | Écran partagé, mode enfants éteint par l'appui long | interface de P1-c, droits d'un enfant inchangés |
| CL17 | « C'est moi » sur la tablette pour un ticket dont le groupe ne compte pas X | l'avatar de X n'est pas proposé ; le serveur refuserait de toute façon |
| CL18 | Correction qui viserait un parent | refusée (`membre_id` doit être un enfant) |

---

## 9. Valeurs de départ des textes (extraits)

| Clé | Texte |
|---|---|
| colonnes enfants | « Mes idées », « À faire », « Je m'y mets », « En pause », « Bravo, fini ! » |
| actions | « Je m'y mets », « Fini ! », « Je reprends », « Pas moi », « Finis d'abord une tâche » |
| groupe | « Qui veut s'en occuper ? », « Touche ta tête pour prendre la tâche. », « Tout est pris, bravo ! » |
| étoiles | « La tirelire de {prenom} », « cette semaine : {n} », « {n} mises de côté », « Proposer une envie », « Une idée, c'est gratuit », « Touche ta tête pour voir tes étoiles. » |
| félicitation | « Bravo ! +1 étoile », « Bravo, c'est fait ! » |
| limite (message doux) | « Termine d'abord une tâche » |
| repères | « +1 étoile », « à faire quand même », « Demandée : papa ou maman va dire oui » |

---

## 10. Démonstration et captures

**Démonstration** (`frontend/demo/`) :
- le faux serveur gère `envie/proposer`, `etoiles/corriger`, `etoiles/journal`, les comptes et le journal, avec un rapprochement simplifié **propre à la démonstration** ;
- données : deux enfants (Léa avec le chat, 9 étoiles, 4 cette semaine ; Inès avec le lapin, 4 étoiles), les tickets de la maquette `VueEnfants` (cabane, fournitures, piano, volcans, jouets, livre en pause, chat nourri, plantes, dents, table, chambre, couverts, jeux pour la route), une envie « Choisir le film du vendredi » en attente ;
- nouveaux paramètres : `mode=enfants`, `ecran=partage`, `enfant=<id>`, `ouvrir=idee`, `ouvrir=etoiles`, `ouvrir=a-valider`, `limite=atteinte`, `felicitation=1`.

**Captures** (`developpement/frontend/captures/P3-b/`, PNG, prénoms d'exemple seulement), à joindre à la PR, pour le guide utilisateur (d20) :

| # | Taille | Contenu |
|---|---|---|
| 1 | 1280 × 800 | tablette : « Qui es-tu ? » plein écran, grands avatars kawaii |
| 2 | 1280 × 800 | tablette : tableau des enfants, Léa choisie (couloirs, « En pause » dépliée, tirelire, « Qui veut s'en occuper ? ») |
| 3 | 1280 × 800 | tablette : « En pause » repliée, et « Je m'y mets » désactivé à la limite |
| 4 | 1280 × 800 | tablette : « Bravo ! +1 étoile » (rendu sans animation) |
| 5 | 1280 × 800 | « J'ai une idée », étape 1 (grille des pictos) |
| 6 | 1280 × 800 | « J'ai une idée », étape 2 (aperçu, « J'envoie ») |
| 7 | 1280 × 800 | « Mes étoiles » : envies, l'une demandée, une autre hors de portée (étoiles grises) |
| 8 | 1280 × 800 | Paramètres : grille des 12 avatars |
| 9 | 1280 × 800 | Paramètres : options des étoiles et carte « Tirelires » avec le journal |
| 10 | 390 × 844 | téléphone d'un parent : « À valider » avec une idée et une envie |
| 11 | 390 × 844 | téléphone : tableau des enfants (un couloir) |

Captures de bureau avec Edge sans interface (`--window-size=1280,800`), comme P3-a ; celles du téléphone dans le panneau Navigateur à 390 × 844. Pendant les captures, un petit script de la démonstration mesure les cibles du mode enfants (`getBoundingClientRect`, toutes ≥ 48 px) et l'écrit dans la console : le résultat va dans la description de la PR.

---

## 11. Risques

| # | Risque | Hypothèse et parade |
|---|---|---|
| R1 | Retour arrière en 0.7.0 : journal, envies et avatars kawaii perdus (4.3) | contrat du Store respecté (aucun refus du fichier) ; pertes documentées ; sauvegarde de HA recommandée avant une mise à jour (guide P4) |
| R2 | Une enfant touche l'avatar de sa sœur et dépense ses étoiles | accepté par R3 de P1-b (écran partagé, droits d'un enfant) ; les parents voient le journal et corrigent ; un code par enfant pourra venir si la famille le demande |
| R3 | Le panneau prédit mal « +1 étoile » | il ne prédit rien : il lit les gains publiés (3.9.4) |
| R4 | Le journal grossit sans fin | quelques mouvements par jour, soit moins de 1 Mo par an ; une purge (cumul des mouvements anciens en un report) pourra venir plus tard sans changer le format des comptes |
| R5 | La tablette reçoit les soldes de tous les enfants | voulu (3.3.2) ; un compte d'enfant lié et un lecteur sont filtrés |
| R6 | Le mode enfants mémorisé « éteint » sur un téléphone empêche l'allumage automatique | voulu (« mémorisé par écran ») ; l'interrupteur le rallume |
| R7 | Le changement de comportement de `boite_a_idees` (aucun effet depuis P1-b) surprend | défaut vrai, donc aucun changement tant qu'un parent ne le coupe pas ; question Q1 |
| R8 | Taille et charge de rendu du tableau des enfants sur une tablette modeste | composants légers (`ElementLeger`), animations en transformations seulement, `repeat` avec clés ; à mesurer sur la vraie tablette (non vérifié) |
| R9 | Couleurs de la maquette peu lisibles en thème sombre | teintes par `color-mix()` avec la surface du thème ; capture en thème sombre si le temps le permet |
| R10 | Un SVG d'avatar copié d'une collection existante | les 4 nouveaux sont dessinés à la main dans ce lot ; `CREDITS.md` engage l'origine ; le relecteur les compare au style des 8 existants |

**Non vérifié** (demande une vraie instance de HA, carte l06) :
- le mode enfants sur la vraie tablette de 10 pouces (cibles, lisibilité, performance) et dans l'app Companion ;
- la notification « Envie à valider » et « (+1 étoile) » sur un vrai téléphone ;
- le capteur `etoiles_semaine` dans un tableau de bord réel.

---

## 12. Écarts avec les maquettes (lues seulement, non modifiées)

- **E1.** La disposition « une enfant à la fois » de `Tablette.dc.html` (liste « Mes tâches », colonne « À prendre ») n'est pas dans le panneau : elle revient à la carte murale (P3-c). Le panneau suit `VueEnfants.dc.html`.
- **E2.** « En pause » est repliée quand elle est vide ; la maquette la montre toujours.
- **E3.** Dans le sélecteur compact, toucher l'avatar déjà choisi ne le désélectionne pas : on revient au sélecteur par « Ce n'est pas moi ».
- **E4.** Pas de police Fredoka ni Nunito (chargées depuis Google Fonts dans la maquette) : police du système, en gras, pour un panneau qui marche hors ligne et sans appel externe.
- **E5.** Les pictos des idées et des envies sont des émojis (le champ `picto` n'accepte qu'un émoji ou une icône mdi), et non les icônes au trait de la maquette. Le titre par défaut d'une idée est le mot du picto (« Sortir »), et non une phrase inventée (« Une sortie au parc »).
- **E6.** Pas de bouton « Je la dis » (dictée hors lot) ni d'étape « C'est qui ? » (l'enfant est déjà choisi).
- **E7.** Dans « Mes étoiles », la rangée d'avatars n'est montrée qu'aux parents ; sur la tablette, l'enfant choisi seulement.
- **E8.** Le manque d'étoiles se montre en étoiles grises **et** en texte (« Encore 2 étoiles ») ; la maquette `EtoilesA` n'a que le texte, la maquette `VueEnfants` que les étoiles.
- **E9.** Paramètres : 12 avatars (la maquette en a 8) ; « Initiales » et « Avatar actuel » restent ; pas de photo.
- **E10.** Paramètres : la carte « Tirelires » (comptes, journal, correction) n'existe pas dans la maquette ; elle est nécessaire pour « corriger un solde, avec une trace ».
- **E11.** Paramètres : l'aide de « Étoiles en mode enfants » dit « Un coup de main fini rapporte une étoile » (la maquette dit « Une tâche finie », inexact depuis le 29/11/2026).
- **E12.** Notifications : « Valider ou écarter depuis la notification » passe par le lien vers l'aperçu, sans boutons dans la notification (hors lot).
- **E13.** Pas d'avatar dans les notifications (SVG non accepté en pièce jointe).
- **E14.** Sur l'écran partagé, l'interrupteur « Mode enfants » demande un appui de 2 secondes.
- **E15.** Un bouton « À valider (N) » dans l'en-tête des parents, en plus du bloc de la maquette `Mobile`.

---

## 13. Mises à jour de la conception et du brief commun (à reporter dans la PR)

**Dans `conception/conception.html` :**
1. **Section 2**, légende de « Gagner une étoile » : « Un retrait ne descend jamais sous zéro ni n'entame les étoiles mises de côté ; une étoile n'est gagnée qu'une fois par ticket et par enfant, même si le ticket ressort de Fait puis y revient. Archiver ou supprimer un ticket fait ne retire rien. Une envie ne rapporte jamais d'étoile. Seuls les passages en Fait à partir du lot P3-b comptent. »
2. **Section 2**, légende de « Les idées et les envies » : « Une envie validée n'est plus remboursée. Le prix est celui du jour de la proposition. »
3. **Section 6**, Ticket, ligne `envie` : « l'enfant qui paie, le prix réservé, l'état (réservée, débitée, remboursée) ; géré par l'intégration (lot P3-b) ». Membre, ligne « couleur, avatar » : « avatar kawaii choisi parmi 12 (champ à part), sinon image ou icône, sinon initiales ». Étoiles : « journal en ajout seul (stockage 1.7) ; disponible et réservé calculés ; total de la semaine du lundi au dimanche, à l'heure de HA, sans les corrections ». Réglages : « `etoiles_actives` (oui par défaut) ; `prix_envie` de 1 à 20 ; `boite_a_idees` : fermée, les enfants, la tablette et Assist ne proposent plus d'idée ni d'envie ».
4. **Section 7**, Mode enfants : mémorisation par écran (automatique, allumé, éteint), appui de 2 s sur la tablette, « En pause » repliée, boutons au lieu du glisser, vue « À valider ».
5. **Section 8**, Droits : lignes « Corriger les étoiles » (parent oui, enfant non) ; phrase sur ce que reçoit la tablette (3.3.2).
6. **Section 9**, Entités : `sensor.kanban_<enfant>_etoiles_semaine`.
7. **Section 10** : P3-b livré à la fusion de la PR (par l'orchestrateur).
8. **Section 11** : les questions de la section 14, puis leur réponse ; « Décidé dans le lot P3-b » : capteur, visibilité, avatars en champ à part, pas de son, pas de boutons dans la notification.

**Dans `developpement/brief-commun.md`** (décisions du 28/11, puce « Étoiles en mode enfants », et décisions du 27/11, puce « Mode enfants ») :
9. ajouter les règles de 1. et 2., le prix de 1 à 20, la mémorisation par écran, et les réponses aux questions Q1 à Q4.

**Dans `CLAUDE.md`** : rien (la table des lots est juste).

---

## 14. Questions pour l'utilisateur

Quatre comportements ne sont pas dans les règles validées. Chacun a un **repli prudent**, appliqué par défaut, qui se change ensuite sans migration ni perte de données. L'utilisateur a **confirmé les quatre replis le 01/12/2026**, sans changement de code.

- **Q1 : que fait l'option « Boîte à idées » quand on la coupe ?**
  *Repli confirmé le 01/12/2026 :* les enfants, la tablette et Assist ne peuvent plus proposer d'idée ni d'envie ; le bouton « J'ai une idée » disparaît. La création directe d'un enfant (si l'option est activée) et tout ce que font les parents et les automatisations restent permis. L'option est active par défaut, donc rien ne change tant qu'un parent ne la coupe pas. L'autre choix : la retirer des Paramètres, puisqu'elle n'a jamais eu d'effet.
- **Q2 : comment un parent éteint-il le mode enfants sur la tablette ?**
  *Repli confirmé le 01/12/2026 :* en maintenant l'interrupteur 2 secondes ; un appui bref ne fait rien, pour qu'un enfant ne l'éteigne pas par mégarde. Ce n'est pas un verrou : éteint, l'écran garde les droits d'un enfant. L'autre choix : un petit calcul à résoudre, ou ne l'éteindre que depuis les Paramètres d'un téléphone de parent.
- **Q3 : une envie déjà acceptée, puis annulée par un parent (remise dans Idées et écartée), rend-elle les étoiles ?**
  *Repli confirmé le 01/12/2026 :* non, une fois débitées, les étoiles ne reviennent pas toutes seules ; le parent peut corriger le solde dans les Paramètres, avec un motif. L'autre choix : rembourser automatiquement.
- **Q4 : la liste des envies proposées à l'enfant est-elle fixe ?**
  *Repli confirmé le 01/12/2026 :* quatre suggestions fixes (histoire en plus, dessert, film du vendredi, parc), au même prix, plus « Une autre envie » libre avec un picto. L'autre choix : une liste que les parents composent dans les Paramètres, avec un prix par envie (un lot ultérieur, sans migration du journal).

Les autres choix de ce document (journal et crédit par ticket, plancher, visibilité sur la tablette, avatar dans un champ à part, « En pause » repliée, capteur, notifications sans boutons, pas de son) sont tranchés ici et ne demandent pas l'avis de l'utilisateur.

---

## 15. Sources

**Home Assistant et l'app Companion**
- Pièces jointes des notifications (JPEG, GIF et PNG seulement, 10 Mo au plus ; URL relative `/local/…` ou `https://`) : https://companion.home-assistant.io/docs/notifications/notification-attachments/
- Traductions d'une intégration (noms d'entités sous `entity.<domaine>.<clé>.name`, valeurs données par `translation_placeholders`) : https://contributors.home-assistant.io/core/integrations/translations/ (redirigée depuis https://developers.home-assistant.io/docs/internationalization/core/)
- Capteurs, classes d'état (`measurement` : une valeur lue maintenant, qui peut baisser ; `total_increasing` : un total qui ne fait que monter) : https://contributors.home-assistant.io/core/entities/sensor/ (redirigée depuis https://developers.home-assistant.io/docs/core/entity/sensor/)
- Déjà vérifié dans les lots précédents et repris tel quel : panneau personnalisé (P1-c), Store et migrations (P1-a, `helpers/storage.py`), plateformes d'entités dynamiques et horloge du lundi (P2-a), notifications `notify.mobile_app_*` (P2-b).

**Web**
- `prefers-reduced-motion` (valeurs `no-preference` et `reduce` ; `window.matchMedia('(prefers-reduced-motion: reduce)').matches`) : https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
- Vite, import d'un fichier comme texte (suffixe `?raw`) : https://vite.dev/guide/assets

**Projet**
- `developpement/brief-P3-b.md`, `brief-commun.md` ; analyses P1-b (R3, CL24), P1-c (sélecteur, délai), P1-d (picto, nature, avatars, R15), P2-a (membre archivé), P2-b (E6, Q3), P3-a (génération dans la même écriture, ordre du lot) ; `conception/conception.html`, sections 2, 6, 7, 8, 9 et 11 ; maquettes `VueEnfants`, `Tablette`, `IdeeEnfant`, `EtoilesA`, `Parametres` et `Mobile` ; `conception/maquettes/avatars/`.

---

## 16. Décisions de la relecture (tour 1)

Deux relecteurs : le panneau (« à corriger », deux bloquants) et le serveur (« prêt », sept mineurs). Tout est corrigé dans la branche, avec un test qui aurait détecté chaque défaut.

**Serveur**
- **M1, total de la semaine.** Le journal est en ajout seul, horodaté par l'horloge de HA : il est chronologique, sauf si l'horloge recule ou si le fichier est modifié à la main. `etoiles.OrdreJournal` le vérifie mouvement après mouvement : tant qu'aucun mouvement n'est antérieur de plus d'un jour (`MARGE_ORDRE`) à un mouvement écrit avant lui, `semaine` lit le journal à l'envers et s'arrête au premier mouvement antérieur au lundi moins un jour ; sinon elle le lit en entier (borne sûre). La forme JSON de chaque mouvement est calculée une fois, à son ajout : une sauvegarde ne resérialise plus le journal.
- **M2, ticket créé directement en Fait.** Décision de l'orchestrateur : il **rapporte** l'étoile à ses enfants assignés si c'est un coup de main, comme un passage en Fait (cause `fait`, `par` l'auteur, rien pour une automatisation). Seuls un parent ou une automatisation créent en Fait (un enfant ou la tablette ne le peuvent pas). Le rapprochement part d'un « avant » identique mais à faire, donc non dû. Une envie ne rapporte toujours rien. Corrigé dans la conception (sections 2 et 11), le brief commun et la section 3.1.3.
- **M3, correction et disponible négatif.** Un montant positif est toujours accepté ; le plancher ne se contrôle que pour un montant négatif, sur le disponible affiché (`max(0, disponible)`).
- **M4, enfant passé parent.** `etoiles/corriger` accepte tout membre qui a un compte publié (`ids_a_etoiles`) ; la carte « Tirelires » du panneau le montre.
- **M5, message de suppression d'un membre.** Seuls les compteurs non nuls, accordés (« 1 mouvement d'étoiles », « 2 tickets, dont 1 archivé »), une virgule entre eux et « et » avant le dernier.
- **M6, tests.** Changement d'heure à Paris (semaines du 19/10/2026 et du 22/03/2027 : lundi et `semaine_fin` à 0 h locale, avec le bon décalage). Retour arrière : la 0.7.0 n'est pas embarquée dans les tests (trop lourde à figer : gestionnaire, modèles, stockage) ; le test `test_fichier_1_7_relu_par_0_7_0` fige les clés que lit la 0.7.0 et vérifie que la 1.7 n'en ajoute que de nouvelles, que la migration 1.6 -> 1.7 ne change aucune valeur lue par la 0.7.0, et que ce qu'elle garderait se relit en 0.8.0. La lecture réelle par la 0.7.0 reste vérifiée à la main (script du relecteur : la 0.7.0 extraite de l'historique charge un fichier 1.7 sans erreur).
- **M7, archivage groupé.** `async_archiver_tickets` décompte les réservés au fil de la boucle : avec un fichier incohérent (deux envies réservées pour une seule étoile mise de côté), la seconde rend 0 et le réservé ne passe jamais sous zéro.

**Panneau**
- **B1, appui maintenu.** Après les 2 secondes, le clic natif qui suit (souris au relâchement, Espace au `keyup`) est ignoré : un drapeau posé quand la minuterie aboutit, consommé par ce clic, remis à zéro au `pointerdown` ou `keydown` suivant. En mode maintenu, Entrée et Espace ne cliquent pas (`preventDefault`) ; leurs répétitions ne cliquent jamais ; l'appui long au doigt n'ouvre pas le menu contextuel.
- **B2, étoiles réduites à des points.** La classe générique `.vide` du thème (marge intérieure de 10 px, `box-sizing: border-box`) touchait les étoiles manquantes et les places libres de « Mes étoiles ». Classes renommées : `manquante` (étoile), `libre` (case de la grille). Un test interdit `vide` dans la tirelire, « Mes étoiles » et « Une autre envie », et dans les styles du mode enfants. Captures 01, 02, 05, 06, 07, 10 et 11 refaites (en-tête : icônes du mineur 4).
- **Mineurs.** « C'est une idée » n'est proposé que si la boîte à idées est ouverte (sinon la fiche simplifiée crée directement) ; « Pas maintenant » sur une envie se confirme dans la ligne (« Oui, écarter », en rappelant les étoiles rendues) ; un parent garde ses vues dans l'en-tête du mode enfants et voit « Revenir à l'automatique » quand le choix de l'écran est mémorisé ; l'interrupteur porte un visage et « À valider » une ampoule (noms accessibles inchangés) ; la tirelire n'a plus le texte « Touche ta tête pour voir tes étoiles » (jamais affiché) ; « En pause » dépliée à la main se replie (bouton, et au changement d'enfant) ; l'historique d'une tirelire est relu quand le compte du membre change ; « C'est moi » est grisé pour un enfant à sa limite, avec le même retour doux au toucher ; changer d'enfant par le sélecteur compact ferme les messages en cours ; le README du panneau prévient que les pictos mdi s'affichent « • » dans la démonstration.

## 17. Décisions de la relecture (tour 2)

Verdict « prêt pour la PR », trois mineurs, tous corrigés avec un test.

- **Appui maintenu sans clic.** Le drapeau qui ignore le clic natif après un appui maintenu abouti retombe 300 ms après le relâchement (`pointerup`, `pointerleave`, `pointercancel`, `keyup`), par l'horloge du composant, si aucun clic ne l'a consommé. Un appui long au doigt qui ne produit pas de clic n'avale plus le clic suivant d'un lecteur d'écran (qui n'envoie ni `pointerdown` ni `keydown`). Le délai n'est pas nul : le clic d'un doigt peut arriver dans une tâche après `pointerup`.
- **Journal hors de l'ordre au chargement.** Un test charge un fichier dont le dernier mouvement précède de plus d'un jour celui écrit avant lui : `OrdreJournal.ordonne` est faux, le total de la semaine est juste (lecture en entier) et le journal sérialisé reprend le fichier, sans tri.
- **Légende des étoiles (conception, section 2).** « un ticket créé directement en Fait par un parent ou une automatisation », comme la section 11, le brief commun et la section 3.1.3.
