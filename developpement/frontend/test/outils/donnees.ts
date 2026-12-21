/**
 * Données de test neutres (Parent A, Parent B, Enfant 1, Enfant 2), comme
 * côté Python : aucun prénom d'exemple dans les tests.
 */
import type {
  EnvieProposee,
  Groupe,
  Instantane,
  Membre,
  Modele,
  Moi,
  Projet,
  Recurrence,
  Reglages,
  ReglagesAssistants,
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
  etoiles_actives: true,
  prix_envie: 5,
  langue: "auto",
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

/**
 * Horodatage d'il y a `jours` jours : une carte faite reste affichée 14 jours
 * (archiver_fait_apres_jours) ; une date fixe finit par la cacher.
 */
export function ilYa(jours: number): string {
  return new Date(Date.now() - jours * 86_400_000).toISOString();
}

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

/**
 * P3-a : règle « Sortir les poubelles », lundi et jeudi à 20 h, à tour de
 * rôle entre Enfant 1 et Enfant 2 ; carte n° 15 ouverte (Enfant 1).
 */
export function regle(champs: Partial<Recurrence> = {}): Recurrence {
  return {
    id: "poubelles",
    regle: "FREQ=WEEKLY;BYDAY=MO,TH",
    debut: "2026-11-02",
    base: "dates_fixes",
    // P3-d : les tests de P3-a gardent l'ancien comportement (carte suivante
    // créée au passage en Fait) ; ceux de P3-d choisissent « le jour même ».
    apparition: "des_que_faite",
    attendue_le: null,
    qui: { mode: "tour_de_role", membres: [ENFANT_1, ENFANT_2] },
    fin: { type: "jamais", date: null, nombre: null },
    modele: {
      titre: "Sortir les poubelles",
      projet: "quotidien",
      description: "",
      priorite: "normale",
      etiquettes: [],
      groupe: null,
      heure: "20:00",
      picto: "🗑️",
      nature: null,
    },
    derniere_occurrence: 15,
    active: true,
    cree_par: PARENT_A,
    cree_le: "2026-11-02T09:00:00+00:00",
    maj_le: "2026-11-30T09:00:00+00:00",
    version: 15,
    derniere_date: "2026-11-30",
    dernier_membre: ENFANT_1,
    terminee_le: null,
    ...champs,
  };
}

/** P3-a : la carte n° 15 de la règle (ouverte, pour Enfant 1). */
export function carteRecurrente(champs: Partial<Ticket> = {}): Ticket {
  return ticket({
    id: "carte-15",
    titre: "Sortir les poubelles",
    projet: "quotidien",
    assignes: [ENFANT_1],
    echeance: { date: "2026-11-30", heure: "20:00" },
    recurrence_id: "poubelles",
    occurrence: 15,
    picto: "🗑️",
    nature: "coup_de_main",
    cree_par: null,
    cree_par_systeme: true,
    version: 2,
    ...champs,
  });
}

export function instantane(
  options: {
    moi?: Moi;
    tickets?: Ticket[];
    recurrences?: Recurrence[];
    reglages?: Partial<Reglages>;
    membres?: Membre[];
    groupes?: Groupe[];
    projets?: Projet[];
    protocole?: number;
    /** P3-e : modèles de tâches (absent : serveur sans modèles). */
    modeles?: Modele[];
    /** P3-h : envies proposées par les parents (absent : serveur d'avant P3-h). */
    enviesProposees?: EnvieProposee[];
    /** P3-n : réglage « Assistants IA » (absent : serveur d'avant 1.9.0). */
    assistants?: ReglagesAssistants | null;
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
    recurrences: options.recurrences ?? [],
    ...(options.modeles ? { modeles: options.modeles } : {}),
    ...(options.enviesProposees ? { envies_proposees: options.enviesProposees } : {}),
    ...(options.assistants !== undefined ? { assistants: options.assistants } : {}),
  };
}

/**
 * P3-h : envie proposée « Choisir le dessert » (5 étoiles, tous les
 * enfants), par Parent A.
 */
export function envieProposee(champs: Partial<EnvieProposee> = {}): EnvieProposee {
  return {
    id: "dessert",
    titre: "Choisir le dessert",
    picto: "🍨",
    prix: 5,
    pour: "tous",
    enfants: [],
    une_seule_fois: false,
    ordre: 0,
    archive: false,
    version: 1,
    cree_par: PARENT_A,
    cree_le: "2026-12-09T08:00:00+01:00",
    maj_le: "2026-12-09T08:00:00+01:00",
    ...champs,
  };
}

/** P3-h : trois envies proposées (3, 5 et 12 étoiles), dans l'ordre des parents 5, 12, 3. */
export function enviesProposees(): EnvieProposee[] {
  return [
    envieProposee(),
    envieProposee({ id: "parc", titre: "Une sortie au parc", picto: "🛝", prix: 12, ordre: 1 }),
    envieProposee({ id: "histoire", titre: "Une histoire en plus ce soir", picto: "📖", prix: 3, ordre: 2 }),
  ];
}

/**
 * P3-e : modèle « Ranger son linge » (chacun : Enfant 1 et Enfant 2,
 * aujourd'hui à 19:00, Maison, obligation).
 */
export function modele(champs: Partial<Modele> = {}): Modele {
  return {
    id: "linge",
    nom: "Ranger son linge",
    contenu: {
      titre: "Ranger son linge",
      projet: "maison",
      description: "",
      priorite: "normale",
      etiquettes: [],
      groupe: null,
      heure: "19:00",
      picto: "🧺",
      nature: "obligatoire",
    },
    pour: "chacun",
    membres: [ENFANT_1, ENFANT_2],
    echeance: { type: "aujourd_hui", jours: null },
    ordre: 1,
    archive: false,
    version: 1,
    cree_par: PARENT_A,
    cree_le: "2026-12-01T10:00:00+00:00",
    maj_le: "2026-12-01T10:00:00+00:00",
    ...champs,
  };
}

/** P3-e : les quatre modèles du jeu de test, dans leur ordre. */
export function quatreModeles(): Modele[] {
  const base = modele();
  return [
    base,
    modele({
      id: "table",
      nom: "Mettre la table",
      contenu: { ...base.contenu, titre: "Mettre la table", projet: "quotidien", groupe: "enfants", heure: null, picto: "🍽️", nature: "coup_de_main" },
      pour: "groupe",
      membres: [],
      ordre: 2,
    }),
    modele({
      id: "cartable",
      nom: "Préparer le cartable",
      contenu: { ...base.contenu, titre: "Préparer le cartable", projet: "ecole", heure: null, picto: "🎒", nature: null },
      echeance: { type: "demain", jours: null },
      ordre: 3,
    }),
    modele({
      id: "courses",
      nom: "Ranger les courses",
      contenu: { ...base.contenu, titre: "Ranger les courses", heure: null, picto: "🛒", nature: "coup_de_main" },
      pour: "ensemble",
      ordre: 4,
    }),
  ];
}
