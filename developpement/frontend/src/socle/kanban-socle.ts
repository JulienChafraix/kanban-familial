/**
 * Socle commun du panneau et de la carte Lovelace (lot P3-c, analyse 3.1).
 *
 * Toute la logique qui ne dépend pas de l'hôte vit ici : client WebSocket
 * (par hass.connection), état du tableau, écran partagé, mode enfants,
 * félicitations, messages, déplacements optimistes, glisser-déposer, aperçu
 * et dialogues communs. Le panneau (kanban-familial-panel.ts) et la carte
 * (carte/kf-carte-murale.ts) l'étendent et n'ajoutent que leur rendu et ce
 * qui leur est propre.
 *
 * Points d'extension (méthodes protégées, redéfinies par les sous-classes) :
 * - `choixModeEnfants()` : automatique, allumé ou éteint ;
 * - `vueInitiale(etat)` : vue affichée au premier instantané ;
 * - `_ouvrirTicket(id)` : toucher une carte (aperçu par défaut) ;
 * - `_ouvrirCreation(statut)` : « + » d'une colonne (rien par défaut) ;
 * - `ecritureAutorisee()` : faux pour interdire toute écriture ;
 * - `versionAttendue()` : version du bundle annoncée par HA (bandeau) ;
 * - `delaiEcranPartage()` : délai de l'écran partagé (null : aucun) ;
 * - `surClientDemarre(connexion)`, `avantArretClient()` : ressources liées à
 *   la connexion (vues enregistrées du panneau) ;
 * - `_majEtat`, `_surChangements`, `_retourSelecteur` : redéfinis en
 *   appelant super, pour fermer ce qui est propre à la sous-classe.
 *
 * Le panneau n'utilise que hass.connection : il s'abonne à
 * kanban_familial/subscribe et envoie les commandes de P1-b. L'interface
 * masque, l'intégration refuse.
 */
import type { PropertyDeclarations } from "lit";
import { html, LitElement, nothing } from "lit";
import type { EtatClient, ObservateurClient } from "../api/client.ts";
import { ClientKanban } from "../api/client.ts";
import type { Connexion, Horloge } from "../api/connexion.ts";
import { HORLOGE_REELLE } from "../api/connexion.ts";
import type { MessageErreur, MessageVivant } from "../api/erreurs.ts";
import { codeErreur, vivant } from "../api/erreurs.ts";
import { STATUTS } from "../api/types.ts";
import type {
  ApercuRecurrence,
  Attente,
  Changement,
  DecisionVerification,
  Instantane,
  Moi,
  Statut,
  Ticket,
} from "../api/types.ts";
import type { ActionPanneau, Contexte, EtatGlisse } from "../composants/contexte.ts";
import type { Notification } from "../composants/kf-notifications.ts";
import { DUREE_NOTIFICATION_MS } from "../composants/kf-notifications.ts";
import "../composants/kf-apercu.ts";
import "../composants/kf-barre-filtres.ts";
import "../composants/kf-confirmation.ts";
import "../composants/kf-dialogue-attente.ts";
import { ongletsMobile } from "../composants/kf-mobile.ts";
import "../composants/kf-notifications.ts";
import "../composants/kf-qui-es-tu.ts";
import "../composants/kf-tableau.ts";
import "../composants/kf-vue-personne.ts";
import "../composants/kf-vue-projet.ts";
import "../composants/kf-vue-enfants.ts";
import "../composants/kf-idee-enfant.ts";
import "../composants/kf-idees-a-valider.ts";
import "../composants/kf-mes-etoiles.ts";
import "../composants/kf-coups-a-verifier.ts";
import "../composants/kf-choix-envie.ts";
import "../composants/kf-envies-parents.ts";
import type { ChampsIdee } from "../composants/kf-idee-enfant.ts";
import { PROJET_ENVIES } from "../donnees/envies.ts";
import { enviesPour } from "../etat/envies.ts";
import type { Felicitation } from "../composants/kf-felicitation.ts";
import { DUREE_FELICITATION_MS } from "../composants/kf-felicitation.ts";
import { nombreGains, projetDevine } from "../etat/etoiles.ts";
import type { ChoixModeEnfants } from "../etat/mode-enfants.ts";
import { enfantsActifs, modeEnfantsActif, priseBloquee } from "../etat/mode-enfants.ts";
import type { DemandeDeplacement } from "../etat/deplacements.ts";
import { appliquerSurcouches, GestionDeplacements } from "../etat/deplacements.ts";
import type { Acteur } from "../etat/droits.ts";
import {
  acteurEffectif,
  lectureSeule,
  limiteAtteinte,
  peutDeplacer,
  peutProposerEnvie,
  peutProposerIdee,
} from "../etat/droits.ts";
import { DELAI_INACTIVITE_MS, EcranPartage } from "../etat/ecran-partage.ts";
import type { EcranTaches } from "../etat/filtres.ts";
import { compterTaches, membresAffiches, vueSansFiltres } from "../etat/filtres.ts";
import { calculerOrdre } from "../etat/ordre.ts";
import type { EtatEntite } from "../etat/parametres.ts";
import type { EtatTableau } from "../etat/tableau.ts";
import {
  appliquerChangements,
  appliquerTicket,
  comparerTickets,
  depuisInstantane,
  remplacerMoi,
} from "../etat/tableau.ts";
import { dateLocaleISO, RAFRAICHISSEMENT_MS } from "../etat/temps.ts";
import type { Bandeau, Vue } from "../etat/vues.ts";
import {
  couloirsParPersonne,
  couloirsParProjet,
  estMesTaches,
  filtrer,
  groupeEnfants,
  libelleCompteur,
  passeCriteres,
  ticketsVisibles,
  vueDeDepart,
  vueGroupe,
} from "../etat/vues.ts";
import type { Cible } from "../glisser/cible.ts";
import type { DescriptionZone } from "../glisser/controleur.ts";
import { ControleurGlisser } from "../glisser/controleur.ts";
import { definirLangue, ecouterLangue, langueCourante, langueFixeeParReglage, resoudreLangue } from "../i18n/langue.ts";
import { textes } from "../textes.ts";
import { styles } from "../theme.ts";
import { stylesEnfants } from "../theme-enfants.ts";
import { stylesEnvies } from "../theme-envies.ts";
import { stylesFiltres } from "../theme-filtres.ts";
import { stylesModeles } from "../theme-modeles.ts";
import { stylesVerification } from "../theme-verification.ts";

