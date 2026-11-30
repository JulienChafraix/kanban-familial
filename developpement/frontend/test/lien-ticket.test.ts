// CA25 (lot P2-b) : le lien d'une notification ouvre l'aperçu du ticket.
import { afterEach, describe, expect, it, vi } from "vitest";
import { instantane, MOI_LECTEUR, ticket } from "./outils/donnees.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { monterPanneau, nettoyer, stabiliser, texte } from "./outils/monter.ts";

afterEach(() => {
  nettoyer();
  vi.restoreAllMocks();
});

const LINGE = ticket({ id: "linge", titre: "Étendre le linge", cree_par: null, cree_par_systeme: true });

async function monterAvecRoute(path: string, options: { instantane?: boolean } = {}) {
  const connexion = new FausseConnexion();
  const remplacer = vi.spyOn(history, "replaceState");
  const evenements: Event[] = [];
  const ecouter = (e: Event) => evenements.push(e);
  window.addEventListener("location-changed", ecouter);
  const monte = await monterPanneau({ connexion });
  monte.panneau.route = { prefix: "/kanban-familial", path };
  await stabiliser(monte.panneau);
  if (options.instantane !== false) {
    connexion.emettreInstantane(instantane({ tickets: [LINGE] }));
    await stabiliser(monte.panneau);
  }
  window.removeEventListener("location-changed", ecouter);
  return { ...monte, connexion, remplacer, evenements };
}

describe("lien vers un ticket (CA25)", () => {
  it("ouvre l'aperçu après l'instantané, puis ramène l'URL au préfixe", async () => {
    const { panneau, racine, remplacer, evenements } = await monterAvecRoute("/ticket/linge");
    expect(racine.querySelector("kf-apercu")).not.toBeNull();
    expect(texte(racine.querySelector("kf-apercu h2"))).toBe("Étendre le linge");
    expect(remplacer).toHaveBeenCalledOnce();
    expect(remplacer.mock.calls[0][2]).toBe("/kanban-familial");
    expect(evenements).toHaveLength(1);
    expect((evenements[0] as CustomEvent).detail).toEqual({ replace: true });
    // Même chemin repassé par HA : rien n'est rouvert.
    panneau["_apercu"] = null;
    panneau.route = { prefix: "/kanban-familial", path: "/ticket/linge" };
    await stabiliser(panneau);
    expect(racine.querySelector("kf-apercu")).toBeNull();
    expect(remplacer).toHaveBeenCalledOnce();
  });

  it("rien avant l'instantané", async () => {
    const { panneau, racine, remplacer, connexion } = await monterAvecRoute("/ticket/linge", {
      instantane: false,
    });
    expect(racine.querySelector("kf-apercu")).toBeNull();
    expect(remplacer).not.toHaveBeenCalled();
    connexion.emettreInstantane(instantane({ tickets: [LINGE] }));
    await stabiliser(panneau);
    expect(racine.querySelector("kf-apercu")).not.toBeNull();
  });

  it("ticket absent : message « Ce ticket n'est plus sur le tableau. »", async () => {
    const { racine, remplacer } = await monterAvecRoute("/ticket/inconnu");
    expect(racine.querySelector("kf-apercu")).toBeNull();
    expect(texte(racine.querySelector("kf-notifications"))).toContain("Ce ticket n'est plus sur le tableau.");
    expect(remplacer).toHaveBeenCalledOnce();
  });

  it("un autre chemin ne fait rien ; un nouveau lien après le retour est traité", async () => {
    const { panneau, racine, remplacer } = await monterAvecRoute("/autre");
    expect(racine.querySelector("kf-apercu")).toBeNull();
    expect(remplacer).not.toHaveBeenCalled();
    panneau.route = { prefix: "/kanban-familial", path: "/ticket/linge" };
    await stabiliser(panneau);
    expect(racine.querySelector("kf-apercu")).not.toBeNull();
  });

  it("CL13 : un lecteur ouvre l'aperçu en lecture", async () => {
    const connexion = new FausseConnexion();
    const monte = await monterPanneau({ connexion });
    monte.panneau.route = { prefix: "/kanban-familial", path: "/ticket/linge" };
    connexion.emettreInstantane(instantane({ moi: MOI_LECTEUR, tickets: [LINGE] }));
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector("kf-apercu")).not.toBeNull();
  });
});
