# Brief de l'orchestrateur : lot P2-a, les entités Home Assistant

Lis d'abord `developpement/brief-commun.md`.

- **Carte du suivi :** d08 (entités : todo par projet, capteurs par membre, calendrier).
- **Dépend de :** P1-d fusionné dans `main`, donc la fin du MVP.
  - P2-a ne touche que le serveur. Il peut démarrer dès que P1-b est fusionné, si l'utilisateur veut paralléliser.
  - Dans ce cas, préviens que `__init__.py` et le gestionnaire seront aussi modifiés par les lots d'interface, avec un risque de conflit.
- **Branche suggérée :** `p2a-entites`.

## Le lot

Les entités sont la façade standard du Kanban dans Home Assistant : Assist, les tableaux de bord et les automatisations s'en servent. Le panneau reste le seul endroit où l'on manipule le tableau complet.

### `todo.kanban_<projet>` : une liste par projet non archivé

- **Le contenu :** les tickets ouverts du projet.
  - Il faut faire correspondre nos cinq statuts aux deux états de `todo` : `needs_action` et `completed`.
  - Proposition : `a_faire`, `en_cours` et `en_attente` → `needs_action` ; `fait` (non archivé) → `completed` ; `idee` n'apparaît pas. L'analyste confirme.
- **Ajouter un élément**, par exemple à la voix : « Ajoute réparer le vélo à la liste Maison ». Le ticket est créé en À faire, ou en Idées si l'appelant n'a pas le droit de créer directement.
- **Cocher** passe le ticket en Fait. **Décocher** le repasse en À faire.
- **Modifier et supprimer** suivent les droits. Supprimer depuis `todo` archive plutôt que de supprimer, si c'est plus sûr : l'analyste tranche.
- **La description et l'échéance** correspondent aux champs `todo`.
- **Les droits :** une action `todo` lancée par un utilisateur HA applique la matrice de P1-b (rôle du membre lié, écran partagé, admin non lié). Sans utilisateur, par exemple une automatisation, l'acteur est le système, traité comme un parent.
- **Les noms :** l'`entity_id` est dérivé du nom du projet (slug), avec un `unique_id` stable fondé sur l'identifiant du projet. Renommer un projet ne casse pas les automatisations.

### `sensor.kanban_<membre>_*` : des compteurs par membre

- Proposition : `a_faire`, `en_cours`, `en_retard` et `fait_semaine`. L'analyste ajuste et justifie.
- Les attributs servent les tableaux de bord : la liste courte des titres en cours.
- L'`entity_id` vient du prénom saisi dans HA. Le `unique_id` vient de l'identifiant du membre. Aucun prénom réel dans le dépôt.

### `calendar.kanban_echeances` : un calendrier des échéances

- Les tickets ouverts qui ont une échéance, en événements d'une journée, ou datés quand l'heure est donnée.
- Le titre de l'événement contient le titre du ticket, avec le projet en description.
- Lecture seule dans ce lot.

### Dans tous les cas

- Les entités sont **créées et retirées dynamiquement** quand on ajoute, archive ou supprime un projet ou un membre. Elles se mettent à jour à chaque changement du tableau, par le point de publication unique prévu en P1-b.
- Un appareil (`DeviceInfo`) « Kanban familial » regroupe les entités. L'analyste décide s'il en faut un par projet.
- Les traductions sont en français et en anglais (`translations/`), pour les noms d'entités et les attributs.

### Tests

- Chaque type d'entité : son état, ses attributs, sa mise à jour en temps réel, sa création et sa suppression dynamiques.
- La correspondance des statuts avec `todo`, dans les deux sens.
- Les droits sur les actions `todo` : parent, écran partagé, admin non lié, non lié, système.
- Le calendrier : les dates avec et sans heure, et le fuseau horaire de HA.

### Hors lot

- Les actions `kanban_familial.*`, les événements bus et les notifications (P2-b).
- La récurrence (P3-a).

### Complément de P1-d : archiver un membre ou un groupe (décidé le 29/11/2026)

En P1-d, un membre ou un groupe libre qui a un historique ne peut pas être supprimé. L'utilisateur veut pouvoir **l'archiver** à la place.

- **Le modèle :** un champ `archive` sur le membre et sur le groupe, avec une migration du Store.
- **Le comportement :** un membre archivé disparaît des choix (assignation, « Qui es-tu ? », vues, filtres) et **n'a plus d'entités** : ses capteurs sont retirés. Il reste dans l'historique, avec ses étoiles et ses tickets archivés, et on peut le **réactiver**. Un groupe archivé disparaît des choix de la même façon.
- **Les tickets ouverts** d'un membre qu'on archive : l'analyste propose la règle la plus sûre. Par exemple, on refuse l'archivage tant qu'il en a, ou on propose de les rendre au groupe ou de les réassigner.
- **Les Paramètres :** quand une suppression est refusée, le message propose « Archiver ». Une section « Archivés » permet de réactiver.
- **Les droits :** réservé aux parents, vérifié côté serveur.
- **Tests :** l'archivage, la réactivation, le retrait et le retour des capteurs, le refus pour un non-parent, la migration.

## Questions bloquantes

Aucune.
