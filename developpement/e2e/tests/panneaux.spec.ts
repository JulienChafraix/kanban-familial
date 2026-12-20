/**
 * Lot P3-m (analyse, section 5.3) : réduire et ouvrir les panneaux, dans une
 * vraie Home Assistant. Au téléphone, « À valider » est réduit avec son
 * nombre et le prénom de Léa ; Claire l'ouvre, valide l'idée, et le bloc
 * reste ouvert après un rechargement. Au bureau, elle réduit « Fait » : la
 * bande survit au rechargement et accepte une carte, sans se rouvrir.
 *
 * Tourne avec la fumée, après le parcours (la tablette est déjà un écran
 * partagé). En fin de test, même en échec, les deux tickets sont supprimés.
 * Le choix des panneaux vit dans le stockage du contexte : rien à défaire.
 */
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { attendre, ClientHA, clientClaire, lireComptes } from "../outils/ha.ts";
import { contexte, ouvrirPanneau, vueGlobale } from "../outils/navigateur.ts";

const IDEE = "Bout en bout P3-m : un hamac dans le jardin";
const CARTE = "Bout en bout P3-m : ranger les outils";

interface Ticket {
  id: string;
  titre: string;
  statut: string;
  version: number;
  archive_le: string | null;
}

/** Glisse une carte sur une colonne (bande comprise), en plusieurs pas. */
async function glisser(page: Page, carte: Locator, cible: Locator): Promise<void> {
  await carte.hover();
  const depart = await carte.boundingBox();
  const arrivee = await cible.boundingBox();
  if (!depart || !arrivee) throw new Error("carte ou colonne invisible");
  const x = depart.x + depart.width / 2;
  const y = depart.y + Math.min(depart.height / 2, 20);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 12, y + 12, { steps: 3 });
  await page.mouse.move(arrivee.x + arrivee.width / 2, arrivee.y + 120, { steps: 12 });
  await page.mouse.up();
}

test("P3-m : panneaux réduits au téléphone et au bureau", async ({ browser }) => {
  const claire = await clientClaire();
  const tickets = async () =>
    (await claire.envoyer<{ tickets: Ticket[] }>("kanban_familial/tableau")).tickets.filter((t) => !t.archive_le);
  const parTitre = async (titre: string) => (await tickets()).find((t) => t.titre === titre);
  const tablette = await ClientHA.ouvrir(lireComptes().comptes.tablette.jetons.access_token);
  try {
    await tablette.envoyer("kanban_familial/ticket/creer", {
      titre: IDEE,
      projet: "maison",
      statut: "idee",
      au_nom_de: "lea",
    });
    const idee = await parTitre(IDEE);
    const nombre = (await tickets()).filter((t) => t.statut === "idee").length;

    // 1. Au téléphone : « À valider » est réduit, avec le nombre et « Léa ».
    const telephone = await contexte(browser, "claire", { telephone: true });
    try {
      const page = await telephone.newPage();
      let panneau = await ouvrirPanneau(page);
      const tete = () => panneau.locator('kf-a-valider button[data-replier="a-valider"]');
      const ligne = panneau.locator(`kf-a-valider .ligne-valider-enfant[data-ticket="${idee?.id}"]`);
      await expect(tete()).toHaveAttribute("aria-expanded", "false", { timeout: 30000 });
      await expect(tete().locator(".nombre")).toHaveText(String(nombre));
      await expect(tete().locator(".resume-panneau")).toContainText("Léa");
      await expect(ligne).toBeHidden();

      // 2. Claire l'ouvre et valide l'idée : le serveur la passe dans « À faire ».
      await tete().click();
      await expect(tete()).toHaveAttribute("aria-expanded", "true");
      await ligne.getByRole("button", { name: "Valider", exact: true }).click();
      await attendre("idée validée", () => parTitre(IDEE), (t) => t?.statut === "a_faire");
      await expect(ligne).toHaveCount(0, { timeout: 30000 });

      // 3. Après un rechargement, le bloc est toujours ouvert.
      panneau = await ouvrirPanneau(page);
      await expect(tete()).toHaveAttribute("aria-expanded", "true", { timeout: 30000 });
    } finally {
      await telephone.close();
    }

    // 4. Au bureau : « Fait » réduite, retrouvée après un rechargement.
    await claire.envoyer("kanban_familial/ticket/creer", {
      titre: CARTE,
      projet: "maison",
      statut: "en_cours",
      assignes: ["claire"],
    });
    const carteId = (await parTitre(CARTE))?.id;
    const bureau = await contexte(browser, "claire");
    try {
      const page = await bureau.newPage();
      let panneau = await ouvrirPanneau(page);
      await vueGlobale(panneau);
      const fait = () => panneau.locator('section.colonne[data-zone=":fait"]');
      const tete = () => fait().locator('button[data-replier="colonne:fait"]');
      await tete().click();
      await expect(fait()).toHaveClass(/reduite/);
      panneau = await ouvrirPanneau(page);
      await vueGlobale(panneau);
      await expect(tete()).toHaveAttribute("aria-expanded", "false");
      expect((await fait().boundingBox())?.width).toBeLessThan(60);

      // Une carte glissée sur la bande passe dans Fait, sans rouvrir la
      // colonne. Trois essais au plus, comme dans le parcours.
      const carte = panneau.locator(`section.colonne[data-zone=":en_cours"] [data-ticket="${carteId}"]`);
      for (let essai = 1; ; essai++) {
        await glisser(page, carte, fait());
        try {
          await attendre("carte dans Fait", () => parTitre(CARTE), (t) => t?.statut === "fait", 8000);
          break;
        } catch (erreur) {
          if (essai >= 3) throw erreur;
          await page.evaluate(() => window.getSelection()?.removeAllRanges());
        }
      }
      await expect(carte).toHaveCount(0);
      await expect(tete()).toHaveAttribute("aria-expanded", "false");
      await expect(fait().locator("[data-carte]")).toHaveCount(0);
    } finally {
      await bureau.close();
    }
  } finally {
    for (const t of await tickets()) {
      if (t.titre === IDEE || t.titre === CARTE) {
        await claire.envoyer("kanban_familial/ticket/supprimer", { ticket_id: t.id, version: t.version });
      }
    }
    tablette.fermer();
    claire.fermer();
  }
});
