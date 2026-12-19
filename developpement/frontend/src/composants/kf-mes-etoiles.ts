import { html, nothing } from "lit";
import type { Membre } from "../api/types.ts";
import { definir } from "../definir.ts";
import { peutProposerEnvie } from "../etat/droits.ts";
import { prixLePlusBas } from "../etat/envies.ts";
import {
  compteVisible,
  disponibleAffiche,
  enviesDuJour,
  manque,
  rangeeEtoiles,
  reserveAffiche,
  semaineAffichee,
} from "../etat/etoiles.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import { cochon, etoile, iconeCadeau, iconeEpingle, iconeLune } from "./icones-enfants.ts";
import "./kf-avatar.ts";

/** Nombre de places de la grille : de quoi voir la prochaine envie, 40 au plus. */
export function placesGrille(dispo: number, reserve: number, prix: number): number {
  const pas = Math.max(1, prix);
  const total = dispo + reserve;
  return Math.min(40, Math.max(pas, Math.ceil((total + 1) / pas) * pas));
}

/**
 * Écran « Mes étoiles » (P3-b, analyse 3.9.5 ; maquette EtoilesA) : la
 * tirelire (étoiles pleines : à dépenser ; pâles : mises de côté ; libres :
 * places), « Comment j'en gagne », et « Proposer une envie ». P3-h : les
 * quatre envies fixes laissent la place au bouton « Choisir une envie », qui
 * ouvre la liste des envies proposées par les parents (ou l'écriture si elle
 * est vide), avec la rangée d'étoiles du prix le plus bas. Un parent voit
 * les étoiles de chaque enfant, et la liste en lecture.
 */
export class KfMesEtoiles extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    membre: { attribute: false },
    enfants: { attribute: false },
  };

  declare ctx: Contexte;
  declare membre: Membre;
  /** Rangée d'avatars (parents seulement : E7). */
  declare enfants: Membre[];
  surRetour: () => void = () => undefined;
  surChoisir: (membreId: string) => void = () => undefined;

  constructor() {
    super();
    this.enfants = [];
  }

  private _grille(dispo: number, reserve: number, prix: number) {
    const m = textes.enfants.mesEtoiles;
    const places = placesGrille(dispo, reserve, prix);
    return html`<span class="grille-etoiles" role="img" aria-label=${m.grille(dispo, reserve)}>
      ${Array.from({ length: places }, (_, i) =>
        html`<span class="case-etoile ${i < dispo ? "pleine" : i < dispo + reserve ? "reservee" : "libre"}"
          >${etoile(26, i < dispo + reserve)}</span
        >`,
      )}
    </span>`;
  }

  /**
   * P3-h : « Choisir une envie » : la rangée du prix le plus bas accessible
   * (comme la tirelire). P3-k : une lune à la place, pour l'enfant qui a
   * demandé toutes ses envies du jour.
   */
  private _choisirEnvie(enfant: boolean) {
    const { etat, acteur, maintenant } = this.ctx;
    const m = textes.enfants.mesEtoiles;
    const compte = compteVisible(acteur, etat, this.membre.id);
    const prix = prixLePlusBas(etat, this.membre.id);
    const il = manque(compte, prix);
    const fini = enfant && enviesDuJour(compte, maintenant)?.fini === true;
    return html`<button
      type="button"
      class="bouton-envie vers-liste ${fini ? "fini" : il ? "manque" : ""}"
      aria-label=${fini ? textes.enfants.limite.choisir : m.choisirEnvieLabel(prix, il)}
      @click=${() => this.ctx.action({ type: "envies", membreId: this.membre.id })}
    >
      <span class="libelle-envie">${iconeCadeau()}${m.choisirEnvie}</span>
      ${fini
        ? html`<span class="lune-envie">${iconeLune(30)}</span>`
        : html`<span class="rangee-etoiles" aria-hidden="true">${rangeeEtoiles(compte, prix).map((p) => etoile(22, p))}</span>`}
    </button>`;
  }

  override render() {
    const m = textes.enfants.mesEtoiles;
    const { etat, acteur, maintenant } = this.ctx;
    const parent = acteur.profil === "parent";
    const enfant = peutProposerEnvie(acteur, etat.reglages) && acteur.membreId === this.membre.id;
    const compte = compteVisible(acteur, etat, this.membre.id);
    const prix = etat.reglages.prix_envie;
    const dispo = disponibleAffiche(compte);
    const reserve = reserveAffiche(compte);
    return html`<section class="mes-etoiles" aria-labelledby="kf-titre-mes-etoiles">
      <div class="tete-idee">
        <button type="button" class="bouton" @click=${() => this.surRetour()}>← ${m.retour}</button>
        <h1 id="kf-titre-mes-etoiles">${parent ? m.titreDe(this.membre.prenom) : m.titre}</h1>
      </div>
      ${parent && this.enfants.length > 1
        ? html`<div class="rangee-qui" role="radiogroup" aria-label=${m.choisir}>
            ${this.enfants.map(
              (e) => html`<button
                type="button"
                role="radio"
                class="enfant-compact"
                data-membre=${e.id}
                aria-checked=${e.id === this.membre.id ? "true" : "false"}
                @click=${() => this.surChoisir(e.id)}
              >
                <kf-avatar .membre=${e} .taille=${56}></kf-avatar><span class="prenom">${e.prenom}</span>
              </button>`,
            )}
          </div>`
        : nothing}
      <div class="tirelire grande">
        <span class="cadre-cochon">${cochon(54)}</span>
        <span class="tirelire-chiffres">
          <span class="tirelire-de">${textes.enfants.etoiles.tirelire(this.membre.prenom)}</span>
          <span class="tirelire-total">${dispo}<span role="img" aria-label=${textes.enfants.etoiles.etoiles}>${etoile(40)}</span></span>
          <span class="tirelire-semaine">${m.semaine(semaineAffichee(compte, maintenant))}</span>
          ${reserve ? html`<span class="tirelire-reserve">${m.reserve(reserve)}</span>` : nothing}
        </span>
        ${this._grille(dispo, reserve, prix)}
      </div>
      <section class="comment-gagner" aria-labelledby="kf-titre-gagner">
        <h2 id="kf-titre-gagner">${m.commentGagner}</h2>
        <span class="regle-etoile">${etoile(22)}${m.regleCoup}</span>
        <span class="regle-etoile">${iconeEpingle(20)}${m.regleOblig}</span>
      </section>
      <section class="envies" aria-labelledby="kf-titre-envies">
        <h2 id="kf-titre-envies">${m.proposer}</h2>
        ${parent ? html`<span class="aide">${m.parentSansBouton}</span>` : nothing}
        ${enfant || (parent && etat.enviesProposees) ? this._choisirEnvie(enfant) : nothing}
        ${!enfant && !parent ? html`<span class="aide">${textes.enfants.idee.fermee}</span>` : nothing}
      </section>
    </section>`;
  }
}

definir("kf-mes-etoiles", KfMesEtoiles);
