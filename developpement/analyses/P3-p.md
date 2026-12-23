# Analyse du lot P3-p : « mes tâches » et création sans doublon

Lot P3-p du Kanban familial, carte **d39**. Analyse du 22/12/2026, branche `p3p-mes-taches`, tirée de `main` en 1.9.0 (stockage 1.16, 50 commandes, protocole 1).

**Version cible : 1.10.0.** Stockage 1.16 → **1.17**, toujours 50 commandes et protocole 1, sept actions au lieu de six.

**Méthode.** Les constats viennent de la lecture du code de cette branche et de Home Assistant 2026.11.3. Ce qui n'est pas vérifié est marqué « supposé ». Aucun test n'a été lancé.

Chemins abrégés : `K/` = `developpement/custom_components/kanban_familial/`, `T/` = `developpement/tests/`, `HA/` = le paquet `homeassistant` 2026.11.3.

---

## 1. Contexte

Décidé le 22/12/2026 : une application de téléphone, celle d'un parent, doit confier une idée au Kanban puis montrer au parent ses propres tâches. Elle appelle les actions par l'API REST de Home Assistant, avec le compte du parent.

Il manque une action de lecture, `mes_taches`, et un moyen de rejouer `create_ticket` sans créer de doublon.

Le second besoin est réel : quand la connexion tombe, HA termine quand même l'action (`shield`, `HA/components/api/__init__.py` l. 443-457). L'application ne reçoit rien, alors que le ticket existe.

| Décision qui s'applique | Source |
|---|---|
| Contenu de la réponse, liste des refus, règles de la référence | brief P3-p |
| Un compte lié à un membre archivé ne fait que lire, même administrateur | brief commun, 30/11/2026 |
| Un administrateur non lié a les droits d'un parent | brief commun, 28/11/2026 |
| Le Supervisor ne fait que lire ; une action sans utilisateur agit en système | brief commun, 30/11/2026 |
| Une mineure du stockage n'ajoute que des champs facultatifs, par une étape idempotente | `K/storage.py` l. 9-22 |
| Ni fusion, ni tag, ni release sans accord | brief P3-p |

## 2. Périmètre

**Dans le lot :** l'action `mes_taches`, le champ `reference` et la clé `deja_cree` de `create_ticket`, le stockage 1.17, les tests, la documentation, la version 1.10.0.

**Hors lot :**

| Sujet | Où |
|---|---|
| L'application elle-même | autre projet |
| Les tâches « À prendre » | plus tard, sans changer le contrat (Q3) |
| Une `version` attendue dans `move_ticket` | non demandé ; voir D4 |
| Panneau, carte, notifications, assistants | interdits par le brief |

## 3. Écarts entre le brief et le code

- **D1. Il n'y a pas de verrou d'écriture.** L'atomicité vient de l'absence d'`await` entre le contrôle et l'écriture en mémoire (`K/manager.py` l. 11-17). Le lot suit cette règle et n'ajoute pas de verrou.
- **D2. `?return_response` ne vaut pas pour toutes les actions.** `move_ticket` n'a pas de réponse : avec ce paramètre, l'API REST rend 400. Il est obligatoire pour `mes_taches`, facultatif pour `create_ticket`. À écrire dans les guides.
- **D3. « Assist » n'est pas toujours sans utilisateur.** Un script appelé par un compte connecté porte ce compte (supposé pour Assist) : `mes_taches` répond alors pour ce compte, ce qui est juste. Seul un appel sans utilisateur est refusé.
- **D4. `version` est informative.** `move_ticket` ne l'accepte pas : un déplacement depuis l'application s'applique à l'état du moment.
- **D5. « Erreur traduite » ne vaut pas pour REST.** Les erreurs portent bien une clé de traduction, mais l'API REST ne rend que le message, en français (`str(ex)`, l. 460-467), sans code. Une application ne doit pas analyser ce texte.
- **D6. Un projet archivé peut avoir des tâches ouvertes.** Son archivage n'est refusé que pour une règle active (`K/manager.py` l. 2018-2033). Une tâche peut donc citer un projet absent de `projets`.
- **D7. La référence passe dans l'événement `call_service` de HA**, comme les données de toute action (`HA/core.py` l. 3010-3018). L'intégration ne peut pas l'empêcher. Ses propres événements ne la portent pas. Les guides diront qu'une référence n'est pas un secret.
- **D8. `changed_states` accompagne toute réponse REST.** À une création, HA y met les états changés par l'appel, dont les capteurs des membres. Comportement de HA, déjà présent en 1.9.0. L'interdiction du brief porte sur `service_response`.
- **D9. Aucun fichier de diagnostics n'existe** dans l'intégration : rien à y filtrer.

