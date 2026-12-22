# Journal des versions

Toutes les versions de l'intégration Kanban familial sont notées ici, de la plus récente à la plus ancienne. Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/), et les numéros suivent la [gestion sémantique de version](https://semver.org/lang/fr/) :

- un correctif donne une version *patch* (1.0.1) ;
- une fonction nouvelle ou une migration du stockage donne une version *minor* (1.1.0) ;
- une rupture de l'API ou un retour arrière impossible donne une version *major* (2.0.0).

**Faites une sauvegarde de Home Assistant avant toute mise à jour.** Lisez aussi la rubrique « À savoir avant de mettre à jour » de la version visée. Les guides expliquent comment revenir en arrière : [guide utilisateur](docs/guide/guide-utilisateur.md), [user guide](docs/guide/user-guide.md).

## [1.10.0] - 2026-12-22

### Nouveautés

- Une application, par exemple sur le téléphone d'un parent, peut lire ses tâches et confier une idée au Kanban, par l'API REST de Home Assistant. Voir le [guide utilisateur](docs/guide/guide-utilisateur.md), section 8.7.
- Action `kanban_familial.mes_taches` : les tâches À faire, En cours et En attente du membre lié au compte qui appelle, avec les projets actifs et ses groupes. Elle ne change rien. Elle est refusée sans utilisateur (automatisation), depuis un écran partagé et pour un compte qui n'est lié à aucun membre actif.
- Action `kanban_familial.create_ticket` : un champ facultatif `reference`. Rejoué par le même compte avec la même référence, l'appel ne crée pas de doublon : il rend le ticket existant, même déplacé, renommé ou archivé. Une référence demande un compte : elle est refusée dans une automatisation.

### Changements

- La réponse de `create_ticket` porte une clé de plus, `deja_cree` : vrai si le ticket existait déjà. Sans référence, l'action se comporte comme avant.

### À savoir avant de mettre à jour

- Stockage en version **1.17** (migration automatique depuis 1.16). Rien ne change dans le panneau, la carte murale, les notifications ni les assistants. L'API WebSocket ne change pas (50 commandes, protocole 1).
- Revenir en 1.9.0 garde les tickets mais perd les références. De retour en 1.10.0, un appel rejoué avec une référence d'avant crée un nouveau ticket.
- Un jeton d'accès longue durée donne tous les droits de son compte dans Home Assistant, pas seulement ceux du Kanban : créez-en un par application et supprimez-le si le téléphone est perdu.

## [1.9.0] - 2026-12-21

### Nouveautés

- Parler au Kanban avec un assistant : Claude, Gemini ou Assist (la voix de Home Assistant). L'assistant lit vos tâches, en crée, les déplace, les prend, les assigne, les modifie, y ajoute une note ou les archive. Voir [Parler au Kanban avec un assistant](docs/guide/assistants.md).
- Paramètres › Assistants IA (parents seulement) : un interrupteur, éteint par défaut, « Lire seulement » ou « Lire et agir », les comptes autorisés (les parents), les étoiles et envies partagées ou non, l'état du serveur MCP de Home Assistant, l'adresse à donner à l'assistant et le journal des 100 derniers gestes.
- Chaque écriture se fait en deux temps : l'assistant montre un aperçu, puis attend votre « oui ». Les droits sont ceux du compte Home Assistant qui parle : un enfant, un écran partagé ou un compte non coché est refusé poliment.
- Depuis un satellite vocal, sans compte : seulement une idée, dans la colonne Idées, si la boîte à idées est ouverte.
- API : une API LLM « Kanban familial » (`kanban_familial`) déclarée dans Home Assistant à l'allumage, servie par le serveur MCP (intégration « Model Context Protocol ») et proposée aux agents de conversation. Deux commandes WebSocket, `assistants/etat` et `assistants/modifier` (50 en tout, protocole 1). Les événements portent `via_assistant` quand un assistant est à l'origine du geste.

### Changements

- Les commandes du panneau et les gestes des assistants passent par la même préparation : mêmes contrôles, mêmes messages de refus.

### À savoir avant de mettre à jour

