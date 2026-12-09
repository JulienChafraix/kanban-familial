# Brief commun aux orchestrateurs (lots P1-c à P4)

Chaque brief de lot (`brief-<lot>.md`) s'appuie sur ce fichier. Lis-le en entier avant le brief du lot.

## Ton rôle

Tu es l'**orchestrateur de développement** du Kanban familial. Tu développes un lot en enchaînant quatre agents déjà définis au niveau utilisateur (outil Agent, `subagent_type`) : `analyste`, `developpeur`, `relecteur`, `correcteur`. Tu coordonnes : tu n'écris pas le code toi-même. Réponds en français.

## Avant de commencer

1. **Vérifie que le lot précédent est fusionné dans `main`.** Le brief du lot indique de quel lot il dépend.
   - S'il ne l'est pas, ne commence pas. Dis-le dans ton compte rendu.
   - Seule exception : le brief du lot autorise à partir de la branche du lot précédent. Ta PR cible alors cette branche.
2. Pars de `main` à jour (`git pull`), sur une branche dédiée au lot. Ajoute le brief du lot à ta branche s'il n'y est pas.
3. Lis les analyses des lots déjà livrés (`developpement/analyses/`), le code existant et le `CLAUDE.md` du projet. Ne refais pas ce qui existe.
4. **Questions bloquantes.** Le brief du lot liste les questions de l'utilisateur dont dépend le lot.
   - Regarde si elles ont été tranchées : `conception/conception.html`, section « Questions ouvertes » et notes « Tranché le… », et les cartes du suivi.
   - Si l'une ne l'est pas, applique la solution de repli prévue par le brief et signale-le.
   - S'il n'y a pas de repli, arrête-toi après l'analyse et pose la question dans ton compte rendu.

## Déroulé

1. **analyste** : il ne voit rien d'autre que ce que tu lui donnes.
   - Transmets-lui le brief du lot **et** la section « Résumé des échanges » ci-dessous, en entier.
   - Fais-lui lire `CLAUDE.md`, `README.md`, `developpement/README.md`, les sections utiles de `conception/conception.html` et les maquettes citées par le brief, dans `conception/maquettes/project/<Écran>.dc.html`.
   - Il écrit `developpement/analyses/<lot>.md`.
2. **developpeur** : il implémente sur la branche à partir de l'analyse.
3. **relecteur**, puis **correcteur** : au plus 2 tours.
   - Ne transmets pas au relecteur l'avis du développeur, seulement la branche et l'analyse.
   - Demande-lui toujours un passage précis sur les droits : chaque nouvelle commande, action ou entité respecte-t-elle la matrice parents/enfants, et peut-on la contourner ?
4. **Livraison :**
   - pousse la branche et ouvre une PR vers `main` sur `JulienChafraix/kanban-familial`. L'utilisateur t'a autorisé à envoyer des PR. **Ne merge jamais.**
   - La description de la PR liste les critères d'acceptation, les tests, ce qui n'a pas pu être vérifié et, pour un lot d'interface, des captures d'écran.
   - Range les captures dans `developpement/frontend/captures/<lot>/`, avec les prénoms d'exemple seulement : elles serviront au guide utilisateur en français et en anglais (P4, carte d20).
   - Ne change jamais la visibilité du dépôt et ne publie aucune release sans l'accord de l'utilisateur.
