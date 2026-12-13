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
 *
 * Lot P4-c (modes opératoires) : `toucher(cible, pause, { etape })` note
 * aussi, pour l'étape, le texte de la cible (le bouton cité par le
 * sous-titre) et l'image de la page écrite, prise au moment du geste ;
 * `capture(etape, zone)` note une image à un autre moment (un résultat à
 * l'écran). Sans options, rien ne change pour les prises de P4-b.
 */
import type { Locator, Page } from "@playwright/test";
import { remonterCurseur } from "./curseur.ts";
import type { NomEcran, Prise } from "./prise.ts";

/** Options d'un geste d'un mode opératoire (lot P4-c). */
export interface OptionsGeste {
  /** L'étape dont ce geste est le bouton : son texte et son image sont notés. */
  etape?: string;
  /** La région de l'image (par défaut, la cible) ; plusieurs : leur réunion. */
  zone?: Locator | Locator[];
  /** Ne pas noter l'image (une autre la note dans l'étape). */
  sansCapture?: boolean;
  /** Ne pas noter le texte (geste secondaire de l'étape). */
  sansBouton?: boolean;
}

/**
 * Le texte d'un élément tel qu'à l'écran : innerText, sinon aria-label.
 *
 * Les boutons de Home Assistant (ha-button, ha-fab, éléments de la barre
 * latérale) portent souvent leur texte dans un slot : le bouton intérieur
 * n'a alors pas d'innerText. On lit dans ce cas l'hôte du shadow DOM, ou son
 * attribut label, tant que ce texte reste court (un libellé, pas un écran).
 */
export async function texteDe(cible: Locator): Promise<string> {
  const brut = await cible
    .evaluate((el) => {
      const html = el as HTMLElement;
      const propre = (e: HTMLElement) => (e.innerText ?? e.textContent ?? "").trim();
      const texte = propre(html) || html.getAttribute("aria-label") || html.getAttribute("title") || "";
      if (texte) return texte;
      const racine = html.getRootNode();
      if (racine instanceof ShadowRoot) {
        const hote = racine.host as HTMLElement;
        const deHote = propre(hote) || hote.getAttribute("label") || hote.getAttribute("aria-label") || "";
        if (deHote.length <= 60) return deHote;
      }
      return "";
    })
    .catch(() => "");
  if (brut.trim()) return brut.replace(/\s+/g, " ").trim();
  // Dernier recours : le nom accessible, tel que l'arbre d'accessibilité le
  // calcule (contenu des slots compris).
  const arbre = await cible.ariaSnapshot({ timeout: 2000 }).catch(() => "");
  return (/^- [\w-]+ "([^"]+)"/m.exec(arbre)?.[1] ?? "").replace(/\s+/g, " ").trim();
}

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
  /** Lot P4-c : l'écran filmé, pour les images des étapes. */
  readonly ecran: NomEcran;
  private position: [number, number];

  constructor(page: Page, tactile: boolean, prise: () => Prise | null, ecran?: NomEcran) {
    this.page = page;
    this.tactile = tactile;
    this.prise = prise;
    this.ecran = ecran ?? (tactile ? "tablette" : "ordinateur");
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
  async toucher(cible: Locator, pause = PAUSE, options: OptionsGeste = {}): Promise<void> {
    await cible.waitFor({ state: "visible", timeout: 30000 });
    await remonterCurseur(this.page);
    const [x, y] = await this.centre(cible);
    const etape = options.etape;
    if (etape && !options.sansBouton) this.prise()?.noterBouton(etape, await texteDe(cible));
    // Le cadre de l'image est lu avant le geste : la zone peut disparaître
    // juste après (un écran qui change).
    const cadre = etape && !options.sansCapture ? await this.cadre(options.zone ?? cible) : null;
    await attendre(AVANT);
    if (this.tactile) {
      // L'image de l'étape juste avant le toucher : le toucher change souvent
      // l'écran (« Qui es-tu ? », une carte qui passe dans Fait).
      if (etape && cadre) this.noter(etape, cadre);
      await cible.tap();
    } else {
      await this.allerA(x, y);
      // La flèche est sur le bouton, juste avant le clic.
      if (etape && cadre) this.noter(etape, cadre);
      await cible.click();
    }
    await attendre(pause);
  }

  /**
   * Lot P4-c : le cadre d'une zone à l'écran (px CSS), ou null si elle est
   * invisible. Plusieurs zones : le plus petit cadre qui les contient toutes
   * (par exemple l'avatar et la bulle « Bravo ! », sans toute la largeur).
   */
  private async cadre(
    zone: Locator | Locator[],
  ): Promise<{ x: number; y: number; width: number; height: number } | null> {
    const zones = Array.isArray(zone) ? zone : [zone];
    const boites = await Promise.all(zones.map((z) => z.boundingBox({ timeout: 5000 }).catch(() => null)));
    if (boites.length === 0 || boites.some((b) => !b)) {
      console.warn("Capture d'étape : zone invisible, image non notée.");
      return null;
    }
    const sures = boites as { x: number; y: number; width: number; height: number }[];
    const x = Math.min(...sures.map((b) => b.x));
    const y = Math.min(...sures.map((b) => b.y));
    const droite = Math.max(...sures.map((b) => b.x + b.width));
    const bas = Math.max(...sures.map((b) => b.y + b.height));
    return { x, y, width: droite - x, height: bas - y };
  }

  private noter(etape: string, boite: { x: number; y: number; width: number; height: number }): void {
    const vue = this.page.viewportSize() ?? { width: 1280, height: 800 };
    this.prise()?.noterCapture(etape, {
      t: Date.now(),
      ecran: this.ecran,
      x: Math.round(boite.x),
      y: Math.round(boite.y),
      largeur: Math.round(boite.width),
      hauteur: Math.round(boite.height),
      vue: { largeur: vue.width, hauteur: vue.height },
      // La densité des fenêtres des prises (playwright.videos.config.ts).
      densite: this.ecran === "telephone" ? 2 : 1.5,
    });
  }

  /**
   * Lot P4-c : note l'image d'une étape, maintenant, cadrée sur `zone`
   * (son cadre à l'écran, en pixels CSS). Le montage la tire de la vidéo.
   */
  async capture(etape: string, zone: Locator | Locator[]): Promise<void> {
    if (!this.prise()) return;
    const boite = await this.cadre(zone);
    if (boite) this.noter(etape, boite);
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
