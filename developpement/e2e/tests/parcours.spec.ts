/**
 * Parcours du brief P4 dans une vraie Home Assistant (analyse 3.2.4, CA6).
 *
 * Les étapes s'enchaînent sur la même instance (mode série) :
 * 1. ajout de l'intégration par l'interface ;
 * 2. création des membres et d'un projet dans les Paramètres du panneau ;
 * 3. création d'un ticket et déplacement par glisser, vu par un second écran ;
 * 4. écran partagé : la tablette agit au nom de Léa ;
 * 5. refus d'une action interdite (interface et serveur).
 * L'étape 6 (journal sans erreur de l'intégration) est dans e2e.yml.
 */
import { appendFileSync } from "node:fs";
import { expect, test, type BrowserContext, type Locator, type Page } from "@playwright/test";
import {
  FAMILLE,
  PROJET_JARDIN,
  TICKET_JOUETS,
  TICKET_POTAGER,
  creerTicketEnfants,
  tableau,
  ticketParTitre,
  type Ticket,
} from "../donnees/exemple.ts";
import { ClientHA, attendre, clientClaire, lireComptes, rest, statut } from "../outils/ha.ts";
import { contexte, ouvrirPanneau, vueGlobale } from "../outils/navigateur.ts";

test.describe.configure({ mode: "serial" });

const DOMAINE = "kanban_familial";
let claire: ClientHA;
const contextes: BrowserContext[] = [];

test.beforeAll(async () => {
  claire = await clientClaire();
});

test.afterAll(async () => {
  claire?.fermer();
  for (const c of contextes) await c.close();
});

async function pageDe(browser: import("@playwright/test").Browser, nom: "claire" | "marc" | "tablette"): Promise<Page> {
  const ctx = await contexte(browser, nom);
  contextes.push(ctx);
  return ctx.newPage();
}

interface Entree {
  entry_id: string;
  domain: string;
  state: string;
}

async function entrees(): Promise<Entree[]> {
  const { longue_duree } = lireComptes();
  return rest<Entree[]>(`/api/config/config_entries/entry?domain=${DOMAINE}`, { jeton: longue_duree });
}

/** Clique le premier bouton visible dont le nom correspond. */
async function cliquerSiVisible(page: Page, nom: RegExp): Promise<boolean> {
  const bouton = page.getByRole("button", { name: nom });
  const n = await bouton.count();
  for (let i = 0; i < n; i++) {
    const b = bouton.nth(i);
    if (await b.isVisible().catch(() => false)) {
      await b.click();
      return true;
    }
  }
  return false;
}

test("1. ajout de l'intégration par l'interface", async ({ browser }) => {
  const page = await pageDe(browser, "claire");
  // Lien « Ajouter une intégration » de HA, sur le domaine du Kanban : la
  // boîte du flux de configuration s'ouvre directement.
  await page.goto(`/config/integrations/dashboard/add?domain=${DOMAINE}`);
  const fin = Date.now() + 60000;
  let creee = false;
  while (Date.now() < fin && !creee) {
    creee = (await entrees()).length > 0;
    if (creee) break;
    // Confirmation éventuelle, puis le formulaire du flux (sans champ).
    await cliquerSiVisible(page, /^(Valider|Soumettre|Envoyer|Submit|OK|Oui|Yes)$/i);
    await page.waitForTimeout(1500);
  }
  if (!creee && process.env.HA_VERSION === "stable") {
    // Repli de la HA du moment seulement (risque R3), jamais sur la référence.
    test.info().annotations.push({ type: "repli", description: "ajout par l'API (stable)" });
    const { longue_duree } = lireComptes();
    const flux = await rest<{ flow_id: string }>("/api/config/config_entries/flow", {
      jeton: longue_duree,
      corps: { handler: DOMAINE },
    });
    await rest(`/api/config/config_entries/flow/${flux.flow_id}`, { jeton: longue_duree, corps: {} });
  }
  const liste = await attendre("entrée chargée", entrees, (l) => l.length === 1 && l[0].state === "loaded");
  expect(liste[0].domain).toBe(DOMAINE);
  await cliquerSiVisible(page, /^(Terminer|Finish|Fermer|Close)$/i);

  // Le panneau « Kanban » apparaît dans la barre latérale.
  await page.reload();
  await expect(page.locator("ha-sidebar").locator('[href="/kanban-familial"]')).toBeAttached({ timeout: 30000 });

  // Un second ajout est refusé : une seule instance.
  const { longue_duree } = lireComptes();
  const second = await rest<{ type: string; reason?: string }>("/api/config/config_entries/flow", {
    jeton: longue_duree,
    corps: { handler: DOMAINE },
  });
  expect(second.type).toBe("abort");
  expect(second.reason).toMatch(/single_instance/);
  await page.close();
});

