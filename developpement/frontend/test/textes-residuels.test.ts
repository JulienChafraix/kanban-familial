// Lot P3-f, CA12 et CA13 (analyse 3.3) : aucune chaîne française visible
// hors des dictionnaires, et aucune langue écrite en dur dans les composants.
import { describe, expect, it } from "vitest";
import type { Litteral } from "./outils/litteraux.ts";
import { extraireLitteraux, semblefrancais, texteLisible } from "./outils/litteraux.ts";
import { en } from "../src/textes/en.ts";
import { fr } from "../src/textes/fr.ts";

const SOURCES = import.meta.glob<string>("../src/**/*.ts", { query: "?raw", import: "default", eager: true });

/** Chemin relatif à src/. */
const nom = (chemin: string) => chemin.replace(/^\.\.\/src\//, "");

/** Dictionnaires, langues et styles : hors de la recherche. */
const HORS_RECHERCHE = (f: string) => f.startsWith("textes/") || f.startsWith("i18n/") || /^theme[^/]*\.ts$/.test(f);

/**
 * Les deux modules légers de la carte (chargeur, configuration) n'importent
 * pas les dictionnaires : ils ont leur propre table par langue. Seule leur
 * entrée française (`  fr: {` … `  },`) peut contenir du français.
 */
const TABLES_LOCALES = new Set(["carte/chargeur.ts", "carte/config.ts"]);

function lignesTableFrancaise(source: string): Set<number> {
  const lignes = source.split("\n");
  const dedans = new Set<number>();
  let ouverte = false;
  lignes.forEach((ligne, i) => {
    if (/^ {2}fr: \{$/.test(ligne)) ouverte = true;
    if (ouverte) dedans.add(i + 1);
    if (ouverte && /^ {2}\},$/.test(ligne)) ouverte = false;
  });
  return dedans;
}

/**
 * Exemptions, avec leur raison :
 * - un littéral sans espace ni accent est un identifiant du code (statut
 *   "fait", fin "le", commande "ticket/creer", type "mes-etoiles"…), jamais
 *   montré tel quel ; un mot isolé dans un gabarit html reste vérifié ;
 * - les arguments de console.* (journal du développeur) ;
 * - les new Error( dont le message n'est jamais affiché ;
 * - les vrais faux positifs, listés un par un.
 */
const ERREURS_INTERNES = new Set([
  "aperçu indisponible", // aperçu d'une récurrence : raison interne, jamais affichée
  "état absent", // socle : garde du code
  "absent du bundle", // chargeur : l'échec affiche TEXTES_CHARGEUR.echec
]);
const FAUX_POSITIFS = new Set([
  // Sélecteur CSS des éléments qui ne démarrent pas un glissement.
  "glisser/controleur.ts|button, a, input, select, textarea, [data-sans-glisser]",
]);

function exempte(fichier: string, l: Litteral, texte: string): boolean {
  if (l.etiquette === null && !/\s/.test(texte) && !/[àâäçéèêëîïôöùûüÿœæ]/i.test(texte)) return true;
  if (/console_?\.\w+\(\s*$/.test(l.avant)) return true;
  if (/new Error\(\s*$/.test(l.avant) && ERREURS_INTERNES.has(texte.trim())) return true;
  return FAUX_POSITIFS.has(`${fichier}|${texte.trim()}`);
}

/** Toutes les valeurs texte d'un dictionnaire, par chemin (« etat.deconnecte »). */
function valeursTexte(objet: unknown, chemin = "", sortie = new Map<string, string>()): Map<string, string> {
  if (typeof objet === "string") sortie.set(chemin, objet);
  else if (objet && typeof objet === "object") {
    for (const [cle, v] of Object.entries(objet)) valeursTexte(v, chemin ? `${chemin}.${cle}` : cle, sortie);
  }
  return sortie;
}

/**
 * Valeurs de fr.ts qu'un littéral ne doit ni égaler ni contenir hors des
 * dictionnaires : 4 caractères ou plus, et différentes de l'anglais au même
 * chemin (« Total », « Parents », « Notes » sont les mêmes mots dans les deux
 * langues, et peuvent être des identifiants). Exceptions, avec leur raison :
 */
const VALEURS_PERMISES = new Set<string>([
  // Nom de l'intégration et du panneau, identique dans le code (domaine, titre HA).
  "Kanban familial",
]);
const ANGLAIS = valeursTexte(en);
const VALEURS_FRANCAISES = [...valeursTexte(fr)]
  .filter(([chemin, v]) => v.trim().length >= 4 && ANGLAIS.get(chemin) !== v && !VALEURS_PERMISES.has(v.trim()))
  .map(([, v]) => v.trim());
const LETTRE = /[\p{L}\p{N}_]/u;

/** Le littéral est-il, ou contient-il (mot entier), une valeur texte de fr.ts ? */
function contientValeurFrancaise(texte: string): boolean {
  return VALEURS_FRANCAISES.some((v) => {
    for (let i = texte.indexOf(v); i >= 0; i = texte.indexOf(v, i + 1)) {
      if (!LETTRE.test(texte[i - 1] ?? " ") && !LETTRE.test(texte[i + v.length] ?? " ")) return true;
    }
    return false;
  });
}

/** Les littéraux qui ressemblent à du français, hors exemptions. */
function residus(fichier: string, source: string): string[] {
  const table = TABLES_LOCALES.has(fichier) ? lignesTableFrancaise(source) : new Set<number>();
  const trouves: string[] = [];
  for (const l of extraireLitteraux(source)) {
    if (table.has(l.ligne)) continue;
    const texte = texteLisible(l);
    // Règle 1 : une valeur de fr.ts, même d'un seul mot (« Fermer »).
    // Règle 2 : l'heuristique (accent, mot de la liste), hors exemptions.
    // Un identifiant du code (« fait », « enfant », « jours ») est en
    // minuscules ASCII, sans espace : jamais montré tel quel. Dans un gabarit
    // (html`…`), le même mot est du texte affiché : il reste vérifié.
    const identifiant = l.etiquette === null && /^[a-z0-9_\-./:#]*$/.test(texte.trim());
    const valeur = !identifiant && contientValeurFrancaise(texte) && !/console_?\.\w+\(\s*$/.test(l.avant);
    if (!valeur && (!semblefrancais(texte) || exempte(fichier, l, texte))) continue;
    trouves.push(`${fichier}:${l.ligne} ${JSON.stringify(texte.trim())}`);
  }
  return trouves;
}

describe("chaînes françaises résiduelles (CA12)", () => {
  it("lit bien les sources du panneau", () => {
    expect(Object.keys(SOURCES).length).toBeGreaterThan(90);
    expect(Object.keys(SOURCES).map(nom)).toContain("composants/kf-fiche.ts");
  });

  it("aucune chaîne française visible hors de src/textes/", () => {
    const trouves = Object.entries(SOURCES)
      .map(([chemin, source]) => [nom(chemin), source] as const)
      .filter(([f]) => !HORS_RECHERCHE(f))
      .flatMap(([f, source]) => residus(f, source));
    expect(trouves).toEqual([]);
  });

  it("auto-test : l'heuristique trouve le français, ignore les identifiants", () => {
    const trouve = (source: string) => residus("exemple.ts", source).length > 0;
    expect(trouve(`const a = "Bonjour à tous";`)).toBe(true);
    expect(trouve("const b = html`<span>Paramètres</span>`;")).toBe(true);
    expect(trouve("const c = html`<span>${x}</span><em>fait</em>`;")).toBe(true);
    expect(trouve("const d = html`<button aria-label=\"Fermer la fiche\"></button>`;")).toBe(true);
    expect(trouve("const e = `${n} tâches`;")).toBe(true);
    expect(trouve(`const f = "Rien pour le moment";`)).toBe(true);
    // Identifiants, classes, commentaires, journal, expressions régulières.
    expect(trouve('const g = html`<span class="en-retard a-faire">${x}</span>`;')).toBe(false);
    expect(trouve(`const h = t.statut === "a_faire" || t.statut === "fait";`)).toBe(false);
    expect(trouve(`const i = "un_enfant"; const j = "mdi:broom";`)).toBe(false);
    expect(trouve(`// Le ticket est à faire\n/* Écran partagé */ const k = 1;`)).toBe(false);
    expect(trouve(`console.warn("Kanban familial : vues non lues");`)).toBe(false);
    expect(trouve(`const r = /^[aeiouyàâ]"/i.test(x); const s = "ok";`)).toBe(false);
    expect(trouve("const m = html`<p>${a ? html`<b>Échec</b>` : nothing}</p>`;")).toBe(true);
    // Un mot isolé en minuscules ASCII : identifiant hors gabarit, texte dans un gabarit.
    expect(trouve("const u = html`<span>jours</span>`;")).toBe(true);
    expect(trouve("const u2 = html`${n} enfant`;")).toBe(true); // valeur de fr.ts (icônes)
    expect(trouve(`const v = "jours";`)).toBe(false);
    expect(trouve('const w = html`<article\n  data-carte-enfant\n  tabindex="0"></article>`;')).toBe(false);
    // Une valeur de fr.ts, même d'un seul mot ou sans mot de la liste.
    expect(trouve(`const n = "Je m'en occupe";`)).toBe(true);
    expect(trouve(`const o = "Fermer";`)).toBe(true);
    expect(trouve("const p = html`<span>Connexion perdue</span>`;")).toBe(true);
    // Une valeur identique en anglais, ou un morceau de mot, n'est pas du français.
    expect(trouve(`const q = "Fermeture";`)).toBe(false);
  });

  it("la règle des valeurs de fr.ts couvre presque tout le dictionnaire", () => {
    const toutes = [...valeursTexte(fr).values()].filter((v) => v.trim().length >= 4);
    expect(VALEURS_FRANCAISES.length / toutes.length).toBeGreaterThan(0.9);
    expect(VALEURS_FRANCAISES).toContain("Fermer");
  });

  it("auto-test : la table française du chargeur est permise, pas le reste du fichier", () => {
    const source = ['const T = {', '  fr: {', '    nom: "Le tableau",', '  },', '  en: { nom: "Board" },', "};", 'const x = "Sans table";'].join("\n");
    expect(residus("carte/chargeur.ts", source)).toEqual(['carte/chargeur.ts:7 "Sans table"']);
  });
});

describe("pas de « if (fr) » dispersés (CA13)", () => {
  // Une langue ou une locale écrite en dur n'a sa place que dans i18n/,
  // textes/ et les deux tables locales de la carte.
  const MOTIF = /===?\s*["'](?:fr|en)["']|["'](?:fr|en)["']\s*===?|["'](?:fr-FR|en-GB)["']/;
  const PERMIS = (f: string) => f.startsWith("i18n/") || f.startsWith("textes/") || TABLES_LOCALES.has(f);

  it("aucune comparaison à une langue ni locale en dur dans les composants", () => {
    const trouves = Object.entries(SOURCES)
      .map(([chemin, source]) => [nom(chemin), source] as const)
      .filter(([f]) => !PERMIS(f))
      .flatMap(([f, source]) =>
        source
          .split("\n")
          .map((ligne, i) => [i + 1, ligne] as const)
          .filter(([, ligne]) => MOTIF.test(ligne))
          .map(([n, ligne]) => `${f}:${n} ${ligne.trim()}`),
      );
    expect(trouves).toEqual([]);
  });

  it("auto-test du motif", () => {
    expect(MOTIF.test(`if (langue === "fr") {`)).toBe(true);
    expect(MOTIF.test(`new Intl.DateTimeFormat("fr-FR")`)).toBe(true);
    expect(MOTIF.test(`"en" == code`)).toBe(true);
    expect(MOTIF.test(`const fr = 1; t.statut === "fait"`)).toBe(false);
  });
});
