// Lot P3-c, CA4 et CA5 : schéma de configuration de la carte (fonctions pures).
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  avertirClesInconnues,
  choixModeEnfants,
  clesInconnues,
  CONFIG_PAR_DEFAUT,
  CONFIG_STUB,
  optionsGrille,
  tailleMasonry,
  validerConfig,
} from "../src/carte/config.ts";

afterEach(() => {
  delete (globalThis as unknown as Record<symbol, unknown>)[Symbol.for("kanban-familial.cles-averties")];
  vi.restoreAllMocks();
});

/** Message de l'erreur levée par validerConfig. */
function message(brute: unknown): string {
  try {
    validerConfig(brute);
  } catch (e) {
    return (e as Error).message;
  }
  throw new Error("aucune erreur levée");
}

describe("validerConfig : défauts (3.4.1)", () => {
  it("une configuration vide (le seul type) donne les défauts", () => {
    expect(validerConfig({ type: "custom:kanban-familial-card" })).toEqual({
      titre: "Kanban",
      vue: "depart",
      projets: null,
      membres: null,
      groupe: null,
      regroupement: "aucun",
      colonnes: ["idee", "a_faire", "en_cours", "en_attente", "fait"],
      mode_enfants: "auto",
      // Repli Q1 (à confirmer) : un enfant à la fois.
      disposition_enfants: "un_enfant",
      taille: "confortable",
      retour_auto: 2,
      vue_enregistree: null,
    });
    expect(validerConfig({})).toEqual(CONFIG_PAR_DEFAUT);
  });

  it("chaque clé valide est reprise", () => {
    const c = validerConfig({
      titre: "",
      vue: "personne",
      projets: ["maison", "quotidien"],
      membres: ["enfant_1"],
      groupe: "enfants",
      regroupement: "projet",
      colonnes: ["fait", "a_faire"],
      mode_enfants: "non",
      disposition_enfants: "couloirs",
      taille: "compacte",
      retour_auto: 30,
      vue_enregistree: "Maison",
    });
    expect(c).toEqual({
      titre: "",
      vue: "personne",
      projets: ["maison", "quotidien"],
      membres: ["enfant_1"],
      groupe: "enfants",
      regroupement: "projet",
      colonnes: ["a_faire", "fait"],
      mode_enfants: "non",
      disposition_enfants: "couloirs",
      taille: "compacte",
      retour_auto: 30,
      vue_enregistree: "Maison",
    });
  });

  it("toutes les valeurs permises de chaque choix", () => {
    for (const vue of ["depart", "globale", "projet", "personne"]) expect(validerConfig({ vue }).vue).toBe(vue);
    for (const r of ["aucun", "projet", "personne"]) expect(validerConfig({ regroupement: r }).regroupement).toBe(r);
    for (const m of ["auto", "oui", "non"]) expect(validerConfig({ mode_enfants: m }).mode_enfants).toBe(m);
    for (const d of ["un_enfant", "couloirs"]) {
      expect(validerConfig({ disposition_enfants: d }).disposition_enfants).toBe(d);
    }
    for (const t of ["confortable", "compacte"]) expect(validerConfig({ taille: t }).taille).toBe(t);
    expect(validerConfig({ retour_auto: 1 }).retour_auto).toBe(1);
    expect(validerConfig({ titre: "x".repeat(60) }).titre).toHaveLength(60);
  });

  it("colonnes : toujours dans l'ordre du Kanban, quel que soit l'ordre écrit", () => {
    expect(validerConfig({ colonnes: ["fait", "en_cours", "idee"] }).colonnes).toEqual(["idee", "en_cours", "fait"]);
    expect(validerConfig({ colonnes: ["en_attente"] }).colonnes).toEqual(["en_attente"]);
  });

  it("projets et membres : doublons retirés, ordre gardé ; null vaut absent", () => {
    expect(validerConfig({ projets: ["b", "a", "b"] }).projets).toEqual(["b", "a"]);
    expect(validerConfig({ projets: null, membres: null, groupe: null, vue_enregistree: null })).toEqual(
      CONFIG_PAR_DEFAUT,
    );
  });

  it("la configuration brute n'est pas modifiée", () => {
    const brute = { colonnes: ["fait", "idee"], projets: ["a", "a"] };
    validerConfig(brute);
    expect(brute).toEqual({ colonnes: ["fait", "idee"], projets: ["a", "a"] });
  });
});

