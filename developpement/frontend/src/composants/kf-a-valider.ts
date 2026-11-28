import { html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import type { Ticket } from "../api/types.ts";
import { definir } from "../definir.ts";
import { peutValider } from "../etat/droits.ts";
import { trierTickets } from "../etat/tableau.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import "./kf-avatar.ts";

/** Bloc « À valider » (idées), pour les parents (maquette Mobile). */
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
    const { etat, acteur, actif, enEnvoi } = this.ctx;
    const idees = trierTickets(this.idees);
    return html`<section class="bloc a-valider" aria-labelledby="kf-titre-a-valider">
      <div class="tete-colonne">
        <h2 id="kf-titre-a-valider">${textes.personne.aValider}</h2>
        <span class="nombre">${idees.length}</span>
      </div>
      ${idees.length === 0
        ? html`<span class="aide">${textes.personne.rienAValider}</span>`
        : nothing}
      ${repeat(
        idees,
        (t) => t.id,
        (t) => {
          const auteur = t.cree_par ? etat.membres.get(t.cree_par) : undefined;
          const desactive = !actif || enEnvoi.has(t.id) || !peutValider(acteur, t);
          return html`<div class="ligne-valider" data-ticket=${t.id}>
            <kf-avatar .membre=${auteur} .taille=${36}></kf-avatar>
            <button
              type="button"
              class="texte"
              style="border:0;background:none;padding:0;text-align:left"
              @click=${() => this.ctx.action({ type: "apercu", ticketId: t.id })}
            >
              <span class="genre"
                >${auteur ? textes.personne.ideeDe(auteur.prenom) : textes.carte.ideeProposee}</span
              >
              <span>${t.titre}</span>
            </button>
            <span class="actions-valider">
            <button
              type="button"
              class="bouton succes petit"
              ?disabled=${desactive}
              @click=${() => this.ctx.action({ type: "valider", ticketId: t.id })}
            >
              ${textes.actions.valider}
            </button>
            <button
              type="button"
              class="bouton petit"
              ?disabled=${desactive}
              @click=${() => this.ctx.action({ type: "ecarter", ticketId: t.id })}
            >
              ${textes.actions.ecarter}
            </button>
            </span>
          </div>`;
        },
      )}
    </section>`;
  }
}

definir("kf-a-valider", KfAValider);
