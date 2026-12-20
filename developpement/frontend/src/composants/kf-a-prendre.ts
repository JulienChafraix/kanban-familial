import { html } from "lit";
import { repeat } from "lit/directives/repeat.js";
import type { Groupe, Ticket } from "../api/types.ts";
import { definir } from "../definir.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import "./kf-carte.ts";
import { classeRepliable, contenuRepliable, teteRepliable } from "./repliable.ts";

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
    const p = this.ctx.panneaux;
    const id = `prendre:${this.groupe.id}`;
    const aide = html`<span class="aide">${textes.personne.aPrendreAide}</span>`;
    const liste = html`<div class="liste">
      ${repeat(
        this.tickets,
        (t) => t.id,
        (t) => html`<kf-carte
          .ctx=${this.ctx}
          .ticket=${t}
          .couloir=${id}
          .prendre=${true}
          .fixe=${true}
        ></kf-carte>`,
      )}
    </div>`;
    if (!p) {
      return html`<section class="bloc" aria-label=${titre}>
        <div>
          <h2>${titre}</h2>
          ${aide}
        </div>
        ${liste}
      </section>`;
    }
    return html`<section class="bloc bloc-a-prendre${classeRepliable(p, id)}" aria-label=${titre}>
      ${teteRepliable(p, {
        id,
        classe: "tete-colonne",
        titreId: `kf-titre-prendre-${this.groupe.id}`,
        titre,
        nombre: html`<span class="nombre">${this.tickets.length}</span>`,
      })}
      ${contenuRepliable(p, id, html`${aide} ${liste}`)}
    </section>`;
  }
}

definir("kf-a-prendre", KfAPrendre);
