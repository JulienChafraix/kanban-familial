import { html, nothing } from "lit";
import type { Membre } from "../api/types.ts";
import { definir } from "../definir.ts";
import { enfantsActifs } from "../etat/mode-enfants.ts";
import { enAttente } from "../etat/verification.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import { iconeSablier } from "./icones-enfants.ts";
import type { Appel } from "./parametres-commun.ts";
import { erreursFormulaire } from "./parametres-commun.ts";
import "./kf-avatar.ts";

const COCHE = html`<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></path>
</svg>`;

/**
 * P3-g : « Coups de main à vérifier » dans Options › Étoiles (maquette
 * ParametresValidation) : une case par enfant (avatar, effet, pastille
 * « N en attente »), le message au décochage d'un enfant qui a des tâches
 * en attente, la règle et l'encadré « En clair ». Une case envoie
 * membre/modifier ; la valeur affichée vient toujours de l'état.
 */
export class KfParamVerification extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    _envoi: { state: true },
    _erreur: { state: true },
    _garde: { state: true },
  };

  declare ctx: Contexte;
  /** Enfants dont la case attend la réponse du serveur. */
  declare _envoi: ReadonlySet<string>;
  declare _erreur: string | null;
  /** Enfant décoché qui garde des tâches en attente (message role=status). */
  declare _garde: { prenom: string; n: number } | null;
  appel: Appel = () => Promise.resolve();

  constructor() {
    super();
    this._envoi = new Set();
    this._erreur = null;
    this._garde = null;
  }

  private async _basculer(m: Membre): Promise<void> {
    if (this._envoi.has(m.id)) return;
    const coche = m.coups_de_main_a_verifier === true;
    const n = enAttente(this.ctx.etat.tickets.values(), m.id);
    this._envoi = new Set([...this._envoi, m.id]);
    this._erreur = null;
    try {
      await this.appel("membre/modifier", { membre_id: m.id, coups_de_main_a_verifier: !coche });
      this._garde = coche && n > 0 ? { prenom: m.prenom, n } : null;
    } catch (erreur) {
      this._erreur = erreursFormulaire(erreur, []).global ?? "";
    } finally {
      const reste = new Set(this._envoi);
      reste.delete(m.id);
      this._envoi = reste;
    }
  }

  private _case(m: Membre) {
    const v = textes.parametres.verification;
    const coche = m.coups_de_main_a_verifier === true;
    const n = enAttente(this.ctx.etat.tickets.values(), m.id);
    return html`<button
      type="button"
      role="checkbox"
      class="case-verification ${coche ? "cochee" : ""}"
      data-membre=${m.id}
      aria-checked=${coche ? "true" : "false"}
      aria-describedby=${`kf-effet-verif-${m.id}`}
      ?disabled=${!this.ctx.actif || this._envoi.has(m.id)}
      @click=${() => void this._basculer(m)}
    >
      <span class="boite-case" aria-hidden="true">${coche ? COCHE : nothing}</span>
      <kf-avatar .membre=${m} .taille=${40}></kf-avatar>
      <span class="nom-case">
        <strong>${m.prenom}</strong>
        <span class="effet-case" id=${`kf-effet-verif-${m.id}`}>${coche ? v.effetOui : v.effetNon}</span>
      </span>
      ${n > 0
        ? html`<span class="pastille-en-attente" title=${v.enAttenteLong(n)}
            >${iconeSablier(18)}${v.enAttente(n)}<span class="visuellement-cache">, ${v.enAttenteLong(n)}</span></span
          >`
        : nothing}
    </button>`;
  }

  private _enClair(enfants: Membre[]) {
    const v = textes.parametres.verification;
    const oui = enfants.filter((m) => m.coups_de_main_a_verifier === true).map((m) => m.prenom);
    const non = enfants.filter((m) => m.coups_de_main_a_verifier !== true).map((m) => m.prenom);
    return html`<div class="en-clair-verification" role="note" aria-labelledby="kf-en-clair-verif">
      <strong id="kf-en-clair-verif">${v.enClair}</strong>
      ${oui.length ? html`<p>${v.clairOui(oui)}</p>` : nothing}
      ${non.length ? html`<p>${v.clairNon(non)}</p>` : nothing}
      <p>${v.clairOu}</p>
    </div>`;
  }

  override render() {
    const v = textes.parametres.verification;
    const enfants = enfantsActifs(this.ctx.etat);
    return html`<div class="param-verification" data-reglage="coups_de_main_a_verifier">
      <div class="tete-verification">
        <h3 id="kf-titre-verification">${v.titre}</h3>
        <span class="tag-nouveau">${v.nouveau}</span>
      </div>
      <p class="aide">${v.aide}</p>
      ${enfants.length
        ? html`<div class="cases-verification" role="group" aria-labelledby="kf-titre-verification">
            ${enfants.map((m) => this._case(m))}
          </div>`
        : html`<p class="aide">${v.aucunEnfant}</p>`}
      <p class="garde-verification" role="status">${this._garde ? v.garde(this._garde.prenom, this._garde.n) : nothing}</p>
      ${this._erreur ? html`<p class="erreur-champ" role="alert">${this._erreur}</p>` : nothing}
      <p class="aide regle-verification">${v.regle}</p>
      ${enfants.length ? this._enClair(enfants) : nothing}
    </div>`;
  }
}

definir("kf-param-verification", KfParamVerification);