---

## 4. Choix techniques

### 4.1 Où ranger la référence : une collection à part

**Choix :** une nouvelle clé de premier niveau dans le stockage, `references_tickets`, et rien dans `Ticket`.

```json
"references_tickets": {
  "3f2a9c0d1b8e4f7a9c0d1b8e4f7a9c0d": {
    "compte": "<id du compte HA>",
    "reference": "idee-0001"
  }
}
```

**Pourquoi pas un champ de `Ticket` :**

- `Ticket.as_dict` sert à la fois au fichier et au WebSocket (instantané, changements, réponses). Le champ fuirait partout, avec l'identifiant du compte.
- L'écarter d'`as_dict` serait pire : `_async_ecrire_ticket` reconstruit le ticket depuis `as_dict` (l. 2287-2303). La référence disparaîtrait à la première modification, et le doublon reviendrait.
- À part, aucune sortie ne peut la montrer : `instantane()`, `evenements.py`, `presentation.py` et les notifications ne lisent que des `Ticket`. Une sortie ajoutée plus tard ne fuira pas non plus.

Elle reste « gardée avec le ticket » : écrite dans la même sauvegarde, effacée avec lui.

**Au chargement :** clé absente, collection vide. Entrée mal formée : `ErreurValidation`, fichier intact, comme les autres collections. Entrée dont le ticket n'existe plus, ou même couple compte et référence en double (fichier modifié à la main) : retirée avec un avertissement qui ne cite pas la référence ; pour un double, on garde la première.

### 4.2 Retour en 1.9.0

**Oui, la 1.9.0 lit un fichier 1.17.** La majeure est la même, `migrer` rend les données telles quelles (`K/storage.py` l. 531-533) et `_charger` ignore une clé inconnue.

HA réécrit aussitôt le fichier en 1.16, clé comprise. La première écriture faite par la 1.9.0 perd les références, pas les tickets. De retour en 1.10.0, un appel rejoué avec une référence d'avant crée alors un nouveau ticket. À écrire dans le CHANGELOG.

### 4.3 Atomicité

`_contexte_action` contient la seule attente avant l'écriture (`async_get_user`). Ensuite tout s'enchaîne dans le même tour de boucle : droits, recherche, création en mémoire, publication. La première attente suivante est la sauvegarde.

Une méthode du gestionnaire porte cette garantie, pour qu'aucun appelant ne sépare les deux étapes :

```python
async def async_creer_ticket_une_fois(
    self, titre, projet, *, reference: ReferenceAppel, origine=None, **champs
) -> tuple[Ticket, bool]:  # (ticket, deja_cree)
    existant = self.ticket_par_reference(reference)
    if existant is not None:
        await self.async_attendre_sauvegardes()
        return existant, True
    return await self.async_creer_ticket(
        titre, projet, origine=origine, reference=reference, **champs
    ), False
```

