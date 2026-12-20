/**
 * P3-l : « Filtrer », dans chaque vue (maquettes FiltresBureau et
 * FiltresMobile) : bouton, compteur, puces actives et message de liste vide.
 * Au bureau, le bouton déplie un panneau dans le flux ; au téléphone, il
 * ouvre une feuille du bas. Chaque choix s'applique tout de suite.
 */
import type { PropertyValues } from "lit";
import { html, nothing } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { styleMap } from "lit/directives/style-map.js";
import { definir } from "../definir.ts";
import type { FiltreActif } from "../etat/filtres.ts";
import {
  actionEffacer,
  basculerFiltre,
  ECHEANCES,
  estActif,
  etiquettesProposees,
  filtresActifs,
  libelleFiltre,
  NATURES,
  PRIORITES,
  retirerFiltre,
} from "../etat/filtres.ts";
import type { Vue } from "../etat/vues.ts";
import { estMesTaches, groupesFiltres, membresActifs, projetsActifs } from "../etat/vues.ts";
import { textes } from "../textes.ts";
import { couleurSure } from "../theme.ts";
import type { Contexte } from "./contexte.ts";
import { clicHorsDialogue, ouvrirDialogue } from "./dialogue.ts";
import { ElementLeger } from "./element-leger.ts";
import "./kf-avatar.ts";

const ICONE_FILTRER = html`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M2 3h12L9.5 8.5V13l-3-1.5v-3z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" fill="none"></path>
</svg>`;
const ICONE_CHEVRON = html`<svg class="chevron-filtrer" width="14" height="14" viewBox="0 0 18 18" aria-hidden="true">
  <path d="M4.5 7l4.5 4.5L13.5 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
</svg>`;
const ICONE_RETIRER = html`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
  <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"></path>
</svg>`;
const ICONE_LOUPE = html`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="1.6" fill="none"></circle>
  <path d="M11 11l3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"></path>
</svg>`;

/** Bouton « Filtrer » affiché dans cette racine (il reçoit le focus quand un filtre disparaît). */
export function boutonFiltrer(racine: ParentNode): HTMLElement | null {
  return racine.querySelector<HTMLElement>("[data-filtrer]");
}

interface Critere {
  cle: string;
  titre: string;
  choix: FiltreActif[];
}

