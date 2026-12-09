import { html, nothing } from "lit";
import { definir } from "../definir.ts";
import { textes } from "../textes.ts";
import { ElementLeger } from "./element-leger.ts";
import { etoile } from "./icones-enfants.ts";

/** Durée d'affichage de la bulle « Bravo ! » (analyse 3.9.4). */
export const DUREE_FELICITATION_MS = 4000;

/** Préférence « réduire les animations » du système (faux si inconnue). */
export function mouvementReduit(): boolean {
  try {
    return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/** Une félicitation en cours (clé : un numéro, pour relancer l'animation). */
export interface Felicitation {
  numero: number;
  etoile: boolean;
  /** P3-g : l'étoile attend la vérification d'un parent (« Bravo ! Papa ou maman va vérifier »). */
  attente?: boolean;
}

/**
 * Bulle « Bravo ! » (P3-b, analyse 3.9.4) : une zone aria-live toujours
 * présente, annoncée poliment. Quelques étoiles grossissent et s'effacent
 * (transformations et opacité seulement), sauf si le système demande de
 * réduire les animations : la classe animee n'est alors jamais posée (la
 * feuille de style coupe aussi toute animation). Aucun son n'est joué.
 */
export class KfFelicitation extends ElementLeger {
  static override properties = {
    felicitation: { attribute: false },
  };

  declare felicitation: Felicitation | null;

  constructor() {
    super();
    this.felicitation = null;
  }

  override render() {
    const f = this.felicitation;
    const animee = f !== null && !mouvementReduit();
    return html`<span class="zone-felicitation" role="status" aria-live="polite"
      >${f
        ? html`<span class="felicitation ${animee ? "animee" : ""} ${f.attente ? "attente" : ""}" data-numero=${f.numero}
            >${f.attente
              ? textes.enfants.felicitation.attente
              : f.etoile
                ? textes.enfants.felicitation.etoile
                : textes.enfants.felicitation.sansEtoile}${animee
              ? html`<span class="etincelles" aria-hidden="true"
                  ><span>${etoile(18)}</span><span>${etoile(14)}</span><span>${etoile(18)}</span></span
                >`
              : nothing}</span
          >`
        : nothing}</span
    >`;
  }
}

definir("kf-felicitation", KfFelicitation);
