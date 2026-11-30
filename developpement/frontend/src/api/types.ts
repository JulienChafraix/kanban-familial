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
/** Nature d'une tâche (P1-d) : seul un coup de main rapporte une étoile (P3-b). */
export type Nature = "obligatoire" | "coup_de_main";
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
  /** Émoji ou icône mdi:nom (P1-d) ; null : aucun. */
  picto: string | null;
  nature: Nature;
}

export interface Membre {
  id: string;
  prenom: string;
  role: Role;
  couleur: string;
  avatar: string | null;
  person: string | null;
  utilisateur_id: string | null;
  /** P2-a : archivé, il disparaît des choix ; son historique reste. */
  archive: boolean;
}

export interface Groupe {
  id: string;
  nom: string;
  regle_auto: "parent" | "enfant" | "tous" | null;
  membres: string[]; // toujours calculés par le serveur (sans les archivés)
  /** P2-a : un groupe libre archivé disparaît des choix. */
  archive: boolean;
}

export interface Projet {
  id: string;
  nom: string;
  icone: string;
  couleur: string;
  archive: boolean;
  /** Nature préremplie des nouveaux tickets du projet (P1-d). */
  nature_par_defaut: Nature;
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
  /** Lecteur parce que son compte est lié à un membre archivé (P2-a, CL15). */
  membre_archive?: boolean;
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

/** « ecrans » (P1-d) : écrans partagés changés, sans contenu : relire moi. */
export type Collection = "ticket" | "membre" | "groupe" | "projet" | "reglages" | "ecrans";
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
  /** Champs fautifs (P1-d) : chemins du schéma ou champ du modèle. */
  champs?: string[];
}

/** Raison qui empêche un compte d'être un écran partagé (commande utilisateurs). */
export type RaisonCompte = "inexistant" | "desactive" | "systeme" | "admin" | "lie";

/** Compte HA vu par les Paramètres (jamais son nom de connexion). */
export interface UtilisateurHA {
  id: string;
  nom: string;
  admin: boolean;
  actif: boolean;
  ecran: boolean;
  membre_id: string | null;
  eligible_ecran: boolean;
  raisons: RaisonCompte[];
}
