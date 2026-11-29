/**
 * Sous-ensemble de la connexion home-assistant-js-websocket que HA passe au
 * panneau (hass.connection). Un faux client le remplace dans les tests et la
 * page de démonstration.
 */

export type EvenementConnexion = "ready" | "disconnected" | "reconnect-error";

export type Desabonnement = () => Promise<void>;

export interface Connexion {
  subscribeMessage<T>(
    rappel: (message: T) => void,
    message: object,
    options?: { resubscribe?: boolean },
  ): Promise<Desabonnement>;
  sendMessagePromise<T>(message: object): Promise<T>;
  addEventListener(evenement: EvenementConnexion, rappel: () => void): void;
  removeEventListener(evenement: EvenementConnexion, rappel: () => void): void;
}

/** Code de home-assistant-js-websocket : commande perdue lors d'une coupure. */
export const ERR_CONNECTION_LOST = 3;

/** Minuterie injectable (tests avec vi.useFakeTimers). */
export interface Horloge {
  setTimeout(rappel: () => void, delai: number): unknown;
  clearTimeout(poignee: unknown): void;
}

/** Horloge réelle : la fonction globale est lue à chaque appel. */
export const HORLOGE_REELLE: Horloge = {
  setTimeout: (rappel, delai) => setTimeout(rappel, delai),
  clearTimeout: (poignee) => clearTimeout(poignee as ReturnType<typeof setTimeout>),
};
