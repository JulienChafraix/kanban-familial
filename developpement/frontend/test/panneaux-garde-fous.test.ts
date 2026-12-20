// P3-m : aucun repli en mode enfants ni sur la carte murale (CA17).
import { afterEach, describe, expect, it } from "vitest";
import { CLE_PANNEAUX } from "../src/etat/panneaux.ts";
import { ENFANT_1, enviesProposees, MOI_ENFANT, MOI_PARENT, ticket } from "./outils/donnees.ts";
import { monterEnfants } from "./outils/enfants.ts";
import { monterCarte } from "./outils/monter-carte.ts";
import { nettoyer, stabiliser, tous } from "./outils/monter.ts";

afterEach(nettoyer);

const tickets = () => [
  ticket({ id: "a", assignes: [ENFANT_1] }),
  ticket({ id: "b", statut: "idee", cree_par: ENFANT_1 }),
  ticket({ id: "c", groupe: "enfants" }),
];

/** Des choix déjà retenus sur cet écran : ils ne doivent rien cacher. */
function choixRetenus(): void {
  const choix = {
    "a-valider": false,
    "prendre:enfants": false,
    "colonne:a_faire": false,
    [`couloir:personne:membre:${ENFANT_1}`]: false,
    [`couloir:globale:membre:${ENFANT_1}`]: false,
  };
  localStorage.setItem(CLE_PANNEAUX, JSON.stringify({ v: 1, choix }));
}

function sansRepli(racine: ParentNode): void {
  expect(tous(racine, "[data-replier], .contenu-repliable, .colonne.reduite, .compte-couloir")).toEqual([]);
  expect(racine.querySelector('[data-ticket="a"]')).not.toBeNull();
}

describe("aucun repli (CA17)", () => {
  it.each([
    ["tablette, « Tout le monde »", {}],
    ["tablette, un enfant", { enfant: ENFANT_1 }],
    ["téléphone d'un enfant", { moi: MOI_ENFANT, narrow: true }],
    ["parent, mode enfants allumé", { moi: MOI_PARENT, modeEnfants: "allume" as const }],
  ])("mode enfants : %s", async (nom, options) => {
    choixRetenus();
    const { racine } = await monterEnfants({ ...options, tickets: tickets() });
    if (nom.includes("Tout le monde")) expect(tous(racine, "[data-replier]")).toEqual([]);
    else sansRepli(racine);
  });

  it("parent, mode enfants allumé : l'écran « Envies » n'a pas de bouton de repli", async () => {
    localStorage.setItem(
      CLE_PANNEAUX,
      JSON.stringify({ v: 1, choix: { "envies:a-repondre": false, "envies:proposees": false } }),
    );
    const { panneau, racine } = await monterEnfants({
      moi: MOI_PARENT,
      modeEnfants: "allume",
      tickets: tickets(),
      enviesProposees: enviesProposees(),
    });
    panneau["_ouvrirEcranEnfant"]({ type: "envies-parents" } as never);
    await stabiliser(panneau);
    const ecran = racine.querySelector("kf-envies-parents");
    expect(ecran).not.toBeNull();
    expect(tous(ecran!, "[data-replier], .contenu-repliable")).toEqual([]);
    expect(tous(ecran!, "[hidden]")).toEqual([]);
  });

  it.each([["globale"], ["personne"]])("carte murale, vue %s, mode enfants éteint", async (vue) => {
    choixRetenus();
    const { racine } = await monterCarte({
      moi: MOI_PARENT,
      tickets: tickets(),
      config: { vue, mode_enfants: "non" },
    });
    expect(tous(racine, "[data-replier], .contenu-repliable, .colonne.reduite, .compte-couloir")).toEqual([]);
    if (vue === "globale") sansRepli(racine);
  });
});