- `async_creer_ticket` reçoit un paramètre interne `reference` et range l'entrée juste après `self._tickets[ticket.id] = ticket`, donc avant `_publier` et dans la même sauvegarde. Il n'entre pas dans `_CHAMPS_CREATION_TICKET`.
- `async_attendre_sauvegardes` n'écrit rien. Sans elle, le second de deux appels simultanés répondrait avant que le ticket soit sur le disque.
- La recherche parcourt la collection (quelques milliers d'entrées au plus) : pas de second index à tenir à jour.

### 4.4 Ordre des contrôles de `create_ticket`

1. Schéma (`reference` : texte, espaces retirés autour, 1 à 64 caractères, casse respectée ; `null` et nombre refusés).
2. Entrée chargée, acteur.
3. Projet, membres, groupe, échéance : code actuel, inchangé.
4. `verifier_creation` : **les droits**.
5. Avec une référence : `verifier_reference(acteur)`, qui refuse le système.
6. Recherche, puis création.

L'étape 3 reste avant les droits parce que ceux d'un enfant dépendent des assignés résolus. Elle ne dit rien d'une référence.

**Conséquences pour un appel rejoué :**

| Situation | Résultat |
|---|---|
| Titre, projet ou autre champ différent du premier appel | ticket existant, inchangé ; le nouveau contenu est ignoré |
| Ticket déplacé, renommé, réassigné ou archivé | ticket existant, avec son statut du moment |
| Projet, membre ou groupe archivé depuis | ticket existant : le refus d'un archivé vient après la recherche |
| Nom de projet changé, projet supprimé, date invalide | 400 : la demande n'est plus lisible |
| Compte devenu lecteur | 400, sans dire si la référence existe |
| Enfant ou tablette, boîte à idées fermée depuis | 500, comme une création |

Les guides conseillent l'**identifiant** du projet, qui ne change jamais.

La recherche parcourt tous les tickets, archivés compris. Elle porte sur le couple (compte HA, référence) : un autre compte ne trouve rien et crée son ticket. Un compte relié à un autre membre garde ses références.

`reference` ne passe pas dans les champs donnés à `verifier_creation`, sinon un enfant et la tablette seraient refusés (`CHAMPS_CREATION_*`). Ils peuvent donc s'en servir, dans la limite de ce qu'ils ont le droit de créer : le brief ne refuse que l'appel sans utilisateur.

### 4.5 Ce que contient `mes_taches`

- **Réutilisé :** `STATUTS_OUVERTS`, `cle_tableau` (ordre du tableau : À faire, En cours, En attente) et `en_retard`, avec `dt_util.now()` comme les capteurs. Une échéance sans heure est en retard le lendemain à 0 h, avec une heure à la minute suivante.
- **Pas réutilisé :** `resume` des assistants, qui rend des prénoms, des motifs et des codes anglais. `assistants/` ne change pas.
- **Plusieurs assignés :** la tâche apparaît chez chacun. La réponse ne dit pas qu'elle est partagée.
- **Envies :** tout ticket dont `envie` n'est pas nul est exclu, même accordé (`debitee`) et sorti des Idées. C'est la règle des assistants (`presentation.visible`). Voir Q4.
- **Projet archivé :** la tâche reste, comme dans les capteurs. L'appelant doit accepter un `projet` absent de la liste (D6).
- **Groupes :** ceux de `groupes_actifs()` dont le membre fait partie, groupes par défaut compris.
- **Pas de limite de nombre** : le contrat n'a pas de champ pour signaler une liste coupée.

### 4.6 `deja_cree` est additif

`create_ticket` rend aujourd'hui `{ticket_id, statut}`, et seulement si on demande la réponse. Une clé de plus ne change rien pour une automatisation qui lit les deux autres. `deja_cree` est toujours présent, `false` sans référence. Seul un test comparait la réponse entière (`T/test_services.py` l. 111).

Nouveauté à signaler : pour un ticket existant, `statut` peut valoir `en_cours`, `en_attente` ou `fait`.

---

## 5. Contrat des deux actions

### 5.1 `mes_taches`

`SupportsResponse.ONLY`, schéma vide et fermé : tout champ est refusé.

```http
POST /api/services/kanban_familial/mes_taches?return_response
Authorization: Bearer <JETON>
```

```json
{
  "changed_states": [],
  "service_response": {
    "contrat": 1,
    "membre": "claire",
    "taches": [
      {
        "ticket_id": "3f2a9c0d1b8e4f7a9c0d1b8e4f7a9c0d",
        "titre": "Payer la cantine",
        "projet": "ecole",
        "statut": "a_faire",
        "echeance": "2026-12-24",
        "heure_echeance": "18:30",
        "en_retard": false,
        "version": 3
      }
    ],
    "projets": [
      {"id": "ecole", "nom": "École", "icone": "mdi:school", "couleur": "#1e88e5"}
    ],
    "groupes": [{"id": "parents", "nom": "Parents"}]
  }
}
```

- `statut` : `a_faire`, `en_cours` ou `en_attente`.
- `echeance` : `AAAA-MM-JJ` ou `null`. `heure_echeance` : `HH:MM`, heure de HA, ou `null`.
- Les listes peuvent être vides, jamais absentes. Une clé ajoutée plus tard ne change pas `contrat`.

### 5.2 `create_ticket` avec une référence

```http
POST /api/services/kanban_familial/create_ticket?return_response
Authorization: Bearer <JETON>
Content-Type: application/json

{"titre": "Réserver le camping", "projet": "vacances", "statut": "idee", "reference": "idee-0001"}
```

Premier appel, puis le même rejoué après une validation de l'idée (`service_response`) :

```json
{"ticket_id": "9c0d1b8e4f7a9c0d3f2a9c0d1b8e4f7a", "statut": "idee", "deja_cree": false}
{"ticket_id": "9c0d1b8e4f7a9c0d3f2a9c0d1b8e4f7a", "statut": "a_faire", "deja_cree": true}
```

### 5.3 Codes HTTP

| Cas | Code | Corps |
|---|---|---|
| Succès, création ou ticket existant | 200 | JSON ci-dessus |
| Jeton absent, faux ou révoqué | 401 | réponse de HA |
| `mes_taches` sans `?return_response` ; `move_ticket` avec | 400 | message de HA, en anglais |
| Champ inconnu, `reference` vide, trop longue ou non textuelle | 400 | « Bad Request », sans détail |
| Action inconnue (intégration absente ou trop ancienne) | 400 | « Bad Request », sans détail |
| Droits refusés (`non_autorise`), dont tous les refus de `mes_taches` et la référence sans utilisateur | **400**, ni 401 ni 403 | `{"message": "…"}` en français |
| Projet, membre ou groupe inconnu ; date invalide | 400 | `{"message": "…"}` |
| Kanban non chargé | 400 | `{"message": "…"}` |
| Conflit d'état (boîte à idées fermée) | **500** | `{"message": "…"}`, et une erreur au journal de HA |

On garde les classes d'erreur actuelles : lever `Unauthorized` donnerait 401, et l'application croirait son jeton mort.

### 5.4 Droits par profil

| Profil (`droits.py`) | Appelant | `mes_taches` | `reference` |
|---|---|---|---|
| `PARENT` | compte lié à un parent, administrateur ou non | ses tâches | oui |
| `PARENT` | administrateur non lié | refusé | oui |
| `PARENT` | système, sans utilisateur | refusé | refusée |
| `ENFANT` | compte lié à un enfant | ses tâches (Q2) | oui, idée ou création directe |
| `ECRAN` | écran partagé, même lié à un membre ou administrateur | refusé | oui, idée seulement |
| `LECTEUR` | compte non lié, membre archivé, Supervisor, compte supprimé | refusé | refusée, comme toute création |
| `INCONNU` | jamais produit par une action ; traité par prudence | refusé | refusée |

---

## 6. Critères d'acceptation

### `mes_taches`

- **CA1.** L'action exige une réponse, refuse tout champ et rend exactement les clés de 5.1, avec `contrat: 1`.
- **CA2.** `taches` contient les tickets non archivés À faire, En cours ou En attente dont le membre est un des assignés, dans l'ordre du tableau. Idées, faits, archivés, tickets de groupe non pris et tickets d'un autre en sont absents.
- **CA3.** Une envie n'y figure jamais, ni en attente, ni accordée.
- **CA4.** `en_retard` est identique au capteur, avec et sans heure, à l'heure de HA.
- **CA5.** `projets` n'a que les actifs, `groupes` que les groupes actifs du membre. La tâche d'un projet archivé reste listée.
- **CA6.** La réponse ne contient ni description, ni motif, ni étoile, ni étiquette, ni prénom ou identifiant d'un autre membre, ni compte HA, ni `person`.
- **CA7.** Réponse et refus suivent la table 5.4. Chaque refus est une `ServiceValidationError` traduite (`non_autorise`).
- **CA8.** L'appel n'écrit rien, ne publie rien et n'émet aucun événement du Kanban.

### Référence

- **CA9.** Même compte et même référence : le ticket existant, `deja_cree: true`, sans écriture, publication, événement ni notification.
- **CA10.** CA9 reste vrai si le ticket a changé de colonne, de titre, de projet ou d'assigné, s'il est archivé, après un redémarrage, et si le projet demandé a été archivé.
- **CA11.** Deux appels simultanés, par l'action comme par REST, créent un seul ticket : un `false`, un `true`, le même identifiant.
- **CA12.** Deux comptes avec la même référence ont chacun leur ticket ; aucune réponse ne révèle l'autre.
- **CA13.** Sans utilisateur, la référence est refusée et rien n'est créé. Sans référence, l'automatisation marche comme avant.
- **CA14.** Les droits passent avant la recherche : un compte devenu lecteur reçoit le même refus, que la référence existe ou non.
- **CA15.** `reference` vide, de 65 caractères, `null` ou numérique est refusée ; 64 caractères passent ; les espaces autour ne comptent pas.
- **CA16.** Sans référence, `create_ticket` se comporte comme en 1.9.0, avec `deja_cree: false` en plus quand on demande la réponse.
- **CA17.** Supprimer le ticket efface sa référence ; un nouvel appel crée un ticket (Q1).
- **CA18.** Ni la référence ni le compte n'apparaissent dans : instantané, changements et réponses WebSocket, événements `kanban_familial_*`, gestes et journal des assistants, états et attributs, notifications, `Ticket.as_dict`.

### Stockage et livraison

- **CA19.** Un fichier 1.16 se charge et passe en 1.17 avec une collection vide, sans autre changement. L'étape est idempotente. Un fichier 1.17 se relit à l'identique.
- **CA20.** Entrée orpheline ou en double : retirée. Entrée mal formée : chargement refusé, fichier intact.
- **CA21.** Par REST, les codes sont ceux de 5.3.
- **CA22.** Toujours 50 commandes et protocole 1 ; panneau, carte, notifications et assistants inchangés.
- **CA23.** Version 1.10.0 partout, traductions, icône, guides FR et EN, CHANGELOG et README à jour ; CI verte.

---

## 7. Plan technique, dans l'ordre

1. **`K/const.py`** : `STORAGE_MINOR_VERSION = 17` et sa ligne d'historique ; `SERVICE_MES_TACHES = "mes_taches"`, ajouté **à la fin** de `SERVICES` (un test compare l'ordre à celui de `services.yaml`) ; `REFERENCE_MAX = 64` ; `CONTRAT_MES_TACHES = 1`.
2. **`K/models.py`** : `ReferenceAppel(compte, reference)`, gelée, avec `from_dict` et `as_dict`. `Ticket` ne change pas.
3. **`K/storage.py`** : `_migrer_1_17`, un seul `setdefault("references_tickets", {})`, avec le retour arrière de 4.2 dans sa description ; ajout à `MIGRATIONS`.
4. **`K/manager.py`** :
   - `self._references: dict[str, ReferenceAppel]`, par identifiant de ticket : `__init__`, `_initialiser`, `_charger` (nettoyage de 4.1), `_serialiser` ;
   - `ticket_par_reference` et `async_creer_ticket_une_fois` (4.3) ;
   - paramètre `reference` d'`async_creer_ticket` ;
   - `self._references.pop(ticket_id, None)` dans `async_supprimer_ticket`, seul endroit qui supprime un ticket (l. 2608).
