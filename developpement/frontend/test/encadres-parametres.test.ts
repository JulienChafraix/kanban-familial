// 1.8.0 : en thème sombre, les encadrés des Paramètres gardaient un fond clair
// sous le texte clair du thème. jsdom ne calcule pas les couleurs : le fond
// déclaré est résolu ici, puis son contraste avec les textes est mesuré.
import { describe, expect, it } from "vitest";
import { THEME_SOMBRE } from "../demo/theme-demo.ts";
import { stylesModeles } from "../src/theme-modeles.ts";
import { stylesVerification } from "../src/theme-verification.ts";

const THEMES = {
  clair: { surface: "#ffffff", textes: ["#17212c", "#566373"] },
  sombre: {
    surface: THEME_SOMBRE["--card-background-color"]!,
    textes: [THEME_SOMBRE["--primary-text-color"]!, THEME_SOMBRE["--secondary-text-color"]!],
  },
};

const rvb = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function luminance(couleur: number[]): number {
  const [r, v, b] = couleur.map((c) => {
    const x = c / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * v + 0.0722 * b;
}

function contraste(a: number[], b: number[]): number {
  const [haut, bas] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (haut + 0.05) / (bas + 0.05);
}

/** Fond de la dernière règle qui vise ce sélecteur, variables et mélange résolus. */
function fond(cssBrut: string, selecteur: string, surface: string): number[] {
  const css = cssBrut.replace(/\/\*[\s\S]*?\*\//g, "");
  const fonds = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, cibles]) => cibles!.split(",").some((c) => c.trim() === selecteur))
    .map(([, , corps]) => /background:\s*([^;]+);/.exec(corps!)?.[1])
    .filter((v) => v !== undefined);
  let valeur = fonds.at(-1) ?? "";
  for (let v; (v = /^var\((--[\w-]+)\)$/.exec(valeur)); )
    valeur = new RegExp(`${v[1]}:\\s*([^;]+);`).exec(css)?.[1] ?? "";
  if (/^#[0-9a-f]{6}$/i.test(valeur)) return rvb(valeur);
  const melange = /^color-mix\(in srgb, (#[0-9a-f]{6}) (\d+)%, var\(--kf-surface\)\)$/i.exec(valeur);
  if (!melange) throw new Error(`Fond non reconnu pour ${selecteur} : « ${valeur} »`);
  const part = Number(melange[2]) / 100;
  const base = rvb(surface);
  return rvb(melange[1]!).map((c, i) => c * part + base[i]! * (1 - part));
}

describe("Paramètres : encadrés lisibles en thème clair et en thème sombre", () => {
  const encadres: [string, string][] = [
    [stylesVerification.cssText, ".en-clair-verification"],
    [stylesVerification.cssText, ".en-clair-limite"],
    [stylesModeles.cssText, ".encadre-clair"],
    [stylesModeles.cssText, ".ligne-param-modele.courante .choisir-param-modele"],
  ];
  for (const [theme, { surface, textes }] of Object.entries(THEMES))
    it.each(encadres)(`thème ${theme} : 4,5:1 au moins (%#)`, (css, selecteur) => {
      for (const texte of textes)
        expect(contraste(rvb(texte), fond(css, selecteur, surface)), `${selecteur}, ${texte}`).toBeGreaterThanOrEqual(4.5);
    });
});
