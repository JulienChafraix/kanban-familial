/**
 * Les gestes des prises, lents et lisibles (lot P4-b, analyse 4.2).
 *
 * - toucher(cible) : la cible est amenée à l'écran ; sur ordinateur, la
 *   souris y va en 25 pas (700 ms environ), puis clic ; sur un écran
 *   tactile, tap(). Pause de 300 ms avant, et PAUSE (1200 ms) après.
 * - ecrire(champ, texte) : caractère par caractère, 70 ms chacun.
 * - glisser(carte, colonne, reussi) : souris enfoncée, 40 pas, pause
 *   au-dessus de la colonne, puis relâchée. Même contournement que le
 *   parcours (sélection effacée, trois essais au plus) ; le repère
 *   « glisser » est posé au début de l'essai réussi.
 * - survoler(cible) : la souris s'y pose, sans clic.
 * - pause(ms), repere(nom).
 */
import type { Locator, Page } from "@playwright/test";
import { remonterCurseur } from "./curseur.ts";
import type { Prise } from "./prise.ts";

/** Pause après chaque geste (CA3 : au moins 1 s). */
export const PAUSE = 1200;
const AVANT = 300;
const PAS_SOURIS = 25;
const DUREE_SOURIS = 700;
const PAR_CARACTERE = 70;

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Courbe douce (début et fin lents) pour les déplacements de la souris. */
function doux(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

export class Gestes {
  readonly page: Page;
  readonly tactile: boolean;
  private readonly prise: () => Prise | null;
  private position: [number, number];

  constructor(page: Page, tactile: boolean, prise: () => Prise | null) {
    this.page = page;
    this.tactile = tactile;
    this.prise = prise;
    const taille = page.viewportSize() ?? { width: 1280, height: 800 };
    this.position = [taille.width * 0.62, taille.height * 0.72];
  }

  repere(nom: string): void {
    this.prise()?.repere(nom);
  }

  async pause(ms = PAUSE): Promise<void> {
    await attendre(ms);
  }

  /** Déplace la souris en douceur (ordinateur seulement). */
  async allerA(x: number, y: number, pas = PAS_SOURIS, duree = DUREE_SOURIS): Promise<void> {
    if (this.tactile) return;
    const [x0, y0] = this.position;
    for (let i = 1; i <= pas; i += 1) {
      const t = doux(i / pas);
      await this.page.mouse.move(x0 + (x - x0) * t, y0 + (y - y0) * t);
      await attendre(duree / pas);
    }
    this.position = [x, y];
  }

  private async centre(cible: Locator): Promise<[number, number]> {
    await cible.scrollIntoViewIfNeeded();
    const boite = await cible.boundingBox();
    if (!boite) throw new Error("cible invisible");
    return [boite.x + boite.width / 2, boite.y + boite.height / 2];
  }

  /** Amène la souris sur la cible, sans cliquer. */
  async survoler(cible: Locator, pause = 600): Promise<void> {
    await remonterCurseur(this.page);
    const [x, y] = await this.centre(cible);
    await this.allerA(x, y);
    await attendre(pause);
  }

  /** Un clic (ordinateur) ou un toucher (tablette, téléphone). */
  async toucher(cible: Locator, pause = PAUSE): Promise<void> {
    await cible.waitFor({ state: "visible", timeout: 30000 });
    await remonterCurseur(this.page);
    const [x, y] = await this.centre(cible);
    await attendre(AVANT);
    if (this.tactile) {
      await cible.tap();
    } else {
      await this.allerA(x, y);
      await cible.click();
    }
    await attendre(pause);
  }

  /** Saisie lente, caractère par caractère, après un toucher du champ. */
  async ecrire(champ: Locator, texte: string, pause = PAUSE): Promise<void> {
    await this.toucher(champ, 300);
    await champ.pressSequentially(texte, { delay: PAR_CARACTERE });
    await attendre(pause);
  }

  /**
   * Glisser une carte vers une colonne (ordinateur). ``reussi`` dit si le
   * serveur a reçu le déplacement ; sinon on recommence (trois essais).
   */
  async glisser(carte: Locator, colonne: Locator, reussi: () => Promise<boolean>): Promise<number> {
    for (let essai = 1; ; essai += 1) {
      await remonterCurseur(this.page);
      const depart = await carte.boundingBox();
      const arrivee = await colonne.boundingBox();
      if (!depart || !arrivee) throw new Error("carte ou colonne invisible");
      const x = depart.x + depart.width / 2;
      const y = depart.y + Math.min(depart.height / 2, 20);
      await this.allerA(x, y);
      await attendre(400);
      this.repere("glisser");
      await this.page.mouse.down();
      // Au-delà du seuil de démarrage (4 px), puis en 40 pas.
      await this.page.mouse.move(x + 6, y + 6, { steps: 3 });
      this.position = [x + 6, y + 6];
      const cx = arrivee.x + arrivee.width / 2;
      const cy = arrivee.y + Math.min(arrivee.height / 2, 160);
      await this.allerA(cx, cy, 40, 1400);
      await attendre(700);
      await this.page.mouse.up();
      this.repere("depose");
      await attendre(PAUSE);
      if (await reussi()) return essai;
      if (essai >= 3) throw new Error("glisser : trois essais sans déplacement");
      await this.page.evaluate(() => window.getSelection()?.removeAllRanges());
    }
  }
}
