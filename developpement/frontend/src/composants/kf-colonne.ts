import { html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";
import type { Statut, Ticket } from "../api/types.ts";
import { definir } from "../definir.ts";
import { limiteActeurAtteinte } from "../etat/droits.ts";
import { textes } from "../textes.ts";
import { COULEURS_COLONNES } from "../theme.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import "./kf-carte.ts";

/** Une colonne du tableau, ou une cellule de couloir : une zone de dépôt. */
export class KfColonne extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    statut: { type: String },
    tickets: { attribute: false },
    zone: { type: String },
    couloir: { type: String },
    cellule: { type: Boolean },
    indication: { type: String },
    membreCouloir: { attribute: false },
    perso: { type: Boolean },
  };

  declare ctx: Contexte;
  declare statut: Statut;
  declare tickets: Ticket[];
  declare zone: string;
  declare couloir: string;
  declare cellule: boolean;
  declare indication: string;
  declare membreCouloir: string | null;
  declare perso: boolean;

  constructor() {
    super();
    this.tickets = [];
    this.zone = "";
    this.couloir = "";
    this.cellule = false;
    this.indication = "";
    this.membreCouloir = null;
    this.perso = false;
  }

  override render() {
    const { ctx, statut, tickets } = this;
    const g = ctx.glisse;
    const interdite = Boolean(g?.zonesInterdites.has(this.zone));
    const survolee = g?.cible?.zoneId === this.zone;
    // L'index de dépôt compte les cartes sans la carte glissée.
    let avant: string | null = null;
    let aLaFin = false;
    if (survolee && g?.cible) {
      const autres = tickets.filter((t) => t.id !== g.ticketId);
      if (g.cible.index >= autres.length) aLaFin = true;
      else avant = autres[g.cible.index].id;
    }
    const libelle = textes.colonnes[statut];
    const limite =
      statut === "en_cours" && ctx.actif && limiteActeurAtteinte(ctx.acteur, ctx.etat);
    const classes = [
      "colonne",
      this.cellule ? "cellule" : "",
      interdite ? "interdite" : "",
      survolee ? "survolee" : "",
    ]
      .filter(Boolean)
      .join(" ");
    return html`<section
      class=${classes}
      aria-label=${libelle}
      data-zone=${this.zone}
      data-statut=${statut}
      data-couloir=${this.couloir}
      data-defile
    >
      ${this.cellule
        ? nothing
        : html`<div class="tete-colonne">
            <span
              class="pastille grande"
              style=${styleMap({ background: COULEURS_COLONNES[statut] })}
            ></span>
            <h2>${libelle}</h2>
            <span class="nombre">${tickets.length}</span>
            ${this.indication ? html`<span class="indication">${this.indication}</span>` : nothing}
          </div>`}
      ${limite
        ? html`<span class="message-limite" role="note"
            >${textes.erreurs.limiteMessage(ctx.etat.reglages.limite_en_cours)}</span
          >`
        : nothing}
      ${repeat(
        tickets,
        (t) => `${this.couloir}:${t.id}`,
        (t) => html`${avant === t.id ? html`<div class="emplacement" aria-hidden="true"></div>` : nothing}
          <kf-carte
            .ctx=${ctx}
            .ticket=${t}
            .couloir=${this.couloir}
            .membreCouloir=${this.membreCouloir}
            .perso=${this.perso}
          ></kf-carte>`,
      )}
      ${aLaFin ? html`<div class="emplacement" aria-hidden="true"></div>` : nothing}
    </section>`;
  }
}

definir("kf-colonne", KfColonne);
