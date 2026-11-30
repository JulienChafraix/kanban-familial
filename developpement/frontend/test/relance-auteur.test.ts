// CA26, CA21 (lot P2-b) : relance échue, auteur système, client.
import { afterEach, describe, expect, it } from "vitest";
import type { ObservateurClient } from "../src/api/client.ts";
import { ClientKanban } from "../src/api/client.ts";
import { relanceEchue } from "../src/etat/temps.ts";
import { vueGlobale } from "../src/etat/vues.ts";
import { instantane, PARENT_A, ticket } from "./outils/donnees.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { carte, monterPanneau, nettoyer, stabiliser, texte } from "./outils/monter.ts";

afterEach(nettoyer);

const MAINTENANT = new Date(2026, 11, 10, 9, 0);

describe("relance échue (CA26)", () => {
  it("drapeau du serveur, ou date aujourd'hui ou passée", () => {
    const attente = (relance_le: string | null, relance_faite?: boolean) =>
      ticket({ statut: "en_attente", attente: { motif: "m", relance_le, relance_faite } });
    expect(relanceEchue(attente("2026-12-11"), MAINTENANT)).toBe(false);
    expect(relanceEchue(attente("2026-12-10"), MAINTENANT)).toBe(true);
    expect(relanceEchue(attente("2026-12-01"), MAINTENANT)).toBe(true);
    expect(relanceEchue(attente("2026-12-11", true), MAINTENANT)).toBe(true);
    expect(relanceEchue(attente(null), MAINTENANT)).toBe(false);
    expect(relanceEchue(ticket({ statut: "a_faire" }), MAINTENANT)).toBe(false);
  });

  it("la carte affiche « à relancer depuis le … » au lieu de « relance le … »", async () => {
    const echu = ticket({
      id: "echu",
      statut: "en_attente",
      attente: { motif: "Plombier", relance_le: "2026-11-02", relance_faite: true },
    });
    const futur = ticket({
      id: "futur",
      statut: "en_attente",
      attente: { motif: "Devis", relance_le: "2099-12-04" },
    });
    const { panneau, racine } = await monterPanneau({ instantane: instantane({ tickets: [echu, futur] }) });
    panneau["_vue"] = vueGlobale();
    await stabiliser(panneau);
    const carteEchue = carte(racine, "echu") as HTMLElement;
    expect(texte(carteEchue.querySelector(".attente"))).toBe("Plombier");
    expect(texte(carteEchue.querySelector(".relance-echue"))).toBe("à relancer depuis le 2 nov.");
    const carteFuture = carte(racine, "futur") as HTMLElement;
    expect(carteFuture.querySelector(".relance-echue")).toBeNull();
    expect(texte(carteFuture.querySelector(".attente"))).toBe("Devis · relance le 4 déc.");
  });

  it("l'aperçu met la relance échue en évidence", async () => {
    const echu = ticket({
      id: "echu",
      statut: "en_attente",
      attente: { motif: "Plombier", relance_le: "2026-11-02", relance_faite: true },
    });
    const { panneau, racine } = await monterPanneau({ instantane: instantane({ tickets: [echu] }) });
    panneau["_apercu"] = "echu";
    await stabiliser(panneau);
    const dd = racine.querySelector("kf-apercu dd.relance-echue");
    expect(texte(dd)).toBe("2 nov. · à relancer");
  });
});

describe("auteur système (CA26, CA9)", () => {
  const linge = ticket({ id: "linge", titre: "Étendre le linge", cree_par: null, cree_par_systeme: true });

  it("l'aperçu affiche « Créé par une automatisation »", async () => {
    const { panneau, racine } = await monterPanneau({ instantane: instantane({ tickets: [linge] }) });
    panneau["_apercu"] = "linge";
    await stabiliser(panneau);
    expect(texte(racine.querySelector("kf-apercu .historique"))).toContain("Créé par une automatisation");
  });

  it("la fiche aussi ; un ticket d'un membre garde son auteur", async () => {
    const autre = ticket({ id: "autre", cree_par: PARENT_A });
    const { panneau, racine } = await monterPanneau({ instantane: instantane({ tickets: [linge, autre] }) });
    panneau._ouvrirTicket("linge");
    await stabiliser(panneau);
    expect(texte(racine.querySelector("kf-fiche .historique"))).toMatch(/^Créé par une automatisation le /);
    panneau["_fiche"] = null;
    await stabiliser(panneau);
    panneau._ouvrirTicket("autre");
    await stabiliser(panneau);
    expect(texte(racine.querySelector("kf-fiche .historique"))).toMatch(/^Créé par Parent A le /);
  });
});

describe("client : notifications (CA21)", () => {
  const observateur: ObservateurClient = {
    surEtat: () => undefined,
    surInstantane: () => undefined,
    surChangements: () => undefined,
    surMoi: () => undefined,
    surTicket: () => undefined,
  };

  it("destinataires et test : sans au_nom_de, résultat non appliqué à l'état", async () => {
    const c = new FausseConnexion();
    c.reponses["kanban_familial/notifications/destinataires"] = () => ({
      destinataires: [{ membre_id: PARENT_A, cibles: [], notifications_coupees: ["idee"] }],
    });
    c.reponses["kanban_familial/notifications/tester"] = () => ({ envoyees: ["notify.x"], erreurs: [] });
    const client = new ClientKanban(c, { ...observateur, surTicket: () => { throw new Error("appliqué"); } });
    client.auNomDe = "enfant_1";
    expect(await client.destinatairesNotifications()).toEqual([
      { membre_id: PARENT_A, cibles: [], notifications_coupees: ["idee"] },
    ]);
    expect(await client.testerNotification(PARENT_A)).toEqual({ envoyees: ["notify.x"], erreurs: [] });
    expect(c.envoyes).toEqual([
      { type: "kanban_familial/notifications/destinataires" },
      { type: "kanban_familial/notifications/tester", membre_id: PARENT_A },
    ]);
  });
});
