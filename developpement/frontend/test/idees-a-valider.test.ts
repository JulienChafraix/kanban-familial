// CA26 (P3-b) : écran « Idées à valider » des parents, et le bloc de « Mes tâches ».
import { afterEach, describe, expect, it } from "vitest";
import type { Ticket } from "../src/api/types.ts";
import { ENFANT_1, ENFANT_2, instantane, MOI_ENFANT, MOI_PARENT, ticket } from "./outils/donnees.ts";
import { bouton, monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

const idee = (): Ticket =>
  ticket({
    id: "cabane",
    titre: "Construire une cabane",
    statut: "idee",
    projet: "maison",
    picto: "🔨",
    cree_par: ENFANT_1,
    cree_le: "2026-11-28T10:00:00+00:00",
  });
const envie = (): Ticket =>
  ticket({
    id: "film",
    titre: "Choisir le film du vendredi",
    statut: "idee",
    projet: "quotidien",
    picto: "🎬",
    assignes: [ENFANT_2],
    cree_par: ENFANT_2,
    cree_le: "2026-11-29T10:00:00+00:00",
    envie: { membre: ENFANT_2, prix: 5, etat: "reservee" },
  });

async function aValider(options: { narrow?: boolean; tickets?: Ticket[] } = {}) {
  const monte = await monterPanneau({
    instantane: instantane({ moi: MOI_PARENT, tickets: options.tickets ?? [envie(), idee()] }),
    narrow: options.narrow,
  });
  return monte;
}

async function ouvrir(monte: Awaited<ReturnType<typeof aValider>>) {
  (monte.racine.querySelector("kf-entete .a-valider-entete") as HTMLButtonElement).click();
  await stabiliser(monte.panneau);
  return monte.racine.querySelector("kf-idees-a-valider") as HTMLElement;
}

function ligne(racine: ParentNode, id: string): HTMLElement {
  return racine.querySelector(`kf-idees-a-valider .ligne-valider-enfant[data-ticket="${id}"]`) as HTMLElement;
}

describe("« Idées à valider » (CA26)", () => {
  it("bouton « À valider » avec le nombre, pour les parents seulement, masqué à 0", async () => {
    const monte = await aValider();
    expect(texte(monte.racine.querySelector("kf-entete .a-valider-entete"))).toBe("À valider2");
    nettoyer();
    const vide = await aValider({ tickets: [] });
    expect(vide.racine.querySelector("kf-entete .a-valider-entete")).toBeNull();
    nettoyer();
    const enfant = await monterPanneau({ instantane: instantane({ moi: MOI_ENFANT, tickets: [idee()] }) });
    expect(enfant.racine.querySelector("kf-entete .a-valider-entete")).toBeNull();
  });

  it("une ligne par idée et par envie, la plus ancienne d'abord : auteur, picto, titre, projet", async () => {
    const monte = await aValider();
    const ecran = await ouvrir(monte);
    expect(texte(ecran.querySelector("h1"))).toBe("Idées à valider");
    expect(tous(ecran, ".ligne-valider-enfant").map((l) => l.getAttribute("data-ticket"))).toEqual(["cabane", "film"]);
    const i = ligne(monte.racine, "cabane");
    expect(texte(i.querySelector(".genre"))).toBe("Idée d'Enfant 1");
    expect(texte(i.querySelector(".picto-valider"))).toBe("🔨");
    expect(texte(i.querySelector(".mention"))).toBe("Maison");
    const e = ligne(monte.racine, "film");
    expect(texte(e.querySelector(".genre"))).toBe("Envie d'Enfant 2 · 5 étoiles");
    expect(texte(e)).toContain("5 étoiles seront prises dans la tirelire d'Enfant 2");
    expect(texte(e)).toContain("Les 5 étoiles reviennent à Enfant 2");
    expect(e.querySelector(".nature-valider")).toBeNull();
  });

  it("idée : « Valider » avec la nature (préremplie par le projet, modifiable)", async () => {
    const monte = await aValider();
    await ouvrir(monte);
    const i = ligne(monte.racine, "cabane");
    const groupe = i.querySelector(".nature-valider[role=radiogroup]") as HTMLElement;
    expect(groupe.getAttribute("aria-label")).toBe("Nature à la validation");
    expect(groupe.querySelector('[data-valeur="coup_de_main"]')?.getAttribute("aria-checked")).toBe("true");
    (groupe.querySelector('[data-valeur="obligatoire"]') as HTMLButtonElement).click();
    await stabiliser(monte.panneau);
    bouton(ligne(monte.racine, "cabane"), "Valider")?.click();
    await stabiliser(monte.panneau);
    expect(monte.connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/ticket/valider",
      ticket_id: "cabane",
      version: 1,
      nature: "obligatoire",
    });
  });

  it("idée : « Écarter » demande confirmation ; « Ouvrir » ouvre la fiche", async () => {
    const monte = await aValider();
    await ouvrir(monte);
    bouton(ligne(monte.racine, "cabane"), "Écarter")?.click();
    await stabiliser(monte.panneau);
    expect(monte.connexion.commandes()).toHaveLength(0);
    expect(monte.racine.querySelector("kf-confirmation")).not.toBeNull();
    bouton(monte.racine.querySelector("kf-confirmation") as Element, "Écarter")?.click();
    await stabiliser(monte.panneau);
    expect(monte.connexion.commandes().at(-1)).toMatchObject({ type: "kanban_familial/ticket/ecarter", ticket_id: "cabane" });
    bouton(ligne(monte.racine, "film"), "Ouvrir")?.click();
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector("kf-fiche")).not.toBeNull();
  });

  it("envie : « Oui » valide sans nature ; « Pas maintenant » l'écarte", async () => {
    const monte = await aValider();
    await ouvrir(monte);
    bouton(ligne(monte.racine, "film"), "Oui")?.click();
    await stabiliser(monte.panneau);
    expect(monte.connexion.commandes().at(-1)).toEqual({ type: "kanban_familial/ticket/valider", ticket_id: "film", version: 1 });
    monte.connexion.resoudre({ ticket: { ...envie(), version: 2 } });
    await stabiliser(monte.panneau);
    bouton(ligne(monte.racine, "film"), "Pas maintenant")?.click();
    await stabiliser(monte.panneau);
    // Relecture P3-b (mineur 2) : confirmation légère dans la ligne.
    bouton(ligne(monte.racine, "film"), "Oui, écarter")?.click();
    await stabiliser(monte.panneau);
    expect(monte.connexion.commandes().at(-1)).toEqual({ type: "kanban_familial/ticket/ecarter", ticket_id: "film", version: 2 });
    expect(monte.racine.querySelector("kf-confirmation")).toBeNull();
  });

  it("envie : « Pas maintenant » demande confirmation et rappelle les étoiles rendues ; « Annuler » ne l'écarte pas (relecture P3-b tour 1, mineur 2)", async () => {
    const monte = await aValider();
    await ouvrir(monte);
    const nb = monte.connexion.commandes().length;
    bouton(ligne(monte.racine, "film"), "Pas maintenant")?.click();
    await stabiliser(monte.panneau);
    expect(monte.connexion.commandes()).toHaveLength(nb);
    const confirmation = ligne(monte.racine, "film").querySelector("kf-confirmation-inline") as HTMLElement;
    expect(texte(confirmation.querySelector("p"))).toBe("Écarter cette envie ? Les 5 étoiles reviendront à Enfant 2.");
    expect(monte.racine.activeElement).toBe(bouton(confirmation, "Annuler"));
    bouton(confirmation, "Annuler")?.click();
    await stabiliser(monte.panneau);
    expect(ligne(monte.racine, "film").querySelector("kf-confirmation-inline")).toBeNull();
    expect(bouton(ligne(monte.racine, "film"), "Pas maintenant")).toBeDefined();
    expect(monte.connexion.commandes()).toHaveLength(nb);
    // Une envie déjà débitée (remise en Idées) : rien n'est rendu, et la phrase le dit.
    nettoyer();
    const debitee = await aValider({ tickets: [{ ...envie(), envie: { membre: ENFANT_2, prix: 1, etat: "debitee" } }] });
    await ouvrir(debitee);
    bouton(ligne(debitee.racine, "film"), "Pas maintenant")?.click();
    await stabiliser(debitee.panneau);
    expect(texte(ligne(debitee.racine, "film").querySelector("kf-confirmation-inline p"))).toBe("Écarter cette envie ?");
  });

  it("mise à jour par les événements ; « Rien à valider. » quand elle est vide", async () => {
    const monte = await aValider({ tickets: [idee()] });
    await ouvrir(monte);
    monte.connexion.emettreChangements([{ collection: "ticket", action: "cree", id: "film", objet: envie() }]);
    await stabiliser(monte.panneau);
    expect(tous(monte.racine, "kf-idees-a-valider .ligne-valider-enfant")).toHaveLength(2);
    monte.connexion.emettreChangements([
      { collection: "ticket", action: "modifie", id: "cabane", objet: { ...idee(), statut: "a_faire", version: 2 } },
      { collection: "ticket", action: "archive", id: "film", objet: { ...envie(), version: 2, archive_le: "2026-11-30T10:00:00+00:00" } },
    ]);
    await stabiliser(monte.panneau);
    expect(texte(monte.racine.querySelector("kf-idees-a-valider"))).toContain("Rien à valider.");
    expect(monte.racine.querySelector("kf-entete .a-valider-entete")).toBeNull();
  });

  it("le bloc « À valider » de « Mes tâches » reçoit les mêmes lignes", async () => {
    const monte = await aValider();
    const bloc = monte.racine.querySelector("kf-a-valider") as HTMLElement;
    expect(tous(bloc, ".ligne-valider-enfant").map((l) => l.getAttribute("data-ticket"))).toEqual(["cabane", "film"]);
    expect(bouton(bloc, "Pas maintenant")).toBeDefined();
  });

  it("utilisable au téléphone (390 × 844) : écran ouvert depuis l'en-tête", async () => {
    const monte = await aValider({ narrow: true });
    const ecran = await ouvrir(monte);
    expect(monte.racine.querySelector(".panneau")?.classList.contains("etroit")).toBe(true);
    expect(tous(ecran, ".ligne-valider-enfant")).toHaveLength(2);
    bouton(ecran, "Retour")?.click();
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector("kf-idees-a-valider")).toBeNull();
  });
});
