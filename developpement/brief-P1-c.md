# Brief de l'orchestrateur : lot P1-c, le panneau Kanban et les vues

Lis d'abord `developpement/brief-commun.md` : ton rôle, le déroulé, la livraison et le résumé des échanges à transmettre à l'analyste y sont décrits.

- **Cartes du suivi :** d04 (panneau : colonnes, cartes, glisser-déposer) et d05 (vues globale, par projet, par personne ou groupe).
- **Dépend de :** P1-b (droits et API WebSocket) fusionné dans `main`.
- **Branche suggérée :** `p1c-panneau-vues`.

## Le lot

C'est le premier lot d'interface. Il pose la chaîne de construction du frontend et le panneau « Kanban » dans la barre latérale de HA.

### Chaîne frontend

Ce sont des propositions. L'analyste les confirme ou les ajuste en justifiant.

- **Code source :** dans `developpement/frontend/`, en TypeScript et Lit 3 (licence MIT).
- **Bundle :** un module ES unique, construit avec Rollup ou Vite dans `custom_components/kanban_familial/frontend/` et **commité**. L'intégration doit être installable telle quelle, et HACS livre ce dossier.
- **Enregistrement du panneau :**
  - avec `panel_custom`, ou l'API équivalente de la HA de référence ;
  - le titre est « Kanban », avec une icône mdi ;
  - le panneau n'est pas réservé aux admins : la tablette et les parents non admin doivent le voir.
- **Fichiers statiques :** servis par `hass.http.async_register_static_paths`, avec un paramètre de version dans l'URL pour casser le cache.
- **Tests frontend :** avec Vitest, ou `@web/test-runner`, plus ESLint.
- **CI :** un nouveau job lance `npm ci`, le lint, les tests et le build, puis vérifie que le bundle commité correspond au build. Les jobs Python restent verts.
- **Dépendances :** le moins possible. Le glisser-déposer doit marcher **au doigt** sur la tablette et le téléphone. Si une bibliothèque est utilisée (par exemple SortableJS), sa licence doit être compatible et elle doit être embarquée dans le bundle.
- **Thème :** les variables CSS du thème HA, en clair et en sombre.

### Le panneau

- **Écrans de référence :**
  - **tablette 10 pouces** en paysage (environ 1280 × 800) : les cinq colonnes visibles ;
  - **téléphone** (environ 390 × 844) : une colonne à la fois, avec onglets ou balayage, selon la maquette `Mobile`.
- **Les cartes de ticket :**
  - elles portent le titre, la pastille du projet, les avatars des assignés ou le groupe, l'échéance (en retard bien visible), la priorité et le motif d'attente ;
  - un clic ouvre un **aperçu en lecture**. La fiche d'édition complète est le lot P1-d.
- **Les déplacements :**
  - le glisser-déposer change le statut et l'ordre. Passer en « En attente » demande le motif dans un petit dialogue, et la date de relance est facultative ;
  - « C'est moi » sur un ticket de groupe ;
  - tout passe par l'API WebSocket de P1-b. L'interface se met à jour par l'abonnement temps réel, sans rechargement ;
  - un refus du serveur (droits, conflit de version) s'affiche clairement et remet la carte à sa place.
- **Les droits côté interface :** le panneau masque ou désactive ce qui n'est pas permis, d'après le rôle renvoyé par l'API. Le serveur reste juge.
- **Écran partagé (la tablette) :**
  - un sélecteur « Qui es-tu ? » avec les avatars des enfants fixe l'enfant au nom duquel on agit (`au_nom_de` de P1-b) ;
  - au bout d'un délai d'inactivité, on revient à « personne » ;
  - ici, c'est seulement fonctionnel. L'habillage enfants est le lot P3-b.
- **La reconnexion :** après une sortie de veille ou une coupure réseau, le panneau se réabonne et affiche l'instantané à jour. Un indicateur discret signale une connexion perdue.

### Les vues

- **Vue globale :** tous les projets, avec des couloirs par projet en option.
- **Vue par projet :** un projet, son avancement, avec des couloirs par personne.
- **Vue par personne ou par groupe :** un couloir par personne, plus les tickets du groupe à prendre.
- **Au démarrage :** « Mes tâches » pour un parent lié. Pour la tablette, la vue du groupe Enfants.
- **Vues enregistrées :** filtres (projets, membres, groupe) et regroupement (aucun, projet, personne), épinglables. Si le modèle de P1-a ne les stocke pas encore, l'analyste choisit entre le serveur et `localStorage` et justifie son choix.
- **Archivés :** les tickets faits depuis plus de 14 jours ne s'affichent plus. L'historique complet viendra plus tard.

### Maquettes de référence

`conception/maquettes/project/` :
- `VueGlobale.dc.html`, `VueProjet.dc.html`, `VuePersonne.dc.html` ;
- `Mobile.dc.html` ;
- `Main.dc.html`, qui sert de sommaire.

Suis leur disposition et leurs libellés. Les maquettes utilisent des prénoms d'exemple.

### Tests

- Des tests unitaires des composants : rendu d'une colonne, d'une carte, d'une carte en retard, d'une carte en attente avec son motif.
- La logique de glisser-déposer, y compris l'annulation en cas de refus.
- Le filtrage des vues, le sélecteur de la tablette et la reconnexion, avec un faux client WebSocket.
- Côté Python : l'enregistrement du panneau et le service des fichiers statiques.
- Des captures d'écran sur tablette et sur téléphone, à joindre à la PR. Si un HA réel manque pour les faire, prends-les sur une page de démonstration du bundle avec des données d'exemple.

### Hors lot

- La fiche d'édition et l'écran Paramètres (P1-d).
- Les entités (P2).
- Le mode enfants, les avatars kawaii et les étoiles (P3-b).
- La carte Lovelace (P3-c).

## Questions bloquantes

Aucune. Si la question du picto par ticket est tranchée et que le champ existe, affiche-le sur la carte. Sinon, ignore-le.
