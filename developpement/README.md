# developpement/

Le code de l'intégration Home Assistant `kanban_familial` et ses tests.

| Chemin | Contenu |
|---|---|
| `custom_components/kanban_familial/` | L'intégration : manifeste, config flow et flux d'options, modèle de données, stockage, gestionnaire, droits, API WebSocket, entités, actions, événements et notifications, panneau (`panneau.py` et le bundle construit dans `frontend/`) |
| `frontend/` | Les sources du panneau (TypeScript, Lit), ses tests et sa page de démonstration : voir `frontend/README.md` |
| `tests/` | Les tests `pytest` |
| `analyses/` | Les analyses des lots |
| `outils/windows/` | Les contournements pour lancer les tests sous Windows (jamais utilisés en CI) |

## Où en est le code

**Lot P1-a** : squelette de l'intégration (ajout depuis l'interface, une seule instance), modèle de données (membres, groupes, projets, tickets, règles de récurrence, réglages) et stockage versionné dans `.storage/kanban_familial`.

**Lot P1-b** (version 0.2.0, stockage 1.2) : droits parents/enfants vérifiés côté serveur et API WebSocket. Voir `analyses/P1-b.md`.

| Fichier | Rôle |
|---|---|
| `droits.py` | Résolution de l'acteur de chaque commande (parent, enfant, écran partagé, lecteur) et vérification des droits, commande par commande |
| `websocket.py` | 22 commandes `kanban_familial/...` : `tableau`, `subscribe`, `ticket/*` (dont `ticket/rendre`), `membre/*`, `groupe/*`, `projet/*`, `reglages/modifier`. Messages d'erreur en français ; désabonnement par `unsubscribe_events` |
| `changements.py` | Changements publiés par le gestionnaire (`KanbanManager.ecouter`), point unique sur lequel P2 se branchera |
| `config_flow.py` | Flux d'options « Écrans partagés » (Configurer), réservé aux administrateurs HA, sans rechargement |

Ce qui change pour les données : chaque ticket porte un numéro de `version` (concurrence entre la tablette et les téléphones), une date `archive_le` (archivage manuel) et `pris_par`, le membre qui a pris un ticket de groupe (« C'est moi ») et peut le rendre tant qu'il n'est pas commencé. Le stockage passe en 1.2, avec une migration automatique depuis 1.1.

Les entités, les actions et la génération des tâches récurrentes viendront dans les lots suivants. La limite d'en-cours des enfants est appliquée par le serveur : active par défaut, à 3 tickets en cours par enfant, réglable ou désactivable par un parent (`reglages/modifier`). Un parent n'a pas de limite.

**Lot P1-c** (version 0.3.0) : le panneau « Kanban » de la barre latérale. Voir `analyses/P1-c.md`.

| Fichier | Rôle |
|---|---|
| `panneau.py` | Sert le dossier `frontend/` sous `/kanban_familial_static` (une fois par démarrage de HA) et enregistre le panneau `kanban-familial`, visible de tous les utilisateurs ; l'URL du module porte l'empreinte du bundle (`?v=`) pour casser le cache |
| `frontend/kanban-familial-panel.js` | Le bundle construit depuis `developpement/frontend` (commité) ; `LICENCES-TIERS.txt` à côté |

Le manifeste déclare `http` en `dependencies`, `frontend` et `panel_custom` en `after_dependencies`. Le panneau n'appelle que l'API WebSocket de P1-b : il masque ce qui n'est pas permis, le serveur reste juge. Il ne fait aucune requête hors de la maison (ni police, ni CDN).

**Lot P1-d** (version 0.4.0, stockage 1.3) : la fiche ticket, l'écran Paramètres, le picto et la nature des tickets. C'est la fin du MVP (phase P1). Voir `analyses/P1-d.md`.

| Fichier | Rôle |
|---|---|
| `models.py`, `storage.py` | `Ticket.picto` (un seul émoji ou `mdi:nom`, `valider_picto`) et `Ticket.nature` (`obligatoire` ou `coup_de_main`), `Projet.nature_par_defaut`, `picto` et `nature` du modèle des règles (pour P3-a). Migration 1.2 -> 1.3 : École en `obligatoire`, les autres projets en `coup_de_main`, chaque ticket prend la nature de son projet |
| `manager.py` | Nature du projet à la création et à la sortie de « Idées » ; **suppression d'un membre ou d'un groupe refusée tant qu'il a un historique** (ticket, archivé compris, ou règle) : on ne perd pas l'historique |
| `emoji.py` | Plages de la propriété Unicode `Extended_Pictographic` (Unicode Character Database, `emoji-data.txt`, Unicode 17.0, licence Unicode v3), recopiées sans dépendance : `models.valider_picto` y reconnaît un seul émoji, comme le panneau. Régénération : aucune plage retirée (la table sert aussi au chargement), sinon migration |
| `droits.py` | Un enfant ou la tablette peut donner un picto à la création, jamais la nature. Un ticket créé par un enfant (idée, ou création directe si l'option est activée) reste `obligatoire` tant qu'un parent ne l'a pas validé ou changé ; une idée validée prend la valeur du projet (repli, à confirmer : Q2 de l'analyse P1-d) |
| `ecrans.py` | Règles des écrans partagés, communes au flux d'options et à la commande `ecrans/modifier` |
| `websocket.py` | 24 commandes : `ticket/modifier` complète (fiche, une seule écriture), `ticket/valider` avec `nature`, `projet/*` avec `nature_par_defaut`, bornes des réglages (limite de 1 à 20, jours de 1 à 365), vérification de `person`, nouvelles commandes `utilisateurs` et `ecrans/modifier` ; les erreurs de validation portent le champ fautif (`error.champs`) |
| `__init__.py` | Écouteur de mise à jour de l'entrée : un changement des écrans partagés (panneau ou flux d'options) publie `ecrans`, et les clients relisent `moi`, sans rechargement |

