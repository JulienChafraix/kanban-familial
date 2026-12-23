# developpement/

Le code de l'intégration Home Assistant `kanban_familial` et ses tests. Ce fichier s'adresse à qui veut lire, modifier ou publier l'intégration. Pour l'installer et s'en servir, voir le [README du dépôt](../README.md) et le [guide utilisateur](../docs/guide/guide-utilisateur.md).

## Le dépôt

### Les documents du projet

| Document | Source dans ce dépôt |
|---|---|
| Conception (besoin, existant, architecture, modèle de données, droits, automatisations, feuille de route, questions ouvertes) | [`conception/conception.html`](../conception/conception.html) |
| Maquettes (8 écrans et un sommaire, dont le mode enfants et la tâche récurrente) | [`conception/maquettes/project/`](../conception/maquettes/project/) |
| Suivi du projet (Kanban des tâches de développement et de logistique) | [`kanban-suivi.html`](../kanban-suivi.html) |
| Analyses des lots (périmètre, critères d'acceptation, plan, tests) | [`analyses/`](analyses/) |
| Journal des versions | [`CHANGELOG.md`](../CHANGELOG.md) |
| Guide de mise en service (l'installation à la maison, pas à pas) | [`mise-en-service.md`](mise-en-service.md) |

Les fichiers HTML s'ouvrent dans un navigateur. Les maquettes utilisent la famille fictive des exemples.

### Organisation

| Dossier | Contenu |
|---|---|
| `/` | Le README pour l'utilisateur, la licence, `hacs.json`, le journal des versions, le Kanban de suivi |
| `custom_components/kanban_familial/` (racine) | La **vitrine HACS**, lue par le Marketplace : le manifeste et l'icône, copiés de l'intégration (voir plus bas). Ce n'est pas l'intégration |
| `docs/guide/` | Les guides utilisateur en français et en anglais, et leurs images |
| `docs/media/` | Le GIF de l'accroche (FR et EN), les images fixes des clips vidéo et des modes opératoires (`docs/media/modes/`) ; les MP4 sont joints à la release |
| `docs/modes-operatoires/` | Les modes opératoires (lot P4-c) : une page par tâche et par langue, générée par `outils/video/modes.py pages`, les captures des étapes (`images/`) et les fiches PDF des enfants (`fiches/`) |
| `conception/` | La page de conception et le canevas des maquettes |
| `developpement/` | Le code (ce dossier) |
| `idees/` | Les pistes qui ne sont pas encore engagées |
| `.github/workflows/` | CI, bout en bout, vidéos, site de documentation, version (paquet et release), validation HACS |

Dans `developpement/` :

| Chemin | Contenu |
|---|---|
| `custom_components/kanban_familial/` | L'intégration : manifeste, config flow et flux d'options, modèle de données, stockage, gestionnaire, droits, API WebSocket, entités, actions, événements et notifications, panneau (`panneau.py` et le bundle construit dans `frontend/`), icône de marque (`brand/`) |
| `frontend/` | Les sources du panneau et de la carte (TypeScript, Lit), leurs tests et la page de démonstration : voir `frontend/README.md` |
| `tests/` | Les tests `pytest` |
| `e2e/` | Les tests de bout en bout dans une vraie Home Assistant (Playwright), les captures du guide, les prises des vidéos (`e2e/videos/`) et celles des modes opératoires (`e2e/videos/modes/`, `playwright.modes.config.ts`) |
| `site/` | Le site de documentation FR/EN (lot P4-d), construit depuis `docs/` : voir « Le site de documentation » plus bas |
| `outils/` | `paquet.py` (le zip d'une version), `images_guide.py` (les images du guide), `video/` (le montage des vidéos ; `video/modes/` : la structure et les textes des modes opératoires) ; `outils/windows/` : les contournements pour lancer les tests sous Windows (jamais utilisés en CI) |
| `analyses/` | Les analyses des lots |

### Feuille de route

| Phase | Contenu | État |
|---|---|---|
| P0 | Cadrage : conception, maquettes, environnement de test | fait |
| P1 | MVP : intégration, stockage, membres, groupes, projets, tickets, panneau, droits | fait |
| P2 | Intégration Home Assistant : entités, actions, événements, notifications | fait |
| P3 | Confort famille : carte murale, mode enfants, boîte à idées, tâches récurrentes | fait |
| P4 | Mise en service : tests, intégration continue, paquet HACS, guides, installation | livré à la fusion ; l'installation reste à faire ([`mise-en-service.md`](mise-en-service.md)) |

### HACS, la vitrine et le paquet

Depuis Home Assistant 2026.11, HACS est intégré à Home Assistant sous le nom de **Marketplace**, et l'intégration HACS ne s'installe plus. Le Kanban familial demandant 2026.11, ses utilisateurs l'installent tous par le Marketplace (voir le [README](../README.md#installation-par-le-marketplace-conseillée)). Pour le dépôt, rien ne change : le Marketplace lit toujours `hacs.json`, la validation reste l'action `hacs/action`, et le catalogue par défaut exige toujours des « topics » GitHub. Les fichiers, workflows et tests gardent donc le nom « HACS ». Dans la suite, « HACS » désigne le Marketplace.

HACS lit `custom_components/<domaine>/manifest.json` **dans l'arbre du dépôt**, même quand il installe le zip d'une release (`zip_release`). Le code vit dans `developpement/` : la racine porte donc une vitrine, `custom_components/kanban_familial/`, qui ne contient que `manifest.json`, `brand/icon.png`, `brand/icon@2x.png` et `LISEZMOI.md`. `tests/test_vitrine_hacs.py` vérifie qu'ils sont identiques à ceux de l'intégration. `hacs.json` déclare `hide_default_branch` : HACS ne propose que les releases, jamais `main`. Ce choix est un repli, à confirmer (question Q1 de `analyses/P4.md`) ; l'autre choix serait de déplacer `developpement/custom_components/` à la racine.

Le zip d'une version (`kanban_familial.zip`) est construit par `outils/paquet.py` : les fichiers de l'intégration **à sa racine** (HACS l'extrait tel quel dans `config/custom_components/kanban_familial/`), plus `LICENSE`, sans cache ni carte de sources, de façon déterministe.

```sh
python outils/paquet.py construire --sortie dist/kanban_familial.zip
python outils/paquet.py notes --version 1.10.0
```

Les exemples de prénoms (la famille fictive des maquettes) ne sont permis que dans `frontend/demo/`, dans `e2e/`, dans `docs/guide/` (les guides et leurs captures), dans `docs/media/` (les images des vidéos), dans `developpement/site/` (les textes de l'accueil) et dans `docs/modes-operatoires/` (les pages et les images des modes opératoires). `tests/test_donnees_neutres.py` les refuse dans le code de l'intégration, les tests et la documentation du panneau. Les vrais prénoms ne vont nulle part dans le dépôt.

## Où en est le code

**Version 1.10.0** (lot P3-p, stockage 1.17, API : 50 commandes, protocole 1) : l'action `mes_taches` (lecture seule, réponse obligatoire, pour le compte qui appelle) et le champ `reference` de `create_ticket`, qui rend le ticket existant à un appel rejoué. Les références sont dans une collection à part du stockage, `references_tickets`, jamais dans `Ticket` : aucune sortie ne les montre. La recherche et la création sont dans le même tour de boucle (`KanbanManager.async_creer_ticket_une_fois`). Voir `analyses/P3-p.md` et la section 8.7 du guide utilisateur.

**Version 1.9.0** (lot P3-n, stockage 1.16, API : 50 commandes, protocole 1) : parler au Kanban avec un assistant (Claude, Gemini, Assist). L'intégration déclare une API LLM de Home Assistant, `kanban_familial`, servie par le serveur MCP de HA (`/api/mcp`) et par les agents de conversation : 13 gestes, aperçu puis confirmation, réglage « Assistants IA » éteint par défaut. Code dans `custom_components/kanban_familial/assistants/` ; la préparation des gestes est partagée avec le WebSocket (`gestes.py`). Voir `analyses/P3-n.md` et `../docs/guide/assistants.md`.

**Version 1.8.2** (lots P3-l et P3-m, affichage seulement, sans changement du stockage ni de l'API) : filtrer dans chaque vue, réduire et ouvrir les panneaux. Voir `analyses/P3-l.md`, `analyses/P3-m.md` et `frontend/README.md`.

**Version 1.8.1** (correctif de lisibilité, sans changement du stockage ni de l'API) : textes lisibles en thème sombre. Voir le `CHANGELOG.md`.

**Version 1.8.0** (lot P3-k, stockage 1.15, API : 48 commandes, protocole 1) : une limite d'envies par jour, pour la famille et par enfant. Voir le lot P3-k plus bas et `analyses/P3-k.md`.

**Version 1.7.0** (lot P3-j, stockage 1.14, API : 48 commandes, protocole 1) : une carte récurrente pas faite à temps reste en retard (par défaut), ou disparaît le lendemain. Voir le lot P3-j plus bas et `analyses/P3-j.md`.

**Version 1.6.0** (lot P3-i, stockage 1.13, API : 48 commandes, protocole 1) : l'heure d'apparition des tâches récurrentes. En « Le jour prévu, pas avant », la carte attendue peut n'apparaître qu'à une heure choisie (« À partir de »). Voir le lot P3-i plus bas et `analyses/P3-i.md`.

**Version 1.5.0** (lot P3-h, stockage 1.12, API : 48 commandes, protocole 1) : les envies proposées par les parents, chacune avec son prix en étoiles, montrées aux enfants avant l'écriture libre. Voir le lot P3-h plus bas et `analyses/P3-h.md`.

**Version 1.4.0** (lot P3-g, stockage 1.11, API : 44 commandes, protocole 1) : les coups de main à vérifier. Pour un enfant choisi, un parent valide le coup de main (panneau, fiche, notification à boutons, action `verifier_coup_de_main`) avant que l'étoile arrive. Voir le lot P3-g plus bas et `analyses/P3-g.md`.

**Version 1.3.0** (lot P3-f, stockage 1.10, API : 43 commandes, protocole 1) : l'interface en anglais. Un réglage de famille `langue` (`auto` « Comme Home Assistant », `fr`, `en`) vaut pour le panneau, la carte murale, son éditeur et les notifications. Voir le lot P3-f plus bas et `analyses/P3-f.md`.

**Version 1.2.0** (lot P3-e, stockage 1.9, API : 43 commandes, protocole 1) : les modèles de tâches, un ticket prérempli qu'un parent ajoute en un toucher (bouton « Modèles », bouton Home Assistant par modèle, action `appliquer_modele`). Voir le lot P3-e plus bas et `analyses/P3-e.md`.

**Version 1.1.0** (lot P3-d, stockage 1.8, API inchangée : 36 commandes, protocole 1) : une tâche récurrente n'apparaît que le jour prévu, et le couloir de l'enfant choisi passe en premier en mode enfants. Voir le lot P3-d plus bas et `analyses/P3-d.md`.

**Version 1.0.0** (lot P4, stockage 1.7 et API inchangés) : la première version publique. Le lot P4 ajoute la couverture des tests, le bout en bout dans une vraie Home Assistant, le paquet HACS, le workflow de version et les guides utilisateur. Voir `analyses/P4.md`.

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
| `services.py`, `services.yaml` | Actions `kanban_familial.create_ticket` (réponse facultative `{ticket_id, statut, deja_cree}` ; `reference` depuis P3-p), `move_ticket` (motif obligatoire pour `en_attente`), `assign_ticket` et `archive_done` (réponse facultative `{nombre, ticket_ids}`) ; depuis P3-p, `mes_taches` (réponse obligatoire). Enregistrées dans `async_setup` : sans entrée chargée, elles lèvent `ServiceValidationError`. Schémas fermés ; sélecteurs, traductions (`services`, `selector`) et icônes |
| `references.py` | Un projet, un membre ou un groupe se désigne par son identifiant ou par son nom, sans tenir compte de la casse ni des accents ; l'identifiant l'emporte ; un nom partagé par plusieurs objets actifs est une erreur qui les cite |
| `evenements.py`, `diffusion.py` | Événements `kanban_familial_ticket_created`, `_moved`, `_assigned`, `_archived` et `_reminder`, émis après la mise à jour des entités, avec le contexte de l'écriture |
| `notifications.py` | Notifications aux parents par l'app Companion : à l'assignation d'un parent (ou à un ticket de son groupe sans responsable), quand un ticket d'un enfant passe en Fait, quand un enfant, la tablette ou Assist propose une idée, le jour d'une relance. Jamais à l'auteur. Téléphones : ceux de la `person` du parent et ceux enregistrés par son compte (`notify.mobile_app_…` si aucune autre app n'a le même nom, sinon l'entité `notify` de l'app, sans lien). Si deux téléphones portent le même nom (même modèle, app réinstallée), la notification arrive sans lien ; renommer l'appareil dans l'app Companion, ou supprimer l'ancienne intégration `mobile_app` de l'app réinstallée, rend le lien. Envoi en tâche de fond |
| `travail.py` | Chaque jour à 8 h (heure de HA), et au démarrage (P3-d : aussi à minuit, voir plus bas) : archivage des faits plus anciens que le réglage, relance des tickets en attente arrivés à leur date (ils restent en attente, remontent en tête et sont marqués « à relancer ») |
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

Depuis la version 1.1.0 (lot P3-d), la carte d'une règle « le jour même » naît à minuit : `_created` part donc la nuit. Pour une annonce vocale, ajoutez une condition d'heure (par exemple `condition: time` avec `after: "07:30:00"`), ou déclenchez sur le capteur `sensor.kanban_<membre>_a_faire`.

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

**Lot P3-k** (version 1.8.0, stockage 1.15, 48 commandes, protocole 1) : limiter le nombre d'envies par jour. Voir `analyses/P3-k.md`.

| Fichier | Rôle |
|---|---|
| `const.py`, `models.py`, `storage.py` | Store 1.15 : `limite_envies_jour` des réglages (`aucune`, par défaut, ou 1 à 10) et des membres (`famille`, par défaut, `aucune`, ou 1 à 10). Migration 1.14 → 1.15 : les défauts partout, rien ne change |
| `etoiles.py` | Logique pure : compte du jour tiré du journal (réservations du jour, heure de HA, moins les places libérées), limite effective, fin du jour. Rien de nouveau n'est stocké |
| `manager.py` | Contrôle de la limite dans `async_proposer_envie`, dans la même écriture que la demande, après les contrôles existants et avant les étoiles ; un compte est republié quand il change sans mouvement (réglage, rôle, ticket désarchivé) |
| `droits.py`, `websocket.py` | Erreur `limite_envies` ; `envies_jour` (`faites`, `limite`, `fin`) dans chaque compte d'étoiles ; `limite_envies_jour` retiré des membres envoyés aux non-parents, instantané et événements |
| `frontend/` | Jetons et état « fini » dans « Choisis une envie », la tirelire, « Mes étoiles » et l'écriture libre ; « Envies par jour et par enfant » dans les Options. Le panneau se réabonne quand le profil de son compte change. Voir `frontend/README.md` |

**Comportements à confirmer** (questions Q1 à Q5 de l'analyse, replis appliqués) : « Pas maintenant » libère la place ; le jour de la demande compte, pas celui du « Oui » ; abaisser la limite ne retire rien ; le compte repart à zéro à minuit, sans report ; pas de limite à zéro.

**Retour arrière en 1.7.0** : le stockage 1.14 relit un fichier 1.15 et perd `limite_envies_jour` (famille et enfants) à sa prochaine écriture. Les étoiles et les demandes ne bougent pas. Au retour en 1.8.0, les limites sont à saisir de nouveau.

**Non vérifié sans instance de HA** (carte l06) : le passage de minuit sur la vraie tablette, écran resté allumé (vérifié en Python à horloge figée et en Vitest).

**Lot P3-j** (version 1.7.0, stockage 1.14, 48 commandes, protocole 1) : les cartes récurrentes pas faites à temps. Voir `analyses/P3-j.md`.

| Fichier | Rôle |
|---|---|
| `const.py`, `models.py`, `storage.py` | Store 1.14 : `si_depassee` des règles (`garder`, par défaut, ou `retirer`), `retiree` et `sursis_le` des tickets. Migration 1.13 → 1.14 tolérante (`garder`, `false`, `null` partout) |
| `recurrence.py` | Logique pure : `est_depassee` (carte ouverte, jour d'échéance passé ; l'heure ne compte pas), `est_a_retirer` (sans sursis du jour) et `sursis`, posé sur une carte rouverte après son jour, ou dont l'échéance est avancée à une date passée |
| `manager.py` | `_retirer_depassees` archive la carte (`retiree`) et prépare la suivante, dans une seule écriture et une seule publication ; jamais une carte dans Fait, jamais deux cartes ouvertes. Appelée par les passages de `travail.py`, la modification et la reprise d'une règle. Après un retrait, « Après avoir été finie » compte depuis l'échéance de la carte retirée |
| `travail.py` | Mêmes quatre déclencheurs : le retrait précède les naissances, dans le même passage |
| `evenements.py` | `_archived` porte `retiree` |
| `websocket.py` | `si_depassee` facultatif dans `recurrence/creer`, `modifier` et `apercu` ; `nb_retirees` dans l'aperçu ; `retiree` et `sursis_le` ne sont jamais lus d'un client |
| `frontend/` | « Si elle n'est pas faite à temps ? » dans Répéter, l'annonce de la carte en retard retirée tout de suite, « Pas faite N fois » dans l'historique. Voir `frontend/README.md` |

**Comportements à confirmer** (questions Q1 à Q6 de l'analyse, replis appliqués) : une heure d'échéance ne change rien, le retrait est à minuit ; toute carte ouverte est retirée, jamais une carte dans Fait, et une carte rouverte reste jusqu'au minuit suivant ; le tour passe et le numéro est consommé ; après un arrêt de HA, une seule carte, pour aujourd'hui ou la prochaine date ; choisir l'option retire la carte déjà en retard ; l'option est permise avec « Après avoir été finie ».

**Retour arrière en 1.6.0** : le stockage 1.13 relit un fichier 1.14 et perd `si_depassee`, `retiree` et `sursis_le` à sa prochaine écriture. Les cartes pas faites restent de nouveau en retard ; celles déjà retirées restent archivées. Au retour en 1.7.0, l'option est à choisir de nouveau.

**Non vérifié sans instance de HA** (carte l06) : le retrait réel à minuit sur HA OS, sur plusieurs jours (vérifié en Python à horloge figée).

**Lot P3-i** (version 1.6.0, stockage 1.13, 48 commandes, protocole 1) : l'heure d'apparition des tâches récurrentes. Voir `analyses/P3-i.md`.

| Fichier | Rôle |
|---|---|
| `const.py`, `models.py`, `storage.py` | Store 1.13 : `heure_apparition` des règles (HH:MM ou `null`). Migration 1.12 → 1.13 tolérante (`null` partout). Validation : seulement en `le_jour_meme`, et `modele.heure` pas plus tôt (refus sur le champ `heure_apparition`) |
| `recurrence.py` | `instant_apparition(jour, heure, fuseau)` : l'instant UTC de la naissance ; une heure qui n'existe pas (passage à l'heure d'été) avance à la première minute qui existe, une heure doublée prend la première |
| `manager.py` | `_carte_due` : la seule règle « la carte est-elle due ? » (jour passé, ou aujourd'hui sans heure, ou heure atteinte), utilisée au passage en Fait, à la naissance, à la création, à la modification et à la réparation. `prochaine_apparition(maintenant)` : le prochain instant à viser |
| `travail.py` | Quatre déclencheurs : **minuit**, **8 h**, le **démarrage** et l'**heure d'apparition**, une minuterie unique (`async_track_point_in_utc_time`) vers `prochaine_apparition`, réarmée à chaque publication d'une règle, à un changement de fuseau (`core_config_updated`) et après chaque passage ; elle lance un passage « naissances seules » |
| `notifications.py` | Inchangé : une carte née à 8 h ou plus tard est annoncée à sa naissance, avant 8 h à 8 h (`annonce_differee`) ; une naissance due à un geste est annoncée tout de suite |
| `websocket.py` | `heure_apparition` facultatif dans `recurrence/creer`, `recurrence/modifier` (parents seulement) et `recurrence/apercu` |
| `frontend/` | « À partir de » sous « Le jour prévu, pas avant », avec « Vider » ; résumé « … à 17 h 30 », « Prochaine : … à 17:30 », « La première carte apparaîtra aujourd'hui à 17:30. ». Voir `frontend/README.md` |

**Comportements à confirmer** (questions Q1 à Q5 de l'analyse, replis appliqués) : les parents seulement sont prévenus ; pas d'heure de calme le soir (22:00 est annoncé à 22:00) ; HA arrêté à l'heure, la carte naît au démarrage, une seule ; changer ou vider l'heure d'une carte attendue aujourd'hui la fait naître tout de suite si la nouvelle heure est passée ; une règle sans carte au tableau s'ouvre par « Modifier la règle » (Paramètres › Tâches récurrentes), dans la fiche de la règle seule (`DemandeFiche` en mode `regle`, `recurrence/modifier`).

**Retour arrière en 1.5.0** : le stockage 1.12 relit un fichier 1.13 et perd les heures à sa prochaine écriture ; une carte attendue aujourd'hui naît au démarrage de la 1.5.0, les suivantes à minuit. Au retour en 1.6.0, les heures sont à ressaisir.

**Non vérifié sans instance de HA** (carte l06) : la naissance à l'heure sur HA OS sur plusieurs jours, l'annonce sur un vrai téléphone, le passage réel à l'heure d'été et d'hiver (vérifié en Python à horloge figée).

**Lot P3-h** (version 1.5.0, stockage 1.12, 48 commandes, protocole 1) : les envies proposées par les parents. Collection `envies_proposees` (titre, picto, prix de 1 à 50, `pour` tous ou certains enfants, « Une seule fois »), préremplie par la migration 1.11 → 1.12 avec les quatre suggestions d'avant, dans la langue de la famille ; `envie.proposee` dans les tickets. Quatre commandes parents `envie_proposee/creer`, `modifier`, `archiver`, `ordonner` ; `envie_proposee_id` dans `envie/proposer` (titre, picto et prix pris côté serveur). Une envie « Une seule fois » sort de la liste dans la même écriture que le débit. Une envie n'est jamais un coup de main : la vérification de P3-g ne la touche pas. Voir `analyses/P3-h.md`.

**Lot P3-g** (version 1.4.0, stockage 1.11, 44 commandes, protocole 1) : les coups de main à vérifier. Pour un enfant choisi, l'étoile d'un coup de main passé dans Fait attend qu'un parent valide. Voir `analyses/P3-g.md`.

| Fichier | Rôle |
|---|---|
| `const.py`, `models.py`, `storage.py` | Store 1.11 : `Ticket.verification` (nul, `{etat: "a_verifier", id, enfants, depuis}` ou `{etat: "refusee", par, le, mot}`), `Membre.coups_de_main_a_verifier` (enfants seulement), réglage `notifier_verification`. `Ticket.valider` refuse une attente hors de Fait, un refus dans Fait, un mot de plus de 200 caractères. Migration 1.10 → 1.11 : champs ajoutés à leur valeur neutre |
| `etoiles.py` | `rapprocher_avec_retenue` (un enfant soumis dont le geste n'est pas celui d'un parent est retenu au lieu d'être crédité), `suivre_verification` (tableau 3.4 de l'analyse), `gains_de_validation`, `en_attente`, `tickets_a_verifier`. `rapprocher` garde sa signature |
| `droits.py`, `changements.py` | `geste_parent(origine)` : pas d'origine, ou profil parent hors mode enfants. `Origine.mode_enfants`. `verifier_verification` : parents (et système) seulement, sur toutes les voies. `Publication.etapes` : les étapes de vérification du lot (`EtapeVerif`) |
| `manager.py` | L'attente se calcule dans la même écriture que le rapprochement (`_verification_ecrite`), sans attente nouvelle. `async_verifier_coup_de_main(ticket_id, decision, mot, version_attendue, jeton, origine)` : une seule publication. Le refus d'une dernière carte « le jour même » efface `attendue_le`. Archiver un ticket, archiver un enfant ou le passer parent abandonne ou filtre les attentes |
| `websocket.py` | `ticket/verifier` (44ᵉ commande) : `ticket_id`, `version`, `decision` (`valider`, `pas_encore`), `mot` (avec `pas_encore` seulement) ; réponse `{ticket, gagnants}`. `mode_enfants` facultatif dans `ticket/deplacer` (ne fait qu'ajouter une vérification). `coups_de_main_a_verifier` dans `membre/modifier`, `notifier_verification` dans `reglages/modifier` |
| `services.py`, `evenements.py`, `sensor.py` | Action `verifier_coup_de_main` (réponse `{ticket_id, statut, gagnants}`). Événement `kanban_familial_ticket_review` (`etape` : `a_verifier`, `validee`, `refusee`, `abandonnee` ; `enfants`, `gagnants`, `mot`). Capteur `sensor.kanban_a_verifier` (`unique_id` `a_verifier`, attribut `titres`) et attribut `en_attente` d'`etoiles_semaine` |
| `notifications.py`, `diffusion.py`, `langues/` | Notification `verification` (remplace `fait_enfant` pour ce ticket ; le parent prêteur en mode enfants est prévenu) avec deux boutons : `KANBAN_FAMILIAL_VALIDER_<ticket>_<jeton>` (`authenticationRequired`) et un `URI` vers `/kanban-familial/a-verifier/<ticket>`. La diffusion écoute `mobile_app_notification_action` (acteur résolu par le contexte de l'enregistrement de l'app, comme une action) et envoie `clear_notification` aux services `notify.mobile_app_*` des parents quand l'attente se termine |

**Le bouton Valider est sûr** (hypothèse H1 vérifiée dans HA 2026.11.3) : `fire_event` par WebSocket ou REST exige un administrateur, et le webhook `mobile_app` émet l'événement avec le compte qui a enregistré l'app. Un téléphone d'enfant ou de tablette est refusé et journalisé ; un jeton périmé ne tranche rien.

**Retour arrière en 1.3.0** : le stockage 1.10 relit un fichier 1.11 et perd à sa prochaine écriture les attentes, les refus et le réglage par enfant. Les étoiles en attente ne seront jamais données : valider ou refuser ce qui attend avant le retour, ou corriger ensuite le solde. Au retour en 1.4.0, il faut recocher les enfants.

**Non vérifié sans instance de HA** (carte l06) : les boutons de la notification et `authenticationRequired` dans l'app Companion (Android et iOS), l'effacement par `clear_notification`, l'événement `mobile_app_notification_action` d'un vrai téléphone.

**Lot P3-f** (version 1.3.0, stockage 1.10, 43 commandes, protocole 1) : l'interface en anglais et le choix de la langue. Voir `analyses/P3-f.md`.

| Fichier | Rôle |
|---|---|
| `const.py`, `models.py`, `storage.py` | Store 1.10 : réglage `langue` (`auto` par défaut). À la lecture, `auto` ou tout code de 2 ou 3 lettres minuscules (une version plus récente peut en avoir écrit un autre, lu comme `auto`). Migration 1.9 → 1.10 : `langue` à `auto` |
| `websocket.py` | `reglages/modifier` accepte `langue` ∈ `LANGUES_REGLAGE` (`auto`, `fr`, `en`), parents seulement (`verifier_administration` : ni enfant, ni écran partagé, ni lecteur). Champ facultatif : le protocole reste 1 |
| `langues/` | Les textes que le serveur envoie tels quels, une classe par langue (`fr.py`, reprise exacte des textes de la 1.2.0 ; `en.py`), conformes au contrat `TextesServeur` (`contrat.py`). `langue_serveur(reglage, hass.config.language)` : le réglage forcé, sinon `fr*` → français, sinon anglais |
| `notifications.py`, `modeles.py`, `manager.py` | Les phrases des notifications, du message de test et des messages des modèles (action `appliquer_modele`, `modele/appliquer`, `modele/annuler`) passent par `KanbanManager.textes_serveur()`. La logique (quel cas, quels destinataires) ne change pas |
| `frontend/` | Dictionnaires `textes/fr.ts` et `textes/en.ts`, langue résolue par écran (`hass.language` en `auto`), choix « Langue » en tête de Paramètres › Options. Voir `frontend/README.md` |

**Pourquoi des modules Python plutôt que `translations/`** : les catégories de `translations/*.json` sont fermées (pas de place pour des notifications), elles n'ont que des paramètres nommés (ni pluriel, ni énumération, ni date), et `async_get_translations` est une coroutine alors que les notifications se calculent dans un rappel synchrone. `translations/` ne change pas : le réglage n'apparaît ni dans les options de l'entrée ni dans une entité. Les noms des entités suivent la langue du système HA, par le mécanisme de HA.

**Ajouter une langue** : côté serveur, un module `langues/xx.py` (une classe qui remplit `TextesServeur`), une entrée dans `langues.TEXTES` et la valeur dans `const.LANGUES_REGLAGE` ; côté panneau, un dictionnaire `textes/xx.ts` et une entrée dans le choix (voir `frontend/README.md`).

**Comportements à confirmer** (questions Q1 à Q3 de l'analyse, replis appliqués) : Q1, les quelque 230 messages d'erreur du serveur restent en français ; en anglais, le panneau affiche un texte générique selon le code du refus (les champs fautifs restent surlignés) ; Q2, les projets et groupes créés à l'installation gardent leurs noms français ; Q3, l'aide de « Comme Home Assistant » précise que les notifications suivent la langue du système.

**Retour arrière en 1.2.0** : le stockage 1.9 relit un fichier 1.10 et perd le réglage à sa prochaine écriture. Au retour en 1.3.0, la migration le remet à `auto` : il faut le refaire. Les notifications d'une maison dont le système HA n'est pas en français passent en anglais dès la mise à jour (réglage `fr` pour les garder en français).

**Non vérifié sans instance de HA** (carte l06) : les notifications en anglais sur un vrai téléphone, le choix de la langue dans l'app Companion et sur la tablette.

**Lot P3-e** (version 1.2.0, stockage 1.9, 43 commandes) : les modèles de tâches. Voir `analyses/P3-e.md`.

| Fichier | Rôle |
|---|---|
| `const.py`, `models.py`, `storage.py` | Store 1.9 : collection `modeles` (`nom`, `contenu` au format du modèle de ticket des récurrences, `pour` = `chacun`, `ensemble` ou `groupe`, `membres`, `echeance` relative, `ordre`, `archive`, `version`) et `modele_id` des tickets (l'origine, sans lien vivant). Migration 1.8 → 1.9 : aucun modèle, `modele_id` nul |
| `modeles.py` | Calcul pur : échéance réelle (date locale de HA), membres visés (archivés ignorés), doublon Q1 (un membre qui a un ticket ouvert du même modèle est sauté ; un groupe qui a le sien aussi), messages en clair de l'application et de « Annuler » |
| `manager.py` | `async_creer_modele`, `modifier`, `archiver`, `supprimer`, `ordonner` ; `async_appliquer_modele` : contrôles, doublon et création des tickets **dans la même écriture**, sans attente avant la publication ; `async_annuler_application` : archive seulement les tickets nés d'un modèle et inchangés (version égale) |
| `droits.py`, `websocket.py` | Sept commandes `modele/*`, parents seulement ; les modèles ne vont dans l'instantané et les événements que pour un parent (ni enfant, ni tablette, ni lecteur) |
| `button.py` | Plateforme `button` : un bouton `button.kanban_modele_<nom>` par modèle actif (`unique_id` `modele_<id>`, attribut `modele_id`). `async_press` lit le contexte en première instruction ; un parent ou le système (sans utilisateur) appuie, la tablette et un enfant sont refusés |
| `services.py`, `services.yaml` | Action `kanban_familial.appliquer_modele` (`modele` : bouton, identifiant ou nom ; `membres`, `echeance`, `jours`), réponse facultative : `ticket_ids`, `membres_sautes`, `tickets_existants`, `message` |
| `evenements.py` | `kanban_familial_ticket_created` porte `modele_id` |
| `frontend/` | Bouton « Modèles » (en-tête ; paire du bas au téléphone), feuille « Ajouter depuis un modèle » avec « Choisir… », message avec « Annuler », cartes mises en valeur ; Paramètres › Modèles de tâches ; « Enregistrer comme modèle ». Voir `frontend/README.md` |

**Comportements à confirmer** (questions Q1 à Q3 de l'analyse, replis appliqués) : Q1, un membre qui a déjà un ticket ouvert du même modèle est sauté ; Q2, un enfant ne déclenche pas de modèle ; Q3, pas de bouton « Modèles » sur la carte murale (un bouton de tableau de bord le remplace). Le nom de l'action reste `appliquer_modele` (celui du brief).

**Retour arrière en 1.1.0** : le stockage 1.8 relit un fichier 1.9 et perd à sa prochaine écriture les modèles et le `modele_id` des tickets. Il faudra recréer les modèles au retour en 1.2.0. Les boutons restent « indisponibles » sous 1.1.0.

**Non vérifié sans instance de HA** (carte l06) : le bout en bout P3-e (`e2e/tests/fumee.spec.ts`, « P3-e : un modèle et son bouton » ; Docker absent du poste de développement : relu, pas lancé), l'appui réel d'un bouton depuis un tableau de bord, une étiquette NFC et Assist, le panneau dans l'app Companion.

**Lot P3-d** (version 1.1.0, stockage 1.8) : une tâche récurrente visible le jour même seulement, et le couloir de l'enfant choisi en premier. Voir `analyses/P3-d.md`.

| Fichier | Rôle |
|---|---|
| `const.py`, `models.py`, `storage.py` | Store 1.8 : `apparition` (`le_jour_meme` par défaut, ou `des_que_faite`) et `attendue_le` des règles, `annonce_differee` des tickets. Migration 1.7 → 1.8 : toutes les règles passent en `le_jour_meme`, une carte déjà créée pour plus tard reste en place |
| `manager.py` | En `le_jour_meme`, le passage en Fait (ou une carte ouverte sautée) calcule la date suivante : aujourd'hui, la carte naît tout de suite ; plus tard, la règle **retient la date attendue** et ne crée rien. `async_faire_naitre_cartes` crée les cartes attendues dont la date est arrivée (qui la fait est calculé ce jour-là), répare une règle sans carte ni date, en une publication ; `async_annoncer_cartes` lève le drapeau d'annonce. Changer de mode, recalculer, arrêter, reprendre suivent la date attendue |
| `travail.py` | Trois déclencheurs (quatre depuis P3-i : l'**heure d'apparition**, voir le lot P3-i) : **minuit** (naissances seules, annonce différée), **8 h** (naissances, archivage, relances, puis annonces) et le **démarrage** (même passage que 8 h ; avant 8 h, l'annonce attend 8 h). Un minuit qui n'existe pas (passage à l'heure d'été à minuit) est rattrapé à 8 h |
| `notifications.py` | « À votre tour » d'une carte née la nuit part à 8 h, quand le drapeau `annonce_differee` tombe ; une carte née au démarrage après 8 h est annoncée tout de suite |
| `websocket.py` | `recurrence/creer` et `recurrence/modifier` acceptent `apparition` (parents seulement) ; l'aperçu d'une règle qui attend renvoie d'abord la carte attendue (`attendue: true`) |
| `frontend/` | « Quand la carte apparaît-elle ? » dans la fiche, « Prochaine … (apparaît ce jour-là) » dans la fiche, l'aperçu et les Paramètres ; en mode enfants, le couloir de l'enfant choisi d'abord. Voir `frontend/README.md` |

**Comportements à confirmer** (questions Q1 à Q4 de l'analyse, replis appliqués) : l'annonce d'une carte née la nuit part à 8 h ; HA arrêté le jour prévu, la carte naît au redémarrage avec sa date prévue (en retard), une seule ; passer à `des_que_faite` crée la carte attendue ; une règle qui attend ne se modifie que depuis sa dernière carte.

**Retour arrière en 1.0.0** : le stockage 1.7 relit un fichier 1.8 et perd à sa prochaine écriture l'option et les dates attendues. Les tâches qui attendaient leur carte restent sans carte jusqu'au retour en 1.1.0, qui recalcule leur date (réparation au premier passage) ; une tâche réglée sur `des_que_faite` revient alors à `le_jour_meme`.

**Non vérifié sans instance de HA** (carte l06) : la naissance réelle à minuit sur HA OS, l'annonce de 8 h sur un vrai téléphone, le bout en bout P3-d (Docker absent du poste de développement : relu, pas lancé).

**Lot P3-c** (version 0.9.0, stockage 1.7 et API inchangés) : la carte Lovelace `custom:kanban-familial-card`, pour la tablette murale et les tableaux de bord. Voir `analyses/P3-c.md`.

| Fichier | Rôle |
|---|---|
| `panneau.py` | `async_enregistrer_carte` : au démarrage, ajoute une seule URL aux modules du frontend (`frontend.add_extra_js_url`) : `/kanban_familial_static/kanban-familial-carte.js?v=<empreinte du chargeur>&b=<empreinte du bundle>`. Sans l'intégration `frontend` (tests) ou sans l'un des deux fichiers : un message au journal, le panneau et l'API restent utilisables |
| `frontend/kanban-familial-carte.js` | Le chargeur (6 Ko, sans Lit), chargé sur chaque page de HA : il déclare la carte au sélecteur de cartes, valide sa configuration tout de suite, et n'importe le bundle qu'à l'affichage d'une carte ou de son éditeur |
| `frontend/kanban-familial-panel.js` | Le bundle unique : le panneau, la carte (`kf-carte-murale`) et son éditeur visuel (`kanban-familial-card-editor`). La carte et le panneau l'importent à la même URL : il n'est téléchargé et évalué qu'une fois |
| `frontend/` (sources) | Socle commun du panneau et de la carte, carte, disposition « un enfant à la fois », éditeur, retour automatique, visibilité. Voir `frontend/README.md` |

La carte n'a besoin d'aucune ressource Lovelace : l'intégration la charge toute seule. Elle se configure dans l'éditeur visuel (dans la langue du Kanban) ou en YAML. Ses options :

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

Les clés gérées par HA (`type`, `grid_options`, `layout_options`, `view_layout`, `visibility`) sont acceptées ; une clé inconnue est ignorée, avec un avertissement dans la console et dans l'éditeur. Une valeur invalide affiche une erreur à la place de la carte, dans la langue du profil de l'utilisateur. Les identifiants sont ceux du Kanban (`maison`, `quotidien`, `enfants`…), stables quand on renomme. La carte se configure aussi dans l'éditeur visuel.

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
- `tests` : ruff, puis pytest sur Python 3.14 avec la couverture ;
- `hassfest` : la validation de l'intégration par Home Assistant ;
- `frontend` : `npm ci`, lint, typage, tests Vitest avec la couverture et construction du panneau, puis la vérification que le bundle commité est identique à celui construit.

S'y ajoutent le bout en bout (`e2e.yml`, plus bas), la passe à blanc du workflow de version (`release.yml`) et la validation HACS (`validate.yml`).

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

### Couverture

- **Python** : `pytest --cov` mesure les lignes et les branches de `custom_components/kanban_familial` (configuration et seuil dans `pyproject.toml`, `[tool.coverage.*]`). Le seuil, 97 %, est la mesure du lot P4 arrondie au point inférieur : la couverture ne peut plus baisser sans qu'on le voie. Le job `tests` écrit le tableau dans son résumé et dépose `coverage.xml` (artefact `couverture-python`).
- **Frontend** : `npm run test:couverture` mesure `src/` (seuils dans `vite.config.ts` : lignes 94 %, branches 86 %, fonctions 91 %, instructions 91 %). Le job `frontend` écrit le résumé et dépose le rapport (artefact `couverture-frontend`).

Un seuil se révise dans la PR qui l'explique.

## Bout en bout

`e2e/` contient les tests de bout en bout : une **vraie Home Assistant** en conteneur, l'intégration installée depuis le zip du paquet (comme HACS), et Playwright qui pilote le panneau. Ils ne tournent que dans GitHub Actions (`.github/workflows/e2e.yml`) : il faut Docker, et aucune Home Assistant réelle n'est jamais contactée.

- **Quand** : à chaque PR qui touche l'intégration, `e2e/` (sauf `e2e/videos/` et `playwright.videos.config.ts`, qui ont leur workflow), `outils/paquet.py` ou le workflow ; à chaque push sur `main` ; chaque lundi ; à la main (`gh workflow run e2e.yml --ref <branche>`, une fois le workflow sur `main`).
- **Quelles versions** : HA **2026.11.3**, la référence, bloquante ; et `stable`, la HA du moment, en informatif (`continue-on-error`). La version réelle s'écrit dans le résumé du job.
- **Quoi** :
  - `outils/ha.ts` passe l'assistant de démarrage par l'API et crée les comptes (un parent administrateur, un parent non administrateur, la tablette, un invité), avec des mots de passe tirés au hasard ;
  - `tests/parcours.spec.ts` : ajout de l'intégration par l'interface, membres et projet, ticket et glisser vu par un second écran, écran partagé au nom d'un enfant, refus d'une action interdite ;
  - `tests/fumee.spec.ts` : entités `todo`, `sensor` et `calendar`, carte murale dans un tableau de bord ;
  - le workflow vérifie enfin que le journal de HA ne contient aucune erreur de l'intégration.
- **Diagnostic** : le rapport Playwright, les captures d'un échec, `docker logs` et `home-assistant.log` sont déposés en artefact (`e2e-<version>`), même en cas d'échec.
- **Secrets** : avant tout dépôt, `e2e/outils/revoquer.ts` révoque tous les jetons de la HA de test, HA est arrêtée, puis `outils/purge_secrets.py` supprime toute archive (trace Playwright, copie du rapport) qui contient encore une valeur de `.auth/comptes.json`. Les traces posent les jetons au démarrage du navigateur : en pratique, celles d'un échec sont supprimées. S'il reste un autre fichier avec un secret, rien n'est déposé.
- **Données** : la famille fictive des exemples, seulement dans `e2e/` (avec `frontend/demo/`, `docs/guide/` et `docs/media/`, les seuls endroits permis de ces prénoms). Les coordonnées de la configuration sont celles d'une place publique.

En local, sans Docker, on peut seulement lancer Playwright contre une HA de test qu'on aurait soi-même (`HA_URL`), neuve (l'assistant de démarrage ne doit pas être passé), avec Edge à la place de Chromium (`PW_CANAL=msedge`) :

```sh
cd developpement/e2e
npm ci
HA_URL=http://localhost:8123 PW_CANAL=msedge npx playwright test --project=parcours --project=fumee
```

### Les captures du guide

Le job de référence prend aussi les captures du guide utilisateur (`e2e/tests/captures.spec.ts`, projet `captures`), après le parcours, sur la même instance : il complète le jeu de démonstration par l'API, puis photographie chaque écran (page seule, sans barre d'adresse). Cette étape ne bloque pas la CI. `outils/images_guide.py` convertit ensuite les PNG en WebP (1280 px de large et 250 Ko au plus, sans métadonnées) ; le résultat est l'artefact `captures-guide` (7 jours).

Pour mettre à jour les images du guide :

```sh
gh run download <identifiant de l'exécution> -n captures-guide -D captures-guide
```

Puis **regarder chaque image** : prénoms d'exemple seulement, aucun nom d'hôte, aucune adresse, aucun jeton. Copier ensuite les images retenues dans `docs/guide/images/`. `tests/test_publication.py` vérifie le format, le poids, la largeur et l'absence de métadonnées. Pour un écran que la vraie HA ne sait pas montrer, le repli est la page de démonstration (`frontend/README.md`), convertie par le même script :

```sh
python outils/images_guide.py <dossier des PNG> ../docs/guide/images
```

### Les vidéos

Une présentation (2 min), une accroche (30 s) et un clip par fonction (20 à 40 s), en français et en anglais, sans son, avec des textes à l'écran. Elles sont tournées dans une Home Assistant jetable, comme le bout en bout, et montées par `outils/video/`.

- **Les prises** (`e2e/videos/`, `playwright.videos.config.ts`) : dix tests Playwright, un par séquence, sur une HA neuve préparée par l'API (`videos/preparer.ts`, jeu de démonstration `videos/donnees/fr.ts` et `en.ts`). Chaque écran est filmé par `page.screencast` (JPEG qualité 92, 1920×1200 pour l'ordinateur et la tablette, 780×1688 pour le téléphone), avec un curseur ou un point de toucher et des gestes lents ; les repères (`repere("…")`) datent chaque moment. Dans la prise de la vérification (T5), la notification est filmée sur un émulateur Android, avec l'app Companion officielle connectée à la HA jetable (voir plus bas) ; sans émulateur, un téléphone d'essai enregistré pour le parent la reçoit, et son texte est montré dans une carte neutre, marquée « Texte réel de la notification ».
- **Le montage** (`outils/video/`, Python, Pillow et ffmpeg) : `montage.toml` découpe les prises par repères (durées, vitesses, légendes), `textes/fr.toml` et `en.toml` portent tous les textes à l'écran. `montage.py tout` normalise les prises, assemble les MP4 (H.264, 1920×1080, sans piste audio, avec une échelle de CRF sous les plafonds de poids), puis tire le GIF de l'accroche et les images fixes des clips. `verifier.py` contrôle les sorties, `planches.py` prépare des planches à regarder.
- **La commande unique, la même sur le poste et en CI** : le « studio », une image Docker (`outils/video/studio/Dockerfile`) qui part de l'image officielle de Playwright à la version de `e2e/package.json` (épinglée par son empreinte `@sha256:`, comme l'image de HA) et ajoute ffmpeg, Python avec Pillow épinglé, la police Noto Sans, les locales `fr_FR.UTF-8` et `en_GB.UTF-8` (Chromium y prend le format des dates) et le client `adb`. `outils/video/compose.yml` lance la HA jetable (image `ghcr.io/home-assistant/home-assistant`, celle de la CI, port 8123 publié sur `127.0.0.1` seulement, réseau à part) et le studio, qui exécute `outils/video/refaire.sh`. Depuis la racine du dépôt :

  ```sh
  docker compose -f developpement/outils/video/compose.yml run --rm --build studio fr
  docker compose -f developpement/outils/video/compose.yml down -v
  ```

  Puis `en`, de même : une HA neuve par langue, d'où le `down -v` entre les deux (le studio refuse une HA qui a déjà servi). Compter 12 à 15 minutes par langue. Les sorties vont dans `e2e/videos-sortie/<langue>/` (ignoré par git) : `release/` (les MP4), `medias/` (GIF et images fixes), `planches/`. Il faut seulement Docker (Docker Desktop sous Windows ou macOS) ; `refaire.sh fr` reste utilisable sans le studio, sur Linux, macOS ou WSL2, avec Docker, Node 26, Python avec Pillow, ffmpeg, Noto Sans et les deux locales.
- **L'émulateur Android (facultatif)** : pour filmer la vraie notification, un émulateur tourne sur le poste, hors de Docker. Il faut le SDK Android (`ANDROID_HOME`) avec `emulator`, `platform-tools` et une image système Android 37 x86_64. L'image conseillée est `system-images;android-37.0;google_apis_playstore;x86_64`, celle de la CI : un build « user », sans la notification « Serial console enabled » des images `google_apis` (userdebug), qui se verrait dans le volet ; aucun compte Google n'y est ouvert. `node developpement/e2e/videos/android/avd.ts` crée l'AVD dédié `kanban-video` (780×1688, 320 dpi) avec cette image, sans rien installer ni toucher aux autres AVD ; `--image "system-images;android-37.0;google_apis;x86_64"` en prend une autre, déjà installée. On le démarre sans instantané, données effacées :

  ```sh
  emulator -avd kanban-video -port 5580 -no-snapshot -wipe-data -no-boot-anim -no-audio -no-window
  KF_SERIE=emulator-5580 docker compose -f developpement/outils/video/compose.yml run --rm --build studio fr
  adb -s emulator-5580 emu kill
  ```

  Sous Windows, dans PowerShell, la variable se pose à part :

  ```powershell
  $env:KF_SERIE = "emulator-5580"
  docker compose -f developpement/outils/video/compose.yml run --rm --build studio fr
  Remove-Item Env:KF_SERIE
  ```

  Le studio joint le serveur `adb` du poste par l'alias de l'hôte de Docker (port 5037, voir `ADB_SERVER_SOCKET` dans `compose.yml`) et ne retient que l'émulateur dont l'AVD s'appelle `kanban-video` (`KF_SERIE` évite même d'interroger les autres). Il télécharge l'APK `app-minimal-release.apk` de la release officielle épinglée de l'app Companion (somme SHA-256 vérifiée, cache `e2e/.android/`), l'installe, la connecte à la HA jetable, que l'émulateur voit à l'adresse de son hôte, port 8123 (`URL_EMULATEUR` dans `e2e/videos/android/telephone.ts`), vérifiée par son jeton avant toute connexion, avec le compte d'exemple du parent, sans compte Google, puis filme l'écran (`screenrecord`) pendant la prise de la tablette, ouvre le volet et appuie sur « Valider ». Avant la prise, les autres notifications sont mises en sommeil : le volet ne montre que celle du Kanban. L'heure de la barre d'état change juste après le début du film et juste avant sa fin, hors des plans montés : `prises.py` y retrouve ces repères et cale le film du téléphone sur l'horloge de la tablette. Sans émulateur, ou si l'app ne se connecte pas, la prise garde la carte du texte réel (`VIDEO_ANDROID=0` force ce repli).
- **La CI** : `.github/workflows/videos.yml` construit le même studio et lance la même commande pour `fr` et `en`, à chaque PR qui touche les prises, le montage ou le workflow, et à la main (`gh workflow run videos.yml --ref main`, ou `-f ha=<version>` pour une autre HA que la 2026.11.3 épinglée). L'émulateur y tourne sur le runner, accéléré par KVM (`outils/video/emulateur-ci.sh`, réservé à la CI, image `google_apis_playstore` d'Android 37, serveur `adb` relayé sur la passerelle de Docker seulement) ; s'il ne démarre pas, l'étape échoue sans bloquer et la prise se replie sur la carte. Comme le bout en bout, le workflow révoque les jetons, arrête HA et l'émulateur et purge les secrets avant de déposer les artefacts `planches-<l>` et `prises-<l>`, puis `videos-<l>` et `medias-<l>` seulement si la commande a réussi.

Pour reprendre les médias d'une exécution de la CI :

```sh
gh run download <identifiant> -n medias-fr -n medias-en -n planches-fr -n planches-en -n videos-fr -n videos-en
```

Puis **regarder les planches** (`planches-<l>/*.png`, et une image nette par plan dans `net/`) : texte lisible, rien de coupé, aucune page d'erreur ni de connexion, interface dans la langue de la vidéo, curseur visible, prénoms d'exemple seulement. Copier ensuite `medias-<l>/accroche-<l>.gif` dans `docs/media/` et `medias-<l>/clips/*.webp` dans `docs/media/clips/`. `tests/test_publication.py` et `tests/test_video_docs.py` vérifient les poids, les formats et les liens.

Les MP4 ne vont pas dans le dépôt : ils sont joints à la release, sous des noms plats (`presentation-fr.mp4`, `accroche-en.mp4`, `clip-envies-fr.mp4`…), et les documents pointent vers `https://github.com/JulienChafraix/kanban-familial/releases/download/<tag>/<nom>.mp4`. Chaque vidéo garde le tag de la release où elle a été jointe : `TAG` (`v1.6.0`) par défaut, et `TAGS_REFAITES` pour celles refaites depuis, dans `outils/video/etapes.py`, seule source. La session de pilotage les envoie, ici celles refaites pour la 1.8.2 :

```sh
gh release upload v1.8.2 videos-*/clip-vues-*.mp4 videos-*/clip-envies-*.mp4 --clobber
```

Refaire le montage seul, sans HA, à partir des prises d'une exécution (artefact `prises-<l>`, 3 jours) :

```sh
gh run download <identifiant> -n prises-fr -D prises-fr
python3 outils/video/montage.py tout --langue fr --prises prises-fr --sortie videos-fr
```

Pour une version suivante : relancer le workflow et joindre à la nouvelle release les seules vidéos qui changent. Mettre leur nom (sans la langue) et leur tag dans `TAGS_REFAITES`, changer leurs liens dans le README et les guides, puis régénérer les pages des modes (`modes.py pages`). Si tout est refait, changer `TAG` et vider `TAGS_REFAITES`. `tests/test_video_docs.py` et `tests/test_modes_docs.py` vérifient le tag de chaque lien.

### Les modes opératoires

Quatorze tâches pas à pas (lot P4-c, carte d30 ; P10, l'assistant, au lot P3-n) : dix pour les parents (ordinateur, avec la tablette pour P5 et le téléphone Android pour les notifications de P6 et P8), quatre pour les enfants (tablette). Chacune a une vidéo de 30 à 90 s (P1 : 107 s) avec un sous-titre continu « Étape N · … », ses sous-titres WebVTT, une capture par étape, une page dans `docs/modes-operatoires/<l>/` et, pour les enfants, une fiche A4 en PDF.

- **La source** : `outils/video/modes/modes.toml` porte la structure (lots, écrans, étapes, durées, sections des guides), sans texte ; `modes/fr.toml` et `en.toml` portent tous les textes (titres, résumés, sous-titres, détails des pages, bouton cité). Les prises sont dans `e2e/videos/modes/lot-a.spec.ts` (P1 à P4), `lot-b.spec.ts` (P5 à P9), `lot-c.spec.ts` (E1 à E4) et `lot-d.spec.ts` (P10) : chaque `etape("<id>")` pose le repère de l'étape, dans l'ordre de `modes.toml`, et tient la précédente sa durée.
- **Refaire** : la même commande que les vidéos, avec une cible. `modes` enchaîne les quatre lots sur la même HA (P1 a besoin d'une HA vierge) ; `modes-a`, `modes-b`, `modes-c` et `modes-d` en refont un seul. Sans cible, c'est toujours la présentation.

  ```sh
  docker compose -f developpement/outils/video/compose.yml run --rm --build studio fr modes
  docker compose -f developpement/outils/video/compose.yml down -v
  ```

  Puis `en`. Compter 30 à 35 min par langue. Pour P6 et P8, l'émulateur `kanban-video` comme plus haut (`KF_SERIE=emulator-5580`) ; sans lui, ces deux modes se replient sur la carte du texte réel, et leurs médias ne se commitent pas. Les sorties vont dans `e2e/videos-sortie/<l>/modes/` : `release/` (MP4 et VTT), `medias/` (images fixes, captures, fiches), `planches/` (une planche par mode, une image nette par étape dans `net/`, et `resume.md`).
- **La CI** : `videos.yml` a une matrice langue × cible (`presentation`, `modes-a`, `modes-b`, `modes-c`, `modes-d`) ; `gh workflow run videos.yml -f cible=modes` ne refait que les modes. Artefacts : `modes-<l>-<lot>` (MP4 et VTT), `medias-modes-<l>-<lot>`, `planches-modes-<l>-<lot>`, `prises-modes-<l>-<lot>`. Un lot monté avec un texte de repli (notification non reçue) dépose ses médias sous `medias-modes-<l>-<lot>-repli` : on ne les recopie pas.
- **Regarder** les planches et chaque capture : le bon écran à chaque étape, le bouton cité visible, rien de coupé, interface dans la langue du mode, prénoms d'exemple seulement. `verifier.py --modes` contrôle déjà durées, VTT, boutons notés, poids et formats.
- **Recopier** `medias-modes-<l>-<lot>/media/modes/*.webp` dans `docs/media/modes/`, et `medias-modes-<l>-<lot>/modes-operatoires/` (`images/`, `fiches/`) dans `docs/modes-operatoires/`. Visé : moins de 8 Mo pour tout cela, les deux langues comprises.
- **Générer les pages** après tout changement de `modes.toml` ou des textes (sans Docker, sans médias) : `python developpement/outils/video/modes.py pages`. `tests/test_modes_docs.py` refuse une page périmée ; on ne retouche jamais une page à la main.
- **Joindre** à la release les MP4 et les VTT refaits, selon la même règle de tag (`TAGS_REFAITES`), ici P3 pour la 1.7.0 :

  ```sh
  gh release upload v1.7.0 modes-*-a/mode-parents-03-tache-recurrente-*.mp4 modes-*-a/mode-parents-03-tache-recurrente-*.vtt --clobber
  ```

## Le site de documentation

Lot P4-d, dossier `site/` : un site [Starlight](https://starlight.astro.build/) en français et en anglais, prévu à l'adresse `https://julienchafraix.github.io/kanban-familial/`. `docs/`, `CHANGELOG.md` et les liens vidéo du `README.md` restent la **seule source** : les pages sont écrites à chaque construction dans des dossiers ignorés par git. Une correction de texte se fait donc dans `docs/`, jamais dans `site/src/content/`.

```sh
cd developpement/site
npm ci
npm test            # préparation et contrôle, sur de petits exemples et sur les vraies sources
npm run build       # préparer, construire, contrôler
npm run preview     # voir le site construit, à l'adresse affichée
```

`npm run dev` montre le site pendant qu'on travaille sur son apparence, sans la recherche (elle n'existe que sur le site construit). Après une correction dans `docs/`, relancer `npm run preparer`. Astro envoie des statistiques d'usage anonymes ; `ASTRO_TELEMETRY_DISABLED=1` les coupe (c'est fait dans la CI).

**Un renvoi vers une autre section.** Dans les deux guides, « section 4 » ou « section 8.4 », en toutes lettres, devient un lien vers cette section **du guide lui-même**. Un renvoi vers un autre document s'écrit donc avec un lien Markdown explicite, qui contient les mots « section N » : `[la section 3 de la documentation de Home Assistant](https://…)`. La préparation garde alors ce lien. Avec « section 3 » hors des crochets, elle en ferait un lien vers le guide.

**Avec ou sans les vidéos.** Sans elles, la construction réussit : chaque vidéo est remplacée par son image fixe et un lien vers la release. Pour avoir les lecteurs, `npm run videos` télécharge les MP4 et les VTT (environ 70 Mo, `gh` connecté), puis on relance `npm run build`. Avec `VIDEOS=obligatoires`, comme en CI, une vidéo absente est une erreur. La liste et les tags viennent des liens des documents, que `test_video_docs.py` et `test_modes_docs.py` comparent déjà à `montage.toml`, `modes.toml` et `etapes.py`.

**Les scénarios** (Playwright) : `npm run e2e`, après `npm run build`. Sans télécharger de navigateur : `PW_CANAL=chrome`. Ils écrivent aussi des captures dans `site/captures/`, à regarder. La lecture d'une vidéo demande Google Chrome et les vidéos téléchargées ; sinon ce test est sauté, sauf en CI.

| Fichier | Rôle |
|---|---|
| `plan.mjs` | La liste des pages : adresses, sources, menu. **Une adresse publiée ne change plus** |
| `preparer.mjs`, `preparation.mjs` | Découpent le guide, réécrivent les liens, convertissent les vidéos. Un lien, une ancre ou une image introuvable arrête tout, avec le fichier et la cible |
| `telecharger.mjs` | Les vidéos des releases, dans `public/videos/<tag>/` |
| `controler.mjs` | Contrôle `dist/` : pages, liens, ancres, ressources extérieures, vidéos, 300 Mo au plus |
| `src/composants/` | L'accueil et ses textes, l'en-tête (deux composants de Starlight remplacés) |

**Le workflow `site.yml`** construit et contrôle le site à chaque PR qui touche une de ses sources, puis à chaque fusion dans `main`. Une vidéo refaite doit être **jointe à sa release avant** que la PR qui la cite soit construite. Le job de mise en ligne ne tourne que sur `main`, si la variable de dépôt `SITE_EN_LIGNE` vaut `oui`.

La première mise en ligne revient à l'utilisateur, **dans cet ordre** (la variable créée trop tôt mettrait `main` au rouge) :

1. fusionner la PR ;
2. Settings › Pages › Source : **GitHub Actions** ;
3. Settings › Secrets and variables › Actions › Variables : `SITE_EN_LIGNE` = `oui` ;
4. Actions › Site › **Run workflow**, sur `main` ;
5. contrôler l'accueil, une page anglaise, une vidéo, la recherche et une adresse inconnue ; ajouter ensuite le lien dans le `README.md`.

Starlight est en 0.x : ses versions sont exactes, et une mise à jour se fait dans sa propre PR, en relisant les deux composants remplacés.

## Publier une version

Le workflow `.github/workflows/release.yml` (« Version ») fait tout le travail, sauf les deux gestes qui engagent : pousser le tag et publier la release.

- **Sur une PR, ou lancé à la main** : une passe **à blanc**. Elle construit et vérifie le zip, extrait les notes de `CHANGELOG.md`, dépose le tout en artefact (`paquet`) et affiche la commande de publication sans la lancer. Aucun tag, aucune release.
- **Sur un tag `vX.Y.Z` poussé sur `main`** : la CI complète, le paquet (la version du manifeste doit valoir celle du tag, et la section du journal doit être datée), puis une **release en brouillon** avec le zip, sa somme SHA-256 et les notes en français. Le workflow refuse un tag hors de `main` et une release qui existe déjà.

Pour publier la version X.Y.Z :

1. Mettre la version dans `custom_components/kanban_familial/manifest.json`, dans `frontend/package.json` et dans la vitrine (`../custom_components/kanban_familial/manifest.json`), puis reconstruire le bundle (`npm run build`).
2. Écrire la section `## [X.Y.Z] - AAAA-MM-JJ` de `CHANGELOG.md`, **datée**, avec « À savoir avant de mettre à jour ».
3. Fusionner la PR, puis, sur `main` à jour :
   ```sh
   git tag -a vX.Y.Z -m "Kanban familial X.Y.Z"
   git push origin vX.Y.Z
   ```
4. Relire la release **en brouillon** créée par le workflow (notes, zip), puis la publier sur GitHub.

Les numéros suivent la gestion sémantique de version : un correctif donne une *patch*, une fonction ou une migration du stockage une *minor*, une rupture de l'API ou un retour arrière impossible une *major*.

La validation HACS (`.github/workflows/validate.yml`) vérifie le dépôt comme le fait le Marketplace. Elle échoue tant que le dépôt n'a pas de « topics » GitHub, sans bloquer la publication : les topics ne sont exigés que pour entrer dans le catalogue par défaut.
