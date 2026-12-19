# Analyse du lot P3-j : une tâche récurrente dont la date est dépassée

Brief : `developpement/brief-P3-j.md`. Version visée : **1.7.0**. Stockage **1.13 → 1.14**. Protocole 1 et 48 commandes, inchangés.

Les chemins sans préfixe sont dans `developpement/custom_components/kanban_familial/` ; « panneau » désigne `developpement/frontend/src/`. Les constats viennent de la lecture du code. Aucun test n'a été lancé pour cette analyse.

## 1. Contexte

Demande du 19/12/2026, mot pour mot :

> Sur le Kanban familial, j'aimerai rajouter une option : sur les tâches récurrentes, il faudrait une option pour les faire disparaitre ou non si leur date est dépassée. Par exemple, fermer les volets le 13 décembre n'a plus d'intérêt le 14 décembre, d'autant que une autre carte sera apparue.

| Décision | Source |
|---|---|
| Une option par règle, « garder » par défaut pour les règles existantes et nouvelles | brief, « Les règles » |
| La carte dépassée disparaît à minuit (heure de HA), à la fin du jour de son échéance actuelle | brief, « Les règles » et « Les cas » |
| Disparaître = archiver, marquée non faite, sans étoile | brief, « Les règles » |
| Retrait et préparation de la suivante dans la même écriture | brief, « Les règles » |
| Replis Q1 à Q6 | brief, à confirmer par l'utilisateur |
| Une carte retenue naît le jour prévu, à minuit ou à son heure d'apparition | P3-d, P3-i |
| Arrêter une répétition garde sa carte ouverte | P3-a, 3.7.2 |

## 2. Constat dans le code

### 2.1 Une carte en retard bloque-t-elle la suivante ? Oui

`async_faire_naitre_cartes` (`manager.py` l. 2964) ne traite que deux cas : la règle a une date attendue (l. 2992), ou elle n'a pas de carte ouverte (l. 2998). Une règle active avec une carte ouverte et sans date attendue tombe dans `else: continue` (l. 3034-3035). Rien d'autre ne crée une carte avec le temps : la suivante naît quand la carte passe en Fait (l. 2218), ou quand elle est archivée ou supprimée (`_sauter_si_derniere`, l. 3089).

**Aujourd'hui, si personne ne ferme les volets le 13, aucune carte n'apparaît le 14.** Celle du 13 reste seule, en retard, aussi longtemps qu'on ne la fait pas. L'utilisateur croit le contraire. Le lot doit donc retirer la carte **et** faire avancer la règle.

### 2.2 Ce qui existe déjà et sert tel quel

| Besoin | Code existant |
|---|---|
| Passer à la suivante sans l'avoir faite : rotation, numéro, fin, mode, heure | `_suivante` (l. 2782), appelée par `_sauter_si_derniere` avec aujourd'hui pour base |
| Date jamais passée, dates manquées sautées | `recurrence.date_suivante` (l. 288), `premiere_date` (l. 262) |
| Retenir la date jusqu'à l'heure d'apparition | `_carte_due` (l. 2733), puis la minuterie, réarmée à chaque publication d'une règle (`travail.py` l. 172) |
| Ne pas avancer deux fois | garde de `_regle_de_derniere_carte` (l. 2645) : dernière occurrence et aucune date attendue |
| Une carte archivée ne compte plus en retard | `projections.en_retard` (l. 105) ; capteurs, listes `todo`, calendrier et relances partent de `tickets_actifs()` |
| Une carte archivée ne notifie pas | `notifications.py` l. 550 |
| Elle ne compte pas comme faite | `nb_faites` (l. 2607) et les statistiques exigent `fait_le` |

### 2.3 Trois points qui pèsent sur la conception

