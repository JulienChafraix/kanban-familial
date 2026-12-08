// CA15 : réducteurs de l'état (versions, pierres tombales, collections).
import { describe, expect, it } from "vitest";
import type { Changement } from "../src/api/types.ts";
import {
  appliquerChangements,
  appliquerTicket,
  depuisInstantane,
  marquerCrees,
  PIERRES_TOMBALES_MAX,
  remplacerMoi,
} from "../src/etat/tableau.ts";
import { ENFANT_1, ENFANT_2, instantane, modele, MOI_ENFANT, PARENT_A, quatreModeles, REGLAGES, ticket } from "./outils/donnees.ts";
import { compte, mouvement } from "./outils/etoiles.ts";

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

  it("P3-c : pierres tombales bornées sans instantané, les plus anciennes oubliées d'abord", () => {
    const tickets = Array.from({ length: PIERRES_TOMBALES_MAX + 40 }, (_, i) => ticket({ id: `x${i}`, version: 2 }));
    let e = depuisInstantane(instantane({ tickets }));
    // Le premier est retiré deux fois : sa pierre redevient la plus récente.
    e = appliquerChangements(e, [ch({ action: "archive", id: "x0", objet: { ...tickets[0], version: 3 } })]);
    for (const t of tickets.slice(1)) {
      e = appliquerChangements(e, [ch({ action: "archive", id: t.id, objet: { ...t, version: 3 } })]);
      expect(e.pierresTombales.size).toBeLessThanOrEqual(PIERRES_TOMBALES_MAX);
    }
    e = appliquerChangements(e, [ch({ action: "supprime", id: "x0" })]);
    expect(e.pierresTombales.size).toBe(PIERRES_TOMBALES_MAX);
    expect(e.tickets.size).toBe(0);
    expect(e.pierresTombales.get("x0")).toBe(Infinity);
    expect([...e.pierresTombales.keys()].at(-1)).toBe("x0");
    // Les plus anciennes sont parties ; les récentes écartent toujours un résultat tardif.
    expect(e.pierresTombales.has("x1")).toBe(false);
    expect(e.pierresTombales.has(`x${PIERRES_TOMBALES_MAX + 39}`)).toBe(true);
    for (const t of [tickets[0], ...tickets.slice(-PIERRES_TOMBALES_MAX + 1)]) {
      expect(appliquerTicket(e, { ...t, version: 3 }).tickets.has(t.id), t.id).toBe(false);
    }
  });

  it("remplace moi", () => {
    const e = remplacerMoi(depuisInstantane(instantane()), MOI_ENFANT);
    expect(e.moi.profil).toBe("enfant");
  });
});

