# Kanban familial pour Home Assistant

*English: see the [user guide](docs/guide/user-guide.md), the [AI assistants guide](docs/guide/assistants-en.md) and the [presentation video](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.7.0/presentation-en.mp4). The Kanban interface is in French and English.*

[![Le Kanban familial en 30 secondes : la tablette des enfants, l'étoile qui arrive, une envie choisie et le tableau de la famille](docs/media/accroche-fr.gif)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.7.0/presentation-fr.mp4)

**Vidéos** : [présentation (2 min)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.7.0/presentation-fr.mp4), [accroche (30 s)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.6.0/accroche-fr.mp4) ; in English: [presentation](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.7.0/presentation-en.mp4), [teaser](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.6.0/accroche-en.mp4).

**Pas à pas** : [les modes opératoires](docs/modes-operatoires/fr/README.md), une vidéo courte et les étapes en images pour chaque tâche ; in English: [how-to guides](docs/modes-operatoires/en/README.md).

Un tableau Kanban pour toute la famille, dans Home Assistant : les tâches du quotidien, de la maison, des vacances et de l'école, partagées entre les parents et les enfants, sur l'ordinateur, le téléphone et une tablette murale.

## Ce que fait l'intégration

- Un tableau à cinq colonnes : **Idées**, **À faire**, **En cours**, **En attente** et **Fait**.
- Des membres (parents et enfants), des groupes et des projets, que vous réglez dans le panneau.
- Des vues globale, par projet, par personne ou par groupe, et « Mes tâches » pour chacun.
- Un mode enfants avec de gros boutons et des pictos : les enfants proposent des idées, prennent les tâches de leur groupe et gagnent des étoiles.
- Une carte pour la tablette murale, des listes de tâches, des capteurs, un calendrier, des actions et des événements pour vos automatisations.
- Parler au Kanban avec un assistant d'IA (Claude, Gemini, Assist) : « Qu'est-ce que j'ai à faire aujourd'hui ? », « Ajoute une tâche pour samedi ». Éteint par défaut ; l'assistant montre un aperçu et attend votre « oui » avant tout changement. Voir le [guide des assistants](docs/guide/assistants.md) (in English: [AI assistants guide](docs/guide/assistants-en.md)).
- En français ou en anglais : le panneau, la carte et les notifications suivent la langue de Home Assistant, ou celle que vous choisissez (Paramètres › Options › Langue).

![Le tableau d'un parent, en vue globale : les cinq colonnes, les pictos et les étoiles](docs/guide/images/01-01-vue-globale.webp)

| La tablette murale, un enfant à la fois | Le téléphone d'un parent |
|---|---|
| ![La carte murale sur la tablette : les tâches de l'enfant choisi](docs/guide/images/01-02-tablette-carte.webp) | <img src="docs/guide/images/01-03-telephone-mes-taches.webp" width="260" alt="Le téléphone d'un parent : la colonne En cours, avec les onglets des colonnes"> |

Les prénoms des captures sont ceux d'une famille fictive. Les données restent dans votre Home Assistant : l'intégration ne contacte aucun service extérieur, sauf pour les notifications, envoyées par l'application Companion. Si vous branchez un assistant d'IA, c'est lui qui envoie à son fournisseur ce qu'il lit pour vous répondre ([ce qui part, ce qui ne part jamais](docs/guide/assistants.md#8-sécurité-et-vie-privée)).

## Prérequis

- **Home Assistant 2026.11** ou plus récent.
- Un compte GitHub, pour ajouter le dépôt dans le Marketplace de Home Assistant (sinon, l'installation manuelle ci-dessous).
- Les membres de la famille n'ont pas besoin d'un compte Home Assistant. Seuls les parents en ont un, en général, et la tablette murale a le sien.

## Installation par le Marketplace (conseillée)

Depuis la version 2026.11, Home Assistant intègre le **Marketplace**, anciennement HACS. Le Kanban familial n'est pas dans son catalogue : on y ajoute ce dépôt par son lien. Il faut être administrateur de Home Assistant.

[![Ouvrir votre Home Assistant et afficher ce dépôt dans le Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=JulienChafraix&repository=kanban-familial&category=integration)

Ce bouton ouvre votre Home Assistant et propose d'ajouter le dépôt : il remplace les étapes 1 et 2.

1. Ouvrez **Paramètres › Marketplace**. La première fois, acceptez l'avertissement sur les contenus de la communauté.
2. Touchez **Add from link** (« Ajouter depuis un lien »), en haut à droite. Dans **GitHub link**, collez `https://github.com/JulienChafraix/kanban-familial`, puis **Add**. Si le Marketplace demande le type (**Type**), choisissez **Integration**, puis **Add** de nouveau.
   - La première fois, le Marketplace demande une connexion à GitHub, sans laquelle il n'ajoute pas de dépôt : touchez **Continue**, ouvrez le lien, puis saisissez le code affiché. Il ne demande aucun accès à vos dépôts privés.
3. Sur la page du dépôt **Kanban familial**, touchez **Install**, vérifiez la version (la dernière), puis **Install** de nouveau.
4. Redémarrez Home Assistant. Une réparation vous le rappelle (Paramètres › Système › Réparations) et peut redémarrer pour vous.

Le Marketplace installe le fichier `kanban_familial.zip` de la version choisie. Il ne propose que les versions publiées, jamais la branche de développement.

**Mises à jour.** Une nouvelle version apparaît dans Paramètres › Mises à jour : le Marketplace vérifie le dépôt toutes les 48 heures. Lisez le [journal des versions](CHANGELOG.md), faites une sauvegarde, installez la mise à jour, puis redémarrez Home Assistant. Si le Marketplace ne voit plus GitHub, refaites la connexion : Paramètres › Appareils et services › Marketplace › ⋮ › **Reconfigure** (« Reconfigurer »).

## Installation manuelle

1. Téléchargez `kanban_familial.zip` dans la [dernière version publiée](https://github.com/JulienChafraix/kanban-familial/releases/latest).
2. Créez le dossier `config/custom_components/kanban_familial/` de votre Home Assistant.
3. Décompressez-y le zip : `manifest.json` doit se trouver directement dans ce dossier.
4. Redémarrez Home Assistant.

Ne copiez pas le dossier `custom_components/` qui est à la racine de ce dépôt : il ne contient pas l'intégration. Il sert seulement au Marketplace, et à sa validation, pour reconnaître l'intégration.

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

L'intégration ajoute sept actions :

| Action | Rôle |
|---|---|
| `kanban_familial.create_ticket` | Crée un ticket (titre et projet obligatoires) et peut renvoyer son identifiant. Une `reference` évite les doublons quand une application rejoue son appel |
| `kanban_familial.move_ticket` | Change la colonne d'un ticket (motif obligatoire pour En attente) |
| `kanban_familial.assign_ticket` | Change les responsables ou le groupe d'un ticket |
| `kanban_familial.archive_done` | Archive les tickets faits depuis un certain nombre de jours |
| `kanban_familial.appliquer_modele` | Ajoute un modèle de tâche |
| `kanban_familial.verifier_coup_de_main` | Valide un coup de main d'enfant, ou le renvoie dans À faire |
| `kanban_familial.mes_taches` | Lit les tâches ouvertes du compte qui appelle, sans rien changer |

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

Une application peut aussi appeler ces actions par l'API REST de Home Assistant : voir le [guide utilisateur](docs/guide/guide-utilisateur.md), section 8.7.

Une action lancée par une automatisation agit avec les droits d'un parent. **Attention** : n'importe quel compte, même celui de la tablette, peut lancer une automatisation (`automation.trigger`). Une automatisation du Kanban que d'autres comptes peuvent déclencher ne doit donc pas faire confiance à ses variables ni à son déclencheur.

## Sauvegarde, retour arrière et plan B

- **Sauvegarde.** Les données sont dans `config/.storage/kanban_familial` (un fichier JSON). Toute sauvegarde de Home Assistant les comprend. Faites-en une avant chaque mise à jour.
- **Revenir à une version précédente.** Lisez d'abord la rubrique « À savoir avant de mettre à jour » du [journal des versions](CHANGELOG.md) : une version ancienne ne relit pas toujours sans perte les données d'une version plus récente. Le plus sûr est de restaurer la sauvegarde faite avant la mise à jour (Paramètres › Système › Sauvegardes). Le Marketplace sait aussi installer une version précédente (page du dépôt Kanban familial › ⋮ en haut à droite › **Install another version**, « Installer une autre version », puis redémarrer), mais Home Assistant le déconseille pour revenir en arrière après une mise à jour. Avant de revenir d'une 1.9.x à une 1.8.x, décochez « Kanban familial » dans les options du serveur MCP et dans « AI tools » des agents de conversation : la 1.8.x ne déclare plus cette API, et le serveur MCP comme Assist tomberaient en erreur (« Error preparing LLM API »).
- **Plan B.** Si le Kanban familial ne vous convient pas, d'autres outils de tâches existent pour Home Assistant, par exemple [Vikunja](https://vikunja.io), qui s'installe en module complémentaire. Vos tickets restent lisibles dans les listes `todo.kanban_<projet>` tant que l'intégration est installée.

## Désinstallation

0. Si un assistant est branché (version 1.9.0 ou plus) : décochez « Kanban familial » dans les options du serveur MCP (Paramètres › Système › IA › Model Context Protocol › roue dentée) et dans « AI tools » de chaque agent de conversation. Sinon, le serveur MCP et Assist tombent en erreur (« Error preparing LLM API ») une fois le Kanban parti. Voir [Tout couper](docs/guide/assistants.md#8-sécurité-et-vie-privée).
1. Retirez les cartes du Kanban de vos tableaux de bord.
2. Paramètres › Marketplace, page du dépôt Kanban familial › ⋮ › **Uninstall** (« Désinstaller »). Si l'intégration est encore configurée, choisissez **Delete and uninstall** (« Supprimer et désinstaller ») : le Marketplace supprime l'intégration, ses appareils et ses entités, puis la désinstalle.
   - Installée à la main : Paramètres › Appareils et services › Kanban familial › ⋮ › **Supprimer**, puis effacez le dossier `config/custom_components/kanban_familial/`.
3. Redémarrez Home Assistant.

Les données restent dans `config/.storage/kanban_familial` : une nouvelle installation les retrouve. Les écrans partagés, eux, sont rangés dans les options de l'intégration et disparaissent avec elle : après une réinstallation, déclarez de nouveau la tablette ([guide utilisateur](docs/guide/guide-utilisateur.md), section 3.5). Pour effacer les données, supprimez ce fichier (par l'éditeur de fichiers, Samba ou SSH), après avoir supprimé l'intégration.

## Documentation

- [Guide utilisateur](docs/guide/guide-utilisateur.md) (en français)
- [User guide](docs/guide/user-guide.md) (in English)
- [Parler au Kanban avec un assistant](docs/guide/assistants.md) (en français) ; [Talking to the Kanban with an assistant](docs/guide/assistants-en.md) (in English)
- [Journal des versions](CHANGELOG.md)
- Pour contribuer : [le code, les tests et la publication d'une version](developpement/README.md)

## Soutenir le projet

Le Kanban familial est gratuit. S'il rend service à votre famille, vous pouvez [m'offrir un café sur Ko-fi](https://ko-fi.com/julienchafraix).

## Licence

[MIT](LICENSE). L'intégration embarque la bibliothèque Lit (licence BSD à 3 clauses), des données Unicode (licence Unicode v3) et l'icône `mdi:cog` de Material Design Icons (licence Apache 2.0) : voir les avis des tiers dans [`LICENCES-TIERS.txt`](developpement/custom_components/kanban_familial/LICENCES-TIERS.txt) et [`frontend/LICENCES-TIERS.txt`](developpement/custom_components/kanban_familial/frontend/LICENCES-TIERS.txt). Les avatars et l'icône sont des créations originales du projet : voir [`CREDITS.md`](developpement/frontend/CREDITS.md).
