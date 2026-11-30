# Analyse du lot P3-a : les tâches récurrentes avec rotation

Lot P3-a du Kanban familial, carte **d13** (tâches récurrentes avec rotation).
Analyse rédigée le 30/11/2026 sur la branche `p3a-recurrence`, tirée de `main` à 4fdb61d (P1-a à P2-b fusionnés).

**Version cible unique : HA 2026.11.3.** Les tests Python tournent sous Python 3.14 avec `pytest-homeassistant==2026.11.3`. Le frontend se construit avec Node 26 et npm 11. Les trois jobs de la CI restent bloquants : `tests`, `hassfest` et `frontend` (bundle commité identique à la construction Linux).

**Sources lues :**
- `CLAUDE.md`, `developpement/brief-commun.md` (en entier, avec le résumé des échanges), `developpement/brief-P3-a.md` ;
- les analyses `P1-a.md` (R4 : collection `recurrences`, `prochaine` renvoyé à P3), `P1-b.md` (E1 : règles publiées mais non transmises), `P1-d.md` (champs `picto` et `nature` du modèle), `P2-a.md` (archivage refusé pour une règle active), `P2-b.md` (format, `cree_par_systeme`, événements, travail quotidien) ;
- le code : `custom_components/kanban_familial/*.py` (`models` avec `RegleRecurrence`, `QuiRecurrence`, `FinRecurrence`, `ModeleTicket` et `valider_rrule`, `manager` et ses méthodes `async_*_recurrence`, `storage` en 1.5, `droits`, `websocket` et ses 28 commandes, `changements`, `evenements`, `diffusion`, `travail`, `notifications`, `projections`, `calendar`, `entites`), `manifest.json` (0.6.0) ; `frontend/src/**` (`kf-fiche.ts` et sa ligne « Répéter » désactivée, `etat/fiche.ts`, `etat/tableau.ts`, `kf-carte.ts`, `api/types.ts`) ;
- dans `conception/conception.html` : sections 5 (« Les tâches récurrentes »), 6 (Données, « Règle de récurrence »), 8 (Droits), 9, 10 et 11 ;
- la maquette `FicheRecurrente.dc.html` et la ligne « Répéter » de `FicheTicket.dc.html`, lues seulement ;
- le venv de référence (`python-dateutil` 2.9.0.post0, HA 2026.11.3) et la documentation officielle (section 14).

**Prénoms.** Le code et les tests gardent le jeu neutre : Parent A, Parent B, Enfant 1, Enfant 2 (`parent_a`, `parent_b`, `enfant_1`, `enfant_2`). `tests/test_donnees_neutres.py` doit rester vert. Les prénoms fictifs des maquettes ne vont que dans `frontend/demo/` et les captures. Les exemples de ce document utilisent le jeu neutre, sauf la citation du brief.

---

## 1. Contexte

L'utilisateur veut que les tâches qui reviennent (sortir les poubelles, changer les draps, les devoirs) **se recréent seules**, sans automatisation à écrire. Il veut aussi qu'elles **tournent** entre les enfants. Le stockage de la règle existe depuis P1-a, mais rien ne la fait vivre : ce lot génère les cartes et ajoute le formulaire dans la fiche.

