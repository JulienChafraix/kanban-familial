/**
 * Lot P3-f, CA23 (analyse 7.3) : un parent choisit « English » dans
 * Paramètres › Options, l'en-tête passe en anglais sans rechargement ; il
 * revient à « Comme Home Assistant » (profil en français) et l'en-tête
 * revient en français (P3-g : la liste « À vérifier » aussi). Le réglage est remis à « auto » en fin de test, même
 * en échec, pour ne pas fausser les autres scénarios.
 */
import { expect, test } from "@playwright/test";
import { clientClaire } from "../outils/ha.ts";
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
