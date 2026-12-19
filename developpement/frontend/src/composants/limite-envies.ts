/**
 * P3-k : envies par jour d'un enfant (analyse 4.7), communes aux écrans du
 * mode enfants : la rangée de jetons et le bandeau « C'est tout pour
 * aujourd'hui ». Sans limite, rien de tout cela n'est rendu : les écrans
 * restent ceux d'avant.
 */
import { html, nothing } from "lit";
import type { EnviesDuJour } from "../etat/etoiles.ts";
import { textes } from "../textes.ts";
import { iconeLune, jetonEnvie } from "./icones-enfants.ts";

/** Un jeton par envie permise aujourd'hui : d'abord celles qui restent, puis celles déjà demandées. */
export function jetonsEnvies(jour: EnviesDuJour, taille = 36) {
  return html`<span class="jetons-envies" role="img" aria-label=${textes.enfants.limite.jetons(jour.reste, jour.limite)}>
    ${Array.from({ length: jour.limite }, (_, i) => jetonEnvie(taille, i < jour.reste))}
  </span>`;
}

/**
 * Région role="status", présente dès qu'il y a une limite : le bandeau y
 * apparaît quand la limite est atteinte, et un lecteur d'écran l'annonce.
 */
export function annonceFini(fini: boolean) {
  return html`<div class="annonce-fini" role="status">
    ${fini
      ? html`<span class="bandeau-fini"><span class="rond-lune">${iconeLune(30)}</span>${textes.enfants.limite.fini}</span>`
      : nothing}
  </div>`;
}
