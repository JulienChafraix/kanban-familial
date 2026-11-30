/**
 * Envies suggérées (P3-b, analyse 3.9.5 ; repli Q4, à confirmer) : quatre
 * suggestions fixes, au prix réglé par les parents, plus « Une autre envie »
 * libre avec un picto. Elles vont dans le projet Quotidien (repli : le
 * projet par défaut).
 */
export interface EnvieSuggeree {
  picto: string;
  titre: string;
}

export const ENVIES_SUGGEREES: readonly EnvieSuggeree[] = [
  { picto: "📖", titre: "Une histoire en plus ce soir" },
  { picto: "🍨", titre: "Choisir le dessert" },
  { picto: "🎬", titre: "Choisir le film du vendredi" },
  { picto: "🛝", titre: "Sortie au parc avec papa ou maman" },
];

/** Projet d'une idée ou d'une envie : celui voulu s'il est actif, sinon le projet par défaut. */
export const PROJET_ENVIES = "quotidien";
