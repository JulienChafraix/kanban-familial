/**
 * P3-g : morceaux d'affichage partagés des coups de main à vérifier
 * (maquette ValidationEnfants) : la pastille « +N » des étoiles en attente
 * et le mot du parent d'une carte « à refaire ».
 */
import { html, nothing } from "lit";
import type { Membre } from "../api/types.ts";
import { textes } from "../textes.ts";
import { etoileAttente, iconeSablier } from "./icones-enfants.ts";
import "./kf-avatar.ts";

/** Pastille « +N » en pointillés violets, à côté de la tirelire et du couloir (rien à 0). */
export function pastilleAttente(n: number, taille = 22) {
  if (n <= 0) return nothing;
  const v = textes.enfants.verification;
  return html`<span class="pastille-attente" role="img" aria-label=${v.enAttente(n)} title=${v.enAttente(n)} data-attente=${n}
    >${etoileAttente(taille)}<span class="plus-attente">${textes.carte.plus(n)}</span>${iconeSablier(taille)}</span
  >`;
}

/**
 * Mot du parent sur une carte « à refaire » : son avatar et une bulle. Sans
 * mot, rien (le badge « à refaire » suffit). Parent inconnu : avatar neutre.
 */
export function motDuParentHtml(
  info: { mot: string; parent: Membre | undefined } | null,
  taille: number,
  libelles: { motDe: (prenom: string, mot: string) => string; motParent: (mot: string) => string },
) {
  if (!info || !info.mot) return nothing;
  const { mot, parent } = info;
  const libelle = parent ? libelles.motDe(parent.prenom, mot) : libelles.motParent(mot);
  return html`<span class="mot-parent" role="note" aria-label=${libelle}>
    ${parent
      ? html`<kf-avatar .membre=${parent} .taille=${taille}></kf-avatar>`
      : html`<kf-avatar .membre=${null} .taille=${taille} .texte=${"?"}></kf-avatar>`}
    <span class="bulle-mot" aria-hidden="true">${mot}</span>
  </span>`;
}
