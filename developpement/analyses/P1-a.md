# Analyse du lot P1-a : squelette de l'intégration et stockage

Lot P1-a du Kanban familial, cartes d01 (squelette) et d02 (modèle de données et stockage) du suivi.
Analyse rédigée le 28/11/2026 sur la branche `claude/p1a-squelette-stockage-63f79d`.

Sources lues : `CLAUDE.md`, `README.md`, `developpement/brief-P1-a.md`, `conception/conception.html` (sections 2, 5, 6, 8, 9, 11) et les maquettes `Parametres`, `FicheTicket` et `FicheRecurrente`.

---

## 1. Contexte

L'utilisateur veut un Kanban familial intégré à Home Assistant. Le 27/11/2026, il a choisi l'**option D** : une intégration maison `kanban_familial` (conception, section 4 ; `CLAUDE.md`, « Où en est le projet »).

- Les données vivent dans `.storage/kanban_familial` et sont incluses dans les sauvegardes HA (conception, section 5).
- Le reste viendra dans les lots suivants : l'API WebSocket, le panneau et la carte Lit, les entités `todo`/`sensor`/`calendar`, les actions et les événements.

Le lot P1-a pose les fondations, sans rien d'autre :

- **d01, le squelette.** On peut ajouter l'intégration depuis l'interface, une seule fois. Elle se charge et se décharge proprement.
- **d02, le modèle et le stockage.**
  - Les entités Membre, Groupe, Projet, Ticket et Règle de récurrence, avec leurs validations.
  - Un `Store` versionné avec un mécanisme de migration.
  - Les groupes par défaut : Parents, Enfants et Tout le monde.
- **Tests et CI.**
  - Les tests utilisent `pytest-homeassistant`, le paquet de test officiel (révisé le 28/11/2026, voir R1).
  - Un workflow GitHub Actions lance les tests et hassfest à chaque PR.

Décisions qui s'appliquent, avec leur source :

