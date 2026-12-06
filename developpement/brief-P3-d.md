# Brief de l'orchestrateur : lot P3-d, les tâches récurrentes « le jour même »

Lis d'abord `developpement/brief-commun.md`.

- **Carte du suivi :** d21 (tâche récurrente visible le jour même).
- **Dépend de :** P4 fusionné dans `main` (c'est le cas : version 1.0.0).
- **Branche suggérée :** `p3d-recurrence-jour-meme`.
- **Version :** l'intégration passe en **1.1.0** (manifeste, vitrine, `frontend/package.json`, `CHANGELOG.md` daté). Une fonction et une éventuelle migration du stockage donnent une minor (SemVer), confirmé par l'utilisateur le 06/12/2026.

## Le besoin

Demandé par l'utilisateur le 06/12/2026 :

> Quand on ajoute un ticket récurrent, il ne doit apparaître que le jour où il doit être fait, pas avant, pour ne pas tricher.

Aujourd'hui (lot P3-a), la carte suivante naît dans la même écriture que le passage en Fait de la précédente, avec une échéance future. Elle est donc au tableau, sur la tablette et dans les listes `todo` des jours à l'avance. Un enfant peut la faire avant l'heure.

## Les règles validées par l'utilisateur (06/12/2026)

- **Une option par tâche récurrente**, `apparition` :
  - `le_jour_meme`, **la valeur par défaut** : la carte suivante n'existe pas avant son jour ;
  - `des_que_faite` : le comportement actuel du lot P3-a, inchangé.
- **Le mécanisme : la carte est créée le jour même.** Elle n'est pas créée puis cachée. Avant son jour, elle n'existe nulle part (tableau, carte murale, `todo`, capteurs, calendrier, événements), donc il n'y a rien à filtrer.
  - Au passage en Fait (ou quand la carte ouverte est sautée, 3.7.3), l'intégration calcule la date suivante comme aujourd'hui. Elle prend `dates_fixes` ou `apres_fin`, puis applique la fin.
  - Si cette date est aujourd'hui, la carte est créée tout de suite, comme en P3-a. Si elle est plus tard, la règle **retient la date attendue** et ne crée rien.
  - La fin est contrôlée au même moment : si elle est atteinte, la règle est terminée, comme en P3-a.
- **L'heure : minuit**, heure locale de HA. Une minuterie à 00:00 crée les cartes attendues dont la date est aujourd'hui ou passée.
  - Même passage au démarrage de HA et au rechargement de l'entrée, pour rattraper un minuit manqué.
  - Ce travail s'ajoute à celui de `travail.py` (P2-b) ou se range à côté de lui : l'analyste choisit.
- **Les règles existantes passent toutes au mode `le_jour_meme`.** La maison n'est pas encore en service. Une carte déjà créée pour une date future reste en place : elle est la carte ouverte, comme avant.
- **Qui la fait** (rotation, ensemble, premier) se calcule au moment où la carte naît, avec les membres actifs ce jour-là. Le modèle et la règle sont ceux de ce jour-là.
- **Une seule carte ouverte à la fois** reste la règle. Entre le passage en Fait et le jour attendu, la règle n'a aucune carte ouverte, seulement une date attendue.

## Les replis à appliquer (questions Q1 à Q3 de P3-d, section 11 de la conception)

Applique-les et signale-les dans la PR. Ils restent à confirmer par l'utilisateur.

- **Q1, la notification « À votre tour » d'une carte née à minuit :** elle part à 08:00, avec le travail du matin, pas à minuit. Une carte née au démarrage après 08:00 notifie tout de suite. L'événement `kanban_familial_ticket_created` part, lui, à la création.
- **Q2, HA arrêté le jour prévu :** au redémarrage, la carte est créée avec sa **date prévue**, donc en retard. Il n'y a qu'une carte, même si plusieurs dates sont passées. Les dates suivantes se calculent ensuite comme d'habitude, en sautant les dates passées.
- **Q3, changer de mode :** passer à `des_que_faite` alors qu'une date est attendue crée la carte tout de suite, à cette date. Passer à `le_jour_meme` laisse en place une carte déjà créée pour plus tard.

## Les cas à traiter

- **Création de la règle** : si la première date (`premiere_date`) est aujourd'hui, la carte n° 1 naît tout de suite ; sinon, elle est attendue. Le rattachement d'un ticket existant comme carte n° 1 ne change pas.
- **Modifier la règle** avec « Recalculer aussi la carte ouverte » : quand aucune carte n'est ouverte mais qu'une date est attendue, le recalcul s'applique à la date attendue, avec les mêmes règles qu'en P3-a (refus si elle passe après la fin).
- **Arrêter** annule la date attendue. **Reprendre** la recalcule. **Supprimer** la règle ne laisse rien en attente.
- **« Prochaine »** (aperçu, fiche, Paramètres) : la date attendue est la première de l'aperçu, avec son membre estimé.
- **Q3 de P3-a** (une carte remise de Fait à En cours) : la date attendue reste. Rien n'est recréé quand la carte repasse en Fait.
- **Concurrence** : le passage de minuit et un geste d'un écran (modifier, arrêter, recalculer) ne créent jamais deux cartes. La création et l'effacement de la date attendue se font dans la même écriture, avec la version de la règle.
- **Le fuseau et l'heure d'été** : minuit existe toujours en heure locale (le changement d'heure tombe à 2 h ou 3 h), mais on le teste avec une horloge figée.
- **Les droits** : l'option se règle comme le reste de la règle, par les parents seulement. Le relecteur vérifie qu'aucune voie (WebSocket, actions, `todo`, carte murale, écran partagé) ne permet à un enfant de faire naître la carte en avance.

## Stockage et API

- Nouveau champ de la règle, `apparition`, plus la date attendue (le nom est au choix de l'analyste, par exemple `attendue_le`).
- Une règle sans le champ se lit `le_jour_meme`. L'analyste décide s'il faut une migration explicite du stockage (1.7 vers 1.8) et le justifie.
- `recurrence/creer` et `recurrence/modifier` acceptent `apparition`, facultatif, `le_jour_meme` par défaut. Le protocole reste 1 si le changement est compatible.

## L'interface

- Dans le formulaire de récurrence de la fiche, un choix « Quand la carte apparaît-elle ? » : « Le jour prévu, pas avant » (par défaut) ou « Dès que la précédente est faite ».
- Le résumé en clair le dit, par exemple « …, à tour de rôle : Léa, Tom ; la carte apparaît le jour même ».
- Dans Paramètres › Tâches récurrentes, une règle qui attend sa carte affiche « Prochaine : jeudi, Tom (apparaît ce jour-là) ».
- La maquette `FicheRecurrente.dc.html` n'a pas ce choix : suis le style du formulaire existant. Prends des captures, tablette et téléphone, dans `developpement/frontend/captures/P3-d/`.

## Documentation

- `CHANGELOG.md` : section 1.1.0, datée du jour de la PR.
- Les guides `docs/guide/guide-utilisateur.md` et `docs/guide/user-guide.md` : le chapitre sur la récurrence explique l'option.
- `developpement/README.md` si le travail planifié change.

## Tests

- Chaque base (`dates_fixes`, `apres_fin`) dans chaque mode, avec une horloge figée : Fait la veille, la carte n'existe pas ; à minuit, elle naît avec la bonne date et le bon membre.
- Le démarrage après minuit, après 08:00, et après plusieurs jours d'arrêt (Q2).
- La notification à 08:00 (Q1).
- La fin atteinte, l'arrêt, la reprise, la suppression, le recalcul, le changement de mode (Q3).
- La lecture d'un stockage 1.7 : toutes les règles en `le_jour_meme`, les cartes futures restent.
- La concurrence entre minuit et un geste.
- Le formulaire : le choix, le résumé et l'aperçu.

## Ajout du 06/12/2026 : le couloir de l'enfant choisi en premier

L'utilisateur a demandé cet ajout pendant le lot, pour la même version 1.1.0.

- En mode enfants, le couloir de l'**enfant choisi** passe en tête du tableau des enfants. C'est l'enfant touché sur la tablette (« Qui es-tu ? », « C'est moi ») ou l'enfant lié au compte.
- Les autres couloirs gardent leur ordre actuel, à la suite.
- Sans enfant choisi (un parent, par exemple), l'ordre ne change pas.
- C'est valable dans le panneau et dans la carte murale avec la disposition `couloirs`.
- Quand l'enfant choisi change, ou qu'on revient à « Qui es-tu ? », l'ordre suit.
- Le point de départ est `kf-vue-enfants.ts`, où les couloirs suivent `this.enfants`.
- Tests : l'ordre avec et sans enfant choisi, puis après un changement d'enfant. Ajoute une capture tablette dans `developpement/frontend/captures/P3-d/`.
- Ajoute une ligne au `CHANGELOG.md` de la 1.1.0. Mets à jour le guide si une capture du tableau des enfants le montre.

## Après la PR

L'orchestrateur **ne fusionne pas** et ne crée **ni tag ni release**. Il rend la main avec le lien de la PR. La session de pilotage, mandatée par l'utilisateur le 06/12/2026, fusionne, pousse le tag `v1.1.0` et publie la release.

## Questions bloquantes

Aucune. Q1 à Q3 ont un repli.
