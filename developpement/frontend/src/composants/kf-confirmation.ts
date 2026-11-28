import { html } from "lit";
import { definir } from "../definir.ts";
import { textes } from "../textes.ts";
import { clicHorsDialogue, ouvrirDialogue } from "./dialogue.ts";
import { ElementLeger } from "./element-leger.ts";

/** Confirmation « Écarter cette idée ? Elle sera archivée. » */
export class KfConfirmation extends ElementLeger {
  static override properties = {
    titreTicket: { type: String },
  };

  declare titreTicket: string;
  surConfirmer: () => void = () => undefined;
  surAnnuler: () => void = () => undefined;

  constructor() {
    super();
    this.titreTicket = "";
  }

  protected override firstUpdated(): void {
    ouvrirDialogue(this.querySelector("dialog"));
    this.querySelector<HTMLButtonElement>("button.annuler")?.focus();
  }

  private _annuler = (e?: Event): void => {
    e?.preventDefault();
    this.surAnnuler();
  };

  override render() {
    return html`<dialog
      role="alertdialog"
      aria-labelledby="kf-titre-confirmation"
      @cancel=${this._annuler}
      @click=${(e: MouseEvent) => clicHorsDialogue(e) && this._annuler()}
    >
      <div class="dialogue">
        <h2 id="kf-titre-confirmation">${textes.confirmation.titre}</h2>
        <p>${this.titreTicket}</p>
        <p>${textes.confirmation.texte}</p>
        <div class="boutons">
          <button type="button" class="bouton annuler" @click=${this._annuler}>
            ${textes.actions.annuler}
          </button>
          <button type="button" class="bouton primaire confirmer" @click=${() => this.surConfirmer()}>
            ${textes.actions.ecarter}
          </button>
        </div>
      </div>
    </dialog>`;
  }
}

definir("kf-confirmation", KfConfirmation);