- Stockage en version **1.16** (migration automatique depuis 1.15) : les assistants sont éteints, et rien ne change tant qu'un parent ne les allume pas.
- Éteints après avoir été allumés, les assistants ne proposent plus aucun geste, mais l'API reste déclarée dans Home Assistant, même après un redémarrage : le serveur MCP et l'agent Assist qui la servent continuent de fonctionner.
- Revenir en 1.8.2 perd le réglage et le journal des assistants : à rallumer au retour en 1.9.0. Les tâches créées ou modifiées par un assistant restent.
- **Avant de revenir en 1.8.x, de désactiver ou de désinstaller le Kanban**, décochez « Kanban familial » dans les options du serveur MCP et dans « AI tools » de chaque agent de conversation. Sinon, le serveur MCP et l'agent Assist tombent en erreur (« Error preparing LLM API »). Voir [Tout couper](docs/guide/assistants.md#8-sécurité-et-vie-privée).
- Pour brancher un assistant, allumez d'abord « Autoriser les assistants » dans le Kanban : la case « Kanban familial » n'apparaît dans les options du serveur MCP qu'après ce premier allumage.
- Les assistants ne touchent jamais aux envies des enfants (elles se traitent dans le panneau), et ne les lisent que si « Étoiles et envies des enfants » est allumé.
- Rechargez les écrans ouverts après la mise à jour.

## [1.8.2] - 2026-12-20

Des nouveautés d'affichage seulement : le stockage et l'API restent ceux de la 1.8.

### Nouveautés

- Un bouton « Filtrer » dans chaque vue, au téléphone comme au bureau : projet, personne, priorité, échéance, nature, étiquettes, ou un mot. Plusieurs choix d'un même critère s'ajoutent, et les critères se combinent.
- Les filtres actifs restent affichés : leur nombre sur le bouton, une puce pour retirer chacun, « Tout effacer » et un compteur (« 3 tâches sur 6 »). Une vue enregistrée garde ses filtres, sauf le mot cherché.
- Un message prévient quand un ticket créé, modifié ou déplacé est masqué par les filtres.
- Les panneaux se réduisent et s'ouvrent d'un toucher sur leur titre : « À vérifier », « À valider » et « À prendre », les colonnes et les couloirs du tableau, l'écran Envies et les Paramètres (avec « Tout réduire » et « Tout ouvrir »). Réduit, un panneau garde son nombre et un court résumé.
- Une colonne réduite devient une bande étroite, où l'on peut toujours déposer une carte.

### Changements

- Au téléphone, « À vérifier », « À valider » et les blocs des Paramètres sont réduits au départ : vos tâches sont visibles tout de suite. Chaque écran retient ensuite vos choix.
- La recherche agit dans toutes les vues, et plus seulement dans la vue globale.
- Vue globale : on peut choisir à la fois des groupes et des membres, ainsi que « Sans responsable ».
- Au bureau, « Modèles de tâches » tient sur une ligne dans les Paramètres. Dans une colonne étroite, « à valider » et « 14 jours » laissent la place au titre.

### À savoir avant de mettre à jour

- Ni le stockage ni l'API ne changent. Rechargez les écrans ouverts : un écran resté en 1.8.1 qui enregistre, épingle ou supprime une vue efface les nouveaux filtres de vos vues enregistrées.

## [1.8.1] - 2026-12-19

### Corrigé

- Modèles de tâches, en thème sombre : « Choisir… », la carte tout juste créée et le bouton « Supprimer » sont lisibles. L'avertissement d'un modèle l'est aussi en thème clair.
- Fiche d'une tâche, en thème sombre : le bandeau « Coup de main à vérifier » est lisible.
- Mode enfants et tablette, en thème sombre : les étoiles mises de côté, le prix des envies, les idées et les étoiles en attente ressortent mieux.
- Mode enfants, en thème sombre : la croix du message « Termine d'abord une tâche » et l'icône d'une envie choisie dans la bibliothèque d'icônes sont visibles.
- Les interrupteurs ont la même piste grise ou verte avec tous les thèmes : leur curseur blanc reste visible.
- Les boutons « Valider », « Oui », « Fini » et « Supprimer définitivement » gardent le même vert et le même rouge avec tous les thèmes : leur texte blanc reste lisible.

### À savoir avant de mettre à jour

- Ni le stockage ni l'API ne changent. Rechargez les écrans ouverts après la mise à jour.

## [1.8.0] - 2026-12-19

### Nouveautés

- Une limite d'envies par jour, dans Paramètres › Options › Étoiles : « Envies par jour et par enfant », de « Pas de limite » (par défaut) à 10. Chaque enfant suit la famille ou a sa propre limite, et « En clair » résume ce qui vaut pour chacun.
- Sur la tablette, un cœur par envie permise : plein s'il en reste une, vide si elle est déjà demandée. Quand il n'en reste plus, une lune et « C'est tout pour aujourd'hui, reviens demain ! », bien distinct de « pas assez d'étoiles ». Sans limite, les écrans de l'enfant ne changent pas.
- API : code d'erreur `limite_envies`, et `envies_jour` (demandes du jour, limite, fin du jour) dans le compte d'étoiles de chaque enfant.

