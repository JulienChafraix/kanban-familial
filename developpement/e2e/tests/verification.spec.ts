/**
 * Lot P3-g, CA28 et CA14 (analyse 8.3) : un coup de main à vérifier, de bout
 * en bout, sur les données du parcours (projet « fumee », après « parcours »).
 *
 * 1. Claire coche Inès dans Paramètres › Options › Étoiles.
 * 2. La tablette, au nom d'Inès, passe un coup de main dans Fait : l'étoile
 *    est en attente (« Papa ou maman va vérifier »), rien n'est crédité.
 * 3. Claire voit « À vérifier (1) », dit « Pas encore » avec un mot.
 * 4. La tablette montre « à refaire » et le mot ; Inès refait la tâche.
 * 5. Claire valide (lien /kanban-familial/a-verifier) : une seule étoile.
 * 6. Un ticket/verifier envoyé à la main depuis la tablette est refusé.
 *
 * Inès est décochée en fin de test, même en échec, pour ne pas fausser les
 * autres scénarios.
 */
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { tableau, type Tableau, type Ticket } from "../donnees/exemple.ts";
import { ClientHA, attendre, clientClaire } from "../outils/ha.ts";
import { contexte, ouvrirPanneau } from "../outils/navigateur.ts";

const TITRE = "Mettre la table";
const MOT = "Il manque les verres";

interface TicketVerifie extends Ticket {
  verification?: { etat: "a_verifier"; enfants: string[] } | { etat: "refusee"; par: string | null; mot: string | null } | null;
}
type TableauEtoiles = Tableau & { tickets: TicketVerifie[]; etoiles?: Record<string, { disponible: number }> };

let claire: ClientHA;
const contextes: BrowserContext[] = [];

test.beforeAll(async () => {
  claire = await clientClaire();
});

test.afterAll(async () => {
  try {
    await claire?.envoyer("kanban_familial/membre/modifier", { membre_id: "ines", coups_de_main_a_verifier: false });
  } finally {
    claire?.fermer();
    for (const c of contextes) await c.close();
  }
});

async function page(browser: import("@playwright/test").Browser, nom: "claire" | "tablette"): Promise<Page> {
  const ctx = await contexte(browser, nom);
  contextes.push(ctx);
  return ctx.newPage();
}

async function etat(): Promise<TableauEtoiles> {
  return (await tableau(claire)) as TableauEtoiles;
}

async function leTicket(id: string): Promise<TicketVerifie | undefined> {
  return (await etat()).tickets.find((t) => t.id === id);
}

async function etoilesInes(): Promise<number> {
  return (await etat()).etoiles?.ines?.disponible ?? 0;
}

