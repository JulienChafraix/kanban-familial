import { html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import type { Membre, Nature, Ticket } from "../api/types.ts";
import { definir } from "../definir.ts";
import { peutValider } from "../etat/droits.ts";
import { typePicto } from "../etat/picto.ts";
import type { EtatTableau } from "../etat/tableau.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import { etoile, iconeCadeau, iconeEpingle } from "./icones-enfants.ts";
import "./kf-avatar.ts";
import "./kf-confirmation-inline.ts";
import "./kf-icone.ts";

/**
 * P3-h : bouton « Envies » (écran des envies d'un parent), en tête de « À
 * valider » et de « Idées à valider » : pour un parent, étoiles actives,
 * serveur qui envoie les envies proposées.
 */
export function boutonEnvies(ctx: Contexte) {
  const { etat, acteur } = ctx;
  if (acteur.profil !== "parent" || !etat.enviesProposees || etat.reglages.etoiles_actives === false) return nothing;
  return html`<button
    type="button"
    class="bouton petit bouton-envies-parents"
    @click=${() => ctx.action({ type: "envies-parents" })}
  >
    ${iconeCadeau(18)}${textes.enviesParents.bouton}
  </button>`;
}

/** Idées et envies en attente, la plus ancienne d'abord. */
export function ideesAValider(tickets: Iterable<Ticket>): Ticket[] {
  return [...tickets]
    .filter((t) => t.statut === "idee" && !t.archive_le)
    .sort((a, b) => (a.cree_le < b.cree_le ? -1 : a.cree_le > b.cree_le ? 1 : a.id < b.id ? -1 : 1));
}

/** Auteur affiché : l'enfant d'une envie, sinon celui qui a créé l'idée. */
function auteur(t: Ticket, etat: EtatTableau): Membre | undefined {
  const id = t.envie?.membre ?? t.cree_par;
  return id ? etat.membres.get(id) : undefined;
}

/** P3-m : prénoms des auteurs, sans doublon (résumé d'un bloc réduit). */
export function prenomsDesAuteurs(tickets: readonly Ticket[], etat: EtatTableau): string {
  const auteurs = new Set(tickets.map((t) => auteur(t, etat)));
  return [...auteurs].flatMap((m) => (m ? [m.prenom] : [])).join(", ");
}

/**
 * Une idée ou une envie à valider (P3-b, analyse 3.9.7 ; maquette Mobile) :
 * auteur, picto en grand, titre, projet. Idée : « Valider » avec le choix
 * étoile ou épingle (prérempli par la nature du projet), « Écarter »
 * (confirmé), « Ouvrir ». Envie : « Oui » et « Pas maintenant », avec ce
 * qu'il advient des étoiles ; « Pas maintenant » se confirme dans la ligne
 * (relecture P3-b, mineur 2).
 */
export class KfLigneAValider extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    ticket: { attribute: false },
    _nature: { state: true },
    _confirmerEcart: { state: true },
  };

  declare ctx: Contexte;
  declare ticket: Ticket;
  /** Nature choisie (null : celle du projet). */
  declare _nature: Nature | null;
  /** Envie : « Pas maintenant » attend sa confirmation. */
  declare _confirmerEcart: boolean;

  constructor() {
    super();
    this._nature = null;
    this._confirmerEcart = false;
  }

  private _ecarterEnvie(): void {
    this._confirmerEcart = false;
    this.ctx.action({ type: "ecarter", ticketId: this.ticket.id, confirme: true });
  }

  private _natureCourante(): Nature {
    return this._nature ?? this.ctx.etat.projets.get(this.ticket.projet)?.nature_par_defaut ?? "obligatoire";
  }

  private _picto() {
    const t = this.ticket;
    const type = typePicto(t.picto);
    const projet = this.ctx.etat.projets.get(t.projet);
    const contenu =
      type === "emoji"
        ? t.picto
        : type === "mdi" && t.picto
          ? html`<kf-icone .icone=${t.picto} .repli=${"•"}></kf-icone>`
          : html`<kf-icone .icone=${projet?.icone ?? ""} .repli=${"•"}></kf-icone>`;
    return html`<span class="picto-valider" aria-hidden="true">${contenu}</span>`;
  }

  override render() {
    const { etat, acteur, actif, enEnvoi } = this.ctx;
    const t = this.ticket;
    const a = textes.enfants.aValider;
    const m = auteur(t, etat);
    const prenom = m?.prenom ?? "";
    const desactive = !actif || enEnvoi.has(t.id) || !peutValider(acteur, t);
    const reservee = t.envie?.etat === "reservee";
    const genre = t.envie
      ? a.envieDe(prenom, t.envie.prix)
      : m
        ? a.ideeDe(m.prenom)
        : t.cree_par_systeme
          ? a.parAutomatisation
          : a.ideeProposee;
    const nature = this._natureCourante();
    const ouvrir = html`<button
      type="button"
      class="bouton petit ouvrir"
      @click=${() => this.ctx.action({ type: "apercu", ticketId: t.id })}
    >
      ${a.ouvrir}
    </button>`;
    return html`<div class="ligne-valider-enfant ${t.envie ? "envie" : ""}" data-ticket=${t.id}>
      <span class="qui-valider">
        <kf-avatar .membre=${m} .taille=${40} .texte=${"?"} .pointille=${!m}></kf-avatar>
        ${this._picto()}
      </span>
      <span class="corps-valider">
        <span class="genre ${t.envie ? "genre-envie" : ""}">${genre}</span>
        <span class="titre-valider">${t.titre}</span>
        <span class="mention">${etat.projets.get(t.projet)?.nom ?? textes.carte.projetInconnu}</span>
      </span>
      <span class="actions-valider">
        ${t.envie
          ? html`<span class="choix-envie">
                <button
                  type="button"
                  class="bouton succes petit oui"
                  ?disabled=${desactive}
                  @click=${() => this.ctx.action({ type: "valider", ticketId: t.id })}
                >
                  ${a.oui}
                </button>
                ${reservee ? html`<span class="aide">${a.ouiAide(t.envie.prix, prenom)}</span>` : nothing}
              </span>
              ${this._confirmerEcart
                ? html`<kf-confirmation-inline
                    class="confirmer-ecart"
                    .texte=${a.confirmerEcart(t.envie.prix, prenom, reservee)}
                    .libelle=${a.ouiEcarter}
                    .occupe=${desactive}
                    .surConfirmer=${() => this._ecarterEnvie()}
                    .surAnnuler=${() => (this._confirmerEcart = false)}
                  ></kf-confirmation-inline>`
                : html`<span class="choix-envie">
                    <button
                      type="button"
                      class="bouton petit pas-maintenant"
                      ?disabled=${desactive}
                      @click=${() => (this._confirmerEcart = true)}
                    >
                      ${a.pasMaintenant}
                    </button>
                    ${reservee ? html`<span class="aide">${a.nonAide(t.envie.prix, prenom)}</span>` : nothing}
                  </span>`}
              ${ouvrir}`
          : html`<span class="segment-fiche nature-valider" role="radiogroup" aria-label=${a.nature}>
                <button
                  type="button"
                  role="radio"
                  data-valeur="coup_de_main"
                  aria-checked=${nature === "coup_de_main" ? "true" : "false"}
                  title=${a.natureEtoile}
                  aria-label=${a.natureEtoile}
                  @click=${() => (this._nature = "coup_de_main")}
                >
                  ${etoile(18)}
                </button>
                <button
                  type="button"
                  role="radio"
                  data-valeur="obligatoire"
                  aria-checked=${nature === "obligatoire" ? "true" : "false"}
                  title=${a.natureEpingle}
                  aria-label=${a.natureEpingle}
                  @click=${() => (this._nature = "obligatoire")}
                >
                  ${iconeEpingle(18)}
                </button>
              </span>
              <button
                type="button"
                class="bouton succes petit valider"
                ?disabled=${desactive}
                @click=${() => this.ctx.action({ type: "valider", ticketId: t.id, nature })}
              >
                ${a.valider}
              </button>
              <button
                type="button"
                class="bouton petit ecarter"
                ?disabled=${desactive}
                @click=${() => this.ctx.action({ type: "ecarter", ticketId: t.id })}
              >
                ${a.ecarter}
              </button>
              ${ouvrir}`}
      </span>
    </div>`;
  }
}

