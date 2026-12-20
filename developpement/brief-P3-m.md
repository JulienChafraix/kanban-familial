# Brief de l'orchestrateur : lot P3-m, réduire et ouvrir les panneaux

Lis d'abord `developpement/brief-commun.md`, puis « Travail à deux lots » ci-dessous, qui l'emporte sur lui.

- **Carte du suivi :** d35.
- **Branche :** `p3m-panneaux`, depuis `origin/integration-1.8.2`.
- **PR :** vers `integration-1.8.2`, **pas vers `main`**.
- **Mandat :** ouvrir la PR. **Ni fusion, ni tag, ni release.**

## Le besoin

Demandé par l'utilisateur le 20/12/2026, mot pour mot :

> on devrait globalement pouvoir réduire les panneaux, exemple les idées sur l'écran principal cf capture. Il faudrait pouvoir réduire et ouvrir ce panneau, je te laisse faire un tour des écrans pour me dire

La capture montre « Mes tâches » au téléphone : avec six idées, « À valider » remplit l'écran et repousse toutes les tâches plus bas. (La capture contient de vrais prénoms : elle n'est pas dans le dépôt et ne doit pas y entrer.)

## Le tour des écrans

| Écran | Ce qui se réduit | Au départ, téléphone | Au départ, bureau |
|---|---|---|---|
| Mes tâches, par personne | « À vérifier », « À valider » | réduits | ouverts |
| Mes tâches, par personne | « À prendre » (un bloc par groupe) | ouvert | ouvert |
| Tableau sans couloirs | chaque colonne, en bande étroite | sans objet (onglets) | ouvertes |
| Tableau avec couloirs | chaque couloir (personne, groupe, projet) | sans objet | ouverts |
| Écran Envies des parents | « À répondre », « Envies proposées » | ouverts | ouverts |
| Paramètres | chaque bloc, avec « Tout réduire » / « Tout ouvrir » | réduits | ouverts |

