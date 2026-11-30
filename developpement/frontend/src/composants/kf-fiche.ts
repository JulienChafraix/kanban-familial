import { html, nothing } from "lit";
import type { TemplateResult } from "lit";
import { live } from "lit/directives/live.js";
import { styleMap } from "lit/directives/style-map.js";
import type { MessageErreur } from "../api/erreurs.ts";
import { codeErreur } from "../api/erreurs.ts";
import type { Nature, Priorite, Statut, Ticket } from "../api/types.ts";
import { STATUTS } from "../api/types.ts";
import { definir } from "../definir.ts";
import type { Brouillon, ChampFiche, ErreursFiche } from "../etat/fiche.ts";
import {
  ajouterEtiquettes,
  brouillonDepuisTicket,
  brouillonModifie,
  brouillonNouveau,
  champsCreation,
  changerProjet,
  choisirNature,
  difference,
  DESCRIPTION_MAX,
  erreursDepuisServeur,
  MOTIF_MAX,
  natureProposee,
  ORDRE_CHAMPS,
  suggestionsEtiquettes,
  TITRE_MAX,
  validerBrouillon,
  validerIdee,
} from "../etat/fiche.ts";
import { typePicto } from "../etat/picto.ts";
import { formaterHorodatageLong } from "../etat/temps.ts";
import { textes } from "../textes.ts";
import { COULEURS_COLONNES, couleurSure } from "../theme.ts";
import type { Contexte } from "./contexte.ts";
import { clicHorsDialogue, ouvrirDialogue } from "./dialogue.ts";
import { ElementLeger } from "./element-leger.ts";
import "./kf-avatar.ts";
import "./kf-confirmation-inline.ts";
import "./kf-icone.ts";
import "./kf-markdown.ts";
import "./kf-selecteur-picto.ts";

/**
 * Ce que la racine demande d'ouvrir. Le formulaire (complet ou simplifié) est
 * figé à l'ouverture : la racine ferme la fiche si les droits changent.
 */
export type DemandeFiche =
  | { mode: "creation"; statut: Statut; projet: string; simplifie: boolean }
  | { mode: "edition"; ticketId: string };

/** Commandes dont la fiche a besoin (le client du panneau). */
export interface ApiFiche {
  creer(champs: Record<string, unknown>): Promise<Ticket>;
  modifier(id: string, version: number, champs: Record<string, unknown>): Promise<Ticket>;
  valider(t: Ticket, nature?: Nature): Promise<Ticket>;
  ecarter(t: Ticket): Promise<Ticket>;
  archiver(t: Ticket): Promise<Ticket>;
  supprimer(t: Ticket): Promise<void>;
}

export type ConfirmationFiche = "ecarter" | "archiver" | "supprimer" | "abandonner";

/** Durée du message « Ton idée est partie ! » avant la fermeture. */
export const DUREE_SUCCES_MS = 3000;

const NATURES: readonly Nature[] = ["obligatoire", "coup_de_main"];
const PRIORITES: readonly Priorite[] = ["basse", "normale", "haute"];

const ICONE_FERMER = html`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"></path>
</svg>`;
const ICONE_REPETER = html`<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3M18 3v4h-4M6 21v-4h4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
</svg>`;

