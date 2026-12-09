// CA23 et CA13 (P3-g) : marque « à vérifier » des cartes dans les trois vues,
// Valider / Pas encore de la fiche, carte « à refaire » avec le mot du parent,
// et les tickets à vérifier gardés visibles dans Fait.
import { afterEach, describe, expect, it } from "vitest";
import type { Membre, Moi, Ticket } from "../src/api/types.ts";
import { vueGlobale, vueGroupe, vueProjet } from "../src/etat/vues.ts";
import { ENFANT_1, ENFANT_2, instantane, membres, MOI_ENFANT, MOI_PARENT, PARENT_A, ticket } from "./outils/donnees.ts";
import { fiche } from "./outils/fiche.ts";
import { bouton, carte, monterPanneau, nettoyer, stabiliser, texte } from "./outils/monter.ts";

afterEach(nettoyer);

const DEPUIS = new Date(Date.now() - 60_000).toISOString();

function soumis(): Membre[] {
  return membres().map((m) => (m.id === ENFANT_1 ? { ...m, coups_de_main_a_verifier: true } : m));
}

const aVerifier = (champs: Partial<Ticket> = {}): Ticket =>
  ticket({
    id: "table",
    titre: "Mettre la table",
    statut: "fait",
    projet: "quotidien",
    nature: "coup_de_main",
    assignes: [ENFANT_1],
    fait_le: DEPUIS,
    verification: { etat: "a_verifier", id: "v1", enfants: [ENFANT_1], depuis: DEPUIS },
    ...champs,
  });

const refuse = (mot: string | null = "Il manque les verres", par: string | null = PARENT_A): Ticket =>
  ticket({
    id: "linge",
    titre: "Ranger son linge",
    statut: "a_faire",
    projet: "quotidien",
    nature: "coup_de_main",
    assignes: [ENFANT_1],
    verification: { etat: "refusee", par, le: DEPUIS, mot },
  });

async function monter(tickets: Ticket[], moi: Moi = MOI_PARENT) {
  return monterPanneau({ instantane: instantane({ moi, membres: soumis(), tickets }) });
}

describe("marque « à vérifier » (CA23)", () => {
  it.each([
    ["globale", vueGlobale()],
    ["projet", vueProjet("quotidien")],
    ["personne", vueGroupe("enfants")],
  ])("vue %s : étoile grise en pointillés et sablier, à la place de l'étoile dorée", async (_nom, vue) => {
    const monte = await monter([aVerifier(), aVerifier({ id: "autre", titre: "Autre", verification: null })]);
    monte.panneau["_vue"] = vue;
    await stabiliser(monte.panneau);
    const c = carte(monte.racine, "table") as HTMLElement;
    expect(c.classList.contains("a-verifier")).toBe(true);
    const marque = c.querySelector(".marque-verifier") as HTMLElement;
    expect(marque.getAttribute("role")).toBe("img");
    expect(marque.getAttribute("aria-label")).toBe("À vérifier : l'étoile attend un parent");
    expect(marque.querySelector(".etoile-attente-svg")).not.toBeNull();
    expect(c.querySelector(".etoile")).toBeNull();
    // Un coup de main validé garde l'étoile dorée.
    const autre = carte(monte.racine, "autre") as HTMLElement;
    expect(autre.querySelector(".etoile")).not.toBeNull();
    expect(autre.querySelector(".marque-verifier")).toBeNull();
  });

  it("carte « à refaire » : badge, mot du parent et son avatar", async () => {
    const monte = await monter([refuse()]);
    monte.panneau["_vue"] = vueGlobale();
    await stabiliser(monte.panneau);
    const c = carte(monte.racine, "linge") as HTMLElement;
    expect(c.classList.contains("a-refaire")).toBe(true);
    expect(texte(c.querySelector(".badge-a-refaire"))).toBe("à refaire");
    const mot = c.querySelector(".mot-parent") as HTMLElement;
    expect(mot.getAttribute("role")).toBe("note");
    expect(mot.getAttribute("aria-label")).toBe("Mot de Parent A : Il manque les verres");
    expect(texte(mot.querySelector(".bulle-mot"))).toBe("Il manque les verres");
    expect(mot.querySelector("kf-avatar")).not.toBeNull();
  });

  it("refus sans mot : le badge seul ; parent inconnu : « Mot d'un parent »", async () => {
    const monte = await monter([refuse(null), { ...refuse("Encore", null), id: "b" }]);
    monte.panneau["_vue"] = vueGlobale();
    await stabiliser(monte.panneau);
    const sansMot = carte(monte.racine, "linge") as HTMLElement;
    expect(texte(sansMot.querySelector(".badge-a-refaire"))).toBe("à refaire");
    expect(sansMot.querySelector(".mot-parent")).toBeNull();
    expect(carte(monte.racine, "b")?.querySelector(".mot-parent")?.getAttribute("aria-label")).toBe(
      "Mot d'un parent : Encore",
    );
  });

  it("CA13 : un ticket à vérifier reste dans Fait au-delà des jours visibles", async () => {
    const vieux = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const monte = await monter([
      aVerifier({ fait_le: vieux }),
      aVerifier({ id: "ancien", titre: "Ancien", fait_le: vieux, verification: null }),
    ]);
    monte.panneau["_vue"] = vueGlobale();
    await stabiliser(monte.panneau);
    expect(carte(monte.racine, "table")).not.toBeNull();
    expect(carte(monte.racine, "ancien")).toBeNull();
  });
});

