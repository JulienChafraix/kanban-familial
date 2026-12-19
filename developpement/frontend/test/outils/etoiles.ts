/** P3-b : comptes et mouvements d'étoiles de test. */
import type { CompteEtoiles, EnviesJour, LimiteEnvies, MouvementEtoiles } from "../../src/api/types.ts";
import { ENFANT_1 } from "./donnees.ts";

export function compte(membre: string, champs: Partial<CompteEtoiles> = {}): CompteEtoiles {
  return {
    membre_id: membre,
    disponible: 9,
    reserve: 0,
    semaine: 4,
    // Lundi lointain : le total de la semaine reste affiché quel que soit le
    // jour où la suite tourne (la date fixe du 7/12/2026 a expiré).
    semaine_fin: "2099-12-07T00:00:00+01:00",
    ...champs,
  };
}

/** P3-k : envies d'aujourd'hui ; minuit lointain, sauf pour les tests de l'horloge. */
export function enviesJour(
  faites: number,
  limite: LimiteEnvies,
  fin = "2099-12-07T00:00:00+01:00",
): EnviesJour {
  return { faites, limite, fin };
}

export function mouvement(champs: Partial<MouvementEtoiles> = {}): MouvementEtoiles {
  return {
    id: "m1",
    membre: ENFANT_1,
    type: "gain",
    montant: 1,
    reserve: 0,
    ticket_id: "t",
    titre: "Mettre la table",
    cause: "fait",
    motif: null,
    par: ENFANT_1,
    plancher: false,
    le: "2026-11-30T17:02:11+00:00",
    ...champs,
  };
}
