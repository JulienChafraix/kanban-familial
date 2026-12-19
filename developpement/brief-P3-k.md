# Brief de l'orchestrateur : lot P3-k, limiter le nombre d'envies par jour

Lis d'abord `developpement/brief-commun.md`.

- **Carte du suivi :** d32.
- **Dépend de :** la 1.7.0 (lot P3-j), publiée le 19/12/2026. Lis aussi `brief-P3-h.md` (envies proposées) et `brief-P3-g.md` (réglage par enfant dans le bloc Étoiles).
- **Branche :** `p3k-limite-envies`, depuis `origin/main`.
- **Version :** l'intégration passe en **1.8.0** (manifeste, vitrine, `frontend/package.json` et son verrou, `CHANGELOG.md`). Stockage 1.14 → **1.15** si le modèle change. Protocole 1.
- **Mandat :** ouvrir la PR vers `main`. **Ni fusion, ni tag, ni release** : le mandat du 19/12/2026 ne valait que pour P3-j.

## Le besoin

Demandé par l'utilisateur le 19/12/2026, mot pour mot :

> on va rajouter un autre truc, un paramétrage pour les envies des enfants. On va limiter le nombre d'envies par jour via un paramètre des parents. Ils pourront set donc soit pas de limite, soit donner une limite et potentiellement le faire par enfant, ça peut être une très bonne idée.

## Les règles

- **Réglage de la famille :** « Envies par jour et par enfant », « Pas de limite » ou un nombre de 1 à 10. Par défaut et à la migration : pas de limite, rien ne change.
- **Réglage par enfant, à trois états :** « Comme la famille » (par défaut), « Pas de limite », ou son propre nombre (1 à 10). Le réglage de l'enfant l'emporte. « Comme la famille » et « Pas de limite » restent distincts dans le stockage et dans l'API.
- **Où :** Paramètres › Options, bloc Étoiles, près des envies. Parents seulement, par toutes les voies.
- **Ce qui compte :** chaque demande d'envie de l'enfant faite aujourd'hui (jour de Home Assistant), choisie dans la liste ou écrite. Les idées gratuites ne comptent pas.
- **Le serveur fait foi :** le contrôle et la création de la demande se font dans la même écriture. Au-delà de la limite, refus avec une erreur propre, sans étoile mise de côté.

## Les replis à appliquer (Q1 à Q5 de P3-k, section 11 de la conception et PR)

À confirmer par l'utilisateur. Si le code rend un repli mauvais ou impossible, l'analyste en choisit un autre et le justifie.

- **Q1, demande refusée :** « Pas maintenant », ou toute demande dont les étoiles sont rendues, libère la place : l'enfant peut en demander une autre le jour même.
- **Q2, quel jour :** le jour de la demande, pas celui du « Oui ». Une demande d'hier acceptée aujourd'hui compte pour hier.
- **Q3, limite abaissée en cours de journée :** les demandes déjà faites restent ; l'enfant ne peut plus en ajouter s'il a atteint la nouvelle limite.
- **Q4, remise à zéro :** à minuit, sans report des envies non utilisées. Un écran resté ouvert se met à jour sans rechargement.
- **Q5, pas de zéro :** pour bloquer toutes les envies, il reste la boîte à idées fermée ou les étoiles en pause.

## L'interface des enfants

- Compréhensible sans lire, comme le reste du mode enfants. S'il y a une limite, « Choisis une envie » montre ce qui reste aujourd'hui, par exemple par des jetons pleins ou vides. Sans limite, l'écran ne change pas.
- Limite atteinte : les envies et « J'ai une autre envie » sont au repos, avec un message doux du type « C'est tout pour aujourd'hui, reviens demain ! ». Cet état se distingue clairement de « pas assez d'étoiles ».
- Même comportement sur le panneau, la tablette et la carte murale. Le décompte suit l'enfant choisi, et un enfant ne voit pas celui des autres au-delà de ce que le panneau permet déjà.
- Français et anglais (glossaire de `brief-P3-f.md`).
- Maquettes `ParametresEnvies` et `EnviesEnfant` mises à jour, avec les prénoms fictifs. Si un cadre grandit, ajuster aussi la hauteur de la racine, `$preview` **et** `canvas.json`, et vérifier que rien ne se chevauche.
- Captures tablette et téléphone dans `developpement/frontend/captures/P3-k/`, avec les prénoms fictifs seulement : le dépôt est public.

## Les cas et les tests

- Les trois états par enfant croisés avec la famille, les bornes, la migration depuis 1.14, les droits de chaque profil.
- Deux demandes simultanées à une place de la limite, depuis deux écrans ; refus puis nouvelle demande ; demande archivée ou supprimée ; minuit, changement d'heure et fuseau, horloge figée.
- Une envie refusée puis rouverte ou désarchivée : l'analyste définit le comportement, sans contourner la limite.
- Un panneau 1.7.0 encore ouvert reçoit un refus lisible.
- Un membre qui n'est plus enfant, ou archivé, avec une limite propre.
- Un scénario de bout en bout : limite à 1, première demande acceptée par le serveur, seconde refusée, puis place libérée par « Pas maintenant ».
- Toute la suite existante. Les tests n'emploient pas de date en dur qui se périme.

## La documentation

- Guides FR et EN, `CHANGELOG.md`, conception (modèle, API, feuille de route, section 11 avec Q1 à Q5 de P3-k), `brief-commun.md`, `developpement/README.md` si utile, tableau des lots de `CLAUDE.md`, suivi et cockpit.
- **Vidéos :** ne pas les refaire. La PR liste celles que le lot change vraiment (sans doute `clip-envies`, `parents-07-envies`, `enfants-04-mes-etoiles`).

## Livraison

- PR vers `main`, avec les replis Q1 à Q5 et les résultats des tests.
- Terminé quand le relecteur a conclu « prêt », que la CI est verte (`hacs` rouge seulement faute de topics, échec connu) et que la PR n'a pas de conflit.
- Rendre le numéro de la PR, le commit exact relu, les replis à confirmer et les réserves.

## Questions bloquantes

Aucune. Q1 à Q5 ont un repli.
