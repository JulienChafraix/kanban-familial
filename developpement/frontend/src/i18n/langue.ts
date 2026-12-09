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
/** Un socle a-t-il déjà fixé la langue d'après le réglage de la famille (instantané reçu) ? */
let fixeeParReglage = false;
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

/**
 * Change la langue de la page ; les écouteurs ne sont prévenus que si elle
 * change. `depuisReglage` : la langue vient du réglage de la famille (le
 * socle a reçu son instantané), pas seulement du profil.
 */
export function definirLangue(code: CodeLangue, depuisReglage = false): void {
  if (depuisReglage) fixeeParReglage = true;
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

/**
 * La langue de la page a-t-elle déjà été fixée d'après le réglage de la
 * famille ? L'éditeur de la carte, avant son propre instantané, ne la
 * remplace alors pas par celle du profil (pas de bascule d'un instant).
 */
export function langueFixeeParReglage(): boolean {
  return fixeeParReglage;
}

/** Tests : retour à l'état d'une page neuve (français, rien de fixé). */
export function reinitialiserLangue(): void {
  fixeeParReglage = false;
  definirLangue("fr");
}
