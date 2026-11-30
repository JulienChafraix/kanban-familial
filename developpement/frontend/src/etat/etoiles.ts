/**
 * Étoiles côté panneau (P3-b, analyse 3.9.5) : fonctions pures. Le serveur
 * calcule les comptes ; le panneau ne prédit aucun gain, il lit ceux qui
 * sont publiés.
 */
import type { CompteEtoiles, Ticket } from "../api/types.ts";
import type { Acteur } from "./droits.ts";
import type { EtatTableau } from "./tableau.ts";
import { cleGain } from "./tableau.ts";

/** Disponible affiché : jamais sous zéro (fichier modifié à la main). */
export function disponibleAffiche(compte: CompteEtoiles | null | undefined): number {
  return Math.max(0, compte?.disponible ?? 0);
}

/** Réservé affiché : jamais sous zéro. */
export function reserveAffiche(compte: CompteEtoiles | null | undefined): number {
  return Math.max(0, compte?.reserve ?? 0);
}

/**
 * Total « cette semaine » : 0 une fois passé semaine_fin (le lundi suivant,
 * 0 h), sans attendre de nouvel événement (CL13) ; jamais négatif.
 */
export function semaineAffichee(compte: CompteEtoiles | null | undefined, maintenant: Date): number {
  if (!compte) return 0;
  const fin = new Date(compte.semaine_fin).getTime();
  if (!Number.isNaN(fin) && maintenant.getTime() >= fin) return 0;
  return Math.max(0, compte.semaine);
}

/** Étoiles qui manquent pour une envie de ce prix (0 : assez). */
export function manque(compte: CompteEtoiles | null | undefined, prix: number): number {
  return Math.max(0, prix - disponibleAffiche(compte));
}

/**
 * Rangée d'étoiles d'une envie : prix étoiles, pleines pour celles que
 * l'enfant a, vides (grises) pour celles qui manquent.
 */
export function rangeeEtoiles(compte: CompteEtoiles | null | undefined, prix: number): boolean[] {
  const n = disponibleAffiche(compte);
  return Array.from({ length: Math.max(0, prix) }, (_, i) => i < n);
}

/** Nombre de gains reçus pour ce ticket et cet enfant depuis le chargement. */
export function nombreGains(etat: EtatTableau, ticketId: string, membreId: string): number {
  return etat.gains.get(cleGain(ticketId, membreId)) ?? 0;
}

/**
 * Compte d'un enfant affiché à cet acteur (analyse 3.9.5) : sur la tablette,
 * l'enfant choisi seulement ; un enfant lié, le sien ; un parent, tous. Rien
 * si les étoiles sont en pause, ou si le serveur ne l'a pas envoyé.
 */
export function compteVisible(
  acteur: Acteur,
  etat: EtatTableau,
  membreId: string,
): CompteEtoiles | null {
  if (etat.reglages.etoiles_actives === false) return null;
  const membre = etat.membres.get(membreId);
  if (!membre || membre.role !== "enfant") return null;
  if (acteur.profil === "parent") return etat.etoiles.get(membreId) ?? null;
  if (acteur.profil === "enfant" && acteur.membreId === membreId) {
    return etat.etoiles.get(membreId) ?? null;
  }
  return null;
}

/** Envie réservée de cet enfant, de ce titre (« Demandée »). */
export function envieDemandee(etat: EtatTableau, membreId: string, titre: string): Ticket | undefined {
  for (const t of etat.tickets.values()) {
    if (t.envie?.etat === "reservee" && t.envie.membre === membreId && t.titre === titre) return t;
  }
  return undefined;
}
