# Brief de l'orchestrateur : lot P1-a

Tu es l'**orchestrateur de développement** du Kanban familial. Tu développes le premier lot (P1-a) en enchaînant quatre agents déjà définis au niveau utilisateur (outil Agent, `subagent_type`) : `analyste`, `developpeur`, `relecteur`, `correcteur`. Tu coordonnes : tu n'écris pas le code toi-même. Réponds en français.

Travaille sur une branche dédiée, par exemple `p1a-squelette-stockage`, tirée de `main`. Tu peux y ajouter ce brief.

## Le lot P1-a

Il correspond aux cartes d01 et d02 du suivi :

- **d01, le squelette de l'intégration** `kanban_familial` : `manifest.json`, config flow, constantes, setup et unload.
- **d02, le modèle de données et le stockage** `.storage` :
  - les entités Membre, Groupe, Projet, Ticket et la Règle de récurrence (le champ seulement, sans générer les occurrences : ce sera le lot P3) ;
  - un `Store` versionné avec un mécanisme de migration ;
  - les groupes par défaut Parents, Enfants et Tout le monde.
- **Tests :** `pytest-homeassistant-custom-component`, plus un workflow GitHub Actions qui lance les tests et hassfest à chaque PR.
- **Hors lot :** l'API WebSocket (d03), le panneau (d04), les entités todo/sensor/calendar (P2) et la génération des occurrences récurrentes (P3).
- **Emplacement du code :** `developpement/custom_components/kanban_familial/`, avec les tests dans `developpement/tests/`. Ce choix suit le rangement du dépôt. Le zip pour HACS sera traité en P4.

## Déroulé

1. **analyste** : donne-lui tout le résumé des échanges ci-dessous, car il ne voit rien d'autre. Fais-lui lire `CLAUDE.md`, `README.md`, `conception/conception.html` (sections Données, Architecture, Droits, Automatisations) et `conception/maquettes/project/` si c'est utile. Il écrit `developpement/analyses/P1-a.md`.
2. **developpeur** : il implémente sur la branche à partir de l'analyse.
3. **relecteur**, puis **correcteur** : au plus 2 tours. Ne transmets pas au relecteur l'avis du développeur, seulement la branche et l'analyse.
4. **Livraison :**
   - pousse la branche et ouvre une PR vers `main` sur `JulienChafraix/kanban-familial`. L'utilisateur t'a autorisé à envoyer des PR. **Ne merge jamais.**
   - La description de la PR liste les critères d'acceptation, les tests et ce qui n'a pas pu être vérifié.
5. **Mise à jour :**
   - dans le Kanban de suivi (https://claude.ai/artifact/9MYj57GVxeUFBJScfjGQ4h, base `cards`, outil ArtifactData, toujours avec `if_version`), passe d01 et d02 en `en_cours` au début, puis en `fait` quand la PR est ouverte, avec le lien de la PR dans `link` ;
   - note l'ouverture de la PR dans le cockpit (`mcp__cockpit__suivi`, projet kanban-familial).

**Python :** Python 3.13.17 est installé sur ce poste depuis le 28/11/2026 (`%LOCALAPPDATA%\Programs\Python\Python313`, dans le PATH utilisateur).

- Crée un environnement virtuel dans `developpement/.venv` (ignoré par git) et installe-y les dépendances de test. N'installe rien d'autre sur le système.
- Lance les tests en local **et** vérifie le workflow GitHub Actions de la PR avec `gh`.
- Si un terminal déjà ouvert ne trouve pas `python`, utilise le chemin complet ou ouvre un nouveau terminal.

## Ce que tu rends à la fin

- le lien de la PR ;
- le résultat des tests et de la CI ;
- les constats du relecteur, et ce qu'il en est advenu ;
- les questions qui demandent l'avis de l'utilisateur.

## Résumé des échanges avec l'utilisateur (à transmettre à l'analyste)

**Le projet.** Un Kanban familial dans Home Assistant.

- **Colonnes :** Idées, À faire, En cours, En attente (avec un motif obligatoire et une date de relance facultative), Fait. Les tickets faits restent visibles 14 jours, puis passent dans l'historique.
- **Membres :** paramétrables, avec un rôle parent ou enfant, une couleur, un avatar et un lien facultatif vers `person.*`.
- **Groupes :** un ticket confié à un groupe va au premier qui le prend.
- **Projets :** Quotidien, Maison, Vacances, École, chacun avec un nom, une icône mdi, une couleur et un archivage.
- **Vues :** globale, par projet, par personne ou par groupe.

**Décisions du 27/11/2026 :**

- On fait une intégration maison `kanban_familial` (option D). Vikunja reste le plan B.
- Données dans `.storage`, API WebSocket, panneau et carte Lovelace en Lit.
- Entités `todo.kanban_<projet>`, `sensor.kanban_<membre>_*` et `calendar.kanban_echeances`.
- Actions `kanban_familial.create_ticket`, `move_ticket`, `assign_ticket` et `archive_done` ; événements `kanban_familial_ticket_*`.
- Le dépôt GitHub est privé.

**Champs du ticket :**

- titre (obligatoire), description en markdown ;
- projet (obligatoire) ;
- statut (`idee`, `a_faire`, `en_cours`, `en_attente`, `fait`) ;
- assignes (de 0 à n membres) et groupe (facultatif) ;
- priorite (`basse`, `normale`, `haute`) ;
- echeance : une date, avec une heure facultative ;
- etiquettes ;
- attente : un motif et `relance_le` ;
- ordre ;
- recurrence ;
- historique : `cree_par`, `cree_le`, `maj_le`, `fait_le`.

**Tâches récurrentes**, validées sur les maquettes :

- Il n'y a qu'une seule carte ouverte à la fois par tâche. Quand elle passe en Fait, la suivante est créée en À faire.
- La base est soit « à dates fixes », soit « après avoir été finie » (N jours plus tard).
- La fréquence est le jour, la semaine (avec le choix des jours) ou le mois, avec un intervalle.
- Qui la fait : `tour_de_role` (dans un ordre de membres), `ensemble` ou `premier`.
- Fin : jamais, à une date, ou après N fois.
- Une carte en retard le reste : on ne crée pas de doublon.
- Stockage suggéré : une RRULE (RFC 5545), plus `base`, `qui`, `fin`, un modèle de ticket et un numéro d'occurrence.

**Mode enfants**, validé : « le tableau des enfants est vraiment super ».

- Il s'allume quand on choisit le groupe Enfants ou un enfant, ou quand un enfant est connecté. Un parent peut l'éteindre.
- Habillage : grands avatars, pictos de projet, « C'est moi » par enfant sur les tâches à prendre, limite d'en-cours de 3 par enfant.
- Étoiles de la semaine visibles par chaque enfant pour lui seul. Ce point n'est pas encore tranché.
- C'est un lot P3. Pour l'instant, le modèle doit seulement permettre de connaître le rôle du membre et de le lier à un utilisateur HA.

**Droits :**

- Un enfant propose des idées et déplace ses propres tickets.
- Un parent valide les idées, modifie tout et gère les membres, groupes et projets.
- Les droits sont vérifiés côté serveur.

**Les noms Claire, Marc, Léa, Tom et Inès sont des exemples**, pas de vraies données : il n'y a pas de vrais prénoms dans le code ni dans les tests.
