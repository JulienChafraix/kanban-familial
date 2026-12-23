/**
 * La liste des pages du site : adresses, sources, titres du menu.
 *
 * Une seule liste sert à la préparation (preparer.mjs), au menu de Starlight
 * (astro.config.mjs) et au contrôle du site construit (controler.mjs). Les
 * adresses sont fixées ici, sans lien avec les titres : un titre peut changer
 * sans casser un lien déjà partagé.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const SITE = "https://julienchafraix.github.io";
/** Préfixe de toutes les adresses, le même sur le poste et en ligne. */
export const BASE = "/kanban-familial/";
export const DEPOT = "JulienChafraix/kanban-familial";
export const GITHUB = `https://github.com/${DEPOT}`;
export const LANGUES = ["fr", "en"];

/** La racine du dépôt. */
export const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export const GUIDES = {
  fr: "docs/guide/guide-utilisateur.md",
  en: "docs/guide/user-guide.md",
};
export const ASSISTANTS = {
  fr: "docs/guide/assistants.md",
  en: "docs/guide/assistants-en.md",
};
export const JOURNAL = "CHANGELOG.md";
export const MODES = "docs/modes-operatoires";

/** Les sections de niveau 2 du guide, dans l'ordre. La 10 mène aux assistants. */
export const SECTIONS_GUIDE = [
  {
    numero: 1,
    adresse: "decouvrir",
    menu: { fr: "Découvrir", en: "Discover" },
    description: {
      fr: "Ce que fait le Kanban familial : le tableau, les membres, les vues, le mode enfants et la tablette murale.",
      en: "What Family Kanban does: the board, the members, the views, kids mode and the wall tablet.",
    },
  },
  {
    numero: 2,
    adresse: "installer",
    menu: { fr: "Installer", en: "Install" },
    description: {
      fr: "Installer le Kanban familial depuis le Marketplace de Home Assistant, ou à la main.",
      en: "Install Family Kanban from the Home Assistant Marketplace, or by hand.",
    },
  },
  {
    numero: 3,
    adresse: "premiers-pas",
    menu: { fr: "Premiers pas", en: "First steps" },
    description: {
      fr: "Créer les membres, les groupes et les projets, déclarer la tablette et choisir les options.",
      en: "Create the members, groups and projects, declare the tablet and choose the options.",
    },
  },
  {
    numero: 4,
    adresse: "guide/quotidien",
    menu: { fr: "Le quotidien", en: "Everyday use" },
    description: {
      fr: "Les vues, les tickets, les filtres, le téléphone et les modèles de tâches.",
      en: "Views, tasks, filters, the phone and task templates.",
    },
  },
  {
    numero: 5,
    adresse: "guide/enfants",
    menu: { fr: "Les enfants", en: "Kids" },
    description: {
      fr: "Le mode enfants, les idées, les étoiles, les envies et les coups de main à vérifier.",
      en: "Kids mode, ideas, stars, wishes and helping hands to check.",
    },
  },
  {
    numero: 6,
    adresse: "guide/recurrentes",
    menu: { fr: "Les tâches récurrentes", en: "Recurring tasks" },
    description: {
      fr: "Les tâches qui reviennent : jours, tour de rôle, heure d'apparition et retard.",
      en: "Tasks that come back: days, taking turns, time they appear and lateness.",
    },
  },
  {
    numero: 7,
    adresse: "guide/carte-murale",
    menu: { fr: "La carte murale", en: "The wall card" },
    description: {
      fr: "La carte du Kanban pour la tablette au mur et les tableaux de bord : ajout et options.",
      en: "The Kanban card for the wall tablet and dashboards: adding it and its options.",
    },
  },
  {
    numero: 8,
    adresse: "guide/home-assistant",
    menu: { fr: "Home Assistant et automatisations", en: "Home Assistant and automations" },
    description: {
      fr: "Les entités, les actions, les événements, les notifications et trois exemples d'automatisation.",
      en: "Entities, actions, events, notifications and three automation examples.",
    },
  },
  {
    numero: 9,
    adresse: "depannage",
    menu: { fr: "Droits, questions et dépannage", en: "Permissions, FAQ and troubleshooting" },
    description: {
      fr: "Qui peut faire quoi, les questions fréquentes, les mises à jour et le dépannage.",
      en: "Who can do what, frequently asked questions, updates and troubleshooting.",
    },
  },
  // Résumé du guide des assistants : pas de page, ses liens mènent à /assistants/.
  { numero: 10, adresse: null },
];

