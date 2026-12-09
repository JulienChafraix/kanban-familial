/**
 * Lot P3-f, CA23 (analyse 7.3) : un parent choisit « English » dans
 * Paramètres › Options, l'en-tête passe en anglais sans rechargement ; il
 * revient à « Comme Home Assistant » (profil en français) et l'en-tête
 * revient en français (P3-g : la liste « À vérifier » aussi ; P3-h : « Pick
 * a wish » sur la tablette). Le réglage est remis à « auto » en fin de test, même
 * en échec, pour ne pas fausser les autres scénarios.
 */
import { expect, test } from "@playwright/test";
import { clientClaire } from "../outils/ha.ts";

/** P3-h : une envie proposée à tous, pour que la tirelire de Léa mène à la liste. */
const TITRE_ENVIE = "Bout en bout P3-h : langue";
import { contexte, ouvrirPanneau } from "../outils/navigateur.ts";

test.afterEach(async () => {
  const claire = await clientClaire();
  try {
    await claire.envoyer("kanban_familial/reglages/modifier", { langue: "auto" });
  } finally {
    claire.fermer();
  }
});

test("P3-f : « English » puis « Comme Home Assistant » dans les Paramètres", async ({ browser }) => {
  const ctx = await contexte(browser, "claire");
  try {
    const page = await ctx.newPage();
    const panneau = await ouvrirPanneau(page);
    const nouveau = panneau.locator("kf-entete button.creer");
    await expect(nouveau).toContainText("Nouveau ticket");

    await panneau.locator("kf-entete button.roue").click();
    const choix = panneau.locator(".options [role=radiogroup].choix-langue");
    await expect(choix).toBeVisible({ timeout: 30000 });
    await choix.locator('[role=radio][data-langue="en"]').click();
    // Le panneau suit le réglage reçu par l'abonnement : tout passe en anglais.
    await expect(panneau.locator("#kf-lbl-langue")).toHaveText("Language", { timeout: 30000 });
    await expect(choix.locator('[data-langue="en"]')).toHaveAttribute("aria-checked", "true");
    await expect(panneau).toHaveAttribute("lang", "en");

    await panneau.locator(".tete-parametres button.retour").click();
    await expect(nouveau).toContainText("New task");

    // P3-g (CA26) : la liste « À vérifier » en anglais, par son lien.
    await page.goto("/kanban-familial/a-verifier");
    const liste = panneau.locator("kf-coups-a-verifier");
    await expect(liste.locator("h1")).toHaveText("To check", { timeout: 30000 });
    await expect(liste.locator(".note-verifier")).toHaveText("A task you move to Done yourself gives the star straight away.");
    await liste.getByRole("button", { name: "← Back" }).click();

    // P3-h (analyse 10.3) : « Choisis une envie » en anglais sur la tablette.
    const claire = await clientClaire();
    let envieId: string | null = null;
    try {
      const creee = await claire.envoyer<{ envie_proposee: { id: string } }>("kanban_familial/envie_proposee/creer", {
        titre: TITRE_ENVIE,
        picto: "🚲",
        prix: 3,
      });
      envieId = creee.envie_proposee.id;
      const ctxTablette = await contexte(browser, "tablette");
      try {
        const tablette = await ctxTablette.newPage();
        const panneauTablette = await ouvrirPanneau(tablette);
        await panneauTablette.locator('kf-qui-es-tu button.bouton-enfant[data-membre="lea"]').click();
        const bouton = panneauTablette.locator("kf-tirelire button.bouton-envie");
        await expect(bouton).toContainText("Make a wish", { timeout: 30000 });
        await bouton.click();
        const choixEnvie = panneauTablette.locator("kf-choix-envie");
        await expect(choixEnvie.locator("h1")).toHaveText("Pick a wish", { timeout: 30000 });
        await expect(choixEnvie.locator(`.tuile-envie[data-envie="${envieId}"]`)).toBeVisible();
      } finally {
        await ctxTablette.close();
      }
    } finally {
      // Ménage, même en échec : l'envie retirée de la liste.
      const etat = await claire.envoyer<{ envies_proposees?: { id: string; titre: string; version: number; archive: boolean }[] }>(
        "kanban_familial/tableau",
      );
      for (const e of etat.envies_proposees ?? []) {
        if (e.titre === TITRE_ENVIE && !e.archive) {
          await claire.envoyer("kanban_familial/envie_proposee/archiver", {
            envie_proposee_id: e.id,
            version: e.version,
            archive: true,
          });
        }
      }
      claire.fermer();
    }

    await panneau.locator("kf-entete button.roue").click();
    await choix.locator('[role=radio][data-langue="auto"]').click();
    await expect(panneau.locator("#kf-lbl-langue")).toHaveText("Langue", { timeout: 30000 });
    await panneau.locator(".tete-parametres button.retour").click();
    await expect(nouveau).toContainText("Nouveau ticket");
    await expect(panneau).toHaveAttribute("lang", "fr");
  } finally {
    await ctx.close();
  }
});
