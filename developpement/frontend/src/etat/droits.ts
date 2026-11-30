/**
 * Droits côté interface, miroir des règles de P1-b (sections 3.3 à 3.5).
 *
 * Ils servent seulement à masquer ou désactiver : le serveur reste juge.
 */
import type { Moi, Profil, Reglages, Statut, Ticket } from "../api/types.ts";
import type { EtatTableau } from "./tableau.ts";

export interface Acteur {
  profil: Profil;
  membreId: string | null;
  /** Écran partagé avec un enfant choisi (commandes avec au_nom_de). */
  ecranPartage: boolean;
}

/** Acteur effectif : le profil de moi, ou l'enfant choisi sur l'écran partagé. */
export function acteurEffectif(moi: Moi, enfantChoisi: string | null): Acteur {
  if (moi.profil === "ecran") {
    return enfantChoisi
      ? { profil: "enfant", membreId: enfantChoisi, ecranPartage: true }
      : { profil: "ecran", membreId: null, ecranPartage: false };
  }
  return { profil: moi.profil, membreId: moi.membre_id, ecranPartage: false };
}

export function lectureSeule(a: Acteur): boolean {
  return a.profil === "lecteur" || a.profil === "ecran";
}

const STATUTS_ENFANT: readonly Statut[] = ["a_faire", "en_cours", "en_attente", "fait"];

export function peutDeplacer(a: Acteur, t: Ticket, vers: Statut): boolean {
  if (a.profil === "parent") return true;
  if (a.profil !== "enfant" || !a.membreId) return false;
  return (
    t.assignes.includes(a.membreId) &&
    STATUTS_ENFANT.includes(t.statut) &&
    STATUTS_ENFANT.includes(vers)
  );
}

/** Nombre de tickets en cours dont le membre est assigné (tous projets). */
export function nombreEnCours(etat: EtatTableau, membreId: string): number {
  let n = 0;
  for (const t of etat.tickets.values()) {
    if (t.statut === "en_cours" && t.assignes.includes(membreId)) n += 1;
  }
  return n;
}

/** L'enfant acteur a-t-il déjà atteint sa limite d'en-cours ? */
export function limiteActeurAtteinte(a: Acteur, etat: EtatTableau): boolean {
  if (a.profil !== "enfant" || !a.membreId) return false;
  if (!etat.reglages.limite_en_cours_active) return false;
  return nombreEnCours(etat, a.membreId) >= etat.reglages.limite_en_cours;
}

/** Faire entrer ce ticket en cours dépasserait-il la limite de l'enfant ? */
export function limiteAtteinte(
  a: Acteur,
  t: Ticket,
  vers: Statut,
  etat: EtatTableau,
): boolean {
  if (vers !== "en_cours" || t.statut === "en_cours") return false;
  return limiteActeurAtteinte(a, etat);
}

const STATUTS_PRENABLES: readonly Statut[] = ["a_faire", "en_cours", "en_attente"];

export function peutPrendre(a: Acteur, t: Ticket, etat: EtatTableau): boolean {
  if ((a.profil !== "parent" && a.profil !== "enfant") || !a.membreId) return false;
  if (!t.groupe || t.assignes.length > 0 || !STATUTS_PRENABLES.includes(t.statut)) {
    return false;
  }
  const groupe = etat.groupes.get(t.groupe);
  // P2-a : un groupe archivé ne se prend plus (le serveur refuse, CL14).
  if (!groupe || groupe.archive || !groupe.membres.includes(a.membreId)) return false;
  if (t.statut === "en_cours" && limiteActeurAtteinte(a, etat)) return false;
  return true;
}

export function peutRendre(a: Acteur, t: Ticket): boolean {
  if ((a.profil !== "parent" && a.profil !== "enfant") || !a.membreId) return false;
  return (
    t.groupe !== null &&
    t.pris_par === a.membreId &&
    t.assignes.length === 1 &&
    t.assignes[0] === a.membreId &&
    t.statut === "a_faire"
  );
}

export function peutValider(a: Acteur, t: Ticket): boolean {
  return a.profil === "parent" && t.statut === "idee";
}

export const peutEcarter = peutValider;

/** Statuts proposés par « Déplacer vers… » (sauf le statut actuel). */
export function statutsAutorises(
  a: Acteur,
  t: Ticket,
  etat: EtatTableau,
  statuts: readonly Statut[],
): Statut[] {
  return statuts.filter(
    (s) => s !== t.statut && peutDeplacer(a, t, s) && !limiteAtteinte(a, t, s, etat),
  );
}

// ---------------------------------------------------------------------------
// Fiche ticket et Paramètres (P1-d)

/** Fiche en édition : un parent modifie tout ; les autres ont l'aperçu. */
export function peutEditer(a: Acteur): boolean {
  return a.profil === "parent";
}

/**
 * Formulaire de création permis : « complet » pour un parent, « simplifie »
 * (idée) pour un enfant ou la tablette avec un enfant choisi, null sinon.
 */
export function peutCreer(a: Acteur): "complet" | "simplifie" | null {
  if (a.profil === "parent") return "complet";
  if (a.profil === "enfant" && a.membreId) return "simplifie";
  return null;
}

/** Colonnes où le « + » propose de créer un ticket. */
export function statutsCreation(
  a: Acteur,
  etat: EtatTableau,
  statuts: readonly Statut[],
): Statut[] {
  const mode = peutCreer(a);
  if (mode === "complet") return [...statuts];
  if (mode === "simplifie") {
    // P3-b : boîte à idées fermée, plus d'idée (repli Q1) ; la création directe reste.
    return statuts.filter(
      (s) =>
        (s === "idee" && etat.reglages.boite_a_idees) ||
        (s === "a_faire" && etat.reglages.enfants_creent_directement),
    );
  }
  return [];
}

// ---------------------------------------------------------------------------
// P3-b : boîte à idées, envies, étoiles

/**
 * « J'ai une idée » : un parent toujours ; un enfant (lié, ou choisi sur la
 * tablette) tant que la boîte à idées est ouverte (repli Q1).
 */
export function peutProposerIdee(a: Acteur, reglages: Reglages): boolean {
  if (a.profil === "parent") return true;
  return a.profil === "enfant" && a.membreId !== null && reglages.boite_a_idees;
}

/** « Proposer une envie » : un enfant seulement, boîte ouverte et étoiles actives. */
export function peutProposerEnvie(a: Acteur, reglages: Reglages): boolean {
  return (
    a.profil === "enfant" &&
    a.membreId !== null &&
    reglages.boite_a_idees &&
    reglages.etoiles_actives !== false
  );
}

/** Corriger un solde d'étoiles : les parents. */
export function peutCorrigerEtoiles(a: Acteur): boolean {
  return a.profil === "parent";
}

/** Écran Paramètres : tout parent (moi.administration), jamais un écran. */
export function peutAdministrer(moi: Moi): boolean {
  return moi.administration && moi.profil === "parent";
}
