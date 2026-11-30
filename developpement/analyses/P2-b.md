# Analyse du lot P2-b : les actions, les événements, le travail quotidien et les notifications

Lot P2-b du Kanban familial, cartes **d09** (actions et événements pour les automatisations) et **d10** (notifications aux parents).
Analyse rédigée le 30/11/2026 sur la branche `p2b-actions-notifications`, tirée de `main` à jour (19c12de puis 6fcc7c8 : P1-a à P2-a fusionnés, conception et brief commun à jour des décisions du 30/11/2026).

**Version cible unique : HA 2026.11.3.** Les tests Python tournent sous Python 3.14 avec `pytest-homeassistant==2026.11.3`. Le frontend se construit avec Node 26 et npm 11. Les trois jobs de la CI restent bloquants : `tests`, `hassfest` et `frontend` (bundle commité identique à la construction Linux).

**Sources lues :**
- `developpement/brief-commun.md` en entier, y compris le résumé des échanges et les décisions confirmées le 30/11/2026 ;
- `developpement/brief-P2-b.md` en entier ;
- `CLAUDE.md` ;
- les analyses `P1-b.md`, `P1-d.md` et `P2-a.md` (style, droits, résolution de l'acteur des actions `todo`, relais des entités) ;
- le code : `custom_components/kanban_familial/*.py` (`__init__`, `manager` et son `_publier`, `droits` avec `resoudre_acteur_action`, `entites` avec le relais et son horloge, `todo`, `models`, `storage` en 1.4, `websocket` et ses 26 commandes, `const`, `changements`, `erreurs_actions`), les traductions, `icons.json`, `manifest.json` (0.5.0), `frontend/src/**` (panneau, aperçu, carte, `kf-param-options.ts`) et `tests/` (`conftest.py`, `common.py`) ;
- dans `conception/conception.html`, les sections 2, 6, 8, 9 et 11 (exemple « Kanban – étendre le linge ») ;
- la maquette `Parametres.dc.html`, carte « Notifications aux parents » ; lue seulement, rien n'y est modifié ;
- le paquet HA 2026.11.3 installé (venv de référence) et la documentation officielle (section 14).

**Décisions confirmées le 30/11/2026 (repli de P2-a devenus décisions) :** Assist ne fait qu'ajouter une idée (Q1) ; le Supervisor, donc Node-RED et les modules complémentaires, ne fait que lire, et une automatisation HA sans utilisateur agit avec les droits d'un parent (Q2) ; on n'archive pas un membre qui a des tickets ouverts (Q3) ; les listes s'appellent « Kanban &lt;projet&gt; » (Q4). Ce lot s'appuie sur Q2 pour les actions `kanban_familial.*` appelées sans utilisateur.

**Prénoms.** Le code et les tests gardent le jeu neutre : Parent A, Parent B, Enfant 1, Enfant 2 (identifiants `parent_a`, `parent_b`, `enfant_1`, `enfant_2`), et les comptes « Tablette », « Admin », « Invité » et Supervisor. Aucun prénom d'exemple n'est ajouté hors de `frontend/demo/` et des captures. `tests/test_donnees_neutres.py` doit rester vert. Les exemples de messages de ce document utilisent « Enfant 1 ».

---

## 1. Contexte

L'utilisateur veut que la maison **alimente** le Kanban et en **suive** l'activité : une automatisation crée « Étendre le linge » pour les enfants quand le lave-linge a fini, une autre réagit au passage d'un ticket en Fait. Il veut aussi que les parents soient **prévenus sur leur téléphone** de ce qui les concerne, sans être dérangés par leurs propres gestes, et que le tableau se range seul (archivage des faits, relance des tickets en attente).

| Décision qui s'applique | Source |
|---|---|
| Actions `kanban_familial.create_ticket`, `move_ticket`, `assign_ticket`, `archive_done` ; événements `kanban_familial_ticket_*` | décision du 27/11/2026 ; conception, section 9 ; brief commun |
| Schéma de chaque action dans `services.yaml`, avec sélecteurs (projet, membre, groupe), traductions FR et EN | brief P2-b |
| Références par identifiant **ou** par nom (slug), comme `projet: quotidien`, `groupe: enfants` ; référence ambiguë = erreur claire | brief P2-b |
| `create_ticket` renvoie l'identifiant (`SupportsResponse.OPTIONAL`) ; une ou deux actions de plus si nécessaire, justifiées | brief P2-b |
| Appel avec utilisateur : matrice de P1-b. Appel sans utilisateur : système, droits d'un parent, `cree_par` « système » ou « automatisation » | brief P2-b ; confirmé le 30/11/2026 (Q2 de P2-a) |
| Le Supervisor (modules complémentaires) ne fait que lire | confirmé le 30/11/2026 (Q2 de P2-a) ; conception, section 8 |
| L'exemple « Kanban – étendre le linge » fonctionne tel quel et devient un test | brief P2-b ; conception, section 9 |
| Événements émis par le point de publication unique (`_publier`), avec identifiant, titre, projet, statut, assignés, groupe et acteur ; pas de contenu volumineux | brief P2-b |
| Travail quotidien : archivage des faits après N jours (réglage de P1-d) ; relance des tickets « En attente » le jour de `relance_le` ; outils de planification de HA ; horloge figée dans les tests | brief P2-b ; conception, section 2 (« une date de relance facultative remet le ticket en avant le jour venu ») |
| Notifications aux parents seulement, sur les `notify.mobile_app_*` des appareils de leur `person.*` ; à l'assignation à un parent, quand un ticket d'un enfant passe en Fait, quand un enfant propose une idée, le jour d'une relance ; jamais à l'auteur de l'action | brief P2-b ; conception, sections 6 (Membre : `person` « téléphone pour les notifications ») et 6 (Réglages : `notifications`) |
| Réglage par type à l'échelle de la famille dans les Paramètres ; un réglage par parent si c'est simple ; contenu court en français, avec un lien qui ouvre le panneau sur le ticket | brief P2-b ; maquette `Parametres.dc.html` (carte « Notifications aux parents », quatre cases) |
| Seuls les parents ont un compte HA et l'app Companion | décision du 28/11/2026 |
| Une mineure du Store n'ajoute que des champs facultatifs avec une valeur par défaut, et chaque étape est idempotente | `storage.py`, contrat de P1-a |

---

## 2. Périmètre

### 2.1 Dans le lot

1. **Quatre actions** `kanban_familial.*`, enregistrées dans `async_setup` (`services.py`), avec `services.yaml`, sélecteurs, traductions et icônes (sections 3.1 à 3.6).
2. **Résolution des références** projet, membre, groupe par identifiant ou par nom (section 3.2).
3. **Événements bus** `kanban_familial_ticket_created`, `_moved`, `_assigned`, `_archived` et `_reminder`, émis à partir des publications (section 3.7).
4. **Travail quotidien** à 08:00 heure locale, avec rattrapage au démarrage : archivage automatique et relance des tickets en attente (section 3.8).
5. **Notifications** aux parents par l'app Companion : destinataires, déclencheurs, réglages famille et par parent, contenu et lien (sections 3.9 à 3.11).
6. **Store 1.5** : `cree_par_systeme` des tickets, `relance_faite` de l'attente, `notifications_coupees` des membres, quatre réglages `notifier_*` (section 4).
7. **API WebSocket** : réglages et membre étendus, deux commandes `notifications/destinataires` et `notifications/tester` (28 commandes, protocole 1 inchangé) (section 3.13).
8. **Panneau** : carte « Notifications aux parents » dans les Paramètres, ouverture d'un ticket par l'URL `/kanban-familial/ticket/<id>`, mention « Créé par une automatisation », mise en évidence d'une relance échue (section 3.14).
9. **Tests** Python et frontend, CI verte, bundle reconstruit et commité, page de démonstration et captures.
10. **Documentation** : `developpement/README.md` (« Où en est le code », exemples d'automatisations) et `frontend/README.md`. Les mises à jour de la conception et du brief commun sont listées en section 12.

### 2.2 Hors lot

| Élément | Lot |
|---|---|
| Récurrence (génération des cartes, rotation) | P3-a. Le travail quotidien lui laisse une place (section 3.8). |
| Étoiles, envies, « Avec l'étoile gagnée » dans la notification d'une tâche finie | P3-b |
| Boutons « Valider » et « Écarter » dans la notification (maquette) | confirmé le 30/11/2026 (Q3, section 13) : le lien ouvre l'aperçu, qui a ces boutons |
| Relances élargies de la maquette (échéance demain, ticket en retard, attente longue) | confirmé le 30/11/2026 (Q4) : seulement `relance_le` |
| Notifications affichées dans le panneau ou la carte | non demandé (brief) |
| Entité `event.kanban_*` (recommandation de HA pour les événements) | non retenu dans ce lot (risque R8) |
| Actions de lecture (`get_tickets`), de modification d'un ticket (`update_ticket`), de prise (« C'est moi ») | non retenues (section 3.3) |
| Heure du travail quotidien réglable | confirmé le 30/11/2026 (Q1) : constante 08:00 |

---

## 3. Choix argumentés

### 3.1 Les quatre actions et leurs schémas

Toutes les actions sont enregistrées une fois, dans `async_setup`, par `services.async_setup_services(hass)` (fonction `@callback`), comme le demande la règle « action-setup » de la grille de qualité. Elles existent donc même sans entrée chargée ; elles le vérifient elles-mêmes et lèvent alors `ServiceValidationError` (`non_charge`). L'intégration n'a qu'une entrée (`single_config_entry`) : aucun champ `config_entry_id`.

Les schémas Python sont **fermés** (clé inconnue refusée) et ne font aucune coercition surprenante. Les sélecteurs de `services.yaml` ne servent qu'à l'interface ; c'est le schéma Python qui valide.

**`kanban_familial.create_ticket`** (`SupportsResponse.OPTIONAL`)

| Champ | Requis | Validation | Sélecteur |
|---|---|---|---|
| `titre` | oui | texte, 1 à 200 caractères, espaces retirés | `text` |
| `projet` | oui | référence (section 3.2) | `select` : `quotidien`, `maison`, `vacances`, `ecole`, `custom_value: true`, `translation_key: projet` |
| `description` | non | texte, 10 000 caractères au plus | `text` (`multiline`) |
| `statut` | non | `a_faire` (défaut) ou `idee` | `select`, `translation_key: statut_creation` |
| `assignes` | non | liste de références de membres (50 au plus) ; une valeur seule est acceptée (`cv.ensure_list`) | `text` (`multiple`) |
| `groupe` | non | référence de groupe | `select` : `parents`, `enfants`, `tout_le_monde`, `custom_value: true`, `translation_key: groupe` |
| `priorite` | non | `basse`, `normale`, `haute` | `select`, `translation_key: priorite` |
| `echeance` | non | date `AAAA-MM-JJ`, objet `date`, ou date et heure (section 3.1.1) ; vide ou nul = aucune | `date` |
| `heure_echeance` | non | `HH:MM` ou `HH:MM:SS`, seulement avec une `echeance` sans heure | `time` |
| `etiquettes` | non | liste de textes (20 au plus, 50 caractères chacun) | `text` (`multiple`) |
| `picto` | non | un émoji ou `mdi:nom` (contrôle du modèle) | `text` |
| `nature` | non | `obligatoire` ou `coup_de_main` | `select`, `translation_key: nature` |

- **Pourquoi seulement `idee` et `a_faire`.** Créer directement en `en_attente` demanderait le motif, et en `fait` remplirait `fait_le` sans que rien n'ait été fait. `move_ticket` le fait ensuite, avec ses contrôles.
- **Réponse** (si l'appelant la demande, `call.return_response`) : `{"ticket_id": "<id>", "statut": "a_faire" | "idee"}`. Le statut dit à l'automatisation si la création a été ramenée en idée par les droits (enfant, écran partagé). Sinon le gestionnaire renvoie `None`, comme le dit la documentation (« Check `call.return_response` and return `None` »).
- Le ticket va **en fin de colonne** et prend la **nature par défaut de son projet** quand elle n'est pas donnée (invariants du gestionnaire, inchangés).

#### 3.1.1 L'échéance, et l'exemple de la conception

L'exemple passe `echeance: "{{ now().date() }}"`. Vérifié dans `helpers/template/__init__.py` (`_parse_result`, `_cached_parse_result`) : le rendu `"2026-11-30"` ne passe pas `_IS_NUMERIC`, et `literal_eval` le refuse (soustraction d'entiers) ; le résultat reste la **chaîne** `"2026-11-30"`. Le validateur `echeance` accepte donc :

| Valeur reçue | Échéance stockée |
|---|---|
| `"AAAA-MM-JJ"` ou objet `date` | `{date, heure: null}` |
| objet `datetime` ou chaîne date-heure (`"2026-11-30 18:30"`, ISO 8601 avec ou sans décalage) | conversion à l'heure locale de HA (`dt_util.as_local` ; une valeur sans fuseau est prise à l'heure de HA), `{date, heure: "HH:MM"}`, secondes tronquées (comme `todo`, CL8 de P2-a) |
| `""` ou `null` | aucune échéance |
| `echeance` sans heure + `heure_echeance` | `{date, heure}` |
| `heure_echeance` sans `echeance`, ou avec une `echeance` qui a déjà une heure | `ServiceValidationError` (`invalide`, champ `heure_echeance`) |
| autre | `ServiceValidationError` (« echeance : date AAAA-MM-JJ, ou date et heure, attendue ») |

