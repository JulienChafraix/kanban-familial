/**
 * Zone et index de dépôt à partir des rectangles relevés au début du
 * glissement (analyse, 4.7). Pur : aucun elementFromPoint, aucun DOM.
 */
import type { Statut } from "../api/types.ts";

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface ZoneDepot {
  id: string;
  statut: Statut;
  /** Couloir de la zone ("" sans couloirs). */
  couloir: string;
  /** Onglet de colonne du téléphone : dépôt en fin de colonne. */
  onglet?: boolean;
  /** Droits et limite (calculés au début du glissement). */
  autorisee: boolean;
  rect: Rect;
  /** Cartes visibles de la zone, sans la carte glissée, dans l'ordre. */
  cartes: { id: string; rect: Rect }[];
}

export interface Cible {
  zone: ZoneDepot;
  index: number;
}

const dedans = (r: Rect, x: number, y: number) =>
  x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;

/** Index de dépôt : avant la première carte dont le milieu est sous le pointeur. */
export function indexDansZone(zone: ZoneDepot, y: number): number {
  if (zone.onglet) return zone.cartes.length;
  const i = zone.cartes.findIndex((c) => y < (c.rect.top + c.rect.bottom) / 2);
  return i === -1 ? zone.cartes.length : i;
}

/**
 * Cible sous le pointeur, ou null si aucune zone, une zone interdite (droits,
 * limite) ou une zone d'un autre couloir que celui d'origine (CL9).
 */
export function trouverCible(
  zones: readonly ZoneDepot[],
  x: number,
  y: number,
  couloirOrigine: string,
): Cible | null {
  // Les onglets passent devant : ils sont au-dessus de la liste.
  const triees = [...zones].sort((a, b) => Number(Boolean(b.onglet)) - Number(Boolean(a.onglet)));
  const zone = triees.find((z) => dedans(z.rect, x, y));
  if (!zone || !zone.autorisee) return null;
  if (!zone.onglet && zone.couloir !== couloirOrigine) return null;
  return { zone, index: indexDansZone(zone, y) };
}
