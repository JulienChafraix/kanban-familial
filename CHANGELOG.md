# Journal des versions

Toutes les versions de l'intégration Kanban familial sont notées ici, de la plus récente à la plus ancienne. Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/), et les numéros suivent la [gestion sémantique de version](https://semver.org/lang/fr/) :

- un correctif donne une version *patch* (1.0.1) ;
- une fonction nouvelle ou une migration du stockage donne une version *minor* (1.1.0) ;
- une rupture de l'API ou un retour arrière impossible donne une version *major* (2.0.0).

**Faites une sauvegarde de Home Assistant avant toute mise à jour.** Lisez aussi la rubrique « À savoir avant de mettre à jour » de la version visée. Les guides expliquent comment revenir en arrière : [guide utilisateur](docs/guide/guide-utilisateur.md), [user guide](docs/guide/user-guide.md).

## [1.0.0] - AAAA-MM-JJ

Première version publique.

### Nouveautés

- Un tableau Kanban familial dans Home Assistant : colonnes Idées, À faire, En cours, En attente et Fait.
- Membres (parents et enfants), groupes et projets, réglables dans les Paramètres du panneau ; vues globale, par projet, par personne ou par groupe, enregistrables.
- Droits vérifiés par l'intégration : les parents gèrent tout, les enfants proposent des idées et déplacent leurs tickets ; une tablette murale sert d'écran partagé au nom d'un enfant.
- Fiche ticket complète : description en markdown, échéance, priorité, picto, attente avec motif et date de relance.
- Mode enfants : tableau à gros boutons, « Qui es-tu ? » sur la tablette, idées par pictos, étoiles gagnées par les coups de main et envies à dépenser.
- Tâches récurrentes, avec tour de rôle.
- Carte Lovelace `custom:kanban-familial-card` pour la tablette murale, chargée automatiquement.
- Entités Home Assistant : listes `todo.kanban_<projet>`, capteurs par membre (dont les étoiles de la semaine), calendrier des échéances.
- Actions `kanban_familial.*`, événements `kanban_familial_ticket_*`, notifications aux parents et travail quotidien (archivage, relances).

### À savoir avant de mettre à jour

- Home Assistant **2026.11** au minimum.
- Stockage en version **1.7** (`config/.storage/kanban_familial`), compris dans toute sauvegarde de Home Assistant.
- Installation par HACS, comme dépôt personnalisé, ou à la main avec `kanban_familial.zip`.
