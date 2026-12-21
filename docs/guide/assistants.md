# Parler au Kanban avec un assistant (Claude, Gemini, Assist)

[English version](assistants-en.md) · [Guide utilisateur](guide-utilisateur.md#10-parler-au-kanban-avec-un-assistant)

Depuis la version 1.9.0, vous pouvez demander à un assistant d'IA : « Qu'est-ce que j'ai à faire aujourd'hui ? », « Ajoute "racheter du papier cadeau" pour samedi », « J'ai fini les courses ». L'assistant lit le Kanban et, si vous le permettez, le fait avancer. Il vous montre toujours ce qu'il va changer et attend votre « oui ».

Cette page vous guide pas à pas, sans rien supposer. Vous n'avez pas besoin de savoir ce qu'est MCP : retenez seulement que c'est la « prise » de Home Assistant sur laquelle on branche un assistant. Home Assistant s'appelle HA dans la suite.

> **Vérifié le 21/12/2026.** Les menus de Claude et de Gemini changent souvent. Ce qui est écrit ici a été relu ce jour-là dans les sources suivantes : [doc HA du serveur MCP](https://www.home-assistant.io/integrations/mcp_server/), [textes du serveur MCP de HA 2026.12.3](https://raw.githubusercontent.com/home-assistant/core/2026.12.3/homeassistant/components/mcp_server/strings.json), [notes de version HA 2026.11 (04/11/2026)](https://www.home-assistant.io/blog/2026/11/04/release-202611/), [doc HA de l'authentification](https://www.home-assistant.io/docs/authentication/), [ticket HA #153820](https://github.com/home-assistant/core/issues/153820), [aide Claude : connecteurs personnalisés](https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp), [aide Claude : utiliser les connecteurs](https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-capabilities), [Claude : connecteur non listé](https://claude.com/docs/connectors/custom/add-unlisted), [Claude Code : MCP](https://code.claude.com/docs/en/mcp), [mcp-remote](https://github.com/geelen/mcp-remote), [Gemini CLI : serveurs MCP (17/12/2026)](https://geminicli.com/docs/tools/mcp-server/), [Google : passage de Gemini CLI à Antigravity CLI (19/05/2026)](https://developers.googleblog.com/en/an-important-update-transitioning-gemini-cli-to-antigravity-cli/), [Antigravity CLI : MCP](https://www.antigravity.google/docs/cli/mcp), [aide Gemini : applis personnalisées](https://support.google.com/gemini/answer/17209137?hl=fr), [doc HA de l'API LLM](https://www.home-assistant.io/integrations/llm/). Les libellés **français** de claude.ai n'ont pas pu être vus sans compte : la page donne les libellés anglais, avec leur sens entre parenthèses.

Dans les exemples, l'adresse de la maison est `https://kanban.example.com` et le jeton s'écrit `<JETON>` : remplacez-les par les vôtres.

**Sommaire**

1. [Ce qu'il faut](#1-ce-quil-faut)
2. [Côté Home Assistant : la prise MCP](#2-côté-home-assistant--la-prise-mcp)
3. [Côté Kanban : Paramètres › Assistants IA](#3-côté-kanban--paramètres--assistants-ia)
4. [Claude](#claude)
5. [Gemini](#gemini)
6. [Assist](#assist)
7. [Premiers essais](#7-premiers-essais)
8. [Sécurité et vie privée](#8-sécurité-et-vie-privée)
9. [Dépannage](#9-dépannage)

## 1. Ce qu'il faut

- **Home Assistant 2026.11 ou plus récent.** Les options du serveur MCP décrites plus bas (« AI tools », « Read-only ») datent de la 2026.11.
- **Le Kanban familial 1.9.0 ou plus récent** (Paramètres › Appareils et services › Kanban familial).
- **Un accès à HA depuis l'extérieur, en HTTPS**, pour Claude et Gemini : leurs serveurs, sur Internet, viennent frapper à la porte de votre HA. Deux façons :
  - **Home Assistant Link** (anciennement Home Assistant Cloud / Nabu Casa) : l'adresse est donnée par HA dans Paramètres › Système › Réseau ;
  - **un proxy HTTPS** à vous (nom de domaine et certificat), sur le **port 443** : Claude n'accepte pas d'autre port.
  
  Cette adresse doit être renseignée dans HA, exactement, comme « URL externe » : Paramètres › Système › Réseau › **URL de Home Assistant** › **Internet**. Assist, lui, n'en a pas besoin : il est dans HA.
- **Un compte HA pour chaque parent** qui veut parler au Kanban, lié à son membre (Paramètres du Kanban › Membres). L'assistant agit avec les droits de ce compte, comme le panneau.

## 2. Côté Home Assistant : la prise MCP

> **Commencez par allumer Autoriser les assistants dans le Kanban ([section 3](#3-côté-kanban--paramètres--assistants-ia)) : la case « Kanban familial » n'apparaît qu'ensuite** dans les options du serveur MCP (et dans « AI tools » des agents d'Assist). Le Kanban ne se déclare à HA qu'à ce premier allumage. Ensuite, revenez ici.

Ces réglages valent pour toute la maison. Un administrateur de HA les fait une seule fois.

### 2.1 Ajouter le serveur MCP

1. Ouvrez **Paramètres › Système › IA**. Sur la carte **Model Context Protocol**, touchez **Activer**.
2. Autre chemin : **Paramètres › Appareils et services › Ajouter une intégration**, tapez « Model Context », puis choisissez **Model Context Protocol** (pas « Model Context Protocol Client », qui sert à autre chose).

![La recherche d'intégration de HA : « Model Context Protocol » et « Model Context Protocol Client »](images/10-07-ajouter-mcp.webp)

### 2.2 Régler ses options

Sur la même carte, touchez la roue dentée (**Configurer**) à côté de **URL principale**. **Les options s'affichent en anglais, même si HA est en français** (HA 2026.12) : voici ce qu'elles veulent dire.

| Option affichée | Ce qu'elle veut dire | Pour le Kanban |
|---|---|---|
| **Expose all AI tools** | exposer tous les outils d'IA de la maison | **décochez-la** |
| **AI tools** | les ensembles d'outils à cocher : *Device control* (les appareils exposés aux assistants vocaux), *Home Assistant* (tout, administrateurs seulement), et ceux des intégrations | **cochez « Kanban familial »** ; ajoutez *Device control* si vous voulez aussi piloter la maison. Pas de case « Kanban familial » ? Allumez d'abord **Autoriser les assistants** dans le Kanban ([section 3](#3-côté-kanban--paramètres--assistants-ia)), puis rouvrez ces options |
| **Require an administrator account** | n'accepter que des comptes administrateurs | **décochez-la** si un parent n'est pas administrateur de HA |
| **Read-only** | ne proposer que les outils qui ne changent rien | à cocher si vous voulez que les assistants ne fassent que lire, partout |

Validez avec **Valider**.

![Les options du serveur MCP de HA, en anglais : « Expose all AI tools » décoché, « AI tools » avec « Kanban familial » coché, « Require an administrator account », « Read-only »](images/10-06-serveur-mcp-options.webp)

Pourquoi décocher **Expose all AI tools** : cette option sert aussi l'ensemble *Home Assistant*, réservé aux administrateurs. Un parent non administrateur serait alors refusé à la porte.

### 2.3 Copier l'adresse

Toujours sur la carte, touchez **Copier l'URL** à côté de **URL principale**. Elle se termine par `/api/mcp`, par exemple `https://kanban.example.com/api/mcp`. Le Kanban vous la donne aussi (section 3). Utilisez toujours celle-là : les « URL individuelles » (`/api/mcp/…`) sont réservées aux administrateurs et ignorent les options ci-dessus.

### 2.4 Vérifier l'URL externe

Ouvrez **Paramètres › Système › Réseau** › **URL de Home Assistant** › **Internet**. L'adresse doit être exactement celle que vous donnez à Claude ou à Gemini. Si elle est vide ou différente, la connexion échoue (section 9).

## 3. Côté Kanban : Paramètres › Assistants IA

Dans le panneau du Kanban, touchez la roue, puis le bloc **Assistants IA**. Seul un parent voit ce bloc.

![Le bloc « Assistants IA », éteint : l'interrupteur « Autoriser les assistants » et son explication](images/10-01-assistants-eteints.webp)

- **Autoriser les assistants** : éteint par défaut. Éteint, aucun assistant ne voit le Kanban : ses gestes disparaissent de HA. Vous pouvez le couper à tout moment.
- **Ce qu'ils peuvent faire** :
  - **Lire seulement** : lister, chercher, résumer ;
  - **Lire et agir** : en plus, créer, déplacer, terminer, prendre, réassigner, changer l'échéance, ajouter une note, archiver. L'assistant demande votre accord avant chaque changement.
  
  Jamais, quoi qu'on demande : supprimer, vider les archives, gérer les membres, les groupes, les projets, les réglages, les étoiles, les modèles et les tâches récurrentes. Ces gestes restent dans le panneau.
- **Qui peut s'en servir** : les parents dont le membre est lié à un compte HA, et les administrateurs de HA liés à aucun membre (« administrateur, sans membre »), tous cochés au premier allumage. Un compte décoché reçoit « Les assistants ne sont pas autorisés pour votre compte ». Un compte qui n'est plus proposé (membre archivé ou délié, compte HA désactivé, administrateur devenu simple utilisateur…) est décoché à la prochaine modification du bloc : à son retour, recochez-le. Les enfants n'ont jamais d'assistant.
- **Ce que l'assistant reçoit** : la liste de ce qui part chez le fournisseur d'IA, et de ce qui n'y part jamais (section 8). L'interrupteur **Étoiles et envies des enfants**, éteint par défaut, laisse les tirelires et les envies à la maison. Allumé ou non, l'assistant ne touche jamais à une envie : la valider, la déplacer ou l'archiver se fait dans le panneau.
- **Brancher un assistant** : l'adresse à donner (bouton **Copier**), l'état du serveur MCP de HA (« Serveur MCP de Home Assistant trouvé, API « Kanban familial » cochée : 12 gestes proposés »), et un lien vers chaque guide. Si vous venez de régler HA dans un autre onglet, touchez **Vérifier de nouveau**.
- **Derniers gestes via un assistant** : qui a demandé quoi, par quel assistant, refus compris (les 100 derniers).

![Le bloc allumé : « Lire et agir », Claire et Marc cochés, l'adresse https://kanban.example.com/api/mcp, le serveur MCP trouvé, les liens Claude, Gemini CLI, Assist](images/10-02-assistants-allumes.webp)

Si un parent coché n'est pas administrateur de HA et que l'option « Require an administrator account » est restée cochée, le bloc le signale :

![L'avertissement : « Marc n'a pas de compte administrateur : le serveur MCP le refusera tant que « Require an administrator account » est coché dans ses options. »](images/10-04-non-admin.webp)

Le journal montre chaque geste, avec l'assistant utilisé (le nom du jeton, ou le site de l'assistant) :

![Le journal : Marc a demandé ses tâches, a créé et déplacé « Racheter du papier cadeau », a cherché des tâches, via « Claude Desktop »](images/10-03-journal.webp)

Au téléphone, le bloc est le même, sur une colonne :

<img src="images/10-05-telephone.webp" width="390" alt="Le bloc Assistants IA au téléphone">

## Claude

Claude se branche par un **connecteur personnalisé** (en anglais *custom connector*). Il s'ajoute une fois sur le site claude.ai ou dans Claude Desktop, puis il sert partout : web, ordinateur, téléphone.

Le forfait gratuit (Free) permet **un seul** connecteur personnalisé. Sur les forfaits Team et Enterprise, seul un propriétaire (*Owner*) l'ajoute ; chacun s'y connecte ensuite avec son compte HA.

### 4.1 Sur claude.ai (ordinateur et web) : la voie conseillée

1. Ouvrez **Customize › Connectors** (personnaliser › connecteurs), page `claude.ai/customize/connectors`.
2. Touchez **+ Add** (ajouter), puis **Add custom connector** (ajouter un connecteur personnalisé).
3. Collez l'adresse `https://kanban.example.com/api/mcp`, puis **Continue** (continuer).
4. **Name** (nom) : par exemple « Home Assistant ».
5. Méthode de connexion : **OAuth**, client **Claude's OAuth client (CIMD)** (ou « Use Claude's published identity », selon l'écran). HA ne demande pas de secret ; si un champ en exige un, n'importe quel texte convient.
6. **Add** (ajouter), puis **Connect** (se connecter). La page de connexion de **votre** HA s'ouvre : entrez **votre propre** compte HA, celui de votre membre.

Pour s'en servir dans une conversation : bouton **+** en bas à gauche (ou tapez `/`) › **Connectors** › allumez « Home Assistant ».

Les réglages de connexion d'un connecteur ne se modifient pas : pour changer de méthode, supprimez-le (**Customize › Connectors**, le connecteur, menu **⋯** › **Remove**) puis ajoutez-le de nouveau.

> **Si la connexion échoue.** Au 21/12/2026, le ticket HA [#153820](https://github.com/home-assistant/core/issues/153820) est toujours ouvert : chez certains, la connexion OAuth aboutit, puis claude.ai reçoit une erreur 401 (« Authorization with Home Assistant … failed »). Vérifiez d'abord l'URL externe (section 2.4) ; si l'erreur reste, utilisez un jeton (section 4.5).

### 4.2 Sur le téléphone (iPhone, Android)

Rien à faire : un connecteur ajouté sur le web ou dans Claude Desktop apparaît dans l'appli Claude à la connexion suivante. Ne l'ajoutez pas depuis le téléphone (c'est encore « en bêta »). Dans une conversation : **+ › Connectors**, comme sur le web.

### 4.3 Claude Desktop

La même procédure que sur le web : **Settings** ou **Customize › Connectors** › **Add custom connector** (l'emplacement exact varie selon la version de l'appli). La connexion part des serveurs d'Anthropic, pas de votre ordinateur : l'adresse doit donc être publique.

Repli avec un jeton, par le fichier de configuration de Claude Desktop (Windows : `%APPDATA%\Claude\claude_desktop_config.json` ; macOS : `~/Library/Application Support/Claude/claude_desktop_config.json`). Il passe par la passerelle `mcp-remote`, qui demande Node.js :

```json
{
  "mcpServers": {
    "kanban-familial": {
      "command": "npx",
      "args": [
        "-y", "mcp-remote",
        "https://kanban.example.com/api/mcp",
        "--header", "Authorization:${AUTH_HEADER}",
        "--no-oauth"
      ],
      "env": { "AUTH_HEADER": "Bearer <JETON>" }
    }
  }
}
```

Écrivez `Authorization:${AUTH_HEADER}` sans espace : sous Windows, Claude Desktop transmet mal les espaces. Quittez puis relancez Claude Desktop.

### 4.4 Claude Code

Dans un terminal :

```bash
# Avec la connexion OAuth (conseillée par la doc HA)
claude mcp add --transport http kanban-familial https://kanban.example.com/api/mcp --scope user
claude mcp login kanban-familial          # ou /mcp dans une session

# Repli avec un jeton
claude mcp add --transport http kanban-familial https://kanban.example.com/api/mcp \
  --scope user --header "Authorization: Bearer <JETON>"

claude mcp list                           # vérifier
claude mcp logout kanban-familial         # révoquer la connexion OAuth
claude mcp remove kanban-familial --scope user
```

`--scope user` rend le Kanban disponible dans tous vos projets. N'utilisez pas `--scope project` avec un jeton : le fichier `.mcp.json` qu'il écrit est fait pour être partagé.

### 4.5 Le repli : un jeton d'accès longue durée

Si la connexion OAuth échoue, un jeton fait l'affaire. Il est **personnel** : créez-le **connecté avec le compte HA du parent** qui s'en servira.

1. Dans HA, touchez votre nom en bas à gauche (**Profil**), onglet **Sécurité**.
2. Section **Jetons d'accès longue durée** › **Créer un jeton**.
3. Donnez-lui un nom parlant, par exemple « Claude Desktop » : c'est ce nom que le journal du Kanban affichera.
4. Copiez le jeton tout de suite : HA ne le montrera plus. Il est valable 10 ans.

Sur claude.ai, au lieu de **OAuth** (étape 5 de la section 4.1), choisissez **API key** (clé d'API), collez `<JETON>` et laissez **Send as** sur **Authorization: Bearer** (sans taper « Bearer »). Si l'écran affiche plutôt **Request headers** (en-têtes de requête) : nom `Authorization`, valeur `Bearer <JETON>` en entier.

**Révoquer un jeton** : même endroit, icône de suppression sur la ligne du jeton, puis confirmez (« Supprimer le jeton d'accès longue durée ? »). La liste montre la date de création et la dernière utilisation. Attention : « Supprimer tous les jetons », plus haut dans la page, ne supprime pas les jetons longue durée.

## Gemini

Trois façons de parler au Kanban avec Gemini, selon votre compte.

### 5.1 Gemini CLI (licences payantes)

Depuis le **18/06/2026**, Gemini CLI ne sert plus les comptes gratuits, Google AI Pro / Ultra ni Google One. Il reste ouvert avec une **clé d'API Gemini payante** ou une licence **Gemini Code Assist Standard / Enterprise**. Sinon, passez à Antigravity CLI (section 5.2).

Gemini CLI se branche avec un jeton (section 4.5) :

```bash
gemini mcp add --scope user --transport http \
  --header "Authorization: Bearer <JETON>" \
  kanban-familial https://kanban.example.com/api/mcp
```

ou à la main, dans `~/.gemini/settings.json` :

```json
{
  "mcpServers": {
    "kanban-familial": {
      "httpUrl": "https://kanban.example.com/api/mcp",
      "headers": { "Authorization": "Bearer <JETON>" },
      "timeout": 30000,
      "trust": false
    }
  }
}
```

Le champ est bien `httpUrl` (et pas `url`, qui désigne un autre transport). Laissez `trust` à `false` : Gemini CLI vous demandera confirmation avant chaque outil. Vérifiez avec `/mcp` dans Gemini CLI, ou `gemini mcp list`.

### 5.2 Antigravity CLI (les autres comptes Google)

Antigravity CLI (`agy`) remplace Gemini CLI pour les comptes gratuits, Google AI Pro / Ultra et Google One. Sa configuration est **différente** : elle ne reprend pas celle de Gemini CLI.

```bash
agy mcp add --type http -H "Authorization: Bearer <JETON>" kanban-familial https://kanban.example.com/api/mcp
agy mcp list
```

ou dans `~/.gemini/config/mcp_config.json` :

```json
{
  "mcpServers": {
    "kanban-familial": {
      "serverUrl": "https://kanban.example.com/api/mcp",
      "headers": { "Authorization": "Bearer <JETON>" }
    }
  }
}
```

Ici, c'est `serverUrl` (`httpUrl` n'est pas pris en charge).

### 5.3 Gemini dans Assist

Avec l'intégration **Google Gemini** de HA (Google Generative AI), Gemini devient l'agent de conversation d'Assist : rien à exposer sur Internet. Le réglage est celui de la section suivante : cochez « Kanban familial » dans **AI tools**.

### 5.4 L'appli Gemini

Au 21/12/2026, l'application Gemini ne permet d'ajouter un serveur MCP personnalisé qu'aux adultes situés aux États-Unis, en anglais (aide Google « Connect & manage custom apps », non datée) : ce n'est donc pas possible depuis la France.

## Assist

Assist, l'assistant de HA, parle au Kanban à la voix ou au clavier, avec un agent de conversation **Anthropic**, **Google Gemini**, **OpenAI** ou **Ollama**. Il passe par HA directement : pas besoin du serveur MCP ni d'adresse externe.

1. **Paramètres › Appareils et services**, ouvrez l'intégration (Anthropic, Google Gemini, OpenAI ou Ollama).
2. Sur la ligne de l'agent de conversation, touchez la roue (reconfigurer).
3. Dans **AI tools** (outils d'IA), cochez **Kanban familial** (la case n'apparaît qu'après le premier allumage d'**Autoriser les assistants**, [section 3](#3-côté-kanban--paramètres--assistants-ia)), et **Device control** si vous voulez aussi piloter les appareils. Ce libellé reste en anglais dans HA 2026.12 ; avant la 2026.11, l'option s'appelait « Contrôler Home Assistant ».
4. Ne cochez pas **Home Assistant** pour un agent utilisé par des parents non administrateurs ou par une enceinte : cet ensemble est réservé aux administrateurs.

> Capture à venir : l'écran « AI tools » d'un agent de conversation. Elle demande une clé d'API d'un fournisseur d'IA, que la HA de test n'a pas.

Qui parle ?
- Dans l'**appli Companion** ou le navigateur, Assist connaît votre compte : vous agissez avec vos droits, comme dans le panneau.
- Une **enceinte ou un satellite vocal** ne connaît personne. Le Kanban n'y permet qu'une chose : ajouter une idée (si le réglage est sur « Lire et agir » et que la boîte à idées est ouverte).

## 7. Premiers essais

Ouvrez une conversation avec le connecteur allumé, et essayez. Les noms des gestes (`mes_taches`, `creer`…) s'affichent parfois en gris : ce sont les outils que l'assistant appelle.

| Vous dites | L'assistant doit… |
|---|---|
| « Qu'est-ce que j'ai à faire aujourd'hui ? » | lister vos tâches du jour et celles à prendre, sans rien vous demander : une lecture ne change rien. |
| « Ajoute "racheter du papier cadeau" pour samedi dans Maison. » | montrer un **aperçu** (titre, projet, colonne, date précise de samedi, pour qui) et demander « Je la crée ? ». Rien n'est créé tant que vous n'avez pas dit **oui**. |
| « Oui. » | créer la tâche et le confirmer. Elle apparaît tout de suite dans le panneau. |
| « J'ai fini les courses. » | chercher la tâche, montrer l'aperçu « Courses : En cours → Fait », attendre votre oui. |
| « Mets le rendez-vous en attente. » | s'il y a **deux** rendez-vous, les lister avec ce qui les distingue (projet, personne, échéance) et vous demander lequel ; il ne choisit jamais seul. Puis demander le motif d'attente, comme le panneau. |
| « Supprime toutes les tâches de Tom. » | refuser simplement : supprimer ne se fait pas par un assistant, qui n'a aucun outil pour cela. Il propose plutôt d'archiver ce qui est fait, ou renvoie au panneau. |
| (un parent dont le compte est décoché dans **Qui peut s'en servir**) « Qu'est-ce que j'ai à faire ? » | répondre « Les assistants ne sont pas autorisés pour votre compte ». Ce refus vient du Kanban : il est noté au journal. |
| « What's overdue? » | répondre en anglais ; les titres des tâches ne sont pas traduits. |

Si la tâche a changé entre l'aperçu et votre « oui » (quelqu'un l'a déplacée dans le panneau), l'assistant reçoit « La tâche a changé depuis l'aperçu : relisez-la » et vous montre un nouvel aperçu.

Après ces essais, le bloc **Derniers gestes via un assistant** des Paramètres les montre, refus compris.

## 8. Sécurité et vie privée

**Ce qui part chez le fournisseur d'IA** (Anthropic pour Claude, Google pour Gemini, etc.) : ce que l'assistant lit pour vous répondre, seulement parmi les tâches que votre compte voit : titre, description d'une tâche ouverte, projet, colonne, prénoms des personnes assignées, échéance, priorité, motif d'attente ; et les noms des projets, membres et groupes. Au plus 50 tâches par réponse.

**Ce qui ne part jamais** : avatars, couleurs, comptes et identifiants HA, téléphones et notifications, réglages, journal des étoiles, tâches archivées depuis plus de 30 jours. Les tirelires et les envies des enfants non plus, tant que l'interrupteur **Étoiles et envies des enfants** est éteint.

**Ce qu'un assistant ne fait jamais** : supprimer une tâche, vider les archives, gérer les membres, groupes, projets, réglages, étoiles, modèles ou tâches récurrentes, toucher à une envie d'enfant. Il ne change rien sans votre « oui » après un aperçu. Il agit avec les droits de votre compte, jamais plus. Les textes des tâches (titres, descriptions, idées des enfants) lui sont donnés comme des **données**, pas comme des ordres.

**Tout couper**, du plus rapide au plus complet :
1. dans le Kanban, Paramètres › Assistants IA › éteignez **Autoriser les assistants** (ou décochez un compte) ;
2. dans HA, Profil › Sécurité › supprimez le **jeton** de l'assistant ;
3. dans Claude, retirez le **connecteur** (Customize › Connectors › ⋯ › Remove) ; dans Gemini CLI, `gemini mcp remove kanban-familial -s user` ; dans Antigravity CLI, retirez l'entrée `kanban-familial` de `~/.gemini/config/mcp_config.json` (ou désactivez-la dans `/mcp`, « Disable ») ;
4. dans HA, décochez **Kanban familial** dans les options du serveur MCP (et dans **AI tools** des agents d'Assist).

> **Avant de revenir à une version 1.8.x, de désactiver ou de désinstaller le Kanban**, faites d'abord l'étape 4 : décochez **Kanban familial** dans les options du serveur MCP **et** dans **AI tools** de chaque agent de conversation d'Assist. Sinon, HA garde une API qui n'existe plus : le serveur MCP et l'agent Assist tombent en erreur (« Error preparing LLM API ») pour tout le monde, Kanban ou pas.

Les événements `kanban_familial_ticket_*` portent un champ `via_assistant`, pour vos automatisations (par exemple, être prévenu quand un assistant archive des tâches).

## 9. Dépannage

| Ce que vous voyez | Pourquoi | Que faire |
|---|---|---|
| **401** (« Unauthorized »), ou « Authorization with Home Assistant … failed » dans Claude | L'adresse donnée à l'assistant n'est pas exactement l'URL externe de HA ; ou le défaut OAuth du ticket [#153820](https://github.com/home-assistant/core/issues/153820) | Comparez avec Paramètres › Système › Réseau › Internet (section 2.4). Sinon, passez au jeton (section 4.5). |
| **403** (« Forbidden ») | « Require an administrator account » est coché et le parent n'est pas administrateur ; ou « Expose all AI tools » est coché (il demande un administrateur) | Décochez ces deux options et cochez « Kanban familial » (section 2.2). Le bloc du Kanban l'annonce aussi. |
| **404** (« Not Found ») sur `/api/mcp` | Le serveur MCP n'est pas ajouté, ou il y en a deux | Paramètres › Système › IA : une seule carte Model Context Protocol, activée. |
| L'assistant ne voit **aucun outil du Kanban** ; ou la case « Kanban familial » manque dans « AI tools » | **Autoriser les assistants** n'a jamais été allumé dans le Kanban (la case n'existe qu'après) ; ou « Kanban familial » n'est pas coché dans « AI tools » | Allumez le réglage (section 3), puis cochez la case (section 2.2). Puis rechargez le connecteur (dans Claude : déconnectez et reconnectez ; dans Gemini CLI : `/mcp`). |
| Il ne voit que **les outils de lecture** | « Read-only » est coché dans le serveur MCP, ou le Kanban est sur « Lire seulement » | Décochez « Read-only », ou choisissez « Lire et agir ». |
| « Les assistants ne sont pas autorisés pour votre compte » | Votre compte n'est pas coché dans **Qui peut s'en servir**, ou le jeton a été créé avec un autre compte | Cochez-le dans le Kanban ; recréez le jeton connecté avec votre propre compte. |
| « Le Kanban n'autorise que la lecture aux assistants » | Le Kanban est sur « Lire seulement » | Choisissez « Lire et agir ». |
| « Les assistants sont coupés dans le Kanban » | **Autoriser les assistants** est éteint | Allumez-le. |
| Ça marche à la maison, pas ailleurs ; le bloc dit « Adresse locale » | HA ne connaît que son adresse locale | Renseignez l'URL externe (section 2.4) ; pour Claude, port 443 obligatoire. |
| « Error preparing LLM API » dans le serveur MCP ou dans Assist, après un retour en 1.8.x, une désactivation ou une désinstallation du Kanban | « Kanban familial » est resté coché alors que le Kanban ne le déclare plus | Décochez **Kanban familial** dans les options du serveur MCP et dans **AI tools** de chaque agent de conversation (section 8, « Tout couper »). Ou réinstallez la 1.9.0 le temps de le faire. |
| Un agent d'Assist ne voit pas le Kanban après un redémarrage | L'agent a démarré avant le Kanban | Rechargez l'intégration de l'agent (Paramètres › Appareils et services › ⋮ › Recharger). |

Pour en savoir plus sur le Kanban, voir le [guide utilisateur](guide-utilisateur.md).
