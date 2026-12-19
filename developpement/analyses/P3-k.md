# Analyse du lot P3-k : limiter le nombre d'envies par jour

Lot P3-k du Kanban familial, carte **d32**. Analyse du 19/12/2026, branche `p3k-limite-envies`, tirée de `main` en 1.7.0 (stockage 1.14, 48 commandes, protocole 1).

**Version cible : 1.8.0.** Stockage 1.14 → **1.15**, toujours 48 commandes et protocole 1.

**Méthode.** « Vérifié » veut dire lu dans le code de cette branche, avec le fichier et la ligne. « Supposé » est écrit en toutes lettres. Aucun test n'a été lancé pour cette analyse, rien n'a été essayé dans une vraie HA.

Chemins abrégés : `K/` = `developpement/custom_components/kanban_familial/`, `F/` = `developpement/frontend/src/`.

**Prénoms.** Le code et les tests gardent le jeu neutre (Parent A, Enfant 1). Les exemples d'écran reprennent la famille fictive des maquettes.

---

## 1. Contexte

Demande de l'utilisateur, le 19/12/2026 :

> on va rajouter un autre truc, un paramétrage pour les envies des enfants. On va limiter le nombre d'envies par jour via un paramètre des parents. Ils pourront set donc soit pas de limite, soit donner une limite et potentiellement le faire par enfant, ça peut être une très bonne idée.

| Décision qui s'applique | Source |
|---|---|
| Réglage de la famille « Envies par jour et par enfant » : « Pas de limite » (défaut, et valeur à la migration) ou 1 à 10 | brief P3-k |
| Réglage par enfant à trois états : « Comme la famille » (défaut), « Pas de limite », ou 1 à 10 ; celui de l'enfant l'emporte | brief P3-k |
| Dans Paramètres › Options, bloc Étoiles, près des envies ; parents seulement, par toutes les voies | brief P3-k |
| Compte chaque demande d'envie faite aujourd'hui (jour de HA), choisie ou écrite ; les idées gratuites ne comptent pas | brief P3-k |
| Contrôle et création dans la même écriture ; au-delà, erreur propre, aucune étoile mise de côté | brief P3-k |
| L'enfant comprend sans lire ; « fini pour aujourd'hui » se distingue de « pas assez d'étoiles » | brief P3-k |
| Sans limite, l'écran de l'enfant ne change pas | brief P3-k |
| PR vers `main` : ni fusion, ni tag, ni release | brief P3-k |

---

## 2. État actuel, vérifié dans le code

### Naissance et vie d'une envie

| Constat | Où |
|---|---|
| `async_proposer_envie` est le **seul** endroit qui crée une `Envie`. Aucun `await` avant `_publier` : contrôle et création sont atomiques | `K/manager.py` l. 4202-4298 ; règle l. 11-17 |
| Son seul appelant est la commande `envie/proposer` | `K/websocket.py` l. 1851-1886 |
| `verifier_envie` n'accepte que le profil enfant (compte lié, ou tablette avec un enfant choisi). Un parent et le système sont refusés | `K/droits.py` l. 696-709 |
| `envie` n'est ni dans les champs modifiables, ni dans ceux de la création d'un ticket : aucun client ne convertit une idée en envie, ni l'inverse | `K/manager.py` l. 173-197 |
| L'action `create_ticket` et les listes `todo` passent par `async_creer_ticket` : des tickets ordinaires, jamais une envie | `K/services.py` l. 372 ; `K/todo.py` l. 286 |
| La demande écrit un mouvement `reservation` au journal : enfant, ticket, date `le`, la même `maintenant` que le ticket | `K/manager.py` l. 4250, 4281-4292 |
| Écarter, archiver ou supprimer une envie réservée écrit un `remboursement` avec le même `ticket_id` ; l'envie passe à `remboursee` | `K/manager.py` l. 1098-1124, 2315-2346, 2457 |
| Une envie déjà débitée, puis écartée ou archivée, n'est pas remboursée (Q3 de P3-b) | `K/manager.py` l. 1109-1116 |
| Désarchiver n'écrit aucun mouvement : l'envie reste `remboursee` | `K/manager.py` l. 2298-2305 |
| Écarter, archiver, désarchiver et supprimer sont réservés aux parents. Désarchiver existe dans l'API, sans bouton dans le panneau | `K/websocket.py` l. 968-994 ; `K/droits.py` l. 556-558 |
| Supprimer un ticket l'efface ; son journal reste | `K/manager.py` l. 2460 |

### Comptes, droits et API

