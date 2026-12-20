import { html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";
import type { Statut, Ticket } from "../api/types.ts";
import { STATUTS } from "../api/types.ts";
import { definir } from "../definir.ts";
import { idCouloir } from "../etat/panneaux.ts";
import type { Couloir } from "../etat/vues.ts";
import { badgeEnCours, parStatut } from "../etat/vues.ts";
import { textes } from "../textes.ts";
import { COULEURS_COLONNES, couleurSure } from "../theme.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import { initiales } from "./kf-avatar.ts";
import "./kf-avatar.ts";
import { boutonCreer } from "./kf-colonne.ts";
import { chevron } from "./repliable.ts";

/** Indication de la colonne : « à valider » pour Idées, « 14 jours » pour Fait. */
export function indicationColonne(ctx: Contexte, statut: Statut): string {
  if (statut === "idee") return textes.indications.idee;
  if (statut === "fait" && ctx.etat.reglages.archiver_fait) {
    return textes.indicationFait(ctx.etat.reglages.archiver_fait_apres_jours);
  }
  return "";
}

/** Le tableau : cinq colonnes, ou une grille de couloirs. */
export class KfTableau extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    tickets: { attribute: false },
    couloirs: { attribute: false },
    statuts: { attribute: false },
  };

  declare ctx: Contexte;
  declare tickets: Ticket[];
  declare couloirs: Couloir[] | null;
  declare statuts: readonly Statut[];

  constructor() {
    super();
    this.tickets = [];
    this.couloirs = null;
    this.statuts = STATUTS;
  }

  private _couloirOuvert(c: Couloir): boolean {
    const p = this.ctx.panneaux;
    return p?.ouvert(idCouloir(p.vue, c.cle)) ?? true;
  }

  /** P3-m : le nom du couloir est le bouton qui le réduit ; le badge reste à côté. */
  private _nomCouloir(c: Couloir, nom: unknown) {
    const p = this.ctx.panneaux;
    if (!p) return nom;
    const id = idCouloir(p.vue, c.cle);
    const ouvert = p.ouvert(id);
    const t = textes.panneaux;
    return html`<button
      type="button"
      class="replier"
      data-replier=${id}
      aria-expanded=${ouvert ? "true" : "false"}
      aria-label=${c.titre}
      title=${ouvert ? t.reduireCouloir(c.titre) : t.ouvrirCouloir(c.titre)}
      @click=${() => p.basculer(id)}
    >
      ${nom} ${chevron}
    </button>`;
  }

  /** Cellule d'un couloir réduit : le nombre de tickets, aucune zone de dépôt. */
  private _compte(n: number) {
    return html`<span role="cell" class="compte-couloir"
      ><span aria-hidden="true">${n || "–"}</span
      ><span class="visuellement-cache">${textes.panneaux.tickets(n)}</span></span
    >`;
  }

  private _teteCouloir(c: Couloir) {
    if (c.type === "membre" && c.membre) {
      const badge = c.membre ? badgeEnCours(this.ctx.etat, c.membre.id) : null;
      return html`<div class="tete-couloir" role="rowheader">
        ${this._nomCouloir(
          c,
          html`<span class="nom"><kf-avatar .membre=${c.membre} .taille=${32}></kf-avatar>${c.titre}</span>`,
        )}
        ${badge
          ? html`<span class="badge-en-cours ${badge.atteint ? "atteint" : ""}"
              >${textes.personne.enCours(badge.n, badge.limite)}</span
            >`
          : nothing}
      </div>`;
    }
    if (c.type === "groupe") {
      return html`<div class="tete-couloir" role="rowheader">
        ${this._nomCouloir(
          c,
          html`<span class="nom"
            ><kf-avatar .pointille=${true} .texte=${initiales(c.groupe?.nom ?? "?")} .taille=${32}></kf-avatar
            >${c.titre}</span
          >`,
        )}
      </div>`;
    }
    if (c.type === "projet" && c.projet) {
      return html`<div class="tete-couloir" role="rowheader">
        ${this._nomCouloir(
          c,
          html`<span class="nom"
            ><span class="pastille grande" style=${styleMap({ background: couleurSure(c.projet.couleur) })}></span
            >${c.titre}</span
          >`,
        )}
        ${c.archive ? html`<span class="mention">${textes.carte.archive}</span>` : nothing}
      </div>`;
    }
    return html`<div class="tete-couloir" role="rowheader">
      ${this._nomCouloir(c, html`<span class="nom">${c.titre}</span>`)}
    </div>`;
  }

  private _colonnes() {
    const colonnes = parStatut(this.tickets);
    const reduite = (s: Statut) => this.ctx.panneaux?.ouvert(`colonne:${s}`) === false;
    const largeurs = this.statuts.some(reduite)
      ? this.statuts.map((s) => (reduite(s) ? "52px" : "minmax(180px, 1fr)")).join(" ")
      : `repeat(${this.statuts.length}, minmax(180px, 1fr))`;
    return html`<div class="defile-horizontal" data-defile>
      <div class="grille" style=${styleMap({ gridTemplateColumns: largeurs })}>
        ${this.statuts.map(
          (s) => html`<kf-colonne
            .ctx=${this.ctx}
            .statut=${s}
            .tickets=${colonnes[s]}
            .zone=${`:${s}`}
            .couloir=${""}
            .indication=${indicationColonne(this.ctx, s)}
            .reduite=${reduite(s)}
          ></kf-colonne>`,
        )}
      </div>
    </div>`;
  }

  override render() {
    if (!this.couloirs) return this._colonnes();
    // Nombres des colonnes : tickets distincts présents dans les couloirs.
    const distincts = new Map(this.couloirs.flatMap((c) => c.tickets.map((t) => [t.id, t] as const)));
    const comptes = parStatut([...distincts.values()]);
    const acteur = this.ctx.acteur;
    return html`<div class="defile-horizontal" data-defile>
      <div
        class="couloirs"
        role="table"
        aria-label=${textes.filtres.couloirs}
        style=${styleMap({ gridTemplateColumns: `130px repeat(${this.statuts.length}, minmax(150px, 1fr))` })}
      >
        <div class="tete-colonnes" role="row">
          <span role="columnheader"></span>
          ${this.statuts.map(
            (s) => html`<span role="columnheader"
              ><span class="pastille grande" style=${styleMap({ background: COULEURS_COLONNES[s] })}></span
              >${textes.colonnes[s]}<span class="nombre">${comptes[s].length}</span>${boutonCreer(this.ctx, s)}</span
            >`,
          )}
        </div>
        ${repeat(
          this.couloirs,
          (c) => c.cle,
          (c) => {
            const parColonne = parStatut(c.tickets);
            const membre = c.type === "membre" ? (c.membre?.id ?? null) : null;
            const ouvert = this._couloirOuvert(c);
            return html`<div class="couloir" role="row" aria-label=${c.titre}>
              ${this._teteCouloir(c)}
              ${this.statuts.map((s) =>
                !ouvert
                  ? this._compte(parColonne[s].length)
                  : html`<kf-colonne
                      role="cell"
                      .ctx=${this.ctx}
                      .statut=${s}
                      .tickets=${parColonne[s]}
                      .zone=${`${c.cle}:${s}`}
                      .couloir=${c.cle}
                      .cellule=${true}
                      .membreCouloir=${membre}
                      .perso=${membre !== null && membre === acteur.membreId}
                    ></kf-colonne>`,
              )}
            </div>`;
          },
        )}
      </div>
    </div>`;
  }
}

definir("kf-tableau", KfTableau);
