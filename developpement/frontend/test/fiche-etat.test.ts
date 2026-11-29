// CA19, CA20, CA27 : brouillon de la fiche (fonctions pures).
import { describe, expect, it } from "vitest";
import {
  ajouterEtiquettes,
  brouillonDepuisTicket,
  brouillonModifie,
  brouillonNouveau,
  champsCreation,
  changerProjet,
  choisirNature,
  difference,
  erreursDepuisServeur,
  natureProposee,
  projetParDefaut,
  validerBrouillon,
} from "../src/etat/fiche.ts";
import { depuisInstantane } from "../src/etat/tableau.ts";
import { ENFANT_1, instantane, PARENT_A, ticket } from "./outils/donnees.ts";
import { PERTE_CONNEXION } from "./outils/fausse-connexion.ts";

const etat = depuisInstantane(instantane());

describe("brouillon", () => {
  it("nouveau : statut et projet préremplis, nature du projet non touchée", () => {
    const b = brouillonNouveau(etat, "a_faire", "ecole");
    expect(b).toMatchObject({ statut: "a_faire", projet: "ecole", nature: "obligatoire", natureTouchee: false });
    expect(champsCreation({ ...b, titre: " Devoirs " })).toEqual({ titre: "Devoirs", projet: "ecole", statut: "a_faire" });
  });

  it("projet prérempli : la vue par projet, sinon le premier non archivé", () => {
    expect(projetParDefaut(etat, "vacances")).toBe("vacances");
    expect(projetParDefaut(etat, null)).toBe("quotidien");
    expect(projetParDefaut(etat, "inconnu")).toBe("quotidien");
  });

  it("natureProposee : recalculée au changement de projet tant qu'on n'y touche pas", () => {
    let b = brouillonNouveau(etat, "a_faire", "maison");
    expect(natureProposee(b, etat)).toBe("coup_de_main");
    b = changerProjet(b, "ecole", etat);
    expect(natureProposee(b, etat)).toBe("obligatoire");
    b = choisirNature(b, "coup_de_main");
    b = changerProjet(b, "maison", etat);
    b = changerProjet(b, "ecole", etat);
    expect(natureProposee(b, etat)).toBe("coup_de_main");
    expect(champsCreation({ ...b, titre: "x" }).nature).toBe("coup_de_main");
  });

  it("ticket existant : sa nature, déjà choisie ; idée : celle du projet", () => {
    const t = ticket({ projet: "ecole", nature: "coup_de_main" });
    const b = brouillonDepuisTicket(t, etat);
    expect([b.nature, b.natureTouchee]).toEqual(["coup_de_main", true]);
    expect(changerProjet(b, "maison", etat).nature).toBe("coup_de_main");
    const idee = ticket({ statut: "idee", projet: "maison", nature: "obligatoire" });
    const bi = brouillonDepuisTicket(idee, etat);
    expect([natureProposee(bi, etat), bi.natureTouchee]).toEqual(["coup_de_main", false]);
  });

  it("difference : seulement ce qui a changé ; rien changé, objet vide", () => {
    const t = ticket({
      titre: "Lavabo",
      statut: "en_attente",
      attente: { motif: "Plombier", relance_le: null },
      echeance: { date: "2026-12-06", heure: null },
      etiquettes: ["eau"],
      assignes: [PARENT_A],
    });
    const b = brouillonDepuisTicket(t, etat);
    expect(difference(t, b)).toEqual({});
    expect(
      difference(t, {
        ...b,
        titre: "Lavabo fuit",
        motif: "Plombier mardi",
        echeanceHeure: "18:00",
        assignes: [PARENT_A, ENFANT_1],
        picto: "🔧",
      }),
    ).toEqual({
      titre: "Lavabo fuit",
      attente: { motif: "Plombier mardi", relance_le: null },
      echeance: { date: "2026-12-06", heure: "18:00" },
      assignes: [PARENT_A, ENFANT_1],
      picto: "🔧",
    });
    // Sortie de « En attente » : pas de motif envoyé (le serveur le vide).
    expect(difference(t, { ...b, statut: "fait" })).toEqual({ statut: "fait" });
    expect(difference(t, { ...b, picto: null, etiquettes: [] })).toEqual({ etiquettes: [] });
  });

  it("difference : nature envoyée seulement si touchée (et pour sortir une idée)", () => {
    const idee = ticket({ statut: "idee", nature: "obligatoire" });
    const b = brouillonDepuisTicket(idee, etat);
    expect(difference(idee, { ...b, statut: "a_faire" })).toEqual({ statut: "a_faire" });
    const touchee = choisirNature(b, "obligatoire");
    expect(difference(idee, { ...touchee, statut: "a_faire" })).toEqual({ statut: "a_faire", nature: "obligatoire" });
    expect(difference(idee, { ...touchee, statut: "a_faire" }, { sansNature: true })).toEqual({ statut: "a_faire" });
  });

  it("validerBrouillon : titre, motif, heure sans date, picto, étiquettes", () => {
    const b = brouillonNouveau(etat, "en_attente", "maison");
    expect(validerBrouillon({ ...b, titre: "  ", echeanceHeure: "10:00", picto: "abc", etiquettes: ["x".repeat(51)] })).toEqual({
      titre: "Le titre est obligatoire.",
      motif: "Le motif est obligatoire en attente.",
      heure: "Une heure demande une date.",
      picto: "Un seul émoji, ou une icône mdi:nom.",
      etiquettes: "50 caractères au plus par étiquette.",
    });
    expect(validerBrouillon({ ...b, titre: "ok", motif: "m", etiquettes: Array.from({ length: 21 }, (_, i) => `e${i}`) }).etiquettes).toBe(
      "20 étiquettes au plus.",
    );
    expect(validerBrouillon({ ...b, titre: "ok", motif: "m" })).toEqual({});
  });

  it("validerBrouillon : le picto n'est contrôlé que s'il a changé (M4)", () => {
    const b = { ...brouillonNouveau(etat, "a_faire", "maison"), titre: "ok", picto: "abc" };
    expect(validerBrouillon(b, "abc")).toEqual({});
    expect(validerBrouillon(b, "🧸").picto).toBe("Un seul émoji, ou une icône mdi:nom.");
    expect(validerBrouillon(b).picto).toBe("Un seul émoji, ou une icône mdi:nom.");
  });

  it("brouillonModifie : vrai dès qu'un champ diffère de l'ouverture (M3)", () => {
    const b = brouillonNouveau(etat, "a_faire", "maison");
    expect(brouillonModifie(b, { ...b })).toBe(false);
    expect(brouillonModifie(b, { ...b, titre: "x" })).toBe(true);
    expect(brouillonModifie(b, { ...b, etiquettes: ["a"] })).toBe(true);
  });

  it("étiquettes : la virgule sépare, sans doublon", () => {
    expect(ajouterEtiquettes(["a"], "b, a ,c,")).toEqual(["a", "b", "c"]);
  });
});