/** Seul protocole connu de ce panneau (champ protocole de l'instantané). */
export const PROTOCOLE = 1;

/** Largeur sous laquelle on passe à la disposition téléphone. */
export const LARGEUR_ETROITE_PX = 700;

/** Objet hass passé par HA (seuls les champs utilisés). */
export interface Hass {
  connection: Connexion;
  user?: { id: string; name?: string; is_admin?: boolean };
  /** Langue du profil de l'utilisateur (P3-f : réglage « Comme Home Assistant »). */
  language?: string;
  /** P3-f : langue du système (celle des notifications en « Comme Home Assistant »). */
  config?: { language?: string };
  /** États des entités (P1-d : personnes person.* des Paramètres). */
  states?: Record<string, EtatEntite>;
  /** P3-c : panneaux de la barre latérale (bandeau de version de la carte). */
  panels?: Record<string, { config?: { version?: string } | null } | undefined>;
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

/**
 * P3-b : écran plein du mode enfants et des parents : « J'ai une idée » (ou
 * « Une autre envie »), « Mes étoiles » d'un enfant, « Idées à valider ».
 * P3-h : « Choisis une envie » d'un enfant et « Envies » d'un parent ;
 * retour : l'écran où ramène « Retour » (absent : le tableau).
 */
export type EcranEnfant =
  | { type: "idee"; envie: boolean; retour?: EcranEnfant }
  | { type: "etoiles"; membreId: string }
  | { type: "envies"; membreId: string; retour?: EcranEnfant }
  | { type: "a-valider" }
  /** P3-g : « À vérifier » (parents, hors mode enfants) ; ticketId : formulaire « Pas encore » ouvert. */
  | { type: "a-verifier"; ticketId?: string }
  | { type: "envies-parents" };

export interface DemandeAttente {
  /** Ticket tel qu'il était à l'ouverture : sa version est envoyée (CL5). */
  ticket: Ticket;
  statut: Statut;
  ordre?: number;
  /** P3-g : le geste vient d'une vue enfants (drapeau mode_enfants). */
  modeEnfants?: boolean;
}

/** Événements d'activité écoutés en capture sur l'hôte. */
export const EVENEMENTS_ACTIVITE = ["pointerdown", "keydown", "wheel", "touchstart"] as const;

export abstract class KanbanSocle extends LitElement {
  static override styles = [styles, stylesEnfants, stylesModeles, stylesVerification, stylesEnvies, stylesFiltres];

  static override properties: PropertyDeclarations = {
    _etat: { state: true },
    _etatClient: { state: true },
    _vue: { state: true },
    _bandeau: { state: true },
    _notifications: { state: true },
    _apercu: { state: true },
    _attente: { state: true },
    _confirmation: { state: true },
    _enfant: { state: true },
    _maintenant: { state: true },
    _onglet: { state: true },
    _glisse: { state: true },
    _largeurEtroite: { state: true },
    _felicitations: { state: true },
    _ecranEnfant: { state: true },
  };

  declare _etat: EtatTableau | null;
  declare _etatClient: EtatClient;
  declare _vue: Vue | null;
  declare _bandeau: Bandeau;
  declare _notifications: Notification[];
  declare _apercu: string | null;
  declare _attente: DemandeAttente | null;
  declare _confirmation: Ticket | null;
  declare _enfant: string | null;
  declare _maintenant: Date;
  declare _onglet: Statut;
  declare _glisse: EtatGlisse | null;
  declare _largeurEtroite: boolean;
  /** P3-b : bulles « Bravo ! » en cours, par enfant. */
  declare _felicitations: ReadonlyMap<string, Felicitation>;
  /** P3-b : écran plein ouvert (idée, étoiles, idées à valider), ou null. */
  declare _ecranEnfant: EcranEnfant | null;
  private _numeroFelicitation = 0;
  private readonly _minuteriesFelicitations = new Map<string, unknown>();

  /** Empreinte du module chargé (injectable pour les tests). */
  versionModule: string | null = VERSION_MODULE;
  /** Minuteries (injectables pour les tests). */
  horloge: Horloge = HORLOGE_REELLE;

  protected _hass: Hass | undefined;
  protected _connexion: Connexion | null = null;
  protected _client: ClientKanban | null = null;
  protected _intervalle: ReturnType<typeof setInterval> | null = null;
  private _observateurTaille: ResizeObserver | null = null;
  private _numeroNotification = 0;
  /** Minuteries de fermeture des messages, par numéro. */
  private readonly _minuteriesNotifications = new Map<number, unknown>();
  protected readonly _ecranPartage: EcranPartage;
  protected readonly _deplacements: GestionDeplacements;
  protected readonly _glisser: ControleurGlisser;

