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
import { chevron } from "./repliable.ts";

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
    reduite: { type: Boolean },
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
  /** P3-m : bande étroite, sans carte, qui accepte un dépôt en fin de colonne. */
  declare reduite: boolean;

  constructor() {
    super();
    this.tickets = [];
    this.zone = "";
    this.couloir = "";
    this.cellule = false;
    this.indication = "";
    this.membreCouloir = null;
    this.perso = false;
    this.reduite = false;
  }

  /**
   * P3-m : ligne de titre qui réduit la colonne, ou bande qui l'ouvre. Le même
   * gabarit sert aux deux états : le bouton reste en place et garde le focus.
   */
  private _tete(limite: boolean) {
    const { ctx, statut, reduite } = this;
    const t = textes.panneaux;
    const nom = textes.colonnes[statut];
    const p = ctx.panneaux;
    const pastille = html`<span
      class="pastille grande"
      style=${styleMap({ background: COULEURS_COLONNES[statut] })}
    ></span>`;
    const nombre = html`<span class="nombre">${this.tickets.length}</span>`;
    const indication =
      this.indication && !reduite ? html`<span class="indication">${this.indication}</span>` : nothing;
    if (!p) {
      return html`<div class="tete-colonne">
        ${pastille}
        <h2>${nom}</h2>
        ${nombre} ${indication} ${boutonCreer(ctx, statut)}
      </div>`;
    }
    const id = `colonne:${statut}`;
    const action = reduite ? t.ouvrirColonne(nom, t.tickets(this.tickets.length)) : t.reduireColonne(nom);
    return html`<div class="tete-colonne tete-repliable">
      <h2>
        <button
          type="button"
          class="replier"
          data-replier=${id}
          aria-expanded=${reduite ? "false" : "true"}
          title=${reduite && limite ? textes.erreurs.limiteMessage(ctx.etat.reglages.limite_en_cours) : action}
          @click=${() => p.basculer(id)}
        >
          ${pastille} <span class="titre-panneau">${nom}</span> ${nombre} ${indication} ${chevron}
        </button>
      </h2>
      ${reduite ? nothing : boutonCreer(ctx, statut)}
    </div>`;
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
      this.reduite ? "reduite" : "",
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
      ?data-defile=${!this.reduite}
      ?data-onglet=${this.reduite}
    >
      ${this.cellule ? nothing : this._tete(limite)} ${this.reduite ? nothing : this._contenu(limite, avant, aLaFin)}
    </section>`;
  }

  private _contenu(limite: boolean, avant: string | null, aLaFin: boolean) {
    const { ctx, tickets } = this;
    return html`${limite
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
      ${aLaFin ? html`<div class="emplacement" aria-hidden="true"></div>` : nothing}`;
  }
}

definir("kf-colonne", KfColonne);