describe("erreursDepuisServeur", () => {
  it("correspondances, index retirés, inconnu en tête", () => {
    const r = erreursDepuisServeur({
      code: "invalid_format",
      message: "Message mal formé.",
      champs: ["attente.motif", "etiquettes[3]", "statut", "echeance.heure", "groupe"],
    });
    expect(Object.keys(r.champs).sort()).toEqual(["assignes", "colonne", "etiquettes", "heure", "motif"]);
    expect(r.global).toBeNull();
    const inconnu = erreursDepuisServeur({ code: "invalid_format", message: "x", champs: ["ordre"] });
    expect(inconnu.champs).toEqual({});
    expect(inconnu.global?.texte).toBe("x");
    // Forme imbriquée de home-assistant-js-websocket.
    const imbrique = erreursDepuisServeur({ type: "result", success: false, error: { code: "invalid_format", message: "y", champs: ["picto"] } });
    expect(imbrique.champs).toEqual({ picto: "y" });
  });

  it("droits, conflit, limite, absence : en tête ; connexion perdue : message dédié", () => {
    for (const code of ["unauthorized", "conflict", "limite_en_cours", "not_found"]) {
      const r = erreursDepuisServeur({ code, message: "m", champs: ["titre"] });
      expect(r.champs, code).toEqual({});
      expect(r.global?.texte).toBe("m");
    }
    expect(erreursDepuisServeur(PERTE_CONNEXION).global?.texte).toBe(
      "Connexion perdue : le ticket n'a pas été enregistré.",
    );
  });
});