**`kanban_familial.move_ticket`** (`SupportsResponse.NONE`)

| Champ | Requis | Validation |
|---|---|---|
| `ticket_id` | oui | identifiant (1 à 64 caractères) |
| `statut` | oui | `idee`, `a_faire`, `en_cours`, `en_attente`, `fait` (sélecteur `select`, `translation_key: statut`) |
| `motif` | avec `en_attente` | texte, 1 à 200 caractères ; **obligatoire** pour `en_attente`, **refusé** pour les autres statuts |
| `relance_le` | non | date `AAAA-MM-JJ` ; seulement avec `en_attente` |

- Le ticket va en fin de sa nouvelle colonne ; `fait_le`, l'attente vidée et la nature à la sortie de « Idées » suivent les invariants du gestionnaire.
- **Même statut, sans motif** : aucune écriture, succès silencieux. Une automatisation peut ainsi « s'assurer » qu'un ticket est en Fait sans erreur ni version de plus.
- **Valider une idée** = `move_ticket` vers `a_faire` par un parent ou le système : c'est exactement ce que fait le glisser-déposer d'un parent, et le gestionnaire applique la nature du projet (P1-d).

**`kanban_familial.assign_ticket`** (`SupportsResponse.NONE`)

| Champ | Requis | Validation |
|---|---|---|
| `ticket_id` | oui | identifiant |
| `assignes` | au moins un des deux | liste de références de membres ; **remplace** la liste ; `[]` retire tout le monde |
| `groupe` | au moins un des deux | référence de groupe ; `""` ou `null` retire le groupe |

`cv.has_at_least_one_key("assignes", "groupe")`. Un changement des assignés ou du groupe efface `pris_par` (invariant de P1-b).

**`kanban_familial.archive_done`** (`SupportsResponse.OPTIONAL`)

| Champ | Requis | Validation |
|---|---|---|
| `jours` | non | entier de 0 à 365 ; défaut : le réglage `archiver_fait_apres_jours` |
| `projet` | non | référence de projet ; sans lui, tous les projets |

- Archive les tickets **faits**, non archivés, dont `fait_le` est plus ancien que `jours` jours (fenêtre glissante, la même que `faitTropAncien` du panneau). `jours: 0` archive tous les faits.
- Le réglage `archiver_fait` (interrupteur) ne s'applique pas : l'action est un geste explicite. Il ne gouverne que le travail quotidien.
- Une seule écriture : `KanbanManager.async_archiver_tickets` (P2-a), donc une publication et une sauvegarde.
- Réponse : `{"nombre": n, "ticket_ids": [...]}`. Aucun ticket : aucune écriture, `nombre: 0`.

### 3.2 Les références : par identifiant ou par nom

Module pur `references.py` : `resoudre_projet(manager, ref)`, `resoudre_groupe(manager, ref)` et `resoudre_membres(manager, refs)`. Règle, la même pour les trois :

1. **Identifiant exact** d'un objet existant (archivé compris) : c'est lui. L'identifiant ne change jamais, même quand on renomme : une automatisation écrite avec un identifiant ne casse pas.
2. Sinon, **nom** : `slugify(ref)` comparé à `slugify(nom)` (`prenom` pour un membre). « École », « ecole » et « ECOLE » désignent le même projet ; « Tout le monde » et `tout_le_monde` le même groupe.
   - On cherche d'abord parmi les objets **actifs**. Un seul : c'est lui. Plusieurs : **ambiguïté**.
   - Aucun actif mais un archivé : c'est lui, et le gestionnaire refuse ensuite avec son message (« le projet … est archivé », « … est archivé ; réactivez-le d'abord »).
3. **Aucun** : erreur.

| Cas | Erreur (`ServiceValidationError`, clé `invalide`) |
|---|---|
| inconnue | « projet : aucun projet ne s'appelle « Jardin ». » |
| ambiguë | « groupe : « Les grands » désigne plusieurs groupes (les_grands, les_grands_2) ; utilisez l'identifiant. » |
| membre ambigu dans une liste | même message, avec la valeur fautive |
| liste avec doublons après résolution | doublons retirés (comme `nettoyer_etiquettes`) |

**Pourquoi l'identifiant d'abord.** Si un parent renomme « Maison » en « Atelier » puis crée un nouveau projet « Maison » (identifiant `maison_2`), une automatisation écrite avec `projet: maison` continue de viser l'ancien projet, celui qu'elle visait. Traiter ce cas en ambiguïté casserait sans prévenir une automatisation qui marchait (CL3).

### 3.3 Pas d'action de plus

Le brief autorise une ou deux actions de plus. Aucune n'est nécessaire :
- **valider une idée** : `move_ticket` vers `a_faire` (3.1) ;
- **écarter une idée** : l'automatisation qui en aurait besoin passe par le panneau ; `archive_done` n'archive que les faits ;
- **prendre un ticket** : `assign_ticket` avec un seul assigné ; « C'est moi » demande un membre qui agit, ce qu'une automatisation n'est pas ;
- **lire** : les entités (`todo`, capteurs, calendrier) et les événements suffisent.

Chaque action de plus est une surface de droits à tenir. On garde les quatre de la conception.

### 3.4 Qui appelle ? Les droits des actions

Vérifié dans le code de HA 2026.11.3 :
- `ServiceRegistry.async_call` (`core.py`) construit `ServiceCall(…, context, return_response)` et appelle le gestionnaire **dans la même tâche** (`_execute_service`) : `call.context` est le contexte de l'appel, sans le détour des entités de P2-a. Aucune variable de contexte n'est nécessaire.
- **Automatisation** : `automation/entity.py` (l. 486-487 et 799-800) crée `Context(parent_id=…)`, **sans `user_id`**, même quand un utilisateur l'a déclenchée (`automation.trigger`).
- **Script lancé par un utilisateur** : le contexte de l'appel est gardé pour chaque étape (`helpers/script.py`, `context=self._context`) : c'est l'utilisateur qui agit.
- **Interface, outils de développement, API REST, jeton longue durée** : contexte de l'utilisateur.
- **Node-RED et modules complémentaires** : compte système du Supervisor (`system_generated`).

L'acteur est `droits.resoudre_acteur_action(manager, ecrans, call.context, user)` de P2-a, sans changement : le contexte n'est jamais nul ici, donc jamais « inconnu ».

| Action | Système (sans utilisateur) | Parent lié, admin non lié | Enfant lié | Écran partagé (tablette) | Lecteur, Supervisor, compte supprimé, membre archivé |
|---|---|---|---|---|---|
| `create_ticket` | oui, statut demandé | oui | `idee`, ou `a_faire` si `enfants_creent_directement` ; champs de `CHAMPS_CREATION_ENFANT` seulement ; nature `obligatoire` | `idee`, `cree_par` nul, champs de `CHAMPS_CREATION_ECRAN` seulement | refus |
| `move_ticket` | oui | oui | ses tickets, entre À faire, En cours, En attente et Fait (`verifier_deplacement`) ; limite d'en-cours (`verifier_limite_en_cours`) | refus : « Depuis un écran partagé, passez par le panneau et choisissez l'enfant. » | refus |
| `assign_ticket` | oui | oui | refus (`verifier_parent(…, "assigner")`) | refus (même message) | refus |
| `archive_done` | oui | oui | refus (`verifier_parent(…, "archiver")`) | refus (même message) | refus |

