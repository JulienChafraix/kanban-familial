/**
 * Panneau « Kanban » de la barre latérale de Home Assistant (lot P1-c).
 *
 * HA passe au panneau hass, narrow, route et panel (« Creating custom
 * panels »). Le panneau n'utilise que hass.connection : il s'abonne à
 * kanban_familial/subscribe et envoie les commandes de P1-b. Le panneau
 * masque, l'intégration refuse.
 *
 * P2-b : route.path de la forme /ticket/<id> (lien d'une notification) ouvre
 * l'aperçu du ticket dès que le tableau est chargé, puis l'URL revient au
 * préfixe du panneau. P3-c : /ticket/<id>/modifier (lien « Modifier dans le
 * Kanban » de la carte murale) ouvre la fiche si l'acteur peut éditer,
 * l'aperçu sinon.
 *
 * P3-c : la logique commune au panneau et à la carte murale vit dans le socle
 * (socle/kanban-socle.ts) ; ce fichier ne garde que ce qui est propre au
 * panneau : fiche, Paramètres, vues enregistrées, lien de notification,
 * « À valider », interrupteur du mode enfants et en-tête complet.
 */
import type { PropertyValues } from "lit";
import { html, nothing } from "lit";
import type { Connexion } from "./api/connexion.ts";
import type {
  Changement,
  Destinataire,
  Modele,
  ResultatAnnulation,
  ResultatApplication,
  ResultatTest,
  Statut,
  Ticket,
  UtilisateurHA,
} from "./api/types.ts";
import { traduireErreur, vivant } from "./api/erreurs.ts";
import type { ActionPanneau, Contexte } from "./composants/contexte.ts";
import type { Remplacements } from "./composants/kf-menu-modeles.ts";
import "./composants/kf-menu-modeles.ts";
import "./composants/kf-fiche-modele.ts";
import type { BrouillonModele } from "./etat/modeles.ts";
import { brouillonDepuisTicket, messageAnnulation, messageApplication, modelesActifs } from "./etat/modeles.ts";
import { appliquerTicket, marquerCrees } from "./etat/tableau.ts";
import type { ChoixVue } from "./composants/kf-entete.ts";
import type { ApiFiche, DemandeFiche } from "./composants/kf-fiche.ts";
import "./composants/kf-entete.ts";
import "./composants/kf-fiche.ts";
import "./composants/kf-menu-vues.ts";
import "./composants/kf-parametres.ts";
import { ideesAValider } from "./composants/kf-idees-a-valider.ts";
import { aVerifier } from "./etat/verification.ts";
import type { ChoixModeEnfants } from "./etat/mode-enfants.ts";
import {
  basculerModeEnfants,
  ecrireModeEnfants,
  enfantsAffiches,
  lireModeEnfants,
  typeInterrupteur,
} from "./etat/mode-enfants.ts";
import type { ChoixPanneaux, Panneaux } from "./etat/panneaux.ts";
import { depart, ecrirePanneaux, lirePanneaux, retenir } from "./etat/panneaux.ts";
import { stylesAssistants } from "./theme-assistants.ts";
import { stylesPanneaux } from "./theme-panneaux.ts";
import { definir } from "./definir.ts";
import type { Acteur } from "./etat/droits.ts";
import { peutAdministrer, peutCreer, peutEditer, peutProposerIdee, statutsCreation } from "./etat/droits.ts";
import { projetParDefaut } from "./etat/fiche.ts";
import { personnesHA } from "./etat/parametres.ts";
import type { EtatTableau } from "./etat/tableau.ts";
import { dateLocaleISO } from "./etat/temps.ts";
import type { VueEnregistree } from "./etat/vues-enregistrees.ts";
import {
  creerVue,
  ouvrirVue,
  StockageVues,
  verifierNouvelleVue,
  vueVisible,
} from "./etat/vues-enregistrees.ts";
import { actionEffacer, nettoyerFiltres, presence } from "./etat/filtres.ts";
import { boutonFiltrer } from "./composants/kf-filtres.ts";
import type { Vue } from "./etat/vues.ts";
import {
  groupeEnfants,
  groupesFiltres,
  projetsActifs,
  ticketsVisibles,
  vueGlobale,
  vueGroupe,
  vueMesTaches,
  vueProjet,
} from "./etat/vues.ts";
import { KanbanSocle } from "./socle/kanban-socle.ts";
// P3-c : le bundle définit aussi la carte Lovelace (kf-carte-murale), que le
// chargeur kanban-familial-carte.js importe à la demande.
import "./carte/kf-carte-murale.ts";
// … et son éditeur visuel (kanban-familial-card-editor), créé par getConfigElement().
import "./carte/kf-editeur-carte.ts";
import { textes } from "./textes.ts";

export type { DemandeAttente, EcranEnfant, Hass } from "./socle/kanban-socle.ts";
export { LARGEUR_ETROITE_PX, lireVersionModule, PROTOCOLE } from "./socle/kanban-socle.ts";

export interface PanneauHA {
  config?: { version?: string };
}

