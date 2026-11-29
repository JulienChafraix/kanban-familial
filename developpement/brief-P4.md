# Brief de l'orchestrateur : lot P4, la mise en service

Lis d'abord `developpement/brief-commun.md`.

- **Cartes du suivi :**
  - d15 : tests et intégration continue ;
  - d16 : paquet HACS et README en français ;
  - d17 : mise en service sur le Home Assistant de la maison. C'est une carte **de l'utilisateur**, que ce lot prépare ;
  - d20 : guide utilisateur en français et en anglais, pour toute personne qui installe l'intégration.
- **Dépend de :** P3-c fusionné dans `main`.
- **Branche suggérée :** `p4-mise-en-service`.

## Questions bloquantes : à vérifier avant l'analyse

1. **La version de Home Assistant :** tranché. Le cœur de la maison est en **2026.11**. C'est la version minimale à déclarer (`homeassistant` dans `hacs.json`) et la référence de la CI. Si l'utilisateur a mis HA à jour depuis, demande-lui la nouvelle version.
2. **La licence :** tranché, ce sera **MIT**. Le titulaire est l'utilisateur. Demande-lui sous quel nom il veut apparaître, ou mets le nom de son compte GitHub.
3. **Le passage du dépôt en public** est décidé (28/11/2026), mais **c'est l'utilisateur qui change la visibilité**. Tu prépares tout, tu vérifies et tu lui demandes. Tu ne le fais jamais toi-même.
4. **La première release** (tag et publication) se fait aussi avec son accord explicite. Tu peux préparer le workflow et tester sur une branche, mais tu ne publies pas.

## Le lot

### Tests et CI (d15)

- **Faire le point sur la couverture** des lots P1 à P3 : combler les trous importants et ajouter un rapport de couverture à la CI.
- **Tests de bout en bout :** une vraie instance HA en conteneur dans GitHub Actions, avec l'intégration montée et Playwright qui pilote le panneau. Le parcours couvre :
  - l'ajout de l'intégration ;
  - la création d'un membre et d'un projet ;
  - la création d'un ticket et son déplacement ;
  - l'écran partagé au nom d'un enfant ;
  - le refus d'une action interdite.
- Les données de test utilisent les prénoms d'exemple.
- **Si c'est trop lourd pour la CI**, l'analyste propose un job déclenché à la main (`workflow_dispatch`) plutôt qu'à chaque PR.
- **La HA de référence** est la version décidée par l'utilisateur, et un job suit la HA du moment, en informatif.

### Paquet HACS (d16)

- **Les fichiers :** `hacs.json` à la racine, avec `zip_release: true`, `filename` et la version minimale de HA. `manifest.json` est complet : version, `documentation`, `issue_tracker`, `codeowners`, `iot_class`, `integration_type`.
- **Le workflow de release :** déclenché par un tag `vX.Y.Z`. Il construit le frontend, vérifie, puis zippe `custom_components/kanban_familial/` depuis `developpement/` et attache le zip à la release GitHub.
  - Il est testé à blanc sur une branche, sans publier.
  - Les notes de version sont en français.
- **Le README à la racine :** une partie pour l'utilisateur, en français. Elle couvre :
  - ce que fait l'intégration, avec des captures d'écran sans prénoms réels ;
  - l'installation par HACS comme dépôt personnalisé, ou manuelle ;
  - la configuration (membres, écrans partagés, options) ;
  - la carte murale ;
  - les actions et événements, avec l'exemple du linge ;
  - le plan B, la sauvegarde, la désinstallation.
  - La partie développeur actuelle passe dans `developpement/README.md`.
- **La licence :** ajoute un fichier `LICENSE` (MIT, décidé le 28/11/2026). L'analyste vérifie que les dépendances embarquées et les avatars sont compatibles et que leurs crédits sont repris.

### Guide utilisateur en français et en anglais (d20, demandé le 29/11/2026)

