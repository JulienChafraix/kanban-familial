import { html, nothing } from "lit";
import { definir } from "../definir.ts";
import { libellePicto, PICTOS } from "../donnees/pictos.ts";
import { textes } from "../textes.ts";
import { ElementLeger } from "./element-leger.ts";
import "./kf-icone.ts";
import "./kf-recherche-icone.ts";

const ICONE_LOUPE = html`<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M20 20l-4.8-4.8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"></path>
</svg>`;

let numero = 0;

/** Choix du picto (P1-d, CA21) : grille d'émojis, recherche d'icône, « Aucun ». */
export class KfSelecteurPicto extends ElementLeger {
  static override properties = {
    valeur: { attribute: false },
    origine: { attribute: false },
    desactive: { type: Boolean },
    ouvert: { type: Boolean },
    erreur: { type: String },
  };

  declare valeur: string | null;
  /** Picto du ticket à l'ouverture de la fiche (null en création). */
  declare origine: string | null;
  declare desactive: boolean;
  /** Recherche d'icônes ouverte. */
  declare ouvert: boolean;
  declare erreur: string;
  surChoisir: (picto: string | null) => void = () => undefined;
  private readonly _id = `kf-picto-${++numero}`;

  constructor() {
    super();
    this.valeur = null;
    this.origine = null;
    this.desactive = false;
    this.ouvert = false;
    this.erreur = "";
  }

  private _choisir(picto: string | null): void {
    this.surChoisir(picto);
  }

  override render() {
    const v = this.valeur;
    const mdi = v?.startsWith("mdi:") ? v : null;
    // Émoji hors grille (choisi ailleurs, ou par une automatisation) : une
    // case « actuel » le montre, cochée tant qu'il est choisi, pour qu'aucune
    // case ne mente. Elle reste là, cliquable, après un autre choix : on peut
    // revenir au picto d'origine.
    const estHorsGrille = (p: string | null): p is string =>
      !!p && !p.startsWith("mdi:") && !PICTOS.some((g) => g.emoji === p);
    const horsGrille = estHorsGrille(v) ? v : estHorsGrille(this.origine) ? this.origine : null;
    return html`<div class="selecteur-picto">
      <span id=${this._id} class="etiquette-champ"
        >${textes.fiche.picto} <span class="aide">· ${textes.fiche.pictoAide}</span></span
      >
      <div
        class="grille-pictos"
        role="radiogroup"
        aria-labelledby=${this._id}
        aria-invalid=${this.erreur ? "true" : "false"}
        aria-describedby=${this.erreur ? `${this._id}-erreur` : nothing}
      >
        ${PICTOS.map(
          (p) => html`<button
            type="button"
            role="radio"
            class="picto-choix"
            aria-checked=${v === p.emoji ? "true" : "false"}
            aria-label=${libellePicto(p)}
            title=${libellePicto(p)}
            ?disabled=${this.desactive}
            @click=${() => this._choisir(p.emoji)}
          >
            ${p.emoji}
          </button>`,
        )}
        ${horsGrille
          ? html`<button
              type="button"
              role="radio"
              class="picto-choix actuel"
              aria-checked=${v === horsGrille ? "true" : "false"}
              aria-label=${textes.fiche.pictoActuel(horsGrille)}
              title=${textes.fiche.pictoActuel(horsGrille)}
              ?disabled=${this.desactive}
              @click=${() => this._choisir(horsGrille)}
            >
              ${horsGrille}
            </button>`
          : nothing}
        ${mdi
          ? html`<button
              type="button"
              role="radio"
              class="picto-choix mdi"
              aria-checked="true"
              aria-label=${mdi}
              title=${mdi}
              ?disabled=${this.desactive}
            >
              <kf-icone .icone=${mdi} .repli=${mdi.slice(4)}></kf-icone>
            </button>`
          : nothing}
        <button
          type="button"
          class="bouton petit chercher"
          aria-expanded=${this.ouvert ? "true" : "false"}
          ?disabled=${this.desactive}
          @click=${() => (this.ouvert = !this.ouvert)}
        >
          ${ICONE_LOUPE}${textes.fiche.chercherIcone}
        </button>
        <button
          type="button"
          role="radio"
          class="bouton petit aucun"
          aria-checked=${v === null ? "true" : "false"}
          ?disabled=${this.desactive}
          @click=${() => this._choisir(null)}
        >
          ${textes.fiche.aucun}
        </button>
      </div>
      ${this.erreur ? html`<span class="erreur-champ" id="${this._id}-erreur">${this.erreur}</span>` : nothing}
      ${this.ouvert
        ? html`<kf-recherche-icone
            .valeur=${mdi ?? ""}
            .surChoisir=${(nom: string) => {
              this.ouvert = false;
              this._choisir(nom);
            }}
          ></kf-recherche-icone>`
        : nothing}
    </div>`;
  }
}

definir("kf-selecteur-picto", KfSelecteurPicto);