  constructor() {
    super();
    // hass affecté avant la définition de l'élément : propriété propre à reprendre.
    if (Object.prototype.hasOwnProperty.call(this, "hass")) {
      const hass = (this as unknown as { hass: Hass | undefined }).hass;
      delete (this as unknown as { hass?: Hass }).hass;
      this._hass = hass;
    }
    this._etat = null;
    this._etatClient = "arrete";
    this._vue = null;
    this._bandeau = null;
    this._notifications = [];
    this._apercu = null;
    this._attente = null;
    this._confirmation = null;
    this._enfant = null;
    this._maintenant = new Date();
    this._onglet = "en_cours";
    this._glisse = null;
    this._largeurEtroite = false;
    this._felicitations = new Map();
    this._ecranEnfant = null;
    this._ecranPartage = new EcranPartage(
      () => this._retourSelecteur(),
      {
        setTimeout: (f, ms) => this.horloge.setTimeout(f, ms),
        clearTimeout: (p) => this.horloge.clearTimeout(p),
      },
      this.delaiEcranPartage(),
    );
    this._deplacements = new GestionDeplacements(
      (d) => this._exigerClient().deplacer(d.ticket, d.statut, d.ordre, d.attente, { modeEnfants: d.modeEnfants }),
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
  // Points d'extension

  /** Choix du mode enfants de cet hôte : automatique, allumé ou éteint. */
  protected abstract choixModeEnfants(): ChoixModeEnfants;

  /** Vue affichée au premier instantané (et bandeau « sans membre »). */
  protected vueInitiale(etat: EtatTableau): { vue: Vue; bandeau: Bandeau } {
    return vueDeDepart(etat.moi, etat);
  }

  /** Faux : aucune écriture (aperçu de l'éditeur de la carte). */
  protected ecritureAutorisee(): boolean {
    return true;
  }

  /** Version du bundle annoncée par HA, pour le bandeau « nouvelle version ». */
  protected versionAttendue(): string | undefined {
    return undefined;
  }

  /**
   * Délai d'inactivité de l'écran partagé (lu une fois, à la construction) ;
   * null : pas de minuterie propre.
   */
  protected delaiEcranPartage(): number | null {
    return DELAI_INACTIVITE_MS;
  }

  /** Client démarré sur une connexion : ressources propres à la sous-classe. */
  protected surClientDemarre(_connexion: Connexion): void {}

  /** Juste avant l'arrêt du client (connexion encore connue). */
  protected avantArretClient(): void {}

  /** Toucher une carte : l'aperçu (le panneau ouvre la fiche pour un parent). */
  _ouvrirTicket(id: string): void {
    const etat = this._etat;
    if (!etat || !etat.tickets.has(id)) return;
    this._apercu = id;
  }

  /** « + » d'une colonne : rien par défaut (le panneau ouvre la fiche). */
  _ouvrirCreation(_statut: Statut): void {}

  /** Projets proposés en onglets de la vue par projet (null : tous les projets actifs). */
  protected projetsProposes(): readonly string[] | null {
    return null;
  }

  /** Colonnes affichées, dans l'ordre du Kanban (la carte suit sa configuration). */
  protected statutsAffiches(): readonly Statut[] {
    return STATUTS;
  }

  /**
   * Tickets réduits aux projets de l'hôte : la carte garde ceux de sa
   * configuration (3.4.2) ; le panneau, tous. Sert à ce qui ne passe pas par
   * le filtre de la vue : blocs « À prendre » et mention de « Mes tâches » de
   * la vue par personne, tableau des enfants, comptes de « Qui es-tu ? ».
   */
  protected ticketsDesProjets(_etat: EtatTableau, tickets: Ticket[]): Ticket[] {
    return tickets;
  }

  /**
   * Bloc « À valider » de « Mes tâches » d'un parent : le panneau le montre ;
   * la carte, non (CA11 : les idées se valident dans le panneau).
   */
  protected avecAValider(): boolean {
    return true;
  }

  /** Lien « Modifier dans le Kanban » de l'aperçu (la carte, pour qui peut éditer) ; null : aucun. */
  protected lienEdition(_ticket: Ticket, _ctx: Contexte): string | null {
    return null;
  }

  /** Suivi du lien « Modifier dans le Kanban ». */
  protected surLienEdition(_chemin: string): void {}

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
    const langueAvant = this._hass?.language;
    this._hass = hass;
    // HA crée un objet hass neuf à chaque changement : la langue du profil se compare.
    if (hass?.language !== langueAvant) this._appliquerLangue();
    const connexion = hass?.connection ?? null;
    if (connexion !== this._connexion && this.isConnected) this._demarrerClient();
  }

  /**
   * P3-f (analyse 3.2) : langue de l'écran, d'après le réglage de la famille
   * et le profil HA ; posée sur l'hôte (attribut lang) et sur la page.
   * Avant son instantané, le socle ne connaît que le profil : si un autre
   * écran de la page a déjà fixé la langue d'après le réglage, il la garde
   * (sinon la page basculerait un instant dans la langue du profil).
   */
  protected _appliquerLangue(): void {
    if (!this._etat && langueFixeeParReglage()) {
      this.lang = langueCourante();
      return;
    }
    const code = resoudreLangue(this._etat?.reglages.langue, this._hass?.language);
    this.lang = code;
    definirLangue(code, Boolean(this._etat));
  }

  private _arreterLangue: (() => void) | undefined;

  override connectedCallback(): void {
    super.connectedCallback();
    this._appliquerLangue();
    this._arreterLangue ??= ecouterLangue(() => this.requestUpdate());
    this._demarrerClient();
    this._demarrerRafraichissement();
    for (const type of EVENEMENTS_ACTIVITE) {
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
    this._arreterLangue?.();
    this._arreterLangue = undefined;
    this._arreterClient();
    // Panneau détaché : la tablette revient à « personne » (pas d'au_nom_de
    // hérité au rattachement), et le délai d'inactivité est coupé.
    this._ecranPartage.oublier();
    this._ecranPartage.arreter();
    this._fermerNotifications();
    this._fermerFelicitations();
    this._arreterRafraichissement();
    for (const type of EVENEMENTS_ACTIVITE) {
      this.removeEventListener(type, this._surActivite, { capture: true });
    }
    this._observateurTaille?.disconnect();
    this._observateurTaille = null;
  }

  /** Minuterie de « maintenant » (minuit, masquage des faits), si elle ne tourne pas déjà. */
  protected _demarrerRafraichissement(): void {
    if (this._intervalle !== null) return;
    this._intervalle = setInterval(() => {
      this._maintenant = new Date();
    }, RAFRAICHISSEMENT_MS);
  }

  /** P3-c : la carte cachée arrête la minuterie de « maintenant ». */
  protected _arreterRafraichissement(): void {
    if (this._intervalle !== null) clearInterval(this._intervalle);
    this._intervalle = null;
  }

  protected readonly _surActivite = (): void => {
    this.surActivite();
  };

  /** Une interaction avec l'hôte (pointeur, clavier, molette, toucher). */
  protected surActivite(): void {
    this._ecranPartage.activite();
  }

  // ------------------------------------------------------------------
  // Client WebSocket

  protected _exigerClient(): ClientKanban {
    if (!this._client) throw { code: 3, message: textes.erreurs.connexionPerdue };
    return this._client;
  }

  protected _arreterClient(): void {
    this.avantArretClient();
    this._client?.arreter();
    this._client = null;
    this._connexion = null;
  }

  protected _demarrerClient(): void {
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
    this.surClientDemarre(connexion);
  }

  protected _exigerEtat(): EtatTableau {
    if (!this._etat) throw new Error("état absent");
    return this._etat;
  }

  protected _surEtatClient(etat: EtatClient): void {
    this._etatClient = etat;
    if (etat === "deconnecte" || etat === "indisponible" || etat === "session_expiree") {
      // Les cartes reviennent à l'état connu ; rien ne s'envoie hors ligne.
      this._deplacements.annulerSurcouches();
      this._glisser.annuler();
      this._attente = null;
      this._confirmation = null;
    }
  }

  protected _surInstantane(instantane: Instantane): void {
    const premier = this._etat === null;
    const etat = depuisInstantane(instantane);
    if (premier || this._vue === null) {
      const depart = this.vueInitiale(etat);
      this._vue = depart.vue;
      this._bandeau = depart.bandeau;
    }
    this._majEtat(etat);
  }

  protected _surChangements(changements: Changement[]): void {
    if (!this._etat) return;
    this._majEtat(appliquerChangements(this._etat, changements));
  }

  protected _surMoi(moi: Moi): void {
    if (!this._etat) return;
    this._majEtat(remplacerMoi(this._etat, moi));
  }

  /** Nouvel état : contrôles de l'écran partagé, du glissement et des dialogues. */
  protected _majEtat(etat: EtatTableau): void {
    const ancien = this._etat;
    this._etat = etat;
    if (etat.reglages.langue !== ancien?.reglages.langue) this._appliquerLangue();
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
        this.notifier(vivant(() => ({ titre: textes.erreurs.conflitVersion, texte: textes.erreurs.glissementAnnule })));
      }
    }
    if (this._apercu && !etat.tickets.has(this._apercu)) {
      this._apercu = null;
      this.notifier(vivant(() => ({ titre: textes.erreurs.introuvable, texte: textes.apercu.disparu })));
    }
    if (this._attente && !etat.tickets.has(this._attente.ticket.id)) this._attente = null;
    if (this._confirmation && !etat.tickets.has(this._confirmation.id)) this._confirmation = null;
    // P3-b : un écran qui n'a plus lieu d'être se ferme, sans rien envoyer.
    if (this._ecranEnfant && !this._ecranEnfantPermis(this._ecranEnfant, etat)) this._ecranEnfant = null;
  }

