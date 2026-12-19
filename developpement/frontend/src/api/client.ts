/**
 * Client WebSocket du panneau (analyse, 4.3) : abonnement, reconnexion,
 * commandes avec au_nom_de.
 *
 * Le réabonnement automatique de home-assistant-js-websocket est désactivé
 * (resubscribe: false) : le client garde la main sur le cycle, pour réessayer
 * avec un délai croissant quand l'intégration répond not_loaded.
 */
import type {
  ApercuRecurrence,
  Attente,
  Changement,
  CompteEtoiles,
  DecisionVerification,
  Destinataire,
  EnvieProposee,
  EvenementAbonnement,
  Instantane,
  Moi,
  MouvementEtoiles,
  Nature,
  ResultatRecurrence,
  ResultatTest,
  ResultatVerification,
  Statut,
  Ticket,
} from "./types.ts";
import type { Connexion, Desabonnement, Horloge } from "./connexion.ts";
import type { ChampsEnvieProposee } from "./envies.ts";
import {
  archiverEnvieProposee,
  creerEnvieProposee,
  modifierEnvieProposee,
  ordonnerEnviesProposees,
} from "./envies.ts";
import { ERR_CONNECTION_LOST, HORLOGE_REELLE } from "./connexion.ts";
import { codeErreur } from "./erreurs.ts";

export type EtatClient =
  | "arrete"
  | "connexion"
  | "abonne"
  | "deconnecte"
  | "indisponible"
  | "session_expiree";

export const PREFIXE = "kanban_familial";

/** P3-b : réponse de envie/proposer. */
export interface ResultatEnvie {
  ticket: Ticket;
  etoiles: CompteEtoiles;
}

/**
 * P3-h : une envie écrite (titre et picto), ou une envie de la liste des
 * parents (son identifiant seul : le serveur prend titre, picto et prix).
 */
export type ChampsEnvie =
  | { titre: string; picto: string; projet: string }
  | { envie_proposee_id: string; projet: string };

/** Délais entre deux essais d'abonnement (le dernier se répète). */
export const DELAIS_REESSAI_MS: readonly number[] = [1000, 2000, 5000, 10000, 30000];

export interface ObservateurClient {
  surEtat(etat: EtatClient): void;
  surInstantane(instantane: Instantane): void;
  surChangements(changements: Changement[]): void;
  surMoi(moi: Moi): void;
  /** Ticket renvoyé par une commande réussie. */
  surTicket(ticket: Ticket): void;
}

export class ClientKanban {
  private _etat: EtatClient = "arrete";
  private _desabonner: Desabonnement | null = null;
  /** Numéro de l'abonnement courant : les messages d'un ancien sont ignorés. */
  private _generation = 0;
  private _essais = 0;
  private _minuterie: unknown = null;
  /** Dernier « moi » reçu : un changement de profil demande un instantané neuf. */
  private _moi: Moi | null = null;
  /** Enfant choisi sur l'écran partagé : ajouté à toutes les écritures. */
  auNomDe: string | null = null;

  private readonly _surPret = () => this._pret();
  private readonly _surDeconnecte = () => this._deconnecte();
  private readonly _surErreurReconnexion = () => this._sessionExpiree();

  constructor(
    private readonly connexion: Connexion,
    private readonly observateur: ObservateurClient,
    private readonly horloge: Horloge = HORLOGE_REELLE,
  ) {}

  get etat(): EtatClient {
    return this._etat;
  }

  demarrer(): void {
    if (this._etat !== "arrete") return;
    this.connexion.addEventListener("ready", this._surPret);
    this.connexion.addEventListener("disconnected", this._surDeconnecte);
    this.connexion.addEventListener("reconnect-error", this._surErreurReconnexion);
    this._essais = 0;
    void this._abonner();
  }

