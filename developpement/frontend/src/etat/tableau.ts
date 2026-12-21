/**
 * État du tableau côté panneau : réducteurs purs (analyse, 4.4).
 *
 * Chaque réducteur renvoie un nouvel état (les Map modifiées sont copiées),
 * ce qui permet à Lit de détecter les changements par simple comparaison.
 */
import type {
  Changement,
  CompteEtoiles,
  EnvieProposee,
  Groupe,
  Instantane,
  Membre,
  Modele,
  Moi,
  MouvementEtoiles,
  Projet,
  Recurrence,
  Reglages,
  ReglagesAssistants,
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
  /** P3-a : règles des tâches récurrentes (versionnées, comme les tickets). */
  readonly recurrences: ReadonlyMap<string, Recurrence>;
  /** Tickets retirés : id -> version au retrait (Infinity si supprimé). */
  readonly pierresTombales: ReadonlyMap<string, number>;
  /** P3-b : comptes d'étoiles visibles, par membre. */
  readonly etoiles: ReadonlyMap<string, CompteEtoiles>;
  /**
   * P3-b : gains reçus par les événements depuis le chargement, par paire
   * « ticket:membre » (nombre). La félicitation compare ce nombre avant et
   * après un passage en Fait : elle ne prédit rien.
   */
  readonly gains: ReadonlyMap<string, number>;
  /**
   * P3-e : modèles de tâches (parents seulement). null : le serveur n'en
   * envoie pas (le bouton « Modèles » est masqué).
   */
  readonly modeles: ReadonlyMap<string, Modele> | null;
  /**
   * P3-e : tickets créés depuis un modèle par **ce panneau**, lors de la
   * dernière application (mise en valeur jusqu'à la suivante, « Annuler »
   * ou un rechargement). Côté client seulement.
   */
  readonly derniersCrees: ReadonlySet<string>;
  /**
   * P3-h : envies proposées par les parents, telles que le serveur les
   * envoie à cet utilisateur (retirées comprises pour un parent). null : le
   * serveur n'en envoie pas (avant 1.5.0) ; rien ne s'affiche alors.
   */
  readonly enviesProposees: ReadonlyMap<string, EnvieProposee> | null;
  /**
   * P3-n : réglage « Assistants IA » (parents seulement). null : le serveur
   * ne l'envoie pas (autre profil, ou avant 1.9.0). Un nouvel objet à
   * chaque changement de la collection, même de version égale : un geste
   * journalisé republie le réglage, et le bloc relit alors son journal.
   */
  readonly assistants: ReglagesAssistants | null;
}

/** Clé d'une paire (ticket, enfant) dans EtatTableau.gains. */
export function cleGain(ticketId: string, membreId: string): string {
  return `${ticketId}:${membreId}`;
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
    recurrences: parId(instantane.recurrences ?? []),
    pierresTombales: new Map(),
    etoiles: new Map(Object.entries(instantane.etoiles ?? {})),
    gains: new Map(),
    modeles: instantane.modeles ? parId(instantane.modeles) : null,
    derniersCrees: new Set(),
    enviesProposees: instantane.envies_proposees ? parId(instantane.envies_proposees) : null,
    assistants: instantane.assistants ?? null,
  };
}

/** P3-e : tickets à mettre en valeur (dernière application de ce panneau). */
export function marquerCrees(etat: EtatTableau, ids: Iterable<string>): EtatTableau {
  return { ...etat, derniersCrees: new Set(ids) };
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

/**
 * P3-c : pierres tombales gardées au plus entre deux instantanés. Une
 * tablette peut rester abonnée des semaines sans reconnexion : on oublie
 * les plus anciennes. Une pierre ne sert qu'à écarter un résultat ou un
 * événement en retard de quelques secondes ; il faudrait 256 autres
 * retraits entre-temps pour qu'un ticket retiré revienne (relecture P3-c,
 * tour 1).
 */
export const PIERRES_TOMBALES_MAX = 256;

function retirerTicket(etat: EtatTableau, id: string, version: number): EtatTableau {
  const tickets = new Map(etat.tickets);
  tickets.delete(id);
  const pierresTombales = new Map(etat.pierresTombales);
  const tombe = Math.max(version, pierresTombales.get(id) ?? 0);
  // La plus récente en dernier (ordre d'insertion des Map) : on purge par le début.
  pierresTombales.delete(id);
  pierresTombales.set(id, tombe);
  for (const ancienne of pierresTombales.keys()) {
    if (pierresTombales.size <= PIERRES_TOMBALES_MAX) break;
    pierresTombales.delete(ancienne);
  }
  return { ...etat, tickets, pierresTombales, gains: sansGainsDe(etat.gains, id) };
}

/**
 * P3-c : les gains d'un ticket qui quitte l'état (archivé, supprimé) sont
 * oubliés. Une tablette peut rester connectée des semaines : la table ne
 * garde que les tickets présents (analyse 3.11).
 */
function sansGainsDe(gains: ReadonlyMap<string, number>, ticketId: string): ReadonlyMap<string, number> {
  const prefixe = `${ticketId}:`;
  let copie: Map<string, number> | null = null;
  for (const cle of gains.keys()) {
    if (!cle.startsWith(prefixe)) continue;
    copie ??= new Map(gains);
    copie.delete(cle);
  }
  return copie ?? gains;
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
    case "recurrence":
      return appliquerRecurrence(etat, c);
    case "etoiles":
      return appliquerEtoiles(etat, c);
    case "modele":
      return appliquerModele(etat, c);
    case "envie_proposee":
      return appliquerEnvieProposee(etat, c);
    case "assistants":
      return appliquerAssistants(etat, c);
    default:
      return etat;
  }
}