  /** L'écran plein ouvert correspond-il encore à l'acteur et aux réglages ? */
  protected _ecranEnfantPermis(ecran: EcranEnfant, etat: EtatTableau): boolean {
    const acteur = this._acteur(etat);
    if (ecran.type === "a-valider" || ecran.type === "envies-parents") return acteur.profil === "parent";
    if (ecran.type === "a-verifier") return acteur.profil === "parent" && !this.gesteEnfants(etat);
    if (ecran.type === "idee") {
      return ecran.envie ? peutProposerEnvie(acteur, etat.reglages) : peutProposerIdee(acteur, etat.reglages);
    }
    const membre = etat.membres.get(ecran.membreId);
    if (!membre || membre.role !== "enfant" || etat.reglages.etoiles_actives === false) return false;
    return acteur.profil === "parent" || acteur.membreId === ecran.membreId;
  }

  // ------------------------------------------------------------------
  // Messages

  notifier(message: MessageVivant & Pick<Notification, "doux" | "info" | "action">): number {
    const id = ++this._numeroNotification;
    this._notifications = [...this._notifications, { id, ...message }];
    this._armerNotification(id);
    return id;
  }

  /**
   * P3-e : message d'information (« « Ranger son linge » créé pour… »), avec
   * un bouton d'action facultatif. Un seul à la fois : le précédent se ferme.
   */
  informer(texte: string | (() => string), action?: Notification["action"]): number {
    for (const n of this._notifications) if (n.info) this._fermerNotification(n.id);
    const message = typeof texte === "string" ? { titre: "", texte } : vivant(() => ({ titre: "", texte: texte() }));
    return this.notifier({ ...message, info: true, action });
  }

  private _armerNotification(id: number): void {
    this._minuteriesNotifications.set(
      id,
      this.horloge.setTimeout(() => this._fermerNotification(id), DUREE_NOTIFICATION_MS),
    );
  }

  /** P3-e : pointeur ou focus dans le message : il reste (sinon « Annuler » fuit sous le doigt). */
  protected _suspendreNotification(id: number): void {
    const minuterie = this._minuteriesNotifications.get(id);
    if (minuterie === undefined) return;
    this.horloge.clearTimeout(minuterie);
    this._minuteriesNotifications.delete(id);
  }

  /** P3-e : le message repart pour une durée entière. */
  protected _reprendreNotification(id: number): void {
    if (!this._notifications.some((n) => n.id === id) || this._minuteriesNotifications.has(id)) return;
    this._armerNotification(id);
  }

