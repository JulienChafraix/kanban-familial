# Kanban familial (Home Assistant)

Ce projet est un Kanban pour la famille, intégré au serveur Home Assistant de la maison.

- **Colonnes :** Idées, À faire, En cours, En attente, Fait.
- **Membres :** paramétrables, répartis en groupes (parents, enfants…).
- **Projets :** plusieurs (quotidien, maison, vacances, école…).
- **Vues :** globale, par projet, par personne ou par groupe.

Projet démarré le 27/11/2026. Il est suivi dans le cockpit sous le nom « kanban-familial ».

## Artefacts du projet (reliés entre eux et au cockpit)

| Artefact | Lien | Fichier source |
|---|---|---|
| Dépôt GitHub (public depuis le 06/12/2026) | https://github.com/JulienChafraix/kanban-familial | tout ce dossier |
| Suivi du projet (Kanban, base `cards`) | https://claude.ai/artifact/9MYj57GVxeUFBJScfjGQ4h | `kanban-suivi.html` |
| Conception | https://claude.ai/artifact/X9XaEjsCCTt4DqNCjSER6v | `conception/conception.html` |
| Maquettes (canevas, 8 écrans et un sommaire) | https://claude.ai/artifact/XfVZhizyq7qkLKedVaA5FJ | `conception/maquettes/project/` |

### Prénoms des maquettes

Le canevas (privé) montre les vrais prénoms de la famille. Le dépôt garde les mêmes maquettes, mais avec des prénoms fictifs. Les deux versions restent identiques, au prénom près.

- On modifie toujours `conception/maquettes/project/`, avec les prénoms fictifs.
- On lance `node conception/maquettes/prenoms.js`, qui écrit la version aux vrais prénoms dans `conception/maquettes/publie/`.
- On publie le canevas avec `root` = `conception/maquettes/publie`, jamais depuis `project/`.

Les vrais prénoms sont dans `conception/maquettes/prenoms.local.json`, hors du dépôt. Ce fichier n'existe que dans le dossier principal, pas dans les worktrees.

## Rangement des conversations

Chaque conversation se lance dans le sous-dossier qui correspond à son sujet. Ce fichier, à la racine, vaut pour tous les sous-dossiers.