5. **`K/droits.py`** :
   - `verifier_mes_taches(acteur) -> Membre` : lecteur, `message_lecteur` ; écran partagé, `MSG_ECRAN_TODO` ; aucun membre, nouveau `MSG_MES_TACHES` : « Vos tâches demandent un compte lié à un membre du Kanban. » ;
   - `verifier_reference(acteur) -> str` : rend l'identifiant du compte ; système ou compte absent, `NonAutorise` : « Une référence demande un compte Home Assistant : une automatisation n'en a pas. »
6. **`K/projections.py`** : `groupes_du_membre(manager, membre_id)`, extrait de `compteurs_membre` qui l'emploie aussi, et `mes_taches(manager, membre, maintenant)`, pure, qui construit le dictionnaire de 5.1 **clé par clé**, jamais depuis `as_dict`.
7. **`K/services.py`** : `reference` dans `SCHEMA_CREER` ; `_creer` selon 4.4 ; `SCHEMA_MES_TACHES = vol.Schema({})` ; `_mes_taches` ; enregistrement en `ONLY` ; textes d'en-tête (sept actions).
8. **`K/services.yaml`**, **`translations/fr.json`**, **`en.json`** : `mes_taches` avec `fields: {}` (forme exigée par `T/test_traductions.py` ; acceptation par hassfest supposée, la CI tranche) et le champ `reference`. **`icons.json`** : `mdi:clipboard-account-outline`.
9. **Version 1.10.0** : manifeste, vitrine `custom_components/kanban_familial/manifest.json`, `frontend/package.json` et les deux lignes de tête de son verrou, l'exemple de `developpement/README.md` l. 65. `outils/video/etapes.py` garde `v1.9.0` : la vidéo n'est pas refaite.