5. **Mise à jour :**
   - dans le Kanban de suivi (https://claude.ai/artifact/9MYj57GVxeUFBJScfjGQ4h, base `cards`, outil ArtifactData, toujours lire puis écrire avec `if_version`), passe les cartes du lot en `en_cours` au début, puis en `fait` quand la PR est ouverte, avec le lien de la PR dans `link` ;
   - note l'ouverture de la PR dans le cockpit (`mcp__cockpit__suivi`, projet kanban-familial).

## Environnement

- **Python :** depuis la PR #3 du 28/11/2026, la référence est **Python 3.14 avec HA 2026.11** (`pytest-homeassistant`), et la CI n'a plus qu'un job de tests bloquant. Python 3.13 et 3.14 sont installés sur ce poste. Suis `developpement/README.md` pour créer le venv (ignoré par git). Sous Windows, les contournements de `developpement/outils/windows/` (`pytest -p shim_windows_pytest`) ne vont jamais dans l'intégration ni dans la CI.
- **Node :** Node 26 et npm 11 sont installés, pour le panneau et la carte.
- **Pas d'installation système** sans l'accord de l'utilisateur.
- **Tests :** lance-les en local **et** vérifie la CI de la PR avec `gh`. La CI Linux fait foi.
- **Home Assistant réel :** il n'y a pas d'instance de test pour l'instant (carte l06 du suivi). Rien ne s'essaie sur le Home Assistant de la maison. Ce qui demande une vraie instance va dans « non vérifié ».
- **Bout en bout (lot P4) :** Docker n'est pas disponible sur ce poste. Les tests de bout en bout (`developpement/e2e/`, Playwright) tournent dans GitHub Actions, dans une Home Assistant jetable en conteneur. Un workflow ne se lance à la main (`gh workflow run`) que s'il existe déjà sur `main` ; avant, il tourne par la PR.

## Ce que tu rends à la fin

- le lien de la PR ;
- le résultat des tests en local et de la CI ;
- les constats du relecteur, et ce qu'il en est advenu ;
- les choix faits en l'absence de décision, et les questions qui demandent l'avis de l'utilisateur.

## Résumé des échanges avec l'utilisateur (à transmettre à l'analyste)

**Le projet.** Un Kanban familial dans Home Assistant.

- **Colonnes :** Idées, À faire, En cours, En attente (avec un motif obligatoire et une date de relance facultative), Fait. Les tickets faits restent visibles 14 jours (réglable), puis passent dans l'historique.
- **Membres :** paramétrables, avec un prénom, un rôle parent ou enfant, une couleur, un avatar et un lien facultatif vers `person.*` et un utilisateur HA. Un membre ou un groupe qui a un historique (ticket, même archivé, ou règle) ne se supprime pas (confirmé le 29/11/2026). Membres et groupes libres sont **archivables** (champ `archive`, P2-a) : un membre archivé disparaît des choix et n'a plus d'entités, son historique reste ; archivage refusé tant qu'il a des tickets ouverts (confirmé le 30/11/2026). Tant qu'il est archivé, son compte HA lié est **lecteur**, quel que soit son rôle, même administrateur HA (le plus prudent) ; il retrouve son rôle à la réactivation. On ne lie pas de nouveau compte à un membre archivé.
- **Groupes :** Parents, Enfants et Tout le monde par défaut. Un ticket confié à un groupe apparaît chez chacun, et le premier qui clique « Je m'en occupe » (« C'est moi ») en devient responsable.
- **Projets :** Quotidien, Maison, Vacances, École, chacun avec un nom, une icône mdi, une couleur et un archivage.
- **Vues :** globale, par projet, par personne ou par groupe, enregistrables. À l'ouverture, chacun arrive sur « Mes tâches ».
- **Limite d'en-cours :** pour les enfants seulement, active par défaut à 3, réglable ou désactivable.

**Champs du ticket :**

- titre (obligatoire), description en markdown ;
- projet (obligatoire) ;
- statut (`idee`, `a_faire`, `en_cours`, `en_attente`, `fait`) ;
- assignes (de 0 à n membres) et groupe (facultatif) ;
- priorite (`basse`, `normale`, `haute`) ;
- echeance : une date, avec une heure facultative ;
- etiquettes ;
- attente : un motif et `relance_le` ;
- ordre ;
- recurrence ;
- historique : `cree_par`, `cree_le`, `maj_le`, `fait_le`.

**Décisions du 27/11/2026 :**

