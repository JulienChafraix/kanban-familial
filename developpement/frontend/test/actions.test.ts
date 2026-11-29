// CA16 : actions en un geste (prendre, rendre, valider, écarter), avec version
// et au_nom_de sur l'écran partagé seulement.
import { afterEach, describe, expect, it } from "vitest";
import { vueGlobale, vueGroupe } from "../src/etat/vues.ts";
import { ENFANT_1, instantane, MOI_ECRAN, MOI_ENFANT, MOI_PARENT, PARENT_A, ticket } from "./outils/donnees.ts";
import { bouton, carte, monterPanneau, nettoyer, stabiliser, texte } from "./outils/monter.ts";

afterEach(nettoyer);

describe("actions en un geste", () => {
  it("« Je m'en occupe » envoie ticket/prendre avec la version, sans au_nom_de", async () => {
    const t = ticket({ id: "g", groupe: "enfants", version: 5, titre: "Ranger" });
    const { panneau, racine, connexion } = await monterPanneau({
      instantane: instantane({ moi: MOI_ENFANT, tickets: [t] }),
    });
    const bloc = racine.querySelector("kf-a-prendre") as HTMLElement;
    expect(texte(bloc)).toContain("Ranger");
    // Les cartes à prendre ne se glissent pas.
    expect(bloc.querySelector("[data-glisser]")).toBeNull();
    bouton(bloc, "Je m'en occupe")?.click();
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([{ type: "kanban_familial/ticket/prendre", ticket_id: "g", version: 5 }]);
    connexion.resoudre({ ticket: { ...t, assignes: [ENFANT_1], pris_par: ENFANT_1, version: 6 } });
    await stabiliser(panneau);
    expect(racine.querySelector("kf-a-prendre")).toBeNull();
  });

  it("« Je le rends » envoie ticket/rendre", async () => {
    const t = ticket({ id: "p", groupe: "enfants", assignes: [ENFANT_1], pris_par: ENFANT_1, version: 2 });
    const { panneau, racine, connexion } = await monterPanneau({
      instantane: instantane({ moi: MOI_ENFANT, tickets: [t] }),
    });
    bouton(racine, "Je le rends")?.click();
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([{ type: "kanban_familial/ticket/rendre", ticket_id: "p", version: 2 }]);
  });

  it("Valider envoie ticket/valider ; Écarter demande confirmation", async () => {
    const idee = ticket({ id: "i", statut: "idee", cree_par: ENFANT_1, version: 3, titre: "Cabane" });
    const { panneau, racine, connexion } = await monterPanneau({
      instantane: instantane({ moi: MOI_PARENT, tickets: [idee] }),
    });
    panneau["_vue"] = vueGlobale();
    await stabiliser(panneau);
    const c = carte(racine, "i") as HTMLElement;
    bouton(c, "Valider")?.click();
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([{ type: "kanban_familial/ticket/valider", ticket_id: "i", version: 3 }]);
    connexion.rejeter({ code: "conflict", message: "Ce n'est plus une idée." });
    await stabiliser(panneau);
    bouton(carte(racine, "i") as HTMLElement, "Écarter")?.click();
    await stabiliser(panneau);
    const confirmation = racine.querySelector("kf-confirmation") as HTMLElement;
    expect(texte(confirmation)).toContain("Écarter cette idée ?");
    expect(texte(confirmation)).toContain("Elle sera archivée.");
    expect(connexion.commandes()).toHaveLength(1);
    // Annuler : rien.
    (confirmation.querySelector("button.annuler") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-confirmation")).toBeNull();
    expect(connexion.commandes()).toHaveLength(1);
    // Confirmer.
    bouton(carte(racine, "i") as HTMLElement, "Écarter")?.click();
    await stabiliser(panneau);
    (racine.querySelector("kf-confirmation button.confirmer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes()[1]).toEqual({ type: "kanban_familial/ticket/ecarter", ticket_id: "i", version: 3 });
    connexion.resoudre({ ticket: { ...idee, version: 4, archive_le: "2026-11-28T10:00:00+00:00" } });
    await stabiliser(panneau);
    expect(carte(racine, "i")).toBeNull();
  });

  it("écran partagé : « C'est moi ! » et « Pas moi » portent au_nom_de", async () => {
    const libre = ticket({ id: "g", groupe: "enfants", version: 1 });
    const pris = ticket({ id: "p", groupe: "enfants", assignes: [ENFANT_1], pris_par: ENFANT_1, version: 1 });
    const { panneau, racine, connexion } = await monterPanneau({
      instantane: instantane({ moi: MOI_ECRAN, tickets: [libre, pris] }),
    });
    (racine.querySelector(`[data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(panneau["_vue"]).toEqual(vueGroupe("enfants"));
    bouton(racine.querySelector("kf-a-prendre") as Element, "C'est moi !")?.click();
    await stabiliser(panneau);
    expect(connexion.commandes()[0]).toEqual({
      type: "kanban_familial/ticket/prendre",
      ticket_id: "g",
      version: 1,
      au_nom_de: ENFANT_1,
    });
    bouton(racine, "Pas moi")?.click();
    await stabiliser(panneau);
    expect(connexion.commandes()[1]).toEqual({
      type: "kanban_familial/ticket/rendre",
      ticket_id: "p",
      version: 1,
      au_nom_de: ENFANT_1,
    });
  });

  it("parent : aucune action sur une idée d'un enfant qui n'est pas à lui, sauf valider", async () => {
    const t = ticket({ id: "x", assignes: [PARENT_A] });
    const { racine } = await monterPanneau({ instantane: instantane({ tickets: [t] }) });
    expect(bouton(racine, "Je le rends")).toBeUndefined();
  });
});
