// CA24 (P3-b) : écran « Mes étoiles » ; P3-h (CA16, CA17, CA19, CA20) : « Choisir une envie ».
import { afterEach, describe, expect, it } from "vitest";
import { placesGrille } from "../src/composants/kf-mes-etoiles.ts";
import { ENFANT_1, ENFANT_2, envieProposee, enviesProposees, MOI_PARENT, ticket } from "./outils/donnees.ts";
import { monterEnfants } from "./outils/enfants.ts";
import { compte } from "./outils/etoiles.ts";
import { bouton, nettoyer, stabiliser, texte } from "./outils/monter.ts";

afterEach(nettoyer);

async function mesEtoiles(options: Parameters<typeof monterEnfants>[0] = {}) {
  const monte = await monterEnfants({ enfant: ENFANT_1, ...options });
  (monte.racine.querySelector(`.pastille-etoiles[data-membre="${options.moi ? ENFANT_2 : ENFANT_1}"]`) as HTMLButtonElement).click();
  await stabiliser(monte.panneau);
  return monte;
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

  it("« Choisir une envie » : rangée du prix le plus bas, ouvre « Choisis une envie » (CA16, CA19)", async () => {
    const { panneau, racine } = await mesEtoiles({
      etoiles: { [ENFANT_1]: compte(ENFANT_1, { disponible: 2 }) },
      enviesProposees: enviesProposees(),
    });
    const choisir = racine.querySelector("kf-mes-etoiles .vers-liste") as HTMLButtonElement;
    expect(texte(choisir)).toContain("Choisir une envie");
    // L'envie la moins chère : 3 étoiles (« Une histoire »), il en manque 1.
    expect(choisir.getAttribute("aria-label")).toBe("Choisir une envie : dès 3 étoiles, il en manque 1");
    expect(choisir.querySelectorAll(".etoile-svg.pleine")).toHaveLength(2);
    expect(choisir.querySelectorAll(".etoile-svg.manquante")).toHaveLength(1);
    choisir.click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-mes-etoiles")).toBeNull();
    const liste = racine.querySelector("kf-choix-envie") as HTMLElement;
    expect(texte(liste.querySelector("h1"))).toBe("Choisis une envie");
    // « Retour » ramène à « Mes étoiles ».
    bouton(liste, "Retour")?.click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-mes-etoiles")).not.toBeNull();
  });

  it("aucune envie pour cet enfant : l'écriture libre directement, puis retour à « Mes étoiles » (CA17)", async () => {
    const { panneau, racine } = await mesEtoiles({
      enviesProposees: [envieProposee({ pour: "certains", enfants: [ENFANT_2] })],
    });
    const choisir = racine.querySelector("kf-mes-etoiles .vers-liste") as HTMLButtonElement;
    // Le prix des envies écrites (5) : rien d'autre ne vise Enfant 1.
    expect(choisir.getAttribute("aria-label")).toBe("Choisir une envie : dès 5 étoiles");
    choisir.click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-choix-envie")).toBeNull();
    const idee = racine.querySelector("kf-idee-enfant") as HTMLElement;
    expect(texte(idee.querySelector("h1"))).toBe("Une autre envie");
    (idee.querySelector(".fermer-idee") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-mes-etoiles")).not.toBeNull();
  });

  it("liste vide, envie envoyée depuis « Mes étoiles » : la fin dit « Retour à mes étoiles » et y ramène", async () => {
    const { panneau, racine, connexion } = await mesEtoiles({
      etoiles: { [ENFANT_1]: compte(ENFANT_1, { disponible: 9 }) },
      enviesProposees: [envieProposee({ pour: "certains", enfants: [ENFANT_2] })],
    });
    (racine.querySelector("kf-mes-etoiles .vers-liste") as HTMLButtonElement).click();
    await stabiliser(panneau);
    const idee = racine.querySelector("kf-idee-enfant") as HTMLElement;
    (idee.querySelector('.tuile-idee[data-picto="🐾"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    bouton(idee, "J'envoie")?.click();
    await stabiliser(panneau);
    connexion.resoudre({ ticket: ticket({ statut: "idee" }), etoiles: compte(ENFANT_1, { disponible: 4, reserve: 5 }) });
    await stabiliser(panneau);
    const fin = idee.querySelector(".idee-partie .primaire") as HTMLButtonElement;
    // Relecture P3-h (2) : le libellé suit le retour réel, pas « Retour au tableau ».
    expect(texte(fin)).toBe("Retour à mes étoiles");
    expect(bouton(idee, "Retour au tableau")).toBeUndefined();
    fin.click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-idee-enfant")).toBeNull();
    expect(racine.querySelector("kf-mes-etoiles")).not.toBeNull();
  });

  it("serveur d'avant P3-h (pas de liste) : l'écriture libre, comme en 1.3.0 (CA17)", async () => {
    const { panneau, racine } = await mesEtoiles();
    (racine.querySelector("kf-mes-etoiles .vers-liste") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-idee-enfant")).not.toBeNull();
  });

  it("boîte à idées fermée : pas de bouton, la boîte est dite fermée (CA20)", async () => {
    const { racine } = await mesEtoiles({ reglages: { boite_a_idees: false }, enviesProposees: enviesProposees() });
    const ecran = racine.querySelector("kf-mes-etoiles") as HTMLElement;
    expect(ecran.querySelector(".vers-liste")).toBeNull();
    expect(texte(ecran)).toContain("La boîte à idées est fermée.");
  });

  it("parent : les étoiles de chaque enfant ; la liste en lecture, sans écriture", async () => {
    const { panneau, racine } = await mesEtoiles({ moi: MOI_PARENT, modeEnfants: "allume", enfant: undefined });
    const ecran = racine.querySelector("kf-mes-etoiles") as HTMLElement;
    expect(texte(ecran.querySelector("h1"))).toBe("Les étoiles d'Enfant 2");
    expect(texte(ecran)).toContain("Seul un enfant propose une envie");
    // Serveur d'avant P3-h : pas de liste à montrer, pas de bouton.
    expect(ecran.querySelector(".vers-liste")).toBeNull();
    expect(bouton(ecran, "Une autre envie")).toBeUndefined();
    const rangee = ecran.querySelector(".rangee-qui[role=radiogroup]") as HTMLElement;
    expect(rangee.querySelector(`[data-membre="${ENFANT_2}"]`)?.getAttribute("aria-checked")).toBe("true");
    (rangee.querySelector(`[data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(texte(racine.querySelector("kf-mes-etoiles h1"))).toBe("Les étoiles d'Enfant 1");
  });
});
