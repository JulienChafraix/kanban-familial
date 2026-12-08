/**
 * P3-e : Paramètres › Modèles de tâches (maquette ParametresModeles).
 *
 * Une sous-page : fil, titre, introduction, la liste ordonnée (poignées au
 * pointeur et aux flèches du clavier), « + Nouveau modèle », les archivés
 * repliés, puis la fiche du modèle choisi, sous la liste.
 */
import { html, nothing, svg } from "lit";
import type { Modele } from "../api/types.ts";
import { messageServeur } from "../api/erreurs.ts";
import { definir } from "../definir.ts";
import type { BrouillonModele } from "../etat/modeles.ts";
import {
  avertissements,
  brouillonDepuisModele,
  brouillonNouveau,
  deplacer,
  modelesActifs,
  modelesArchives,
  resumeCourt,
} from "../etat/modeles.ts";
import type { EtatEntite } from "../etat/parametres.ts";
import type { GlisseListe } from "../glisser/liste.ts";
import { GlisserListe } from "../glisser/liste.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import type { KfFicheModele } from "./kf-fiche-modele.ts";
import type { Appel } from "./parametres-commun.ts";
import "./kf-confirmation-inline.ts";
import "./kf-fiche-modele.ts";
import { vignetteModele } from "./vignette-modele.ts";

const NOUVEAU = "nouveau";

