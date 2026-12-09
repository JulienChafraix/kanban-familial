// P3-h : commandes du client pour les envies proposées (analyse 5.2) ;
// envie/proposer avec le seul identifiant de l'envie (CA10).
import { describe, expect, it, vi } from "vitest";
import type { ObservateurClient } from "../src/api/client.ts";
import { ClientKanban } from "../src/api/client.ts";
import { ordonnerEnviesProposees } from "../src/api/envies.ts";
import { ENFANT_1, ENFANT_2, envieProposee, ticket } from "./outils/donnees.ts";
import { compte } from "./outils/etoiles.ts";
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

describe("client : envies proposées (P3-h)", () => {
  it("envie/proposer avec envie_proposee_id : ni titre, ni picto, ni prix", async () => {
    const { c, connexion, obs } = client(ENFANT_1);
    const t = ticket({ statut: "idee", envie: { membre: ENFANT_1, prix: 5, etat: "reservee", proposee: "dessert" } });
    connexion.reponses["kanban_familial/envie/proposer"] = () => ({ ticket: t, etoiles: compte(ENFANT_1) });
    await c.proposerEnvie({ envie_proposee_id: "dessert", projet: "quotidien" });
    expect(connexion.envoyes.at(-1)).toEqual({
      type: "kanban_familial/envie/proposer",
      envie_proposee_id: "dessert",
      projet: "quotidien",
      au_nom_de: ENFANT_1,
    });
    expect(obs.surTicket).toHaveBeenCalledWith(t);
  });

  it("créer, modifier, archiver, rétablir, ordonner", async () => {
    const { c, connexion } = client();
    const e = envieProposee();
    for (const nom of ["creer", "modifier", "archiver"]) {
      connexion.reponses[`kanban_familial/envie_proposee/${nom}`] = () => ({ envie_proposee: e });
    }
    connexion.reponses["kanban_familial/envie_proposee/ordonner"] = () => ({ envies_proposees: [e] });
    const champs = {
      titre: "Choisir le dessert",
      picto: "🍨",
      prix: 5,
      pour: "certains" as const,
      enfants: [ENFANT_2],
      une_seule_fois: true,
    };
    expect(await c.creerEnvieProposee(champs)).toBe(e);
    expect(connexion.envoyes.at(-1)).toEqual({ type: "kanban_familial/envie_proposee/creer", ...champs });
    expect(await c.modifierEnvieProposee("dessert", 2, { prix: 6 })).toBe(e);
    expect(connexion.envoyes.at(-1)).toEqual({
      type: "kanban_familial/envie_proposee/modifier",
      envie_proposee_id: "dessert",
      version: 2,
      prix: 6,
    });
    await c.archiverEnvieProposee("dessert", 3);
    expect(connexion.envoyes.at(-1)).toMatchObject({ archive: true, version: 3 });
    await c.archiverEnvieProposee("dessert", 4, false);
    expect(connexion.envoyes.at(-1)).toEqual({
      type: "kanban_familial/envie_proposee/archiver",
      envie_proposee_id: "dessert",
      version: 4,
      archive: false,
    });
    expect(await c.ordonnerEnviesProposees(["parc", "dessert"])).toEqual([e]);
    expect(connexion.envoyes.at(-1)).toEqual({ type: "kanban_familial/envie_proposee/ordonner", ids: ["parc", "dessert"] });
  });

  it("ordonner : réponse sans liste, liste vide", async () => {
    expect(await ordonnerEnviesProposees(() => Promise.resolve(null), ["a"])).toEqual([]);
    expect(await ordonnerEnviesProposees(() => Promise.resolve({}), ["a"])).toEqual([]);
  });
});
