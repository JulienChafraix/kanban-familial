// CA12 : zone et index de dépôt à partir des rectangles.
import { describe, expect, it } from "vitest";
import type { ZoneDepot } from "../src/glisser/cible.ts";
import { indexDansZone, trouverCible } from "../src/glisser/cible.ts";

const rect = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom });

function zone(id: string, x: number, options: Partial<ZoneDepot> = {}): ZoneDepot {
  return {
    id,
    statut: "a_faire",
    couloir: "",
    autorisee: true,
    rect: rect(x, 0, x + 100, 500),
    cartes: [
      { id: "c1", rect: rect(x, 40, x + 100, 100) }, // milieu 70
      { id: "c2", rect: rect(x, 110, x + 100, 170) }, // milieu 140
    ],
    ...options,
  };
}

describe("cible du dépôt", () => {
  it("index selon le milieu des cartes", () => {
    const z = zone("a", 0);
    expect(indexDansZone(z, 10)).toBe(0);
    expect(indexDansZone(z, 69)).toBe(0);
    expect(indexDansZone(z, 71)).toBe(1);
    expect(indexDansZone(z, 150)).toBe(2);
    expect(trouverCible([z], 50, 120, "")?.index).toBe(1);
  });

  it("aucune zone sous le pointeur : null", () => {
    expect(trouverCible([zone("a", 0)], 500, 10, "")).toBeNull();
  });

  it("zone interdite (droits, limite) : null", () => {
    expect(trouverCible([zone("a", 0, { autorisee: false })], 50, 10, "")).toBeNull();
  });

  it("zone d'un autre couloir : null (CL9)", () => {
    const zones = [zone("a", 0, { couloir: "membre:x" }), zone("b", 200, { couloir: "membre:y" })];
    expect(trouverCible(zones, 50, 10, "membre:x")?.zone.id).toBe("a");
    expect(trouverCible(zones, 250, 10, "membre:x")).toBeNull();
  });

  it("onglet du téléphone : en fin de colonne, devant la liste", () => {
    const liste = zone("liste", 0);
    const onglet = zone("onglet", 0, { onglet: true, statut: "fait", rect: rect(0, 0, 100, 30), cartes: [] });
    const c = trouverCible([liste, onglet], 50, 10, "");
    expect(c?.zone.id).toBe("onglet");
    expect(c?.index).toBe(0);
  });
});
