# Kanban familial

Un tableau Kanban pour toute la famille, intégré à Home Assistant.

- **Colonnes :** Idées, À faire, En cours, En attente, Fait.
- **Membres :** paramétrables, en groupes (parents, enfants).
- **Projets :** Quotidien, Maison, Vacances, École…
- **Vues :** globale, par projet, par personne ou par groupe, avec un mode enfants.

C'est une intégration maison, `kanban_familial`. Elle comprend :
- un stockage dans `.storage` ;
- une API WebSocket ;
- un panneau et une carte Lovelace en Lit ;
- des entités `todo`, `sensor` et `calendar`.

## Où en est le projet

**Phase P1, le MVP.** La conception et les maquettes sont faites (P0). Le code avance lot par lot dans `developpement/` :
- P1-a : modèle de données et stockage ;
- P1-b : droits parents/enfants et API WebSocket ;
- P1-c : le panneau « Kanban » de la barre latérale, avec les vues globale, par projet et par personne, le glisser-déposer au doigt et l'écran partagé de la tablette. Une page de démonstration le montre sans Home Assistant (voir `developpement/frontend/README.md`).

| Document | Version en ligne | Source dans ce dépôt |
|---|---|---|
| Conception (besoin, existant, architecture, modèle de données, feuille de route) | [artefact Conception](https://claude.ai/artifact/X9XaEjsCCTt4DqNCjSER6v) | [`conception/conception.html`](conception/conception.html) |
| Maquettes (8 écrans et un sommaire, dont le mode enfants et la tâche récurrente) | [canevas Maquettes](https://claude.ai/artifact/XfVZhizyq7qkLKedVaA5FJ) | [`conception/maquettes/project/`](conception/maquettes/project/) |
| Suivi du projet (Kanban des tâches) | [artefact Suivi](https://claude.ai/artifact/9MYj57GVxeUFBJScfjGQ4h) | [`kanban-suivi.html`](kanban-suivi.html) |

Les artefacts en ligne sont privés pour l'instant. Les fichiers HTML de ce dépôt en sont les sources : ouvre-les dans un navigateur pour les lire.

## Organisation du dépôt

| Dossier | Contenu |
|---|---|
| `/` | Pilotage : ce README, le `CLAUDE.md` et le Kanban de suivi |
| `conception/` | La page de conception et le canevas des maquettes |
| `developpement/` | Le code : l'intégration `custom_components/kanban_familial`, le panneau (`frontend/`), bientôt la carte, et les tests |
| `idees/` | Les pistes qui ne sont pas encore engagées |

HACS attend `custom_components/` à la racine du dépôt. Comme le code vivra dans `developpement/`, il faudra publier l'intégration en archive zip à chaque version (option `zip_release` de HACS). Cette question est à régler en phase P4.

## Feuille de route

| Phase | Contenu |
|---|---|
| P0 | Cadrage : conception, maquettes, environnement de test |
| P1 | MVP : intégration, stockage, membres, groupes, projets, tickets, panneau, droits |
| P2 | Intégration Home Assistant : entités, actions, événements, notifications |
| P3 | Confort famille : carte murale, mode enfants, boîte à idées, tâches récurrentes |
| P4 | Mise en service : tests, intégration continue, paquet HACS, installation |
