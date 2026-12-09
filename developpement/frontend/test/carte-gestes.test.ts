// Lot P3-c, CA14 : gestes et droits dans la carte murale (matrice 3.8).
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Moi, Ticket } from "../src/api/types.ts";
import { ENFANT_1, ENFANT_2, MOI_ADMIN, MOI_ECRAN, MOI_ENFANT, MOI_LECTEUR, MOI_PARENT, ticket } from "./outils/donnees.ts";
import { placerTableau, pointeur } from "./outils/glisser.ts";
import { bouton, carte as carteTicket, nettoyer, stabiliser, stabiliserFaux, texte, tous } from "./outils/monter.ts";
import { monterCarte } from "./outils/monter-carte.ts";
import { carteEnfant } from "./outils/enfants.ts";

afterEach(() => {
  nettoyer();
  vi.useRealTimers();
});

const CLASSIQUE = { vue: "globale", mode_enfants: "non" };
const ENFANTS = { mode_enfants: "oui", disposition_enfants: "couloirs" };

/** Glissement au doigt (appui long de 300 ms), avec une horloge simulée. */
async function glisserAuDoigt(
  carte: HTMLElement,
  racine: ShadowRoot,
  id: string,
  zone: string,
): Promise<void> {
  const centres = placerTableau(racine);
  const el = carteTicket(racine, id) as HTMLElement;
  const r = el.getBoundingClientRect();
  el.dispatchEvent(pointeur("pointerdown", r.left + 5, r.top + 5, { pointerType: "touch" }));
  vi.advanceTimersByTime(300);
  await stabiliserFaux(carte);
  window.dispatchEvent(pointeur("pointermove", centres[zone].x, centres[zone].y, { pointerType: "touch" }));
  window.dispatchEvent(pointeur("pointerup", centres[zone].x, centres[zone].y, { pointerType: "touch" }));
  await stabiliserFaux(carte);
}

async function monterGlisser(moi: Moi, tickets: Ticket[], enfant?: string, preview = false) {
  vi.useFakeTimers({ shouldAdvanceTime: false });
  return monterCarte({ moi, tickets, config: CLASSIQUE, fauxTemps: true, enfant, preview });
}

describe("glisser au doigt (CA14)", () => {
  it("écran partagé, enfant choisi : ses tickets, zones permises, au_nom_de", async () => {
    const a = ticket({ id: "a", statut: "a_faire", assignes: [ENFANT_1] });
    const { carte, racine, connexion } = await monterGlisser(MOI_ECRAN, [a], ENFANT_1);
    await glisserAuDoigt(carte, racine, "a", ":en_cours");
    expect(connexion.commandes()).toEqual([
      { type: "kanban_familial/ticket/deplacer", ticket_id: "a", version: 1, statut: "en_cours", au_nom_de: ENFANT_1, mode_enfants: true },
    ]);
  });

  it("zone interdite (Idées pour un enfant) : rien n'est envoyé", async () => {
    const a = ticket({ id: "a", statut: "a_faire", assignes: [ENFANT_1] });
    const { carte, racine, connexion } = await monterGlisser(MOI_ECRAN, [a], ENFANT_1);
    await glisserAuDoigt(carte, racine, "a", ":idee");
    expect(connexion.commandes()).toEqual([]);
  });

  it("le ticket d'un autre enfant ne se glisse pas", async () => {
    const b = ticket({ id: "b", statut: "a_faire", assignes: [ENFANT_2] });
    const { carte, racine, connexion } = await monterGlisser(MOI_ECRAN, [b], ENFANT_1);
    expect(carteTicket(racine, "b")?.hasAttribute("data-glisser")).toBe(false);
    await glisserAuDoigt(carte, racine, "b", ":en_cours");
    expect(connexion.commandes()).toEqual([]);
  });

  it("parent : tout, sans au_nom_de", async () => {
    const b = ticket({ id: "b", statut: "a_faire", assignes: [ENFANT_2] });
    const { carte, racine, connexion } = await monterGlisser(MOI_PARENT, [b]);
    await glisserAuDoigt(carte, racine, "b", ":fait");
    expect(connexion.commandes()).toEqual([
      // P3-g : même un parent, sur la carte murale, envoie mode_enfants (analyse 3.3, Q2).
      { type: "kanban_familial/ticket/deplacer", ticket_id: "b", version: 1, statut: "fait", mode_enfants: true },
    ]);
  });

  it("lecteur : aucune carte ne se glisse", async () => {
    const b = ticket({ id: "b", statut: "a_faire", assignes: [ENFANT_2] });
    const { carte, racine, connexion } = await monterGlisser(MOI_LECTEUR, [b]);
    expect(carteTicket(racine, "b")?.hasAttribute("data-glisser")).toBe(false);
    await glisserAuDoigt(carte, racine, "b", ":fait");
    expect(connexion.commandes()).toEqual([]);
  });

  it("aperçu de l'éditeur : aucun glissement ni dépôt", async () => {
    const b = ticket({ id: "b", statut: "a_faire", assignes: [ENFANT_2] });
    const { carte, racine, connexion } = await monterGlisser(MOI_PARENT, [b], undefined, true);
    await glisserAuDoigt(carte, racine, "b", ":fait");
    carte._deposer("b", { zone: { id: ":fait", statut: "fait", couloir: "", cartes: [] }, index: 0 } as never);
    await stabiliserFaux(carte);
    expect(connexion.commandes()).toEqual([]);
  });
});

