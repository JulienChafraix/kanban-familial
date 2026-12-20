// 1.8.0 et 1.8.1 : couleurs fixes posées sur une couleur du thème (ou
// l'inverse), illisibles en thème sombre. jsdom ne calcule pas les couleurs :
// celles des styles sont résolues ici (variables, color-mix), puis leur
// contraste est mesuré dans quatre thèmes.
import { describe, expect, it } from "vitest";
import { THEME_SOMBRE } from "../demo/theme-demo.ts";
import { styles } from "../src/theme.ts";
import { stylesEnfants } from "../src/theme-enfants.ts";
import { stylesEnvies } from "../src/theme-envies.ts";
import { stylesFiltres } from "../src/theme-filtres.ts";
import { stylesModeles } from "../src/theme-modeles.ts";
import { stylesPanneaux } from "../src/theme-panneaux.ts";
import { stylesVerification } from "../src/theme-verification.ts";

const HA = { "--warning-color": "#ffa600", "--error-color": "#db4437", "--success-color": "#43a047", "--primary-color": "#009ac7" };
const THEMES: Record<string, Record<string, string>> = {
  // Valeurs de repli du panneau.
  clair: {},
  sombre: THEME_SOMBRE,
  // Proches du thème par défaut de Home Assistant : alerte et succès plus clairs.
  "HA clair": {
    ...HA,
    "--primary-background-color": "#fafafa",
    "--card-background-color": "#ffffff",
    "--secondary-background-color": "#e5e5e5",
    "--primary-text-color": "#141414",
    "--secondary-text-color": "#5e5e5e",
  },
  "HA sombre": {
    ...HA,
    "--primary-background-color": "#111111",
    "--card-background-color": "#1c1c1c",
    "--secondary-background-color": "#282828",
    "--primary-text-color": "#e1e1e1",
    "--secondary-text-color": "#9b9b9b",
  },
};

const css = [styles, stylesEnfants, stylesModeles, stylesVerification, stylesEnvies, stylesPanneaux, stylesFiltres]
  .map((s) => s.cssText)
  .join("\n")
  .replace(/\/\*[\s\S]*?\*\//g, "");
const REGLES = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, cibles, corps]) => ({
  cibles: cibles!.split(",").map((c) => c.trim()),
  corps: corps!,
}));

/** Dernière valeur déclarée pour ce sélecteur exact. */
function declare(selecteur: string, propriete: "color" | "background" | "stroke"): string {
  const motif = new RegExp(`(?:^|;)\\s*${propriete}:\\s*([^;]+);`);
  const valeurs = REGLES.filter((r) => r.cibles.includes(selecteur)).flatMap((r) => motif.exec(r.corps)?.[1] ?? []);
  if (!valeurs.length) throw new Error(`Pas de ${propriete} pour ${selecteur}`);
  return valeurs.at(-1)!;
}

/** Découpe « a, b, c » sans couper dans les parenthèses. */
function arguments_(texte: string): string[] {
  const parts = [""];
  let niveau = 0;
  for (const c of texte) {
    if (c === "(") niveau++;
    if (c === ")") niveau--;
    if (c === "," && niveau === 0) parts.push("");
    else parts[parts.length - 1] += c;
  }
  return parts.map((p) => p.trim());
}

