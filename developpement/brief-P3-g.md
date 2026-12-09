# Brief de l'orchestrateur : lot P3-g, les coups de main à vérifier

Lis d'abord `developpement/brief-commun.md`.

- **Carte du suivi :** d26 (coups de main à vérifier par un parent).
- **Dépend de :** P3-f fusionné dans `main` (c'est le cas : version 1.3.0).
- **Branche suggérée :** `p3g-coups-de-main-a-verifier`.
- **Version :** l'intégration passe en **1.4.0** (manifeste, vitrine, `frontend/package.json`, `CHANGELOG.md` daté). C'est une fonction nouvelle, donc une *minor*. Le stockage passe en **1.11**, avec une migration si le modèle l'exige.

## Le besoin

Demandé par l'utilisateur le 09/12/2026 :

> On va rajouter une option de contrôle pour les parents pour la fin des tâches d'aide des enfants (à étoile). Si un enfant le marque comme terminé, un parent doit valider avant l'arrivée des étoiles.

Aujourd'hui, un coup de main (nature `coup_de_main`) assigné à un enfant lui rapporte son étoile dès qu'il passe en Fait (`etoiles.etoile_due`, `etoiles.rapprocher`). Rien ne vérifie que la tâche est vraiment faite.

## Les règles (validées par l'utilisateur le 09/12/2026)

- **Un réglage par enfant**, « Coups de main à vérifier », dans l'écran Paramètres du Kanban (le panneau), bloc Étoiles, à côté des autres réglages des étoiles. Ce n'est pas une option de l'intégration dans HA (Appareils et services). Désactivé par défaut pour tous : sans action d'un parent, rien ne change. Seuls les parents le modifient.
- **Un enfant soumis à vérification finit un coup de main** : la carte va dans Fait, comme aujourd'hui. Mais son étoile reste **en attente** : visible, grise, avec « Papa ou maman va vérifier » (le ton du mode enfants), et elle ne compte ni dans le disponible, ni dans le total de la semaine, ni dans le capteur.
- **Un parent valide** : l'étoile est créditée (un gain du journal, horodaté à la validation, avec le parent comme auteur). Elle devient pleine partout.
- **Un parent refuse (« Pas encore »)** : la carte revient dans **À faire**, sans étoile, avec un **mot facultatif** du parent, affiché sur la carte de l'enfant (avec l'avatar du parent) jusqu'à ce que la tâche repasse en Fait. L'enfant peut la refaire : repasser en Fait relance une vérification.
- **Le geste d'un parent vaut validation** : si c'est un parent qui passe lui-même le coup de main en Fait, l'étoile arrive tout de suite, comme aujourd'hui. Ce qui compte, c'est l'auteur du geste (compte parent connecté, ou action d'un parent). La tablette partagée et le mode enfants comptent comme un enfant.
- Une seule vérification par ticket, même avec plusieurs enfants assignés : valider crédite chaque enfant à qui l'étoile est due, refuser renvoie le ticket entier. Les enfants assignés non soumis à vérification gagnent leur étoile tout de suite, comme aujourd'hui.
- **Un ticket en attente qui sort de Fait** par un autre chemin (déplacé, archivé, nature changée, enfant désassigné) n'attend plus rien : pas d'étoile, pas de retrait. Les règles actuelles (crédit une seule fois par ticket et par enfant, retrait quand un ticket crédité ressort de Fait, plancher) ne changent pas.
- **Où valider :**
  - la **notification aux parents** « Inès a fini « … » : à vérifier » remplace « (+1 étoile) » pour ces tickets. Elle porte deux boutons, **Valider** et **Pas encore**, si l'app Companion le permet de façon sûre (l'action doit venir de l'appareil d'un parent, et la vérification des droits reste côté serveur). Sinon, la notification ouvre la liste « À vérifier » du panneau. L'analyste tranche et le justifie ;
  - le **panneau** : une liste « À vérifier » avec un badge qui compte les tickets en attente, chaque ligne avec Valider / Pas encore ; la carte en attente porte une marque visible dans toutes les vues ; la fiche du ticket propose les deux mêmes boutons ;
  - une **action HA** (par exemple `kanban_familial.verifier_coup_de_main`, avec `ticket_id`, `decision` et `mot` facultatif) et un **événement**, pour les automatisations ; un **capteur** du nombre de tickets à vérifier si c'est simple.
