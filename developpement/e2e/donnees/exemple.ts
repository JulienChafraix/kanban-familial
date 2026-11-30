/**
 * Données d'exemple du bout en bout (lot P4) : la famille fictive des
 * maquettes, Claire et Marc (parents), Léa, Tom et Inès (enfants). Aucun vrai
 * prénom : ces cinq-là sont les seuls permis dans developpement/e2e/.
 */
import type { ClientHA } from "../outils/ha.ts";

export interface MembreExemple {
  prenom: string;
  id: string;
  role: "parent" | "enfant";
  kawaii?: string;
  /** Compte HA à lier (parents seulement), et sa personne éventuelle. */
  compte?: "claire" | "marc";
  person?: string;
}

/** Ordre de création dans les Paramètres. */
export const FAMILLE: readonly MembreExemple[] = [
  { prenom: "Léa", id: "lea", role: "enfant", kawaii: "renard" },
  { prenom: "Tom", id: "tom", role: "enfant", kawaii: "ours" },
  { prenom: "Inès", id: "ines", role: "enfant", kawaii: "lapin" },
  { prenom: "Claire", id: "claire", role: "parent", compte: "claire", person: "person.claire" },
  { prenom: "Marc", id: "marc", role: "parent", compte: "marc" },
];

export const PROJET_JARDIN = { nom: "Jardin", id: "jardin", icone: "mdi:flower" };
export const TICKET_POTAGER = "Arroser le potager";
export const TICKET_JOUETS = "Ranger les jouets";

export interface Ticket {
  id: string;
  titre: string;
  statut: string;
  assignes: string[];
  groupe: string | null;
  pris_par: string | null;
  cree_par: string | null;
  version: number;
  projet: string;
  picto: string | null;
}

export interface Tableau {
  membres: { id: string; prenom: string; role: string; utilisateur_id: string | null; person: string | null; avatar_kawaii: string | null }[];
  projets: { id: string; nom: string; icone: string }[];
  tickets: Ticket[];
}

export function tableau(client: ClientHA): Promise<Tableau> {
  return client.envoyer<Tableau>("kanban_familial/tableau");
}

export async function ticketParTitre(client: ClientHA, titre: string): Promise<Ticket | undefined> {
  return (await tableau(client)).tickets.find((t) => t.titre === titre);
}

/** Ticket du groupe Enfants, créé par l'API (préparation du parcours 4). */
export async function creerTicketEnfants(client: ClientHA, titre: string): Promise<Ticket> {
  const { ticket } = await client.envoyer<{ ticket: Ticket }>("kanban_familial/ticket/creer", {
    titre,
    projet: "quotidien",
    groupe: "enfants",
    statut: "a_faire",
    picto: "🧸",
  });
  return ticket;
}
