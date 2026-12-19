import { html, nothing } from "lit";
import type { PropertyValues } from "lit";
import { live } from "lit/directives/live.js";
import { styleMap } from "lit/directives/style-map.js";
import { manqueErreur, traduireErreur } from "../api/erreurs.ts";
import type { Membre } from "../api/types.ts";
import { definir } from "../definir.ts";
import { PROJET_ENVIES } from "../donnees/envies.ts";
import type { TuileIdee } from "../donnees/idees.ts";
import { motIdee } from "../donnees/idees.ts";
import { TUILES_IDEES } from "../donnees/idees.ts";
import { compteVisible, enviesDuJour, manque, projetDevine, rangeeEtoiles } from "../etat/etoiles.ts";
import { textes } from "../textes.ts";
import { couleurSure } from "../theme.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import { etoile, iconeSablier } from "./icones-enfants.ts";
import { annonceFini } from "./limite-envies.ts";
import "./kf-avatar.ts";

/** Longueur maximale du titre (comme ticket/creer et envie/proposer). */
export const TITRE_IDEE_MAX = 200;

/** Champs envoyés par « J'ai une idée » (ticket/creer) ou une envie (envie/proposer). */
export interface ChampsIdee {
  titre: string;
  picto: string;
  projet: string;
}

/**
 * « J'ai une idée » (P3-b, analyse 3.9.6 ; maquette IdeeEnfant), plein écran,
 * pour un enfant : 1. une tuile (picto et mot), 2. le raconter (facultatif)
 * et « J'envoie », 3. « Ton idée est partie ! ». En mode envie (« Une autre
 * envie »), l'envoi est envie/proposer et le prix se voit ; sans assez
 * d'étoiles, « J'envoie » est remplacé par la rangée d'étoiles du manque.
 *
 * Pas d'étape « C'est qui ? » (l'enfant est déjà choisi) ni de dictée (E6).
 * Un retour au sélecteur ferme l'écran sans rien envoyer.
 *
 * P3-k, mode envie : limite du jour atteinte, « C'est tout pour aujourd'hui »
 * remplace les tuiles (étape 1) ou « J'envoie » (étape 2) ; le texte tapé est
 * gardé, et l'étape 3 reste, même si c'était la dernière envie du jour.
 */
