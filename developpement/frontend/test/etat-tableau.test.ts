// CA15 : réducteurs de l'état (versions, pierres tombales, collections).
import { describe, expect, it } from "vitest";
import type { Changement } from "../src/api/types.ts";
import {
  appliquerChangements,
  appliquerTicket,
  depuisInstantane,
  remplacerMoi,
} from "../src/etat/tableau.ts";
import { ENFANT_1, instantane, MOI_ENFANT, PARENT_A, REGLAGES, ticket } from "./outils/donnees.ts";

const ch = (c: Partial<Changement>): Changement => ({
  collection: "ticket",
  action: "modifie",
  id: null,
  objet: null,
  ...c,
});

describe("état du tableau", () => {
  it("un instantané remplace tout l'état", () => {
    const t = ticket();
    const e = depuisInstantane(instantane({ tickets: [t] }));
    expect(e.tickets.get(t.id)).toEqual(t);
    expect(e.membres.size).toBe(4);
    expect(e.groupes.get("enfants")?.membres).toEqual(["enfant_1", "enfant_2"]);
    expect(e.projets.size).toBe(4);
    expect(e.moi.membre_id).toBe(PARENT_A);
  });

  it("applique les changements dans l'ordre", () => {
    const t = ticket({ version: 1 });
    let e = depuisInstantane(instantane({ tickets: [t] }));
    e = appliquerChangements(e, [
      ch({ action: "modifie", id: t.id, objet: { ...t, titre: "v2", version: 2 } }),
      ch({ action: "modifie", id: t.id, objet: { ...t, titre: "v3", version: 3 } }),
    ]);
    expect(e.tickets.get(t.id)?.titre).toBe("v3");
  });

  it("ignore une version plus petite ou égale", () => {
    const t = ticket({ version: 3, titre: "connu" });
    const e = depuisInstantane(instantane({ tickets: [t] }));
    expect(appliquerTicket(e, { ...t, version: 3, titre: "égal" })).toBe(e);
    expect(appliquerTicket(e, { ...t, version: 2, titre: "ancien" })).toBe(e);
    expect(appliquerTicket(e, { ...t, version: 4, titre: "nouveau" }).tickets.get(t.id)?.titre).toBe(
      "nouveau",
    );
  });

  it("archive puis résultat tardif : le ticket ne réapparaît pas", () => {
    const t = ticket({ version: 2 });
    let e = depuisInstantane(instantane({ tickets: [t] }));
    e = appliquerChangements(e, [
      ch({ action: "archive", id: t.id, objet: { ...t, version: 3, archive_le: "2026-11-28T10:00:00+00:00" } }),
    ]);
    expect(e.tickets.has(t.id)).toBe(false);
    expect(e.pierresTombales.get(t.id)).toBe(3);
    // Résultat tardif d'une commande (version 3, sans archive_le) : ignoré.
    expect(appliquerTicket(e, { ...t, version: 3 }).tickets.has(t.id)).toBe(false);
  });

  it("supprime puis résultat tardif : ignoré (pierre tombale infinie)", () => {
    const t = ticket({ version: 2 });
    let e = depuisInstantane(instantane({ tickets: [t] }));
    e = appliquerChangements(e, [ch({ action: "supprime", id: t.id, objet: null })]);
    expect(e.tickets.has(t.id)).toBe(false);
    expect(appliquerTicket(e, { ...t, version: 99 }).tickets.has(t.id)).toBe(false);
  });

  it("désarchive : le ticket revient avec une version plus grande", () => {
    const t = ticket({ version: 2 });
    let e = depuisInstantane(instantane({ tickets: [t] }));
    e = appliquerChangements(e, [ch({ action: "archive", id: t.id, objet: { ...t, version: 3 } })]);
    e = appliquerChangements(e, [ch({ action: "desarchive", id: t.id, objet: { ...t, version: 4 } })]);
    expect(e.tickets.get(t.id)?.version).toBe(4);
  });

  it("le résultat d'« Écarter » (archive_le rempli) retire l'idée", () => {
    const t = ticket({ statut: "idee", version: 1 });
    const e = depuisInstantane(instantane({ tickets: [t] }));
    const apres = appliquerTicket(e, { ...t, version: 2, archive_le: "2026-11-28T10:00:00+00:00" });
    expect(apres.tickets.has(t.id)).toBe(false);
    expect(apres.pierresTombales.get(t.id)).toBe(2);
  });

  it("met à jour membres, groupes, projets et réglages", () => {
    let e = depuisInstantane(instantane());
    e = appliquerChangements(e, [
      ch({ collection: "membre", action: "modifie", id: ENFANT_1, objet: { ...e.membres.get(ENFANT_1), prenom: "Enfant Un" } }),
      ch({ collection: "membre", action: "supprime", id: "enfant_2", objet: null }),
      ch({ collection: "groupe", action: "modifie", id: "enfants", objet: { id: "enfants", nom: "Enfants", regle_auto: "enfant", membres: [ENFANT_1] } }),
      ch({ collection: "projet", action: "cree", id: "jardin", objet: { id: "jardin", nom: "Jardin", icone: "mdi:flower", couleur: "#21804a", archive: false } }),
      ch({ collection: "reglages", action: "modifie", id: null, objet: { ...REGLAGES, limite_en_cours: 2 } }),
    ]);
    expect(e.membres.get(ENFANT_1)?.prenom).toBe("Enfant Un");
    expect(e.membres.has("enfant_2")).toBe(false);
    expect(e.groupes.get("enfants")?.membres).toEqual([ENFANT_1]);
    expect(e.projets.get("jardin")?.nom).toBe("Jardin");
    expect(e.reglages.limite_en_cours).toBe(2);
    e = appliquerChangements(e, [ch({ collection: "projet", action: "supprime", id: "jardin" })]);
    expect(e.projets.has("jardin")).toBe(false);
  });

  it("un nouvel instantané vide les pierres tombales", () => {
    const t = ticket();
    let e = depuisInstantane(instantane({ tickets: [t] }));
    e = appliquerChangements(e, [ch({ action: "supprime", id: t.id })]);
    expect(e.pierresTombales.size).toBe(1);
    e = depuisInstantane(instantane({ tickets: [t] }));
    expect(e.pierresTombales.size).toBe(0);
    expect(e.tickets.has(t.id)).toBe(true);
  });

  it("remplace moi", () => {
    const e = remplacerMoi(depuisInstantane(instantane()), MOI_ENFANT);
    expect(e.moi.profil).toBe("enfant");
  });
});
