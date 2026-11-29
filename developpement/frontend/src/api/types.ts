/**
 * Types de l'API WebSocket de l'intégration (lot P1-b, protocole 1).
 * Les noms de champs reprennent exactement ceux du serveur.
 */

export type Statut = "idee" | "a_faire" | "en_cours" | "en_attente" | "fait";
export const STATUTS: readonly Statut[] = [
  "idee",
  "a_faire",
  "en_cours",
  "en_attente",
  "fait",
];

export type Priorite = "basse" | "normale" | "haute";
export type Role = "parent" | "enfant";
export type Profil = "parent" | "enfant" | "ecran" | "lecteur";

export interface Echeance {
  date: string; // AAAA-MM-JJ, date locale sans fuseau
  heure: string | null; // HH:MM
}

export interface Attente {
  motif: string;
  relance_le: string | null; // AAAA-MM-JJ
}

export interface Ticket {
  id: string;
  titre: string;
  description: string;
  projet: string;
  statut: Statut;
  assignes: string[];
  groupe: string | null;
  priorite: Priorite;
  echeance: Echeance | null;
  etiquettes: string[];
  attente: Attente | null;
  ordre: number;
  recurrence_id: string | null;
  occurrence: number | null;
  cree_par: string | null;
  cree_le: string;
  maj_le: string;
  fait_le: string | null;
  version: number;
  archive_le: string | null;
  pris_par: string | null;
}

export interface Membre {
  id: string;
  prenom: string;
  role: Role;
  couleur: string;
  avatar: string | null;
  person: string | null;
  utilisateur_id: string | null;
}

export interface Groupe {
  id: string;
  nom: string;
  regle_auto: "parent" | "enfant" | "tous" | null;
  membres: string[]; // toujours calculés par le serveur
}

export interface Projet {
  id: string;
  nom: string;
  icone: string;
  couleur: string;
  archive: boolean;
}

export interface Reglages {
  boite_a_idees: boolean;
  enfants_creent_directement: boolean;
  limite_en_cours_active: boolean;
  limite_en_cours: number;
  archiver_fait: boolean;
  archiver_fait_apres_jours: number;
}

export interface Moi {
  profil: Profil;
  membre_id: string | null;
  ecran_partage: boolean;
  administration: boolean;
}

export interface Instantane {
  protocole: number;
  moi: Moi;
  reglages: Reglages;
  membres: Membre[];
  groupes: Groupe[];
  projets: Projet[];
  tickets: Ticket[];
}

export type Collection = "ticket" | "membre" | "groupe" | "projet" | "reglages";
export type ActionChangement =
  | "cree"
  | "modifie"
  | "supprime"
  | "archive"
  | "desarchive";

export interface Changement {
  collection: Collection;
  action: ActionChangement;
  id: string | null;
  objet: unknown;
}

export type EvenementAbonnement =
  | ({ type: "instantane" } & Instantane)
  | {
      type: "changements";
      origine: { membre_id: string | null; ecran_partage: boolean } | null;
      changements: Changement[];
    }
  | { type: "fin"; raison: string };

/** Erreur renvoyée par le serveur, ou par la bibliothèque (code 3). */
export interface ErreurServeur {
  code: string | number;
  message?: string;
}
