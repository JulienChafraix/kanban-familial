// Lot P3-d, CA28 : en mode enfants, le couloir de l'enfant choisi passe en
// premier (panneau et carte murale en disposition « couloirs »).
import { afterEach, describe, expect, it } from "vitest";
import type { Membre, Moi } from "../src/api/types.ts";
import { couloirsDansLOrdre } from "../src/etat/mode-enfants.ts";
import { vueGlobale } from "../src/etat/vues.ts";
import { ENFANT_1, ENFANT_2, instantane, membres, MOI_ECRAN, MOI_ENFANT, MOI_PARENT } from "./outils/donnees.ts";
import { bouton, monterPanneau, nettoyer, stabiliser, tous } from "./outils/monter.ts";
import { monterCarte } from "./outils/monter-carte.ts";

afterEach(nettoyer);

const ENFANT_3 = "enfant_3";

/** Trois enfants, pour voir que les autres couloirs gardent leur ordre. */
function avecTroisEnfants(): Membre[] {
  const liste = membres();
  const e2 = liste.find((m) => m.id === ENFANT_2) as Membre;
  return [...liste, { ...e2, id: ENFANT_3, prenom: "Enfant 3", couleur: "#9333ea" }];
}

const ordre = (racine: ParentNode) => tous(racine, ".couloir-enfant").map((c) => c.getAttribute("data-membre"));

async function panneau(moi: Moi) {
  return monterPanneau({
    instantane: instantane({ moi, membres: avecTroisEnfants() }),
    modeEnfants: "allume",
  });
}

function choisir(racine: ParentNode, id: string): void {
  (racine.querySelector(`kf-qui-es-tu [data-membre="${id}"]`) as HTMLButtonElement).click();
}

describe("ordre des couloirs (fonction pure)", () => {
  const enfants = [{ id: "a" }, { id: "b" }, { id: "c" }];

  it("l'enfant choisi d'abord, les autres dans leur ordre", () => {
    expect(couloirsDansLOrdre(enfants, "b").map((e) => e.id)).toEqual(["b", "a", "c"]);
    expect(couloirsDansLOrdre(enfants, "c").map((e) => e.id)).toEqual(["c", "a", "b"]);
    expect(couloirsDansLOrdre(enfants, "a").map((e) => e.id)).toEqual(["a", "b", "c"]);
  });

  it("sans enfant choisi, ou un enfant absent des couloirs : l'ordre ne change pas", () => {
    expect(couloirsDansLOrdre(enfants, null).map((e) => e.id)).toEqual(["a", "b", "c"]);
    expect(couloirsDansLOrdre(enfants, "z").map((e) => e.id)).toEqual(["a", "b", "c"]);
    // Une copie : la liste reçue n'est pas touchée.
    expect(couloirsDansLOrdre(enfants, null)).not.toBe(enfants);
    expect(couloirsDansLOrdre([], "a")).toEqual([]);
  });
});

describe("panneau en mode enfants (CA28)", () => {
  it("tablette : le couloir de l'enfant touché d'abord ; il suit le changement d'enfant et « Qui es-tu ? »", async () => {
    const { panneau: p, racine } = await panneau(MOI_ECRAN);
    choisir(racine, ENFANT_2);
    await stabiliser(p);
    expect(ordre(racine)).toEqual([ENFANT_2, ENFANT_1, ENFANT_3]);
    expect(racine.querySelector(".couloir-enfant.choisi")?.getAttribute("data-membre")).toBe(ENFANT_2);
    // Changement d'enfant par le sélecteur compact.
    (racine.querySelector(`.qui-compact [data-membre="${ENFANT_3}"]`) as HTMLButtonElement).click();
    await stabiliser(p);
    expect(ordre(racine)).toEqual([ENFANT_3, ENFANT_1, ENFANT_2]);
    // Retour à « Qui es-tu ? », puis un autre enfant.
    bouton(racine, "Ce n'est pas moi")?.click();
    await stabiliser(p);
    expect(racine.querySelector("kf-vue-enfants")).toBeNull();
    choisir(racine, ENFANT_1);
    await stabiliser(p);
    expect(ordre(racine)).toEqual([ENFANT_1, ENFANT_2, ENFANT_3]);
  });

  it("enfant lié, vue globale : son couloir d'abord", async () => {
    const { panneau: p, racine } = await panneau({ ...MOI_ENFANT, membre_id: ENFANT_3 });
    // Sa vue de départ (« Mes tâches ») ne montre que son couloir.
    expect(ordre(racine)).toEqual([ENFANT_3]);
    p["_vue"] = vueGlobale();
    await stabiliser(p);
    expect(ordre(racine)).toEqual([ENFANT_3, ENFANT_1, ENFANT_2]);
  });

  it("parent : l'ordre des enfants ne change pas", async () => {
    const { racine } = await panneau(MOI_PARENT);
    expect(ordre(racine)).toEqual([ENFANT_1, ENFANT_2, ENFANT_3]);
    expect(racine.querySelector(".couloir-enfant.choisi")).toBeNull();
  });
});

describe("carte murale en disposition « couloirs » (CA28)", () => {
  const config = { mode_enfants: "oui", disposition_enfants: "couloirs" };

  it("tablette : l'enfant choisi d'abord, puis l'ordre suit le changement d'enfant", async () => {
    const { carte, racine } = await monterCarte({
      config,
      instantane: instantane({ moi: MOI_ECRAN, membres: avecTroisEnfants() }),
    });
    choisir(racine, ENFANT_3);
    await stabiliser(carte);
    expect(ordre(racine)).toEqual([ENFANT_3, ENFANT_1, ENFANT_2]);
    bouton(racine.querySelector("kf-entete") as Element, "Ce n'est pas moi")?.click();
    await stabiliser(carte);
    choisir(racine, ENFANT_2);
    await stabiliser(carte);
    expect(ordre(racine)).toEqual([ENFANT_2, ENFANT_1, ENFANT_3]);
  });

  it("parent : l'ordre ne change pas", async () => {
    const { racine } = await monterCarte({
      config,
      instantane: instantane({ moi: MOI_PARENT, membres: avecTroisEnfants() }),
    });
    expect(ordre(racine)).toEqual([ENFANT_1, ENFANT_2, ENFANT_3]);
  });
});
