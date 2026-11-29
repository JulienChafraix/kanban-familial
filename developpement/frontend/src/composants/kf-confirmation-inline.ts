import { html } from "lit";
import { definir } from "../definir.ts";
import { textes } from "../textes.ts";
import { ElementLeger } from "./element-leger.ts";

let numero = 0;

/**
 * Confirmation dans la page (P1-d, 6.4) : elle remplace le pied d'un
 * formulaire, sans dialogue imbriqué ; window.confirm n'est jamais appelé.
 * Le focus va sur « Annuler » ; Échap annule.
 */
export class KfConfirmationInline extends ElementLeger {
  static override properties = {
    texte: { type: String },
    libelle: { type: String },
    danger: { type: Boolean },
    occupe: { type: Boolean },
  };

  declare texte: string;
  declare libelle: string;
  declare danger: boolean;
  declare occupe: boolean;
  surConfirmer: () => void = () => undefined;
  surAnnuler: () => void = () => undefined;
  private readonly _id = `kf-confirmation-${++numero}`;

  constructor() {
    super();
    this.texte = "";
    this.libelle = "";
    this.danger = false;
    this.occupe = false;
  }

  protected override firstUpdated(): void {
    this.querySelector<HTMLButtonElement>("button.annuler")?.focus();
  }

  private _touche = (e: KeyboardEvent): void => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      this.surAnnuler();
    }
  };

  override render() {
    return html`<div
      class="confirmation-inline"
      role="alertdialog"
      aria-labelledby=${this._id}
      @keydown=${this._touche}
    >
      <p id=${this._id}>${this.texte}</p>
      <div class="boutons">
        <button type="button" class="bouton annuler" @click=${() => this.surAnnuler()}>
          ${textes.actions.annuler}
        </button>
        <button
          type="button"
          class="bouton confirmer ${this.danger ? "danger" : "primaire"}"
          ?disabled=${this.occupe}
          @click=${() => this.surConfirmer()}
        >
          ${this.libelle}
        </button>
      </div>
    </div>`;
  }
}

definir("kf-confirmation-inline", KfConfirmationInline);
