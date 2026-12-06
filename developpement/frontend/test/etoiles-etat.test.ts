// CA11, CA24 (P3-b) : comptes d'étoiles dans l'état du panneau, calculs d'affichage.
import { describe, expect, it } from "vitest";
import { acteurEffectif } from "../src/etat/droits.ts";
import {
  compteVisible,
  disponibleAffiche,
  envieDemandee,
  manque,
  nombreGains,
  rangeeEtoiles,
  reserveAffiche,
  semaineAffichee,
} from "../src/etat/etoiles.ts";
import { appliquerChangements, depuisInstantane } from "../src/etat/tableau.ts";
import { compte, mouvement } from "./outils/etoiles.ts";
import { ENFANT_1, ENFANT_2, instantane, MOI_ECRAN, MOI_ENFANT, MOI_LECTEUR, MOI_PARENT, PARENT_A, ticket } from "./outils/donnees.ts";

describe("comptes dans l'état (CA11)", () => {
  it("lus dans l'instantané (clé etoiles), absente : aucun compte", () => {
    const avec = depuisInstantane({ ...instantane(), etoiles: { [ENFANT_1]: compte(ENFANT_1) } });
    expect(avec.etoiles.get(ENFANT_1)?.disponible).toBe(9);
    expect(depuisInstantane(instantane()).etoiles.size).toBe(0);
  });

  it("changement etoiles : compte remplacé, gains comptés par ticket et enfant", () => {
    const etat = depuisInstantane({ ...instantane(), etoiles: { [ENFANT_1]: compte(ENFANT_1) } });
    const apres = appliquerChangements(etat, [
      {
        collection: "etoiles",
        action: "modifie",
        id: ENFANT_1,
        objet: compte(ENFANT_1, { disponible: 10, semaine: 5 }),
        mouvements: [mouvement({ ticket_id: "t" }), mouvement({ type: "correction", ticket_id: null })],
      },
    ]);
    expect(apres.etoiles.get(ENFANT_1)?.disponible).toBe(10);
    expect(nombreGains(apres, "t", ENFANT_1)).toBe(1);
    expect(nombreGains(apres, "t", ENFANT_2)).toBe(0);
    const encore = appliquerChangements(apres, [
      { collection: "etoiles", action: "modifie", id: ENFANT_1, objet: compte(ENFANT_1), mouvements: [mouvement()] },
    ]);
    expect(nombreGains(encore, "t", ENFANT_1)).toBe(2);
    // Un retrait ne compte pas comme gain.
    const retrait = appliquerChangements(encore, [
      {
        collection: "etoiles",
        action: "modifie",
        id: ENFANT_1,
        objet: compte(ENFANT_1),
        mouvements: [mouvement({ type: "retrait", montant: -1 })],
      },
    ]);
    expect(nombreGains(retrait, "t", ENFANT_1)).toBe(2);
  });
});

describe("calculs d'affichage (CA24)", () => {
  it("semaine : 0 passé semaine_fin (CL13), jamais négative", () => {
    const c = compte(ENFANT_1, { semaine: 4, semaine_fin: "2026-12-07T00:00:00+01:00" });
    expect(semaineAffichee(c, new Date("2026-12-06T22:59:00Z"))).toBe(4);
    expect(semaineAffichee(c, new Date("2026-12-06T23:00:00Z"))).toBe(0);
    expect(semaineAffichee(compte(ENFANT_1, { semaine: -2 }), new Date("2026-12-01T10:00:00Z"))).toBe(0);
    expect(semaineAffichee(null, new Date())).toBe(0);
  });

  it("manque et rangée d'étoiles : pleines pour celles qu'on a, vides pour celles qui manquent", () => {
    expect(manque(compte(ENFANT_1, { disponible: 3 }), 5)).toBe(2);
    expect(manque(compte(ENFANT_1, { disponible: 9 }), 5)).toBe(0);
    expect(manque(compte(ENFANT_1, { disponible: -4 }), 5)).toBe(5);
    expect(rangeeEtoiles(compte(ENFANT_1, { disponible: 3 }), 5)).toEqual([true, true, true, false, false]);
    expect(rangeeEtoiles(compte(ENFANT_1, { disponible: 12 }), 5)).toEqual([true, true, true, true, true]);
    expect(disponibleAffiche(compte(ENFANT_1, { disponible: -1 }))).toBe(0);
    expect(reserveAffiche(compte(ENFANT_1, { reserve: 5 }))).toBe(5);
  });

  it("compte visible : enfant choisi sur la tablette, enfant lié le sien, parent tous, lecteur aucun", () => {
    const etat = depuisInstantane({
      ...instantane(),
      etoiles: { [ENFANT_1]: compte(ENFANT_1), [ENFANT_2]: compte(ENFANT_2) },
    });
    const tablette = acteurEffectif(MOI_ECRAN, ENFANT_1);
    expect(compteVisible(tablette, etat, ENFANT_1)?.membre_id).toBe(ENFANT_1);
    expect(compteVisible(tablette, etat, ENFANT_2)).toBeNull();
    expect(compteVisible(acteurEffectif(MOI_ECRAN, null), etat, ENFANT_1)).toBeNull();
    expect(compteVisible(acteurEffectif(MOI_ENFANT, null), etat, ENFANT_1)).not.toBeNull();
    expect(compteVisible(acteurEffectif(MOI_ENFANT, null), etat, ENFANT_2)).toBeNull();
    expect(compteVisible(acteurEffectif(MOI_PARENT, null), etat, ENFANT_2)).not.toBeNull();
    expect(compteVisible(acteurEffectif(MOI_PARENT, null), etat, PARENT_A)).toBeNull();
    expect(compteVisible(acteurEffectif(MOI_LECTEUR, null), etat, ENFANT_1)).toBeNull();
    const pause = depuisInstantane({
      ...instantane({ reglages: { etoiles_actives: false } }),
      etoiles: { [ENFANT_1]: compte(ENFANT_1) },
    });
    expect(compteVisible(acteurEffectif(MOI_PARENT, null), pause, ENFANT_1)).toBeNull();
  });

  it("envie demandée : réservée, de cet enfant, de ce titre", () => {
    const t = ticket({
      statut: "idee",
      titre: "Choisir le dessert",
      assignes: [ENFANT_1],
      envie: { membre: ENFANT_1, prix: 5, etat: "reservee" },
    });
    const etat = depuisInstantane(instantane({ tickets: [t] }));
    expect(envieDemandee(etat, ENFANT_1, "Choisir le dessert")?.id).toBe(t.id);
    expect(envieDemandee(etat, ENFANT_2, "Choisir le dessert")).toBeUndefined();
    const debitee = depuisInstantane(
      instantane({ tickets: [{ ...t, envie: { membre: ENFANT_1, prix: 5, etat: "debitee" } }] }),
    );
    expect(envieDemandee(debitee, ENFANT_1, "Choisir le dessert")).toBeUndefined();
  });
});
