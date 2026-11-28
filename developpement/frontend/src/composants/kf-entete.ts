import { html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import type { EtatClient } from "../api/client.ts";
import type { Membre } from "../api/types.ts";
import { definir } from "../definir.ts";
import type { VueEnregistree } from "../etat/vues-enregistrees.ts";
import type { TypeVue, Vue } from "../etat/vues.ts";
import { estMesTaches } from "../etat/vues.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import "./kf-avatar.ts";

/** Texte de l'indicateur de connexion (vide quand tout va bien). */
export function texteIndicateur(etat: EtatClient): string {
  switch (etat) {
    case "deconnecte":
      return textes.etat.deconnecte;
    case "indisponible":
      return textes.etat.indisponible;
    case "session_expiree":
      return textes.etat.sessionExpiree;
    default:
      return "";
  }
}

const ICONE_MENU = html`<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
  <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"></path>
</svg>`;

const ICONE_RECHERCHE = html`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="1.6" fill="none"></circle>
  <path d="M11 11l3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"></path>
</svg>`;

/** Choix de la liste déroulante des vues (téléphone). */
export type ChoixVue = TypeVue | "mes-taches" | `enr:${string}`;

/** En-tête : titre, onglets de vues, vues épinglées, recherche, menu, indicateur. */
export class KfEntete extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    vue: { attribute: false },
    epinglees: { attribute: false },
    courante: { attribute: false },
    etatClient: { type: String },
    etroit: { type: Boolean },
    menuVues: { type: Boolean },
    enfant: { attribute: false },
    ecran: { type: Boolean },
  };

  declare ctx: Contexte | null;
  declare vue: Vue | null;
  declare epinglees: VueEnregistree[];
  /** Vue enregistrée actuellement ouverte. */
  declare courante: string | null;
  declare etatClient: EtatClient;
  declare etroit: boolean;
  declare menuVues: boolean;
  /** Enfant choisi sur l'écran partagé. */
  declare enfant: Membre | null;
  /** Écran partagé (même sans enfant choisi). */
  declare ecran: boolean;

  surOnglet: (choix: ChoixVue) => void = () => undefined;
  surRecherche: (texte: string) => void = () => undefined;
  surMenuVues: () => void = () => undefined;
  surPasMoi: () => void = () => undefined;

  constructor() {
    super();
    this.ctx = null;
    this.vue = null;
    this.epinglees = [];
    this.courante = null;
    this.etatClient = "arrete";
    this.etroit = false;
    this.menuVues = false;
    this.enfant = null;
    this.ecran = false;
  }

  private _menuHA(): void {
    // HA ouvre la barre latérale sur écran étroit (home-assistant-main.ts).
    this.dispatchEvent(new Event("hass-toggle-menu", { bubbles: true, composed: true }));
  }

  private _indicateur() {
    const texte = texteIndicateur(this.etatClient);
    return html`<span class="puce-etat" role="status" aria-live="polite">${texte}</span>`;
  }

  private _choixCourant(): ChoixVue | "" {
    if (!this.vue) return "";
    if (this.courante) return `enr:${this.courante}`;
    if (this.ctx && estMesTaches(this.vue, this.ctx.acteur)) return "mes-taches";
    return this.vue.type;
  }

  private _qui() {
    if (!this.enfant) return nothing;
    return html`<span class="qui"
        ><kf-avatar .membre=${this.enfant} .taille=${36}></kf-avatar>${textes.ecran.tuEs(this.enfant.prenom)}</span
      >
      <button type="button" class="bouton" @click=${() => this.surPasMoi()}>${textes.ecran.pasMoi}</button>`;
  }

  private _etroit() {
    const choix = this._choixCourant();
    const acteur = this.ctx?.acteur;
    const membre = acteur?.membreId ? this.ctx?.etat.membres.get(acteur.membreId) : undefined;
    const options: [ChoixVue, string][] = [
      ...(acteur?.membreId ? ([["mes-taches", textes.vues.mesTaches]] as [ChoixVue, string][]) : []),
      ["globale", textes.vues.globale],
      ["projet", textes.vues.projet],
      ["personne", textes.vues.personne],
      ...this.epinglees.map((v) => [`enr:${v.id}`, v.nom] as [ChoixVue, string]),
    ];
    return html`<header class="entete">
      <button type="button" class="bouton-icone" aria-label=${textes.mobile.menu} @click=${this._menuHA}>
        ${ICONE_MENU}
      </button>
      <h1>${textes.titre}</h1>
      ${this._indicateur()}
      ${membre && !this.enfant ? html`<kf-avatar .membre=${membre} .taille=${36}></kf-avatar>` : nothing}
      ${this.vue && !(this.ecran && !this.enfant)
        ? // .value (live) suit la vue réellement affichée, même après un choix
          // de l'utilisateur ; ?selected couvre le premier rendu et une option
          // ajoutée dans le même rendu (la valeur est posée avant les options).
          html`<select
            class="liste-vues"
            aria-label=${textes.vues.choisir}
            .value=${live(choix)}
            @change=${(e: Event) => this.surOnglet((e.target as HTMLSelectElement).value as ChoixVue)}
          >
            ${options.map(([v, libelle]) => html`<option value=${v} ?selected=${v === choix}>${libelle}</option>`)}
          </select>`
        : nothing}
      ${this.menuVues
        ? html`<button type="button" class="bouton petit" @click=${() => this.surMenuVues()}>
            ${textes.vues.menu}
          </button>`
        : nothing}
      ${this._qui()}
    </header>`;
  }

  override render() {
    if (this.etroit) return this._etroit();
    const vue = this.vue;
    const onglets: [TypeVue, string][] = [
      ["globale", textes.vues.globale],
      ["projet", textes.vues.projet],
      ["personne", textes.vues.personne],
    ];
    const avecOnglets = vue && !(this.ecran && !this.enfant);
    return html`<header class="entete">
      <h1>${textes.titre}</h1>
      ${avecOnglets
        ? html`<nav class="onglets-vues" aria-label=${textes.vues.menu}>
            ${onglets.map(
              ([type, libelle]) => html`<button
                type="button"
                aria-current=${!this.courante && vue?.type === type ? "page" : "false"}
                @click=${() => this.surOnglet(type)}
              >
                ${libelle}
              </button>`,
            )}
            ${this.epinglees.map(
              (v) => html`<button
                type="button"
                data-vue=${v.id}
                aria-current=${this.courante === v.id ? "page" : "false"}
                @click=${() => this.surOnglet(`enr:${v.id}`)}
              >
                ${v.nom}
              </button>`,
            )}
          </nav>`
        : nothing}
      ${this._indicateur()}
      <span class="espace"></span>
      ${vue?.type === "globale"
        ? html`<label class="recherche">
            ${ICONE_RECHERCHE}
            <input
              type="search"
              placeholder=${textes.filtres.rechercher}
              aria-label=${textes.filtres.rechercher}
              .value=${vue.recherche}
              @input=${(e: Event) => this.surRecherche((e.target as HTMLInputElement).value)}
            />
          </label>`
        : nothing}
      ${this.menuVues
        ? html`<button type="button" class="bouton" aria-haspopup="dialog" @click=${() => this.surMenuVues()}>
            ${textes.vues.menu}
          </button>`
        : nothing}
      ${this._qui()}
    </header>`;
  }
}

definir("kf-entete", KfEntete);
