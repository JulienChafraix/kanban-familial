# Kanban familial user guide

[Version française](guide-utilisateur.md)

This guide is for anyone who installs Kanban familial (the family Kanban) in their Home Assistant and uses it with their family. It follows the path of an installation: what the integration does, installing it, the first setup, then everyday life.

**The Kanban panel and card are in French only; this guide quotes each French label followed by its English meaning.** Screenshots are in French, Home Assistant screens included.

**Contents**

1. [What the integration does](#1-what-the-integration-does)
2. [Installation](#2-installation)
3. [First setup](#3-first-setup)
4. [Everyday use](#4-everyday-use)
5. [Children](#5-children)
6. [Recurring tasks](#6-recurring-tasks)
7. [The wall card](#7-the-wall-card)
8. [Home Assistant](#8-home-assistant)
9. [Permissions, FAQ and troubleshooting](#9-permissions-faq-and-troubleshooting)

## 1. What the integration does

Kanban familial is a task board for the whole family, inside Home Assistant.

- **A five-column board**: Idées (*Ideas*), À faire (*To do*), En cours (*In progress*), En attente (*Waiting*) and Fait (*Done*). Each task is a ticket that you drag from one column to the next.
- **Members, groups and projects.** Members are the parents and the children. Groups (Parents, Enfants (*Children*), Tout le monde (*Everyone*)…) let you hand a ticket to several people: the first one who takes it handles it. Projects sort the tickets: Quotidien (*Daily life*), Maison (*Home*), Vacances (*Holidays*), École (*School*), and the ones you create.
- **Views**: the whole board, one project, one person or one group. Everyone also has Mes tâches (*My tasks*).
- **A children's mode** with big buttons, pictos and avatars. Children suggest ideas and earn stars with helping-hand tasks.
- **A wall tablet and phones.** The tablet is a shared screen: each child touches their avatar before doing anything. Parents follow everything on their phone.
- **What Home Assistant sees**: one to-do list per project, sensors per member, a due-date calendar, actions and events for your automations.

![A parent's board, global view: five columns, tickets with their pictos, owners and due dates](images/01-01-vue-globale.webp)

![The wall card on the tablet: a child has touched her avatar and sees her tasks](images/01-02-tablette-carte.webp)

<img src="images/01-03-telephone-mes-taches.webp" width="390" alt="A parent's phone: the En cours (In progress) column, with the column tabs">

> **Good to know**
>
> - The Kanban interface (the panel and the card) is **in French only**.
> - Your data stays **in your Home Assistant**. The integration contacts no outside service, except for notifications, sent through the Companion app.
> - The first names in this guide (Claire, Marc, Léa, Tom, Inès) belong to a **fictional family**.

## 2. Installation

### What you need

- Home Assistant **2026.11** or newer.
- [HACS](https://hacs.xyz), for the recommended installation.
- Children do not need a Home Assistant account. Parents usually have one. The wall tablet will have its own.

### Install with HACS

1. Open **HACS**.
2. Open the **⋮** menu at the top right, then **Custom repositories**.
3. Paste the address `https://github.com/JulienChafraix/kanban-familial`. Choose the **Integration** type. Confirm with **Add**.
4. Search for **Kanban familial** in HACS and open it.
5. Select **Download**. Choose a version: HACS only offers published releases.
6. Restart Home Assistant (Settings, ⋮ menu at the top right, **Restart Home Assistant**).

### Install by hand

1. Download `kanban_familial.zip` from the [latest release](https://github.com/JulienChafraix/kanban-familial/releases/latest).
2. Create the folder `config/custom_components/kanban_familial/`.
3. Unzip the file into this folder. `manifest.json` must sit directly inside it.
4. Restart Home Assistant.

Do not copy the `custom_components/` folder at the root of the repository: it is only there for HACS.

### Add the integration

1. Open Settings › Devices & services.
2. Select **Add integration**.
3. Search for “Kanban”, then choose **Kanban familial**.
4. Confirm. The **Kanban** panel appears in the sidebar.

![The search for “Kanban” in “Add integration” (in French): Kanban familial, with its icon](images/02-01-ajouter-integration.webp)

The integration can only be added once. A second attempt says it is already configured.

## 3. First setup

Everything is set in the panel's **Paramètres** (*Settings*): open the Kanban, then the ⚙ button (**Paramètres**), next to **+ Nouveau ticket** (*New ticket*). Only parents see it.

![The Kanban settings: recurring tasks, then members](images/03-01-parametres.webp)

### 3.1 Roles

- **Parent**: manages everything. Creates, edits, approves and sets things up.
- **Enfant** (*Child*): suggests ideas, takes the tasks of their groups and moves their own tickets.
- **Écran partagé** (*Shared screen*): the wall tablet. It has a child's permissions and acts on behalf of the child who touched their avatar.
- **Lecteur** (*Reader*): a non-administrator Home Assistant account linked to no member, or an account linked to an archived member. It sees the board but cannot change anything.

### 3.2 Members

1. In the **Membres** (*Members*) card, select **+ Ajouter un membre** (*Add a member*).
2. Type the first name.
3. Choose the role: **Parent** or **Enfant** (*Child*).
4. Choose a colour and an avatar. Children who cannot read yet love the kawaii avatars.
5. For a parent, choose their **Compte Home Assistant** (*Home Assistant account*) and their **Personne Home Assistant** (*Home Assistant person*, `person.…`). The account gives the parent their permissions. The person is used for notifications on their phone.
6. Select **Enregistrer** (*Save*).

![A member's form: first name, role, colour, kawaii avatars, account and person](images/03-02-membre.webp)

Children have no account: they use the tablet.

A member who already has tickets cannot be deleted. Archive them instead (**Archiver**): they disappear from the choices, and their history stays.

### 3.3 Groups

- **Parents**, **Enfants** (*Children*) and **Tout le monde** (*Everyone*) already exist. They fill themselves according to each member's role.
- **+ Créer un groupe** (*Create a group*) adds a free group, for example “the older ones”.
- A ticket handed to a group is “à prendre” (*up for grabs*): the first person who selects **Je m'en occupe** (*I'll do it*), or **C'est moi !** (*That's me!*) on the tablet, becomes its owner (section 4.4).

### 3.4 Projects

1. In the **Projets** (*Projects*) card, select **+ Nouveau projet** (*New project*), or an existing project to edit it.
2. Give it a name, an icon (**Chercher une icône**, *Find an icon*) and a colour.
3. Choose the default kind of its tasks: **Obligatoire** (*Mandatory*: homework, music practice) or **Coup de main** (*Helping hand*: helping around the house). Only helping hands earn stars.

![A project's form: name, icon, colour and default kind](images/03-03-projet.webp)

Each project has its own Home Assistant list: `todo.kanban_<project>` (section 8).

### 3.5 The shared screen (the wall tablet)

1. Create a Home Assistant account for the tablet: Settings › People › **Add person**, with login allowed. This account must **not** be an administrator. Restrict its login to the local network: it is safer.
2. In the Kanban settings, **Écrans partagés** (*Shared screens*) card: tick this account, then **Confirmer** (*Confirm*).

In the screenshot, the account being declared is called “Invité” (*Guest*): it is only an example, tick your tablet's account.

![The confirmation, for an example account called “Invité” (Guest): “Declare Invité a shared screen? It will have a child's permissions”](images/03-04-ecran-partage.webp)

An administrator can do the same in Settings › Devices & services › Kanban familial › **Configure**.

![The “Shared screens” setting in the integration options (in French)](images/03-05-options-integration.webp)

### 3.6 Options

In the **Options** card of the settings:

| Option (French label) | Default | Effect |
|---|---|---|
| Limite d'en-cours des enfants (*Children's work-in-progress limit*) | 3 per child | A child cannot have more tickets In progress. A parent can exceed it for them |
| Les enfants créent des tickets directement (*Children create tickets directly*) | no | Otherwise, what they add goes to Ideas |
| Boîte à idées (*Idea box*) | yes | Everyone suggests, a parent approves or dismisses |
| Étoiles en mode enfants (*Stars in children's mode*) | yes | A finished helping hand earns a star |
| Prix d'une envie (*Price of a wish*) | 5 stars | What a wish costs (section 5.6) |
| Tickets faits visibles pendant (*Done tickets visible for*) | 14 days | Then they move to the history (archived) |

Notifications to parents have their own card (section 8.4).

## 4. Everyday use

### 4.1 Views

At the top of the panel, the tabs switch views:

- **Globale** (*Global*): the whole board.
- **Par projet** (*By project*): one project, with a lane per person.
- **Par personne** (*By person*): a group or chosen people, with a lane per member. The **Afficher** (*Show*) buttons choose who: **Mes tâches** (*My tasks*), a group or members.

**Mes tâches** (*My tasks*) shows your tickets, and your groups' tickets that are up for grabs. On a large screen, it is the first **Afficher** button, in the By person view. On a phone, a list of views replaces the tabs, and **Mes tâches** is in it.

Filters (projects, people, search) narrow the view. The **Vues** (*Views*) menu saves the current view under a name, to get it back in one tap. A pinned view shows up in the tabs.

![The by-project view: the Maison (Home) project, one lane per person](images/04-01-vue-par-projet.webp)

### 4.2 Create a ticket

1. Select **Nouveau ticket** (*New ticket*) at the top, or the **+** of a column.
2. Type the title.
3. Choose the project, then the owners (**Assigné à**, *Assigned to*) or a group.
4. If needed, add a due date, a time, a priority, labels and a description. The description accepts markdown: bold, lists, checkboxes.
5. Choose a **Picto**: an emoji or an icon. It shows next to the title, and large in children's mode.
6. Choose the **Nature** (*Kind*): mandatory or helping hand.
7. Select **Enregistrer** (*Save*).

![A new ticket's form, with the picto grid](images/04-02-fiche-creation.webp)

Select a ticket to open its form again. A parent can edit, archive or delete anything.

### 4.3 Drag and drop

Drag a ticket to another column, with the mouse or a finger. While you drag, the target column lights up. On a phone, the ticket's **Déplacer vers…** (*Move to…*) menu does the same.

![A ticket being dragged towards the In progress column](images/04-03-glisser.webp)

### 4.4 “That's me”: taking a group ticket

A ticket handed to a group says “à prendre” (*up for grabs*). Select **Je m'en occupe** (*I'll do it*), or **C'est moi !** (*That's me!*) on the tablet: you become its owner. Took it by mistake? **Je le rends** (*Give it back*) returns it to the group, as long as it has not been started.

![A parent's “Mes tâches” (My tasks), with a Parents group ticket up for grabs](images/04-04-c-est-moi.webp)

### 4.5 Waiting

When a ticket waits for something (a tradesman, an answer), move it to **En attente** (*Waiting*). The Kanban asks for the reason, which is mandatory, and an optional follow-up date.

![The “Mettre en attente” (Put on hold) dialog: the reason and the follow-up date](images/04-05-attente.webp)

On the follow-up date, at 8 a.m., the ticket moves back to the top of its column, marked “à relancer” (*to follow up*). Parents get a notification (section 8.4).

### 4.6 Done, then history

A finished ticket goes to **Fait** (*Done*). It stays there for the number of days set in the options (14 by default), then it is archived on the next morning run. Archived tickets stay in the history.

### 4.7 The phone

On a phone, the panel adapts: one tab per column, and the ticket form full screen.

<img src="images/04-06-telephone-fiche.webp" width="390" alt="A waiting ticket's form, full screen on a phone">

### 4.8 Task templates

Some chores come back with no fixed date: folded laundry waiting on the bed, setting the table, packing the school bag. A **task template** (*modèle de tâche*) is a prefilled ticket that a parent adds with one tap, when needed. It never creates anything on its own, unlike a recurring task (section 6).

**An example.** The “Ranger son linge” (*put away your laundry*) template gives one ticket to each child, due today before 7 pm, as a helping hand. When the laundry is folded, a parent taps **Modèles** (*Templates*), then “Ranger son linge”: a ticket lands in To do for each child.

- **The “Modèles” button.** It sits in the panel header, next to “Nouveau ticket” (at the bottom of the screen on a phone). Only parents see it: not children, not the tablet, not the wall card.
- **One tap creates right away.** A message says what was done (“« Ranger son linge » créé pour Léa et Inès.”) and offers **Annuler** (*Undo*) for 8 seconds. The new cards are highlighted, marked “depuis un modèle” (*from a template*). “Annuler” only removes tickets that are still unchanged.
- **“Choisir…”** (*Choose…*) changes, before creating, who gets it or the due date (today, tomorrow, none). The rest of the template stays as is.
- **No duplicates.** A child who still has an open ticket from the same template does not get a second one: “Tom a déjà le sien” (*Tom already has his*). A group template creates nothing if the group already has its ticket.
- **Who gets it.** A template targets **each** chosen member (one ticket each), these members **together** (a single ticket), or a **group** (the first to say “C'est moi” takes it). The due date (today, tomorrow, in N days) is computed when the template is added.

Templates are managed in **Paramètres › Modèles de tâches** (*Settings › Task templates*): create, edit, reorder (drag the handle, or use the arrow keys), archive, delete. The “En clair” (*In plain words*) box says what the template will do. Editing or deleting a template does not change tickets already created.

From a ticket's form, **Enregistrer comme modèle** (*Save as template*) opens a new template's form, prefilled with the ticket's title, project, people, due date and pictogram.

Each template also has its own button in Home Assistant (section 8.1): for a dashboard, an NFC tag or Assist. A template's name is therefore visible in Home Assistant's states (it is the name of the `button.kanban_modele_*` entity) to every Home Assistant account, children included; but only a parent can press the button.

## 5. Children

### 5.1 Children's mode

Children's mode makes everything bigger: large buttons, pictos, avatars, little text. It turns on by itself:

- on the shared screen (the tablet);
- on the view of the Enfants (*Children*) group, or of children only.

In the panel, the **Mode enfants** (*Children's mode*) switch in the header turns it on or off. On the shared screen, you must **hold it for 2 seconds** to turn it off, so a child does not do it by accident. Each screen (browser, phone, tablet) remembers its own choice. A parent goes back to the automatic behaviour with **Revenir à l'automatique** (*Back to automatic*).

The wall card has no switch: its `mode_enfants` option (`auto`, `oui` or `non`) decides (section 7.2).

### 5.2 The tablet and “Qui es-tu ?” (*Who are you?*)

On the shared screen, each child touches their avatar before doing anything. What they do next is recorded under their name.

![“Qui es-tu ?” (Who are you?) on the tablet: one large avatar per child](images/05-01-qui-es-tu.webp)

After 2 minutes without a touch, the tablet goes back to “Qui es-tu ?”.

### 5.3 The children's board

The child sees their tasks in large print, column by column, and their groups' tasks under “Qui veut s'en occuper ?” (*Who wants to do it?*).

- **Je m'y mets** (*I'm starting*) moves the task to In progress.
- **Fini !** (*Done!*) moves it to Done.
- **Pas moi** (*Not me*) gives back a group task that has not been started.

The chosen child's lane (the child who touched their avatar, or the child linked to the account) comes first; the other children's lanes follow, in the usual order. The wall card in lanes does the same.

![The children's board on the tablet, with the big buttons](images/05-02-tableau-enfants.webp)

At the work-in-progress limit, the buttons say **Finis d'abord une tâche** (*Finish a task first*). A finished helping hand shows “Bravo ! +1 étoile” (*Well done! +1 star*).

![The limit reached and the “Bravo ! +1 étoile” (Well done! +1 star) message](images/05-03-limite-bravo.webp)

### 5.4 Ideas

1. The child selects **J'ai une idée** (*I have an idea*).
2. They choose a picto: an idea for going out, playing, cooking…
3. If they want, they tell it in a few words. An older person can help.
4. **J'envoie** (*Send*): the idea lands in the Ideas column.

![“J'ai une idée” (I have an idea): the picto grid](images/05-04-idee-pictos.webp)

Parents see the **À valider** (*To approve*) button in the header. The **Idées à valider** (*Ideas to approve*) screen lets them say yes (the card moves to To do) or no (it is dismissed).

<img src="images/05-06-idees-a-valider.webp" width="390" alt="“Idées à valider” (Ideas to approve) on a parent's phone">

### 5.5 Mandatory or helping hand

- A **mandatory** task (*Obligatoire*: homework, music practice) carries a pin, “à faire quand même” (*to do anyway*). It earns no star.
- A **helping hand** (*Coup de main*) carries a star, visible even before it is taken. It earns a star for the child who finishes it.

Only parents choose a ticket's kind.

### 5.6 Stars and wishes

- Each finished helping hand earns the child a star. A task done by two children earns one for each.
- **Mes étoiles** (*My stars*) shows the child's piggy bank, what it can buy, and wishes to suggest.
- A **wish** (*envie*) costs 5 stars (adjustable). The stars are set aside when the child asks, taken when a parent says yes, and given back otherwise.

![“Mes étoiles” (My stars): the piggy bank and the wishes](images/05-05-mes-etoiles.webp)

In the settings, the **Tirelires** (*Piggy banks*) card shows each child's balance and history. **Corriger** (*Adjust*) adds or removes stars, with a reason.

![The “Tirelires” (Piggy banks) settings card](images/05-07-tirelires.webp)

## 6. Recurring tasks

A task that comes back (taking out the bins, changing the sheets) is set up once. When a card is done, the Kanban prepares the next one. By default, it only appears on the planned day, at midnight: nobody can do it ahead of time.

1. In a ticket's form, **Répéter** (*Repeat*) section, choose **Chaque jour** (*Every day*), **Chaque semaine** (*Every week*) or **Chaque mois** (*Every month*).
2. Set the interval and the days (for example Monday and Thursday).
3. Choose the basis:
   - **À dates fixes** (*On fixed dates*): the card comes back on the planned dates, even if the previous one was done late;
   - **Après avoir été finie** (*After being done*): the card comes back N days, weeks or months after it was done.
4. Choose **Qui la fait à chaque fois** (*Who does it each time*): **À tour de rôle** (*Taking turns*), **Tous ensemble** (*All together*) or **Le premier qui la prend** (*Whoever takes it first*, a group).
5. Choose **Quand la carte apparaît-elle ?** (*When does the card appear?*):
   - **Le jour prévu, pas avant** (*On the planned day, not before*, the default): the next card does not exist before its day;
   - **Dès que la précédente est faite** (*As soon as the previous one is done*): the next card is created at once and waits on the board until its day.
6. Choose when it **S'arrête** (*Stops*): never, on a date, or after a number of times.
7. The summary and the next three dates appear. Select **Enregistrer** (*Save*). If the first date is later, the form says so: “La première carte apparaîtra le …” (*The first card will appear on …*).

![The form's “Répéter” (Repeat) section: the summary and the next dates](images/06-01-repeter.webp)

A recurring card carries the “Tâche qui revient” (*Recurring task*) picto. Its preview shows its number and the date of the next one.

![A recurring card's preview: “carte n° 1 · Prochaine” (card no. 1 · Next)](images/06-02-carte-recurrente.webp)

With **Le jour prévu, pas avant** (*On the planned day, not before*), the next card is nowhere before its day: not on the board, not on the tablet, not in Home Assistant's lists and calendar. It is born at midnight, for whoever's turn it is that day. Meanwhile, the last card done, the preview and the settings show “Prochaine : jeu. 10 déc., Léa (apparaît ce jour-là)” (*Next: Thu 10 Dec, Léa (appears that day)*). To change the task in the meantime, open its last card (Done column, or **Ouvrir la dernière carte** (*Open the last card*) in the settings); **Recalculer aussi la prochaine carte** (*Also recalculate the next card*) applies the new rule to its date, and the preview shows that new date as soon as the box is ticked. For a task repeated “after being finished”, the date counts from the day the last card was done. If the last card was moved back to in progress, it is still the next card whose date changes, not that one.

- If Home Assistant was stopped on the planned day, the card is born at restart, with its planned date: it is therefore late. There is only one, even after several days off.
- Switching to **Dès que la précédente est faite** (*As soon as the previous one is done*) creates the expected card at once. Switching to **Le jour prévu, pas avant** (*On the planned day, not before*) leaves in place a card already created for later.
- Deleting or archiving the open card creates the next one, or schedules it for its day. To stop repeating the task, choose **Arrêter la répétition** (*Stop repeating*).
- **Arrêter la répétition** (*Stop repeating*) keeps the open card. No further cards are created.
- **Reprendre la répétition** (*Resume repeating*) creates a card again if there is none left.
- The **Tâches récurrentes** (*Recurring tasks*) settings card lists every rule: active, stopped or finished.

![The “Tâches récurrentes” (Recurring tasks) settings card](images/06-03-taches-recurrentes.webp)

## 7. The wall card

The `custom:kanban-familial-card` card puts the Kanban on a dashboard. It is made for the wall tablet, but parents can use it too.

### 7.1 Adding it

1. Open a dashboard, then **Edit dashboard**.
2. **Add card**, then search for “Kanban familial”.
3. Set it up in the visual editor (in French), then **Save**.

There is no resource to declare: the integration loads the card by itself.

![The card's visual editor, in Home Assistant (in French)](images/07-01-editeur-carte.webp)

### 7.2 Options

| Option | Values | Default | Effect |
|---|---|---|---|
| `titre` (*title*) | text (60 characters at most), or `""` | `Kanban` | The card's title |
| `vue` (*view*) | `depart`, `globale`, `projet`, `personne` | `depart` | The starting view. `depart` (*start*): My tasks for a parent, the Children group on the shared screen |
| `projets` (*projects*) | project IDs | all | The projects shown |
| `membres` (*members*) | member IDs | none | `personne` view: the lanes |
| `groupe` (*group*) | a group ID | none | `personne` view: the group |
| `regroupement` (*grouping*) | `aucun`, `projet`, `personne` | `aucun` | `globale` view: lanes |
| `colonnes` (*columns*) | among `idee`, `a_faire`, `en_cours`, `en_attente`, `fait` | all five | The columns shown |
| `mode_enfants` (*children's mode*) | `auto`, `oui`, `non` | `auto` | `auto`: on for the shared screen and the children's view |
| `disposition_enfants` (*children's layout*) | `un_enfant`, `couloirs` | `un_enfant` | On the tablet: one child at a time, or all children in lanes |
| `taille` (*size*) | `confortable`, `compacte` | `confortable` | The density |
| `retour_auto` (*auto return*) | 1 to 30 minutes | `2` | Without a touch, the card goes back to its view, and to “Qui es-tu ?” on the tablet |
| `vue_enregistree` (*saved view*) | text (40 characters at most) | none | For information only: the name of the saved view whose settings the editor copied. The editor writes and clears it by itself; it does not change the display |

IDs are the Kanban's own: `maison`, `quotidien`, `enfants`… They do not change when you rename things.

```yaml
# The wall tablet: the children's board, one child at a time.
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

- A parent does not create tickets from the card. **Ouvrir le Kanban** (*Open the Kanban*) leads to the panel, and a ticket's preview offers **Modifier dans le Kanban** (*Edit in the Kanban*).
- A child can suggest an idea from the card, in children's mode.
- In the editor's preview, the card is read-only.

## 8. Home Assistant

### 8.1 Entities

All entities sit under one “Kanban” device.

| Entity | Content |
|---|---|
| `todo.kanban_<project>` | One to-do list per project. Adding creates a ticket (or an idea, depending on permissions); checking moves it to Done; removing archives it |
| `sensor.kanban_<member>_a_faire`, `_en_cours`, `_en_retard`, `_fait_semaine` | The number of each member's tickets to do, in progress, late and done this week; the `titres` attribute gives the titles |
| `sensor.kanban_<child>_etoiles_semaine` | The stars a child has earned since Monday |
| `calendar.kanban_echeances` | The tickets' due dates |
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
| `kanban_familial.create_ticket` | `titre` (*title*) and `projet` (*project*), both required, `description`, `statut` (*status*), `assignes` (*owners*), `groupe` (*group*), `priorite` (*priority*), `echeance` (*due date*), `heure_echeance` (*due time*), `etiquettes` (*labels*), `picto`, `nature` (*kind*) | Creates a ticket, in To do by default. Can return its ID |
| `kanban_familial.move_ticket` | `ticket_id`, `statut` (both required), `motif` (*reason*), `relance_le` (*follow up on*) | Moves a ticket. The reason is required for Waiting |
| `kanban_familial.assign_ticket` | `ticket_id` (required), `assignes`, `groupe` | Changes the owners or the group |
| `kanban_familial.archive_done` | `jours` (*days*), `projet` | Archives tickets done more than N days ago |
| `kanban_familial.appliquer_modele` (*apply template*) | `modele` (required: the template's button, ID or name), `membres`, `echeance` (`aucune`, `aujourd_hui`, `demain`, `dans_n_jours`), `jours` (with `dans_n_jours`) | Adds a task template. `membres` and `echeance` replace the template's for this time only. Can return the result |

Projects, members and groups can be named by their ID or by their name (`quotidien`, `enfants`). The action names and fields are translated in Home Assistant's automation editor.

With `response_variable`, `appliquer_modele` returns the created tickets (`ticket_ids`), the members skipped because they already have theirs (`membres_sautes`) and a plain-language `message` (in French), ready for a notification or an announcement:

```json
{"modele_id": "linge", "ticket_ids": ["…"], "membres_sautes": ["tom"],
 "tickets_existants": ["…"], "message": "« Ranger son linge » créé pour Léa. Tom a déjà le sien."}
```

### 8.3 Events

| Event | When |
|---|---|
| `kanban_familial_ticket_created` | A ticket is created |
| `kanban_familial_ticket_moved` | A ticket changes column |
| `kanban_familial_ticket_assigned` | Its owners or group change |
| `kanban_familial_ticket_archived` | A ticket is archived |
| `kanban_familial_ticket_reminder` | A waiting ticket reaches its follow-up date |

Each event carries `ticket_id`, `titre`, `projet`, `statut`, `assignes`, `groupe` and `acteur` (*who did it*). `_moved` adds `ancien_statut` (*previous status*); `_assigned` adds `anciens_assignes`, `ancien_groupe` and `pris_par` (*taken by*); `_reminder` adds `motif` and `relance_le`; `_created` adds `cree_par`, `cree_par_systeme`, `recurrence_id`, `occurrence` and `modele_id` (the template the ticket came from, null otherwise).

The card of a recurring task set to “Le jour prévu, pas avant” (*On the planned day, not before*) is born at midnight: its `_created` is therefore fired at night. An automation that announces it out loud should add a time condition, or trigger on the `sensor.kanban_<member>_a_faire` sensor.

### 8.4 Notifications to parents

Parents get notifications on their phone, through the Home Assistant Companion app:

- a ticket is handed to them (or to their group, if nobody has taken it yet);
- a child has finished a task;
- an idea is waiting for approval;
- a waiting ticket reaches its follow-up date;
- a recurring task comes back to them. A card born at night is announced at 8 am, not at midnight.

In the settings, the **Notifications aux parents** (*Notifications to parents*) card sets each type for the whole family, then for each parent. **Envoyer un test** (*Send a test*) checks that a phone receives them. The Kanban finds the phones through the parent's person (`person.…`) and account.

![The “Notifications aux parents” (Notifications to parents) settings card](images/08-04-notifications.webp)

### 8.5 Three automation examples

**The laundry.** When the washing machine has finished, a ticket for the children:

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
2. The ticket “Étendre le linge” (*Hang out the laundry*) lands in To do, up for grabs for the Children group, due today.
3. It is marked “Créé par une automatisation” (*Created by an automation*).

**Well done.** When a ticket moves to Done, a light flashes green:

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

A waiting ticket that reaches its follow-up date moves to the top of its column, marked “à relancer” (*to follow up*):

![A “à relancer” (to follow up) ticket at the top of the Waiting column](images/08-05-a-relancer.webp)

### 8.6 Automation safety

An action started by an automation acts **as the system**, with a parent's permissions.

> **Warning.** Running an automation (`automation.trigger`) is not restricted to administrators. A non-parent account, such as the tablet's, can run an automation written by a parent: it then acts with a parent's permissions. A Kanban automation that other accounts can trigger must therefore not trust its variables or its trigger.

The same goes for a template button **exposed to Assist**: on a voice satellite, the sentence arrives without a user, so anyone in the room can add the template. Buttons are not exposed to Assist by default; only expose one if that suits you.

## 9. Permissions, FAQ and troubleshooting

### 9.1 Who can do what

| Action | Parent | Child (linked account) | Tablet (on behalf of a child) | Reader | Automation | Assist | Add-ons |
|---|---|---|---|---|---|---|---|
| See the board | yes | yes | yes | yes | yes (entities) | yes (lists) | yes |
| Create a ticket | yes | if the option is on | if the option is on | no | yes | no | no |
| Suggest an idea | yes | yes (idea box open) | yes (idea box open) | no | yes | yes (idea box open) | no |
| Move their own tickets | yes | yes (work-in-progress limit) | yes (work-in-progress limit) | no | yes | no | no |
| Move any ticket | yes | no | no | no | yes | no | no |
| Take and give back a group ticket | yes | yes | yes | no | yes | no | no |
| Approve or dismiss an idea | yes | no | no | no | yes (by moving it) | no | no |
| Edit a ticket's form | yes | no | no | no | partly (actions) | no | no |
| Manage members, groups, projects and settings | yes | no | no | no | no | no | no |
| Suggest a wish | no | yes | yes | no | no | no | no |
| Adjust stars | yes | no | no | no | no | no | no |
| Task templates (add, manage) | yes | no | no | no | yes (action, button) | yes (exposed button) | no |

The “Child (linked account)” column only applies to a child linked to an account before the interface stopped allowing it: today, only a parent is linked to an account. A child without an account acts through the tablet: see the “Tablet” column.

A Home Assistant administrator who is linked to no member has a parent's permissions. The integration checks every action: the panel hides what is not allowed, and the server refuses it anyway. In children's mode, the panel announces that refusal with a gentle message:

![On the tablet, the server refuses a fourth In progress ticket, and the panel shows “Termine d'abord une tâche” (Finish a task first)](images/09-01-refus.webp)

### 9.2 Frequently asked questions

**The notification arrives without a link to the ticket.**
Two phones have the same name in Home Assistant (same model, app reinstalled). Rename the device in the Companion app, or delete the old `mobile_app` integration entry of the reinstalled app.

**The panel has disappeared for a parent.**
An administrator may have restricted it to administrators. Remove that restriction: the tablet and non-administrator parents need it. The card is still displayed.

**“Unknown element” is shown instead of the card.**
Home Assistant may be in safe mode: no custom module is loaded, the panel stays available. Otherwise, reload the page without the cache, or clear the Companion app's cache.

**An emoji looks wrong on the tablet.**
Emojis come from the device's font. An old tablet draws them differently, or not at all. Choose an icon (`mdi:…`) instead: it looks the same everywhere.

**“Finis d'abord une tâche” (*Finish a task first*) is shown.**
The child has reached the work-in-progress limit (3 by default). They finish a task, or a parent changes the limit in the options.

**“J'ai une idée” (*I have an idea*) has disappeared.**
The idea box is closed. Open it again in the options.

**A member cannot be deleted.**
They have a history. Archive them: they disappear from the choices, and you can reactivate them later.

**A child's star sensor is visible to everyone.**
In Home Assistant, every account can read every entity. `sensor.kanban_<child>_etoiles_semaine` only gives the week's total. If that bothers you, disable the entity.

**Is there an English interface?**
No. The panel and the card exist in French only. Home Assistant's own texts (adding the integration, actions, entities) follow Home Assistant's language, French or English.

### 9.3 Troubleshooting

- **Logs**: Settings › System › Logs. Search for `kanban_familial`. For more detail, run the `logger.set_level` action with `custom_components.kanban_familial: debug`.
- **Version**: Settings › Devices & services › Kanban familial. The [changelog](../../CHANGELOG.md) (in French) lists what changes.
- **Backup and rollback**: the data lives in `config/.storage/kanban_familial`, included in every Home Assistant backup. Make a backup before each update. To go back to an earlier version: HACS › Kanban familial › ⋮ › **Redownload**, choose the version, restart. If things still go wrong, restore your backup (Settings › System › Backups). The [README](../../README.md#sauvegarde-retour-arrière-et-plan-b) (in French) gives the details.
- **Uninstalling**: delete the integration (Settings › Devices & services › Kanban familial › ⋮ › **Delete**), remove the Kanban cards from your dashboards, remove it in HACS, then restart. The data stays in `config/.storage/kanban_familial`; a new installation finds it again. Shared screens, however, are stored in the integration's options and disappear with it: declare the tablet again (section 3.5). To erase it, delete that file. See the [README](../../README.md#désinstallation) (in French).
- **Reporting a problem**: open an [issue](https://github.com/JulienChafraix/kanban-familial/issues), without real first names or pictures of your home.
