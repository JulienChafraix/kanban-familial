import { html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";
import type { Statut, Ticket } from "../api/types.ts";
import { STATUTS } from "../api/types.ts";
import { definir } from "../definir.ts";
import { limiteAtteinte, peutDeplacer, statutsCreation } from "../etat/droits.ts";
import { actionEffacer } from "../etat/filtres.ts";
import type { Vue } from "../etat/vues.ts";
import {
  blocsAPrendre,
  estMesTaches,
  parStatut,
  projetsActifs,
  resumeMembre,
  ticketsOuverts,
} from "../etat/vues.ts";
import { textes } from "../textes.ts";
import { COULEURS_COLONNES, couleurSure } from "../theme.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import { selecteurAfficher } from "./kf-vue-personne.ts";
import "./kf-a-prendre.ts";
import "./kf-a-valider.ts";
import "./kf-coups-a-verifier.ts";
import "./kf-carte.ts";
import { boutonFiltrer } from "./kf-filtres.ts";
import { ICONE_ECLAIR, ICONE_PLUS } from "./icones-modeles.ts";

const ICONE_GO = html`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M4 3l9 5-9 5z" fill="currentColor"></path>
</svg>`;
const ICONE_FINI = html`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M3 8.5l3 3 7-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
</svg>`;

/** Colonnes proposées en onglets : sans Idées dans « Mes tâches ». */
export function ongletsMobile(mesTaches: boolean): Statut[] {
  return mesTaches ? STATUTS.filter((s) => s !== "idee") : [...STATUTS];
}

/** Disposition téléphone (maquette Mobile) : une colonne à la fois. */
export class KfMobile extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    vue: { attribute: false },
    visibles: { attribute: false },
    aPrendre: { attribute: false },
    tickets: { attribute: false },
    onglet: { type: String },
    statuts: { attribute: false },
    projetsProposes: { attribute: false },
    avecAValider: { attribute: false },
    aPrendreFiltres: { attribute: false },
    complets: { attribute: false },
    n: { type: Number },
    total: { type: Number },
  };

  declare ctx: Contexte;
  declare vue: Vue;
  declare visibles: Ticket[];
  /**
   * P3-c : tickets des projets de l'hôte (la carte : les siens), pour les blocs
   * « À prendre » et la mention de « Mes tâches » ; null : les visibles.
   */
  declare aPrendre: Ticket[] | null;
  declare tickets: Ticket[];
  declare onglet: Statut;
  /** P3-c : colonnes affichées (carte murale), dans l'ordre du Kanban. */
  declare statuts: readonly Statut[];
  /** P3-c : projets proposés en onglets (null : tous les projets actifs). */
  declare projetsProposes: readonly string[] | null;
  /** P3-c : bloc « À valider » de « Mes tâches » d'un parent (le panneau ; pas la carte). */
  declare avecAValider: boolean;
  /** P3-l : les mêmes tickets réduits par les filtres, pour les blocs « À prendre » ; null : aucun filtre. */
  declare aPrendreFiltres: Ticket[] | null;
  /** P3-l : tickets de la vue sans les filtres ; null : pas de filtre possible. */
  declare complets: Ticket[] | null;
  /** P3-l : tâches montrées avec les filtres, et sans eux. */
  declare n: number;
  declare total: number;

  constructor() {
    super();
    this.visibles = [];
    this.aPrendre = null;
    this.tickets = [];
    this.onglet = "en_cours";
    this.statuts = STATUTS;
    this.projetsProposes = null;
    this.avecAValider = true;
    this.aPrendreFiltres = null;
    this.complets = null;
    this.n = 0;
    this.total = 0;
  }

  private _boutonRapide(t: Ticket) {
    const { acteur, etat, actif, enEnvoi } = this.ctx;
    if (!acteur.membreId || !t.assignes.includes(acteur.membreId)) return nothing;
    const desactive = !actif || enEnvoi.has(t.id);
    if (
      t.statut === "a_faire" &&
      peutDeplacer(acteur, t, "en_cours") &&
      !limiteAtteinte(acteur, t, "en_cours", etat)
    ) {
      return html`<button
        type="button"
        class="bouton-rapide go"
        aria-label=${`${textes.actions.goLong} : ${t.titre}`}
        ?disabled=${desactive}
        @click=${() => this.ctx.action({ type: "deplacer", ticketId: t.id, statut: "en_cours" })}
      >
        ${ICONE_GO}${textes.actions.go}
      </button>`;
    }
    if (t.statut === "en_cours" && peutDeplacer(acteur, t, "fait")) {
      return html`<button
        type="button"
        class="bouton-rapide fini"
        aria-label=${`${textes.actions.finiLong} : ${t.titre}`}
        ?disabled=${desactive}
        @click=${() => this.ctx.action({ type: "deplacer", ticketId: t.id, statut: "fait" })}
      >
        ${ICONE_FINI}${textes.actions.fini}
      </button>`;
    }
    return nothing;
  }

  /** « + » flottant (P1-d) : un ticket dans l'onglet courant, ou une idée. */
  private _flottant(onglet: Statut) {
    const { ctx } = this;
    if (ctx.sansCreation) return nothing;
    const permis = statutsCreation(ctx.acteur, ctx.etat, STATUTS);
    if (!permis.length) return nothing;
    const statut = permis.includes(onglet) ? onglet : permis[0];
    const libelle =
      ctx.acteur.profil === "parent" ? textes.creation.nouveauTicket : textes.creation.jaiUneIdee;
    // P3-e : pour un parent, la paire de la maquette ModelesMobile
    // (« Modèles » puis « Nouveau ticket », avec leur libellé) remplace le « + ».
    if (ctx.modeles && ctx.acteur.profil === "parent") {
      return html`<div class="boutons-bas">
        <button
          type="button"
          class="bouton-modeles"
          aria-expanded=${ctx.menuModeles ? "true" : "false"}
          aria-haspopup="dialog"
          data-modeles
          @click=${() => ctx.action({ type: "modeles" })}
        >
          ${ICONE_ECLAIR}${textes.modeles.bouton}
        </button>
        <button
          type="button"
          class="bouton-nouveau"
          data-creer=${statut}
          ?disabled=${!ctx.actif}
          @click=${() => ctx.action({ type: "creer", statut })}
        >
          ${ICONE_PLUS}${libelle}
        </button>
      </div>`;
    }
    return html`<button
      type="button"
      class="bouton-flottant"
      data-creer=${statut}
      aria-label=${libelle}
      ?disabled=${!ctx.actif}
      @click=${() => ctx.action({ type: "creer", statut })}
    >
      +
    </button>`;
  }

  /** P3-l : colonne vide ; vidée par les filtres, elle le dit et propose de les effacer. */
  private _vide(onglet: Statut) {
    if (!this.complets?.some((t) => t.statut === onglet)) return html`<div class="vide">${textes.mobile.vide}</div>`;
    return html`<div class="vide">
      ${textes.filtrer.videColonne}
      <button
        type="button"
        class="lien-filtres"
        @click=${() => {
          const action = actionEffacer(this.vue);
          if (action) this.ctx.action(action);
          boutonFiltrer(this)?.focus();
        }}
      >
        ${textes.filtrer.toutEffacer}
      </button>
    </div>`;
  }

  override render() {
    const { ctx, vue } = this;
    const { etat, acteur, glisse } = ctx;
    const mesTaches = estMesTaches(vue, acteur);
    const proposes = ongletsMobile(mesTaches).filter((s) => this.statuts.includes(s));
    const onglets = proposes.length ? proposes : [...this.statuts];
    const onglet = onglets.includes(this.onglet) ? this.onglet : onglets[0];
    const colonnes = parStatut(this.tickets);
    const liste = colonnes[onglet];
    const zone = `mobile:${onglet}`;
    let avant: string | null = null;
    let aLaFin = false;
    if (glisse?.cible?.zoneId === zone) {
      const autres = liste.filter((t) => t.id !== glisse.ticketId);
      if (glisse.cible.index >= autres.length) aLaFin = true;
      else avant = autres[glisse.cible.index].id;
    }
    const idees = this.visibles.filter((t) => t.statut === "idee");
    const projetId = vue.projets?.[0] ?? null;
    const titre =
      mesTaches && acteur.membreId
        ? html`<div class="titre-mes-taches">
            <h2>${textes.vues.mesTaches}</h2>
            <span class="mention">${resumeMembre(this.aPrendre ?? this.visibles, acteur.membreId, this.statuts)}</span>
          </div>`
        : nothing;
    return html`${vue.type === "personne" && !mesTaches ? selecteurAfficher(ctx, vue, this.projetsProposes) : nothing}
      ${vue.type === "projet"
        ? html`<div class="onglets-projets" role="tablist" aria-label=${textes.projet.onglets}>
            ${projetsActifs(etat)
              .filter((p) => !this.projetsProposes || this.projetsProposes.includes(p.id))
              .map(
              (p) => html`<button
                type="button"
                role="tab"
                aria-selected=${p.id === projetId ? "true" : "false"}
                @click=${() => ctx.action({ type: "vue", vue: { ...vue, projets: [p.id] } })}
              >
                <span class="pastille" style=${styleMap({ background: couleurSure(p.couleur) })}></span>${p.nom}
                <span class="nombre-ouverts">${ticketsOuverts(this.visibles, p.id)}</span>
              </button>`,
            )}
          </div>`
        : nothing}
      ${mesTaches && acteur.profil === "parent" && this.avecAValider && !ctx.modeEnfants
        ? html`<kf-a-verifier .ctx=${ctx}></kf-a-verifier>`
        : nothing}
      ${mesTaches && acteur.profil === "parent" && this.avecAValider
        ? html`<kf-a-valider .ctx=${ctx} .idees=${idees}></kf-a-valider>`
        : nothing}
      ${vue.type === "personne"
        ? blocsAPrendre(
            etat,
            vue,
            // « À prendre » suit aussi les colonnes affichées (la carte ; toutes pour le panneau).
            (this.aPrendreFiltres ?? this.aPrendre ?? this.visibles).filter((t) => this.statuts.includes(t.statut)),
          ).map(
            (b) => html`<kf-a-prendre .ctx=${ctx} .groupe=${b.groupe} .tickets=${b.tickets}></kf-a-prendre>`,
          )
        : nothing}
      ${ctx.filtrable
        ? html`<div class="rang-filtrer-mobile ${mesTaches ? "avec-titre" : ""}">
            ${titre}<kf-filtres .ctx=${ctx} .vue=${vue} .n=${this.n} .total=${this.total}></kf-filtres>
          </div>`
        : titre}
      <div class="onglets-colonnes" role="tablist" aria-label=${textes.mobile.colonnes}>
        ${onglets.map((s) => {
          const zoneOnglet = `onglet:${s}`;
          const classes = [
            glisse?.cible?.zoneId === zoneOnglet ? "survolee" : "",
            glisse?.zonesInterdites.has(zoneOnglet) ? "interdite" : "",
          ].join(" ");
          return html`<button
            type="button"
            role="tab"
            class=${classes}
            aria-selected=${s === onglet ? "true" : "false"}
            data-zone=${zoneOnglet}
            data-statut=${s}
            data-couloir=""
            data-onglet
            @click=${() => ctx.action({ type: "onglet-mobile", statut: s })}
          >
            <span
              ><span class="pastille" style=${styleMap({ background: COULEURS_COLONNES[s] })}></span>
              ${textes.colonnesCourtes[s]}</span
            >
            <span class="nombre">${colonnes[s].length}</span>
          </button>`;
        })}
      </div>
      <div
        class="liste-mobile"
        role="tabpanel"
        aria-label=${textes.colonnes[onglet]}
        data-zone=${zone}
        data-statut=${onglet}
        data-couloir=""
      >
        ${repeat(
          liste,
          (t) => t.id,
          (t) => html`${avant === t.id ? html`<div class="emplacement" aria-hidden="true"></div>` : nothing}
            <div class="ligne-mobile">
              <kf-carte .ctx=${ctx} .ticket=${t} .perso=${true}></kf-carte>
              ${this._boutonRapide(t)}
            </div>`,
        )}
        ${aLaFin ? html`<div class="emplacement" aria-hidden="true"></div>` : nothing}
        ${liste.length === 0 ? this._vide(onglet) : nothing}
      </div>
      ${this._flottant(onglet)}`;
  }
}

definir("kf-mobile", KfMobile);
