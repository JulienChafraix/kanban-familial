/**
 * Icônes du mode enfants (P3-b), tracés repris de la maquette VueEnfants.
 * Toutes décoratives (aria-hidden) : le nom accessible est porté par
 * l'élément qui les contient.
 */
import { html, svg } from "lit";
import type { Statut } from "../api/types.ts";

const TRACE_ETOILE = "M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z";

/** Tracés des colonnes (ampoule, liste, lecture, pause, étoile). */
export const TRACES_COLONNES: Record<Statut, { d: string; plein: boolean }> = {
  idee: { d: "M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3", plein: false },
  a_faire: { d: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01", plein: false },
  en_cours: { d: "M8 5l11 7-11 7z", plein: true },
  en_attente: { d: "M9 5v14M15 5v14", plein: false },
  fait: { d: TRACE_ETOILE, plein: true },
};

export function iconeColonne(statut: Statut, taille = 18) {
  const t = TRACES_COLONNES[statut];
  return html`<svg width=${taille} height=${taille} viewBox="0 0 24 24" aria-hidden="true">
    ${svg`<path d=${t.d} stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill=${t.plein ? "currentColor" : "none"}></path>`}
  </svg>`;
}

/**
 * Étoile jaune (pleine) ou grise (manquante). La classe n'est jamais
 * « vide » : la règle générique `.vide` du thème lui donnerait une marge
 * intérieure qui la réduit à un point (relecture P3-b, B2).
 */
export function etoile(taille = 22, pleine = true) {
  return html`<svg class="etoile-svg ${pleine ? "pleine" : "manquante"}" width=${taille} height=${taille} viewBox="0 0 24 24" aria-hidden="true">
    ${svg`<path d=${TRACE_ETOILE} stroke-width="1.6" stroke-linejoin="round"></path>`}
  </svg>`;
}

/**
 * P3-g : étoile grise en pointillés, celle qui attend la vérification d'un
 * parent (maquettes ValidationEnfants et ValidationMobile).
 */
export function etoileAttente(taille = 22) {
  return html`<svg class="etoile-attente-svg" width=${taille} height=${taille} viewBox="0 0 24 24" aria-hidden="true">
    ${svg`<path d=${TRACE_ETOILE} stroke-width="1.6" stroke-dasharray="2.4 1.8" stroke-linejoin="round"></path>`}
  </svg>`;
}

function trace(d: string, taille: number, plein = false, epaisseur = 2.2) {
  return html`<svg width=${taille} height=${taille} viewBox="0 0 24 24" aria-hidden="true">
    ${svg`<path d=${d} stroke="currentColor" stroke-width=${epaisseur} stroke-linecap="round" stroke-linejoin="round" fill=${plein ? "currentColor" : "none"}></path>`}
  </svg>`;
}

export const iconeLecture = (taille = 20) => trace("M8 5l11 7-11 7z", taille, true);
export const iconeEtoileAction = (taille = 20) => trace(TRACE_ETOILE, taille, true);
export const iconeRendre = (taille = 20) => trace("M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3", taille);
export const iconeAmpoule = (taille = 20) => trace(TRACES_COLONNES.idee.d, taille, false, 2);
/** Visage souriant : l'interrupteur « Mode enfants » (relecture P3-b, mineur 4). */
export const iconeVisage = (taille = 18) =>
  trace("M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM9 10h.01M15 10h.01M8.5 14.5a4.5 4.5 0 0 0 7 0", taille, false, 2.2);
export const iconeEpingle = (taille = 14) => trace("M8 3h8M9 3v6l-3 4h12l-3-4V3M12 13v8", taille);
export const iconeHorloge = (taille = 14) => trace("M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 7v5l3 2", taille, false, 2.4);
export const iconeSablier = (taille = 14) => trace("M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9", taille);
export const iconeRepetition = (taille = 14) =>
  trace("M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3M18 3v4h-4M6 21v-4h4", taille, false, 2.6);
/** Main levée : limite d'en-cours atteinte. */
export const iconeMain = (taille = 20) =>
  trace("M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4.5a1.5 1.5 0 0 1 3 0V11M14 10.5V6a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7h-.5A6.5 6.5 0 0 1 4 15.5V12a1.5 1.5 0 0 1 3 0v2", taille);
export const iconeCadeau = (taille = 22) =>
  trace(
    "M3.5 9h17v11.5h-17zM2.5 9h19M12 9v11.5M12 9c-2.5 0-5-1.2-5-3.2 0-1.5 1.3-2.3 2.6-2C11.2 4.2 12 6.5 12 9zM12 9c2.5 0 5-1.2 5-3.2 0-1.5-1.3-2.3-2.6-2C12.8 4.2 12 6.5 12 9z",
    taille,
    false,
    2,
  );

/** Tirelire en cochon, avec une pièce. */
export function cochon(taille = 54) {
  return html`<svg class="cochon" width=${taille} height=${taille} viewBox="0 0 48 48" aria-hidden="true">
    ${svg`<ellipse cx="23" cy="27" rx="15" ry="11.5" stroke="currentColor" stroke-width="2.2" class="corps"></ellipse>
    <path d="M14 18l-1.5-6 6 3.5" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" class="corps"></path>
    <rect x="36" y="23" width="6" height="7" rx="2.5" stroke="currentColor" stroke-width="2.2" class="corps"></rect>
    <path d="M17 37.5v4M29 37.5v4M19 15.5h8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"></path>`}
    ${svg`<circle cx="30" cy="24" r="1.6" fill="currentColor"></circle><circle cx="23" cy="8" r="4.5" fill="#f7c234" stroke="#b07a00" stroke-width="1.6"></circle>`}
  </svg>`;
}

/**
 * P3-h : étoile d'une envie, selon ce que l'enfant a : pleine (à dépenser),
 * mise de côté (pâle) ou manquante (blanche, bord en pointillé : ce qui
 * manque se voit sans texte, maquette EnviesEnfant).
 */
export function etoileEnvie(taille: number, etat: "pleine" | "reservee" | "manquante") {
  return html`<svg class="etoile-envie ${etat}" width=${taille} height=${taille} viewBox="0 0 24 24" aria-hidden="true">
    ${svg`<path d=${TRACE_ETOILE} stroke-width="1.8" stroke-linejoin="round" stroke-dasharray=${etat === "manquante" ? "2.4 1.8" : "none"}></path>`}
  </svg>`;
}

const TRACE_COEUR = "M12 16.6C9 14.4 7.4 12.8 7.4 10.9a2.35 2.35 0 0 1 4.6-.8 2.35 2.35 0 0 1 4.6.8c0 1.9-1.6 3.5-4.6 5.7z";

/**
 * P3-k : jeton d'envie, un rond avec un cœur (et non une étoile, pour ne pas
 * le confondre avec la tirelire). Plein : une envie encore possible
 * aujourd'hui ; vide : déjà demandée. Le contour vide est continu : le
 * pointillé veut dire « étoile qui manque ».
 */
export function jetonEnvie(taille = 34, plein = true) {
  return html`<svg class="jeton-envie ${plein ? "plein" : "pris"}" width=${taille} height=${taille} viewBox="0 0 24 24" aria-hidden="true">
    ${svg`<circle cx="12" cy="12" r="10.4" stroke-width="2"></circle><path d=${TRACE_COEUR} stroke-width="1.5" stroke-linejoin="round"></path>`}
  </svg>`;
}

/** P3-k : lune : « C'est tout pour aujourd'hui ». */
export const iconeLune = (taille = 30) => trace("M20 14.6A8.4 8.4 0 0 1 9.4 4a8.4 8.4 0 1 0 10.6 10.6z", taille, true, 1.8);

/** P3-h : flèche « Retour » des écrans des envies. */
export const iconeRetour = (taille = 22) => trace("M15 5l-7 7 7 7", taille, false, 2.6);
/** P3-h : flèche vers le haut (« Cette semaine : +N »). */
export const iconeHausse = (taille = 20) => trace("M12 19V5M6 11l6-6 6 6", taille, false, 2.4);
/** P3-h : avion en papier (« Je la demande ! »). */
export const iconeEnvoi = (taille = 34) => trace("M4 12l16-8-6 16-3-6z", taille, false, 2);