- **Pas d'`au_nom_de` dans les actions** : la tablette n'agit au nom d'un enfant que dans le panneau, où l'enfant est choisi (comme pour `todo`, CL4 de P2-a).
- **Déroulé d'un gestionnaire d'action**, toujours le même (invariant de P1-b) :
  1. schéma (HA, avant l'appel) ;
  2. entrée chargée (`hass.config_entries.async_loaded_entries(DOMAIN)`), sinon `non_charge` ;
  3. `user = await hass.auth.async_get_user(call.context.user_id)` si `user_id` n'est pas nul : **seule attente** ;
  4. puis, **sans aucune attente** jusqu'à l'appel du gestionnaire : entrée toujours chargée, acteur, références, ticket visé (existe, non archivé), droits, écriture avec `version_attendue=ticket.version` et `origine=acteur.origine(call.context)`.
- Le Supervisor est lecteur (`resoudre_acteur`, cas 1) : décision Q2 du 30/11/2026.

### 3.5 `cree_par` d'un ticket créé par le système

`cree_par` reste **un identifiant de membre ou nul**. On n'y met pas de valeur réservée comme « systeme » : le panneau cherche ce membre (`etat.membres.get(cree_par)`), et `_ids_membres_pris` le réserverait comme identifiant de membre.

On ajoute au ticket un champ géré par l'intégration, **`cree_par_systeme: bool`** (défaut `false`), mis à `true` par `verifier_creation` quand l'acteur est le système. Il vaut pour toutes les créations sans utilisateur : action `create_ticket`, `todo.add_item` d'une automatisation (P2-a), et plus tard les cartes de la récurrence (P3-a). Le panneau affiche « Créé par une automatisation » dans l'aperçu et la fiche. Un client ne peut pas l'envoyer : il n'est dans aucun schéma WebSocket ni d'action.

### 3.6 Les erreurs renvoyées par les actions

Même table que les entités (P2-a, 5.3), par `erreurs_actions.vers_erreur_ha` :

| Erreur | Erreur HA | Clé |
|---|---|---|
| `NonAutorise` | `ServiceValidationError` | `non_autorise` |
| `ErreurValidation` (dont références, échéance) | `ServiceValidationError` | `invalide` |
| `ElementIntrouvable` (ticket inconnu) | `ServiceValidationError` | `element_introuvable` |
| `ConflitEtat` (ticket archivé…), `ConflitReference`, `ConflitVersion`, `LimiteEnCours` | `HomeAssistantError` | `conflit` |
| entrée non chargée | **`ServiceValidationError`** | `non_charge` |

Pour les actions, `non_charge` devient une `ServiceValidationError` (règle « action-setup » : l'action dit pourquoi elle ne peut pas s'exécuter) ; `erreurs_actions.non_charge(validation=True)`. Les entités gardent `HomeAssistantError`. Une erreur levée n'est pas journalisée avant (règle « action-exceptions »).

### 3.7 Les événements bus

**Liste retenue** (constantes dans `const.py`) :

| Événement | Quand | Données propres, en plus des données communes |
|---|---|---|
| `kanban_familial_ticket_created` | un ticket est créé (`Action.CREE`) | `cree_par`, `cree_par_systeme` |
| `kanban_familial_ticket_moved` | son **statut** change (`avant.statut != objet.statut`) | `ancien_statut` (le nouveau est `statut`) |
| `kanban_familial_ticket_assigned` | ses **assignés** (comme ensemble) ou son **groupe** changent, prise et rendu compris | `anciens_assignes`, `ancien_groupe`, `pris_par` |
| `kanban_familial_ticket_archived` | il est archivé (`Action.ARCHIVE`) : à la main, par `todo`, par `archive_done` ou par le travail quotidien | — |
| `kanban_familial_ticket_reminder` | le travail quotidien le relance (`attente.relance_faite` passe de faux à vrai) | `motif`, `relance_le` |

**Données communes** (petites, sérialisables en JSON) :

```python
{
    "ticket_id": "…",
    "titre": "Étendre le linge",
    "projet": "quotidien",          # identifiant
    "statut": "a_faire",
    "assignes": ["enfant_1"],       # identifiants
    "groupe": "enfants",            # ou None
    "acteur": {                     # None si l'écriture n'a pas d'origine (interne)
        "membre_id": "parent_a",    # ou None
        "profil": "parent",         # parent, enfant, ecran, inconnu
        "systeme": False,
        "ecran_partage": False,
    },
}
```

Ni description, ni étiquettes, ni l'identifiant du compte HA (il est dans le contexte de l'événement). Un ticket désarchivé, supprimé ou seulement réordonné n'émet rien ; les autres collections (membres, projets, réglages, écrans, règles) non plus.

**Règles :**
- **Un événement par changement observé.** Une création n'émet que `created` (ses assignés et son groupe sont dans les données). Une modification peut émettre `moved` **puis** `assigned`, dans cet ordre, si les deux changent (fiche d'un parent). Les événements suivent l'ordre des changements de la publication.
- **Contexte** : `hass.bus.async_fire(type, données, context=origine.contexte)`. Le journal (logbook) attribue ainsi l'événement à l'utilisateur ou à l'automatisation. Sans contexte, HA en crée un.
- **Où** : un écouteur `Diffusion` (`diffusion.py`), enregistré par `manager.ecouter` dans `async_setup_entry` **juste après** le relais des entités. Les écouteurs sont appelés dans l'ordre d'enregistrement (`_publier`) : les états des entités sont donc écrits **avant** l'événement, et une automatisation qui lit `sensor.kanban_…` en réagissant voit la valeur à jour. Le calcul des événements est une fonction pure (`evenements.evenements_de(publication)`).
- Comme le relais, la diffusion ne fait rien quand l'entrée n'est ni `LOADED` ni `SETUP_IN_PROGRESS`.
- Le nom d'un événement fait 31 caractères au plus, sous la limite de `_verify_event_type_length_or_raise`.
- **`Origine`** gagne `profil: str | None` et `systeme: bool` (remplis par `Acteur.origine`). `Origine.as_dict()`, publié au panneau, ne change pas.

### 3.8 Le travail quotidien

**Quand.** Une fois par jour à **08:00, heure locale de HA** (`async_track_time_change(hass, …, hour=8, minute=0, second=0)`, constante `HEURE_TRAVAIL`), plus un **rattrapage** quand HA a fini de démarrer (`helpers.start.async_at_started`), et au rechargement de l'entrée :
- l'archivage tourne toujours au rattrapage ;
- la relance seulement s'il est déjà 08:00 passées. Un redémarrage nocturne (mise à jour de HA OS) n'envoie donc pas de notification à 3 h.
- **Pourquoi 08:00.** La relance envoie une notification : il faut une heure de journée. L'archivage, lui, peut tourner à n'importe quelle heure, et le panneau masque déjà les faits trop anciens. Une seule heure simplifie (Q1).

Les deux minuteries sont retirées au déchargement (`entry.async_on_unload`). Le travail agit avec l'origine du système (`acteur_systeme().origine(Context())`), un contexte neuf par passage.

**Archivage automatique.** Si `reglages.archiver_fait` est vrai : tickets en `fait`, non archivés, avec `fait_le` plus ancien que `archiver_fait_apres_jours` jours (fenêtre glissante, comme le panneau). Un seul appel `async_archiver_tickets` (une publication). Un ticket fait sans `fait_le` (fichier modifié à la main) n'est pas archivé (CL10). Cela termine l'écart E2 de P2-a : les listes `todo` perdent leurs faits au plus 24 h après que le panneau les a masqués.

**Relance.** Tickets en `en_attente`, non archivés, avec `attente.relance_le` **inférieure ou égale** à aujourd'hui (date locale) et `attente.relance_faite` faux. Une méthode du gestionnaire, `async_relancer_tickets(ids, *, origine)`, les traite en une publication :
- le ticket **reste en « En attente »**, avec son motif : la raison d'attendre (« Plombier le 4 décembre ») est souvent encore vraie, et la perdre serait irréversible (le gestionnaire vide l'attente quand on quitte la colonne) ;
- il passe **en tête de la colonne** (`ordre` = plus petit ordre de la colonne moins 1 ; plusieurs le même jour : par `relance_le` puis ordre actuel) ;
- `attente.relance_faite` passe à vrai, version + 1 ;
- la publication déclenche l'événement `_reminder` et la notification de relance (3.10).

`relance_faite` est **géré par l'intégration**, comme `pris_par` : un client ne l'envoie pas ; il est gardé tant que `relance_le` ne change pas, et remis à faux quand un parent change la date. Le panneau affiche la relance échue en évidence (« à relancer », 3.14). C'est réversible : un parent déplace le ticket ou change la date.

**Pourquoi « ≤ aujourd'hui » et un drapeau.** Si HA est arrêté le jour de la relance, le ticket est relancé au passage suivant, une seule fois. Le drapeau rend le rattrapage idempotent : un rechargement à 10:00 ne renvoie rien.

### 3.9 Les destinataires : retrouver les téléphones d'un parent

Vérifié dans le code de HA 2026.11.3 :
- `mobile_app` crée **toujours** un service hérité par appareil qui accepte les notifications : `notify.<slugify("mobile_app_" + device_name)>` (`components/notify/legacy.py`, `async_register_services`, l. 280 ; `components/mobile_app/notify.py`, `push_registrations`, avec `entry.data["device_name"]`). Ce service accepte `data` (lien, `tag`, `group`).
- `mobile_app` crée aussi une **entité** `notify` (`MobileAppNotifyEntity`), mais elle ne gère que `message` et `title` (`NotifyEntityFeature.TITLE`) : **pas de lien**. Elle ne sert que de repli.
- À l'enregistrement de l'app, le `device_tracker` du téléphone est ajouté à la `person` de l'utilisateur qui l'enregistre (`components/mobile_app/config_flow.py`, `person.async_add_user_device_tracker`). La `person` expose ses trackers dans l'attribut d'état `device_trackers` (`components/person/entity.py`, l. 260).
- L'entrée de configuration `mobile_app` garde l'utilisateur qui a enregistré l'app (`entry.data["user_id"]`).

**Résolution, pour un membre parent actif** (`notifications.cibles(hass, membre)`), sans importer `mobile_app` ni `person` :

1. **Par la personne** (si `membre.person`) : `hass.states.get(person).attributes["device_trackers"]` → pour chaque tracker, l'entrée du registre des entités ; on garde celles dont `platform == "mobile_app"` → leur entrée de configuration (`config_entry_id`, ou à défaut l'entrée `mobile_app` dont `data["device_id"]` vaut le `unique_id`).
2. **Par le compte** (si `membre.utilisateur_id`) : les entrées `mobile_app` dont `data["user_id"]` vaut ce compte.
3. Union des deux, sans doublon. Pour chaque entrée : le service `notify.mobile_app_<slug du device_name>` **s'il existe** (`hass.services.has_service`) **et si aucune autre entrée `mobile_app` n'a le même slug** (CL11, correction de la relecture) ; sinon, l'entité `notify` de cette entrée (registre : domaine `notify`, plateforme `mobile_app`, même `config_entry_id`), appelée par `notify.send_message`, **sans lien** ; sinon rien.

**Pourquoi l'union.** La personne est le choix explicite de la famille, et c'est ce que dit le brief. Le compte couvre un parent lié à un compte HA sans `person` renseignée dans sa fiche, et un téléphone dont le tracker aurait été retiré de la personne. Les deux désignent le même adulte. La tablette n'est jamais destinataire : son compte n'est lié à aucun membre (P1-d).

La résolution est recalculée **à chaque envoi** (aucun cache) : un téléphone ajouté ou renommé est pris en compte tout de suite.

### 3.10 Quand notifier, et qui

Quatre types (`TypeNotification` : `assignation`, `fait_enfant`, `idee`, `relance`), calculés par une fonction pure à partir de chaque publication (`notifications.envois_de(manager, publication)`), puis envoyés par la diffusion (3.7), après les événements.

| Type | Déclencheur (dans une publication) | Destinataires |
|---|---|---|
| `assignation` | un ticket **ouvert** (`a_faire`, `en_cours`, `en_attente`) créé ou modifié, dont un **parent** entre dans les assignés ; ou dont le **groupe** vient d'être posé ou changé alors qu'il n'a **aucun assigné** (« ou un ticket de mon groupe », maquette) | les parents ajoutés ; pour un groupe, ses parents (membres calculés) |
| `fait_enfant` | un ticket passe en `fait` (`avant.statut != fait`) et **au moins un enfant** est assigné | tous les parents |
| `idee` | un ticket est **créé** en `idee` par un acteur qui n'est pas un parent (`origine.profil` : `enfant`, `ecran` ou `inconnu`) | tous les parents |
| `relance` | `attente.relance_faite` passe à vrai (travail quotidien) | les parents assignés au ticket ; s'il n'en a aucun, tous les parents |

**Filtres appliqués à chaque destinataire, dans cet ordre :**
1. membre **actif** (non archivé) et de rôle **parent** ;
2. **pas l'auteur** : on écarte le membre dont l'identifiant vaut `origine.membre_id`, ou dont le compte vaut `origine.utilisateur_id` ;
3. réglage **famille** du type activé (`reglages.notifier_<type>`) ;
4. type absent de ses **préférences** (`membre.notifications_coupees`) ;
5. au moins une cible (3.9) ; sinon rien, sans erreur.

