# Brief de l'orchestrateur : lot P3-p, « mes tâches » et création sans doublon

Lis d'abord `developpement/brief-commun.md`.

- **Carte du suivi :** d39.
- **Dépend de :** la 1.9.0 publiée (P3-n).
- **Branche :** `p3p-mes-taches`.
- **Version :** 1.10.0, stockage 1.16 → 1.17, protocole 1 inchangé.

## Le besoin

Décidé avec l'utilisateur le 22/12/2026 : une application de téléphone, celle d'un parent, doit pouvoir confier une idée au Kanban, puis montrer au parent ses propres tâches. Elle passe par l'API REST de Home Assistant (`POST /api/services/kanban_familial/<action>?return_response`), avec le compte du parent. Ce lot ne fait que la partie Kanban, sans rien de propre à une application.

`create_ticket` et `move_ticket` existent déjà. Il manque deux choses.

## 1. L'action `mes_taches`

Lecture seule, avec réponse obligatoire (`SupportsResponse.ONLY`), sans paramètre. Elle répond pour **le compte qui appelle** :

- `contrat` : un entier, 1 ;
- `membre` : l'identifiant du membre lié ;
- `taches` : ses tickets ouverts (À faire, En cours, En attente) dont il est un des assignés, non archivés, dans l'ordre du tableau. Pour chacun : `ticket_id`, `titre`, `projet` (id), `statut`, `echeance` (date), `heure_echeance`, `en_retard`, `version` ;
- `projets` : les projets actifs (id, nom, icône, couleur) ;
- `groupes` : ses groupes actifs (id, nom).

Jamais : descriptions, motifs, étoiles, envies (une demande d'envie n'est pas une tâche), prénoms ou identifiants d'autres membres, comptes Home Assistant, personnes.

Refus, avec une erreur traduite : appel sans utilisateur (automatisation, Assist), écran partagé, compte non lié à un membre (même administrateur), membre archivé, Supervisor.

## 2. Une référence sur `create_ticket`

Champ facultatif `reference` (texte, 1 à 64 caractères) : l'identifiant choisi par l'appelant.

- Même compte et même référence : aucun nouveau ticket, aucune écriture, aucun événement, aucune notification. La réponse donne le ticket existant, avec `deja_cree: true` (`false` pour une vraie création).
- Vrai même si le ticket a changé de colonne ou de titre, ou s'il est archivé.
- Deux appels simultanés ne créent qu'un ticket.
- Deux comptes peuvent employer la même référence sans se gêner, ni apprendre qu'elle existe.
- Sans utilisateur (automatisation), la référence est refusée.
- Elle est gardée avec le ticket (d'où le stockage 1.17). Elle n'est pas montrée dans le panneau, ni envoyée par l'API WebSocket, les événements ou les assistants.
- Les droits de création s'appliquent avant toute réponse.

## Règles

- Les droits passent par `droits.py`. Vérifie-les pour les cinq profils.
- La migration 1.16 → 1.17 ne perd rien ; un fichier 1.16 se lit tel quel. Suis la façon de faire des lots précédents.
- Aucun changement du panneau, de la carte, des notifications ni des assistants.
- Aucun vrai prénom, aucune donnée de la maison. Rien ne s'essaie sur la Home Assistant de la maison.

## Tests

Les cas ci-dessus, par l'action **et** par l'API REST avec un vrai jeton de test (comptes administrateur, non administrateur, enfant lié, écran partagé, non lié), la migration, la concurrence, et l'absence de fuite dans chaque sortie existante.

## Documentation

- `services.yaml`, `translations/fr.json` et `en.json`, `icons.json`.
- Guides FR et EN : les deux ajouts dans la partie automatisations, avec un exemple d'appel REST et un avertissement sur les droits d'un jeton Home Assistant.
- `CHANGELOG.md`, `developpement/README.md`, un paragraphe dans `brief-commun.md`, versions (manifeste et vitrine).

## Questions, avec leur repli

- **Q1 · Un ticket créé avec une référence puis supprimé.** Repli : la référence disparaît avec lui ; un nouvel appel crée un ticket. L'autre choix : garder une trace.
- **Q2 · Un enfant au compte lié.** Repli : `mes_taches` répond aussi pour lui, avec ses seules tâches. L'autre choix : parents seulement.
- **Q3 · Les tâches « À prendre » des groupes.** Repli : absentes, ajoutées plus tard sans changer le contrat.

## Après la PR

PR vers `main`, CI verte. **Pas de fusion, de tag ni de release** sans l'accord de l'utilisateur.
