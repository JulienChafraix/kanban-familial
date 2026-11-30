import { html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";
import type { Statut, Ticket } from "../api/types.ts";
import { definir } from "../definir.ts";
import { limiteActeurAtteinte, statutsCreation } from "../etat/droits.ts";
import { textes } from "../textes.ts";
import { COULEURS_COLONNES } from "../theme.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import "./kf-carte.ts";

/**
 * « + » d'une colonne (P1-d, 6.2) : toutes les colonnes pour un parent ;
 * Idées (et À faire si l'option est activée) pour un enfant ; rien pour un
 * lecteur ou un écran sans enfant choisi. Désactivé hors connexion.
 */
export function boutonCreer(ctx: Contexte, statut: Statut) {
  if (ctx.sansCreation) return nothing;
  if (!statutsCreation(ctx.acteur, ctx.etat, [statut]).length) return nothing;
  const libelle =
    ctx.acteur.profil === "parent"
      ? textes.creation.plusColonne(textes.colonnes[statut])
      : statut === "idee"
        ? textes.creation.ideeColonne
        : textes.creation.plusColonne(textes.colonnes[statut]);
  return html`<button
    type="button"
    class="bouton-plus"
    data-creer=${statut}
    aria-label=${libelle}
    title=${libelle}
    ?disabled=${!ctx.actif}
    @click=${() => ctx.action({ type: "creer", statut })}
  >
    +
  </button>`;
}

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
            ${boutonCreer(ctx, statut)}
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
