# Analyse du lot P3-g : les coups de main à vérifier

Lot P3-g du Kanban familial, carte **d26** (un parent vérifie le coup de main d'un enfant avant que l'étoile arrive).
Analyse rédigée le 09/12/2026 sur la branche `p3g-coups-de-main-a-verifier`, tirée de `main` à jour (P1-a à P3-f fusionnés, intégration 1.3.0, stockage 1.10, API à 43 commandes, protocole 1).

**Version cible : 1.4.0.** C'est une fonction nouvelle avec une migration du stockage (1.10 → 1.11, voir 3.1), donc une *minor* selon la règle du projet (`CHANGELOG.md`, `brief-commun.md`). **HA de référence : 2026.11.3**, Python 3.14 ; Node 26 et npm 11 pour le panneau (Lit 3.3.3, Vite 8, Vitest et jsdom).

**Sources lues :**
- `CLAUDE.md`, `developpement/brief-commun.md`, `developpement/brief-P3-g.md` ;
- `conception/conception.html`, sections 10 et 11 (note « Décidé le 09/12/2026 (lot P3-g) ») ;
- **les maquettes du lot** (`conception/maquettes/project/`) : `ValidationEnfants.dc.html`, `ParametresValidation.dc.html`, `ValidationMobile.dc.html` ;
- les analyses `P3-b.md` (étoiles : journal, `etoile_due`, rapprochement, droits, notifications, capteur) et `P3-f.md` (forme du document, langues) ;
- l'intégration : `const.py`, `models.py`, `storage.py`, `etoiles.py`, `manager.py` (`_async_ecrire_ticket`, création, archivage, suppression, récurrence), `recurrence.py`, `droits.py`, `changements.py`, `websocket.py`, `services.py`, `notifications.py`, `evenements.py`, `diffusion.py`, `__init__.py`, `sensor.py`, `entites.py`, `projections.py`, `langues/contrat.py`, `langues/fr.py`, `translations/fr.json` ;
- le panneau : `kanban-familial-panel.ts`, `socle/kanban-socle.ts`, `composants/contexte.ts`, `kf-entete.ts`, `kf-a-valider.ts`, `kf-idees-a-valider.ts`, `kf-param-etoiles.ts`, `kf-param-notifications.ts`, `kf-carte-enfant.ts`, `kf-carte.ts`, `kf-felicitation.ts`, `etat/etoile.ts`, `api/client.ts`, `api/types.ts`, `textes/fr.ts`, `textes/en.ts` ;
- les tests `test_matrice_commandes.py` (43 commandes), `test_donnees_neutres.py`, la liste des tests ; `e2e/tests/parcours.spec.ts` ; le plan du guide utilisateur.

**Prénoms.** Le code et les tests gardent le jeu neutre (Parent A, Parent B, Enfant 1, Enfant 2) : `tests/test_donnees_neutres.py` refuse les prénoms d'exemple ailleurs que dans `frontend/demo/`, `e2e/`, `docs/guide/` et les captures. Les exemples d'écran de ce document reprennent la famille fictive des maquettes (Claire, Marc, Léa, Tom, Inès). Aucun vrai prénom de la famille n'apparaît ici.

---

## 1. Contexte

L'utilisateur a demandé le 09/12/2026 qu'un parent puisse vérifier un coup de main d'un enfant avant que l'étoile arrive. Aujourd'hui, l'étoile tombe dès que la carte passe dans Fait (`etoiles.rapprocher`, lot P3-b) : un enfant peut cocher sans avoir fait, ou avoir fait à moitié.

