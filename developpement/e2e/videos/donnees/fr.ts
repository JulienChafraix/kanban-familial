/**
 * Le jeu de démonstration des vidéos, en français (lot P4-b, analyse 6.2).
 * Famille fictive : Claire et Marc (parents), Léa et Inès (enfants).
 */
import type { JeuDemo } from "./types.ts";

export const JEU_FR: JeuDemo = {
  langue: "fr",
  projets: {},
  groupes: {},
  tickets: [
    {
      cle: "gite",
      titre: "Réserver le gîte en Bretagne",
      projet: "vacances",
      statut: "a_faire",
      assignes: ["claire"],
      priorite: "haute",
      echeance: 17,
      description: "Comparer deux ou trois gîtes près de la mer.",
    },
    { titre: "Comparer les billets de train", projet: "vacances", statut: "en_cours", assignes: ["marc"], picto: "mdi:train" },
    { titre: "Repeindre le portail", projet: "maison", statut: "a_faire", assignes: ["marc"], picto: "mdi:format-paint" },
    { titre: "Changer l'ampoule du garage", projet: "maison", statut: "a_faire", groupe: "parents", picto: "mdi:lightbulb-outline" },
    {
      titre: "Réparer la fuite du lavabo",
      projet: "maison",
      statut: "en_attente",
      assignes: ["marc"],
      picto: "🔧",
      echeance: 7,
      attente: "Le plombier passe jeudi",
    },
    {
      cle: "chat",
      titre: "Nourrir le chat",
      projet: "quotidien",
      statut: "a_faire",
      groupe: "enfants",
      picto: "🐱",
      nature: "coup_de_main",
      echeance: 0,
      heure: "18:00",
    },
    { titre: "Étendre le linge", projet: "quotidien", statut: "a_faire", groupe: "enfants", picto: "🧺", nature: "coup_de_main", echeance: 0 },
    { cle: "table", titre: "Mettre la table", projet: "quotidien", statut: "en_cours", assignes: ["ines"], picto: "🍽️", nature: "coup_de_main" },
    { titre: "Jouer du piano 10 minutes", projet: "quotidien", statut: "a_faire", assignes: ["lea"], picto: "🎹", nature: "obligatoire" },
    { titre: "Vider le lave-vaisselle", projet: "quotidien", statut: "a_faire", assignes: ["lea"], picto: "🍽️", nature: "coup_de_main", fini: true },
    { titre: "Plier le linge", projet: "quotidien", statut: "a_faire", assignes: ["lea"], picto: "👕", nature: "coup_de_main", fini: true },
    { titre: "Exposé sur les volcans", projet: "ecole", statut: "en_cours", assignes: ["lea"], picto: "📚", echeance: 3 },
    { cle: "arroser", titre: "Arroser les plantes", projet: "maison", statut: "a_faire", groupe: "enfants", picto: "🌱", nature: "coup_de_main" },
  ],
  idee: { titre: "Construire une cabane", picto: "🌳", projet: "maison" },
  recurrente: { titre: "Sortir les poubelles", picto: "🗑️" },
  modele: { nom: "Ranger son linge", titre: "Ranger son linge", picto: "🧺" },
  envies: {
    prix: [3, 4, 5, 6],
    ajouts: [
      { titre: "Soirée pizza", picto: "🍕", prix: 10 },
      { titre: "Inviter une copine", picto: "🧸", prix: 12 },
    ],
  },
  motifEtoiles: "Démonstration",
  nouveauTicket: { titre: "Ranger le garage", picto: "🧹" },
  tablette: { tableau: "Tablette", carte: "Nos tâches" },
  telephone: "Telephone essai",
  // Libellé de la puce « Mes tâches » (vue par personne), cliquée par son texte.
  mesTaches: "Mes tâches",
  modes: {
    groupe: "Les grands",
    projet: { nom: "Jardin", icone: "mdi:flower", recherche: "flower" },
    chaussures: "Ranger les chaussures",
    motPasEncore: "Il manque les verres",
    envie: { titre: "Soirée crêpes", prix: 8 },
    ideeRacontee: "Une cabane",
    // Libellés de HA 2026.11.3 (interface en français), cités par P1 et P5.
    ha: {
      appareils: "Appareils et services",
      ajouterIntegration: "Ajouter une intégration",
      terminer: "Terminer",
      enregistrer: "Enregistrer",
      recherche: "Kanban",
    },
  },
};
