// CA16 (P3-b) : commandes du client pour les envies et les étoiles ; erreur etoiles_insuffisantes.
import { describe, expect, it, vi } from "vitest";
import type { ObservateurClient } from "../src/api/client.ts";
import { ClientKanban } from "../src/api/client.ts";
import { manqueErreur, traduireErreur } from "../src/api/erreurs.ts";
import { ENFANT_1, ticket } from "./outils/donnees.ts";
import { compte, mouvement } from "./outils/etoiles.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";

function client(auNomDe: string | null = null) {
  const connexion = new FausseConnexion();
  const obs = {
    surEtat: vi.fn(),
    surInstantane: vi.fn(),
    surChangements: vi.fn(),
    surMoi: vi.fn(),
    surTicket: vi.fn(),
  } satisfies ObservateurClient;
  const c = new ClientKanban(connexion, obs);
  c.auNomDe = auNomDe;
  return { c, connexion, obs };
}

describe("client : envies et étoiles (CA16)", () => {
  it("envie/proposer : au nom de l'enfant, ticket appliqué, compte rendu", async () => {
    const { c, connexion, obs } = client(ENFANT_1);
    const t = ticket({ statut: "idee", envie: { membre: ENFANT_1, prix: 5, etat: "reservee" } });
    connexion.reponses["kanban_familial/envie/proposer"] = () => ({ ticket: t, etoiles: compte(ENFANT_1, { disponible: 4, reserve: 5 }) });
    const r = await c.proposerEnvie({ titre: "Choisir le dessert", picto: "🍨", projet: "quotidien" });
    expect(connexion.envoyes.at(-1)).toEqual({
      type: "kanban_familial/envie/proposer",
      titre: "Choisir le dessert",
      picto: "🍨",
      projet: "quotidien",
      au_nom_de: ENFANT_1,
    });
    expect(obs.surTicket).toHaveBeenCalledWith(t);
    expect(r.etoiles.reserve).toBe(5);
  });

  it("etoiles/corriger : montant signé, motif seulement s'il est donné", async () => {
    const { c, connexion } = client();
    connexion.reponses["kanban_familial/etoiles/corriger"] = () => ({ etoiles: compte(ENFANT_1, { disponible: 7 }) });
    expect((await c.corrigerEtoiles(ENFANT_1, -2, "anniversaire")).disponible).toBe(7);
    expect(connexion.envoyes.at(-1)).toEqual({
      type: "kanban_familial/etoiles/corriger",
      membre_id: ENFANT_1,
      montant: -2,
      motif: "anniversaire",
    });
    await c.corrigerEtoiles(ENFANT_1, 3, "");
    expect(connexion.envoyes.at(-1)).toEqual({ type: "kanban_familial/etoiles/corriger", membre_id: ENFANT_1, montant: 3 });
  });

  it("etoiles/journal : membre et limite ; ticket/assigner : assignés et groupe", async () => {
    const { c, connexion } = client();
    connexion.reponses["kanban_familial/etoiles/journal"] = () => ({ mouvements: [mouvement()] });
    expect(await c.journalEtoiles(ENFANT_1, 20)).toHaveLength(1);
    expect(connexion.envoyes.at(-1)).toEqual({ type: "kanban_familial/etoiles/journal", membre_id: ENFANT_1, limite: 20 });
    const t = ticket({ id: "g", groupe: "enfants" });
    connexion.reponses["kanban_familial/ticket/assigner"] = () => ({ ticket: { ...t, assignes: [ENFANT_1], version: 2 } });
    await c.assigner(t, [ENFANT_1], "enfants");
    expect(connexion.envoyes.at(-1)).toEqual({
      type: "kanban_familial/ticket/assigner",
      ticket_id: "g",
      version: 1,
      assignes: [ENFANT_1],
      groupe: "enfants",
    });
  });

  it("etoiles_insuffisantes : manque lu au premier niveau ou dans la forme imbriquée", () => {
    const erreur = { code: "etoiles_insuffisantes", message: "Il manque 2 étoiles.", manque: 2 };
    expect(manqueErreur(erreur)).toBe(2);
    expect(manqueErreur({ type: "result", success: false, error: erreur })).toBe(2);
    expect(manqueErreur({ code: "conflict", manque: 2 })).toBeNull();
    expect(manqueErreur({ code: "etoiles_insuffisantes", manque: "2" })).toBeNull();
    expect(traduireErreur(erreur).texte).toBe("Il manque 2 étoiles.");
  });
});
