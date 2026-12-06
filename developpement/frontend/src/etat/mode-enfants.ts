/**
 * Mode enfants du panneau (P3-b, analyse 3.9) : fonctions pures.
 *
 * Le mode enfants ne change aucun droit : il habille. Le choix est mémorisé
 * par écran (navigateur ou application), dans localStorage, jamais envoyé au
 * serveur.
 */
import type { Groupe, Membre, Moi, Statut, Ticket } from "../api/types.ts";
import type { Acteur } from "./droits.ts";
import { limiteAtteinte, peutDeplacer, peutPrendre, peutRendre } from "./droits.ts";
import type { EtatTableau } from "./tableau.ts";
import { trierTickets } from "./tableau.ts";
import type { Vue } from "./vues.ts";
import { groupeEnfants } from "./vues.ts";

/** Clé de localStorage du choix de cet écran. */
export const CLE_MODE_ENFANTS = "kanban-familial:mode-enfants";

/** Choix mémorisé : automatique (absent), allumé ou éteint. */
export type ChoixModeEnfants = "auto" | "allume" | "eteint";

/** Durée de l'appui maintenu qui éteint le mode sur l'écran partagé (repli Q2). */
export const APPUI_MAINTENU_MS = 2000;

/** Lit le choix de cet écran ; stockage absent, illisible ou inconnu : automatique. */
export function lireModeEnfants(stockage: Storage | null): ChoixModeEnfants {
  try {
    const valeur = stockage?.getItem(CLE_MODE_ENFANTS);
    return valeur === "allume" || valeur === "eteint" ? valeur : "auto";
  } catch {
    return "auto";
  }
}

/** Mémorise le choix de cet écran (sans effet si le stockage est refusé). */
export function ecrireModeEnfants(stockage: Storage | null, choix: ChoixModeEnfants): void {
  try {
    if (choix === "auto") stockage?.removeItem(CLE_MODE_ENFANTS);
    else stockage?.setItem(CLE_MODE_ENFANTS, choix);
  } catch {
    // Stockage refusé (navigation privée) : le choix vaut pour cette page.
  }
}

function tousEnfants(ids: readonly string[], etat: EtatTableau): boolean {
  return ids.length > 0 && ids.every((id) => etat.membres.get(id)?.role === "enfant");
}

/**
 * Le mode enfants est-il allumé ? Automatique : sur un écran partagé, ou si
 * la vue par personne vise le groupe Enfants, ou seulement des enfants.
 */
export function modeEnfantsActif(
  choix: ChoixModeEnfants,
  moi: Moi,
  vue: Vue | null,
  etat: EtatTableau,
): boolean {
  if (choix === "allume") return true;
  if (choix === "eteint") return false;
  if (moi.profil === "ecran") return true;
  if (!vue || vue.type !== "personne") return false;
  if (vue.groupe) {
    if (vue.groupe === groupeEnfants(etat)?.id) return true;
    return tousEnfants(etat.groupes.get(vue.groupe)?.membres ?? [], etat);
  }
  return tousEnfants(vue.membres ?? [], etat);
}

/** Valeur mémorisée par l'interrupteur : l'inverse de l'état affiché. */
export function basculerModeEnfants(actif: boolean): ChoixModeEnfants {
  return actif ? "eteint" : "allume";
}

/**
 * Interrupteur de l'en-tête : un appui simple pour un parent ; un appui
 * maintenu pour éteindre sur l'écran partagé ; aucun pour un enfant lié.
 */
export function typeInterrupteur(moi: Moi, actif: boolean): "simple" | "maintenu" | null {
  if (moi.profil === "parent") return "simple";
  if (moi.profil === "ecran") return actif ? "maintenu" : "simple";
  return null;
}

/** Enfants actifs, dans l'ordre des membres. */
export function enfantsActifs(etat: EtatTableau): Membre[] {
  return [...etat.membres.values()].filter((m) => m.role === "enfant" && !m.archive);
}

/**
 * Couloirs du tableau des enfants : tous les enfants actifs, ou les seuls
 * enfants visés par la vue (« Mes tâches » d'un enfant, un enfant choisi).
 */
export function enfantsAffiches(etat: EtatTableau, vue: Vue | null): Membre[] {
  const tous = enfantsActifs(etat);
  const vises = vue && vue.type === "personne" && !vue.groupe ? (vue.membres ?? []) : [];
  const choisis = tous.filter((m) => vises.includes(m.id));
  return choisis.length ? choisis : tous;
}

/**
 * Ordre des couloirs (lot P3-d, CA28) : le couloir de l'enfant choisi (sur
 * la tablette, ou l'enfant lié) d'abord, puis les autres dans leur ordre.
 * Sans enfant choisi (un parent), l'ordre ne change pas.
 */
export function couloirsDansLOrdre<T extends { id: string }>(enfants: readonly T[], choisi: string | null): T[] {
  const premier = choisi ? enfants.find((m) => m.id === choisi) : undefined;
  return premier ? [premier, ...enfants.filter((m) => m !== premier)] : [...enfants];
}

