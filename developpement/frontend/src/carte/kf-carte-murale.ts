/**
 * La carte Lovelace du Kanban (lot P3-c, analyse 3.3 et 3.6) : élément
 * `kf-carte-murale`, défini par le bundle et placé par le mandataire
 * `kanban-familial-card` du chargeur (chargeur.ts).
 *
 * Elle étend le socle du panneau (mêmes client, état, droits, écran partagé,
 * mode enfants, glisser et dialogues) et n'ajoute que son rendu :
 * - une ha-card (role region) avec un en-tête réduit (titre, connexion,
 *   « Ouvrir le Kanban » pour un parent, enfant choisi et « Ce n'est pas
 *   moi », « J'ai une idée » d'un enfant en mode enfants) ;
 * - le contenu qui défile : « Qui es-tu ? », le tableau des enfants (un
 *   enfant à la fois ou couloirs), ou les vues classiques du panneau ;
 * - toucher une carte ouvre l'aperçu, avec « Modifier dans le Kanban » pour
 *   qui peut éditer ; aucune création (« + ») ;
 * - « J'ai une idée » et « Mes étoiles » en dialogue plein écran ;
 * - en aperçu de l'éditeur de HA (preview), lecture seule.
 *
 * Tablette allumée en permanence (3.9 à 3.13) :
 * - retour automatique après `retour_auto` minutes sans interaction avec la
 *   carte (inactivite.ts) : il remplace, sur la carte, les 2 minutes fixes de
 *   l'écran partagé ; une seule minuterie, et seulement après une interaction ;
 * - visibilité (visibilite.ts) : cachée, la carte arrête la minuterie de
 *   « maintenant » et met ses animations en pause (attribut data-cachee) ;
 * - bandeau « nouvelle version » d'après hass.panels, redessiné quand la
 *   version annoncée par HA change.
 */
import type { PropertyDeclarations, PropertyValues } from "lit";
import { html, nothing } from "lit";
import type { Statut, Ticket } from "../api/types.ts";
import type { Contexte } from "../composants/contexte.ts";
import { ouvrirDialogue } from "../composants/dialogue.ts";
import "../composants/kf-entete.ts";
import "../composants/kf-vue-un-enfant.ts";
import { definir } from "../definir.ts";
import type { KfVueEnfants } from "../composants/kf-vue-enfants.ts";
import type { ChoixModeEnfants } from "../etat/mode-enfants.ts";
import { enfantsAffiches } from "../etat/mode-enfants.ts";
import { peutEditer, peutProposerIdee } from "../etat/droits.ts";
import type { EtatTableau } from "../etat/tableau.ts";
import type { Bandeau, Vue } from "../etat/vues.ts";
import { ticketsVisibles, vueDeDepart, vueGlobale } from "../etat/vues.ts";
import type { Hass } from "../socle/kanban-socle.ts";
import { KanbanSocle } from "../socle/kanban-socle.ts";
import { textes } from "../textes.ts";
import { styles } from "../theme.ts";
import { stylesCarte } from "../theme-carte.ts";
import { stylesEnfants } from "../theme-enfants.ts";
import { stylesEnvies } from "../theme-envies.ts";
import { stylesVerification } from "../theme-verification.ts";
import type { ConfigCarte } from "./config.ts";
import { choixModeEnfants as choixDeLaConfig, validerConfig } from "./config.ts";
import { Inactivite } from "./inactivite.ts";
import { CHEMIN_PANNEAU, cheminModifier, naviguer } from "./navigation.ts";
import { projetsDeLaCarte, referencesIntrouvables, vueDeLaCarte } from "./vue-carte.ts";
import { Visibilite } from "./visibilite.ts";

/** Clé du panneau dans hass.panels (bandeau « nouvelle version »). */
export const CLE_PANNEAU = "kanban-familial";

/** Une minute, en millisecondes (retour_auto est en minutes). */
export const MINUTE_MS = 60_000;

/** Clés de configuration qui changent la vue affichée. */
const CLES_VUE = ["vue", "projets", "membres", "groupe", "regroupement"] as const;

