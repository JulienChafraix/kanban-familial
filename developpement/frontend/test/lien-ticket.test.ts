// CA25 (lot P2-b) : le lien d'une notification ouvre l'aperçu du ticket.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Moi } from "../src/api/types.ts";
import { instantane, MOI_ECRAN, MOI_ENFANT, MOI_LECTEUR, MOI_PARENT, ticket } from "./outils/donnees.ts";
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

// P3-c (CA11) : « Modifier dans le Kanban » de la carte murale.
describe("lien /ticket/<id>/modifier (P3-c, CA11)", () => {
  async function monterModifier(moi: Moi, path = "/ticket/linge/modifier") {
    const connexion = new FausseConnexion();
    const remplacer = vi.spyOn(history, "replaceState");
    const monte = await monterPanneau({ connexion });
    monte.panneau.route = { prefix: "/kanban-familial", path };
    connexion.emettreInstantane(instantane({ moi, tickets: [LINGE] }));
    await stabiliser(monte.panneau);
    return { ...monte, remplacer };
  }

  it("parent : la fiche en édition, puis l'URL revient au préfixe", async () => {
    const { racine, remplacer } = await monterModifier(MOI_PARENT);
    expect(racine.querySelector("kf-fiche")).not.toBeNull();
    expect((racine.querySelector("kf-fiche input[name=titre]") as HTMLInputElement).value).toBe("Étendre le linge");
    expect(racine.querySelector("kf-apercu")).toBeNull();
    expect(remplacer).toHaveBeenCalledOnce();
    expect(remplacer.mock.calls[0][2]).toBe("/kanban-familial");
  });

  it("barre finale tolérée, identifiant encodé", async () => {
    const t = ticket({ id: "a b", titre: "Espace" });
    const connexion = new FausseConnexion();
    const monte = await monterPanneau({ connexion });
    monte.panneau.route = { prefix: "/kanban-familial", path: "/ticket/a%20b/modifier/" };
    connexion.emettreInstantane(instantane({ tickets: [t] }));
    await stabiliser(monte.panneau);
    expect((monte.racine.querySelector("kf-fiche input[name=titre]") as HTMLInputElement).value).toBe("Espace");
  });

  it.each([
    ["enfant lié", MOI_ENFANT],
    ["écran partagé", MOI_ECRAN],
    ["lecteur", MOI_LECTEUR],
  ])("%s : l'aperçu, pas la fiche", async (_n, moi) => {
    const { panneau, racine, remplacer } = await monterModifier(moi);
    expect(racine.querySelector("kf-fiche")).toBeNull();
    expect(panneau["_fiche"]).toBeNull();
    expect(panneau["_apercu"]).toBe("linge");
    // Sur l'écran partagé, l'aperçu attend le choix d'un enfant (comme /ticket/<id>).
    if (moi.profil !== "ecran") expect(texte(racine.querySelector("kf-apercu h2"))).toBe("Étendre le linge");
    expect(remplacer).toHaveBeenCalledOnce();
  });

  it("/ticket/<id> ne change pas : l'aperçu, même pour un parent", async () => {
    const { racine } = await monterModifier(MOI_PARENT, "/ticket/linge");
    expect(racine.querySelector("kf-fiche")).toBeNull();
    expect(racine.querySelector("kf-apercu")).not.toBeNull();
  });

  it("un autre suffixe n'est pas un lien", async () => {
    const { racine, remplacer } = await monterModifier(MOI_PARENT, "/ticket/linge/supprimer");
    expect(racine.querySelector("kf-fiche")).toBeNull();
    expect(racine.querySelector("kf-apercu")).toBeNull();
    expect(remplacer).not.toHaveBeenCalled();
  });
});