/** Tickets d'un couloir d'enfant : les siens, et ses idées sans assigné. */
export function ticketsDuCouloir(tickets: readonly Ticket[], membreId: string): Ticket[] {
  return trierTickets(
    tickets.filter(
      (t) =>
        t.assignes.includes(membreId) ||
        (t.assignes.length === 0 && t.statut === "idee" && t.cree_par === membreId),
    ),
  );
}

/** Groupe actif (non archivé) qui compte au moins un enfant actif. */
function groupeDEnfants(etat: EtatTableau, groupeId: string | null): Groupe | null {
  if (!groupeId) return null;
  const g = etat.groupes.get(groupeId);
  if (!g || g.archive) return null;
  const avecEnfant = g.membres.some((id) => {
    const m = etat.membres.get(id);
    return m?.role === "enfant" && !m.archive;
  });
  return avecEnfant ? g : null;
}

const STATUTS_A_PRENDRE: readonly Statut[] = ["a_faire", "en_cours", "en_attente"];

/**
 * « Qui veut s'en occuper ? » : tickets d'un groupe qui compte un enfant,
 * sans assigné, à faire, en cours ou en attente.
 */
export function ticketsAPrendre(etat: EtatTableau, tickets: readonly Ticket[]): Ticket[] {
  return trierTickets(
    tickets.filter(
      (t) =>
        t.assignes.length === 0 &&
        STATUTS_A_PRENDRE.includes(t.statut) &&
        groupeDEnfants(etat, t.groupe) !== null,
    ),
  );
}

/**
 * Avatars « C'est moi » d'un ticket à prendre (analyse 3.9.3) : les enfants
 * actifs de son groupe ; un enfant lié n'a que le sien ; un lecteur aucun.
 */
export function avatarsPrise(acteur: Acteur, t: Ticket, etat: EtatTableau): Membre[] {
  const g = groupeDEnfants(etat, t.groupe);
  if (!g || acteur.profil === "lecteur") return [];
  const enfants = g.membres
    .map((id) => etat.membres.get(id))
    .filter((m): m is Membre => m !== undefined && m.role === "enfant" && !m.archive);
  if (acteur.profil === "enfant" && !acteur.ecranPartage) {
    return enfants.filter((m) => m.id === acteur.membreId);
  }
  return enfants;
}

/**
 * Un enfant ne peut pas prendre ce ticket à cause de sa limite d'en-cours
 * (``peutPrendre`` pour lui) ; un parent n'a pas de limite et peut la
 * dépasser pour un enfant (relecture P3-b, mineur 8).
 */
export function priseBloquee(acteur: Acteur, t: Ticket, etat: EtatTableau, membreId: string): boolean {
  if (acteur.profil === "parent") return false;
  const enfant: Acteur = { profil: "enfant", membreId, ecranPartage: acteur.ecranPartage };
  return !peutPrendre(enfant, t, etat);
}

/** Les quatre gros boutons d'une carte du mode enfants. */
export type TypeActionEnfant = "commencer" | "finir" | "reprendre";

export interface ActionCarteEnfant {
  type: TypeActionEnfant;
  statut: Statut;
  /** Limite d'en-cours atteinte : bouton gris « Finis d'abord une tâche ». */
  bloquee: boolean;
}

/**
 * Bouton d'une carte d'un couloir (analyse 3.9.2), ou null : sur le couloir
 * de l'enfant choisi (tablette), de l'enfant lui-même, ou sur tous (parent).
 */
export function actionCarte(
  acteur: Acteur,
  t: Ticket,
  etat: EtatTableau,
  membreCouloir: string,
): ActionCarteEnfant | null {
  if (acteur.profil !== "parent" && acteur.membreId !== membreCouloir) return null;
  let type: TypeActionEnfant;
  let statut: Statut;
  if (t.statut === "a_faire") [type, statut] = ["commencer", "en_cours"];
  else if (t.statut === "en_cours") [type, statut] = ["finir", "fait"];
  else if (t.statut === "en_attente") [type, statut] = ["reprendre", "en_cours"];
  else return null;
  if (!peutDeplacer(acteur, t, statut)) return null;
  // Un parent n'a pas de limite et peut la dépasser pour un enfant.
  return { type, statut, bloquee: limiteAtteinte(acteur, t, statut, etat) };
}

/** « Pas moi » : une tâche de groupe prise par cet enfant, pas commencée. */
export function peutDirePasMoi(acteur: Acteur, t: Ticket, membreCouloir: string): boolean {
  return acteur.membreId === membreCouloir && peutRendre(acteur, t);
}

/**
 * « En pause » repliée : aucun couloir affiché n'a de ticket en attente.
 * Elle se déplie dès qu'il y en a un.
 */
export function enPauseRepliee(ticketsAffiches: readonly Ticket[]): boolean {
  return !ticketsAffiches.some((t) => t.statut === "en_attente");
}