test("2. création des membres et d'un projet dans les Paramètres", async ({ browser }) => {
  const comptes = lireComptes().comptes;
  const page = await pageDe(browser, "claire");
  const panneau = await ouvrirPanneau(page);
  await panneau.getByRole("button", { name: "Paramètres", exact: true }).click();
  await expect(panneau.locator("kf-parametres h1")).toHaveText("Paramètres du Kanban");

  const membres = panneau.locator("kf-param-membres");
  for (const [i, m] of FAMILLE.entries()) {
    const form = membres.locator("form.formulaire-param");
    // Un seul clic : le tour précédent a attendu que son formulaire se
    // referme (toBeHidden plus bas).
    await membres.getByRole("button", { name: "+ Ajouter un membre" }).click();
    await expect(form.locator("#kf-membre-prenom")).toBeVisible();
    await form.locator("#kf-membre-prenom").fill(m.prenom);
    await form.locator(`[role=radio][data-valeur="${m.role}"]`).click();
    await form.locator("button.pastille-couleur").nth(i % 8).click();
    if (m.kawaii) await form.locator(`button.kawaii-choix[data-kawaii="${m.kawaii}"]`).click();
    if (m.person) {
      const personne = form.locator("#kf-membre-personne");
      if ((await personne.evaluate((e) => e.tagName)) === "SELECT") await personne.selectOption(m.person);
      else await personne.fill(m.person);
    }
    if (m.compte) {
      const choix = form.locator("select#kf-membre-compte");
      await expect(choix).toBeEnabled({ timeout: 15000 });
      await choix.selectOption(comptes[m.compte].utilisateur_id);
    }
    await form.locator("button[type=submit]").click();
    await expect(membres.locator(`.ligne-param[data-membre="${m.id}"]`)).toBeVisible();
    // La ligne du membre arrive par l'événement, avant la réponse de
    // membre/creer : le formulaire « nouveau » est alors encore ouvert, et
    // un clic sur « + Ajouter un membre » le refermait. On attend donc qu'il
    // se ferme (réponse reçue) avant le membre suivant ; le panneau grise
    // aussi ce bouton pendant l'envoi.
    await expect(form).toBeHidden();
  }

  const projets = panneau.locator("kf-param-projets");
  await projets.getByRole("button", { name: "+ Nouveau projet" }).click();
  await projets.locator("#kf-projet-nom").fill(PROJET_JARDIN.nom);
  await projets.getByRole("button", { name: "Chercher une icône" }).first().click();
  await projets.locator("kf-recherche-icone input[type=search]").fill(PROJET_JARDIN.icone);
  await projets
    .locator(`button.icone-choix[data-icone="${PROJET_JARDIN.icone}"], button.icone-choix.manuel`)
    .first()
    .click();
  await projets.locator("button.pastille-couleur").nth(3).click();
  await projets.locator('[role=radio][data-valeur="coup_de_main"]').first().click();
  await projets.locator("form button[type=submit]").click();
  await expect(projets.locator(`.ligne-param[data-projet="${PROJET_JARDIN.id}"]`)).toBeVisible();

  // Côté serveur : l'instantané, et la liste todo du nouveau projet.
  const etat = await tableau(claire);
  const parId = new Map(etat.membres.map((m) => [m.id, m]));
  for (const m of FAMILLE) {
    const membre = parId.get(m.id);
    expect(membre?.prenom).toBe(m.prenom);
    expect(membre?.role).toBe(m.role);
    if (m.kawaii) expect(membre?.avatar_kawaii).toBe(m.kawaii);
    if (m.compte) expect(membre?.utilisateur_id).toBe(comptes[m.compte].utilisateur_id);
    if (m.person) expect(membre?.person).toBe(m.person);
  }
  const jardin = etat.projets.find((p) => p.id === PROJET_JARDIN.id);
  expect(jardin?.nom).toBe(PROJET_JARDIN.nom);
  expect(jardin?.icone).toBe(PROJET_JARDIN.icone);
  await attendre("todo.kanban_jardin", () => statut("/api/states/todo.kanban_jardin", lireComptes().longue_duree), (s) => s === 200);
  await page.close();
});

/** Nombre d'essais du glisser : annotation du test et résumé du job (CI). */
function noterEssaisGlisser(essais: number): void {
  test.info().annotations.push({ type: "essais-glisser", description: String(essais) });
  const resume = process.env.GITHUB_STEP_SUMMARY;
  if (resume) appendFileSync(resume, `Glisser du parcours : ${essais} essai(s) sur 3 au plus.\n`);
}

