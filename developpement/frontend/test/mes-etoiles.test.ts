// CA24 (P3-b) : écran « Mes étoiles », envies suggérées, manque, « Demandée », parent.
import { afterEach, describe, expect, it } from "vitest";
import { placesGrille } from "../src/composants/kf-mes-etoiles.ts";
import { ENVIES_SUGGEREES, titreEnvie } from "../src/donnees/envies.ts";
import { definirLangue } from "../src/i18n/langue.ts";
import { ENFANT_1, ENFANT_2, MOI_PARENT, ticket } from "./outils/donnees.ts";
import { monterEnfants } from "./outils/enfants.ts";
import { compte } from "./outils/etoiles.ts";
import { bouton, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

async function mesEtoiles(options: Parameters<typeof monterEnfants>[0] = {}) {
  const monte = await monterEnfants({ enfant: ENFANT_1, ...options });
  (monte.racine.querySelector(`.pastille-etoiles[data-membre="${options.moi ? ENFANT_2 : ENFANT_1}"]`) as HTMLButtonElement).click();
  await stabiliser(monte.panneau);
  return monte;
}

function envie(racine: ParentNode, titre: string): HTMLElement {
  return racine.querySelector(`.envie-suggeree[data-envie="${titre}"]`) as HTMLElement;
}

describe("« Mes étoiles » (CA24)", () => {
  it("ouverte depuis la pastille : tirelire, semaine, réservé, grille, comment j'en gagne", async () => {
    const { racine } = await mesEtoiles({
      etoiles: { [ENFANT_1]: compte(ENFANT_1, { disponible: 9, reserve: 5, semaine: 4 }) },
    });
    const ecran = racine.querySelector("kf-mes-etoiles") as HTMLElement;
    expect(texte(ecran.querySelector("h1"))).toBe("Mes étoiles");
    expect(texte(ecran.querySelector(".tirelire-total"))).toBe("9");
    expect(texte(ecran)).toContain("Cette semaine : +4");
    expect(texte(ecran)).toContain("5 étoiles mises de côté pour ta demande");
    const grille = ecran.querySelector(".grille-etoiles") as HTMLElement;
    expect(grille.getAttribute("aria-label")).toBe("9 étoiles à dépenser, 5 mises de côté");
    expect(grille.querySelectorAll(".case-etoile.pleine")).toHaveLength(9);
    expect(grille.querySelectorAll(".case-etoile.reservee")).toHaveLength(5);
    expect(texte(ecran)).toContain("Un coup de main fini = 1 étoile");
    expect(texte(ecran)).toContain("Devoirs, instrument : à faire quand même, sans étoile");
    // Rien de la rangée d'avatars des parents (E7).
    expect(ecran.querySelector(".rangee-qui")).toBeNull();
    bouton(ecran, "Retour")?.click();
    await stabiliser(racine.host as HTMLElement);
    expect(racine.querySelector("kf-mes-etoiles")).toBeNull();
  });

  it("places de la grille : de quoi voir la prochaine envie, 40 au plus", () => {
    expect(placesGrille(0, 0, 5)).toBe(5);
    expect(placesGrille(9, 5, 5)).toBe(15);
    expect(placesGrille(10, 0, 5)).toBe(15);
    expect(placesGrille(200, 0, 5)).toBe(40);
  });

  it("assez d'étoiles : « Je la veux ! » envoie envie/proposer (bouton désactivé pendant l'envoi)", async () => {
    const { panneau, racine, connexion } = await mesEtoiles();
    expect(tous(racine, ".envie-suggeree").map((e) => e.getAttribute("data-envie"))).toEqual(
      ENVIES_SUGGEREES.map((s) => titreEnvie(s)),
    );
    const carte = envie(racine, "Choisir le film du vendredi");
    expect(texte(carte)).toContain("5 étoiles");
    const veux = bouton(carte, "Je la veux !") as HTMLButtonElement;
    veux.click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/envie/proposer",
      titre: "Choisir le film du vendredi",
      picto: "🎬",
      projet: "quotidien",
      au_nom_de: ENFANT_1,
    });
    expect((bouton(envie(racine, "Choisir le dessert"), "Je la veux !") as HTMLButtonElement).disabled).toBe(true);
    veux.click();
    await stabiliser(panneau);
    expect(connexion.commandes()).toHaveLength(1);
    // La publication puis la réponse : « Demandée ».
    const t = ticket({
      id: "film",
      statut: "idee",
      titre: "Choisir le film du vendredi",
      assignes: [ENFANT_1],
      envie: { membre: ENFANT_1, prix: 5, etat: "reservee" },
    });
    connexion.emettreChangements([
      { collection: "ticket", action: "cree", id: t.id, objet: t },
      { collection: "etoiles", action: "modifie", id: ENFANT_1, objet: compte(ENFANT_1, { disponible: 4, reserve: 5 }) },
    ]);
    connexion.resoudre({ ticket: t, etoiles: compte(ENFANT_1, { disponible: 4, reserve: 5 }) });
    await stabiliser(panneau);
    expect(texte(envie(racine, "Choisir le film du vendredi"))).toContain("Demandée : papa ou maman va dire oui");
    expect(bouton(envie(racine, "Choisir le film du vendredi"), "Je la veux !")).toBeUndefined();
    // Le manque se voit maintenant sur les autres.
    expect(texte(envie(racine, "Choisir le dessert"))).toContain("Encore 1 étoile");
  });

  it("pas assez : étoiles grises et « Encore 2 étoiles », pas de bouton", async () => {
    const { racine } = await mesEtoiles({ etoiles: { [ENFANT_1]: compte(ENFANT_1, { disponible: 3 }) } });
    const carte = envie(racine, "Choisir le dessert");
    expect(bouton(carte, "Je la veux !")).toBeUndefined();
    expect(texte(carte)).toContain("Encore 2 étoiles");
    expect(carte.querySelector(".manque-envie")?.getAttribute("aria-label")).toBe("Encore 2 étoiles");
    expect(carte.querySelectorAll(".manque-envie .etoile-svg.manquante")).toHaveLength(2);
  });

  it("refus etoiles_insuffisantes : le manque est dit", async () => {
    const { panneau, racine, connexion } = await mesEtoiles();
    bouton(envie(racine, "Choisir le dessert"), "Je la veux !")?.click();
    await stabiliser(panneau);
    connexion.rejeter({ code: "etoiles_insuffisantes", message: "Il manque 3 étoiles.", manque: 3 });
    await stabiliser(panneau);
    expect(texte(racine.querySelector("kf-mes-etoiles [role=alert]"))).toBe("Il manque 3 étoiles.");
    // P3-f : le message se retraduit si la langue change.
    definirLangue("en");
    await stabiliser(panneau);
    expect(texte(racine.querySelector("kf-mes-etoiles [role=alert]"))).toBe("3 more stars needed.");
  });

  it("parent : les étoiles de chaque enfant, sans « Je la veux ! » ni « Une autre envie »", async () => {
    const { panneau, racine } = await mesEtoiles({ moi: MOI_PARENT, modeEnfants: "allume", enfant: undefined });
    const ecran = racine.querySelector("kf-mes-etoiles") as HTMLElement;
    expect(texte(ecran.querySelector("h1"))).toBe("Les étoiles d'Enfant 2");
    expect(bouton(ecran, "Je la veux !")).toBeUndefined();
    expect(bouton(ecran, "Une autre envie")).toBeUndefined();
    const rangee = ecran.querySelector(".rangee-qui[role=radiogroup]") as HTMLElement;
    expect(rangee.querySelector(`[data-membre="${ENFANT_2}"]`)?.getAttribute("aria-checked")).toBe("true");
    (rangee.querySelector(`[data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(texte(racine.querySelector("kf-mes-etoiles h1"))).toBe("Les étoiles d'Enfant 1");
  });
});
