# Brief de l'orchestrateur : lot P3-e, les modèles de tâches

Lis d'abord `developpement/brief-commun.md`.

- **Carte du suivi :** d23 (modèles de tâches, ajout en un clic).
- **Dépend de :** P3-d fusionné dans `main` (c'est le cas : version 1.1.0).
- **Branche suggérée :** `p3e-modeles-taches`.
- **Version :** l'intégration passe en **1.2.0** (manifeste, vitrine, `frontend/package.json`, `CHANGELOG.md` daté). Une fonction nouvelle et une migration du stockage (1.8 vers 1.9) donnent une *minor*.

## Le besoin

Demandé par l'utilisateur le 08/12/2026 :

> Des templates de tâches, des tâches avec des informations renseignées par défaut, qu'on pourrait ajouter à la volée quand on en a envie. Par exemple, ranger et plier le linge : c'est au moment où nous avons plié le linge que l'enfant doit ranger le sien. Je voudrais pouvoir l'ajouter en un clic.

Ce n'est pas une tâche récurrente : il n'y a pas de rythme, c'est un parent qui décide du moment. Aujourd'hui, il faut ouvrir la fiche, tout ressaisir et assigner chaque enfant à la main, pour chaque enfant.

## Les règles (décidées le 08/12/2026, par la session de pilotage)

L'utilisateur a demandé qu'on tranche les choix raisonnables sans lui poser de questions.

- **Un modèle de tâche** est un ticket prérempli, rangé dans les Paramètres. Il ne crée rien tout seul : il sert quand un parent le déclenche.
- **Le contenu** reprend `ModeleTicket`, déjà utilisé par la récurrence (`models.py`) : titre, projet, description, priorité, étiquettes, groupe, heure, picto, nature. Réutilise-le, ne le recopie pas.
- **En plus du contenu, le modèle porte :**
  - `nom` : ce qu'affiche le bouton. Par défaut, c'est le titre.
  - `pour` : à qui il s'adresse, sous l'une de ces formes :
    - `chacun` : **un ticket par membre choisi**, assigné à ce seul membre. C'est le cas du linge : chaque enfant range le sien et gagne son étoile si c'est un coup de main.
    - `ensemble` : un seul ticket, assigné à tous les membres choisis.
    - `groupe` : un seul ticket confié au groupe, pour le premier qui le prend, comme les tickets de groupe actuels.
  - `membres` : les membres choisis, pour `chacun` et `ensemble`. Au déclenchement, les membres archivés sont ignorés.
  - `echeance` : `aucune`, `aujourd_hui`, `demain` ou `dans_n_jours` (avec `n`). L'échéance se calcule au déclenchement, avec l'heure du modèle si elle est donnée.
  - `ordre` et `archive`, comme les projets.
- **Le ticket créé :**
  - il arrive en **À faire** ;
  - il ne garde aucun lien vivant avec le modèle : modifier le modèle ne change pas les tickets déjà créés ;
  - il porte seulement `modele_id`, son origine, utile pour le doublon (Q1) et pour les automatisations ;
  - `cree_par` est le parent qui a déclenché le modèle.
- **Le ticket créé suit les règles d'un ticket normal :**
  - les notifications d'assignation ;
  - la limite d'en-cours, qui ne compte que l'En cours ;
  - les étoiles des coups de main ;
  - les entités `todo`, les capteurs et le calendrier ;
  - l'événement `kanban_familial_ticket_created`, qui porte en plus `modele_id`.

## Les droits

- Seuls les **parents** créent, modifient, archivent, suppriment et déclenchent un modèle.
- Un enfant, l'écran partagé et la carte murale (qui agit au nom d'un enfant) ne voient pas les modèles et ne peuvent pas les déclencher (Q2, Q3).
- Le relecteur vérifie chaque voie : WebSocket, action, entité `button`, `todo` et écran partagé.

## Les replis (questions Q1 à Q3 de P3-e, section 11 de la conception)

Applique-les et signale-les dans la PR. L'utilisateur peut les changer ensuite.

- **Q1, le doublon.** Un membre qui a déjà un ticket **ouvert** du même modèle (pas Fait, pas archivé) est sauté. Le message le dit, par exemple « Créé pour Léa. Tom a déjà le sien. ». Si tous les membres l'ont déjà, rien n'est créé et le message le dit. Avec `groupe`, c'est le ticket de groupe déjà ouvert qui compte.
- **Q2, les enfants.** Ils ne déclenchent pas de modèle. Une idée d'enfant passe toujours par la boîte à idées.
- **Q3, la carte murale.** Elle n'a pas de bouton « Modèles » dans ce lot.

## L'interface

