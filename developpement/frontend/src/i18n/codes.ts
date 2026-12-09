/**
 * Lot P3-f (analyse 3.2) : les langues connues et la règle qui choisit
 * celle d'un écran. Ce module n'importe rien : le chargeur de la carte et
 * carte/config.ts l'utilisent sans embarquer les dictionnaires ni Lit.
 *
 * Ajouter une langue : son code ici, son dictionnaire (textes/xx.ts) et son
 * entrée dans LANGUES (i18n/langue.ts) ; le typage signale les tables du
 * chargeur et de config.ts à compléter.
 */

/** Langues qui ont un dictionnaire, dans l'ordre du choix des Paramètres. */
export const CODES_LANGUES = ["fr", "en"] as const;

export type CodeLangue = (typeof CODES_LANGUES)[number];

/** Valeur du réglage de la famille : « Comme Home Assistant », ou une langue. */
export type ReglageLangue = "auto" | CodeLangue;

/** Locale des dates et des nombres (Intl) de chaque langue. */
export const LOCALES: Readonly<Record<CodeLangue, string>> = { fr: "fr-FR", en: "en-GB" };

/** Profil dans une langue sans dictionnaire : l'anglais (brief : « l'anglais sinon »). */
export const LANGUE_REPLI: CodeLangue = "en";

/** hass.language absent (jamais dans HA) : le français, comportement d'avant P3-f. */
const SANS_PROFIL: CodeLangue = "fr";

export function estCodeLangue(code: unknown): code is CodeLangue {
  return typeof code === "string" && (CODES_LANGUES as readonly string[]).includes(code);
}

/** Langue d'une étiquette BCP 47 (« fr-CA » → fr, « zh-Hans » → repli), ou null si absente. */
export function langueDeEtiquette(etiquette: string | null | undefined): CodeLangue | null {
  if (!etiquette) return null;
  const primaire = etiquette.toLowerCase().split(/[-_]/)[0];
  return estCodeLangue(primaire) ? primaire : LANGUE_REPLI;
}

/**
 * Langue d'un écran : le réglage s'il nomme une langue connue ; sinon
 * (« auto », absent, ou une langue d'une version future) la langue du
 * profil Home Assistant.
 */
export function resoudreLangue(reglage: string | null | undefined, langueHA: string | null | undefined): CodeLangue {
  if (estCodeLangue(reglage)) return reglage;
  return langueDeEtiquette(langueHA) ?? SANS_PROFIL;
}

/**
 * Langue de la page pour le chargeur et la configuration de la carte, qui
 * n'ont ni le réglage ni toujours hass : hass.language s'il est connu, sinon
 * l'attribut lang que le frontend de HA pose sur <html>, sinon le navigateur.
 */
export function langueDePage(langueHA?: string | null): CodeLangue {
  const doc = typeof document !== "undefined" ? document.documentElement?.lang : "";
  const nav = typeof navigator !== "undefined" ? navigator.language : "";
  return resoudreLangue(undefined, langueHA || doc || nav);
}