**Ne changent pas :** le mode enfants (« En pause » s'y replie déjà), la carte murale, la fiche ticket et les dialogues, les écrans pleins « Idées à valider » et « À vérifier », l'en-tête du projet. « Modèles de tâches » reste une ligne qui ouvre sa page. Les replis déjà en place (archives) prennent la même apparence si c'est simple.

## Les règles

- **Un panneau réduit garde** son titre, son nombre et un résumé court (les prénoms concernés, « 7 règles »…). Toute la ligne de titre se touche. Les boutons de l'en-tête, comme « Envies », restent accessibles dans les deux états et ne sont pas imbriqués dans le bouton de repli.
- **Mémoire par écran :** chaque navigateur ou application retient ses choix dans `localStorage`, comme le mode enfants (`etat/mode-enfants.ts`). Stockage refusé ou illisible : l'état de départ, sans erreur. Seuls des identifiants sont retenus, jamais un prénom. Les entrées de membres ou de projets disparus ne s'accumulent pas sans fin.
- **Une arrivée ne rouvre rien :** une nouvelle idée dans « À valider » réduit change le nombre, c'est tout.
- **Les liens directs ouvrent le bloc visé :** notification, bouton d'en-tête, `ouvrir()` des Paramètres (`envies:ajouter`, projet, tirelire, notifications…), sans changer le choix retenu.
- **Aucune saisie perdue :** réduire un bloc des Paramètres où un formulaire est ouvert ou modifié garde la saisie (contenu masqué, pas détruit).
- **Colonnes :** réduite, une colonne devient une bande avec son nombre et son nom. Elle reste une zone de dépôt : on peut glisser une carte dans « Fait » réduit, et le motif d'« En attente » est toujours demandé.
- **Affichage seulement :** rien n'est envoyé au serveur. Pas de changement de stockage (1.15), de protocole (1) ni de commandes (48).

## Les replis à appliquer (Q1 à Q6 de P3-m, section 11 de la conception)

À confirmer par l'utilisateur. Si le code rend un repli mauvais ou impossible, l'analyste en choisit un autre et le justifie.

- **Q1, état de départ :** celui du tableau ci-dessus.
- **Q2, mémoire :** par écran, pas par compte.
- **Q3, colonne réduite :** elle accepte une carte, posée en fin de colonne, et reste réduite.
- **Q4, couloir réduit :** il n'accepte pas de carte ; il montre le nombre de tickets de chaque colonne.
- **Q5, enfants et tablette :** rien ne change en mode enfants ni sur la carte murale. Un composant partagé ne doit pas y faire apparaître de bouton de repli.
- **Q6, fiche ticket :** elle ne change pas.

## Les cas et les tests

- Premier affichage au téléphone et au bureau ; passage de l'un à l'autre en tournant l'appareil : un choix retenu l'emporte, sinon l'état de départ du format.
- Réduire, recharger, retrouver ; deux comptes sur le même navigateur ; `localStorage` absent, refusé, illisible.
- Glisser-déposer vers une colonne réduite, refus compris (droits, limite d'en-cours) ; toutes les colonnes réduites ; un couloir réduit pendant un glissement.
- Paramètres : formulaire en cours, erreur dans un bloc réduit (elle doit rester visible ou le rouvrir), liens directs.
- Clavier et lecteur d'écran : bouton dans le titre, `aria-expanded`, `aria-controls`, focus gardé. Cibles de 44 px au téléphone, `prefers-reduced-motion`, thèmes clair et sombre avec les contrastes de la 1.8.1.
- Un scénario de bout en bout : « À valider » réduit au téléphone, ouvert, une idée validée, puis rechargement.

## Maquettes

`PanneauxMobile`, `ParametresMobile`, `PanneauxCouloirs` et `FiltresBureau` (colonnes réduites) d'abord, puis `Mobile`, `VueGlobale`, `VueProjet` et `VuePersonne`, dans `conception/maquettes/project/`. Elles sont à jour : ne les modifie pas.

## Travail à deux lots

Le lot P3-l (filtres, `brief-P3-l.md`) se développe en même temps, dans une autre session.

- **Tes fichiers :** `kf-tableau.ts`, `kf-colonne.ts`, `kf-a-prendre.ts`, `kf-a-valider.ts`, `kf-coups-a-verifier.ts`, `kf-envies-parents.ts`, `kf-parametres.ts`, `kf-param-*.ts`, et tes nouveaux fichiers (par exemple `etat/panneaux.ts`, `composants/kf-repliable.ts`, un fichier de styles à part).
- **Ceux de P3-l, à ne pas toucher :** `etat/vues.ts`, `etat/vues-enregistrees.ts`, `kf-barre-filtres.ts`, `kf-menu-vues.ts`, la recherche de `kf-entete.ts`.
- **Partagés, en insertions courtes et localisées :** `kf-mobile.ts`, `kf-vue-personne.ts`, `kf-vue-projet.ts`, `kanban-socle.ts`, `contexte.ts`, `theme.ts`, `textes/fr.ts`, `textes/en.ts`. Tes textes vont dans un groupe à part, nommé `panneaux`.
- **Bundle :** en cas de conflit, ne fusionne jamais le fichier à la main, régénère-le.
- **Le second lot prêt** fusionne `origin/integration-1.8.2` dans sa branche, relance les tests et fait relire le résultat de la fusion.
- **Ne touche pas à** la version, `CHANGELOG.md`, `CLAUDE.md`, la conception, les guides et les vidéos : la session de pilotage s'en charge à l'intégration. Mets dans la PR le texte proposé pour le journal et les guides (FR et EN), et la liste des vidéos et captures du guide que le lot change vraiment. Attention : des prises de vidéos et des tests de bout en bout cliquent dans « À valider » et les Paramètres au téléphone ; s'ils supposent ces blocs ouverts, adapte-les.

## Livraison

- PR vers `integration-1.8.2` avec les critères d'acceptation, les tests, les replis et ce qui n'a pas pu être vérifié. Captures clair et sombre, téléphone et bureau, dans `developpement/frontend/captures/P3-m/`, avec les prénoms fictifs seulement : le dépôt est public.
- Terminé quand le relecteur a conclu « prêt », que la CI est verte et que la PR n'a pas de conflit.
- Rendre le numéro de la PR, le commit exact relu, les replis à confirmer et les réserves.

## Questions bloquantes

Aucune. Q1 à Q6 ont un repli.
