import type { PropertyValues } from "lit";
import { html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";
import type { Membre, Ticket } from "../api/types.ts";
import { definir } from "../definir.ts";
import { typePicto } from "../etat/picto.ts";
import { aVerifier, enfantsEnAttente, gagnantsImmediats, quandFini } from "../etat/verification.ts";
import { textes } from "../textes.ts";
import { couleurSure } from "../theme.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import { etoile, etoileAttente } from "./icones-enfants.ts";
import "./kf-avatar.ts";
import "./kf-icone.ts";
import { classeRepliable, contenuRepliable, teteRepliable } from "./repliable.ts";

/** Longueur maximale du mot d'un « Pas encore » (contrat du serveur). */
export const MOT_MAX = 200;

/** Prénoms des enfants dont l'étoile attend, sur un ensemble de tickets (sans doublon). */
export function prenomsEnAttente(tickets: readonly Ticket[], ctx: Contexte): string[] {
  const vus = new Set<string>();
  const prenoms: string[] = [];
  for (const t of tickets) {
    for (const m of enfantsEnAttente(t, ctx.etat)) {
      if (vus.has(m.id)) continue;
      vus.add(m.id);
      prenoms.push(m.prenom);
    }
  }
  return prenoms;
}

/**
 * Un coup de main à vérifier (P3-g, maquette ValidationMobile) : l'avatar de
 * l'enfant, « Prénom · il y a 5 min », le titre et l'étoile grise, le projet ;
 * « Valider » et « Pas encore ». « Pas encore » déplie le mot facultatif
 * (200 caractères), son aide, « Retour » et « Renvoyer à faire ».
 */
export class KfLigneAVerifier extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    ticket: { attribute: false },
    ouvert: { type: Boolean },
    _refus: { state: true },
    _mot: { state: true },
  };

  declare ctx: Contexte;
  declare ticket: Ticket;
  /** Formulaire « Pas encore » ouvert d'emblée (lien /a-verifier/<id> d'une notification). */
  declare ouvert: boolean;
  declare _refus: boolean;
  declare _mot: string;
  private _focaliser = false;

  constructor() {
    super();
    this.ouvert = false;
    this._refus = false;
    this._mot = "";
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has("ouvert") && this.ouvert && !this._refus) {
      this._refus = true;
      this._focaliser = true;
    }
  }

  protected override updated(): void {
    if (!this._focaliser) return;
    this._focaliser = false;
    const champ = this.querySelector<HTMLTextAreaElement>("textarea");
    champ?.focus();
    champ?.scrollIntoView?.({ block: "center" });
  }

  private _desactive(): boolean {
    const { actif, enEnvoi, acteur } = this.ctx;
    return !actif || enEnvoi.has(this.ticket.id) || acteur.profil !== "parent";
  }

  private _valider(): void {
    this.ctx.action({ type: "verifier", ticketId: this.ticket.id, decision: "valider" });
  }

  private _ouvrirRefus(): void {
    this._refus = true;
    this._focaliser = true;
  }

  private _annulerRefus(): void {
    this._refus = false;
    this._mot = "";
    void this.updateComplete.then(() => this.querySelector<HTMLButtonElement>("button.pas-encore")?.focus());
  }

  private _renvoyer(e: Event): void {
    e.preventDefault();
    if (this._desactive()) return;
    const mot = this._mot.trim().slice(0, MOT_MAX);
    this.ctx.action({
      type: "verifier",
      ticketId: this.ticket.id,
      decision: "pas_encore",
      ...(mot ? { mot } : {}),
    });
  }

  private _picto() {
    const t = this.ticket;
    const type = typePicto(t.picto);
    if (type === "emoji") return html`<span class="picto" aria-hidden="true">${t.picto}</span>`;
    if (type === "mdi" && t.picto) {
      return html`<kf-icone class="picto" .icone=${t.picto} .repli=${t.picto.slice(4)}></kf-icone>`;
    }
    return nothing;
  }

  private _formulaire(prenoms: string[], mixtes: Membre[]) {
    const v = textes.verification;
    const desactive = this._desactive();
    const id = `kf-mot-${this.ticket.id}`;
    return html`<form class="refus-verifier" @submit=${this._renvoyer}>
      <label class="libelle-mot" for=${id}>${v.motPour(prenoms)}</label>
      <textarea
        id=${id}
        class="champ mot-verifier"
        rows="2"
        maxlength=${MOT_MAX}
        placeholder=${v.motExemple}
        .value=${this._mot}
        @input=${(e: Event) => (this._mot = (e.target as HTMLTextAreaElement).value)}
      ></textarea>
      <p class="aide aide-refus">${v.aideRefus}</p>
      ${mixtes.length
        ? html`<p class="aide aide-mixte">${v.aideMixte(mixtes.map((m) => m.prenom))}</p>`
        : nothing}
      <div class="actions-refus">
        <button type="button" class="bouton retour-refus" @click=${() => this._annulerRefus()}>
          ${v.retourFormulaire}
        </button>
        <button type="submit" class="bouton primaire renvoyer" ?disabled=${desactive}>
          ${this.ctx.enEnvoi.has(this.ticket.id) ? v.envoi : v.renvoyer}
        </button>
      </div>
    </form>`;
  }

  override render() {
    const { etat, maintenant } = this.ctx;
    const t = this.ticket;
    const v = textes.verification;
    const enfants = enfantsEnAttente(t, etat);
    const prenoms = enfants.map((m) => m.prenom);
    const depuis = t.verification?.etat === "a_verifier" ? t.verification.depuis : "";
    const projet = etat.projets.get(t.projet);
    const desactive = this._desactive();
    return html`<article class="ligne-verifier ${this._refus ? "refus" : ""}" data-ticket=${t.id}>
      <div class="haut-verifier">
        <span class="avatars-verifier">
          ${enfants.length
            ? enfants.map((m) => html`<kf-avatar .membre=${m} .taille=${40}></kf-avatar>`)
            : html`<kf-avatar .membre=${null} .taille=${40} .texte=${"?"} .pointille=${true}></kf-avatar>`}
        </span>
        <span class="corps-verifier">
          <span class="qui-verifier">${v.qui(prenoms, quandFini(depuis, maintenant))}</span>
          <button
            type="button"
            class="titre-verifier"
            @click=${() => this.ctx.action({ type: "apercu", ticketId: t.id })}
          >
            ${this._picto()}<span class="titre">${t.titre}</span
            ><span class="etoile-verifier" role="img" aria-label=${v.marque} title=${v.marque}>${etoileAttente(18)}</span>
          </button>
          <span class="projet-verifier">
            <span class="pastille" style=${styleMap({ background: couleurSure(projet?.couleur) })}></span>
            ${projet?.nom ?? textes.carte.projetInconnu}
          </span>
        </span>
      </div>
      ${this._refus
        ? this._formulaire(prenoms, gagnantsImmediats(t, etat))
        : html`<div class="actions-verifier">
            <button type="button" class="bouton valider-verif" ?disabled=${desactive} @click=${() => this._valider()}>
              ${etoile(18)}${v.valider}
            </button>
            <button type="button" class="bouton pas-encore" ?disabled=${desactive} @click=${() => this._ouvrirRefus()}>
              ${v.pasEncore}
            </button>
          </div>`}
    </article>`;
  }
}