Rien ne change dans `websocket.py`, `evenements.py`, `notifications.py`, `gestes.py`, `assistants/` et `frontend/src/`.

---

## 8. Tests attendus

| Fichier | Tests | CA |
|---|---|---|
| `T/test_storage_p3p.py` (nouveau) | étape, idempotence, 1.16 → 1.17, aller-retour, orpheline, double, mal formée ; données 1.17 lues comme par la 1.9.0 (mineure ramenée à 16) puis retour | CA19, CA20 |
| `T/test_mes_taches.py` (nouveau) | clés exactes ; chaque statut ; plusieurs assignés ; ordre ; envie en attente puis accordée ; retard avec et sans heure, horloge figée ; projet et groupe archivés ; aucune écriture | CA1 à CA6, CA8 |
| `T/test_mes_taches_droits.py` (nouveau) | chaque ligne de 5.4, écran partagé lié à un parent compris | CA7 |
| `T/test_reference.py` (nouveau) | appel rejoué après déplacement, renommage, archivage, rechargement, projet archivé ; suppression ; deux comptes ; système ; compte devenu lecteur ; bornes ; enfant et tablette ; aucune sauvegarde, publication ni notification | CA9, CA10, CA12 à CA17 |
| `T/test_reference.py`, concurrence | `asyncio.gather` de deux appels, puis de dix ; sauvegarde ralentie : le second ne répond qu'après elle | CA11 |
| `T/test_reference_fuites.py` (nouveau) | référence et compte reconnaissables, cherchés dans chaque sortie de CA18, après création, modification et archivage | CA18 |
| `T/test_actions_rest.py` (nouveau) | vrai jeton (`common.jeton`) et `hass_client_no_auth` : parent administrateur, parent simple, administrateur non lié, enfant lié, tablette, non lié, Supervisor ; codes de 5.3 ; deux requêtes simultanées ; `changed_states` vide pour un appel rejoué | CA7, CA11, CA21 |

