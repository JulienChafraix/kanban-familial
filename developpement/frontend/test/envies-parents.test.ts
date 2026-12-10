// P3-h : écran « Envies » d'un parent (CA22, CA23).
import { afterEach, describe, expect, it } from "vitest";
import type { EnvieProposee, Reglages, Ticket } from "../src/api/types.ts";
import {
  ENFANT_1,
  ENFANT_2,
  envieProposee,
  enviesProposees,
  instantane,
  MOI_ENFANT,
  MOI_PARENT,
  ticket,
} from "./outils/donnees.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { saisir } from "./outils/fiche.ts";
import { bouton, monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

const demande = (): Ticket =>
  ticket({
    id: "demande",
    titre: "Choisir le dessert",
    statut: "idee",
    picto: "🍨",
    assignes: [ENFANT_2],
    cree_par: ENFANT_2,
    envie: { membre: ENFANT_2, prix: 5, etat: "reservee", proposee: "dessert" },
  });
const idee = (): Ticket => ticket({ id: "cabane", titre: "Cabane", statut: "idee", cree_par: ENFANT_1 });

async function telephone(
  options: { tickets?: Ticket[]; envies?: EnvieProposee[] | null; reglages?: Partial<Reglages>; moi?: typeof MOI_PARENT } = {},
) {
  const connexion = new FausseConnexion();
  connexion.reponses["kanban_familial/utilisateurs"] = () => ({ utilisateurs: [] });
  return monterPanneau({
    connexion,
    narrow: true,
    instantane: instantane({
      moi: options.moi ?? MOI_PARENT,
      tickets: options.tickets ?? [demande(), idee()],
      reglages: options.reglages,
      enviesProposees: options.envies === null ? undefined : (options.envies ?? enviesProposees()),
    }),
  });
}

async function ouvrirEnvies(monte: Awaited<ReturnType<typeof telephone>>) {
  (monte.racine.querySelector("kf-a-valider .bouton-envies-parents") as HTMLButtonElement).click();
  await stabiliser(monte.panneau);
  return monte.racine.querySelector("kf-envies-parents") as HTMLElement;
}

describe("bouton « Envies » (CA22)", () => {
  it("en tête de « À valider » (téléphone) et de « Idées à valider » ; absent sans liste, étoiles en pause ou pour un enfant", async () => {
    const monte = await telephone();
    const b = monte.racine.querySelector("kf-a-valider .bouton-envies-parents") as HTMLButtonElement;
    expect(texte(b)).toBe("Envies");
    nettoyer();
    const large = await monterPanneau({
      instantane: instantane({ moi: MOI_PARENT, tickets: [idee()], enviesProposees: enviesProposees() }),
    });
    (large.racine.querySelector("kf-entete .a-valider-entete") as HTMLButtonElement).click();
    await stabiliser(large.panneau);
    (large.racine.querySelector("kf-idees-a-valider .bouton-envies-parents") as HTMLButtonElement).click();
    await stabiliser(large.panneau);
    expect(large.racine.querySelector("kf-envies-parents")).not.toBeNull();
    nettoyer();
    const ancien = await telephone({ envies: null });
    expect(ancien.racine.querySelector("kf-a-valider")).not.toBeNull();
    expect(ancien.racine.querySelector(".bouton-envies-parents")).toBeNull();
    nettoyer();
    const pause = await telephone({ reglages: { etoiles_actives: false } });
    expect(pause.racine.querySelector(".bouton-envies-parents")).toBeNull();
    nettoyer();
    const enfant = await telephone({ moi: MOI_ENFANT });
    expect(enfant.racine.querySelector(".bouton-envies-parents")).toBeNull();
  });
});

describe("écran « Envies » (CA22)", () => {
  it("« À répondre » (envies réservées seulement), « Oui » ; la liste triée par prix", async () => {
    const monte = await telephone({
      envies: [
        ...enviesProposees(),
        envieProposee({
          id: "pizza",
          titre: "Pizza maison",
          picto: "🍕",
          prix: 8,
          ordre: 3,
          pour: "certains",
          enfants: [ENFANT_2],
          une_seule_fois: true,
        }),
      ],
    });
    const ecran = await ouvrirEnvies(monte);
    expect(texte(ecran.querySelector("h1"))).toBe("Envies");
    expect(texte(ecran)).toContain("Ce que les enfants peuvent s'offrir avec leurs étoiles.");
    const repondre = ecran.querySelector(".a-repondre") as HTMLElement;
    expect(repondre.querySelector(".nombre")?.getAttribute("aria-label")).toBe("1 envie à répondre");
    // L'idée de « Cabane » n'est pas une envie : elle reste dans « À valider ».
    expect(tous(repondre, "kf-ligne-a-valider")).toHaveLength(1);
    expect(texte(repondre)).toContain("Envie d'Enfant 2 · 5 étoiles");
    const liste = ecran.querySelector(".liste-envies-parents") as HTMLElement;
    expect(texte(liste.querySelector(".mention"))).toBe("4 envies");
    expect(texte(liste)).toContain("Triées par prix, comme sur la tablette.");
    expect(tous(liste, ".ligne-envie-parent").map((l) => l.getAttribute("data-envie"))).toEqual([
      "histoire",
      "dessert",
      "pizza",
      "parc",
    ]);
    const pizza = liste.querySelector('[data-envie="pizza"]') as HTMLElement;
    expect(texte(pizza.querySelector(".cible-envie"))).toBe("Enfant 2 seulement · une seule fois");
    expect(texte(pizza.querySelector(".puce-prix-envie"))).toBe("8 ★");
    expect(pizza.querySelector(".puce-prix-envie")?.getAttribute("aria-label")).toBe("Prix : 8 étoiles");
    bouton(repondre, "Oui")?.click();
    await stabiliser(monte.panneau);
    expect(monte.connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/ticket/valider",
      ticket_id: "demande",
      version: 1,
    });
  });

  it("rien à répondre, liste vide ; « Mes tâches » revient", async () => {
    const monte = await telephone({ tickets: [], envies: [] });
    const ecran = await ouvrirEnvies(monte);
    expect(ecran.querySelector(".a-repondre .nombre")?.getAttribute("aria-label")).toBe("aucune envie à répondre");
    expect(texte(ecran.querySelector(".a-repondre"))).toContain("Rien à répondre pour l'instant.");
    expect(texte(ecran.querySelector(".liste-envies-parents"))).toContain("Aucune envie proposée.");
    bouton(ecran, "Mes tâches")?.click();
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector("kf-envies-parents")).toBeNull();
    expect(monte.racine.querySelector("kf-a-valider")).not.toBeNull();
  });

  it("« Gérer » : les Paramètres, section des envies proposées", async () => {
    const monte = await telephone();
    const ecran = await ouvrirEnvies(monte);
    bouton(ecran.querySelector(".liste-envies-parents") as HTMLElement, "Gérer")?.click();
    await stabiliser(monte.panneau);
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector("kf-envies-parents")).toBeNull();
    expect(monte.racine.querySelector("kf-parametres kf-param-envies .param-envies")).not.toBeNull();
  });

  it("« Ajouter une envie » : feuille du bas, formulaire compact, message avec « Annuler »", async () => {
    const monte = await telephone();
    const { panneau, racine, connexion } = monte;
    const ecran = await ouvrirEnvies(monte);
    const ajouter = ecran.querySelector(".ajouter-envie-flottant") as HTMLButtonElement;
    expect(texte(ajouter)).toBe("+ Ajouter une envie");
    ajouter.click();
    await stabiliser(panneau);
    const feuille = racine.querySelector("kf-envies-parents dialog.feuille-envie") as HTMLDialogElement;
    expect(feuille).not.toBeNull();
    expect(texte(feuille.querySelector("h2"))).toBe("Ajouter une envie");
    const form = feuille.querySelector(".formulaire-envie.compact") as HTMLFormElement;
    expect(texte(form.querySelector(".champ-titre-envie .etiquette-champ"))).toBe("Titre de l'envie");
    expect(texte(form.querySelector(".prix-envie-form .etiquette-champ"))).toBe("Prix");
    const enregistrer = form.querySelector(".enregistrer-envie") as HTMLButtonElement;
    expect(texte(enregistrer)).toBe("Ajouter · 5 étoiles, pour tous");
    saisir(form.querySelector("input[name=titre-envie]") as HTMLInputElement, "Pizza maison le samedi");
    (form.querySelector('[data-pour="certains"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    (form.querySelector(`.enfant-envie[data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(texte(enregistrer)).toBe("Ajouter · 5 étoiles, pour Enfant 2");
    enregistrer.click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/envie_proposee/creer",
      titre: "Pizza maison le samedi",
      picto: "🎁",
      prix: 5,
      pour: "certains",
      enfants: [ENFANT_2],
      une_seule_fois: false,
    });
    const creee = envieProposee({
      id: "pizza",
      titre: "Pizza maison le samedi",
      picto: "🎁",
      ordre: 3,
      pour: "certains",
      enfants: [ENFANT_2],
      version: 1,
    });
    connexion.emettreChangements([{ collection: "envie_proposee", action: "cree", id: "pizza", objet: creee }]);
    connexion.resoudre({ envie_proposee: creee });
    await stabiliser(panneau);
    expect(racine.querySelector("kf-envies-parents dialog.feuille-envie")).toBeNull();
    const message = racine.querySelector("kf-notifications .notification") as HTMLElement;
    expect(texte(message)).toContain("« Pizza maison le samedi » ajoutée, à 5 étoiles. Enfant 2 la voit.");
    bouton(message, "Annuler")?.click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/envie_proposee/archiver",
      envie_proposee_id: "pizza",
      version: 1,
      archive: true,
    });
    // L'annulation refusée se dit par un message.
    connexion.rejeter({ code: "version_conflict", message: "Modifiée entre-temps." });
    await stabiliser(panneau);
    expect(texte(racine.querySelector("kf-notifications"))).toContain("Modifiée entre-temps.");
  });

  it("feuille : « Annuler », Échap et « Fermer » la ferment sans rien envoyer", async () => {
    const monte = await telephone();
    const ecran = await ouvrirEnvies(monte);
    const ouvrir = async () => {
      (ecran.querySelector(".ajouter-envie-flottant") as HTMLButtonElement).click();
      await stabiliser(monte.panneau);
      return monte.racine.querySelector("kf-envies-parents dialog.feuille-envie") as HTMLDialogElement;
    };
    bouton(await ouvrir(), "Fermer")?.click();
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector("dialog.feuille-envie")).toBeNull();
    (await ouvrir()).dispatchEvent(new Event("cancel", { cancelable: true }));
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector("dialog.feuille-envie")).toBeNull();
    bouton((await ouvrir()).querySelector(".boutons-envie") as HTMLElement, "Annuler")?.click();
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector("dialog.feuille-envie")).toBeNull();
    expect(monte.connexion.commandes().filter((c) => String(c.type).includes("envie_proposee"))).toEqual([]);
  });

  it("anglais : « Wishes », « To answer »", async () => {
    const monte = await telephone({ reglages: { langue: "en" } });
    const ecran = await ouvrirEnvies(monte);
    expect(texte(ecran.querySelector("h1"))).toBe("Wishes");
    expect(ecran.querySelector(".a-repondre .nombre")?.getAttribute("aria-label")).toBe("1 wish to answer");
  });
});