  /**
   * Refus d'une commande de ticket. P3-b : en mode enfants, la limite
   * d'en-cours donne un message doux (« Termine d'abord une tâche »).
   */
  protected _notifierRefus(message: MessageVivant, erreur: unknown): void {
    if (this._etat && this._modeEnfantsActif(this._etat) && codeErreur(erreur) === "limite_en_cours") {
      this.notifier({ ...vivant(() => ({ titre: "", texte: textes.enfants.limiteDouce })), doux: true });
      return;
    }
    this.notifier(message);
  }

  protected _fermerNotification(id: number): void {
    const minuterie = this._minuteriesNotifications.get(id);
    if (minuterie !== undefined) this.horloge.clearTimeout(minuterie);
    this._minuteriesNotifications.delete(id);
    this._notifications = this._notifications.filter((n) => n.id !== id);
  }

  /** Tous les messages se ferment, minuteries comprises. */
  protected _fermerNotifications(): void {
    for (const minuterie of this._minuteriesNotifications.values()) {
      this.horloge.clearTimeout(minuterie);
    }
    this._minuteriesNotifications.clear();
    if (this._notifications.length) this._notifications = [];
  }

  // ------------------------------------------------------------------
  // Écran partagé

  protected _choisirEnfant(id: string): void {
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
    this.surEnfantChoisi();
  }

  /** Après le choix d'un enfant (le panneau oublie sa vue enregistrée). */
  protected surEnfantChoisi(): void {}

  /** Délai écoulé, « Ce n'est pas moi » ou enfant disparu : tout se ferme sans envoi. */
  protected _retourSelecteur(): void {
    this._enfant = null;
    if (this._client) this._client.auNomDe = null;
    this._glisser.annuler();
    this._glisse = null;
    this._apercu = null;
    this._attente = null;
    this._confirmation = null;
    // « J'ai une idée » et « Mes étoiles » se ferment sans rien envoyer
    // (P3-b, CL11).
    this._ecranEnfant = null;
    // Les messages de l'enfant précédent ne restent pas à l'écran.
    this._fermerNotifications();
    this._fermerFelicitations();
  }

  // ------------------------------------------------------------------
  // P3-b : mode enfants

  /** Le tableau des enfants est-il affiché ? (choix de cet hôte, puis règle automatique) */
  protected _modeEnfantsActif(etat: EtatTableau): boolean {
    return modeEnfantsActif(this.choixModeEnfants(), etat.moi, this._vue, etat);
  }

  /**
   * P3-g : les gestes viennent-ils d'une vue enfants ? Les déplacements
   * portent alors mode_enfants (le serveur retient l'étoile d'un enfant
   * soumis même sur le compte d'un parent), et la vérification est masquée.
   * La carte murale répond toujours oui (analyse 3.3, Q2).
   */
  protected gesteEnfants(etat: EtatTableau): boolean {
    return this._modeEnfantsActif(etat);
  }

