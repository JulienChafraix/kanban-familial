// Lot P3-c, CA6 : de la configuration de la carte à la vue affichée (pur).
import { describe, expect, it } from "vitest";
import type { Moi } from "../src/api/types.ts";
import { validerConfig } from "../src/carte/config.ts";
import { projetsDeLaCarte, referencesIntrouvables, vueDeLaCarte } from "../src/carte/vue-carte.ts";
import { depuisInstantane } from "../src/etat/tableau.ts";
import {
  ENFANT_1,
  ENFANT_2,
  groupes,
  instantane,
  membres,
  MOI_ADMIN,
  MOI_ECRAN,
  MOI_ENFANT,
  MOI_LECTEUR,
  MOI_PARENT,
  PARENT_A,
  projets,
} from "./outils/donnees.ts";

const PROFILS: [string, Moi][] = [
  ["parent lié", MOI_PARENT],
  ["admin non lié", MOI_ADMIN],
  ["enfant lié", MOI_ENFANT],
  ["écran partagé", MOI_ECRAN],
  ["lecteur", MOI_LECTEUR],
];

function etat(moi: Moi = MOI_PARENT) {
  const liste = membres();
  liste.find((m) => m.id === ENFANT_2)!.archive = true;
  const g = groupes(membres());
  g.push({ id: "ancien", nom: "Ancien", regle_auto: null, membres: [PARENT_A], archive: true });
  const p = projets();
  p.find((x) => x.id === "vacances")!.archive = true;
  return depuisInstantane(instantane({ moi, membres: liste, groupes: g, projets: p }));
}

const vue = (config: Record<string, unknown>, moi: Moi = MOI_PARENT) =>
  vueDeLaCarte(validerConfig(config), moi, etat(moi));

describe("vueDeLaCarte : vue depart (comme le panneau)", () => {
  it.each(PROFILS)("%s", (_nom, moi) => {
    const v = vue({}, moi);
    if (moi.profil === "ecran") expect(v).toMatchObject({ type: "personne", groupe: "enfants", projets: null });
    else if (moi.membre_id) expect(v).toMatchObject({ type: "personne", membres: [moi.membre_id], groupe: null });
    else expect(v).toMatchObject({ type: "globale", projets: null });
  });

  it("les projets s'appliquent en plus", () => {
    expect(vue({ projets: ["maison", "quotidien"] }, MOI_ECRAN)).toMatchObject({
      type: "personne",
      groupe: "enfants",
      projets: ["maison", "quotidien"],
    });
  });
});

describe("vueDeLaCarte : vue globale", () => {
  it.each(PROFILS)("%s : la même pour tous, projets et regroupement", (_nom, moi) => {
    expect(vue({ vue: "globale", projets: ["maison"], regroupement: "projet" }, moi)).toEqual({
      type: "globale",
      projets: ["maison"],
      membres: null,
      groupe: null,
      regroupement: "projet",
      recherche: "",
    });
  });
});

describe("vueDeLaCarte : vue par projet", () => {
  it.each(PROFILS)("%s : le premier projet donné, sinon le premier actif", (_nom, moi) => {
    expect(vue({ vue: "projet", projets: ["ecole", "maison"] }, moi)).toMatchObject({ type: "projet", projets: ["ecole"] });
    expect(vue({ vue: "projet" }, moi)).toMatchObject({ type: "projet", projets: ["quotidien"] });
  });

  it("un projet archivé ou inconnu est sauté", () => {
    expect(vue({ vue: "projet", projets: ["vacances", "inconnu", "maison"] })).toMatchObject({ projets: ["maison"] });
    expect(vue({ vue: "projet", projets: ["vacances"] })).toMatchObject({ projets: ["quotidien"] });
  });
});

describe("vueDeLaCarte : vue par personne", () => {
  it.each(PROFILS)("%s : le groupe prime sur les membres", (_nom, moi) => {
    expect(vue({ vue: "personne", groupe: "parents", membres: [ENFANT_1] }, moi)).toMatchObject({
      type: "personne",
      groupe: "parents",
    });
    expect(vue({ vue: "personne", membres: [ENFANT_1, PARENT_A] }, moi)).toMatchObject({
      type: "personne",
      groupe: null,
      membres: [ENFANT_1, PARENT_A],
    });
  });

  it.each(PROFILS)("%s : sans groupe ni membre, Mes tâches d'un membre lié, sinon le groupe Enfants", (_nom, moi) => {
    const v = vue({ vue: "personne" }, moi);
    if (moi.profil !== "ecran" && moi.membre_id) expect(v).toMatchObject({ membres: [moi.membre_id], groupe: null });
    else expect(v).toMatchObject({ groupe: "enfants" });
  });

  it("identifiants inconnus ou archivés ignorés, puis repli", () => {
    expect(vue({ vue: "personne", groupe: "ancien", membres: [ENFANT_2, ENFANT_1] })).toMatchObject({
      groupe: null,
      membres: [ENFANT_1],
    });
    expect(vue({ vue: "personne", groupe: "inconnu", membres: [ENFANT_2] }, MOI_ECRAN)).toMatchObject({
      groupe: "enfants",
    });
  });

  it("les projets s'appliquent en plus ; plus aucun projet connu : tous", () => {
    expect(vue({ vue: "personne", groupe: "enfants", projets: ["ecole"] })).toMatchObject({ projets: ["ecole"] });
    expect(vue({ vue: "personne", groupe: "enfants", projets: ["vacances", "x"] })).toMatchObject({ projets: null });
  });
});

describe("la configuration ne choisit jamais l'enfant de la tablette", () => {
  it("membres: [enfant_1] filtre l'affichage, sans rien qui ressemble à au_nom_de", () => {
    const v = vue({ vue: "personne", membres: [ENFANT_1] }, MOI_ECRAN);
    expect(v.membres).toEqual([ENFANT_1]);
    expect(Object.keys(v).sort()).toEqual(["groupe", "membres", "projets", "recherche", "regroupement", "type"]);
  });
});

describe("références introuvables (bandeau des parents)", () => {
  it("projet, membre ou groupe inconnu ou archivé", () => {
    const e = etat();
    const r = (c: Record<string, unknown>) => referencesIntrouvables(validerConfig(c), e);
    expect(r({})).toBe(false);
    expect(r({ projets: ["maison"], membres: [ENFANT_1], groupe: "enfants" })).toBe(false);
    expect(r({ projets: ["vacances"] })).toBe(true);
    expect(r({ projets: ["inconnu"] })).toBe(true);
    expect(r({ membres: [ENFANT_2] })).toBe(true);
    expect(r({ groupe: "ancien" })).toBe(true);
  });

  it("projetsDeLaCarte : les seuls projets actifs, ou null", () => {
    const e = etat();
    expect(projetsDeLaCarte(validerConfig({}), e)).toBeNull();
    expect(projetsDeLaCarte(validerConfig({ projets: ["vacances", "maison"] }), e)).toEqual(["maison"]);
    expect(projetsDeLaCarte(validerConfig({ projets: ["vacances"] }), e)).toBeNull();
  });
});
