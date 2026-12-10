/**
 * P3-h : section « Envies proposées par les parents » du bloc Étoiles des
 * Options (analyse 6.4 ; maquette ParametresEnvies).
 *
 * La liste dans l'ordre des parents (poignée au pointeur et flèches du
 * clavier, annonce aria-live), le prix de chaque envie par − et +,
 * « Retirer » avec « Annuler », le résumé par enfant, puis « + Ajouter une
 * envie » qui déplie le formulaire sous la liste. La valeur affichée vient
 * de l'état (événements), jamais de la réponse.
 */
import { html, nothing, svg } from "lit";
import { repeat } from "lit/directives/repeat.js";
import type { AppelEnvies } from "../api/envies.ts";
import { archiverEnvieProposee, modifierEnvieProposee, ordonnerEnviesProposees } from "../api/envies.ts";
import { texteServeur } from "../api/erreurs.ts";
import type { EnvieProposee } from "../api/types.ts";
import { definir } from "../definir.ts";
import type { BrouillonEnvie } from "../etat/envies.ts";
import {
  bornerPrix,
  brouillonDepuis,
  brouillonNouveau,
  cibleTexte,
  enfantsVises,
  enviesActives,
  PRIX_ENVIE_PROPOSEE_MAX,
  PRIX_ENVIE_PROPOSEE_MIN,
  resumeCibles,
} from "../etat/envies.ts";
import { deplacer } from "../etat/modeles.ts";
import { mouvementReduit } from "../etat/mouvement.ts";
import type { GlisseListe } from "../glisser/liste.ts";
import { GlisserListe } from "../glisser/liste.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import { etoile } from "./icones-enfants.ts";
import { pictoEnvie } from "./picto-envie.ts";
import "./kf-avatar.ts";
import "./kf-formulaire-envie.ts";

const NOUVELLE = "nouvelle";

/** Message sous la liste, avec « Annuler » après un retrait. */
interface Statut {
  texte: () => string;
  retiree: EnvieProposee | null;
}

