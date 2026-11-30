/**
 * Faux hass.connection pilotable : il enregistre les messages envoyés, permet
 * de résoudre ou de rejeter chaque commande, d'émettre instantane,
 * changements et fin, et de déclencher ready, disconnected et
 * reconnect-error.
 */
import { vi } from "vitest";
import type { Connexion, EvenementConnexion } from "../../src/api/connexion.ts";
import type { Changement, Instantane } from "../../src/api/types.ts";

/**
 * Rejet d'une commande perdue lors d'une coupure, tel que le produit
 * home-assistant-js-websocket (messages.error(ERR_CONNECTION_LOST, …)).
 */
export const PERTE_CONNEXION = Object.freeze({
  type: "result",
  success: false,
  error: Object.freeze({ code: 3, message: "Connection lost" }),
});

/** Rejet d'une commande envoyée alors que la socket est fermée (throw ERR_CONNECTION_LOST). */
export const PERTE_CONNEXION_BRUTE = 3;

export interface Abonnement {
  rappel: (message: unknown) => void;
  message: Record<string, unknown>;
  options?: { resubscribe?: boolean };
  desabonner: ReturnType<typeof vi.fn>;
}

export interface CommandeEnAttente {
  message: Record<string, unknown>;
  resoudre: (valeur: unknown) => void;
  rejeter: (erreur: unknown) => void;
}

export class FausseConnexion implements Connexion {
  abonnements: Abonnement[] = [];
  envoyes: Record<string, unknown>[] = [];
  enAttente: CommandeEnAttente[] = [];
  /** Erreurs à renvoyer aux prochains abonnements, dans l'ordre. */
  echecsAbonnement: unknown[] = [];
  /** Réponses automatiques, par type de message. */
  reponses: Record<string, (message: Record<string, unknown>) => unknown> = {
    "frontend/get_user_data": () => ({ value: null }),
    "frontend/set_user_data": () => null,
    // P2-b : téléphones des parents, lus à l'ouverture des Paramètres.
    "kanban_familial/notifications/destinataires": () => ({ destinataires: [] }),
  };
  private ecouteurs = new Map<EvenementConnexion, Set<() => void>>();

  subscribeMessage<T>(
    rappel: (message: T) => void,
    message: object,
    options?: { resubscribe?: boolean },
  ): Promise<() => Promise<void>> {
    const erreur = this.echecsAbonnement.shift();
    if (erreur !== undefined) {
      this.abonnements.push({
        rappel: () => undefined,
        message: message as Record<string, unknown>,
        options,
        desabonner: vi.fn(),
      });
      return Promise.reject(erreur);
    }
    const desabonner = vi.fn(async () => undefined);
    this.abonnements.push({
      rappel: rappel as (m: unknown) => void,
      message: message as Record<string, unknown>,
      options,
      desabonner,
    });
    return Promise.resolve(desabonner);
  }

  sendMessagePromise<T>(message: object): Promise<T> {
    const m = message as Record<string, unknown>;
    this.envoyes.push(m);
    const auto = this.reponses[String(m.type)];
    if (auto) {
      try {
        return Promise.resolve(auto(m) as T);
      } catch (erreur) {
        return Promise.reject(erreur);
      }
    }
    return new Promise<T>((resoudre, rejeter) => {
      this.enAttente.push({ message: m, resoudre: resoudre as (v: unknown) => void, rejeter });
    });
  }

  addEventListener(evenement: EvenementConnexion, rappel: () => void): void {
    if (!this.ecouteurs.has(evenement)) this.ecouteurs.set(evenement, new Set());
    this.ecouteurs.get(evenement)?.add(rappel);
  }

  removeEventListener(evenement: EvenementConnexion, rappel: () => void): void {
    this.ecouteurs.get(evenement)?.delete(rappel);
  }

  nombreEcouteurs(evenement: EvenementConnexion): number {
    return this.ecouteurs.get(evenement)?.size ?? 0;
  }

  declencher(evenement: EvenementConnexion): void {
    for (const rappel of [...(this.ecouteurs.get(evenement) ?? [])]) rappel();
  }

  /** Envoie un message au dernier abonnement. */
  emettre(evenement: unknown): void {
    const dernier = this.abonnements[this.abonnements.length - 1];
    dernier?.rappel(evenement);
  }

  emettreInstantane(i: Instantane): void {
    this.emettre({ type: "instantane", ...i });
  }

  emettreChangements(changements: Changement[]): void {
    this.emettre({ type: "changements", origine: null, changements });
  }

  /** Commandes du Kanban envoyées (hors lectures et vues). */
  commandes(): Record<string, unknown>[] {
    return this.envoyes.filter(
      (m) =>
        String(m.type).startsWith("kanban_familial/") &&
        m.type !== "kanban_familial/tableau" &&
        m.type !== "kanban_familial/notifications/destinataires" &&
        m.type !== "kanban_familial/recurrence/apercu",
    );
  }

  /** P3-a : lectures recurrence/apercu envoyées. */
  apercus(): Record<string, unknown>[] {
    return this.envoyes.filter((m) => m.type === "kanban_familial/recurrence/apercu");
  }

  derniere(): CommandeEnAttente | undefined {
    return this.enAttente[this.enAttente.length - 1];
  }

  /** Résout la dernière commande en attente avec le ticket donné. */
  resoudre(valeur: unknown, index = this.enAttente.length - 1): void {
    const [commande] = this.enAttente.splice(index, 1);
    commande?.resoudre(valeur);
  }

  rejeter(erreur: unknown, index = this.enAttente.length - 1): void {
    const [commande] = this.enAttente.splice(index, 1);
    commande?.rejeter(erreur);
  }
}
