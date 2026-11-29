# Analyse du lot P1-d : la fiche ticket et l'écran Paramètres

Lot P1-d du Kanban familial, cartes **d06** (fiche ticket : création et édition) et **d07** (écran Paramètres : membres, groupes, projets, options) du suivi. C'est le dernier lot du MVP (phase P1).
Analyse rédigée le 29/11/2026 sur la branche `p1d-fiche-parametres`, tirée de `main` (87e7e26 : P1-a, P1-b et P1-c fusionnés), puis avancée en avance rapide sur `main` à 246f294. Ce dernier commit apporte les maquettes v18 (commit 1acf4d9) et la règle de l'étoile, mise à jour dans `brief-P1-d.md`.

**Version cible unique : HA 2026.11.3.** Les tests Python tournent sous Python 3.14 avec `pytest-homeassistant==2026.11.3`. Le frontend se construit avec Node 26 et npm 11. Les trois jobs de la CI sont bloquants : `tests`, `hassfest` et `frontend`, ce dernier vérifiant que le bundle commité est identique à la construction Linux.

**Sources lues :**
- `developpement/brief-commun.md` en entier, y compris le résumé des échanges ;
- `developpement/brief-P1-d.md` en entier, dans sa version de 246f294 ;
- `CLAUDE.md`, `README.md`, `developpement/README.md` et `developpement/frontend/README.md` ;
- les analyses `P1-a.md`, `P1-b.md` et `P1-c.md`, avec leurs sections « Écarts » et « Relecture » ;
- le code : `custom_components/kanban_familial/*.py`, `manifest.json`, `frontend/src/**`, `frontend/test/**`, `frontend/demo/**`, `tests/*.py` et `.github/workflows/ci.yml` ;
- dans `conception/conception.html`, les sections 2, 6, 7, 8 et 11, avec les notes « Tranché le… » ;
- les maquettes v18 `FicheTicket`, `Parametres`, `Main` et `IdeeEnfant` (`conception/maquettes/project/*.dc.html`) ;
- le paquet HA installé dans `developpement/.venv` et la documentation officielle (section 17).

**Prénoms.** Le code et les tests utilisent le jeu neutre déjà en place : Parent A, Parent B, Enfant 1, Enfant 2, et les comptes « Tablette », « Admin » et « Invité ». Les prénoms d'exemple ne figurent que dans `frontend/demo/` et sur les captures. `tests/test_donnees_neutres.py` doit rester vert.

---

## 1. Contexte