/** Fiche ticket (P1-d, 6.3 à 6.10) : création, édition, formulaire simplifié. */
export class KfFiche extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    demande: { attribute: false },
    ticket: { attribute: false },
    simplifie: { type: Boolean },
    aujourdhui: { type: String },
    ouvrirIcones: { type: Boolean },
    _brouillon: { state: true },
    _erreurs: { state: true },
    _global: { state: true },
    _envoi: { state: true },
    _confirmation: { state: true },
    _conflit: { state: true },
    _onglet: { state: true },
    _saisieEtiquette: { state: true },
    _texteSauve: { state: true },
    _succes: { state: true },
    _choixIdee: { state: true },
  };

  declare ctx: Contexte;
  declare demande: DemandeFiche;
  /** État actuel du ticket édité (undefined : archivé ou supprimé ailleurs). */
  declare ticket: Ticket | undefined;
  /** Formulaire simplifié d'idée (enfant, tablette avec un enfant choisi). */
  declare simplifie: boolean;
  declare aujourdhui: string;
  declare ouvrirIcones: boolean;
  declare _brouillon: Brouillon | null;
  declare _erreurs: ErreursFiche;
  declare _global: MessageErreur | null;
  declare _envoi: boolean;
  declare _confirmation: ConfirmationFiche | null;
  declare _conflit: "ailleurs" | "refus" | null;
  declare _onglet: "ecrire" | "apercu";
  declare _saisieEtiquette: string;
  declare _texteSauve: string | null;
  declare _succes: string | null;
  declare _choixIdee: "idee" | "moi";

  api: ApiFiche | null = null;
  surFermer: () => void = () => undefined;
  /** Ticket tel qu'il était à l'ouverture (ou au dernier « Recharger »). */
  private _origine: Ticket | null = null;
  /** Brouillon à l'ouverture (ou au dernier « Recharger ») : changements en cours. */
  private _initial: Brouillon | null = null;
  private _minuterieSucces: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    super();
    this.ticket = undefined;
    this.simplifie = false;
    this.aujourdhui = "";
    this.ouvrirIcones = false;
    this._brouillon = null;
    this._erreurs = {};
    this._global = null;
    this._envoi = false;
    this._confirmation = null;
    this._conflit = null;
    this._onglet = "ecrire";
    this._saisieEtiquette = "";
    this._texteSauve = null;
    this._succes = null;
    this._choixIdee = "idee";
  }

  /** Confirmation ouverte d'emblée (page de démonstration). */
  set confirmationInitiale(valeur: ConfirmationFiche | null) {
    this._confirmation = valeur;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this._minuterieSucces !== null) clearTimeout(this._minuterieSucces);
    this._minuterieSucces = null;
  }

  /**
   * Fermeture à la réponse d'un envoi : rien si la fiche a déjà été fermée
   * (détachée) entre-temps, pour ne pas fermer la fiche ouverte depuis.
   */
  private _fermerApresEnvoi(): void {
    if (this.isConnected) this.surFermer();
  }

  protected override willUpdate(): void {
    if (!this._brouillon) {
      const d = this.demande;
      if (d.mode === "edition" && this.ticket) {
        this._origine = this.ticket;
        this._brouillon = brouillonDepuisTicket(this.ticket, this.ctx.etat);
        this._initial = this._brouillon;
      } else if (d.mode === "creation") {
        this._brouillon = brouillonNouveau(this.ctx.etat, d.statut, d.projet);
        this._initial = this._brouillon;
        this._choixIdee =
          d.statut === "a_faire" && this.ctx.etat.reglages.enfants_creent_directement
            ? "moi"
            : "idee";
      }
    }
    // Ticket changé ailleurs pendant l'édition : bandeau non bloquant. Une
    // version reçue pendant un envoi est ignorée : le serveur publie
    // l'événement de notre propre écriture avant d'en rendre le résultat, qui
    // recale l'origine. Une version plus récente encore est vue à la fin de
    // l'envoi (_envoi repasse à faux et relance cette comparaison).
    const o = this._origine;
    if (o && this.ticket && !this._envoi && this.ticket.version > o.version && this._conflit === null) {
      this._conflit = "ailleurs";
    }
  }

  protected override firstUpdated(): void {
    ouvrirDialogue(this.querySelector("dialog"));
    this.querySelector<HTMLInputElement>("input[name=titre]")?.focus();
  }

  // ------------------------------------------------------------------
  // Brouillon

  private get _b(): Brouillon {
    return this._brouillon as Brouillon;
  }

  private _maj(changements: Partial<Brouillon>): void {
    this._brouillon = { ...this._b, ...changements };
    const effaces = Object.keys(changements);
    if (effaces.length && Object.keys(this._erreurs).length) {
      const erreurs = { ...this._erreurs };
      const correspondance: Record<string, ChampFiche> = {
        statut: "colonne",
        echeanceDate: "echeance",
        echeanceHeure: "heure",
        relance: "relance",
        groupe: "assignes",
      };
      for (const cle of effaces) delete erreurs[(correspondance[cle] ?? cle) as ChampFiche];
      this._erreurs = erreurs;
    }
  }

  private get _disparu(): boolean {
    return this.demande.mode === "edition" && !this.ticket;
  }

  private _fermer = (e?: Event): void => {
    e?.preventDefault();
    this.surFermer();
  };

  /** Changements non enregistrés (brouillon ou étiquette en cours de saisie). */
  private get _modifie(): boolean {
    if (this._succes || !this._initial || !this._brouillon) return false;
    return brouillonModifie(this._initial, this._brouillon) || this._saisieEtiquette.trim() !== "";
  }

  /**
   * Échap ou clic sur le fond : la fiche se ferme, sauf s'il y a des
   * changements ; on demande alors dans la page « Abandonner les changements ? »
   * (jamais window.confirm).
   */
  private _fermerSiRienAPerdre(): void {
    if (this._modifie) this._confirmation = "abandonner";
    else this.surFermer();
  }

  private _surAnnulation = (e: Event): void => {
    // Échap : ferme d'abord la confirmation, puis la fiche.
    e.preventDefault();
    if (this._confirmation) this._confirmation = null;
    else this._fermerSiRienAPerdre();
  };

  private async _focusErreur(): Promise<void> {
    await this.updateComplete;
    const premier = ORDRE_CHAMPS.find((c) => this._erreurs[c]);
    if (!premier) {
      this.querySelector<HTMLElement>(".erreur-globale")?.focus();
      return;
    }
    this.querySelector<HTMLElement>(`[data-champ="${premier}"]`)?.focus();
  }

  private _echec(erreur: unknown): void {
    if (codeErreur(erreur) === "version_conflict") {
      this._conflit = "refus";
      this._global = null;
      return;
    }
    const { champs, global } = erreursDepuisServeur(erreur);
    this._erreurs = champs;
    this._global = global;
    void this._focusErreur();
  }

  // ------------------------------------------------------------------
  // Envois

  private async _executer(action: () => Promise<unknown>): Promise<boolean> {
    if (!this.api || this._envoi) return false;
    this._envoi = true;
    this._global = null;
    try {
      await action();
      return true;
    } catch (erreur) {
      this._echec(erreur);
      return false;
    } finally {
      this._envoi = false;
    }
  }

  private async _enregistrer(e?: Event): Promise<void> {
    e?.preventDefault();
    const api = this.api;
    if (!api || this._disparu) return;
    const b = this._b;
    const erreurs = this.simplifie ? validerIdee(b) : validerBrouillon(b, this._origine?.picto ?? null);
    this._erreurs = erreurs;
    if (Object.keys(erreurs).length) {
      void this._focusErreur();
      return;
    }
    if (this.simplifie) {
      const moi = this.ctx.acteur.membreId;
      const direct = this.ctx.etat.reglages.enfants_creent_directement && this._choixIdee === "moi";
      const champs: Record<string, unknown> = {
        titre: b.titre.trim(),
        projet: b.projet,
        statut: direct ? "a_faire" : "idee",
      };
      if (direct && moi) champs.assignes = [moi];
      if (b.picto) champs.picto = b.picto;
      if (await this._executer(() => api.creer(champs))) {
        // Fiche fermée pendant l'envoi : ni message ni minuterie (rien ne
        // l'annulerait plus au détachement).
        if (!this.isConnected) return;
        this._succes = direct ? textes.fiche.ticketCree : textes.fiche.ideePartie;
        this._minuterieSucces = setTimeout(() => {
          this._minuterieSucces = null;
          this._fermerApresEnvoi();
        }, DUREE_SUCCES_MS);
      }
      return;
    }
    if (this.demande.mode === "creation") {
      if (await this._executer(() => api.creer(champsCreation(b)))) this._fermerApresEnvoi();
      return;
    }
    const origine = this._origine as Ticket;
    const diff = difference(origine, b);
    if (!Object.keys(diff).length) {
      this.surFermer();
      return;
    }
    if (await this._executer(() => api.modifier(origine.id, origine.version, diff))) {
      this._fermerApresEnvoi();
    }
  }

  /** Valider une idée : la différence d'abord, puis ticket/valider. */
  private async _valider(): Promise<void> {
    const api = this.api;
    const origine = this._origine;
    if (!api || !origine || this._disparu) return;
    const b = this._b;
    const erreurs = validerBrouillon(b, origine.picto);
    this._erreurs = erreurs;
    if (Object.keys(erreurs).length) {
      void this._focusErreur();
      return;
    }
    const ok = await this._executer(async () => {
      const diff = difference(origine, b, { sansNature: true });
      let courant = origine;
      if (Object.keys(diff).length) {
        courant = await api.modifier(origine.id, origine.version, diff);
        // La différence est enregistrée : un nouvel essai ne la renvoie pas.
        // Le résultat est la version la plus récente connue : l'origine y est
        // recalée et un bandeau « modifié ailleurs » n'a plus lieu d'être.
        this._origine = courant;
        if (this._conflit === "ailleurs") this._conflit = null;
      }
      await api.valider(courant, b.natureTouchee ? b.nature : undefined);
    });
    if (ok) this._fermerApresEnvoi();
  }

  private async _confirmer(): Promise<void> {
    const api = this.api;
    const origine = this._origine;
    const action = this._confirmation;
    if (!api || !origine || !action || action === "abandonner") return;
    const ok = await this._executer(() =>
      action === "ecarter"
        ? api.ecarter(origine)
        : action === "archiver"
          ? api.archiver(origine)
          : api.supprimer(origine),
    );
    this._confirmation = null;
    if (ok) this._fermerApresEnvoi();
  }

  /** Reprend l'état actuel du ticket, sans rien envoyer. */
  private _recharger(): void {
    const t = this.ticket;
    if (!t) return;
    const saisie = this._b.description;
    const avant = this._origine?.description ?? "";
    this._texteSauve = saisie !== avant && saisie !== t.description ? saisie : null;
    this._origine = t;
    this._brouillon = brouillonDepuisTicket(t, this.ctx.etat);
    this._initial = this._brouillon;
    this._conflit = null;
    this._erreurs = {};
    this._global = null;
  }

  private _ajouterEtiquettes(): void {
    if (!this._saisieEtiquette.trim()) return;
    this._maj({ etiquettes: ajouterEtiquettes(this._b.etiquettes, this._saisieEtiquette) });
    this._saisieEtiquette = "";
  }

  // ------------------------------------------------------------------
  // Rendu des champs

  private _aria(champ: ChampFiche) {
    const erreur = this._erreurs[champ];
    return {
      invalide: erreur ? "true" : "false",
      decrit: erreur ? `kf-fiche-erreur-${champ}` : undefined,
    };
  }

  private _erreur(champ: ChampFiche) {
    const erreur = this._erreurs[champ];
    return erreur
      ? html`<span class="erreur-champ" id="kf-fiche-erreur-${champ}">${erreur}</span>`
      : nothing;
  }

  private _pictoGrand() {
    const p = this._b.picto;
    const type = typePicto(p);
    if (!p || !type) return nothing;
    return html`<span class="picto-grand" role="img" aria-label=${textes.fiche.pictoChoisi}
      >${type === "emoji" ? p : html`<kf-icone .icone=${p} .repli=${p.slice(4)}></kf-icone>`}</span
    >`;
  }

  private _champTitre(): TemplateResult {
    const a = this._aria("titre");
    return html`<div class="champ-fiche">
      <label for="kf-fiche-titre">${textes.fiche.titre}</label>
      <div class="ligne-titre">
        ${this._pictoGrand()}
        <input
          id="kf-fiche-titre"
          name="titre"
          data-champ="titre"
          class="champ"
          maxlength=${TITRE_MAX}
          required
          placeholder=${textes.fiche.titreExemple}
          aria-invalid=${a.invalide}
          aria-describedby=${a.decrit ?? nothing}
          .value=${live(this._b.titre)}
          @input=${(e: Event) => this._maj({ titre: (e.target as HTMLInputElement).value })}
        />
      </div>
      ${this._erreur("titre")}
    </div>`;
  }

  private _champProjet(desactive: boolean): TemplateResult {
    const { etat } = this.ctx;
    const b = this._b;
    const projets = [...etat.projets.values()].filter((p) => !p.archive || p.id === b.projet);
    const a = this._aria("projet");
    return html`<div class="champ-fiche">
      <label for="kf-fiche-projet">${textes.fiche.projet}</label>
      <select
        id="kf-fiche-projet"
        data-champ="projet"
        class="champ"
        ?disabled=${desactive}
        aria-invalid=${a.invalide}
        aria-describedby=${a.decrit ?? nothing}
        .value=${live(b.projet)}
        @change=${(e: Event) => {
          this._brouillon = changerProjet(this._b, (e.target as HTMLSelectElement).value, etat);
        }}
      >
        ${projets.map(
          (p) => html`<option value=${p.id} ?selected=${p.id === b.projet}>
            ${p.nom}${p.archive ? ` (${textes.fiche.archive})` : ""}
          </option>`,
        )}
      </select>
      ${this._erreur("projet")}
    </div>`;
  }

  private _radios<T extends string>(
    id: string,
    libelle: string | TemplateResult,
    valeurs: readonly T[],
    courante: T,
    rendu: (v: T) => unknown,
    choisir: (v: T) => void,
    champ: ChampFiche,
  ): TemplateResult {
    const a = this._aria(champ);
    return html`<div class="champ-fiche">
      <span id=${id} class="etiquette-champ">${libelle}</span>
      <div
        class="segment-fiche"
        role="radiogroup"
        aria-labelledby=${id}
        aria-invalid=${a.invalide}
        aria-describedby=${a.decrit ?? nothing}
      >
        ${valeurs.map(
          (v, i) => html`<button
            type="button"
            role="radio"
            data-valeur=${v}
            data-champ=${i === 0 ? champ : nothing}
            aria-checked=${v === courante ? "true" : "false"}
            ?disabled=${this._envoi}
            @click=${() => choisir(v)}
          >
            ${rendu(v)}
          </button>`,
        )}
      </div>
      ${this._erreur(champ)}
    </div>`;
  }

  private _champAttente(): TemplateResult {
    const b = this._b;
    const motif = this._aria("motif");
    const relance = this._aria("relance");
    return html`<div class="rang-fiche">
      <div class="champ-fiche large">
        <label for="kf-fiche-motif">${textes.fiche.motif}</label>
        <input
          id="kf-fiche-motif"
          data-champ="motif"
          class="champ"
          maxlength=${MOTIF_MAX}
          placeholder=${textes.fiche.motifExemple}
          aria-invalid=${motif.invalide}
          aria-describedby=${motif.decrit ?? nothing}
          .value=${live(b.motif)}
          @input=${(e: Event) => this._maj({ motif: (e.target as HTMLInputElement).value })}
        />
        ${this._erreur("motif")}
      </div>
      <div class="champ-fiche">
        <label for="kf-fiche-relance">${textes.fiche.relance}</label>
        <input
          id="kf-fiche-relance"
          data-champ="relance"
          class="champ"
          type="date"
          min=${this.aujourdhui || nothing}
          aria-invalid=${relance.invalide}
          aria-describedby=${relance.decrit ?? nothing}
          .value=${live(b.relance)}
          @input=${(e: Event) => this._maj({ relance: (e.target as HTMLInputElement).value })}
        />
        ${this._erreur("relance")}
      </div>
    </div>`;
  }

  private _champAssignes(): TemplateResult {
    const { etat } = this.ctx;
    const b = this._b;
    const a = this._aria("assignes");
    return html`<div class="champ-fiche">
      <span id="kf-fiche-lbl-qui" class="etiquette-champ">${textes.fiche.assignes}</span>
      <div
        class="groupe-puces"
        role="group"
        aria-labelledby="kf-fiche-lbl-qui"
        aria-invalid=${a.invalide}
        aria-describedby=${a.decrit ?? nothing}
      >
        ${[...etat.membres.values()]
          // P2-a : un archivé n'est proposé que s'il est déjà assigné (retirable).
          .filter((m) => !m.archive || b.assignes.includes(m.id))
          .map((m, i) => {
          const choisi = b.assignes.includes(m.id);
          return html`<button
            type="button"
            class="puce membre"
            data-membre=${m.id}
            data-champ=${i === 0 ? "assignes" : nothing}
            aria-pressed=${choisi ? "true" : "false"}
            @click=${() =>
              this._maj({
                assignes: this._b.assignes.includes(m.id)
                  ? this._b.assignes.filter((x) => x !== m.id)
                  : [...this._b.assignes, m.id],
              })}
          >
            <kf-avatar .membre=${m} .taille=${24}></kf-avatar>${m.archive ? textes.archives.mention(m.prenom) : m.prenom}
          </button>`;
        })}
        <span class="mention ou-groupe">${textes.fiche.ouGroupe}</span>
        ${[...etat.groupes.values()]
          .filter((g) => !g.archive || b.groupe === g.id)
          .map((g) => {
          const choisi = b.groupe === g.id;
          return html`<button
            type="button"
            class="puce"
            data-groupe=${g.id}
            aria-pressed=${choisi ? "true" : "false"}
            @click=${() => this._maj({ groupe: this._b.groupe === g.id ? null : g.id })}
          >
            ${g.archive ? textes.archives.mention(g.nom) : g.nom}
          </button>`;
        })}
      </div>
      ${this._erreur("assignes")}
    </div>`;
  }

  private _champEcheance(): TemplateResult {
    const b = this._b;
    const date = this._aria("echeance");
    const heure = this._aria("heure");
    return html`<div class="champ-fiche">
      <label for="kf-fiche-echeance">${textes.fiche.echeance}</label>
      <div class="ligne-echeance">
        <input
          id="kf-fiche-echeance"
          data-champ="echeance"
          class="champ"
          type="date"
          aria-invalid=${date.invalide}
          aria-describedby=${date.decrit ?? nothing}
          .value=${live(b.echeanceDate)}
          @input=${(e: Event) => {
            const valeur = (e.target as HTMLInputElement).value;
            this._maj(valeur ? { echeanceDate: valeur } : { echeanceDate: "", echeanceHeure: "" });
          }}
        />
        <input
          data-champ="heure"
          class="champ"
          type="time"
          aria-label=${textes.fiche.heure}
          ?disabled=${!b.echeanceDate && !b.echeanceHeure}
          aria-invalid=${heure.invalide}
          aria-describedby=${heure.decrit ?? nothing}
          .value=${live(b.echeanceHeure)}
          @input=${(e: Event) => this._maj({ echeanceHeure: (e.target as HTMLInputElement).value })}
        />
      </div>
      ${this._erreur("echeance")} ${this._erreur("heure")}
    </div>`;
  }

  private _champNature(): TemplateResult {
    const { etat } = this.ctx;
    const b = this._b;
    const nature = natureProposee(b, etat);
    const projet = etat.projets.get(b.projet);
    const idee = this.demande.mode === "edition" && this._origine?.statut === "idee";
    const aide =
      this.demande.mode === "creation"
        ? textes.fiche.natureProjet(
            projet?.nom ?? "",
            textes.natures[projet?.nature_par_defaut ?? "coup_de_main"],
          )
        : idee && !b.natureTouchee
          ? textes.fiche.natureIdee
          : textes.fiche.natureTicket;
    return html`${this._radios(
        "kf-fiche-lbl-nature",
        html`${textes.fiche.nature} <span class="aide">· ${textes.fiche.natureAide}</span>`,
        NATURES,
        nature,
        (n) => (n === "coup_de_main" ? textes.natures.coupDeMainEtoile : textes.natures.obligatoire),
        (n) => (this._brouillon = choisirNature(this._b, n)),
        "nature",
      )}
      <span class="aide aide-nature">${aide}</span>`;
  }

  private _champDescription(): TemplateResult {
    const b = this._b;
    const a = this._aria("description");
    return html`<div class="champ-fiche">
      <div class="tete-description">
        <label for="kf-fiche-description">${textes.fiche.description}</label>
        <div class="onglets-description" role="tablist">
          ${(["ecrire", "apercu"] as const).map(
            (o) => html`<button
              type="button"
              role="tab"
              aria-selected=${this._onglet === o ? "true" : "false"}
              @click=${() => (this._onglet = o)}
            >
              ${o === "ecrire" ? textes.fiche.ecrire : textes.fiche.apercu}
            </button>`,
          )}
        </div>
      </div>
      ${this._onglet === "ecrire"
        ? html`<textarea
            id="kf-fiche-description"
            data-champ="description"
            class="champ"
            rows="4"
            maxlength=${DESCRIPTION_MAX}
            aria-invalid=${a.invalide}
            aria-describedby=${a.decrit ?? nothing}
            .value=${live(b.description)}
            @input=${(e: Event) => this._maj({ description: (e.target as HTMLTextAreaElement).value })}
          ></textarea>`
        : html`<div class="description apercu-markdown" role="tabpanel">
            ${b.description.trim()
              ? html`<kf-markdown .texte=${b.description}></kf-markdown>`
              : html`<span class="mention">${textes.fiche.apercuVide}</span>`}
          </div>`}
      ${this._texteSauve !== null
        ? html`<div class="texte-sauve">
            <span class="etiquette-champ">${textes.fiche.votreTexte}</span>
            <textarea class="champ" readonly rows="3" .value=${this._texteSauve}></textarea>
          </div>`
        : nothing}
      ${this._erreur("description")}
    </div>`;
  }

  private _champEtiquettes(): TemplateResult {
    const b = this._b;
    const a = this._aria("etiquettes");
    const suggestions = suggestionsEtiquettes(this.ctx.etat).filter((s) => !b.etiquettes.includes(s));
    return html`<div class="champ-fiche">
      <label for="kf-fiche-etiquette" class="etiquette-champ">${textes.fiche.etiquettes}</label>
      <div class="groupe-puces etiquettes">
        ${b.etiquettes.map(
          (e) => html`<span class="puce-etiquette"
            >${e}<button
              type="button"
              class="retirer"
              aria-label=${textes.fiche.retirerEtiquette(e)}
              @click=${() => this._maj({ etiquettes: this._b.etiquettes.filter((x) => x !== e) })}
            >
              ×
            </button></span
          >`,
        )}
        <input
          id="kf-fiche-etiquette"
          data-champ="etiquettes"
          class="champ etiquette"
          list="kf-fiche-suggestions"
          placeholder=${textes.fiche.nouvelleEtiquette}
          aria-invalid=${a.invalide}
          aria-describedby=${a.decrit ?? nothing}
          .value=${live(this._saisieEtiquette)}
          @input=${(e: Event) => {
            const valeur = (e.target as HTMLInputElement).value;
            if (valeur.includes(",")) {
              this._saisieEtiquette = valeur;
              this._ajouterEtiquettes();
            } else {
              this._saisieEtiquette = valeur;
            }
          }}
          @keydown=${(e: KeyboardEvent) => {
            if (e.key === "Enter") {
              e.preventDefault();
              this._ajouterEtiquettes();
            }
          }}
        />
        <datalist id="kf-fiche-suggestions">
          ${suggestions.map((s) => html`<option value=${s}></option>`)}
        </datalist>
        <button type="button" class="bouton petit" @click=${() => this._ajouterEtiquettes()}>
          ${textes.fiche.ajouterEtiquette}
        </button>
      </div>
      ${this._erreur("etiquettes")}
    </div>`;
  }

  private _repeter(): TemplateResult {
    return html`<div class="champ-fiche">
      <span id="kf-fiche-lbl-repeter" class="etiquette-champ">${textes.fiche.repeter}</span>
      <div class="ligne-repeter">
        <button
          type="button"
          class="bouton petit repeter"
          aria-disabled="true"
          aria-describedby="kf-fiche-lbl-repeter"
          @click=${(e: Event) => e.preventDefault()}
        >
          ${ICONE_REPETER}${textes.fiche.uneFois}
        </button>
        <span class="badge-bientot">${textes.fiche.bientot}</span>
        <span class="aide">${textes.fiche.repeterAide}</span>
      </div>
    </div>`;
  }

  private _historique() {
    const t = this._origine;
    if (!t) return nothing;
    const auteur = t.cree_par ? (this.ctx.etat.membres.get(t.cree_par)?.prenom ?? null) : null;
    return html`<p class="historique">
      ${textes.fiche.historique(
        auteur,
        formaterHorodatageLong(t.cree_le),
        formaterHorodatageLong(t.maj_le),
        Boolean(t.cree_par_systeme),
      )}
    </p>`;
  }

  private _bandeaux() {
    const parts = [];
    if (this._disparu) {
      parts.push(html`<div class="bandeau erreur" role="alert">${textes.fiche.disparu}</div>`);
    } else if (this._conflit) {
      parts.push(html`<div class="bandeau alerte conflit-fiche" role="alert">
        <span
          >${textes.fiche.modifieAilleurs}
          ${this._conflit === "refus" ? html`<strong>${textes.fiche.nonEnregistre}</strong>` : nothing}</span
        >
        <button type="button" class="bouton primaire" @click=${() => this._recharger()}>
          ${textes.fiche.recharger}
        </button>
      </div>`);
    }
    if (this._global) {
      parts.push(html`<div class="bandeau erreur erreur-globale" role="alert" tabindex="-1">
        <strong>${this._global.titre}</strong> ${this._global.texte}
      </div>`);
    }
    return parts;
  }

  private _pied(): TemplateResult {
    const c = this._confirmation;
    if (c) {
      const t = textes.fiche.confirmer;
      const [texte, libelle] =
        c === "ecarter"
          ? [t.ecarter, t.boutonEcarter]
          : c === "archiver"
            ? [t.archiver, t.boutonArchiver]
            : c === "abandonner"
              ? [t.abandonner, t.boutonAbandonner]
              : [t.supprimer, t.boutonSupprimer];
      return html`<div class="fiche-pied">
        <kf-confirmation-inline
          .texte=${texte}
          .libelle=${libelle}
          .danger=${c === "supprimer" || c === "abandonner"}
          .occupe=${this._envoi}
          .surConfirmer=${() => (c === "abandonner" ? this.surFermer() : void this._confirmer())}
          .surAnnuler=${() => (this._confirmation = null)}
        ></kf-confirmation-inline>
      </div>`;
    }
    const edition = this.demande.mode === "edition" && !this.simplifie;
    const idee = edition && this._origine?.statut === "idee";
    const bloque = this._envoi || !this.ctx.actif;
    const disparu = this._disparu;
    return html`<div class="fiche-pied">
      ${edition && !disparu
        ? html`<button
              type="button"
              class="bouton texte-erreur"
              ?disabled=${bloque}
              @click=${() => (this._confirmation = "supprimer")}
            >
              ${textes.fiche.supprimer}
            </button>
            ${idee
              ? html`<button
                  type="button"
                  class="bouton"
                  ?disabled=${bloque}
                  @click=${() => (this._confirmation = "ecarter")}
                >
                  ${textes.fiche.ecarter}
                </button>`
              : html`<button
                  type="button"
                  class="bouton"
                  ?disabled=${bloque}
                  @click=${() => (this._confirmation = "archiver")}
                >
                  ${textes.fiche.archiver}
                </button>`}`
        : nothing}
      <span class="espace"></span>
      <button type="button" class="bouton annuler" @click=${this._fermer}>
        ${disparu ? textes.actions.fermer : textes.fiche.annuler}
      </button>
      ${idee && !disparu
        ? html`<button type="button" class="bouton succes" ?disabled=${bloque} @click=${() => void this._valider()}>
            ${textes.fiche.valider}
          </button>`
        : nothing}
      ${disparu
        ? nothing
        : html`<button type="submit" class="bouton primaire enregistrer" ?disabled=${bloque}>
            ${this._envoi ? textes.fiche.envoi : textes.fiche.enregistrer}
          </button>`}
    </div>`;
  }

  private _corpsComplet(): TemplateResult {
    const b = this._b;
    return html`${this._champTitre()}
    ${this._radios(
      "kf-fiche-lbl-colonne",
      textes.fiche.colonne,
      STATUTS,
      b.statut,
      (s) => html`<span class="pastille" style=${styleMap({ background: COULEURS_COLONNES[s] })}></span
        >${textes.colonnes[s]}`,
      (s) => this._maj({ statut: s }),
      "colonne",
    )}
    ${b.statut === "en_attente" ? this._champAttente() : nothing} ${this._champAssignes()}
    <div class="rang-fiche trois">
      ${this._champProjet(false)} ${this._champEcheance()}
      ${this._radios(
        "kf-fiche-lbl-priorite",
        textes.fiche.priorite,
        PRIORITES,
        b.priorite,
        (p) => textes.apercu.priorites[p],
        (p) => this._maj({ priorite: p }),
        "priorite",
      )}
    </div>
    <div class="champ-fiche bloc-nature">${this._champNature()}</div>
    <kf-selecteur-picto
      .valeur=${b.picto}
      .origine=${this._origine?.picto ?? null}
      .ouvert=${this.ouvrirIcones}
      .erreur=${this._erreurs.picto ?? ""}
      .surChoisir=${(p: string | null) => this._maj({ picto: p })}
    ></kf-selecteur-picto>
    ${this._repeter()} ${this._champDescription()} ${this._champEtiquettes()}
    ${this.demande.mode === "edition" ? this._historique() : nothing}`;
  }

  private _corpsSimplifie(): TemplateResult {
    const direct = this.ctx.etat.reglages.enfants_creent_directement;
    return html`${this._champTitre()} ${this._champProjet(false)}
      <kf-selecteur-picto
        .valeur=${this._b.picto}
        .ouvert=${this.ouvrirIcones}
        .erreur=${this._erreurs.picto ?? ""}
        .surChoisir=${(p: string | null) => this._maj({ picto: p })}
      ></kf-selecteur-picto>
      ${direct
        ? html`<div class="champ-fiche">
            <span id="kf-fiche-lbl-choix" class="etiquette-champ">${textes.fiche.choixIdee}</span>
            <div class="segment-fiche" role="radiogroup" aria-labelledby="kf-fiche-lbl-choix">
              ${(["idee", "moi"] as const).map(
                (c) => html`<button
                  type="button"
                  role="radio"
                  data-valeur=${c}
                  aria-checked=${this._choixIdee === c ? "true" : "false"}
                  @click=${() => (this._choixIdee = c)}
                >
                  ${c === "idee" ? textes.fiche.cestUneIdee : textes.fiche.jeMenOccupe}
                </button>`,
              )}
            </div>
          </div>`
        : nothing}`;
  }

  private _titreFiche(): string {
    if (this.simplifie) {
      const direct =
        this.ctx.etat.reglages.enfants_creent_directement &&
        this.demande.mode === "creation" &&
        this.demande.statut === "a_faire";
      return direct ? textes.creation.nouveauTicket : textes.creation.jaiUneIdee;
    }
    return this.demande.mode === "creation" ? textes.creation.nouveauTicket : textes.fiche.titreFiche;
  }

  override render() {
    if (!this._brouillon) return nothing;
    const projet = this.ctx.etat.projets.get(this._b.projet);
    const classes = ["fiche", this.ctx.etroit ? "plein-ecran" : "", this.simplifie ? "simplifiee" : ""]
      .filter(Boolean)
      .join(" ");
    return html`<dialog
      class=${classes}
      aria-labelledby="kf-fiche-titre"
      @cancel=${this._surAnnulation}
      @click=${(e: MouseEvent) => clicHorsDialogue(e) && !this._confirmation && this._fermerSiRienAPerdre()}
    >
      <form class="fiche-form" novalidate @submit=${(e: Event) => void this._enregistrer(e)}>
        <div class="fiche-tete">
          <span class="projet-fiche"
            ><span class="pastille" style=${styleMap({ background: couleurSure(projet?.couleur) })}></span
            >${projet?.nom ?? ""}</span
          >
          <h2 id="kf-fiche-titre">${projet ? "· " : ""}${this._titreFiche()}</h2>
          <button type="button" class="bouton-icone fermer" aria-label=${textes.fiche.fermer} @click=${this._fermer}>
            ${ICONE_FERMER}
          </button>
        </div>
        ${this._succes
          ? html`<div class="fiche-corps"><p class="succes-idee" role="status">${this._succes}</p></div>`
          : html`<div class="fiche-corps">
                ${this._bandeaux()} ${this.simplifie ? this._corpsSimplifie() : this._corpsComplet()}
              </div>
              ${this._pied()}`}
      </form>
    </dialog>`;
  }
}

definir("kf-fiche", KfFiche);