| Constat | Où |
|---|---|
| Le compte d'étoiles est envoyé au parent et à la tablette pour tous les enfants, à un enfant lié pour lui seul, à un lecteur jamais | `K/droits.py` l. 786-798 ; `K/websocket.py` l. 503-518, 611-616 |
| `semaine_fin` : passé cet instant, le panneau affiche 0 sans rien demander au serveur | `K/etoiles.py` l. 77-84 ; `F/etat/etoiles.ts` l. 27-32 |
| `membres` et `reglages` partent entiers à tous les profils, lecteur compris | `K/manager.py` l. 1207-1222 ; `K/websocket.py` l. 517 |
| `membre/modifier` ne change que les champs fournis ; un champ absent reste tel quel | `K/manager.py` l. 1408-1463 |
| Un changement `etoiles` sans mouvement est sans effet sur les notifications (la boucle ne lit que les gains) | `K/notifications.py` l. 541-545 |
| Le capteur d'étoiles ne lit que `semaine` et les attentes | `K/sensor.py` l. 152-164 |

### Panneau

| Constat | Où |
|---|---|
| `maintenant` est relu toutes les 5 minutes | `F/etat/temps.ts` l. 13 ; `F/socle/kanban-socle.ts` l. 450-455 |
| La carte murale cachée coupe cette minuterie ; visible de nouveau, elle relit `maintenant` tout de suite | `F/carte/kf-carte-murale.ts` l. 253-263 |
| Liste vide pour l'enfant : « Proposer une envie » ouvre directement l'écriture | `F/socle/kanban-socle.ts` l. 776-787 |
| Une tuile trop chère reste touchable : la confirmation courte dit « encore N » | `F/composants/kf-choix-envie.ts` l. 117-122, 156-157 |
| Code d'erreur inconnu : en français le panneau montre le message du serveur ; en anglais, « This can't be done right now. » | `F/api/erreurs.ts` l. 100-128 ; `F/textes/en.ts` l. 256 |
| `limite_en_cours` affiche en anglais « Finish a task first… » : faux pour les envies, donc à ne pas réutiliser | `F/textes/en.ts` l. 254 |

---

## 3. Périmètre

### Dans le lot

- Le réglage de la famille et celui de chaque enfant, la migration 1.15, le contrôle serveur.
- Le compte du jour dans le compte d'étoiles, et sa publication quand il change.
- L'interface enfant : « Choisis une envie », écriture libre, tirelire, « Mes étoiles », sur panneau, tablette, téléphone et carte murale.
- L'interface parent dans Paramètres › Options.
- FR et EN, tests, bout en bout, captures, maquettes, documentation, version 1.8.0.

### Hors lot

| Sujet | Pourquoi |
|---|---|
| Limite par semaine, ou report des envies non utilisées | Q4 : pas de report |
| Zéro envie par jour | Q5 : fermer la boîte à idées ou mettre les étoiles en pause |
| Limiter les idées gratuites | exclues par le brief |
| Capteur, action ou événement HA sur ce compte | pas demandé |
| Un bouton pour désarchiver | absent aujourd'hui, sans rapport |
| Refaire les vidéos | le brief l'exclut ; la PR liste celles à refaire |

---

## 4. Choix techniques

### 4.1 Les trois états : une valeur, jamais `null`

| Objet | Champ | Valeurs | Défaut |
|---|---|---|---|
| `Reglages` | `limite_envies_jour` | `"aucune"`, ou un entier de 1 à 10 | `"aucune"` |
| `Membre` | `limite_envies_jour` | `"famille"`, `"aucune"`, ou un entier de 1 à 10 | `"famille"` |

- **Champ absent du fichier :** le défaut. **Champ absent d'une commande** (panneau 1.7.0) : inchangé. `null`, booléen, 0, 11, texte inconnu : refusés (`invalid_format`, champ `limite_envies_jour`). Attention : en Python, `True` est un entier, il faut l'écarter explicitement.
- **Bornes :** l'API et le gestionnaire refusent plus de 10. La lecture du fichier accepte tout entier d'au moins 1, comme les autres réglages bornés, pour ne pas bloquer le chargement.
- **Création d'un membre :** le champ n'y est pas, comme `coups_de_main_a_verifier`. Un nouvel enfant suit la famille.
- **Enfant qui devient parent :** remis à `"famille"` dans la même écriture. Une autre valeur demandée pour un parent est refusée.
- **Enfant archivé :** la valeur est gardée et revient à la réactivation.

**Limite effective** (fonction pure) : celle de l'enfant, sauf `"famille"`, qui renvoie celle de la famille.

### 4.2 Le compte du jour vient du journal des étoiles

Le journal est la source la plus fiable : en ajout seul, il survit à la suppression et à l'archivage du ticket, et ne dépend ni de son titre, ni de son responsable, ni du prix. Rien de nouveau n'est à stocker. Les demandes faites le jour de la mise à jour comptent aussi.

> **Règle.** Compte du jour = nombre de mouvements `reservation` de l'enfant dont la date locale de HA est aujourd'hui, **moins** celles dont la place est libérée.
>
> Une place est libérée si la réservation a été remboursée **et** que son ticket n'existe plus, ou est archivé alors qu'il est encore dans Idées.
>
> Une demande est permise si la limite effective est `"aucune"` ou si le compte est inférieur à la limite.

