/**
 * P3-c : faux IntersectionObserver et ResizeObserver comptés, et visibilité
 * de la page pilotable (document.visibilityState), pour les tests de la carte.
 */
import { vi } from "vitest";

export class FauxIntersectionObserver {
  static instances: FauxIntersectionObserver[] = [];
  static observes = 0;
  static deconnexions = 0;
  cibles: Element[] = [];
  constructor(
    public rappel: (entrees: IntersectionObserverEntry[]) => void,
    public options?: IntersectionObserverInit,
  ) {
    FauxIntersectionObserver.instances.push(this);
  }
  observe(cible: Element): void {
    FauxIntersectionObserver.observes += 1;
    this.cibles.push(cible);
  }
  unobserve(): void {}
  disconnect(): void {
    FauxIntersectionObserver.deconnexions += 1;
    this.cibles = [];
  }
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
  /** Annonce que la cible entre à l'écran (vrai) ou en sort (faux). */
  annoncer(visible: boolean): void {
    this.rappel(this.cibles.map((target) => ({ target, isIntersecting: visible }) as IntersectionObserverEntry));
  }
  static reinitialiser(): void {
    FauxIntersectionObserver.instances = [];
    FauxIntersectionObserver.observes = 0;
    FauxIntersectionObserver.deconnexions = 0;
  }
}

export class FauxResizeObserver {
  static observes = 0;
  static deconnexions = 0;
  constructor(public rappel: ResizeObserverCallback) {}
  observe(): void {
    FauxResizeObserver.observes += 1;
  }
  unobserve(): void {}
  disconnect(): void {
    FauxResizeObserver.deconnexions += 1;
  }
  static reinitialiser(): void {
    FauxResizeObserver.observes = 0;
    FauxResizeObserver.deconnexions = 0;
  }
}

/** Installe les faux observateurs (vi.unstubAllGlobals pour les retirer). */
export function installerObservateurs(): void {
  FauxIntersectionObserver.reinitialiser();
  FauxResizeObserver.reinitialiser();
  vi.stubGlobal("IntersectionObserver", FauxIntersectionObserver);
  vi.stubGlobal("ResizeObserver", FauxResizeObserver);
}

let etatPage: DocumentVisibilityState = "visible";

/** Page visible ou cachée, et l'événement visibilitychange. */
export function pageVisible(visible: boolean, annoncer = true): void {
  etatPage = visible ? "visible" : "hidden";
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => etatPage });
  if (annoncer) document.dispatchEvent(new Event("visibilitychange"));
}

/** Rend à document.visibilityState sa définition d'origine. */
export function restaurerPage(): void {
  delete (document as unknown as { visibilityState?: string }).visibilityState;
  etatPage = "visible";
}