  /** Panneau détaché : désabonnement, minuteries coupées. */
  arreter(): void {
    if (this._etat === "arrete") return;
    this.connexion.removeEventListener("ready", this._surPret);
    this.connexion.removeEventListener("disconnected", this._surDeconnecte);
    this.connexion.removeEventListener("reconnect-error", this._surErreurReconnexion);
    this._annulerMinuterie();
    this._generation += 1;
    const desabonner = this._desabonner;
    this._desabonner = null;
    if (desabonner) desabonner().catch(() => undefined);
    this._changerEtat("arrete");
  }

  private _changerEtat(etat: EtatClient): void {
    if (this._etat === etat) return;
    this._etat = etat;
    this.observateur.surEtat(etat);
  }

  /**
   * P3-k (R5) : le profil du compte a changé (un enfant devenu parent, un
   * écran devenu partagé…). Ce que le serveur avait filtré pour l'ancien
   * profil (limites propres des enfants, modèles, envies, étoiles) manque
   * toujours, et ce qu'il n'enverrait plus est encore là : on se réabonne
   * pour un instantané neuf, sans passer par l'état « connexion » (l'écran
   * reste utilisable).
   */
  private _reabonner(): void {
    const ancien = this._desabonner;
    void this._abonner(true);
    ancien?.().catch(() => undefined);
  }

  private async _abonner(discret = false): Promise<void> {
    this._annulerMinuterie();
    const generation = ++this._generation;
    this._desabonner = null;
    if (!discret && this._etat !== "deconnecte" && this._etat !== "indisponible") {
      this._changerEtat("connexion");
    }
    try {
      const desabonner = await this.connexion.subscribeMessage<EvenementAbonnement>(
        (evt) => {
          if (generation === this._generation) this._recevoir(evt);
        },
        { type: `${PREFIXE}/subscribe` },
        { resubscribe: false },
      );
      if (generation !== this._generation) {
        // Arrêté ou réabonné entre-temps.
        desabonner().catch(() => undefined);
        return;
      }
      this._desabonner = desabonner;
    } catch (erreur) {
      if (generation !== this._generation) return;
      const code = codeErreur(erreur);
      if (code === ERR_CONNECTION_LOST) {
        // L'événement ready relancera l'abonnement.
        this._changerEtat("deconnecte");
        return;
      }
      if (code === "not_loaded") this._changerEtat("indisponible");
      this._planifier();
    }
  }

  private _recevoir(evt: EvenementAbonnement): void {
    switch (evt.type) {
      case "instantane": {
        const { type: _type, ...instantane } = evt;
        this._essais = 0;
        this._moi = instantane.moi;
        this.observateur.surInstantane(instantane);
        this._changerEtat("abonne");
        break;
      }
      case "changements":
        this.observateur.surChangements(evt.changements);
        // Une liaison (membre) ou les écrans partagés (P1-d) ont pu changer.
        if (evt.changements.some((c) => c.collection === "membre" || c.collection === "ecrans")) {
          void this._relireMoi();
        }
        break;
      case "fin":
        // Entrée déchargée : l'abonnement ne vaut plus rien côté serveur.
        // On le désabonne quand même, pour libérer la bibliothèque (le
        // serveur peut répondre par une erreur, ignorée).
        this._generation += 1;
        this._desabonner?.().catch(() => undefined);
        this._desabonner = null;
        this._changerEtat("indisponible");
        this._planifier();
        break;
    }
  }

  /**
   * Une liaison a pu changer : on ne garde que moi de la lecture, et on se
   * réabonne si le profil n'est plus le même (voir ``_reabonner``).
   */
  private async _relireMoi(): Promise<void> {
    const generation = this._generation;
    try {
      const r = await this.connexion.sendMessagePromise<Instantane>({
        type: `${PREFIXE}/tableau`,
      });
      if (!r?.moi || this._etat === "arrete") return;
      const avant = this._moi;
      this._moi = r.moi;
      this.observateur.surMoi(r.moi);
      const change = avant !== null && (avant.profil !== r.moi.profil || avant.membre_id !== r.moi.membre_id);
      if (change && generation === this._generation) this._reabonner();
    } catch {
      // Le prochain instantané corrigera.
    }
  }