describe("« C'est moi » (CA14)", () => {
  const groupe = () => ticket({ id: "g", statut: "a_faire", groupe: "enfants", assignes: [] });

  it("écran partagé : toucher X choisit X puis ticket/prendre au nom de X", async () => {
    const { carte, racine, connexion } = await monterCarte({ moi: MOI_ECRAN, tickets: [groupe()], config: ENFANTS, enfant: ENFANT_1 });
    (carteEnfant(racine, "g")?.querySelector(`.preneur[data-membre="${ENFANT_2}"]`) as HTMLButtonElement).click();
    await stabiliser(carte);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/ticket/prendre",
      ticket_id: "g",
      version: 1,
      au_nom_de: ENFANT_2,
    });
  });

  it("enfant lié : ticket/prendre pour lui seul", async () => {
    const { carte, racine, connexion } = await monterCarte({ moi: MOI_ENFANT, tickets: [groupe()], config: ENFANTS });
    const avatars = tous(carteEnfant(racine, "g") as HTMLElement, ".preneur");
    expect(avatars.map((a) => a.dataset.membre)).toEqual([ENFANT_1]);
    avatars[0].click();
    await stabiliser(carte);
    expect(connexion.commandes().at(-1)).toEqual({ type: "kanban_familial/ticket/prendre", ticket_id: "g", version: 1 });
  });

  it.each<[string, Moi]>([
    ["parent lié", MOI_PARENT],
    ["admin non lié", MOI_ADMIN],
  ])("%s : confie le ticket (ticket/assigner)", async (_n, moi) => {
    const { carte, racine, connexion } = await monterCarte({ moi, tickets: [groupe()], config: ENFANTS });
    (carteEnfant(racine, "g")?.querySelector(`.preneur[data-membre="${ENFANT_2}"]`) as HTMLButtonElement).click();
    await stabiliser(carte);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/ticket/assigner",
      ticket_id: "g",
      version: 1,
      assignes: [ENFANT_2],
      groupe: "enfants",
    });
  });

  it("lecteur et écran sans enfant choisi : aucun « C'est moi »", async () => {
    const lecteur = await monterCarte({ moi: MOI_LECTEUR, tickets: [groupe()], config: ENFANTS });
    expect(lecteur.racine.querySelector(".preneur")).toBeNull();
    nettoyer();
    const ecran = await monterCarte({ moi: MOI_ECRAN, tickets: [groupe()], config: ENFANTS });
    expect(ecran.racine.querySelector(".preneur")).toBeNull();
    expect(ecran.racine.querySelector(".qui-es-tu")).not.toBeNull();
  });

  it("classique : « C'est moi » de l'aperçu, au nom de l'enfant choisi", async () => {
    const { carte, racine, connexion } = await monterCarte({
      moi: MOI_ECRAN,
      tickets: [groupe()],
      config: { vue: "globale", mode_enfants: "non" },
      enfant: ENFANT_1,
    });
    carte._ouvrirTicket("g");
    await stabiliser(carte);
    const prendre = tous(racine.querySelector("kf-apercu") as Element, "button.primaire")[0];
    prendre.click();
    await stabiliser(carte);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/ticket/prendre",
      ticket_id: "g",
      version: 1,
      au_nom_de: ENFANT_1,
    });
  });
});

