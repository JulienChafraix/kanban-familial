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
 * préfixe du panneau.
 */
import type { PropertyValues } from "lit";
import { html, LitElement, nothing } from "lit";
import type { EtatClient, ObservateurClient } from "./api/client.ts";
import { ClientKanban } from "./api/client.ts";
import type { Connexion, Horloge } from "./api/connexion.ts";
import { HORLOGE_REELLE } from "./api/connexion.ts";
import type { MessageErreur } from "./api/erreurs.ts";
import { codeErreur } from "./api/erreurs.ts";
import type {
  ApercuRecurrence,
  Attente,
  Changement,
  Destinataire,
  Instantane,
  Moi,
  ResultatTest,
  Statut,
  Ticket,
  UtilisateurHA,
} from "./api/types.ts";
import type { ActionPanneau, Contexte, EtatGlisse } from "./composants/contexte.ts";
import type { ChoixVue } from "./composants/kf-entete.ts";
import type { ApiFiche, DemandeFiche } from "./composants/kf-fiche.ts";
import type { Notification } from "./composants/kf-notifications.ts";
import { DUREE_NOTIFICATION_MS } from "./composants/kf-notifications.ts";
import "./composants/kf-apercu.ts";
import "./composants/kf-barre-filtres.ts";
import "./composants/kf-confirmation.ts";
import "./composants/kf-dialogue-attente.ts";
import "./composants/kf-entete.ts";
import "./composants/kf-fiche.ts";
import "./composants/kf-menu-vues.ts";
import "./composants/kf-mobile.ts";
import "./composants/kf-notifications.ts";
import "./composants/kf-parametres.ts";
import "./composants/kf-qui-es-tu.ts";
import "./composants/kf-tableau.ts";
import "./composants/kf-vue-personne.ts";
import "./composants/kf-vue-projet.ts";
import "./composants/kf-vue-enfants.ts";
import "./composants/kf-idee-enfant.ts";
import "./composants/kf-idees-a-valider.ts";
import "./composants/kf-mes-etoiles.ts";
import type { ChampsIdee } from "./composants/kf-idee-enfant.ts";
import { ideesAValider } from "./composants/kf-idees-a-valider.ts";
import type { Felicitation } from "./composants/kf-felicitation.ts";
import { DUREE_FELICITATION_MS } from "./composants/kf-felicitation.ts";
import { nombreGains } from "./etat/etoiles.ts";
import type { ChoixModeEnfants } from "./etat/mode-enfants.ts";
import {
  basculerModeEnfants,
  ecrireModeEnfants,
  enfantsActifs,
  enfantsAffiches,
  lireModeEnfants,
  modeEnfantsActif,
  priseBloquee,
  typeInterrupteur,
} from "./etat/mode-enfants.ts";
import { definir } from "./definir.ts";
import { appliquerSurcouches, GestionDeplacements } from "./etat/deplacements.ts";
import type { Acteur } from "./etat/droits.ts";
import {
  acteurEffectif,
  lectureSeule,
  limiteAtteinte,
  peutAdministrer,
  peutCreer,
  peutDeplacer,
  peutEditer,
  peutProposerEnvie,
  peutProposerIdee,
  statutsCreation,
} from "./etat/droits.ts";
import { projetParDefaut } from "./etat/fiche.ts";
import type { EtatEntite } from "./etat/parametres.ts";
import { personnesHA } from "./etat/parametres.ts";
import { EcranPartage } from "./etat/ecran-partage.ts";
import { calculerOrdre } from "./etat/ordre.ts";
import type { EtatTableau } from "./etat/tableau.ts";
import {
  appliquerChangements,
  appliquerTicket,
  comparerTickets,
  depuisInstantane,
  remplacerMoi,
} from "./etat/tableau.ts";
import { dateLocaleISO, RAFRAICHISSEMENT_MS } from "./etat/temps.ts";
import type { VueEnregistree } from "./etat/vues-enregistrees.ts";
import {
  creerVue,
  ouvrirVue,
  StockageVues,
  verifierNouvelleVue,
  vueVisible,
} from "./etat/vues-enregistrees.ts";
import type { Bandeau, Vue } from "./etat/vues.ts";
import {
  couloirsParPersonne,
  couloirsParProjet,
  filtrer,
  groupeEnfants,
  groupesFiltres,
  libelleCompteur,
  projetsActifs,
  selection,
  ticketsVisibles,
  vueDeDepart,
  vueGlobale,
  vueGroupe,
  vueMesTaches,
  vueProjet,
} from "./etat/vues.ts";
import type { Cible } from "./glisser/cible.ts";
import type { DescriptionZone } from "./glisser/controleur.ts";
import { ControleurGlisser } from "./glisser/controleur.ts";
import { textes } from "./textes.ts";
import { styles } from "./theme.ts";
import { stylesEnfants } from "./theme-enfants.ts";

/** Seul protocole connu de ce panneau (champ protocole de l'instantané). */
export const PROTOCOLE = 1;

/** Largeur sous laquelle on passe à la disposition téléphone. */
export const LARGEUR_ETROITE_PX = 700;

/** Objet hass passé par HA (seuls les champs utilisés). */
export interface Hass {
  connection: Connexion;
  user?: { id: string; name?: string; is_admin?: boolean };
  language?: string;
  /** États des entités (P1-d : personnes person.* des Paramètres). */
  states?: Record<string, EtatEntite>;
}

