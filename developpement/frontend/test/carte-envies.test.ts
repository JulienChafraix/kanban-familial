// P3-h (relecture 9) : « Choisis une envie » dans la carte murale (tablette) :
// la tirelire ouvre la liste en dialogue plein écran, une tuile ouvre la
// confirmation, « Retour » la referme sans fermer la liste, puis « Retour »
// ramène au tableau.
import { afterEach, describe, expect, it } from "vitest";
import { ENFANT_1, ENFANT_2, enviesProposees, instantane, MOI_ECRAN } from "./outils/donnees.ts";
import { compte } from "./outils/etoiles.ts";
import { bouton, nettoyer, stabiliser, texte } from "./outils/monter.ts";
import { monterCarte } from "./outils/monter-carte.ts";

afterEach(nettoyer);

async function carteAvecEnvies() {
  const base = instantane({ moi: MOI_ECRAN, enviesProposees: enviesProposees() });
  return monterCarte({
    instantane: {
      ...base,
      etoiles: { [ENFANT_1]: compte(ENFANT_1, { disponible: 9 }), [ENFANT_2]: compte(ENFANT_2, { disponible: 3 }) },
    },
    config: { disposition_enfants: "couloirs" },
    enfant: ENFANT_1,
  });
}

const plein = (racine: ShadowRoot) => racine.querySelector("dialog.ecran-plein-carte") as HTMLDialogElement | null;

describe("« Choisis une envie » sur la carte murale (P3-h)", () => {
  it("tirelire → liste en dialogue ; tuile → confirmation ; « Retour » referme la confirmation puis la liste", async () => {
    const { carte, racine, connexion } = await carteAvecEnvies();
    (racine.querySelector("kf-tirelire .bouton-envie") as HTMLButtonElement).click();
    await stabiliser(carte);
    const dialogue = plein(racine) as HTMLDialogElement;
    expect(dialogue).not.toBeNull();
    expect(dialogue.open).toBe(true);
    const ecran = dialogue.querySelector("kf-choix-envie") as HTMLElement;
    expect(texte(ecran.querySelector("h1"))).toBe("Choisis une envie");
    // Le tableau reste derrière, dans la carte.
    expect(racine.querySelector(".contenu kf-vue-enfants")).not.toBeNull();

    (ecran.querySelector('.tuile-envie[data-envie="dessert"]') as HTMLButtonElement).click();
    await stabiliser(carte);
    const confirmer = ecran.querySelector("dialog.confirmer-envie") as HTMLDialogElement;
    expect(confirmer).not.toBeNull();
    expect(confirmer.open).toBe(true);
    expect(texte(confirmer.querySelector("h2"))).toBe("Choisir le dessert");
    expect(bouton(confirmer, "Je la demande !")).toBeDefined();

    // « Retour » de la confirmation : la liste reste ouverte, rien n'est envoyé.
    (confirmer.querySelector(".retour-confirmer") as HTMLButtonElement).click();
    await stabiliser(carte);
    expect(ecran.querySelector("dialog.confirmer-envie")).toBeNull();
    expect(plein(racine)?.open).toBe(true);
    expect(plein(racine)?.querySelector("kf-choix-envie")).not.toBeNull();

    // Échap sur la confirmation : même chose, le dialogue plein écran reste.
    (ecran.querySelector('.tuile-envie[data-envie="histoire"]') as HTMLButtonElement).click();
    await stabiliser(carte);
    const annuler = new Event("cancel", { cancelable: true });
    ecran.querySelector("dialog.confirmer-envie")?.dispatchEvent(annuler);
    await stabiliser(carte);
    expect(annuler.defaultPrevented).toBe(true);
    expect(ecran.querySelector("dialog.confirmer-envie")).toBeNull();
    expect(plein(racine)?.querySelector("kf-choix-envie")).not.toBeNull();

    // « Retour » de la liste : le dialogue plein écran se ferme, retour au tableau.
    (ecran.querySelector(".retour-envies-tete") as HTMLButtonElement).click();
    await stabiliser(carte);
    expect(plein(racine)).toBeNull();
    expect(racine.querySelector(".contenu kf-vue-enfants")).not.toBeNull();
    expect(connexion.commandes().filter((c) => c.type === "kanban_familial/envie/proposer")).toEqual([]);
  });

  it("« Je la demande ! » part au nom de l'enfant, avec l'identifiant seul", async () => {
    const { carte, racine, connexion } = await carteAvecEnvies();
    (racine.querySelector("kf-tirelire .bouton-envie") as HTMLButtonElement).click();
    await stabiliser(carte);
    const ecran = plein(racine)?.querySelector("kf-choix-envie") as HTMLElement;
    (ecran.querySelector('.tuile-envie[data-envie="dessert"]') as HTMLButtonElement).click();
    await stabiliser(carte);
    bouton(ecran.querySelector("dialog.confirmer-envie") as Element, "Je la demande !")?.click();
    await stabiliser(carte);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/envie/proposer",
      envie_proposee_id: "dessert",
      projet: "quotidien",
      au_nom_de: ENFANT_1,
    });
  });
});
