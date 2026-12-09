import { html, nothing } from "lit";
import { manqueErreur, traduireErreur } from "../api/erreurs.ts";
import type { Membre } from "../api/types.ts";
import { definir } from "../definir.ts";
import type { EnvieSuggeree } from "../donnees/envies.ts";
import { ENVIES_SUGGEREES, PROJET_ENVIES, titreEnvie } from "../donnees/envies.ts";
import { peutProposerEnvie } from "../etat/droits.ts";
import {
  compteVisible,
  disponibleAffiche,
  envieDemandee,
  manque,
  projetDevine,
  rangeeEtoiles,
  reserveAffiche,
  semaineAffichee,
} from "../etat/etoiles.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import type { ChampsIdee } from "./kf-idee-enfant.ts";
import { cochon, etoile, iconeCadeau, iconeEpingle, iconeSablier } from "./icones-enfants.ts";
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
 * places), « Comment j'en gagne », et les envies : « Je la veux ! », le
 * manque en étoiles grises et en texte (E8), ou « Demandée ». Un parent voit
 * les étoiles de chaque enfant, sans « Je la veux ! ».
 */
export class KfMesEtoiles extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    membre: { attribute: false },
    enfants: { attribute: false },
    _envoi: { state: true },
    _erreur: { state: true },
  };

  declare ctx: Contexte;
  declare membre: Membre;
  /** Rangée d'avatars (parents seulement : E7). */
  declare enfants: Membre[];
  declare _envoi: boolean;
  /** Message d'erreur, calculé au rendu dans la langue courante. */
  declare _erreur: (() => string) | null;
  envoyerEnvie: (champs: ChampsIdee) => Promise<unknown> = () => Promise.resolve();
  surRetour: () => void = () => undefined;
  surChoisir: (membreId: string) => void = () => undefined;
  surAutreEnvie: () => void = () => undefined;

  constructor() {
    super();
    this.enfants = [];
    this._envoi = false;
    this._erreur = null;
  }

  private async _jeLaVeux(s: EnvieSuggeree): Promise<void> {
    if (this._envoi) return;
    this._envoi = true;
    this._erreur = null;
    try {
      await this.envoyerEnvie({ titre: titreEnvie(s), picto: s.picto, projet: projetDevine(this.ctx.etat, PROJET_ENVIES) });
    } catch (erreur) {
      const n = manqueErreur(erreur);
      // Recalculé à chaque rendu : le message suit un changement de langue.
      this._erreur = () => (n !== null ? textes.enfants.mesEtoiles.insuffisantes(n) : traduireErreur(erreur, false).texte);
    } finally {
      this._envoi = false;
    }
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

  private _envie(s: EnvieSuggeree, enfant: boolean, prix: number) {
    const m = textes.enfants.mesEtoiles;
    const { etat, acteur } = this.ctx;
    const compte = compteVisible(acteur, etat, this.membre.id);
    const demandee = envieDemandee(etat, this.membre.id, titreEnvie(s));
    const il = manque(compte, prix);
    let action;
    if (demandee) {
      action = html`<span class="puce-enfant demandee">${iconeSablier()}${textes.enfants.reperes.demandee}</span>`;
    } else if (!enfant) {
      action = nothing;
    } else if (il > 0) {
      action = html`<span class="manque-envie" role="img" aria-label=${m.encore(il)}
          >${rangeeEtoiles(compte, prix).map((p) => etoile(24, p))}</span
        ><span class="encore">${m.encore(il)}</span>`;
    } else {
      action = html`<button
        type="button"
        class="je-la-veux"
        ?disabled=${this._envoi || !this.ctx.actif}
        @click=${() => void this._jeLaVeux(s)}
      >
        ${iconeCadeau()}${m.jeLaVeux}
      </button>`;
    }
    return html`<div class="envie-suggeree" data-envie=${titreEnvie(s)}>
      <span class="picto-enfant" aria-hidden="true">${s.picto}</span>
      <span class="corps-carte-enfant">
        <span class="titre-enfant">${titreEnvie(s)}</span>
        <span class="puce-enfant prix-envie">${etoile(16)}${m.prix(prix)}</span>
      </span>
      <span class="action-envie">${action}</span>
    </div>`;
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
        ${this._erreur ? html`<div class="bandeau erreur" role="alert">${this._erreur()}</div>` : nothing}
        <div class="liste-envies">${ENVIES_SUGGEREES.map((s) => this._envie(s, enfant, prix))}</div>
        ${enfant
          ? html`<button type="button" class="bouton autre-envie" @click=${() => this.surAutreEnvie()}>
              ${iconeCadeau()}${m.autre}
            </button>`
          : nothing}
      </section>
    </section>`;
  }
}

definir("kf-mes-etoiles", KfMesEtoiles);
