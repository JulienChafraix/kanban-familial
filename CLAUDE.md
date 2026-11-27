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
| Dépôt GitHub (privé) | https://github.com/JulienChafraix/kanban-familial | tout ce dossier |
| Suivi du projet (Kanban, base `cards`) | https://claude.ai/artifact/9MYj57GVxeUFBJScfjGQ4h | `kanban-suivi.html` |
| Conception | https://claude.ai/artifact/X9XaEjsCCTt4DqNCjSER6v | `conception/conception.html` |
| Maquettes (canevas, 8 écrans et un sommaire) | https://claude.ai/artifact/XfVZhizyq7qkLKedVaA5FJ | `conception/maquettes/project/` |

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

- **Phase P0 (cadrage).** La conception v2 et les maquettes sont publiées. Les maquettes comprennent le mode enfants et la tâche récurrente.
- **Décidé le 27/11/2026 :** l'option D, une intégration maison `kanban_familial`.
  - Données dans `.storage`, API WebSocket, panneau Lit et carte Lovelace.
  - Entités exposées : `todo.kanban_*`, des capteurs par membre et un calendrier des échéances.
  - Vikunja (add-on) reste le plan B.
- **Dépôt GitHub privé :** https://github.com/JulienChafraix/kanban-familial. Il contient tout ce dossier. Les fichiers HTML sont les sources des artefacts : après chaque publication d'un artefact, committer sa source.
- **Questions ouvertes :** voir la section 11 de la conception.

## Pistes pour plus tard

- **Intégration avec Capte Diem :** notée le 27/11/2026, avec un périmètre à définir. Elle est dans la colonne Idées du suivi (carte f01). À reproposer après la mise en service, pas avant.