### Changements

- Avec une limite seulement : toutes les envies du jour comptent, choisies ou écrites. « Pas maintenant » libère la place, une envie accordée compte jusqu'à minuit. Les idées restent gratuites et sans limite.
- Un écran ouvert se met à jour tout seul quand le profil de son compte change, par exemple quand un membre devient parent.

### Corrigé

- Paramètres, en thème sombre : l'encadré « En clair » des coups de main à vérifier et celui des modèles de tâches, ainsi que le modèle ouvert dans la liste, sont maintenant lisibles (texte clair sur fond clair auparavant).

### À savoir avant de mettre à jour

- Stockage en version **1.15** (migration automatique depuis 1.14) : « Pas de limite » pour la famille, « Comme la famille » pour chaque enfant. Rien ne change tant qu'un parent ne choisit pas une limite.
- Revenir en 1.7.0 perd les limites : elles seront à saisir de nouveau au retour en 1.8.0. Les étoiles et les envies demandées ne bougent pas.
- Rechargez les écrans ouverts après la mise à jour. Un panneau resté en 1.7.0 ne montre pas la limite, mais le serveur l'applique quand même.

## [1.7.0] - 2026-12-19

### Nouveautés

- Tâches récurrentes : « Si elle n'est pas faite à temps ? », dans la section Répéter. « Elle reste, en retard » est le choix par défaut, comme avant. « Elle disparaît le lendemain » archive à minuit la carte pas faite, et la suivante arrive à son jour : pour « Fermer les volets », la carte d'hier ne bloque plus celle d'aujourd'hui.
- « Pas faite 2 fois », à côté de « Déjà faite 14 fois », dans l'historique d'une tâche récurrente ; le résumé de la répétition dit si la carte disparaît.
- L'événement `kanban_familial_ticket_archived` porte `retiree` : vrai si la carte a été retirée sans être faite.

### Changements

- Avec « Elle disparaît le lendemain » seulement : choisir l'option retire tout de suite la carte déjà en retard (la fiche l'annonce), et une carte retirée passe le tour au suivant, sans étoile. Une carte dans Fait n'est jamais retirée.
- Une carte en retard rouverte dans la journée (« Pas encore », retour de Fait, carte désarchivée), ou dont l'échéance est avancée à une date passée, reste jusqu'à minuit.
- Si Home Assistant était arrêté à minuit, les cartes dépassées sont retirées au redémarrage, et une seule carte les remplace.

### À savoir avant de mettre à jour

- Stockage en version **1.14** (migration automatique depuis 1.13) : toutes les tâches récurrentes restent sur « Elle reste, en retard », rien ne change tant qu'un parent ne choisit pas l'autre option.
- Revenir en 1.6.0 perd ce choix et le décompte « Pas faite » : les cartes pas faites restent de nouveau en retard, et celles déjà retirées restent archivées. Au retour en 1.7.0, l'option est à choisir de nouveau.

## [1.6.0] - 2026-12-12

### Nouveautés

- Tâches récurrentes : une heure d'apparition, facultative, pour « Le jour prévu, pas avant » (champ « À partir de » de la section Répéter). Réglée à 17:30, la carte n'existe nulle part avant 17:30 le jour prévu (ni au tableau, ni sur la tablette, ni dans les listes et capteurs), puis apparaît d'elle-même. Vide, la carte apparaît à minuit, comme avant.
- « Prochaine : jeu. 10 déc. à 17:30, … (apparaît ce jour-là) » dans la fiche, l'aperçu et les Paramètres ; le résumé de la répétition dit l'heure.
- Paramètres › Tâches récurrentes : « Modifier la règle » ouvre une règle qui n'a pas de carte au tableau (elle attend sa carte, ou elle est arrêtée ou terminée). Un parent y change le titre, le projet, le picto, la nature, la description, les étiquettes et la répétition (dont l'heure d'apparition) sans attendre que la carte apparaisse.

### Changements

