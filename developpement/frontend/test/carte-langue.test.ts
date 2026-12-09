// Lot P3-f, CA8 (analyse 3.2 et 3.6) : la carte murale et son éditeur suivent
// la langue résolue, mode enfants compris, et basculent en direct.
import { afterEach, describe, expect, it } from "vitest";
import "../src/kanban-familial-panel.ts";
import { ELEMENT_EDITEUR } from "../src/carte/chargeur.ts";
import type { KfEditeurCarte } from "../src/carte/kf-editeur-carte.ts";
import { definirLangue, ecouterLangue, langueCourante } from "../src/i18n/langue.ts";
import { ENFANT_1, instantane, MOI_ECRAN, REGLAGES, ticket } from "./outils/donnees.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { monterCarte } from "./outils/monter-carte.ts";
import { nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

const TACHES = [
  ticket({ id: "c1", statut: "a_faire", assignes: [ENFANT_1] }),
  ticket({ id: "c2", statut: "en_cours", assignes: [ENFANT_1] }),
];

describe("carte murale en anglais (CA8)", () => {
  it("tablette : « Who are you? », puis les colonnes des enfants", async () => {
    const { carte, racine } = await monterCarte({
      langue: "en",
      moi: MOI_ECRAN,
      tickets: TACHES,
      config: { disposition_enfants: "couloirs" },
    });
    expect(carte.lang).toBe("en");
    expect(texte(racine.querySelector("kf-qui-es-tu h1, kf-qui-es-tu h2"))).toBe("Who are you?");
    (racine.querySelector(`kf-qui-es-tu [data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliser(carte);
    const enfants = racine.querySelector("kf-vue-enfants") as HTMLElement;
    const entetes = tous(enfants, ".colonne-enfant").map((h) => `${texte(h)} ${h.querySelector("[title]")?.getAttribute("title") ?? ""}`);
    for (const libelle of ["My ideas", "To do", "Doing it", "Paused", "All done!"]) {
      expect(entetes.join(" | ")).toContain(libelle);
    }
  });

  it("un changement reglages fait basculer la carte en direct", async () => {
    const { carte, racine, connexion } = await monterCarte({ langue: "en", moi: MOI_ECRAN, tickets: TACHES });
    connexion.emettreChangements([
      { collection: "reglages", action: "modifie", id: null, objet: { ...REGLAGES, langue: "fr" } },
    ]);
    await stabiliser(carte);
    expect(carte.lang).toBe("fr");
    expect(texte(racine.querySelector("kf-qui-es-tu h1, kf-qui-es-tu h2"))).toBe("Qui es-tu ?");
  });

  it("langue déjà fixée par un autre écran : pas de bascule vers le profil avant l'instantané", async () => {
    // Le panneau ou une autre carte a fixé « fr » d'après le réglage (forcé) de la famille.
    definirLangue("fr", true);
    const vues: string[] = [];
    const arreter = ecouterLangue(() => vues.push(langueCourante()));
    try {
      const { carte, connexion } = await monterCarte({ langue: "en" });
      expect(vues).toEqual([]);
      expect(carte.lang).toBe("fr");
      // Un nouvel objet hass (profil anglais) ne la fait pas basculer non plus.
      carte.hass = { connection: connexion, language: "en" };
      await stabiliser(carte);
      expect(vues).toEqual([]);
      // L'instantané arrive avec le réglage « auto » : le profil s'applique.
      connexion.emettreInstantane(instantane({ moi: MOI_ECRAN, reglages: { langue: "auto" } }));
      await stabiliser(carte);
      expect(carte.lang).toBe("en");
      expect(vues).toEqual(["en"]);
    } finally {
      arreter();
    }
  });
});

async function monterEditeur(hass: { language?: string }, reglage?: string) {
  const connexion = new FausseConnexion();
  connexion.reponses["kanban_familial/tableau"] = () =>
    instantane({ reglages: reglage === undefined ? {} : { langue: reglage } });
  connexion.reponses["frontend/get_user_data"] = () => ({ value: null });
  const editeur = document.createElement(ELEMENT_EDITEUR) as KfEditeurCarte;
  editeur.setConfig({ type: "custom:kanban-familial-card" });
  editeur.hass = { connection: connexion, ...hass };
  document.body.appendChild(editeur);
  await stabiliser(editeur);
  const racine = editeur.shadowRoot as ShadowRoot;
  const legendes = () => tous(racine, "legend").map(texte);
  return { editeur, connexion, racine, legendes };
}

describe("éditeur de la carte (CA8)", () => {
  it("profil anglais, réglage auto : en anglais", async () => {
    const { editeur, legendes } = await monterEditeur({ language: "en" }, "auto");
    expect(editeur.lang).toBe("en");
    expect(legendes()).toContain("Display");
    expect(legendes()).toContain("Kids mode");
  });

  it("le réglage du Kanban l'emporte sur le profil", async () => {
    const { editeur, legendes } = await monterEditeur({ language: "en" }, "fr");
    expect(editeur.lang).toBe("fr");
    expect(legendes()).toContain("Affichage");
  });

  it("un nouvel objet hass dans une autre langue fait basculer (auto)", async () => {
    const { editeur, connexion, legendes } = await monterEditeur({ language: "fr" }, "auto");
    expect(legendes()).toContain("Affichage");
    editeur.hass = { connection: connexion, language: "en" };
    await stabiliser(editeur);
    expect(legendes()).toContain("Display");
  });

  it("langue déjà fixée par une carte : pas de bascule vers le profil avant l'instantané", async () => {
    // Une carte de la page a fixé « fr » d'après le réglage (forcé) de la famille.
    definirLangue("fr", true);
    const vues: string[] = [];
    const arreter = ecouterLangue(() => vues.push(langueCourante()));
    try {
      const { editeur, legendes } = await monterEditeur({ language: "en" }, "fr");
      expect(vues).toEqual([]);
      expect(editeur.lang).toBe("fr");
      expect(legendes()).toContain("Affichage");
      // Un nouvel objet hass (profil anglais) ne la fait pas basculer non plus.
      editeur.hass = { connection: editeur.hass?.connection, language: "en" } as typeof editeur.hass;
      await stabiliser(editeur);
      expect(vues).toEqual([]);
    } finally {
      arreter();
    }
  });

  it("langue fixée par une carte, réglage « auto » : le profil s'applique à l'arrivée de l'instantané", async () => {
    definirLangue("fr", true);
    const { editeur, legendes } = await monterEditeur({ language: "en" }, "auto");
    expect(editeur.lang).toBe("en");
    expect(legendes()).toContain("Display");
  });

  it("plus de constante T au niveau du module", async () => {
    const source = (await import("../src/carte/kf-editeur-carte.ts?raw")).default;
    expect(source).not.toMatch(/^const T = textes/m);
  });
});
