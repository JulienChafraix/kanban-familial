/**
 * « J'ai une idée » (P3-b, analyse 3.9.6) : huit grandes tuiles, un picto
 * émoji et un mot (E5 : émojis, et non les icônes au trait de la maquette).
 * Le mot sert de titre quand l'enfant n'écrit rien ; le projet est deviné
 * (« La maison » va dans Maison, le reste dans Quotidien), avec repli sur le
 * projet par défaut.
 */
export interface TuileIdee {
  picto: string;
  mot: string;
  projet: "quotidien" | "maison";
}

export const TUILES_IDEES: readonly TuileIdee[] = [
  { picto: "🎲", mot: "Jouer", projet: "quotidien" },
  { picto: "🌳", mot: "Sortir", projet: "quotidien" },
  { picto: "🍰", mot: "Manger", projet: "quotidien" },
  { picto: "🎬", mot: "Un film", projet: "quotidien" },
  { picto: "🖍️", mot: "Dessiner", projet: "quotidien" },
  { picto: "🐾", mot: "Un animal", projet: "quotidien" },
  { picto: "🏠", mot: "La maison", projet: "maison" },
  { picto: "✨", mot: "Autre chose", projet: "quotidien" },
];