export class KfParamEnvies extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    _ouvert: { state: true },
    _initial: { state: true },
    _glisse: { state: true },
    _ordre: { state: true },
    _annonce: { state: true },
    _statut: { state: true },
    _erreur: { state: true },
    _prixEnvoye: { state: true },
  };

  declare ctx: Contexte;
  /** Formulaire ouvert : « nouvelle », l'identifiant d'une envie, ou null. */
  declare _ouvert: string | null;
  declare _initial: BrouillonEnvie | null;
  declare _glisse: GlisseListe | null;
  /** Ordre envoyé, affiché en attendant la réponse. */
  declare _ordre: string[] | null;
  declare _annonce: string;
  declare _statut: Statut | null;
  declare _erreur: string | null;
  /**
   * Relecture P3-h (5) : prix en cours d'envoi, par envie (version envoyée).
   * Le − / + de la ligne attend que l'état passe une version au-delà, ou une
   * erreur : un double toucher n'envoie pas deux fois la même version.
   */
  declare _prixEnvoye: ReadonlyMap<string, number>;
  appel: AppelEnvies = () => Promise.resolve();

  private readonly _glisser = new GlisserListe(
    () => [...this.querySelectorAll<HTMLElement>(".liste-param-envies > li")],
    (g) => (this._glisse = g),
    (de, vers) => void this._ordonner(de, vers),
  );

  constructor() {
    super();
    this._ouvert = null;
    this._initial = null;
    this._glisse = null;
    this._ordre = null;
    this._annonce = "";
    this._statut = null;
    this._erreur = null;
    this._prixEnvoye = new Map();
  }

  /** Ouvre le formulaire (« nouvelle » ou une envie) et l'amène à l'écran. */
  ouvrir(id: string = NOUVELLE): void {
    const etat = this.ctx.etat;
    if (id === NOUVELLE) {
      this._initial = brouillonNouveau(etat);
    } else {
      const e = etat.enviesProposees?.get(id);
      if (!e || e.archive) return;
      this._initial = brouillonDepuis(e, etat);
    }
    this._ouvert = id;
    this._statut = null;
    void this.updateComplete.then(() => {
      const form = this.querySelector<HTMLElement>("kf-formulaire-envie");
      form?.scrollIntoView?.({ block: "nearest", behavior: mouvementReduit() ? "auto" : "smooth" });
      form?.querySelector<HTMLElement>("input[name=titre-envie]")?.focus();
    });
  }

  private _fermer(): void {
    this._ouvert = null;
    this._initial = null;
  }

  private _actives(): EnvieProposee[] {
    const actives = enviesActives(this.ctx.etat);
    if (!this._ordre) return actives;
    const parId = new Map(actives.map((e) => [e.id, e]));
    const ordonnees = this._ordre.map((id) => parId.get(id)).filter((e): e is EnvieProposee => Boolean(e));
    return ordonnees.length === actives.length ? ordonnees : actives;
  }

  private async _executer(action: () => Promise<unknown>): Promise<boolean> {
    this._erreur = null;
    try {
      await action();
      return true;
    } catch (erreur) {
      this._erreur = texteServeur(erreur) ?? textes.erreurs.inattendue;
      return false;
    }
  }

  private async _ordonner(de: number, vers: number): Promise<void> {
    const ids = deplacer(
      this._actives().map((e) => e.id),
      de,
      vers,
    );
    this._ordre = ids;
    const statut = this._statut;
    const reussi = await this._executer(() => ordonnerEnviesProposees(this.appel, ids));
    this._ordre = null;
    // Relecture P3-h (7, second tour) : « Annuler » d'un retrait ne survit pas
    // à un nouvel ordre réussi ; un ordre refusé le laisse en place.
    if (reussi && statut?.retiree && this._statut === statut) this._statut = null;
  }

  private _clavier(ev: KeyboardEvent, indice: number, e: EnvieProposee): void {
    const pas = ev.key === "ArrowUp" ? -1 : ev.key === "ArrowDown" ? 1 : 0;
    if (!pas) return;
    ev.preventDefault();
    const total = this._actives().length;
    const vers = indice + pas;
    if (vers < 0 || vers >= total) return;
    this._annonce = textes.parametres.envies.position(e.titre, vers + 1, total);
    void this._ordonner(indice, vers);
    void this.updateComplete.then(() =>
      this.querySelector<HTMLElement>(`[data-envie="${e.id}"] .poignee-envie`)?.focus(),
    );
  }

  /** Un prix de cette envie est parti et l'état n'a pas encore la version suivante. */
  private _prixEnCours(e: EnvieProposee): boolean {
    const envoyee = this._prixEnvoye.get(e.id);
    return envoyee !== undefined && e.version <= envoyee;
  }

  private _oublierPrix(id: string): void {
    if (!this._prixEnvoye.has(id)) return;
    const suite = new Map(this._prixEnvoye);
    suite.delete(id);
    this._prixEnvoye = suite;
  }

  private async _changerPrix(e: EnvieProposee, prix: number): Promise<void> {
    const borne = bornerPrix(prix);
    if (borne === e.prix || !this.ctx.actif || this._prixEnCours(e)) return;
    this._prixEnvoye = new Map(this._prixEnvoye).set(e.id, e.version);
    const ok = await this._executer(() => modifierEnvieProposee(this.appel, e.id, e.version, { prix: borne }));
    // En cas d'échec, la ligne se libère ; en cas de succès, la version de l'état la libère.
    if (!ok) this._oublierPrix(e.id);
  }

  private async _retirer(e: EnvieProposee): Promise<void> {
    if (!this.ctx.actif) return;
    let retiree: EnvieProposee | null = null;
    const ok = await this._executer(async () => {
      retiree = await archiverEnvieProposee(this.appel, e.id, e.version, true);
    });
    if (!ok) return;
    if (this._ouvert === e.id) this._fermer();
    const titre = e.titre;
    this._statut = { texte: () => textes.parametres.envies.retiree(titre), retiree: retiree ?? e };
  }

  /** « Annuler » : l'envie revient à sa place (ordre gardé par le serveur). */
  private async _annulerRetrait(): Promise<void> {
    const retiree = this._statut?.retiree;
    if (!retiree) return;
    const actuelle = this.ctx.etat.enviesProposees?.get(retiree.id) ?? retiree;
    const version = Math.max(actuelle.version, retiree.version);
    const ok = await this._executer(() => archiverEnvieProposee(this.appel, retiree.id, version, false));
    if (ok) this._statut = null;
  }

  private _enregistree(e: EnvieProposee, creee: boolean): void {
    const t = textes.parametres.envies;
    const titre = e.titre;
    const prix = e.prix;
    this._fermer();
    this._statut = { texte: () => (creee ? t.ajoutee(titre, prix) : t.enregistree(titre)), retiree: null };
  }

  private _ligne(e: EnvieProposee, indice: number) {
    const t = textes.parametres.envies;
    const { etat, actif } = this.ctx;
    const glisse = this._glisse && indice === this._glisse.de;
    const vises = e.pour === "certains" ? enfantsVises(e, etat) : [];
    const enCours = this._prixEnCours(e);
    return html`<li
      class="ligne-param-envie ${this._ouvert === e.id ? "courante" : ""} ${glisse ? "glissee" : ""}"
      data-envie=${e.id}
    >
      <button
        type="button"
        class="poignee-envie"
        title=${t.glisser}
        aria-label=${t.poignee(e.titre)}
        ?disabled=${!actif}
        @pointerdown=${(ev: PointerEvent) => this._glisser.commencer(ev, indice)}
        @keydown=${(ev: KeyboardEvent) => this._clavier(ev, indice, e)}
      >
        <svg width="12" height="18" viewBox="0 0 12 18" aria-hidden="true">
          ${[3, 9, 15].map(
            (y) => svg`<circle cx="3" cy=${y} r="1.6" fill="currentColor"></circle>
              <circle cx="9" cy=${y} r="1.6" fill="currentColor"></circle>`,
          )}
        </svg>
      </button>
      <button
        type="button"
        class="modifier-envie"
        aria-label=${t.modifier(e.titre)}
        aria-current=${this._ouvert === e.id ? "true" : "false"}
        @click=${() => this.ouvrir(e.id)}
      >
        ${pictoEnvie(e.picto, 36)}
        <span class="textes-envie">
          <span class="titre-envie-param">${e.titre}</span>
          <span class="cible-envie">
            ${vises.map((m) => html`<kf-avatar .membre=${m} .taille=${20}></kf-avatar>`)}
            <span>${cibleTexte(e, etat)}</span>
            ${e.une_seule_fois ? html`<span class="etiquette-une-fois">${t.uneSeuleFoisCourt}</span>` : nothing}
          </span>
        </span>
      </button>
      <span class="prix-ligne-envie" role="group" aria-label=${t.prix(e.prix)} aria-busy=${enCours ? "true" : "false"}>
        <button
          type="button"
          class="bouton-icone moins-cher"
          aria-label=${t.moinsCher(e.titre)}
          aria-disabled=${enCours ? "true" : "false"}
          ?disabled=${!actif || e.prix <= PRIX_ENVIE_PROPOSEE_MIN}
          @click=${() => void this._changerPrix(e, e.prix - 1)}
        >
          −
        </button>
        <span class="valeur-prix-envie" aria-hidden="true">${e.prix}${etoile(16)}</span>
        <button
          type="button"
          class="bouton-icone plus-cher"
          aria-label=${t.plusCher(e.titre)}
          aria-disabled=${enCours ? "true" : "false"}
          ?disabled=${!actif || e.prix >= PRIX_ENVIE_PROPOSEE_MAX}
          @click=${() => void this._changerPrix(e, e.prix + 1)}
        >
          +
        </button>
      </span>
      <button
        type="button"
        class="bouton petit retirer-envie"
        aria-label=${t.retirer(e.titre)}
        ?disabled=${!actif}
        @click=${() => void this._retirer(e)}
      >
        ${t.retirerCourt}
      </button>
    </li>`;
  }

  private _liste(actives: EnvieProposee[]) {
    const g = this._glisse;
    // Pendant un glisser, la ligne est dessinée à sa place d'arrivée.
    const affichees = g ? deplacer(actives, g.de, g.vers) : actives;
    return html`<ul class="liste-param-envies" aria-label=${textes.parametres.envies.liste}>
      ${repeat(
        affichees,
        (e) => e.id,
        (e) => this._ligne(e, actives.indexOf(e)),
      )}
    </ul>`;
  }

  override render() {
    const t = textes.parametres.envies;
    const { etat, actif } = this.ctx;
    if (!etat.enviesProposees) return nothing;
    const actives = this._actives();
    const ouverte = this._ouvert && this._ouvert !== NOUVELLE ? (etat.enviesProposees.get(this._ouvert) ?? null) : null;
    // L'envie modifiée a été retirée ailleurs : le formulaire se ferme.
    const formulaire = this._ouvert === NOUVELLE || (ouverte !== null && !ouverte.archive);
    return html`<section class="param-envies" aria-labelledby="kf-titre-param-envies">
      <div class="tete-param-envies">
        <h3 id="kf-titre-param-envies">${t.titre}</h3>
        <span class="compte-envies">${actives.length ? t.nombre(actives.length) : t.vide}</span>
      </div>
      <p class="aide">${t.aide}</p>
      ${this._erreur ? html`<div class="bandeau erreur" role="alert">${this._erreur}</div>` : nothing}
      ${actives.length
        ? html`${this._liste(actives)}
            <p class="resume-envies">${resumeCibles(etat)}</p>`
        : html`<p class="aide liste-vide-envies">${t.listeVide(etat.reglages.prix_envie)}</p>`}
      ${this._statut
        ? html`<div class="statut-envies" role="status">
            <span>${this._statut.texte()}</span>
            ${this._statut.retiree
              ? html`<button type="button" class="bouton petit annuler-retrait" ?disabled=${!actif} @click=${() => void this._annulerRetrait()}>
                  ${t.annuler}
                </button>`
              : nothing}
          </div>`
        : nothing}
      ${formulaire && this._initial
        ? html`<kf-formulaire-envie
            .ctx=${this.ctx}
            .envie=${ouverte}
            .initial=${this._initial}
            .appel=${this.appel}
            .surEnregistre=${(e: EnvieProposee, creee: boolean) => this._enregistree(e, creee)}
            .surAnnuler=${() => this._fermer()}
          ></kf-formulaire-envie>`
        : html`<button type="button" class="ajouter-envie" ?disabled=${!actif} @click=${() => this.ouvrir()}>
            + ${t.ajouter}
          </button>`}
      <div class="visuellement-cache" aria-live="polite">${this._annonce}</div>
    </section>`;
  }
}

definir("kf-param-envies", KfParamEnvies);
