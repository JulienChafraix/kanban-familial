/**
 * En-tête et contenu d'un panneau qui se réduit (P3-m).
 *
 * Des fonctions de gabarit, pas un élément : les composants rendent sans
 * racine d'ombre (donc sans <slot>), et un élément intermédiaire rendrait le
 * contenu un cycle plus tard. Le bouton est seul dans le titre, les autres
 * boutons de l'en-tête restent à côté (modèle « Accordion » de l'APG). Le
 * contenu réduit est caché (hidden), jamais détruit : aucune saisie perdue.
 * Sans ctx.panneaux (mode enfants, carte murale), rien n'est enveloppé.
 */
import type { TemplateResult } from "lit";
import { html, nothing } from "lit";
import type { Panneaux } from "../etat/panneaux.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";

export interface TeteRepliable {
  /** Identifiant du panneau (etat/panneaux.ts). */
  id: string;
  classe: "tete-colonne" | "tete-param";
  /** Visé par aria-labelledby de la section : le nom de celle-ci reste le titre seul. */
  titreId: string;
  titre: string;
  nombre?: unknown;
  /** Affichée à droite du titre, dans le bouton, si le bloc est ouvert ; réduit, le résumé la remplace. */
  mention?: string;
  /** Affiché seulement si le bloc est réduit. */
  resume?: string;
  /** Une erreur attend dans le bloc : elle remplace le résumé. */
  erreur?: boolean;
  /** Boutons de l'en-tête, hors du titre. */
  actions?: unknown;
}

export const chevron: TemplateResult = html`<svg
  class="chevron-replier"
  width="18"
  height="18"
  viewBox="0 0 18 18"
  aria-hidden="true"
>
  <path
    d="M4.5 7l4.5 4.5L13.5 7"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    fill="none"
  ></path>
</svg>`;

const contenuId = (id: string) => `kf-contenu-${id.replace(/[^\w-]/g, "-")}`;

/** Classes de la section d'un bloc, à la suite des siennes. */
export function classeRepliable(p: Panneaux | undefined, id: string): string {
  if (!p) return "";
  return p.ouvert(id) ? " repliable" : " repliable reduit";
}

export function teteRepliable(p: Panneaux | undefined, t: TeteRepliable): TemplateResult {
  if (!p) {
    return html`<div class=${t.classe}>
      <h2 id=${t.titreId}>${t.titre}</h2>
      ${t.nombre ?? nothing}
      ${t.mention ? html`<span class="espace"></span><span class="mention">${t.mention}</span>` : nothing}
      ${t.actions ? html`<span class="espace"></span>${t.actions}` : nothing}
    </div>`;
  }
  const ouvert = p.ouvert(t.id);
  const resume = t.erreur ? textes.panneaux.erreur : t.resume;
  return html`<div class="${t.classe} tete-repliable">
    <h2>
      <button
        type="button"
        class="replier"
        data-replier=${t.id}
        aria-expanded=${ouvert ? "true" : "false"}
        aria-controls=${contenuId(t.id)}
        @click=${() => p.basculer(t.id)}
      >
        <span class="textes-replier">
          <span class="titre-panneau" id=${t.titreId}>${t.titre}</span>
          ${t.nombre ?? nothing}
          ${ouvert && t.mention ? html`<span class="mention mention-replier">${t.mention}</span>` : nothing}
          ${!ouvert && resume
            ? html`<span class="resume-panneau ${t.erreur ? "erreur" : ""}">${resume}</span>`
            : nothing}
        </span>
        ${chevron}
      </button>
    </h2>
    ${t.actions ?? nothing}
  </div>`;
}

export function contenuRepliable(p: Panneaux | undefined, id: string, contenu: unknown): unknown {
  if (!p) return contenu;
  return html`<div id=${contenuId(id)} class="contenu-repliable" ?hidden=${!p.ouvert(id)}>${contenu}</div>`;
}

/**
 * « + Ajouter » d'un bloc : ouvre le bloc s'il est réduit, sans le retenir.
 * Faux si un formulaire y était caché (saisieEnCours) : il est montré tel
 * quel, au lieu d'être remplacé par un formulaire vide.
 */
export function ouvrirPourAjouter(ctx: Contexte, id: string, saisieEnCours: boolean): boolean {
  if (!ctx.panneaux || ctx.panneaux.ouvert(id)) return true;
  void ctx.panneaux.montrer(id);
  return !saisieEnCours;
}
