# Analyse du lot P3-e : les modèles de tâches

Lot P3-e du Kanban familial, carte **d23** (modèles de tâches, ajout en un clic).
Analyse rédigée le 08/12/2026 sur la branche `p3e-modeles-taches`, tirée de `main` à jour (P1-a à P3-d fusionnés, intégration 1.1.0, stockage 1.8, API à 36 commandes, protocole 1).

**Version cible : 1.2.0.** C'est une fonction nouvelle avec une migration du stockage (1.8 → 1.9), donc une *minor* selon la règle SemVer du projet (`CHANGELOG.md`, `brief-commun.md`). **HA de référence : 2026.11.3**, Python 3.14, `pytest-homeassistant==2026.11.3` ; Node 26 et npm 11 pour le panneau.

**Sources lues :**
- `CLAUDE.md`, `README.md`, `developpement/README.md`, `CHANGELOG.md`, `developpement/brief-commun.md` (en entier, avec le résumé des échanges), `developpement/brief-P3-e.md` ;
- les analyses `P3-d.md` (forme, migration 1.8, concurrence), `P3-a.md` (`ModeleTicket`, règles), `P2-a.md` (entités, plateformes, contexte des entités), `P2-b.md` (actions, références, réponse d'action, événements, notifications), `P4.md` (versions, couverture, bout en bout) ;
- dans `conception/conception.html` : la section 10 (feuille de route, P3-e « en développement ») et la section 11 (note « Décidé le 08/12/2026 » et Q1 à Q3 de P3-e, **non tranchées** : les replis du brief s'appliquent) ;
- **les maquettes du lot**, arrivées sur la branche depuis `main` (commit c9d925d) et prioritaires sur la consigne « pas d'écran dédié » du brief (message de l'orchestrateur du 08/12/2026) :
  - `conception/maquettes/project/ModelesMobile.dc.html` : le bouton « Modèles », la feuille des modèles, le toucher, le message avec Annuler, « Choisir… », « Rien de créé » ;
  - `conception/maquettes/project/ParametresModeles.dc.html` : Paramètres › Modèles de tâches, la liste réordonnable, la fiche du modèle, « En clair », le bouton HA ;
  - pour le style : `FicheTicket.dc.html`, `Parametres.dc.html` ;
- le code : `models.py` (`ModeleTicket`, `Ticket`, `RegleRecurrence`), `const.py`, `storage.py`, `manager.py` (chargement, sérialisation, références, création et archivage de tickets, `_construire_carte`, suppression et archivage des membres, groupes et projets), `websocket.py` (décorateur `_commande`, instantané, abonnement filtré des étoiles, commandes `recurrence/*`), `droits.py`, `services.py`, `services.yaml`, `references.py`, `erreurs_actions.py`, `entites.py`, `todo.py`, `evenements.py`, `notifications.py` (`_candidats`), `changements.py`, `__init__.py`, `translations/fr.json` ; les tests `test_matrice_commandes.py`, `test_traductions.py`, la liste des tests existants ; le panneau `kf-entete.ts`, `kf-mobile.ts`, `kf-notifications.ts`, `kf-parametres.ts`, `etat/tableau.ts`, `api/types.ts`, `kanban-familial-panel.ts`, `frontend/demo/donnees-demo.ts` ; `e2e/tests/fumee.spec.ts` ; le plan de `docs/guide/guide-utilisateur.md` ;
- le venv de référence (HA 2026.11.3) : `components/button/entity.py`, `helpers/service.py`, `components/intent/__init__.py`, `components/homeassistant/exposed_entities.py`.

**Prénoms.** Le code de l'intégration, ses tests, le code et les tests du panneau et `frontend/*.md` gardent le jeu neutre (Parent A, Parent B, Enfant 1, Enfant 2 ; `parent_a`, `enfant_1`…) : `tests/test_donnees_neutres.py` refuse Claire, Marc, Léa, Tom et Inès ailleurs que dans `frontend/demo/`, `e2e/`, `docs/guide/` et les captures. Dans ce document, les exemples d'écran reprennent le brief (Léa, Tom, Inès).

---

## 1. Contexte

L'utilisateur a demandé le 08/12/2026 : « Des templates de tâches, des tâches avec des informations renseignées par défaut, qu'on pourrait ajouter à la volée quand on en a envie. Par exemple, ranger et plier le linge : c'est au moment où nous avons plié le linge que l'enfant doit ranger le sien. Je voudrais pouvoir l'ajouter en un clic. » Ce n'est pas une tâche récurrente : un parent décide du moment. Aujourd'hui, il faut ouvrir la fiche, tout ressaisir et créer un ticket par enfant.

| Décision qui s'applique | Source |
|---|---|
| Un modèle est un ticket prérempli, rangé dans les Paramètres ; il ne crée rien tout seul | brief P3-e ; conception, section 11 (08/12/2026) |
| Le contenu réutilise `ModeleTicket` (titre, projet, description, priorité, étiquettes, groupe, heure, picto, nature) | brief P3-e |
| En plus : `nom`, `pour` (`chacun`, `ensemble`, `groupe`), `membres`, `echeance` (`aucune`, `aujourd_hui`, `demain`, `dans_n_jours` avec `n`), `ordre`, `archive` | brief P3-e |
| Le ticket créé : À faire, aucun lien vivant, seulement `modele_id`, `cree_par` = le parent qui déclenche ; règles d'un ticket normal (notifications, limite, étoiles, entités, `_created` avec `modele_id`) | brief P3-e |
| Seuls les parents gèrent et déclenchent ; un enfant, l'écran partagé et la carte murale ne voient pas les modèles | brief P3-e (Droits) ; brief commun (Droits) |
| L'interface suit les maquettes `ModelesMobile` et `ParametresModeles` : boutons « Modèles » et « Nouveau ticket » côte à côte, feuille « Ajouter depuis un modèle », « Choisir… » dans la feuille, message sombre avec Annuler, page Paramètres › Modèles de tâches (liste à poignées, fiche du modèle en dessous, « En clair », « Dans Home Assistant ») | maquettes du lot (c9d925d) ; message de l'orchestrateur du 08/12/2026, qui les fait primer sur le brief |
| Replis Q1 (doublon sauté), Q2 (pas d'enfant), Q3 (pas de bouton sur la carte murale) | brief P3-e ; conception, section 11 (à confirmer) |
| Une action sans utilisateur agit en système, avec les droits d'un parent (`cree_par_systeme`) | brief commun (Droits, confirmé le 30/11/2026) ; `services.py` |
| Le Supervisor ne fait que lire ; un compte non lié non administrateur est lecteur ; un administrateur HA non lié est un parent ; un compte lié à un membre archivé est lecteur | brief commun (Droits) ; `droits.py` |
| Une mineure du Store n'ajoute que des champs facultatifs avec défaut, étape idempotente, jamais une valeur à une énumération existante | `storage.py` (contrat de P1-a) |
| Les `entity_id` sont posés à la création (slug du nom), le `unique_id` vient de l'identifiant | `developpement/README.md` (P2-a) |
| Version **1.2.0** (manifeste, vitrine, `package.json`, `CHANGELOG.md` daté du 08/12/2026) | brief P3-e ; message de l'orchestrateur |
| Couverture : Python 97 % (lignes et branches) ; panneau 94 % lignes, 86 % branches, 91 % fonctions et instructions | brief commun (P4) |

---

## 2. Périmètre

### 2.1 Dans le lot

1. **Modèle et Store 1.9** : la classe `ModeleTache` (qui contient un `ModeleTicket`), son échéance relative, `Ticket.modele_id`, la collection `modeles`, la migration 1.8 → 1.9 (section 4).
2. **Gestionnaire** : créer, modifier, ordonner, archiver, supprimer un modèle ; le déclencher (« appliquer ») avec le doublon Q1 dans la même écriture ; annuler une application ; les références des modèles dans la suppression des membres, groupes et projets (section 3).
3. **Module pur `modeles.py`** : calcul de l'échéance, des membres visés, des sautés, du message en clair.
4. **API WebSocket** : 7 commandes `modele/*`, la clé `modeles` de l'instantané et la collection `modele` des événements, **réservées aux parents** ; 43 commandes, protocole 1 (section 3.6).
5. **Home Assistant** : la plateforme `button` (`button.kanban_modele_<slug>` par modèle actif), l'action `kanban_familial.appliquer_modele` avec réponse, `modele_id` dans `kanban_familial_ticket_created` (sections 3.7 et 3.8).
6. **Panneau** : le bouton « Modèles » et son menu, la création en un toucher avec « Annuler », « Choisir… », Paramètres › Modèles de tâches, « Enregistrer comme modèle » dans la fiche, la démonstration et les captures (section 3.10).
7. **Version 1.2.0** et documentation : `CHANGELOG.md`, guides FR et EN, `developpement/README.md`, `frontend/README.md` ; bout en bout complété (section 3.11).
8. **Tests** Python et panneau, couverture au-dessus des seuils, bundle reconstruit et identique sous Linux.

### 2.2 Hors lot

| Élément | Où |
|---|---|
| Déclenchement d'un modèle par un enfant ou depuis la tablette | Q2 et Q3 (replis), à confirmer par l'utilisateur |
| Bouton « Modèles » dans la carte murale, même pour un parent | Q3 (repli) ; un bouton de tableau de bord le remplace |
| Un modèle qui vise « chacun des membres d'un groupe », recalculé au déclenchement | non demandé ; refusé dans ce lot (3.3.3), piste pour plus tard |
| Lien vivant entre un ticket et son modèle (mise à jour des tickets quand le modèle change) | exclu par le brief |
| Afficher « créé depuis le modèle … » dans l'historique de la fiche | non demandé ; piste pour plus tard |
| Confirmation des replis Q1 à Q3 (P3-e) | l'utilisateur, après la PR |
| Fusion, tag `v1.2.0`, release | session de pilotage (brief P3-e, « Après la PR ») |
| Mise à jour du Kanban de suivi, du cockpit et de `CLAUDE.md` | orchestrateur et pilotage |

---

## 3. Choix argumentés

### 3.1 La forme des données

**Nouvelle classe `ModeleTache`** (`models.py`), dataclass gelée comme les autres. Le contenu du ticket est **un `ModeleTicket`**, réutilisé tel quel (brief : « Réutilise-le, ne le recopie pas »). La clé JSON est `contenu`, pas `modele` : « le modèle du modèle » serait illisible.

| Champ | Type, défaut | Rôle |
|---|---|---|
| `id` | identifiant (`uuid4().hex`, comme les règles) | stable quand on renomme ; base du `unique_id` du bouton |
| `nom` | texte de 1 à 60 caractères ; à la création, vide ou absent → `contenu.titre` | ce qu'affichent le menu et le bouton ; le panneau le garde égal au titre (champ unique « Titre du ticket (et nom du bouton) » de la maquette, 3.10.5), l'API et l'action le lisent tel quel |
| `contenu` | `ModeleTicket` | titre, projet, description, priorité, étiquettes, groupe, heure, picto, nature (None : celle du projet au déclenchement) |
| `pour` | `"chacun"` \| `"ensemble"` \| `"groupe"` | à qui il s'adresse |
| `membres` | tuple d'identifiants, `()` | les membres choisis (`chacun`, `ensemble`) |
| `echeance` | `EcheanceModele(type, jours)` ; défaut `{type: "aucune", jours: null}` | échéance relative, calculée au déclenchement |
| `ordre` | nombre ; à la création, fin de liste | ordre du menu et des Paramètres |
| `archive` | booléen, `false` | un modèle archivé n'a ni bouton ni place dans le menu |
| `version` | entier ≥ 1 | concurrence, comme les règles (géré par le gestionnaire) |
| `cree_par`, `cree_le`, `maj_le` | comme les règles | historique |

**`EcheanceModele`** (sur le modèle de `FinRecurrence`) : `type` dans `aucune`, `aujourd_hui`, `demain`, `dans_n_jours` ; `jours` de 1 à 365, obligatoire pour `dans_n_jours` et remis à `null` pour les autres types à la lecture (comme `FinRecurrence.lire`).

**`Ticket.modele_id`** : identifiant facultatif, `null` par défaut. Géré par l'intégration seulement : absent de `_CHAMPS_TICKET`, de `_CHAMPS_CREATION_TICKET`, des schémas WebSocket, des actions et de `todo`. Les écritures de ticket le recopient tel quel (`{**actuel.as_dict(), …}`).

**Constantes** (`const.py`) : `class PourModele(StrEnum)` (`CHACUN`, `ENSEMBLE`, `GROUPE`), `class TypeEcheanceModele(StrEnum)` (`AUCUNE`, `AUJOURD_HUI`, `DEMAIN`, `DANS_N_JOURS`), `MODELE_NOM_MAX = 60`, `MODELE_MEMBRES_MAX = 20` (comme la rotation), `MODELE_JOURS_MAX = 365`, `MODELE_ANNULER_MAX = 50`. Ce sont des **champs nouveaux** : le contrat du Store (« jamais une valeur ajoutée à une énumération existante ») est respecté.

**Règles croisées** (`ModeleTache.valider`) :

| Cas | Règle | Message (champ) |
|---|---|---|
| `chacun`, `ensemble` | 1 à 20 membres, sans doublon ; `contenu.groupe` nul | « choisissez au moins un membre » (`membres`) ; « un groupe ne va qu'avec « pour un groupe » » (`contenu.groupe`) |
| `groupe` | `contenu.groupe` obligatoire ; `membres` vide | « choisissez le groupe » (`contenu.groupe`) ; « pour un groupe, pas de membres » (`membres`) |
| `dans_n_jours` | `jours` de 1 à 365 | (`echeance.jours`) |
| `contenu.heure` | seulement avec une échéance (pas `aucune`) | « une heure demande une échéance » (`contenu.heure`) |
| `nom` | 1 à 60 caractères | (`nom`) |

Le chargement n'appelle que `from_dict` (comme partout) : un fichier modifié à la main reste lisible, et le contrôle se refait au déclenchement (3.4.6).

### 3.2 La migration 1.8 → 1.9 : nécessaire

**Décision : une étape `_migrer_1_9`, et `STORAGE_MINOR_VERSION = 9`.**

```python
def _migrer_1_9(donnees):
    """1.8 -> 1.9 (idempotente) : modèles de tâches (lot P3-e)."""
    donnees.setdefault("modeles", {})          # collection vide (dict par id)
    tickets (dict) : pour chaque ticket (dict) : setdefault("modele_id", None)
```

Une lecture par défaut suffirait pour les données (`_charger` traite une collection absente comme vide et marque l'état modifié ; `Ticket.from_dict` lirait `modele_id` absent comme `null`). L'étape reste nécessaire, pour les mêmes raisons qu'en P3-d (analyse P3-d, 3.2) :
- **c'est le contrat du projet** (`storage.py`, en tête) : tout changement de format est une mineure avec son étape idempotente ;
- **le fichier dit ce qu'il contient** : un fichier 1.9 a toujours `modeles` et `modele_id`, et une 1.1.0 sait, par la mineure, qu'elle relit un fichier plus récent ;
- **la version 1.2.0 est une *minor*** (fonction et migration), cohérente avec la règle SemVer.

Une collection qui n'est pas un objet (fichier modifié à la main) est laissée telle quelle : le chargement la refusera sans réécrire le fichier (même règle que `mouvements_etoiles` en 1.7).

**Retour arrière en 1.1.0** (stockage 1.8). HA charge la mineure plus récente sans erreur puis la réécrit en 1.8 (`helpers/storage.py`, vérifié en P3-d). `_charger` de la 1.1.0 ignore la clé `modeles` et `Ticket.from_dict` ignore `modele_id` : **les modèles et l'origine des tickets sont perdus** à la prochaine écriture. Au retour en 1.2.0, l'étape 1.9 remet une collection vide : il faut recréer les modèles. Les entrées `button` restent au registre sous 1.1.0 (« indisponibles ») ; au retour en 1.2.0, le nettoyage au démarrage (`PlateformeKanban.demarrer`) les retire. Écrit dans « À savoir avant de mettre à jour » (risque R5).

### 3.3 Qui reçoit un ticket : `chacun`, `ensemble`, `groupe`

#### 3.3.1 Les membres visés

Au déclenchement, avec les membres de cet instant :
- `chacun` et `ensemble` : les membres du modèle (ou ceux de « Choisir… » ou de l'action, 3.4.4), **dans leur ordre**, sans doublon, **sans les membres archivés** (brief). Un identifiant inconnu (fichier modifié à la main) est ignoré avec un avertissement au journal ;
- `groupe` : le groupe de `contenu.groupe`.

#### 3.3.2 Les tickets créés

| `pour` | Tickets | `assignes` | `groupe` |
|---|---|---|---|
| `chacun` | un par membre visé et non sauté (Q1), dans l'ordre des membres | ce seul membre | nul |
| `ensemble` | un seul, si au moins un membre visé n'est pas sauté | les membres non sautés | nul |
| `groupe` | un seul, sauf si le groupe a déjà le sien (Q1) | aucun | `contenu.groupe` (le premier qui le prend, comme les tickets de groupe actuels) |

#### 3.3.3 Les cas limites

| Cas | Décision |
|---|---|
| `chacun` ou `ensemble` avec un groupe dans le contenu | **refusé à l'écriture du modèle** (3.1). Un ticket qui a des assignés et un groupe ressemble à un ticket « pris » ; la règle est celle des tâches récurrentes (`RegleRecurrence.valider`). « Chacun des membres du groupe Enfants » n'est pas dans ce lot : on choisit les enfants un par un |
| `groupe` sans groupe | refusé à l'écriture ; au déclenchement (fichier modifié), refus `conflict` « Ce modèle n'est pas valide : … » |
| Aucun membre actif (tous archivés) | refus `conflict` : « Aucun membre actif dans ce modèle : modifiez-le. » Rien n'est créé |
| Un seul membre actif sur trois | un ticket pour lui (`chacun`) ou un ticket à lui seul (`ensemble`) |
| Groupe du modèle archivé | refus `conflict` : « Le groupe Enfants est archivé : modifiez le modèle. » |
| Groupe sans membre actif | le ticket de groupe est créé quand même, comme un ticket de groupe créé à la main (`create_ticket`) |
| Projet du modèle archivé | refus `conflict` : « Le projet Vacances est archivé : modifiez le modèle. » |
| Modèle archivé (déclenché par l'action ou par un ancien onglet) | refus `conflict` : « Ce modèle est archivé. » |
| Modèle supprimé | `not_found` (WebSocket), erreur « introuvable » (action) |
| Membre archivé explicitement donné à « Choisir… » ou à l'action | refusé (`invalid_format`, champ `membres`), comme toute référence **nouvelle** à un archivé (P2-a) : l'utilisateur l'a demandé, on ne l'ignore pas en silence |

**Archiver un membre, un groupe ou un projet qu'utilise un modèle reste permis** : le modèle ignore le membre archivé (brief), et le refus au déclenchement dit quoi faire pour un groupe ou un projet. Les Paramètres le signalent sur la ligne du modèle (3.10.5). Contrairement aux règles de récurrence, rien ne se crée en silence : un blocage de l'archivage n'apporterait rien.

**Supprimer un membre, un groupe ou un projet cité par un modèle (archivé compris) est refusé**, comme pour les règles : `_references_membre` compte les modèles (membre de `membres` ou `cree_par`), `async_supprimer_groupe` et `async_supprimer_projet` aussi. Message : « … et 1 modèle de tâche. Archivez-le plutôt. » (`_references_en_clair` reçoit un compteur de plus). `_ids_membres_pris` ajoute les `cree_par` des modèles.

### 3.4 Le déclenchement : `async_appliquer_modele`

#### 3.4.1 L'échéance (repli : heure locale de HA)

`modeles.echeance_de(echeance, heure, aujourd_hui)` (module pur), avec `aujourd_hui` = **date locale de HA au déclenchement** (`dt_util.as_local(self._maintenant()).date()`, jamais `date.today()` ni la date UTC) :

| Type | Date |
|---|---|
| `aucune` | pas d'échéance (l'heure est interdite par la validation) |
| `aujourd_hui` | aujourd'hui |
| `demain` | aujourd'hui + 1 jour |
| `dans_n_jours` | aujourd'hui + `jours` jours (calendaires) |

L'heure est `contenu.heure` si elle est donnée. Une échéance d'aujourd'hui à une heure déjà passée est permise (le ticket est tout de suite en retard pour les capteurs, comme un ticket créé à la main).

#### 3.4.2 Le doublon (repli Q1)

Un ticket est **ouvert** s'il n'est ni Fait ni archivé (Idées, À faire, En cours, En attente). Pour le modèle `m` :
- `chacun` et `ensemble` : un membre visé est **sauté** s'il est dans les `assignes` d'un ticket ouvert dont `modele_id == m.id` ;
- `groupe` : le groupe est sauté s'il existe un ticket ouvert dont `modele_id == m.id` et `groupe == contenu.groupe`, pris ou non.

Un ticket Fait, un ticket archivé et un ticket d'un autre modèle ne bloquent pas. Si tout est sauté, rien n'est créé : ce n'est **pas une erreur** (réponse avec zéro ticket et le message). Un modèle supprimé puis recréé a un nouvel identifiant : ses anciens tickets ne bloquent plus.

#### 3.4.3 L'écriture, unique

```python
async def async_appliquer_modele(
    self,
    modele_id: str,
    *,
    membres: Sequence[str] | None = None,        # « Choisir… » ou action
    echeance: Mapping[str, Any] | None = None,   # {type, jours}
    cree_par: str | None = None,
    systeme: bool = False,
    origine: Origine | None = None,
) -> ResultatApplication:
```

Tout se fait **dans le même tour de boucle, sans `await` avant `_publier`** (invariant de concurrence de P1-b) : lire le modèle, contrôler (archivé, valide, projet et groupe actifs, membres actifs), calculer les membres visés, les sautés (Q1, sur l'état en mémoire de cet instant), construire chaque ticket, valider chacun (`_verifier_ticket`, `_verifier_projet_actif`, `_verifier_references_actives`), les insérer, publier **une** fois (un changement `ticket CREE` par ticket), puis sauvegarder. Une erreur avant l'insertion laisse l'état intact. **Ne pas passer par `async_creer_ticket`** (une écriture et une publication par ticket, avec une attente entre deux).

Chaque ticket, construit comme une carte générée (`_construire_carte`), mais depuis le modèle :

| Champ | Valeur |
|---|---|
| `titre`, `description`, `projet`, `priorite`, `etiquettes`, `picto` | ceux de `contenu` au déclenchement |
| `nature` | `contenu.nature`, sinon la nature par défaut du projet **au déclenchement** |
| `statut` | À faire |
| `ordre` | fin de colonne À faire, en croissant dans l'ordre des membres |
| `echeance` | 3.4.1 |
| `assignes`, `groupe` | 3.3.2 |
| `cree_par` | le membre du parent qui déclenche ; nul pour un administrateur non lié et pour le système |
| `cree_par_systeme` | vrai pour une action ou un bouton sans utilisateur (automatisation, étiquette NFC, Assist sur un satellite), comme `create_ticket` |
| `modele_id` | `m.id` |
| `recurrence_id`, `occurrence`, `annonce_differee` | nuls, faux |

Le modèle ne change pas (ni version, ni date de dernier usage) : appliquer ne publie aucun changement `modele`.

**Résultat** (`ResultatApplication`, dataclass) : `tickets` (créés), `membres_sautes` (identifiants), `tickets_existants` (identifiants des tickets ouverts qui ont causé un saut), `message` (texte en clair, 3.4.5).

#### 3.4.4 Remplacer les membres ou l'échéance

- `membres` (1 à 20, références actives) remplace ceux du modèle, pour `chacun` et `ensemble`. Avec `pour: groupe`, il est refusé (`invalid_format`, champ `membres` : « Ce modèle est pour un groupe : on ne choisit pas les membres. »).
- `echeance` (`{type, jours}`) remplace celle du modèle ; l'heure reste celle du modèle, et `aucune` l'ignore.
- Le modèle n'est pas modifié.

#### 3.4.5 Le message en clair (serveur)

`modeles.message_application(resultat, nom, prenoms, groupe)` (module pur), en français comme les autres messages de l'intégration. Il sert au panneau (affiché tel quel) et à la réponse de l'action (pour une notification ou une annonce). Prénoms joints par « , » et « et ». La forme suit la maquette `ModelesMobile` (« « Ranger son linge » créé pour Léa et Inès. », « Rien de créé : Léa a déjà le sien. ») ; au pluriel, « ont déjà le leur ».

| Cas | Message |
|---|---|
| `chacun`, tous créés | « « Ranger son linge » créé pour Léa et Tom. » |
| `chacun`, un sauté | « « Ranger son linge » créé pour Léa. Tom a déjà le sien. » |
| `chacun`, plusieurs sautés | « « Ranger son linge » créé pour Léa. Tom et Inès ont déjà le leur. » |
| `chacun`, tous sautés | « Rien de créé : Léa et Tom ont déjà le leur. » (« Rien de créé : Léa a déjà le sien. » pour une seule) |
| `ensemble`, créé | « « Ranger les courses » créé pour Léa et Tom, ensemble. » (« … créé pour Léa. » pour un seul) ; avec un sauté : « « Ranger les courses » créé pour Tom. Léa l'a déjà. » |
| `ensemble`, tous sautés | « Rien de créé : Léa et Tom l'ont déjà. » |
| `groupe`, créé | « « Mettre la table » créé pour le groupe Enfants. » |
| `groupe`, sauté | « Rien de créé : le groupe Enfants l'a déjà. » |

#### 3.4.6 Les règles d'un ticket normal

Rien de nouveau à coder : la publication passe par les écouteurs existants.
- **Notifications** : `_candidats` traite chaque `CREE` ; un parent assigné (ou membre du groupe sans responsable) reçoit « … vous confie … » ou « Tâche à prendre », **jamais l'auteur** (`origine`). Aucune notification d'idée (statut À faire).
- **Limite d'en-cours** : sans effet (À faire).
- **Étoiles** : un coup de main fini par un enfant rapporte son étoile (P3-b), une par ticket et par enfant : `chacun` donne une étoile à chacun.
- **Entités** : listes `todo` du projet (`needs_action`), capteurs `a_faire` et `en_retard`, calendrier si une échéance existe.
- **Événement** `kanban_familial_ticket_created`, un par ticket, avec **`modele_id`** en plus (nul pour les autres tickets) ; pas de nouvel événement.

### 3.5 « Annuler » : archiver seulement ce qui vient d'être créé

**Commande dédiée `modele/annuler`**, plutôt que N appels `ticket/archiver` :
- **une** écriture, **une** publication, un seul message, et la réponse dit ce qui a été gardé ;
- elle ne touche **que** des tickets nés d'un modèle (`modele_id` non nul) et **inchangés depuis la réponse** (version égale) : un ticket déjà pris, commencé ou modifié entre-temps n'est pas retiré dans le dos de quelqu'un.

```python
async def async_annuler_application(
    self, cibles: Sequence[tuple[str, int]], *, origine: Origine | None = None
) -> tuple[list[Ticket], list[str]]:   # (archivés, gardés)
```

Pour chaque `(ticket_id, version)` : ticket existant, non archivé, `modele_id` non nul et version égale → archivé (`archive_le`, `version + 1`, comme `async_archiver_tickets`) ; sinon **gardé**, sans erreur. Tout se fait dans une écriture, sans attente avant `_publier`. Rien à archiver : ni publication ni sauvegarde. Événements : `_archived` par ticket. Les étoiles ne bougent pas (un ticket à faire n'en a pas). Pas de saut de récurrence (ces tickets n'ont pas de `recurrence_id`).

Réponse : `{archives: [ids], gardes: [ids], message}` ; message « Annulé. » ou « Annulé, sauf 1 ticket déjà modifié. » / « … sauf 2 tickets déjà modifiés. » ou « Rien à annuler : les tickets ont déjà été modifiés. ».

**Droits** : parents seulement (`verifier_modele`). Un parent peut déjà archiver n'importe quel ticket : la commande ne donne aucun droit nouveau. Pas de limite de temps côté serveur : le panneau ne montre « Annuler » que pendant le message (8 secondes).

### 3.6 L'API WebSocket

**43 commandes, protocole 1.** Tout est additif : 7 commandes nouvelles, une clé nouvelle de l'instantané, une collection nouvelle des événements, un champ nouveau du ticket. Un panneau 1.1.0 resté ouvert ignore la clé et la collection (`etat/tableau.ts`, branche `default`) et lit `modele_id` sans s'en servir. Le découpage suit celui des règles (`recurrence/*`) : identifiant et `version` dans les commandes qui visent un modèle.

| Commande | Champs | Réponse |
|---|---|---|
| `modele/creer` | `nom?` (≤ 60), `contenu` (schéma `_MODELE` des règles, réutilisé), `pour`, `membres?` (≤ 20, défaut `[]`), `echeance?` (`{type, jours?}`, défaut `aucune`) | `{modele}` |
| `modele/modifier` | `modele_id`, `version`, puis au moins un de `nom`, `contenu` (remplacé en entier), `pour`, `membres`, `echeance` | `{modele}` |
| `modele/archiver` | `modele_id`, `version`, `archive?` (défaut vrai ; faux : désarchiver, placé en fin de liste) | `{modele}` |
| `modele/supprimer` | `modele_id`, `version` | `null` ; les tickets gardent leur `modele_id` |
| `modele/ordonner` | `modele_ids` : la liste complète des modèles **actifs**, dans le nouvel ordre (≤ 200) | `{modeles}` ; une liste qui ne correspond pas exactement aux actifs : `conflict` « La liste des modèles a changé : rechargez. » ; `ordre` = 1, 2, 3… et `version + 1` pour chaque modèle dont l'ordre change, une publication |
| `modele/appliquer` | `modele_id`, `membres?` (1 à 20), `echeance?` | `{tickets, ticket_ids, membres_sautes, tickets_existants, message}` |
| `modele/annuler` | `tickets` : 1 à 50 `{ticket_id, version}` | `{archives, gardes, message}` |

Schémas fermés (clés en trop refusées), messages d'erreur en français, champ fautif (`error.champs`) comme les autres commandes. `modele/appliquer` n'a pas de `version` : un toucher ne doit pas échouer parce qu'un autre parent a renommé le modèle. Toutes les commandes sont des écritures (`ecriture=True` : `au_nom_de` est accepté par le schéma puis refusé par les droits, comme ailleurs).

**Instantané et événements, filtrés par abonné** (comme les étoiles en P3-b) :
- `manager.instantane()` ne change pas ; `websocket._instantane` ajoute **`modeles`** : la liste de tous les modèles (actifs et archivés, par `ordre`) **si l'acteur est un parent**, sinon `[]` ;
- `evenement_changements` reçoit un drapeau `modeles_visibles` : les changements de la collection `modele` ne sont transmis qu'aux abonnés parents. Dans `_subscribe`, l'acteur est **recalculé à chaque publication** qui contient un changement `modele` (un parent passé lecteur, ou un compte délié, ne reçoit plus rien sans réabonnement). Une publication qui ne contient plus rien après filtrage n'est pas envoyée ;
- appliquer un modèle ne publie que des tickets : l'enfant et la tablette voient arriver les tickets, jamais le modèle. Le ticket porte `modele_id`, identifiant opaque, sans contenu du modèle.

### 3.7 L'entité `button.kanban_modele_<slug>`

**Plateforme `button`** (`button.py`), ajoutée à `PLATEFORMES`, sur le relais existant (`PlateformeKanban(relais, "button", …)`) et l'appareil « Kanban » : création, rafraîchissement et retrait suivent le mécanisme des listes `todo` (P2-a).

| Point | Décision |
|---|---|
| Entités attendues | une par modèle **non archivé** ; clé et `unique_id` : `modele_<id>` (l'identifiant ne change jamais : un renommage garde les automatisations, conformément à la documentation du registre) |
| `entity_id` | suggéré à la création : `button.kanban_modele_<slugify(nom)>` (repli si le slug est vide, nom fait d'un émoji : les 8 premiers caractères de l'id). HA ajoute `_2`, `_3` en cas de collision : **l'unicité est celle du registre**, pas un calcul de l'intégration |
| Renommage | `_attr_name` = `nom`, recalculé à chaque publication (nom affiché « Kanban Ranger son linge », `has_entity_name`) ; l'`entity_id` ne change pas (le registre le garde) |
| Icône | `contenu.picto` s'il est une icône `mdi:` ; sinon l'icône du projet |
| Attribut | `modele_id` (clé de traduction `modele`, comme `projet_id` des listes) |
| Archivé ou supprimé | entité retirée **et** entrée du registre supprimée (réconciliation existante) ; désarchivé : HA lui rend son ancien `entity_id`, son nom personnalisé, sa pièce et ses alias |
| Au démarrage | entrées du registre sans modèle actif retirées (`PlateformeKanban.demarrer`) |
| `PARALLEL_UPDATES` | `0`, comme `todo.py` |

**Appuyer** (`async_press`) : même gestionnaire que l'action, sans remplacement.
- **Qui appuie ?** Le seul chemin vers `async_press` est l'action `button.press` (interface, carte de tableau de bord, automatisation, Assist). HA pose le contexte de l'appel sur l'entité juste avant de lancer la coroutine (`helpers/service.py`, `_with_context`, l. 808-817), et `ButtonEntity._async_press_action` appelle `async_press` sans rendre la main à la boucle (`components/button/entity.py`, l. 66-74). **`async_press` lit donc `self._context` en première instruction**, puis `resoudre_acteur_action` (avec l'attente `async_get_user`, seule attente). Un contexte absent donne l'acteur « inconnu », refusé. Le mécanisme plus lourd de `todo.py` (variable de contexte) n'est pas nécessaire : Assist ne passe pas par un appel direct, il appelle `button.press` avec le contexte de l'intention (`components/intent/__init__.py`, l. 180-196).
- **Droits** (`verifier_modele`) : parent lié ou administrateur HA non lié : oui ; **sans utilisateur** (automatisation, script, étiquette NFC par une automatisation, Assist sur un satellite vocal) : système, avec les droits d'un parent, ticket « Créé par une automatisation », comme les actions (`services.py`, décision du 30/11/2026) ; compte de la **tablette** (écran partagé) : refusé ; compte lié à un enfant : refusé ; compte non lié non administrateur, Supervisor, compte lié à un membre archivé : refusés (lecteurs).
- **Erreurs** : `vers_erreur_ha` (`ServiceValidationError` pour un refus, `HomeAssistantError` pour un conflit), traduites (`exceptions.*`). Rien de créé parce que tout le monde a déjà le sien : **pas d'erreur** (appuyer deux fois ne fait rien de plus).
- **Limite connue** : HA écrit l'état du bouton (date du dernier appui) **avant** d'appeler `async_press` (`_async_press_action` est `final`). Un appui refusé change donc aussi l'état. Le guide conseille de déclencher une automatisation sur `kanban_familial_ticket_created` avec `modele_id`, pas sur l'état du bouton (risque R3).
- **Assist** : un bouton n'est pas exposé à Assist par défaut (`DEFAULT_EXPOSED_DOMAINS` ne contient pas `button`, `exposed_entities.py`, l. 32-44) : un parent l'expose s'il veut une phrase. Sur un satellite vocal, l'appel n'a pas d'utilisateur : n'importe qui dans la pièce peut le déclencher. C'est la règle déjà en place pour les actions (ESPHome, confirmé le 30/11/2026) ; le guide le dit.

### 3.8 L'action `kanban_familial.appliquer_modele`

**Nom** : celui du brief. Les quatre actions existantes ont des noms anglais (`create_ticket`…) ; le renommer en `apply_template` serait trivial avant la fusion (point signalé, non bloquant, section 13).

```yaml
appliquer_modele:
  fields:
    modele:    # requis : identifiant, entité button.kanban_modele_* ou nom
    membres:   # facultatif : liste (identifiants ou prénoms), chacun / ensemble
    echeance:  # facultatif : aucune, aujourd_hui, demain, dans_n_jours
    jours:     # facultatif : 1 à 365, seulement avec dans_n_jours (et alors obligatoire)
```

- **Résolution de `modele`** (dans `services.py`, qui a `hass`), dans l'ordre : identifiant exact d'un modèle (archivé compris, refusé ensuite par le gestionnaire) ; une entité `button.*` dont l'entrée du registre a `platform == kanban_familial` et un `unique_id` `modele_<id>` (un `entity_id` renommé par l'utilisateur marche aussi) ; sinon le **nom**, par la règle de `references.py` (slug, casse et accents ignorés, ambiguïté refusée). Sinon : « aucun modèle ne s'appelle « … » ». Le nom en plus de l'identifiant suit la règle des projets, membres et groupes (P2-b, 3.2).
- **Sélecteur** de `modele` dans l'interface : `entity` filtré sur l'intégration `kanban_familial` et le domaine `button` (le schéma Python fait foi et accepte aussi l'identifiant et le nom).
- **Droits** : `refuser_ecran_hors_panneau` puis `verifier_modele` ; acteur par `resoudre_acteur_action` (système sans utilisateur).
- **Réponse** (`SupportsResponse.OPTIONAL` ; `None` si `call.return_response` est faux) :

```json
{"modele_id": "…", "ticket_ids": ["…", "…"], "membres_sautes": ["enfant_2"],
 "tickets_existants": ["…"], "message": "« Ranger son linge » créé pour Enfant 1. Enfant 2 a déjà le sien."}
```

- Enregistrée dans `async_setup` avec les autres (règle « action-setup ») ; sans entrée chargée : `ServiceValidationError` (`non_charge`). Traductions (`services.appliquer_modele`, `selector.echeance_modele`) et icône (`icons.json`).

### 3.9 La matrice des droits, voie par voie

Légende : ✔ permis ; ✘ refusé (`unauthorized` en WebSocket, `ServiceValidationError` `non_autorise` en action ou bouton), rien n'est écrit ; « — » : la voie n'existe pas pour ce profil.

| Profil | WebSocket `modele/*` (7) | `modeles` dans l'instantané et les événements | Action `appliquer_modele` | `button.press` | Carte murale | Liste `todo` |
|---|---|---|---|---|---|---|
| Parent lié | ✔ | ✔ | ✔ (`cree_par` = lui) | ✔ | pas de bouton « Modèles » (Q3) | inchangée : aucune voie vers les modèles |
| Administrateur HA non lié | ✔ | ✔ | ✔ (`cree_par` nul) | ✔ | idem | idem |
| Sans utilisateur (automatisation, NFC, satellite Assist) | — | — | ✔ système (`cree_par_systeme`) | ✔ système | — | idem |
| Enfant lié | ✘ | `[]`, rien | ✘ | ✘ | pas de bouton | coche ses tickets (P2-a), y compris ceux nés d'un modèle |
| Tablette sans enfant choisi | ✘ | `[]`, rien | ✘ (`refuser_ecran_hors_panneau`) | ✘ | pas de bouton | refusée (P2-a) |
| Tablette au nom d'un enfant (`au_nom_de`) | ✘ | — | — | — | pas de bouton | — |
| Compte non lié, non administrateur (lecteur) | ✘ | `[]`, rien | ✘ | ✘ | lecture | lecture |
| Compte lié à un membre archivé | ✘ (message « votre membre est archivé ») | `[]` | ✘ | ✘ | lecture | lecture |
| Supervisor | ✘ | `[]` | ✘ | ✘ | — | lecture |
| Assist dans l'app, parent connecté | — | — | — | ✔ (contexte du parent) | — | idée seulement (P2-a) |

`droits.py` reçoit :

```python
MSG_MODELE = "Seul un parent peut gérer ou déclencher un modèle de tâche."

def verifier_modele(acteur: Acteur) -> None:
    """Modèles de tâches (lot P3-e) : parents seulement (lié, admin non lié, système)."""
    if acteur.profil is Profil.PARENT:
        return
    if acteur.profil is Profil.LECTEUR:
        raise NonAutorise(message_lecteur(acteur))
    raise NonAutorise(MSG_MODELE)   # enfant, écran (avec ou sans enfant), inconnu

def modeles_visibles(acteur: Acteur) -> bool:
    """Les modèles ne sont envoyés qu'aux parents (ni enfant, ni tablette, ni lecteur)."""
    return acteur.profil is Profil.PARENT
```

Pour l'écran partagé, le message n'est pas « choisissez d'abord l'enfant » (`_refuser_non_parent`) : choisir un enfant ne donnerait pas le droit. Le panneau masque, l'intégration refuse : un enfant qui forge un message `modele/appliquer` (ou la tablette avec `au_nom_de`) est refusé par le serveur, sans écriture.

### 3.10 Le panneau

#### 3.10.1 Types et état

- `api/types.ts` : `Modele` (forme de 3.1), `PourModele`, `EcheanceModele`, `ResultatApplication`, `ResultatAnnulation` ; `Instantane.modeles?: Modele[]` ; `Ticket.modele_id?: string | null` ; `Changement.collection` accepte `"modele"`.
- `etat/tableau.ts` : `EtatTableau.modeles: ReadonlyMap<string, Modele> | null` (`null` : serveur sans modèles, bouton masqué) ; application des changements `modele` par version, comme les règles (`appliquerRecurrence`).
- `etat/modeles.ts` (logique pure, testée seule) : `modelesActifs(etat)` (triés par `ordre`, puis `cree_le`) ; `resumeCourt(m, etat)` et `resumeEnClair(m, etat)` ; `libelleEcheance(e, heure)` ; `brouillonDepuisTicket(ticket, aujourdhui)` (3.10.6) ; `brouillonNouveau(etat)` ; `champsModele(brouillon)` ; `difference(modele, brouillon)` ; `avertissements(m, etat)` (projet ou groupe archivé, membres archivés) ; `deplacer(ids, de, vers)` (réordonner) ; `membresProposes(m, etat)` (« Choisir… », 3.10.4) ; `entiteBouton(m, hass)` (3.10.5).
- `etat/tableau.ts` garde aussi, côté client seulement, `derniersCrees: ReadonlySet<string>` : les tickets de la dernière application faite **depuis ce panneau** (3.10.3).

**Deux résumés, comme les maquettes.**
- **Court** (`resumeCourt`), sous le nom dans la feuille et dans la liste des Paramètres (`ModelesMobile`, `ParametresModeles`) : « Un pour chacun : Léa, Inès · aujourd'hui 19:00 · Maison », « Groupe Enfants, le premier qui le prend · aujourd'hui · ★ », « Tous ensemble : Léa, Inès · aujourd'hui · Maison · ★ ». L'étoile ★ marque un coup de main ; une obligation n'a pas de marque.
- **En clair** (`resumeEnClair`), dans l'encadré « En clair » de la fiche du modèle : « Un ticket pour chacun : Léa, Inès · aujourd'hui à 19:00 · Maison · coup de main (une étoile pour chaque enfant). Une personne qui a encore le sien n'en reçoit pas un second. » ; « Un seul ticket, pour Léa, Inès ensemble · … » ; « Un ticket pour le groupe Enfants, pris par le premier qui dit « C'est moi » · … » ; nature « à faire quand même, sans étoile » pour une obligation. C'est le résumé du brief, complété par la maquette.
- Échéances : « sans échéance », « aujourd'hui », « demain », « dans 3 jours », avec l'heure. Un membre archivé apparaît « Tom (archivé) » ; aucun membre : « personne pour l'instant ».
- **Écart à la maquette :** elle écrit « Un pour chacune » (deux filles). Le panneau ne connaît pas le genre des membres : il écrit toujours « chacun ».

#### 3.10.2 Le bouton « Modèles » et son menu

Maquette : `ModelesMobile.dc.html` (téléphone d'un parent, 390 × 844).

- **Le bouton.** « Modèles », bouton secondaire (bordure bleue 1,5 px, fond blanc, texte bleu #1f62c4, icône éclair, hauteur 52 px au téléphone), **à gauche de « Nouveau ticket »** (bouton principal bleu plein). Icône : un éclair (`mdi:lightning-bolt-outline`, le tracé de la maquette). `aria-expanded` suit l'ouverture de la feuille.
  - **Tablette et ordinateur** : `kf-entete.ts` reçoit `modeles: boolean` et le rappel `surModeles` ; le bouton se place juste avant « + Nouveau ticket », avec le même gabarit.
  - **Téléphone** : `kf-mobile.ts` remplace, **pour un parent**, le « + » flottant actuel par la paire de la maquette, ancrée en bas à droite (16 px du bord, 20 px du bas) : « Modèles » puis « Nouveau ticket », tous deux avec leur libellé. Un enfant, la tablette et un lecteur gardent l'écran actuel.
  - Visible pour un **parent** (`acteur.profil === "parent"`), hors Paramètres, quand le serveur envoie `modeles` ; jamais pour un enfant, la tablette ou un lecteur. **La carte murale ne le passe jamais (Q3)**, même pour un parent.
- **La feuille** : nouveau composant `kf-menu-modeles.ts`.
  - Au téléphone : feuille du bas sur un voile sombre (`rgba(15, 23, 42, 0.38)`), coins arrondis de 20 px en haut, poignée grise, titre « Ajouter depuis un modèle » (h2), lien **« Gérer »** à droite (vers Paramètres › Modèles de tâches), puis la consigne « Un toucher crée tout de suite. « Choisir… » pour changer qui ou quand. ». Toucher le voile ferme (bouton « Fermer » invisible, comme la maquette), Échap aussi.
  - Tablette et ordinateur : le même contenu dans un dialogue (`<dialog>`) de 440 px de large, ancré sous le bouton.
  - Le focus va au titre à l'ouverture et revient au bouton « Modèles » à la fermeture.
- **Chaque ligne** (`<li>`, filet #eef1f5 au-dessus) :
  - la zone principale, un bouton d'au moins 56 px : la vignette du picto (42 × 42 px, rayon 12 px, fond teinté du projet ; émoji, icône `mdi:`, sinon l'icône du projet), le nom en gras 16 px, le **résumé court** en 13 px gris. **Un toucher crée tout de suite** (`modele/appliquer`), sans formulaire, et ferme la feuille ;
  - le bouton **« Choisir… »** (44 px, bordure grise), `aria-label` « Choisir qui et quand pour Ranger son linge » (3.10.4) ;
  - un modèle inutilisable (projet ou groupe archivé, aucun membre actif) est grisé, avec sa raison sous le nom ; le serveur reste juge.
- Aucun modèle : « Aucun modèle pour l'instant. » et le lien « Créer un modèle » vers les Paramètres.
- Pendant l'appel, la ligne est désactivée : deux touchers rapides ne font qu'un appel (le serveur protège de toute façon, 3.4.2).

#### 3.10.3 Le message, « Annuler » et les cartes créées

Maquette : le message sombre de `ModelesMobile.dc.html`.

- `kf-notifications.ts` : `Notification` reçoit `action?: { libelle: string; faire: () => void }` et `info?: boolean`. Une notification d'information a le style de la maquette : fond sombre #17212c, texte blanc 14 px, rayon 14 px, ombre, bouton d'action « Annuler » en bleu clair #93c5fd, gras, 44 px. Elle est annoncée poliment (`role="status"`, région à part de celle des erreurs). Au téléphone, elle flotte **au-dessus** des deux boutons du bas (16 px des bords, 92 px du bas), sur toute la largeur. Durée : 8 secondes (`DUREE_NOTIFICATION_MS`), suspendue tant que le pointeur ou le focus est dedans (sinon « Annuler » disparaît sous le doigt). Ouvrir la feuille ferme le message (maquette).
- Après `modele/appliquer` : le `message` du serveur (« « Ranger son linge » créé pour Léa et Inès. », « Rien de créé : Léa a déjà le sien. ») ; « Annuler » seulement si au moins un ticket a été créé. « Annuler » envoie `modele/annuler` avec `(id, version)` des tickets de la réponse, ferme la notification et affiche le `message` de la réponse (« Annulé. »).
- **Les cartes créées** (maquette : fond #f5f9ff, bordure #9ec0ef, pastille bleue « depuis un modèle » à côté du projet). `kf-carte.ts` et la liste du téléphone mettent en valeur les tickets de `derniersCrees`, c'est-à-dire ceux que **ce panneau** vient de créer depuis un modèle. La mise en valeur dure jusqu'à la prochaine application, « Annuler » ou un rechargement. Les autres tickets qui ont un `modele_id` n'ont pas de pastille : elle dirait peu de chose sur un tableau entier. C'est une interprétation de la maquette, qui ne montre que des tickets créés à l'instant.
- Erreur : notification d'erreur habituelle (`api/erreurs.ts`), le message du serveur.

#### 3.10.4 « Choisir… »

Maquette : l'encadré « Choisir… » de `ModelesMobile.dc.html`. Ce n'est **pas un dialogue à part** : il remplace la liste **dans la même feuille**. Encadré bleu pâle (#f5f8fd, bordure #c7d7f2, rayon 14 px), dans `kf-menu-modeles.ts`. Le focus va à son titre ; « Retour » le rend à la ligne.

- titre : le picto et le nom (« 🧺 Ranger son linge ») ;
- `chacun` : l'intitulé « Pour chacun de » (`ensemble` : « Ensemble ») puis les membres en puces à bascule (avatar 30 px, prénom, bordure de la couleur du membre quand elle est choisie, `aria-pressed`, 44 px). Membres proposés (`membresProposes`) : les enfants actifs, plus les membres actifs du modèle, cochés ceux du modèle. La maquette ne montre que les enfants : un parent n'y figure que s'il est dans le modèle ;
- `groupe` : « Pour le groupe Enfants », sans choix de membres (3.4.4) ;
- l'intitulé « Échéance », puis un `radiogroup` à segments (fond #e3e8ee, segment choisi blanc et gras) : **« Aujourd'hui », « Demain », « Aucune »**, préréglé sur l'échéance du modèle. Si le modèle est « dans N jours », un quatrième segment « Dans N j » (N du modèle) s'ajoute et est choisi. Le nombre ne se change pas ici, mais dans la fiche du modèle. L'heure du modèle s'applique (3.4.4) ;
- en bas, « Retour » (bouton secondaire, un tiers de la largeur), qui revient à la liste sans rien créer, et le bouton principal, dont le libellé dit ce qui va arriver : « Créer pour Léa et Inès » (« Créer pour le groupe Enfants »). Sans personne, il devient « Choisissez au moins une personne » et reste désactivé (`aria-disabled`) ;
- le bouton principal envoie `modele/appliquer` avec `membres` et `echeance` seulement s'ils diffèrent du modèle, ferme la feuille et affiche le message avec « Annuler ».

#### 3.10.5 Paramètres › Modèles de tâches

Maquette : `ParametresModeles.dc.html`. C'est une **page à part** des Paramètres, et non une carte de plus dans la page actuelle.

- **Accès.** Dans `kf-parametres.ts`, une ligne de navigation « Modèles de tâches › » (avec le nombre de modèles actifs) est placée après « Tâches récurrentes ». Elle ouvre la sous-page `kf-param-modeles.ts`. Le lien « Gérer » de la feuille y mène aussi. Lien profond : `ecran=parametres&ouvrir=modeles` (et `&modele=<id>` pour un modèle donné).
- **En-tête** : le fil « Paramètres › Modèles de tâches » (« Paramètres » est un lien de retour), le titre h1 « Modèles de tâches » (28 px, police des titres) et la phrase de la maquette : « Des tickets préremplis qu'un parent ajoute en un toucher, depuis le bouton « Modèles » ou un bouton de tableau de bord. Ils ne créent rien tout seuls. ».
- **La liste** (section blanche, rayon 16 px, titre h2 masqué « Liste des modèles ») : les modèles actifs dans leur ordre. Chaque ligne comporte :
  - une **poignée** pour glisser (six points, `cursor: grab`) ;
  - un bouton de sélection (52 px) avec la vignette 38 px, le nom et le **résumé court** ;
  - pour le modèle ouvert en dessous, un anneau bleu et `aria-current="true"` ;
  - les avertissements sous le résumé (« Le projet Vacances est archivé : ce modèle ne peut pas servir. », « Tom est archivé : il sera ignoré. »).

  En bas de la liste, « + Nouveau modèle » (bordure en pointillés, texte bleu) ouvre une fiche vide en dessous.
- **Réordonner** (maquette : « Glisser pour réordonner »). La poignée se glisse au pointeur (souris, doigt ; capture du pointeur, déplacement vertical seulement, emplacement dessiné à partir de l'état comme sur le tableau) et lâcher envoie `modele/ordonner` avec la liste complète (`deplacer`). Le contrôleur du tableau (`glisser/controleur.ts`) est fait pour les colonnes et les couloirs : un petit contrôleur vertical dédié, `glisser/liste.ts`, est plus simple que de l'adapter. **Au clavier**, la poignée est un bouton nommé « Déplacer Ranger son linge » : les flèches haut et bas la déplacent d'un cran, et la nouvelle place est annoncée (« Ranger son linge : 2 sur 4 », `aria-live`). La maquette rend la poignée invisible aux lecteurs d'écran (`aria-hidden`) ; on la garde accessible, sinon la liste ne se réordonne pas sans souris (écart E4).
- **La fiche du modèle**, nouveau composant `kf-fiche-modele.ts`. C'est une section blanche **sous la liste**, pas un dialogue, avec le titre h2 « Modifier « Ranger son linge » » (« Nouveau modèle » pour une fiche vide). Elle s'utilise aussi dans un dialogue pour « Enregistrer comme modèle » (3.10.6). Dans l'ordre de la maquette :
  - **« Picto »** (bouton de 96 px, ouvre `kf-selecteur-picto`, qui existe déjà) et **« Titre du ticket (et nom du bouton) »** : un seul champ. Le panneau envoie `nom` égal au titre (à la création : le serveur prend le titre ; à la modification d'un titre : `nom` et `contenu.titre` ensemble). Le champ `nom` du stockage reste, pour l'action et pour un nom différent plus tard (3.1). Si un modèle a un `nom` différent de son titre (créé par l'API), la fiche le montre sous le champ, en petit, et l'aligne sur le titre à l'enregistrement ;
  - **« Pour qui »** : un `radiogroup` à trois segments, chacun avec un libellé et une aide : « Chacun » (un ticket par personne), « Ensemble » (un ticket pour tous), « Un groupe » (le premier qui le prend). Viennent ensuite, pour `chacun` et `ensemble`, les puces des **membres actifs** (parents compris, `aria-pressed`) ; pour `groupe`, la liste « Groupe » (groupes actifs) ;
  - une grille de deux colonnes : **« Échéance »** (liste : Aujourd'hui, Demain, Dans N jours, Aucune ; « Dans N jours » fait apparaître un champ nombre de 1 à 365, « Nombre de jours »), **« Heure (facultative) »** (`<input type="time">`, désactivée avec « Aucune »), **« Projet »** (projets actifs), **« Priorité »** ;
  - **« Nature »** : `radiogroup` « À faire quand même » / « Coup de main ★ ». Le choix « comme le projet » n'existe pas dans la maquette : une fiche neuve est préréglée sur la nature du projet choisi, et l'enregistrement envoie toujours une nature explicite. Un modèle dont la nature est nulle (créé par l'API) montre celle du projet ;
  - **« Description (markdown) »** ;
  - l'encadré **« En clair »** (`role="note"`, fond #eef4fd) : `resumeEnClair` du brouillon, mis à jour à chaque saisie ;
  - l'encadré **« Dans Home Assistant »** : « Le bouton `button.kanban_modele_ranger_son_linge` le déclenche : un bouton de tableau de bord, une étiquette NFC ou une automatisation, ou « Ranger son linge » à Assist, si vous lui exposez le bouton. » (texte rendu générique à la relecture : il vaut pour tous les modèles). L'`entity_id` réel est lu dans `hass.states`, sur l'entité `button.*` dont l'attribut `modele_id` est celui du modèle (`entiteBouton`), ce qui suit un renommage fait dans HA. Pas encore là (modèle neuf) : « Le bouton apparaîtra dans Home Assistant après l'enregistrement. » ; modèle archivé : « Pas de bouton tant que le modèle est archivé. » ;
  - les actions, sous un filet : **« Enregistrer »** (principal : `modele/creer`, ou `modele/modifier` avec la différence et la version), **« Archiver »** (secondaire ; « Désarchiver » pour un archivé), et **« Supprimer »** à droite, en rouge (#a8203f, bordure #f0c4cf). Supprimer passe par une confirmation : « Supprimer « Ranger son linge » ? Les tickets déjà créés restent. » ;
  - la note de la maquette : « Modifier le modèle ne change pas les tickets déjà créés. Le supprimer non plus. » ;
  - les erreurs de validation sous le champ fautif (`error.champs`, `contenu.titre` → champ Titre…). Un conflit de version affiche « Ce modèle a changé entre-temps » avec « Recharger », comme la fiche ticket. Changer de modèle dans la liste avec des modifications non enregistrées demande confirmation.
- **Archivés** : la maquette ne les montre pas. Sous la liste, un repli « Modèles archivés (N) » les liste avec le même gabarit, grisés et sans poignée ; en choisir un ouvre sa fiche (« Désarchiver », « Supprimer »).
- **Étiquettes** : la fiche de la maquette n'a pas de champ Étiquettes. Les étiquettes d'un modèle, par exemple venues de « Enregistrer comme modèle », sont gardées : la fiche les renvoie telles quelles, puisque `contenu` est remplacé en entier. Elles sont montrées en lecture sous la description (« Étiquettes : linge »), avec un « × » pour en retirer une (écart E5).
- **Téléphone** : la page tient en une colonne ; la grille de deux colonnes passe à une seule sous 600 px ; la fiche suit la liste, et choisir un modèle fait défiler jusqu'à elle.

#### 3.10.6 « Enregistrer comme modèle » dans la fiche

- `kf-fiche.ts`, en édition, **pour un parent** : une action secondaire « Enregistrer comme modèle », à côté d'« Archiver ».
- Elle ouvre `kf-fiche-modele` dans un dialogue (titre « Nouveau modèle »), prérempli (`brouillonDepuisTicket`), par-dessus la fiche, sans l'enregistrer ni la fermer :
  - contenu : titre, projet, description, priorité, étiquettes, picto, nature du ticket (celle du projet si elle n'est pas fixée) ; heure de son échéance ;
  - « Pour qui ? » : un groupe sans assigné → `groupe` ; un ou plusieurs assignés → `chacun` avec ces membres (le cas du linge) ; aucun → `chacun` sans membre (le parent choisit) ;
  - échéance : date du ticket moins aujourd'hui = 0 → « Aujourd'hui », 1 → « Demain », N > 1 → « Dans N jours » ; passée ou absente → « Aucune » ;
  - nom : le titre.
- Enregistrer crée le modèle (`modele/creer`) ; une notification dit « Modèle « … » enregistré. ». Le ticket ne reçoit pas de `modele_id` (il n'est pas né du modèle).

#### 3.10.7 Textes, accessibilité, téléphone

- Tous les textes dans `textes.ts` (`modeles.*`, `parametres.modeles.*`, `fiche.enregistrerCommeModele`), en français, repris mot pour mot des maquettes quand elles en donnent.
- Couleurs, rayons et hauteurs des maquettes dans `theme.ts` (variables, pas de valeurs en dur dans les composants).
- Feuille et dialogues nommés (`aria-labelledby`), `radiogroup` nommés avec `aria-checked`, puces à bascule avec `aria-pressed` (comme les maquettes), poignées nommées, focus rendu au bouton d'origine, Échap.
- À 390 × 844 : pas de défilement horizontal ; cibles d'au moins 44 px, 52 px pour les deux boutons du bas et 56 px pour les lignes de la feuille ; la feuille et le message restent à portée du pouce.

#### 3.10.8 Page de démonstration

- `demo/donnees-demo.ts` : les quatre modèles des maquettes, dans leur ordre :
  - « Ranger son linge » (🧺, Maison, obligation, `chacun` Léa et Inès, aujourd'hui à 19:00, description « Le linge plié est sur ton lit : range-le dans ton armoire. ») ;
  - « Mettre la table » (🍽️, Quotidien, coup de main, groupe Enfants, aujourd'hui) ;
  - « Préparer le cartable » (🎒, École, `chacun` Léa, Inès et **Tom**, demain). Tom est archivé dans la démo : l'avertissement « Tom est archivé : il sera ignoré. » apparaît ;
  - « Ranger les courses » (🛒, Maison, coup de main, `ensemble` Léa et Inès, aujourd'hui).

  S'y ajoute un ticket ouvert « Ranger son linge » pour Inès, né du premier modèle. Le toucher donne « « Ranger son linge » créé pour Léa. Inès a déjà le sien. », et un second toucher « Rien de créé : Léa et Inès ont déjà le leur. ».
- `demo/faux-serveur.ts` : les 7 commandes, avec le doublon Q1, l'échéance et les messages du serveur (même texte que 3.4.5). Les états `button.kanban_modele_*` sont simulés dans le faux `hass`, pour l'encadré « Dans Home Assistant ».
- Paramètres d'URL : `menu=modeles` (feuille ouverte), `appliquer=<id>` (message avec « Annuler » et cartes mises en valeur ; `&fois=2` applique deux fois et montre « Rien de créé »), `choisir=<id>` (encadré « Choisir… »), `ecran=parametres&ouvrir=modeles&modele=<id>` (page et fiche d'un modèle), `modele-depuis=<ticket>` (fiche ticket et dialogue prérempli).

### 3.11 Version, documentation et bout en bout

**Version 1.2.0** :
- `developpement/custom_components/kanban_familial/manifest.json` et la vitrine `custom_components/kanban_familial/manifest.json` : `"version": "1.2.0"` (`tests/test_vitrine_hacs.py` compare les deux) ;
- `developpement/frontend/package.json` et `package-lock.json` (les deux entrées `version` du paquet racine) : `1.2.0` ; bundle reconstruit et commité ;
- `CHANGELOG.md`, au-dessus de 1.1.0 :

  ```markdown
  ## [1.2.0] - 2026-12-08

  ### Nouveautés
  - Modèles de tâches : un ticket prérempli qu'un parent ajoute en un toucher, depuis le bouton « Modèles » du panneau, avec « Annuler ». Un modèle vise chacun des membres choisis (un ticket chacun), ces membres ensemble (un ticket), ou un groupe (le premier qui le prend). L'échéance (aujourd'hui, demain, dans N jours) se calcule au moment où on l'ajoute.
  - « Choisir… » change les membres ou l'échéance avant de créer.
  - Paramètres › Modèles de tâches : créer, modifier, ranger, archiver, supprimer. « Enregistrer comme modèle » dans la fiche d'un ticket.
  - Un bouton Home Assistant par modèle (`button.kanban_modele_…`) : pour un tableau de bord, une étiquette NFC ou Assist. Une action `kanban_familial.appliquer_modele`, qui renvoie les tickets créés et les membres sautés.
  ### Changements
  - Un membre qui a déjà un ticket ouvert du même modèle est sauté (« Tom a déjà le sien »).
  - L'événement `kanban_familial_ticket_created` porte `modele_id` (nul hors modèle).
  ### À savoir avant de mettre à jour
  - Stockage en version **1.9** (migration automatique depuis 1.8).
  - Revenir en 1.1.0 perd les modèles et l'origine des tickets : il faudra recréer les modèles au retour en 1.2.0. Les boutons restent « indisponibles » sous 1.1.0.
  ```

- tests à suivre : `test_init.py` (version du manifeste), `test_entites_dynamiques.py` (`sw_version`), `test_paquet.py` (section `1.2.0` datée).

**Documentation** :
- `docs/guide/guide-utilisateur.md` et `docs/guide/user-guide.md`, **même plan et mêmes images** (`test_guides.py`) :
  - nouvelle sous-section **4.8 Les modèles de tâches** (EN : *4.8 Task templates*) : l'exemple du linge (« Ranger son linge », un ticket pour chacun des enfants, aujourd'hui, coup de main) ; le bouton « Modèles », un toucher, « Annuler », « Choisir… » ; « Tom a déjà le sien » ; Paramètres › Modèles de tâches ; « Enregistrer comme modèle » ;
  - 8.1 : les entités `button.kanban_modele_*` (renommage, archivage) ; une carte de tableau de bord (`tap_action: perform-action`, `perform_action: button.press`) ; l'avertissement de 3.7 (déclencher sur `_created`, pas sur l'état du bouton) ;
  - 8.2 : l'action `appliquer_modele`, ses champs et sa réponse ; 8.3 : `modele_id` ;
  - 8.5 : un troisième exemple, l'**étiquette NFC** du panier à linge (`trigger: tag`, puis `appliquer_modele` avec `response_variable`, puis une notification avec `{{ resultat.message }}`) ; le titre devient « Trois exemples d'automatisation » (*Three automation examples*) ;
  - 8.6 : un bouton exposé à Assist sur un satellite vocal agit sans utilisateur, donc pour tout le monde dans la pièce ;
  - 9.1 « Qui peut quoi » : une ligne « Modèles de tâches : parents seulement » ;
  - aucune image nouvelle dans ce lot (les images du guide viennent du bout en bout et se copient à la main) ;
- `developpement/README.md` : « Où en est le code » (version 1.2.0, lot P3-e, stockage 1.9, 43 commandes), un tableau du lot P3-e (fichiers et rôles), le retour arrière en 1.1.0, les comportements à confirmer (Q1 à Q3), le non vérifié, `python outils/paquet.py notes --version 1.2.0` ;
- `frontend/README.md` : paramètres de démonstration (3.10.8) et table des captures P3-e.

**Bout en bout (`developpement/e2e/`)**, qui tourne à chaque PR touchant l'intégration : un contrôle nouveau dans `tests/fumee.spec.ts`, « P3-e : un modèle et son bouton » :
- par l'API WebSocket (compte parent) : `modele/creer` « Ranger son linge » (`chacun`, deux enfants, aujourd'hui) ;
- l'entité `button.kanban_modele_ranger_son_linge` apparaît dans les états ;
- `POST /api/services/button/press` avec le jeton de la **tablette** : refus (réponse en erreur), aucun ticket créé ;
- le même appel avec le jeton d'un **parent** : deux tickets « Ranger son linge » en À faire, un par enfant, avec `modele_id` ;
- un second appui : aucun ticket de plus (Q1).
Il vérifie la migration d'un stockage neuf, la plateforme `button` chargée depuis le zip, le contexte réel d'un appui et les droits dans une vraie HA. `captures.spec.ts` ne change pas.

---

## 4. Modèle et migration (Store 1.9)

### 4.1 `const.py`

```python
# 1.9 (lot P3-e) : collection modeles (modèles de tâches), modele_id des tickets.
STORAGE_MINOR_VERSION = 9

class PourModele(StrEnum):
    """À qui s'adresse un modèle de tâche (lot P3-e)."""
    CHACUN = "chacun"
    ENSEMBLE = "ensemble"
    GROUPE = "groupe"

class TypeEcheanceModele(StrEnum):
    """Échéance relative d'un modèle, calculée au déclenchement (lot P3-e)."""
    AUCUNE = "aucune"
    AUJOURD_HUI = "aujourd_hui"
    DEMAIN = "demain"
    DANS_N_JOURS = "dans_n_jours"

MODELE_NOM_MAX: Final = 60
MODELE_MEMBRES_MAX: Final = 20
MODELE_JOURS_MAX: Final = 365
MODELE_ANNULER_MAX: Final = 50
PLATEFORMES: Final = (Platform.BUTTON, Platform.CALENDAR, Platform.SENSOR, Platform.TODO)
PREFIXE_BOUTON_MODELE: Final = "modele"          # button.kanban_modele_<slug>
SERVICE_APPLIQUER_MODELE: Final = "appliquer_modele"   # ajouté à SERVICES
```

### 4.2 `models.py`

| Classe | Champ | Lecture | Écriture |
|---|---|---|---|
| `EcheanceModele` (nouvelle) | `type`, `jours` | `lire(valeur)` : `None` → `aucune` ; `jours` remis à `None` hors `dans_n_jours` ; `_entier(…, minimum=1)` | `{"type", "jours"}` |
| `ModeleTache` (nouvelle) | 3.1 | `from_dict` : `contenu` par `ModeleTicket.lire(…, champ="contenu")`, `pour` par `_enum`, `membres` par `_liste_ids(retirer_doublons=False)` | `as_dict` |
| `Ticket` | `modele_id: str \| None = None` | `_identifiant_facultatif(d.get("modele_id"), "modele_id")` | `"modele_id": self.modele_id` |

`ModeleTache.valider()` : 3.1 (règles croisées). Docstring de `ModeleTicket` : « modèle des tickets créés par une règle de récurrence **ou un modèle de tâche** ».

### 4.3 `storage.py`

`_migrer_1_9` (3.2), `MIGRATIONS[(1, 9)]`, docstring avec le retour arrière.

### 4.4 Gestionnaire (`manager.py`)

| Changement | Détail |
|---|---|
| `__init__`, `_initialiser`, `_charger`, `_serialiser` | `self._modeles: dict[str, ModeleTache]` ; collection `modeles` lue comme les autres (`collection("modeles", ModeleTache.from_dict)`) |
| lecture | `modeles()` (par ordre), `modele(id)` (`ElementIntrouvable("modele", id)`) |
| `_CHAMPS_MODELE` | `{"nom", "contenu", "pour", "membres", "echeance"}` |
| `_verifier_modele(m, actuel=None)` | `valider()` ; projet connu et actif (nouvelle référence) ; groupe connu et actif ; membres connus et actifs (nouvelles références seulement, `deja=actuel.membres`) |
| **nouveau** `async_creer_modele(…, cree_par, origine)` | id `uuid4().hex`, nom par défaut, ordre en fin, version 1 ; changement `modele CREE` |
| **nouveau** `async_modifier_modele(id, *, version_attendue, origine, **changements)` | nom vide → titre ; `version + 1` ; `ConflitVersion` |
| **nouveau** `async_archiver_modele(id, archive, *, version_attendue, origine)` | `ConflitEtat` si déjà dans cet état ; désarchivé : ordre en fin ; action `ARCHIVE` / `DESARCHIVE` |
| **nouveau** `async_supprimer_modele(id, *, version_attendue, origine)` | toujours permis ; aucun ticket touché |
| **nouveau** `async_ordonner_modeles(ids, *, origine)` | 3.6 ; `ConflitEtat` si la liste n'est pas exactement celle des actifs |
| **nouveau** `async_appliquer_modele(…)` | 3.4 ; renvoie `ResultatApplication` |
| **nouveau** `async_annuler_application(cibles, *, origine)` | 3.5 |
| `_references_membre`, `async_supprimer_membre`, `async_supprimer_groupe`, `async_supprimer_projet`, `_references_en_clair`, `_ids_membres_pris` | modèles comptés (3.3.3) |

### 4.5 Autres modules

| Module | Changement |
|---|---|
| `modeles.py` (**nouveau**, pur) | `echeance_de`, `membres_vises`, `sautes` (Q1), `message_application`, `message_annulation` |
| `changements.py` | `Collection.MODELE = "modele"` |
| `droits.py` | `MSG_MODELE`, `verifier_modele`, `modeles_visibles` (3.9) ; docstring (P3-e) |
| `websocket.py` | 7 commandes (3.6), `_instantane` et `evenement_changements` filtrés, `_subscribe` ; docstring (43 commandes, P3-e) |
| `button.py` (**nouveau**) | plateforme et entité (3.7) |
| `services.py`, `services.yaml` | action (3.8), résolution du modèle |
| `evenements.py` | `modele_id` dans `_created` |
| `entites.py` | rien (la collection `modele` déclenche le rafraîchissement, utile au nom des boutons) |
| `icons.json` | icône de l'action ; icône par défaut du bouton |
| `translations/fr.json`, `en.json` | `entity.button.modele` (attribut `modele_id`), `services.appliquer_modele` (nom, description, champs), `selector.echeance_modele` |
| `__init__.py` | docstring ; `PLATEFORMES` inclut `button` (rien d'autre) |

---

## 5. Critères d'acceptation

**Stockage et version**

- **CA1 : Store 1.9.**
  - Un fichier 1.8 passe en 1.9 : `modeles` vaut `{}`, chaque ticket a `modele_id: null`. L'étape est idempotente ; une collection `modeles` déjà présente n'est pas touchée.
  - Un fichier 1.1 passe en 1.9 par toutes les étapes ; une mineure 1.10 est acceptée telle quelle ; le premier démarrage écrit en 1.9 ; un `modeles` qui n'est pas un objet est refusé sans réécrire le fichier.
- **CA2 : modèle de données.** `ModeleTache`, `EcheanceModele` et `Ticket.modele_id` se lisent (défauts compris) et s'écrivent ; chaque règle croisée de 3.1 est refusée avec son champ ; `jours` est remis à `null` hors `dans_n_jours`.
- **CA3 : version 1.2.0.** Manifeste, vitrine, `package.json` et `package-lock.json` valent 1.2.0 ; hassfest est vert ; `CHANGELOG.md` a une section `[1.2.0] - 2026-12-08` (Nouveautés, Changements, À savoir), lue par `paquet.notes("1.2.0", exiger_date=True)`.

**Gérer les modèles**

- **CA4 : créer et modifier.** Un parent crée un modèle (nom par défaut = titre, ordre en fin, version 1, `cree_par`) et le modifie (version + 1, nom vidé → titre, contenu remplacé en entier). Projet, groupe ou membre inconnu ou archivé (nouvelle référence) : refus avec le champ. Version périmée : `version_conflict`, rien ne change.
- **CA5 : ordonner, archiver, supprimer.**
  - `modele/ordonner` range les actifs ; une liste incomplète, en trop ou périmée est refusée (`conflict`) sans rien changer.
  - Archiver retire le modèle du menu et son bouton ; désarchiver le remet en fin de liste.
  - Supprimer est toujours permis : les tickets gardent leur `modele_id`, rien ne lève d'erreur (tableau, fiche, entités, événements, nouvelle application d'un autre modèle).
  - Supprimer un membre, un groupe ou un projet cité par un modèle (archivé compris) est refusé avec « … modèle de tâche … » ; les archiver reste permis.

**Déclencher un modèle**

- **CA6 : `chacun`.** Un ticket par membre visé, assigné à lui seul, sans groupe, dans l'ordre des membres, en fin de colonne À faire.
- **CA7 : `ensemble`.** Un seul ticket, assigné aux membres visés non sautés.
- **CA8 : `groupe`.** Un seul ticket, sans assigné, au groupe du modèle ; « C'est moi » le prend comme un ticket de groupe ordinaire.
- **CA9 : échéance.** Horloge figée, fuseau `Europe/Paris` : `aucune` (pas d'échéance), `aujourd_hui`, `demain`, `dans_n_jours` (3) donnent les bonnes dates **locales**, avec l'heure du modèle ; à 23:30 heure de Paris (22:30 UTC), « aujourd'hui » est la date de Paris ; au passage à l'heure d'hiver (25/10/2026), « demain » tombe le bon jour.
- **CA10 : le ticket créé.** Contenu copié du modèle au déclenchement ; nature du modèle, sinon celle du projet ; `cree_par` = le parent (nul et `cree_par_systeme: true` pour le système ; nul et faux pour un administrateur non lié) ; `modele_id` ; aucun lien vivant (modifier ou supprimer le modèle ensuite ne change aucun ticket) ; **une** publication pour tous les tickets ; un `_created` par ticket avec `modele_id` (nul pour les tickets ordinaires) ; « … vous confie » à un parent assigné, jamais à l'auteur ; une étoile par enfant quand un coup de main passe en Fait ; présent dans `todo`, les capteurs et le calendrier.
- **CA11 : membres et références.** Un membre archivé du modèle est ignoré ; aucun membre actif : `conflict`, rien n'est créé ; projet archivé, groupe archivé, modèle archivé : `conflict` avec le message de 3.3.3 ; `membres` et `echeance` remplacent ceux du modèle sans le modifier ; `membres` avec `pour: groupe`, ou un membre archivé donné explicitement : refus avec le champ.
- **CA12 : doublon (Q1).** Un membre qui a un ticket ouvert du même modèle est sauté, et le message le dit (« « Ranger son linge » créé pour Enfant 1. Enfant 2 a déjà le sien. ») ; tous sautés : rien n'est créé, pas d'erreur, message « Rien de créé : … » ; un ticket Fait, archivé ou d'un autre modèle ne bloque pas ; un ticket en Idées, En cours ou En attente bloque ; `groupe` : le ticket de groupe ouvert, pris ou non, bloque ; `ensemble` : seuls les membres déjà servis sont retirés.
- **CA13 : concurrence.** Deux déclenchements simultanés du même modèle (deux clients WebSocket ; un bouton et une action ; deux boutons) créent un seul ticket par membre ; la seconde réponse dit que tout le monde l'a déjà. Une modification à version périmée reçoit `version_conflict`.
- **CA14 : Annuler.** `modele/annuler` archive en une écriture les tickets donnés qui sont nés d'un modèle, non archivés et à la même version ; un ticket pris, déplacé ou modifié entre-temps, un ticket ordinaire, un ticket déjà archivé ou inconnu sont gardés et listés ; les autres tickets du tableau ne changent pas ; rien à archiver : ni publication ni écriture.

**Home Assistant**

- **CA15 : l'entité bouton.** Un modèle actif a son `button.kanban_modele_<slug>` sur l'appareil « Kanban », `unique_id` `modele_<id>`, attribut `modele_id` ; deux modèles de même nom donnent `…_2` ; renommé, son nom affiché suit et son `entity_id` reste ; archivé ou supprimé, l'entité et son entrée du registre disparaissent ; désarchivé, il retrouve son `entity_id` ; au démarrage, une entrée orpheline est retirée.
- **CA16 : appuyer.** `button.press` par un parent crée les tickets (comme `modele/appliquer` sans remplacement) ; sans utilisateur, en système ; par un enfant lié, la tablette, un lecteur, le Supervisor ou un membre archivé : `ServiceValidationError` (`non_autorise`), rien n'est créé ; un second appui ne crée rien de plus et ne lève pas d'erreur.
- **CA17 : l'action.** `kanban_familial.appliquer_modele` résout `modele` par identifiant, par entité (y compris un `entity_id` renommé) et par nom (ambiguïté refusée) ; accepte `membres` et `echeance` (`jours` obligatoire avec `dans_n_jours`, refusé sinon) ; renvoie `{modele_id, ticket_ids, membres_sautes, tickets_existants, message}` quand on le demande, rien sinon ; sans entrée chargée : `non_charge` ; traductions et icône présentes.

**API et droits**

- **CA18 : WebSocket.** 43 commandes, protocole 1. Schémas fermés, erreurs en français avec le champ ; réponses de 3.6. L'instantané porte `modeles` (liste complète pour un parent, `[]` sinon) ; les changements `modele` ne vont qu'aux abonnés parents, l'acteur étant recalculé à chaque publication ; un enfant et la tablette reçoivent les tickets nés d'un modèle, jamais le modèle.
- **CA19 : droits.** La matrice de 3.9 est tenue sur chaque voie (WebSocket, action, bouton, `todo`, écran partagé, carte murale) ; chaque refus laisse les données, les options et les publications inchangées ; `modele_id` est refusé par les schémas de `ticket/creer`, `ticket/modifier`, `create_ticket` et ignoré par `todo` ; `test_matrice_commandes.py` classe les 7 commandes parmi les écritures réservées aux parents.

**Panneau**

Les écrans suivent les maquettes `ModelesMobile.dc.html` et `ParametresModeles.dc.html` (textes, ordre des éléments, couleurs, tailles), aux écarts de la section 11 près.

- **CA20 : le bouton « Modèles » et la feuille.**
  - « Modèles » est visible pour un parent (lié, ou administrateur non lié), à gauche de « Nouveau ticket ». Au téléphone, les deux boutons ont leur libellé, sont en bas à droite et remplacent le « + » flottant.
  - Il est absent pour un enfant, pour la tablette (avec ou sans enfant choisi), pour un lecteur et dans les Paramètres. Il est aussi absent de la carte murale, même pour un parent (Q3).
  - La feuille « Ajouter depuis un modèle » a sa poignée, le lien « Gérer » et la consigne de la maquette. Elle liste les modèles actifs dans leur ordre, avec la vignette du picto, le nom, le résumé court et « Choisir… ».
  - Sans modèle, un état vide avec un lien vers les Paramètres. Un modèle inutilisable est grisé, avec sa raison. Le voile et Échap ferment la feuille, et le focus revient au bouton.
- **CA21 : un toucher et Annuler.**
  - Toucher une ligne envoie `modele/appliquer` une seule fois et ferme la feuille.
  - Le message sombre (`role="status"`, au-dessus des boutons du bas) montre le message du serveur, par exemple « « Ranger son linge » créé pour Léa et Inès. » ou « Rien de créé : Léa a déjà le sien. ». « Annuler » n'y figure que si au moins un ticket a été créé. Le message dure 8 secondes, suspendues au survol et au focus.
  - « Annuler » envoie `modele/annuler` avec les identifiants et versions reçus, puis affiche son message.
  - Les cartes créées par ce panneau portent la mise en valeur et la pastille « depuis un modèle » jusqu'à la prochaine application, « Annuler » ou un rechargement.
  - Une erreur s'affiche comme les autres.
- **CA22 : « Choisir… ».**
  - L'encadré remplace la liste dans la même feuille. Il contient le picto et le nom, « Pour chacun de » avec les puces (enfants actifs et membres du modèle, ceux du modèle cochés), puis l'échéance « Aujourd'hui / Demain / Aucune » (plus « Dans N j » pour un modèle de ce type), préréglée sur celle du modèle.
  - `groupe` n'a pas de choix de membres.
  - Le bouton principal se lit « Créer pour Léa et Inès ». Sans personne, il devient « Choisissez au moins une personne » et reste inactif.
  - L'appel n'envoie `membres` et `echeance` que s'ils ont changé. « Retour » revient à la liste sans rien créer.
- **CA23 : Paramètres › Modèles de tâches.**
  - C'est une sous-page, ouverte depuis les Paramètres et depuis « Gérer », avec le fil, le titre et l'introduction de la maquette.
  - La liste est ordonnée, avec une poignée, le résumé court et les avertissements, et « + Nouveau modèle » en bas.
  - Glisser une poignée, ou la déplacer aux flèches du clavier (avec annonce), envoie `modele/ordonner`.
  - La fiche du modèle, sous la liste, reprend les champs de la maquette dans son ordre :
    - picto, titre (qui est aussi le nom du bouton), « Pour qui » en trois segments avec leur aide, membres ou groupe ;
    - échéance (avec le nombre de jours), heure, projet, priorité, nature en deux segments, description ;
    - « En clair » à jour à chaque saisie ;
    - « Dans Home Assistant » avec l'`entity_id` réel du bouton.
  - « Enregistrer » crée, ou modifie avec la différence et la version. « Archiver » et « Désarchiver » suivent l'état du modèle. « Supprimer » demande une confirmation.
  - Les archivés sont repliés. Les erreurs s'affichent sous le champ fautif. Un conflit de version propose « Recharger ».
- **CA24 : « Enregistrer comme modèle ».**
  - L'action n'apparaît que dans la fiche d'un ticket existant, et pour un parent.
  - Elle ouvre la fiche du modèle en dialogue, préremplie selon 3.10.6.
  - L'enregistrement crée le modèle sans toucher au ticket.
- **CA25 : téléphone et accessibilité.**
  - À 390 × 844 : feuille du bas, boutons du bas ≥ 52 px, lignes ≥ 56 px, « Choisir… » et puces ≥ 44 px, aucun défilement horizontal. La page des Paramètres tient sur une colonne.
  - La feuille et les dialogues sont nommés ; les `radiogroup` (« Pour qui », « Échéance », « Nature ») ont des noms et `aria-checked` ; les puces utilisent `aria-pressed` ; les poignées sont nommées.
  - Le focus est rendu au bouton d'origine, et Échap ferme.
  - `accessibilite.test.ts` passe.

**Livraison**

- **CA26 : démonstration et captures.** Le faux serveur suit les règles (Q1, échéance, messages) ; les paramètres de 3.10.8 existent ; les captures de 9.2 sont dans `developpement/frontend/captures/P3-e/`, avec les prénoms d'exemple seulement.
- **CA27 : documentation.** Guides FR et EN (4.8, 8.1, 8.2, 8.3, 8.5, 8.6, 9.1) de même plan et mêmes images ; `developpement/README.md` et `frontend/README.md` à jour.
- **CA28 : bout en bout et CI.** Le contrôle « P3-e » de `fumee.spec.ts` passe sur HA 2026.11.3 ; la CI est verte ; couverture Python ≥ 97 % (lignes et branches), panneau ≥ 94 % lignes, 86 % branches, 91 % fonctions et instructions ; bundle identique sous Linux.

---

## 6. Plan technique

### 6.1 Ordre de réalisation

| # | Étape | Fichiers |
|---|---|---|
| 1 | Constantes (4.1) | `const.py` |
| 2 | Modèle : `EcheanceModele`, `ModeleTache`, `Ticket.modele_id` (4.2) ; tests | `models.py`, `tests/test_models_p3e.py` |
| 3 | Migration 1.9 ; tests de stockage adaptés (mineure 9, « 1.10 acceptée ») ; `test_storage_p3e.py` | `storage.py`, `tests/test_storage*.py` |
| 4 | Module pur `modeles.py`, avec ses tests **avant** le gestionnaire | `modeles.py`, `tests/test_modeles_calcul.py` |
| 5 | `Collection.MODELE` ; gestionnaire : chargement, CRUD, ordre, références, application, annulation (4.4) | `changements.py`, `manager.py` |
| 6 | Événements : `modele_id` dans `_created` | `evenements.py` |
| 7 | Droits (3.9) | `droits.py` |
| 8 | WebSocket (3.6) | `websocket.py` |
| 9 | Plateforme bouton (3.7) ; `PLATEFORMES` | `button.py`, `const.py` |
| 10 | Action (3.8) ; traductions, icônes | `services.py`, `services.yaml`, `translations/*.json`, `icons.json` |
| 11 | Tests Python (7.1) ; `pytest --cov`, `ruff check`, `ruff format --check` | `tests/` |
| 12 | Types et état (3.10.1) | `api/types.ts`, `etat/tableau.ts`, `etat/modeles.ts` |
| 13 | Notifications avec action (3.10.3) | `composants/kf-notifications.ts` |
| 14 | Bouton, feuille et « Choisir… » dans la feuille ; cartes mises en valeur (3.10.2 à 3.10.4) | `kf-entete.ts`, `kf-mobile.ts`, `kf-menu-modeles.ts`, `kf-carte.ts`, `kanban-familial-panel.ts` |
| 15 | Sous-page Paramètres › Modèles de tâches, poignées, fiche du modèle (3.10.5) | `kf-param-modeles.ts`, `kf-fiche-modele.ts`, `glisser/liste.ts`, `kf-parametres.ts` |
| 16 | Fiche ticket (3.10.6) | `kf-fiche.ts` |
| 17 | Textes et styles | `textes.ts`, `theme.ts` |
| 18 | Tests du panneau (7.2) ; `npm run lint`, `typecheck`, `test:couverture`, `build` (deux fois, même SHA-256) | `frontend/test/**`, `custom_components/kanban_familial/frontend/` |
| 19 | Démonstration (3.10.8) | `frontend/demo/` |
| 20 | Version 1.2.0 (3.11) | manifestes, `package.json`, `package-lock.json`, `CHANGELOG.md`, `tests/test_init.py`, `tests/test_entites_dynamiques.py`, `tests/test_paquet.py` |
| 21 | Bout en bout (3.11) | `e2e/tests/fumee.spec.ts` |
| 22 | Captures (9.2) | `frontend/captures/P3-e/` |
| 23 | Documentation (3.11) | `docs/guide/*.md`, `developpement/README.md`, `frontend/README.md` |
| 24 | Conception et brief commun (section 12) | `conception/conception.html`, `developpement/brief-commun.md` |

### 6.2 Esquisses

**Application, sans attente avant la publication** (`manager.py`) :

```python
async def async_appliquer_modele(self, modele_id, *, membres=None, echeance=None,
                                 cree_par=None, systeme=False, origine=None):
    modele = self.modele(modele_id)                 # ElementIntrouvable
    if modele.archive:
        raise ConflitEtat("Ce modèle est archivé.")
    plan = self._plan_application(modele, membres, echeance)   # contrôles, Q1 (pur + état)
    maintenant = self._maintenant()
    tickets = [self._ticket_depuis_modele(modele, cible, plan.echeance, maintenant,
                                          cree_par=cree_par, systeme=systeme)
               for cible in plan.cibles]            # validés, rien d'inséré encore
    for t in tickets:
        self._tickets[t.id] = t
    if tickets:
        self._publier([self._changement_ticket(Action.CREE, t, None) for t in tickets], origine)
        await self._async_sauver()
    return ResultatApplication(tickets=tickets, ...)
```

`_ticket_depuis_modele` calcule l'ordre en fin de colonne **en tenant compte des tickets déjà construits** dans la même application (sinon tous auraient le même ordre).

**Bouton** (`button.py`) :

```python
PARALLEL_UPDATES = 0

class BoutonModele(EntiteKanban, ButtonEntity):
    _attr_translation_key = "modele"

    def __init__(self, relais, modele):
        super().__init__(relais)
        self._modele_id = modele.id
        self._attr_unique_id = f"modele_{modele.id}"
        slug = slugify(modele.nom) or modele.id[:8]
        self.entity_id = f"button.{PREFIXE_ENTITE}_{PREFIXE_BOUTON_MODELE}_{slug}"
        self._attr_extra_state_attributes = {"modele_id": modele.id}

    async def async_press(self) -> None:
        contexte = self._context            # posé par button.press, lu avant toute attente
        acteur = await self._acteur(contexte)   # async_get_user, seule attente
        try:
            verifier_modele(acteur)
            await self.manager.async_appliquer_modele(
                self._modele_id, cree_par=acteur.membre_id, systeme=acteur.systeme,
                origine=acteur.origine(contexte))
        except KanbanError as err:
            raise vers_erreur_ha(err) from err
```

(`_acteur` est celui de `todo.py` : à extraire dans `entites.py` ou à dupliquer, au choix du développeur.)

**Filtrage des événements** (`websocket.py`, `_subscribe`) :

```python
def parent() -> bool:
    try:
        return modeles_visibles(requete.acteur())
    except _ERREURS_TRADUITES:
        return False

@callback
def sur_publication(publication):
    a_etoiles = any(c.collection is Collection.ETOILES for c in publication.changements)
    a_modeles = any(c.collection is Collection.MODELE for c in publication.changements)
    evenement = evenement_changements(
        manager, publication,
        visibles() if a_etoiles else None,
        modeles_visibles=parent() if a_modeles else True,
    )
    ...
```

### 6.3 Points d'attention pour le développeur

- **Invariant de concurrence.** Dans `modele/appliquer`, `modele/annuler`, l'action et le bouton : aucune attente entre l'acteur (après `async_get_user`) et l'appel du gestionnaire ; dans le gestionnaire, aucune attente avant `_publier`. Le doublon Q1 se vérifie sur l'état en mémoire, dans la même écriture que la création.
- **Une seule horloge** : `self._maintenant()` et `dt_util.as_local` ; jamais `date.today()`.
- **`modele_id`** n'entre dans aucun schéma client ; seule l'application le pose.
- **Tests à adapter** : mineure 8 → 9 et « 1.9 acceptée » → « 1.10 acceptée » dans `test_storage*.py` ; version 1.2.0 dans `test_init.py`, `test_entites_dynamiques.py` ; nombre de commandes (36 → 43) là où il est vérifié ; instantanés WebSocket comparés en entier (clé `modeles`) ; tickets comparés en entier (`modele_id`) ; plateformes chargées (`button` en plus) dans les tests d'entités et de déchargement ; `test_matrice_commandes.py` (classement).
- **Langue** : messages en français ; `hass.config.language` vaut `en` dans les tests.
- **Prénoms** : jeu neutre partout sauf `demo/`, `e2e/`, `docs/guide/` et les captures.

---

## 7. Tests attendus

### 7.1 Tests Python

Fixtures existantes (`hass`, `freezer`, `manager`, `famille`, `utilisateurs`, `ClientWS`, `appeler_action`, `telephones`, `evenements`), fuseau `Europe/Paris`, horloge au lundi 30/11/2026 à 10 h (`LUNDI_10H`). Modèle de référence : « Ranger son linge » (`chacun` Enfant 1, Enfant 2, aujourd'hui, Maison, coup de main).

| Fichier | Tests | CA |
|---|---|---|
| `test_storage_p3e.py` (nouveau) | 1.8 → 1.9 ; idempotence (y compris `modeles` déjà présent) ; 1.1 → 1.9 ; mineure 1.10 acceptée ; premier démarrage en 1.9 ; `modeles` qui n'est pas un objet : refus sans réécriture | CA1 |
| `test_models_p3e.py` (nouveau) | lecture et écriture de `ModeleTache`, `EcheanceModele`, `Ticket.modele_id` ; défauts ; chaque règle croisée de 3.1 (champ) ; `jours` remis à nul ; `pour` inconnu refusé | CA2 |
| `test_modeles_calcul.py` (nouveau, pur) | `echeance_de` : quatre types, heure, 23:30 à Paris, 25/10/2026 ; membres visés (ordre, doublons, archivés, inconnus) ; sautés `chacun`, `ensemble`, `groupe` (ouvert, Fait, archivé, autre modèle, Idées, En attente) ; chaque message de 3.4.5 et de 3.5 | CA9, CA12 |
| `test_modeles_manager.py` (nouveau) | créer, modifier, version, nom par défaut, références (inconnue, archivée, déjà présente) ; ordonner (succès, liste fausse) ; archiver, désarchiver (fin de liste) ; supprimer (tickets gardent `modele_id`, application d'un autre modèle, instantané) ; suppression de membre, groupe, projet refusée, archivage permis ; application `chacun`, `ensemble`, `groupe` × quatre échéances ; contenu copié, nature (modèle, projet), ordre croissant, `cree_par`, système, admin non lié ; **membre archivé ignoré** ; aucun actif, projet archivé, groupe archivé, modèle archivé ; remplacements ; doublon : un sauté, tous sautés, **Fait ne bloque pas** ; une publication ; modifier le modèle ensuite ne change pas les tickets ; annuler (archive les bons, garde les modifiés, ordinaires, archivés, inconnus ; rien ne change ailleurs ; rien à archiver : pas de publication) | CA4 à CA12, CA14 |
| `test_modeles_websocket.py` (nouveau) | les 7 commandes : schémas (clés en trop, types, bornes, `au_moins_un`), erreurs avec champ, réponses ; instantané : `modeles` pour un parent, `[]` pour enfant, tablette, lecteur ; événements `modele` reçus par un parent, pas par un enfant ni la tablette ; parent délié en cours d'abonnement : plus rien ; tickets nés d'un modèle reçus par tous avec `modele_id` ; 43 commandes, protocole 1 | CA18 |
| `test_modeles_droits.py` (nouveau) | par commande et par profil (parent lié, admin non lié : oui ; enfant lié, tablette sans et avec `au_nom_de`, lecteur, Supervisor, membre archivé : refus, données inchangées) ; action et bouton par profil, avec le système ; `modele_id` refusé par `ticket/creer`, `ticket/modifier`, `create_ticket` ; `todo` : un enfant coche son ticket né d'un modèle, ne peut rien déclencher | CA19 |
| `test_modeles_concurrence.py` (nouveau) | deux `modele/appliquer` simultanés (`asyncio.gather`, deux clients) ; bouton et action simultanés ; deux appuis ; application puis annulation puis application ; `modele/modifier` à version périmée ; ordonner pendant une création | CA13 |
| `test_bouton_modele.py` (nouveau) | naissance (`entity_id`, `unique_id`, appareil, attribut, icône `mdi:` ou du projet, nom émoji seul) ; deux noms identiques (`_2`) ; renommage (nom suit, `entity_id` reste) ; archivage et suppression (état et registre retirés) ; désarchivage (même `entity_id`) ; nettoyage au démarrage ; `button.press` avec contexte parent, système, enfant, tablette, lecteur, Supervisor, archivé ; second appui sans erreur ; entrée déchargée : `non_charge` | CA15, CA16 |
| `test_services_modele.py` (nouveau) | résolution par id, entité, `entity_id` renommé, nom (casse, accents), nom ambigu, inconnu ; modèle archivé ; `membres` et `echeance` (`jours` manquant, en trop, hors bornes) ; `membres` avec `groupe` ; réponse demandée ou non ; `non_charge` ; tablette refusée | CA17 |
| `test_evenements.py` (complété) | `_created` porte `modele_id` (nul pour un ticket ordinaire, une carte récurrente) | CA10 |
| `test_notifications.py` (complété) | application `chacun` avec un parent assigné : « … vous confie » à ce parent, rien à l'auteur ; `groupe` Parents : « Tâche à prendre » aux autres parents | CA10 |
| `test_etoiles_manager.py` (complété) | coup de main `chacun` fait par deux enfants : une étoile chacun | CA10 |
| `test_matrice_commandes.py` (complété) | 7 commandes classées dans `ECRITURES_PARENTS` avec un message minimal valide | CA19 |
| `test_storage*.py`, `test_init.py`, `test_entites_dynamiques.py`, `test_paquet.py`, `test_vitrine_hacs.py`, `test_traductions.py` | mineure 9 ; version 1.2.0 ; journal daté ; vitrine identique ; traductions et icônes du bouton et de l'action | CA1, CA3, CA17 |

### 7.2 Tests du panneau (Vitest, jsdom)

| Fichier | Tests | CA |
|---|---|---|
| `modeles-etat.test.ts` (nouveau) | `modelesActifs` (ordre, archivés exclus) ; `resumeCourt` et `resumeEnClair` (trois `pour`, quatre échéances, heure, ★ ou non, nature nulle lue sur le projet, membre archivé, personne ; jeu neutre) ; `brouillonDepuisTicket` (groupe, un et plusieurs assignés, aucun, échéance 0, 1, N, passée, absente) ; `champsModele` (`nom` = titre, nature explicite, étiquettes gardées), `difference` ; `avertissements` ; `deplacer` ; `membresProposes` ; `entiteBouton` (trouvé, renommé dans HA, absent) | CA22, CA23, CA24 |
| `etat-tableau.test.ts` (complété) | `modeles` de l'instantané (absent : `null`) ; changements `modele` appliqués par version, supprimés ; `modele_id` des tickets lu | CA18 |
| `notifications.test.ts` (nouveau) | notification d'information (`role="status"`, région à part), bouton d'action, durée, suspension au survol et au focus | CA21 |
| `menu-modeles.test.ts` (nouveau) | bouton visible pour parent et admin non lié (en-tête et paire du bas au téléphone, `aria-expanded`) ; absent pour enfant, tablette, lecteur, Paramètres ; feuille : titre, « Gérer », consigne, lignes ordonnées (vignette, nom, résumé court, « Choisir… » nommé) ; état vide et lien ; modèle grisé ; un toucher : un seul `modele/appliquer`, feuille fermée, message et « Annuler » ; « Annuler » : `modele/annuler` avec ids et versions, message ; tous sautés : « Rien de créé… », pas d'« Annuler » ; cartes créées mises en valeur avec « depuis un modèle », puis plus après « Annuler » ou la prochaine application ; erreur affichée ; voile, Échap et focus rendu | CA20, CA21 |
| `choisir-modele.test.ts` (nouveau) | encadré dans la feuille : préremplissage (membres proposés, échéance), segment « Dans N j » pour ce type, groupe sans puces, libellé « Créer pour … » et « Choisissez au moins une personne » inactif, charge envoyée (seulement ce qui change), « Retour » sans appel | CA22 |
| `parametres-modeles.test.ts` (nouveau) | ligne « Modèles de tâches › » des Paramètres et lien « Gérer » ; fil et retour ; liste (poignée, résumé, avertissements, `aria-current`) ; glisser au pointeur (événements simulés) et flèches du clavier avec annonce → `modele/ordonner` ; fiche : champs dans l'ordre de la maquette, segments « Pour qui » et « Nature », puces ou groupe, « Dans N jours » et nombre, heure désactivée sans échéance, « En clair » en direct, « Dans Home Assistant » (trouvé, absent, archivé) ; créer, modifier (différence, version, `nom` = titre), conflit de version, erreurs par champ, archiver, désarchiver, supprimer avec confirmation ; changer de modèle avec des modifications non enregistrées ; archivés repliés ; étiquettes gardées et retirables ; lien `ouvrir=modeles&modele=` | CA23 |
| `fiche-modele.test.ts` (nouveau) | « Enregistrer comme modèle » : parent en édition seulement (pas en création, pas pour un enfant) ; dialogue prérempli ; `modele/creer` ; ticket inchangé ; notification | CA24 |
| `carte-murale.test.ts` (complété) | aucun bouton « Modèles », même pour un parent (Q3) | CA20 |
| `mobile.test.ts` (complété) | à 390 × 844 : paire de boutons du bas pour un parent, « + » seul pour un enfant ; feuille du bas ; tailles des cibles ; pas de défilement horizontal ; Paramètres › Modèles sur une colonne | CA25 |
| `accessibilite.test.ts` (complété) | feuille et dialogues nommés, `radiogroup` « Pour qui », « Échéance », « Nature », puces `aria-pressed`, poignées et boutons nommés | CA25 |

---

## 8. Cas limites tranchés (du côté prudent)

| # | Cas | Décision |
|---|---|---|
| CL1 | Deux touchers rapides sur la même ligne | le panneau n'envoie qu'un appel ; le serveur, de toute façon, saute les membres déjà servis (Q1) |
| CL2 | Le modèle est modifié entre l'ouverture du menu et le toucher | le serveur applique le modèle de l'instant ; pas de version exigée |
| CL3 | « Annuler » après qu'un enfant a pris ou commencé son ticket | ce ticket est gardé, le message le dit |
| CL4 | « Annuler » après qu'un autre parent a archivé un des tickets | gardé (déjà archivé), sans erreur |
| CL5 | Modèle supprimé pendant que le menu est ouvert | `not_found`, message d'erreur ; le menu se met à jour par l'événement |
| CL6 | Ticket né d'un modèle supprimé ensuite | il garde `modele_id` ; ne bloque plus aucune application (le modèle n'existe plus) |
| CL7 | Ticket né d'un modèle, remis de Fait en À faire | il redevient ouvert et bloque de nouveau (Q1) |
| CL8 | Un parent déclenche un modèle `chacun` qui l'inclut | il reçoit son ticket, sans notification (il est l'auteur) |
| CL9 | Un parent passe en enfant ou est délié pendant que ses Paramètres sont ouverts | l'abonnement ne lui envoie plus les modèles ; ses commandes sont refusées |
| CL10 | Nom du modèle fait d'un seul émoji | `entity_id` avec les 8 premiers caractères de l'id |
| CL11 | Un utilisateur renomme l'`entity_id` du bouton dans HA | l'action le résout toujours par le registre (`unique_id`) |
| CL12 | Échéance « aujourd'hui » à 18:00, déclenchée à 20:00 | permise ; le ticket est en retard tout de suite (capteur `en_retard`) |
| CL13 | Application à 23:59:59, échéance « aujourd'hui » | date locale de cet instant ; la seconde suivante donne le lendemain |
| CL14 | Fichier modifié à la main : modèle `groupe` sans groupe, membre inconnu | refus `conflict` au déclenchement ; membre inconnu ignoré avec un avertissement |

---

## 9. Captures

### 9.1 Démonstration

Voir 3.10.8.

### 9.2 Captures (`developpement/frontend/captures/P3-e/`, PNG, prénoms d'exemple)

« Tablette » veut dire ici l'écran de 10 pouces **utilisé par un parent** (1280 × 800) : sur l'écran partagé, le bouton n'existe pas (Q2, Q3).

| # | Taille | Contenu | URL (relative à `npm run demo`) |
|---|---|---|---|
Chaque capture se compare à sa maquette (colonne « Maquette ») : même contenu, même ordre, mêmes textes, aux écarts de la section 11 près.

| # | Taille | Contenu | Maquette | URL (relative à `npm run demo`) |
|---|---|---|---|---|
| 1 | 390 × 844 | téléphone : la feuille « Ajouter depuis un modèle » (quatre modèles, « Gérer », « Choisir… »), les deux boutons du bas derrière le voile | `ModelesMobile` (état initial) | `/demo/?profil=parent&menu=modeles&narrow=1` |
| 2 | 390 × 844 | téléphone : le message « « Ranger son linge » créé pour Léa. Inès a déjà le sien. » avec « Annuler », la carte de Léa mise en valeur (« depuis un modèle ») | `ModelesMobile` (après un toucher) | `/demo/?profil=parent&appliquer=linge&narrow=1` |
| 3 | 390 × 844 | téléphone : « Rien de créé : Léa et Inès ont déjà le leur. » | `ModelesMobile` (second toucher) | `/demo/?profil=parent&appliquer=linge&fois=2&narrow=1` |
| 4 | 390 × 844 | téléphone : l'encadré « Choisir… » du linge (puces, échéance, « Créer pour … ») | `ModelesMobile` (« Choisir… ») | `/demo/?profil=parent&choisir=linge&narrow=1` |
| 5 | 390 × 844 | téléphone : Paramètres › Modèles de tâches (fil, liste à poignées) | `ParametresModeles` | `/demo/?profil=parent&ecran=parametres&ouvrir=modeles&narrow=1` |
| 6 | 1280 × 800 | tablette d'un parent : le bouton « Modèles » de l'en-tête et le dialogue ouvert | `ModelesMobile` (contenu de la feuille) | `/demo/?profil=parent&menu=modeles` |
| 7 | 1280 × 800 | tablette : le message avec « Annuler » et les cartes mises en valeur | `ModelesMobile` | `/demo/?profil=parent&appliquer=linge` |
| 8 | 1280 × 800 | Paramètres › Modèles de tâches : la liste et la fiche de « Ranger son linge » (Pour qui, membres, échéance 19:00, nature, description, « En clair », « Dans Home Assistant », Enregistrer, Archiver, Supprimer) | `ParametresModeles` | `/demo/?profil=parent&ecran=parametres&ouvrir=modeles&modele=linge` |
| 9 | 1280 × 800 | la fiche de « Préparer le cartable » avec l'avertissement « Tom est archivé » | `ParametresModeles` | `/demo/?profil=parent&ecran=parametres&ouvrir=modeles&modele=cartable` |
| 10 | 1280 × 800 | la fiche ticket et le dialogue prérempli par « Enregistrer comme modèle » | style `ParametresModeles` | `/demo/?profil=parent&modele-depuis=<ticket de démonstration>` |

La page des Paramètres est haute (la maquette fait 760 × 1320). La capture 8 se prend en pleine page (`--full-page` avec Playwright) pour que la fiche entière soit visible.

**Comment les produire** (outils déjà utilisés, rien à installer au système), comme en P3-d : Edge sans interface pour le bureau (`msedge --headless=new --window-size=1280,800 --virtual-time-budget=6000 --screenshot=<fichier> <URL>`) ; Playwright en local avec Edge pour le téléphone (`npx playwright screenshot --channel msedge --viewport-size "390,844" --wait-for-timeout 1500 "<URL>" <fichier>`, depuis `developpement/e2e/` après `npm ci`). Regarder chaque image : prénoms d'exemple seulement.

---

## 10. Risques

| # | Risque | Hypothèse et parade |
|---|---|---|
| R1 | Un satellite vocal ou une automatisation déclenche un modèle sans utilisateur, donc pour tout le monde dans la pièce (un enfant peut le dire à Assist) | règle existante des actions (système = parent, confirmée le 30/11/2026) ; les boutons ne sont pas exposés à Assist par défaut ; le guide (8.6) le dit |
| R2 | Le contexte lu dans `async_press` ne serait pas celui de l'appui | seul chemin : `button.press`, qui pose le contexte juste avant (`helpers/service.py`) ; test de chaque profil ; le bout en bout le vérifie dans une vraie HA |
| R3 | L'état du bouton change même quand l'appui est refusé (`_async_press_action` est `final`) | documenté : déclencher les automatisations sur `_created` avec `modele_id` |
| R4 | Une automatisation qui appelle `button.press` sur la tablette (compte de l'écran) est refusée | voulu (Q3) ; une automatisation sans utilisateur, elle, passe |
| R5 | Retour en 1.1.0 : modèles et `modele_id` perdus, boutons orphelins | écrit dans « À savoir » ; sauvegarde avant mise à jour ; nettoyage du registre au retour en 1.2.0 |
| R6 | Le nom anglais des autres actions et le nom français `appliquer_modele` | nom du brief gardé ; renommage possible avant la fusion (section 13) |
| R7 | Couverture : beaucoup de code neuf (gestionnaire, bouton, action, quatre composants) | tests de 7.1 et 7.2 par branche ; seuils inchangés |
| R8 | Bundle et empreinte changent avec la version | reconstruction, CI qui compare |
| R9 | Un panneau 1.1.0 resté ouvert reçoit `modele_id` et la collection `modele` | additif : ignorés (branche `default`) ; il ne reçoit d'ailleurs les modèles que s'il est parent ; bandeau « nouvelle version » (P3-c) |
| R10 | Les tests qui comparent l'instantané, les tickets ou les plateformes en entier | listés en 6.3 |
| R11 | Un modèle dont le projet est archivé n'est plus utilisable sans que personne le voie | avertissement dans les Paramètres et ligne grisée dans le menu ; refus clair au déclenchement |

**Non vérifiable sans vraie HA** (carte l06) :
- le bouton dans un vrai tableau de bord (carte « bouton » ou « tuile », `perform-action`), et son nom dans l'interface ;
- une étiquette NFC lue par l'app Companion sur un vrai téléphone, et l'automatisation du guide ;
- Assist : l'exposition du bouton, la phrase dans l'app (contexte du parent) et sur un satellite (sans utilisateur) ;
- l'action dans l'éditeur d'automatisations (sélecteur d'entité filtré, traductions, variable de réponse) ;
- les notifications d'assignation sur un vrai téléphone ;
- le menu sur la vraie tablette de 10 pouces et dans l'app Companion au pouce ;
- le chargement d'un vrai fichier 1.8 de la maison, et le retour arrière réel en 1.1.0 par HACS.

Le bout en bout vérifie, lui, l'installation depuis le zip, la migration d'un stockage neuf, la plateforme `button`, le contexte d'un appui réel et le refus de la tablette (3.11).

---

## 11. Écarts avec les maquettes (lues seulement, non modifiées)

Les maquettes `ModelesMobile.dc.html` et `ParametresModeles.dc.html` (commit c9d925d) font foi : elles priment sur la consigne « pas d'écran dédié » du brief. Écarts retenus, tous petits :

- **E1. Tablette et ordinateur.** Les maquettes ne montrent que le téléphone pour la feuille. Sur grand écran, le bouton se met dans l'en-tête, juste avant « + Nouveau ticket », et la feuille devient un dialogue de même contenu, ancré sous le bouton.
- **E2. « chacun » au lieu de « chacune ».** Le panneau ne connaît pas le genre des membres (3.10.1).
- **E3. Messages au pluriel.** La maquette écrit « … ont déjà le sien » ; le serveur écrit « ont déjà le leur ». La forme « « nom » créé pour … » est reprise telle quelle.
- **E4. Poignée accessible.** La maquette marque la poignée `aria-hidden` ; on en fait un bouton nommé qu'on déplace aux flèches du clavier, sinon la liste ne se réordonne pas sans souris.
- **E5. Étiquettes.** Elles n'ont pas de champ dans la fiche de la maquette. On les garde et on les montre en lecture, avec un « × » pour en retirer une (3.10.5).
- **E6. Nature.** La maquette n'a pas le choix « comme le projet » : une fiche neuve prend la nature du projet, et l'enregistrement en envoie toujours une.
- **E7. « Choisir… ».** La maquette propose « Aujourd'hui », « Demain » et « Aucune ». Un segment « Dans N j » s'ajoute seulement pour un modèle de ce type. Les puces montrent les enfants actifs et, en plus, les membres du modèle.
- **E8. Ce que la maquette ne montre pas** : les modèles archivés (repli sous la liste), l'état vide de la feuille, un modèle grisé, la confirmation de suppression, le texte « Dans Home Assistant » quand le bouton n'existe pas encore, et « (si vous lui exposez le bouton) » pour Assist, ajouté parce qu'un bouton n'est pas exposé par défaut (3.7).
- **E9. Pastille « depuis un modèle ».** Elle reste sur les cartes créées par ce panneau jusqu'à la prochaine application, « Annuler » ou un rechargement. La maquette ne dit pas combien de temps elle dure (3.10.3).

Écarts internes au lot, décidés ici : commande `modele/annuler` (au lieu de N `ticket/archiver`) ; modèles réservés aux parents jusque dans l'instantané ; `chacun` et `ensemble` sans groupe ; suppression d'un membre, groupe ou projet cité par un modèle refusée, archivage permis ; message en clair produit par le serveur ; `modele` de l'action résolu aussi par nom.

---

## 12. Mises à jour de la conception et du brief commun (à reporter dans la PR)

**`conception/conception.html`** :
1. Section 6 (modèle de données) : une table « Modèle de tâche » (`nom`, `contenu` = modèle de ticket, `pour`, `membres`, `echeance` relative, `ordre`, `archive`, `version` ; lot P3-e, stockage 1.9) ; ligne `modele_id` du ticket (« origine, sans lien vivant »).
2. Section des droits : « Modèles de tâches : parents seulement, sur toutes les voies ; ni envoyés aux enfants ni à la tablette ».
3. Section 9 (automatisations) : `button.kanban_modele_*`, `kanban_familial.appliquer_modele` et sa réponse, `modele_id` dans `_created`.
4. Section 10 : P3-e livré à la fusion, version 1.2.0.
5. Section 11 : Q1 à Q3 de P3-e restent « à confirmer ».

**`developpement/brief-commun.md`**, une puce « décidé le 08/12/2026 (lot P3-e, version 1.2.0) » : stockage 1.9 (`modeles`, `modele_id`) ; API 43 commandes, protocole 1 (`modele/creer`, `modifier`, `archiver`, `supprimer`, `ordonner`, `appliquer`, `annuler`) ; modèles filtrés aux parents ; bouton par modèle actif ; action `appliquer_modele` ; doublon vérifié dans la même écriture ; « Annuler » n'archive que les tickets nés d'un modèle et inchangés.

---

## 13. Questions pour l'utilisateur

Aucune question bloquante : Q1 à Q3 de P3-e ont leur repli, appliqué et à confirmer après la PR. Un point mineur, avec son repli :

- **Le nom de l'action.** Les quatre actions existantes sont en anglais (`create_ticket`, `move_ticket`…) ; le brief nomme la nouvelle `appliquer_modele`. *Repli appliqué :* le nom du brief. L'autre choix, `apply_template`, s'aligne sur les autres et se change sans coût avant la fusion.

---

## 14. Sources

**Home Assistant (documentation officielle)**
- Entité bouton (`async_press`, état = date du dernier appui posée par la classe de base, pas de sondage) : https://contributors.home-assistant.io/core/entities/button/ (redirigée depuis https://developers.home-assistant.io/docs/core/entity/button/)
- Actions : réponse (`SupportsResponse.OPTIONAL`, `call.return_response`, dictionnaire sérialisable en JSON, erreurs levées et jamais renvoyées), enregistrement dans `async_setup` par `async_setup_services`, `ServiceValidationError` : https://contributors.home-assistant.io/core/integrations/actions/ (redirigée depuis https://developers.home-assistant.io/docs/dev_101_services/)
- Registre des entités (`unique_id` qui ne change jamais, réglages de l'utilisateur gardés par le registre) : https://contributors.home-assistant.io/core/entities/registry/ (redirigée depuis https://developers.home-assistant.io/docs/entity_registry_index/)

**Home Assistant (code, venv de référence HA 2026.11.3)**
- `homeassistant/helpers/service.py`, l. 801-822 (`_with_context` pose le contexte juste avant la coroutine de l'entité) et l. 875-896
- `homeassistant/components/button/entity.py`, l. 66-74 (`_async_press_action`, `final` : état écrit, puis `async_press`)
- `homeassistant/components/intent/__init__.py`, l. 180-196 (Assist appuie sur un bouton par `button.press`, avec le contexte de l'intention)
- `homeassistant/components/homeassistant/exposed_entities.py`, l. 32-44 (`button` absent des domaines exposés à Assist par défaut)
- `homeassistant/helpers/storage.py` (lecture d'une mineure plus récente puis réécriture), vérifié en P3-d (analyse P3-d, 3.2)

**Projet**
- `developpement/brief-P3-e.md`, `brief-commun.md` ; analyses P3-d (forme, 3.2, 3.7), P3-a (modèle de ticket, règles), P2-a (entités, contexte, nettoyage du registre), P2-b (actions, références, événements, notifications), P4 (versions, couverture, bout en bout) ; `conception/conception.html`, sections 10 et 11 ; maquettes du lot `ModelesMobile.dc.html` et `ParametresModeles.dc.html` (commit c9d925d), et pour le style `FicheTicket.dc.html`, `Parametres.dc.html` ; `frontend/src/glisser/controleur.ts` (glisser du tableau) ; `storage.py` (contrat des mineures).