Les écrans partagés se règlent maintenant **aussi dans les Paramètres du panneau**, par tout parent : même stockage (`entry.options`), mêmes règles. Le flux d'options reste disponible pour un administrateur.

**Retour arrière en 0.3.0** : le stockage 1.2 relit un fichier 1.3 mais perd, à sa prochaine écriture, les pictos et les natures. Au retour en 0.4.0, la migration recalcule les natures à partir des projets ; les natures choisies à la main sont perdues (risque R4 de l'analyse).

**Lot P2-a** (version 0.5.0, stockage 1.4) : les entités Home Assistant et l'archivage des membres et des groupes. Voir `analyses/P2-a.md`.

| Fichier | Rôle |
|---|---|
| `entites.py` | Base des entités, appareil unique « Kanban » (type service, lien vers le panneau) et relais unique sur `KanbanManager.ecouter` : rafraîchissement dans le même tour de boucle (état écrit seulement s'il change), création et retrait dynamiques (entrées du registre comprises), nettoyage du registre au démarrage, horloge du retard et de la semaine, recalcul au changement de fuseau |
| `projections.py` | Calculs purs (sans `hass`) : statuts Kanban ↔ `todo`, compteurs, retard (règle du panneau), semaine ISO, événements du calendrier |
| `todo.py` | `todo.kanban_<projet>` par projet non archivé : ajouter (À faire, ou Idées selon les droits), cocher, décocher, renommer, description, échéance ; retirer **archive**. Pas de `MOVE_TODO_ITEM`. Identité de l'appelant : le contexte posé par l'action, transmis par une variable de contexte et valable pour cet appel seulement (même entité, tâche fille de celle qui l'a posé, avant le tour de boucle suivant) ; sans lui (Assist), l'acteur ne fait qu'ajouter une idée |
| `sensor.py` | `sensor.kanban_<membre>_a_faire`, `_en_cours`, `_en_retard`, `_fait_semaine` par membre actif ; attributs `titres` (non enregistré), `a_prendre`, `limite`, `membre_id` |
| `calendar.py` | `calendar.kanban_echeances`, lecture seule : journée sans heure, 30 minutes avec une heure, fuseau de HA |
| `erreurs_actions.py` | Erreurs des entités traduites (`exceptions.*` de `translations/`), réutilisées par P2-b |
| `droits.py` | Acteur système (automatisation : parent sans membre) et inconnu (Assist : idées seulement) ; compte lié à un membre archivé : lecteur (CL15), avec son propre message de refus et `moi.membre_archive` ; matrice `todo` |
| `manager.py`, `websocket.py` | `membre/archiver` et `groupe/archiver` (26 commandes) : refus tant qu'un ticket ouvert ou une règle active les utilise ; un archivé sort des groupes calculés et des choix ; références nouvelles refusées |

Les `entity_id` sont posés à la création (slug du nom, sans pièce ni langue) ; le `unique_id` vient de l'identifiant, donc renommer ne casse pas les automatisations. Quand on archive puis réactive un projet ou un membre, HA rend à l'entité son ancien `entity_id`, son nom personnalisé, sa pièce et ses alias (entrée supprimée gardée par le registre).

**Retour arrière en 0.4.0** : le stockage 1.3 relit un fichier 1.4 et ignore `archive` ; les membres et groupes archivés redeviennent actifs (rien n'est perdu ; il suffit de les archiver de nouveau après le retour en 0.5.0).

**Non vérifié sans instance de HA** (carte l06) : les listes dans le panneau To-do et la carte « Liste de tâches », Assist à la voix, le calendrier dans le panneau Calendrier, les capteurs dans un tableau de bord, l'appareil et son lien.

**Lot P2-b** (version 0.6.0, stockage 1.5) : les actions et les événements pour les automatisations, le travail quotidien et les notifications aux parents. Voir `analyses/P2-b.md`.

| Fichier | Rôle |
|---|---|
| `services.py`, `services.yaml` | Actions `kanban_familial.create_ticket` (réponse facultative `{ticket_id, statut}`), `move_ticket` (motif obligatoire pour `en_attente`), `assign_ticket` et `archive_done` (réponse facultative `{nombre, ticket_ids}`). Enregistrées dans `async_setup` : sans entrée chargée, elles lèvent `ServiceValidationError`. Schémas fermés ; sélecteurs, traductions (`services`, `selector`) et icônes |
| `references.py` | Un projet, un membre ou un groupe se désigne par son identifiant ou par son nom, sans tenir compte de la casse ni des accents ; l'identifiant l'emporte ; un nom partagé par plusieurs objets actifs est une erreur qui les cite |
| `evenements.py`, `diffusion.py` | Événements `kanban_familial_ticket_created`, `_moved`, `_assigned`, `_archived` et `_reminder`, émis après la mise à jour des entités, avec le contexte de l'écriture |
| `notifications.py` | Notifications aux parents par l'app Companion : à l'assignation d'un parent (ou à un ticket de son groupe sans responsable), quand un ticket d'un enfant passe en Fait, quand un enfant, la tablette ou Assist propose une idée, le jour d'une relance. Jamais à l'auteur. Téléphones : ceux de la `person` du parent et ceux enregistrés par son compte (`notify.mobile_app_…` si aucune autre app n'a le même nom, sinon l'entité `notify` de l'app, sans lien). Si deux téléphones portent le même nom (même modèle, app réinstallée), la notification arrive sans lien ; renommer l'appareil dans l'app Companion, ou supprimer l'ancienne intégration `mobile_app` de l'app réinstallée, rend le lien. Envoi en tâche de fond |
| `travail.py` | Chaque jour à 8 h (heure de HA), et au démarrage : archivage des faits plus anciens que le réglage, relance des tickets en attente arrivés à leur date (ils restent en attente, remontent en tête et sont marqués « à relancer ») |
| `websocket.py` | 28 commandes : `notifications/destinataires` et `notifications/tester` (parents seulement), réglages `notifier_*`, préférences `notifications_coupees` d'un membre |

**Qui agit ?** Une action appelée depuis l'interface ou les outils de développement applique les droits de l'utilisateur (P1-b). Une action sans utilisateur (automatisation, script lancé par une automatisation, appareil autorisé à appeler des actions) agit en système, avec les droits d'un parent : le ticket créé est marqué « Créé par une automatisation » (`cree_par_systeme`). Le Supervisor, donc les modules complémentaires, ne fait que lire. La tablette ne fait que proposer une idée hors du panneau.

Exemples d'automatisations :

```yaml
# Le lave-linge a fini : un ticket pour le groupe Enfants (conception, section 9).
automation:
  - alias: "Kanban – étendre le linge"
    triggers:
      - trigger: state
        entity_id: sensor.lave_linge_etat
        to: "termine"
    actions:
      - action: kanban_familial.create_ticket
        data:
          titre: "Étendre le linge"
          projet: quotidien
          groupe: enfants
          echeance: "{{ now().date() }}"

# Un ticket passe en Fait : une lampe clignote en vert.
  - alias: "Kanban – bravo"
    triggers:
      - trigger: event
        event_type: kanban_familial_ticket_moved
        event_data:
          statut: fait
    actions:
      - action: light.turn_on
        target:
          entity_id: light.salon
        data:
          color_name: green
          flash: short
```

Données des événements : `ticket_id`, `titre`, `projet`, `statut`, `assignes`, `groupe` et `acteur` (`membre_id`, `profil`, `systeme`, `ecran_partage`) ; en plus, `ancien_statut` pour `_moved`, `anciens_assignes`, `ancien_groupe` et `pris_par` pour `_assigned`, `motif` et `relance_le` pour `_reminder`, `cree_par` et `cree_par_systeme` pour `_created`. Ni description ni étiquettes.

**Retour arrière en 0.5.0** : le stockage 1.4 relit un fichier 1.5 et perd, à sa prochaine écriture, les réglages et préférences de notification, la marque « créé par une automatisation » et la marque des relances faites. Au retour en 0.6.0, tout est de nouveau activé, et un ticket déjà relancé peut l'être une seconde fois (risque R6 de l'analyse).

**Non vérifié sans instance de HA ni téléphone** (carte l06) : la réception des notifications sur iOS et Android et l'ouverture du ticket depuis la notification, la découverte des téléphones sur une vraie installation, les actions dans l'éditeur d'automatisations (sélecteurs, traductions, réponse), l'exemple du linge avec un vrai capteur, les événements dans le journal.

**Lot P3-a** (version 0.7.0, stockage 1.6) : les tâches récurrentes avec rotation. Voir `analyses/P3-a.md`.

| Fichier | Rôle |
|---|---|
| `recurrence.py` | Moteur pur (sans `hass`) : RRULE calculée avec `dateutil.rrule` (semaine commençant le lundi), dates locales de HA sans fuseau, base « à dates fixes » (date suivante de la règle après la date **prévue** de la carte précédente, dates passées sautées) ou « après avoir été finie » (date locale du passage en Fait plus N jours, semaines ou mois civils), tour de rôle, fin, aperçu des prochaines cartes |
| `manager.py` | La règle et sa carte n° 1 sont créées ensemble (ou un ticket existant devient la carte n° 1). Quand la dernière carte d'une règle active passe en Fait, par n'importe quelle voie (glisser, fiche, case `todo`, `move_ticket`), la suivante est créée en À faire **dans la même écriture et la même publication**. Supprimer ou archiver la carte ouverte sans la faire passe à la suivante. Arrêter garde la carte ouverte ; reprendre crée la suivante s'il n'y a plus de carte ouverte. Un projet utilisé par une règle active ne s'archive pas |
| `websocket.py` | 33 commandes : `recurrence/creer`, `modifier`, `activer`, `supprimer` (parents seulement, version de la règle) et `recurrence/apercu` (lecture) ; les règles sont dans l'instantané (`recurrences`) et dans les événements |
| `notifications.py` | « Kanban · À votre tour » : une carte générée confiée à un parent (jamais à l'auteur du geste qui l'a déclenchée) |
| `manifest.json` | `python-dateutil>=2.8.2` : présent dans HA (le calendrier du cœur s'en sert) mais pas déclaré par HA ; aucune installation n'a lieu |

Le calendrier `calendar.kanban_echeances` montre l'échéance de la carte ouverte, pas les dates futures prévues. Une automatisation reconnaît une carte générée à `recurrence_id` et `cree_par_systeme` :

```yaml
# Une carte de tâche récurrente vient d'être créée : une annonce sur l'enceinte.
automation:
  - alias: "Kanban – à ton tour"
    triggers:
      - trigger: event
        event_type: kanban_familial_ticket_created
    conditions:
      - condition: template
        value_template: >
          {{ trigger.event.data.recurrence_id is not none
             and trigger.event.data.cree_par_systeme }}
    actions:
      - action: tts.speak
        target:
          entity_id: tts.google_translate_fr_fr
        data:
          media_player_entity_id: media_player.cuisine
          message: "Nouvelle carte : {{ trigger.event.data.titre }}"
```

`_created` porte aussi `recurrence_id` et `occurrence` (nuls hors récurrence).

**Comportements à confirmer** (questions Q1 à Q3 de l'analyse, replis appliqués) : une carte supprimée ou archivée sans être faite passe à la suivante, le tour passe au membre suivant et elle ne compte pas comme faite ; « après N fois » compte les cartes créées ; une carte remise de Fait à En cours laisse la suivante déjà créée.

**Retour arrière en 0.6.0** : le stockage 1.5 relit un fichier 1.6 et perd à sa prochaine écriture la version, les ancres et la date de fin des règles ; 0.6.0 ne génère rien. Au retour en 0.7.0, les ancres se recalculent depuis la dernière carte (risque R6 de l'analyse).

**Non vérifié sans instance de HA** (carte l06) : l'installation avec l'exigence `python-dateutil>=2.8.2` sur HA OS, la carte récurrente dans l'app Companion et sur la tablette, la notification « À votre tour » sur un vrai téléphone.

**Lot P3-b** (version 0.8.0, stockage 1.7) : le mode enfants, la boîte à idées, les étoiles et les avatars kawaii. Voir `analyses/P3-b.md`.

| Fichier | Rôle |
|---|---|
| `etoiles.py` | Module pur : étoile due (coup de main fini par un enfant actif, hors envie, étoiles actives), rapprochement avant et après chaque écriture d'un ticket avec un **crédit par paire (ticket, enfant)** (une étoile n'est gagnée qu'une fois ; un retrait ne descend jamais sous zéro ni n'entame le réservé), total de la semaine (lundi 0 h, heure de HA, sans corrections ni envies) |
| `storage.py`, `models.py` | Store 1.7 : journal `mouvements_etoiles` en ajout seul (les comptes ne sont pas stockés : ils sont recalculés), `Ticket.envie`, `Membre.avatar_kawaii` (champ à part, catalogue de 12 contrôlé à l'écriture), réglages `etoiles_actives` et `prix_envie` (1 à 20). Aucune étoile rétroactive |
| `manager.py` | Gains et retraits dans la même écriture et la même publication que le geste ; envie : réservation à la proposition, débit quand elle quitte Idées (par toute voie, nature gardée obligatoire), remboursement à l'écart, à l'archivage ou à la suppression ; correction d'un solde par un parent, avec motif |
| `droits.py`, `websocket.py` | 36 commandes, protocole 1 : `envie/proposer` (un enfant), `etoiles/corriger` (parents), `etoiles/journal` (lecture) ; erreur `etoiles_insuffisantes` avec la clé `manque` ; clé `etoiles` de l'instantané et collection `etoiles` des événements, filtrées (tablette et parents : tous les enfants ; enfant lié : le sien ; lecteur : aucun) ; boîte à idées fermée : ni idée ni envie pour un enfant, la tablette ou Assist |
| `notifications.py`, `sensor.py` | « Envie à valider » (type `idee`) et « (+1 étoile) » dans « Tâche finie » ; capteur `sensor.kanban_<enfant>_etoiles_semaine` par enfant actif |
| `frontend/` | Mode enfants (allumé par écran : automatique sur la tablette, pour le groupe Enfants ou des enfants seuls ; appui maintenu 2 s pour l'éteindre sur la tablette), tableau des enfants, « J'ai une idée » par pictos, « Mes étoiles » et envies, « Idées à valider », avatars kawaii, options et carte « Tirelires » des Paramètres. Voir `frontend/README.md` |

**Comportements à confirmer** (questions Q1 à Q4 de l'analyse, replis appliqués) : boîte à idées fermée, ni idée ni envie pour les enfants, la tablette et Assist (la création directe reste) ; sur la tablette, le mode enfants s'éteint par un appui maintenu de 2 secondes ; une envie déjà débitée puis écartée n'est pas remboursée (un parent corrige le solde) ; quatre envies suggérées fixes et « Une autre envie » libre.

**Retour arrière en 0.7.0** : le stockage 1.6 relit un fichier 1.7 et perd à sa prochaine écriture le journal des étoiles, l'état des envies et les avatars kawaii. Au retour en 0.8.0, les tirelires repartent de 0 et les envies redeviennent des idées ordinaires (risque R1 de l'analyse). Faire une sauvegarde de HA avant une mise à jour.

**Non vérifié sans instance de HA** (carte l06) : le mode enfants sur la vraie tablette de 10 pouces (cibles, lisibilité, performance) et dans l'app Companion, la notification « Envie à valider » et « (+1 étoile) » sur un vrai téléphone, le capteur `etoiles_semaine` dans un tableau de bord réel.

**Lot P3-c** (version 0.9.0, stockage 1.7 et API inchangés) : la carte Lovelace `custom:kanban-familial-card`, pour la tablette murale et les tableaux de bord. Voir `analyses/P3-c.md`.

| Fichier | Rôle |
|---|---|
| `panneau.py` | `async_enregistrer_carte` : au démarrage, ajoute une seule URL aux modules du frontend (`frontend.add_extra_js_url`) : `/kanban_familial_static/kanban-familial-carte.js?v=<empreinte du chargeur>&b=<empreinte du bundle>`. Sans l'intégration `frontend` (tests) ou sans l'un des deux fichiers : un message au journal, le panneau et l'API restent utilisables |
| `frontend/kanban-familial-carte.js` | Le chargeur (6 Ko, sans Lit), chargé sur chaque page de HA : il déclare la carte au sélecteur de cartes, valide sa configuration tout de suite, et n'importe le bundle qu'à l'affichage d'une carte ou de son éditeur |
| `frontend/kanban-familial-panel.js` | Le bundle unique : le panneau, la carte (`kf-carte-murale`) et son éditeur visuel (`kanban-familial-card-editor`). La carte et le panneau l'importent à la même URL : il n'est téléchargé et évalué qu'une fois |
| `frontend/` (sources) | Socle commun du panneau et de la carte, carte, disposition « un enfant à la fois », éditeur, retour automatique, visibilité. Voir `frontend/README.md` |

La carte n'a besoin d'aucune ressource Lovelace : l'intégration la charge toute seule. Elle se configure dans l'éditeur visuel (en français) ou en YAML. Ses options :

| Clé | Valeurs | Défaut | Rôle |
|---|---|---|---|
| `titre` | texte de 0 à 60 caractères ; `""` : pas de titre | `Kanban` | Titre de l'en-tête de la carte |
| `vue` | `depart`, `globale`, `projet`, `personne` | `depart` | Vue de départ. `depart` : celle du panneau (« Mes tâches » d'un membre lié, le groupe Enfants sur l'écran partagé, la vue globale sinon) |
| `projets` | liste d'identifiants de projet (1 à 50) | tous | Filtre de projets, dans toutes les vues ; en vue `projet`, les onglets proposés, le premier ouvert |
| `membres` | liste d'identifiants de membre (1 à 50) | aucun | Vue `personne` : les couloirs |
| `groupe` | un identifiant de groupe | aucun | Vue `personne` : le groupe (prime sur `membres`) |
| `regroupement` | `aucun`, `projet`, `personne` | `aucun` | Vue `globale` : couloirs |
| `colonnes` | liste parmi `idee`, `a_faire`, `en_cours`, `en_attente`, `fait` | les cinq | Colonnes affichées, toujours dans l'ordre du Kanban |
| `mode_enfants` | `auto`, `oui`, `non` | `auto` | Mode enfants : `auto` l'allume sur l'écran partagé et pour la vue des enfants. La carte n'a pas d'interrupteur : sa configuration en tient lieu |
| `disposition_enfants` | `un_enfant`, `couloirs` | `un_enfant` (à confirmer, Q1) | Quand un enfant agit : « un enfant à la fois » (maquette Tablette) ou le tableau des enfants en couloirs. Un parent voit toujours les couloirs |
| `taille` | `confortable`, `compacte` | `confortable` | Densité ; les cibles du mode enfants gardent 48 × 48 px |
| `retour_auto` | entier, de 1 à 30 minutes | `2` | Sans qu'on touche la carte pendant ce délai, elle revient à sa vue et, sur l'écran partagé, à « Qui es-tu ? ». Sur la carte, il remplace les 2 minutes de l'écran partagé |
| `vue_enregistree` | texte de 1 à 40 caractères | aucun | Indicatif : le nom de la vue enregistrée dont l'éditeur a recopié les réglages (une copie : changer la vue ensuite ne change pas la carte) |

Les clés gérées par HA (`type`, `grid_options`, `layout_options`, `view_layout`, `visibility`) sont acceptées ; une clé inconnue est ignorée, avec un avertissement dans la console et dans l'éditeur. Une valeur invalide affiche une erreur en français à la place de la carte. Les identifiants sont ceux du Kanban (`maison`, `quotidien`, `enfants`…), stables quand on renomme. La carte se configure aussi dans l'éditeur visuel.

```yaml
# Tablette murale (compte de l'écran partagé) : le tableau des enfants,
# un enfant à la fois, retour à « Qui es-tu ? » après 2 minutes sans contact.
type: custom:kanban-familial-card
titre: Nos tâches
vue: depart
mode_enfants: auto
disposition_enfants: un_enfant
retour_auto: 2
grid_options:
  columns: 12
  rows: 11
```

```yaml
# Tableau de bord d'un parent : la maison et le quotidien, rangés par projet,
# sans les colonnes Idées et En attente, en taille compacte.
type: custom:kanban-familial-card
titre: Maison
vue: globale
projets: [maison, quotidien]
regroupement: projet
colonnes: [a_faire, en_cours, fait]
mode_enfants: non
taille: compacte
```

```yaml
# Une vue « sections » pour la tablette : le Kanban sur deux colonnes,
# la météo et l'agenda des échéances à côté. (max_columns et column_span se
# règlent aussi dans l'interface : « nombre de sections en largeur », « largeur
# de la section » ; à vérifier sur l'instance de test, l06.)
views:
  - title: Tablette
    type: sections
    max_columns: 3
    sections:
      - type: grid
        column_span: 2
        cards:
          - type: custom:kanban-familial-card
            titre: Nos tâches
      - type: grid
        cards:
          - type: weather-forecast
            entity: weather.maison
          - type: calendar
            entities:
              - calendar.kanban_echeances
```

Les tableaux de bord « sections » sont recommandés : la carte y prend la taille conseillée (12 colonnes, 10 rangées en confortable, 8 en compacte, réglable) et défile à l'intérieur. En disposition « masonry », elle prend la hauteur de son contenu.

Gestes et droits : les mêmes que dans le panneau (glisser au doigt, « C'est moi », gros boutons du mode enfants), vérifiés par le serveur ; la configuration ne donne aucun droit. Toucher une carte ouvre l'aperçu ; un parent y trouve « Modifier dans le Kanban », qui ouvre la fiche dans le panneau (`/kanban-familial/ticket/<id>/modifier`), et « Ouvrir le Kanban » dans l'en-tête. Pas de création depuis la carte, sauf « J'ai une idée » d'un enfant en mode enfants. Dans l'aperçu de l'éditeur de HA, la carte est en lecture seule. Après une mise à jour de l'intégration, une tablette restée allumée affiche le bandeau « Une nouvelle version du Kanban est disponible » (si HA fournit `hass.panels` à la carte).

**Mode sans échec de HA** : aucun module n'est chargé ; HA affiche son erreur « élément inconnu » à la place de la carte. Le panneau, lui, reste disponible.

**Comportement à confirmer** (question Q1 de l'analyse, repli appliqué) : sur la tablette, quand un enfant a touché sa tête, la carte montre « un enfant à la fois » ; `disposition_enfants: couloirs` remet le tableau des enfants du panneau.

**Non vérifié sans instance de HA** (carte l06) : le chargement par `add_extra_js_url` dans un vrai frontend (sélecteur de cartes, éditeur visuel, aperçu, redimensionnement dans la grille), `hass.panels` et le bandeau après une vraie mise à jour, la carte sur la vraie tablette de 10 pouces (lisibilité, glisser au doigt dans un tableau de bord qui défile, performance) et dans l'app Companion, la mémoire sur plusieurs jours, la coupure de la connexion après 5 minutes d'écran caché puis la reconnexion, les clés `max_columns` et `column_span` de l'exemple.

**Ne pas réserver le panneau aux administrateurs.** Depuis peu, un administrateur peut changer « réservé aux administrateurs » d'un panneau dans l'interface de HA. Pour le Kanban, cela le ferait disparaître de la tablette et des parents non administrateurs. La carte, elle, fonctionnerait toujours, mais son lien « Ouvrir le Kanban » mènerait à une page vide pour un parent non administrateur.

## Lancer les tests

Versions de référence : **Python 3.14** (au moins 3.14.2) et `pytest-homeassistant==2026.11.3`, le paquet de test officiel de Home Assistant, qui épingle **HA 2026.11.3**. Voir `analyses/P1-a.md`, risque R1.

La CI (GitHub Actions, `.github/workflows/ci.yml`) fait foi. Elle lance à chaque PR trois jobs bloquants :
- `tests` : ruff et pytest sur Python 3.14 ;
- `hassfest` : la validation de l'intégration par Home Assistant ;
- `frontend` : `npm ci`, lint, typage, tests Vitest et construction du panneau, puis la vérification que le bundle commité est identique à celui construit.

L'option `-p no:respx`, recommandée par le README de `pytest-homeassistant`, est déjà dans `pyproject.toml`.

### Sous Linux ou WSL2

```sh
cd developpement
python3.14 -m venv .venv
.venv/bin/pip install -r requirements_test.txt
.venv/bin/pytest
.venv/bin/ruff check . && .venv/bin/ruff format --check .
```

### Sous Windows

Home Assistant ne prend pas Windows en charge (risque R2). Deux obstacles, contournés localement par `outils/windows/` :

1. HA importe les modules Unix `fcntl` et `resource`. Des substituts vides sont dans `outils/windows/`.
2. Le plugin de test HA interdit les sockets, or la boucle asyncio de Windows en crée une paire. Le plugin `shim_windows_pytest` lève cette interdiction.

```powershell
cd developpement
py -3.14 -m venv .venv
.venv\Scripts\python -m pip install -r requirements_test.txt
$env:PYTHONPATH = "outils\windows"
.venv\Scripts\python -m pytest -p shim_windows_pytest
Remove-Item Env:PYTHONPATH
.venv\Scripts\ruff check . ; .venv\Scripts\ruff format --check .
```

Le résultat sous Windows est indicatif : en cas d'écart, la CI Linux fait foi.

### Le panneau (frontend)

Node 26 et npm 11. Depuis `developpement/frontend` :

```sh
npm ci
npm run lint && npm run typecheck && npm test
npm run build      # puis committer custom_components/kanban_familial/frontend/
npm run demo       # page de démonstration : http://localhost:5173/demo/
```

Détails (reproductibilité du bundle, paramètres de la démonstration, licences) : `frontend/README.md`.