| Ce qui arrive à la demande | Compte du jour |
|---|---|
| Acceptée (« Oui ») | la place reste prise |
| Acceptée, puis écartée, archivée ou supprimée | la place reste prise : les étoiles n'ont pas été rendues |
| « Pas maintenant », archivée ou supprimée avant réponse | la place est libérée |
| Refusée, puis désarchivée par un parent | la place est **reprise** |
| Refusée, désarchivée, puis acceptée (archivée ensuite ou non) | la place reste prise : le ticket n'est plus dans Idées |
| Refusée, désarchivée, puis écartée de nouveau | la place est libérée |
| Ramenée dans Idées après un « Oui » | inchangé : aucun remboursement |
| Titre, responsable ou prix changé | inchangé : le journal garde l'enfant qui a demandé |
| Demandée hier, refusée aujourd'hui | aucun effet aujourd'hui : seules les réservations d'aujourd'hui comptent |
| Idée convertie en envie, ou l'inverse | impossible (section 2) |

**Pourquoi un enfant ne peut pas dépasser la limite.** Une envie ne naît que par `async_proposer_envie`, qui contrôle et écrit sans `await`. Baisser le compte demande un geste de parent (écarter, archiver, supprimer). Aucun geste permis à un enfant ne libère donc une place.

**Le seul dépassement possible est un geste de parent :** refuser A, laisser l'enfant demander B, puis désarchiver A. On ne le bloque pas, car un parent dépasse déjà la limite d'en-cours (`verifier_limite_en_cours`, `K/droits.py` l. 507-549). Le compte vaut alors 2 sur 1, il reste 0, et l'enfant ne peut plus rien demander. De même, supprimer un ticket refusé, désarchivé puis accepté libère sa place : geste de parent, cas très rare, accepté.

**Coût.** Le journal est parcouru à l'envers avec arrêt au début du jour moins `MARGE_ORDRE`, comme `semaine()` (`K/etoiles.py` l. 137-168), et en entier si le journal n'est pas ordonné.

### 4.3 Les voies

| Voie | Limite ? | Pourquoi |
|---|---|---|
| « Je la demande ! » et « J'ai une autre envie », compte d'un enfant | oui, la sienne | passe par `envie/proposer` |
| Les mêmes sur la tablette ou la carte murale | oui, celle de l'enfant choisi | `au_nom_de`, même commande |
| Appel direct de l'API | oui | le contrôle est dans le gestionnaire |
| Parent, administrateur | sans objet | refusés : seul un enfant propose une envie |
| `create_ticket`, automatisation, `todo`, Assist | non | créent un ticket ou une idée gratuite |
| Modèles, tâches récurrentes | non | ne créent jamais d'envie |
| « J'ai une idée » | non | gratuite |
| Désarchiver (parent, API) | jamais refusé, mais compté | 4.2 |

**Ordre des contrôles** dans `async_proposer_envie` : tous les contrôles actuels, puis **la limite**, puis les étoiles. La limite passe avant les étoiles parce qu'en gagner n'aiderait pas. Elle passe après « Tu l'as déjà demandée. », plus précis. Le contrôle utilise la même `maintenant` que le mouvement (l. 4250) : une demande qui arrive à minuit compte pour un seul jour.

### 4.4 Le jour et minuit

- **Jour d'un mouvement :** `le` converti dans le fuseau de HA, puis sa date. On ne compte jamais 24 heures : les jours de 23 ou 25 heures sont justes.
- **Fin du jour :** prochain minuit local, en ISO avec décalage, calculé sur la date et non par ajout de 24 heures. Même forme que `semaine_fin`.
- **Écran ouvert :** passé `fin`, le panneau affiche un compte de 0, sans requête. Il le fait au prochain passage de `maintenant` : **5 minutes au plus** après minuit, et tout de suite quand la carte murale redevient visible. Cela vaut aussi quand minuit n'existe pas, puisque l'écran compare des instants.
- **Horloge de l'écran fausse :** le serveur reste juge. Un écran en avance propose trop tôt et reçoit l'erreur propre.
- **Fuseau de HA changé :** le serveur l'applique tout de suite. Un écran ouvert garde l'ancienne `fin` jusqu'au prochain compte reçu ; accepté, comme pour `semaine_fin`.

### 4.5 L'API

Le compte `etoiles` de chaque enfant gagne une clé :

```json
"envies_jour": {"faites": 1, "limite": 2, "fin": "2026-12-20T00:00:00+01:00"}
```

`limite` est la limite **effective** : `"aucune"` ou un entier. `faites` peut la dépasser. La clé est toujours présente.

| Profil | Compte du jour | Réglage propre d'un enfant (`membres`) | Réglage de la famille |
|---|---|---|---|
| Parent | tous les enfants | oui | oui |
| Tablette | tous les enfants (comme leurs étoiles) | non | oui |
| Enfant lié | le sien | non | oui |
| Lecteur, membre archivé, Supervisor | aucun | non | oui |

