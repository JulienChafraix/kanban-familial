import type { PropertyValues } from "lit";
import { html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import type { Membre, MouvementEtoiles } from "../api/types.ts";
import { definir } from "../definir.ts";
import {
  auteurMouvement,
  disponibleAffiche,
  ligneJournal,
  reserveAffiche,
  semaineAffichee,
} from "../etat/etoiles.ts";
import { formaterHorodatageCourt } from "../etat/temps.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import type { Appel } from "./parametres-commun.ts";
import { erreursFormulaire } from "./parametres-commun.ts";
import "./kf-avatar.ts";
import { classeRepliable, contenuRepliable, teteRepliable } from "./repliable.ts";

/** Bornes d'une correction (const.CORRECTION_ETOILES_MAX, MOTIF_CORRECTION_MAX). */
export const CORRECTION_MAX = 999;
export const MOTIF_MAX = 200;
/** Mouvements lus pour l'historique d'un enfant. */
export const JOURNAL_LIMITE = 20;

interface Correction {
  membreId: string;
  montant: number;
  motif: string;
}

type Journal = MouvementEtoiles[] | "chargement" | "erreur";

/**
 * Carte « Tirelires » des Paramètres (P3-b, analyse 3.10 ; E10) : les comptes
 * de chaque enfant, la correction d'un solde avec un motif (aperçu, solde
 * jamais sous zéro), et les 20 derniers mouvements. Les comptes affichés
 * viennent toujours de l'état (événements), jamais d'une réponse ; un
 * historique ouvert est relu quand le compte de son membre change
 * (relecture P3-b, mineur 7). Elle montre tout membre qui a un compte publié :
 * les enfants, et un enfant passé parent qui garde ses étoiles (M4).
 */
export class KfParamEtoiles extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    _correction: { state: true },
    _envoi: { state: true },
    _erreur: { state: true },
    _journaux: { state: true },
  };

  declare ctx: Contexte;
  declare _correction: Correction | null;
  declare _envoi: boolean;
  declare _erreur: string | null;
  declare _journaux: ReadonlyMap<string, Journal>;
  appel: Appel = () => Promise.resolve();
  /** Numéro de la dernière lecture de chaque historique : une réponse dépassée est ignorée. */
  private readonly _lectures = new Map<string, number>();

  constructor() {
    super();
    this._correction = null;
    this._envoi = false;
    this._erreur = null;
    this._journaux = new Map();
  }

  /** Un compte a changé (événement etoiles) : son historique ouvert est relu. */
  protected override willUpdate(changed: PropertyValues<this>): void {
    const avant = changed.get("ctx") as Contexte | undefined;
    if (!avant || !this._journaux.size) return;
    for (const membreId of [...this._journaux.keys()]) {
      if (avant.etat.etoiles.get(membreId) !== this.ctx.etat.etoiles.get(membreId)) {
        void this._lireJournal(membreId);
      }
    }
  }

  private _dispo(membreId: string): number {
    return disponibleAffiche(this.ctx.etat.etoiles.get(membreId));
  }

  /** Démonstration : ouvre la correction et l'historique d'un enfant. */
  ouvrir(membreId: string): void {
    this._correction = { membreId, montant: -2, motif: textes.parametres.tirelires.motifExemple };
    void this._lireJournal(membreId);
  }

  private _corriger(membreId: string): void {
    this._erreur = null;
    this._correction = this._correction?.membreId === membreId ? null : { membreId, montant: 0, motif: "" };
  }

  private _majCorrection(champs: Partial<Correction>): void {
    if (!this._correction) return;
    const montant = Math.max(-CORRECTION_MAX, Math.min(CORRECTION_MAX, champs.montant ?? this._correction.montant));
    this._correction = { ...this._correction, ...champs, montant };
  }

  /** − et + : ajuste le montant courant (deux appuis rapides comptent deux fois). */
  private _ajuster(pas: number): void {
    if (this._correction) this._majCorrection({ montant: this._correction.montant + pas });
  }

  /** Refus local : montant nul, ou solde qui passerait sous zéro. */
  private _refusLocal(c: Correction): string | null {
    const t = textes.parametres.tirelires;
    if (c.montant === 0) return t.nul;
    const dispo = this._dispo(c.membreId);
    if (dispo + c.montant < 0) return t.negatif(dispo);
    return null;
  }

  private async _enregistrer(): Promise<void> {
    const c = this._correction;
    if (!c || this._envoi || this._refusLocal(c)) return;
    this._envoi = true;
    this._erreur = null;
    try {
      const champs: Record<string, unknown> = { membre_id: c.membreId, montant: c.montant };
      const motif = c.motif.trim();
      if (motif) champs.motif = motif.slice(0, MOTIF_MAX);
      await this.appel("etoiles/corriger", champs);
      this._correction = null;
      if (this._journaux.has(c.membreId)) void this._lireJournal(c.membreId);
    } catch (erreur) {
      const e = erreursFormulaire(erreur, ["montant", "motif"]);
      this._erreur = e.global ?? Object.values(e.champs)[0] ?? null;
    } finally {
      this._envoi = false;
    }
  }

  private _poserJournal(membreId: string, journal: Journal | null): void {
    const journaux = new Map(this._journaux);
    if (journal === null) journaux.delete(membreId);
    else journaux.set(membreId, journal);
    this._journaux = journaux;
  }

  private async _lireJournal(membreId: string): Promise<void> {
    const numero = (this._lectures.get(membreId) ?? 0) + 1;
    this._lectures.set(membreId, numero);
    // Une relecture garde l'historique affiché jusqu'à la réponse.
    if (!Array.isArray(this._journaux.get(membreId))) this._poserJournal(membreId, "chargement");
    const aJour = () => this._journaux.has(membreId) && this._lectures.get(membreId) === numero;
    try {
      const r = (await this.appel("etoiles/journal", { membre_id: membreId, limite: JOURNAL_LIMITE })) as {
        mouvements?: MouvementEtoiles[];
      } | null;
      if (aJour()) this._poserJournal(membreId, r?.mouvements ?? []);
    } catch {
      if (aJour()) this._poserJournal(membreId, "erreur");
    }
  }

  private _basculerJournal(membreId: string): void {
    if (this._journaux.has(membreId)) this._poserJournal(membreId, null);
    else void this._lireJournal(membreId);
  }

  private _formulaire(m: Membre, c: Correction) {
    const t = textes.parametres.tirelires;
    const dispo = this._dispo(m.id);
    const refus = this._refusLocal(c);
    return html`<div class="correction-etoiles" data-correction=${m.id}>
      <span class="ligne-correction">
        <span id="kf-lbl-correction-${m.id}" class="etiquette-champ">${t.montant}</span>
        <button type="button" class="bouton-icone" aria-label=${t.moins} @click=${() => this._ajuster(-1)}>
          −
        </button>
        <input
          type="number"
          class="champ nombre-option montant-correction"
          aria-labelledby="kf-lbl-correction-${m.id}"
          min=${-CORRECTION_MAX}
          max=${CORRECTION_MAX}
          step="1"
          .value=${live(String(c.montant))}
          @change=${(e: Event) => {
            const n = Number((e.target as HTMLInputElement).value);
            this._majCorrection({ montant: Number.isInteger(n) ? n : 0 });
          }}
        />
        <button type="button" class="bouton-icone" aria-label=${t.plus} @click=${() => this._ajuster(1)}>
          +
        </button>
        <output class="apercu-correction" aria-live="polite">${t.apercu(dispo, dispo + c.montant)}</output>
      </span>
      <label class="champ-fiche">
        <span>${t.motif}</span>
        <input
          class="champ motif-correction"
          maxlength=${MOTIF_MAX}
          placeholder=${t.motifExemple}
          .value=${live(c.motif)}
          @input=${(e: Event) => this._majCorrection({ motif: (e.target as HTMLInputElement).value })}
        />
      </label>
      ${refus && c.montant !== 0 ? html`<span class="erreur-champ" role="alert">${refus}</span>` : nothing}
      ${this._erreur ? html`<div class="bandeau erreur" role="alert">${this._erreur}</div>` : nothing}
      <div class="boutons">
        <span class="espace"></span>
        <button type="button" class="bouton" @click=${() => (this._correction = null)}>${t.annuler}</button>
        <button
          type="button"
          class="bouton primaire enregistrer-correction"
          ?disabled=${this._envoi || !this.ctx.actif || refus !== null}
          @click=${() => void this._enregistrer()}
        >
          ${t.enregistrer}
        </button>
      </div>
    </div>`;
  }

  private _journal(m: Membre) {
    const t = textes.parametres.tirelires;
    const j = this._journaux.get(m.id);
    if (j === undefined) return nothing;
    if (j === "chargement") return html`<p class="aide journal-etoiles">${t.chargement}</p>`;
    if (j === "erreur") return html`<p class="erreur-champ journal-etoiles" role="alert">${t.erreurJournal}</p>`;
    if (!j.length) return html`<p class="aide journal-etoiles">${t.aucun}</p>`;
    return html`<ol class="journal-etoiles" aria-label=${t.historiqueNom(m.prenom)}>
      ${j.map(
        (mvt) => html`<li data-type=${mvt.type}>
          <span class="date-journal">${formaterHorodatageCourt(mvt.le)}</span>
          <span class="texte-journal">${ligneJournal(mvt)}</span>
          <span class="mention">${auteurMouvement(mvt, this.ctx.etat)}</span>
        </li>`,
      )}
    </ol>`;
  }

  private _ligne(m: Membre) {
    const t = textes.parametres.tirelires;
    const compte = this.ctx.etat.etoiles.get(m.id);
    const dispo = disponibleAffiche(compte);
    const reserve = reserveAffiche(compte);
    const c = this._correction?.membreId === m.id ? this._correction : null;
    const journal = this._journaux.has(m.id);
    return html`<div class="ligne-param ligne-tirelire" data-membre=${m.id}>
        <kf-avatar .membre=${m} .taille=${36}></kf-avatar>
        <span class="nom-param">${m.prenom}</span>
        <span class="chiffres-tirelire">
          <strong class="dispo-tirelire"
            ><span aria-hidden="true">${t.disponible(dispo)}</span
            ><span class="visuellement-cache">${t.disponibleLong(dispo)}</span></strong
          >
          ${reserve ? html`<span class="mention">${t.reserve(reserve)}</span>` : nothing}
          <span class="mention">${t.semaine(semaineAffichee(compte, this.ctx.maintenant))}</span>
        </span>
        <button
          type="button"
          class="bouton petit corriger"
          aria-expanded=${c ? "true" : "false"}
          aria-label=${t.corrigerNom(m.prenom)}
          ?disabled=${!this.ctx.actif}
          @click=${() => this._corriger(m.id)}
        >
          ${t.corriger}
        </button>
        <button
          type="button"
          class="bouton petit historique"
          aria-expanded=${journal ? "true" : "false"}
          aria-label=${t.historiqueNom(m.prenom)}
          @click=${() => this._basculerJournal(m.id)}
        >
          ${journal ? t.masquer : t.historique}
        </button>
      </div>
      ${c ? this._formulaire(m, c) : nothing} ${this._journal(m)}`;
  }

  override render() {
    const t = textes.parametres.tirelires;
    const { membres, etoiles } = this.ctx.etat;
    const enfants = [...membres.values()].filter((m) => m.role === "enfant" || etoiles.has(m.id));
    if (!enfants.length) return nothing;
    const actifs = enfants.filter((m) => !m.archive);
    const archives = enfants.filter((m) => m.archive);
    const p = this.ctx.panneaux;
    const id = "param:tirelires";
    const contenu = html`<p class="aide">${t.aide}</p>
      ${actifs.map((m) => this._ligne(m))}
      ${archives.length
        ? html`<details class="tirelires-archives">
            <summary>${t.archives(archives.length)}</summary>
            ${archives.map((m) => this._ligne(m))}
          </details>`
        : nothing}`;
    return html`<section class="carte-param tirelires${classeRepliable(p, id)}" aria-labelledby="kf-param-tirelires">
      ${teteRepliable(p, {
        id,
        classe: "tete-param",
        titreId: "kf-param-tirelires",
        titre: t.titre,
        resume: actifs.map((m) => m.prenom).join(", "),
      })}
      ${contenuRepliable(p, id, contenu)}
    </section>`;
  }
}

definir("kf-param-etoiles", KfParamEtoiles);
