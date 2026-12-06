# Analyse du lot P3-d : la tâche récurrente qui n'apparaît que le jour prévu

Lot P3-d du Kanban familial, carte **d21** (tâche récurrente visible le jour même).
Analyse rédigée le 06/12/2026 sur la branche `p3d-recurrence-jour-meme`, tirée de `main` à cd958e4 (P1-a à P4 fusionnés, intégration 1.0.0, stockage 1.7).

**Version cible : 1.1.0** (et non 1.0.1 comme l'écrit encore `brief-P3-d.md`) : changement confirmé par l'utilisateur le 06/12/2026 et transmis par l'orchestrateur. C'est une fonction nouvelle avec une migration du stockage, donc une *minor* selon la règle SemVer du projet (`CHANGELOG.md`, `brief-commun.md`). **HA de référence : 2026.11.3**, Python 3.14, `pytest-homeassistant==2026.11.3` ; Node 26 et npm 11 pour le panneau.

**Sources lues :**
- `CLAUDE.md`, `README.md`, `developpement/README.md`, `CHANGELOG.md`, `developpement/brief-commun.md` (en entier, avec le résumé des échanges), `developpement/brief-P3-d.md` ;
- les analyses `P3-a.md` (en entier, avec les décisions de relecture 13 bis et 13 ter), `P2-b.md` (3.8, travail quotidien ; 3.10, notifications), `P4.md` (versions, paquet, couverture, bout en bout) ;
- dans `conception/conception.html` : la légende « Le jour même » de la section 5, la table « Règle de récurrence » (lignes `apparition` et `prochaine`), le travail du matin (section 9), la feuille de route (section 10) et Q1 à Q3 de P3-d (section 11) ;
- la maquette `FicheRecurrente.dc.html` (lue seulement) ;
- le code : `recurrence.py`, `manager.py` (chargement, génération, `_suivante`, création, modification, activation, aperçu), `models.py` (`RegleRecurrence`, `Ticket`), `storage.py`, `const.py`, `travail.py`, `diffusion.py`, `notifications.py`, `evenements.py`, `websocket.py` (commandes `recurrence/*`), `__init__.py` ; les tests `common.py`, `test_recurrence_manager.py`, `test_travail.py`, `test_storage*.py`, `test_donnees_neutres.py`, `test_guides.py` ; le panneau `etat/recurrence.ts`, `api/types.ts`, `kf-repeter.ts`, `kf-fiche.ts`, `kf-apercu.ts`, `kf-param-recurrences.ts`, `frontend/demo/`, `frontend/README.md` ; `e2e/tests/captures.spec.ts` ; `docs/guide/guide-utilisateur.md` (chapitre 6, 8.3, 8.4) ;
- le venv de référence : `homeassistant/util/dt.py` (`find_next_time_expression_time`) et `homeassistant/helpers/storage.py` (lecture d'une mineure plus récente).

**Prénoms.** Le code de l'intégration, ses tests, le code et les tests du panneau et `frontend/*.md` gardent le jeu neutre (Parent A, Parent B, Enfant 1, Enfant 2 ; `parent_a`, `enfant_1`…) : `tests/test_donnees_neutres.py` refuse Claire, Marc, Léa, Tom et Inès dans `custom_components/`, `tests/`, `frontend/src/`, `frontend/test/` et `frontend/*.md`. Ces cinq prénoms ne vont que dans `frontend/demo/`, `e2e/`, `docs/guide/` et les captures. Dans ce document, les exemples d'écran reprennent le brief (Léa, Tom).

---

## 1. Contexte

L'utilisateur a demandé le 06/12/2026 : « Quand on ajoute un ticket récurrent, il ne doit apparaître que le jour où il doit être fait, pas avant, pour ne pas tricher. » Depuis P3-a, la carte suivante naît au passage en Fait de la précédente, avec une échéance future : elle est au tableau, sur la tablette et dans les listes `todo` des jours à l'avance, et un enfant peut la faire avant l'heure.

| Décision qui s'applique | Source |
|---|---|
| Une option par règle, `apparition` : `le_jour_meme` (défaut) ou `des_que_faite` (P3-a inchangé) | brief P3-d ; brief commun (décidé le 06/12/2026) ; conception, section 6 |
| La carte est **créée** le jour même, pas créée puis cachée : avant son jour, elle n'existe nulle part (tableau, carte murale, `todo`, capteurs, calendrier, événements) | brief P3-d |
| Au passage en Fait (ou au saut, 3.7.3 de P3-a) : date suivante calculée comme en P3-a, puis la fin ; aujourd'hui → carte tout de suite ; plus tard → la règle retient la date attendue | brief P3-d |
| Minuit, heure locale de HA ; même passage au démarrage et au rechargement de l'entrée | brief P3-d ; conception, section 5 |
| Toutes les règles existantes passent en `le_jour_meme` ; une carte déjà créée pour une date future reste | brief P3-d |
| Qui la fait, modèle et règle : ceux du jour de la naissance | brief P3-d |
| Une seule carte ouverte à la fois ; entre le Fait et le jour attendu, seulement une date attendue | brief P3-d |
| Replis Q1 à Q3 de P3-d (« À votre tour » à 08:00 ; une seule carte, en retard, après un arrêt ; changement de mode) | brief P3-d ; conception, section 11 |
| Droits : `apparition` réglée par les parents seulement ; aucune voie ne fait naître la carte en avance | brief P3-d ; brief commun (Droits) |
| Version **1.1.0** (manifeste, vitrine, `package.json`, `CHANGELOG.md` daté du 06/12/2026) | message de l'orchestrateur, confirmé par l'utilisateur le 06/12/2026 |
| Une mineure du Store n'ajoute que des champs facultatifs avec défaut, chaque étape idempotente, jamais une valeur d'énumération existante | `storage.py` (contrat de P1-a) |
| Travail quotidien à 08:00 fixe, rattrapage au démarrage, relance seulement après 08:00, drapeau d'idempotence | analyse P2-b, 3.8 ; `travail.py` |
| Une carte générée par un geste notifie tout de suite, même la nuit (pas d'heure calme) | analyse P3-a, CL11 |

---

## 2. Périmètre

### 2.1 Dans le lot

1. **Modèle et Store 1.8** : `apparition` et `attendue_le` de la règle, `annonce_differee` du ticket, migration 1.7 → 1.8 (section 4).
2. **Gestionnaire** : la carte suivante attendue au lieu d'être créée, la naissance des cartes attendues, l'annonce différée, la création, la modification (recalcul, changement de mode, fin), l'arrêt et la reprise, le retour de Fait, la réparation après un retour arrière (section 3).
3. **Travail planifié** : la minuterie de minuit et le rattrapage, ajoutés à `travail.py` ; l'annonce à 08:00 (section 3.4).
4. **Notifications** : « À votre tour » différée à 08:00 pour une carte née par le passage de nuit (section 3.5).
5. **API WebSocket** : `apparition` dans `recurrence/creer` et `recurrence/modifier`, `attendue_le` et `apparition` dans les règles, `attendue` dans l'aperçu ; 36 commandes, protocole 1 (section 3.8).
6. **Panneau** : le choix « Quand la carte apparaît-elle ? », le résumé en clair, « Prochaine … (apparaît ce jour-là) » dans la fiche, l'aperçu et les Paramètres, le recalcul de la prochaine carte, la page de démonstration et les captures (section 3.9).
7. **Version 1.1.0** et documentation : `CHANGELOG.md`, guides FR et EN, `developpement/README.md`, `frontend/README.md` ; bout en bout ajusté (section 3.10).
8. **Tests** Python et panneau, couverture au-dessus des seuils, bundle reconstruit et identique sous Linux.

### 2.2 Hors lot

| Élément | Où |
|---|---|
| Réglage de l'heure de naissance (autre que minuit) ou de l'heure d'annonce (autre que 08:00) | non demandé ; minuit et 08:00 sont décidés |
| Dates futures dans `calendar.kanban_echeances` ou un calendrier de prévisions | décidé en P3-a (3.8.3) : non |
| Éditer une règle depuis les Paramètres (hors fin d'une règle terminée) | non demandé ; voir R3 et la question de la section 13 |
| Confirmation des replis Q1 à Q3 (P3-d) et Q1 à Q3 (P3-a) | l'utilisateur, après la PR |
| Fusion, tag `v1.1.0`, release | session de pilotage (brief P3-d, « Après la PR ») |
| Mise à jour du Kanban de suivi et du cockpit, correction des briefs de `main` | orchestrateur et pilotage |

---

## 3. Choix argumentés

### 3.1 Les noms et la forme des nouveaux champs

| Champ | Où | Type, défaut | Rôle |
|---|---|---|---|
| `apparition` | règle | `"le_jour_meme"` \| `"des_que_faite"`, défaut `le_jour_meme` | le mode choisi par le parent |
| `attendue_le` | règle | date seule (`AAAA-MM-JJ`) ou `null`, défaut `null` | la date **prévue** de la prochaine carte, pas encore créée |
| `annonce_differee` | ticket | booléen, défaut `false` | « À votre tour » reste à envoyer à 08:00 (3.5) |

**`attendue_le`, une date seule.**
- Le suffixe `_le` suit le modèle (`relance_le`, `fait_le`, `archive_le`, `terminee_le`) ; `relance_le`, comme lui, est une date sans heure.
- L'heure est celle du modèle (`modele.heure`), lue à la naissance : la stocker deux fois créerait un écart si le parent change l'heure entre-temps.
- **Le membre estimé n'est pas stocké.** Le brief veut que qui la fait se calcule au moment où la carte naît, avec les membres actifs ce jour-là. Un membre stocké serait faux dès qu'un parent change la rotation, et il faudrait le recaler partout. L'aperçu l'estime à la demande (`recurrence.qui_de` avec `dernier_membre` et les membres actifs du moment), comme « prochaine » en P3-a.
- `derniere_date` et `dernier_membre` gardent leur sens de P3-a : la date et le membre **prévus de la dernière carte créée**. Le numéro de la carte attendue est `derniere_occurrence + 1`, calculé.

**Invariants** (tenus par le gestionnaire, pas contrôlés au chargement, comme les autres règles croisées) :
- `attendue_le` n'est non nul que pour une règle **active** ; arrêter, terminer ou supprimer l'efface ;
- `attendue_le` non nul veut dire : « la carte `derniere_occurrence + 1` naîtra à cette date ». Il n'empêche pas qu'une ancienne carte soit rouverte (Q3 de P3-a, 3.6.6).

### 3.2 Une migration explicite 1.7 → 1.8

**Décision : une étape `_migrer_1_8`, et `STORAGE_MINOR_VERSION = 8`.**

```python
def _migrer_1_8(donnees):
    """1.7 -> 1.8 (idempotente) : apparition des tâches récurrentes (lot P3-d)."""
    recurrences (dict) : pour chaque règle (dict) :
        setdefault("apparition", "le_jour_meme")
        setdefault("attendue_le", None)
    tickets (dict) : pour chaque ticket (dict) :
        setdefault("annonce_differee", False)
```

Pourquoi une étape, alors qu'une lecture par défaut (champ absent = `le_jour_meme`) suffirait pour les données :
- **c'est le contrat du projet** (`storage.py`, en tête) : tout changement de format est une mineure avec son étape idempotente, et chaque lot l'a suivi depuis P1-b. Les tests de stockage vérifient la mineure courante et l'acceptation de la mineure suivante ;
- **le fichier dit ce qu'il contient** : un fichier 1.8 a toujours les trois champs, et un retour à 1.0.0 sait (par la mineure) qu'il relit un fichier plus récent ;
- **la version 1.1.0 est une *minor*** : la règle SemVer du projet (« une fonction ou une migration du stockage donne une *minor* ») est respectée. La tension avec la 1.0.1 imposée au départ par le brief a disparu avec la confirmation de l'utilisateur du 06/12/2026 ;
- **le contrat de compatibilité tient** : `apparition` est un champ nouveau, pas une valeur ajoutée à une énumération existante. La 1.0.0 l'ignore (`RegleRecurrence.from_dict` et `Ticket.from_dict` ne lisent que leurs clés).

`from_dict` garde aussi les défauts (`d.get("apparition", "le_jour_meme")`, etc.) : un fichier modifié à la main se relit.

**Retour arrière en 1.0.0** (stockage 1.7). HA charge une mineure plus récente sans erreur : `KanbanStore._async_migrate_func` la renvoie telle quelle, puis `helpers/storage.py` la réécrit aussitôt en 1.7 (`async_save` après la migration, vérifié dans le venv, l. 484-513). Les trois champs sont donc perdus :
- une règle qui attendait sa carte n'a plus ni carte ouverte ni date : la 1.0.0 ne génère jamais rien pour elle (sa dernière carte est faite). Elle reste figée ;
- au retour en 1.1.0, l'étape 1.8 remet `le_jour_meme` et `attendue_le: null` ; la **réparation** du passage (3.4.4) recalcule la date attendue. Une règle passée en `des_que_faite` revient en `le_jour_meme` (risque R6).

### 3.3 Le passage en Fait, le saut et la reprise : `_suivante`

Toute la génération de P3-a passe par `KanbanManager._suivante(regle, *, base_apres_fin, avant=None)` : passage en Fait (`_generer_si_derniere`), saut d'une carte supprimée ou archivée (`_sauter_si_derniere`), reprise (`_lot_reprise`). Le changement se fait **là**, une fois pour toutes les voies :

1. calcul de `numero`, des ancres, puis de `jour` (premiere ou suivante), **inchangé** ;
2. fin : si `jour is None` ou `fin_atteinte(regle, numero, jour)`, la règle est terminée, **inchangé** (la fin se décide donc au passage en Fait, même quand la carte ne naîtrait que plus tard : 3.6.8) ;
3. **nouveau** : si `regle.apparition == LE_JOUR_MEME` et `jour > aujourd'hui` (date locale de HA), aucune carte n'est créée. La règle reçoit `attendue_le = jour`, `version + 1`, `maj_le`, et le lot reçoit un seul changement `recurrence MODIFIE`. `dernier_membre` ne bouge pas (le tour n'est pas encore attribué) ;
4. sinon (`des_que_faite`, ou une date qui tombe aujourd'hui) : la carte est créée comme en P3-a, `attendue_le` reste `null`.

`jour` n'est jamais dans le passé : `date_suivante` et `premiere_date` sautent les dates passées (P3-a, 3.3). Le test `jour > aujourd'hui` suffit donc.

**Garde d'idempotence complétée** (`_regle_de_derniere_carte`) : une règle qui a déjà une date attendue ne génère plus rien au Fait de sa dernière carte ni à son saut. Sans elle, une carte remise de Fait à En cours puis refaite recalculerait une date (3.6.6).

```python
def _regle_de_derniere_carte(self, ticket):
    ...
    if regle is None or not regle.active or ticket.occurrence != regle.derniere_occurrence:
        return None
    if regle.attendue_le is not None:   # P3-d : la suivante est déjà prévue
        return None
    return regle
```

**Publication d'un passage en Fait en `le_jour_meme`** : `ticket MODIFIE` (la carte faite), `recurrence MODIFIE` (date attendue), puis les étoiles. Événements : `_moved` seulement. Aucune notification « À votre tour ».

### 3.4 La naissance : minuit, le démarrage et le rechargement

#### 3.4.1 Où vit la minuterie : dans `travail.py`

**Décision : la minuterie de minuit est ajoutée à `TravailQuotidien` (`travail.py`)**, qui devient le « travail planifié » du Kanban. La classe garde son nom (aucun renommage inutile), sa docstring et celle du module changent.

Pourquoi là et pas dans un module à côté :
- le cycle de vie est le même : minuteries armées à `demarrer`, retirées par `arreter` en tête du déchargement, garde `actif` (entrée chargée ou en chargement), rattrapage par `async_at_started` (qui appelle tout de suite si HA tourne déjà, donc aussi au rechargement), tâches de l'entrée ;
- l'annonce de 08:00 (3.5) dépend de la naissance : les deux passages se coordonnent dans le même objet ;
- les tests de `test_travail.py` (horloge figée, `async_fire_time_changed`) servent tels quels.

#### 3.4.2 Les passages

| Déclencheur | Étapes, dans l'ordre (chacune sa publication ; une erreur `KanbanError` est journalisée et n'empêche pas la suivante) |
|---|---|
| **00:00:00**, heure locale (`async_track_time_change(hass, …, hour=0, minute=0, second=0)`) | 1. naissances, avec annonce différée |
| **08:00:00** (minuterie existante) | 1. naissances (filet, sans annonce différée) ; 2. archivage ; 3. relance ; 4. **annonces** |
| **Démarrage de HA ou rechargement de l'entrée** (`async_at_started`, existant) | 1. naissances, annonce différée s'il est avant 08:00 ; 2. archivage ; puis, s'il est 08:00 passées : 3. relance, 4. annonces |

- « Annonce différée » vaut `maintenant().time() < HEURE_TRAVAIL` au moment du passage : vrai à minuit, vrai au démarrage de nuit, faux à 08:00 et au démarrage de jour (repli Q1).
- **Pourquoi les naissances aussi à 08:00** : un filet sans coût (le passage est idempotent), et la seule parade quand minuit n'existe pas en heure locale. `find_next_time_expression_time` (venv, `homeassistant/util/dt.py`, l. 548-562) **saute** au jour suivant une heure qui n'existe pas. Minuit existe toujours à Paris (le changement d'heure a lieu à 2 h ou 3 h), mais certains fuseaux changent d'heure à minuit (par exemple `America/Santiago`) : sans ce filet, la carte naîtrait un jour trop tard.
- Une constante `HEURE_NAISSANCE: Final = time(0, 0)` rejoint `HEURE_TRAVAIL` dans `const.py`.
- Le passage agit en système (`acteur_systeme().origine(Context())`), comme l'archivage et la relance.

#### 3.4.3 La méthode du gestionnaire : `async_faire_naitre_cartes`

```python
async def async_faire_naitre_cartes(
    self, *, differer_annonce: bool, origine: Origine | None = None
) -> list[Ticket]:
    """Crée les cartes attendues dont la date est aujourd'hui ou passée (lot P3-d).

    Sélection et écriture dans le même tour de boucle (aucune attente avant
    _publier) : une publication pour toutes les règles, une sauvegarde.
    Rien à faire : ni publication ni sauvegarde.
    """
```

- **Sélection faite dans la méthode**, pas par l'appelant : contrairement à l'archivage (liste calculée par `travail.py`, puis passée), aucune attente ne sépare le choix des règles de l'écriture (invariant de concurrence de P1-b ; 3.7).
- Règles visées : `active` et `attendue_le <= aujourd'hui` (date locale). Plus la **réparation** (3.4.4).
- Pour chaque règle, une **naissance** (`_naissance(regle, local, maintenant, differer_annonce)`) :
  - `numero = derniere_occurrence + 1`, `jour = attendue_le` (**sa date prévue**, donc en retard si elle est passée : repli Q2) ;
  - fin contrôlée de nouveau (`fin_atteinte(regle, numero, jour)`), au cas où la règle aurait changé : si elle est atteinte, la règle est terminée, sans carte ;
  - qui : `qui_de(regle, self._actifs(), dernier_membre)`, avec les membres actifs **à cet instant** ; modèle et nature du projet du moment (`_construire_carte`) ;
  - la carte : comme une carte générée de P3-a (`cree_par: null`, `cree_par_systeme: true`, À faire, fin de colonne, échéance `{date: jour, heure: modele.heure}`), plus `annonce_differee = differer_annonce` ;
  - la règle : `derniere_occurrence = numero`, `derniere_date = jour`, `dernier_membre` selon le tour, **`attendue_le = null`**, `version + 1`, `maj_le` ;
  - génération impossible (projet archivé, fichier modifié à la main) : la règle est arrêtée (`active = false`, `attendue_le = null`), avertissement journalisé, comme 3.6.4 de P3-a.
- Publication : pour chaque règle, `ticket CREE` puis `recurrence MODIFIE`. Événements : `kanban_familial_ticket_created` par carte, **à la naissance** (repli Q1), avec `recurrence_id`, `occurrence`, `cree_par_systeme: true` et l'acteur système.
- Idempotence : une seconde exécution le même jour ne trouve plus de règle (`attendue_le` est effacé dans la même écriture que la création). Minuit, 08:00 et le démarrage peuvent donc se suivre sans doublon.

**Q2 (HA arrêté plusieurs jours).** `attendue_le` ne retient qu'une date : au redémarrage, **une seule carte** naît, à cette date, en retard. Les dates sautées ne consomment aucun numéro. Quand elle passe en Fait, `date_suivante` part de son ancre (`derniere_date`, sa date prévue) et saute les dates passées, comme en P3-a : la suivante n'est jamais dans le passé.

#### 3.4.4 La réparation (retour arrière, fichier modifié)

Dans le même passage, une règle **active**, **sans carte ouverte** (`carte_ouverte` nul) et **sans date attendue** reçoit sa suite par `_suivante(regle, base_apres_fin=…)` :
- `base_apres_fin` : la date locale de `fait_le` de sa dernière carte si elle existe encore, sinon aujourd'hui ;
- le résultat suit le mode : date attendue, ou carte tout de suite si la date tombe aujourd'hui (ou en `des_que_faite`) ;
- une ligne d'information au journal : « Kanban familial : tâche récurrente « … » sans carte ni date attendue ; date recalculée ».

En fonctionnement normal, ce cas n'arrive pas : une règle active a une carte ouverte ou une date attendue. Il n'arrive qu'après un retour en 1.0.0 puis un retour en 1.1.0 (3.2), ou un fichier modifié à la main. Le test le vérifie.

### 3.5 La notification « À votre tour » à 08:00 (repli Q1)

**Ce qu'il faut savoir à 08:00 : quelles cartes nées la nuit n'ont pas encore été annoncées.** Recalculer (« cartes créées aujourd'hui avant 08:00 ») ne suffit pas : après un redémarrage à 10:00, on ne saurait pas si l'annonce de 08:00 a déjà eu lieu. D'où un **drapeau stocké**, sur le modèle de `attente.relance_faite` (P2-b, 3.8) :

- `Ticket.annonce_differee` est posé à vrai par une naissance avec annonce différée ;
- il est géré par l'intégration seulement : absent de `_CHAMPS_TICKET`, des schémas WebSocket et des actions. Les écritures de ticket le recopient tel quel (`{**actuel.as_dict(), …}`) ;
- l'étape « annonces » appelle `KanbanManager.async_annoncer_cartes(*, origine)` : tous les tickets dont le drapeau est vrai le passent à faux (`_remplacer_ticket` : `version + 1`, `maj_le`), en **une** publication et une sauvegarde. Sélection dans la méthode, comme 3.4.3 ;
- le passage du drapeau de vrai à faux **est** le déclencheur de l'annonce, dans `notifications._candidats` (même principe que `relance_vient_d_etre_faite`).

**Règles de `notifications._candidats`** :

| Changement | Notification |
|---|---|
| `CREE` d'un ticket avec `annonce_differee` vrai | **aucune** (ni « À votre tour », ni « Tâche à prendre ») |
| `MODIFIE`, `avant.annonce_differee` vrai et `ticket.annonce_differee` faux, ticket ouvert (`STATUTS_OUVERTS`), non archivé | parents parmi `ticket.assignes`, **sauf** `ticket.pris_par` (un parent qui l'a prise lui-même n'a pas besoin qu'on la lui annonce) : « Kanban · À votre tour », message de P3-a (`_message_tour`) ; sinon, carte de groupe sans assigné : « Kanban · Tâche à prendre » aux parents du groupe (`_message_groupe`) |
| idem, ticket fait ou archivé entre-temps | aucune (le drapeau est seulement effacé) |

Filtres inchangés : type `assignation` activé pour la famille, non coupé par le parent, parent actif, jamais l'auteur (ici le système, donc personne n'est écarté).

**Choix de ma part, signalés :**
- **la carte de groupe (« le premier qui la prend ») est différée aussi.** Q1 parle d'« À votre tour », mais le but est le même : pas de notification à minuit ;
- **seule une carte née d'un passage de nuit est différée.** Une carte née d'un geste (passage en Fait, création de la règle, reprise, changement de mode, recalcul) notifie tout de suite, même à 3 h, comme en P3-a (CL11) ;
- un parent réassigné entre minuit et 08:00 reçoit « X vous confie… » au geste, puis « À votre tour » à 08:00 (CL8, accepté).

**Idempotence et redémarrages** :

| Situation | Résultat |
|---|---|
| Carte née à 00:00 | aucune notification ; annonce au passage de 08:00 |
| HA redémarre à 07:00 | le démarrage n'annonce rien (avant 08:00) ; la minuterie de 08:00 annonce |
| HA redémarre à 10:00, l'annonce de 08:00 a eu lieu | drapeau déjà faux : rien |
| HA arrêté de 07:00 à 10:00 | le démarrage (après 08:00) annonce |
| HA démarre à 10:00 et fait naître la carte | pas de drapeau : notification tout de suite, à la création (repli Q1) |
| Carte faite à 07:30 par un enfant | à 08:00, drapeau effacé, aucune annonce |

### 3.6 Les cas du brief

#### 3.6.1 Création de la règle

`async_creer_recurrence(..., apparition="le_jour_meme")`. Sans `ticket_id` :
- la première date (`premiere_date`) est calculée et contrôlée contre la fin, comme en P3-a ;
- `des_que_faite`, ou première date aujourd'hui : la carte n° 1 naît tout de suite, comme en P3-a (créée par le parent, `cree_par_systeme: false`) ;
- `le_jour_meme` et première date plus tard : aucune carte ; la règle est créée avec `derniere_occurrence: 0`, `derniere_date: null`, `attendue_le` = la première date. La réponse de `recurrence/creer` a `ticket: null`. À sa naissance, la carte n° 1 est une carte générée (`cree_par: null`, `cree_par_systeme: true`, « Créée par la répétition ») : c'est le passage qui la crée, pas le parent.

**Rattachement d'un ticket existant** (`ticket_id`, `version`) : inchangé. Le ticket devient la carte n° 1, quelle que soit sa date, et `attendue_le` reste `null`. Les cartes suivantes suivent le mode de la règle.

#### 3.6.2 Modifier la règle

`async_modifier_recurrence` accepte `apparition` (`_CHAMPS_RECURRENCE`). Dans l'ordre, dans la même écriture :

1. **Phase** (P3-a, 3.7.1) : si `regle` ou `base` change sans `debut`, `debut` devient `attendue_le` quand la règle attend, sinon l'ancre de P3-a. La carte attendue joue le rôle de la carte ouverte.
2. **« Recalculer aussi la carte ouverte »** (`recalculer_carte_ouverte`), quand la règle n'a pas de carte ouverte mais une date attendue :
   - rythme changé (RRULE canonique ou base) : nouvelle date = première date non passée de la nouvelle règle, à partir de `max(aujourd'hui, derniere_date + 1 jour)` (la date **prévue** de la dernière carte, stockée : la limite M-2 de P3-a ne joue pas ici) ; avec un début saisi, dans sa phase (`premiere_date(regle, local, depuis=depart)`), sinon `debut` prend la nouvelle date ;
   - nouvelle date après la fin « le … » : refus `conflict`, rien n'est écrit : « La prochaine carte tomberait après la fin de la répétition : décochez « Recalculer aussi la prochaine carte » ou changez la fin. » ;
   - nouvelle date aujourd'hui (fréquent avec « après avoir été finie », dont la première date est aujourd'hui) : la carte **naît dans la même écriture** (sans annonce différée : c'est un geste) ;
   - sinon `attendue_le` prend la nouvelle date ;
   - rythme inchangé : rien (qui la fait se calcule à la naissance, l'heure aussi).
   Avec une carte ouverte, le recalcul de P3-a est inchangé. *Après relecture (16) :* une règle qui attend recale sa date attendue même si sa dernière carte a été rouverte (3.6.6), et en `apres_fin` la date part du passage en Fait.
3. **Changement de mode (repli Q3)** :
   - vers `des_que_faite` avec une date attendue (après l'étape 2) : la carte naît **tout de suite, datée de la date attendue**, qui la fait calculé maintenant, sans annonce différée ; `attendue_le` passe à `null` ;
   - vers `le_jour_meme` : rien d'autre. Une carte déjà créée pour plus tard reste la carte ouverte.
4. **Fin** : si la règle attend et que la nouvelle fin est atteinte par la carte attendue (numéro `derniere_occurrence + 1` au-delà de « après N fois », ou `attendue_le` après la fin « le … »), la règle est **terminée dans la même écriture** (`active: false`, `terminee_le`, `attendue_le: null`). Choix de ma part : une règle ne reste jamais en attente d'une carte qui ne naîtra pas, et les Paramètres affichent tout de suite « terminée ».
5. `version + 1`, une publication (carte créée ou recalée s'il y en a une, puis règle).

La réponse de `recurrence/modifier` a `ticket` = la carte recalée **ou créée** par cette modification, sinon `null`.

#### 3.6.3 Arrêter, reprendre, supprimer

- **Arrêter** (`recurrence/activer`, `active: false`) : `attendue_le` passe à `null`, dans la même écriture. La carte ouverte, s'il y en a une, reste (P3-a).
- **Reprendre** (`active: true`) : `_lot_reprise` passe par `_suivante` (3.3), qui suit le mode : en `le_jour_meme`, la date est recalculée depuis les ancres (`dates_fixes`) ou depuis aujourd'hui (`apres_fin`) ; aujourd'hui → carte tout de suite, sinon date attendue. Le contrôle de fin de `_verifier_reprise` est inchangé. La réponse a `ticket: null` si la carte est seulement attendue.
- **Supprimer** : la règle disparaît, sa date attendue avec elle ; les cartes existantes sont détachées (P1-a). Le passage suivant ne trouve rien.

#### 3.6.4 « Prochaine » dans l'aperçu

`recurrence/apercu` d'une règle qui attend : la **première** occurrence est la carte attendue (`occurrence: derniere_occurrence + 1`, `date: attendue_le`, `estimee: false`, **`attendue: true`**), avec son membre **estimé** par `qui_de` ; les suivantes se calculent à partir d'elle (en `apres_fin`, estimées en la supposant finie le jour de son échéance). Pour une règle avec une carte ouverte, rien ne change (`attendue: false` partout).

Moteur : `recurrence.apercu(..., attendue: date | None = None)` ; au rang 0, `attendue` remplace `premiere_date` et `date_suivante`, et la fin est contrôlée comme pour les autres rangs. `Occurrence.attendue: bool = False`, écrit par `as_dict`.

#### 3.6.5 Le saut d'une carte (3.7.3 de P3-a) en `le_jour_meme`

Supprimer, archiver ou écarter la carte ouverte non faite passe à la suivante par `_suivante` : elle naît tout de suite si sa date est aujourd'hui, sinon elle est attendue. La confirmation de la fiche le dit (3.9.4).

#### 3.6.6 Q3 de P3-a : une carte remise de Fait à En cours

La carte `n` passe en Fait : `attendue_le = D`. Elle repasse en En cours : **la date attendue reste**. *Après relecture (16) :* « Recalculer » recale alors `D`, pas la carte `n`. Elle repasse en Fait : la garde de 3.3 (`attendue_le` non nul) empêche tout recalcul ; rien n'est recréé. Le jour `D`, la carte `n + 1` naît, même si `n` est encore ouverte : deux cartes ouvertes un moment, comme le repli Q3 de P3-a (« la suivante déjà créée reste »). Supprimer `n` pendant l'attente ne saute rien (même garde).

#### 3.6.7 Fin atteinte

Inchangée dans son principe : contrôlée au passage en Fait (ou au saut, ou à la reprise) avec le numéro et la date de la carte suivante. Si elle est atteinte, la règle est terminée tout de suite, sans date attendue. Contrôlée de nouveau à la naissance (règle changée entre-temps, défensif) et à la modification (3.6.2, étape 4).

#### 3.6.8 « Après N fois » (repli Q2 de P3-a) quand la carte naît plus tard

Le compte reste celui des **cartes créées** (numéros d'occurrence). Effets vérifiés :
- la carte attendue n'a pas encore de numéro consommé : `derniere_occurrence` n'avance qu'à la naissance ;
- au Fait de la carte N (la dernière permise), la suivante aurait le numéro N + 1 : la règle est terminée **au passage en Fait**, comme en P3-a, et non à la date où la carte N + 1 aurait dû naître. Les Paramètres affichent « terminée » dès ce moment ;
- après un arrêt de HA (Q2), les dates sautées ne consomment aucun numéro : « 10 fois » donne bien 10 cartes ;
- une carte sautée (supprimée) consomme toujours son numéro (P3-a).

### 3.7 La concurrence

L'invariant de P1-b tient : chaque écriture (geste ou passage) contrôle, applique en mémoire et publie **sans attente**, puis sauvegarde. La création d'une carte et l'effacement de `attendue_le` sont dans la **même** écriture, et chaque écriture sur la règle fait `version + 1`.

| Course | Résultat |
|---|---|
| Passage de minuit, puis `recurrence/modifier` d'un parent qui avait lu la règle avant | `version_conflict` pour le parent ; la fiche propose « Recharger » |
| Parent qui passe en `des_que_faite` (la carte naît), puis le passage | le passage ne trouve plus de date attendue : une carte |
| Passage, puis le même changement de mode | la carte existe, plus de date attendue : rien de plus. Une carte |
| Parent qui arrête la règle à 23:59:59, puis le passage | plus de date attendue : rien |
| Deux passages le même jour (minuit, puis démarrage, puis 08:00) | le premier crée, les autres ne trouvent rien |
| Enfant qui passe la carte `n` en Fait pendant que le passage fait naître une autre règle | écritures distinctes, chacune sa publication |
| `async_track_time_change` déclenche à 00:00 ; la tâche s'exécute au tour de boucle suivant (`eager_start=False`) | une commande traitée entre-temps voit l'état d'avant la naissance ; elle reste cohérente (version) |

### 3.8 L'API WebSocket

**36 commandes, protocole 1** : tout est additif (clés nouvelles dans les règles, les tickets et l'aperçu ; un champ facultatif dans deux commandes). Un panneau 1.0.0 resté ouvert ignore les clés nouvelles ; une règle qu'il crée prend le défaut `le_jour_meme`.

| Commande | Changement |
|---|---|
| `recurrence/creer` | `vol.Optional("apparition", default="le_jour_meme"): vol.In(["le_jour_meme", "des_que_faite"])` ; réponse `{recurrence, ticket}`, `ticket: null` si la carte n° 1 est attendue (`derniere_carte` d'une règle sans carte : déjà `None`) |
| `recurrence/modifier` | `vol.Optional("apparition")` (sans défaut : absent = inchangé), compté dans `au_moins_un` (`_CHAMPS_REGLE`) ; réponse : `ticket` = carte recalée **ou créée** (`carte_ouverte(nouvelle)` si `recalculer` ou si `derniere_occurrence` a augmenté) |
| `recurrence/activer` | schéma inchangé ; arrêter efface la date attendue ; la réponse a déjà `ticket: null` quand rien n'est créé |
| `recurrence/apercu` | schéma inchangé (le mode ne change aucune date) ; chaque occurrence a `attendue` (booléen) |
| `tableau`, `subscribe`, événements | chaque règle porte `apparition` et `attendue_le` ; chaque ticket `annonce_differee` |

Une valeur inconnue d'`apparition` : `invalid_format`, champ `apparition`. `vol.In` refuse aussi `null`.

**Droits** (3.7.7 de P3-a, inchangé) : `recurrence/creer` et `modifier` sont réservés aux parents (`verifier_parent(acteur, "recurrence")`, déjà en place) ; le champ ne crée aucune voie nouvelle. `apercu` reste une lecture.

**Aucune voie ne fait naître une carte en avance pour un enfant** (à vérifier par le relecteur) :
- la naissance n'a que trois causes : un passage du travail planifié (système, et seulement pour `attendue_le <= aujourd'hui`) ; une commande de parent (`creer`, `modifier` avec le changement de mode ou le recalcul, `activer`) ; un geste qui donne une date d'aujourd'hui (Fait, saut) ;
- un enfant (lié, ou la tablette au nom d'un enfant) qui passe sa carte en Fait, par le panneau, la carte murale, une liste `todo` (case cochée) ou l'écran partagé, ne fait que poser la date attendue ; la remettre en En cours puis en Fait ne recalcule rien (garde de 3.3) ;
- un enfant ne supprime, n'archive ni n'écarte de carte (P1-b) : il ne peut pas sauter une carte ;
- `move_ticket` sans utilisateur agit en système avec les droits d'un parent (décision du 30/11/2026) : même effet qu'un passage en Fait. Aucune action ne touche aux règles ;
- `annonce_differee`, `attendue_le` et `apparition` ne sont dans aucun schéma de ticket (WebSocket, actions, `todo`) ;
- recharger l'entrée (qui déclenche un passage) est réservé aux administrateurs HA, et le passage ne fait naître que les cartes dues.

### 3.9 Le panneau

#### 3.9.1 Types et logique pure

- `api/types.ts` : `export type Apparition = "le_jour_meme" | "des_que_faite"` ; `Recurrence.apparition?: Apparition` et `Recurrence.attendue_le?: string | null` (facultatifs : un serveur 1.0.0 ne les envoie pas ; absent = `le_jour_meme`, `null`) ; `OccurrencePrevue.attendue?: boolean`.
- `etat/recurrence.ts` :
  - `BrouillonRecurrence.apparition: Apparition` ; `APPARITIONS` ; `brouillonRecurrenceNouveau` → `"le_jour_meme"` ; `brouillonDepuisRegle` → `r.apparition ?? "le_jour_meme"` ;
  - `champsCreationRegle` envoie toujours `apparition` ; `differenceRegle` l'envoie s'il a changé ; `rythmeChange` ne le compte pas ;
  - `resumeEnClair` ajoute en fin de phrase « ; la carte apparaît le jour même » (`le_jour_meme`) ou « ; la suivante apparaît dès que la précédente est faite » (`des_que_faite`). Exemple : « Toutes les semaines le lundi et le jeudi, avant 20 h, à tour de rôle : Léa, Tom ; la carte apparaît le jour même » ;
  - `regleAttend(regle)` : `Boolean(regle.active && regle.attendue_le)` ;
  - `prochaineEnClair(o, etat, apparition)` (ou un drapeau) : « jeu. 10 déc., Tom » suivi de « (apparaît ce jour-là) » quand la règle est en `le_jour_meme`.

#### 3.9.2 Le formulaire « Répéter » (`kf-repeter.ts`)

Nouveau bloc `_apparitions()`, **juste après les réglages du rythme** (« Elle revient », intervalle, jours, jour du mois) et avant « Commence le » et « À faire avant », dans le style de « Elle revient » (maquette, P3-a) :

| Élément | Contenu |
|---|---|
| Étiquette | « Quand la carte apparaît-elle ? » (`id` pour `aria-labelledby`) |
| Choix (`role="radiogroup"`, boutons `role="radio"`, `aria-checked`, classe `choix-base`) | « **Le jour prévu, pas avant** », aide « Personne ne peut la faire en avance. » ; « **Dès que la précédente est faite** », aide « Elle attend au tableau jusqu'à son jour. » |
| Défaut | « Le jour prévu, pas avant » (création) ; la valeur de la règle (édition) |
| Aide du changement de mode (édition d'une règle qui attend, passage à « Dès que la précédente est faite ») | « La prochaine carte (jeu. 10 déc.) sera créée tout de suite. » |
| Information de création (`le_jour_meme`, première date de l'aperçu après aujourd'hui) | sous les puces : « La première carte apparaîtra le jeu. 10 déc. » |

Les puces de l'aperçu ne changent pas (date · qui).

#### 3.9.3 La fiche (`kf-fiche.ts`)

- **Une règle qui attend s'édite depuis sa dernière carte** (faite, encore dans la colonne Fait). La section « Répéter » y est déjà modifiable (`_regleOrigine`).
- **« Recalculer »** : `proposerRecalcul` vaut aussi vrai, si le rythme change, quand la carte ouverte est la dernière carte d'une règle qui attend (aujourd'hui, il est caché pour un ticket fait). Le libellé devient alors « Recalculer aussi la prochaine carte », avec l'aide « Elle n'est pas encore créée : sa date suit la nouvelle règle. ». Le champ envoyé reste `recalculer_carte_ouverte`. Le refus `conflict` (fin dépassée) s'affiche en tête, comme en P3-a.
- **Historique** : « Prochaine : jeu. 10 déc., Tom (apparaît ce jour-là) » sur la carte ouverte (`apercu.carte_ouverte === id`), **ou** sur la dernière carte d'une règle qui attend (`apercu.prochaines[0]?.attendue` et `carte.occurrence === regle.derniere_occurrence`). « (apparaît ce jour-là) » s'ajoute pour toute règle en `le_jour_meme`.
- **Confirmations** de suppression et d'archivage de la carte ouverte (3.7.3 de P3-a) : en `le_jour_meme`, « Supprimer cette carte ? La suivante apparaîtra le jour prévu : lun. 7 déc., Tom. Pour ne plus répéter la tâche, choisissez « Arrêter la répétition ». » (même forme pour l'archivage).

#### 3.9.4 L'aperçu au toucher (`kf-apercu.ts`)

Même règle que l'historique : « Ticket récurrent · carte n° 14 · Prochaine : jeu. 10 déc., Tom (apparaît ce jour-là) » sur la dernière carte faite d'une règle qui attend. C'est une lecture : l'aperçu d'un enfant la montre aussi (P3-a, 3.10.4). La carte murale utilise le même composant.

#### 3.9.5 Les Paramètres (`kf-param-recurrences.ts`)

- Une règle active **qui attend** affiche, sous son résumé : « Prochaine : jeu. 10 déc., Tom (apparaît ce jour-là) ».
  - Date et membre viennent de `recurrence/apercu` (`{recurrence_id, nombre: 1}`), une lecture par règle qui attend, gardée en mémoire par `id` et `version` (relue quand la règle change). Pas de calcul de membre dans le panneau : le serveur reste la seule source (R2 de P3-a).
  - Si la lecture échoue, la ligne montre « Prochaine : jeu. 10 déc. (apparaît ce jour-là) », avec `attendue_le` seule.
- Lien « Ouvrir la dernière carte » quand la règle attend et que sa dernière carte est encore au tableau (dans l'état, non archivée) : il ouvre sa fiche, pour modifier la règle (même rappel `ouvrirCarte` que « Ouvrir la carte »).
- Une règle avec une carte ouverte : inchangée.

#### 3.9.6 Textes, téléphone, accessibilité

- Tous les textes nouveaux dans `textes.ts` (`recurrence.apparition`, `apparitions`, `apparitionsAide`, `apparaitCeJourLa`, `premiereApparaitra`, `changementModeAide`, `recalculerProchaine`, `recalculerProchaineAide`, `confirmerSupprimerJourMeme`, `confirmerArchiverJourMeme`, `ouvrirDerniereCarte`, suffixes du résumé).
- Téléphone (390 × 844) : les deux choix passent l'un sous l'autre, sans défilement horizontal, cibles d'au moins 36 px (P3-a).
- `radiogroup` nommé, `aria-checked`, flèches et Tab comme « Elle revient » ; l'aide du changement de mode est liée par `aria-describedby`.

#### 3.9.7 Page de démonstration

- `demo/recurrence-demo.ts` : le moteur simplifié suit le mode (Fait → date attendue ; reprise, changement de mode, recalcul) et l'aperçu marque `attendue` ; les règles de démonstration ont `apparition`.
- Données : « Sortir les poubelles » (lundi et jeudi, Léa et Tom) reste avec une carte ouverte ; une règle nouvelle **qui attend**, par exemple « Arroser les plantes » (le jeudi, à tour de rôle Léa, Tom), dernière carte faite hier, encore dans Fait.
- Paramètre nouveau : `fiche=recurrente-attente` (la fiche de cette dernière carte).

### 3.10 Version, documentation et bout en bout

**Version 1.1.0** :
- `developpement/custom_components/kanban_familial/manifest.json` et la vitrine `custom_components/kanban_familial/manifest.json` : `"version": "1.1.0"` (`tests/test_vitrine_hacs.py` compare les deux) ;
- `developpement/frontend/package.json` et `package-lock.json` (les deux entrées `version` du paquet racine) : `1.1.0` ; bundle reconstruit et commité ;
- `CHANGELOG.md`, au-dessus de 1.0.0 :

  ```markdown
  ## [1.1.0] - 2026-12-06

  ### Nouveautés
  - Tâches récurrentes : la carte suivante n'apparaît que le jour prévu, à minuit (option « Le jour prévu, pas avant », par défaut). On ne peut plus la faire en avance. L'autre choix, « Dès que la précédente est faite », garde l'ancien comportement.
  - « Prochaine : …, … (apparaît ce jour-là) » dans la fiche, l'aperçu et les Paramètres.
  ### Changements
  - Toutes les tâches récurrentes existantes passent à « Le jour prévu, pas avant ». Une carte déjà créée pour plus tard reste au tableau.
  - Une carte née la nuit est annoncée aux parents à 8 h (« À votre tour »). L'événement `kanban_familial_ticket_created` part, lui, à minuit.
  ### À savoir avant de mettre à jour
  - Stockage en version **1.8** (migration automatique depuis 1.7).
  - Revenir en 1.0.0 perd l'option et les dates attendues : les tâches qui attendaient leur carte restent sans carte jusqu'au retour en 1.1.0, qui recalcule leur date ; une tâche réglée sur « Dès que la précédente est faite » revient alors à « Le jour prévu, pas avant ».
  ```

- tests à suivre : `test_init.py` (version du manifeste), `test_entites_dynamiques.py` (`sw_version`), `test_paquet.py` (le journal du dépôt a une section `1.1.0` datée ; lire la version dans le manifeste plutôt que l'écrire en dur, pour la prochaine fois).

**Documentation** :
- `docs/guide/guide-utilisateur.md` et `docs/guide/user-guide.md`, **même plan et mêmes images** (`test_guides.py`) :
  - chapitre 6 : la première phrase (« crée la carte suivante dès que la précédente est faite ») change ; une étape « Choisissez **Quand la carte apparaît-elle ?** » avec les deux choix ; ce que voit la famille (rien au tableau ni sur la tablette avant le jour ; « Prochaine … (apparaît ce jour-là) ») ; HA arrêté (une seule carte, en retard) ; changer de mode ; supprimer la carte ouverte crée la suivante **ou la prévoit** ;
  - 8.3 : `_created` d'une carte née la nuit part à minuit ; 8.4 : une tâche récurrente née la nuit est annoncée à 8 h ;
  - aucune image nouvelle dans ce lot (les images du guide viennent du bout en bout, 3.10, et se copient à la main) ;
- `developpement/README.md` : « Où en est le code » (version 1.1.0, lot P3-d, stockage 1.8), ligne `travail.py` (minuit, 08:00, démarrage), le retour arrière en 1.0.0, la remarque sur l'exemple d'annonce vocale (une carte née la nuit émet `_created` à minuit : ajouter une condition d'heure, ou déclencher sur `sensor.kanban_<membre>_a_faire`), `python outils/paquet.py notes --version 1.1.0` ;
- `frontend/README.md` : paramètre `fiche=recurrente-attente` et table des captures P3-d ;
- `developpement/mise-en-service.md` cite « la version 1.0.0 » (l. 12, 40, 45) : écrire « la dernière version (1.1.0 ou plus récente) ».

**Bout en bout (`developpement/e2e/`)**, qui tourne à chaque PR touchant l'intégration :
- `tests/captures.spec.ts` crée « Sortir les poubelles » (lundi et jeudi) sans `apparition` : en `le_jour_meme`, **un autre jour que le lundi ou le jeudi, la carte n'existe pas**, et les captures 06-01 et 06-02 (qui l'ouvrent par `idDe`) échouent. Correction : créer d'abord le ticket « Sortir les poubelles » (`ticket/creer`), puis la règle par **rattachement** (`ticket_id`, `version`) : la carte existe quel que soit le jour, et la fiche montre le mode par défaut. Repli si c'est trop lourd : `apparition: "des_que_faite"` pour cette règle ;
- un contrôle nouveau, déterministe, dans `tests/fumee.spec.ts` : par l'API, une règle quotidienne `le_jour_meme` qui commence dans 3 jours (marge contre les fuseaux) ; la réponse a `ticket: null`, la règle a `attendue_le` égal au début, et ni le tableau ni `todo.kanban_quotidien` n'ont de carte de ce titre. Il vérifie la migration et l'API dans une vraie HA installée depuis le zip.

---

## 4. Modèle et migration (Store 1.8)

### 4.1 `const.py`

```python
# 1.8 (lot P3-d) : apparition et attendue_le des règles de récurrence,
# annonce_differee des tickets.
STORAGE_MINOR_VERSION = 8

class Apparition(StrEnum):
    """Quand naît la carte suivante d'une tâche récurrente (lot P3-d)."""
    LE_JOUR_MEME = "le_jour_meme"
    DES_QUE_FAITE = "des_que_faite"

# Naissance des cartes attendues (lot P3-d) : minuit, heure locale de HA.
HEURE_NAISSANCE: Final = time(0, 0)
```

### 4.2 `models.py`

| Classe | Champ | Type et défaut | Lecture | Écriture |
|---|---|---|---|---|
| `RegleRecurrence` | `apparition` | `Apparition = Apparition.LE_JOUR_MEME` | `_enum(Apparition, d.get("apparition", "le_jour_meme"), "apparition")` | `"apparition": self.apparition.value` |
| | `attendue_le` | `date \| None = None` | `_date_facultative(d.get("attendue_le"), "attendue_le")` | `_iso(self.attendue_le)` |
| `Ticket` | `annonce_differee` | `bool = False` | `_booleen(d.get("annonce_differee", False), "annonce_differee")` | `"annonce_differee": self.annonce_differee` |

Docstring de `RegleRecurrence` : « prochaine » n'est pas stockée, sauf la **date** de la carte attendue en `le_jour_meme`.

### 4.3 `storage.py`

`_migrer_1_8` (3.2), `MIGRATIONS[(1, 8)]`, docstring avec le retour arrière.

### 4.4 Gestionnaire (`manager.py`)

| Changement | Détail |
|---|---|
| `_CHAMPS_RECURRENCE` | + `apparition` |
| `_regle_de_derniere_carte` | garde `attendue_le is None` (3.3) |
| `_suivante` | branche `le_jour_meme` et date future → `attendue_le` (3.3) |
| `_construire_carte(..., annonce_differee=False)` | pose le drapeau |
| **nouveau** `_naissance(regle, *, maintenant, differer_annonce)` | 3.4.3 ; renvoie `(changements, carte)` sans publier ; sert au passage, au changement de mode et au recalcul qui tombe aujourd'hui |
| **nouveau** `async_faire_naitre_cartes(*, differer_annonce, origine)` | 3.4.3 et 3.4.4 |
| **nouveau** `async_annoncer_cartes(*, origine)` | 3.5 |
| `async_creer_recurrence(..., apparition="le_jour_meme")` | 3.6.1 |
| `_regle_modifiee` | phase calée sur `attendue_le` (3.6.2, étape 1) |
| `async_modifier_recurrence` | recalcul de la date attendue, changement de mode, fin atteinte (3.6.2) ; message `_PROCHAINE_APRES_FIN` |
| `async_activer_recurrence` | arrêt : `attendue_le = None` (3.6.3) |
| `apercu_recurrence` | passe `attendue=regle.attendue_le` au moteur (3.6.4) |

### 4.5 Autres modules

| Module | Changement |
|---|---|
| `recurrence.py` | `Occurrence.attendue` ; `apercu(..., attendue=None)` |
| `travail.py` | minuterie de minuit ; étapes naissances et annonces ; docstring (3.4.2) |
| `notifications.py` | `_candidats` : création différée muette, annonce au passage du drapeau (3.5) |
| `websocket.py` | `_APPARITION`, schémas de `creer` et `modifier`, `_CHAMPS_REGLE`, réponse de `modifier` ; docstring du module (P3-d) |
| `evenements.py` | rien : un changement du seul drapeau n'émet aucun événement (ni statut, ni assignés, ni relance) ; un test le vérifie |
| `__init__.py` | docstring (P3-d) ; rien d'autre (le travail est déjà démarré là) |

---

## 5. Critères d'acceptation

**Stockage et version**

- **CA1 : Store 1.8.**
  - Un fichier 1.7 passe en 1.8 : chaque règle a `apparition: "le_jour_meme"` et `attendue_le: null`, chaque ticket `annonce_differee: false`. L'étape est idempotente.
  - Un fichier 1.1 passe en 1.8 par toutes les étapes ; une mineure 1.9 est acceptée telle quelle ; le premier démarrage écrit en 1.8.
  - Une règle 1.7 avec une carte ouverte datée dans 5 jours garde cette carte, ouverte, après la migration ; aucune date attendue n'est posée.
- **CA2 : modèle.** Les trois champs se lisent (défauts compris) et s'écrivent ; une valeur inconnue d'`apparition` est refusée avec son champ.
- **CA3 : version 1.1.0.** Le manifeste, la vitrine, `package.json` et `package-lock.json` valent 1.1.0 ; hassfest est vert ; `CHANGELOG.md` a une section `[1.1.0] - 2026-12-06` (Nouveautés, Changements, À savoir), et `paquet.notes("1.1.0", exiger_date=True)` la lit.

**Le jour même**

- **CA4 : passage en Fait.** Pour chaque base (`dates_fixes`, `apres_fin`), horloge figée :
  - en `le_jour_meme`, la dernière carte passe en Fait (glisser, fiche, case `todo`, `move_ticket`) et la date suivante tombe plus tard : aucune carte n'est créée ; la règle a `attendue_le` = cette date, `version + 1` ; une publication (`ticket` modifié, `recurrence` modifiée) ; aucun `_created`, aucune notification « À votre tour » ; la carte n'est ni dans l'instantané, ni dans `todo`, ni dans les capteurs, ni dans le calendrier ;
  - si la date suivante est aujourd'hui, la carte naît tout de suite, comme en P3-a. Exemple de test : règle lundi et jeudi à 20 h, carte du lundi faite en retard le jeudi à 9 h ; la suivante est le jeudi même ;
  - en `des_que_faite`, le comportement de P3-a est inchangé (les tests de P3-a passent dans ce mode).
- **CA5 : naissance à minuit.** À 00:00 heure locale, chaque règle active dont `attendue_le` est aujourd'hui (ou passée) a sa carte : datée de `attendue_le`, à l'heure du modèle, numéro suivant, en À faire, qui la fait calculé avec les membres actifs de cet instant (une rotation changée entre-temps est suivie), modèle de cet instant, `cree_par_systeme: true` ; `attendue_le` est effacé dans la même publication ; `_created` est émis à la création, avec l'acteur système.
- **CA6 : rattrapage.**
  - Au démarrage de HA et au rechargement de l'entrée, les cartes dues naissent ; un second passage le même jour ne crée rien.
  - Après un arrêt de plusieurs jours (Q2), une seule carte naît, à sa date prévue (en retard) ; à son passage en Fait, la suivante saute les dates passées ; les dates sautées ne consomment aucun numéro.
  - Minuit inexistant dans le fuseau : la carte naît au passage de 08:00.
- **CA7 : annonce à 08:00 (Q1).**
  - Une carte née à minuit, confiée à un parent, n'envoie rien à sa création ; elle a `annonce_differee: true` ; au passage de 08:00, « Kanban · À votre tour » part, une fois, et le drapeau passe à faux. Même chose pour « Tâche à prendre » (carte de groupe).
  - Née au démarrage avant 08:00 : annoncée à 08:00 ; née au démarrage après 08:00 : notifiée tout de suite.
  - Redémarrage à 10:00 après l'annonce : rien de plus ; HA arrêté à 08:00 et redémarré à 10:00 : annoncée au démarrage.
  - Carte faite avant 08:00 : aucune annonce ; drapeau effacé. Parent qui l'a prise lui-même : pas d'annonce pour lui.
  - Le changement du seul drapeau n'émet aucun événement.
- **CA8 : création de la règle.** Première date aujourd'hui : carte n° 1 tout de suite (P3-a). Plus tard, en `le_jour_meme` : aucune carte, `attendue_le` = la première date, réponse `ticket: null` ; à sa date, la carte n° 1 naît (`cree_par_systeme: true`). Le rattachement d'un ticket existant ne change pas (le ticket devient la carte n° 1, même pour plus tard).
- **CA9 : modifier une règle qui attend.**
  - Avec « Recalculer » et un rythme changé : la date attendue suit la nouvelle règle (départ `max(aujourd'hui, derniere_date + 1)`, phase d'un début saisi) ; si elle tombe aujourd'hui, la carte naît dans la même écriture ; si elle passe après la fin « le … », refus `conflict` et rien n'est écrit.
  - Sans recalcul : la date attendue reste ; la phase d'un nouveau rythme se cale sur elle.
  - Une fin changée que la carte attendue dépasse termine la règle dans la même écriture.
- **CA10 : changement de mode (Q3).** Vers `des_que_faite` avec une date attendue : la carte naît tout de suite, datée de la date attendue, et la réponse la renvoie. Vers `le_jour_meme` avec une carte ouverte future : elle reste, rien d'autre ne change.
- **CA11 : arrêter, reprendre, supprimer.** Arrêter efface la date attendue (le passage suivant ne crée rien) ; reprendre recalcule (aujourd'hui : carte ; sinon date attendue) ; supprimer la règle ne laisse rien en attente.
- **CA12 : retour de Fait (Q3 de P3-a).** Carte faite (date attendue posée), remise en En cours, puis refaite : la date attendue n'a pas changé, rien n'est créé ; à sa date, la carte suivante naît ; supprimer l'ancienne carte pendant l'attente ne saute rien.
- **CA13 : saut.** Supprimer, archiver ou écarter la carte ouverte non faite d'une règle `le_jour_meme` : la suivante naît tout de suite si sa date est aujourd'hui, sinon elle est attendue.
- **CA14 : fin.** « Après N fois » : au Fait de la carte N, la règle est terminée tout de suite, sans date attendue. « Le … » : une date suivante après la fin termine la règle au Fait. Une règle modifiée entre le Fait et la naissance est contrôlée de nouveau à la naissance.
- **CA15 : réparation.** Une règle active `le_jour_meme`, sans carte ouverte ni date attendue (fichier 1.7 relu après un retour en 1.0.0), reçoit sa date attendue (ou sa carte) au passage suivant, une seule fois.
- **CA16 : concurrence.** Chaque course de 3.7 donne une seule carte ; `recurrence/modifier` avec une version lue avant le passage reçoit `version_conflict` et rien ne change.
- **CA17 : fuseau et heure d'été.** Horloge figée, `Europe/Paris` : une règle du dimanche faite le samedi 28/03/2026 naît le dimanche 29/03 à 00:00 (23:00 UTC le 28), et celle du 25/10/2026 à 00:00 (22:00 UTC le 24) ; le même scénario sous `America/New_York` donne les mêmes dates locales ; aucun calcul n'utilise la date UTC.

**API et droits**

- **CA18 : WebSocket.** 36 commandes, protocole 1. `recurrence/creer` et `modifier` acceptent `apparition` (défaut à la création, inchangé sinon), refusent une valeur inconnue (`invalid_format`, champ `apparition`) ; `modifier` avec `apparition` seul est accepté ; les réponses de 3.8. L'instantané et les événements portent `apparition`, `attendue_le` et `annonce_differee`. `recurrence/apercu` d'une règle qui attend renvoie d'abord la carte attendue (`attendue: true`, date, membre estimé), puis les suivantes.
- **CA19 : droits.** `apparition` : refusé à un enfant lié, à la tablette (avec ou sans enfant choisi), à un lecteur, au Supervisor, à un membre archivé ; rien ne change après un refus. Un enfant (lié, tablette, `todo`, carte murale) qui passe sa carte en Fait ne fait naître aucune carte future ; le refaire après un retour en En cours non plus. `annonce_differee`, `attendue_le` et `apparition` sont refusés par les schémas de `ticket/creer`, `ticket/modifier` et des actions.

**Panneau**

- **CA20 : formulaire.** « Quand la carte apparaît-elle ? » propose « Le jour prévu, pas avant » (choisi par défaut à la création) et « Dès que la précédente est faite » ; en édition, il reprend la règle (absent = le jour prévu). La création envoie `apparition` ; l'édition l'envoie seulement s'il change. L'aide du changement de mode et l'information « La première carte apparaîtra le … » s'affichent dans leurs cas.
- **CA21 : résumé.** Le résumé finit par « ; la carte apparaît le jour même » ou « ; la suivante apparaît dès que la précédente est faite ».
- **CA22 : prochaine et recalcul.**
  - La fiche et l'aperçu de la dernière carte (faite) d'une règle qui attend montrent « Prochaine : date, qui (apparaît ce jour-là) » ; ceux de la carte ouverte d'une règle `le_jour_meme` ajoutent aussi « (apparaît ce jour-là) ».
  - La case « Recalculer aussi la prochaine carte » apparaît sur cette dernière carte quand le rythme change, et envoie `recalculer_carte_ouverte`.
  - Les confirmations de suppression et d'archivage annoncent « La suivante apparaîtra le jour prévu : … ».
- **CA23 : Paramètres.** Une règle qui attend montre « Prochaine : jeu. 10 déc., Enfant 2 (apparaît ce jour-là) » (aperçu lu une fois par version de règle ; repli sur la date seule) et « Ouvrir la dernière carte » si elle est au tableau.
- **CA24 : téléphone et accessibilité.** À 390 × 844, le choix tient sans défilement horizontal, cibles d'au moins 36 px ; `radiogroup` nommé, `aria-checked` ; `accessibilite.test.ts` passe.

**Livraison**

- **CA25 : démonstration et captures.** Le faux serveur suit le mode ; `fiche=recurrente-attente` existe ; les captures de 9.2 sont dans `developpement/frontend/captures/P3-d/`.
- **CA26 : documentation.** Guides FR et EN (chapitre 6, 8.3, 8.4) de même plan et mêmes images ; `developpement/README.md`, `frontend/README.md`, `mise-en-service.md` à jour.
- **CA27 : bout en bout et CI.** `captures.spec.ts` trouve la carte « Sortir les poubelles » quel que soit le jour ; le contrôle de `fumee.spec.ts` passe sur HA 2026.11.3 ; la CI est verte ; couverture Python ≥ 97 % (lignes et branches), panneau ≥ 94 % lignes, 86 % branches, 91 % fonctions et instructions ; bundle identique sous Linux.

---

## 6. Plan technique

### 6.1 Ordre de réalisation

| # | Étape | Fichiers |
|---|---|---|
| 1 | Constantes (4.1) | `const.py` |
| 2 | Modèle : trois champs (4.2) ; `test_models` | `models.py` |
| 3 | Migration 1.8 ; tests de stockage adaptés (mineure 8, « 1.9 acceptée ») et `test_storage_p3d.py` | `storage.py`, `tests/test_storage*.py` |
| 4 | Moteur : `Occurrence.attendue`, `apercu(attendue=…)`, avec ses tests **avant** le gestionnaire | `recurrence.py`, `tests/test_recurrence_calcul.py` |
| 5 | Jeu de test : `common.POUBELLES` reçoit `"apparition": "des_que_faite"` (les tests de P3-a deviennent ceux de ce mode, sans autre changement) ; `common.creer_regle` inchangé ; une constante `ARROSAGE` ou un paramètre pour le jour même | `tests/common.py` |
| 6 | Gestionnaire : garde, `_suivante`, `_naissance`, création, modification, activation, aperçu, `async_faire_naitre_cartes`, `async_annoncer_cartes` (4.4) | `manager.py` |
| 7 | Travail planifié : minuit, étapes, docstrings (3.4.2) | `travail.py`, `const.py` |
| 8 | Notifications (3.5) | `notifications.py` |
| 9 | WebSocket (3.8) | `websocket.py` |
| 10 | Tests Python (7.1) ; `pytest --cov`, `ruff check`, `ruff format --check` | `tests/` |
| 11 | Types (3.9.1) | `api/types.ts` |
| 12 | Logique pure (3.9.1) | `etat/recurrence.ts` |
| 13 | Formulaire (3.9.2) | `composants/kf-repeter.ts` |
| 14 | Fiche, aperçu, Paramètres (3.9.3 à 3.9.5) | `composants/kf-fiche.ts`, `kf-apercu.ts`, `kf-param-recurrences.ts` |
| 15 | Textes et styles | `textes.ts`, `theme.ts` (si besoin) |
| 16 | Tests du panneau (7.2) ; `npm run lint`, `typecheck`, `test:couverture`, `build` (deux fois, même SHA-256) | `frontend/test/**`, `custom_components/kanban_familial/frontend/` |
| 17 | Démonstration (3.9.7) | `frontend/demo/` |
| 18 | Version 1.1.0 (3.10) | manifestes, `package.json`, `package-lock.json`, `CHANGELOG.md`, `tests/test_init.py`, `tests/test_entites_dynamiques.py`, `tests/test_paquet.py` |
| 19 | Bout en bout (3.10) | `e2e/tests/captures.spec.ts`, `e2e/tests/fumee.spec.ts` |
| 20 | Captures (9.2) | `frontend/captures/P3-d/` |
| 21 | Documentation (3.10) | `docs/guide/*.md`, `developpement/README.md`, `frontend/README.md`, `developpement/mise-en-service.md` |
| 22 | Conception et brief commun (section 12) | `conception/conception.html`, `developpement/brief-commun.md` |

### 6.2 Esquisses

**`_suivante`, la branche nouvelle** (entre la fin et le qui) :

```python
if regle.apparition == Apparition.LE_JOUR_MEME and jour > local.date():
    attente = dataclasses.replace(
        regle, attendue_le=jour, version=version, maj_le=maintenant
    )
    self._recurrences[regle.id] = attente
    return [self._changement_regle(Action.MODIFIE, attente, precedente)], None
```

**`travail.py`** :

```python
self._retraits = [
    async_track_time_change(self.hass, self._sur_minuit,
                            hour=HEURE_NAISSANCE.hour, minute=HEURE_NAISSANCE.minute, second=0),
    async_track_time_change(self.hass, self._sur_heure,
                            hour=HEURE_TRAVAIL.hour, minute=HEURE_TRAVAIL.minute, second=0),
]

async def async_passer(self, *, relancer: bool = True, minuit: bool = False) -> None:
    origine = acteur_systeme().origine(Context())
    differer = self.maintenant().time() < HEURE_TRAVAIL
    await self._etape(self.manager.async_faire_naitre_cartes, differer_annonce=differer, origine=origine)
    if minuit or not self.actif:
        return
    ...  # archivage (inchangé)
    if not relancer or not self.actif:
        return
    ...  # relance (inchangée)
    await self._etape(self.manager.async_annoncer_cartes, origine=origine)
```

**`notifications._candidats`** (avant le bloc commun) :

```python
if action is Action.CREE and ticket.annonce_differee:
    return resultat                      # annoncée à 08:00
if (action is Action.MODIFIE and avant is not None
        and avant.annonce_differee and not ticket.annonce_differee):
    return _annonce(manager, ticket)     # « À votre tour » ou « Tâche à prendre »
```

### 6.3 Points d'attention pour le développeur

- **Invariant de concurrence.** Sélection, création et effacement de `attendue_le` dans le même tour de boucle, sans `await` avant `_publier`. Ne pas passer par `async_creer_ticket`.
- **Une seule horloge** : `self._maintenant()` et `_maintenant_local()` dans le gestionnaire, `self.maintenant()` (`dt_util.now()`) dans le travail ; jamais `date.today()`.
- **Tests de P3-a.** Ils décrivent le mode `des_que_faite`, toujours valable : `POUBELLES` le déclare. Les tests WebSocket qui créent une règle sans `apparition` puis attendent la carte suivante au Fait doivent ajouter `"apparition": "des_que_faite"` ; ceux qui ne regardent que la carte n° 1 (créée le lundi 30/11, jour de la règle) passent tels quels.
- **Tests à adapter** : mineure 7 → 8 et « 1.8 acceptée » → « 1.9 acceptée » dans `test_storage.py`, `test_storage_p1d.py`, `test_storage_p2a.py`, `test_storage_p2b.py`, `test_storage_p3a.py`, `test_storage_p3b.py` ; version 1.1.0 dans `test_init.py`, `test_entites_dynamiques.py` ; instantanés qui comparent une règle ou un ticket entier (clés nouvelles) ; tests de `test_travail.py` qui compteraient les minuteries.
- **Le drapeau `annonce_differee`** ne doit jamais être remis à vrai par une écriture de ticket : seul `_construire_carte` le pose.
- **Langue** : textes du panneau et des notifications en français ; `hass.config.language` vaut `en` dans les tests.
- **Prénoms** : jeu neutre partout sauf `demo/`, `e2e/`, `docs/guide/` et les captures.

---

## 7. Tests attendus

### 7.1 Tests Python

Fixtures existantes (`hass`, `freezer`, `manager`, `famille`, `utilisateurs`, `ClientWS`, `appeler_todo`, `appeler_action`, `telephones`, `evenements`), fuseau `Europe/Paris`, horloge au lundi 30/11/2026 à 10 h (`LUNDI_10H`). Règle de référence du jour même : « Sortir les poubelles » lundi et jeudi à 20 h, tour de rôle Enfant 1, Enfant 2, en `le_jour_meme` (carte n° 1 le lundi 30/11 ; faite, la suivante est attendue le jeudi 3/12 ; minuit du 3/12 = `2026-12-02T23:00:00+00:00` ; 08:00 = `2026-12-03T07:00:00+00:00`).

| Fichier | Tests | CA |
|---|---|---|
| `test_storage_p3d.py` (nouveau) | 1.7 → 1.8 (valeurs de 3.2) ; idempotence ; 1.1 → 1.8 ; mineure 1.9 acceptée telle quelle ; premier démarrage en 1.8 ; règle 1.7 avec une carte ouverte future : carte gardée, ouverte, `attendue_le` nul, `le_jour_meme` ; puis au Fait de cette carte, la suivante est attendue | CA1 |
| `test_models.py` (complété) | lecture et écriture des trois champs ; défauts ; `apparition` inconnue refusée (champ) ; `attendue_le` mal formée refusée | CA2 |
| `test_recurrence_calcul.py` (complété) | `apercu` avec `attendue` : rang 0 à la date attendue (`attendue`, non estimée), membre estimé, suivantes à partir d'elle (`dates_fixes`, `apres_fin` estimées) ; fin atteinte par la carte attendue : liste vide | CA18 |
| `test_recurrence_jour_meme.py` (nouveau) | Fait la veille du jour prévu, pour chaque base : pas de carte, `attendue_le`, une publication, pas de `_created` ; date suivante aujourd'hui : carte tout de suite ; création (aujourd'hui : carte ; plus tard : attendue ; rattachement inchangé) ; modification (recalcul : nouvelle date, naissance si aujourd'hui, `conflict` après la fin ; sans recalcul : date gardée, phase ; fin changée : règle terminée) ; changement de mode dans les deux sens ; arrêter, reprendre, supprimer ; Fait → En cours → Fait (rien) puis naissance ; saut d'une carte ouverte ; « après 3 fois » terminée au Fait de la carte 3 ; « le … » ; réparation (une seule fois) ; génération impossible à la naissance (règle arrêtée, avertissement) | CA4, CA8 à CA15 |
| `test_recurrence_minuit.py` (nouveau) | minuterie : 23:59 rien, 00:00 la carte (date, heure, numéro, qui, modèle du jour, `cree_par_systeme`, `annonce_differee`), rotation changée entre-temps suivie, membre archivé sauté ; démarrage la nuit (02:00 : carte, annonce à 08:00) ; démarrage après 08:00 (carte notifiée tout de suite) ; rechargement de l'entrée ; trois passages le même jour : une carte ; arrêt de 5 jours (Q2) : une carte datée du jour prévu, en retard (capteur `en_retard`), puis la suivante sans date passée ; minuit inexistant (`America/Santiago` au passage à l'heure d'été de septembre 2026 ; vérifier dans le `zoneinfo` du venv que 00:00 n'existe pas ce jour-là, sinon prendre un autre jour ou un autre fuseau qui change à minuit) : naissance à 08:00 ; heure d'été (Paris, 29/03 et 25/10/2026 ; New York) | CA5, CA6, CA17 |
| `test_recurrence_p2.py` (complété) | naissance : `_created` à 00:00 avec acteur système ; notification « À votre tour » à 08:00 seulement (et une seule fois) ; « Tâche à prendre » différée pour une carte de groupe ; redémarrage à 10:00 après l'annonce : rien ; arrêt à 08:00 puis démarrage à 10:00 : annonce ; carte faite à 07:30 : pas d'annonce ; parent qui l'a prise : pas d'annonce ; réglage `notifier_assignation` coupé ; aucun événement pour le seul drapeau ; avant la naissance, rien dans `todo`, capteurs, calendrier | CA4, CA7 |
| `test_recurrence_concurrence.py` (complété) | passage puis `recurrence/modifier` à version périmée : `version_conflict` ; changement de mode puis passage : une carte ; passage puis changement de mode : une carte ; arrêt puis passage : rien ; recalcul « aujourd'hui » puis passage : une carte | CA16 |
| `test_recurrence_websocket.py` (complété) | `apparition` : défaut, valeurs, valeur inconnue et `null` (`invalid_format`, champ), `modifier` avec `apparition` seul ; réponses (`ticket: null` attendu, carte créée par le changement de mode) ; instantané et événements avec les champs ; `apercu` d'une règle qui attend ; toujours 36 commandes, protocole 1 | CA18 |
| `test_recurrence_droits.py` (complété) | `apparition` par profil (parent lié, admin non lié : oui ; enfant lié, tablette avec et sans enfant, lecteur, Supervisor, membre archivé : refus, rien n'a changé) ; enfant lié, tablette et `todo` passent la carte en Fait : aucune carte future ; Fait → En cours → Fait par un enfant : rien ; `move_ticket` système : date attendue seulement ; `annonce_differee` et `attendue_le` refusés par `ticket/creer`, `ticket/modifier`, `create_ticket` | CA19 |
| `test_travail.py` (adapté) | les deux minuteries retirées au déchargement ; étapes dans l'ordre ; une erreur d'une étape n'empêche pas la suivante | CA5 à CA7 |
| `test_init.py`, `test_entites_dynamiques.py`, `test_paquet.py`, `test_vitrine_hacs.py` | version 1.1.0, journal daté, vitrine identique | CA3 |

### 7.2 Tests du panneau (Vitest, jsdom)

| Fichier | Tests | CA |
|---|---|---|
| `recurrence-etat.test.ts` (complété) | brouillon nouveau en `le_jour_meme` ; `brouillonDepuisRegle` (champ absent : `le_jour_meme`) ; `champsCreationRegle` envoie `apparition` ; `differenceRegle` l'envoie seulement s'il change ; `rythmeChange` l'ignore ; `resumeEnClair` avec les deux suffixes (jeu neutre) ; `regleAttend` | CA20, CA21 |
| `fiche-recurrence.test.ts` (complété) | création : le choix (défaut, bascule, `aria-checked`), charge de `recurrence/creer` ; information « La première carte apparaîtra le … » ; édition : préremplissage, aide du changement de mode, charge de `recurrence/modifier` ; dernière carte faite d'une règle qui attend : historique « Prochaine … (apparaît ce jour-là) », case « Recalculer aussi la prochaine carte » quand le rythme change, refus `conflict` en tête ; confirmations « La suivante apparaîtra le jour prévu » | CA20, CA22 |
| `apercu.test.ts` (complété) | « Prochaine … (apparaît ce jour-là) » sur la dernière carte d'une règle qui attend ; rien sur une ancienne carte ; carte ouverte `le_jour_meme` | CA22 |
| `parametres-recurrences.test.ts` (complété) | ligne « Prochaine … (apparaît ce jour-là) » ; un seul appel d'aperçu par version ; relu après un changement de version ; repli sans aperçu ; « Ouvrir la dernière carte » (présent, absent si archivée) | CA23 |
| `repeter-apercu.test.ts` (complété) | disposition étroite (`narrow`) du choix ; l'aperçu n'est pas relu quand seul le mode change (dates identiques) ou l'est sans effet, au choix du développeur, testé | CA24 |
| `accessibilite.test.ts` (complété) | `radiogroup` nommé « Quand la carte apparaît-elle ? », radios, aides liées | CA24 |
| `etat-tableau.test.ts` (complété) | règles avec `apparition`, `attendue_le` appliquées et remplacées par les événements | CA18 |

---

## 8. Cas limites tranchés (du côté prudent)

| # | Cas | Décision |
|---|---|---|
| CL1 | Règle `le_jour_meme`, dernière carte faite le jour même avant l'heure de la règle quotidienne | `date_suivante` donne demain : date attendue, naissance demain à 00:00 |
| CL2 | Règle « après avoir été finie, 1 jour », faite à 23:59 | date attendue = demain ; naissance une minute plus tard, annoncée à 08:00 |
| CL3 | Carte attendue pour un membre archivé entre-temps | impossible tant que la règle est active (archivage refusé, P2-a) ; filet : `membre_suivant` saute les inactifs |
| CL4 | Projet du modèle archivé entre-temps | refusé tant que la règle est active (P3-a) ; filet : règle arrêtée à la naissance, avertissement |
| CL5 | HA arrêté le jour prévu, et la date de fin « le … » dépassée au redémarrage | la carte attendue naît (sa date était avant la fin) ; la fin s'applique à la suivante |
| CL6 | Deux règles attendues le même jour | une publication avec les deux cartes |
| CL7 | Parent qui modifie la règle à 00:00:00, avant que la tâche du passage s'exécute | sa commande passe d'abord (version) ; le passage voit l'état d'après |
| CL8 | Parent réassigné entre minuit et 08:00 | « X vous confie… » au geste, puis « À votre tour » à 08:00 (doublon accepté, rare) |
| CL9 | Carte née la nuit puis archivée ou supprimée avant 08:00 | aucune annonce (archivée : `envois_de` l'écarte ; supprimée : plus de ticket) |
| CL10 | Règle `des_que_faite` avec une `attendue_le` (fichier modifié à la main) | le passage fait naître la carte, comme pour `le_jour_meme` |
| CL11 | Règle attendue dont la dernière carte a été archivée (règle mensuelle, plus de 14 jours) | la règle s'arrête, reprend ou se supprime dans les Paramètres ; pour la modifier, attendre la naissance (R3, question de la section 13) |
| CL12 | Aperçu d'un brouillon d'édition qui change le rythme sans recalcul | la date attendue reste la première puce (elle ne bouge pas sans la case) |

---

## 9. Page de démonstration et captures

### 9.1 Démonstration

Voir 3.9.7. Paramètres d'URL : `fiche=recurrente-creation` (montre maintenant le choix), `fiche=recurrente-attente` (nouveau), `ecran=parametres&ouvrir=recurrences`.

### 9.2 Captures (`developpement/frontend/captures/P3-d/`, PNG, prénoms d'exemple)

| # | Taille | Contenu | URL (relative à `npm run demo`, `http://localhost:5173`) |
|---|---|---|---|
| 1 | 1280 × 800 | fiche de création : « Quand la carte apparaît-elle ? », résumé « … ; la carte apparaît le jour même », 3 dates | `/demo/?profil=parent&fiche=recurrente-creation&defiler=resume` |
| 2 | 390 × 844 | téléphone : la même section | `/demo/?profil=parent&fiche=recurrente-creation&narrow=1&defiler=repeter` |
| 3 | 1280 × 800 | fiche de la dernière carte faite d'une règle qui attend : historique « Prochaine : jeu. …, Tom (apparaît ce jour-là) » | `/demo/?profil=parent&fiche=recurrente-attente&defiler=historique` |
| 4 | 1280 × 800 | Paramètres › Tâches récurrentes : une règle qui attend, une avec sa carte | `/demo/?profil=parent&ecran=parametres&ouvrir=recurrences` |
| 5 | 390 × 844 | téléphone : les mêmes Paramètres | `/demo/?profil=parent&ecran=parametres&ouvrir=recurrences&narrow=1` |

**Comment les produire** (outils déjà utilisés par le projet, rien à installer au système) :
- bureau : Edge sans interface, comme P3-a et P3-c : `msedge --headless=new --window-size=1280,800 --virtual-time-budget=6000 --screenshot=<fichier> <URL>` (pour une page qui défile, fenêtre de 1280 × 3200 recadrée, comme P3-b) ;
- téléphone : la fenêtre sans interface ne descend pas sous 500 px. Prendre **Playwright en local**, déjà dépendance de `developpement/e2e/` (`npm ci` dans `e2e/`), avec Edge : `npx playwright screenshot --channel msedge --viewport-size "390,844" --wait-for-timeout 1500 "<URL>" <fichier>` (options vérifiées dans `playwright-core` ; contrôler avec `npx playwright screenshot --help`). Repli : le panneau Navigateur de l'application Claude, comme P3-a ;
- le bout en bout ne produit pas ces captures : ses images vont au guide (`captures-guide`), pas au lot.

---

## 10. Risques

| # | Risque | Hypothèse et parade |
|---|---|---|
| R1 | Minuterie de minuit manquée (fuseau sans minuit, HA arrêté, boucle très chargée) | naissances aussi à 08:00 et au démarrage, idempotentes (3.4.2) |
| R2 | Une automatisation d'annonce sur `_created` parle à minuit | documenté (README, guide 8.3) : condition d'heure, ou déclencheur sur un capteur |
| R3 | Une règle qui attend ne s'édite que depuis sa dernière carte ; archivée (règle mensuelle), plus d'édition avant la naissance | arrêter, reprendre, supprimer restent dans les Paramètres ; l'édition revient à la naissance. Question de la section 13 |
| R4 | Le panneau 1.0.0 d'une tablette restée ouverte crée une règle sans `apparition` | défaut `le_jour_meme` (celui voulu) ; bandeau « nouvelle version » (P3-c) |
| R5 | Bundle et empreinte changent avec la version | reconstruction, CI qui compare |
| R6 | Retour en 1.0.0 puis retour : `apparition` et dates attendues perdues | réparation au passage (3.4.4) ; `des_que_faite` à refaire à la main ; écrit dans « À savoir » de 1.1.0 |
| R7 | Les tests de P3-a supposent la carte suivante créée au Fait | `POUBELLES` en `des_que_faite` ; les nouveaux tests couvrent le défaut |
| R8 | Captures du guide (bout en bout) qui dépendent du jour de la semaine | rattachement du ticket (3.10) |
| R9 | Couverture : beaucoup de branches nouvelles dans `manager.py` et `travail.py` | tests de 7.1 par branche ; seuils inchangés |
| R10 | Doublon de notification au parent réassigné la nuit (CL8) | rare, accepté |

**Non vérifiable sans vraie HA** (carte l06) :
- la minuterie de minuit et le rattrapage sur HA OS (redémarrage réel, mise à jour nocturne) ;
- « À votre tour » à 08:00 sur un vrai téléphone ;
- le chargement d'un vrai fichier 1.7 de la maison (la migration est testée sur des fichiers de test) ;
- le choix et l'affichage sur la tablette de 10 pouces et dans l'app Companion ;
- le retour arrière réel en 1.0.0 par HACS.

Le bout en bout vérifie, lui, l'installation depuis le zip, la migration d'un stockage neuf et l'absence de carte avant son jour (3.10).

---

## 11. Écarts avec la maquette `FicheRecurrente.dc.html` (lue seulement, non modifiée)

- **E1.** Le choix « Quand la carte apparaît-elle ? » n'est pas dans la maquette : il suit le style de « Elle revient » (deux boutons radio avec titre et aide), placé après les réglages du rythme.
- **E2.** « Prochaine … (apparaît ce jour-là) » et « Recalculer aussi la prochaine carte » sont nouveaux.
- **E3.** Les Paramètres montrent « Prochaine » pour une règle qui attend, et « Ouvrir la dernière carte » (la maquette `Parametres.dc.html` n'a pas la carte « Tâches récurrentes », écart E9 de P3-a).

Écarts internes au lot, décidés ici : drapeau `annonce_differee` stocké ; annonce différée aussi pour « Tâche à prendre » ; naissances aussi à 08:00 ; une fin atteinte par la carte attendue termine la règle à la modification ; réparation au passage.

---

## 12. Mises à jour de la conception et du brief commun (à reporter dans la PR)

**`conception/conception.html`** :
1. Section 6, « Règle de récurrence » : ligne `apparition` inchangée ; ligne nouvelle `attendue_le` (« date de la prochaine carte, pas encore créée, en mode le_jour_meme ; effacée à sa naissance, à l'arrêt, à la fin ; lot P3-d, stockage 1.8 ») ; ligne `état` : « stockage 1.6, puis 1.8 ».
2. Section 6, Ticket : `annonce_differee` (« « À votre tour » à envoyer à 8 h, carte née la nuit ; lot P3-d »).
3. Section 9 : le travail planifié (minuit : naissances ; 8 h : naissances, archivage, relances, annonces ; démarrage) ; `_created` d'une carte née la nuit part à minuit.
4. Section 10 : « version 1.0.1 » → **1.1.0** (l. 744), P3-d livré à la fusion.
5. Section 11 : Q1 à Q3 de P3-d restent « à confirmer ».

**`developpement/brief-commun.md`**, puce « décidé le 06/12/2026 (lot P3-d, version 1.1.0) » : stockage 1.8 (`apparition`, `attendue_le`, `annonce_differee`), naissance à minuit avec filet à 8 h, annonce différée par drapeau, API 36 commandes, protocole 1. La ligne « Version » de P4 garde sa règle SemVer.

**`CLAUDE.md`** (pilotage) : la ligne P3-d du tableau des lots dit « version 1.0.1 » : 1.1.0.

---

## 13. Questions pour l'utilisateur

Les replis Q1 à Q3 de P3-d sont appliqués (brief) et restent à confirmer ; ils ne bloquent pas. Une seule question nouvelle, avec un repli :

- **Q4 (P3-d) : modifier une tâche récurrente pendant qu'elle attend sa carte.** Entre le passage en Fait et le jour prévu, la tâche s'édite depuis sa dernière carte, dans la colonne Fait. Pour une tâche mensuelle, cette carte est archivée au bout de 14 jours : il ne reste alors, dans les Paramètres, qu'Arrêter, Reprendre et Supprimer. *Repli appliqué :* c'est accepté pour cette version ; la tâche redevient modifiable dès que sa carte apparaît. L'autre choix (un lot suivant) : un bouton « Modifier » dans les Paramètres, qui ouvre le formulaire « Répéter » sans carte.

---

## 14. Sources

**Home Assistant**
- Helpers de temps (`async_track_time_change` : « Run something when the local time matches a pattern » ; la fonction reçoit l'instant) : https://contributors.home-assistant.io/core/integrations/events/ (redirigée depuis https://developers.home-assistant.io/docs/integration_listen_events)
- `homeassistant/util/dt.py` (venv, HA 2026.11.3), `find_next_time_expression_time`, l. 544-562 : une heure locale qui n'existe pas (passage à l'heure d'été) est sautée jusqu'à la prochaine occurrence qui existe ; l. 564-600 : heures ambiguës
- `homeassistant/helpers/storage.py` (venv), l. 484-513 : une version différente passe par `_async_migrate_func`, puis le fichier est réécrit à la version du code ; une majeure plus récente lève `UnsupportedStorageVersionError`
- `homeassistant/helpers/start.py` : `async_at_started`, déjà utilisé par `travail.py` (P2-b, 3.8)

**Playwright**
- `npx playwright screenshot` : options `--viewport-size` et `--wait-for-timeout` relevées dans `playwright-core` (`lib/coreBundle.js`) d'une installation de `developpement/e2e/` ; liste complète par `npx playwright screenshot --help`

**Projet**
- `developpement/brief-P3-d.md`, `brief-commun.md` ; analyses P2-b (3.8, 3.10), P3-a (3.3 à 3.10, 13 bis, 13 ter), P4 (3.3, couverture, bout en bout) ; `conception/conception.html`, sections 5, 6, 9, 10, 11 ; maquette `FicheRecurrente.dc.html` ; `storage.py` (contrat des mineures).

---

## 15. Ajout en cours de lot : CA28, l'ordre des couloirs en mode enfants

Demandé par l'utilisateur pendant le développement (06/12/2026), transmis par l'orchestrateur ; même version 1.1.0.

- **CA28 : le couloir de l'enfant choisi passe en premier.** En mode enfants, dans le panneau et dans la carte murale en disposition `couloirs`, le couloir de l'enfant choisi (touché sur la tablette, « Qui es-tu ? » ou « C'est moi », ou l'enfant lié au compte) est le premier ; les autres couloirs gardent leur ordre, à la suite. Sans enfant choisi (un parent), rien ne change. Quand l'enfant change, ou qu'on revient à « Qui es-tu ? » puis qu'un autre enfant est choisi, l'ordre suit.
  - Plan : une fonction pure `couloirsDansLOrdre(enfants, choisi)` dans `etat/mode-enfants.ts`, appelée par `kf-vue-enfants.ts` (disposition large ; la disposition téléphone montre déjà un seul couloir, celui de l'enfant choisi).
  - Tests : `test/couloirs-ordre.test.ts` (fonction pure ; tablette : ordre avec un enfant choisi, après un changement d'enfant et après « Ce n'est pas moi » ; enfant lié en vue globale ; parent inchangé ; carte murale en `couloirs`, tablette et parent).
  - Capture : `captures/P3-d/couloirs-enfant-choisi-tablette.png`. `CHANGELOG.md` (section 1.1.0) et les guides (chapitre du mode enfants) le disent.

---

## 16. Après relecture

Constats du relecteur traités par le correcteur (07/12/2026), même version 1.1.0, protocole 1.

1. **Carte remise de Fait à En cours, puis « Recalculer ».** Le gestionnaire testait la carte ouverte avant la date attendue : dans le cas de 3.6.6, il déplaçait l'ancienne carte `n` et gardait la date attendue de l'ancien rythme. Désormais, quand la règle attend (`attendue_le` non nul), `recalculer_carte_ouverte` recale la date attendue (si le rythme change) et ne touche à aucune carte ; la réponse de `recurrence/modifier` n'a alors `ticket` que si une carte naît. Panneau : la case dit « Recalculer aussi la prochaine carte » dès que la règle attend, quelle que soit la carte ouverte dans la fiche. Tests : `test_recalcul_apres_retour_de_fait` (gestionnaire et API), `test_recalcul_apres_retour_de_fait_qui_seul`, libellés dans `fiche-recurrence.test.ts`.
2. **L'aperçu ignorait la case.** `recurrence/apercu` accepte `recalculer` (booléen facultatif, défaut faux ; lecture, aucun droit nouveau). Pour un brouillon d'édition d'une règle qui attend et dont le rythme change, la date attendue est recalée comme à l'enregistrement ; une date après la fin « le … » donne une erreur de validation du champ `fin` (même message que le refus `conflict`). Le panneau l'envoie quand la case est proposée et cochée, et relit l'aperçu quand elle change. Tests : `test_apercu_avec_recalcul*` (gestionnaire et API), `recurrence-etat.test.ts`, `fiche-recurrence.test.ts`.
3. **« Après avoir été finie » : la carte naissait tout de suite.** `_recaler_attendue` part, en `apres_fin`, du passage en Fait de la dernière carte (date locale) plus la nouvelle période, jamais dans le passé (`date_suivante`) ; un début saisi plus tard l'emporte. Sans passage en Fait (carte sautée, supprimée, carte n° 1 attendue) : la règle de 3.6.2. Tests : `test_recalcul_apres_fin_part_du_fait`, `test_recalcul_apres_fin_jamais_dans_le_passe`.
4. **Règle invalide : avertissement à chaque passage.** La réparation (3.4.4) arrête maintenant une règle active invalide (`active: false`, `attendue_le: null`, `version + 1`, une publication), avec l'avertissement « … arrêtée : … » de la génération impossible (3.6.4 de P3-a) ; le passage suivant ne la voit plus. La règle de test des migrations (`_donnees_1_2`, « ensemble » sans membre) est désormais arrêtée dans son fixture. Test : `test_reparation_regle_invalide`.
5. **Branches non couvertes.** Tests ajoutés : `test_recalcul_carte_n1_attendue` (pas de `derniere_date`), `test_recalcul_sans_date_trouvee` (aucune date), `test_dechargee_pendant_la_relance` (garde `actif` avant les annonces, `travail.py`).

Hors constats : trois tests du panneau sur les étoiles de la semaine dépendaient d'une date fixe (`semaine_fin` du 7/12/2026), échue le jour de la relecture ; le compte de test a maintenant une fin de semaine lointaine, et le test de CL13 garde sa date explicite.
