import { html, nothing } from "lit";
import type { Statut, Ticket } from "../api/types.ts";
import { STATUTS } from "../api/types.ts";
import { definir } from "../definir.ts";
import type { Vue } from "../etat/vues.ts";
import {
  blocsAPrendre,
  couloirsParPersonne,
  estMesTaches,
  groupesFiltres,
  membresActifs,
  resumeMembre,
  selection,
  vueGroupe,
  vueMesTaches,
} from "../etat/vues.ts";
import { textes } from "../textes.ts";
import { basculer } from "./kf-barre-filtres.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import "./kf-a-prendre.ts";
import "./kf-a-valider.ts";
import "./kf-coups-a-verifier.ts";
import "./kf-avatar.ts";
import "./kf-filtres.ts";
import "./kf-tableau.ts";

/**
 * Sélecteur « Afficher » : Mes tâches, groupes, membres (vue par personne).
 * `projets` : ceux de la carte (P3-c), nommés à la place de « Tous les projets » ; null : tous.
 */
export function selecteurAfficher(ctx: Contexte, vue: Vue, projets: readonly string[] | null = null) {
  const { etat, acteur } = ctx;
  const membres = membresActifs(etat);
  const idsMembres = membres.map((m) => m.id);
  const mesTaches = estMesTaches(vue, acteur);
  const choix = vue.groupe === null ? vue.membres : null;
  // P3-l : des projets filtrés sont nommés, comme ceux d'une carte.
  const nommes = projets ?? (ctx.filtrable ? vue.projets : null);
  const changer = (v: Vue) => ctx.action({ type: "vue", vue: v });
  return html`<div class="filtres" role="group" aria-label=${textes.filtres.afficher}>
    <span class="etiquette-filtre">${textes.filtres.afficher}</span>
    <div class="groupe-puces">
      ${acteur.membreId
        ? html`<button
            type="button"
            class="puce"
            aria-pressed=${mesTaches ? "true" : "false"}
            @click=${() =>
              // P3-l : les filtres restent quand on change de personne.
              changer(
                ctx.filtrable
                  ? { ...vue, groupe: null, membres: [acteur.membreId as string] }
                  : vueMesTaches(acteur.membreId as string),
              )}
          >
            ${textes.vues.mesTaches}
          </button>`
        : nothing}
      ${groupesFiltres(etat).map(
        (g) => html`<button
          type="button"
          class="puce"
          aria-pressed=${vue.groupe === g.id ? "true" : "false"}
          @click=${() => changer(ctx.filtrable ? { ...vue, groupe: g.id, membres: null } : vueGroupe(g.id))}
        >
          ${g.nom}
        </button>`,
      )}
      <span class="separateur"></span>
      ${membres.map(
        (m) => html`<button
          type="button"
          class="puce"
          aria-pressed=${!mesTaches && choix?.includes(m.id) ? "true" : "false"}
          @click=${() => {
            const membresChoisis = basculer(mesTaches ? [] : (choix ?? []), m.id, idsMembres);
            changer({ ...vue, groupe: null, membres: membresChoisis ?? idsMembres });
          }}
        >
          <kf-avatar .membre=${m} .taille=${28}></kf-avatar>${m.prenom}
        </button>`,
      )}
    </div>
    <span class="compteur"
      >${nommes
        ? textes.filtres.projetsDeLaCarte(nommes.map((id) => etat.projets.get(id)?.nom ?? id))
        : textes.filtres.tousLesProjets}</span
    >
  </div>`;
}

/** Vue par personne ou par groupe (maquettes VuePersonne et Mobile). */
export class KfVuePersonne extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    vue: { attribute: false },
    visibles: { attribute: false },
    aPrendre: { attribute: false },
    tickets: { attribute: false },
    statuts: { attribute: false },
    projetsProposes: { attribute: false },
    avecAValider: { attribute: false },
    aPrendreFiltres: { attribute: false },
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
  /** P3-c : colonnes affichées (carte murale). */
  declare statuts: readonly Statut[];
  /** P3-c : projets de la carte (null : tous les projets). */
  declare projetsProposes: readonly string[] | null;
  /** P3-c : bloc « À valider » de « Mes tâches » d'un parent (le panneau ; pas la carte). */
  declare avecAValider: boolean;
  /** P3-l : les mêmes tickets réduits par les filtres, pour les blocs « À prendre » ; null : aucun filtre. */
  declare aPrendreFiltres: Ticket[] | null;
  /** P3-l : tâches montrées avec les filtres, et sans eux. */
  declare n: number;
  declare total: number;

  constructor() {
    super();
    this.visibles = [];
    this.aPrendre = null;
    this.tickets = [];
    this.statuts = STATUTS;
    this.projetsProposes = null;
    this.avecAValider = true;
    this.aPrendreFiltres = null;
    this.n = 0;
    this.total = 0;
  }

  override render() {
    const { ctx, vue } = this;
    const { etat, acteur } = ctx;
    const mesTaches = estMesTaches(vue, acteur);
    const S = selection(vue, etat) ?? [...etat.membres.keys()];
    const couloirs = couloirsParPersonne(this.tickets, etat, {
      membres: S,
      garderVides: true,
      complets: false,
    });
    const idees = this.visibles.filter((t) => t.statut === "idee");
    // « À prendre » suit aussi les colonnes affichées (la carte ; toutes pour le panneau).
    const candidats = (this.aPrendreFiltres ?? this.aPrendre ?? this.visibles).filter((t) => this.statuts.includes(t.statut));
    return html`${selecteurAfficher(ctx, vue, this.projetsProposes)}
      ${mesTaches && acteur.membreId
        ? html`<div class="titre-mes-taches">
            <h2>${textes.vues.mesTaches}</h2>
            <span class="mention">${resumeMembre(this.aPrendre ?? this.visibles, acteur.membreId, this.statuts)}</span>
          </div>`
        : nothing}
      ${mesTaches && acteur.profil === "parent" && this.avecAValider && !ctx.modeEnfants
        ? html`<kf-a-verifier .ctx=${ctx}></kf-a-verifier>`
        : nothing}
      ${mesTaches && acteur.profil === "parent" && this.avecAValider
        ? html`<kf-a-valider .ctx=${ctx} .idees=${idees}></kf-a-valider>`
        : nothing}
      ${blocsAPrendre(etat, vue, candidats).map(
        (b) => html`<kf-a-prendre .ctx=${ctx} .groupe=${b.groupe} .tickets=${b.tickets}></kf-a-prendre>`,
      )}
      ${ctx.filtrable
        ? html`<div class="filtres rang-filtrer">
            <kf-filtres .ctx=${ctx} .vue=${vue} .n=${this.n} .total=${this.total}></kf-filtres>
          </div>`
        : nothing}
      <kf-tableau .ctx=${ctx} .tickets=${this.tickets} .couloirs=${couloirs} .statuts=${this.statuts}></kf-tableau>`;
  }
}

definir("kf-vue-personne", KfVuePersonne);
