/**
 * Grille d'émojis de la fiche (P1-d, 3.7) : la vie de famille, Unicode 13 au
 * plus (police des tablettes Android). Source unique : tests/test_models_p1d.py
 * en extrait les émojis pour vérifier que le serveur accepte chacun d'eux, et
 * frontend/test/picto.test.ts l'importe.
 */
export interface PictoGrille {
  emoji: string;
  libelle: string;
}

export const PICTOS: readonly PictoGrille[] = [
  { emoji: "🧸", libelle: "Jouets" },
  { emoji: "🪥", libelle: "Dents" },
  { emoji: "🛏️", libelle: "Lit" },
  { emoji: "🍽️", libelle: "Table" },
  { emoji: "🧺", libelle: "Linge" },
  { emoji: "🐱", libelle: "Animal" },
  { emoji: "🐶", libelle: "Chien" },
  { emoji: "📚", libelle: "Devoirs" },
  { emoji: "🎒", libelle: "Cartable" },
  { emoji: "🎹", libelle: "Instrument" },
  { emoji: "🛒", libelle: "Courses" },
  { emoji: "🧹", libelle: "Ménage" },
  { emoji: "🧽", libelle: "Vaisselle" },
  { emoji: "🗑️", libelle: "Poubelles" },
  { emoji: "🚿", libelle: "Douche" },
  { emoji: "🛁", libelle: "Bain" },
  { emoji: "👕", libelle: "Habits" },
  { emoji: "🌱", libelle: "Plantes" },
  { emoji: "🍳", libelle: "Cuisine" },
  { emoji: "🚗", libelle: "Voiture" },
  { emoji: "⚽", libelle: "Sport" },
  { emoji: "🎨", libelle: "Dessin" },
  { emoji: "🔧", libelle: "Bricolage" },
  { emoji: "📞", libelle: "Appel" },
  { emoji: "🎁", libelle: "Cadeau" },
  { emoji: "🏖️", libelle: "Vacances" },
  { emoji: "💊", libelle: "Médicament" },
  { emoji: "🦷", libelle: "Dentiste" },
];