L'utilisateur veut **finir le MVP**. Ce lot apporte deux choses :
- une **fiche ticket**, pour créer et modifier un ticket depuis le panneau, avec deux champs nouveaux : le **picto** et la **nature** (obligatoire ou coup de main) ;
- un **écran Paramètres**, pour que les parents saisissent la famille (les vrais prénoms ne s'entrent que là), les groupes, les projets et les options, sans passer par l'API.

Le principe reste le même : **le panneau masque, l'intégration refuse.**

| Décision qui s'applique | Source |
|---|---|
| Fiche : création et édition de tous les champs, description markdown avec aperçu, étiquettes avec suggestions, attente (motif et relance), récurrence montrée « bientôt », plein écran sur téléphone, erreurs au bon champ, conflit de version qui propose de recharger | brief P1-d, d06 |
| Droits dans la fiche : un parent modifie tout. Un enfant, ou la tablette en son nom, voit la fiche en lecture ; il peut seulement changer le statut de ses tickets et faire « C'est moi ». Valider, écarter, supprimer et archiver : parents seulement, avec une confirmation dans la page (`confirm()` est inutilisable) | brief P1-d ; conception, section 8 ; P1-b, section 3 |
| Création par un enfant : option `enfants_creent_tickets`, désactivée par défaut. Son nom dans le code est `reglages.enfants_creent_directement` (P1-b, 3.2). Option désactivée : le ticket arrive en Idées, avec un formulaire simplifié | brief ; décision du 28/11/2026 |
| **Picto** par ticket : facultatif, un émoji ou une icône mdi, choisi dans une grille ou par une recherche, avec un bouton « aucun ». Seul un parent le modifie ; une idée d'enfant peut en porter un dès sa création. Sur la carte, il s'affiche à côté du titre, à défaut le picto du projet | décision du 28/11/2026 ; brief, « Le picto par ticket » |
| **Nature** : `obligatoire` ou `coup_de_main` sur le ticket, et `nature_par_defaut` sur le projet. Seul un parent la fixe ou la change. Dans la fiche, elle est préremplie avec la valeur du projet, et recalculée quand le projet change tant que le parent n'y a pas touché. Une idée validée prend la valeur du projet. Un enfant ne peut transformer une tâche obligatoire en coup de main par aucune commande | décision du 29/11/2026 ; brief, « La nature du ticket » ; conception, sections 6 et 8 |
| **Étoile** sur la carte : seulement pour un coup de main confié à un enfant, ou à un groupe qui compte au moins un enfant. Une tâche d'adulte du projet Maison n'en montre pas | brief P1-d, commit 246f294 ; maquettes v18 |
| Maquette v18 de la fiche : choix « Obligatoire / Coup de main » réservé aux parents, avec l'aide « Prérempli avec celle du projet… Réservé aux parents ». Pour un enfant, il est en lecture seule, avec la mention « choisi par un parent » | `FicheTicket.dc.html` (commit 1acf4d9) |
| Maquette v18 des Paramètres : un réglage « Tâches par défaut » sur chaque ligne de projet, avec École en obligatoire et Quotidien, Maison et Vacances en coup de main | `Parametres.dc.html` (commit 1acf4d9) |
| Paramètres réservés aux parents, administrateurs HA ou non (Q1 de P1-b). Le serveur refuse, le panneau masque l'entrée | brief ; P1-b, Q1 |
| Écrans partagés : la tablette est un compte HA non administrateur, avec les droits d'un enfant. Elle est déclarée dans les options de l'intégration (P1-b, flux d'options réservé aux administrateurs). Le brief demande de les régler **aussi** dans le panneau, sans doublon incohérent | décision du 28/11/2026 ; brief ; P1-b, 3.2 |
| Suppression d'un membre, d'un groupe ou d'un projet qui porte des tickets : la règle la plus sûre, sans perte d'historique. P1-a empêche déjà de réutiliser les identifiants supprimés | brief |
| Avatars : pour l'instant les initiales et la couleur ; l'emplacement du choix est prévu pour les avatars kawaii (P3-b). Pas de photo si elle demande un stockage de fichiers | brief |

---

## 2. Périmètre

### 2.1 Dans le lot

1. **Modèle et Store 1.3** : `Ticket.picto` et `Ticket.nature`, `Projet.nature_par_defaut`, plus `ModeleTicket.picto` et `ModeleTicket.nature` pour P3-a. La migration 1.2 → 1.3 est testée (section 4).
2. **Règles serveur** :
   - la nature par défaut, celle des tickets créés par un enfant et celle d'une idée qui sort de « Idées » ;
   - les droits sur le picto et la nature ;
   - les suppressions refusées quand l'objet a un historique (section 7).
3. **API WebSocket** :
   - commandes étendues : `ticket/creer`, `ticket/modifier`, `ticket/valider`, `projet/creer`, `projet/modifier`, `membre/creer`, `membre/modifier` (vérification de `person`) et `reglages/modifier` (bornes) ;
   - deux commandes nouvelles : `utilisateurs` et `ecrans/modifier` ;
   - un événement `ecrans` ;
   - le champ fautif (`champs`) dans les erreurs (section 5).
4. **Écrans partagés réglables dans le panneau**, avec une seule source de vérité, `entry.options` (section 5.6).
5. **Fiche ticket** (`kf-fiche`) :
   - en création et en édition pour un parent ;
   - le formulaire simplifié d'idée pour un enfant ;
   - la lecture pour les autres profils, par l'aperçu existant, enrichi ;
   - le sélecteur de picto, le choix de la nature, le rendu markdown sûr ;
   - les confirmations dans la page, le plein écran sur téléphone, les erreurs au bon champ et le conflit de version.
6. **Boutons de création** : « + » par colonne, « Nouveau ticket » et « J'ai une idée » dans l'en-tête, « + » flottant sur téléphone.
7. **Carte du tableau** : le picto (à défaut celui du projet) et l'étoile selon la règle de 246f294.
8. **Écran Paramètres** (`kf-parametres`) : membres, groupes, projets (avec la nature par défaut) et options, dont les écrans partagés.
9. **Page de démonstration** étendue (fiche et Paramètres, avec des URL directes) et **captures** (section 11).
10. **Tests** Python et frontend, CI verte, bundle reconstruit et commité.
11. **Documentation** : `developpement/README.md` (« Où en est le code ») et `frontend/README.md`. Les mises à jour de `conception/conception.html` et de `brief-commun.md` sont listées en section 14.

### 2.2 Hors lot

| Élément | Lot |
|---|---|
| Formulaire de récurrence (la ligne « Répéter » est affichée, désactivée, avec « bientôt ») ; génération des occurrences, transmission de `picto` et `nature` du modèle à chaque carte | P3-a. Les champs du modèle sont posés ici, pour éviter une migration de plus. |
| Mode enfants, picto et étoile en grand, calcul des étoiles, tirelire, envies, prix d'une envie, réglage « Étoiles en mode enfants » | P3-b. Ces réglages de la maquette ne sont **pas affichés**. |
| Avatars kawaii (le choix est montré, désactivé, avec « bientôt ») ; photo d'un membre | P3-b (la photo, seulement si un stockage est prévu) |
| Notifications aux parents (section de la maquette non affichée) | P2-b |
| Réglage « Boîte à idées » : son effet est en P3, il n'est donc pas affiché (CL24 de P1-b) | P3-b |
| Archivage automatique des faits après N jours | P2-b. Ici, le réglage est enregistré, publié et appliqué par le panneau (masquage). |
| Liens profonds (fiche ou Paramètres dans l'URL du panneau, retour Android) | non retenus (section 13, R7) |
| Archivage d'un membre ou d'un groupe | non retenu, question Q1 (section 15) |
| Délai d'inactivité de la tablette réglable | non demandé (constante de 2 min, P1-c) |

---

## 3. Choix argumentés

### 3.1 La fiche : une édition directe pour les parents, l'aperçu en lecture pour les autres

- Pour un **parent actif**, un clic (ou Entrée) sur une carte ouvre **la fiche en édition** (`kf-fiche`), comme dans la maquette, qui montre un formulaire. Rien n'est envoyé sans « Enregistrer ».
- Pour **tous les autres** (enfant lié, tablette avec un enfant choisi, écran sans enfant, lecteur), le clic ouvre l'**aperçu en lecture** de P1-c (`kf-apercu`), enrichi :
  - le picto ;
  - la nature, avec la mention « choisie par un parent » (maquette v18) ;
  - la description rendue en markdown.
  
  Il garde ses actions, filtrées par les droits : « Déplacer vers… », « C'est moi ! », « Pas moi ». C'est exactement « la fiche en lecture » du brief : on ne crée pas un second composant de lecture.
- Un **admin HA non lié** est un parent : il a la fiche en édition.

### 3.2 Une seule commande pour enregistrer la fiche

La fiche peut changer à la fois le titre, les assignés, le statut et le motif d'attente. Avec trois commandes (`modifier`, `assigner`, `deplacer`), un échec partiel laisserait le ticket à moitié écrit, et chaque commande change la version.

**Choix :** `ticket/modifier` accepte en plus `picto`, `nature`, `assignes`, `groupe`, `statut` et `attente`. La commande reste **réservée aux parents** (`verifier_parent(acteur, "modifier")`) : on n'ouvre donc aucun droit. Elle donne une écriture atomique, une version et un seul événement.
- La fiche n'envoie que les champs changés (différence avec l'état à l'ouverture), avec la `version` connue.
- `ticket/assigner` et `ticket/deplacer` ne changent pas : le tableau s'en sert toujours.
- Les invariants du gestionnaire s'appliquent tels quels :
  - fin de colonne au changement de statut ;
  - `fait_le` rempli ou vidé ;
  - attente vidée en sortie de « En attente » ;
  - `pris_par` effacé si les assignés ou le groupe changent.

### 3.3 Les écrans partagés : `entry.options` reste la seule source de vérité

| Option | Pour | Contre |
|---|---|---|
| A. Flux d'options seulement ; le panneau affiche la liste et renvoie vers HA | aucun code de plus | contraire au brief (« se règlent dans le panneau ») ; un parent non administrateur ne peut rien faire |
| B. Déplacer la liste dans le Store | une seule commande | migration ; le flux d'options écrirait ailleurs ou disparaîtrait ; deux sources pendant la transition |
| **C. Garder `entry.options["ecrans_partages"]`, écrit par le flux d'options et par une nouvelle commande `ecrans/modifier`, avec la même fonction de contrôle** | aucune migration ; P1-b inchangé (lecture à chaque commande) ; le flux reste une voie de secours pour un administrateur | deux points d'écriture, à garder alignés par un module commun et des tests croisés |

**Choix : C.**
- **Un seul stockage.** Les deux points d'écriture appellent `ecrans.valider_ecrans(...)` (nouveau module), extrait de `config_flow.py`. Les règles sont donc identiques :
  - un compte **nouvellement** ajouté doit être actif, ni système, ni administrateur, et lié à aucun membre ;
  - un compte déjà déclaré reste accepté, même s'il n'est plus conforme : il est signalé, et ne disparaît pas en silence (P1-b, M1).
- **Qui peut écrire depuis le panneau : tout parent** (Q1 de P1-b : « gère les réglages »). Pourquoi ce n'est pas une élévation de droits, compte par compte :

  | Compte | Statut actuel | Peut-on le déclarer écran ? |
  |---|---|---|
  | administrateur | parent par le cas 4 | non : refusé par la règle |
  | lié à un membre | rôle du membre | non : refusé par la règle |
  | le compte du parent qui agit | lié ou administrateur | non : impossible par construction |
  | système | lecteur | non : refusé par la règle |
  | ordinaire non lié | **lecteur** | oui : il gagne les droits d'un enfant à la tablette |

  Seul un compte **lecteur** peut donc devenir écran, et il **gagne** des droits d'enfant (proposer, prendre, déplacer au nom d'un enfant). Ces droits restent inférieurs à ceux du parent qui le décide. Retirer un écran le fait redevenir lecteur. Aucune déclaration ne **retire** de droits à un compte qui en a.
- **Prudence en plus :**
  - le panneau demande une **confirmation dans la page** avant d'ajouter ou de retirer un écran, avec l'effet en clair ;
  - le serveur revérifie l'acteur **après** l'attente de `hass.auth.async_get_users()`, puis écrit sans autre attente (même schéma que `_administration_apres_attente`, P1-b).
- **Publication.** Un écouteur de mise à jour de l'entrée (`entry.add_update_listener`, enregistré par `entry.async_on_unload`) appelle `manager.signaler_ecrans()`. Celle-ci publie un changement de collection `ecrans`, sans contenu ni identifiant de compte. Les clients relisent alors `moi`. C'est la parade à R7 et CL8 de P1-c : `moi` était périmé jusqu'à la reconnexion.
  - L'écouteur couvre **les deux** points d'écriture (panneau et flux d'options).
  - Il ne recharge pas l'entrée. La documentation interdit de combiner un écouteur avec `OptionsFlowWithReload`, et le flux est un `OptionsFlow` simple (section 17).
- **Le flux d'options est gardé**, sans changement visible. Il est utile si aucun parent n'a accès au panneau (premier réglage, compte lié perdu).

### 3.4 Liste des comptes HA et des `person.*` dans le panneau

- **Comptes HA.** `config/auth/list` est réservé aux administrateurs (`@websocket_api.require_admin`, `components/config/auth.py`, HA 2026.11.3). Or un parent non administrateur doit pouvoir lier un membre à un compte (Q1). D'où une commande `kanban_familial/utilisateurs`, réservée aux parents :
  - elle renvoie l'identifiant, le nom et des indicateurs (administrateur, actif, écran, membre lié, éligibilité) ;
  - elle ne renvoie jamais le nom de connexion ;
  - les comptes système sont exclus.
- **Entités `person.*`.** Le panneau les lit dans `hass.states`, que HA passe à tout panneau et qui est lisible par tout utilisateur (« The hass object » : *The states of all entities, keyed by entity ID*). L'attribut `user_id` d'une personne liée à un compte est publié par l'entité (`components/person/entity.py`, `_update_extra_state_attributes`, HA 2026.11.3). Le panneau s'en sert pour **proposer** le compte quand on choisit une personne. Il n'y a pas de commande serveur pour cela.
  - **Repli :** si `hass.states` est absent (page de démonstration, ou HA qui ne le fournirait pas), un champ texte `person.<nom>`, contrôlé par le même format que le serveur.
  - Côté serveur, `membre/creer` et `membre/modifier` vérifient en plus que l'entité **existe** (`hass.states.get`) quand `person` est fourni et non nul (`invalid_format`, champ `person`). Le modèle ne contrôle que le format, pour qu'une personne supprimée plus tard n'empêche pas le chargement.

### 3.5 Le sélecteur d'icône : `ha-icon-picker` s'il est défini, sinon un sélecteur maison

- `ha-icon-picker` existe dans le frontend HA (`src/components/ha-icon-picker.ts`, branche `dev`). Il expose `value`, `label`, `placeholder` et `disabled`, émet `value-changed` (`detail.value`) **sans** bulle ni `composed`, et charge sa liste d'icônes par un `import()` interne au frontend.
- C'est un composant **chargé à la demande** : rien ne garantit qu'il soit défini dans la page quand le panneau s'ouvre. Ce n'est pas une API publique pour les panneaux personnalisés.
- **Choix :**
  - le panneau teste `customElements.get("ha-icon-picker")` à l'ouverture du sélecteur. S'il est défini, il l'affiche en tête, avec un écouteur `value-changed` posé **directement sur l'élément**, puisque l'événement ne remonte pas ;
  - **dans tous les cas**, le sélecteur maison `kf-recherche-icone` est disponible : une liste d'environ 150 icônes mdi utiles à une famille, avec des mots-clés français (« balai ménage » → `mdi:broom`), filtrée par la recherche ;
  - un nom `mdi:…` saisi à la main est accepté s'il respecte le format du serveur (`mdi:[a-z0-9-]+`).
- L'aperçu des icônes passe par `kf-icone` (`<ha-icon>` s'il est défini, sinon le nom en petit texte). Le fonctionnement réel de `ha-icon-picker` dans le panneau est **non vérifié** (section 12).

### 3.6 Le markdown : un sous-ensemble rendu en gabarits Lit, sans HTML injecté

La règle de P1-c tient toujours : pas de `unsafeHTML` ni d'`innerHTML`. `ha-markdown` du frontend HA n'est pas garanti dans un panneau, et une bibliothèque (`marked` avec DOMPurify) demanderait d'injecter du HTML et deux dépendances embarquées.

**Choix :** `etat/markdown.ts`, un analyseur pur qui produit un arbre, et `kf-markdown`, qui le rend en gabarits Lit.
- **Ce qui est pris en charge :**
  - paragraphes et sauts de ligne ;
  - `**gras**`, `*italique*` et `_italique_`, `` `code` `` ;
  - listes `-`, `*` et `1.`, cases `- [ ]` et `- [x]` (affichées, non cochables) ;
  - titres `#` à `###` (rendus en `<strong>`) ;
  - liens `[texte](https://…)` et URL `https://` nues.
- **Liens :** `https:` seulement, `target="_blank"` et `rel="noopener noreferrer"`. Tout autre schéma reste du texte.
- **Le reste** (HTML compris) s'affiche comme du texte.

### 3.7 Le picto : validation stricte des deux côtés

- **Serveur** (`models.valider_picto`) :
  - soit un nom `mdi:` valide (`valider_icone`) ;
  - soit **un seul émoji**, selon une expression rationnelle sans dépendance : un élément `Extended_Pictographic` (table recopiée de Node 26, Unicode 17.0, dans `emoji.py` ; révisé à la relecture, voir 18), avec un sélecteur de variante (U+FE0F ou U+FE0E) facultatif, un modificateur de teinte (U+1F3FB à U+1F3FF) facultatif et une suite d'étiquettes facultative (U+E0020 à U+E007E, terminée par U+E007F) ;
  - ou une suite d'éléments reliés par U+200D (ZWJ) ;
  - ou un drapeau (deux indicateurs régionaux U+1F1E6 à U+1F1FF) ;
  - ou un « keycap » (`[0-9#*]`, U+FE0F facultatif, U+20E3).
  
  Au plus 32 points de code. Sans espace, ni contrôle, ni texte.
- **Client** (`etat/picto.ts`) : même règle, plus simple grâce à `\p{Extended_Pictographic}` (drapeau `u`) et à `Intl.Segmenter`, avec un seul graphème. Le serveur reste juge.
- **La grille** : environ 28 émojis de la vie de famille, chacun avec un libellé (`aria-label`) : 🧸 jouets, 🪥 dents, 🛏️ lit, 🍽️ table, 🧺 linge, 🐱 animal, 🐶 chien, 📚 devoirs, 🎒 cartable, 🎹 instrument, 🛒 courses, 🧹 ménage, 🧽 vaisselle, 🗑️ poubelles, 🚿 douche, 🛁 bain, 👕 habits, 🌱 plantes, 🍳 cuisine, 🚗 voiture, ⚽ sport, 🎨 dessin, 🔧 bricolage, 📞 appel, 🎁 cadeau, 🏖️ vacances, 💊 médicament, 🦷 dentiste. Un test vérifie que chacun passe `valider_picto` (tests Python sur une copie de la liste) et `estPictoValide`.

### 3.8 Les données de démonstration et la taille du bundle

Les listes d'émojis et d'icônes ajoutent environ 10 Ko au bundle (129 Ko après P1-c). Aucun tracé d'icône n'est embarqué : `<ha-icon>` dessine par son nom. Aucune dépendance d'exécution n'est ajoutée : Lit reste la seule.

---

## 4. Modèle et migration (Store 1.3)

### 4.1 `const.py`

```python
# 1.3 (lot P1-d) : picto et nature des tickets, nature par défaut des projets,
# picto et nature du modèle des règles de récurrence.
STORAGE_MINOR_VERSION = 3

class Nature(StrEnum):
    """Nature d'une tâche : seul un coup de main rapporte une étoile (P3-b)."""
    OBLIGATOIRE = "obligatoire"
    COUP_DE_MAIN = "coup_de_main"

# Projets créés au premier démarrage dont la nature par défaut n'est pas
# coup_de_main (décision du 29/11/2026, maquette Parametres v18).
NATURES_PROJETS_PAR_DEFAUT: Final = {"ecole": Nature.OBLIGATOIRE}

LIMITE_EN_COURS_MAX: Final = 20
JOURS_FAIT_VISIBLES_MAX: Final = 365
PICTO_LONGUEUR_MAX: Final = 32   # points de code
```

`changements.Collection` reçoit `ECRANS = "ecrans"`. Le changement publié a `id=None` et `objet=None` ; P2 l'ignorera.

### 4.2 `models.py`

| Classe | Champ | Type et défaut | Lecture (`from_dict`) |
|---|---|---|---|
| `Ticket` | `picto` | `str \| None = None` | `None` ou `""` → `None`, sinon `valider_picto` |
| `Ticket` | `nature` | `Nature = Nature.OBLIGATOIRE` | `_enum(Nature, d.get("nature", "obligatoire"))` |
| `Projet` | `nature_par_defaut` | `Nature = Nature.COUP_DE_MAIN` | `_enum(Nature, d.get("nature_par_defaut", "coup_de_main"))` |
| `ModeleTicket` | `picto` | `str \| None = None` | comme le ticket |
| `ModeleTicket` | `nature` | `Nature \| None = None` (None : celle du projet à la génération, P3-a) | `None` ou `_enum` |

- `as_dict` écrit les nouveaux champs (valeur de l'énumération ou `null`).
- `valider_picto(valeur, champ="picto") -> str` est publique, à côté de `valider_icone`.
- **Défaut de lecture `obligatoire` pour un ticket :** c'est la valeur prudente si un dictionnaire n'a pas la clé hors migration. Elle ne rapportera jamais d'étoile par erreur. En pratique, la migration et le gestionnaire remplissent toujours la clé.
- Contrat de `storage.py` respecté : la mineure **n'ajoute que des champs facultatifs** avec une valeur par défaut, et n'ajoute aucune valeur à une énumération existante. `Nature` est une énumération nouvelle, sur un champ nouveau, que 1.2 ignore à la lecture (`from_dict` ne lit que ses clés).

### 4.3 Migration 1.2 → 1.3

```python
def _migrer_1_3(donnees: dict[str, Any]) -> dict[str, Any]:
    """1.2 -> 1.3 (idempotente).

    - Projets : nature_par_defaut, obligatoire pour « ecole », coup_de_main
      pour les autres (décision du 29/11/2026).
    - Tickets : picto null ; nature = nature par défaut de leur projet, ou
      obligatoire si le projet est inconnu.
    - Règles de récurrence : modele.picto et modele.nature à null (P3-a).
    """
    if not isinstance(donnees, dict):
        return donnees
    natures: dict[str, Any] = {}
    projets = donnees.get("projets")
    if isinstance(projets, dict):
        for ident, projet in projets.items():
            if isinstance(projet, dict):
                projet.setdefault(
                    "nature_par_defaut",
                    NATURES_PROJETS_PAR_DEFAUT.get(ident, Nature.COUP_DE_MAIN).value,
                )
                natures[ident] = projet["nature_par_defaut"]
    tickets = donnees.get("tickets")
    if isinstance(tickets, dict):
        for ticket in tickets.values():
            if isinstance(ticket, dict):
                ticket.setdefault("picto", None)
                ticket.setdefault(
                    "nature", natures.get(ticket.get("projet"), Nature.OBLIGATOIRE.value)
                )
    regles = donnees.get("recurrences")
    if isinstance(regles, dict):
        for regle in regles.values():
            modele = regle.get("modele") if isinstance(regle, dict) else None
            if isinstance(modele, dict):
                modele.setdefault("picto", None)
                modele.setdefault("nature", None)
    return donnees

MIGRATIONS = {(1, 2): _migrer_1_2, (1, 3): _migrer_1_3}
```

**Valeurs retenues, et pourquoi :**
- **Projets par défaut :** École en `obligatoire`, Quotidien, Maison et Vacances en `coup_de_main`. C'est la proposition du brief, reprise par la maquette Parametres v18. Le projet est reconnu par son **identifiant** `ecole`, qui ne change pas quand on le renomme (`async_modifier_projet` garde l'id).
- **Projets créés par l'API avant 1.3 :** `coup_de_main` (« les autres », selon le brief). Avant ce lot, aucune interface ne permettait d'en créer.
- **Tickets existants : la nature par défaut de leur projet.**
  - C'est la valeur qu'un parent aurait trouvée préremplie si le champ avait existé à la création.
  - Elle est cohérente avec la règle « valeur par défaut par projet » : les devoirs d'École deviennent obligatoires.
  - Elle n'a aucun effet avant P3-b : aucune étoile n'existe encore, et P3-b ne comptera que les passages en « Fait » futurs. Ce point est à noter dans l'analyse de P3-b.
  - L'intégration n'est pas encore installée à la maison (P4) : seules des données d'essai sont concernées.
- **Projet inconnu** (référence cassée, normalement impossible) : `obligatoire`, la valeur sans étoile.

**Idempotence :** uniquement des `setdefault` ; `f(f(x)) == f(x)` est testé.

**Retour arrière (0.3.0, Store 1.2) :** 1.2 relit le fichier 1.3 tel quel (mineure plus récente) et ignore les nouveaux champs, puis les perd à sa prochaine écriture. Au retour en 1.3, la migration recalcule les natures à partir des projets : les natures choisies à la main sont perdues, comme pour `limite_en_cours_active` en P1-b (R4). C'est acceptable, et signalé dans les risques.

**Premier démarrage** (`_initialiser`) : les projets reçoivent `nature_par_defaut = NATURES_PROJETS_PAR_DEFAUT.get(id, COUP_DE_MAIN)`, et le fichier est écrit en 1.3.

### 4.4 Gestionnaire (`manager.py`)

| Changement | Détail |
|---|---|
| `_CHAMPS_TICKET` | plus `picto` et `nature` (donc aussi `_CHAMPS_CREATION_TICKET`) |
| `_CHAMPS_PROJET` | plus `nature_par_defaut` |
| `async_creer_projet(nom, icone, couleur, nature_par_defaut=Nature.COUP_DE_MAIN, *, origine)` | nouveau paramètre |
| `async_creer_ticket` | sans `nature` dans les champs : `nature = projet.nature_par_defaut`. Le projet est lu après le contrôle de sa référence. Si le projet n'existe pas, `ErreurValidation` (champ `projet`), comme aujourd'hui. |
| `_async_ecrire_ticket` | **sortie de « Idées »** : si `actuel.statut == IDEE`, si le nouveau statut est différent et si `"nature"` n'est pas dans les changements, alors `nature = nature_par_defaut` du projet **final** (après un éventuel changement de projet dans la même écriture). Cela couvre `ticket/valider`, `ticket/deplacer` (parent) et `ticket/modifier`. |
| Changer `nature_par_defaut` d'un projet | ne touche **aucun** ticket existant (testé) |
| `async_supprimer_membre` | **refuse** si le membre a un historique (section 7). Garde le retrait des groupes libres (configuration, pas historique). Le code de nettoyage des tickets et des règles devient inutile : il est retiré. |
| `async_supprimer_groupe` | **refuse** si le groupe est référencé (section 7). Le nettoyage devient inutile : il est retiré. |
| `async_supprimer_projet` | inchangé (refus si référencé, P1-a) ; message aligné sur les deux autres |
| **nouvelle** `signaler_ecrans(origine=None)` (`@callback`) | `_publier([Changement(collection=ECRANS, action=MODIFIE, id=None)], origine)`, sans sauvegarde |

L'invariant de concurrence est inchangé : aucune attente entre le premier contrôle et `_publier`.

---

## 5. API WebSocket

24 commandes (22 de P1-b, plus `utilisateurs` et `ecrans/modifier`). Le **protocole reste 1** : tous les changements sont additifs (champs nouveaux, collection `ecrans`, clé `champs` des erreurs). Un panneau plus ancien les ignore : son réducteur n'a pas de cas par défaut (`etat/tableau.ts`), et le bandeau « Nouvelle version » de P1-c invite à recharger.

### 5.1 Validateurs nouveaux (`websocket.py`)

```python
_PICTO   = vol.Any(None, vol.All(str, vol.Length(min=1, max=64)))   # format : models.valider_picto
_NATURE  = vol.In([n.value for n in Nature])
_LIMITE  = borne(1, LIMITE_EN_COURS_MAX)        # int natif, pas bool ; code "range" hors bornes
_JOURS   = borne(1, JOURS_FAIT_VISIBLES_MAX)
```

### 5.2 Commandes étendues

| Commande | Ajouts | Droits |
|---|---|---|
| `ticket/creer` | `picto` `_PICTO`, `nature` `_NATURE` | **Parent** : tous les champs ; sans `nature`, celle du projet. **Enfant** (lié, ou tablette avec `au_nom_de`) : `picto` permis (idée ou ticket direct) ; `nature` refusée (`unauthorized`, « Un enfant ne peut pas renseigner le champ nature. ») ; la nature est **forcée à `obligatoire`**, quel que soit le projet ou l'option (CL3). **Écran sans `au_nom_de`** : `picto` permis, `nature` refusée, nature forcée à `obligatoire`. **Lecteur** : `unauthorized`. |
| `ticket/modifier` | `picto`, `nature`, `assignes` `_IDS`, `groupe` `Any(None, _ID)`, `statut` `_STATUT`, `attente` `_ATTENTE` (en plus de `titre`, `description`, `projet`, `priorite`, `echeance`, `etiquettes`) ; au moins un champ | **parent seulement** (inchangé) |
| `ticket/valider` | `nature` facultative | parent seulement ; sans `nature`, celle du projet (règle de sortie de « Idées ») |
| `projet/creer` | `nature_par_defaut` facultative (défaut `coup_de_main`) | parent (administration) |
| `projet/modifier` | `nature_par_defaut` (dans « au moins un ») | parent (administration) |
| `membre/creer`, `membre/modifier` | aucun champ nouveau ; `person`, s'il est fourni et non nul, doit exister dans `hass.states` | parent, CL19, CL20 (inchangés) |
| `reglages/modifier` | bornes : `limite_en_cours` de 1 à 20, `archiver_fait_apres_jours` de 1 à 365 | parent |

Un enfant ne peut rien envoyer d'autre qui touche la nature :
- `ticket/deplacer`, `ticket/prendre` et `ticket/rendre` ont des schémas fermés : `nature` ou `picto` y sont une clé en trop, refusée (`invalid_format`) ;
- `ticket/modifier`, `ticket/assigner`, `ticket/valider`, `projet/*` et `reglages/modifier` sont réservés aux parents.

La matrice de 3.3 (P1-b) reste vraie. Ses lignes « Dire si une tâche est obligatoire ou un coup de main » (conception, section 8) et « picto » sont couvertes par des tests (section 10).

`droits.py` :
- `CHAMPS_CREATION_ENFANT` = `{titre, projet, description, statut, assignes, picto}` ;
- `CHAMPS_CREATION_ECRAN` = `{titre, projet, description, statut, picto}` ;
- `verifier_creation` ajoute `resultat["nature"] = Nature.OBLIGATOIRE.value` pour un enfant ou un écran.

### 5.3 `kanban_familial/utilisateurs` (nouvelle, lecture)

- **Message :** aucun champ (ni `au_nom_de` : c'est une lecture).
- **Droits :** `verifier_administration` avant **et** après l'attente de `await hass.auth.async_get_users()`.
- **Réponse :**

```json
{"utilisateurs": [
  {"id": "…", "nom": "Tablette", "admin": false, "actif": true,
   "ecran": true, "membre_id": null,
   "eligible_ecran": true, "raisons": []}
]}
```

- Les comptes `system_generated` sont **exclus**.
- `raisons` reprend les codes du flux d'options : `desactive`, `admin` et `lie` (`inexistant` et `systeme` n'apparaissent pas dans cette liste). Le panneau les traduit.
- `ecran` vaut vrai si l'id est dans `entry.options["ecrans_partages"]`.
- Les comptes **déclarés écrans mais inexistants** sont ajoutés à la fin, avec `nom = id`, `actif = false` et `raisons = ["inexistant"]`. Le panneau peut ainsi les montrer et permettre de les retirer, comme le flux.

### 5.4 `kanban_familial/ecrans/modifier` (nouvelle, écriture)

- **Message :** `{"ecrans_partages": [ids]}` (`_IDS`, obligatoire, dédoublonné dans l'ordre). La commande accepte `au_nom_de` comme toute écriture ; il donne un acteur enfant, donc un refus.
- **Traitement :**
  1. `verifier_administration(requete.acteur())` ;
  2. `utilisateurs = await hass.auth.async_get_users()` ;
  3. de nouveau `verifier_administration`, puis, **sans attente** jusqu'à l'écriture :
     - lecture de `actuels` dans `entry.options` ;
     - `liste = ecrans.valider_ecrans(choisis, actuels, utilisateurs, lies)` ;
     - `hass.config_entries.async_update_entry(entry, options={**entry.options, "ecrans_partages": liste})`.
- **Refus :** un compte nouvellement ajouté non conforme donne `ErreurValidation` (champ `ecrans_partages`, message « Compte non conforme : Admin (administrateur) »), traduit en `invalid_format`.
- **Réponse :** `{"ecrans_partages": [...]}`.
- **Effet :** aucun rechargement de l'entrée (abonnements gardés). L'écouteur de mise à jour publie `ecrans`, et la commande suivante de ce compte résout le nouveau profil (P1-b, aucun cache).

`async_update_entry` déclenche les écouteurs de mise à jour seulement si l'entrée a changé (`config_entries.py`, `_async_update_entry`, HA 2026.11.3).

### 5.5 Module `ecrans.py` (nouveau, pur sauf le type `User`)

```python
def raisons_non_conforme(utilisateur: User | None, lies: Set[str]) -> list[str]: ...
def valider_ecrans(choisis: Sequence[str], actuels: Sequence[str],
                   utilisateurs: Mapping[str, User], lies: Set[str]) -> list[str]:
    """Liste à enregistrer ; ErreurValidation si un compte ajouté n'est pas conforme."""
```

`config_flow.KanbanOptionsFlow` les utilise. Son comportement et ses textes ne changent pas : `test_options_flow.py` reste vert sans modification de fond.

### 5.6 `__init__.py`

```python
entry.async_on_unload(entry.add_update_listener(_options_modifiees))

async def _options_modifiees(hass: HomeAssistant, entry: KanbanConfigEntry) -> None:
    """Options changées (panneau ou flux) : les clients relisent moi. Pas de rechargement."""
    entry.runtime_data.signaler_ecrans()
```

L'écouteur est posé dans `async_setup_entry`, après `entry.runtime_data = manager`. `async_on_unload` le retire au déchargement (testé : `entry.update_listeners` est vide après le déchargement).

### 5.7 Le champ fautif dans les erreurs

`_envoyer_erreur` ajoute au contenu de l'erreur une clé **`champs`** (liste de chaînes) :
- pour `vol.Invalid` : le chemin de chaque erreur (`_chemin`), par exemple `["attente.motif", "etiquettes[3]"]` ;
- pour `ErreurValidation` : `[err.champ]` si le champ est connu ;
- pour toute autre erreur : pas de clé.

Envoi : `connection.send_message(err)`, avec `err = websocket_api.error_message(msg_id, code, message)` (fonction exportée par `websocket_api/__init__.py`), dont on complète `err["error"]["champs"]`. `send_message` est public et accepte un dictionnaire (`connection.py` et `http.py`, `_send_message`, HA 2026.11.3). `send_error` ne permet pas de clé de plus. Côté client, home-assistant-js-websocket rejette la promesse avec **tout** l'objet `error` (`info.reject(message.error)`, `lib/connection.ts`) : `champs` arrive au panneau.

### 5.8 Codes d'erreur

Inchangés (P1-b, 5.5). Messages nouveaux :

| Cas | Code | Message |
|---|---|---|
| picto invalide | `invalid_format` | « picto : un seul émoji ou une icône mdi:nom attendu, reçu '…' » |
| nature par un enfant | `unauthorized` | « Un enfant ne peut pas renseigner le champ nature. » |
| membre avec historique | `conflict` | « Impossible de supprimer Enfant 1 : il apparaît dans 5 ticket(s), dont 2 archivé(s), et 1 règle(s) de récurrence. Son historique serait perdu. » |
| groupe référencé | `conflict` | « Impossible de supprimer le groupe Les grands : 3 ticket(s), dont 1 archivé(s), et 0 règle(s) l'utilisent. Réassignez ses tickets d'abord, ou renommez-le. » |
| projet référencé | `conflict` | « Impossible de supprimer le projet Jardin : 4 ticket(s) et 0 règle(s) l'utilisent. Archivez-le plutôt. » |
| écran non conforme | `invalid_format` | « ecrans_partages : compte non conforme : Admin (administrateur) » |
| personne inconnue | `invalid_format` | « person : entité inconnue person.x » |

---

## 6. Frontend

### 6.1 Fichiers

| Fichier | Rôle |
|---|---|
| `api/types.ts` | `Nature` ; `Ticket.picto`, `Ticket.nature` ; `Projet.nature_par_defaut` ; `Collection` plus `"ecrans"` ; `ErreurServeur.champs?: string[]` ; `UtilisateurHA` |
| `api/client.ts` | `appel<T>(nom, champs)` générique, avec `au_nom_de` comme `commande`. `creer`, `modifier`, `archiver`, `supprimer`, `valider(t, nature?)`. Le changement `ecrans` déclenche `_relireMoi()`. Les résultats des commandes de membre, groupe, projet et réglages **ne sont pas appliqués** : sans version, seuls les événements font foi, pour éviter qu'un résultat tardif écrase un changement plus récent. |
| `api/erreurs.ts` | `champsErreur(erreur): string[]` (premier niveau, puis `error.champs`) |
| `etat/picto.ts` | `estPictoValide`, `typePicto` (`"emoji" \| "mdi"`) |
| `etat/markdown.ts` | analyseur pur (3.6) |
| `etat/fiche.ts` | brouillon pur : `brouillonNouveau`, `brouillonDepuisTicket`, `difference`, `champsCreation`, `validerBrouillon`, `natureProposee`, `erreursDepuisServeur`, `CORRESPONDANCE_CHAMPS` |
| `etat/etoile.ts` | `afficheEtoile(t, etat)` (6.6) |
| `etat/droits.ts` | `peutEditer(a)` (parent), `peutCreer(a, etat)` (`"complet"`, `"simplifie"` ou `null`), `peutAdministrer(moi)` (`moi.administration` et profil différent de `ecran`) |
| `etat/parametres.ts` | fonctions pures : `personnesHA(states)`, `compteProposePourPersonne`, `utilisateursLiables(membre, utilisateurs)`, `historiqueMembre(etat, id)` (indication côté client, le serveur reste juge) |
| `donnees/pictos.ts`, `donnees/icones-mdi.ts` | listes de 3.5 et 3.7 |
| `composants/kf-fiche.ts` | fiche en création et en édition, et formulaire simplifié |
| `composants/kf-selecteur-picto.ts` | grille d'émojis, « Chercher une icône », « Aucun » |
| `composants/kf-recherche-icone.ts` | `ha-icon-picker` s'il est défini, plus la recherche maison |
| `composants/kf-markdown.ts` | rendu de l'arbre markdown |
| `composants/kf-confirmation-inline.ts` | confirmation dans la page (6.4) |
| `composants/kf-parametres.ts` et `kf-param-membres.ts`, `kf-param-groupes.ts`, `kf-param-projets.ts`, `kf-param-options.ts` | écran Paramètres (section 8) |
| `kf-carte.ts` | picto (à défaut l'icône du projet), étoile (6.6) |
| `kf-colonne.ts` | « + » dans l'en-tête de colonne (6.2) |
| `kf-entete.ts` | « Nouveau ticket » ou « J'ai une idée », roue des Paramètres |
| `kf-mobile.ts` | « + » flottant pour l'onglet courant |
| `kf-apercu.ts` | picto, nature (« choisie par un parent »), markdown |
| `kanban-familial-panel.ts` | états `_fiche: DemandeFiche \| null` et `_ecran: "tableau" \| "parametres"` ; `Hass.states?` ; le clic sur une carte ouvre la fiche (parent) ou l'aperçu (autres) |
| `textes.ts`, `theme.ts` | libellés repris des maquettes ; styles de la fiche, du plein écran et des Paramètres |

Tous les éléments passent par `definir()` et rendent dans la racine du panneau (`ElementLeger`, écart E1 de P1-c).

### 6.2 Ouvrir la fiche

| Profil | Clic sur une carte | « + » de colonne | En-tête |
|---|---|---|---|
| Parent (lié, ou admin non lié) | fiche en édition | toutes les colonnes ; statut prérempli (Idées → `idee`) | « Nouveau ticket » (statut `a_faire`) |
| Enfant lié, ou tablette avec un enfant choisi | aperçu (lecture et actions permises) | « Idées » seulement, plus « À faire » si `enfants_creent_directement` | « J'ai une idée » |
| Écran sans enfant choisi, lecteur | aperçu, sans action | aucun | aucun |

**Préremplissage :**
- projet : celui de la vue par projet ouverte, sinon le premier projet non archivé ;
- statut : celui de la colonne du « + » ;
- rien d'autre.

En mode couloirs, le « + » n'est que dans l'en-tête des colonnes, pas dans chaque cellule. Le « + » est désactivé hors connexion (`ctx.actif`), comme les autres actions.

### 6.3 `kf-fiche` en mode complet (parent)

Ordre des champs, celui de la maquette v18 :
1. **Titre** (obligatoire, 200 caractères au plus), avec le picto choisi en grand à sa gauche.
2. **Colonne** : groupe de boutons radio, 5 statuts. « En attente » fait apparaître le **motif** (obligatoire, 200 caractères au plus) et **Relancer le** (date, `min` = aujourd'hui).
3. **Assigné à** : un bouton bascule par membre (avatar et prénom), puis « ou un groupe » : un bouton par groupe, au plus un. Assignés et groupe peuvent coexister (H4 de P1-a).
4. **Projet** (liste : projets non archivés, plus le projet actuel s'il est archivé, marqué « archivé »), **Échéance** (date, puis une heure facultative, active seulement avec une date) et **Priorité** (Basse, Normale, Haute).
5. **Nature** : « Obligatoire » ou « Coup de main » (★), groupe radio, avec l'aide de la maquette : « Prérempli avec celle du projet (Maison : coup de main). Réservé aux parents. »
6. **Picto** (`kf-selecteur-picto`), avec l'aide « facultatif : à côté du titre sur les cartes, en grand en mode enfants ».
7. **Répéter** : « Une fois », désactivé (`aria-disabled="true"`), avec « bientôt » (P3-a).
8. **Description** : zone de texte, avec les onglets « Écrire » et « Aperçu » (`kf-markdown`), 10 000 caractères au plus.
9. **Étiquettes** : puces avec suppression, champ « + Ajouter ». Entrée ou virgule ajoute. Suggestions par une `<datalist>` des étiquettes déjà utilisées. 20 étiquettes au plus, de 50 caractères chacune.
10. **Historique** : « Créé par X le … · Modifié le … », en édition seulement.
11. **Pied de fiche :**
    - en édition : « Supprimer » à gauche, puis « Archiver » ;
    - pour une idée : « Écarter » et « Valider » ;
    - « Annuler » et « Enregistrer ».

**La nature dans la fiche** (`etat/fiche.ts`) :
- **Création :** valeur = `nature_par_defaut` du projet, `touchee = false`. Changer de projet recalcule la valeur tant que `touchee` est faux ; un clic sur la nature passe `touchee` à vrai. On n'envoie `nature` que si `touchee` est vrai ; sinon, le serveur applique la valeur du projet final, ce qui donne le même résultat sans risque d'écart.
- **Édition d'un ticket hors idée :** valeur = `t.nature`, `touchee = true`. Changer de projet ne la recalcule pas : la nature d'un ticket existant est un choix déjà fait.
- **Édition d'une idée** (`t.statut = idee`) : valeur affichée = `nature_par_defaut` du projet du brouillon, `touchee = false`, avec l'aide « Valeur du projet, appliquée à la validation ». Une idée d'enfant porte `obligatoire` jusqu'à sa validation (CL3). La fiche montre ce que donnera la validation, et n'envoie `nature` que si le parent y touche.

**Enregistrer :**
- **Création :** `ticket/creer`, avec les champs non vides seulement (titre, projet, statut, et les autres s'ils sont renseignés).
- **Édition :** `ticket/modifier`, avec la différence et `version` = la version **à l'ouverture** de la fiche. Rien de changé : la fiche se ferme sans commande.
- **Valider** (idée) : enregistre d'abord la différence s'il y en a une (`ticket/modifier`), puis envoie `ticket/valider` avec la version renvoyée, et `nature` si elle a été touchée. Un échec de la deuxième commande laisse la fiche ouverte, avec le message.
- Pendant l'envoi, les boutons sont désactivés. En cas de succès, la fiche se ferme et le ticket renvoyé est appliqué (règle de version de P1-c).

### 6.4 Confirmations dans la page

`kf-confirmation-inline` **remplace le pied de la fiche** par un bloc `role="alertdialog"`, avec le focus sur « Annuler ». Il n'y a pas de dialogue imbriqué, et `window.confirm` n'est jamais appelé (test avec un espion).

| Action | Texte | Bouton | Commande |
|---|---|---|---|
| Écarter (idée) | « Écarter cette idée ? Elle sera archivée. » | Écarter | `ticket/ecarter` |
| Archiver | « Archiver ce ticket ? Il quitte le tableau et reste dans l'historique. » | Archiver | `ticket/archiver` |
| Supprimer | « Supprimer définitivement ce ticket ? Préférez Archiver pour garder l'historique. » | Supprimer définitivement (style erreur) | `ticket/supprimer` |

Échap annule la confirmation, sans fermer la fiche. `kf-confirmation` (P1-c) reste utilisé pour « Écarter » depuis une carte.

### 6.5 Formulaire simplifié d'idée (enfant, ou tablette avec un enfant choisi)

- **Titre :** « J'ai une idée », ou « Nouveau ticket » si le « + » vient d'« À faire » et que l'option est activée.
- **Champs :**
  - titre (obligatoire) ;
  - projet (projets non archivés) ;
  - picto (grille et « Aucun » ; la recherche d'icônes est gardée).
  
  Ni nature, ni assignés, ni description : moins à lire, et la création d'un enfant n'accepte de toute façon que ces champs (le serveur permettrait aussi la description, qui est omise pour la simplicité).
- **Si `enfants_creent_directement` est activée :** un choix « C'est une idée » / « Je m'en occupe ». Le second envoie `statut: "a_faire"` et `assignes: [moi]`. Sinon, `statut: "idee"`.
- Message envoyé : `ticket/creer` avec `titre`, `projet`, `statut`, `picto` si choisi, et `au_nom_de` sur la tablette (ajouté par le client).
- En cas de succès : « Ton idée est partie ! Un parent va la regarder. » pendant 3 s, puis la fiche se ferme.
- Le délai d'inactivité de la tablette ferme la fiche **sans envoyer** (CL6 de P1-c).

### 6.6 La carte : picto et étoile

- **Picto** devant le titre, en 20 px :
  - un émoji en texte (`aria-hidden`, le titre suffit) ;
  - une icône `mdi:` par `kf-icone` ;
  - sans picto, l'**icône du projet** (`kf-icone`), à la place de la pastille de couleur seule, qui reste à côté du nom du projet ;
  - le contenu est toujours du texte ou un nom d'icône, jamais du HTML.
- **Étoile** (`afficheEtoile`), une petite ★ après le titre, avec `aria-label="Coup de main"` et un `title`. Elle s'affiche si les deux conditions sont réunies :
  - `t.nature === "coup_de_main"` ;
  - **et** au moins un assigné est un membre de rôle `enfant`, **ou** `t.groupe` est non nul et ses membres calculés (`etat.groupes.get(t.groupe).membres`) comptent au moins un enfant.
  
  Exemples :
  - un coup de main de Maison assigné à Parent A seul : pas d'étoile ;
  - le même, confié au groupe Tout le monde (qui compte un enfant) : étoile ;
  - une idée sans assigné ni groupe : pas d'étoile.
- Aperçu : la nature est affichée pour tous (« Coup de main ★ » ou « Obligatoire »), suivie de « · choisie par un parent » pour un non-parent.

### 6.7 Plein écran sur téléphone

Quand `ctx.etroit` est vrai, le `<dialog>` de la fiche (et de l'aperçu) prend la classe `plein-ecran` :
- `width: 100vw`, `max-width: 100vw`, `height: 100dvh`, `max-height: 100dvh`, `margin: 0`, `border-radius: 0` ;
- en-tête collant (projet, titre « Ticket », bouton Fermer de 44 px) ;
- pied collant, avec `padding-bottom: max(16px, env(safe-area-inset-bottom))` ;
- corps qui défile ;
- champs du rang « Projet, Échéance, Priorité » empilés (une colonne).

Le formulaire simplifié suit la même règle.

### 6.8 Erreurs au bon champ

- **Avant l'envoi** (`validerBrouillon`) :
  - titre vide (espaces retirés) ;
  - motif vide en « En attente » ;
  - heure sans date ;
  - picto invalide ;
  - étiquette trop longue ou trop nombreuse.
  
  Chaque erreur s'affiche sous son champ, et rien n'est envoyé.
- **Réponse du serveur** (`erreursDepuisServeur`) :
  - chaque entrée de `champs` est ramenée à un champ du formulaire par `CORRESPONDANCE_CHAMPS`, après retrait des index `[n]` ;

    | Champ du serveur | Champ du formulaire |
    |---|---|
    | `titre` | titre |
    | `description` | description |
    | `projet` | projet |
    | `statut` | colonne |
    | `assignes`, `groupe` | assigné à |
    | `priorite` | priorité |
    | `echeance`, `echeance.date` | échéance |
    | `echeance.heure` | heure |
    | `etiquettes` | étiquettes |
    | `attente`, `attente.motif` | motif |
    | `attente.relance_le` | relancer le |
    | `picto` | picto |
    | `nature` | nature |

  - le message du serveur s'affiche sous le champ, avec `aria-invalid="true"` et `aria-describedby`, et le focus va au premier champ en erreur ;
  - un champ inconnu, l'absence de `champs` ou les codes `unauthorized`, `conflict`, `limite_en_cours` et `not_found` : le message s'affiche **en tête de la fiche** (`role="alert"`), avec le titre de la table 4.8 de P1-c ;
  - la fiche reste ouverte, et la saisie est gardée.
- **Perte de connexion** (code 3) : « Connexion perdue : le ticket n'a pas été enregistré. », saisie gardée. Il n'y a pas de nouvel essai automatique (P1-c).

### 6.9 Conflit de version et ticket changé ailleurs

- **Pendant l'édition**, si l'état reçoit une version plus grande du ticket ouvert, un bandeau non bloquant s'affiche : « Ce ticket vient d'être modifié sur un autre écran. », avec le bouton **« Recharger »**.
- **Réponse `version_conflict`** à l'enregistrement : même bandeau, avec « Vos changements n'ont pas été enregistrés. » et « Recharger ».
- **« Recharger »** remplace le brouillon par l'état actuel du ticket (nouvelle version de référence), en gardant le texte de la description saisie dans un encart « Votre texte » à copier, s'il différait. Rien n'est renvoyé automatiquement.
- **Ticket archivé ou supprimé** pendant l'édition : « Ce ticket n'est plus sur le tableau. ». « Enregistrer » est désactivé ; seul « Fermer » reste.
- **Création :** pas de conflit possible.

### 6.10 Accessibilité

- Chaque champ a son `<label>`. Les groupes ont `role="radiogroup"` ou `role="group"` avec `aria-labelledby`. Les boutons bascules ont `aria-pressed`.
- La grille des pictos : `role="radiogroup"`, chaque bouton `role="radio"` avec un `aria-label` (« Jouets »…).
- Cibles d'au moins 44 px. Le focus va au titre à l'ouverture et revient à la carte à la fermeture.

---

## 7. Règles de suppression

**Principe : on ne supprime pas ce qui a un historique.** Un ticket fait ou archivé qui perdrait son assigné, son auteur ou son groupe serait un historique faux. Les étoiles de P3-b se calculeront aussi à partir des tickets faits par chaque enfant. P1-a refuse déjà de supprimer un projet référencé et propose de l'archiver. On étend la même règle.

| Objet | Refusé si | Toujours permis | Issue proposée dans le panneau |
|---|---|---|---|
| **Membre** | il apparaît dans **un ticket quelconque, archivé compris** (`assignes`, `pris_par` ou `cree_par`), ou dans une règle de récurrence (`qui.membres` ou `cree_par`) | membre sans aucune référence (erreur de saisie) ; il est alors retiré des groupes libres | message du serveur, plus : « Pour qu'il ne reçoive plus de tickets, retirez-le des tickets en cours. Son historique reste. » Question Q1 : archiver un membre. |
| **Groupe libre** | un ticket quelconque, archivé compris, a ce `groupe`, ou une règle a ce `modele.groupe` | groupe libre jamais utilisé | « Réassignez ses tickets, ou renommez le groupe. » |
| **Groupe par défaut** | toujours refusé (P1-a) | renommer | bouton « Supprimer » absent |
| **Projet** | référencé par un ticket (archivé compris) ou une règle (P1-a, inchangé) | projet jamais utilisé | « Archivez-le plutôt », avec le bouton d'archivage à côté |
| **Ticket** | jamais (parent seulement) | — | confirmation « Préférez Archiver » (6.4) |

- **Codes :** `conflict` (`ConflitReference`), avec les nombres de tickets (dont archivés) et de règles.
- **Côté panneau :** le bouton « Supprimer » reste affiché, mais une indication est calculée par `historiqueMembre` (« A un historique : ne peut pas être supprimé »). Le refus du serveur reste affiché dans la page s'il arrive quand même (course, ticket archivé que l'instantané ne contient pas).
- **CL19 de P1-b (son propre membre)** : inchangé, contrôlé en premier.

**Écart à P1-a :** P1-a nettoyait les références à la suppression d'un membre ou d'un groupe (`test_supprimer_membre_nettoie` et `test_supprimer_groupe_libre_nettoie` dans `tests/test_manager.py`, `test_pris_par_garde_et_nettoyages` dans `test_manager_p1b.py`, `test_version_perimee_apres_nettoyage` dans `test_concurrence.py`, `test_lot_d_une_suppression` dans `test_abonnement.py`). Ces tests sont **réécrits** :
- refus quand l'objet est référencé ;
- suppression et retrait des groupes libres quand il ne l'est pas ;
- `test_version_perimee_apres_nettoyage` garde son intention avec un autre nettoyage encore présent : la suppression d'une règle, qui détache ses tickets (`async_supprimer_recurrence`, inchangée) ;
- `test_membre_supprime_pendant_la_tablette` (CL27 de P1-b) utilise un enfant **sans** référence.

`test_id_de_membre_supprime_non_reattribue` reste valable. Le code de nettoyage est retiré, et non laissé mort.

---

## 8. L'écran Paramètres

### 8.1 Accès

- **Entrée :** une roue « Paramètres » dans l'en-tête (et dans le menu de l'en-tête compact sur téléphone). Elle est visible seulement si `peutAdministrer(moi)` : profil `parent` (`moi.administration`), jamais pour un écran.
- **Navigation :** état interne `_ecran = "parametres"`. Le bouton « ← Tableau » ramène au tableau. Il n'y a pas de route dans l'URL (R7).
- Si `moi` change et que l'acteur n'est plus parent (rôle changé, compte déclaré écran), l'écran Paramètres se ferme avec le message « Paramètres réservés aux parents. ».
- **Le serveur refuse de toute façon** : chaque commande appelle `verifier_administration` (P1-b) ; `utilisateurs` et `ecrans/modifier` aussi.
- **Disposition :** deux colonnes de cartes sur tablette (`repeat(auto-fit, minmax(min(100%, 520px), 1fr))`, comme la maquette), une seule sur téléphone.
- Sous le titre « Paramètres du Kanban » : « Réservé aux parents ». La maquette dit « (administrateurs Home Assistant) », ce qui est périmé depuis Q1.

### 8.2 Membres

- **Liste** : avatar (`kf-avatar`), prénom, badge du rôle, `person.*` en police à chasse fixe (ou « Pas de compte, utilise la tablette » pour un enfant sans lien), et « Modifier ». Le nombre de membres est affiché. Bouton « + Ajouter un membre ».
- **Formulaire** (dépliant sous la ligne, comme dans la maquette) :
  - **Prénom** (obligatoire, 200 caractères au plus).
  - **Rôle** : Parent ou Enfant (radio).
  - **Couleur** : 8 couleurs proposées, plus `<input type="color">` (`#rrggbb`, le format du modèle).
  - **Avatar** :
    - « Initiales » (choisi, `avatar: null`), avec l'aperçu sur la couleur ;
    - le bloc « Avatars kawaii · bientôt », désactivé (P3-b) ;
    - un avatar existant posé par l'API (URL ou `mdi:`) est affiché, gardé tel quel, et peut être remplacé par « Initiales ».
    - **Pas de photo** : il faudrait un stockage de fichiers, non prévu. Le modèle n'accepte que des URL `https://`, `/local/` et `/api/image/` (décision du brief).
  - **Personne Home Assistant** : une liste des `person.*` de `hass.states` (nom, puis entity_id), plus « Aucune ». Choisir une personne qui a un `user_id` propose ce compte dans le champ suivant s'il est liable (`compteProposePourPersonne`), sans l'imposer.
  - **Compte Home Assistant** :
    - liste issue de `utilisateurs`, plus « Aucun » ;
    - un compte écran, système, désactivé ou déjà lié à un autre membre est montré grisé, avec sa raison ;
    - **pour un rôle Enfant**, le champ est masqué, avec l'explication « Les enfants n'ont pas de compte : ils utilisent l'écran partagé ». Si un lien existe déjà, il est montré avec « Délier ». Le serveur accepte un enfant lié (CL6 de P1-b) ; le panneau ne le propose pas, conformément à la décision du 28/11.
  - **Garde-fous** (miroir de CL19 et M3 de P1-b) : sur **son propre** membre, le rôle Enfant, la déliaison, le changement de compte et « Supprimer » sont désactivés, avec la raison.
  - Boutons « Supprimer » (confirmation dans la page), « Annuler » et « Enregistrer ».
- **Commandes :** `membre/creer` et `membre/modifier` (différence seulement), `membre/supprimer`. Les erreurs vont au champ (`champs`).

### 8.3 Groupes

- **Liste** : nom, avatars des membres calculés, règle (« automatique : rôle Parent », « automatique : rôle Enfant », « automatique » pour Tout le monde, « choisis » pour un groupe libre).
- **Groupes par défaut** : seul le nom se modifie (le serveur refuse le reste, P1-a). Pas de bouton « Supprimer ».
- **Groupes libres** : « + Créer un groupe » (nom, membres par cases à cocher), modifier, supprimer avec confirmation. Un refus (section 7) s'affiche dans la page.
- **Commandes :** `groupe/creer`, `groupe/modifier`, `groupe/supprimer`.

### 8.4 Projets

- **Ligne de projet**, reprise de la maquette v18 :
  - pastille de couleur et icône ;
  - nom ;
  - nombre de tickets ouverts (« 6 ouverts ») ;
  - mention « archivé » ;
  - **« Tâches par défaut »**, un groupe radio Obligatoire / Coup de main, modifiable **directement sur la ligne** (`projet/modifier` avec `nature_par_defaut`) ;
  - « Modifier ».
- La maquette montre aussi l'entité `todo.kanban_<id>` : elle n'existe qu'en P2-a, elle n'est donc pas affichée.
- Sous la liste : « La nature par défaut préremplit chaque nouveau ticket du projet ; un parent peut la changer ticket par ticket. Seuls les coups de main rapportent des étoiles aux enfants. »
- **Formulaire du projet** :
  - nom ;
  - icône (`kf-recherche-icone`, obligatoire) ;
  - couleur (palette et `<input type="color">`) ;
  - tâches par défaut ;
  - « Archiver » ou « Désarchiver » (`archive`) ;
  - « Supprimer » (confirmation ; refus « Archivez-le plutôt » si référencé).
- « + Nouveau projet » : défaut `coup_de_main`, icône `mdi:folder`, une couleur de la palette.
- **Commandes :** `projet/creer`, `projet/modifier`, `projet/supprimer`.

### 8.5 Options

| Réglage | Contrôle | Commande | Effet côté serveur |
|---|---|---|---|
| **Écrans partagés** | liste de cases à cocher (comptes de `utilisateurs` : éligibles, plus ceux déjà déclarés, signalés s'ils ne sont plus conformes), avec la confirmation dans la page de 3.3, puis l'explication de la maquette (« Droits : ceux d'un enfant… ; Qui agit : l'enfant qui touche son avatar… »). Le rappel « Seuls les parents ont un compte… » de la maquette est repris. | `ecrans/modifier` | résolution de l'acteur (P1-b, cas 2) dès la commande suivante ; événement `ecrans` |
| **Les enfants créent des tickets directement** | interrupteur, avec l'aide « Désactivé par défaut : leurs ajouts arrivent dans Idées. » | `reglages/modifier {enfants_creent_directement}` | `verifier_creation` (P1-b) |
| **Tickets faits visibles pendant N jours** | interrupteur (`archiver_fait`) et nombre de 1 à 365 (`archiver_fait_apres_jours`), avec l'aide « Puis ils passent dans l'historique. » ; désactivé : « Les tickets faits restent visibles. » | `reglages/modifier` | validé, enregistré et publié ; masquage par le panneau (P1-c) ; archivage automatique en P2-b |
| **Limite d'en-cours des enfants** | interrupteur (`limite_en_cours_active`) et nombre de 1 à 20 (`limite_en_cours`), avec l'aide « Pour les enfants seulement. Un parent peut la dépasser. » | `reglages/modifier` | `verifier_limite_en_cours` (P1-b) |

- Un interrupteur envoie la commande **au changement**. Un nombre l'envoie à la validation (Entrée ou perte du focus), après un contrôle des bornes.
- En cas d'erreur, le message s'affiche sous le contrôle, et la valeur revient à celle du serveur.
- La valeur affichée vient **toujours** de l'état (événement `reglages`), jamais de la réponse.

**Pas de flux d'options HA en double pour ces réglages** : ils vivent dans le Store et n'ont qu'un seul point d'écriture, `reglages/modifier`. Le flux d'options ne garde que les écrans partagés, sur le même stockage que le panneau (3.3).

---

## 9. Critères d'acceptation

**Modèle et stockage**

- **CA1 : champs du modèle.**
  - `Ticket` a `picto` (facultatif) et `nature` (`obligatoire` ou `coup_de_main`). `Projet` a `nature_par_defaut`. `ModeleTicket` a `picto` et `nature` (facultatifs).
  - Lus et écrits par `from_dict` et `as_dict`.
  - Une valeur hors liste ou un picto invalide lève `ErreurValidation` avec le bon champ.
- **CA2 : validation du picto.**
  - Acceptés : chaque émoji de la grille (dont 🛏️ et 🍽️ avec U+FE0F), une suite ZWJ, un drapeau, un keycap, une teinte de peau et `mdi:nom`.
  - Refusés : chaîne vide, texte, deux émojis, espaces autour, ZWJ ou U+FE0F seul, `mdi:` vide ou en majuscules, HTML, plus de 32 points de code.
  - Le panneau applique la même règle.
- **CA3 : migration 1.2 → 1.3.**
  - Un fichier 1.2 est migré : École passe en `obligatoire`, les autres projets en `coup_de_main` ; chaque ticket reçoit `picto: null` et la nature de son projet (`obligatoire` si le projet est inconnu) ; chaque modèle de règle reçoit `picto: null` et `nature: null`.
  - L'étape est idempotente, et les autres données sont inchangées.
  - Un fichier 1.1 passe en 1.3 par les deux étapes.
  - Une mineure plus récente (1.4) est acceptée.
- **CA4 : premier démarrage.** Le fichier est écrit en 1.3, avec École en `obligatoire` et Quotidien, Maison et Vacances en `coup_de_main`.

**Règles serveur**

- **CA5 : nature à la création.** Un parent qui crée sans `nature` obtient la nature par défaut du projet ; avec `nature`, il obtient celle-ci. Changer la nature par défaut d'un projet ne modifie aucun ticket existant.
- **CA6 : nature d'un ticket créé par un enfant.**
  - Un enfant (lié, ou tablette avec `au_nom_de`) et un écran sans `au_nom_de` obtiennent `obligatoire`, même dans un projet en coup de main et même avec `enfants_creent_directement` activée.
  - Envoyer `nature` donne `unauthorized`.
- **CA7 : sortie de « Idées ».** Une idée validée (`ticket/valider`), déplacée hors de « Idées » par un parent ou modifiée hors de « Idées » sans `nature` prend la nature par défaut du projet final. Avec `nature`, elle prend celle-ci.
- **CA8 : aucune voie pour un enfant.**
  - `nature` ou `picto` dans `ticket/deplacer`, `ticket/prendre` ou `ticket/rendre` donne `invalid_format`.
  - `ticket/modifier`, `ticket/valider`, `projet/creer`, `projet/modifier` (dont `nature_par_defaut`) et `reglages/modifier` donnent `unauthorized` à un enfant lié, à la tablette avec ou sans `au_nom_de` et à un lecteur.
  - Aucun ticket ne change.
- **CA9 : picto et droits.**
  - Un enfant et un écran peuvent donner un `picto` à la création.
  - Seul un parent le change ensuite (`ticket/modifier`) ou l'efface (`null`).
  - Un picto invalide donne `invalid_format`, avec `champs: ["picto"]`.
- **CA10 : modification atomique.**
  - `ticket/modifier` accepte en une commande `titre`, `description`, `projet`, `priorite`, `echeance`, `etiquettes`, `picto`, `nature`, `assignes`, `groupe`, `statut` et `attente`.
  - Une seule version de plus, un seul événement.
  - Les invariants de statut, de `fait_le`, d'attente et de `pris_par` sont tenus.
  - Réservée aux parents.
- **CA11 : suppressions.**
  - Supprimer un membre référencé par un ticket (actif ou archivé : assigné, `pris_par` ou `cree_par`) ou une règle donne `conflict`, avec les nombres, et rien ne change.
  - Même chose pour un groupe libre référencé par un ticket ou une règle.
  - Le refus pour un projet est inchangé.
  - Un membre ou un groupe libre sans référence est supprimé ; un membre supprimé est retiré des groupes libres.
  - Non-parent : `unauthorized`.

**API**

- **CA12 : commandes.**
  - 24 commandes sous `kanban_familial/`.
  - Schémas fermés (clé en trop : `invalid_format`).
  - Bornes de `reglages/modifier` : `limite_en_cours` de 1 à 20 et `archiver_fait_apres_jours` de 1 à 365, sinon `invalid_format`.
- **CA13 : `utilisateurs`.**
  - Un parent (lié administrateur, lié non administrateur, ou admin non lié) reçoit la liste des comptes non système, avec `nom`, `admin`, `actif`, `ecran`, `membre_id`, `eligible_ecran` et `raisons`. Les écrans déclarés inexistants sont signalés.
  - Enfant, écran (avec ou sans `au_nom_de`), lecteur et utilisateur système : `unauthorized`.
- **CA14 : `ecrans/modifier`.**
  - Un parent, même non administrateur, déclare un compte éligible : `entry.options["ecrans_partages"]` est mis à jour sans rechargement, les abonnements continuent, et la commande suivante de ce compte a le profil `ecran`.
  - Un compte nouvellement ajouté administrateur, lié, système, désactivé ou inconnu : `invalid_format`, avec `champs: ["ecrans_partages"]`.
  - Un écran déjà déclaré devenu non conforme reste accepté. Le retrait fonctionne.
  - Non-parent : `unauthorized`.
- **CA15 : une seule source de vérité.**
  - Le flux d'options et `ecrans/modifier` écrivent la même clé, avec les mêmes règles (`ecrans.valider_ecrans`).
  - Chacun des deux publie un événement `changements` de collection `ecrans` (`id` et `objet` nuls) à tous les abonnés.
  - Le panneau relit alors `moi`.
  - L'écouteur de mise à jour est retiré au déchargement.
- **CA16 : champ fautif.**
  - Une erreur `invalid_format` venant du schéma ou d'`ErreurValidation` porte `error.champs` (chemins).
  - Les autres erreurs n'en portent pas.
  - Le code et le message sont inchangés.
- **CA17 : `person`.** `membre/creer` ou `membre/modifier` avec une entité `person.*` inexistante donne `invalid_format`, avec `champs: ["person"]`. Une entité existante est acceptée. `null` délie.

**Fiche ticket**

- **CA18 : création par un parent.**
  - « Nouveau ticket » et chaque « + » de colonne ouvrent la fiche, avec le statut et le projet préremplis.
  - Tous les champs de 6.3 sont saisissables, et « Répéter » est désactivé avec « bientôt ».
  - « Enregistrer » envoie `ticket/creer`, avec les champs renseignés seulement.
- **CA19 : édition par un parent.**
  - Un clic sur une carte ouvre la fiche remplie.
  - « Enregistrer » envoie `ticket/modifier`, avec la différence seulement et la `version` à l'ouverture. Rien de changé : aucune commande.
  - Le ticket renvoyé est appliqué.
- **CA20 : nature dans la fiche.**
  - En création, elle est préremplie avec la valeur du projet et recalculée au changement de projet tant que le parent n'y a pas touché. Elle n'est envoyée que si le parent y a touché.
  - Pour une idée, elle montre la valeur du projet (« appliquée à la validation »).
  - Pour un ticket existant, elle garde sa valeur.
- **CA21 : picto dans la fiche.**
  - La grille d'émojis (avec libellés), « Chercher une icône » (`ha-icon-picker` s'il est défini, sinon la recherche maison sur des mots-clés français, plus la saisie de `mdi:nom`) et « Aucun » (envoie `null`) fonctionnent.
  - Le picto choisi s'affiche à côté du titre.
- **CA22 : markdown.** L'aperçu de la description et l'aperçu en lecture rendent le sous-ensemble de 3.6. Un texte contenant du HTML ou un lien `javascript:` s'affiche comme du texte, sans élément créé.
- **CA23 : lecture pour les non-parents.**
  - Un enfant lié, la tablette avec un enfant choisi et un lecteur ouvrent l'aperçu, sans champ modifiable.
  - Ils voient le picto, la nature avec « choisie par un parent » et la description rendue.
  - Seules les actions permises figurent : changer le statut de ses tickets, « C'est moi ! », « Pas moi ». Le lecteur n'en a aucune.
- **CA24 : formulaire simplifié d'idée.**
  - Pour un enfant ou la tablette avec un enfant choisi : titre, projet et picto.
  - Option désactivée : `statut: "idee"`, sans `nature` ni autre champ, avec `au_nom_de` sur la tablette.
  - Option activée : le choix « Je m'en occupe » envoie `a_faire` et `assignes: [moi]`.
  - Pas de « + » pour un lecteur ni pour un écran sans enfant choisi.
- **CA25 : valider, écarter, archiver, supprimer.**
  - Réservés aux parents.
  - Écarter, archiver et supprimer demandent une confirmation dans la page ; `window.confirm` n'est jamais appelé.
  - « Valider » envoie la différence puis `ticket/valider` (avec `nature` si elle a été touchée).
- **CA26 : plein écran sur téléphone.** En disposition étroite, la fiche, le formulaire simplifié et l'aperçu occupent tout l'écran, avec un en-tête et un pied collants. Les boutons font au moins 44 px.
- **CA27 : erreurs au bon champ.**
  - La validation locale bloque l'envoi et place chaque message sous son champ.
  - Une erreur du serveur avec `champs` s'affiche sous le champ correspondant (`aria-invalid`, focus) ; sans `champs`, en tête de la fiche.
  - La saisie est gardée.
- **CA28 : conflit de version.**
  - `version_conflict`, ou une version plus récente reçue pendant l'édition, affiche le bandeau avec « Recharger ».
  - « Recharger » reprend l'état actuel, sans rien envoyer.
  - Un ticket disparu désactive « Enregistrer ».

**Carte**

- **CA29 : picto et étoile sur la carte.**
  - Le picto (émoji ou icône) précède le titre ; sans picto, l'icône du projet.
  - La petite étoile (`aria-label="Coup de main"`) apparaît **seulement** pour un coup de main confié à un enfant, ou à un groupe qui compte au moins un enfant. Elle est absente pour un coup de main confié à des parents seuls, pour une tâche obligatoire et pour un ticket sans assigné ni groupe.

**Paramètres**

- **CA30 : accès.**
  - La roue n'apparaît que pour un parent (lié ou admin non lié), jamais pour un enfant, un écran ou un lecteur.
  - Un acteur qui cesse d'être parent quitte l'écran.
  - Le serveur refuse chaque commande de gestion à un non-parent (P1-b CA10, plus CA13 et CA14).
- **CA31 : membres.**
  - Création, modification (prénom, rôle, couleur, avatar initiales, `person`, compte HA) et suppression avec confirmation.
  - Les garde-fous sur son propre membre sont désactivés dans le panneau.
  - Un refus pour historique s'affiche dans la page.
  - La personne choisie propose son compte.
  - Le choix kawaii est visible et désactivé (« bientôt »).
- **CA32 : groupes.** Les groupes par défaut ne se renomment que par leur nom, sans suppression. Les groupes libres se créent, se modifient et se suppriment, avec le refus de la section 7.
- **CA33 : projets.**
  - Création et modification (nom, icône, couleur, tâches par défaut), archivage, suppression (refus « Archivez-le plutôt » si référencé).
  - « Tâches par défaut » se change directement sur la ligne.
- **CA34 : options.**
  - Écrans partagés (avec confirmation), création directe par les enfants, visibilité des faits (interrupteur et jours) et limite d'en-cours (interrupteur et valeur) envoient leur commande.
  - Les valeurs affichées suivent les événements.
  - Une erreur de borne s'affiche au contrôle.
  - Chaque option est prise en compte côté serveur, comme l'indique la table 8.5.

**Livraison**

- **CA35 : non-régression et CI.**
  - Les tests de P1-a, P1-b et P1-c passent, adaptés seulement là où ce lot change le comportement (section 7, version du Store, nombre de commandes, version du manifeste `0.4.0`).
  - Les jobs `tests`, `hassfest` et `frontend` sont verts. Le bundle commité est identique à la construction Linux.
  - `test_donnees_neutres.py` est vert.
- **CA36 : démonstration et captures.** La page de démonstration ouvre chaque capture de la section 11 par une URL directe. Les captures sont commitées dans `frontend/captures/P1-d/`.

---

## 10. Plan technique et tests

### 10.1 Ordre de réalisation

| # | Étape | Fichiers |
|---|---|---|
| 1 | Constantes, `Nature`, `Collection.ECRANS`, version mineure 3 | `const.py`, `changements.py` |
| 2 | Modèle, `valider_picto` | `models.py` |
| 3 | Migration 1.3 ; adapter `test_storage.py` (lire `STORAGE_MINOR_VERSION`) | `storage.py` |
| 4 | Gestionnaire : natures, sortie d'idée, suppressions, `signaler_ecrans` ; réécrire les tests de nettoyage (section 7) | `manager.py` |
| 5 | Module `ecrans.py` ; `config_flow.py` l'utilise | `ecrans.py`, `config_flow.py` |
| 6 | Droits de création (picto, nature forcée) | `droits.py` |
| 7 | WebSocket : schémas, commandes étendues, `utilisateurs`, `ecrans/modifier`, `champs`, `person`, bornes ; docstring « 24 commandes » | `websocket.py` |
| 8 | Écouteur des options | `__init__.py` |
| 9 | Manifeste `0.4.0` ; `test_init.py` | `manifest.json` |
| 10 | Tests Python (10.2) ; `pytest`, `ruff check`, `ruff format --check` | `tests/` |
| 11 | Types, client, erreurs, états purs (`picto`, `markdown`, `fiche`, `etoile`, `parametres`) et leurs tests | `frontend/src/api`, `frontend/src/etat`, `frontend/src/donnees` |
| 12 | Carte (picto, étoile), aperçu enrichi, `kf-markdown` | composants |
| 13 | `kf-fiche`, `kf-selecteur-picto`, `kf-recherche-icone`, `kf-confirmation-inline`, boutons de création, plein écran | composants, panneau |
| 14 | `kf-parametres` et ses sections | composants, panneau |
| 15 | Démonstration : faux serveur (toutes les commandes, droits et natures), données (pictos, natures, `person.*`, comptes HA), paramètres d'URL | `frontend/demo/` |
| 16 | `npm run lint`, `typecheck`, `test`, `build` (deux fois : même SHA-256) ; bundle commité | `custom_components/kanban_familial/frontend/` |
| 17 | Captures ; READMEs | `frontend/captures/P1-d/`, `developpement/README.md`, `frontend/README.md` |
| 18 | Conception et brief commun (section 14) | `conception/conception.html`, `developpement/brief-commun.md` |

### 10.2 Tests Python

Fixtures existantes (`tests/conftest.py`, `common.py` : `kanban`, `utilisateurs`, `famille`, `ClientWS`). Ajouts :
- un état `person.parent_a` (`hass.states.async_set("person.parent_a", "home", {"user_id": …, "friendly_name": "Parent A"})`) ;
- un compte « Invité2 » non lié, non administrateur, pour les écrans.

| Fichier | Tests | CA |
|---|---|---|
| `test_models.py` | `valider_picto` paramétré (acceptés et refusés de CA2, plus la grille du panneau recopiée dans le test) ; ticket et projet aller-retour ; nature hors liste ; défauts de lecture | CA1, CA2 |
| `test_storage.py` | migration 1.2 → 1.3 (École, Maison, projet libre, ticket de chaque projet, ticket à projet inconnu, règle avec modèle) ; idempotence ; 1.1 → 1.3 ; premier démarrage 1.3 ; mineure 1.4 acceptée ; fichier 1.3 illisible (nature invalide) : non réécrit | CA3, CA4 |
| `test_manager_p1d.py` | nature à la création (avec et sans) ; nature par défaut changée sans effet sur l'existant ; sortie d'idée par modifier ou valider (avec et sans nature, avec changement de projet dans la même écriture) ; suppressions refusées (membre : assigné, `pris_par`, `cree_par`, archivé, règle ; groupe : ticket actif, archivé, règle) et permises ; retrait des groupes libres ; `signaler_ecrans` publie `ecrans` | CA5, CA7, CA11, CA15 |
| `test_websocket_p1d.py` | création par un enfant lié, par la tablette avec `au_nom_de` et par un écran seul (picto accepté, nature forcée, option désactivée puis activée, projet en coup de main) ; `nature` envoyée par un enfant : `unauthorized` ; `nature` ou `picto` dans `deplacer`, `prendre` et `rendre` : `invalid_format` ; `modifier` complet atomique (1 événement, version + 1, `pris_par` effacé, motif changé) ; `valider` avec `nature` ; projets avec `nature_par_defaut` (parent, puis refus pour enfant, écran et lecteur) ; bornes des réglages ; `champs` dans les erreurs (schéma, `ErreurValidation`) et pas ailleurs ; `person` inconnue ou connue ; suppressions par WebSocket (`conflict`) | CA6, CA8 à CA10, CA12, CA16, CA17 |
| `test_ecrans.py` | `utilisateurs` (profils permis et refusés, système exclu, inexistant signalé, champs) ; `ecrans/modifier` (parent non administrateur, compte éligible, puis profil `ecran` à la commande suivante **sans réabonnement**, entrée toujours `LOADED`) ; refus des comptes non conformes ; non conforme déjà déclaré gardé ; retrait ; événement `ecrans` reçu par un abonné, depuis la commande **et** depuis le flux d'options ; revérification après l'attente (le compte du parent est délié pendant `async_get_users`, simulé : `unauthorized`) ; `valider_ecrans` unitaire | CA13 à CA15 |
| `test_options_flow.py` | inchangé (non-régression du refactorage) | CA15 |
| `test_init.py` | manifeste `0.4.0` ; écouteur de mise à jour présent après le chargement, absent après le déchargement | CA15, CA35 |
| `test_websocket_api.py` | `test_22_commandes_enregistrees` devient `test_24_commandes_enregistrees` ; table `COMMANDES` complétée | CA12 |
| Tests réécrits (section 7) | nettoyages devenus refus | CA11 |

### 10.3 Tests frontend (Vitest, jsdom)

| Fichier | Tests | CA |
|---|---|---|
| `picto.test.ts` | règle de CA2 ; chaque émoji de `donnees/pictos.ts` est valide | CA2, CA21 |
| `markdown.test.ts` | chaque construction ; HTML et `javascript:` en texte ; `https:` seulement ; aucun élément `script`, `img` ni `iframe` dans le rendu | CA22 |
| `fiche-etat.test.ts` | `brouillonNouveau` ; `difference` ; `natureProposee` (touchée ou non, idée, ticket existant) ; `validerBrouillon` ; `erreursDepuisServeur` (correspondances, index retirés, inconnu au niveau global) | CA19, CA20, CA27 |
| `fiche-creation.test.ts` | « + » par colonne et global ; préremplissages ; message `ticket/creer` exact ; picto (grille, aucun, recherche maison, `ha-icon-picker` simulé par un élément défini dans le test, avec écouteur direct) ; étiquettes et suggestions ; motif obligatoire ; heure sans date ; « Répéter » désactivé | CA18, CA21 |
| `fiche-edition.test.ts` | ouverture par clic d'un parent ; différence et version ; rien changé, rien envoyé ; idée (nature du projet, Valider en deux commandes, échec de la seconde) ; confirmations dans la page (espion sur `window.confirm`) ; erreur serveur au champ et focus ; `version_conflict` et Recharger ; version reçue pendant l'édition ; ticket disparu | CA19, CA20, CA25, CA27, CA28 |
| `fiche-lecture.test.ts` | enfant lié, tablette avec enfant choisi, lecteur : aperçu sans champ, nature « choisie par un parent », actions filtrées | CA23 |
| `idee.test.ts` | formulaire simplifié ; option désactivée puis activée ; `au_nom_de` ; pas de « + » pour un lecteur ni pour un écran sans enfant ; délai d'inactivité : fermeture sans envoi | CA24 |
| `mobile.test.ts` (complété) | classe `plein-ecran` en disposition étroite ; « + » flottant | CA26 |
| `carte.test.ts` (complété) | picto émoji, mdi, ou icône du projet ; `afficheEtoile` : enfant assigné, groupe Enfants, groupe Tout le monde, parents seuls, groupe libre de parents, obligatoire, idée sans assigné | CA29 |
| `client.test.ts` (complété) | `appel` ; `champsErreur` (niveau haut et imbriqué) ; collection `ecrans` → relecture de `moi` ; résultats de gestion non appliqués | CA15, CA16 |
| `parametres.test.ts` | roue selon le profil ; sortie de l'écran si `moi` change ; membres (création, différence, garde-fous sur soi, refus affiché, personne → compte proposé, kawaii désactivé, enfant sans champ de compte) ; groupes ; projets (nature sur la ligne, archivage, refus) ; options (interrupteurs, bornes, erreur au contrôle, valeur venue de l'événement) ; écrans (confirmation puis `ecrans/modifier`, non conformes signalés, liste relue après l'événement `ecrans`) | CA30 à CA34 |
| `accessibilite.test.ts` (complété) | libellés, groupes radio, `aria-pressed`, `aria-invalid` | CA18, CA27 |

---

## 11. Page de démonstration et captures

**Faux serveur** (`demo/faux-serveur.ts`) :
- il ajoute `ticket/creer`, `ticket/modifier` (complet), `ticket/archiver`, `ticket/supprimer`, `ticket/valider` avec `nature`, `membre/*`, `groupe/*`, `projet/*`, `reglages/modifier`, `utilisateurs` et `ecrans/modifier` ;
- il reprend les règles de nature (enfant → `obligatoire`, sortie d'idée → valeur du projet) et les refus de suppression ;
- il réutilise `src/etat/droits.ts` et `src/etat/picto.ts`, et diffuse les changements par `BroadcastChannel` (P1-c).

**Données de démonstration** (`demo/donnees-demo.ts`) :
- des pictos sur une partie des tickets ;
- des natures : École en obligatoire, les autres en coup de main, dont un coup de main de Maison confié à Claire seule, sans étoile ;
- les états `person.claire` et `person.marc`, avec `user_id` ;
- trois comptes HA : Claire et Marc (liés), Tablette cuisine (écran) et Invités (non lié).

Les prénoms d'exemple restent dans `demo/` seulement.

**Paramètres d'URL ajoutés :**

| Paramètre | Valeurs |
|---|---|
| `ecran` | `parametres` |
| `fiche` | `nouveau`, ou l'id d'un ticket des données de démonstration |
| `statut` | statut prérempli de `fiche=nouveau` (`idee`, `a_faire`…) |
| `ouvrir` | en plus : `erreur-fiche` (le prochain enregistrement reçoit `invalid_format` avec `champs: ["attente.motif"]`), `conflit-fiche`, `confirmer-supprimer`, `confirmer-ecarter`, `icones` (recherche ouverte), `membre:<id>`, `projet:<id>`, `confirmer-ecran`, `refus-membre` |

**Captures** (`developpement/frontend/captures/P1-d/`, PNG), à joindre à la PR :

| # | Taille | Contenu | URL (après `http://localhost:5173/demo/`) |
|---|---|---|---|
| 1 | 1280 × 800 | tableau d'un parent : pictos et étoiles (et un coup de main d'adulte sans étoile) | `?profil=parent&vue=globale` |
| 2 | 1280 × 800 | fiche en création depuis « + » d'À faire, grille de pictos | `?profil=parent&fiche=nouveau&statut=a_faire` |
| 3 | 1280 × 800 | fiche en édition d'un ticket en attente (comme la maquette), avec la nature | `?profil=parent&fiche=<id en attente>` |
| 4 | 1280 × 800 | recherche d'icônes ouverte | `?profil=parent&fiche=nouveau&ouvrir=icones` |
| 5 | 1280 × 800 | erreur au bon champ (motif) | `?profil=parent&fiche=<id>&ouvrir=erreur-fiche` |
| 6 | 1280 × 800 | conflit de version, bandeau « Recharger » | `?profil=parent&fiche=<id>&ouvrir=conflit-fiche` |
| 7 | 1280 × 800 | confirmation dans la page : Supprimer | `?profil=parent&fiche=<id>&ouvrir=confirmer-supprimer` |
| 8 | 1280 × 800 | tablette, enfant choisi : fiche en lecture (nature « choisie par un parent ») | `?profil=ecran&enfant=lea&fiche=<id>` |
| 9 | 1280 × 800 | tablette, enfant choisi : « J'ai une idée » | `?profil=ecran&enfant=lea&fiche=nouveau&statut=idee` |
| 10 | 1280 × 800 | Paramètres (membres, écrans, groupes, projets avec « Tâches par défaut », options) | `?profil=parent&ecran=parametres` |
| 11 | 1280 × 800 | Paramètres : formulaire d'un membre (couleur, initiales, kawaii « bientôt », personne, compte) | `?profil=parent&ecran=parametres&ouvrir=membre:lea` |
| 12 | 1280 × 800 | Paramètres : formulaire d'un projet (icône, couleur, nature) | `?profil=parent&ecran=parametres&ouvrir=projet:vacances` |
| 13 | 1280 × 800 | Paramètres : suppression d'un membre refusée (historique) | `?profil=parent&ecran=parametres&ouvrir=refus-membre` |
| 14 | 1280 × 800 | Paramètres : confirmation d'un écran partagé | `?profil=parent&ecran=parametres&ouvrir=confirmer-ecran` |
| 15 | 1280 × 800 | Paramètres, thème sombre | `?profil=parent&ecran=parametres&theme=sombre` |
| 16 | 390 × 844 | téléphone : fiche en plein écran (création) | `?profil=parent&fiche=nouveau&narrow=1` |
| 17 | 390 × 844 | téléphone : Paramètres | `?profil=parent&ecran=parametres&narrow=1` |

Sans `<ha-icon>` dans la démonstration, les icônes s'affichent par leur nom en petit texte (repli de `kf-icone`). C'est accepté, comme en P1-c. Les émojis dépendent de la police du navigateur qui prend les captures.

---

## 12. Cas limites tranchés (du côté prudent)

| # | Cas | Décision |
|---|---|---|
| CL1 | Enfant qui envoie `nature` à la création | `unauthorized` ; aucun ticket créé |
| CL2 | Enfant qui ajoute `nature` ou `picto` à `deplacer`, `prendre` ou `rendre` | `invalid_format` (clé en trop) |
| CL3 | Ticket créé par un enfant (idée, ou direct avec l'option) dans un projet en coup de main | `obligatoire` : aucun parent ne l'a choisi. Il prend la valeur du projet quand un parent le valide ou le sort de « Idées » (Q2). |
| CL4 | Parent qui crée une idée en coup de main, puis la valide d'un clic sur la carte | la validation sans `nature` applique la valeur du projet (règle unique de sortie de « Idées »). Pour garder un choix, il valide depuis la fiche, qui envoie la nature touchée. De même, un ticket ramené dans « Idées » puis ressorti (sans `nature` dans la même écriture) reprend la nature du projet, même si un parent l'avait changée avant : c'est voulu, une seule règle de sortie de « Idées » (`manager.py`, `async_modifier_ticket`). |
| CL5 | Parent qui change le projet d'un ticket existant | la nature ne change pas (choix déjà fait) ; seule la fiche en création la recalcule |
| CL6 | Changement de la nature par défaut d'un projet | aucun ticket existant ne change |
| CL7 | Picto avec du texte, plusieurs émojis ou du HTML | `invalid_format` ; côté client, la grille n'en produit pas, et la saisie libre ne concerne que `mdi:` |
| CL8 | Émoji récent absent de la police de la tablette | affiché en carré vide : la grille se limite à des émojis d'Unicode 13 au plus (🪥 en fait partie). Voir R3. |
| CL9 | `ha-icon-picker` non défini, ou qui échoue | la recherche maison suffit ; aucune erreur visible |
| CL10 | Ticket modifié ailleurs pendant l'édition | bandeau ; l'enregistrement envoie la version d'ouverture, le serveur répond `version_conflict`, et la saisie est gardée |
| CL11 | Ticket archivé ou supprimé pendant l'édition | « Ce ticket n'est plus sur le tableau » ; « Enregistrer » désactivé |
| CL12 | Valider une idée dont la différence passe, mais dont `ticket/valider` échoue (droits ou conflit) | la différence reste enregistrée (c'était une édition permise) ; message, fiche ouverte |
| CL13 | Tablette : délai d'inactivité pendant la fiche simplifiée ou l'aperçu | fermeture sans envoi (P1-c, CL6) |
| CL14 | Projet archivé | absent des listes de la fiche en création ; montré, marqué « archivé », pour le ticket qui y est déjà (CL17 de P1-b) |
| CL15 | Membre avec un historique | suppression refusée (section 7) ; Q1 |
| CL16 | Groupe libre utilisé par un ticket archivé seulement | refusé aussi (cohérent avec les projets) ; on peut le renommer |
| CL17 | Non-parent qui ouvre les Paramètres (course : rôle changé) | le serveur refuse ; le panneau ferme l'écran |
| CL18 | Déclarer écran un compte administrateur, lié, système ou désactivé, depuis le panneau | `invalid_format` (même règle que le flux d'options) |
| CL19 | Écran déjà déclaré devenu administrateur ou lié | il reste déclaré et signalé « non conforme », et un parent le décoche. Le retirer en silence pourrait donner à la tablette les droits d'un parent (P1-b, M1). |
| CL20 | Le compte de la tablette perd son statut d'écran pendant qu'il est abonné | événement `ecrans`, relecture de `moi` : il passe en lecture seule sans rechargement |
| CL21 | Lier un membre enfant à un compte depuis le panneau | non proposé (les enfants n'ont pas de compte) ; un lien existant peut être retiré. Le serveur l'accepte toujours (CL6 de P1-b), pour les automatisations futures. |
| CL22 | `person.*` d'une autre personne que le compte choisi | accepté (simple suggestion) : aucune règle n'impose leur cohérence |
| CL23 | `hass.states` absent | champ texte `person.<nom>` |
| CL24 | Option « tickets faits visibles » désactivée | le panneau montre tous les faits (P1-c, CL12) ; rien n'est archivé avant P2-b |
| CL25 | Bornes des réglages hors limites (par l'API) | `invalid_format` ; les valeurs déjà stockées hors bornes (avant 1.3) restent lisibles : le modèle ne borne que le minimum |
| CL26 | Description avec un lien `http:` | texte brut (https seulement) |
| CL27 | Étiquette avec virgule | la virgule sépare ; impossible d'en saisir une |
| CL28 | Admin HA non lié dans la fiche | parent ; `cree_par` nul (« Créé le … ») |
| CL29 | Étoile sur un ticket de groupe déjà pris par un parent | le groupe compte un enfant : étoile (règle de 246f294, « confié à un groupe qui compte un enfant »). Le calcul des étoiles (P3-b) ne récompensera que l'enfant qui le finit. |

---

## 13. Risques

| # | Risque | Hypothèse et parade |
|---|---|---|
| R1 | `ha-icon-picker` absent, ou mal stylé dans le panneau | repli maison toujours présent ; **non vérifié** sur une vraie instance |
| R2 | `ticket/modifier` élargi : plus de surface | toujours réservée aux parents ; tests de refus pour chaque profil ; le relecteur vérifie qu'aucun chemin enfant n'y mène |
| R3 | Émojis mal rendus sur la tablette murale (police Android ancienne) | grille limitée à Unicode 13, icônes mdi en alternative ; vérifier sur l'appareil (carte l06) |
| R4 | Retour arrière en 0.3.0 : natures et pictos perdus, puis recalculés | acceptable (pas encore en service) ; documenté dans `developpement/README.md` |
| R5 | Le refus de supprimer un membre ou un groupe frustre (personne partie, groupe d'un été) | Q1 ; renommer un groupe ; retirer le membre des tickets en cours |
| R6 | Écouteur de mise à jour : un futur `OptionsFlowWithReload` lèverait une erreur | commentaire dans `config_flow.py` ; le flux reste un `OptionsFlow` simple (documentation, section 17) |
| R7 | Pas de route pour la fiche et les Paramètres : le bouton Retour d'Android quitte le panneau | accepté pour le MVP ; une route (`/kanban-familial/parametres`) pourra venir avec P3-c |
| R8 | Clavier du téléphone qui masque le pied de fiche | `100dvh`, pied collant ; **non vérifié** dans Companion |
| R9 | Taille du bundle (+ 30 à 40 Ko estimés, avec la fiche et les Paramètres) | aucun tracé d'icône embarqué ; à mesurer, sans seuil bloquant |
| R10 | Bundle construit sous Windows différent de celui de Linux | mêmes parades qu'en P1-c (LF, versions exactes) ; artefact de la CI en cas d'écart |
| R11 | Un identifiant minifié ou une donnée de liste tombe sur un prénom d'exemple | mots-clés des icônes relus ; test des données neutres en local avant d'envoyer |
| R12 | Les noms des comptes HA sont visibles par un parent non administrateur | seulement l'identifiant, le nom et les indicateurs, jamais le nom de connexion ; les personnes sont déjà visibles de tous par `hass.states` |
| R13 | Course entre `async_get_users` et l'écriture des écrans | revérification après l'attente, puis écriture sans attente (test) |
| R14 | Un parent valide d'un clic une idée dont il avait réglé la nature | CL4 ; la fiche affiche la valeur qui sera appliquée |
| R15 | Tickets créés directement par un enfant (option activée) avant 1.3 : la migration leur donne la nature de leur projet, donc parfois `coup_de_main`, alors qu'un tel ticket créé après 1.3 est `obligatoire` (Q2) | sans effet avant P3-b (aucune étoile) et sans données réelles (P4) ; **à reprendre dans l'analyse de P3-b** : ne compter que les passages en « Fait » postérieurs à 1.3, ou revoir ces tickets (`storage.py`, `_migrer_1_3`). |

**Non vérifié (demande une vraie instance de HA)** :
- `ha-icon-picker` et `<ha-icon>` dans le panneau ;
- `hass.states` et la liste des `person.*` vus par un parent non administrateur ;
- le plein écran, le clavier et les marges de sécurité dans Companion ;
- le rendu des émojis sur la tablette ;
- le passage de la tablette en écran, puis en lecteur, sans rechargement, sur une vraie connexion ;
- la fiche au doigt sur la tablette de 10 pouces.

---

## 14. Décisions de conception touchées par ce lot (à reporter dans la PR)

1. **Écrans partagés réglables dans les Paramètres du panneau par tout parent**, en plus du flux d'options : même stockage, mêmes règles.
   - `conception.html`, section 8 (« déclaré dans les options de l'intégration »), et table « Réglages » (`ecrans_partages`).
   - `brief-commun.md`, décisions du 28/11 (« un compte HA dédié… déclaré dans les options »).
   - Ajouter : « réglable aussi dans les Paramètres du panneau par un parent ».
2. **Nature d'un ticket créé par un enfant : `obligatoire` jusqu'à ce qu'un parent le valide** (Q2, adoptée comme repli). Ligne « nature » de la section 6 de la conception, et mention dans `brief-commun.md` (« Étoiles »).
3. **Suppression d'un membre ou d'un groupe refusée tant qu'il a un historique** (nouveau, section 7). Une ligne dans la section 6 (Données) de la conception.
4. **Bornes des réglages** (limite de 1 à 20, jours de 1 à 365) : table « Réglages » de la conception (facultatif, détail technique).

La maquette Parametres v18 dit encore « Réservé aux parents (administrateurs Home Assistant) ». Le panneau dit « Réservé aux parents » (Q1). La maquette n'est pas modifiée ici (lecture seule) ; l'écart est à signaler.

---

## 15. Questions pour l'utilisateur

L'orchestrateur avance avec les replis indiqués.

- **Q1 : archiver un membre plutôt que le supprimer ?** Un membre qui a déjà des tickets (même finis ou archivés) ne peut pas être supprimé sans fausser l'historique, puis les étoiles. Faut-il prévoir « archiver un membre » : il disparaîtrait des listes et des groupes, son compte serait délié, et son historique resterait ?
  *Repli :* la suppression est refusée tant que le membre a un historique. Il n'y a pas d'archivage de membre dans ce lot. Il pourra venir avec P3-b si le besoin apparaît.
- **Q2 : nature des tickets créés par un enfant.** Une idée d'enfant, ou un ticket créé directement par lui si vous activez l'option, ne choisit pas sa nature. Faut-il la mettre à « obligatoire » (pas d'étoile) jusqu'à ce qu'un parent la valide, plutôt que de prendre la valeur du projet ?
  *Repli :* oui, « obligatoire ». À la validation par un parent, le ticket prend la valeur du projet, que le parent peut changer. Ainsi, un enfant ne peut pas se créer lui-même des coups de main pour gagner des étoiles.
- **Q3 : écrans partagés réglés par tout parent.** Dans les Paramètres du panneau, tout parent, administrateur de HA ou non, pourra déclarer ou retirer un écran partagé. Les comptes administrateurs et ceux liés à un membre restent exclus, et une confirmation est demandée. Cela vous convient-il ?
  *Repli :* oui, comme le prévoit Q1 de P1-b (« tout parent gère les réglages »). Le flux d'options de HA reste disponible pour un administrateur, sur le même réglage.

Aucune autre question n'est bloquante : les autres choix sont des hypothèses de travail (sections 3, 7, 12 et 13).

---

## 16. Fin du MVP

Après ce lot, la phase P1 est terminée. L'orchestrateur passe d06, d07 et d14 en `fait` dans le suivi (brief P1-d) et le consigne dans le cockpit.

---

## 17. Sources

**Documentation officielle de Home Assistant**
- « The hass object » (`hass.states`, `hass.user`, `hass.callWS`, `hass.connection`) : https://contributors.home-assistant.io/frontend/reference/hass-object/ (redirigée depuis developers.home-assistant.io/docs/frontend/data/)
- « Options flow » (`entry.options`, `add_update_listener` avec `entry.async_on_unload`, interdiction de combiner un écouteur et `OptionsFlowWithReload`) : https://contributors.home-assistant.io/core/integrations/options-flow/ (redirigée depuis developers.home-assistant.io/docs/config_entries_options_flow_handler)
- « Extending the WebSocket API » : https://contributors.home-assistant.io/frontend/extending/websocket-api/ (citée par P1-b)
- « Creating custom panels » : https://contributors.home-assistant.io/frontend/custom-ui/panel/ (citée par P1-c)

**Code de HA 2026.11.3, lu dans le paquet installé** (`developpement/.venv/Lib/site-packages/homeassistant/`)
- `components/websocket_api/messages.py` : `error_message` (contenu `{code, message}`, plus les clés de traduction facultatives) ; `__init__.py` : `error_message` exporté
- `components/websocket_api/connection.py` : `send_message` (public), `send_error` (sans clé supplémentaire) ; `http.py` : `_send_message` accepte un dictionnaire
- `components/config/auth.py` : `config/auth/list` sous `@websocket_api.require_admin`
- `components/person/entity.py` : attribut `user_id` dans `_update_extra_state_attributes`
- `config_entries.py` : `add_update_listener` ; `async_update_entry` déclenche les écouteurs seulement si l'entrée change ; erreur si un écouteur coexiste avec `OptionsFlowWithReload`

**Frontend HA et bibliothèques**
- `ha-icon-picker` (propriétés, événement `value-changed` sans bulle, liste chargée par `import()`) : https://github.com/home-assistant/frontend/blob/dev/src/components/ha-icon-picker.ts
- home-assistant-js-websocket, `lib/connection.ts` (`info.reject(message.error)`) : https://github.com/home-assistant/home-assistant-js-websocket/blob/master/lib/connection.ts

**Projet**
- `developpement/brief-P1-d.md` (246f294), `brief-commun.md`, analyses P1-a, P1-b et P1-c ; maquettes v18 `FicheTicket` et `Parametres` (commit 1acf4d9) ; `conception/conception.html`, sections 6, 8 et 11.

---

## 18. Écarts constatés au développement

Relevés par le développeur le 29/11/2026. Aucun ne change une règle de droits.

| # | Écart | Raison |
|---|---|---|
| E1 | `ecrans.raisons_non_conforme(ident, utilisateur, lies)` prend aussi l'identifiant du compte (la signature de 5.5 n'avait que l'utilisateur). Le module ajoute `comptes_refuses`, `comptes_lies` et `nom_compte`, utilisés par le flux d'options. | Un compte inexistant n'a pas d'objet `User`, mais il faut son identifiant pour la raison `lie` et pour le message. |
| E2 | `utilisateurs` avec `au_nom_de` donne `invalid_format` (champ non autorisé, `champs: ["au_nom_de"]`) et non `unauthorized` comme le laissait entendre CA13. Sans `au_nom_de`, la tablette reçoit bien `unauthorized`. | 5.3 dit que c'est une lecture, sans `au_nom_de` : le schéma fermé refuse la clé avant les droits, comme pour `tableau`. Le refus reste un refus. |
| E3 | `utilisateurs` exclut les comptes système, **sauf** s'ils sont déclarés écrans : ils apparaissent alors avec la raison `systeme`. | Sinon un tel écran (impossible à déclarer aujourd'hui, mais possible par une ancienne version ou à la main) ne pourrait pas être retiré depuis le panneau. Côté prudent. |
| E4 | Les tests Python du modèle et de la migration sont dans `tests/test_models_p1d.py` et `tests/test_storage_p1d.py` (et non ajoutés à `test_models.py` et `test_storage.py`) ; les tests de la carte P1-d sont dans `frontend/test/carte-p1d.test.ts`. | Fichiers plus courts ; aucun test existant n'est retiré. `test_storage.py` est adapté à la version 1.3. |
| E5 | Les messages de refus de suppression nomment le groupe et le projet par leur **nom** (et non leur identifiant), comme la table 5.8. `test_websocket_api.py` cherche donc « Archivez-le plutôt » avec une majuscule. | Table 5.8. |
| E6 | Taille du bundle : 236 Ko (129 Ko après P1-c), soit + 107 Ko, au-delà de l'estimation de R9 (+ 30 à 40 Ko). | Styles de la fiche et des Paramètres, libellés, liste d'environ 180 icônes avec mots-clés, nouveaux composants. Aucune dépendance ajoutée ; R9 n'a pas de seuil bloquant. |
| E7 | Sans `<ha-icon>`, l'icône de projet devant le titre d'une carte n'affiche rien (la pastille reste à côté du nom du projet) ; un picto `mdi:` affiche son nom en petit texte. | Sur la page de démonstration, le nom de l'icône du projet sur chaque carte encombrait le tableau. Dans HA, `<ha-icon>` dessine l'icône. |
| E8 | Les tests de P1-c qui ouvraient l'aperçu par un clic de parent (`apercu.test.ts`, `accessibilite.test.ts`, deux tests de `deplacements.test.ts`) sont adaptés : un parent ouvre maintenant la fiche (3.1). L'aperçu d'un parent reste testé en l'ouvrant directement. | Comportement changé par ce lot (CA35). |
| E9 | Les tests qui supprimaient un membre ou un groupe référencé sont réécrits en refus (section 7), en plus de ceux listés : `test_id_de_membre_supprime_non_reattribue` simule des données d'avant P1-d (membre retiré directement) ; `test_chaque_ecriture_publie` et `test_contenu_des_publications` suppriment un membre et un groupe sans historique ; `test_version_augmente_a_chaque_changement` remplace les nettoyages par des modifications. `test_options_flow.py` attend en plus l'événement `ecrans`. | CA11, CA15. |
| E10 | La version du paquet npm du panneau passe aussi à 0.4.0 (`package.json`, `package-lock.json`). | Alignement avec le manifeste ; aucun effet sur le bundle. |
| E11 | Les captures de la section 11 ne sont pas prises par le développeur : les URL directes sont listées dans `frontend/README.md`. | Demande de l'orchestrateur (captures prises à part). |
| E12 | `conception/conception.html` est modifié (section 14) mais l'artefact n'est pas republié par le développeur. | La publication des artefacts revient à l'orchestrateur ; la source est commitée. |

### Relecture, tour 1 (29/11/2026)

Décisions du correcteur sur les constats du relecteur. Aucune ne change une règle de droits côté serveur.

| # | Constat | Décision |
|---|---|---|
| I1 | Le retrait d'un écran devenu non conforme disait « Il ne pourra plus que lire le tableau » | Texte selon le compte : membre lié → « Il retrouvera les droits de [prénom] » ; administrateur non lié → « … les droits d'un parent (administrateur Home Assistant) » ; sinon le texte d'origine. Bouton en style danger dans les deux premiers cas. Le membre lié l'emporte sur l'administrateur, comme dans le calcul des droits. |
| I2 | La conception et le brief commun présentaient des replis comme des décisions | Nature d'un ticket d'enfant (Q2), suppression refusée d'un membre ou d'un groupe avec historique (Q1) et écrans réglés par tout parent (Q3) marqués « repli, à confirmer : Qn de l'analyse P1-d ». Formulation de Q2 identique aux deux endroits (à l'apostrophe typographique près, propre à chaque fichier). |
| M1 | L'événement de notre propre `ticket/modifier` (publié avant le résultat) affichait « modifié sur un autre écran » | La fiche ignore une version reçue pendant un envoi ; le résultat recale l'origine et efface un bandeau « ailleurs ». Une version plus récente encore est vue à la fin de l'envoi. |
| M2 | Un changement de rôle pendant l'édition basculait la fiche en formulaire simplifié (doublon à l'enregistrement) | Le formulaire est figé à l'ouverture (`DemandeFiche.simplifie`). La racine ferme la fiche, sans rien envoyer et avec un message, dès qu'elle ne correspond plus aux droits : édition sans `peutEditer`, création dont le formulaire n'est plus celui que `peutCreer` donnerait. La création est traitée comme l'édition, pour la même raison. |
| M3 | Échap et le clic sur le fond perdaient la saisie | Avec des changements (brouillon différent de l'ouverture ou du dernier « Recharger », ou étiquette en cours de saisie), confirmation dans la page « Abandonner les changements ? » (danger). Le bouton ✕ et « Annuler » restent des fermetures explicites, sans confirmation. |
| M4 | Picto contrôlé même inchangé côté client ; règle du serveur plus large que celle du panneau | Client : le picto n'est contrôlé que s'il a changé. Serveur : la base d'un élément est la propriété `Extended_Pictographic` (table de `emoji.py`, Node 26, Unicode 17.0), la suite d'étiquettes doit finir par U+E007F ; les éléments reliés par ZWJ forment alors un seul graphème (règle GB11). « ■ » (U+25A0), 🄰, les ZWJ vers un caractère non pictographique et les étiquettes sans terminateur sont refusés des deux côtés. Cas communs dans `tests/cas_pictos.json`, lus par `test_models_p1d.py` et `picto.test.ts`. **Pas de tolérance au chargement** : P1-a et P1-b n'en prévoient pas pour un format invalide (un fichier illisible est refusé et laissé intact, seule exception CL25 pour les bornes), et le champ, nouveau en 1.3, n'a pu être écrit que par cette branche, qui n'est pas en service. Un navigateur dont le moteur Unicode est plus ancien peut refuser un émoji très récent que le serveur accepterait : le serveur reste juge, et un picto stocké n'est plus contrôlé par le panneau tant qu'on n'y touche pas. |
| M5 | `ecrans/modifier` envoyait une liste calculée sur des comptes peut-être périmés | Relecture de `utilisateurs` juste avant l'envoi, liste calculée sur la valeur fraîche ; rien n'est envoyé si le compte est déjà dans l'état demandé, ni si la relecture échoue. Le format de la commande ne change pas : un format par différence aurait demandé une nouvelle commande serveur et sa migration du flux d'options, pour une fenêtre de course déjà réduite à un aller-retour. |
| M6 | Nature d'un ticket ramené dans Idées puis ressorti | Documenté dans CL4 (comportement voulu). |
| M7 | Tickets créés directement par un enfant avant 1.3 | Risque R15, à reprendre en P3-b. |
| S1 | Caractères invisibles dans la regex du picto | Écrits en échappements (`\u200d`, `\ufe0f`, `\ufe0e`, `\u20e3`) ; la table de `emoji.py` est en hexadécimal. |
| S3 | « Le nom est obligatoire. » obtenu par `replace` | Libellé propre `textes.parametres.nomVide`, pour les projets et les groupes. |
| S4 | Émoji hors grille invisible dans le sélecteur | Case « actuel » cochée (`aria-label` « Picto actuel : … »). |

### Relecture, tour 2 (29/11/2026)

Second et dernier tour. Aucune décision ne change une règle de droits côté serveur.

| # | Constat | Décision |
|---|---|---|
| 1 | `README.md` : `emoji.py` absent de la table, ligne `droits.py` différente de Q2 | `emoji.py` ajouté (provenance, licence, consigne de régénération). Ligne `droits.py` reprise de la formulation de Q2 de la conception, marquée « repli, à confirmer : Q2 de l'analyse P1-d ». |
| 2 | Une fiche fermée pendant un envoi pouvait, à la réponse, fermer la fiche ouverte depuis ; la minuterie de succès du formulaire simplifié, posée après la réponse, n'était plus annulée | Deux gardes. La racine ne ferme que la fiche visée (`_fermerFiche(fiche)` ignore une demande qui n'est plus la fiche courante). `kf-fiche` n'appelle `surFermer` à la réponse que si elle est encore attachée, ne pose ni message ni minuterie de succès sinon, et annule sa minuterie au détachement. Tests : fiche A enregistrée lentement, fermée, fiche B ouverte, réponse de A → B reste ouverte (`fiche-edition.test.ts`) ; même cas pour une idée, sans minuterie restante (`idee.test.ts`). |
| 3 | Deux bandeaux d'erreur identiques quand la relecture des comptes échoue à la confirmation d'un écran | Un seul : le bandeau de section n'est pas répété quand la racine signale déjà l'échec de lecture des comptes (`erreurComptes`). Il reste affiché si la relecture échoue sans que la racine le signale (pas de client). Test dans `parametres.test.ts`. |
| 4 | Docstring de `emoji.py` inexacte | Le panneau tourne dans le navigateur ; Node ne sert qu'à générer la table. Provenance : Unicode Character Database, `emoji-data.txt` (propriété `Extended_Pictographic`), Unicode 17.0, © Unicode, Inc., licence Unicode v3. Régénération : vérifier qu'aucune plage n'est retirée (la table sert aussi au chargement), sinon prévoir une migration. Le projet ne tient pas de fichier de licences tiers côté Python (`LICENCES-TIERS.txt` ne couvre que le bundle) : la mention est dans la docstring. La décision M4 du tour 1 (« table de `emoji.py`, Node 26 ») se lit ainsi. |
| 5 | Commentaire de `droits.py` sans le statut de repli | « … forcée à obligatoire (repli Q2 de l'analyse P1-d, à confirmer) ». |
| S1 | Grille du panneau recopiée dans `test_models_p1d.py` | Source unique `frontend/src/donnees/pictos.ts` : `picto.test.ts` l'importe, `test_models_p1d.py` en extrait les émojis (un test vérifie qu'il en trouve 28). |
| S2 | La case « actuel » (picto d'origine hors grille) disparaissait après un autre choix | `kf-selecteur-picto` reçoit le picto d'origine (`origine`) : la case reste, décochée et cliquable, et ramène au picto d'origine (rien n'est alors envoyé). Test dans `fiche-edition.test.ts`. |