test("P3-g : Pas encore avec un mot, puis Valider : une seule étoile", async ({ browser }) => {
  // 1. Claire coche Inès dans les Paramètres.
  const pageClaire = await page(browser, "claire");
  const panneau = await ouvrirPanneau(pageClaire);
  await panneau.getByRole("button", { name: "Paramètres", exact: true }).click();
  const caseInes = panneau.locator('kf-param-verification button.case-verification[data-membre="ines"]');
  await expect(caseInes).toHaveAttribute("aria-checked", "false", { timeout: 15000 });
  await caseInes.click();
  await expect(caseInes).toHaveAttribute("aria-checked", "true");
  await expect(panneau.locator("kf-param-verification .en-clair-verification")).toContainText(
    "Inès : l'étoile arrive quand un parent a vérifié la tâche.",
  );
  await panneau.locator(".tete-parametres button.retour").click();

  // Un coup de main d'Inès, déjà commencé.
  const { ticket } = await claire.envoyer<{ ticket: Ticket }>("kanban_familial/ticket/creer", {
    titre: TITRE,
    projet: "quotidien",
    assignes: ["ines"],
    statut: "en_cours",
    nature: "coup_de_main",
    picto: "🍽️",
  });
  const id = ticket.id;
  const avant = await etoilesInes();

  // 2. La tablette, au nom d'Inès : « Fini ! ».
  const pageTablette = await page(browser, "tablette");
  const tablette = await ouvrirPanneau(pageTablette);
  await tablette.locator('kf-qui-es-tu button.bouton-enfant[data-membre="ines"]').click();
  const couloir = tablette.locator('div.couloir-enfant[data-membre="ines"]');
  const carte = couloir.locator(`[data-carte-enfant][data-ticket="${id}"]`);
  await carte.locator('button[data-action="finir"]').click();
  await attendre("ticket à vérifier", () => leTicket(id), (t) => t?.verification?.etat === "a_verifier");
  await expect(couloir.locator(".felicitation")).toHaveText("Bravo ! Papa ou maman va vérifier");
  await expect(carte.locator(".coin-etoile.attente")).toBeVisible();
  await expect(carte.locator(".boite-attente")).toHaveText("Papa ou maman va vérifier");
  await expect(tablette.locator(".tirelire .pastille-attente")).toHaveText("+1");
  expect(await etoilesInes()).toBe(avant);

  // 3. Claire : « À vérifier (1) », « Pas encore » avec un mot.
  const bouton = panneau.locator("kf-entete .a-verifier-entete");
  await expect(bouton).toHaveAttribute("aria-label", "À vérifier (1)", { timeout: 15000 });
  await bouton.click();
  const ligne = panneau.locator(`kf-coups-a-verifier .ligne-verifier[data-ticket="${id}"]`);
  await expect(ligne.locator(".qui-verifier")).toContainText("Inès");
  await ligne.getByRole("button", { name: "Pas encore" }).click();
  await ligne.locator("textarea").fill(MOT);
  await ligne.getByRole("button", { name: "Renvoyer à faire" }).click();
  await attendre(
    "ticket refusé",
    () => leTicket(id),
    (t) => t?.statut === "a_faire" && t.verification?.etat === "refusee" && t.verification.mot === MOT,
  );
  await expect(panneau.locator(".notification.info")).toContainText(`« ${TITRE} » revient dans À faire pour Inès.`);
  expect(await etoilesInes()).toBe(avant);

  // 4. La tablette : « à refaire » et le mot ; Inès refait la tâche.
  await expect(carte.locator(".puce-enfant.a-refaire")).toHaveText("à refaire", { timeout: 15000 });
  await expect(carte.locator(".mot-parent .bulle-mot")).toHaveText(MOT);
  await carte.locator('button[data-action="commencer"]').click();
  await attendre("ticket recommencé", () => leTicket(id), (t) => t?.statut === "en_cours");
  await carte.locator('button[data-action="finir"]').click();
  await attendre("ticket de nouveau à vérifier", () => leTicket(id), (t) => t?.verification?.etat === "a_verifier");
  expect(await etoilesInes()).toBe(avant);

  // 6. Le serveur refuse la vérification depuis la tablette.
  const erreur = await tablette.evaluate(async (el, ticketId) => {
    const hass = (el as unknown as { hass: { connection: { sendMessagePromise: (m: object) => Promise<unknown> } } }).hass;
    try {
      const t = await hass.connection.sendMessagePromise({ type: "kanban_familial/tableau" });
      const version = (t as { tickets: { id: string; version: number }[] }).tickets.find((x) => x.id === ticketId)?.version;
      await hass.connection.sendMessagePromise({
        type: "kanban_familial/ticket/verifier",
        ticket_id: ticketId,
        version,
        decision: "valider",
      });
      return null;
    } catch (e) {
      return e as { code: string };
    }
  }, id);
  expect(erreur?.code).toBe("unauthorized");
  expect((await leTicket(id))?.verification?.etat).toBe("a_verifier");

  // 5. Claire valide depuis le lien de la notification : une seule étoile.
  await pageClaire.goto(`/kanban-familial/a-verifier/${id}`);
  const liste = pageClaire.locator("kanban-familial-panel kf-coups-a-verifier");
  const aValider = liste.locator(`.ligne-verifier[data-ticket="${id}"]`);
  await expect(aValider.locator("textarea")).toBeVisible({ timeout: 30000 });
  // Le lien ouvre le formulaire « Pas encore » ; Retour, puis Valider.
  await aValider.locator("button.retour-refus").click();
  await aValider.getByRole("button", { name: "Valider" }).click();
  await attendre("ticket validé", () => leTicket(id), (t) => t?.statut === "fait" && !t.verification);
  await attendre("une étoile pour Inès", etoilesInes, (n) => n === avant + 1);
  await expect(pageClaire.locator("kanban-familial-panel .notification.info")).toContainText(`+1 étoile pour Inès · « ${TITRE} »`);
  await expect(liste.locator(".vide-verifier")).toHaveText("Rien à vérifier pour l'instant.");
  await expect(tablette.locator(".tirelire .pastille-attente")).toHaveCount(0);
  // Rien de plus ne vient ensuite.
  await pageClaire.waitForTimeout(2000);
  expect(await etoilesInes()).toBe(avant + 1);
});
