# Brief de l'orchestrateur : lot P3-f, l'interface en anglais

Lis d'abord `developpement/brief-commun.md`.

- **Carte du suivi :** d25 (interface en anglais, choix de la langue).
- **Dépend de :** P3-e fusionné dans `main` (c'est le cas : version 1.2.0).
- **Branche suggérée :** `p3f-langue-anglaise`.
- **Version :** l'intégration passe en **1.3.0** (manifeste, vitrine, `frontend/package.json`, `CHANGELOG.md` daté). C'est une fonction nouvelle, donc une *minor* ; ajoute une migration du stockage si le réglage l'exige.

## Le besoin

Demandé par l'utilisateur le 09/12/2026 :

> On va ajouter la possibilité de changer de langue, pour passer le Kanban en anglais.

Aujourd'hui, le panneau, la carte murale et les notifications sont toujours en français. Seuls l'assistant d'installation, les options, les entités, les actions et les erreurs des actions (fichiers `translations/`) existent déjà en anglais. Le contenu créé à l'installation (projets et groupes par défaut) suit déjà la langue de HA (`config_flow.py`).

## Les règles (validées par l'utilisateur le 09/12/2026)

- **Un réglage de famille, `langue`**, dans Paramètres › Options, avec trois valeurs :
  - **`auto`, la valeur par défaut** (« Comme Home Assistant ») : chaque écran suit la langue du profil HA du compte connecté (`hass.language`). Le français si elle commence par `fr`, l'anglais sinon. La tablette suit donc le profil de son compte ;
  - `fr` (« Français ») et `en` (« English ») : toute la famille, quel que soit le profil.
- Le réglage vaut pour **le panneau, la carte murale (et son éditeur) et les notifications**. Seuls les parents le modifient, comme les autres réglages. Un changement s'applique tout de suite à tous les écrans abonnés.
- **Les notifications** sont rédigées côté serveur. En `auto`, elles suivent la langue du système HA (`hass.config.language`), parce que le serveur ne connaît pas la langue du profil de chaque parent. En `fr` ou `en`, elles suivent le réglage.
- **Les données de la famille ne se traduisent pas** : les noms des projets, des groupes, des tickets et des modèles restent tels qu'ils ont été saisis. Seul ce que l'intégration écrit elle-même change de langue.
- Les noms des langues s'écrivent dans leur propre langue (« Français », « English »), avec l'attribut `lang` qui va avec.
- Les **dates, heures et nombres** suivent la langue choisie (par exemple `Intl` avec `fr-FR` ou `en-GB`). En anglais, l'élision « de / d' » disparaît au profit du possessif (« Inès's stars »).
- Une seule langue de plus pour l'instant, l'anglais. Mais le code doit permettre d'en ajouter une troisième par un seul fichier de textes et une entrée dans le choix : pas de `if (fr) … else …` dispersés dans les composants.

## Les maquettes

Le canevas (https://claude.ai/artifact/XfVZhizyq7qkLKedVaA5FJ) a une rangée « In English », source dans `conception/maquettes/project/` :

- `VueGlobaleEN.dc.html`, `FicheTicketEN.dc.html`, `ParametresEN.dc.html`, `VueEnfantsEN.dc.html` et `MobileEN.dc.html` donnent la traduction de référence des écrans clés ;
- `Parametres.dc.html` (français) et `ParametresEN.dc.html` montrent le nouveau choix « Langue » en tête de la section Options : un groupe de trois boutons, avec une aide qui change selon le choix.

Les autres écrans se traduisent avec le même glossaire.

## Le glossaire (à respecter partout : panneau, carte, notifications, guides)

| Français | English |
|---|---|
| Kanban familial | Family Kanban |
| Idées · À faire · En cours · En attente (onglet court « Attente ») · Fait | Ideas · To do · In progress · Waiting · Done |
| ticket | task (« Nouveau ticket » → "New task") |
| Vues · Globale · Par projet · Par personne · Mes tâches | Views · All · By project · By person · My tasks |
| Filtres · Regrouper · Rechercher un ticket | Filters · Group by · Search tasks |
| Projets · Personnes · Tout le monde | Projects · People · Everyone |
| Parents · Enfants (groupes) ; Parent · Enfant (rôles) | Parents · Kids ; Parent · Child |
| Mode enfants · Qui es-tu ? · C'est moi ! · Pas moi | Kids mode · Who are you? · It's me! · Not me |
| Je m'en occupe · Je m'y mets · J'ai fini · Bravo ! | I'll do it · Start · I'm done · Well done! |
| Colonnes du mode enfants : Mes idées · À faire · Je m'y mets · En attente · Bravo, fini ! | My ideas · To do · Doing it · Paused · All done! |
| à valider · Boîte à idées · J'ai une idée | to approve · Idea box · I have an idea |
| Nature (champ de la fiche) · Coup de main · Obligatoire | Type · Helping hand · Mandatory |
| Picto | Icon |
| Étoiles · Mes étoiles · Envie · Tirelires | Stars · My stars · Wish · Piggy banks |
| Échéance · en retard · aujourd'hui · demain | Due · late · today · tomorrow |
| Répéter · Tâches récurrentes · À dates fixes · Après avoir été finie | Repeat · Recurring tasks · On fixed dates · After it's done |
| À tour de rôle · Tous ensemble · Le premier qui la prend | Take turns · All together · First to take it |
| Le jour prévu, pas avant · Dès que la précédente est faite | On the day, not before · As soon as the previous one is done |
| Modèles de tâches · Modèles | Task templates · Templates |
| Paramètres · Membres · Groupes · Écrans partagés · Notifications aux parents | Settings · Members · Groups · Shared screens · Parent notifications |
| Limite d'en-cours | Work-in-progress limit |
| Langue · Comme Home Assistant | Language · Same as Home Assistant |

Les libellés déjà traduits dans `translations/en.json` (entités, actions, options) font foi s'ils diffèrent : signale l'écart dans la PR plutôt que de les changer sans raison.

## Ce qu'il faut traduire

- **Le panneau et la carte murale :** `frontend/src/textes.ts`, plus les textes restés dans les composants, l'état (`etat/temps.ts`, dates relatives), les erreurs (`api/erreurs.ts`) et les données (`donnees/` : noms des avatars, envies et idées proposées, **mots-clés de recherche des pictos et des icônes**, pour qu'on trouve « dishes » en anglais).
- **L'éditeur de la carte** (`kf-editeur-carte.ts`).
- **Les notifications** (`notifications.py`) et tout autre texte que le serveur envoie tel quel à l'écran ou au téléphone.
- **`translations/fr.json` et `en.json`** : le nouveau réglage, s'il paraît dans les options ou les entités.
- Le texte « Les messages sont en français, quelle que soit la langue de HA » (`notifications.py`, guides) devient faux : corrige-le partout.

## Stockage et API

- Le réglage `langue` (`auto`, `fr`, `en`) rejoint les réglages de la famille (`REGLAGES_PAR_DEFAUT`). Une famille sans ce champ se lit `auto`. L'analyste décide s'il faut une migration explicite (1.9 vers 1.10) et le justifie.
- Il se modifie par la même commande que les autres réglages. Le protocole reste 1 si le changement est compatible.

## Tests

- Les deux dictionnaires ont exactement les mêmes clés (vérifié par le typage et par un test), et aucune valeur anglaise n'est vide ni restée en français.
- Un test qui cherche, dans les composants hors des fichiers de textes, les chaînes françaises visibles qui auraient échappé à l'extraction.
- Le choix de la langue : `auto` avec un profil `fr`, `en`, `de` (→ anglais) ; `fr` et `en` forcés ; le changement de réglage reçu en direct.
- Les dates et les pluriels en anglais (« 1 star », « 2 stars », « 2 days late »).
- Les notifications dans les deux langues, en `auto` selon `hass.config.language`.
- Les droits : un enfant, la tablette et un compte en lecture ne changent pas la langue.
- Captures, tablette et téléphone, **en anglais**, dans `developpement/frontend/captures/P3-f/` : vue globale, fiche, Paramètres avec le choix de langue, mode enfants, téléphone. Compare-les aux maquettes EN.

## Documentation

- `CHANGELOG.md` : section 1.3.0, datée du jour de la PR.
- `docs/guide/user-guide.md` : il ne dit plus que l'interface est en français seulement ; il explique le réglage et cite les libellés anglais de l'interface. `docs/guide/guide-utilisateur.md` explique le réglage.
- `README.md` : une ligne sur les deux langues.
- La carte d24 (site de documentation FR et EN, captures et vidéos) peut être en cours dans une autre session. Si `main` a bougé dans `docs/`, rebase et garde ses changements. Ne refais pas ses captures.

## Après la PR

L'orchestrateur **ne fusionne pas** et ne crée **ni tag ni release**. Il rend la main avec le lien de la PR. La session de pilotage, mandatée par l'utilisateur le 09/12/2026, fusionne, pousse le tag `v1.3.0` et publie la release.

## Questions bloquantes

Aucune. Si un texte n'a pas d'équivalent évident, choisis, puis liste ces choix dans la PR pour que l'utilisateur les relise.
