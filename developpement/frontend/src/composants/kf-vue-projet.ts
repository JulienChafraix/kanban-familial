import { html, nothing } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import type { Statut, Ticket } from "../api/types.ts";
import { STATUTS } from "../api/types.ts";
import { definir } from "../definir.ts";
import { membresAffiches } from "../etat/filtres.ts";
import type { Vue } from "../etat/vues.ts";
import { couloirsParPersonne, projetsActifs, statsProjet, ticketsOuverts } from "../etat/vues.ts";
import { textes } from "../textes.ts";
import { couleurSure } from "../theme.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import "./kf-filtres.ts";
import "./kf-icone.ts";
import "./kf-tableau.ts";

/** Vue par projet (maquette VueProjet) : onglets, avancement, couloirs. */
export class KfVueProjet extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    vue: { attribute: false },
    visibles: { attribute: false },
    tickets: { attribute: false },
    statuts: { attribute: false },
    projetsProposes: { attribute: false },
    complets: { attribute: false },
    n: { type: Number },
    total: { type: Number },
  };

  declare ctx: Contexte;
  declare vue: Vue;
  /** Tous les tickets visibles (nombres des onglets). */
  declare visibles: Ticket[];
  /** Tickets du projet affiché. */
  declare tickets: Ticket[];
  /** P3-c : colonnes affichées (carte murale). */
  declare statuts: readonly Statut[];
  /** P3-c : projets proposés en onglets (null : tous les projets actifs). */
  declare projetsProposes: readonly string[] | null;
  /** P3-l : tickets du projet sans les filtres, pour l'avancement ; null : `tickets`. */
  declare complets: Ticket[] | null;
  /** P3-l : tâches montrées avec les filtres, et sans eux. */
  declare n: number;
  declare total: number;

  constructor() {
    super();
    this.visibles = [];
    this.tickets = [];
    this.statuts = STATUTS;
    this.projetsProposes = null;
    this.complets = null;
    this.n = 0;
    this.total = 0;
  }

  private _changer(modif: Partial<Vue>): void {
    this.ctx.action({ type: "vue", vue: { ...this.vue, ...modif } });
  }

  override render() {
    const { etat } = this.ctx;
    const projets = projetsActifs(etat).filter(
      (p) => !this.projetsProposes || this.projetsProposes.includes(p.id),
    );
    const projetId = this.vue.projets?.[0] ?? null;
    const projet = projetId ? etat.projets.get(projetId) : undefined;
    if (!projet) {
      return html`<p class="message-central">${textes.projet.aucun}</p>`;
    }
    const stats = statsProjet(this.complets ?? this.tickets);
    const pourcentage = stats.total ? Math.round((stats.faits / stats.total) * 100) : 0;
    const couleur = couleurSure(projet.couleur);
    const couloirs =
      this.vue.regroupement === "personne"
        ? couloirsParPersonne(this.tickets, etat, {
            membres: membresAffiches(this.vue, etat),
            garderVides: false,
            complets: true,
          })
        : null;
    return html`<div class="onglets-projets" role="tablist" aria-label=${textes.projet.onglets}>
        ${projets.map(
          (p) => html`<button
            type="button"
            role="tab"
            aria-selected=${p.id === projetId ? "true" : "false"}
            @click=${() => this._changer({ projets: [p.id] })}
          >
            <span class="pastille" style=${styleMap({ background: couleurSure(p.couleur) })}></span>${p.nom}
            <span class="nombre-ouverts">${ticketsOuverts(this.visibles, p.id)}</span>
          </button>`,
        )}
      </div>
      <div class="entete-projet">
        <span class="icone-projet" style=${styleMap({ background: couleur })}
          ><kf-icone .icone=${projet.icone} .repli=${[...projet.nom][0] ?? ""}></kf-icone
        ></span>
        <div>
          <h2>${projet.nom}${projet.archive ? html` <span class="mention">${textes.carte.archive}</span>` : nothing}</h2>
          <span class="mention">${textes.projet.resume(stats.total, stats.idees)}</span>
        </div>
        <div class="avancement">
          <span class="mention">${textes.projet.avancement} · ${textes.projet.faits(stats.faits, stats.total)}</span>
          <span
            class="barre"
            role="progressbar"
            aria-label=${textes.projet.avancement}
            aria-valuemin="0"
            aria-valuemax=${stats.total}
            aria-valuenow=${stats.faits}
            ><span style=${styleMap({ width: `${pourcentage}%` })}></span
          ></span>
        </div>
        <span class="espace"></span>
        <span class="etiquette-filtre">${textes.filtres.couloirs}</span>
        <div class="segment">
          <button
            type="button"
            aria-pressed=${this.vue.regroupement !== "personne" ? "true" : "false"}
            @click=${() => this._changer({ regroupement: "aucun" })}
          >
            ${textes.filtres.aucun}
          </button>
          <button
            type="button"
            aria-pressed=${this.vue.regroupement === "personne" ? "true" : "false"}
            @click=${() => this._changer({ regroupement: "personne" })}
          >
            ${textes.filtres.parPersonne}
          </button>
        </div>
      </div>
      ${this.ctx.filtrable
        ? html`<div class="filtres rang-filtrer">
            <kf-filtres .ctx=${this.ctx} .vue=${this.vue} .n=${this.n} .total=${this.total}></kf-filtres>
          </div>`
        : nothing}
      <kf-tableau
        .ctx=${this.ctx}
        .tickets=${this.tickets}
        .couloirs=${couloirs}
        .statuts=${this.statuts}
      ></kf-tableau>`;
  }
}

definir("kf-vue-projet", KfVueProjet);
