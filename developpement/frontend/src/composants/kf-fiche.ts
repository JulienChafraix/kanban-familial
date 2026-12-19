import { html, nothing } from "lit";
import type { TemplateResult } from "lit";
import { live } from "lit/directives/live.js";
import { styleMap } from "lit/directives/style-map.js";
import type { MessageErreur } from "../api/erreurs.ts";
import { codeErreur } from "../api/erreurs.ts";
import type {
  ApercuRecurrence,
  Nature,
  Priorite,
  Recurrence,
  ResultatRecurrence,
  Statut,
  Ticket,
} from "../api/types.ts";
import { STATUTS } from "../api/types.ts";
import { definir } from "../definir.ts";
import type { Brouillon, ChampFiche, ErreursFiche } from "../etat/fiche.ts";
import type { BrouillonRecurrence, ErreursRepeter } from "../etat/recurrence.ts";
import {
  apparitionDe,
  brouillonDepuisModele,
  brouillonDepuisRegle,
  brouillonRecurrenceNouveau,
  carteARetirer,
  datesChangent,
  champsCreationRegle,
  choisirFrequence,
  datePrevue,
  differenceRegle,
  erreursRegleDepuisServeur,
  heureApparitionDe,
  modeleDepuisFiche,
  modeleEdite,
  prochaineDeCarte,
  prochaineEnClair,
  quiPrevu,
  regleAttend,
  rythmeChange,
  validerRecurrence,
} from "../etat/recurrence.ts";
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
import { formaterHorodatageCourt, formaterHorodatageLong } from "../etat/temps.ts";
import { enfantsEnAttente, estAVerifier, estRefuse, motDuParent } from "../etat/verification.ts";
import { textes } from "../textes.ts";
import { COULEURS_COLONNES, couleurSure } from "../theme.ts";
import type { Contexte } from "./contexte.ts";
import { clicHorsDialogue, ouvrirDialogue } from "./dialogue.ts";
import { ElementLeger } from "./element-leger.ts";
import { etoile, etoileAttente } from "./icones-enfants.ts";
import type { SituationRepeter } from "./kf-repeter.ts";
import { ICONE_REPETER } from "./kf-repeter.ts";
import "./kf-avatar.ts";
import "./kf-confirmation-inline.ts";
import "./kf-icone.ts";
import "./kf-markdown.ts";
import "./kf-repeter.ts";
import "./kf-selecteur-picto.ts";

/**
 * Ce que la racine demande d'ouvrir. Le formulaire (complet ou simplifié) est
 * figé à l'ouverture : la racine ferme la fiche si les droits changent.
 */
export type DemandeFiche =
  | { mode: "creation"; statut: Statut; projet: string; simplifie: boolean }
  | { mode: "edition"; ticketId: string }
  /** P3-i (Q5) : la règle seule, ouverte depuis les Paramètres (parents). */
  | { mode: "regle"; recurrenceId: string };

/** Commandes dont la fiche a besoin (le client du panneau). */
export interface ApiFiche {
  creer(champs: Record<string, unknown>): Promise<Ticket>;
  modifier(id: string, version: number, champs: Record<string, unknown>): Promise<Ticket>;
  valider(t: Ticket, nature?: Nature): Promise<Ticket>;
  ecarter(t: Ticket): Promise<Ticket>;
  archiver(t: Ticket): Promise<Ticket>;
  supprimer(t: Ticket): Promise<void>;
  /** P3-a : tâches récurrentes. */
  creerRecurrence(champs: Record<string, unknown>): Promise<ResultatRecurrence>;
  modifierRecurrence(
    id: string,
    version: number,
    champs: Record<string, unknown>,
  ): Promise<ResultatRecurrence>;
  activerRecurrence(id: string, version: number, active: boolean): Promise<ResultatRecurrence>;
  apercuRecurrence(champs: Record<string, unknown>): Promise<ApercuRecurrence>;
}

export type ConfirmationFiche = "ecarter" | "archiver" | "supprimer" | "abandonner" | "arreter";

/** Durée du message « Ton idée est partie ! » avant la fermeture. */
export const DUREE_SUCCES_MS = 3000;

const NATURES: readonly Nature[] = ["obligatoire", "coup_de_main"];
const PRIORITES: readonly Priorite[] = ["basse", "normale", "haute"];

