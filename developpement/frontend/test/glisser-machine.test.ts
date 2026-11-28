// CA12 : machine d'états du glissement.
import { describe, expect, it } from "vitest";
import type { EtatMachine, Entree } from "../src/glisser/machine.ts";
import { REPOS, transition } from "../src/glisser/machine.ts";

function jouer(entrees: Entree[]): { etat: EtatMachine; effets: string[] } {
  let etat = REPOS;
  const effets: string[] = [];
  for (const e of entrees) {
    const r = transition(etat, e);
    etat = r.etat;
    effets.push(r.effet);
  }
  return { etat, effets };
}

describe("machine du glissement", () => {
  it("souris : le glissement démarre après 4 px", () => {
    const r = jouer([
      { type: "bas", x: 0, y: 0, pointeur: "souris" },
      { type: "deplace", x: 3, y: 0 },
      { type: "deplace", x: 5, y: 0 },
      { type: "deplace", x: 50, y: 20 },
      { type: "haut", x: 50, y: 20 },
    ]);
    expect(r.effets).toEqual(["aucun", "aucun", "demarrer", "suivre", "deposer"]);
    expect(r.etat.nom).toBe("repos");
  });

  it("doigt : appui long de 300 ms (minuterie) puis glissement", () => {
    const r = jouer([
      { type: "bas", x: 10, y: 10, pointeur: "doigt" },
      { type: "deplace", x: 14, y: 12 },
      { type: "minuterie" },
      { type: "deplace", x: 80, y: 10 },
      { type: "haut", x: 80, y: 10 },
    ]);
    expect(r.effets).toEqual(["armer_minuterie", "aucun", "demarrer", "suivre", "deposer"]);
  });

  it("doigt : un mouvement avant 300 ms est un défilement (retour au repos)", () => {
    const r = jouer([
      { type: "bas", x: 10, y: 10, pointeur: "doigt" },
      { type: "deplace", x: 10, y: 30 },
      { type: "minuterie" },
    ]);
    expect(r.effets).toEqual(["armer_minuterie", "abandon", "aucun"]);
    expect(r.etat.nom).toBe("repos");
  });

  it("Échap et annulation remettent la carte en place", () => {
    expect(
      jouer([
        { type: "bas", x: 0, y: 0, pointeur: "souris" },
        { type: "deplace", x: 20, y: 0 },
        { type: "echap" },
      ]).effets,
    ).toEqual(["aucun", "demarrer", "retour"]);
    expect(
      jouer([
        { type: "bas", x: 0, y: 0, pointeur: "doigt" },
        { type: "minuterie" },
        { type: "annule" },
      ]).effets,
    ).toEqual(["armer_minuterie", "demarrer", "retour"]);
  });

  it("un tap (ou un clic sans mouvement) donne un clic", () => {
    expect(
      jouer([
        { type: "bas", x: 0, y: 0, pointeur: "doigt" },
        { type: "haut", x: 1, y: 1 },
      ]).effets,
    ).toEqual(["armer_minuterie", "clic"]);
    expect(
      jouer([
        { type: "bas", x: 0, y: 0, pointeur: "stylet" },
        { type: "haut", x: 0, y: 0 },
      ]).effets,
    ).toEqual(["aucun", "clic"]);
  });
});