function stockageLocal(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

export class KanbanFamilialPanel extends KanbanSocle {
  static override properties = {
    narrow: { type: Boolean },
    panel: { attribute: false },
    route: { attribute: false },
    _courante: { state: true },
    _menuVues: { state: true },
    _vuesEnregistrees: { state: true },
    _fiche: { state: true },
    _ecran: { state: true },
    _utilisateurs: { state: true },
    _erreurComptes: { state: true },
    _destinataires: { state: true },
    _erreurDestinataires: { state: true },
    _choixModeEnfants: { state: true },
    _menuModeles: { state: true },
    _pageParametres: { state: true },
    _brouillonModele: { state: true },
    _choixPanneaux: { state: true },
    _panneauxMontres: { state: true },
  };
  static override styles = [...KanbanSocle.styles, stylesPanneaux, stylesAssistants];

  declare narrow: boolean;
  declare panel: PanneauHA | undefined;
  declare route: unknown;
  declare _courante: string | null;
  declare _menuVues: boolean;
  declare _vuesEnregistrees: VueEnregistree[];
  /** Fiche ouverte (P1-d) : création ou édition. */
  declare _fiche: DemandeFiche | null;
  /** Écran affiché (P1-d) : le tableau ou les Paramètres (pas de route). */
  declare _ecran: "tableau" | "parametres";
  /** Comptes HA pour les Paramètres (commande utilisateurs). */
  declare _utilisateurs: UtilisateurHA[] | null;
  declare _erreurComptes: boolean;
  /** P2-b : téléphones des parents (notifications/destinataires). */
  declare _destinataires: Destinataire[] | null;
  declare _erreurDestinataires: boolean;
  /** P3-b : mode enfants mémorisé pour cet écran (localStorage). */
  declare _choixModeEnfants: ChoixModeEnfants;
  /** P3-e : feuille « Ajouter depuis un modèle » ouverte. */
  declare _menuModeles: boolean;
  /** P3-e : sous-page des Paramètres ("" : la page principale). */
  declare _pageParametres: "" | "modeles";
  /** P3-e : « Enregistrer comme modèle » : fiche du modèle en dialogue. */
  declare _brouillonModele: BrouillonModele | null;
  /** P3-m : panneaux réduits ou ouverts sur cet écran (localStorage). */
  declare _choixPanneaux: ChoixPanneaux;
  /** P3-m : panneaux ouverts ponctuellement (lien direct, erreur) : jamais retenus. */
  declare _panneauxMontres: ReadonlySet<string>;
  /** P3-e : une application est en cours (un seul appel à la fois, CL1). */
  private _applicationEnCours = false;
  /** Page de démonstration : « Choisir… » ouvert pour ce modèle ; modèle ouvert dans les Paramètres. */
  choisirModele: string | null = null;
  modeleParametres: string | null = null;
  /** P2-b : chemin /ticket/<id> déjà traité (une seule fois). */
  private _cheminTraite: string | null = null;
  /** Page de démonstration : recherche d'icônes ouverte, section ouverte. */
  ouvrirIcones = false;
  ouvrirParametres = "";
  /** P3-h : section des Paramètres à amener à l'écran à l'ouverture (« Gérer » des envies). */
  private _sectionParametres = "";

  /** P3-l : tickets écrits, à signaler à la fermeture de cette fiche si les filtres les masquent. */
  private _aSignaler: { fiche: DemandeFiche; id: string; geste: "cree" | "enregistre" }[] = [];

  private _stockage: StockageVues | null = null;
  /** Lecture des vues en cours : une écriture l'attend. */
  private _chargementVues: Promise<void> = Promise.resolve();

  constructor() {
    super();
    this.narrow = false;
    this.panel = undefined;
    this.route = undefined;
    this._courante = null;
    this._menuVues = false;
    this._vuesEnregistrees = [];
    this._fiche = null;
    this._ecran = "tableau";
    this._utilisateurs = null;
    this._erreurComptes = false;
    this._destinataires = null;
    this._erreurDestinataires = false;
    this._choixModeEnfants = lireModeEnfants(stockageLocal());
    this._menuModeles = false;
    this._pageParametres = "";
    this._brouillonModele = null;
    this._choixPanneaux = lirePanneaux(stockageLocal());
    this._panneauxMontres = new Set();
  }

  // ------------------------------------------------------------------
  // P3-m : panneaux réduits ou ouverts (cet écran seulement, rien au serveur)

  /** Aucun repli dans les vues enfants ; les Paramètres n'ont pas cet habillage. */
  private _panneaux(etat: EtatTableau): Panneaux | undefined {
    if (this._ecran !== "parametres" && this.gesteEnfants(etat)) return undefined;
    return {
      vue: this._vue?.type ?? "globale",
      ouvert: (id) => this._panneauOuvert(id),
      basculer: (id) => this._reglerPanneaux([id], !this._panneauOuvert(id)),
      regler: (ids, ouvert) => this._reglerPanneaux(ids, ouvert),
      montrer: (id) => this._montrerPanneau(id),
    };
  }

  private _panneauOuvert(id: string): boolean {
    return this._panneauxMontres.has(id) || (this._choixPanneaux.get(id) ?? depart(id, this._etroit()));
  }

  private _reglerPanneaux(ids: readonly string[], ouvert: boolean): void {
    const etat = this._etat;
    if (!etat) return;
    // Les zones de dépôt bougent : un glissement en cours s'arrête, sans envoi.
    this._glisser.annuler();
    this._panneauxMontres = new Set([...this._panneauxMontres].filter((id) => !ids.includes(id)));
    this._choixPanneaux = retenir(this._choixPanneaux, ids, ouvert, etat);
    ecrirePanneaux(stockageLocal(), this._choixPanneaux);
  }

  private async _montrerPanneau(id: string): Promise<void> {
    if (!this._panneauOuvert(id)) this._panneauxMontres = new Set([...this._panneauxMontres, id]);
    await this.updateComplete;
  }

  /** Les Paramètres s'ouvrent avec les choix retenus, sans les ouvertures ponctuelles d'avant. */
  private _oublierParametresMontres(): void {
    this._panneauxMontres = new Set([...this._panneauxMontres].filter((id) => !id.startsWith("param:")));
  }

  /** Bouton du panneau réduit (colonne, couloir ou bloc « À prendre ») qui contient la carte. */
  private _boutonPanneauReduit(t: Ticket): HTMLElement | undefined {
    const cles = [...t.assignes.map((m) => `membre:${m}`), `groupe:${t.groupe}`, `projet:${t.projet}`];
    if (!t.assignes.length && !t.groupe) cles.push("sans");
    const reduits = [...this.renderRoot.querySelectorAll<HTMLElement>('[data-replier][aria-expanded="false"]')];
    return reduits.find((b) => {
      const id = b.dataset.replier ?? "";
      return (
        id === `colonne:${t.statut}` ||
        id === `prendre:${t.groupe}` ||
        (id.startsWith("couloir:") && cles.some((c) => id.endsWith(`:${c}`)))
      );
    });
  }

  /**
   * Fiche fermée : le focus revient à la carte. Elle n'est plus affichée ? Aux
   * filtres s'ils la masquent (ouvrir son panneau ne la montrerait pas), sinon
   * au bouton de son panneau réduit, sinon à « Filtrer ».
   */
  private _focusSurTicket(ticketId: string): void {
    const etat = this._etat;
    const cartes = [...this.renderRoot.querySelectorAll<HTMLElement>(`[data-carte][data-ticket="${ticketId}"]`)];
    const t = etat?.tickets.get(ticketId);
    const masque = !!etat && this.filtrable(etat) && this._presence(etat, ticketId) === "masque";
    (
      cartes.find((c) => !c.closest("[hidden]")) ??
      (t && !masque ? this._boutonPanneauReduit(t) : undefined) ??
      boutonFiltrer(this.renderRoot)
    )?.focus();
  }

  // ------------------------------------------------------------------
  // Points d'extension du socle

  protected override choixModeEnfants(): ChoixModeEnfants {
    return this._choixModeEnfants;
  }

  protected override versionAttendue(): string | undefined {
    return this.panel?.config?.version;
  }

  protected override _etroit(): boolean {
    return this.narrow || this._largeurEtroite;
  }

  protected override surEnfantChoisi(): void {
    this._courante = null;
  }

  protected override surVueChoisie(): void {
    this._courante = null;
  }

  protected override avantEcranEnfant(): void {
    this._fiche = null;
  }

  /** P3-h : « Gérer » de l'écran « Envies » : Paramètres, section des envies proposées. */
  protected override surGererEnvies(): void {
    this._ouvrirParametres("", "envies");
  }

  // ------------------------------------------------------------------
  // P3-e : modèles de tâches

  /** Bouton « Modèles » : parent, hors Paramètres et mode enfants, serveur qui envoie les modèles. */
  private _boutonModeles(etat: EtatTableau): boolean {
    return (
      this._acteur(etat).profil === "parent" &&
      etat.modeles !== null &&
      this._ecran !== "parametres" &&
      !this._ecranEnfant &&
      !this._modeEnfantsActif(etat)
    );
  }

  protected override _contexte(etat: EtatTableau): Contexte {
    return {
      ...super._contexte(etat),
      panneaux: this._panneaux(etat),
      modeles: this._boutonModeles(etat),
      menuModeles: this._menuModeles,
      filtrable: this.filtrable(etat),
    };
  }

  // ------------------------------------------------------------------
  // P3-l : filtrer dans chaque vue

  /** Ni en mode enfants, ni sur un écran partagé sans enfant choisi (sa vue ignore _vue). */
  protected override filtrable(etat: EtatTableau): boolean {
    return !this._modeEnfantsActif(etat) && !(etat.moi.profil === "ecran" && !this._enfant);
  }

  /** Le message « masqué par les filtres » affiché, et la vue dont il parle. */
  private _messageMasque: { id: number; vue: Vue | null } | null = null;

  private _effacerFiltres(): void {
    const action = this._vue && actionEffacer(this._vue);
    if (action) this._agir(action);
    void this.updateComplete.then(() => boutonFiltrer(this.renderRoot)?.focus());
  }

  private _presence(etat: EtatTableau, id: string): "montre" | "masque" | "absent" {
    const vue = this._vue;
    return vue ? presence(etat, vue, id, this._maintenant, this.ecranTaches(etat, vue)) : "absent";
  }

  /** Q5 : des tickets viennent d'être écrits, et les filtres les masquent (un seul message, tableau affiché). */
  private _signalerMasques(ecrits: readonly { id: string; geste: "cree" | "enregistre" | "deplace" | "fait" }[]): void {
    const etat = this._etat;
    if (!etat || this._ecran !== "tableau" || this._ecranEnfant || !this.filtrable(etat)) return;
    const masques = ecrits.filter((e) => this._presence(etat, e.id) === "masque");
    if (!masques.length) return;
    const gestes = [...new Set(masques.map((e) => e.geste))];
    const id = this.informer(() => gestes.map((g) => textes.filtrer.masque[g]).join(". "), {
      libelle: () => textes.filtrer.toutEffacer,
      faire: () => this._effacerFiltres(),
    });
    this._messageMasque = { id, vue: this._vue };
  }

  /** Vue ou filtres changés : le message ne dit plus vrai, et son « Tout effacer » viserait la nouvelle vue. */
  private _fermerMessageMasque(): void {
    if (!this._messageMasque || this._messageMasque.vue === this._vue) return;
    this._fermerNotification(this._messageMasque.id);
    this._messageMasque = null;
  }

  protected override apresGeste(ticketId: string, geste: "deplace" | "fait"): void {
    this._signalerMasques([{ id: ticketId, geste }]);
  }

  /**
   * Écriture demandée par la fiche : le message attend sa fermeture (derrière
   * un dialogue modal, il serait caché). Fiche déjà fermée : tout de suite,
   * ou à la fermeture de celle ouverte depuis. Un ticket qui n'était pas
   * montré avant la première écriture n'est pas signalé.
   */
  private async _depuisFiche<R>(envoi: () => Promise<R>, ticketDe: (r: R) => Ticket | null): Promise<R> {
    const fiche = this._fiche;
    const avant = this._etat;
    const r = await envoi();
    const t = ticketDe(r);
    if (!t || !avant || this._aSignaler.some((e) => e.fiche === fiche && e.id === t.id)) return r;
    const cree = !avant.tickets.has(t.id);
    if (!cree && this._presence(avant, t.id) !== "montre") return r;
    const geste = cree ? "cree" : "enregistre";
    const ouverte = this._fiche;
    if (ouverte) this._aSignaler.push({ fiche: ouverte, id: t.id, geste });
    else if (fiche) this._signalerMasques([{ id: t.id, geste }]);
    return r;
  }

  protected override _agir(action: ActionPanneau): void {
    if (action.type === "modeles") {
      this._basculerMenuModeles();
      return;
    }
    super._agir(action);
  }

  private _basculerMenuModeles(): void {
    if (this._menuModeles) {
      this._fermerMenuModeles();
      return;
    }
    // Ouvrir la feuille ferme le message (maquette).
    for (const n of this._notifications) if (n.info) this._fermerNotification(n.id);
    this._menuModeles = true;
  }

  /** Ferme la feuille ; le focus revient au bouton « Modèles ». */
  private _fermerMenuModeles(): void {
    if (!this._menuModeles) return;
    this._menuModeles = false;
    void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>("[data-modeles]")?.focus());
  }

  /** « Gérer » ou « Créer un modèle » : Paramètres › Modèles de tâches. */
  private _gererModeles(): void {
    this._menuModeles = false;
    this._ouvrirParametres("modeles");
  }

  /**
   * Un toucher (ou « Créer pour … ») : modele/appliquer, un seul à la fois.
   * Le message du serveur s'affiche, avec « Annuler » si un ticket a été créé ;
   * les cartes créées sont mises en valeur.
   */
  async appliquerModele(modeleId: string, champs: Remplacements = {}): Promise<void> {
    if (this._applicationEnCours) return;
    this._applicationEnCours = true;
    this._fermerMenuModeles();
    try {
      const r = await this._exigerClient().appel<ResultatApplication>("modele/appliquer", {
        modele_id: modeleId,
        ...champs,
      });
      if (this._etat) {
        let etat = this._etat;
        for (const t of r.tickets) etat = appliquerTicket(etat, t);
        this._majEtat(marquerCrees(etat, r.ticket_ids));
      }
      const tickets = r.tickets;
      // P3-f (analyse 3.7) : le message est recomposé dans la langue de l'écran.
      const etat = this._etat;
      const modele = etat?.modeles?.get(modeleId);
      // P3-l : le message garde « Annuler » ; « Tout effacer » est près des puces.
      const masques =
        etat && this.filtrable(etat) ? tickets.filter((x) => this._presence(etat, x.id) === "masque").length : 0;
      const suite = () => (masques ? ` ${textes.filtrer.masque.modele(masques)}` : "");
      this.informer(
        etat && modele ? () => messageApplication(modele, r, etat) + suite() : () => r.message + suite(),
        tickets.length
          ? { libelle: () => textes.modeles.annuler, faire: () => void this._annulerApplication(tickets) }
          : undefined,
      );
    } catch (erreur) {
      this.notifier(vivant(() => traduireErreur(erreur, false)));
    } finally {
      this._applicationEnCours = false;
    }
  }

  /** « Annuler » : modele/annuler avec les tickets reçus, puis son message. */
  private async _annulerApplication(tickets: readonly Ticket[]): Promise<void> {
    try {
      const r = await this._exigerClient().appel<ResultatAnnulation>("modele/annuler", {
        tickets: tickets.map((t) => ({ ticket_id: t.id, version: t.version })),
      });
      if (this._etat) this._majEtat(marquerCrees(this._etat, []));
      this.informer(() => messageAnnulation(r.archives.length, r.gardes.length));
    } catch (erreur) {
      this.notifier(vivant(() => traduireErreur(erreur, false)));
    }
  }

  /** « Enregistrer comme modèle » : la fiche du modèle, préremplie, par-dessus la fiche. */
  private _enregistrerCommeModele(ticket: Ticket): void {
    const etat = this._etat;
    if (!etat) return;
    this._brouillonModele = brouillonDepuisTicket(ticket, dateLocaleISO(this._maintenant), etat);
  }

  private _modeleEnregistre(modele: Modele): void {
    this._brouillonModele = null;
    this.informer(() => textes.modeles.enregistre(modele.nom));
  }

  // ------------------------------------------------------------------
  // Vues enregistrées (liées à la connexion)

  protected override surClientDemarre(connexion: Connexion): void {
    this._stockage = new StockageVues(connexion, stockageLocal(), this.horloge);
    connexion.addEventListener("ready", this._surPret);
    this._chargerVues();
  }

  protected override avantArretClient(): void {
    this._connexion?.removeEventListener("ready", this._surPret);
  }

  /** Reconnexion : les vues sont relues (elles ont pu changer, ou n'avoir pas été lues). */
  private readonly _surPret = (): void => {
    this._chargerVues();
  };

  private _chargerVues(): void {
    const stockage = this._stockage;
    if (!stockage) return;
    this._chargementVues = this._chargementVues.then(async () => {
      const vues = await stockage.charger();
      // Lecture en échec passager (null) : la liste affichée est gardée.
      if (this._stockage === stockage && vues) this._vuesEnregistrees = vues;
    });
  }

  /** Vrai quand la liste des vues est lue : sinon, aucune écriture. */
  private async _vuesPretes(): Promise<boolean> {
    await this._chargementVues;
    if (this._stockage && !this._stockage.charge) {
      this._chargerVues();
      await this._chargementVues;
    }
    return this._stockage?.charge ?? false;
  }

  protected override _surChangements(changements: Changement[]): void {
    if (!this._etat) return;
    super._surChangements(changements);
    // Écrans partagés ou liaisons changés : la liste des comptes est relue.
    if (
      this._ecran === "parametres" &&
      changements.some((c) => c.collection === "ecrans" || c.collection === "membre")
    ) {
      void this._chargerUtilisateurs();
    }
    // P2-b : personne ou compte d'un membre changé : téléphones relus.
    if (this._ecran === "parametres" && changements.some((c) => c.collection === "membre")) {
      void this._chargerDestinataires();
    }
  }

  /** Nouvel état : en plus du socle, les Paramètres et la fiche. */
  protected override _majEtat(etat: EtatTableau): void {
    super._majEtat(etat);
    // P3-l : un projet, un membre ou un groupe supprimé quitte les filtres.
    if (this._vue) this._vue = nettoyerFiltres(this._vue, etat);
    // Paramètres : un acteur qui cesse d'être parent quitte l'écran (CL17).
    if (this._ecran === "parametres" && !peutAdministrer(etat.moi)) {
      this._ecran = "tableau";
      this.notifier(vivant(() => ({ titre: textes.erreurs.refusee, texte: textes.parametres.refuses })));
    }
    // Droits changés pendant la fiche (rôle, liaison, écran) : elle se ferme
    // sans rien envoyer, comme les Paramètres. Sinon « Enregistrer » d'une
    // fiche d'édition passée en formulaire simplifié créerait un doublon.
    // P3-e : le bouton disparaît (rôle changé, modèles retirés) : la feuille et le dialogue se ferment.
    if ((this._menuModeles || this._brouillonModele) && !this._boutonModeles(etat) && this._ecran !== "parametres") {
      this._menuModeles = false;
      this._brouillonModele = null;
    }
    if (this._fiche && !this._fichePermise(this._fiche, etat)) {
      this._fiche = null;
      this.notifier(vivant(() => ({ titre: textes.erreurs.refusee, texte: textes.fiche.droitsChanges })));
    }
  }

  /** La fiche ouverte correspond-elle encore aux droits de l'acteur ? */
  private _fichePermise(fiche: DemandeFiche, etat: EtatTableau): boolean {
    const acteur = this._acteur(etat);
    // P3-i (Q5) : la fiche d'une règle seule, comme l'édition : parents seulement.
    if (fiche.mode === "edition" || fiche.mode === "regle") return peutEditer(acteur);
    return peutCreer(acteur) === (fiche.simplifie ? "simplifie" : "complet");
  }

  /** Délai écoulé, « Ce n'est pas moi » ou enfant disparu : tout se ferme sans envoi. */
  protected override _retourSelecteur(): void {
    super._retourSelecteur();
    this._menuVues = false;
    this._menuModeles = false;
    this._brouillonModele = null;
    // La fiche se ferme sans rien envoyer (CL6 de P1-c, CL13 de P1-d).
    this._fiche = null;
  }

  // ------------------------------------------------------------------
  // P3-b : mode enfants (interrupteur de cet écran)

  /** Interrupteur : l'inverse de l'état affiché, mémorisé pour cet écran. */
  _basculerModeEnfants(): void {
    const etat = this._etat;
    if (!etat) return;
    const choix = basculerModeEnfants(this._modeEnfantsActif(etat));
    ecrireModeEnfants(stockageLocal(), choix);
    this._choixModeEnfants = choix;
  }

  /** « Revenir à l'automatique » : le choix mémorisé de cet écran s'efface (relecture P3-b, mineur 3). */
  _modeEnfantsAuto(): void {
    ecrireModeEnfants(stockageLocal(), "auto");
    this._choixModeEnfants = "auto";
  }

  /**
   * Bouton de création de l'en-tête : « Nouveau ticket » (parent) ; pour un
   * enfant, « J'ai une idée », masqué si la boîte à idées est fermée et la
   * création directe coupée (repli Q1).
   */
  private _creation(etat: EtatTableau, acteur: Acteur, enfants: boolean): "complet" | "simplifie" | "" {
    const mode = peutCreer(acteur);
    if (mode !== "simplifie") return mode ?? "";
    if (enfants) return peutProposerIdee(acteur, etat.reglages) ? "simplifie" : "";
    return statutsCreation(acteur, etat, ["idee", "a_faire"]).length ? "simplifie" : "";
  }

  /** En mode enfants, « J'ai une idée » ouvre le formulaire par pictos ; sinon la fiche. */
  private _creer(etat: EtatTableau, acteur: Acteur, enfants: boolean): void {
    if (acteur.profil === "parent") {
      this._ouvrirCreation("a_faire");
      return;
    }
    if (enfants) {
      this._ouvrirEcranEnfant({ type: "idee", envie: false });
      return;
    }
    this._ouvrirCreation(statutsCreation(acteur, etat, ["idee", "a_faire"])[0] ?? "idee");
  }

  // ------------------------------------------------------------------
  // Fiche

  /**
   * Clic sur une carte : la fiche en édition pour un parent, l'aperçu sinon.
   * P3-g (relecture, I1) : en mode enfants, toujours l'aperçu, comme sur la
   * carte murale. La fiche enregistre par ticket/modifier, sans le drapeau
   * mode_enfants : un enfant y passerait la carte dans Fait sans vérification.
   */
  override _ouvrirTicket(id: string): void {
    const etat = this._etat;
    if (!etat || !etat.tickets.has(id)) return;
    if (peutEditer(this._acteur(etat)) && !this.gesteEnfants(etat)) this._fiche = { mode: "edition", ticketId: id };
    else this._apercu = id;
  }

  /** « + » : fiche de création, statut et projet préremplis (6.2). */
  override _ouvrirCreation(statut: Statut): void {
    const etat = this._etat;
    if (!etat) return;
    const acteur = this._acteur(etat);
    if (!statutsCreation(acteur, etat, [statut]).length) return;
    const vue = this._vue;
    const projetVue = vue?.type === "projet" ? (vue.projets?.[0] ?? null) : null;
    this._fiche = {
      mode: "creation",
      statut,
      projet: projetParDefaut(etat, projetVue),
      simplifie: peutCreer(acteur) === "simplifie",
    };
  }

  /**
   * Ferme la fiche demandée, si c'est toujours la fiche courante : la réponse
   * tardive d'une fiche déjà fermée ne ferme pas celle ouverte depuis.
   */
  private _fermerFiche(fiche: DemandeFiche): void {
    if (this._fiche !== fiche) return;
    this._fiche = null;
    const ecrits = this._aSignaler.filter((e) => e.fiche === fiche);
    this._aSignaler = [];
    this._signalerMasques(ecrits);
    if (fiche.mode === "regle") {
      // Le focus revient à « Modifier la règle », dans les Paramètres.
      void this.updateComplete.then(() => {
        this.renderRoot
          .querySelector(`[data-regle="${fiche.recurrenceId}"]`)
          ?.querySelector<HTMLElement>("button.modifier-regle")
          ?.focus();
      });
      return;
    }
    if (fiche.mode !== "edition") return;
    void this.updateComplete.then(() => this._focusSurTicket(fiche.ticketId));
  }

  private _apiFiche(): ApiFiche {
    const client = () => this._exigerClient();
    return {
      creer: (champs) => this._depuisFiche(() => client().creer(champs), (t) => t),
      modifier: (id, version, champs) => this._depuisFiche(() => client().modifier(id, version, champs), (t) => t),
      valider: (t, nature) => this._depuisFiche(() => client().valider(t, nature), (x) => x),
      ecarter: (t) => client().ecarter(t),
      archiver: (t) => client().archiver(t),
      supprimer: (t) => client().supprimer(t),
      creerRecurrence: (champs) => this._depuisFiche(() => client().creerRecurrence(champs), (r) => r.ticket),
      modifierRecurrence: (id, version, champs) =>
        this._depuisFiche(() => client().modifierRecurrence(id, version, champs), (r) => r.ticket),
      activerRecurrence: (id, version, active) => client().activerRecurrence(id, version, active),
      apercuRecurrence: (champs) => client().apercuRecurrence(champs),
    };
  }

  /** P3-a : « Ouvrir la carte » depuis les Paramètres : retour au tableau, fiche ouverte. */
  private _ouvrirCarteDepuisParametres(id: string): void {
    this._ecran = "tableau";
    this._ouvrirTicket(id);
  }

  /**
   * P3-i (Q5) : « Modifier la règle » depuis les Paramètres : la fiche de la
   * règle seule s'ouvre par-dessus (une règle qui attend n'a pas de carte).
   */
  private _ouvrirRegleDepuisParametres(id: string): void {
    const etat = this._etat;
    if (!etat || !etat.recurrences.has(id) || !peutEditer(this._acteur(etat))) return;
    this._fiche = { mode: "regle", recurrenceId: id };
  }

  // ------------------------------------------------------------------
  // Paramètres

  private _ouvrirParametres(page: "" | "modeles" = "", section = ""): void {
    this._oublierParametresMontres();
    this._sectionParametres = section;
    this._ecran = "parametres";
    this._pageParametres = page;
    this._menuModeles = false;
    this._fiche = null;
    this._apercu = null;
    this._ecranEnfant = null;
    void this._chargerUtilisateurs();
    void this._chargerDestinataires();
  }

  /** P2-b : relit les téléphones des parents (lecture, aucun état touché). */
  private async _chargerDestinataires(): Promise<void> {
    const client = this._client;
    if (!client) return;
    try {
      this._destinataires = await client.destinatairesNotifications();
      this._erreurDestinataires = false;
    } catch {
      this._erreurDestinataires = true;
    }
  }

  /** P2-b : message de test, puis relecture des téléphones. */
  private async _testerNotification(membreId: string): Promise<ResultatTest> {
    const resultat = await this._exigerClient().testerNotification(membreId);
    void this._chargerDestinataires();
    return resultat;
  }

  // ------------------------------------------------------------------
  // P2-b : lien d'une notification (/kanban-familial/ticket/<id>)

  /** P3-b : le fond du mode enfants couvre tout le panneau (hôte compris). */
  protected override updated(changes: PropertyValues<this>): void {
    super.updated(changes);
    this.toggleAttribute("data-mode-enfants", this.renderRoot.querySelector(".panneau.mode-enfants") !== null);
  }

  protected override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);
    if (changes.has("route") || changes.has("_etat")) this._traiterLien();
    this._fermerMessageMasque();
  }

  /**
   * route.path /ticket/<id> : dès que l'instantané est chargé, ouvre
   * l'aperçu du ticket (ou un message s'il n'est plus sur le tableau), puis
   * ramène l'URL au préfixe du panneau, pour qu'un rechargement ou un retour
   * ne le rouvre pas. Le même chemin n'est traité qu'une fois.
   */
  private _traiterLien(): void {
    const route = this.route as { prefix?: string; path?: string } | undefined;
    const chemin = route?.path ?? "";
    const trouve = /^\/ticket\/([^/?#]+)(\/modifier)?\/?$/.exec(chemin);
    const verifier = /^\/a-verifier(?:\/([^/?#]+))?\/?$/.exec(chemin);
    if (!trouve && !verifier) {
      this._cheminTraite = null;
      return;
    }
    if (chemin === this._cheminTraite || !this._etat) return;
    this._cheminTraite = chemin;
    if (verifier) {
      this._lienAVerifier(verifier[1]);
      this._revenirAuPrefixe(route?.prefix);
      return;
    }
    if (!trouve) return;
    let id = trouve[1];
    try {
      id = decodeURIComponent(id);
    } catch {
      // Identifiant mal encodé : cherché tel quel.
    }
    if (this._etat.tickets.has(id)) {
      this._ecran = "tableau";
      this._fiche = null;
      // /modifier : la fiche pour qui peut éditer, l'aperçu sinon ; sans
      // /modifier (notification) : toujours l'aperçu (confirmé le 30/11/2026).
      if (trouve[2]) this._ouvrirTicket(id);
      else this._apercu = id;
    } else {
      this.notifier(vivant(() => ({ titre: textes.erreurs.introuvable, texte: textes.lien.absent })));
    }
    this._revenirAuPrefixe(route?.prefix);
  }

  /**
   * P3-g : /a-verifier ouvre la liste « À vérifier » ; /a-verifier/<id>
   * (notification) l'ouvre avec le formulaire « Pas encore » de ce ticket.
   * Un ticket qui n'attend plus : la liste, et le message du lien absent.
   */
  private _lienAVerifier(brut: string | undefined): void {
    const etat = this._etat;
    if (!etat) return;
    let id = brut;
    if (id) {
      try {
        id = decodeURIComponent(id);
      } catch {
        // Identifiant mal encodé : cherché tel quel.
      }
    }
    this._ecran = "tableau";
    this._fiche = null;
    // Relecture P3-g (M4) : un parent en mode enfants ne vérifie pas ; le
    // lien le lui dit au lieu de ne rien faire.
    if (this._acteur(etat).profil === "parent" && this.gesteEnfants(etat)) {
      this.informer(() => textes.verification.quitterModeEnfants);
      return;
    }
    const attend = id ? etat.tickets.get(id)?.verification?.etat === "a_verifier" : false;
    this._ouvrirEcranEnfant({ type: "a-verifier", ...(id && attend ? { ticketId: id } : {}) });
    if (id && !etat.tickets.has(id)) {
      this.notifier(vivant(() => ({ titre: textes.erreurs.introuvable, texte: textes.lien.absent })));
    }
  }

  /** Remplace l'URL par celle du panneau, comme la navigation de HA. */
  private _revenirAuPrefixe(prefixe: string | undefined): void {
    const cible = prefixe || "/kanban-familial";
    try {
      history.replaceState(history.state, "", cible);
    } catch {
      // Page isolée (démonstration) : seul l'événement compte.
    }
    window.dispatchEvent(
      new CustomEvent("location-changed", { detail: { replace: true }, bubbles: true, composed: true }),
    );
  }

  /** Relit les comptes HA ; rend la liste fraîche, ou null en cas d'échec. */
  private async _chargerUtilisateurs(): Promise<UtilisateurHA[] | null> {
    const client = this._client;
    if (!client) return null;
    try {
      const r = await client.lecture<{ utilisateurs: UtilisateurHA[] }>("utilisateurs");
      this._utilisateurs = r?.utilisateurs ?? [];
      this._erreurComptes = false;
      return this._utilisateurs;
    } catch {
      this._erreurComptes = true;
      return null;
    }
  }

  // ------------------------------------------------------------------
  // Vues

  private _choisirOnglet(choix: ChoixVue): void {
    const etat = this._etat;
    if (!etat) return;
    const acteur = this._acteur(etat);
    if (choix.startsWith("enr:")) {
      this._ouvrirVueEnregistree(choix.slice(4));
      return;
    }
    let vue: Vue;
    if (choix === "globale") vue = vueGlobale();
    else if (choix === "projet") vue = vueProjet(projetsActifs(etat)[0]?.id ?? null);
    else if (choix === "mes-taches" && acteur.membreId) vue = vueMesTaches(acteur.membreId);
    else if (acteur.membreId && !acteur.ecranPartage) vue = vueMesTaches(acteur.membreId);
    else vue = vueGroupe(groupeEnfants(etat)?.id ?? groupesFiltres(etat)[0]?.id ?? null);
    this._vue = vue;
    this._courante = null;
  }

  private _ouvrirVueEnregistree(id: string): void {
    const etat = this._etat;
    const v = this._vuesEnregistrees.find((x) => x.id === id);
    if (!etat || !v) return;
    this._vue = ouvrirVue(v, etat);
    if (this._vue.type === "projet" && !this._vue.projets) {
      this._vue = { ...this._vue, projets: projetsActifs(etat)[0] ? [projetsActifs(etat)[0].id] : null };
    }
    this._courante = id;
    this._menuVues = false;
  }

  /**
   * Modifie la liste une fois lue : le calcul part de la liste du serveur,
   * jamais d'une liste vide parce que la lecture n'est pas finie.
   */
  /**
   * Écrit la liste modifiée. En cas d'échec, la liste d'avant revient (si
   * rien ne l'a changée entre-temps) et le message est renvoyé au menu, qui
   * l'affiche : un message du panneau resterait caché derrière le dialogue
   * modal. Il n'est notifié que si le menu a été fermé entre-temps.
   */
  private async _sauverVues(
    calcul: (vues: VueEnregistree[]) => VueEnregistree[],
  ): Promise<string | null> {
    const stockage = this._stockage;
    let ok = false;
    if ((await this._vuesPretes()) && stockage && this._stockage === stockage) {
      const precedente = this._vuesEnregistrees;
      const vues = calcul(precedente);
      this._vuesEnregistrees = vues;
      ok = await stockage.enregistrer(vues);
      if (!ok && this._vuesEnregistrees === vues) this._vuesEnregistrees = precedente;
    }
    if (ok) return null;
    if (!this._menuVues) this.notifier(vivant(() => ({ titre: textes.erreurs.erreur, texte: textes.vues.nonEnregistree })));
    return textes.vues.nonEnregistree;
  }

  private async _enregistrerVue(nom: string): Promise<string | null> {
    const actuelle = this._vue;
    if (!actuelle) return null;
    if (!(await this._vuesPretes())) return textes.vues.nonEnregistree;
    const erreur = verifierNouvelleVue(nom, this._vuesEnregistrees);
    if (erreur) return erreur;
    const vue = creerVue(nom, actuelle);
    const echec = await this._sauverVues((vues) => [...vues, vue]);
    if (!echec) this._courante = vue.id;
    return echec;
  }

  private _epinglerVue(id: string): Promise<string | null> {
    return this._sauverVues((vues) =>
      vues.map((v) => (v.id === id ? { ...v, epinglee: !v.epinglee } : v)),
    );
  }

  private async _supprimerVue(id: string): Promise<string | null> {
    const echec = await this._sauverVues((vues) => vues.filter((v) => v.id !== id));
    if (!echec && this._courante === id) this._courante = null;
    return echec;
  }

  // ------------------------------------------------------------------
  // Rendu

  /** La fiche ouverte (ticket, création ou, P3-i, règle seule). */
  private _ficheHtml(ctx: Contexte) {
    const fiche = this._fiche;
    return fiche
      ? html`<kf-fiche
          .ctx=${ctx}
          .demande=${fiche}
          .ticket=${fiche.mode === "edition" ? this._etat?.tickets.get(fiche.ticketId) : undefined}
          .simplifie=${fiche.mode === "creation" && fiche.simplifie}
          .aujourdhui=${dateLocaleISO(this._maintenant)}
          .ouvrirIcones=${this.ouvrirIcones}
          .api=${this._apiFiche()}
          .surEnregistrerModele=${fiche.mode === "edition" && this._acteur(ctx.etat).profil === "parent" && ctx.etat.modeles
            ? (t: Ticket) => this._enregistrerCommeModele(t)
            : null}
          .surFermer=${() => this._fermerFiche(fiche)}
        ></kf-fiche>`
      : nothing;
  }

  private _dialogues(ctx: Contexte) {
    return html`${this._ficheHtml(ctx)}
    ${this._brouillonModele
      ? html`<kf-fiche-modele
          .ctx=${ctx}
          .modele=${null}
          .initial=${this._brouillonModele}
          .etats=${this._hass?.states ?? null}
          .dialogue=${true}
          .appel=${(nom: string, champs?: Record<string, unknown>) => this._exigerClient().appel(nom, champs)}
          .surEnregistre=${(m: Modele) => this._modeleEnregistre(m)}
          .surFermer=${() => (this._brouillonModele = null)}
        ></kf-fiche-modele>`
      : nothing}
    ${this._menuModeles && ctx.modeles
      ? html`<kf-menu-modeles
          .ctx=${ctx}
          .modeles=${modelesActifs(ctx.etat)}
          .choisirInitial=${this.choisirModele}
          .surAppliquer=${(id: string, champs: Remplacements) => void this.appliquerModele(id, champs)}
          .surGerer=${() => this._gererModeles()}
          .surFermer=${() => this._fermerMenuModeles()}
        ></kf-menu-modeles>`
      : nothing}
    ${this._dialoguesCommuns(ctx)}
    ${this._menuVues
      ? html`<kf-menu-vues
          .vues=${this._vuesEnregistrees.filter((v) => vueVisible(v, ctx.etat))}
          .surEnregistrer=${(nom: string) => this._enregistrerVue(nom)}
          .surOuvrir=${(id: string) => this._ouvrirVueEnregistree(id)}
          .surEpingler=${(id: string) => this._epinglerVue(id)}
          .surSupprimer=${(id: string) => this._supprimerVue(id)}
          .surFermer=${() => (this._menuVues = false)}
        ></kf-menu-vues>`
      : nothing}`;
  }

  override render() {
    const etroit = this._etroit();
    const etat = this._etat;
    const classes = `panneau ${etroit ? "etroit" : ""} ${
      this._etatClient === "abonne" ? "" : "hors-ligne"
    }`;
    if (!etat) {
      const message =
        this._etatClient === "indisponible"
          ? textes.etat.nonCharge
          : this._etatClient === "session_expiree"
            ? textes.etat.sessionExpiree
            : textes.etat.chargement;
      return html`<div class=${classes}>
        <kf-entete .etroit=${etroit} .etatClient=${this._etatClient}></kf-entete>
        <p class="message-central" role="status">${message}</p>
        ${this._notificationsHtml()}
      </div>`;
    }
    const ctx = this._contexte(etat);
    const acteur = ctx.acteur;
    const ecran = etat.moi.profil === "ecran";
    const enfant = this._enfant ? (etat.membres.get(this._enfant) ?? null) : null;
    const sansEnfant = ecran && ![...etat.membres.values()].some((m) => m.role === "enfant" && !m.archive);
    const selecteur = ecran && !this._enfant && !sansEnfant;
    const vue = sansEnfant && !this._enfant ? vueGlobale() : (this._vue ?? vueGlobale());
    const parametres = this._ecran === "parametres" && peutAdministrer(etat.moi);
    // P3-b : tableau des enfants (et sélecteur habillé sur la tablette).
    const enfants = this._modeEnfantsActif(etat) && !sansEnfant;
    const tableauEnfants = enfants && !parametres && !selecteur;
    return html`<div class="${classes} ${enfants && !parametres ? "mode-enfants" : ""}">
      <kf-entete
        .modeEnfants=${enfants && !parametres}
        .interrupteur=${parametres ? null : typeInterrupteur(etat.moi, enfants)}
        .horloge=${this.horloge}
        .surModeEnfants=${() => this._basculerModeEnfants()}
        .retourAuto=${etat.moi.profil === "parent" && !parametres && this._choixModeEnfants !== "auto"}
        .surRetourAuto=${() => this._modeEnfantsAuto()}
        .ctx=${ctx}
        .vue=${selecteur || parametres ? null : vue}
        .epinglees=${this._vuesEnregistrees.filter((v) => v.epinglee && vueVisible(v, etat))}
        .courante=${this._courante}
        .etatClient=${this._etatClient}
        .etroit=${etroit}
        .menuVues=${!ecran && !parametres}
        .enfant=${enfant}
        .ecran=${ecran}
        .surOnglet=${(c: ChoixVue) => this._choisirOnglet(c)}
        .surRecherche=${(q: string) => {
          if (this._vue) this._vue = { ...this._vue, recherche: q };
        }}
        .surMenuVues=${() => (this._menuVues = true)}
        .surPasMoi=${() => this._ecranPartage.oublier()}
        .creation=${selecteur || parametres ? "" : this._creation(etat, acteur, enfants)}
        .parametres=${peutAdministrer(etat.moi) && !parametres}
        .surCreer=${() => this._creer(etat, acteur, enfants)}
        .modeles=${ctx.modeles ?? false}
        .menuModeles=${this._menuModeles}
        .surModeles=${() => this._basculerMenuModeles()}
        .surParametres=${() => this._ouvrirParametres()}
        .aValider=${acteur.profil === "parent" && !parametres ? ideesAValider(etat.tickets.values()).length : 0}
        .surAValider=${() => this._ouvrirEcranEnfant({ type: "a-valider" })}
        .aVerifier=${acteur.profil === "parent" && !parametres && !enfants ? aVerifier(etat.tickets.values()).length : 0}
        .surAVerifier=${() => this._ouvrirEcranEnfant({ type: "a-verifier" })}
      ></kf-entete>
      ${this._bandeaux(etat, acteur)}
      <div class="contenu">
        ${!parametres && !selecteur && this._ecranEnfant
          ? this._ecranPlein(ctx, this._ecranEnfant)
          : parametres
          ? html`<kf-parametres
              .ctx=${ctx}
              .utilisateurs=${this._utilisateurs}
              .erreurComptes=${this._erreurComptes}
              .destinataires=${this._destinataires}
              .erreurDestinataires=${this._erreurDestinataires}
              .tester=${(id: string) => this._testerNotification(id)}
              .personnes=${personnesHA(this._hass?.states)}
              .etats=${this._hass?.states ?? null}
              .appel=${(nom: string, champs?: Record<string, unknown>) => this._exigerClient().appel(nom, champs)}
              .lireComptes=${() => this._chargerUtilisateurs()}
              .ouvrirCarte=${(id: string) => this._ouvrirCarteDepuisParametres(id)}
              .ouvrirRegle=${(id: string) => this._ouvrirRegleDepuisParametres(id)}
              .lireApercu=${(champs: Record<string, unknown>) => this._exigerClient().apercuRecurrence(champs)}
              .ouvrir=${this._sectionParametres || this.ouvrirParametres}
              .page=${this._pageParametres}
              .modeleOuvert=${this.modeleParametres}
              .surPage=${(page: "" | "modeles") => (this._pageParametres = page)}
              .surRetour=${() => (this._ecran = "tableau")}
            ></kf-parametres>`
          : selecteur
            ? html`<kf-qui-es-tu
                .etat=${etat}
                .enfants=${enfants}
                .etroit=${etroit}
                .surChoisir=${(id: string) => this._choisirEnfant(id)}
              ></kf-qui-es-tu>`
            : tableauEnfants
              ? html`<kf-vue-enfants
                  .ctx=${ctx}
                  .tickets=${ticketsVisibles(ctx.etat, ctx.maintenant)}
                  .enfants=${enfantsAffiches(etat, vue)}
                  .choisi=${acteur.profil === "enfant" ? acteur.membreId : null}
                  .ecranPartage=${ecran}
                  .felicitations=${this._felicitations}
                ></kf-vue-enfants>`
              : html`${sansEnfant
                  ? html`<div class="bandeau alerte" role="status">${textes.ecran.aucunEnfant}</div>`
                  : nothing}
                ${this._contenu(ctx, vue)}`}
      </div>
      ${selecteur
        ? nothing
        : parametres
          ? this._fiche?.mode === "regle"
            ? this._ficheHtml(ctx)
            : nothing
          : this._dialogues(ctx)}
      ${this._notificationsHtml()}
      <div data-fantome></div>
    </div>`;
  }
}

definir("kanban-familial-panel", KanbanFamilialPanel);

declare global {
  interface HTMLElementTagNameMap {
    "kanban-familial-panel": KanbanFamilialPanel;
  }
}