  /**
   * Bulle « Bravo ! » dans le couloir de l'enfant, avec « +1 étoile » si un
   * gain sur ce ticket pour cet enfant est arrivé par les événements (la
   * publication précède toujours la réponse). Elle disparaît après 4 s.
   */
  protected _feliciter(membreId: string, ticketId: string, gainsAvant: number): void {
    const etat = this._etat;
    if (!etat) return;
    const numero = ++this._numeroFelicitation;
    const etoile = nombreGains(etat, ticketId, membreId) > gainsAvant;
    // P3-g : le ticket revient « à vérifier » pour cet enfant : son étoile attend.
    const v = etat.tickets.get(ticketId)?.verification;
    const attente = !etoile && v?.etat === "a_verifier" && v.enfants.includes(membreId);
    const felicitations = new Map(this._felicitations);
    felicitations.set(membreId, { numero, etoile, ...(attente ? { attente } : {}) });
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

  protected _fermerFelicitations(): void {
    for (const minuterie of this._minuteriesFelicitations.values()) this.horloge.clearTimeout(minuterie);
    this._minuteriesFelicitations.clear();
    if (this._felicitations.size) this._felicitations = new Map();
  }

  /** Ouvre un écran plein (idée, étoiles, idées à valider) s'il est permis. */
  _ouvrirEcranEnfant(ecran: EcranEnfant): void {
    const etat = this._etat;
    if (!etat || !this._ecranEnfantPermis(ecran, etat)) return;
    this.avantEcranEnfant();
    this._apercu = null;
    this._ecranEnfant = ecran;
  }

  /** Avant l'ouverture d'un écran plein (le panneau ferme sa fiche). */
  protected avantEcranEnfant(): void {}

  /** « Retour » d'un écran plein : l'écran d'où l'on vient s'il est encore permis, sinon le tableau. */
  protected _revenir(retour: EcranEnfant | undefined): void {
    const etat = this._etat;
    this._ecranEnfant = retour && etat && this._ecranEnfantPermis(retour, etat) ? retour : null;
  }

  /**
   * P3-h : « Proposer une envie » de la tirelire ou « Choisir une envie » de
   * « Mes étoiles » : la liste des envies de cet enfant ; si elle est vide
   * pour lui, l'écriture libre directement (CA17), comme avant P3-h.
   */
  protected _ouvrirEnvies(membreId: string): void {
    const etat = this._etat;
    if (!etat) return;
    const retour = this._ecranEnfant ?? undefined;
    const acteur = this._acteur(etat);
    const ecrire = peutProposerEnvie(acteur, etat.reglages) && acteur.membreId === membreId;
    if (ecrire && enviesPour(etat, membreId).length === 0) {
      this._ouvrirEcranEnfant({ type: "idee", envie: true, retour });
      return;
    }
    this._ouvrirEcranEnfant({ type: "envies", membreId, retour });
  }

  /**
   * P3-h : « Je la demande ! » : envie/proposer avec le seul identifiant de
   * l'envie proposée (le serveur prend titre, picto et prix ; au_nom_de sur
   * la tablette).
   */
  protected _demanderEnvie(envieId: string): Promise<unknown> {
    if (!this.ecritureAutorisee()) return Promise.reject(this._refusLecture());
    const etat = this._exigerEtat();
    return this._exigerClient().proposerEnvie({
      envie_proposee_id: envieId,
      projet: projetDevine(etat, PROJET_ENVIES),
    });
  }

  /** P3-h : « Gérer » de l'écran « Envies » (le panneau ouvre les Paramètres). */
  protected surGererEnvies(): void {}

  /** « J'ai une idée » : une idée assignée à l'enfant (ticket/creer, au_nom_de). */
  protected _envoyerIdee(champs: ChampsIdee & { statut: "idee"; assignes: string[] }): Promise<unknown> {
    if (!this.ecritureAutorisee()) return Promise.reject(this._refusLecture());
    return this._exigerClient().creer({ ...champs });
  }

  /** Refus local d'une écriture interdite par l'hôte (aperçu de l'éditeur). */
  protected _refusLecture(): MessageErreur & { code: string } {
    return { code: "unauthorized", titre: textes.erreurs.refusee, texte: textes.carteMurale.apercuLectureSeule };
  }

  /** « J'ai une autre envie » (écriture libre) : envie/proposer (au_nom_de). */
  protected _envoyerEnvie(champs: ChampsIdee): Promise<unknown> {
    if (!this.ecritureAutorisee()) return Promise.reject(this._refusLecture());
    return this._exigerClient().proposerEnvie(champs);
  }

  /** Écran plein du mode enfants ou des parents (P3-b). */
  protected _ecranPlein(ctx: Contexte, ecran: EcranEnfant) {
    const fermer = () => (this._ecranEnfant = null);
    if (ecran.type === "a-valider") {
      return html`<kf-idees-a-valider .ctx=${ctx} .surRetour=${fermer}></kf-idees-a-valider>`;
    }
    if (ecran.type === "a-verifier") {
      return html`<kf-coups-a-verifier
        .ctx=${ctx}
        .ouvert=${ecran.ticketId ?? null}
        .surRetour=${fermer}
      ></kf-coups-a-verifier>`;
    }
    if (ecran.type === "envies-parents") {
      return html`<kf-envies-parents
        .ctx=${ctx}
        .appel=${(nom: string, champs?: Record<string, unknown>) =>
          this.ecritureAutorisee() ? this._exigerClient().appel(nom, champs) : Promise.reject(this._refusLecture())}
        .informer=${(texte: () => string, action?: { libelle: () => string; faire: () => void }) =>
          this.informer(texte, action)}
        .surRetour=${fermer}
        .surGerer=${() => this.surGererEnvies()}
      ></kf-envies-parents>`;
    }
    const membreId = ecran.type === "etoiles" || ecran.type === "envies" ? ecran.membreId : ctx.acteur.membreId;
    const membre = membreId ? ctx.etat.membres.get(membreId) : undefined;
    if (!membre) return nothing;
    if (ecran.type === "idee") {
      return html`<kf-idee-enfant
        .ctx=${ctx}
        .membre=${membre}
        .envie=${ecran.envie}
        .retourVers=${ecran.retour?.type === "envies" || ecran.retour?.type === "etoiles" ? ecran.retour.type : "tableau"}
        .envoyerIdee=${(c: ChampsIdee & { statut: "idee"; assignes: string[] }) => this._envoyerIdee(c)}
        .envoyerEnvie=${(c: ChampsIdee) => this._envoyerEnvie(c)}
        .surFermer=${() => this._revenir(ecran.retour)}
      ></kf-idee-enfant>`;
    }
    if (ecran.type === "envies") {
      return html`<kf-choix-envie
        .ctx=${ctx}
        .membre=${membre}
        .demander=${(id: string) => this._demanderEnvie(id)}
        .surRetour=${() => this._revenir(ecran.retour)}
        .surAutre=${() => this._ouvrirEcranEnfant({ type: "idee", envie: true, retour: ecran })}
      ></kf-choix-envie>`;
    }
    return html`<kf-mes-etoiles
      .ctx=${ctx}
      .membre=${membre}
      .enfants=${ctx.acteur.profil === "parent" ? enfantsActifs(ctx.etat) : []}
      .surRetour=${fermer}
      .surChoisir=${(id: string) => this._ouvrirEcranEnfant({ type: "etoiles", membreId: id })}
    ></kf-mes-etoiles>`;
  }

  /**
   * « C'est moi » par avatar (3.9.3) : sur la tablette, X devient l'enfant
   * choisi puis prend le ticket ; un enfant lié prend pour lui ; un parent
   * confie le ticket à X (groupe gardé), sans agir au nom de personne.
   */
  protected _prendrePour(t: Ticket, membreId: string): void {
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
      this.notifier({ ...vivant(() => ({ titre: "", texte: textes.enfants.limiteDouce })), doux: true });
      return;
    }
    void this._deplacements.action(t.id, () => client.prendre(t));
  }

  // ------------------------------------------------------------------
  // Calculs d'affichage

  protected _etroit(): boolean {
    return this._largeurEtroite;
  }

  protected _acteur(etat: EtatTableau): Acteur {
    return acteurEffectif(etat.moi, this._enfant);
  }

  protected _actif(etat: EtatTableau, acteur: Acteur): boolean {
    return (
      this._etatClient === "abonne" &&
      etat.protocole === PROTOCOLE &&
      !lectureSeule(acteur) &&
      this.ecritureAutorisee()
    );
  }

  protected _contexte(etat: EtatTableau): Contexte {
    const acteur = this._acteur(etat);
    return {
      etat: { ...etat, tickets: appliquerSurcouches(etat.tickets, this._deplacements.surcouches) },
      acteur,
      actif: this._actif(etat, acteur),
      maintenant: this._maintenant,
      enEnvoi: this._deplacements.enEnvoi,
      glisse: this._glisse,
      etroit: this._etroit(),
      modeEnfants: this.gesteEnfants(etat),
      langueProfil: this._hass?.language,
      langueSysteme: this._hass?.config?.language,
      action: (a) => this._agir(a),
    };
  }