describe("fiche (CA23)", () => {
  async function ouvrirFiche(tickets: Ticket[], id: string, moi: Moi = MOI_PARENT) {
    const monte = await monter(tickets, moi);
    monte.panneau["_vue"] = vueGlobale();
    monte.panneau._ouvrirTicket(id);
    await stabiliser(monte.panneau);
    return monte;
  }

  it("parent : bandeau, Valider envoie ticket/verifier et ferme la fiche", async () => {
    const monte = await ouvrirFiche([aVerifier()], "table");
    const bandeau = fiche(monte.racine).querySelector(".bandeau-verifier") as HTMLElement;
    expect(texte(bandeau)).toContain("Coup de main à vérifier");
    expect(texte(bandeau)).toContain("Enfant 1 a fini ce coup de main. L'étoile arrive quand vous validez.");
    bouton(bandeau, "Valider")?.click();
    await stabiliser(monte.panneau);
    expect(monte.connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/ticket/verifier",
      ticket_id: "table",
      version: 1,
      decision: "valider",
    });
    expect(monte.racine.querySelector("kf-fiche")).toBeNull();
  });

  it("parent : « Pas encore » ferme la fiche et ouvre le formulaire du mot", async () => {
    const monte = await ouvrirFiche([aVerifier()], "table");
    bouton(fiche(monte.racine).querySelector(".bandeau-verifier") as HTMLElement, "Pas encore")?.click();
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector("kf-fiche")).toBeNull();
    expect(monte.racine.querySelector('kf-coups-a-verifier .ligne-verifier[data-ticket="table"] textarea')).not.toBeNull();
  });

  it("enfant : l'aperçu, sans bouton de vérification", async () => {
    const monte = await ouvrirFiche([aVerifier()], "table", MOI_ENFANT);
    expect(monte.racine.querySelector("kf-fiche")).toBeNull();
    expect(bouton(monte.racine, "Valider")).toBeUndefined();
  });

  it("parent en mode enfants : l'aperçu, sans fiche ni bouton de vérification (relecture, I1)", async () => {
    const monte = await monterPanneau({
      instantane: instantane({ moi: MOI_PARENT, membres: soumis(), tickets: [aVerifier()] }),
      modeEnfants: "allume",
    });
    monte.panneau._ouvrirTicket("table");
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector("kf-fiche")).toBeNull();
    expect(monte.racine.querySelector("kf-apercu")).not.toBeNull();
    expect(bouton(monte.racine, "Valider")).toBeUndefined();
  });

  it("fiche déjà ouverte quand le mode enfants s'allume : le bandeau perd ses boutons", async () => {
    const monte = await ouvrirFiche([aVerifier()], "table");
    expect(fiche(monte.racine).querySelector(".bandeau-verifier button")).not.toBeNull();
    monte.panneau._basculerModeEnfants();
    await stabiliser(monte.panneau);
    const bandeau = fiche(monte.racine).querySelector(".bandeau-verifier") as HTMLElement;
    expect(bandeau).not.toBeNull();
    expect(bandeau.querySelector("button")).toBeNull();
  });

  it("ticket refusé : le mot du parent dans la fiche", async () => {
    const monte = await ouvrirFiche([refuse(), { ...refuse(null, null), id: "b" }], "linge");
    const bandeau = fiche(monte.racine).querySelector(".bandeau-refus") as HTMLElement;
    expect(texte(bandeau)).toBe("à refaire · « Pas encore », a dit Parent A. Il manque les verres");
    nettoyer();
    const autre = await ouvrirFiche([{ ...refuse(null, null), id: "b" }], "b");
    expect(texte(fiche(autre.racine).querySelector(".bandeau-refus"))).toBe("à refaire · « Pas encore », a dit un parent.");
  });

  it("ticket sans vérification : aucun bandeau", async () => {
    const monte = await ouvrirFiche([aVerifier({ verification: null }), ticket({ id: "x", assignes: [ENFANT_2] })], "table");
    expect(fiche(monte.racine).querySelector(".bandeau-verifier, .bandeau-refus")).toBeNull();
  });
});
