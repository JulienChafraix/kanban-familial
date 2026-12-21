/**
 * Les prises des modes opératoires (lot P4-c, analyse 7.1), sur le modèle de
 * playwright.videos.config.ts (P4-b), qui ne les ramasse pas.
 *
 * Lancées par developpement/outils/video/refaire.sh <l> modes[-a|-b|-c] :
 *
 *   MODES_LOT=c VIDEO_LANGUE=fr HA_LANGUE=fr npx playwright test -c playwright.modes.config.ts
 *
 * MODES_LOT : a, b, c, d, ou « modes » (les quatre, dans l'ordre, sur la même HA :
 * le premier réglage du lot a a besoin d'une HA vierge).
 *
 * Les images viennent de page.screencast (videos/outils/prise.ts), pas de
 * l'option « video » de Playwright, laissée à « off ». Un seul worker, pas de
 * nouvel essai : les prises s'enchaînent sur la même instance.
 */
import { defineConfig, devices } from "@playwright/test";
import { lancementLangue, locale } from "./outils/navigateur.ts";

const CI = Boolean(process.env.CI);
const LANGUE = process.env.VIDEO_LANGUE === "en" ? "en" : "fr";
const LOCALE = locale(LANGUE);
const LANCEMENT = lancementLangue(LANGUE);
const LOT = process.env.MODES_LOT ?? "modes";
const LOTS = LOT === "modes" ? ["a", "b", "c", "d"] : [LOT];
if (!LOTS.every((l) => ["a", "b", "c", "d"].includes(l))) throw new Error(`MODES_LOT inconnu : ${LOT}`);

export default defineConfig({
  testDir: "videos/modes",
  testMatch: LOTS.map((l) => `lot-${l}.spec.ts`),
  globalSetup: "./outils/ha.ts",
  workers: 1,
  fullyParallel: false,
  retries: 0,
  forbidOnly: CI,
  // En CI, un lot (a, b ou c) a 40 min : il reste au job (80 min) de quoi
  // monter, vérifier, purger et déposer avant que GitHub ne le tue. La cible
  // « modes » (les trois lots, sur le poste) garde 75 min.
  globalTimeout: (CI && LOT !== "modes" ? 40 : 75) * 60 * 1000,
  timeout: 8 * 60 * 1000,
  expect: { timeout: 20000 },
  outputDir: "test-results-modes",
  // En CI, pas de rapport HTML : il embarque les étapes (et les jetons de la
  // HA de test) dans index.html, que la purge ne peut que refuser. Les traces
  // des prises ratées restent dans test-results-modes (purgées).
  reporter: CI
    ? [["list"], ["github"]]
    : [["list"], ["html", { open: "never", outputFolder: "playwright-report-modes" }]],
  use: {
    ...devices["Desktop Chrome"],
    viewport: { width: 1280, height: 800 },
    locale: LOCALE,
    timezoneId: "Europe/Paris",
    // Sans les captures de la trace : elles passent par un screencast à la
    // taille par défaut (800×800 au plus), qui peut verrouiller celui des
    // prises (images de 800×500 au lieu de 1920×1200).
    trace: { mode: "retain-on-failure", screenshots: false, snapshots: true, sources: true },
    screenshot: "only-on-failure",
    video: "off",
    // Un geste qui ne trouve pas sa cible échoue vite, au lieu de bloquer la prise.
    actionTimeout: 30000,
    // Chromium complet (nouveau mode sans interface), comme les captures :
    // dates des champs dans la langue de la vidéo.
    ...(process.env.PW_CANAL ? { channel: process.env.PW_CANAL } : { channel: "chromium" }),
    // Le screencast livre ses images à la densité de la fenêtre, pas à celle
    // émulée par le contexte : la fenêtre est donc forcée à 1,5 (ordinateur et
    // tablette, 1920×1200). Le téléphone a son navigateur, à 2 (prises.spec.ts).
    // La langue passe aussi par l'environnement (LANG, LANGUAGE) : sous Linux,
    // Chromium ignore --lang pour le format des champs de date.
    launchOptions: { args: [...LANCEMENT.args, "--force-device-scale-factor=1.5"], env: LANCEMENT.env },
  },
});