function couleur(valeur: string, theme: Record<string, string>): number[] {
  const v = valeur.trim();
  if (/^#[0-9a-f]{6}$/i.test(v)) return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16));
  const fonction = /^(var|color-mix)\(([\s\S]*)\)$/.exec(v);
  if (!fonction) throw new Error(`Couleur non reconnue : « ${v} »`);
  const args = arguments_(fonction[2]!);
  if (fonction[1] === "var") {
    const nom = args[0]!;
    const valeurVar = theme[nom] ?? new RegExp(`${nom}:\\s*([^;]+);`).exec(css)?.[1] ?? args[1];
    if (!valeurVar) throw new Error(`Variable inconnue : ${nom}`);
    return couleur(valeurVar, theme);
  }
  const [, premiere, part] = /^([\s\S]+?)\s+(\d+)%$/.exec(args[1]!)!;
  const a = couleur(premiere!, theme);
  const b = couleur(args[2]!, theme);
  return a.map((c, i) => (c * Number(part) + b[i]! * (100 - Number(part))) / 100);
}

function luminance(rvb: number[]): number {
  const [r, v, b] = rvb.map((c) => {
    const x = c / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * v + 0.0722 * b;
}

function contraste(a: number[], b: number[]): number {
  const [haut, bas] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (haut + 0.05) / (bas + 0.05);
}

const TEXTE = "var(--kf-texte)";
const TEXTE_2 = "var(--kf-texte-2)";
const SURFACE = "var(--kf-surface)";
const texteDe = (s: string) => declare(s, "color");
const fondDe = (s: string) => declare(s, "background");

/** Nom, couleur du texte, fond, seuil (3 pour le grand texte). */
const COUPLES: [string, () => string, () => string, number?][] = [
  // 1.8.0 : encadrés des Paramètres.
  ["« En clair » des coups de main à vérifier", () => TEXTE, () => fondDe(".en-clair-verification")],
  ["« En clair » des envies par jour", () => TEXTE, () => fondDe(".en-clair-limite")],
  ["« En clair » d'un modèle", () => TEXTE, () => fondDe(".encadre-clair")],
  ["modèle ouvert, nom", () => TEXTE, () => fondDe(".ligne-param-modele.courante .choisir-param-modele")],
  ["modèle ouvert, résumé", () => TEXTE_2, () => fondDe(".ligne-param-modele.courante .choisir-param-modele")],
  // 1.8.1 : modèles de tâches.
  ["« Choisir… », titre", () => TEXTE, () => fondDe(".encadre-choisir")],
  ["« Choisir… », intitulés", () => texteDe(".intitule-choisir"), () => fondDe(".encadre-choisir")],
  ["« Choisir… », échéances non choisies", () => texteDe(".segments .segment"), () => fondDe(".segments")],
  ["carte créée depuis un modèle, titre", () => TEXTE, () => fondDe(".carte.depuis-modele")],
  ["carte créée depuis un modèle, projet", () => TEXTE_2, () => fondDe(".carte.depuis-modele")],
  ["pastille « depuis un modèle »", () => texteDe(".pastille-modele"), () => fondDe(".pastille-modele")],
  ["« Supprimer » un modèle", () => texteDe(".supprimer-modele"), () => SURFACE],
  ["avertissement d'un modèle", () => texteDe(".avertissement-modele"), () => SURFACE],
  ["avertissement du modèle ouvert", () => texteDe(".avertissement-modele"), () => fondDe(".ligne-param-modele.courante .choisir-param-modele")],
  // 1.8.1 : fiche, listes des parents, Paramètres.
  ["bandeau « à vérifier »", () => texteDe(".bandeau-verifier"), () => fondDe(".bandeau-verifier")],
  ["bouton de validation", () => texteDe(".bouton.succes"), () => fondDe(".bouton.succes")],
  ["bouton de suppression définitive", () => texteDe(".bouton.danger"), () => fondDe(".bouton.danger")],
  ["« Fini » au téléphone", () => texteDe(".bouton-rapide"), () => fondDe(".bouton-rapide.fini")],
  ["étiquette « Enfant »", () => texteDe(".badge-role.enfant"), () => fondDe(".badge-role.enfant")],
  ["« Idée de… » à valider", () => texteDe(".corps-valider .genre"), () => SURFACE],
  ["« Envie de… » à valider", () => texteDe(".corps-valider .genre-envie"), () => fondDe(".ligne-valider-enfant.envie")],
  ["« Idée de… », ligne compacte", () => texteDe(".ligne-valider .genre"), () => SURFACE],
  ["aide du prix d'une envie", () => texteDe(".prix-envie-param .aide"), () => fondDe(".prix-envie-param")],
  // 1.8.1 : mode enfants et carte murale.
  ["étoiles en attente", () => texteDe(".pastille-attente"), () => fondDe(".pastille-attente")],
  ["idées en attente", () => texteDe(".idees-attente"), () => fondDe(".idees-attente")],
  ["aide « à prendre »", () => texteDe(".aide-a-prendre"), () => "var(--kf-jaune)"],
  ["étoiles mises de côté", () => texteDe(".reserve-envies"), () => SURFACE],
  ["étoiles de la semaine", () => texteDe(".semaine-envies"), () => SURFACE],
  ["prix d'une envie", () => texteDe(".nombre-prix"), () => SURFACE, 3],
  ["« un parent dira oui »", () => texteDe(".dire-oui"), () => SURFACE, 3],
  ["icône d'une envie sur sa pastille", () => texteDe(".picto-envie"), () => "color-mix(in srgb, #e9e7fd 85%, var(--kf-surface))"],
  ["« Fermer » du message doux", () => texteDe(".notification.douce .bouton-icone"), () => fondDe(".notification.douce")],
  // P3-m : panneaux réduits.
  ["résumé d'un bloc réduit", () => texteDe(".resume-panneau"), () => SURFACE],
  ["« Erreur à voir » d'un bloc réduit", () => texteDe(".resume-panneau.erreur"), () => SURFACE],
  ["nombre « À vérifier »", () => texteDe(".bloc.a-verifier .replier .nombre"), () => fondDe(".bloc.a-verifier .replier .nombre")],
  ["nombre « À valider »", () => texteDe(".bloc.a-valider .replier .nombre"), () => fondDe(".bloc.a-valider .replier .nombre")],
  ["nombre « À prendre »", () => texteDe(".bloc-a-prendre .replier .nombre"), () => fondDe(".bloc-a-prendre .replier .nombre")],
  ["nom d'une colonne réduite", () => texteDe(".replier"), () => "var(--kf-surface-2)"],
  ["nombre d'une colonne réduite", () => texteDe(".colonne.reduite .nombre"), () => "var(--kf-surface-2)"],
  ["nombre d'un couloir réduit", () => texteDe(".compte-couloir"), () => "var(--kf-fond)"],
  // 1.8.1 : éléments d'interface.
  ["interrupteur éteint, curseur", () => fondDe(".interrupteur span"), () => fondDe(".interrupteur"), 3],
  ["interrupteur éteint, piste", () => fondDe(".interrupteur"), () => SURFACE, 3],
  ["interrupteur allumé, curseur", () => fondDe(".interrupteur span"), () => fondDe('.interrupteur[aria-checked="true"]'), 3],
  ["interrupteur allumé, piste", () => fondDe('.interrupteur[aria-checked="true"]'), () => SURFACE, 3],
  ["mode enfants éteint, curseur", () => fondDe(".interrupteur-enfants .glissiere span"), () => fondDe(".interrupteur-enfants .glissiere"), 3],
  ["mode enfants éteint, piste", () => fondDe(".interrupteur-enfants .glissiere"), () => SURFACE, 3],
  ["étape faite de « J'ai une idée »", () => fondDe(".point-etape.fait"), () => SURFACE, 3],
  ["étoile qui manque, « Choisis une envie »", () => declare(".etoile-envie.manquante path", "stroke"), () => fondDe(".grille-tirelire"), 3],
  ["étoile qui manque, « Mes étoiles »", () => declare(".case-etoile.libre .etoile-svg path", "stroke"), () => "var(--kf-jaune)", 3],
  // P3-l : « Filtrer ».
  ["« Filtrer »", () => texteDe(".bouton-filtrer"), () => fondDe(".bouton-filtrer")],
  ["« Filtrer », filtres actifs", () => texteDe(".bouton-filtrer"), () => fondDe(".bouton-filtrer.actif")],
  ["puce d'un filtre actif", () => texteDe(".puce-active"), () => fondDe(".puce-active")],
  ["bord d'un filtre actif", () => "var(--kf-filtre-bord)", () => SURFACE, 3],
  ["bord d'un filtre actif, sur le fond de la page", () => "var(--kf-filtre-bord)", () => "var(--kf-fond)", 3],
  ["« Tout effacer », dans la barre ou la feuille", () => texteDe(".lien-filtres"), () => SURFACE],
  ["« Tout effacer », sur le fond de la page", () => texteDe(".lien-filtres"), () => "var(--kf-fond)"],
];

describe("Textes lisibles dans tous les thèmes", () => {
  for (const [nom, theme] of Object.entries(THEMES))
    it.each(COUPLES)(`thème ${nom} : %s`, (_nom, texte, fond, seuil = 4.5) => {
      expect(contraste(couleur(texte(), theme), couleur(fond(), theme))).toBeGreaterThanOrEqual(seuil);
    });
});