1. **Aucun écran ne montre les tickets archivés.** Le panneau retire un ticket archivé (`etat/tableau.ts` l. 176). `kf-param-archives.ts` ne liste que des membres et des groupes. `client.archiver` (`api/client.ts` l. 278) ne sait pas désarchiver un ticket ; seule la commande WebSocket `ticket/archiver` avec `archive: false` le peut. Voir E1.
2. **Désarchiver ne génère ni ne retire rien** (l. 2259) : deux cartes peuvent déjà être ouvertes un moment, comme après un retour de Fait (P3-a, Q3).
3. **« Pas encore » efface la date attendue** (l. 2547) : la série repart quand la carte est refaite.

## 3. Périmètre

**Dans le lot :** l'option et sa migration, le retrait et la naissance, les mêmes règles par toutes les voies, le formulaire en français et en anglais, la marque « pas faite », la démonstration, les captures et la documentation.

**Hors du lot :**
- un écran des tickets archivés, ou un bouton « Désarchiver » pour un ticket : à proposer à part ;
- un retrait à l'heure d'échéance, ou après un délai réglable ;
- un retrait des tickets ordinaires en retard ;
- une notification « la carte a disparu » ;
- les vidéos et les modes opératoires (section 9) ;
- la fusion, le tag et la release.

## 4. Écarts avec le brief

| N° | Brief | Retenu |
|---|---|---|
| E1 | « Dans les archives, la carte retirée se distingue d'une carte faite » | Cet écran n'existe pas (2.3). La marque est stockée et publiée (`retiree`), et l'historique de la fiche dit « Pas faite 3 fois », à côté de « Déjà faite 14 fois ». |
| E2 | Q2 cite À faire, En cours et En attente | La colonne Idées est comprise. Une carte récurrente qu'un parent y range compte déjà comme ouverte (`carte_ouverte`, l. 2600) : l'épargner bloquerait la série. |
| E3 | « Jamais deux cartes ouvertes » | Le retrait n'en crée jamais deux. Les deux cas existants (retour de Fait, désarchivage) restent possibles, mais ils se résorbent au minuit suivant avec « retirer ». |

## 5. Choix techniques

### 5.1 Les champs

| Objet | Champ | Valeurs | Rôle |
|---|---|---|---|
| Règle | `si_depassee` | `garder` (défaut), `retirer` | l'option |
| Ticket | `retiree` | booléen, faux | archivé par le retrait automatique |
| Ticket | `sursis_le` | date locale ou nul | jour où un geste a rouvert une carte déjà dépassée |

- **`retiree` est stocké, pas déduit.** « Archivée et non faite » décrit aussi une carte archivée à la main. La marque survit à la suppression de la règle. Elle s'efface au désarchivage.
- `retiree` et `sursis_le` sont gérés par l'intégration : absents de `_CHAMPS_TICKET`, des schémas WebSocket, des actions et de `todo`, comme `annonce_differee`.
- **Retour en 1.6.0 :** les trois champs sont ignorés puis perdus à la première écriture. Les cartes retirées restent archivées et non faites, et toutes les règles redeviennent « garder ». Au retour en 1.7.0, l'option est à ressaisir. Le numéro mineur suffit.

### 5.2 Une seule règle : « la carte est-elle à retirer ? »

Fonction pure, dans `recurrence.py` :

```python
def est_a_retirer(ticket: Ticket, aujourd_hui: date) -> bool:
    """Carte ouverte, jour d'échéance entièrement passé, sans sursis du jour."""
    return (
        ticket.archive_le is None
        and ticket.statut != Statut.FAIT
        and ticket.echeance is not None
        and ticket.echeance.date < aujourd_hui
        and (ticket.sursis_le is None or ticket.sursis_le < aujourd_hui)
    )
```

- `aujourd_hui` est la date locale de HA. L'heure d'échéance ne compte pas (Q1) : ne pas réutiliser `est_passee`, qui en tient compte.
- C'est l'échéance **actuelle** du ticket. Repoussée, la carte reste jusqu'à la fin du nouveau jour. Effacée, la carte n'est jamais dépassée : elle reste, et la série l'attend.
- Le gestionnaire ajoute la condition sur la règle : `si_depassee` vaut `retirer`, et la règle est active **ou** terminée (`terminee_le` non nul).

