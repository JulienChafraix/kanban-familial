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
import { enAttente } from "../etat/verification.ts";
import { textes } from "../textes.ts";
import { pastilleAttente } from "./attente-verification.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import { cochon, etoile, iconeCadeau, iconeLune } from "./icones-enfants.ts";

/**
 * Tirelire d'un enfant (P3-b, analyse 3.9.5) : le disponible en grand,
 * « cette semaine » (0 passé semaine_fin), le réservé, et « Proposer une
 * envie » avec la rangée d'étoiles du prix : pleines pour celles que
 * l'enfant a, grises pour celles qui manquent (le manque se voit sans
 * texte). Sans compte visible : rien (la vue ne la montre qu'avec un enfant
 * choisi). P3-h : le bouton ouvre « Choisis une envie » (ou l'écriture si la
 * liste de l'enfant est vide) ; sa rangée montre le prix le plus bas
 * accessible (ses envies proposées et le prix d'une envie écrite, Q9).
 * P3-k : limite d'envies du jour atteinte, une lune remplace la rangée ; le
 * bouton reste touchable et ouvre l'écran qui l'explique.
 */
export class KfTirelire extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    membre: { attribute: false },
  };

  declare ctx: Contexte;
  declare membre: Membre | null;

  constructor() {
    super();
    this.membre = null;
  }

  override render() {
    const e = textes.enfants.etoiles;
    const { etat, acteur, maintenant } = this.ctx;
    const m = this.membre;
    const compte = m ? compteVisible(acteur, etat, m.id) : null;
    if (!m || !compte) return nothing;
    const prix = prixLePlusBas(etat, m.id);
    const dispo = disponibleAffiche(compte);
    const reserve = reserveAffiche(compte);
    const il = manque(compte, prix);
    const envie = peutProposerEnvie(acteur, etat.reglages);
    const fini = enviesDuJour(compte, maintenant)?.fini === true;
    return html`<section class="tirelire" aria-label=${e.tirelireRegion} data-membre=${m.id}>
      <span class="cadre-cochon">${cochon(54)}</span>
      <span class="tirelire-chiffres">
        <span class="tirelire-de">${e.tirelire(m.prenom)}</span>
        <span class="tirelire-total"
          >${dispo}<span role="img" aria-label=${e.etoiles}>${etoile(40)}</span>${pastilleAttente(
            enAttente(etat.tickets.values(), m.id),
            24,
          )}</span
        >
        <span class="tirelire-semaine">${e.semaine(semaineAffichee(compte, maintenant))}</span>
        ${reserve ? html`<span class="tirelire-reserve">${e.misesDeCote(reserve)}</span>` : nothing}
      </span>
      ${envie
        ? html`<span class="tirelire-envie">
            <button
              type="button"
              class="bouton-envie ${fini ? "fini" : il ? "manque" : ""}"
              aria-label=${fini ? textes.enfants.limite.proposer : e.proposerLabel(prix, il)}
              @click=${() => this.ctx.action({ type: "envies", membreId: m.id })}
            >
              <span class="libelle-envie">${iconeCadeau()}${e.proposer}</span>
              ${fini
                ? html`<span class="lune-envie">${iconeLune(30)}</span>`
                : html`<span class="rangee-etoiles" aria-hidden="true">${rangeeEtoiles(compte, prix).map((p) => etoile(22, p))}</span>`}
            </button>
            <span class="gratuit">${e.gratuit}</span>
          </span>`
        : nothing}
    </section>`;
  }
}

definir("kf-tirelire", KfTirelire);
