// P3-m : état pur des panneaux réduits ou ouverts (CA1, CA2, CA4, CA5).
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  blocsParametres,
  CLE_PANNEAUX,
  depart,
  ecrirePanneaux,
  idCouloir,
  lirePanneaux,
  MAX_PANNEAUX,
  retenir,
} from "../src/etat/panneaux.ts";
import { depuisInstantane } from "../src/etat/tableau.ts";
import { ENFANT_1, ENFANT_2, instantane, membres, PARENT_A } from "./outils/donnees.ts";
import { compte } from "./outils/etoiles.ts";

afterEach(() => localStorage.clear());

const etat = depuisInstantane(instantane());
const ecrit = () => JSON.parse(localStorage.getItem(CLE_PANNEAUX) ?? "null") as unknown;

describe("état de départ (CA1)", () => {
  it.each([
    // [identifiant, au bureau, au téléphone]
    ["a-verifier", true, false],
    ["a-valider", true, false],
    ["prendre:enfants", true, true],
    ["envies:a-repondre", true, true],
    ["envies:proposees", true, true],
    ["colonne:fait", true, true],
    ["couloir:personne:sans", true, true],
    ["param:membres", true, false],
    ["param:ecrans", true, false],
    ["param:options", true, false],
    ["param:archives", false, false],
  ])("%s : bureau %s, téléphone %s", (id, bureau, telephone) => {
    expect(depart(id, false)).toBe(bureau);
    expect(depart(id, true)).toBe(telephone);
  });
});

describe("mémoire de l'écran (CA2, CA4)", () => {
  it("aller-retour, format documenté", () => {
    const choix = retenir(retenir(new Map(), ["a-valider"], true, etat), ["colonne:fait"], false, etat);
    ecrirePanneaux(localStorage, choix);
    expect(ecrit()).toEqual({ v: 1, choix: { "a-valider": true, "colonne:fait": false } });
    expect([...lirePanneaux(localStorage)]).toEqual([...choix]);
  });

  it.each([
    ["absente", null],
    ["pas du JSON", "{oups"],
    ["version inconnue", '{"v":2,"choix":{"a-valider":true}}'],
    ["sans choix", '{"v":1}'],
    ["choix nul", '{"v":1,"choix":null}'],
    ["nombre", "3"],
  ])("valeur %s : aucun choix", (_nom, valeur) => {
    if (valeur !== null) localStorage.setItem(CLE_PANNEAUX, valeur);
    expect(lirePanneaux(localStorage).size).toBe(0);
  });

  it("une entrée inconnue ou non booléenne est ignorée, pas les autres", () => {
    const choix = {
      "a-valider": "oui",
      "colonne:ailleurs": true,
      "couloir:projet:": false,
      "param:inconnu": true,
      "colonne:fait": false,
      "couloir:projet:membre:enfant_1": false,
      "couloir:personne:sans": false,
      "prendre:enfants": false,
    };
    localStorage.setItem(CLE_PANNEAUX, JSON.stringify({ v: 1, choix }));
    expect([...lirePanneaux(localStorage).keys()]).toEqual([
      "colonne:fait",
      "couloir:projet:membre:enfant_1",
      "couloir:personne:sans",
      "prendre:enfants",
    ]);
  });

  it("stockage absent ou refusé : aucune erreur", () => {
    expect(lirePanneaux(null).size).toBe(0);
    expect(() => ecrirePanneaux(null, new Map())).not.toThrow();
    const refus = {
      getItem: vi.fn(() => {
        throw new Error("refusé");
      }),
      setItem: vi.fn(() => {
        throw new Error("plein");
      }),
    } as unknown as Storage;
    expect(lirePanneaux(refus).size).toBe(0);
    expect(() => ecrirePanneaux(refus, new Map([["a-valider", true]]))).not.toThrow();
  });
});

describe("ménage (CA5)", () => {
  it("membre, groupe ou projet disparu : retiré ; archivé : gardé", () => {
    const archives = depuisInstantane(
      instantane({ membres: membres().map((m) => (m.id === ENFANT_2 ? { ...m, archive: true } : m)) }),
    );
    const choix = new Map([
      ["couloir:projet:membre:parti", false],
      ["couloir:projet:groupe:parti", false],
      ["couloir:globale:projet:parti", false],
      ["prendre:parti", false],
      [`couloir:projet:membre:${ENFANT_2}`, false],
      ["couloir:globale:projet:maison", false],
      ["couloir:globale:projet:?", false],
      ["prendre:enfants", false],
      ["a-valider", true],
    ]);
    expect([...retenir(choix, ["colonne:fait"], false, archives).keys()]).toEqual([
      `couloir:projet:membre:${ENFANT_2}`,
      "couloir:globale:projet:maison",
      "couloir:globale:projet:?",
      "prendre:enfants",
      "a-valider",
      "colonne:fait",
    ]);
  });

  it("un identifiant posé reste, même si son objet est inconnu", () => {
    expect(retenir(new Map(), ["couloir:projet:groupe:inconnu"], false, etat).size).toBe(1);
  });

  it("plafond : les plus anciens partent, le plus récent passe en fin", () => {
    const gros = depuisInstantane(
      instantane({ membres: Array.from({ length: 250 }, (_, i) => ({ ...membres()[0]!, id: `m${i}` })) }),
    );
    let choix = retenir(new Map(), ["a-valider"], true, gros);
    for (let i = 0; i < 250; i += 1) choix = retenir(choix, [`couloir:projet:membre:m${i}`], false, gros);
    expect(choix.size).toBe(MAX_PANNEAUX);
    expect(choix.has("a-valider")).toBe(false);
    expect([...choix.keys()].at(-1)).toBe("couloir:projet:membre:m249");
    choix = retenir(choix, ["couloir:projet:membre:m100"], true, gros);
    expect([...choix].at(-1)).toEqual(["couloir:projet:membre:m100", true]);
    expect(choix.size).toBe(MAX_PANNEAUX);
  });

  it("couloirs distincts selon le type de vue", () => {
    expect(idCouloir("projet", `membre:${PARENT_A}`)).not.toBe(idCouloir("personne", `membre:${PARENT_A}`));
  });
});

describe("blocs des Paramètres", () => {
  it("« Tirelires » et « Archivés » seulement s'ils ont un contenu", () => {
    const tous = blocsParametres(etat);
    expect(tous).toContain("param:tirelires");
    expect(tous).not.toContain("param:archives");
    const parents = membres().filter((m) => m.role === "parent");
    expect(blocsParametres(depuisInstantane(instantane({ membres: parents })))).not.toContain("param:tirelires");
    // Un ancien enfant devenu parent garde sa tirelire.
    const ancien = { ...instantane({ membres: parents }), etoiles: { [PARENT_A]: compte(PARENT_A) } };
    expect(blocsParametres(depuisInstantane(ancien))).toContain("param:tirelires");
    const archive = membres().map((m) => (m.id === ENFANT_1 ? { ...m, archive: true } : m));
    expect(blocsParametres(depuisInstantane(instantane({ membres: archive })))).toContain("param:archives");
  });
});
