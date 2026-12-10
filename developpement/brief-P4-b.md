# Brief de l'orchestrateur : lot P4-b, les vidéos de présentation

Lis d'abord `developpement/brief-commun.md`.

- **Carte du suivi :** d28 (vidéos de présentation). Elle prépare aussi la carte d24 (documentation complète : site, captures et vidéos), qui reprendra ce même outillage.
- **Dépend de :** P3-h fusionné et la 1.5.0 publiée (c'est fait le 10/12/2026) : les vidéos montrent les envies proposées.
- **Au passage :** la capture du guide `05-05-mes-etoiles.webp` montre encore les quatre envies fixes d'avant la 1.5.0. Refais-la avec le même outillage.
- **Branche suggérée :** `p4b-videos`.
- **Version :** pas de nouvelle version de l'intégration. Le lot ajoute de l'outillage, des médias et de la documentation.

## Le besoin

Demandé par l'utilisateur le 09/12/2026 :

> On va se faire une petite vidéo d'utilisation, si possible. L'idée est de présenter les fonctionnalités en vidéo.

Ses choix, le 10/12/2026 :

- **Deux vidéos distinctes, montées à partir des mêmes prises** :
  - **la présentation**, environ 2 minutes, qui fait le tour des fonctions ;
  - **l'accroche**, environ 30 secondes, pour donner envie, en tête du README.
- **Des clips de 20 à 40 secondes, un par fonction** (ajouté le 10/12/2026), pour la documentation : chaque clip illustre une section des guides (les 10 plans de la liste ci-dessous, regroupés ou découpés au mieux). Mêmes prises, même habillage (titre court, légendes), FR et EN.
- **Textes à l'écran**, sans voix : des titres et des légendes courts, incrustés, lisibles sans le son.
- **En français et en anglais** : chaque vidéo existe dans les deux langues, avec l'interface du Kanban dans la langue de la vidéo (réglage Langue, depuis la 1.3.0) et les légendes aussi.
- **Diffusion** : un GIF animé court (tiré de l'accroche) qui tourne en tête du README et renvoie aux vidéos MP4 complètes.

## Ce qu'on montre (la présentation)

Avec la famille fictive des tests (Claire et Marc, parents ; Léa et Inès, enfants ; les autres prénoms fictifs des tests si besoin), dans la Home Assistant jetable des tests de bout en bout :

1. La vue globale : les colonnes, les projets, un ticket qu'on glisse d'une colonne à l'autre.
2. Une fiche ticket : création, échéance, assignation, picto, nature « coup de main ».
3. Les vues par projet et par personne.
4. La tablette murale en mode enfants : « Qui es-tu ? », le couloir de l'enfant, « C'est moi ! », « J'ai fini ».
5. Les étoiles : un coup de main fini, l'étoile **en attente** (« Papa ou maman va vérifier »), puis validée par un parent sur son téléphone.
6. Les envies : la liste des envies proposées par les parents, l'enfant en choisit une, un parent dit oui.
7. Les tâches récurrentes, avec la rotation entre enfants.
8. Les modèles de tâches : un ticket prérempli en un toucher.
9. Le téléphone d'un parent : la notification, la liste « À vérifier ».
10. Le choix de la langue, en une image (pour la version anglaise, montrer le panneau en anglais).

L'accroche reprend les plans les plus parlants (tablette des enfants, étoile qui arrive, envie choisie, vue globale) en 30 secondes au plus.

## Comment

- **Les prises** : des scénarios Playwright, à côté des tests de bout en bout (`developpement/e2e/`, qui a déjà un projet `captures`), avec l'enregistrement vidéo de Playwright. Formats : tablette 1280×800, téléphone 390×844, ordinateur pour le panneau. Rythme lent et lisible : pauses après chaque geste, curseur ou point de toucher visible. Le même script tourne en français et en anglais (réglage Langue de la famille), avec les données de démonstration dans la langue de la vidéo.
- **Le montage** : un script reproductible (par exemple `developpement/outils/video/`, avec `ffmpeg`), qui assemble les prises, ajoute un carton de titre et de fin, les légendes (sous-titres incrustés, depuis des fichiers de textes FR et EN, pas du texte en dur dans le script), et peut mettre côte à côte la tablette et le téléphone. Pas de musique, pas de son.
- **Les sorties** :
  - `presentation-fr.mp4`, `presentation-en.mp4`, `accroche-fr.mp4`, `accroche-en.mp4` en H.264, 1080p au plus, de taille raisonnable (quelques Mo pour l'accroche, pas plus de 25 Mo pour la présentation) ;
  - `accroche-fr.gif` et `accroche-en.gif`, de moins de 5 Mo, pour le README et le README anglais ou le guide anglais ;
  - les clips par fonction, `clips/<fonction>-fr.mp4` et `clips/<fonction>-en.mp4`, de 20 à 40 s, légers (quelques Mo chacun), avec une image fixe (la plus parlante du clip) pour les annoncer.
- **Où les ranger** : le GIF dans le dépôt (par exemple `docs/media/`). Les MP4 : propose le plus simple et durable. Soit dans le dépôt s'ils restent légers, soit en pièces jointes de la release 1.5.0, ajoutées par la session de pilotage. Justifie ton choix. Les liens du README doivent marcher sur GitHub.
- **Reproductible** : une commande documentée dans `developpement/README.md` refait tout (prises et montage). On veut pouvoir refaire les vidéos à chaque version. Une tâche de CI manuelle (`workflow_dispatch`) qui les refait et les dépose en artefact serait un plus. Dis si tu l'ajoutes.

## Règles

- **Aucun vrai prénom**, aucune donnée ni capture de la maison. Uniquement la Home Assistant jetable et la famille fictive.
- Les légendes sont courtes (une ligne, rarement deux), dans le ton des guides, et cohérentes avec le glossaire FR/EN de `brief-P3-f.md`.
- Ne change pas le comportement de l'intégration ni du panneau pour les besoins de la vidéo. Si un réglage d'affichage est vraiment nécessaire (par exemple masquer un bandeau HA), il reste dans l'outillage de test.

## Tests et vérification

- Les scénarios de prise tournent sans erreur, dans les deux langues.
- Regarde les vidéos produites (extrais des images à intervalles réguliers et vérifie-les) : textes lisibles, rien de coupé, aucune page d'erreur, aucun prénom réel, la langue de l'interface correspond à celle des légendes.
- Le README affiche le GIF et ses liens mènent aux vidéos.

## Documentation

- `README.md` : le GIF de l'accroche en tête, et les liens vers les deux présentations.
- `docs/guide/guide-utilisateur.md` et `docs/guide/user-guide.md` : un lien vers la présentation dans la langue du guide, et, dans chaque section concernée, son clip (GitHub n'affiche pas une vidéo du dépôt dans un Markdown : mets l'image fixe du clip, qui renvoie au MP4). Le futur site de documentation (carte d24) pourra les afficher directement.
- `developpement/README.md` : comment refaire les vidéos.

## Après la PR

L'orchestrateur **ne fusionne pas** et ne crée **ni tag ni release**. Il rend la main avec le lien de la PR et les vidéos à regarder. Comme ce sont des médias, l'utilisateur les regarde avant la fusion. Si les MP4 vont dans la release, la session de pilotage les y ajoute après la fusion.

## Questions bloquantes

Aucune. Si un plan est impossible à filmer proprement, remplace-le par le plus proche et dis-le dans la PR.
