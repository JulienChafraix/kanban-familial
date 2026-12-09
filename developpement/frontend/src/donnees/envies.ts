/**
 * Envies suggérées (P3-b, analyse 3.9.5 ; repli Q4, à confirmer) : quatre
 * suggestions fixes, au prix réglé par les parents, plus « Une autre envie »
 * libre avec un picto. Elles vont dans le projet Quotidien (repli : le
 * projet par défaut). P3-f : leurs titres sont dans les dictionnaires, par
 * identifiant ; une envie envoyée garde le titre de la langue de l'écran
 * qui l'a envoyée (c'est alors une donnée de la famille).
 */
import { textes } from "../textes.ts";

export const ENVIES_SUGGEREES = [
  { id: "histoire", picto: "📖" },
  { id: "dessert", picto: "🍨" },
  { id: "film", picto: "🎬" },
  { id: "parc", picto: "🛝" },
] as const;

export type EnvieSuggeree = (typeof ENVIES_SUGGEREES)[number];
export type IdEnvie = EnvieSuggeree["id"];

/** Titre de l'envie dans la langue courante. */
export function titreEnvie(e: EnvieSuggeree): string {
  return textes.donnees.envies[e.id];
}

/** Projet d'une idée ou d'une envie : celui voulu s'il est actif, sinon le projet par défaut. */
export const PROJET_ENVIES = "quotidien";