/**
 * P3-n : le réglage n'est remplacé que par une version au moins égale (un
 * geste journalisé le republie tel quel : l'objet change, le bloc relit son
 * journal). Sans réglage connu (non-parent), rien.
 */
function appliquerAssistants(etat: EtatTableau, c: Changement): EtatTableau {
  const reglages = c.objet as ReglagesAssistants | null;
  if (!etat.assistants || !reglages) return etat;
  if (reglages.version < etat.assistants.version) return etat;
  return { ...etat, assistants: { ...reglages } };
}

/**
 * P3-a : une règle n'est remplacée que par une version plus récente (un
 * événement en retard n'écrase pas une génération) ; supprimée, elle part.
 */
function appliquerRecurrence(etat: EtatTableau, c: Changement): EtatTableau {
  const regle = c.objet as Recurrence | null;
  const id = c.id ?? regle?.id;
  if (!id) return etat;
  if (c.action === "supprime" || !regle) {
    if (!etat.recurrences.has(id)) return etat;
    return { ...etat, recurrences: remplacerDans(etat.recurrences, id, null) };
  }
  const connue = etat.recurrences.get(id);
  if (connue && connue.version >= regle.version) return etat;
  return { ...etat, recurrences: remplacerDans(etat.recurrences, id, regle) };
}

/**
 * P3-e : un modèle n'est remplacé que par une version plus récente ;
 * supprimé, il part. Sans liste de modèles (serveur ancien), rien.
 */
function appliquerModele(etat: EtatTableau, c: Changement): EtatTableau {
  if (!etat.modeles) return etat;
  const modele = c.objet as Modele | null;
  const id = c.id ?? modele?.id;
  if (!id) return etat;
  if (c.action === "supprime" || !modele) {
    if (!etat.modeles.has(id)) return etat;
    return { ...etat, modeles: remplacerDans(etat.modeles, id, null) };
  }
  const connu = etat.modeles.get(id);
  if (connu && connu.version >= modele.version) return etat;
  return { ...etat, modeles: remplacerDans(etat.modeles, id, modele) };
}

/**
 * P3-h : une envie proposée n'est remplacée que par une version plus
 * récente ; supprimée (ou devenue invisible pour cet utilisateur), elle
 * part. Sans liste (serveur ancien), rien.
 */
function appliquerEnvieProposee(etat: EtatTableau, c: Changement): EtatTableau {
  if (!etat.enviesProposees) return etat;
  const envie = c.objet as EnvieProposee | null;
  const id = c.id ?? envie?.id;
  if (!id) return etat;
  if (c.action === "supprime" || !envie) {
    if (!etat.enviesProposees.has(id)) return etat;
    return { ...etat, enviesProposees: remplacerDans(etat.enviesProposees, id, null) };
  }
  const connue = etat.enviesProposees.get(id);
  if (connue && connue.version >= envie.version) return etat;
  return { ...etat, enviesProposees: remplacerDans(etat.enviesProposees, id, envie) };
}

/**
 * P3-b : compte d'un enfant, et gains de la publication (comptés par paire
 * ticket et enfant, pour la félicitation « +1 étoile »).
 */
function appliquerEtoiles(etat: EtatTableau, c: Changement): EtatTableau {
  const compte = c.objet as CompteEtoiles | null;
  const id = c.id ?? compte?.membre_id;
  if (!id) return etat;
  const etoiles = remplacerDans(etat.etoiles, id, c.action === "supprime" ? null : compte);
  const recus = (c.mouvements ?? []).filter(
    (m: MouvementEtoiles) => m.type === "gain" && m.ticket_id !== null,
  );
  if (!recus.length) return { ...etat, etoiles };
  const gains = new Map(etat.gains);
  for (const m of recus) {
    const cle = cleGain(m.ticket_id as string, m.membre);
    gains.set(cle, (gains.get(cle) ?? 0) + 1);
  }
  return { ...etat, etoiles, gains };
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
