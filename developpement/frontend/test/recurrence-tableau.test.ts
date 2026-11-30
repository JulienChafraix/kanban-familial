// P3-a, CA17 et CA22 : état (recurrences), client (cinq méthodes), carte et aperçu.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ObservateurClient } from "../src/api/client.ts";
import { ClientKanban } from "../src/api/client.ts";
import type { ApercuRecurrence } from "../src/api/types.ts";
import { appliquerChangements, depuisInstantane } from "../src/etat/tableau.ts";
import { vueGlobale } from "../src/etat/vues.ts";
import { carteRecurrente, ENFANT_1, ENFANT_2, instantane, MOI_ENFANT, regle, ticket } from "./outils/donnees.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { carte, monterPanneau, nettoyer, stabiliser, texte } from "./outils/monter.ts";

afterEach(nettoyer);

describe("état : règles des tâches récurrentes", () => {
  it("depuis l'instantané (clé absente d'un serveur plus ancien : aucune règle)", () => {
    expect(depuisInstantane(instantane({ recurrences: [regle()] })).recurrences.get("poubelles")?.version).toBe(15);
    const { recurrences: _r, ...ancien } = instantane();
    expect(depuisInstantane(ancien).recurrences.size).toBe(0);
  });

  it("un changement plus récent est appliqué, un plus ancien ignoré ; suppression", () => {
    let etat = depuisInstantane(instantane({ recurrences: [regle()] }));
    etat = appliquerChangements(etat, [
      { collection: "recurrence", action: "modifie", id: "poubelles", objet: regle({ version: 16, derniere_occurrence: 16 }) },
    ]);
    expect(etat.recurrences.get("poubelles")?.derniere_occurrence).toBe(16);
    const avant = etat;
    etat = appliquerChangements(etat, [
      { collection: "recurrence", action: "modifie", id: "poubelles", objet: regle({ version: 15 }) },
    ]);
    expect(etat).toBe(avant);
    etat = appliquerChangements(etat, [
      { collection: "recurrence", action: "cree", id: "draps", objet: regle({ id: "draps", version: 1 }) },
      { collection: "recurrence", action: "supprime", id: "poubelles", objet: null },
    ]);
    expect([...etat.recurrences.keys()]).toEqual(["draps"]);
  });
});

describe("client : commandes recurrence/*", () => {
  function client() {
    const c = new FausseConnexion();
    const obs = {
      surEtat: vi.fn(),
      surInstantane: vi.fn(),
      surChangements: vi.fn(),
      surMoi: vi.fn(),
      surTicket: vi.fn(),
    } satisfies ObservateurClient;
    return { c, obs, k: new ClientKanban(c, obs) };
  }

  it("creer, modifier, activer, supprimer, apercu (sans au_nom_de pour la lecture)", async () => {
    const { c, obs, k } = client();
    k.auNomDe = "enfant_1";
    const carteN1 = carteRecurrente({ occurrence: 1 });
    const creer = k.creerRecurrence({ regle: "FREQ=DAILY" });
    c.resoudre({ recurrence: regle(), ticket: carteN1 });
    expect((await creer).ticket?.id).toBe("carte-15");
    // La carte renvoyée est appliquée, comme tout ticket.
    expect(obs.surTicket).toHaveBeenCalledWith(carteN1);
    const modifier = k.modifierRecurrence("poubelles", 15, { regle: "FREQ=WEEKLY;BYDAY=MO" });
    c.resoudre({ recurrence: regle({ version: 16 }), ticket: null });
    await modifier;
    const activer = k.activerRecurrence("poubelles", 16, false);
    c.resoudre({ recurrence: regle({ version: 17, active: false }), ticket: null });
    await activer;
    const supprimer = k.supprimerRecurrence("poubelles", 17);
    c.resoudre(null);
    await supprimer;
    const lecture = k.apercuRecurrence({ recurrence_id: "poubelles", nombre: 1 });
    c.resoudre({ prochaines: [], terminee: true, carte_ouverte: null, nb_faites: 0 });
    expect((await lecture).terminee).toBe(true);
    expect(c.envoyes).toEqual([
      { type: "kanban_familial/recurrence/creer", regle: "FREQ=DAILY", au_nom_de: "enfant_1" },
      {
        type: "kanban_familial/recurrence/modifier",
        recurrence_id: "poubelles",
        version: 15,
        regle: "FREQ=WEEKLY;BYDAY=MO",
        au_nom_de: "enfant_1",
      },
      { type: "kanban_familial/recurrence/activer", recurrence_id: "poubelles", version: 16, active: false, au_nom_de: "enfant_1" },
      { type: "kanban_familial/recurrence/supprimer", recurrence_id: "poubelles", version: 17, au_nom_de: "enfant_1" },
      { type: "kanban_familial/recurrence/apercu", recurrence_id: "poubelles", nombre: 1 },
    ]);
  });
});