export interface PanneauHA {
  config?: { version?: string };
}

/** Empreinte du module chargé (paramètre v de son URL). */
export function lireVersionModule(url: string): string | null {
  try {
    return new URL(url).searchParams.get("v");
  } catch {
    return null;
  }
}

const VERSION_MODULE = lireVersionModule(import.meta.url);

function stockageLocal(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/**
 * P3-b : écran plein du mode enfants et des parents : « J'ai une idée » (ou
 * « Une autre envie »), « Mes étoiles » d'un enfant, « Idées à valider ».
 */
export type EcranEnfant =
  | { type: "idee"; envie: boolean }
  | { type: "etoiles"; membreId: string }
  | { type: "a-valider" };

interface DemandeAttente {
  /** Ticket tel qu'il était à l'ouverture : sa version est envoyée (CL5). */
  ticket: Ticket;
  statut: Statut;
  ordre?: number;
}

export class KanbanFamilialPanel extends LitElement {
  static override styles = [styles, stylesEnfants];

  static override properties = {
    narrow: { type: Boolean },
    panel: { attribute: false },
    route: { attribute: false },
    _etat: { state: true },
    _etatClient: { state: true },
    _vue: { state: true },
    _bandeau: { state: true },
    _courante: { state: true },
    _notifications: { state: true },
    _apercu: { state: true },
    _attente: { state: true },
    _confirmation: { state: true },
    _menuVues: { state: true },
    _vuesEnregistrees: { state: true },
    _enfant: { state: true },
    _maintenant: { state: true },
    _onglet: { state: true },
    _glisse: { state: true },
    _largeurEtroite: { state: true },
    _fiche: { state: true },
    _ecran: { state: true },
    _utilisateurs: { state: true },
    _erreurComptes: { state: true },
    _destinataires: { state: true },
    _erreurDestinataires: { state: true },
    _choixModeEnfants: { state: true },
    _felicitations: { state: true },
    _ecranEnfant: { state: true },
  };

  declare narrow: boolean;
  declare panel: PanneauHA | undefined;
  declare route: unknown;
  declare _etat: EtatTableau | null;
  declare _etatClient: EtatClient;
  declare _vue: Vue | null;
  declare _bandeau: Bandeau;
  declare _courante: string | null;
  declare _notifications: Notification[];
  declare _apercu: string | null;
  declare _attente: DemandeAttente | null;
  declare _confirmation: Ticket | null;
  declare _menuVues: boolean;
  declare _vuesEnregistrees: VueEnregistree[];
  declare _enfant: string | null;
  declare _maintenant: Date;
  declare _onglet: Statut;
  declare _glisse: EtatGlisse | null;
  declare _largeurEtroite: boolean;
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
  /** P3-b : bulles « Bravo ! » en cours, par enfant. */
  declare _felicitations: ReadonlyMap<string, Felicitation>;
  /** P3-b : écran plein ouvert (idée, étoiles, idées à valider), ou null. */
  declare _ecranEnfant: EcranEnfant | null;
  private _numeroFelicitation = 0;
  private readonly _minuteriesFelicitations = new Map<string, unknown>();
  /** P2-b : chemin /ticket/<id> déjà traité (une seule fois). */
  private _cheminTraite: string | null = null;
  /** Page de démonstration : recherche d'icônes ouverte, section ouverte. */
  ouvrirIcones = false;
  ouvrirParametres = "";

  /** Empreinte du module chargé (injectable pour les tests). */
  versionModule: string | null = VERSION_MODULE;
  /** Minuteries (injectables pour les tests). */
  horloge: Horloge = HORLOGE_REELLE;

  private _hass: Hass | undefined;
  private _connexion: Connexion | null = null;
  private _client: ClientKanban | null = null;
  private _stockage: StockageVues | null = null;
  /** Lecture des vues en cours : une écriture l'attend. */
  private _chargementVues: Promise<void> = Promise.resolve();
  private _intervalle: ReturnType<typeof setInterval> | null = null;
  private _observateurTaille: ResizeObserver | null = null;
  private _numeroNotification = 0;
  /** Minuteries de fermeture des messages, par numéro. */
  private readonly _minuteriesNotifications = new Map<number, unknown>();
  private readonly _ecranPartage: EcranPartage;
  private readonly _deplacements: GestionDeplacements;
  private readonly _glisser: ControleurGlisser;

  constructor() {
    super();
    // hass affecté avant la définition de l'élément : propriété propre à reprendre.
    if (Object.prototype.hasOwnProperty.call(this, "hass")) {
      const hass = (this as unknown as { hass: Hass | undefined }).hass;
      delete (this as unknown as { hass?: Hass }).hass;
      this._hass = hass;
    }
    this.narrow = false;
    this.panel = undefined;
    this.route = undefined;
    this._etat = null;
    this._etatClient = "arrete";
    this._vue = null;
    this._bandeau = null;
    this._courante = null;
    this._notifications = [];
    this._apercu = null;
    this._attente = null;
    this._confirmation = null;
    this._menuVues = false;
    this._vuesEnregistrees = [];
    this._enfant = null;
    this._maintenant = new Date();
    this._onglet = "en_cours";
    this._glisse = null;
    this._largeurEtroite = false;
    this._fiche = null;
    this._ecran = "tableau";
    this._utilisateurs = null;
    this._erreurComptes = false;
    this._destinataires = null;
    this._erreurDestinataires = false;
    this._choixModeEnfants = lireModeEnfants(stockageLocal());
    this._felicitations = new Map();
    this._ecranEnfant = null;
    this._ecranPartage = new EcranPartage(() => this._retourSelecteur(), {
      setTimeout: (f, ms) => this.horloge.setTimeout(f, ms),
      clearTimeout: (p) => this.horloge.clearTimeout(p),
    });
    this._deplacements = new GestionDeplacements(
      (d) => this._exigerClient().deplacer(d.ticket, d.statut, d.ordre, d.attente),
      (m, erreur) => this._notifierRefus(m, erreur),
      () => this.requestUpdate(),
    );
    this._glisser = new ControleurGlisser(this, {
      racine: () => this.renderRoot as ParentNode,
      autorisee: (id, zone) => this._zoneAutorisee(id, zone),
      surDebut: (ticketId, couloir, interdites) => {
        this._glisse = { ticketId, couloir, zonesInterdites: new Set(interdites), cible: null };
      },
      surSurvol: (cible) => {
        const g = this._glisse;
        // Pas de nouveau rendu tant que la cible ne change pas.
        if (!g || (g.cible?.zoneId === cible?.zoneId && g.cible?.index === cible?.index)) return;
        this._glisse = { ...g, cible };
      },
      surDepot: (id, cible) => this._deposer(id, cible),
      surFin: () => {
        this._glisse = null;
      },
      surClic: (id) => this._ouvrirTicket(id),
    });
  }

  // ------------------------------------------------------------------
  // Propriétés de HA

  get hass(): Hass | undefined {
    return this._hass;
  }

  /**
   * HA réaffecte hass à chaque changement d'état de la maison : aucun rendu
   * ici. Seule une nouvelle connexion relance le client (CL1).
   */
  set hass(hass: Hass | undefined) {
    this._hass = hass;
    const connexion = hass?.connection ?? null;
    if (connexion !== this._connexion && this.isConnected) this._demarrerClient();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._demarrerClient();
    this._intervalle = setInterval(() => {
      this._maintenant = new Date();
    }, RAFRAICHISSEMENT_MS);
    for (const type of ["pointerdown", "keydown", "wheel", "touchstart"]) {
      this.addEventListener(type, this._surActivite, { passive: true, capture: true });
    }
    if (typeof ResizeObserver !== "undefined") {
      this._observateurTaille = new ResizeObserver((entrees) => {
        const largeur = entrees[0]?.contentRect.width ?? 0;
        if (largeur > 0) this._largeurEtroite = largeur < LARGEUR_ETROITE_PX;
      });
      this._observateurTaille.observe(this);
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._arreterClient();
    // Panneau détaché : la tablette revient à « personne » (pas d'au_nom_de
    // hérité au rattachement), et le délai d'inactivité est coupé.
    this._ecranPartage.oublier();
    this._ecranPartage.arreter();
    this._fermerNotifications();
    this._fermerFelicitations();
    if (this._intervalle !== null) clearInterval(this._intervalle);
    this._intervalle = null;
    for (const type of ["pointerdown", "keydown", "wheel", "touchstart"]) {
      this.removeEventListener(type, this._surActivite, { capture: true });
    }
    this._observateurTaille?.disconnect();
    this._observateurTaille = null;
  }

  private readonly _surActivite = (): void => {
    this._ecranPartage.activite();
  };

  // ------------------------------------------------------------------
  // Client WebSocket

  private _exigerClient(): ClientKanban {
    if (!this._client) throw { code: 3, message: textes.erreurs.connexionPerdue };
    return this._client;
  }

  private _arreterClient(): void {
    this._connexion?.removeEventListener("ready", this._surPret);
    this._client?.arreter();
    this._client = null;
    this._connexion = null;
  }

  private _demarrerClient(): void {
    const connexion = this._hass?.connection ?? null;
    if (connexion === this._connexion && this._client) return;
    this._arreterClient();
    if (!connexion) return;
    this._connexion = connexion;
    const observateur: ObservateurClient = {
      surEtat: (etat) => this._surEtatClient(etat),
      surInstantane: (i) => this._surInstantane(i),
      surChangements: (c) => this._surChangements(c),
      surMoi: (moi) => this._surMoi(moi),
      surTicket: (t) => this._majEtat(appliquerTicket(this._exigerEtat(), t)),
    };
    this._client = new ClientKanban(connexion, observateur, this.horloge);
    this._client.auNomDe = this._enfant;
    this._client.demarrer();
    this._stockage = new StockageVues(connexion, stockageLocal(), this.horloge);
    connexion.addEventListener("ready", this._surPret);
    this._chargerVues();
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

  private _exigerEtat(): EtatTableau {
    if (!this._etat) throw new Error("état absent");
    return this._etat;
  }

  private _surEtatClient(etat: EtatClient): void {
    this._etatClient = etat;
    if (etat === "deconnecte" || etat === "indisponible" || etat === "session_expiree") {
      // Les cartes reviennent à l'état connu ; rien ne s'envoie hors ligne.
      this._deplacements.annulerSurcouches();
      this._glisser.annuler();
      this._attente = null;
      this._confirmation = null;
    }
  }

  private _surInstantane(instantane: Instantane): void {
    const premier = this._etat === null;
    const etat = depuisInstantane(instantane);
    if (premier || this._vue === null) {
      const depart = vueDeDepart(etat.moi, etat);
      this._vue = depart.vue;
      this._bandeau = depart.bandeau;
    }
    this._majEtat(etat);
  }

  private _surChangements(changements: Changement[]): void {
    if (!this._etat) return;
    this._majEtat(appliquerChangements(this._etat, changements));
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

  private _surMoi(moi: Moi): void {
    if (!this._etat) return;
    this._majEtat(remplacerMoi(this._etat, moi));
  }

  /** Nouvel état : contrôles de l'écran partagé, du glissement et des dialogues. */
  private _majEtat(etat: EtatTableau): void {
    const ancien = this._etat;
    this._etat = etat;
    if (
      ancien &&
      (ancien.moi.profil !== etat.moi.profil || ancien.moi.membre_id !== etat.moi.membre_id)
    ) {
      // Liaison changée : la disponibilité de « Mes tâches » (bandeau) est
      // recalculée, la vue courante de l'utilisateur est gardée.
      this._bandeau = vueDeDepart(etat.moi, etat).bandeau;
    }
    if (etat.moi.profil === "ecran") this._ecranPartage.verifier(etat);
    else if (this._enfant) this._ecranPartage.oublier();
    const glisse = this._glisse;
    if (glisse && ancien) {
      const avant = ancien.tickets.get(glisse.ticketId);
      const apres = etat.tickets.get(glisse.ticketId);
      if (!apres || (avant && apres.version !== avant.version)) {
        this._glisser.annuler();
        this._glisse = null;
        this.notifier({ titre: textes.erreurs.conflitVersion, texte: textes.erreurs.glissementAnnule });
      }
    }
    if (this._apercu && !etat.tickets.has(this._apercu)) {
      this._apercu = null;
      this.notifier({ titre: textes.erreurs.introuvable, texte: textes.apercu.disparu });
    }
    if (this._attente && !etat.tickets.has(this._attente.ticket.id)) this._attente = null;
    // Paramètres : un acteur qui cesse d'être parent quitte l'écran (CL17).
    if (this._ecran === "parametres" && !peutAdministrer(etat.moi)) {
      this._ecran = "tableau";
      this.notifier({ titre: textes.erreurs.refusee, texte: textes.parametres.refuses });
    }
    if (this._confirmation && !etat.tickets.has(this._confirmation.id)) this._confirmation = null;
    // Droits changés pendant la fiche (rôle, liaison, écran) : elle se ferme
    // sans rien envoyer, comme les Paramètres. Sinon « Enregistrer » d'une
    // fiche d'édition passée en formulaire simplifié créerait un doublon.
    if (this._fiche && !this._fichePermise(this._fiche, etat)) {
      this._fiche = null;
      this.notifier({ titre: textes.erreurs.refusee, texte: textes.fiche.droitsChanges });
    }
    // P3-b : un écran qui n'a plus lieu d'être se ferme, sans rien envoyer.
    if (this._ecranEnfant && !this._ecranEnfantPermis(this._ecranEnfant, etat)) this._ecranEnfant = null;
  }

  /** L'écran plein ouvert correspond-il encore à l'acteur et aux réglages ? */
  private _ecranEnfantPermis(ecran: EcranEnfant, etat: EtatTableau): boolean {
    const acteur = this._acteur(etat);
    if (ecran.type === "a-valider") return acteur.profil === "parent";
    if (ecran.type === "idee") {
      return ecran.envie ? peutProposerEnvie(acteur, etat.reglages) : peutProposerIdee(acteur, etat.reglages);
    }
    const membre = etat.membres.get(ecran.membreId);
    if (!membre || membre.role !== "enfant" || etat.reglages.etoiles_actives === false) return false;
    return acteur.profil === "parent" || acteur.membreId === ecran.membreId;
  }

  /** La fiche ouverte correspond-elle encore aux droits de l'acteur ? */
  private _fichePermise(fiche: DemandeFiche, etat: EtatTableau): boolean {
    const acteur = this._acteur(etat);
    if (fiche.mode === "edition") return peutEditer(acteur);
    return peutCreer(acteur) === (fiche.simplifie ? "simplifie" : "complet");
  }

  // ------------------------------------------------------------------
  // Messages

  notifier(message: MessageErreur & { doux?: boolean }): void {
    const id = ++this._numeroNotification;
    this._notifications = [...this._notifications, { id, ...message }];
    this._minuteriesNotifications.set(
      id,
      this.horloge.setTimeout(() => this._fermerNotification(id), DUREE_NOTIFICATION_MS),
    );
  }

  /**
   * Refus d'une commande de ticket. P3-b : en mode enfants, la limite
   * d'en-cours donne un message doux (« Termine d'abord une tâche »).
   */
  private _notifierRefus(message: MessageErreur, erreur: unknown): void {
    if (this._etat && this._modeEnfantsActif(this._etat) && codeErreur(erreur) === "limite_en_cours") {
      this.notifier({ titre: "", texte: textes.enfants.limiteDouce, doux: true });
      return;
    }
    this.notifier(message);
  }

  private _fermerNotification(id: number): void {
    const minuterie = this._minuteriesNotifications.get(id);
    if (minuterie !== undefined) this.horloge.clearTimeout(minuterie);
    this._minuteriesNotifications.delete(id);
    this._notifications = this._notifications.filter((n) => n.id !== id);
  }

  /** Tous les messages se ferment, minuteries comprises. */
  private _fermerNotifications(): void {
    for (const minuterie of this._minuteriesNotifications.values()) {
      this.horloge.clearTimeout(minuterie);
    }
    this._minuteriesNotifications.clear();
    if (this._notifications.length) this._notifications = [];
  }

  // ------------------------------------------------------------------
  // Écran partagé

  private _choisirEnfant(id: string): void {
    this._ecranPartage.choisir(id);
    // P3-b : un autre enfant ne reprend pas l'écran de l'enfant précédent,
    // ni ses messages (relecture P3-b, mineur 9 : sélecteur compact).
    if (this._enfant !== null && this._enfant !== id) {
      this._fermerNotifications();
      this._fermerFelicitations();
    }
    if (this._enfant !== id) this._ecranEnfant = null;
    this._enfant = id;
    if (this._client) this._client.auNomDe = id;
    const etat = this._etat;
    this._vue = vueGroupe(etat ? (groupeEnfants(etat)?.id ?? null) : null);
    this._courante = null;
  }

  /** Délai écoulé, « Ce n'est pas moi » ou enfant disparu : tout se ferme sans envoi. */
  private _retourSelecteur(): void {
    this._enfant = null;
    if (this._client) this._client.auNomDe = null;
    this._glisser.annuler();
    this._glisse = null;
    this._apercu = null;
    this._attente = null;
    this._confirmation = null;
    this._menuVues = false;
    // La fiche se ferme sans rien envoyer (CL6 de P1-c, CL13 de P1-d), comme
    // « J'ai une idée » et « Mes étoiles » (P3-b, CL11).
    this._fiche = null;
    this._ecranEnfant = null;
    // Les messages de l'enfant précédent ne restent pas à l'écran.
    this._fermerNotifications();
    this._fermerFelicitations();
  }

  // ------------------------------------------------------------------
  // P3-b : mode enfants

  /** Le tableau des enfants est-il affiché ? (choix de cet écran, puis règle automatique) */
  private _modeEnfantsActif(etat: EtatTableau): boolean {
    return modeEnfantsActif(this._choixModeEnfants, etat.moi, this._vue, etat);
  }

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
   * Bulle « Bravo ! » dans le couloir de l'enfant, avec « +1 étoile » si un
   * gain sur ce ticket pour cet enfant est arrivé par les événements (la
   * publication précède toujours la réponse). Elle disparaît après 4 s.
   */
  private _feliciter(membreId: string, ticketId: string, gainsAvant: number): void {
    const etat = this._etat;
    if (!etat) return;
    const numero = ++this._numeroFelicitation;
    const etoile = nombreGains(etat, ticketId, membreId) > gainsAvant;
    const felicitations = new Map(this._felicitations);
    felicitations.set(membreId, { numero, etoile });
    this._felicitations = felicitations;
    const ancienne = this._minuteriesFelicitations.get(membreId);
    if (ancienne !== undefined) this.horloge.clearTimeout(ancienne);
    this._minuteriesFelicitations.set(
      membreId,
      this.horloge.setTimeout(() => {
        this._minuteriesFelicitations.delete(membreId);
        if (this._felicitations.get(membreId)?.numero !== numero) return;
        const reste = new Map(this._felicitations);
        reste.delete(membreId);
        this._felicitations = reste;
      }, DUREE_FELICITATION_MS),
    );
  }

  private _fermerFelicitations(): void {
    for (const minuterie of this._minuteriesFelicitations.values()) this.horloge.clearTimeout(minuterie);
    this._minuteriesFelicitations.clear();
    if (this._felicitations.size) this._felicitations = new Map();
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

  /** Ouvre un écran plein (idée, étoiles, idées à valider) s'il est permis. */
  _ouvrirEcranEnfant(ecran: EcranEnfant): void {
    const etat = this._etat;
    if (!etat || !this._ecranEnfantPermis(ecran, etat)) return;
    this._fiche = null;
    this._apercu = null;
    this._ecranEnfant = ecran;
  }

  /** « J'ai une idée » : une idée assignée à l'enfant (ticket/creer, au_nom_de). */
  private _envoyerIdee(champs: ChampsIdee & { statut: "idee"; assignes: string[] }): Promise<unknown> {
    return this._exigerClient().creer({ ...champs });
  }

  /** « Je la veux ! », « Une autre envie » : envie/proposer (au_nom_de). */
  private _envoyerEnvie(champs: ChampsIdee): Promise<unknown> {
    return this._exigerClient().proposerEnvie(champs);
  }

  /** Écran plein du mode enfants ou des parents (P3-b). */
  private _ecranPlein(ctx: Contexte, ecran: EcranEnfant) {
    const fermer = () => (this._ecranEnfant = null);
    if (ecran.type === "a-valider") {
      return html`<kf-idees-a-valider .ctx=${ctx} .surRetour=${fermer}></kf-idees-a-valider>`;
    }
    const membreId = ecran.type === "etoiles" ? ecran.membreId : ctx.acteur.membreId;
    const membre = membreId ? ctx.etat.membres.get(membreId) : undefined;
    if (!membre) return nothing;
    if (ecran.type === "idee") {
      return html`<kf-idee-enfant
        .ctx=${ctx}
        .membre=${membre}
        .envie=${ecran.envie}
        .envoyerIdee=${(c: ChampsIdee & { statut: "idee"; assignes: string[] }) => this._envoyerIdee(c)}
        .envoyerEnvie=${(c: ChampsIdee) => this._envoyerEnvie(c)}
        .surFermer=${fermer}
      ></kf-idee-enfant>`;
    }
    return html`<kf-mes-etoiles
      .ctx=${ctx}
      .membre=${membre}
      .enfants=${ctx.acteur.profil === "parent" ? enfantsActifs(ctx.etat) : []}
      .envoyerEnvie=${(c: ChampsIdee) => this._envoyerEnvie(c)}
      .surRetour=${fermer}
      .surChoisir=${(id: string) => this._ouvrirEcranEnfant({ type: "etoiles", membreId: id })}
      .surAutreEnvie=${() => this._ouvrirEcranEnfant({ type: "idee", envie: true })}
    ></kf-mes-etoiles>`;
  }

  /**
   * « C'est moi » par avatar (3.9.3) : sur la tablette, X devient l'enfant
   * choisi puis prend le ticket ; un enfant lié prend pour lui ; un parent
   * confie le ticket à X (groupe gardé), sans agir au nom de personne.
   */
  private _prendrePour(t: Ticket, membreId: string): void {
    const etat = this._etat;
    const client = this._client;
    if (!etat || !client) return;
    const acteur = this._acteur(etat);
    if (acteur.profil === "parent") {
      void this._deplacements.action(t.id, () => client.assigner(t, [membreId], t.groupe));
      return;
    }
    if (etat.moi.profil === "ecran") {
      if (this._enfant !== membreId) this._choisirEnfant(membreId);
    } else if (acteur.membreId !== membreId) {
      return;
    }
    // Limite d'en-cours atteinte : le même retour doux que le refus du serveur.
    if (priseBloquee(acteur, t, etat, membreId)) {
      this.notifier({ titre: "", texte: textes.enfants.limiteDouce, doux: true });
      return;
    }
    void this._deplacements.action(t.id, () => client.prendre(t));
  }

  // ------------------------------------------------------------------
  // Calculs d'affichage

  private _etroit(): boolean {
    return this.narrow || this._largeurEtroite;
  }

  private _acteur(etat: EtatTableau): Acteur {
    return acteurEffectif(etat.moi, this._enfant);
  }

  private _actif(etat: EtatTableau, acteur: Acteur): boolean {
    return this._etatClient === "abonne" && etat.protocole === PROTOCOLE && !lectureSeule(acteur);
  }

  private _contexte(etat: EtatTableau): Contexte {
    const acteur = this._acteur(etat);
    return {
      etat: { ...etat, tickets: appliquerSurcouches(etat.tickets, this._deplacements.surcouches) },
      acteur,
      actif: this._actif(etat, acteur),
      maintenant: this._maintenant,
      enEnvoi: this._deplacements.enEnvoi,
      glisse: this._glisse,
      etroit: this._etroit(),
      action: (a) => this._agir(a),
    };
  }

  // ------------------------------------------------------------------
  // Actions

  private _ticketServeur(id: string): Ticket | undefined {
    return this._etat?.tickets.get(id);
  }

  /** Clic sur une carte : la fiche en édition pour un parent, l'aperçu sinon. */
  _ouvrirTicket(id: string): void {
    const etat = this._etat;
    if (!etat || !etat.tickets.has(id)) return;
    if (peutEditer(this._acteur(etat))) this._fiche = { mode: "edition", ticketId: id };
    else this._apercu = id;
  }

  /** « + » : fiche de création, statut et projet préremplis (6.2). */
  _ouvrirCreation(statut: Statut): void {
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
    if (fiche.mode !== "edition") return;
    // Le focus revient à la carte du ticket.
    void this.updateComplete.then(() => {
      this.renderRoot
        .querySelector<HTMLElement>(`[data-carte][data-ticket="${fiche.ticketId}"]`)
        ?.focus();
    });
  }

  private _apiFiche(): ApiFiche {
    const client = () => this._exigerClient();
    return {
      creer: (champs) => client().creer(champs),
      modifier: (id, version, champs) => client().modifier(id, version, champs),
      valider: (t, nature) => client().valider(t, nature),
      ecarter: (t) => client().ecarter(t),
      archiver: (t) => client().archiver(t),
      supprimer: (t) => client().supprimer(t),
      creerRecurrence: (champs) => client().creerRecurrence(champs),
      modifierRecurrence: (id, version, champs) => client().modifierRecurrence(id, version, champs),
      activerRecurrence: (id, version, active) => client().activerRecurrence(id, version, active),
      apercuRecurrence: (champs) => client().apercuRecurrence(champs),
    };
  }

  /** P3-a : aperçu d'une règle (lecture), pour l'aperçu d'une carte. */
  private _apercuRegle(id: string): Promise<ApercuRecurrence> {
    return this._exigerClient().apercuRecurrence({ recurrence_id: id, nombre: 1 });
  }

  /** P3-a : « Ouvrir la carte » depuis les Paramètres : retour au tableau, fiche ouverte. */
  private _ouvrirCarteDepuisParametres(id: string): void {
    this._ecran = "tableau";
    this._ouvrirTicket(id);
  }

  // ------------------------------------------------------------------
  // Paramètres

  private _ouvrirParametres(): void {
    this._ecran = "parametres";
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
    const trouve = /^\/ticket\/([^/?#]+)\/?$/.exec(chemin);
    if (!trouve) {
      this._cheminTraite = null;
      return;
    }
    if (chemin === this._cheminTraite || !this._etat) return;
    this._cheminTraite = chemin;
    let id = trouve[1];
    try {
      id = decodeURIComponent(id);
    } catch {
      // Identifiant mal encodé : cherché tel quel.
    }
    if (this._etat.tickets.has(id)) {
      this._ecran = "tableau";
      this._fiche = null;
      this._apercu = id;
    } else {
      this.notifier({ titre: textes.erreurs.introuvable, texte: textes.lien.absent });
    }
    this._revenirAuPrefixe(route?.prefix);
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

  private _agir(action: ActionPanneau): void {
    switch (action.type) {
      case "apercu":
        this._ouvrirTicket(action.ticketId);
        return;
      case "creer":
        this._ouvrirCreation(action.statut);
        return;
      case "vue":
        this._vue = action.vue;
        this._courante = null;
        return;
      case "onglet-mobile":
        this._onglet = action.statut;
        return;
      case "choisir-enfant":
        if (this._etat?.moi.profil === "ecran") this._choisirEnfant(action.membreId);
        return;
      case "mes-etoiles":
        this._ouvrirEcranEnfant({ type: "etoiles", membreId: action.membreId });
        return;
    }
    const t = this._ticketServeur(action.ticketId);
    if (!t || !this._client) return;
    const client = this._client;
    switch (action.type) {
      case "prendre":
        void this._deplacements.action(t.id, () => client.prendre(t));
        return;
      case "rendre":
        void this._deplacements.action(t.id, () => client.rendre(t));
        return;
      case "valider":
        void this._deplacements.action(t.id, () => client.valider(t, action.nature));
        return;
      case "ecarter":
        if (action.confirme) {
          void this._deplacements.action(t.id, () => client.ecarter(t));
          return;
        }
        this._confirmation = t;
        return;
      case "deplacer":
        this._demanderDeplacement(t, action.statut, undefined, action.felicitation);
        return;
      case "prendre-pour":
        this._prendrePour(t, action.membreId);
        return;
    }
  }

  private _demanderDeplacement(
    t: Ticket,
    statut: Statut,
    ordre: number | undefined,
    felicitation?: string,
  ): void {
    if (statut === "en_attente" && t.statut !== "en_attente") {
      this._attente = { ticket: t, statut, ordre };
      return;
    }
    const etat = this._etat;
    if (felicitation && etat) {
      // P3-b : « Fini ! » du mode enfants, demandé depuis cet écran.
      const avant = nombreGains(etat, t.id, felicitation);
      void this._deplacements.deplacer({ ticket: t, statut, ordre }).then((ok) => {
        if (ok) this._feliciter(felicitation, t.id, avant);
      });
      return;
    }
    void this._deplacements.deplacer({ ticket: t, statut, ordre });
  }

  private _validerAttente(attente: Attente): void {
    const demande = this._attente;
    this._attente = null;
    if (!demande) return;
    void this._deplacements.deplacer({ ...demande, attente });
  }

  private _confirmerEcart(): void {
    const t = this._confirmation;
    this._confirmation = null;
    const client = this._client;
    if (!t || !client) return;
    void this._deplacements.action(t.id, () => client.ecarter(t));
  }

  private _zoneAutorisee(ticketId: string, zone: DescriptionZone): boolean {
    const etat = this._etat;
    const t = this._ticketServeur(ticketId);
    if (!etat || !t) return false;
    const acteur = this._acteur(etat);
    if (!this._actif(etat, acteur)) return false;
    if (zone.statut === t.statut) return peutDeplacer(acteur, t, t.statut);
    return (
      peutDeplacer(acteur, t, zone.statut) && !limiteAtteinte(acteur, t, zone.statut, etat)
    );
  }

  /** Dépôt d'une carte (glisser-déposer). Exposé pour les tests. */
  _deposer(ticketId: string, cible: Cible | null): void {
    const etat = this._etat;
    const t = this._ticketServeur(ticketId);
    if (!cible || !etat || !t) return;
    const affiches = appliquerSurcouches(etat.tickets, this._deplacements.surcouches);
    const statut = cible.zone.statut;
    let voisins: Ticket[];
    let index = cible.index;
    if (cible.zone.onglet) {
      // Onglet du téléphone : en fin de cette colonne.
      if (statut !== t.statut) {
        this._demanderDeplacement(t, statut, undefined);
        return;
      }
      voisins = this._ticketsColonneAffichee(statut).filter((x) => x.id !== t.id);
      index = voisins.length;
    } else {
      voisins = cible.zone.cartes
        .map((c) => affiches.get(c.id))
        .filter((x): x is Ticket => x !== undefined && x.id !== t.id);
    }
    if (statut === t.statut) {
      // Même place : rien n'est envoyé.
      const place = voisins.filter((x) => comparerTickets(x, t) < 0).length;
      if (place === index) return;
    }
    const ordre = calculerOrdre(
      voisins.map((x) => x.ordre),
      index,
    );
    this._demanderDeplacement(t, statut, ordre);
  }

  private _ticketsColonneAffichee(statut: Statut): Ticket[] {
    const etat = this._etat;
    const vue = this._vue;
    if (!etat || !vue) return [];
    const affiche = { ...etat, tickets: appliquerSurcouches(etat.tickets, this._deplacements.surcouches) };
    return filtrer(affiche, vue, this._maintenant)
      .filter((x) => x.statut === statut)
      .sort(comparerTickets);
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
    if (!this._menuVues) this.notifier({ titre: textes.erreurs.erreur, texte: textes.vues.nonEnregistree });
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

  private _bandeaux(etat: EtatTableau, acteur: Acteur) {
    const version = this.panel?.config?.version;
    return html`${version && this.versionModule && version !== this.versionModule
      ? html`<div class="bandeau alerte" role="status">
          ${textes.bandeaux.nouvelleVersion}
          <button type="button" class="bouton primaire" @click=${() => location.reload()}>
            ${textes.bandeaux.recharger}
          </button>
        </div>`
      : nothing}
    ${etat.protocole !== PROTOCOLE
      ? html`<div class="bandeau erreur" role="status">${textes.bandeaux.protocole}</div>`
      : nothing}
    ${acteur.profil === "lecteur"
      ? html`<div class="bandeau" role="status">
          ${etat.moi.membre_archive ? textes.bandeaux.lectureSeuleArchive : textes.bandeaux.lectureSeule}
        </div>`
      : nothing}
    ${this._bandeau === "sans_membre" && acteur.profil === "parent" && !acteur.membreId
      ? html`<div class="bandeau" role="status">${textes.bandeaux.sansMembre}</div>`
      : nothing}`;
  }

  private _vueGlobale(ctx: Contexte, vue: Vue, tickets: Ticket[]) {
    const { etat } = ctx;
    const couloirs =
      vue.regroupement === "projet"
        ? couloirsParProjet(tickets, etat)
        : vue.regroupement === "personne"
          ? couloirsParPersonne(tickets, etat, {
              membres: selection(vue, etat),
              garderVides: false,
              complets: true,
            })
          : null;
    return html`<kf-barre-filtres
        .ctx=${ctx}
        .vue=${vue}
        .compteur=${libelleCompteur(tickets.length, etat.reglages)}
      ></kf-barre-filtres>
      <kf-tableau .ctx=${ctx} .tickets=${tickets} .couloirs=${couloirs}></kf-tableau>`;
  }

  private _contenu(ctx: Contexte, vue: Vue) {
    const visibles = ticketsVisibles(ctx.etat, ctx.maintenant);
    const tickets = filtrer(ctx.etat, vue, ctx.maintenant);
    if (ctx.etroit) {
      return html`<kf-mobile
        .ctx=${ctx}
        .vue=${vue}
        .visibles=${visibles}
        .tickets=${tickets}
        .onglet=${this._onglet}
      ></kf-mobile>`;
    }
    if (vue.type === "projet") {
      return html`<kf-vue-projet .ctx=${ctx} .vue=${vue} .visibles=${visibles} .tickets=${tickets}></kf-vue-projet>`;
    }
    if (vue.type === "personne") {
      return html`<kf-vue-personne
        .ctx=${ctx}
        .vue=${vue}
        .visibles=${visibles}
        .tickets=${tickets}
      ></kf-vue-personne>`;
    }
    return this._vueGlobale(ctx, vue, tickets);
  }

  private _dialogues(ctx: Contexte) {
    const apercu = this._apercu ? ctx.etat.tickets.get(this._apercu) : undefined;
    const fiche = this._fiche;
    return html`${fiche
      ? html`<kf-fiche
          .ctx=${ctx}
          .demande=${fiche}
          .ticket=${fiche.mode === "edition" ? this._etat?.tickets.get(fiche.ticketId) : undefined}
          .simplifie=${fiche.mode === "creation" && fiche.simplifie}
          .aujourdhui=${dateLocaleISO(this._maintenant)}
          .ouvrirIcones=${this.ouvrirIcones}
          .api=${this._apiFiche()}
          .surFermer=${() => this._fermerFiche(fiche)}
        ></kf-fiche>`
      : nothing}
    ${apercu
      ? html`<kf-apercu
          .ctx=${ctx}
          .ticket=${apercu}
          .lireRegle=${(id: string) => this._apercuRegle(id)}
          .surFermer=${() => (this._apercu = null)}
        ></kf-apercu>`
      : nothing}
    ${this._attente
      ? html`<kf-dialogue-attente
          .ticket=${this._attente.ticket}
          .aujourdhui=${dateLocaleISO(this._maintenant)}
          .surValider=${(a: Attente) => this._validerAttente(a)}
          .surAnnuler=${() => (this._attente = null)}
        ></kf-dialogue-attente>`
      : nothing}
    ${this._confirmation
      ? html`<kf-confirmation
          .titreTicket=${this._confirmation.titre}
          .surConfirmer=${() => this._confirmerEcart()}
          .surAnnuler=${() => (this._confirmation = null)}
        ></kf-confirmation>`
      : nothing}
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

  private _notificationsHtml() {
    return html`<kf-notifications
      .notifications=${this._notifications}
      .surFermer=${(id: number) => this._fermerNotification(id)}
    ></kf-notifications>`;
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
        .surParametres=${() => this._ouvrirParametres()}
        .aValider=${acteur.profil === "parent" && !parametres ? ideesAValider(etat.tickets.values()).length : 0}
        .surAValider=${() => this._ouvrirEcranEnfant({ type: "a-valider" })}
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
              .ouvrir=${this.ouvrirParametres}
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
      ${selecteur || parametres ? nothing : this._dialogues(ctx)}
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