export class KfParamModeles extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    etats: { attribute: false },
    ouvrirInitial: { attribute: false },
    _ouvert: { state: true },
    _initial: { state: true },
    _dernier: { state: true },
    _glisse: { state: true },
    _ordre: { state: true },
    _annonce: { state: true },
    _archivesOuverts: { state: true },
    _quitterVers: { state: true },
    _erreur: { state: true },
  };

  declare ctx: Contexte;
  declare etats: Readonly<Record<string, EtatEntite>> | null;
  /** Modèle ouvert à l'arrivée (lien « ouvrir=modeles&modele=<id> »). */
  declare ouvrirInitial: string | null;
  /** Modèle dont la fiche est ouverte, « nouveau », ou null. */
  declare _ouvert: string | null;
  declare _initial: BrouillonModele | null;
  /** Dernier modèle renvoyé par le serveur (plus récent que l'état, le temps de l'événement). */
  declare _dernier: Modele | null;
  declare _glisse: GlisseListe | null;
  /** Ordre envoyé, affiché en attendant la réponse. */
  declare _ordre: string[] | null;
  declare _annonce: string;
  declare _archivesOuverts: boolean;
  /** Changement de fiche demandé alors que des modifications attendent. */
  declare _quitterVers: string | null;
  declare _erreur: string | null;
  appel: Appel = () => Promise.resolve();
  surRetour: () => void = () => undefined;

  private readonly _glisser = new GlisserListe(
    () => [...this.querySelectorAll<HTMLElement>(".liste-param-modeles > li")],
    (g) => (this._glisse = g),
    (de, vers) => void this._ordonner(de, vers),
  );

  constructor() {
    super();
    this.etats = null;
    this.ouvrirInitial = null;
    this._ouvert = null;
    this._initial = null;
    this._dernier = null;
    this._glisse = null;
    this._ordre = null;
    this._annonce = "";
    this._archivesOuverts = false;
    this._quitterVers = null;
    this._erreur = null;
  }

  protected override firstUpdated(): void {
    if (this.ouvrirInitial) this._ouvrir(this.ouvrirInitial);
    this.querySelector<HTMLElement>("h1")?.focus();
  }

  /** Le modèle à jour : l'état, ou la dernière réponse si elle est plus récente. */
  private _modele(id: string): Modele | null {
    const connu = this.ctx.etat.modeles?.get(id) ?? null;
    const dernier = this._dernier?.id === id ? this._dernier : null;
    if (connu && dernier) return dernier.version > connu.version ? dernier : connu;
    return connu ?? dernier;
  }

  private _actifs(): Modele[] {
    const actifs = modelesActifs(this.ctx.etat);
    if (!this._ordre) return actifs;
    const parId = new Map(actifs.map((m) => [m.id, m]));
    const ordonnes = this._ordre.map((id) => parId.get(id)).filter((m): m is Modele => Boolean(m));
    return ordonnes.length === actifs.length ? ordonnes : actifs;
  }

  /** Ouvre une fiche (demande confirmation si la fiche ouverte a des modifications). */
  private _demander(id: string): void {
    if (id === this._ouvert) return;
    const fiche = this.querySelector<KfFicheModele>("kf-fiche-modele");
    if (fiche?.modifiee()) {
      this._quitterVers = id;
      return;
    }
    this._ouvrir(id);
  }

  private _ouvrir(id: string): void {
    this._quitterVers = null;
    if (id === NOUVEAU) {
      this._ouvert = NOUVEAU;
      this._initial = brouillonNouveau(this.ctx.etat);
    } else {
      const m = this._modele(id);
      if (!m) return;
      this._ouvert = id;
      this._initial = brouillonDepuisModele(m, this.ctx.etat);
    }
    void this.updateComplete.then(() => {
      const fiche = this.querySelector<HTMLElement>("kf-fiche-modele");
      fiche?.scrollIntoView?.({ block: "start", behavior: "smooth" });
      fiche?.querySelector<HTMLElement>("#kf-modele-titre")?.focus();
    });
  }

  private async _ordonner(de: number, vers: number): Promise<void> {
    const ids = deplacer(
      this._actifs().map((m) => m.id),
      de,
      vers,
    );
    this._ordre = ids;
    this._erreur = null;
    try {
      await this.appel("modele/ordonner", { modele_ids: ids });
    } catch (erreur) {
      this._erreur = messageServeur(erreur) ?? textes.erreurs.inattendue;
    } finally {
      this._ordre = null;
    }
  }

  private _clavier(e: KeyboardEvent, indice: number, m: Modele): void {
    const pas = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
    if (!pas) return;
    e.preventDefault();
    const total = this._actifs().length;
    const vers = indice + pas;
    if (vers < 0 || vers >= total) return;
    this._annonce = textes.modeles.parametres.position(m.nom, vers + 1, total);
    void this._ordonner(indice, vers);
    void this.updateComplete.then(() =>
      this.querySelector<HTMLElement>(`[data-modele="${m.id}"] .poignee-modele`)?.focus(),
    );
  }

  private _ligne(m: Modele, indice: number | null) {
    const { etat } = this.ctx;
    const t = textes.modeles.parametres;
    const courant = this._ouvert === m.id;
    const alertes = avertissements(m, etat);
    const glisse = this._glisse && indice === this._glisse.de;
    return html`<li
      class="ligne-param-modele ${courant ? "courante" : ""} ${glisse ? "glissee" : ""} ${m.archive ? "archivee" : ""}"
      data-modele=${m.id}
    >
      ${indice === null
        ? nothing
        : html`<button
            type="button"
            class="poignee-modele"
            aria-label=${t.deplacer(m.nom)}
            ?disabled=${!this.ctx.actif}
            @pointerdown=${(e: PointerEvent) => this._glisser.commencer(e, indice)}
            @keydown=${(e: KeyboardEvent) => this._clavier(e, indice, m)}
          >
            <svg width="12" height="18" viewBox="0 0 12 18" aria-hidden="true">
              ${[3, 9, 15].map(
                (y) => svg`<circle cx="3" cy=${y} r="1.6" fill="currentColor"></circle>
                  <circle cx="9" cy=${y} r="1.6" fill="currentColor"></circle>`,
              )}
            </svg>
          </button>`}
      <button
        type="button"
        class="choisir-param-modele"
        aria-current=${courant ? "true" : "false"}
        @click=${() => this._demander(m.id)}
      >
        ${vignetteModele(m.contenu, etat, 38)}
        <span class="textes-modele">
          <span class="nom-modele">${m.nom}</span>
          <span class="resume-modele">${resumeCourt(m, etat)}</span>
          ${alertes.map((a) => html`<span class="avertissement-modele">${a}</span>`)}
        </span>
      </button>
    </li>`;
  }

  private _liste() {
    const actifs = this._actifs();
    const g = this._glisse;
    // Pendant un glisser, la ligne est dessinée à sa place d'arrivée (comme le tableau).
    const affiches = g ? deplacer(actifs, g.de, g.vers) : actifs;
    return html`<ul class="liste-param-modeles">
      ${affiches.map((m) => this._ligne(m, actifs.indexOf(m)))}
    </ul>`;
  }

  private _fiche() {
    if (!this._ouvert || !this._initial) return nothing;
    const modele = this._ouvert === NOUVEAU ? null : this._modele(this._ouvert);
    if (this._ouvert !== NOUVEAU && !modele) return nothing;
    return html`<kf-fiche-modele
      .ctx=${this.ctx}
      .modele=${modele}
      .initial=${this._initial}
      .etats=${this.etats}
      .appel=${this.appel}
      .surEnregistre=${(m: Modele) => {
        this._dernier = m;
        this._ouvert = m.id;
        this._initial = brouillonDepuisModele(m, this.ctx.etat);
      }}
      .surSupprime=${() => {
        this._ouvert = null;
        this._initial = null;
        this._dernier = null;
      }}
      .surRecharger=${() => {
        const id = this._ouvert;
        this._dernier = null;
        if (id && id !== NOUVEAU) this._ouvrir(id);
      }}
    ></kf-fiche-modele>`;
  }

  override render() {
    const t = textes.modeles.parametres;
    const archives = modelesArchives(this.ctx.etat);
    return html`<div class="page-modeles">
      <nav class="fil-param" aria-label=${t.titre}>
        <button type="button" class="lien retour-parametres" @click=${() => this.surRetour()}>${t.fil}</button>
        <span aria-hidden="true">›</span>
        <span aria-current="page">${t.titre}</span>
      </nav>
      <h1 tabindex="-1">${t.titre}</h1>
      <p class="intro-modeles">${t.intro}</p>
      ${this._erreur ? html`<div class="bandeau erreur" role="alert">${this._erreur}</div>` : nothing}
      <section class="carte-param liste-modeles-param" aria-labelledby="kf-liste-modeles">
        <h2 id="kf-liste-modeles" class="visuellement-cache">${t.liste}</h2>
        ${modelesActifs(this.ctx.etat).length ? this._liste() : html`<p class="aide">${t.aucun}</p>`}
        <button
          type="button"
          class="nouveau-modele"
          ?disabled=${!this.ctx.actif}
          @click=${() => this._demander(NOUVEAU)}
        >
          ${t.nouveau}
        </button>
        ${archives.length
          ? html`<details class="archives-modeles" ?open=${this._archivesOuverts}>
              <summary @click=${(e: Event) => {
                e.preventDefault();
                this._archivesOuverts = !this._archivesOuverts;
              }}>${t.archives(archives.length)}</summary>
              <ul class="liste-archives-modeles">
                ${archives.map((m) => this._ligne(m, null))}
              </ul>
            </details>`
          : nothing}
      </section>
      <div class="visuellement-cache" aria-live="polite">${this._annonce}</div>
      ${this._quitterVers
        ? html`<kf-confirmation-inline
            .texte=${textes.modeles.fiche.quitter}
            .libelle=${textes.modeles.fiche.abandonner}
            .danger=${true}
            .surConfirmer=${() => this._ouvrir(this._quitterVers as string)}
            .surAnnuler=${() => (this._quitterVers = null)}
          ></kf-confirmation-inline>`
        : nothing}
      ${this._fiche()}
    </div>`;
  }
}

definir("kf-param-modeles", KfParamModeles);