const AUTRES = {
  accueil: {
    titre: { fr: "Accueil", en: "Home" },
    description: {
      fr: "Un tableau de tâches partagé par toute la famille, dans Home Assistant : la tablette au mur pour les enfants, le téléphone pour les parents.",
      en: "A task board shared by the whole family, in Home Assistant: the tablet on the wall for the kids, the phone for the parents.",
    },
  },
  videos: {
    menu: { fr: "Vidéos", en: "Videos" },
    titre: { fr: "Toutes les vidéos", en: "All the videos" },
    description: {
      fr: "La présentation, un clip par fonction et les modes opératoires, sous-titrés.",
      en: "The presentation, one clip per feature and the subtitled how-to guides.",
    },
  },
  assistants: {
    menu: { fr: "Assistants IA", en: "AI assistants" },
    description: {
      fr: "Brancher Claude, Gemini ou Assist sur le Kanban, et ce qui part chez leur fournisseur.",
      en: "Connect Claude, Gemini or Assist to the Kanban, and what goes to their provider.",
    },
  },
  versions: {
    menu: { fr: "Journal des versions", en: "Changelog" },
    description: { fr: "Ce qui change à chaque version du Kanban familial." },
  },
};

/** Les identifiants des modes opératoires, lus dans le dossier : parents, puis enfants. */
export function listerModes(racine = RACINE) {
  const lire = (langue) =>
    fs
      .readdirSync(path.join(racine, MODES, langue))
      .filter((f) => f.endsWith(".md") && f !== "README.md")
      .map((f) => f.slice(0, -3))
      .sort();
  const [fr, en] = LANGUES.map(lire);
  if (fr.join() !== en.join()) {
    throw new Error(`Modes opératoires différents en français (${fr}) et en anglais (${en})`);
  }
  const inconnus = fr.filter((m) => !/^(parents|enfants)-/.test(m));
  if (inconnus.length) throw new Error(`Mode opératoire ni parents ni enfants : ${inconnus}`);
  return [...fr.filter((m) => m.startsWith("parents-")), ...fr.filter((m) => m.startsWith("enfants-"))];
}

/** Toutes les pages, dans les deux langues. `source` est le Markdown lu dans le dépôt. */
export function listerPages(modes = listerModes()) {
  const pages = [];
  for (const langue of LANGUES) {
    const ajouter = (page) => pages.push({ langue, ...page });
    const autre = (cle) => ({
      titre: AUTRES[cle].titre?.[langue],
      description: AUTRES[cle].description[langue],
    });
    ajouter({ adresse: "", type: "accueil", ...autre("accueil") });
    for (const { numero, adresse, description } of SECTIONS_GUIDE) {
      if (adresse === null) continue;
      ajouter({
        adresse,
        type: "guide",
        source: GUIDES[langue],
        section: numero,
        description: description[langue],
      });
    }
    ajouter({ adresse: "pas-a-pas", type: "modes", source: `${MODES}/${langue}/README.md` });
    for (const mode of modes) {
      ajouter({ adresse: `pas-a-pas/${mode}`, type: "mode", source: `${MODES}/${langue}/${mode}.md` });
    }
    ajouter({ adresse: "videos", type: "videos", ...autre("videos") });
    ajouter({ adresse: "assistants", type: "assistants", source: ASSISTANTS[langue], ...autre("assistants") });
    // Q5 : le journal n'existe qu'en français ; Starlight sert le repli en anglais.
    ajouter({
      adresse: "versions",
      type: "journal",
      source: JOURNAL,
      repli: langue !== "fr",
      ...autre("versions"),
    });
  }
  return pages;
}

/** L'adresse complète d'une page : `/kanban-familial/en/installer/`. */
export function adresseSite(langue, adresse, ancre = "") {
  const morceaux = [langue === "en" ? "en" : "", adresse].filter(Boolean);
  return BASE + morceaux.map((m) => `${m}/`).join("") + (ancre ? `#${ancre}` : "");
}

/** Le menu de Starlight. Sans libellé, il prend le titre de la page, dans sa langue. */
export function menu(modes = listerModes()) {
  const groupe = (fr, en, items) => ({ label: fr, translations: { en }, items });
  const entree = (slug, { fr, en }) => ({ label: fr, translations: { en }, slug });
  const sections = (numeros) =>
    SECTIONS_GUIDE.filter((s) => numeros.includes(s.numero)).map((s) => entree(s.adresse, s.menu));
  const pas = (prefixe) => modes.filter((m) => m.startsWith(prefixe)).map((m) => ({ slug: `pas-a-pas/${m}` }));
  return [
    groupe("Commencer", "Get started", sections([1, 2, 3])),
    groupe("Le guide", "The guide", sections([4, 5, 6, 7, 8])),
    groupe("Pas à pas", "Step by step", [
      entree("pas-a-pas", { fr: "Tous les pas à pas", en: "All how-to guides" }),
      groupe("Pour les parents", "For parents", pas("parents-")),
      groupe("Pour les enfants", "For children", pas("enfants-")),
    ]),
    entree("videos", AUTRES.videos.menu),
    entree("assistants", AUTRES.assistants.menu),
    ...sections([9]),
    entree("versions", AUTRES.versions.menu),
  ];
}
