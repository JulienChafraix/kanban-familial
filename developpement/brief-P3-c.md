# Brief de l'orchestrateur : lot P3-c, la carte Lovelace pour la tablette murale

Lis d'abord `developpement/brief-commun.md`.

- **Carte du suivi :** d11 (carte Lovelace pour tablette murale).
- **Dépend de :** P3-b fusionné dans `main`.
- **Branche suggérée :** `p3c-carte-murale`.

## Le lot

La tablette murale de 10 pouces est allumée en permanence. L'utilisateur veut pouvoir afficher le Kanban **dans un tableau de bord HA**, à côté d'autres cartes : météo, agenda, etc. C'est le rôle de la carte `custom:kanban-familial-card`. Le panneau reste l'outil complet.

### La carte

- **Le code :** elle réutilise les composants du panneau (colonnes, cartes de ticket, mode enfants, sélecteur « Qui es-tu ? »), sans les dupliquer. Elle est construite dans le même bundle ou dans un bundle frère, comme l'analyste le juge préférable.
- **Le chargement automatique :** l'intégration enregistre le module avec `frontend.add_extra_js_url`, ou l'équivalent dans la HA de référence. Il n'y a pas de ressource Lovelace à ajouter à la main.
- **Les options :**
  - la vue : globale, projet, personne ou groupe, ou une vue enregistrée ;
  - les filtres ;
  - les colonnes affichées, par exemple sans Idées ou sans En attente ;
  - le mode enfants : auto, oui ou non ;
  - la taille : compacte ou confortable.
- **Un éditeur visuel** (`getConfigElement`) en français, et une configuration par défaut raisonnable (`getStubConfig`).
- **Les gestes :** glisser-déposer au doigt et « C'est moi », avec les mêmes droits que le panneau. Toucher une carte ouvre l'aperçu, et un lien mène vers le panneau pour l'édition complète (parents).
- **La taille :** la carte s'adapte à la grille des tableaux de bord récents (sections) et donne une taille conseillée (`getGridOptions` ou équivalent).

### Spécificités de la tablette allumée en permanence

- **La reconnexion** silencieuse après veille ou coupure, déjà gérée en P1-c. Elle est vérifiée ici dans le contexte d'une carte.
- **Le retour automatique** à la vue de départ et à « personne » après un délai d'inactivité, réglable.
- **La performance :** pas de minuterie gourmande. Les animations s'arrêtent quand la carte n'est pas visible. La mémoire doit rester stable sur des jours : l'analyste propose un test de non-fuite simple.
- **Le mode nuit est hors lot :** la gestion de l'écran relève de la tablette ou de HA. On peut documenter une piste dans le compte rendu.

### Tests

- Le rendu avec chaque option, l'éditeur visuel, la configuration par défaut.
- Les gestes et les droits dans la carte, en écran partagé.
- Le retour automatique après inactivité, avec une horloge simulée.
- La reconnexion.
- Des captures d'écran d'un tableau de bord type sur 1280 × 800, la carte à côté d'autres cartes, à joindre à la PR.
- Dans `developpement/README.md`, un exemple de configuration YAML de la carte. Pas de prénoms réels.

### Hors lot

- Le paquet HACS et le guide d'installation (P4).

## Questions bloquantes

Aucune.
