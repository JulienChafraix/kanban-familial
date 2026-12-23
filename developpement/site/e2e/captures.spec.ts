/**
 * Captures à regarder (contrôle visuel de l'analyse), dans captures/ : une page
 * de chaque type, au bureau et au téléphone, en clair et en sombre.
 */
import { test } from "@playwright/test";

const PAGES = {
  accueil: "",
  "accueil-en": "en/",
  guide: "guide/quotidien/",
  mode: "pas-a-pas/enfants-01-qui-es-tu/",
  videos: "videos/",
  assistants: "assistants/",
  versions: "versions/",
  "versions-en": "en/versions/",
  "404": "adresse-inconnue/",
};
const TAILLES = { bureau: { width: 1280, height: 800 }, mobile: { width: 375, height: 812 } };
const THEMES = { clair: "light", sombre: "dark" } as const;

for (const [taille, viewport] of Object.entries(TAILLES)) {
  for (const [theme, colorScheme] of Object.entries(THEMES)) {
    test.describe(() => {
      test.use({ viewport, colorScheme });
      test(`captures ${taille}, thème ${theme}`, async ({ page }) => {
        for (const [nom, chemin] of Object.entries(PAGES)) {
          await page.goto(chemin, { waitUntil: "networkidle" });
          const accueil = nom.startsWith("accueil");
          if (accueil) {
            // Les images des clips ne se chargent qu'à leur approche.
            await page.evaluate(async () => {
              for (const image of document.images) image.loading = "eager";
              await Promise.all([...document.images].map((image) => image.decode()));
            });
          }
          // Chrome montre un arc de chargement sur chaque lecteur, moins d'une seconde.
          if (await page.locator("video").count()) await page.waitForTimeout(1200);
          await page.screenshot({ path: `captures/${nom}-${taille}-${theme}.png`, fullPage: accueil });
        }
      });
    });
  }
}
