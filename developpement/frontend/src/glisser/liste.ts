/**
 * P3-e : glisser vertical d'une liste (Paramètres › Modèles de tâches).
 *
 * Le contrôleur du tableau (controleur.ts) gère des colonnes et des
 * couloirs ; une liste ne demande que l'indice d'arrivée. La poignée capture
 * le pointeur ; l'emplacement est calculé à partir des milieux des lignes,
 * mesurés au début du geste. Lâcher rend (de, vers) ; Échap ou une perte de
 * capture annule.
 */

export interface GlisseListe {
  /** Indice de la ligne déplacée. */
  de: number;
  /** Indice d'arrivée dans la liste sans la ligne déplacée. */
  vers: number;
}

/** Indice d'arrivée d'après la position verticale et les milieux des autres lignes. */
export function indiceArrivee(y: number, milieux: readonly number[]): number {
  let indice = 0;
  for (const milieu of milieux) if (y > milieu) indice += 1;
  return indice;
}

export class GlisserListe {
  private _de = -1;
  private _milieux: number[] = [];
  private _vers = -1;
  private _pointeur: number | null = null;
  private _poignee: HTMLElement | null = null;

  constructor(
    private readonly _lignes: () => HTMLElement[],
    private readonly _surChange: (glisse: GlisseListe | null) => void,
    private readonly _surLacher: (de: number, vers: number) => void,
  ) {}

  /** pointerdown sur la poignée de la ligne ``indice``. */
  commencer(e: PointerEvent, indice: number): void {
    if (e.button !== 0 || this._pointeur !== null) return;
    const lignes = this._lignes();
    this._de = indice;
    this._vers = indice;
    this._milieux = lignes
      .filter((_, i) => i !== indice)
      .map((l) => {
        const r = l.getBoundingClientRect();
        return r.top + r.height / 2;
      });
    this._pointeur = e.pointerId;
    this._poignee = e.currentTarget as HTMLElement;
    try {
      this._poignee.setPointerCapture?.(e.pointerId);
    } catch {
      // jsdom, ou pointeur déjà relâché : le geste continue sans capture.
    }
    this._poignee.addEventListener("pointermove", this._bouger);
    this._poignee.addEventListener("pointerup", this._lacher);
    this._poignee.addEventListener("pointercancel", this._annuler);
    this._poignee.addEventListener("keydown", this._echap);
    e.preventDefault();
    this._surChange({ de: this._de, vers: this._vers });
  }

  private readonly _bouger = (e: PointerEvent): void => {
    if (e.pointerId !== this._pointeur) return;
    const vers = indiceArrivee(e.clientY, this._milieux);
    if (vers === this._vers) return;
    this._vers = vers;
    this._surChange({ de: this._de, vers });
  };

  private readonly _lacher = (e: PointerEvent): void => {
    if (e.pointerId !== this._pointeur) return;
    const { _de: de, _vers: vers } = this;
    this._finir();
    if (de !== vers) this._surLacher(de, vers);
  };

  private readonly _annuler = (): void => {
    this._finir();
  };

  private readonly _echap = (e: KeyboardEvent): void => {
    if (e.key === "Escape") this._finir();
  };

  private _finir(): void {
    const poignee = this._poignee;
    if (poignee) {
      poignee.removeEventListener("pointermove", this._bouger);
      poignee.removeEventListener("pointerup", this._lacher);
      poignee.removeEventListener("pointercancel", this._annuler);
      poignee.removeEventListener("keydown", this._echap);
    }
    this._poignee = null;
    this._pointeur = null;
    this._de = -1;
    this._vers = -1;
    this._surChange(null);
  }
}