Un même parent reçoit **au plus une** notification par ticket et par publication : les quatre types s'excluent (un ticket ouvert, fait ou créé en idée).

**Exemples.** Parent A s'assigne un ticket : rien. Parent B l'assigne à Parent A : Parent A est prévenu. Une automatisation assigne Parent A : il est prévenu (l'acteur est le système). Enfant 1 coche « Ranger la chambre » sur la tablette : Parent A et Parent B reçoivent « Enfant 1 a fini « Ranger la chambre » ». Parent A passe ce ticket en Fait à la place d'Enfant 1 : seul Parent B est prévenu. « Étendre le linge » pour le groupe Enfants : aucun parent n'est prévenu.

**Réglages** (Store 1.5, section 4) :
- **Famille** : quatre booléens dans les réglages, `notifier_assignation`, `notifier_fait_enfant`, `notifier_idee`, `notifier_relance`, **tous vrais par défaut** (la maquette les montre cochés).
- **Par parent** : `notifications_coupees`, la liste des types qu'**il** ne veut pas recevoir (vide par défaut). Une liste d'exclusions, plutôt que d'inclusions : un type ajouté plus tard arrive activé pour chacun, et une version plus ancienne ignore une valeur qu'elle ne connaît pas (lecture tolérante, section 4). C'est simple : une case par parent et par type, dans la même carte.
- Tout parent règle les deux, pour lui comme pour l'autre : la gestion des membres et des réglages est commune aux parents (décision Q1 du 28/11/2026).

### 3.11 Le contenu et le lien

Français, court, titre et message. Le titre d'un ticket est coupé à 80 caractères (« … »).

| Type | Titre | Message |
|---|---|---|
| `assignation`, direct | « Kanban · Nouvelle tâche » | « Parent B vous confie « Réparer le vélo » (Maison). » ; acteur système : « Une automatisation vous confie … » ; acteur sans membre (admin non lié) : « Nouvelle tâche pour vous : … » |
| `assignation`, groupe | « Kanban · Tâche à prendre » | « « Payer la cantine » (Maison) attend quelqu'un du groupe Parents. » |
| `fait_enfant` | « Kanban · Tâche finie » | « Enfant 1 a fini « Ranger la chambre ». » ; deux enfants : « Enfant 1 et Enfant 2 ont fini … » |
| `idee` | « Kanban · Idée à valider » | « Enfant 1 propose « Aller au parc ». » ; sans enfant connu (tablette sans enfant choisi, Assist) : « Nouvelle idée à valider : « Aller au parc ». » |
| `relance` | « Kanban · Relance » | « « Appeler le plombier » est à relancer (Plombier le 4 décembre). » |

**Appel** (cible héritée) :

```python
await hass.services.async_call(
    "notify", "mobile_app_telephone_a",
    {
        "title": titre,
        "message": message,
        "data": {
            "url": "/kanban-familial/ticket/<id>",          # iOS
            "clickAction": "/kanban-familial/ticket/<id>",  # Android
            "tag": "kanban_familial_<type>_<id>",
            "group": "kanban_familial",
        },
    },
    blocking=True,
    context=origine.contexte,
)
```

- `url` (iOS) et `clickAction` (Android) acceptent une **URL relative** à l'instance, ouverte dans l'app (documentation Companion, « Opening a URL »). `tag` remplace une notification précédente du même type sur le même ticket ; `group` les regroupe. Sur Android, un `tag` n'est jamais réutilisé dans un autre `group` : ici, un seul groupe.
- Repli par l'entité (3.9) : `notify.send_message` avec `entity_id`, `title` et `message`, sans `data`.
- **Envoi en tâche de fond** de l'entrée (`entry.async_create_background_task`), une tâche par publication. Chaque cible est appelée à part ; une erreur (`HomeAssistantError`, `ServiceNotFound`, délai) est **journalisée en avertissement** (« Kanban familial : notification à notify.mobile_app_… impossible : … ») et n'empêche ni les autres cibles, ni l'écriture, ni la réponse à la commande qui a déclenché l'envoi.

### 3.12 Le lien ouvre le panneau sur le ticket

URL : **`/kanban-familial/ticket/<id>`** (`URL_PANNEAU` + `/ticket/` + identifiant). Le panneau reçoit `route` de HA : « `prefix` is the URL of the panel, and `path` the rest of the URL. Use it for pages inside your panel » (documentation des panneaux). Un chemin est donc la voie documentée ; un paramètre `?ticket=` ne l'est pas pour un panneau.

Comportement du panneau :
- `route.path` de la forme `/ticket/<id>` : dès que l'instantané est chargé, il ouvre l'**aperçu** du ticket (`_apercu`). L'aperçu a déjà, selon les droits, « Valider », « Écarter », « Je m'en occupe » et « Déplacer vers ».
- Ticket absent (archivé, supprimé) : un toast « Ce ticket n'est plus sur le tableau. ».
- Puis l'URL revient à `/kanban-familial` (`history.replaceState` et l'événement `location-changed` avec `replace: true`), pour qu'un rechargement ou un retour ne rouvre pas l'aperçu. Le même chemin n'est traité qu'une fois.

### 3.13 L'API WebSocket

**28 commandes** (26 de P2-a, plus deux). Le **protocole reste 1** : tout est additif.

