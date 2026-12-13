# Brief de l'orchestrateur : lot P4-c, les modes opératoires

Lis d'abord `developpement/brief-commun.md`, puis l'analyse du lot P4-b (`developpement/analyses/P4-b.md`) : ce lot reprend tout son outillage vidéo.

- **Carte du suivi :** d30. Elle avance aussi la carte d24 (documentation complète), sans faire le site : le site GitHub Pages reste pour plus tard.
- **Dépend de :** la 1.6.0 publiée et les vidéos 1.6.0 fusionnées (PR #23, le 13/12/2026).
- **Branche :** `p4c-modes-operatoires`.
- **Version :** pas de nouvelle version de l'intégration. Le lot ajoute des prises, du montage, des médias et de la documentation.

## Le besoin

Demandé par l'utilisateur le 13/12/2026 :

> J'aimerais faire des modes opératoires avec sous-titres pour chaque étape importante, pour les parents comme pour les enfants (vidéos et doc écrites).

Il a validé la liste et les formats ci-dessous (« Go pour commencer »).

Un mode opératoire montre **une tâche du début à la fin**, étape par étape, et chaque étape est sous-titrée. C'est différent des clips de P4-b, qui présentent une fonction en 20 à 30 s, sans détailler les gestes.

## La liste

Utilise la famille fictive des tests : Claire et Marc sont les parents, Léa et Inès les enfants. Tom est un enfant de plus si besoin. Tout se passe dans la Home Assistant jetable.

### Pour les parents (ordinateur ou téléphone, selon ce qui est le plus naturel)

1. **Premier réglage.** Ajouter l'intégration (Paramètres › Appareils et services), ouvrir le Kanban, puis créer les membres (parents, enfants, avatars), les groupes et les projets.
   - L'installation depuis le Marketplace n'est pas filmée : elle demande un compte GitHub. Elle reste décrite dans `developpement/mise-en-service.md`, et la page écrite y renvoie.
2. **Créer un ticket.** Titre, projet, assignation, échéance, picto, coup de main.
3. **Créer une tâche récurrente.** Fréquence, jours, rotation, « Le jour prévu, pas avant », « À partir de » 17:30. Puis la retrouver dans Paramètres › Tâches récurrentes, et « Modifier la règle ».
4. **Utiliser les modèles de tâches.** Enregistrer un ticket comme modèle, puis l'ajouter en un clic.
5. **Préparer la tablette des enfants.** Mode enfants, l'enfant choisi en premier, la carte murale.
6. **Valider les idées et les coups de main.** La liste « À valider », « À vérifier », « Pas encore », puis la validation depuis la notification du téléphone (émulateur Android, comme en P4-b).
7. **Proposer des envies et répondre aux demandes.** Une envie avec son prix et les enfants visés ; une demande d'enfant ; « Oui ».
8. **Recevoir les notifications sur son téléphone.** Le lien entre le membre et son téléphone (app Companion) dans les Paramètres, puis une notification reçue (émulateur).
9. **Changer la langue.** Paramètres › Options › Langue.

### Pour les enfants (tablette, phrases simples, tutoiement)

1. **Dire qui tu es.** « Qui es-tu ? », puis toucher son avatar.
2. **Prendre une tâche et la finir.** « C'est moi ! », « J'y vais », « J'ai fini », puis l'étoile.
3. **Proposer une idée.**
4. **Voir ses étoiles et demander une envie.**

L'analyste peut regrouper, découper ou réordonner les étapes si c'est plus clair. Il ne retire pas de mode opératoire sans le dire dans la PR.

## Les formats

- **Vidéo**, une par mode opératoire, en français et en anglais :
  - 30 à 90 s, au plus 120 s pour le premier réglage ;
  - sans son ;
  - même habillage que les vidéos de P4-b : carton de titre, carton de fin, curseur ou point de toucher visible ;
  - **chaque étape a un sous-titre numéroté et incrusté** (« Étape 2 · Touche « C'est moi ! » »), visible pendant toute l'étape ;
  - **un fichier de sous-titres WebVTT** joint par vidéo, avec les mêmes textes et les mêmes temps, tiré du montage et pas écrit à la main.
- **Page écrite**, une par mode opératoire, en Markdown, en français et en anglais (`docs/modes-operatoires/`, une page d'index par langue) :
  - les étapes sont numérotées, avec les mêmes textes que les sous-titres, enrichis si besoin ;
  - chaque étape a une capture prise **au même moment dans la même prise** que la vidéo, en WebP, légère et recadrée sur ce qui compte ;
  - un lien vers la vidéo et son image fixe, comme les clips des guides.
- **Fiches imprimables pour les enfants :** une par mode opératoire enfant, en français et en anglais, en PDF A4. Grandes images, une phrase par étape, numéros bien visibles, à coller près de la tablette. Elles sont générées depuis une page HTML par le Chromium du studio (`page.pdf`), sans outil de plus. Le dépôt garde les PDF s'ils restent légers (moins de 1 Mo chacun).
- **Où ranger les vidéos :** les MP4 et les VTT vont en pièces jointes de la release, comme les vidéos de P4-b, sous des noms plats (`mode-parents-02-creer-un-ticket-fr.mp4`, par exemple ; l'analyste fixe la convention). Les liens visent le tag des autres vidéos (`v1.6.0`), et `tests/test_video_docs.py` doit les couvrir.

## Comment

- **Réutilise l'outillage de P4-b** : le studio Docker, `compose.yml`, `refaire.sh`, les gestes lents, les repères, `montage.toml`, les textes `textes/<langue>.toml`, l'émulateur, `verifier.py`, `planches.py`, et le workflow `videos.yml`.
  - Une prise par mode opératoire, avec un repère par étape.
  - Le montage découpe par repères et pose le sous-titre de chaque étape.
  - Les textes des étapes servent à la fois pour les sous-titres incrustés, le VTT, la page écrite et la fiche : **une seule source par langue**.
  - Les pages Markdown peuvent être générées depuis cette source, avec un test qui vérifie qu'elles sont à jour, ou bien écrites à la main avec un test de cohérence. L'analyste choisit et justifie.
- **Une commande refait tout**, sur le poste comme en CI : par exemple `refaire.sh fr modes`, ou une cible à part. Elle est documentée dans `developpement/README.md`. Compte le temps de tournage ; s'il devient long, découpe en plusieurs jobs.
- **Les données de démonstration :** pour le premier réglage, une HA vierge, sans famille ; pour les autres, le jeu de P4-b, complété si besoin.
- Ne change pas le comportement de l'intégration ni du panneau pour la vidéo. Un réglage d'affichage reste dans l'outillage de test.

## Règles

- **Aucun vrai prénom**, aucune donnée ni capture de la maison. Seulement la Home Assistant jetable et la famille fictive.
- Textes :
  - pour les parents, le ton des guides et le glossaire FR/EN de `brief-P3-f.md` ;
  - pour les enfants, des phrases courtes au tutoiement, avec les mots de l'interface du mode enfants.
- Les sous-titres sont courts (une ligne, rarement deux) et nomment le bouton à toucher **tel qu'il est écrit à l'écran**, dans la langue de la vidéo.
- Ne touche pas aux vidéos existantes : présentation, accroche et clips.

## Tests et vérification

- Les prises tournent sans erreur, dans les deux langues, en CI (`videos.yml`) et avec le studio sur le poste.
- `verifier.py`, ou son équivalent, contrôle :
  - durées, poids et formats ;
  - un sous-titre par étape ;
  - des VTT valides et alignés sur les vidéos ;
  - des captures présentes ;
  - des PDF lisibles.
- Regarde les planches et les captures : textes lisibles, rien de coupé, aucune page d'erreur ni de connexion, langue de l'interface conforme, prénoms d'exemple seulement. Un sous-titre doit correspondre à ce qu'on voit.
- Tests Python : pages et liens, textes complets en FR et EN, cohérence entre les sous-titres, la page et la fiche.

## Documentation

- `docs/modes-operatoires/` : les index et les pages, en FR et en EN.
- `docs/guide/guide-utilisateur.md` et `user-guide.md` : un lien vers les modes opératoires en tête, et dans chaque section concernée.
- `README.md` : un lien vers les modes opératoires.
- `developpement/README.md` : comment les refaire.
- `developpement/brief-commun.md` : un paragraphe de décisions du lot P4-c.

## Après la PR

- L'orchestrateur ouvre la PR, attend la CI et fait regarder à l'utilisateur quelques vidéos, captures et fiches.
- Il **ne fusionne pas** et ne crée **ni tag ni release** sans l'accord de l'utilisateur. Les MP4 et les VTT sont joints à la release v1.6.0 quand l'utilisateur a donné son accord, avant la fusion, pour que les liens marchent dès qu'elle a lieu.

## Questions bloquantes

Aucune. Note les choix faits par défaut comme questions Q1, Q2… de P4-c dans l'analyse et dans la PR. Si une étape ne se filme pas proprement, remplace-la par la plus proche et dis-le.