Le guide n'est pas pour la famille : il est pour **toute personne qui veut installer et utiliser l'intégration chez elle**. Il ne parle donc pas de notre maison et ne donne aucun vrai prénom.

- **Deux versions de même contenu :** `docs/guide/guide-utilisateur.md` en français et `docs/guide/user-guide.md` en anglais, avec un lien de l'une à l'autre. Le README à la racine renvoie vers les deux.
- **Les captures :** pars de celles prises pendant les vérifications des lots (`developpement/frontend/captures/<lot>/`). Reprends celles que l'interface finale a rendues obsolètes, sur le jeu de démonstration avec les prénoms d'exemple. Range les images dans `docs/guide/images/`, en taille raisonnable (PNG compressé ou WebP).
  - Vérifie chaque image : aucun vrai prénom, aucun nom d'hôte ni adresse.
  - Si l'interface n'existe qu'en français, le guide anglais garde les captures françaises et traduit les libellés à l'écran entre parenthèses. Signale-le dans ton compte rendu.
- **Le parcours :**
  1. Ce que fait l'intégration, en une page.
  2. L'installation (HACS ou manuelle).
  3. La première configuration : membres, groupes, projets, lien vers les comptes et les `person`, écran partagé.
  4. Le quotidien : les vues, la fiche ticket, le glisser-déposer, « C'est moi », En attente.
  5. Les enfants : le mode enfants, la tablette et « Qui es-tu ? », les idées, les tâches obligatoires et les coups de main, les étoiles et les envies.
  6. Les tâches récurrentes.
  7. La carte murale.
  8. Home Assistant : les entités, les actions, les événements et les notifications, avec l'exemple du linge.
  9. Les droits en un tableau, puis une FAQ et le dépannage.
- **Le ton :** simple, phrases courtes, une capture par étape importante. Les schémas de la conception (`conception/conception.html`) peuvent être repris.

### Préparer le passage en public

- **Auditer l'historique git complet** (toutes les branches poussées, tous les fichiers, y compris les captures d'écran) : pas de vrai prénom, d'adresse, de jeton, d'e-mail personnel ni de nom d'hôte interne.
- Signaler les identités git des commits. L'utilisateur décide s'il garde ses adresses e-mail visibles.
- Si quelque chose est trouvé, proposer la correction, par exemple une réécriture d'historique. **N'agis pas sans accord**, car c'est irréversible pour un dépôt partagé.
- Rendre un rapport d'audit à l'utilisateur et lui demander de passer le dépôt en public.

### Préparer la mise en service (d17, faite par l'utilisateur)

Écris `developpement/mise-en-service.md`, un guide pas à pas pour l'utilisateur :

1. Faire une sauvegarde complète de Home Assistant (carte l05).
2. Si possible, essayer d'abord sur une instance de test (carte l06).
3. Installer par HACS comme dépôt personnalisé et redémarrer.
4. Ajouter l'intégration.
5. Saisir les membres, ici avec leurs vrais prénoms, dans HA seulement.
6. Lier les parents à leur compte et à leur `person`.
7. Déclarer le compte tablette comme écran partagé.
8. Créer les projets.
9. Régler la tablette en mode kiosque : tableau de bord avec la carte, écran toujours allumé.
10. Vérifier les notifications sur les téléphones.
11. Que faire en cas de problème, et comment revenir en arrière.

### Tests

- La CI complète au vert, bout en bout compris (ou le job manuel documenté).
- Le workflow de release testé à blanc.
- `hacs.json` et le manifeste validés (hassfest, et l'action HACS de validation si elle est disponible).

## Ce que tu rends en plus

- le rapport d'audit de l'historique, avec une demande claire à l'utilisateur pour le passage en public ;
- le guide utilisateur en français et en anglais, avec la liste des captures reprises ;
- la liste de ce que l'utilisateur doit faire lui-même, dans l'ordre : nom du titulaire de la licence, dépôt à passer en public, première release à autoriser, guide de mise en service à suivre.