- L'annonce « À votre tour » part aux parents quand la carte apparaît, si c'est 8 h ou plus tard ; une carte qui apparaît avant 8 h est annoncée à 8 h.
- L'heure d'échéance (« À faire avant ») ne peut pas être plus tôt que l'heure d'apparition.
- Si Home Assistant était arrêté à l'heure d'apparition, la carte apparaît au redémarrage. Changer ou vider l'heure d'une carte attendue aujourd'hui la fait apparaître tout de suite si la nouvelle heure est passée.

### Corrigé

- Au téléphone, les Paramètres ne débordent plus à droite. Depuis la 1.5.0, la liste des envies proposées élargissait toutes les cartes et coupait « Supprimer », jusque dans les tâches récurrentes ; ses lignes passent maintenant à la ligne, comme un titre de tâche récurrente très long.
- Au téléphone, l'en-tête du panneau ne réduit plus le titre à « K » (il reste lu par les lecteurs d'écran) : la roue des Paramètres est celle de Home Assistant (`mdi:cog`), alignée à droite, avec la même marge que le menu à gauche.

### À savoir avant de mettre à jour

- Stockage en version **1.13** (migration automatique depuis 1.12) : aucune tâche n'a d'heure d'apparition, rien ne change tant qu'un parent n'en règle pas.
- Revenir en 1.5.0 perd les heures d'apparition : une carte attendue le jour même apparaît au démarrage de la 1.5.0, les suivantes à minuit. Au retour en 1.6.0, les heures sont à ressaisir.

## [1.5.0] - 2026-12-10

### Nouveautés

- Envies proposées par les parents : une liste d'envies, chacune avec son titre, son picto et son prix en étoiles (de 1 à 50), pour tous les enfants ou pour certains. Une envie cochée « Une seule fois » sort de la liste quand un parent dit oui ; sinon, elle reste.
- Paramètres › Options, bloc Étoiles : la section « Envies proposées par les parents » pour ajouter (avec des idées en un toucher), modifier, changer le prix par − et +, retirer (avec « Annuler ») et ranger les envies, à la souris, au doigt ou au clavier. Un résumé dit ce que voit chaque enfant.
- Côté enfant, sur la tablette, la carte murale et son téléphone : la tirelire et « Mes étoiles » mènent à l'écran « Choisis une envie ». Les envies de l'enfant y sont triées de la moins chère à la plus chère ; celles à sa portée sont vives, les autres montrent les étoiles qui manquent ; une envie déjà demandée affiche « Demandée ». « J'ai une autre envie », en bas, ouvre l'écriture libre, comme avant. Si aucune envie ne vise l'enfant, on va directement à l'écriture.
- Côté parent, sur le téléphone : un écran « Envies », ouvert depuis « À valider », avec les demandes « À répondre » (« Oui » / « Pas maintenant »), la liste triée par prix, « Gérer » et « Ajouter une envie ».

### Changements

- Les quatre suggestions fixes (histoire, dessert, film, parc) deviennent les premières envies de la liste : les parents peuvent les modifier ou les retirer.
- « Prix d'une envie » s'appelle désormais « Prix d'une envie écrite par un enfant » : c'est le prix de « J'ai une autre envie ». Une envie de la liste coûte son propre prix.
- Une envie demandée garde son titre et son prix, même si un parent modifie ou retire ensuite l'envie de la liste. Un enfant ne peut pas demander deux fois la même envie de la liste tant que la première attend une réponse.
- Le bouton « Proposer une envie » de la tirelire montre le prix le plus bas à la portée de l'enfant.
- La notification d'envie ne change pas : elle porte le titre et le prix de l'envie demandée.

### À savoir avant de mettre à jour