async function glisser(page: Page, carte: Locator, cible: Locator): Promise<void> {
  const depart = await carte.boundingBox();
  const arrivee = await cible.boundingBox();
  if (!depart || !arrivee) throw new Error("carte ou colonne invisible");
  const x = depart.x + depart.width / 2;
  const y = depart.y + Math.min(depart.height / 2, 20);
  await page.mouse.move(x, y);
  await page.mouse.down();
  // Au-delà du seuil de démarrage (4 px), puis en plusieurs pas.
  await page.mouse.move(x + 12, y + 12, { steps: 3 });
  await page.mouse.move(arrivee.x + arrivee.width / 2, arrivee.y + Math.min(arrivee.height / 2, 120), {
    steps: 12,
  });
  await page.mouse.up();
}

test("3. création d'un ticket et déplacement, vu par un second écran", async ({ browser }) => {
  const pageMarc = await pageDe(browser, "marc");
  const marc = await ouvrirPanneau(pageMarc);
  await vueGlobale(marc);

  const page = await pageDe(browser, "claire");
  const panneau = await ouvrirPanneau(page);
  await vueGlobale(panneau);
  await panneau.getByRole("button", { name: "Nouveau ticket", exact: true }).click();
  const fiche = panneau.locator("kf-fiche");
  await fiche.locator('input[name="titre"]').fill(TICKET_POTAGER);
  await fiche.locator("select#kf-fiche-projet").selectOption(PROJET_JARDIN.id);
  await fiche.locator('button.puce[data-groupe="enfants"]').click();
  await fiche.locator("kf-selecteur-picto button.picto-choix:not(.aucun)").first().click();
  await fiche.locator("button.enregistrer").click();

  const ticket = await attendre(
    "ticket créé",
    () => ticketParTitre(claire, TICKET_POTAGER),
    (t) => t !== undefined,
  );
  expect(ticket).toMatchObject({ statut: "a_faire", groupe: "enfants", projet: PROJET_JARDIN.id });
  expect(ticket?.picto).toBeTruthy();
  const id = (ticket as Ticket).id;

  const carte = panneau.locator(`section.colonne[data-zone=":a_faire"] [data-ticket="${id}"]`);
  await expect(carte).toBeVisible();
  await expect(marc.locator(`section.colonne[data-zone=":a_faire"] [data-ticket="${id}"]`)).toBeVisible();

  // Vu en CI : un glisser commencé pendant un rendu sélectionne du texte au
  // lieu de prendre la carte. On recommence (trois fois au plus) tant que le
  // serveur n'a pas reçu le déplacement. Le nombre d'essais est noté
  // (annotation et résumé du job) pour suivre ce contournement.
  for (let essai = 1; ; essai++) {
    // La fiche du ticket se referme après l'enregistrement : on mesure les
    // boîtes une fois qu'elle a disparu.
    await expect(fiche).toBeHidden();
    await carte.hover();
    await glisser(page, carte, panneau.locator('section.colonne[data-zone=":en_cours"]'));
    try {
      await attendre(
        "ticket en cours",
        () => ticketParTitre(claire, TICKET_POTAGER),
        (t) => t?.statut === "en_cours",
        8000,
      );
      noterEssaisGlisser(essai);
      break;
    } catch (erreur) {
      if (essai >= 3) {
        noterEssaisGlisser(essai);
        throw erreur;
      }
      await page.evaluate(() => window.getSelection()?.removeAllRanges());
    }
  }
  await expect(panneau.locator(`section.colonne[data-zone=":en_cours"] [data-ticket="${id}"]`)).toBeVisible();
  // Le second écran suit sans recharger.
  await expect(marc.locator(`section.colonne[data-zone=":en_cours"] [data-ticket="${id}"]`)).toBeVisible({
    timeout: 10000,
  });
  await page.close();
  await pageMarc.close();
});

let pageTablette: Page;

