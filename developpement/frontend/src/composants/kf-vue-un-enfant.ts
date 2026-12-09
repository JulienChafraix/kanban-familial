import { html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";
import type { Statut, Ticket } from "../api/types.ts";
import { STATUTS } from "../api/types.ts";
import { definir } from "../definir.ts";
import { repereNature } from "../etat/etoile.ts";
import { compteVisible, disponibleAffiche } from "../etat/etoiles.ts";
import { ticketsAPrendre, ticketsDuCouloir } from "../etat/mode-enfants.ts";
import { typePicto } from "../etat/picto.ts";
import { attendPour, enAttente } from "../etat/verification.ts";
import { badgeEnCours } from "../etat/vues.ts";
import { textes } from "../textes.ts";
import { couleurSure } from "../theme.ts";
import { pastilleAttente } from "./attente-verification.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import { etoile, etoileAttente } from "./icones-enfants.ts";
import type { Felicitation } from "./kf-felicitation.ts";
import "./kf-avatar.ts";
import "./kf-carte-enfant.ts";
import "./kf-felicitation.ts";
import "./kf-icone.ts";

/** Ordre des lignes de « Mes tâches » : en cours, puis à faire, puis en pause (E3). */
export const ORDRE_LIGNES: readonly Statut[] = ["en_cours", "a_faire", "en_attente"];

/** Lignes de « Mes tâches » de l'enfant, dans l'ordre de la maquette, colonnes affichées seulement. */
export function lignesUnEnfant(tickets: readonly Ticket[], membreId: string, statuts: readonly Statut[]): Ticket[] {
  const siens = ticketsDuCouloir(tickets, membreId);
  return ORDRE_LIGNES.filter((s) => statuts.includes(s)).flatMap((s) => siens.filter((t) => t.statut === s));
}

/**
 * Disposition « un enfant à la fois » (lot P3-c, analyse 3.7 ; maquette
 * Tablette), pour la carte murale quand un enfant agit : son en-tête, « Mes
 * tâches » en lignes (en cours, à faire, en pause) avec une jauge et la
 * ligne « Fini », et « Qui veut s'en occuper ? » à droite avec un seul
 * « C'est moi ! », celui de l'enfant. Sous 700 px, les deux blocs s'empilent.
 *
 * Mêmes droits et mêmes actions que le tableau des enfants (P3-b) : le
 * composant remonte des actions par le contexte, rien d'autre.
 */
export class KfVueUnEnfant extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    tickets: { attribute: false },
    membreId: { attribute: false },
    felicitations: { attribute: false },
    statuts: { attribute: false },
    aide: { type: Boolean },
  };

  declare ctx: Contexte;
  /** Tickets affichables (faits trop anciens exclus, projets de la carte). */
  declare tickets: Ticket[];
  /** L'enfant qui agit (enfant choisi sur la tablette, ou enfant lié). */
  declare membreId: string;
  declare felicitations: ReadonlyMap<string, Felicitation>;
  /** Colonnes affichées (configuration de la carte). */
  declare statuts: readonly Statut[];
  /** Phrase d'aide en pied (tablette, taille confortable). */
  declare aide: boolean;

  constructor() {
    super();
    this.tickets = [];
    this.felicitations = new Map();
    this.statuts = STATUTS;
    this.aide = false;
  }

  private _tete() {
    const { ctx } = this;
    const m = ctx.etat.membres.get(this.membreId);
    if (!m) return nothing;
    const compte = compteVisible(ctx.acteur, ctx.etat, m.id);
    return html`<div class="tete-un-enfant">
      <kf-avatar .membre=${m} .taille=${72}></kf-avatar>
      <h2 class="prenom-un-enfant">${m.prenom}</h2>
      ${compte
        ? html`<button
            type="button"
            class="pastille-etoiles"
            data-membre=${m.id}
            aria-label=${textes.enfants.etoiles.pastille(disponibleAffiche(compte))}
            @click=${() => ctx.action({ type: "mes-etoiles", membreId: m.id })}
          >
            ${etoile(28)}${disponibleAffiche(compte)}
          </button>`
        : nothing}
      ${compte ? pastilleAttente(enAttente(ctx.etat.tickets.values(), m.id), 22) : nothing}
      <kf-felicitation .felicitation=${this.felicitations.get(m.id) ?? null}></kf-felicitation>
    </div>`;
  }

  private _jauge() {
    const { ctx } = this;
    const badge = badgeEnCours(ctx.etat, this.membreId);
    if (!badge) return nothing;
    const couleur = couleurSure(ctx.etat.membres.get(this.membreId)?.couleur);
    const j = textes.enfants;
    return html`<span class="jauge ${badge.atteint ? "pleine" : ""}" role="img" aria-label=${j.jauge(badge.n, badge.limite)}>
      ${Array.from(
        { length: badge.limite },
        (_, i) =>
          html`<span
            class="case-jauge"
            style=${styleMap({ borderColor: couleur, background: i < badge.n ? couleur : "var(--kf-surface)" })}
          ></span>`,
      )}<span class="jauge-texte">${j.jaugeCourte(badge.n, badge.limite)}</span>
    </span>`;
  }

  /** Picto d'une tâche finie (44 px), avec son étoile. */
  private _fini(t: Ticket) {
    const projet = this.ctx.etat.projets.get(t.projet);
    const type = typePicto(t.picto);
    const contenu =
      type === "emoji"
        ? t.picto
        : type === "mdi" && t.picto
          ? html`<kf-icone .icone=${t.picto} .repli=${"•"}></kf-icone>`
          : projet
            ? html`<kf-icone .icone=${projet.icone} .repli=${"•"}></kf-icone>`
            : "•";
    const etoileFinie = repereNature(t, this.ctx.etat) === "etoile";
    // P3-g : l'étoile attend la vérification d'un parent.
    const attente = attendPour(t, this.membreId);
    return html`<span class="fini-un-enfant" data-ticket=${t.id}>
      <span class="picto-fini" role="img" title=${t.titre} aria-label=${`${textes.unEnfant.fini} ${t.titre}`}
        >${contenu}</span
      >${attente
        ? html`<span class="coin-etoile attente" role="img" aria-label=${textes.enfants.verification.etoileAttente}
            >${etoileAttente(16)}</span
          >`
        : etoileFinie
          ? html`<span class="coin-etoile" role="img" aria-label=${textes.enfants.reperes.etoile}>${etoile(16)}</span>`
          : nothing}
    </span>`;
  }

  private _mesTaches() {
    const { ctx } = this;
    const u = textes.unEnfant;
    const lignes = lignesUnEnfant(this.tickets, this.membreId, this.statuts);
    const siens = ticketsDuCouloir(this.tickets, this.membreId);
    const finis = this.statuts.includes("fait") ? siens.filter((t) => t.statut === "fait") : [];
    const idees = this.statuts.includes("idee") ? siens.filter((t) => t.statut === "idee").length : 0;
    const couleur = couleurSure(ctx.etat.membres.get(this.membreId)?.couleur);
    return html`<section
      class="mes-taches-un-enfant"
      aria-labelledby="kf-titre-mes-taches-un-enfant"
      style=${styleMap({ background: `color-mix(in srgb, ${couleur} 10%, var(--kf-surface))` })}
    >
      <div class="tete-mes-taches">
        <h3 id="kf-titre-mes-taches-un-enfant">${u.mesTaches}</h3>
        ${this._jauge()}
      </div>
      ${lignes.length === 0
        ? html`<span class="rien-a-faire-un-enfant">${u.vide}</span>`
        : html`<div class="lignes-un-enfant">
            ${repeat(
              lignes,
              (t) => t.id,
              (t) =>
                html`<kf-carte-enfant .ctx=${ctx} .ticket=${t} .membreCouloir=${this.membreId} .ligne=${true}></kf-carte-enfant>`,
            )}
          </div>`}
      ${finis.length || idees
        ? html`<div class="pied-mes-taches">
            ${finis.length
              ? html`<span class="titre-fini">${u.fini}</span>${repeat(
                    finis,
                    (t) => t.id,
                    (t) => this._fini(t),
                  )}`
              : nothing}
            <span class="espace"></span>
            ${idees ? html`<span class="idees-attente">${u.ideesAttendent(idees)}</span>` : nothing}
          </div>`
        : nothing}
    </section>`;
  }

  private _aPrendre() {
    const { ctx } = this;
    const p = textes.enfants.prendre;
    const liste = ticketsAPrendre(ctx.etat, this.tickets).filter((t) => this.statuts.includes(t.statut));
    return html`<section class="a-prendre-enfants a-prendre-un-enfant" aria-labelledby="kf-titre-a-prendre-un-enfant">
      <h3 id="kf-titre-a-prendre-un-enfant">${p.titre}</h3>
      ${liste.length === 0
        ? html`<span class="tout-est-pris">${p.vide}</span>`
        : html`<div class="liste-a-prendre-un-enfant">
            ${repeat(
              liste,
              (t) => t.id,
              (t) =>
                html`<kf-carte-enfant
                  .ctx=${ctx}
                  .ticket=${t}
                  .prendre=${true}
                  .preneurUnique=${this.membreId}
                ></kf-carte-enfant>`,
            )}
          </div>`}
    </section>`;
  }

  override render() {
    if (!this.ctx.etat.membres.get(this.membreId)) return nothing;
    return html`<div class="un-enfant">
      ${this._tete()}
      <div class="blocs-un-enfant ${this.ctx.etroit ? "empile" : ""}">${this._mesTaches()}${this._aPrendre()}</div>
      ${this.aide ? html`<p class="aide-un-enfant">${textes.unEnfant.aide}</p>` : nothing}
    </div>`;
  }
}

definir("kf-vue-un-enfant", KfVueUnEnfant);
