# Brief de l'orchestrateur : lot P3-j, que devient une tâche récurrente dont la date est dépassée ?

Lis d'abord `developpement/brief-commun.md`.

- **Carte du suivi :** d31 (tâches récurrentes dont la date est dépassée).
- **Dépend de :** la 1.6.0 (lot P3-i), publiée le 12/12/2026, et P4-c, fusionné le 13/12/2026.
- **Branche :** `p3j-recurrentes-depassees`.
- **Version :** l'intégration passe en **1.7.0** (manifeste, vitrine, `frontend/package.json` et son verrou, `CHANGELOG.md`).
- **Mandat :** ouvrir la PR vers `main`. **Ni fusion, ni tag, ni release** : les mandats précédents valaient pour leur lot seulement.

## Le besoin

Demandé par l'utilisateur le 19/12/2026, mot pour mot :

> Sur le Kanban familial, j'aimerai rajouter une option : sur les tâches récurrentes, il faudrait une option pour les faire disparaitre ou non si leur date est dépassée. Par exemple, fermer les volets le 13 décembre n'a plus d'intérêt le 14 décembre, d'autant que une autre carte sera apparue.

Attention : aujourd'hui, une carte en retard **bloque** la suivante (une seule carte ouverte par règle), d'après la conception et le guide. L'utilisateur pense au contraire que la carte du lendemain apparaît de toute façon. L'analyste confirme ce point dans le code. Le lot doit donc retirer la carte dépassée **et** faire naître la suivante.

Résultat attendu : le 14 décembre, la carte du 13 n'est plus au tableau et celle du 14 apparaît normalement, à minuit ou à son heure d'apparition.

## Les règles

