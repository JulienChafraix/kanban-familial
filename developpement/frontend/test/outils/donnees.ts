/**
 * Données de test neutres (Parent A, Parent B, Enfant 1, Enfant 2), comme
 * côté Python : aucun prénom d'exemple dans les tests.
 */
import type {
  Groupe,
  Instantane,
  Membre,
  Moi,
  Projet,
  Reglages,
  Ticket,
} from "../../src/api/types.ts";

export const PARENT_A = "parent_a";
export const PARENT_B = "parent_b";
export const ENFANT_1 = "enfant_1";
export const ENFANT_2 = "enfant_2";

export function membres(): Membre[] {
  const m = (id: string, prenom: string, role: "parent" | "enfant", couleur: string): Membre => ({
    id,
    prenom,
    role,
    couleur,
    avatar: null,
    person: null,
    utilisateur_id: role === "parent" ? `utilisateur_${id}` : null,
    archive: false,
  });
  return [
    m(PARENT_A, "Parent A", "parent", "#4f46e5"),
    m(PARENT_B, "Parent B", "parent", "#b45309"),
    m(ENFANT_1, "Enfant 1", "enfant", "#0891b2"),
    m(ENFANT_2, "Enfant 2", "enfant", "#65a30d"),
  ];
}

export function groupes(liste: Membre[] = membres()): Groupe[] {
  const ids = (role?: string) => liste.filter((m) => !role || m.role === role).map((m) => m.id);
  return [
    { id: "parents", nom: "Parents", regle_auto: "parent", membres: ids("parent"), archive: false },
    { id: "enfants", nom: "Enfants", regle_auto: "enfant", membres: ids("enfant"), archive: false },
    { id: "tout_le_monde", nom: "Tout le monde", regle_auto: "tous", membres: ids(), archive: false },
  ];
}

export function projets(): Projet[] {
  return [
    { id: "quotidien", nom: "Quotidien", icone: "mdi:calendar-check", couleur: "#4f46e5", archive: false, nature_par_defaut: "coup_de_main" },
    { id: "maison", nom: "Maison", icone: "mdi:home", couleur: "#b45309", archive: false, nature_par_defaut: "coup_de_main" },
    { id: "vacances", nom: "Vacances", icone: "mdi:beach", couleur: "#0891b2", archive: false, nature_par_defaut: "coup_de_main" },
    { id: "ecole", nom: "École", icone: "mdi:school", couleur: "#65a30d", archive: false, nature_par_defaut: "obligatoire" },
  ];
}

export const REGLAGES: Reglages = {
  boite_a_idees: true,
  enfants_creent_directement: false,
  limite_en_cours_active: true,
  limite_en_cours: 3,
  archiver_fait: true,
  archiver_fait_apres_jours: 14,
  notifier_assignation: true,
  notifier_fait_enfant: true,
  notifier_idee: true,
  notifier_relance: true,
};

export const MOI_PARENT: Moi = {
  profil: "parent",
  membre_id: PARENT_A,
  ecran_partage: false,
  administration: true,
};
export const MOI_ENFANT: Moi = {
  profil: "enfant",
  membre_id: ENFANT_1,
  ecran_partage: false,
  administration: false,
};
export const MOI_ECRAN: Moi = {
  profil: "ecran",
  membre_id: null,
  ecran_partage: true,
  administration: false,
};
export const MOI_LECTEUR: Moi = {
  profil: "lecteur",
  membre_id: null,
  ecran_partage: false,
  administration: false,
};
/** Administrateur HA non lié : parent sans membre. */
export const MOI_ADMIN: Moi = {
  profil: "parent",
  membre_id: null,
  ecran_partage: false,
  administration: true,
};

let numero = 0;

export function ticket(champs: Partial<Ticket> = {}): Ticket {
  numero += 1;
  return {
    id: `t${numero}`,
    titre: `Ticket ${numero}`,
    description: "",
    projet: "maison",
    statut: "a_faire",
    assignes: [],
    groupe: null,
    priorite: "normale",
    echeance: null,
    etiquettes: [],
    attente: null,
    ordre: numero,
    recurrence_id: null,
    occurrence: null,
    cree_par: PARENT_A,
    cree_le: "2026-11-01T10:00:00+00:00",
    maj_le: "2026-11-01T10:00:00+00:00",
    fait_le: null,
    version: 1,
    archive_le: null,
    pris_par: null,
    picto: null,
    nature: "obligatoire",
    ...champs,
  };
}

export function instantane(
  options: {
    moi?: Moi;
    tickets?: Ticket[];
    reglages?: Partial<Reglages>;
    membres?: Membre[];
    groupes?: Groupe[];
    projets?: Projet[];
    protocole?: number;
  } = {},
): Instantane {
  const liste = options.membres ?? membres();
  return {
    protocole: options.protocole ?? 1,
    moi: options.moi ?? MOI_PARENT,
    reglages: { ...REGLAGES, ...options.reglages },
    membres: liste,
    groupes: options.groupes ?? groupes(liste),
    projets: options.projets ?? projets(),
    tickets: options.tickets ?? [],
  };
}
