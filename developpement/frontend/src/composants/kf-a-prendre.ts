import { html } from "lit";
import { repeat } from "lit/directives/repeat.js";
import type { Groupe, Ticket } from "../api/types.ts";
import { definir } from "../definir.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import "./kf-carte.ts";

/** Bloc « À prendre par le groupe X » : ces cartes ne se glissent pas. */
export class KfAPrendre extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    groupe: { attribute: false },
    tickets: { attribute: false },
  };

  declare ctx: Contexte;
  declare groupe: Groupe;
  declare tickets: Ticket[];

  constructor() {
    super();
    this.tickets = [];
  }

  override render() {
    const titre = textes.personne.aPrendre(this.groupe.nom);
    return html`<section class="bloc" aria-label=${titre}>
      <div>
        <h2>${titre}</h2>
        <span class="aide">${textes.personne.aPrendreAide}</span>
      </div>
      <div class="liste">
        ${repeat(
          this.tickets,
          (t) => t.id,
          (t) => html`<kf-carte
            .ctx=${this.ctx}
            .ticket=${t}
            .couloir=${`prendre:${this.groupe.id}`}
            .prendre=${true}
            .fixe=${true}
          ></kf-carte>`,
        )}
      </div>
    </section>`;
  }
}

definir("kf-a-prendre", KfAPrendre);
