# Analyse du lot P3-h : les envies proposées par les parents

Lot P3-h du Kanban familial, carte **d27** (envies proposées par les parents, chacune avec son prix en étoiles).
Analyse rédigée le 09/12/2026 sur la branche `p3h-envies-proposees`, tirée de `main` (intégration 1.3.0, stockage 1.10, protocole 1, 43 commandes WebSocket). Le lot P3-g (PR #19, 1.4.0, stockage 1.11, 44 commandes) n'était pas encore fusionné. **Mise à jour du 09/12/2026 :** la branche est rebasée sur `main` (6805a09), qui contient P3-g ; le stockage du lot est donc **1.12** (étape 1.11 → 1.12) et l'API compte **48 commandes**. La section 12 dit comment les conflits ont été résolus ; le reste du document est mis à jour en conséquence.

**Version cible : 1.5.0.** Fonction nouvelle avec une migration du stockage, donc une *minor* (règle SemVer du projet). Le stockage passe en **1.12** (étape 1.11 → 1.12, après l'étape 1.10 → 1.11 de P3-g). **HA de référence : 2026.11.3**, Python 3.14 ; Node 26 et npm 11 pour le panneau.

**Sources lues :**
- `CLAUDE.md`, `developpement/brief-commun.md` (en entier, résumé des échanges compris), `developpement/brief-P3-h.md`, `developpement/README.md`, `developpement/frontend/README.md` (plan), `docs/guide/guide-utilisateur.md` (sections 3.6 et 5.6) ;
- `conception/conception.html`, section 11 : la note « Décidé le 09/12/2026 (lot P3-h) », la note de P3-g, Q4 de P3-b (liste fixe, confirmée le 01/12/2026, que ce lot remplace) ;
- les analyses `P3-b.md` (envie, réservation, débit, remboursement, droits de la tablette, 3.3.2), `P3-e.md` (collection rangée, ordre, archivage, filtrage des parents, forme du document) ; le glossaire de `brief-P3-f.md` (Stars, My stars, Wish, Piggy banks) ;
- les maquettes du lot dans `conception/maquettes/project/` : `EnviesEnfant.dc.html`, `ParametresEnvies.dc.html`, `EnviesMobile.dc.html`, et `EtoilesA.dc.html` (P3-b) ; libellés relevés à la section 7 ;
- le code : `models.py` (`Envie`, `Ticket`, `ModeleTache`, `Reglages`, validateurs), `storage.py` (contrat, `migrer`, `KanbanStore`), `const.py`, `changements.py`, `manager.py` (`__init__`, `_initialiser`, `_charger`, `_serialiser`, `_references_membre`, `_async_ecrire_ticket`, `async_proposer_envie`, `async_modifier_reglages`), `websocket.py` (`_instantane`, `evenement_changements`, `_subscribe`, `envie/proposer`, réglages), `droits.py` (`verifier_envie`, `etoiles_visibles`, `verifier_modele`, `modeles_visibles`), `langues/` ; le panneau : `donnees/envies.ts`, `etat/etoiles.ts`, `etat/tableau.ts`, `composants/contexte.ts`, `kf-mes-etoiles.ts`, `kf-tirelire.ts`, `kf-a-valider.ts`, `kf-mobile.ts`, `kf-param-options.ts`, `kf-parametres.ts`, `socle/kanban-socle.ts`, `kanban-familial-panel.ts`, `textes/fr.ts`, `textes/en.ts` ; `e2e/playwright.config.ts` ; les tests `test_storage_p3f.py`, `test_matrice_commandes.py` ;
- le lot P3-g, extrait par l'orchestrateur (`analyse-P3-g.md`, `stat.txt`, `diff-code.patch`) ;
- le code de référence de HA : `homeassistant/helpers/storage.py` (section 14).

**Prénoms.** Le code, ses tests et `frontend/*.md` gardent le jeu neutre (Parent A, Enfant 1, Enfant 2… ; `tests/test_donnees_neutres.py`). Dans ce document, les exemples d'écran reprennent les maquettes (Claire, Léa, Tom, Inès), qui sont déjà des prénoms fictifs du dépôt.

**Pictos.** Pour éviter toute ambiguïté d'encodage, ce document désigne les emojis par leur point de code (par exemple U+1F4D6, livre ouvert). Le code les écrit tels quels, comme `donnees/envies.ts` aujourd'hui.

---

## 1. Contexte

L'utilisateur a demandé le 09/12/2026 : « Les enfants peuvent les saisir pour 5 étoiles, mais les parents pourront aussi en proposer avec un nombre d'étoiles choisi. Cette liste sera proposée aux enfants avant qu'ils ne choisissent d'en écrire une, si elle n'est pas vide. »

Aujourd'hui (P3-b), un enfant choisit parmi quatre envies fixes du panneau (histoire, dessert, film, parc) ou écrit « Une autre envie ». Toutes coûtent `prix_envie` (5 par défaut, de 1 à 20). Les étoiles sont réservées à la demande, débitées quand l'envie quitte Idées (le « oui » d'un parent), remboursées si elle est écartée, archivée ou supprimée.

| Décision qui s'applique | Source |
|---|---|
| Les parents tiennent une liste d'envies : titre, picto, prix de 1 à 50, cible (tous les enfants ou certains), case « Une seule fois » décochée par défaut ; ajouter, modifier, retirer, réordonner ; parents seulement | brief P3-h (Les règles) ; conception, section 11 (09/12/2026) |
| La liste remplace les quatre suggestions fixes ; la migration la préremplit avec elles, au `prix_envie` en vigueur, dans la langue de la famille | brief P3-h |
| L'enfant voit d'abord les envies qui le visent, triées par prix croissant ; vives si à sa portée, sinon ce qui manque, sans texte ; « J'ai une autre envie » en bas, au prix `prix_envie` ; liste vide pour lui : écriture directe | brief P3-h ; maquette `EnviesEnfant` |
| Circuit inchangé : réservation, oui (débit), non (remboursement), dans le panneau, sur le téléphone, par la notification existante ; l'envie demandée garde titre et prix du jour de la demande | brief P3-h ; P3-b (3.2) |
| « Une seule fois » : sortie à l'accord, pas à la demande (recommandé par le brief) | brief P3-h (Points d'attention) |
| Le prix d'une envie proposée vient du serveur, jamais du client | brief P3-h (Droits) |
| `prix_envie` renommé à l'écran « Prix d'une envie écrite par un enfant », nom technique inchangé | brief P3-h ; maquette `ParametresEnvies` |
| La carte murale suit le panneau ; boîte à idées fermée et étoiles en pause s'appliquent comme aujourd'hui | brief P3-h ; P3-b (Q1, 3.5) |
| Réponse à une demande : « Oui / Pas maintenant » (libellés du panneau), pas le « Oui / Non » des maquettes | brief P3-h (Les maquettes) |
| « Mes étoiles » (`EtoilesA`) mène désormais à cette liste | brief P3-h |
| Français et anglais pour tous les nouveaux textes ; les titres saisis par un parent ne se traduisent pas | brief P3-h ; P3-f (glossaire) |
| Protocole WebSocket 1 si le changement est compatible | brief P3-h ; brief commun |
| Une mineure du Store n'ajoute que des champs facultatifs avec défaut, étape idempotente, aucune valeur nouvelle dans une énumération existante | `storage.py` (contrat de P1-a) |
| La tablette reçoit les données de tous les enfants : filtrer n'y protégerait rien | P3-b, 3.3.2 ; `droits.etoiles_visibles` |
| Version 1.5.0 (manifeste, vitrine, `frontend/package.json` et son verrou, `CHANGELOG.md` daté du 09/12/2026), après 1.4.0 | brief P3-h |
| L'orchestrateur ne fusionne pas, ne crée ni tag ni release ; PR en brouillon tant qu'elle n'est pas rebasée sur un `main` qui contient P3-g | brief P3-h |

---

## 2. Périmètre

### 2.1 Dans le lot

| Domaine | Contenu |
|---|---|
| Modèle et stockage | Collection `envies_proposees` ; champ `proposee` dans l'`envie` d'un ticket ; migration 1.11 → 1.12 qui préremplit les quatre envies ; même préremplissage à la première installation |
| API WebSocket | `envie/proposer` étendu (`envie_proposee_id`) ; quatre commandes parents `envie_proposee/creer`, `envie_proposee/modifier`, `envie_proposee/archiver`, `envie_proposee/ordonner` ; clé `envies_proposees` de l'instantané ; collection `envie_proposee` des événements, filtrée par abonné |
| Règles serveur | Prix, titre et picto pris côté serveur ; « Une seule fois » archivée à l'accord, dans la même écriture ; refus d'une demande en double ; suppression d'un membre visé refusée |
| Panneau et carte murale | Écran « Choisis une envie » (tablette, téléphone de l'enfant, carte murale) ; tirelire et « Mes étoiles » qui y mènent ; section « Envies proposées par les parents » dans le bloc Étoiles des Options ; écran « Envies » du parent (téléphone et grand écran) avec « À répondre », la liste et l'ajout rapide ; renommage du prix des envies écrites |
| Langues | Textes FR et EN du panneau ; titres de préremplissage FR et EN côté serveur (`langues/`) ; idées du formulaire FR et EN |
| Tests | Python, panneau, bout en bout (`envies.spec.ts`) ; captures `developpement/frontend/captures/P3-h/` |
| Documentation | `CHANGELOG.md` 1.5.0, guides FR et EN, `developpement/README.md`, `frontend/README.md`, démonstration, conception (section 11, Q1 à Q9 de P3-h) |
| Version | 1.5.0 partout |

### 2.2 Hors du lot

| Sujet | Renvoi |
|---|---|
| Exposer la liste dans HA (attribut de capteur, action `ajouter_envie`, bouton) | Plus tard, sur demande (Q7) : P3-g réécrit les attributs des compteurs d'étoiles et `services.yaml` |
| Boutons « Oui / Pas maintenant » dans la notification d'envie (la maquette `EnviesMobile` les montre) | Plus tard (Q8), en réutilisant le mécanisme d'actions de notification de P3-g une fois fusionné |
| Revoir et restaurer les envies retirées (corbeille), suppression définitive | Plus tard ; « Annuler » juste après le retrait suffit (Q1) |
| Étiquette « nouvelle » de la maquette `EnviesMobile` | Écart assumé, sans valeur fonctionnelle (section 13) |
| Lien direct `/kanban-familial/envies` | Plus tard ; l'écran s'ouvre depuis « À valider » (Q9) |
| Changer le prix d'une envie déjà demandée | Jamais : elle garde son prix (brief) |
| Site de documentation (carte d24) | Autre session ; rebase si `docs/` a bougé |

---

## 3. Décisions et replis (à confirmer, Q1 à Q9)

Chaque choix ci-dessous est pris pour avancer ; il sera listé dans la PR et ajouté à la section 11 de la conception, « à confirmer ».

**Q1. Le modèle : une collection à part, un lien dans l'envie, un retrait qui archive.**
Choix : collection `envies_proposees` (identifiant stable `uuid4().hex`), et dans le ticket demandé `envie.proposee` = identifiant de l'envie d'origine (ou `null` pour une envie écrite). Le titre, le picto et le prix sont recopiés dans le ticket (titre, `picto`, `envie.prix`) le jour de la demande : ils sont figés. « Retirer » archive l'envie proposée (champ `archive`) au lieu de la supprimer : le lien d'une demande en attente reste lisible, « Annuler » la rétablit à sa place (l'`ordre` est gardé). Pas de suppression définitive dans ce lot.
Pourquoi : c'est le motif de P3-e (modèles), connu des tests et du panneau ; le lien sert à « Une seule fois » et à l'étiquette « Demandée ». Placer le lien dans `envie` et non sur le ticket évite la zone que P3-g modifie (`Ticket.verification`).
Repli : « Retirer » supprime définitivement ; « Annuler » recrée l'envie (nouvel identifiant).

**Q2. « Une seule fois » sort de la liste à l'accord ; deux enfants peuvent la demander en même temps.**
Choix : l'envie proposée cochée « Une seule fois » est archivée dans **la même écriture** que le débit d'une demande qui la vise (le ticket quitte Idées par n'importe quel chemin : « Oui », glisser, action HA). C'est la valeur **actuelle** de la case qui compte, pas celle du jour de la demande. Un refus (« Pas maintenant ») la laisse dans la liste. Si deux enfants l'ont demandée, les deux demandes restent en attente et un parent répond à chacune ; accorder la première retire l'envie de la liste, la seconde peut encore recevoir « Oui » ou « Pas maintenant ».
Pourquoi : aucune décision automatique sur l'argent d'un enfant ; un parent voit les deux demandes et tranche (il peut vouloir l'accorder aux deux, par exemple un film vu ensemble). Pas de verrou à la demande, qui bloquerait le second enfant pour une envie peut-être refusée au premier.
Repli : à l'accord, les autres demandes de la même envie « Une seule fois » sont écartées automatiquement, avec remboursement.

**Q3. Un enfant ne demande pas deux fois la même envie proposée tant que la première attend.**
Choix : refus `conflict` (« Tu l'as déjà demandée. ») si une envie réservée du même enfant pointe déjà vers la même envie proposée. La tuile montre « Demandée » et ne réagit pas. Les envies écrites librement restent sans limite (P3-b : deux propositions rapides font deux envies).
Pourquoi : un double toucher sur la tablette ne doit pas réserver deux fois le prix (jusqu'à 50 étoiles).
Repli : autoriser les demandes multiples, comme pour les envies écrites.

**Q4. Le préremplissage : les quatre envies d'avant, au prix en vigueur, dans la langue de la famille.**
Choix : quand la clé `envies_proposees` est absente (migration depuis 1.11 ou avant, première installation), on crée quatre envies : « histoire » (U+1F4D6), « dessert » (U+1F368), « film » (U+1F3AC), « parc » (U+1F6DD, toboggan, le picto actuel du code), dans cet ordre, `pour: tous`, `une_seule_fois: false`, prix = `reglages.prix_envie` (5 s'il est absent ou invalide, borné à 1..50). La langue est celle du serveur pour les notifications (`langues.langue_serveur(reglages.langue, hass.config.language)`) : `fr` ou `en` forcé ; « Comme Home Assistant » suit la langue du système, repli anglais. Les titres sont ceux du panneau aujourd'hui. Ensuite ce sont des données de la famille : changer la langue ne les retraduit pas.
Pourquoi : « rien ne change tant qu'un parent n'y touche pas » ; le serveur ne connaît pas la langue de profil de chaque parent, comme pour les notifications (Q3 de P3-f).
Repli : titres toujours en français.

**Q5. Qui reçoit la liste.**
Choix : un parent (lié, administrateur non lié) reçoit tout, retirées comprises ; l'écran partagé reçoit toutes les envies actives (le panneau ne montre que celles de l'enfant choisi, P3-b 3.3.2) ; un enfant au compte lié reçoit les envies actives qui le visent ; un lecteur, le Supervisor, un membre archivé, Assist : rien. Seuls les parents gèrent (y compris l'acteur système, mais aucune action HA n'est ajoutée).
Repli : la tablette ne reçoit que les envies visant au moins un enfant actif (pas de différence pratique).

**Q6. La demande passe par `envie/proposer`, étendue.**
Choix : un champ facultatif `envie_proposee_id`. Avec lui, `titre` et `picto` sont interdits et le serveur prend titre, picto et prix de l'envie proposée ; sans lui, la commande reste celle de P3-b (titre et picto obligatoires, prix `prix_envie`). Le protocole reste 1 : un panneau 1.4.0 encore ouvert continue de proposer des envies écrites.
Repli : une commande `envie/demander` séparée.

**Q7. Entités et automatisations : reportées.**
Choix : ni attribut, ni action, ni événement nouveaux. L'événement d'idée (`kanban_familial_ticket_created`) et la notification existante couvrent déjà la demande. P3-g réécrit les attributs des compteurs d'étoiles et `services.yaml` : ajouter maintenant multiplierait les conflits.
Repli (lot suivant) : attribut `envies` du capteur d'étoiles d'un enfant (titres et prix de sa liste) et action `ajouter_envie_proposee`.

**Q8. La notification d'envie ne change pas.**
Choix : même texte, même lien vers le ticket, sans boutons (la maquette `EnviesMobile` montre « Oui / Non » dans la notification : écart). Le titre est celui de l'envie proposée, le prix le sien.
Repli : boutons « Oui / Pas maintenant » au lot suivant, avec le mécanisme de P3-g.

**Q9. Où vivent les écrans.**
Choix :
- la gestion est une section du **bloc Étoiles des Options** (comme le dit le brief), visible quand les étoiles sont actives, avec le formulaire déplié sous la liste ; le picto se choisit avec le sélecteur existant (`kf-selecteur-picto`) ;
- l'écran « Envies » du parent (maquette `EnviesMobile`) s'ouvre par un bouton « Envies » en tête du bloc « À valider » (téléphone) et de l'écran « Idées à valider » ; « Gérer » ouvre les Paramètres sur la section ;
- la tirelire et « Mes étoiles » mènent à l'écran « Choisis une envie » ; le bouton de la tirelire montre la rangée du **prix le plus bas accessible** (envies de l'enfant et prix des envies écrites).
Repli : une sous-page Paramètres › Envies proposées, comme les modèles ; pas d'écran « Envies » du parent (il garde « À valider » et les Paramètres) ; la rangée de la tirelire montre `prix_envie`.

---

## 4. Modèle de données et migration

### 4.1 `EnvieProposee` (nouveau, `models.py`)

Dataclass figée, `kw_only`, sur le modèle de `ModeleTache`, avec `from_dict`, `as_dict`, `valider`.

| Champ | Type | Règle |
|---|---|---|
| `id` | str | `uuid4().hex`, validé par `_identifiant` |
| `titre` | str | 1 à `ENVIE_PROPOSEE_TITRE_MAX` = 100 caractères, espaces de bord retirés ; c'est le titre du ticket demandé |
| `picto` | str | obligatoire, `valider_picto` (un emoji ou `mdi:`) |
| `prix` | int | lu avec minimum 1 ; l'API borne à 1..`PRIX_ENVIE_PROPOSEE_MAX` = 50 (une valeur stockée au-delà reste lisible, comme `prix_envie`) |
| `pour` | `PourEnvie` (`tous`, `certains`) | énumération nouvelle, donc libre d'évoluer |
| `enfants` | tuple[str, ...] | `tous` : vide ; `certains` : 1 à 20 identifiants sans doublon (`_liste_ids(retirer_doublons=True)`) |
| `une_seule_fois` | bool | défaut `False` |
| `ordre` | float | rang choisi par les parents (départage à prix égal) |
| `archive` | bool | défaut `False` ; retirée de la liste |
| `version` | int | ≥ 1, incrémentée à chaque écriture |
| `cree_par` | str \| None | membre parent, `None` pour le préremplissage et l'acteur système |
| `cree_le`, `maj_le` | str | horodatages ISO (`_horodatage`) |

À la création et à la modification (manager, pas `from_dict`) : avec `certains`, chaque identifiant doit être un **enfant actif** (`invalid_format`, champ `enfants`, sinon) ; un enfant archivé ou passé parent ensuite reste dans la liste sans effet. Au plus `ENVIES_PROPOSEES_MAX` = 50 envies actives (`conflict` « 50 envies proposées au plus. »).

Constantes dans `const.py` : `PRIX_ENVIE_PROPOSEE_MAX`, `ENVIE_PROPOSEE_TITRE_MAX`, `ENVIES_PROPOSEES_MAX`, `ENVIE_PROPOSEE_ENFANTS_MAX` = 20.

**Visible pour un enfant** (une seule fonction, `envies_proposees.py`, réutilisée partout) : `not archive and (pour == tous or enfant_id in enfants)`. **Ordre d'affichage** pour l'enfant et sur le téléphone du parent : `(prix, ordre, cree_le, id)` croissants. Ordre de la liste des Paramètres : `(ordre, cree_le, id)`.

### 4.2 `Envie.proposee` (modifié, `models.py`)

`Envie` gagne `proposee: str | None = None` (identifiant, `_identifiant` si présent). `Envie.lire` ignore déjà les clés inconnues : une 1.4.0 relit un fichier 1.12 sans erreur (elle perd le champ en réécrivant). `as_dict` écrit toujours `"proposee"` (valeur `None` pour une envie écrite).

Aucune règle ne lie `proposee` à une envie existante : l'envie proposée peut être archivée, ou absente après un retour arrière. Le ticket reste valide.

### 4.3 Migration 1.11 → 1.12 (`storage.py`)

`STORAGE_MINOR_VERSION = 12`, avec la ligne de commentaire dans `const.py` : « 1.12 (lot P3-h) : collection envies_proposees, proposee des envies. »

Étape `_migrer_1_12(donnees, *, langue_systeme: str | None = None)`, idempotente et tolérante (même forme que `_migrer_1_10`) :
1. `donnees` qui n'est pas un dict : rendu tel quel ;
2. pour chaque ticket dont `envie` est un dict : `setdefault("proposee", None)` ;
3. si la clé `envies_proposees` est **absente** : elle reçoit les quatre envies de Q4 (`envies_proposees.initiales(prix, langue, maintenant)`), `langue = langue_serveur(reglages.get("langue", "auto"), langue_systeme)`, `prix` de `reglages.prix_envie` (entier ≥ 1, sinon 5, puis `min(prix, 50)`), `ordre` 1.0 à 4.0, `cree_le = maj_le` = maintenant (UTC), `version` 1 ;
4. une clé présente (même vide) est gardée : une famille qui a vidé sa liste la garde vide.

La langue arrive par un mot-clé de `migrer` : `migrer(majeure, mineure, donnees, *, langue_systeme=None)`. Seules les étapes listées dans `ETAPES_AVEC_LANGUE = frozenset({11})` le reçoivent ; les autres gardent leur signature à un argument. `KanbanStore._async_migrate_func` passe `self.hass.config.language` (le `Store` garde `hass` en attribut, section 14).

**Première installation** : `KanbanManager._initialiser` appelle la même fonction `initiales`, avec `langue_serveur("auto", hass.config.language)` et le prix par défaut 5.

**Chargement** : `_charger` lit `envies_proposees` avec l'aide `collection(cle, EnvieProposee.from_dict)` ; une clé absente d'un fichier déjà en 1.12 donne `{}` (comme `modeles`) : on ne repréremplit qu'à la migration. `_serialiser` écrit la clé.

**Retour arrière et retour** : une 1.4.0 relit la mineure 12, ignore la collection et `proposee`, et réécrit en 1.11 sans eux (les champs de P3-g restent) ; les envies en attente gardent leur prix et leur réservation. Revenir en 1.5.0 repasse par l'étape : la liste est préremplie à nouveau (les changements faits entre-temps sont perdus). À écrire dans le `CHANGELOG.md`.

### 4.4 Effet de « Une seule fois » (`manager.py`)

Dans `_async_ecrire_ticket`, juste après la création du lot (`lot = [self._changement_ticket(Action.MODIFIE, ticket, actuel)]`), un appel :

```python
lot.extend(self._sortir_envie_une_fois(actuel, ticket, maintenant))
```

La fonction rend une liste vide sauf si : `actuel.envie` est réservée et vise une envie proposée, le ticket quitte Idées par cette écriture (même condition que le débit), l'envie proposée existe, n'est pas archivée et a `une_seule_fois`. Elle met alors `archive=True`, `version+1`, `maj_le`, dans `self._envies_proposees`, et rend un `Changement(Collection.ENVIE_PROPOSEE, Action.MODIFIE, …)`. Pas d'`await` : même écriture, même publication. La condition est recalculée dans la fonction (pas de dépendance à la variable locale `debit`, que P3-g réécrit).

### 4.5 Rang d'une envie rétablie (`manager.py`, relecture P3-h)

« Retirer » garde `ordre`. « Annuler » (`archiver` avec `archive: false`) reprend ce rang s'il est libre parmi les envies actives. S'il est pris entre-temps (un ordre ou un ajout), l'envie rétablie s'insère avant l'envie active qui l'occupe, et la liste active est renumérotée 1, 2, 3… : seules les envies déplacées changent d'`ordre`, avec `version + 1` et `maj_le`. Le rétablissement et les décalages partent dans **une seule publication** (`_inserer_envie_retablie`), chacun filtré par profil comme tout changement `envie_proposee` (5.3).

---

## 5. API WebSocket

Protocole **1** inchangé. 44 + 4 = **48 commandes** depuis le rebase sur P3-g (43 + 4 = 47 avant). Toutes les écritures portent `version` quand elles visent un objet existant (`version_conflict` sinon).

### 5.1 `kanban_familial/envie/proposer` (étendue)

| Champ | Avant | Maintenant |
|---|---|---|
| `titre` | obligatoire, 1..200 | facultatif ; interdit avec `envie_proposee_id`, obligatoire sans |
| `picto` | obligatoire | idem |
| `projet` | obligatoire | inchangé (le panneau envoie `projetDevine(etat, "quotidien")`) |
| `envie_proposee_id` | absent | facultatif, identifiant |
| `au_nom_de` | tablette | inchangé |

Le schéma reste fermé ; la règle « exactement un des deux modes » est vérifiée dans le gestionnaire (`invalid_format`, champ `envie_proposee_id` ou `titre`). Réponse inchangée : `{ticket, etoiles}`.

Contrôles, dans cet ordre (`verifier_envie` d'abord, inchangée : non-enfant refusé, étoiles en pause et boîte fermée en `conflict`) :

| Cas | Erreur | Message (FR, côté serveur) |
|---|---|---|
| Envie proposée inconnue | `not_found` | « Cette envie n'existe pas. » |
| Envie archivée | `conflict` | « Cette envie n'est plus proposée. » |
| L'envie ne vise pas cet enfant | `unauthorized` | « Cette envie n'est pas proposée à Enfant 1. » |
| Le même enfant l'a déjà demandée, en attente | `conflict` | « Tu l'as déjà demandée. » (Q3) |
| Étoiles insuffisantes | `etoiles_insuffisantes`, `manque` | inchangé, sur le prix de l'envie proposée |

Le ticket créé : titre et picto de l'envie proposée, `envie = {membre, prix: envie.prix, etat: reservee, proposee: id}`, le reste comme P3-b (Idées, assigné à l'enfant, coup de main, fin de colonne). Lecture de l'envie proposée et publication dans la même section synchrone (pas d'`await` entre les deux).

### 5.2 Les quatre commandes de gestion (parents)

Droits : `droits.verifier_envies_proposees(acteur)` (section 5.4). Chaque écriture publie un changement `envie_proposee` et sauve.

| Commande | Charge utile | Réponse | Erreurs propres |
|---|---|---|---|
| `envie_proposee/creer` | `titre` (1..100), `picto`, `prix` (1..50), `pour` (`tous`, `certains`, défaut `tous`), `enfants` (liste d'ids, défaut `[]`), `une_seule_fois` (défaut `false`) | `{envie_proposee}` | `invalid_format` (picto, titre vide, `certains` sans enfant, enfant inconnu ou non actif, `tous` avec enfants) ; `conflict` au-delà de 50 actives |
| `envie_proposee/modifier` | `envie_proposee_id`, `version`, au moins un champ parmi ceux de `creer` | `{envie_proposee}` | `not_found`, `version_conflict`, `invalid_format` ; une envie archivée se modifie aussi (sans effet visible) |
| `envie_proposee/archiver` | `envie_proposee_id`, `version`, `archive` (défaut `true`) | `{envie_proposee}` | `not_found`, `version_conflict` ; `archive: false` au-delà de 50 actives : `conflict` |
| `envie_proposee/ordonner` | `ids` : la liste complète des envies actives, dans l'ordre voulu | `{envies_proposees}` (toutes) | `conflict` si la liste diffère de l'ensemble des actives (motif de `modele/ordonner`) |

`creer` place la nouvelle envie en fin d'ordre (`max(ordre) + 1`). `archiver` garde `ordre` ; « Annuler » reprend ce rang et, s'il est pris, décale les envies actives suivantes dans la même publication (4.5). `ordonner` réécrit `ordre` (1.0, 2.0…) et la version des seules envies déplacées. `pour: tous` vide `enfants` à l'écriture.

Le prix d'une envie demandée n'est jamais touché par `modifier` ou `archiver` (aucun lien vivant).

### 5.3 Instantané et événements

- `websocket._instantane` ajoute `"envies_proposees": [e.as_dict() for e in envies_proposees_visibles(acteur, manager)]` (liste triée par `ordre`). Un client qui ne connaît pas la clé l'ignore.
- `Collection.ENVIE_PROPOSEE = "envie_proposee"` dans `changements.py` (énumération interne, pas stockée).
- `evenement_changements` reçoit un paramètre de plus, `envie_visible: Callable[[EnvieProposee], bool] | None` (None : tout). Pour chaque changement `envie_proposee` : si l'objet après est visible, il part tel quel ; sinon, si l'objet avant l'était, il part en `supprime` avec `objet: null` ; sinon il est retiré. `_subscribe` recalcule l'acteur à chaque publication, comme pour les étoiles et les modèles (attrape `_ERREURS_TRADUITES` : rien de visible).
- Le panneau traite `envie_proposee` comme `modele` (`etat/tableau.ts`, garde de version) et considère une envie archivée comme absente côté enfant.

### 5.4 Droits

| Acteur | Lire la liste | Gérer (4 commandes) | Demander une envie proposée |
|---|---|---|---|
| Parent lié, administrateur HA non lié | tout, retirées comprises | oui | non (« Une envie se propose par un enfant. », P3-b) |
| Acteur système (automatisation) | sans objet | oui (aucune action n'est exposée, Q7) | non |
| Enfant au compte lié | ses envies actives | non : `unauthorized` « Seul un parent peut gérer les envies proposées. » | oui, celles qui le visent |
| Écran partagé, enfant choisi (`au_nom_de`) | toutes les actives | non, même message | oui, pour l'enfant choisi |
| Écran partagé sans enfant | toutes les actives | non, même message (ne suggère pas de choisir un enfant) | « choisissez d'abord l'enfant » (inchangé) |
| Lecteur, Supervisor, membre archivé | rien | message lecteur habituel | refus habituel |
| Assist | rien | `MSG_ASSIST` | refus habituel |

Dans `droits.py`, placées **juste après `verifier_envie`** (section « Étoiles et envies »), pas en fin de fichier :
- `MSG_ENVIES_PROPOSEES` près de `MSG_MODELE` ;
- `verifier_envies_proposees(acteur)` : même forme que `verifier_modele` ;
- `envies_proposees_visibles(acteur) -> Callable[[EnvieProposee], bool]` : parent, tout ; écran partagé, `not archive` ; enfant lié, `visible_pour(e, acteur.membre.id)` ; sinon, rien.

Suppression d'un membre : `_references_membre` compte aussi les envies proposées (archivées comprises) dont il est un enfant visé ou l'auteur ; `_references_en_clair(…, envies: int = 0)` ajoute « N envie(s) proposée(s) ». Refus `ConflitReference` comme pour les modèles (« Archivez-le plutôt »).

---

## 6. Panneau et carte murale

### 6.1 État et API (panneau)

- `api/types.ts` : `EnvieProposee` (champs de 4.1), `Envie.proposee?: string | null`, `Instantane.envies_proposees?: EnvieProposee[]`, `"envie_proposee"` dans l'union des collections.
- `api/client.ts` : `proposerEnvie(champs: {titre, picto, projet} | {envie_proposee_id, projet}, auNomDe?)`, `creerEnvieProposee`, `modifierEnvieProposee`, `archiverEnvieProposee(id, version, archive = true)`, `ordonnerEnviesProposees(ids)`.
- `etat/tableau.ts` : `enviesProposees: ReadonlyMap<string, EnvieProposee> | null` (`null` si le serveur n'envoie pas la clé), `appliquerEnvieProposee` (motif `appliquerModele`).
- `etat/envies.ts` (nouveau) : `enviesPour(etat, membreId)` (visibles, triées par prix), `enviesActives(etat)` (ordre des parents), `demandeEnCours(etat, membreId, envieId)` (ticket non archivé, `envie.etat === "reservee"`, `envie.membre === membreId`, `envie.proposee === envieId`), `prixLePlusBas(etat, membreId)` (minimum des prix de sa liste et de `prix_envie`), `resumeCibles(etat)` (« Inès voit 6 envies (de 2 à 12 étoiles)… »).
- `etat/etoiles.ts` : `envieDemandee` (par titre, P3-b) n'est plus utilisée par les tuiles ; la garder pour les envies écrites si un autre écran s'en sert, sinon la retirer.
- `donnees/envies.ts` : `ENVIES_SUGGEREES` devient `IDEES_ENVIES`, les huit idées du formulaire : `histoire` (U+1F4D6), `dessert` (U+1F368), `film` (U+1F3AC), `parc` (U+1F6DD), `gouter` (U+1F9C1), `jeu_video` (U+1F3AE), `pizza` (U+1F355), `copine` (U+1F9F8). `textes.donnees.envies` gagne les quatre nouveaux titres (FR et EN, `satisfies Record<IdEnvie, string>`). `PROJET_ENVIES` reste.

### 6.2 Écran enfant « Choisis une envie » (`kf-choix-envie.ts`, maquette `EnviesEnfant`)

Nouveau type d'écran plein : `EcranEnfant` gagne `{ type: "envies"; membreId: string }`. Ouvert par :
- le bouton « Proposer une envie » de la tirelire (au lieu de « Mes étoiles ») ;
- le bouton « Choisir une envie » de « Mes étoiles », qui remplace les quatre tuiles fixes.

Si la liste de cet enfant est vide, ces deux boutons ouvrent directement l'écriture libre (`{type: "idee", envie: true}`), dont le « Retour » ramène à « Mes étoiles » comme aujourd'hui.

Contenu (1280×800, fond du mode enfants) :
- en-tête : « Retour » (vers l'écran d'où l'on vient ; à l'étape d'écriture, vers la liste), titre « Choisis une envie », avatar, prénom, pastille du solde ;
- à gauche, « Ma tirelire » : nombre, grille d'étoiles (6 colonnes), « N mise(s) de côté », « Cette semaine : +N », puce « Un coup de main fini = 1 étoile » (composants de `kf-mes-etoiles` réutilisés) ;
- à droite, région « Les envies proposées par papa et maman » : grille de tuiles 3 colonnes (2 sur téléphone), défilante au-delà de six ; chaque tuile : picto (84 px), prix « N » + étoile, titre, rangée d'étoiles (pleines, de côté, manquantes) ;
  - à portée : vive, bouton ;
  - trop chère : grisée, `aria-disabled="true"`, pastille « encore N » avec une étoile en pointillé ; au toucher, rien ne part (le dialogue court de la maquette peut s'ouvrir avec « encore N » et « Retour ») ;
  - déjà demandée (`demandeEnCours`) : badge violet « Demandée », inerte ;
  - `aria-label` : « {titre}, N étoiles », plus « , demandée » ou « , il en manque M » ;
- en bas, bouton en pointillé « J'ai une autre envie » avec la puce du prix des envies écrites, `aria-label` « Une envie écrite coûte N étoiles » ; il ouvre `kf-idee-enfant` en mode envie (P3-b, inchangé) ;
- dialogue de confirmation : picto (150 px), titre, rangée d'étoiles (`aria-label` « Coûte N étoiles »), « Retour » et « Je la demande ! » (vert) ; l'envoi appelle `proposerEnvie({envie_proposee_id, projet})` ;
- succès : « Demandé ! », « Papa ou maman va dire oui. », rappel « N étoiles mises de côté », bouton « Retour à mes envies » ;
- erreurs : message du serveur dans le bandeau habituel (`informer`) ; `etoiles_insuffisantes` affiche « Il manque N étoiles. » (texte existant `mesEtoiles.insuffisantes`).

Un **parent** qui ouvre « Mes étoiles » d'un enfant voit le même écran en lecture : tuiles sans action, mention existante « Seul un enfant propose une envie, depuis son écran ou la tablette. ».

Boîte à idées fermée : les boutons qui mènent à l'écran disparaissent (P3-b, Q1) ; si l'écran est ouvert quand elle se ferme, les tuiles deviennent inertes et le texte « La boîte à idées est fermée. » (existant) s'affiche. Étoiles en pause : l'écran se ferme, comme « Mes étoiles » (`_ecranEnfantPermis`).

### 6.3 Tirelire et « Mes étoiles »

- `kf-tirelire.ts` : le bouton « Proposer une envie » garde son libellé ; sa rangée et son `aria-label` (`proposerLabel(prix, manque)`) utilisent `prixLePlusBas` (Q9) ; l'action devient `{type: "envies", membreId}` (nouvelle `ActionPanneau`).
- `kf-mes-etoiles.ts` : la section « Proposer une envie » garde son titre ; les quatre tuiles et « Une autre envie » sont remplacés par un bouton « Choisir une envie » (même rangée que la tirelire).

### 6.4 Paramètres : section « Envies proposées par les parents » (`kf-param-envies.ts`, maquette `ParametresEnvies`)

Dans `kf-param-options.ts`, bloc Étoiles (visible si `etoiles_actives`) :
- le libellé du prix devient « Prix d'une envie écrite par un enfant », son aide « Quand un enfant écrit sa propre envie (« J'ai une autre envie »). C'est l'ancien « Prix d'une envie ». » (bornes 1..20 inchangées) ;
- **à la fin de `_prixEnvie()`** (pas sur la ligne du `render` que P3-g modifie), l'élément `<kf-param-envies .ctx .appel>`.

Contenu de `kf-param-envies` :
- titre « Envies proposées par les parents », compte « N envie(s) » ou « liste vide » ; aide « Les enfants les voient d'abord, de la moins chère à la plus chère, avant d'écrire la leur. Liste vide : ils écrivent directement leur envie. À la mise à jour, la liste reprend les quatre envies d'avant, au même prix. » ;
- une ligne par envie active, dans l'ordre des parents : poignée (title « Glisser pour réordonner », glisser et flèches du clavier avec annonce `aria-live`, réutiliser `glisser/liste.ts` de P3-e), bouton « Modifier « X » » (picto 36 px, titre, avatars et « Tous les enfants » / « Léa seulement » / « Léa et Inès seulement », étiquette « une seule fois »), groupe de prix (`aria-label` « Prix : N étoiles ») avec − et + (1..50) qui envoient `modifier` avec la version, bouton « Retirer » (`aria-label` « Retirer « X » ») ;
- liste vide : « Aucune envie proposée. Les enfants écrivent directement la leur, à N étoiles. » ;
- résumé : « Inès voit 6 envies (de 2 à 12 étoiles), Léa 7 (de 2 à 12 étoiles). Une envie demandée garde son titre et son prix, même si vous les changez ensuite. » (un enfant sans envie : « Tom n'en voit aucune. ») ;
- après « Retirer » : message « « X » retirée de la liste. » avec « Annuler » (`archiver` avec `archive: false`) ;
- « + Ajouter une envie » ouvre le formulaire sous la liste ;
- formulaire, titre « Nouvelle envie » ou « Modifier « X » » :
  - « Des idées en un toucher » : « Idées : » puis les idées de `IDEES_ENVIES` dont le titre (dans la langue de l'écran) n'est pas déjà dans la liste ; « (une autre idée est déjà dans la liste) » / « (N autres idées sont déjà dans la liste) » ; un toucher remplit picto et titre ;
  - « Picto » : bouton (`aria-label` « Picto X : toucher pour changer ») qui ouvre `kf-selecteur-picto` ;
  - « Titre (ce que voit l'enfant) », exemple « Par ex. : Pizza maison le samedi » ;
  - « Prix (1 à 50) » avec − et + (défaut : `prix_envie`) ;
  - « Pour qui » (radiogroup) : « Tous les enfants » / « Certains », puis les enfants actifs en boutons `aria-pressed` ;
  - case « Une seule fois », aide « Elle sort de la liste une fois accordée. Sinon, elle reste. » ;
  - boutons « Ajouter l'envie · N étoiles » (ou « Enregistrer »), désactivé avec « Choisissez au moins un enfant » si « Certains » n'a aucun enfant ; « Annuler » ;
  - messages : « « X » ajoutée, à N étoiles. » ; « « X » enregistrée. Une demande déjà faite garde son ancien prix. ».

`version_conflict` : relecture de l'état et message habituel (« Quelqu'un d'autre vient de la modifier »).

### 6.5 Écran « Envies » du parent (`kf-envies-parents.ts`, maquette `EnviesMobile`)

`EcranEnfant` gagne `{ type: "envies-parents" }`, permis aux seuls parents (`_ecranEnfantPermis`). `ActionPanneau` gagne `{ type: "envies-parents" }`. Ouvert par un bouton « Envies » en tête du bloc « À valider » de `kf-mobile` et de l'écran « Idées à valider ».

Contenu :
- en-tête : « Envies », lien « Mes tâches » (retour) ; « Ce que les enfants peuvent s'offrir avec leurs étoiles. » ;
- « À répondre » avec son compte (`aria-label` « 1 envie à répondre » / « aucune envie à répondre ») : les tickets envie réservés, rendus avec `kf-ligne-a-valider` (« Envie d'Inès · 5 étoiles », « Oui » / « Pas maintenant » avec la confirmation existante) ; vide : « Rien à répondre pour l'instant. » ;
- « Envies proposées », « N envies », lien « Gérer » (ouvre les Paramètres et amène `kf-param-envies` à l'écran) ; « Triées par prix, comme sur la tablette. » ; lignes : picto, titre, « Tous les enfants · une seule fois », puce de prix ;
- bouton flottant « Ajouter une envie » : feuille du bas avec le formulaire de 6.4 en version compacte (idées, picto, « Titre de l'envie », « Prix », « Une seule fois », « Pour qui »), bouton « Ajouter · N étoiles, pour tous » / « …, pour Léa » / « Choisissez au moins un enfant » ; message « « X » ajoutée, à N étoiles. Léa et Inès la voient. » avec « Annuler » (archive).

Le formulaire est un composant partagé (`kf-formulaire-envie.ts`, attribut `compact`) entre 6.4 et 6.5.

### 6.6 Carte murale

Rien de propre à la carte : `KanbanSocle` porte les écrans `envies` et la tirelire ; l'écran `envies-parents` n'y est pas permis (compte d'écran). Les envies proposées arrivent par l'instantané du compte de l'écran (toutes les actives). Vérifier `kf-carte-murale.ts` : aucune modification attendue, sauf si une liste blanche de types d'écran y existe.

### 6.7 Textes (FR et EN)

Nouveaux espaces : `enfants.envies` (6.2), `parametres.envies` (6.4), `enviesParents` (6.5). Termes du glossaire P3-f : Wish, Stars, Piggy bank, Mum or Dad.

| Clé | Français | English |
|---|---|---|
| `enfants.envies.titre` | Choisis une envie | Pick a wish |
| `enfants.envies.tirelire` | Ma tirelire | My piggy bank |
| `enfants.envies.region` | Les envies proposées par papa et maman | Wishes from Mum and Dad |
| `enfants.envies.tuile(titre, n, etat)` | {titre}, N étoiles[, demandée \| , il en manque M] | {titre}, N stars[, requested \| , M more needed] |
| `enfants.envies.demandee` | Demandée | Requested |
| `enfants.envies.autre` | J'ai une autre envie | I have another wish |
| `enfants.envies.autreAide(n)` | Une envie écrite coûte N étoiles | A wish you write costs N stars |
| `enfants.envies.confirmer` | Je la demande ! | I'm asking for it! |
| `enfants.envies.coute(n, m)` | Coûte N étoiles[, il en manque M] | Costs N stars[, M more needed] |
| `enfants.envies.demande` | Demandé ! | Asked! |
| `enfants.envies.direOui` | Papa ou maman va dire oui. | Mum or Dad will say yes. |
| `enfants.envies.misesDeCote(n)` | N étoiles mises de côté | N stars set aside |
| `enfants.envies.retourListe` | Retour à mes envies | Back to my wishes |
| `enfants.mesEtoiles.choisir` | Choisir une envie | Pick a wish |
| `parametres.options.prixEnvie` | Prix d'une envie écrite par un enfant | Price of a wish written by a child |
| `parametres.options.prixEnvieAide` | Quand un enfant écrit sa propre envie (« J'ai une autre envie »). C'est l'ancien « Prix d'une envie ». | When a child writes their own wish ("I have another wish"). This was "Price of a wish". |
| `parametres.envies.titre` | Envies proposées par les parents | Wishes offered by parents |
| `parametres.envies.nombre(n)` / `vide` | N envie(s) / liste vide | N wish(es) / empty list |
| `parametres.envies.aide` | Les enfants les voient d'abord, de la moins chère à la plus chère, avant d'écrire la leur. Liste vide : ils écrivent directement leur envie. À la mise à jour, la liste reprend les quatre envies d'avant, au même prix. | Children see these first, from cheapest to most expensive, before writing their own. Empty list: they write their wish straight away. After the update, the list holds the four previous wishes, at the same price. |
| `parametres.envies.glisser` | Glisser pour réordonner | Drag to reorder |
| `parametres.envies.modifier(t)` / `retirer(t)` | Modifier « X » / Retirer « X » | Edit "X" / Remove "X" |
| `parametres.envies.prix(n)` | Prix : N étoiles | Price: N stars |
| `parametres.envies.tous` / `certains` / `seulement(noms)` | Tous les enfants / Certains / Léa et Inès seulement | All children / Some / Léa and Inès only |
| `parametres.envies.uneSeuleFois` / `uneSeuleFoisAide` | Une seule fois / Elle sort de la liste une fois accordée. Sinon, elle reste. | Once only / It leaves the list once granted. Otherwise, it stays. |
| `parametres.envies.listeVide(n)` | Aucune envie proposée. Les enfants écrivent directement la leur, à N étoiles. | No wishes offered. Children write their own, for N stars. |
| `parametres.envies.resume(...)` | Inès voit 6 envies (de 2 à 12 étoiles)… Une envie demandée garde son titre et son prix, même si vous les changez ensuite. | Inès sees 6 wishes (2 to 12 stars)… A wish already asked for keeps its title and price, even if you change them later. |
| `parametres.envies.retiree(t)` / `annuler` | « X » retirée de la liste. / Annuler | "X" removed from the list. / Undo |
| `parametres.envies.ajouter` / `nouvelle` | Ajouter une envie / Nouvelle envie | Add a wish / New wish |
| `parametres.envies.idees` / `ideesPrefixe` / `dejaLa(n)` | Des idées en un toucher / Idées : / (N autres idées sont déjà dans la liste) | One-tap ideas / Ideas: / (N other ideas are already in the list) |
| `parametres.envies.picto(p)` | Picto X : toucher pour changer | Picture X: tap to change |
| `parametres.envies.champTitre` / `exemple` | Titre (ce que voit l'enfant) / Par ex. : Pizza maison le samedi | Title (what the child sees) / E.g. Homemade pizza on Saturday |
| `parametres.envies.champPrix` | Prix (1 à 50) | Price (1 to 50) |
| `parametres.envies.pourQui` | Pour qui | For whom |
| `parametres.envies.boutonAjouter(n)` / `enregistrer` / `auMoinsUn` | Ajouter l'envie · N étoiles / Enregistrer / Choisissez au moins un enfant | Add the wish · N stars / Save / Choose at least one child |
| `parametres.envies.ajoutee(t, n)` / `enregistree(t)` | « X » ajoutée, à N étoiles. / « X » enregistrée. Une demande déjà faite garde son ancien prix. | "X" added, for N stars. / "X" saved. A wish already asked for keeps its old price. |
| `enviesParents.titre` / `bouton` | Envies | Wishes |
| `enviesParents.intro` | Ce que les enfants peuvent s'offrir avec leurs étoiles. | What the children can treat themselves to with their stars. |
| `enviesParents.aRepondre` / `aRepondreAria(n)` / `rien` | À répondre / N envie(s) à répondre, aucune envie à répondre / Rien à répondre pour l'instant. | To answer / N wish(es) to answer, no wish to answer / Nothing to answer for now. |
| `enviesParents.proposees` / `gerer` / `triees` | Envies proposées / Gérer / Triées par prix, comme sur la tablette. | Offered wishes / Manage / Sorted by price, as on the tablet. |
| `enviesParents.ajouterPour(n, qui)` | Ajouter · N étoiles, pour tous / pour Léa | Add · N stars, for everyone / for Léa |
| `enviesParents.ajouteeVue(t, n, noms)` | « X » ajoutée, à N étoiles. Léa et Inès la voient. | "X" added, for N stars. Léa and Inès can see it. |
| `donnees.envies.gouter` / `jeu_video` / `pizza` / `copine` | Choisir le goûter / Un quart d'heure de jeu vidéo / Pizza maison le samedi / Inviter une copine à la maison | Choose the afternoon snack / Fifteen minutes of video games / Homemade pizza on Saturday / Invite a friend over |

Pluriels et possessifs avec les aides existantes (`s(n)`, `poss`). `textes-residuels.test.ts` doit rester vert (aucun texte en dur dans les composants).

Côté serveur (`langues/contrat.py`, `fr.py`, `en.py`) : une méthode `envie_initiale(cle: str) -> str` pour `histoire`, `dessert`, `film`, `parc`, avec les titres actuels du panneau (FR : « Une histoire en plus ce soir », « Choisir le dessert », « Choisir le film du vendredi », « Sortie au parc avec papa ou maman » ; EN : « An extra story tonight », « Choose dessert », « Pick the Friday film », « A trip to the park with Mum or Dad »). À placer **à la fin** des classes, pas au milieu (P3-g y insère des méthodes).

---

## 7. Entités, actions, notifications

- Aucune entité, action ou événement nouveau (Q7). `services.yaml`, `translations/*.json`, `sensor.py` : inchangés.
- La notification d'envie (type idée, titre « Kanban · Envie à valider ») fonctionne telle quelle pour une envie proposée : `_message_envie(titre, prix, enfant)` lit le ticket (Q8).
- L'événement de création d'un ticket (`kanban_familial_ticket_created`) part comme pour toute envie. L'archivage automatique d'une envie « Une seule fois » ne publie aucun événement HA.

---

## 8. Critères d'acceptation

**Modèle et stockage**
- **CA1.** Un fichier 1.11 (ou plus ancien) migre en 1.12 : `envies_proposees` contient quatre envies (histoire, dessert, film, parc ; pictos actuels ; ordre 1 à 4 ; `pour: tous` ; `une_seule_fois: false`), chacune au `prix_envie` du fichier ; chaque `envie` de ticket a `proposee: null`. L'étape est idempotente et une liste déjà présente (même vide) est gardée.
- **CA2.** Les titres préremplis sont en anglais si la famille a choisi `en`, en français si `fr`, et suivent la langue du système en `auto` (repli anglais pour une langue sans dictionnaire). La première installation préremplit de la même façon, à 5 étoiles.
- **CA3.** Une mineure 1.13 est relue (champs inconnus ignorés) ; un fichier 1.12 mal formé (picto invalide, prix 0, `pour` inconnu, `certains` sans enfant) refuse le chargement sans réécrire le fichier.

**Gestion de la liste**
- **CA4.** Un parent crée une envie (titre, picto, prix 1..50, `tous` ou `certains` avec 1 à 20 enfants actifs, « Une seule fois ») ; elle arrive en fin d'ordre et tous les clients concernés la reçoivent par un seul événement.
- **CA5.** Un parent la modifie (dont le prix par − et +) avec la version attendue ; une version périmée donne `version_conflict` ; prix 0 ou 51, titre vide ou de plus de 100 caractères, picto invalide, enfant inconnu ou non actif, `certains` sans enfant : `invalid_format`, rien n'est écrit.
- **CA6.** « Retirer » archive l'envie (elle disparaît chez les enfants et du panneau), « Annuler » la rétablit à la même place (si une envie active a pris ce rang entre-temps, l'envie rétablie s'y insère et les suivantes sont renumérotées, `version + 1`, dans une seule publication, 4.5) ; au-delà de 50 envies actives, créer ou rétablir donne `conflict`.
- **CA7.** « Ordonner » prend la liste complète des actives ; une liste incomplète ou périmée donne `conflict`. À prix égal, l'enfant voit l'ordre des parents.
- **CA8.** Un enfant, l'écran partagé (avec ou sans enfant choisi), un lecteur et Assist ne peuvent pas utiliser les quatre commandes de gestion (`unauthorized`, messages de 5.4).

**Visibilité**
- **CA9.** L'instantané et les événements donnent : à un parent, toutes les envies, retirées comprises ; à l'écran partagé, toutes les actives ; à un enfant au compte lié, seulement les actives qui le visent ; à un lecteur, aucune. Une envie qui cesse de viser un enfant (retirée, ou cible changée) lui arrive comme supprimée.

**Demande**
- **CA10.** Un enfant (compte lié ou tablette) demande une envie proposée : le ticket créé dans Idées a le titre et le picto de l'envie, `envie.prix` = son prix, `envie.proposee` = son id ; ce prix est réservé ; aucun titre, picto ou prix envoyé par le client n'est accepté avec `envie_proposee_id`.
- **CA11.** Demander une envie inconnue (`not_found`), retirée (`conflict`), qui ne vise pas cet enfant (`unauthorized`), déjà en attente pour lui (`conflict`), ou trop chère (`etoiles_insuffisantes` avec `manque`) n'écrit rien.
- **CA12.** Modifier ou retirer l'envie proposée pendant qu'une demande attend ne change ni le titre, ni le picto, ni le prix réservé de la demande ; le parent peut toujours dire « Oui » ou « Pas maintenant ».
- **CA13.** « Oui » débite le prix figé ; « Pas maintenant » le rembourse ; l'envie proposée reste dans la liste, sauf si elle est cochée « Une seule fois » et que la réponse est « Oui » : elle est alors archivée dans la même publication que le débit, quel que soit le chemin qui fait quitter Idées (bouton, glisser, action HA).
- **CA14.** Deux enfants qui demandent la même envie « Une seule fois » ont deux demandes en attente ; après le « Oui » au premier, l'envie sort de la liste et la seconde demande peut encore recevoir « Oui » ou « Pas maintenant ».
- **CA15.** Une envie écrite (« J'ai une autre envie ») fonctionne comme en 1.4.0, au prix `prix_envie`, avec `proposee: null` ; un client 1.4.0 (sans `envie_proposee_id`) est toujours accepté.

**Panneau et carte murale**
- **CA16.** Sur la tablette, la carte murale et le téléphone d'un enfant, le bouton « Proposer une envie » de la tirelire et « Choisir une envie » de « Mes étoiles » ouvrent « Choisis une envie » ; les envies de cet enfant y sont triées par prix croissant ; à portée : vives ; trop chères : grisées avec « encore N » ; demandées : « Demandée » ; « J'ai une autre envie » en bas, avec le prix des envies écrites.
- **CA17.** Si aucune envie ne vise cet enfant, les mêmes boutons ouvrent directement l'écriture libre.
- **CA18.** Toucher une envie à portée ouvre la confirmation ; « Je la demande ! » envoie la demande, affiche « Demandé ! » et la tuile passe « Demandée » ; « Retour à mes envies » ramène à la liste.
- **CA19.** La rangée du bouton de la tirelire montre le prix le plus bas accessible à l'enfant (sa liste et le prix des envies écrites).
- **CA20.** Boîte à idées fermée : aucun bouton ne permet de demander une envie ; étoiles en pause : l'écran n'est pas accessible et se ferme s'il était ouvert.
- **CA21.** Dans Paramètres › Options, bloc Étoiles, le prix s'appelle « Prix d'une envie écrite par un enfant » et la section « Envies proposées par les parents » permet d'ajouter (avec les idées en un toucher), modifier, changer le prix par − et +, retirer avec « Annuler », réordonner à la souris, au doigt et au clavier, et montre le résumé par enfant.
- **CA22.** L'écran « Envies » du parent montre « À répondre » (« Oui » / « Pas maintenant ») et la liste triée par prix, avec « Gérer » et « Ajouter une envie » (feuille du bas, message avec « Annuler »).
- **CA23.** Tous les nouveaux textes existent en français et en anglais ; les titres saisis par un parent s'affichent tels quels dans les deux langues.

**Livraison**
- **CA24.** Version 1.5.0 dans le manifeste, la vitrine, `frontend/package.json` et son verrou ; `CHANGELOG.md` a une section `[1.5.0] - 2026-12-09` (au-dessus de `[1.4.0]`) ; les guides FR et EN décrivent la liste côté parent et côté enfant ; le scénario de bout en bout passe ; les seuils de couverture tiennent (Python 97 %, panneau 94/86/91).

---

## 9. Plan technique, fichier par fichier

Ordre de réalisation : modèle et stockage, manager, droits et WebSocket, tests Python, panneau (état, écrans, Paramètres), tests du panneau, démonstration, bout en bout et captures, documentation, version.

| # | Fichier | Changement |
|---|---|---|
| 1 | `custom_components/kanban_familial/const.py` | `STORAGE_MINOR_VERSION = 11` et sa ligne de commentaire ; `PRIX_ENVIE_PROPOSEE_MAX`, `ENVIE_PROPOSEE_TITRE_MAX`, `ENVIES_PROPOSEES_MAX`, `ENVIE_PROPOSEE_ENFANTS_MAX` (près de `PRIX_ENVIE_MAX`) |
| 2 | `models.py` | `PourEnvie` (StrEnum) ; `Envie.proposee` (lecture, `as_dict`) ; classe `EnvieProposee` **après `ModeleTache`** (pas juste après `Envie`, où P3-g insère `Verification`) |
| 3 | `envies_proposees.py` (nouveau) | `IDS_INITIALES` et pictos ; `initiales(prix, langue, maintenant) -> dict[str, dict]` ; `visible_pour(envie, enfant_id)` ; `cle_tri_enfant(envie)` ; aucune dépendance à HA (testable seul) |
| 4 | `langues/contrat.py`, `fr.py`, `en.py` | `envie_initiale(cle)`, en fin de classe |
| 5 | `storage.py` | `_migrer_1_12` ; `MIGRATIONS[12]` ; `ETAPES_AVEC_LANGUE` ; `migrer(..., *, langue_systeme=None)` ; `_async_migrate_func` qui passe `self.hass.config.language` ; docstring du module (contrat) |
| 6 | `changements.py` | `Collection.ENVIE_PROPOSEE` |
| 7 | `manager.py` | `self._envies_proposees` (`__init__`, `_initialiser`, `_charger`, `_serialiser`) ; `envies_proposees()`, `envie_proposee(id)` ; `async_creer_envie_proposee`, `async_modifier_envie_proposee`, `async_archiver_envie_proposee`, `async_ordonner_envies_proposees` (motif des modèles : validation, version, un `_publier`, `_async_sauver`) ; `async_proposer_envie(..., envie_proposee_id=None)` ; `_sortir_envie_une_fois` et son appel dans `_async_ecrire_ticket` (4.4) ; `_references_membre` (6e valeur) et `_references_en_clair(..., envies=0)` ; `verifier_donnees` couvre la collection |
| 8 | `droits.py` | `MSG_ENVIES_PROPOSEES`, `verifier_envies_proposees`, `envies_proposees_visibles`, après `verifier_envie` |
| 9 | `websocket.py` | docstring (48 commandes) ; schéma de `envie/proposer` (titre, picto facultatifs, `envie_proposee_id`) et contrôle « un seul mode » ; les quatre commandes `envie_proposee/*` **regroupées juste après `_envie_proposer`** ; `_instantane` ; `evenement_changements(..., envie_visible=None)` ; `_subscribe` (prédicat recalculé) |
| 10 | `manifest.json` (intégration et vitrine) | 1.5.0 |
| 11 | Tests Python (section 10.1) | nouveaux fichiers et mises à jour |
| 12 | `frontend/src/api/types.ts`, `api/client.ts` | 6.1 |
| 13 | `frontend/src/etat/tableau.ts`, `etat/envies.ts` (nouveau), `etat/etoiles.ts` | 6.1 |
| 14 | `frontend/src/donnees/envies.ts` | `IDEES_ENVIES` (8) |
| 15 | `frontend/src/textes/fr.ts`, `textes/en.ts` | 6.7 ; nouveaux espaces regroupés, plutôt en fin de leurs parents |
| 16 | `frontend/src/composants/contexte.ts` | `ActionPanneau` : `{type: "envies"; membreId}`, `{type: "envies-parents"}` |
| 17 | `frontend/src/socle/kanban-socle.ts` | `EcranEnfant` (deux types) ; `_ecranEnfantPermis` ; `_agir` (deux actions) ; `_ecranPlein` (deux blocs) ; `_demanderEnvie(envieId, membreId)` (motif `_envoyerEnvie`) ; aller vers l'écriture si la liste est vide ; styles importés |
| 18 | `frontend/src/composants/kf-choix-envie.ts` (nouveau) | 6.2 |
| 19 | `frontend/src/composants/kf-tirelire.ts`, `kf-mes-etoiles.ts` | 6.3 |
| 20 | `frontend/src/composants/kf-formulaire-envie.ts`, `kf-param-envies.ts` (nouveaux) ; `kf-param-options.ts` | 6.4 (import et élément dans `_prixEnvie()`) |
| 21 | `frontend/src/composants/kf-envies-parents.ts` (nouveau) ; `kf-a-valider.ts`, `kf-idees-a-valider.ts` | 6.5 (bouton « Envies ») |
| 22 | `frontend/src/kanban-familial-panel.ts` | « Gérer » : `_ouvrirParametres("")` puis amener `kf-param-envies` à l'écran |
| 23 | `frontend/src/styles/` (fichier de thème du lot, comme `theme-verification.ts` de P3-g) | tuiles, grille, badge, feuille du bas |
| 24 | `frontend/demo/donnees-demo.ts` | une liste de 7 envies (prix de 2 à 12, une « une seule fois », une « Léa seulement »), une demande en attente ; ouvertures `envies:<membre>`, `envies-parents`, `parametres:envies` pour les captures |
| 25 | Tests du panneau (section 10.2) | |
| 26 | `frontend/package.json`, `package-lock.json` | 1.5.0 ; bundle reconstruit (`npm run build`) |
| 27 | `e2e/tests/envies.spec.ts` (nouveau), `e2e/playwright.config.ts` (projet `fumee` : ajouter le fichier), `e2e/tests/captures.spec.ts` | 10.3 et 11 |
| 28 | `CHANGELOG.md`, `docs/guide/guide-utilisateur.md`, `docs/guide/user-guide.md`, `developpement/README.md`, `developpement/frontend/README.md` | section 11 |
| 29 | `conception/conception.html` | section 11 : Q1 à Q9 de P3-h « à confirmer » ; section 10 : P3-h en développement (à faire par l'orchestrateur ou le développeur, selon le brief commun) |

---

## 10. Tests attendus

### 10.1 Python

| Fichier | Tests | CA |
|---|---|---|
| `tests/test_storage_p3h.py` (nouveau) | étape seule : quatre envies, prix repris (5, 7, 20, absent → 5, 0 → 5), langue `fr` / `en` / `auto` + système `fr` / `de` (→ anglais), `proposee` ajouté, idempotence, liste vide gardée, entrées mal formées tolérées ; fichier 1.11 réaliste (avec les champs de P3-g : enfant soumis, ticket à vérifier, réglage) migré par HA (hass_storage, `minor_version == 12`, champs de P3-g intacts) ; fichier 1.1 jusqu'à 1.12 ; mineure 1.13 acceptée telle quelle ; premier démarrage ; fichier 1.12 mal formé refusé sans réécriture | CA1, CA2, CA3 |
| `tests/test_envies_proposees_manager.py` (nouveau) | créer, modifier, archiver, rétablir, ordonner ; bornes (prix 1 et 50, 0 et 51 refusés, titre 100/101, picto) ; cible (`tous` vide `enfants`, `certains` sans enfant, enfant inconnu, enfant parent, enfant archivé) ; 50 actives ; version périmée ; une publication par écriture | CA4 à CA7 |
| `tests/test_envies_proposees_websocket.py` (nouveau) | les quatre commandes de bout en bout ; instantané et événements par profil (parent, enfant lié visé et non visé, tablette, lecteur) ; changement de cible qui fait disparaître une envie chez un enfant (événement `supprime`) | CA4 à CA9 |
| `tests/test_envies.py` (P3-b, complété) | `envie/proposer` avec `envie_proposee_id` : ticket, prix, titre et picto du serveur ; mélange des deux modes refusé ; inconnue, retirée, non visée, en double, insuffisante ; tablette au nom de l'enfant ; envie écrite inchangée (`proposee: null`) | CA10, CA11, CA15 |
| `tests/test_envies_une_fois.py` (nouveau) | « Oui » archive l'envie « Une seule fois » dans la même publication que le débit, par `ticket/valider`, `ticket/deplacer` et l'action `move_ticket` ; « Pas maintenant » ne l'archive pas ; envie sans la case : reste ; case cochée après la demande : compte ; envie déjà retirée : rien ; deux enfants ; envie modifiée ou retirée pendant l'attente : prix et titre figés | CA12, CA13, CA14 |
| `tests/test_envies_proposees_droits.py` (nouveau) | `verifier_envies_proposees` et `envies_proposees_visibles` pour chaque profil (parent lié, admin non lié, système, enfant, écran avec et sans enfant, lecteur, Supervisor, archivé, Assist) | CA8, CA9 |
| `tests/test_matrice_commandes.py` | 48 commandes ; les quatre nouvelles dans `ECRITURES_PARENTS` | CA8 |
| `tests/test_langues.py` | `envie_initiale` pour les quatre clés dans chaque langue | CA2 |
| `tests/test_membres*` (selon le fichier existant des suppressions) | suppression d'un enfant visé par une envie proposée refusée, message « envie proposée » | 5.4 |
| `tests/test_storage*.py` existants, `test_paquet.py`, `test_init.py`, `test_entites_dynamiques.py` | mineure 11, version 1.5.0 ; comparer les `envie` sérialisées avec `proposee` | CA1, CA24 |

### 10.2 Panneau (Vitest)

| Fichier | Tests | CA |
|---|---|---|
| `test/envies-etat.test.ts` (nouveau) | `enviesPour` (cible, archivée, tri prix puis ordre), `demandeEnCours`, `prixLePlusBas`, `resumeCibles` ; `appliquerEnvieProposee` (création, version, suppression) | CA9, CA16, CA19 |
| `test/choix-envie.test.ts` (nouveau) | tuiles triées, vives, grisées avec « encore N », « Demandée » ; `aria-label` ; confirmation et envoi (`envie_proposee_id` seul) ; « J'ai une autre envie » ; parent en lecture ; boîte fermée ; anglais | CA16, CA18, CA20, CA23 |
| `test/mes-etoiles.test.ts` (P3-b, mis à jour) | bouton « Choisir une envie » ; liste vide → écriture directe | CA16, CA17 |
| `test/tirelire*.test.ts` (existant ou nouveau) | rangée du prix le plus bas ; action `envies` | CA19 |
| `test/parametres-envies.test.ts` (nouveau) | ajout avec idée, picto, prix, cible, « Une seule fois » ; bouton désactivé sans enfant ; − et + ; retirer et « Annuler » ; ordre au clavier et annonce ; résumé ; libellé renommé du prix | CA21, CA23 |
| `test/envies-parents.test.ts` (nouveau) | « À répondre », liste triée, « Gérer », feuille du bas et message avec « Annuler » | CA22 |
| `test/parametres-etoiles.test.ts` (existant) | libellé « Prix d'une envie écrite par un enfant » | CA21 |
| `test/textes-residuels.test.ts` | inchangé, doit passer | CA23 |

### 10.3 Bout en bout (`e2e/tests/envies.spec.ts`, projet `fumee`)

Sur l'instance de test, sans interface pour la mise en place :
1. un parent (WebSocket) crée « Choisir le film » à **3 étoiles**, « Une seule fois », pour tous ;
2. l'enfant a au moins 3 étoiles (correction `etoiles/corriger`) ;
3. dans le panneau, sur le compte de la tablette, on choisit l'enfant, on ouvre la tirelire, la tuile est vive, « Je la demande ! », « Demandé ! » ; la tuile affiche « Demandée » ;
4. dans le panneau du parent, « Idées à valider » montre « Envie de … · 3 étoiles » ; « Oui » ;
5. vérifier : solde de l'enfant diminué de 3, l'envie n'est plus dans la liste (Paramètres et tablette).

Le scénario tourne en français ; `langue.spec.ts` gagne une vérification du titre « Pick a wish » en anglais.

---

## 11. Captures et documentation

**Captures** dans `developpement/frontend/captures/P3-h/`, à comparer aux maquettes (page de démonstration, comme P3-e et P3-f) :

| Capture | Maquette |
|---|---|
| `envies-tablette.png` (1280×800) : liste, tuiles vives, grisées, « Demandée » | `EnviesEnfant` |
| `envies-confirmation.png`, `envies-demande.png` | `EnviesEnfant` |
| `envies-liste-vide.png` (écriture directe) | `EnviesEnfant` |
| `envies-telephone-enfant.png` (390×844) | `EnviesEnfant` (2 colonnes) |
| `parametres-envies.png`, `parametres-envies-formulaire.png` | `ParametresEnvies` |
| `envies-parent-telephone.png`, `envies-parent-ajout.png` | `EnviesMobile` |
| `envies-tablette-en.png`, `parametres-envies-en.png` | les mêmes, en anglais |

**Documentation :**
- `CHANGELOG.md` : `[1.5.0] - 2026-12-09` (Ajouté : envies proposées ; Modifié : « Prix d'une envie » devient « Prix d'une envie écrite par un enfant », la tirelire mène à la liste ; Stockage : 1.12, retour arrière décrit en 4.3).
- Guides FR (`docs/guide/guide-utilisateur.md`) et EN (`docs/guide/user-guide.md`) : tableau 3.6 (libellé renommé), section 5.6 réécrite (côté enfant : la liste, « J'ai une autre envie » ; côté parent : la section des Options, l'écran « Envies », « Une seule fois ») ; capture `05-05` remplacée si le jeu de captures du guide est régénéré. `test_docs_langue.py` vérifie la parité des deux guides.
- `developpement/README.md` (« Où en est le code », commandes, stockage 1.12), `developpement/frontend/README.md` (« Captures du lot P3-h », ouvertures de la démonstration).

---

## 12. Rebase sur P3-g

P3-g (PR #19) change 1.4.0, stockage 1.11, 44 commandes. Après sa fusion :

| Zone | Conflit attendu | Résolution |
|---|---|---|
| `const.py` | `STORAGE_MINOR_VERSION` et commentaire | 12 ; ligne « 1.12 (lot P3-h) » après celle de P3-g |
| `storage.py` | `_migrer_1_11` des deux lots, `MIGRATIONS` | renommer la nôtre `_migrer_1_12`, clé 12, `ETAPES_AVEC_LANGUE = {12}` ; garder celle de P3-g intacte |
| Tests de stockage | `test_storage_p3f.py` / `p3g` vérifient « mineure == 11 » et « 1.12 acceptée » | `test_storage_p3h.py` passe à 1.11 → 1.12, mineure 1.13 acceptée ; ajuster les assertions de mineure des fichiers plus anciens comme P3-g l'a fait |
| `models.py` | P3-g insère après `Envie` | `EnvieProposee` après `ModeleTache` ; `Envie.proposee` est une modification interne de la classe, à fusionner à la main si besoin |
| `manager.py` | `_async_ecrire_ticket` (P3-g insère `_verification_ecrite` avant `self._tickets[...]` et réécrit le bloc du débit) ; `__init__`, `_charger`, `_serialiser` | notre seul ajout est la ligne `lot.extend(self._sortir_envie_une_fois(...))` après la création du lot ; elle ne dépend pas de `debit`. Rejouer les tests de 10.1 (une seule fois) avec la vérification de P3-g active : un coup de main vérifié n'est pas une envie, aucun croisement |
| `websocket.py` | docstring (nombre), imports, `_instantane`, `evenement_changements`, `_subscribe` | 48 commandes ; garder les deux paramètres ; nos commandes restent groupées après `_envie_proposer` |
| `droits.py` | P3-g ajoute en fin de `_MESSAGES_PARENT` et en fin de fichier | nos ajouts sont après `verifier_envie` : pas de conflit attendu |
| `changements.py` | si P3-g ajoute une collection en fin d'énumération | garder les deux |
| `langues/*` | P3-g ajoute au milieu des classes et dans `_TITRES` | nos méthodes sont en fin de classe |
| `test_matrice_commandes.py` | 44 contre 47 | 48 |
| `test_paquet.py`, `test_init.py`, `test_entites_dynamiques.py` | versions 1.4.0 contre 1.5.0 | 1.5.0 |
| `textes/fr.ts`, `textes/en.ts` | P3-g ajoute `parametres.verification`, `verification`, `enfants.verification`, `enfants.felicitation.attente` | nos espaces sont distincts ; résoudre les virgules et accolades à la main ; `npm run typecheck` |
| `api/types.ts`, `api/client.ts` | ajouts voisins | garder les deux |
| `socle/kanban-socle.ts` | `EcranEnfant` (P3-g : `a-verifier`), `_ecranEnfantPermis`, `_ecranPlein`, styles | garder les trois nouveaux types ; l'ordre des blocs de `_ecranPlein` est sans effet |
| `kf-param-options.ts` | P3-g insère `<kf-param-verification>` après `this._prixEnvie()` dans `render` | notre élément est **dans** `_prixEnvie()` : la section des envies apparaît sous le prix, avant la vérification. Si l'utilisateur préfère l'ordre de la maquette de P3-g, déplacer l'appel ; sans effet sur les tests |
| `kf-tirelire.ts` | P3-g change la zone du total (pastille d'attente) | nos changements touchent le bouton « Proposer une envie » : morceaux séparés |
| `kf-mobile.ts` | P3-g ajoute un bloc `kf-a-verifier` | notre bouton est dans `kf-a-valider.ts` : pas de conflit attendu |
| `CHANGELOG.md` | deux sections du même jour | `[1.5.0]` au-dessus de `[1.4.0]` |
| Guides | P3-g ajoute 5.7 | notre texte est en 5.6 et 3.6 ; relire la numérotation |
| `frontend/package.json`, `package-lock.json` | version | 1.5.0 ; régénérer le verrou avec `npm install` plutôt que fusionner |
| Bundle `kanban-familial-panel.js` | toujours | ne jamais fusionner : reconstruire après le rebase |
| `developpement/README.md`, `frontend/README.md` | sections voisines | garder les deux |

Après le rebase : `pytest` complet, `npm test`, `npm run build`, bout en bout ; la PR ne sort pas du brouillon avant.

### 12.1 Rebase fait le 09/12/2026

Branche rebasée sur `main` 6805a09 (P3-g fusionné, PR #19). Conflits réels et résolution :

| Zone | Résolution |
|---|---|
| `const.py` | `STORAGE_MINOR_VERSION = 12` ; ligne « 1.12 (lot P3-h) » sous celle de P3-g |
| `storage.py` | `_migrer_1_11` de P3-g gardée intacte ; la nôtre devient `_migrer_1_12` (1.11 → 1.12) ; `MIGRATIONS[(1, 12)]` ; `ETAPES_AVEC_LANGUE = {(1, 12)}` ; docstring (retour arrière en 1.11, intégration 1.4.0) |
| `manager.py` | imports seulement (`EtapeVerif` de P3-g et `envies_proposees`). `_async_ecrire_ticket` a fusionné sans conflit : `_verification_ecrite` (P3-g) puis `_sortir_envie_une_fois` (P3-h), puis le débit. Une envie n'est jamais un coup de main (`etoiles.etoile_due` exige `envie is None`), donc jamais en attente |
| `websocket.py` | docstring : 48 commandes, paragraphes P3-g et P3-h |
| `droits.py` | `MSG_VERIFIER` et `MSG_ENVIES_PROPOSEES` |
| Tests de stockage (p1d à p3f, `test_storage.py`) | mineure courante 12 ; mineure future 1.13, construite par `_migrer_1_12(_migrer_1_11(...))` ; étape fictive 1.13 ; `NOUVELLES_CLES_1_7` avec les clés des deux lots |
| `test_storage_p3g.py` | un fichier 1.10 migre désormais en 1.12 ; premier démarrage en 1.12 |
| `test_storage_p3h.py` | décalé d'un cran (1.11 → 1.12, mineure future 1.13) ; le fichier 1.11 de départ porte les champs de P3-g (Enfant 1 soumis, `notifier_verification` faux, carte à vérifier), vérifiés intacts après la migration |
| `test_websocket_api.py`, `test_matrice_commandes.py` | 48 commandes |
| `test_manager_p1b.py` | les écritures des deux lots dans la liste paramétrée |
| `test_paquet.py`, `test_init.py`, `test_entites_dynamiques.py` | notes 1.4.0 (P3-g) et 1.5.0 (`**1.12**`, retour en 1.4.0) ; version 1.5.0 |
| `CHANGELOG.md` | `[1.5.0]` au-dessus de `[1.4.0]` ; stockage **1.12** depuis 1.11 ; retour arrière en 1.4.0 |
| Manifestes, `package.json`, verrou | 1.5.0 |
| `textes/fr.ts`, `textes/en.ts` | `parametres.verification` (P3-g) et `parametres.envies` (P3-h) côte à côte |
| `socle/kanban-socle.ts` | imports des trois écrans ; `EcranEnfant` avec `envies`, `a-verifier` et `envies-parents` ; styles `stylesVerification` et `stylesEnvies` ; permissions des deux lots ; rendu de `kf-coups-a-verifier` puis de `kf-envies-parents` |
| `kf-param-options.ts` | bloc Étoiles : « Envies proposées par les parents » sous le prix d'une envie écrite, puis « Coups de main à vérifier » |
| `kf-carte-murale.ts` | styles des deux lots |
| `demo/demo.ts`, `demo/faux-serveur.ts` | ouvertures des deux lots ; le faux serveur garde `retenus` (P3-g) et `uneSeuleFois` (P3-h) |
| `test/outils/enfants.ts` | options `membres` (P3-g) et `enviesProposees` (P3-h) |
| `e2e/playwright.config.ts` | projet `fumee` : `verification.spec.ts` et `envies.spec.ts` |
| `frontend/README.md` | sections des captures P3-g puis P3-h |
| Bundle | pris d'un côté pour finir le rebase, puis reconstruit (`npm run build`) |

Comportement croisé vérifié par des tests ajoutés après le rebase : `tests/test_envies_verification_p3h.py` (un « oui » en mode enfants à l'envie d'un enfant soumis débite et retire l'envie « Une seule fois » dans la même publication, sans attente ni étape de vérification ; l'étoile en attente ne se dépense pas, le refus dit « il en manque 1 ») et `frontend/test/envies-verification.test.ts` (« +1 » en attente et réservé coexistent dans la tirelire, prix le plus bas mesuré au disponible ; l'aperçu d'une carte en mode enfants se ferme à l'ouverture de « Choisis une envie », qui n'ouvre jamais d'aperçu).

---

## 13. Risques, écarts aux maquettes, questions ouvertes

**Risques**
- **Sérialisation de `envie`** : ajouter `proposee` change le dict de toutes les envies ; des tests P3-b qui comparent `{"membre", "prix", "etat"}` échoueront. Les mettre à jour, ne pas omettre la clé.
- **Concurrence** : `async_proposer_envie` lit l'envie proposée, le compte et écrit sans `await` entre les deux (invariant du projet). Le contrôle « déjà demandée » est dans la même section.
- **Migration avec langue** : `migrer` est appelée par les tests avec des constantes remplacées ; le mot-clé doit rester facultatif, et les étapes hors `ETAPES_AVEC_LANGUE` ne le reçoivent pas.
- **`hass.config.language` pendant la migration** : disponible (configuration du cœur chargée avant les intégrations) ; sinon `langue_serveur` retombe sur l'anglais. Le test « système `de` » couvre le repli.
- **Tablette et vie privée** : la tablette reçoit les envies de tous les enfants, comme leurs étoiles ; cohérent avec P3-b 3.3.2.
- **Nombre de tuiles** : au-delà de six, la grille défile ; vérifier le défilement tactile sur la carte murale (pas de geste de glisser concurrent).

**Écarts assumés aux maquettes**
- « Oui / Pas maintenant » au lieu de « Oui / Non » (brief).
- Notification sans boutons (Q8).
- Étiquette « nouvelle » d'`EnviesMobile` non reprise.
- Picto du parc : le toboggan actuel (U+1F6DD) au lieu de l'arbre (U+1F333) de la maquette, pour que rien ne change à la migration.
- Picto du formulaire : le sélecteur existant au lieu d'un bouton qui fait défiler les pictos.
- Prix de la maquette de 2 à 12 : la migration reprend le prix en vigueur (brief).
- La page `ParametresEnvies` répète l'interrupteur Étoiles en tête ; dans le panneau, la section vit sous cet interrupteur, dans le bloc existant.
- Tuile d'une envie trop chère (relecture, constat 6) : grisée comme dans `EnviesEnfant`, mais **activable** (`aria-disabled="false"`) : la toucher ouvre la confirmation courte « encore N » de la maquette, avec un seul « Retour ». Pas d'`aria-disabled="true"`, qui contredirait une tuile qui réagit ; son nom accessible dit ce qui manque (« Une sortie au parc, 12 étoiles, il en manque 3 »). Seules la tuile « Demandée » et celles vues par un parent sont inertes (`aria-disabled="true"`).
- « Annuler » après un réordonnancement (relecture, constat 7) : l'analyse gardait seulement `ordre` ; un rang pris donnait deux envies au même rang. L'envie rétablie s'insère et les suivantes sont renumérotées (4.5). Dans les Paramètres, un ordre **réussi** efface le message « Retirée » et son « Annuler » ; un ordre refusé les laisse.
- − et + d'une envie dans les Paramètres (relecture, constat 5) : pendant l'envoi d'un prix, les deux boutons de la ligne passent en `aria-disabled="true"` (grisés) et ignorent les touchers jusqu'à ce que l'état reçoive la version suivante, ou jusqu'au refus ; `disabled` aurait fait perdre le focus au clavier.

**Questions ouvertes** : Q1 à Q9 (section 3), toutes avec un repli ; aucune ne bloque.

---

## 14. Sources

- Store de HA : `homeassistant/helpers/storage.py` (branche `dev`), https://github.com/home-assistant/core/blob/dev/homeassistant/helpers/storage.py : « If the expected version and minor version do not match the given versions, the migrate function will be invoked with migrate_func(version, minor_version, config) » ; signature `async def _async_migrate_func(self, old_major_version, old_minor_version, old_data)` ; `Store.__init__` garde `self.hass`.
- Versions mineures du Store, rappelées par le blog des développeurs HA (« By introducing minor versions similar to that already offered by the storage helper… ») : https://developers.home-assistant.io/blog/2023/12/18/config-entry-minor-version/ (redirige vers contributors.home-assistant.io).
- Contrat de migration du projet : docstring de `custom_components/kanban_familial/storage.py` (P1-a) ; motif de P3-f (`test_storage_p3f.py`).
- Langue du serveur : `langues.langue_serveur` (P3-f, analyse P3-f et conception section 11).
