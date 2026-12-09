/**
 * « J'ai une idée » (P3-b, analyse 3.9.6) : huit grandes tuiles, un picto
 * émoji et un mot (E5 : émojis, et non les icônes au trait de la maquette).
 * Le mot sert de titre quand l'enfant n'écrit rien ; le projet est deviné
 * (« La maison » va dans Maison, le reste dans Quotidien), avec repli sur le
 * projet par défaut. P3-f : les mots sont dans les dictionnaires, par
 * identifiant (textes.donnees.idees).
 */
import { textes } from "../textes.ts";

export const TUILES_IDEES = [
  { id: "jouer", picto: "🎲", projet: "quotidien" },
  { id: "sortir", picto: "🌳", projet: "quotidien" },
  { id: "manger", picto: "🍰", projet: "quotidien" },
  { id: "film", picto: "🎬", projet: "quotidien" },
  { id: "dessiner", picto: "🖍️", projet: "quotidien" },
  { id: "animal", picto: "🐾", projet: "quotidien" },
  { id: "maison", picto: "🏠", projet: "maison" },
  { id: "autre", picto: "✨", projet: "quotidien" },
] as const satisfies readonly { id: string; picto: string; projet: "quotidien" | "maison" }[];

export type TuileIdee = (typeof TUILES_IDEES)[number];
export type IdIdee = TuileIdee["id"];

/** Mot de la tuile dans la langue courante (titre de l'idée quand l'enfant n'écrit rien). */
export function motIdee(t: TuileIdee): string {
  return textes.donnees.idees[t.id];
}
