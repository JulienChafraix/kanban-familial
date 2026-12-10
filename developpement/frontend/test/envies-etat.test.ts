// P3-h : fonctions pures des envies proposées et réducteur (CA9, CA16, CA19, CA21).
import { afterEach, describe, expect, it } from "vitest";
import {
  bornerPrix,
  brouillonDepuis,
  brouillonNouveau,
  champsEnvie,
  cibleTexte,
  demandeEnCours,
  differenceEnvie,
  enfantsCoches,
  enviesActives,
  enviesParPrix,
  enviesPour,
  ideesLibres,
  prixLePlusBas,
  resumeCibles,
  sansEnfant,
} from "../src/etat/envies.ts";
import { appliquerChangements, depuisInstantane } from "../src/etat/tableau.ts";
import { definirLangue } from "../src/i18n/langue.ts";
import { ENFANT_1, ENFANT_2, envieProposee, enviesProposees, instantane, membres, ticket } from "./outils/donnees.ts";

afterEach(() => definirLangue("fr"));

const etatAvec = (envies = enviesProposees(), options: Parameters<typeof instantane>[0] = {}) =>
  depuisInstantane(instantane({ enviesProposees: envies, ...options }));

describe("listes (CA16, CA19)", () => {
  it("serveur d'avant P3-h : pas de liste (null), rien à montrer", () => {
    const etat = depuisInstantane(instantane());
    expect(etat.enviesProposees).toBeNull();
    expect(enviesPour(etat, ENFANT_1)).toEqual([]);
    expect(enviesActives(etat)).toEqual([]);
    expect(prixLePlusBas(etat, ENFANT_1)).toBe(5);
  });

  it("ordre des parents, ordre par prix ; cible, archivée", () => {
    const etat = etatAvec([
      ...enviesProposees(),
      envieProposee({ id: "cadet", titre: "Pour Enfant 2", prix: 1, ordre: 3, pour: "certains", enfants: [ENFANT_2] }),
      envieProposee({ id: "vieille", titre: "Retirée", prix: 1, ordre: 4, archive: true }),
    ]);
    expect(enviesActives(etat).map((e) => e.id)).toEqual(["dessert", "parc", "histoire", "cadet"]);
    expect(enviesParPrix(etat).map((e) => e.id)).toEqual(["cadet", "histoire", "dessert", "parc"]);
    expect(enviesPour(etat, ENFANT_1).map((e) => e.id)).toEqual(["histoire", "dessert", "parc"]);
    expect(enviesPour(etat, ENFANT_2).map((e) => e.id)).toEqual(["cadet", "histoire", "dessert", "parc"]);
  });

  it("à prix et ordre égaux : la date de création, puis l'identifiant", () => {
    const etat = etatAvec([
      envieProposee({ id: "b", ordre: 0, cree_le: "2026-12-09T09:00:00+01:00" }),
      envieProposee({ id: "c", ordre: 0, cree_le: "2026-12-09T08:00:00+01:00" }),
      envieProposee({ id: "a", ordre: 0, cree_le: "2026-12-09T09:00:00+01:00" }),
    ]);
    expect(enviesPour(etat, ENFANT_1).map((e) => e.id)).toEqual(["c", "a", "b"]);
  });

  it("prix le plus bas : la liste de l'enfant et le prix d'une envie écrite", () => {
    expect(prixLePlusBas(etatAvec(), ENFANT_1)).toBe(3);
    const chere = etatAvec([envieProposee({ prix: 9 })], { reglages: { prix_envie: 7 } });
    expect(prixLePlusBas(chere, ENFANT_1)).toBe(7);
    const autre = etatAvec([envieProposee({ prix: 1, pour: "certains", enfants: [ENFANT_2] })]);
    expect(prixLePlusBas(autre, ENFANT_1)).toBe(5);
    expect(prixLePlusBas(autre, ENFANT_2)).toBe(1);
  });

  it("demande en cours : réservée, de cet enfant, de cette envie, non archivée", () => {
    const t = ticket({
      id: "d",
      statut: "idee",
      assignes: [ENFANT_1],
      envie: { membre: ENFANT_1, prix: 5, etat: "reservee", proposee: "dessert" },
    });
    const etat = etatAvec(enviesProposees(), { tickets: [t] });
    expect(demandeEnCours(etat, ENFANT_1, "dessert")?.id).toBe("d");
    expect(demandeEnCours(etat, ENFANT_2, "dessert")).toBeUndefined();
    expect(demandeEnCours(etat, ENFANT_1, "parc")).toBeUndefined();
    const debitee = etatAvec(enviesProposees(), {
      tickets: [{ ...t, envie: { membre: ENFANT_1, prix: 5, etat: "debitee", proposee: "dessert" } }],
    });
    expect(demandeEnCours(debitee, ENFANT_1, "dessert")).toBeUndefined();
    const archivee = etatAvec(enviesProposees(), { tickets: [{ ...t, archive_le: "2026-12-09T10:00:00+01:00" }] });
    expect(demandeEnCours(archivee, ENFANT_1, "dessert")).toBeUndefined();
  });
});

