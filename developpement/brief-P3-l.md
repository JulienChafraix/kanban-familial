# Brief de l'orchestrateur : lot P3-l, filtrer dans chaque vue

Lis d'abord `developpement/brief-commun.md`, puis « Travail à deux lots » ci-dessous, qui l'emporte sur lui.

- **Carte du suivi :** d34.
- **Branche :** `p3l-filtres`, depuis `origin/integration-1.8.2`.
- **PR :** vers `integration-1.8.2`, **pas vers `main`**.
- **Mandat :** ouvrir la PR. **Ni fusion, ni tag, ni release.**

## Le besoin

Demandé par l'utilisateur le 20/12/2026, mot pour mot :

> quand on choisi une vue, on devrait pouvoir filtrer selon certains critères (projets/personne/priorité, etc.), je suis ouvert aux critères

Aujourd'hui (1.8.1), seule la vue globale a des filtres (projets, personnes, plus une recherche), et seulement sur grand écran. Au téléphone, aucune vue ne se filtre, à part le choix de la personne ou du projet affiché.

## Les règles

- **Un bouton « Filtrer » dans chaque vue** (Mes tâches, globale, par projet, par personne ou groupe, vue enregistrée), au téléphone comme au bureau. Il porte le nombre de filtres actifs (« Filtrer · 3 »).
- **Les critères :**

| Critère | Choix | Vues |
|---|---|---|
| Projet | les projets actifs | toutes, sauf par projet |
| Personne | membres, groupes, « Sans responsable » | globale et par projet (la vue par personne a déjà « Afficher ») |
| Priorité | haute, normale, basse | toutes |
| Échéance | en retard, aujourd'hui, 7 prochains jours, sans date | toutes |
| Nature | coup de main, obligatoire | toutes |
| Étiquettes | celles des tickets visibles ; critère absent s'il n'y en a pas | toutes |
| Un mot | titre et étiquettes, sans accents ni majuscules, comme la recherche actuelle | toutes |

