# Analyse du lot P3-i : l'heure d'apparition des tâches récurrentes

Lot P3-i du Kanban familial, carte **d29**. Analyse rédigée le 12/12/2026 sur la branche `p3i-heure-apparition`, tirée de `main` à 281eff8 (intégration 1.5.0, stockage 1.12, API : 48 commandes, protocole 1).

**Version cible : 1.6.0.** Le lot ajoute une fonction et une migration du stockage, ce qui donne une *minor* selon la règle SemVer du projet. **HA de référence : 2026.11.3** (vérifié dans le venv : `homeassistant-2026.11.3.dist-info`), Python 3.14, `pytest-homeassistant==2026.11.3`. Node 26 et npm 11 pour le panneau.

**Sources lues :**
- `CLAUDE.md`, `README.md`, `developpement/README.md`, `CHANGELOG.md` ;
- `developpement/brief-commun.md` : le résumé des échanges en entier, Environnement, Déroulé ;
- `developpement/brief-P3-i.md` en entier (il fait foi), et le glossaire de `brief-P3-f.md` ;
- l'analyse `P3-d.md` en entier (naissance, annonce différée, travail planifié, concurrence, relecture), et dans `P3-a.md` les parties citées par P3-d ;
- dans `conception/conception.html` : la table « Règle de récurrence » (section 6), la feuille de route (section 10) et la section 11 ;
- le code :
  - intégration : `recurrence.py`, `travail.py`, `manager.py` (de `_effacer_attendue_si_derniere` à `apercu_recurrence`, plus `_CHAMPS_RECURRENCE`, `_rythme_change`, `ecouter`, `_publier`), `models.py` (`RegleRecurrence`, `ModeleTicket`, `_heure`), `storage.py`, `const.py`, `websocket.py` (`recurrence/*`, `_traduire`), `notifications.py`, `__init__.py` ;
  - panneau : `etat/recurrence.ts`, `etat/temps.ts`, `composants/kf-repeter.ts`, `kf-param-recurrences.ts`, `kf-fiche.ts` (l. 325 à 360), `api/types.ts`, `textes/fr.ts`, `textes/en.ts`, `frontend/demo/demo.ts` ;
  - les tests de récurrence, de stockage et de travail (`developpement/tests/`), les tests du panneau (`frontend/test/`), et `e2e/tests/fumee.spec.ts` et `captures.spec.ts` ;
- le venv de référence : `homeassistant/util/dt.py` (`find_next_time_expression_time`, `_datetime_exists`), `homeassistant/helpers/event.py` (`_TrackPointUTCTime`, `async_track_point_in_utc_time`) et `homeassistant/const.py` (`EVENT_CORE_CONFIG_UPDATE`).

**Prénoms.** Le code de l'intégration et ses tests, le code et les tests du panneau, et `frontend/*.md` gardent le jeu neutre (Parent A, Enfant 1, `enfant_1`…), comme l'exige `tests/test_donnees_neutres.py`. Claire, Marc, Léa, Tom et Inès ne vont que dans `frontend/demo/`, `e2e/`, `docs/guide/` et les captures.

---

## 1. Contexte

L'utilisateur a demandé le 12/12/2026 : « On va ajouter une heure d'arrivée aux récurrences. Exemple : j'ai une tâche « fermer les volets » qui pope le matin à 8 h, je préférerais l'avoir à 17 h 30 ou 18 h. »

Depuis P3-d, une carte « le jour même » naît à minuit, le jour prévu. L'annonce « À votre tour » attend 08:00, grâce au drapeau `annonce_differee`. L'heure du modèle (`modele.heure`) est l'heure d'**échéance**. Une tâche du soir est donc au tableau dès le matin.

| Décision qui s'applique | Source |
|---|---|
| Un champ facultatif par règle, `heure_apparition` (`HH:MM` ou `null`). Vide : comportement de P3-d inchangé. Toutes les règles existantes restent vides | brief P3-i, « Les règles validées » (12/12/2026) |
| Renseignée, la carte n'existe nulle part avant cette heure, le jour prévu. À l'heure, elle naît comme une naissance de minuit (rotation, modèle, fin) et s'affiche tout de suite | brief P3-i |
| Le champ ne vaut que pour `apparition: le_jour_meme`. Il est masqué pour `des_que_faite` et refusé par l'API | brief P3-i |
| L'annonce part à la naissance si l'heure est 08:00 ou plus tard. Avant 08:00, elle attend 08:00 (même drapeau) | brief P3-i |
| Une heure d'échéance plus tôt que l'heure d'apparition est refusée, avec une erreur sur le champ | brief P3-i |
| Replis Q1 à Q4 de P3-i : destinataires, pas d'heure de calme, HA arrêté, modification d'une règle qui attend | brief P3-i |
| L'heure se règle à la minute, en heure locale de HA. Une heure qui n'existe pas (heure d'été) donne la première minute qui existe après elle. Une heure doublée (heure d'hiver) donne une seule naissance | brief P3-i |
| Minuit et le filet de 08:00 de P3-d restent pour les règles sans heure | brief P3-i |
| Création de la carte et effacement de la date attendue dans la même écriture, avec la version de la règle | brief P3-i ; analyse P3-d, 3.7 |
| Une carte née d'un **geste** (passage en Fait, création, modification, reprise) notifie tout de suite, même la nuit | analyse P3-d, 3.5 (CL11 de P3-a) |
| Stockage 1.12 → 1.13, migration explicite et idempotente. Protocole 1, toujours 48 commandes | brief P3-i ; contrat de `storage.py` |
| Droits : seuls les parents règlent l'heure. Aucune voie ne fait naître une carte avant son heure | brief P3-i ; brief commun (Droits) |
| Textes en français et en anglais (en-GB), cohérents avec le glossaire de P3-f | brief P3-i ; `brief-P3-f.md` |
| Version 1.6.0 et mandat de publication pour ce lot | brief P3-i |

---

## 2. Périmètre

### 2.1 Dans le lot

1. **Modèle et stockage 1.13** : `RegleRecurrence.heure_apparition`, ses contrôles croisés, et la migration 1.12 → 1.13 (sections 4.1, 4.7 et 4.11).
2. **Moteur** : la fonction pure `instant_apparition` (heure d'été et d'hiver, section 4.3).
3. **Gestionnaire** : une seule règle « la carte est-elle due ? », utilisée par toutes les voies (passage en Fait, saut, reprise, création, modification, naissances, réparation), et `prochaine_apparition` pour la minuterie (sections 4.2 et 4.6).
4. **Travail planifié** : une minuterie vers la prochaine apparition, réarmée à chaque changement de règle, au démarrage et à chaque passage (section 4.4).
5. **API WebSocket** : `heure_apparition` dans `recurrence/creer`, `modifier` et `apercu`, et dans la règle publiée (section 4.9).
6. **Panneau** : le champ « À partir de » sous « Le jour prévu, pas avant », son erreur, le résumé, « Prochaine … à 17:30 », la démonstration, les textes FR et EN et les captures (section 4.12).
7. **Version 1.6.0** et documentation : `CHANGELOG.md`, guides FR et EN, conception, brief commun, `developpement/README.md`, `frontend/README.md` (section 8).
8. **Tests** Python avec horloge figée, tests du panneau, et un scénario de bout en bout (section 7).

### 2.2 Hors lot

| Élément | Où |
|---|---|
| Heure d'apparition pour `des_que_faite` | refusé par décision (brief) |
| Heure de calme le soir (Q2) | repli : non |
| Notifications aux enfants (Q1) | carte f02 |
| Une heure d'annonce réglable (autre que 08:00) | non demandé |
| Dates futures dans le calendrier | décidé en P3-a : non |
| Une action `kanban_familial.*` qui crée ou modifie une règle | il n'en existe pas : `services.yaml` ne change pas |
| Refaire les vidéos de P4-b | non : elles restent jointes à la release v1.5.0 (brief, « Après la PR », point 5) |
| Fusion, tag, release, suivi, cockpit, `CLAUDE.md` | orchestrateur, sur mandat (brief, « Après la PR ») |

---

## 3. Écarts entre le brief et le code existant

