/**
 * Données de la page de démonstration : la famille fictive des maquettes
 * (Claire et Marc, parents ; Léa et Inès, enfants ; Tom, archivé depuis
 * P2-a) et les tickets des maquettes, avec des dates relatives à
 * aujourd'hui.
 *
 * Ce dossier n'est pas construit dans le bundle et n'est pas analysé par le
 * test des données neutres : les prénoms d'exemple n'apparaissent qu'ici.
 */
import type { EnvieProposee, Groupe, Membre, Modele, Projet, Reglages, Ticket, UtilisateurHA } from "../src/api/types.ts";
import type { EtatEntite } from "../src/etat/parametres.ts";
import { dateLocaleISO } from "../src/etat/temps.ts";

export const CLAIRE = "claire";
export const MARC = "marc";
export const LEA = "lea";
export const INES = "ines";
/** P2-a : un membre archivé (il reste dans l'historique). */
export const TOM = "tom";

export function membresDemo(): Membre[] {
  const m = (id: string, prenom: string, role: "parent" | "enfant", couleur: string): Membre => ({
    id,
    prenom,
    role,
    couleur,
    avatar: null,
    person: null,
    utilisateur_id: role === "parent" ? `compte-${id}` : null,
    archive: false,
  });
  return [
    // P3-b : avatars kawaii de la maquette (renard, ours, chat, lapin).
    { ...m(CLAIRE, "Claire", "parent", "#c2410c"), person: "person.claire", avatar_kawaii: "renard" },
    // P2-b : Marc ne veut pas des idées à valider.
    { ...m(MARC, "Marc", "parent", "#1d4ed8"), person: "person.marc", notifications_coupees: ["idee"], avatar_kawaii: "ours" },
    { ...m(LEA, "Léa", "enfant", "#7e22ce"), avatar_kawaii: "chat" },
    // P3-g : un parent vérifie les coups de main d'Inès avant que l'étoile arrive.
    { ...m(INES, "Inès", "enfant", "#be185d"), avatar_kawaii: "lapin", coups_de_main_a_verifier: true },
    { ...m(TOM, "Tom", "enfant", "#0f766e"), archive: true, avatar_kawaii: "koala" },
  ];
}

/** P2-a : groupes libres, dont un archivé. */
export function groupesLibresDemo(): Groupe[] {
  return [
    { id: "les_grands", nom: "Les grands", regle_auto: null, membres: [LEA], archive: false },
    { id: "chorale", nom: "Chorale du mercredi", regle_auto: null, membres: [INES, TOM], archive: true },
  ];
}