function vueChangee(a: ConfigCarte, b: ConfigCarte): boolean {
  return CLES_VUE.some((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
}

/** Fenêtre étroite (disposition téléphone) des écrans pleins : moins de 700 px. */
const REQUETE_ETROITE = "(max-width: 699px)";

/** La fenêtre est-elle étroite ? (matchMedia, sinon innerWidth ; faux si inconnu). */
function fenetreEtroite(): boolean {
  if (typeof matchMedia === "function") return matchMedia(REQUETE_ETROITE).matches;
  return typeof innerWidth === "number" && innerWidth > 0 && innerWidth < 700;
}

export class KfCarteMurale extends KanbanSocle {
  static override styles = [styles, stylesEnfants, stylesVerification, stylesEnvies, stylesCarte];

  static override properties: PropertyDeclarations = {
    preview: { type: Boolean },
    _config: { state: true },
  };

  /** Vrai dans l'aperçu de l'éditeur de HA : lecture seule. */
  declare preview: boolean;
  declare _config: ConfigCarte;

  /** Retour automatique (3.10) : exposé pour les tests. */
  readonly inactivite: Inactivite;
  /** Visibilité de la carte (3.11) : exposée pour les tests. */
  readonly visibilite: Visibilite;
  /**
   * Largeur de la fenêtre, écoutée le seul temps où un écran plein est
   * ouvert : la tablette qui tourne change sa disposition.
   */
  private _requeteEtroite: MediaQueryList | null = null;
  private readonly _surRotation = () => this.requestUpdate();

  constructor() {
    super();
    this.preview = false;
    this._config = validerConfig({});
    this.inactivite = new Inactivite(this._config.retour_auto * MINUTE_MS, () => this._retourAuto(), {
      setTimeout: (f, ms) => this.horloge.setTimeout(f, ms),
      clearTimeout: (p) => this.horloge.clearTimeout(p),
    });
    this.visibilite = new Visibilite(this, (visible) => this._surVisibilite(visible));
  }

  /** Configuration Lovelace (déjà validée par le mandataire ; revalidée ici). */
  setConfig(brute: unknown): void {
    const config = validerConfig(brute);
    const ancienne = this._config;
    this._config = config;
    this.inactivite.changerDelai(config.retour_auto * MINUTE_MS);
    const etat = this._etat;
    if (etat && vueChangee(ancienne, config)) this._vue = vueDeLaCarte(config, etat.moi, etat);
  }

  /**
   * HA réaffecte hass à chaque changement d'état de la maison : pas de rendu,
   * sauf si la version annoncée du panneau change (bandeau, 3.13).
   */
  override get hass(): Hass | undefined {
    return super.hass;
  }

  override set hass(hass: Hass | undefined) {
    const avant = this.versionAttendue();
    super.hass = hass;
    if (this.versionAttendue() !== avant) this.requestUpdate();
  }

  get config(): ConfigCarte {
    return this._config;
  }

  // ------------------------------------------------------------------
  // Points d'extension du socle

  protected override choixModeEnfants(): ChoixModeEnfants {
    return choixDeLaConfig(this._config);
  }

  protected override vueInitiale(etat: EtatTableau): { vue: Vue; bandeau: Bandeau } {
    return { vue: vueDeLaCarte(this._config, etat.moi, etat), bandeau: vueDeDepart(etat.moi, etat).bandeau };
  }

  protected override ecritureAutorisee(): boolean {
    return !this.preview;
  }

  /** Sur la carte, c'est le retour automatique qui oublie l'enfant choisi (3.10). */
  protected override delaiEcranPartage(): number | null {
    return null;
  }

  /** Une interaction avec la carte repousse le retour automatique (coupé en aperçu). */
  protected override surActivite(): void {
    if (!this.preview) this.inactivite.activite();
  }

  /** Bandeau « nouvelle version » : la version du panneau tenue à jour par HA (3.13). */
  protected override versionAttendue(): string | undefined {
    return this._hass?.panels?.[CLE_PANNEAU]?.config?.version ?? undefined;
  }

  protected override statutsAffiches(): readonly Statut[] {
    return this._config.colonnes;
  }

  protected override projetsProposes(): readonly string[] | null {
    return this._etat ? projetsDeLaCarte(this._config, this._etat) : null;
  }

  /** Les projets de la configuration (3.4.2), quelle que soit la vue choisie ensuite à la main. */
  protected override ticketsDesProjets(etat: EtatTableau, tickets: Ticket[]): Ticket[] {
    const projets = projetsDeLaCarte(this._config, etat);
    return projets ? tickets.filter((t) => projets.includes(t.projet)) : tickets;
  }

  /** Ni « À valider » dans la carte (CA11) : les idées se valident dans le panneau. */
  protected override avecAValider(): boolean {
    return false;
  }

  /**
   * Une vue choisie à la main (sélecteur « Afficher », puces) sans filtre de
   * projets reprend ceux de la configuration : le tableau suit alors les mêmes
   * projets que les blocs « À prendre » (3.4.2).
   */
  protected override surVueChoisie(): void {
    const etat = this._etat;
    if (!etat || !this._vue || this._vue.projets !== null) return;
    const projets = projetsDeLaCarte(this._config, etat);
    if (projets) this._vue = { ...this._vue, projets };
  }

  /**
   * « Modifier dans le Kanban » : pour qui peut éditer, hors mode enfants. En
   * mode enfants, la fiche du panneau ouvrirait l'édition sans vérification
   * (P3-g) ; seul « Ouvrir le Kanban » de l'en-tête reste, sortie délibérée (Q9).
   */
  protected override lienEdition(ticket: Ticket, ctx: Contexte): string | null {
    if (!peutEditer(ctx.acteur) || this._modeEnfantsActif(ctx.etat)) return null;
    return cheminModifier(ticket.id);
  }

  protected override surLienEdition(chemin: string): void {
    this._apercu = null;
    naviguer(chemin);
  }

  /** Un enfant choisi sur la tablette : la vue de la configuration (CL4), pas le seul groupe Enfants. */
  protected override surEnfantChoisi(): void {
    const etat = this._etat;
    if (etat) this._vue = vueDeLaCarte(this._config, etat.moi, etat);
  }

  /** P3-g : la tablette murale est une vue d'enfants (drapeau mode_enfants, aucune vérification). */
  protected override gesteEnfants(): boolean {
    return true;
  }

  protected override _contexte(etat: EtatTableau): Contexte {
    return { ...super._contexte(etat), sansCreation: true };
  }

  // ------------------------------------------------------------------
  // Tablette allumée en permanence

  override connectedCallback(): void {
    super.connectedCallback();
    this.visibilite.demarrer();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.visibilite.arreter();
    this.inactivite.arreter();
    this._suivreLargeur(false);
    this.removeAttribute("data-cachee");
  }

  /**
   * Cachée (hors de l'écran, page cachée) : plus de minuterie de
   * « maintenant », animations en pause. Visible de nouveau : « maintenant »
   * relu, minuterie relancée, retour automatique vérifié (3.11).
   */
  private _surVisibilite(visible: boolean): void {
    if (!visible) {
      this.setAttribute("data-cachee", "");
      this._arreterRafraichissement();
      return;
    }
    this.removeAttribute("data-cachee");
    this._maintenant = new Date();
    this._demarrerRafraichissement();
    this.inactivite.verifier();
  }

  /**
   * Retour automatique (3.10) : l'enfant choisi est oublié, tout se ferme sans
   * rien envoyer (glisser, aperçu, attente, confirmation, écrans pleins,
   * messages, félicitations), puis la carte revient à sa vue et en haut.
   */
  private _retourAuto(): void {
    if (this.preview) return;
    if (this._ecranPartage.enfantChoisi !== null) this._ecranPartage.oublier();
    else this._retourSelecteur();
    this.revenirALaVue();
  }

  /**
   * Retour à la vue de la configuration : vue, onglet du téléphone par
   * défaut, « En pause » repliée, défilement en haut et à gauche.
   */
  revenirALaVue(): void {
    const etat = this._etat;
    if (etat) this._vue = vueDeLaCarte(this._config, etat.moi, etat);
    this._onglet = "en_cours";
    for (const v of this.renderRoot.querySelectorAll<KfVueEnfants>("kf-vue-enfants")) v._pauseDepliee = false;
    this._remonter();
    // Le contenu change au rendu suivant (sélecteur, autre vue) : on remonte encore.
    void this.updateComplete.then(() => this._remonter());
  }

  private _remonter(): void {
    for (const el of this.renderRoot.querySelectorAll<HTMLElement>("[data-defile]")) {
      el.scrollTop = 0;
      el.scrollLeft = 0;
    }
  }

  // ------------------------------------------------------------------
  // Rendu

  protected override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);
    // Aperçu de l'éditeur : pas de retour automatique (CL10).
    if (changes.has("preview") && this.preview) this.inactivite.arreter();
  }

  protected override updated(changes: PropertyValues<this>): void {
    super.updated(changes);
    ouvrirDialogue(this.renderRoot.querySelector<HTMLDialogElement>("dialog.ecran-plein-carte"));
    this._suivreLargeur(this.isConnected && this._ecranEnfant !== null);
  }

  /** Écoute de la largeur de la fenêtre : posée à l'ouverture d'un écran plein, retirée à sa fermeture. */
  private _suivreLargeur(ecouter: boolean): void {
    if (ecouter && !this._requeteEtroite && typeof matchMedia === "function") {
      this._requeteEtroite = matchMedia(REQUETE_ETROITE);
      this._requeteEtroite.addEventListener("change", this._surRotation);
    } else if (!ecouter && this._requeteEtroite) {
      this._requeteEtroite.removeEventListener("change", this._surRotation);
      this._requeteEtroite = null;
    }
  }

  /** Tickets du tableau des enfants : les visibles, filtrés par les projets de la carte (3.4.2). */
  private _ticketsEnfants(ctx: Contexte): Ticket[] {
    return this.ticketsDesProjets(ctx.etat, ticketsVisibles(ctx.etat, ctx.maintenant));
  }

  /** « J'ai une idée » et « Mes étoiles » : dialogue plein écran (3.6.3). */
  private _dialoguePlein(ctx: Contexte) {
    const ecran = this._ecranEnfant;
    if (!ecran) return nothing;
    // Le dialogue couvre la fenêtre : sa disposition suit la fenêtre, pas la
    // carte, et la suit encore quand la tablette tourne (_suivreLargeur).
    const etroit = fenetreEtroite();
    const fermer = (e: Event) => {
      e.preventDefault();
      this._ecranEnfant = null;
    };
    return html`<dialog class="ecran-plein-carte" aria-label=${textes.enfants.titre} @cancel=${fermer}>
      <div class="panneau mode-enfants ${etroit ? "etroit" : ""} ${this._config.taille === "compacte" ? "compacte" : ""}">
        ${this._ecranPlein({ ...ctx, etroit }, ecran)}
      </div>
    </dialog>`;
  }

  private _bandeauxCarte(etat: EtatTableau | null, parent: boolean) {
    return html`${this.preview
      ? html`<div class="bandeau apercu-editeur" role="status">${textes.carteMurale.apercuLectureSeule}</div>`
      : nothing}
    ${etat && parent && referencesIntrouvables(this._config, etat)
      ? html`<div class="bandeau alerte" role="status">${textes.carteMurale.referencesIntrouvables}</div>`
      : nothing}`;
  }

  override render() {
    const config = this._config;
    const etroit = this._etroit();
    const etat = this._etat;
    const libelle = config.titre || textes.carteMurale.titre;
    const classes = [
      "panneau",
      "carte-murale",
      etroit ? "etroit" : "",
      this._etatClient === "abonne" ? "" : "hors-ligne",
      config.taille === "compacte" ? "compacte" : "",
    ];
    if (!etat) {
      const message =
        this._etatClient === "indisponible"
          ? textes.etat.nonCharge
          : this._etatClient === "session_expiree"
            ? textes.etat.sessionExpiree
            : textes.etat.chargement;
      return html`<ha-card role="region" aria-label=${libelle}>
        <div class=${classes.join(" ")}>
          <kf-entete .titre=${config.titre} .menuHA=${false} .etroit=${etroit} .etatClient=${this._etatClient}></kf-entete>
          ${this._bandeauxCarte(null, false)}
          <p class="message-central" role="status">${message}</p>
          ${this._notificationsHtml()}
        </div>
      </ha-card>`;
    }
    const ctx = this._contexte(etat);
    const acteur = ctx.acteur;
    const parent = acteur.profil === "parent";
    const ecran = etat.moi.profil === "ecran";
    const enfant = this._enfant ? (etat.membres.get(this._enfant) ?? null) : null;
    const sansEnfant = ecran && ![...etat.membres.values()].some((m) => m.role === "enfant" && !m.archive);
    const selecteur = ecran && !this._enfant && !sansEnfant;
    const vue = sansEnfant && !this._enfant ? vueGlobale() : (this._vue ?? vueGlobale());
    const enfants = this._modeEnfantsActif(etat) && !sansEnfant;
    // « Un enfant à la fois » quand un enfant agit (tablette, enfant choisi ;
    // enfant lié) ; les couloirs sinon (parent, lecteur). Repli Q1 : par défaut.
    const unEnfant =
      enfants && !selecteur && config.disposition_enfants === "un_enfant" && acteur.profil === "enfant"
        ? acteur.membreId
        : null;
    // Seul « J'ai une idée » d'un enfant, en mode enfants, crée depuis la carte.
    const idee =
      enfants && !selecteur && acteur.profil === "enfant" && peutProposerIdee(acteur, etat.reglages)
        ? "simplifie"
        : "";
    if (enfants) classes.push("mode-enfants");
    return html`<ha-card role="region" aria-label=${libelle}>
      <div class=${classes.join(" ")}>
        <kf-entete
          .titre=${config.titre}
          .menuHA=${false}
          .lienPanneau=${parent}
          .surLienPanneau=${() => naviguer(CHEMIN_PANNEAU)}
          .modeEnfants=${enfants}
          .interrupteur=${null}
          .horloge=${this.horloge}
          .ctx=${ctx}
          .vue=${null}
          .etatClient=${this._etatClient}
          .etroit=${etroit}
          .menuVues=${false}
          .enfant=${enfant}
          .ecran=${ecran}
          .surPasMoi=${() => this._ecranPartage.oublier()}
          .creation=${idee}
          .parametres=${false}
          .surCreer=${() => this._ouvrirEcranEnfant({ type: "idee", envie: false })}
          .aValider=${0}
          .aVerifier=${0}
        ></kf-entete>
        ${this._bandeaux(etat, acteur)} ${this._bandeauxCarte(etat, parent)}
        <div class="contenu" data-defile>
          ${selecteur
            ? html`<kf-qui-es-tu
                .etat=${etat}
                .tickets=${this.ticketsDesProjets(etat, [...etat.tickets.values()])}
                .enfants=${enfants}
                .etroit=${etroit}
                .surChoisir=${(id: string) => this._choisirEnfant(id)}
              ></kf-qui-es-tu>`
            : unEnfant
              ? html`<kf-vue-un-enfant
                  .ctx=${ctx}
                  .tickets=${this._ticketsEnfants(ctx)}
                  .membreId=${unEnfant}
                  .felicitations=${this._felicitations}
                  .statuts=${config.colonnes}
                  .aide=${ecran && config.taille === "confortable"}
                ></kf-vue-un-enfant>`
              : enfants
                ? html`<kf-vue-enfants
                    .ctx=${ctx}
                    .tickets=${this._ticketsEnfants(ctx)}
                    .enfants=${enfantsAffiches(etat, vue)}
                    .choisi=${acteur.profil === "enfant" ? acteur.membreId : null}
                    .ecranPartage=${ecran}
                    .felicitations=${this._felicitations}
                    .statuts=${config.colonnes}
                    .minutesRetour=${config.retour_auto}
                  ></kf-vue-enfants>`
                : html`${sansEnfant
                    ? html`<div class="bandeau alerte" role="status">${textes.ecran.aucunEnfant}</div>`
                    : nothing}
                  ${this._contenu(ctx, vue)}`}
        </div>
        ${selecteur ? nothing : this._dialoguesCommuns(ctx)} ${selecteur ? nothing : this._dialoguePlein(ctx)}
        ${this._notificationsHtml()}
        <div data-fantome></div>
      </div>
    </ha-card>`;
  }
}

definir("kf-carte-murale", KfCarteMurale);

declare global {
  interface HTMLElementTagNameMap {
    "kf-carte-murale": KfCarteMurale;
  }
}