- **Combinaison :** « ou » dans un critère, « et » entre les critères.
- **Échéance :** « en retard » = jour passé et ticket pas dans Fait, comme l'affichage actuel des cartes. « 7 prochains jours » = d'aujourd'hui à J+7 compris. Mêmes fonctions de date que le reste du panneau, horloge `ctx.maintenant` : passer minuit met la liste à jour.
- **Filtres toujours visibles :** les filtres actifs s'affichent en puces, qu'on retire d'un toucher, avec « Tout effacer ». Le compteur dit « 3 tâches sur 6 ». Liste vide à cause des filtres : le dire, avec « Tout effacer », au lieu du message vide habituel.
- **Présentation :** au bureau, le bouton déplie un panneau sous la barre, sans recouvrir le tableau. Au téléphone, une feuille en bas de l'écran, avec « Voir 3 tâches ». Les filtres s'appliquent tout de suite.
- **Vues enregistrées :** elles gardent leurs filtres, sauf le mot cherché (comme aujourd'hui). Les champs ajoutés sont facultatifs : une vue enregistrée par la 1.8.1 s'ouvre sans perte, une valeur illisible est ignorée sans faire disparaître la vue, et `VERSION_VUES` reste à 1.
- **Affichage seulement :** aucun droit ne change, rien n'est envoyé au serveur. Pas de changement de stockage (1.15), de protocole (1) ni de commandes (48).

## Les replis à appliquer (Q1 à Q6 de P3-l, section 11 de la conception)

À confirmer par l'utilisateur. Si le code rend un repli mauvais ou impossible, l'analyste en choisit un autre et le justifie.

- **Q1, ce qui attend un parent :** « À vérifier » et « À valider » ne suivent pas les filtres. « À prendre » les suit.
- **Q2, durée :** changer de vue ou recharger la page efface les filtres. Changer de projet ou de personne dans la même vue les garde.
- **Q3, combinaison :** « ou » dans un critère, « et » entre deux.
- **Q4, où :** ni en mode enfants, ni dans la carte murale. Passer en mode enfants n'applique aucun filtre caché.
- **Q5, ticket créé ou modifié qui sort des filtres :** un message le dit (« Créé, mais masqué par les filtres »), avec « Tout effacer ».
- **Q6, critères écartés :** créé par, tâche récurrente, modèle, colonne.

## Les cas et les tests

- Chaque critère seul, puis deux et trois croisés ; un projet, un membre ou un groupe archivé ou supprimé pendant qu'il est filtré.
- **Glisser-déposer avec des filtres actifs :** l'ordre calculé reste juste par rapport aux cartes cachées, et aucune carte cachée ne change de place.
- La limite d'en-cours, le badge d'en-tête « À valider (N) » et l'avancement du projet comptent toujours tous les tickets, pas les seuls filtrés.
- Vues enregistrées : 1.8.1 → nouvelle version, nouvelle version → panneau 1.8.1 encore ouvert, données illisibles.
- Clavier, lecteur d'écran (`aria-pressed`, `aria-expanded`, nombre annoncé), retour du focus en fermant la feuille, cibles de 44 px au téléphone, thèmes clair et sombre avec les contrastes de la 1.8.1.
- Un scénario de bout en bout : filtrer au téléphone, retirer une puce, enregistrer la vue, la rouvrir.

## Maquettes

`FiltresMobile`, `PanneauxMobile` et `FiltresBureau` d'abord, puis `Mobile`, `VueGlobale`, `VueProjet` et `VuePersonne`, dans `conception/maquettes/project/`. Elles sont à jour : ne les modifie pas.

## Travail à deux lots

Le lot P3-m (panneaux réductibles, `brief-P3-m.md`) se développe en même temps, dans une autre session.

- **Tes fichiers :** `etat/vues.ts`, `etat/vues-enregistrees.ts`, `composants/kf-barre-filtres.ts`, `composants/kf-menu-vues.ts`, la recherche de `composants/kf-entete.ts`, et tes nouveaux fichiers (par exemple `etat/filtres.ts`, `composants/kf-filtres.ts`, un fichier de styles à part).
- **Ceux de P3-m, à ne pas toucher :** `kf-tableau.ts`, `kf-colonne.ts`, `kf-a-prendre.ts`, `kf-a-valider.ts`, `kf-coups-a-verifier.ts`, `kf-envies-parents.ts`, `kf-parametres.ts`, `kf-param-*.ts`.
- **Partagés, en insertions courtes et localisées :** `kf-mobile.ts`, `kf-vue-personne.ts`, `kf-vue-projet.ts`, `kanban-socle.ts`, `contexte.ts`, `theme.ts`, `textes/fr.ts`, `textes/en.ts`. Tes textes vont dans un groupe à part, nommé `filtrer`.
- **Bundle :** en cas de conflit, ne fusionne jamais le fichier à la main, régénère-le.
- **Le second lot prêt** fusionne `origin/integration-1.8.2` dans sa branche, relance les tests et fait relire le résultat de la fusion.
- **Ne touche pas à** la version, `CHANGELOG.md`, `CLAUDE.md`, la conception, les guides et les vidéos : la session de pilotage s'en charge à l'intégration. Mets dans la PR le texte proposé pour le journal et les guides (FR et EN), et la liste des vidéos et captures du guide que le lot change vraiment.

## Livraison

- PR vers `integration-1.8.2` avec les critères d'acceptation, les tests, les replis et ce qui n'a pas pu être vérifié. Captures clair et sombre, téléphone et bureau, dans `developpement/frontend/captures/P3-l/`, avec les prénoms fictifs seulement : le dépôt est public.
- Terminé quand le relecteur a conclu « prêt », que la CI est verte et que la PR n'a pas de conflit.
- Rendre le numéro de la PR, le commit exact relu, les replis à confirmer et les réserves.

## Questions bloquantes

Aucune. Q1 à Q6 ont un repli.
