# Brief de l'orchestrateur : lot P1-b

Tu es l'**orchestrateur de développement** du Kanban familial. Tu développes le lot P1-b en enchaînant quatre agents déjà définis au niveau utilisateur (outil Agent, `subagent_type`) : `analyste`, `developpeur`, `relecteur`, `correcteur`. Tu coordonnes : tu n'écris pas le code toi-même. Réponds en français.

## Point de départ

P1-b s'appuie sur P1-a : le squelette de l'intégration, le modèle de données et le `Store` versionné.

- **Si la PR de P1-a est fusionnée dans `main`**, tire ta branche de `main`. Nom suggéré : `p1b-droits-websocket`.
- **Sinon**, tire-la de la branche de P1-a (celle de sa PR ouverte sur `JulienChafraix/kanban-familial`) et ouvre ta PR **vers cette branche**, pas vers `main`. Dis-le clairement dans la PR et dans ton compte rendu.
- Lis l'analyse de P1-a (`developpement/analyses/P1-a.md`) et le code existant avant de lancer l'analyste. Ne refais pas ce qui existe.
- Tu peux ajouter ce brief à ta branche.

## Le lot P1-b

Il correspond aux cartes d14 et d03 du suivi. On les fait ensemble parce que chaque commande de l'API doit savoir qui l'appelle et ce qu'il a le droit de faire.

### d14 : les droits parents/enfants, vérifiés côté serveur

Le principe : le panneau masque, l'intégration refuse.

- **Le rôle** vient du membre lié à l'utilisateur Home Assistant connecté (`connection.user`).
- **La matrice de la conception** (section 8) :

| Action | Parent | Enfant |
|---|---|---|
| Proposer une idée | oui | oui |
| Valider ou écarter une idée | oui | non |
| Créer un ticket directement | oui | **réglable** |
| Déplacer ses propres tickets | oui | oui |
| Prendre un ticket de son groupe | oui | oui |
| Modifier ou supprimer n'importe quel ticket | oui | non |
| Gérer membres, groupes et projets | oui (admin HA) | non |

- **Décisions de l'utilisateur, le 28/11/2026 :**
  1. **Création directe de tickets par un enfant : réglable, désactivée par défaut** (carte c07). C'est une option de l'intégration (`enfants_creent_tickets`, `False` par défaut). Quand elle est désactivée, un ticket créé pour un enfant arrive en `idee`, et un parent le valide.
  2. **Sur ses propres tickets, un enfant peut seulement les déplacer** : changer le statut (avec le motif obligatoire pour « En attente ») et l'ordre dans la colonne. Il peut aussi prendre un ticket de son groupe (« C'est moi »). Le titre, la description, l'échéance, les étiquettes, la priorité et les assignés restent réservés aux parents.
  3. **Seuls les parents ont un compte Home Assistant.** Les enfants sont des membres sans utilisateur HA : un avatar seulement.
  4. **La tablette murale est un écran partagé avec les droits d'un enfant.** Elle est connectée avec un compte HA dédié, non administrateur. Depuis le mur, on propose des idées, on prend et on déplace les tickets des enfants. Les parents valident et modifient depuis leur téléphone.
- **Ce que ces décisions demandent au modèle et à l'API :**
  - **Déclarer les écrans partagés.** Une option de l'intégration liste les utilisateurs HA qui sont des écrans partagés (au moins la tablette). Un écran partagé n'est pas un membre.
  - **Agir au nom d'un enfant.** Depuis un écran partagé, chaque commande d'écriture porte le membre au nom duquel on agit (par exemple `au_nom_de`, l'id d'un membre). Ce membre doit être un enfant. Ce sont alors ses droits d'enfant qui s'appliquent, et c'est lui qui est enregistré dans `cree_par` et l'historique. On peut aussi noter l'écran d'où vient l'action. Sans `au_nom_de`, un écran partagé peut seulement lire et proposer une idée. Un parent qui passe par la tablette a les droits d'un enfant : c'est voulu.
  - **« Son propre ticket », pour un enfant :** un ticket dont il fait partie des assignés, ou un ticket de l'un de ses groupes qu'il vient de prendre.
  - **Utilisateur HA ni lié à un membre ni déclaré comme écran partagé :** un administrateur HA est traité comme un parent. Les autres peuvent seulement lire, et sont refusés en écriture.
  - **Les appels du système, sans utilisateur** (automatisations, services en P2) : ils sont traités comme un parent, mais prévus pour P2 seulement. Ne les expose pas dans ce lot.
  - Si l'analyste voit un autre cas limite, il le tranche dans son analyse en restant prudent : on refuse plutôt qu'on autorise. Il le signale.
