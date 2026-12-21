# Talking to the Kanban with an assistant (Claude, Gemini, Assist)

[Version française](assistants.md) · [User guide](user-guide.md#10-talking-to-the-kanban-with-an-assistant)

Since version 1.9.0, you can ask an AI assistant: “What do I have to do today?”, “Add ‘buy wrapping paper’ for Saturday”, “I've finished the shopping”. The assistant reads the Kanban and, if you allow it, moves it forward. It always shows you what it is about to change and waits for your “yes”.

This page walks you through it step by step, assuming nothing. You don't need to know what MCP is: just think of it as the Home Assistant “socket” an assistant plugs into. Home Assistant is called HA below.

> **Checked on 21/12/2026.** Claude's and Gemini's menus change often. What is written here was checked that day against these sources: [HA MCP server docs](https://www.home-assistant.io/integrations/mcp_server/), [HA 2026.12.3 MCP server strings](https://raw.githubusercontent.com/home-assistant/core/2026.12.3/homeassistant/components/mcp_server/strings.json), [HA 2026.11 release notes (04/11/2026)](https://www.home-assistant.io/blog/2026/11/04/release-202611/), [HA authentication docs](https://www.home-assistant.io/docs/authentication/), [HA issue #153820](https://github.com/home-assistant/core/issues/153820), [Claude help: custom connectors](https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp), [Claude help: using connectors](https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-capabilities), [Claude: unlisted connector](https://claude.com/docs/connectors/custom/add-unlisted), [Claude Code: MCP](https://code.claude.com/docs/en/mcp), [mcp-remote](https://github.com/geelen/mcp-remote), [Gemini CLI: MCP servers (17/12/2026)](https://geminicli.com/docs/tools/mcp-server/), [Google: moving Gemini CLI to Antigravity CLI (19/05/2026)](https://developers.googleblog.com/en/an-important-update-transitioning-gemini-cli-to-antigravity-cli/), [Antigravity CLI: MCP](https://www.antigravity.google/docs/cli/mcp), [Gemini help: custom apps](https://support.google.com/gemini/answer/17209137?hl=en), [HA LLM API docs](https://www.home-assistant.io/integrations/llm/). Dates are written day/month/year.

In the examples, the home address is `https://kanban.example.com` and the token is written `<TOKEN>`: replace them with yours.

**Contents**

1. [What you need](#1-what-you-need)
2. [In Home Assistant: the MCP socket](#2-in-home-assistant-the-mcp-socket)
3. [In the Kanban: Settings › AI assistants](#3-in-the-kanban-settings--ai-assistants)
4. [Claude](#claude)
5. [Gemini](#gemini)
6. [Assist](#assist)
7. [First tries](#7-first-tries)
8. [Security and privacy](#8-security-and-privacy)
9. [Troubleshooting](#9-troubleshooting)

## 1. What you need

- **Home Assistant 2026.11 or later.** The MCP server options below (“AI tools”, “Read-only”) arrived in 2026.11.
- **Kanban familial 1.9.0 or later** (Settings › Devices & services › Kanban familial).
- **HTTPS access to HA from outside**, for Claude and Gemini: their servers, on the Internet, knock on your HA's door. Two ways:
  - **Home Assistant Link** (formerly Home Assistant Cloud / Nabu Casa): HA shows the address in Settings › System › Network;
  - **your own HTTPS proxy** (domain name and certificate), on **port 443**: Claude accepts no other port.
  
  That address must be entered in HA, exactly, as the “external URL”: Settings › System › Network › **Home Assistant URL** › **Internet**. Assist does not need it: it lives inside HA.
- **An HA account for each parent** who wants to talk to the Kanban, linked to their member (Kanban Settings › Members). The assistant acts with that account's rights, like the panel.

## 2. In Home Assistant: the MCP socket

> **Start by turning on Allow assistants in the Kanban ([section 3](#3-in-the-kanban-settings--ai-assistants)): the “Kanban familial” box only appears after that** in the MCP server options (and in “AI tools” of Assist agents). The Kanban only declares itself to HA when first turned on. Then come back here.

These settings apply to the whole house. An HA administrator sets them once.

### 2.1 Add the MCP server

1. Open **Settings › System › AI**. On the **Model Context Protocol** card, tap **Enable**.
2. Another way: **Settings › Devices & services › Add integration**, type “Model Context”, then pick **Model Context Protocol** (not “Model Context Protocol Client”, which is something else).

![HA's integration search: “Model Context Protocol” and “Model Context Protocol Client”](images/10-07-ajouter-mcp.webp)

### 2.2 Set its options

On the same card, tap the gear (**Configure**) next to **Main URL**. The options:

| Option | What it means | For the Kanban |
|---|---|---|
| **Expose all AI tools** | expose every AI tool in the house | **untick it** |
| **AI tools** | the tool sets to tick: *Device control* (devices exposed to voice assistants), *Home Assistant* (everything, administrators only), and those of integrations | **tick “Kanban familial”**; add *Device control* if you also want to control the house. No “Kanban familial” box? First turn on **Allow assistants** in the Kanban ([section 3](#3-in-the-kanban-settings--ai-assistants)), then open these options again |
| **Require an administrator account** | only accept administrator accounts | **untick it** if a parent is not an HA administrator |
| **Read-only** | only offer tools that change nothing | tick it if you want assistants to only read, everywhere |

Confirm with **Submit**. (The screenshot below is from an HA in French: the options stay in English, only the button reads “Valider”.)

![HA's MCP server options: “Expose all AI tools” unticked, “AI tools” with “Kanban familial” ticked, “Require an administrator account”, “Read-only”](images/10-06-serveur-mcp-options.webp)

*These options are shown in English whatever HA's language: the screenshot comes from an HA set to French, and looks the same in English.*

Why untick **Expose all AI tools**: it also serves the *Home Assistant* set, which is for administrators only. A parent who is not an administrator would then be turned away at the door.

### 2.3 Copy the address

Still on the card, tap **Copy URL** next to **Main URL**. It ends with `/api/mcp`, for example `https://kanban.example.com/api/mcp`. The Kanban also gives it to you (section 3). Always use this one: the “Individual URLs” (`/api/mcp/…`) are for administrators only and ignore the options above.

### 2.4 Check the external URL

Open **Settings › System › Network** › **Home Assistant URL** › **Internet**. The address must be exactly the one you give Claude or Gemini. If it is empty or different, the connection fails (section 9).

## 3. In the Kanban: Settings › AI assistants

In the Kanban panel, tap the gear, then the **AI assistants** block. Only a parent sees this block.

![The “AI assistants” block, off: the “Allow assistants” switch and its explanation](images/10-01-assistants-eteints-en.webp)

- **Allow assistants**: off by default. When off, no assistant sees the Kanban: its actions disappear from HA. You can turn it off at any time.
- **What they can do**:
  - **Read only**: list, search, summarize;
  - **Read and act**: also create, move, complete, take, reassign, change the due date, add a note, archive. The assistant asks for your approval before each change.
  
  Never, whatever is asked: delete, empty the archives, manage members, groups, projects, settings, stars, templates and recurring tasks. These stay in the panel.
- **Who can use them**: parents whose member is linked to an HA account, and HA administrators linked to no member (“administrator, no member”), all ticked when first turned on. An unticked account gets “Assistants are not allowed for your account”. An account that is no longer offered (archived or unlinked member, disabled HA account, administrator turned regular user…) is unticked at the next change to the block: when it comes back, tick it again. Children never get an assistant.
- **What the assistant receives**: what goes to the AI provider, and what never does (section 8). The **Children's stars and wishes** switch, off by default, keeps piggy banks and wishes at home. On or off, the assistant never touches a wish: granting, moving or archiving it is done in the panel.
- **Connect an assistant**: the address to give (**Copy** button), the state of HA's MCP server (“Home Assistant MCP server found, “Kanban familial” API selected: 12 actions offered”), and a link to each guide. If you just changed HA's settings in another tab, tap **Check again**.
- **Latest actions through an assistant**: who asked for what, through which assistant, refusals included (the last 100).

![The block turned on: “Read and act”, Claire and Marc ticked, the address https://kanban.example.com/api/mcp, MCP server found, the Claude, Gemini CLI and Assist links](images/10-02-assistants-allumes-en.webp)

If a ticked parent is not an HA administrator and “Require an administrator account” is still ticked, the block says so:

![The warning: “Marc is not an administrator: the MCP server will refuse them while “Require an administrator account” is checked in its options.”](images/10-04-non-admin-en.webp)

The log shows each action, with the assistant used (the token's name, or the assistant's site):

![The log: Marc asked for his tasks, created and moved “Racheter du papier cadeau”, searched tasks, through “Claude Desktop”](images/10-03-journal-en.webp)

On a phone, the block is the same, in one column:

<img src="images/10-05-telephone-en.webp" width="390" alt="The AI assistants block on a phone">

## Claude

Claude plugs in through a **custom connector**. You add it once on claude.ai or in Claude Desktop, then it works everywhere: web, computer, phone.

The Free plan allows **one** custom connector. On Team and Enterprise plans, only an *Owner* adds it; everyone then signs in with their own HA account.

### 4.1 On claude.ai (computer and web): the recommended way

1. Open **Customize › Connectors**, page `claude.ai/customize/connectors`.
2. Tap **+ Add**, then **Add custom connector**.
3. Paste the address `https://kanban.example.com/api/mcp`, then **Continue**.
4. **Name**: for example “Home Assistant”.
5. Sign-in method: **OAuth**, client **Claude's OAuth client (CIMD)** (or “Use Claude's published identity”, depending on the screen). HA asks for no secret; if a field requires one, any text will do.
6. **Add**, then **Connect**. **Your** HA sign-in page opens: enter **your own** HA account, the one linked to your member.

To use it in a conversation: **+** button at the bottom left (or type `/`) › **Connectors** › turn on “Home Assistant”.

A connector's sign-in settings cannot be edited: to change the method, remove it (**Customize › Connectors**, the connector, **⋯** menu › **Remove**) and add it again.

> **If the connection fails.** On 21/12/2026, HA issue [#153820](https://github.com/home-assistant/core/issues/153820) is still open: for some people, the OAuth sign-in succeeds, then claude.ai gets a 401 error (“Authorization with Home Assistant … failed”). First check the external URL (section 2.4); if the error stays, use a token (section 4.5).

### 4.2 On the phone (iPhone, Android)

Nothing to do: a connector added on the web or in Claude Desktop shows up in the Claude app the next time you sign in. Don't add it from the phone (still “in beta”). In a conversation: **+ › Connectors**, as on the web.

### 4.3 Claude Desktop

The same steps as on the web: **Settings** or **Customize › Connectors** › **Add custom connector** (the exact place depends on the app version). The connection goes out from Anthropic's servers, not your computer: the address must therefore be public.

Fallback with a token, through Claude Desktop's configuration file (Windows: `%APPDATA%\Claude\claude_desktop_config.json`; macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`). It goes through the `mcp-remote` bridge, which needs Node.js:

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
      "env": { "AUTH_HEADER": "Bearer <TOKEN>" }
    }
  }
}
```

Write `Authorization:${AUTH_HEADER}` without a space: on Windows, Claude Desktop passes spaces badly. Quit and restart Claude Desktop.

### 4.4 Claude Code

In a terminal:

```bash
# With OAuth sign-in (recommended by the HA docs)
claude mcp add --transport http kanban-familial https://kanban.example.com/api/mcp --scope user
claude mcp login kanban-familial          # or /mcp in a session

# Fallback with a token
claude mcp add --transport http kanban-familial https://kanban.example.com/api/mcp \
  --scope user --header "Authorization: Bearer <TOKEN>"

claude mcp list                           # check
claude mcp logout kanban-familial         # revoke the OAuth sign-in
claude mcp remove kanban-familial --scope user
```

`--scope user` makes the Kanban available in all your projects. Don't use `--scope project` with a token: the `.mcp.json` file it writes is meant to be shared.

### 4.5 The fallback: a long-lived access token

If the OAuth sign-in fails, a token will do. It is **personal**: create it **signed in with the HA account of the parent** who will use it.

1. In HA, tap your name at the bottom left (**Profile**), **Security** tab.
2. **Long-lived access tokens** section › **Create token**.
3. Give it a clear name, for example “Claude Desktop”: the Kanban log will show that name.
4. Copy the token right away: HA will not show it again. It is valid for 10 years.

On claude.ai, instead of **OAuth** (step 5 of section 4.1), choose **API key**, paste `<TOKEN>` and leave **Send as** on **Authorization: Bearer** (without typing “Bearer”). If the screen shows **Request headers** instead: name `Authorization`, value `Bearer <TOKEN>` in full.

**Revoke a token**: same place, delete icon on the token's row, then confirm (“Delete long-lived access token?”). The list shows when it was created and last used. Beware: “Delete all tokens”, higher up the page, does not delete long-lived tokens.

## Gemini

Three ways to talk to the Kanban with Gemini, depending on your account.

### 5.1 Gemini CLI (paid licences)

Since **18/06/2026**, Gemini CLI no longer serves free accounts, Google AI Pro / Ultra or Google One. It stays open with a **paid Gemini API key** or a **Gemini Code Assist Standard / Enterprise** licence. Otherwise, move to Antigravity CLI (section 5.2).

Gemini CLI connects with a token (section 4.5):

```bash
gemini mcp add --scope user --transport http \
  --header "Authorization: Bearer <TOKEN>" \
  kanban-familial https://kanban.example.com/api/mcp
```

or by hand, in `~/.gemini/settings.json`:

```json
{
  "mcpServers": {
    "kanban-familial": {
      "httpUrl": "https://kanban.example.com/api/mcp",
      "headers": { "Authorization": "Bearer <TOKEN>" },
      "timeout": 30000,
      "trust": false
    }
  }
}
```

The field is indeed `httpUrl` (not `url`, which means another transport). Leave `trust` at `false`: Gemini CLI will ask you before each tool. Check with `/mcp` in Gemini CLI, or `gemini mcp list`.

### 5.2 Antigravity CLI (other Google accounts)

Antigravity CLI (`agy`) replaces Gemini CLI for free accounts, Google AI Pro / Ultra and Google One. Its configuration is **different**: it does not reuse Gemini CLI's.

```bash
agy mcp add --type http -H "Authorization: Bearer <TOKEN>" kanban-familial https://kanban.example.com/api/mcp
agy mcp list
```

or in `~/.gemini/config/mcp_config.json`:

```json
{
  "mcpServers": {
    "kanban-familial": {
      "serverUrl": "https://kanban.example.com/api/mcp",
      "headers": { "Authorization": "Bearer <TOKEN>" }
    }
  }
}
```

Here it is `serverUrl` (`httpUrl` is not supported).

### 5.3 Gemini in Assist

With HA's **Google Gemini** integration (Google Generative AI), Gemini becomes Assist's conversation agent: nothing to expose on the Internet. The setting is the one in the next section: tick “Kanban familial” in **AI tools**.

### 5.4 The Gemini app

On 21/12/2026, the Gemini app only lets adults in the United States, in English, add a custom MCP server (Google help “Connect & manage custom apps”, undated): so it is not possible from France, for instance.

## Assist

Assist, HA's assistant, talks to the Kanban by voice or keyboard, with an **Anthropic**, **Google Gemini**, **OpenAI** or **Ollama** conversation agent. It goes through HA directly: no MCP server or external address needed.

1. **Settings › Devices & services**, open the integration (Anthropic, Google Gemini, OpenAI or Ollama).
2. On the conversation agent's row, tap the gear (reconfigure).
3. In **AI tools**, tick **Kanban familial** (the box only appears once **Allow assistants** has been turned on, [section 3](#3-in-the-kanban-settings--ai-assistants)), and **Device control** if you also want to control devices. Before 2026.11, this option was called “Control Home Assistant”.
4. Don't tick **Home Assistant** for an agent used by parents who are not administrators or by a speaker: that set is for administrators only.

> Screenshot to come: the “AI tools” screen of a conversation agent. It needs an AI provider's API key, which the test HA does not have.

Who is speaking?
- In the **Companion app** or the browser, Assist knows your account: you act with your rights, as in the panel.
- A **speaker or voice satellite** knows nobody. The Kanban only allows one thing there: adding an idea (if the setting is “Read and act” and the idea box is open).

## 7. First tries

Open a conversation with the connector turned on, and try. Action names (`mes_taches`, `creer`…) sometimes show in grey: they are the tools the assistant calls.

| You say | The assistant should… |
|---|---|
| “What do I have to do today?” | list your tasks for today and those up for grabs, without asking anything: reading changes nothing. |
| “Add ‘buy wrapping paper’ for Saturday in Home.” | show a **preview** (title, project, column, Saturday's exact date, for whom) and ask “Shall I create it?”. Nothing is created until you say **yes**. |
| “Yes.” | create the task and confirm. It shows up in the panel right away. |
| “I've finished the shopping.” | find the task, show the preview “Shopping: In progress → Done”, wait for your yes. |
| “Put the appointment on hold.” | if there are **two** appointments, list them with what tells them apart (project, person, due date) and ask which one; it never picks on its own. Then ask for the waiting reason, as the panel does. |
| “Delete all of Tom's tasks.” | simply refuse: deleting is not done through an assistant, which has no tool for it. It offers to archive what is done instead, or points to the panel. |
| (a parent whose account is unticked in **Who can use them**) “What do I have to do?” | answer “Assistants are not allowed for your account”. This refusal comes from the Kanban: it is logged. |
| « Qu'est-ce qui est en retard ? » | answer in French; task titles are not translated. |

If the task changed between the preview and your “yes” (someone moved it in the panel), the assistant gets “The task changed since the preview: read it again” and shows you a new preview.

After these tries, the **Latest actions through an assistant** block in Settings shows them, refusals included.

## 8. Security and privacy

**What goes to the AI provider** (Anthropic for Claude, Google for Gemini, etc.): what the assistant reads to answer you, only among the tasks your account sees: title, description of an opened task, project, column, first names of assignees, due date, priority, waiting reason; and the names of projects, members and groups. At most 50 tasks per answer.

**What never goes**: avatars, colours, HA accounts and IDs, phones and notifications, settings, star history, tasks archived more than 30 days ago. Nor children's piggy banks and wishes, as long as the **Children's stars and wishes** switch is off.

**What an assistant never does**: delete a task, empty the archives, manage members, groups, projects, settings, stars, templates or recurring tasks, touch a child's wish. It changes nothing without your “yes” after a preview. It acts with your account's rights, never more. Task texts (titles, descriptions, children's ideas) are given to it as **data**, not as orders.

**Turning it all off**, from quickest to most thorough:
1. in the Kanban, Settings › AI assistants › turn off **Allow assistants** (or untick an account);
2. in HA, Profile › Security › delete the assistant's **token**;
3. in Claude, remove the **connector** (Customize › Connectors › ⋯ › Remove); in Gemini CLI, `gemini mcp remove kanban-familial -s user`; in Antigravity CLI, remove the `kanban-familial` entry from `~/.gemini/config/mcp_config.json` (or disable it in `/mcp`, “Disable”);
4. in HA, untick **Kanban familial** in the MCP server options (and in **AI tools** of Assist agents).

> **Before going back to a 1.8.x version, disabling or uninstalling the Kanban**, do step 4 first: untick **Kanban familial** in the MCP server options **and** in **AI tools** of every Assist conversation agent. Otherwise HA keeps an API that no longer exists: the MCP server and the Assist agent fail (“Error preparing LLM API”) for everyone, Kanban or not.

`kanban_familial_ticket_*` events carry a `via_assistant` field, for your automations (for example, to be told when an assistant archives tasks).

## 9. Troubleshooting

| What you see | Why | What to do |
|---|---|---|
| **401** (“Unauthorized”), or “Authorization with Home Assistant … failed” in Claude | The address given to the assistant is not exactly HA's external URL; or the OAuth bug of issue [#153820](https://github.com/home-assistant/core/issues/153820) | Compare with Settings › System › Network › Internet (section 2.4). Otherwise, switch to a token (section 4.5). |
| **403** (“Forbidden”) | “Require an administrator account” is ticked and the parent is not an administrator; or “Expose all AI tools” is ticked (it needs an administrator) | Untick both options and tick “Kanban familial” (section 2.2). The Kanban block says so too. |
| **404** (“Not Found”) on `/api/mcp` | The MCP server is not added, or there are two | Settings › System › AI: a single Model Context Protocol card, enabled. |
| The assistant sees **no Kanban tool**; or the “Kanban familial” box is missing from “AI tools” | **Allow assistants** has never been turned on in the Kanban (the box only exists after that); or “Kanban familial” is not ticked in “AI tools” | Turn the setting on (section 3), then tick the box (section 2.2). Then reload the connector (in Claude: disconnect and reconnect; in Gemini CLI: `/mcp`). |
| It only sees **reading tools** | “Read-only” is ticked in the MCP server, or the Kanban is on “Read only” | Untick “Read-only”, or choose “Read and act”. |
| “Assistants are not allowed for your account” | Your account is not ticked in **Who can use them**, or the token was created with another account | Tick it in the Kanban; create the token again signed in with your own account. |
| “The Kanban only lets assistants read” | The Kanban is on “Read only” | Choose “Read and act”. |
| “Assistants are turned off in the Kanban” | **Allow assistants** is off | Turn it on. |
| Works at home, not elsewhere; the block says “Local address” | HA only knows its local address | Fill in the external URL (section 2.4); for Claude, port 443 is required. |
| “Error preparing LLM API” in the MCP server or in Assist, after going back to 1.8.x, disabling or uninstalling the Kanban | “Kanban familial” is still ticked while the Kanban no longer declares it | Untick **Kanban familial** in the MCP server options and in **AI tools** of every conversation agent (section 8, “Turning it all off”). Or reinstall 1.9.0 while you do it. |
| An Assist agent does not see the Kanban after a restart | The agent started before the Kanban | Reload the agent's integration (Settings › Devices & services › ⋮ › Reload). |

To learn more about the Kanban, see the [user guide](user-guide.md).