- **Pas de nouvelle fuite :** `limite_envies_jour` est retiré des membres envoyés aux non-parents, dans `tableau`, `subscribe` et les événements `membre`. L'acteur est recalculé à chaque publication, comme pour les modèles et les envies. Le réglage de la famille n'a rien de personnel.
- **Écriture :** `reglages/modifier` et `membre/modifier` seulement, déjà réservées aux parents par `verifier_administration`.
- **Publication :** un changement `etoiles` sans mouvement accompagne l'écriture, dans la même publication, pour chaque enfant dont `envies_jour` change sans mouvement : réglage de la famille, réglage ou rôle d'un membre, désarchivage, archivage ou suppression d'une envie déjà remboursée.

### 4.6 L'erreur

Nouvelle exception `LimiteEnvies`, code **`limite_envies`**, message « C'est tout pour aujourd'hui, reviens demain ! ».

| Panneau | Ce que voit l'enfant |
|---|---|
| 1.8.0, français ou anglais | l'état « fini pour aujourd'hui » ; si l'erreur arrive quand même, le texte traduit |
| 1.7.0 en français | le message du serveur, tel quel |
| 1.7.0 en anglais | « This can't be done right now. » : générique mais vrai, le même qu'avec `conflict` |

Un code propre ne coûte donc rien à l'ancien panneau, et le nouveau reconnaît le cas sans lire le message. Le couple code et message est la forme documentée par HA (source en section 10). `_traduire` (`K/websocket.py` l. 287-314) doit le lister, sinon l'exception deviendrait `conflict`.

### 4.7 L'interface de l'enfant

**Priorité des états d'une tuile :** « Demandée », puis « fini pour aujourd'hui », puis « pas assez d'étoiles », puis à portée.

| | Pas assez d'étoiles (inchangé) | Fini pour aujourd'hui |
|---|---|---|
| Tuile | grisée, étoiles en pointillé, « encore N » | au repos : pâle, étoiles normales, **sans pointillé ni « encore N »** |
| Toucher | ouvre la confirmation courte | inerte (`aria-disabled`) |
| « J'ai une autre envie » | active | au repos (`aria-disabled`) |
| Repère | aucun | bandeau avec une lune, jetons tous vides |

- **Les jetons :** une rangée au-dessus des envies, un jeton par envie permise. Pleins pour celles qui restent, vides pour celles déjà faites. Ce sont des ronds violets avec un cœur, pas des étoiles, pour ne pas les confondre avec la tirelire. Un jeton vide a un contour plein : le pointillé veut dire « étoile qui manque ». Rangée absente sans limite.
- **Tirelire et « Mes étoiles » :** le bouton reste touchable et ouvre l'écran qui explique. Limite atteinte, il montre la lune à la place de la rangée d'étoiles.
- **Écriture libre :** aux étapes 1 et 2, le bandeau remplace les tuiles ou « J'envoie ». Le texte tapé est gardé. L'étape 3 (« Ton envie est partie ! ») n'est jamais remplacée, même si c'était la dernière de la journée.
- **Confirmation déjà ouverte :** si la limite tombe entre-temps (autre écran, réglage changé), le bandeau remplace « Je la demande ! ». « Demandé ! » reste affiché.
- **Boîte fermée ou étoiles en pause :** les messages actuels l'emportent ; ni jetons ni bandeau.
- **Parent :** voit les jetons de l'enfant en lecture, avec son message actuel.

**Accessibilité.** Rangée de jetons en `role="img"` avec un seul texte. Bandeau dans une région `role="status"` déjà présente dans la page, pour qu'un lecteur d'écran annonce le changement. Tuiles au repos focalisables, avec la raison dans leur nom. Aucune information par la couleur seule. Texte à 4,5:1 au moins et jetons à 3:1, en thème clair et sombre. Cibles de 48 × 48 px au moins. Aucune animation.

### 4.8 L'interface des parents

Dans le bloc Étoiles, juste après « Envies proposées par les parents » :

- une liste déroulante pour la famille : « Pas de limite », 1 à 10 ;
- une par enfant actif, avec son avatar : « Comme la famille (2 par jour) », « Pas de limite », 1 à 10 ;
- un encadré « En clair » qui résume la limite de chaque enfant.

Chaque choix est enregistré tout de suite, comme dans `kf-param-verification.ts`. En cas d'erreur, la liste revient à la valeur du serveur. Aucune ligne par enfant s'il n'y a pas d'enfant actif. Le bloc est masqué quand les étoiles sont en pause, comme ses voisins.

---

## 5. Textes exacts