export function groupesDemo(membres: Membre[]): Groupe[] {
  const actifs = membres.filter((x) => !x.archive);
  const ids = (role?: string) => actifs.filter((x) => !role || x.role === role).map((x) => x.id);
  return [
    { id: "parents", nom: "Parents", regle_auto: "parent", membres: ids("parent"), archive: false },
    { id: "enfants", nom: "Enfants", regle_auto: "enfant", membres: ids("enfant"), archive: false },
    { id: "tout_le_monde", nom: "Tout le monde", regle_auto: "tous", membres: ids(), archive: false },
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

/**
 * P2-a : listes todo des projets non archivés (hass.states), retrouvées par
 * leur attribut projet_id.
 */
export function entitesDemo(): Record<string, EtatEntite> {
  const liste = (id: string, projet: string, nom: string): [string, EtatEntite] => [
    `todo.${id}`,
    { entity_id: `todo.${id}`, state: "0", attributes: { friendly_name: `Kanban ${nom}`, projet_id: projet } },
  ];
  return Object.fromEntries([
    liste("kanban_quotidien", "quotidien", "Quotidien"),
    liste("kanban_maison", "maison", "Maison"),
    liste("kanban_vacances", "vacances", "Vacances"),
    liste("kanban_ecole", "ecole", "École"),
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
  notifier_assignation: true,
  notifier_fait_enfant: true,
  notifier_idee: true,
  notifier_relance: true,
  notifier_verification: true,
  etoiles_actives: true,
  prix_envie: 5,
  langue: "auto",
};

/**
 * P2-b : téléphones des parents (notifications/destinataires). Claire a
 * deux téléphones, Marc aucun.
 */
export function destinatairesDemo(membres: Membre[]): {
  membre_id: string;
  cibles: { service: string; lien: boolean }[];
  notifications_coupees: string[];
}[] {
  const telephones: Record<string, { service: string; lien: boolean }[]> = {
    [CLAIRE]: [
      { service: "notify.mobile_app_telephone_de_claire", lien: true },
      { service: "notify.tablette_de_claire", lien: false },
    ],
  };
  return membres
    .filter((x) => x.role === "parent" && !x.archive)
    .map((x) => ({
      membre_id: x.id,
      cibles: telephones[x.id] ?? [],
      notifications_coupees: [...(x.notifications_coupees ?? [])],
    }));
}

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
    // P2-b : créé par l'automatisation du lave-linge (conception, section 9).
    t("linge", "Étendre le linge", "quotidien", "a_faire", {
      groupe: "enfants",
      picto: "🧺",
      cree_par: null,
      cree_par_systeme: true,
      echeance: { date: jour(0), heure: null },
      cree_le: horodatage(-0.1),
      maj_le: horodatage(-0.1),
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
    // P2-b : relancé ce matin par le travail quotidien, en tête de colonne.
    t("chauffagiste", "Appeler le chauffagiste", "maison", "en_attente", {
      assignes: [CLAIRE],
      picto: "🔥",
      ordre: -1,
      attente: { motif: "Devis promis pour lundi", relance_le: jour(-1), relance_faite: true },
    }),
    t("passeport", "Passeport de Léa", "vacances", "en_attente", {
      assignes: [CLAIRE],
      attente: { motif: "RDV mairie le 12 déc.", relance_le: null },
    }),
    t("table", "Mettre la table", "quotidien", "fait", { assignes: [INES], picto: "🍽️", fait_le: horodatage(-1) }),
    // P3-g : un coup de main d'Inès à vérifier, et un autre renvoyé avec un mot.
    t("lave-vaisselle", "Vider le lave-vaisselle", "quotidien", "fait", {
      assignes: [INES],
      picto: "🧽",
      fait_le: horodatage(-5 / 1440),
      verification: { etat: "a_verifier", id: "verif-demo", enfants: [INES], depuis: horodatage(-5 / 1440) },
    }),
    t("serviettes", "Plier les serviettes", "maison", "a_faire", {
      assignes: [INES],
      picto: "🧺",
      verification: { etat: "refusee", par: CLAIRE, le: horodatage(-0.05), mot: "Il manque celles de la salle de bain." },
    }),
    // P3-b : tickets de la maquette VueEnfants (tableau des enfants).
    t("piano-jour", "Jouer du piano 10 minutes", "quotidien", "a_faire", {
      assignes: [LEA],
      picto: "🎹",
      nature: "obligatoire",
      cree_le: horodatage(-2),
    }),
    t("mediatheque", "Rendre les DVD à la médiathèque", "quotidien", "en_attente", {
      assignes: [LEA],
      picto: "📀",
      nature: "obligatoire",
      attente: { motif: "Elle rouvre le 2 déc.", relance_le: null },
    }),
    t("chat-matin", "Nourrir le chat ce matin", "quotidien", "fait", {
      assignes: [LEA],
      picto: "🐱",
      fait_le: horodatage(-0.2),
    }),
    t("dents", "Se brosser les dents", "quotidien", "a_faire", {
      assignes: [INES],
      picto: "🪥",
      nature: "obligatoire",
      echeance: { date: jour(0), heure: "20:00" },
    }),
    t("couverts", "Ranger les couverts", "quotidien", "a_faire", {
      groupe: "enfants",
      picto: "🍴",
      echeance: { date: jour(0), heure: "19:00" },
    }),
    // P3-e : un « Ranger son linge » encore ouvert pour Inès, né du modèle.
    t("linge-ines", "Ranger son linge", "maison", "a_faire", {
      assignes: [INES],
      picto: "🧺",
      nature: "obligatoire",
      modele_id: "linge",
      description: "Le linge plié est sur ton lit : range-le dans ton armoire.",
      echeance: { date: jour(0), heure: "19:00" },
    }),
    t("jeux-route", "Préparer les jeux pour la route", "vacances", "a_faire", { groupe: "enfants", picto: "🎲" }),
    // P3-b : une envie en attente (5 étoiles mises de côté).
    t("film", "Choisir le film du vendredi", "quotidien", "idee", {
      assignes: [LEA],
      cree_par: LEA,
      picto: "🎬",
      nature: "obligatoire",
      cree_le: horodatage(-1),
      // P3-h : demandée dans la liste des parents.
      envie: { membre: LEA, prix: 5, etat: "reservee", proposee: "film" },
    }),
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

/**
 * P3-h : sept envies proposées par les parents (maquettes EnviesEnfant et
 * ParametresEnvies), de 2 à 12 étoiles : « Pizza maison » une seule fois,
 * « Un quart d'heure de jeu vidéo » pour Léa seulement. Léa en voit 7,
 * Inès 6.
 */
export function enviesDemo(): EnvieProposee[] {
  const cree = horodatage(-10);
  const e = (id: string, titre: string, picto: string, prix: number, ordre: number, champs: Partial<EnvieProposee> = {}) => ({
    id,
    titre,
    picto,
    prix,
    pour: "tous" as const,
    enfants: [],
    une_seule_fois: false,
    ordre,
    archive: false,
    version: 1,
    cree_par: CLAIRE,
    cree_le: cree,
    maj_le: cree,
    ...champs,
  });
  return [
    e("histoire", "Une histoire en plus ce soir", "📖", 2, 1),
    e("dessert", "Choisir le dessert", "🍨", 3, 2),
    e("film", "Choisir le film du vendredi", "🎬", 5, 3),
    e("parc", "Sortie au parc avec papa ou maman", "🛝", 12, 4),
    e("gouter", "Choisir le goûter", "🧁", 4, 5),
    e("pizza", "Pizza maison le samedi", "🍕", 8, 6, { une_seule_fois: true }),
    e("jeu_video", "Un quart d'heure de jeu vidéo", "🎮", 6, 7, { pour: "certains", enfants: [LEA] }),
  ];
}

/**
 * P3-e : les quatre modèles des maquettes, dans leur ordre. « Préparer le
 * cartable » vise aussi Tom, archivé : l'avertissement apparaît.
 */
export function modelesDemo(): Modele[] {
  const cree = horodatage(-10);
  const m = (
    id: string,
    nom: string,
    ordre: number,
    contenu: Partial<Modele["contenu"]>,
    champs: Partial<Modele>,
  ): Modele => ({
    id,
    nom,
    contenu: {
      titre: nom,
      projet: "maison",
      description: "",
      priorite: "normale",
      etiquettes: [],
      groupe: null,
      heure: null,
      picto: null,
      nature: null,
      ...contenu,
    },
    pour: "chacun",
    membres: [],
    echeance: { type: "aujourd_hui", jours: null },
    ordre,
    archive: false,
    version: 1,
    cree_par: CLAIRE,
    cree_le: cree,
    maj_le: cree,
    ...champs,
  });
  return [
    m(
      "linge",
      "Ranger son linge",
      1,
      {
        picto: "🧺",
        heure: "19:00",
        nature: "obligatoire",
        description: "Le linge plié est sur ton lit : range-le dans ton armoire.",
      },
      { membres: [LEA, INES] },
    ),
    m(
      "table",
      "Mettre la table",
      2,
      { picto: "🍽️", projet: "quotidien", groupe: "enfants", nature: "coup_de_main" },
      { pour: "groupe" },
    ),
    m(
      "cartable",
      "Préparer le cartable",
      3,
      { picto: "🎒", projet: "ecole", nature: "obligatoire" },
      { membres: [LEA, INES, TOM], echeance: { type: "demain", jours: null } },
    ),
    m(
      "courses",
      "Ranger les courses",
      4,
      { picto: "🛒", nature: "coup_de_main" },
      { pour: "ensemble", membres: [LEA, INES] },
    ),
  ];
}

/** P3-e : boutons des modèles dans hass.states (encadré « Dans Home Assistant »). */
export function boutonsModelesDemo(): Record<string, EtatEntite> {
  const b = (slug: string, modeleId: string, nom: string): [string, EtatEntite] => [
    `button.kanban_modele_${slug}`,
    {
      entity_id: `button.kanban_modele_${slug}`,
      state: "unknown",
      attributes: { friendly_name: nom, modele_id: modeleId },
    },
  ];
  return Object.fromEntries([
    b("ranger_son_linge", "linge", "Ranger son linge"),
    b("mettre_la_table", "table", "Mettre la table"),
    b("preparer_le_cartable", "cartable", "Préparer le cartable"),
    b("ranger_les_courses", "courses", "Ranger les courses"),
  ]);
}