describe("cibles et résumé (CA21, CA23)", () => {
  it("« Tous les enfants », « Enfant 2 seulement »", () => {
    const etat = etatAvec();
    expect(cibleTexte(envieProposee(), etat)).toBe("Tous les enfants");
    expect(cibleTexte(envieProposee({ pour: "certains", enfants: [ENFANT_2] }), etat)).toBe("Enfant 2 seulement");
    expect(cibleTexte(envieProposee({ pour: "certains", enfants: [ENFANT_1, ENFANT_2] }), etat)).toBe(
      "Enfant 1 et Enfant 2 seulement",
    );
  });

  it("résumé par enfant, fourchettes et « n'en voit aucune »", () => {
    const etat = etatAvec([
      ...enviesProposees(),
      envieProposee({ id: "cadet", prix: 2, ordre: 3, pour: "certains", enfants: [ENFANT_2] }),
    ]);
    expect(resumeCibles(etat)).toBe(
      "Enfant 1 voit 3 envies (de 3 à 12 étoiles), Enfant 2 4 (de 2 à 12 étoiles). " +
        "Une envie demandée garde son titre et son prix, même si vous les changez ensuite.",
    );
    const une = etatAvec([envieProposee({ pour: "certains", enfants: [ENFANT_2] })]);
    expect(resumeCibles(une)).toBe(
      "Enfant 2 voit 1 envie (5 étoiles). Enfant 1 n'en voit aucune. " +
        "Une envie demandée garde son titre et son prix, même si vous les changez ensuite.",
    );
    definirLangue("en");
    expect(resumeCibles(une)).toContain("Enfant 1 sees none.");
  });
});