| # | Écart | Hypothèse retenue |
|---|---|---|
| E1 | Le brief renvoie aux « questions Q1 à Q4 de P3-i, section 11 de la conception ». **Elles n'y sont pas encore** : la conception ne cite pas P3-i (vérifié par recherche). | Le lot les ajoute à la section 11, avec la mention « repli, à confirmer » (section 8). |
| E2 | Pour l'anglais, le brief donne « the card appears on the day at 5:30 pm », mais aussi « L'anglais suit le format d'heure du panneau ». Le panneau anglais est en en-GB, sur 24 heures : `heureEnClair` y donne « 17:30 », `temps.aHeure` « … at 17:30 ». | On suit le format du panneau : **« at 17:30 »**. |
| E3 | Le brief écrit en français « à 17:30 ». Le panneau a deux formats : le résumé dit « avant 20 h » (`heureEnClair`) et l'échéance « demain à 18:00 » (`temps.aHeure`). | Le résumé dit « … la carte apparaît le jour même **à 17 h 30** », comme le « avant 20 h » de la même phrase. « Prochaine » dit « jeu. 10 déc. **à 17:30**, Tom (apparaît ce jour-là) », comme l'échéance et l'exemple du brief. |
| E4 | Le brief propose aussi « une minuterie par heure distincte ». Une telle minuterie (`async_track_time_change(hour=2, minute=30)`) **saute au lendemain** une heure qui n'existe pas : voir `find_next_time_expression_time`, l. 548 à 562 de `homeassistant/util/dt.py`, avec l'exemple de 02:30 le 28/03/2021. Le brief demande au contraire la première minute qui existe après elle. | Option écartée (section 4.4). |
| E5 | Le brief dit qu'une 1.5.0 qui relit le fichier « ferait alors naître la carte à minuit ». En fait, au démarrage, la 1.5.0 fait naître **tout de suite** une carte attendue aujourd'hui ou avant (`attendue_le <= aujourd'hui`). Les suivantes naissent à minuit. | À dire dans « À savoir » de 1.6.0. Ça reste acceptable, comme le dit le brief. |
| E6 | Le brouillon de `recurrence/apercu` ne porte pas `apparition`. L'aperçu ne peut donc pas savoir si le brouillon est en `des_que_faite`. | Dans l'aperçu, une `heure_apparition` non nulle vaut `le_jour_meme` pour le brouillon (les dates n'en dépendent pas). Le refus avec `des_que_faite` se fait à l'enregistrement (section 4.9). |

Aucun écart ne bloque.

---

## 4. Choix argumentés

### 4.1 Le champ

| Champ | Où | Type, défaut | Rôle |
|---|---|---|---|
| `heure_apparition` | règle | `"HH:MM"` ou `null`, défaut `null` | heure murale locale à laquelle naît la carte attendue, le jour prévu |

- Il est stocké en `time | None`, lu par `_heure_facultative(d.get("heure_apparition"), "heure_apparition")` et écrit par `_hhmm`, comme `modele.heure`.
- Il appartient à la **règle**, pas au modèle. Ce n'est pas un champ copié dans chaque carte : la carte née ne garde aucune trace de son heure d'apparition. Une carte déjà née ne bouge donc jamais (Q4).
- Rien d'autre n'est stocké, ni instant UTC ni « prochaine naissance » : l'instant se recalcule à partir de `attendue_le` et `heure_apparition`. On ne stocke pas deux fois la même information, et un changement de fuseau de HA est suivi.
- `00:00` est permis : il se comporte comme le vide, à ceci près que la minuterie d'apparition se déclenche aussi à minuit. Les deux passages sont idempotents.

### 4.2 Une seule règle : la carte est-elle due ?

Aujourd'hui, le code teste « date > aujourd'hui » à quatre endroits : `_suivante` (l. 2758), `async_creer_recurrence` (l. 3210), `async_modifier_recurrence` (l. 3589) et `async_faire_naitre_cartes` (l. 2926). On remplace ces quatre tests par **une** méthode du gestionnaire :

```python
def _carte_due(self, jour: date, regle: RegleRecurrence, local: datetime) -> bool:
    """La carte prévue le ``jour`` doit-elle exister à l'instant ``local`` ?

    - jour passé : oui (rattrapage, repli Q3) ;
    - jour futur : non ;
    - aujourd'hui : oui sans heure d'apparition (minuit, P3-d) ; avec une
      heure, oui dès l'instant ``instant_apparition(jour, heure)``.
    """
    aujourd_hui = local.date()
    if jour != aujourd_hui:
        return jour < aujourd_hui
    if regle.heure_apparition is None:
        return True
    return local >= moteur.instant_apparition(jour, regle.heure_apparition, local.tzinfo)
```

- **Mode `des_que_faite`** : `_carte_due` n'est appelée qu'en `le_jour_meme`. Les branches `des_que_faite` gardent leur code.
- **Règles sans heure** : le résultat est exactement celui de P3-d (`jour <= aujourd'hui`). Tous les tests de P3-d restent valables tels quels.
- **`local`** vient toujours de `self._maintenant_local()`. Son `tzinfo` est le fuseau de HA (`dt_util.as_local`). On n'utilise jamais `date.today()`.

### 4.3 L'instant d'apparition, l'heure d'été et l'heure d'hiver

**Nouvelle fonction pure dans `recurrence.py`** :

```python
def instant_apparition(jour: date, heure: time, fuseau: tzinfo) -> datetime:
    """Instant local (avec fuseau) où naît la carte prévue le ``jour`` à ``heure``.

    - heure qui n'existe pas ce jour-là (passage à l'heure d'été) : la
      première minute qui existe après elle (02:30 -> 03:00 à Paris le
      29/03/2026) ;
    - heure doublée (passage à l'heure d'hiver) : la première des deux
      (fold=0) ; la naissance efface la date attendue, il n'y en a donc
      qu'une.
    """
```

**Esquisse.**
1. On construit `datetime.combine(jour, heure, tzinfo=fuseau)`, avec `fold=0` par défaut.
2. On teste s'il existe par un aller-retour en UTC, en comparant les heures **murales** (`.replace(tzinfo=None)`), comme `_datetime_exists` de HA (`dt.py`, l. 605 à 610).
3. S'il n'existe pas, on avance d'une minute murale et on recommence, au plus 24 × 60 fois. Un trou dure au plus quelques heures.

Pourquoi cette méthode :
- **Elle ne dépend pas de la façon dont `zoneinfo` lit une heure qui tombe dans le trou.** La documentation de `zoneinfo` ne décrit que les heures doublées : avec `fold=0`, c'est l'écart d'avant la transition qui s'applique (https://docs.python.org/3/library/zoneinfo.html). Un simple `combine` dans le trou donnerait 03:30 et non 03:00 ; la marche minute par minute donne bien la première minute qui existe.
- **Le cas de l'heure doublée** : `fold=0` désigne la première occurrence, l'heure d'été (même page de la documentation).
- Le module reste pur, sans `hass`, comme le veut l'en-tête de `recurrence.py`.

Exemples, à tester en fonction pure :

| Fuseau | Jour | Heure | Instant obtenu (UTC) |
|---|---|---|---|
| `Europe/Paris` | 29/03/2026 (passage à l'heure d'été, 02:00 → 03:00) | 02:30 | 03:00+02:00 = 01:00 UTC |
| `Europe/Paris` | 25/10/2026 (passage à l'heure d'hiver, 03:00 → 02:00) | 02:30 | 02:30+02:00 = 00:30 UTC (la première) |
| `Europe/Paris` | 30/11/2026 | 17:30 | 16:30 UTC |
| `America/Santiago` | 06/09/2026 (00:00 → 01:00, test de P3-d) | 00:15 | 01:00 local = 04:00 UTC |

### 4.4 La minuterie (choix principal du lot)

**Décision : une seule minuterie `async_track_point_in_utc_time`, armée vers la prochaine apparition parmi les règles qui ont une heure.**
- Elle est réarmée :
  - à chaque publication qui contient un changement de règle, par l'écouteur du gestionnaire (`manager.ecouter`) ;
  - au démarrage du travail ;
  - à la fin de chaque passage ;
  - quand la configuration de HA change (`EVENT_CORE_CONFIG_UPDATE`, qui couvre un changement de fuseau).
- Les minuteries de **minuit** et de **08:00** restent pour les règles sans heure, comme le veut le brief. Elles servent aussi de filet pour toutes les règles.

Le helper est documenté : « Run something once, at a point in time in UTC » (https://contributors.home-assistant.io/core/integrations/events/, page vers laquelle redirige https://developers.home-assistant.io/docs/integration_listen_events). Dans HA 2026.11.3, `_TrackPointUTCTime.__call__` (`helpers/event.py`, l. 1370 à 1374) réarme la minuterie si elle se déclenche trop tôt (« Called %f seconds too early, rearming »).

**Comparaison des trois mécanismes proposés par le brief :**

| Critère | Minuterie unique vers la prochaine apparition (**retenue**) | Une minuterie par heure distincte (`async_track_time_change`) | Un passage chaque minute |
|---|---|---|---|
| Coût | Aucune minuterie sans règle à heure. Sinon une seule, et un calcul en O(règles) à chaque publication qui touche une règle (quelques dizaines de règles au plus) | Une par heure distincte, à créer et retirer quand les règles changent | 1 440 réveils par jour, et une tâche ou un parcours à chaque fois, même sans aucune règle à heure |
| Changement d'heure | L'instant est calculé par `instant_apparition` (section 4.3), donc la règle du brief est respectée exactement | **Faux** : une heure qui n'existe pas est sautée au **lendemain** (`dt.py`, l. 548 à 562), une heure doublée se déclenche deux fois (l. 567 à 600). Écart E4 | Juste, à la minute près, sans calcul |
| Idempotence | Assurée par le gestionnaire : seules les cartes dues naissent, et la date attendue s'efface dans la même écriture | Même garde | Même garde |
| Recalcul quand une règle change | Un seul point d'accroche : toute écriture de règle passe par `_publier`, et l'écouteur réarme. Aucune voie ne peut l'oublier | Il faut recréer l'ensemble des minuteries | Rien à faire |
| Précision | À la seconde (17:30:00) | À la seconde | À la minute |
| Tests | `async_fire_time_changed`, déjà utilisé par `test_travail.py` et `test_recurrence_minuit.py` | Idem | Idem |

Le passage chaque minute serait robuste, mais il réveille HA 1 440 fois par jour pour un besoin qui tient en quelques instants par jour. La minuterie unique a la même robustesse grâce à ses filets :
- une minuterie manquée (HA arrêté, boucle bloquée) est rattrapée par le passage de démarrage, de minuit ou de 08:00, qui choisit les cartes avec `_carte_due` ;
- une minuterie déclenchée en avance est réarmée par HA, et le gestionnaire ne fait de toute façon naître que les cartes dues.

**Ce qui change dans `TravailQuotidien` (`travail.py`) :**

```python
@callback
def demarrer(self) -> None:
    self._retraits = [minuit, huit_heures]                        # inchangé
    self._retraits.append(self.manager.ecouter(self._sur_publication))
    self._retraits.append(
        self.hass.bus.async_listen(EVENT_CORE_CONFIG_UPDATE, self._sur_config)
    )
    self.entree.async_on_unload(self.arreter)
    self._retraits.append(async_at_started(self.hass, self._au_demarrage))
    self._armer_apparition()

@callback
def arreter(self) -> None:
    self._retirer_apparition()
    ...  # inchangé

@callback
def _armer_apparition(self) -> None:
    """(Ré)arme la minuterie vers la prochaine apparition, ou la retire."""
    self._retirer_apparition()
    if not self.actif:
        return
    instant = self.manager.prochaine_apparition(dt_util.utcnow())
    if instant is not None:
        self._minuterie_apparition = async_track_point_in_utc_time(
            self.hass, self._sur_apparition, instant
        )

@callback
def _sur_apparition(self, _instant: datetime) -> None:
    self._minuterie_apparition = None
    self._lancer(relancer=False, naissances_seules=True)

@callback
def _sur_publication(self, publication: Publication) -> None:
    if any(c.collection is Collection.RECURRENCE for c in publication.changements):
        self._armer_apparition()
```

- `async_passer` réarme dans un `finally`, même quand le passage n'a rien publié (règle changée entre le déclenchement et l'exécution). Il n'y a pas de boucle : `prochaine_apparition` ne renvoie que des instants **strictement futurs**. Une carte due qui n'est pas née (erreur du passage) attend le prochain filet, au lieu de relancer un passage aussitôt.
- Le paramètre `minuit` d'`async_passer` devient `naissances_seules`, qui dit mieux ce qu'il fait : il sert à minuit et à l'apparition. Les docstrings du module et de la classe décrivent un quatrième déclencheur.
- Le nom de la classe ne change pas (choix de P3-d, 3.4.1).

**Méthode du gestionnaire :**

```python
def prochaine_apparition(self, maintenant: datetime) -> datetime | None:
    """Plus proche instant (UTC), strictement après ``maintenant``, où naît une
    carte attendue d'une règle active qui a une heure d'apparition (P3-i)."""
```

Elle parcourt les règles actives qui ont `attendue_le` et `heure_apparition`, calcule `instant_apparition(...).astimezone(UTC)` et garde le plus petit instant > `maintenant`. Le fuseau vient de `dt_util.get_default_time_zone()`, ou du `tzinfo` de `_maintenant_local()`.

### 4.5 L'annonce et le filet de 08:00

**Rien ne change dans `notifications.py`.** La règle des 08:00 sort déjà de l'existant :
- `async_passer` calcule `differer_annonce = maintenant().time() < HEURE_TRAVAIL`, au moment où le passage s'exécute ;
- avant 08:00, la carte naît avec `annonce_differee: true`, et l'étape « annonces » de 08:00 (`async_annoncer_cartes`) envoie « À votre tour » ;
- à 08:00 ou après, la création notifie tout de suite (`notifications._candidats`, P3-a).

| Situation | Naissance | Annonce |
|---|---|---|
| Heure 17:30 | 17:30 | 17:30 |
| Heure 22:00 (Q2) | 22:00 | 22:00 |
| Heure 06:00 | 06:00, `annonce_differee` | 08:00 |
| Heure 02:30 le 29/03 | 03:00 (première minute qui existe) | 08:00 |
| HA arrêté à 17:30, redémarré à 19:00 (Q3) | 19:00, datée du jour | 19:00 |
| HA arrêté deux jours, redémarré à 07:00 (Q3) | 07:00, une carte, datée du jour prévu (en retard) | 08:00 |
| Un parent vide l'heure ou l'avance avant maintenant, à 06:30 (Q4, geste) | 06:30 | **06:30**, tout de suite : c'est un geste, comme dans P3-d (3.5, CL11). Hypothèse H3 |
| Le passage de 08:00 voit une règle à 17:30 qui attend aujourd'hui | rien (`_carte_due` est faux) | — |

Le filet de 08:00 et le minuit ne font donc jamais naître une carte avant son heure, puisqu'ils passent par `_carte_due`.

### 4.6 Les cas du brief, voie par voie

#### 4.6.1 Passage en Fait, saut, reprise (`_suivante`)

Dans `_suivante`, la condition `jour > local.date()` (l. 2758) devient `not self._carte_due(jour, regle, local)`, toujours seulement en `le_jour_meme`. Exemple : une règle du lundi et du jeudi à 17:30, dont la carte du lundi est faite jeudi à 09:00 ; la date suivante est jeudi. Aujourd'hui, la carte naîtrait aussitôt. Avec le lot, la règle attend (`attendue_le` = jeudi) et la carte naît à 17:30. C'est le sens du brief : elle « n'existe nulle part avant 17:30 ».

Effet sur `est_passee` (moteur) : une date du jour dont l'**échéance** est passée reste sautée, comme dans P3-a. Comme l'échéance ne précède jamais l'apparition (section 4.7), une date encore valable a toujours son apparition aujourd'hui, ou déjà passée.

#### 4.6.2 Création (`async_creer_recurrence`)

- Nouveau paramètre : `heure_apparition: Any = None`, passé à `RegleRecurrence.from_dict`.
- La condition « carte n° 1 seulement attendue » (l. 3207 à 3211) devient `rattache is None and apparition == le_jour_meme and not self._carte_due(jour, recurrence, local)`.
- Première date aujourd'hui :
  - heure passée ou vide : la carte n° 1 naît tout de suite, créée par le parent ;
  - heure plus tard : `attendue_le` = aujourd'hui, `ticket: null`, et la carte naît à l'heure, créée par le système.
- **Rattachement** d'un ticket : inchangé. Le ticket devient la carte n° 1 quelle que soit l'heure, et le champ est enregistré pour les suivantes.

#### 4.6.3 Modification (`async_modifier_recurrence`), repli Q4

- `heure_apparition` rejoint `_CHAMPS_RECURRENCE`. `_regle_modifiee` le reprend tel quel : `null` vide le champ, et une clé absente laisse la valeur en place.
- La branche « la carte attendue naît maintenant » (l. 3587 à 3599) remplace `regle.attendue_le <= local.date()` par `self._carte_due(regle.attendue_le, regle, local)`. Ce qui donne :
  - nouvelle heure déjà passée, ou champ vidé, pour une règle qui attend aujourd'hui : la carte naît **dans la même écriture**, sans annonce différée (c'est un geste) ;
  - nouvelle heure plus tard : la règle reste en attente. La publication de la règle réarme la minuterie ;
  - attente d'un autre jour : rien ne naît, seule la règle change ;
  - **une carte déjà née ne bouge pas** : l'heure d'apparition ne touche à aucune carte, et `_rythme_change` l'ignore (seules `regle` et `base` comptent). « Recalculer aussi la carte ouverte » ne s'en occupe pas non plus.
- Passage de `le_jour_meme` à `des_que_faite` : le client doit vider `heure_apparition` dans la même requête. Sinon, refus (section 4.7, hypothèse H1). Avec une date attendue, la carte naît tout de suite, comme dans P3-d (Q3).
- Retour de `des_que_faite` à `le_jour_meme` : l'heure revient vide. On peut en saisir une dans la même requête.

#### 4.6.4 Arrêter, reprendre, supprimer

Rien ne change, comme dans P3-d (brief) :
- arrêter efface `attendue_le` et garde `heure_apparition`, si bien que la publication retire la règle de la minuterie ;
- reprendre passe par `_suivante` (section 4.6.1) ;
- supprimer retire la règle.

#### 4.6.5 Démarrage et HA arrêté, repli Q3

`_au_demarrage` lance le passage complet. `async_faire_naitre_cartes` choisit les règles avec `_carte_due(regle.attendue_le, regle, local)` au lieu de `attendue_le > aujourd_hui` (l. 2926) :
- jour prévu passé : la carte naît **tout de suite**, datée de sa date prévue, donc en retard. Il n'y en a qu'une, même après plusieurs jours ;
- jour prévu aujourd'hui, heure passée : la carte naît tout de suite ;
- heure pas encore passée : pas de carte, et `demarrer` a armé la minuterie ;
- l'annonce suit la règle des 08:00 (section 4.5).

La **réparation** de P3-d (règle active sans carte ni date attendue) passe par `_suivante` : elle respecte l'heure.

#### 4.6.6 Prochaine (aperçu, fiche, Paramètres)

- L'aperçu (`recurrence/apercu`) ne change pas : la carte attendue reste la première occurrence (`attendue: true`, sa date).
- Le panneau ajoute l'heure à partir de `regle.heure_apparition`, ou de l'heure du brouillon dans le formulaire (section 4.12).
- `Occurrence` ne gagne aucun champ. L'heure affichée est l'heure saisie : le 29/03, une règle à 02:30 affiche « à 02:30 » mais naît à 03:00. C'est accepté (risque R7).

#### 4.6.7 Calendrier, todo, capteurs, événements

Une carte qui n'est pas née n'existe nulle part. Une fois née, elle porte son échéance comme aujourd'hui. Aucun module d'entité ne change. `kanban_familial_ticket_created` part à la naissance, donc à 17:30 pour une règle à 17:30.

### 4.7 La validation

Dans `RegleRecurrence.valider()` (`models.py`), après les contrôles existants :

```python
if self.heure_apparition is not None:
    if self.apparition != Apparition.LE_JOUR_MEME:
        raise ErreurValidation(
            "heure_apparition : seulement avec « le jour prévu, pas avant »",
            "heure_apparition",
        )
    if self.modele.heure is not None and self.modele.heure < self.heure_apparition:
        raise ErreurValidation(
            f"heure_apparition : la carte naîtrait après son échéance "
            f"({_hhmm(self.modele.heure)}) ; choisissez une heure au plus tard à "
            f"{_hhmm(self.modele.heure)}, ou videz le champ",
            "heure_apparition",
        )
```

- **Format** : `"25:00"`, `"7h30"` ou un entier sont refusés à la lecture (`_heure` : « heure attendue au format HH:MM »). Le schéma WebSocket réutilise `_HEURE` (`Any(None, str ≤ 5)`). Dans tous les cas, l'erreur porte le champ `heure_apparition` et donne `invalid_format` (`websocket._traduire` : `ErreurValidation` → `ERR_INVALID_FORMAT`, l. 289 et 290).
- **Égalité permise** : une échéance à 17:30 avec une apparition à 17:30 est acceptée (« ne peut pas précéder »). La carte est en retard une minute après sa naissance (`est_passee` : l'heure plus une minute).
- **Où ça s'applique** : `valider()` est appelée à la création, à la modification, à la reprise, dans l'aperçu et dans la réparation (`async_faire_naitre_cartes`, branche « sans carte ni date attendue »). Une règle incohérente dans un fichier modifié à la main est **arrêtée** par la réparation, avec un avertissement, comme les autres règles invalides (relecture P3-d, point 4). Une règle incohérente qui a déjà une date attendue n'est pas revalidée à la naissance, comme aujourd'hui. Sa carte naît selon `_carte_due`, ce qui ne crée qu'une carte. C'est sans danger, et rien de plus n'est demandé.
- **Hypothèse H1** (repli strict) : la cohérence se contrôle sur la règle **obtenue**. Envoyer `apparition: des_que_faite` seul, sur une règle qui a une heure, est refusé (`invalid_format`, champ `heure_apparition`). Le panneau envoie toujours `heure_apparition: null` avec ce changement. Le refus est franc, et aucune donnée ne se perd sans qu'on le voie. L'autre choix, vider le champ sans le dire, est écarté.
- Changer seulement l'échéance (`modele.heure`) pour une heure plus tôt que l'apparition est refusé de la même façon, et le message est sur `heure_apparition` (brief : « l'erreur est affichée sur le champ »).

### 4.8 La concurrence

L'invariant de P1-b tient : chaque écriture contrôle, applique en mémoire et publie **sans attente**, puis sauvegarde. La naissance (`_naissance` → `_generer`) crée la carte et efface `attendue_le` dans la même écriture, avec `version + 1`.

| Course | Résultat |
|---|---|
| La minuterie de 17:30 se déclenche. La tâche du passage s'exécute au tour de boucle suivant (`eager_start=False`), et entre-temps, un parent avance l'heure à 18:00 | La modification passe d'abord. Le passage trouve une carte qui n'est pas due : rien. La publication a réarmé la minuterie à 18:00. **Une carte, à 18:00** |
| Le passage fait naître la carte, puis un parent envoie une modification lue avant | `version_conflict`, rien ne change. La fiche propose « Recharger » |
| Un parent vide l'heure (la carte naît), puis le passage s'exécute | Le passage ne trouve plus de date attendue : une carte |
| Un parent arrête la règle à 17:29:59, puis le passage s'exécute | Plus de date attendue : rien |
| Un parent passe en `des_que_faite` (avec `heure_apparition: null`) pendant que le passage attend | La carte naît au geste. Le passage ne trouve rien |
| Heure doublée (25/10, 02:30) : la minuterie vise la première ; à la seconde occurrence, minuit, 08:00 ou un redémarrage passent | La date attendue est déjà effacée : rien. Une carte |
| Deux règles à la même heure | Une publication, deux cartes |
| Un enfant passe en Fait la dernière carte d'une autre règle pendant le passage | Deux écritures distinctes, chacune avec sa publication |

### 4.9 L'API WebSocket

**48 commandes, protocole 1.** Tout est additif. Un panneau 1.5.0 resté ouvert ignore la clé, et une règle qu'il crée n'a pas d'heure (`null`).

| Commande | Changement |
|---|---|
| `recurrence/creer` | `vol.Optional("heure_apparition"): _HEURE`, absent = `null` ; transmis à `async_creer_recurrence`. Réponse inchangée : `ticket: null` si la carte n° 1 attend son heure |
| `recurrence/modifier` | `vol.Optional("heure_apparition"): _HEURE` : absent = inchangé, `null` = vider. Ajouté à `_CHAMPS_REGLE`, donc compté dans `au_moins_un` : `heure_apparition` seul est accepté. Réponse : `ticket` = la carte née par la modification (Q4), par la règle existante (`nouvelle.derniere_occurrence > regle.derniere_occurrence`) |
| `recurrence/apercu` | `vol.Optional("heure_apparition"): _HEURE` dans le brouillon (`_CHAMPS_BROUILLON`). Le brouillon prend `heure_apparition = brouillon.get("heure_apparition")`, comme `heure` et `groupe` : absent = `null`. Une valeur non nulle met le brouillon en `le_jour_meme` (écart E6). Contrôlée par `valider()` : format, et heure d'échéance plus tôt (erreur, champ `heure_apparition`). Les dates de l'aperçu n'en dépendent pas |
| `recurrence/activer`, `supprimer` | inchangées |
| `tableau`, `subscribe`, événements | chaque règle porte `heure_apparition` (`as_dict`) |

La docstring du module `websocket.py` gagne une ligne P3-i.

### 4.10 Les droits

- `recurrence/creer` et `modifier` sont déjà réservés aux parents (`verifier_parent(acteur, "recurrence")`). Le nouveau champ ne crée aucune voie : un enfant lié, la tablette (avec ou sans enfant choisi), un lecteur, le Supervisor et un membre archivé sont refusés, et rien ne change.
- **Aucune voie ne fait naître une carte avant son heure** (à vérifier par le relecteur) :
  - la naissance d'une carte attendue n'a que trois causes : un passage du travail planifié (agi en système, et seulement pour une carte due selon `_carte_due`) ; une commande de parent (`creer`, `modifier`, `activer`) ; un passage en Fait ou un saut dont la date suivante est due ;
  - un enfant, ou la tablette (panneau, carte murale, case d'une liste `todo`, écran partagé), qui passe la dernière carte en Fait ne fait que poser `attendue_le`. La refaire après un retour en En cours ne recalcule rien (garde de P3-d). Un enfant ne supprime, n'archive ni n'écarte de carte, donc il ne peut pas en sauter une ;
  - `recurrence/apercu` est une lecture (`ecriture=False`), sans effet ;
  - recharger l'entrée est réservé aux administrateurs HA, et le passage ne fait naître que les cartes dues ;
  - `heure_apparition` n'est dans aucun schéma de ticket (WebSocket, actions, `todo`) ;
  - une action `move_ticket` sans utilisateur agit en système, avec les droits d'un parent (décision du 30/11/2026), et ne fait que poser la date attendue.

### 4.11 La migration 1.12 → 1.13 et le retour arrière

```python
def _migrer_1_13(donnees: dict[str, Any]) -> dict[str, Any]:
    """1.12 -> 1.13 (idempotente) : heure d'apparition des règles (lot P3-i).

    - Règles : ``heure_apparition`` (null) : toutes les règles gardent la
      naissance à minuit de P3-d.

    Retour arrière en 1.12 (intégration 1.5.0) : le fichier se charge, la
    clé est ignorée puis perdue à la prochaine écriture. Une carte attendue
    aujourd'hui ou avant naît au démarrage de la 1.5.0, les suivantes à
    minuit. Au retour en 1.13, cette étape remet null : l'heure est à
    ressaisir.
    """
    recurrences (dict) : pour chaque règle (dict) : setdefault("heure_apparition", None)
```

- `const.STORAGE_MINOR_VERSION = 13`, avec le commentaire « 1.13 (lot P3-i) : heure_apparition des règles ». `MIGRATIONS[(1, 13)] = _migrer_1_13`. Ce n'est pas une étape avec langue.
- C'est un champ nouveau, facultatif, avec un défaut. Ce n'est pas une valeur ajoutée à une énumération, donc le contrat de `storage.py` est respecté.
- `from_dict` garde le défaut (`d.get("heure_apparition")`) : un fichier modifié à la main se relit.

### 4.12 Le panneau

#### 4.12.1 Types et logique pure

- `api/types.ts` : `Recurrence.heure_apparition?: string | null`. La clé est facultative parce qu'un serveur 1.5.0 ne l'envoie pas.
- `etat/recurrence.ts` :
  - `BrouillonRecurrence.heureApparition: string` (`""` ou `HH:MM`) ; `brouillonRecurrenceNouveau` → `""` ; `brouillonDepuisRegle` → `r.heure_apparition ?? ""` ;
  - `heureApparitionEnvoyee(r)` : `r.apparition === "le_jour_meme" && r.heureApparition ? r.heureApparition : null` ;
  - `champsCreationRegle` : `heure_apparition` seulement s'il est non nul ;
  - `differenceRegle` : `heure_apparition` si `heureApparitionEnvoyee(r) !== (regle.heure_apparition ?? null)`. Passer en `des_que_faite` envoie donc `null` (hypothèse H1) ;
  - `champsApercu` : `heure_apparition` s'il est non nul. Un changement relit l'aperçu, ce qui valide l'heure côté serveur ;
  - `rythmeChange` ne change pas (l'heure n'est pas un rythme) ;
  - `ChampRepeter` gagne `"heureApparition"`, et `CORRESPONDANCE_REGLE` `heure_apparition: "heureApparition"` ;
  - `validerRecurrence` : contrôle local, sans appel au serveur. Si `le_jour_meme`, que les deux heures sont saisies et que `heure < heureApparition`, alors `e.heureApparition = t.erreurs.heureApparition` ;
  - `resumeEnClair` : si `le_jour_meme` et une heure est saisie, la phrase finit par `t.resumeApparitionA(heureEnClair(h))`. Sinon, le suffixe actuel ne change pas ;
  - nouvelle fonction `datePrevue(iso, heure?)` : `heure ? textes.temps.aHeure(datePuce(iso), heure) : datePuce(iso)`. Elle est utilisée par `prochaineEnClair` (nouveau paramètre `heureApparition?`), `prochaineDeCarte` (avec `regle.heure_apparition`) et `kf-param-recurrences._prochaine`. On obtient « Prochaine : jeu. 10 déc. à 17:30, Enfant 2 (apparaît ce jour-là) », et la même chose dans les confirmations de suppression et d'archivage de la fiche.

#### 4.12.2 Le formulaire (`kf-repeter.ts`)

Dans `_apparitions()`, **juste sous le groupe de choix** (un champ ne peut pas être dans un bouton `role="radio"`), et seulement si `b.apparition === "le_jour_meme"` :

| Élément | Contenu |
|---|---|
| Étiquette | `<label for="kf-repeter-heure-apparition">` « À partir de », avec l'aide « · Vide : dès minuit » dans le style de « À faire avant » |
| Champ | `<input type="time" id="kf-repeter-heure-apparition" data-champ="repeter-heureApparition" class="champ court">`, avec `aria-invalid` et `aria-describedby` vers l'erreur |
| Vider | un petit bouton texte « Vider » (`aria-label` « Vider l'heure d'apparition »), visible quand une heure est saisie. Hypothèse H4 : un `input type="time"` se vide mal dans certaines WebView Android |
| Erreur | `this._erreur("heureApparition")`, qu'elle vienne du contrôle local, de l'aperçu ou de l'enregistrement |
| Masquage | aucun rendu pour « Dès que la précédente est faite ». Le brouillon garde la valeur tant que la fiche est ouverte : revenir à « Le jour prévu » la retrouve. Elle n'est pas envoyée en `des_que_faite` |
| Indentation | le champ est décalé sous le premier choix (classe `heure-apparition`), pour qu'on voie qu'il s'y rattache. Au téléphone (390 × 844), il passe sous les choix, sans défilement horizontal |

`_premiereApparaitra()` (création, `le_jour_meme`) :
- première date plus tard qu'aujourd'hui : « La première carte apparaîtra le jeu. 10 déc. à 17:30. », l'heure étant ajoutée par `datePrevue` ;
- première date aujourd'hui, avec une heure plus tard que l'heure locale du panneau (`heureLocale(new Date())`, la même horloge que `estEnRetard`) : « La première carte apparaîtra aujourd'hui à 17:30. ».

#### 4.12.3 Textes (`textes/types.ts`, `fr.ts`, `en.ts`)

| Clé | Français | English (en-GB) |
|---|---|---|
| `recurrence.aPartirDe` | À partir de | From |
| `recurrence.aPartirDeAide` | Vide : dès minuit | Empty: from midnight |
| `recurrence.viderHeure` / `viderHeureAria` | Vider / Vider l'heure d'apparition | Clear / Clear the appearance time |
| `recurrence.resumeApparitionA(heure)` | ` ; la carte apparaît le jour même à ${heure}` (« à 17 h 30 ») | `; the card appears on the day at ${heure}` (« at 17:30 ») |
| `recurrence.premiereApparaitraAujourdhui(heure)` | La première carte apparaîtra aujourd'hui à ${heure}. | The first card will appear today at ${heure}. |
| `recurrence.erreurs.heureApparition` | La carte apparaîtrait après son heure d'échéance : choisissez une heure plus tôt, ou videz le champ. | The card would appear after its due time: pick an earlier time, or clear the field. |

- Le glossaire de P3-f s'applique : « On the day, not before », « (appears that day) », « Next: », « Due before ».
- `textes-residuels.test.ts` et `langue.test.ts` contrôlent l'anglais.
- Les messages d'erreur du serveur restent en français (repli Q1 de P3-f) ; le panneau anglais montre son propre texte pour le champ.

#### 4.12.4 Démonstration et carte murale

- **Démonstration** (`frontend/demo/`) : une règle « Fermer les volets », tous les jours, apparition 17:30, échéance 18:00, à tour de rôle Léa et Tom, dernière carte faite hier, qui attend aujourd'hui ou demain. `recurrence-demo.ts` porte et renvoie `heure_apparition`. Le moteur simplifié peut ignorer l'heure pour les dates ; il ne sert qu'aux écrans. Nouveau paramètre : `fiche=recurrente-heure`, la fiche de sa dernière carte.
- **Carte murale** : aucun changement propre. Elle utilise `kf-apercu`, donc `prochaineDeCarte`, et reçoit la carte par l'abonnement au moment de sa naissance.

---

## 5. Critères d'acceptation

**Stockage, modèle, version**

- **CA1 : stockage 1.13.**
  - Un fichier 1.12 passe en 1.13 : chaque règle a `heure_apparition: null`, et rien d'autre ne change. L'étape est idempotente.
  - Un fichier 1.1 passe en 1.13 par toutes les étapes ; une mineure 1.14 est acceptée telle quelle ; le premier démarrage écrit en 1.13.
  - Une règle 1.12 qui attend sa carte (`attendue_le` = demain) naît à minuit, comme avant.
- **CA2 : modèle.** `heure_apparition` se lit (défaut `null`) et s'écrit (`HH:MM`). Un format invalide est refusé avec le champ `heure_apparition`.
- **CA3 : version 1.6.0.**
  - Le manifeste, la vitrine, `package.json` et `package-lock.json` valent 1.6.0, et hassfest est vert.
  - `CHANGELOG.md` a une section `[1.6.0]` datée du jour de la publication, que `paquet.notes("1.6.0", exiger_date=True)` lit.
  - Les liens vidéo restent sur `v1.5.0` (`test_video_docs.py`).

**Naissance à l'heure**

- **CA4 : naissance à l'heure.** Horloge figée, `Europe/Paris`. Une règle quotidienne `le_jour_meme`, apparition 17:30, dont la dernière carte a été faite la veille :
  - à 17:29, pas de carte (ni au tableau, ni dans `todo`, ni dans les capteurs, ni dans le calendrier, ni d'événement) ;
  - à 17:30, la carte existe : datée du jour, à l'heure du modèle, numéro suivant, bon membre de la rotation, `cree_par_systeme: true`, en À faire ;
  - `attendue_le` est effacée dans la même publication, et `_created` est émis à 17:30.
- **CA5 : règles sans heure.** Une règle sans heure naît à minuit (et au filet de 08:00, et au démarrage), exactement comme dans P3-d. Les tests de P3-d passent sans changement. Le passage de minuit ou de 08:00 ne fait jamais naître une carte dont l'heure d'aujourd'hui n'est pas passée.
- **CA6 : passage en Fait et saut.** En `le_jour_meme` avec une heure :
  - une date suivante aujourd'hui, avant l'heure, donne une date attendue (aucune carte), et la carte naît à l'heure ;
  - après l'heure, la carte naît tout de suite.
  - Même chose pour le saut d'une carte ouverte (suppression, archivage) et pour la reprise.
- **CA7 : annonces.**
  - Apparition 17:30 : « À votre tour » part à la naissance, pour un parent assigné.
  - Apparition 06:00 : naissance à 06:00 avec `annonce_differee: true`, annonce à 08:00, une seule fois.
  - Apparition 22:00 : annonce à 22:00 (Q2).
  - Une carte de groupe (« Tâche à prendre ») suit les mêmes règles.
- **CA8 : création.** Première date aujourd'hui :
  - heure passée ou vide : carte n° 1 tout de suite, créée par le parent ;
  - heure plus tard : réponse `ticket: null`, règle avec `attendue_le` = aujourd'hui, puis la carte n° 1 naît à l'heure (`cree_par_systeme: true`).
  - Le rattachement d'un ticket ne change pas.
- **CA9 : démarrage (Q3).** Au démarrage de HA ou au rechargement de l'entrée :
  - jour prévu aujourd'hui, avant l'heure : pas de carte, puis la carte naît à l'heure ;
  - après l'heure : la carte naît tout de suite ;
  - après plusieurs jours d'arrêt : une seule carte, datée du jour prévu (en retard), annoncée selon la règle des 08:00.
- **CA10 : modification (Q4).** Pour une règle qui attend aujourd'hui :
  - nouvelle heure déjà passée, ou champ vidé : la carte naît dans la même écriture, et la réponse la renvoie ;
  - nouvelle heure plus tard : pas de carte, puis naissance à la nouvelle heure (minuterie réarmée), et rien à l'ancienne ;
  - une carte déjà née ne change pas (échéance, assignés, numéro).
  - Le passage à `des_que_faite` (avec `heure_apparition: null`) fait naître la carte attendue tout de suite. Le retour à `le_jour_meme` laisse l'heure vide.
- **CA11 : arrêter, reprendre, supprimer.**
  - Arrêter avant l'heure : rien ne naît à l'heure.
  - Reprendre : la carte suit l'heure.
  - Supprimer : rien ne naît, et la minuterie ne vise plus la règle.
- **CA12 : heure d'été et d'hiver.** Horloge figée, `Europe/Paris` :
  - le 29/03/2026, une apparition à 02:30 donne une naissance à 03:00 locale (01:00 UTC), et rien à 00:59 UTC ;
  - le 25/10/2026, une apparition à 02:30 donne **une** naissance, à la première 02:30 (00:30 UTC), et rien de plus à 01:30 UTC, ni à 08:00.
  - La fonction pure `instant_apparition` donne les instants de la table de la section 4.3.
- **CA13 : concurrence.** Chaque course de la section 4.8 donne une seule carte. Une modification à version périmée reçoit `version_conflict`, et rien ne change.
- **CA14 : minuterie.**
  - Sans règle à heure, aucune minuterie d'apparition n'est armée.
  - Elle vise la plus proche apparition future. Elle est réarmée quand une règle est créée, modifiée, arrêtée, reprise ou supprimée, quand une carte naît, quand une carte passe en Fait, et quand la configuration de HA change (fuseau).
  - Elle est retirée au déchargement.
  - Une erreur du passage ne relance pas de passage en boucle.

**Validation, API, droits**

- **CA15 : refus.**
  - Une heure d'échéance plus tôt que l'heure d'apparition (création, modification de l'une ou de l'autre, aperçu) : `invalid_format`, champ `heure_apparition`, rien n'est écrit. L'égalité est acceptée.
  - `heure_apparition` non nul avec `des_que_faite` (création, ou modification qui laisse une heure) : même refus.
  - Un format invalide (`"25:00"`, `"7h30"`, un nombre, plus de 5 caractères) : même refus.
  - Une règle incohérente sans carte ni date attendue (fichier modifié à la main) est arrêtée par la réparation du passage suivant, avec un avertissement.
- **CA16 : WebSocket.**
  - Toujours 48 commandes, protocole 1.
  - `recurrence/creer`, `modifier` et `apercu` acceptent `heure_apparition` (`"HH:MM"` ou `null`) ; `modifier` avec `heure_apparition` seul est accepté.
  - L'instantané et les événements portent `heure_apparition` dans chaque règle.
- **CA17 : droits.**
  - `heure_apparition` (création et modification) est refusé à un enfant lié, à la tablette avec et sans enfant choisi, à un lecteur, au Supervisor et à un membre archivé ; rien ne change après un refus.
  - Un enfant (lié, tablette, case `todo`, carte murale) qui passe la dernière carte en Fait avant l'heure ne fait naître aucune carte avant l'heure, et le refaire après un retour en En cours non plus.
  - `recurrence/apercu`, appelé par un enfant avec une heure passée, ne crée rien.

**Panneau**

- **CA18 : formulaire.**
  - Sous « Quand la carte apparaît-elle ? », le choix « Le jour prévu, pas avant » montre le champ « À partir de », avec l'aide « Vide : dès minuit ». Le champ est masqué pour « Dès que la précédente est faite ».
  - En édition, il reprend la règle (absent = vide).
  - La création l'envoie s'il est rempli ; l'édition l'envoie s'il change (`null` au passage en `des_que_faite`).
  - Une heure d'échéance plus tôt affiche l'erreur sous le champ (contrôle local, aperçu, refus du serveur), avec `aria-invalid`.
- **CA19 : résumé et prochaine.**
  - Le résumé finit par « ; la carte apparaît le jour même à 17 h 30 » (FR) ou « ; the card appears on the day at 17:30 » (EN).
  - La fiche, l'aperçu au toucher (panneau et carte murale), les Paramètres et les confirmations montrent « Prochaine : jeu. 10 déc. à 17:30, Enfant 2 (apparaît ce jour-là) » et son équivalent anglais.
  - « La première carte apparaîtra … à 17:30. » s'affiche à la création, y compris pour aujourd'hui.
- **CA20 : téléphone et accessibilité.**
  - À 390 × 844, le champ tient sans défilement horizontal, avec des cibles d'au moins 36 px.
  - Le libellé est lié au champ, l'erreur par `aria-describedby`, et le bouton « Vider » a un nom accessible.
  - `accessibilite.test.ts` passe.

**Livraison**

- **CA21 : démonstration et captures.** `fiche=recurrente-heure` existe, et les captures de la section 9 sont dans `developpement/frontend/captures/P3-i/`, avec les prénoms d'exemple.
- **CA22 : documentation.**
  - Les guides FR et EN (chapitre 6 ; 8.3 et 8.4 si besoin) ont le même plan et les mêmes images.
  - `CHANGELOG.md` 1.6.0, la conception (sections 6, 9, 10 et 11), `brief-commun.md`, `developpement/README.md` et `frontend/README.md` sont à jour.
- **CA23 : bout en bout et CI.**
  - Le scénario P3-i de `fumee.spec.ts` passe sur HA 2026.11.3.
  - La CI est verte (sauf `hacs`, échec connu faute de topics).
  - Couverture Python ≥ 97 % (lignes et branches) ; panneau ≥ 94 % des lignes, 86 % des branches, 91 % des fonctions et des instructions.
  - Le bundle est identique sous Linux.

---

## 6. Plan technique, dans l'ordre de réalisation

| # | Étape | Fichiers | Détail |
|---|---|---|---|
| 1 | Constantes | `const.py` | `STORAGE_MINOR_VERSION = 13`, avec son commentaire |
| 2 | Modèle | `models.py` | `RegleRecurrence.heure_apparition: time \| None = None` (après `attendue_le`) ; `from_dict`, `as_dict`, `valider()` (section 4.7) ; docstring de la classe |
| 3 | Migration | `storage.py` | `_migrer_1_13` (section 4.11), `MIGRATIONS[(1, 13)]` |
| 4 | Moteur | `recurrence.py` | `instant_apparition(jour, heure, fuseau)` (section 4.3), avec ses tests **avant** le gestionnaire |
| 5 | Gestionnaire | `manager.py` | `_CHAMPS_RECURRENCE` + `heure_apparition` ; `_carte_due` (section 4.2), utilisée dans `_suivante`, `async_creer_recurrence` (nouveau paramètre), `async_modifier_recurrence` et `async_faire_naitre_cartes` ; `prochaine_apparition` (section 4.4) ; dans `apercu_recurrence`, `heure_apparition` du brouillon, qui le met en `le_jour_meme` (section 4.9) ; docstrings P3-i |
| 6 | Travail planifié | `travail.py` | minuterie d'apparition, écouteur de publications, `EVENT_CORE_CONFIG_UPDATE`, réarmement en fin de passage, `naissances_seules` ; docstrings du module et de la classe |
| 7 | WebSocket | `websocket.py` | `heure_apparition` dans `recurrence/creer` (transmis), `modifier` et `apercu` ; `_CHAMPS_REGLE`, `_CHAMPS_BROUILLON` ; docstring du module |
| 8 | Tests Python | `tests/` | section 7.1 ; `pytest --cov`, `ruff check`, `ruff format --check` |
| 9 | Types | `frontend/src/api/types.ts` | `Recurrence.heure_apparition?` |
| 10 | Logique pure | `frontend/src/etat/recurrence.ts` | section 4.12.1 |
| 11 | Textes | `frontend/src/textes/types.ts`, `fr.ts`, `en.ts` | section 4.12.3 |
| 12 | Formulaire | `frontend/src/composants/kf-repeter.ts` (et ses styles, dans `theme.ts` si c'est là qu'ils vivent) | section 4.12.2 |
| 13 | Fiche, aperçu, Paramètres | `kf-fiche.ts` (confirmations, prochaine, passage de `heure_apparition`), `kf-apercu.ts` (rien si `prochaineDeCarte` suffit), `kf-param-recurrences.ts` (`_prochaine`) | section 4.12.1 |
| 14 | Tests du panneau | `frontend/test/**` | section 7.2 ; `npm run lint`, `typecheck`, `test:couverture`, `build` deux fois (même SHA-256) |
| 15 | Démonstration | `frontend/demo/demo.ts`, `faux-serveur.ts`, `recurrence-demo.ts` | section 4.12.4 |
| 16 | Version 1.6.0 | manifeste de l'intégration et de la vitrine, `package.json`, `package-lock.json`, `CHANGELOG.md`, `tests/test_init.py`, `tests/test_entites_dynamiques.py`, `tests/test_paquet.py` | ne pas toucher `test_video_docs.py` (TAG `v1.5.0`) |
| 17 | Bout en bout | `e2e/tests/fumee.spec.ts` ; `e2e/tests/captures.spec.ts` | section 7.3 |
| 18 | Captures | `frontend/captures/P3-i/` | section 9 |
| 19 | Documentation | `docs/guide/guide-utilisateur.md`, `docs/guide/user-guide.md`, `developpement/README.md`, `frontend/README.md` | section 8 |
| 20 | Conception et brief commun | `conception/conception.html`, `developpement/brief-commun.md` | section 8 |

**Points d'attention pour le développeur :**
- **Invariant de concurrence** : `_carte_due`, la sélection et l'écriture se font dans le même tour de boucle, sans `await` avant `_publier`. `_armer_apparition` est un `@callback` synchrone, appelé depuis l'écouteur. Il ne publie rien et n'attend rien.
- **Une seule horloge** : `self._maintenant()` et `_maintenant_local()` dans le gestionnaire ; `dt_util.utcnow()` et `self.maintenant()` dans le travail.
- **L'écouteur de publications** filtre sur `Collection.RECURRENCE`, pour ne pas recalculer à chaque déplacement de ticket. Son retrait rejoint `_retraits`. `manager.fermer()` le retire aussi, et les deux retraits sont idempotents.
- **Tests de stockage à adapter**, comme à chaque mineure : `minor_version == 12` devient 13, et « mineure future 1.13 » devient 1.14, dans `test_storage.py` (dont l'étape fictive de la l. 309), `test_storage_p1d.py`, `p2a`, `p2b`, `p3a`, `p3b`, `p3d`, `p3e`, `p3f`, `p3g` et `p3h`. Les instantanés qui comparent une règle entière gagnent la clé.
- **`test_travail.py`** : un test qui compte les minuteries ou les retraits doit tenir compte de l'écouteur, de l'abonnement au bus et de la minuterie d'apparition.
- **Langue** : `hass.config.language` vaut `en` dans les tests ; les messages d'erreur du serveur sont en français.

---

## 7. Tests attendus

### 7.1 Tests Python

Fixtures existantes : `hass`, `freezer`, `hass_storage`, `ClientWS`, `appeler_todo`, `appeler_action`, `telephones`, `evenements`, et les fonctions `_charger` et `_aller` de `test_recurrence_minuit.py`, à reprendre dans `common.py` ou à copier. Fuseau `Europe/Paris`, lundi 30/11/2026.

Règle de référence : « Fermer les volets », `FREQ=DAILY`, `le_jour_meme`, apparition 17:30, échéance 18:00, à tour de rôle Parent A, Enfant 1. Un parent est dans la rotation pour tester les notifications. 17:30 à Paris = 16:30 UTC en décembre.

| Fichier | Tests | CA |
|---|---|---|
| `test_storage_p3i.py` (nouveau) | 1.12 → 1.13 (`heure_apparition: null` partout, rien d'autre) ; idempotence ; 1.1 → 1.13 ; mineure 1.14 acceptée telle quelle ; premier démarrage en 1.13 ; une règle 1.12 qui attend demain naît à minuit, comme avant | CA1, CA5 |
| `test_models.py` (complété) | lecture, défaut et écriture ; format invalide (champ) ; `valider()` : `des_que_faite` + heure refusé ; échéance 17:00 et apparition 17:30 refusé ; égalité acceptée ; échéance absente acceptée | CA2, CA15 |
| `test_recurrence_calcul.py` (complété) | `instant_apparition` : la table de la section 4.3 (Paris normal, 29/03 02:30 → 03:00, 25/10 02:30 → 00:30 UTC, Santiago 06/09 00:15 → 01:00) ; un trou à minuit ; le résultat existe toujours | CA12 |
| `test_recurrence_heure.py` (nouveau, gestionnaire et travail, horloge figée) | naissance à 17:30 et pas à 17:29 (date, heure, numéro, membre, `cree_par_systeme`, `_created`, publication) ; rien dans `todo`, les capteurs ou le calendrier avant 17:30 ; passage en Fait le jour même avant l'heure : attente puis naissance ; après l'heure : tout de suite ; saut et reprise ; création (aujourd'hui avant l'heure, après l'heure, sans heure, demain, rattachement) ; modification Q4 (heure passée, vidée, plus tard, autre jour, carte déjà née inchangée) ; passage à `des_que_faite` avec `null`, puis retour ; arrêter avant l'heure, reprendre, supprimer ; réparation qui respecte l'heure ; les filets de minuit et de 08:00 ne font rien naître avant l'heure | CA4 à CA6, CA8, CA10, CA11 |
| `test_recurrence_heure.py`, démarrage (Q3) | stockage préparé (`hass_storage`) avec une règle qui attend aujourd'hui, démarrage à 16:00 (pas de carte, puis naissance à 17:30), à 19:00 (tout de suite, annoncée), et deux jours après à 07:00 (une carte, datée du jour prévu, en retard, annoncée à 08:00) | CA9, CA7 |
| `test_recurrence_heure.py`, heure d'été et d'hiver | Paris, 29/03/2026 (02:30 → naissance à 01:00 UTC, rien à 00:59 UTC, annonce à 08:00) ; 25/10/2026 (naissance à 00:30 UTC, rien de plus à 01:30 UTC ni à 08:00 : une carte) ; la même règle sous `America/New_York` donne les mêmes heures locales | CA12 |
| `test_recurrence_p2.py` (complété) | « À votre tour » à 17:30 (une fois) ; 06:00 → `annonce_differee`, annonce à 08:00 seulement ; 22:00 → annonce à 22:00 ; « Tâche à prendre » (carte de groupe) ; Q4 à 06:30 par un parent : notification tout de suite (hypothèse H3) | CA7 |
| `test_recurrence_concurrence.py` (complété) | modification à 18:00 entre le déclenchement de 17:30 et l'exécution du passage (appels directs dans les deux ordres) ; passage puis modification périmée (`version_conflict`) ; vidage puis passage ; arrêt puis passage ; deux règles à la même heure (une publication) | CA13 |
| `test_travail.py` (complété) | aucune minuterie d'apparition sans règle à heure ; armée vers la plus proche ; réarmée par une création, une modification, un arrêt, une suppression, un passage en Fait et une naissance ; réarmée par `EVENT_CORE_CONFIG_UPDATE` (fuseau changé : nouvel instant) ; retirée au déchargement ; une erreur `KanbanError` du passage journalisée, sans relance en boucle (aucun instant passé n'est visé) | CA14 |
| `test_recurrence_websocket.py` ou `test_recurrence_p3i_api.py` (nouveau) | `heure_apparition` dans `creer`, `modifier` (seul, `null`) et `apercu` ; réponses (`ticket: null` quand la carte attend, carte née par Q4) ; refus `invalid_format` avec le champ (format, `des_que_faite`, échéance plus tôt, dans les trois commandes) ; instantané et événements avec la clé ; toujours 48 commandes, protocole 1 | CA15, CA16 |
| `test_recurrence_droits.py` (complété) | `heure_apparition` par profil : parent lié et admin non lié acceptés ; enfant lié, tablette avec et sans enfant, lecteur, Supervisor et membre archivé refusés, sans changement ; un enfant, la tablette, une case `todo` et la carte murale (`ticket/deplacer` avec `mode_enfants`) passent la dernière carte en Fait avant l'heure : aucune carte avant l'heure ; Fait → En cours → Fait : rien ; `recurrence/apercu` par un enfant : rien n'est écrit | CA17 |
| `test_init.py`, `test_entites_dynamiques.py`, `test_paquet.py`, `test_vitrine_hacs.py` | version 1.6.0, journal daté, vitrine identique | CA3 |

### 7.2 Tests du panneau (Vitest, jsdom)

| Fichier | Tests | CA |
|---|---|---|
| `recurrence-etat.test.ts` (complété) | brouillon nouveau (`heureApparition: ""`) ; `brouillonDepuisRegle` (absent → `""`) ; `champsCreationRegle` (envoyé seulement s'il est rempli et en `le_jour_meme`) ; `differenceRegle` (changement, vidage, `null` au passage en `des_que_faite`) ; `champsApercu` ; `validerRecurrence` (échéance plus tôt : erreur ; égalité : rien ; `des_que_faite` : rien) ; `resumeEnClair` FR et EN (« à 17 h 30 », « at 17:30 ») ; `prochaineEnClair` et `prochaineDeCarte` avec l'heure ; `erreursRegleDepuisServeur` (`heure_apparition` → `heureApparition`) | CA18, CA19 |
| `fiche-recurrence.test.ts` (complété) | le champ apparaît sous « Le jour prévu » et disparaît pour « Dès que la précédente est faite » (valeur retrouvée au retour) ; charge de `recurrence/creer` et `modifier` ; erreur locale, de l'aperçu et du serveur sous le champ ; « Vider » ; « La première carte apparaîtra aujourd'hui à 17:30. » (horloge figée de Vitest) ; « Prochaine … à 17:30 » dans l'historique ; confirmations de suppression avec l'heure | CA18, CA19 |
| `repeter-apercu.test.ts` (complété) | l'aperçu est relu quand l'heure change ; aucun appel tant que l'erreur locale existe ; disposition étroite (`narrow`) du champ | CA18, CA20 |
| `apercu.test.ts` (complété) | « Prochaine : … à 17:30, … (apparaît ce jour-là) » sur la dernière carte d'une règle qui attend, dans le panneau et la carte murale | CA19 |
| `parametres-recurrences.test.ts` (complété) | ligne « Prochaine » avec l'heure ; repli sans aperçu (`attendue_le` et l'heure) ; résumé avec l'heure | CA19 |
| `accessibilite.test.ts` (complété) | libellé « À partir de » lié au champ ; erreur liée ; bouton « Vider » nommé | CA20 |
| `langue.test.ts`, `textes-residuels.test.ts` (complétés) | les clés nouvelles en anglais, sans texte français résiduel | CA19 |
| `etat-tableau.test.ts` (complété) | `heure_apparition` appliqué et remplacé par les événements | CA16 |

### 7.3 Bout en bout (`developpement/e2e/tests/fumee.spec.ts`)

Le brief demande ce scénario s'il est simple : il l'est.

Un test « P3-i : une tâche à heure d'apparition n'existe pas avant son heure », par l'API, dans la HA de test installée depuis le zip :
1. Lire le fuseau de HA (`get_config`, `time_zone`) et calculer, avec `Intl.DateTimeFormat`, l'heure locale de HA plus 2 minutes, ainsi que sa date. Si on passe minuit, prendre la date du lendemain.
2. `recurrence/creer` : `FREQ=DAILY`, `le_jour_meme`, `debut` = cette date, `heure_apparition` = cette heure, sans `modele.heure`. Vérifier `ticket: null`, `attendue_le` = la date et `heure_apparition` renvoyé.
3. Vérifier que ni `tableau` ni `todo.kanban_quotidien` n'ont la carte.
4. Attendre la naissance avec `expect.poll` sur `tableau` (au plus 4 minutes) : la carte apparaît. C'est la seule vérification de la minuterie dans une vraie HA.
5. Supprimer la règle et la carte.

Repli, si le temps de la CI pose problème : remplacer l'étape 4 par `recurrence/modifier` avec `heure_apparition: null` (Q4), puis vérifier que la carte naît tout de suite. La minuterie n'est alors vérifiée qu'en Python.

`captures.spec.ts` : ajouter `heure_apparition: "18:00"` à « Sortir les poubelles » (rattachement, échéance 20:00), pour que la capture 06-01 du guide montre le champ rempli.

---

## 8. Documentation à mettre à jour

**`CHANGELOG.md`**, au-dessus de 1.5.0 (date du jour de la publication) :

```markdown
## [1.6.0] - 2026-12-JJ

### Nouveautés
- Tâches récurrentes : une heure d'apparition, facultative, pour « Le jour prévu, pas avant ». Réglée à 17:30, la carte n'existe nulle part avant 17:30 le jour prévu (ni au tableau, ni sur la tablette, ni dans les listes et capteurs), puis apparaît d'elle-même. Vide, la carte apparaît à minuit, comme avant.
- « Prochaine : jeu. 10 déc. à 17:30, … (apparaît ce jour-là) » dans la fiche, l'aperçu et les Paramètres ; le résumé de la répétition dit l'heure.
### Changements
- L'annonce « À votre tour » part quand la carte apparaît, si c'est 8 h ou plus tard ; une carte qui apparaît avant 8 h est annoncée à 8 h.
- L'heure d'échéance (« À faire avant ») ne peut pas être plus tôt que l'heure d'apparition.
### À savoir avant de mettre à jour
- Stockage en version **1.13** (migration automatique depuis 1.12) : aucune tâche n'a d'heure d'apparition, rien ne change tant qu'un parent n'en règle pas.
- Revenir en 1.5.0 perd les heures d'apparition : une carte attendue le jour même apparaît au démarrage de la 1.5.0, les suivantes à minuit. Au retour en 1.6.0, les heures sont à ressaisir.
```

**Guides** (`docs/guide/guide-utilisateur.md` et `user-guide.md`, même plan et mêmes images, `test_guides.py`) :
- chapitre 6 : la phrase « Par défaut, elle n'apparaît que le jour prévu, à minuit » ajoute « … ou à l'heure choisie ». À l'étape 5, sous « Le jour prévu, pas avant », on ajoute « À partir de » (facultatif : vide, dès minuit ; l'échéance ne peut pas être plus tôt). Les puces « ce que voit la famille » disent « Prochaine … à 17:30 », l'annonce (8 h ou à l'heure), HA arrêté (Q3) et le changement d'heure (Q4). Un exemple : « Fermer les volets » à 17:30 ;
- 8.3 : `_created` part à l'heure d'apparition ;
- 8.4 : une carte qui apparaît avant 8 h est annoncée à 8 h, les autres à leur apparition ;
- image 06-01 : à remplacer par celle de l'artefact `captures-guide` du bout en bout (section 7.3), en `.webp`, comme les autres images du guide. Le clip vidéo des tâches récurrentes ne change pas.

**`conception/conception.html`** :
1. section 6, « Règle de récurrence » : une ligne `heure_apparition` (« heure murale de naissance de la carte attendue, en mode le_jour_meme seulement, au plus tard l'heure d'échéance ; vide : minuit ; lot P3-i, stockage 1.13 ») ; la ligne `apparition` ajoute « … à minuit, ou à l'heure d'apparition » ; la ligne `état` passe à « … puis 1.8, puis 1.13 » ;
2. section 9 (travail planifié) : le quatrième déclencheur, l'heure d'apparition, et les annonces ;
3. section 10 : « Lot P3-i : l'heure d'apparition des tâches récurrentes (demandé le 12/12/2026, version 1.6.0) » ; il sera livré à la fusion ;
4. section 11 : **Q1 à Q4 de P3-i**, à ajouter (écart E1), chacune avec « *Repli, à confirmer :* » et l'autre choix (section 11 ci-dessous).

**`developpement/brief-commun.md`**, sous les tâches récurrentes, une puce « **décidé le 12/12/2026** (lot P3-i, version 1.6.0) » :
- `heure_apparition` par règle (`le_jour_meme` seulement, échéance pas plus tôt) ;
- stockage 1.13 ;
- minuterie unique vers la prochaine apparition, avec minuit et 08:00 en filets ;
- annonce à la naissance à partir de 08:00, sinon à 08:00 ;
- API : 48 commandes, protocole 1 ;
- replis Q1 à Q4 à confirmer.

**`developpement/README.md`** : « Où en est le code » (1.6.0, lot P3-i, stockage 1.13) ; la ligne `travail.py` de la l. 320 (quatre déclencheurs) ; `python outils/paquet.py notes --version 1.6.0` (l. 64). **`frontend/README.md`** : paramètre `fiche=recurrente-heure` et table des captures P3-i. `developpement/mise-en-service.md` dit « 1.5.0 ou plus récente » : c'est toujours juste, on n'y touche pas.

---

## 9. Captures (`developpement/frontend/captures/P3-i/`, PNG, prénoms d'exemple)

| # | Taille | Contenu | URL (`npm run demo`) |
|---|---|---|---|
| 1 | 1280 × 800 | fiche de création : « Le jour prévu, pas avant », « À partir de 17:30 », résumé « … à 17 h 30 » | `/demo/?profil=parent&fiche=recurrente-creation&defiler=repeter` (heure préremplie, ou saisie par Playwright) |
| 2 | 390 × 844 | téléphone : la même section | idem, `&narrow=1` |
| 3 | 1280 × 800 | erreur : échéance 17:00, apparition 17:30, message sous le champ | idem, avec la saisie |
| 4 | 1280 × 800 | fiche de la dernière carte de « Fermer les volets » : « Prochaine : … à 17:30, Tom (apparaît ce jour-là) » | `/demo/?profil=parent&fiche=recurrente-heure&defiler=historique` |
| 5 | 1280 × 800 | Paramètres › Tâches récurrentes | `/demo/?profil=parent&ecran=parametres&ouvrir=recurrences` |
| 6 | 390 × 844 | téléphone : les mêmes Paramètres | idem, `&narrow=1` |
| 7 | 1280 × 800 | capture 1 en anglais | idem, `&langue=en` |

Outils, comme pour P3-d (section 9.2 de son analyse) :
- Edge sans interface pour le bureau ;
- `npx playwright screenshot --channel msedge --viewport-size "390,844"` pour le téléphone ;
- un petit script Playwright quand il faut saisir dans le formulaire.

Rien à installer.

---

## 10. Risques

| # | Risque | Hypothèse et parade |
|---|---|---|
| R1 | Minuterie non réarmée après un changement (une voie oubliée) | Réarmement par l'écouteur des publications : toute écriture de règle passe par `_publier`. Les filets (démarrage, minuit, 08:00) rattrapent une carte due. Tests CA14 par voie |
| R2 | Minuterie calculée avec un fuseau qui a changé | `EVENT_CORE_CONFIG_UPDATE` la réarme. Les filets restent. Test dédié |
| R3 | Boucle de passages si une naissance échoue | `prochaine_apparition` ne vise que des instants futurs. Le prochain filet réessaie. Test |
| R4 | Une carte qui apparaît le soir rend la tâche plus souvent « en retard » si l'échéance est proche | Voulu : l'échéance ne peut pas être plus tôt que l'apparition, et l'égalité est permise. Le guide conseille une marge |
| R5 | Le retour en 1.5.0 fait naître tout de suite la carte attendue aujourd'hui, puis perd les heures | Écrit dans « À savoir » de 1.6.0 (écart E5) |
| R6 | Un panneau 1.5.0 resté ouvert qui passe une règle à heure en `des_que_faite` est refusé (H1) | Le message générique et le bandeau « nouvelle version » (P3-c). C'est rare |
| R7 | Le 29/03, « Prochaine … à 02:30 » alors que la carte naît à 03:00 | Accepté : un jour par an, à une heure inhabituelle. L'heure saisie reste celle que le parent connaît |
| R8 | `input type="time"` difficile à vider dans la WebView Android de l'app Companion | Bouton « Vider » (H4) |
| R9 | Le bout en bout attend jusqu'à 4 minutes et pourrait être fragile | `expect.poll` avec marge, et le repli de la section 7.3 |
| R10 | La couverture baisse avec les nouvelles branches de `travail.py` et `manager.py` | Tests par branche (section 7.1), seuils inchangés |
| R11 | Beaucoup de tests de stockage à faire passer de la mineure 12 à 13 | La liste est en section 6. C'est mécanique |

**Ce qu'on ne peut pas vérifier sans une vraie HA à la maison** (carte l06) :
- la naissance à l'heure sur HA OS, après une mise à jour ou un redémarrage réel ;
- l'annonce sur un vrai téléphone ;
- le champ d'heure dans l'app Companion Android et sur la tablette de 10 pouces ;
- le retour réel en 1.5.0 par le Marketplace.

Le bout en bout vérifie l'installation depuis le zip, la migration d'un stockage neuf et l'absence de carte avant l'heure, puis sa naissance (section 7.3).

---

## 11. Les replis Q1 à Q5, tels qu'appliqués, et les hypothèses de l'analyse

**Replis du brief (à confirmer par l'utilisateur, à signaler dans la PR et à ajouter en section 11 de la conception) :**

- **Q1 (P3-i), les destinataires de l'annonce.** *Repli :* les parents seulement, comme aujourd'hui. Les filtres de `notifications.py` ne changent pas (type `assignation`, parent actif, non coupé). *L'autre choix :* prévenir les enfants, plus tard (carte f02).
- **Q2 (P3-i), l'heure de calme le soir.** *Repli :* aucune. Une carte qui apparaît à 22:00 est annoncée à 22:00. Seule la nuit avant 08:00 est protégée (`annonce_differee`). *L'autre choix :* une heure de calme réglable, au-delà de laquelle l'annonce attend le lendemain 08:00.
- **Q3 (P3-i), HA arrêté à l'heure d'apparition.** *Repli :* au démarrage, si le jour prévu ou l'heure du jour est passé, la carte naît tout de suite, avec sa date prévue, et l'annonce suit la règle des 08:00. Sinon, elle attend son heure. Il n'y a qu'une carte, même après plusieurs jours (`async_faire_naitre_cartes` avec `_carte_due`). *L'autre choix :* au démarrage, attendre l'heure du jour même pour une carte en retard.
- **Q4 (P3-i), modifier l'heure d'une règle qui attend sa carte aujourd'hui.** *Repli :* une nouvelle heure déjà passée, ou un champ vidé, fait naître la carte tout de suite, dans la même écriture. Une heure plus tard fait attendre la nouvelle heure. Une carte déjà née ne bouge pas. *L'autre choix :* la nouvelle heure ne vaut qu'à partir de la carte suivante.
- **Q5 (P3-i), ouvrir une règle sans carte au tableau** (demande de l'utilisateur du 12/12/2026, dernier tour de correction). *Choix appliqué :* dans Paramètres › Tâches récurrentes, chaque règle sans carte ouverte (elle attend sa carte, ou elle est arrêtée ou terminée) a un lien « Modifier la règle » (`button.modifier-regle`). Il ouvre la fiche en mode `regle` (`DemandeFiche`), par-dessus les Paramètres : les champs du modèle (titre, picto, projet, priorité, nature, description, étiquettes, depuis `brouillonDepuisModele`), la section Répéter et l'historique de la règle ; ni colonne, ni échéance, ni assignés. « Enregistrer » envoie `recurrence/modifier` avec la différence et la version de la règle ; la case « Recalculer » n'est proposée que pour une règle qui attend (elle recale la date attendue). Parents seulement (`peutEditer`, comme l'édition) ; le lecteur, l'enfant et l'écran n'ont pas les Paramètres, rien ne change pour eux. Aucun changement du serveur. *Repli :* ouvrir la dernière carte de la règle, faite ou archivée, et modifier la règle depuis sa fiche ; il ne couvre pas une règle qui n'a jamais eu de carte (première carte attendue).

**Hypothèses de l'analyse (sans question à l'utilisateur, à signaler dans la PR) :**

- **H1** : la cohérence avec `des_que_faite` se contrôle sur la règle obtenue. Passer en `des_que_faite` exige `heure_apparition: null` dans la même requête, ce que le panneau envoie. Sinon, c'est un refus franc, sans perte silencieuse (section 4.7).
- **H2** : les formats d'heure. En français, le résumé dit « à 17 h 30 » (comme « avant 20 h ») et « Prochaine » dit « à 17:30 » (comme l'échéance). En anglais, c'est « at 17:30 » (en-GB, format du panneau), et non « 5:30 pm » (écarts E2 et E3).
- **H3** : une carte née d'un geste de parent (Q4 avant 08:00) est annoncée tout de suite, comme toute carte née d'un geste dans P3-d. Seules les naissances du travail planifié avant 08:00 sont différées.
- **H4** : un bouton « Vider » à côté du champ d'heure.
- **H5** : l'aperçu traite une `heure_apparition` non nulle comme un brouillon en `le_jour_meme` (écart E6).

---

## 12. Questions pour l'utilisateur

Aucune ne bloque. Les replis Q1 à Q5 sont appliqués et restent à confirmer. Les hypothèses H1 à H5 suivent les décisions existantes et n'appellent pas de réponse.

---

## 13. Sources

**Home Assistant**
- Helpers de temps : `async_track_point_in_utc_time`, « Run something once, at a point in time in UTC » ; `async_track_time_change`, « Run something when the local time matches a pattern ». https://contributors.home-assistant.io/core/integrations/events/ (redirigée depuis https://developers.home-assistant.io/docs/integration_listen_events), consultée le 12/12/2026.
- `homeassistant/util/dt.py` (venv, HA 2026.11.3), `find_next_time_expression_time` : une heure inexistante est sautée au lendemain (l. 548 à 562), une heure ambiguë se déclenche dans chaque repli (l. 564 à 602) ; `_datetime_exists` (l. 605 à 610).
- `homeassistant/helpers/event.py` (venv), `_TrackPointUTCTime.__call__` : réarmement d'un déclenchement trop tôt (l. 1370 à 1374) ; `async_track_point_in_utc_time` (l. 1387).
- `homeassistant/const.py` (venv) : `EVENT_CORE_CONFIG_UPDATE = "core_config_updated"` (l. 273).

**Python**
- `zoneinfo` et l'attribut `fold` (PEP 495) : avec `fold=0`, l'écart d'avant la transition, pour une heure ambiguë. https://docs.python.org/3/library/zoneinfo.html. La page ne décrit pas les heures inexistantes, d'où la marche minute par minute de la section 4.3.

**Projet**
- `developpement/brief-P3-i.md`, `brief-commun.md`, `brief-P3-f.md` (glossaire) ; analyse `P3-d.md` (3.3 à 3.8, 16) ; `conception/conception.html`, sections 6, 10 et 11 ; `storage.py` (contrat des mineures).
