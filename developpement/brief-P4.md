# Brief de l'orchestrateur : lot P4, la mise en service

Lis d'abord `developpement/brief-commun.md`.

- **Cartes du suivi :**
  - d15 : tests et intégration continue ;
  - d16 : paquet HACS et README en français ;
  - d17 : mise en service sur le Home Assistant de la maison. C'est une carte **de l'utilisateur**, que ce lot prépare.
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
- la liste de ce que l'utilisateur doit faire lui-même, dans l'ordre : nom du titulaire de la licence, dépôt à passer en public, première release à autoriser, guide de mise en service à suivre.
