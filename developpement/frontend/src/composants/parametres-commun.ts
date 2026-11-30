/**
 * Outils communs aux sections de l'écran Paramètres (P1-d, section 8).
 */
import { html, nothing } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { champsErreur, codeErreur, messageServeur } from "../api/erreurs.ts";
import { ERR_CONNECTION_LOST } from "../api/connexion.ts";
import { PALETTE } from "../etat/parametres.ts";
import { textes } from "../textes.ts";

/** Envoi d'une commande kanban_familial/<nom> (client du panneau). */
export type Appel = (nom: string, champs?: Record<string, unknown>) => Promise<unknown>;

export interface ErreursFormulaire {
  champs: Record<string, string>;
  global: string | null;
}

/**
 * Refus du serveur : message sous chaque champ connu du formulaire, sinon
 * en tête. Les refus de droits et de conflit vont toujours en tête.
 */
export function erreursFormulaire(erreur: unknown, connus: readonly string[]): ErreursFormulaire {
  const code = codeErreur(erreur);
  if (code === ERR_CONNECTION_LOST) {
    return { champs: {}, global: `${textes.erreurs.connexionPerdue} : ${textes.erreurs.actionPerdue}` };
  }
  const message = messageServeur(erreur) ?? textes.erreurs.inattendue;
  const champs: Record<string, string> = {};
  if (code === "invalid_format") {
    for (const brut of champsErreur(erreur)) {
      const champ = brut.replace(/\[\d+\]/g, "").split(".")[0];
      if (connus.includes(champ)) champs[champ] ??= message;
    }
  }
  return { champs, global: Object.keys(champs).length ? null : message };
}

/** P2-a : nombre de titres cités dans un refus d'archivage. */
export const TITRES_REFUS_MAX = 5;

/**
 * P2-a : tickets ouverts à réassigner, sous le message d'un refus
 * d'archivage (calculés côté panneau ; le serveur reste juge).
 */
export function listeTicketsOuverts(titres: readonly string[] | null) {
  if (!titres?.length) return nothing;
  const t = textes.parametres;
  const reste = titres.length - TITRES_REFUS_MAX;
  return html`<div class="liste-ouverts">
    <span>${t.ouvertsAReassigner}</span>
    <ul>
      ${titres.slice(0, TITRES_REFUS_MAX).map((titre) => html`<li>${titre}</li>`)}
      ${reste > 0 ? html`<li class="mention">${t.etAutres(reste)}</li>` : nothing}
    </ul>
  </div>`;
}

/** Message d'erreur sous un champ (id pour aria-describedby). */
export function erreurChamp(id: string, message: string | undefined) {
  return message ? html`<span class="erreur-champ" id=${id}>${message}</span>` : nothing;
}

/** Choix d'une couleur : palette et sélecteur libre (#rrggbb). */
export function choixCouleur(
  id: string,
  valeur: string,
  choisir: (couleur: string) => void,
  erreur?: string,
) {
  return html`<div class="champ-fiche">
    <span id=${id} class="etiquette-champ">${textes.parametres.membres.couleur}</span>
    <div class="palette" role="radiogroup" aria-labelledby=${id}>
      ${PALETTE.map(
        (c) => html`<button
          type="button"
          role="radio"
          class="pastille-couleur"
          aria-checked=${c === valeur ? "true" : "false"}
          aria-label=${c}
          style=${styleMap({ background: c })}
          @click=${() => choisir(c)}
        ></button>`,
      )}
      <input
        type="color"
        class="couleur-libre"
        aria-label=${textes.parametres.membres.couleurLibre}
        .value=${valeur}
        @input=${(e: Event) => choisir((e.target as HTMLInputElement).value)}
      />
    </div>
    ${erreurChamp(`${id}-erreur`, erreur)}
  </div>`;
}