- **La carte murale** montre l'étoile en attente et le mot du parent, en mode enfants. On n'y valide pas : la tablette est un écran d'enfant.
- **Décocher un enfant** dans les réglages ne valide rien : ses tickets déjà en attente restent à vérifier. Les **étoiles en pause** (`etoiles_actives` faux) : pas d'étoile due, donc rien à vérifier.
- Les **envies** ne sont pas concernées : elles ont déjà leur propre validation.
- **Les deux langues** : tous les nouveaux textes existent en français et en anglais (fichiers de textes du panneau, paquet `langues/` du serveur, `translations/`).

## Les maquettes

Le canevas (https://claude.ai/artifact/XfVZhizyq7qkLKedVaA5FJ) a une rangée « Coups de main à vérifier (lot P3-g) », source dans `conception/maquettes/project/` :

- `ValidationEnfants.dc.html` : le mode enfants avec Inès (soumise à vérification) : deux étoiles en attente dans « Bravo, fini ! » et une carte revenue dans À faire avec le mot de Claire ; Léa (non soumise) a une carte finie avec son étoile pleine. Un bandeau « Hors maquette » simule la validation et le refus ;
- `ParametresValidation.dc.html` : le réglage par enfant dans le bloc Étoiles (une case par enfant avec avatar, l'effet écrit sur chaque ligne, le nombre en attente). Elle ajoute une case de notification aux parents, « Un coup de main attend ma vérification », et un encadré « En clair » : garde-les ;
- `ValidationMobile.dc.html` : la notification avec ses deux boutons et la liste « À vérifier » sur le téléphone d'un parent.

Les autres écrans (vue globale, fiche, carte murale) suivent le même langage visuel. En anglais, les maquettes ne sont pas refaites : choisis les libellés (par exemple « To check », « Approve », « Not yet », « Mum or Dad will check ») et liste-les dans la PR.

## Points d'attention pour l'analyste

- **Le modèle** : où vit l'attente (un champ du ticket, par exemple `verification` avec l'état, la date, le parent et le mot ; ou un type de mouvement « en attente » dans le journal). Garde une seule source de vérité : les comptes se recalculent toujours depuis le journal (`etoiles.totaux`).
- **L'auteur du geste** : `rapprocher` reçoit déjà `par`. Vérifie comment on sait qu'un geste vient d'un parent (compte connecté, tablette, mode enfants, action HA, automatisation).
- **Les tâches récurrentes** : passer en Fait déclenche la suite de la série (`recurrence.py`). Un refus renvoie la carte en À faire : vérifie qu'on n'obtient pas deux cartes ouvertes de la même série, ou décide ce qui arrive, et justifie-le.
- **Les droits** : seul un parent valide ou refuse, depuis n'importe quelle voie. Un enfant, la tablette et un compte en lecture sont refusés côté serveur.
- **Le protocole WebSocket** : il reste 1 si le changement est compatible.

## Tests

- Les règles ci-dessus, une par une : soumis ou non, geste d'un enfant ou d'un parent, plusieurs enfants assignés, refus puis nouvelle tentative (une seule étoile au total), ticket en attente qui sort de Fait, réglage décoché avec des tickets en attente, étoiles en pause, envies non concernées, tâche récurrente refusée.
- Les comptes : une étoile en attente ne compte ni dans le disponible, ni dans la semaine, ni dans le capteur ; elle y entre à la validation.
- Les droits sur chaque voie (WebSocket, action HA, bouton de notification s'il est retenu).
- La migration du stockage, et la lecture d'un fichier 1.10.
- Les textes dans les deux langues.
- Captures, tablette et téléphone, dans `developpement/frontend/captures/P3-g/` : mode enfants avec l'étoile en attente et le mot du parent, Paramètres, liste « À vérifier » sur le téléphone, une carte en attente dans la vue globale. Compare-les aux maquettes.
- Un scénario de bout en bout : un enfant finit, un parent valide, l'étoile arrive.

## Documentation

- `CHANGELOG.md` : section 1.4.0, datée du jour de la PR.
- `docs/guide/guide-utilisateur.md` et `docs/guide/user-guide.md` : le réglage, ce que voit l'enfant, comment valider ou refuser, l'action et l'événement pour les automatisations.
- La carte d24 (site de documentation) peut être en cours dans une autre session. Si `main` a bougé dans `docs/`, rebase et garde ses changements.

## Après la PR

L'orchestrateur **ne fusionne pas** et ne crée **ni tag ni release**. Il rend la main avec le lien de la PR. La session de pilotage, mandatée par l'utilisateur le 09/12/2026, fusionne, pousse le tag `v1.4.0` et publie la release.

## Questions bloquantes

Aucune. Là où le brief laisse un choix (boutons de notification, modèle de l'attente, tâches récurrentes), décide, prévois un repli simple, et liste ces choix dans la PR pour que l'utilisateur les confirme.