describe("carte et aperçu d'une carte récurrente", () => {
  const apercuServeur: ApercuRecurrence = {
    prochaines: [{ occurrence: 16, date: "2026-12-03", heure: "20:00", assignes: [ENFANT_2], groupe: null, estimee: false }],
    terminee: false,
    carte_ouverte: "carte-15",
    nb_faites: 14,
  };

  async function monter(options: { regles?: ReturnType<typeof regle>[]; enfant?: boolean; reponse?: ApercuRecurrence } = {}) {
    const monte = await monterPanneau({
      instantane: instantane({
        moi: options.enfant ? MOI_ENFANT : undefined,
        tickets: [carteRecurrente(), ticket({ id: "simple", assignes: [ENFANT_1] })],
        recurrences: options.regles ?? [regle()],
      }),
    });
    monte.connexion.reponses["kanban_familial/recurrence/apercu"] = () => options.reponse ?? apercuServeur;
    monte.panneau["_vue"] = vueGlobale();
    await stabiliser(monte.panneau);
    return monte;
  }

  it("la carte porte le picto « Ticket récurrent », sans numéro ; une carte ordinaire n'en a pas", async () => {
    const { racine } = await monter();
    const picto = carte(racine, "carte-15")?.querySelector(".recurrent");
    expect(picto?.getAttribute("role")).toBe("img");
    expect(picto?.getAttribute("aria-label")).toBe("Ticket récurrent");
    expect(picto?.getAttribute("title")).toBe("Ticket récurrent");
    expect(texte(carte(racine, "carte-15"))).not.toMatch(/15/);
    expect(carte(racine, "simple")?.querySelector(".recurrent")).toBeNull();
  });

  it("aperçu (enfant) : « Ticket récurrent · carte n° 15 · Prochaine … » et « Créée par la répétition »", async () => {
    const { panneau, racine, connexion } = await monter({ enfant: true });
    (carte(racine, "carte-15") as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await stabiliser(panneau);
    expect(texte(racine.querySelector("kf-apercu .ligne-recurrence"))).toBe(
      "Ticket récurrent · carte n° 15 · Prochaine : jeu. 3 déc., Enfant 2",
    );
    expect(texte(racine.querySelector("kf-apercu .cree-par-automatisation"))).toBe("Créée par la répétition");
    expect(connexion.apercus()).toEqual([
      { type: "kanban_familial/recurrence/apercu", recurrence_id: "poubelles", nombre: 1 },
    ]);
  });

  it("aperçu d'une ancienne carte (pas la carte ouverte) : ni « Prochaine » ni « Dernière fois »", async () => {
    for (const reponse of [apercuServeur, { ...apercuServeur, prochaines: [], terminee: true }]) {
      const monte = await monterPanneau({
        instantane: instantane({
          moi: MOI_ENFANT,
          tickets: [
            carteRecurrente(),
            carteRecurrente({ id: "carte-14", occurrence: 14, statut: "fait", fait_le: "2026-11-27T19:00:00+00:00" }),
          ],
          recurrences: [regle()],
        }),
      });
      monte.connexion.reponses["kanban_familial/recurrence/apercu"] = () => reponse;
      monte.panneau["_vue"] = vueGlobale();
      await stabiliser(monte.panneau);
      (carte(monte.racine, "carte-14") as HTMLElement).dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
      );
      await stabiliser(monte.panneau);
      expect(texte(monte.racine.querySelector("kf-apercu .ligne-recurrence"))).toBe("Ticket récurrent · carte n° 14");
      nettoyer();
    }
  });

  it("aperçu : « Répétition arrêtée », « Répétition terminée », « Dernière fois »", async () => {
    const cas: [Parameters<typeof monter>[0], string][] = [
      [{ regles: [regle({ active: false })] }, "Ticket récurrent · carte n° 15 · Répétition arrêtée"],
      [{ regles: [regle({ active: false, terminee_le: "2026-12-01T09:00:00+00:00" })] }, "Ticket récurrent · carte n° 15 · Répétition terminée"],
      [{ reponse: { ...apercuServeur, prochaines: [], terminee: true } }, "Ticket récurrent · carte n° 15 · Dernière fois"],
    ];
    for (const [options, attendu] of cas) {
      const { panneau, racine } = await monter({ ...options, enfant: true });
      (carte(racine, "carte-15") as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      await stabiliser(panneau);
      expect(texte(racine.querySelector("kf-apercu .ligne-recurrence"))).toBe(attendu);
      nettoyer();
    }
  });
});
