/**
 * Données de la page de démonstration : la famille fictive des maquettes
 * (Claire et Marc, parents ; Léa et Inès, enfants) et les tickets des
 * maquettes, avec des dates relatives à aujourd'hui.
 *
 * Ce dossier n'est pas construit dans le bundle et n'est pas analysé par le
 * test des données neutres : les prénoms d'exemple n'apparaissent qu'ici.
 */
import type { Groupe, Membre, Projet, Reglages, Ticket, UtilisateurHA } from "../src/api/types.ts";
import type { EtatEntite } from "../src/etat/parametres.ts";
import { dateLocaleISO } from "../src/etat/temps.ts";

export const CLAIRE = "claire";
export const MARC = "marc";
export const LEA = "lea";
export const INES = "ines";

export function membresDemo(): Membre[] {
  const m = (id: string, prenom: string, role: "parent" | "enfant", couleur: string): Membre => ({
    id,
    prenom,
    role,
    couleur,
    avatar: null,
    person: null,
    utilisateur_id: role === "parent" ? `compte-${id}` : null,
  });
  return [
    { ...m(CLAIRE, "Claire", "parent", "#c2410c"), person: "person.claire" },
    { ...m(MARC, "Marc", "parent", "#1d4ed8"), person: "person.marc" },
    m(LEA, "Léa", "enfant", "#7e22ce"),
    m(INES, "Inès", "enfant", "#be185d"),
  ];
}

export function groupesDemo(membres: Membre[]): Groupe[] {
  const ids = (role?: string) => membres.filter((x) => !role || x.role === role).map((x) => x.id);
  return [
    { id: "parents", nom: "Parents", regle_auto: "parent", membres: ids("parent") },
    { id: "enfants", nom: "Enfants", regle_auto: "enfant", membres: ids("enfant") },
    { id: "tout_le_monde", nom: "Tout le monde", regle_auto: "tous", membres: ids() },
  ];
}

export function projetsDemo(): Projet[] {
  return [
    { id: "quotidien", nom: "Quotidien", icone: "mdi:calendar-check", couleur: "#4f46e5", archive: false, nature_par_defaut: "coup_de_main" },
    { id: "maison", nom: "Maison", icone: "mdi:home", couleur: "#b45309", archive: false, nature_par_defaut: "coup_de_main" },
    { id: "vacances", nom: "Vacances", icone: "mdi:beach", couleur: "#0891b2", archive: false, nature_par_defaut: "coup_de_main" },
    { id: "ecole", nom: "École", icone: "mdi:school", couleur: "#65a30d", archive: false, nature_par_defaut: "obligatoire" },
  ];
}

/** Personnes de Home Assistant (hass.states), avec le compte lié. */
export function personnesDemo(): Record<string, EtatEntite> {
  const p = (id: string, nom: string, compte: string | null): [string, EtatEntite] => [
    `person.${id}`,
    { entity_id: `person.${id}`, state: "home", attributes: { friendly_name: nom, ...(compte ? { user_id: compte } : {}) } },
  ];
  return Object.fromEntries([
    p("claire", "Claire", "compte-claire"),
    p("marc", "Marc", "compte-marc"),
    p("mamie", "Mamie", null),
  ]);
}

/** Comptes Home Assistant (commande utilisateurs). */
export const COMPTE_TABLETTE = "compte-tablette";
export const COMPTE_INVITES = "compte-invites";
export function comptesDemo(): { id: string; nom: string; admin: boolean; actif: boolean }[] {
  return [
    { id: "compte-claire", nom: "Claire", admin: true, actif: true },
    { id: "compte-marc", nom: "Marc", admin: false, actif: true },
    { id: COMPTE_TABLETTE, nom: "Tablette cuisine", admin: false, actif: true },
    { id: COMPTE_INVITES, nom: "Invités", admin: false, actif: true },
  ];
}

export type { UtilisateurHA };

export const REGLAGES_DEMO: Reglages = {
  boite_a_idees: true,
  enfants_creent_directement: false,
  limite_en_cours_active: true,
  limite_en_cours: 3,
  archiver_fait: true,
  archiver_fait_apres_jours: 14,
};

const JOUR = 86_400_000;

function jour(decalage: number): string {
  return dateLocaleISO(new Date(Date.now() + decalage * JOUR));
}

function horodatage(decalage: number): string {
  return new Date(Date.now() + decalage * JOUR).toISOString();
}

/** Prochain samedi (ou aujourd'hui si c'est samedi). */
function prochainSamedi(): string {
  const d = new Date();
  const ecart = (6 - d.getDay() + 7) % 7;
  return jour(ecart === 0 ? 0 : ecart);
}

