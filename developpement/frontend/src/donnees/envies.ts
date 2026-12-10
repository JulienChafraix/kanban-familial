/**
 * Idées d'envies (P3-h, analyse 6.1) : les huit idées « en un toucher » du
 * formulaire des parents. Les quatre premières sont les envies suggérées
 * de P3-b, que la migration du serveur reprend dans la liste des envies
 * proposées (avec le même picto). Leurs titres sont dans les dictionnaires,
 * par identifiant ; une fois ajoutée, une envie est une donnée de la
 * famille et ne se traduit plus.
 */
import { textes } from "../textes.ts";

export const IDEES_ENVIES = [
  { id: "histoire", picto: "📖" },
  { id: "dessert", picto: "🍨" },
  { id: "film", picto: "🎬" },
  { id: "parc", picto: "🛝" },
  { id: "gouter", picto: "🧁" },
  { id: "jeu_video", picto: "🎮" },
  { id: "pizza", picto: "🍕" },
  { id: "copine", picto: "🧸" },
] as const;

export type IdeeEnvie = (typeof IDEES_ENVIES)[number];
export type IdEnvie = IdeeEnvie["id"];

/** Titre de l'idée dans la langue courante. */
export function titreIdeeEnvie(e: IdeeEnvie): string {
  return textes.donnees.envies[e.id];
}

/** Projet d'une idée ou d'une envie : celui voulu s'il est actif, sinon le projet par défaut. */
export const PROJET_ENVIES = "quotidien";
