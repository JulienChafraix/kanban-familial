/**
 * P3-h : picto d'une envie proposée (émoji, ou icône mdi:nom par kf-icone),
 * avec une teinte de fond douce tirée du picto (maquettes EnviesEnfant et
 * ParametresEnvies). Toujours décoratif : le titre porte le sens.
 */
import { html } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { typePicto } from "../etat/picto.ts";
import "./kf-icone.ts";

/** Teintes des maquettes, par picto ; les autres prennent une teinte calculée. */
const TEINTES: Record<string, string> = {
  "📖": "#e9e7fd",
  "🍨": "#fdebd3",
  "🎬": "#fde2ea",
  "🛝": "#e3f4d4",
  "🌳": "#e3f4d4",
  "🧁": "#fff1c2",
  "🌙": "#f3e8ff",
  "🏊": "#d9f3f8",
  "🎮": "#e0f2fe",
  "🍕": "#fde7d9",
  "🧸": "#fce7f3",
  "🎨": "#fef3c7",
  "🚲": "#dcfce7",
};
const REPLIS = ["#e9e7fd", "#fdebd3", "#fde2ea", "#e3f4d4", "#fff1c2", "#d9f3f8", "#f3e8ff", "#fce7f3"];

/** Teinte de fond d'un picto (stable : la même pour le même picto). */
export function teintePicto(picto: string): string {
  const connue = TEINTES[picto];
  if (connue) return connue;
  let somme = 0;
  for (const c of picto) somme = (somme + (c.codePointAt(0) ?? 0)) % 9973;
  return REPLIS[somme % REPLIS.length] as string;
}

/** Le picto dans sa pastille teintée, de la taille donnée (px). */
export function pictoEnvie(picto: string, taille: number, classe = "") {
  const mdi = typePicto(picto) === "mdi";
  return html`<span
    class="picto-envie ${classe}"
    aria-hidden="true"
    style=${styleMap({
      width: `${taille}px`,
      height: `${taille}px`,
      fontSize: `${Math.round(taille * 0.6)}px`,
      background: `color-mix(in srgb, ${teintePicto(picto)} 85%, var(--kf-surface, #fff))`,
    })}
    >${mdi ? html`<kf-icone .icone=${picto} .repli=${"•"}></kf-icone>` : picto}</span
  >`;
}
