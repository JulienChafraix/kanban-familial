/**
 * Retour automatique de la carte murale (lot P3-c, analyse 3.10).
 *
 * Après `delaiMs` sans interaction, `surExpiration` est appelée une fois. Une
 * seule minuterie au plus, et seulement après une interaction :
 * - `activite()` note l'instant (pas de clearTimeout à chaque geste) et arme
 *   une minuterie s'il n'y en a pas ;
 * - à l'échéance, si une activité plus récente a eu lieu, la minuterie se
 *   réarme pour le reste du délai ; sinon elle expire et ne se réarme pas :
 *   au repos, aucune minuterie ne tourne ;
 * - `verifier()` (la page redevient visible) expire tout de suite si le délai
 *   est passé pendant que l'écran dormait (les minuteries d'un onglet caché
 *   peuvent être retardées).
 *
 * Horloge et « maintenant » injectables (tests avec vi.useFakeTimers).
 */
import type { Horloge } from "../api/connexion.ts";
import { HORLOGE_REELLE } from "../api/connexion.ts";

export class Inactivite {
  /** Instant de la dernière activité non encore échue (null : au repos). */
  private _derniere: number | null = null;
  private _minuterie: unknown = null;

  constructor(
    private _delaiMs: number,
    private readonly surExpiration: () => void,
    private readonly horloge: Horloge = HORLOGE_REELLE,
    private readonly maintenant: () => number = () => Date.now(),
  ) {}

  get delaiMs(): number {
    return this._delaiMs;
  }

  /** Vrai si une minuterie d'inactivité est armée. */
  get armee(): boolean {
    return this._minuterie !== null;
  }

  /** Une interaction : le délai repart de maintenant. */
  activite(): void {
    this._derniere = this.maintenant();
    if (this._minuterie === null) this._armer(this._delaiMs);
  }

  /** Retour de veille : expire tout de suite si le délai est passé. */
  verifier(): void {
    if (this._derniere === null) return;
    if (this.maintenant() - this._derniere >= this._delaiMs) this._expirer();
  }

  /** Plus rien n'est en attente (carte détachée, aperçu de l'éditeur). */
  arreter(): void {
    this._derniere = null;
    this._annuler();
  }

  /** Nouveau délai (configuration changée) : l'échéance en cours le suit. */
  changerDelai(ms: number): void {
    if (ms === this._delaiMs) return;
    this._delaiMs = ms;
    if (this._derniere === null) return;
    this._annuler();
    const reste = this._derniere + ms - this.maintenant();
    if (reste > 0) this._armer(reste);
    else this._expirer();
  }

  private _armer(ms: number): void {
    this._minuterie = this.horloge.setTimeout(() => this._echeance(), ms);
  }

  private _echeance(): void {
    this._minuterie = null;
    if (this._derniere === null) return;
    const reste = this._derniere + this._delaiMs - this.maintenant();
    if (reste > 0) this._armer(reste);
    else this._expirer();
  }

  private _expirer(): void {
    this._annuler();
    this._derniere = null;
    this.surExpiration();
  }

  private _annuler(): void {
    if (this._minuterie !== null) {
      this.horloge.clearTimeout(this._minuterie);
      this._minuterie = null;
    }
  }
}
