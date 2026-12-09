/**
 * Lot P3-f (analyse 3.11) : langue des pages de démonstration.
 * - langue : fr (défaut), en, de… : langue du profil HA (hass.language) et
 *   du système (hass.config.language) ;
 * - reglage-langue : auto (défaut), fr, en : réglage « Langue » du Kanban.
 * - donnees : fr ou en ; par défaut, celles de la langue résolue
 *   (donnees-anglais.ts : titres, projets, groupes et prénoms d'exemple).
 */
import type { ReglageLangue } from "../src/i18n/codes.ts";
import { estCodeLangue, resoudreLangue } from "../src/i18n/codes.ts";

export interface LangueDemo {
  /** hass.language et hass.config.language. */
  langue: string;
  reglage: ReglageLangue;
  anglais: boolean;
}

export function langueDemo(parametres: URLSearchParams): LangueDemo {
  const langue = parametres.get("langue") || "fr";
  const brut = parametres.get("reglage-langue");
  const reglage: ReglageLangue = estCodeLangue(brut) ? brut : "auto";
  const donnees = parametres.get("donnees");
  const anglais = donnees === "en" || (donnees !== "fr" && resoudreLangue(reglage, langue) === "en");
  return { langue, reglage, anglais };
}
