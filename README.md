# Kanban familial pour Home Assistant

*English: see the [user guide](docs/guide/user-guide.md). The Kanban interface is in French and English.*

Un tableau Kanban pour toute la famille, dans Home Assistant : les tâches du quotidien, de la maison, des vacances et de l'école, partagées entre les parents et les enfants, sur l'ordinateur, le téléphone et une tablette murale.

## Ce que fait l'intégration

- Un tableau à cinq colonnes : **Idées**, **À faire**, **En cours**, **En attente** et **Fait**.
- Des membres (parents et enfants), des groupes et des projets, que vous réglez dans le panneau.
- Des vues globale, par projet, par personne ou par groupe, et « Mes tâches » pour chacun.
- Un mode enfants avec de gros boutons et des pictos : les enfants proposent des idées, prennent les tâches de leur groupe et gagnent des étoiles.
- Une carte pour la tablette murale, des listes de tâches, des capteurs, un calendrier, des actions et des événements pour vos automatisations.
- En français ou en anglais : le panneau, la carte et les notifications suivent la langue de Home Assistant, ou celle que vous choisissez (Paramètres › Options › Langue).

![Le tableau d'un parent, en vue globale : les cinq colonnes, les pictos et les étoiles](docs/guide/images/01-01-vue-globale.webp)

| La tablette murale, un enfant à la fois | Le téléphone d'un parent |
|---|---|
| ![La carte murale sur la tablette : les tâches de l'enfant choisi](docs/guide/images/01-02-tablette-carte.webp) | <img src="docs/guide/images/01-03-telephone-mes-taches.webp" width="260" alt="Le téléphone d'un parent : la colonne En cours, avec les onglets des colonnes"> |

Les prénoms des captures sont ceux d'une famille fictive. Les données restent dans votre Home Assistant : l'intégration ne contacte aucun service extérieur, sauf pour les notifications, envoyées par l'application Companion.

## Prérequis

- **Home Assistant 2026.11** ou plus récent.
- [HACS](https://hacs.xyz) pour l'installation conseillée (sinon, l'installation manuelle ci-dessous).
- Les membres de la famille n'ont pas besoin d'un compte Home Assistant. Seuls les parents en ont un, en général, et la tablette murale a le sien.

## Installation par HACS (conseillée)

1. Ouvrez **HACS**, puis le menu **⋮** en haut à droite, puis **Dépôts personnalisés**.
2. Collez l'adresse du dépôt : `https://github.com/JulienChafraix/kanban-familial`. Choisissez le type **Intégration**, puis **Ajouter**.
3. Cherchez **Kanban familial** dans HACS, ouvrez-le, puis **Télécharger**. Choisissez la dernière version.
4. Redémarrez Home Assistant.

HACS installe le fichier `kanban_familial.zip` de la version choisie. Il ne propose que les versions publiées, jamais la branche de développement.

## Installation manuelle

1. Téléchargez `kanban_familial.zip` dans la [dernière version publiée](https://github.com/JulienChafraix/kanban-familial/releases/latest).
2. Créez le dossier `config/custom_components/kanban_familial/` de votre Home Assistant.
3. Décompressez-y le zip : `manifest.json` doit se trouver directement dans ce dossier.
4. Redémarrez Home Assistant.

Ne copiez pas le dossier `custom_components/` qui est à la racine de ce dépôt : il ne sert qu'à HACS et ne contient pas l'intégration.

## Configuration

1. **Ajoutez l'intégration** : Paramètres › Appareils et services › **Ajouter une intégration** › « Kanban familial ». Une seule instance est possible. Le panneau **Kanban** apparaît dans la barre latérale.
2. **Ouvrez les Paramètres du panneau** (le bouton ⚙, à côté de « + Nouveau ticket ») :
   - ajoutez les membres : prénom, rôle (parent ou enfant), couleur, avatar ;
   - liez chaque parent à son compte Home Assistant et à sa personne (`person`) ;
   - créez ou renommez les projets (Quotidien, Maison, Vacances et École existent déjà), avec leur icône, leur couleur et leur nature par défaut (tâche obligatoire ou coup de main) ;
   - ajustez les groupes : Parents, Enfants et Tout le monde se remplissent seuls, et vous pouvez en créer d'autres.
3. **Déclarez la tablette murale comme écran partagé** : créez-lui un compte Home Assistant non administrateur, puis cochez-le dans les Paramètres du panneau (carte « Écrans partagés »). On peut aussi le faire dans Paramètres › Appareils et services › Kanban familial › **Configurer**. Sur cet écran, chacun touche son avatar avant d'agir.
4. **Réglez les options** dans les Paramètres du panneau :
   - la limite d'en-cours des enfants (3 par défaut) ;
   - la création directe de tickets par les enfants (désactivée par défaut : ils proposent des idées) ;
   - la boîte à idées ;
   - les étoiles et le prix d'une envie (5 étoiles par défaut) ;
   - le nombre de jours avant l'archivage des tickets faits (14 par défaut) ;
   - les notifications aux parents.

Le détail de chaque écran est dans le [guide utilisateur](docs/guide/guide-utilisateur.md).

## La carte murale

L'intégration charge elle-même la carte `custom:kanban-familial-card` : vous n'avez aucune ressource à déclarer. Ajoutez-la à un tableau de bord par le sélecteur de cartes (« Kanban familial »), puis réglez-la dans l'éditeur visuel, ou en YAML :

```yaml
# Tablette murale (compte de l'écran partagé) : le tableau des enfants,
# un enfant à la fois, retour à « Qui es-tu ? » après 2 minutes sans contact.
type: custom:kanban-familial-card
titre: Nos tâches
vue: depart
mode_enfants: auto
disposition_enfants: un_enfant
retour_auto: 2
grid_options:
  columns: 12
  rows: 11
```

Les tableaux de bord en vue « sections » sont conseillés. Toutes les options de la carte sont décrites dans le guide, section 7.

## Actions et événements

L'intégration ajoute quatre actions :

| Action | Rôle |
|---|---|
| `kanban_familial.create_ticket` | Crée un ticket (titre et projet obligatoires) et peut renvoyer son identifiant |
| `kanban_familial.move_ticket` | Change la colonne d'un ticket (motif obligatoire pour En attente) |
| `kanban_familial.assign_ticket` | Change les responsables ou le groupe d'un ticket |
| `kanban_familial.archive_done` | Archive les tickets faits depuis un certain nombre de jours |

Et cinq événements : `kanban_familial_ticket_created`, `_moved`, `_assigned`, `_archived` et `_reminder`. Ils portent l'identifiant du ticket, son titre, son projet, son statut, ses responsables, son groupe et l'auteur du geste.

Projets, membres et groupes se désignent par leur identifiant ou par leur nom (`quotidien`, `enfants`). Par exemple, quand le lave-linge a fini, un ticket pour les enfants :

```yaml
automation:
  - alias: "Kanban – étendre le linge"
    triggers:
      - trigger: state
        entity_id: sensor.lave_linge_etat
        to: "termine"
    actions:
      - action: kanban_familial.create_ticket
        data:
          titre: "Étendre le linge"
          projet: quotidien
          groupe: enfants
          echeance: "{{ now().date() }}"
```

Une action lancée par une automatisation agit avec les droits d'un parent. **Attention** : n'importe quel compte, même celui de la tablette, peut lancer une automatisation (`automation.trigger`). Une automatisation du Kanban que d'autres comptes peuvent déclencher ne doit donc pas faire confiance à ses variables ni à son déclencheur.

## Sauvegarde, retour arrière et plan B

- **Sauvegarde.** Les données sont dans `config/.storage/kanban_familial` (un fichier JSON). Toute sauvegarde de Home Assistant les comprend. Faites-en une avant chaque mise à jour.
- **Revenir à une version précédente.** Lisez d'abord la rubrique « À savoir avant de mettre à jour » du [journal des versions](CHANGELOG.md) : une version ancienne ne relit pas toujours sans perte les données d'une version plus récente. Puis HACS › Kanban familial › ⋮ › **Retélécharger**, choisissez la version, et redémarrez. Si rien ne va, restaurez votre sauvegarde (Paramètres › Système › Sauvegardes).
- **Plan B.** Si le Kanban familial ne vous convient pas, d'autres outils de tâches existent pour Home Assistant, par exemple [Vikunja](https://vikunja.io), qui s'installe en module complémentaire. Vos tickets restent lisibles dans les listes `todo.kanban_<projet>` tant que l'intégration est installée.

## Désinstallation

1. Paramètres › Appareils et services › Kanban familial › ⋮ › **Supprimer**.
2. Retirez les cartes du Kanban de vos tableaux de bord.
3. Dans HACS : Kanban familial › ⋮ › **Supprimer** (ou effacez le dossier `config/custom_components/kanban_familial/`).
4. Redémarrez Home Assistant.

Les données restent dans `config/.storage/kanban_familial` : une nouvelle installation les retrouve. Les écrans partagés, eux, sont rangés dans les options de l'intégration et disparaissent avec elle : après une réinstallation, déclarez de nouveau la tablette ([guide utilisateur](docs/guide/guide-utilisateur.md), section 3.5). Pour effacer les données, supprimez ce fichier (par l'éditeur de fichiers, Samba ou SSH), après avoir supprimé l'intégration.

## Documentation

- [Guide utilisateur](docs/guide/guide-utilisateur.md) (en français)
- [User guide](docs/guide/user-guide.md) (in English)
- [Journal des versions](CHANGELOG.md)
- Pour contribuer : [le code, les tests et la publication d'une version](developpement/README.md)

## Soutenir le projet

Le Kanban familial est gratuit. S'il rend service à votre famille, vous pouvez [m'offrir un café sur Ko-fi](https://ko-fi.com/julienchafraix).

## Licence

[MIT](LICENSE). L'intégration embarque la bibliothèque Lit (licence BSD à 3 clauses) et des données Unicode (licence Unicode v3) : voir les avis des tiers dans [`LICENCES-TIERS.txt`](developpement/custom_components/kanban_familial/LICENCES-TIERS.txt) et [`frontend/LICENCES-TIERS.txt`](developpement/custom_components/kanban_familial/frontend/LICENCES-TIERS.txt). Les avatars et l'icône sont des créations originales du projet : voir [`CREDITS.md`](developpement/frontend/CREDITS.md).