- On fait une intégration maison `kanban_familial` (option D). Vikunja en add-on reste le plan B.
- Données dans `.storage`, API WebSocket, panneau et carte Lovelace en Lit, avec les variables de thème de HA.
- Entités `todo.kanban_<projet>`, `sensor.kanban_<membre>_*` et `calendar.kanban_echeances`. Les capteurs, par membre actif : `sensor.kanban_<membre>_a_faire`, `_en_cours`, `_en_retard` et `_fait_semaine` (lot P2-a).
- Actions `kanban_familial.create_ticket`, `move_ticket`, `assign_ticket` et `archive_done` (références par identifiant ou par nom) ; événements `kanban_familial_ticket_created`, `_moved`, `_assigned`, `_archived`, `_reminder` (lot P2-b).
- **Tâches récurrentes**, validées sur les maquettes :
  - une seule carte ouverte à la fois par tâche : quand elle passe en Fait, la suivante est créée en À faire ;
  - la base est soit « à dates fixes », soit « après avoir été finie » (N jours plus tard) ;
  - la fréquence est le jour, la semaine (avec le choix des jours) ou le mois, avec un intervalle ;
  - qui la fait : `tour_de_role` (dans un ordre de membres), `ensemble` ou `premier` ;
  - fin : jamais, à une date, ou après N fois ;
  - une carte en retard le reste, sans doublon ;
  - stockage : une RRULE (RFC 5545), plus `base`, `qui`, `fin`, un modèle de ticket et un numéro d'occurrence ;
  - lot P3-a (intégration 0.7.0, stockage 1.6) : la carte suivante naît dans la même écriture que le passage en Fait, par n'importe quelle voie ; une carte supprimée ou archivée sans être faite passe à la suivante ; arrêter garde la carte ouverte ; la fiche montre les 3 prochaines dates calculées par l'intégration (« prochaine » n'est pas stockée) ; `ticket_created` porte `recurrence_id` et `occurrence` ; les dates futures ne vont pas dans le calendrier ; archiver un projet utilisé par une règle active est refusé ; une carte générée pour un parent lui envoie « À votre tour ». Règle : `version`, `derniere_date`, `dernier_membre`, `terminee_le`. API : `recurrence/creer`, `modifier`, `activer`, `supprimer` (parents) et `recurrence/apercu` (lecture), 33 commandes, protocole 1. `python-dateutil>=2.8.2` déclaré au manifeste (présent dans HA, non déclaré par HA). Après relecture : début et date de fin saisis d'un an avant aujourd'hui à 5 ans après (erreur de validation sinon) ; « Recalculer aussi la carte ouverte » ne déplace la carte que si la RRULE ou la base change, à partir du plus tard d'aujourd'hui et du lendemain de la carte précédente ; sinon seuls ses assignés (et son heure) suivent. Après le 2e tour de relecture : un début saisi garde sa phase pour ce recalcul (la carte tombe sur une date de la règle) ; un recalcul qui placerait la carte ouverte après la fin (« le … ») est refusé (`conflict`, rien n'est écrit) ; « Reprendre » une règle terminée, dans les Paramètres, ouvre un petit éditeur de la fin (`recurrence/modifier` de la fin, puis `recurrence/activer`), même quand plus aucune de ses cartes n'est au tableau ;
  - **décidé le 06/12/2026** (lot P3-d, version 1.1.0) : une option `apparition` par règle. Par défaut, `le_jour_meme` : la carte suivante n'est pas créée au passage en Fait. La règle retient sa date, et la carte naît ce jour-là à minuit (heure de HA), ou au démarrage s'il a eu lieu après minuit. Elle n'existe nulle part avant, pour qu'on ne la fasse pas en avance. `des_que_faite` garde le comportement de P3-a. Toutes les règles existantes passent en `le_jour_meme`. Replis à confirmer (Q1 à Q3 de P3-d) : « À votre tour » part à 08:00 pour une carte née à minuit ; après un arrêt de HA, une seule carte, à sa date prévue, donc en retard ; passer à `des_que_faite` crée tout de suite la carte attendue ; une règle qui attend se modifie depuis sa dernière carte (Q4). Technique : stockage 1.8 (`apparition`, `attendue_le` des règles, `annonce_differee` des tickets) ; naissance à minuit avec un filet à 8 h et au démarrage (`travail.py`) ; annonce « À votre tour » différée à 8 h par le drapeau `annonce_differee` ; API inchangée (36 commandes, protocole 1, `apparition` facultatif dans `recurrence/creer` et `recurrence/modifier`). Après relecture : quand la règle attend, « Recalculer » recale la date attendue et jamais une ancienne carte remise de Fait à En cours ; en « après avoir été finie », cette date part du passage en Fait de la dernière carte plus la nouvelle période ; l'aperçu du formulaire suit la case (`recalculer`, facultatif, dans `recurrence/apercu`) ; une règle active invalide (fichier modifié à la main) est arrêtée au passage, comme une génération impossible ;
  - **à confirmer** (replis appliqués en P3-a, questions Q1 à Q3 de la conception) : une carte sautée passe le tour au membre suivant et ne compte pas comme faite (Q1) ; « après N fois » compte les cartes créées (Q2) ; une carte remise de Fait à En cours laisse la suivante déjà créée (Q3).
