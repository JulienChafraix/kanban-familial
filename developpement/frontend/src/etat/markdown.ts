/**
 * Sous-ensemble de markdown pour la description (P1-d, 3.6) : un analyseur
 * pur qui produit un arbre, rendu en gabarits Lit par kf-markdown. Aucun HTML
 * n'est jamais injecté : tout ce qui n'est pas reconnu reste du texte.
 *
 * Pris en charge : paragraphes et sauts de ligne, **gras**, *italique* et
 * _italique_, `code`, listes (-, *, 1.), cases (- [ ] et - [x]), titres # à
 * ### et liens [texte](https://…) ou URL https:// nues. Seul le schéma https:
 * donne un lien.
 */

export type EnLigne =
  | { t: "texte"; v: string }
  | { t: "gras"; enfants: EnLigne[] }
  | { t: "italique"; enfants: EnLigne[] }
  | { t: "code"; v: string }
  | { t: "lien"; href: string; enfants: EnLigne[] }
  | { t: "saut" };

export interface ElementListe {
  /** null : élément simple ; sinon case cochée ou non. */
  coche: boolean | null;
  enfants: EnLigne[];
}

export type Bloc =
  | { t: "paragraphe"; enfants: EnLigne[] }
  | { t: "titre"; niveau: 1 | 2 | 3; enfants: EnLigne[] }
  | { t: "liste"; ordonnee: boolean; elements: ElementListe[] };

interface Motif {
  re: RegExp;
  creer: (m: RegExpExecArray) => EnLigne;
}

const PONCTUATION_FINALE = /[.,;:!?]+$/;

const MOTIFS: Motif[] = [
  { re: /`([^`\n]+)`/, creer: (m) => ({ t: "code", v: m[1] }) },
  {
    re: /\[([^\]\n]+)\]\((https:\/\/[^\s)<>"']+)\)/,
    creer: (m) => ({ t: "lien", href: m[2], enfants: enLigne(m[1]) }),
  },
  { re: /\*\*([^*\n]+?)\*\*/, creer: (m) => ({ t: "gras", enfants: enLigne(m[1]) }) },
  { re: /\*([^*\n]+)\*/, creer: (m) => ({ t: "italique", enfants: enLigne(m[1]) }) },
  {
    re: /(?<![\p{L}\p{N}_])_([^_\n]+)_(?![\p{L}\p{N}_])/u,
    creer: (m) => ({ t: "italique", enfants: enLigne(m[1]) }),
  },
  { re: /https:\/\/[^\s<>"'()]+/, creer: (m) => ({ t: "lien", href: m[0], enfants: [{ t: "texte", v: m[0] }] }) },
];

function texte(v: string): EnLigne[] {
  return v ? [{ t: "texte", v }] : [];
}

/** Éléments en ligne d'un texte d'une ligne. */
export function enLigne(source: string): EnLigne[] {
  let meilleur: { index: number; fin: number; noeud: EnLigne } | null = null;
  for (const motif of MOTIFS) {
    const m = motif.re.exec(source);
    if (!m) continue;
    let longueur = m[0].length;
    let noeud = motif.creer(m);
    if (noeud.t === "lien" && noeud.enfants.length === 1 && noeud.enfants[0].t === "texte" && noeud.href === m[0]) {
      // URL nue : la ponctuation finale reste du texte.
      const propre = m[0].replace(PONCTUATION_FINALE, "");
      longueur = propre.length;
      noeud = { t: "lien", href: propre, enfants: [{ t: "texte", v: propre }] };
    }
    if (!meilleur || m.index < meilleur.index) {
      meilleur = { index: m.index, fin: m.index + longueur, noeud };
    }
  }
  if (!meilleur) return texte(source);
  return [
    ...texte(source.slice(0, meilleur.index)),
    meilleur.noeud,
    ...enLigne(source.slice(meilleur.fin)),
  ];
}

const RE_TITRE = /^(#{1,3})\s+(.*)$/;
const RE_PUCE = /^\s*[-*]\s+(.*)$/;
const RE_NUMERO = /^\s*\d{1,3}[.)]\s+(.*)$/;
const RE_CASE = /^\[([ xX])\]\s+(.*)$/;

/** Arbre des blocs d'une description. */
export function analyserMarkdown(source: string): Bloc[] {
  const blocs: Bloc[] = [];
  let paragraphe: string[] = [];
  let liste: { ordonnee: boolean; elements: ElementListe[] } | null = null;

  const fermerParagraphe = () => {
    if (!paragraphe.length) return;
    const enfants: EnLigne[] = [];
    paragraphe.forEach((ligne, i) => {
      if (i > 0) enfants.push({ t: "saut" });
      enfants.push(...enLigne(ligne));
    });
    blocs.push({ t: "paragraphe", enfants });
    paragraphe = [];
  };
  const fermerListe = () => {
    if (liste) blocs.push({ t: "liste", ...liste });
    liste = null;
  };

  for (const brute of source.replace(/\r\n?/g, "\n").split("\n")) {
    const ligne = brute.trimEnd();
    if (!ligne.trim()) {
      fermerParagraphe();
      fermerListe();
      continue;
    }
    const titre = RE_TITRE.exec(ligne);
    if (titre) {
      fermerParagraphe();
      fermerListe();
      blocs.push({ t: "titre", niveau: titre[1].length as 1 | 2 | 3, enfants: enLigne(titre[2]) });
      continue;
    }
    const puce = RE_PUCE.exec(ligne);
    const numero = puce ? null : RE_NUMERO.exec(ligne);
    if (puce || numero) {
      fermerParagraphe();
      const ordonnee = Boolean(numero);
      if (liste && liste.ordonnee !== ordonnee) fermerListe();
      if (!liste) liste = { ordonnee, elements: [] };
      const contenu = (puce ?? numero)?.[1] ?? "";
      const caseMatch = ordonnee ? null : RE_CASE.exec(contenu);
      liste.elements.push(
        caseMatch
          ? { coche: caseMatch[1] !== " ", enfants: enLigne(caseMatch[2]) }
          : { coche: null, enfants: enLigne(contenu) },
      );
      continue;
    }
    fermerListe();
    paragraphe.push(ligne);
  }
  fermerParagraphe();
  fermerListe();
  return blocs;
}
