/**
 * Bout en bout du Kanban familial (lot P4, analyse 3.2.3).
 *
 * La HA de test tourne en conteneur dans GitHub Actions (e2e.yml) ; HA_URL
 * la désigne (http://localhost:8123 par défaut). Le globalSetup passe
 * l'assistant de démarrage et crée les comptes (outils/ha.ts).
 *
 * Un seul worker, et pas de nouvel essai : le parcours enchaîne ses étapes
 * sur la même instance (une seconde tentative trouverait l'intégration déjà
 * ajoutée et les membres déjà créés). Les traces et captures d'un échec sont
 * gardées pour le diagnostic.
 */
import { defineConfig, devices } from "@playwright/test";

const CI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "tests",
  globalSetup: "./outils/ha.ts",
  workers: 1,
  fullyParallel: false,
  retries: 0,
  forbidOnly: CI,
  globalTimeout: 20 * 60 * 1000,
  timeout: 3 * 60 * 1000,
  expect: { timeout: 15000 },
  outputDir: "test-results",
  reporter: CI
    ? [["list"], ["html", { open: "never", outputFolder: "playwright-report" }], ["github"]]
    : [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  use: {
    ...devices["Desktop Chrome"],
    viewport: { width: 1280, height: 800 },
    locale: "fr-FR",
    timezoneId: "Europe/Paris",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
    // En local sous Windows, sans télécharger de navigateur : PW_CANAL=msedge.
    ...(process.env.PW_CANAL ? { channel: process.env.PW_CANAL } : {}),
  },
  projects: [
    { name: "parcours", testMatch: "parcours.spec.ts" },
    // P3-f : le scénario de la langue tourne avec la fumée (même job de CI) ;
    // P3-g : celui des coups de main à vérifier aussi ; P3-h : celui des envies
    // proposées aussi ; P3-k : celui de la limite d'envies par jour aussi ;
    // P3-m : celui des panneaux réduits aussi ;
    // P3-l : celui des filtres aussi ; P3-n : celui des assistants (serveur MCP) aussi.
    {
      name: "fumee",
      testMatch: [
        "fumee.spec.ts",
        "langue.spec.ts",
        "verification.spec.ts",
        "envies.spec.ts",
        "envies-limite.spec.ts",
        "panneaux.spec.ts",
        "filtres.spec.ts",
        "assistants.spec.ts",
      ],
      dependencies: ["parcours"],
    },
    // Captures du guide (analyse 3.2.7, section 7) : lancées à part, après le
    // parcours et la fumée, sur la même instance (job de référence seulement).
    // Pas de dépendance déclarée : elle relancerait le parcours.
    // Chromium complet (nouveau mode sans interface) en français : dates et
    // heures des champs au format français (le « headless shell » les garde
    // au format américain).
    {
      name: "captures",
      testMatch: "captures.spec.ts",
      use: {
        ...(process.env.PW_CANAL ? {} : { channel: "chromium" }),
        launchOptions: { args: ["--lang=fr-FR"] },
      },
    },
  ],
});
