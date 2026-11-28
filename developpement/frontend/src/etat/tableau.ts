/**
 * État du tableau côté panneau : réducteurs purs (analyse, 4.4).
 *
 * Chaque réducteur renvoie un nouvel état (les Map modifiées sont copiées),
 * ce qui permet à Lit de détecter les changements par simple comparaison.
 */
import type {
  Changement,
  Groupe,
  Instantane,
  Membre,
  Moi,
  Projet,
  Reglages,
  Ticket,
} from "../api/types.ts";

export interface EtatTableau {
  readonly protocole: number;
  readonly moi: Moi;
  readonly reglages: Reglages;
  readonly membres: ReadonlyMap<string, Membre>;
  readonly groupes: ReadonlyMap<string, Groupe>;
  readonly projets: ReadonlyMap<string, Projet>;
  readonly tickets: ReadonlyMap<string, Ticket>;
  /** Tickets retirés : id -> version au retrait (Infinity si supprimé). */
  readonly pierresTombales: ReadonlyMap<string, number>;
}

function parId<T extends { id: string }>(liste: readonly T[]): Map<string, T> {
  return new Map(liste.map((objet) => [objet.id, objet]));
}

/** Un instantané remplace tout l'état, pierres tombales comprises. */
export function depuisInstantane(instantane: Instantane): EtatTableau {
  return {
    protocole: instantane.protocole,
    moi: instantane.moi,
    reglages: instantane.reglages,
    membres: parId(instantane.membres),
    groupes: parId(instantane.groupes),
    projets: parId(instantane.projets),
    tickets: parId(instantane.tickets),
    pierresTombales: new Map(),
  };
}

/**
 * Ajoute ou remplace un ticket seulement s'il est plus récent que celui
 * qu'on connaît, et si aucune pierre tombale de version supérieure ou égale
 * n'existe (un résultat tardif ne fait pas réapparaître un ticket retiré).
 */
export function appliquerTicket(etat: EtatTableau, ticket: Ticket): EtatTableau {
  const connu = etat.tickets.get(ticket.id);
  if (ticket.archive_le) {
    // Résultat d'un « Écarter » : le ticket archivé quitte le tableau.
    if (connu && connu.version > ticket.version) return etat;
    return retirerTicket(etat, ticket.id, ticket.version);
  }
  if (connu && connu.version >= ticket.version) return etat;
  const tombe = etat.pierresTombales.get(ticket.id);
  if (tombe !== undefined && tombe >= ticket.version) return etat;
  const tickets = new Map(etat.tickets);
  tickets.set(ticket.id, ticket);
  return { ...etat, tickets };
}

function retirerTicket(etat: EtatTableau, id: string, version: number): EtatTableau {
  const tickets = new Map(etat.tickets);
  tickets.delete(id);
  const pierresTombales = new Map(etat.pierresTombales);
  pierresTombales.set(id, Math.max(version, pierresTombales.get(id) ?? 0));
  return { ...etat, tickets, pierresTombales };
}

function remplacerDans<T>(
  carte: ReadonlyMap<string, T>,
  id: string,
  objet: T | null,
): Map<string, T> {
  const copie = new Map(carte);
  if (objet === null) copie.delete(id);
  else copie.set(id, objet);
  return copie;
}

function appliquerUn(etat: EtatTableau, c: Changement): EtatTableau {
  switch (c.collection) {
    case "ticket": {
      if (c.action === "supprime") {
        return c.id ? retirerTicket(etat, c.id, Infinity) : etat;
      }
      const ticket = c.objet as Ticket | null;
      if (!ticket) return etat;
      if (c.action === "archive") return retirerTicket(etat, ticket.id, ticket.version);
      return appliquerTicket(etat, ticket);
    }
    case "membre":
    case "groupe":
    case "projet": {
      // Pas de version : appliqués dans l'ordre des événements.
      const id = c.id ?? (c.objet as { id?: string } | null)?.id;
      if (!id) return etat;
      const objet = c.action === "supprime" ? null : c.objet;
      if (c.collection === "membre") {
        return { ...etat, membres: remplacerDans(etat.membres, id, objet as Membre | null) };
      }
      if (c.collection === "groupe") {
        return { ...etat, groupes: remplacerDans(etat.groupes, id, objet as Groupe | null) };
      }
      return { ...etat, projets: remplacerDans(etat.projets, id, objet as Projet | null) };
    }
    case "reglages":
      return c.objet ? { ...etat, reglages: c.objet as Reglages } : etat;
    default:
      return etat;
  }
}

/** Applique les changements d'un événement, dans l'ordre. */
export function appliquerChangements(
  etat: EtatTableau,
  changements: readonly Changement[],
): EtatTableau {
  return changements.reduce(appliquerUn, etat);
}

export function remplacerMoi(etat: EtatTableau, moi: Moi): EtatTableau {
  return { ...etat, moi };
}

/** Ordre d'affichage dans une colonne : ordre, puis cree_le, puis id. */
export function comparerTickets(a: Ticket, b: Ticket): number {
  if (a.ordre !== b.ordre) return a.ordre - b.ordre;
  if (a.cree_le !== b.cree_le) return a.cree_le < b.cree_le ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export function trierTickets(tickets: Iterable<Ticket>): Ticket[] {
  return [...tickets].sort(comparerTickets);
}
