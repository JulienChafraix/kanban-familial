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
import { monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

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
          { id: "parents", nom: "Parents", regle_auto: "parent", membres: [PARENT_A], archive: false },
          { id: "petits", nom: "Les petits", regle_auto: "enfant", membres: [ENFANT_1], archive: false },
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

describe("moi change en cours de route (relecture, tour 1)", () => {
  const relireMoi = async (monte: Awaited<ReturnType<typeof monterPanneau>>, moi: typeof MOI_PARENT) => {
    // Un membre change : le client relit moi par kanban_familial/tableau.
    monte.connexion.emettreChangements([
      { collection: "membre", action: "modifie", id: PARENT_A, objet: instantane().membres[0] },
    ]);
    await stabiliser(monte.panneau);
    const index = monte.connexion.enAttente.findIndex((x) => x.message.type === "kanban_familial/tableau");
    monte.connexion.resoudre(instantane({ moi }), index);
    await stabiliser(monte.panneau);
  };

  const options = (racine: ShadowRoot) =>
    tous<HTMLOptionElement>(racine, "select.liste-vues option").map((o) => o.value);
  const bandeaux = (racine: ShadowRoot) => tous(racine, ".bandeau").map(texte).join(" ");

  it("parent délié : bandeau « sans membre », « Mes tâches » retiré, vue gardée", async () => {
    const monte = await monterPanneau({ narrow: true, instantane: instantane() });
    monte.panneau["_choisirOnglet"]("globale");
    await stabiliser(monte.panneau);
    expect(options(monte.racine)).toContain("mes-taches");
    await relireMoi(monte, MOI_ADMIN);
    expect(bandeaux(monte.racine)).toContain("« Mes tâches » n'est pas disponible");
    expect(options(monte.racine)).not.toContain("mes-taches");
    expect(monte.panneau["_vue"]?.type).toBe("globale");
  });

  it("administrateur lié ensuite : « Mes tâches » proposé, bandeau retiré, vue gardée", async () => {
    const monte = await monterPanneau({ narrow: true, instantane: instantane({ moi: MOI_ADMIN }) });
    expect(bandeaux(monte.racine)).toContain("« Mes tâches » n'est pas disponible");
    expect(options(monte.racine)).not.toContain("mes-taches");
    await relireMoi(monte, MOI_PARENT);
    expect(options(monte.racine)).toContain("mes-taches");
    expect(bandeaux(monte.racine)).not.toContain("« Mes tâches » n'est pas disponible");
    expect(monte.panneau["_vue"]?.type).toBe("globale");
  });
});
