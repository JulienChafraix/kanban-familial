// CA22, CA24, CA13 (P3-g) : fonctions pures des coups de main à vérifier.
import { describe, expect, it } from "vitest";
import type { Ticket } from "../src/api/types.ts";
import { depuisInstantane } from "../src/etat/tableau.ts";
import { faitTropAncien } from "../src/etat/temps.ts";
import {
  attendPour,
  aVerifier,
  enAttente,
  enfantsEnAttente,
  enfantsSoumis,
  estAVerifier,
  estRefuse,
  gagnantsImmediats,
  motDuParent,
  quandFini,
} from "../src/etat/verification.ts";
import { definirLangue } from "../src/i18n/langue.ts";
import { ENFANT_1, ENFANT_2, instantane, membres, PARENT_A, PARENT_B, ticket } from "./outils/donnees.ts";

const attend = (id: string, depuis: string, enfants = [ENFANT_1], champs: Partial<Ticket> = {}): Ticket =>
  ticket({
    id,
    statut: "fait",
    assignes: enfants,
    fait_le: depuis,
    verification: { etat: "a_verifier", id: `v-${id}`, enfants, depuis },
    ...champs,
  });

const refuse = (champs: Partial<Ticket> = {}): Ticket =>
  ticket({
    id: "r",
    statut: "a_faire",
    assignes: [ENFANT_1],
    verification: { etat: "refusee", par: PARENT_B, le: "2026-12-09T10:00:00Z", mot: "Encore" },
    ...champs,
  });

const etat = () =>
  depuisInstantane(
    instantane({
      membres: membres().map((m) => (m.id === ENFANT_1 ? { ...m, coups_de_main_a_verifier: true } : m)),
    }),
  );

describe("état de la vérification", () => {
  it("estAVerifier : dans Fait, non archivé, attente publiée", () => {
    expect(estAVerifier(attend("a", "2026-12-09T10:00:00Z"))).toBe(true);
    expect(estAVerifier(attend("a", "2026-12-09T10:00:00Z", [ENFANT_1], { statut: "en_cours" }))).toBe(false);
    expect(estAVerifier(attend("a", "2026-12-09T10:00:00Z", [ENFANT_1], { archive_le: "2026-12-09T11:00:00Z" }))).toBe(false);
    expect(estAVerifier(ticket({ statut: "fait" }))).toBe(false);
    expect(estAVerifier(refuse())).toBe(false);
  });

  it("estRefuse : hors de Fait seulement", () => {
    expect(estRefuse(refuse())).toBe(true);
    expect(estRefuse(refuse({ statut: "fait" }))).toBe(false);
    expect(estRefuse(attend("a", "2026-12-09T10:00:00Z"))).toBe(false);
  });

  it("aVerifier : du plus récent au plus ancien, sans les autres tickets", () => {
    const liste = aVerifier([
      attend("ancien", "2026-12-08T10:00:00Z"),
      refuse(),
      attend("recent", "2026-12-09T10:00:00Z"),
      attend("meme-b", "2026-12-07T10:00:00Z"),
      attend("meme-a", "2026-12-07T10:00:00Z"),
      ticket({ statut: "fait" }),
    ]);
    expect(liste.map((t) => t.id)).toEqual(["recent", "ancien", "meme-a", "meme-b"]);
  });

  it("enAttente et attendPour : par enfant", () => {
    const tickets = [attend("a", "x"), attend("b", "x", [ENFANT_1, ENFANT_2]), refuse()];
    expect(enAttente(tickets, ENFANT_1)).toBe(2);
    expect(enAttente(tickets, ENFANT_2)).toBe(1);
    expect(enAttente(tickets, PARENT_A)).toBe(0);
    expect(attendPour(tickets[0], ENFANT_1)).toBe(true);
    expect(attendPour(tickets[0], ENFANT_2)).toBe(false);
    expect(attendPour(tickets[0], null)).toBe(true);
    expect(attendPour(refuse(), ENFANT_1)).toBe(false);
  });

  it("enfantsEnAttente, gagnantsImmediats, enfantsSoumis", () => {
    const e = etat();
    const mixte = attend("m", "x", [ENFANT_1], { assignes: [ENFANT_1, ENFANT_2, PARENT_A, "inconnu"] });
    expect(enfantsEnAttente(mixte, e).map((m) => m.id)).toEqual([ENFANT_1]);
    expect(enfantsEnAttente(refuse(), e)).toEqual([]);
    expect(gagnantsImmediats(mixte, e).map((m) => m.id)).toEqual([ENFANT_2]);
    expect(gagnantsImmediats(refuse(), e)).toEqual([]);
    expect(enfantsSoumis(e).map((m) => m.id)).toEqual([ENFANT_1]);
  });

  it("motDuParent : le mot et l'auteur ; sans mot : texte vide ; sans auteur : undefined", () => {
    const e = etat();
    expect(motDuParent(refuse(), e)).toEqual({ mot: "Encore", parent: e.membres.get(PARENT_B) });
    const sans = refuse({ verification: { etat: "refusee", par: null, le: "x", mot: null } });
    expect(motDuParent(sans, e)).toEqual({ mot: "", parent: undefined });
    expect(motDuParent(attend("a", "x"), e)).toBeNull();
  });

  it("quandFini : à l'instant, il y a N min, puis le jour et l'heure", () => {
    const maintenant = new Date(2026, 11, 9, 19, 30);
    const avant = (minutes: number) => new Date(maintenant.getTime() - minutes * 60_000).toISOString();
    expect(quandFini(avant(0.2), maintenant)).toBe("à l'instant");
    expect(quandFini(avant(5), maintenant)).toBe("il y a 5 min");
    expect(quandFini(avant(70), maintenant)).toBe("aujourd'hui à 18:20");
    expect(quandFini(avant(24 * 60), maintenant)).toBe("hier à 19:30");
    expect(quandFini("pas une date", maintenant)).toBe("");
    definirLangue("en");
    expect(quandFini(avant(5), maintenant)).toBe("5 min ago");
    expect(quandFini(avant(0), maintenant)).toBe("just now");
    definirLangue("fr");
  });

  it("CA13 : faitTropAncien garde un ticket à vérifier", () => {
    const maintenant = new Date("2026-12-09T12:00:00Z");
    const vieux = "2026-11-01T12:00:00Z";
    expect(faitTropAncien(attend("a", vieux), maintenant, true, 14)).toBe(false);
    expect(faitTropAncien(attend("a", vieux, [ENFANT_1], { verification: null }), maintenant, true, 14)).toBe(true);
  });
});
