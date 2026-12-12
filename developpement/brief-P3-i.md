# Brief de l'orchestrateur : lot P3-i, l'heure d'apparition des tâches récurrentes

Lis d'abord `developpement/brief-commun.md`.

- **Carte du suivi :** d29 (heure d'apparition des tâches récurrentes).
- **Dépend de :** la 1.5.0, publiée le 10/12/2026, et P4-b, fusionné le 11/12/2026.
- **Branche :** `p3i-heure-apparition`.
- **Version :** l'intégration passe en **1.6.0**. Il faut mettre à jour le manifeste, la vitrine, `frontend/package.json` et son verrou, ainsi que `CHANGELOG.md`, daté du jour de la publication. Une fonction avec une migration du stockage donne une *minor* (SemVer).
- **Mandat :** l'utilisateur a donné le 12/12/2026 mandat à l'orchestrateur d'aller **jusqu'à la publication**. Il fusionne la PR quand la CI est verte, pousse le tag `v1.6.0` sur `main` et publie la release que le workflow « Version » crée en brouillon. Ce mandat vaut pour ce lot seulement.

## Le besoin

Demandé par l'utilisateur le 12/12/2026 :

> On va ajouter une heure d'arrivée aux récurrences. Exemple : j'ai une tâche « fermer les volets » qui pope le matin à 8 h, je préférerais l'avoir à 17 h 30 ou 18 h.

Aujourd'hui (lot P3-d, option `le_jour_meme`, par défaut), la carte d'une tâche récurrente naît à **minuit**, le jour prévu. L'annonce « À votre tour » aux parents attend **08:00** (drapeau `annonce_differee`, travail du matin de `travail.py`). L'heure du modèle de la règle (`modele.heure`) est l'heure d'**échéance** de la carte, pas son heure d'arrivée. Une tâche du soir est donc au tableau et sur la tablette dès le matin.

## Les règles validées par l'utilisateur (12/12/2026)

- **Un nouveau champ par règle, l'« heure d'apparition »** (`heure_apparition`, au format `HH:MM`, facultatif).
  - Vide (`null`) : comportement actuel, inchangé. La carte naît à minuit et l'annonce part à 08:00. Toutes les règles existantes restent vides.
  - Renseigné, par exemple `17:30` : la carte n'existe nulle part avant 17:30 le jour prévu. Elle n'est ni au tableau, ni sur la carte murale, ni dans `todo`, ni dans les capteurs, le calendrier ou les événements. À 17:30, elle naît dans À faire, comme une naissance de minuit aujourd'hui (mêmes règles de rotation, de modèle et de fin), et elle s'affiche tout de suite sur les écrans abonnés.
- **Le champ ne vaut que pour `apparition: le_jour_meme`.** Avec `des_que_faite`, la carte suivante naît au passage en Fait de la précédente : le champ est masqué dans le formulaire et refusé par l'API (`invalid_format`, ou l'erreur de validation habituelle).
- **L'annonce « À votre tour » part à la naissance** si l'heure d'apparition est 08:00 ou plus tard. Pour une heure d'apparition avant 08:00, la carte naît à l'heure, mais l'annonce attend 08:00 (même drapeau `annonce_differee` qu'aujourd'hui).
- **L'heure d'échéance ne peut pas précéder l'heure d'apparition.** Si le modèle a une heure (`modele.heure`) plus tôt que l'heure d'apparition, la règle est refusée avec une erreur de validation sur le champ. Sinon, la carte naîtrait déjà en retard.

## Les replis à appliquer (questions Q1 à Q4 de P3-i, section 11 de la conception)

Applique-les et signale-les dans la PR. Ils restent à confirmer par l'utilisateur.

