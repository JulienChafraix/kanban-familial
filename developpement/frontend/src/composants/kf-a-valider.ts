import { html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import type { Ticket } from "../api/types.ts";
import { definir } from "../definir.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import { boutonEnvies, ideesAValider } from "./kf-idees-a-valider.ts";
import "./kf-idees-a-valider.ts";

/**
 * Bloc « À valider » (idées), pour les parents (maquette Mobile). P3-b : les
 * mêmes lignes que l'écran « Idées à valider » (envies comprises).
 */
export class KfAValider extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    idees: { attribute: false },
  };

  declare ctx: Contexte;
  declare idees: Ticket[];

  constructor() {
    super();
    this.idees = [];
  }

  override render() {
    const idees = ideesAValider(this.idees);
    return html`<section class="bloc a-valider" aria-labelledby="kf-titre-a-valider">
      <div class="tete-colonne">
        <h2 id="kf-titre-a-valider">${textes.personne.aValider}</h2>
        <span class="nombre">${idees.length}</span>
        ${boutonEnvies(this.ctx)}
      </div>
      ${idees.length === 0
        ? html`<span class="aide">${textes.personne.rienAValider}</span>`
        : nothing}
      ${repeat(
        idees,
        (t) => t.id,
        (t) => html`<kf-ligne-a-valider .ctx=${this.ctx} .ticket=${t}></kf-ligne-a-valider>`,
      )}
    </section>`;
  }
}

definir("kf-a-valider", KfAValider);
