import { html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import type { Ticket } from "../api/types.ts";
import { definir } from "../definir.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import { boutonEnvies, ideesAValider, prenomsDesAuteurs } from "./kf-idees-a-valider.ts";
import "./kf-idees-a-valider.ts";
import { classeRepliable, contenuRepliable, teteRepliable } from "./repliable.ts";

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
    const p = this.ctx.panneaux;
    const id = "a-valider";
    const titreId = "kf-titre-a-valider";
    const titre = textes.personne.aValider;
    const nombre = html`<span class="nombre">${idees.length}</span>`;
    const resume = idees.length ? prenomsDesAuteurs(idees, this.ctx.etat) : textes.personne.rienAValider;
    const actions = boutonEnvies(this.ctx);
    return html`<section class="a-valider bloc${classeRepliable(p, id)}" aria-labelledby=${titreId}>
      ${teteRepliable(p, { id, classe: "tete-colonne", titreId, titre, nombre, resume, actions })}
      ${contenuRepliable(
        p,
        id,
        html`${idees.length === 0 ? html`<span class="aide">${textes.personne.rienAValider}</span>` : nothing}
        ${repeat(
          idees,
          (t) => t.id,
          (t) => html`<kf-ligne-a-valider .ctx=${this.ctx} .ticket=${t}></kf-ligne-a-valider>`,
        )}`,
      )}
    </section>`;
  }
}

definir("kf-a-valider", KfAValider);
