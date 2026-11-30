/**
 * Visibilité de la carte murale (lot P3-c, analyse 3.11).
 *
 * La carte est visible si la page l'est (`document.visibilityState`, écran
 * allumé, application au premier plan) et si elle est à l'écran
 * (`IntersectionObserver` sur l'hôte, seuil 0). Sans `IntersectionObserver`
 * (jsdom, très vieux navigateur), seule la page compte.
 *
 * `surChangement(visible)` n'est appelé qu'à un changement, et une première
 * fois au démarrage si la carte démarre cachée.
 */

/** Ce que la visibilité lit du navigateur (injectable pour les tests). */
export interface EnvironnementVisibilite {
  document: Pick<Document, "visibilityState" | "addEventListener" | "removeEventListener">;
  IntersectionObserver?: typeof IntersectionObserver;
}

/** Le navigateur, lu au démarrage (vi.stubGlobal fonctionne dans les tests). */
export function environnementReel(): EnvironnementVisibilite {
  const io = (globalThis as { IntersectionObserver?: typeof IntersectionObserver }).IntersectionObserver;
  return { document, ...(typeof io === "function" ? { IntersectionObserver: io } : {}) };
}

export class Visibilite {
  private _pageVisible = true;
  private _aLEcran = true;
  private _visible = true;
  private _observateur: IntersectionObserver | null = null;
  private _env: EnvironnementVisibilite | null = null;
  private _demarree = false;

  constructor(
    private readonly hote: Element,
    private readonly surChangement: (visible: boolean) => void,
    private readonly environnement: () => EnvironnementVisibilite = environnementReel,
  ) {}

  get visible(): boolean {
    return this._visible;
  }

  demarrer(): void {
    if (this._demarree) return;
    this._demarree = true;
    const env = this.environnement();
    this._env = env;
    this._pageVisible = env.document.visibilityState !== "hidden";
    this._aLEcran = true;
    env.document.addEventListener("visibilitychange", this._surPage);
    if (env.IntersectionObserver) {
      this._observateur = new env.IntersectionObserver(this._surIntersection, { threshold: 0 });
      this._observateur.observe(this.hote);
    }
    this._visible = true;
    this._calculer();
  }

  arreter(): void {
    if (!this._demarree) return;
    this._demarree = false;
    this._env?.document.removeEventListener("visibilitychange", this._surPage);
    this._env = null;
    this._observateur?.disconnect();
    this._observateur = null;
    this._pageVisible = true;
    this._aLEcran = true;
    this._visible = true;
  }

  private readonly _surPage = (): void => {
    this._pageVisible = this._env?.document.visibilityState !== "hidden";
    this._calculer();
  };

  private readonly _surIntersection = (entrees: IntersectionObserverEntry[]): void => {
    // La dernière entrée donne l'état courant de l'hôte.
    const derniere = entrees[entrees.length - 1];
    if (!derniere) return;
    this._aLEcran = derniere.isIntersecting;
    this._calculer();
  };

  private _calculer(): void {
    const visible = this._pageVisible && this._aLEcran;
    if (visible === this._visible) return;
    this._visible = visible;
    this.surChangement(visible);
  }
}
