// CA25 : vue au démarrage selon le profil (table 5.5).
import { afterEach, describe, expect, it } from "vitest";
import { depuisInstantane } from "../src/etat/tableau.ts";
import { vueDeDepart, vueGroupe, vueMesTaches } from "../src/etat/vues.ts";
import {
  ENFANT_1,
  instantane,
  MOI_ADMIN,
  MOI_ECRAN,
  MOI_ENFANT,
  MOI_LECTEUR,
  MOI_PARENT,
  PARENT_A,
  ticket,
} from "./outils/donnees.ts";
import { monterPanneau, nettoyer, texte } from "./outils/monter.ts";

afterEach(nettoyer);

describe("vue de départ", () => {
  const etat = depuisInstantane(instantane());

  it.each([
    ["parent lié", MOI_PARENT, vueMesTaches(PARENT_A), null],
    ["enfant lié", MOI_ENFANT, vueMesTaches(ENFANT_1), null],
    ["écran partagé", MOI_ECRAN, vueGroupe("enfants"), null],
    ["parent sans membre", MOI_ADMIN, null, "sans_membre"],
    ["lecteur", MOI_LECTEUR, null, "lecture"],
  ] as const)("%s", (_nom, moi, vue, bandeau) => {
    const depart = vueDeDepart(moi, etat);
    if (vue) expect(depart.vue).toEqual(vue);
    else expect(depart.vue.type).toBe("globale");
    expect(depart.bandeau).toBe(bandeau);
  });

  it("groupe Enfants renommé : premier groupe à règle enfant", () => {
    const renomme = depuisInstantane(
      instantane({
        groupes: [
          { id: "parents", nom: "Parents", regle_auto: "parent", membres: [PARENT_A] },
          { id: "petits", nom: "Les petits", regle_auto: "enfant", membres: [ENFANT_1] },
        ],
      }),
    );
    expect(vueDeDepart(MOI_ECRAN, renomme).vue.groupe).toBe("petits");
  });

  it("parent : « Mes tâches » avec « À valider »", async () => {
    const idee = ticket({ statut: "idee", cree_par: ENFANT_1, titre: "Une idée" });
    const { racine } = await monterPanneau({ instantane: instantane({ tickets: [idee] }) });
    expect(texte(racine.querySelector(".titre-mes-taches h2"))).toBe("Mes tâches");
    expect(texte(racine.querySelector("kf-a-valider"))).toContain("Une idée");
    expect(texte(racine.querySelector("kf-a-valider"))).toContain("Idée d'Enfant 1");
  });

  it("parent sans idée : « Rien à valider. »", async () => {
    const { racine } = await monterPanneau({ instantane: instantane() });
    expect(texte(racine.querySelector("kf-a-valider"))).toContain("Rien à valider.");
  });

  it("enfant : « Mes tâches » sans « À valider »", async () => {
    const { racine } = await monterPanneau({ instantane: instantane({ moi: MOI_ENFANT }) });
    expect(texte(racine.querySelector(".titre-mes-taches h2"))).toBe("Mes tâches");
    expect(racine.querySelector("kf-a-valider")).toBeNull();
  });

  it("écran partagé : « Qui es-tu ? »", async () => {
    const { racine } = await monterPanneau({ instantane: instantane({ moi: MOI_ECRAN }) });
    expect(texte(racine.querySelector(".qui-es-tu h1"))).toBe("Qui es-tu ?");
  });

  it("lecteur : vue globale et bandeau", async () => {
    const { racine } = await monterPanneau({ instantane: instantane({ moi: MOI_LECTEUR }) });
    expect(racine.querySelector("kf-barre-filtres")).not.toBeNull();
    expect(texte(racine.querySelector(".bandeau"))).toContain("Lecture seule");
  });
});
