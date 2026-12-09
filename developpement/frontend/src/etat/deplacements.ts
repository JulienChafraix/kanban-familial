/**
 * Déplacements optimistes et annulation (analyse, 4.7 et 4.8).
 *
 * Une surcouche locale place la carte tout de suite ; elle est retirée à la
 * réponse. En cas de refus, la carte revient à la position de l'état serveur
 * et un message s'affiche. Aucune commande n'est jamais relancée seule.
 */
import type { MessageVivant } from "../api/erreurs.ts";
import { traduireErreur, vivant } from "../api/erreurs.ts";
import type { Attente, Statut, Ticket } from "../api/types.ts";

export interface Surcouche {
  statut: Statut;
  ordre: number;
}

export interface DemandeDeplacement {
  ticket: Ticket;
  statut: Statut;
  ordre?: number;
  attente?: Attente;
  /** P3-g : le geste vient d'une vue enfants (drapeau mode_enfants). */
  modeEnfants?: boolean;
}

export class GestionDeplacements {
  private _surcouches = new Map<string, Surcouche>();
  private _enEnvoi = new Set<string>();

  constructor(
    private readonly envoyer: (demande: DemandeDeplacement) => Promise<unknown>,
    /** Refus : message traduit, et l'erreur brute (P3-b : refus doux en mode enfants). */
    private readonly notifier: (message: MessageVivant, erreur: unknown) => void,
    private readonly changement: () => void,
  ) {}

  get surcouches(): ReadonlyMap<string, Surcouche> {
    return this._surcouches;
  }

  get enEnvoi(): ReadonlySet<string> {
    return this._enEnvoi;
  }

  /** Déplacement optimiste ; renvoie vrai si le serveur l'a accepté. */
  async deplacer(demande: DemandeDeplacement): Promise<boolean> {
    const id = demande.ticket.id;
    if (this._enEnvoi.has(id)) return false;
    this._surcouches.set(id, {
      statut: demande.statut,
      // Sans ordre, le serveur met le ticket en fin de colonne.
      ordre: demande.ordre ?? Number.MAX_SAFE_INTEGER,
    });
    return this._executer(id, () => this.envoyer(demande), true);
  }

  /** Commande sans surcouche (prendre, rendre, valider, écarter). */
  action(ticketId: string, envoi: () => Promise<unknown>): Promise<boolean> {
    if (this._enEnvoi.has(ticketId)) return Promise.resolve(false);
    return this._executer(ticketId, envoi, false);
  }

  /** Connexion perdue : les cartes reviennent tout de suite à l'état connu. */
  annulerSurcouches(): void {
    if (this._surcouches.size === 0) return;
    this._surcouches.clear();
    this.changement();
  }

  private async _executer(
    id: string,
    envoi: () => Promise<unknown>,
    deplacement: boolean,
  ): Promise<boolean> {
    this._enEnvoi.add(id);
    this.changement();
    let reussi = false;
    let erreur: unknown = null;
    try {
      await envoi();
      reussi = true;
    } catch (e) {
      erreur = e;
    }
    // Réussite : le ticket de la réponse est déjà appliqué par le client.
    // Refus : la carte revient à la position de l'état serveur.
    this._surcouches.delete(id);
    this._enEnvoi.delete(id);
    this.changement();
    if (!reussi) this.notifier(vivant(() => traduireErreur(erreur, deplacement)), erreur);
    return reussi;
  }
}

/** Tickets tels qu'affichés : l'état serveur, plus les surcouches. */
export function appliquerSurcouches(
  tickets: ReadonlyMap<string, Ticket>,
  surcouches: ReadonlyMap<string, Surcouche>,
): ReadonlyMap<string, Ticket> {
  if (surcouches.size === 0) return tickets;
  const resultat = new Map(tickets);
  for (const [id, s] of surcouches) {
    const t = resultat.get(id);
    if (t) resultat.set(id, { ...t, statut: s.statut, ordre: s.ordre });
  }
  return resultat;
}