**À adapter :**

- `T/test_services.py` : l. 72-80 (`mes_taches` en `ONLY`) et l. 111 (`deja_cree`).
- Mineure courante 16 → 17 dans tous les `T/test_storage*.py`. Ceux qui simulent une « mineure future » en 1.17 passent à 1.18, dont l'étape fictive de `test_storage.py` l. 312-327.
- Les comparaisons `_serialiser() == donnees` de ces fichiers gagnent `references_tickets`.
- Version : `T/test_init.py` l. 48, `T/test_entites_dynamiques.py` l. 178.
- `T/test_matrice_commandes.py` reste à 50.

Prénoms neutres du jeu de test, dates relatives ou horloge figée, couverture Python d'au moins 97 %.

---

## 9. Documentation

- **Guides FR et EN :** table 8.2 (ligne `mes_taches`, champ `reference`, clé `deja_cree`) ; nouvelle section **8.7 « Appeler le Kanban depuis une application »**, sans renuméroter les autres : les deux exemples de 5, l'adresse `https://kanban.example.com` et `<JETON>` comme dans le guide des assistants, les codes de 5.3 et D2 ; table 9.1, une ligne « Lire ses tâches par une action ».
- **Avertissement sur le jeton :** un jeton longue durée donne **tous** les droits de son compte dans Home Assistant, pas seulement ceux du Kanban. Il vaut 10 ans. Le créer avec le compte du parent, de préférence non administrateur, un par application, ne jamais le partager, le révoquer si le téléphone est perdu.
- **À dire aussi :** une référence n'est pas un secret (D7) ; employer les identifiants de projet ; ne pas analyser les messages d'erreur (D5).
- **`CHANGELOG.md` :** 1.10.0, avec le retour arrière de 4.2 dans « À savoir avant de mettre à jour ».
- **`developpement/README.md` :** paragraphe de version, table des fichiers (`services.py`). **`brief-commun.md` :** un paragraphe, et sept actions.
- **Par l'orchestrateur :** `CLAUDE.md` (tableau des lots), conception (modèle, actions, section 11 avec Q1 à Q4), suivi, cockpit.