describe("validerConfig : erreurs en français, qui nomment la clé (CA5)", () => {
  it.each([
    [null, "Kanban familial : la configuration de la carte doit être un objet."],
    [[], "Kanban familial : la configuration de la carte doit être un objet."],
    [{ vue: "tout" }, "Kanban familial : « vue » doit valoir depart, globale, projet ou personne."],
    [{ regroupement: "groupe" }, "Kanban familial : « regroupement » doit valoir aucun, projet ou personne."],
    [{ mode_enfants: true }, "Kanban familial : « mode_enfants » doit valoir auto, oui ou non."],
    [
      { disposition_enfants: "grille" },
      "Kanban familial : « disposition_enfants » doit valoir un_enfant ou couloirs.",
    ],
    [{ taille: "grande" }, "Kanban familial : « taille » doit valoir confortable ou compacte."],
    [{ titre: 12 }, "Kanban familial : « titre » est un texte de 60 caractères au plus."],
    [{ titre: "x".repeat(61) }, "Kanban familial : « titre » est un texte de 60 caractères au plus."],
    [{ retour_auto: 0 }, "Kanban familial : « retour_auto » est un nombre entier de minutes, de 1 à 30."],
    [{ retour_auto: 31 }, "Kanban familial : « retour_auto » est un nombre entier de minutes, de 1 à 30."],
    [{ retour_auto: 2.5 }, "Kanban familial : « retour_auto » est un nombre entier de minutes, de 1 à 30."],
    [
      { projets: ["Maison"] },
      "Kanban familial : « projets » : identifiant invalide « Maison » (lettres minuscules, chiffres, _ et -).",
    ],
    [{ projets: [] }, "Kanban familial : « projets » est une liste de 1 à 50 identifiants."],
    [{ projets: "maison" }, "Kanban familial : « projets » est une liste de 1 à 50 identifiants."],
    [
      { projets: Array.from({ length: 51 }, (_, i) => `p${i}`) },
      "Kanban familial : « projets » est une liste de 1 à 50 identifiants.",
    ],
    [
      { membres: [3] },
      "Kanban familial : « membres » : identifiant invalide « 3 » (lettres minuscules, chiffres, _ et -).",
    ],
    [
      { groupe: "Les enfants" },
      "Kanban familial : « groupe » : identifiant invalide « Les enfants » (lettres minuscules, chiffres, _ et -).",
    ],
    [{ vue_enregistree: "" }, "Kanban familial : « vue_enregistree » est un texte de 1 à 40 caractères."],
    [
      { vue_enregistree: "x".repeat(41) },
      "Kanban familial : « vue_enregistree » est un texte de 1 à 40 caractères.",
    ],
  ])("%j", (brute, attendu) => {
    expect(message(brute)).toBe(attendu);
  });

  it.each([[[]], [["a_faire", "a_faire"]], [["a_faire", "termine"]], ["fait"], [[1]]])(
    "colonnes %j : refusé",
    (colonnes) => {
      expect(message({ colonnes })).toBe(
        "Kanban familial : « colonnes » doit lister au moins une colonne parmi idee, a_faire, en_cours, en_attente, fait, sans doublon.",
      );
    },
  );

  it("aucune conversion de type", () => {
    expect(message({ retour_auto: "2" })).toContain("« retour_auto »");
    expect(message({ taille: ["compacte"] })).toContain("« taille »");
    expect(message({ vue: null })).toContain("« vue »");
    expect(message({ colonnes: "a_faire,fait" })).toContain("« colonnes »");
  });

  it("toute erreur est une Error", () => {
    expect(() => validerConfig({ vue: 1 })).toThrow(Error);
  });
});