describe("formulaire (CA21)", () => {
  it("bornes du prix : 1 à 50, entier", () => {
    expect(bornerPrix(0)).toBe(1);
    expect(bornerPrix(51)).toBe(50);
    expect(bornerPrix(7.4)).toBe(7);
    expect(bornerPrix(Number.NaN)).toBe(1);
  });

  it("idées libres : celles dont le titre n'est pas déjà dans la liste", () => {
    const { libres, deja } = ideesLibres(etatAvec());
    // « Une histoire en plus ce soir » et « Choisir le dessert » sont déjà là.
    expect(deja).toBe(2);
    expect(libres.map((i) => i.id)).toEqual(["film", "parc", "gouter", "jeu_video", "pizza", "copine"]);
  });

  it("nouveau brouillon, brouillon d'une envie, champs envoyés et différence", () => {
    const etat = etatAvec(enviesProposees(), { reglages: { prix_envie: 7 } });
    const b = brouillonNouveau(etat);
    expect(b).toEqual({
      titre: "",
      picto: "🎁",
      prix: 7,
      pour: "tous",
      enfants: [ENFANT_1, ENFANT_2],
      une_seule_fois: false,
    });
    expect(champsEnvie({ ...b, titre: "  Pizza  " }, etat)).toEqual({
      titre: "Pizza",
      picto: "🎁",
      prix: 7,
      pour: "tous",
      enfants: [],
      une_seule_fois: false,
    });
    const certains = { ...b, pour: "certains" as const, enfants: [ENFANT_2, "inconnu"] };
    expect(enfantsCoches(certains, etat)).toEqual([ENFANT_2]);
    expect(sansEnfant(certains, etat)).toBe(false);
    expect(sansEnfant({ ...certains, enfants: [] }, etat)).toBe(true);
    const e = envieProposee({ pour: "certains", enfants: [ENFANT_2] });
    const d = brouillonDepuis(e, etat);
    expect(d.enfants).toEqual([ENFANT_2]);
    expect(brouillonDepuis(envieProposee(), etat).enfants).toEqual([ENFANT_1, ENFANT_2]);
    expect(differenceEnvie(e, champsEnvie(d, etat))).toEqual({});
    expect(differenceEnvie(e, champsEnvie({ ...d, prix: 6, une_seule_fois: true }, etat))).toEqual({
      prix: 6,
      une_seule_fois: true,
    });
    expect(differenceEnvie(e, champsEnvie({ ...d, pour: "tous" }, etat))).toEqual({ pour: "tous", enfants: [] });
    expect(differenceEnvie(e, champsEnvie({ ...d, titre: "Autre", picto: "🍕" }, etat))).toEqual({
      titre: "Autre",
      picto: "🍕",
    });
  });

  it("un enfant archivé n'est ni proposé ni envoyé", () => {
    const liste = membres().map((m) => (m.id === ENFANT_2 ? { ...m, archive: true } : m));
    const etat = etatAvec(enviesProposees(), { membres: liste });
    expect(brouillonNouveau(etat).enfants).toEqual([ENFANT_1]);
  });
});

describe("réducteur (CA9)", () => {
  it("création, version plus récente seulement, suppression", () => {
    let etat = etatAvec();
    const nouvelle = envieProposee({ id: "pizza", titre: "Pizza", prix: 8, ordre: 3 });
    etat = appliquerChangements(etat, [{ collection: "envie_proposee", action: "cree", id: "pizza", objet: nouvelle }]);
    expect(etat.enviesProposees?.get("pizza")?.prix).toBe(8);
    const ancienne = { ...nouvelle, prix: 2, version: 1 };
    const apres = appliquerChangements(etat, [
      { collection: "envie_proposee", action: "modifie", id: "pizza", objet: ancienne },
    ]);
    expect(apres).toBe(etat);
    etat = appliquerChangements(etat, [
      { collection: "envie_proposee", action: "modifie", id: "pizza", objet: { ...nouvelle, prix: 9, version: 2 } },
    ]);
    expect(etat.enviesProposees?.get("pizza")?.prix).toBe(9);
    etat = appliquerChangements(etat, [{ collection: "envie_proposee", action: "supprime", id: "pizza", objet: null }]);
    expect(etat.enviesProposees?.has("pizza")).toBe(false);
    // Suppression d'une inconnue, changement sans identifiant : rien ne bouge.
    expect(
      appliquerChangements(etat, [{ collection: "envie_proposee", action: "supprime", id: "inconnue", objet: null }]),
    ).toBe(etat);
    expect(appliquerChangements(etat, [{ collection: "envie_proposee", action: "cree", id: null, objet: null }])).toBe(etat);
  });

  it("serveur d'avant P3-h : un événement d'envie proposée est ignoré", () => {
    const etat = depuisInstantane(instantane());
    expect(
      appliquerChangements(etat, [
        { collection: "envie_proposee", action: "cree", id: "x", objet: envieProposee({ id: "x" }) },
      ]),
    ).toBe(etat);
  });
});