  private _planifier(): void {
    this._annulerMinuterie();
    const delai = DELAIS_REESSAI_MS[Math.min(this._essais, DELAIS_REESSAI_MS.length - 1)];
    this._essais += 1;
    this._minuterie = this.horloge.setTimeout(() => {
      this._minuterie = null;
      void this._abonner();
    }, delai);
  }

  private _annulerMinuterie(): void {
    if (this._minuterie !== null) {
      this.horloge.clearTimeout(this._minuterie);
      this._minuterie = null;
    }
  }

  private _pret(): void {
    if (this._etat === "arrete" || this._etat === "session_expiree") return;
    this._essais = 0;
    void this._abonner();
  }

  private _deconnecte(): void {
    if (this._etat === "arrete") return;
    // L'identifiant d'abonnement ne vaut plus rien sur la nouvelle socket.
    this._generation += 1;
    this._desabonner = null;
    this._annulerMinuterie();
    this._changerEtat("deconnecte");
  }

  private _sessionExpiree(): void {
    if (this._etat === "arrete") return;
    this._generation += 1;
    this._desabonner = null;
    this._annulerMinuterie();
    this._changerEtat("session_expiree");
  }

  /**
   * Envoie une commande ``kanban_familial/<nom>`` (au_nom_de ajouté sur
   * l'écran partagé) et renvoie son résultat brut. Les résultats des
   * commandes de membre, groupe, projet et réglages ne sont pas appliqués :
   * sans version, seuls les événements font foi (un résultat tardif
   * n'écrase pas un changement plus récent).
   */
  async appel<T = unknown>(nom: string, champs: Record<string, unknown> = {}): Promise<T> {
    const message: Record<string, unknown> = { type: `${PREFIXE}/${nom}`, ...champs };
    if (this.auNomDe) message.au_nom_de = this.auNomDe;
    return this.connexion.sendMessagePromise<T>(message);
  }

  /** Lecture sans au_nom_de (utilisateurs) : son schéma ne l'accepte pas. */
  lecture<T = unknown>(nom: string): Promise<T> {
    return this.connexion.sendMessagePromise<T>({ type: `${PREFIXE}/${nom}` });
  }

  /** Envoie une commande de ticket ; le ticket renvoyé est appliqué. */
  async commande(nom: string, champs: Record<string, unknown>): Promise<Ticket> {
    const r = await this.appel<{ ticket: Ticket } | null>(nom, champs);
    if (r?.ticket) this.observateur.surTicket(r.ticket);
    return r?.ticket as Ticket;
  }

  creer(champs: Record<string, unknown>): Promise<Ticket> {
    return this.commande("ticket/creer", champs);
  }

  /** Fiche : différence seulement, avec la version connue à l'ouverture. */
  modifier(id: string, version: number, champs: Record<string, unknown>): Promise<Ticket> {
    return this.commande("ticket/modifier", { ticket_id: id, version, ...champs });
  }

  archiver(t: Ticket): Promise<Ticket> {
    return this.commande("ticket/archiver", { ticket_id: t.id, version: t.version });
  }

  /** Suppression : le résultat est vide, l'événement retire le ticket. */
  async supprimer(t: Ticket): Promise<void> {
    await this.appel("ticket/supprimer", { ticket_id: t.id, version: t.version });
  }

  /**
   * P3-g : modeEnfants, le geste vient d'une vue enfants (couloirs, un enfant
   * à la fois, carte murale) : le serveur retient l'étoile d'un enfant soumis
   * même sur le compte d'un parent. Le drapeau n'est envoyé que s'il est vrai.
   */
  deplacer(
    t: Ticket,
    statut: Statut,
    ordre?: number,
    attente?: Attente,
    options: { modeEnfants?: boolean } = {},
  ): Promise<Ticket> {
    const champs: Record<string, unknown> = { ticket_id: t.id, version: t.version, statut };
    if (ordre !== undefined) champs.ordre = ordre;
    if (attente !== undefined) champs.attente = attente;
    if (options.modeEnfants) champs.mode_enfants = true;
    return this.commande("ticket/deplacer", champs);
  }

