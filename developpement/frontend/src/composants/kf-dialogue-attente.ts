import { html } from "lit";
import type { Attente, Ticket } from "../api/types.ts";
import { definir } from "../definir.ts";
import { textes } from "../textes.ts";
import { clicHorsDialogue, ouvrirDialogue } from "./dialogue.ts";
import { ElementLeger } from "./element-leger.ts";

/** Longueur maximale du motif (comme _TEXTE côté serveur). */
export const MOTIF_MAX = 200;

/** Dialogue du motif d'attente (analyse, 4.9). */
export class KfDialogueAttente extends ElementLeger {
  static override properties = {
    ticket: { attribute: false },
    aujourdhui: { type: String },
    _motif: { state: true },
    _relance: { state: true },
  };

  declare ticket: Ticket;
  /** Date du jour AAAA-MM-JJ (min de la relance). */
  declare aujourdhui: string;
  declare _motif: string;
  declare _relance: string;
  surValider: (attente: Attente) => void = () => undefined;
  surAnnuler: () => void = () => undefined;

  constructor() {
    super();
    this.aujourdhui = "";
    this._motif = "";
    this._relance = "";
  }

  protected override firstUpdated(): void {
    ouvrirDialogue(this.querySelector("dialog"));
    this.querySelector<HTMLInputElement>("input[name=motif]")?.focus();
  }

  private _valider(e: Event): void {
    e.preventDefault();
    const motif = this._motif.trim();
    if (!motif || motif.length > MOTIF_MAX) return;
    this.surValider({ motif, relance_le: this._relance || null });
  }

  private _annuler = (e?: Event): void => {
    e?.preventDefault();
    this.surAnnuler();
  };

  override render() {
    const vide = this._motif.trim().length === 0;
    return html`<dialog
      aria-labelledby="kf-titre-attente"
      @cancel=${this._annuler}
      @click=${(e: MouseEvent) => clicHorsDialogue(e) && this._annuler()}
    >
      <form class="dialogue" method="dialog" @submit=${this._valider}>
        <h2 id="kf-titre-attente">${textes.attente.titre(this.ticket.titre)}</h2>
        <label>
          ${textes.attente.motif}
          <input
            name="motif"
            type="text"
            required
            maxlength=${MOTIF_MAX}
            placeholder=${textes.attente.exemple}
            .value=${this._motif}
            @input=${(e: Event) => (this._motif = (e.target as HTMLInputElement).value)}
          />
        </label>
        <label>
          ${textes.attente.relance}
          <input
            name="relance"
            type="date"
            min=${this.aujourdhui}
            .value=${this._relance}
            @input=${(e: Event) => (this._relance = (e.target as HTMLInputElement).value)}
          />
        </label>
        <div class="boutons">
          <button type="button" class="bouton" @click=${this._annuler}>${textes.actions.annuler}</button>
          <button type="submit" class="bouton primaire" ?disabled=${vide}>${textes.attente.valider}</button>
        </div>
      </form>
    </dialog>`;
  }
}

definir("kf-dialogue-attente", KfDialogueAttente);
