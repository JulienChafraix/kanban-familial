import { html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import type { EtatClient } from "../api/client.ts";
import type { Horloge } from "../api/connexion.ts";
import { HORLOGE_REELLE } from "../api/connexion.ts";
import type { Membre } from "../api/types.ts";
import { definir } from "../definir.ts";
import type { VueEnregistree } from "../etat/vues-enregistrees.ts";
import type { TypeVue, Vue } from "../etat/vues.ts";
import { estMesTaches } from "../etat/vues.ts";
import { APPUI_MAINTENU_MS } from "../etat/mode-enfants.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import { etoileAttente, iconeAmpoule, iconeVisage } from "./icones-enfants.ts";
import { ICONE_ECLAIR } from "./icones-modeles.ts";
import "./kf-avatar.ts";

/**
 * Après le relâchement d'un appui maintenu abouti, délai au bout duquel le
 * clic natif n'est plus attendu (relecture P3-b, tour 2). Le clic d'un doigt
 * peut arriver dans une tâche après `pointerup` : un délai nul ne suffit pas.
 */
const DELAI_CLIC_APRES_MAINTIEN_MS = 300;

/** Texte de l'indicateur de connexion (vide quand tout va bien). */
export function texteIndicateur(etat: EtatClient): string {
  switch (etat) {
    case "deconnecte":
      return textes.etat.deconnecte;
    case "indisponible":
      return textes.etat.indisponible;
    case "session_expiree":
      return textes.etat.sessionExpiree;
    default:
      return "";
  }
}

const ICONE_MENU = html`<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
  <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"></path>
</svg>`;

const ICONE_RECHERCHE = html`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
  <circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="1.6" fill="none"></circle>
  <path d="M11 11l3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"></path>
</svg>`;

/**
 * Roue des Paramètres : l'icône `mdi:cog` de Material Design Icons
 * (Pictogrammers, licence Apache 2.0, voir LICENCES-TIERS.txt), le tracé
 * même de Home Assistant. Pleine, à la couleur du texte.
 */
const ICONE_ROUE = html`<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
  <path
    fill="currentColor"
    d="M12,15.5A3.5,3.5 0 0,1 8.5,12A3.5,3.5 0 0,1 12,8.5A3.5,3.5 0 0,1 15.5,12A3.5,3.5 0 0,1 12,15.5M19.43,12.97C19.47,12.65 19.5,12.33 19.5,12C19.5,11.67 19.47,11.34 19.43,11L21.54,9.37C21.73,9.22 21.78,8.95 21.66,8.73L19.66,5.27C19.54,5.05 19.27,4.96 19.05,5.05L16.56,6.05C16.04,5.66 15.5,5.32 14.87,5.07L14.5,2.42C14.46,2.18 14.25,2 14,2H10C9.75,2 9.54,2.18 9.5,2.42L9.13,5.07C8.5,5.32 7.96,5.66 7.44,6.05L4.95,5.05C4.73,4.96 4.46,5.05 4.34,5.27L2.34,8.73C2.21,8.95 2.27,9.22 2.46,9.37L4.57,11C4.53,11.34 4.5,11.67 4.5,12C4.5,12.33 4.53,12.65 4.57,12.97L2.46,14.63C2.27,14.78 2.21,15.05 2.34,15.27L4.34,18.73C4.46,18.95 4.73,19.03 4.95,18.95L7.44,17.94C7.96,18.34 8.5,18.68 9.13,18.93L9.5,21.58C9.54,21.82 9.75,22 10,22H14C14.25,22 14.46,21.82 14.5,21.58L14.87,18.93C15.5,18.67 16.04,18.34 16.56,17.94L19.05,18.95C19.27,19.03 19.54,18.95 19.66,18.73L21.66,15.27C21.78,15.05 21.73,14.78 21.54,14.63L19.43,12.97Z"
  ></path>
</svg>`;

const ICONE_OUVRIR = html`<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
</svg>`;

/** Choix de la liste déroulante des vues (téléphone). */
export type ChoixVue = TypeVue | "mes-taches" | `enr:${string}`;

/** En-tête : titre, onglets de vues, vues épinglées, recherche, menu, indicateur. */
export class KfEntete extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    vue: { attribute: false },
    epinglees: { attribute: false },
    courante: { attribute: false },
    etatClient: { type: String },
    etroit: { type: Boolean },
    menuVues: { type: Boolean },
    enfant: { attribute: false },
    ecran: { type: Boolean },
    creation: { type: String },
    parametres: { type: Boolean },
    modeEnfants: { type: Boolean },
    interrupteur: { attribute: false },
    aValider: { type: Number },
    aVerifier: { type: Number },
    retourAuto: { type: Boolean },
    titre: { attribute: false },
    lienPanneau: { type: Boolean },
    menuHA: { type: Boolean },
    modeles: { type: Boolean },
    menuModeles: { type: Boolean },
    _maintien: { state: true },
  };

  declare ctx: Contexte | null;
  declare vue: Vue | null;
  declare epinglees: VueEnregistree[];
  /** Vue enregistrée actuellement ouverte. */
  declare courante: string | null;
  declare etatClient: EtatClient;
  declare etroit: boolean;
  declare menuVues: boolean;
  /** Enfant choisi sur l'écran partagé. */
  declare enfant: Membre | null;
  /** Écran partagé (même sans enfant choisi). */
  declare ecran: boolean;
  /** Bouton de création (P1-d) : « Nouveau ticket », « J'ai une idée » ou rien. */
  declare creation: "complet" | "simplifie" | "";
  /** Roue des Paramètres (P1-d) : parents seulement. */
  declare parametres: boolean;
  /** P3-b : tableau des enfants affiché (titre, pas d'onglets de vues). */
  declare modeEnfants: boolean;
  /** P3-b : interrupteur « Mode enfants » (appui simple ou maintenu), ou aucun. */
  declare interrupteur: "simple" | "maintenu" | null;
  /** P3-b : idées et envies en attente (bouton « À valider (N) » des parents ; 0 : masqué). */
  declare aValider: number;
  /** P3-g : coups de main à vérifier (bouton « À vérifier (N) » des parents ; 0 : masqué). */
  declare aVerifier: number;
  /** P3-b : lien « Revenir à l'automatique » (parent dont le choix est mémorisé). */
  declare retourAuto: boolean;
  /**
   * P3-c : titre de la carte murale ('' : pas de titre) ; null : le titre
   * du panneau (« Kanban familial », ou celui du tableau des enfants).
   */
  declare titre: string | null;
  /** P3-c : bouton « Ouvrir le Kanban » (carte murale, parents). */
  declare lienPanneau: boolean;
  /** Bouton du menu de HA sur téléphone (le panneau ; pas la carte). */
  declare menuHA: boolean;
  /** P3-e : bouton « Modèles » (parent, tablette et ordinateur), avant « Nouveau ticket ». */
  declare modeles: boolean;
  /** P3-e : feuille des modèles ouverte (aria-expanded). */
  declare menuModeles: boolean;
  /** P3-b : appui maintenu en cours (anneau de progression). */
  declare _maintien: boolean;
  /** Minuterie de l'appui maintenu (injectable pour les tests). */
  horloge: Horloge = HORLOGE_REELLE;
  private _minuterieMaintien: unknown = null;
  /**
   * Un appui maintenu vient d'aboutir : le clic natif qui suit (souris au
   * relâchement, Espace au `keyup`) ne doit pas rallumer le mode. Consommé
   * par ce clic, remis à zéro au prochain `pointerdown` ou `keydown`
   * (relecture P3-b, B1), et peu après le relâchement si aucun clic ne
   * suit : un clic seul plus tard (lecteur d'écran) agit (tour 2).
   */
  private _ignorerClic = false;
  private _minuterieClic: unknown = null;
  surCreer: () => void = () => undefined;
  /** P3-e : ouvre ou ferme la feuille des modèles. */
  surModeles: () => void = () => undefined;
  surParametres: () => void = () => undefined;
  /** P3-b : bascule le mode enfants (l'appelant mémorise le choix). */
  surModeEnfants: () => void = () => undefined;
  /** P3-b : ouvre l'écran « Idées à valider ». */
  surAValider: () => void = () => undefined;
  /** P3-g : ouvre l'écran « À vérifier ». */
  surAVerifier: () => void = () => undefined;
  /** P3-b : revient au choix automatique du mode enfants. */
  surRetourAuto: () => void = () => undefined;

  surOnglet: (choix: ChoixVue) => void = () => undefined;
  surRecherche: (texte: string) => void = () => undefined;
  surMenuVues: () => void = () => undefined;
  surPasMoi: () => void = () => undefined;
  /** P3-c : ouvre le panneau (navigation de HA). */
  surLienPanneau: () => void = () => undefined;

  constructor() {
    super();
    this.ctx = null;
    this.vue = null;
    this.epinglees = [];
    this.courante = null;
    this.etatClient = "arrete";
    this.etroit = false;
    this.menuVues = false;
    this.enfant = null;
    this.ecran = false;
    this.creation = "";
    this.modeles = false;
    this.menuModeles = false;
    this.parametres = false;
    this.modeEnfants = false;
    this.interrupteur = null;
    this.aValider = 0;
    this.aVerifier = 0;
    this.retourAuto = false;
    this.titre = null;
    this.lienPanneau = false;
    this.menuHA = true;
    this._maintien = false;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._arreterMaintien();
    this._annulerOubliClic();
    this._ignorerClic = false;
  }

  private _debutMaintien(): void {
    if (this.interrupteur !== "maintenu" || this._minuterieMaintien !== null) return;
    this._maintien = true;
    this._minuterieMaintien = this.horloge.setTimeout(() => {
      this._minuterieMaintien = null;
      this._maintien = false;
      this._ignorerClic = true;
      this.surModeEnfants();
    }, APPUI_MAINTENU_MS);
  }

  private _arreterMaintien(): void {
    if (this._minuterieMaintien !== null) this.horloge.clearTimeout(this._minuterieMaintien);
    this._minuterieMaintien = null;
    this._maintien = false;
  }

  private _annulerOubliClic(): void {
    if (this._minuterieClic !== null) this.horloge.clearTimeout(this._minuterieClic);
    this._minuterieClic = null;
  }

  /**
   * Fin de l'appui (doigt ou souris relâchés, sortis ou annulés ; touche
   * relâchée). Si l'appui maintenu a abouti, le clic natif qui le suit est
   * encore ignoré pendant un court délai, puis le drapeau retombe.
   */
  private _relachement(): void {
    this._arreterMaintien();
    if (!this._ignorerClic) return;
    this._annulerOubliClic();
    this._minuterieClic = this.horloge.setTimeout(() => {
      this._minuterieClic = null;
      this._ignorerClic = false;
    }, DELAI_CLIC_APRES_MAINTIEN_MS);
  }

  /**
   * Interrupteur « Mode enfants » (P3-b, 3.9.1) : un appui simple pour un
   * parent ; sur l'écran partagé, il faut maintenir 2 secondes pour éteindre
   * (un appui bref ne change rien : repli Q2). Ce n'est pas un verrou.
   *
   * Relecture P3-b (B1) : le clic natif qui suit un appui maintenu abouti
   * est ignoré ; Entrée et Espace ne cliquent pas en mode maintenu, et
   * leurs répétitions (touche gardée enfoncée) ne cliquent jamais ; l'appui
   * long au doigt n'ouvre pas le menu contextuel.
   */
  private _interrupteur() {
    const type = this.interrupteur;
    if (!type) return nothing;
    const maintenu = type === "maintenu";
    const touche = (e: KeyboardEvent) => e.key === "Enter" || e.key === " ";
    return html`<button
      type="button"
      role="switch"
      class="interrupteur-enfants ${this._maintien ? "maintien" : ""}"
      aria-checked=${this.modeEnfants ? "true" : "false"}
      data-appui=${type}
      @click=${() => {
        if (this._ignorerClic) {
          this._ignorerClic = false;
          return;
        }
        if (!maintenu) this.surModeEnfants();
      }}
      @pointerdown=${() => {
        this._ignorerClic = false;
        this._debutMaintien();
      }}
      @pointerup=${() => this._relachement()}
      @pointerleave=${() => this._relachement()}
      @pointercancel=${() => this._relachement()}
      @contextmenu=${(e: Event) => {
        if (maintenu || this._minuterieMaintien !== null) e.preventDefault();
      }}
      @keydown=${(e: KeyboardEvent) => {
        if (!touche(e)) return;
        if (e.repeat) {
          e.preventDefault();
          return;
        }
        this._ignorerClic = false;
        if (maintenu) {
          e.preventDefault();
          this._debutMaintien();
        }
      }}
      @keyup=${(e: KeyboardEvent) => {
        if (touche(e)) this._relachement();
      }}
    >
      <span class="glissiere" aria-hidden="true"><span></span></span>
      <span class="anneau-maintien" aria-hidden="true"></span>
      <span class="icone-mode" aria-hidden="true">${iconeVisage(18)}</span>
      <span class="libelle-court">${textes.enfants.mode}</span>
      ${maintenu ? html`<span class="visuellement-cache">${textes.enfants.maintenir}</span>` : nothing}
    </button>`;
  }

  /** P3-c : « Ouvrir le Kanban » (lien vers le panneau, parents de la carte murale). */
  private _lienPanneau() {
    if (!this.lienPanneau) return nothing;
    return html`<a
      class="bouton lien-panneau"
      href="/kanban-familial"
      @click=${(e: MouseEvent) => {
        e.preventDefault();
        this.surLienPanneau();
      }}
      ><span class="icone-lien" aria-hidden="true">${ICONE_OUVRIR}</span
      ><span class="libelle-court">${textes.carteMurale.ouvrirKanban}</span></a
    >`;
  }

  /**
   * Titre : celui de la carte murale s'il est donné (vide : aucun). `cache` :
   * gardé pour les lecteurs d'écran, mais pas affiché (téléphone, quand la
   * liste des vues prend la place).
   */
  private _titre(defaut: string, cache = false) {
    const titre = this.titre ?? defaut;
    if (!titre) return nothing;
    return cache ? html`<h1 class="visuellement-cache">${titre}</h1>` : html`<h1>${titre}</h1>`;
  }

  private _boutonsP1d() {
    const actif = this.ctx?.actif ?? false;
    return html`${this._lienPanneau()}${this._interrupteur()}${this.retourAuto
      ? html`<button
          type="button"
          class="bouton petit retour-auto"
          title=${textes.enfants.retourAutoAide}
          @click=${() => this.surRetourAuto()}
        >
          ${textes.enfants.retourAuto}
        </button>`
      : nothing}${this.aValider > 0
      ? html`<button
          type="button"
          class="bouton a-valider-entete"
          aria-label=${textes.enfants.aValider.boutonNombre(this.aValider)}
          @click=${() => this.surAValider()}
        >
          <span class="icone-a-valider" aria-hidden="true">${iconeAmpoule(18)}</span
          ><span class="libelle-court">${textes.enfants.aValider.bouton}</span
          ><span class="nombre-a-valider" aria-hidden="true">${this.aValider}</span>
        </button>`
      : nothing}${this.aVerifier > 0 && !this.modeEnfants
      ? html`<button
          type="button"
          class="bouton a-valider-entete a-verifier-entete"
          aria-label=${textes.verification.boutonNombre(this.aVerifier)}
          @click=${() => this.surAVerifier()}
        >
          <span class="icone-a-verifier" aria-hidden="true">${etoileAttente(18)}</span
          ><span class="libelle-court">${textes.verification.bouton}</span
          ><span class="nombre-a-valider nombre-a-verifier" aria-hidden="true">${this.aVerifier}</span>
        </button>`
      : nothing}${this.modeles && !this.etroit
      ? html`<button
          type="button"
          class="bouton bouton-modeles-entete"
          data-modeles
          aria-expanded=${this.menuModeles ? "true" : "false"}
          aria-haspopup="dialog"
          @click=${() => this.surModeles()}
        >
          ${ICONE_ECLAIR}${textes.modeles.bouton}
        </button>`
      : nothing}${this.creation
      ? html`<button
          type="button"
          class="bouton primaire creer ${this.modeEnfants && this.creation === "simplifie" ? "idee-enfant" : ""}"
          ?disabled=${!actif}
          aria-label=${this.creation === "complet" ? textes.creation.nouveauTicket : textes.creation.jaiUneIdee}
          @click=${() => this.surCreer()}
        >
          + ${this.etroit && !this.modeEnfants ? nothing : this.creation === "complet" ? textes.creation.nouveauTicket : textes.creation.jaiUneIdee}
        </button>`
      : nothing}
    ${this.parametres
      ? html`<button
          type="button"
          class="bouton-icone roue"
          aria-label=${textes.parametres.entree}
          title=${textes.parametres.entree}
          @click=${() => this.surParametres()}
        >
          ${ICONE_ROUE}
        </button>`
      : nothing}`;
  }

  private _menuHA(): void {
    // HA ouvre la barre latérale sur écran étroit (home-assistant-main.ts).
    this.dispatchEvent(new Event("hass-toggle-menu", { bubbles: true, composed: true }));
  }

  private _indicateur() {
    const texte = texteIndicateur(this.etatClient);
    return html`<span class="puce-etat" role="status" aria-live="polite">${texte}</span>`;
  }

  private _choixCourant(): ChoixVue | "" {
    if (!this.vue) return "";
    if (this.courante) return `enr:${this.courante}`;
    if (this.ctx && estMesTaches(this.vue, this.ctx.acteur)) return "mes-taches";
    return this.vue.type;
  }

  private _qui() {
    if (!this.enfant) return nothing;
    return html`<span class="qui"
        ><kf-avatar .membre=${this.enfant} .taille=${36}></kf-avatar>${textes.ecran.tuEs(this.enfant.prenom)}</span
      >
      <button type="button" class="bouton" @click=${() => this.surPasMoi()}>${textes.ecran.pasMoi}</button>`;
  }

  /** Liste déroulante des vues (téléphone). */
  private _listeVues() {
    const choix = this._choixCourant();
    const acteur = this.ctx?.acteur;
    const options: [ChoixVue, string][] = [
      ...(acteur?.membreId ? ([["mes-taches", textes.vues.mesTaches]] as [ChoixVue, string][]) : []),
      ["globale", textes.vues.globale],
      ["projet", textes.vues.projet],
      ["personne", textes.vues.personne],
      ...this.epinglees.map((v) => [`enr:${v.id}`, v.nom] as [ChoixVue, string]),
    ];
    // .value (live) suit la vue réellement affichée, même après un choix de
    // l'utilisateur ; ?selected couvre le premier rendu et une option ajoutée
    // dans le même rendu (la valeur est posée avant les options).
    return html`<select
      class="liste-vues"
      aria-label=${textes.vues.choisir}
      .value=${live(choix)}
      @change=${(e: Event) => this.surOnglet((e.target as HTMLSelectElement).value as ChoixVue)}
    >
      ${options.map(([v, libelle]) => html`<option value=${v} ?selected=${v === choix}>${libelle}</option>`)}
    </select>`;
  }

  /** Onglets des vues (écran large). */
  private _onglets() {
    const vue = this.vue;
    const onglets: [TypeVue, string][] = [
      ["globale", textes.vues.globale],
      ["projet", textes.vues.projet],
      ["personne", textes.vues.personne],
    ];
    return html`<nav class="onglets-vues" aria-label=${textes.vues.menu}>
      ${onglets.map(
        ([type, libelle]) => html`<button
          type="button"
          aria-current=${!this.courante && vue?.type === type ? "page" : "false"}
          @click=${() => this.surOnglet(type)}
        >
          ${libelle}
        </button>`,
      )}
      ${this.epinglees.map(
        (v) => html`<button
          type="button"
          data-vue=${v.id}
          aria-current=${this.courante === v.id ? "page" : "false"}
          @click=${() => this.surOnglet(`enr:${v.id}`)}
        >
          ${v.nom}
        </button>`,
      )}
    </nav>`;
  }

  /**
   * Téléphone. Avec la liste des vues, le titre n'a pas la place (il était
   * réduit à « K ») : il reste pour les lecteurs d'écran seulement. Un espace
   * pousse « + » à droite ; la roue finit la dernière ligne, à droite
   * (theme-enfants.ts, ordre 30), avec la même marge que le menu à gauche.
   */
  private _etroit() {
    const acteur = this.ctx?.acteur;
    const membre = acteur?.membreId ? this.ctx?.etat.membres.get(acteur.membreId) : undefined;
    const avecVues = Boolean(this.vue) && !(this.ecran && !this.enfant);
    return html`<header class="entete">
      ${this.menuHA
        ? html`<button type="button" class="bouton-icone" aria-label=${textes.mobile.menu} @click=${this._menuHA}>
            ${ICONE_MENU}
          </button>`
        : nothing}
      ${this._titre(textes.titre, avecVues)}
      ${this._indicateur()}
      ${membre && !this.enfant ? html`<kf-avatar .membre=${membre} .taille=${36}></kf-avatar>` : nothing}
      ${avecVues ? this._listeVues() : nothing}
      ${this.menuVues
        ? html`<button type="button" class="bouton petit" @click=${() => this.surMenuVues()}>
            ${textes.vues.menu}
          </button>`
        : nothing}
      ${avecVues ? html`<span class="espace"></span>` : nothing}
      ${this._boutonsP1d()} ${this._qui()}
    </header>`;
  }

  /**
   * P3-b : en-tête du tableau des enfants (ni recherche ni onglets pour un
   * enfant ou la tablette). Un parent garde ses vues : en automatique, le
   * mode s'est allumé sur la vue des enfants, et il doit pouvoir en sortir
   * (relecture P3-b, mineur 3).
   */
  private _enfants() {
    const vues =
      this.vue && this.ctx?.acteur.profil === "parent"
        ? this.etroit
          ? this._listeVues()
          : this._onglets()
        : nothing;
    return html`<header class="entete entete-enfants">
      ${this.etroit && this.menuHA
        ? html`<button type="button" class="bouton-icone" aria-label=${textes.mobile.menu} @click=${this._menuHA}>
            ${ICONE_MENU}
          </button>`
        : nothing}
      ${this._titre(textes.enfants.titre)}
      ${vues} ${this._indicateur()}
      <span class="espace"></span>
      ${this._boutonsP1d()} ${this._qui()}
    </header>`;
  }

  override render() {
    if (this.modeEnfants) return this._enfants();
    if (this.etroit) return this._etroit();
    const vue = this.vue;
    const avecOnglets = vue && !(this.ecran && !this.enfant);
    return html`<header class="entete">
      ${this._titre(textes.titre)}
      ${avecOnglets ? this._onglets() : nothing}
      ${this._indicateur()}
      <span class="espace"></span>
      ${vue && (vue.type === "globale" || this.ctx?.filtrable)
        ? html`<label class="recherche">
            ${ICONE_RECHERCHE}
            <input
              type="search"
              placeholder=${textes.filtres.rechercher}
              aria-label=${textes.filtres.rechercher}
              .value=${vue.recherche}
              @input=${(e: Event) => this.surRecherche((e.target as HTMLInputElement).value)}
            />
          </label>`
        : nothing}
      ${this.menuVues
        ? html`<button type="button" class="bouton" aria-haspopup="dialog" @click=${() => this.surMenuVues()}>
            ${textes.vues.menu}
          </button>`
        : nothing}
      ${this._boutonsP1d()} ${this._qui()}
    </header>`;
  }
}

definir("kf-entete", KfEntete);
