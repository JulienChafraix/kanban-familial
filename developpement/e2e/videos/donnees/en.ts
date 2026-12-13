/**
 * The demo data set for the videos, in English (lot P4-b, analysis 6.2).
 * British English, like the English guide. Same fictional family: Claire and
 * Marc (parents), Léa and Inès (children); names are not translated.
 */
import type { JeuDemo } from "./types.ts";

export const JEU_EN: JeuDemo = {
  langue: "en",
  projets: { quotidien: "Daily", maison: "Home", vacances: "Holidays", ecole: "School" },
  groupes: { parents: "Parents", enfants: "Kids", tout_le_monde: "Everyone" },
  tickets: [
    {
      cle: "gite",
      titre: "Book the holiday cottage",
      projet: "vacances",
      statut: "a_faire",
      assignes: ["claire"],
      priorite: "haute",
      echeance: 17,
      description: "Compare two or three cottages near the sea.",
    },
    { titre: "Compare train tickets", projet: "vacances", statut: "en_cours", assignes: ["marc"], picto: "mdi:train" },
    { titre: "Paint the gate", projet: "maison", statut: "a_faire", assignes: ["marc"], picto: "mdi:format-paint" },
    { titre: "Change the garage bulb", projet: "maison", statut: "a_faire", groupe: "parents", picto: "mdi:lightbulb-outline" },
    {
      titre: "Fix the leaking sink",
      projet: "maison",
      statut: "en_attente",
      assignes: ["marc"],
      picto: "🔧",
      echeance: 7,
      attente: "The plumber comes on Thursday",
    },
    {
      cle: "chat",
      titre: "Feed the cat",
      projet: "quotidien",
      statut: "a_faire",
      groupe: "enfants",
      picto: "🐱",
      nature: "coup_de_main",
      echeance: 0,
      heure: "18:00",
    },
    { titre: "Hang out the washing", projet: "quotidien", statut: "a_faire", groupe: "enfants", picto: "🧺", nature: "coup_de_main", echeance: 0 },
    { cle: "table", titre: "Set the table", projet: "quotidien", statut: "en_cours", assignes: ["ines"], picto: "🍽️", nature: "coup_de_main" },
    { titre: "Practise the piano for 10 minutes", projet: "quotidien", statut: "a_faire", assignes: ["lea"], picto: "🎹", nature: "obligatoire" },
    { titre: "Empty the dishwasher", projet: "quotidien", statut: "a_faire", assignes: ["lea"], picto: "🍽️", nature: "coup_de_main", fini: true },
    { titre: "Fold the laundry", projet: "quotidien", statut: "a_faire", assignes: ["lea"], picto: "👕", nature: "coup_de_main", fini: true },
    { titre: "Volcano presentation", projet: "ecole", statut: "en_cours", assignes: ["lea"], picto: "📚", echeance: 3 },
    { cle: "arroser", titre: "Water the plants", projet: "maison", statut: "a_faire", groupe: "enfants", picto: "🌱", nature: "coup_de_main" },
  ],
  idee: { titre: "Build a den", picto: "🌳", projet: "maison" },
  recurrente: { titre: "Take out the bins", picto: "🗑️" },
  modele: { nom: "Put your clothes away", titre: "Put your clothes away", picto: "🧺" },
  envies: {
    prix: [3, 4, 5, 6],
    ajouts: [
      { titre: "Pizza night", picto: "🍕", prix: 10 },
      { titre: "Have a friend over", picto: "🧸", prix: 12 },
    ],
  },
  motifEtoiles: "Demo",
  nouveauTicket: { titre: "Tidy the garage", picto: "🧹" },
  tablette: { tableau: "Tablet", carte: "Our tasks" },
  telephone: "Test phone",
  // Libellé de la puce « Mes tâches » (vue par personne), cliquée par son texte.
  mesTaches: "My tasks",
  modes: {
    groupe: "Older kids",
    projet: { nom: "Garden", icone: "mdi:flower", recherche: "flower" },
    chaussures: "Tidy the shoes",
    motPasEncore: "The glasses are missing",
    envie: { titre: "Pancake night", prix: 8 },
    ideeRacontee: "A den",
    // Home Assistant 2026.11.3 labels (English interface), quoted by P1 and P5.
    ha: {
      appareils: "Devices & services",
      ajouterIntegration: "Add integration",
      terminer: "Finish",
      enregistrer: "Save",
      recherche: "Kanban",
    },
  },
};
