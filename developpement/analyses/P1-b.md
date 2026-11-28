# Analyse du lot P1-b : droits parents/enfants et API WebSocket

Lot P1-b du Kanban familial, cartes **d14** (droits vérifiés côté serveur) et **d03** (API WebSocket et temps réel) du suivi.
Analyse rédigée le 28/11/2026 sur la branche `claude/p1b-droits-websocket-6d5ff8`. Celle-ci a été tirée de `main` après la fusion de P1-a, puis rebasée sur `main` (ceb8853, PR #3 fusionnée).

**Version cible unique : HA 2026.11.3.** Les tests tournent sous Python 3.14 avec `pytest-homeassistant==2026.11.3`. La CI a deux jobs bloquants, `tests` et `hassfest` (`developpement/README.md`, `pyproject.toml`, `.github/workflows/ci.yml`). Aucune compatibilité avec HA 2026.2 n'est recherchée.

Sources lues :
- `developpement/brief-P1-b.md` en entier, y compris le résumé des échanges avec l'utilisateur ;
- `CLAUDE.md` et `developpement/README.md` ;
- `developpement/analyses/P1-a.md` ;
- le code de P1-a (`custom_components/kanban_familial/*.py`, `tests/*.py`, `.github/workflows/ci.yml`) ;
- `conception/conception.html`, sections 2 (Process), 5 (Architecture), 6 (Données) et 8 (Droits, mise à jour le 28/11/2026) ;
- le code de HA 2026.11.3 sur GitHub (étiquette `2026.11.3` : websocket_api, auth, config_entries, selector, plugin `pytest-homeassistant`), le paquet `probatio` installé dans `developpement/.venv` (en cours de reconstruction en 3.14) et la documentation officielle (section 8).

**Prénoms.** Les prénoms d'exemple des maquettes sont interdits dans `custom_components/` et `tests/` par le test CA20 de P1-a (`tests/test_donnees_neutres.py`). Ce test bloque précisément les cinq prénoms que cite le brief. Cette analyse et les tests utilisent donc le jeu neutre déjà en place (`tests/common.py`, `MEMBRES_NEUTRES`) : **Parent A** et **Parent B** (parents), **Enfant 1** et **Enfant 2** (enfants). Les utilisateurs HA de test s'appellent « Tablette », « Admin » et « Invité ».

---

## 1. Contexte

Le principe : **le panneau masque, l'intégration refuse.** Le panneau Lit (d04) ne viendra qu'au lot suivant. Ce lot fournit l'API qu'il appellera, avec les droits déjà appliqués côté serveur. Chaque commande doit donc savoir qui l'appelle : c'est pourquoi d14 et d03 sont faits ensemble (brief, « Le lot P1-b »).

| Décision qui s'applique | Source |
|---|---|
| Matrice des droits parent/enfant (proposer, valider, créer, déplacer, prendre, modifier, gérer) | conception, section 8 ; brief |
| Création directe par un enfant : réglable, **désactivée par défaut** ; si désactivée, le ticket arrive en `idee` et un parent le valide | utilisateur, 28/11/2026 (carte c07) ; brief, décision 1 |
| Sur ses tickets, un enfant peut **seulement les déplacer** (statut avec motif pour « En attente », ordre) et **prendre** un ticket de son groupe ; titre, description, échéance, étiquettes, priorité et assignés restent aux parents | utilisateur, 28/11/2026 ; brief, décision 2 |
| Seuls les parents ont un compte HA ; les enfants sont des membres sans compte | utilisateur, 28/11/2026 ; conception, section 8 |
| La tablette murale est un **écran partagé** : compte HA dédié non administrateur, **déclaré dans les options de l'intégration**, droits d'un enfant, actions au nom de l'enfant choisi | utilisateur, 28/11/2026 ; conception, section 8 ; brief, décision 4 |
| Utilisateur non lié et non écran : un admin HA est traité comme un parent, les autres ne font que lire | conception, section 8 ; brief |
| Appels du système sans utilisateur : comme un parent, mais seulement en P2 (non exposés ici) | brief |
| Motif obligatoire pour « En attente » ; seul un parent fait passer `idee` → `a_faire` ; limite d'en-cours optionnelle, désactivée par défaut, reportable | brief ; conception, section 2 (la limite est tranchée par Q3, ligne suivante) |
| **Q1** : tout parent gère membres, groupes, projets et réglages, administrateur HA ou non ; **Q2** : un enfant rend au groupe un ticket qu'il a pris lui-même, tant qu'il est à faire ; **Q3** : limite d'en-cours pour les enfants seulement, **active par défaut à 3**, appliquée par le serveur, réglable par un parent | utilisateur, 28/11/2026 (sections 7 et 9.6) |
| Écrans : tablette 10 pouces allumée en permanence et téléphones (Companion), donc plusieurs abonnés et des reconnexions fréquentes | utilisateur, 28/11/2026 ; brief, d03 |
| Événements bus, services et entités en P2 : prévoir un point unique de publication | brief |
| Schémas des messages validés avec voluptuous, comme dans le cœur | brief |
| Référence de test unique : Python 3.14 et `pytest-homeassistant==2026.11.3` (HA 2026.11.3) ; deux jobs bloquants, `tests` et `hassfest` | orchestrateur (après la PR #3) ; `developpement/README.md` |

---

## 2. Périmètre

### Dans le lot

1. **Résolution de l'acteur** de chaque commande : parent, enfant, écran partagé, lecteur (section 3.1).
2. **Option « écrans partagés »** dans les options de l'entrée (flux d'options HA, réservé aux administrateurs).
3. **Application des droits et des règles du process**, côté serveur, sur chaque commande d'écriture (sections 3.3 à 3.5).
4. **API WebSocket** : 22 commandes `kanban_familial/...`, plus le désabonnement par la commande standard `unsubscribe_events` (section 5.4).
5. **Abonnement temps réel** : instantané complet, puis lots de changements ; désabonnement à la fermeture et au déchargement de l'entrée.
6. **Concurrence** : un numéro de version par ticket, obligatoire dans toute commande qui vise un ticket existant.
7. **Archivage des tickets** (commandes `archiver` et `ecarter`) : nouveau champ `archive_le`.
8. **Point unique de publication des changements** dans le gestionnaire, sur lequel P2 se branchera.
9. **Migration du Store 1.1 → 1.2** : champs `version`, `archive_le` et `pris_par` des tickets ; limite d'en-cours activée (Q3).
10. **Rendre un ticket pris** (`ticket/rendre`, Q2) et **limite d'en-cours des enfants** (Q3), décidés par l'utilisateur le 28/11/2026.
11. **Tests** et CI verte (jobs `tests` et `hassfest`).

### Hors lot

| Élément | Lot |
|---|---|
| Panneau Lit, vues, fiche ticket, écran Paramètres | d04, d05, d06, d07 |
| Entités `todo`/`sensor`/`calendar`, services `create_ticket`…, événements bus `kanban_familial_ticket_*`, notifications | P2 (ils se brancheront sur `KanbanManager.ecouter`, section 5.7) |
| Appels du système sans utilisateur (services, automatisations) traités comme un parent | P2 |
| Archivage **automatique** des tickets faits après N jours (`archiver_fait_apres_jours`) | P2 (`archive_done`) ; seul l'archivage manuel est fait ici |
| Effet du réglage `boite_a_idees` | P3 (« boîte à idées avec validation », conception section 10) |
| Commandes WebSocket des **règles de récurrence** ; génération des occurrences | P3 (la règle n'a d'utilité qu'avec la génération) |
| Mode enfants, étoiles | P3 |
| Filtres côté serveur (projet, membre, groupe) dans la lecture ou l'abonnement | non retenus : le tableau d'une famille tient en quelques dizaines de Ko, et les vues filtrent côté client (d05). Un filtre côté serveur compliquerait l'abonnement (un ticket qui sort du filtre). |
| Historique détaillé (« qui a modifié quoi ») au-delà de `cree_par`, `cree_le`, `maj_le` et `fait_le` | non demandé ; l'origine de chaque changement est publiée (section 5.7) pour que P2 puisse la journaliser |

---

## 3. Règles métier

### 3.1 Résolution de l'acteur

L'acteur est calculé **à chaque commande**, à partir de `connection.user` (utilisateur HA de la connexion), de l'option `ecrans_partages` de l'entrée et du champ facultatif `au_nom_de` du message. Rien n'est mis en cache par connexion : un changement d'option ou de liaison s'applique à la commande suivante.

Quatre profils (`Profil`, StrEnum) : `parent`, `enfant`, `ecran` (écran partagé sans `au_nom_de`), `lecteur`.

Ordre d'évaluation (le premier cas qui s'applique l'emporte) :

| # | Condition sur l'utilisateur HA | `au_nom_de` absent | `au_nom_de` présent |
|---|---|---|---|
| 1 | `user.system_generated` (Supervisor, utilisateurs internes) | `lecteur` | refusé, `unauthorized` |
| 2 | `user.id` dans `ecrans_partages` | `ecran`, sans membre | membre existant (sinon `not_found`) **et de rôle enfant** (sinon `unauthorized`) : profil `enfant`, membre = cet enfant, `ecran_partage = True` |
| 3 | lié à un membre (`manager.membre_par_utilisateur(user.id)`) | profil = rôle du membre (`parent` ou `enfant`), membre = ce membre | refusé, `unauthorized` |
| 4 | `user.is_admin` | `parent`, sans membre | refusé, `unauthorized` |
| 5 | tout autre utilisateur | `lecteur` | refusé, `unauthorized` |

Remarques :
- Cas 1 : dans HA, `User.is_admin` vaut vrai pour tout membre actif du groupe admin. Le Supervisor est un utilisateur système de ce groupe (fixture `hass_supervisor_user` du plugin `pytest-homeassistant` ; `auth/models.py` de HA 2026.11.3). Sans le cas 1, il serait traité comme un parent. Les appels « système » sont réservés à P2 (brief) : en P1-b, un utilisateur système ne fait que lire. Voir CL1.
- Cas 2 avant le cas 3 : un écran partagé reste un écran, même s'il est par erreur lié à un membre (CL2).
- Cas 3 avant le cas 4 : un admin HA lié à un membre a le rôle de ce membre (CL4). « Le rôle vient du membre lié » (conception, section 8).
- Un parent qui passe par la tablette a les droits de l'enfant choisi : c'est voulu (brief).
- `au_nom_de` n'existe que dans les commandes d'écriture. Dans `tableau` et `subscribe`, le schéma le refuse comme clé en trop (`invalid_format`).

L'acteur garde aussi `admin_ha = user.is_admin` (vrai seulement dans les cas 3 et 4 ; faux pour un écran et pour un utilisateur système), `utilisateur_id = user.id` et `ecran_partage`. Depuis la décision Q1, `admin_ha` est une simple information : il ne donne aucun droit. Un admin HA non lié est un parent par son profil (cas 4).

**« Son propre ticket »**, pour un enfant : un ticket non archivé dont le membre de l'acteur fait partie des `assignes`. Un ticket de groupe qu'il vient de prendre en fait partie, puisque la prise l'ajoute aux assignés (section 3.4). Un ticket de groupe qu'il n'a pas encore pris n'est **pas** le sien.

### 3.2 Options et réglages

| Réglage | Emplacement retenu | Défaut | Qui le change | Migration |
|---|---|---|---|---|
| **Écrans partagés** (`ecrans_partages` : liste d'identifiants d'utilisateurs HA) | **options de l'entrée** (`entry.options`), saisies par un flux d'options HA | `[]` | un administrateur HA, depuis Paramètres › Appareils et services › Kanban familial › Configurer | aucune : `entry.options` absent = `[]` |
| **Création directe par un enfant** (`enfants_creent_tickets` du brief) | **réglage existant du Store** `reglages.enfants_creent_directement` (P1-a, CA17) | `False` | un parent (Q1 : administrateur HA ou non), par `kanban_familial/reglages/modifier` (puis l'écran Paramètres en d07) | aucune : la clé existe déjà |
| **Limite d'en-cours des enfants** (Q3) | **réglages existants du Store** `reglages.limite_en_cours_active` et `reglages.limite_en_cours` (P1-a) | **`True`** et `3` (Q3) | un parent, par `kanban_familial/reglages/modifier` | 1.1 → 1.2 : `limite_en_cours_active: false`, seule valeur possible en 1.1 (aucune interface ne la changeait), passe à `true` ; `limite_en_cours` est gardé (5.8) |

Pourquoi deux emplacements :
- **Écrans partagés dans les options de l'entrée.**
  - C'est un réglage de **sécurité** : il retire des droits à un compte HA. Le flux d'options est réservé aux administrateurs par HA lui-même : les vues `/api/config/config_entries/options/flow*` portent `@require_admin` (`homeassistant/components/config/config_entries.py`, HA 2026.11.3). Un parent non admin ou la tablette ne peuvent pas y toucher, même en appelant l'API à la main.
  - Il concerne des **comptes HA**, pas des données familiales.
  - La conception le dit explicitement : écran partagé « déclaré dans les options de l'intégration » (section 8).
  - Il est utilisable dès ce lot, sans attendre l'écran Paramètres (d07).
- **Création directe dans le Store.**
  - Le réglage existe déjà sous le nom `enfants_creent_directement`, avec la valeur `False` par défaut (P1-a, CA17). La maquette Paramètres le place parmi les réglages du tableau, que les parents changent depuis le panneau.
  - Le renommer en `enfants_creent_tickets` demanderait une migration pour un gain nul. Le nom du brief est traité comme un alias. La question n'est pas posée à l'utilisateur, car le comportement est exactement celui qu'il a décidé.

Le flux d'options est un `OptionsFlow` simple, **sans rechargement** de l'entrée : les commandes lisent `entry.options` à chaque appel. Recharger couperait tous les abonnements sans raison. La documentation (« Options flow ») propose `OptionsFlowWithReload` ou un écouteur de mise à jour ; ici, aucun des deux n'est nécessaire. En HA 2026.11.3, un `OptionsFlow` simple ne déclenche ni rechargement ni avertissement : `OptionsFlowManager.async_finish_flow` ne fait que mettre à jour l'entrée.

### 3.3 Matrice des droits, traduite par commande

Légende : **P** = parent (lié, administrateur HA ou non, ou admin HA non lié) ; **E** = enfant (lié, ou écran partagé + `au_nom_de`) ; **Éc** = écran partagé sans `au_nom_de` ; **L** = lecteur.

| Ligne de la matrice | Commande(s) | P | E | Éc | L |
|---|---|---|---|---|---|
| (lecture) | `tableau`, `subscribe` | oui | oui | oui | oui |
| Proposer une idée | `ticket/creer` avec `statut = idee` | oui | oui, champs limités (3.4) | oui, champs limités, `cree_par = None` | non |
| Créer un ticket directement | `ticket/creer`, autre statut | oui, tout statut | si `enfants_creent_directement` : `a_faire` seulement ; sinon le ticket **arrive en `idee`** | arrive en `idee` | non |
| Valider ou écarter une idée | `ticket/valider`, `ticket/ecarter` ; et toute sortie de `idee` par `ticket/deplacer` | oui | non | non | non |
| Déplacer ses propres tickets | `ticket/deplacer` | oui, tout ticket | oui, sur son ticket, sous conditions (3.4) | non | non |
| Prendre un ticket de son groupe | `ticket/prendre` | oui s'il a un membre et en fait partie | oui s'il fait partie du groupe (et sous la limite d'en-cours si le ticket est en cours, 3.5) | non | non |
| Rendre un ticket pris soi-même (Q2) | `ticket/rendre` | oui s'il l'a pris lui-même (3.4) | oui s'il l'a pris lui-même, encore à faire (3.4) | non | non |
| Modifier ou supprimer n'importe quel ticket | `ticket/modifier`, `ticket/assigner`, `ticket/archiver`, `ticket/supprimer` | oui | non | non | non |
| Gérer membres, groupes et projets | `membre/*`, `groupe/*`, `projet/*` | oui (Q1) | non | non | non |
| (réglages, non listés dans la matrice) | `reglages/modifier` | oui (Q1) | non | non | non |

« Oui (admin HA) » dans la matrice de la conception a d'abord été lu littéralement (parent **et** administrateur HA). L'utilisateur a tranché le 28/11/2026 (Q1) : **tout parent** gère, administrateur HA ou non. Le flux d'options (écrans partagés) reste réservé aux administrateurs par HA lui-même (3.2).

### 3.4 Règles détaillées par commande

**`ticket/creer`**
- Parent : tous les champs du schéma ; `cree_par` = son membre, ou `None` pour un admin non lié.
- Enfant :
  - champs acceptés : `titre`, `projet`, `description`, `statut` (`idee` ou `a_faire`) et `assignes` (`[]` ou `[son propre id]`) ;
  - tout autre champ présent (`groupe`, `priorite`, `echeance`, `etiquettes`, `attente`, `ordre`) est refusé avec `unauthorized`, avec le nom du champ dans le message ;
  - statut demandé `en_cours`, `en_attente` ou `fait` : `unauthorized` ;
  - statut final : `a_faire` si `enfants_creent_directement` est vrai et que `a_faire` est demandé (ou que le statut est absent) ; sinon `idee`. Le ticket renvoyé porte le statut réel ;
  - `cree_par` = l'enfant (celui de `au_nom_de` sur la tablette).
- Écran sans `au_nom_de` :
  - champs `titre`, `projet` et `description` seulement ;
  - statut forcé à `idee` (`a_faire` demandé : forcé ; autre statut : `unauthorized`) ;
  - `cree_par = None`.
- Lecteur : `unauthorized`.
- Pour tous : un projet archivé est refusé (`invalid_format`, CL17).

**`ticket/deplacer`** (champs `statut`, `ordre`, `attente`)
- Parent : toute transition, y compris vers `idee` et depuis `idee`.
- Enfant : tout est refusé (`unauthorized`) sauf si toutes ces conditions sont remplies :
  1. le ticket est **son** ticket (3.1) ;
  2. le statut actuel **et** le statut demandé sont dans `{a_faire, en_cours, en_attente, fait}` : un enfant ne sort pas un ticket de `idee`, ne l'y ramène pas et n'y réordonne rien ;
  3. `attente` n'est fourni que si le ticket **entre** en `en_attente` (statut actuel différent de `en_attente`). Changer le motif d'un ticket déjà en attente revient à le modifier.
- Limite d'en-cours (Q3, 3.5) : un enfant qui ferait entrer en `en_cours` un ticket dont un enfant assigné a déjà `limite_en_cours` tickets en cours reçoit `limite_en_cours`. Un parent n'est jamais limité.
- Règle du process, pour tous : entrer en `en_attente` exige `attente.motif`. Le modèle le vérifie déjà (`Ticket.valider`) et renvoie `invalid_format`. La sortie de `en_attente` vide `attente`, et le passage en `fait` remplit `fait_le` (invariants de P1-a).
- Écran sans `au_nom_de` et lecteur : `unauthorized`.

**`ticket/prendre`** (« Je m'en occupe », « C'est moi »)
- Acteur : profil `parent` ou `enfant` **avec un membre** ; un admin non lié reçoit `unauthorized` (« aucun membre lié »).
- Conditions :
  - `ticket.groupe` non nul (sinon `conflict`) ;
  - le membre fait partie de `manager.membres_du_groupe(ticket.groupe)` (sinon `unauthorized`) ;
  - `ticket.assignes` est vide (sinon `conflict`, « déjà pris ») ;
  - statut dans `{a_faire, en_cours, en_attente}` (sinon `conflict`) ;
  - ticket non archivé ;
  - si le ticket est déjà `en_cours` et que l'acteur est un enfant : limite d'en-cours (Q3, sinon `limite_en_cours`).
- Effet : `assignes = [membre]` et `pris_par = membre` (Q2). Le `groupe` est conservé, conformément à l'hypothèse H4 de P1-a, et le statut est inchangé.

**`ticket/rendre`** (« Je le rends », décision Q2 du 28/11/2026)
- Acteur : profil `parent` ou `enfant` **avec un membre** (enfant lié, ou tablette avec `au_nom_de`) ; écran sans `au_nom_de`, lecteur et admin non lié : `unauthorized`.
- Conditions, dans l'ordre (`droits.verifier_rendu`) :
  - ticket non archivé (sinon `conflict`) ;
  - `ticket.groupe` non nul (sinon `conflict`) ;
  - au moins un assigné (sinon `conflict`, « pris par personne ») ;
  - `ticket.pris_par` = le membre de l'acteur (sinon `unauthorized` : il ne l'a pas pris lui-même, par exemple un parent le lui a assigné) ;
  - le membre est le **seul** assigné (sinon `conflict`) ;
  - statut `a_faire` (sinon `conflict`, « déjà commencé »).
- Effet : `assignes = []`, `pris_par = None` ; `groupe` et statut conservés. Le ticket redevient un ticket de groupe à prendre.
- Codes : `unauthorized` quand il s'agit de qui agit, `conflict` quand il s'agit de l'état du ticket, comme pour `ticket/prendre`.
- Un parent peut aussi rendre un ticket qu'il a pris lui-même, sous les mêmes conditions : c'est la symétrie de `ticket/prendre` (CL14), sans droit nouveau puisqu'il a déjà `ticket/assigner`. Pour rendre le ticket d'un enfant, un parent utilise `ticket/assigner` (`assignes = []`, `groupe` gardé).

**`pris_par`** (champ du ticket, géré par le serveur, Q2) : le membre qui a pris ce ticket de groupe par `ticket/prendre`.
- posé seulement par `ticket/prendre` ; remis à `None` par `ticket/rendre` ;
- effacé par toute autre écriture des assignés ou du groupe, même avec la même valeur : `ticket/assigner`, nettoyage à la suppression d'un membre ou d'un groupe ;
- conservé par les changements de statut, d'ordre et de titre, par l'archivage et par le désarchivage ;
- invariant du modèle (`Ticket.valider`) : si `pris_par` est rempli, le ticket a un groupe et `assignes == [pris_par]` ;
- refusé en entrée du client (CL21), et par `async_creer_ticket` et `async_modifier_ticket` (`ErreurValidation`) ; visible dans l'instantané, pour que le panneau affiche « Rendre ».

Pourquoi ce choix : c'est le plus simple qui réponde à « s'il l'a pris lui-même ». Un parent qui assigne le ticket reprend la main, et toute autre écriture des assignés efface la prise. Le rendu n'est donc possible qu'après une prise que rien n'a modifiée depuis. Le statut est lu au moment du rendu (« pas commencé » = `a_faire`), sans historique.

**`ticket/valider`** : parent seulement ; le statut actuel doit être `idee` (sinon `conflict`). Le ticket passe en `a_faire`, en fin de colonne.

**`ticket/ecarter`** : parent seulement ; le statut actuel doit être `idee` (sinon `conflict`). L'idée est **archivée** (`archive_le = maintenant`) avec le statut `idee` conservé, sans être supprimée (CL18).

**`ticket/modifier`** (titre, description, projet, priorite, echeance, etiquettes) et **`ticket/assigner`** (assignes, groupe) : parent seulement.

**`ticket/archiver`** (`archive` : vrai pour archiver, faux pour désarchiver) et **`ticket/supprimer`** : parent seulement. Ce sont les deux seules commandes acceptées sur un ticket archivé.

**Gestion** (`membre/*`, `groupe/*`, `projet/*`, `reglages/modifier`) : tout parent, administrateur HA ou non (Q1). S'y ajoutent ces contrôles :
- `utilisateur_id` d'un membre (création ou modification) : l'utilisateur doit exister dans HA (`await hass.auth.async_get_user(id)`), ne pas être un utilisateur système et ne pas être déclaré écran partagé (sinon `invalid_format`). L'unicité est déjà contrôlée par le gestionnaire.
- Un acteur ne peut ni passer **son propre** membre en `enfant`, ni supprimer son propre membre, ni le délier de son compte ou le lier à un autre compte (`unauthorized`, CL19), ni lier son compte à un membre enfant (M3).

### 3.5 Règles du process

| Règle | Où | Décision |
|---|---|---|
| Motif obligatoire pour `en_attente` | `Ticket.valider` (P1-a) | appliquée telle quelle, pour tous les acteurs |
| Seul un parent sort un ticket de `idee` | `droits.verifier_deplacement` et `verifier_parent` (valider) | appliquée ; l'enfant ne peut pas non plus contourner la règle par la création, puisque son statut est forcé à `idee` quand l'option est désactivée |
| Limite d'en-cours | `droits.verifier_limite_en_cours`, appelée par `ticket/deplacer` et `ticket/prendre` | **appliquée aux enfants**, active par défaut à 3 (décision Q3 du 28/11/2026) |

Règles de la limite d'en-cours (Q3) :
- Réglages : `limite_en_cours_active` (**`True` par défaut**) et `limite_en_cours` (3 par défaut, entier ≥ 1). Un parent les change par `reglages/modifier`, y compris pour désactiver la limite.
- On compte, pour chaque enfant, ses tickets **non archivés en `en_cours`** dont il fait partie des assignés. Un ticket à plusieurs assignés compte pour chacun. Les tickets de groupe pris comptent, puisque la prise ajoute l'enfant aux assignés.
- **Seul un acteur enfant est contrôlé** (enfant lié, ou tablette avec `au_nom_de`). Un parent n'a pas de limite et peut faire passer un enfant au-delà de la sienne, quelle que soit la commande (`deplacer`, `assigner`, `creer`…).
- Un enfant **entre** dans un ticket en cours quand, après la commande, le ticket est en `en_cours` et qu'il en est assigné sans l'avoir déjà été en `en_cours`. Réordonner un ticket déjà en cours, ou le faire sortir de `en_cours`, n'est pas une entrée.
- **Qui dépasse ?** On contrôle chaque enfant assigné qui entre : l'acteur, mais aussi un autre enfant assigné au même ticket. S'il a déjà `limite_en_cours` tickets en cours, la commande est refusée. Choix prudent : un enfant qui déplace un ticket à deux assignés ne fait pas dépasser l'autre enfant. Les parents assignés ne comptent pas.
- Refus : code `limite_en_cours`, message « Limite atteinte : 3 tickets en cours au maximum. », ou « Limite atteinte pour <prénom> : … » quand c'est un autre enfant qui dépasserait (au singulier pour une limite de 1). Le ticket n'est pas modifié.
- Commandes accessibles à un enfant qui peuvent faire entrer un ticket en cours : `ticket/deplacer` vers `en_cours` (depuis `a_faire`, `en_attente` ou `fait`) et `ticket/prendre` d'un ticket déjà en cours. `ticket/creer` n'en fait pas partie : un enfant ne crée qu'en `idee` ou `a_faire` (`en_cours` : `unauthorized`). `ticket/rendre` retire un assigné. Les autres commandes qui changent le statut ou les assignés sont réservées aux parents.
- Un enfant déjà au-delà de la limite (à cause d'un parent, ou après une baisse du réglage) garde ses tickets. Il peut les réordonner et les sortir de `en_cours`, mais il n'en fait entrer aucun autre.
- Le contrôle se fait dans le même tour de boucle que l'écriture (CA18) : deux commandes concurrentes ne peuvent pas dépasser la limite ensemble.

### 3.6 Cas limites tranchés

Tous ces cas sont tranchés du côté prudent : on refuse plutôt qu'on autorise. Chacun a au moins un test (section 6).

| # | Cas | Décision |
|---|---|---|
| CL1 | Utilisateur système (`system_generated`, par exemple le Supervisor, pourtant `is_admin`) | Lecteur : il lit et ne peut pas écrire. Les appels système sont pour P2. |
| CL2 | Utilisateur déclaré écran partagé **et** lié à un membre | L'écran prime (droits d'enfant). Lier un membre à un écran partagé est refusé (`invalid_format`), et le flux d'options ne propose pas les utilisateurs déjà liés à un membre. |
| CL3 | Administrateur HA déclaré écran partagé | Écran (droits d'enfant, `admin_ha` faux). Le flux d'options ne propose pas les administrateurs, car la tablette est « non administrateur » (décision 4). |
| CL4 | Admin HA lié à un membre **enfant** | Enfant : le lien prime sur le statut d'admin. |
| CL5 | Parent lié **non** admin HA | Parent pour tout, gestion comprise (décision Q1 du 28/11/2026), avec les garde-fous de CL19 et M3. Le flux d'options reste réservé aux administrateurs par HA. |
| CL6 | Utilisateur (hors écran) lié à un membre enfant | Droits d'enfant, pour lui-même. `au_nom_de` refusé. |
| CL7 | `au_nom_de` envoyé par un utilisateur qui n'est pas un écran partagé, même un parent | `unauthorized` : personne n'agit au nom d'un autre hors de la tablette. |
| CL8 | `au_nom_de` inconnu ; `au_nom_de` d'un parent ; `au_nom_de` dans une lecture | `not_found` ; `unauthorized` ; `invalid_format` (clé en trop). |
| CL9 | Écran sans `au_nom_de` | Lecture et idées seulement (`titre`, `projet`, `description`), avec `cree_par = None`. Toute autre écriture : `unauthorized`, avec le message « choisissez d'abord l'enfant ». |
| CL10 | Création par un enfant | Champs `titre`, `projet`, `description`, `statut` (`idee`/`a_faire`) et `assignes` (`[]` ou lui-même). Tout autre champ, autre membre ou autre statut : `unauthorized`. Option désactivée : statut forcé à `idee`, sans refus. |
| CL11 | Ticket en `idee` et enfant (même assigné, même auteur) | L'enfant ne le déplace pas, ne le réordonne pas et ne le prend pas. Il ne ramène pas non plus un ticket vers `idee`. |
| CL12 | Enfant et motif d'attente | Seulement en entrant en `en_attente`. Changer le motif sans changer de statut : `unauthorized`. |
| CL13 | Enfant qui veut « rendre » un ticket ou se retirer des assignés | Décision Q2 du 28/11/2026 : `ticket/rendre`, seulement pour un ticket de groupe qu'il a pris lui-même (`pris_par`), dont il est le seul assigné et qui est encore `a_faire`. Tout autre cas est refusé : `unauthorized` s'il ne l'a pas pris lui-même, `conflict` pour l'état du ticket. Un ticket assigné par un parent se rend par un parent (`ticket/assigner`). |
| CL14 | Parent et `ticket/prendre`, `ticket/rendre` | Mêmes conditions que l'enfant (être membre du groupe, ticket non pris ; pour rendre, l'avoir pris lui-même et ticket à faire), sans limite d'en-cours. Pour le reste, le parent utilise `ticket/assigner`. Un admin non lié n'a pas de membre : `unauthorized`. |
| CL15 | Prendre un ticket déjà pris, sans groupe, en `idee` ou en `fait` | `conflict`. |
| CL16 | Ticket archivé | Seuls `ticket/archiver` avec `archive: false` et `ticket/supprimer` (parent) sont acceptés. Toute autre commande : `conflict`. Absent de l'instantané. |
| CL17 | Projet archivé | Créer un ticket dans ce projet, ou y déplacer un ticket par `ticket/modifier`, est refusé (`invalid_format`). Les tickets qui s'y trouvent déjà restent manipulables. |
| CL18 | Écarter une idée | Archivage, sans suppression. Le statut `idee` est conservé, ce qui permet de la retrouver dans l'historique. |
| CL19 | Un parent (admin HA ou non) qui se rétrograde en enfant, supprime son propre membre, ou le délie de son compte (ou le lie à un autre compte) | `unauthorized`, pour éviter de perdre ses droits par erreur. Le dernier cas est ajouté avec Q1 : un parent non administrateur deviendrait lecteur en se déliant. Un autre parent peut le faire. |
| CL20 | `utilisateur_id` inexistant, système ou écran partagé | `invalid_format`. |
| CL21 | Champs gérés par l'intégration (`id`, `cree_par`, `cree_le`, `maj_le`, `fait_le`, `version`, `archive_le`, `pris_par`, `recurrence_id`, `occurrence`) envoyés par un client | Refusés par le schéma (clé en trop : `invalid_format`). `cree_par` est toujours calculé à partir de l'acteur. |
| CL22 | Réglages | Tout parent, comme la gestion (Q1). |
| CL23 | Limite d'en-cours | Décision Q3 du 28/11/2026 : enfants seulement, active par défaut à 3, appliquée par le serveur (3.5). Refus `limite_en_cours` si un enfant assigné dépasserait ; jamais pour un parent ; réordonner ne compte pas. |
| CL24 | `boite_a_idees = false` | Sans effet dans ce lot (P3). |
| CL25 | Lecture | Tout utilisateur authentifié lit tout le tableau, sans filtrage par droits (décision : « les autres peuvent seulement lire »). |
| CL26 | À la tablette, un enfant agit au nom d'un autre enfant | Accepté : c'est la nature d'un écran partagé, sans code. Signalé en risque R3. |
| CL27 | Membre supprimé pendant que la tablette agit en son nom | `not_found` à la commande suivante. |
| CL28 | Commande sur un ticket existant sans `version`, ou avec une version périmée | Sans `version` : `invalid_format` (champ obligatoire). Version périmée : `version_conflict`. |
| CL29 | Utilisateur dont le rôle ou la liaison change pendant qu'il est abonné | Pris en compte à la commande suivante (aucun cache). L'abonnement continue, puisque la lecture est ouverte à tous. |

---

## 4. Critères d'acceptation

**Acteurs et options (d14)**

- **CA1 : résolution de l'acteur.** Pour chaque cas du tableau 3.1, la commande `tableau` renvoie un champ `moi` avec le profil attendu (`parent`, `enfant`, `ecran`, `lecteur`), le `membre_id`, `ecran_partage` et `administration` (= profil parent, administrateur HA ou non, depuis Q1). Les cas CL1 à CL4 et CL6 sont couverts.
- **CA2 : `au_nom_de`.** Depuis un écran partagé, `au_nom_de` = un enfant donne les droits de cet enfant, et c'est lui qui est enregistré dans `cree_par`. `au_nom_de` = un parent donne `unauthorized` ; un membre inconnu donne `not_found`. Venant d'un utilisateur qui n'est pas un écran : `unauthorized`. Dans une commande de lecture : `invalid_format`.
- **CA3 : option des écrans partagés.**
  - Le flux d'options (`Configurer`) propose en sélection multiple les utilisateurs HA actifs, à l'exclusion des utilisateurs système, des administrateurs et des utilisateurs liés à un membre.
  - Il enregistre `entry.options["ecrans_partages"]` sans recharger l'entrée.
  - La commande suivante en tient compte, sans rechargement ni réabonnement.
  - Les textes sont en anglais (`en.json`) et en français (`fr.json`), avec les mêmes clés.
- **CA4 : création directe par un enfant.** Le réglage `enfants_creent_directement` vaut `False` par défaut, et seul un parent le change par `reglages/modifier`. Option désactivée : un enfant qui demande `a_faire` obtient un ticket en `idee`. Option activée : il obtient `a_faire`. Dans les deux états, `en_cours`, `en_attente` et `fait` sont refusés à l'enfant.

**Matrice et process (d14)**

- **CA5 : proposer une idée.** Parent, enfant (tablette avec `au_nom_de`) et écran sans `au_nom_de` créent une idée. Un lecteur et un utilisateur système reçoivent `unauthorized`. Un champ interdit à l'enfant ou à l'écran (CL10, CL9) donne `unauthorized`.
- **CA6 : valider ou écarter.**
  - Un parent valide une idée (`a_faire`, en fin de colonne) ou l'écarte (archivée).
  - Un enfant reçoit `unauthorized` sur `valider`, sur `ecarter` et sur `deplacer` depuis `idee`.
  - Valider ou écarter un ticket qui n'est pas en `idee` donne `conflict`.
- **CA7 : déplacer ses tickets.**
  - Un enfant déplace son ticket entre `a_faire`, `en_cours`, `en_attente` (avec motif) et `fait`, et peut le réordonner.
  - Il reçoit `unauthorized` sur le ticket d'un autre, sur un ticket de groupe non pris et sur un ticket en `idee`, ainsi que s'il tente de ramener un ticket en `idee` ou de changer le motif sans changer de statut.
  - `en_attente` sans motif donne `invalid_format`, pour tous.
  - Un parent déplace n'importe quel ticket.
- **CA8 : prendre un ticket de groupe.**
  - Un membre du groupe prend un ticket non pris : `assignes = [lui]`, `pris_par = lui`, `groupe` conservé. Ensuite, l'enfant peut le déplacer.
  - Un membre qui n'est pas du groupe reçoit `unauthorized`, de même qu'un admin non lié.
  - Un ticket déjà pris, sans groupe, en `idee` ou en `fait` donne `conflict`.
- **CA9 : modifier, assigner, archiver, supprimer.** Un parent (admin ou non) le peut sur tout ticket. Un enfant et un écran reçoivent `unauthorized` sur chacune de ces commandes, y compris sur leurs propres tickets.
- **CA10 : gestion.** Tout parent (lié et administrateur HA, lié et non administrateur, ou admin HA non lié) crée, modifie et supprime membres, groupes et projets, et modifie les réglages (Q1). Un enfant, un écran (avec ou sans `au_nom_de`), un lecteur et un utilisateur système reçoivent `unauthorized`. Les contrôles CL19 (dont la déliaison de son propre membre), M3 et CL20 sont appliqués.
- **CA11 : tickets et projets archivés.** CL16 et CL17 sont appliqués. Un ticket archivé disparaît de l'instantané, et un ticket désarchivé y revient.
- **CA22 : rendre un ticket pris (Q2).**
  - Un enfant (lié, ou tablette avec `au_nom_de`) rend un ticket de groupe qu'il a pris lui-même et qui est encore `a_faire` : `assignes = []`, `pris_par = null`, `groupe` et statut conservés. Un autre membre du groupe peut ensuite le prendre. Un parent rend de même un ticket qu'il a pris.
  - Refus `unauthorized` : écran sans `au_nom_de`, lecteur, utilisateur système, admin non lié, membre qui ne l'a pas pris (autre enfant, parent, ticket assigné par un parent, prise effacée par une réassignation). Refus `conflict` : ticket sans groupe, non pris, à plusieurs assignés, commencé ou archivé.
  - `pris_par` est posé par la prise, effacé par toute autre écriture des assignés ou du groupe, et refusé en entrée (CL21).
- **CA23 : limite d'en-cours (Q3).**
  - Active par défaut, à 3 ; un fichier 1.1 la reçoit active à la migration. Un parent la règle ou la désactive par `reglages/modifier`.
  - Un enfant fait entrer des tickets en cours jusqu'à N ; au N+1, il reçoit `limite_en_cours`, avec un message français, et rien n'est écrit. Valable pour `ticket/deplacer` et pour `ticket/prendre` d'un ticket en cours, depuis le compte lié comme depuis la tablette.
  - Ticket à deux assignés : refus si l'un des enfants assignés dépasserait.
  - Réordonner un ticket déjà en cours, une limite désactivée ou un acteur parent : jamais de refus.

**API WebSocket (d03)**

- **CA12 : commandes et schémas.**
  - Les 22 commandes de la section 5.4 sont enregistrées sous le préfixe `kanban_familial/`.
  - Chaque message est validé par un schéma voluptuous qui refuse les clés en trop.
  - Une erreur de forme renvoie `invalid_format` avec un message **en français** qui nomme le ou les champs fautifs et la nature de l'erreur. Ce message est construit à partir du `path` et du `code` de l'erreur Probatio, jamais à partir de son texte anglais.
- **CA13 : codes d'erreur.** Les exceptions sont traduites selon la table 5.5 (`unauthorized`, `invalid_format`, `not_found`, `version_conflict`, `conflict`, `limite_en_cours`, `not_loaded`), avec des messages en français. Aucune erreur de l'intégration ne sort en `home_assistant_error` ni en `unknown_error`.
- **CA14 : lecture.** `kanban_familial/tableau` renvoie `protocole`, `moi`, `reglages`, les membres, les groupes (avec leurs membres calculés), les projets (archivés compris) et les tickets non archivés. Chaque ticket porte sa `version`.
- **CA15 : abonnement.**
  - `kanban_familial/subscribe` répond par un résultat vide, puis par un événement `instantane` de même contenu que `tableau`.
  - Chaque écriture réussie produit ensuite **un** événement `changements` par opération, avec tous les objets touchés, envoyé à **tous** les abonnés, dans l'ordre d'application.
  - Une écriture refusée ne produit aucun événement.
- **CA16 : désabonnement.**
  - `unsubscribe_events` avec l'id de l'abonnement arrête les envois à ce client seulement.
  - La fermeture de la connexion retire l'écouteur : il n'en reste aucun, et aucune erreur n'apparaît dans le journal à l'écriture suivante.
  - Le déchargement de l'entrée envoie un événement `fin` à chaque abonné et retire tous les écouteurs.
- **CA17 : reconnexion.** Un client qui se reconnecte et se réabonne reçoit un instantané qui contient les changements faits pendant son absence, y compris après un rechargement de l'entrée.
- **CA18 : concurrence.**
  - Chaque ticket a une `version` (1 à la création), augmentée de 1 à chaque changement, y compris par un nettoyage de références. Elle est persistée.
  - Toute commande qui vise un ticket existant exige `version`.
  - Deux déplacements concurrents avec la même version : l'un réussit, l'autre reçoit `version_conflict`, et un seul événement est publié.
  - Aucune attente (`await`) ne sépare le contrôle des droits et l'application du changement.

**Socle**

- **CA19 : point unique de publication.**
  - Toute écriture du gestionnaire (tickets, membres, groupes, projets, réglages, nettoyages compris) passe par `KanbanManager._publier`.
  - Elle notifie les écouteurs enregistrés par `KanbanManager.ecouter` avec un lot de `Changement` et une `Origine`.
  - Un écouteur qui lève une exception n'empêche ni les autres écouteurs ni l'écriture.
- **CA20 : stockage 1.2.**
  - Au premier démarrage, le fichier est écrit en version 1.2.
  - Un fichier 1.1 est migré : chaque ticket reçoit `version: 1`, `archive_le: null` et `pris_par: null`, et `limite_en_cours_active: false` devient `true` (Q3, `limite_en_cours` gardé). L'étape est idempotente.
  - Les autres données sont inchangées.
- **CA21 : non-régression et CI.**
  - Les tests de P1-a passent, adaptés seulement là où le format change (version mineure, nouveaux champs).
  - Les deux jobs bloquants de la CI sont verts : `tests` (ruff et pytest, Python 3.14, `pytest-homeassistant==2026.11.3`) et `hassfest`, qui valide aussi les traductions du flux d'options.
  - Aucun prénom d'exemple n'apparaît dans `custom_components/` ni dans `tests/` (CA20 de P1-a).

---

## 5. Plan technique

### 5.1 Fichiers, dans l'ordre de réalisation

| # | Fichier | Action |
|---|---|---|
| 1 | `custom_components/kanban_familial/const.py` | `STORAGE_MINOR_VERSION = 2` ; `OPTION_ECRANS_PARTAGES = "ecrans_partages"` ; `PROTOCOLE_WS = 1` |
| 2 | `exceptions.py` | ajouter `NonAutorise`, `ConflitVersion` (attributs `version_actuelle`, `version_recue`) et `ConflitEtat` (ticket déjà pris, archivé, mauvais statut) ; toutes héritent de `KanbanError` |
| 3 | `models.py` | `Ticket` : champs `version: int = 1` et `archive_le: datetime \| None = None`, lus et écrits par `from_dict` et `as_dict` |
| 4 | `storage.py` | `MIGRATIONS[(1, 2)] = _migrer_1_2` (5.8) |
| 5 | `changements.py` (nouveau, pur) | `Collection`, `Action`, `Origine`, `Changement`, `Publication` (5.7) |
| 6 | `manager.py` | version et archivage des tickets, paramètre `origine`, publication, écouteurs, instantané (5.2) |
| 7 | `droits.py` (nouveau, pur) | `Profil`, `Acteur`, résolution et vérifications (5.3) |
| 8 | `websocket.py` (nouveau) | décorateur commun, schémas, 22 commandes, sérialisation, traduction des erreurs (5.4 à 5.6) |
| 9 | `__init__.py` | `CONFIG_SCHEMA`, `async_setup` qui enregistre les commandes, `async_unload_entry` qui ferme les écouteurs |
| 10 | `config_flow.py` | `async_get_options_flow` et `KanbanOptionsFlow` (5.9) |
| 11 | `translations/en.json`, `translations/fr.json` | section `options` |
| 12 | `manifest.json` | `version` : `0.2.0` (et la valeur attendue dans `tests/test_init.py`) ; `dependencies` reste `[]` (5.6) |
| 13 | `tests/…` | section 6 |
| 14 | `developpement/README.md` | « Où en est le code » : lot P1-b |

Le module s'appelle `websocket.py` et non `websocket_api.py`, pour éviter toute confusion avec `homeassistant.components.websocket_api`.

### 5.2 `manager.py` : ce qu'on réutilise et ce qu'on étend

**Réutilisé tel quel** :
- les lectures : `membre`, `membres`, `membre_par_utilisateur`, `groupe`, `groupes`, `membres_du_groupe`, `projet`, `projets`, `ticket`, `tickets`, `reglages` ;
- toutes les validations (`_verifier_ticket`, `_verifier_membre`, `_verifier_champs`…) et les invariants de statut de `async_modifier_ticket` (`fait_le`, `attente`, fin de colonne) ;
- les écritures `async_creer_membre`, `async_modifier_membre`, `async_supprimer_membre`, `async_creer_groupe`, `async_modifier_groupe`, `async_supprimer_groupe`, `async_creer_projet`, `async_modifier_projet`, `async_supprimer_projet` et `async_modifier_reglages`. Elles reçoivent seulement le paramètre `origine` et publient leurs changements.

**Étendu** :

| Méthode | Changement |
|---|---|
| toutes les `async_*` d'écriture | paramètre nommé `origine: Origine \| None = None` (après `*`) ; publication avant la sauvegarde (5.7). Les appels existants des tests de P1-a restent valides. |
| `async_creer_ticket(titre, projet, *, origine=None, **champs)` | `version = 1`, `archive_le = None` ; refus d'un projet archivé (`ErreurValidation`, champ `projet`) |
| `async_modifier_ticket(ticket_id, *, version_attendue: int \| None = None, origine=None, **changements)` | ordre des contrôles : introuvable (`ElementIntrouvable`) → archivé (`ConflitEtat`) → version (`ConflitVersion`, si `version_attendue` est fourni et différent) → validations existantes → refus d'un **changement** de projet vers un projet archivé. Le ticket écrit porte `version = actuel.version + 1`. |
| `async_supprimer_ticket(ticket_id, *, version_attendue=None, origine=None)` | contrôle de version ; un ticket archivé peut être supprimé |
| **nouvelle** `async_archiver_ticket(ticket_id, archive: bool = True, *, version_attendue=None, origine=None)` | `archive_le` = maintenant ou `None`, `maj_le`, `version + 1`. Archiver un ticket déjà archivé, ou désarchiver un ticket qui ne l'est pas : `ConflitEtat`. Action publiée : `archive` ou `desarchive`. |
| nettoyages dans `async_supprimer_membre`, `async_supprimer_groupe` et `async_supprimer_recurrence` | chaque ticket modifié reçoit `version + 1`, et chaque objet modifié est ajouté au lot publié. Centraliser dans un utilitaire `_remplacer_ticket(ancien, **changements) -> Ticket` qui incrémente `version` et met `maj_le`. |
| **nouvelle** `tickets_actifs() -> list[Ticket]` | tickets dont `archive_le is None` |
| **nouvelles** `async_prendre_ticket(ticket_id, membre_id, *, version_attendue=None, origine=None)` et `async_rendre_ticket(...)` (Q2) | prise : `assignes = [membre]`, `pris_par = membre` ; rendu : `assignes = []`, `pris_par = None` (`ConflitEtat` si ce membre ne l'a pas pris). Écriture commune `_async_ecrire_ticket`, partagée avec `async_modifier_ticket`, qui efface `pris_par` quand `assignes` ou `groupe` changent ; `_remplacer_ticket` fait de même pour les nettoyages. |
| **nouvelle** `ecouter(sur_publication, sur_fin=None) -> Callable[[], None]` (`@callback`) | enregistre un écouteur et renvoie sa fonction de retrait, **idempotente** |
| **nouvelle** `fermer()` (`@callback`) | appelle `sur_fin()` de chaque écouteur, puis vide la liste ; appelée par `async_unload_entry` |
| **nouvelle** `nb_ecouteurs` (propriété) | pour les tests de fuite |

`_CHAMPS_TICKET` et `_CHAMPS_CREATION_TICKET` ne changent pas : `version` et `archive_le` ne sont jamais modifiables de l'extérieur.

**Membres et groupes calculés.** Créer un membre, changer son rôle ou le supprimer change la composition des groupes par défaut. Le lot publié contient alors aussi un `Changement(groupe, modifie)` pour chacun des trois groupes par défaut. C'est simple, sans calcul de différence, et le client n'a rien à recalculer.

**Invariant de concurrence, à respecter et à commenter dans le code.** Dans chaque méthode d'écriture, aucun `await` ne sépare le premier contrôle de l'application en mémoire et de `_publier`. La seule attente vient après : `await self._async_sauver()`.

### 5.3 `droits.py` (pur, sans `hass`)

```python
class Profil(StrEnum):
    PARENT = "parent"; ENFANT = "enfant"; ECRAN = "ecran"; LECTEUR = "lecteur"

@dataclass(frozen=True, slots=True, kw_only=True)
class Acteur:
    profil: Profil
    membre: Membre | None
    utilisateur_id: str
    ecran_partage: bool
    admin_ha: bool          # user.is_admin, sauf pour un écran ou un utilisateur système (False) ; information seulement (Q1)

    @property
    def administration(self) -> bool:      # profil parent (Q1)
    def origine(self, contexte: Context | None) -> Origine
    def moi(self) -> dict[str, Any]        # {"profil", "membre_id", "ecran_partage", "administration"}

def resoudre_acteur(manager, ecrans_partages: Collection[str], user: User,
                    au_nom_de: str | None) -> Acteur          # NonAutorise, ElementIntrouvable
def est_son_ticket(acteur: Acteur, ticket: Ticket) -> bool
def exiger_ecriture(acteur: Acteur) -> None                   # lecteur -> NonAutorise
def verifier_creation(acteur, reglages: Reglages, champs: dict) -> dict  # champs ajustés (statut forcé)
def verifier_deplacement(acteur, ticket, statut: Statut, attente_fournie: bool) -> None
def verifier_prise(acteur, ticket, membres_du_groupe: Iterable[str]) -> None   # NonAutorise, ConflitEtat
def verifier_rendu(acteur, ticket) -> None                    # Q2 : NonAutorise, ConflitEtat
def verifier_limite_en_cours(acteur, reglages, ticket, statut, assignes,
                             tickets_actifs, membres) -> None  # Q3 : LimiteEnCours
def verifier_parent(acteur, action: str) -> None              # modifier, assigner, valider, ecarter, archiver, supprimer
def verifier_administration(acteur) -> None
def verifier_membre_cible(acteur, membre_id: str, changements: Mapping | None) -> None  # CL19
```

Le type `User` vient de `homeassistant.auth.models`. On n'utilise que `id`, `is_admin` et `system_generated` (`auth/models.py`, HA 2026.11.3).

Les messages de `NonAutorise` sont en français et disent la règle, par exemple :
- « Un enfant ne peut déplacer que ses propres tickets. »
- « Seul un parent peut valider une idée. »
- « Depuis un écran partagé, choisissez d'abord l'enfant (au_nom_de). »
- « Un enfant ne peut pas renseigner le champ priorite. »
- « Gestion réservée aux parents. »
- « Limite atteinte : 3 tickets en cours au maximum. » (`LimiteEnCours`, code `limite_en_cours`)
- « Lecture seule : votre compte n'est lié à aucun membre. »

### 5.4 `websocket.py` : commandes

**Enregistrement.** Les commandes sont enregistrées dans `async_setup` par `websocket_api.async_register_command(hass, gestionnaire)`, comme le recommande « Extending the WebSocket API ». Chaque gestionnaire retrouve l'entrée chargée par `hass.config_entries.async_loaded_entries(DOMAIN)` (méthode `@callback` de `ConfigEntries`, HA 2026.11.3). Sans entrée chargée, il renvoie `not_loaded`.

**Bibliothèque de schémas.** Depuis HA 2026.9, la validation passe par **Probatio**. Le paquet voluptuous n'est plus installé. `import homeassistant` appelle `probatio.compat.install_as_voluptuous()`, si bien que `import voluptuous as vol` se résout vers la couche de compatibilité de Probatio (billet « Probatio validation engine » ; `homeassistant/__init__.py`, 2026.11.3). Le cœur importe désormais `probatio` directement, mais une intégration peut garder l'ancien import.
- *Choix retenu :* `import voluptuous as vol`, conformément au brief et au billet.
- Ce n'est sûr que si `homeassistant` est importé avant. C'est le cas dans `websocket.py` (imports `homeassistant.*` en tête, triés avant `voluptuous` par ruff/isort) et via le `__init__.py` du paquet.
- Les modules purs (`droits.py`, `changements.py`) n'importent pas `vol`.

**Décorateur commun `commande(type_, champs, *, ecriture)`**, pour des messages d'erreur en français :
1. Il déclare auprès de HA un schéma minimal :
   ```python
   websocket_api.websocket_command(
       vol.All(vol.Schema({vol.Required("type"): type_}, extra=vol.ALLOW_EXTRA))
   )
   ```
   La forme `All(Schema, ...)` est prévue par `websocket_command`, qui étend le premier validateur avec le schéma de base (`id`) (`decorators.py`, 2026.11.3). `ALLOW_EXTRA` est exporté par Probatio (`probatio/__init__.py`).
2. Dans le gestionnaire, il valide le reste du message (sans `id` ni `type`) avec `vol.Schema(champs)`, qui refuse les clés en trop. Si la validation échoue (`vol.Invalid`), il renvoie `invalid_format` avec un message français construit à partir des erreurs (`err.errors` pour un `MultipleInvalid`, sinon `[err]`) :
   - le chemin vient de `e.path` ;
   - la nature de l'erreur vient de `e.code`, le **code stable** de Probatio (`probatio/error.py`) :

   | Code Probatio | Texte |
   |---|---|
   | `required` | « champ obligatoire manquant » |
   | `extra_keys_not_allowed` | « champ non autorisé » |
   | `type`, `not_a_dictionary`, `not_a_sequence` | « type incorrect » |
   | `length` | « longueur hors limites » |
   | `range` | « valeur hors limites » |
   | `not_in_list` | « valeur hors liste » |
   | autre ou `None` | « valeur invalide » |

   Exemple : « Message mal formé : version (champ obligatoire manquant) ; titre (type incorrect). »
   Le texte anglais de la bibliothèque n'est jamais repris, car Probatio prévient que sa formulation peut changer (risque R1).
3. Il traduit les exceptions de l'intégration en codes (table 5.5). Toute autre exception est relancée et HA la journalise (`unknown_error`).
4. Il accepte une fonction `@callback` synchrone (`tableau`, `subscribe`) ou une coroutine (écritures, via `websocket_api.async_response`).
5. Il ne répond que par `connection.send_result`, `send_event` et `send_error` (`connection.py`, 2026.11.3). L'envoi brut est devenu interne (`_send_message`).

**Ordre de traitement d'une commande d'écriture**, toujours le même :
1. schéma ;
2. entrée chargée ;
3. les attentes nécessaires, s'il y en a (seulement `hass.auth.async_get_user` pour `utilisateur_id`) ;
4. puis, **sans aucun `await` jusqu'à l'appel du gestionnaire** :
   1. résolution de l'acteur ;
   2. ticket : existence (`not_found`), puis `version` (`version_conflict`), puis archivé (`conflict`, sauf pour `archiver`/`supprimer`) ;
   3. droits (`unauthorized`) ;
   4. appel `await manager.async_…(…, version_attendue=version, origine=acteur.origine(connection.context(msg)))`. Le gestionnaire revérifie la version dans le même tour de boucle ;
5. réponse.

**Validateurs communs** (aucune coercition : `str`, `bool`, etc. sont des contrôles de type stricts ; les formats et les valeurs restent contrôlés par `models.py`) :

```python
_ID          = vol.All(str, vol.Length(min=1, max=64))
_TEXTE       = vol.All(str, vol.Length(max=200))          # titre, motif, nom, prénom (vide refusé par le modèle)
_DESCRIPTION = vol.All(str, vol.Length(max=10_000))
_IDS         = vol.All([_ID], vol.Length(max=50))
_ETIQUETTES  = vol.All([vol.All(str, vol.Length(max=50))], vol.Length(max=20))
_ENTIER_POS  = fonction : int natif, pas bool, 1 <= v <= 2**53 - 1   # version, entiers des réglages
_NOMBRE      = fonction : int ou float, pas bool                      # ordre (fini : contrôlé par le modèle)
_STATUT      = vol.In([s.value for s in Statut]);  _PRIORITE, _ROLE de même
_ECHEANCE    = vol.Any(None, {vol.Required("date"): str, vol.Optional("heure"): vol.Any(None, str)})
_ATTENTE     = vol.Any(None, {vol.Required("motif"): _TEXTE, vol.Optional("relance_le"): vol.Any(None, str)})
_AU_NOM_DE   = {vol.Optional("au_nom_de"): _ID}           # dans toutes les commandes d'écriture
_CIBLE       = {vol.Required("ticket_id"): _ID, vol.Required("version"): _ENTIER_POS}
```

**Les 22 commandes** (préfixe `kanban_familial/`). Toutes les commandes d'écriture acceptent `au_nom_de`. Les droits renvoient à la section 3.3.

| Commande | Champs (en plus de `type` et `id`) | Réponse | Droits |
|---|---|---|---|
| `tableau` | aucun | instantané (5.6) sans `type` | tous |
| `subscribe` | aucun | résultat `null`, puis événements (5.6) | tous |
| `ticket/creer` | **`titre`** `_TEXTE`, **`projet`** `_ID`, `description`, `statut`, `assignes` `_IDS`, `groupe` `Any(None, _ID)`, `priorite`, `echeance`, `etiquettes`, `attente`, `ordre` | `{"ticket": {...}}` | P ; E et Éc limités (3.4) |
| `ticket/deplacer` | `_CIBLE`, **`statut`**, `ordre`, `attente` | `{"ticket": {...}}` | P ; E sur son ticket (3.4) |
| `ticket/modifier` | `_CIBLE`, au moins un champ parmi `titre`, `description`, `projet`, `priorite`, `echeance`, `etiquettes` (sinon `invalid_format`, « aucun champ à modifier ») | `{"ticket": {...}}` | P |
| `ticket/assigner` | `_CIBLE`, **`assignes`** `_IDS`, `groupe` `Any(None, _ID)` | `{"ticket": {...}}` | P |
| `ticket/prendre` | `_CIBLE` | `{"ticket": {...}}` | P ou E avec membre, membre du groupe (E : limite d'en-cours si le ticket est en cours) |
| `ticket/rendre` (Q2) | `_CIBLE` | `{"ticket": {...}}` | P ou E avec membre, qui l'a pris lui-même (3.4) |
| `ticket/valider` | `_CIBLE` | `{"ticket": {...}}` | P |
| `ticket/ecarter` | `_CIBLE` | `{"ticket": {...}}` | P |
| `ticket/archiver` | `_CIBLE`, `archive` `bool` (vrai par défaut) | `{"ticket": {...}}` | P |
| `ticket/supprimer` | `_CIBLE` | `null` | P |
| `membre/creer` | **`prenom`**, **`role`**, **`couleur`** `str`, `avatar` `Any(None, str)`, `person` `Any(None, str)`, `utilisateur_id` `Any(None, _ID)` | `{"membre": {...}}` | P |
| `membre/modifier` | **`membre_id`**, au moins un champ parmi ceux de `membre/creer` | `{"membre": {...}}` | P, CL19, CL20 |
| `membre/supprimer` | **`membre_id`** | `null` | P, CL19 |
| `groupe/creer` | **`nom`**, `membres` `_IDS` | `{"groupe": {...}}` | P |
| `groupe/modifier` | **`groupe_id`**, `nom`, `membres` | `{"groupe": {...}}` | P |
| `groupe/supprimer` | **`groupe_id`** | `null` | P |
| `projet/creer` | **`nom`**, **`icone`** `str`, **`couleur`** `str` | `{"projet": {...}}` | P |
| `projet/modifier` | **`projet_id`**, `nom`, `icone`, `couleur`, `archive` `bool` | `{"projet": {...}}` | P |
| `projet/supprimer` | **`projet_id`** | `null` | P |
| `reglages/modifier` | au moins un champ parmi `boite_a_idees`, `enfants_creent_directement`, `limite_en_cours_active`, `archiver_fait` (`bool`) et `limite_en_cours`, `archiver_fait_apres_jours` (`_ENTIER_POS`) | `{"reglages": {...}}` | P |

Les champs en gras sont obligatoires (`vol.Required`), les autres facultatifs (`vol.Optional`, sans valeur par défaut, sauf `archive`). Un champ facultatif absent n'est pas transmis au gestionnaire : seul ce qui est envoyé change.

**Désabonnement** : par la commande standard du cœur, `{"type": "unsubscribe_events", "subscription": <id du subscribe>}`. Elle retire n'importe quelle entrée de `connection.subscriptions` (`handle_unsubscribe_events`, `commands.py`, HA 2026.11.3), et renvoie `not_found` (« Subscription not found. ») pour un id inconnu. Il n'y a pas de commande `kanban_familial/unsubscribe`.

### 5.5 Codes d'erreur

| Exception | Code WebSocket | Exemple de message |
|---|---|---|
| `vol.Invalid` (schéma du décorateur) | `invalid_format` | « Message mal formé : version (champ obligatoire manquant). » |
| `ErreurValidation` (modèle, gestionnaire) | `invalid_format` | « attente : un motif est obligatoire pour le statut en_attente » (message existant de P1-a) |
| `NonAutorise` | `unauthorized` | « Un enfant ne peut déplacer que ses propres tickets. » |
| `ElementIntrouvable` | `not_found` | « ticket introuvable : 3f2a… » (message existant) |
| `ConflitVersion` | `version_conflict` | « Ce ticket a été modifié entre-temps (version 4, vous aviez la 3). Rechargez-le puis recommencez. » |
| `ConflitEtat`, `ConflitReference` | `conflict` | « Ce ticket a déjà été pris. » ; « Ce ticket est archivé. » ; « Seul un ticket encore à faire peut être rendu : il est déjà commencé. » ; « Le projet maison est utilisé par 2 ticket(s)… » |
| `LimiteEnCours` (Q3) | `limite_en_cours` | « Limite atteinte : 3 tickets en cours au maximum. » ; « Limite atteinte pour Enfant 2 : 3 tickets en cours au maximum. » |
| entrée non chargée | `not_loaded` | « Le Kanban familial n'est pas chargé. » |

Les trois codes HA (`unauthorized`, `invalid_format`, `not_found`) reprennent les constantes `ERR_*` de `websocket_api/const.py`. `version_conflict`, `conflict`, `limite_en_cours` et `not_loaded` sont propres à l'intégration : `send_error` accepte n'importe quel code (`connection.py`). Ils sont définis dans `const.py`.

### 5.6 Abonnement, instantané et événements

**Instantané** (`manager.instantane()`, complété par `moi` dans `websocket.py`) :

```json
{
  "protocole": 1,
  "moi": {"profil": "ecran", "membre_id": null, "ecran_partage": true, "administration": false},
  "reglages": { "...": "Reglages.as_dict()" },
  "membres":  [ "Membre.as_dict()", "..." ],
  "groupes":  [ "Groupe.as_dict() + membres calculés", "..." ],
  "projets":  [ "Projet.as_dict(), archivés compris", "..." ],
  "tickets":  [ "Ticket.as_dict(), non archivés, avec version et archive_le", "..." ]
}
```

- Les listes suivent l'ordre d'insertion.
- Pour un groupe, `membres` contient toujours les ids calculés (`membres_du_groupe`).
- `utilisateur_id` des membres reste visible : il est utile au panneau pour « Mes tâches », et seuls des comptes de la maison lisent.

**`subscribe`**, gestionnaire `@callback` synchrone (donc atomique dans la boucle d'événements) :
1. Il enregistre l'écouteur par `retrait = manager.ecouter(sur_publication, sur_fin)` et `connection.subscriptions[msg["id"]] = retrait`.
2. Il répond `connection.send_result(msg["id"])`.
3. Il envoie `connection.send_event(msg["id"], {"type": "instantane", **instantane})`.

C'est l'ordre du cœur (résultat, puis premier événement), recommandé par « Extending the WebSocket API » et suivi par `handle_subscribe_entities` (`commands.py`, 2026.11.3). Aucun changement ne peut se glisser entre l'instantané et le premier événement, puisque tout se passe dans le même appel synchrone.

**Événement de changements**, un par opération réussie :

```json
{
  "type": "changements",
  "origine": {"membre_id": "enfant_1", "ecran_partage": true},
  "changements": [
    {"collection": "ticket", "action": "modifie", "id": "3f2a…", "objet": { "...": "Ticket.as_dict()" }}
  ]
}
```

- `collection` : `ticket`, `membre`, `groupe`, `projet` ou `reglages` (avec `id` à null).
- `action` : `cree`, `modifie`, `supprime` (`objet` à null), `archive` (le client retire le ticket) ou `desarchive` (le client l'ajoute).
- `origine` est null si l'opération n'a pas d'origine (tests directs du gestionnaire). L'identifiant d'utilisateur HA n'y est pas exposé.
- Le client applique un ticket seulement si sa `version` est plus grande que celle qu'il connaît. Un abonné peut recevoir l'événement avant que l'auteur de la commande reçoive son résultat.

**Événement de fin** : `{"type": "fin", "raison": "dechargement"}`, envoyé par `sur_fin` quand l'entrée est déchargée (`async_unload_entry` → `manager.fermer()`). La fonction de retrait restée dans `connection.subscriptions` est idempotente : appelée plus tard (fermeture, `unsubscribe_events`), elle ne fait rien. Le client se réabonne quand l'intégration est de nouveau chargée (`not_loaded` en attendant).

**Fermeture de connexion** : HA appelle chaque fonction de `connection.subscriptions` (`async_handle_close`, `connection.py`, 2026.11.3). Il n'y a rien d'autre à faire.

**Reconnexion** : il n'y a pas d'état par client côté serveur. Un client qui se reconnecte envoie un nouveau `subscribe` et reçoit un instantané complet, qui remplace son état. La bibliothèque `home-assistant-js-websocket` du frontend renvoie d'elle-même les abonnements après une reconnexion (à confirmer en d04).

**Manifeste.** `dependencies` reste `[]`. La page « Extending the WebSocket API » précise qu'une intégration n'a pas besoin de déclarer `websocket_api`. De plus, `async_register_command` crée lui-même `hass.data["websocket_api"]` s'il n'existe pas encore (`websocket_api/__init__.py`), ce qui rend l'ordre de chargement indifférent.

**`__init__.py`** :

```python
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

async def async_setup(hass, config) -> bool:
    websocket.async_enregistrer_commandes(hass)
    return True

async def async_unload_entry(hass, entry) -> bool:
    entry.runtime_data.fermer()
    return True
```

### 5.7 Point unique de publication (pour P2)

Le module `changements.py` est pur :

```python
class Collection(StrEnum): TICKET, MEMBRE, GROUPE, PROJET, REGLAGES
class Action(StrEnum): CREE, MODIFIE, SUPPRIME, ARCHIVE, DESARCHIVE

@dataclass(frozen=True, slots=True, kw_only=True)
class Origine:
    utilisateur_id: str | None      # compte HA (la tablette s'il s'agit d'un écran)
    membre_id: str | None           # membre au nom duquel on agit
    ecran_partage: bool = False
    contexte: Context | None = None # connection.context(msg) ; P2 le passera à hass.bus.async_fire

@dataclass(frozen=True, slots=True, kw_only=True)
class Changement:
    collection: Collection
    action: Action
    id: str | None
    objet: Any | None               # objet après le changement (dataclass du modèle)
    avant: Any | None               # objet avant (P2 : ancien statut pour kanban_familial_ticket_moved)

@dataclass(frozen=True, slots=True, kw_only=True)
class Publication:
    changements: tuple[Changement, ...]
    origine: Origine | None
```

Dans `KanbanManager` :
- `_publier(changements, origine)` est **le seul endroit** qui notifie. Il construit une `Publication` et appelle chaque écouteur sur une copie de la liste, chacun dans un `try/except Exception` avec `_LOGGER.exception`.
- Il est appelé **après** l'application en mémoire et **avant** `await self._async_sauver()`. L'ordre des publications est ainsi celui des applications, et les versions croissent toujours.
- P2 enregistrera, dans `async_setup_entry`, un écouteur qui émet `kanban_familial_ticket_created`, `_moved` et `_assigned` et met à jour les entités, sans toucher aux méthodes d'écriture.

### 5.8 Stockage : migration 1.1 → 1.2

```python
def _migrer_1_2(donnees: dict) -> dict:
    for ticket in (donnees.get("tickets") or {}).values():
        if isinstance(ticket, dict):
            ticket.setdefault("version", 1)
            ticket.setdefault("archive_le", None)
            ticket.setdefault("pris_par", None)          # Q2
    reglages = donnees.get("reglages")
    if isinstance(reglages, dict) and reglages.get("limite_en_cours_active") is False:
        reglages["limite_en_cours_active"] = True        # Q3
    return donnees
```

- Q2 et Q3 (28/11/2026) : le Store 1.2 n'est pas encore publié (PR non fusionnée). `pris_par` et l'activation de la limite entrent donc dans la même étape, sans nouvelle version. En 1.1, `limite_en_cours_active: false` est forcément la valeur par défaut (aucune interface ne la changeait) : elle passe à `true`. L'étape reste idempotente (`f(f(x)) = f(x)`). Seule limite : après un retour arrière en 0.1.0 (R4), une limite désactivée par un parent en 1.2 serait réactivée au retour en 1.2. Rien ne survit à l'écriture par 0.1.0 qui permette de distinguer ce choix de la valeur par défaut.

- L'étape est idempotente et n'ajoute que des champs facultatifs avec une valeur par défaut, comme l'exige le contrat de `storage.py`. `Ticket.from_dict` donne de toute façon `version = 1` et `archive_le = None` si les clés manquent.
- Retour arrière : l'intégration 1.1 ignore ces clés, puis les perd à sa prochaine écriture, et les tickets archivés y réapparaissent. C'est acceptable selon H7 de P1-a (risque R4).
- Tests de P1-a à adapter :
  - `test_premier_demarrage` doit attendre `minor_version == 2`. Lire `const.STORAGE_MINOR_VERSION` plutôt qu'écrire la valeur en dur.
  - `test_migration_appliquee` doit passer `STORAGE_MINOR_VERSION` à 3 avec une étape `(1, 3)`, ou garder son remplacement complet de `MIGRATIONS`.
  - `test_mineure_plus_recente_acceptee` : à vérifier si ses données minimales contiennent des tickets.

### 5.9 Flux d'options

```python
class KanbanFamilialConfigFlow(ConfigFlow, domain=DOMAIN):
    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> KanbanOptionsFlow:
        return KanbanOptionsFlow()

class KanbanOptionsFlow(OptionsFlow):
    async def async_step_init(self, user_input=None) -> ConfigFlowResult:
        if user_input is not None:
            return self.async_create_entry(data={OPTION_ECRANS_PARTAGES: user_input.get(OPTION_ECRANS_PARTAGES, [])})
        # choix : utilisateurs actifs, non système, non admin, non liés à un membre
        # (filtre "lié" seulement si l'entrée est chargée : self.config_entry.runtime_data)
        # valeurs suggérées : options actuelles restreintes aux choix existants (voir §9.5, M1)
        schema = vol.Schema({vol.Optional(OPTION_ECRANS_PARTAGES): SelectSelector(
            SelectSelectorConfig(options=[SelectOptionDict(value=u.id, label=u.name) ...],
                                 multiple=True, mode=SelectSelectorMode.LIST))})
        return self.async_show_form(step_id="init",
                                    data_schema=self.add_suggested_values_to_schema(schema, actuel))
```

- `await self.hass.auth.async_get_users()` donne la liste des utilisateurs.
- HA 2026.11.3 n'a pas de sélecteur d'utilisateur parmi ses 49 sélecteurs : on passe par `SelectSelector` (`options`, `multiple`, `mode` = `list` ou `dropdown`), dans `helpers/selector.py`.
- `self.config_entry` est accessible dans un flux d'options, mais pas dans `__init__` (« Options flow »).
- Les clés de traduction vont dans `en.json` et `fr.json` :
  - `options.step.init.title` ;
  - `options.step.init.description` (« Comptes Home Assistant des écrans partagés, comme la tablette murale. Ils ont les droits d'un enfant et agissent au nom de l'enfant choisi. ») ;
  - `options.step.init.data.ecrans_partages` ;
  - `options.step.init.data_description.ecrans_partages`.

---

## 6. Tests attendus

### 6.1 Fixtures (`tests/conftest.py`, `tests/common.py`)

- `CLIENT_ID` et `MockUser` sont importés depuis `pytest_homeassistant.common`, que le plugin utilise lui-même (`pytest_homeassistant/plugins.py`, 2026.11.3). Ils sont réexportés par `tests/common.py`, comme `MockConfigEntry`.
- `hass_ws_client` renvoie une fabrique `create_client(hass=hass, access_token=..., supervisor_unix_socket=False)`. On lui passe le jeton de l'utilisateur voulu.
- Fabrique `jeton(hass, user) -> str` : `refresh = await hass.auth.async_create_refresh_token(user, CLIENT_ID)` puis `hass.auth.async_create_access_token(refresh)`.
- Utilisateurs (`MockUser(...).add_to_hass(hass)` ou `hass.auth.async_create_user`), avec les membres neutres de `famille` :

| Fixture | Utilisateur HA | Lié à | Rôle attendu |
|---|---|---|---|
| `u_parent_admin` | admin | Parent A | parent, administration |
| `u_parent` | non admin | Parent B | parent, avec administration (Q1) |
| `u_tablette` | non admin, « Tablette », dans `options["ecrans_partages"]` | aucun | écran ; enfant avec `au_nom_de` |
| `u_admin` | admin, « Admin » | aucun | parent sans membre |
| `u_invite` | non admin, « Invité » | aucun | lecteur |
| `u_enfant_lie` | non admin | Enfant 2 | enfant (CL6) |
| `hass_supervisor_user` | système, groupe admin (fixture du plugin) | aucun | lecteur (CL1) |

- L'entrée de test est créée avec `MockConfigEntry(..., options={"ecrans_partages": [u_tablette.id]})`.
- Fabrique `client(user)` : `await hass_ws_client(hass, await jeton(hass, user))`.
- Outil `envoyer(client, type, **champs) -> dict` : `send_json_auto_id` puis `receive_json`.
- Fixture `tickets_types` : un ticket assigné à Enfant 1 (`a_faire`), un assigné à Enfant 2, un ticket de groupe `enfants` non pris, un ticket de groupe `parents`, une idée et un ticket en `en_attente`.

### 6.2 `tests/test_droits.py` (unitaire, sans WebSocket)

- `resoudre_acteur`, paramétré sur les 5 cas du tableau 3.1, avec et sans `au_nom_de`, et sur CL1 à CL4, CL6 à CL8 et CL27.
- `verifier_creation`, paramétré : profil × statut demandé × option (vrai/faux) × champ interdit.
- `verifier_deplacement`, paramétré : son ticket ou non, chaque couple de statuts, attente fournie ou non.
- `verifier_prise` : membre du groupe ou non, déjà pris, sans groupe, idée, fait, admin non lié.
- `verifier_rendu` (Q2) : autorisé (enfant par la tablette ou lié, parent) ; refusé pour lecteur, écran, admin non lié, ticket pris par un autre, assigné par un parent, sans groupe, non pris, à deux assignés, en cours, fait, archivé.
- `verifier_limite_en_cours` (Q3) : active par défaut à 3 ; autorisé jusqu'à N, refusé au N+1 (compte lié et tablette, depuis `a_faire` ou `en_attente`, au singulier pour 1) ; sans effet si inactive, pour un parent, vers un autre statut, pour un réordonnancement, sur les tickets archivés et pour les assignés parents ; ticket à deux assignés.
- `verifier_administration` (Q1) : tout parent autorisé ; enfant, écran (même admin HA) et lecteur refusés. `verifier_membre_cible` : déliaison de son propre membre refusée.

### 6.3 `tests/test_websocket_droits.py` : au moins un test autorisé et un test refusé par ligne de la matrice

| Ligne | Autorisé | Refusé |
|---|---|---|
| Proposer une idée | tablette `au_nom_de = enfant_1` : `idee`, `cree_par = enfant_1` ; tablette sans `au_nom_de` : `cree_par = None` ; Parent B | `u_invite` → `unauthorized` ; `hass_supervisor_user` → `unauthorized` ; tablette sans `au_nom_de` avec `priorite` → `unauthorized` |
| Valider ou écarter | Parent B valide : `a_faire` en fin de colonne ; Parent A écarte : `archive_le` rempli, statut `idee` | tablette au nom d'Enfant 1 : `valider` → `unauthorized`, `ecarter` → `unauthorized`, `deplacer` idée → `a_faire` → `unauthorized` ; valider un ticket `a_faire` → `conflict` |
| Créer directement (option **désactivée**) | Parent A crée en `en_cours` | tablette au nom d'Enfant 1 demande `a_faire` → ticket en **`idee`** ; demande `en_cours` → `unauthorized` ; `assignes = [enfant_2]` → `unauthorized` ; `groupe` → `unauthorized` |
| Créer directement (option **activée** par `reglages/modifier`) | tablette au nom d'Enfant 1 demande `a_faire` avec `assignes = [enfant_1]` → `a_faire` | même demande en `fait` → `unauthorized` ; `echeance` → `unauthorized` |
| Déplacer ses tickets | tablette au nom d'Enfant 1 : son ticket `a_faire` → `en_cours` → `en_attente` (motif) → `fait`, puis réordonnancement ; `u_enfant_lie` sur le ticket d'Enfant 2 ; Parent B déplace le ticket d'Enfant 1 | Enfant 1 sur le ticket d'Enfant 2 → `unauthorized` ; sur le ticket de groupe non pris → `unauthorized` ; ramener en `idee` → `unauthorized` ; changer le motif sans changer de statut → `unauthorized` ; `en_attente` sans motif → `invalid_format` ; tablette sans `au_nom_de` → `unauthorized` |
| Prendre | tablette au nom d'Enfant 1 sur le ticket de groupe `enfants` : `assignes = [enfant_1]`, `groupe` conservé, puis déplacement accepté ; Parent A prend un ticket du groupe `parents` | Enfant 1 sur le ticket du groupe `parents` → `unauthorized` ; Enfant 2 sur le ticket déjà pris → `conflict` ; `u_admin` → `unauthorized` ; ticket sans groupe → `conflict` ; idée → `conflict` |
| Modifier ou supprimer n'importe quel ticket | Parent B : `modifier` (titre), `assigner`, `archiver` puis désarchiver, `supprimer` sur le ticket d'Enfant 1 | tablette au nom d'Enfant 1 sur **son** ticket : `modifier` → `unauthorized`, `assigner` → `unauthorized`, `archiver` → `unauthorized`, `supprimer` → `unauthorized` ; `u_invite` → `unauthorized` |
| Rendre un ticket pris soi-même (Q2) | tablette au nom d'Enfant 1 : prend puis rend le ticket de groupe `enfants` (`assignes = []`, groupe gardé) ; Enfant 2 le prend et le rend ; Parent A rend un ticket du groupe `parents` qu'il a pris | tablette sans `au_nom_de`, invité, Supervisor, `u_admin`, Enfant 2 et Parent B sur la prise d'Enfant 1 → `unauthorized` ; ticket assigné par un parent → `unauthorized` (avec groupe) ou `conflict` (sans groupe) ; non pris, commencé, archivé → `conflict` ; prise effacée par `ticket/assigner` → `unauthorized` |
| Limite d'en-cours (Q3) | tablette au nom d'Enfant 1 : 3e ticket en cours accepté, réordonnancement accepté ; Parent B fait passer Enfant 1 à 5 tickets en cours (`deplacer`, `assigner`) ; limite désactivée par Parent B → aucun refus ; Enfant 2 prend un ticket de groupe en cours | 4e ticket → `limite_en_cours` (« Limite atteinte : 3 tickets en cours au maximum. ») ; limite baissée à 1 → refus ; ticket à deux assignés dont Enfant 2 est au maximum → refus pour Enfant 1 (message « pour Enfant 2 ») et pour Enfant 2 ; prise d'un ticket en cours au-delà de la limite → refus ; création en `en_cours` par un enfant → `unauthorized` |
| Gérer membres, groupes, projets, réglages | Parent A, `u_parent` (Parent B, non admin, Q1) et `u_admin` : `projet/*`, `groupe/*`, `membre/*`, `reglages/modifier` | tablette avec ou sans `au_nom_de`, `u_enfant_lie`, invité et Supervisor → `unauthorized` ; Parent B ne se rétrograde pas, ne se supprime pas, ne se délie pas et ne lie pas son compte à un enfant |

À ces lignes s'ajoutent les tests des cas qui ne sont pas des lignes de la matrice :
- `au_nom_de` : un parent depuis la tablette → `unauthorized` ; un inconnu → `not_found` ; `au_nom_de` envoyé par Parent A → `unauthorized` ; `au_nom_de` dans `tableau` → `invalid_format`.
- CL2 : Tablette liée à un membre parent par modification directe du gestionnaire. Elle reste un écran, et `membre/modifier` pour lier un écran → `invalid_format`.
- CL4 : un admin lié à Enfant 2 a le profil `enfant`.
- CL16 et CL17, CL19 et CL20, CL21 (`cree_par`, `version`, `archive_le` ou `pris_par` dans `ticket/creer` → `invalid_format`).
- Ticket archivé : `deplacer` → `conflict`, puis désarchiver et `supprimer` acceptés.

### 6.4 `tests/test_websocket_api.py` (forme, codes, lecture)

- Pour chaque commande : un message valide minimal passe, et une clé en trop donne `invalid_format`, avec un message qui commence par « Message mal formé » et cite le champ et « champ non autorisé ». Un champ obligatoire absent donne « champ obligatoire manquant ». Le test vérifie le code et notre texte français, jamais le texte de la bibliothèque.
- Types stricts : `version = true` → `invalid_format` ; `titre = 3` → `invalid_format` ; `archive = "oui"` → `invalid_format`.
- `not_found` (ticket, membre, groupe et projet inconnus) ; `conflict` (supprimer un projet référencé) ; `not_loaded` (entrée déchargée, puis `tableau`).
- `tableau` : contenu complet, tickets archivés absents, groupes par défaut avec leurs membres calculés, `moi` pour chacun des 7 utilisateurs (CA1).

### 6.5 `tests/test_abonnement.py`

- **Instantané** : `subscribe` donne un résultat `success`, puis un événement `instantane` égal au contenu de `tableau`.
- **Deux clients** (Parent A sur le téléphone, la tablette) abonnés :
  - Parent A crée un ticket : chaque client reçoit exactement un événement `changements`, au contenu identique, avec `origine.membre_id = "parent_a"` ;
  - la tablette, au nom d'Enfant 1, déplace son ticket : les deux reçoivent l'événement, avec `origine.ecran_partage = true`.
- **Lot** : supprimer Enfant 2 (assigné à un ticket et membre d'un groupe libre) donne un seul événement, qui contient la suppression du membre, la modification du ticket (version + 1), celle du groupe libre et celle des groupes par défaut.
- **Écriture refusée** : aucun événement (vérifié par `receive_json` avec un délai court, ou par l'absence de message avant la réponse suivante).
- **Désabonnement** : `unsubscribe_events` sur la tablette, puis une écriture : seul Parent A reçoit l'événement ; `manager.nb_ecouteurs == 1`.
- **Fermeture** : `await client.close()`, puis `await hass.async_block_till_done()` : `manager.nb_ecouteurs == 0`. Une écriture suivante ne journalise aucune erreur (`caplog`).
- **Reconnexion** : la tablette s'abonne puis se ferme, Parent A modifie deux tickets, la tablette se reconnecte et se réabonne : l'instantané contient les deux modifications (versions à jour).
- **Déchargement** : avec deux abonnés, `async_unload` donne un événement `{"type": "fin"}` à chacun et `nb_ecouteurs == 0`. Après `async_setup`, un nouvel abonnement reçoit l'instantané (CA17).
- **Archivage** : l'événement `archive` est publié, et le ticket est absent d'un instantané ultérieur.

### 6.6 `tests/test_concurrence.py`

- Parent A et la tablette (au nom d'Enfant 1) envoient chacun `ticket/deplacer` sur le même ticket, avec `version = 1`, **sans attendre** la réponse de l'autre. Résultat attendu :
  - une réponse est un succès (`version` 2) et l'autre un `version_conflict` dont le message cite les deux versions ;
  - le ticket a l'état du gagnant ;
  - chaque abonné reçoit un seul événement pour ce ticket.
- Prendre en concurrence (Enfant 1 depuis la tablette, Enfant 2 lié) : un succès, puis un `version_conflict` ou un `conflict`.
- Version périmée après un changement par un nettoyage (suppression d'un membre assigné) : `version_conflict`.
- Persistance : après `recharger`, la version du ticket est conservée, et une commande avec l'ancienne version échoue.

### 6.7 `tests/test_options_flow.py`

- `hass.config_entries.options.async_init(entry_id)` donne un formulaire `init`. Les choix contiennent la tablette, mais ni les admins, ni les utilisateurs système, ni les utilisateurs liés à un membre.
- `async_configure(flow_id, {"ecrans_partages": [tablette.id]})` crée l'entrée. `entry.options` est à jour, et l'entrée n'est pas rechargée (même objet `runtime_data`).
- Sans rechargement, un client déjà connecté avec ce compte voit son profil passer de `lecteur` à `ecran` à la commande suivante.
- Avec une liste vide, la tablette redevient lecteur.
- Traductions : `en.json` et `fr.json` contiennent les mêmes clés, dont la section `options` (le test existant de P1-a est étendu).

### 6.8 `tests/test_manager.py` et `tests/test_storage.py` (compléments)

- La `version` augmente de 1 à chaque `async_modifier_ticket`, à `async_archiver_ticket` et à chaque nettoyage. `version_attendue` périmée lève `ConflitVersion` sans rien changer.
- Ticket archivé : `async_modifier_ticket` lève `ConflitEtat` ; `async_supprimer_ticket` est accepté.
- Projet archivé : la création et le changement de projet sont refusés.
- Publication : un écouteur reçoit une `Publication` pour **chaque** méthode d'écriture (paramétré sur toutes les `async_*`), avec l'`origine` passée. Un écouteur qui lève n'empêche ni le second écouteur ni l'écriture. La fonction de retrait est idempotente. `fermer()` appelle `sur_fin`.
- Migration 1.1 → 1.2 : un fichier 1.1 avec deux tickets donne `version: 1` et `archive_le: null`, avec un fichier réécrit en 1.2. L'étape rejouée sur des données 1.2 ne change rien.

### 6.9 Correspondance CA → tests

| CA | Tests |
|---|---|
| CA1, CA2 | 6.2 ; 6.3 (cas hors matrice) ; 6.4 (`moi`) |
| CA3 | 6.7 |
| CA4 | 6.3, lignes « Créer directement » (deux états) |
| CA5 à CA10 | 6.3, une ligne chacun ; 6.2 |
| CA11 | 6.3 (CL16, CL17) ; 6.5 (archivage) ; 6.8 |
| CA12, CA13 | 6.4 |
| CA14 | 6.4 |
| CA15, CA16, CA17 | 6.5 |
| CA18 | 6.6 ; 6.8 |
| CA19 | 6.8 ; 6.5 (lot) |
| CA20 | 6.8 ; tests de P1-a adaptés |
| CA21 | CI : `tests` et `hassfest` ; `test_donnees_neutres.py` |
| CA22 | 6.2 (`verifier_rendu`) ; 6.3 (ligne « Rendre ») ; `test_manager_p1b.py` (prise, rendu, effacement de `pris_par`) ; `test_models.py` (`test_ticket_pris_par`) |
| CA23 | 6.2 (`verifier_limite_en_cours`) ; 6.3 (ligne « Limite d'en-cours ») ; `test_storage.py` (premier démarrage, migration, fichier 1.2 désactivé conservé) |

---

## 7. Risques et questions ouvertes

### Risques, avec l'hypothèse retenue

**R1. Probatio à la place de voluptuous.**
- Depuis HA 2026.9, la validation des schémas passe par Probatio. `import voluptuous as vol` fonctionne grâce à la couche de compatibilité, installée par `import homeassistant` ; le paquet voluptuous lui-même n'est plus installé.
- Le billet « Probatio validation engine » (30/09/2026) prévient que les **messages d'erreur diffèrent** de ceux de voluptuous et que leur formulation peut évoluer.
- *Hypothèse retenue :*
  - on n'utilise que la surface classique : `Schema`, `All`, `Any`, `In`, `Length`, `Required`, `Optional`, `ALLOW_EXTRA` et `Invalid` avec ses attributs `path` et `code` ;
  - le message français vient des codes stables, jamais du texte ;
  - les tests ne vérifient jamais le texte de la bibliothèque ;
  - `import voluptuous` ne figure que dans des modules qui importent `homeassistant` avant lui.
- Si la couche de compatibilité posait problème, `import probatio as vol` serait le repli, avec la même surface.

**R2. API de HA 2026.11.3 lues sur GitHub, pas dans le paquet installé.**
- Le venv `developpement/.venv` est en cours de reconstruction en Python 3.14 : seul `probatio` y était présent au moment de l'analyse.
- Les fichiers de l'étiquette `2026.11.3` ont été lus sur GitHub : `connection.py`, `decorators.py`, `commands.py`, `auth/models.py`, `config_entries.py`, `components/config/config_entries.py`, `helpers/selector.py`, `homeassistant/__init__.py` et `packages/pytest-homeassistant/pytest_homeassistant/plugins.py`.
- *Hypothèse retenue :* ce qui est décrit ici correspond à ces fichiers. Le développeur le confirme dans le venv reconstruit. La CI (`tests`, Python 3.14) fait foi.

**R3. Confiance dans la tablette.** N'importe qui devant la tablette peut agir au nom de n'importe quel enfant, et le serveur ne peut pas le savoir. C'est accepté par la décision du 28/11/2026, et les conséquences sont bornées aux droits d'un enfant. *Hypothèse retenue :* pas de code par enfant dans ce lot ; à reconsidérer avec le mode enfants (P3) si la famille le demande.

**R4. Retour arrière de l'intégration en 0.1.0.** Les champs `version` et `archive_le` sont perdus, et les tickets archivés réapparaissent. *Hypothèse retenue :* c'est acceptable (H7 de P1-a). Les versions repartent à 1 sans gêner la concurrence, puisque les clients se réabonnent.

**R5. Blocage par mauvaise configuration.**
- Depuis Q1, tout parent lié gère. Le blocage ne survient que si plus aucun membre parent n'est lié à un compte actif et qu'aucun admin HA n'est non lié (par exemple si le seul compte parent est lié à un enfant, CL4).
- CL19 empêche de se rétrograder ou de se délier soi-même, mais pas qu'un autre parent le fasse. Inversement, un parent non administrateur peut désormais rétrograder ou supprimer le membre d'un parent administrateur : c'est la conséquence voulue de Q1.
- *Hypothèse retenue :* c'est rare dans une famille à deux parents. Le recours est un compte admin HA non lié, traité comme un parent. À documenter dans l'installation (P4).

**R6. Ordre entre événements et résultats.** Un abonné, y compris l'auteur de la commande, peut recevoir l'événement avant le résultat. *Hypothèse retenue :* le contrat client est fixé dès maintenant (section 5.6) : on applique un ticket seulement si sa version est plus grande. d04 le respectera.

**R7. Taille de l'instantané.** Il est renvoyé en entier à chaque abonnement, alors que la tablette sort souvent de veille. *Hypothèse retenue :* quelques centaines de tickets non archivés au plus, soit quelques dizaines de Ko : c'est négligeable. Pas d'instantané incrémental.

**R8. Nom du réglage.** Le brief nomme le réglage `enfants_creent_tickets` ; le code s'appuie sur `enfants_creent_directement` (P1-a). *Hypothèse retenue :* le nom existant est gardé, sans migration (section 3.2).

**R9. Prénoms des tests.** Le brief demande les prénoms d'exemple des maquettes dans les tests, mais CA20 de P1-a les y interdit. *Hypothèse retenue :* on garde le jeu neutre (Parent A/B, Enfant 1/2), et CA20 reste vert. C'est un point à signaler à l'orchestrateur ; il n'appelle pas de décision de l'utilisateur.

### Questions pour l'utilisateur (toutes décidées)

- **Q1. Un parent dont le compte HA n'est pas administrateur peut-il gérer les membres, les groupes, les projets et les réglages ?**
  - La conception dit « Oui (admin HA) ». Hypothèse initiale : non.
  - **Décidé le 28/11/2026 par l'utilisateur : oui.** Tout membre parent lié à son compte HA gère (`membre/*`, `groupe/*`, `projet/*`, `reglages/modifier`), administrateur HA ou non. Garde-fous inchangés : admin HA non lié traité comme un parent ; CL19 (étendu à la déliaison de son propre membre) et M3 ; un écran partagé reste un écran ; enfant, écran, lecteur et utilisateur système refusés. Le flux d'options reste réservé aux administrateurs par HA (3.2, 3.3, CL5, CA10).
- **Q2. Un enfant peut-il « rendre » un ticket qu'il a pris par erreur (se retirer des assignés) ?**
  - Hypothèse initiale : non, un parent le fait.
  - **Décidé le 28/11/2026 par l'utilisateur : oui, s'il l'a pris lui-même** par « C'est moi », tant que le ticket est `a_faire`. Nouvelle commande `ticket/rendre` ; champ `pris_par` géré par le serveur. Un parent peut rendre un ticket qu'il a pris lui-même (symétrie) et garde `ticket/assigner` pour le reste (3.4, CL13, CA22).
- **Q3. Limite d'en-cours : sur quoi porte-t-elle ?**
  - Hypothèse initiale : reportée.
  - **Décidé le 28/11/2026 par l'utilisateur : pour les enfants seulement, appliquée par le serveur, active par défaut à 3** ; un parent la règle ou la désactive. Un ticket à plusieurs assignés compte pour chacun. Un parent n'est jamais limité et peut faire dépasser un enfant. Refus si l'un des enfants assignés dépasserait (choix prudent). Nouveau code `limite_en_cours` (3.5, CL23, CA23, 5.5).

---

## 8. Sources consultées le 28/11/2026

Les adresses developers.home-assistant.io redirigent vers contributors.home-assistant.io.

- Extending the WebSocket API (enregistrement dans `async_setup`, `websocket_command`, `async_response`, `require_admin`, `send_result`, `send_error`, `send_event`, `connection.subscriptions`, pas de dépendance `websocket_api` nécessaire) : https://developers.home-assistant.io/docs/frontend/extending/websocket-api, devenue https://contributors.home-assistant.io/frontend/extending/websocket-api/
- Options flow (`async_get_options_flow`, `self.config_entry`, `OptionsFlowWithReload` ou écouteur, `add_suggested_values_to_schema`) : https://contributors.home-assistant.io/core/integrations/options-flow/
- Permissions (`connection.user`, `user.is_admin`, `Unauthorized`, `connection.context(msg)`, absence de `user_id` = appel système) : https://developers.home-assistant.io/docs/auth_permissions, devenue https://contributors.home-assistant.io/core/internals/permissions/
- Probatio validation engine (remplace voluptuous depuis 2026.9 ; messages d'erreur différents) : https://developers.home-assistant.io/blog/2026/09/30/probatio-validation-engine, devenue https://contributors.home-assistant.io/blog/2026/09/30/probatio-validation-engine
- Code de HA 2026.11.3 (https://github.com/home-assistant/core/tree/2026.11.3) :
  - `homeassistant/components/websocket_api/connection.py` (`subscriptions`, `send_result`, `send_event`, `send_error` avec un code libre, `async_handle_close`, traduction des exceptions, Probatio) ;
  - `homeassistant/components/websocket_api/decorators.py` (`websocket_command` accepte `All(Schema, …)`, `async_response` avec `eager_start=True`) ;
  - `homeassistant/components/websocket_api/commands.py` (`unsubscribe_events` générique ; `subscribe_entities` envoie le résultat avant l'état initial) ;
  - `homeassistant/auth/models.py` (`is_admin`, `system_generated`) ;
  - `homeassistant/config_entries.py` (`async_loaded_entries`, `OptionsFlow.config_entry`, `OptionsFlowWithReload`, `async_get_options_flow`) ;
  - `homeassistant/components/config/config_entries.py` (flux d'options sous `require_admin`) ;
  - `homeassistant/helpers/selector.py` (`SelectSelector`, pas de sélecteur d'utilisateur) ;
  - `homeassistant/__init__.py` (`install_as_voluptuous()`) ;
  - `packages/pytest-homeassistant/pytest_homeassistant/plugins.py` (`hass_ws_client`, `hass_admin_user`, `hass_read_only_user`, `hass_supervisor_user`, `local_auth` ; `MockUser` et `CLIENT_ID` venant de `.common`).
- Paquet `probatio` installé dans `developpement/.venv` : `error.py` (`Invalid.path`, `Invalid.code`, `MultipleInvalid.errors`, codes `required`, `extra_keys_not_allowed`, `type`, `length`, `range`, `not_in_list`…) et `__init__.py` (`ALLOW_EXTRA`).

---

## 9. Écarts constatés au développement

Section ajoutée par le développeur le 28/11/2026. Chaque écart est tranché du côté prudent.

### 9.1 API de HA 2026.11.3 vérifiées dans le paquet installé (risque R2)

Les API citées en section 5 ont été relues dans `developpement/.venv` (HA 2026.11.3, `pytest-homeassistant` 2026.11.3, Probatio 0.13.0). Elles correspondent toutes à l'analyse :
- `websocket_command` accepte `All(Schema, ...)` et étend le premier validateur avec le schéma de base ;
- `async_response` lance une tâche avec `eager_start=True` ;
- `send_error` accepte un code libre ;
- `connection.subscriptions` est vidé par `async_handle_close`, et `unsubscribe_events` répond `not_found` pour un id inconnu ;
- `async_loaded_entries`, `OptionsFlow.config_entry` et `OptionsFlowManager.async_finish_flow` (aucun rechargement pour un `OptionsFlow` simple) sont conformes ;
- `SelectSelector` existe, et aucun sélecteur d'utilisateur n'est disponible ;
- `User.is_admin` et `User.system_generated` sont conformes ;
- les fixtures `hass_ws_client` et `hass_supervisor_user`, ainsi que `CLIENT_ID` et `MockUser` dans `pytest_homeassistant.common`, sont conformes.

Deux précisions :
- **Le paquet `voluptuous` 0.16.0 est bien installé**, contrairement à ce que disent la section 5.4 et le risque R1. Il est tiré par `annotatedyaml` et `hass-nabucasa`. Cela ne change rien : `import homeassistant` remplace `voluptuous` dans `sys.modules` par la couche de Probatio. On l'a vérifié : `vol.Invalid` est `probatio.error.Invalid`, et les erreurs portent `path` et `code`. Les modules de l'intégration importent `homeassistant` avant `voluptuous`.
- Un utilisateur système (le Supervisor) n'accepte qu'un jeton de rafraîchissement sans `client_id`. L'outil de test `jeton()` en tient compte.

### 9.2 Écarts par rapport au plan

| # | Écart | Raison |
|---|---|---|
| E1 | `Collection` a une sixième valeur, `recurrence`. Les écritures des règles de récurrence publient donc aussi leurs changements, mais `websocket.py` ne les transmet pas aux clients, et un lot qui ne contient que des règles ne produit aucun événement. | CA19 et le test 6.8 demandent que **toutes** les écritures du gestionnaire passent par `_publier`, y compris `async_*_recurrence`. L'instantané ne contient pas les règles, puisque leurs commandes relèvent de P3. |
| E2 | `KanbanStore._async_migrate_func` relit les données migrées (`KanbanManager.verifier_donnees`) avant de les rendre à HA. | HA réécrit le fichier juste après la migration. Comme tout fichier 1.1 passe désormais par l'étape 1.1 → 1.2, un fichier illisible aurait été réécrit en 1.2 avant d'être refusé. Avec cette relecture, il reste intact : c'est la garantie de P1-a, couverte par `test_donnees_illisibles_refusees`. |
| E3 | `groupe/modifier` et `projet/modifier` exigent au moins un champ (« aucun champ à modifier »), comme `ticket/modifier`, `membre/modifier` et `reglages/modifier`. | Cohérence. Une modification vide publierait un changement sans objet. |
| E4 | `membre/creer` et `membre/modifier` contrôlent le droit de gestion **avant** l'attente `hass.auth.async_get_user`, puis de nouveau après. Rien n'est attendu entre le second contrôle et l'écriture. | Sans le premier contrôle, un compte sans droit de gestion (non parent depuis Q1) pourrait savoir si un compte HA existe (`invalid_format` ou `unauthorized`). Le second contrôle respecte l'invariant de CA18. |
| E5 | Les schémas bornent aussi `couleur`, `icone`, `person` et `prenom` (200 caractères) ainsi que `avatar` (2 000 caractères). Le plan prévoyait un simple `str` pour certains d'entre eux. | Taille des messages bornée. Le format reste contrôlé par `models.py`. |
| E6 | Une `KanbanError` qui n'est pas dans la table 5.5 sort en `conflict`. | CA13 : aucune erreur de l'intégration ne doit sortir en `home_assistant_error`. Ce cas n'est pas attendu dans une commande (`VersionStockageIncompatible`). |
| E7 | Un écran partagé sans `au_nom_de` qui tente une action réservée aux parents (valider, modifier…) reçoit le message « choisissez d'abord l'enfant ». | C'est le message prévu par CL9 pour toute écriture de l'écran, même si l'enfant n'aurait pas ce droit non plus. Le code reste `unauthorized`. |
| E8 | Pour un enfant, tout champ présent hors de la liste permise est refusé à la création, même avec la valeur `null` (par exemple `attente: null`). | Lecture littérale de CL10 (« tout autre champ présent »). |
| E9 | CL21 : le champ `id` n'est pas testé comme champ de ticket. | Dans un message WebSocket, `id` est l'identifiant du message, et le client de test l'écrase. Les autres champs gérés par l'intégration sont testés. |

### 9.3 Tests de P1-a adaptés

Ils ne sont adaptés que là où le format change :
- `test_premier_demarrage` lit `const.STORAGE_MINOR_VERSION`, qui vaut 2 ;
- `test_migration_appliquee` ajoute une étape fictive vers 1.3 après l'étape réelle vers 1.2 ;
- `test_chaque_mutation_est_ecrite` crée le ticket avant d'archiver son projet, car CL17 interdit désormais l'inverse ;
- `test_manifeste` attend la version `0.2.0` ;
- `test_traductions` couvre aussi la section `options`.

### 9.4 Non vérifié localement

- **hassfest** ne tourne qu'en CI. Le manifeste ne déclare aucune dépendance : `websocket_api` fait partie des composants que hassfest autorise sans déclaration, et `async_register_command` crée lui-même ses données. `CONFIG_SCHEMA` est défini, puisque l'intégration a un `async_setup`. Les traductions du flux d'options suivent le schéma `options.step.init.{title, description, data, data_description}`. Le second tour ajoute `options.error.compte_non_conforme` (voir §9.5, R3).
- Les tests ont tourné sous Windows avec les contournements de `outils/windows/`. La CI Linux fait foi.
- **Vérifié depuis en CI :** les deux tâches `tests` et `hassfest` sont vertes sur le commit 22d176d (run GitHub 46171073618). Le manifeste, les traductions du flux d'options et la suite de tests sous Linux sont donc validés à cette date.
- **Après le premier tour de corrections :** `tests` et `hassfest` sont vertes sur le commit 6579971 (run GitHub 46173298990).

### 9.5 Corrections après relecture (28/11/2026)

Le relecteur n'a rien relevé de bloquant ni d'important. Les constats mineurs et les suggestions retenus ont été appliqués, chacun avec un test qui échouait avant la correction (sauf S4, qui ajoute des tests d'un comportement déjà correct). Toujours du côté prudent : refuser plutôt qu'autoriser.

| # | Décision | Pourquoi |
|---|---|---|
| M1 | Dans le flux d'options, un compte **déjà déclaré** écran partagé qui ne remplit plus les conditions (devenu administrateur, lié à un membre, désactivé, compte système ou supprimé) reste proposé et coché. Son libellé le signale : « Tablette (non conforme : administrateur) », en français si HA est en français, en anglais sinon. Il faut le décocher soi-même pour le retirer. Un compte non conforme qui n'est pas déclaré n'est toujours pas proposé. La description du champ (fr et en, mêmes clés) l'explique. | Avant, il disparaissait des choix et de la valeur suggérée : un simple « Valider » le retirait en silence. La tablette devenue administrateur serait alors un parent avec gestion (cas 4 du tableau 3.1), ou prendrait les droits du membre lié (cas 3). Les libellés sont construits dans le code, car les valeurs (des ids de comptes) ne se prêtent pas aux traductions d'options d'un sélecteur. |
| M2 | Un écran sans `au_nom_de` qui tente une commande de gestion (membres, groupes, projets, réglages) reçoit le message « choisissez d'abord l'enfant », comme pour les autres écritures. Le code reste `unauthorized`. | CL9 et E7 : même message pour toute écriture de l'écran. |
| M3 | CL19 étendu : `membre/creer` et `membre/modifier` refusent (`unauthorized`) de lier le compte HA de l'acteur à un membre qui est ou devient enfant. La règle porte sur le rôle et le compte **après** l'opération (`droits.verifier_liaison`). Le passage en enfant du membre déjà lié à l'acteur reste refusé par CL19. | CL19 ne regardait que le membre de l'acteur : un administrateur non lié pouvait se rétrograder en se liant à un enfant (CL4) et perdre la gestion. |
| M4 | `async_unload_entry` attend les sauvegardes en cours, au plus 10 secondes (`manager.DELAI_SAUVEGARDES`, comme HA pour les tâches d'une entrée), puis rend la main en journalisant celles qui restent (remplacé au second tour : le déchargement échoue alors, voir R1). Le gestionnaire garde ses tâches de sauvegarde ; chacune est protégée par `asyncio.shield`, si bien qu'une commande annulée n'interrompt plus l'écriture. Les commandes arrivées pendant le déchargement répondent `not_loaded`, car l'entrée est relue à chaque accès. | Sans attente, un rechargement pouvait relire le fichier avant la fin d'une écriture et perdre le dernier changement (le nouveau Store ne connaît pas l'écriture en cours de l'ancien). |
| S1 | Les changements des groupes par défaut, publiés quand les membres calculés changent, ont `avant = None`. | L'objet `Groupe` ne change pas : ses membres sont calculés à partir des rôles. Un `avant` identique à l'objet ferait croire à un changement nul. Pour P2, les membres avant et après se lisent dans le changement du membre, publié dans le même lot. Documenté dans `changements.py`. |
| S2 | `utilisateur_id` d'un compte HA désactivé : refusé (`invalid_format`), comme un compte inexistant ou système (CL20). | Cohérence avec le flux d'options, qui ne propose pas les comptes désactivés. |
| S3 | La fin de colonne (ticket créé ou déplacé sans `ordre`) ne tient compte que des tickets non archivés. | Les tickets archivés ne sont pas affichés ; ils ne doivent pas repousser la fin. Un ticket désarchivé garde son `ordre`, qui peut alors égaler celui d'un ticket actif. C'était déjà possible avec un `ordre` explicite : le panneau devra départager les égalités (par exemple par date de création). |
| S4 | Tests WebSocket : un lecteur et l'utilisateur système sont refusés sur `ticket/prendre`, `ticket/valider` et `ticket/ecarter`, avec le message « Lecture seule » et sans écriture. | Ces refus n'étaient testés qu'en unitaire. |

Le test `test_toutes_les_ecritures_sont_couvertes` (CA19) exclut désormais `async_attendre_sauvegardes`, comme `async_load` : ce n'est pas une écriture.

#### Second tour de relecture (28/11/2026)

| # | Décision | Pourquoi |
|---|---|---|
| R1 | Si des sauvegardes sont encore en cours au bout de `DELAI_SAUVEGARDES` (10 s), `async_unload_entry` renvoie `False`. `async_attendre_sauvegardes` renvoie le nombre de sauvegardes restantes (0 si toutes sont finies). Le journal le dit en erreur : le déchargement échoue pour ne pas recharger un état périmé, l'intégration reste arrêtée jusqu'au redémarrage de Home Assistant, et l'écriture en cours ira à son terme. Elle n'est pas annulée. | Avant, le déchargement rendait la main : un rechargement relisait un fichier antérieur, puis l'écriture tardive de l'ancien gestionnaire le remplaçait, et la mémoire et le disque divergeaient. Mieux vaut une entrée arrêtée qu'un état faux. |
| R2 | Test : la sauvegarde est ralentie, la commande `async_creer_membre` annulée pendant l'écriture, puis l'écriture libérée. Le membre doit être dans le fichier. | Rien ne vérifiait que le `shield` de M4 protège l'écriture. Le test échoue si on le retire (le fichier reste sans le membre). |
| R3 | À la soumission du flux d'options, chaque compte **nouvellement ajouté** (absent des options actuelles) est recontrôlé : administrateur, système, désactivé, inexistant ou lié à un membre (si l'entrée est chargée). S'il n'est plus conforme, le formulaire revient avec l'erreur `compte_non_conforme` sur le champ (fr et en, dans `translations/*.json` sous `options.error`). Le message nomme les comptes refusés (paramètre `{comptes}`). Le formulaire est proposé de nouveau sans eux, et les options ne changent pas. Les comptes déjà déclarés restent acceptés, même devenus non conformes (M1). | Un compte conforme à l'affichage pouvait être lié à un membre ou passer administrateur avant le « Valider ». HA ne valide la soumission que contre le schéma affiché, qui le proposait encore. |
| R4 | §5.9 : renvoi vers M1 sur la ligne des valeurs suggérées. | Elle décrivait le comportement d'avant M1. |
| R5 | **Reporté (accepté) :** les libellés « non conforme » du flux d'options suivent `hass.config.language`, pas la langue de l'utilisateur. | Cosmétique. Le flux d'options ne reçoit pas la langue de l'utilisateur, et ces libellés ne peuvent pas passer par les traductions d'options d'un sélecteur (voir M1). |
| R6 | **Reporté à P2 :** `fermer()` prévient et retire les écouteurs, mais n'empêche pas une écriture directe sur le gestionnaire. P2 devra ajouter un drapeau `_ferme`, posé par `fermer()`, qui fait lever une erreur à toute écriture. | En P1-b, seules les commandes WebSocket écrivent, et elles relisent l'entrée chargée à chaque accès. Les entités et les actions de P2 garderont une référence au gestionnaire : sans ce drapeau, elles pourraient écrire après le déchargement. |

**Ce que fait `False` au déchargement, vérifié dans HA 2026.11.3 (`config_entries.py`) :**
- `_async_process_entry_method_result` convertit le `False` en `ConfigEntryError` (clé `async_unload_entry_failed`, « Failed to unload the config entry. »). Le retour d'un booléen n'est pas signalé pour une intégration personnalisée.
- `ConfigEntry.async_unload` attrape l'exception et la journalise (« Error unloading entry », avec la pile). L'entrée passe en `failed_unload`, un état non récupérable. `_async_process_on_unload` n'est pas appelé et `runtime_data` est conservé.
- Ensuite, `async_reload` et `async_unload` lèvent `OperationNotAllowed` : HA ne recharge pas l'entrée. Une suppression de l'entrée répond `require_restart: true`.
- `async_loaded_entries` ne renvoie plus l'entrée : les commandes WebSocket répondent `not_loaded`.
- Les abonnés et les écouteurs sont bien fermés : `fermer()` passe **avant** l'attente des sauvegardes. L'intégration n'enregistre rien par `entry.async_on_unload`, puisque les commandes sont enregistrées une fois pour toutes dans `async_setup`. Le fait que HA saute les rappels `on_unload` ne laisse donc rien d'ouvert.
- HA déconseille le retour d'un booléen (discussion d'architecture 1463) et lève une erreur pour les intégrations du cœur. Si cela s'étend un jour aux intégrations personnalisées, lever une `HomeAssistantError` donnera le même état `failed_unload`.

Tests : `test_dechargement_ne_bloque_pas_indefiniment` vérifie l'état `failed_unload`, le message, la fin envoyée aux écouteurs, le refus du rechargement, puis l'écriture tardive. `test_ecriture_va_au_bout_si_la_commande_est_annulee` couvre R2. `test_ajout_devenu_non_conforme_refuse_a_la_soumission`, paramétré sur quatre cas (lié, administrateur, désactivé, supprimé), et `test_ecran_declare_devenu_non_conforme_accepte_a_la_soumission` couvrent R3.

### 9.6 Décisions de l'utilisateur du 28/11/2026

L'utilisateur a tranché les trois questions ouvertes (section 7). Chaque point a au moins un test autorisé et un test refusé.

| # | Ce qui a changé dans le code | Tests |
|---|---|---|
| Q1 | `Acteur.administration` vaut « profil parent », sans condition sur `admin_ha` (gardé comme information) ; `verifier_administration` l'utilise, et `moi.administration` suit. Message : « Gestion réservée aux parents. » `verifier_membre_cible` refuse en plus de délier son propre membre de son compte ou de le lier à un autre compte, car un parent non administrateur deviendrait lecteur (CL19). | `test_droits.py` : `test_resoudre_acteur`, `test_administration`, `test_administration_message`, `test_membre_cible_deliaison` ; `test_websocket_api.py::test_moi` ; `test_websocket_droits.py` : `test_gestion_autorisee` (avec `parent`), `test_gestion_refusee` (avec `supervisor`), `test_parent_non_admin_garde_fous` |
| Q2 | `Ticket.pris_par` (modèle, `as_dict`/`from_dict`, invariant dans `valider`) ; migration 1.1 → 1.2 complétée. Gestionnaire : `async_prendre_ticket`, `async_rendre_ticket`, écriture commune `_async_ecrire_ticket` ; `pris_par` effacé par toute autre écriture des assignés ou du groupe (`async_modifier_ticket`, et `_remplacer_ticket` pour les nettoyages). `droits.verifier_rendu`. Commande `kanban_familial/ticket/rendre` (22 commandes) ; `ticket/prendre` passe par `async_prendre_ticket`. | `test_droits.py` : `test_rendu_autorise`, `test_rendu_refuse` ; `test_manager_p1b.py` : `test_prise_et_rendu`, `test_pris_par_efface_quand_les_assignes_changent`, `test_pris_par_garde_et_nettoyages`, `test_pris_par_refuse_en_entree`, et CA19 étendu aux deux nouvelles écritures ; `test_models.py::test_ticket_pris_par` ; `test_websocket_droits.py` : `test_rendre_autorise`, `test_rendre_refuse`, CL21 avec `pris_par` ; `test_websocket_api.py` : 22 commandes et schéma de `ticket/rendre` ; `test_storage.py` : migration |
| Q3 | `REGLAGES_PAR_DEFAUT["limite_en_cours_active"] = True` ; la migration 1.1 → 1.2 passe `false` à `true` et garde la limite. Exception `LimiteEnCours`, code `ERR_LIMITE_EN_COURS = "limite_en_cours"` (table 5.5). `droits.verifier_limite_en_cours`, appelée par `ticket/deplacer` et `ticket/prendre` (`websocket._verifier_limite`), sans `await` avant l'écriture. | `test_droits.py` : `test_limite_active_par_defaut`, `test_limite_autorisee_jusqu_a_n`, `test_limite_refusee_au_n_plus_un`, `test_limite_sans_effet`, `test_limite_ticket_a_deux_assignes` ; `test_websocket_droits.py` : `test_limite_en_cours_deplacer`, `test_limite_en_cours_parent_au_dela`, `test_limite_en_cours_reglee_par_un_parent`, `test_limite_en_cours_deux_assignes`, `test_limite_en_cours_prise` ; `test_storage.py` : premier démarrage, `test_migration_1_1_vers_1_2`, `test_migration_1_2_garde_une_limite_reglee`, `test_limite_desactivee_en_1_2_conservee`, idempotence ; `test_models.py` et `test_manager.py` : `test_reglages` (défaut `True`) ; `test_websocket_api.py::test_traduction_des_erreurs` |

Points tranchés au passage, du côté prudent :
- **Parent et `ticket/rendre`** : permis pour un ticket qu'il a pris lui-même, aux mêmes conditions que l'enfant. C'est la symétrie de la prise ; il n'y gagne aucun droit, puisqu'il a déjà `ticket/assigner`.
- **« Pas commencé »** = statut `a_faire` au moment du rendu, sans historique. Un ticket pris, mis en cours puis remis à faire peut donc être rendu.
- **Ordre des contrôles de `ticket/rendre`** : identité de l'acteur, archivage, groupe, ticket pris par quelqu'un, pris par l'acteur, seul assigné, statut. Comme pour la prise, `unauthorized` porte sur qui agit et `conflict` sur l'état du ticket.
- **Limite et autres enfants** : un enfant ne fait pas dépasser un autre enfant assigné au même ticket ; le message nomme alors l'enfant concerné.
- **Retour arrière** (R4) : une limite désactivée en 1.2 serait réactivée après un aller-retour par 0.1.0 (5.8).

Le flux d'options (écrans partagés) n'a pas changé : HA le réserve aux administrateurs.
