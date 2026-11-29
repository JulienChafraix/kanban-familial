# Brief de l'orchestrateur : lot P3-a, les tâches récurrentes avec rotation

Lis d'abord `developpement/brief-commun.md`.

- **Carte du suivi :** d13 (tâches récurrentes avec rotation).
- **Dépend de :** P2-b fusionné dans `main`. La récurrence s'appuie sur le travail planifié et les événements de P2-b.
- **Branche suggérée :** `p3a-recurrence`.

## Le lot

Le modèle de P1-a stocke déjà la règle de récurrence (le champ seulement). Ce lot la fait vivre : il génère les occurrences et ajoute le formulaire dans la fiche.

### Les règles validées par l'utilisateur

Voir aussi le résumé des échanges.

- **Une seule carte ouverte à la fois par tâche.** Quand elle passe en Fait, la suivante est créée en À faire. Tant qu'elle n'est pas faite, aucune autre n'est créée : une carte en retard le reste, sans doublon.
- **La base :**
  - `dates_fixes` : la prochaine carte est datée à la prochaine date de la RRULE après la date prévue de la précédente. Si on a pris du retard, on saute les dates déjà passées plutôt que de créer des cartes en rafale ;
  - `apres_fin` : la prochaine carte est datée N jours après le passage en Fait.
- **La fréquence :** le jour, la semaine (avec le choix des jours) ou le mois, avec un intervalle. On l'écrit en RRULE RFC 5545 et on la calcule avec `dateutil.rrule`, déjà présent dans HA. On le vérifie.
- **Qui la fait :**
  - `tour_de_role` : une liste ordonnée de membres, et chaque nouvelle carte va au suivant ;
  - `ensemble` : tous les membres choisis sont assignés ;
  - `premier` : la carte est confiée au groupe, et le premier qui fait « C'est moi » la prend.
- **La fin :** `jamais`, `le` (une date) ou `apres` (N occurrences). À la fin, plus aucune carte n'est créée, et la règle reste visible comme « terminée ».
- **Le modèle de ticket :** le titre, le projet, la nature (obligatoire ou coup de main, posée en P1-d), la description, le picto s'il existe et l'heure d'échéance sont copiés à chaque carte. Chaque carte porte son numéro d'occurrence.
- **« Prochaine » :** la date et le membre de la prochaine carte sont calculés et affichés, par exemple « Prochaine : jeudi, Tom ».

### Les cas à traiter

- **Modifier la règle** s'applique aux cartes suivantes. La carte ouverte n'est pas modifiée, sauf si l'utilisateur le demande.
- **Arrêter la récurrence** depuis la fiche : la carte ouverte reste.
- **Supprimer ou archiver** la carte ouverte sans la faire : l'analyste propose le comportement. Probablement, on passe à l'occurrence suivante sans compter celle-ci comme faite.
- **Repasser une carte de Fait à En cours** ne doit pas créer de doublon ni faire tourner deux fois le tour de rôle.
- **Un membre retiré** de la rotation, ou supprimé : on passe au suivant.
- **Le fuseau horaire** de HA, et le passage à l'heure d'été ou d'hiver.
- **La concurrence :** deux écrans qui passent la même carte en Fait ne créent qu'une seule suivante. On s'appuie sur la version du ticket de P1-b.
- **Les droits :** créer ou modifier une règle est réservé aux parents. Un enfant fait seulement avancer la carte.

### L'interface

Maquette `FicheRecurrente.dc.html`.

- Le formulaire de récurrence se trouve dans la fiche ticket, à la place prévue en P1-d. Il propose un résumé en clair, par exemple « Toutes les semaines le lundi et le jeudi, à tour de rôle : Léa, Tom », et l'aperçu des 3 prochaines dates.
- Sur la carte du tableau, un petit picto signale une tâche récurrente, avec le numéro d'occurrence dans l'aperçu.

### Intégration avec P2

- La création d'une occurrence émet `kanban_familial_ticket_created`, avec une indication « récurrence ».
- Les entités `todo` et `calendar` montrent la carte ouverte. Le calendrier peut aussi montrer les prochaines dates prévues, si c'est simple : l'analyste tranche.

### Tests

- Chaque base, chaque fréquence (y compris un intervalle de 2 et le choix de plusieurs jours de la semaine), chaque « qui » et chaque fin.
- Le retard sans doublon et le rattrapage des dates passées.
- La modification et l'arrêt de la règle, Fait puis retour en arrière, la double validation simultanée.
- L'heure d'été, avec une horloge figée.
- Le formulaire : le résumé en clair et l'aperçu des dates, sur tablette et sur téléphone.

### Hors lot

- L'habillage enfants de la carte récurrente (P3-b).

## Questions bloquantes

Aucune.
