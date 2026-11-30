# Analyse du lot P2-a : les entités Home Assistant, et l'archivage des membres et des groupes

Lot P2-a du Kanban familial, carte **d08** du suivi (entités : une liste `todo` par projet, des capteurs par membre, un calendrier des échéances), plus le **complément de P1-d** décidé le 29/11/2026 : archiver un membre ou un groupe.
Analyse rédigée le 29/11/2026 sur la branche `p2a-entites`, tirée de `main` à jour (adb170b : P1-a à P1-d fusionnés).

**Version cible unique : HA 2026.11.3.** Les tests Python tournent sous Python 3.14 avec `pytest-homeassistant==2026.11.3`. Le frontend se construit avec Node 26 et npm 11. Les trois jobs de la CI restent bloquants : `tests`, `hassfest` et `frontend` (bundle commité identique à la construction Linux).

**Sources lues :**
- `developpement/brief-commun.md` en entier, y compris le résumé des échanges ;
- `developpement/brief-P2-a.md` en entier, avec le complément « archiver un membre ou un groupe » ;
- `CLAUDE.md` ;
- les analyses `P1-b.md`, `P1-c.md` et `P1-d.md`, avec leurs sections « Écarts » et « Relecture » ;
- le code : `custom_components/kanban_familial/*.py` (`__init__`, `manager` et son `_publier`, `droits`, `models`, `storage` en 1.3, `websocket`, `const`, `changements`, `ecrans`, `exceptions`), les traductions, `manifest.json`, `frontend/src/**` (types, réducteur, vues, Paramètres) et `tests/*.py` ;
- dans `conception/conception.html`, les sections 5, 6, 8, 9 et 11 ;
- la maquette `Parametres.dc.html`, qui montre l'entité `todo.kanban_<id>` de chaque projet ; lue seulement, rien n'y est modifié ;
- le paquet HA 2026.11.3 installé dans `developpement/.venv`, et la documentation officielle (section 16).

**Prénoms.** Le code et les tests gardent le jeu neutre : Parent A, Parent B, Enfant 1, Enfant 2, et les comptes « Tablette », « Admin », « Invité » et Supervisor. Les prénoms d'exemple (Claire, Marc, Léa, Tom, Inès) ne vont que dans `frontend/demo/` et sur les captures. `tests/test_donnees_neutres.py` doit rester vert. Dans les exemples de ce document, les identifiants d'entité utilisent les noms neutres (`sensor.kanban_enfant_1_en_cours`).

---

## 1. Contexte

L'utilisateur veut que le Kanban parle **le langage standard de Home Assistant**. Assist, les tableaux de bord et les automatisations doivent pouvoir s'en servir sans passer par le panneau, qui reste le seul endroit où l'on manipule le tableau complet. Il veut aussi pouvoir **archiver** un membre ou un groupe qu'on ne peut pas supprimer parce qu'il a un historique.

