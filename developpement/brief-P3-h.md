# Brief de l'orchestrateur : lot P3-h, les envies proposées par les parents

Lis d'abord `developpement/brief-commun.md`.

- **Carte du suivi :** d27 (envies proposées par les parents, avec leur prix).
- **Dépend de :** P3-g (version 1.4.0, PR #19, branche `p3g-coups-de-main-a-verifier`), pas encore fusionné. Décidé le 09/12/2026 avec l'utilisateur : démarre tout de suite depuis `main`, puis **rebase sur `main` dès que la PR #19 est fusionnée**, et avant d'ouvrir ta PR hors brouillon.
  - P3-g touche aussi aux étoiles, aux Paramètres (bloc Étoiles), au stockage (migration 1.10 → 1.11), au `CHANGELOG.md`, aux guides et à la version. Prévois-le dès l'analyse : regarde la branche de P3-g (`git fetch` puis `origin/p3g-coups-de-main-a-verifier`) pour éviter de faire les mêmes changements autrement.
  - Après le rebase : ta migration est la suivante (1.11 → 1.12), ta version 1.5.0 vient après 1.4.0 dans le `CHANGELOG.md`, et tous les tests repassent.
  - Ne fais pas sortir ta PR du brouillon tant qu'elle n'est pas rebasée sur un `main` qui contient P3-g.
- **Branche suggérée :** `p3h-envies-proposees`.
- **Version :** l'intégration passe en **1.5.0** (manifeste, vitrine, `frontend/package.json`, `CHANGELOG.md` daté). Le stockage prend la version mineure suivante, avec une migration.

## Le besoin

Demandé par l'utilisateur le 09/12/2026 :

> Le lot suivant sera la gestion des envies. Les enfants peuvent les saisir pour 5 étoiles, mais les parents pourront aussi en proposer avec un nombre d'étoiles choisi. Cette liste sera proposée aux enfants avant qu'ils ne choisissent d'en écrire une, si elle n'est pas vide.

Aujourd'hui (lot P3-b), un enfant choisit parmi quatre envies suggérées, fixes dans le panneau (`frontend/src/donnees/envies.ts` : histoire, dessert, film, parc), ou écrit « Une autre envie » avec un picto. Toutes coûtent le même prix, le réglage de famille `prix_envie` (5 par défaut, de 1 à 20). Les étoiles sont mises de côté à la demande, prises quand un parent dit oui, rendues s'il dit non ; une envie garde le prix du jour de sa demande.

## Les règles (proposées le 09/12/2026, maquettées)

- **Les parents tiennent une liste d'envies proposées.** Chacune a un titre, un picto, un **prix en étoiles choisi par le parent** (de 1 à 50), une cible (tous les enfants, ou certains enfants) et une case **« Une seule fois »** : par défaut, l'envie reste dans la liste après avoir été accordée ; cochée, elle en sort une fois accordée. On l'ajoute, la modifie, la retire et la réordonne. Seuls les parents la gèrent.
- **Elle remplace les quatre suggestions fixes.** À la migration, elle est préremplie avec ces quatre-là, au prix `prix_envie` en vigueur, dans la langue de la famille, pour que rien ne change tant qu'un parent n'y touche pas. Dans le formulaire d'ajout, ces quatre-là et quelques autres servent d'idées en un toucher.
- **L'enfant voit d'abord la liste** (les envies qui le visent), triée par prix croissant. Celles à sa portée sont vives ; les autres montrent ce qui manque, sans texte à lire. En bas, **« J'ai une autre envie »** ouvre l'écriture libre, au prix `prix_envie`.
- **Si la liste est vide pour cet enfant**, on va directement à l'écriture, comme aujourd'hui.
- **Le circuit ne change pas** : choisir une envie proposée met son prix de côté, un parent dit oui (étoiles prises) ou non (étoiles rendues), dans le panneau, sur le téléphone ou par la notification existante. L'envie demandée garde le prix et le titre du jour de la demande, même si le parent modifie ensuite l'envie proposée.
- Le réglage `prix_envie` est renommé à l'écran « Prix d'une envie écrite par un enfant ». Son nom technique ne change pas.
- **La carte murale** suit le panneau : même liste, même ordre, même écriture libre. La boîte à idées fermée et les étoiles en pause s'appliquent comme aujourd'hui.
- **Les deux langues** : tous les nouveaux textes existent en français et en anglais. Les titres saisis par un parent sont des données de la famille et ne se traduisent pas.

## Les maquettes

Le canevas (https://claude.ai/artifact/XfVZhizyq7qkLKedVaA5FJ) a une rangée « Envies proposées par les parents (lot P3-h) », source dans `conception/maquettes/project/` :

- `EnviesEnfant.dc.html` : la tablette, l'enfant qui choisit une envie dans la liste, à sa portée ou non, puis la confirmation ; le cas « liste vide » ;
- `ParametresEnvies.dc.html` : la section « Envies proposées par les parents » dans le bloc Étoiles des Paramètres du Kanban, avec le formulaire d'ajout ;
- `EnviesMobile.dc.html` : un parent ajoute une envie depuis son téléphone et reçoit la demande d'un enfant.

Les maquettes montrent une famille qui a déjà ajusté ses prix (de 2 à 12) ; à la migration, la liste reprend le prix en vigueur. Pour répondre à une demande, garde les libellés existants du panneau (« Oui / Pas maintenant ») plutôt que le « Oui / Non » des maquettes. L'écran « Mes étoiles » (`EtoilesA.dc.html`, lot P3-b) mène désormais à cette liste.

## Points d'attention pour l'analyste

- **Le modèle** : une collection des envies proposées dans le stockage, avec un identifiant stable ; une envie demandée garde un lien vers l'envie proposée d'origine (pour « une seule fois ») en plus de son prix et de son titre figés.
- **« Une seule fois »** : quand l'envie sort-elle de la liste ? À l'accord (recommandé), pas à la demande : une envie refusée reste disponible. Deux enfants qui la demandent en même temps : décide et justifie.
- **Les entités et les automatisations** : s'il est simple d'exposer la liste (attribut d'un capteur, action pour ajouter une envie), propose-le ; sinon, laisse-le pour plus tard et dis-le.
- **Les droits** : un enfant, la tablette et un compte en lecture lisent la liste qui les vise mais ne la modifient pas ; le prix d'une envie proposée vient du serveur, jamais du client.
- **Le protocole WebSocket** reste 1 si le changement est compatible.

## Tests

- La gestion de la liste (ajout, modification, retrait, ordre, bornes du prix, cible), et les refus pour un non-parent.
- La migration : liste préremplie avec les quatre suggestions au prix en vigueur, en français ou en anglais selon la langue de la famille ; lecture d'un fichier de la version précédente.
- Le circuit : demande au prix de l'envie proposée, oui, non, envie modifiée ou retirée pendant qu'une demande attend, « une seule fois », enfant non visé, liste vide, étoiles insuffisantes.
- Captures, tablette et téléphone, dans `developpement/frontend/captures/P3-h/`, comparées aux maquettes.
- Un scénario de bout en bout : un parent ajoute une envie à 3 étoiles, un enfant la demande, le parent dit oui.

## Documentation

- `CHANGELOG.md` : section 1.5.0, datée du jour de la PR.
- `docs/guide/guide-utilisateur.md` et `docs/guide/user-guide.md` : la liste des envies proposées, côté parent et côté enfant.
- La carte d24 (site de documentation) peut être en cours dans une autre session : si `main` a bougé dans `docs/`, rebase et garde ses changements.

## Après la PR

L'orchestrateur **ne fusionne pas** et ne crée **ni tag ni release**. Il rend la main avec le lien de la PR. La session de pilotage, mandatée par l'utilisateur le 09/12/2026, fusionne, pousse le tag `v1.5.0` et publie la release.

## Questions bloquantes

Aucune. Là où le brief laisse un choix, décide, prévois un repli simple, et liste ces choix dans la PR pour que l'utilisateur les confirme.
