/**
 * P3-e : vignette du picto d'un modèle (feuille, liste des Paramètres) :
 * l'émoji, l'icône mdi:, sinon l'icône du projet, sur un fond teinté de la
 * couleur du projet.
 */
import { html } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import type { ContenuModele } from "../api/types.ts";
import { typePicto } from "../etat/picto.ts";
import type { EtatTableau } from "../etat/tableau.ts";
import { couleurSure } from "../theme.ts";
import "./kf-icone.ts";

export function vignetteModele(contenu: ContenuModele, etat: EtatTableau, taille: number) {
  const projet = etat.projets.get(contenu.projet);
  const type = typePicto(contenu.picto);
  const contenuVignette =
    type === "emoji"
      ? contenu.picto
      : type === "mdi" && contenu.picto
        ? html`<kf-icone .icone=${contenu.picto} .repli=${contenu.picto.slice(4)}></kf-icone>`
        : html`<kf-icone .icone=${projet?.icone ?? "mdi:clipboard-text-outline"}></kf-icone>`;
  const couleur = couleurSure(projet?.couleur);
  return html`<span
    class="vignette-modele"
    aria-hidden="true"
    style=${styleMap({
      width: `${taille}px`,
      height: `${taille}px`,
      background: `${couleur}1f`,
      color: couleur,
    })}
    >${contenuVignette}</span
  >`;
}
