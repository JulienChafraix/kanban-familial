# Kanban familial user guide

[Version française](guide-utilisateur.md)

[![Family Kanban in 30 seconds: the kids' tablet, a star arriving, a wish picked and the family board](../media/accroche-en.gif)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.7.0/presentation-en.mp4)

Videos: [presentation (2 min)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.7.0/presentation-en.mp4), [teaser (30 s)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.6.0/accroche-en.mp4).

Step by step: [how-to guides](../modes-operatoires/en/README.md), a short video and the steps in pictures for each task.

With an AI assistant (Claude, Gemini, Assist): [the connection guide](assistants-en.md).

This guide is for anyone who installs Kanban familial (the family Kanban) in their Home Assistant and uses it with their family. It follows the path of an installation: what the integration does, installing it, the first setup, then everyday life.

**The Kanban panel, wall card and notifications speak English and French** (Settings › Options › Language, section 3.6). This guide quotes the English labels. The screenshots still show the French interface, Home Assistant screens included: English screenshots will follow.

**Contents**

1. [What the integration does](#1-what-the-integration-does)
2. [Installation](#2-installation)
3. [First setup](#3-first-setup)
4. [Everyday use](#4-everyday-use)
5. [Kids](#5-kids)
6. [Recurring tasks](#6-recurring-tasks)
7. [The wall card](#7-the-wall-card)
8. [Home Assistant](#8-home-assistant)
9. [Permissions, FAQ and troubleshooting](#9-permissions-faq-and-troubleshooting)
10. [Talking to the Kanban with an assistant](#10-talking-to-the-kanban-with-an-assistant)

## 1. What the integration does

Kanban familial is a task board for the whole family, inside Home Assistant.

- **A five-column board**: **Ideas**, **To do**, **In progress**, **Waiting** and **Done**. Each task is a card that you drag from one column to the next.
- **Members, groups and projects.** Members are the parents and the children. Groups (Parents, Kids, Everyone…) let you hand a task to several people: the first one who takes it handles it. Projects sort the tasks: daily life, home, holidays, school, and the ones you create. The groups and projects created at installation have French names (Parents, Enfants, Tout le monde; Quotidien, Maison, Vacances, École): rename them in the settings if you like.
- **Views**: the whole board, one project, one person or one group. Everyone also has **My tasks**.
- **A kids mode** with big buttons, icons and avatars. Children suggest ideas and earn stars with helping-hand tasks.
- **A wall tablet and phones.** The tablet is a shared screen: each child touches their avatar before doing anything. Parents follow everything on their phone.
- **What Home Assistant sees**: one to-do list per project, sensors per member, a due-date calendar, actions and events for your automations.

![A parent's board, “All” view: five columns, tasks with their icons, owners and due dates](images/01-01-vue-globale.webp)

![The wall card on the tablet: a child has touched her avatar and sees her tasks](images/01-02-tablette-carte.webp)

<img src="images/01-03-telephone-mes-taches.webp" width="390" alt="A parent's phone: the In progress column, with the column tabs">

> **Good to know**
>
> - The Kanban interface (the panel, the card and the notifications) is **in English or French** (Settings › Options › Language, section 3.6).
> - Your data stays **in your Home Assistant**. The integration contacts no outside service, except for notifications, sent through the Companion app.
> - The first names in this guide (Claire, Marc, Léa, Tom, Inès) belong to a **fictional family**.

## 2. Installation

Step by step: [First set-up](../modes-operatoires/en/parents-01-premier-reglage.md).

### What you need

- Home Assistant **2026.11** or newer.
- A GitHub account, for the recommended installation through the Home Assistant Marketplace.
- Children do not need a Home Assistant account. Parents usually have one. The wall tablet will have its own.

### Install through the Marketplace

Since version 2026.11, Home Assistant includes the **Marketplace**, formerly HACS. Kanban familial is not in its catalog: you add its repository by link. You must be an administrator.

[![Open your Home Assistant instance and open a repository in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=JulienChafraix&repository=kanban-familial&category=integration)

This button opens your Home Assistant and offers to add the repository: it replaces steps 1 and 2.

1. Open **Settings › Marketplace**. The first time, accept the warning about community content.
2. Select **Add from link**, at the top right. In **GitHub link**, paste `https://github.com/JulienChafraix/kanban-familial`. Confirm with **Add**. If the Marketplace asks for the type (**Type**), choose **Integration**, then **Add** again.
3. The first time, the Marketplace asks you to connect to GitHub: without it, it does not add a repository. Select **Continue**, open the link, then enter the code shown. It asks for no access to your private repositories.
4. On the **Kanban familial** repository page, select **Install**. Check the version, then **Install** again. The Marketplace only offers published releases.
5. Restart Home Assistant. A repair reminds you (Settings › System › Repairs) and can restart for you.

Updates then show up in Settings › Updates (section 9.3).

### Install by hand

1. Download `kanban_familial.zip` from the [latest release](https://github.com/JulienChafraix/kanban-familial/releases/latest).
2. Create the folder `config/custom_components/kanban_familial/`.
3. Unzip the file into this folder. `manifest.json` must sit directly inside it.
4. Restart Home Assistant.

Do not copy the `custom_components/` folder at the root of the repository: it does not hold the integration, it is only there for the Marketplace.

### Add the integration

1. Open Settings › Devices & services.
2. Select **Add integration**.
3. Search for “Kanban”, then choose **Kanban familial**.
4. Confirm. The **Kanban** panel appears in the sidebar.

![The search for “Kanban” in “Add integration” (in French): Kanban familial, with its icon](images/02-01-ajouter-integration.webp)

The integration can only be added once. A second attempt says it is already configured.

## 3. First setup

Step by step: [First set-up](../modes-operatoires/en/parents-01-premier-reglage.md).

Everything is set in the panel's **Settings**: open the Kanban, then the ⚙ button (**Settings**), next to **+ New task**. Only parents see it. Tap a section's title to collapse or expand it; **Collapse all** and **Expand all** act on every section. On a phone, they start collapsed.

![The Kanban settings: recurring tasks, then members](images/03-01-parametres.webp)

### 3.1 Roles

- **Parent**: manages everything. Creates, edits, approves and sets things up.
- **Child**: suggests ideas, takes the tasks of their groups and moves their own tasks.
- **Shared screen**: the wall tablet. It has a child's permissions and acts on behalf of the child who touched their avatar.
- **Reader**: a non-administrator Home Assistant account linked to no member, or an account linked to an archived member. It sees the board but cannot change anything.

### 3.2 Members

1. In the **Members** card, select **+ Add a member**.
2. Type the first name.
3. Choose the role: **Parent** or **Child**.
4. Choose a colour and an avatar. Children who cannot read yet love the kawaii avatars.
5. For a parent, choose their **Home Assistant account** and their **Home Assistant person** (`person.…`). The account gives the parent their permissions. The person is used for notifications on their phone.
6. Select **Save**.

![A member's form: first name, role, colour, kawaii avatars, account and person](images/03-02-membre.webp)

Children have no account: they use the tablet.

A member who already has tasks cannot be deleted. Archive them instead (**Archive**): they disappear from the choices, and their history stays.

### 3.3 Groups

- **Parents**, **Enfants** (*Kids*) and **Tout le monde** (*Everyone*) already exist, under their French names. They fill themselves according to each member's role. Rename them if you like.
- **+ Create a group** adds a free group, for example “the older ones”.
- A task handed to a group is “up for grabs”: the first person who selects **I'll do it**, or **It's me!** on the tablet, becomes its owner (section 4.4).

### 3.4 Projects

1. In the **Projects** card, select **+ New project**, or an existing project to edit it.
2. Give it a name, an icon (**Search icons**) and a colour.
3. Choose the default type of its tasks: **Mandatory** (homework, music practice) or **Helping hand** (helping around the house). Only helping hands earn stars.

![A project's form: name, icon, colour and default type](images/03-03-projet.webp)

Each project has its own Home Assistant list: `todo.kanban_<project>` (section 8).

### 3.5 The shared screen (the wall tablet)

Step by step: [Set up the children's tablet](../modes-operatoires/en/parents-05-tablette.md).

1. Create a Home Assistant account for the tablet: Settings › People › **Add person**, with login allowed. This account must **not** be an administrator. Restrict its login to the local network: it is safer.
2. In the Kanban settings, **Shared screens** card: tick this account, then **Confirm**.

In the screenshot, the account being declared is called “Invité” (*Guest*): it is only an example, tick your tablet's account.

![The confirmation, for an example account called “Invité” (Guest): “Declare Invité a shared screen? It will have a child's rights…”](images/03-04-ecran-partage.webp)

An administrator can do the same in Settings › Devices & services › Kanban familial › **Configure**.

![The “Shared screens” setting in the integration options (in French)](images/03-05-options-integration.webp)

### 3.6 Options

[![Video (21 s): English or French](../media/clips/langue-en.webp)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.6.0/clip-langue-en.mp4)

Step by step: [Change the language](../modes-operatoires/en/parents-09-langue.md).

In the **Options** card of the settings:

| Option | Default | Effect |
|---|---|---|
| Language | Same as Home Assistant | The Kanban's language for the whole family (see below) |
| Work-in-progress limit | 3 per child | A child cannot have more tasks In progress. A parent can exceed it for them |
| Kids create tasks directly | no | Otherwise, what they add goes to Ideas |
| Idea box | yes | Everyone suggests, a parent approves or dismisses |
| Stars in kids mode | yes | A finished helping hand earns a star |
| Price of a wish written by a child | 5 stars | What a wish the child writes themselves costs (section 5.6) |
| Wishes offered by parents | the four previous wishes | The list children see first, each wish with its price (section 5.6) |
| Wishes per day and per child | no limit | How many wishes a child can make per day, for the family or for each child (section 5.6) |
| Done tasks visible for | 14 days | Then they move to the history (archived) |

Parent notifications have their own card (section 8.4).

**Language** is the first option. Only a parent changes it, and it applies at once to every open screen:

- **Same as Home Assistant** (default): each screen follows the language of its account's Home Assistant profile. French if that language is French, English otherwise. The tablet follows the profile of its own account. Notifications follow the Home Assistant system language (Settings › System › General), because the Kanban does not know each parent's profile;
- **Français** or **English**: the whole Kanban in that language, for the whole family, whatever the profile. Notifications too.

The language applies to the panel, the wall card, its editor and the notifications. Family data is not translated: the names of projects, groups, tasks and templates stay as you typed them. In English, a few detailed error messages from the integration are replaced by a more general one.

## 4. Everyday use

### 4.1 Views

[![Video (39 s): the board and its views](../media/clips/vues-en.webp)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.8.2/clip-vues-en.mp4)

At the top of the panel, the tabs switch views:

- **All**: the whole board.
- **By project**: one project, with a lane per person.
- **By person**: a group or chosen people, with a lane per member. The **Show** buttons choose who: **My tasks**, a group or members.

**My tasks** shows your tasks, and your groups' tasks that are up for grabs. On a large screen, it is the first **Show** button, in the By person view. On a phone, a list of views replaces the tabs, and **My tasks** is in it.

The **Filter** button, in every view, shows only the tasks you care about: by project, person, priority, due date (late, today, next 7 days, no date), type, label, or a word from the title. On a large screen, type the word in the search box at the top; in the “All” view, pick projects and people straight from the bar. Several choices within one criterion add up (high **or** normal), and criteria combine (high **and** late).

Active filters stay visible below the button. Tap one to remove it, or **Clear all**. “To check” and “To approve” always show everything. Switching views or reloading the page clears the filters.

The **Views** menu saves the current view under a name, with its filters (except the search word), to get it back in one tap. A pinned view shows up in the tabs.

On a large screen, select a column's title to collapse it into a narrow strip that keeps its name and number of tasks. You can still drop a task on it: it goes to the end of the column. A lane collapses the same way and shows the number of tasks in each column; expand it to move a task there. Each screen remembers your choices.

![The “All” view, with the Ideas and Done columns collapsed into narrow strips](images/04-08-colonnes-reduites.webp)

Kids mode and the wall card have neither the **Filter** button nor collapsible panels.

![The by-project view: the Maison (Home) project, one lane per person](images/04-01-vue-par-projet.webp)

### 4.2 Create a task

[![Video (26 s): create a task](../media/clips/creer-un-ticket-en.webp)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.6.0/clip-creer-un-ticket-en.mp4)

Step by step: [Create a task](../modes-operatoires/en/parents-02-creer-un-ticket.md).

1. Select **New task** at the top, or the **+** of a column.
2. Type the title.
3. Choose the project, then the owners (**Assigned to**) or a group.
4. If needed, add a due date, a time, a priority, labels and a description. The description accepts markdown: bold, lists, checkboxes.
5. Choose an **Icon**: an emoji or a Material Design icon. It shows next to the title, and large in kids mode.
6. Choose the **Type**: mandatory or helping hand.
7. Select **Save**.

![A new task's form, with the icon grid](images/04-02-fiche-creation.webp)

Select a task to open its form again. A parent can edit, archive or delete anything.

### 4.3 Drag and drop

Drag a task to another column, with the mouse or a finger. While you drag, the target column lights up. On a phone, the task's **Move to…** menu does the same.

![A task being dragged towards the In progress column](images/04-03-glisser.webp)

### 4.4 “It's me”: taking a group task

A task handed to a group says “up for grabs”. Select **I'll do it**, or **It's me!** on the tablet: you become its owner. Took it by mistake? **Give it back** returns it to the group, as long as it has not been started.

![A parent's “My tasks”, with a Parents group task up for grabs](images/04-04-c-est-moi.webp)

### 4.5 Waiting

When a task waits for something (a tradesman, an answer), move it to **Waiting**. The Kanban asks for the reason, which is mandatory, and an optional follow-up date.

![The “Put on hold” dialog: the reason and the follow-up date](images/04-05-attente.webp)

On the follow-up date, at 8 a.m., the task moves back to the top of its column, marked “to follow up”. Parents get a notification (section 8.4).

### 4.6 Done, then history

A finished task goes to **Done**. It stays there for the number of days set in the options (14 by default), then it is archived on the next morning run. Archived tasks stay in the history.

### 4.7 The phone

On a phone, the panel adapts: one tab per column, and the task form full screen. **Filter** opens a sheet at the bottom of the screen; **Show 3 tasks** closes it.

In **My tasks**, “To check” and “To approve” are collapsed to one line: the number and the names. Tap the title to expand them. A new idea changes the number without expanding the section.

<img src="images/04-07-telephone-filtrer.webp" width="390" alt="The “Filter” sheet, at the bottom of a phone screen">

<img src="images/04-06-telephone-fiche.webp" width="390" alt="A waiting task's form, full screen on a phone">

### 4.8 Task templates

[![Video (22 s): task templates](../media/clips/modeles-en.webp)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.6.0/clip-modeles-en.mp4)

Step by step: [Task templates](../modes-operatoires/en/parents-04-modeles.md).

Some chores come back with no fixed date: folded laundry waiting on the bed, setting the table, packing the school bag. A **task template** is a prefilled task that a parent adds with one tap, when needed. It never creates anything on its own, unlike a recurring task (section 6).

**An example.** The “Put away laundry” template gives one task to each child, due today before 7 pm, as a helping hand. When the laundry is folded, a parent taps **Templates**, then “Put away laundry”: a task lands in To do for each child.

- **The “Templates” button.** It sits in the panel header, next to “New task” (at the bottom of the screen on a phone). Only parents see it: not children, not the tablet, not the wall card.
- **One tap creates right away.** A message says what was done (“Put away laundry” added for Léa and Inès.) and offers **Undo** for 8 seconds. The new cards are highlighted, marked “from a template”. **Undo** only removes tasks that are still unchanged.
- **Choose…** changes, before creating, who gets it or the due date (today, tomorrow, none). The rest of the template stays as is.
- **No duplicates.** A child who still has an open task from the same template does not get a second one: “Tom already has one.” A group template creates nothing if the group already has its task.
- **Who gets it.** A template targets **each** chosen member (one task each), these members **together** (a single task), or a **group** (the first to say “It's me!” takes it). The due date (today, tomorrow, in N days) is computed when the template is added.

Templates are managed in **Settings › Task templates**: create, edit, reorder (drag the handle, or use the arrow keys), archive, delete. The “In plain words” box says what the template will do. Editing or deleting a template does not change tasks already created.

From a task's form, **Save as template** opens a new template's form, prefilled with the task's title, project, people, due date and icon.

Each template also has its own button in Home Assistant (section 8.1): for a dashboard, an NFC tag or Assist. A template's name is therefore visible in Home Assistant's states (it is the name of the `button.kanban_modele_*` entity) to every Home Assistant account, children included; but only a parent can press the button.

## 5. Kids

### 5.1 Kids mode

Step by step: [Set up the children's tablet](../modes-operatoires/en/parents-05-tablette.md).

Kids mode makes everything bigger: large buttons, icons, avatars, little text. It turns on by itself:

- on the shared screen (the tablet);
- on the view of the Enfants (*Kids*) group, or of children only.

In the panel, the **Kids mode** switch in the header turns it on or off. On the shared screen, you must **hold it for 2 seconds** to turn it off, so a child does not do it by accident. Each screen (browser, phone, tablet) remembers its own choice. A parent goes back to the automatic behaviour with **Back to automatic**.

The wall card has no switch: its `mode_enfants` option (`auto`, `oui` or `non`) decides (section 7.2).

In kids mode, tapping a card opens its preview, even on a parent's account: the edit form no longer opens. On the wall card, the preview does not offer **Edit in the Kanban** in kids mode either.

### 5.2 The tablet and “Who are you?”

Step by step: [Say who you are](../modes-operatoires/en/enfants-01-qui-es-tu.md).

On the shared screen, each child touches their avatar before doing anything. What they do next is recorded under their name.

![“Who are you?” on the tablet: one large avatar per child](images/05-01-qui-es-tu.webp)

After 2 minutes without a touch, the tablet goes back to “Who are you?”.

### 5.3 The kids' board

[![Video (21 s): the kids' tablet](../media/clips/tablette-en.webp)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.6.0/clip-tablette-en.mp4)

Step by step: [Take a task and finish it](../modes-operatoires/en/enfants-02-prendre-une-tache.md).

The child sees their tasks in large print, column by column, and their groups' tasks under “Who wants to do it?”.

- **Start** moves the task to In progress.
- **Done!** moves it to Done.
- **Not me** gives back a group task that has not been started.

The chosen child's lane (the child who touched their avatar, or the child linked to the account) comes first; the other children's lanes follow, in the usual order. The wall card in lanes does the same.

![The kids' board on the tablet, with the big buttons](images/05-02-tableau-enfants.webp)

At the work-in-progress limit, the buttons say **Finish a task first**. A finished helping hand shows “Well done! +1 star”.

![The limit reached and the “Well done! +1 star” message](images/05-03-limite-bravo.webp)

### 5.4 Ideas

Step by step: [Approve ideas and helping hands](../modes-operatoires/en/parents-06-valider.md) · [Suggest an idea](../modes-operatoires/en/enfants-03-proposer-une-idee.md).

1. The child selects **I have an idea**.
2. They choose an icon: an idea for going out, playing, cooking…
3. If they want, they tell it in a few words. An older person can help.
4. **Send**: the idea lands in the Ideas column.

![“I have an idea”: the icon grid](images/05-04-idee-pictos.webp)

Parents see the **To approve** button in the header. The **Ideas to approve** screen lets them say yes (the card moves to To do) or no (it is dismissed).

<img src="images/05-06-idees-a-valider.webp" width="390" alt="“Ideas to approve” on a parent's phone">

### 5.5 Mandatory or helping hand

- A **mandatory** task (homework, music practice) carries a pin, “must do”. It earns no star.
- A **helping hand** carries a star, visible even before it is taken. It earns a star for the child who finishes it.

Only parents choose a task's type.

### 5.6 Stars and wishes

[![Video (25 s): wishes](../media/clips/envies-en.webp)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.8.2/clip-envies-en.mp4)

Step by step: [Offer wishes](../modes-operatoires/en/parents-07-envies.md) · [My stars and my wishes](../modes-operatoires/en/enfants-04-mes-etoiles.md).

- Each finished helping hand earns the child a star. A task done by two children earns one for each.
- **My stars** shows the child's piggy bank and what it can buy.
- A **wish** is paid for in stars. The stars are set aside when the child asks, taken when a parent says yes, and given back otherwise.

**On the child's side.** **Make a wish** (under the piggy bank) and **Pick a wish** (in “My stars”) open **Pick a wish**: the wishes the parents have planned for this child, from cheapest to most expensive.

![“Pick a wish”: the piggy bank and the wishes parents suggest](images/05-05-mes-etoiles.webp)

- A wish within reach is bright: the child taps it, sees its price in stars, then taps **I'm asking for it!**. The screen says **Asked!** and the wish shows **Requested** until the answer.
- A wish that costs too much is greyed out. The missing stars are dotted, with “3 more”: nothing to read to understand.
- At the bottom, **I have another wish** lets the child write their own, at the price of a written wish (5 stars, adjustable).
- If no wish is planned for this child, the same buttons go straight to writing, as before.

A requested wish keeps its title and price, even if a parent changes them afterwards.

**On the parent's side.** In the settings, **Options** card, Stars block, the **Wishes offered by parents** section holds the list:

- **+ Add a wish**: a one-tap idea, or a picture and a title; the price (from 1 to 50 stars); **For whom** (all children, or some); **Once only** if the wish should leave the list once granted;
- **−** and **+** change a wish's price; tapping it opens it for editing; **Remove** takes it off the list, **Undo** puts it back in its place;
- the handle changes the order (with the mouse, a finger, or the keyboard arrows). At equal price, children see this order;
- under the list, a summary says what each child sees.

After the update, the list holds the four previous wishes, at the same price. Emptied, it lets children write their wish straight away.

**Limiting wishes per day.** Right after the list, **Wishes per day and per child** sets how many wishes a child can make in a day: **No limit** (default), or from 1 to 10. **For each child**, keep **Same as the family** or choose another limit; the child's own limit wins. **In short** sums up what applies to each one.

- Every wish counts, picked from the list or written. Ideas stay free, with no limit.
- **Not now** frees the place: the child can ask for something else. A granted wish counts until the end of the day.
- The count starts again at midnight. Unused wishes are not added to the next day.
- Lowering the limit does not remove wishes already made.

On the tablet, the child sees one heart per allowed wish: full if it is still available, empty if it has been used. When none are left, a moon and “That's all for today, come back tomorrow!” appear, and the wishes wait. Without a limit, the child's screens do not change.

On the phone, the **Wishes** button in the “To approve” block of “My tasks” (or of the “Ideas to approve” screen) opens the **Wishes** screen: the requested wishes, to answer **Yes** or **Not now**, then the list sorted by price as on the tablet. **Manage** leads to the settings; **Add a wish** opens a short form, with **Undo** in the message that follows.

In the settings, the **Piggy banks** card shows each child's balance and history. **Correct** adds or removes stars, with a reason.

![The “Piggy banks” settings card](images/05-07-tirelires.webp)

### 5.7 Helping hands to check

[![Video (20 s): helping hands to check](../media/clips/etoiles-a-verifier-en.webp)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.6.0/clip-etoiles-a-verifier-en.mp4)

Step by step: [Approve ideas and helping hands](../modes-operatoires/en/parents-06-valider.md).

For a chosen child, a parent checks the helping hand first: the star only arrives when they approve. It helps with a child who moves their tasks to Done a little too fast.

**The setting.** Settings › Stars › **Helping hands to check**: one box per child, unticked by default. Only a parent can tick it. Unticking a child does not settle what is already waiting: the “N waiting” badge reminds you.

![The “Helping hands to check” setting, one box per child](../../developpement/frontend/captures/P3-g/parametres-verification.png)

**What the child sees.** When they move a helping hand to Done (on the tablet, with their own account, or in kids mode on a parent's phone), the star stays grey, with “Mum or Dad will check”. “+N” next to the piggy bank counts the stars that are waiting; they are not in the balance yet.

![The waiting star and “Mum or Dad will check”](../../developpement/frontend/captures/P3-g/enfants-attente.png)

**What does not change.**
- A child who is not ticked gets the star straight away, as before.
- A task a parent moves to Done themselves (outside kids mode), or that an automation moves there, gives the star straight away.
- A mandatory task, a wish, or stars on pause: nothing waits.
- On a task shared by several children, only the ticked children wait; the others get their star straight away.

**Approve or say “Not yet”.** A parent sees the **To check (N)** button at the top of the panel; the card carries a dotted grey star and an hourglass, in every view.

![The “To check” button and a waiting card, in the global view](../../developpement/frontend/captures/P3-g/globale-attente.png)

- **Approve**: the star arrives, once.
- **Not yet**: the card goes back to To do, without a star. An optional note (“the glasses are missing”) shows on the child's card, with the parent's avatar, and a “to redo” badge. When the child does it again, it waits again. A child on the same task who is not ticked loses the star they already had, as when a task leaves Done.

You decide from the “To check” list, from the task's form or from the notification (section 8.4).

![The “To check” list on the phone](../../developpement/frontend/captures/P3-g/mobile-a-verifier.png)

**Good to know.**
- Moving the card out of Done, archiving it, removing the child or making them a parent drops the wait, without a star.
- A waiting card is never archived automatically: it stays in Done until someone decides.
- Stars on pause: you can no longer approve (what waits keeps waiting), but “Not yet” still works.
- Recurring task set to “On the day, not before”: “Not yet” on the last card stops waiting for the next one; the series starts again when this card is done. If the task is set to “It disappears the next day”, the card sent back stays at least until midnight.
- In kids mode, the “To check” button is hidden, and tapping a card opens its preview, never the form. The wall card has no approval button.
- On a parent's phone, a single tap on the switch leaves kids mode: holding it for 2 seconds only applies on the tablet. A child could therefore leave kids mode and approve by themselves. The check relies on the parent who lends their phone keeping an eye on it.
- In kids mode, a parent keeps deliberate ways out: **+ New task**, the **Settings** and, on the wall card, **Open the Kanban**. A task this account creates directly in Done gives the star straight away.

## 6. Recurring tasks

[![Video (36 s): recurring tasks](../media/clips/taches-recurrentes-en.webp)](https://github.com/JulienChafraix/kanban-familial/releases/download/v1.7.0/clip-taches-recurrentes-en.mp4)

Step by step: [A recurring task](../modes-operatoires/en/parents-03-tache-recurrente.md).

A task that comes back (taking out the bins, changing the sheets) is set up once. When a card is done, the Kanban prepares the next one. By default, it only appears on the planned day, at midnight or at the chosen time: nobody can do it ahead of time.

1. In a task's form, **Repeat** section, choose **Every day**, **Every week** or **Every month**.
2. Set the interval and the days (for example Monday and Thursday).
3. Choose the basis:
   - **On fixed dates**: the card comes back on the planned dates, even if the previous one was done late;
   - **After it's done**: the card comes back N days, weeks or months after it was done.
4. Choose **Who does it each time**: **Take turns**, **All together** or **First to take it** (a group).
5. Choose **When does the card appear?**:
   - **On the day, not before** (the default): the next card does not exist before its day;
   - **As soon as the previous one is done**: the next card is created at once and waits on the board until its day.

   Under **On the day, not before**, the optional **From** field sets the time at which the card appears that day. Empty, it appears from midnight; **Clear** removes the time. The **Due before** time (the due time) cannot be earlier.
6. Choose what happens **If it isn't done in time?**:
   - **It stays, late** (the default): the next one waits until it's done;
   - **It disappears the next day**: it is archived as not done, and the next one comes on its day.
7. Choose when it **Ends**: never, on a date, or after a number of times.
8. The summary and the next three dates appear. Select **Save**. If the first date is later, the form says so: “The first card will appear on …” (or “… today at 17:30” if the appearance time has not passed yet).

![The form's “Repeat” section: “On the day, not before”, “From” 18:00, “If it isn't done in time?” and “Due before” 20:00](images/06-01-repeter.webp)

A recurring card carries the “Recurring task” icon. Its preview shows its number and the date of the next one.

![A recurring card's preview: “card no. 1 · Next”](images/06-02-carte-recurrente.webp)

With **On the day, not before**, the next card is nowhere before its day: not on the board, not on the tablet, not in Home Assistant's lists and calendar. It is born at midnight, or at its appearance time, for whoever's turn it is that day. Meanwhile, the last card done, the preview and the settings show “Next: Thu 10 Dec, Léa (appears that day)”, or “Next: Thu 10 Dec at 17:30, Léa (appears that day)” with a time. To change the task in the meantime, open its last card (Done column, or **Open the last card** in the settings); **Also recalculate the next card** applies the new rule to its date, and the preview shows that new date as soon as the box is ticked. For a task repeated “after it's done”, the date counts from the day the last card was done. If the last card was moved back to in progress, it is still the next card whose date changes, not that one.

- Example: “Close the shutters”, every day, **From** 17:30 and **Due before** 18:00. Before 17:30, the card does not exist, even if a child finished yesterday's; at 17:30, it appears by itself for whoever's turn it is.
- **A late card that stays blocks the next one.** With **It stays, late**, there is only ever one card at a time: if nobody closed the shutters yesterday, yesterday's card stays, and today's only appears once the first one is done. That is what you want for a task to catch up on, such as changing the sheets.
- For the shutters, choose **It disappears the next day** instead: at midnight, yesterday's card is archived as not done, and today's appears at 17:30 for the next person. Nobody gets a star for the removed card, and the turn moves on. Its **Due before** time makes no difference: the card stays until midnight.
- A card in **Done** is never removed. A late card reopened during the day (“Not yet”, moved out of Done, unarchived) stays until midnight, so there is time to do it again. A card whose due date is cleared stays too.
- Choosing **It disappears the next day** while a card is already late removes it when you save; the form says so: “The late card (…) will disappear right away.”
- With **After it's done**, the period after a removed card counts from its due date, since it was not done.
- The form's history counts the removed cards: “Done 14 times already · Not done 2 times”.
- If Home Assistant was stopped at midnight, the overdue card is removed at restart. A single card replaces it, for today or for the next date, even after several days off.
- If it is a parent's turn, they get a notification when the card appears (8 am or later; before 8 am, at 8 am); children do not get notifications (section 8.4).
- If Home Assistant was stopped on the planned day, the card is born at restart, with its planned date: it is therefore late (with **It disappears the next day**, it takes today's date or the next one). There is only one, even after several days off. Likewise, if Home Assistant was stopped at the appearance time, the card appears at restart.
- Changing or clearing the time of a card expected today makes it appear at once if the new time has already passed; a later time makes it wait.
- Switching to **As soon as the previous one is done** creates the expected card at once. Switching to **On the day, not before** leaves in place a card already created for later.
- Deleting or archiving the open card creates the next one, or schedules it for its day. To stop repeating the task, choose **Stop repeating**.
- **Stop repeating** keeps the open card. No further cards are created.
- **Resume repeating** creates a card again if there is none left.
- The **Recurring tasks** settings card lists every rule: active, stopped or finished.
- A rule with no card on the board (it is waiting for its card, or it is stopped or finished) opens with **Edit the rule**, in this settings card: you can change the title, project, icon, type, description, labels and repeat there, without waiting for the card to appear.

![The “Recurring tasks” settings card](images/06-03-taches-recurrentes.webp)

## 7. The wall card

The `custom:kanban-familial-card` card puts the Kanban on a dashboard. It is made for the wall tablet, but parents can use it too.

### 7.1 Adding it

Step by step: [Set up the children's tablet](../modes-operatoires/en/parents-05-tablette.md).

1. Open a dashboard, then **Edit dashboard**.
2. **Add card**, then search for “Kanban familial”.
3. Set it up in the visual editor, then **Save**. The editor follows the Kanban's language.

There is no resource to declare: the integration loads the card by itself.

![The card's visual editor, in Home Assistant](images/07-01-editeur-carte.webp)

### 7.2 Options

| Option | Values | Default | Effect |
|---|---|---|---|
| `titre` (*title*) | text (60 characters at most), or `""` | `Kanban` | The card's title |
| `vue` (*view*) | `depart`, `globale`, `projet`, `personne` | `depart` | The starting view. `depart` (*start*): My tasks for a parent, the Enfants (*Kids*) group on the shared screen |
| `projets` (*projects*) | project IDs | all | The projects shown |
| `membres` (*members*) | member IDs | none | `personne` view: the lanes |
| `groupe` (*group*) | a group ID | none | `personne` view: the group |
| `regroupement` (*grouping*) | `aucun`, `projet`, `personne` | `aucun` | `globale` view: lanes |
| `colonnes` (*columns*) | among `idee`, `a_faire`, `en_cours`, `en_attente`, `fait` | all five | The columns shown |
| `mode_enfants` (*kids mode*) | `auto`, `oui`, `non` | `auto` | `auto`: on for the shared screen and the kids' view |
| `disposition_enfants` (*kids layout*) | `un_enfant`, `couloirs` | `un_enfant` | On the tablet: one child at a time, or all children in lanes |
| `taille` (*size*) | `confortable`, `compacte` | `confortable` | The density |
| `retour_auto` (*auto return*) | 1 to 30 minutes | `2` | Without a touch, the card goes back to its view, and to “Who are you?” on the tablet |
| `vue_enregistree` (*saved view*) | text (40 characters at most) | none | For information only: the name of the saved view whose settings the editor copied. The editor writes and clears it by itself; it does not change the display |

IDs are the Kanban's own: `maison`, `quotidien`, `enfants`… They do not change when you rename things.

```yaml
# The wall tablet: the kids' board, one child at a time.
type: custom:kanban-familial-card
titre: Nos tâches
vue: depart
mode_enfants: auto
disposition_enfants: un_enfant
retour_auto: 2
```

```yaml
# A parent's dashboard: home and daily life, grouped by project.
type: custom:kanban-familial-card
titre: Maison
vue: globale
projets: [maison, quotidien]
regroupement: projet
colonnes: [a_faire, en_cours, fait]
mode_enfants: non
taille: compacte
```

![A parent's card: home and daily life, grouped by project, compact size](images/07-02-carte-parent.webp)

### 7.3 Recommended tablet setup

- A dashboard with the **sections** view, opened with the shared screen's account.
- In that account's profile, hide the sidebar.
- To keep the screen on, a kiosk app such as Fully Kiosk Browser does the job. The Home Assistant “Fully Kiosk Browser” integration can then turn the screen off at night and back on in the morning, with an automation.

### 7.4 What the card does not do

- A parent does not create tasks from the card. **Open the Kanban** leads to the panel, and a task's preview offers **Edit in the Kanban** (outside kids mode).
- A child can suggest an idea from the card, in kids mode.
- In the editor's preview, the card is read-only.

## 8. Home Assistant

### 8.1 Entities

All entities sit under one “Kanban” device.

| Entity | Content |
|---|---|
| `todo.kanban_<project>` | One to-do list per project. Adding creates a task (or an idea, depending on permissions); checking moves it to Done; removing archives it |
| `sensor.kanban_<member>_a_faire`, `_en_cours`, `_en_retard`, `_fait_semaine` | The number of each member's tasks to do, in progress, late and done this week; the `titres` attribute gives the titles |
| `sensor.kanban_<child>_etoiles_semaine` | The stars a child has earned since Monday. The `en_attente` (*waiting*) attribute gives their stars waiting for a parent's check (section 5.7); they do not count in the state |
| `sensor.kanban_a_verifier` | The number of helping hands to check (section 5.7); the `titres` attribute gives the titles, oldest first |
| `calendar.kanban_echeances` | The tasks' due dates |
| `button.kanban_modele_<name>` | One button per active task template (section 4.8). Pressing it adds the template, like a tap in the panel. The `modele_id` attribute gives the template's ID |

![The Kanban device and its entities](images/08-01-entites.webp)

![The “Kanban Maison” list in the To-do lists panel](images/08-02-liste-todo.webp)

![The due dates in the Home Assistant calendar](images/08-03-calendrier.webp)

The lists are called “Kanban Maison”, “Kanban Quotidien”… To say “the Home list” to Assist, add an alias: open the entity, then Settings › Voice assistants › **Aliases**. By voice, Assist can only add an idea.

**Template buttons.** Renaming a template renames its button, but its `entity_id` stays the same: your automations keep working. An archived template loses its button; once unarchived, it gets it back with its name, area and aliases. Only a parent (or an automation) can press it: a press from the tablet or a child's account is refused. For a dashboard button:

```yaml
type: button
entity: button.kanban_modele_ranger_son_linge
name: Ranger son linge
tap_action:
  action: perform-action
  perform_action: button.press
  target:
    entity_id: button.kanban_modele_ranger_son_linge
```

> **Warning.** Home Assistant records the time of the press in the button's state before the Kanban checks permissions: a refused press changes that state too. To react to an added template, trigger on the `kanban_familial_ticket_created` event with its `modele_id` (section 8.3), not on the button's state.

### 8.2 Actions

| Action | Fields | Effect |
|---|---|---|
| `kanban_familial.create_ticket` | `titre` (*title*) and `projet` (*project*), both required, `description`, `statut` (*status*), `assignes` (*owners*), `groupe` (*group*), `priorite` (*priority*), `echeance` (*due date*), `heure_echeance` (*due time*), `etiquettes` (*labels*), `picto` (*icon*), `nature` (*type*), `reference` | Creates a task, in To do by default. With a `reference`, a repeated call creates no duplicate (section 8.7); refused in an automation. Can return `ticket_id`, `statut` and `deja_cree` (*already created*) |
| `kanban_familial.move_ticket` | `ticket_id`, `statut` (both required), `motif` (*reason*), `relance_le` (*follow up on*) | Moves a task. The reason is required for Waiting |
| `kanban_familial.assign_ticket` | `ticket_id` (required), `assignes`, `groupe` | Changes the owners or the group |
| `kanban_familial.archive_done` | `jours` (*days*), `projet` | Archives tasks done more than N days ago |
| `kanban_familial.appliquer_modele` (*apply template*) | `modele` (required: the template's button, ID or name), `membres`, `echeance` (`aucune`, `aujourd_hui`, `demain`, `dans_n_jours`), `jours` (with `dans_n_jours`) | Adds a task template. `membres` and `echeance` replace the template's for this time only. Can return the result |
| `kanban_familial.verifier_coup_de_main` (*check a helping hand*) | `ticket_id` and `decision` (`valider` to approve or `pas_encore` for not yet), both required, `mot` (*note*, with `pas_encore` only, 200 characters at most) | Approves a waiting helping hand (section 5.7), or sends it back to To do with a note. Can return `ticket_id`, `statut` and `gagnants` (the children who got a star) |
| `kanban_familial.mes_taches` (*my tasks*) | none | Reads the open tasks of the member linked to the calling account, without changing anything (section 8.7). The response is required. Refused in an automation |

Projects, members and groups can be named by their ID or by their name (`quotidien`, `enfants`). The action names and fields are translated in Home Assistant's automation editor.

With `response_variable`, `appliquer_modele` returns the created tasks (`ticket_ids`), the members skipped because they already have one (`membres_sautes`) and a plain-language `message`, in the language of the notifications (section 8.4), ready for a notification or an announcement:

```json
{"modele_id": "linge", "ticket_ids": ["…"], "membres_sautes": ["tom"],
 "tickets_existants": ["…"], "message": "“Ranger son linge” added for Léa. Tom already has one."}
```

### 8.3 Events

| Event | When |
|---|---|
| `kanban_familial_ticket_created` | A task is created |
| `kanban_familial_ticket_moved` | A task changes column |
| `kanban_familial_ticket_assigned` | Its owners or group change |
| `kanban_familial_ticket_archived` | A task is archived |
| `kanban_familial_ticket_reminder` | A waiting task reaches its follow-up date |
| `kanban_familial_ticket_review` | A helping hand starts waiting for a parent's check, or that wait ends (section 5.7) |

Each event carries `ticket_id`, `titre`, `projet`, `statut`, `assignes`, `groupe` and `acteur` (*who did it*). `_moved` adds `ancien_statut` (*previous status*); `_assigned` adds `anciens_assignes`, `ancien_groupe` and `pris_par` (*taken by*); `_reminder` adds `motif` and `relance_le`; `_created` adds `cree_par`, `cree_par_systeme`, `recurrence_id`, `occurrence` and `modele_id` (the template the task came from, null otherwise); `_archived` adds `retiree` (*removed*: true if a recurring task's card was removed without being done, section 6).

`_review` adds `etape` (*step*), `enfants` (the children who wait), `gagnants` (those who get the star on approval) and `mot` (the note sent with “Not yet”). `etape` is:
- `a_verifier`: the child moved the helping hand to Done;
- `validee`: a parent approved;
- `refusee`: a parent said “Not yet”;
- `abandonnee`: the wait ended without a decision (card moved out of Done, archived, child removed).

The card of a recurring task set to “On the day, not before” is born at midnight, or at its appearance time (“From” field): its `_created` is fired at that moment, at night if there is no time. An automation that announces it out loud should add a time condition, or trigger on the `sensor.kanban_<member>_a_faire` sensor.

With “It disappears the next day”, the removal also happens at midnight: `_archived` is fired at night, and the `_a_faire` and `_en_retard` sensors change at that moment. A morning automation therefore no longer sees the previous day's card. Just before the removal, `_en_retard` can briefly go to 1: an automation on this sensor should wait a few minutes (`for:`) before reacting.

### 8.4 Parent notifications

Step by step: [Notifications on the phone](../modes-operatoires/en/parents-08-notifications.md).

The video in section 5.7 shows the notification of a helping hand to check, then its approval.

Parents get notifications on their phone, through the Home Assistant Companion app:

- a task is handed to them (or to their group, if nobody has taken it yet);
- a child has finished a task;
- a helping hand is waiting for their check (section 5.7);
- an idea is waiting for approval;
- a waiting task reaches its follow-up date;
- a recurring task comes back to them. The notification is sent when the card appears, if it is 8 am or later; a card born before 8 am (at night, or with an early appearance time) is announced at 8 am.

Notifications are in the language chosen in the options (section 3.6). With “Same as Home Assistant”, they follow the Home Assistant system language: French if it is French, English otherwise.

In the settings, the **Parent notifications** card sets each type for the whole family, then for each parent. **Send a test** checks that a phone receives them. The Kanban finds the phones through the parent's person (`person.…`) and account.

![The “Parent notifications” settings card](images/08-04-notifications.webp)

**The “To check” notification.** It replaces “Task finished” for that task: “Kanban · To check”, for example “Inès finished “Empty the dishwasher”: to check.”. Tapping it opens the “To check” list. It has two buttons:
- **Approve**: the phone asks to be unlocked, then the star arrives, without opening the panel;
- **Not yet**: opens the panel on the “Not yet” form, to write a note.

Once a decision is made, by any parent and by any means, the notification is cleared on every parent's phone. The Approve button of an old notification (the task has been done again since) settles nothing. A phone linked to a child's account or to the tablet's cannot approve anything.

A parent who turns off “A helping hand is waiting for my check” but keeps “A child finished a task” gets the usual message, without buttons. The buttons and the clearing need a `notify.mobile_app_…` service; a `notify.…` entity gets the text only.

### 8.5 Three automation examples

**The laundry.** When the washing machine has finished, a task for the children:

```yaml
automation:
  - alias: "Kanban – étendre le linge"
    triggers:
      - trigger: state
        entity_id: sensor.lave_linge_etat
        to: "termine"
    actions:
      - action: kanban_familial.create_ticket
        data:
          titre: "Étendre le linge"
          projet: quotidien
          groupe: enfants
          echeance: "{{ now().date() }}"
```

1. Replace `sensor.lave_linge_etat` and `termine` with your washing machine's sensor and state.
2. The task “Étendre le linge” (*Hang out the laundry*) lands in To do, up for grabs for the Enfants (*Kids*) group, due today.
3. It is marked “Created by an automation”.

**Well done.** When a task moves to Done, a light flashes green:

```yaml
automation:
  - alias: "Kanban – bravo"
    triggers:
      - trigger: event
        event_type: kanban_familial_ticket_moved
        event_data:
          statut: fait
    actions:
      - action: light.turn_on
        target:
          entity_id: light.salon
        data:
          color_name: green
          flash: short
```

**The laundry basket's NFC tag.** A parent taps their phone on the tag stuck to the basket: the “Ranger son linge” template is added, then a notification says what was done.

```yaml
automation:
  - alias: "Kanban – laundry basket"
    triggers:
      - trigger: tag
        tag_id: panier-a-linge
    actions:
      - action: kanban_familial.appliquer_modele
        data:
          modele: button.kanban_modele_ranger_son_linge
        response_variable: resultat
      - action: notify.mobile_app_telephone_de_claire
        data:
          message: "{{ resultat.message }}"
```

1. Create the tag in Settings › Tags, then replace `panier-a-linge` with its ID.
2. Replace `notify.mobile_app_telephone_de_claire` with the phone to notify.
3. A scanned tag runs the automation without a user: anyone can scan it (section 8.6).

A waiting task that reaches its follow-up date moves to the top of its column, marked “to follow up”:

![A “to follow up” task at the top of the Waiting column](images/08-05-a-relancer.webp)

### 8.6 Automation safety

An action started by an automation acts **as the system**, with a parent's permissions.

> **Warning.** Running an automation (`automation.trigger`) is not restricted to administrators. A non-parent account, such as the tablet's, can run an automation written by a parent: it then acts with a parent's permissions. A Kanban automation that other accounts can trigger must therefore not trust its variables or its trigger.

The same goes for a template button **exposed to Assist**: on a voice satellite, the sentence arrives without a user, so anyone in the room can add the template. Buttons are not exposed to Assist by default; only expose one if that suits you.

### 8.7 Calling the Kanban from an app

An app, for example on your phone, can hand an idea to the Kanban and show your tasks. It uses Home Assistant's REST API with a token from **your** account: the Kanban applies your permissions. In the examples, the home address is `https://kanban.example.com` and the token is written `<TOKEN>`: replace them with yours.

> **Warning.** A long-lived access token gives **all** the permissions of its account in Home Assistant (lights, locks, settings…), not just those of the Kanban, and it lasts 10 years. Create it with the parent's account, preferably a non-administrator one, one per app. Never share it. If the phone is lost, delete it at once (your profile › Security): see the [assistants guide](assistants-en.md#45-the-fallback-a-long-lived-access-token).

**Read your tasks.** `mes_taches` (*my tasks*) changes nothing and has no fields:

```http
POST /api/services/kanban_familial/mes_taches?return_response
Host: kanban.example.com
Authorization: Bearer <TOKEN>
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

- `taches` (*tasks*): your To do, In progress and Waiting tasks, in board order. `statut` is `a_faire`, `en_cours` or `en_attente`. `echeance` (*due date*) and `heure_echeance` (*due time*, in Home Assistant's time) can be `null`. `en_retard` means overdue.
- Ideas, group tasks nobody has taken and wishes, even granted ones, are not included.
- `projets` and `groupes`: the active projects, and your active groups. A task can name an archived project that is missing from `projets`.
- `contrat` (*contract*) only changes if the response is no longer compatible. A key can be added without changing it.

**Create without duplicates.** Give each idea a unique `reference`, for example a UUID, 1 to 64 characters long. If the connection drops, send the same request again: the task is not created twice.

```http
POST /api/services/kanban_familial/create_ticket?return_response
Host: kanban.example.com
Authorization: Bearer <TOKEN>
Content-Type: application/json

{"titre": "Réserver le camping", "projet": "vacances", "statut": "idee", "reference": "idee-0001"}
```

The response (`service_response`) to the first call, then to the same call repeated after the idea was approved:

```json
{"ticket_id": "9c0d1b8e4f7a9c0d3f2a9c0d1b8e4f7a", "statut": "idee", "deja_cree": false}
{"ticket_id": "9c0d1b8e4f7a9c0d3f2a9c0d1b8e4f7a", "statut": "a_faire", "deja_cree": true}
```

- The existing task is returned as it is now, even if it was moved, renamed or archived. The content of the new call is ignored: do not use the same reference for two ideas.
- A reference only counts for the account that gave it. It goes away with the task if you delete it: a new call then creates another one.
- A reference is not a secret: like the data of any action, Home Assistant puts it in its internal `call_service` event. Put nothing personal in it.
- Name the project by its **ID** (`id`), which never changes, rather than by its name.

**`?return_response`** is required for `mes_taches`, optional for `create_ticket`, and refused by actions without a response, such as `move_ticket`.

| Code | What happened |
|---|---|
| 200 | Done, or the task already existed |
| 400 | Request refused: missing permissions (including an account linked to no member), unknown project, member or group, invalid field or date, `?return_response` missing or not allowed, Kanban not loaded or too old |
| 401 | Token missing, wrong or deleted |
| 500 | The Kanban cannot do it right now, for example the idea box is closed for a child |

An error message, when there is one, is meant to be read, in French or in English depending on the case: an app must not rely on its text.

## 9. Permissions, FAQ and troubleshooting

### 9.1 Who can do what

| Action | Parent | Child (linked account) | Tablet (on behalf of a child) | Reader | Automation | Assist | Add-ons |
|---|---|---|---|---|---|---|---|
| See the board | yes | yes | yes | yes | yes (entities) | yes (lists) | yes |
| Create a task | yes | if the option is on | if the option is on | no | yes | no | no |
| Suggest an idea | yes | yes (idea box open) | yes (idea box open) | no | yes | yes (idea box open) | no |
| Read their own tasks with an action (`mes_taches`) | yes (linked account) | yes | no | no | no | no | no |
| Move their own tasks | yes | yes (work-in-progress limit) | yes (work-in-progress limit) | no | yes | no | no |
| Move any task | yes | no | no | no | yes | no | no |
| Take and give back a group task | yes | yes | yes | no | yes | no | no |
| Approve or dismiss an idea | yes | no | no | no | yes (by moving it) | no | no |
| Edit a task's form | yes | no | no | no | partly (actions) | no | no |
| Manage members, groups, projects and settings | yes | no | no | no | no | no | no |
| Suggest a wish | no | yes | yes | no | no | no | no |
| Manage offered wishes | yes | no | no | no | no | no | no |
| Choose the daily wish limit | yes | no | no | no | no | no | no |
| Adjust stars | yes | no | no | no | no | no | no |
| Task templates (add, manage) | yes | no | no | no | yes (action, button) | yes (exposed button) | no |
| Approve a helping hand, or say “Not yet” | yes (panel, form, notification) | no | no | no | yes (action) | no | no |
| Choose the children whose helping hands are checked | yes | no | no | no | no | no | no |

The “Child (linked account)” column only applies to a child linked to an account before the interface stopped allowing it: today, only a parent is linked to an account. A child without an account acts through the tablet: see the “Tablet” column.

A Home Assistant administrator who is linked to no member has a parent's permissions. The integration checks every action: the panel hides what is not allowed, and the server refuses it anyway. In kids mode, the panel announces that refusal with a gentle message:

![On the tablet, the server refuses a fourth In progress task, and the panel shows “Finish a task first”](images/09-01-refus.webp)

### 9.2 Frequently asked questions

**The notification arrives without a link to the task.**
Two phones have the same name in Home Assistant (same model, app reinstalled). Rename the device in the Companion app, or delete the old `mobile_app` integration entry of the reinstalled app.

**The panel has disappeared for a parent.**
An administrator may have restricted it to administrators. Remove that restriction: the tablet and non-administrator parents need it. The card is still displayed.

**“Unknown element” is shown instead of the card.**
Home Assistant may be in safe mode: no custom module is loaded, the panel stays available. Otherwise, reload the page without the cache, or clear the Companion app's cache.

**An emoji looks wrong on the tablet.**
Emojis come from the device's font. An old tablet draws them differently, or not at all. Choose an icon (`mdi:…`) instead: it looks the same everywhere.

**“Finish a task first” is shown.**
The child has reached the work-in-progress limit (3 by default). They finish a task, or a parent changes the limit in the options.

**“That's all for today, come back tomorrow!” is shown.**
The child has made all their wishes for the day. They can make more tomorrow, or a parent answers **Not now** to a request, or changes the limit in the options (section 5.6).

**“I have an idea” has disappeared.**
The idea box is closed. Open it again in the options.

**A member cannot be deleted.**
They have a history. Archive them: they disappear from the choices, and you can reactivate them later.

**A child's star sensor is visible to everyone.**
In Home Assistant, every account can read every entity. `sensor.kanban_<child>_etoiles_semaine` only gives the week's total. If that bothers you, disable the entity.

**Is there an English interface?**
Yes. The panel, the wall card and the notifications exist in English and French: Settings › Options › Language (section 3.6). Home Assistant's own texts (adding the integration, actions, entity names) follow Home Assistant's language, French or English.

### 9.3 Troubleshooting

- **Logs**: Settings › System › Logs. Search for `kanban_familial`. For more detail, run the `logger.set_level` action with `custom_components.kanban_familial: debug`.
- **Version**: Settings › Devices & services › Kanban familial. The [changelog](../../CHANGELOG.md) (in French) lists what changes.
- **Updates**: a new version shows up in Settings › Updates. The Marketplace checks the repository every 48 hours. Read the [changelog](../../CHANGELOG.md) (in French), make a backup, install, then restart Home Assistant.
- **The Marketplace no longer reaches GitHub**: connect again. Settings › Devices & services › Marketplace, ⋮ menu, **Reconfigure**.
- **Backup and rollback**: the data lives in `config/.storage/kanban_familial`, included in every Home Assistant backup. Make a backup before each update. To go back to an earlier version, restore that backup (Settings › System › Backups). The Marketplace can also install an earlier version (repository page, ⋮ menu at the top right, **Install another version**, then restart), but Home Assistant advises against it to go back after an update. Before going back, read “À savoir avant de mettre à jour” in the changelog: an older version does not always read a newer version's data without loss. Going back to 1.6.0 loses the “It disappears the next day” choice (section 6): cards that are not done stay late again. The [README](../../README.md#sauvegarde-retour-arrière-et-plan-b) (in French) gives the details.
- **Assistants and going back**: before going back to 1.8.x, disabling or uninstalling the Kanban, untick “Kanban familial” in the MCP server options and in “AI tools” of conversation agents. Otherwise the MCP server and Assist fail (“Error preparing LLM API”): see the [assistants guide](assistants-en.md#8-security-and-privacy).
- **Uninstalling**: remove the Kanban cards from your dashboards. Then, in Settings › Marketplace, open the Kanban familial repository page, ⋮ menu, **Uninstall**. While the integration is still set up, choose **Delete and uninstall**: the Marketplace deletes the integration, its devices and its entities, then uninstalls it. Installed by hand: delete the integration (Settings › Devices & services › Kanban familial › ⋮ › **Delete**) and the folder `config/custom_components/kanban_familial/`. Then restart. The data stays in `config/.storage/kanban_familial`; a new installation finds it again. Shared screens, however, are stored in the integration's options and disappear with it: declare the tablet again (section 3.5). To erase it, delete that file. See the [README](../../README.md#désinstallation) (in French).
- **Reporting a problem**: open an [issue](https://github.com/JulienChafraix/kanban-familial/issues), without real first names or pictures of your home.

## 10. Talking to the Kanban with an assistant

Since version 1.9.0, a parent can ask Claude, Gemini or Assist: “What do I have to do today?”, “Add ‘buy wrapping paper’ for Saturday”, “I've finished the shopping”. The full step-by-step, screen by screen, is in [the assistants guide](assistants-en.md). On video: [Connect an assistant](../modes-operatoires/en/parents-10-assistant.md).

### 10.1 Turning it on

1. **In the Kanban**, first: Settings › **AI assistants** › turn on **Allow assistants** (off by default). Choose **Read only** or **Read and act**, and the parents who can use them. The block gives the address to copy and checks the MCP server. This first switch-on is what makes “Kanban familial” appear in Home Assistant.
2. **In Home Assistant**, then, once for the house: Settings › System › AI › **Model Context Protocol** card › **Enable**, then the gear (**Configure**). The options are in English: untick “Expose all AI tools”, tick “Kanban familial” in “AI tools”, and untick “Require an administrator account” if a parent is not an administrator ([details](assistants-en.md#2-in-home-assistant-the-mcp-socket)). Back in the Kanban, tap **Check again**.

![The “AI assistants” block turned on: “Read and act”, Claire and Marc ticked, the address to copy, MCP server found, links to the guides](images/10-02-assistants-allumes.webp)

### 10.2 Connecting an assistant

- **Claude** (web, computer, phone): a custom connector with your home's `https://…/api/mcp` address; Claude Desktop and Claude Code too ([Claude](assistants-en.md#claude)).
- **Gemini CLI**, or **Antigravity CLI** for Google accounts without a paid licence: one command and an access token ([Gemini](assistants-en.md#gemini)).
- **Assist**: in the conversation agent (Anthropic, Google Gemini, OpenAI, Ollama), tick “Kanban familial” in “AI tools” ([Assist](assistants-en.md#assist)).

### 10.3 What goes to the AI provider

The assistant sends its provider (Anthropic, Google…) what it reads to answer you: the tasks your account sees (title, project, column, first names of assignees, due date, waiting reason), and the names of projects and members. Never avatars, colours, HA accounts, phones, settings or the star history; children's piggy banks and wishes only if you turn on **Children's stars and wishes**.

### 10.4 What an assistant never does

It deletes nothing, does not empty the archives and touches no members, groups, projects, settings, stars, templates or recurring tasks. Before each change, it shows a preview and waits for your “yes”. It acts with your account's rights: a child has no assistant, and a speaker with no account can only add an idea. Every action, refusals included, is logged in **Latest actions through an assistant**.