### 5.3 Le sursis (Q2)

Sans mémoire, une carte renvoyée par « Pas encore » à 7 h 50 disparaîtrait à 8 h, au redémarrage ou à la prochaine modification de la règle. `sursis_le` l'empêche. Un seul utilitaire, `_avec_sursis(avant, apres, aujourd_hui)`, le calcule à chaque écriture d'un ticket récurrent :

| Après l'écriture | `sursis_le` |
|---|---|
| la carte n'est pas ouverte, ou son jour n'est pas passé | nul |
| ouverte et dépassée, et elle l'était déjà avant | inchangé |
| ouverte et dépassée, et elle ne l'était pas | aujourd'hui |

La dernière ligne couvre : « Pas encore », la sortie de Fait par toutes les voies, le désarchivage, une échéance avancée à une date passée, et le rattachement d'un ticket déjà en retard à une nouvelle règle. Le sursis est posé quelle que soit l'option. La carte part au premier passage du lendemain.

Modifier le titre d'une carte déjà en retard ne donne donc pas de sursis.

### 5.4 Le retrait

Méthode privée `_retirer_depassees(regle, *, avant, differer_annonce)`, **sans publication** :

1. Elle prend toutes les cartes de la règle pour lesquelles `est_a_retirer` est vrai, dans l'ordre des numéros.
2. Elle archive chacune : `archive_le` et `maj_le` à maintenant, `version + 1`, `retiree` vrai, `annonce_differee` faux, `sursis_le` nul. Le statut ne change pas et `fait_le` reste nul. L'abandon de vérification et le remboursement passent par les fonctions de `async_archiver_tickets`, factorisées.
3. Si la **dernière** carte en fait partie, que la règle est active et que `attendue_le` est nul, elle appelle `_suivante(base_apres_fin=échéance de la carte retirée)` (amendement de l'orchestrateur, voir R1). Une carte plus ancienne ne fait jamais avancer la règle.

| Sujet | Résultat après un retrait |
|---|---|
| Rotation (Q3) | le tour passe au suivant, comme pour une carte archivée à la main |
| « Après N fois » (Q3) | la carte retirée garde son numéro consommé ; les dates sautées n'en consomment pas |
| Dates fixes (Q4) | première date de la règle après l'ancre, jamais passée |
| « Après avoir été finie » (Q6) | l'échéance de la carte retirée plus la période, répétée tant que la date est passée (voir R1) |
| « Le jour même » | naissance tout de suite si la carte est due, sinon `attendue_le` |
| « Dès que la précédente est faite » | la suivante est créée tout de suite, même pour un jour futur |
| Fin atteinte | la carte est retirée et la règle est terminée, dans la même écriture |

Une règle hebdomadaire perd ainsi sa carte le lendemain, et attend six jours sans carte.

### 5.5 Une carte attendue dont le jour est passé (Q4)

Cas d'un arrêt de HA, avec `attendue_le < aujourd'hui` :
- `garder` : inchangé, elle naît avec sa date prévue, en retard ;
- `retirer` : `attendue_le` est recalculée par `moteur.premiere_date(regle, local)`. Aucun numéro ni tour n'est consommé. Si la nouvelle date est due, la carte naît ; sinon la règle l'attend ; si la fin est dépassée, la règle est terminée.

Une carte attendue **aujourd'hui** dont l'heure d'apparition est passée naît, comme en P3-i.

Les fonctions de date existantes sautent aussi aujourd'hui si son heure d'**échéance** est passée. Si HA redémarre à 19:00 pour des volets à faire avant 18:00, après un retrait ou un recalage, la carte suivante est celle du lendemain. C'est le comportement actuel d'une carte archivée à la main.

### 5.6 Règle active, arrêtée, terminée

| Situation | Comportement avec `retirer` |
|---|---|
| Activer l'option, carte déjà dépassée (Q5) | retrait et suivante dans l'écriture de `recurrence/modifier`, sauf sursis du jour |
| Modifier en recalculant la carte ouverte | le recalcul passe d'abord ; la carte recalée n'est plus dépassée, donc elle reste |
| Règle **arrêtée** avec une carte ouverte | la carte reste : le parent a choisi de la garder |
| Changer l'option d'une règle arrêtée | enregistré, sans effet avant la reprise |
| **Reprendre** avec une carte dépassée | la carte est retirée et la suivante préparée. `_verifier_reprise` (l. 3556) la traite comme absente : si la fin est atteinte, refus, et rien n'est écrit |
| Règle **terminée**, carte rouverte ou désarchivée | retirée au minuit suivant ; la règle reste terminée |
| Supprimer la règle | cartes détachées, donc jamais retirées |
| Règle illisible (fichier modifié à la main) | arrêtée avec un avertissement, comme l. 2998-3019 ; sa carte reste |

Dans toutes ces écritures, la version de la règle n'augmente que de 1 (`_suivante` avec `avant=actuelle`).

### 5.7 Le travail planifié

Le retrait entre dans `async_faire_naitre_cartes`, avant la sélection des naissances. Une règle passe au plus une fois par passage : si elle vient d'avancer, la boucle ne la reprend pas. Cette méthode est déjà appelée par les quatre déclencheurs (minuit, 08:00, démarrage, heure d'apparition), sans nouvelle minuterie.

- **Ordre :** retraits, naissances, archivage des faits, relances, annonces. Les trois dernières étapes ne voient plus les cartes retirées.
- **Une publication et une sauvegarde** pour toutes les règles. Rien à faire : ni l'une ni l'autre.
- **Idempotence :** une carte archivée n'est plus sélectionnée.
- **Minuit inexistant** (certains fuseaux) : le passage de 08:00 sert de filet, comme en P3-d.
- **Fuseau de HA changé :** la date locale est relue à chaque passage. `_sur_config` ne fait que réarmer la minuterie ; le passage suivant retire la carte.

### 5.8 La concurrence

La sélection et l'écriture se font dans le même tour de boucle, sans `await` avant `_publier`.

| Course à minuit | Résultat |
|---|---|
| « Fait » d'abord, puis le passage | la carte est faite, l'étoile est donnée, elle n'est pas retirée ; une seule suivante |
| Le passage d'abord, puis « Fait » | refus, ticket archivé ou version périmée ; la carte n'est pas faite |
| Échéance repoussée d'abord | la carte reste |
| Deux passages de suite | le second ne trouve rien |
| Le passage, puis `recurrence/modifier` avec l'ancienne version | `version_conflict` |

### 5.9 Événements, notifications, entités

- `kanban_familial_ticket_archived` garde ses données et gagne la clé **`retiree`** (booléen). L'acteur est le système au passage planifié, le parent pour Q5 et la reprise.
- La carte suivante émet `_created`, comme aujourd'hui. « À votre tour » ne change pas : à 8 h pour une naissance de nuit.
- Aucune notification pour le retrait.
- Capteurs, `todo` et calendrier se mettent à jour par la publication. Aucun changement de code.

### 5.10 L'API et les droits

| Commande | Changement |
|---|---|
| `recurrence/creer` | `si_depassee` facultatif, défaut `garder` |
| `recurrence/modifier` | `si_depassee` facultatif, sans défaut ; compte dans `au_moins_un` ; `ticket` de la réponse = carte recalée ou créée, sinon `null` |
| `recurrence/apercu` | accepte et valide `si_depassee` ; la réponse gagne `nb_retirees`. Les dates ne changent que dans un cas : « Après avoir été finie », avec une carte ouverte que l'enregistrement retirerait. La première part alors de l'échéance de cette carte, comme au retrait. Le panneau n'envoie l'option que dans ce cas, et seulement à un serveur qui la connaît |
| `tableau`, abonnement | la règle porte `si_depassee` ; le ticket porte `retiree` et `sursis_le` |

Une valeur inconnue ou `null` donne `invalid_format`. Les écritures restent protégées par `verifier_parent(acteur, "recurrence")`. Aucune action HA n'écrit une règle. `apercu` reste une lecture ouverte.

### 5.11 Les textes

| Élément | Français | English |
|---|---|---|
| Étiquette | Si elle n'est pas faite à temps ? | If it isn't done in time? |
| Choix 1 | Elle reste, en retard | It stays, late |
| Aide 1 | La suivante attend qu'elle soit faite. | The next one waits until it's done. |
| Choix 2 | Elle disparaît le lendemain | It disappears the next day |
| Aide 2 | Elle est archivée, pas faite. La suivante arrive à son jour. | It is archived as not done. The next one comes on its day. |
| Résumé (`retirer` seulement) | « ; pas faite, elle disparaît le lendemain » | "; if not done, it disappears the next day" |
| Aide Q5, en édition | La carte en retard (sam. 13 déc.) disparaîtra tout de suite. | The late card (Sat 13 Dec) will disappear right away. |
| Historique | Pas faite 1 fois / N fois | Not done once / N times |

- Le résumé ne change pas avec `garder`.
- `ligneDatesFixes` dit aujourd'hui « la carte reste en retard et ne se dédouble pas ». Avec `retirer`, ce serait faux : une variante dit « Si elle n'est pas faite à temps, elle disparaît le lendemain et la suivante prend sa place. » / "If it isn't done in time, it disappears the next day and the next one takes its place."
- L'aide Q5 n'apparaît que si l'option passe à `retirer`, que la règle est active, que sa carte ouverte est dépassée sans sursis du jour, et que « Recalculer » ne lui donne pas une nouvelle date. Le recalcul ne change la date de la carte ouverte que si la RRULE ou la base change et que la règle n'attend pas déjà sa prochaine carte. Avec « qui » seul, ou pour une règle qui attend, la carte est retirée même si la case est cochée : l'aide reste.

## 6. Critères d'acceptation

**L'option**
- **CA1.** Une règle a `si_depassee`, `garder` par défaut à la création. Sans choix d'un parent, le comportement est celui de la 1.6.0.
- **CA2.** Un fichier 1.13 migre en 1.14 : règles à `garder`, tickets à `retiree: false` et `sursis_le: null`. L'étape est idempotente.

**Le retrait**
- **CA3.** Exemple de l'utilisateur : volets chaque jour, dates fixes, à partir de 17:30, `retirer`. La carte du 13, non faite, est absente du tableau le 14 à 00:00. Aucune carte n'est ouverte avant 17:30 ; celle du 14 existe à 17:30, une seule.
- **CA4.** Sans heure d'apparition, la carte du 13 part et celle du 14 naît dans la même publication, à minuit.
- **CA5.** Une heure d'échéance ne change rien : à faire avant 20:00, la carte reste, en retard, jusqu'à minuit.
- **CA6.** Une carte ouverte est retirée quelle que soit sa colonne. Une carte dans Fait, à vérifier ou non, n'est jamais touchée.
- **CA7.** La carte retirée est archivée, `retiree` est vrai, `fait_le` est nul. Aucune étoile ; elle ne compte ni comme faite ni comme en retard.
- **CA8.** C'est l'échéance actuelle qui compte : repoussée, la carte reste jusqu'à la fin du nouveau jour ; effacée, elle reste.
- **CA9.** Hebdomadaire : la carte part le lendemain, et la suivante naît à sa date.
- **CA10.** La carte retirée consomme son numéro, et le tour passe au suivant.
- **CA11.** Fin atteinte (date ou nombre) : la dernière carte est retirée et la règle est terminée dans la même écriture.
- **CA12.** « Après avoir été finie » : la suivante est à l'échéance de la carte retirée plus la période, jamais passée. Chaque jour : la carte du 13, retirée le 14 à 00:00, est suivie de celle du 14. Tous les 7 jours : celle du 20.

**Le sursis**
- **CA13.** « Pas encore », retour de Fait, désarchivage ou échéance avancée à une date passée : la carte survit au passage de 8 h, à un redémarrage et à une modification de la règle le même jour, puis part au minuit suivant.
- **CA14.** Retirer une ancienne carte rouverte ne fait pas avancer la règle et ne touche pas la carte suivante.

**L'arrêt de HA**
- **CA15.** Après plusieurs jours d'arrêt avec `retirer`, le démarrage retire la carte dépassée et prépare une seule carte, pour aujourd'hui ou la prochaine date.
- **CA16.** Une carte attendue dont le jour est passé ne naît pas en retard avec `retirer`, sans numéro ni tour consommé ; avec `garder`, elle naît en retard comme avant.

**Les réglages**
- **CA17.** Activer l'option sur une carte déjà dépassée la retire tout de suite et prépare la suivante, avec une seule version de règle en plus.
- **CA18.** Une règle arrêtée garde sa carte. La reprendre retire la carte dépassée et prépare la suivante ; si la fin est atteinte, la reprise est refusée sans rien écrire.
- **CA19.** Supprimer la règle détache sa carte, qui n'est plus jamais retirée.

**Le travail et la concurrence**
- **CA20.** Minuit, 08:00 et le démarrage peuvent se suivre : un seul retrait, une seule naissance, une seule sauvegarde. Ni relance ni annonce pour une carte retirée.
- **CA21.** Un geste et le passage simultanés ne donnent ni doublon, ni carte faite puis retirée.
- **CA22.** Le jour est celui du fuseau de HA, y compris les jours de changement d'heure et quand minuit n'existe pas (retrait à 08:00).
- **CA23.** `_archived` porte `retiree`, vrai seulement pour un retrait automatique. Les autres données sont inchangées.

**L'API et l'interface**
- **CA24.** Seul un parent règle l'option. Un enfant, la tablette au nom d'un enfant et un lecteur sont refusés. Protocole 1, 48 commandes.
- **CA25.** Le formulaire montre les deux choix dans la fiche et dans « Modifier la règle », en français et en anglais, au clavier et sur téléphone, sans défilement horizontal.
- **CA26.** Le résumé, la ligne des dates fixes et l'aide Q5 disent vrai pour chaque choix.
- **CA27.** L'historique affiche « Pas faite N fois » dès qu'une carte a été retirée, et n'affiche rien à zéro.
- **CA28.** Version 1.7.0 partout, documentation à jour, suite existante et seuils de couverture tenus.

## 7. Plan technique

| Étape | Fichiers | Travail |
|---|---|---|
| 1 | `const.py` | énumération `SiDepassee` ; `STORAGE_MINOR_VERSION = 14` et son commentaire |
| 2 | `models.py` | `RegleRecurrence.si_depassee`, `Ticket.retiree`, `Ticket.sursis_le` : lecture avec défaut, écriture, validation |
| 3 | `storage.py` | `_migrer_1_14` (trois `setdefault`), ajoutée à `MIGRATIONS` |
| 4 | `recurrence.py` | `est_a_retirer` |
| 5 | `manager.py`, tickets | `_avec_sursis` dans `_async_ecrire_ticket`, `async_verifier_coup_de_main`, le désarchivage, `_recaler_carte_ouverte` et le rattachement de `async_creer_recurrence` ; `retiree` effacé au désarchivage ; `nb_retirees` |
| 6 | `manager.py`, règles | `si_depassee` dans `_CHAMPS_RECURRENCE` et `async_creer_recurrence` ; `_retirer_depassees` ; recalage de 5.5 ; appels dans `async_faire_naitre_cartes`, `async_modifier_recurrence`, `_verifier_reprise` et `_lot_reprise` ; `apercu_recurrence` |
| 7 | `travail.py` | docstrings et message d'erreur (« retrait et naissance ») ; pas de minuterie |
| 8 | `evenements.py`, `websocket.py` | clé `retiree` ; `_CHAMPS_REGLE`, `_CHAMPS_BROUILLON`, schémas |
| 9 | panneau : `api/types.ts`, `etat/recurrence.ts` | types facultatifs (absent = `garder`) ; brouillon, création, différence, résumé, correspondance des erreurs |
| 10 | panneau : `textes/fr.ts`, `textes/en.ts` | textes de 5.11 |
| 11 | panneau : `composants/kf-repeter.ts` | groupe de boutons radio, juste après « Quand la carte apparaît-elle ? », même style et même clavier |
| 12 | panneau : `composants/kf-fiche.ts` | « Pas faite N fois » dans `_historiqueRecurrente` (l. 1235) et `_historiqueRegle` (l. 1583) |
| 13 | `frontend/demo/recurrence-demo.ts`, `demo/faux-serveur.ts` | « Fermer les volets » en `retirer` ; moteur simplifié : retrait au changement d'option seulement ; `nb_retirees` |
| 14 | manifeste, vitrine, `frontend/package.json` et verrou | 1.7.0 ; bundle reconstruit |
| 15 | `e2e/tests/fumee.spec.ts` | voir la section 8 |
| 16 | documentation, captures | section 9 |

À l'étape 6, dans `async_modifier_recurrence`, le retrait remplace la dernière branche (l. 3677) quand la carte ouverte est à retirer, pour ne publier la règle qu'une fois. Les cartes plus anciennes à retirer s'ajoutent au lot dans toutes les branches.

## 8. Tests attendus

**Python**, horloge figée :

| Fichier | Critères |
|---|---|
| `test_recurrence_depassee.py` (nouveau) | CA3 à CA19 : un test par critère au moins ; CA6 paramétré sur les colonnes, CA13 sur les quatre gestes et les trois passages |
| `test_recurrence_depassee.py`, travail | CA20 (compter publications et sauvegardes), CA22 (Europe/Paris aux deux changements d'heure, America/Santiago) |
| `test_recurrence_concurrence.py` | CA21 : les cinq courses de 5.8 |
| `test_storage_p3j.py` (nouveau) | CA2, valeurs absentes ou inconnues, aller-retour avec la 1.6.0 |
| `test_recurrence_p3j_api.py` (nouveau) | CA1, CA24 : schémas, `null`, valeur inconnue, quatre profils, réponse `ticket` |
| `test_evenements.py`, `test_capteurs.py`, `test_todo.py`, `test_notifications.py` | CA7, CA23, aucune notification de retrait, « À votre tour » pour la suivante |

À adapter : les assertions `== 13` de `test_storage*.py`, et `test_storage.py` l. 316-324, qui simule la mineure suivante avec 14 et doit passer à 15.

**Panneau (Vitest)** : brouillon, différence et résumé dans les deux langues (CA26) ; formulaire, clavier et aide Q5 dans ses quatre conditions (CA25) ; historique à 0, 1 et 3 (CA27) ; serveur 1.6.0 sans le champ ; parité des textes.

**Bout en bout** : un test de fumée. Un ticket daté d'hier est rattaché à une règle `garder` ; son sursis le protège, donc passer à `retirer` ne le retire pas ce jour-là (CA13, CA17). Le retrait à minuit ne s'observe pas dans une vraie HA sans changer l'horloge : il est couvert en Python.

## 9. Documentation et captures

| Fichier | Mise à jour |
|---|---|
| `docs/guide/guide-utilisateur.md` et `user-guide.md`, chapitre 6 | l'option, l'exemple des volets, l'arrêt de HA ; « Pas encore » (l. 411 en français) ; clé `retiree` dans les événements ; retour en 1.6.0 |
| `conception/conception.html` | récurrence (figure et légende, l. 399-422 : « une carte en retard le reste » n'est vrai qu'avec « garder »), modèle (l. 568 et 592-603), travail planifié, feuille de route, section 11 (Q1 à Q6 de P3-j) |
| `conception/maquettes/project/FicheRecurrente.dc.html` | le nouveau choix et le texte de la l. 261. La maquette n'a pas non plus « Quand la carte apparaît-elle ? » (P3-d) : l'ajouter en même temps, pour placer le choix |
| `developpement/brief-commun.md`, `developpement/README.md` | décisions, stockage 1.14, étapes du travail planifié |
| `CLAUDE.md` | ligne P3-j (d31) dans le tableau des lots |
| `CHANGELOG.md` | section 1.7.0, avec la perte de l'option au retour en 1.6.0 |

**Captures**, dans `developpement/frontend/captures/P3-j/`, depuis la démonstration et avec les prénoms fictifs. Tablette 1280×800 et téléphone 390×844 :
1. formulaire avec « Elle disparaît le lendemain » et son résumé, tablette, français ;
2. le même, téléphone, français ;
3. le même, tablette et téléphone, anglais ;
4. « Modifier la règle », avec l'option ;
5. aide Q5 sur une carte en retard ;
6. historique avec « Pas faite 2 fois ».

**Légèrement périmés, à signaler dans la PR sans les refaire :** les clips `clip-taches-recurrentes-fr` et `-en`, le mode opératoire `parents-03-tache-recurrente` (vidéo et captures, deux langues), et la capture `06-01-repeter.webp` des guides, qui peut être refaite par la CI.

## 10. Risques

| N° | Risque | Réponse |
|---|---|---|
| R1 | « Après avoir été finie », chaque jour : compter la période depuis le jour du retrait, comme pour une carte archivée à la main, daterait la suivante du **15** et laisserait le 14 sans carte, à l'inverse du besoin. | **Tranché par l'orchestrateur le 19/12/2026 :** la carte expire à la fin du jour de son échéance, donc la période part de cette échéance. `date_suivante` répète déjà la période tant que la date est passée (arrêt de HA). Une carte archivée à la main garde le calcul actuel. Écart au repli Q6, à signaler dans la PR. |
| R2 | « Pas encore » après la date : la carte refusée occupe la journée, et la carte du jour n'apparaît pas, sauf si elle est déjà née. | Conséquence de P3-g et du repli Q2. À signaler dans la PR. |
| R3 | L'horloge des capteurs se déclenche aussi à minuit (`entites.py` l. 315) : `en_retard` peut passer un instant à 1 avant le retrait. | Accepté : la publication le corrige aussitôt. À écrire dans le guide pour les automatisations. |
| R4 | Un téléphone garde la notification d'une carte retirée. | Comme pour une carte archivée aujourd'hui. Hors du lot. |
| R5 | Un écran resté en 1.6.0 ignore l'option. | Champs facultatifs ; `modifier` sans le champ ne le change pas. |
| R6 | Les cartes retirées s'accumulent dans le stockage, une par jour manqué. | Même volume que les cartes faites, jamais purgées non plus. |
| R7 | Une voie d'écriture oublie le sursis. | Un seul utilitaire, et CA13 paramétré sur chaque geste. |

## 11. Replis, à confirmer par l'utilisateur

| N° | Repli du brief | Retenu |
|---|---|---|
| Q1 | Une heure d'échéance ne change rien, retrait à minuit | appliqué |
| Q2 | Toute carte ouverte, jamais Fait ; « Pas encore » : minuit suivant | appliqué, étendu à Idées (E2) et à tout geste qui rouvre une carte dépassée |
| Q3 | Tour et nombre comme une carte archivée sans être faite | appliqué : tour passé, numéro consommé |
| Q4 | Après un arrêt, une seule carte, pour aujourd'hui ou la prochaine date | appliqué ; aujourd'hui est sauté si son heure d'échéance est passée (5.5) |
| Q5 | Activer l'option retire la carte déjà dépassée | appliqué, sauf pour une carte rouverte le jour même |
| Q6 | « Après avoir été finie » permis | adapté : la période part de l'échéance de la carte retirée, pas du jour du retrait (R1) |

**Hypothèses ajoutées :** une règle arrêtée garde sa carte ; la reprendre retire la carte dépassée ; une échéance effacée protège la carte.

**Questions bloquantes : aucune.**

## 12. Sources

- Code et documents cités, lus dans ce worktree.
- Le lot n'utilise aucune API de Home Assistant nouvelle : les minuteries et le démarrage sont ceux de P3-d et P3-i, dont les analyses portent les sources.