definir("kf-ligne-a-valider", KfLigneAValider);

/** Écran « Idées à valider » des parents (bouton « À valider (N) » de l'en-tête). */
export class KfIdeesAValider extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
  };

  declare ctx: Contexte;
  surRetour: () => void = () => undefined;

  override render() {
    const a = textes.enfants.aValider;
    const idees = ideesAValider(this.ctx.etat.tickets.values());
    return html`<section class="idees-a-valider" aria-labelledby="kf-titre-idees-a-valider">
      <div class="tete-idee">
        <button type="button" class="bouton" @click=${() => this.surRetour()}>← ${a.retour}</button>
        <h1 id="kf-titre-idees-a-valider">${a.titre}</h1>
        <span class="nombre">${idees.length}</span>
        <span class="espace"></span>
        ${boutonEnvies(this.ctx)}
      </div>
      ${idees.length === 0 ? html`<p class="aide">${a.vide}</p>` : nothing}
      <div class="liste-a-valider">
        ${repeat(
          idees,
          (t) => t.id,
          (t) => html`<kf-ligne-a-valider .ctx=${this.ctx} .ticket=${t}></kf-ligne-a-valider>`,
        )}
      </div>
    </section>`;
  }
}

definir("kf-idees-a-valider", KfIdeesAValider);