- **Une option par règle**, par exemple `si_depassee` : `garder` (la carte reste, en retard, comme aujourd'hui) ou `retirer` (elle disparaît). L'analyste peut choisir un meilleur nom.
- **Par défaut `garder`**, pour les règles existantes (migration) comme pour les nouvelles. Rien ne change tant qu'un parent n'a pas choisi.
- **`retirer` :** la carte ouverte disparaît à minuit, heure de HA, à la fin du jour de son échéance. La carte suivante est préparée dans la même écriture, et naît selon le mode et l'heure d'apparition de la règle.
- **Disparaître = archiver**, pas supprimer : la carte reste consultable dans les archives, marquée comme non faite. Elle ne donne aucune étoile, ne compte pas comme faite (capteurs, statistiques) et ne compte plus comme en retard.
- L'invariant reste : **jamais deux cartes ouvertes** pour une règle.

## Les replis à appliquer (questions Q1 à Q6 de P3-j, section 11 de la conception)

Applique-les et signale-les dans la PR. Ils restent à confirmer par l'utilisateur.

- **Q1, une heure d'échéance :** la carte « à faire avant 20:00 » reste jusqu'à minuit, marquée en retard. Elle ne disparaît pas à 20:00.
- **Q2, les colonnes :** toute carte ouverte est retirée (À faire, En cours, En attente). Une carte dans Fait, y compris un coup de main à vérifier, n'est jamais touchée. Si un parent répond « Pas encore » après la date, la carte revient dans À faire et disparaît au minuit suivant, pas aussitôt.
- **Q3, le tour et le nombre de fois :** comme pour une carte archivée sans être faite aujourd'hui (la rotation et le compteur suivent la règle existante).
- **Q4, HA arrêté plusieurs jours :** au démarrage, la carte dépassée est retirée et les dates entièrement passées sont sautées. Une seule carte naît, pour la date du jour ou la prochaine, sans série de cartes manquées. Avec `retirer`, une carte attendue dont le jour est entièrement passé ne naît donc pas en retard ; avec `garder`, le rattrapage de P3-d ne change pas.
- **Q5, activer l'option alors que la carte ouverte est déjà dépassée :** elle est retirée tout de suite, et la suivante est préparée.
- **Q6, « Après avoir été finie » :** l'option est permise. La date suivante se calcule comme pour une carte archivée sans être faite, jamais dans le passé.

Si le code rend un repli mauvais ou impossible, l'analyste en choisit un autre et le justifie.

## Les cas à traiter

- C'est l'échéance **actuelle** de la carte qui compte, si un parent l'a déplacée à la main.
- Tâche hebdomadaire : la carte disparaît le lendemain, même si la suivante est dans 6 jours.
- Fin de règle (date ou nombre de fois) : la dernière carte dépassée disparaît aussi, et la règle est terminée.
- Règle arrêtée avec une carte encore ouverte : l'analyste tranche, en cohérence avec « arrêter garde la carte ouverte ».
- Ordre du travail planifié : retrait, puis naissance, puis annonces et relances. Pas de relance ni d'annonce pour une carte retirée. Passage idempotent à minuit, à 8 h et au démarrage.
- Concurrence : minuit et un geste (faire, déplacer, modifier) au même moment ne donnent ni doublon, ni carte faite puis retirée.
- Désarchiver une carte retirée ne doit pas créer une seconde carte ouverte de façon incohérente : vérifier ce que fait déjà l'archive et s'y aligner.
- Changement d'heure et fuseau de HA : tester avec une horloge figée.
- Événement `_archived` : garder le format, et ajouter de quoi distinguer ce retrait si c'est simple et compatible.
- Droits : l'option se règle par les parents seulement, par toutes les voies.

## Stockage et API

- **Stockage 1.13 → 1.14**, avec une migration explicite vers `garder`.
- `recurrence/creer`, `recurrence/modifier` et `recurrence/apercu` acceptent le champ, facultatif ; la règle publiée le porte. Protocole 1 et nombre de commandes (48) inchangés.

## L'interface

- Dans la section Répéter (fiche du ticket et « Modifier la règle ») : « Si elle n'est pas faite à temps ? », avec « Elle reste, en retard » et « Elle disparaît le lendemain ». Le résumé en clair le dit aussi.
- Textes en français et en anglais, selon le glossaire de `brief-P3-f.md`.
- Dans les archives, la carte retirée se distingue d'une carte faite (par exemple « Pas faite »).
- Captures, tablette et téléphone, dans `developpement/frontend/captures/P3-j/`, avec les prénoms fictifs seulement : le dépôt est public.

## Tests

- Chaque règle, repli et cas ci-dessus, dont l'exemple de l'utilisateur : volets à 17:30, carte du 13 non faite, absente le 14 à 00:00, carte du 14 présente à 17:30.
- La migration 1.13, les droits, le formulaire en français et en anglais.
- Toute la suite existante.

## Documentation

- **Guides** FR et EN (chapitre sur la récurrence).
- **Conception (`conception/conception.html`) :** récurrence, modèle de données, travail planifié, feuille de route, section 11 (Q1 à Q6 de P3-j).
- **Maquette** `FicheRecurrente`, si elle montre ce formulaire.
- `brief-commun.md` ; `developpement/README.md` si le travail planifié change ; tableau des lots de `CLAUDE.md` ; `CHANGELOG.md`.
- Ne pas refaire les vidéos. Signaler dans la PR celles que le formulaire rend légèrement périmées.

## Livraison

- Carte d31 du suivi, déplacée au fil du lot ; jalons dans le cockpit, projet `kanban-familial`.
- PR vers `main`, avec les replis Q1 à Q6 et les résultats des tests.
- Terminé quand le relecteur a conclu « prêt », que la CI est verte (`hacs` peut rester rouge faute de topics, échec connu) et que la PR n'a pas de conflit.

## Questions bloquantes

Aucune. Q1 à Q6 ont un repli.

## Complément du mandat (19/12/2026)

L'utilisateur a complété le mandat le 19/12/2026, mot pour mot :

> Quand c'est prêt, fusionne la PR, génère la/les vidéos et la/les documentations qui ont changé et publie la 1.7.0

**Pour ce lot seulement**, cela remplace :

- « Ni fusion, ni tag, ni release » (Mandat) : l'orchestrateur fusionne la PR quand elle est prête, pousse le tag `v1.7.0` et publie la release ;
- « Ne pas refaire les vidéos » (Documentation) : les vidéos que le formulaire change sont refaites, en français et en anglais, soit `presentation`, `clip-taches-recurrentes` et le mode opératoire `parents-03-tache-recurrente` (MP4, VTT, captures et page). Elles sont jointes à la release v1.7.0 ; les autres restent sur v1.6.0.
