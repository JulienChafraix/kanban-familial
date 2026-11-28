# Brief de l'orchestrateur : lot P2-b, les actions, les événements et les notifications

Lis d'abord `developpement/brief-commun.md`.

- **Cartes du suivi :** d09 (actions et événements pour les automatisations) et d10 (notifications à l'assignation et au passage en « Fait »).
- **Dépend de :** P2-a (entités) fusionné dans `main`.
- **Branche suggérée :** `p2b-actions-notifications`.

## Le lot

### Les actions (d09)

Les actions de la conception :

| Action | Ce qu'elle fait |
|---|---|
| `kanban_familial.create_ticket` | titre, projet, description, assignés, groupe, priorité, échéance, étiquettes ; statut `a_faire` par défaut |
| `kanban_familial.move_ticket` | statut, et motif obligatoire pour `en_attente` |
| `kanban_familial.assign_ticket` | assignés et/ou groupe |
| `kanban_familial.archive_done` | archive les tickets faits depuis plus de N jours |

- L'analyste peut proposer une ou deux actions de plus si elles sont nécessaires, par exemple pour valider une idée. Il le justifie.
- **Le schéma de chaque action** est décrit dans `services.yaml`, avec des sélecteurs : projet, membre, groupe. Les traductions sont en français et en anglais.
- **Les références acceptées :** un projet, un membre ou un groupe se désigne par son identifiant **ou** par son nom (slug), pour que les automatisations restent lisibles, comme `projet: quotidien` et `groupe: enfants` dans l'exemple de la conception. Une référence ambiguë est une erreur claire.
- **La réponse :** `create_ticket` renvoie l'identifiant du ticket (`SupportsResponse.OPTIONAL`).
- **Les droits :**
  - un appel venant d'un utilisateur, par l'interface ou les outils de développement, applique la matrice de P1-b ;
  - un appel sans utilisateur (automatisation, script) est fait par le système, avec les droits d'un parent, et `cree_par` vaut « système » ou « automatisation » ;
  - l'analyste vérifie comment HA transmet le contexte utilisateur dans la version de référence.
- **L'exemple de la conception**, « Kanban – étendre le linge », doit fonctionner tel quel. Il devient un test.

### Les événements bus

- Ils sont émis par le point de publication unique de P1-b :
  - `kanban_familial_ticket_created` ;
  - `kanban_familial_ticket_moved` (ancien et nouveau statut) ;
  - `kanban_familial_ticket_assigned` ;
  - éventuellement `_archived`. L'analyste fixe la liste.
- Ils portent les données utiles aux automatisations : identifiant, titre, projet, statut, assignés, groupe et acteur. Pas de contenu volumineux.

### Le travail planifié

Le travail quotidien de la conception n'existe pas encore.

- **L'archivage automatique** des tickets faits depuis plus de N jours (réglage de P1-d).
- **La relance des tickets « En attente »** le jour de leur `relance_le` : le ticket est remis en avant (l'analyste choisit comment) et une notification est envoyée.
- Le travail utilise les outils de planification de HA (`async_track_time_change` ou équivalent) et il est testé avec une horloge figée.

### Les notifications (d10)

- **Les destinataires :** seuls les parents ont un téléphone avec l'app Companion. Un membre parent lié à une `person.*` reçoit ses notifications sur les `notify.mobile_app_*` des appareils de cette personne. L'analyste détermine comment retrouver ces services de façon fiable.
- **Quand notifier :**
  - à l'assignation à un parent ;
  - quand un ticket **d'un enfant** passe en « Fait » : les parents sont prévenus, par exemple « Léa a fini Ranger sa chambre » ;
  - quand un enfant propose une idée : les parents sont prévenus, en attente de validation ;
  - le jour de la relance d'un ticket en attente.
  - On ne notifie jamais l'auteur de sa propre action.
- **Les réglages :** chaque type de notification s'active ou se désactive dans les Paramètres, à l'échelle de la famille. Un réglage par parent si c'est simple.
- **Le contenu :** court, en français, avec un lien qui ouvre le panneau sur le ticket (URL du panneau et identifiant du ticket).
- Le panneau et la carte n'affichent pas de notification dans ce lot.

### Tests

- Les actions : schémas, références par identifiant et par nom, ambiguïté, réponse, droits avec utilisateur et sans utilisateur.
- L'exemple « étendre le linge », de bout en bout, avec un capteur simulé.
- Les événements : contenu et ordre, un événement par changement.
- Le travail planifié : archivage et relance, avec une horloge figée.
- Les notifications : choix des destinataires, pas d'auto-notification, réglages, services `notify` simulés.

### Hors lot

- La récurrence (P3-a).
- Les étoiles (P3-b).

## Questions bloquantes

Aucune. Les choix de notification se font par défaut, sont modifiables dans les Paramètres et vont dans le compte rendu.
