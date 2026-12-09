// CA2, CA21 : validation du picto, comme le serveur.
import { describe, expect, it } from "vitest";
import { libellePicto, PICTOS } from "../src/donnees/pictos.ts";
import { chercherIcones, iconesMdi } from "../src/donnees/icones-mdi.ts";
import { estPictoValide, typePicto } from "../src/etat/picto.ts";
// Cas communs avec le serveur (tests/test_models_p1d.py) : même verdict des deux côtés.
import CAS from "../../tests/cas_pictos.json";

describe("picto", () => {
  it("chaque émoji de la grille est valide, avec un libellé", () => {
    expect(PICTOS).toHaveLength(28);
    for (const p of PICTOS) {
      expect(estPictoValide(p.emoji), p.id).toBe(true);
      expect(libellePicto(p)).toBeTruthy();
    }
  });

  it("cas communs acceptés : ZWJ, drapeaux, keycap, teinte, étiquettes terminées, mdi:nom", () => {
    expect(CAS.acceptes.length).toBeGreaterThan(10);
    for (const [valeur, cas] of CAS.acceptes) expect(estPictoValide(valeur), cas).toBe(true);
  });

  it("cas communs refusés : texte, deux graphèmes, non pictographique, étiquettes sans fin…", () => {
    expect(CAS.refuses.length).toBeGreaterThan(20);
    for (const [valeur, cas] of CAS.refuses) expect(estPictoValide(valeur), cas).toBe(false);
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
    expect(iconesMdi().length).toBeGreaterThanOrEqual(150);
    for (const i of iconesMdi()) expect(estPictoValide(i.nom), i.nom).toBe(true);
    expect(chercherIcones("balai ménage").map((i) => i.nom)).toContain("mdi:broom");
    expect(chercherIcones("DENTS").map((i) => i.nom)).toContain("mdi:toothbrush");
    expect(chercherIcones("menage").map((i) => i.nom)).toContain("mdi:broom");
    expect(chercherIcones("zzz")).toEqual([]);
  });
});
