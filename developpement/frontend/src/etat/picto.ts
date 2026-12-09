/**
 * Picto d'un ticket (P1-d, 3.7) : un seul émoji, ou une icône mdi:nom. Même
 * règle que models.valider_picto (cas communs : tests/cas_pictos.json) ; le
 * serveur reste juge. Un élément Extended_Pictographic, suivi au plus d'un
 * sélecteur de variante, d'une teinte de peau et d'une suite d'étiquettes
 * terminée par U+E007F ; des éléments reliés par ZWJ ; un drapeau ; un keycap.
 */
import { localeCourante } from "../i18n/langue.ts";

export const PICTO_LONGUEUR_MAX = 32;

const RE_MDI = /^mdi:[a-z0-9-]+$/;
const ELEMENT =
  "\\p{Extended_Pictographic}[\\uFE0E\\uFE0F]?[\\u{1F3FB}-\\u{1F3FF}]?(?:[\\u{E0020}-\\u{E007E}]+\\u{E007F})?";
const RE_EMOJI = new RegExp(
  `^(?:${ELEMENT}(?:\\u200D${ELEMENT})*|[\\u{1F1E6}-\\u{1F1FF}]{2}|[0-9#*]\\uFE0F?\\u20E3)$`,
  "u",
);

export type TypePicto = "emoji" | "mdi";

/** Nombre de graphèmes (Intl.Segmenter s'il existe, sinon 1 si non vide). */
function graphemes(texte: string): number {
  const Segmenter = (Intl as { Segmenter?: typeof Intl.Segmenter }).Segmenter;
  if (!Segmenter) return texte ? 1 : 0;
  return [...new Segmenter(localeCourante(), { granularity: "grapheme" }).segment(texte)].length;
}

export function estPictoValide(valeur: unknown): valeur is string {
  if (typeof valeur !== "string") return false;
  if (RE_MDI.test(valeur)) return true;
  return (
    [...valeur].length <= PICTO_LONGUEUR_MAX && RE_EMOJI.test(valeur) && graphemes(valeur) === 1
  );
}

/** Type d'un picto valide, ou null. */
export function typePicto(valeur: string | null | undefined): TypePicto | null {
  if (!valeur || !estPictoValide(valeur)) return null;
  return valeur.startsWith("mdi:") ? "mdi" : "emoji";
}

/** Nom mdi:nom saisi à la main, valide pour le serveur. */
export function estIconeMdi(valeur: string): boolean {
  return RE_MDI.test(valeur);
}
