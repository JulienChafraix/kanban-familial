// CA12 : calcul de l'ordre au dépôt.
import { describe, expect, it } from "vitest";
import { calculerOrdre } from "../src/etat/ordre.ts";

describe("ordre", () => {
  it("au milieu, en tête, en fin", () => {
    expect(calculerOrdre([1, 2, 3], 1)).toBe(1.5);
    expect(calculerOrdre([1, 2, 3], 0)).toBe(0);
    expect(calculerOrdre([1, 2, 3], 3)).toBe(4);
  });

  it("zone vide : ordre omis (le serveur met en fin de colonne)", () => {
    expect(calculerOrdre([], 0)).toBeUndefined();
  });

  it("égalités et index hors bornes", () => {
    expect(calculerOrdre([2, 2], 1)).toBe(2);
    expect(calculerOrdre([5], 9)).toBe(6);
    expect(calculerOrdre([5], -3)).toBe(4);
  });
});