- **Q1, les destinataires de l'annonce :** elle part aux parents seulement, comme aujourd'hui. Les enfants n'ont pas de compte (voir la carte f02 pour la suite).
- **Q2, l'heure de calme le soir :** on n'en ajoute pas. Une carte qui apparaît à 22:00 est annoncée à 22:00. Seule la nuit avant 08:00 est protégée, comme aujourd'hui.
- **Q3, HA arrêté à l'heure d'apparition :**
  - au démarrage, si le jour prévu est passé ou si l'heure d'apparition du jour est passée, la carte naît tout de suite, avec sa date prévue, comme le rattrapage de P3-d ; l'annonce suit la règle des 08:00 ;
  - si l'heure du jour n'est pas encore passée, la carte attend son heure ;
  - il n'y a toujours qu'une carte, même après plusieurs jours d'arrêt.
- **Q4, modifier l'heure d'une règle qui attend sa carte aujourd'hui :**
  - si la nouvelle heure est déjà passée (ou si le champ est vidé), la carte naît tout de suite ;
  - si elle est plus tard, la carte attend la nouvelle heure ;
  - une carte déjà née ne bouge pas.

## Les cas à traiter

- **La minuterie.**
  - L'heure se règle à la minute, en heure locale de HA, pour toutes les règles.
  - L'analyste choisit le mécanisme, par exemple :
    - une minuterie `async_track_point_in_time` vers la prochaine naissance, recalculée à chaque changement de règle, à minuit et au démarrage ;
    - ou une minuterie par heure distincte ;
    - ou un passage à chaque minute.
  - Il justifie son choix : coût, robustesse aux changements d'heure, idempotence.
  - Le minuit et le filet de 08:00 de P3-d restent pour les règles sans heure.
- **Le changement d'heure.**
  - Une heure d'apparition qui n'existe pas le jour du passage à l'heure d'été, par exemple 02:30, donne une naissance à la première minute qui existe après elle.
  - Une heure qui existe deux fois en automne donne une seule naissance.
  - Teste-le avec une horloge figée.
- **La concurrence.** Le passage de l'heure et un geste d'un écran (modifier, arrêter, recalculer, changer de mode) ne créent jamais deux cartes. La création et l'effacement de la date attendue se font dans la même écriture, avec la version de la règle, comme en P3-d.
- **La création de la règle.** Si la première date est aujourd'hui :
  - si l'heure d'apparition est passée (ou vide), la carte n° 1 naît tout de suite ;
  - si elle est plus tard, la carte est attendue.
- **Arrêter, reprendre et supprimer** se comportent comme en P3-d.
- **« Prochaine »** (aperçu, fiche, Paramètres › Tâches récurrentes) montre l'heure, par exemple « Prochaine : jeudi à 17:30, Tom (apparaît ce jour-là) ».
- **Le calendrier.** Les dates futures n'y vont toujours pas. Une carte née porte son échéance comme aujourd'hui.
- **Les droits.** L'heure se règle comme le reste de la règle, par les parents seulement. Le relecteur vérifie qu'aucune voie ne permet à un enfant de faire naître une carte avant son heure : WebSocket, actions, `todo`, carte murale, écran partagé, `recurrence/apercu`.

## Stockage et API

- **Stockage 1.12 → 1.13 :** une migration explicite pose `heure_apparition: null` sur chaque règle. Une version plus ancienne qui relit le fichier ignore le champ ; la 1.5.0 ferait alors naître la carte à minuit, et c'est acceptable.
- **API :** `recurrence/creer`, `recurrence/modifier` et `recurrence/apercu` acceptent `heure_apparition`, facultatif, `"HH:MM"` ou `null`. La règle publiée le porte. Le protocole reste 1, le nombre de commandes ne change pas (48). Le schéma de `services.yaml` suit, si une action crée des règles.

## L'interface