| Décision qui s'applique | Source |
|---|---|
| Une seule carte ouverte par tâche ; au passage en Fait, la suivante est créée en À faire ; une carte en retard le reste, sans doublon | décision du 27/11/2026 (validée sur les maquettes) ; brief commun ; conception, section 5 |
| Base `dates_fixes` (prochaine date de la RRULE après la date prévue, dates passées sautées) ou `apres_fin` (N après le passage en Fait) | brief P3-a ; brief commun |
| Fréquence jour, semaine (avec les jours) ou mois, avec un intervalle ; RRULE RFC 5545 calculée avec `dateutil.rrule` | brief P3-a ; conception, section 6 |
| Qui : `tour_de_role` (liste ordonnée, chaque carte au suivant), `ensemble` (tous assignés), `premier` (carte confiée au groupe, « C'est moi ») | brief P3-a ; brief commun |
| Fin : `jamais`, `le` (date), `apres` (N occurrences) ; à la fin, la règle reste visible comme « terminée » | brief P3-a ; conception, section 5 |
| Modèle copié à chaque carte : titre, projet, nature, description, picto, heure d'échéance ; chaque carte porte son numéro d'occurrence | brief P3-a ; conception, section 6 ; décision du 29/11/2026 (la nature est transmise) |
| « Prochaine : jeudi, Enfant 2 », calculée par l'intégration | brief P3-a ; conception, section 6 (`prochaine`) |
| Créer ou modifier une règle : parents seulement ; un enfant fait seulement avancer la carte | brief P3-a ; conception, section 8 |
| Concurrence : on s'appuie sur la version du ticket (P1-b) | brief P3-a |
| `ticket_created` avec une indication « récurrence » ; `todo` et `calendar` montrent la carte ouverte | brief P3-a, « Intégration avec P2 » |
| `cree_par_systeme` vaudra pour « les cartes de la récurrence » | analyse P2-b, 3.5 |
| Un membre ou un groupe d'une règle active ne s'archive pas ; un membre d'une règle ne se supprime pas | décisions du 29 et du 30/11/2026 ; `manager.async_archiver_membre`, `async_supprimer_membre` |
| Une mineure du Store n'ajoute que des champs facultatifs avec une valeur par défaut, chaque étape idempotente | `storage.py`, contrat de P1-a |

---

## 2. Périmètre

### 2.1 Dans le lot

1. **Moteur de récurrence** pur (`recurrence.py`) : dates (deux bases, trois fréquences, intervalle, jours, jour du mois), rattrapage des dates passées, rotation, fin, aperçu des prochaines cartes (sections 3.2 à 3.5).
2. **Génération** dans le gestionnaire : première carte à la création de la règle, carte suivante au passage en Fait, saut d'une carte supprimée ou archivée sans être faite. Chaque fois dans **la même écriture** que le geste qui la déclenche (section 3.6).
3. **Cas particuliers** : modifier, arrêter et reprendre une règle, retour de Fait à En cours, membre retiré, fuseau et heure d'été, concurrence, droits (section 3.7).
4. **Store 1.6** : `version`, `derniere_date`, `dernier_membre` et `terminee_le` des règles (section 4).
5. **API WebSocket** : les règles dans l'instantané et dans les événements, et cinq commandes `recurrence/*` (33 commandes, protocole 1 inchangé) (section 3.9).
6. **Intégration P2** : `ticket_created` porte `recurrence_id` et `occurrence`, une notification « À votre tour », et le refus d'archiver un projet utilisé par une règle active. Les entités montrent la carte ouverte ; le calendrier ne montre **pas** les dates futures (section 3.8).
7. **Panneau** :
   - le formulaire « Répéter » dans la fiche (création, conversion d'un ticket, édition d'une carte récurrente), avec un résumé en clair et l'aperçu des 3 prochaines dates ;
   - le picto sur la carte ; le numéro d'occurrence et « Prochaine » dans l'aperçu ;
   - une carte « Tâches récurrentes » dans les Paramètres (section 3.10).
8. **Dépendance** : `python-dateutil>=2.8.2` déclarée dans le manifeste (section 3.1).
9. **Tests** Python et frontend, CI verte, bundle reconstruit et commité, démonstration et captures.
10. **Documentation** : `developpement/README.md`, `frontend/README.md`. Les mises à jour de la conception et du brief commun sont listées en section 12.

### 2.2 Hors lot

| Élément | Lot |
|---|---|
| Habillage enfants de la carte récurrente (grand picto, étoile, « C'est moi » géant) | P3-b (brief) |
| Étoiles gagnées par une carte récurrente « coup de main » | P3-b ; la nature est déjà copiée ici |
| Carte Lovelace (affichage de la carte récurrente sur la tablette) | P3-c |
| Dates futures prévues dans `calendar.kanban_echeances`, ou dans un second calendrier | non retenu (section 3.8.3) ; pourra venir sans migration |
| Action `kanban_familial.create_recurring` (créer une règle depuis une automatisation) | non demandé ; les quatre actions de P2-b suffisent (une carte récurrente passe en Fait par `move_ticket`) |
| Fréquence annuelle, « le 2e mardi du mois », plusieurs jours du mois | non demandé (maquette : jour, semaine, mois) ; `valider_rrule` les refuse déjà |
| Travail planifié pour la récurrence | inutile : la génération suit le passage en Fait, jamais l'heure (section 3.6.5) |

---

## 3. Choix argumentés

### 3.1 `dateutil` : présent dans HA, mais pas déclaré par HA

Vérifié dans le venv de référence :
- `python-dateutil` **2.9.0.post0** est installé (`site-packages/python_dateutil-2.9.0.post0.dist-info`), avec `dateutil/rrule.py` et `dateutil/relativedelta.py`.
- **HA ne le déclare pas** : il est absent des `Requires-Dist` de `homeassistant-2026.11.3` et de `homeassistant/package_constraints.txt`, ainsi que du `requirements.txt` du dépôt `home-assistant/core`. Dans le venv, il arrive par `freezegun` (dépendance de test) et `botocore`.
- **Le cœur s'en sert pourtant** : `homeassistant/components/calendar/helper.py`, ligne 8, fait `from dateutil.rrule import rrulestr`. Ce module est importé par `calendar/__init__.py` (`validate_rrule`), alors que le manifeste de `calendar` ne déclare aucune dépendance. L'intégration utilise déjà la plateforme `calendar` depuis P2-a : là où le calendrier de HA fonctionne, `dateutil` est présent.

**Décision : on le déclare dans le manifeste**, avec une version minimale :

```json
"requirements": ["python-dateutil>=2.8.2"]
```

- La documentation du manifeste dit qu'une intégration personnalisée ne liste que ce que HA ne requiert pas déjà. HA ne le requiert pas formellement : le déclarer rend la dépendance explicite.
- Au démarrage, HA vérifie que l'exigence est satisfaite. La version installée (2.9.0) suffit : aucune installation n'a lieu, donc aucun accès réseau.
- hassfest accepte `>=` pour une intégration personnalisée : seules les intégrations du cœur doivent épingler avec `==`. Il recommande même `>=` pour un paquet que HA fournit déjà (`script/hassfest/requirements.py`, `validate_requirements_format` et `validate_custom_requirements`). Il contrôle aussi la compatibilité avec `package_constraints.txt`, qui ne cite pas `dateutil`.
- `developpement/requirements_test.txt` n'a pas besoin de changer : `freezegun` l'apporte déjà.

**Usage retenu :**
- on construit `dateutil.rrule.rrule(freq, dtstart=…, interval=…, byweekday=…, bymonthday=…, wkst=MO)` à partir de la forme canonique validée par `valider_rrule`, plutôt que `rrulestr` ;
- `wkst=MO` est passé explicitement, car le défaut de `dateutil` est `calendar.firstweekday()` (docstring de `rrule`, l. 350-355) ;
- les calculs portent sur des **dates sans fuseau**, à minuit (voir 3.7.6) ;
- `relativedelta(months=n)` sert au mois de la base `apres_fin`. Il ne déborde jamais du mois : le 31 janvier plus un mois donne le 28 février (documentation de `relativedelta`).

### 3.2 Le modèle de la règle, complété

Les classes de P1-a et P1-d sont gardées. On ajoute ce qui manque pour calculer sans ambiguïté :

| Champ (règle) | Rôle | Pourquoi le stocker |
|---|---|---|
| `version: int = 1` | concurrence des modifications de règle (comme les tickets) | deux parents, ou un parent et une génération, sur la même règle |
| `derniere_date: date \| None` | **date prévue** de la dernière carte générée : l'ancre de `dates_fixes` | un parent peut repousser l'échéance d'une carte ; la suivante reste calée sur la règle, pas sur la date déplacée. Une carte supprimée ne laisse plus rien à lire |
| `dernier_membre: str \| None` | membre **prévu** de la dernière carte, pour le tour de rôle | un échange ponctuel (« cette fois, Enfant 1 ») ne décale pas la rotation |
| `terminee_le: datetime \| None` | la fin est atteinte (règle « terminée », distincte d'« arrêtée ») | la fiche et les Paramètres affichent « Terminée le 12 mars » |

`derniere_occurrence` (P1-a) reste le numéro de la dernière carte générée, et `active` vaut faux pour une règle arrêtée **ou** terminée.

« Prochaine » (conception, section 6) **n'est pas stockée**. Elle dépend de l'instant présent (une carte en retard décale la suivante), donc on la calcule à la demande (`recurrence/apercu`, section 3.9). Cela corrige l'hypothèse de P1-a R4, qui prévoyait un champ.

**Règles croisées ajoutées à `RegleRecurrence.valider`** :

| Mode ou champ | Règle |
|---|---|
| `tour_de_role` | au moins un membre (existant) ; au plus 20 ; pas de doublon (existant) ; `modele.groupe` nul |
| `ensemble` | au moins un membre ; au plus 20 ; `modele.groupe` nul |
| `premier` | `modele.groupe` obligatoire ; `qui.membres` vide |
| `fin.date` | supérieure ou égale à `debut` |
| `fin.nombre` | de 1 à 999 |

Un groupe n'a de sens qu'avec `premier`. Un ticket qui porte à la fois des assignés et un groupe passe pour « pris » (P1-b), ce que la rotation ne veut pas dire.

### 3.3 Le calcul des dates

Module pur `recurrence.py` (pas de `hass`). « Aujourd'hui » et « maintenant » sont passés **à l'heure locale de HA**.

**Date passée.** Une date `d` (avec l'heure facultative `h` du modèle) est passée à l'instant local `maintenant` si :
- `d < maintenant.date()` ;
- ou bien `d == maintenant.date()`, `h` est donnée et `maintenant >= d h + 1 min`.

C'est la règle de `projections.instant_bascule` et `en_retard` (P2-a). Une carte générée n'est donc jamais déjà en retard.

**Construction de la RRULE.** `construire_rrule(regle, debut)` :
- `FREQ` vers `DAILY`, `WEEKLY` ou `MONTHLY` ;
- `INTERVAL` ;
- `BYDAY` vers `byweekday` ;
- `BYMONTHDAY` vers `bymonthday` (−1 compris, le dernier jour du mois) ;
- `dtstart = datetime.combine(debut, time(0))`, `wkst=MO`, `until = debut + 20 ans` (borne de sécurité).

`dateutil` ne compte pas `dtstart` comme occurrence s'il ne respecte pas la règle. Il ignore les dates invalides (le 31 d'un mois de 30 jours), comme le veut la RFC (docstring de `rrule`, l. 320-337).

**Première carte** (création de la règle) :
- `dates_fixes` : la première date de la RRULE `>= max(debut, aujourd'hui)` qui n'est pas passée ;
- `apres_fin` : `max(debut, aujourd'hui)`, ou le lendemain si cette date est passée (heure dépassée).

**Carte suivante** (passage en Fait de la carte `n`) :
- `dates_fixes` : la première date de la RRULE **strictement après** l'ancre `derniere_date` **et** non passée. On part de `max(ancre, aujourd'hui − 1 jour)`, ce qui évite de parcourir des années de dates passées.
  - Exemple : règle « lundi et jeudi », carte du lundi 30/11 finie le jeudi 3/12 à 21 h, heure du modèle 20 h. Le jeudi 3/12 est passé, donc la suivante est le lundi 7/12.
  - Une carte finie en avance (le dimanche, pour le lundi) donne bien le jeudi, parce que l'ancre est la date prévue et non la date de fin.
- `apres_fin` : la date locale du passage en Fait (`dt_util.as_local(fait_le).date()`) plus `INTERVAL` jours (`DAILY`), `7 × INTERVAL` jours (`WEEKLY`) ou `INTERVAL` mois (`MONTHLY`, par `relativedelta`).
  - Le brief dit « N jours après » ; la maquette propose « 2 semaines après ». L'unité suit la fréquence choisie, et « tous les N jours » en est le cas `DAILY`.

**Rattrapage.** Comme il n'y a jamais qu'une carte ouverte, il n'y a jamais de rafale. « Sauter les dates passées » veut dire que la carte suivante n'est jamais datée dans le passé.

**Aucune date** (borne des 20 ans atteinte, cas théorique) : la règle est traitée comme terminée.

### 3.4 Qui la fait

| Mode | Carte générée | Ancre mise à jour |
|---|---|---|
| `tour_de_role` | `assignes = [m]`, `groupe = None`, où `m = membre_suivant(qui.membres, actifs, dernier_membre)` | `dernier_membre = m` |
| `ensemble` | `assignes` = les membres de `qui.membres` qui sont actifs, dans l'ordre ; `groupe = None` | — |
| `premier` | `assignes = []`, `groupe = modele.groupe`. Le premier qui fait « C'est moi » la prend (P1-b, inchangé) | — |

**`membre_suivant`** : on part de la position de `dernier_membre` dans la liste stockée. On avance de façon circulaire jusqu'au premier membre **actif** (existant, non archivé). Si `dernier_membre` est nul ou absent de la liste, on prend le premier actif. Si aucun membre n'est actif, la carte est créée sans assigné et un avertissement est journalisé (défensif : l'archivage d'un membre d'une règle active est déjà refusé).

**Première carte en tour de rôle** : le premier membre actif de la liste.

**Membre retiré de la rotation** (modification de la règle) : `recaler_rotation(anciens, nouveaux, dernier)`.
- Si `dernier` est encore dans la nouvelle liste, il reste l'ancre.
- Sinon, l'ancre devient le membre qui le **précédait** dans l'ancienne liste et qui est encore là. Le suivant est alors celui qui venait après le membre retiré.
- Sinon, l'ancre est nulle et le suivant sera le premier de la liste.
- Exemple : la liste [A, B, C] avec B comme dernier. On retire B : l'ancre devient A et le suivant est C, qui suivait B.

Un membre **supprimé** ne peut pas l'être tant qu'il est dans une règle (P1-d). Un membre **archivé** ne peut pas l'être tant qu'il est dans une règle active (P2-a). Ces deux cas ne surviennent donc que par une règle arrêtée puis reprise, et la reprise refuse les membres archivés (`_verifier_recurrence`, inchangé). Le saut des membres inactifs dans `membre_suivant` reste comme filet.

### 3.5 La fin

À la génération de l'occurrence `n + 1`, la fin est atteinte :
- avec `apres`, si `n + 1 > fin.nombre` ;
- avec `le`, si la date calculée dépasse `fin.date`.

Dans ce cas :
- aucune carte n'est créée ;
- la règle passe à `active = false`, avec `terminee_le = maintenant` et `version + 1`, dans la même publication.

Elle reste lisible : dans la fiche de sa dernière carte (« Terminée le … · faite 10 fois ») et dans la carte « Tâches récurrentes » des Paramètres (3.10.5).

`fin.nombre` compte les **cartes générées** (numéros d'occurrence), comme le `COUNT` de la RFC 5545. Une carte sautée (3.7.3) en consomme une. C'est la question **Q2** (section 13).

À la création, une fin déjà dépassée par la première date (date de fin avant la première carte) est refusée (`ErreurValidation`, champ `fin.date`).

### 3.6 Où et quand les cartes sont générées

#### 3.6.1 Dans l'écriture même, sans attente

La génération est faite **par le gestionnaire, dans la même écriture** que le passage en Fait, et **dans le même tour de boucle**, avant l'unique `_publier` et l'unique `await self._async_sauver()`. Il n'y a ni écouteur, ni tâche de fond, ni minuterie. Conséquences :
- l'invariant de concurrence de P1-b tient : aucun `await` entre le contrôle et l'application ;
- toutes les entrées passent par là sans code de plus : glisser-déposer (`ticket/deplacer`), fiche (`ticket/modifier`), case cochée d'une liste `todo` (P2-a), action `move_ticket` (P2-b) ;
- une seule publication contient, dans l'ordre :
  1. `ticket MODIFIE` (la carte `n`, passée en Fait) ;
  2. `ticket CREE` (la carte `n + 1`) ;
  3. `recurrence MODIFIE` (ancres, version).

  Les événements sortent donc dans l'ordre : `ticket_moved`, puis `ticket_created`. Le relais met à jour les entités une seule fois.

#### 3.6.2 Condition de génération (garde d'idempotence)

Dans `_async_ecrire_ticket`, après le calcul du nouveau ticket, on génère la carte suivante si toutes ces conditions sont vraies :
- `actuel.statut != FAIT` et `ticket.statut == FAIT` (une **transition**, pas un état) ;
- `ticket.recurrence_id` désigne une règle **existante** et **active** ;
- `ticket.occurrence == regle.derniere_occurrence` (c'est la **dernière** carte générée).

Ces trois conditions suffisent à garantir « jamais de doublon » :
- remettre en Fait un ticket déjà fait ne génère rien ;
- refaire une ancienne carte non plus ;
- une seconde validation concurrente échoue sur la version, ou ne fait plus de transition (3.7.5).

#### 3.6.3 La carte générée

| Champ | Valeur |
|---|---|
| `titre`, `projet`, `description`, `priorite`, `etiquettes`, `picto` | ceux du modèle |
| `nature` | `modele.nature`, sinon la `nature_par_defaut` du projet **au moment de la génération** |
| `statut`, `ordre` | `a_faire`, en fin de colonne (`_fin_de_colonne`) |
| `echeance` | `{date: date calculée, heure: modele.heure}` |
| `assignes`, `groupe` | selon 3.4 |
| `recurrence_id`, `occurrence` | la règle, `n + 1` |
| `cree_par`, `cree_par_systeme` | `None`, `true` (prévu par P2-b, 3.5) ; le panneau affiche « Créée par la répétition » (3.10.4) |
| `version`, `cree_le`, `maj_le` | 1, maintenant |

La carte passe par `_verifier_ticket`, `_verifier_projet_actif` et `_verifier_references_actives`, comme toute création.

#### 3.6.4 Si la génération échoue

C'est un cas défensif : un fichier modifié à la main, ou un projet archivé avant ce lot. Le passage en Fait **réussit quand même**. La règle passe à `active = false` (arrêtée), dans la même publication, et un avertissement est journalisé : « Kanban familial : tâche récurrente « … » arrêtée : … ». On ne fait jamais échouer le geste d'un enfant à cause de la règle.

Pour que ce cas reste exceptionnel, **archiver un projet utilisé par une règle active est désormais refusé** (`ConflitReference`), comme pour un groupe ou un membre (P2-a) : « Impossible d'archiver le projet Maison : 1 tâche récurrente active l'utilise. Arrêtez-la d'abord. »

#### 3.6.5 Pas de travail planifié

Le brief de P2-b réservait une place à la récurrence dans le travail quotidien (`travail.py`). Elle n'est **pas utilisée** :
- une carte en retard le reste : rien ne se crée avec le temps ;
- la carte suivante naît du passage en Fait.

Aucune minuterie de plus, rien à rattraper au redémarrage.

### 3.7 Les cas du brief

#### 3.7.1 Modifier la règle

`recurrence/modifier` change la règle. Elle s'applique **aux cartes suivantes** ; la carte ouverte ne change pas, sauf demande explicite.

- **Phase de la règle.** Si `regle` ou `base` change sans `debut` fourni, `debut` devient `derniere_date` (la date prévue de la carte ouverte ; aujourd'hui si elle est nulle). Ainsi « toutes les 2 semaines » compte à partir de la carte ouverte, et non d'un début ancien que la fiche n'affiche pas. L'aperçu montre de toute façon les 3 dates qui suivront.
- **Rotation.** Si `qui.membres` change, `dernier_membre` est recalé (3.4).
- **Modèle.** Il est remplacé en entier, comme en P1-a (`qui`, `fin` et `modele` remplacés). Les cartes suivantes prennent le nouveau modèle.
- **`recalculer_carte_ouverte: true`** (case de la fiche, décochée par défaut). La carte ouverte, si elle existe et n'est pas faite, est recalée dans la même écriture :
  - sa date d'échéance devient la première date de la nouvelle règle qui n'est pas passée, en partant d'aujourd'hui ; son heure devient celle du modèle ;
  - ses assignés et son groupe sont recalculés selon 3.4, **seulement si elle est encore en À faire et que personne ne l'a prise** (`pris_par` nul). Une carte commencée garde ses assignés ;
  - `debut` et `derniere_date` prennent la nouvelle date, et `dernier_membre` le membre retenu.
- **Champs du modèle modifiés depuis la fiche d'une carte** : c'est la carte que l'utilisateur a sous les yeux. Ils s'appliquent à la carte (`ticket/modifier`) **et** au modèle (`recurrence/modifier`), voir 3.10.2. Le brief demande que la carte ne change pas « sauf si l'utilisateur le demande » : modifier son titre dans sa fiche, c'est le demander.

#### 3.7.2 Arrêter, reprendre

- **Arrêter** (`recurrence/activer`, `active: false`) : la règle passe à `active = false`. **La carte ouverte reste**, avec son `recurrence_id` et son numéro. À son passage en Fait, rien n'est généré. La fiche affiche « Répétition arrêtée » et le bouton « Reprendre la répétition ».
- **Reprendre** (`active: true`) :
  - si la règle est terminée et que sa fin est toujours atteinte : refus (`ConflitEtat`) : « La fin de cette répétition est atteinte : changez la fin d'abord. » ;
  - sinon `active = true` et `terminee_le = null`. Si la dernière carte générée est encore ouverte, rien d'autre. Sinon (faite, archivée ou supprimée), la carte suivante est créée tout de suite (3.3, avec aujourd'hui comme base pour `apres_fin`), dans la même publication ;
  - les contrôles de P2-a s'appliquent à la reprise : ni membre ni groupe archivé.

#### 3.7.3 Supprimer ou archiver la carte ouverte sans la faire (proposition)

**Proposition :** si la carte **supprimée ou archivée** est la dernière carte générée d'une règle **active**, et qu'elle **n'est pas faite**, on **passe à l'occurrence suivante** dans la même écriture :
- la carte suivante est créée comme au passage en Fait. En `dates_fixes`, sa date suit celle de la carte sautée, dates passées sautées ; en `apres_fin`, la base est aujourd'hui ;
- **le tour passe au suivant** : chaque occurrence correspond à une date et à un membre, comme dans l'aperçu ;
- la carte sautée **ne compte pas comme faite** (« Déjà faite N fois » ne la compte pas), mais elle consomme son numéro (3.5).

Cela vaut pour :
- `ticket/supprimer`, `ticket/archiver` et `ticket/ecarter` (une carte récurrente ramenée dans Idées puis écartée) ;
- le retrait d'un élément `todo` (archivage, P2-a) ;
- `async_archiver_tickets`, en lot.

`archive_done` et l'archivage du matin ne touchent que des cartes faites : ils ne génèrent rien.

**Pourquoi.** Supprimer la carte de cette semaine veut dire « pas cette fois-ci » (vacances, tâche faite autrement). Pour ne plus répéter la tâche, il y a « Arrêter la répétition ». Ne rien générer laisserait une règle active sans carte, invisible sur le tableau.

La confirmation de la fiche le dit : « Supprimer cette carte ? La suivante sera créée : lun. 7 déc., Enfant 2. Pour ne plus répéter la tâche, choisissez « Arrêter la répétition ». »

Désarchiver une carte sautée la rouvre, sans rien générer ni retirer : deux cartes peuvent alors être ouvertes un moment, sans doublon créé. Le comportement fin du tour de rôle est la question **Q1**.

#### 3.7.4 Repasser une carte de Fait à En cours

La carte `n` passe en Fait : la carte `n + 1` est créée. Puis `n` repasse en En cours (erreur de glisser, enfant qui n'avait pas fini).

- **Rien n'est retiré** : la carte `n + 1` reste. On ne supprime jamais une carte en silence : un parent ou un écran peut l'avoir vue, une notification et un événement sont partis.
- Quand `n` repasse en Fait, `n != derniere_occurrence` : **rien n'est généré**, et la rotation ne tourne pas deux fois (3.6.2).
- Deux cartes sont donc ouvertes tant que `n` n'est pas refaite. Ce n'est pas un doublon créé, et un parent peut supprimer l'une des deux. Supprimer `n` (qui n'est plus la dernière) ne génère rien ; supprimer `n + 1` génère `n + 2` (3.7.3).

Une variante qui retirerait `n + 1` si personne n'y a touché est écartée pour l'instant (question **Q3**).

#### 3.7.5 La concurrence

- **Deux écrans passent la même carte en Fait.**
  - Par le panneau : chaque `ticket/deplacer` porte la `version` lue. La première commande passe (version + 1, carte suivante) ; la seconde reçoit `version_conflict`, et le panneau se recale (P1-c).
  - Par `todo` ou `move_ticket`, sans version du client : la seconde écriture lit un ticket déjà fait. Il n'y a plus de transition (`move_ticket` vers le même statut n'écrit rien, P2-b ; `todo` ne voit aucun changement) : rien n'est généré.
  - Dans tous les cas, **une seule** carte suivante.
- **Un parent modifie la règle pendant qu'un enfant finit la carte.** La génération fait `version + 1` sur la règle. `recurrence/modifier`, `activer` et `supprimer` exigent la `version` de la règle : la commande du parent reçoit `version_conflict`, et la fiche propose « Recharger » (comportement de P1-d).
- Les commandes sont traitées une à une dans la boucle : aucun entrelacement possible entre le contrôle et l'écriture (invariant de P1-b, inchangé).

#### 3.7.6 Le fuseau horaire et l'heure d'été

- Toutes les dates de la récurrence sont des **dates locales de HA**, sans fuseau : la RRULE est calculée sur des dates à minuit. Le changement d'heure n'a **aucun effet** sur le calcul, car aucune durée ni aucun instant UTC n'y entre.
- L'heure du modèle est une **heure murale** (`HH:MM`), comme l'échéance d'un ticket : « 20 h » reste 20 h en hiver comme en été. Les entités l'interprètent dans le fuseau de HA (P2-a, `echeance_locale`), y compris pour une heure inexistante le jour du changement (`fold=0`).
- « Aujourd'hui » et « maintenant » viennent de `dt_util.as_local(self._maintenant())` : une seule horloge, celle de `freezer` dans les tests.
- La date d'un passage en Fait est `dt_util.as_local(fait_le).date()`. Exemple : une tâche finie à 0 h 30 heure de Paris le 30/03/2026 (22 h 30 UTC le 29) compte pour le 30.
- Dates de référence des tests :
  - **29/03/2026** (passage à l'heure d'été en Europe) ;
  - **25/10/2026** (retour à l'heure d'hiver) ;
  - une règle hebdomadaire du dimanche à 20 h sur ces deux dimanches ;
  - une tâche finie à 2 h 30 le 25/10 ;
  - un fuseau autre que Paris (`America/New_York`) pour vérifier qu'aucun calcul n'utilise UTC.

#### 3.7.7 Les droits

| Geste | Parent lié, admin non lié | Enfant (lié, ou tablette avec un enfant choisi) | Écran sans enfant choisi | Lecteur, Supervisor, membre archivé |
|---|---|---|---|---|
| `recurrence/creer`, `modifier`, `activer`, `supprimer` | oui | refus : « Seul un parent peut gérer une tâche récurrente. » | refus : « choisissez d'abord l'enfant » | refus : lecture seule |
| `recurrence/apercu` | oui | oui (lecture) | oui | oui (lecture) |
| Faire avancer la carte (déplacer, cocher dans `todo`, « C'est moi », rendre) | oui | ses cartes, selon P1-b (inchangé), y compris la limite d'en-cours | selon P1-b | refus |
| Supprimer, archiver la carte ouverte (donc la sauter) | oui | refus (P1-b) | refus | refus |
| Instantané avec les règles | lecture pour tous (comme les tickets) | | | |

- Une nouvelle fonction `droits.verifier_parent(acteur, "recurrence")` ajoute un message à `_MESSAGES_PARENT`.
- **La génération n'est pas un droit de l'enfant** : c'est une conséquence, côté serveur, d'un geste qu'il a le droit de faire. Elle ne passe par aucune commande qu'il pourrait détourner.
- `recurrence_id`, `occurrence` et `cree_par_systeme` restent absents de tous les schémas de ticket (WebSocket et actions) : on ne rattache pas un ticket à une règle par `ticket/modifier`.
- Les actions `kanban_familial.*` sans utilisateur (système, droits d'un parent) font avancer les cartes comme le panneau. Il n'y a pas d'action pour les règles.

### 3.8 L'intégration avec P2

#### 3.8.1 L'événement `kanban_familial_ticket_created`

On ajoute deux champs aux données propres de l'événement, pour toute création :
- `recurrence_id` : l'identifiant de la règle, ou `null` ;
- `occurrence` : le numéro de la carte, ou `null`.

Une carte générée a aussi `cree_par_systeme: true`. La première carte, créée par un parent depuis la fiche, a `cree_par` rempli. Une automatisation filtre ainsi les cartes générées (`trigger.event.data.recurrence_id is not none and trigger.event.data.cree_par_systeme`). L'acteur de l'événement est celui du geste qui a déclenché la génération (l'enfant qui a fini la carte précédente).

Les autres événements sont inchangés. Une carte générée émet `created`, et non `assigned`.

#### 3.8.2 Les notifications

Une carte générée **confiée à un parent** déclenche la notification `assignation` (réglage de P2-b « Un ticket confié à un parent »). Le message ne dit pas « Parent A vous confie… », car ce n'est pas Parent A qui la confie : il ne fait que finir la carte précédente.

| Cas | Titre | Message |
|---|---|---|
| carte générée, parent assigné | « Kanban · À votre tour » | « « Sortir les poubelles » (Quotidien), pour le jeu. 3 déc. » |
| carte générée, `premier`, groupe avec des parents | inchangé (« Kanban · Tâche à prendre ») | inchangé |

Le filtre « jamais à l'auteur » reste. `fait_enfant` est inchangé : un enfant finit une carte récurrente, les parents sont prévenus.

#### 3.8.3 Les entités

- **`todo.kanban_<projet>`** : la carte ouverte est un ticket comme un autre ; la cocher la passe en Fait et fait apparaître la suivante (`needs_action`, avec son échéance). Rien ne change dans `todo.py`.
- **Capteurs** : inchangés. La carte suivante compte dans `a_faire` dès sa création, même datée dans une semaine (risque R3).
- **`calendar.kanban_echeances`** : montre l'échéance de la carte ouverte, comme tout ticket. **Les dates futures prévues ne sont pas montrées** (tranché ici, comme le brief le permet). Raisons :
  1. avec `apres_fin`, elles dépendent du jour où la carte sera finie ;
  2. une automatisation qui se déclenche sur un événement du calendrier réagirait à des cartes qui n'existent pas encore ;
  3. il faudrait des identifiants d'événements fictifs, un recalcul quotidien et des bornes pour les règles sans fin.

  Le panneau montre déjà les 3 prochaines dates dans la fiche. Un calendrier séparé (`calendar.kanban_previsions`) pourra venir plus tard sans migration.

### 3.9 L'API WebSocket

**33 commandes** : les 28 de P2-b, plus cinq. **Le protocole reste 1** : tout est additif. Le panneau de P2-b ignore la clé `recurrences` et la collection `recurrence` (branche `default` de `appliquerUn`).

**Instantané (`tableau`, `subscribe`)** : on ajoute `"recurrences": [regle.as_dict(), …]`, toutes les règles (actives, arrêtées, terminées), avec leurs nouveaux champs. `evenement_changements` **transmet** désormais les changements de la collection `recurrence` (le filtre de P1-b, E1, est retiré).

| Commande | Champs | Réponse | Droits |
|---|---|---|---|
| `recurrence/creer` | `regle` (texte, 1 à 200), `base`, `debut` (facultatif, `AAAA-MM-JJ`, défaut : aujourd'hui), `qui` `{mode, membres}`, `fin` (facultatif) `{type, date, nombre}`, `modele` `{titre, projet, description, priorite, etiquettes, groupe, heure, picto, nature}` ; facultatifs **ensemble** (`vol.Inclusive`) : `ticket_id` et `version` pour transformer un ticket existant en première carte | `{recurrence, ticket}` | parent |
| `recurrence/modifier` | `recurrence_id`, `version` ; au moins un de `regle`, `base`, `debut`, `qui`, `fin`, `modele` (remplacés en entier) ; `recalculer_carte_ouverte` (booléen, défaut faux) | `{recurrence, ticket}` (`ticket` : la carte recalée, sinon `null`) | parent |
| `recurrence/activer` | `recurrence_id`, `version`, `active` (booléen) | `{recurrence, ticket}` (`ticket` : la carte créée à la reprise, sinon `null`) | parent |
| `recurrence/supprimer` | `recurrence_id`, `version` | `null` ; les cartes sont détachées (P1-a, inchangé) | parent |
| `recurrence/apercu` (lecture) | soit `recurrence_id` seul (règle enregistrée) ; soit un brouillon `{regle, base, debut?, qui, fin?, heure?}`, avec `recurrence_id` facultatif pour en reprendre les ancres ; `nombre` (1 à 5, défaut 3) | voir ci-dessous | lecture (comme `tableau`) |

**Réponse de `recurrence/apercu`** :

```json
{
  "prochaines": [
    {"occurrence": 15, "date": "2026-12-03", "heure": "20:00",
     "assignes": ["enfant_2"], "groupe": null, "estimee": false}
  ],
  "terminee": false,
  "carte_ouverte": "<ticket_id>",
  "nb_faites": 14
}
```

- Contenu de `prochaines` :
  - pour une règle enregistrée, les cartes **après la carte ouverte**, en supposant que celle-ci est finie maintenant ;
  - pour un brouillon de création, **la première carte et les suivantes**.
- Avec `apres_fin`, chaque date est estimée en supposant chaque carte finie le jour de son échéance (`estimee: true`). La fiche affiche « si elle est finie aujourd'hui, elle revient le … ».
- `terminee` est vrai s'il n'y aura plus de carte : la carte ouverte est la dernière, ou la règle est arrêtée ou terminée.
- `nb_faites` : le nombre de cartes de la règle passées en Fait (`fait_le` renseigné), **archivées comprises**. Il vaut `null` pour un brouillon sans règle.
- Le calcul est borné : 5 cartes au plus, `until` à 20 ans.

**Schémas.** Ils sont fermés (clé inconnue refusée), sans coercition, avec des messages en français et le champ fautif (`champs`), comme les commandes existantes. `qui.membres` : liste d'identifiants, 20 au plus. `fin.nombre` : 1 à 999. `INTERVAL` : 1 à 999 (déjà contrôlé par `valider_rrule`).

**Déroulé d'une commande d'écriture** (invariant de P1-b, inchangé) : schéma, entrée chargée, puis, **sans aucune attente**, acteur, règle visée (existence, version), droits, écriture.

**Erreurs.**
- Règle inconnue : `not_found`.
- Version périmée : `version_conflict`.
- Fin atteinte à la reprise, ou ticket à rattacher déjà récurrent, fait, en idée ou archivé : `conflict`.
- Validation : `invalid_format` avec `champs`. Les champs de la règle sont préfixés comme le chemin du modèle (`qui.membres`, `fin.date`, `modele.titre`…), et le panneau les place sous la bonne partie du formulaire.

### 3.10 Le panneau

#### 3.10.1 Où se trouve le formulaire

La fiche de P1-d a déjà une ligne « Répéter », désactivée, avec « bientôt » (`kf-fiche.ts`, `_repeter()`). Elle devient un sélecteur à quatre choix (maquette) : **Une fois · Chaque jour · Chaque semaine · Chaque mois**, avec `role="radiogroup"`. Hors de « Une fois », la section « Répéter » s'ouvre (nouveau composant `kf-repeter.ts`) :

| Élément | Comportement |
|---|---|
| « Elle revient » | deux choix : « À dates fixes » (aide : « Les poubelles, le lundi et le jeudi ») et « Après avoir été finie » (aide : « Changer les draps, 2 semaines après ») |
| « Tous les / Toutes les [− N +] jours / semaines / mois » | intervalle de 1 à 99, boutons « Moins » et « Plus » avec `aria-label` |
| Jours de la semaine | semaine à dates fixes seulement : 7 boutons ronds L M M J V S D, `aria-pressed`, `aria-label` « lundi »… ; au moins un jour |
| Jour du mois | mois à dates fixes seulement : « le [1 à 28, ou dernier jour] du mois » (`BYMONTHDAY`, −1 pour le dernier jour) ; par défaut, le jour de « Commence le » (28 au plus) |
| « Commence le » | création et conversion seulement : date, par défaut aujourd'hui (`debut`) |
| « À faire avant » | heure facultative du modèle (`modele.heure`) ; c'est l'heure de l'échéance de la fiche |
| « Qui la fait à chaque fois » | « À tour de rôle », « Tous ensemble », « Le premier qui la prend » |
| Ordre (tour de rôle) | les membres choisis, dans l'ordre, avec des flèches ; chaque puce a « Avancer » et « Reculer » (boutons accessibles). Le glisser n'est pas requis |
| Groupe (premier) | les puces de groupe de la fiche ; un groupe est obligatoire (« Choisis le groupe qui pourra la prendre. ») |
| « S'arrête » | « Jamais », « À une date » (champ date), « Après un nombre de fois » (champ nombre, 1 à 999) |
| Résumé et aperçu | encadré blanc : le **résumé en clair** (3.10.3), les **3 prochaines dates** en puces « jeu. 3 déc. · Enfant 2 » avec l'avatar, puis la ligne de règle (« Si elle n'est pas faite à temps, la carte reste en retard et ne se dédouble pas. » ; avec `apres_fin` : « Exemple : finie aujourd'hui, elle revient le lun. 14 déc. »). Zone `aria-live="polite"` |
| « Recalculer aussi la carte ouverte » | édition d'une carte récurrente, seulement si la base, la fréquence, les jours, le jour du mois ou « qui » ont changé : case à cocher, décochée, avec l'aide « Sa date suit la nouvelle règle ; qui la fait aussi, si elle n'est pas commencée. » |

**L'aperçu** vient du serveur (`recurrence/apercu`) et reste la seule source des dates.
- Il est relu 300 ms après le dernier changement du formulaire. Seule la réponse la plus récente compte (numéro de demande).
- Pendant le calcul, les puces précédentes restent affichées, atténuées.
- En cas d'erreur de validation, le message s'affiche sous la partie fautive, sans puces.
- Les contrôles évidents se font **avant** l'appel, côté panneau, sans réseau :
  - semaine sans jour : « Choisis au moins un jour. » ;
  - tour de rôle ou ensemble sans membre : « Choisis au moins une personne. » ;
  - « le premier » sans groupe ;
  - fin manquante.

#### 3.10.2 Trois situations dans la fiche

**a) Création** (fiche complète d'un parent, « Répéter » sur une fréquence) :
- la colonne est fixée à « À faire » : « Une tâche récurrente commence dans « À faire ». » ;
- le champ « Échéance » est remplacé par « Commence le » et « À faire avant » ;
- les puces « Assigné à » donnent `qui.membres` : **l'ordre de sélection est l'ordre de la rotation**. Les puces de groupe donnent `modele.groupe` pour « le premier » ;
- « Enregistrer » envoie **une** commande, `recurrence/creer`. Le modèle reprend les champs de la fiche : titre, projet, description, priorité, étiquettes, picto, la nature si le parent l'a choisie (sinon `null`, donc celle du projet), et l'heure. La règle et la première carte arrivent par les événements.

**b) Rendre récurrent un ticket existant** (édition d'un ticket non récurrent en À faire, En cours ou En attente) :
- « Répéter » est actif ;
- sur une idée ou un ticket fait, il est désactivé, avec l'aide « Une idée se répète une fois validée. » ou « Ce ticket est fait. » ;
- « Enregistrer » envoie d'abord `ticket/modifier` avec la différence, s'il y en a une (comme `_valider` en P1-d). Puis `recurrence/creer` avec `ticket_id` et la `version` reçue : **ce ticket devient la carte n° 1**, avec son échéance s'il en a une, sinon la première date calculée.

**c) Édition d'une carte récurrente** (le ticket a un `recurrence_id`) :
- **En-tête** : « Quotidien · Ticket récurrent » avec le picto de répétition (maquette).
- **Champs partagés** avec le modèle, en haut : titre, picto, projet, nature, description, étiquettes, priorité.
- **Bloc « Cette carte »** : colonne, date d'échéance, « Cette fois » (assignés et groupe de la carte), attente. Ces champs ne valent que pour cette carte.
- **Section « Répéter »**, préremplie depuis la règle. Ses puces « Qui la fait à chaque fois » éditent `qui.membres` ou le groupe de la règle.
- **Ligne d'historique** (maquette) : « Créée par Parent A le 27 nov. · Déjà faite 14 fois · Carte n° 15 · Prochaine : jeu. 3 déc., Enfant 2 ». Les valeurs viennent de `recurrence/apercu`, lu à l'ouverture.
- **« Enregistrer »** :
  1. `ticket/modifier` pour la différence de la carte (champs partagés compris) ;
  2. puis `recurrence/modifier`, si la règle change, avec la `version` de la règle lue dans l'état. Le modèle reçoit les champs partagés modifiés et l'heure ; les réglages de « Répéter » et `recalculer_carte_ouverte` suivent.

  Une mention sous la section le dit : « Les changements du titre, du picto, du projet, de la nature et de la description valent aussi pour les prochaines cartes. » Si la seconde commande échoue, la première reste enregistrée : l'origine est recalée et l'erreur s'affiche (même règle que `_valider` en P1-d). Un `version_conflict` sur la règle affiche le bandeau « modifiée ailleurs » avec « Recharger ».
- **Pied** :
  - « Arrêter la répétition » (bouton de danger), avec la confirmation en ligne « Arrêter ? La carte ouverte reste ; les suivantes ne seront plus créées. » (`recurrence/activer`, `active: false`) ;
  - sur une règle arrêtée : « Reprendre la répétition » ;
  - sur une règle terminée : « Répétition terminée le … », sans bouton ;
  - « Supprimer » et « Archiver » gardent leur place (P1-d), avec le texte de confirmation de 3.7.3.

Pour « Répéter », la fiche simplifiée (enfant, tablette) ne change pas : un enfant ne crée ni ne modifie de règle.

#### 3.10.3 Le résumé en clair

Fonction pure `resumeEnClair(brouillon, etat)` dans `etat/recurrence.ts` (français, comme tous les textes du panneau) :

| Partie | Formes |
|---|---|
| Fréquence, dates fixes | « Tous les jours » ; « Tous les 2 jours » ; « Toutes les semaines le lundi et le jeudi » ; « Toutes les 2 semaines le lundi » ; « Tous les mois le 5 » ; « Tous les 3 mois le dernier jour » |
| Fréquence, après avoir été finie | « 1 jour après avoir été finie » ; « 2 semaines après avoir été finie » ; « 1 mois après avoir été finie » |
| Heure | « , avant 20 h » ; « , avant 7 h 30 » |
| Qui | « , à tour de rôle : Enfant 1, Enfant 2 » ; « , tous ensemble : Enfant 1 et Enfant 2 » ; « , pour le premier du groupe Enfants qui la prend » |
| Fin | rien ; « , jusqu'au 31 janv. 2027 » ; « , 10 fois » |

Exemple du brief : « Toutes les semaines le lundi et le jeudi, à tour de rôle : Léa, Tom ». Les jours suivent l'ordre de la semaine, et les listes s'énumèrent avec « et ». Les membres archivés sont affichés avec la mention d'archive de P2-a.

#### 3.10.4 La carte du tableau et l'aperçu

- **Carte** (`kf-carte.ts`) : un petit picto de répétition (même tracé que la maquette) dans le pied, avant l'échéance, avec `role="img"`, `aria-label` et `title` « Ticket récurrent ». **Pas de numéro sur la carte** (brief).
- **Aperçu** (`kf-apercu.ts`) :
  - une ligne « Ticket récurrent · carte n° 15 · Prochaine : jeu. 3 déc., Enfant 2 » (`recurrence/apercu`, lu à l'ouverture de l'aperçu) ;
  - « Répétition arrêtée » ou « Dernière fois » si `terminee` ;
  - « Créée par la répétition » au lieu de « Créé par une automatisation » quand `recurrence_id` et `cree_par_systeme` sont vrais.
- L'aperçu d'un enfant montre la même ligne : c'est une lecture.

#### 3.10.5 Les Paramètres : « Tâches récurrentes »

Nouvelle carte `kf-param-recurrences.ts`, sous « Projets ». Elle permet de garder visible une règle terminée ou arrêtée quand sa dernière carte a été archivée.

- **Une ligne par règle** : picto et titre du modèle, résumé en clair, état (« active », « arrêtée », « terminée le … »).
- **Boutons** : « Arrêter » ou « Reprendre », et « Supprimer » (confirmation en ligne : « Supprimer la règle ? Les cartes déjà créées restent, sans la répétition. »).
- Une règle active dont la carte ouverte est sur le tableau a un lien « Ouvrir la carte », qui ouvre sa fiche.
- La liste vient de l'état (`recurrences`) et se met à jour par les événements.

#### 3.10.6 Téléphone et tablette

Sur téléphone, la fiche est en plein écran (P1-d). La section « Répéter » passe sur une colonne :
- les sélecteurs à 4 choix passent à la ligne si besoin (2 × 2) ;
- les 7 jours tiennent sur une ligne de 7 × 36 px avec 6 px d'écart, soit 288 px ;
- les puces de l'aperçu passent à la ligne ;
- les cibles tactiles font au moins 36 px, comme dans la maquette.

Sur la tablette de 10 pouces (1280 × 800), la fiche garde la largeur de P1-d. Tests en jsdom avec `narrow`, et captures dans les deux tailles (section 9).

---

## 4. Modèle et migration (Store 1.6)

### 4.1 `const.py`

```python
# 1.6 (lot P3-a) : version, derniere_date, dernier_membre et terminee_le des
# règles de récurrence.
STORAGE_MINOR_VERSION = 6

RECURRENCE_MEMBRES_MAX: Final = 20
RECURRENCE_FOIS_MAX: Final = 999
APERCU_MAX: Final = 5
APERCU_DEFAUT: Final = 3
HORIZON_RECURRENCE_ANS: Final = 20
```

### 4.2 `models.py`

| Classe | Champ ou règle | Type et défaut | Lecture |
|---|---|---|---|
| `RegleRecurrence` | `version` | `int = 1` | `_entier(d.get("version", 1), minimum=1)` |
| | `derniere_date` | `date \| None = None` | `_date_facultative` |
| | `dernier_membre` | `str \| None = None` | `_identifiant_facultatif` |
| | `terminee_le` | `datetime \| None = None` | `_horodatage_facultatif` |
| | `valider()` | règles croisées de 3.2 | — |
| `FinRecurrence` | `nombre` | 999 au plus (dans `valider` de la règle) | inchangée |

`as_dict` écrit les quatre champs. Aucune énumération ne change.

### 4.3 Migration 1.5 → 1.6 (`storage.py`)

```python
def _migrer_1_6(donnees):
    """1.5 -> 1.6 (idempotente) : règles de récurrence (lot P3-a)."""
    recurrences (dict) : pour chaque règle (dict) :
        setdefault("version", 1)
        setdefault("derniere_date", None)
        setdefault("dernier_membre", None)
        setdefault("terminee_le", None)
MIGRATIONS = {..., (1, 6): _migrer_1_6}
```

Avant ce lot, aucune règle ne pouvait être créée par l'interface : la migration touche en pratique une collection vide.

**Ancres nulles** (fichier migré, ou retour arrière puis retour). Repli défini dans `recurrence.py`, et testé :
- `derniere_date` nulle : l'échéance de la dernière carte générée si elle existe encore, sinon aujourd'hui ;
- `dernier_membre` nul : le premier assigné de cette carte s'il est dans la rotation, sinon « aucun » (le suivant sera le premier de la liste).

**Retour arrière vers 0.6.0 (Store 1.5)** : 1.5 relit le fichier 1.6 (champs inconnus ignorés par `from_dict`) et les perd à la prochaine écriture. 0.6.0 ne génère rien ; les cartes restent. Au retour en 1.6, les ancres sont nulles et le repli ci-dessus s'applique (risque R6).

### 4.4 Gestionnaire (`manager.py`)

| Changement | Détail |
|---|---|
| `instantane()` | + `"recurrences": [r.as_dict() for r in self._recurrences.values()]` |
| `_maintenant_local()` | `dt_util.as_local(self._maintenant())` : une seule horloge |
| `_construire_carte(regle, numero, jour, assignes, groupe) -> Ticket` | carte générée de 3.6.3, validée, **sans publier** |
| `_suivante(regle, *, fait_le, maintenant) -> tuple[list[Changement], RegleRecurrence]` | calcule la carte suivante ou la fin (3.3 à 3.5), applique en mémoire, renvoie les changements à ajouter au lot ; sur `ErreurValidation`, la règle est arrêtée (3.6.4) |
| `_async_ecrire_ticket` | après le calcul du ticket, la garde de 3.6.2, puis `_suivante` ; **un seul** `_publier` |
| `async_archiver_ticket`, `async_archiver_tickets`, `async_supprimer_ticket` | saut de la carte ouverte non faite (3.7.3), même publication |
| `async_creer_recurrence(..., ticket_id=None, version_attendue=None)` | règle **et** première carte (ou rattachement du ticket), une publication ; `version` 1 ; ancres posées |
| `async_modifier_recurrence(id, *, version_attendue, recalculer_carte_ouverte=False, ...)` | version ; `debut` recalé (3.7.1) ; rotation recalée ; carte ouverte recalée sur demande ; `version + 1` |
| **nouvelle** `async_activer_recurrence(id, active, *, version_attendue, origine)` | arrêt et reprise (3.7.2) |
| `async_supprimer_recurrence(id, *, version_attendue=None, origine)` | contrôle de version ; détachement inchangé |
| `_verifier_recurrence` | + projet du modèle non archivé pour une règle active ; règles croisées du modèle |
| `async_modifier_projet` | archivage refusé si une règle **active** utilise le projet (3.6.4) |
| `carte_ouverte(regle) -> Ticket \| None` | la carte de numéro `derniere_occurrence`, non archivée et non faite |
| `nb_faites(regle_id) -> int` | cartes de la règle avec `fait_le`, archivées comprises |

`_CHAMPS_RECURRENCE` garde `active` pour les appels internes. Le WebSocket n'expose `active` que par `recurrence/activer`.

---

## 5. Critères d'acceptation

**Stockage et dépendance**

- **CA1 : Store 1.6.**
  - Un fichier 1.5 passe en 1.6 avec les valeurs de 4.3 ; l'étape est idempotente.
  - Un fichier 1.1 passe en 1.6 par toutes les étapes ; une mineure 1.7 est acceptée telle quelle ; le premier démarrage écrit en 1.6.
  - Une règle aux ancres nulles se calcule par le repli de 4.3.
- **CA2 : modèle et dépendance.**
  - `RegleRecurrence.valider` applique les règles croisées de 3.2 ; chaque violation est refusée avec son champ.
  - Le manifeste déclare `python-dateutil>=2.8.2` et passe en version 0.7.0 ; hassfest reste vert.

**Calcul**

- **CA3 : dates fixes.**
  - Jour (intervalle 1 et 2), semaine (un jour, plusieurs jours, intervalle 2) et mois (le 5, le 31, le dernier jour, intervalle 3) donnent la première date et les suivantes de 3.3.
  - La carte suivante est datée strictement après la date prévue de la précédente, jamais dans le passé. L'heure dépassée du jour compte comme passée.
  - Une carte finie en avance garde la date suivante de la règle ; une carte repoussée à la main ne décale pas la règle.
- **CA4 : après avoir été finie.**
  - La carte suivante est datée de la date locale du passage en Fait plus N jours, N semaines ou N mois. Un mois à partir du 31 donne le dernier jour du mois suivant.
- **CA5 : qui.**
  - Tour de rôle : chaque carte va au suivant de la liste, en boucle ; les membres inactifs sont sautés.
  - Ensemble : tous les membres actifs de la liste sont assignés.
  - Premier : la carte est confiée au groupe, sans assigné, et « C'est moi » la donne à l'enfant qui la prend (P1-b).
  - Retirer de la liste le membre qui a la carte ouverte fait passer au membre qui le suivait.
- **CA6 : fin.**
  - Avec `jamais`, les cartes continuent.
  - Avec `le`, aucune carte n'est datée après la date de fin. Avec `apres N`, la carte N est la dernière.
  - Quand la fin est atteinte, aucune carte n'est créée, et la règle passe à `active = false` avec `terminee_le`, dans la même publication que le passage en Fait.
  - Une fin antérieure à la première carte est refusée à la création.

**Génération**

- **CA7 : création d'une règle.** `recurrence/creer` crée la règle et la carte n° 1 en une publication, dans cet ordre :
  - carte en À faire, en fin de colonne ;
  - modèle copié (titre, projet, description, priorité, étiquettes, picto, nature ou nature du projet), échéance à la première date et à l'heure du modèle ;
  - qui selon le mode ; `cree_par` = le parent.

  Avec `ticket_id` et `version`, le ticket existant devient la carte n° 1, avec son échéance gardée ou complétée. Un ticket en idée, fait, archivé ou déjà récurrent est refusé (`conflict`).
- **CA8 : passage en Fait.**
  - La dernière carte d'une règle active passe en Fait, par n'importe quelle voie : glisser (`ticket/deplacer`), fiche (`ticket/modifier`), case `todo`, action `move_ticket`.
  - La carte suivante est alors créée en À faire **dans la même publication** (`ticket` modifié, `ticket` créé, `recurrence` modifiée), avec `occurrence = n + 1`, `cree_par` nul et `cree_par_systeme` vrai.
  - Une seule sauvegarde a lieu.
- **CA9 : retard sans doublon.** Une carte non faite reste seule, même des semaines après sa date (horloge avancée, travail du matin passé) : aucune autre carte n'est créée.
- **CA10 : retour en arrière.**
  - Fait, puis En cours, puis Fait : une seule carte suivante existe, et la rotation n'a avancé qu'une fois.
  - Refaire une carte qui n'est plus la dernière ne génère rien.
- **CA11 : concurrence.**
  - Deux `ticket/deplacer` vers Fait avec la même version : le second reçoit `version_conflict`, et une seule carte suivante existe.
  - Deux passages en Fait sans version (`todo` puis `move_ticket`) : une seule carte suivante.
  - `recurrence/modifier` avec une version de règle périmée (règle avancée par une génération) : `version_conflict`, rien ne change.
- **CA12 : carte sautée.**
  - Supprimer, archiver ou écarter la dernière carte non faite d'une règle active crée la suivante dans la même publication : date suivante en dates fixes (ou aujourd'hui plus N en `apres_fin`), tour au suivant, numéro suivant.
  - La carte sautée ne compte pas dans `nb_faites`.
  - Les mêmes gestes sur une carte faite, une ancienne carte ou la carte d'une règle arrêtée ne génèrent rien.
- **CA13 : modifier la règle.**
  - Les cartes suivantes suivent la nouvelle règle et le nouveau modèle ; la carte ouverte ne change pas.
  - Avec `recalculer_carte_ouverte`, sa date suit la nouvelle règle. Ses assignés aussi, si elle est en À faire et non prise ; une carte commencée garde ses assignés.
  - Sans `debut`, un changement de `regle` ou de `base` cale la phase sur la carte ouverte.
- **CA14 : arrêter et reprendre.**
  - Arrêter garde la carte ouverte, qui ne génère plus rien.
  - Reprendre avec une carte ouverte ne crée rien ; sans carte ouverte, la carte suivante est créée tout de suite.
  - Reprendre une règle dont la fin est atteinte est refusé (`conflict`).
- **CA15 : fuseau et heure d'été.**
  - Avec `Europe/Paris` et une horloge figée, une règle hebdomadaire du dimanche à 20 h garde 20 h heure locale avant et après le 29/03/2026 et le 25/10/2026.
  - Une tâche finie à 0 h 30 locale compte pour le jour local (`apres_fin`).
  - Le même scénario sous `America/New_York` donne les mêmes dates locales.
- **CA16 : droits.**
  - La table de 3.7.7 est respectée, profil par profil : parent lié, admin non lié, enfant lié, tablette avec et sans enfant, lecteur, Supervisor, membre archivé.
  - Après un refus, rien n'a changé : versions, fichier, publications.
  - Un enfant qui passe sa carte en Fait déclenche la génération.
  - `recurrence_id` et `occurrence` sont refusés par les schémas de `ticket/creer` et `ticket/modifier`.

**API et P2**

- **CA17 : WebSocket.**
  - 33 commandes ; protocole 1.
  - L'instantané contient `recurrences` ; les changements de règle sont transmis aux abonnés.
  - Les cinq commandes ont les schémas, réponses et erreurs de 3.9.
  - `recurrence/apercu` renvoie les prochaines cartes (numéro, date, heure, assignés, groupe, `estimee`), `terminee`, `carte_ouverte` et `nb_faites`, pour une règle enregistrée comme pour un brouillon, 5 au plus.
- **CA18 : P2.**
  - `ticket_created` porte `recurrence_id` et `occurrence`.
  - Une carte générée confiée à un parent lui envoie « Kanban · À votre tour » (sauf s'il est l'auteur, ou si le réglage est coupé). Les autres notifications sont inchangées.
  - La liste `todo` montre la carte ouverte, et la cocher fait apparaître la suivante.
  - Le calendrier montre l'échéance de la carte ouverte, et aucune date future.
- **CA19 : projet d'une règle active.** L'archivage d'un projet utilisé par le modèle d'une règle active est refusé (`conflict`, message avec le nombre de règles) ; il est permis une fois la règle arrêtée.

**Panneau**

- **CA20 : formulaire.**
  - « Répéter » propose Une fois, Chaque jour, Chaque semaine et Chaque mois, dans les trois situations de 3.10.2. Il est désactivé sur une idée ou un ticket fait, et absent de la fiche simplifiée.
  - Chaque réglage de 3.10.1 envoie la bonne RRULE, la bonne base et les bons qui, fin et modèle. L'ordre de sélection fait la rotation ; « Avancer » et « Reculer » le changent.
  - Les erreurs locales et celles du serveur s'affichent sous la bonne partie.
- **CA21 : résumé et aperçu.**
  - Le résumé en clair suit 3.10.3 pour chaque combinaison testée.
  - Les 3 prochaines dates viennent de `recurrence/apercu`, relues 300 ms après le dernier changement ; une réponse dépassée est ignorée.
  - Avec `apres_fin`, l'exemple « finie aujourd'hui, elle revient le … » s'affiche.
- **CA22 : carte et aperçu.**
  - Une carte récurrente porte le picto « Ticket récurrent », sans numéro.
  - L'aperçu montre « carte n° N » et « Prochaine : date, qui » (ou « Répétition arrêtée », « Dernière fois »), et « Créée par la répétition » pour une carte générée.
- **CA23 : édition d'une carte récurrente.**
  - En-tête « Ticket récurrent », bloc « Cette carte », section « Répéter » préremplie, ligne « Déjà faite N fois · Carte n° N · Prochaine … ».
  - « Enregistrer » envoie `ticket/modifier` puis `recurrence/modifier` (champs partagés compris).
  - La case « Recalculer aussi la carte ouverte » n'apparaît que si le rythme ou « qui » change.
  - « Arrêter la répétition » et « Reprendre la répétition » fonctionnent avec leur confirmation.
  - Les confirmations de suppression et d'archivage annoncent la carte suivante.
- **CA24 : Paramètres.** La carte « Tâches récurrentes » liste chaque règle avec son résumé et son état, et permet d'arrêter, de reprendre et de supprimer (avec confirmation) ; elle se met à jour par les événements.
- **CA25 : téléphone, tablette, accessibilité.**
  - À 390 × 844, la section « Répéter » tient sans défilement horizontal, les 7 jours tiennent sur une ligne et les cibles font au moins 36 px.
  - Les groupes de choix sont des `radiogroup`, et les jours ont `aria-pressed`. L'aperçu est annoncé (`aria-live`).
  - Les contrôles d'accessibilité existants (`accessibilite.test.ts`) passent sur la nouvelle section.
- **CA26 : démonstration et livraison.**
  - Le faux serveur de démonstration gère les cinq commandes.
  - Captures de la section 9.
  - Bundle reconstruit, identique sous Linux ; `package.json` et manifeste en 0.7.0.
  - READMEs à jour.

---

## 6. Plan technique

### 6.1 Ordre de réalisation

| # | Étape | Fichiers |
|---|---|---|
| 1 | Constantes (4.1) | `const.py` |
| 2 | Modèle : quatre champs de la règle, règles croisées | `models.py` |
| 3 | Migration 1.6 ; tests de stockage adaptés (mineure 6, « 1.7 acceptée ») | `storage.py` |
| 4 | **Moteur pur** et ses tests, **avant** le gestionnaire (3.3 à 3.5) | `recurrence.py` (nouveau), `tests/test_recurrence_calcul.py` |
| 5 | Gestionnaire : génération, saut, création, modification, activation, suppression avec version, garde de l'archivage d'un projet (4.4) | `manager.py` |
| 6 | Droits : message `recurrence` | `droits.py` |
| 7 | WebSocket : instantané, transmission des règles, cinq commandes ; docstring « 33 commandes » | `websocket.py` |
| 8 | Événement `created` (`recurrence_id`, `occurrence`) | `evenements.py` |
| 9 | Notification « À votre tour » | `notifications.py` |
| 10 | Manifeste (`requirements`, 0.7.0) | `manifest.json` |
| 11 | Tests Python (7.1) ; `pytest`, `ruff check`, `ruff format --check` | `tests/` |
| 12 | Types et client : `Recurrence`, `ApercuRecurrence`, collection `recurrence`, `Instantane.recurrences` ; `creerRecurrence`, `modifierRecurrence`, `activerRecurrence`, `supprimerRecurrence`, `apercuRecurrence` | `api/types.ts`, `api/client.ts` |
| 13 | État : `recurrences` dans `EtatTableau` (appliquées si la version est plus récente, comme les tickets) | `etat/tableau.ts` |
| 14 | Logique pure du formulaire : `BrouillonRecurrence`, `versRrule` et `depuisRrule`, `resumeEnClair`, `validerRecurrence`, `differenceRegle`, `CHAMPS_PARTAGES` | `etat/recurrence.ts` (nouveau) |
| 15 | Section « Répéter » | `composants/kf-repeter.ts` (nouveau) |
| 16 | Fiche : trois situations, bloc « Cette carte », enregistrement en deux temps, arrêter et reprendre, confirmations | `composants/kf-fiche.ts`, `etat/fiche.ts` |
| 17 | Carte, aperçu | `composants/kf-carte.ts`, `composants/kf-apercu.ts` |
| 18 | Paramètres « Tâches récurrentes » | `composants/kf-param-recurrences.ts` (nouveau), `composants/kf-parametres.ts` |
| 19 | Textes et styles | `textes.ts`, `theme.ts` |
| 20 | Tests frontend (7.2) ; `npm run lint`, `typecheck`, `test`, `build` (deux fois, même SHA-256) | `frontend/test/**`, `custom_components/kanban_familial/frontend/` |
| 21 | Démonstration : faux serveur (moteur simplifié en TypeScript, **dans `demo/` seulement**), données (« Sortir les poubelles », lundi et jeudi, à tour de rôle ; « Changer les draps », 2 semaines après) | `frontend/demo/` |
| 22 | Captures ; READMEs (« Où en est le code », exemple d'automatisation sur `ticket_created` d'une carte générée) | `frontend/captures/P3-a/`, `developpement/README.md`, `frontend/README.md` |
| 23 | Conception et brief commun (section 12) | `conception/conception.html`, `developpement/brief-commun.md` |

### 6.2 Esquisses

**`recurrence.py`** (pur, sans `hass`)

```python
@dataclass(frozen=True, slots=True)
class Occurrence:
    numero: int
    date: date
    heure: time | None
    assignes: tuple[str, ...]
    groupe: str | None
    estimee: bool = False          # apres_fin : date supposée

def construire_rrule(regle: str, debut: date) -> rrule: ...      # wkst=MO, until
def est_passee(jour: date, heure: time | None, maintenant: datetime) -> bool: ...
def ajouter_periode(jour: date, regle: str) -> date: ...         # apres_fin, relativedelta
def premiere_date(regle: RegleRecurrence, maintenant: datetime) -> date | None: ...
def date_suivante(regle: RegleRecurrence, *, ancre: date, base_apres_fin: date,
                  maintenant: datetime) -> date | None: ...
def membre_suivant(liste: Sequence[str], actifs: Set[str], dernier: str | None) -> str | None: ...
def recaler_rotation(anciens: Sequence[str], nouveaux: Sequence[str],
                     dernier: str | None) -> str | None: ...
def qui_de(regle: RegleRecurrence, actifs: Set[str], dernier: str | None
           ) -> tuple[tuple[str, ...], str | None, str | None]: ...   # assignes, groupe, nouvel ancre
def fin_atteinte(regle: RegleRecurrence, numero: int, jour: date | None) -> bool: ...
def apercu(regle: RegleRecurrence, *, actifs: Set[str], ancre_date: date | None,
           ancre_membre: str | None, prochain_numero: int, maintenant: datetime,
           inclure_premiere: bool, nombre: int) -> list[Occurrence]: ...
```

`maintenant` est toujours un instant **local** (avec le fuseau de HA). Les tests passent `datetime(..., tzinfo=ZoneInfo("Europe/Paris"))`.

**Génération dans `_async_ecrire_ticket`** (aucune attente avant `_publier`) :

```python
lot = [self._changement_ticket(Action.MODIFIE, ticket, actuel)]
if actuel.statut != Statut.FAIT and ticket.statut == Statut.FAIT:
    lot.extend(self._generer_si_derniere(ticket, base=ticket.fait_le))
self._publier(lot, origine)
await self._async_sauver()
```

**`websocket.py`** (extrait)

```python
_QUI = {vol.Required("mode"): vol.In([m.value for m in ModeQui]),
        vol.Optional("membres", default=list): vol.All([_ID], vol.Length(max=20))}
_FIN = vol.Any(None, {vol.Required("type"): vol.In([t.value for t in TypeFin]),
                      vol.Optional("date"): vol.Any(None, str),
                      vol.Optional("nombre"): vol.Any(None, borne(1, 999))})
_MODELE = {vol.Required("titre"): _TEXTE, vol.Required("projet"): _ID,
           vol.Optional("description"): _DESCRIPTION, vol.Optional("priorite"): _PRIORITE,
           vol.Optional("etiquettes"): _ETIQUETTES, vol.Optional("groupe"): _GROUPE,
           vol.Optional("heure"): vol.Any(None, str), vol.Optional("picto"): _PICTO,
           vol.Optional("nature"): vol.Any(None, _NATURE)}
_REGLE_CIBLE = {vol.Required("recurrence_id"): _ID, vol.Required("version"): _entier_pos}
```

### 6.3 Points d'attention pour le développeur

- **Invariant de concurrence.** La génération, le saut et le recalage se font **entre** le premier contrôle et `_publier`, sans `await`. Ne pas passer par `async_creer_ticket`, qui publie et sauvegarde : construire la carte avec `_construire_carte`, l'insérer, puis publier une seule fois.
- **Ordre du lot publié.** Ticket modifié, puis ticket créé, puis règle. Les tests d'événements (`moved` puis `created`) et le relais en dépendent.
- **Une seule horloge.** `self._maintenant()`, ramenée à l'heure locale ; jamais `date.today()` ni `datetime.now()`.
- **`dateutil`.** Construire `rrule(...)` avec des `datetime` naïfs à minuit (dates locales). Ne jamais lui passer d'instants avec fuseau.
- **Tests existants à adapter.**
  - `test_28_commandes_enregistrees` devient `test_33_…`.
  - Mineure 6 dans `test_storage*.py`.
  - Instantané avec `recurrences`.
  - P1-b, E1 : `evenement_changements` transmet maintenant la collection `recurrence` ; le test qui vérifiait l'absence change de sens.
  - `async_creer_recurrence` crée maintenant une carte : les tests de P1-a qui comptent les tickets après une création de règle sont à ajuster.
- **Panneau.** `recurrence/apercu` n'est jamais appelé à chaque frappe : délai de 300 ms et numéro de demande. Une fiche fermée ignore les réponses tardives.
- **Langue.** Les textes du panneau et des notifications sont en français ; `hass.config.language` vaut `en` dans les tests.

---

## 7. Tests attendus

### 7.1 Tests Python

Fixtures existantes (`kanban`, `utilisateurs`, `famille`, `ClientWS`, `appeler_todo`, `appeler_action`, `telephones`, `evenements`, `freezer`). Ajout dans `common.py` : `regle(kanban, **surcharge)`, qui crée par le gestionnaire une règle « Sortir les poubelles », lundi et jeudi, à tour de rôle entre Enfant 1 et Enfant 2.

| Fichier | Tests | CA |
|---|---|---|
| `test_recurrence_calcul.py` (pur) | `construire_rrule` : `wkst` lundi, `until` ; `est_passee` (veille, jour même avant et après l'heure, sans heure) ; première date et date suivante pour : jour ×1 et ×2, semaine un jour, **lundi et jeudi**, **toutes les 2 semaines** (phase depuis `debut`), mois le 5, le 31 (mois sautés, comportement RFC documenté), le dernier jour (−1), tous les 3 mois ; ancre en avance, ancre repoussée ; **rattrapage** (ancre trois semaines en arrière : première date non passée) ; `apres_fin` jours, semaines, mois (31 janvier plus 1 mois) ; `membre_suivant` (boucle, membre inactif sauté, dernier absent, liste vide) ; `recaler_rotation` (retrait du dernier, retrait d'un autre, réordonnancement, plus aucun ancien) ; `fin_atteinte` (`jamais`, `le`, `apres`) ; `apercu` (3 cartes, 5 au plus, `estimee` en `apres_fin`, liste vide après la fin) ; ancres nulles (repli de 4.3) ; **heure d'été** (dimanche 20 h autour du 29/03 et du 25/10/2026, Paris et New York) | CA3 à CA6, CA15 |
| `test_recurrence_manager.py` | création (règle et carte n° 1, une publication, champs copiés, nature du projet ou du modèle, qui selon les trois modes) ; rattachement d'un ticket (échéance gardée ou complétée ; refus en idée, fait, archivé, déjà récurrent) ; passage en Fait (carte suivante, ordre du lot, `cree_par_systeme`, numéro, une sauvegarde) ; **retard** (`freezer` + trois semaines, travail du matin passé : toujours une seule carte) ; **Fait, En cours, Fait** (une suivante, rotation une fois) ; ancienne carte refaite ; **carte sautée** par suppression, archivage, écart et archivage en lot ; carte faite archivée : rien ; arrêt (carte gardée, rien au Fait) ; reprise (avec et sans carte ouverte, fin atteinte refusée) ; fin `apres` et `le` (`terminee_le`, `active` faux, aucune carte) ; modification (cartes suivantes seulement, `debut` recalé, rotation recalée, recalcul de la carte ouverte en À faire et en cours) ; version de règle (conflit) ; projet archivé refusé tant qu'une règle est active ; génération impossible (fichier modifié à la main : Fait accepté, règle arrêtée, avertissement) ; membre archivé ou groupe archivé refusé à la reprise | CA6 à CA14, CA19 |
| `test_recurrence_concurrence.py` | deux `ticket/deplacer` vers Fait avec la même version (deux clients) : un `version_conflict`, une carte suivante ; `todo` coché puis `move_ticket` vers Fait : une carte suivante ; enfant qui finit pendant qu'un parent modifie la règle : `version_conflict` pour le parent | CA11 |
| `test_recurrence_websocket.py` | les cinq commandes : succès, réponses, schémas fermés (clé inconnue, types, bornes, `ticket_id` sans `version`), erreurs (`not_found`, `version_conflict`, `conflict`, `invalid_format` avec `champs`) ; `recurrence/apercu` (règle enregistrée, brouillon de création, brouillon d'édition avec ancres, `nb_faites` avec des cartes archivées, `nombre` 1 à 5) ; instantané avec `recurrences` ; abonnement : changement `recurrence` transmis ; `recurrence_id` refusé dans `ticket/creer` et `ticket/modifier` | CA16, CA17 |
| `test_recurrence_droits.py` | table de 3.7.7, profil par profil, pour chaque commande ; rien ne change après un refus ; un enfant lié et la tablette avec un enfant choisi font avancer leur carte, et la suivante est générée ; « C'est moi » sur une carte `premier` | CA16, CA5 |
| `test_recurrence_p2.py` | `ticket_created` avec `recurrence_id` et `occurrence` (carte n° 1 et carte générée), ordre `moved` puis `created` ; notification « À votre tour » à un parent de la rotation, pas à l'auteur, coupée par le réglage ; liste `todo` : cocher la carte fait apparaître la suivante ; action `move_ticket` (système) : génération ; calendrier : l'échéance de la carte ouverte seulement ; capteurs à jour | CA18 |
| `test_storage_p3a.py` | 1.5 → 1.6, idempotence, 1.1 → 1.6, mineure 1.7 acceptée, premier démarrage en 1.6, règle aux ancres nulles chargée | CA1 |
| `test_models.py` (complété) | règles croisées de 3.2 ; lecture et écriture des quatre champs | CA2 |
| `test_init.py` (complété) | manifeste : `requirements == ["python-dateutil>=2.8.2"]`, version 0.7.0 ; `import dateutil.rrule` réussit dans l'environnement | CA2 |
| Tests adaptés | 33 commandes ; mineure 6 ; instantané ; transmission des règles (E1 de P1-b) ; comptes de tickets après `async_creer_recurrence` | — |

**Horloge figée** : `freezer.move_to("2026-11-30 10:00:00+01:00")` avec `hass.config.async_set_time_zone("Europe/Paris")`. Pour l'heure d'été : `2026-03-28`, `2026-03-29`, `2026-03-30`, `2026-10-24`, `2026-10-25`, `2026-10-26`.

### 7.2 Tests frontend (Vitest, jsdom)

| Fichier | Tests | CA |
|---|---|---|
| `recurrence-etat.test.ts` (nouveau) | `versRrule` et `depuisRrule` (aller-retour pour chaque fréquence, jours dans l'ordre, −1) ; `resumeEnClair` (chaque ligne de 3.10.3, exemple du brief avec le jeu neutre, membre archivé) ; `validerRecurrence` (semaine sans jour, rotation vide, premier sans groupe, fin manquante, nombre hors bornes) ; `differenceRegle` (champs partagés, réglages, rien à envoyer) | CA20, CA21 |
| `fiche-recurrence.test.ts` (nouveau) | création : sélecteur à 4 choix, section ouverte, colonne fixée, ordre de sélection, « Avancer » et « Reculer », `recurrence/creer` avec la bonne charge ; conversion : `ticket/modifier` puis `recurrence/creer` avec la version reçue, désactivé sur idée et fait ; édition : en-tête, bloc « Cette carte », ligne d'historique depuis l'aperçu, deux envois, échec du second, `version_conflict` de la règle ; case « Recalculer » (visible seulement si le rythme change) ; arrêter et reprendre (confirmation) ; texte de confirmation de suppression ; fiche simplifiée sans « Répéter » | CA20, CA23 |
| `repeter-apercu.test.ts` (nouveau) | appel après 300 ms (minuteries simulées), une seule fois pour plusieurs changements ; réponse dépassée ignorée ; 3 puces avec date et membre ; exemple `apres_fin` ; erreur du serveur sous la partie fautive ; `aria-live` ; **disposition étroite** (`narrow`) : classes de colonne unique, jours sur une ligne | CA21, CA25 |
| `carte.test.ts`, `apercu.test.ts` (complétés) | picto « Ticket récurrent » sans numéro ; aperçu « carte n° N · Prochaine … », « Répétition arrêtée », « Dernière fois », « Créée par la répétition » | CA22 |
| `parametres-recurrences.test.ts` (nouveau) | liste (résumé, état), arrêter, reprendre, supprimer avec confirmation, mise à jour par événement, « Ouvrir la carte » | CA24 |
| `etat-tableau.test.ts` (complété) | `recurrences` depuis l'instantané ; changement `recurrence` appliqué si plus récent, ignoré sinon ; suppression | CA17 |
| `client.test.ts` (complété) | les cinq méthodes et leurs messages | CA17 |
| `accessibilite.test.ts` (complété) | section « Répéter » : `radiogroup`, `aria-pressed`, libellés | CA25 |

---

## 8. Cas limites tranchés (du côté prudent)

| # | Cas | Décision |
|---|---|---|
| CL1 | Carte ouverte déplacée vers Idées | elle reste « ouverte » ; l'écarter la saute (3.7.3) |
| CL2 | Un parent repousse l'échéance de la carte ouverte au-delà de la date suivante de la règle | la suivante est calculée depuis la date **prévue** ; si elle est passée au moment du Fait, elle est sautée (3.3) |
| CL3 | « Cette fois » : un parent donne la carte à un autre que celui du tour | la rotation garde son ancre (`dernier_membre`) ; le tour d'après est inchangé |
| CL4 | `premier` : personne ne prend la carte | elle reste au groupe, en retard s'il le faut, sans doublon |
| CL5 | Règle `ensemble` dont un membre est archivé alors que la règle est arrêtée, puis reprise | reprise refusée (P2-a) tant qu'il est dans la liste |
| CL6 | Carte générée pour un projet devenu archivé (fichier modifié à la main) | Fait accepté, règle arrêtée, avertissement (3.6.4) |
| CL7 | Mois le 31 | comportement RFC : les mois sans 31 sont sautés. Le panneau ne propose que 1 à 28 ou « le dernier jour » (3.10.1) ; une RRULE avec 29, 30 ou 31 reste acceptée par l'API |
| CL8 | Désarchiver une carte sautée | elle redevient ouverte ; rien n'est généré ni retiré |
| CL9 | Supprimer la règle | ses cartes sont détachées (P1-a) : la carte ouverte devient un ticket ordinaire |
| CL10 | Deux parents éditent la même règle | le second reçoit `version_conflict` et recharge |
| CL11 | Une automatisation passe une carte en Fait à 3 h du matin | génération normale ; la notification « À votre tour » part tout de suite (pas d'heure calme, comme en P2-b) |
| CL12 | Ticket rattaché sans échéance | il reçoit la première date et l'heure du modèle |
| CL13 | Heure du modèle inexistante le jour du changement d'heure (2 h 30 le 29/03) | l'échéance garde « 02:30 » ; les entités la résolvent avec `fold=0` (P2-a) |
| CL14 | `recurrence/apercu` sur une règle sans aucune date dans les 20 ans | `prochaines` vide, `terminee` vrai |

---

## 9. Page de démonstration et captures

**Démonstration** (`frontend/demo/`) :
- le faux serveur répond aux cinq commandes, avec un moteur simplifié en TypeScript (jour, semaine, mois, tour de rôle), **propre à la démonstration** ;
- les données comprennent « Sortir les poubelles » (lundi et jeudi, à tour de rôle entre les deux enfants, 20 h, carte n° 15, déjà faite 14 fois) et « Changer les draps » (2 semaines après avoir été finie, tous ensemble) ;
- nouveaux paramètres : `fiche=recurrente-creation`, `fiche=recurrente-edition`, `ouvrir=recurrences`.

**Captures** (`developpement/frontend/captures/P3-a/`, PNG), à joindre à la PR, pour le guide utilisateur (d20) :

| # | Taille | Contenu |
|---|---|---|
| 1 | 1280 × 800 | fiche de création : chaque semaine, lundi et jeudi, à tour de rôle, résumé et 3 dates |
| 2 | 390 × 844 | téléphone : la même fiche, section « Répéter » |
| 3 | 1280 × 800 | fiche d'une carte récurrente : « Cette carte », « Répéter », « Déjà faite 14 fois · Prochaine … », « Arrêter la répétition » |
| 4 | 390 × 844 | téléphone : « Après avoir été finie », 2 semaines, exemple de date |
| 5 | 1280 × 800 | tableau : carte avec le picto récurrent, aperçu ouvert « carte n° 15 · Prochaine » |
| 6 | 1280 × 800 | Paramètres : « Tâches récurrentes » (active, arrêtée, terminée) |

---

## 10. Risques

| # | Risque | Hypothèse et parade |
|---|---|---|
| R1 | `python-dateutil` n'est pas une dépendance déclarée de HA et pourrait disparaître de l'image | déclarée dans le manifeste (`>=2.8.2`) : HA l'installerait alors. Aujourd'hui, elle est déjà présente : aucune installation n'a lieu (3.1) |
| R2 | Écart entre le résumé (panneau) et les dates (serveur) | les dates ne viennent que du serveur (`recurrence/apercu`) ; le résumé ne décrit que la règle, sans calcul de date ; tests des deux côtés |
| R3 | La carte suivante apparaît tout de suite en À faire, même pour dans 2 semaines, et compte dans `sensor.kanban_<membre>_a_faire` | c'est la règle validée (« la suivante est créée en À faire ») ; l'échéance l'indique. À revoir à l'usage (un filtre « à venir » pourra venir plus tard) |
| R4 | Deux cartes ouvertes après un retour de Fait à En cours | non destructif, sans doublon créé ; un parent supprime l'une des deux (Q3) |
| R5 | « Tous les mois le 31 » saute des mois (RFC) | le panneau propose « le dernier jour » ; l'aperçu montre les dates réelles (CL7) |
| R6 | Retour arrière en 0.6.0 puis retour : ancres perdues | repli calculé depuis la dernière carte (4.3) ; au pire, la rotation repart du membre de la carte ouverte |
| R7 | L'enregistrement en deux temps de la fiche (carte, puis règle) peut s'arrêter au milieu | la carte est enregistrée, l'erreur de la règle s'affiche, et un nouvel essai ne renvoie que la règle (même schéma que `_valider` en P1-d) |
| R8 | Notification « À votre tour » envoyée dès la fin de la carte précédente, parfois une semaine avant | réglage « Un ticket confié à un parent » et préférence par parent (P2-b) ; message daté |
| R9 | Coût de `recurrence/apercu` (lecture ouverte à tous) | borné à 5 cartes et 20 ans ; appel à 300 ms du dernier changement |
| R10 | Bandeau « modifiée ailleurs » trop fréquent : chaque génération change la version de la règle | il ne s'affiche que si la règle a changé pendant l'édition ; « Recharger » garde la saisie de la description (P1-d) |

**Non vérifié** (demande une vraie instance de HA) :
- l'installation sur HA OS avec l'exigence `python-dateutil>=2.8.2` : aucune installation attendue ;
- la carte récurrente dans l'app Companion et sur la tablette ;
- la notification « À votre tour » sur un vrai téléphone.

---

## 11. Écarts avec la maquette `FicheRecurrente.dc.html` (lue seulement, non modifiée)

- **E1.** En édition d'une carte récurrente, un bloc « Cette carte » (colonne, date, « Cette fois ») est séparé de la règle. La maquette n'a qu'un « Assigné à », qui mélange la rotation et la carte du moment (3.10.2 c).
- **E2.** « Le premier qui la prend » demande un **groupe** : la carte est confiée au groupe (brief). La maquette montre des personnes cochées.
- **E3.** L'ordre de la rotation se change avec des boutons « Avancer » et « Reculer », accessibles au clavier et au doigt ; la maquette dit « glisser pour changer ».
- **E4.** Au mois, à dates fixes, le jour se choisit (1 à 28 ou le dernier jour) ; la maquette affiche « le 5 du mois » figé.
- **E5.** Un champ « Commence le » à la création ; la maquette n'en a pas.
- **E6.** L'encadré commence par le **résumé en clair** (brief), puis les puces des dates ; la maquette titre « Les prochaines fois ».
- **E7.** « Après avoir été finie » au mois compte en mois civils (le 31 janvier plus 1 mois donne le 28 février) ; la maquette compte 30 jours.
- **E8.** L'intervalle va de 1 à 99 ; la maquette s'arrête à 12.
- **E9.** Une carte « Tâches récurrentes » dans les Paramètres, absente de la maquette `Parametres.dc.html` (3.10.5).

Écarts internes au lot, décidés ici :
- les dates futures ne sont pas montrées dans le calendrier (3.8.3) ;
- « prochaine » est calculée et non stockée (3.2) ;
- l'archivage d'un projet utilisé par une règle active est refusé (3.6.4).

---

## 12. Mises à jour de la conception et du brief commun (à reporter dans la PR)

**Dans `conception/conception.html` :**
1. **Section 5** (« Les tâches récurrentes »), légende du schéma, ajouter :
   - « Supprimer ou archiver la carte ouverte sans la faire passe à la suivante. Arrêter la répétition garde la carte ouverte. Repasser une carte faite en cours ne crée rien de plus. »
   - après confirmation de Q1 à Q3, préciser le tour de rôle et le compte de « après N fois ».
2. **Section 6**, Règle de récurrence :
   - ligne « modele » : « titre, projet, nature, picto, description, priorité, étiquettes et heure d'échéance » ;
   - ligne « prochaine » : « calculée à la demande, non stockée » ;
   - nouvelle ligne « état » : « active · arrêtée · terminée (date) ».
3. **Section 6**, Projet, ligne « archive » : « refusé tant qu'une tâche récurrente active l'utilise (lot P3-a) ».
4. **Section 9**, ligne « Événements » : « `_created` porte aussi `recurrence_id` et `occurrence` (lot P3-a) ». Une phrase sur le calendrier : « les dates futures des tâches récurrentes n'y figurent pas ».
5. **Section 10** : P3-a livré à la fusion de la PR (par l'orchestrateur).
6. **Section 11** : les questions de la section 13, puis leur réponse.

**Dans `developpement/brief-commun.md`** (décisions du 27/11, puce « Tâches récurrentes ») :
7. ajouter :
   - « une carte supprimée ou archivée sans être faite passe à la suivante ; arrêter garde la carte ouverte ; la fiche montre les 3 prochaines dates calculées par l'intégration ; `ticket_created` porte `recurrence_id` et `occurrence` ; les dates futures ne vont pas dans le calendrier (lot P3-a) » ;
   - la réponse à Q1 à Q3.

**Dans `CLAUDE.md`** : rien (la table des lots est déjà juste).

---

## 13. Questions pour l'utilisateur

Trois comportements ne sont pas dans les règles validées. Chacun a un repli prudent, appliqué par défaut. Chacun se change ensuite sans migration ni perte de données. Ils sont **à confirmer**.

- **Q1 : on supprime la carte de cette semaine sans la faire (vacances, tâche faite autrement). Que se passe-t-il ?**
  Exemple : « Sortir les poubelles », à tour de rôle entre Enfant 1 et Enfant 2. On supprime la carte d'Enfant 1 du lundi.
  *Repli, à confirmer :* la carte suivante est créée tout de suite, pour le jeudi, et **c'est le tour d'Enfant 2** : chaque date a son membre, comme dans l'aperçu. La carte supprimée ne compte pas comme faite. L'autre choix serait de laisser son tour à Enfant 1 pour le jeudi.
- **Q2 : « S'arrête après 10 fois » compte-t-il les cartes créées ou les cartes faites ?**
  *Repli, à confirmer :* les **cartes créées**, comme le standard des calendriers. Une carte sautée (Q1) compte dans les 10, et l'aperçu montre exactement les dernières dates. L'autre choix : compter seulement les cartes faites.
- **Q3 : une carte passée en Fait par erreur, puis remise en En cours. La carte suivante, déjà créée, reste-t-elle ?**
  *Repli, à confirmer :* **elle reste**, et rien n'est recréé quand la première repasse en Fait. Il y a deux cartes ouvertes un moment, et un parent peut en supprimer une. L'autre choix : retirer automatiquement la suivante si personne n'y a encore touché. C'est plus propre, mais on retire une carte que les écrans ont déjà affichée et dont une notification est peut-être partie.

Les autres choix de ce document (calendrier, notification « À votre tour », liste dans les Paramètres, dépendance déclarée) sont tranchés ici et ne demandent pas l'avis de l'utilisateur.

---

## 13 bis. Décisions de la relecture (tour 1)

Constats du relecteur, corrigés sur la branche. Elles complètent 3.3, 3.7.1, 3.9 et 3.10 ; en cas d'écart, cette section prévaut.

- **Recalcul de la carte ouverte (3.7.1).** « Le rythme change » veut dire que la RRULE (forme canonique) ou la base change vraiment ; une RRULE renvoyée à l'identique ne compte pas.
  - Rythme inchangé (« qui » seul, par exemple) : ni la date de la carte ni `debut` ne changent ; seuls ses assignés (si elle est en À faire et non prise) et son heure (si celle du modèle change) suivent. Exemple : toutes les 2 semaines le lundi, début le 23/11, carte ouverte le 7/12 ; le mercredi 2/12, on change « qui » en cochant la case : la carte reste au 7/12 et la suivante tombe le 21/12.
  - Rythme changé : la nouvelle date est la première date non passée de la nouvelle règle **à partir du plus tard d'aujourd'hui et du lendemain de la carte précédente** (son échéance). Une occurrence déjà faite en avance n'est pas reprise : lundi et jeudi, la carte du lundi 30/11 finie le dimanche 29/11, la règle passée le même dimanche à « lundi et mercredi » donne le mercredi 2/12, pas le lundi 30/11. `debut` et `derniere_date` prennent la nouvelle date (un `debut` saisi reste).
  - Sans recalcul effectif (règle arrêtée, pas de carte ouverte), `debut` ne prend pas la date du jour ; seule la règle de phase de 3.7.1 s'applique.
- **Dates saisies bornées (3.2, 3.9).** `debut` et `fin.date` se saisissent d'un an avant aujourd'hui à 5 ans après (`RECURRENCE_SAISIE_PASSE_ANS`, `RECURRENCE_SAISIE_FUTUR_ANS`), à la création, à la modification et dans l'aperçu. Hors bornes : `invalid_format`, champ `debut` ou `fin.date`, message « choisissez un début entre le JJ/MM/AAAA et le JJ/MM/AAAA ». Seule une date **saisie** est contrôlée : un début recalé par l'intégration, ou la date d'une règle ancienne renvoyée telle quelle, reste permis. Cela couvre aussi l'an 9979 et plus (l'horizon de 20 ans dépassait l'an 9999 : `unknown_error`).
- **Calcul des dates (3.3).** Le `dtstart` de la RRULE est recalé juste avant la date cherchée, d'un nombre entier de périodes (N jours, 7 × N jours, ou N mois depuis le 1er du mois ; le jour de la semaine ou du mois déduit du début est donné explicitement). Les dates sont les mêmes, et une règle ancienne déjà stockée reste rapide (auparavant, `after` parcourait toutes les dates depuis le début : 7 s par appel pour un début en l'an 1).
- **Fiche, carte passée en Fait avec une règle modifiée (3.10.2 c).** L'ordre s'inverse : `recurrence/modifier` d'abord (sans `recalculer_carte_ouverte`), puis `ticket/modifier`. Sinon le passage en Fait générait la suivante avec l'ancienne règle et changeait la version de la règle (faux « modifiée ailleurs »). Une règle enregistrée n'est pas renvoyée au nouvel essai.
- **« Prochaine » (3.10.4).** « Prochaine » et « Dernière fois » ne s'affichent que sur la carte ouverte (`apercu.carte_ouverte`), dans l'aperçu comme dans l'historique de la fiche.
- **Rendre récurrent (3.10.2 b).** « Répéter » est désactivé, avec l'aide, si la colonne choisie dans la fiche est Fait (ou Idées) : le ticket n'est plus enregistré avant le refus de la règle.
- **Paramètres (3.10.5).** « Reprendre » d'une règle terminée reste (c'est le seul accès à la reprise une fois la fin changée). *Remplacé par la 13 ter (I-1) : l'aide « changez d'abord la fin dans la fiche d'une de ses cartes » est retirée, et « Reprendre » ouvre un éditeur de la fin.*

## 13 ter. Décisions de la relecture (tour 2)

Constats du second tour, corrigés sur la branche. En cas d'écart avec 3.7.1, 3.10.5 ou la 13 bis, cette section prévaut.

- **Reprendre une règle terminée depuis les Paramètres (3.10.5, I-1).** Une règle terminée n'a souvent plus aucune carte au tableau : la dernière, faite, est archivée au bout de 14 jours, et une carte supprimée disparaît tout de suite. L'aide « changez d'abord la fin dans la fiche d'une de ses cartes » laissait donc le parent sans chemin ; elle est retirée.
  - « Reprendre » d'une règle **terminée** ouvre, sous sa ligne, un petit éditeur de la fin : « S'arrête » (Jamais, À une date, Après un nombre de fois), le champ de la date (au plus tôt le début de la règle) ou du nombre (1 à 999), « Reprendre » et « Annuler ». Il est prérempli avec la fin atteinte. Les contrôles sont ceux de la fiche (`validerFin`, partagé) ; le serveur reste juge des bornes de date (13 bis).
  - Envoi : `recurrence/modifier` avec la fin seule et la version de la règle (seulement si la fin a changé), puis `recurrence/activer` avec la version rendue par la modification. Si la reprise est refusée après une fin enregistrée, un nouvel essai ne renvoie pas la même fin.
  - Erreurs dans l'éditeur : fin toujours atteinte (`conflict`, message du serveur, en tête, `role="alert"`) ; date hors bornes (`invalid_format`, sous le champ) ; règle changée ailleurs (`version_conflict`) : « Cette répétition a changé entre-temps. Vérifiez la fin, puis réessayez. », et le nouvel essai part de la version actuelle.
  - Accessibilité : formulaire nommé « Reprendre « <titre> » », focus sur le choix de fin à l'ouverture, sur le champ fautif après un refus local, rendu à « Reprendre » à la fermeture (« Annuler » ou Échap). Au téléphone, l'éditeur prend toute la largeur de la ligne.
  - Une règle seulement **arrêtée** reprend directement, comme avant.
  - Côté serveur, rien ne change : la reprise s'appuie sur les ancres de la règle (`derniere_date`, `dernier_membre`), pas sur la dernière carte. Test de bout en bout : carte n° 1 faite (fin « 1 fois »), puis archivée ou supprimée ; nouvelle fin, reprise : carte n° 2 le jeudi 3/12, au tour d'Enfant 2.
  - Démonstration : `ouvrir=reprise:piano` (avec `ecran=parametres`), capture `07-parametres-reprendre-nouvelle-fin.png`.
- **Recalcul avec un début saisi (3.7.1, M-1).** Avec `debut` saisi, la date de la carte ouverte est la première date de la règle **dans la phase de ce début**, à partir du départ de la 13 bis (`premiere_date(regle, maintenant, depuis=depart)`). Exemple : toutes les 2 semaines le lundi, début le 23/11, carte ouverte le 7/12 ; le 2/12, la règle passe au jeudi avec le début saisi au 26/11 : la carte va au 10/12 (et non au 3/12, qui n'est pas une date de la règle). Sans début saisi, la phase se cale sur la nouvelle date, comme avant.
- **Recalcul qui dépasserait la fin (3.7.1, M-3).** Si la date recalculée de la carte ouverte tombe après la fin « le … », la modification est refusée (`ConflitEtat`, `conflict`) et rien n'est écrit : « La carte ouverte tomberait après la fin de la répétition : décochez « Recalculer aussi la carte ouverte » ou changez la fin. ». La fiche l'affiche en tête. Sans la case, la même modification passe (les cartes suivantes s'arrêteront à la fin).
- **Limites connues du départ du recalcul (M-2), gardées sans nouveau champ stocké.** Le départ s'appuie sur l'échéance **actuelle** de la carte précédente (n° de la carte ouverte moins 1), si elle existe encore :
  - carte précédente **supprimée** (sautée) : le départ est aujourd'hui, et la date sautée peut revenir si elle n'est pas encore passée ;
  - échéance de la carte précédente **déplacée** à la main : le départ suit l'échéance réelle, pas la date prévue.
  Remonter à une carte plus ancienne ne corrigerait pas le premier cas (sa date est plus tôt encore) ; une vraie correction demanderait de stocker la date prévue de chaque carte. Les deux cas ne jouent que si un parent coche « Recalculer aussi la carte ouverte » en changeant le rythme ; la carte recalculée garde son échéance modifiable dans la fiche.

---

## 14. Sources

**`dateutil`** (version 2.9.0.post0 du venv de référence)
- Documentation de `rrule` (`after`, `xafter`, `between`, `inc`, `wkst`, `bymonthday` négatif, dates invalides ignorées) : https://dateutil.readthedocs.io/en/stable/rrule.html
- Docstring de `rrule` dans le paquet installé : `site-packages/dateutil/rrule.py`, l. 320-337 (dates invalides ignorées, exemple du 31), l. 341-355 (`dtstart`, `interval`, `wkst` par défaut `calendar.firstweekday()`), l. 212-215 (`after`, `inc`)
- `relativedelta` (« adding one month will never cross the month boundary », le 31 janvier plus un mois donne le 28 février) : https://dateutil.readthedocs.io/en/stable/relativedelta.html
- RFC 5545, section 3.3.10 (RRULE, `COUNT`, `WKST` par défaut `MO`) : https://www.rfc-editor.org/rfc/rfc5545#section-3.3.10

**Home Assistant**
- Manifeste, « Requirements » (installés avant le chargement ; une intégration personnalisée ne liste que ce que HA ne requiert pas déjà) : https://contributors.home-assistant.io/core/integrations/manifest/ (redirigée depuis https://developers.home-assistant.io/docs/creating_integration_manifest/)
- hassfest, validation des exigences (`==` obligatoire pour le cœur seulement ; `>=` recommandé pour un paquet que HA fournit ; contrôle contre `package_constraints.txt`) : https://github.com/home-assistant/core/blob/dev/script/hassfest/requirements.py
- `requirements.txt` du cœur, sans `python-dateutil` : https://github.com/home-assistant/core/blob/dev/requirements.txt
- Paquet HA 2026.11.3 installé : `homeassistant-2026.11.3.dist-info/METADATA` (aucun `Requires-Dist` pour `python-dateutil`) ; `homeassistant/package_constraints.txt` (absent) ; `homeassistant/components/calendar/helper.py`, l. 8 (`from dateutil.rrule import rrulestr`), importé par `calendar/__init__.py` ; `components/calendar/manifest.json` (aucune exigence)
- `homeassistant/util/dt.py` : `now`, `as_local`, `get_default_time_zone` (déjà utilisés par P2-a et P2-b)

**Projet**
- `developpement/brief-P3-a.md`, `brief-commun.md` ; analyses P1-a (R4), P1-b (E1, invariant de concurrence), P1-d (modèle), P2-a (archivage, `en_retard`), P2-b (3.5, 3.7, 3.8, 3.10) ; `conception/conception.html`, sections 5, 6, 8, 9, 11 ; maquettes `FicheRecurrente.dc.html` et `FicheTicket.dc.html` (ligne « Répéter »).
