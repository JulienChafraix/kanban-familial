/**
 * Machine d'états du glissement (analyse, 4.7), pure et sans DOM.
 *
 * repos --bas(souris)--> arme_souris --deplace > 4 px--> glisse
 * repos --bas(doigt)--> arme_doigt --minuterie 300 ms--> glisse
 * arme_doigt --deplace > 8 px--> repos (c'est un défilement)
 * arme_* --haut--> repos + clic (ouvre l'aperçu)
 * glisse --deplace--> glisse (cible recalculée)
 * glisse --haut--> depot ; glisse --echap|annule--> retour
 */

export const SEUIL_SOURIS_PX = 4;
export const SEUIL_DOIGT_PX = 8;
export const APPUI_LONG_MS = 300;

export type Pointeur = "souris" | "doigt" | "stylet";

export type EtatMachine =
  | { nom: "repos" }
  | { nom: "arme_souris"; x0: number; y0: number }
  | { nom: "arme_doigt"; x0: number; y0: number }
  | { nom: "glisse"; x: number; y: number };

export type Entree =
  | { type: "bas"; x: number; y: number; pointeur: Pointeur }
  | { type: "deplace"; x: number; y: number }
  | { type: "haut"; x: number; y: number }
  | { type: "annule" }
  | { type: "echap" }
  | { type: "minuterie" };

export type Effet =
  | "aucun"
  | "armer_minuterie"
  | "demarrer"
  | "suivre"
  | "clic"
  | "deposer"
  | "retour"
  | "abandon";

export interface Transition {
  etat: EtatMachine;
  effet: Effet;
}

export const REPOS: EtatMachine = { nom: "repos" };

const distance = (x0: number, y0: number, x: number, y: number) => Math.hypot(x - x0, y - y0);

export function transition(etat: EtatMachine, entree: Entree): Transition {
  switch (etat.nom) {
    case "repos":
      if (entree.type === "bas") {
        if (entree.pointeur === "doigt") {
          return {
            etat: { nom: "arme_doigt", x0: entree.x, y0: entree.y },
            effet: "armer_minuterie",
          };
        }
        return { etat: { nom: "arme_souris", x0: entree.x, y0: entree.y }, effet: "aucun" };
      }
      return { etat, effet: "aucun" };

    case "arme_souris":
      if (entree.type === "deplace") {
        if (distance(etat.x0, etat.y0, entree.x, entree.y) > SEUIL_SOURIS_PX) {
          return { etat: { nom: "glisse", x: entree.x, y: entree.y }, effet: "demarrer" };
        }
        return { etat, effet: "aucun" };
      }
      if (entree.type === "haut") return { etat: REPOS, effet: "clic" };
      if (entree.type === "annule" || entree.type === "echap") {
        return { etat: REPOS, effet: "abandon" };
      }
      return { etat, effet: "aucun" };

    case "arme_doigt":
      if (entree.type === "minuterie") {
        return { etat: { nom: "glisse", x: etat.x0, y: etat.y0 }, effet: "demarrer" };
      }
      if (entree.type === "deplace") {
        if (distance(etat.x0, etat.y0, entree.x, entree.y) > SEUIL_DOIGT_PX) {
          // Mouvement avant l'appui long : un défilement, laissé au navigateur.
          return { etat: REPOS, effet: "abandon" };
        }
        return { etat, effet: "aucun" };
      }
      if (entree.type === "haut") return { etat: REPOS, effet: "clic" };
      if (entree.type === "annule" || entree.type === "echap") {
        return { etat: REPOS, effet: "abandon" };
      }
      return { etat, effet: "aucun" };

    case "glisse":
      if (entree.type === "deplace") {
        return { etat: { nom: "glisse", x: entree.x, y: entree.y }, effet: "suivre" };
      }
      if (entree.type === "haut") return { etat: REPOS, effet: "deposer" };
      if (entree.type === "echap" || entree.type === "annule") {
        return { etat: REPOS, effet: "retour" };
      }
      return { etat, effet: "aucun" };
  }
}