| Décision qui s'applique | Source |
|---|---|
| Un réglage **par enfant**, « Coups de main à vérifier », dans le bloc Étoiles des Paramètres ; désactivé par défaut ; parents seulement | brief P3-g (règles validées le 09/12/2026) ; maquette `ParametresValidation` |
| Un enfant soumis finit un coup de main : la carte va dans Fait, l'étoile reste **en attente** (grise, « Papa ou maman va vérifier ») ; elle ne compte ni dans le disponible, ni dans la semaine, ni dans le capteur | brief P3-g ; maquette `ValidationEnfants` |
| **Valider** : un gain du journal, horodaté à la validation, avec le parent pour auteur | brief P3-g |
| **Pas encore** : la carte revient dans À faire, sans étoile ; le mot facultatif du parent s'affiche sur la carte, avec son avatar, jusqu'au prochain passage en Fait ; refaire relance une vérification | brief P3-g ; maquettes `ValidationEnfants`, `ValidationMobile` |
| Le geste d'un parent vaut validation ; la tablette et le mode enfants comptent comme un enfant | brief P3-g |
| Plusieurs enfants : une seule vérification par ticket ; valider crédite chaque enfant à qui l'étoile est due ; refuser renvoie le ticket entier ; les enfants non soumis gagnent tout de suite | brief P3-g |
| Sortie de Fait par un autre chemin (déplacé, archivé, nature changée, enfant désassigné) : le ticket n'attend plus rien ; crédit par paire, retrait et plancher inchangés | brief P3-g ; analyse P3-b, 3.2 |
| Où valider : notification (Valider et Pas encore si c'est sûr, sinon un lien), liste « À vérifier » avec badge, marque sur la carte dans toutes les vues, fiche, action HA `verifier_coup_de_main` (`ticket_id`, `decision`, `mot`), un événement, un capteur si c'est simple | brief P3-g |
| La carte murale montre l'étoile en attente et le mot, sans valider | brief P3-g ; conception, section 11 |
| Décocher un enfant ne valide rien ; étoiles en pause : rien n'est dû, rien à vérifier ; les envies ne sont pas concernées | brief P3-g |
| Deux langues partout, glossaire FR → EN fixé dans l'analyse | brief P3-g ; analyse P3-f |
| Une mineure du Store n'ajoute que des champs facultatifs avec défaut ; étapes idempotentes ; jamais de valeur d'énumération nouvelle dans un champ qu'une version plus ancienne refuse | `storage.py` (contrat de P1-a) ; `models.MouvementEtoiles.from_dict` |
| Aucun `await` entre la lecture et l'unique `_publier` d'une écriture | brief commun (concurrence) ; `manager.py` |
| Version **1.4.0** ; l'orchestrateur ne fusionne pas ; la session de pilotage fusionne et publie, sur mandat | brief P3-g ; `CLAUDE.md` |

---

## 2. Périmètre

### Dans le lot

- Le réglage par enfant `coups_de_main_a_verifier` (membre), modifiable par `membre/modifier`, affiché dans Paramètres › Étoiles.
- L'état « à vérifier » d'un ticket (champ `verification`), son calcul à chaque écriture, la validation et le refus.
- La nouvelle commande `ticket/verifier` (44 commandes, protocole 1 inchangé), le drapeau `mode_enfants` de `ticket/deplacer`, le réglage `notifier_verification`.
- L'action `kanban_familial.verifier_coup_de_main`, l'événement `kanban_familial_ticket_review`, le capteur « Coups de main à vérifier » et l'attribut `en_attente` du capteur d'étoiles de chaque enfant.
- La notification « à vérifier » aux parents, avec le bouton Valider, le bouton Pas encore (lien) et l'effacement des notifications une fois la décision prise.
- Le panneau : liste « À vérifier » (bouton d'en-tête et bloc de la vue Personne et du téléphone), marque sur les cartes, boutons de la fiche, mode enfants (étoile en attente, badge « à refaire », « +N », félicitation), Paramètres.
- La carte murale : l'affichage seul (étoile en attente, mot, « +N »).
- Les textes FR et EN (panneau, serveur, `translations/`, `services.yaml`).
- La migration 1.10 → 1.11, la lecture d'un fichier 1.10, le retour arrière documenté.
- Les tests (Python, panneau, bout en bout), les captures, le CHANGELOG 1.4.0, les guides FR et EN, la version 1.4.0.

### Hors lot

| Sujet | Renvoyé à |
|---|---|
| Une vérification pour les tâches obligatoires (sans étoile) | aucun lot : hors besoin (la vérification porte sur l'étoile) |
| Une vérification des envies | aucun lot : le brief les exclut |
| Une note ou une photo jointe par l'enfant comme preuve | lot futur, si l'usage le demande |
| La validation depuis la carte murale | aucun lot : décision du brief (la tablette compte comme un enfant) |
| La langue de chaque parent pour les notifications | inchangé depuis P3-f (langue du système en mode « Comme Home Assistant ») |
| Une vue « historique des vérifications » | lot futur ; le journal des étoiles garde déjà les gains, avec leur auteur |

---

## 3. Choix argumentés

### 3.1 Où vit l'attente : un champ du ticket, pas un mouvement du journal

**Choix.** L'attente est un champ facultatif du ticket, `verification`, et non un nouveau type de mouvement.

Pourquoi :
- `MouvementEtoiles.from_dict` refuse un `type` ou une `cause` inconnus. Un mouvement « en attente » écrit en 1.4.0 rendrait le fichier illisible pour la 1.3.0 : le retour arrière casserait le chargement de l'intégration.
- `Ticket.from_dict` ignore les clés inconnues : un fichier 1.11 relu par la 1.3.0 se charge, il perd seulement les attentes.
- Les comptes (`etoiles.totaux`, `semaine`) restent calculés depuis le journal seul : une étoile en attente n'y est pas, donc elle ne compte ni dans le disponible ni dans la semaine, sans aucun filtre à ajouter.
- L'attente a la vie d'un état du ticket (elle naît au passage en Fait, meurt à la sortie) : c'est là que le rapprochement la voit déjà.

**Forme** (JSON stocké, `None` quand rien n'attend) :

```text
verification:
  {"etat": "a_verifier", "id": "<jeton hex 12>", "enfants": ["enfant_1", ...], "depuis": "<iso>"}
  {"etat": "refusee", "par": "<membre_id|null>", "le": "<iso>", "mot": "<texte|null>"}
```

- `id` : un jeton neuf à chaque attente. Le bouton de la notification le porte : un appui tardif sur une notification d'une attente déjà tranchée, puis relancée, ne valide pas la nouvelle.
- `enfants` : les enfants retenus, c'est-à-dire soumis et dont l'étoile est due au moment du passage en Fait. Un enfant non soumis du même ticket n'y est pas (il a déjà gagné).
- `par` : le membre du parent qui a dit « Pas encore » ; `null` pour un administrateur HA non lié, une automatisation ou Assist. Le panneau affiche alors un avatar neutre.
- `mot` : 200 caractères au plus, espaces retirés, vide ramené à `null`.

**Migration 1.10 → 1.11** (`storage._migrer_1_11`, idempotente) :
- `ticket.setdefault("verification", None)` ;
- `membre.setdefault("coups_de_main_a_verifier", False)` ;
- `reglages.setdefault("notifier_verification", True)`.

Aucune valeur d'énumération nouvelle dans un champ déjà connu, sauf `notifications_coupees`, que `_types_notification` lit déjà en ignorant les types inconnus.

**Lecture d'un fichier 1.10** : la migration pose les défauts ; aucun ticket n'attend, aucun enfant n'est soumis. **Retour en 1.3.0** : le fichier 1.11 se charge (clés ignorées) ; les étoiles en attente sont perdues (le ticket reste dans Fait, sans gain) ; « verification » disparaît de `notifications_coupees` à la prochaine écriture du membre. Un parent rattrape avec « Corriger le solde » (risque R2, documenté dans le CHANGELOG et le README de développement).

### 3.2 Le réglage : un champ du membre

`Membre.coups_de_main_a_verifier: bool = False`.
- Modifié par `membre/modifier` (droits : `verifier_administration`, parents seulement), comme `avatar_kawaii`.
- Refusé à vrai sur un membre de rôle parent (`Invalide`, « Seul un enfant peut avoir ses coups de main vérifiés. ») ; remis à faux, dans la même écriture, quand un enfant passe parent.
- Changer le réglage ne touche aucun ticket : décocher ne valide rien de ce qui attend (brief) ; cocher ne retient rien de ce qui est déjà dans Fait.

### 3.3 Qui compte comme un parent

**Règle unique, pour toutes les voies :** un passage en Fait est « un geste de parent » si `origine is None` (écriture interne, tests) ou si `origine.profil == "parent"` **et** `origine.mode_enfants` est faux. Tout le reste (enfant lié, tablette, lecteur, Assist) est « un geste d'enfant ».

- Parent lié, administrateur HA non lié, automatisation (contexte sans utilisateur, acteur système) : parent. L'étoile arrive tout de suite, et une attente existante est tranchée comme une validation.
- Enfant lié : enfant, quelle que soit la voie (panneau, `todo.update_item`, `move_ticket`).
- Tablette (écran partagé, `au_nom_de`) : enfant.
- **Mode enfants.** Le serveur ne le connaît pas : c'est un état du panneau, sans effet sur les droits (P3-b). Le panneau et la carte murale envoient donc `mode_enfants: true` dans `ticket/deplacer` quand le geste vient d'une vue enfants (couloirs, vue d'un enfant, carte murale). Le serveur le recopie dans `Origine.mode_enfants`. Ce drapeau ne peut **qu'ajouter** une vérification : un client qui l'omet se prive d'une protection qu'il était seul à pouvoir demander, il ne gagne aucun droit. C'est le point où le brief suppose une chose que le code n'a pas (voir 12, écart E1 et Q2).

### 3.4 Le calcul, dans la même écriture que le rapprochement

`etoiles.rapprocher` reçoit un prédicat `retenir(membre_id) -> bool` (vrai si le geste n'est pas d'un parent et si l'enfant est soumis). Quand l'étoile passe de non due à due, un enfant retenu ne reçoit pas de gain : il est ajouté à la liste des retenus que la fonction renvoie avec les mouvements. Le reste du rapprochement ne change pas (crédit par paire, retrait, plancher).

Une fonction pure `etoiles.suivre_verification(avant, apres, retenus, *, membres, reglages, maintenant, nouveau_jeton, geste_parent)` calcule le champ `verification` du ticket écrit :

| Situation | Résultat |
|---|---|
| Entrée en Fait, des enfants retenus | `a_verifier` neuf (jeton neuf, `depuis` = maintenant) ; un `refusee` précédent est effacé |
| Entrée en Fait, aucun retenu | `None` (un `refusee` est effacé) |
| Reste en Fait, `a_verifier` | liste filtrée par `etoile_possible` (= `etoile_due` sans la condition « étoiles actives ») : nature changée, enfant désassigné, enfant archivé ou passé parent le retirent ; liste vide : `None` |
| Reste en Fait, geste de parent qui ne touche que l'ordre ou le contenu | inchangé (seule `ticket/verifier` ou une sortie de Fait tranche) |
| Sortie de Fait (déplacé, archivé), `a_verifier` | `None` : rien n'attend plus, aucune étoile (elle n'avait pas été créditée) |
| Sortie de Fait, `refusee` | inchangé (le mot reste jusqu'au prochain passage en Fait) |
| Suppression du ticket | l'attente disparaît avec lui |

**Le parent repasse lui-même la carte dans Fait** après un refus : le geste vaut validation, l'étoile arrive tout de suite, le mot s'efface.

**Validation** (`decision = "valider"`) :
- exige `verification.etat == "a_verifier"`, sinon `ConflitEtat` (« Ce coup de main n'attend plus de vérification. ») ;
- étoiles en pause : refusée (`ConflitEtat`, `MSG_ETOILES_EN_PAUSE`), l'attente reste (Q4) ;
- crédite chaque enfant de la liste pour qui `etoile_due` est vrai et le crédit de la paire inférieur à 1 : un mouvement `GAIN`, cause `fait` (existante), `par` = membre du parent (ou `None`), `le` = maintenant ;
- réussit même si personne ne gagne (cas limite : crédit déjà posé par une correction) ;
- efface `verification`.

**Refus** (`decision = "pas_encore"`) :
- exige `a_verifier` (sinon `ConflitEtat`) ;
- la carte passe dans À faire, en fin de colonne ; `fait_le` est vidé ;
- `verification` devient `refusee` (`par`, `le`, `mot`) ;
- le rapprochement s'applique comme pour tout déplacement : un enfant **non soumis** du même ticket, déjà crédité, subit le retrait habituel (règle actuelle, que le brief ne change pas). Le formulaire de refus le dit en une ligne dans ce cas mixte ;
- récurrence : voir 3.6.

### 3.5 Archivage et faits visibles

- L'archivage quotidien (8 h) et l'action `archive_done` sautent les tickets `a_verifier` (`projections.tickets_a_archiver`). Sinon, un parent en vacances perdrait les étoiles de la semaine (Q5).
- L'archivage manuel d'un ticket par un parent (fiche, `ticket/archiver`) abandonne l'attente : c'est une sortie de Fait voulue, sans étoile (événement `etape: abandonnee`).
- Le panneau garde visibles dans Fait les tickets à vérifier au-delà de la fenêtre des « faits visibles ».

### 3.6 Récurrence

- La carte suivante naît au passage en Fait de l'enfant, comme aujourd'hui (`_generer_si_derniere`), sans attendre la validation : la série ne cale pas si personne ne vérifie.
- **Au refus**, si la carte refusée est la dernière de sa règle et que la règle attend sa carte suivante (`attendue_le` posée, mode « le jour même », le défaut depuis P3-d), on efface `attendue_le` dans la même publication. Il ne reste qu'une carte ouverte ; la série repart au prochain passage en Fait (`recurrence.date_suivante` part de `max(ancre, aujourd'hui - 1)` en dates fixes, de la date de fin en « après avoir été finie »).
- Si la carte suivante existe déjà (mode « dès que la précédente est faite », ou née à minuit avant le refus), les deux cartes restent ouvertes, comme la Q3 de P3-a. Une règle terminée (nombre de fois atteint) reste terminée.

C'est la Q6.

### 3.7 Le bouton Valider de la notification est sûr

- L'app Companion renvoie l'appui par l'événement `mobile_app_notification_action`, émis par le webhook `fire_event` de `mobile_app` avec `context=registration_context(config_entry.data)`, c'est-à-dire `Context(user_id=<l'utilisateur qui a enregistré l'app>)`. Le contexte est construit par HA, pas par le téléphone : une app d'enfant ne peut pas se faire passer pour un parent.
- L'écouteur résout l'acteur par `resoudre_acteur_action(manager, ecrans, event.context, user)` (une seule attente : `hass.auth.async_get_user`, avant toute lecture des données), puis applique **la même** vérification que la commande (`verifier_parent`). Un téléphone d'enfant ou de tablette est refusé et l'écouteur écrit un avertissement dans le journal.
- Le jeton de l'attente est dans l'identifiant d'action : un appui sur une vieille notification ne tranche pas une attente plus récente.
- `authenticationRequired: true` demande le déverrouillage du téléphone avant l'envoi (iOS, Android 12 et plus).
- Un contexte sans utilisateur vient d'une automatisation, qui a déjà les droits d'un parent par l'action (`acteur_systeme`) : aucun droit de plus. Le développeur vérifie, dans le code de HA 2026.11.3, que `fire_event` par WebSocket et `POST /api/events/<type>` exigent un administrateur (hypothèse H1, voir 11).

Repli si l'utilisateur ne veut pas de boutons : la notification ouvre la liste (Q3).

---

## 4. Détail par module

### 4.1 Modèle et stockage (`const.py`, `models.py`, `storage.py`)

| Élément | Changement |
|---|---|
| `const.STORAGE_MINOR_VERSION` | 10 → **11**, ligne d'historique « 1.11 (P3-g) : vérification des coups de main » |
| `const.REGLAGES_PAR_DEFAUT` | `notifier_verification: True` |
| `const.TypeNotification` | `VERIFICATION = "verification"` (en dernier) |
| `const` | `EtatVerification(StrEnum)` : `A_VERIFIER = "a_verifier"`, `REFUSEE = "refusee"` ; `DecisionVerification` : `VALIDER = "valider"`, `PAS_ENCORE = "pas_encore"` ; `MOT_MAX = 200` ; `SERVICE_VERIFIER = "verifier_coup_de_main"` ; `EVENEMENT_VERIFICATION = f"{DOMAIN}_ticket_review"` ; `CLE_CAPTEUR_A_VERIFIER = "a_verifier"` ; `PREFIXE_ACTION_NOTIF = "KANBAN_FAMILIAL_VALIDER_"` |
| `models.Verification` | dataclass gelée : `etat`, `id`, `enfants: tuple[str, ...]`, `depuis`, `par`, `le`, `mot` ; `from_dict` strict sur `etat` (champ nouveau, aucune version ancienne ne le lit) et tolérant sur les clés en trop ; `as_dict` |
| `models.Ticket` | `verification: Verification \| None = None` ; `valider()` : `a_verifier` exige `statut == fait`, non archivé, `enfants` non vide ; `refusee` exige `statut != fait` ; `mot` de 200 caractères au plus |
| `models.Membre` | `coups_de_main_a_verifier: bool = False` (lu par `_booleen`) ; `valider()` : vrai seulement pour un enfant |
| `models.Reglages` | `notifier_verification: bool = True` (`notifier(type_)` marche tel quel) |
| `storage._migrer_1_11` | les trois `setdefault` de 3.1, ajoutés à `MIGRATIONS` |
| `manager._CHAMPS_MEMBRE` | `coups_de_main_a_verifier` ; `_CHAMPS_TICKET` ne l'a **pas** pour `verification` (champ calculé, jamais écrit par un client) |

### 4.2 Calcul des étoiles (`etoiles.py`)

- `etoile_possible(ticket, membre)` : `etoile_due` sans la condition `reglages.etoiles_actives`.
- `rapprocher(..., retenir: Callable[[str], bool] = lambda _: False)` renvoie `Rapprochement(mouvements, retenus)`. Les appelants actuels passent le défaut et lisent `.mouvements` (aucun changement de comportement sans soumission).
- `suivre_verification(...)` : 3.4, pure, testée seule.
- `gains_de_validation(ticket, *, membres, reglages, credits, par, maintenant, nouvel_id)` : les gains de 3.4.
- `en_attente(tickets) -> dict[membre_id, int]` : nombre d'étoiles en attente par enfant (capteur, tests).

### 4.3 Gestionnaire (`manager.py`)

| Fonction | Changement |
|---|---|
| `_geste_parent(origine)` | nouveau : la règle de 3.3 |
| `_async_ecrire_ticket` | passe `retenir` à `rapprocher` ; calcule `verification` par `suivre_verification` ; publie dans la même `Publication` (aucun `await` ajouté) |
| `async_creer_ticket` | un ticket créé directement dans Fait suit la même règle (une automatisation : parent ; un enfant ne crée pas dans Fait) |
| `async_archiver_ticket`, `async_archiver_tickets`, `async_supprimer_ticket` | effacent `a_verifier` (événement `abandonnee`) ; `refusee` reste sur un ticket archivé, sans effet |
| `async_verifier_coup_de_main(ticket_id, *, decision, mot, version, jeton, origine)` | nouveau : 3.4 ; `version` (commande) ou `jeton` (notification) ; récurrence de 3.6 au refus ; un seul `_publier` |
| `async_modifier_membre` | refuse `coups_de_main_a_verifier=True` sur un parent ; le remet à faux au passage parent ; le rapprochement des tickets de l'enfant passé parent retire ce membre des attentes |
| Récurrence | `_effacer_attente_si_derniere(ticket)` au refus |
| `compte_etoiles` | inchangé (l'attente n'est pas un compte) |

### 4.4 Droits (`droits.py`)

- `_MESSAGES_PARENT["verifier"] = "Seul un parent peut vérifier un coup de main."`.
- `verifier_verification(acteur)` = `verifier_parent(acteur, "verifier")` ; refuse enfant lié, tablette (avec ou sans enfant), lecteur, membre archivé, Assist (inconnu).
- `Acteur.origine(contexte, *, mode_enfants=False)` pose `Origine.mode_enfants`.

### 4.5 Changements (`changements.py`)

`Origine.mode_enfants: bool = False`. Les tickets publiés portent `verification` (le panneau le lit dans l'instantané et les événements, sans nouvelle collection).

### 4.6 API WebSocket (`websocket.py`)

| Commande | Changement |
|---|---|
| `ticket/verifier` (**nouvelle**, 44ᵉ) | `ticket_id`, `version`, `decision` (`valider` \| `pas_encore`), `mot` (facultatif, 0 à 200 caractères, seulement avec `pas_encore`, sinon `invalid_format`) ; droits `verifier_verification` ; réponse `{ticket, gagnants: [membre_id]}` ; erreurs `unauthorized`, `not_found`, `conflict` (version, « n'attend plus », étoiles en pause) |
| `ticket/deplacer` | `mode_enfants` facultatif (booléen, défaut faux) |
| `membre/modifier` | `coups_de_main_a_verifier` dans `_CHAMPS_MEMBRE` et `_NOMS_CHAMPS_MEMBRE` |
| `reglages/modifier` | `notifier_verification` dans `_REGLAGES_BOOLEENS` |
| `membre/modifier` (`notifications_coupees`) | accepte `verification` (dérivé de `TypeNotification`, sans code) |

Le **protocole reste 1** : tout est additif ; un panneau 1.3.0 ignore `verification` et n'appelle pas la nouvelle commande. `test_matrice_commandes.py` passe à 44 et classe `ticket/verifier` dans `ECRITURES_PARENTS`.

### 4.7 Action, événement, capteur

**Action `kanban_familial.verifier_coup_de_main`** (`services.py`, `services.yaml`, `translations/*.json`) :
- champs `ticket_id` (requis), `decision` (requis, sélecteur `valider` / `pas_encore`, traduit), `mot` (facultatif, texte, 200 caractères) ;
- ordre des contrôles, comme `appliquer_modele` : `_contexte_action` (la seule attente), `refuser_ecran_hors_panneau`, `verifier_verification`, puis l'écriture ;
- réponse facultative `{gagnants: [...], statut: ...}` (`SupportsResponse.OPTIONAL`) ;
- erreurs : `ServiceValidationError` traduite (`non_autorise`, `invalide`, `element_introuvable`, `conflit`).

**Événement `kanban_familial_ticket_review`** (`evenements.py`) : `donnees_communes(ticket)` plus
- `etape` : `a_verifier`, `validee`, `refusee`, `abandonnee` ;
- `enfants` (retenus), `gagnants` (à la validation), `mot` (au refus), `acteur` (`acteur_en_dict`).

Le passage en Fait et le refus émettent aussi `ticket_moved`, comme tout déplacement.

**Capteurs** (`sensor.py`) :
- un capteur global, `unique_id` `<entry>_a_verifier`, `translation_key` `a_verifier`, nom « Coups de main à vérifier » / « Helping hands to check » ; état : nombre de tickets `a_verifier` non archivés ; attribut `titres` (les `TITRES_MAX` premiers) ; `state_class` `measurement` ; rattaché à l'appareil Kanban ;
- l'attribut `en_attente` sur `etoiles_semaine` de chaque enfant (nombre d'étoiles en attente) ; l'état ne change pas.

### 4.8 Notifications (`notifications.py`, `langues/`, `diffusion.py`)

**Candidats.** Au passage en Fait d'un ticket qui reçoit un `a_verifier` :
- type `VERIFICATION` (réglage `notifier_verification`, coupable par chaque parent) ;
- il **remplace** `FAIT_ENFANT` pour ce ticket ; un parent qui a coupé `VERIFICATION` mais garde `FAIT_ENFANT` reçoit le message « fini » (sans bouton), grâce au filtre `vus` par (parent, ticket) ;
- l'auteur du geste n'est pas exclu quand `origine.mode_enfants` est vrai (le parent qui a prêté son téléphone doit être prévenu).

**Contenu** :

| Élément | Valeur |
|---|---|
| Titre | « Kanban · À vérifier » / « Kanban · To check » |
| Message (un enfant) | « Inès a fini « Vider le lave-vaisselle » : à vérifier. » / « Inès finished “Empty the dishwasher”: to check. » |
| Message (cas mixte) | « Léa et Tom ont fini « … » : à vérifier pour Léa (+1 étoile pour Tom). » |
| `tag` | `kanban_familial_verification_<ticket_id>` |
| Lien (`url`, `clickAction`) | `/kanban-familial/a-verifier` |
| Bouton 1 | `action: "KANBAN_FAMILIAL_VALIDER_<ticket_id>_<jeton>"`, `title: "Valider"` / `"Approve"`, `authenticationRequired: true` |
| Bouton 2 | `action: "URI"`, `title: "Pas encore"` / `"Not yet"`, `uri: "/kanban-familial/a-verifier/<ticket_id>"` (ouvre le panneau, formulaire du refus ouvert) |

Les boutons et le lien ne partent que vers un service hérité `notify.mobile_app_*` ; une cible entité (`notify.send_message`) ne prend pas de `data` et reçoit le texte seul (comportement P2-b inchangé).

**Écouteur** (`diffusion.Diffusion.demarrer`) : `hass.bus.async_listen("mobile_app_notification_action", ...)`, filtré sur le préfixe ; décode le ticket et le jeton ; 3.7 ; appelle `async_verifier_coup_de_main(decision=valider, jeton=...)` ; les refus (`NonAutorise`, `ConflitEtat`, `ElementIntrouvable`) sont journalisés en avertissement, sans exception remontée. Désabonné dans `arreter`.

**Effacement.** Quand une attente se termine (validée, refusée, abandonnée), la diffusion envoie `message: "clear_notification"` avec le même `tag` à chaque service hérité des parents ; une cible entité ne peut pas être effacée (risque R5).

**Langues.** `TextesServeur` gagne `verification(noms, titre, retenus, gagnants)`, les titres `verification`, et les libellés `bouton_valider`, `bouton_pas_encore`, dans `langues/fr.py` et `langues/en.py` (même contrat, testé par `test_langues.py`).

### 4.9 Panneau

| Fichier | Changement |
|---|---|
| `api/types.ts` | `Verification`, `Ticket.verification?`, `Membre.coups_de_main_a_verifier?`, `Reglages.notifier_verification`, `TypeNotification` et `TYPES_NOTIFICATION` avec `verification` |
| `api/client.ts` | `verifier(t, decision, mot?)` ; `deplacer(..., { modeEnfants })` |
| `etat/verification.ts` (nouveau) | `aVerifier(tickets)` (tri par `depuis`), `enAttente(tickets, membreId)`, `estRefuse(t)`, `motDuParent(t, etat)` |
| `composants/kf-coups-a-verifier.ts` (nouveau) | écran « À vérifier » (`KfCoupsAVerifier`) et ligne (`KfLigneAVerifier`) : Valider ; Pas encore qui ouvre le formulaire « Un mot pour Inès (facultatif) », aide, Retour / « Renvoyer à faire » ; état vide et note ; toasts |
| `composants/kf-a-verifier.ts` (nouveau) | bloc de la vue Personne et du téléphone (comme `kf-a-valider.ts`) |
| `kf-entete.ts` | bouton « À vérifier (N) », pastille, comme « À valider » ; **masqué en mode enfants** |
| `kanban-familial-panel.ts` | routes `/a-verifier` et `/a-verifier/<id>` dans `_traiterLien` ; `.aVerifier` passé à l'en-tête (parents, hors mode enfants) |
| `socle/kanban-socle.ts` | `EcranEnfant` gagne `{type: "a-verifier", ticketId?}` (parents seulement) ; action `verifier` dans `_agir` ; `mode_enfants: true` sur les déplacements issus des vues enfants ; `_feliciter` : variante « Bravo ! Papa ou maman va vérifier » si le ticket revient `a_verifier` |
| `composants/contexte.ts` | `ActionPanneau` gagne `{type: "verifier", ticketId, decision, mot?}` |
| `kf-carte.ts` | marque « à vérifier » (étoile grise en pointillés et sablier) dans toutes les vues ; badge « à refaire » et mot sur une carte `refusee` |
| `kf-carte-enfant.ts`, `kf-vue-un-enfant.ts`, `kf-vue-enfants.ts` | étoile grise et « Papa ou maman va vérifier » ; badge « à refaire » avec le mot et l'avatar du parent ; « +N » à côté de la tirelire et du couloir |
| `kf-fiche.ts` | bandeau « À vérifier » avec Valider / Pas encore (parents, hors mode enfants) ; mot affiché sur un ticket refusé |
| `kf-param-etoiles.ts` | bloc « Coups de main à vérifier » : une case par enfant, avatar, effet, pastille « N en attente », message au décochage, encadré « En clair » |
| `kf-param-notifications.ts` | nouvelle case (dérivée de `TYPES_NOTIFICATION`) |
| `kf-felicitation.ts` | `Felicitation.attente: boolean` |
| `textes/fr.ts`, `textes/en.ts` | sections `verification` (liste, formulaire, toasts, fiche, marques), `enfants.verification`, `parametres.etoiles.verification`, `parametres.notifications.types.verification` |
| `carte/kf-carte-murale.ts` | `.aVerifier=${0}` (aucun bouton) ; affichage hérité des composants enfants |
| `demo/donnees-demo.ts` | un ticket `a_verifier`, un `refusee`, un enfant soumis (captures) |

### 4.10 Textes (glossaire FR → EN)

| Français (maquettes) | English |
|---|---|
| Coups de main à vérifier (réglage) | Helping hands to check |
| À vérifier (N) | To check (N) |
| Papa ou maman va vérifier | Mum or Dad will check |
| Valider | Approve |
| Pas encore | Not yet |
| à refaire | to redo |
| Un mot pour Inès (facultatif) | A note for Inès (optional) |
| Par ex. : il manque les verres | E.g.: the glasses are missing |
| La carte revient dans « À faire », sans étoile. Votre mot s'affiche dessus, avec votre avatar. | The card goes back to “To do”, without a star. Your note shows on it, with your avatar. |
| Renvoyer à faire | Send back to do |
| +1 étoile pour Inès · « titre » | +1 star for Inès · “title” |
| « titre » revient dans À faire pour Inès. | “title” is back in To do for Inès. |
| Rien à vérifier pour l'instant. | Nothing to check right now. |
| Une tâche que vous passez vous-même dans Fait donne l'étoile tout de suite. | A task you move to Done yourself gives the star straight away. |
| Des coups de main finis par Inès. Chaque étoile arrive quand vous validez. (relecture, tour 2 : la maquette dit « Son étoile arrive… », faux dès deux tâches) | Helping hands finished by Inès. Each star arrives when you approve. |
| Un parent vérifie d'abord / L'étoile arrive tout de suite | A parent checks first / The star arrives straight away |
| N en attente | N waiting |
| Un coup de main attend ma vérification | A helping hand is waiting for my check |
| Valider ou « Pas encore » depuis la notification. | Approve or “Not yet” from the notification. |
| Bravo ! Papa ou maman va vérifier | Well done! Mum or Dad will check |
| Inès a fini « … » : à vérifier. | Inès finished “…”: to check. |

Termes existants repris : Helping hand, Stars, To do, Done (glossaire P3-f). Le pronom anglais de la phrase « Son étoile… » ne se déduit pas du prénom, et un enfant peut avoir plusieurs coups de main à vérifier : la formulation retenue est « Chaque étoile arrive quand vous validez. » / « Each star arrives when you approve. » (relecture, tour 2).

---

## 5. Matrice des droits

| Voie \ acteur | Parent lié | Admin HA non lié | Enfant lié | Tablette (avec ou sans enfant) | Lecteur / membre archivé | Système (automatisation) | Assist (inconnu) |
|---|---|---|---|---|---|---|---|
| `ticket/verifier` | oui | oui | non (`unauthorized`) | non | non | sans objet (pas de WebSocket) | sans objet |
| Action `verifier_coup_de_main` | oui | oui | non | non (`refuser_ecran_hors_panneau`) | non | oui | non |
| Bouton Valider de la notification | oui (son téléphone) | oui | non (journalisé) | non | non | sans objet | sans objet |
| `membre/modifier` (réglage) | oui | oui | non | non | non | sans objet | sans objet |
| Passer en Fait (toute voie) | étoile tout de suite, tranche l'attente | idem | retenu si soumis | retenu si l'enfant choisi est soumis | refusé (droits actuels) | étoile tout de suite | refusé (Assist n'ajoute que des idées, `MSG_ASSIST`) |
| Parent en mode enfants | retenu (drapeau `mode_enfants`) ; liste, fiche et bouton masqués | idem | sans objet | sans objet | sans objet | sans objet | sans objet |

**Pourquoi on ne peut pas la contourner :**
- toutes les voies d'écriture (commande, action, écouteur) passent par `async_verifier_coup_de_main`, et chaque voie résout l'acteur côté serveur (compte de la connexion, contexte de l'action ou de l'événement) avant d'appeler `verifier_verification` ;
- le champ `verification` n'est jamais accepté d'un client (`_CHAMPS_TICKET` ne l'a pas, `ticket/modifier` le refuse comme clé inconnue) ;
- le drapeau `mode_enfants` ne peut qu'ajouter une vérification ;
- l'identité d'un appui de notification vient de l'enregistrement de l'app (`registration_context`), pas du téléphone ;
- le jeton empêche de trancher une attente plus récente avec une vieille notification.

**Limite connue** (R3) : en mode enfants, sur le téléphone d'un parent, la protection est celle de l'interface ; le serveur voit un parent. Sur ce téléphone, un seul toucher sur l'interrupteur fait sortir du mode enfants (l'appui maintenu de 2 s n'existe que sur la tablette, P3-b). Un enfant peut donc sortir du mode et valider : la vérification compte sur la vigilance du parent qui prête son téléphone (Q9). En mode enfants, toucher une carte ouvre l'aperçu, jamais la fiche d'édition (relecture, I1), et l'aperçu de la carte murale ne propose pas « Modifier dans le Kanban » (relecture, tour 2). Restent des sorties délibérées pour un parent : « + Nouveau ticket », les Paramètres et, sur la carte murale, « Ouvrir le Kanban » ; un ticket que ce compte crée directement dans Fait donne l'étoile tout de suite.

---

## 6. Critères d'acceptation

### Réglage et modèle

- **CA1.** Un parent coche ou décoche « Coups de main à vérifier » pour chaque enfant dans Paramètres › Étoiles ; le réglage est désactivé par défaut ; un enfant, la tablette et un lecteur sont refusés (`unauthorized`) ; le réglage est refusé à vrai sur un parent et remis à faux quand un enfant passe parent.
- **CA2.** Le stockage passe en 1.11 : un fichier 1.10 est migré (aucun ticket n'attend, aucun enfant n'est soumis, `notifier_verification` vaut vrai) ; la migration est idempotente ; un fichier 1.11 se relit à l'identique ; un ticket `verification` incohérent (`a_verifier` hors de Fait, `refusee` dans Fait, mot de plus de 200 caractères) est refusé par `Ticket.valider`.
- **CA3.** Un fichier 1.11 avec des tickets à vérifier se charge avec les modèles de la 1.3.0 (`from_dict` tolérant) : le retour arrière ne casse pas le chargement.

### Attente

- **CA4.** Un enfant soumis (compte lié, tablette, ou mode enfants) qui passe un coup de main dans Fait ne gagne pas d'étoile : le ticket porte `a_verifier` avec cet enfant ; le disponible, la semaine et `sensor.*_etoiles_semaine` ne changent pas ; l'attribut `en_attente` augmente de 1.
- **CA5.** Un enfant non soumis, ou un enfant soumis dont un parent passe le ticket dans Fait (hors mode enfants), ou une automatisation, gagne l'étoile tout de suite, comme en 1.3.0.
- **CA6.** Ticket à plusieurs enfants, certains soumis : les non soumis gagnent tout de suite ; une seule attente liste les soumis.
- **CA7.** Étoiles en pause, obligatoire, envie : aucun ticket n'attend.
- **CA8.** Une sortie de Fait (déplacement, archivage manuel, nature passée à obligatoire), un enfant désassigné, archivé ou passé parent retire l'attente (ou l'enfant de la liste) sans étoile ; décocher le réglage ne valide ni ne retire rien de ce qui attend.

### Décision

- **CA9.** Valider (panneau, fiche, action, notification) crédite chaque enfant de la liste encore dû, une fois par paire : un gain `fait`, horodaté à la validation, avec le parent pour auteur ; l'attente disparaît ; une seconde validation répond `conflict`.
- **CA10.** « Pas encore » renvoie la carte dans À faire (fin de colonne, `fait_le` vidé), sans étoile, avec le mot facultatif et l'auteur ; un enfant non soumis déjà crédité subit le retrait habituel ; repasser dans Fait par l'enfant relance une attente (nouveau jeton) et efface le mot ; un parent qui la repasse dans Fait donne l'étoile et efface le mot.
- **CA11.** Étoiles en pause pendant une attente : valider répond `conflict` (« Les étoiles sont en pause. ») et l'attente reste ; « Pas encore » reste possible.
- **CA12.** Récurrence en « le jour même » : un refus sur la dernière carte efface `attendue_le` ; il ne reste qu'une carte ouverte et la série repart au prochain passage en Fait ; si la carte suivante existe déjà, rien n'est supprimé.
- **CA13.** L'archivage quotidien et `archive_done` sautent les tickets à vérifier ; le panneau les garde visibles dans Fait au-delà des jours de faits visibles.

### Droits et voies

- **CA14.** La matrice de la section 5 est respectée sur chaque voie ; `test_matrice_commandes.py` compte 44 commandes et classe `ticket/verifier` parmi les écritures des parents.
- **CA15.** Le drapeau `mode_enfants` de `ticket/deplacer` est facultatif, ne change aucun droit, et retient l'étoile d'un enfant soumis même quand le compte est celui d'un parent.
- **CA16.** L'action `verifier_coup_de_main` valide ou refuse, avec un mot facultatif seulement pour `pas_encore` ; elle renvoie les gagnants si on le demande ; ses erreurs sont traduites ; elle est décrite dans `services.yaml` et les deux `translations`.
- **CA17.** L'événement `kanban_familial_ticket_review` est émis à chaque étape (`a_verifier`, `validee`, `refusee`, `abandonnee`) avec les enfants, les gagnants, le mot et l'acteur.
- **CA18.** Le capteur « Coups de main à vérifier » donne le nombre de tickets à vérifier et leurs titres ; il est traduit en français et en anglais.

### Notifications

- **CA19.** Chaque parent qui n'a pas coupé le type reçoit « Kanban · À vérifier » avec le message de 4.8, le lien vers la liste, le bouton Valider (avec `authenticationRequired`) et le bouton Pas encore (lien vers le formulaire) ; ce type remplace « Tâche finie » pour ce ticket ; un parent qui a coupé « à vérifier » mais pas « Tâche finie » reçoit le message « fini » ; le réglage `notifier_verification` coupe le type pour tous.
- **CA20.** Un appui sur Valider depuis le téléphone d'un parent valide ; depuis un téléphone d'enfant ou de tablette, ou avec un jeton périmé, rien ne change et un avertissement est journalisé.
- **CA21.** Une décision (ou un abandon) efface la notification « à vérifier » de ce ticket chez tous les parents (`clear_notification`, même `tag`).

### Panneau et carte murale

- **CA22.** Un parent voit le bouton « À vérifier (N) » (absent si N = 0 et en mode enfants), ouvre la liste (route `/kanban-familial/a-verifier`), valide ou dit « Pas encore » avec un mot ; il voit les toasts de la maquette, l'état vide et la note ; la route `/kanban-familial/a-verifier/<id>` ouvre le formulaire du refus de ce ticket.
- **CA23.** Les cartes à vérifier portent la marque (étoile grise en pointillés, sablier) dans toutes les vues ; la fiche propose Valider / Pas encore à un parent ; une carte refusée montre « à refaire », le mot et l'avatar du parent.
- **CA24.** En mode enfants et sur la carte murale : l'étoile en attente, « Papa ou maman va vérifier », le badge « à refaire » avec le mot et l'avatar, « +N » à côté de la tirelire et du couloir, la félicitation « Bravo ! Papa ou maman va vérifier » ; aucun bouton de validation.
- **CA25.** Paramètres › Étoiles montre une case par enfant avec son avatar, l'effet, la pastille « N en attente », le message au décochage d'un enfant qui a des tickets en attente et l'encadré « En clair » ; Paramètres › Notifications montre la case « Un coup de main attend ma vérification » et son aide.
- **CA26.** Tous les textes nouveaux existent en français et en anglais (panneau, serveur, `translations/`) ; le test des textes résiduels passe.

### Livraison

- **CA27.** Version 1.4.0 dans le manifeste, la vitrine `custom_components/kanban_familial/manifest.json` à la racine, `frontend/package.json` et son verrou ; CHANGELOG 1.4.0 daté (stockage 1.11, retour arrière) ; guides FR et EN à jour ; captures du lot dans `developpement/frontend/captures/P3-g/`.
- **CA28.** Le parcours de bout en bout (vraie HA) : un enfant soumis finit un coup de main sur la tablette, un parent le refuse avec un mot, l'enfant voit le mot, refait, le parent valide, l'étoile arrive une seule fois.

---

## 7. Plan technique (ordre de réalisation)

1. **Constantes et modèles** (`const.py`, `models.py`) : 4.1 ; tests de modèles d'abord.
2. **Migration** (`storage.py`) : `_migrer_1_11`, contrat de la docstring.
3. **Calcul pur** (`etoiles.py`) : `etoile_possible`, `rapprocher(retenir=...)`, `suivre_verification`, `gains_de_validation`, `en_attente`.
4. **Origine et droits** (`changements.py`, `droits.py`) : `Origine.mode_enfants`, `verifier_verification`.
5. **Gestionnaire** (`manager.py`) : `_geste_parent`, branchement dans `_async_ecrire_ticket` et la création, archivage et suppression, `async_verifier_coup_de_main`, récurrence au refus, `async_modifier_membre`.
6. **Archivage** (`projections.tickets_a_archiver`).
7. **API WebSocket** (`websocket.py`) : `ticket/verifier`, `mode_enfants`, champs du membre et des réglages ; docstring du module (P3-g, 44 commandes).
8. **Action** (`services.py`, `services.yaml`, `translations/fr.json`, `translations/en.json`, `icons.json` si l'intégration en a un pour ses actions).
9. **Événement** (`evenements.py`) et **capteurs** (`sensor.py`, `translations`).
10. **Notifications** (`notifications.py`, `langues/contrat.py`, `langues/fr.py`, `langues/en.py`) puis **écouteur et effacement** (`diffusion.py`).
11. **Panneau** : types et client, `etat/verification.ts`, textes FR/EN, carte et fiche, liste et routes, mode enfants et félicitation, Paramètres, démo.
12. **Carte murale** : vérifier l'affichage hérité, sans bouton.
13. **Bout en bout**, **captures**, **documentation**, **version**.

**Esquisse de la règle du geste** (pour fixer l'intention, pas le code final) :

```python
def _geste_parent(origine: Origine | None) -> bool:
    return origine is None or (
        origine.profil == Profil.PARENT and not origine.mode_enfants
    )
```

**Points d'attention :**
- Aucun `await` nouveau dans `_async_ecrire_ticket` ni dans `async_verifier_coup_de_main` ; l'écouteur fait sa seule attente (`async_get_user`) avant d'appeler le gestionnaire.
- La validation et le refus produisent **une** `Publication` (ticket, étoiles, récurrence si besoin).
- `verification.enfants` garde l'ordre des assignés (affichage stable).
- Le jeton se tire avec le même générateur d'identifiants que les mouvements (`nouvel_id`), injectable pour les tests.
- Le panneau ne décompte jamais les étoiles en attente dans la tirelire : il les affiche à côté (« +N »).

---

## 8. Tests attendus

### 8.1 Python (`developpement/tests/`)

| Fichier | Tests | CA |
|---|---|---|
| `test_models_p3g.py` (nouveau) | `Verification` aller-retour ; `Ticket.valider` (a_verifier hors Fait, refusee dans Fait, mot trop long, liste vide) ; `Membre` soumis refusé pour un parent ; lecture tolérante | CA2, CA3 |
| `test_storage_p3g.py` (nouveau, comme `test_storage_p3f.py`) | migration 1.10 → 1.11, idempotence, relecture d'un fichier 1.11, fichier 1.11 lu par les `from_dict` sans les champs (simulation du retour arrière) | CA2, CA3 |
| `test_verification_calcul.py` (nouveau) | `rapprocher` avec `retenir` ; `suivre_verification` (chaque ligne du tableau 3.4) ; `gains_de_validation` (crédit déjà posé, enfant désassigné) ; `en_attente` | CA4 à CA8 |
| `test_verification_manager.py` (nouveau) | parcours complet : enfant soumis → attente ; parent → étoile ; mixte ; refus avec mot puis refaire ; parent qui repasse en Fait ; étoiles en pause (attente gelée, valider refusé, refus permis) ; sortie de Fait ; archivage manuel ; décocher le réglage ; enfant passé parent | CA4 à CA11 |
| `test_verification_recurrence.py` (nouveau) | refus sur la dernière carte en « le jour même » : `attendue_le` effacée, une seule carte ouverte, série reprise ; mode « dès que faite » : deux cartes ; règle terminée | CA12 |
| `test_archivage.py` (compléter) | travail de 8 h et `archive_done` sautent `a_verifier` | CA13 |
| `test_verification_droits.py` (nouveau) | matrice de la section 5 par la commande, l'action et l'écouteur ; `mode_enfants` d'un parent retient ; drapeau sur un compte d'enfant sans effet de plus | CA14, CA15, CA20 |
| `test_matrice_commandes.py` (modifier) | 44 commandes ; `ticket/verifier` dans `ECRITURES_PARENTS` | CA14 |
| `test_verification_websocket.py` (nouveau) | schéma (`mot` refusé avec `valider`, 201 caractères), réponse avec gagnants, `conflict` (version, plus en attente), événements diffusés aux abonnés, `membre/modifier` et `reglages/modifier` | CA1, CA9, CA10 |
| `test_services_verification.py` (nouveau, comme `test_services_modele.py`) | `verifier_coup_de_main` : valider, refuser avec mot, réponse, erreurs traduites, tablette refusée, Assist refusé, automatisation permise | CA16 |
| `test_evenements.py` (compléter) | les quatre étapes et leurs données | CA17 |
| `test_capteurs_etoiles.py`, `test_capteurs.py` (compléter) | capteur `a_verifier` (état, titres, traduction) ; attribut `en_attente` ; l'état d'`etoiles_semaine` ne bouge pas avant validation | CA4, CA18 |
| `test_notifications_p3g.py` (nouveau) | type `verification` ; remplacement de « Tâche finie » ; repli par parent ; données (tag, lien, deux boutons, `authenticationRequired`) ; cible entité sans `data` ; message mixte ; parent prêteur en mode enfants prévenu ; `clear_notification` après décision ; FR et EN | CA19, CA21, CA26 |
| `test_notifications_action.py` (nouveau) | écouteur : téléphone d'un parent valide ; d'un enfant, de la tablette, d'un utilisateur supprimé : rien ; jeton périmé : rien ; préfixe étranger ignoré ; désabonnement au déchargement | CA20 |
| `test_langues.py`, `test_traductions.py` (compléter) | contrat des deux langues ; clés `services`, `selector`, `entity.sensor` en FR et EN | CA26 |
| `test_paquet.py`, `test_init.py`, `test_entites_dynamiques.py` (modifier) | version 1.4.0, section 1.4.0 datée du CHANGELOG (stockage 1.11, retour arrière) | CA27 |

Les tests utilisent le jeu neutre (Parent A, Enfant 1…) et la fixture `langue_fr` quand ils citent un texte français.

### 8.2 Panneau (`developpement/frontend/test/`, Vitest)

| Fichier | Tests | CA |
|---|---|---|
| `verification-etat.test.ts` (nouveau) | `aVerifier`, `enAttente`, `estRefuse` | CA22, CA24 |
| `coups-a-verifier.test.ts` (nouveau) | liste : lignes, Valider (appel `ticket/verifier`, toast), Pas encore (formulaire, mot facultatif, aide, Retour, « Renvoyer à faire »), ligne du cas mixte, état vide et note, route avec identifiant | CA22 |
| `mode-enfants-panneau.test.ts`, `panneau.test.ts` (compléter) | bouton « À vérifier (N) » : parent seulement, masqué à 0 et en mode enfants ; routes `/a-verifier` et `/a-verifier/<id>` (comme `lien-ticket.test.ts`) | CA22 |
| `carte-verification.test.ts` (nouveau) | marque dans les trois vues ; fiche (boutons pour un parent, pas pour un enfant) ; carte refusée | CA23 |
| `vue-enfants.test.ts`, `vue-un-enfant.test.ts` (compléter) | étoile grise, « Papa ou maman va vérifier », badge « à refaire », « +N », félicitation d'attente ; `mode_enfants: true` envoyé | CA15, CA24 |
| `carte-murale.test.ts` (compléter) | affichage sans bouton de validation ; `mode_enfants: true` envoyé | CA24 |
| `parametres-etoiles.test.ts` (compléter) | cases par enfant, pastille, message au décochage, encadré | CA25 |
| `parametres-notifications.test.ts` (compléter) | la case « verification » | CA25 |
| `felicitation.test.ts` (compléter) | variante « Bravo ! Papa ou maman va vérifier » | CA24 |
| `dictionnaires.test.ts` (compléter si besoin) | mêmes clés en FR et EN | CA26 |
| `client.test.ts` (compléter) | `verifier`, `deplacer` avec `mode_enfants` | CA15 |
| `textes-residuels.test.ts` | aucun texte en dur ; parité FR/EN des nouvelles clés | CA26 |

### 8.3 Bout en bout (`developpement/e2e/tests/`, Playwright, vraie HA)

- `verification.spec.ts` (nouveau) : un parent coche l'enfant dans Paramètres ; la tablette, au nom de cet enfant, passe un coup de main dans Fait ; l'étoile est en attente sur la tablette ; le parent voit « À vérifier (1) », dit « Pas encore » avec un mot ; la tablette montre « à refaire » et le mot ; l'enfant refait ; le parent valide ; la tirelire gagne une seule étoile ; un appel `ticket/verifier` depuis la tablette est refusé par le serveur (CA28, CA14).
- `langue.spec.ts` (compléter) : la liste « À vérifier » en anglais (CA26).

---

## 9. Captures

Dans `developpement/frontend/captures/P3-g/`, depuis la démo (msedge sans tête, comme P3-f) et depuis le bout en bout (`playwright screenshot`), en français et en anglais :

- `liste-a-verifier.png` / `-en.png` (téléphone, maquette `ValidationMobile`) ;
- `formulaire-pas-encore.png` / `-en.png` ;
- `liste-vide.png` ;
- `enfants-attente.png` / `-en.png` (étoile grise, « +N », félicitation ; maquette `ValidationEnfants`) ;
- `enfants-a-refaire.png` (badge, mot, avatar) ;
- `carte-murale-attente.png` ;
- `parametres-verification.png` / `-en.png` (maquette `ParametresValidation`) ;
- `fiche-a-verifier.png`.

Les captures peuvent montrer les prénoms fictifs des maquettes.

---

## 10. Documentation et version

- **`CHANGELOG.md`** : section 1.4.0, datée du jour de la PR : la fonction, le réglage par enfant, la notification à boutons, l'action, l'événement, le capteur, le stockage 1.11, le retour arrière (attentes perdues, corriger le solde).
- **Guides** (`docs/guide/guide-utilisateur.md` et la version anglaise) : nouvelle sous-section « 5.7 Les coups de main à vérifier » ; compléments en 8.1 (capteur), 8.2 (action), 8.3 (événement), 8.4 (notification et ses boutons), 9.1 (qui peut quoi). Captures du lot.
- **`developpement/README.md`** : ligne de version 1.4.0, bloc du lot P3-g (stockage 1.11, 44 commandes, protocole 1), retour arrière.
- **`developpement/frontend/README.md`** : version 1.4.0.
- **Version 1.4.0** : `developpement/custom_components/kanban_familial/manifest.json`, la vitrine `custom_components/kanban_familial/manifest.json` à la racine, `developpement/frontend/package.json` et `package-lock.json` (les deux champs `version`), les tests qui la citent (`test_init.py`, `test_entites_dynamiques.py`, `test_paquet.py`).

---

## 11. Risques

| # | Risque | Parade retenue |
|---|---|---|
| R1 | Le serveur ne connaît pas le mode enfants | drapeau `mode_enfants` qui ne peut qu'ajouter une vérification (3.3) ; Q2 |
| R2 | Retour en 1.3.0 : les attentes sont perdues | documenté ; un parent corrige le solde |
| R3 | Mode enfants sur le téléphone d'un parent : un enfant pourrait sortir du mode et valider | sur ce téléphone, un toucher fait sortir du mode enfants (l'appui maintenu n'existe que sur la tablette) : la vérification compte sur la vigilance du parent qui prête son téléphone ; en mode enfants, liste et bouton masqués, une carte ouvre l'aperçu, jamais la fiche, et la carte murale n'offre pas « Modifier dans le Kanban » ; sorties délibérées restantes : « + Nouveau ticket », Paramètres, « Ouvrir le Kanban » (un ticket créé directement dans Fait donne l'étoile) ; documenté (guides, section 5.7) ; Q9 |
| R4 | Bouton Valider appuyé par un enfant sur le téléphone déverrouillé d'un parent | `authenticationRequired` ; jeton ; repli possible sans boutons (Q3) |
| R5 | Une cible entité `notify.*` ne reçoit ni boutons ni effacement | comportement P2-b inchangé : texte seul, la liste fait foi |
| R6 | Une notification Android sur 3 boutons maximum | deux boutons seulement |
| R7 | Un ticket à vérifier vieillit dans Fait (parent absent) | l'archivage le saute ; le badge et le capteur le rappellent |
| R8 | Refus sur une série récurrente : deux cartes ouvertes | 3.6 ; Q6 |
| R9 | Refus d'un ticket mixte : l'enfant non soumis perd son étoile | règle actuelle du retrait ; une ligne du formulaire le dit ; Q7 |
| H1 | Hypothèse : `fire_event` (WebSocket et REST) exige un administrateur | à vérifier par le développeur dans le code de HA 2026.11.3 ; sinon, refuser un événement sans utilisateur dans l'écouteur. **Vérifiée (développeur, 09/12/2026)** : `handle_fire_event` (WebSocket) et `APIEventView.post` (REST) portent `require_admin` ; le webhook `fire_event` de `mobile_app` émet avec `registration_context`, donc l'utilisateur qui a enregistré l'app. Aucun repli nécessaire : un téléphone d'enfant émet sous son propre compte et l'écouteur le refuse. |

---

## 12. Écarts entre le brief et le code

- **E1. Le mode enfants est invisible au serveur.** Le brief dit « le mode enfants compte comme un enfant », mais le mode enfants n'est qu'un état du panneau (P3-b) : le serveur voit un parent. Il faut le drapeau `mode_enfants` (3.3).
- **E2. Texte de l'attente.** `brief-commun.md` (ligne 103) et la conception (section 11) disent « Un parent va vérifier » ; le brief P3-g et la maquette disent « Papa ou maman va vérifier ». L'analyse retient la maquette ; la conception et le brief commun sont à aligner.
- **E3. L'archivage automatique.** Le brief ne le cite pas, mais il archiverait les tickets à vérifier au bout de N jours, ce qui abandonnerait les attentes (3.5).
- **E4. Les récurrentes refusées.** Le brief ne dit rien du refus d'une carte récurrente, alors que la carte suivante est déjà née ou attendue (3.6).
- **E5. Le cas mixte au refus.** « Refuser renvoie le ticket entier » et « les règles actuelles ne changent pas » ensemble font perdre l'étoile à l'enfant non soumis (R9).

---

## 13. Mises à jour de la conception et du brief commun

- Conception, section 11 : remplacer « Un parent va vérifier » par « Papa ou maman va vérifier » ; ajouter les replis Q1 à Q9 du lot ; section 10 : « livré » à la fusion.
- `brief-commun.md` : la ligne P3-g (texte de l'attente, stockage 1.11, 44 commandes, drapeau `mode_enfants`, champ `verification`).

---

## 14. Choix à confirmer par l'utilisateur

Chaque choix a un repli, appliqué en attendant.

- **Q1 · Où vit l'attente.** *Repli :* un champ du ticket (3.1), pour que le retour en 1.3.0 ne casse rien. L'autre choix : un mouvement « en attente » dans le journal, plus lisible dans l'historique, mais un retour arrière rendrait le fichier illisible.
- **Q2 · Comment on sait qu'un geste vient d'un parent.** *Repli :* le profil du compte, sauf si le panneau signale le mode enfants (drapeau `mode_enfants`) ; la carte murale le signale toujours. L'autre choix : ignorer le mode enfants (un enfant sur le téléphone d'un parent gagnerait tout de suite).
- **Q3 · Les boutons de la notification.** *Repli :* Valider agit directement (avec déverrouillage), Pas encore ouvre le formulaire. L'autre choix : aucun bouton, la notification ouvre la liste.
- **Q4 · Étoiles mises en pause pendant une attente.** *Repli :* l'attente reste ; valider est refusé tant que la pause dure ; « Pas encore » reste possible. L'autre choix : la pause abandonne les attentes.
- **Q5 · L'archivage automatique.** *Repli :* il saute les tickets à vérifier, qui restent visibles dans Fait. L'autre choix : les archiver quand même, sans étoile.
- **Q6 · Le refus d'une tâche récurrente.** *Repli :* la carte suivante, déjà née, reste ; si elle n'est qu'attendue, elle ne naît pas, et la série repart quand la carte refusée repasse dans Fait. L'autre choix : laisser la série suivre son cours, avec deux cartes ouvertes.
- **Q7 · Le refus d'un ticket mixte** (un enfant soumis, un non soumis). *Repli :* la carte revient entière dans À faire et l'enfant non soumis perd l'étoile gagnée (règle actuelle), ce que le formulaire dit. L'autre choix : garder son étoile à l'enfant non soumis.
- **Q8 · Le glossaire anglais** (4.10) : « To check », « Approve », « Not yet », « Mum or Dad will check », « to redo », « Send back to do ». *Repli :* ces termes.
- **Q9 · Sortir du mode enfants sur le téléphone d'un parent** (R3, ajoutée à la relecture). Aujourd'hui, un seul toucher sur l'interrupteur en fait sortir ; l'appui maintenu de 2 s n'existe que sur la tablette. Un enfant à qui l'on prête le téléphone peut donc sortir du mode et valider lui-même. *Repli :* le comportement actuel ; la vérification compte sur la vigilance du parent qui prête son téléphone, ce que les guides disent. Le mode enfants laisse aussi à un parent des sorties délibérées : « + Nouveau ticket », les Paramètres et, sur la carte murale, « Ouvrir le Kanban » ; un ticket que ce compte crée directement dans Fait donne l'étoile tout de suite. L'autre choix : exiger l'appui maintenu sur le téléphone d'un parent dès qu'un enfant est coché.

---

## 15. Sources

**Documentation officielle de Home Assistant** (les pages de developers.home-assistant.io redirigent vers contributors.home-assistant.io)
- Capteurs, `state_class` `measurement` : https://contributors.home-assistant.io/core/entities/sensor/ (redirigée depuis https://developers.home-assistant.io/docs/core/entity/sensor/)
- Actions d'une intégration (`services.yaml`, sélecteurs, traductions, `SupportsResponse`) : https://contributors.home-assistant.io/core/integrations/actions/ (redirigée depuis https://developers.home-assistant.io/docs/dev_101_services)
- Événements d'une intégration (nommage préfixé par le domaine) : https://contributors.home-assistant.io/core/integrations/events/ (redirigée depuis https://developers.home-assistant.io/docs/integration_events)
- Traductions (`entity.sensor.<clé>.name`, `state_attributes`, `selector`, `exceptions`) : https://contributors.home-assistant.io/core/integrations/translations/
- Déjà vérifié dans les lots précédents et repris tel quel : Store et migrations (P1-a, `helpers/storage.py`), entités dynamiques (P2-a), notifications `notify.mobile_app_*` et cibles entités (P2-b), règles `action-setup` et `action-exceptions` (P2-b).

**Documentation de l'app Companion**
- Notifications actionnables (`actions`, `action`, `title`, `uri` avec `action: "URI"` sur Android, `authenticationRequired`, 3 boutons au plus sur Android, événement `mobile_app_notification_action`) : https://companion.home-assistant.io/docs/notifications/actionable-notifications/
- Notifications de base (`tag`, `url`, `clickAction`, liens relatifs, `clear_notification`) : https://companion.home-assistant.io/docs/notifications/notifications-basic/

**Code de Home Assistant**
- `homeassistant/components/mobile_app/webhook.py` (`webhook_fire_event` : `context=registration_context(config_entry.data)`) et `helpers.py` (`registration_context` : `Context(user_id=registration[CONF_USER_ID])`) : https://github.com/home-assistant/core/tree/dev/homeassistant/components/mobile_app

**Projet**
- `developpement/brief-P3-g.md`, `brief-commun.md` ; analyses P3-b (3.1 à 3.7), P3-d (récurrence « le jour même »), P3-f (langues) ; `conception/conception.html`, sections 10 et 11 ; maquettes `ValidationEnfants`, `ParametresValidation`, `ValidationMobile`.
