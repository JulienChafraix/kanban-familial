import { html, nothing } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { definir } from "../definir.ts";
import type { CritereFiltre } from "../etat/filtres.ts";
import { basculerFiltre, poserPersonnes } from "../etat/filtres.ts";
import type { Regroupement, Vue } from "../etat/vues.ts";
import { groupesFiltres, lirePersonnes, membresActifs, projetsActifs } from "../etat/vues.ts";
import { textes } from "../textes.ts";
import { couleurSure } from "../theme.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import "./kf-avatar.ts";
import "./kf-filtres.ts";

/** Bascule un identifiant dans une sélection (null = tous). */
export function basculer(
  selection: string[] | null,
  id: string,
  tous: readonly string[],
): string[] | null {
  const actuels = new Set(selection ?? tous);
  if (actuels.has(id)) actuels.delete(id);
  else actuels.add(id);
  const liste = tous.filter((x) => actuels.has(x));
  if (liste.length === 0 || liste.length === tous.length) return null;
  return liste;
}

/** Barre de filtres de la vue globale (maquette VueGlobale). */
export class KfBarreFiltres extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    vue: { attribute: false },
    compteur: { type: String },
    n: { type: Number },
    total: { type: Number },
  };

  declare ctx: Contexte;
  declare vue: Vue;
  declare compteur: string;
  /** P3-l : tâches montrées avec les filtres, et sans eux. */
  declare n: number;
  declare total: number;

  constructor() {
    super();
    this.compteur = "";
    this.n = 0;
    this.total = 0;
  }

  private _changer(modif: Partial<Vue>): void {
    this.ctx.action({ type: "vue", vue: { ...this.vue, ...modif } });
  }

  /**
   * Bascule un projet de la barre (null = tous allumés). P3-l : un projet
   * archivé déjà filtré reste choisi, sauf si la barre est toute allumée.
   */
  private _basculerProjet(id: string, actifs: readonly string[]): void {
    const { projets } = this.vue;
    const archives = this.ctx.filtrable ? (projets ?? []).filter((x) => !actifs.includes(x)) : [];
    this._changer({ projets: basculer(projets, id, [...actifs, ...archives]) });
  }

  /** P3-l : les personnes se cumulent (« ou »), « Tout le monde » les retire toutes. */
  private _basculerPersonne(critere: CritereFiltre, valeur = ""): void {
    this.ctx.action({ type: "vue", vue: basculerFiltre(this.vue, { critere, valeur }) });
  }

  override render() {
    const { etat, filtrable } = this.ctx;
    const projets = projetsActifs(etat);
    const idsProjets = projets.map((p) => p.id);
    const projetsChoisis = new Set(this.vue.projets ?? idsProjets);
    const membres = membresActifs(etat);
    const idsMembres = membres.map((m) => m.id);
    const personnes = this.vue.groupe === null ? this.vue.membres : null;
    const choisies = lirePersonnes(this.vue);
    const tous = !choisies.membres.length && !choisies.groupes.length && !choisies.sansResponsable;
    const regroupements: [Regroupement, string][] = [
      ["aucun", textes.filtres.aucun],
      ["projet", textes.filtres.projet],
      ["personne", textes.filtres.personne],
    ];
    return html`<div class="filtres" role="group" aria-label=${textes.filtres.groupe}>
      <span class="etiquette-filtre">${textes.filtres.projets}</span>
      <div class="groupe-puces">
        ${projets.map(
          (p) => html`<button
            type="button"
            class="puce"
            aria-pressed=${projetsChoisis.has(p.id) ? "true" : "false"}
            @click=${() => this._basculerProjet(p.id, idsProjets)}
          >
            <span class="pastille" style=${styleMap({ background: couleurSure(p.couleur) })}></span>${p.nom}
          </button>`,
        )}
      </div>
      <span class="separateur"></span>
      <span class="etiquette-filtre">${textes.filtres.personnes}</span>
      <div class="groupe-puces">
        <button
          type="button"
          class="puce"
          aria-pressed=${tous ? "true" : "false"}
          @click=${() =>
            this.ctx.action({
              type: "vue",
              vue: poserPersonnes(this.vue, { membres: [], groupes: [], sansResponsable: false }),
            })}
        >
          ${textes.filtres.toutLeMonde}
        </button>
        ${groupesFiltres(etat).map(
          (g) => html`<button
            type="button"
            class="puce"
            aria-pressed=${choisies.groupes.includes(g.id) ? "true" : "false"}
            @click=${() =>
              filtrable ? this._basculerPersonne("groupe", g.id) : this._changer({ groupe: g.id, membres: null })}
          >
            ${g.nom}
          </button>`,
        )}
        ${membres.map(
          (m) => html`<button
            type="button"
            class="puce avatar-seul"
            aria-label=${m.prenom}
            title=${m.prenom}
            aria-pressed=${personnes?.includes(m.id) ? "true" : "false"}
            @click=${() =>
              filtrable
                ? this._basculerPersonne("membre", m.id)
                : this._changer({ groupe: null, membres: basculer(personnes ?? [], m.id, idsMembres) ?? null })}
          >
            <kf-avatar .membre=${m} .taille=${32}></kf-avatar>
          </button>`,
        )}
        ${filtrable
          ? html`<button
              type="button"
              class="puce"
              aria-pressed=${choisies.sansResponsable ? "true" : "false"}
              @click=${() => this._basculerPersonne("sansResponsable")}
            >
              ${textes.personne.sansResponsable}
            </button>`
          : nothing}
      </div>
      <span class="separateur"></span>
      <span class="etiquette-filtre">${textes.filtres.regrouper}</span>
      <div class="segment">
        ${regroupements.map(
          ([valeur, libelle]) => html`<button
            type="button"
            aria-pressed=${this.vue.regroupement === valeur ? "true" : "false"}
            @click=${() => this._changer({ regroupement: valeur })}
          >
            ${libelle}
          </button>`,
        )}
      </div>
      ${filtrable
        ? html`<kf-filtres
            .ctx=${this.ctx}
            .vue=${this.vue}
            .n=${this.n}
            .total=${this.total}
            .compteurSansFiltre=${this.compteur}
          ></kf-filtres>`
        : html`<span class="compteur">${this.compteur}</span>`}
    </div>`;
  }
}

definir("kf-barre-filtres", KfBarreFiltres);
