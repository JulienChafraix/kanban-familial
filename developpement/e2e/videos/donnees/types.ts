/**
 * Forme du jeu de démonstration des vidéos (lot P4-b, analyse 6.2), le même
 * en français et en anglais. Les prénoms de la famille fictive ne se
 * traduisent pas (Claire et Marc, parents ; Léa et Inès, enfants).
 */

export type Statut = "idee" | "a_faire" | "en_cours" | "en_attente" | "fait";

export interface TicketDemo {
  /** Clé interne, pour retrouver un ticket dans les prises. */
  cle?: "gite" | "chat" | "table" | "arroser";
  titre: string;
  projet: "quotidien" | "maison" | "vacances" | "ecole";
  statut: Statut;
  assignes?: string[];
  groupe?: "parents" | "enfants" | "tout_le_monde";
  picto?: string;
  nature?: "obligatoire" | "coup_de_main";
  priorite?: "basse" | "normale" | "haute";
  /** Échéance en jours depuis le jour de la prise, et son heure éventuelle. */
  echeance?: number;
  heure?: string;
  attente?: string;
  description?: string;
  /** Créé dans « À faire », puis passé dans « Fait » (étoile gagnée). */
  fini?: boolean;
}

export interface JeuDemo {
  langue: "fr" | "en";
  /** Renommage des projets et des groupes créés en français à l'installation. */
  projets: Partial<Record<TicketDemo["projet"], string>>;
  groupes: Partial<Record<NonNullable<TicketDemo["groupe"]>, string>>;
  tickets: TicketDemo[];
  /** L'idée de Léa, écrite depuis la tablette. */
  idee: { titre: string; picto: string; projet: TicketDemo["projet"] };
  /** La tâche récurrente déjà en place (à tour de rôle, lundi et jeudi). */
  recurrente: { titre: string; picto: string };
  /** Le modèle de tâche (pour chacun : Léa et Inès ; aujourd'hui). */
  modele: { nom: string; titre: string; picto: string };
  /** Prix des quatre envies préremplies, dans leur ordre, puis deux de plus. */
  envies: { prix: number[]; ajouts: { titre: string; picto: string; prix: number }[] };
  /** Motif de la correction des étoiles. */
  motifEtoiles: string;
  /** Le ticket créé dans la prise « fiche ». */
  nouveauTicket: { titre: string; picto: string };
  /** Titre du tableau de bord de la tablette et de sa carte. */
  tablette: { tableau: string; carte: string };
  /** Nom du téléphone d'essai de Claire (jamais à l'image). */
  telephone: string;
  /** Le libellé de la puce « Mes tâches » dans la langue de la vidéo. */
  mesTaches: string;
}