  // ------------------------------------------------------------------
  // Actions

  protected _ticketServeur(id: string): Ticket | undefined {
    return this._etat?.tickets.get(id);
  }

  /** P3-a : aperçu d'une règle (lecture), pour l'aperçu d'une carte. */
  protected _apercuRegle(id: string): Promise<ApercuRecurrence> {
    return this._exigerClient().apercuRecurrence({ recurrence_id: id, nombre: 1 });
  }

  /** Une action remontée par un composant (Contexte.action). */
  protected _agir(action: ActionPanneau): void {
    switch (action.type) {
      case "apercu":
        this._ouvrirTicket(action.ticketId);
        return;
      case "creer":
        this._ouvrirCreation(action.statut);
        return;
      case "vue":
        this._vue = action.vue;
        this.surVueChoisie();
        return;
      case "mot":
        if (this._vue) this._vue = { ...this._vue, recherche: action.recherche };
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
      case "envies":
        this._ouvrirEnvies(action.membreId);
        return;
      case "envies-parents":
        this._ouvrirEcranEnfant({ type: "envies-parents" });
        return;
      case "modeles":
        // P3-e : le panneau seul ouvre la feuille (la carte murale n'a pas de bouton, Q3).
        return;
      case "a-verifier":
        this._ouvrirEcranEnfant({ type: "a-verifier", ...(action.ticketId ? { ticketId: action.ticketId } : {}) });
        return;
    }
    // P3-c : aucune écriture quand l'hôte l'interdit (aperçu de l'éditeur de
    // la carte), quel que soit le bouton qui l'a demandée.
    if (!this.ecritureAutorisee()) return;
    const t = this._ticketServeur(action.ticketId);
    if (!t || !this._client) return;
    const client = this._client;
    const fait = (ok: boolean) => {
      if (ok) this.apresGeste(t.id, "fait");
    };
    switch (action.type) {
      case "prendre":
        void this._deplacements.action(t.id, () => client.prendre(t)).then(fait);
        return;
      case "rendre":
        void this._deplacements.action(t.id, () => client.rendre(t)).then(fait);
        return;
      case "valider":
        void this._deplacements.action(t.id, () => client.valider(t, action.nature)).then(fait);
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
      case "verifier":
        void this._verifier(t, action.decision, action.mot);
        return;
    }
  }

  /**
   * P3-g : Valider ou « Pas encore » (parents, hors mode enfants ; le
   * serveur refuse tout autre acteur). Le toast de la maquette suit la
   * réponse : « +1 étoile pour Prénom · « titre » », ou « « titre » revient
   * dans À faire pour Prénom. ».
   */
  protected _verifier(t: Ticket, decision: DecisionVerification, mot?: string): Promise<boolean> {
    const etat = this._etat;
    const client = this._client;
    if (!etat || !client || t.verification?.etat !== "a_verifier") return Promise.resolve(false);
    const acteur = this._acteur(etat);
    if (acteur.profil !== "parent" || this.gesteEnfants(etat)) return Promise.resolve(false);
    const enfants = t.verification.enfants;
    const titre = t.titre;
    const prenoms = (ids: readonly string[]) =>
      ids.map((id) => this._etat?.membres.get(id)?.prenom).filter((p): p is string => Boolean(p));
    let gagnants: string[] = [];
    return this._deplacements
      .action(t.id, async () => {
        const reponse = await client.verifier(t, decision, mot);
        gagnants = reponse?.gagnants ?? [];
      })
      .then((ok) => {
        if (!ok) return false;
        const v = textes.verification;
        if (decision === "valider") {
          this.informer(() => {
            const noms = prenoms(gagnants);
            return noms.length ? v.valide(noms, titre) : v.valideSansGain(titre);
          });
        } else {
          this.informer(() => v.refuse(titre, prenoms(enfants)));
        }
        return true;
      });
  }

  /** Vue changée par un composant (le panneau oublie sa vue enregistrée). */
  protected surVueChoisie(): void {}

  /** P3-l : la vue se filtre-t-elle ? (le panneau hors mode enfants ; jamais la carte murale) */
  protected filtrable(_etat: EtatTableau): boolean {
    return false;
  }

  /** P3-l : geste réussi sur un ticket (le panneau dit s'il sort des filtres). */
  protected apresGeste(_ticketId: string, _geste: "deplace" | "fait"): void {}

  /** P3-l : colonnes que cet écran peut montrer dans cette vue (pas Idées dans « Mes tâches » au téléphone). */
  protected ecranTaches(etat: EtatTableau, vue: Vue): EcranTaches {
    const etroit = this._etroit();
    const onglets = ongletsMobile(etroit && estMesTaches(vue, this._acteur(etat)));
    return { etroit, statuts: this.statutsAffiches().filter((s) => onglets.includes(s)) };
  }

  protected _demanderDeplacement(
    t: Ticket,
    statut: Statut,
    ordre: number | undefined,
    felicitation?: string,
  ): void {
    const etat = this._etat;
    // P3-g : un geste d'une vue enfants porte le drapeau mode_enfants.
    const drapeau = etat && this.gesteEnfants(etat) ? { modeEnfants: true } : {};
    if (statut === "en_attente" && t.statut !== "en_attente") {
      this._attente = { ticket: t, statut, ordre, ...drapeau };
      return;
    }
    if (felicitation && etat) {
      // P3-b : « Fini ! » du mode enfants, demandé depuis cet écran.
      const avant = nombreGains(etat, t.id, felicitation);
      void this._deplacements.deplacer({ ticket: t, statut, ordre, ...drapeau }).then((ok) => {
        if (ok) this._feliciter(felicitation, t.id, avant);
      });
      return;
    }
    void this._deplacer({ ticket: t, statut, ordre, ...drapeau });
  }