const ICONE_FERMER = html`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"></path>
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
    _regle: { state: true },
    _erreursRepeter: { state: true },
    _recalculer: { state: true },
    _apercuRegle: { state: true },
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
  /** P3-a : brouillon de la section « Répéter ». */
  declare _regle: BrouillonRecurrence | null;
  declare _erreursRepeter: ErreursRepeter;
  declare _recalculer: boolean;
  /** P3-a : prochaines cartes de la règle éditée, lues à l'ouverture. */
  declare _apercuRegle: ApercuRecurrence | null;

  api: ApiFiche | null = null;
  /**
   * P3-e : « Enregistrer comme modèle » (parent, édition) : la racine ouvre
   * la fiche du modèle, préremplie, par-dessus ; null : pas de bouton.
   */
  surEnregistrerModele: ((ticket: Ticket) => void) | null = null;
  surFermer: () => void = () => undefined;
  /** Ticket tel qu'il était à l'ouverture (ou au dernier « Recharger »). */
  private _origine: Ticket | null = null;
  /** Brouillon à l'ouverture (ou au dernier « Recharger ») : changements en cours. */
  private _initial: Brouillon | null = null;
  /** P3-a : règle de la carte éditée à l'ouverture (version d'envoi). */
  private _regleOrigine: Recurrence | null = null;
  private _regleInitiale: BrouillonRecurrence | null = null;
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
    this._regle = null;
    this._erreursRepeter = {};
    this._recalculer = false;
    this._apercuRegle = null;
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
        this._initialiserRegle();
      } else if (d.mode === "creation") {
        this._brouillon = brouillonNouveau(this.ctx.etat, d.statut, d.projet);
        this._initial = this._brouillon;
        this._initialiserRegle();
        const r = this.ctx.etat.reglages;
        // Boîte à idées fermée : pas d'idée possible, la fiche crée directement.
        this._choixIdee =
          r.enfants_creent_directement && (d.statut === "a_faire" || !r.boite_a_idees) ? "moi" : "idee";
      } else if (d.mode === "regle") {
        const regle = this.ctx.etat.recurrences.get(d.recurrenceId);
        if (regle) this._ouvrirRegle(regle);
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
    // P3-i (Q5) : fiche de la règle seule, règle changée ailleurs (ou sa
    // carte née pendant la saisie).
    const ro = this._regleOrigine;
    const actuelle = this.demande.mode === "regle" ? this._regleEditee : undefined;
    if (ro && actuelle && !this._envoi && actuelle.version > ro.version && this._conflit === null) {
      this._conflit = "ailleurs";
    }
  }

  protected override firstUpdated(): void {
    ouvrirDialogue(this.querySelector("dialog"));
    this.querySelector<HTMLInputElement>("input[name=titre]")?.focus();
    if (this._regleOrigine) void this._lireApercuRegle();
  }

  // ------------------------------------------------------------------
  // P3-a : tâches récurrentes

  /** La règle de la carte éditée (état actuel), si elle existe encore. */
  private get _regleEditee(): Recurrence | undefined {
    const d = this.demande;
    const id = d.mode === "regle" ? d.recurrenceId : this._origine?.recurrence_id;
    return id ? this.ctx.etat.recurrences.get(id) : undefined;
  }

  /** Création, ticket rendu récurrent, ou carte d'une règle. */
  private get _situation(): SituationRepeter {
    if (this.demande.mode === "creation") return "creation";
    return this._regleOrigine ? "edition" : "conversion";
  }

  /**
   * Une fréquence est choisie (création ou conversion) : la fiche crée une
   * règle. Pas si « Répéter » est désactivé (colonne Fait ou Idées choisie
   * dans la même saisie).
   */
  private get _repete(): boolean {
    return Boolean(this._regle && this._regle.frequence !== "une_fois" && this._repeterDesactive() === null);
  }

  private _initialiserRegle(): void {
    const regle = this._regleEditee;
    this._regleOrigine = regle ?? null;
    this._regle = regle
      ? brouillonDepuisRegle(regle)
      : brouillonRecurrenceNouveau(this.aujourdhui);
    this._regleInitiale = this._regle;
    this._recalculer = false;
    this._erreursRepeter = {};
  }

  /**
   * P3-i (Q5) : fiche de la règle seule. Les champs partagés viennent du
   * modèle ; « Répéter » de la règle.
   */
  private _ouvrirRegle(regle: Recurrence): void {
    this._brouillon = brouillonDepuisModele(regle, this.ctx.etat);
    this._initial = this._brouillon;
    this._initialiserRegle();
  }

  /** Ligne d'historique et confirmations : les prochaines cartes de la règle. */
  private async _lireApercuRegle(): Promise<void> {
    const regle = this._regleOrigine;
    const api = this.api;
    if (!regle || !api) return;
    try {
      const apercu = await api.apercuRecurrence({ recurrence_id: regle.id, nombre: 1 });
      if (this.isConnected) this._apercuRegle = apercu;
    } catch {
      // L'historique s'affiche sans « Prochaine ».
    }
  }

  /**
   * Raison qui empêche de rendre ce ticket récurrent (idée, fait), ou null.
   * La colonne choisie dans la fiche compte aussi : le ticket serait d'abord
   * enregistré en Fait (ou en idée), puis le serveur refuserait la règle.
   */
  private _repeterDesactive(): string | null {
    if (this.demande.mode !== "edition" || this._regleOrigine) return null;
    const statut = this._origine?.statut;
    if (statut === "idee") return textes.recurrence.desactiveIdee;
    if (statut === "fait") return textes.recurrence.desactiveFait;
    const colonne = this._brouillon?.statut;
    if (colonne === "fait") return textes.recurrence.desactiveColonneFait;
    if (colonne === "idee") return textes.recurrence.desactiveColonneIdee;
    return null;
  }

  private _changerRegle(r: BrouillonRecurrence): void {
    const avant = this._regle;
    let suivant = r;
    if (avant && avant.frequence !== r.frequence) {
      suivant = choisirFrequence(avant, r.frequence, this._b);
      // Création : une tâche récurrente commence dans « À faire ».
      if (this.demande.mode === "creation" && suivant.frequence !== "une_fois") {
        this._maj({ statut: "a_faire" });
      }
    }
    this._regle = suivant;
    if (Object.keys(this._erreursRepeter).length) this._erreursRepeter = {};
  }

  /** « jeu. 3 déc., Enfant 2 » : la carte qui suivra celle-ci, si elle est la carte ouverte. */
  private _suivanteEnClair(): string | null {
    const regle = this._regleEditee;
    const apercu = this._apercuRegle;
    const prochaine = apercu?.prochaines[0];
    if (!regle?.active || !prochaine || apercu.carte_ouverte !== this._origine?.id) return null;
    return prochaineEnClair(prochaine, this.ctx.etat, undefined, heureApparitionDe(regle));
  }

  /**
   * P3-d : la carte est la dernière carte (faite, ou remise en cours) d'une
   * règle qui attend sa prochaine carte. Elle porte « Prochaine » et la case
   * de recalcul, même faite.
   */
  private _derniereDeRegleQuiAttend(regle: Recurrence | null | undefined): boolean {
    return Boolean(regle && regleAttend(regle) && this._origine?.occurrence === regle.derniere_occurrence);
  }

  private _echecRegle(erreur: unknown): void {
    if (codeErreur(erreur) === "version_conflict") {
      this._conflit = "refus";
      this._global = null;
      return;
    }
    const { repeter, fiche, global } = erreursRegleDepuisServeur(erreur);
    this._erreursRepeter = repeter;
    this._erreurs = fiche;
    this._global = global;
    void this._focusErreur();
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
    if (this.demande.mode === "regle") return !this._regleEditee;
    return this.demande.mode === "edition" && !this.ticket;
  }

  private _fermer = (e?: Event): void => {
    e?.preventDefault();
    this.surFermer();
  };

  /** Changements non enregistrés (brouillon ou étiquette en cours de saisie). */
  private get _modifie(): boolean {
    if (this._succes || !this._initial || !this._brouillon) return false;
    const regle =
      this._regle !== null &&
      this._regleInitiale !== null &&
      JSON.stringify(this._regle) !== JSON.stringify(this._regleInitiale);
    return (
      brouillonModifie(this._initial, this._brouillon) ||
      regle ||
      this._saisieEtiquette.trim() !== ""
    );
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
      // Dans l'ordre du formulaire (P3-i : « À partir de » suit les choix d'apparition).
      const partie = (["rythme", "jours", "heureApparition", "debut", "heure", "qui", "fin"] as const).find(
        (p) => this._erreursRepeter[p],
      );
      if (partie) {
        await this.querySelector<HTMLElement & { updateComplete: Promise<unknown> }>("kf-repeter")
          ?.updateComplete;
        this.querySelector<HTMLElement>(`[data-champ="repeter-${partie}"]`)?.focus();
        return;
      }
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
    const erreurs = this.simplifie ? validerIdee(b) : validerBrouillon(b, this._pictoOrigine());
    this._erreurs = erreurs;
    if (Object.keys(erreurs).length) {
      void this._focusErreur();
      return;
    }
    if (this.simplifie) {
      const moi = this.ctx.acteur.membreId;
      const direct = this._creationDirecte();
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
    if (this.demande.mode === "regle") {
      await this._enregistrerRegle(api);
      return;
    }
    if (this._regleOrigine) {
      await this._enregistrerCarteRecurrente(api);
      return;
    }
    const regle = this._regle;
    if (regle && this._repete) {
      const erreursRegle = validerRecurrence(regle, true);
      this._erreursRepeter = erreursRegle;
      if (Object.keys(erreursRegle).length) {
        void this._focusErreur();
        return;
      }
    }
    if (this.demande.mode === "creation") {
      if (regle && this._repete) {
        // a) Création : une seule commande, la règle et sa carte n° 1.
        const champs = champsCreationRegle(regle, modeleDepuisFiche(b, regle));
        const ok = await this._executerRegle(() => api.creerRecurrence(champs));
        if (ok) this._fermerApresEnvoi();
        return;
      }
      if (await this._executer(() => api.creer(champsCreation(b)))) this._fermerApresEnvoi();
      return;
    }
    const origine = this._origine as Ticket;
    const diff = difference(origine, b);
    if (regle && this._repete) {
      // b) Rendre récurrent : la différence d'abord, puis le rattachement avec
      // la version reçue. Si la règle échoue, le ticket reste enregistré.
      let courant = origine;
      if (Object.keys(diff).length) {
        const ok = await this._executer(async () => {
          courant = await api.modifier(origine.id, origine.version, diff);
        });
        if (!ok) return;
        this._recalerOrigine(courant);
      }
      const champs = {
        ...champsCreationRegle(regle, modeleDepuisFiche(this._b, regle)),
        ticket_id: courant.id,
        version: courant.version,
      };
      if (await this._executerRegle(() => api.creerRecurrence(champs))) this._fermerApresEnvoi();
      return;
    }
    if (!Object.keys(diff).length) {
      this.surFermer();
      return;
    }
    if (await this._executer(() => api.modifier(origine.id, origine.version, diff))) {
      this._fermerApresEnvoi();
    }
  }

  /**
   * c) Carte d'une règle : ticket/modifier pour la carte (champs partagés
   * compris), puis recurrence/modifier si la règle ou le modèle change, avec
   * la version de la règle à l'ouverture. Si la seconde échoue, la première
   * reste enregistrée (l'origine est recalée).
   *
   * Si la carte passe en Fait, l'ordre s'inverse : la règle d'abord (sans
   * recalcul de la carte, qui va être finie), puis la carte. Sinon le passage
   * en Fait générerait la suivante avec l'ancienne règle et changerait la
   * version de la règle (faux « modifiée ailleurs »).
   */
  private async _enregistrerCarteRecurrente(api: ApiFiche): Promise<void> {
    const regleOrigine = this._regleOrigine as Recurrence;
    const r = this._regle as BrouillonRecurrence;
    const erreursRegle = validerRecurrence(r, false);
    this._erreursRepeter = erreursRegle;
    if (Object.keys(erreursRegle).length) {
      void this._focusErreur();
      return;
    }
    const origine = this._origine as Ticket;
    const b = this._b;
    const diff = difference(origine, b);
    const modele = modeleEdite(regleOrigine.modele, origine, b, r);
    const diffRegle = differenceRegle(regleOrigine, r, modele);
    if (this._recalculer && rythmeChange(regleOrigine, r) && Object.keys(diffRegle).length) {
      diffRegle.recalculer_carte_ouverte = true;
    }
    if (!Object.keys(diff).length && !Object.keys(diffRegle).length) {
      this.surFermer();
      return;
    }
    const envoyerCarte = async (): Promise<boolean> => {
      if (!Object.keys(diff).length) return true;
      let courant = origine;
      const ok = await this._executer(async () => {
        courant = await api.modifier(origine.id, origine.version, diff);
      });
      if (ok) this._recalerOrigine(courant);
      return ok;
    };
    const envoyerRegle = async (): Promise<boolean> => {
      if (!Object.keys(diffRegle).length) return true;
      const recu: { resultat?: ResultatRecurrence } = {};
      const ok = await this._executerRegle(async () => {
        recu.resultat = await api.modifierRecurrence(regleOrigine.id, regleOrigine.version, diffRegle);
      });
      // Règle enregistrée : un nouvel essai ne la renvoie pas.
      if (ok && recu.resultat) this._recalerRegle(recu.resultat.recurrence);
      return ok;
    };
    if (diff.statut === "fait") {
      delete diffRegle.recalculer_carte_ouverte;
      // P3-j : la règle part d'abord ; avec « Elle disparaît le lendemain »,
      // elle retirerait la carte en retard avant qu'elle soit faite. L'option
      // suit donc la carte, avec la version que « Fait » a donnée à la règle.
      const retirer = diffRegle.si_depassee === "retirer" && carteARetirer(regleOrigine, this.ctx.etat, this.aujourdhui);
      if (retirer) delete diffRegle.si_depassee;
      if (!(await envoyerRegle()) || !(await envoyerCarte())) return;
      if (retirer) {
        const recue = this.ctx.etat.recurrences.get(regleOrigine.id);
        if (recue) this._recalerRegle(recue);
        const { id, version } = this._regleOrigine as Recurrence;
        if (!(await this._executerRegle(() => api.modifierRecurrence(id, version, { si_depassee: "retirer" })))) return;
      }
    } else if (!(await envoyerCarte()) || !(await envoyerRegle())) {
      return;
    }
    this._fermerApresEnvoi();
  }

  /**
   * P3-i (Q5) : fiche de la règle seule : recurrence/modifier, avec la
   * différence et la version de la règle à l'ouverture. Le recalcul ne
   * concerne que la carte attendue d'une règle qui attend.
   */
  private async _enregistrerRegle(api: ApiFiche): Promise<void> {
    const regleOrigine = this._regleOrigine as Recurrence;
    const r = this._regle as BrouillonRecurrence;
    const erreursRegle = validerRecurrence(r, false);
    this._erreursRepeter = erreursRegle;
    if (Object.keys(erreursRegle).length) {
      void this._focusErreur();
      return;
    }
    const diffRegle = differenceRegle(regleOrigine, r, modeleDepuisFiche(this._b, r));
    if (!Object.keys(diffRegle).length) {
      this.surFermer();
      return;
    }
    if (this._recalculer && this._proposerRecalcul()) diffRegle.recalculer_carte_ouverte = true;
    const ok = await this._executerRegle(() =>
      api.modifierRecurrence(regleOrigine.id, regleOrigine.version, diffRegle),
    );
    if (ok) this._fermerApresEnvoi();
  }

  /** Picto d'origine (contrôlé seulement s'il change) : la carte, ou le modèle de la règle seule. */
  private _pictoOrigine(): string | null {
    if (this.demande.mode === "regle") return this._regleOrigine?.modele.picto ?? null;
    return this._origine?.picto ?? null;
  }

  /**
   * La case « Recalculer » est proposée : le rythme ou « qui » a changé, sur
   * la carte ouverte ou la dernière carte d'une règle qui attend ; pour la
   * règle seule, si elle attend sa carte.
   */
  private _proposerRecalcul(): boolean {
    const origine = this._regleOrigine;
    const regle = this._regle;
    if (!origine || !regle || !rythmeChange(origine, regle)) return false;
    if (this.demande.mode === "regle") return regleAttend(origine);
    return this.ticket?.statut !== "fait" || this._derniereDeRegleQuiAttend(origine);
  }

  /** Règle enregistrée (fiche encore ouverte) : la version d'envoi suit. */
  private _recalerRegle(regle: Recurrence): void {
    this._regleOrigine = regle;
    this._regleInitiale = this._regle;
  }

  /**
   * Première commande réussie : l'origine est recalée sur le ticket renvoyé
   * (un nouvel essai ne renvoie pas la différence), et un bandeau « modifié
   * ailleurs » n'a plus lieu d'être.
   */
  private _recalerOrigine(courant: Ticket): void {
    this._origine = courant;
    this._initial = brouillonDepuisTicket(courant, this.ctx.etat);
    if (this._conflit === "ailleurs") this._conflit = null;
  }

  private async _executerRegle(action: () => Promise<unknown>): Promise<boolean> {
    if (!this.api || this._envoi) return false;
    this._envoi = true;
    this._global = null;
    try {
      await action();
      return true;
    } catch (erreur) {
      this._echecRegle(erreur);
      return false;
    } finally {
      this._envoi = false;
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
    if (action === "arreter") {
      await this._activerRegle(false);
      return;
    }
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

  /**
   * P3-a : arrêter (après confirmation) ou reprendre la répétition, avec la
   * version de la règle à l'ouverture. La fiche se ferme ensuite.
   */
  private async _activerRegle(active: boolean): Promise<void> {
    const api = this.api;
    const regle = this._regleOrigine;
    if (!api || !regle) return;
    const ok = await this._executerRegle(() => api.activerRecurrence(regle.id, regle.version, active));
    this._confirmation = null;
    if (ok) this._fermerApresEnvoi();
  }

  /** Reprend l'état actuel du ticket (et de sa règle), sans rien envoyer. */
  private _recharger(): void {
    if (this.demande.mode === "regle") {
      const regle = this._regleEditee;
      if (!regle) return;
      this._ouvrirRegle(regle);
      void this._lireApercuRegle();
      this._conflit = null;
      this._erreurs = {};
      this._global = null;
      return;
    }
    const t = this.ticket;
    if (!t) return;
    const saisie = this._b.description;
    const avant = this._origine?.description ?? "";
    this._texteSauve = saisie !== avant && saisie !== t.description ? saisie : null;
    this._origine = t;
    this._brouillon = brouillonDepuisTicket(t, this.ctx.etat);
    this._initial = this._brouillon;
    this._initialiserRegle();
    if (this._regleOrigine) void this._lireApercuRegle();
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
    desactive = false,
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
            ?disabled=${this._envoi || desactive}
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

  private _champAssignes(libelle: string = textes.fiche.assignes): TemplateResult {
    const { etat } = this.ctx;
    const b = this._b;
    const a = this._aria("assignes");
    return html`<div class="champ-fiche">
      <span id="kf-fiche-lbl-qui" class="etiquette-champ">${libelle}</span>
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

  /** Section « Répéter » (P3-a) : sélecteur à quatre choix et réglages. */
  private _repeter(): TemplateResult {
    const regle = this._regle as BrouillonRecurrence;
    const origine = this._regleOrigine;
    const api = this.api;
    // Une règle qui attend recale sa date attendue, jamais une ancienne carte
    // rouverte (relecture P3-d) : la case parle alors de la prochaine carte.
    const prochaine = Boolean(origine && regleAttend(origine));
    const aRetirer = origine ? this._carteARetirer(origine) : null;
    return html`<kf-repeter
      .ctx=${this.ctx}
      .brouillon=${regle}
      .situation=${this._situation}
      .erreurs=${this._erreursRepeter}
      .desactive=${this._repeterDesactive()}
      .recurrenceId=${origine?.id ?? null}
      .proposerRecalcul=${this._proposerRecalcul()}
      .recalculer=${this._recalculer}
      .recalculerProchaine=${prochaine}
      .recalculDate=${Boolean(origine && !prochaine && datesChangent(origine, regle))}
      .attendueLe=${origine && regleAttend(origine) ? (origine.attendue_le ?? null) : null}
      .retardLe=${aRetirer?.echeance?.date ?? null}
      .apercuRetrait=${origine?.si_depassee !== undefined}
      .aujourdhui=${this.aujourdhui}
      .apercu=${(champs: Record<string, unknown>) =>
        api ? api.apercuRecurrence(champs) : Promise.reject(new Error("api absente"))}
      .surChanger=${(r: BrouillonRecurrence) => this._changerRegle(r)}
      .surRecalculer=${(v: boolean) => (this._recalculer = v)}
    ></kf-repeter>`;
  }

  /**
   * P3-j (Q5) : la carte en retard que l'enregistrement retirerait avec « Elle
   * disparaît le lendemain ». Null si la fiche la finit ou repousse son
   * échéance : elle n'est alors pas retirée.
   */
  private _carteARetirer(regle: Recurrence): Ticket | null {
    const carte = carteARetirer(regle, this.ctx.etat, this.aujourdhui);
    if (!carte || this.demande.mode === "regle" || carte.id !== this._origine?.id) return carte;
    const b = this._b;
    const reste = b.statut === "fait" || !b.echeanceDate || b.echeanceDate >= this.aujourdhui;
    return reste ? null : carte;
  }

  /** P3-j : « Déjà faite 14 fois », puis « Pas faite 2 fois » s'il y en a. */
  private _decomptes(): string[] {
    const t = textes.recurrence;
    const apercu = this._apercuRegle;
    const parties: string[] = [];
    if (apercu?.nb_faites !== null && apercu?.nb_faites !== undefined) parties.push(t.dejaFaite(apercu.nb_faites));
    if (apercu?.nb_retirees) parties.push(t.pasFaite(apercu.nb_retirees));
    return parties;
  }

  /**
   * Historique d'une carte récurrente (maquette) : « Créée par Parent A le
   * 27 nov. · Déjà faite 14 fois · Carte n° 15 · Prochaine : jeu. 3 déc., Enfant 2 ».
   */
  private _historiqueRecurrente(regle: Recurrence) {
    const t = textes.recurrence;
    const { etat } = this.ctx;
    const carte = this._origine as Ticket;
    const auteur = regle.cree_par ? (etat.membres.get(regle.cree_par)?.prenom ?? null) : null;
    const apercu = this._apercuRegle;
    const parties = [t.historique(auteur, formaterHorodatageCourt(regle.cree_le)), ...this._decomptes()];
    if (carte.occurrence) parties.push(t.carteNumero(carte.occurrence));
    const actuelle = this._regleEditee ?? regle;
    // « Prochaine » et « Dernière fois » parlent de la carte ouverte : pas
    // d'une ancienne carte, déjà faite. P3-d : une règle qui attend sa carte
    // n'a pas de carte ouverte ; « Prochaine » va alors sur sa dernière carte.
    const ouverte = apercu?.carte_ouverte === carte.id;
    const prochaine = prochaineDeCarte(actuelle, carte, apercu, etat);
    if (!actuelle.active) {
      parties.push(actuelle.terminee_le ? t.termineeLe(formaterHorodatageCourt(actuelle.terminee_le)) : t.arretee);
    } else if (prochaine) {
      parties.push(prochaine);
    } else if (ouverte && apercu?.terminee) {
      parties.push(t.derniereFois);
    }
    return html`<p class="historique historique-recurrente">${parties.join(" · ")}</p>`;
  }

  private _historique() {
    const t = this._origine;
    if (!t) return nothing;
    if (this._regleOrigine) return this._historiqueRecurrente(this._regleOrigine);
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

  /**
   * P3-g : coup de main à vérifier : Valider ou « Pas encore » (parents,
   * hors mode enfants) ; « Pas encore » ouvre le formulaire du mot dans la
   * liste « À vérifier ». Ticket refusé : le mot du parent.
   */
  private _bandeauVerification() {
    const t = this.demande.mode === "edition" ? this.ticket : undefined;
    if (!t) return nothing;
    const { etat, acteur, actif, enEnvoi, modeEnfants } = this.ctx;
    const v = textes.verification;
    if (estAVerifier(t)) {
      const prenoms = enfantsEnAttente(t, etat).map((m) => m.prenom);
      const parent = acteur.profil === "parent" && !modeEnfants;
      const desactive = !actif || enEnvoi.has(t.id);
      return html`<div class="bandeau bandeau-verifier" role="status">
        <span class="texte-bandeau-verifier"
          >${etoileAttente(18)}<strong>${v.fiche.titre}</strong> ${prenoms.length ? v.fiche.texte(prenoms) : nothing}</span
        >
        ${parent
          ? html`<span class="actions-bandeau-verifier">
              <button
                type="button"
                class="bouton valider-verif"
                ?disabled=${desactive}
                @click=${() => this._decider("valider")}
              >
                ${etoile(16)}${v.valider}
              </button>
              <button
                type="button"
                class="bouton pas-encore"
                ?disabled=${desactive}
                @click=${() => this._decider("pas_encore")}
              >
                ${v.pasEncore}
              </button>
            </span>`
          : nothing}
      </div>`;
    }
    const refus = estRefuse(t) && t.verification?.etat === "refusee" ? t.verification : null;
    if (refus) {
      const info = motDuParent(t, etat);
      return html`<div class="bandeau bandeau-refus" role="note">
        <span><strong>${v.aRefaire}</strong> · ${v.fiche.refuse(info?.parent?.prenom ?? null)}</span>
        ${info?.mot ? html`<span class="mot-fiche">${info.mot}</span>` : nothing}
      </div>`;
    }
    return nothing;
  }

  /** P3-g : Valider ferme la fiche ; « Pas encore » ouvre le formulaire du mot (liste « À vérifier »). */
  private _decider(decision: "valider" | "pas_encore"): void {
    const t = this.ticket;
    if (!t) return;
    if (decision === "valider") {
      this.ctx.action({ type: "verifier", ticketId: t.id, decision });
      if (!this._modifie) this.surFermer();
      return;
    }
    this.surFermer();
    this.ctx.action({ type: "a-verifier", ticketId: t.id });
  }

  private _bandeaux() {
    const parts = [];
    if (this._disparu) {
      const texte = this.demande.mode === "regle" ? textes.recurrence.regleDisparue : textes.fiche.disparu;
      parts.push(html`<div class="bandeau erreur" role="alert">${texte}</div>`);
    } else if (this._conflit) {
      parts.push(html`<div class="bandeau alerte conflit-fiche" role="alert">
        <span
          >${this.demande.mode === "regle" ? textes.recurrence.regleModifieeAilleurs : textes.fiche.modifieAilleurs}
          ${this._conflit === "refus" ? html`<strong>${textes.fiche.nonEnregistre}</strong>` : nothing}</span
        >
        <button type="button" class="bouton primaire" @click=${() => this._recharger()}>
          ${textes.fiche.recharger}
        </button>
      </div>`);
    }
    const verification = this._bandeauVerification();
    if (verification !== nothing) parts.push(verification);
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
      const r = textes.recurrence;
      // P3-a : supprimer ou archiver la carte ouverte annonce la suivante.
      // P3-d : en « le jour même », elle apparaîtra le jour prévu.
      const suivante = c === "supprimer" || c === "archiver" ? this._suivanteEnClair() : null;
      const regle = this._regleEditee;
      const jourMeme = Boolean(regle && apparitionDe(regle) === "le_jour_meme");
      const confirmerArchiver = jourMeme ? r.confirmerArchiverJourMeme : r.confirmerArchiver;
      const confirmerSupprimer = jourMeme ? r.confirmerSupprimerJourMeme : r.confirmerSupprimer;
      const [texte, libelle] =
        c === "ecarter"
          ? [t.ecarter, t.boutonEcarter]
          : c === "archiver"
            ? [suivante ? confirmerArchiver(suivante) : t.archiver, t.boutonArchiver]
            : c === "abandonner"
              ? [t.abandonner, t.boutonAbandonner]
              : c === "arreter"
                ? [r.confirmerArreter, r.boutonArreter]
                : [suivante ? confirmerSupprimer(suivante) : t.supprimer, t.boutonSupprimer];
      return html`<div class="fiche-pied">
        <kf-confirmation-inline
          .texte=${texte}
          .libelle=${libelle}
          .danger=${c === "supprimer" || c === "abandonner" || c === "arreter"}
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
      ${edition && !disparu ? this._piedRecurrence(bloque) : nothing}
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
                </button>`}
            ${this.surEnregistrerModele && this.ticket
              ? html`<button
                  type="button"
                  class="bouton enregistrer-comme-modele"
                  ?disabled=${bloque}
                  @click=${() => this.ticket && this.surEnregistrerModele?.(this.ticket)}
                >
                  ${textes.fiche.enregistrerCommeModele}
                </button>`
              : nothing}`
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

  /**
   * P3-a, pied d'une carte récurrente : « Arrêter la répétition » (règle
   * active), « Reprendre la répétition » (arrêtée), « Répétition terminée le
   * … » (terminée).
   */
  private _piedRecurrence(bloque: boolean) {
    const regle = this._regleEditee;
    if (!this._regleOrigine || !regle) return nothing;
    const t = textes.recurrence;
    if (regle.active) {
      return html`<button
        type="button"
        class="bouton texte-erreur arreter-repetition"
        ?disabled=${bloque}
        @click=${() => (this._confirmation = "arreter")}
      >
        ${ICONE_REPETER}${t.arreter}
      </button>`;
    }
    if (regle.terminee_le) {
      return html`<span class="mention repetition-terminee"
        >${t.termineeLe(formaterHorodatageCourt(regle.terminee_le))}</span
      >`;
    }
    return html`<button
      type="button"
      class="bouton reprendre-repetition"
      ?disabled=${bloque}
      @click=${() => void this._activerRegle(true)}
    >
      ${ICONE_REPETER}${t.reprendre}
    </button>`;
  }

  private _champColonne(desactive: boolean): TemplateResult {
    const b = this._b;
    return html`${this._radios(
      "kf-fiche-lbl-colonne",
      textes.fiche.colonne,
      STATUTS,
      b.statut,
      (s) => html`<span class="pastille" style=${styleMap({ background: COULEURS_COLONNES[s] })}></span
        >${textes.colonnes[s]}`,
      (s) => this._maj({ statut: s }),
      "colonne",
      desactive,
    )}${desactive ? html`<span class="aide colonne-fixee">${textes.recurrence.colonneFixee}</span>` : nothing}`;
  }

  private _champPriorite(): TemplateResult {
    return this._radios(
      "kf-fiche-lbl-priorite",
      textes.fiche.priorite,
      PRIORITES,
      this._b.priorite,
      (p) => textes.apercu.priorites[p],
      (p) => this._maj({ priorite: p }),
      "priorite",
    );
  }

  private _selecteurPicto(): TemplateResult {
    return html`<kf-selecteur-picto
      .valeur=${this._b.picto}
      .origine=${this._pictoOrigine()}
      .ouvert=${this.ouvrirIcones}
      .erreur=${this._erreurs.picto ?? ""}
      .surChoisir=${(p: string | null) => this._maj({ picto: p })}
    ></kf-selecteur-picto>`;
  }

  private _corpsComplet(): TemplateResult {
    if (this.demande.mode === "regle") return this._corpsRegle();
    if (this._regleOrigine) return this._corpsRecurrente();
    const b = this._b;
    // a) Création d'une tâche récurrente : colonne fixée à « À faire »,
    // l'échéance et les assignés viennent de la section « Répéter ».
    const creationRecurrente = this.demande.mode === "creation" && this._repete;
    return html`${this._champTitre()} ${this._champColonne(creationRecurrente)}
    ${b.statut === "en_attente" ? this._champAttente() : nothing}
    ${creationRecurrente ? nothing : this._champAssignes()}
    <div class="rang-fiche ${creationRecurrente ? "" : "trois"}">
      ${this._champProjet(false)} ${creationRecurrente ? nothing : this._champEcheance()}
      ${this._champPriorite()}
    </div>
    <div class="champ-fiche bloc-nature">${this._champNature()}</div>
    ${this._selecteurPicto()} ${this._repeter()} ${this._champDescription()} ${this._champEtiquettes()}
    ${this.demande.mode === "edition" ? this._historique() : nothing}`;
  }

  /**
   * c) Carte d'une règle (3.10.2) : les champs partagés avec le modèle en
   * haut, le bloc « Cette carte », puis la section « Répéter » et
   * l'historique.
   */
  private _corpsRecurrente(): TemplateResult {
    const b = this._b;
    const t = textes.recurrence;
    return html`${this._champTitre()} ${this._selecteurPicto()}
      <div class="rang-fiche">${this._champProjet(false)} ${this._champPriorite()}</div>
      <div class="champ-fiche bloc-nature">${this._champNature()}</div>
      ${this._champDescription()} ${this._champEtiquettes()}
      <fieldset class="champ-fiche cette-carte">
        <legend class="etiquette-champ">${t.cetteCarte}</legend>
        ${this._champColonne(false)} ${b.statut === "en_attente" ? this._champAttente() : nothing}
        ${this._champEcheance()} ${this._champAssignes(t.cetteFois)}
      </fieldset>
      ${this._repeter()} ${this._historique()}`;
  }

  /**
   * P3-i (Q5) : la règle seule (sans carte) : les champs du modèle, puis
   * « Répéter » et l'historique de la règle. Ni colonne, ni échéance, ni
   * assignés : ce sont ceux d'une carte.
   */
  private _corpsRegle(): TemplateResult {
    const t = textes.recurrence;
    return html`<p class="aide aide-regle">${t.aideRegle}</p>
      ${this._champTitre()} ${this._selecteurPicto()}
      <div class="rang-fiche">${this._champProjet(false)} ${this._champPriorite()}</div>
      <div class="champ-fiche bloc-nature">${this._champNature()}</div>
      ${this._champDescription()} ${this._champEtiquettes()} ${this._repeter()} ${this._historiqueRegle()}`;
  }

  /** « Créée par Parent A le 27 nov. · Déjà faite 3 fois · Prochaine : … » d'une règle seule. */
  private _historiqueRegle() {
    const regle = this._regleEditee ?? this._regleOrigine;
    if (!regle) return nothing;
    const t = textes.recurrence;
    const { etat } = this.ctx;
    const auteur = regle.cree_par ? (etat.membres.get(regle.cree_par)?.prenom ?? null) : null;
    const apercu = this._apercuRegle;
    const parties = [t.historique(auteur, formaterHorodatageCourt(regle.cree_le)), ...this._decomptes()];
    const o = apercu?.prochaines[0];
    if (!regle.active) {
      parties.push(regle.terminee_le ? t.termineeLe(formaterHorodatageCourt(regle.terminee_le)) : t.arretee);
    } else if (regleAttend(regle)) {
      const heure = heureApparitionDe(regle);
      const texte = o
        ? t.prochaine(datePrevue(o.date, heure), quiPrevu(o, etat))
        : t.prochaine(datePrevue(regle.attendue_le as string, heure), "");
      parties.push(`${texte} ${t.apparaitCeJourLa}`);
    }
    return html`<p class="historique historique-recurrente">${parties.join(" · ")}</p>`;
  }

  /**
   * Fiche simplifiée : création directe (À faire, assignée à l'enfant) ou
   * idée. Boîte à idées fermée : toujours directe (relecture P3-b, mineur 1).
   */
  private _creationDirecte(): boolean {
    const r = this.ctx.etat.reglages;
    return r.enfants_creent_directement && (this._choixIdee === "moi" || !r.boite_a_idees);
  }

  private _corpsSimplifie(): TemplateResult {
    const r = this.ctx.etat.reglages;
    // « C'est une idée » n'est proposé que si la boîte à idées est ouverte.
    const direct = r.enfants_creent_directement && r.boite_a_idees;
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
    if (this.demande.mode === "creation") return textes.creation.nouveauTicket;
    if (this.demande.mode === "regle") return textes.recurrence.titreRegle;
    return this._regleOrigine ? textes.recurrence.ticketRecurrent : textes.fiche.titreFiche;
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
          <h2 id="kf-fiche-titre" class=${this._regleOrigine ? "titre-recurrent" : ""}>
            ${projet ? "· " : ""}${this._regleOrigine ? ICONE_REPETER : nothing}${this._titreFiche()}
          </h2>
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
