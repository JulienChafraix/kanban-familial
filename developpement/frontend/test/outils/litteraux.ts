/**
 * Lot P3-f (analyse 3.3) : extraction des textes littéraux d'une source
 * TypeScript, pour chercher les chaînes françaises restées hors des
 * dictionnaires. Un petit analyseur lexical suffit : commentaires retirés,
 * chaînes '…' et "…", morceaux fixes des gabarits `…` (hors ${…}, gabarits
 * imbriqués compris), expressions régulières sautées.
 */

export interface Litteral {
  /** Contenu du littéral (morceau fixe pour un gabarit). */
  texte: string;
  /** Ligne de début (1 = première). */
  ligne: number;
  /** Code qui précède le littéral sur sa ligne (hors littéraux), pour les exemptions. */
  avant: string;
  /** Gabarit étiqueté html`…` ou css`…` ? */
  etiquette: string | null;
}

/** Un « / » ouvre une expression régulière après ces caractères (ou un mot-clé). */
const AVANT_REGEX = /[(,=:[!&|?{};+\-*%<>~^]$|^$|\b(?:return|typeof|case|in|of|delete|void|throw|new)$/;

export function extraireLitteraux(source: string): Litteral[] {
  const sortie: Litteral[] = [];
  let i = 0;
  let ligne = 1;
  let code = ""; // code de la ligne courante, hors littéraux
  // Pile des gabarits ouverts : profondeur d'accolades dans chaque ${…}.
  const pile: { etiquette: string | null; profondeur: number; avant: string }[] = [];
  const n = source.length;

  const avancer = (c: string) => {
    if (c === "\n") {
      ligne += 1;
      code = "";
    }
  };

  /** Lit un morceau fixe de gabarit, jusqu'à ` ou ${. */
  const lireGabarit = (etiquette: string | null, avant = code) => {
    const debut = ligne;
    let texte = "";
    while (i < n) {
      const c = source[i] as string;
      if (c === "\\") {
        texte += source.slice(i, i + 2);
        i += 2;
        continue;
      }
      if (c === "`") {
        i += 1;
        sortie.push({ texte, ligne: debut, avant, etiquette });
        return "fin" as const;
      }
      if (c === "$" && source[i + 1] === "{") {
        i += 2;
        sortie.push({ texte, ligne: debut, avant, etiquette });
        pile.push({ etiquette, profondeur: 0, avant });
        return "expression" as const;
      }
      texte += c;
      avancer(c);
      i += 1;
    }
    return "fin" as const;
  };

  while (i < n) {
    const c = source[i] as string;
    const suivant = source[i + 1];
    // Commentaires.
    if (c === "/" && suivant === "/") {
      while (i < n && source[i] !== "\n") i += 1;
      continue;
    }
    if (c === "/" && suivant === "*") {
      const fin = source.indexOf("*/", i + 2);
      const bloc = source.slice(i, fin < 0 ? n : fin + 2);
      for (const x of bloc) avancer(x);
      i = fin < 0 ? n : fin + 2;
      continue;
    }
    // Chaînes.
    if (c === '"' || c === "'") {
      const debut = ligne;
      const avant = code;
      let texte = "";
      i += 1;
      while (i < n && source[i] !== c && source[i] !== "\n") {
        if (source[i] === "\\") {
          texte += source.slice(i, i + 2);
          i += 2;
        } else {
          texte += source[i];
          i += 1;
        }
      }
      i += 1;
      sortie.push({ texte, ligne: debut, avant, etiquette: null });
      code += "''";
      continue;
    }
    // Gabarits.
    if (c === "`") {
      const etiquette = /(html|css|svg)\s*$/.exec(code)?.[1] ?? null;
      i += 1;
      lireGabarit(etiquette);
      code += "``";
      continue;
    }
    // Fin d'une expression ${…} : retour dans le gabarit.
    const haut = pile[pile.length - 1];
    if (haut) {
      if (c === "{") haut.profondeur += 1;
      if (c === "}") {
        if (haut.profondeur === 0) {
          pile.pop();
          i += 1;
          lireGabarit(haut.etiquette, haut.avant);
          continue;
        }
        haut.profondeur -= 1;
      }
    }
    // Expressions régulières.
    if (c === "/" && AVANT_REGEX.test(code.trimEnd())) {
      let classe = false;
      i += 1;
      while (i < n && source[i] !== "\n") {
        const x = source[i];
        if (x === "\\") {
          i += 2;
          continue;
        }
        if (x === "[") classe = true;
        else if (x === "]") classe = false;
        else if (x === "/" && !classe) break;
        i += 1;
      }
      i += 1;
      while (i < n && /[a-z]/.test(source[i] as string)) i += 1;
      code += "/r/";
      continue;
    }
    code += c;
    avancer(c);
    i += 1;
  }
  return sortie;
}

/** Lettres accentuées du français. */
export const ACCENTS = /[àâäçéèêëîïôöùûüÿœæ]/i;

/** Mots outils et mots du domaine qui trahissent une phrase française. */
export const MOTS_FRANCAIS = [
  "le", "la", "les", "des", "du", "une", "pour", "avec", "sans", "dans", "est", "sont", "pas",
  "à", "au", "aux", "ou", "ce", "cette", "mes", "tes", "ses", "votre", "vos", "fait", "faire",
  "ticket", "tâche", "un", "de", "et", "aucun", "aucune", "nouveau", "nouvelle", "ajouter",
  "supprimer", "fermer", "annuler", "enregistrer", "ouvrir", "choisir", "modifier", "valider",
  "rien", "tous", "toutes", "chargement", "connexion", "perdue", "jour", "jours",
];

// Frontières de mot : lettres (accentuées comprises), chiffres et « _ » font partie du mot.
const MOT = new RegExp(
  `(?<![\\p{L}\\p{N}_])(?:${MOTS_FRANCAIS.join("|")})(?![\\p{L}\\p{N}_])`,
  "iu",
);

/** Attributs dont la valeur n'est jamais lue par une personne. */
const ATTRIBUTS_TECHNIQUES =
  /\s(?:class|style|id|role|type|part|slot|name|for|tabindex|inputmode|autocomplete|href|src|viewBox|d|fill|stroke|xmlns|lang|dir|data-[\w-]+|aria-(?:hidden|checked|pressed|expanded|current|live|selected|controls|labelledby|describedby|invalid|modal|disabled|haspopup|orientation|valuemin|valuemax|valuenow|busy|atomic|relevant|level|posinset|setsize|readonly|required|multiselectable|owns|activedescendant|sort|colcount|rowcount))=(?:"[^"]*"|'[^']*'|[^\s>]*)/g;

/** Texte lisible d'un littéral : balises et attributs techniques retirés des gabarits html. */
export function texteLisible(l: Litteral): string {
  if (l.etiquette === "css") return "";
  if (l.etiquette === "html" || l.etiquette === "svg") {
    return l.texte
      .replace(ATTRIBUTS_TECHNIQUES, " ")
      // Attribut data-* sans valeur (« <article data-carte-enfant> ») : un repère du code.
      .replace(/\sdata-[\w-]+(?=[\s>/]|$)/g, " ")
      .replace(/<\/?[a-zA-Z][\w-]*/g, " ")
      .replace(/[\s.?@][\w-]+=/g, " ");
  }
  return l.texte;
}

/** Le littéral ressemble-t-il à du français ? (accent, ou mot de la liste) */
export function semblefrancais(texte: string): boolean {
  return ACCENTS.test(texte) || MOT.test(texte);
}
