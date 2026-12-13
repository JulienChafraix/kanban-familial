# Analyse du lot P4-c : les modes opératoires

Lot P4-c du Kanban familial, carte **d30** (modes opératoires). Il fait aussi avancer la carte **d24** (documentation complète), sans le site.
Analyse rédigée le 13/12/2026 sur la branche `p4c-modes-operatoires`, tirée de `main` à 13e4057 (version 1.6.0 publiée, vidéos 1.6.0 fusionnées par la PR #23).

**Aucune nouvelle version de l'intégration.** Le stockage (1.13), l'API (48 commandes, protocole 1), le panneau et la carte ne changent pas. Le lot ajoute des prises, du montage, des médias et de la documentation, et il réutilise l'outillage vidéo de P4-b.

**Sources lues :**
- `developpement/brief-P4-c.md` (en entier) ; `developpement/brief-commun.md` (en entier) ; `CLAUDE.md` ;
- `developpement/analyses/P4-b.md` (en entier, complément du 11/12/2026 compris) ;
- l'outillage vidéo :
  - `e2e/videos/` : `prises.spec.ts`, `preparer.ts`, `outils/prise.ts` et `geste.ts`, `android/telephone.ts` ;
  - `e2e/playwright.videos.config.ts` ;
  - `outils/video/` : `montage.py`, `sequences.py`, `habillage.py`, `verifier.py`, `montage.toml`, `textes/fr.toml`, `refaire.sh` ;
  - `.github/workflows/videos.yml` ;
  - `tests/test_video_docs.py`, `test_video_textes.py`, et les noms des tests de `test_video_montage.py` et `test_video_studio.py` ;
- les e2e `tests/parcours.spec.ts` (ajout de l'intégration par l'interface, création des membres et d'un projet) et `tests/captures.spec.ts` (captures 02-01, 03-05, 07-01), et `donnees/exemple.ts` ;
- le panneau :
  - `frontend/src/textes/fr.ts` et `en.ts`, et `i18n/langue.ts` ;
  - les composants cités plus bas, dont `kf-entete`, `kf-fiche`, `kf-repeter`, `kf-fiche-modele`, `kf-menu-modeles`, `kf-parametres` et les `kf-param-*`, `kf-coups-a-verifier`, `kf-idees-a-valider`, `kf-formulaire-envie`, `kf-param-envies`, `kf-idee-enfant`, `kf-choix-envie`, `kf-vue-un-enfant` ;
  - la carte : `carte/kf-carte-murale.ts` et `kf-editeur-carte.ts` ;
- l'intégration : `translations/fr.json` et `en.json`, `manifest.json`, `const.py` (titre du panneau), `langues/fr.py` et `en.py` (titres et boutons des notifications) ;
- `docs/guide/guide-utilisateur.md` (plan, sections 2, 3, 5, 6, 7) et `user-guide.md` (plan) ; `developpement/mise-en-service.md` (plan) ; `developpement/README.md` (« Les vidéos »).

**Questions bloquantes du brief :** aucune. Les choix faits par défaut sont les questions Q1 à Q13 de la section 11. Deux gestes demandés ne se filment pas proprement, et je les remplace par le plus proche (section 4.9) :
- l'ajout de la carte murale dans l'éditeur de tableau de bord de HA ;
- la connexion de l'app Companion.

---

## 1. Contexte

Le 13/12/2026, l'utilisateur a demandé :

> J'aimerais faire des modes opératoires avec sous-titres pour chaque étape importante, pour les parents comme pour les enfants (vidéos et doc écrites).

Il a validé la liste des 13 modes opératoires et les formats du brief (« Go pour commencer »).

| Décision qui s'applique | Source |
|---|---|
| Un mode opératoire montre une tâche du début à la fin, étape par étape, chaque étape sous-titrée. C'est différent des clips de P4-b | brief P4-c, « Le besoin » |
| 9 modes pour les parents, 4 pour les enfants ; l'analyste peut regrouper, découper ou réordonner les étapes, mais ne retire aucun mode sans le dire | brief P4-c, « La liste » |
| Vidéo de 30 à 90 s (120 s au plus pour le premier réglage), sans son, avec l'habillage de P4-b et le sous-titre numéroté de l'étape visible pendant toute l'étape | brief P4-c, « Les formats » |
| Un WebVTT par vidéo, tiré du montage, avec les mêmes textes et les mêmes temps | brief P4-c, « Les formats » |
| Une page Markdown par mode et par langue (`docs/modes-operatoires/`, un index par langue). Une capture WebP par étape, prise au même moment de la même prise que la vidéo | brief P4-c, « Les formats » |
| Une fiche PDF A4 par mode enfant et par langue, générée par `page.pdf` du Chromium du studio, de moins de 1 Mo | brief P4-c, « Les formats » |
| MP4 et VTT joints à la release, sous des noms plats ; les liens visent `v1.6.0` ; `test_video_docs.py` les couvre | brief P4-c, « Les formats » |
| Réutiliser le studio, `compose.yml`, `refaire.sh`, les gestes, les repères, l'émulateur, `verifier.py`, `planches.py` et `videos.yml` ; une prise par mode, un repère par étape ; une seule source de textes par langue | brief P4-c, « Comment » |
| Une commande refait tout, sur le poste comme en CI ; découper en plusieurs jobs si c'est long | brief P4-c, « Comment » |
| HA vierge pour le premier réglage ; jeu de P4-b, complété, pour les autres | brief P4-c, « Comment » |
| Aucun vrai prénom ; Claire et Marc parents, Léa et Inès enfants, Tom en réserve | brief P4-c, « Règles » ; brief commun (28/11) |
| Parents : ton et glossaire des guides (`brief-P3-f.md`). Enfants : phrases courtes au tutoiement, avec les mots du mode enfants | brief P4-c, « Règles » |
| Le sous-titre nomme le bouton tel qu'il est écrit à l'écran, dans la langue de la vidéo | brief P4-c, « Règles » |
| Ne pas toucher aux vidéos de P4-b ni au comportement de l'intégration ou du panneau | brief P4-c, « Règles » et « Comment » |
| Pas de fusion, de tag ni de release sans l'accord de l'utilisateur. Les MP4 et VTT sont joints à v1.6.0 avant la fusion, avec son accord | brief P4-c, « Après la PR » |
| Docker Desktop et l'émulateur Android (`kanban-video`) tournent sur le poste ; HA jetable publiée sur `127.0.0.1` seulement | brief commun, « Environnement » (11/12/2026) |

---

## 2. Périmètre

### 2.1 Dans le lot

1. **13 prises** Playwright, une par mode, dans `developpement/e2e/videos/modes/`, réparties en trois lots de tournage (section 7.6).
   - Chaque étape a un repère.
   - Chaque geste note le texte du bouton touché.
   - Chaque étape note le cadre de sa capture.
2. **L'extension du montage** (`developpement/outils/video/`) :
   - une étape devient un segment ;
   - le sous-titre numéroté reste à l'écran pendant toute l'étape ;
   - un VTT par vidéo ;
   - une capture recadrée par étape ;
   - une image fixe par vidéo ;
   - la page HTML des fiches enfants.
3. **Les fiches PDF** des 4 modes enfants, en FR et en EN, imprimées par `page.pdf` dans le studio.
4. **Les pages Markdown**, générées depuis la source des textes : 13 pages et un index, par langue, avec un test de fraîcheur.
5. **La vérification** : `verifier.py` étendu (durées, poids, VTT, un sous-titre par étape, bouton nommé = bouton touché, captures, PDF), et `planches.py` étendu (une image nette par étape).
6. **La CI** : `videos.yml` gagne une dimension `cible` (`presentation`, `modes-a`, `modes-b`, `modes-c`).
7. **La commande** : `refaire.sh <fr|en> [presentation|modes|modes-a|modes-b|modes-c]`, documentée dans `developpement/README.md`.
8. **La documentation** :
   - `docs/modes-operatoires/` ;
   - les liens en tête et dans les sections des deux guides ;
   - `README.md` ;
   - `developpement/README.md`.
9. **Les tests Python** : textes, montage, documents, publication, studio et workflow (section 9).

### 2.2 Hors lot

| Élément | Lot, ou raison |
|---|---|
| Site GitHub Pages FR/EN (carte d24), lecture des vidéos dans la page avec `<track>` | plus tard (brief P4-c) ; il reprendra ces MP4, VTT, pages et captures |
| Installation depuis le Marketplace | demande un compte GitHub (brief) ; décrite dans `mise-en-service.md` § 3 et le guide § 2, et la page du premier réglage y renvoie |
| Ajout de la carte au tableau de bord par le sélecteur de cartes de HA | trop fragile (4.9) ; on filme son éditeur visuel, et la page renvoie au guide § 7.1 (Q1) |
| Connexion de l'app Companion (écran de connexion, permissions) | trop fragile et long (4.9) ; on filme le résultat, puis une notification reçue (Q2) |
| Voix, musique, sous-titres traduits dans d'autres langues | hors brief |
| Refaire les vidéos de P4-b (présentation, accroche, clips) | règle du brief : on n'y touche pas |
| Toute modification de l'intégration, du panneau, de la carte, du stockage ou de l'API ; nouvelle version | règle du brief |
| `brief-commun.md`, conception, `CLAUDE.md`, suivi, cockpit | l'orchestrateur, pas le développeur (5.2) |

---

## 3. Critères d'acceptation

- **CA1 · Les 13 prises tournent dans les deux langues.**
  - `videos.yml` réussit sur la PR pour `modes-a`, `modes-b` et `modes-c`, en `fr` et en `en`.
  - Chaque prise écrit ses images, son `reperes.json` (un repère par étape) et son `etapes.json` (texte du bouton touché et cadre de la capture, par étape).
- **CA2 · La liste est complète.**
  - Les 9 modes parents et les 4 modes enfants de la section 5 existent, dans cet ordre, avec les identifiants de 4.7.
  - Aucun mode du brief n'est retiré.
  - Les remplacements de 4.9 sont signalés dans la PR.
- **CA3 · Durées.**
  - Chaque vidéo de mode dure de 30 à 90 s, cartons compris ; le premier réglage, 120 s au plus.
  - Chaque étape dure 4 s au moins à l'écran.
  - `modes.toml` le garantit, et `verifier.py` le contrôle sur les MP4.
- **CA4 · Formats, comme P4-b.**
  - H.264 `yuv420p`, 1920×1080, 30 i/s, sans piste audio, `+faststart`.
  - 12 Mo au plus par vidéo, grâce à l'échelle de CRF.
  - Même habillage : carton de titre, carton de fin, cadres neutres, curseur ou point de toucher à chaque geste.
- **CA5 · Le sous-titre de l'étape.**
  - Chaque étape a un sous-titre incrusté, de la forme « Étape N · texte » ou “Step N · text”.
  - Il est visible du repère de l'étape jusqu'au repère de la suivante, et le dernier jusqu'au carton de fin.
  - Un seul à la fois.
  - Une ligne visée, deux au plus (56 caractères par ligne).
- **CA6 · Le sous-titre nomme ce qu'on voit.**
  - Quand une étape touche un bouton, son sous-titre cite le texte du bouton entre guillemets, « … » ou ‘…’.
  - Ce texte se retrouve dans le texte noté au moment du geste (`etapes.json`).
  - `verifier.py` échoue sinon.
  - Pour le panneau et les notifications, un test vérifie aussi que ce texte figure dans le dictionnaire de la langue.
- **CA7 · Une seule source par langue.**
  - Les titres, les sous-titres et les compléments des pages viennent de `outils/video/modes/fr.toml` et `en.toml`, et nulle part ailleurs.
  - Ces deux fichiers ont les mêmes clés.
  - Le sous-titre incrusté, le VTT, la page et la fiche prennent le même texte.
- **CA8 · Le VTT.**
  - Un fichier `.vtt` par MP4, en UTF-8, qui commence par `WEBVTT`.
  - Une réplique par étape, numérotée et dans l'ordre, au format `hh:mm:ss.ttt --> hh:mm:ss.ttt`.
  - Mêmes temps (au millième près) et même texte que le sous-titre incrusté, tirés du plan du montage (`montage-modes-<lot>.json`).
  - La dernière réplique finit avant la fin de la vidéo.
  - `&` et `<` sont échappés.
- **CA9 · Les captures.**
  - Une capture WebP par étape et par langue, tirée de la vidéo normalisée de la même prise, au temps noté par la prise.
  - Elle est recadrée sur la région notée, avec une marge.
  - 1000 px de large au plus, 100 Ko au plus, sans métadonnées.
- **CA10 · Les pages.**
  - `docs/modes-operatoires/fr/` et `en/` : un `README.md` (index) et 13 pages chacun, générés par `modes.py pages`, et identiques à ce que la commande produit (test de fraîcheur).
  - Chaque page porte :
    - les étapes numérotées, avec le texte du sous-titre en gras, suivi de son complément ;
    - la capture de chaque étape ;
    - l'image fixe, qui mène au MP4 ;
    - le lien du VTT ;
    - les liens vers la version de l'autre langue, l'index et les sections des guides ;
    - pour un mode enfant, la fiche PDF.
- **CA11 · Les fiches enfants.**
  - 8 PDF : 4 modes, en FR et en EN.
  - Une page A4 chacun, de 1 Mo au plus, avec un numéro bien visible, une phrase (le sous-titre) et une grande image par étape.
  - Ils sont imprimés par `page.pdf` dans le studio, sans autre outil.
  - `verifier.py` contrôle l'en-tête `%PDF-`, la fin `%%EOF`, une seule page, le format A4 et le poids.
- **CA12 · Une commande refait tout.**
  - `docker compose -f developpement/outils/video/compose.yml run --rm --build studio <fr|en> modes` refait les 13 modes d'une langue sur le poste, dans une seule HA neuve.
  - En CI, la même commande tourne lot par lot : `modes-a`, `modes-b`, `modes-c`.
  - `refaire.sh <l>`, sans cible, refait toujours la présentation, comme avant.
- **CA13 · La CI.**
  - `videos.yml` a une matrice `langue × cible`, et l'émulateur seulement pour `presentation` et `modes-b`.
  - La purge des secrets passe avant tout dépôt.
  - Artefacts : `modes-<l>-<lot>` (MP4 et VTT), `medias-modes-<l>-<lot>` (images fixes, captures, PDF), `planches-modes-<l>-<lot>`, `prises-modes-<l>-<lot>`.
  - Le résumé du job donne un tableau par sortie.
- **CA14 · Les replis sont visibles.**
  - Sans émulateur, les étapes de notification des modes 6 et 8 prennent leur texte de repli (carte « Texte réel de la notification », comme P4-b).
  - Le résumé du job et `montage-modes-<lot>.json` le disent.
  - Les médias commités viennent d'une exécution **sans repli**.
- **CA15 · Documentation.**
  - `guide-utilisateur.md` et `user-guide.md` ont, en tête, un lien vers l'index des modes opératoires de leur langue, et un lien vers le bon mode dans chaque section de `modes.toml` (`sections`).
  - `README.md` a un lien vers les deux index.
  - `developpement/README.md` explique comment refaire les modes opératoires et joindre les MP4 et VTT à v1.6.0.
- **CA16 · Liens et tag.**
  - Tous les liens vers un MP4 ou un VTT, dans les guides, le README, `developpement/README.md` et `docs/modes-operatoires/`, visent `releases/download/v1.6.0/`.
  - Ils pointent vers un nom produit par `montage.toml` ou `modes.toml` (`test_video_docs.py` étendu).
- **CA17 · Rien ne change ailleurs.**
  - `git diff main -- developpement/custom_components developpement/frontend` est vide.
  - Ne bougent pas : `montage.toml`, `textes/fr.toml`, `textes/en.toml`, `e2e/videos/prises.spec.ts`, les médias de `docs/media/` (GIF, `clips/`), le manifeste, `CHANGELOG.md`.
  - Les tests de P4-b passent sans changement de fond.
- **CA18 · Garde-fous de publication.**
  - `test_publication.py` couvre les nouvelles images (`docs/media/modes/`, `docs/modes-operatoires/images/`) et les PDF (poids, en-tête).
  - `test_donnees_neutres.py` couvre `outils/video/modes/` et `e2e/videos/modes/`.
  - `developpement/README.md` permet les prénoms d'exemple dans `docs/modes-operatoires/`.
  - Les sous-titres ne nomment personne.

---

## 4. Choix argumentés

### 4.1 Un mode = une prise ; une étape = un segment

Une prise par mode, comme le veut le brief, et un repère au début de chaque étape, posé juste avant le geste.

Le montage découpe la prise **d'un repère d'étape au suivant**. Chaque étape devient un segment de `sequences.calculer_segment`, déjà testé :
- `depuis` : le repère de l'étape ;
- `jusqua` : le repère de l'étape suivante (`fin` pour la dernière) ;
- `duree` : la durée fixée dans `modes.toml` ;
- la vitesse est calculée pour tenir dans cette durée, bornée de 0,85 à 3, ou à `vitesse_max` (4 au plus) pour une étape répétitive ;
- une prise trop courte gèle sa dernière image, avec un avertissement, comme dans P4-b.

Pourquoi un segment par étape plutôt qu'un seul segment par mode :
- chaque étape garde sa propre vitesse, ce qui évite une saisie lente qui imposerait son rythme à toute la vidéo ;
- la durée de chaque étape est fixe, donc **le plan est connu d'avance** : les pages donnent la durée exacte de la vidéo sans l'avoir montée, et le test de durée se fait sans ffmpeg ;
- le sous-titre de l'étape couvre tout le segment par construction (4.2).

Entre deux étapes, pas de fondu de la vidéo (`fondu = 0`). Les coupes tombent sur le même repère, dans la même vidéo normalisée, donc l'image est continue. Le fondu de 0,3 s reste seulement à l'entrée de la première étape et à la sortie de la dernière.

Un mode = une sortie : carton de titre (3 s), les étapes, carton de fin (3 s).

### 4.2 Le sous-titre d'étape, continu

- Chaque segment d'étape porte **une** légende, de `a = 0` à `duree − 0,15`. Le sous-titre est donc à l'écran pendant toute l'étape, puis le suivant prend sa place après un fondu de 0,25 s, ce qui marque le changement d'étape. `_sans_chevauchement` garantit un seul sous-titre à la fois.
- Le texte est composé par l'atelier : `commun.etape` = « Étape {n} · {texte} » / “Step {n} · {texte}”.
- Il est dessiné par `habillage.sous_titre_etape(n, texte)`, une variante de `legende` (même bande du bas, même pastille blanche, même police de 42 px), avec « Étape N · » en gras.
- Le texte est déjà résolu (champ `texte` de `Legende`), sans passer par une clé de `textes/<l>.toml`. Les tests de P4-b (`test_cles_utilisees`) restent donc vrais.
- Pas d'émoji dans les sous-titres. Les flèches et symboles qui font partie d'un bouton sont permis : « ← Tableau », « Coup de main ★ », « + Ajouter un membre ».
- **Écart (relecture du 13/12/2026).** Noto Sans, la police du studio, n'a ni « ← » (U+2190) ni « ★ » (U+2605) : ils sortaient en carré à l'écran. Les sous-titres et le bouton cité les omettent donc : « Touchez « Tableau » », « Choisissez « Coup de main » » (la recherche de sous-chaîne de `bouton_note_ok` passe toujours). `test_jeu_de_caracteres` ne les permet plus, et `habillage.verifier_glyphes` refuse au dessin tout caractère qui se dessine comme le glyphe .notdef (même rendu que U+E000) ; `test_tous_les_sous_titres_dans_la_police` l'applique à tous les sous-titres de P4-c et à toutes les légendes de P4-b. Dans la section 5, la colonne du bouton garde son libellé exact dans l'interface.

### 4.3 Une seule source par langue, et des pages générées

**La source.** `outils/video/modes/fr.toml` et `en.toml` portent tous les textes. `outils/video/modes/modes.toml` porte la structure, sans aucun texte : prises, écrans, repères, durées, captures, sections des guides, lots. C'est le même partage que `textes/<l>.toml` et `montage.toml` en P4-b.

J'ai écarté l'ajout d'une section `[modes]` dans `textes/<l>.toml` :
- les tests de P4-b (mêmes clés, toutes citées par `montage.toml`, longueurs des légendes) s'appliqueraient aux modes, ou devraient être réécrits ;
- or le brief interdit de toucher aux vidéos de P4-b, et un fichier à part les laisse intacts.

Par mode, dans `<l>.toml` :
```toml
[modes.parents-02-creer-un-ticket]
titre = "Créer un ticket"                      # carton, page, index
resume = "Un ticket complet : titre, projet, …"  # index, page
avant = "Le Kanban est installé …"             # page : « Avant de commencer » (facultatif)
apres = "…"                                    # page : « Et ensuite » (facultatif)

[modes.parents-02-creer-un-ticket.etapes.nouveau]
sous_titre = "Touchez « Nouveau ticket »"      # vidéo, VTT, page (en gras), fiche
bouton = "Nouveau ticket"                      # texte du bouton touché (facultatif)
detail = "Le bouton est en haut à droite, à côté de la roue."  # page seulement (facultatif)
sous_titre_repli = "…"                         # étapes de notification seulement
```
Plus `[commun]` : `etape` (« Étape {n} · {texte} »), le carton de fin, les mots des pages (« Les étapes », « Avant de commencer », « Vidéo ({s} s) », « Sous-titres (WebVTT) », « Fiche à imprimer (PDF) », « English version »…).

**Pages générées, avec un test de fraîcheur, plutôt qu'écrites à la main.** C'est le choix retenu :
- **Une seule source, vraiment.** Une page écrite à la main recopie chaque sous-titre. Un test de cohérence repèrerait les écarts, mais ne les empêcherait pas, et chaque retouche d'un sous-titre (par exemple après lecture des planches) demanderait de corriger trois endroits. Générée, la page suit d'elle-même.
- **Le brief demande « les mêmes textes que les sous-titres, enrichis si besoin ».** Le champ `detail` sert à enrichir, sans dupliquer le sous-titre.
- **Le contenu est très régulier** (titre, liens, étapes numérotées, captures) : un gabarit Python de la bibliothèque standard suffit, sans dépendance.
- **Le test de fraîcheur** (`test_modes_pages_a_jour`) régénère les 28 fichiers en mémoire et les compare au dépôt. Il tourne dans `ci.yml`, sans ffmpeg ni HA, et sur Windows (`modes.py pages` n'utilise que `tomllib` et `pathlib`). La durée affichée (« Vidéo (62 s) ») vient de `modes.toml`, et les chemins des médias sont déterministes. La génération ne dépend donc pas des médias.
- **Le prix à payer.** On ne retouche pas une page à la main : on change `<l>.toml`, puis `python outils/video/modes.py pages`. Un en-tête `<!-- Généré par … : ne pas modifier à la main -->` le rappelle, et le test le rappelle aussi en cas d'oubli.

**La fiche** reprend le sous-titre mot pour mot, sans texte à part (Q9). Les sous-titres des enfants sont déjà des phrases courtes, et la cohérence entre vidéo, page et fiche est ainsi garantie.

### 4.4 Le VTT, tiré du montage

- `modes.py assembler` écrit, à côté de chaque MP4, `<nom>.vtt`, à partir du **plan réel** du montage. C'est ce plan qui dit si un texte de repli a servi :
  - début de la réplique : temps de début du segment de l'étape dans la vidéo, cartons compris ;
  - fin de la réplique : celle de la légende, `debut + duree − 0,15`.
- Le format suit WebVTT ([MDN, WebVTT format](https://developer.mozilla.org/en-US/docs/Web/API/WebVTT_API/Web_Video_Text_Tracks_Format)) :
  - fichier UTF-8 commençant par `WEBVTT`, puis une ligne vide ;
  - chaque réplique a un identifiant (`etape-1`…), une ligne `00:00:03.000 --> 00:00:09.850`, puis le texte ;
  - le texte ne contient ni `-->`, ni ligne vide, et `&` et `<` deviennent `&amp;` et `&lt;`.
- **Les cartons ne sont pas sous-titrés** : le VTT couvre les étapes, comme le sous-titre incrusté (Q12).
- **Pourquoi un VTT alors que le texte est incrusté** : pour l'accessibilité (lecteur d'écran, traduction automatique, recherche), pour un lecteur qui le charge à côté du MP4, et pour le futur site (d24), qui pourra le poser en `<track>`.

### 4.5 Les captures : au même moment, dans la même prise

- **Le moment.** La prise appelle `gestes.capture(etape, region)` au moment qui illustre l'étape. Par défaut, c'est l'instant du geste : point de toucher ou clic visible sur le bouton. Quand l'étape montre un résultat (« Bravo ! +1 étoile », la notification reçue), c'est une fois le résultat à l'écran. Elle note dans `etapes.json` :
  - `t` (ms) et l'écran ;
  - le cadre de la région (`boundingBox`, en px CSS), avec une marge de 24 px, ramené dans la fenêtre, et de 480×300 px CSS au moins ;
  - la densité.
- **L'extraction.** `modes.py captures` tire l'image du **MP4 normalisé de l'écran** (`prises.py`, CRF 12, en pleine définition) au temps `(t − debut)/1000` :
  ```
  ffmpeg -ss <t> -i <ecran>.mp4 -frames:v 1 -vf crop=w:h:x:y
  ```
  Les dimensions sont multipliées par la densité (1,5 ou 2).
- **La conversion.** `images_guide.convertir(source, destination, largeur_max=1000, taille_max=100*1024)` : deux paramètres facultatifs ajoutés, les valeurs actuelles restant celles par défaut. On obtient un WebP sans métadonnées.
- **Pourquoi pas `page.screenshot` pendant la prise.**
  - L'image ne serait pas une image de la vidéo.
  - `playwright.videos.config.ts` rappelle qu'une capture par screencast à la taille par défaut peut verrouiller celui des prises en 800×500.
  - Les JPEG sont effacés après la normalisation, et le MP4 normalisé reste dans l'artefact `prises-*`, ce qui permet de refaire les captures sans HA.
- **Le téléphone Android** : la capture vient de son film normalisé (780×1688), recadré sur le haut, où se trouve le volet.

### 4.6 Les fiches PDF : une page HTML imprimée par Chromium

- `modes.py fiches` écrit, pour chaque mode enfant et chaque langue, `travail/fiches/<id>-<l>.html` et ses images. Ce sont les captures, en **JPEG** qualité 85, de 1200 px de large au plus (voir R7 sur le poids).
- Mise en page, en CSS `@page { size: A4; margin: 12mm }` :
  - le titre en 28 pt ;
  - une grille de deux colonnes, avec par étape un numéro dans un rond de 18 mm (40 pt), la phrase en 20 pt et l'image en dessous ;
  - un pied discret « Kanban familial · Mode opératoire ».
  - Police Noto Sans, celle du studio. Aucune ressource extérieure.
- `e2e/videos/modes/pdf.ts` (Node, dans le studio) ouvre chaque page et appelle :
  ```ts
  page.pdf({ path, format: "A4", printBackground: true, preferCSSPageSize: true })
  ```
  [Playwright, `page.pdf`](https://playwright.dev/docs/api/class-page#page-pdf) :
  - le PDF utilise les médias `print` ;
  - `printBackground` vaut `false` par défaut ;
  - `preferCSSPageSize` fait primer `@page` ;
  - `format` accepte `A4`.
  La génération de PDF n'existe que dans Chromium, celui du studio.
- On ajoute aussi `-webkit-print-color-adjust: exact`, pour garder les couleurs (même page).
- Les 8 PDF vont dans le dépôt (`docs/modes-operatoires/fiches/`), puisqu'ils restent sous 1 Mo (brief).

### 4.7 Noms des fichiers

**Identifiant d'un mode :** `<public>-<NN>-<titre-court>`, en français dans les deux langues, comme les clips de P4-b (`clip-envies-en.mp4`) (Q10).

| # | Identifiant |
|---|---|
| P1 | `parents-01-premier-reglage` |
| P2 | `parents-02-creer-un-ticket` |
| P3 | `parents-03-tache-recurrente` |
| P4 | `parents-04-modeles` |
| P5 | `parents-05-tablette` |
| P6 | `parents-06-valider` |
| P7 | `parents-07-envies` |
| P8 | `parents-08-notifications` |
| P9 | `parents-09-langue` |
| E1 | `enfants-01-qui-es-tu` |
| E2 | `enfants-02-prendre-une-tache` |
| E3 | `enfants-03-proposer-une-idee` |
| E4 | `enfants-04-mes-etoiles` |

| Fichier | Nom | Où |
|---|---|---|
| Vidéo | `mode-<id>-<l>.mp4` (ex. `mode-parents-02-creer-un-ticket-fr.mp4`) | release v1.6.0 ; sortie `release/` |
| Sous-titres | `mode-<id>-<l>.vtt` (même base que le MP4) | release v1.6.0 ; sortie `release/` |
| Image fixe | `<id>-<l>.webp`, 1280×720, marque « lecture » | `docs/media/modes/` |
| Capture d'étape | `etape-<EE>-<l>.webp` (EE = numéro sur 2 chiffres) | `docs/modes-operatoires/images/<id>/` |
| Fiche | `<id>-<l>.pdf` (modes enfants) | `docs/modes-operatoires/fiches/` |
| Page | `<id>.md` | `docs/modes-operatoires/fr/` et `en/` |
| Index | `README.md` (GitHub l'affiche en ouvrant le dossier) | `docs/modes-operatoires/fr/` et `en/` |
| Accueil | `docs/modes-operatoires/README.md` : deux liens, Français et English | `docs/modes-operatoires/` |
| Prise | dossier `<id>/` | `VIDEO_PRISES/<l>/` (à côté des prises de P4-b) |
| Plan | `montage-modes-<lot>.json` | sortie |

### 4.8 Quel écran pour quel mode

- **Parents : l'ordinateur** (1280×800, densité 1,5).
  - Le bouton « Modèles » n'existe pas au téléphone (`kf-entete`, `this.modeles && !this.etroit`), et « + Nouveau ticket » y perd son texte.
  - La fiche et les Paramètres sont plus lisibles à l'ordinateur.
  - C'est aussi l'écran des clips.
- **Le téléphone** ne sert qu'aux notifications (P6 et P8), sur l'**émulateur Android** de P4-b avec l'app Companion. L'ordinateur et le téléphone sont alors côte à côte : l'ordinateur prend la place de la tablette, et `habillage.rectangles` est étendu en ce sens.
- **Enfants : la tablette** (carte murale du tableau de bord « Tablette », compte Tablette), comme T4, la disposition conseillée « un enfant à la fois ».
- **P5** filme l'ordinateur, puis la tablette. Chaque étape choisit son écran (`ecrans = ["tablette"]`) et passe en plein cadre.

Q5 couvre ce choix.

### 4.9 Ce qui ne se filme pas proprement, et le plus proche

| Geste du brief | Constat | Ce qu'on filme | Où c'est écrit |
|---|---|---|---|
| Ajouter l'intégration (P1) | **Filmable.** La recherche dans « Ajouter une intégration » est déjà photographiée par `captures.spec.ts` (02-01 : bouton de rôle « Ajouter une intégration », `dialog-add-integration input`, « Kanban familial »), et le parcours e2e valide le flux | Le vrai chemin : Paramètres › Appareils et services › Ajouter une intégration › « Kanban » › Kanban familial › validation › fin. Pas de repli dans la prise : si HA change, la prise échoue (R3) | page P1 |
| Installer depuis le Marketplace | Il faut un compte GitHub (brief) | Rien. La HA vierge a l'intégration déjà installée (zip dans `custom_components`), comme après le redémarrage | page P1 : lien vers `mise-en-service.md` § 3 et le guide § 2 |
| Ajouter la carte murale à un tableau de bord (P5) | Le sélecteur de cartes de HA (« Ajouter une carte », recherche) n'est filmé ni testé nulle part dans le dépôt, et change d'une version de HA à l'autre. En revanche, l'éditeur visuel d'une carte posée s'ouvre de façon fiable : le tableau de bord en mode édition (`?edit=1`), puis un clic sur la carte, comme pour la capture 07-01 | Le tableau de bord « Tablette » (préparé avec la carte) en mode édition : la carte, son éditeur visuel (Mode enfants, Disposition), puis « Enregistrer » | page P5 : « Pour ajouter la carte », avec les 3 gestes du guide § 7.1 et le YAML minimal (Q1) |
| Lier le téléphone, avec l'app Companion (P8) | La connexion de l'app, pilotée par UI Automator en P4-b, passe par plusieurs écrans de l'app (adresse, connexion, nom de l'appareil, permissions). Elle est fragile, longue, et montre un mot de passe d'exemple qu'on tape | Le résultat dans le panneau : la ligne du parent « Notifications : 1 téléphone », son « Compte Home Assistant » et sa « Personne Home Assistant », la carte « Notifications aux parents », puis « Envoyer un test », reçu dans le volet de l'émulateur | page P8 : « Avant de commencer : installez l'app Companion et connectez-la avec votre compte » (Q2) |
| Le bouton Valider **dans** la notification (P6) | **Filmable** : déjà fait en P4-b (T5, émulateur) | Le volet ouvert, puis « Valider » / “Approve” | repli de P4-b sans émulateur : carte du texte réel, et validation dans la liste |
| Un enfant qui demande une envie, refait un coup de main ou propose une idée, dans un mode parent (P6, P7) | Filmer deux écrans de plus allongerait les modes parents, et c'est le sujet des modes enfants | Le geste de l'enfant est fait par l'API (compte Tablette, `au_nom_de`), hors champ. Le sous-titre le dit (« Quand l'enfant la refait… ») et on voit le résultat arriver | Q6 |

---

## 5. Les 13 modes opératoires

**Conventions des tableaux :**
- **Rep.** : le repère posé au début de l'étape (et l'identifiant de l'étape dans les deux TOML).
- **Bouton** : le texte noté au geste et cité par le sous-titre, avec son origine :
  - **P** : panneau, `frontend/src/textes/<l>.ts` ;
  - **L** : `i18n/langue.ts` ;
  - **N** : notification, `langues/<l>.py` ;
  - **HA** : interface de Home Assistant, contrôlé seulement à la prise.
  J'ai vérifié chaque texte P, L et N dans le code, en FR et en EN.
- **s** : la durée de l'étape à l'écran.
- **Cartons** : 3 s de titre et 3 s de fin dans chaque vidéo.

Les sélecteurs sont ceux des e2e et des prises de P4-b (`data-*`, classes, `id`). On ne cherche un texte que pour une donnée du jeu ou une page de HA.

**Ton.** Les parents sont vouvoyés (« Touchez »), comme dans les guides. Les enfants sont tutoyés (« Touche »), avec les mots du mode enfants : « ta tête », comme dans l'aide de « Qui veut s'en occuper ? » (`enfants.prendre.aide`), et “your picture” en anglais. En anglais, on applique le glossaire de P3-f (task, helping hand, To check, Approve, Not yet, Kids mode).

Les textes ci-dessous sont la première version de `fr.toml` et `en.toml`. Le développeur les ajuste à la longueur (CA5) et après lecture des planches, sans changer le bouton cité.

### 5.1 P1 · Premier réglage, `parents-01-premier-reglage` (ordinateur, Claire, HA vierge ; 107 s)

| # | Rep. | Geste, sélecteur | Bouton FR / EN (origine) | Sous-titre FR | Sous-titre EN | s |
|---|---|---|---|---|---|---|
| 1 | `config` | Barre latérale de HA : `ha-sidebar a[href="/config"]`, puis `a[href="/config/integrations"]` | « Appareils et services » / “Devices & services” (HA) | Paramètres, puis « Appareils et services » | Settings, then ‘Devices & services’ | 7 |
| 2 | `ajouter` | `getByRole("button", { name: JEU.ha.ajouterIntegration })` | « Ajouter une intégration » / “Add integration” (HA) | Touchez « Ajouter une intégration » | Tap ‘Add integration’ | 6 |
| 3 | `chercher` | `dialog-add-integration input` ← « Kanban » (lent), puis `dialog-add-integration` `getByText("Kanban familial")` | « Kanban familial » (nom du manifeste, les deux langues) | Cherchez « Kanban », choisissez « Kanban familial » | Search ‘Kanban’, pick ‘Kanban familial’ | 8 |
| 4 | `valider` | `dialog-data-entry-flow` : bouton de validation, puis bouton de fin | « Terminer » / “Finish” (HA) | Validez, puis touchez « Terminer » | Submit, then tap ‘Finish’ | 8 |
| 5 | `panneau` | `ha-sidebar [href="/kanban-familial"]` (rechargement non filmé si le lien tarde, comme le parcours) | « Kanban » (`TITRE_PANNEAU`, les deux langues) | Ouvrez « Kanban » dans la barre latérale | Open ‘Kanban’ in the sidebar | 6 |
| 6 | `parametres` | `kf-entete button.roue` (nom accessible) | « Paramètres » / “Settings” (P) | Touchez la roue : « Paramètres » | Tap the cog: ‘Settings’ | 5 |
| 7 | `membre` | `kf-param-membres` : bouton « + Ajouter un membre » ; `#kf-membre-prenom` ← Claire ; `[role=radio][data-valeur="parent"]` ; `button.kawaii-choix[data-kawaii="hibou"]` | « + Ajouter un membre » / “+ Add a member” (P) | « + Ajouter un membre » : prénom, rôle, avatar | ‘+ Add a member’: name, role, avatar | 10 |
| 8 | `compte` | `select#kf-membre-compte` ← compte de Claire ; `#kf-membre-personne` ← `person.claire` | « Compte Home Assistant » / “Home Assistant account” (P, libellé) | Un parent : son « Compte Home Assistant » | A parent: their ‘Home Assistant account’ | 8 |
| 9 | `enregistrer` | `form.formulaire-param button[type=submit]` | « Enregistrer » / “Save” (P) | Touchez « Enregistrer » | Tap ‘Save’ | 4 |
| 10 | `autres` | Marc (parent, panda, son compte), Léa (enfant, renard), Inès (enfant, lapin), mêmes gestes ; `vitesse_max = 4` | — | Les autres membres ; les enfants sans compte | The others; children have no account | 12 |
| 11 | `groupes` | `kf-param-groupes` : bouton « + Créer un groupe » ; `#kf-groupe-nom` ← « Les grands » / “Older kids” ; `label.case-membre` Léa, Inès ; « Enregistrer » | « + Créer un groupe » / “+ Create a group” (P) | Groupes : les trois de base, et « + Créer un groupe » | Groups: three ready, and ‘+ Create a group’ | 10 |
| 12 | `projet` | `kf-param-projets` : « + Nouveau projet » ; `#kf-projet-nom` ← « Jardin » / “Garden” ; « Chercher une icône » ← `mdi:flower` ; `button.pastille-couleur` ; `[role=radio][data-valeur="coup_de_main"]` ; « Enregistrer » | « + Nouveau projet » / “+ New project” (P) | « + Nouveau projet » : nom, icône, couleur | ‘+ New project’: name, icon, colour | 12 |
| 13 | `pret` | `.tete-parametres button.retour` | « ← Tableau » / “← Board” (P) | Touchez « Tableau » : tout est prêt | Tap ‘Board’: you're all set | 5 |

- **Total** : 101 s d'étapes + 6 s de cartons = **107 s** (≤ 120).
- **Image fixe** : étape 7.
- **Sections des guides** : 2 (« Ajouter l'intégration »), à travers la section 3, et 3.
- **Labels de HA.** Ceux de HA 2026.11.3 sont dans `donnees/<l>.ts` (`JEU.ha`), et aussi dans `<l>.toml` (`bouton`). L'égalité est contrôlée à la prise (CA6). Le bouton de validation du flux n'est pas cité : son texte varie selon la version de HA (le parcours accepte « Valider », « Soumettre » et “Submit”).
- **En anglais**, l'étape 11 montre les groupes de base sous leur nom français (Parents, Enfants, Tout le monde), comme chez un vrai utilisateur (Q2 de P3-f). Le complément de la page anglaise dit de les renommer ici (Q4).

### 5.2 P2 · Créer un ticket, `parents-02-creer-un-ticket` (ordinateur ; 55 s)

| # | Rep. | Geste, sélecteur | Bouton FR / EN | Sous-titre FR | Sous-titre EN | s |
|---|---|---|---|---|---|---|
| 1 | `nouveau` | `kf-entete button.creer` | « Nouveau ticket » / “New task” (P) | Touchez « Nouveau ticket » | Tap ‘New task’ | 5 |
| 2 | `titre` | `kf-fiche input[name="titre"]` ← « Ranger le garage » / “Tidy the garage” | — (libellé « Titre » / “Title”) | Écrivez le « Titre » | Type the ‘Title’ | 7 |
| 3 | `projet` | `select#kf-fiche-projet` ← `maison` | — (« Projet » / “Project”) | Choisissez le « Projet » | Choose the ‘Project’ | 5 |
| 4 | `assigne` | `button.puce.membre[data-membre="lea"]` | — (« Assigné à » / “Assigned to”) | « Assigné à » : touchez une personne | ‘Assigned to’: tap a person | 5 |
| 5 | `echeance` | `#kf-fiche-echeance` ← demain ; `input[data-champ="heure"]` ← 18:00 | — (« Échéance » / “Due”) | Une « Échéance », avec une heure si besoin | A ‘Due’ date, with a time if needed | 7 |
| 6 | `picto` | `kf-selecteur-picto button.picto-choix` (🧹) | — (« Picto » / “Icon”) | Un « Picto », en grand pour les enfants | An ‘Icon’, shown large for the kids | 5 |
| 7 | `nature` | `.bloc-nature [role="radio"][data-valeur="coup_de_main"]` | « Coup de main » / “Helping hand” (P) | « Coup de main » : il rapporte une étoile | ‘Helping hand’: it earns a star | 6 |
| 8 | `enregistrer` | `kf-fiche button.enregistrer` | « Enregistrer » / “Save” (P) | Touchez « Enregistrer » | Tap ‘Save’ | 4 |
| 9 | `carte` | survol de `[data-ticket="<id>"]` | — | Le ticket est au tableau, avec son étoile | The task is on the board, with its star | 5 |

- **Total** : 49 + 6 = **55 s**.
- **Image fixe** : étape 7.
- **Section** : 4.2.
- Les libellés cités sans être touchés (Titre, Projet…) sont vérifiés par le test statique, pas à la prise.

### 5.3 P3 · Une tâche récurrente, `parents-03-tache-recurrente` (ordinateur ; 73 s)

| # | Rep. | Geste, sélecteur | Bouton FR / EN | Sous-titre FR | Sous-titre EN | s |
|---|---|---|---|---|---|---|
| 1 | `ouvrir` | `section.colonne [data-ticket="<arroser>"] .titre` | — | Ouvrez le ticket à répéter | Open the task to repeat | 5 |
| 2 | `frequence` | `kf-repeter .frequences [role=radio][data-valeur="semaine"]` | « Chaque semaine » / “Every week” (P) | « Répéter » : « Chaque semaine » | ‘Repeat’: ‘Every week’ | 5 |
| 3 | `jours` | `kf-repeter button.jour[data-jour="5"]` (samedi seul) | — | Touchez les jours, ici le samedi | Tap the days, here Saturday | 5 |
| 4 | `rotation` | `.modes-qui [data-valeur="tour_de_role"]` ; `button.puce.membre` Léa, Inès | « À tour de rôle » / “Take turns” (P) | « À tour de rôle » : choisissez les enfants | ‘Take turns’: choose the children | 7 |
| 5 | `apparition` | `.choix-apparitions [data-valeur="le_jour_meme"]` | « Le jour prévu, pas avant » / “On the day, not before” (P) | « Le jour prévu, pas avant » | ‘On the day, not before’ | 5 |
| 6 | `heure` | `#kf-repeter-heure-apparition` ← 17:30 (comme T7) | « À partir de » / “From” (P, libellé) | « À partir de » 17:30 : l'heure où elle apparaît | ‘From’ 17:30: when the card appears | 7 |
| 7 | `apercu` | survol de `kf-repeter .resume-repeter` | — | Le résumé donne les prochaines dates | The summary shows the next dates | 5 |
| 8 | `enregistrer` | `kf-fiche button.enregistrer` | « Enregistrer » / “Save” (P) | Touchez « Enregistrer » | Tap ‘Save’ | 4 |
| 9 | `parametres` | `kf-entete button.roue`, puis survol de `kf-param-recurrences` | « Paramètres » / “Settings” (P) | « Paramètres » : « Tâches récurrentes » | ‘Settings’: ‘Recurring tasks’ | 6 |
| 10 | `modifier` | `[data-regle="<poubelles>"] button.modifier-regle` | « Modifier la règle » / “Edit the rule” (P) | Sans carte au tableau : « Modifier la règle » | No card on the board: ‘Edit the rule’ | 6 |
| 11 | `regle` | fiche de la règle : `#kf-repeter-heure-apparition` ← 18:00 | — | Changez la règle, ici l'heure | Change the rule, here the time | 7 |
| 12 | `enregistrer_regle` | `kf-fiche button.enregistrer` | « Enregistrer » / “Save” (P) | « Enregistrer » : les prochaines cartes suivent | ‘Save’: the next cards follow it | 5 |

- **Total** : 67 + 6 = **73 s**.
- **Image fixe** : étape 6.
- **Section** : 6.
- **Préparation** : la carte de « Sortir les poubelles » est faite avant la prise, donc la règle attend sa prochaine carte et ne propose que « Modifier la règle » (`kf-param-recurrences`, `attend`).

### 5.4 P4 · Les modèles de tâches, `parents-04-modeles` (ordinateur ; 53 s)

| # | Rep. | Geste, sélecteur | Bouton FR / EN | Sous-titre FR | Sous-titre EN | s |
|---|---|---|---|---|---|---|
| 1 | `ouvrir` | titre de « Étendre le linge » / “Hang out the washing” | — | Ouvrez un ticket qui revient souvent | Open a task that often comes back | 5 |
| 2 | `comme_modele` | `kf-fiche button.enregistrer-comme-modele` | « Enregistrer comme modèle » / “Save as template” (P) | Touchez « Enregistrer comme modèle » | Tap ‘Save as template’ | 5 |
| 3 | `pour_qui` | `.segments-modele [data-valeur="chacun"]` ; `button.puce.membre` Léa, Inès | « Chacun » / “Each” (P) | « Chacun » : un ticket par enfant | ‘Each’: one task per child | 7 |
| 4 | `echeance` | `select#kf-modele-echeance` ← `aujourd_hui` | — (« Aujourd'hui » / “Today”) | « Échéance » : « Aujourd'hui » | ‘Due’: ‘Today’ | 5 |
| 5 | `clair` | survol de `#kf-modele-clair` | — (« En clair » / “In short”) | « En clair » dit ce que fera le modèle | ‘In short’ says what it will do | 5 |
| 6 | `enregistrer` | `button.enregistrer-modele` | « Enregistrer » / “Save” (P) | Touchez « Enregistrer » | Tap ‘Save’ | 4 |
| 7 | `menu` | `kf-entete button.bouton-modeles-entete` | « Modèles » / “Templates” (P) | Le moment venu : « Modèles » | When it's time: ‘Templates’ | 5 |
| 8 | `appliquer` | `kf-menu-modeles li.ligne-modele[data-modele="<nouveau>"] button.appliquer-modele` | — (le nom du modèle) | Un toucher sur le modèle : c'est créé | One tap on the template: done | 5 |
| 9 | `message` | survol de `.notification` | « Annuler » / “Undo” (P, cité) | Un ticket chacun ; « Annuler » pendant 8 s | One task each; ‘Undo’ for 8 s | 6 |

- **Total** : 47 + 6 = **53 s**.
- **Image fixe** : étape 8.
- **Section** : 4.8.

### 5.5 P5 · Préparer la tablette des enfants, `parents-05-tablette` (ordinateur, puis tablette ; 69 s)

| # | Rep. | Écran, geste, sélecteur | Bouton FR / EN | Sous-titre FR | Sous-titre EN | s |
|---|---|---|---|---|---|---|
| 1 | `parametres` | ordinateur ; `kf-entete button.roue` | « Paramètres » / “Settings” (P) | Touchez la roue : « Paramètres » | Tap the cog: ‘Settings’ | 5 |
| 2 | `ecran` | `section.ecrans button.case-ecran[data-compte="<tablette>"]` | — (« Écrans partagés » / “Shared screens”) | « Écrans partagés » : cochez la tablette | ‘Shared screens’: tick the tablet | 7 |
| 3 | `confirmer` | `section.ecrans kf-confirmation-inline` : le bouton | « Confirmer » / “Confirm” (P) | « Confirmer » : elle agit pour un enfant | ‘Confirm’: it acts for a child | 6 |
| 4 | `mode_enfants` | « ← Tableau », puis `kf-entete button.interrupteur-enfants` | « Mode enfants » / “Kids mode” (P) | « Mode enfants » : le tableau des enfants | ‘Kids mode’: the kids' board | 8 |
| 5 | `mode_parent` | même interrupteur (appui simple : on est sur l'ordinateur d'un parent) | — | Touchez-le de nouveau pour l'éteindre | Tap it again to turn it off | 4 |
| 6 | `editeur` | ordinateur ; `/<tablette-kanban>/kanban?edit=1` (chargement hors champ), clic sur `kanban-familial-card`, attente de `kanban-familial-card-editor` (comme 07-01) | — | Tableau de bord de la tablette : la carte | The tablet's dashboard: the card | 7 |
| 7 | `reglages` | dans l'éditeur : `input[name="mode_enfants"][value="auto"]` ; `input[name="disposition_enfants"][value="couloirs"]` | « Tous les enfants » / “All the kids” (P) | « Mode enfants » automatique, « Tous les enfants » | ‘Kids mode’ automatic, ‘All the kids’ | 8 |
| 8 | `enregistrer` | bouton d'enregistrement du dialogue de HA | « Enregistrer » / “Save” (HA) | Touchez « Enregistrer » | Tap ‘Save’ | 4 |
| 9 | `qui` | tablette (carte murale, compte Tablette) : `kf-qui-es-tu` | « Qui es-tu ? » / “Who are you?” (P, titre) | Sur la tablette : « Qui es-tu ? » | On the tablet: ‘Who are you?’ | 7 |
| 10 | `premier` | `kf-qui-es-tu button.bouton-enfant[data-membre="ines"]` → couloir d'Inès en premier | — | L'enfant qui a touché sa tête passe en premier | The child who tapped comes first | 7 |

- **Total** : 63 + 6 = **69 s**.
- **Image fixe** : étape 10.
- **Sections** : 3.5, 5.1, 7.1.
- **Préparation** : la tablette est retirée des écrans partagés par l'API avant la prise. Le tableau de bord « Tablette » existe avec la carte, préparé comme en P4-b.
- **Disposition « Tous les enfants »**, pour montrer l'enfant choisi en premier (P3-d). La page rappelle que « Un enfant à la fois » reste la valeur par défaut conseillée (Q7). Les étapes 9 et 10 sont donc filmées avec la carte en couloirs.
- La prise rétablit ensuite `un_enfant` par l'API, pour les modes enfants.

### 5.6 P6 · Valider les idées et les coups de main, `parents-06-valider` (ordinateur, puis ordinateur et téléphone Android ; 70 s)

| # | Rep. | Écran, geste, sélecteur | Bouton FR / EN | Sous-titre FR | Sous-titre EN | s |
|---|---|---|---|---|---|---|
| 1 | `a_valider` | ordinateur ; `kf-entete .a-valider-entete:not(.a-verifier-entete)` | « À valider » / “To approve” (P) | Touchez « À valider » en haut | Tap ‘To approve’ at the top | 5 |
| 2 | `nature` | `.ligne-valider-enfant[data-ticket="<cabane>"] .nature-valider [role=radio]` (étoile) | « Coup de main ★ » / “Helping hand ★” (P) | Choisissez « Coup de main » | Choose ‘Helping hand’ | 6 |
| 3 | `valider_idee` | même ligne : `button.valider` | « Valider » / “Approve” (P) | « Valider » : l'idée passe dans À faire | ‘Approve’: the idea moves to To do | 6 |
| 4 | `a_verifier` | `kf-entete .a-verifier-entete` | « À vérifier » / “To check” (P) | Touchez « À vérifier » : les coups de main finis | Tap ‘To check’: finished helping hands | 6 |
| 5 | `pas_encore` | `.ligne-verifier[data-ticket="<table>"] button.pas-encore` | « Pas encore » / “Not yet” (P) | Pas tout à fait fini ? « Pas encore » | Not quite done? ‘Not yet’ | 5 |
| 6 | `mot` | `textarea.mot-verifier` (ou `input`) ← « Il manque les verres » / “The glasses are missing” | — | Écrivez un mot, si vous voulez | Write a note, if you like | 7 |
| 7 | `renvoyer` | `button.renvoyer` | « Renvoyer à faire » / “Send back to do” (P) | « Renvoyer à faire » : sans étoile | ‘Send back to do’: no star | 6 |
| 8 | `notification` | ordinateur + téléphone ; Inès refait « Ranger les chaussures » par l'API (compte Tablette, `mode_enfants`) ; attente de la notification (15 s) | — | Quand l'enfant a fini, le téléphone est prévenu | When the child is done, the phone is told | 7 |
| 9 | `volet` | émulateur : volet ouvert (`ouvrirVolet`) | « Kanban · À vérifier » / “Kanban · To check” (N, titre) | Ouvrez la notification « Kanban · À vérifier » | Open the ‘Kanban · To check’ notification | 5 |
| 10 | `valider_notif` | émulateur : `trouverAction`, puis `toucherAction` sur Valider | « Valider » / “Approve” (N) | Touchez « Valider » : l'étoile arrive | Tap ‘Approve’: the star arrives | 6 |
| 11 | `fait` | ordinateur : survol de la liste, devenue vide | — | Le panneau est à jour aussitôt | The panel updates at once | 5 |

- **Total** : 64 + 6 = **70 s**.
- **Image fixe** : étape 10.
- **Sections** : 5.4 et 5.7.
- **Repli sans émulateur** (`sous_titre_repli`, CA14) :
  - étape 9 : « Le téléphone reçoit ce texte » / “The phone gets this text”, avec la carte du texte réel de P4-b ;
  - étape 10 : « Ou validez dans « À vérifier » » / “Or approve it in ‘To check’”, avec `button.valider-verif` sur l'ordinateur.
- **Préparation** :
  - l'idée de Léa « Construire une cabane » existe ;
  - « Mettre la table » d'Inès est passée en Fait par l'API (tablette, `mode_enfants`), donc à vérifier ;
  - « Ranger les chaussures » / “Tidy the shoes” (Inès, coup de main, En cours) est ajoutée au jeu.

### 5.7 P7 · Proposer des envies et répondre aux demandes, `parents-07-envies` (ordinateur ; 70 s)

| # | Rep. | Geste, sélecteur | Bouton FR / EN | Sous-titre FR | Sous-titre EN | s |
|---|---|---|---|---|---|---|
| 1 | `parametres` | `kf-entete button.roue` | « Paramètres » / “Settings” (P) | Touchez la roue : « Paramètres » | Tap the cog: ‘Settings’ | 5 |
| 2 | `envies` | défilement jusqu'à `section.param-envies` | — (« Envies proposées par les parents » / “Wishes offered by parents”) | Étoiles : « Envies proposées par les parents » | Stars: ‘Wishes offered by parents’ | 6 |
| 3 | `ajouter` | `button.ajouter-envie` | « + Ajouter une envie » / “+ Add a wish” (P) | Touchez « + Ajouter une envie » | Tap ‘+ Add a wish’ | 5 |
| 4 | `titre` | `button.bouton-picto-envie`, puis un picto ; `kf-formulaire-envie input.champ` ← « Soirée crêpes » / “Pancake night” | — | Un picto et un titre : ce que voit l'enfant | An icon and a title: what the child sees | 7 |
| 5 | `prix` | `.stepper-prix .bouton-icone` « Plus cher » ×3 → 8 étoiles | — | Le prix, de 1 à 50 étoiles | The price, from 1 to 50 stars | 6 |
| 6 | `pour_qui` | `[data-pour="certains"]`, puis `.enfant-envie[data-membre="lea"]` | « Certains » / “Some” (P) | « Pour qui » : « Certains », puis l'enfant | ‘For whom’: ‘Some’, then the child | 6 |
| 7 | `une_fois` | `.case-une-fois` | « Une seule fois » / “Once only” (P) | « Une seule fois » : accordée, elle s'en va | ‘Once only’: once granted, it goes | 6 |
| 8 | `ajouter_envie` | `button.enregistrer-envie` | « Ajouter l'envie » / “Add the wish” (P, début du texte) | Touchez « Ajouter l'envie » | Tap ‘Add the wish’ | 5 |
| 9 | `demande` | « ← Tableau » ; Léa demande l'envie par l'API (tablette, `envie/proposer` avec `envie_proposee_id`) ; `.a-valider-entete` apparaît | — | Un enfant la demande : « À valider » s'allume | A child asks: ‘To approve’ lights up | 6 |
| 10 | `envies_parents` | `.a-valider-entete:not(.a-verifier-entete)`, puis `button.bouton-envies-parents` | « Envies » / “Wishes” (P) | « À valider », puis « Envies » | ‘To approve’, then ‘Wishes’ | 6 |
| 11 | `oui` | `kf-envies-parents .a-repondre button.oui` | « Oui » / “Yes” (P) | « Oui » : les étoiles sont dépensées | ‘Yes’: the stars are spent | 6 |

- **Total** : 64 + 6 = **70 s**.
- **Image fixe** : étape 6.
- **Section** : 5.6.
- **Préparation** : Léa a 10 étoiles (`fixerEtoiles`).
- En anglais, le libellé du champ picto du formulaire est “Picture” (`pictoLibelle`). Le sous-titre dit “icon” sans le citer comme bouton.

### 5.8 P8 · Recevoir les notifications sur son téléphone, `parents-08-notifications` (ordinateur, puis ordinateur et téléphone Android ; 50 s)

| # | Rep. | Écran, geste, sélecteur | Bouton FR / EN | Sous-titre FR | Sous-titre EN | s |
|---|---|---|---|---|---|---|
| 1 | `parametres` | ordinateur ; `kf-entete button.roue` | « Paramètres » / “Settings” (P) | Touchez la roue : « Paramètres » | Tap the cog: ‘Settings’ | 5 |
| 2 | `telephone` | survol de `kf-param-membres .ligne-param[data-membre="claire"] .notif-membre` | — (« Notifications : 1 téléphone » / “Notifications: 1 phone”) | « Membres » : le téléphone du parent est trouvé | ‘Members’: the parent's phone is found | 7 |
| 3 | `lien` | `.ligne-param[data-membre="claire"]` « Modifier » ; survol de `#kf-membre-compte` et `#kf-membre-personne` ; « Annuler » | — (« Compte Home Assistant » / “Home Assistant account”) | Le lien : son « Compte Home Assistant » | The link: their ‘Home Assistant account’ | 8 |
| 4 | `types` | survol de `kf-param-notifications` | — (« Notifications aux parents » / “Parent notifications”) | « Notifications aux parents » : un type par ligne | ‘Parent notifications’: one type per line | 6 |
| 5 | `perso` | `.ligne-notif-parent[data-parent="claire"] .case-notif[data-type="relance"]` | — | Chaque parent coupe ce qu'il ne veut pas | Each parent turns off what they don't want | 6 |
| 6 | `tester` | `.ligne-notif-parent[data-parent="claire"] button.tester` | « Envoyer un test » / “Send a test” (P) | Touchez « Envoyer un test » | Tap ‘Send a test’ | 5 |
| 7 | `recue` | ordinateur + téléphone ; volet ouvert sur « Kanban · Test » | « Kanban · Test » (N, titre, les deux langues) | Le téléphone reçoit « Kanban · Test » | The phone gets ‘Kanban · Test’ | 7 |

- **Total** : 44 + 6 = **50 s**.
- **Image fixe** : étape 7.
- **Section** : 8.4.
- **Avant de commencer (page)** : installer l'app Companion et la connecter avec son compte (Q2).
- **Repli sans émulateur** : étape 7 « Le téléphone reçoit ce texte » / “The phone gets this text”, avec la carte du texte réel.
- La prise recoche la case de l'étape 5 par l'API à la fin.

### 5.9 P9 · Changer la langue, `parents-09-langue` (ordinateur ; 36 s)

| # | Rep. | Geste, sélecteur | Bouton FR / EN | Sous-titre FR | Sous-titre EN | s |
|---|---|---|---|---|---|---|
| 1 | `parametres` | `kf-entete button.roue` | « Paramètres » / “Settings” (P) | Touchez la roue : « Paramètres » | Tap the cog: ‘Settings’ | 5 |
| 2 | `langue` | survol de `.options [role=radiogroup].choix-langue` | — (« Langue » / “Language”) | Carte « Options » : la « Langue » | ‘Options’ card: ‘Language’ | 5 |
| 3 | `bascule` | `[role=radio][data-langue="en"]` (vidéo FR) ou `"fr"` (vidéo EN) | « English » (L) / “Français” (L) | Touchez « English » : tout passe en anglais | Tap ‘Français’: it all switches to French | 7 |
| 4 | `tableau` | `.tete-parametres button.retour`, dans l'autre langue | — | Le panneau, la carte murale, les notifications | The panel, the wall card, the notifications | 6 |
| 5 | `retour` | roue, puis `[role=radio][data-langue="auto"]` | “Same as Home Assistant” (vidéo FR) / « Comme Home Assistant » (vidéo EN) (P de l'autre langue) | Revenez à « Same as Home Assistant » | Back to ‘Comme Home Assistant’ | 7 |

- **Total** : 30 + 6 = **36 s**.
- **Image fixe** : étape 3.
- **Section** : 3.6.
- L'étape 5 cite le bouton **tel qu'il est à l'écran**, donc dans l'autre langue. Le test statique cherche ce texte dans le dictionnaire de l'autre langue (champ `origine = "P:en"` côté FR, `"P:fr"` côté EN).
- La prise remet `langue: auto` dans un `finally`, comme T9.

### 5.10 E1 · Dire qui tu es, `enfants-01-qui-es-tu` (tablette, carte murale ; 33 s)

| # | Rep. | Geste, sélecteur | Bouton FR / EN | Sous-titre FR | Sous-titre EN | s |
|---|---|---|---|---|---|---|
| 1 | `qui` | `kf-qui-es-tu`, puis `button.bouton-enfant[data-membre="ines"]` | « Qui es-tu ? » / “Who are you?” (P, titre) | « Qui es-tu ? » : touche ta tête | ‘Who are you?’: tap your picture | 7 |
| 2 | `toi` | survol de `kf-entete .qui` (« Tu es Inès ») | — | Voilà ton tableau, avec ton prénom | Here's your board, with your name | 7 |
| 3 | `pas_moi` | `kf-entete .qui + button.bouton` | « Ce n'est pas moi » / “That's not me” (P) | Pas toi ? Touche « Ce n'est pas moi » | Not you? Tap ‘That's not me’ | 7 |
| 4 | `encore` | `button.bouton-enfant[data-membre="lea"]` | — | Et touche ta tête à toi | Then tap your own picture | 6 |

- **Total** : 27 + 6 = **33 s**.
- **Image fixe** : étape 1.
- **Section** : 5.2.

### 5.11 E2 · Prendre une tâche et la finir, `enfants-02-prendre-une-tache` (tablette ; 38 s)

| # | Rep. | Geste, sélecteur (comme T4) | Bouton FR / EN | Sous-titre FR | Sous-titre EN | s |
|---|---|---|---|---|---|---|
| 1 | `qui` | `button.bouton-enfant[data-membre="lea"]` | — | Touche ta tête | Tap your picture | 5 |
| 2 | `cest_moi` | `kf-vue-un-enfant [data-ticket="<chat>"] button.preneur` | « C'est moi ! » / “It's me!” (P) | Une tâche à prendre ? « C'est moi ! » | A task to take? ‘It's me!’ | 7 |
| 3 | `commencer` | `button[data-action="commencer"]` | « Je m'y mets » / “Start” (P) | Tu commences : « Je m'y mets » | You begin: ‘Start’ | 7 |
| 4 | `finir` | `button[data-action="finir"]` | « Fini ! » / “Done!” (P) | C'est fait ? Touche « Fini ! » | All done? Tap ‘Done!’ | 6 |
| 5 | `bravo` | attente de « Bravo » (`kf-felicitation`) | « Bravo ! +1 étoile » / “Well done! +1 star” (P, félicitation) | « Bravo ! +1 étoile » : elle est à toi | ‘Well done! +1 star’: it's yours | 7 |

- **Total** : 32 + 6 = **38 s**.
- **Image fixe** : étape 2.
- **Section** : 5.3.

### 5.12 E3 · Proposer une idée, `enfants-03-proposer-une-idee` (tablette ; 40 s)

| # | Rep. | Geste, sélecteur | Bouton FR / EN | Sous-titre FR | Sous-titre EN | s |
|---|---|---|---|---|---|---|
| 1 | `qui` | `button.bouton-enfant[data-membre="ines"]` | — | Touche ta tête | Tap your picture | 5 |
| 2 | `idee` | `kf-entete button.creer.idee-enfant` | « J'ai une idée » / “I have an idea” (P) | Touche « J'ai une idée » | Tap ‘I have an idea’ | 5 |
| 3 | `picto` | `kf-idee-enfant button.tuile-idee` (« Jouer » / “Play”) | « Jouer » / “Play” (P, données) | Touche un dessin : c'est pour jouer | Tap a picture: it's for playing | 6 |
| 4 | `raconter` | `kf-idee-enfant .raconter-idee input.champ` ← « Une cabane » / “A den” | — | Tu peux la raconter, un grand peut aider | You can tell it, a grown-up can help | 7 |
| 5 | `envoyer` | `button.envoyer-idee` | « J'envoie » / “Send it” (P) | Touche « J'envoie » | Tap ‘Send it’ | 5 |
| 6 | `partie` | survol de `.idee-partie`, puis `.boutons-idee button.primaire` | « Retour au tableau » / “Back to the board” (P) | Papa ou maman va la regarder | Mum or Dad will look at it | 6 |

- **Total** : 34 + 6 = **40 s**.
- **Image fixe** : étape 3.
- **Section** : 5.4.

### 5.13 E4 · Voir ses étoiles et demander une envie, `enfants-04-mes-etoiles` (tablette ; 45 s)

| # | Rep. | Geste, sélecteur | Bouton FR / EN | Sous-titre FR | Sous-titre EN | s |
|---|---|---|---|---|---|---|
| 1 | `qui` | `button.bouton-enfant[data-membre="lea"]` | — | Touche ta tête | Tap your picture | 5 |
| 2 | `etoiles` | `kf-vue-un-enfant button.pastille-etoiles` | — (étoile et nombre, sans texte) | Touche ton étoile, en haut | Tap your star, at the top | 5 |
| 3 | `mes_etoiles` | survol de `kf-mes-etoiles .grille-etoiles` | « Mes étoiles » / “My stars” (P, titre) | « Mes étoiles » : ce que tu as gagné | ‘My stars’: what you've earned | 6 |
| 4 | `choisir` | `kf-mes-etoiles button.bouton-envie.vers-liste` | « Choisir une envie » / “Pick a wish” (P) | Touche « Choisir une envie » | Tap ‘Pick a wish’ | 5 |
| 5 | `envie` | `kf-choix-envie .tuile-envie[data-envie="<film>"]` | — | Touche une envie : elle coûte des étoiles | Tap a wish: it costs stars | 6 |
| 6 | `demander` | `dialog.confirmer-envie button.je-la-demande` | « Je la demande ! » / “I'm asking for it!” (P) | Touche « Je la demande ! » | Tap ‘I'm asking for it!’ | 5 |
| 7 | `demande` | survol, puis `button.retour-envies` | « Demandé ! » / “Asked!” (P, titre) | « Demandé ! » Papa ou maman va dire oui | ‘Asked!’ Mum or Dad will say yes | 7 |

- **Total** : 39 + 6 = **45 s**.
- **Image fixe** : étape 5.
- **Section** : 5.6.
- **Préparation** : Léa a 7 étoiles et aucune demande en attente.

### 5.14 Bilan

| Lot | Modes | Durée à l'écran (une langue) |
|---|---|---|
| a | P1, P2, P3, P4 | 288 s |
| b | P5, P6, P7, P8, P9 | 295 s |
| c | E1, E2, E3, E4 | 156 s |
| **Total** | 13 | **739 s, soit environ 12 min 20** |

---

## 6. Les données de démonstration

**Une HA « vierge » pour le premier réglage.**
- C'est la HA de `outils/ha.ts` (globalSetup des prises) **sans entrée** `kanban_familial`.
- L'assistant de démarrage est passé : comptes de Claire (administrateur, avec `person.claire`), de Marc, de la tablette et de l'invité.
- Le zip de l'intégration est déjà dans `custom_components/`, ce qui équivaut à « installée depuis le Marketplace, redémarrée ».
- C'est l'état de départ de chaque lot. Le lot `a` filme P1 d'abord, puis appelle `preparer()`.

**`preparer()` devient idempotent**, morceau par morceau (aujourd'hui, un seul ticket témoin décide de tout) :
- intégration : ajoutée si absente ;
- membres : chacun est créé s'il n'existe pas (par son prénom), sinon modifié aux valeurs du jeu (couleur, avatar, compte, personne). P1 en crée quatre par l'interface, et `preparer()` complète ;
- groupe libre « Les grands » / “Older kids” (Léa, Inès) et projet « Jardin » / “Garden” (`mdi:flower`, coup de main) : créés s'ils manquent. Ainsi, toutes les vidéos ont le même état, qu'elles viennent du lot `a` ou d'un autre, en local ou en CI (Q3) ;
- tout le reste (tickets, tâche récurrente, modèle, envies, étoiles, tableau de bord, téléphone d'essai) reste gardé par le ticket témoin, comme avant.

**Ajouts au jeu FR et EN** (`donnees/fr.ts`, `en.ts`, type `JeuDemo`) :

| Élément | Français | Anglais | Pour |
|---|---|---|---|
| Groupe libre | Les grands | Older kids | P1, puis tous |
| Projet | Jardin | Garden | P1, puis tous |
| Nouveau ticket de P2 | Ranger le garage (déjà dans T3) | Tidy the garage | P2 |
| Ticket d'Inès, coup de main, En cours | Ranger les chaussures | Tidy the shoes | P6 (notification) |
| Mot du « Pas encore » | Il manque les verres | The glasses are missing | P6 |
| Envie tapée en direct | Soirée crêpes, 8 étoiles, Léa, une seule fois | Pancake night | P7 |
| Idée racontée | Une cabane | A den | E3 |
| Libellés de HA | `ha.appareils` « Appareils et services », `ha.ajouterIntegration` « Ajouter une intégration », `ha.terminer` « Terminer », `ha.enregistrer` « Enregistrer » | “Devices & services”, “Add integration”, “Finish”, “Save” | P1, P5 ; à confirmer sur HA 2026.11.3 (R3) |
| Comptes de HA | Tablette, Invité | Tablet, Guest | P5 (« Écrans partagés » montre les noms des comptes) |

Les noms des comptes de HA dépendent de `HA_LANGUE` dans `outils/ha.ts`, sur le modèle de l'assistant de démarrage. Sans `HA_LANGUE`, rien ne change pour le bout en bout.

**Mise en place propre à chaque prise** (par l'API, avant `demarrer`, donc hors champ) :

| Mode | Mise en place |
|---|---|
| P3 | La carte de « Sortir les poubelles » passe en Fait, donc la règle attend |
| P5 | La tablette est retirée des écrans partagés ; à la fin, la carte revient à `un_enfant` et la tablette reste déclarée |
| P6 | « Mettre la table » d'Inès passe en Fait au nom d'Inès (à vérifier) ; l'idée de Léa attend ; téléphone Android prêt (`preparerPrise`) |
| P7 | Léa a 10 étoiles |
| P8 | Téléphone Android prêt ; la case « Relance » de Claire est cochée |
| E2 | « Nourrir le chat » est libre (groupe Enfants) |
| E4 | Léa a 7 étoiles ; aucune demande en attente pour le film |

Les dates sont relatives au jour de la prise, comme en P4-b (R10 de P4-b).

---

## 7. Plan technique

### 7.1 Fichiers à créer

| Fichier | Rôle |
|---|---|
| `developpement/e2e/playwright.modes.config.ts` | Comme `playwright.videos.config.ts`, avec :<br>- `testDir: "videos/modes"` ;<br>- `testMatch` selon `MODES_LOT` (`lot-a.spec.ts`… ; `modes` : les trois, dans l'ordre a, b, c) ;<br>- `globalTimeout` de 75 min, `timeout` de 8 min par prise ;<br>- `outputDir: "test-results-modes"` |
| `developpement/e2e/videos/modes/lot-a.spec.ts`, `lot-b.spec.ts`, `lot-c.spec.ts` | Les prises (section 5), une par test, en série :<br>- lot a : P1 sur la HA vierge, `preparer()`, puis P2 à P4 ;<br>- lot b : `preparer()`, `preparerAndroid()`, puis P5 à P9 ;<br>- lot c : `preparer()`, puis E1 à E4.<br>Chaque étape : `etape("<rep>")`, le geste (avec `{ etape }` pour noter le bouton), puis `capture("<rep>", region)` |
| `developpement/e2e/videos/modes/commun.ts` | Ce que partagent les lots (`ecran`, `panneauPret`, `demarrer`, `arreter`, la tablette), repris de `prises.spec.ts`. `prises.spec.ts` n'en dépend pas, et reste tel quel (CA17) |
| `developpement/e2e/videos/modes/pdf.ts` | Impression des fiches : `chromium.launch()`, puis `page.pdf` pour chaque `travail/fiches/*.html` (4.6). Lancé par `refaire.sh` dans le studio |
| `developpement/outils/video/modes/modes.toml` | La structure (7.3) |
| `developpement/outils/video/modes/fr.toml`, `en.toml` | Les textes (4.3, section 5) |
| `developpement/outils/video/etapes.py` | Fonctions pures, testées :<br>- `lire_modes`, `sortie_mode` (cartons et étapes en définitions de segments) ;<br>- `duree_prevue_mode` ;<br>- `vtt(plan, textes)` et `lire_vtt` (contrôle) ;<br>- `cadre_capture(etape, densite, dimensions)` ;<br>- `page_md`, `index_md` ;<br>- `fiche_html` ;<br>- `boutons_attendus` |
| `developpement/outils/video/modes.py` | CLI : `assembler`, `captures`, `affiches`, `fiches`, `pages`, `tout` (7.4) ; options `--langue`, `--lot`, `--prises`, `--sortie`, `--docs` |
| `developpement/tests/test_modes_textes.py`, `test_modes_montage.py`, `test_modes_docs.py` | Tests (section 9) |
| `docs/modes-operatoires/README.md` ; `fr/README.md` et `en/README.md` ; `fr/<id>.md` et `en/<id>.md` (13 + 13) | Générés par `modes.py pages` |
| `docs/modes-operatoires/images/<id>/etape-<EE>-<l>.webp` | Captures (environ 2 × 97), recopiées de l'artefact `medias-modes-*` |
| `docs/modes-operatoires/fiches/<id>-<l>.pdf` (8) | Fiches, recopiées de l'artefact |
| `docs/media/modes/<id>-<l>.webp` (26) | Images fixes, recopiées de l'artefact |

### 7.2 Fichiers à modifier

| Fichier | Changement |
|---|---|
| `developpement/e2e/playwright.videos.config.ts` | `testMatch: "prises.spec.ts"`. Sans cela, `testDir: "videos"` ramasserait les prises des modes |
| `developpement/e2e/videos/outils/prise.ts` | `Prise.etape(id)` : repère d'étape, et entrée dans `etapes.json`. `Prise.noterBouton(id, texte)`. `Prise.capture(id, ecran, cadre, densite)`. `arreter()` écrit `etapes.json` à côté de `reperes.json`, dont la forme ne change pas |
| `developpement/e2e/videos/outils/geste.ts` | `toucher(cible, pause, options?: { etape?: string })` note le texte de la cible (`innerText` normalisé, sinon `aria-label`) avant le geste. `capture(etape, region, quand?)`. Sans options, le comportement de P4-b ne change pas |
| `developpement/e2e/videos/preparer.ts` | Idempotent par morceaux, avec le groupe et le projet ; mises en place par prise (section 6), exportées |
| `developpement/e2e/videos/donnees/types.ts`, `fr.ts`, `en.ts` | Ajouts de la section 6 |
| `developpement/e2e/videos/android/telephone.ts` | Si besoin : `attendreNotification` accepte un filtre de titre (« Kanban · Test »). Il ne réagit aujourd'hui qu'à « À vérifier » |
| `developpement/e2e/outils/ha.ts` | Noms des comptes Tablette et Invité selon `HA_LANGUE` |
| `developpement/outils/video/sequences.py` | Rétrocompatible :<br>- `ecrans` (filtre des écrans d'un segment) ;<br>- `vitesse_max` ;<br>- `Legende.texte` (texte déjà résolu) ;<br>- `fondu` respecté à 0 (déjà lu) ;<br>- `reperes_cites` et `cles_citees` inchangés pour `montage.toml` |
| `developpement/outils/video/habillage.py` | `rectangles("cote_a_cote")` : `ordinateur` prend le cadre de la tablette. `sous_titre_etape(n, texte)` (4.2) |
| `developpement/outils/video/montage.py` | `Atelier.legende` accepte une légende à texte ; `rendre_segment` et `affiches` sont réutilisés par `modes.py`. Aucun changement de sortie pour P4-b |
| `developpement/outils/images_guide.py` | `convertir(..., largeur_max=LARGEUR_MAX, taille_max=TAILLE_MAX)` (4.5) |
| `developpement/outils/video/verifier.py` | `--modes --lot <x>` (7.5) ; le mode actuel ne change pas |
| `developpement/outils/video/planches.py` | Une planche par mode (une image par seconde) et une image nette au milieu de chaque étape (`net/<id>-etape-<EE>.png`) |
| `developpement/outils/video/refaire.sh` | Second argument `cible` (7.6) ; `nettoyer` inchangé |
| `developpement/outils/video/studio/entree.sh` | Transmet la cible à `refaire.sh` |
| `.github/workflows/videos.yml` | Matrice `langue × cible`, entrée `cible`, artefacts, purge des nouveaux dossiers (7.7) |
| `.gitignore` | `developpement/e2e/test-results-modes/`, `playwright-report-modes/` |
| `developpement/tests/test_video_docs.py` | Les liens `.vtt` ; les documents de `docs/modes-operatoires/` dans `DOCUMENTS` ; les noms `mode-<id>-<l>.mp4` et `.vtt` dans les noms permis |
| `developpement/tests/test_publication.py` | Images de `docs/media/modes/` (comme les clips) et de `docs/modes-operatoires/images/` (1000 px, 100 Ko) ; PDF (en-tête, 1 Mo) |
| `developpement/tests/test_donnees_neutres.py` | `outils/video/modes/` (`.toml`) et `e2e/videos/modes/` |
| `developpement/tests/test_video_studio.py` | Matrice et purge du workflow (9.1) |
| `docs/guide/guide-utilisateur.md`, `user-guide.md` | En tête, sous le lien de la présentation : « Pas à pas : [les modes opératoires](../modes-operatoires/fr/README.md) » / “Step by step: [how-to guides](../modes-operatoires/en/README.md)”. Puis, dans chaque section de `modes.toml`, une ligne « Pas à pas : [titre](…) » sous l'image du clip, s'il y en a une |
| `README.md` | Une ligne sous les vidéos : « Pas à pas : modes opératoires (français, English) » |
| `developpement/README.md` | Organisation (`e2e/videos/modes/`, `outils/video/modes/`) ; endroits permis des prénoms (`docs/modes-operatoires/`) ; « Les modes opératoires » (refaire, regarder, recopier, générer les pages, `gh release upload v1.6.0 … --clobber` pour les MP4 et les VTT) |

**Pour l'orchestrateur, pas pour le développeur** : `brief-commun.md` (décisions de P4-c), `conception/conception.html` (section 10), `CLAUDE.md`, la carte d30 (et d24) du suivi, et le cockpit.

### 7.3 `modes.toml`

```toml
[reglages]
carton = 3
fin = 3
pause_legende = 0.15
duree_min_etape = 4
vitesse_max = 3          # par défaut ; une étape peut monter à 4
plafond = 12_000_000     # octets par vidéo
duree = [30, 90]
duree_premier_reglage = 120
capture = { largeur_max = 1000, taille_max = 102_400, marge = 24 }

[lots]
a = ["parents-01-premier-reglage", "parents-02-creer-un-ticket", "parents-03-tache-recurrente", "parents-04-modeles"]
b = ["parents-05-tablette", "parents-06-valider", "parents-07-envies", "parents-08-notifications", "parents-09-langue"]
c = ["enfants-01-qui-es-tu", "enfants-02-prendre-une-tache", "enfants-03-proposer-une-idee", "enfants-04-mes-etoiles"]

[modes.parents-06-valider]
public = "parents"
ecrans = ["ordinateur", "telephone"]
sections = ["5.4", "5.7"]
affiche = { etape = 10, decalage = 0.4 }

[[modes.parents-06-valider.etapes]]
id = "a_valider"
duree = 5
ecrans = ["ordinateur"]
origine = "P"            # P, P:fr, P:en, L, N, HA ; absent : pas de bouton cité

[[modes.parents-06-valider.etapes]]
id = "valider_notif"
duree = 6
ecrans = ["ordinateur", "telephone"]
origine = "N"
repli = true             # cette étape a un sous_titre_repli
```

La prise d'un mode s'appelle comme lui. L'étape `k` va de son repère au repère de `k + 1`, et la dernière jusqu'à `fin`.

### 7.4 `modes.py`, et ce qu'il produit

- **`assembler --lot x`**
  - Normalise les prises du lot (`prises.normaliser`).
  - Pour chaque mode, `etapes.sortie_mode`, puis `sequences.plan`, `rendre_segment` et l'échelle de CRF (plafond de 12 Mo).
  - Écrit `release/mode-<id>-<l>.mp4` et `release/mode-<id>-<l>.vtt`.
  - Écrit `montage-modes-<x>.json`, avec par mode :
    - les étapes : rang, début, durée, texte affiché, repli ou non ;
    - le bouton noté à la prise, et le cadre de la capture ;
    - le CRF et le poids.
- **`captures`** : `medias/modes-operatoires/images/<id>/etape-<EE>-<l>.webp`, plus les JPEG des fiches dans `travail/`.
- **`affiches`** : `medias/media/modes/<id>-<l>.webp`. C'est `montage.affiches`, généralisé : image à l'étape `affiche.etape` + `decalage`, puis 1280×720 avec la marque « lecture » et la durée.
- **`fiches`** : `travail/fiches/<id>-<l>.html`, pour les modes enfants.
- **`pages --docs docs/modes-operatoires`** : les 28 fichiers Markdown, sans médias ni ffmpeg.
- **`tout`** : `assembler`, `captures`, `affiches`, `fiches`. `pages` reste à part, parce qu'elle écrit dans `docs/`.

**Gabarit d'une page** (FR ; EN symétrique) :

```md
<!-- Généré par developpement/outils/video/modes.py pages : ne pas modifier à la main. -->
# Créer un ticket

[English version](../en/parents-02-creer-un-ticket.md) · [Tous les modes opératoires](README.md) · Guide : [4.2 Créer un ticket](../../guide/guide-utilisateur.md#42-créer-un-ticket)

Un ticket complet : titre, projet, pour qui, échéance, picto et coup de main.

[![Vidéo (55 s) : créer un ticket](../../media/modes/parents-02-creer-un-ticket-fr.webp)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.6.0/mode-parents-02-creer-un-ticket-fr.mp4)
[Sous-titres (WebVTT)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.6.0/mode-parents-02-creer-un-ticket-fr.vtt)

## Avant de commencer
…

## Les étapes

1. **Touchez « Nouveau ticket ».** Le bouton est en haut à droite, à côté de la roue.

   ![Étape 1 : Touchez « Nouveau ticket »](../images/parents-02-creer-un-ticket/etape-01-fr.webp)
…
```

Pour un mode enfant, une ligne « [Fiche à imprimer (PDF, A4)](../fiches/<id>-fr.pdf) » vient sous la vidéo.

L'index liste les deux publics (« Pour les parents », « Pour les enfants »), chaque mode avec son titre, son résumé et sa durée.

### 7.5 `verifier.py --modes --lot x`

Pour chaque mode du lot, et une ligne par mode dans le tableau du résumé :
- **MP4** : règles de P4-b (codec, `yuv420p`, 1920×1080, 30 i/s, sans audio), durée de CA3 (±0,2 s de la durée prévue), 12 Mo au plus.
- **VTT** :
  - `lire_vtt` strict : en-tête, format des temps, début < fin, débuts croissants, aucun `-->` ni ligne vide dans un texte ;
  - autant de répliques que d'étapes, avec les textes et les temps du plan ;
  - fin de la dernière ≤ durée du MP4.
- **Un sous-titre par étape** : dans le plan, chaque segment d'étape a exactement une légende, du début à la fin du segment moins 0,15 s.
- **Bouton** (CA6) : pour chaque étape qui a un `bouton`, le texte noté contient le bouton. On normalise la casse, les espaces (NBSP compris), les apostrophes (’ → ') et le « + » de tête. Un bouton cité sans texte noté est une erreur.
- **Captures** : une par étape, en WebP, 1000 px au plus, 100 Ko au plus, sans métadonnées.
- **Image fixe** : comme les clips (1280×720, 250 Ko).
- **PDF** (lot c) : `%PDF-` au début, `%%EOF` à la fin, une seule `/Type /Page`, `MediaBox` A4 (595 × 842 pt, à 2 pt près), 1 Mo au plus.
- **Replis** : une étape montée avec son texte de repli donne un avertissement dans le résumé, pas une erreur.

### 7.6 La commande : `refaire.sh <fr|en> [cible]`

| Cible | Ce qu'elle fait |
|---|---|
| `presentation` (par défaut) | Exactement comme aujourd'hui |
| `modes-a`, `modes-b`, `modes-c` | HA neuve ; `MODES_LOT=<x> npx playwright test -c playwright.modes.config.ts` ; `modes.py tout --lot <x>` ; `node videos/modes/pdf.ts` (lot c) ; `verifier.py --modes --lot <x>` ; `planches.py` |
| `modes` | Les trois lots à la suite, sur **la même HA** : P1 d'abord (HA vierge), puis `preparer()` complète, et chaque prise fait sa mise en place. Les trois montages et vérifications suivent |

**Sur le poste**, depuis la racine :

```sh
docker compose -f developpement/outils/video/compose.yml run --rm --build studio fr modes
docker compose -f developpement/outils/video/compose.yml down -v
```

Puis `en`, de même. Avec l'émulateur, `KF_SERIE=emulator-5580` comme pour P4-b. Sans lui, P6 et P8 se replient : on ne commite pas ces médias (CA14). Les sorties vont dans `e2e/videos-sortie/<l>/modes/`.

**Générer les pages** (sur n'importe quel poste, sans Docker) :

```sh
python developpement/outils/video/modes.py pages
```

### 7.7 La CI : `videos.yml`, découpé en lots

- **Matrice** `langue: [fr, en]` × `cible: [presentation, modes-a, modes-b, modes-c]`, soit 8 jobs en parallèle, avec `fail-fast: false`.
- **Entrée `workflow_dispatch` `cible`** : `tout` (par défaut), `presentation` ou `modes`. Un petit job `plan` (bash seul, sans action tierce) en tire la matrice en JSON. Sur une PR : `tout`, puisque les fichiers communs du montage changent (Q11).
- **Émulateur** : seulement si `cible` vaut `presentation` ou `modes-b` (`if:` sur l'étape `emulateur-ci.sh`).
- **Commande** : `docker compose -f "$COMPOSE" run --rm studio "$LANGUE" "$CIBLE"`.
- **Purge** : les mêmes dossiers, plus `test-results-modes`, sous la même condition.
- **Artefacts** :

  | Nom | Contenu | Durée | Condition |
  |---|---|---|---|
  | `modes-<l>-<x>` | `release/*.mp4`, `*.vtt` | 14 jours | si tout a réussi |
  | `medias-modes-<l>-<x>` | images fixes, captures, PDF | 14 jours | si tout a réussi |
  | `planches-modes-<l>-<x>` | planches | 14 jours | dès que la purge a réussi |
  | `prises-modes-<l>-<x>` | prises | 3 jours | dès que la purge a réussi |
  | diagnostic | | 7 jours | dès que la purge a réussi |
- **`timeout-minutes`** : 80, sans changement.
- **Résumé du job** : le tableau de `verifier.py`, plus les replis.
- **Filtres de chemins** : on ajoute `developpement/e2e/playwright.modes.config.ts` et `developpement/outils/images_guide.py`. `developpement/e2e/videos/**` et `developpement/outils/video/**` couvrent le reste.
- **`e2e.yml`** : son motif négatif pour `developpement/e2e/videos/**` couvre déjà `videos/modes/`. Il faut en ajouter un pour `playwright.modes.config.ts`.

### 7.8 Temps de tournage estimé

Base : P4-b a mesuré **12 à 15 minutes par langue** sur le poste (studio) pour 9 prises et environ 6 min 20 de vidéos, soit environ 2,2 min de travail par minute de vidéo produite. Une prise brute dure environ 1,3 fois sa part à l'écran, plus 20 à 30 s de mise en place.

| Lot | Prises brutes | Normalisation | Montage, captures, fiches | Fixe (studio, HA, Chromium) | Émulateur | **Job CI** |
|---|---|---|---|---|---|---|
| a (288 s) | 7 à 8 min | 6 à 7 min | 6 à 8 min | 5 à 7 min | — | **25 à 30 min** |
| b (295 s) | 8 à 9 min | 6 à 7 min | 6 à 8 min | 5 à 7 min | 5 à 8 min (en parallèle de la construction du studio en partie) | **30 à 38 min** |
| c (156 s) | 4 à 5 min | 3 min | 4 min, PDF compris | 5 à 7 min | — | **16 à 20 min** |
| présentation (P4-b) | | | | | | 25 à 35 min (inchangé) |

- **Sur le poste**, `modes` en une seule HA : environ **30 à 35 min par langue**, soit une heure pour les deux langues. Sans découpage, un job de CI dépasserait l'heure, d'où les trois lots.
- **En CI**, 8 jobs en parallèle : environ **40 min** pour le plus long.

### 7.9 Ordre de réalisation

1. **Outillage partagé** :
   - `testMatch` de `playwright.videos.config.ts` ;
   - `prise.ts` (étapes, boutons, captures) et `geste.ts` ;
   - `ha.ts` (noms) et `images_guide.convertir` ;
   - `sequences.py` et `habillage.py`, avec leurs tests. Les tests de P4-b doivent rester verts.
2. `modes.toml`, `fr.toml` et `en.toml` (section 5), puis `etapes.py` (plan, VTT, pages, fiche), avec `test_modes_textes.py` et `test_modes_montage.py`.
3. `preparer.ts` idempotent, le jeu, `commun.ts`.
4. Lot c (le plus simple : la tablette seule), puis lot a (P1 d'abord), puis lot b (émulateur).
5. `modes.py` (assembler, captures, affiches, fiches), `pdf.ts`, `verifier.py --modes`, `planches.py`.
6. `refaire.sh`, `entree.sh`, `videos.yml`, `.gitignore`, `e2e.yml`.
7. Un tournage local par lot dans le studio (Docker Desktop, émulateur `kanban-video`), puis la lecture des planches et des captures.
8. Pousser : `videos.yml` tourne sur la PR. Télécharger, regarder, corriger.
9. Recopier les médias (sans repli) dans `docs/`, lancer `modes.py pages`, ajouter les liens des guides et des README. Alors `test_modes_docs.py` passe au vert.
10. PR : CA, tableau des durées et des poids, liens des artefacts, remplacements de 4.9, questions Q, et la commande `gh release upload v1.6.0 modes-*/*.mp4 modes-*/*.vtt --clobber` pour l'orchestrateur, après l'accord de l'utilisateur.

---

## 8. Les écrans à regarder (contrôle visuel)

En plus de la liste de 8.3 de P4-b (lisibilité, rien de coupé, aucune page d'erreur ni de connexion, langue, prénoms d'exemple seulement, curseur visible), pour chaque mode :
1. **Le sous-titre correspond à l'image** : le bouton cité est à l'écran pendant l'étape, et le geste a lieu pendant son sous-titre, pas pendant le suivant.
2. **Les sous-titres se suivent sans trou ni recouvrement** ; « Étape N » est dans l'ordre.
3. **Chaque capture montre l'étape** : le bouton entier, le point de toucher ou le curseur dessus, et un cadre ni trop serré ni vide.
4. **Fiches** : ouvertes dans un lecteur PDF, sur une page A4, avec des numéros lisibles de loin, une phrase par étape et des images nettes.
5. **P1** : les écrans de HA sont dans la langue de la vidéo. Le bandeau « Vous n'êtes lié à aucun membre » de l'ouverture du panneau est attendu.
6. **P6 et P8** : le volet ne montre que la notification du Kanban. L'étoile arrive après « Valider », pas avant.
7. **P9** : la vidéo finit dans sa langue.

---

## 9. Tests attendus

### 9.1 Tests Python (dans `ci.yml`, sans ffmpeg ni HA)

| Test | Ce qu'il vérifie | CA |
|---|---|---|
| `test_modes_textes.py::test_memes_cles` | `modes/fr.toml` et `en.toml` ont exactement les mêmes clés | CA7 |
| `::test_chaque_etape_a_son_texte` | chaque mode et chaque étape de `modes.toml` a `titre`, `resume` et `sous_titre` dans les deux langues ; une étape `repli = true` a `sous_titre_repli` ; aucune clé de texte n'est orpheline | CA7, CA14 |
| `::test_longueurs` | « Étape N · » + sous-titre tient en 2 lignes de 56 caractères (`habillage.envelopper`) ; titre ≤ 40 ; résumé ≤ 120 | CA5 |
| `::test_bouton_cite` | quand `bouton` existe, le sous-titre le contient entre « » (FR) ou ‘ ’ (EN) | CA6 |
| `::test_bouton_dans_le_dictionnaire` | pour l'origine `P` (ou `P:fr`, `P:en`), le texte du bouton figure dans `frontend/src/textes/<l>.ts` ; pour `L`, dans `i18n/langue.ts` ; pour `N`, dans `langues/<l>.py`. Un texte inventé est refusé (cas négatif) | CA6 |
| `::test_ton` | parents FR : pas de tutoiement (« touche », « ta », « ton », « tu » comme mots) ; enfants FR : pas de « vous » ni de « Touchez » | CA7 |
| `::test_glossaire_anglais` | pas de « ticket » ni de « chore » ; “helping hand”, “To check”, “Approve”, “Not yet”, “Kids mode” là où les sous-titres les citent ; guillemets ‘ ’ en anglais, « » en français | CA7 |
| `::test_jeu_de_caracteres` | ni émoji ni symbole, sauf › + · … et la ponctuation de P4-b (ni ← ni ★ : voir l'écart en 4.2) | CA5 |
| `::test_aucun_prenom` | titres, résumés et sous-titres ne nomment personne (prénoms à l'envers, comme `test_video_textes`). Les `detail` des pages peuvent citer la famille d'exemple | CA18 |
| `::test_aucun_texte_dans_le_code` | aucun sous-titre de `modes/<l>.toml` dans `outils/video/*.py` ni dans `e2e/videos/**/*.ts` | CA7 |
| `test_modes_montage.py::test_treize_modes` | 9 modes parents et 4 modes enfants, dans l'ordre de 4.7 ; chaque mode est dans exactement un lot ; P1 est le premier du lot a | CA2, CA12 |
| `::test_durees` | par mode : somme des étapes + cartons dans [30, 90] (P1 ≤ 120) ; chaque étape ≥ 4 s ; `vitesse_max` ≤ 4 | CA3 |
| `::test_etapes_appelees` | chaque étape de `modes.toml` est appelée par `etape("<id>")` dans le `lot-<x>.spec.ts` de son lot, dans l'ordre | CA1 |
| `::test_sortie_mode` | `etapes.sortie_mode` : carton de titre, un segment par étape (`depuis` = l'étape, `jusqua` = la suivante, puis `fin`), `fondu = 0` à l'intérieur, une seule légende par segment couvrant `[0, duree − 0,15]`, carton de fin | CA5 |
| `::test_segment_ecrans` | `ecrans = ["tablette"]` ne garde que la tablette, en plein cadre ; ordinateur et téléphone se mettent côte à côte (cadres de 5.3 de P4-b) | CA4 |
| `::test_vtt` | depuis un plan synthétique : en-tête, temps `00:00:03.000`, une réplique par étape, numérotation, échappement de `&` et `<`, texte de repli quand l'étape l'indique ; `lire_vtt` refuse un fichier mal formé (temps, ordre, `-->` dans un texte) | CA8 |
| `::test_cadre_capture` | cadre CSS → pixels (densités 1,5 et 2), marge, rognage aux bords, taille minimale | CA9 |
| `::test_fiche_html` | un numéro, une phrase (le sous-titre exact) et une image par étape ; `@page` A4 ; aucune URL externe | CA11 |
| `::test_verifier_modes` | `verifier.py --modes` sur des sorties d'exemple : refuse une durée hors bornes, un VTT décalé, une étape sans légende, un bouton noté différent du bouton cité, une capture manquante ou trop lourde, un PDF de deux pages ou de plus de 1 Mo | CA3 à CA11 |
| `::test_rectangles_ordinateur` | `habillage.rectangles("cote_a_cote")` accepte `ordinateur` ; les tests de P4-b restent verts | CA4, CA17 |
| `::test_refaire_cibles` | `refaire.sh` : sans cible, `presentation` ; une cible inconnue est refusée ; `modes` enchaîne a, b, c | CA12 |
| `::test_config_separee` | `playwright.videos.config.ts` a `testMatch: "prises.spec.ts"` ; `playwright.modes.config.ts` vise `videos/modes` | CA17 |
| `test_modes_docs.py::test_pages_a_jour` | `modes.py pages` régénère, en mémoire, exactement les fichiers de `docs/modes-operatoires/` (et aucun en trop) | CA10 |
| `::test_pages_reprennent_les_sous_titres` | dans chaque page, l'étape N commence par le sous-titre en gras, mot pour mot, dans l'ordre | CA7, CA10 |
| `::test_liens_des_pages` | image fixe → `mode-<id>-<l>.mp4`, lien du VTT, version de l'autre langue, index, sections des guides (ancres existantes), fiche des modes enfants | CA10, CA16 |
| `::test_medias_presents` | les 26 images fixes, les captures (une par étape et par langue) et les 8 PDF existent | CA9, CA11 |
| `::test_guides` | chaque guide a le lien de l'index en tête (avant `## 1.`) ; chaque section de `modes.toml` contient le lien du mode, dans la langue du guide ; même ordre dans les deux guides | CA15 |
| `::test_readme` | le README a les liens des deux index | CA15 |
| `test_video_docs.py` (étendu) | `test_un_seul_tag` : `.mp4` et `.vtt`, documents des modes compris, un seul tag (`v1.6.0`), des noms produits par `montage.toml` ou `modes.toml` | CA16 |
| `test_publication.py` (étendu) | WebP de `docs/media/modes/` (1280 px, 250 Ko) et de `docs/modes-operatoires/images/` (1000 px, 100 Ko), sans métadonnées ; PDF : en-tête `%PDF-` et 1 Mo au plus ; liens relatifs existants | CA18 |
| `test_donnees_neutres.py` (étendu) | `outils/video/modes/` et `e2e/videos/modes/` sont analysés | CA18 |
| `test_video_studio.py` (étendu) | matrice `langue × cible` ; émulateur seulement pour `presentation` et `modes-b` ; purge de `test-results-modes` ; actions toujours épinglées par SHA | CA13 |
| Tests de P4-b et toute la suite | inchangés et verts | CA17 |

**Ordre dans la PR.** Comme en P4-b, `test_medias_presents`, `test_guides` et les liens relatifs restent rouges tant que les médias et les pages ne sont pas commités. Le développeur écrit d'abord l'outillage et les tests ; l'orchestrateur commite ensuite les médias, puis les pages et les liens.

### 9.2 À la prise et dans la CI

- Chaque prise vérifie ses résultats côté serveur (`attendre`, comme dans P4-b) avant de poser le repère suivant. Exemples : ticket créé, règle modifiée, envie débitée, étoile arrivée.
- `verifier.py --modes` (7.5) fait échouer le job.
- Les replis donnent des avertissements dans le résumé.

---

## 10. Risques

| # | Risque | Parade |
|---|---|---|
| R1 | Le job de CI dépasse 80 min, ou le lot b est trop long avec l'émulateur | Trois lots ; intermédiaires en `veryfast` ; au besoin, couper le lot b en deux (P5 et P9 ; P6 à P8) : une ligne de `[lots]` |
| R2 | Le texte noté au geste ne correspond pas au bouton cité (libellé dynamique, comme « À vérifier (1) », ou texte d'un élément voisin) | La normalisation de 7.5 cherche le bouton *dans* le texte noté ; `noterBouton` lit l'élément touché lui-même ; erreur claire dans le résumé |
| R3 | Les libellés de HA (P1, P5) diffèrent de ceux prévus, en anglais surtout (« Devices & services », « Add integration », « Finish », « Save ») | HA épinglée en 2026.11.3 ; libellés dans `JEU.ha` et `<l>.toml`, contrôlés à la prise ; on corrige les deux fichiers après le premier passage, sans toucher au code. Le bouton de validation du flux n'est pas cité |
| R4 | L'ouverture de l'éditeur de la carte en mode édition (P5) diffère dans une vue `panel` (la capture 07-01 a été faite dans une vue `sections`) | Le tableau de bord « Tablette » des prises a une vue `sections` avec la carte en pleine largeur, qui garde le comportement de 07-01 ; repli : `hui-dialog-edit-card` ouvert par le bouton « Modifier » de la carte |
| R5 | L'émulateur ne démarre pas, ou la notification n'arrive pas (P6, P8) | Replis de P4-b (CA14) ; ces médias ne sont pas commités ; nouvel essai en local avec l'AVD `kanban-video` |
| R6 | La capture est floue ou mal cadrée (cadre noté avant une animation, défilement entre le cadre et l'image) | Cadre noté au même instant que `t` ; marge ; image nette par étape dans les planches ; repli : `quand = "resultat"` |
| R7 | Un PDF dépasse 1 Mo : Chromium peut réencoder les images en Flate | Images en JPEG q85 de 1200 px au plus (Skia les garde, d'ordinaire, telles quelles) ; contrôle de `verifier.py` ; paliers : 1000 px, puis q75, puis 800 px |
| R8 | Le dépôt grossit : environ 26 images fixes (3 Mo), 194 captures (6 à 10 Mo) et 8 PDF (2 à 5 Mo), soit 11 à 18 Mo par génération | Plafonds par fichier ; générations rares ; Q10 |
| R9 | Les pages et les médias se décalent : on change un sous-titre sans refaire les captures | La capture ne contient pas le sous-titre, donc reste juste ; le test de fraîcheur force `pages` ; une étape ajoutée ou retirée fait échouer `test_medias_presents` |
| R10 | L'ordre des lots en local (une seule HA) laisse un état qui gêne un mode suivant : étoiles, envie « une seule fois », tablette retirée | Mise en place par prise (section 6), faite avant chaque prise et pas seulement au début |
| R11 | Les liens sont morts tant que les MP4 et VTT ne sont pas joints à v1.6.0 | L'orchestrateur les joint avec l'accord de l'utilisateur, avant la fusion (brief) ; la commande est dans la PR et `developpement/README.md` |
| R12 | `testDir: "videos"` de P4-b ramasse les specs des modes | `testMatch` (7.2) ; test `test_config_separee` |
| R13 | Un sous-titre de deux lignes cache le bas de l'écran filmé | La bande des légendes est sous la zone de contenu (P4-b, 5.3) : rien n'est caché ; une ligne visée |
| R14 | Le premier réglage dépasse 120 s si HA est lent | Durées fixes à l'écran : un passage lent est accéléré (≤ 3, ou 4 pour l'étape 10) ; avertissement de vitesse bornée |
| R15 | Un vrai prénom à l'image | Impossible par construction (HA jetable, jeu fictif) ; tests ; contrôle visuel |

---

## 11. Choix par défaut (questions Q1 à Q13 de P4-c)

Aucune n'est bloquante. Chacune a un repli appliqué, à confirmer dans la PR.

- **Q1 · Carte murale (P5).** On ne filme pas l'ajout de la carte par le sélecteur de cartes de HA (fragile, jamais testé ici). On filme son éditeur visuel, la carte étant déjà posée, et la page donne les trois gestes du guide § 7.1.
- **Q2 · Lien avec le téléphone (P8).** La connexion de l'app Companion n'est pas filmée. La page la demande en « Avant de commencer ». La vidéo montre le résultat (« Notifications : 1 téléphone », compte et personne), puis « Envoyer un test », reçu sur le téléphone.
- **Q3 · Premier réglage.**
  - Marc et Inès sont ajoutés en accéléré, sous un seul sous-titre.
  - Le réglage crée un groupe libre (« Les grands ») et un projet (« Jardin »), repris dans toutes les autres vidéos.
- **Q4 · Premier réglage en anglais.** Il montre les noms français des groupes et projets créés à l'installation, comme chez un vrai utilisateur (Q2 de P3-f). La page anglaise dit de les renommer.
- **Q5 · Écrans.**
  - Les parents sur l'ordinateur ; le téléphone seulement pour les notifications, sur l'émulateur Android.
  - Les enfants sur la carte murale de la tablette.
- **Q6 · Gestes d'enfant dans les modes parents.** L'idée, la demande d'envie et le coup de main refait sont faits hors champ, par l'API. Le sous-titre le dit, et les modes enfants montrent ces gestes.
- **Q7 · « Tous les enfants » dans P5**, pour montrer l'enfant choisi en premier. La page rappelle que « Un enfant à la fois » reste le réglage conseillé.
- **Q8 · Pages générées** depuis la source, avec un test de fraîcheur, plutôt qu'écrites à la main (4.3).
- **Q9 · La fiche** reprend le sous-titre mot pour mot, sans texte à part.
- **Q10 · Noms et rangement.**
  - Identifiant français dans les deux langues, comme les clips.
  - MP4 et VTT joints à v1.6.0.
  - Images fixes, captures et PDF dans le dépôt (11 à 18 Mo par génération).
- **Q11 · CI.** `videos.yml` refait aussi la présentation sur une PR des modes, parce que les fichiers communs du montage changent. Ensuite, `gh workflow run videos.yml -f cible=modes`.
- **Q12 · VTT.** Il couvre les étapes seulement, comme le sous-titre incrusté, sans les cartons de titre et de fin.
- **Q13 · Notifications filmées.** Les médias commités viennent d'une exécution où l'émulateur a filmé les vraies notifications. Une exécution avec repli sert de diagnostic seulement.

---

## 12. Sources

- Playwright, `page.pdf` (médias `print`, `format` A4, `printBackground`, `margin`, `preferCSSPageSize`, Chromium seulement) : https://playwright.dev/docs/api/class-page#page-pdf
- MDN, WebVTT format (en-tête `WEBVTT`, identifiants, `hh:mm:ss.ttt --> …`, interdits dans le texte, débuts croissants) : https://developer.mozilla.org/en-US/docs/Web/API/WebVTT_API/Web_Video_Text_Tracks_Format
- Home Assistant, Companion API (enregistrement, *local push*) : sources de l'analyse P4-b, section 12 ; l'émulateur, le pilotage par adb et l'APK épinglé, section 13.
- Dans le dépôt, la preuve que les gestes de HA se pilotent :
  - `e2e/tests/captures.spec.ts`, captures 02-01 (« Ajouter une intégration », `dialog-add-integration`), 03-05 (options de l'intégration) et 07-01 (`?edit=1`, clic sur la carte, `kanban-familial-card-editor`) ;
  - `e2e/tests/parcours.spec.ts`, tests 1 et 2 (flux de configuration, membres, projet « Jardin »).
- Dans le dépôt, la vérification des textes des boutons cités :
  - `frontend/src/textes/fr.ts` et `en.ts` ;
  - `frontend/src/i18n/langue.ts` (« Français », “English”) ;
  - `custom_components/kanban_familial/langues/fr.py` et `en.py` (« Kanban · À vérifier », « Kanban · Test », Valider et Pas encore, Approve et Not yet) ;
  - `const.py` (`TITRE_PANNEAU` = « Kanban ») et `manifest.json` (« Kanban familial »).
