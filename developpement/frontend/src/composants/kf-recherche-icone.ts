import { html, nothing } from "lit";
import { definir } from "../definir.ts";
import { chercherIcones } from "../donnees/icones-mdi.ts";
import { estIconeMdi } from "../etat/picto.ts";
import { textes } from "../textes.ts";
import { ElementLeger } from "./element-leger.ts";
import "./kf-icone.ts";

/**
 * Recherche d'une icône mdi (P1-d, 3.5). Si le frontend HA a défini
 * ha-icon-picker, il est proposé en tête (son événement value-changed ne
 * remonte pas : Lit pose l'écouteur directement sur l'élément). La recherche
 * maison, sur des mots-clés français, est toujours là ; un nom mdi:nom saisi
 * à la main est accepté s'il respecte le format du serveur.
 */
export class KfRechercheIcone extends ElementLeger {
  static override properties = {
    valeur: { type: String },
    _recherche: { state: true },
  };

  declare valeur: string;
  declare _recherche: string;
  surChoisir: (nom: string) => void = () => undefined;

  constructor() {
    super();
    this.valeur = "";
    this._recherche = "";
  }

  private _picker() {
    if (!customElements.get("ha-icon-picker")) return nothing;
    return html`<div class="picker-ha">
      <ha-icon-picker
        .value=${this.valeur.startsWith("mdi:") ? this.valeur : ""}
        .label=${textes.icones.picker}
        @value-changed=${(e: CustomEvent<{ value?: string }>) => {
          const nom = e.detail?.value ?? "";
          if (estIconeMdi(nom)) this.surChoisir(nom);
        }}
      ></ha-icon-picker>
    </div>`;
  }

  override render() {
    const saisie = this._recherche.trim();
    const resultats = chercherIcones(saisie);
    const manuel = estIconeMdi(saisie) && !resultats.some((r) => r.nom === saisie);
    return html`<div class="recherche-icone">
      ${this._picker()}
      <input
        type="search"
        class="champ"
        aria-label=${textes.icones.titre}
        placeholder=${textes.icones.recherche}
        .value=${this._recherche}
        @input=${(e: Event) => (this._recherche = (e.target as HTMLInputElement).value)}
      />
      <div class="grille-icones" role="listbox" aria-label=${textes.icones.titre}>
        ${manuel
          ? html`<button
              type="button"
              role="option"
              class="icone-choix manuel"
              aria-selected="false"
              @click=${() => this.surChoisir(saisie)}
            >
              ${textes.icones.utiliser(saisie)}
            </button>`
          : nothing}
        ${resultats.map(
          (i) => html`<button
            type="button"
            role="option"
            class="icone-choix"
            data-icone=${i.nom}
            aria-selected=${i.nom === this.valeur ? "true" : "false"}
            title=${i.mots}
            @click=${() => this.surChoisir(i.nom)}
          >
            <kf-icone .icone=${i.nom}></kf-icone><span class="nom-icone">${i.nom.slice(4)}</span>
          </button>`,
        )}
        ${!resultats.length && !manuel ? html`<span class="mention">${textes.icones.aucune}</span>` : nothing}
      </div>
    </div>`;
  }
}

definir("kf-recherche-icone", KfRechercheIcone);