describe("clés de HA et clés inconnues (CA5)", () => {
  it("les clés gérées par HA sont acceptées sans contrôle", () => {
    const brute = {
      type: "custom:kanban-familial-card",
      grid_options: { columns: 9, rows: "auto" },
      layout_options: { grid_columns: 4 },
      view_layout: { position: "main" },
      visibility: [{ condition: "screen" }],
    };
    expect(validerConfig(brute)).toEqual(CONFIG_PAR_DEFAUT);
    expect(clesInconnues(brute)).toEqual([]);
  });

  it("une clé inconnue est ignorée, avec un seul avertissement dans la console", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const brute = { colones: ["fait"], titre: "Maison", autre: 1 };
    expect(validerConfig(brute).colonnes).toEqual(CONFIG_PAR_DEFAUT.colonnes);
    expect(clesInconnues(brute)).toEqual(["colones", "autre"]);
    expect(avertirClesInconnues(brute)).toEqual(["colones", "autre"]);
    expect(avertirClesInconnues(brute)).toEqual([]);
    expect(avertirClesInconnues({ colones: [] })).toEqual([]);
    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn.mock.calls[0][0]).toBe("Kanban familial : clé inconnue ignorée : colones");
  });

  it("une valeur qui n'est pas un objet n'a pas de clé inconnue", () => {
    expect(clesInconnues(null)).toEqual([]);
    expect(clesInconnues("x")).toEqual([]);
  });
});

describe("tailles et configuration par défaut (CA4)", () => {
  it("getStubConfig : la configuration de 3.5", () => {
    expect({ ...CONFIG_STUB }).toEqual({
      titre: "Kanban",
      vue: "depart",
      mode_enfants: "auto",
      taille: "confortable",
      retour_auto: 2,
    });
    expect(() => validerConfig(CONFIG_STUB)).not.toThrow();
  });

  it("hauteur masonry : 12 en confortable, 8 en compacte", () => {
    expect(tailleMasonry(validerConfig({}))).toBe(12);
    expect(tailleMasonry(validerConfig({ taille: "compacte" }))).toBe(8);
  });

  it("grille sections : 10 rangées en confortable, 8 en compacte, jamais auto", () => {
    expect(optionsGrille(validerConfig({}))).toEqual({ columns: 12, rows: 10, min_columns: 6, min_rows: 5 });
    expect(optionsGrille(validerConfig({ taille: "compacte" }))).toEqual({
      columns: 12,
      rows: 8,
      min_columns: 6,
      min_rows: 5,
    });
  });

  it("mode_enfants se traduit en choix du socle", () => {
    expect(choixModeEnfants({ mode_enfants: "auto" })).toBe("auto");
    expect(choixModeEnfants({ mode_enfants: "oui" })).toBe("allume");
    expect(choixModeEnfants({ mode_enfants: "non" })).toBe("eteint");
  });
});

// Lot P3-f, CA9 : mêmes refus, en anglais quand la page est en anglais.
describe("validerConfig : erreurs en anglais (CA9)", () => {
  it.each([
    [null, "Family Kanban: the card configuration must be an object."],
    [{ vue: "tout" }, "Family Kanban: “vue” must be depart, globale, projet or personne."],
    [{ titre: 12 }, "Family Kanban: “titre” is a text of at most 60 characters."],
    [{ retour_auto: 0 }, "Family Kanban: “retour_auto” is a whole number of minutes, from 1 to 30."],
    [
      { projets: ["Maison"] },
      "Family Kanban: “projets”: invalid identifier “Maison” (lowercase letters, digits, _ and -).",
    ],
    [{ projets: [] }, "Family Kanban: “projets” is a list of 1 to 50 identifiers."],
    [{ vue_enregistree: "" }, "Family Kanban: “vue_enregistree” is a text of 1 to 40 characters."],
    [
      { colonnes: [] },
      "Family Kanban: “colonnes” must list at least one column among idee, a_faire, en_cours, en_attente, fait, with no duplicates.",
    ],
  ])("%j", (brute, attendu) => {
    document.documentElement.lang = "en";
    expect(message(brute)).toBe(attendu);
  });
});
