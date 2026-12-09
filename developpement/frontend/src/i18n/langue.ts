/**
 * Lot P3-f (analyse 3.2) : la langue courante de la page, seule source de
 * vérité. Le socle (panneau, carte murale) et l'éditeur de la carte la
 * fixent ; textes.ts et chaque élément Lit l'écoutent pour se redessiner
 * tout de suite, sans rechargement.
 *
 * L'état est global à la page, et c'est voulu : tous les écrans d'une page
 * ont le même compte et la même famille, donc la même langue.
 */
import { en } from "../textes/en.ts";
import { fr } from "../textes/fr.ts";
import type { Textes } from "../textes/types.ts";
import type { CodeLangue } from "./codes.ts";
import { LOCALES } from "./codes.ts";

export type { CodeLangue, ReglageLangue } from "./codes.ts";
export { CODES_LANGUES, resoudreLangue } from "./codes.ts";

/** Un dictionnaire par langue : en oublier un casse la compilation. */
export const DICTIONNAIRES: Readonly<Record<CodeLangue, Textes>> = { fr, en };

/** Choix « Langue » des Paramètres : le nom de chaque langue s'écrit dans sa propre langue. */
export const LANGUES: readonly { code: CodeLangue; nom: string }[] = [
  { code: "fr", nom: "Français" },
  { code: "en", nom: "English" },
];

let courante: CodeLangue = "fr";
const ecouteurs = new Set<() => void>();

export function langueCourante(): CodeLangue {
  return courante;
}

/** Locale Intl de la langue courante (« fr-FR », « en-GB »). */
export function localeCourante(): string {
  return LOCALES[courante];
}

/** Dictionnaire de la langue courante (textes.ts en garde une liaison vivante). */
export function dictionnaireCourant(): Textes {
  return DICTIONNAIRES[courante];
}

/** Change la langue de la page ; les écouteurs ne sont prévenus que si elle change. */
export function definirLangue(code: CodeLangue): void {
  if (code === courante) return;
  courante = code;
  for (const rappel of [...ecouteurs]) rappel();
}

/** Abonnement aux changements de langue ; renvoie le désabonnement. */
export function ecouterLangue(rappel: () => void): () => void {
  ecouteurs.add(rappel);
  return () => {
    ecouteurs.delete(rappel);
  };
}