---

## 10. Risques

| Risque | Réponse |
|---|---|
| **R1.** Écriture sur le disque en échec : le `Store` de HA la journalise sans la lever. Le premier appel répond donc 200, et l'appel rejoué `deja_cree: true`, alors que le ticket n'est qu'en mémoire (rectifié après relecture) | Limite de toutes les écritures actuelles ; la prochaine écriture réussie le range, un redémarrage avant elle le perd. Accepté |
| **R2.** Retour en 1.9.0 puis en 1.10.0 : doublon possible sur un vieil appel rejoué | Écrit dans le CHANGELOG |
| **R3.** Une application réemploie une référence pour une autre idée : l'idée n'est pas créée | `deja_cree: true` le signale ; les guides conseillent un identifiant unique (UUID) par idée |
| **R4.** Une évolution future ajoute la référence à une sortie | `test_reference_fuites.py` |
| **R5.** Un titre ou un nom de groupe contient un prénom | Texte libre de la famille, hors du contrôle de CA6 |

**Non vérifiable ici :** l'appel depuis un vrai téléphone, par l'accès extérieur de la maison.

---

## 11. Questions, avec leur repli

| Question | Repli appliqué | L'autre choix |
|---|---|---|
| **Q1.** Ticket créé avec une référence, puis supprimé | La référence disparaît ; un nouvel appel crée un ticket. **Tient** : effacée dans la même écriture | Garder une trace |
| **Q2.** Enfant au compte lié | `mes_taches` répond, avec ses seules tâches. **Tient** | Parents seulement |
| **Q3.** Tâches « À prendre » | Absentes. **Tient** : une clé de plus ne changera pas `contrat` | Les ajouter maintenant |
| **Q4 (nouvelle).** Envie **accordée**, sortie des Idées et confiée à un parent | Exclue, comme toute envie. Conséquence : le parent la voit dans « Mes tâches » du panneau, pas dans l'application | L'inclure sans dire que c'est une envie |

Aucune ne bloque le développement. Q4 mérite l'avis de l'utilisateur avant la release : l'inclure plus tard ne changerait pas le contrat.

---

## 12. Sources

- Code et briefs de cette branche ; `HA/components/api/__init__.py`, `HA/core.py`, `HA/helpers/storage.py`, `HA/exceptions.py` (2026.11.3).
- Home Assistant, « REST API » : 400 si `?return_response` manque pour une action qui ne fait que répondre, ou s'il est donné à une action sans réponse ; 500 pour une action en échec. https://contributors.home-assistant.io/core/internals/rest-api/
- Home Assistant, « Actions » : `SupportsResponse`, réponse en dictionnaire JSON, `ServiceValidationError` pour une erreur de l'appelant, messages traduits. https://contributors.home-assistant.io/core/integrations/actions/
- Les anciennes adresses sous developers.home-assistant.io redirigent vers ces pages.
- Le 400 d'une `ServiceValidationError` vient du code (l. 460-461) ; la page ne le précise pas.