| Emplacement | Français | English |
|---|---|---|
| Réglage famille | Envies par jour et par enfant | Wishes per day and per child |
| Aide | Compte chaque envie demandée aujourd'hui, choisie ou écrite. Une envie refusée ne compte plus. Les idées restent gratuites et sans limite. | Counts every wish made today, picked or written. A wish you turn down no longer counts. Ideas stay free, with no limit. |
| Choix | Pas de limite | No limit |
| Choix | 1 par jour / N par jour | 1 per day / N per day |
| Titre par enfant | Pour chaque enfant | For each child |
| Choix par enfant | Comme la famille (pas de limite) / Comme la famille (N par jour) | Same as the family (no limit) / Same as the family (N per day) |
| Nom accessible de la liste | Envies par jour pour Léa | Wishes per day for Léa |
| En clair | Léa : 1 envie par jour / N envies par jour / pas de limite | Léa: 1 wish per day / N wishes per day / no limit |
| Aide sous « En clair » | Pour bloquer toutes les envies, fermez la boîte à idées ou mettez les étoiles en pause. | To stop all wishes, close the idea box or pause the stars. |
| Jetons (lecteur d'écran) | Encore 1 envie aujourd'hui, sur 2 / Encore N envies aujourd'hui, sur M | 1 wish left today, out of 2 / N wishes left today, out of M |
| Jetons, tous vides | Plus d'envie aujourd'hui | No wishes left today |
| Bandeau, erreur | C'est tout pour aujourd'hui, reviens demain ! | That's all for today, come back tomorrow! |
| Tuile au repos (nom accessible) | Choisir le dessert, 5 étoiles, c'est tout pour aujourd'hui | Choose dessert, 5 stars, that's all for today |
| Tirelire (nom accessible) | Proposer une envie : c'est tout pour aujourd'hui | Make a wish: that's all for today |
| « Mes étoiles » (nom accessible) | Choisir une envie : c'est tout pour aujourd'hui | Pick a wish: that's all for today |

Glossaire P3-f respecté : Wish, Stars, Piggy bank, Idea box. Espaces insécables et pluriels suivent les fonctions existantes des dictionnaires.

---

## 6. Critères d'acceptation

### Réglages et stockage

- **CA1.** Un parent règle la famille sur « Pas de limite » ou 1 à 10, et chaque enfant sur « Comme la famille », « Pas de limite » ou 1 à 10. La valeur de l'enfant l'emporte, dans les deux sens (plus large ou plus stricte).
- **CA2.** `null`, booléen, 0, 11 et texte inconnu sont refusés en `invalid_format` sur le bon champ, et rien n'est écrit. `"famille"` est refusé pour le réglage de la famille.
- **CA3.** Une commande sans le champ (panneau 1.7.0) laisse la valeur inchangée.
- **CA4.** Un fichier 1.14 migre en 1.15 : famille sans limite, chaque membre comme la famille. La migration est idempotente et ne touche rien d'autre. Un fichier 1.15 se relit à l'identique.
- **CA5.** Enfant lié, tablette (avec ou sans enfant), lecteur et membre archivé ne peuvent modifier aucun des deux réglages. Aucune action, entité ni option HA ne les expose.
- **CA6.** Un enfant qui devient parent perd sa limite propre dans la même écriture. Une limite propre est refusée pour un parent. Un enfant archivé puis réactivé retrouve la sienne.

### Compte et contrôle

- **CA7.** Avec une limite N, la demande N + 1 du jour est refusée par `limite_envies`. Aucun ticket, mouvement, événement ou notification n'est créé.
- **CA8.** Envies choisies et écrites comptent ensemble. Idées gratuites, tickets d'une action, de `todo` ou d'un modèle ne comptent pas.
- **CA9.** Deux demandes simultanées à une place de la limite : une seule est acceptée.
- **CA10.** « Pas maintenant », l'archivage ou la suppression avant réponse libèrent la place le jour même. Une demande acceptée la garde, même écartée, archivée ou supprimée ensuite.
- **CA11.** Désarchiver une demande refusée n'est pas refusé et reprend sa place. L'enfant ne peut plus demander si la limite est atteinte.
- **CA12.** Changer le titre, le responsable ou le prix ne change pas le compte. La limite d'un enfant n'affecte pas les autres.
- **CA13.** Limite abaissée sous le compte : les demandes faites restent, la suivante est refusée. Limite relevée : la suivante passe, le jour même.
- **CA14.** Limite atteinte et étoiles insuffisantes : l'erreur est `limite_envies`.

### Jour

- **CA15.** Le compte repart à 0 à minuit dans le fuseau de HA, sans report. Une demande à 23:59 et une à 00:00 comptent pour deux jours différents. Une demande d'hier refusée aujourd'hui ne change rien aujourd'hui.
- **CA16.** Juste les jours de 23 et de 25 heures, quand minuit n'existe pas, et après un changement de fuseau.
- **CA17.** Un panneau et une carte murale restés ouverts reviennent à l'état normal 5 minutes au plus après `fin`, sans rechargement ni requête. Une carte cachée le fait dès qu'elle redevient visible.

### API

- **CA18.** `envies_jour` est dans le compte d'étoiles (instantané, événement, réponse de `envie/proposer`) et suit la matrice de 4.5. Un enfant lié ne reçoit ni le compte ni la limite d'un autre.
- **CA19.** Un non-parent ne reçoit jamais `limite_envies_jour` d'un membre, dans l'instantané comme dans les événements. Un parent le reçoit.
- **CA20.** Changer un réglage, désarchiver, réarchiver ou supprimer une envie remboursée met à jour les écrans ouverts par la même publication, sans notification.
- **CA21.** Toujours 48 commandes et protocole 1. Un panneau 1.7.0 reçoit une erreur lisible (tableau 4.6).

### Interface

- **CA22.** Sans limite effective, les écrans de l'enfant sont identiques à la 1.7.0.
- **CA23.** Avec une limite, « Choisis une envie » montre les jetons pleins et vides, avec leur texte pour lecteur d'écran.
- **CA24.** Limite atteinte : bandeau, envies et « J'ai une autre envie » au repos, sans pointillé ni « encore N », même si les étoiles manquent aussi.
- **CA25.** Écriture libre et confirmation déjà ouvertes passent à l'état « fini » sans envoi possible. Le texte tapé est gardé. « Demandé ! » et « Ton envie est partie ! » restent affichés.
- **CA26.** Tirelire et « Mes étoiles » montrent l'état « fini » et ouvrent l'écran qui l'explique, y compris quand la liste est vide.
- **CA27.** Même comportement sur panneau, tablette, téléphone et carte murale.
- **CA28.** Accessibilité de 4.7 respectée, en thème clair et sombre.
- **CA29.** Paramètres › Options montre les deux réglages et « En clair » selon 4.8, utilisables au téléphone sans débordement.
- **CA30.** Tous les textes de la section 5 existent en français et en anglais.

### Livraison

- **CA31.** Bout en bout dans une vraie HA : limite 1, première demande acceptée, seconde refusée par le serveur, place libérée par « Pas maintenant », nouvelle demande acceptée.
- **CA32.** Version 1.8.0 partout, CHANGELOG, guides FR et EN, conception, maquettes et captures à jour ; toute la suite existante passe ; aucune date périssable dans les tests ; prénoms fictifs seulement.

---

## 7. Plan technique, dans l'ordre

### 7.1 Serveur

1. **`const.py`** : `STORAGE_MINOR_VERSION = 15` et sa ligne d'historique ; `ERR_LIMITE_ENVIES = "limite_envies"` ; `LIMITE_AUCUNE = "aucune"`, `LIMITE_FAMILLE = "famille"`, `LIMITE_ENVIES_MAX = 10` ; `limite_envies_jour` dans `REGLAGES_PAR_DEFAUT`.
2. **`models.py`** : le champ dans `Reglages` et `Membre`, avec un lecteur commun (texte permis, ou entier d'au moins 1 qui n'est pas un booléen). `Membre.valider` refuse autre chose que `"famille"` pour un parent.
3. **`storage.py`** : `_migrer_1_15`, deux `setdefault`, ajoutée à `MIGRATIONS`.
4. **`etoiles.py`** (pur, sans `hass`) :
   - `EnviesJour(faites, limite, fin)` avec `as_dict`, et `CompteEtoiles.envies_jour` ;
   - `limite_effective(membre, reglages)` ;
   - `fin_jour(maintenant)` ;
   - `envies_du_jour(journal, tickets, membre_id, maintenant, *, ordonne)`. À l'envers, le remboursement se lit avant sa réservation : un seul parcours suffit.
5. **`exceptions.py`** : `LimiteEnvies(KanbanError)`.
6. **`manager.py`** :
   - contrôle dans `async_proposer_envie`, entre la l. 4271 et la l. 4272, avec la `maintenant` de la l. 4250 ;
   - `compte_etoiles` remplit `envies_jour` ;
   - `_CHAMPS_MEMBRE` gagne le champ ; borne de 10 dans `async_modifier_reglages` et `async_modifier_membre` ; remise à `"famille"` au passage parent ;
   - `_comptes_envies_changes(avant)` : compare `(faites, limite)` avant et après l'écriture et renvoie les changements `etoiles` des enfants touchés, **sauf ceux déjà dans le lot**. Appelé par les modifications de réglages et de membre, l'archivage (simple et multiple), le désarchivage et la suppression, avant `_publier`.
7. **`websocket.py`** : schéma des deux commandes ; `LimiteEnvies` dans `_traduire` ; filtre du champ des membres dans `_instantane` et `evenement_changements`. Filtrer une **copie** du dictionnaire, jamais l'objet du gestionnaire.

Aucun `await` nouveau. `droits.py` gagne seulement un prédicat `limites_envies_visibles(acteur)` (profil parent).

### 7.2 Panneau

1. **`api/types.ts`** : `limite_envies_jour?` sur `Membre` et `Reglages`, `envies_jour?` sur `CompteEtoiles`. Absent : pas de limite.
2. **`api/erreurs.ts`** : cas `limite_envies`, dans `texteServeur` et dans `traduireErreur` (titre « Limite atteinte », déjà présent).
3. **`etat/etoiles.ts`** : `enviesDuJour(compte, maintenant)` renvoie `null` sans limite, sinon `{limite, faites, reste, fini}` ; `faites` vaut 0 passé `fin`. Source unique pour les quatre écrans.
4. **`composants/limite-envies.ts`** (nouveau) : rendu des jetons et du bandeau. Jeton et lune dans `icones-enfants.ts`, styles dans `theme-envies.ts`.
5. **`kf-choix-envie.ts`** : état de tuile `repos`, jetons, bandeau, confirmation. **`kf-idee-enfant.ts`**, **`kf-tirelire.ts`**, **`kf-mes-etoiles.ts`** : 4.7.
6. **`composants/kf-param-limite-envies.ts`** (nouveau), appelé par `kf-param-options.ts` après `<kf-param-envies>`.
7. **`textes/fr.ts`**, **`textes/en.ts`** : section 5.
8. **`demo/faux-serveur.ts`** et le moteur d'étoiles de démonstration : même règle et même erreur, avec une limite au départ par paramètre d'adresse, pour les captures.

Le socle et la carte murale ne changent pas : la minuterie et le réveil existent déjà. À vérifier par les tests.

### 7.3 Maquettes, documentation et version

- **`EnviesEnfant.dc.html`** : jetons, état « fini », bouton « Limite atteinte » dans le bandeau « Hors maquette ». Le cadre reste à 1280 × 800 ; si les deux rangées de tuiles ne tiennent plus, les réduire plutôt que d'agrandir le cadre, qui est celui de la tablette.
- **`ParametresEnvies.dc.html`** : le bloc de 4.8. Le cadre grandit : `min-height` de la racine, `$preview` **et** `h` dans `canvas.json` (1300 aujourd'hui). Cette rangée est la dernière du canevas et n'a rien dessous : pas de chevauchement. Compléter la note `n9`.
- **Publication du canevas :** depuis le dossier principal, car `prenoms.local.json` n'existe pas dans les worktrees. C'est donc à l'orchestrateur, pas au développeur.
- **Guides FR et EN :** sections 3.6 (options), 5.6 (étoiles et envies), 9.1 (qui peut quoi), 9.2 (questions fréquentes).
- **Conception :** modèle (membre, réglages), API, droits, feuille de route, section 11 avec Q1 à Q5 de P3-k.
- **`brief-commun.md`**, **`developpement/README.md`** (lot P3-k, retour arrière), **`CLAUDE.md`** (tableau des lots), suivi et cockpit.
- **Version 1.8.0 :** manifeste, vitrine, `frontend/package.json` et verrou, `CHANGELOG.md` avec « À savoir avant de mettre à jour ».
- **Captures**, tablette et téléphone, dans `developpement/frontend/captures/P3-k/` : jetons, fini, fini avec étoiles manquantes, écriture libre, réglages ; en français et en anglais.
- **Vidéos à refaire plus tard, à citer dans la PR :** `clip-envies`, `parents-07-envies`, `enfants-04-mes-etoiles`. Sans limite, leur écran enfant ne change pas. Seules les vues des Paramètres diffèrent (à confirmer en les regardant).

---

## 8. Tests attendus

Horloge figée ou dates relatives partout.

| Fichier | Tests | CA |
|---|---|---|
| `test_storage_p3k.py` (nouveau) | 1.14 → 1.15, idempotence, aller-retour, valeurs abîmées, lecture sans les champs (retour arrière) | CA2, CA4 |
| `test_envies_limite_calcul.py` (nouveau) | limite effective (trois états × famille) ; chaque ligne du tableau 4.2 ; journal non ordonné égal au parcours entier ; jours de 23 et 25 h, minuit inexistant, autre fuseau | CA1, CA10 à CA12, CA15, CA16 |
| `test_envies_limite_manager.py` (nouveau) | refus sans aucune écriture ; `asyncio.gather` à une place de la limite ; envies choisies et écrites ; refus puis nouvelle demande ; désarchivage ; limite abaissée et relevée ; priorité sur les étoiles ; 23:59 et 00:00 ; enfant devenu parent, archivé, réactivé | CA6 à CA16 |
| `test_envies_limite_websocket.py` (nouveau) | bornes, champ absent, code d'erreur, `envies_jour` par profil, champ retiré des membres pour les non-parents (instantané **et** événement), publication unique sans doublon | CA2, CA3, CA7, CA18 à CA21 |
| `test_envies_limite_droits.py` (nouveau) | chaque profil sur les deux commandes ; `create_ticket`, `todo` et modèle hors compte | CA5, CA8 |
| `test_notifications*.py` (compléter) | changement `etoiles` sans mouvement : aucune notification | CA20 |
| Existants à adapter | mineure 14 → 15 dans les `test_storage*.py`, et 15 → 16 pour la version future simulée de `test_storage.py` l. 319 ; clés du compte dans `test_ecrans.py` l. 63, `test_etoiles_calcul.py` l. 403, `test_etoiles_websocket.py` l. 64 ; version dans `test_init.py` l. 48 et `test_entites_dynamiques.py` l. 178. `test_matrice_commandes.py` reste à 48 | CA21, CA32 |
| Vitest : `etat/etoiles` | sans limite, sous la limite, atteinte, dépassée, avant et après `fin`, champ absent | CA17, CA22 |
| Vitest : écrans enfants | jetons et noms accessibles ; priorité des états ; tuile inerte ; confirmation et écriture ouvertes quand la limite tombe ; texte gardé ; étape 3 gardée ; liste vide ; rendu sans limite identique | CA22 à CA28 |
| Vitest : socle et carte murale | horloge simulée au-delà de `fin` ; carte cachée puis visible | CA17, CA27 |
| Vitest : Paramètres, erreurs, textes | valeurs envoyées, retour après erreur, aucun enfant ; code `limite_envies` ; parité FR et EN | CA1, CA21, CA29, CA30 |
| `e2e/tests/envies-limite.spec.ts` (nouveau) | parcours de CA31 sur la tablette, seconde demande envoyée aussi **directement par l'API** pour prouver le refus du serveur ; ménage en fin de test (réglage, tickets, solde), même en échec | CA31 |

Le bout en bout existant `envies.spec.ts` ne change pas : la limite est absente par défaut. Le nouveau doit relire le compte avant de fixer la limite, car d'autres parcours ont pu demander une envie le même jour : prendre « compte + 1 » au lieu de 1 si besoin. Il doit aussi éviter de chevaucher minuit.

---

## 9. Risques et replis

### Les replis Q1 à Q5

| Repli | Verdict |
|---|---|
| **Q1.** « Pas maintenant », ou toute demande dont les étoiles sont rendues, libère la place | **Tient, précisé.** Deux ajouts : une demande refusée puis désarchivée reprend sa place ; une demande acceptée puis écartée la garde, ses étoiles n'étant pas rendues |
| **Q2.** Le jour de la demande compte, pas celui du « Oui » | **Tient.** C'est la date du mouvement `reservation` |
| **Q3.** Limite abaissée : les demandes faites restent, pas d'ajout | **Tient.** Le réglage ne touche aucun ticket |
| **Q4.** Remise à zéro à minuit, sans report, écran à jour sans rechargement | **Tient.** Délai de 5 minutes au plus à l'écran, immédiat côté serveur |
| **Q5.** Pas de zéro | **Tient.** L'aide des Paramètres dit comment tout bloquer |

### Risques

| Risque | Réponse |
|---|---|
| **R1.** Retour en 1.7.0 : les limites sont perdues à la première écriture | À écrire dans le CHANGELOG et le README. Rien d'autre n'est perdu ; les réglages sont à ressaisir |
| **R2.** Un parent peut faire dépasser la limite en désarchivant | Voulu (4.2) ; compté, jamais négatif à l'écran |
| **R3.** Jour de la mise à jour : des demandes déjà faites comptent dès qu'un parent pose une limite | Conforme à la règle ; à dire dans le guide |
| **R4.** Les jetons prennent de la hauteur sur la tablette (grille limitée à 536 px) | Vérifier sur les captures à 1280 × 800 et au téléphone |
| **R5.** Un compte qui devient parent pendant que son écran est ouvert n'a pas les réglages propres des enfants (retirés tant qu'il n'était pas parent) | Supposé : même situation que les modèles de P3-e. Vérifier ce cas ; au besoin, recharger l'instantané au changement de profil |
| **R6.** Le compte d'un enfant publié deux fois dans le même lot | `_comptes_envies_changes` écarte les enfants déjà présents ; testé |
| **R7.** Horloge de HA qui recule | `OrdreJournal` bascule sur le parcours entier ; testé |

**Non vérifiable ici :** le passage réel de minuit sur HA OS avec une tablette allumée (carte l06).

**Questions pour l'utilisateur :** aucune. Les replis précisés suffisent pour avancer ; Q1 à Q5 vont dans la section 11 de la conception.

---

## 10. Sources

- Code, briefs, analyses P3-g, P3-h et P3-j, maquettes et conception de cette branche.
- Home Assistant, « Extending the WebSocket API » : réponse par `send_result`, erreur par `send_error` avec un code et un message ; la page ne fixe pas de liste fermée de codes. https://contributors.home-assistant.io/frontend/extending/websocket-api/ (l'ancienne adresse sous developers.home-assistant.io y redirige).
- Le comportement du Store (mineure, champs facultatifs) vient du contrat écrit dans `K/storage.py`, pas d'une page de documentation.
