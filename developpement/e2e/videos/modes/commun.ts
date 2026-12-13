/**
 * Ce que partagent les prises des modes opératoires (lot P4-c, analyse 7.1).
 *
 * Repris de prises.spec.ts (P4-b), qui n'en dépend pas et reste tel quel :
 * les écrans (ordinateur, tablette, téléphone), le panneau prêt, le début et
 * la fin d'une prise. S'y ajoutent les étapes : `etape("<id>")` pose le
 * repère d'une étape (celui que cite outils/video/modes/modes.toml), dans
 * l'ordre de ce fichier, et tient chaque étape au moins sa durée à l'écran,
 * pour que le montage la passe à vitesse normale.
 *
 * Les sélecteurs sont ceux des tests de bout en bout (data-*, classes) ;
 * aucun texte de l'interface n'est cherché, sauf les noms du jeu de
 * démonstration (donnees/<langue>.ts) et les libellés de Home Assistant.
 */
import { readFileSync } from "node:fs";
import { expect, test, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { contexte, type OptionsContexte } from "../../outils/navigateur.ts";
import { clientClaire, type NomCompte } from "../../outils/ha.ts";
import { ajouterCurseur } from "../outils/curseur.ts";
import { Gestes } from "../outils/geste.ts";
import { LANGUE, Prise, type EnregistreurExterne, type NomEcran } from "../outils/prise.ts";
import { TABLEAU_TABLETTE } from "../preparer.ts";

export { LANGUE };

const MODES_TOML = new URL("../../../outils/video/modes/modes.toml", import.meta.url);

/**
 * Les étapes de chaque mode et leur durée à l'écran (s), lues dans
 * modes.toml. Lecture minimale, suffisante pour ce fichier : un bloc
 * `[[modes.<mode>.etapes]]`, puis `id = "…"` et `duree = N`.
 */
export function etapesDesModes(texte = readFileSync(MODES_TOML, "utf-8")): Map<string, Map<string, number>> {
  const resultat = new Map<string, Map<string, number>>();
  let mode = "";
  let id = "";
  for (const ligne of texte.split(/\r?\n/)) {
    const bloc = /^\[\[modes\.([\w-]+)\.etapes\]\]/.exec(ligne);
    if (bloc) {
      mode = bloc[1];
      id = "";
      if (!resultat.has(mode)) resultat.set(mode, new Map());
      continue;
    }
    if (/^\[/.test(ligne)) {
      mode = "";
      continue;
    }
    if (!mode) continue;
    const champId = /^id\s*=\s*"([\w]+)"/.exec(ligne);
    if (champId) id = champId[1];
    const champDuree = /^duree\s*=\s*([\d.]+)/.exec(ligne);
    if (champDuree && id) resultat.get(mode)?.set(id, Number(champDuree[1]));
  }
  return resultat;
}

const ETAPES = etapesDesModes();

// La prise en cours, et les contextes à fermer après chaque prise.
let courante: Prise | null = null;
let attendues: string[] = [];
let durees = new Map<string, number>();
const contextes: BrowserContext[] = [];

export function prise(): Prise | null {
  return courante;
}

/** Après chaque prise (afterEach des lots) : arrêt, puis fermeture. */
export async function nettoyer(): Promise<void> {
  // Une prise interrompue par une erreur est tout de même arrêtée : ses
  // images et ses repères servent au diagnostic.
  if (courante) {
    await courante.arreter().catch(() => undefined);
    courante = null;
  }
  for (const c of contextes.splice(0)) await c.close().catch(() => undefined);
}

/** Un écran de prise : contexte, page, gestes. */
export async function ecran(
  navigateur: Browser,
  compte: NomCompte,
  type: Exclude<NomEcran, "telephone">,
  options: Partial<OptionsContexte> = {},
): Promise<{ page: Page; gestes: Gestes }> {
  const reglages: OptionsContexte =
    type === "tablette"
      ? { densite: 1.5, tactile: true, sansBarreLaterale: true, langue: LANGUE, animations: true }
      : { densite: 1.5, langue: LANGUE, animations: true };
  const ctx = await contexte(navigateur, compte, { ...reglages, ...options });
  contextes.push(ctx);
  const tactile = type !== "ordinateur";
  await ajouterCurseur(ctx, tactile);
  const page = await ctx.newPage();
  return { page, gestes: new Gestes(page, tactile, () => courante, type) };
}

/** Le panneau chargé (instantané reçu, polices prêtes). */
export async function panneauPret(page: Page, chemin = "/kanban-familial"): Promise<Locator> {
  await page.goto(chemin);
  const panneau = page.locator("kanban-familial-panel");
  await expect(panneau).toBeAttached({ timeout: 30000 });
  await expect
    .poll(() => panneau.evaluate((el) => (el as unknown as { _etat: unknown })._etat !== null), { timeout: 30000 })
    .toBe(true);
  await page.evaluate(() => document.fonts.ready);
  return panneau;
}

/** Vue globale (premier onglet), sans geste filmé. */
export async function globale(panneau: Locator): Promise<void> {
  await panneau.locator("nav.onglets-vues button").first().click();
  await expect(panneau.locator('section.colonne[data-zone=":a_faire"]')).toBeVisible();
}

/** La carte murale de la tablette, sur « Qui es-tu ? ». */
export async function carteTablette(page: Page): Promise<Locator> {
  await page.goto(`/${TABLEAU_TABLETTE}/kanban`);
  const carte = page.locator("kanban-familial-card");
  await expect(carte.locator("kf-qui-es-tu")).toBeVisible({ timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  return carte;
}

/**
 * Les réparations en attente (une alerte de Home Assistant Alerts, par
 * exemple) sont ignorées au début de chaque prise : sinon, un badge « 1 »
 * s'affiche sur « Paramètres », dans la barre latérale (relecture : il
 * restait dans les lots b et c, et une réparation peut naître en cours de
 * lot). La barre latérale suit le registre en direct.
 */
export async function ignorerReparations(): Promise<void> {
  const client = await clientClaire();
  try {
    const { issues } = await client.envoyer<{ issues: { domain: string; issue_id: string; ignored: boolean }[] }>(
      "repairs/list_issues",
    );
    for (const probleme of issues.filter((i) => !i.ignored)) {
      await client
        .envoyer("repairs/ignore_issue", { domain: probleme.domain, issue_id: probleme.issue_id, ignore: true })
        .catch(() => undefined);
    }
  } finally {
    client.fermer();
  }
}

/** Démarre la prise d'un mode (son nom est celui du mode). */
export async function demarrer(
  mode: string,
  ecrans: [NomEcran, Page][],
  externes: EnregistreurExterne[] = [],
): Promise<Prise> {
  const connues = ETAPES.get(mode);
  if (!connues) throw new Error(`mode inconnu de modes.toml : ${mode}`);
  durees = connues;
  attendues = [...connues.keys()];
  await ignorerReparations();
  for (const [, page] of ecrans) await page.waitForTimeout(800);
  courante = await Prise.demarrer(mode, ecrans, externes);
  return courante;
}

/**
 * Attend que l'étape en cours n'ait plus que `avant` secondes à tenir : pour
 * un geste dont l'effet est bref (la bulle « Bravo ! »), qui doit tomber
 * dans l'étape suivante.
 */
export async function finDEtape(avant: number): Promise<void> {
  const p = courante;
  if (!p || !p.etapeEnCours) return;
  const voulu = 1000 * ((durees.get(p.etapeEnCours) ?? 0) - avant);
  const reste = voulu - (Date.now() - p.debutEtape);
  if (reste > 0) await new Promise((r) => setTimeout(r, reste));
}

/** Tient l'étape en cours au moins sa durée à l'écran. */
async function tenir(): Promise<void> {
  const p = courante;
  if (!p || !p.etapeEnCours) return;
  const voulu = 1000 * (durees.get(p.etapeEnCours) ?? 0);
  const reste = voulu - (Date.now() - p.debutEtape);
  if (reste > 0) await new Promise((r) => setTimeout(r, reste));
}

/**
 * Le début d'une étape : celle que modes.toml attend à ce rang (sinon
 * erreur), après avoir tenu la précédente sa durée.
 */
export async function etape(id: string): Promise<void> {
  const p = courante;
  if (!p) throw new Error(`étape « ${id} » hors d'une prise`);
  const attendue = attendues.shift();
  if (attendue !== id) throw new Error(`étape « ${id} » : « ${attendue ?? "aucune"} » attendue (ordre de modes.toml)`);
  await tenir();
  p.etape(id);
}

/** Fin de la prise : la dernière étape tenue, puis l'arrêt. */
export async function arreter(): Promise<void> {
  if (attendues.length) throw new Error(`étapes jamais posées : ${attendues.join(", ")}`);
  await tenir();
  const p = courante;
  courante = null;
  await p?.arreter();
}

/** Une mise en place qui ne doit pas faire échouer une prise de plus. */
export function configurer(minutes: number): void {
  test.setTimeout(minutes * 60 * 1000);
}
