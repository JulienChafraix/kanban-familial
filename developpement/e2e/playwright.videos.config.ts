/**
 * Les prises des vidéos de présentation (lot P4-b, analyse 5.1).
 *
 * Lancées par developpement/outils/video/refaire.sh (et le workflow
 * videos.yml), sur une HA jetable neuve, une par langue :
 *
 *   VIDEO_LANGUE=fr HA_LANGUE=fr npx playwright test -c playwright.videos.config.ts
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

export default defineConfig({
  testDir: "videos",
  // Seulement les prises de P4-b : celles des modes opératoires (lot P4-c,
  // videos/modes/) ont leur configuration, playwright.modes.config.ts.
  testMatch: "prises.spec.ts",
  globalSetup: "./outils/ha.ts",
  workers: 1,
  fullyParallel: false,
  retries: 0,
  forbidOnly: CI,
  globalTimeout: 40 * 60 * 1000,
  timeout: 6 * 60 * 1000,
  expect: { timeout: 20000 },
  outputDir: "test-results-videos",
  // En CI, pas de rapport HTML : il embarque les étapes (et les jetons de la
  // HA de test) dans index.html, que la purge ne peut que refuser. Les traces
  // des prises ratées restent dans test-results-videos (purgées).
  reporter: CI
    ? [["list"], ["github"]]
    : [["list"], ["html", { open: "never", outputFolder: "playwright-report-videos" }]],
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