- **Le panneau (parents).** À côté de « Nouveau ticket », un bouton **Modèles** ouvre la liste des modèles actifs, dans leur ordre, avec leur picto et leur nom.
  - Toucher un modèle **crée tout de suite**, sans formulaire : c'est le « un clic » demandé.
  - Un message de quelques secondes dit ce qui a été créé, avec **Annuler**, qui archive les tickets créés à l'instant.
  - Un second geste sur la ligne, **Choisir…**, ouvre le modèle prérempli pour changer les membres ou l'échéance avant de créer. On ne s'en sert que de temps en temps.
  - Ça marche aussi au téléphone. Le menu doit rester utilisable au pouce.
- **Paramètres › Modèles de tâches.** On y fait :
  - la liste, réordonnable ;
  - créer, modifier, archiver, supprimer ;
  - le résumé en clair, par exemple « Un ticket pour chacun : Léa, Tom · aujourd'hui · Maison · coup de main ».
- **La fiche ticket (parents).** **Enregistrer comme modèle** préremplit un nouveau modèle avec ce ticket.
- **Les maquettes :** pas d'écran dédié. Suis le style de la fiche et des Paramètres (`FicheTicket.dc.html`, `Parametres.dc.html`). Range les captures, tablette et téléphone, dans `developpement/frontend/captures/P3-e/`, avec les prénoms d'exemple seulement.

## Home Assistant

- **Une entité `button.kanban_modele_<slug>` par modèle actif**, sur l'appareil « Kanban » existant. L'appuyer déclenche le modèle avec ses réglages.
  - C'est ce qui permet un bouton de tableau de bord, une étiquette NFC sur le panier à linge ou une phrase à Assist.
  - Les droits sont ceux des actions existantes : l'utilisateur HA doit être un parent. Une automatisation sans utilisateur suit la règle déjà appliquée aux actions (lis `services.py`).
- **Une action `kanban_familial.appliquer_modele`** prend `modele` (l'identifiant ou l'entité `button`) et, en option, `membres` et `echeance` pour remplacer ceux du modèle. Elle renvoie les identifiants créés et les membres sautés (réponse d'action).
- Pas de nouvel événement : `_created` avec `modele_id` suffit.

## Stockage et API

- Une nouvelle collection `modeles` dans le stockage, et `modele_id` sur le ticket, `null` par défaut.
- Migration **1.8 vers 1.9** : une liste vide, et `modele_id` à `null` sur les tickets. L'analyste confirme qu'elle est nécessaire ou la justifie.
- Commandes WebSocket `modele/creer`, `modele/modifier`, `modele/archiver`, `modele/supprimer`, `modele/ordonner` et `modele/appliquer`, ou le découpage déjà en usage dans `websocket.py`. Le protocole reste 1 si le changement est compatible.
- **Supprimer un modèle** est toujours permis : les tickets créés gardent leur `modele_id`, qui ne pointe plus sur rien, sans erreur.
- **La concurrence.** Deux appuis rapprochés sur le même modèle ne créent pas de doublon pour un même membre : la vérification de Q1 et la création se font dans la même écriture.

## Documentation

- `CHANGELOG.md` : section 1.2.0, datée du jour de la PR.
- Les guides `docs/guide/guide-utilisateur.md` et `docs/guide/user-guide.md` : une section sur les modèles, avec l'exemple du linge, le bouton de tableau de bord et l'étiquette NFC.
- `developpement/README.md` si l'architecture change.

## Tests

- Chaque valeur de `pour` (`chacun`, `ensemble`, `groupe`) et chaque échéance, avec une horloge figée.
- Un membre archivé est ignoré.
- Le doublon (Q1) : un membre sauté, tous les membres sautés, et un ticket Fait qui ne bloque pas.
- Annuler archive bien ce qui vient d'être créé, et rien d'autre.
- Les droits : un enfant, l'écran partagé et un utilisateur sans membre sont refusés, sur chaque voie.
- L'entité `button` naît, est renommée, puis disparaît quand le modèle est archivé ou supprimé.
- L'action, avec et sans remplacement des membres, et sa réponse.
- La migration d'un stockage 1.8.
- La concurrence : deux déclenchements simultanés.
- Côté interface : le menu Modèles, la création en un clic, le message avec Annuler, « Choisir… », Paramètres › Modèles et « Enregistrer comme modèle ».

## Après la PR

L'orchestrateur **ne fusionne pas** et ne crée **ni tag ni release**. Il rend la main avec le lien de la PR. La session de pilotage, mandatée par l'utilisateur le 06/12/2026, fusionne quand le relecteur a conclu « prêt », que la CI est verte et qu'il n'y a pas de conflit. Elle pousse ensuite le tag `v1.2.0` et publie la release.

## Questions bloquantes

Aucune. Q1 à Q3 ont un repli.