definir("kf-ligne-a-verifier", KfLigneAVerifier);

/**
 * Écran « À vérifier » des parents (P3-g ; bouton « À vérifier (N) » de
 * l'en-tête, route /kanban-familial/a-verifier) : les coups de main finis
 * par un enfant soumis, du plus récent au plus ancien, l'état vide et la
 * note de la maquette.
 */
export class KfCoupsAVerifier extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    ouvert: { attribute: false },
  };

  declare ctx: Contexte;
  /** Ticket dont le formulaire « Pas encore » s'ouvre d'emblée (null : aucun). */
  declare ouvert: string | null;
  surRetour: () => void = () => undefined;

  constructor() {
    super();
    this.ouvert = null;
  }

  override render() {
    const v = textes.verification;
    const liste = aVerifier(this.ctx.etat.tickets.values());
    const prenoms = prenomsEnAttente(liste, this.ctx);
    return html`<section class="coups-a-verifier" aria-labelledby="kf-titre-a-verifier">
      <div class="tete-idee tete-verifier">
        <button type="button" class="bouton" @click=${() => this.surRetour()}>← ${v.retour}</button>
        <h1 id="kf-titre-a-verifier">${v.titre}</h1>
        <span class="nombre nombre-verifier" aria-label=${v.nombre(liste.length)}>${liste.length}</span>
      </div>
      ${liste.length
        ? html`<p class="intro-verifier">${v.intro(prenoms)}</p>
            <div class="liste-a-verifier">
              ${repeat(
                liste,
                (t) => t.id,
                (t) =>
                  html`<kf-ligne-a-verifier .ctx=${this.ctx} .ticket=${t} .ouvert=${t.id === this.ouvert}></kf-ligne-a-verifier>`,
              )}
            </div>`
        : html`<p class="vide-verifier" role="status">${v.vide}</p>`}
      <p class="note-verifier">${v.note}</p>
    </section>`;
  }
}

definir("kf-coups-a-verifier", KfCoupsAVerifier);

/**
 * Bloc « À vérifier » de « Mes tâches » (vue Personne, téléphone) : les
 * mêmes lignes que l'écran, affiché seulement quand quelque chose attend.
 */
export class KfAVerifier extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
  };

  declare ctx: Contexte;

  override render() {
    const v = textes.verification;
    const liste = aVerifier(this.ctx.etat.tickets.values());
    if (!liste.length) return nothing;
    const prenoms = prenomsEnAttente(liste, this.ctx);
    const p = this.ctx.panneaux;
    const id = "a-verifier";
    const titreId = "kf-titre-bloc-a-verifier";
    const nombre = html`<span class="nombre">${liste.length}</span>`;
    return html`<section class="bloc a-verifier${classeRepliable(p, id)}" aria-labelledby=${titreId}>
      ${teteRepliable(p, { id, classe: "tete-colonne", titreId, titre: v.titre, nombre, resume: prenoms.join(", ") })}
      ${contenuRepliable(
        p,
        id,
        html`<p class="intro-verifier">${v.intro(prenoms)}</p>
          ${repeat(
            liste,
            (t) => t.id,
            (t) => html`<kf-ligne-a-verifier .ctx=${this.ctx} .ticket=${t}></kf-ligne-a-verifier>`,
          )}`,
      )}
    </section>`;
  }
}

definir("kf-a-verifier", KfAVerifier);