| Commande | Changement | Droits |
|---|---|---|
| `reglages/modifier` | quatre booléens de plus : `notifier_assignation`, `notifier_fait_enfant`, `notifier_idee`, `notifier_relance` | parent (inchangé) |
| `membre/creer`, `membre/modifier` | `notifications_coupees` : liste de types (`assignation`, `fait_enfant`, `idee`, `relance`), 4 au plus, sans doublon ; ajouté aux champs de « au moins un » de `membre/modifier`. Accepté pour un enfant (sans effet, gardé s'il devient parent) | parent (inchangé) |
| **`notifications/destinataires`** (nouvelle, lecture) | réponse `{"destinataires": [{"membre_id", "cibles": [{"service": "notify.mobile_app_telephone_a", "lien": true}], "notifications_coupees": [...]}]}` pour chaque parent actif ; `lien: false` pour une cible de repli (`notify.send_message`) | parent (`verifier_administration`) : les noms d'appareils ne sont pas pour les enfants ni l'écran |
| **`notifications/tester`** (nouvelle) | `{membre_id}` : envoie « Kanban · Test » / « Les notifications du Kanban arrivent bien sur ce téléphone. » à ce parent, sans lien, avec `tag: kanban_familial_test` ; réponse `{"envoyees": [...], "erreurs": [{"service", "message"}]}`. Membre inconnu : `not_found` ; enfant ou archivé : `invalid_format` (`champs: ["membre_id"]`) | parent ; contrôlé avant **et** après l'attente des envois (comme `utilisateurs`) |
| `tableau`, `subscribe` | les tickets portent `cree_par_systeme` et `attente.relance_faite` ; les membres `notifications_coupees` ; les réglages les quatre `notifier_*` | lecture (inchangé) |

`notifications/tester` ne modifie aucune donnée : il n'y a pas d'invariant de concurrence à tenir, il attend les envois et renvoie leurs erreurs. Le panneau n'utilise pas sa réponse pour l'état.

### 3.14 Les Paramètres et le panneau

- **Carte « Notifications aux parents »** (nouveau `kf-param-notifications.ts`, dans la colonne de « Options », comme la maquette, avec « sur l'app Companion » à droite du titre) :
  - **Pour toute la famille** : quatre interrupteurs (`role="switch"`), même composant que les options :
    - « Un ticket confié à un parent » (aide : « Ou un ticket de son groupe, s'il n'est encore à personne. ») ;
    - « Un enfant a fini une tâche » (aide : « Les parents sont prévenus, sauf celui qui l'a passée en Fait. ») ;
    - « Une idée attend d'être validée » (aide : « Le lien ouvre l'idée : la valider ou l'écarter. ») ;
    - « Relance d'un ticket en attente » (aide : « Le jour de sa date de relance, à 8 h. ») ;
  - **Pour chaque parent actif** : son prénom, ses téléphones (« 2 téléphones » avec leurs services en infobulle ; « Aucun téléphone trouvé : renseignez sa personne (person.*) dans sa fiche, ou liez son compte, puis installez l'app Companion. »), quatre cases (`role="checkbox"`) cochées sauf les types de `notifications_coupees`, désactivées si le type est coupé pour la famille (« coupé pour toute la famille ») ; un bouton « Envoyer un test » (désactivé sans téléphone), qui affiche le résultat dans la ligne.
  - Les valeurs affichées viennent de l'état (événements), jamais des réponses ; `notifications/destinataires` est lu à l'ouverture des Paramètres, comme `utilisateurs`, et relu après un test.
- **Liste des membres** (`kf-param-membres.ts`) : sous un parent, « Notifications : 2 téléphones » ou « Notifications : aucun téléphone », comme la maquette (« Notifications : app Companion »).
- **Lien profond** (3.12) dans `kanban-familial-panel.ts`.
- **Aperçu et fiche** : « Créé par une automatisation » quand `cree_par_systeme` est vrai.
- **Carte et aperçu** : un ticket en attente dont la relance est échue (`relance_faite`, ou `relance_le` ≤ aujourd'hui) affiche « à relancer depuis le 4 déc. » en évidence (classe `relance-echue`, couleur d'avertissement du thème) au lieu de « relance le 4 déc. ».
- **Rien d'autre** : le panneau n'affiche pas les notifications (brief).

---

## 4. Modèle et migration (Store 1.5)

### 4.1 `const.py`

```python
# 1.5 (lot P2-b) : cree_par_systeme des tickets, relance_faite de l'attente,
# notifications_coupees des membres, réglages notifier_*.
STORAGE_MINOR_VERSION = 5

class TypeNotification(StrEnum):
    ASSIGNATION = "assignation"
    FAIT_ENFANT = "fait_enfant"
    IDEE = "idee"
    RELANCE = "relance"

REGLAGES_PAR_DEFAUT = {..., "notifier_assignation": True, "notifier_fait_enfant": True,
                       "notifier_idee": True, "notifier_relance": True}

EVENEMENT_CREE: Final = f"{DOMAIN}_ticket_created"
EVENEMENT_DEPLACE: Final = f"{DOMAIN}_ticket_moved"
EVENEMENT_ASSIGNE: Final = f"{DOMAIN}_ticket_assigned"
EVENEMENT_ARCHIVE: Final = f"{DOMAIN}_ticket_archived"
EVENEMENT_RELANCE: Final = f"{DOMAIN}_ticket_reminder"

SERVICE_CREER: Final = "create_ticket"      # et move_ticket, assign_ticket, archive_done
HEURE_TRAVAIL: Final = time(8, 0)
TITRE_NOTIFICATION_MAX: Final = 80
GROUPE_NOTIFICATIONS: Final = "kanban_familial"
```

### 4.2 `models.py`

| Classe | Champ | Type et défaut | Lecture |
|---|---|---|---|
| `Ticket` | `cree_par_systeme` | `bool = False` | `_booleen(d.get("cree_par_systeme", False))` |
| `Attente` | `relance_faite` | `bool = False` | `_booleen(d.get("relance_faite", False))` ; `as_dict` l'écrit |
| `Membre` | `notifications_coupees` | `tuple[str, ...] = ()` | liste de textes obligatoire (sinon `ErreurValidation`) ; valeurs **inconnues ignorées** à la lecture (une version plus récente peut en ajouter), doublons retirés ; figée en tuple |
| `Reglages` | `notifier_assignation`, `notifier_fait_enfant`, `notifier_idee`, `notifier_relance` | `bool = True` | `_booleen` |

### 4.3 Migration 1.4 → 1.5 (`storage.py`)

```python
def _migrer_1_5(donnees):
    """1.4 -> 1.5 (idempotente)."""
    tickets : setdefault("cree_par_systeme", False) ; si attente est un dict : setdefault("relance_faite", False)
    membres : setdefault("notifications_coupees", [])
    reglages (dict) : setdefault de chaque notifier_* à True
MIGRATIONS = {..., (1, 5): _migrer_1_5}
```

Tous les champs sont facultatifs, avec une valeur par défaut : le contrat de mineure est tenu.

**Retour arrière vers 0.5.0 (Store 1.4)** : 1.4 relit le fichier 1.5 tel quel (`from_dict` ignore les clés inconnues, `Reglages.from_dict` aussi) et perd ces champs à la prochaine écriture. Au retour en 1.5 : les réglages et préférences de notification reviennent à « tout activé », `cree_par_systeme` à faux, et `relance_faite` à faux, d'où **au plus une relance en double** pour un ticket déjà relancé (R6).

### 4.4 Gestionnaire (`manager.py`)

| Changement | Détail |
|---|---|
| `_CHAMPS_CREATION_TICKET` | + `cree_par_systeme` (posé par `verifier_creation`, jamais par un client) |
| `_CHAMPS_MEMBRE` | + `notifications_coupees` |
| `_async_ecrire_ticket` | quand `attente` est dans les changements : `relance_faite` reprend la valeur actuelle si `relance_le` ne change pas, sinon faux (3.8) |
| **nouvelle** `async_relancer_tickets(ticket_ids, *, origine) -> list[Ticket]` | contrôle tout d'abord (existe, non archivé, en attente, `relance_faite` faux), puis une publication (`MODIFIE` par ticket) et une sauvegarde ; ordre en tête de colonne |
| `async_archiver_tickets` | inchangé (réutilisé par `archive_done` et le travail quotidien) |

### 4.5 Droits (`droits.py`) et origine (`changements.py`)

| Changement | Détail |
|---|---|
| `verifier_creation` | acteur système : `resultat["cree_par_systeme"] = True` |
| `refuser_ecran_hors_panneau(acteur)` | écran partagé : `NonAutorise(MSG_ECRAN_TODO)`, appelée par `move_ticket`, `assign_ticket` et `archive_done` avant les autres contrôles |
| `Acteur.origine` | remplit `profil` et `systeme` |
| `Origine` | + `profil: str \| None = None`, `systeme: bool = False` ; `as_dict` inchangé |

### 4.6 Projections pures (`projections.py`)

- `tickets_a_archiver(manager, maintenant, jours, projet_id=None) -> list[Ticket]` (action et travail) ;
- `tickets_a_relancer(manager, aujourd_hui) -> list[Ticket]`, dans l'ordre de traitement.

---

## 5. Critères d'acceptation

**Actions**

- **CA1 : enregistrement.**
  - Les quatre actions existent dès le chargement de l'intégration (`async_setup`, `services.py`), même sans entrée chargée. Sans entrée chargée, chacune lève `ServiceValidationError` (`non_charge`), sans rien écrire.
  - `services.yaml` décrit chaque champ avec son sélecteur. Les traductions FR et EN ont le nom et la description de chaque action et de chaque champ, et les options des sélecteurs (`selector.projet`, `groupe`, `statut`, `statut_creation`, `priorite`, `nature`). `icons.json` a l'icône de chaque action. `hassfest` reste vert.
  - `create_ticket` et `archive_done` déclarent `SupportsResponse.OPTIONAL` ; `move_ticket` et `assign_ticket`, aucune réponse.
- **CA2 : `create_ticket`.** Crée le ticket avec les champs donnés, en `a_faire` par défaut (ou `idee` sur demande), en fin de colonne, avec la nature du projet sans `nature`. Avec `return_response`, renvoie `{ticket_id, statut}` ; sans, rien. Titre vide ou de plus de 200 caractères, statut autre que `idee` ou `a_faire`, clé inconnue : refusés, sans création.
- **CA3 : échéance.** `"AAAA-MM-JJ"`, une `date`, une date-heure avec ou sans fuseau (ramenée à l'heure de HA, minutes), `heure_echeance` avec une date seule, `""` ou nul : comme la table de 3.1.1. Une valeur mal formée, ou `heure_echeance` sans date ou avec une date-heure : `ServiceValidationError` (`invalide`).
- **CA4 : références.** Projet, membre et groupe se désignent par identifiant ou par nom, sans tenir compte de la casse ni des accents. L'identifiant l'emporte. Un nom partagé par plusieurs objets actifs donne une erreur qui les cite ; une référence inconnue, une erreur qui la cite ; un objet archivé, le refus du gestionnaire.
- **CA5 : `move_ticket`.** Change le statut (fin de colonne, `fait_le`, attente vidée en sortant d'« En attente », nature du projet en sortant d'« Idées »). Le motif est obligatoire pour `en_attente` et refusé sinon ; `relance_le` seulement avec `en_attente`. Même statut sans motif : aucune écriture. Ticket inconnu : `element_introuvable` ; archivé : `conflit`.
- **CA6 : `assign_ticket`.** Remplace les assignés et/ou le groupe (`[]` et `""` retirent), efface `pris_par`, en une écriture. Sans `assignes` ni `groupe` : refus de schéma.
- **CA7 : `archive_done`.** Archive en une publication les faits plus anciens que `jours` (défaut : le réglage), d'un projet ou de tous, que l'archivage automatique soit activé ou non ; renvoie `{nombre, ticket_ids}`. `jours: 0` archive tous les faits ; sans fait à archiver, rien n'est écrit.
- **CA8 : droits des actions.** La table de 3.4 est respectée, profil par profil : système (contexte sans utilisateur) comme un parent ; parent lié et admin non lié ; enfant lié (création en idée, ou à faire avec l'option ; déplacement de ses tickets seulement, limite d'en-cours ; assignation et archivage refusés) ; écran partagé (idée seulement ; le reste refusé avec « passez par le panneau ») ; lecteur, Supervisor, compte supprimé, compte lié à un membre archivé : tout refusé. Après un refus, rien n'a changé (versions, fichier, publications).
- **CA9 : auteur système.** Une création sans utilisateur a `cree_par` nul et `cree_par_systeme` vrai, par l'action comme par `todo.add_item` ; avec un utilisateur, `cree_par_systeme` est faux. Un client ne peut pas l'envoyer (schémas fermés). Le panneau affiche « Créé par une automatisation ».
- **CA10 : « Kanban – étendre le linge ».** L'automatisation de la conception, copiée telle quelle (déclencheur d'état sur `sensor.lave_linge_etat` à `termine`, action `create_ticket` avec `titre`, `projet: quotidien`, `groupe: enfants`, `echeance: "{{ now().date() }}"`), crée au passage du capteur un ticket « Étendre le linge » en `a_faire` dans Quotidien, pour le groupe Enfants, échéance à la date locale du jour sans heure, `cree_par_systeme` vrai ; l'événement `kanban_familial_ticket_created` est émis avec l'acteur système, et aucun parent n'est notifié.

**Événements**

- **CA11 : contenu.** Les cinq événements de 3.7 sont émis avec les données communes et leurs données propres, sans description ni compte HA, avec le contexte de l'écriture.
- **CA12 : un événement par changement, dans l'ordre.** Création : `created` seul. Modification du statut et des assignés : `moved` puis `assigned`. Réordonnancement dans une colonne, désarchivage, suppression, changement d'un membre, d'un projet ou des réglages : aucun. Archivage de N tickets en une écriture : N `archived`. Prise et rendu : `assigned` avec `pris_par`. Les entités sont à jour quand l'événement est émis. Entrée en déchargement : aucun événement.

**Travail quotidien**

- **CA13 : horaire.** Le travail tourne chaque jour à 08:00 heure locale, et au démarrage : archivage toujours, relance seulement après 08:00. Il s'arrête au déchargement (aucune minuterie restante) et reprend au rechargement.
- **CA14 : archivage automatique.** Avec `archiver_fait` vrai, les faits plus anciens que le réglage sont archivés en une publication, avec l'origine système ; avec `archiver_fait` faux, rien. Un fait plus récent, ou sans `fait_le`, reste.
- **CA15 : relance.** Un ticket en attente dont `relance_le` est aujourd'hui ou passée est relancé une fois : il reste en attente avec son motif, passe en tête de la colonne, `relance_faite` devient vrai, et `_reminder` est émis. Un second passage le même jour, ou un rechargement, ne le relance pas. Un ticket dont la relance tombait un jour où HA était arrêté est relancé au passage suivant. Changer `relance_le` remet `relance_faite` à faux ; modifier un autre champ, ou renvoyer la même date, le garde.

**Notifications**

- **CA16 : destinataires.** Les cibles d'un parent viennent des trackers `mobile_app` de sa `person` et des apps enregistrées par son compte, sans doublon : `notify.mobile_app_<slug>` s'il existe et qu'aucune autre app n'a le même slug, sinon `notify.send_message` sur l'entité `notify` de l'app (sans lien), sinon rien. Un enfant, un membre archivé, la tablette et un compte non lié ne reçoivent jamais rien.
- **CA17 : déclencheurs.** Les quatre règles de 3.10 : assignation directe d'un parent et ticket de groupe sans assigné ; ticket avec un enfant assigné passé en Fait ; idée créée par un non-parent ; relance. Rien pour une idée d'un parent ou du système, un ticket confié à un enfant seul, un ticket fait ou en idée assigné à un parent, un archivage (à la main, par `archive_done` ou par le travail quotidien).
- **CA18 : jamais à l'auteur.** Le parent qui fait l'action n'est pas notifié (par son membre ou par son compte), y compris quand il s'assigne, prend un ticket de son groupe ou passe en Fait le ticket d'un enfant.
- **CA19 : réglages.** Un type coupé pour la famille n'est envoyé à personne ; un type dans `notifications_coupees` d'un parent ne lui est pas envoyé, l'autre parent le reçoit. Valeurs par défaut : tout activé.
- **CA20 : contenu et envoi.** Titre et message en français selon 3.11 (titre du ticket coupé à 80 caractères) ; `data` avec `url` et `clickAction` vers `/kanban-familial/ticket/<id>`, `tag` et `group`. L'envoi ne bloque ni l'écriture ni la réponse ; un service en échec est journalisé en avertissement et n'empêche pas les autres.
- **CA21 : commandes de notification.** `notifications/destinataires` liste chaque parent actif avec ses cibles et ses préférences ; `notifications/tester` envoie le message de test au parent visé et renvoie les envois et les erreurs. Les deux sont réservées aux parents (enfant, écran, lecteur, Supervisor : `unauthorized`).

**Stockage et API**

- **CA22 : Store 1.5.** Un fichier 1.4 passe en 1.5 avec les valeurs par défaut de 4.3 ; l'étape est idempotente ; un fichier 1.1 passe en 1.5 par toutes les étapes ; une mineure 1.6 est acceptée ; le premier démarrage écrit en 1.5. Une valeur inconnue dans `notifications_coupees` est ignorée à la lecture.
- **CA23 : WebSocket.** 28 commandes ; `reglages/modifier` accepte les quatre `notifier_*` (booléens) ; `membre/creer` et `membre/modifier` acceptent `notifications_coupees` (types connus, sans doublon, 4 au plus) ; schémas fermés ; protocole 1. Le panneau et les entités ignorent les champs nouveaux qu'ils n'utilisent pas.

**Panneau**

- **CA24 : Paramètres.** La carte « Notifications aux parents » montre les quatre réglages de la famille et, pour chaque parent actif, ses téléphones, ses quatre cases (désactivées quand le type est coupé pour la famille) et « Envoyer un test ». Chaque changement envoie sa commande ; la valeur affichée vient de l'événement. La liste des membres montre le nombre de téléphones d'un parent.
- **CA25 : lien vers un ticket.** `/kanban-familial/ticket/<id>` ouvre l'aperçu du ticket une fois le tableau chargé, puis l'URL revient à `/kanban-familial` ; un ticket absent affiche « Ce ticket n'est plus sur le tableau. ».
- **CA26 : relance et auteur.** Une carte en attente à relancer l'affiche en évidence ; l'aperçu et la fiche affichent « Créé par une automatisation » quand c'est le cas.
- **CA27 : démonstration et captures** (section 9). Bundle reconstruit, identique sous Linux ; `package.json` et manifeste en 0.6.0.

---

## 6. Plan technique

### 6.1 Ordre de réalisation

| # | Étape | Fichiers |
|---|---|---|
| 1 | Constantes : `STORAGE_MINOR_VERSION = 5`, `TypeNotification`, réglages `notifier_*`, noms d'événements et d'actions, `HEURE_TRAVAIL` | `const.py` |
| 2 | Modèle : `Ticket.cree_par_systeme`, `Attente.relance_faite`, `Membre.notifications_coupees` (lecture tolérante), `Reglages.notifier_*` | `models.py` |
| 3 | Migration 1.5 ; tests de stockage adaptés (mineure 5, « 1.6 acceptée ») | `storage.py` |
| 4 | `Origine.profil` et `systeme` ; `Acteur.origine` ; `verifier_creation` (système) ; `refuser_ecran_hors_panneau` | `changements.py`, `droits.py` |
| 5 | Gestionnaire : champs, `relance_faite` dans `_async_ecrire_ticket`, `async_relancer_tickets` | `manager.py` |
| 6 | Projections pures : `tickets_a_archiver`, `tickets_a_relancer` | `projections.py` |
| 7 | Références pures et leurs tests | `references.py` (nouveau) |
| 8 | Événements purs : `evenements_de(publication) -> list[tuple[str, dict]]` | `evenements.py` (nouveau) |
| 9 | Notifications : `envois_de(manager, publication) -> list[Envoi]` (pur : type, destinataires, titre, message, ticket) ; `cibles(hass, membre) -> list[Cible]` ; `async_envoyer(hass, envois, contexte)` ; `async_tester(hass, membre)` | `notifications.py` (nouveau) |
| 10 | Écouteur `Diffusion` : événements puis notifications ; état de l'entrée | `diffusion.py` (nouveau) |
| 11 | `TravailQuotidien` : `async_track_time_change`, `async_at_started`, archivage puis relance | `travail.py` (nouveau) |
| 12 | `non_charge(validation=…)` | `erreurs_actions.py` |
| 13 | Actions : validateurs (`echeance`, `heure_echeance`, références), schémas, gestionnaires, `async_setup_services` | `services.py` (nouveau), `services.yaml` (nouveau) |
| 14 | `async_setup` appelle `async_setup_services` ; `async_setup_entry` démarre la diffusion après le relais, puis le travail ; docstring | `__init__.py` |
| 15 | WebSocket : réglages, membre, `notifications/destinataires`, `notifications/tester` ; docstring « 28 commandes » | `websocket.py` |
| 16 | Traductions FR et EN (`services`, `selector`, nouvelles phrases) ; icônes des actions ; manifeste `0.6.0` | `translations/*.json`, `icons.json`, `manifest.json` |
| 17 | Tests Python (section 7.1) ; `pytest`, `ruff check`, `ruff format --check` | `tests/` |
| 18 | Types, client, carte « Notifications », membres, lien profond, aperçu, carte, textes, et leurs tests | `frontend/src/**`, `frontend/test/**` |
| 19 | Démonstration : faux serveur, données, paramètres d'URL | `frontend/demo/` |
| 20 | `npm run lint`, `typecheck`, `test`, `build` (deux fois, même SHA-256) ; bundle et `package.json` en 0.6.0 | `custom_components/kanban_familial/frontend/` |
| 21 | Captures ; READMEs (exemples d'automatisations : le linge, une notification maison sur `_moved`) | `frontend/captures/P2-b/`, `developpement/README.md`, `frontend/README.md` |
| 22 | Conception et brief commun (section 12) | `conception/conception.html`, `developpement/brief-commun.md` |

### 6.2 Esquisses

**`services.py`**

```python
@callback
def async_setup_services(hass: HomeAssistant) -> None:
    """Les quatre actions, enregistrées une fois (règle action-setup)."""
    hass.services.async_register(DOMAIN, SERVICE_CREER, _creer, schema=SCHEMA_CREER,
                                 supports_response=SupportsResponse.OPTIONAL)
    ...  # move_ticket, assign_ticket (NONE), archive_done (OPTIONAL)

async def _contexte_action(hass, call) -> tuple[KanbanManager, Acteur]:
    entree = _entree(hass)                       # ServiceValidationError non_charge
    user = None
    if call.context.user_id is not None:
        user = await hass.auth.async_get_user(call.context.user_id)   # seule attente
    entree = _entree(hass)                       # toujours chargée ?
    return entree.runtime_data, resoudre_acteur_action(
        entree.runtime_data, list(entree.options.get(OPTION_ECRANS_PARTAGES, [])),
        call.context, user)
```

Chaque gestionnaire enchaîne ensuite, sans attente, références, ticket, droits et appel du gestionnaire, dans un `try` qui convertit `KanbanError` par `vers_erreur_ha`.

**`services.yaml`** (extrait ; noms et descriptions dans les traductions)

```yaml
create_ticket:
  fields:
    titre:
      required: true
      example: "Étendre le linge"
      selector:
        text:
    projet:
      required: true
      example: quotidien
      selector:
        select:
          options: [quotidien, maison, vacances, ecole]
          custom_value: true
          mode: dropdown
          translation_key: projet
    groupe:
      example: enfants
      selector:
        select:
          options: [parents, enfants, tout_le_monde]
          custom_value: true
          mode: dropdown
          translation_key: groupe
    echeance:
      selector:
        date:
    heure_echeance:
      selector:
        time:
    # description, statut, assignes, priorite, etiquettes, picto, nature
```

hassfest exige, pour une intégration personnalisée, que chaque `translation_key` de sélecteur existe sous `selector` dans `translations/en.json` ; les noms et descriptions y sont facultatifs mais on les met (FR et EN).

**`__init__.py`**

```python
async def async_setup(hass, config):
    websocket.async_enregistrer_commandes(hass)
    services.async_setup_services(hass)
    await panneau.async_enregistrer_statiques(hass)
    return True

async def async_setup_entry(hass, entry):
    ...                                  # gestionnaire, relais.demarrer()
    Diffusion(hass, entry, manager).demarrer()     # après le relais : entités à jour d'abord
    await hass.config_entries.async_forward_entry_setups(entry, PLATEFORMES)
    TravailQuotidien(hass, entry, manager).demarrer()
    await panneau.async_enregistrer_panneau(hass)
```

### 6.3 Points d'attention pour le développeur

- **Invariant de concurrence** : dans une action, `async_get_user` est la seule attente ; dans `notifications/tester`, les droits sont revérifiés après les envois, mais rien n'est écrit.
- **Les notifications ne passent jamais dans le rappel synchrone** : `Diffusion` calcule les envois (pur), puis lance une tâche de fond. Les événements, eux, sont émis tout de suite.
- **Décalage des écouteurs** : `tests/common.py` passe `NB_ECOUTEURS_INTERNES` à **2** (relais et diffusion).
- **Langue** : `hass.config.language` vaut `en` dans les tests ; les messages de notification sont en français quel que soit ce réglage (brief).
- **Fuseau** : les tests de date fixent `Europe/Paris` (`hass.config.async_set_time_zone`), puis un autre fuseau pour l'échéance avec heure.
- **Chemin du panneau** : `route.path` est relu à chaque changement de `route`, mais un chemin déjà traité ne rouvre rien.

---

## 7. Tests attendus

### 7.1 Tests Python

Fixtures existantes (`kanban`, `utilisateurs`, `famille`, `ClientWS`, `appeler_todo`). Ajouts dans `conftest.py` ou `common.py` :
- `appeler_action(hass, service, utilisateur=None, reponse=False, **donnees)` : `hass.services.async_call(DOMAIN, service, donnees, blocking=True, return_response=reponse, context=Context(user_id=…))`, `utilisateur=None` pour le système ;
- `telephones` : pour Parent A et Parent B, une `MockConfigEntry(domain="mobile_app", data={"device_name": "Telephone A", "user_id": …, "device_id": "a1", "webhook_id": "w1", …})`, une entrée de registre `device_tracker` (plateforme `mobile_app`, `config_entry_id`), un état `person.parent_a` avec `device_trackers`, et `async_mock_service(hass, "notify", "mobile_app_telephone_a")` ; renvoie les appels enregistrés ;
- `evenements` : `async_capture_events(hass, "kanban_familial_ticket_created")`, etc. ;
- `freezer` et `async_fire_time_changed` pour le travail quotidien.

| Fichier | Tests | CA |
|---|---|---|
| `test_references.py` (pur) | identifiant exact, archivé par identifiant ; nom avec casse et accents (« École », « ECOLE ») ; « Tout le monde » ; identifiant prioritaire sur le nom d'un autre ; deux actifs au même slug (ambiguïté, message avec les deux identifiants) ; actif et archivé au même slug (l'actif) ; archivé seul ; inconnu ; liste de membres avec doublons et avec une valeur ambiguë | CA4 |
| `test_services.py` | les quatre actions présentes après `async_setup`, même sans entrée ; sans entrée chargée : `ServiceValidationError` ; `create_ticket` complet, défauts (a_faire, fin de colonne, nature du projet), réponse avec et sans `return_response`, refus de schéma ; échéance (table 3.1.1, Paris et New York, `heure_echeance`, combinaisons refusées) ; `move_ticket` (chaque statut, motif obligatoire et refusé, `relance_le`, même statut sans écriture, idée validée prend la nature du projet, ticket inconnu, archivé) ; `assign_ticket` (remplacement, vidage, `pris_par` effacé, refus sans champ) ; `archive_done` (défaut du réglage, `jours: 0`, projet, interrupteur ignoré, une publication, réponse, rien à archiver) ; erreurs traduites (clés `exceptions`) | CA1 à CA7 |
| `test_services_droits.py` | table de 3.4, profil par profil, pour chaque action : système, parent lié (admin et non admin), admin non lié, enfant lié (option désactivée puis activée ; ses tickets et ceux d'un autre ; limite d'en-cours ; assignation et archivage refusés), tablette (idée seulement, `cree_par` nul ; autres actions refusées avec le message du panneau), invité, Supervisor, compte supprimé, compte lié à un membre archivé ; rien ne change après un refus ; `cree_par_systeme` vrai seulement pour le système, aussi par `todo.add_item` | CA8, CA9 |
| `test_exemple_linge.py` | `async_setup_component(hass, "automation", …)` avec **le texte YAML de la conception** (chargé tel quel), `sensor.lave_linge_etat` simulé par `hass.states.async_set`, horloge figée au 30/11/2026 à 18:00 (Paris) : passage à `termine` → un ticket conforme à CA10 ; un événement `created` avec `acteur.systeme` vrai ; aucun appel `notify` alors que les téléphones des parents existent ; le même passage une seconde fois crée un second ticket (comportement d'une automatisation, documenté) | CA10 |
| `test_evenements.py` | pur (`evenements_de`) puis sur le bus : contenu de chaque événement ; acteur (parent, enfant par la tablette avec `ecran_partage`, système, inconnu d'Assist, origine nulle) ; contexte transmis ; `moved` puis `assigned` pour une fiche ; réordonnancement, désarchivage, suppression, autres collections : rien ; `archive_done` de 3 tickets : 3 `archived` ; prise et rendu ; états des capteurs déjà à jour quand l'événement arrive ; rien en déchargement | CA11, CA12 |
| `test_travail.py` | 07:59 rien, 08:00 archivage et relance (`freezer`, `async_fire_time_changed`) ; démarrage à 03:00 : archivage seul, relance à 08:00 ; démarrage à 10:00 : les deux ; second passage le même jour : aucune relance ; jours d'arrêt rattrapés ; relance (reste en attente, motif gardé, en tête, `relance_faite`, `_reminder`) ; `relance_le` changée remet le drapeau, autre champ le garde ; `archiver_fait` faux ; fait sans `fait_le` ; changement d'heure (fin octobre) ; déchargement : plus de minuterie, rechargement : reprise | CA13 à CA15 |
| `test_notifications.py` | `envois_de` pur, puis envois réels sur les services simulés : chaque déclencheur de 3.10 et chaque cas « rien » de CA17 ; auteur jamais notifié (par membre et par compte, prise, auto-assignation, fait passé par un parent) ; réglage famille coupé ; préférence d'un parent ; contenu exact (titres, messages, coupe à 80 caractères, deux enfants) ; `data` (`url`, `clickAction`, `tag`, `group`) ; contexte ; un service qui lève : avertissement journalisé, l'autre parent reçoit quand même, l'écriture a réussi | CA17 à CA20 |
| `test_notifications_destinataires.py` | par la personne ; par le compte ; union sans doublon ; personne sans tracker `mobile_app` (un tracker GPS) ; service hérité absent mais entité `notify` présente (`notify.send_message`, sans `data`) ; rien ; enfant, membre archivé, tablette jamais destinataires ; nom de service à partir d'un `device_name` avec accents et espaces ; commandes `notifications/destinataires` et `notifications/tester` (réponses, erreurs, droits pour enfant, écran, lecteur, Supervisor) | CA16, CA21 |
| `test_storage_p2b.py` | migration 1.4 → 1.5, idempotence, 1.1 → 1.5, mineure 1.6 acceptée, premier démarrage en 1.5, valeur inconnue de `notifications_coupees` ignorée | CA22 |
| `test_websocket_api.py` | `test_28_commandes_enregistrees` ; table `COMMANDES` complétée ; `reglages/modifier` avec `notifier_*` ; `membre/modifier` avec `notifications_coupees` (type inconnu et doublon refusés) ; `cree_par_systeme` et `relance_faite` refusés dans `ticket/creer` et `ticket/modifier` (schémas fermés) | CA23, CA9 |
| `test_init.py` | manifeste `0.6.0` ; actions enregistrées par `async_setup` ; déchargement : diffusion et travail arrêtés, `nb_ecouteurs` à 0 | CA1, CA13 |
| `test_traductions.py` | clés `services.*` (nom, description, champs) et `selector.*` en FR et EN, mêmes clés des deux côtés, chaque `translation_key` de `services.yaml` présente | CA1 |
| Tests adaptés | `NB_ECOUTEURS_INTERNES = 2` ; mineure 5 dans `test_storage.py`, `test_storage_p1d.py`, `test_storage_p2a.py` ; instantané avec les nouveaux champs | — |

### 7.2 Tests frontend (Vitest, jsdom)

| Fichier | Tests | CA |
|---|---|---|
| `parametres-notifications.test.ts` (nouveau) | quatre interrupteurs (commande `reglages/modifier`, valeur venue de l'état) ; une ligne par parent actif (pas d'enfant, pas d'archivé) ; téléphones (« 2 téléphones », « Aucun téléphone trouvé ») ; case d'un type (`membre/modifier` avec la liste complète) ; case désactivée quand la famille coupe le type ; « Envoyer un test » (désactivé sans téléphone, résultat et erreur affichés) | CA24 |
| `parametres.test.ts` (complété) | ligne « Notifications : N téléphones » d'un parent | CA24 |
| `lien-ticket.test.ts` (nouveau) | `route.path = "/ticket/<id>"` : aperçu ouvert après l'instantané, pas avant ; URL ramenée au préfixe ; même chemin traité une fois ; ticket absent : toast | CA25 |
| `carte.test.ts`, `apercu.test.ts` (complétés) | « à relancer » (drapeau, ou date passée) contre « relance le » ; « Créé par une automatisation » | CA26 |
| `client.test.ts` (complété) | `destinatairesNotifications()`, `testerNotification(id)` ; résultat non appliqué à l'état | CA21 |

---

## 8. Cas limites tranchés (du côté prudent)

| # | Cas | Décision |
|---|---|---|
| CL1 | Automatisation déclenchée à la main par un compte lecteur (`automation.trigger`) | système, comme toute automatisation (contexte sans utilisateur) ; décision Q2 du 30/11/2026 |
| CL2 | Script lancé depuis un tableau de bord par la tablette | écran partagé : idée seulement ; les autres actions sont refusées |
| CL3 | Référence égale à l'identifiant d'un projet et au nom d'un autre | l'identifiant l'emporte (3.2) |
| CL4 | `assignes` vide **et** `groupe` vide dans `assign_ticket` | permis : le ticket n'est plus à personne |
| CL5 | `move_ticket` d'un ticket déjà dans ce statut avec un nouveau motif d'attente | écriture du motif (parent ou système) ; refus pour un enfant (même règle que le panneau) |
| CL6 | Deux parents sur un ticket de groupe « Tout le monde » sans assigné | les deux parents sont notifiés, sauf l'auteur |
| CL7 | Un parent passe en Fait le ticket qu'il partage avec un enfant | l'autre parent est notifié ; lui, non |
| CL8 | Relance d'un ticket dont le seul assigné est un parent archivé | aucun parent actif assigné : tous les parents actifs |
| CL9 | Plusieurs relances le même jour | une notification par ticket et par parent (pas de résumé) ; R5 |
| CL10 | Ticket fait sans `fait_le` | jamais archivé automatiquement ; `archive_done` l'ignore aussi |
| CL11 | Deux apps au même `device_name` ou au même slug (deux parents qui ont le même modèle, ou une app réinstallée) | le service hérité `notify.mobile_app_<slug>` est indexé par le nom et ne vise qu'une des deux : il n'est pas utilisé ; chaque app est notifiée par sa propre entité `notify` (sans lien), sinon rien. Le service de base de `mobile_app` (cible par `webhook_id`) n'est pas utilisable : HA l'enregistre sous `notify.notify`, nom générique pris par la première plateforme héritée chargée. Corrigé après relecture (`test_deux_parents_meme_appareil`, `test_meme_nom_deux_fois`). Chaque cible est résolue juste avant son appel, sans `await` entre la vérification du slug et l'appel : une app du même nom enregistrée, ou une app renommée, pendant un envoi est prise en compte (`test_app_du_meme_nom_ajoutee_pendant_l_envoi`, deuxième relecture). **À reprendre dans le guide de mise en service (P4)** : si deux téléphones portent le même nom (même modèle, app réinstallée), la notification arrive sans lien ; renommer l'appareil dans l'app Companion, ou supprimer l'ancienne intégration `mobile_app` de l'app réinstallée, rend le lien |
| CL12 | Notification pendant le déchargement | la tâche de fond est rattachée à l'entrée ; un envoi en cours peut aboutir ; aucune nouvelle diffusion |
| CL13 | Lien ouvert par un compte lecteur ou la tablette | l'aperçu s'ouvre en lecture, avec les boutons que permettent ses droits |
| CL14 | Lien vers un ticket archivé entre-temps | toast « Ce ticket n'est plus sur le tableau. » |
| CL15 | `echeance` rendue par un modèle en `"None"` (variable absente) | refus explicite (`invalide`), pas une échéance silencieusement vide |
| CL16 | Idée créée par le système (`create_ticket` avec `statut: idee`) | pas de notification `idee` : l'automatisation est écrite par un parent |

---

## 9. Page de démonstration et captures

**Démonstration** (`frontend/demo/`) :
- le faux serveur répond à `notifications/destinataires` (Parent A avec deux téléphones, Parent B sans), à `notifications/tester` (succès, puis une erreur au second appel), aux réglages `notifier_*` et à `notifications_coupees` ;
- les données ont un ticket `cree_par_systeme` (« Étendre le linge ») et un ticket en attente à relancer ;
- nouveaux paramètres : `ouvrir=notifications` (fait défiler jusqu'à la carte), `route=/ticket/<id>` (simule le lien d'une notification).

**Captures** (`developpement/frontend/captures/P2-b/`, PNG), à joindre à la PR, pour le guide utilisateur (d20) :

| # | Taille | Contenu | URL (après `http://localhost:5173/demo/`) |
|---|---|---|---|
| 1 | 1280 × 800 | Paramètres : carte « Notifications aux parents » | `?profil=parent&ecran=parametres&ouvrir=notifications` |
| 2 | 390 × 844 | téléphone : la même carte | `?profil=parent&ecran=parametres&ouvrir=notifications&narrow=1` |
| 3 | 390 × 844 | téléphone : aperçu ouvert par le lien d'une notification (« Créé par une automatisation ») | `?profil=parent&route=/ticket/linge&narrow=1` |
| 4 | 1280 × 800 | tableau : carte en attente « à relancer », en tête de colonne | `?profil=parent` |

La notification elle-même (écran verrouillé, ouverture dans l'app) demande un vrai téléphone : non vérifiée (section 10).

---

## 10. Risques

| # | Risque | Hypothèse et parade |
|---|---|---|
| R1 | Le nom du service hérité `notify.mobile_app_<slug>` est un fonctionnement interne de `mobile_app` et du notify hérité, que HA fait évoluer vers des entités `notify` | on vérifie l'existence du service avant l'appel, et qu'aucune autre app n'a le même slug (CL11) ; repli sur l'entité `notify` (sans lien) ; tests des deux voies ; à revoir à chaque montée de version |
| R2 | L'URL relative avec un sous-chemin du panneau n'ouvre pas le ticket dans l'app Companion | documentation Companion (URL relatives) et des panneaux (`route.path`) ; **non vérifié** sans téléphone ; au pire le panneau s'ouvre sur le tableau |
| R3 | Un parent n'a ni `person` ni compte lié, ou sa `person` n'a pas le tracker de son téléphone | `notifications/destinataires` et la carte des Paramètres le montrent (« Aucun téléphone trouvé ») ; bouton « Envoyer un test » |
| R4 | L'acteur système agit comme un parent : une automatisation ou un appareil ESPHome autorisé à appeler des actions peut tout faire. `automation.trigger` n'est pas réservé aux administrateurs : un compte non parent (la tablette par exemple) peut lancer une automatisation écrite par un parent, qui agit en système (contexte sans utilisateur, CL1) | décision Q2 du 30/11/2026 ; ne pas écrire d'automatisation Kanban dont les modèles font confiance aux variables ou au déclencheur quand un compte non parent peut la déclencher : note dans la conception (section 9, Actions), reprise dans le guide (P4) |
| R5 | Trop de notifications (beaucoup de relances le même jour, tickets « Tout le monde ») | réglages famille et par parent ; `tag` par ticket et par type remplace la précédente ; à revoir à l'usage |
| R6 | Retour arrière en 0.5.0 puis retour : réglages de notification remis par défaut, une relance en double possible | acceptable ; documenté dans `developpement/README.md` |
| R7 | Le travail de 08:00 tombe pendant un redémarrage | rattrapage au démarrage, idempotent ; relance seulement après 08:00 |
| R8 | La documentation de HA recommande un type d'événement `<domain>_event` avec un champ `type`, et de préférence une entité `event` | les noms `kanban_familial_ticket_*` sont une décision du 27/11/2026 et ne sont pas rouverts ; une entité `event.kanban_tickets` pourra s'ajouter plus tard sans rien casser |
| R9 | Les événements sont enregistrés par le recorder : titres des tickets dans la base | comme les états des entités (P2-a, R11) ; données courtes, sans description |
| R10 | `notifications/tester` peut envoyer à l'autre parent | voulu : les parents gèrent ensemble ; le message dit seulement que c'est un test |

**Non vérifié (demande une vraie instance de HA et un téléphone)** :
- réception des notifications sur iOS et Android, regroupement, remplacement par `tag` ;
- ouverture du ticket depuis la notification (URL relative avec sous-chemin) ;
- découverte des téléphones sur une vraie installation (person, trackers, noms d'appareils) ;
- les actions dans l'éditeur d'automatisations et les outils de développement (sélecteurs, traductions affichées, réponse de `create_ticket`) ;
- l'exemple du linge avec un vrai capteur de lave-linge ;
- les événements dans le journal (logbook) et le déclencheur « événement » de l'éditeur.

---

## 11. Écarts internes au lot, déjà décidés ici

- E1 : pas d'action de plus que les quatre de la conception (3.3).
- E2 : `cree_par` reste un identifiant de membre ; « système » est porté par `cree_par_systeme` (3.5).
- E3 : deux événements de plus que la conception, `_archived` et `_reminder` (3.7).
- E4 : une relance garde le ticket en attente, en tête de colonne, marqué (3.8) ; Q2.
- E5 : les libellés de la carte sont à la troisième personne (« Un ticket confié à un parent ») parce que ce sont des réglages de la famille ; les choix de chacun sont sur sa ligne. La maquette dit « On m'assigne un ticket ».
- E6 : « Valider ou écarter depuis la notification » (maquette) passe par le lien vers l'aperçu (Q3) ; « Avec l'étoile gagnée » attend P3-b ; la relance ne couvre que `relance_le` (Q4).

---

## 12. Écarts avec la conception et le brief commun (à reporter dans la PR)

**Dans `conception/conception.html` :**
1. **Section 9 (Automatisations)** :
   - ligne « Actions » : ajouter « références par identifiant ou par nom (« quotidien », « enfants ») ; `create_ticket` renvoie l'identifiant du ticket ; valider une idée = `move_ticket` vers À faire ; sans utilisateur, une action agit en système, avec les droits d'un parent ; le Supervisor ne fait que lire » ;
   - ligne « Événements » : « `kanban_familial_ticket_created`, `_moved`, `_assigned`, `_archived`, `_reminder`, avec l'identifiant, le titre, le projet, le statut, les assignés, le groupe et l'acteur ; l'ancien statut pour `_moved`, les anciens assignés pour `_assigned` » ;
   - après l'exemple : « `echeance` accepte une date, ou une date et une heure ».
2. **Section 2**, carte « En attente exige un motif » : « Le jour de la relance (à 8 h), le ticket remonte en tête de la colonne En attente, marqué « à relancer », et les parents sont prévenus. »
3. **Section 6 (Données)** :
   - Ticket, ligne « historique » : « cree_par (le membre, même depuis la tablette ; nul et « créé par une automatisation » quand une action sans utilisateur le crée) » ; ligne « attente » : « motif, relance_le, relance faite » ;
   - Membre, ligne « person » : « téléphones pour les notifications : ceux de la personne et ceux enregistrés par son compte » ; nouvelle ligne « notifications » : « types qu'un parent ne veut pas recevoir » ;
   - Réglages, ligne « notifications » : « assignation (ou ticket de son groupe), tâche finie par un enfant, idée à valider, relance ; activables pour la famille, puis par parent ; jamais à l'auteur ; lien vers le ticket » ; ligne « fait_visible_jours » : « …, puis archivés chaque matin à 8 h ».
4. **Section 10 (Feuille de route)** : P2-b livré à la fusion de la PR (par l'orchestrateur).
5. **Section 11** : les quatre questions de la section 13, confirmées le 30/11/2026 (« Confirmé le 30/11/2026 (lot P2-b) »).

**Dans `developpement/brief-commun.md` :**
6. Décisions du 27/11 : « Actions `kanban_familial.create_ticket`, `move_ticket`, `assign_ticket` et `archive_done` (références par identifiant ou par nom) ; événements `kanban_familial_ticket_created`, `_moved`, `_assigned`, `_archived`, `_reminder` (lot P2-b). »
7. Droits : « Une action `kanban_familial.*` sans utilisateur agit en système, avec les droits d'un parent, et le ticket créé est marqué « créé par une automatisation » (`cree_par_systeme`). »
8. Nouveau paragraphe « Notifications (lot P2-b) » : destinataires, déclencheurs, réglages famille et par parent, lien `/kanban-familial/ticket/<id>`, travail quotidien à 8 h.

**Maquette `Parametres.dc.html`** (non modifiée, lecture seule) : E5 et E6 sont à signaler dans la PR.

---

## 13. Questions pour l'utilisateur

**Les quatre replis ont été confirmés par l'utilisateur le 30/11/2026**, sans changement de code. Ils sont reportés comme décisions dans la conception (section 11) et dans le brief commun. Chacun se changerait encore sans migration.

- **Q1 : à quelle heure le Kanban fait-il son rangement du matin ?** Chaque jour, il archive les tâches finies depuis plus de 14 jours et relance les tickets en attente arrivés à leur date, avec une notification.
  *Confirmé le 30/11/2026 :* 8 h fixe, pour tout le monde, sans réglage dans les Paramètres.
- **Q2 : le jour de la relance, que devient le ticket ?** Exemple : « Appeler le plombier », en attente avec le motif « Plombier le 4 décembre ».
  *Confirmé le 30/11/2026 :* il reste en « En attente », avec son motif, remonte en tête de la colonne, s'affiche « à relancer », et les parents sont prévenus.
- **Q3 : valider ou écarter une idée directement depuis la notification ?** La maquette le promet (« Valider ou écarter depuis la notification »).
  *Confirmé le 30/11/2026 :* un appui sur la notification ouvre l'idée dans le Kanban, où « Valider » et « Écarter » sont à portée de doigt. Pas de boutons dans la notification avant P3-b (envies).
- **Q4 : faut-il aussi prévenir pour une échéance demain ou un ticket en retard ?** La maquette range ces cas sous « Relance ».
  *Confirmé le 30/11/2026 :* seule la date de relance d'un ticket en attente déclenche une notification. Les autres rappels pourront s'ajouter plus tard, chacun avec sa case.

---

## 14. Sources

**Documentation officielle de Home Assistant** (les pages de developers.home-assistant.io redirigent vers contributors.home-assistant.io)
- Règle « action-setup » (actions enregistrées dans `async_setup`, `services.py`, `async_setup_services`, `ServiceValidationError` quand l'entrée n'est pas chargée) : https://contributors.home-assistant.io/core/quality-scale/action-setup/ (redirigée depuis https://developers.home-assistant.io/docs/core/integration-quality-scale/rules/action-setup)
- Règle « action-exceptions » (`ServiceValidationError` pour une erreur de l'utilisateur, `HomeAssistantError` pour un échec de l'action, pas de journalisation avant de lever) : https://contributors.home-assistant.io/core/quality-scale/action-exceptions/
- Actions d'une intégration (`services.yaml`, champs, sélecteurs, sections, traductions, `SupportsResponse`, `call.return_response`, icônes) : https://contributors.home-assistant.io/core/integrations/actions/ (redirigée depuis https://developers.home-assistant.io/docs/dev_101_services)
- Événements d'une intégration (nommage `<domain>_event`, entités `event` préférées) : https://contributors.home-assistant.io/core/integrations/events/ (redirigée depuis https://developers.home-assistant.io/docs/integration_events)
- Panneaux personnalisés (`route` : « `prefix` is the URL of the panel, and `path` the rest of the URL ») : https://contributors.home-assistant.io/frontend/custom-ui/panel/
- hassfest, validation de `services.yaml` (intégrations personnalisées : noms facultatifs, `translations/en.json`, clés de sélecteur obligatoires) : https://github.com/home-assistant/core/blob/dev/script/hassfest/services.py

**Documentation de l'app Companion**
- Notifications (`url` pour iOS, `clickAction` pour Android, URL relatives, `tag`, `group`) : https://companion.home-assistant.io/docs/notifications/notifications-basic/

**Code de HA 2026.11.3, lu dans le paquet installé** (`site-packages/homeassistant/`)
- `core.py` : `SupportsResponse`, `ServiceCall` (`context`, `return_response`), `ServiceRegistry.async_register`, `async_call` (schéma, réponse, `_execute_service` dans la même tâche), `EventBus.async_fire` (`context`, file des événements imbriqués)
- `components/automation/entity.py` : `Context(parent_id=…)` sans utilisateur (l. 486-487, 799-800)
- `helpers/script.py` : `context=self._context` à chaque étape
- `helpers/template/__init__.py` : `_parse_result`, `_cached_parse_result`, `_IS_NUMERIC` (une date rendue reste une chaîne)
- `helpers/event.py` : `async_track_time_change`, `async_track_utc_time_change`, `async_track_point_in_time`
- `helpers/start.py` : `async_at_started`
- `helpers/selector.py` : `SelectSelector` (`options`, `multiple`, `custom_value`, `translation_key`), `DateSelector`, `DateTimeSelector`, `TimeSelector`, `TextSelector` (`multiple`)
- `components/notify/legacy.py` : `BaseNotificationService.async_register_services` (nom `slugify(prefix + "_" + nom)`), `_async_notify_message_service` (`data` transmis)
- `components/mobile_app/notify.py` : `MobileAppNotifyEntity` (titre seulement), `push_registrations` (`device_name`), `MobileAppNotificationService`
- `components/mobile_app/__init__.py` et `config_flow.py` : appareil par `device_id`, tracker ajouté à la personne de l'utilisateur, `entry.data["user_id"]`
- `components/person/__init__.py` et `entity.py` : `async_add_user_device_tracker`, attribut `device_trackers`

**Projet**
- `developpement/brief-P2-b.md`, `brief-commun.md`, analyses P1-b, P1-d et P2-a ; `conception/conception.html`, sections 2, 6, 8, 9 et 11 ; maquette `Parametres.dc.html` (carte « Notifications aux parents »).
