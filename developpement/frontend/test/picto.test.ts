// CA2, CA21 : validation du picto, comme le serveur.
import { describe, expect, it } from "vitest";
import { PICTOS } from "../src/donnees/pictos.ts";
import { chercherIcones, ICONES_MDI } from "../src/donnees/icones-mdi.ts";
import { estPictoValide, typePicto } from "../src/etat/picto.ts";

describe("picto", () => {
  it("chaque émoji de la grille est valide, avec un libellé", () => {
    expect(PICTOS).toHaveLength(28);
    for (const p of PICTOS) {
      expect(estPictoValide(p.emoji), p.libelle).toBe(true);
      expect(p.libelle).toBeTruthy();
    }
  });

  it("accepte ZWJ, drapeau, keycap, teinte de peau et mdi:nom", () => {
    for (const v of ["👨‍👩‍👧", "🇫🇷", "1️⃣", "👍🏽", "🛏️", "mdi:broom", "mdi:toothbrush-electric"]) {
      expect(estPictoValide(v), v).toBe(true);
    }
  });

  it("refuse vide, texte, deux émojis, espaces, ZWJ seul, mdi mal formé, HTML, trop long", () => {
    for (const v of ["", "balai", "🧸🧸", " 🧸", "🧸 ", "‍", "️", "mdi:", "mdi:Broom", "<b>🧸</b>", "👨" + "‍👩".repeat(20), "1"]) {
      expect(estPictoValide(v), JSON.stringify(v)).toBe(false);
    }
    expect(estPictoValide(null)).toBe(false);
    expect(estPictoValide(3)).toBe(false);
  });

  it("typePicto : emoji, mdi ou null", () => {
    expect(typePicto("🧸")).toBe("emoji");
    expect(typePicto("mdi:broom")).toBe("mdi");
    expect(typePicto("x")).toBeNull();
    expect(typePicto(null)).toBeNull();
  });

  it("icônes mdi : noms valides et recherche sur des mots-clés français", () => {
    expect(ICONES_MDI.length).toBeGreaterThanOrEqual(150);
    for (const i of ICONES_MDI) expect(estPictoValide(i.nom), i.nom).toBe(true);
    expect(chercherIcones("balai ménage").map((i) => i.nom)).toContain("mdi:broom");
    expect(chercherIcones("DENTS").map((i) => i.nom)).toContain("mdi:toothbrush");
    expect(chercherIcones("menage").map((i) => i.nom)).toContain("mdi:broom");
    expect(chercherIcones("zzz")).toEqual([]);
  });
});