// P3-c (CA18) : une tablette reste connectée des semaines ; les gains d'un
// ticket qui quitte l'état sont oubliés.
describe("gains des étoiles (P3-c)", () => {
  const gain = (ticketId: string, membre: string): Changement =>
    ch({
      collection: "etoiles",
      action: "modifie",
      id: membre,
      objet: compte(membre),
      mouvements: [mouvement({ ticket_id: ticketId, membre })],
    });

  function avecGains() {
    const t = ticket({ id: "t", statut: "fait", version: 2 });
    const u = ticket({ id: "u", statut: "fait", version: 2 });
    const e = appliquerChangements(depuisInstantane(instantane({ tickets: [t, u] })), [
      gain("t", ENFANT_1),
      gain("t", ENFANT_2),
      gain("u", ENFANT_1),
    ]);
    expect([...e.gains.keys()].sort()).toEqual(["t:enfant_1", "t:enfant_2", "u:enfant_1"]);
    return { e, t };
  }

  it("ticket archivé : ses gains partent, les autres restent", () => {
    const { e, t } = avecGains();
    const apres = appliquerChangements(e, [ch({ action: "archive", objet: { ...t, version: 3, archive_le: "2026-12-01T00:00:00Z" } })]);
    expect([...apres.gains.keys()]).toEqual(["u:enfant_1"]);
  });

  it("ticket supprimé : ses gains partent", () => {
    const { e } = avecGains();
    const apres = appliquerChangements(e, [ch({ action: "supprime", id: "t" })]);
    expect([...apres.gains.keys()]).toEqual(["u:enfant_1"]);
  });

  it("résultat d'« Écarter » (ticket archivé) : ses gains partent aussi", () => {
    const { e, t } = avecGains();
    const apres = appliquerTicket(e, { ...t, version: 3, archive_le: "2026-12-01T00:00:00Z" });
    expect([...apres.gains.keys()]).toEqual(["u:enfant_1"]);
  });

  it("un identifiant qui en préfixe un autre ne purge pas ce dernier", () => {
    const t = ticket({ id: "t", version: 1 });
    const t1 = ticket({ id: "t1", version: 1 });
    const e = appliquerChangements(depuisInstantane(instantane({ tickets: [t, t1] })), [gain("t1", ENFANT_1)]);
    const apres = appliquerChangements(e, [ch({ action: "supprime", id: "t" })]);
    expect([...apres.gains.keys()]).toEqual(["t1:enfant_1"]);
  });

  it("sans gain à purger, la table est gardée telle quelle", () => {
    const { e } = avecGains();
    const apres = appliquerChangements(e, [ch({ action: "supprime", id: "absent" })]);
    expect(apres.gains).toBe(e.gains);
  });
});

describe("modèles de tâches (P3-e, CA18)", () => {
  it("instantané : modèles par id ; absents : null (serveur ancien)", () => {
    expect(depuisInstantane(instantane()).modeles).toBeNull();
    const e = depuisInstantane(instantane({ modeles: quatreModeles() }));
    expect([...(e.modeles?.keys() ?? [])]).toEqual(["linge", "table", "cartable", "courses"]);
    expect(e.derniersCrees.size).toBe(0);
  });

  it("changements modele : appliqués par version, supprimés ; ignorés sans modèles", () => {
    let e = depuisInstantane(instantane({ modeles: [modele()] }));
    const plus = modele({ nom: "Plier son linge", version: 2 });
    e = appliquerChangements(e, [ch({ collection: "modele", action: "modifie", id: "linge", objet: plus })]);
    expect(e.modeles?.get("linge")?.nom).toBe("Plier son linge");
    const ancien = appliquerChangements(e, [ch({ collection: "modele", action: "modifie", id: "linge", objet: modele() })]);
    expect(ancien).toBe(e);
    e = appliquerChangements(e, [ch({ collection: "modele", action: "cree", id: null, objet: modele({ id: "neuf" }) })]);
    expect(e.modeles?.has("neuf")).toBe(true);
    e = appliquerChangements(e, [ch({ collection: "modele", action: "supprime", id: "neuf", objet: null })]);
    expect(e.modeles?.has("neuf")).toBe(false);
    expect(appliquerChangements(e, [ch({ collection: "modele", action: "supprime", id: "inconnu", objet: null })])).toBe(e);
    expect(appliquerChangements(e, [ch({ collection: "modele", action: "supprime", id: null, objet: null })])).toBe(e);
    const sans = depuisInstantane(instantane());
    expect(appliquerChangements(sans, [ch({ collection: "modele", action: "cree", id: "x", objet: modele() })])).toBe(sans);
  });

  it("modele_id des tickets lu ; marquerCrees remplace la mise en valeur", () => {
    const t = ticket({ id: "t1", modele_id: "linge" });
    let e = depuisInstantane(instantane({ tickets: [t], modeles: [modele()] }));
    expect(e.tickets.get("t1")?.modele_id).toBe("linge");
    e = marquerCrees(e, ["t1"]);
    expect([...e.derniersCrees]).toEqual(["t1"]);
    e = marquerCrees(e, []);
    expect(e.derniersCrees.size).toBe(0);
  });
});
