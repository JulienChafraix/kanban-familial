/**
 * Écran Paramètres (P1-d, section 8) : fonctions pures. Le serveur reste
 * juge ; ces fonctions servent à proposer, griser et prévenir.
 */
import type { Membre, Ticket, UtilisateurHA } from "../api/types.ts";
import { textes } from "../textes.ts";
import type { EtatTableau } from "./tableau.ts";
import { trierTickets } from "./tableau.ts";
import { localeCourante } from "../i18n/langue.ts";

/** État d'une entité vu dans hass.states. */
export interface EtatEntite {
  entity_id?: string;
  state?: string;
  attributes?: Record<string, unknown>;
}

export interface PersonneHA {
  entityId: string;
  nom: string;
  /** Compte HA lié à la personne (attribut user_id), s'il y en a un. */
  utilisateurId: string | null;
}

const RE_PERSON = /^person\.[a-z0-9_]+$/;

/** Format d'une entité person.<nom>, comme le serveur. */
export function estPersonValide(valeur: string): boolean {
  return RE_PERSON.test(valeur);
}

/** Entités person.* de hass.states, triées par nom ; null si states est absent. */
export function personnesHA(
  states: Readonly<Record<string, EtatEntite>> | undefined | null,
): PersonneHA[] | null {
  if (!states) return null;
  return Object.entries(states)
    .filter(([id]) => RE_PERSON.test(id))
    .map(([id, etat]) => {
      const attributs = etat?.attributes ?? {};
      const nom = typeof attributs.friendly_name === "string" ? attributs.friendly_name : id;
      const utilisateur = typeof attributs.user_id === "string" ? attributs.user_id : null;
      return { entityId: id, nom, utilisateurId: utilisateur };
    })
    .sort((a, b) => a.nom.localeCompare(b.nom, localeCourante()));
}

export interface CompteLiable {
  id: string;
  nom: string;
  /** Raison pour laquelle ce compte ne peut pas être lié (grisé), sinon null. */
  raison: string | null;
}

/**
 * Comptes proposés pour lier un membre : tous les comptes de ``utilisateurs``,
 * grisés s'ils sont des écrans, désactivés, inexistants ou déjà liés à un
 * autre membre. Le compte actuel du membre est toujours sélectionnable.
 */
export function utilisateursLiables(
  membre: Pick<Membre, "id" | "utilisateur_id"> | null,
  utilisateurs: readonly UtilisateurHA[],
): CompteLiable[] {
  const r = textes.parametres.membres.raisons;
  return utilisateurs.map((u) => {
    let raison: string | null = null;
    if (membre && u.id === membre.utilisateur_id) raison = null;
    else if (u.raisons.includes("inexistant")) raison = r.inexistant;
    else if (u.ecran) raison = r.ecran;
    else if (!u.actif) raison = r.desactive;
    else if (u.membre_id && u.membre_id !== membre?.id) raison = r.lie;
    return { id: u.id, nom: u.nom, raison };
  });
}

/**
 * Compte proposé quand on choisit une personne : son user_id, s'il est
 * liable pour ce membre. Une simple suggestion, jamais imposée (CL22).
 */
export function compteProposePourPersonne(
  personne: PersonneHA | undefined,
  membre: Pick<Membre, "id" | "utilisateur_id"> | null,
  utilisateurs: readonly UtilisateurHA[],
): string | null {
  if (!personne?.utilisateurId) return null;
  const compte = utilisateursLiables(membre, utilisateurs).find(
    (c) => c.id === personne.utilisateurId,
  );
  return compte && compte.raison === null ? compte.id : null;
}

function cite(t: Ticket, id: string): boolean {
  return t.assignes.includes(id) || t.pris_par === id || t.cree_par === id;
}

/**
 * Indication côté panneau : le membre apparaît-il dans un ticket du tableau ?
 * L'instantané ne contient ni les tickets archivés ni les règles : le refus
 * du serveur peut arriver quand même (section 7).
 */
export function historiqueMembre(etat: EtatTableau, id: string): boolean {
  for (const t of etat.tickets.values()) if (cite(t, id)) return true;
  return false;
}

/** Même indication pour un groupe libre. */
export function historiqueGroupe(etat: EtatTableau, id: string): boolean {
  for (const t of etat.tickets.values()) if (t.groupe === id) return true;
  return false;
}

/**
 * P2-a : tickets ouverts (idée, à faire, en cours, en attente) dont le membre
 * est assigné, dans l'ordre du tableau. C'est ce qui empêche son archivage ;
 * le serveur reste juge (règles de récurrence comprises).
 */
export function ticketsOuvertsMembre(etat: EtatTableau, id: string): Ticket[] {
  return trierTickets(
    [...etat.tickets.values()].filter((t) => t.statut !== "fait" && t.assignes.includes(id)),
  );
}

/** P2-a : tickets ouverts d'un groupe libre (même règle). */
export function ticketsOuvertsGroupe(etat: EtatTableau, id: string): Ticket[] {
  return trierTickets(
    [...etat.tickets.values()].filter((t) => t.statut !== "fait" && t.groupe === id),
  );
}

/**
 * P2-a : entity_id de la liste todo d'un projet, trouvée dans hass.states par
 * son attribut projet_id (l'entity_id vient du nom à la création et ne suit
 * pas les renommages). Null si elle n'existe pas (projet archivé, page de
 * démonstration sans états).
 */
export function entiteTodoDuProjet(
  states: Readonly<Record<string, EtatEntite>> | undefined | null,
  projetId: string,
): string | null {
  if (!states) return null;
  for (const [id, etat] of Object.entries(states)) {
    if (id.startsWith("todo.") && etat?.attributes?.projet_id === projetId) return id;
  }
  return null;
}

/** Tickets ouverts (non faits) d'un projet, sur le tableau. */
export function ouvertsDuProjet(etat: EtatTableau, projet: string): number {
  let n = 0;
  for (const t of etat.tickets.values()) if (t.projet === projet && t.statut !== "fait") n += 1;
  return n;
}

/** Palette proposée pour les membres et les projets (format #rrggbb). */
export const PALETTE: readonly string[] = [
  "#c2410c",
  "#1d4ed8",
  "#7e22ce",
  "#be185d",
  "#4f46e5",
  "#b45309",
  "#0891b2",
  "#65a30d",
];

/** Différence d'un formulaire avec l'objet d'origine (champs changés seulement). */
export function differenceObjet<T extends object>(
  origine: T,
  formulaire: Partial<T>,
): Partial<T> {
  const d: Partial<T> = {};
  for (const cle of Object.keys(formulaire) as (keyof T)[]) {
    if (JSON.stringify(formulaire[cle]) !== JSON.stringify(origine[cle])) d[cle] = formulaire[cle];
  }
  return d;
}
