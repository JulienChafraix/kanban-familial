# Guide utilisateur du Kanban familial

[English version](user-guide.md)

En vidéo : [la présentation (2 min)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.7.0/presentation-fr.mp4).

Pas à pas : [les modes opératoires](../modes-operatoires/fr/README.md), une courte vidéo et les étapes en images pour chaque tâche.

Avec un assistant d'IA (Claude, Gemini, Assist) : [le guide de branchement](assistants.md).

Ce guide est pour toute personne qui installe le Kanban familial dans son Home Assistant et s'en sert en famille. Il suit le chemin d'une installation : ce que fait l'intégration, l'installation, la première configuration, puis la vie de tous les jours.

**Sommaire**

1. [Ce que fait l'intégration](#1-ce-que-fait-lintégration)
2. [L'installation](#2-linstallation)
3. [La première configuration](#3-la-première-configuration)
4. [Le quotidien](#4-le-quotidien)
5. [Les enfants](#5-les-enfants)
6. [Les tâches récurrentes](#6-les-tâches-récurrentes)
7. [La carte murale](#7-la-carte-murale)
8. [Home Assistant](#8-home-assistant)
9. [Les droits, la FAQ et le dépannage](#9-les-droits-la-faq-et-le-dépannage)
10. [Parler au Kanban avec un assistant](#10-parler-au-kanban-avec-un-assistant)

## 1. Ce que fait l'intégration

Le Kanban familial est un tableau de tâches pour toute la famille, dans Home Assistant.

- **Un tableau à cinq colonnes** : Idées, À faire, En cours, En attente et Fait. Chaque tâche est un ticket, qu'on fait glisser d'une colonne à l'autre.
- **Des membres, des groupes et des projets.** Les membres sont les parents et les enfants. Les groupes (Parents, Enfants, Tout le monde…) permettent de confier un ticket à plusieurs personnes : le premier qui le prend s'en occupe. Les projets rangent les tickets : Quotidien, Maison, Vacances, École, et ceux que vous créez.
- **Des vues** : tout le tableau, un projet, une personne ou un groupe. Chacun a aussi « Mes tâches ».
- **Un mode enfants**, avec de gros boutons, des pictos et des avatars. Les enfants proposent des idées et gagnent des étoiles avec les coups de main.
- **Une tablette murale et des téléphones.** La tablette sert d'écran partagé : chaque enfant touche son avatar avant d'agir. Les parents suivent tout sur leur téléphone.
- **Ce que voit Home Assistant** : une liste de tâches par projet, des capteurs par membre, un calendrier des échéances, des actions et des événements pour vos automatisations.

![Le tableau d'un parent, en vue globale : cinq colonnes, des tickets avec leurs pictos, leurs responsables et leurs échéances](images/01-01-vue-globale.webp)

![La carte murale sur la tablette : une enfant a touché son avatar et voit ses tâches](images/01-02-tablette-carte.webp)

<img src="images/01-03-telephone-mes-taches.webp" width="390" alt="Le téléphone d'un parent : la colonne En cours, avec les onglets des colonnes">

> **Ce qu'il faut savoir**
>
> - L'interface du Kanban (le panneau, la carte et les notifications) est **en français ou en anglais** (Paramètres › Options › Langue, section 3.6).
> - Les données restent **dans votre Home Assistant**. L'intégration ne contacte aucun service extérieur, sauf pour les notifications, envoyées par l'application Companion.
> - Les prénoms de ce guide (Claire, Marc, Léa, Tom, Inès) sont ceux d'une **famille fictive**.

## 2. L'installation

Pas à pas : [Premier réglage](../modes-operatoires/fr/parents-01-premier-reglage.md).

### Ce qu'il faut

- Home Assistant **2026.11** ou plus récent.
- Un compte GitHub, pour l'installation conseillée par le Marketplace de Home Assistant.
- Les enfants n'ont pas besoin d'un compte Home Assistant. Les parents en ont un, en général. La tablette murale aura le sien.

### Installer par le Marketplace

Depuis la version 2026.11, Home Assistant intègre le **Marketplace**, anciennement HACS. Le Kanban familial n'est pas dans son catalogue : on y ajoute son dépôt par un lien. Il faut être administrateur.

[![Ouvrir votre Home Assistant et afficher ce dépôt dans le Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=JulienChafraix&repository=kanban-familial&category=integration)

Ce bouton ouvre votre Home Assistant et propose d'ajouter le dépôt : il remplace les étapes 1 et 2.

1. Ouvrez **Paramètres › Marketplace**. La première fois, acceptez l'avertissement sur les contenus de la communauté.
2. Touchez **Add from link** (« Ajouter depuis un lien »), en haut à droite. Dans **GitHub link**, collez `https://github.com/JulienChafraix/kanban-familial`. Validez avec **Add**. Si le Marketplace demande le type (**Type**), choisissez **Integration**, puis **Add** de nouveau.
3. La première fois, le Marketplace demande une connexion à GitHub : sans elle, il n'ajoute pas de dépôt. Touchez **Continue**, ouvrez le lien, puis saisissez le code affiché. Il ne demande aucun accès à vos dépôts privés.
4. Sur la page du dépôt **Kanban familial**, touchez **Install**. Vérifiez la version, puis **Install** de nouveau. Le Marketplace ne propose que les versions publiées.
5. Redémarrez Home Assistant. Une réparation vous le rappelle (Paramètres › Système › Réparations) et peut redémarrer pour vous.

Les mises à jour arrivent ensuite dans Paramètres › Mises à jour (section 9.3).

### Installer à la main

1. Téléchargez `kanban_familial.zip` dans la [dernière version publiée](https://github.com/JulienChafraix/kanban-familial/releases/latest).
2. Créez le dossier `config/custom_components/kanban_familial/`.
3. Décompressez le zip dans ce dossier. Le fichier `manifest.json` doit être directement dedans.
4. Redémarrez Home Assistant.

Ne copiez pas le dossier `custom_components/` de la racine du dépôt : il ne contient pas l'intégration, il sert seulement au Marketplace.

### Ajouter l'intégration

1. Ouvrez Paramètres › Appareils et services.
2. Touchez **Ajouter une intégration**.
3. Cherchez « Kanban », puis choisissez **Kanban familial**.
4. Validez. Le panneau **Kanban** apparaît dans la barre latérale.

![La recherche « Kanban » dans « Ajouter une intégration » : Kanban familial, avec son icône](images/02-01-ajouter-integration.webp)

On ne peut ajouter l'intégration qu'une fois. Un second ajout affiche « Le Kanban familial est déjà configuré ».

## 3. La première configuration

Pas à pas : [Premier réglage](../modes-operatoires/fr/parents-01-premier-reglage.md).

Tout se règle dans les **Paramètres** du panneau : ouvrez le Kanban, puis le bouton ⚙ (**Paramètres**), à côté de **+ Nouveau ticket**. Seuls les parents les voient. Chaque bloc se réduit ou s'ouvre en touchant son titre ; **Tout réduire** et **Tout ouvrir** agissent sur tous. Sur un téléphone, ils sont réduits au départ.

![Les Paramètres du Kanban : les tâches récurrentes, puis les membres](images/03-01-parametres.webp)

### 3.1 Les rôles

- **Parent** : gère tout. Il crée, modifie, valide et règle.
- **Enfant** : propose des idées, prend les tâches de ses groupes et déplace ses tickets.
- **Écran partagé** : la tablette murale. Elle a les droits d'un enfant et agit au nom de l'enfant qui a touché son avatar.
- **Lecteur** : un compte Home Assistant non administrateur qui n'est lié à aucun membre, ou un compte lié à un membre archivé. Il voit le tableau sans rien changer.

### 3.2 Les membres

1. Dans la carte **Membres**, touchez **+ Ajouter un membre**.
2. Écrivez le prénom.
3. Choisissez le rôle : **Parent** ou **Enfant**.
4. Choisissez une couleur et un avatar. Les avatars kawaii plaisent aux enfants qui ne lisent pas encore.
5. Pour un parent, choisissez son **Compte Home Assistant** et sa **Personne Home Assistant** (`person.…`). Le compte donne ses droits au parent. La personne sert aux notifications sur son téléphone.
6. Touchez **Enregistrer**.

![Le formulaire d'un membre : prénom, rôle, couleur, avatars kawaii, compte et personne](images/03-02-membre.webp)

Les enfants n'ont pas de compte : ils utilisent la tablette.

Un membre qui a déjà des tickets ne se supprime pas. Archivez-le : il disparaît des choix, et son historique reste.

### 3.3 Les groupes

- **Parents**, **Enfants** et **Tout le monde** existent déjà. Ils se remplissent seuls, selon le rôle de chacun.
- **+ Créer un groupe** ajoute un groupe libre, par exemple « Les grands ».
- Un ticket confié à un groupe est « à prendre » : le premier qui touche **Je m'en occupe** (ou **C'est moi !** sur la tablette) en devient responsable (section 4.4).

### 3.4 Les projets

1. Dans la carte **Projets**, touchez **+ Nouveau projet**, ou un projet existant pour le modifier.
2. Donnez un nom, une icône (**Chercher une icône**) et une couleur.
3. Choisissez la nature par défaut des tâches : **Obligatoire** (devoirs, instrument) ou **Coup de main** (aider la maison). Seuls les coups de main rapportent des étoiles.

![Le formulaire d'un projet : nom, icône, couleur et nature par défaut](images/03-03-projet.webp)

Chaque projet a sa liste dans Home Assistant : `todo.kanban_<projet>` (section 8).

### 3.5 L'écran partagé (la tablette murale)

Pas à pas : [Préparer la tablette des enfants](../modes-operatoires/fr/parents-05-tablette.md).

1. Créez un compte Home Assistant pour la tablette : Paramètres › Personnes › **Ajouter une personne**, avec la connexion autorisée. Ce compte ne doit **pas** être administrateur. Limitez sa connexion au réseau local : c'est plus sûr.
2. Dans les Paramètres du Kanban, carte **Écrans partagés** : cochez ce compte, puis **Confirmer**.

Sur la capture, le compte déclaré s'appelle « Invité » : c'est un exemple, cochez le compte de votre tablette.

![La confirmation, pour un compte d'exemple nommé « Invité » : « Déclarer Invité écran partagé ? Il aura les droits d'un enfant »](images/03-04-ecran-partage.webp)

Un administrateur peut faire la même chose dans Paramètres › Appareils et services › Kanban familial › **Configurer**.

![Le réglage « Écrans partagés » dans les options de l'intégration](images/03-05-options-integration.webp)

### 3.6 Les options

[![Vidéo (21 s) : français ou anglais](../media/clips/langue-fr.webp)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.6.0/clip-langue-fr.mp4)

Pas à pas : [Changer la langue](../modes-operatoires/fr/parents-09-langue.md).

Dans la carte **Options** des Paramètres :

| Option | Par défaut | Effet |
|---|---|---|
| Langue | Comme Home Assistant | La langue du Kanban pour toute la famille (voir ci-dessous) |
| Limite d'en-cours des enfants | 3 par enfant | Un enfant ne peut pas avoir plus de tickets En cours. Un parent peut la dépasser pour lui |
| Les enfants créent des tickets directement | non | Sinon, leurs ajouts arrivent dans Idées |
| Boîte à idées | oui | Tout le monde propose, un parent valide ou écarte |
| Étoiles en mode enfants | oui | Un coup de main fini rapporte une étoile |
| Prix d'une envie écrite par un enfant | 5 étoiles | Ce que coûte une envie que l'enfant écrit lui-même (section 5.6) |
| Envies proposées par les parents | les quatre envies d'avant | La liste que les enfants voient d'abord, chaque envie avec son prix (section 5.6) |
| Envies par jour et par enfant | pas de limite | Combien d'envies un enfant peut demander par jour, pour la famille ou pour chaque enfant (section 5.6) |
| Tickets faits visibles pendant | 14 jours | Puis ils passent dans l'historique (archivés) |

Les notifications aux parents ont leur propre carte (section 8.4).

**La langue** est le premier choix des options. Seul un parent la change, et elle s'applique tout de suite à tous les écrans ouverts :

- **Comme Home Assistant** (par défaut) : chaque écran suit la langue du profil Home Assistant de son compte. Le français si cette langue est le français, l'anglais sinon. La tablette suit le profil de son propre compte. Les notifications, elles, suivent la langue du système Home Assistant (Paramètres › Système › Général), parce que le Kanban ne connaît pas le profil de chaque parent ;
- **Français** ou **English** : tout le Kanban dans cette langue, pour toute la famille, quel que soit le profil. Les notifications aussi.

La langue vaut pour le panneau, la carte murale, son éditeur et les notifications. Les données de la famille ne se traduisent pas : les noms des projets, des groupes, des tickets et des modèles restent tels que vous les avez saisis. Les projets et groupes créés à l'installation (Quotidien, Maison, Vacances, École ; Parents, Enfants, Tout le monde) gardent donc leurs noms français ; renommez-les si besoin. En anglais, quelques messages d'erreur détaillés de l'intégration sont remplacés par un message plus général.

## 4. Le quotidien

### 4.1 Les vues

[![Vidéo (39 s) : le tableau et les vues](../media/clips/vues-fr.webp)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.8.2/clip-vues-fr.mp4)

En haut du panneau, les onglets changent de vue :

- **Globale** : tout le tableau.
- **Par projet** : un projet, avec un couloir par personne.
- **Par personne** : un groupe ou des personnes choisies, avec un couloir par membre. Les boutons **Afficher** choisissent qui : **Mes tâches**, un groupe ou des membres.

**Mes tâches** montre vos tickets, et ceux de vos groupes « à prendre ». Sur grand écran, c'est le premier bouton d'**Afficher**, dans la vue Par personne. Sur un téléphone, une liste des vues remplace les onglets, et **Mes tâches** y figure.

Le bouton **Filtrer**, dans chaque vue, ne montre que les tâches qui vous intéressent : par projet, personne, priorité, échéance (en retard, aujourd'hui, 7 prochains jours, sans date), nature, étiquette, ou par un mot du titre. Sur grand écran, le mot se tape dans la recherche, en haut ; dans la vue globale, les projets et les personnes se choisissent directement dans la barre. Plusieurs choix d'un même critère s'ajoutent (haute **ou** normale), et les critères se combinent (haute **et** en retard).

Les filtres actifs restent affichés sous le bouton. Touchez-en un pour le retirer, ou **Tout effacer**. « À vérifier » et « À valider » montrent toujours tout. Changer de vue ou recharger la page efface les filtres.

Le menu **Vues** enregistre la vue du moment sous un nom, avec ses filtres (sauf le mot cherché), pour la retrouver d'un geste. Une vue épinglée apparaît dans les onglets.

Sur grand écran, touchez le titre d'une colonne pour la réduire en une bande étroite, qui garde son nom et son nombre de tickets. Vous pouvez toujours y déposer un ticket : il va en fin de colonne. Un couloir se réduit de la même façon et montre le nombre de tickets de chaque colonne ; ouvrez-le pour y déplacer un ticket. Chaque écran retient vos choix.

![La vue globale, colonnes Idées et Fait réduites en bandes étroites](images/04-08-colonnes-reduites.webp)

Le mode enfants et la carte murale n'ont ni bouton **Filtrer**, ni panneaux à réduire.

![La vue par projet : le projet Maison, un couloir par personne](images/04-01-vue-par-projet.webp)

### 4.2 Créer un ticket

[![Vidéo (26 s) : créer un ticket](../media/clips/creer-un-ticket-fr.webp)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.6.0/clip-creer-un-ticket-fr.mp4)

Pas à pas : [Créer un ticket](../modes-operatoires/fr/parents-02-creer-un-ticket.md).

1. Touchez **Nouveau ticket** en haut, ou le **+** d'une colonne.
2. Écrivez le titre.
3. Choisissez le projet, puis les responsables (**Assigné à**) ou un groupe.
4. Ajoutez si besoin une échéance, une heure, une priorité, des étiquettes et une description. La description accepte le markdown : gras, listes, cases à cocher.
5. Choisissez un **Picto** : un émoji ou une icône. Il s'affiche à côté du titre, et en grand en mode enfants.
6. Choisissez la **Nature** : obligatoire ou coup de main.
7. Touchez **Enregistrer**.

![La fiche d'un nouveau ticket, avec la grille des pictos](images/04-02-fiche-creation.webp)

Touchez un ticket pour rouvrir sa fiche. Un parent peut tout modifier, archiver ou supprimer.

### 4.3 Glisser-déposer

Faites glisser un ticket vers une autre colonne, à la souris ou au doigt. Pendant le glisser, la colonne d'arrivée s'éclaire. Sur un téléphone, le menu **Déplacer vers…** du ticket fait la même chose.

![Un ticket en train d'être glissé vers la colonne En cours](images/04-03-glisser.webp)

### 4.4 « C'est moi » : prendre un ticket de groupe

Un ticket confié à un groupe porte la mention « à prendre ». Touchez **Je m'en occupe** (ou **C'est moi !** sur la tablette) : vous en devenez responsable. Pris par erreur ? **Je le rends** le rend au groupe, tant qu'il n'est pas commencé.

![« Mes tâches » d'un parent, avec un ticket du groupe Parents à prendre](images/04-04-c-est-moi.webp)

### 4.5 En attente

Quand un ticket attend quelque chose (un artisan, une réponse), mettez-le **En attente**. Le Kanban demande le motif, obligatoire, et une date de relance, facultative.

![Le dialogue « Mettre en attente » : le motif et la date de relance](images/04-05-attente.webp)

Le jour de la relance, à 8 h, le ticket remonte en tête de sa colonne, marqué « à relancer ». Les parents reçoivent une notification (section 8.4).

### 4.6 Fait, puis l'historique

Un ticket fini va dans **Fait**. Il y reste le nombre de jours choisi dans les options (14 par défaut), puis il est archivé chaque matin. Les archivés restent dans l'historique.

### 4.7 Le téléphone

Sur un téléphone, le panneau s'adapte : un onglet par colonne, et la fiche en plein écran. **Filtrer** ouvre une feuille en bas de l'écran ; **Voir 3 tâches** la referme.

Dans **Mes tâches**, « À vérifier » et « À valider » sont réduits à une ligne : le nombre et les prénoms. Touchez le titre pour les ouvrir. Une nouvelle idée change le nombre, sans rouvrir le bloc.

<img src="images/04-07-telephone-filtrer.webp" width="390" alt="La feuille « Filtrer », en bas de l'écran d'un téléphone">

<img src="images/04-06-telephone-fiche.webp" width="390" alt="La fiche d'un ticket en attente, en plein écran sur un téléphone">

### 4.8 Les modèles de tâches

[![Vidéo (22 s) : les modèles de tâches](../media/clips/modeles-fr.webp)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.6.0/clip-modeles-fr.mp4)

Pas à pas : [Les modèles de tâches](../modes-operatoires/fr/parents-04-modeles.md).

Certaines tâches reviennent sans date fixe : le linge plié qui attend sur le lit, la table à mettre, le cartable à préparer. Un **modèle de tâche** est un ticket prérempli qu'un parent ajoute en un toucher, quand il le faut. Il ne crée rien tout seul, contrairement à une tâche récurrente (section 6).

**Un exemple.** Le modèle « Ranger son linge » donne un ticket pour chacun des enfants, à faire aujourd'hui avant 19 h, en coup de main. Quand le linge est plié, un parent touche **Modèles**, puis « Ranger son linge » : un ticket arrive dans À faire pour chaque enfant.

- **Le bouton « Modèles ».** Il est dans l'en-tête du panneau, à côté de « Nouveau ticket » (au téléphone, en bas de l'écran). Il n'apparaît que pour un parent : ni pour un enfant, ni sur la tablette, ni sur la carte murale.
- **Un toucher crée tout de suite.** Un message dit ce qui a été fait (« « Ranger son linge » créé pour Léa et Inès. ») et propose **Annuler** pendant 8 secondes. Les cartes créées sont mises en valeur, avec la mention « depuis un modèle ». « Annuler » retire seulement les tickets encore inchangés.
- **« Choisir… »** change, avant de créer, les personnes visées ou l'échéance (aujourd'hui, demain, aucune). Le reste du modèle ne change pas.
- **Pas de doublon.** Un enfant qui a encore un ticket ouvert du même modèle n'en reçoit pas un second : « Tom a déjà le sien ». Un modèle pour un groupe ne crée rien si le groupe a déjà le sien.
- **Qui le reçoit.** Un modèle vise **chacun** des membres choisis (un ticket chacun), ces membres **ensemble** (un seul ticket), ou un **groupe** (le premier qui dit « C'est moi » le prend). L'échéance (aujourd'hui, demain, dans N jours) se calcule au moment où l'on ajoute le modèle.

Les modèles se gèrent dans **Paramètres › Modèles de tâches** : créer, modifier, ranger (en glissant la poignée, ou avec les flèches du clavier), archiver, supprimer. L'encadré « En clair » dit ce que fera le modèle. Modifier ou supprimer un modèle ne change pas les tickets déjà créés.

Depuis la fiche d'un ticket, **Enregistrer comme modèle** ouvre la fiche d'un nouveau modèle, préremplie avec le titre, le projet, les personnes, l'échéance et le picto du ticket.

Chaque modèle a aussi son bouton dans Home Assistant (section 8.1) : pour un tableau de bord, une étiquette NFC ou Assist. Le nom d'un modèle se voit donc dans les états de Home Assistant (c'est le nom de l'entité `button.kanban_modele_*`), pour tout compte Home Assistant, enfants compris ; mais seul un parent peut appuyer sur le bouton.

## 5. Les enfants

### 5.1 Le mode enfants

Pas à pas : [Préparer la tablette des enfants](../modes-operatoires/fr/parents-05-tablette.md).

Le mode enfants agrandit tout : gros boutons, pictos, avatars, peu de texte. Il s'allume tout seul :

- sur l'écran partagé (la tablette) ;
- sur la vue du groupe Enfants, ou d'enfants seuls.

Dans le panneau, l'interrupteur **Mode enfants** de l'en-tête l'allume ou l'éteint. Sur l'écran partagé, il faut le **maintenir 2 secondes** pour l'éteindre : un enfant ne le fait pas par mégarde. Chaque écran (navigateur, téléphone, tablette) mémorise son propre choix. Un parent revient au fonctionnement tout seul avec **Revenir à l'automatique**.

La carte murale n'a pas d'interrupteur : son option `mode_enfants` (`auto`, `oui` ou `non`) décide (section 7.2).

En mode enfants, toucher une carte ouvre son aperçu, même sur le compte d'un parent : la fiche d'édition ne s'ouvre plus. Sur la carte murale, l'aperçu ne propose pas non plus **Modifier dans le Kanban** en mode enfants.

### 5.2 La tablette et « Qui es-tu ? »

Pas à pas : [Dire qui tu es](../modes-operatoires/fr/enfants-01-qui-es-tu.md).

Sur l'écran partagé, chaque enfant touche son avatar avant d'agir. Ce qu'il fait ensuite est noté à son nom.

![« Qui es-tu ? » sur la tablette : un grand avatar par enfant](images/05-01-qui-es-tu.webp)

Après 2 minutes sans contact, la tablette revient à « Qui es-tu ? ».

### 5.3 Le tableau des enfants

[![Vidéo (21 s) : la tablette des enfants](../media/clips/tablette-fr.webp)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.6.0/clip-tablette-fr.mp4)

Pas à pas : [Prendre une tâche et la finir](../modes-operatoires/fr/enfants-02-prendre-une-tache.md).

L'enfant voit ses tâches en gros, colonne par colonne, et les tâches de ses groupes sous « Qui veut s'en occuper ? ».

- **Je m'y mets** passe la tâche En cours.
- **Fini !** la passe dans Fait.
- **Pas moi** rend une tâche de groupe pas encore commencée.

Le couloir de l'enfant choisi (celui qui a touché son avatar, ou l'enfant lié au compte) est le premier ; ceux des autres enfants suivent, dans l'ordre habituel. Sur la carte murale en couloirs, c'est pareil.

![Le tableau des enfants sur la tablette, avec les gros boutons](images/05-02-tableau-enfants.webp)

À la limite d'en-cours, les boutons affichent **Finis d'abord une tâche**. Un coup de main fini fait apparaître « Bravo ! +1 étoile ».

![La limite atteinte et la félicitation « Bravo ! +1 étoile »](images/05-03-limite-bravo.webp)

### 5.4 Les idées

Pas à pas : [Valider idées et coups de main](../modes-operatoires/fr/parents-06-valider.md) · [Proposer une idée](../modes-operatoires/fr/enfants-03-proposer-une-idee.md).

1. L'enfant touche **J'ai une idée**.
2. Il choisit un picto : c'est une idée pour sortir, jouer, cuisiner…
3. S'il veut, il la raconte en quelques mots. Un grand peut aider.
4. **J'envoie** : l'idée arrive dans la colonne Idées.

![« J'ai une idée » : la grille des pictos](images/05-04-idee-pictos.webp)

Les parents voient le bouton **À valider** dans l'en-tête. L'écran **Idées à valider** permet de dire oui (la carte passe dans À faire) ou non (elle est écartée).

<img src="images/05-06-idees-a-valider.webp" width="390" alt="« Idées à valider » sur le téléphone d'un parent">

### 5.5 Obligatoire ou coup de main

- Une tâche **obligatoire** (devoirs, instrument) porte une épingle « à faire quand même ». Elle ne rapporte pas d'étoile.
- Un **coup de main** porte une étoile, visible avant même d'être pris. Il rapporte une étoile à l'enfant qui le finit.

Seuls les parents choisissent la nature d'un ticket.

### 5.6 Les étoiles et les envies

[![Vidéo (25 s) : les envies](../media/clips/envies-fr.webp)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.8.2/clip-envies-fr.mp4)

Pas à pas : [Proposer des envies](../modes-operatoires/fr/parents-07-envies.md) · [Mes étoiles et mes envies](../modes-operatoires/fr/enfants-04-mes-etoiles.md).

- Chaque coup de main fini rapporte une étoile à l'enfant. Une tâche faite à deux en rapporte une à chacun.
- **Mes étoiles** montre la tirelire de l'enfant et ce qu'elle lui permet.
- Une **envie** se paie en étoiles. Les étoiles sont mises de côté à la demande, prises quand un parent dit oui, rendues sinon.

**Côté enfant.** **Proposer une envie** (sous la tirelire) et **Choisir une envie** (dans « Mes étoiles ») ouvrent **Choisis une envie** : les envies que les parents ont prévues pour cet enfant, de la moins chère à la plus chère.

![« Choisis une envie » : la tirelire et les envies proposées par les parents](images/05-05-mes-etoiles.webp)

- Une envie à portée est vive : l'enfant la touche, voit son prix en étoiles, puis touche **Je la demande !**. L'écran dit **Demandé !** et l'envie porte **Demandée** jusqu'à la réponse.
- Une envie trop chère est grisée. Les étoiles qui manquent sont en pointillé, avec « encore 3 » : rien à lire pour comprendre.
- En bas, **J'ai une autre envie** permet d'écrire la sienne, au prix d'une envie écrite (5 étoiles, réglable).
- Si aucune envie n'est prévue pour cet enfant, les mêmes boutons ouvrent directement l'écriture, comme avant.

Une envie demandée garde son titre et son prix, même si un parent les change ensuite.

**Côté parent.** Dans les Paramètres, carte **Options**, bloc Étoiles, la section **Envies proposées par les parents** tient la liste :

- **+ Ajouter une envie** : une idée en un toucher, ou un picto et un titre ; le prix (de 1 à 50 étoiles) ; **Pour qui** (tous les enfants, ou certains) ; **Une seule fois** si l'envie doit sortir de la liste une fois accordée ;
- **−** et **+** changent le prix d'une envie ; la toucher l'ouvre pour la modifier ; **Retirer** la sort de la liste, **Annuler** la remet à sa place ;
- la poignée change l'ordre (à la souris, au doigt, ou avec les flèches du clavier). À prix égal, les enfants voient cet ordre ;
- sous la liste, un résumé dit ce que voit chaque enfant.

À la mise à jour, la liste reprend les quatre envies d'avant, au même prix. Vidée, elle laisse les enfants écrire directement leur envie.

**Limiter les envies par jour.** Juste après la liste, **Envies par jour et par enfant** fixe combien d'envies un enfant peut demander dans la journée : **Pas de limite** (par défaut), ou de 1 à 10. **Pour chaque enfant**, gardez **Comme la famille** ou choisissez une autre limite ; celle de l'enfant l'emporte. **En clair** résume ce qui vaut pour chacun.

- Toutes les envies comptent, choisies dans la liste ou écrites. Les idées restent gratuites et sans limite.
- **Pas maintenant** libère la place : l'enfant peut demander autre chose. Une envie accordée, elle, compte jusqu'au soir.
- Le compte repart à zéro à minuit. Les envies non demandées ne s'ajoutent pas à celles du lendemain.
- Abaisser la limite ne retire pas les envies déjà demandées.

Sur la tablette, l'enfant voit un cœur par envie permise : plein s'il lui en reste une, vide si elle est déjà demandée. Quand il n'en reste plus, une lune et « C'est tout pour aujourd'hui, reviens demain ! » s'affichent, et les envies attendent. Sans limite, ses écrans ne changent pas.

Sur le téléphone, le bouton **Envies** du bloc « À valider » de « Mes tâches » (ou de l'écran « Idées à valider ») ouvre l'écran **Envies** : les envies demandées, à **Oui** ou **Pas maintenant**, puis la liste triée par prix comme sur la tablette. **Gérer** mène aux Paramètres ; **Ajouter une envie** ouvre un formulaire court, avec **Annuler** dans le message qui suit.

Dans les Paramètres, la carte **Tirelires** montre le solde de chaque enfant et son historique. **Corriger** ajoute ou retire des étoiles, avec un motif.

![La carte « Tirelires » des Paramètres](images/05-07-tirelires.webp)

### 5.7 Les coups de main à vérifier

[![Vidéo (20 s) : les coups de main à vérifier](../media/clips/etoiles-a-verifier-fr.webp)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.6.0/clip-etoiles-a-verifier-fr.mp4)

Pas à pas : [Valider idées et coups de main](../modes-operatoires/fr/parents-06-valider.md).

Pour un enfant choisi, un parent vérifie d'abord le coup de main : l'étoile n'arrive que quand il valide. C'est utile pour un enfant qui passe ses tâches dans Fait un peu vite.

**Le réglage.** Paramètres › Étoiles › **Coups de main à vérifier** : une case par enfant, décochée par défaut. Seul un parent la coche. Décocher un enfant ne tranche pas ce qui attend déjà : la pastille « N en attente » le rappelle.

![Le réglage « Coups de main à vérifier », une case par enfant](../../developpement/frontend/captures/P3-g/parametres-verification.png)

**Ce que voit l'enfant.** Quand il passe un coup de main dans Fait (sur la tablette, avec son compte, ou en mode enfants sur le téléphone d'un parent), son étoile reste grise, avec « Papa ou maman va vérifier ». « +N » à côté de sa tirelire compte les étoiles qui attendent ; elles ne sont pas encore dans son solde.

![L'étoile en attente et « Papa ou maman va vérifier »](../../developpement/frontend/captures/P3-g/enfants-attente.png)

**Ce qui ne change pas.**
- Un enfant non coché gagne son étoile tout de suite, comme avant.
- Une tâche qu'un parent passe lui-même dans Fait (hors mode enfants), ou qu'une automatisation y passe, donne l'étoile tout de suite.
- Une tâche obligatoire, une envie, ou des étoiles en pause : rien n'attend.
- Sur une tâche à plusieurs enfants, seuls les enfants cochés attendent ; les autres gagnent tout de suite.

**Valider ou dire « Pas encore ».** Un parent voit le bouton **À vérifier (N)** en haut du panneau ; la carte porte une étoile grise en pointillés et un sablier, dans toutes les vues.

![Le bouton « À vérifier » et une carte qui attend, dans la vue globale](../../developpement/frontend/captures/P3-g/globale-attente.png)

- **Valider** : l'étoile arrive, une seule fois.
- **Pas encore** : la carte revient dans À faire, sans étoile. Un mot facultatif (« il manque les verres ») s'affiche sur la carte de l'enfant, avec l'avatar du parent, et un badge « à refaire ». Quand l'enfant la refait, elle attend de nouveau. Un enfant non coché de la même tâche perd l'étoile qu'il avait déjà, comme quand on sort une tâche de Fait.

On décide depuis la liste « À vérifier », depuis la fiche du ticket ou depuis la notification (section 8.4).

![La liste « À vérifier » sur le téléphone](../../developpement/frontend/captures/P3-g/mobile-a-verifier.png)

**Bon à savoir.**
- Sortir la carte de Fait, l'archiver, retirer l'enfant ou le passer parent abandonne l'attente, sans étoile.
- Une carte qui attend n'est jamais archivée automatiquement : elle reste dans Fait jusqu'à la décision.
- Étoiles en pause : on ne peut plus valider (ce qui attend reste en attente), mais « Pas encore » reste possible.
- Tâche récurrente « Le jour prévu, pas avant » : « Pas encore » sur la dernière carte arrête d'attendre la suivante ; la série repart quand cette carte est faite. Si la tâche est réglée sur « Elle disparaît le lendemain », la carte renvoyée reste au moins jusqu'à minuit.
- En mode enfants, le bouton « À vérifier » est caché, et toucher une carte ouvre son aperçu, jamais la fiche. La carte murale n'a aucun bouton de validation.
- Sur le téléphone d'un parent, un seul toucher sur l'interrupteur fait sortir du mode enfants : le maintien de 2 secondes n'existe que sur la tablette. Un enfant pourrait donc sortir du mode et valider lui-même. La vérification compte sur la vigilance du parent qui prête son téléphone.
- En mode enfants, un parent garde des sorties délibérées : **+ Nouveau ticket**, les **Paramètres** et, sur la carte murale, **Ouvrir le Kanban**. Un ticket que ce compte crée directement dans Fait donne l'étoile tout de suite.

## 6. Les tâches récurrentes

[![Vidéo (36 s) : les tâches récurrentes](../media/clips/taches-recurrentes-fr.webp)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.7.0/clip-taches-recurrentes-fr.mp4)

Pas à pas : [Une tâche récurrente](../modes-operatoires/fr/parents-03-tache-recurrente.md).

Une tâche qui revient (sortir les poubelles, changer les draps) se règle une fois. Quand une carte est faite, le Kanban prépare la suivante. Par défaut, elle n'apparaît que le jour prévu, à minuit ou à l'heure choisie : personne ne peut la faire en avance.

1. Dans la fiche d'un ticket, section **Répéter**, choisissez **Chaque jour**, **Chaque semaine** ou **Chaque mois**.
2. Réglez l'intervalle et les jours (par exemple le lundi et le jeudi).
3. Choisissez la base :
   - **À dates fixes** : la carte revient aux dates prévues, même si la précédente a été faite en retard ;
   - **Après avoir été finie** : la carte revient N jours, semaines ou mois après avoir été faite.
4. Choisissez **Qui la fait à chaque fois** : **À tour de rôle**, **Tous ensemble** ou **Le premier qui la prend** (un groupe).
5. Choisissez **Quand la carte apparaît-elle ?** :
   - **Le jour prévu, pas avant** (par défaut) : la carte suivante n'existe pas avant son jour ;
   - **Dès que la précédente est faite** : la carte suivante est créée tout de suite et attend au tableau jusqu'à son jour.

   Sous **Le jour prévu, pas avant**, le champ facultatif **À partir de** donne l'heure à laquelle la carte apparaît ce jour-là. Vide, elle apparaît dès minuit ; **Vider** efface l'heure. L'heure de **À faire avant** (l'échéance) ne peut pas être plus tôt.
6. Choisissez ce qui se passe **Si elle n'est pas faite à temps ?** :
   - **Elle reste, en retard** (par défaut) : la suivante attend qu'elle soit faite ;
   - **Elle disparaît le lendemain** : elle est archivée, pas faite, et la suivante arrive à son jour.
7. Choisissez quand elle **S'arrête** : jamais, à une date, ou après un nombre de fois.
8. Le résumé et les trois prochaines dates s'affichent. Touchez **Enregistrer**. Si la première date est plus tard, la fiche l'indique : « La première carte apparaîtra le … » (ou « … aujourd'hui à 17:30 » si l'heure d'apparition n'est pas encore passée).

![La section « Répéter » de la fiche : « Le jour prévu, pas avant », « À partir de » 18:00, « Si elle n'est pas faite à temps ? » et « À faire avant » 20:00](images/06-01-repeter.webp)

Une carte récurrente porte le picto « Tâche qui revient ». Son aperçu indique son numéro et la date de la suivante.

![L'aperçu d'une carte récurrente : « carte n° 1 · Prochaine »](images/06-02-carte-recurrente.webp)

Avec **Le jour prévu, pas avant**, la carte suivante n'est nulle part avant son jour : ni au tableau, ni sur la tablette, ni dans les listes et le calendrier de Home Assistant. Elle naît à minuit, ou à son heure d'apparition, avec la personne dont c'est le tour ce jour-là. En attendant, la dernière carte faite, l'aperçu et les Paramètres indiquent « Prochaine : jeu. 10 déc., Léa (apparaît ce jour-là) », ou « Prochaine : jeu. 10 déc. à 17:30, Léa (apparaît ce jour-là) » avec une heure. Pour modifier la tâche pendant ce temps, ouvrez sa dernière carte (colonne Fait, ou **Ouvrir la dernière carte** dans les Paramètres) ; **Recalculer aussi la prochaine carte** applique la nouvelle règle à sa date, et l'aperçu montre cette nouvelle date dès que la case est cochée. Pour une tâche « après avoir été finie », la date part du jour où la dernière carte a été faite. Si la dernière carte a été remise en cours, c'est toujours la prochaine carte qui change de date, pas celle-ci.

- Exemple : « Fermer les volets », tous les jours, **À partir de** 17:30 et **À faire avant** 18:00. Avant 17:30, la carte n'existe pas, même si un enfant a fini celle d'hier ; à 17:30, elle apparaît d'elle-même pour celui dont c'est le tour.
- **Une carte en retard que l'on garde bloque la suivante.** Avec **Elle reste, en retard**, il n'y a jamais qu'une carte à la fois : si personne n'a fermé les volets hier, la carte d'hier reste, et celle d'aujourd'hui n'apparaît qu'une fois la première faite. C'est ce qu'il faut pour une tâche à rattraper, comme changer les draps.
- Pour les volets, choisissez plutôt **Elle disparaît le lendemain** : à minuit, la carte d'hier est archivée, pas faite, et celle d'aujourd'hui apparaît à 17:30 pour le suivant. Personne ne gagne d'étoile pour la carte retirée, et le tour passe. Son heure **À faire avant** n'y change rien : la carte reste jusqu'à minuit.
- Une carte dans **Fait** n'est jamais retirée. Une carte en retard rouverte dans la journée (« Pas encore », sortie de Fait, désarchivée) reste jusqu'à minuit, le temps de la refaire. Une carte dont on efface l'échéance reste aussi.
- Choisir **Elle disparaît le lendemain** alors qu'une carte est déjà en retard la retire à l'enregistrement ; la fiche l'annonce : « La carte en retard (…) disparaîtra tout de suite. »
- Avec **Après avoir été finie**, la période d'une carte retirée compte à partir de son échéance, puisqu'elle n'a pas été faite.
- L'historique de la fiche compte les cartes retirées : « Déjà faite 14 fois · Pas faite 2 fois ».
- Si Home Assistant était arrêté à minuit, la carte dépassée est retirée au redémarrage. Une seule carte la remplace, pour aujourd'hui ou pour la prochaine date, même après plusieurs jours d'arrêt.
- Si c'est le tour d'un parent, il est prévenu quand la carte apparaît (8 h ou plus tard ; avant 8 h, à 8 h) ; les enfants ne reçoivent pas de notification (section 8.4).
- Si Home Assistant était arrêté le jour prévu, la carte naît au redémarrage, avec sa date prévue : elle est donc en retard (avec **Elle disparaît le lendemain**, elle prend la date du jour ou la prochaine). Il n'y en a qu'une, même après plusieurs jours d'arrêt. De même, si Home Assistant était arrêté à l'heure d'apparition, la carte apparaît au redémarrage.
- Changer ou vider l'heure d'une carte attendue aujourd'hui la fait apparaître tout de suite si la nouvelle heure est déjà passée ; une heure plus tard la fait attendre.
- Passer à **Dès que la précédente est faite** crée tout de suite la carte attendue. Passer à **Le jour prévu, pas avant** laisse en place une carte déjà créée pour plus tard.
- Supprimer ou archiver la carte ouverte crée la suivante, ou la prévoit pour son jour. Pour ne plus répéter la tâche, choisissez **Arrêter la répétition**.
- **Arrêter la répétition** garde la carte ouverte. Les suivantes ne sont plus créées.
- **Reprendre la répétition** recrée une carte s'il n'y en a plus.
- La carte **Tâches récurrentes** des Paramètres liste toutes les règles, actives, arrêtées ou terminées.
- Une règle sans carte au tableau (elle attend sa carte, ou elle est arrêtée ou terminée) s'ouvre par **Modifier la règle**, dans cette carte des Paramètres : on y change le titre, le projet, le picto, la nature, la description, les étiquettes et la répétition, sans attendre que la carte apparaisse.

![La carte « Tâches récurrentes » des Paramètres](images/06-03-taches-recurrentes.webp)

## 7. La carte murale

La carte `custom:kanban-familial-card` met le Kanban dans un tableau de bord. Elle est faite pour la tablette murale, mais elle sert aussi aux parents.

### 7.1 L'ajouter

Pas à pas : [Préparer la tablette des enfants](../modes-operatoires/fr/parents-05-tablette.md).

1. Ouvrez un tableau de bord, puis **Modifier le tableau de bord**.
2. **Ajouter une carte**, puis cherchez « Kanban familial ».
3. Réglez-la dans l'éditeur visuel, puis **Enregistrer**.

Vous n'avez aucune ressource à déclarer : l'intégration charge la carte toute seule.

![L'éditeur visuel de la carte, dans Home Assistant](images/07-01-editeur-carte.webp)

### 7.2 Les options

| Option | Valeurs | Par défaut | Effet |
|---|---|---|---|
| `titre` | texte (60 caractères au plus), ou `""` | `Kanban` | Le titre de la carte |
| `vue` | `depart`, `globale`, `projet`, `personne` | `depart` | La vue de départ. `depart` : « Mes tâches » pour un parent, le groupe Enfants sur l'écran partagé |
| `projets` | identifiants de projets | tous | Les projets montrés |
| `membres` | identifiants de membres | aucun | Vue `personne` : les couloirs |
| `groupe` | un identifiant de groupe | aucun | Vue `personne` : le groupe |
| `regroupement` | `aucun`, `projet`, `personne` | `aucun` | Vue `globale` : des couloirs |
| `colonnes` | parmi `idee`, `a_faire`, `en_cours`, `en_attente`, `fait` | les cinq | Les colonnes montrées |
| `mode_enfants` | `auto`, `oui`, `non` | `auto` | `auto` : allumé sur l'écran partagé et sur la vue des enfants |
| `disposition_enfants` | `un_enfant`, `couloirs` | `un_enfant` | Sur la tablette : un enfant à la fois, ou tous les enfants en couloirs |
| `taille` | `confortable`, `compacte` | `confortable` | La densité |
| `retour_auto` | de 1 à 30 minutes | `2` | Sans contact, la carte revient à sa vue, et à « Qui es-tu ? » sur la tablette |
| `vue_enregistree` | texte (40 caractères au plus) | aucun | Indicatif : le nom de la vue enregistrée dont l'éditeur a recopié les réglages. L'éditeur l'écrit et l'efface lui-même ; elle ne change pas l'affichage |

Les identifiants sont ceux du Kanban : `maison`, `quotidien`, `enfants`… Ils ne changent pas quand on renomme.

```yaml
# La tablette murale : le tableau des enfants, un enfant à la fois.
type: custom:kanban-familial-card
titre: Nos tâches
vue: depart
mode_enfants: auto
disposition_enfants: un_enfant
retour_auto: 2
```

```yaml
# Le tableau de bord d'un parent : la maison et le quotidien, rangés par projet.
type: custom:kanban-familial-card
titre: Maison
vue: globale
projets: [maison, quotidien]
regroupement: projet
colonnes: [a_faire, en_cours, fait]
mode_enfants: non
taille: compacte
```

![La carte d'un parent : la maison et le quotidien, rangés par projet, en taille compacte](images/07-02-carte-parent.webp)

### 7.3 La tablette conseillée

- Un tableau de bord en vue **sections**, ouvert avec le compte de l'écran partagé.
- Dans le profil de ce compte, masquez la barre latérale.
- Pour garder l'écran allumé, une application de kiosque comme Fully Kiosk Browser fait l'affaire. L'intégration Home Assistant « Fully Kiosk Browser » peut ensuite éteindre l'écran le soir et le rallumer le matin, par une automatisation.

### 7.4 Ce que la carte ne fait pas

- Un parent ne crée pas de ticket depuis la carte. **Ouvrir le Kanban** mène au panneau, et l'aperçu d'un ticket propose **Modifier dans le Kanban** (hors mode enfants).
- Un enfant propose une idée depuis la carte, en mode enfants.
- Dans l'aperçu de l'éditeur, la carte est en lecture seule.

## 8. Home Assistant

### 8.1 Les entités

Toutes les entités sont rangées sous un appareil « Kanban ».

| Entité | Contenu |
|---|---|
| `todo.kanban_<projet>` | Une liste de tâches par projet. Ajouter crée un ticket (ou une idée, selon les droits) ; cocher le passe dans Fait ; retirer l'archive |
| `sensor.kanban_<membre>_a_faire`, `_en_cours`, `_en_retard`, `_fait_semaine` | Le nombre de tickets de chaque membre ; l'attribut `titres` donne les titres |
| `sensor.kanban_<enfant>_etoiles_semaine` | Les étoiles gagnées par un enfant depuis lundi. L'attribut `en_attente` donne ses étoiles qui attendent la vérification d'un parent (section 5.7) ; elles ne comptent pas dans l'état |
| `sensor.kanban_a_verifier` | Le nombre de coups de main à vérifier (section 5.7) ; l'attribut `titres` donne les titres, du plus ancien au plus récent |
| `calendar.kanban_echeances` | Les échéances des tickets |
| `button.kanban_modele_<nom>` | Un bouton par modèle de tâche actif (section 4.8). L'appuyer ajoute le modèle, comme un toucher dans le panneau. L'attribut `modele_id` donne l'identifiant du modèle |

![L'appareil Kanban et ses entités](images/08-01-entites.webp)

![La liste « Kanban Maison » dans le panneau Listes de tâches](images/08-02-liste-todo.webp)

![Les échéances dans le calendrier de Home Assistant](images/08-03-calendrier.webp)

Les listes s'appellent « Kanban Maison », « Kanban Quotidien »… Pour dire « la liste Maison » à Assist, ajoutez un alias : ouvrez l'entité, puis Paramètres › Assistants vocaux › **Alias**. À la voix, Assist ne fait qu'ajouter une idée.

**Les boutons des modèles.** Renommer un modèle renomme son bouton, mais son `entity_id` ne change pas : vos automatisations continuent de marcher. Un modèle archivé perd son bouton ; désarchivé, il le retrouve avec son nom, sa pièce et ses alias. Seul un parent (ou une automatisation) peut appuyer : un appui depuis la tablette ou le compte d'un enfant est refusé. Pour un bouton sur un tableau de bord :

```yaml
type: button
entity: button.kanban_modele_ranger_son_linge
name: Ranger son linge
tap_action:
  action: perform-action
  perform_action: button.press
  target:
    entity_id: button.kanban_modele_ranger_son_linge
```

> **Attention.** Home Assistant note l'heure de l'appui dans l'état du bouton avant que le Kanban ne vérifie les droits : un appui refusé change aussi cet état. Pour réagir à un modèle ajouté, déclenchez sur l'événement `kanban_familial_ticket_created` avec son `modele_id` (section 8.3), pas sur l'état du bouton.

### 8.2 Les actions

| Action | Champs | Effet |
|---|---|---|
| `kanban_familial.create_ticket` | `titre` et `projet` (obligatoires), `description`, `statut`, `assignes`, `groupe`, `priorite`, `echeance`, `heure_echeance`, `etiquettes`, `picto`, `nature`, `reference` | Crée un ticket, en À faire par défaut. Avec une `reference`, un appel rejoué ne crée pas de doublon (section 8.7) ; refusée dans une automatisation. Peut renvoyer `ticket_id`, `statut` et `deja_cree` (vrai si le ticket existait déjà) |
| `kanban_familial.move_ticket` | `ticket_id`, `statut` (obligatoires), `motif`, `relance_le` | Déplace un ticket. Le motif est obligatoire pour En attente |
| `kanban_familial.assign_ticket` | `ticket_id` (obligatoire), `assignes`, `groupe` | Change les responsables ou le groupe |
| `kanban_familial.archive_done` | `jours`, `projet` | Archive les tickets faits depuis N jours |
| `kanban_familial.appliquer_modele` | `modele` (obligatoire : le bouton, l'identifiant ou le nom du modèle), `membres`, `echeance` (`aucune`, `aujourd_hui`, `demain`, `dans_n_jours`), `jours` (avec `dans_n_jours`) | Ajoute un modèle de tâche. `membres` et `echeance` remplacent ceux du modèle pour cette fois. Peut renvoyer le résultat |
| `kanban_familial.verifier_coup_de_main` | `ticket_id` et `decision` (`valider` ou `pas_encore`) obligatoires, `mot` (avec `pas_encore` seulement, 200 caractères au plus) | Valide un coup de main qui attend (section 5.7), ou le renvoie dans À faire avec un mot. Peut renvoyer `ticket_id`, `statut` et `gagnants` (les enfants qui ont reçu une étoile) |
| `kanban_familial.mes_taches` | aucun | Lit les tâches ouvertes du membre lié au compte qui appelle, sans rien changer (section 8.7). La réponse est obligatoire. Refusée dans une automatisation |

Projets, membres et groupes se désignent par leur identifiant ou par leur nom (`quotidien`, `enfants`). Les noms et les champs des actions sont traduits dans l'éditeur d'automatisations de Home Assistant.

`appliquer_modele` renvoie, avec `response_variable`, les tickets créés (`ticket_ids`), les membres sautés parce qu'ils ont déjà le leur (`membres_sautes`) et un `message` en clair, dans la langue des notifications (section 8.4), prêt pour une notification ou une annonce :

```json
{"modele_id": "linge", "ticket_ids": ["…"], "membres_sautes": ["tom"],
 "tickets_existants": ["…"], "message": "« Ranger son linge » créé pour Léa. Tom a déjà le sien."}
```

### 8.3 Les événements

| Événement | Quand |
|---|---|
| `kanban_familial_ticket_created` | Un ticket est créé |
| `kanban_familial_ticket_moved` | Un ticket change de colonne |
| `kanban_familial_ticket_assigned` | Ses responsables ou son groupe changent |
| `kanban_familial_ticket_archived` | Un ticket est archivé |
| `kanban_familial_ticket_reminder` | Un ticket en attente arrive à sa date de relance |
| `kanban_familial_ticket_review` | Un coup de main attend la vérification d'un parent, ou cette attente se termine (section 5.7) |

Chaque événement porte `ticket_id`, `titre`, `projet`, `statut`, `assignes`, `groupe` et `acteur` (qui a fait le geste). `_moved` ajoute `ancien_statut` ; `_assigned` ajoute `anciens_assignes`, `ancien_groupe` et `pris_par` ; `_reminder` ajoute `motif` et `relance_le` ; `_created` ajoute `cree_par`, `cree_par_systeme`, `recurrence_id`, `occurrence` et `modele_id` (le modèle dont le ticket est né, nul sinon) ; `_archived` ajoute `retiree` (vrai si la carte d'une tâche récurrente a été retirée sans être faite, section 6).

`_review` ajoute `etape`, `enfants` (les enfants qui attendent), `gagnants` (ceux qui reçoivent l'étoile à la validation) et `mot` (le mot du refus). `etape` vaut :
- `a_verifier` : l'enfant a passé le coup de main dans Fait ;
- `validee` : un parent a validé ;
- `refusee` : un parent a dit « Pas encore » ;
- `abandonnee` : l'attente a disparu sans décision (carte sortie de Fait, archivée, enfant retiré).

La carte d'une tâche récurrente réglée sur « Le jour prévu, pas avant » naît à minuit, ou à son heure d'apparition (champ « À partir de ») : son `_created` part à ce moment-là, la nuit s'il n'y a pas d'heure. Une automatisation qui l'annonce à voix haute doit ajouter une condition d'heure, ou se déclencher sur le capteur `sensor.kanban_<membre>_a_faire`.

Avec « Elle disparaît le lendemain », le retrait se fait aussi à minuit : `_archived` part la nuit, et les capteurs `_a_faire` et `_en_retard` changent à ce moment-là. Une automatisation du matin ne voit donc plus la carte de la veille. Juste avant le retrait, `_en_retard` peut passer un instant à 1 : une automatisation sur ce capteur devrait attendre quelques minutes (`for:`) avant de réagir.

### 8.4 Les notifications aux parents

Pas à pas : [Les notifications sur le téléphone](../modes-operatoires/fr/parents-08-notifications.md).

La vidéo de la section 5.7 montre la notification d'un coup de main à vérifier, puis sa validation.

Les parents reçoivent des notifications sur leur téléphone, par l'application Companion de Home Assistant :

- un ticket leur est confié (ou à leur groupe, s'il n'est encore à personne) ;
- un enfant a fini une tâche ;
- un coup de main attend leur vérification (section 5.7) ;
- une idée attend d'être validée ;
- un ticket en attente arrive à sa date de relance ;
- une tâche récurrente leur revient. La notification part quand la carte apparaît, si c'est 8 h ou plus tard ; une carte née avant 8 h (la nuit, ou avec une heure d'apparition matinale) est annoncée à 8 h.

Les notifications sont dans la langue choisie dans les options (section 3.6). En « Comme Home Assistant », elles suivent la langue du système Home Assistant : en français si elle est en français, en anglais sinon.

Dans les Paramètres, la carte **Notifications aux parents** règle chaque type pour toute la famille, puis pour chaque parent. **Envoyer un test** vérifie qu'un téléphone reçoit bien. Le Kanban trouve les téléphones par la personne (`person.…`) du parent et par son compte.

![La carte « Notifications aux parents » des Paramètres](images/08-04-notifications.webp)

**La notification « À vérifier ».** Elle remplace « Tâche finie » pour ce ticket : « Kanban · À vérifier », par exemple « Inès a fini « Vider le lave-vaisselle » : à vérifier. ». La toucher ouvre la liste « À vérifier ». Elle porte deux boutons :
- **Valider** : le téléphone demande d'être déverrouillé, puis l'étoile arrive, sans ouvrir le panneau ;
- **Pas encore** : ouvre le panneau sur le formulaire du refus, pour écrire un mot.

Une fois la décision prise, par n'importe quel parent et par n'importe quel moyen, la notification s'efface sur les téléphones de tous les parents. Le bouton Valider d'une notification ancienne (la tâche a été refaite depuis) ne tranche rien. Un téléphone lié au compte d'un enfant ou de la tablette ne peut rien valider.

Un parent qui coupe « Un coup de main attend ma vérification » mais garde « Un enfant a fini une tâche » reçoit le message habituel, sans bouton. Les boutons et l'effacement demandent un service `notify.mobile_app_…` ; une entité `notify.…` reçoit le texte seul.

### 8.5 Trois exemples d'automatisation

**Le linge.** Quand le lave-linge a fini, un ticket pour les enfants :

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

1. Remplacez `sensor.lave_linge_etat` et `termine` par le capteur et l'état de votre lave-linge.
2. Le ticket arrive dans À faire, à prendre par le groupe Enfants, avec l'échéance du jour.
3. Il porte la mention « Créé par une automatisation ».

**Bravo.** Quand un ticket passe dans Fait, une lampe clignote en vert :

```yaml
automation:
  - alias: "Kanban – bravo"
    triggers:
      - trigger: event
        event_type: kanban_familial_ticket_moved
        event_data:
          statut: fait
    actions:
      - action: light.turn_on
        target:
          entity_id: light.salon
        data:
          color_name: green
          flash: short
```

**L'étiquette NFC du panier à linge.** Un parent passe son téléphone sur l'étiquette collée au panier : le modèle « Ranger son linge » est ajouté, puis une notification dit ce qui a été fait.

```yaml
automation:
  - alias: "Kanban – panier à linge"
    triggers:
      - trigger: tag
        tag_id: panier-a-linge
    actions:
      - action: kanban_familial.appliquer_modele
        data:
          modele: button.kanban_modele_ranger_son_linge
        response_variable: resultat
      - action: notify.mobile_app_telephone_de_claire
        data:
          message: "{{ resultat.message }}"
```

1. Créez l'étiquette dans Paramètres › Étiquettes, puis remplacez `panier-a-linge` par son identifiant.
2. Remplacez `notify.mobile_app_telephone_de_claire` par le téléphone à prévenir.
3. Une étiquette lue déclenche l'automatisation sans utilisateur : n'importe qui peut la scanner (section 8.6).

Un ticket en attente arrivé à sa date de relance remonte en tête de colonne, marqué « à relancer » :

![Un ticket « à relancer » en tête de la colonne En attente](images/08-05-a-relancer.webp)

### 8.6 La sécurité des automatisations

Une action lancée par une automatisation agit **en système**, avec les droits d'un parent.

> **Attention.** Lancer une automatisation (`automation.trigger`) n'est pas réservé aux administrateurs. Un compte non parent, comme celui de la tablette, peut lancer une automatisation écrite par un parent : elle agit alors avec les droits d'un parent. Une automatisation du Kanban que d'autres comptes peuvent déclencher ne doit donc pas faire confiance à ses variables ni à son déclencheur.

Il en va de même pour le bouton d'un modèle **exposé à Assist** : sur un satellite vocal, la phrase arrive sans utilisateur, donc n'importe qui dans la pièce peut ajouter le modèle. Un bouton n'est pas exposé à Assist par défaut ; ne l'exposez que si cela vous convient.

### 8.7 Appeler le Kanban depuis une application

Une application, par exemple sur votre téléphone, peut confier une idée au Kanban et montrer vos tâches. Elle passe par l'API REST de Home Assistant, avec un jeton de **votre** compte : le Kanban applique vos droits. Dans les exemples, l'adresse de la maison est `https://kanban.example.com` et le jeton s'écrit `<JETON>` : remplacez-les par les vôtres.

> **Attention.** Un jeton d'accès longue durée donne **tous** les droits de son compte dans Home Assistant (lumières, serrures, réglages…), pas seulement ceux du Kanban, et il vaut 10 ans. Créez-le avec le compte du parent, de préférence non administrateur, un par application. Ne le partagez jamais. Si le téléphone est perdu, supprimez-le tout de suite (votre profil › Sécurité) : voir le [guide des assistants](assistants.md#45-le-repli--un-jeton-daccès-longue-durée).

**Lire ses tâches.** `mes_taches` ne change rien et n'a aucun champ :

```http
POST /api/services/kanban_familial/mes_taches?return_response
Host: kanban.example.com
Authorization: Bearer <JETON>
```

```json
{
  "changed_states": [],
  "service_response": {
    "contrat": 1,
    "membre": "claire",
    "taches": [
      {
        "ticket_id": "3f2a9c0d1b8e4f7a9c0d1b8e4f7a9c0d",
        "titre": "Payer la cantine",
        "projet": "ecole",
        "statut": "a_faire",
        "echeance": "2026-12-24",
        "heure_echeance": "18:30",
        "en_retard": false,
        "version": 3
      }
    ],
    "projets": [
      {"id": "ecole", "nom": "École", "icone": "mdi:school", "couleur": "#1e88e5"}
    ],
    "groupes": [{"id": "parents", "nom": "Parents"}]
  }
}
```

- `taches` : vos tâches À faire, En cours et En attente, dans l'ordre du tableau. `statut` vaut `a_faire`, `en_cours` ou `en_attente`. `echeance` et `heure_echeance` (heure de Home Assistant) peuvent être `null`.
- Les idées, les tâches de groupe que personne n'a prises et les envies, même accordées, n'y sont pas.
- `projets` et `groupes` : les projets actifs, et vos groupes actifs. Une tâche peut citer un projet archivé, absent de `projets`.
- `contrat` ne change que si la réponse n'est plus compatible. Une clé peut s'ajouter sans qu'il change.

**Créer sans doublon.** Donnez à chaque idée une `reference` unique, par exemple un UUID, de 1 à 64 caractères. Si la connexion tombe, renvoyez la même demande : le ticket n'est pas créé deux fois.

```http
POST /api/services/kanban_familial/create_ticket?return_response
Host: kanban.example.com
Authorization: Bearer <JETON>
Content-Type: application/json

{"titre": "Réserver le camping", "projet": "vacances", "statut": "idee", "reference": "idee-0001"}
```

La réponse (`service_response`) au premier appel, puis au même appel rejoué après la validation de l'idée :

```json
{"ticket_id": "9c0d1b8e4f7a9c0d3f2a9c0d1b8e4f7a", "statut": "idee", "deja_cree": false}
{"ticket_id": "9c0d1b8e4f7a9c0d3f2a9c0d1b8e4f7a", "statut": "a_faire", "deja_cree": true}
```

- Le ticket existant est rendu tel qu'il est, même déplacé, renommé ou archivé. Le contenu du nouvel appel est ignoré : n'employez pas la même référence pour deux idées.
- Une référence ne vaut que pour le compte qui l'a donnée. Elle disparaît avec le ticket si vous le supprimez : un nouvel appel en crée alors un autre.
- Une référence n'est pas un secret : Home Assistant la met, comme les données de toute action, dans son événement interne `call_service`. N'y mettez rien de personnel.
- Désignez le projet par son **identifiant** (`id`), qui ne change jamais, plutôt que par son nom.

**`?return_response`** est obligatoire pour `mes_taches`, facultatif pour `create_ticket`, et refusé par les actions sans réponse, comme `move_ticket`.

| Code | Ce qui s'est passé |
|---|---|
| 200 | C'est fait, ou le ticket existait déjà |
| 400 | Demande refusée : droits insuffisants (y compris un compte qui n'est lié à aucun membre), projet, membre ou groupe inconnu, champ ou date invalide, `?return_response` oublié ou en trop, Kanban non chargé ou trop ancien |
| 401 | Jeton absent, faux ou supprimé |
| 500 | Le Kanban ne peut pas le faire maintenant, par exemple boîte à idées fermée pour un enfant |

Le message d'une erreur, quand il y en a un, est écrit pour être lu, en français ou en anglais selon le cas : une application ne doit pas s'appuyer sur son texte.

## 9. Les droits, la FAQ et le dépannage

### 9.1 Qui peut quoi

| Action | Parent | Enfant (compte lié) | Tablette (au nom d'un enfant) | Lecteur | Automatisation | Assist | Modules complémentaires |
|---|---|---|---|---|---|---|---|
| Voir le tableau | oui | oui | oui | oui | oui (entités) | oui (listes) | oui |
| Créer un ticket | oui | si l'option est activée | si l'option est activée | non | oui | non | non |
| Proposer une idée | oui | oui (boîte à idées ouverte) | oui (boîte à idées ouverte) | non | oui | oui (boîte à idées ouverte) | non |
| Lire ses tâches par une action (`mes_taches`) | oui (compte lié) | oui | non | non | non | non | non |
| Déplacer ses tickets | oui | oui (limite d'en-cours) | oui (limite d'en-cours) | non | oui | non | non |
| Déplacer tous les tickets | oui | non | non | non | oui | non | non |
| Prendre et rendre un ticket de groupe | oui | oui | oui | non | oui | non | non |
| Valider ou écarter une idée | oui | non | non | non | oui (la déplacer) | non | non |
| Modifier une fiche | oui | non | non | non | en partie (actions) | non | non |
| Gérer membres, groupes, projets et réglages | oui | non | non | non | non | non | non |
| Proposer une envie | non | oui | oui | non | non | non | non |
| Gérer les envies proposées | oui | non | non | non | non | non | non |
| Choisir la limite d'envies par jour | oui | non | non | non | non | non | non |
| Corriger les étoiles | oui | non | non | non | non | non | non |
| Modèles de tâches (ajouter, gérer) | oui | non | non | non | oui (action, bouton) | oui (bouton exposé) | non |
| Valider un coup de main, ou dire « Pas encore » | oui (panneau, fiche, notification) | non | non | non | oui (action) | non | non |
| Choisir les enfants dont les coups de main sont vérifiés | oui | non | non | non | non | non | non |

La colonne « Enfant (compte lié) » ne vaut que pour un enfant lié à un compte avant que l'interface cesse de le permettre : aujourd'hui, seul un parent se lie à un compte. Un enfant sans compte agit par la tablette : voyez la colonne « Tablette ».

Un administrateur de Home Assistant qui n'est lié à aucun membre a les droits d'un parent. L'intégration vérifie chaque geste : le panneau cache ce qui n'est pas permis, et le serveur refuse de toute façon. En mode enfants, le panneau annonce ce refus par un message doux :

![Sur la tablette, le serveur refuse un quatrième ticket En cours, et le panneau affiche « Termine d'abord une tâche »](images/09-01-refus.webp)

### 9.2 Questions fréquentes

**La notification arrive sans lien vers le ticket.**
Deux téléphones portent le même nom dans Home Assistant (même modèle, application réinstallée). Renommez l'appareil dans l'application Companion, ou supprimez l'ancienne intégration `mobile_app` de l'application réinstallée.

**Le panneau a disparu pour un parent.**
Un administrateur l'a peut-être réservé aux administrateurs. Retirez cette restriction : la tablette et les parents non administrateurs en ont besoin. La carte, elle, reste affichée.

**« Élément inconnu » s'affiche à la place de la carte.**
Home Assistant est peut-être en mode sans échec : aucun module n'est chargé, le panneau reste disponible. Sinon, rechargez la page sans le cache, ou videz le cache de l'application Companion.

**Un émoji s'affiche mal sur la tablette.**
Les émojis viennent de la police de l'appareil. Une vieille tablette les dessine autrement, ou pas du tout. Choisissez alors une icône (`mdi:…`) : elle s'affiche partout pareil.

**« Finis d'abord une tâche » s'affiche.**
L'enfant a atteint la limite d'en-cours (3 par défaut). Il finit une tâche, ou un parent change la limite dans les options.

**« C'est tout pour aujourd'hui, reviens demain ! » s'affiche.**
L'enfant a demandé toutes ses envies du jour. Il pourra en demander d'autres demain, ou un parent répond **Pas maintenant** à une demande, ou change la limite dans les options (section 5.6).

**« J'ai une idée » a disparu.**
La boîte à idées est fermée. Rouvrez-la dans les options.

**Un membre ne se supprime pas.**
Il a un historique. Archivez-le : il disparaît des choix, et vous pourrez le réactiver.

**Le capteur des étoiles d'un enfant est visible de tous.**
Dans Home Assistant, chaque compte peut lire toutes les entités. `sensor.kanban_<enfant>_etoiles_semaine` ne donne que le total de la semaine. Si c'est gênant, désactivez l'entité.

**L'interface est-elle en anglais ?**
Oui. Le panneau, la carte murale et les notifications existent en français et en anglais : Paramètres › Options › Langue (section 3.6). Les textes de Home Assistant (ajout de l'intégration, actions, noms des entités) suivent, eux, la langue de Home Assistant, en français ou en anglais.

### 9.3 Dépannage

- **Les journaux** : Paramètres › Système › Journaux. Cherchez `kanban_familial`. Pour plus de détails, lancez l'action `logger.set_level` avec `custom_components.kanban_familial: debug`.
- **La version** : Paramètres › Appareils et services › Kanban familial. Le [journal des versions](../../CHANGELOG.md) dit ce qui change.
- **Les mises à jour** : une nouvelle version apparaît dans Paramètres › Mises à jour. Le Marketplace vérifie le dépôt toutes les 48 heures. Lisez le [journal des versions](../../CHANGELOG.md), faites une sauvegarde, installez, puis redémarrez Home Assistant.
- **Le Marketplace ne voit plus GitHub** : refaites la connexion. Paramètres › Appareils et services › Marketplace, menu ⋮, **Reconfigure** (« Reconfigurer »).
- **Sauvegarde et retour arrière** : les données sont dans `config/.storage/kanban_familial`, compris dans toute sauvegarde de Home Assistant. Faites une sauvegarde avant chaque mise à jour. Revenir en 1.6.0 perd le choix « Elle disparaît le lendemain » (section 6) : les cartes pas faites restent de nouveau en retard. Pour revenir à une version précédente, restaurez-la plutôt que d'installer une ancienne version : voir le [README](../../README.md#sauvegarde-retour-arrière-et-plan-b).
- **Assistants et retour arrière** : avant de revenir en 1.8.x, de désactiver ou de désinstaller le Kanban, décochez « Kanban familial » dans les options du serveur MCP et dans « AI tools » des agents de conversation. Sinon, le serveur MCP et Assist tombent en erreur (« Error preparing LLM API ») : voir le [guide des assistants](assistants.md#8-sécurité-et-vie-privée).
- **La désinstallation** : voir le [README](../../README.md#désinstallation). Les données restent après la suppression ; une réinstallation les retrouve. Les écrans partagés, eux, sont rangés dans les options de l'intégration et disparaissent avec elle : déclarez de nouveau la tablette (section 3.5).
- **Signaler un problème** : ouvrez une [issue](https://github.com/JulienChafraix/kanban-familial/issues), sans prénom réel ni capture de votre maison.

## 10. Parler au Kanban avec un assistant

Depuis la version 1.9.0, un parent peut demander à Claude, à Gemini ou à Assist : « Qu'est-ce que j'ai à faire aujourd'hui ? », « Ajoute "racheter du papier cadeau" pour samedi », « J'ai fini les courses ». Le pas à pas complet, écran par écran, est dans [le guide des assistants](assistants.md). En vidéo : [Brancher un assistant](../modes-operatoires/fr/parents-10-assistant.md).

### 10.1 Activer

1. **Dans le Kanban**, d'abord : Paramètres › **Assistants IA** › allumez **Autoriser les assistants** (éteint par défaut). Choisissez **Lire seulement** ou **Lire et agir**, et les parents qui peuvent s'en servir. Le bloc donne l'adresse à copier et vérifie le serveur MCP. C'est ce premier allumage qui fait apparaître « Kanban familial » dans Home Assistant.
2. **Dans Home Assistant**, ensuite, une fois pour la maison : Paramètres › Système › IA › carte **Model Context Protocol** › **Activer**, puis la roue dentée (**Configurer**). Les options s'affichent en anglais : décochez « Expose all AI tools », cochez « Kanban familial » dans « AI tools », et décochez « Require an administrator account » si un parent n'est pas administrateur ([détails](assistants.md#2-côté-home-assistant--la-prise-mcp)). De retour dans le Kanban, touchez **Vérifier de nouveau**.

![Le bloc « Assistants IA » allumé : « Lire et agir », Claire et Marc cochés, l'adresse à copier, le serveur MCP trouvé, les liens vers les guides](images/10-02-assistants-allumes.webp)

### 10.2 Brancher un assistant

- **Claude** (web, ordinateur, téléphone) : un connecteur personnalisé avec l'adresse `https://…/api/mcp` de votre maison ; Claude Desktop et Claude Code aussi ([Claude](assistants.md#claude)).
- **Gemini CLI**, ou **Antigravity CLI** pour les comptes Google sans licence payante : une commande et un jeton d'accès ([Gemini](assistants.md#gemini)).
- **Assist** : dans l'agent de conversation (Anthropic, Google Gemini, OpenAI, Ollama), cochez « Kanban familial » dans « AI tools » ([Assist](assistants.md#assist)).

### 10.3 Ce qui part chez le fournisseur d'IA

L'assistant envoie à son fournisseur (Anthropic, Google…) ce qu'il lit pour vous répondre : les tâches que votre compte voit (titre, projet, colonne, prénoms des assignés, échéance, motif d'attente), et les noms des projets et des membres. Jamais les avatars, couleurs, comptes HA, téléphones, réglages ni le journal des étoiles ; les tirelires et les envies des enfants seulement si vous allumez **Étoiles et envies des enfants**.

### 10.4 Ce qu'un assistant ne fait jamais

Il ne supprime rien, ne vide pas les archives et ne touche ni aux membres, groupes, projets, réglages, étoiles, modèles ni tâches récurrentes. Avant chaque changement, il montre un aperçu et attend votre « oui ». Il agit avec les droits de votre compte : un enfant n'a pas d'assistant, et une enceinte sans compte ne peut qu'ajouter une idée. Chaque geste, refus compris, est noté dans **Derniers gestes via un assistant**.
