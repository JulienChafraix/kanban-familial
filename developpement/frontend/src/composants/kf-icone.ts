import { html, nothing } from "lit";
import { definir } from "../definir.ts";
import { ElementLeger } from "./element-leger.ts";

/**
 * Icône mdi : <ha-icon> de HA s'il est défini, sinon le texte de repli
 * (page de démonstration, chargement précoce : CL16).
 */
export class KfIcone extends ElementLeger {
  static override properties = {
    icone: { type: String },
    repli: { type: String },
  };

  declare icone: string;
  declare repli: string;

  constructor() {
    super();
    this.icone = "";
    this.repli = "";
  }

  override render() {
    if (this.icone && customElements.get("ha-icon")) {
      return html`<ha-icon .icon=${this.icone}></ha-icon>`;
    }
    return this.repli ? html`<span aria-hidden="true">${this.repli}</span>` : nothing;
  }
}

definir("kf-icone", KfIcone);
