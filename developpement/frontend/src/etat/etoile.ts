/**
 * Petite étoile d'un coup de main sur la carte (P1-d, 6.6 ; règle du commit
 * 246f294) : seuls les enfants gagnent des étoiles. Elle s'affiche pour un
 * coup de main confié à un enfant, ou à un groupe qui compte au moins un
 * enfant. Une tâche d'adulte du projet Maison n'en montre pas.
 *
 * P3-b : jamais sur une envie (elle ne rapporte rien), ni quand les étoiles
 * sont en pause (réglage etoiles_actives). Le mode enfants montre aussi
 * l'épingle « à faire quand même » d'une tâche obligatoire, selon la même
 * règle.
 */
import type { Ticket } from "../api/types.ts";
import type { EtatTableau } from "./tableau.ts";

/** Repère de nature d'un ticket d'enfant : étoile, épingle, ou rien. */
export type RepereNature = "etoile" | "epingle" | null;

/** Le ticket est-il confié à un enfant, ou à un groupe qui en compte un ? */
export function confieAUnEnfant(t: Ticket, etat: EtatTableau): boolean {
  const estEnfant = (id: string) => etat.membres.get(id)?.role === "enfant";
  if (t.assignes.some(estEnfant)) return true;
  if (t.groupe) {
    const groupe = etat.groupes.get(t.groupe);
    if (groupe?.membres.some(estEnfant)) return true;
  }
  return false;
}

export function repereNature(t: Ticket, etat: EtatTableau): RepereNature {
  if (t.envie) return null;
  if (etat.reglages.etoiles_actives === false) return null;
  if (!confieAUnEnfant(t, etat)) return null;
  return t.nature === "coup_de_main" ? "etoile" : "epingle";
}

export function afficheEtoile(t: Ticket, etat: EtatTableau): boolean {
  return repereNature(t, etat) === "etoile";
}