export class KfIdeeEnfant extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    membre: { attribute: false },
    envie: { type: Boolean },
    retourVers: { attribute: false },
    _etape: { state: true },
    _tuile: { state: true },
    _texte: { state: true },
    _envoi: { state: true },
    _erreur: { state: true },
    _manque: { state: true },
  };

  declare ctx: Contexte;
  declare membre: Membre;
  /** Mode envie (« Une autre envie »). */
  declare envie: boolean;
  /**
   * P3-h : où ramène le bouton de fin : la liste « Choisis une envie », « Mes
   * étoiles » (liste vide, écriture ouverte depuis « Mes étoiles ») ou le tableau.
   */
  declare retourVers: "tableau" | "envies" | "etoiles";
  declare _etape: 1 | 2 | 3;
  declare _tuile: TuileIdee | null;
  declare _texte: string;
  declare _envoi: boolean;
  /** Message d'erreur, calculé au rendu dans la langue courante. */
  declare _erreur: (() => string) | null;
  /** Manque renvoyé par le serveur (etoiles_insuffisantes). */
  declare _manque: number | null;
  /** Envoi d'une idée : ticket/creer (statut idee, assignée à l'enfant). */
  envoyerIdee: (champs: ChampsIdee & { statut: "idee"; assignes: string[] }) => Promise<unknown> = () =>
    Promise.resolve();
  /** Envoi d'une envie : envie/proposer. */
  envoyerEnvie: (champs: ChampsIdee) => Promise<unknown> = () => Promise.resolve();
  surFermer: () => void = () => undefined;
  /** P3-k : avant ce rendu, le focus était sur ce que le bandeau remplace. */
  private _focusRemplace = false;

  constructor() {
    super();
    this.envie = false;
    this.retourVers = "tableau";
    this._etape = 1;
    this._tuile = null;
    this._texte = "";
    this._envoi = false;
    this._erreur = null;
    this._manque = null;
  }

  protected override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);
    const actif = (this.getRootNode() as Document | ShadowRoot).activeElement ?? null;
    this._focusRemplace = this.contains(actif) && actif?.closest(".tuiles-idee, .envoyer-idee") != null;
  }

  protected override updated(changes: PropertyValues<this>): void {
    super.updated(changes);
    // P3-k : la limite tombe, les tuiles ou « J'envoie » disparaissent : le focus va sur « Fermer ».
    if (this._focusRemplace && this.querySelector(".bandeau-fini")) {
      this.querySelector<HTMLElement>(".fermer-idee")?.focus();
    }
  }

  private _recommencer(): void {
    this._etape = 1;
    this._tuile = null;
    this._texte = "";
    this._erreur = null;
    this._manque = null;
  }

  private _choisir(tuile: TuileIdee): void {
    this._tuile = tuile;
    this._erreur = null;
    this._manque = null;
    this._etape = 2;
  }

  private _champs(): ChampsIdee | null {
    const tuile = this._tuile;
    if (!tuile) return null;
    const titre = this._texte.trim().slice(0, TITRE_IDEE_MAX) || motIdee(tuile);
    const projet = projetDevine(this.ctx.etat, this.envie ? PROJET_ENVIES : tuile.projet);
    return { titre, picto: tuile.picto, projet };
  }

  private async _envoyer(): Promise<void> {
    const champs = this._champs();
    if (!champs || this._envoi) return;
    this._envoi = true;
    this._erreur = null;
    this._manque = null;
    try {
      if (this.envie) await this.envoyerEnvie(champs);
      else await this.envoyerIdee({ ...champs, statut: "idee", assignes: [this.membre.id] });
      this._etape = 3;
    } catch (erreur) {
      const manqueServeur = manqueErreur(erreur);
      if (manqueServeur !== null) this._manque = manqueServeur;
      // Recalculé à chaque rendu : le message suit un changement de langue.
      else this._erreur = () => traduireErreur(erreur, false).texte;
    } finally {
      this._envoi = false;
    }
  }

  private _etapes() {
    const i = textes.enfants.idee;
    return html`<span class="etapes-idee" role="img" aria-label=${i.etape(this._etape, i.etapes[this._etape - 1])}>
      ${[1, 2, 3].map((n) => html`<span class="point-etape ${n <= this._etape ? "fait" : ""}"></span>`)}
    </span>`;
  }

  /** Prix d'une envie, et étoiles qui manquent (0 : assez). */
  private _prix(): { prix: number; manque: number; rangee: boolean[] } {
    const { etat, acteur } = this.ctx;
    const prix = etat.reglages.prix_envie;
    const compte = compteVisible(acteur, etat, this.membre.id);
    return { prix, manque: this._manque ?? manque(compte, prix), rangee: rangeeEtoiles(compte, prix) };
  }

  /**
   * P3-k : null sans limite (rien de plus à l'écran) ; sinon, la limite du
   * jour est-elle atteinte ? Pendant l'envoi, elle l'est sans doute par cette
   * envie-ci : « Ton envie est partie ! » ou le refus va suivre.
   */
  private _fini(): boolean | null {
    if (!this.envie || !this.ctx.etat.reglages.boite_a_idees) return null;
    const { etat, acteur, maintenant } = this.ctx;
    const jour = enviesDuJour(compteVisible(acteur, etat, this.membre.id), maintenant);
    return jour && (jour.fini && !this._envoi);
  }

  private _rangeeManque(n: number, rangee: boolean[]) {
    return html`<span class="manque-envie" role="img" aria-label=${textes.enfants.idee.manque(n)}>
      ${rangee.map((pleine) => etoile(34, pleine))}
    </span>`;
  }

  private _etape1() {
    const i = textes.enfants.idee;
    const fini = this._fini();
    // Un seul gabarit : la région reste le même élément quand la limite tombe,
    // sinon un lecteur d'écran n'annonce pas le bandeau.
    return html`${fini === null ? nothing : annonceFini(fini)}
      ${fini
        ? nothing
        : html`<h2 id="kf-titre-etape-idee">${this.envie ? i.pourQuoiEnvie : i.pourQuoi}</h2>
            <div class="tuiles-idee" role="group" aria-labelledby="kf-titre-etape-idee">
              ${TUILES_IDEES.map(
                (t) => html`<button type="button" class="tuile-idee" data-picto=${t.picto} @click=${() => this._choisir(t)}>
                  <span class="picto-tuile" aria-hidden="true">${t.picto}</span>
                  <span class="mot-tuile">${motIdee(t)}</span>
                </button>`,
              )}
            </div>`}`;
  }

  private _etape2() {
    const i = textes.enfants.idee;
    const tuile = this._tuile as TuileIdee;
    const champs = this._champs() as ChampsIdee;
    const prix = this.envie ? this._prix() : null;
    const couleur = couleurSure(this.membre.couleur);
    const fini = this._fini();
    return html`<h2 id="kf-titre-etape-idee">${i.raconter}</h2>
      <div class="raconter-idee">
        <label class="champ-idee">
          <span>${i.ecrire}</span>
          <input
            class="champ"
            name="titre-idee"
            maxlength=${TITRE_IDEE_MAX}
            .value=${live(this._texte)}
            @input=${(e: Event) => (this._texte = (e.target as HTMLInputElement).value)}
          />
        </label>
        <div class="apercu-idee" style=${styleMap({ borderColor: couleur })}>
          <span class="picto-tuile" aria-hidden="true">${tuile.picto}</span>
          <span class="titre-enfant">${champs.titre}</span>
          <kf-avatar .membre=${this.membre} .taille=${44}></kf-avatar>
        </div>
        <span class="aide-idee">${i.pasOblige}</span>
        ${this._erreur && !fini ? html`<div class="bandeau erreur" role="alert">${this._erreur()}</div>` : nothing}
        ${fini === null ? nothing : annonceFini(fini)}
        ${fini
          ? nothing
          : prix && prix.manque > 0
          ? this._rangeeManque(prix.manque, prix.rangee)
          : html`<button type="button" class="envoyer-idee" ?disabled=${this._envoi || !this.ctx.actif} @click=${() => void this._envoyer()}>
              ${this._envoi ? i.envoi : i.envoyer}
            </button>`}
        <button type="button" class="bouton retour-idee" @click=${() => this._recommencer()}>${i.retour}</button>
      </div>`;
  }

  private _etape3() {
    const i = textes.enfants.idee;
    return html`<div class="idee-partie" role="status">
      <span class="picto-tuile" aria-hidden="true">${this._tuile?.picto ?? "✨"}</span>
      <h2>${this.envie ? i.partieEnvie : i.partie}</h2>
      <p>
        ${this.envie
          ? html`<span class="puce-enfant demandee">${iconeSablier()}${textes.enfants.reperes.demandee}</span>`
          : i.regarder}
      </p>
      <div class="boutons-idee">
        ${this.envie
          ? nothing
          : html`<button type="button" class="bouton une-autre" @click=${() => this._recommencer()}>${i.uneAutre}</button>`}
        <button type="button" class="bouton primaire" @click=${() => this.surFermer()}>
          ${this.retourVers === "envies"
            ? textes.enfants.envies.retourListe
            : this.retourVers === "etoiles"
              ? i.retourEtoiles
              : i.retourTableau}
        </button>
      </div>
    </div>`;
  }

  override render() {
    const i = textes.enfants.idee;
    const prix = this.envie ? this._prix() : null;
    return html`<section class="idee-enfant" aria-labelledby="kf-titre-idee">
      <div class="tete-idee">
        <button type="button" class="bouton fermer-idee" @click=${() => this.surFermer()}>✕ ${i.fermer}</button>
        <h1 id="kf-titre-idee">${this.envie ? i.titreEnvie : i.titre}</h1>
        ${prix
          ? html`<span class="puce-enfant prix-envie">${etoile(16)}${i.prix(prix.prix)}</span>`
          : nothing}
        <span class="espace"></span>
        ${this._etapes()}
      </div>
      ${this._etape === 1 ? this._etape1() : this._etape === 2 ? this._etape2() : this._etape3()}
    </section>`;
  }
}

definir("kf-idee-enfant", KfIdeeEnfant);