describe("boutons du mode enfants et refus (CA14)", () => {
  it("sur le seul couloir de l'enfant choisi, avec au_nom_de", async () => {
    const { carte, racine, connexion } = await monterCarte({
      moi: MOI_ECRAN,
      tickets: [ticket({ id: "a", statut: "a_faire", assignes: [ENFANT_1] }), ticket({ id: "b", statut: "a_faire", assignes: [ENFANT_2] })],
      config: ENFANTS,
      enfant: ENFANT_1,
    });
    expect(carteEnfant(racine, "b")?.querySelector(".action-enfant")).toBeNull();
    (carteEnfant(racine, "a")?.querySelector(".action-enfant") as HTMLButtonElement).click();
    await stabiliser(carte);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/ticket/deplacer",
      ticket_id: "a",
      version: 1,
      statut: "en_cours",
      au_nom_de: ENFANT_1,
      mode_enfants: true,
    });
  });

  it("refus limite_en_cours : le message doux de P3-b", async () => {
    const { carte, racine, connexion } = await monterCarte({
      moi: MOI_ECRAN,
      tickets: [ticket({ id: "a", statut: "a_faire", assignes: [ENFANT_1] })],
      config: ENFANTS,
      enfant: ENFANT_1,
    });
    (carteEnfant(racine, "a")?.querySelector(".action-enfant") as HTMLButtonElement).click();
    await stabiliser(carte);
    connexion.rejeter({ code: "limite_en_cours", message: "Limite atteinte : 3 tickets en cours au maximum." });
    await stabiliser(carte);
    const message = racine.querySelector(".notification") as HTMLElement;
    expect(message.classList.contains("douce")).toBe(true);
    expect(texte(message)).toContain("Termine d'abord une tâche");
  });

  it("autre refus : le message de P1-c", async () => {
    const { carte, racine, connexion } = await monterCarte({
      moi: MOI_ECRAN,
      tickets: [ticket({ id: "a", statut: "a_faire", assignes: [ENFANT_1] })],
      config: ENFANTS,
      enfant: ENFANT_1,
    });
    (carteEnfant(racine, "a")?.querySelector(".action-enfant") as HTMLButtonElement).click();
    await stabiliser(carte);
    connexion.rejeter({ code: "unauthorized", message: "Refusé" });
    await stabiliser(carte);
    const message = racine.querySelector(".notification") as HTMLElement;
    expect(message.classList.contains("douce")).toBe(false);
    expect(texte(message)).not.toBe("");
  });
});

describe("aperçu de l'éditeur : aucune écriture (CA14)", () => {
  it("boutons désactivés, actions de l'aperçu absentes, actions directes ignorées", async () => {
    const a = ticket({ id: "a", statut: "a_faire", assignes: [ENFANT_1] });
    const g = ticket({ id: "g", statut: "a_faire", groupe: "enfants", assignes: [] });
    const { carte, racine, connexion } = await monterCarte({
      moi: MOI_PARENT,
      tickets: [a, g],
      config: { mode_enfants: "oui" },
      preview: true,
    });
    for (const b of tous<HTMLButtonElement>(racine, ".action-enfant, .preneur")) {
      expect(b.disabled).toBe(true);
      b.click();
    }
    await stabiliser(carte);
    carte._ouvrirTicket("a");
    await stabiliser(carte);
    expect(racine.querySelector("kf-apercu")).not.toBeNull();
    expect(racine.querySelector("kf-apercu .deplacer-vers")).toBeNull();
    expect(bouton(racine.querySelector("kf-apercu") as Element, "Prendre")).toBeUndefined();
    // Une action remontée malgré tout (composant, console) n'envoie rien.
    for (const action of [
      { type: "deplacer", ticketId: "a", statut: "en_cours" },
      { type: "prendre", ticketId: "g" },
      { type: "prendre-pour", ticketId: "g", membreId: ENFANT_1 },
      { type: "rendre", ticketId: "a" },
      { type: "valider", ticketId: "a" },
      { type: "ecarter", ticketId: "a", confirme: true },
    ] as const) {
      carte["_agir"](action);
    }
    await expect(carte["_envoyerIdee"]({ titre: "x", picto: "🌳", projet: "maison", statut: "idee", assignes: [ENFANT_1] })).rejects.toMatchObject({
      code: "unauthorized",
    });
    await expect(carte["_envoyerEnvie"]({ titre: "x", picto: "🌳", projet: "maison" })).rejects.toMatchObject({
      code: "unauthorized",
    });
    await stabiliser(carte);
    expect(connexion.commandes()).toEqual([]);
  });

  it("hors aperçu, la même carte écrit", async () => {
    const a = ticket({ id: "a", statut: "a_faire", assignes: [ENFANT_1] });
    const { carte, connexion } = await monterCarte({ moi: MOI_PARENT, tickets: [a], config: { mode_enfants: "oui" } });
    carte["_agir"]({ type: "deplacer", ticketId: "a", statut: "en_cours" });
    await stabiliser(carte);
    expect(connexion.commandes()).toHaveLength(1);
  });
});
