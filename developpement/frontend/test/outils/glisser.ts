/** Outils pour simuler un glissement : rectangles et événements de pointeur. */

export function fixerRect(el: Element, left: number, top: number, largeur: number, hauteur: number): void {
  const r = {
    left,
    top,
    right: left + largeur,
    bottom: top + hauteur,
    width: largeur,
    height: hauteur,
    x: left,
    y: top,
    toJSON: () => ({}),
  };
  (el as HTMLElement).getBoundingClientRect = () => r as DOMRect;
}

/**
 * Place les colonnes du tableau côte à côte (200 px), et leurs cartes les unes
 * sous les autres (80 px). Renvoie le centre de chaque colonne.
 */
export function placerTableau(racine: ParentNode): Record<string, { x: number; y: number }> {
  const centres: Record<string, { x: number; y: number }> = {};
  const zones = [...racine.querySelectorAll<HTMLElement>("[data-zone]")];
  zones.forEach((zone, i) => {
    const x = i * 200;
    fixerRect(zone, x, 0, 180, 600);
    centres[zone.dataset.zone ?? ""] = { x: x + 90, y: 580 };
    [...zone.querySelectorAll("[data-carte]")].forEach((carte, j) => {
      fixerRect(carte, x, 50 + j * 80, 180, 60);
    });
  });
  return centres;
}

export function pointeur(
  type: string,
  x: number,
  y: number,
  options: { pointerType?: string; pointerId?: number; button?: number } = {},
): Event {
  const Constructeur = (globalThis as { PointerEvent?: typeof MouseEvent }).PointerEvent ?? MouseEvent;
  const e = new Constructeur(type, {
    bubbles: true,
    composed: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    button: options.button ?? 0,
  });
  if (!("pointerType" in e) || (e as PointerEvent).pointerType === "") {
    Object.defineProperty(e, "pointerType", { value: options.pointerType ?? "mouse" });
  }
  Object.defineProperty(e, "pointerId", { value: options.pointerId ?? 1 });
  if (options.pointerType) Object.defineProperty(e, "pointerType", { value: options.pointerType });
  return e;
}

/** Glissement complet à la souris d'un élément vers un point. */
export function glisserSouris(carte: HTMLElement, depart: { x: number; y: number }, arrivee: { x: number; y: number }): void {
  carte.dispatchEvent(pointeur("pointerdown", depart.x, depart.y));
  window.dispatchEvent(pointeur("pointermove", depart.x + 10, depart.y + 10));
  window.dispatchEvent(pointeur("pointermove", arrivee.x, arrivee.y));
  window.dispatchEvent(pointeur("pointerup", arrivee.x, arrivee.y));
}
