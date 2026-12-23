# Brief de l'orchestrateur : lot P4-d, le site de documentation

Lis d'abord `developpement/brief-commun.md`, puis les analyses des lots P4-b et P4-c (`developpement/analyses/`) : ce lot publie ce qu'ils ont produit.

- **Carte du suivi :** d24.
- **Dépend de :** la 1.9.0 publiée (PR #37 et #38 fusionnées).
- **Branche :** `p4d-site-documentation`. Elle contient déjà ce brief et la maquette.
- **Version :** pas de nouvelle version de l'intégration.
- **À ne pas faire sans l'accord de l'utilisateur :** activer GitHub Pages, fusionner, publier.

## Le besoin

Demandé par l'utilisateur le 08/12/2026 : une documentation complète, facile à montrer, publiée sur GitHub, en français et en anglais. Les guides, les captures, les vidéos et les modes opératoires existent. Il manque un site qui les réunit, avec une recherche et une page d'accueil.

Le site s'adresse à trois lecteurs : celui qui installe, le parent qui s'en sert tous les jours, et le parent qui montre la tablette aux enfants.

## Le contenu

Adresse prévue : `https://julienchafraix.github.io/kanban-familial/` (français) et `…/kanban-familial/en/` (anglais).

| Page | Adresse | Source |
|---|---|---|
| Accueil | `/` | nouvelle, d'après la maquette |
| Découvrir | `/decouvrir/` | guide, section 1 |
| Installer | `/installer/` | guide, section 2 |
| Premiers pas | `/premiers-pas/` | guide, section 3 |
| Le quotidien | `/guide/quotidien/` | guide, section 4 |
| Les enfants | `/guide/enfants/` | guide, section 5 |
| Les tâches récurrentes | `/guide/recurrentes/` | guide, section 6 |
| La carte murale | `/guide/carte-murale/` | guide, section 7 |
| Home Assistant et automatisations | `/guide/home-assistant/` | guide, section 8 |
| Pas à pas, parents (10) et enfants (4) | `/pas-a-pas/…/` | `docs/modes-operatoires/<langue>/` |
| Toutes les vidéos | `/videos/` | nouvelle, tirée de `montage.toml` |
| Les assistants IA | `/assistants/` | `assistants.md`, `assistants-en.md` |
| Droits, questions et dépannage | `/depannage/` | guide, section 9 |
| Journal des versions | `/versions/` | `CHANGELOG.md` (français seulement) |

- La section 10 du guide résume les assistants et renvoie à leur guide. Sur le site, ses liens et ses ancres mènent à `/assistants/`, sans page de plus.
- Les pages anglaises ont **la même adresse que les françaises, sous `/en/`**. Starlight s'en sert pour relier une page à sa traduction (Q2).

**La page d'accueil** suit la maquette `conception/maquettes/site/accueil.html`, à ouvrir dans un navigateur (`#clair` ou `#sombre` force le thème) : une phrase, « Installer » et « Voir la vidéo », la tablette et le téléphone, « Par où commencer ? » pour les trois lecteurs, quatre clips, la vie privée et les prérequis.

## Les choix techniques

### L'outil : Starlight (sur Astro)

Versions relevées le 22/12/2026 sur npm et PyPI, fonctions lues dans la documentation officielle de chaque outil :

| Outil | État | Pour ce projet |
|---|---|---|
| **Starlight 0.43.4** (Astro 7.5.3) | actif, encore en 0.x | **Retenu.** Deux langues avec repli sur la langue principale, recherche en texte intégral sans réglage (Pagefind), thèmes clair et sombre, interface traduite en français. |
| VitePress 1.6.4 | la 2.0 est en alpha | Bon second choix : langues, recherche locale, et `rewrites` pour changer les adresses. Pas de repli prévu pour une page non traduite dans les pages consultées. |
| Material for MkDocs 9.8.3 | classé « inactif » sur PyPI, maintenance critique jusqu'au 05/05/2027 | Écarté : il faudrait migrer dans quelques mois. |
| Zensical 0.1.7 | classé « bêta » sur PyPI | Écarté : successeur de Material, encore trop jeune. |
| Docusaurus 3.10.2 | actif | Non étudié en détail : une application React, plus lourde que le besoin. |

Starlight est en 0.x : une version mineure peut casser la construction. Épingle les versions exactes et committe le `package-lock.json`.

### L'essai du 22/12/2026

Un site jetable a été construit, hors du dépôt, avec les vraies pages (Node 26, Windows) :

- 57 pages construites en une vingtaine de secondes, avec l'index de recherche ;
- 3 766 liens internes contrôlés, ancres comprises : seul le favicon manquait, il n'avait pas été fourni ;
- le guide découpé par section garde toutes ses ancres ;
- le journal des versions, absent en anglais, s'affiche en français avec un avertissement ;
- 16 Mo en tout, sans les vidéos.

L'essai n'a couvert ni la page d'accueil, ni la page des vidéos, ni le déploiement.

### Une seule source

**Les Markdown de `docs/` restent la source**, lisibles sur GitHub comme aujourd'hui. Rien n'est recopié dans le dépôt.

- Le projet du site est dans `developpement/site/`. Un script de préparation lit `docs/` et `CHANGELOG.md`, puis écrit les pages dans un dossier ignoré par git.
- Il découpe le guide par titre de niveau 2, en ignorant les `#` des blocs de code. Il ajoute l'en-tête attendu par Starlight, retire le sommaire et les liens « English version », et réécrit les liens et les images.
- Il copie seulement les images et les PDF cités. Quatre captures viennent de `developpement/frontend/captures/P3-g/`.
- Un lien vers une page du site reste dans le site ; un lien vers un autre fichier du dépôt mène à GitHub. Un lien ou une ancre introuvable **arrête la construction**.
- Les pages des modes opératoires sont générées par `modes.py pages` : ne les modifie pas à la main.
- Dans une page anglaise, le lien vers la section « Désinstallation » du README mène à un texte français : dis-le dans la page, ou traduis la section dans le guide.

### Les vidéos

GitHub sert les fichiers d'une release en `application/octet-stream`, en pièce jointe et sans en-tête CORS (vérifié le 22/12/2026). Un lien **télécharge** donc le MP4 au lieu de le lire, et un fichier VTT ne peut pas être chargé depuis le site.

La construction en CI télécharge les MP4 et les VTT des releases (`gh release download`, avec le tag de chaque vidéo pris dans `etapes.py`) et les sert avec le site. Il y a environ 92 Mo de MP4 dans les quatre releases, anciennes versions comprises, pour une limite de 1 Go par site GitHub Pages. Le dépôt ne grossit pas. La lecture ne démarre jamais seule : l'image fixe s'affiche, et la vidéo n'est chargée qu'au clic (`preload="none"`).

### La mise en ligne

- Un workflow `site.yml` **construit et contrôle** le site sur chaque PR qui touche `docs/`, `CHANGELOG.md` ou `developpement/site/`.
- Le déploiement est un job à part, sur `main` ou à la main seulement, avec les actions officielles de GitHub Pages et les seuls droits `pages: write` et `id-token: write`. Actions épinglées à un commit, comme dans `validate.yml`.
- Tant que l'utilisateur n'a pas activé Pages, le job de déploiement ne tourne pas (variable de dépôt `SITE_EN_LIGNE`), pour que `main` reste au vert.

## Règles

- **Aucun vrai prénom**, aucune adresse, aucune donnée ni capture de la maison. Seulement la famille fictive : Claire, Marc, Léa, Inès et Tom.
- Aucun service extérieur : pas de mesure d'audience, pas de police ni de script chargés d'un autre site, pas de cookie.
- Textes de l'accueil : le ton des guides, et le glossaire FR/EN de `brief-P3-f.md`.
- Accessible : navigation au clavier, contrastes suffisants dans les deux thèmes, textes de remplacement, 375 px de large sans défilement horizontal.
- Ne change pas le sens des guides. Une correction de fond se fait dans `docs/`, en français et en anglais.

## Tests et vérification

- Préparation : tests du découpage, des ancres, des liens réécrits, des titres dans les blocs de code et du refus d'un lien cassé.
- Construction en CI : toutes les pages attendues dans les deux langues, aucun lien interne ni ancre cassés, chaque vidéo présente, taille totale contrôlée.
- Playwright sur le site construit : accueil, changement de langue sur la même page, recherche en français et en anglais, thème, lecture d'une vidéo, largeur de téléphone.
- Les tests existants des guides, des vidéos et des modes opératoires passent sans changement.
- Regarde des captures de l'accueil et d'une page de chaque type, au bureau et au téléphone, en clair et en sombre.

## Documentation

- `developpement/README.md` : construire le site sur son poste, et le workflow.
- `developpement/brief-commun.md` : un paragraphe de décisions du lot P4-d.
- `README.md`, et la page d'accueil du dépôt : le lien vers le site, **après** la mise en ligne seulement.

## Après la PR

L'orchestrateur ouvre la PR, attend la CI, et montre des captures du site construit à l'utilisateur. Il ne fusionne pas. La mise en ligne se fait ensuite, dans l'ordre : fusion, activation de Pages par l'utilisateur (Settings › Pages › Source : GitHub Actions), variable `SITE_EN_LIGNE`, premier déploiement, contrôle de l'adresse publique, puis lien dans le README.

## Questions, avec leur repli

Aucune n'empêche de commencer.

- **Q1 · L'adresse.** Repli : l'adresse gratuite de GitHub Pages. L'autre choix : un nom de domaine à soi, à acheter ; les adresses des pages ne changent pas.
- **Q2 · Les adresses anglaises.** Repli : les mêmes qu'en français (`/en/installer/`), pour que le changement de langue reste sur la même page. L'autre choix : des adresses traduites (`/en/install/`), avec une table de correspondance à écrire et à tenir.
- **Q3 · La langue d'arrivée.** Repli : le français à la racine, avec le lien « EN » toujours visible. L'autre choix : l'anglais à la racine, plus courant pour un public international.
- **Q4 · Les vidéos.** Repli : copiées dans le site à la construction. L'autre choix : des liens vers les releases, qui téléchargent le fichier.
- **Q5 · Le journal des versions en anglais.** Repli : le texte français, avec l'avertissement. L'autre choix : le traduire, puis tenir deux journaux.
- **Q6 · Quand mettre à jour le site.** Repli : à chaque fusion dans `main` ; la documentation peut donc précéder de peu la version publiée. L'autre choix : à chaque version publiée seulement.