- Dans le formulaire de récurrence de la fiche, sous « Quand la carte apparaît-elle ? », l'option « Le jour prévu, pas avant » reçoit un champ d'heure facultatif, « à partir de », avec une aide courte : « Vide : dès minuit ».
- Ce champ est masqué pour « Dès que la précédente est faite ».
- Si l'heure d'échéance est plus tôt, l'erreur est affichée sur le champ.
- Le résumé en clair le dit, par exemple « …, la carte apparaît le jour même à 17:30 ».
- Il faut les textes en français et en anglais (`textes/fr.ts`, `textes/en.ts`), cohérents avec le glossaire de `brief-P3-f.md`. Par exemple : « from » ; « Empty: from midnight » ; « the card appears on the day at 5:30 pm ». L'anglais suit le format d'heure du panneau.
- Il n'y a pas de maquette : suis le style du formulaire existant. Prends des captures, tablette et téléphone, dans `developpement/frontend/captures/P3-i/`, avec les prénoms d'exemple seulement.

## Documentation

- **`CHANGELOG.md` :** une section 1.6.0, datée du jour de la publication.
- **Guides :** dans `docs/guide/guide-utilisateur.md` et `docs/guide/user-guide.md`, le chapitre sur la récurrence explique l'heure d'apparition. Mets à jour une capture si le formulaire change visiblement.
- **Conception (`conception/conception.html`) :**
  - la récurrence ;
  - le modèle de données (règle, stockage 1.13) ;
  - la feuille de route (P3-i) ;
  - la section 11 (Q1 à Q4 de P3-i).
- **`developpement/brief-commun.md` :** une puce de décision dans le « Résumé des échanges », sous les tâches récurrentes.
- **`developpement/README.md` :** à mettre à jour si le travail planifié change.

## Tests

- **Naissance à l'heure :** avec une horloge figée, une règle à 17:30, faite la veille, n'a pas de carte à 17:29. Elle en a une à 17:30, avec le bon membre et la bonne date.
- **Annonces :** l'annonce part à la naissance pour 17:30. Pour 06:00, elle attend 08:00.
- **Démarrage :** avant l'heure du jour, après l'heure, et après plusieurs jours d'arrêt (Q3).
- **Modifications :** changer l'heure, la vider, passer de `le_jour_meme` à `des_que_faite` et retour (Q4).
- **Refus :** une heure d'échéance plus tôt que l'heure d'apparition ; le champ avec `des_que_faite` ; un format invalide.
- **Heure d'été et d'hiver :** une heure qui n'existe pas, une heure doublée.
- **Concurrence :** l'heure et un geste au même moment.
- **Migration :** la lecture d'un stockage 1.12 laisse toutes les règles à `null`, et leur comportement ne change pas.
- **Droits :** un enfant, la tablette et un lecteur sont refusés.
- **Formulaire :** le champ, son masquage, l'erreur, le résumé, l'aperçu, en français et en anglais.
- **Bout en bout :** si c'est simple, ajoute à `developpement/e2e/` un scénario qui crée une règle avec une heure et vérifie qu'aucune carte n'apparaît avant cette heure. L'horloge de la HA de test ne se fige pas : une heure d'apparition dans une ou deux minutes peut suffire.

## Après la PR (mandat du 12/12/2026)

1. Attends une CI verte sur la PR. `hacs` peut rester rouge faute de topics : c'est un échec connu.
2. Fusionne la PR dans `main`.
3. Date la section 1.6.0 de `CHANGELOG.md` du jour, si ce n'est pas déjà fait (petit commit sur `main` si besoin). Pousse le tag `v1.6.0` sur le commit de `main`.
4. Le workflow « Version » crée la release en brouillon. Vérifie le zip, la somme et les notes, puis publie la release (`gh release edit v1.6.0 --draft=false --latest`).
5. Les vidéos restent jointes à la release v1.5.0 : les liens du README et des guides y pointent. Ne les déplace pas.
6. Mets à jour le suivi (carte d29 en `fait`, avec le lien de la release), `CLAUDE.md` (« Où en est le projet », tableau des lots) et le cockpit.

## Questions bloquantes

Aucune. Q1 à Q4 ont un repli.