| Décision qui s'applique | Source |
|---|---|
| Entités `todo.kanban_<projet>`, `sensor.kanban_<membre>_*` et `calendar.kanban_echeances` | décision du 27/11/2026 ; conception, sections 5 et 9 |
| Une liste `todo` par projet non archivé, avec ses tickets ouverts. Ajouter crée en À faire, ou en Idées si l'appelant n'a pas le droit de créer directement. Cocher passe en Fait, décocher repasse en À faire. Description et échéance correspondent aux champs `todo` | brief P2-a |
| Modifier et supprimer suivent les droits. « Supprimer archive plutôt, si c'est plus sûr » : l'analyste tranche | brief P2-a |
| Une action `todo` lancée par un utilisateur HA applique la matrice de P1-b. Sans utilisateur, par exemple une automatisation, l'acteur est le système, traité comme un parent | brief P2-a |
| `entity_id` dérivé du nom (slug) ; `unique_id` stable fondé sur l'identifiant ; renommer ne casse pas les automatisations | brief P2-a |
| Capteurs par membre : proposition `a_faire`, `en_cours`, `en_retard`, `fait_semaine`, et les titres en cours en attribut | brief P2-a |
| Calendrier : tickets ouverts avec échéance, événement d'une journée, ou daté si l'heure est donnée ; titre du ticket et projet en description ; lecture seule | brief P2-a |
| Création et retrait dynamiques ; mise à jour par le point de publication unique de P1-b ; un appareil « Kanban familial » (un par projet ou non : l'analyste décide) ; traductions FR et EN | brief P2-a |
| Seuls les parents ont un compte HA. La tablette est un écran partagé, avec les droits d'un enfant. Un admin non lié est un parent ; tout autre compte non lié ne fait que lire. Les droits sont vérifiés côté serveur | décisions du 28/11/2026 ; conception, section 8 |
| « Le Supervisor de Home Assistant ne peut que lire » | conception, section 8 (légende de la figure « Qui agit ? ») |
| Archiver un membre ou un groupe libre : champ `archive` et migration du Store. Le membre archivé disparaît des choix, n'a plus de capteurs, reste dans l'historique et se réactive. Réservé aux parents. Règle la plus sûre pour ses tickets ouverts. Paramètres : « Archiver » proposé quand une suppression est refusée, et section « Archivés » | brief P2-a, complément du 29/11/2026 ; conception, section 6 (lignes « archive » de Membre et Groupe) |
| Une mineure du Store n'ajoute que des champs facultatifs avec une valeur par défaut, et chaque étape est idempotente | `storage.py`, contrat de P1-a |

---

## 2. Périmètre

### 2.1 Dans le lot

1. **Plateformes `todo`, `sensor` et `calendar`** chargées par l'entrée (`async_forward_entry_setups`), avec un appareil unique « Kanban » (section 3.10).
2. **Listes `todo`** : lecture, ajout, cocher et décocher, renommer, description, échéance, retrait (qui archive), « retirer les terminés », avec la matrice des droits (sections 3.1 à 3.7).
3. **Capteurs par membre actif** : `a_faire`, `en_cours`, `en_retard` et `fait_semaine`, avec leurs attributs, et une horloge pour le retard et la semaine (sections 3.8 et 3.11).
4. **Calendrier `calendar.kanban_echeances`**, en lecture seule (section 3.9).
5. **Création, retrait et nettoyage dynamiques des entités**, branchés sur `KanbanManager.ecouter` par un seul relais (section 3.11).
6. **Archivage des membres et des groupes libres** : modèle, migration du Store en 1.4, règles du gestionnaire, résolution de l'acteur, deux commandes WebSocket (sections 3.12 à 3.14, 4 et 6).
7. **Panneau** : les Paramètres (« Archiver », section « Archivés », entité `todo` de chaque projet) et le filtrage des membres et groupes archivés dans tous les choix (section 7).
8. **Traductions** FR et EN (noms d'entités, attributs, messages d'erreur), plus les icônes des capteurs (`icons.json`).
9. **Tests** Python et frontend, CI verte, bundle reconstruit et commité, page de démonstration et captures des Paramètres.
10. **Documentation** : `developpement/README.md` (« Où en est le code ») et `frontend/README.md`. Les mises à jour de la conception et du brief commun sont listées en section 14.

### 2.2 Hors lot

| Élément | Lot |
|---|---|
| Actions `kanban_familial.create_ticket`, `move_ticket`, `assign_ticket` et `archive_done`, événements `kanban_familial_ticket_*`, notifications | P2-b. Le relais d'entités, la traduction des erreurs pour les actions et `async_archiver_tickets` (lot) serviront à P2-b. |
| Archivage automatique des faits après N jours. En attendant, la liste `todo` montre les faits non archivés, sans le filtre de durée du panneau (section 3.1, E2) | P2-b |
| Récurrence (génération des cartes, rotation) | P3-a. L'archivage d'un membre ou d'un groupe tient déjà compte des règles actives. |
| Réordonner une liste `todo` (`MOVE_TODO_ITEM`) | non retenu (section 3.7) |
| Créer ou modifier un événement depuis le calendrier | non retenu (lecture seule, brief) |
| Capteur par groupe, capteur des idées à valider | non demandé. Un capteur « idées à valider » sera plus utile en P2-b, avec les notifications aux parents. |
| Option « retirer le membre de ses tickets ouverts, puis l'archiver » en un geste | question Q3 (section 15) ; repli : refus tant qu'il en a |
| Alias Assist ajoutés par l'intégration | non retenu : réglage de l'utilisateur (section 3.10, Q4) |

---

## 3. Choix argumentés

### 3.1 La correspondance des statuts avec `todo`, dans les deux sens

**Du Kanban vers `todo`** (contenu de `todo_items`) :

| Ticket | Élément `todo` |
|---|---|
| `idee` | absent : une idée n'est pas une tâche tant qu'un parent ne l'a pas validée |
| `a_faire`, `en_cours`, `en_attente` | `needs_action` |
| `fait`, non archivé | `completed`, avec `completed` = `fait_le` |
| archivé, quel que soit son statut | absent |
| projet archivé | pas de liste du tout (l'entité est retirée) |

**Champs de l'élément :**

| `TodoItem` | Ticket |
|---|---|
| `uid` | `id` |
| `summary` | `titre`, sans picto ajouté (Assist retrouve un élément par son texte) |
| `status` | table ci-dessus |
| `due` | `echeance` : `date` si elle n'a pas d'heure ; sinon un `datetime` dans le fuseau de HA (`dt_util.get_default_time_zone()`), secondes à 0. La documentation exige un fuseau pour un `datetime`. |
| `description` | `description`, ou `None` si elle est vide |
| `completed` | `fait_le` (UTC, avec fuseau) pour un ticket fait, sinon `None` |

**Ordre de la liste.** Colonne (À faire, En cours, En attente, puis Fait), puis `ordre`, `cree_le` et `id`, comme `comparerTickets` du panneau. La documentation dit que `todo_items` est « in order ».

**De `todo` vers le Kanban** (mise à jour, `async_update_todo_item`) :

| Avant → après | Effet sur le ticket |
|---|---|
| `needs_action` → `needs_action` | statut **inchangé** : un ticket En cours ou En attente reste dans sa colonne |
| `needs_action` → `completed` | `fait` (fin de colonne, `fait_le` rempli, motif d'attente vidé : invariants du gestionnaire) |
| `completed` → `needs_action` | `a_faire` (brief), `fait_le` vidé |
| `completed` → `completed` | inchangé |

**À l'ajout** (`async_create_todo_item`), le statut reçu est toujours `needs_action` (`_async_add_todo_item` le fixe, l'intention `HassListAddItem` aussi). Le ticket est créé en `a_faire`, ou en `idee` selon les droits (section 3.4). Un statut `completed` reçu à l'ajout est ignoré : aucune voie de HA ne l'envoie.

**Ce qu'on compare.** HA appelle `async_update_todo_item` avec « une copie de l'élément tel que vous l'avez rendu, avec les champs changés remplis » (documentation `todo`). On compare donc l'élément reçu à la projection actuelle du ticket, champ par champ. Seuls les champs qui diffèrent deviennent des changements : `titre`, `description`, `echeance` et `statut`. Un champ à `None` qui ne l'était pas veut dire « effacé ».

**Pourquoi les faits restent jusqu'à leur archivage.** Le panneau masque les faits plus anciens que le réglage (`faitTropAncien`, P1-c). Appliquer ce filtre à la liste demanderait une minuterie par ticket fait, alors que P2-b archivera ces tickets pour de bon, ce qui retirera les éléments par une publication. Jusqu'à P2-b, la liste montre tous les faits non archivés, et « Retirer les éléments terminés » les archive (section 3.6). C'est l'écart E2.

### 3.2 Qui appelle ? Le contexte d'une action `todo`, et le cas d'Assist

C'est le point délicat du lot. Il a été vérifié dans le code de HA 2026.11.3.

- **Par une action** (`todo.add_item`, `update_item`, `remove_item`, `remove_completed_items`), lancée depuis la carte « Liste de tâches », le panneau To-do, une automatisation ou un script, `helpers/service.py` (`_async_handle_entity_calls`, qui contient `_with_context`) appelle `entity.async_set_context(call.context)` **juste avant** la méthode de l'entité, sans rendre la main à la boucle. La méthode, elle, tourne dans une **tâche fille** « eager » créée par `async_run_hass_job` (`_handle_single_entity_call`), qui démarre tout de suite. `call.context.user_id` est l'utilisateur HA, ou `None` pour une automatisation.
- **Par Assist** (intentions `HassListAddItem`, `HassListCompleteItem` et `HassListRemoveItem`, et les outils LLM qui les enveloppent), `components/todo/intent.py` appelle **directement** `target_list.async_create_todo_item(...)`, `async_update_todo_item(...)` et `async_delete_todo_items(...)`, sans passer par une action et **sans poser de contexte** sur l'entité. `intent_obj.context` existe, mais il n'est pas transmis à l'entité.
- **Par la commande WebSocket `todo/item/move`** (glisser-déposer du panneau To-do), `components/todo/__init__.py` appelle `entity.async_move_todo_item(...)` sans contexte non plus.
- Le `self._context` d'une entité **reste posé** après l'appel. Il n'est effacé qu'à une écriture d'état plus de 5 s après (`helpers/entity.py`, `CONTEXT_RECENT_TIME_SECONDS`). Le lire tel quel donnerait à un appel d'Assist l'identité de l'appel précédent, par exemple celle d'un parent. C'est une **élévation de droits** à éviter.

**Choix : capturer le contexte de l'appel, et ne l'accepter que s'il vient d'être posé pour cet appel.** (Mécanisme rectifié à la revue : la méthode tourne dans une tâche fille de celle qui pose le contexte, et non dans la même.)

```python
@dataclass(eq=False, slots=True)
class _Appel:
    entite: ListeKanban
    contexte: Context
    tache: asyncio.Task[Any] | None   # tâche qui a posé le contexte
    frais: bool = True

_APPEL: ContextVar[_Appel | None] = ContextVar("kanban_familial_appel_todo", default=None)

class ListeKanban(EntiteKanban, TodoListEntity):
    @callback
    def async_set_context(self, context: Context) -> None:
        """Posé par HA juste avant de lancer la méthode (chemin d'une action)."""
        super().async_set_context(context)
        appel = _Appel(self, context, asyncio.current_task())
        _APPEL.set(appel)
        self.hass.loop.call_soon(appel.expirer)   # frais = False

    def _contexte_de_l_appel(self) -> Context | None:
        """Première instruction de chaque méthode ; consomme le contexte."""
        appel = _APPEL.get()
        if (
            appel is None
            or appel.entite is not self
            or not appel.frais
            or asyncio.current_task() is appel.tache
        ):
            return None
        appel.frais = False
        return appel.contexte
```

Quatre conditions, toutes nécessaires :
- **variable de contexte** (`contextvars`) : copiée dans la tâche fille à sa création, elle est invisible des autres tâches (Assist, `todo/item/move`) ;
- **tâche fille seulement** : dans la tâche qui a posé le contexte, il est refusé. Une action qui n'appelle aucune méthode d'écriture (`todo.get_items`) ou qui échoue avant (`item_not_found`) y laisse un contexte frais ; une intention lancée ensuite dans la même tâche, sans rendre la main, le reprendrait sinon ;
- **expiration** dès que la boucle reprend la main (`call_soon`) ;
- **même entité**, et **consommé** à la première lecture.

- Chaque méthode (`async_create_todo_item`, `async_update_todo_item`, `async_delete_todo_items`) lit le contexte **en première instruction**, avant toute attente. Dans le chemin d'une action, `_with_context` pose le contexte puis `await coro` : la méthode démarre dans le même pas de boucle. On fixe `PARALLEL_UPDATES = 0` dans chaque plateforme, donc aucun sémaphore ne s'intercale.
- **Pourquoi la tâche.** Une action peut poser le contexte puis ne rien consommer : `get_items` n'appelle aucune méthode d'écriture, et `_async_update_todo_item` peut échouer avant (`item_not_found`). Le contexte resterait frais dans la tâche de l'action jusqu'au prochain tour de boucle. Un appel d'Assist venu d'une **autre** tâche ne le voit pas (variable de contexte) ; un appel d'Assist lancé dans la **même** tâche est écarté par la comparaison (`is`) avec la tâche qui l'a posé. On garde une référence à la tâche, pas son `id()`, qui pourrait être réutilisé. Une action sur plusieurs listes passe par `asyncio.gather` : chaque liste pose le contexte dans sa propre tâche, et sa méthode tourne dans une tâche fille de celle-ci.
- Le rafraîchissement des entités (section 3.11) pose le contexte de la publication par `Entity.async_set_context(self, ctx)` (méthode de base), pour que le journal attribue le changement d'état. Il ne passe pas par la surcharge, et ne remplit donc pas `_appel`.

**Résolution de l'acteur d'une action `todo`** (`droits.resoudre_acteur_action`) :

| Situation | Acteur |
|---|---|
| Aucun contexte frais (Assist, `todo/item/move`) | **inconnu** (`Profil.INCONNU`) : il ne peut qu'**ajouter une idée**, comme un écran sans enfant choisi (repli de Q1) |
| Contexte sans `user_id` (automatisation, script lancé par une automatisation) | **système** : profil parent, sans membre (`systeme=True`), comme le demande le brief |
| `user_id` inconnu (compte supprimé entre-temps) | lecteur |
| Utilisateur système (`system_generated` : Supervisor, donc les modules complémentaires comme Node-RED, qui passent par lui) | **lecteur**, comme en P1-b et comme le dit la conception (« le Supervisor ne peut que lire ») ; voir Q2 |
| Tout autre utilisateur | `resoudre_acteur(manager, ecrans, user, au_nom_de=None)` de P1-b, inchangé : écran partagé (sans enfant choisi : `todo` n'a pas d'`au_nom_de`), membre lié, admin non lié, lecteur |

- **L'attente.** `hass.auth.async_get_user(user_id)` est la seule attente. Ensuite, **sans autre attente** : contrôle que l'entrée est toujours chargée, résolution de l'acteur (options et membres relus), ticket visé, droits, puis appel du gestionnaire, qui revérifie la version dans le même tour de boucle. C'est l'invariant de P1-b.
- **Pourquoi « inconnu » ne vaut pas « système ».** Un compte lecteur peut parler à Assist depuis l'application Companion. La tablette aussi, si Assist y est activé. Leur donner les droits d'un parent ouvrirait une porte que le panneau ferme. Les satellites vocaux n'ont pas d'utilisateur, mais on ne sait pas les distinguer d'un téléphone dans ce chemin. Le repli « idées seulement » est sûr et réversible : une constante, et un test qui changera de sens si l'utilisateur choisit l'autre option de Q1.
- **Message.** Dans le chemin sans contexte, un refus lève `intent.IntentHandleError` (sous-classe de `HomeAssistantError`), avec un texte court : « Depuis Assist, on ne peut qu'ajouter une idée. Cochez ou retirez depuis le panneau. ». `helpers/intent.py` laisse remonter les `IntentError`, alors qu'une autre exception est journalisée avec sa pile (`_LOGGER.exception`). Ce qu'Assist dit à voix haute est **non vérifié** (section 13).

### 3.3 La matrice des droits pour `todo`

| Action `todo` | Parent lié, admin non lié, système | Enfant lié (permis par le serveur, CL6 de P1-b) | Écran partagé | Inconnu (Assist) | Lecteur, Supervisor |
|---|---|---|---|---|---|
| Ajouter | oui, en `a_faire` | en `a_faire` si `enfants_creent_directement`, sinon en `idee` ; nature `obligatoire` | en `idee` ; `cree_par` nul ; nature `obligatoire` | en `idee`, comme l'écran (repli Q1) | refus |
| Ajouter avec une échéance | oui | refus | refus | refus | refus |
| Ajouter avec une description | oui | oui | oui | sans objet | refus |
| Cocher, décocher | oui | ses tickets seulement (`verifier_deplacement`) | refus : « passez par le panneau et choisissez l'enfant » | refus | refus |
| Renommer, description, échéance | oui | refus | refus | refus | refus |
| Retirer (archive) | oui | refus | refus | refus | refus |
| Retirer les éléments terminés (archive) | oui | refus | refus | refus | refus |
| Lire (`get_items`, état, abonnement) | oui | oui | oui | oui | oui |

- **Ajouter** passe par `droits.verifier_creation(acteur, reglages, champs)` de P1-b, avec `champs = {titre, projet, statut: "a_faire", description?, echeance?}`. Le statut est donc ajusté (Idées si l'option est désactivée), `cree_par` est calculé, et la nature est forcée à `obligatoire` pour un enfant ou un écran, sans code de plus. `Profil.INCONNU` y suit la branche de l'écran (mêmes champs permis : l'échéance n'en fait pas partie).
- **Une mise à jour qui mêle un changement de statut et un autre champ** est refusée en entier à un enfant (« Un enfant ne peut que cocher ou décocher ses tickets. »). Rien n'est écrit.
- **Un élément qui n'est pas dans cette liste** (idée, ticket archivé, ticket d'un autre projet, `uid` inconnu) donne `ServiceValidationError` (`element_introuvable`), même si l'`uid` existe ailleurs : une liste ne touche que ses tickets.
- **Les limites de longueur** du WebSocket s'appliquent : titre de 200 caractères au plus, description de 10 000 (`invalide`).
- **La limite d'en-cours** ne peut pas être atteinte par `todo` : aucune transition `todo` ne fait entrer un ticket en « En cours ».

### 3.4 Ajouter : en À faire, ou en Idées selon les droits

C'est la décision du brief, appliquée par `verifier_creation` (3.3). Conséquence visible : une idée **n'apparaît pas** dans la liste (3.1). Ce qu'ajoute la tablette depuis une carte « Liste de tâches », ou Assist dans le repli de Q1, disparaît donc de la liste et arrive dans la colonne Idées du panneau. L'action ne peut rien renvoyer (`add_item` n'a pas de réponse) : c'est documenté dans le guide (P4), et c'est le risque R3.

`cree_par` vaut le membre lié pour un parent ou un enfant, et `None` pour un admin non lié, le système, un écran ou un appel inconnu (comme le WebSocket).

### 3.5 Cocher, décocher, modifier

- Cocher et décocher passent par `async_modifier_ticket(..., statut=...)` : le gestionnaire tient les invariants (fin de colonne, `fait_le`, attente vidée, nature à la sortie de « Idées », sans objet ici).
- Renommer, changer la description ou l'échéance passent par la même écriture, en une seule version et une seule publication (comme `ticket/modifier`, réservé aux parents).
- **Heure de l'échéance.** `due_datetime` arrive déjà converti en heure locale (`dt_util.as_local`, `components/todo/services.py`). On le reconvertit quand même avec `dt_util.as_local`, puis on garde la date et l'heure locales, minutes tronquées aux minutes (`HH:MM`, le format du modèle). `due_date` donne une échéance sans heure. `None` efface l'échéance.

### 3.6 Retirer depuis `todo` archive le ticket

**Choix : retirer un élément archive le ticket ; il n'est jamais supprimé.**
- C'est la règle de P1-d : on ne supprime pas ce qui a un historique. Un ticket fait compte pour les étoiles (P3-b) et pour `fait_semaine`.
- C'est réversible : `ticket/archiver` avec `archive: false` dans le panneau.
- Une suppression définitive reste possible pour un parent, depuis le panneau, avec sa confirmation (P1-d, 6.4).
- Droits : parent seulement (`verifier_parent(acteur, "archiver")`), comme `ticket/archiver`.
- **Atomicité.** `remove_item` peut viser plusieurs éléments, et « Retirer les éléments terminés » les vise tous. Un nouveau `KanbanManager.async_archiver_tickets(ids, *, origine)` contrôle **tous** les tickets (existants, non archivés) puis les archive en **une** publication (une action `archive` par ticket) et une sauvegarde. Un seul refus, et rien n'est archivé. P2-b réutilisera cette méthode pour `archive_done`.

### 3.7 Ordre et déplacement : pas de `MOVE_TODO_ITEM`

La commande `todo/item/move` n'a pas de contexte (3.2) : impossible d'appliquer la matrice. Déclarer la fonction en la refusant toujours afficherait une poignée de glissement qui échoue, et l'accepter pour tous laisserait un lecteur réordonner le tableau. **On ne déclare donc pas `MOVE_TODO_ITEM`** : HA répond lui-même `not_supported`, et le panneau To-do n'affiche pas le glissement. L'ordre de la liste reflète celui du tableau (3.1) ; on le change dans le panneau.

Fonctions déclarées : `CREATE_TODO_ITEM | UPDATE_TODO_ITEM | DELETE_TODO_ITEM | SET_DUE_DATE_ON_ITEM | SET_DUE_DATETIME_ON_ITEM | SET_DESCRIPTION_ON_ITEM`.

### 3.8 Les capteurs retenus

Quatre capteurs par **membre actif** (non archivé), parents et enfants compris. Un ticket « à moi » est un ticket non archivé dont le membre fait partie des assignés : un ticket pris au groupe compte (le membre en est l'assigné), un ticket de groupe non pris ne compte pas.

| Clé | État | Attributs |
|---|---|---|
| `a_faire` | tickets à moi en `a_faire` | `titres` (5 au plus, ordre du tableau) ; `a_prendre` : tickets de groupe non pris, en `a_faire`, d'un groupe actif dont il est membre ; `membre_id` |
| `en_cours` | tickets à moi en `en_cours` | `titres` ; `limite` : la limite d'en-cours pour un enfant si elle est active, sinon absent ; `membre_id` |
| `en_retard` | tickets à moi ouverts (`a_faire`, `en_cours`, `en_attente`) en retard | `titres` (les plus en retard d'abord) ; `membre_id` |
| `fait_semaine` | tickets à moi passés en Fait depuis lundi 0 h (heure de HA), **archivés compris** | `titres` (les plus récents d'abord) ; `membre_id` |

- **Pourquoi ces quatre.** Ils répondent aux usages de la conception : la limite d'en-cours (`en_cours` et `limite`), le badge de retard du panneau, et le « bravo » de la semaine. L'état `en_attente` se lit dans le panneau ; un cinquième capteur par membre ajouterait du bruit pour peu d'usage. Les idées n'ont pas de capteur par membre (hors lot).
- **Le retard, défini comme dans le panneau** (`estEnRetard`, P1-c) : sans heure, en retard à partir du lendemain de l'échéance, 0 h ; avec une heure, en retard dès la minute qui suit. Les deux côtés comparent donc des minutes, à l'heure locale de HA.
- **Les faits archivés comptent** dans `fait_semaine` : archiver ne défait pas le travail. Un ticket décoché perd son `fait_le` et cesse de compter.
- **Semaine ISO**, du lundi au dimanche. C'est l'usage français ; HA n'a pas de réglage du premier jour côté serveur.
- **`state_class: measurement`**, sans unité : les statistiques à long terme servent à suivre l'évolution. `total_increasing` ne convient pas, car `fait_semaine` peut baisser quand on décoche.
- **`titres` n'est pas enregistré** par l'historique (`_unrecorded_attributes = frozenset({"titres"})`). Il change souvent, et l'historique n'a besoin que de l'état.
- **`membre_id`** sert aux tableaux de bord et aux automatisations, pour retrouver un membre sans dépendre de l'`entity_id`.

### 3.9 Le calendrier des échéances

- **Une entité**, `calendar.kanban_echeances`, nommée « Échéances » (`translation_key="echeances"`).
- **Événements** : tickets non archivés, en `a_faire`, `en_cours` ou `en_attente`, qui ont une échéance, projets archivés compris (leurs tickets restent sur le tableau). Les idées et les faits n'y figurent pas.
  - `summary` = titre du ticket ; `description` = nom du projet (brief) ; `uid` = id du ticket.
  - **Sans heure** : événement d'une journée, `start = date`, `end = date + 1 jour` (fin exclue). La documentation exige une `date`, « jamais un datetime à minuit ».
  - **Avec une heure** : `start` = `datetime.combine(date, heure, tzinfo=dt_util.get_default_time_zone())`, et `end = start + 30 min` (`DUREE_ECHEANCE`). L'échéance est un instant, mais un événement de durée nulle ne passe jamais à l'état `on` (`start <= now < end`, `calendar/entity.py`). Les automatisations sur l'état et le déclencheur « fin » perdraient leur sens. 30 minutes rendent l'événement lisible dans la vue du calendrier. Les deux bornes ont le même fuseau, comme l'exige la documentation.
  - **Changement d'heure** : `zoneinfo` résout une heure locale inexistante ou ambiguë avec `fold=0`. Un test couvre le passage à l'heure d'été (Europe/Paris, une échéance à 02:30 le jour du changement).
- **`async_get_events(hass, start, end)`** : les événements tels que `start_datetime_local < end` et `end_datetime_local > start` (comparaisons exclusives, documentation), triés par début puis titre.
- **`event`** : l'événement en cours, ou le prochain (`end > maintenant`), selon le même tri. Un ticket en retard dont l'événement est passé n'est pas « le prochain ». La classe de base programme elle-même les passages à `on` et `off` (`_async_write_ha_state`).
- **Lecture seule** : aucune fonction `CalendarEntityFeature`.
- **Mise à jour** : quand l'ensemble des événements change, l'entité écrit son état. `_async_write_ha_state` relance alors les abonnés du calendrier (`_event_listener_debouncer`), ce qui répond à la règle « créer ou changer un événement n'écrit pas l'état » de la documentation.

### 3.10 Appareil, noms, `entity_id`, `unique_id`, traductions

**Un seul appareil**, pas un par projet :

```python
DeviceInfo(
    identifiers={(DOMAIN, "kanban")},
    entry_type=DeviceEntryType.SERVICE,
    name="Kanban",
    manufacturer="Kanban familial",
    model="Kanban familial",
    sw_version=<version du manifeste>,
    configuration_url="homeassistant://kanban-familial",
)
```

- **Pourquoi un seul.** Un appareil par projet devrait suivre les renommages et les archivages des projets, ce qui ajoute du travail au registre pour rien. Les membres n'y trouveraient pas leur place, et les projets ne sont pas des objets physiques. Les entités d'un même service vont dans un même appareil de type `service`.
- `configuration_url` ouvre le panneau : le schéma `homeassistant` est permis (`CONFIGURATION_URL_SCHEMES`, `helpers/device_registry.py`).
- **Nom de l'appareil : « Kanban »**, le titre du panneau (`TITRE_PANNEAU`). Avec `has_entity_name = True`, obligatoire pour les nouvelles intégrations selon la documentation (« Naming entities »), les noms affichés deviennent « Kanban Maison », « Kanban Enfant 1 en cours » et « Kanban Échéances ».

**`entity_id` explicite, posé avant l'ajout :**

| Entité | `entity_id` suggéré | `unique_id` | Nom (sans l'appareil) |
|---|---|---|---|
| liste | `todo.kanban_<slug du nom du projet>` | `projet_<id du projet>` | le nom du projet (`_attr_name`), non traduit |
| capteur | `sensor.kanban_<slug du prénom>_<clé>` | `membre_<id du membre>_<clé>` | `translation_key=<clé>`, `translation_placeholders={"prenom": prénom}` : « {prenom} en cours » / « {prenom} in progress » |
| calendrier | `calendar.kanban_echeances` | `echeances` | `translation_key="echeances"` : « Échéances » / « Due dates » |

- **Pourquoi poser l'`entity_id`.** Sans lui, HA bâtit l'identifiant à la première inscription à partir de la pièce, de l'appareil et du nom traduit dans la langue de HA, selon les parts choisies par l'utilisateur (`_async_get_full_entity_name`, `helpers/entity_registry.py`). On obtiendrait `sensor.kanban_enfant_1_in_progress` en anglais, ou un préfixe de pièce. Une entité qui pose `entity_id` avant l'ajout le **suggère** (`internal_integration_suggested_object_id`, `helpers/entity_platform.py`), et cet identifiant « n'est pas préfixé par le nom de l'appareil » (docstring de `_async_generate_entity_id`). On obtient ainsi exactement le format de la conception, quelle que soit la langue.
- Le slug vient de `homeassistant.util.slugify` : « École » donne `ecole`, et « Enfant 1 » donne `enfant_1`. En cas de collision (deux prénoms au même slug), le registre ajoute `_2` (`async_get_available_entity_id`).
- **Renommer ne change rien à l'`entity_id`.** Le registre garde l'`entity_id` du même `unique_id` ; seul le nom affiché suit le nouveau nom (`name` relu à chaque écriture, `_cached_friendly_name` invalidé, `helpers/entity.py`). Les automatisations ne cassent pas.
- **`unique_id` sans l'identifiant de l'entrée.** L'intégration est `single_config_entry`, et ses données survivent à la suppression de l'entrée. Si on la réinstalle, les mêmes `unique_id` retrouvent les mêmes `entity_id`. Les identifiants de membre ne sont jamais réattribués (`_ids_membres_pris`, P1-a). Un identifiant de projet supprimé peut l'être, mais son entrée de registre a été retirée avec lui (3.11).
- **Assist et le nom « Kanban Maison ».** Assist compare le nom demandé au nom complet de l'entité et à ses alias (`async_get_entity_aliases`, `helpers/intent.py`). « Ajoute réparer le vélo à la liste Maison » ne trouvera pas forcément « Kanban Maison ». L'utilisateur peut ajouter l'alias « Maison » dans les réglages d'Assist ; le guide (P4) le dira. L'intégration n'écrit pas d'alias : c'est un réglage de l'utilisateur (Q4).
- **Icône** : celle du projet (`_attr_icon = projet.icone`) pour une liste ; `icons.json` pour les capteurs et le calendrier (`mdi:format-list-checks`, `mdi:progress-clock`, `mdi:clock-alert-outline`, `mdi:check-all`, `mdi:calendar-clock`).
- **Attribut `projet_id`** sur chaque liste et **`membre_id`** sur chaque capteur. Le panneau retrouve ainsi l'entité d'un projet dans `hass.states`, pour l'afficher dans les Paramètres comme la maquette (`todo.kanban_quotidien` sur la ligne du projet), sans commande de plus.
- **Exposition à Assist.** Les entités `todo` sont exposées par défaut (`DEFAULT_EXPOSED_DOMAINS`, `components/homeassistant/exposed_entities.py`). Les capteurs sans classe d'appareil ne le sont pas. On ne change pas ces réglages.

### 3.11 Création et retrait dynamiques, relais unique, horloge

**Un relais par entrée** (`entites.RelaisEntites`), enregistré une fois par `manager.ecouter(...)` dans `async_setup_entry`, avant le chargement des plateformes. Chaque plateforme s'y inscrit. Raisons :
- un seul écouteur du gestionnaire au lieu de trois : les tests de fuite (`nb_ecouteurs`) gardent leur sens, avec un décalage constant de 1 ;
- un seul endroit pour l'horloge et pour le changement de fuseau ;
- P2-b y branchera les événements du bus.

**À chaque publication** (toutes collections, sauf `ecrans` et `recurrence`, sans effet sur les entités) :
1. **Rafraîchir tout de suite** (dans le rappel synchrone) chaque entité existante. Chaque entité recalcule sa projection à partir du **gestionnaire** (jamais du contenu de la publication), la compare à son empreinte précédente (état, attributs, nom, éléments ou événements), et n'écrit son état que si elle a changé. On évite ainsi un `state_reported` par entité à chaque ticket. Avant d'écrire, l'entité pose le contexte de la publication (`origine.contexte`) par la méthode de base, pour le journal.
2. **Programmer une réconciliation** (une tâche par plateforme, sous un `asyncio.Lock`) :
   - **à retirer** : les entités dont la clé n'est plus attendue (projet supprimé ou archivé, membre supprimé ou archivé). On retire d'abord l'entrée du registre (`er.async_get(hass).async_remove(entity_id)`), puis on attend `entite.async_remove()`. La suppression d'une entrée de registre retire aussi l'entité (`_async_process_registry_update_or_remove`, `helpers/entity.py`), et un second `async_remove` attend la même fin ;
   - **à ajouter** : les clés attendues sans entité (projet créé ou désarchivé, membre créé ou réactivé), par `async_add_entities`.
   - Le verrou garantit qu'un archivage suivi d'une réactivation rapide retire l'ancienne entité **avant** d'ajouter la nouvelle, au même `unique_id` (sinon : « entity id already exists »).

**Pourquoi retirer l'entrée du registre, et pas seulement l'entité**, même pour un archivage :
- une entrée sans entité reste affichée « indisponible », et une liste `todo` indisponible resterait proposée à Assist ;
- à la réactivation, l'entité revient au même `unique_id`. Le registre a gardé l'entrée supprimée (`deleted_entities`, `helpers/entity_registry.py`) : il lui rend son **ancien `entity_id`** (s'il est libre), même si le nom a changé entre-temps, et les réglages de l'utilisateur (nom personnalisé, pièce, alias, icône, étiquettes, masquage). Rectifié à la revue : le premier jet les disait perdus ;
- la contrepartie est mince : entre l'archivage et la réactivation, l'entité n'existe plus (automatisations et tableaux de bord la voient absente), c'est le risque R6. On aurait pu désactiver l'entrée (`disabled_by=integration`), mais réactiver une entrée désactivée provoque le rechargement de toute l'entrée de configuration par HA, qui coupe les abonnements du panneau.

**Nettoyage au démarrage.** Chaque plateforme retire les entrées du registre de cette entrée et de ce domaine (`er.async_entries_for_config_entry`) dont le `unique_id` n'est plus attendu, par exemple un projet supprimé pendant que HA était arrêté. C'est la règle des « appareils et entités périmés » de la grille de qualité.

**L'horloge** (dans le relais) recalcule les capteurs qui dépendent de l'heure :
- `en_retard` : au prochain **instant de bascule** d'un ticket ouvert à un membre actif, c'est-à-dire `start_of_local_day(date + 1 jour)` sans heure, ou `combine(date, heure) + 1 min` avec une heure ;
- `fait_semaine` : au prochain lundi, 0 h locale.

Une seule minuterie (`async_track_point_in_time`) vise le plus proche de ces instants. Elle est reprogrammée après chaque publication et après chaque déclenchement, et annulée au déchargement (`entry.async_on_unload`). Un changement de configuration de HA (`EVENT_CORE_CONFIG_UPDATE`, fuseau compris) rafraîchit tout et reprogramme. Le calendrier n'en a pas besoin : sa classe de base programme ses propres passages.

**Déchargement.** `async_unload_entry` décharge d'abord les plateformes (`async_unload_platforms`) ; en cas d'échec, il renvoie `False` sans rien fermer. Puis viennent, comme avant, le retrait du panneau, `fermer()` et l'attente des sauvegardes. Dès que l'entrée n'est ni `LOADED` ni `SETUP_IN_PROGRESS` (déchargement en cours, ou état d'échec comme `FAILED_UNLOAD`), le relais ignore les publications, et une réconciliation déjà programmée n'ajoute ni ne retire plus rien (revue : sinon une entité pouvait être ajoutée pendant ou après le déchargement des plateformes). `SETUP_IN_PROGRESS` reste actif (2e revue) : un travail lancé au démarrage peut publier avant `LOADED`.

**Robustesse.** Une entité dont le rafraîchissement lève est journalisée (`_LOGGER.exception`) et n'empêche ni les autres entités, ni la réconciliation, ni l'horloge.

### 3.12 Archiver un membre : la règle sûre pour ses tickets ouverts

**Règle : l'archivage est refusé tant que le membre a des tickets ouverts ou une place dans une règle de récurrence active.**
- **Tickets ouverts** : non archivés, en `idee`, `a_faire`, `en_cours` ou `en_attente`, dont il est assigné (`pris_par` implique d'être le seul assigné : couvert).
- **Règle active** : `active` vrai et le membre dans `qui.membres` (P3-a lui donnerait sinon des cartes).
- **Refus** : `ConflitReference` (`conflict`), avec les nombres et au plus trois titres, par exemple « Impossible d'archiver Enfant 1 : il a encore 2 ticket(s) ouvert(s) (Ranger la chambre, Réparer le vélo) et 0 règle(s) active(s). Réassignez-les ou finissez-les d'abord. »
- **Ce qui ne bloque pas** : les tickets faits non archivés, qui sont de l'historique, restent affichés avec son nom ; les idées dont il est l'auteur sans en être assigné, qu'un parent validera ; les tickets archivés ; les règles inactives ; son `cree_par` partout.

**Pourquoi refuser plutôt que réassigner d'office.** Un retrait automatique changerait des tickets en silence (assignés retirés, prises effacées), et un parent ne verrait pas ce qui a bougé. Le refus ne perd rien, et le message dit quoi faire. Le panneau liste les tickets concernés (section 7.3). Un geste « retirer le membre de ses tickets ouverts, puis l'archiver » est possible plus tard, en une écriture atomique : c'est Q3.

**Effets de l'archivage d'un membre :**

| Où | Effet |
|---|---|
| Choix du panneau (assignation, « Qui es-tu ? », vues, filtres, cases des groupes libres) | absent |
| Instantané et événements | présent, avec `archive: true` : les cartes et l'historique affichent toujours son prénom |
| Groupes par défaut (calculés) | il n'en fait plus partie (`_membres_de` ignore les archivés) ; les changements des groupes sont publiés |
| Groupes libres | il reste dans la liste **stockée** (pour la réactivation), mais pas dans les membres **calculés** envoyés aux clients |
| Capteurs | retirés, entrées de registre comprises ; recréés à la réactivation |
| Compte HA lié | le lien est **gardé** (réactivation), et le compte est **lecteur** tant que le membre est archivé, quel que soit son rôle, même administrateur HA ou écran partagé (CL15, décision de l'orchestrateur à la revue : la solution la plus prudente). Il retrouve son rôle à la réactivation. Le compte reste « lié » pour les autres règles : il ne peut pas devenir écran partagé ni être lié à un autre membre sans délier d'abord. **Aucun nouveau lien** vers un membre archivé (revue P2-a) : `membre/modifier` qui y lie un autre compte donne `invalid_format` (`champs` : `utilisateur_id`, « <prénom> est archivé : réactivez-le d'abord. ») ; sinon un parent qui y lierait son propre compte deviendrait lecteur sans retour. Le lien existant reste toléré, et délier reste permis. Le refus d'écriture de ce compte dit « Lecture seule : votre membre est archivé ; un parent peut le réactiver. » |
| Tablette | `au_nom_de` d'un membre archivé : `unauthorized` (« Ce membre est archivé. ») |
| Nouvelles références | refusées : assigner un membre archivé (`ticket/creer`, `ticket/modifier`, `ticket/assigner`) ou l'ajouter à un groupe libre donne `invalid_format` (« assignes : Enfant 1 est archivé ; réactivez-le d'abord. »). De même pour une règle de récurrence **active** (créée, modifiée ou réactivée) dont la rotation (`qui.membres`) ou le modèle (`modele.groupe`) vise un membre ou un groupe archivé (revue) ; une règle inactive reste libre, et le contrôle a lieu à sa réactivation. Les références existantes ne bloquent pas les autres modifications |
| Suppression | même règle qu'en P1-d (refusée s'il a un historique) ; le message propose désormais « Archivez-le plutôt. » |
| Étoiles (P3-b) | gardées ; il ne pourra plus en gagner tant qu'il est archivé (il ne peut plus agir) |

- **Garde-fou** (miroir de CL19 de P1-b) : on ne peut pas archiver **son propre** membre (`unauthorized`). Il resterait sinon au moins un parent, mais celui qui agit deviendrait lecteur s'il n'est pas admin.
- **Réactiver** : toujours permis à un parent, sans condition. L'objet revient tel quel, liens et groupes libres compris.
- Archiver un membre déjà archivé, ou réactiver un membre actif : `conflict` (comme les tickets).

### 3.13 Archiver un groupe

- **Groupes par défaut** (Parents, Enfants, Tout le monde) : jamais archivés (`conflict`), comme ils ne se suppriment jamais. Ce sont des structures.
- **Groupe libre** : refusé tant qu'un ticket ouvert (même définition qu'en 3.12) a ce `groupe`, ou qu'une règle active a ce `modele.groupe`. Même raison que pour un membre.
- **Effets** : absent des choix (fiche, filtres, vues, blocs « à prendre ») ; présent dans l'instantané avec `archive: true` ; nouvelles références refusées (`groupe : … est archivé`) ; ses membres sont inchangés ; « C'est moi » sur un ticket de ce groupe (cas d'un ticket désarchivé) est refusé (`conflict`). Pas d'entité à retirer : il n'y a pas de capteur de groupe.
- Réactiver : toujours permis.

### 3.14 Migration du Store : 1.3 → 1.4

`STORAGE_MINOR_VERSION = 4`. L'étape ajoute `archive: false` à chaque membre et à chaque groupe (`setdefault`, idempotente). C'est un champ facultatif avec une valeur par défaut, qui respecte le contrat de mineure (section 4.3).

**Retour arrière vers 0.4.0 (Store 1.3)** : 1.3 relit le fichier 1.4 tel quel (mineure plus récente) et ignore `archive`. Les membres et groupes archivés **redeviennent actifs**, puis perdent le champ à la prochaine écriture. Au retour en 1.4, ils sont actifs. C'est acceptable (rien n'est perdu, il suffit d'archiver de nouveau), et c'est signalé (R5).

### 3.15 Commandes WebSocket ajoutées ou modifiées

26 commandes (24 de P1-d, plus deux). Le **protocole reste 1** : tout est additif (champ `archive`, deux commandes, messages). Un panneau plus ancien affiche encore les archivés dans ses choix jusqu'au rechargement, et le serveur refuse les références nouvelles.

| Commande | Changement | Droits |
|---|---|---|
| **`membre/archiver`** (nouvelle) | `{membre_id, archive: bool = true}` ; réponse `{membre}` | parent (`verifier_administration`) ; pas son propre membre |
| **`groupe/archiver`** (nouvelle) | `{groupe_id, archive: bool = true}` ; réponse `{groupe}` (membres calculés) | parent |
| `ticket/creer`, `ticket/modifier`, `ticket/assigner` | référence nouvelle à un membre ou un groupe archivé : `invalid_format`, `champs: ["assignes"]` ou `["groupe"]` | inchangés |
| `ticket/prendre` | ticket d'un groupe archivé : `conflict` | inchangé |
| `groupe/creer`, `groupe/modifier` | membre archivé ajouté : `invalid_format` (`membres`). `groupe/modifier` garde les membres archivés déjà présents dans la liste stockée | inchangés |
| `membre/supprimer`, `groupe/supprimer` | message de refus terminé par « Archivez-le plutôt. » | inchangés |
| `membre/modifier`, `groupe/modifier` | `archive` n'y est **pas** accepté (schéma fermé : clé en trop) ; on modifie toujours un membre archivé (prénom, délier), mais un **nouveau** lien de compte vers lui donne `invalid_format` (`utilisateur_id`, CL15) | inchangés |
| `tableau`, `subscribe` | membres et groupes portent `archive` ; `moi` d'un compte lié à un membre archivé : `lecteur`, avec `membre_archive: true` (champ toujours présent, `false` sinon) pour que le panneau dise pourquoi (CL15) | lecture |
| toute écriture avec `au_nom_de` d'un membre archivé | `unauthorized` | — |

Pourquoi des commandes dédiées plutôt qu'`archive` dans `membre/modifier` : l'archivage a des conditions propres (tickets ouverts, son propre membre). C'est le même choix que `ticket/archiver`, et cela évite qu'un changement de prénom échoue à cause d'un ticket ouvert envoyé dans la même commande.

**Publication :**
- `membre/archiver` publie : le membre (`archive` ou `desarchive`, avec `avant`), les groupes par défaut (membres calculés changés, comme `_changements_groupes_par_defaut`), et chaque groupe libre qui le contient (`modifie`).
- `groupe/archiver` publie le groupe (`archive` ou `desarchive`).
- Le réducteur du panneau traite déjà `archive` et `desarchive` comme un remplacement pour les membres et les groupes (`etat/tableau.ts`, `appliquerUn`) : aucun changement n'est nécessaire.

### 3.16 Les Paramètres du panneau

Voir la section 7. En bref :
- un bouton « Archiver » (avec confirmation dans la page) dans la fiche d'un membre et d'un groupe libre ;
- « Archiver » proposé dans le bandeau quand une suppression est refusée ;
- le refus d'archivage affiché avec la liste des tickets ouverts ;
- une carte « Archivés » qui liste les membres et groupes archivés, avec « Réactiver » ;
- l'entité `todo.kanban_…` affichée sur chaque ligne de projet, comme la maquette.

---

## 4. Modèle et migration (Store 1.4)

### 4.1 `const.py`

```python
# 1.4 (lot P2-a) : archivage des membres et des groupes.
STORAGE_MINOR_VERSION = 4

PLATEFORMES: Final = (Platform.CALENDAR, Platform.SENSOR, Platform.TODO)
ID_APPAREIL: Final = "kanban"
NOM_APPAREIL: Final = "Kanban"            # même titre que le panneau
PREFIXE_ENTITE: Final = "kanban"          # todo.kanban_<projet>, sensor.kanban_<membre>_<clé>
CLES_CAPTEURS: Final = ("a_faire", "en_cours", "en_retard", "fait_semaine")
TITRES_MAX: Final = 5
DUREE_ECHEANCE: Final = timedelta(minutes=30)
STATUTS_OUVERTS: Final = frozenset({Statut.A_FAIRE, Statut.EN_COURS, Statut.EN_ATTENTE})
```

### 4.2 `models.py`

| Classe | Champ | Type et défaut | Lecture |
|---|---|---|---|
| `Membre` | `archive` | `bool = False` | `_booleen(d.get("archive", False), "archive")` |
| `Groupe` | `archive` | `bool = False` | idem |

- `as_dict` écrit `archive`.
- `KanbanManager._charger` ramène à `False` un groupe par défaut lu avec `archive: true` (fichier modifié à la main) et marque les données comme modifiées. C'est la même normalisation que pour sa règle.

### 4.3 Migration 1.3 → 1.4 (`storage.py`)

```python
def _migrer_1_4(donnees: dict[str, Any]) -> dict[str, Any]:
    """1.3 -> 1.4 (idempotente) : archive à false pour les membres et les groupes."""
    if not isinstance(donnees, dict):
        return donnees
    for cle in ("membres", "groupes"):
        collection = donnees.get(cle)
        if isinstance(collection, dict):
            for objet in collection.values():
                if isinstance(objet, dict):
                    objet.setdefault("archive", False)
    return donnees

MIGRATIONS = {(1, 2): _migrer_1_2, (1, 3): _migrer_1_3, (1, 4): _migrer_1_4}
```

### 4.4 Gestionnaire (`manager.py`)

| Changement | Détail |
|---|---|
| `_membres_de(groupe)` | ignore les membres archivés (groupes par défaut **et** libres) |
| `membres_actifs()`, `groupes_actifs()` | listes sans les archivés (entités, réconciliation) |
| `_verifier_references_actives(champs, actuel=None)` | assignés ajoutés (`set(nouveaux) - set(anciens)`) et groupe changé doivent être actifs ; appelée par `async_creer_ticket` et `_async_ecrire_ticket` avant l'application |
| `async_creer_groupe` | membre archivé : `ErreurValidation` (`membres`) |
| `async_modifier_groupe` | avec `membres` : un archivé absent de la liste stockée est refusé ; les archivés déjà présents sont **ajoutés à la fin** de la nouvelle liste |
| **nouvelle** `async_archiver_membre(membre_id, archive=True, *, origine)` | règle de 3.12 ; publication de 3.15 |
| **nouvelle** `async_archiver_groupe(groupe_id, archive=True, *, origine)` | règle de 3.13 |
| **nouvelle** `async_archiver_tickets(ticket_ids, *, origine)` | contrôle tout, puis une publication et une sauvegarde (3.6) |
| `async_supprimer_membre`, `async_supprimer_groupe` | message terminé par « Archivez-le plutôt. » (le test de P1-d qui lit ce texte est adapté) |
| `instantane()` | inchangé : membres et groupes portent `archive` par `as_dict`, les membres calculés des groupes excluent les archivés |

L'invariant de concurrence est inchangé : aucune attente entre le premier contrôle et `_publier`.

### 4.5 Droits (`droits.py`)

| Changement | Détail |
|---|---|
| `Profil.INCONNU` | appel d'action sans contexte frais (Assist) ; jamais rendu par le WebSocket |
| `Acteur.utilisateur_id: str \| None` ; champ `systeme: bool = False` | acteur système : `Profil.PARENT`, sans membre, `utilisateur_id=None` |
| `acteur_systeme()`, `acteur_inconnu()` | constructeurs |
| `resoudre_acteur` | nouveau cas, juste après l'utilisateur système et avant l'écran partagé : compte lié à un membre archivé → lecteur (`au_nom_de` → `NonAutorise`) ; écran : `au_nom_de` d'un membre archivé → `NonAutorise` |
| `resoudre_acteur_action(manager, ecrans, contexte, user)` | table de 3.2 (contexte `None` → inconnu ; `user_id` nul → système ; `user` nul → lecteur ; sinon `resoudre_acteur`, dont le cas 1 donne lecteur au Supervisor) |
| `verifier_creation` | `Profil.INCONNU` suit la branche de l'écran (idée, `cree_par` nul, nature obligatoire) |
| `_refuser_non_parent`, `verifier_administration` | message propre à `INCONNU` (`MSG_ASSIST`) |
| `verifier_maj_todo(acteur, ticket, champs_changes, statut)` | parent : tout ; enfant : seulement `statut`, sur son ticket (`verifier_deplacement`) ; autres : refus |
| `verifier_archivage_membre(acteur, membre_id)` | refus sur son propre membre |
| `verifier_liaison` | ne compare que si `acteur.utilisateur_id` n'est pas nul (garde-fou pour l'acteur système) |

---

## 5. Les entités

### 5.1 Fichiers

| Fichier | Rôle |
|---|---|
| `projections.py` (nouveau, **pur**, sans `hass`) | `elements_todo(manager, projet_id, fuseau) -> list[TodoItem]` ; `compteurs_membre(manager, membre_id, maintenant) -> dict` ; `evenements(manager, fuseau) -> list[CalendarEvent]` ; `en_retard(ticket, maintenant)` ; `prochain_instant(manager, maintenant) -> datetime \| None` ; `debut_semaine(maintenant)` ; `changements_depuis_todo(ticket, element, fuseau) -> dict` (diff de 3.1) |
| `entites.py` (nouveau) | `EntiteKanban(Entity)` : `_attr_has_entity_name = True`, `_attr_should_poll = False`, `device_info`, `empreinte()`, `rafraichir(contexte)` ; `RelaisEntites` (écouteur unique, inscription des plateformes, réconciliation sous verrou, horloge, `EVENT_CORE_CONFIG_UPDATE`) ; `nettoyer_registre(hass, entree, domaine, attendus)` |
| `todo.py` (nouveau) | `ListeKanban(EntiteKanban, TodoListEntity)` ; `async_setup_entry` ; `PARALLEL_UPDATES = 0` |
| `sensor.py` (nouveau) | `CompteurKanban(EntiteKanban, SensorEntity)` ; une description par clé (`SensorEntityDescription` avec `translation_key`, `state_class`) |
| `calendar.py` (nouveau) | `CalendrierEcheances(EntiteKanban, CalendarEntity)` |
| `erreurs_actions.py` (nouveau) | `vers_erreur_ha(err) -> HomeAssistantError` (section 5.3), réutilisé par P2-b |
| `icons.json` (nouveau) | icônes des capteurs et du calendrier |

`projections.py` reçoit le fuseau et « maintenant » en paramètres : tous les calculs de date se testent sans minuterie ni `hass`.

### 5.2 `ListeKanban`

```python
class ListeKanban(EntiteKanban, TodoListEntity):
    _attr_supported_features = (
        TodoListEntityFeature.CREATE_TODO_ITEM
        | TodoListEntityFeature.UPDATE_TODO_ITEM
        | TodoListEntityFeature.DELETE_TODO_ITEM
        | TodoListEntityFeature.SET_DUE_DATE_ON_ITEM
        | TodoListEntityFeature.SET_DUE_DATETIME_ON_ITEM
        | TodoListEntityFeature.SET_DESCRIPTION_ON_ITEM
    )   # pas de MOVE_TODO_ITEM (3.7)

    def __init__(self, relais, projet: Projet) -> None:
        self._projet_id = projet.id
        self._attr_unique_id = f"projet_{projet.id}"
        self.entity_id = f"todo.kanban_{slugify(projet.nom)}"   # suggestion (3.10)
        ...

    async def async_create_todo_item(self, item: TodoItem) -> None: ...
    async def async_update_todo_item(self, item: TodoItem) -> None: ...
    async def async_delete_todo_items(self, uids: list[str]) -> None: ...
```

Déroulé commun aux trois méthodes :
1. `contexte = self._contexte_de_l_appel()` (première instruction) ;
2. si `contexte` a un `user_id` : `user = await hass.auth.async_get_user(...)` (seule attente) ;
3. entrée toujours chargée, sinon `HomeAssistantError` (`non_charge`) ;
4. `acteur = resoudre_acteur_action(...)` ;
5. tickets visés : dans cette liste (projet, non archivé, pas une idée), sinon `element_introuvable` ;
6. droits (3.3) ;
7. appel du gestionnaire avec `version_attendue=ticket.version` et `origine=acteur.origine(contexte)` ;
8. toute `KanbanError` est convertie par `vers_erreur_ha`. Dans le chemin sans contexte, un refus devient `intent.IntentHandleError`.

Le rafraîchissement met `_attr_todo_items` à jour : la propriété `todo_items` est mise en cache par HA, et ce cache s'invalide quand on affecte l'attribut (`CACHED_PROPERTIES_WITH_ATTR_`, `components/todo/entity.py`). `extra_state_attributes = {"projet_id": …}`.

### 5.3 Erreurs renvoyées par les entités

| Erreur de l'intégration | Erreur HA | Clé de traduction |
|---|---|---|
| `NonAutorise` | `ServiceValidationError` | `non_autorise` (« Action refusée : {message} ») |
| `ErreurValidation` | `ServiceValidationError` | `invalide` (« Valeur refusée : {message} ») |
| `ElementIntrouvable`, élément hors de la liste | `ServiceValidationError` | `element_introuvable` |
| `ConflitEtat`, `ConflitReference`, `ConflitVersion` | `HomeAssistantError` | `conflit` |
| entrée non chargée | `HomeAssistantError` | `non_charge` |

`ServiceValidationError` est l'erreur des actions qui reçoivent une demande invalide ; elle ne journalise pas de pile (grille de qualité, règles « action-exceptions » et « exception-translations »). Les messages de `droits.py` sont en français et passent en paramètre (`{message}`). La phrase autour est traduite (FR et EN).

---

## 6. API WebSocket

### 6.1 Validateurs et commandes nouvelles (`websocket.py`)

```python
@_commande("membre/archiver", {vol.Required("membre_id"): _ID,
                               vol.Optional("archive", default=True): bool})
async def _membre_archiver(requete):
    acteur = requete.acteur()
    verifier_administration(acteur)
    if requete.donnees["archive"]:
        verifier_archivage_membre(acteur, requete.donnees["membre_id"])
    membre = await requete.manager.async_archiver_membre(
        requete.donnees["membre_id"], requete.donnees["archive"],
        origine=requete.origine(acteur))
    requete.repondre({"membre": membre.as_dict()})

@_commande("groupe/archiver", {vol.Required("groupe_id"): _ID,
                               vol.Optional("archive", default=True): bool})
async def _groupe_archiver(requete): ...   # réponse {"groupe": groupe_en_dict(...)}
```

Docstring du module : « 26 commandes ».

### 6.2 Codes et messages nouveaux

| Cas | Code | Message |
|---|---|---|
| tickets ouverts ou règle active | `conflict` | « Impossible d'archiver Enfant 1 : il a encore 2 ticket(s) ouvert(s) (…) et 0 règle(s) active(s). Réassignez-les ou finissez-les d'abord. » |
| groupe libre utilisé | `conflict` | « Impossible d'archiver le groupe Les grands : 1 ticket(s) ouvert(s) et 0 règle(s) active(s) l'utilisent. Réassignez-les d'abord. » |
| groupe par défaut | `conflict` | « Le groupe par défaut Enfants ne peut pas être archivé. » |
| son propre membre | `unauthorized` | « Vous ne pouvez pas archiver votre propre membre. » |
| déjà archivé, ou pas archivé | `conflict` | « Ce membre est déjà archivé. » ou « Ce membre n'est pas archivé. » |
| référence nouvelle à un archivé | `invalid_format` (`champs`) | « assignes : Enfant 1 est archivé ; réactivez-le d'abord. » |
| `au_nom_de` archivé | `unauthorized` | « Ce membre est archivé. » |

---

## 7. Frontend

### 7.1 Types et état

| Fichier | Changement |
|---|---|
| `api/types.ts` | `Membre.archive: boolean`, `Groupe.archive: boolean` |
| `etat/vues.ts` | `membresActifs(etat)` et `groupesActifs(etat)`, à côté de `projetsActifs`. `couloirsParPersonne` : un membre archivé n'a de couloir que s'il a des tickets visibles (faits encore affichés), avec la mention « archivé ». `blocsAPrendre` et `groupesFiltres` : groupes actifs |
| `etat/parametres.ts` | `ticketsOuvertsMembre(etat, id)` et `ticketsOuvertsGroupe(etat, id)`, pour l'indication côté client (le serveur reste juge) ; `entiteTodoDuProjet(states, projetId)` (attribut `projet_id`) |
| `etat/vues-enregistrees.ts` | une vue enregistrée qui vise un membre ou un groupe archivé est masquée du menu (elle revient à la réactivation) |
| `api/client.ts` | `archiverMembre(id, archive)`, `archiverGroupe(id, archive)` par `appel` ; comme les autres commandes de gestion, le résultat n'est pas appliqué, l'événement fait foi |

### 7.2 Les choix filtrés

Chaque liste de choix passe par `membresActifs` et `groupesActifs` :

| Endroit | Ligne actuelle |
|---|---|
| `kf-fiche.ts` | assignés et groupe (l. 573 et 592). Un archivé **déjà** assigné au ticket ouvert reste affiché, marqué « archivé », et peut être retiré, mais pas ajouté |
| `kf-qui-es-tu.ts` | enfants (l. 19) |
| `kf-barre-filtres.ts`, `kf-vue-personne.ts`, `kf-menu-vues.ts` | membres et groupes proposés |
| `kf-param-groupes.ts` | cases des membres (l. 150) ; liste des groupes : les actifs, les archivés allant dans « Archivés » |
| `kf-param-membres.ts` | liste : les actifs (l. 318) |
| `kanban-familial-panel.ts` | `sansEnfant` (l. 1011) : enfants actifs |

### 7.3 Paramètres

- **Fiche d'un membre** (`kf-param-membres.ts`) : un bouton « Archiver » à côté de « Supprimer », désactivé sur soi (avec la raison). La confirmation dans la page (`kf-confirmation-inline`) dit : « Archiver Enfant 1 ? Il disparaît des choix et ses capteurs sont retirés. Son historique reste ; vous pourrez le réactiver. »
  - **Refus d'archivage** : bandeau `role="alert"` avec le message du serveur, puis la liste des tickets ouverts calculée côté client (titres, au plus 5, et « … et 2 autres »).
  - **Refus de suppression** (`conflict`) : le bandeau de P1-d garde le message, et ajoute un bouton « Archiver » qui ouvre la même confirmation. L'aide « A un historique : ne peut pas être supprimé » devient « A un historique : archivez-le plutôt ».
- **Fiche d'un groupe libre** (`kf-param-groupes.ts`) : « Archiver » et la même logique. Les groupes par défaut n'ont pas ce bouton.
- **Carte « Archivés »** (nouveau `kf-param-archives.ts`) : visible seulement s'il y a au moins un membre ou un groupe archivé. Elle liste les membres (avatar grisé, prénom, rôle) puis les groupes, chacun avec « Réactiver ». La réactivation n'a pas de confirmation, car elle est sans risque et réversible. La carte est repliée par défaut, avec le nombre dans son titre.
- **Ligne de projet** (`kf-param-projets.ts`) : sous le nom, l'entité `todo.kanban_…` en police à chasse fixe, trouvée dans `hass.states` par son attribut `projet_id`. Si aucune n'est trouvée (projet archivé, page de démonstration sans états), rien n'est affiché.
- `textes.ts` : les libellés ci-dessus.

### 7.4 Démonstration

- Le faux serveur (`demo/faux-serveur.ts`) ajoute `membre/archiver` et `groupe/archiver`, avec les règles de 3.12 et 3.13 et les refus de références.
- Les données d'exemple ont un membre archivé (Tom), un groupe libre archivé, et des états `todo.kanban_*` avec `projet_id`.
- Nouveaux paramètres d'URL `ouvrir` : `archiver-membre:<id>`, `refus-archivage:<id>`, `archives`.

---

## 8. Critères d'acceptation

**Listes `todo`**

- **CA1 : une liste par projet actif.**
  - Au chargement, une entité `todo.kanban_<slug>` par projet non archivé, avec `unique_id = projet_<id>`, rattachée à l'appareil « Kanban ».
  - Son état est le nombre d'éléments `needs_action`. Son attribut `projet_id` est l'identifiant du projet.
- **CA2 : contenu et correspondance (Kanban vers `todo`).**
  - Les tickets non archivés du projet, sauf les idées : `a_faire`, `en_cours` et `en_attente` en `needs_action`, `fait` en `completed` avec `completed = fait_le`.
  - `summary`, `description` (`None` si vide), `uid` et `due` (`date`, ou `datetime` avec le fuseau de HA) suivent la table de 3.1.
  - L'ordre est colonne, puis ordre.
  - Fonctions déclarées : création, mise à jour, suppression, échéance (date et date-heure) et description ; **pas** de déplacement (`todo/item/move` répond `not_supported`).
- **CA3 : ajouter.**
  - Un parent lié, un admin non lié et le système (contexte sans utilisateur) créent un ticket en `a_faire` dans le projet, avec la description et l'échéance données ; `cree_par` vaut le membre lié ou `None`.
  - Un enfant lié crée en `idee`, ou en `a_faire` si `enfants_creent_directement` est activée, avec la nature `obligatoire`.
  - L'écran partagé crée en `idee` avec `cree_par` nul.
  - Une échéance envoyée par un non-parent est refusée, sans création.
  - Un lecteur et le Supervisor sont refusés (`ServiceValidationError`), sans création.
- **CA4 : cocher et décocher (`todo` vers Kanban).**
  - `completed` passe le ticket en `fait` (`fait_le`, fin de colonne, motif d'attente vidé).
  - `needs_action` sur un ticket fait le repasse en `a_faire` (`fait_le` vidé).
  - `needs_action` sur un ticket En cours ou En attente ne change pas son statut.
  - Un enfant lié coche et décoche ses tickets seulement. L'écran, un lecteur et le Supervisor sont refusés.
- **CA5 : modifier.** Renommer, changer la description ou l'échéance (date, date-heure ramenée à l'heure locale de HA en `HH:MM`, ou effacement) : parents seulement. Une seule version de plus et une seule publication par appel. Un enfant qui mêle un statut et un autre champ est refusé en entier.
- **CA6 : retirer archive.** `todo.remove_item` (un ou plusieurs éléments) et `todo.remove_completed_items` archivent les tickets en une publication, sans les supprimer. Parents seulement. Un seul refus et rien n'est archivé.
- **CA7 : éléments hors liste.** Une mise à jour ou un retrait qui vise une idée, un ticket archivé ou un ticket d'un autre projet donne `ServiceValidationError` (`element_introuvable`), et rien ne change.
- **CA8 : identité de l'appelant.**
  - Le contexte n'est pris que s'il a été posé pour cet appel, sur la même entité, et lu dans une tâche fille de celle qui l'a posé (3.2).
  - Un appel d'Assist (intention `HassListAddItem`, `HassListCompleteItem` ou `HassListRemoveItem`) est traité en acteur inconnu : il ajoute une idée (`cree_par` nul) ; cocher et retirer sont refusés (`IntentHandleError`).
  - C'est vrai même juste après une action d'un parent sur la même entité, réussie, échouée avant la méthode ou sans écriture (`get_items`), et même dans la même tâche, sans rendre la main.
- **CA9 : temps réel.** Toute écriture (WebSocket, `todo`, gestionnaire) met à jour les éléments et l'état des listes concernées dans le même tour de boucle. Un ticket qui change de projet quitte une liste et entre dans l'autre. Une écriture qui ne change pas une liste ne réécrit pas son état.

**Capteurs**

- **CA10 : quatre capteurs par membre actif**, `sensor.kanban_<slug du prénom>_<clé>` pour `a_faire`, `en_cours`, `en_retard` et `fait_semaine`, avec `unique_id = membre_<id>_<clé>`, des noms traduits (« {prenom} à faire »…), `state_class: measurement`, et l'attribut `membre_id`.
- **CA11 : valeurs.**
  - `a_faire` et `en_cours` comptent les tickets non archivés dont le membre est assigné, dans ce statut ; `titres` (5 au plus, ordre du tableau). `a_faire.a_prendre` compte les tickets de groupe non pris, en `a_faire`, d'un groupe actif dont il est membre. `en_cours.limite` vaut la limite d'un enfant quand elle est active, sinon l'attribut est absent.
  - `en_retard` suit la règle du panneau (sans heure : à partir du lendemain ; avec une heure : dès la minute suivante, heure de HA).
  - `fait_semaine` compte les tickets passés en Fait depuis lundi 0 h, archivés compris.
  - `titres` n'est pas enregistré par l'historique.
- **CA12 : le temps qui passe.** Sans aucune écriture, `en_retard` change à l'instant de bascule d'une échéance (date seule et date-heure), et `fait_semaine` revient à 0 le lundi à 0 h locale. Un changement de fuseau de HA recalcule les capteurs.

**Calendrier**

- **CA13 : événements.**
  - `calendar.kanban_echeances` (« Échéances ») contient un événement par ticket ouvert avec échéance. Titre = titre du ticket, description = nom du projet, `uid` = id du ticket.
  - Sans heure : événement d'une journée (`date`, fin le lendemain).
  - Avec une heure : de l'heure locale de HA à 30 minutes plus tard, avec le fuseau de HA, y compris le jour du changement d'heure.
  - Ni idées, ni faits, ni tickets archivés. Aucune fonction d'écriture.
- **CA14 : plage et prochain événement.** `async_get_events` renvoie les événements qui chevauchent la plage (bornes exclusives), triés. `event` est l'événement en cours ou le prochain, et l'état vaut `on` pendant un événement. Une écriture qui change les échéances met à jour l'état et les abonnés du calendrier.

**Entités en général**

- **CA15 : création et retrait dynamiques.**
  - Créer ou désarchiver un projet ajoute sa liste ; l'archiver ou le supprimer la retire, entrée du registre comprise.
  - Créer ou réactiver un membre ajoute ses quatre capteurs ; l'archiver ou le supprimer les retire, entrées comprises.
  - Archiver puis réactiver aussitôt redonne la même entité, au même `entity_id`.
  - Au démarrage, les entrées du registre sans objet (projet ou membre disparu) sont retirées.
- **CA16 : noms stables.** Renommer un projet ou un membre change le nom affiché mais **pas** l'`entity_id`. Les `entity_id` ne dépendent ni de la langue de HA ni de la pièce de l'appareil.
- **CA17 : appareil et déchargement.**
  - Un seul appareil « Kanban », de type service, avec la version du manifeste et le lien vers le panneau.
  - Au déchargement, les plateformes sont déchargées d'abord, l'horloge et l'écouteur du relais sont retirés (`nb_ecouteurs` à 0), et le rechargement recrée les mêmes entités.
- **CA18 : traductions.** `translations/fr.json` et `en.json` contiennent les noms des capteurs et du calendrier, les noms des attributs (`titres`, `a_prendre`, `limite`, `membre_id`, `projet_id`) et les messages d'erreur (`exceptions`). `hassfest` reste vert.

**Archivage des membres et des groupes**

- **CA19 : modèle et migration.**
  - `Membre.archive` et `Groupe.archive` (défaut `false`) sont lus et écrits.
  - Un fichier 1.3 passe en 1.4 avec `archive: false` partout ; l'étape est idempotente.
  - Un fichier 1.1 passe en 1.4 par toutes les étapes, et une mineure 1.5 est acceptée.
  - Le premier démarrage écrit en 1.4.
- **CA20 : archiver un membre.**
  - `membre/archiver` (parent) archive un membre sans ticket ouvert ni règle active. Le membre reste dans l'instantané avec `archive: true`, sort des groupes calculés, et ses capteurs disparaissent.
  - Refus `conflict` s'il a un ticket ouvert (`idee`, `a_faire`, `en_cours`, `en_attente`) ou une place dans une règle active, avec les nombres et des titres. Les tickets faits et archivés ne bloquent pas.
  - Refus `unauthorized` sur son propre membre et pour un non-parent (enfant, tablette avec ou sans `au_nom_de`, lecteur).
- **CA21 : effets d'un membre archivé.**
  - Son compte HA lié est **lecteur**, quel que soit le rôle du membre, même administrateur HA ou écran partagé (CL15). Ses écritures sont refusées avec « Lecture seule : votre membre est archivé ; un parent peut le réactiver. », et le panneau affiche ce même bandeau (`moi.membre_archive`).
  - Lier un nouveau compte HA à un membre archivé donne `invalid_format` (`champs` : `utilisateur_id`) ; le lien existant reste toléré.
  - `au_nom_de` vers lui est refusé.
  - L'assigner à un ticket ou l'ajouter à un groupe libre donne `invalid_format` avec `champs`.
  - `groupe/modifier` garde sa place dans la liste stockée.
- **CA22 : réactiver.** `membre/archiver` avec `archive: false` le réactive tel quel (lien, groupes libres) : ses capteurs reviennent, et son compte retrouve son rôle.
- **CA23 : archiver un groupe.**
  - `groupe/archiver` archive un groupe libre sans ticket ouvert ni règle active, et le réactive.
  - Refus pour un groupe par défaut, un groupe utilisé (`conflict`) et un non-parent (`unauthorized`).
  - Les références nouvelles sont refusées, et « C'est moi » sur un ticket de ce groupe donne `conflict`.
- **CA24 : commandes.** 26 commandes, schémas fermés (`archive` refusé dans `membre/modifier` et `groupe/modifier`). Les refus de suppression se terminent par « Archivez-le plutôt. ».

**Panneau**

- **CA25 : choix filtrés.** Les membres et groupes archivés n'apparaissent dans aucun choix (fiche, « Qui es-tu ? », filtres, vues, vues enregistrées, cases des groupes, onglets mobiles). Un membre archivé déjà assigné à un ticket reste visible sur sa carte et dans sa fiche, marqué « archivé ».
- **CA26 : Paramètres.**
  - « Archiver », avec confirmation dans la page, dans la fiche d'un membre (pas pour soi) et d'un groupe libre.
  - « Archiver » proposé quand une suppression est refusée.
  - Un refus d'archivage affiche le message et les tickets ouverts.
  - La carte « Archivés » liste les membres et groupes archivés avec « Réactiver ».
  - Chaque ligne de projet affiche son entité `todo.kanban_…` quand elle existe.
- **CA27 : démonstration et captures** (section 11). Bundle reconstruit, identique sous Linux.

---

## 9. Plan technique

### 9.1 Ordre de réalisation

| # | Étape | Fichiers |
|---|---|---|
| 1 | Constantes, `STORAGE_MINOR_VERSION = 4`, `PLATEFORMES` | `const.py` |
| 2 | `Membre.archive`, `Groupe.archive` ; normalisation des groupes par défaut | `models.py`, `manager.py` (`_charger`) |
| 3 | Migration 1.4 ; tests de stockage adaptés (mineure 4, « 1.5 acceptée ») | `storage.py` |
| 4 | Gestionnaire : `_membres_de`, actifs, références actives, `async_archiver_membre`, `async_archiver_groupe`, `async_archiver_tickets`, messages de suppression | `manager.py` |
| 5 | Droits : `INCONNU`, acteur système, `resoudre_acteur` (archivés), `resoudre_acteur_action`, `verifier_maj_todo`, `verifier_archivage_membre`, garde de `verifier_liaison` | `droits.py` |
| 6 | WebSocket : `membre/archiver`, `groupe/archiver`, prise d'un ticket de groupe archivé ; docstring « 26 commandes » | `websocket.py` |
| 7 | Projections pures et leurs tests (avant toute entité) | `projections.py` |
| 8 | Traduction des erreurs d'action | `erreurs_actions.py` |
| 9 | Base d'entité, relais, réconciliation, nettoyage du registre, horloge | `entites.py` |
| 10 | Plateformes | `todo.py`, `sensor.py`, `calendar.py` |
| 11 | Chargement et déchargement des plateformes, relais | `__init__.py` |
| 12 | Traductions FR et EN, icônes ; manifeste `0.5.0` | `translations/*.json`, `icons.json`, `manifest.json` |
| 13 | Tests Python (section 10.1) ; `pytest`, `ruff check`, `ruff format --check` | `tests/` |
| 14 | Types, helpers d'état, filtrage des choix, Paramètres (Archiver, Archivés, entité du projet), textes, et leurs tests | `frontend/src/**`, `frontend/test/**` |
| 15 | Démonstration : faux serveur, données, paramètres d'URL | `frontend/demo/` |
| 16 | `npm run lint`, `typecheck`, `test`, `build` (deux fois, même SHA-256) ; bundle et `package.json` en 0.5.0 | `custom_components/kanban_familial/frontend/` |
| 17 | Captures ; READMEs | `frontend/captures/P2-a/`, `developpement/README.md`, `frontend/README.md` |
| 18 | Conception et brief commun (section 14) | `conception/conception.html`, `developpement/brief-commun.md` |

### 9.2 Points d'attention pour le développeur

- **`async_set_context`** est surchargée dans `ListeKanban` seulement. Le rafraîchissement appelle `Entity.async_set_context(self, ctx)` (méthode de base) ou laisse le contexte tel quel ; il ne doit jamais remplir `_appel`.
- **Lecture du contexte en première instruction** de chaque méthode, avant tout `await`. Un test le verrouille (CA8).
- **`async_get_user`** est la seule attente avant l'écriture. Après elle, rien n'attend jusqu'à l'appel du gestionnaire.
- **Tests de l'intention** : `await async_setup_component(hass, "intent", {})` charge les intentions de `todo`, puis `intent.async_handle(hass, "test", "HassListAddItem", {"item": {"value": …}, "name": {"value": "Kanban Maison"}}, context=Context(user_id=…))`. Sans assistant, `async_match_targets` ne filtre pas par exposition.
- **Langue des tests** : `hass.config.language` vaut `en` dans les tests. Les noms affichés y sont en anglais ; on vérifie les `translation_key`, ou on passe la langue en `fr` pour un test des noms français.
- **Décalage des écouteurs** : `tests/common.py` reçoit `NB_ECOUTEURS_INTERNES = 1` (le relais). Les tests de fuite comparent à cette base au lieu de 0 : `test_abonnement.py`, `test_manager_p1b.py` (avec l'entrée chargée), `test_options_flow.py`. Après le déchargement, le compte reste 0 (`fermer()` vide tout).

---

## 10. Tests attendus

### 10.1 Tests Python

Fixtures existantes (`kanban`, `utilisateurs`, `famille`, `ClientWS`). Ajouts dans `conftest.py` :
- `appeler_todo(service, entity_id, utilisateur=None, **donnees)` : `hass.services.async_call("todo", service, donnees, target=…, blocking=True, context=Context(user_id=…))`, avec `utilisateur=None` pour le contexte système ;
- `fuseau` : `await hass.config.async_set_time_zone("Europe/Paris")`, puis un autre fuseau (`America/New_York`) pour les tests de fuseau ;
- `freezer` (plugin `pytest-freezer`, fourni par `pytest-homeassistant`) et `async_fire_time_changed` pour l'horloge.

| Fichier | Tests | CA |
|---|---|---|
| `test_projections.py` (pur) | correspondance des statuts dans les deux sens (table 3.1 entière, y compris `needs_action` sur En cours et En attente) ; champs `due` (date, date-heure, fuseaux Paris et New York, secondes tronquées) ; ordre des éléments ; compteurs (assigné, pris au groupe, groupe non pris, archivé, membre archivé dans un groupe) ; `en_retard` aux bornes (veille, jour même sans heure, `HH:MM` exact, minute suivante) ; `fait_semaine` (dimanche 23:59, lundi 0:00, ticket archivé, ticket décoché) ; `prochain_instant` ; événements (journée, horaire, 30 min, passage à l'heure d'été, filtres de statut) | CA2, CA4, CA11 à CA13 |
| `test_todo.py` | entités créées au chargement (`entity_id`, `unique_id`, appareil, `projet_id`, état) ; `todo.get_items` ; ajout, coche, décoche, renommage, description, échéance par un parent ; une version et une publication par appel ; `remove_item` et `remove_completed_items` archivent en une publication ; éléments hors liste ; `todo/item/move` répond `not_supported` ; temps réel après une écriture WebSocket ; pas de réécriture d'état sans changement (compter les `state_changed`) | CA1 à CA7, CA9 |
| `test_todo_droits.py` | matrice de 3.3, profil par profil : **parent lié** (admin, puis non admin), **admin non lié**, **système** (contexte sans `user_id`), **écran partagé** (ajout en idée, coche refusée), **non lié** (« Invité » : tout refusé), **Supervisor** (refusé), **enfant lié** (option désactivée puis activée ; coche de son ticket, refus sur le ticket d'un autre, refus d'un renommage, refus d'un mélange statut et titre) ; échéance à l'ajout refusée aux non-parents ; aucun ticket ne change après un refus | CA3 à CA6 |
| `test_todo_assist.py` | `HassListAddItem` crée une idée (`cree_par` nul) ; `HassListCompleteItem` et `HassListRemoveItem` refusés (`IntentHandleError`) ; **contexte périmé** : une action d'un parent réussie, puis une intention, toujours en inconnu ; une action qui échoue avant la méthode (`item_not_found`), puis une intention, toujours en inconnu ; deux actions concurrentes sur deux listes, chacune avec son acteur | CA8 |
| `test_capteurs.py` | quatre capteurs par membre (`entity_id`, `unique_id`, `translation_key`, `state_class`, `membre_id`) ; valeurs et attributs ; `limite` (enfant, limite désactivée, parent) ; temps réel ; `en_retard` et `fait_semaine` au fil du temps (`freezer` et `async_fire_time_changed`, sans écriture) ; changement de fuseau ; `titres` dans `_unrecorded_attributes` | CA10 à CA12 |
| `test_calendrier.py` | événements avec et sans heure ; fuseaux Paris et New York ; jour du changement d'heure ; `async_get_events` sur une plage qui coupe un événement (bornes exclusives) ; `event` (en cours, prochain, retard passé ignoré) ; état `on` puis `off` ; mise à jour après une écriture ; abonnement `calendar/event/subscribe` notifié ; aucune fonction d'écriture | CA13, CA14 |
| `test_entites_dynamiques.py` | projet créé, renommé (`entity_id` inchangé, nom changé), archivé (entité et entrée retirées), désarchivé (même `entity_id`), supprimé ; membre créé, renommé, archivé, réactivé, supprimé ; archivage puis réactivation dans le même tour de boucle ; entrée de registre orpheline retirée au démarrage ; déchargement puis rechargement (mêmes entités, `nb_ecouteurs` à 0 après déchargement, minuterie annulée) ; `entity_id` identique en langue `fr` et `en` | CA15 à CA17 |
| `test_archivage.py` | gestionnaire et WebSocket : archivage, réactivation, refus (tickets ouverts de chaque statut, règle active, règle inactive permise, fait et archivé permis), son propre membre, non-parents (enfant lié, tablette avec et sans `au_nom_de`, lecteur, Supervisor) ; publication (membre, groupes par défaut, groupes libres) ; résolution du compte lié (admin, non admin) ; `au_nom_de` archivé ; références nouvelles refusées et existantes tolérées ; `groupe/modifier` garde l'archivé ; groupes (par défaut refusé, utilisé refusé, prise refusée) ; retour des capteurs ; `archive` refusé dans `membre/modifier` | CA20 à CA24 |
| `test_storage_p2a.py` | migration 1.3 → 1.4, idempotence, 1.1 → 1.4, mineure 1.5 acceptée, premier démarrage en 1.4, groupe par défaut lu archivé normalisé | CA19 |
| `test_init.py` | manifeste `0.5.0` ; plateformes chargées ; déchargement dans l'ordre (plateformes d'abord) ; échec du déchargement des plateformes : `False` sans fermer le gestionnaire | CA17 |
| `test_websocket_api.py` | `test_26_commandes_enregistrees` ; table `COMMANDES` complétée | CA24 |
| `test_traductions.py` | les clés `entity.*` et `exceptions.*` existent en FR et EN, avec les mêmes paramètres (`{prenom}`, `{message}`) | CA18 |
| Tests adaptés | décalage `NB_ECOUTEURS_INTERNES` ; mineure 4 dans `test_storage.py` et `test_storage_p1d.py` ; texte « Archivez-le plutôt » dans les tests de suppression de P1-d | — |

### 10.2 Tests frontend (Vitest, jsdom)

| Fichier | Tests | CA |
|---|---|---|
| `actifs.test.ts` | `membresActifs`, `groupesActifs` ; `couloirsParPersonne` avec un archivé (avec et sans tickets visibles) ; vues enregistrées masquées | CA25 |
| `fiche-edition.test.ts` (complété) | archivé absent des choix ; archivé déjà assigné : affiché, retirable, pas réajoutable | CA25 |
| `idee.test.ts`, `qui-es-tu.test.ts` (complétés) | enfant archivé absent de « Qui es-tu ? » | CA25 |
| `parametres-archives.test.ts` | « Archiver » (confirmation puis `membre/archiver`) ; désactivé sur soi ; refus de suppression, puis « Archiver » ; refus d'archivage avec la liste des tickets ; carte « Archivés » (absente sans archivé, « Réactiver » envoie `archive: false`) ; groupe libre (oui) et par défaut (pas de bouton) ; valeur affichée venue de l'événement | CA26 |
| `parametres.test.ts` (complété) | entité `todo` sur la ligne du projet (trouvée par `projet_id`, absente sans `hass.states`) | CA26 |
| `client.test.ts` (complété) | `archiverMembre`, `archiverGroupe` ; résultat non appliqué ; événements `archive` et `desarchive` appliqués par le réducteur | CA24 |

---

## 11. Page de démonstration et captures

**Captures** (`developpement/frontend/captures/P2-a/`, PNG), à joindre à la PR. Elles serviront au guide utilisateur (d20).

| # | Taille | Contenu | URL (après `http://localhost:5173/demo/`) |
|---|---|---|---|
| 1 | 1280 × 800 | Paramètres : projets avec leur entité `todo.kanban_…`, et carte « Archivés » ouverte | `?profil=parent&ecran=parametres&ouvrir=archives` |
| 2 | 1280 × 800 | Paramètres : confirmation « Archiver » d'un membre | `?profil=parent&ecran=parametres&ouvrir=archiver-membre:lea` |
| 3 | 1280 × 800 | Paramètres : suppression refusée, avec « Archiver » proposé | `?profil=parent&ecran=parametres&ouvrir=refus-membre` |
| 4 | 1280 × 800 | Paramètres : archivage refusé, avec la liste des tickets ouverts | `?profil=parent&ecran=parametres&ouvrir=refus-archivage:lea` |
| 5 | 390 × 844 | téléphone : carte « Archivés » | `?profil=parent&ecran=parametres&ouvrir=archives&narrow=1` |

Les entités elles-mêmes (liste dans le panneau To-do, carte « Liste de tâches », capteurs, calendrier) demandent une vraie instance de HA : elles sont **non vérifiées** visuellement (section 13), et leurs captures sont reportées à l'instance de test (carte l06).

---

## 12. Cas limites tranchés (du côté prudent)

| # | Cas | Décision |
|---|---|---|
| CL1 | Appel d'Assist juste après une action d'un parent sur la même liste | acteur inconnu : le contexte n'est accepté que dans une tâche fille de celle qui l'a posé, avant le prochain tour de boucle (3.2) |
| CL2 | Action qui pose le contexte puis échoue avant la méthode (`item_not_found`), ou n'écrit rien (`get_items`) | contexte resté frais dans la tâche de l'action, mais refusé dans cette tâche, invisible des autres et expiré au tour de boucle suivant : jamais repris par un autre appel |
| CL3 | `todo/item/move` envoyé quand même (client ancien, API) | HA répond `not_supported` : la fonction n'est pas déclarée |
| CL4 | Écran partagé qui coche depuis une carte « Liste de tâches » | refusé : `todo` ne porte pas d'enfant choisi ; message « passez par le panneau et choisissez l'enfant » |
| CL5 | Enfant lié qui coche un ticket de groupe non pris | refusé (pas son ticket) ; il le prend d'abord dans le panneau |
| CL6 | `needs_action` envoyé sur un ticket En attente (édition du titre depuis la carte) | statut inchangé ; seul le titre change |
| CL7 | Idée créée depuis `todo` | absente de la liste, présente dans la colonne Idées (R3) |
| CL8 | `due_datetime` avec des secondes | tronqué à la minute (`HH:MM`, format du modèle) |
| CL9 | Heure locale inexistante (passage à l'heure d'été) | `zoneinfo`, `fold=0` ; testé |
| CL10 | Ticket d'un projet archivé avec échéance | dans le calendrier et les capteurs (il est sur le tableau) ; pas de liste `todo` pour ce projet |
| CL11 | Deux membres dont les prénoms donnent le même slug | le registre suffixe le second `entity_id` (`_2`) |
| CL12 | Projet renommé puis archivé et désarchivé | l'entité revient avec son **ancien** `entity_id` et les réglages de l'utilisateur : le registre les a gardés (`deleted_entities`) ; rectifié à la revue (R6) |
| CL13 | Membre archivé assigné à un ticket fait encore visible | la carte garde son prénom, marqué « archivé » ; pas de capteur |
| CL14 | Ticket désarchivé dont l'assigné ou le groupe est archivé | permis (restauration de l'historique) ; le ticket est ouvert, l'archivé reste affiché ; « C'est moi » refusé sur un groupe archivé ; le parent réassigne |
| CL15 | Compte HA lié à un membre archivé, administrateur ou non | **lecteur**, quel que soit le rôle du membre, même administrateur HA ou écran partagé ; il retrouve son rôle à la réactivation (décision de l'orchestrateur à la revue, la plus prudente : un admin lié à un enfant archivé ne redevient pas parent). Aucun nouveau lien de compte vers un membre archivé : `invalid_format` sur `utilisateur_id` (2e revue) |
| CL16 | Parent qui archive tous les autres parents | permis (il reste lui-même, CL19) ; un admin non lié reste parent dans tous les cas |
| CL17 | Groupe libre archivé qui contient un membre réactivé | rien ne change pour le groupe : chacun garde son état |
| CL18 | Fichier modifié à la main avec un groupe par défaut archivé | ramené à `archive: false` au chargement, et réécrit |
| CL19 | Utilisateur système (Node-RED par le Supervisor) qui appelle `todo.add_item` | lecteur, refusé (conception, section 8) ; Q2 |
| CL20 | Changement du fuseau de HA pendant le fonctionnement | `EVENT_CORE_CONFIG_UPDATE` : tout est recalculé et l'horloge reprogrammée |

---

## 13. Risques

| # | Risque | Hypothèse et parade |
|---|---|---|
| R1 | La surcharge de `async_set_context` s'appuie sur un fonctionnement interne de HA (le contexte posé juste avant la méthode, lancée dans une tâche fille sans rendre la main). Une version future pourrait le changer | tests de bout en bout par de vraies actions et de vraies intentions (CA8) : une régression les fait échouer à la montée de version ; repli possible : traiter tout appel en inconnu |
| R2 | HA finit par transmettre le contexte aux intentions | le test « Assist = inconnu » échouera alors, signalant qu'on peut appliquer la matrice à Assist ; à revoir à chaque montée de version |
| R3 | Une idée ajoutée depuis `todo` « disparaît » de la liste | documenté (guide P4) ; seuls les non-parents sont concernés ; l'idée est dans le panneau |
| R4 | Assist ne trouve pas « liste Maison » face à « Kanban Maison » | alias à ajouter par l'utilisateur ; guide P4 ; Q4. **Non vérifié** sans instance |
| R5 | Retour arrière en 0.4.0 : les membres et groupes archivés redeviennent actifs | acceptable (rien n'est perdu) ; documenté dans `developpement/README.md` |
| R6 | Archiver un projet ou un membre retire l'entrée du registre : l'entité n'existe plus jusqu'à la réactivation | le registre garde l'entrée supprimée (`deleted_entities`) et rend à la réactivation l'ancien `entity_id`, le nom personnalisé, la pièce et les alias (rectifié à la revue, testé) ; l'alternative (désactiver l'entrée) recharge toute l'entrée à la réactivation |
| R7 | Seize capteurs et une liste par projet : du bruit dans le journal | écriture seulement si l'empreinte change ; `titres` non enregistré |
| R8 | La minuterie de l'horloge, mal annulée, fuit au déchargement | `entry.async_on_unload` ; test de déchargement (CA17) |
| R9 | Réconciliation concurrente (archivage et réactivation rapides) | verrou par plateforme ; retrait attendu avant l'ajout ; test dédié |
| R10 | L'acteur « système » (action sans utilisateur) agit comme un parent : un lecteur qui déclenche une automatisation (bouton) agit à travers elle. D'autres intégrations appellent aussi les actions sans utilisateur, et agissent donc en système : par exemple ESPHome, quand un appareil demande une action à HA (`components/esphome/manager.py`, contexte sans `user_id`) | c'est la décision du brief ; les automatisations sont écrites par un administrateur, et permettre à un appareil ESPHome d'appeler des actions est un réglage de l'administrateur ; on ne sait pas distinguer ces appels d'une automatisation. Repli, à confirmer avec Q2 (même question : qui, hors des comptes, peut écrire ?) ; noté dans le guide |
| R11 | Les titres des tickets sont visibles de tout compte HA, par les attributs et les éléments `todo` | comme le panneau, que tout compte lit déjà (lecteur) ; aucun prénom réel dans le dépôt |
| R12 | `hassfest` refuse une traduction avec paramètre ou `icons.json` | vérifié par la CI ; repli : noms sans paramètre (« à faire » seul) avec le prénom dans l'`entity_id` |
| R13 | Les tests existants qui comptent les écouteurs ou lisent la version du Store cassent | adaptation listée (9.2 et 10.1) ; aucune assertion de fond retirée |

**Non vérifié (demande une vraie instance de HA)** :
- les listes dans le panneau To-do et la carte « Liste de tâches » : ajout, coche, modification, retrait, absence de la poignée de glissement ;
- Assist à la voix (satellite et Companion) : ajout d'une idée, phrase de refus prononcée, recherche par nom et par alias ;
- le calendrier dans le panneau Calendrier (journée, horaire, couleurs) ;
- les capteurs dans un tableau de bord, et leurs statistiques ;
- l'appareil « Kanban » et son lien vers le panneau ;
- l'archivage d'un membre sur une vraie installation, avec ses entités et leurs réglages.

---

## 14. Écarts avec la conception et le brief commun (à reporter dans la PR)

**Dans `conception/conception.html` :**
1. **Section 9 (Automatisations), ligne « Entités »** : « ajouter = créer en À faire, cocher = passer en Fait » devient « ajouter = créer en À faire, ou en Idées selon les droits ; cocher = Fait, décocher = À faire ; retirer = archiver ; pas de réordonnancement depuis la liste ». Ajouter : « capteurs `a_faire`, `en_cours`, `en_retard`, `fait_semaine` par membre actif ; calendrier : échéances avec ou sans heure, à l'heure de HA, événements de 30 min quand l'heure est donnée ; un appareil « Kanban » ».
2. **Section 8 (Droits)**, après le paragraphe « Comptes et tablette » : « Les listes `todo` appliquent les mêmes droits. Une action lancée par une automatisation agit en système, avec les droits d'un parent. Une demande à Assist ne transmet pas son auteur : elle ne peut qu'ajouter une idée (repli, à confirmer : Q1 de l'analyse P2-a). Le Supervisor, et donc les modules complémentaires, ne fait que lire (repli, à confirmer : Q2). »
3. **Section 6 (Données)** :
   - ligne « archive » de Membre : préciser « refusé tant qu'il a des tickets ouverts ou une place dans une règle active (repli, à confirmer : Q3 de l'analyse P2-a) ; tant qu'il est archivé, son compte HA lié ne peut que lire, même administrateur, et on ne peut pas lui lier un nouveau compte (réactivez-le d'abord) » ;
   - ligne « suppression » de Groupe : ajouter « groupes par défaut : jamais archivés ; groupe libre : archivage refusé tant qu'un ticket ouvert ou une règle active l'utilise » ;
   - ligne « echeance » du Ticket : « date, heure facultative, à l'heure locale de HA ».
4. **Section 10 (Feuille de route)** : P2-a livré à la fusion de la PR (par l'orchestrateur).

**Dans `developpement/brief-commun.md` :**
5. Décisions du 27/11 : préciser la liste des capteurs (`sensor.kanban_<membre>_a_faire`, `_en_cours`, `_en_retard`, `_fait_semaine`).
6. « Membres » : ajouter « archivables (champ `archive`, P2-a) : un membre archivé disparaît des choix et n'a plus d'entités, son historique reste ; archivage refusé tant qu'il a des tickets ouverts (repli, à confirmer : Q3 de l'analyse P2-a) ».
7. « Droits » : ajouter les deux replis de Q1 et Q2 (Assist, Supervisor), et « une automatisation agit en système, avec les droits d'un parent ».

**Écarts internes au lot, déjà décidés ici :**
- E1 : `MOVE_TODO_ITEM` non déclaré (3.7).
- E2 : la liste montre les faits non archivés sans le filtre de durée du panneau, jusqu'à P2-b (3.1).
- E3 : le nom de l'appareil est « Kanban » (titre du panneau), et non « Kanban familial » comme dans le brief, pour des noms d'entités courts (« Kanban Maison »).

La maquette `Parametres.dc.html` montre `todo.kanban_<id>`, avec l'identifiant du projet. Le lot affiche l'`entity_id` réel, qui vient du slug du nom à la création (identique pour les projets par défaut). La maquette n'est pas modifiée (lecture seule) ; l'écart est à signaler.

---

## 15. Questions pour l'utilisateur

Les quatre replis ont été confirmés par l'utilisateur le 30/11/2026.

L'orchestrateur avance avec les replis indiqués. Aucune n'est bloquante.

- **Q1 : que peut faire Assist ?** Quand on parle à Assist, Home Assistant ne dit pas à l'intégration **qui** parle (téléphone d'un parent, tablette, satellite vocal). Faut-il traiter Assist comme un parent (tout permis : ajouter en À faire, cocher, retirer), ou rester prudent ?
  *Repli :* prudent. Assist peut seulement **ajouter une idée**, qu'un parent valide dans le panneau. Cocher ou retirer à la voix est refusé, avec un message. Le changement est réversible en une ligne si vous préférez « Assist = parent », en sachant qu'un compte invité ou la tablette, s'ils ont Assist, auraient alors les droits d'un parent à la voix.
- **Q2 : les modules complémentaires (Node-RED…) peuvent-ils écrire ?** Ils passent par le compte système du Supervisor, que la conception laisse en lecture seule. Faut-il les traiter comme une automatisation (droits d'un parent) ?
  *Repli :* lecture seule, comme le dit la conception. Les automatisations de Home Assistant, elles, agissent avec les droits d'un parent, comme toute intégration qui appelle une action sans utilisateur (ESPHome, par exemple : R10).
- **Q3 : archiver un membre qui a encore des tickets ouverts.** Faut-il, en plus du refus, un bouton « Le retirer de ses N tickets ouverts, puis l'archiver » (les tickets restent, sans lui ; un ticket qu'il avait pris revient au groupe) ?
  *Repli :* refus tant qu'il a des tickets ouverts ou une tâche récurrente active. Le panneau montre la liste des tickets à réassigner. Le bouton pourra venir plus tard sans migration.
- **Q4 : nom des listes pour la voix.** Les listes s'appellent « Kanban Maison », « Kanban École »… Pour dire « ajoute … à la liste Maison », il faut ajouter l'alias « Maison » dans les réglages d'Assist. Cela vous convient-il, ou préférez-vous que les listes s'appellent simplement « Maison » (au risque d'un doublon avec une autre liste du même nom) ?
  *Repli :* « Kanban Maison », sans alias écrit par l'intégration. Le guide (P4) expliquera comment ajouter l'alias.

---

## 16. Sources

**Documentation officielle de Home Assistant** (les pages de developers.home-assistant.io redirigent vers contributors.home-assistant.io)
- Entité To-do list (`todo_items` « in order », champs, fonctions, mise à jour « copie de l'élément », fuseau obligatoire d'un `datetime`) : https://contributors.home-assistant.io/core/entities/todo/ (redirigée depuis https://developers.home-assistant.io/docs/core/entity/todo)
- Entité Calendar (`event`, `async_get_events` à bornes exclusives, `date` pour une journée, même fuseau, `async_update_event_listeners`, calendrier en lecture seule) : https://contributors.home-assistant.io/core/entities/calendar/
- Nommage des entités (`has_entity_name` obligatoire, nom de l'appareil en tête, `translation_key` et `translation_placeholders`, `entity_id` bâti à la première inscription) : https://contributors.home-assistant.io/core/entities/naming/
- Vue d'ensemble des entités (registre, cycle de vie, attributs) : https://contributors.home-assistant.io/core/entities/
- Traductions des exceptions : https://developers.home-assistant.io/docs/core/integration-quality-scale/rules/exception-translations
- Erreurs des actions (`ServiceValidationError`) : https://developers.home-assistant.io/docs/core/integration-quality-scale/rules/action-exceptions

**Code de HA 2026.11.3, lu dans le paquet installé** (`developpement/.venv/Lib/site-packages/homeassistant/`)
- `components/todo/__init__.py` : `todo/item/move` appelle `async_move_todo_item` sans contexte et répond `not_supported` sans `MOVE_TODO_ITEM`
- `components/todo/services.py` : `_async_add_todo_item` (statut `NEEDS_ACTION`), `_async_update_todo_item` (fusion partielle, `item_not_found`), `_async_remove_todo_items`, `_async_remove_completed_items`, `due_datetime` converti par `dt_util.as_local`
- `components/todo/intent.py` : les trois intentions appellent les méthodes de l'entité directement, sans contexte
- `components/todo/llm.py` : outils LLM fondés sur ces intentions ; `get_items` par une action
- `components/todo/entity.py` et `const.py` : `TodoItem`, `TodoListEntity` (état, cache de `todo_items`), `TodoItemStatus`, `TodoListEntityFeature`
- `helpers/service.py` : `_with_context` pose `entity.async_set_context(context)` juste avant la méthode
- `helpers/entity.py` : `async_set_context`, `CONTEXT_RECENT_TIME_SECONDS = 5`, `suggested_object_id`, `name` en cache, `_cached_friendly_name`, `_unrecorded_attributes`, retrait de l'entité à la suppression de son entrée de registre
- `helpers/entity_platform.py` : `entity_id` posé avant l'ajout = suggestion (`internal_integration_suggested_object_id`), `_async_derive_object_ids`
- `helpers/entity_registry.py` : `_async_generate_entity_id` (suggestion non préfixée par l'appareil ; parts pièce et appareil sinon), `async_get_available_entity_id`, `async_get_entity_aliases`
- `helpers/device_registry.py` : `DeviceInfo`, `DeviceEntryType.SERVICE`, `CONFIGURATION_URL_SCHEMES` (`homeassistant`)
- `helpers/intent.py` : `IntentHandleError`, les `IntentError` remontent, les autres exceptions sont journalisées
- `components/calendar/entity.py` et `helper.py` : `CalendarEvent` (validation, journée d'un jour), état `on`/`off`, alarmes de `_async_write_ha_state`, `MIN_EVENT_DURATION = 0`, `get_datetime_local`
- `components/sensor/entity.py` : `SensorEntity`, `_attr_native_value`
- `components/homeassistant/exposed_entities.py` : `todo` dans `DEFAULT_EXPOSED_DOMAINS`
- `core_config.py` : `async_set_time_zone`

**Projet**
- `developpement/brief-P2-a.md` (avec le complément du 29/11/2026), `brief-commun.md`, analyses P1-b, P1-c et P1-d ; `conception/conception.html`, sections 5, 6, 8, 9 et 11 ; maquette `Parametres.dc.html` (entité `todo` par projet).