  /**
   * P3-g : un parent valide un coup de main à vérifier, ou dit « Pas encore »
   * (mot facultatif, envoyé seulement s'il n'est pas vide). Le ticket renvoyé
   * est appliqué ; les étoiles arrivent par les événements.
   */
  async verifier(t: Ticket, decision: DecisionVerification, mot?: string | null): Promise<ResultatVerification> {
    const champs: Record<string, unknown> = { ticket_id: t.id, version: t.version, decision };
    const texte = mot?.trim();
    if (decision === "pas_encore" && texte) champs.mot = texte;
    const r = await this.appel<ResultatVerification>("ticket/verifier", champs);
    if (r?.ticket) this.observateur.surTicket(r.ticket);
    return r;
  }

  prendre(t: Ticket): Promise<Ticket> {
    return this.commande("ticket/prendre", { ticket_id: t.id, version: t.version });
  }

  rendre(t: Ticket): Promise<Ticket> {
    return this.commande("ticket/rendre", { ticket_id: t.id, version: t.version });
  }

  valider(t: Ticket, nature?: Nature): Promise<Ticket> {
    const champs: Record<string, unknown> = { ticket_id: t.id, version: t.version };
    if (nature !== undefined) champs.nature = nature;
    return this.commande("ticket/valider", champs);
  }

  ecarter(t: Ticket): Promise<Ticket> {
    return this.commande("ticket/ecarter", { ticket_id: t.id, version: t.version });
  }

  /**
   * P2-a : archive (ou réactive) un membre. Comme les autres commandes de
   * gestion, le résultat n'est pas appliqué : l'événement fait foi.
   */
  async archiverMembre(id: string, archive = true): Promise<void> {
    await this.appel("membre/archiver", { membre_id: id, archive });
  }

  /** P2-a : archive (ou réactive) un groupe libre. */
  async archiverGroupe(id: string, archive = true): Promise<void> {
    await this.appel("groupe/archiver", { groupe_id: id, archive });
  }

  /**
   * P2-b : parents actifs, leurs téléphones et leurs préférences (lecture,
   * sans au_nom_de). La réponse ne touche pas l'état : les préférences
   * affichées viennent des membres (événements).
   */
  async destinatairesNotifications(): Promise<Destinataire[]> {
    const r = await this.lecture<{ destinataires: Destinataire[] }>("notifications/destinataires");
    return r?.destinataires ?? [];
  }

  // ------------------------------------------------------------------
  // P3-a : tâches récurrentes. La règle renvoyée n'est pas appliquée (les
  // événements font foi) ; la carte renvoyée l'est, comme tout ticket.

  private async _recurrence(
    nom: string,
    champs: Record<string, unknown>,
  ): Promise<ResultatRecurrence> {
    const r = await this.appel<ResultatRecurrence>(`recurrence/${nom}`, champs);
    if (r?.ticket) this.observateur.surTicket(r.ticket);
    return r;
  }

  /** Crée une règle et sa carte n° 1 (ou rattache un ticket : ticket_id, version). */
  creerRecurrence(champs: Record<string, unknown>): Promise<ResultatRecurrence> {
    return this._recurrence("creer", champs);
  }

  /** Modifie une règle (cartes suivantes) avec la version connue. */
  modifierRecurrence(
    id: string,
    version: number,
    champs: Record<string, unknown>,
  ): Promise<ResultatRecurrence> {
    return this._recurrence("modifier", { recurrence_id: id, version, ...champs });
  }

