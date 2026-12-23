/**
 * Contrôle du site construit (lot P4-d). Toujours sur `astro preview`, jamais
 * sur `astro dev` : la recherche n'existe que sur le site construit. Lancer
 * d'abord `npm run build`.
 */
import { defineConfig, devices } from "@playwright/test";

const CI = Boolean(process.env.CI);
const PORT = 4329;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  retries: 0,
  forbidOnly: CI,
  timeout: 60_000,
  outputDir: "test-results",
  reporter: CI
    ? [["list"], ["html", { open: "never", outputFolder: "playwright-report" }], ["github"]]
    : [["list"]],
  use: {
    ...devices["Desktop Chrome"],
    viewport: { width: 1280, height: 800 },
    baseURL: `http://127.0.0.1:${PORT}/kanban-familial/`,
    colorScheme: "light",
    trace: "retain-on-failure",
    // En local, sans télécharger de navigateur : PW_CANAL=chrome.
    ...(process.env.PW_CANAL ? { channel: process.env.PW_CANAL } : {}),
  },
  webServer: {
    command: `npx astro preview --host 127.0.0.1 --port ${PORT}`,
    url: `http://127.0.0.1:${PORT}/kanban-familial/`,
    reuseExistingServer: false,
    env: { ASTRO_TELEMETRY_DISABLED: "1" },
  },
});