export class KfFiltres extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    vue: { attribute: false },
    n: { type: Number },
    total: { type: Number },
    compteurSansFiltre: { type: String },
    _ouvert: { state: true },
  };

  declare ctx: Contexte;
  declare vue: Vue;
  /** Tâches que l'écran montre avec les filtres, et sans eux. */
  declare n: number;
  declare total: number;
  /** Compteur de la vue globale quand aucun filtre n'est posé. */
  declare compteurSansFiltre: string;
  declare _ouvert: boolean;
  /** Puce retirée : place qui reçoit le focus au prochain rendu. */
  private _focusPuce: number | null = null;

  constructor() {
    super();
    this.n = 0;
    this.total = 0;
    this.compteurSansFiltre = "";
    this._ouvert = false;
  }

  protected override willUpdate(changes: PropertyValues<this>): void {
    const avant = changes.get("vue") as Vue | undefined;
    if (avant && avant.type !== this.vue.type) this._ouvert = false;
  }

  protected override updated(): void {
    const feuille = this.querySelector<HTMLDialogElement>("dialog.feuille-filtres");
    if (feuille && !feuille.open) {
      ouvrirDialogue(feuille);
      // Le titre, et non le champ : le clavier du téléphone ne s'ouvre pas.
      feuille.querySelector<HTMLElement>("h2")?.focus();
    }
    if (this._focusPuce !== null) {
      const puces = this.querySelectorAll<HTMLElement>(".puce-active");
      (puces[Math.min(this._focusPuce, puces.length - 1)] ?? boutonFiltrer(this))?.focus();
      this._focusPuce = null;
    }
  }

  private _changer(vue: Vue): void {
    this.ctx.action({ type: "vue", vue });
  }

  private _retirer(f: FiltreActif, place: number): void {
    this._focusPuce = place;
    // Le mot seul ne fait pas quitter la vue enregistrée, comme la recherche de l'en-tête.
    if (f.critere === "mot") this.ctx.action({ type: "mot", recherche: "" });
    else this._changer(retirerFiltre(this.vue, f));
  }

  private _toutEffacer(): void {
    const action = actionEffacer(this.vue);
    if (action) this.ctx.action(action);
  }

  private _effacer(): void {
    this._toutEffacer();
    boutonFiltrer(this)?.focus();
  }

  private _fermer(): void {
    this._ouvert = false;
    void this.updateComplete.then(() => boutonFiltrer(this)?.focus());
  }

  /** Critères proposés ; au bureau, sans ce que la barre de la vue globale montre déjà. */
  private _criteres(actifs: readonly FiltreActif[]): Critere[] {
    const { etat, etroit, maintenant } = this.ctx;
    const { type } = this.vue;
    const t = textes.filtrer;
    const barre = type === "globale" && !etroit;
    const choix = (critere: FiltreActif["critere"], valeurs: readonly string[]): FiltreActif[] => [
      ...valeurs.map((valeur) => ({ critere, valeur })),
      // Archivé, mais encore choisi : il reste proposé pour être retiré.
      ...actifs.filter((a) => a.critere === critere && critere !== "etiquette" && !valeurs.includes(a.valeur)),
    ];
    const criteres: Critere[] = [];
    if (type !== "projet" && !barre) {
      criteres.push({ cle: "projet", titre: t.projet, choix: choix("projet", projetsActifs(etat).map((p) => p.id)) });
    }
    if (type !== "personne" && !barre) {
      criteres.push({
        cle: "personne",
        titre: t.personne,
        choix: [
          ...choix("groupe", groupesFiltres(etat).map((g) => g.id)),
          ...choix("membre", membresActifs(etat).map((m) => m.id)),
          { critere: "sansResponsable", valeur: "" },
        ],
      });
    }
    criteres.push(
      { cle: "priorite", titre: t.priorite, choix: choix("priorite", PRIORITES) },
      { cle: "echeance", titre: t.echeance, choix: choix("echeance", ECHEANCES) },
      { cle: "nature", titre: t.nature, choix: choix("nature", NATURES) },
      { cle: "etiquettes", titre: t.etiquettes, choix: choix("etiquette", etiquettesProposees(this.vue, etat, maintenant)) },
    );
    return criteres.filter((c) => c.choix.length);
  }

  /** Pastille d'un projet, avatar d'un membre ; rien sinon. */
  private _signe(f: FiltreActif) {
    const { etat } = this.ctx;
    const projet = f.critere === "projet" ? etat.projets.get(f.valeur) : undefined;
    if (projet) return html`<span class="pastille" style=${styleMap({ background: couleurSure(projet.couleur) })}></span>`;
    const membre = f.critere === "membre" ? etat.membres.get(f.valeur) : undefined;
    return membre ? html`<kf-avatar .membre=${membre} .taille=${24}></kf-avatar>` : nothing;
  }

  private _choixHtml(actifs: readonly FiltreActif[]) {
    return this._criteres(actifs).map(
      (c) => html`<div class="critere" role="group" aria-label=${c.titre} data-critere=${c.cle}>
        <span class="etiquette-filtre" aria-hidden="true">${c.titre}</span>
        <div class="groupe-puces">
          ${c.choix.map(
            (f) => html`<button
              type="button"
              class="puce"
              data-valeur=${f.valeur}
              aria-pressed=${estActif(actifs, f) ? "true" : "false"}
              @click=${() => this._changer(basculerFiltre(this.vue, f))}
            >
              ${this._signe(f)}${libelleFiltre(f, this.ctx.etat)}
            </button>`,
          )}
        </div>
      </div>`,
    );
  }

  private _nomVue(): string {
    const { vue, ctx } = this;
    if (estMesTaches(vue, ctx.acteur)) return textes.vues.mesTaches;
    if (vue.type === "projet") return ctx.etat.projets.get(vue.projets?.[0] ?? "")?.nom ?? textes.vues.projet;
    return textes.vues[vue.type];
  }

  private _feuille(actifs: readonly FiltreActif[]) {
    const t = textes.filtrer;
    return html`<dialog
      class="feuille-filtres"
      aria-labelledby="titre-filtrer"
      @cancel=${(e: Event) => {
        e.preventDefault();
        this._fermer();
      }}
      @click=${(e: MouseEvent) => clicHorsDialogue(e) && this._fermer()}
    >
      <div class="cadre-feuille-filtres">
        <div class="tete-filtres">
          <h2 id="titre-filtrer" tabindex="-1">${t.titre(this._nomVue())}</h2>
          <button type="button" class="lien-filtres" @click=${() => this._toutEffacer()}>
            ${t.toutEffacer}
          </button>
          <button type="button" class="fermer-invisible" aria-label=${t.fermer} @click=${() => this._fermer()}>
            ${t.fermer}
          </button>
        </div>
        <div class="corps-filtres">
          <label class="recherche">
            ${ICONE_LOUPE}
            <input
              type="search"
              placeholder=${t.mot}
              aria-label=${t.mot}
              .value=${this.vue.recherche}
              @input=${(e: Event) => this.ctx.action({ type: "mot", recherche: (e.target as HTMLInputElement).value })}
            />
          </label>
          ${this._choixHtml(actifs)}
        </div>
        <div class="pied-filtres">
          <span class="visuellement-cache" role="status">${actifs.length ? t.compteur(this.n, this.total) : ""}</span>
          <button type="button" class="bouton primaire voir-filtres" @click=${() => this._fermer()}>${t.voir(this.n)}</button>
        </div>
      </div>
    </dialog>`;
  }

  override render() {
    const { ctx } = this;
    if (!ctx.filtrable) return nothing;
    const t = textes.filtrer;
    const actifs = filtresActifs(this.vue);
    const nombre = actifs.length;
    const panneau = this._ouvert && !ctx.etroit;
    return html`<button
        type="button"
        class="bouton-filtrer ${nombre ? "actif" : ""}"
        data-filtrer
        aria-label=${t.boutonLu(nombre)}
        aria-expanded=${this._ouvert ? "true" : "false"}
        aria-haspopup=${ifDefined(ctx.etroit ? "dialog" : undefined)}
        aria-controls=${ifDefined(panneau ? "panneau-filtres" : undefined)}
        @click=${() => (this._ouvert = !this._ouvert)}
      >
        ${ICONE_FILTRER}${t.bouton(nombre)}${ctx.etroit ? nothing : ICONE_CHEVRON}
      </button>
      <span class="compteur" role="status">${nombre ? t.compteur(this.n, this.total) : this.compteurSansFiltre}</span>
      ${panneau ? html`<div class="panneau-filtres" id="panneau-filtres">${this._choixHtml(actifs)}</div>` : nothing}
      ${this._ouvert && ctx.etroit ? this._feuille(actifs) : nothing}
      ${nombre
        ? html`<div class="puces-actives" role="group" aria-label=${t.actifs}>
            ${actifs.map((f, i) => {
              const nom = libelleFiltre(f, ctx.etat);
              return html`<button
                type="button"
                class="puce puce-active"
                aria-label=${t.retirer(nom)}
                @click=${() => this._retirer(f, i)}
              >
                <span class="nom-puce">${nom}</span>${ICONE_RETIRER}
              </button>`;
            })}
            <button type="button" class="lien-filtres tout-effacer" @click=${() => this._effacer()}>${t.toutEffacer}</button>
          </div>`
        : nothing}
      ${nombre && !this.n && !ctx.etroit ? html`<p class="vide-filtres">${t.vide}</p>` : nothing}`;
  }
}

definir("kf-filtres", KfFiltres);
