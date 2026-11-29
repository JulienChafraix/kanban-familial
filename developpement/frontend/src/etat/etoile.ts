/**
 * Petite étoile d'un coup de main sur la carte (P1-d, 6.6 ; règle du commit
 * 246f294) : seuls les enfants gagnent des étoiles. Elle s'affiche pour un
 * coup de main confié à un enfant, ou à un groupe qui compte au moins un
 * enfant. Une tâche d'adulte du projet Maison n'en montre pas.
 */
import type { Ticket } from "../api/types.ts";
import type { EtatTableau } from "./tableau.ts";

export function afficheEtoile(t: Ticket, etat: EtatTableau): boolean {
  if (t.nature !== "coup_de_main") return false;
  const estEnfant = (id: string) => etat.membres.get(id)?.role === "enfant";
  if (t.assignes.some(estEnfant)) return true;
  if (t.groupe) {
    const groupe = etat.groupes.get(t.groupe);
    if (groupe?.membres.some(estEnfant)) return true;
  }
  return false;
}
