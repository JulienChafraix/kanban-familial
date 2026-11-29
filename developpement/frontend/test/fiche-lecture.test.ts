// CA23 : lecture pour les non-parents (aperçu enrichi).
import { afterEach, describe, expect, it } from "vitest";
import type { Moi } from "../src/api/types.ts";
import { ENFANT_1, instantane, MOI_ECRAN, MOI_ENFANT, MOI_LECTEUR, PARENT_A, ticket } from "./outils/donnees.ts";
import { tableauGlobal } from "./outils/fiche.ts";
import { carte, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

const t = ticket({
  id: "t",
  titre: "Ranger la chambre",
  assignes: [ENFANT_1],
  picto: "🧸",
  nature: "coup_de_main",
  description: "- [ ] le lit\n- [x] les jouets",
  cree_par: PARENT_A,
});

async function ouvrir(moi: Moi, enfant?: string) {
  const monte = await tableauGlobal(instantane({ moi, tickets: [t] }));
  if (enfant) {
    monte.panneau["_choisirEnfant"](enfant);
    monte.panneau["_vue"] = (await import("../src/etat/vues.ts")).vueGlobale();
    await stabiliser(monte.panneau);
  }
  (carte(monte.racine, "t") as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  await stabiliser(monte.panneau);
  return monte;
}

describe("lecture pour les non-parents", () => {
  for (const [nom, moi, enfant] of [
    ["enfant lié", MOI_ENFANT, undefined],
    ["tablette avec un enfant choisi", MOI_ECRAN, ENFANT_1],
  ] as const) {
    it(`${nom} : l'aperçu, sans champ ; picto, nature « choisie par un parent », markdown ; actions permises`, async () => {
      const { racine } = await ouvrir(moi, enfant);
      expect(racine.querySelector("kf-fiche")).toBeNull();
      const a = racine.querySelector("kf-apercu") as HTMLElement;
      expect(a.querySelectorAll("input, textarea, select")).toHaveLength(0);
      expect(texte(a.querySelector("h2"))).toBe("🧸Ranger la chambre");
      expect(texte(a.querySelector(".nature-apercu"))).toBe("Coup de main ★ · choisie par un parent");
      expect(tous(a, ".md-case").map((c) => c.getAttribute("aria-label"))).toEqual(["à faire", "fait"]);
      expect(tous(a, ".deplacer-vers button").map(texte)).toEqual(["En cours", "En attente", "Fait"]);
      for (const interdit of ["Valider", "Écarter", "Supprimer", "Archiver", "Enregistrer"]) {
        expect(tous(a, "button").map(texte)).not.toContain(interdit);
      }
    });
  }

  it("lecteur : l'aperçu sans aucune action", async () => {
    const { racine } = await ouvrir(MOI_LECTEUR);
    const a = racine.querySelector("kf-apercu") as HTMLElement;
    expect(tous(a, "button").map(texte)).toEqual(["Fermer"]);
    expect(texte(a.querySelector(".nature-apercu"))).toContain("choisie par un parent");
  });

  it("aperçu en plein écran sur téléphone", async () => {
    const monte = await tableauGlobal(instantane({ moi: MOI_LECTEUR, tickets: [t] }), true);
    monte.panneau["_apercu"] = "t";
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector("kf-apercu dialog")?.classList.contains("plein-ecran")).toBe(true);
  });
});
