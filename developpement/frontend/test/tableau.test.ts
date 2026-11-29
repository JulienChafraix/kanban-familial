// CA9 : cinq colonnes, ordre, libellés, nombres, tri des cartes.
import { afterEach, describe, expect, it } from "vitest";
import { comparerTickets, trierTickets } from "../src/etat/tableau.ts";
import { vueGlobale } from "../src/etat/vues.ts";
import { instantane, ticket } from "./outils/donnees.ts";
import { monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

describe("tableau", () => {
  it("affiche les cinq colonnes dans l'ordre, avec libellé et nombre", async () => {
    const tickets = [
      ticket({ statut: "idee" }),
      ticket({ statut: "a_faire" }),
      ticket({ statut: "a_faire" }),
      ticket({ statut: "en_cours" }),
      ticket({ statut: "fait", fait_le: new Date().toISOString() }),
    ];
    const { panneau, racine } = await monterPanneau({ instantane: instantane({ tickets }) });
    panneau["_vue"] = vueGlobale();
    await stabiliser(panneau);
    const colonnes = tous(racine, "kf-tableau .grille > kf-colonne section.colonne");
    expect(colonnes.map((c) => c.getAttribute("aria-label"))).toEqual([
      "Idées",
      "À faire",
      "En cours",
      "En attente",
      "Fait",
    ]);
    expect(colonnes.map((c) => texte(c.querySelector(".nombre")))).toEqual(["1", "2", "1", "0", "1"]);
    expect(texte(colonnes[0].querySelector(".indication"))).toBe("à valider");
    expect(texte(colonnes[4].querySelector(".indication"))).toBe("14 jours");
    // Colonne vide : aucune carte, mais la zone de dépôt existe.
    expect(colonnes[3].querySelectorAll("[data-carte]").length).toBe(0);
    expect(colonnes[3].dataset.zone).toBe(":en_attente");
  });

  it("trie par ordre, puis cree_le, puis id", async () => {
    const a = ticket({ id: "b", ordre: 2, cree_le: "2026-11-02T00:00:00+00:00" });
    const b = ticket({ id: "a", ordre: 2, cree_le: "2026-11-02T00:00:00+00:00" });
    const c = ticket({ id: "c", ordre: 2, cree_le: "2026-11-01T00:00:00+00:00" });
    const d = ticket({ id: "d", ordre: 1 });
    expect(trierTickets([a, b, c, d]).map((t) => t.id)).toEqual(["d", "c", "a", "b"]);
    expect(comparerTickets(a, a)).toBe(0);

    const { panneau, racine } = await monterPanneau({ instantane: instantane({ tickets: [a, b, c, d] }) });
    panneau["_vue"] = vueGlobale();
    await stabiliser(panneau);
    const ids = tous(racine, 'section[aria-label="À faire"] [data-carte]').map((e) => e.dataset.ticket);
    expect(ids).toEqual(["d", "c", "a", "b"]);
  });

  it("couloirs : rôles de tableau cohérents (ligne = en-tête de ligne + cellules)", async () => {
    const tickets = [ticket({ statut: "a_faire", projet: "maison" }), ticket({ statut: "fait", projet: "ecole", fait_le: new Date().toISOString() })];
    const { panneau, racine } = await monterPanneau({ instantane: instantane({ tickets }) });
    panneau["_vue"] = { ...vueGlobale(), regroupement: "projet" };
    await stabiliser(panneau);
    const table = racine.querySelector('kf-tableau [role="table"]') as HTMLElement;
    expect(table).not.toBeNull();
    const lignes = tous(table, '[role="row"]');
    expect(lignes.length).toBeGreaterThan(1);
    const [tete, ...couloirs] = lignes;
    expect([...tete.children].every((c) => c.getAttribute("role") === "columnheader")).toBe(true);
    for (const ligne of couloirs) {
      const roles = [...ligne.children].map((c) => c.getAttribute("role"));
      expect(roles[0], ligne.getAttribute("aria-label") ?? "").toBe("rowheader");
      expect(roles.slice(1).every((r) => r === "cell"), roles.join(",")).toBe(true);
      expect(roles).toHaveLength(tete.children.length);
    }
  });

  it("affiche « Chargement du tableau… » avant le premier instantané", async () => {
    const { racine } = await monterPanneau();
    expect(texte(racine.querySelector(".message-central"))).toBe("Chargement du tableau…");
  });
});