| Décision | Source |
|---|---|
| Statuts `idee`, `a_faire`, `en_cours`, `en_attente`, `fait` ; motif obligatoire en attente, relance facultative | brief ; conception section 2 et 6 ; maquette FicheTicket |
| Ticket : titre, description markdown, projet, assignes 0..n, groupe facultatif, priorite, echeance (date + heure facultative), etiquettes, attente, ordre, recurrence, historique | brief ; conception section 6 |
| Membre : prénom, rôle parent/enfant, couleur, avatar, lien facultatif `person.*` ; doit pouvoir être lié à un utilisateur HA | brief ; conception sections 6 et 8 |
| Groupes par défaut Parents, Enfants, Tout le monde, **calculés à partir du rôle** ; groupes libres possibles | conception section 6 (« les groupes par défaut suivent le rôle ») ; maquette Parametres (« automatique : rôle Parent », « groupe libre ») |
| Projet : nom, icône mdi, couleur, archivage | brief ; conception section 6 |
| Règle de récurrence : RRULE (RFC 5545), `base`, `qui`, `fin`, `modele`, numéro d'occurrence ; une carte ouverte à la fois | brief ; conception section 6 ; maquette FicheRecurrente |
| Réglages visibles dans les paramètres : boîte à idées, enfants qui créent directement, limite d'en-cours (désactivée par défaut), archivage des faits après 14 jours | conception section 2 ; maquette Parametres |
| Identifiants lisibles pour les projets et les groupes (`projet: quotidien`, `groupe: enfants`) | conception section 9 (exemple d'automatisation) ; entités `todo.kanban_<projet>` |
| Code dans `developpement/custom_components/kanban_familial/`, tests dans `developpement/tests/` ; zip HACS en P4 | brief ; `README.md` |
| Aucun vrai prénom dans le code ni dans les tests | brief |

---

## 2. Périmètre

### Dans le lot

1. **Squelette**
   - `manifest.json`, `const.py`, `__init__.py` (setup et unload de l'entrée), `config_flow.py` limité à une seule instance ;
   - les traductions `en.json` (obligatoire) et `fr.json`.
2. **Modèle de données**
   - Les classes `Membre`, `Groupe`, `Projet`, `Ticket`, `RegleRecurrence` et `Reglages`.
   - Leur sérialisation et leurs validations.
   - Les invariants de données : références existantes, motif en attente, `fait_le`, `maj_le`, ordre.
3. **Stockage**
   - Un `Store` sous-classé, version 1.1, avec une chaîne de migrations et un refus des données venues d'une version majeure plus récente.
   - L'initialisation au premier démarrage : les 3 groupes par défaut, les 4 projets par défaut et les réglages par défaut.
4. **Gestionnaire de données** (`KanbanManager`)
   - Le chargement.
   - Les opérations de création, lecture, modification et suppression sur chaque collection, avec un nettoyage des références.
   - Le calcul des membres d'un groupe.
   - La persistance de chaque modification.
   - L'API Python interne qu'appellera l'API WebSocket (d03).
5. **Tests** `pytest` et **workflow CI** : tests sur Python 3.14 (HA 2026.11.3) et hassfest (révisé le 28/11/2026, voir R1).

### Hors lot

| Élément | Lot |
|---|---|
| API WebSocket, abonnements temps réel | d03 (P1) |
| Application des droits parent/enfant (le lot ne porte que `role` et `utilisateur_id`) | d03 (P1) |
| Panneau Lit, trois vues, vues enregistrées (modèle « Vue enregistrée » de la conception) | d04 (P1) ; le stockage les ajoutera par migration mineure |
| Entités `todo.kanban_*`, `sensor.kanban_*`, `calendar.kanban_echeances` | P2 |
| Actions `create_ticket`, `move_ticket`, `assign_ticket`, `archive_done` ; événements `kanban_familial_ticket_*` ; notifications | P2 |
| Archivage effectif des faits après N jours, limite d'en-cours, validation des idées (seuls les réglages sont stockés) | P2/P3 |
| Génération des occurrences récurrentes, calcul de `prochaine`, règle « une carte ouverte par tâche », rotation | P3 |
| Mode enfants, étoiles | P3 |
| `hacs.json`, zip de publication, action HACS | P4 |

---

## 3. Critères d'acceptation

**Squelette (d01)**

- **CA1 : manifeste valide.**
  - `manifest.json` contient `domain` = `kanban_familial`, `name`, `codeowners`, `config_flow: true`, `dependencies: []`, `documentation` (https), `integration_type`, `iot_class`, `issue_tracker`, `requirements: []`, `single_config_entry: true` et `version` (`0.1.0`).
  - Les clés sont dans l'ordre exigé par hassfest : `domain`, `name`, puis l'ordre alphabétique.
  - hassfest passe sans erreur en CI.
- **CA2 : config flow.** Ajouter l'intégration depuis l'interface (source `user`) affiche une étape de confirmation sans champ. La valider crée une entrée intitulée « Kanban familial » avec `data` vide. Les textes viennent de `translations/en.json` et `translations/fr.json`.
- **CA3 : une seule instance.** Un deuxième flux `user` est interrompu avec la raison `single_instance_allowed`, et il n'existe toujours qu'une seule entrée.
- **CA4 : chargement.** `async_setup_entry` charge le stockage dans un `KanbanManager`, rangé dans `entry.runtime_data`. L'entrée passe à l'état `LOADED`.
- **CA5 : déchargement.** `async_unload_entry` renvoie `True` et l'entrée passe à `NOT_LOADED`. Les données restent dans `.storage`. Un rechargement retrouve exactement les mêmes données.

**Stockage (d02)**

- **CA6 : premier démarrage.** Sans fichier `kanban_familial` dans `.storage`, le setup crée un fichier en version 1, mineure 1, qui contient :
  - les groupes `parents`, `enfants` et `tout_le_monde` ;
  - les projets `quotidien`, `maison`, `vacances` et `ecole` ;
  - les réglages par défaut ;
  - des collections `membres`, `tickets` et `recurrences` vides.
- **CA7 : persistance.** Toute création, modification ou suppression est écrite dans le Store. Après un rechargement de l'entrée, chaque collection est identique, y compris les dates, les heures, les accents et l'ordre d'insertion.
- **CA8 : migrations.**
  - (a) Des données d'une version antérieure passent par les étapes de migration enregistrées, dans l'ordre, puis sont réécrites dans la version courante.
  - (b) Des données de même version majeure mais de version mineure plus récente sont chargées telles quelles.
  - (c) Des données d'une version majeure plus récente font échouer le setup (état `SETUP_ERROR`, via `ConfigEntryError`), sans modifier le fichier.
  - (d) Une version antérieure pour laquelle il manque une étape de migration fait échouer le setup de la même façon.
- **CA9 : normalisation au chargement.** Si un groupe par défaut manque, il est recréé avec son identifiant fixe. Si une clé de réglage manque, elle reçoit sa valeur par défaut. Le reste des données n'est pas touché.

**Modèle (d02)**

- **CA10 : Membre.**
  - Champs : `id`, `prenom`, `role`, `couleur`, `avatar`, `person`, `utilisateur_id`.
  - `prenom` est obligatoire et non vide. `role` vaut `parent` ou `enfant`. `couleur` est au format `#rrggbb`.
  - `avatar` est facultatif ; s'il est donné, ce ne peut être qu'une icône `mdi:…` ou une URL `https://…`, `/local/…` ou `/api/image/…`, sans caractère de contrôle, guillemet, chevron, parenthèse ni segment `..` (ajouté à la relecture). `person` est facultatif, au format `person.<slug>`. `utilisateur_id` est facultatif et unique entre les membres.
  - L'`id` est un slug unique tiré du prénom (suffixe `_2`, `_3`… en cas de collision) et ne change pas si le prénom change.
- **CA11 : Groupes.**
  - Les membres des groupes par défaut sont calculés et jamais stockés : `parents` = rôle parent, `enfants` = rôle enfant, `tout_le_monde` = tous.
  - Changer le rôle d'un membre change ses groupes.
  - On ne peut ni supprimer un groupe par défaut ni changer sa règle. On peut le renommer.
  - Un groupe libre stocke une liste explicite de membres existants, sans doublon.
- **CA12 : Projet.**
  - Champs : `id` (slug du nom, immuable), `nom`, `icone` (`mdi:…`), `couleur` (`#rrggbb`), `archive` (booléen, faux par défaut).
  - Supprimer un projet référencé par un ticket ou une règle est refusé, avec une erreur explicite. L'archivage reste possible.
- **CA13 : Ticket, champs et valeurs par défaut.** Un ticket créé avec seulement `titre` et `projet` reçoit :
  - `id` unique (hex) ; `description` = "" ; `statut` = `a_faire` ; `assignes` = [] ; `groupe` = None ;
  - `priorite` = `normale` ; `echeance` = None ; `etiquettes` = [] ; `attente` = None ;
  - `ordre` en fin de colonne ; `recurrence_id` = None ; `occurrence` = None ;
  - `cree_par` = None ou un membre existant ; `cree_le` = `maj_le` = maintenant (UTC) ; `fait_le` = None.
- **CA14 : Ticket, validations et invariants.**
  - Les valeurs invalides sont refusées avec une erreur de validation et l'état n'est pas modifié :
    - titre vide ou absent ;
    - projet inconnu ;
    - statut ou priorité hors liste ;
    - membre assigné inconnu ou en double ;
    - groupe inconnu ;
    - date d'échéance ou heure mal formée, ou heure sans date ;
    - étiquette vide ;
    - statut `en_attente` sans motif ;
    - règle de récurrence inconnue.
  - Les étiquettes sont nettoyées des espaces et dédoublonnées dans l'ordre.
  - Toute modification met à jour `maj_le`.
  - Le passage en `fait` remplit `fait_le` ; la sortie de `fait` le vide.
  - La sortie de `en_attente` vide `attente`.
  - Un changement de statut sans `ordre` fourni place le ticket en fin de sa nouvelle colonne.
- **CA15 : Règle de récurrence.**
  - Champs : `id`, `regle` (RRULE), `debut` (date), `base` (`dates_fixes`/`apres_fin`), `qui` (`mode` parmi `tour_de_role`/`ensemble`/`premier`, plus `membres` ordonnés), `fin` (`jamais`/`le` + date/`apres` + nombre), `modele` (titre, projet, description, priorité, étiquettes, groupe, heure), `derniere_occurrence` (entier, 0 au départ), `active` (booléen), `cree_par`, `cree_le`, `maj_le`.
  - La RRULE acceptée se limite à `FREQ=DAILY|WEEKLY|MONTHLY`, `INTERVAL>=1`, `BYDAY` (pour WEEKLY seulement) et `BYMONTHDAY` (pour MONTHLY seulement). `COUNT` et `UNTIL` sont refusés, car la fin passe par `fin`. Avec `base = apres_fin`, `BYDAY` et `BYMONTHDAY` sont refusés.
  - `tour_de_role` exige au moins un membre.
  - Un ticket peut référencer une règle existante avec un numéro `occurrence >= 1`.
  - Aucune occurrence n'est générée par ce lot.
- **CA16 : nettoyage des références.**
  - Supprimer un membre le retire des `assignes` des tickets, des groupes libres, de `qui.membres` des règles et de `modele` le cas échéant.
  - `cree_par` est conservé comme trace.
  - Supprimer un groupe libre vide le champ `groupe` des tickets et des modèles qui le référencent.
  - Supprimer une règle remet `recurrence_id` et `occurrence` à None sur ses tickets.
- **CA17 : réglages.**
  - Valeurs par défaut :
    - `boite_a_idees` = true ;
    - `enfants_creent_directement` = false ;
    - `limite_en_cours_active` = false, `limite_en_cours` = 3 ;
    - `archiver_fait` = true, `archiver_fait_apres_jours` = 14.
  - La mise à jour est validée (types, entiers >= 1) et persistée.

**Qualité et CI**

- **CA18 : tests.** `pytest` passe dans `developpement/` avec Python 3.14 et `pytest-homeassistant==2026.11.3` (HA 2026.11.3), en local (venv `developpement/.venv`) et en CI. *Révisé le 28/11/2026 (voir R1) :* auparavant Python 3.13 et `pytest-homeassistant-custom-component==0.13.316`.
- **CA19 : workflow CI.** `.github/workflows/ci.yml` se déclenche à chaque PR, à chaque push sur `main` et à la demande. Il contient deux jobs, tous deux bloquants :
  - le job `tests` (ruff et pytest sur Python 3.14, avec `requirements_test.txt`) ;
  - le job `hassfest`, qui valide `developpement/custom_components/kanban_familial` sans déplacer le code.
  - *Révisé le 28/11/2026 (voir R1) :* le job non bloquant `tests-ha-actuelle` est supprimé.
- **CA20 : aucune donnée réelle.** Aucun des prénoms d'exemple des maquettes n'apparaît dans `developpement/custom_components/` ni dans `developpement/tests/`. Les jeux de test utilisent « Parent A », « Parent B », « Enfant 1 »… Un test le vérifie.

---

## 4. Plan technique

### 4.1 Arborescence cible

```
.github/workflows/ci.yml                         (racine du dépôt : imposé par GitHub)
developpement/
  pyproject.toml                                 (configuration pytest uniquement)
  requirements_test.txt                          (référence : Python 3.14, HA 2026.11.3)
  README.md                                      (mis à jour : lancer les tests)
  custom_components/
    __init__.py                                  (vide, docstring)
    kanban_familial/
      manifest.json
      const.py
      exceptions.py
      models.py
      storage.py
      manager.py
      __init__.py
      config_flow.py
      translations/en.json
      translations/fr.json
  tests/
    __init__.py
    conftest.py
    common.py
    test_config_flow.py
    test_init.py
    test_storage.py
    test_models.py
    test_manager.py
    test_donnees_neutres.py
```

Convention de nommage :
- les fichiers techniques suivent les noms standard de HA, en anglais (`const.py`, `config_flow.py`, `models.py`…) ;
- le vocabulaire métier et les champs stockés sont en français, conformément aux décisions (`statut`, `assignes`, `echeance`…).

### 4.2 Ordre de réalisation, fichier par fichier

#### Étape 1 : environnement de test

**`developpement/requirements_test.txt`**
```
pytest-homeassistant-custom-component==0.13.316
```
Cette version épingle `homeassistant==2026.2.3` et exige `Python >=3.13`. HA 2026.2.3 exige `>=3.13.2`, et c'est la dernière version de HA compatible avec Python 3.13 : HA 2026.3.0 exige `>=3.14.2`, et `0.13.317` épingle HA 2026.3.1 avec `Python >=3.14`. Sources :
- https://pypi.org/pypi/pytest-homeassistant-custom-component/0.13.316/json
- https://pypi.org/pypi/pytest-homeassistant-custom-component/0.13.317/json
- https://pypi.org/pypi/homeassistant/2026.2.3/json
- https://pypi.org/pypi/homeassistant/2026.3.0/json

**`developpement/requirements_test_ha_actuelle.txt`**
```
pytest-homeassistant==2026.11.3
```
C'est le paquet de test officiel, publié depuis le dépôt `home-assistant/core` et aligné sur HA 2026.11.3, avec `Python >=3.14.2`. Le README de `pytest-homeassistant-custom-component` annonce que ce paquet le remplace (voir R1). Il ne faut **jamais** installer les deux paquets dans le même environnement. Sources :
- https://pypi.org/pypi/pytest-homeassistant/json
- https://github.com/home-assistant/core/tree/dev/packages/pytest-homeassistant

**`developpement/pyproject.toml`** (aucune métadonnée de paquet, seulement pytest)
```toml
[tool.pytest.ini_options]
asyncio_mode = "auto"
asyncio_default_fixture_loop_scope = "function"
pythonpath = ["."]
testpaths = ["tests"]
```
- `asyncio_mode = auto` est exigé par le plugin (README de pytest-homeassistant-custom-component).
- Avec `pythonpath = ["."]`, `custom_components` est importable depuis `developpement/`. Le chargeur HA trouve les intégrations maison par `import custom_components`.
- Ne pas mettre `-p no:respx` dans `addopts` : c'est une option propre au paquet officiel (voir l'étape 13), passée seulement dans le job Python 3.14.

*Révisé le 28/11/2026 (voir R1) :* `requirements_test.txt` contient désormais `pytest-homeassistant==2026.11.3` et `ruff==0.14.6` (Python ≥ 3.14.2) ; `requirements_test_ha_actuelle.txt` est supprimé. Le paquet officiel étant le seul installé, `-p no:respx` est mis dans `addopts`, et ruff cible `py314`.

**`developpement/custom_components/__init__.py`** : fichier vide avec une docstring. Il rend le paquet `custom_components` explicite pour les tests. Il ne gêne ni hassfest, qui ne lit que `custom_components/*/manifest.json`, ni le futur zip HACS, qui ne prendra que le dossier de l'intégration.

#### Étape 2 : `manifest.json`

```json
{
  "domain": "kanban_familial",
  "name": "Kanban familial",
  "codeowners": ["@JulienChafraix"],
  "config_flow": true,
  "dependencies": [],
  "documentation": "https://github.com/JulienChafraix/kanban-familial",
  "integration_type": "service",
  "iot_class": "local_push",
  "issue_tracker": "https://github.com/JulienChafraix/kanban-familial/issues",
  "requirements": [],
  "single_config_entry": true,
  "version": "0.1.0"
}
```
- `version` est obligatoire pour une intégration maison. `domain`, `name` et `codeowners` sont requis. `single_config_entry: true` empêche d'ajouter une deuxième entrée. Voir « The integration manifest », https://developers.home-assistant.io/docs/creating_integration_manifest, devenu https://contributors.home-assistant.io/core/integrations/manifest/.
- Contrôles de hassfest pour une intégration maison : `version` obligatoire, `documentation` en https et ne pointant pas vers la documentation du cœur, `iot_class` obligatoire, ordre « domain, name, then alphabetical order », domaine égal au nom du dossier. Voir https://github.com/home-assistant/core/blob/dev/script/hassfest/manifest.py.
- `issue_tracker` est ajouté dès maintenant, car HACS l'exige dans le manifeste (https://hacs.xyz/docs/publish/integration/). Cela évitera de retoucher le manifeste en P4.
- `integration_type: service` : un service unique, ni appareil ni hub.
- `iot_class: local_push` : les données sont locales et les changements sont poussés aux clients (WebSocket, entités) sans interrogation périodique.
- `dependencies` reste vide en P1-a. d03 et d04 y ajouteront `websocket_api`, `frontend`, `http` et peut-être `person`.

#### Étape 3 : `const.py`

- `DOMAIN = "kanban_familial"`, `TITRE_ENTREE = "Kanban familial"`.
- `STORAGE_KEY = DOMAIN` (fichier `.storage/kanban_familial`, comme dans la conception, section 5), `STORAGE_VERSION = 1`, `STORAGE_MINOR_VERSION = 1`.
- Énumérations (`StrEnum`) :
  - `Statut` : `idee`, `a_faire`, `en_cours`, `en_attente`, `fait` ;
  - `Priorite` : `basse`, `normale`, `haute` ;
  - `Role` : `parent`, `enfant` ;
  - `RegleAuto` : `parent`, `enfant`, `tous` ;
  - `BaseRecurrence` : `dates_fixes`, `apres_fin` ;
  - `ModeQui` : `tour_de_role`, `ensemble`, `premier` ;
  - `TypeFin` : `jamais`, `le`, `apres`.
- Identifiants fixes des groupes par défaut : `GROUPE_PARENTS = "parents"`, `GROUPE_ENFANTS = "enfants"`, `GROUPE_TOUT_LE_MONDE = "tout_le_monde"`.
- `GROUPES_PAR_DEFAUT` : liste de tuples `(id, nom, regle_auto)`.
- `PROJETS_PAR_DEFAUT` (voir l'hypothèse H3) :

  | id | nom | icône | couleur |
  |---|---|---|---|
  | `quotidien` | Quotidien | `mdi:calendar-check` | `#4f46e5` |
  | `maison` | Maison | `mdi:home` | `#b45309` |
  | `vacances` | Vacances | `mdi:beach` | `#0891b2` |
  | `ecole` | École | `mdi:school` | `#65a30d` |

  Les couleurs sont celles de la maquette Parametres. `mdi:beach` vient de la conception, section 6.
- `REGLAGES_PAR_DEFAUT` : voir CA17.

#### Étape 4 : `exceptions.py`

Toutes ces exceptions héritent de `homeassistant.exceptions.HomeAssistantError`, pour que d03 et P2 puissent les renvoyer telles quelles :
- `KanbanError` ;
- `ErreurValidation(KanbanError)`, avec un attribut `champ` ;
- `ElementIntrouvable(KanbanError)`, avec `collection` et `id` ;
- `ConflitReference(KanbanError)` : suppression refusée parce que l'élément est référencé, ou groupe par défaut ;
- `VersionStockageIncompatible(KanbanError)`.

#### Étape 5 : `models.py`

Des dataclasses (`slots=True`, `kw_only=True`). En mémoire, elles utilisent des types natifs (`date`, `time`, `datetime` UTC). Chacune a deux méthodes :
- `as_dict()` renvoie du JSON simple : dates ISO `YYYY-MM-DD`, heures `HH:MM`, horodatages ISO 8601 avec fuseau ;
- `from_dict(d)` lit ce format.

Toute la conversion est centralisée ici.

| Classe | Champs (type, défaut) |
|---|---|
| `Membre` | `id: str`, `prenom: str`, `role: Role`, `couleur: str`, `avatar: str \| None = None` (None = initiales, sinon `mdi:…`, `https://…`, `/local/…` ou `/api/image/…` ; voir `valider_avatar`), `person: str \| None = None`, `utilisateur_id: str \| None = None` |
| `Groupe` | `id: str`, `nom: str`, `regle_auto: RegleAuto \| None = None`, `membres: list[str] = []` (stocké seulement si `regle_auto is None`) |
| `Projet` | `id: str`, `nom: str`, `icone: str`, `couleur: str`, `archive: bool = False` |
| `Echeance` | `date: date`, `heure: time \| None = None` |
| `Attente` | `motif: str`, `relance_le: date \| None = None` |
| `Ticket` | `id`, `titre`, `description = ""`, `projet`, `statut = a_faire`, `assignes = []`, `groupe = None`, `priorite = normale`, `echeance: Echeance \| None`, `etiquettes = []`, `attente: Attente \| None`, `ordre: float`, `recurrence_id: str \| None`, `occurrence: int \| None`, `cree_par: str \| None`, `cree_le`, `maj_le`, `fait_le: datetime \| None` |
| `QuiRecurrence` | `mode: ModeQui`, `membres: list[str] = []` (ordre de rotation pour `tour_de_role`) |
| `FinRecurrence` | `type: TypeFin = jamais`, `date: date \| None`, `nombre: int \| None` |
| `ModeleTicket` | `titre`, `projet`, `description = ""`, `priorite = normale`, `etiquettes = []`, `groupe = None`, `heure: time \| None = None` |
| `RegleRecurrence` | `id`, `regle: str`, `debut: date`, `base`, `qui: QuiRecurrence`, `fin: FinRecurrence`, `modele: ModeleTicket`, `derniere_occurrence: int = 0`, `active: bool = True`, `cree_par`, `cree_le`, `maj_le` |
| `Reglages` | les 6 clés de CA17 |

Fonctions de validation **pures**, sans `hass`, qui lèvent `ErreurValidation` :
- `valider_couleur` : regex `^#[0-9a-fA-F]{6}$` ;
- `valider_icone` : `^mdi:[a-z0-9-]+$` ;
- `valider_person` : `^person\.[a-z0-9_]+$` ;
- `valider_rrule` : découpage `CLE=VALEUR;…` selon la sous-partie retenue (CA15), jours `MO..SU`, `BYMONTHDAY` entre 1 et 31 ou égal à -1 ;
- le nettoyage des étiquettes.

Les validations qui demandent l'état global (références, unicité) sont dans `manager.py`.

Pour valider les RRULE, on n'ajoute **aucune dépendance** (`requirements: []`). `python-dateutil` ou `ical` arriveront en P3 si la génération en a besoin.

#### Étape 6 : `storage.py`

```python
class KanbanStore(Store[dict[str, Any]]):
    async def _async_migrate_func(self, old_major_version, old_minor_version, old_data): ...

MIGRATIONS: dict[tuple[int, int], Callable[[dict], dict]] = {}   # version cible -> étape

def creer_store(hass) -> KanbanStore:
    return KanbanStore(hass, STORAGE_VERSION, STORAGE_KEY,
                       private=True, atomic_writes=True,
                       minor_version=STORAGE_MINOR_VERSION)
```

Signature du constructeur dans HA 2026.2.3 : `Store(hass, version, key, private=False, *, atomic_writes=False, encoder=None, minor_version=1, read_only=False, serialize_in_event_loop=True)`. Source : https://github.com/home-assistant/core/blob/2026.2.3/homeassistant/helpers/storage.py.

- Au chargement, si `version` ou `minor_version` diffère, HA appelle `_async_migrate_func(old_major_version, old_minor_version, old_data)` puis réécrit le résultat. Si la fonction lève `NotImplementedError`, HA relance l'erreur quand la version majeure diffère et garde les données telles quelles quand seule la mineure diffère (même source).
- Il n'y a **pas de page dédiée au Store** dans la documentation développeur. La référence est le code source, plus deux billets : « Generic Store » (https://developers.home-assistant.io/blog/2022/07/08/generic-store) et « Storage helper: opt-in serialize in executor » (https://contributors.home-assistant.io/blog/2025/11/25/storage-helper-opt-in-serialize-in-executor). On garde `serialize_in_event_loop=True`, la valeur par défaut.

Logique de `_async_migrate_func` :
1. si `old_major > STORAGE_VERSION`, lever `VersionStockageIncompatible` (CA8c) ;
2. si `old_major == STORAGE_VERSION` et `old_minor > STORAGE_MINOR_VERSION`, renvoyer `old_data` tel quel (CA8b) ;
3. sinon, appliquer dans l'ordre croissant chaque étape `MIGRATIONS[(maj, min)]` dont la version cible est strictement supérieure à `(old_major, old_minor)` et inférieure ou égale à la version courante. S'il manque une étape pour changer de version majeure, lever `VersionStockageIncompatible` (CA8a et CA8d).

**Important pour les tests :** lire `STORAGE_VERSION`, `STORAGE_MINOR_VERSION` et `MIGRATIONS` **au moment de l'appel** (attributs du module), et non les figer à l'import. Le test du mécanisme pourra ainsi les remplacer par `monkeypatch`.

`async_load()` renvoie `None` si le fichier n'existe pas : c'est le cas du premier démarrage (CA6).

`private=True` restreint les droits du fichier. `atomic_writes=True` écrit dans un fichier temporaire puis le renomme, ce qui protège les données familiales d'une coupure en pleine écriture.

Format du fichier (`data`) :
```json
{
  "membres":     { "<id>": { ...Membre.as_dict() } },
  "groupes":     { "parents": {...}, "enfants": {...}, "tout_le_monde": {...} },
  "projets":     { "quotidien": {...}, ... },
  "tickets":     { "<hex>": {...} },
  "recurrences": { "<hex>": {...} },
  "reglages":    { ... }
}
```
Ce sont des dictionnaires indexés par `id`. Leur ordre d'insertion, conservé par Python et par JSON, donne l'ordre d'affichage des membres et des projets.

#### Étape 7 : `manager.py`

Classe `KanbanManager(hass, store)`.

**Chargement : `async_load()`**
- Lit le Store. Au premier démarrage, il construit les valeurs par défaut et les sauvegarde tout de suite (CA6).
- Sinon, il désérialise les données puis normalise : groupes par défaut, réglages manquants (CA9). Il sauvegarde si la normalisation a changé quelque chose.

**Lecture, synchrone**
- `membres()`, `membre(id)`, de même pour `groupes`, `projets`, `tickets` et `recurrences` ;
- `reglages()` ;
- `membres_du_groupe(groupe_id) -> list[Membre]`, calculé pour les groupes par défaut (CA11) ;
- `membre_par_utilisateur(user_id) -> Membre | None` : utile à d03, cela ne coûte qu'une ligne.

**Écriture, asynchrone**

Chaque méthode valide tout, puis applique le changement sans `await` entre la validation et l'application, puis attend `await store.async_save(self._serialiser())`. Une erreur de validation laisse l'état intact.

| Collection | Méthodes et règles |
|---|---|
| Membres | `async_creer_membre(prenom, role, couleur, avatar=None, person=None, utilisateur_id=None)`, `async_modifier_membre(id, **changements)`, `async_supprimer_membre(id)` (nettoyage, CA16) |
| Groupes | `async_creer_groupe(nom, membres)` (groupe libre), `async_modifier_groupe(id, nom=…, membres=…)` (refus de `membres` et de `regle_auto` sur un groupe par défaut), `async_supprimer_groupe(id)` |
| Projets | `async_creer_projet(nom, icone, couleur)`, `async_modifier_projet(id, …)` (dont `archive`), `async_supprimer_projet(id)` (`ConflitReference` s'il est référencé) |
| Tickets | `async_creer_ticket(titre, projet, **champs)`, `async_modifier_ticket(id, **changements)` (invariants de CA14), `async_supprimer_ticket(id)` |
| Règles | `async_creer_recurrence(...)`, `async_modifier_recurrence(id, …)`, `async_supprimer_recurrence(id)` |
| Réglages | `async_modifier_reglages(**changements)` |

Autres règles :
- Les champs inconnus passés à `modifier` sont refusés (`ErreurValidation`). Les champs gérés par l'intégration (`id`, `cree_le`, `maj_le`, `fait_le`, `derniere_occurrence`) ne sont pas modifiables de l'extérieur.
- Identifiants :
  - membres, groupes libres et projets : `homeassistant.util.slugify(nom)`, avec un suffixe `_2`, `_3`… en cas de collision, y compris avec les identifiants par défaut ;
  - tickets et règles : `uuid.uuid4().hex`.
- Horodatages : `homeassistant.util.dt.utcnow()`. Dans les tests, ils sont figés avec la fixture `freezer` (le plugin fournit `pytest-freezer`) ou contrôlés par encadrement.
- `ordre` vaut `max(ordre des tickets du même statut) + 1.0`, ou `1.0` si la colonne est vide. Le type `float` permettra à d04 d'insérer un ticket entre deux autres.

**Choix d'une sauvegarde immédiate plutôt qu'un `async_delay_save`**

À l'échelle d'une famille, quelques centaines de tickets, réécrire le fichier entier coûte peu. Rien n'est en attente au déchargement, donc il n'y a pas de vidage à gérer, et les tests restent simples. Le verrou d'écriture interne du Store sérialise les écritures concurrentes. Si un jour cela pèse, on passera à `async_delay_save` (signature `async_delay_save(data_func, delay=0)`, même source).

#### Étape 8 : `__init__.py`

```python
type KanbanConfigEntry = ConfigEntry[KanbanManager]

async def async_setup_entry(hass, entry: KanbanConfigEntry) -> bool:
    manager = KanbanManager(hass, creer_store(hass))
    try:
        await manager.async_load()
    except VersionStockageIncompatible as err:
        raise ConfigEntryError(...) from err   # pas de nouvelle tentative, fichier intact
    entry.runtime_data = manager
    return True

async def async_unload_entry(hass, entry: KanbanConfigEntry) -> bool:
    return True
```
- Le motif `entry.runtime_data` avec un alias de type qui se termine par `ConfigEntry` est décrit dans « Store runtime data inside the config entry », https://developers.home-assistant.io/blog/2024/04/30/store-runtime-data-inside-config-entry. HA nettoie `runtime_data` au déchargement.
- Pas de `async_setup`, donc pas de `CONFIG_SCHEMA` à déclarer en P1-a. **Note pour d03 :** si l'enregistrement des commandes WebSocket se fait dans `async_setup`, il faudra ajouter `CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)`.
- Pas de `PLATFORMS` en P1-a.
- Pas de `async_remove_entry` : supprimer l'intégration **ne supprime pas** les données (hypothèse H5).

#### Étape 9 : `config_flow.py`

```python
class KanbanFamilialConfigFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1
    async def async_step_user(self, user_input=None) -> ConfigFlowResult:
        if user_input is not None:
            return self.async_create_entry(title=TITRE_ENTREE, data={})
        return self.async_show_form(step_id="user")
```
- Comme `single_config_entry` est actif, `ConfigEntriesFlowManager.async_init` interrompt lui-même un deuxième flux avec `reason="single_instance_allowed"`. Aucun code n'est nécessaire dans le flux. Source : https://github.com/home-assistant/core/blob/2026.2.3/homeassistant/config_entries.py.
- Page de référence : « Config flow », https://developers.home-assistant.io/docs/config_entries_config_flow_handler, devenue https://contributors.home-assistant.io/core/integrations/config-flow/.
- `VERSION = 1` est la version de l'entrée de configuration. Elle est indépendante de la version du Store.

#### Étape 10 : `translations/en.json` et `translations/fr.json`

```json
{
  "config": {
    "step": { "user": { "title": "Kanban familial", "description": "…" } },
    "abort": { "single_instance_allowed": "…" }
  }
}
```
Une intégration maison n'utilise pas `strings.json` : elle livre ses fichiers dans `translations/`. `en.json` est obligatoire et complet, et les références `[%key:…%]` n'y fonctionnent pas. hassfest vérifie `translations/en.json`. Source : « Integration translations », https://developers.home-assistant.io/docs/internationalization/custom_integration, devenue https://contributors.home-assistant.io/core/integrations/translations/.

#### Étape 11 : les tests (voir la section 5)

- **`tests/common.py`**, compatibilité entre les deux paquets de test :
  ```python
  try:
      from pytest_homeassistant.common import MockConfigEntry
  except ImportError:
      from pytest_homeassistant_custom_component.common import MockConfigEntry
  ```
  *Révisé le 28/11/2026 (voir R1) :* le repli est supprimé ; `tests/common.py` importe seulement `from pytest_homeassistant.common import MockConfigEntry`.
- **`tests/conftest.py`**
  - Une fixture `autouse` qui demande `enable_custom_integrations`. Cette fixture existe dans les deux paquets : obligatoire dans l'ancien, conservée sous le même nom dans le nouveau.
  - Des fabriques de données neutres (« Parent A », « Parent B », « Enfant 1 », « Enfant 2 »).
  - Une fixture `entree_chargee` qui ajoute un `MockConfigEntry(domain=DOMAIN)`, appelle `hass.config_entries.async_setup` et renvoie l'entrée.
- Le stockage est simulé par la fixture `hass_storage` (« Fixture to mock storage », `plugins.py` de 0.13.316 : https://github.com/MatthewFlamm/pytest-homeassistant-custom-component/blob/0.13.316/src/pytest_homeassistant_custom_component/plugins.py).
  - Pour simuler un fichier existant, on préremplit `hass_storage["kanban_familial"] = {"version": …, "minor_version": …, "key": "kanban_familial", "data": …}`.
  - Pour vérifier une écriture, on lit `hass_storage["kanban_familial"]` après `await hass.async_block_till_done()`.

#### Étape 12 : `.github/workflows/ci.yml`

```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]
  workflow_dispatch:

jobs:
  tests:
    runs-on: ubuntu-latest
    defaults: { run: { working-directory: developpement } }
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-python@v6
        with: { python-version: "3.14", cache: pip, cache-dependency-path: developpement/requirements_test.txt }
      - run: pip install -r requirements_test.txt
      - run: ruff check . && ruff format --check .
      - run: pytest -v

  hassfest:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - run: mkdir -p "$RUNNER_TEMP/hassfest" && cp -r developpement/custom_components "$RUNNER_TEMP/hassfest/"
      - name: hassfest sur une copie de custom_components/
        run: docker run --rm -v "$RUNNER_TEMP/hassfest:/github/workspace" ghcr.io/home-assistant/hassfest
```

*Révisé le 28/11/2026 (voir R1) :* un seul job de tests, bloquant, sur Python 3.14. Le job `tests-ha-actuelle` et `requirements_test_ha_actuelle.txt` sont supprimés ; `-p no:respx` est dans `addopts` de `pyproject.toml`, donc absent de la ligne `pytest -v`.

Pourquoi ne pas utiliser l'action `home-assistant/actions/hassfest@master` :
- Cette action monte la racine du dépôt dans le conteneur `ghcr.io/home-assistant/hassfest` et n'accepte aucune entrée (https://github.com/home-assistant/actions, `hassfest/action.yml`).
- Le point d'entrée de l'image cherche les manifestes dans `custom_components/*/manifest.json` et `./manifest.json` du répertoire courant, et sort en erreur s'il n'en trouve aucun (`script/hassfest/docker/entrypoint.sh`).
- Le répertoire courant est `WORKDIR /github/workspace` (`script/hassfest/docker/Dockerfile`, dépôt `home-assistant/core`).

On monte donc une copie de `developpement/custom_components/` (dans `$RUNNER_TEMP/hassfest/`) à la place de `/github/workspace` : hassfest y trouve `custom_components/kanban_familial/manifest.json` sans que le code bouge. *Révisé à la relecture :* la première version montait tout `developpement/`. Les images d'avant août 2026 cherchaient `manifest.json` dans tout le dossier monté, et le panneau (d04, `node_modules/`) en apportera d'autres : la copie isole hassfest de ces fichiers. Les actions sont passées en `checkout@v5` et `setup-python@v6` (Node 24). L'image suit la HA du moment, ce qui correspond aux règles appliquées par HACS et par HA.

`-p no:respx` est recommandé par le README de `pytest-homeassistant`. L'épingle de version (`2026.11.3`) est à mettre à jour à la main. Pas de Dependabot dans ce lot.

#### Étape 13 : `developpement/README.md`

Ajouter une section « Lancer les tests » :
- `python -m venv .venv` dans `developpement/` ;
- `.venv\Scripts\pip install -r requirements_test.txt` ;
- `.venv\Scripts\pytest`.

Préciser le couple Python/HA retenu et renvoyer au risque R2 pour Windows.

---

## 5. Tests attendus

| CA | Fichier | Tests |
|---|---|---|
| CA1 | CI `hassfest` ; `test_init.py` | Job hassfest vert. `test_manifeste` : charge `manifest.json`, vérifie la présence et les valeurs des clés, et que `list(keys) == ["domain", "name"] + sorted(le reste)`. |
| CA2 | `test_config_flow.py` | `test_flux_utilisateur_cree_une_entree` : `flow.async_init(DOMAIN, context={"source": SOURCE_USER})` donne `FlowResultType.FORM` et `step_id == "user"` ; `async_configure(flow_id, {})` donne `CREATE_ENTRY`, `title == "Kanban familial"`, `data == {}`. `test_traductions` : `en.json` et `fr.json` contiennent les mêmes clés, dont `config.abort.single_instance_allowed`. |
| CA3 | `test_config_flow.py` | `test_une_seule_instance` : avec un `MockConfigEntry` déjà ajouté, le flux donne `ABORT` avec `reason == "single_instance_allowed"`, et `len(hass.config_entries.async_entries(DOMAIN)) == 1`. |
| CA4 | `test_init.py` | `test_setup_charge_le_manager` : état `LOADED`, `isinstance(entry.runtime_data, KanbanManager)`. |
| CA5 | `test_init.py` | `test_unload_puis_reload_conserve_les_donnees` : crée un membre et un ticket, `async_unload` donne `True` et `NOT_LOADED`, `hass_storage` contient toujours les données ; `async_setup` de nouveau, le manager retrouve les mêmes objets (égalité de `as_dict()`). |
| CA6 | `test_storage.py` | `test_premier_demarrage` : `hass_storage` vide, après le setup `hass_storage[KEY]["version"] == 1`, `["minor_version"] == 1`, groupes `parents`/`enfants`/`tout_le_monde` avec leur `regle_auto`, 4 projets, réglages par défaut, `membres == tickets == recurrences == {}`. |
| CA7 | `test_storage.py` | `test_aller_retour_complet` (paramétré par collection) : on crée des objets avec tous les champs remplis (dont `echeance` avec heure, `attente.relance_le`, nom « École »), on recharge l'entrée, on compare. `test_chaque_mutation_est_ecrite` : après chaque `async_*`, le contenu de `hass_storage` reflète le changement sans recharger. |
| CA8 | `test_storage.py` | (a) `test_migration_appliquee` : monkeypatch `STORAGE_MINOR_VERSION = 2` et `MIGRATIONS = {(1, 2): étape qui ajoute une clé}`, préremplissage en 1.1 ; après le setup, la clé est là et `hass_storage[KEY]["minor_version"] == 2`. (b) `test_mineure_plus_recente_acceptee` : préremplissage en 1.5, setup `LOADED`, données intactes. (c) `test_majeure_plus_recente_refusee` : préremplissage en 2.1, état `SETUP_ERROR`, `hass_storage[KEY]` strictement égal au contenu initial (copie profonde avant le test). (d) `test_etape_manquante` : monkeypatch `STORAGE_VERSION = 2` sans étape, préremplissage en 1.1, état `SETUP_ERROR`. Tests unitaires de `_async_migrate_func` (ordre d'application de deux étapes, `(1,2)` puis `(1,3)`). |
| CA9 | `test_storage.py` | `test_normalisation` : préremplissage sans le groupe `enfants` et sans `archiver_fait_apres_jours`. Après le setup, les deux sont rétablis et un membre existant n'a pas changé. |
| CA10 | `test_models.py`, `test_manager.py` | Validations paramétrées : prénom vide, rôle `admin`, couleur `rouge`, `person` = `sensor.x`, `utilisateur_id` déjà pris. Chacun lève `ErreurValidation` et ne change pas l'état. Identifiants : « Enfant 1 » donne `enfant_1`, un deuxième « Enfant 1 » donne `enfant_1_2`. Renommer ne change pas l'`id`. |
| CA11 | `test_manager.py` | `test_groupes_calcules` : Parent A, Enfant 1 et Enfant 2 donnent parents = [A], enfants = [1, 2], tout_le_monde = [A, 1, 2]. Passer Enfant 2 en parent le déplace. Le fichier ne contient aucune liste `membres` pour les groupes par défaut. Supprimer `enfants`, ou changer ses membres ou sa règle, lève `ConflitReference` ou `ErreurValidation`. Le renommer fonctionne. Un groupe libre refuse un membre inconnu et dédoublonne. |
| CA12 | `test_manager.py` | Icône `beach` (sans `mdi:`) refusée. Supprimer `maison` avec un ticket lève `ConflitReference`. Archiver fonctionne. Supprimer un projet sans référence fonctionne. « École » donne l'`id` `ecole`, et un projet créé « Maison » donne `maison_2`. |
| CA13 | `test_manager.py` | `test_ticket_valeurs_par_defaut` (heure figée par `freezer`) : tous les champs de CA13. Deux tickets `a_faire` reçoivent les ordres 1.0 et 2.0. |
| CA14 | `test_manager.py` | Validations paramétrées (une ligne par cas de CA14). `test_fait_le` : passage en `fait`, `fait_le` = maintenant ; retour en `en_cours`, `fait_le` None. `test_attente` : `en_attente` sans motif refusé ; avec motif accepté ; retour en `a_faire`, `attente` None. `test_maj_le_avance`. `test_changement_de_colonne_met_en_fin`. `test_etiquettes_nettoyees`. |
| CA15 | `test_models.py`, `test_manager.py` | `valider_rrule` paramétré. Acceptées : `FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,TH`, `FREQ=MONTHLY;BYMONTHDAY=5`, `FREQ=DAILY;INTERVAL=2`. Refusées : `FREQ=YEARLY`, `INTERVAL=0`, `BYDAY=XX`, `BYDAY` avec DAILY, `COUNT=3`, `UNTIL=…`, clé inconnue, chaîne vide. `apres_fin` avec `BYDAY` refusé. `tour_de_role` sans membre refusé. `fin.type = le` sans date, ou `apres` sans nombre ≥ 1, refusé. Un ticket avec `recurrence_id` connu et `occurrence = 1` est accepté ; un `recurrence_id` inconnu est refusé. Créer une règle ne crée aucun ticket. |
| CA16 | `test_manager.py` | `test_supprimer_membre_nettoie` : le membre disparaît des `assignes`, du groupe libre et de `qui.membres` ; `cree_par` reste. `test_supprimer_groupe_libre_nettoie`. `test_supprimer_regle_detache_les_tickets`. |
| CA17 | `test_manager.py` | Valeurs par défaut. `limite_en_cours = 0` refusé. `archiver_fait_apres_jours = "14"` (chaîne) refusé. Une mise à jour valide est persistée. |
| CA18 | local et CI | Sortie de `pytest -v` en local (Python 3.14.10) et job `tests` vert sur la PR. |
| CA19 | CI | La PR montre les deux jobs bloquants, `tests` et `hassfest`, verts. |
| CA20 | `test_donnees_neutres.py` | Parcourt `custom_components/` et `tests/` (sauf ce fichier) et vérifie qu'aucun des prénoms d'exemple n'apparaît (recherche insensible à la casse et aux accents, sur des mots entiers). La liste des prénoms à exclure est construite dans ce seul fichier. |

---

## 6. Risques et questions ouvertes

**R1. Python 3.13 impose une HA de février 2026, et le paquet de test retenu est déprécié.**
- La dernière version de HA compatible avec Python 3.13 est 2026.2.3. Le paquet de test qui lui correspond est `pytest-homeassistant-custom-component==0.13.316`.
- La HA de la maison est très probablement en 2026.11, sur Python 3.14.
- Le README de `pytest-homeassistant-custom-component` annonce que le paquet est « now broken » et renvoie vers `pytest-homeassistant`, le paquet officiel du cœur (https://github.com/MatthewFlamm/pytest-homeassistant-custom-component). Ce paquet officiel n'existe qu'à partir de HA 2026.11 et exige Python ≥ 3.14.2.
- Écart possible : une API utilisée par l'intégration pourrait changer de comportement ou être dépréciée entre 2026.2 et 2026.11.
- *Hypothèse retenue :*
  - on respecte le brief, avec Python 3.13 et `pytest-homeassistant-custom-component==0.13.316` comme référence bloquante ;
  - on ajoute le job `tests-ha-actuelle`, non bloquant, sur Python 3.14 avec `pytest-homeassistant==2026.11.3`, pour voir les écarts ;
  - le code n'utilise que des API présentes dans les deux versions : `Store`, `ConfigFlow`, `runtime_data`, `single_config_entry`, `ConfigEntryError`.
- **Question pour l'utilisateur :** passer dès maintenant à Python 3.14 et au paquet officiel, ce qui demande d'installer Python 3.14 sur le poste, et faire de la HA actuelle la référence ? Quelle version de HA tourne à la maison ?
- *Tranché le 28/11/2026 par l'utilisateur :* Python passe en 3.14. La référence bloquante devient Python 3.14 (au moins 3.14.2) avec le paquet officiel `pytest-homeassistant==2026.11.3`, qui épingle HA 2026.11.3. L'ancien paquet `pytest-homeassistant-custom-component` et la référence Python 3.13 / HA 2026.2.3 sont abandonnés, ainsi que `requirements_test_ha_actuelle.txt` et le job non bloquant `tests-ha-actuelle` : il ne reste qu'un fichier `requirements_test.txt` et un job de tests bloquant. `-p no:respx` passe dans `addopts` de `pyproject.toml`, et `tests/common.py` n'importe plus que `pytest_homeassistant`.

**R2. Tests sous Windows.**
- HA ne prend pas Windows en charge officiellement. Une partie de l'outillage de test suppose Linux (modules Unix comme `fcntl`, sockets). Je n'ai pas pu confirmer que `pytest-homeassistant-custom-component` 0.13.316 s'installe et tourne sous Windows.
- *Hypothèse retenue :* le développeur essaie dans `developpement/.venv`. En cas d'échec à l'installation ou à l'import, la **CI Linux fait foi** pour CA18. Il note l'erreur exacte dans la PR et propose WSL2 pour la suite, sans rien installer sur le système.
- *Constaté pendant le lot :* les tests tournent sous Windows, au prix de contournements rangés dans `developpement/outils/windows/` et chargés seulement à la demande (`PYTHONPATH=outils/windows … -p shim_windows_pytest`, jamais en CI) : `lru-dict` 1.4.1 au lieu de 1.3.0 (pas de roue Windows cp313), modules `fcntl` et `resource` vides, blocage des sockets de pytest-socket désactivé en local. WSL2 n'a pas été nécessaire. La CI Linux reste la référence, notamment pour la détection d'accès réseau.
- *Révisé le 28/11/2026 (passage à Python 3.14, voir R1) :* `lru-dict` 1.4.1 s'installe désormais en roue binaire, sans remplacement : le script `outils/windows/installer_dependances.py` est supprimé et l'installation se fait par `pip install -r requirements_test.txt`. Il reste les modules `fcntl` et `resource` vides et le plugin `shim_windows_pytest` (`PYTHONPATH=outils/windows … -p shim_windows_pytest`).

**R3. hassfest hors de la racine.**
- Le montage de `developpement/` dans le conteneur repose sur le `WORKDIR` et le script d'entrée actuels de l'image hassfest, qui ne font pas partie d'une interface documentée.
- *Hypothèse retenue :* c'est acceptable. Si l'image change, le job échouera bruyamment, sans faux positif. On le reverra en P4 avec le zip HACS.
- *Révisé à la relecture :* on ne monte plus tout `developpement/`, mais une copie de `developpement/custom_components/` seule (voir l'étape 12), pour que d'autres `manifest.json` (panneau, `node_modules/`) ne soient jamais vus par hassfest. Le job est vert en CI (« Invalid integrations: 0 »).

**R4. Récurrence, champ seulement : collection séparée plutôt que champ imbriqué.**
- Le brief dit « le champ seulement ». La conception décrit le champ `recurrence` du ticket comme « → Règle de récurrence (facultative), numéro d'occurrence ». La règle survit à chaque carte : une règle, plusieurs tickets successifs.
- *Hypothèse retenue :* une collection `recurrences` et deux champs sur le ticket, `recurrence_id` et `occurrence`. Rien n'est généré ou calculé ; `prochaine` sera ajouté en P3 par migration mineure. La règle « une carte ouverte à la fois » n'est pas imposée par le stockage en P1-a : c'est P3 qui la portera.

**R5. Sous-ensemble de RRULE.**
- La validation est faite à la main, sans dépendance, et limitée à ce que proposent les maquettes. P3 pourra avoir besoin d'une bibliothèque, `python-dateutil` ou `ical`.
- *Hypothèse retenue :* le sous-ensemble suffit pour le lot. Si P3 adopte une bibliothèque, la validation s'alignera sur elle.

**R6. Membre lié à HA : `person` et `utilisateur_id`.**
- Une `person` peut exister sans compte, et un compte sans `person`. La maquette montre aussi un enfant « pas de compte Home Assistant ».
- Pour les droits (d03), il faut retrouver le membre à partir de l'utilisateur de la connexion WebSocket.
- *Hypothèse retenue :* deux champs facultatifs. `person` sert à la présence et aux notifications. `utilisateur_id` sert aux droits et est unique. d03 pourra pré-remplir `utilisateur_id` depuis la `person` choisie. Leur existence réelle dans HA n'est pas vérifiée en P1-a : seuls le format et l'unicité le sont.

*Les hypothèses sont numérotées à partir de H3 (il n’y a pas de H1 ni de H2) ; les numéros sont gardés tels quels car le code et les tests les citent (H4, H5…).*

**H3. Projets par défaut.**
- Le brief cite Quotidien, Maison, Vacances et École sans dire s'il faut les créer d'office.
- *Hypothèse retenue :* on les crée au premier démarrage, avec les couleurs de la maquette. Ils restent modifiables et archivables. Un ticket exige un projet, et l'exemple d'automatisation utilise `projet: quotidien`.

**H4. Ticket avec assignés et groupe à la fois.**
- La maquette FicheTicket dit « ou un groupe ». Le brief dit « assignes (0 à n) et groupe (facultatif) ».
- *Hypothèse retenue :* les deux champs peuvent coexister. Quand quelqu'un prend un ticket de groupe, d03 l'ajoutera aux `assignes`. Aucune exclusion mutuelle en P1-a.

**H5. Suppression de l'intégration.**
- La convention HA est de nettoyer à la suppression de l'entrée (`async_remove_entry`). Ici, ce serait effacer le tableau de la famille.
- *Hypothèse retenue :* on ne supprime pas `.storage/kanban_familial`. Une réinstallation retrouve les données, qui restent aussi dans les sauvegardes. À reconsidérer en P4 (documentation d'installation).

**H6. Membre supprimé et historique.**
- *Hypothèse retenue :* la suppression nettoie les références actives (assignés, groupes, rotation) mais garde `cree_par` comme trace. L'affichage d'un « ancien membre » relève de d04.
- *Complété à la relecture :* tant qu'un id est encore cité dans un `cree_par` (ticket ou règle), il n'est **jamais réattribué** : un nouveau membre de même prénom reçoit un autre slug (`enfant_1_2`), sinon il hériterait des tickets de l'ancien et de ses droits en d03. Un id cité nulle part peut resservir. Le format de stockage ne change pas.
- Si le dernier membre d'une rotation `tour_de_role` est supprimé, la règle est désactivée (`active=False`) ; elle devra être corrigée avant d'être réactivée.

**H7. Rétrogradation de version mineure.**
- Si des données 1.5 sont chargées par du code 1.1, HA les réécrit en 1.1. Les champs inconnus de `from_dict` seraient alors perdus à la prochaine écriture.
- *Hypothèse retenue :* c'est acceptable, car une rétrogradation de l'intégration est un cas marginal. C'est le contrat des versions mineures, qui doivent rester rétrocompatibles.
- *Précisé à la relecture :* HA réécrit le fichier juste après la migration, avant même la validation par l'intégration. Après une rétrogradation puis une remise à niveau, les étapes de migration sont donc rejouées sur des données déjà migrées. D'où deux règles, écrites dans la docstring de `storage.py` : **chaque étape de migration doit être idempotente**, et une version mineure n'ajoute que des champs facultatifs, jamais de valeur d'énumération.

**H8. Fichier de stockage corrompu.** Le comportement de HA face à un JSON illisible n'est pas testé dans ce lot. *Hypothèse retenue :* on se fie au Store de HA. Pas de test dédié.

---

## 7. Sources consultées le 28/11/2026

Les adresses developers.home-assistant.io redirigent désormais vers contributors.home-assistant.io.

- The integration manifest : https://developers.home-assistant.io/docs/creating_integration_manifest, devenue https://contributors.home-assistant.io/core/integrations/manifest/
- Config flow : https://developers.home-assistant.io/docs/config_entries_config_flow_handler, devenue https://contributors.home-assistant.io/core/integrations/config-flow/
- Integration translations : https://developers.home-assistant.io/docs/internationalization/custom_integration, devenue https://contributors.home-assistant.io/core/integrations/translations/
- Store runtime data inside the config entry : https://developers.home-assistant.io/blog/2024/04/30/store-runtime-data-inside-config-entry
- Storage helper, opt-in serialize in executor : https://contributors.home-assistant.io/blog/2025/11/25/storage-helper-opt-in-serialize-in-executor
- Generic Store : https://developers.home-assistant.io/blog/2022/07/08/generic-store
- Code du Store (HA 2026.2.3) : https://github.com/home-assistant/core/blob/2026.2.3/homeassistant/helpers/storage.py
- Interruption `single_instance_allowed` (HA 2026.2.3) : https://github.com/home-assistant/core/blob/2026.2.3/homeassistant/config_entries.py
- Contrôles hassfest du manifeste : https://github.com/home-assistant/core/blob/dev/script/hassfest/manifest.py
- Image hassfest (`entrypoint.sh`, `Dockerfile`) : https://github.com/home-assistant/core/tree/dev/script/hassfest/docker
- Action hassfest : https://github.com/home-assistant/actions
- HACS, exigences pour une intégration : https://hacs.xyz/docs/publish/integration/
- pytest-homeassistant-custom-component (README, PyPI, versions 0.13.316 et 0.13.317) : https://github.com/MatthewFlamm/pytest-homeassistant-custom-component et https://pypi.org/project/pytest-homeassistant-custom-component/
- pytest-homeassistant (paquet officiel) : https://github.com/home-assistant/core/tree/dev/packages/pytest-homeassistant et https://pypi.org/project/pytest-homeassistant/
- homeassistant sur PyPI (Python requis par version) : https://pypi.org/pypi/homeassistant/2026.2.3/json et https://pypi.org/pypi/homeassistant/2026.3.0/json