  protected _validerAttente(attente: Attente): void {
    const demande = this._attente;
    this._attente = null;
    if (!demande) return;
    void this._deplacer({ ...demande, attente });
  }

  private async _deplacer(demande: DemandeDeplacement): Promise<void> {
    if (await this._deplacements.deplacer(demande)) this.apresGeste(demande.ticket.id, "deplace");
  }

  protected _confirmerEcart(): void {
    const t = this._confirmation;
    this._confirmation = null;
    const client = this._client;
    if (!t || !client) return;
    void this._deplacements.action(t.id, () => client.ecarter(t));
  }

  protected _zoneAutorisee(ticketId: string, zone: DescriptionZone): boolean {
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
    if (!cible || !etat || !t || !this.ecritureAutorisee()) return;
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

  protected _ticketsColonneAffichee(statut: Statut): Ticket[] {
    const etat = this._etat;
    const vue = this._vue;
    if (!etat || !vue) return [];
    const affiche = { ...etat, tickets: appliquerSurcouches(etat.tickets, this._deplacements.surcouches) };
    // P3-l : « en fin de colonne » vaut pour tous les tickets de la vue, pas les seuls filtrés.
    return filtrer(affiche, this.filtrable(etat) ? vueSansFiltres(vue) : vue, this._maintenant)
      .filter((x) => x.statut === statut)
      .sort(comparerTickets);
  }

  // ------------------------------------------------------------------
  // Rendu commun

  protected _bandeaux(etat: EtatTableau, acteur: Acteur) {
    const version = this.versionAttendue();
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

  protected _vueGlobale(ctx: Contexte, vue: Vue, tickets: Ticket[], n: number, total: number) {
    const { etat } = ctx;
    const couloirs =
      vue.regroupement === "projet"
        ? couloirsParProjet(tickets, etat)
        : vue.regroupement === "personne"
          ? couloirsParPersonne(tickets, etat, {
              membres: membresAffiches(vue, etat),
              garderVides: false,
              complets: true,
            })
          : null;
    return html`<kf-barre-filtres
        .ctx=${ctx}
        .vue=${vue}
        .compteur=${libelleCompteur(tickets.length, etat.reglages)}
        .n=${n}
        .total=${total}
      ></kf-barre-filtres>
      <kf-tableau .ctx=${ctx} .tickets=${tickets} .couloirs=${couloirs} .statuts=${this.statutsAffiches()}></kf-tableau>`;
  }

  protected _contenu(ctx: Contexte, vue: Vue) {
    const visibles = ticketsVisibles(ctx.etat, ctx.maintenant);
    const tickets = filtrer(ctx.etat, vue, ctx.maintenant);
    const aPrendre = vue.type === "personne" ? this.ticketsDesProjets(ctx.etat, visibles) : null;
    // P3-l : sans les filtres, pour l'avancement, le compteur et les colonnes vidées.
    const complets = ctx.filtrable ? filtrer(ctx.etat, vueSansFiltres(vue), ctx.maintenant) : null;
    const ecran = this.ecranTaches(ctx.etat, vue);
    const n = complets ? compterTaches(ctx.etat, vue, tickets, ecran) : 0;
    const total = complets ? compterTaches(ctx.etat, vue, complets, ecran) : 0;
    const aPrendreFiltres = complets && aPrendre ? aPrendre.filter(passeCriteres(vue, ctx.maintenant)) : null;
    if (ctx.etroit) {
      return html`<kf-mobile
        .ctx=${ctx}
        .vue=${vue}
        .visibles=${visibles}
        .aPrendre=${aPrendre}
        .tickets=${tickets}
        .onglet=${this._onglet}
        .statuts=${this.statutsAffiches()}
        .projetsProposes=${this.projetsProposes()}
        .avecAValider=${this.avecAValider()}
        .aPrendreFiltres=${aPrendreFiltres}
        .complets=${complets}
        .n=${n}
        .total=${total}
      ></kf-mobile>`;
    }
    if (vue.type === "projet") {
      return html`<kf-vue-projet
        .ctx=${ctx}
        .vue=${vue}
        .visibles=${visibles}
        .tickets=${tickets}
        .statuts=${this.statutsAffiches()}
        .projetsProposes=${this.projetsProposes()}
        .complets=${complets}
        .n=${n}
        .total=${total}
      ></kf-vue-projet>`;
    }
    if (vue.type === "personne") {
      return html`<kf-vue-personne
        .ctx=${ctx}
        .vue=${vue}
        .visibles=${visibles}
        .aPrendre=${aPrendre}
        .tickets=${tickets}
        .statuts=${this.statutsAffiches()}
        .projetsProposes=${this.projetsProposes()}
        .avecAValider=${this.avecAValider()}
        .aPrendreFiltres=${aPrendreFiltres}
        .n=${n}
        .total=${total}
      ></kf-vue-personne>`;
    }
    return this._vueGlobale(ctx, vue, tickets, n, total);
  }

  /** Aperçu, motif d'attente et confirmation d'écart. */
  protected _dialoguesCommuns(ctx: Contexte) {
    const apercu = this._apercu ? ctx.etat.tickets.get(this._apercu) : undefined;
    return html`${apercu
      ? html`<kf-apercu
          .ctx=${ctx}
          .ticket=${apercu}
          .lireRegle=${(id: string) => this._apercuRegle(id)}
          .lienEdition=${this.lienEdition(apercu, ctx)}
          .surLienEdition=${(chemin: string) => this.surLienEdition(chemin)}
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
      : nothing}`;
  }

  protected _notificationsHtml() {
    return html`<kf-notifications
      .notifications=${this._notifications}
      .surFermer=${(id: number) => this._fermerNotification(id)}
      .surSuspendre=${(id: number) => this._suspendreNotification(id)}
      .surReprendre=${(id: number) => this._reprendreNotification(id)}
    ></kf-notifications>`;
  }
}