- **Les règles du process**, vérifiées elles aussi côté serveur : le motif est obligatoire pour passer « En attente », et seul un parent peut faire passer une idée de `idee` à `a_faire`. La limite d'en-cours reste en option, désactivée par défaut. Elle peut être remise à plus tard si l'analyste le justifie.
- **Les erreurs** se renvoient avec un code d'erreur WebSocket clair (par exemple `unauthorized`, `invalid_format`, `not_found`), avec un message en français.

### d03 : l'API WebSocket et le temps réel

- **Lecture :** le tableau complet (membres, groupes, projets, tickets non archivés), avec un filtrage simple si c'est utile au panneau (projet, membre, groupe).
- **Écriture :** créer, modifier, déplacer (statut et ordre), assigner, prendre un ticket de groupe (« Je m'en occupe »), valider ou écarter une idée, archiver. Il faut aussi la gestion des membres, groupes et projets, réservée aux parents. L'analyste fixe la liste exacte des commandes, préfixées `kanban_familial/`.
- **Abonnement :** une commande `kanban_familial/subscribe` envoie d'abord un **instantané complet**, puis les changements. Après une reconnexion, le client se resynchronise en se réabonnant. Le désabonnement se fait proprement à la fermeture de la connexion.
- **Écrans prévus** (décidé le 28/11/2026) : une **tablette murale de 10 pouces**, allumée en permanence, et les **téléphones** de la famille par l'app Companion. Plusieurs clients sont donc abonnés en même temps, et une tablette sort souvent de veille. L'instantané à l'abonnement et la diffusion à tous les abonnés doivent être testés.
- **Concurrence :** deux écrans peuvent déplacer le même ticket en même temps. L'analyste choisit une stratégie simple, par exemple un numéro de version par ticket, et la teste.
- **Les événements bus** `kanban_familial_ticket_*` et les services `create_ticket` et autres sont pour P2. Prévois seulement un point unique dans le code où un changement est publié, pour que P2 puisse s'y brancher.
- **Le schéma des messages** est validé avec `voluptuous`, comme dans le cœur de Home Assistant.

### Tests

- Les tests utilisent `pytest-homeassistant-custom-component` et le client WebSocket de test (`hass_ws_client`).
- Les tests créent les acteurs suivants, avec des prénoms d'exemple (Claire, Marc, Léa, Tom, Inès), jamais de vrais prénoms :
  - un utilisateur parent lié à un membre ;
  - un écran partagé (la tablette) qui agit au nom d'un enfant, puis sans `au_nom_de`, puis au nom d'un parent (doit être refusé) ;
  - un admin HA non lié ;
  - un utilisateur non admin non lié.
- Chaque ligne de la matrice des droits doit avoir au moins un test autorisé et un test refusé.
- L'option `enfants_creent_tickets` doit être testée dans ses deux états.
- Il faut aussi tester l'abonnement avec deux clients, la reconnexion et le conflit de versions.
- La CI de P1-a (tests et hassfest) doit rester verte.

### Hors lot

- Le panneau Lit (d04), les vues (d05), la fiche ticket (d06), l'écran Paramètres (d07).
- Les entités, les services, les événements bus et les notifications (P2).
- La génération des occurrences récurrentes et le mode enfants (P3).

## Déroulé

1. **analyste** : donne-lui tout le résumé des échanges ci-dessous, car il ne voit rien d'autre.
   - Fais-lui lire `CLAUDE.md`, `README.md`, l'analyse et le code de P1-a.
   - Dans `conception/conception.html`, fais-lui lire les sections Process, Architecture, Données et Droits.
   - Il écrit `developpement/analyses/P1-b.md`.
2. **developpeur** : il implémente sur la branche à partir de l'analyse.
3. **relecteur**, puis **correcteur** : au plus 2 tours.
   - Ne transmets pas au relecteur l'avis du développeur, seulement la branche et l'analyse.
   - Demande au relecteur un passage précis sur les droits : chaque commande vérifie-t-elle le rôle, et peut-on contourner une règle en passant par une autre commande ?
4. **Livraison :**
   - pousse la branche et ouvre une PR sur `JulienChafraix/kanban-familial`, vers `main` ou vers la branche de P1-a (voir « Point de départ »). L'utilisateur t'a autorisé à envoyer des PR. **Ne merge jamais.**
   - La description de la PR liste les critères d'acceptation, les tests et ce qui n'a pas pu être vérifié.
5. **Mise à jour :**
   - dans le Kanban de suivi (https://claude.ai/artifact/9MYj57GVxeUFBJScfjGQ4h, base `cards`, outil ArtifactData, toujours avec `if_version` après lecture), passe d14 et d03 en `en_cours` au début, puis en `fait` quand la PR est ouverte, avec le lien de la PR dans `link` ;
   - note l'ouverture de la PR dans le cockpit (`mcp__cockpit__suivi`, projet kanban-familial).

**Python :** Python 3.13.17 est installé sur ce poste (`%LOCALAPPDATA%\Programs\Python\Python313`, dans le PATH utilisateur).

- Utilise ou crée le venv `developpement/.venv`, ignoré par git. N'installe rien sur le système.
- Lance les tests en local **et** vérifie la CI de la PR avec `gh`.

## Ce que tu rends à la fin

- le lien de la PR et sa branche cible ;
- le résultat des tests en local et de la CI ;
- les constats du relecteur, et ce qu'il en est advenu ;
- les choix faits sur les cas limites des droits ;
- les questions qui demandent l'avis de l'utilisateur.

## Résumé des échanges avec l'utilisateur (à transmettre à l'analyste)

**Le projet.** Un Kanban familial dans Home Assistant.

- **Colonnes :** Idées, À faire, En cours, En attente (avec un motif obligatoire et une date de relance facultative), Fait. Les tickets faits restent visibles 14 jours (réglable), puis passent dans l'historique.
- **Membres :** paramétrables, avec un rôle parent ou enfant, une couleur, un avatar et un lien facultatif vers `person.*` et un utilisateur HA.
- **Groupes :** Parents, Enfants et Tout le monde par défaut. Un ticket confié à un groupe apparaît chez chacun, et le premier qui clique « Je m'en occupe » en devient responsable.
- **Projets :** Quotidien, Maison, Vacances, École, chacun avec un nom, une icône mdi, une couleur et un archivage.
- **Vues :** globale, par projet, par personne ou par groupe. À l'ouverture, chacun arrive sur « Mes tâches ».

**Décisions :**

- **27/11/2026 :**
  - On fait une intégration maison `kanban_familial` (option D). Vikunja reste le plan B.
  - Données dans `.storage`, API WebSocket, panneau et carte Lovelace en Lit.
  - Entités `todo.kanban_<projet>`, `sensor.kanban_<membre>_*` et `calendar.kanban_echeances` (P2).
  - Actions `create_ticket`, `move_ticket`, `assign_ticket` et `archive_done` ; événements `kanban_familial_ticket_*` (P2).
  - Le dépôt GitHub est privé.
- **28/11/2026 :**
  - L'affichage se fera sur une **tablette murale de 10 pouces** et sur les **téléphones**. La carte Lovelace pour la tablette (P3) et l'affichage mobile du panneau comptent donc autant l'un que l'autre. Pour P1-b, cela veut dire plusieurs clients abonnés en même temps et des reconnexions fréquentes.
  - Seuls les parents ont un compte HA. Les enfants passent par la tablette, un écran partagé qui a les droits d'un enfant et agit au nom de l'enfant choisi.
  - La création directe de tickets par un enfant est réglable, désactivée par défaut. Sur ses tickets, un enfant peut seulement les déplacer.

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

**Tâches récurrentes** (P3, pour mémoire) : une seule carte ouverte à la fois par tâche, une règle RRULE avec `base`, `qui` et `fin`, et pas de doublon quand une carte est en retard.

**Mode enfants** (P3, pour mémoire) : un habillage du panneau pour les enfants. Le modèle doit déjà permettre de connaître le rôle d'un membre et de le lier à un utilisateur HA.

**Droits :**

- Un enfant propose des idées, déplace ses propres tickets (sans les modifier) et prend ceux de son groupe.
- Un parent valide les idées, modifie tout et gère les membres, groupes et projets.
- Les droits sont vérifiés côté serveur : le panneau masque, l'intégration refuse.
- La création directe de tickets par un enfant est une option, désactivée par défaut.
- Seuls les parents ont un compte HA. La tablette murale est un écran partagé avec les droits d'un enfant, qui agit au nom de l'enfant choisi.

**Les noms Claire, Marc, Léa, Tom et Inès sont des exemples**, pas de vraies données : il n'y a pas de vrais prénoms dans le code ni dans les tests.