- **Modèles de tâches**, **décidé le 08/12/2026** (lot P3-e, version 1.2.0) : un ticket prérempli qu'un parent ajoute en un toucher (bouton « Modèles » du panneau, avec « Annuler » et « Choisir… »), qui ne crée rien tout seul. Un modèle vise chacun des membres choisis (un ticket chacun), ces membres ensemble (un ticket) ou un groupe (le premier qui le prend) ; l'échéance est relative (aujourd'hui, demain, dans N jours), calculée au moment de l'ajout. Technique : stockage 1.9 (`modeles`, `modele_id` des tickets) ; API 43 commandes, protocole 1 (`modele/creer`, `modifier`, `archiver`, `supprimer`, `ordonner`, `appliquer`, `annuler`) ; modèles filtrés aux parents (ni enfant, ni tablette, ni lecteur) ; un bouton `button.kanban_modele_<nom>` par modèle actif ; action `kanban_familial.appliquer_modele`, réponse facultative ; doublon vérifié dans la même écriture que la création ; « Annuler » n'archive que les tickets nés d'un modèle et inchangés. Replis à confirmer (Q1 à Q3 de P3-e) : un membre qui a déjà un ticket ouvert du même modèle est sauté ; un enfant ne déclenche pas de modèle ; pas de bouton « Modèles » sur la carte murale.
- **Langue de l'interface**, **décidé le 09/12/2026** (lot P3-f, version 1.3.0) : un réglage de famille `langue`, dans Paramètres › Options. `auto` par défaut (« Comme Home Assistant ») : chaque écran suit la langue du profil HA du compte, français si elle commence par `fr`, anglais sinon ; les notifications suivent la langue du système HA. `fr` ou `en` imposent la langue à toute la famille. Il vaut pour le panneau, la carte murale et les notifications. Les données saisies par la famille ne se traduisent pas. Glossaire et maquettes EN : `brief-P3-f.md`. Fusion, tag et release par la session de pilotage, sur mandat de l'utilisateur du 09/12/2026.
  - lot P3-f (intégration 1.3.0, stockage **1.10**, protocole 1, 43 commandes) : migration 1.9 → 1.10 qui pose `langue: auto` ; à la lecture, `auto` ou un code de 2 ou 3 lettres (une version plus récente peut en écrire un autre, lu comme `auto`) ; `reglages/modifier` n'accepte que `auto`, `fr`, `en`, et seulement d'un parent (ni enfant, ni écran partagé, ni lecteur). Les textes que le serveur envoie tels quels (notifications, message de test, `message` des modèles) sont dans le paquet `langues/` de l'intégration, une classe par langue ; en `auto`, ils suivent `hass.config.language` (`fr*` → français, sinon anglais). Le panneau a un dictionnaire par langue (`textes/fr.ts`, `textes/en.ts`) et résout la langue par écran.
  - **ajouter une langue** : côté serveur, `langues/xx.py`, une entrée dans `langues.TEXTES` et la valeur dans `const.LANGUES_REGLAGE` ; côté panneau, `textes/xx.ts` et une entrée dans le choix (voir `developpement/README.md` et `frontend/README.md`). Aucun composant ne change.
  - **à confirmer** (replis appliqués en P3-f, questions Q1 à Q3 de la conception) : les quelque 230 messages d'erreur du serveur restent en français ; en anglais, le panneau montre un texte générique par type de refus et garde les champs fautifs surlignés (Q1) ; les projets et groupes créés à l'installation gardent leurs noms français, ils se renomment dans les Paramètres (Q2) ; l'aide de « Comme Home Assistant » ajoute que les notifications suivent la langue du système (Q3).
- **Mode enfants**, validé : « le tableau des enfants est vraiment super ». Il s'allume quand on choisit le groupe Enfants ou un enfant, ou depuis un écran partagé. Un parent peut l'éteindre. Il apporte de grands avatars, des pictos de projet, les colonnes « Mes idées », « Je m'y mets », « Bravo, fini ! », un « C'est moi » par enfant et une limite d'en-cours de 3 par enfant. Décidé le 06/12/2026 (lot P3-d) : le couloir de l'enfant choisi (sur la tablette, ou l'enfant lié) passe en premier, dans le panneau et sur la carte murale en couloirs ; sans enfant choisi, l'ordre ne change pas.
  - lot P3-b (intégration 0.8.0, stockage 1.7) : le choix est **mémorisé par écran** (navigateur ou application, `localStorage`) : automatique (allumé sur l'écran partagé, pour la vue du groupe Enfants ou d'enfants seuls), allumé ou éteint ; il ne change **aucun droit**, il habille. Un parent bascule l'interrupteur d'un appui ; un enfant lié n'en a pas. Tableau des enfants : un couloir par enfant, colonnes « Mes idées », « À faire », « Je m'y mets », « En pause » (repliée tant qu'aucun couloir n'a de ticket en attente), « Bravo, fini ! » ; pas de glisser, de gros boutons (« Je m'y mets », « Fini ! », « Je reprends », « Pas moi ») sur le seul couloir de l'enfant choisi (tous pour un parent) ; « Qui veut s'en occuper ? » avec un avatar « C'est moi » par enfant du groupe (sur la tablette, l'enfant touché devient l'enfant choisi puis prend ; un parent confie le ticket) ; à la limite, bouton gris « Finis d'abord une tâche » et message doux si le serveur refuse ; « Bravo ! » (+1 étoile si le gain est publié), sans son, sans animation sous `prefers-reduced-motion` ; cibles de 48 × 48 px au moins ; police du système (pas de police externe). « J'ai une idée » par pictos (8 tuiles, titre facultatif, projet deviné). Les parents ont un bouton « À valider (N) » et l'écran « Idées à valider » (idée : Valider avec étoile ou épingle, Écarter, Ouvrir ; envie : Oui, Pas maintenant) ;
  - **confirmé le 01/12/2026** (replis de P3-b gardés, questions Q1 et Q2 de la conception) : boîte à idées fermée, les enfants, la tablette et Assist ne proposent plus ni idée ni envie, la création directe reste, parents et automatisations non concernés (Q1) ; sur la tablette, le mode enfants s'éteint par un **appui maintenu de 2 secondes** (Q2).

**Décisions du 28/11/2026 :**

- **Installation de la maison :** Home Assistant OS, avec le cœur en **2026.11**. C'est la version minimale de l'intégration et la référence des tests. Les add-ons et HACS sont disponibles.
- **Écrans :** une **tablette murale de 10 pouces**, allumée en permanence, et les **téléphones** par l'app Companion. L'affichage mobile du panneau et la carte murale comptent autant l'un que l'autre. Plusieurs écrans sont abonnés en même temps, avec des reconnexions fréquentes.
  - lot P3-c (intégration 0.9.0, stockage et API inchangés) : carte `custom:kanban-familial-card`, **chargée automatiquement** (un petit module ajouté à chaque page de HA, qui importe à la demande le bundle unique du panneau, à la même URL) ; options vue (dont « comme le panneau » et la recopie d'une vue enregistrée, avec son nom), filtres, colonnes, mode enfants (auto, oui, non, **sans interrupteur** : la configuration décide, sans `localStorage`), disposition (un enfant à la fois, maquette Tablette, ou couloirs ; un parent voit les couloirs), taille (confortable, compacte), retour automatique (**1 à 30 minutes, 2 par défaut**, qui remplace sur la carte le délai de l'écran partagé ; une seule minuterie, armée par une interaction) ; mêmes droits que le panneau, la configuration n'en donne aucun ; aperçu au toucher, fiche dans le panneau par `/kanban-familial/ticket/<id>/modifier` (« Modifier dans le Kanban ») ; « Ouvrir le Kanban » pour les parents ; pas de création par un parent dans la carte, ni « À valider » ; **les projets de la configuration valent partout dans la carte** (tableau, même après une vue choisie à la main, blocs « À prendre », mention de « Mes tâches », comptes de « Qui es-tu ? », sélecteur « Afficher » qui les nomme ; seule exception, les puces de projet de la vue globale, que le retour automatique remet à la vue de la carte) et ses colonnes aussi (blocs « À prendre », mention) ; le panneau ne change pas ; « J'ai une idée » et « Mes étoiles » en plein écran ; **lecture seule et sans retour automatique dans l'aperçu de l'éditeur** ; carte cachée : minuterie et animations en pause ; bandeau « nouvelle version » d'après `hass.panels` ; éditeur visuel en français, contrôles HTML natifs ;
  - **à confirmer** (repli appliqué en P3-c, question Q1 de la conception) : sur la tablette, quand un enfant a touché sa tête, « un enfant à la fois » par défaut (`disposition_enfants: couloirs` remet le tableau des enfants).
- **Famille :** des parents et des enfants, dont certains ne lisent pas encore : en mode enfants, avatars et pictos passent avant le texte. **Les vrais prénoms ne vont jamais dans le dépôt** (code, tests, docs). Ils se saisissent dans l'écran Paramètres. Dans les tests et les exemples, on utilise Claire, Marc, Léa, Tom et Inès.
- **Avatars kawaii :** un jeu d'avatars intégré, au choix dans les Paramètres (carte d19). Les illustrations doivent être originales ou sous licence libre compatible. Lot P3-b : **12 avatars** (les 8 des maquettes et chien, souris, pingouin, hibou dessinés pour le lot), SVG embarqués dans le bundle, œuvres originales sous la licence MIT du dépôt, tracées dans `frontend/CREDITS.md` ; un **champ à part** `avatar_kawaii` (catalogue contrôlé à l'écriture seulement, un identifiant inconnu passe au repli : avatar actuel, puis initiales) ; pas d'avatar dans les notifications (SVG non accepté en pièce jointe).
- **Droits :**
  - un enfant propose des idées, prend un ticket de son groupe et **déplace seulement** ses tickets (statut et ordre). Il peut **rendre au groupe un ticket qu'il a pris lui-même**, tant qu'il est en `a_faire` ;
  - un parent valide les idées, modifie tout et gère les membres, groupes, projets et réglages, **qu'il soit admin HA ou non** ;
  - **la limite d'en-cours ne s'applique qu'aux enfants** : 3 par défaut, et un ticket à plusieurs compte pour chacun. Les parents n'ont pas de limite et peuvent la dépasser pour un enfant ;
  - la création directe de tickets par un enfant est une **option désactivée par défaut** : sans elle, ce qu'un enfant crée arrive dans Idées ;
  - **seuls les parents ont un compte HA**. Les enfants sont des avatars ;
  - **la tablette est un écran partagé** : un compte HA dédié, non admin, déjà créé, déclaré dans les options, et réglable aussi dans les Paramètres du panneau par tout parent (même réglage ; confirmé le 29/11/2026). Il a les droits d'un enfant et agit au nom de l'enfant choisi, qui est enregistré dans l'historique ;
  - un admin HA non lié est traité comme un parent. Tout autre compte non lié ne peut que lire. Un compte lié à un membre archivé ne peut que lire, même administrateur ;
  - les droits sont vérifiés côté serveur : le panneau masque, l'intégration refuse ;
  - une action `kanban_familial.*` sans utilisateur agit en système, avec les droits d'un parent, et le ticket créé est marqué « créé par une automatisation » (`cree_par_systeme`, lot P2-b) ;
  - les listes `todo` (P2-a) appliquent les mêmes droits. Une automatisation agit en système, avec les droits d'un parent, comme toute intégration qui appelle une action sans utilisateur (ESPHome par exemple ; confirmé le 30/11/2026). Assist ne transmet pas son auteur : il ne peut qu'ajouter une idée (confirmé le 30/11/2026). Le Supervisor, donc les modules complémentaires, ne fait que lire (confirmé le 30/11/2026).
- **Notifications (lot P2-b)** :
  - destinataires : les parents actifs seulement, sur les téléphones de leur `person` et ceux enregistrés par leur compte (app Companion) ;
  - déclencheurs : un ticket confié à un parent (ou un ticket de son groupe sans responsable), un ticket d'un enfant passé en Fait, une idée proposée par un enfant, la tablette ou Assist, le jour d'une relance. Jamais à l'auteur de l'action ;
  - réglages : chaque type s'active pour la famille, puis chaque parent coupe ce qu'il ne veut pas, dans les Paramètres ;
  - le lien ouvre le panneau sur le ticket : `/kanban-familial/ticket/<id>` ;
  - travail quotidien à 8 h fixe : archivage des faits après N jours et relance des tickets en attente (confirmé le 30/11/2026) ;
  - le jour de la relance, le ticket reste en attente avec son motif, remonte en tête de colonne, s'affiche « à relancer » et les parents sont prévenus (confirmé le 30/11/2026) ;
  - la notification d'une idée ouvre l'idée dans le Kanban, sans boutons dans la notification avant P3-b ; seule la date de relance déclenche une relance, pas une échéance proche ni un retard (confirmé le 30/11/2026).
- **Étoiles en mode enfants** (carte c11), le principe « gagner puis dépenser » :
  - une étoile par **coup de main** fini (décidé le 29/11/2026) : on distingue les tâches **obligatoires** (devoirs, pratique d'un instrument), qui ne rapportent rien, des **coups de main** choisis pour aider la maison. Le champ `nature` du ticket (`obligatoire` ou `coup_de_main`) est réglé par un parent, avec une valeur par défaut par projet (`nature_par_defaut`) ; une tâche récurrente le transmet à chaque carte. En mode enfants, un coup de main montre son étoile avant d'être pris. Un ticket créé par un enfant (idée, ou création directe si l'option est activée) reste obligatoire tant qu'un parent ne l'a pas validé ou changé ; une idée validée prend la valeur du projet (confirmé le 29/11/2026) ;
  - les étoiles **se cumulent** dans une tirelire, avec le total de la semaine en appui ;
  - on les **dépense pour proposer une « envie »** (choisir le film, aller au parc), qu'un parent valide. Une envie coûte **5 étoiles**, et ce prix se règle dans les Paramètres ;
  - les idées ordinaires restent gratuites ;
  - chaque enfant ne voit que ses étoiles ;
  - lot P3-b : les comptes ne sont pas stockés, ils sont recalculés depuis un **journal en ajout seul** (`mouvements_etoiles`, stockage 1.7) ; une étoile n'est gagnée qu'**une fois par ticket et par enfant** (crédit par paire), même si le ticket ressort de Fait puis y revient ; un retrait ne descend jamais sous zéro ni n'entame les étoiles mises de côté ; **seuls les passages en Fait à partir du lot P3-b comptent** (rien de rétroactif ; un ticket créé directement en Fait, par un parent ou une automatisation, rapporte son étoile comme un passage en Fait : un enfant ou la tablette ne créent jamais en Fait) ; archiver, désarchiver ou supprimer un ticket fait ne retire rien ; une envie ne rapporte jamais d'étoile ; changer la nature ou les assignés d'un ticket fait ajoute ou retire l'étoile, avec une trace ;
  - envie : **prix du jour de la proposition** (réglable de 1 à 20), mis de côté à la proposition, pris quand elle quitte Idées par n'importe quelle voie (elle reste obligatoire), rendu à l'écart, à l'archivage ou à la suppression ; une envie remboursée puis désarchivée et validée ne coûte rien. Sans assez d'étoiles, refus `etoiles_insuffisantes` avec le manque, montré en étoiles grises ;
  - un parent **corrige le solde** d'un enfant (actif ou archivé, même étoiles en pause), avec un motif facultatif, jamais sous zéro ; le réservé ne se corrige pas. Un membre qui apparaît dans un mouvement d'étoiles ne se supprime pas (on l'archive) ;
  - total de la semaine : gains et retraits depuis le lundi 0 h (heure de HA), sans corrections ni envies, jamais négatif ; capteur `sensor.kanban_<enfant>_etoiles_semaine` par enfant actif ;
  - visibilité : la tablette et les parents reçoivent les comptes de tous les enfants (sur la tablette, le panneau n'affiche que ceux de l'enfant choisi), un enfant lié le sien, un lecteur aucun ;
  - notifications : l'envie passe par le type `idee` (« Envie à valider ») ; « Tâche finie » annonce « (+1 étoile) » seulement si l'étoile est gagnée dans la même publication ;
  - **confirmé le 01/12/2026** (replis de P3-b gardés, questions Q3 et Q4 de la conception) : une envie déjà débitée puis écartée n'est pas remboursée, un parent corrige le solde à la main, avec un motif (Q3) ; quatre envies suggérées fixes (histoire en plus, dessert, film du vendredi, parc) plus « Une autre envie » libre (Q4).
- **Picto par ticket :** oui. C'est un champ facultatif, un **émoji ou une icône mdi** choisi dans une grille. Il s'affiche en grand en mode enfants, sinon on affiche le picto du projet.
- **Dépôt :** privé aujourd'hui, il passera en public pour l'installation par HACS (dépôt personnalisé), au plus tard en P4, après une vérification de l'historique. Il sera sous **licence MIT**. HACS demande `custom_components/` à la racine, or le code vit dans `developpement/` : on publie une archive zip par version (`zip_release`).
  - lot P4 : HACS lit `custom_components/<domaine>/manifest.json` **dans l'arbre du dépôt**, même avec `zip_release` (le zip ne change que le téléchargement). D'où une **vitrine** à la racine, `custom_components/kanban_familial/` (manifeste, `brand/icon.png`, `brand/icon@2x.png`, `LISEZMOI.md`), copiée de l'intégration et vérifiée par `tests/test_vitrine_hacs.py`, et `hide_default_branch: true` dans `hacs.json` : HACS ne propose que les releases ;
  - **décidé le 01/12/2026** (question Q1 du lot P4 dans la conception) : la vitrine plutôt que le déplacement de `developpement/custom_components/` à la racine.

**Décisions du lot P4 (30/11/2026) :**

- **Version :** l'intégration passe en **1.0.0** (manifeste, vitrine, `frontend/package.json`), première version publique. Ensuite, SemVer : un correctif donne une *patch*, une fonction ou une migration du stockage une *minor*, une rupture de l'API ou un retour arrière impossible une *major*. Stockage 1.7 et API (36 commandes, protocole 1) inchangés. HA **2026.11.0** au minimum (`hacs.json`), **2026.11.3** en référence des tests.
- **Zip :** `outils/paquet.py` construit `kanban_familial.zip`, déterministe, avec les fichiers de l'intégration **à sa racine** (HACS l'extrait tel quel dans `config/custom_components/kanban_familial/`), plus `LICENSE` et les avis des tiers, sans cache ni carte de sources ; sa somme SHA-256 l'accompagne.
- **Releases :** le workflow « Version » (`release.yml`) fait une passe **à blanc** sur chaque PR concernée (zip et notes en artefacts, commande affichée sans être lancée). Sur un tag `vX.Y.Z` **poussé par l'utilisateur** sur `main`, il enchaîne la CI, le paquet et une **release en brouillon** (zip, somme, notes en français tirées de `CHANGELOG.md`), que l'utilisateur relit puis publie. Il refuse un tag hors de `main`, une version différente du manifeste, une release existante et des notes non datées. Aucun agent ne crée de tag ni ne publie de release.
- **Couverture :** mesurée en CI, qui échoue sous les seuils : Python **97 %** (`fail_under`, lignes et branches) ; panneau **94 %** des lignes, **86 %** des branches, **91 %** des fonctions et des instructions. Un seuil se révise dans la PR qui l'explique.
- **Bout en bout :** à **chaque PR qui touche l'intégration** (et à chaque poussée sur `main`, chaque semaine ou à la main), l'intégration est installée depuis le zip du paquet dans une HA en conteneur, et Playwright suit le parcours (ajout de l'intégration, membre, projet, ticket glissé, écran partagé au nom d'un enfant, refus d'une action interdite). HA 2026.11.3 **bloquante**, `stable` **informative**, **sans nouvel essai** en cas d'échec. Les captures des guides viennent de cette même instance, avec les prénoms d'exemple.
- **Validation HACS** (`validate.yml`) : informative tant que le dépôt est privé ; l'utilisateur la rend bloquante après le passage en public.
- **Licence :** MIT, `LICENSE` à la racine ; avis des tiers pour Lit (BSD-3-Clause) et les données Unicode (licence Unicode v3) ; avatars et icône de marque originaux, crédités dans `frontend/CREDITS.md`.
- **Documentation :** README racine pour l'utilisateur (en français) ; partie développeur dans `developpement/README.md` ; guides `docs/guide/guide-utilisateur.md` et `docs/guide/user-guide.md` (même contenu, captures françaises dans les deux) ; `developpement/mise-en-service.md` pour l'installation à la maison. `tests/test_publication.py` refuse dans les fichiers publiés adresses IP privées, noms d'hôtes de la maison, chemins du poste, adresses e-mail et jetons.
- **Désinstallation :** les données (`config/.storage/kanban_familial`) restent ; une réinstallation les retrouve. Les écrans partagés, rangés dans `entry.options`, sont perdus avec l'entrée : on les déclare de nouveau.
- **Gestes de l'utilisateur** (jamais faits par un agent) : passer le dépôt en public, pousser le tag, publier la release, installer à la maison. Exception du 06/12/2026 : pour la version 1.1.0 (lot P3-d), l'utilisateur a mandaté **la session de pilotage**, pas l'orchestrateur, pour fusionner la PR, pousser le tag et publier la release.
- **décidé le 01/12/2026** (questions Q2 et Q3 du lot P4 dans la conception) : titulaire de la licence, le nom du compte GitHub (Q2) ; historique gardé tel quel, sans réécriture, malgré les adresses e-mail des commits, et adresse `noreply` de GitHub pour les prochains commits (Q3).
- **tranché le 04/12/2026** (question Q4 du lot P4 dans la conception) : les informations non nominatives sur la famille (composition, âges, niveau de lecture, version de HA OS) sont rendues neutres par un commit ordinaire, version actuelle seulement (l'historique les garde), dans la conception, ce brief, `brief-P3-b.md`, les analyses P1-c et P3-b, et les maquettes (`Main.dc.html`, `Mobile.dc.html`, `canvas.json`, `avatars/README.md`, `prenoms.js`) (Q4). On écrit désormais « des parents et des enfants, dont certains ne lisent pas encore », sans âge ni version de HA OS.