- **Racine :** pilotage du projet. On y trouve le Kanban de suivi et ce CLAUDE.md.
- **`conception/` :** besoin, architecture, choix, maquettes. Contient la page de conception et le canevas des maquettes.
- **`developpement/` :** le code (l'intégration `kanban_familial`, le panneau, la carte) et les tests.
- **`idees/` :** pistes et explorations pas encore engagées, comme Capte Diem.

Si une conversation change de sujet, propose de la poursuivre dans le bon sous-dossier.

Tiens-les à jour au fil du projet :
- déplace les cartes du suivi ;
- révise la conception quand une décision change ;
- consigne les jalons, les décisions et les blocages dans le cockpit.

## Où en est le projet

- **Développement terminé (P1 à P4).** Les lots P1-a à P3-c sont fusionnés. P4 (bout en bout, paquet HACS, guides, guide de mise en service) est fusionné le 01/12/2026 (PR #12) ; l'intégration y passe en 1.0.0.
- **Version 1.4.0 (lot P3-g) publiée le 09/12/2026.** Elle apporte les coups de main à vérifier : pour un enfant choisi (Paramètres › Étoiles), l'étoile d'un coup de main attend qu'un parent valide ; « Pas encore » renvoie la carte dans À faire avec un mot. Validation depuis la notification (boutons), la liste « À vérifier », la fiche ou l'action `verifier_coup_de_main`. Stockage 1.11. La PR #19 a été fusionnée, et le tag et la release ont été faits par la session de pilotage, sur mandat. Les replis Q1 à Q9 de P3-g sont à confirmer (section 11 de la conception), en particulier Q9 : sur le téléphone d'un parent, un toucher fait sortir du mode enfants.
- **Version 1.5.0 (lot P3-h) publiée le 10/12/2026.** Elle apporte les envies proposées par les parents : une liste avec un prix par envie (1 à 50 étoiles), les enfants visés et « Une seule fois », montrée à l'enfant avant l'écriture libre ; elle remplace les quatre suggestions fixes. Stockage 1.12. La PR #20 a été fusionnée, et le tag et la release ont été faits par la session de pilotage, sur mandat. Les replis Q1 à Q9 de P3-h sont à confirmer (section 11 de la conception).
- **Version 1.6.0 (lot P3-i) publiée le 12/12/2026.** Elle apporte l'heure d'apparition des tâches récurrentes (« À partir de », par exemple 17:30 : la carte n'existe pas avant cette heure ; vide, minuit comme avant) et « Modifier la règle » pour une règle sans carte au tableau. Elle corrige aussi, au téléphone, le débordement des Paramètres et l'en-tête (titre réduit à « K », roue `mdi:cog`). Stockage 1.13. La PR #22 a été fusionnée, et le tag et la release ont été faits par l'orchestrateur, sur mandat de l'utilisateur du 12/12/2026. Les replis Q1 à Q5 de P3-i sont à confirmer (section 11 de la conception).
- **Version 1.10.0 (lot P3-p) publiée le 23/12/2026.** Elle apporte la partie Kanban de l'intégration avec une application de téléphone (Capte Diem) : l'action `mes_taches`, qui rend au compte appelant ses tâches ouvertes, les projets actifs et ses groupes, et le champ `reference` de `create_ticket`, contre les doublons. Stockage 1.17, protocole 1, 50 commandes, sept actions. La PR #39 a été fusionnée ; le tag et la release ont été faits par la session de pilotage, sur mandat de l'utilisateur du 23/12/2026, pour la 1.10.0 seulement. Les replis Q1 à Q4 de P3-p sont à confirmer (section 11 de la conception).
- **Version 1.9.0 (lot P3-n) publiée le 21/12/2026.** Elle permet de parler au Kanban avec un assistant (Claude, Gemini CLI ou Antigravity CLI, Assist) : une API LLM « Kanban familial » de 13 gestes, servie par le serveur MCP de Home Assistant (`/api/mcp`) et proposée aux agents de conversation. Chaque écriture montre un aperçu puis attend un « oui ». Réglage Paramètres › Assistants IA (parents seulement, éteint par défaut), journal des 100 derniers gestes ; un assistant ne touche jamais aux envies. Guide de paramétrage `docs/guide/assistants.md` (et `assistants-en.md`). Stockage 1.16, protocole 1, 50 commandes. La PR #37 a été fusionnée ; le tag et la release ont été faits par la session de pilotage, sur mandat de l'utilisateur du 21/12/2026, pour la 1.9.0 seulement. La vidéo du mode opératoire `parents-10-assistant` (FR et EN, avec VTT) est jointe à la release v1.9.0 ; le clip des Paramètres de P4-b n'a pas été refait. `habluetooth==9.0.0` est épinglé dans `developpement/requirements_test.txt` (la 10.0.0 casse le harnais de tests de HA 2026.11.3). Les replis Q1 à Q8 de P3-n et l'API gardée déclarée mais vide après extinction sont à confirmer (section 11 de la conception) ; Claude est branché et lit le Kanban depuis le 22/12/2026 ; restent à essayer une écriture depuis Claude, puis Gemini (carte l10).
- **Version 1.8.2 (lots P3-l et P3-m) publiée le 20/12/2026.** Elle apporte un bouton « Filtrer » dans chaque vue (projet, personne, priorité, échéance, nature, étiquettes, mot), au téléphone comme au bureau, et des panneaux qui se réduisent et s'ouvrent (« À vérifier », « À valider », « À prendre », colonnes, couloirs, Envies, Paramètres). Affichage seulement : stockage 1.15, protocole 1 et 48 commandes inchangés. Le numéro 1.8.2 est celui demandé par l'utilisateur, bien que ce soient des nouveautés. Les PR #32 (P3-l) et #33 (P3-m) ont été réunies dans la PR #34, fusionnée ; le tag et la release ont été faits par la session de pilotage, sur mandat de l'utilisateur du 20/12/2026, pour la 1.8.2 seulement. Les clips `vues` et `envies` ont été refaits (FR et EN) et joints à la release v1.8.2. Les replis Q1 à Q6 de P3-l et de P3-m, et les choix précisés pendant les lots, sont à confirmer (section 11 de la conception).
- **Version 1.8.1 publiée le 19/12/2026.** Elle corrige des défauts de contraste, surtout en thème sombre : modèles de tâches, bandeau « à vérifier », mode enfants, carte murale, interrupteurs, boutons verts et rouges. Stockage et API inchangés. La PR #30 a été fusionnée, et le tag et la release ont été faits par la session de pilotage, sur mandat de l'utilisateur du 19/12/2026, pour la 1.8.1 seulement. Non changé : les couleurs fournies par le thème de Home Assistant et celles choisies pour les projets.
- **Version 1.8.0 (lot P3-k) publiée le 19/12/2026.** Elle apporte la limite d'envies par jour, pour la famille (« Pas de limite », par défaut, ou 1 à 10) et par enfant (« Comme la famille », par défaut, « Pas de limite », ou 1 à 10). Au-delà, l'enfant voit « C'est tout pour aujourd'hui, reviens demain ! » et le serveur refuse la demande. Stockage 1.15. Les PR #28 (code) et #29 (encadrés des Paramètres lisibles en thème sombre) ont été fusionnées, et le tag et la release ont été faits par la session de pilotage, sur mandat de l'utilisateur du 19/12/2026, pour la 1.8.0 seulement. Les vidéos n'ont pas été refaites. Les replis Q1 à Q5 de P3-k sont à confirmer (section 11 de la conception).
- **Version 1.7.0 (lot P3-j) publiée le 19/12/2026.** Elle apporte, pour chaque tâche récurrente, le choix « Si elle n'est pas faite à temps ? » : « Elle reste, en retard » (par défaut, comme avant) ou « Elle disparaît le lendemain » (la carte est archivée à minuit, marquée pas faite, et la suivante arrive à son jour). Stockage 1.14. Les PR #25 (code) et #26 (vidéos et documentation) ont été fusionnées, et le tag et la release ont été faits par la session de pilotage, sur mandat de l'utilisateur du 19/12/2026. La présentation, le clip et le mode opératoire des tâches récurrentes ont été refaits et sont joints à la release v1.7.0. Les replis Q1 à Q6 de P3-j sont à confirmer (section 11 de la conception).
- **Modes opératoires (lot P4-c) livrés le 13/12/2026.** La PR #24 est fusionnée. Il y en a 14, 10 pour les parents (dont `parents-10-assistant`, « Brancher un assistant », ajouté par le lot P3-n pour la 1.9.0) et 4 pour les enfants, en français et en anglais. Chacun a une vidéo avec un sous-titre numéroté par étape et un VTT, et une page dans `docs/modes-operatoires/` avec une capture par étape. Les enfants ont en plus une fiche A4 en PDF. Les 26 MP4 et 26 VTT sont joints à la release v1.6.0 (`parents-03-tache-recurrente`, refait pour la 1.7.0, à la v1.7.0), et les images et fiches sont dans le dépôt (7,7 Mo). On les refait avec `refaire.sh <l> modes` ou `gh workflow run videos.yml -f cible=modes`. Les médias commités doivent venir d'un passage sans repli : la notification doit avoir été filmée sur l'émulateur. Les replis Q1 à Q13 de P4-c sont à confirmer (`developpement/analyses/P4-c.md`, section 11).
- **Vidéos de présentation (lot P4-b) livrées le 11/12/2026.** La PR #21 est fusionnée, en français et en anglais, avec une présentation, une accroche (GIF en tête du README) et un clip par fonction dans les guides. Les liens pointent vers la v1.6.0, sauf la présentation et le clip des tâches récurrentes, refaits pour la 1.7.0 : depuis la 1.7.0, chaque vidéo a son tag (`TAG` et `TAGS_REFAITES`, dans `developpement/outils/video/etapes.py`). On les refait avec Docker (`developpement/README.md`) ou avec `gh workflow run videos.yml`, puis on les joint de nouveau à la release (`gh release upload … --clobber`). La vraie notification est filmée sur l'émulateur `kanban-video`.
- **Version 1.3.0 (lot P3-f) publiée le 09/12/2026.** Elle apporte l'interface en anglais : un réglage Langue (« Comme Home Assistant », Français, English) dans Paramètres › Options, pour le panneau, la carte murale et les notifications. Le stockage passe en 1.10. La PR #18 a été fusionnée, et le tag et la release ont été faits par la session de pilotage, sur mandat de l'utilisateur. Les replis Q1 à Q3 de P3-f sont à confirmer (section 11 de la conception).
- **Version 1.2.0 (lot P3-e) publiée le 08/12/2026.** Elle apporte les modèles de tâches : un ticket prérempli qu'un parent ajoute en un clic, depuis le panneau, un bouton HA ou l'action `appliquer_modele`. La PR #17 a été fusionnée, et le tag et la release ont été faits par la session de pilotage. Les replis Q1 à Q3 de P3-e sont à confirmer (section 11 de la conception).
- **Prochaine étape, le site de documentation FR/EN (carte d24) :** demandé le 08/12/2026. Les guides, captures, vidéos et modes opératoires existent ; il reste à les réunir dans un site GitHub Pages construit depuis `docs/`, avec l'accord de l'utilisateur pour activer Pages.
- **Version 1.1.0 (lot P3-d) publiée le 07/12/2026.** Elle apporte la tâche récurrente visible le jour même seulement, par défaut, et le couloir de l'enfant choisi en premier. La PR #16 a été fusionnée, et le tag et la release ont été faits par la session de pilotage, sur mandat de l'utilisateur. Les replis Q1 à Q4 de P3-d sont à confirmer (section 11 de la conception).
- **Fait le 06/12/2026 :** le dépôt est passé en public et la release 1.0.0 est publiée.
- **Mise en service faite (carte d17) :** le Kanban tourne sur le Home Assistant de la maison, avec la famille, les groupes et les projets réels (constaté le 22/12/2026).
- **Reste à l'utilisateur :**
  - installer la 1.10.0 depuis le Marketplace, après une sauvegarde ;
  - terminer les essais des assistants (carte l10), et les cartes l11 et l12 ;
  - ajouter des « topics » au dépôt GitHub (par exemple `home-assistant`, `hacs`, `kanban`), sans lesquels la validation HACS échoue (ils ne sont exigés que pour entrer dans le catalogue par défaut du Marketplace).
- **Cadrage (P0) terminé.** La conception et les maquettes sont publiées. Les maquettes comprennent le mode enfants et la tâche récurrente.
- **Décidé le 27/11/2026 :** l'option D, une intégration maison `kanban_familial`.
  - Données dans `.storage`, API WebSocket, panneau Lit et carte Lovelace.
  - Entités exposées : `todo.kanban_*`, des capteurs par membre et un calendrier des échéances.
  - Vikunja (add-on) reste le plan B.
- **Dépôt GitHub (public depuis le 06/12/2026) :** https://github.com/JulienChafraix/kanban-familial. Il contient tout ce dossier. Les fichiers HTML sont les sources des artefacts : après chaque publication d'un artefact, committer sa source.
- **Distribution :** depuis Home Assistant 2026.11, HACS est intégré à HA sous le nom de Marketplace (Paramètres › Marketplace › Add from link, compte GitHub connecté). Le Kanban demandant HA 2026.11, la doc ne décrit que le Marketplace (« anciennement HACS ») ; `hacs.json`, `hacs/action` et les noms d'outillage restent inchangés. Doc mise à jour le 09/12/2026.
- **Questions ouvertes :** voir la section 11 de la conception.

## Développement par lots

Chaque lot est développé par une session orchestratrice, qui enchaîne quatre agents : analyste, développeur, relecteur, correcteur. Elle livre une PR que l'utilisateur fusionne. Les briefs sont dans `developpement/` : `brief-commun.md` (déroulé et résumé des décisions, à tenir à jour), puis un brief par lot.

| Lot | Contenu | Cartes |
|---|---|---|
| P1-a | Squelette, modèle, stockage (fusionné le 28/11/2026) | d01, d02 |
| P1-b | Droits parents/enfants, API WebSocket | d14, d03 |
| P1-c | Panneau Kanban, vues | d04, d05 |
| P1-d | Fiche ticket, Paramètres (fin du MVP) | d06, d07 |
| P2-a | Entités todo, capteurs, calendrier | d08 |
| P2-b | Actions, événements, travail planifié, notifications | d09, d10 |
| P3-a | Tâches récurrentes avec rotation | d13 |
| P3-b | Mode enfants, boîte à idées, étoiles, avatars kawaii | d18, d12, d19, c11 |
| P3-c | Carte Lovelace pour la tablette murale | d11 |
| P4 | Tests de bout en bout, paquet HACS, passage en public, guide de mise en service, guide utilisateur FR et EN | d15, d16, d17, d20 |
| P3-d | Tâche récurrente visible le jour même seulement (option par défaut), plus le couloir de l'enfant choisi en premier en mode enfants ; version 1.1.0 ; demandé le 06/12/2026 | d21 |
| P3-e | Modèles de tâches : un ticket prérempli ajouté en un clic (demandé le 08/12/2026, version 1.2.0) | d23 |
| P3-f | Interface en anglais : réglage Langue (comme HA, français, English) pour le panneau, la carte murale et les notifications (demandé le 09/12/2026, version 1.3.0, fusion et release sur mandat) | d25 |
| P3-g | Coups de main à vérifier : un parent valide la tâche d'un enfant avant que l'étoile arrive, réglage par enfant (demandé le 09/12/2026, version 1.4.0, fusion et release sur mandat) | d26 |
| P3-h | Envies proposées par les parents, chacune avec son prix en étoiles, montrées aux enfants avant l'écriture libre (demandé le 09/12/2026, version 1.5.0, après P3-g, fusion et release sur mandat) | d27 |
| P4-b | Vidéos de présentation : une présentation (~2 min), une accroche (~30 s) et un clip de 20 à 40 s par fonction pour les guides, mêmes prises Playwright, textes à l'écran, FR et EN, GIF en tête du README (demandé le 09/12/2026, après la 1.5.0, fusionné le 11/12/2026, PR #21) | d28 |
| P3-i | Heure d'apparition des tâches récurrentes, plus « Modifier la règle » sans carte au tableau (demandé le 12/12/2026, version 1.6.0, fusion et release par l'orchestrateur sur mandat) | d29 |
| P3-j | Tâches récurrentes : une carte pas faite à temps reste en retard (par défaut) ou disparaît le lendemain, au choix pour chaque tâche (demandé le 19/12/2026, version 1.7.0, stockage 1.14, après P3-i et P4-c, fusion et release sur mandat) | d31 |
| P3-k | Limite d'envies par jour, pour la famille et par enfant : au-delà, « C'est tout pour aujourd'hui, reviens demain ! » (demandé le 19/12/2026, version 1.8.0, stockage 1.15, après P3-j, fusion et release sur mandat) | d32 |
| P3-l | Filtrer dans chaque vue, au téléphone comme au bureau : projet, personne, priorité, échéance, nature, étiquettes, mot (demandé le 20/12/2026, version 1.8.2, PR #32 puis #34, fusion et release sur mandat) | d34 |
| P3-m | Réduire et ouvrir les panneaux : « À valider », « À vérifier », « À prendre », colonnes, couloirs, Envies, Paramètres (demandé le 20/12/2026, version 1.8.2, en même temps que P3-l, PR #33 puis #34, fusion et release sur mandat) | d35 |
| P3-n | Parler au Kanban avec un assistant (Claude, Gemini, Assist) : API LLM de HA servie par le serveur MCP, 13 gestes, aperçu puis confirmation, réglage Assistants IA éteint par défaut (demandé le 20/12/2026, version 1.9.0, stockage 1.16, PR #37, fusion et release sur mandat) | d37 |
| P3-p | Lire « mes tâches » par une action et créer un ticket sans doublon, pour une application de téléphone (demandé le 22/12/2026, version 1.10.0, stockage 1.17, PR #39, fusion et release sur mandat) | d39 |
| P4-c | Modes opératoires : pour les parents (9) et les enfants (4), une vidéo FR/EN avec un sous-titre par étape et un VTT, une page écrite illustrée, et une fiche PDF pour les enfants (demandé le 13/12/2026, sans nouvelle version, fusionné le 13/12/2026, PR #24, médias joints à la v1.6.0) | d30 |

Pour lancer un lot : une session dans ce dossier, avec un worktree depuis `main`, et le message « Lis `developpement/brief-commun.md` puis `developpement/brief-<lot>.md` et exécute-les ». Quand une décision change, mets à jour `brief-commun.md` en même temps que la conception.

## Pistes pour plus tard

- **Compte HA pour un enfant (carte f02) :** noté le 12/12/2026, pour le jour où un enfant aura son téléphone. Le serveur gère déjà le lien, le panneau ne le propose qu'aux parents.
- **Intégration avec Capte Diem :** engagée le 22/12/2026, partie par partie (carte f01). La partie Kanban est livrée (P3-p). Côté Capte Diem viennent ensuite « Confier une idée », puis « Pour la famille » dans « Ma journée ». L'analyse, `idees/capte-diem.md`, reste en local, hors du dépôt public (décidé le 23/12/2026) : elle n'existe que dans le dossier principal, pas dans les worktrees.
