// P3-m : colonnes et couloirs réduits, au bureau (CA10 à CA13, CA18).
import { afterEach, describe, expect, it } from "vitest";
import type { Moi, Reglages, Ticket } from "../src/api/types.ts";
import { STATUTS } from "../src/api/types.ts";
import { CLE_PANNEAUX } from "../src/etat/panneaux.ts";
import type { Vue } from "../src/etat/vues.ts";
import { vueGlobale, vueProjet } from "../src/etat/vues.ts";
import { ENFANT_1, ENFANT_2, instantane, MOI_ENFANT, PARENT_A, ticket } from "./outils/donnees.ts";
import { glisserSouris, placerTableau, pointeur } from "./outils/glisser.ts";
import { carte, monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

const DEPART = { x: 290, y: 80 };

async function monter(tickets: Ticket[], options: { moi?: Moi; vue?: Vue; reglages?: Partial<Reglages> } = {}) {
  const monte = await monterPanneau({
    instantane: instantane({ tickets, moi: options.moi, reglages: options.reglages }),
  });
  monte.panneau["_vue"] = options.vue ?? vueGlobale();
  await stabiliser(monte.panneau);
  const replier = (id: string) => monte.racine.querySelector(`[data-replier="${id}"]`) as HTMLButtonElement;
  const basculer = async (id: string) => {
    replier(id).click();
    await stabiliser(monte.panneau);
  };
  const colonne = (s: string) => monte.racine.querySelector(`.colonne[data-statut="${s}"]`) as HTMLElement;
  /** Glisse la carte « a » vers le centre d'une colonne. */
  const deposer = async (statut: string) => {
    const centres = placerTableau(monte.racine);
    glisserSouris(carte(monte.racine, "a") as HTMLElement, DEPART, centres[`:${statut}`]!);
    await stabiliser(monte.panneau);
  };
  return { ...monte, replier, basculer, colonne, deposer };
}

const a = (champs: Partial<Ticket> = {}) => ticket({ id: "a", titre: "A", assignes: [PARENT_A], ...champs });

describe("colonnes réduites", () => {
  it("bande de 52 px avec le nombre et le nom, sans carte (CA10)", async () => {
    const m = await monter([a(), ticket({ id: "b", statut: "fait", fait_le: new Date().toISOString() })]);
    const grille = m.racine.querySelector(".grille") as HTMLElement;
    expect(grille.style.gridTemplateColumns).toBe("repeat(5, minmax(180px, 1fr))");
    await m.basculer("colonne:fait");
    expect(grille.style.gridTemplateColumns.endsWith(" 52px")).toBe(true);
    const fait = m.colonne("fait");
    expect(fait.classList.contains("reduite")).toBe(true);
    expect(texte(fait.querySelector("h2"))).toBe("Fait 1");
    expect(m.replier("colonne:fait").title).toBe("Ouvrir la colonne Fait, 1 ticket");
    expect(fait.querySelector("[data-carte], .bouton-plus")).toBeNull();
    expect(fait.hasAttribute("data-defile")).toBe(false);
    expect(m.replier("colonne:a_faire").title).toBe("Réduire la colonne À faire");
  });

  it("les cinq colonnes peuvent être réduites (CA10)", async () => {
    const m = await monter([a()]);
    for (const s of STATUTS) await m.basculer(`colonne:${s}`);
    expect(tous(m.racine, ".colonne.reduite")).toHaveLength(5);
    expect(tous(m.racine, "[data-carte]")).toHaveLength(0);
    await m.basculer("colonne:a_faire");
    expect(carte(m.racine, "a")).not.toBeNull();
  });

  it("« + » reste à côté du bouton de repli (CA7)", async () => {
    const m = await monter([a()]);
    const plus = m.colonne("a_faire").querySelector(".bouton-plus") as HTMLButtonElement;
    expect(plus.closest("h2")).toBeNull();
    plus.click();
    await stabiliser(m.panneau);
    expect(m.racine.querySelector("kf-fiche")).not.toBeNull();
    expect(m.replier("colonne:a_faire").getAttribute("aria-expanded")).toBe("true");
  });

  it("dépôt sur la bande : en fin de colonne, qui reste réduite (CA11)", async () => {
    const m = await monter([a(), ticket({ id: "b", statut: "fait", fait_le: new Date().toISOString(), ordre: 7 })]);
    expect(m.colonne("fait").hasAttribute("data-onglet")).toBe(false);
    await m.basculer("colonne:fait");
    // C'est ce qui fait de la bande une zone « en fin de colonne », comme un onglet du téléphone.
    expect(m.colonne("fait").hasAttribute("data-onglet")).toBe(true);
    await m.deposer("fait");
    expect(m.connexion.commandes()).toEqual([
      { type: "kanban_familial/ticket/deplacer", ticket_id: "a", version: 1, statut: "fait" },
    ]);
    expect(m.colonne("fait").classList.contains("reduite")).toBe(true);
    expect(texte(m.replier("colonne:fait"))).toBe("Fait 2");
  });

  it("dépôt sur « En attente » réduite : le motif est demandé (CA11)", async () => {
    const m = await monter([a()]);
    await m.basculer("colonne:en_attente");
    await m.deposer("en_attente");
    expect(m.connexion.commandes()).toEqual([]);
    expect(m.racine.querySelector("kf-dialogue-attente")).not.toBeNull();
  });

  it("limite d'en-cours atteinte ou geste non permis : rien n'est envoyé (CA11)", async () => {
    const enCours = Array.from({ length: 3 }, () => ticket({ assignes: [ENFANT_1], statut: "en_cours" }));
    const m = await monter([a({ assignes: [ENFANT_1] }), ...enCours], { moi: MOI_ENFANT });
    await m.basculer("colonne:en_cours");
    expect(m.replier("colonne:en_cours").title).toContain("3");
    expect(m.replier("colonne:en_cours").title).not.toContain("Ouvrir");
    await m.deposer("en_cours");
    expect(m.connexion.commandes()).toEqual([]);
    await m.basculer("colonne:idee");
    await m.deposer("idee");
    expect(m.connexion.commandes()).toEqual([]);
  });

  it("basculer pendant un glissement l'arrête, sans rien envoyer (CA13)", async () => {
    const m = await monter([a()]);
    const centres = placerTableau(m.racine);
    (carte(m.racine, "a") as HTMLElement).dispatchEvent(pointeur("pointerdown", DEPART.x, DEPART.y));
    window.dispatchEvent(pointeur("pointermove", DEPART.x + 10, DEPART.y + 10));
    await stabiliser(m.panneau);
    expect(m.racine.querySelector(".fantome")).not.toBeNull();
    await m.basculer("colonne:en_cours");
    expect(m.racine.querySelector(".fantome")).toBeNull();
    const fin = centres[":fait"]!;
    window.dispatchEvent(pointeur("pointermove", fin.x, fin.y));
    window.dispatchEvent(pointeur("pointerup", fin.x, fin.y));
    await stabiliser(m.panneau);
    expect(m.connexion.commandes()).toEqual([]);
  });

  it("focus gardé en réduisant, puis en ouvrant (CA18)", async () => {
    const m = await monter([a()]);
    m.replier("colonne:fait").focus();
    await m.basculer("colonne:fait");
    expect(m.racine.activeElement).toBe(m.replier("colonne:fait"));
    await m.basculer("colonne:fait");
    expect(m.racine.activeElement).toBe(m.replier("colonne:fait"));
  });

  it("fiche fermée, colonne réduite entre-temps : focus sur la bande (CA18)", async () => {
    const m = await monter([a(), ticket({ id: "b", titre: "B", assignes: [PARENT_A] })]);
    m.panneau["_fiche"] = { mode: "edition", ticketId: "a" };
    await stabiliser(m.panneau);
    await m.basculer("colonne:a_faire");
    m.panneau["_fermerFiche"](m.panneau["_fiche"]!);
    await stabiliser(m.panneau);
    expect(m.racine.activeElement).toBe(m.replier("colonne:a_faire"));
  });

  it("fiche fermée, carte affichée : focus sur la carte, comme avant", async () => {
    const m = await monter([a()]);
    await m.basculer("colonne:fait");
    m.panneau["_fiche"] = { mode: "edition", ticketId: "a" };
    await stabiliser(m.panneau);
    m.panneau["_fermerFiche"](m.panneau["_fiche"]!);
    await stabiliser(m.panneau);
    expect(m.racine.activeElement).toBe(carte(m.racine, "a"));
  });
});

describe("couloirs réduits (CA12)", () => {
  const vueMaison = (): Vue => ({ ...vueProjet("maison"), regroupement: "personne" });

  it("le nombre de chaque colonne, « – » sans ticket, et aucune zone de dépôt", async () => {
    const m = await monter(
      [
        ticket({ id: "c", assignes: [ENFANT_1] }),
        ticket({ id: "d", assignes: [ENFANT_1] }),
        ticket({ id: "e", assignes: [ENFANT_2] }),
      ],
      { vue: vueMaison() },
    );
    const id = `couloir:projet:membre:${ENFANT_1}`;
    const b = m.replier(id);
    expect(b.getAttribute("aria-label")).toBe("Enfant 1");
    expect(b.title).toBe("Réduire le couloir Enfant 1");
    b.focus();
    await m.basculer(id);
    const couloir = m.replier(id).closest(".couloir") as HTMLElement;
    expect(tous(couloir, '.compte-couloir > [aria-hidden="true"]').map(texte)).toEqual(["–", "2", "–", "–", "–"]);
    expect(texte(couloir.querySelector(".compte-couloir .visuellement-cache"))).toBe("aucun ticket");
    expect(tous(couloir, '[role="cell"]')).toHaveLength(5);
    expect(couloir.querySelector("[data-zone], [data-carte]")).toBeNull();
    expect(m.replier(id).title).toBe("Ouvrir le couloir Enfant 1");
    expect(m.racine.activeElement).toBe(m.replier(id));
    // L'autre couloir n'a pas bougé.
    expect(carte(m.racine, "e")).not.toBeNull();
  });

  it("réduit dans « Par projet », ouvert dans « Mes tâches »", async () => {
    localStorage.setItem(
      CLE_PANNEAUX,
      JSON.stringify({ v: 1, choix: { [`couloir:projet:membre:${PARENT_A}`]: false } }),
    );
    const m = await monterPanneau({ instantane: instantane({ tickets: [a()] }) });
    expect(m.panneau["_vue"]?.type).toBe("personne");
    expect(carte(m.racine, "a")).not.toBeNull();
    m.panneau["_vue"] = vueMaison();
    await stabiliser(m.panneau);
    expect(
      m.racine.querySelector(`[data-replier="couloir:projet:membre:${PARENT_A}"]`)?.getAttribute("aria-expanded"),
    ).toBe("false");
    expect(carte(m.racine, "a")).toBeNull();
  });
});
