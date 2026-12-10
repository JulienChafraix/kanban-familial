// P3-h : « Choisis une envie » (CA16, CA18, CA19, CA20, CA23).
import { afterEach, describe, expect, it } from "vitest";
import { casesTirelire } from "../src/composants/kf-choix-envie.ts";
import { definirLangue } from "../src/i18n/langue.ts";
import {
  ENFANT_1,
  ENFANT_2,
  envieProposee,
  enviesProposees,
  instantane,
  MOI_ECRAN,
  MOI_ENFANT,
  MOI_PARENT,
  ticket,
} from "./outils/donnees.ts";
import type { OptionsEnfants } from "./outils/enfants.ts";
import { monterEnfants } from "./outils/enfants.ts";
import { compte } from "./outils/etoiles.ts";
import { bouton, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

/** Tablette, Enfant 1 choisi, liste ouverte par le bouton de la tirelire. */
async function choixEnvie(options: OptionsEnfants = {}) {
  const monte = await monterEnfants({ enfant: ENFANT_1, enviesProposees: enviesProposees(), ...options });
  (monte.racine.querySelector("kf-tirelire .bouton-envie") as HTMLButtonElement).click();
  await stabiliser(monte.panneau);
  return monte;
}

function tuile(racine: ParentNode, id: string): HTMLButtonElement {
  return racine.querySelector(`kf-choix-envie .tuile-envie[data-envie="${id}"]`) as HTMLButtonElement;
}

function dialogue(racine: ParentNode): HTMLDialogElement | null {
  return racine.querySelector("kf-choix-envie dialog.confirmer-envie");
}

/** Ticket de la demande en attente d'Enfant 1 pour une envie proposée. */
function demande(id: string, titre: string, prix: number) {
  return ticket({
    id: `demande-${id}`,
    statut: "idee",
    titre,
    assignes: [ENFANT_1],
    envie: { membre: ENFANT_1, prix, etat: "reservee", proposee: id },
  });
}

describe("« Choisis une envie » : la liste (CA16, CA19)", () => {
  it("tirelire : la rangée du prix le plus bas ; la liste triée par prix, à portée ou non", async () => {
    const monte = await monterEnfants({
      enfant: ENFANT_1,
      enviesProposees: enviesProposees(),
      etoiles: { [ENFANT_1]: compte(ENFANT_1, { disponible: 9, reserve: 0 }) },
    });
    const envie = monte.racine.querySelector("kf-tirelire .bouton-envie") as HTMLButtonElement;
    expect(envie.getAttribute("aria-label")).toBe("Proposer une envie : 3 étoiles");
    expect(envie.querySelectorAll(".etoile-svg")).toHaveLength(3);
    envie.click();
    await stabiliser(monte.panneau);
    const { racine } = monte;
    const ecran = racine.querySelector("kf-choix-envie") as HTMLElement;
    expect(texte(ecran.querySelector("h1"))).toBe("Choisis une envie");
    expect(texte(ecran.querySelector(".prenom-envies"))).toBe("Enfant 1");
    expect(texte(ecran.querySelector(".solde-envies"))).toBe("9");
    expect(ecran.querySelector(".region-envies")?.getAttribute("aria-label")).toBe(
      "Les envies proposées par papa et maman",
    );
    // Du moins cher au plus cher, quel que soit l'ordre des parents.
    expect(tous(ecran, ".tuile-envie").map((t) => t.getAttribute("data-envie"))).toEqual([
      "histoire",
      "dessert",
      "parc",
    ]);
    const histoire = tuile(racine, "histoire");
    expect(histoire.classList.contains("portee")).toBe(true);
    expect(histoire.getAttribute("aria-disabled")).toBe("false");
    expect(histoire.getAttribute("aria-label")).toBe("Une histoire en plus ce soir, 3 étoiles");
    expect(histoire.querySelectorAll(".etoiles-tuile .etoile-envie.pleine")).toHaveLength(3);
    // Trop chère : grisée, « encore 3 », trois étoiles en pointillé, rien à lire.
    const parc = tuile(racine, "parc");
    expect(parc.classList.contains("loin")).toBe(true);
    // Grisée, mais touchable : la confirmation courte dit ce qui manque.
    expect(parc.getAttribute("aria-disabled")).toBe("false");
    expect(parc.getAttribute("aria-label")).toBe("Une sortie au parc, 12 étoiles, il en manque 3");
    expect(texte(parc.querySelector(".encore-tuile"))).toBe("encore 3");
    expect(parc.querySelectorAll(".etoiles-tuile .etoile-envie.pleine")).toHaveLength(9);
    expect(parc.querySelectorAll(".etoiles-tuile .etoile-envie.manquante")).toHaveLength(3);
    // « J'ai une autre envie », au prix des envies écrites.
    const autre = ecran.querySelector(".autre-envie-bas") as HTMLButtonElement;
    expect(texte(autre)).toContain("J'ai une autre envie");
    expect(texte(autre.querySelector(".puce-prix-ecrite"))).toBe("5");
    expect(texte(autre.querySelector(".visuellement-cache"))).toBe("Une envie écrite coûte 5 étoiles");
    // La tirelire : 9 pleines sur 12 cases.
    const grille = ecran.querySelector(".grille-tirelire") as HTMLElement;
    expect(grille.getAttribute("aria-label")).toBe("9 étoiles à dépenser");
    expect(grille.querySelectorAll(".etoile-envie")).toHaveLength(12);
    expect(grille.querySelectorAll(".etoile-envie.pleine")).toHaveLength(9);
  });

  it("à prix égal, l'ordre des parents ; une envie qui ne vise pas l'enfant n'apparaît pas", async () => {
    const { racine } = await choixEnvie({
      enviesProposees: [
        envieProposee({ id: "b", titre: "Envie B", prix: 4, ordre: 1 }),
        envieProposee({ id: "a", titre: "Envie A", prix: 4, ordre: 0 }),
        envieProposee({ id: "autre", titre: "Envie de l'autre", prix: 2, pour: "certains", enfants: [ENFANT_2] }),
        envieProposee({ id: "retiree", titre: "Retirée", prix: 1, archive: true }),
      ],
    });
    expect(tous(racine, "kf-choix-envie .tuile-envie").map((t) => t.getAttribute("data-envie"))).toEqual(["a", "b"]);
  });

  it("déjà demandée : « Demandée », réservée, inerte", async () => {
    const { panneau, racine } = await choixEnvie({
      tickets: [demande("dessert", "Choisir le dessert", 5)],
      etoiles: { [ENFANT_1]: compte(ENFANT_1, { disponible: 4, reserve: 5 }) },
    });
    const dessert = tuile(racine, "dessert");
    expect(dessert.classList.contains("demandee")).toBe(true);
    expect(dessert.getAttribute("aria-disabled")).toBe("true");
    expect(dessert.getAttribute("aria-label")).toBe("Choisir le dessert, 5 étoiles, demandée");
    expect(texte(dessert.querySelector(".badge-demandee"))).toBe("Demandée");
    expect(dessert.querySelectorAll(".etoile-envie.reservee")).toHaveLength(5);
    dessert.click();
    await stabiliser(panneau);
    expect(dialogue(racine)).toBeNull();
    // La tirelire montre la réserve.
    expect(texte(racine.querySelector("kf-choix-envie .reserve-envies"))).toBe("5 mises de côté");
  });

  it("téléphone d'un enfant : la même liste, en une colonne", async () => {
    const { racine } = await monterEnfants({
      moi: MOI_ENFANT,
      narrow: true,
      modeEnfants: "allume",
      enviesProposees: enviesProposees(),
    });
    (racine.querySelector("kf-tirelire .bouton-envie") as HTMLButtonElement).click();
    await stabiliser(racine.host as HTMLElement);
    expect(racine.querySelector(".etroit kf-choix-envie")).not.toBeNull();
    expect(tous(racine, "kf-choix-envie .tuile-envie")).toHaveLength(3);
  });

  it("cases de la tirelire : 12 au moins, par rangées de 6, 60 au plus", () => {
    expect(casesTirelire(0, 0)).toBe(12);
    expect(casesTirelire(9, 5)).toBe(18);
    expect(casesTirelire(200, 0)).toBe(60);
  });
});

describe("« Choisis une envie » : la demande (CA18)", () => {
  it("confirmation, « Je la demande ! » (envie_proposee_id seul), « Demandé ! », puis « Retour à mes envies »", async () => {
    const { panneau, racine, connexion } = await choixEnvie();
    tuile(racine, "histoire").click();
    await stabiliser(panneau);
    const d = dialogue(racine) as HTMLDialogElement;
    expect(d.open || d.hasAttribute("open")).toBe(true);
    expect(texte(d.querySelector("h2"))).toBe("Une histoire en plus ce soir");
    expect(d.querySelector(".etoiles-confirmer")?.getAttribute("aria-label")).toBe("Coûte 3 étoiles");
    const demander = bouton(d, "Je la demande !") as HTMLButtonElement;
    demander.click();
    await stabiliser(panneau);
    // Le prix, le titre et le picto ne partent jamais : le serveur les prend.
    expect(connexion.commandes()).toEqual([
      {
        type: "kanban_familial/envie/proposer",
        envie_proposee_id: "histoire",
        projet: "quotidien",
        au_nom_de: ENFANT_1,
      },
    ]);
    expect(texte(bouton(d, "Envoi…"))).toBe("Envoi…");
    expect((bouton(d, "Envoi…") as HTMLButtonElement).disabled).toBe(true);
    const t = demande("histoire", "Une histoire en plus ce soir", 3);
    connexion.emettreChangements([
      { collection: "ticket", action: "cree", id: t.id, objet: t },
      { collection: "etoiles", action: "modifie", id: ENFANT_1, objet: compte(ENFANT_1, { disponible: 6, reserve: 3 }) },
    ]);
    connexion.resoudre({ ticket: t, etoiles: compte(ENFANT_1, { disponible: 6, reserve: 3 }) });
    await stabiliser(panneau);
    const fait = dialogue(racine) as HTMLDialogElement;
    expect(fait.classList.contains("fait")).toBe(true);
    expect(texte(fait.querySelector("h2"))).toBe("Demandé !");
    expect(texte(fait)).toContain("Papa ou maman va dire oui.");
    expect(fait.querySelector(".etoiles-rappel")?.getAttribute("aria-label")).toBe("3 étoiles mises de côté");
    // Derrière, la tuile est passée « Demandée ».
    expect(tuile(racine, "histoire").classList.contains("demandee")).toBe(true);
    bouton(fait, "Retour à mes envies")?.click();
    await stabiliser(panneau);
    expect(dialogue(racine)).toBeNull();
    expect(racine.querySelector("kf-choix-envie")).not.toBeNull();
  });

  it("« Retour » et Échap ferment la confirmation sans rien envoyer", async () => {
    const { panneau, racine, connexion } = await choixEnvie();
    tuile(racine, "dessert").click();
    await stabiliser(panneau);
    bouton(dialogue(racine) as HTMLElement, "Retour")?.click();
    await stabiliser(panneau);
    expect(dialogue(racine)).toBeNull();
    tuile(racine, "dessert").click();
    await stabiliser(panneau);
    (dialogue(racine) as HTMLDialogElement).dispatchEvent(new Event("cancel", { cancelable: true }));
    await stabiliser(panneau);
    expect(dialogue(racine)).toBeNull();
    expect(connexion.commandes()).toEqual([]);
  });

  it("trop chère : « encore N » et « Retour » seulement", async () => {
    const { panneau, racine } = await choixEnvie();
    tuile(racine, "parc").click();
    await stabiliser(panneau);
    const d = dialogue(racine) as HTMLDialogElement;
    expect(d.querySelector(".etoiles-confirmer")?.getAttribute("aria-label")).toBe(
      "Coûte 12 étoiles, il en manque 3",
    );
    expect(texte(d.querySelector(".encore-confirmer"))).toBe("encore 3");
    expect(bouton(d, "Je la demande !")).toBeUndefined();
    bouton(d, "Retour")?.click();
    await stabiliser(panneau);
    expect(dialogue(racine)).toBeNull();
  });

  it("refus etoiles_insuffisantes : le manque est dit dans la confirmation, et se retraduit", async () => {
    const { panneau, racine, connexion } = await choixEnvie();
    tuile(racine, "dessert").click();
    await stabiliser(panneau);
    bouton(dialogue(racine) as HTMLElement, "Je la demande !")?.click();
    await stabiliser(panneau);
    connexion.rejeter({ code: "etoiles_insuffisantes", message: "Il manque 3 étoiles.", manque: 3 });
    await stabiliser(panneau);
    expect(texte(racine.querySelector("kf-choix-envie [role=alert]"))).toBe("Il manque 3 étoiles.");
    definirLangue("en");
    await stabiliser(panneau);
    expect(texte(racine.querySelector("kf-choix-envie [role=alert]"))).toBe("3 more stars needed.");
  });

  it("autre refus (envie retirée) : le message du serveur, la confirmation reste ouverte", async () => {
    const { panneau, racine, connexion } = await choixEnvie();
    tuile(racine, "dessert").click();
    await stabiliser(panneau);
    bouton(dialogue(racine) as HTMLElement, "Je la demande !")?.click();
    await stabiliser(panneau);
    connexion.rejeter({ code: "conflict", message: "Cette envie n'est plus proposée." });
    await stabiliser(panneau);
    expect(texte(racine.querySelector("kf-choix-envie [role=alert]"))).toContain("Cette envie n'est plus proposée.");
    expect(bouton(dialogue(racine) as HTMLElement, "Je la demande !")?.disabled).toBe(false);
  });

  it("l'envie disparaît pendant la confirmation : la confirmation se ferme", async () => {
    const { panneau, racine, connexion } = await choixEnvie();
    tuile(racine, "dessert").click();
    await stabiliser(panneau);
    connexion.emettreChangements([{ collection: "envie_proposee", action: "supprime", id: "dessert", objet: null }]);
    await stabiliser(panneau);
    expect(dialogue(racine)).toBeNull();
    expect(tuile(racine, "dessert")).toBeNull();
  });

  it("« J'ai une autre envie » : l'écriture libre, qui ramène à la liste", async () => {
    const { panneau, racine } = await choixEnvie();
    (racine.querySelector("kf-choix-envie .autre-envie-bas") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-choix-envie")).toBeNull();
    const idee = racine.querySelector("kf-idee-enfant") as HTMLElement;
    expect(texte(idee.querySelector("h1"))).toBe("Une autre envie");
    (idee.querySelector(".fermer-idee") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-choix-envie")).not.toBeNull();
    // « Retour » de la liste : le tableau.
    bouton(racine.querySelector("kf-choix-envie") as HTMLElement, "Retour")?.click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-choix-envie")).toBeNull();
  });

  it("après l'envoi d'une envie écrite, « Retour à mes envies » ramène à la liste", async () => {
    const { panneau, racine, connexion } = await choixEnvie();
    (racine.querySelector("kf-choix-envie .autre-envie-bas") as HTMLButtonElement).click();
    await stabiliser(panneau);
    (racine.querySelector("kf-idee-enfant .tuile-idee") as HTMLButtonElement).click();
    await stabiliser(panneau);
    bouton(racine.querySelector("kf-idee-enfant") as HTMLElement, "J'envoie")?.click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toMatchObject({ type: "kanban_familial/envie/proposer", au_nom_de: ENFANT_1 });
    expect(connexion.commandes().at(-1)).not.toHaveProperty("envie_proposee_id");
    connexion.resoudre({ ticket: ticket({ id: "ecrite", statut: "idee" }) });
    await stabiliser(panneau);
    bouton(racine.querySelector("kf-idee-enfant") as HTMLElement, "Retour à mes envies")?.click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-choix-envie")).not.toBeNull();
  });
});

describe("« Choisis une envie » : droits et réglages (CA20, CA23)", () => {
  it("parent : la liste d'un enfant en lecture, sans demande ni écriture", async () => {
    const { panneau, racine, connexion } = await monterEnfants({
      moi: MOI_PARENT,
      modeEnfants: "allume",
      enviesProposees: enviesProposees(),
    });
    (racine.querySelector(`.pastille-etoiles[data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliser(panneau);
    (racine.querySelector("kf-mes-etoiles .vers-liste") as HTMLButtonElement).click();
    await stabiliser(panneau);
    const ecran = racine.querySelector("kf-choix-envie") as HTMLElement;
    expect(texte(ecran)).toContain("Seul un enfant propose une envie");
    expect(tous(ecran, ".tuile-envie").every((t) => t.getAttribute("aria-disabled") === "true")).toBe(true);
    tuile(racine, "histoire").click();
    await stabiliser(panneau);
    expect(dialogue(racine)).toBeNull();
    expect(ecran.querySelector(".autre-envie-bas")).toBeNull();
    expect(connexion.commandes()).toEqual([]);
  });

  it("boîte à idées fermée pendant que la liste est ouverte : plus rien à demander", async () => {
    const { panneau, racine, connexion } = await choixEnvie();
    connexion.emettreInstantane(
      instantane({ moi: MOI_ECRAN, reglages: { boite_a_idees: false }, enviesProposees: enviesProposees() }),
    );
    await stabiliser(panneau);
    const ecran = racine.querySelector("kf-choix-envie") as HTMLElement;
    expect(ecran).not.toBeNull();
    expect(texte(ecran)).toContain("La boîte à idées est fermée.");
    expect(ecran.querySelector(".autre-envie-bas")).toBeNull();
    tuile(racine, "histoire").click();
    await stabiliser(panneau);
    expect(dialogue(racine)).toBeNull();
  });

  it("étoiles en pause : l'écran se ferme", async () => {
    const { panneau, racine, connexion } = await choixEnvie();
    connexion.emettreInstantane(
      instantane({ moi: MOI_ECRAN, reglages: { etoiles_actives: false }, enviesProposees: enviesProposees() }),
    );
    await stabiliser(panneau);
    expect(racine.querySelector("kf-choix-envie")).toBeNull();
  });

  it("anglais : « Pick a wish », titres des parents tels quels", async () => {
    const { racine } = await choixEnvie({ reglages: { langue: "en" } });
    const ecran = racine.querySelector("kf-choix-envie") as HTMLElement;
    expect(texte(ecran.querySelector("h1"))).toBe("Pick a wish");
    expect(tuile(racine, "parc").getAttribute("aria-label")).toBe("Une sortie au parc, 12 stars, 3 more needed");
    expect(texte(ecran.querySelector(".autre-envie-bas"))).toContain("I have another wish");
  });
});