test("4. écran partagé : la tablette agit au nom de Léa", async ({ browser }) => {
  const comptes = lireComptes().comptes;
  const tabletteId = comptes.tablette.utilisateur_id;

  // Claire déclare le compte « Tablette » écran partagé, dans les Paramètres.
  const page = await pageDe(browser, "claire");
  const panneau = await ouvrirPanneau(page);
  await panneau.getByRole("button", { name: "Paramètres", exact: true }).click();
  const options = panneau.locator("kf-param-options");
  const caseEcran = options.locator(`button.case-ecran[data-compte="${tabletteId}"]`);
  await expect(caseEcran).toHaveAttribute("aria-checked", "false", { timeout: 15000 });
  await caseEcran.click();
  await options.locator(".confirmation-inline button.confirmer").click();
  await expect(caseEcran).toHaveAttribute("aria-checked", "true");
  const { utilisateurs } = await claire.envoyer<{ utilisateurs: { id: string; ecran: boolean }[] }>(
    "kanban_familial/utilisateurs",
  );
  expect(utilisateurs.find((u) => u.id === tabletteId)?.ecran).toBe(true);
  await page.close();

  const jouets = await creerTicketEnfants(claire, TICKET_JOUETS);
  const origines: { membre_id: string | null; ecran_partage: boolean }[] = [];
  const espion = await clientClaire();
  await espion.abonner("kanban_familial/subscribe", (evenement) => {
    const e = evenement as {
      type: string;
      origine?: { membre_id: string | null; ecran_partage: boolean };
      changements?: { collection: string; id: string }[];
    };
    if (e.type === "changements" && e.origine && e.changements?.some((c) => c.id === jouets.id)) {
      origines.push(e.origine);
    }
  });

  pageTablette = await pageDe(browser, "tablette");
  const tablette = await ouvrirPanneau(pageTablette);
  await expect(tablette.locator("kf-qui-es-tu h1")).toHaveText("Qui es-tu ?");
  // Mode enfants automatique sur l'écran partagé.
  await expect(tablette).toHaveAttribute("data-mode-enfants", /.*/);
  await tablette.locator('kf-qui-es-tu button.bouton-enfant[data-membre="lea"]').click();

  const vue = tablette.locator("kf-vue-enfants");
  await vue
    .locator(`section.a-prendre-enfants [data-ticket="${jouets.id}"] button.preneur[data-membre="lea"]`)
    .click();
  await attendre(
    "ticket pris par Léa",
    () => ticketParTitre(claire, TICKET_JOUETS),
    (t) => t?.pris_par === "lea" && JSON.stringify(t.assignes) === '["lea"]',
  );
  await vue
    .locator(`div.couloir-enfant[data-membre="lea"] [data-ticket="${jouets.id}"] button[data-action="commencer"]`)
    .click();
  const fini = await attendre(
    "ticket commencé",
    () => ticketParTitre(claire, TICKET_JOUETS),
    (t) => t?.statut === "en_cours",
  );
  expect(fini).toMatchObject({ assignes: ["lea"], pris_par: "lea" });
  // L'historique nomme Léa : chaque changement vient d'elle, par l'écran partagé.
  await attendre("origines reçues", async () => origines.length, (n) => n >= 2);
  for (const origine of origines) expect(origine).toEqual({ membre_id: "lea", ecran_partage: true });
  espion.fermer();
});

test("5. refus d'une action interdite, dans l'interface et par le serveur", async () => {
  const tablette = pageTablette.locator("kanban-familial-panel");
  // (a) Ni Paramètres ni « Nouveau ticket » sur la tablette.
  await expect(tablette.getByRole("button", { name: "Paramètres", exact: true })).toHaveCount(0);
  await expect(tablette.getByRole("button", { name: "Nouveau ticket", exact: true })).toHaveCount(0);

  // « J'ai une idée » arrive dans Idées (création directe désactivée).
  const avant = new Set((await tableau(claire)).tickets.map((t) => t.id));
  await tablette.getByRole("button", { name: "J'ai une idée", exact: true }).click();
  const idee = tablette.locator("kf-idee-enfant");
  await idee.locator("button.tuile-idee").first().click();
  await idee.locator("button.envoyer-idee").click();
  await expect(idee.getByText("Ton idée est partie !")).toBeVisible();
  const nouvelle = await attendre(
    "idée créée",
    async () => (await tableau(claire)).tickets.filter((t) => !avant.has(t.id)),
    (l) => l.length === 1,
  );
  expect(nouvelle[0]).toMatchObject({ statut: "idee", cree_par: "lea" });

  // (b) Le serveur refuse ce que l'interface cache : une commande envoyée à la
  // main depuis la page de la tablette.
  const membresAvant = (await tableau(claire)).membres.length;
  const erreur = await tablette.evaluate(async (el) => {
    const hass = (el as unknown as { hass: { connection: { sendMessagePromise: (m: object) => Promise<unknown> } } })
      .hass;
    try {
      await hass.connection.sendMessagePromise({
        type: "kanban_familial/membre/creer",
        prenom: "Intrus",
        role: "enfant",
        couleur: "#123456",
      });
      return null;
    } catch (e) {
      return e as { code: string; message: string };
    }
  });
  expect(erreur?.code).toBe("unauthorized");
  expect(erreur?.message).toMatch(/choisissez d'abord l'enfant|réservée aux parents/);
  expect((await tableau(claire)).membres.length).toBe(membresAvant);
});
