import type { PropertyValues } from "lit";
import { html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";
import type { Membre, Statut, Ticket } from "../api/types.ts";
import { STATUTS } from "../api/types.ts";
import { definir } from "../definir.ts";
import { compteVisible, disponibleAffiche } from "../etat/etoiles.ts";
import { couloirsDansLOrdre, enPauseRepliee, ticketsAPrendre, ticketsDuCouloir } from "../etat/mode-enfants.ts";
import { enAttente } from "../etat/verification.ts";
import { badgeEnCours, parStatut } from "../etat/vues.ts";
import { textes } from "../textes.ts";
import { COULEURS_COLONNES, couleurSure } from "../theme.ts";
import { pastilleAttente } from "./attente-verification.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import { etoile, iconeColonne } from "./icones-enfants.ts";
import type { Felicitation } from "./kf-felicitation.ts";
import "./kf-avatar.ts";
import "./kf-carte-enfant.ts";
import "./kf-felicitation.ts";
import "./kf-qui-es-tu.ts";
import "./kf-tirelire.ts";

/** Largeur de la colonne « En pause » repliée (une bande : icône et nombre). */
export const LARGEUR_PAUSE_REPLIEE = 56;

/**
 * Tableau des enfants (P3-b, analyse 3.9.2 ; maquette VueEnfants) : un
 * couloir par enfant, de gros boutons au lieu du glisser, « Qui veut s'en
 * occuper ? » en tête, la tirelire de l'enfant choisi. Conçu pour être repris
 * par la carte murale (P3-c).
 */
export class KfVueEnfants extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    tickets: { attribute: false },
    enfants: { attribute: false },
    choisi: { attribute: false },
    ecranPartage: { type: Boolean },
    felicitations: { attribute: false },
    statuts: { attribute: false },
    minutesRetour: { type: Number },
    _pauseDepliee: { state: true },
    _couloirEtroit: { state: true },
  };

  declare ctx: Contexte;
  /** Tickets affichables (faits trop anciens exclus). */
  declare tickets: Ticket[];
  /** Enfants des couloirs. */
  declare enfants: Membre[];
  /** Enfant choisi sur la tablette, ou l'enfant lié ; null pour un parent. */
  declare choisi: string | null;
  /** Écran partagé : sélecteur compact au-dessus. */
  declare ecranPartage: boolean;
  declare felicitations: ReadonlyMap<string, Felicitation>;
  /** P3-c : colonnes affichées (carte murale), dans l'ordre du Kanban. */
  declare statuts: readonly Statut[];
  /** P3-c : délai du retour à « personne » (aide du sélecteur compact), en minutes. */
  declare minutesRetour: number;
  declare _pauseDepliee: boolean;
  /** Téléphone d'un parent : couloir affiché. */
  declare _couloirEtroit: string | null;

  constructor() {
    super();
    this.tickets = [];
    this.enfants = [];
    this.choisi = null;
    this.ecranPartage = false;
    this.felicitations = new Map();
    this.statuts = STATUTS;
    this.minutesRetour = 2;
    this._pauseDepliee = false;
    this._couloirEtroit = null;
  }

  /** « En pause » dépliée à la main se replie quand l'enfant change (relecture P3-b, mineur 6). */
  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has("choisi") && changed.get("choisi") !== undefined) this._pauseDepliee = false;
  }

  private _haut() {
    const { ctx } = this;
    const choisi = this.choisi ? (ctx.etat.membres.get(this.choisi) ?? null) : null;
    const selecteur = this.ecranPartage
      ? html`<kf-qui-es-tu
          .etat=${ctx.etat}
          .compact=${true}
          .etroit=${ctx.etroit}
          .choisi=${this.choisi}
          .minutesRetour=${this.minutesRetour}
          .surChoisir=${(id: string) => ctx.action({ type: "choisir-enfant", membreId: id })}
        ></kf-qui-es-tu>`
      : nothing;
    const tirelire =
      choisi && ctx.etat.reglages.etoiles_actives !== false
        ? html`<kf-tirelire .ctx=${ctx} .membre=${choisi}></kf-tirelire>`
        : nothing;
    if (selecteur === nothing && tirelire === nothing) return nothing;
    return html`<div class="haut-enfants">${selecteur}${tirelire}</div>`;
  }

  private _aPrendre() {
    const p = textes.enfants.prendre;
    const liste = ticketsAPrendre(this.ctx.etat, this.tickets).filter((t) => this.statuts.includes(t.statut));
    return html`<section class="a-prendre-enfants" aria-labelledby="kf-titre-a-prendre-enfants">
      <div class="tete-a-prendre">
        <h2 id="kf-titre-a-prendre-enfants">${p.titre}</h2>
        <span class="aide-a-prendre">${p.aide}</span>
      </div>
      ${liste.length === 0
        ? html`<span class="tout-est-pris">${p.vide}</span>`
        : html`<div class="grille-a-prendre">
            ${repeat(
              liste,
              (t) => t.id,
              (t) => html`<kf-carte-enfant .ctx=${this.ctx} .ticket=${t} .prendre=${true}></kf-carte-enfant>`,
            )}
          </div>`}
    </section>`;
  }

  private _teteCouloir(m: Membre) {
    const { ctx } = this;
    const couleur = couleurSure(m.couleur);
    const badge = badgeEnCours(ctx.etat, m.id);
    const compte = compteVisible(ctx.acteur, ctx.etat, m.id);
    const j = textes.enfants;
    return html`<div class="tete-couloir-enfant" role="rowheader">
      <span class="qui-couloir">
        <kf-avatar .membre=${m} .taille=${ctx.etroit ? 56 : 76}></kf-avatar>
        <span class="prenom-couloir">${m.prenom}</span>
      </span>
      ${badge
        ? html`<span class="jauge ${badge.atteint ? "pleine" : ""}" role="img" aria-label=${j.jauge(badge.n, badge.limite)}>
            ${Array.from(
              { length: badge.limite },
              (_, i) =>
                html`<span
                  class="case-jauge"
                  style=${styleMap({ borderColor: couleur, background: i < badge.n ? couleur : "var(--kf-surface)" })}
                ></span>`,
            )}<span class="jauge-texte">${j.jaugeCourte(badge.n, badge.limite)}</span>
          </span>`
        : nothing}
      ${compte
        ? html`<button
            type="button"
            class="pastille-etoiles"
            data-membre=${m.id}
            aria-label=${j.etoiles.pastille(disponibleAffiche(compte))}
            @click=${() => ctx.action({ type: "mes-etoiles", membreId: m.id })}
          >
            ${etoile(26)}${disponibleAffiche(compte)}
          </button>`
        : nothing}
      ${compte ? pastilleAttente(enAttente(ctx.etat.tickets.values(), m.id), 20) : nothing}
      <kf-felicitation .felicitation=${this.felicitations.get(m.id) ?? null}></kf-felicitation>
    </div>`;
  }

  private _cellule(m: Membre, statut: Statut, tickets: Ticket[], repliee: boolean, tableau = true) {
    if (repliee) return html`<div class="cellule-enfant repliee" role="cell"></div>`;
    return html`<div class="cellule-enfant" role=${tableau ? "cell" : nothing} data-statut=${statut}>
      ${repeat(
        tickets,
        (t) => t.id,
        (t) => html`<kf-carte-enfant .ctx=${this.ctx} .ticket=${t} .membreCouloir=${m.id}></kf-carte-enfant>`,
      )}
    </div>`;
  }

  private _enteteColonne(statut: Statut, n: number, repliee: boolean, repliable = false) {
    const libelle = textes.enfants.colonnes[statut];
    const pastille = html`<span class="icone-colonne" style=${styleMap({ background: COULEURS_COLONNES[statut] })}
      >${iconeColonne(statut)}</span
    >`;
    if (repliee) {
      return html`<span role="columnheader" class="colonne-enfant repliee">
        <button
          type="button"
          class="deplier-pause"
          aria-expanded="false"
          aria-label=${textes.enfants.deplierPause(n)}
          title=${libelle}
          @click=${() => (this._pauseDepliee = true)}
        >
          ${pastille}<span class="nombre">${n}</span>
        </button>
      </span>`;
    }
    if (repliable) {
      // Dépliée à la main et sans tâche : on peut la replier (relecture P3-b, mineur 6).
      return html`<span role="columnheader" class="colonne-enfant" data-statut=${statut}>
        <button
          type="button"
          class="replier-pause"
          aria-expanded="true"
          aria-label=${textes.enfants.replierPause}
          title=${textes.enfants.replierPause}
          @click=${() => (this._pauseDepliee = false)}
        >
          ${pastille}${libelle}
        </button>
      </span>`;
    }
    return html`<span role="columnheader" class="colonne-enfant" data-statut=${statut}>${pastille}${libelle}</span>`;
  }

  private _grille() {
    // P3-d (CA28) : le couloir de l'enfant choisi passe en premier.
    const couloirs = couloirsDansLOrdre(this.enfants, this.choisi).map((m) => ({
      m,
      tickets: ticketsDuCouloir(this.tickets, m.id),
    }));
    const affiches = couloirs.flatMap((c) => c.tickets);
    const vide = enPauseRepliee(affiches);
    const repliee = vide && !this._pauseDepliee;
    const enPause = affiches.filter((t) => t.statut === "en_attente").length;
    const colonnes = this.statuts.map((s) =>
      s === "en_attente" && repliee ? `${LARGEUR_PAUSE_REPLIEE}px` : "minmax(0, 1fr)",
    ).join(" ");
    const gabarit = { gridTemplateColumns: `170px ${colonnes}` };
    return html`<div class="defile-horizontal" data-defile>
      <div class="tableau-enfants" role="table" aria-label=${textes.enfants.titre}>
        <div class="ligne-colonnes-enfants" role="row" style=${styleMap(gabarit)}>
          <span role="columnheader"></span>
          ${this.statuts.map((s) =>
            this._enteteColonne(
              s,
              s === "en_attente" ? enPause : 0,
              s === "en_attente" && repliee,
              s === "en_attente" && vide && this._pauseDepliee,
            ),
          )}
        </div>
        ${repeat(
          couloirs,
          (c) => c.m.id,
          ({ m, tickets }) => {
            const parColonne = parStatut(tickets);
            const couleur = couleurSure(m.couleur);
            const choisi = m.id === this.choisi;
            return html`<div
              class="couloir-enfant ${choisi ? "choisi" : ""}"
              role="row"
              aria-label=${m.prenom}
              data-membre=${m.id}
              style=${styleMap({
                ...gabarit,
                background: `color-mix(in srgb, ${couleur} 10%, var(--kf-surface))`,
                borderColor: choisi ? couleur : "transparent",
              })}
            >
              ${this._teteCouloir(m)}
              ${this.statuts.map((s) => this._cellule(m, s, parColonne[s], s === "en_attente" && repliee))}
            </div>`;
          },
        )}
      </div>
    </div>`;
  }

  /** Téléphone : un couloir à la fois, colonnes empilées. */
  private _etroit() {
    const { ctx } = this;
    const parent = ctx.acteur.profil === "parent";
    const id =
      (parent ? this._couloirEtroit : this.choisi) ??
      this.enfants.find((m) => m.id === this.choisi)?.id ??
      this.enfants[0]?.id ??
      null;
    const m = this.enfants.find((e) => e.id === id) ?? this.enfants[0];
    const rangee =
      parent && this.enfants.length > 1
        ? html`<div class="rangee-qui" role="radiogroup" aria-label=${textes.enfants.titre}>
            ${this.enfants.map(
              (e) => html`<button
                type="button"
                role="radio"
                class="enfant-compact"
                data-membre=${e.id}
                aria-checked=${e.id === m?.id ? "true" : "false"}
                @click=${() => (this._couloirEtroit = e.id)}
              >
                <kf-avatar .membre=${e} .taille=${56}></kf-avatar>
                <span class="prenom">${e.prenom}</span>
              </button>`,
            )}
          </div>`
        : nothing;
    if (!m) return html`${this._haut()}${this._aPrendre()}`;
    const tickets = ticketsDuCouloir(this.tickets, m.id);
    const parColonne = parStatut(tickets);
    const couleur = couleurSure(m.couleur);
    return html`${this._haut()}${rangee}${this._aPrendre()}
      <section
        class="couloir-enfant etroit choisi"
        aria-label=${m.prenom}
        data-membre=${m.id}
        style=${styleMap({ background: `color-mix(in srgb, ${couleur} 10%, var(--kf-surface))`, borderColor: couleur })}
      >
        ${this._teteCouloir(m)}
        ${this.statuts.filter((s) => s !== "en_attente" || parColonne[s].length > 0).map(
          (s) => html`<div class="colonne-etroite" data-statut=${s}>
            <h3 class="colonne-enfant">
              <span class="icone-colonne" style=${styleMap({ background: COULEURS_COLONNES[s] })}>${iconeColonne(s)}</span
              >${textes.enfants.colonnes[s]}<span class="nombre">${parColonne[s].length}</span>
            </h3>
            ${this._cellule(m, s, parColonne[s], false, false)}
          </div>`,
        )}
      </section>`;
  }

  override render() {
    if (this.ctx.etroit) return this._etroit();
    return html`${this._haut()}${this._aPrendre()}${this._grille()}`;
  }
}

definir("kf-vue-enfants", KfVueEnfants);