  /** Arrête (false) ou reprend (true) une règle. */
  activerRecurrence(id: string, version: number, active: boolean): Promise<ResultatRecurrence> {
    return this._recurrence("activer", { recurrence_id: id, version, active });
  }

  /** Supprime une règle ; ses cartes restent, sans la répétition. */
  async supprimerRecurrence(id: string, version: number): Promise<void> {
    await this.appel("recurrence/supprimer", { recurrence_id: id, version });
  }

  /**
   * Prochaines cartes d'une règle ou d'un brouillon : une lecture, sans
   * au_nom_de (son schéma ne l'accepte pas). Aucun état touché.
   */
  apercuRecurrence(champs: Record<string, unknown>): Promise<ApercuRecurrence> {
    return this.connexion.sendMessagePromise<ApercuRecurrence>({
      type: `${PREFIXE}/recurrence/apercu`,
      ...champs,
    });
  }

  // ------------------------------------------------------------------
  // P3-b : « C'est moi » d'un parent, envies, étoiles.

  /** Un parent confie un ticket (assignés, groupe gardé). */
  assigner(t: Ticket, assignes: string[], groupe: string | null): Promise<Ticket> {
    return this.commande("ticket/assigner", { ticket_id: t.id, version: t.version, assignes, groupe });
  }

  /**
   * Un enfant propose une envie (au_nom_de sur la tablette) : le ticket
   * renvoyé est appliqué ; le compte, lui, arrive par les événements.
   * P3-h : avec envie_proposee_id, ni titre, ni picto, ni prix ne partent.
   */
  async proposerEnvie(champs: ChampsEnvie): Promise<ResultatEnvie> {
    const r = await this.appel<ResultatEnvie>("envie/proposer", { ...champs });
    if (r?.ticket) this.observateur.surTicket(r.ticket);
    return r;
  }

  // ------------------------------------------------------------------
  // P3-h : envies proposées par les parents (parents seulement)

  creerEnvieProposee(champs: ChampsEnvieProposee): Promise<EnvieProposee> {
    return creerEnvieProposee((n, c) => this.appel(n, c), champs);
  }

  modifierEnvieProposee(id: string, version: number, champs: Partial<ChampsEnvieProposee>): Promise<EnvieProposee> {
    return modifierEnvieProposee((n, c) => this.appel(n, c), id, version, champs);
  }

  archiverEnvieProposee(id: string, version: number, archive = true): Promise<EnvieProposee> {
    return archiverEnvieProposee((n, c) => this.appel(n, c), id, version, archive);
  }

  ordonnerEnviesProposees(ids: readonly string[]): Promise<EnvieProposee[]> {
    return ordonnerEnviesProposees((n, c) => this.appel(n, c), ids);
  }

  /** Un parent corrige le solde d'un enfant (montant signé, motif facultatif). */
  async corrigerEtoiles(membreId: string, montant: number, motif: string | null): Promise<CompteEtoiles> {
    const champs: Record<string, unknown> = { membre_id: membreId, montant };
    if (motif) champs.motif = motif;
    const r = await this.appel<{ etoiles: CompteEtoiles }>("etoiles/corriger", champs);
    return r?.etoiles;
  }

  /** Journal des étoiles (lecture), du plus récent au plus ancien. */
  async journalEtoiles(membreId: string | null, limite = 20): Promise<MouvementEtoiles[]> {
    const champs: Record<string, unknown> = { limite };
    if (membreId) champs.membre_id = membreId;
    const r = await this.appel<{ mouvements: MouvementEtoiles[] }>("etoiles/journal", champs);
    return r?.mouvements ?? [];
  }

  /** P2-b : message de test aux téléphones d'un parent ; aucune donnée changée. */
  testerNotification(membreId: string): Promise<ResultatTest> {
    return this.connexion.sendMessagePromise<ResultatTest>({
      type: `${PREFIXE}/notifications/tester`,
      membre_id: membreId,
    });
  }
}