export function ticketsDemo(): Ticket[] {
  let ordre = 0;
  const t = (id: string, titre: string, projet: string, statut: Ticket["statut"], champs: Partial<Ticket> = {}): Ticket => {
    ordre += 1;
    return {
      id,
      titre,
      description: "",
      projet,
      statut,
      assignes: [],
      groupe: null,
      priorite: "normale",
      echeance: null,
      etiquettes: [],
      attente: null,
      ordre,
      recurrence_id: null,
      occurrence: null,
      cree_par: CLAIRE,
      cree_le: horodatage(-30 + ordre / 10),
      maj_le: horodatage(-1),
      fait_le: null,
      version: 1,
      archive_le: null,
      pris_par: null,
      picto: null,
      nature: projet === "ecole" ? "obligatoire" : "coup_de_main",
      ...champs,
    };
  };
  return [
    t("soiree-jeux", "Soirée jeux de société le vendredi", "quotidien", "idee", { cree_par: INES }),
    t("cabane", "Construire une cabane au fond du jardin", "maison", "idee", { cree_par: LEA }),
    t("gite", "Réserver le gîte en Bretagne", "vacances", "a_faire", {
      assignes: [CLAIRE],
      priorite: "haute",
      echeance: { date: jour(17), heure: null },
      description: "Comparer deux ou trois gîtes près de la mer.\nAcompte de 30 %.",
      etiquettes: ["été 2027"],
    }),
    t("chambre", "Ranger la chambre", "quotidien", "a_faire", {
      groupe: "enfants",
      picto: "🧸",
      echeance: { date: prochainSamedi(), heure: null },
    }),
    t("chat", "Nourrir le chat", "quotidien", "a_faire", {
      groupe: "enfants",
      picto: "🐱",
      echeance: { date: jour(0), heure: "18:00" },
    }),
    t("seau", "Choisir son seau et sa pelle", "vacances", "a_faire", { groupe: "enfants" }),
    t("plantes", "Arroser les plantes", "maison", "a_faire", { groupe: "tout_le_monde", picto: "🌱" }),
    // Coup de main d'adulte (Maison) : pas d'étoile.
    t("portail", "Repeindre le portail", "maison", "a_faire", { assignes: [MARC], picto: "mdi:format-paint" }),
    t("fournitures", "Liste des fournitures pour janvier", "ecole", "a_faire", {
      assignes: [LEA],
      picto: "🎒",
      echeance: { date: jour(38), heure: null },
    }),
    t("livre", "Rendre le livre à la médiathèque", "ecole", "a_faire", {
      groupe: "enfants",
      assignes: [LEA],
      pris_par: LEA,
      echeance: { date: jour(3), heure: null },
    }),
    t("jouets", "Trier les jouets pour le vide-grenier", "maison", "en_cours", { assignes: [LEA, INES], picto: "🧸" }),
    t("billets", "Comparer les billets de train", "vacances", "en_cours", { assignes: [MARC] }),
    t("assurance", "Souscrire l’assurance annulation", "vacances", "en_cours", { assignes: [CLAIRE] }),
    t("dentiste", "Prendre rendez-vous chez le dentiste pour Inès", "quotidien", "en_cours", {
      assignes: [CLAIRE],
      echeance: { date: jour(4), heure: null },
    }),
    t("volcans", "Exposé sur les volcans", "ecole", "en_cours", {
      assignes: [LEA],
      picto: "📚",
      echeance: { date: jour(-1), heure: null },
    }),
    t("lavabo", "Réparer la fuite du lavabo", "maison", "en_attente", {
      assignes: [MARC],
      picto: "🔧",
      priorite: "haute",
      echeance: { date: jour(7), heure: null },
      etiquettes: ["plomberie", "salle de bain"],
      description:
        "Le joint sous le lavabo de la **salle de bain** fuit.\n\n- [x] Couper l'arrivée d'eau\n- [ ] Acheter un joint\n\nTuto : https://www.home-assistant.io",
      attente: { motif: "Plombier le 4 déc.", relance_le: jour(6) },
    }),
    t("passeport", "Passeport de Léa", "vacances", "en_attente", {
      assignes: [CLAIRE],
      attente: { motif: "RDV mairie le 12 déc.", relance_le: null },
    }),
    t("table", "Mettre la table", "quotidien", "fait", { assignes: [INES], picto: "🍽️", fait_le: horodatage(-1) }),
    t("chaussures", "Commander les chaussures de foot", "quotidien", "fait", {
      assignes: [CLAIRE],
      fait_le: horodatage(-3),
    }),
    t("ampoule", "Changer l’ampoule du garage", "maison", "fait", { assignes: [MARC], fait_le: horodatage(-5) }),
    t("conges", "Poser les congés d’été", "vacances", "fait", { assignes: [CLAIRE], fait_le: horodatage(-8) }),
    // Fait il y a plus de 14 jours : masqué par le panneau.
    t("grenier", "Ranger le grenier", "maison", "fait", { assignes: [MARC], fait_le: horodatage(-20) }),
  ];
}