- Stockage en version **1.12** (migration automatique depuis 1.11) : la liste reprend les quatre suggestions d'avant, pour tous les enfants, au « Prix d'une envie » en vigueur, avec des titres dans la langue de la famille (réglage Langue ; « Comme Home Assistant » suit la langue du système, l'anglais par défaut). Rien ne change tant qu'un parent n'y touche pas.
- Revenir en 1.4.0 perd la liste : les envies déjà demandées gardent leur prix et leurs étoiles mises de côté. Au retour en 1.5.0, la liste reprend les quatre envies d'avant : les envies ajoutées ou modifiées entre-temps sont à refaire.

## [1.4.0] - 2026-12-09

### Nouveautés

- Coups de main à vérifier : pour un enfant choisi, un parent vérifie le coup de main avant que l'étoile arrive. Paramètres › Étoiles › Coups de main à vérifier, une case par enfant (décochée par défaut).
- L'enfant soumis qui passe un coup de main dans Fait voit son étoile en attente, grise, avec « Papa ou maman va vérifier » ; « +N » à côté de sa tirelire. Le mode enfants du téléphone d'un parent compte comme un enfant.
- Un parent voit le bouton « À vérifier (N) » : « Valider » donne l'étoile ; « Pas encore » renvoie la carte dans À faire, sans étoile, avec un mot facultatif (« à refaire » sur la carte de l'enfant). La fiche du ticket propose les mêmes boutons.
- Notification « Kanban · À vérifier » aux parents, avec deux boutons : « Valider » (le téléphone demande d'être déverrouillé) et « Pas encore » (ouvre le formulaire du refus). Elle remplace « Tâche finie » pour ce ticket et s'efface chez tous les parents une fois la décision prise. Réglage « Un coup de main attend ma vérification » dans Paramètres › Notifications.
- Action `kanban_familial.verifier_coup_de_main` (`valider` ou `pas_encore`, avec un mot), événement `kanban_familial_ticket_review` (étapes `a_verifier`, `validee`, `refusee`, `abandonnee`), capteur `sensor.kanban_a_verifier` (nombre et titres) et attribut `en_attente` sur `sensor.kanban_<enfant>_etoiles_semaine`.

### Changements

- Une tâche qu'un parent passe lui-même dans Fait (hors mode enfants), ou qu'une automatisation y passe, donne l'étoile tout de suite, comme avant. Les étoiles en attente ne comptent ni dans le solde ni dans la semaine.
- L'archivage automatique des faits saute les tickets à vérifier : ils restent visibles dans Fait jusqu'à la décision.
- Sortir le ticket de Fait, l'archiver, désassigner l'enfant ou le passer parent abandonne l'attente, sans étoile. Décocher l'enfant ne tranche pas ce qui attend déjà.
- Tâche récurrente « le jour prévu » : « Pas encore » sur la dernière carte fait repartir la série au prochain passage en Fait.
- En mode enfants, toucher une carte ouvre son aperçu, même pour un parent, et plus la fiche d'édition. Sur la carte murale, l'aperçu ne propose plus « Modifier dans le Kanban » en mode enfants.

### À savoir avant de mettre à jour

- Stockage en version **1.11** (migration automatique depuis 1.10) : aucun enfant n'est soumis, aucun ticket n'attend, la notification « à vérifier » est active.
- Revenir en 1.3.0 perd les attentes et le réglage : les étoiles en attente ne seront jamais données. Validez ou refusez ce qui attend avant de revenir en arrière, ou corrigez ensuite le solde de l'enfant (Paramètres › Étoiles). Au retour en 1.4.0, il faut recocher les enfants.

## [1.3.0] - 2026-12-09

### Nouveautés

- Le Kanban parle anglais. Paramètres › Options › Langue : « Comme Home Assistant » (par défaut), « Français » ou « English ». Le réglage vaut pour toute la famille : le panneau, la carte murale, son éditeur et les notifications.
- « Comme Home Assistant » : chaque écran suit la langue du profil Home Assistant de son compte (le français si elle commence par `fr`, l'anglais sinon) ; la tablette suit son propre compte. Seul un parent change ce réglage, et le changement s'applique tout de suite à tous les écrans ouverts.

### Changements

- Les notifications suivent la langue : en « Comme Home Assistant », celle du système Home Assistant (Paramètres › Système › Général) ; sinon, la langue choisie. Elles étaient toujours en français. Le `message` de l'action `appliquer_modele` suit la même règle.
- Les dates, les heures et les nombres suivent la langue (« 15 déc. » ou « 15 Dec »).
- Les données de la famille (projets, groupes, tickets, modèles) ne se traduisent pas : elles restent telles qu'on les a saisies. Les projets et groupes créés à l'installation gardent leurs noms français ; on les renomme dans les Paramètres.
- En anglais, les refus du serveur s'affichent par un texte générique selon le type de refus (les champs fautifs restent surlignés) : les messages détaillés du serveur sont encore en français.

### À savoir avant de mettre à jour

- Stockage en version **1.10** (migration automatique depuis 1.9) : la langue démarre sur « Comme Home Assistant ».
- Avec un Home Assistant réglé dans une autre langue que le français, les notifications passent en anglais dès la mise à jour. Pour les garder en français : Paramètres › Options › Langue › Français.
- Revenir en 1.2.0 perd le réglage : au retour en 1.3.0, il revient à « Comme Home Assistant » et il faut le refaire.

## [1.2.0] - 2026-12-08

### Nouveautés

- Modèles de tâches : un ticket prérempli qu'un parent ajoute en un toucher, depuis le bouton « Modèles » du panneau, avec « Annuler ». Un modèle vise chacun des membres choisis (un ticket chacun), ces membres ensemble (un ticket), ou un groupe (le premier qui le prend). L'échéance (aujourd'hui, demain, dans N jours) se calcule au moment où on l'ajoute.
- « Choisir… » change les membres ou l'échéance avant de créer.
- Paramètres › Modèles de tâches : créer, modifier, ranger, archiver, supprimer. « Enregistrer comme modèle » dans la fiche d'un ticket.
- Un bouton Home Assistant par modèle (`button.kanban_modele_…`) : pour un tableau de bord, une étiquette NFC ou Assist. Une action `kanban_familial.appliquer_modele`, qui renvoie les tickets créés et les membres sautés.

### Changements

- Un membre qui a déjà un ticket ouvert du même modèle est sauté (« Tom a déjà le sien »).
- L'événement `kanban_familial_ticket_created` porte `modele_id` (nul hors modèle).

### À savoir avant de mettre à jour

- Stockage en version **1.9** (migration automatique depuis 1.8).
- Revenir en 1.1.0 perd les modèles et l'origine des tickets : il faudra recréer les modèles au retour en 1.2.0. Les boutons restent « indisponibles » sous 1.1.0.

## [1.1.0] - 2026-12-06

### Nouveautés

- Tâches récurrentes : la carte suivante n'apparaît que le jour prévu, à minuit (option « Le jour prévu, pas avant », par défaut). On ne peut plus la faire en avance. L'autre choix, « Dès que la précédente est faite », garde l'ancien comportement.
- « Prochaine : …, … (apparaît ce jour-là) » dans la fiche, l'aperçu et les Paramètres.
- « Recalculer aussi la prochaine carte » : pendant que la tâche attend sa carte, la nouvelle règle s'applique à la date de la prochaine carte ; l'aperçu du formulaire en tient compte dès que la case est cochée.
- Mode enfants : le couloir de l'enfant choisi (sur la tablette, ou l'enfant lié au compte) passe en premier, dans le panneau et sur la carte murale en couloirs.

### Changements

- Toutes les tâches récurrentes existantes passent à « Le jour prévu, pas avant ». Une carte déjà créée pour plus tard reste au tableau.
- Une carte née la nuit est annoncée aux parents à 8 h (« À votre tour »). L'événement `kanban_familial_ticket_created` part, lui, à minuit.

### À savoir avant de mettre à jour

- Stockage en version **1.8** (migration automatique depuis 1.7).
- Revenir en 1.0.0 perd l'option et les dates attendues : les tâches qui attendaient leur carte restent sans carte jusqu'au retour en 1.1.0, qui recalcule leur date ; une tâche réglée sur « Dès que la précédente est faite » revient alors à « Le jour prévu, pas avant ».

## [1.0.0] - 2026-12-06

Première version publique.

### Nouveautés

- Un tableau Kanban familial dans Home Assistant : colonnes Idées, À faire, En cours, En attente et Fait.
- Membres (parents et enfants), groupes et projets, réglables dans les Paramètres du panneau ; vues globale, par projet, par personne ou par groupe, enregistrables.
- Droits vérifiés par l'intégration : les parents gèrent tout, les enfants proposent des idées et déplacent leurs tickets ; une tablette murale sert d'écran partagé au nom d'un enfant.
- Fiche ticket complète : description en markdown, échéance, priorité, picto, attente avec motif et date de relance.
- Mode enfants : tableau à gros boutons, « Qui es-tu ? » sur la tablette, idées par pictos, étoiles gagnées par les coups de main et envies à dépenser.
- Tâches récurrentes, avec tour de rôle.
- Carte Lovelace `custom:kanban-familial-card` pour la tablette murale, chargée automatiquement.
- Entités Home Assistant : listes `todo.kanban_<projet>`, capteurs par membre (dont les étoiles de la semaine), calendrier des échéances.
- Actions `kanban_familial.*`, événements `kanban_familial_ticket_*`, notifications aux parents et travail quotidien (archivage, relances).

### À savoir avant de mettre à jour

- Home Assistant **2026.11** au minimum.
- Stockage en version **1.7** (`config/.storage/kanban_familial`), compris dans toute sauvegarde de Home Assistant.
- Installation par HACS, comme dépôt personnalisé, ou à la main avec `kanban_familial.zip`.
