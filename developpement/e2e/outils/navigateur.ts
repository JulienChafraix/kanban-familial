/**
 * Contextes de navigateur connectés à la HA de test (analyse 3.2.2, point 7).
 *
 * Les jetons d'un compte sont posés dans localStorage.hassTokens avant le
 * chargement de la page : le frontend de HA les lit au démarrage
 * (loadTokens). On évite ainsi la page de connexion, dont la structure
 * change d'une version de HA à l'autre.
 */
import type { Browser, BrowserContext, Locator, Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { CLIENT_ID, HA_URL, lireComptes, type NomCompte } from "./ha.ts";

export const TABLETTE = { width: 1280, height: 800 };

/** Téléphone des captures du guide (390 × 844, double densité). */
export const TELEPHONE = { width: 390, height: 844 };

export interface OptionsContexte {
  /** Téléphone : 390 × 844 en double densité, tactile. */
  telephone?: boolean;
  /** Barre latérale de HA masquée (comme sur une tablette en mode kiosque). */
  sansBarreLaterale?: boolean;
  /**
   * Lot P4-b (vidéos) : langue du navigateur, « fr » (fr-FR, par défaut) ou
   * « en » (en-GB, l'anglais du guide).
   */
  langue?: "fr" | "en";
  /** Lot P4-b : densité de l'écran (deviceScaleFactor), pour des images nettes. */
  densite?: number;
  /** Lot P4-b : écran tactile (hasTouch), pour les gestes au doigt. */
  tactile?: boolean;
  /** Lot P4-b : animations du panneau visibles (« no-preference ») ou réduites (par défaut). */
  animations?: boolean;
}

/** Locale du navigateur pour une langue de vidéo (lot P4-b). */
export function locale(langue: "fr" | "en" | undefined): string {
  return langue === "en" ? "en-GB" : "fr-FR";
}

/**
 * Lancement de Chromium pour une langue de vidéo (lot P4-b) : `--lang` et
 * l'environnement. Sous Linux, Chromium ignore `--lang` et prend sa langue
 * dans LANGUAGE et LANG, dont dépend le format des champs de date
 * (jj/mm/aaaa en fr-FR comme en en-GB, et non mm/jj/aaaa).
 */
export function lancementLangue(langue: "fr" | "en" | undefined): {
  args: string[];
  env: Record<string, string>;
} {
  const env: Record<string, string> = {};
  for (const [cle, valeur] of Object.entries(process.env)) if (valeur !== undefined) env[cle] = valeur;
  delete env.LC_ALL;
  delete env.LC_MESSAGES;
  delete env.LC_TIME;
  if (langue === "en") Object.assign(env, { LANG: "en_GB.UTF-8", LANGUAGE: "en_GB:en" });
  else Object.assign(env, { LANG: "fr_FR.UTF-8", LANGUAGE: "fr_FR:fr" });
  return { args: [`--lang=${locale(langue)}`], env };
}

export async function contexte(
  browser: Browser,
  nom: NomCompte,
  options: OptionsContexte = {},
): Promise<BrowserContext> {
  const { jetons } = lireComptes().comptes[nom];
  const context = await browser.newContext({
    baseURL: HA_URL,
    viewport: options.telephone ? TELEPHONE : TABLETTE,
    ...(options.telephone ? { deviceScaleFactor: 2, isMobile: true, hasTouch: true } : {}),
    ...(options.densite ? { deviceScaleFactor: options.densite } : {}),
    ...(options.tactile ? { hasTouch: true } : {}),
    locale: locale(options.langue),
    timezoneId: "Europe/Paris",
    reducedMotion: options.animations ? "no-preference" : "reduce",
  });
  if (options.sansBarreLaterale) {
    await context.addInitScript(() => {
      window.localStorage.setItem("dockedSidebar", JSON.stringify("always_hidden"));
    });
  }
  await context.addInitScript(
    ({ jetons, hassUrl, clientId }) => {
      // Seulement au premier chargement : le frontend rafraîchit ensuite
      // lui-même ses jetons et les réécrit.
      if (window.localStorage.getItem("hassTokens")) return;
      window.localStorage.setItem(
        "hassTokens",
        JSON.stringify({
          ...jetons,
          hassUrl,
          clientId,
          expires: Date.now() + jetons.expires_in * 1000,
        }),
      );
    },
    { jetons, hassUrl: HA_URL, clientId: CLIENT_ID },
  );
  return context;
}

/** Ouvre le panneau du Kanban et attend son tableau (ou « Qui es-tu ? »). */
export async function ouvrirPanneau(page: Page): Promise<Locator> {
  await page.goto("/kanban-familial");
  const panneau = page.locator("kanban-familial-panel");
  await expect(panneau).toBeAttached({ timeout: 30000 });
  await expect(panneau.locator("kf-entete")).toBeAttached({ timeout: 30000 });
  return panneau;
}

/** Passe sur la vue « Globale » (colonnes, sans couloirs). */
export async function vueGlobale(panneau: Locator): Promise<void> {
  await panneau.locator("nav.onglets-vues button", { hasText: "Globale" }).click();
  await expect(panneau.locator('section.colonne[data-zone=":a_faire"]')).toBeVisible();
}
