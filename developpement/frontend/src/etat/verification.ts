/**
 * P3-g : coups de main à vérifier (analyse 4.9), fonctions pures. Le serveur
 * calcule le champ verification du ticket ; le panneau ne prédit rien, il
 * lit ce qui est publié.
 */
import type { Membre, Ticket } from "../api/types.ts";
import { textes } from "../textes.ts";
import type { EtatTableau } from "./tableau.ts";
import { dateLocaleISO, formaterJour, heureLocale } from "./temps.ts";

/** Le ticket attend-il la vérification d'un parent ? (dans Fait, non archivé) */
export function estAVerifier(t: Ticket): boolean {
  return t.verification?.etat === "a_verifier" && t.statut === "fait" && !t.archive_le;
}

/**
 * Un parent a dit « Pas encore » : le ticket est revenu hors de Fait, avec
 * le mot facultatif du parent, jusqu'au prochain passage en Fait.
 */
export function estRefuse(t: Ticket): boolean {
  return t.verification?.etat === "refusee" && t.statut !== "fait";
}

/** Tickets à vérifier, du plus récent au plus ancien (maquette ValidationMobile). */
export function aVerifier(tickets: Iterable<Ticket>): Ticket[] {
  const depuis = (t: Ticket) => (t.verification?.etat === "a_verifier" ? t.verification.depuis : "");
  return [...tickets]
    .filter(estAVerifier)
    .sort((a, b) => (depuis(a) < depuis(b) ? 1 : depuis(a) > depuis(b) ? -1 : a.id < b.id ? -1 : 1));
}

/** Enfants dont l'étoile attend sur ce ticket (ordre des assignés), connus de l'état. */
export function enfantsEnAttente(t: Ticket, etat: EtatTableau): Membre[] {
  if (!estAVerifier(t) || t.verification?.etat !== "a_verifier") return [];
  return t.verification.enfants.map((id) => etat.membres.get(id)).filter((m): m is Membre => Boolean(m));
}

/** Étoiles en attente d'un enfant : une par ticket à vérifier qui le compte (« +N »). */
export function enAttente(tickets: Iterable<Ticket>, membreId: string): number {
  let n = 0;
  for (const t of tickets) {
    if (estAVerifier(t) && t.verification?.etat === "a_verifier" && t.verification.enfants.includes(membreId)) n += 1;
  }
  return n;
}

/** Le ticket attend-il l'étoile de cet enfant ? (carte du mode enfants) */
export function attendPour(t: Ticket, membreId: string | null): boolean {
  if (!estAVerifier(t) || t.verification?.etat !== "a_verifier") return false;
  return membreId === null || t.verification.enfants.includes(membreId);
}

/** Mot du parent d'un ticket refusé : le texte (peut être vide) et son auteur (absent : avatar neutre). */
export function motDuParent(t: Ticket, etat: EtatTableau): { mot: string; parent: Membre | undefined } | null {
  if (!estRefuse(t) || t.verification?.etat !== "refusee") return null;
  const v = t.verification;
  return { mot: v.mot ?? "", parent: v.par ? etat.membres.get(v.par) : undefined };
}

/**
 * Enfants qui gagnent tout de suite sur un ticket mixte : les assignés
 * enfants qui ne sont pas dans la liste de l'attente (Q7 : un refus leur
 * retire l'étoile, le formulaire le dit).
 */
export function gagnantsImmediats(t: Ticket, etat: EtatTableau): Membre[] {
  if (t.verification?.etat !== "a_verifier") return [];
  const attente = new Set(t.verification.enfants);
  return t.assignes
    .filter((id) => !attente.has(id))
    .map((id) => etat.membres.get(id))
    .filter((m): m is Membre => m?.role === "enfant");
}

/** « à l'instant », « il y a 5 min », « aujourd'hui à 19:20 », « hier à 19:20 », « lundi à 8:05 ». */
export function quandFini(depuis: string, maintenant: Date): string {
  const d = new Date(depuis);
  if (Number.isNaN(d.getTime())) return "";
  const v = textes.verification;
  const minutes = Math.floor((maintenant.getTime() - d.getTime()) / 60_000);
  if (minutes < 1) return v.aLInstant;
  if (minutes < 60) return v.ilYA(minutes);
  return textes.temps.aHeure(formaterJour(dateLocaleISO(d), maintenant), heureLocale(d));
}

/** Membres enfants soumis à la vérification (réglage par enfant), actifs. */
export function enfantsSoumis(etat: EtatTableau): Membre[] {
  return [...etat.membres.values()].filter((m) => m.role === "enfant" && !m.archive && m.coups_de_main_a_verifier === true);
}
