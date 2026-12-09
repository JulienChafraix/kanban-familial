/**
 * Configuration de la carte Lovelace `custom:kanban-familial-card` (lot
 * P3-c, analyse 3.4) : schéma, défauts et validation.
 *
 * Module pur : ni Lit ni textes.ts. Il est inclus dans le chargeur léger
 * (kanban-familial-carte.js), qui valide la configuration avant tout
 * chargement du bundle, et dans le bundle (carte, éditeur).
 *
 * P3-f : ses messages d'erreur ont leur propre petite table par langue
 * (ERREURS), choisie à l'appel d'après la langue de la page : le chargeur
 * n'embarque pas les dictionnaires.
 */
import type { Statut } from "../api/types.ts";
import { STATUTS } from "../api/types.ts";
import type { CodeLangue } from "../i18n/codes.ts";
import { langueDePage } from "../i18n/codes.ts";

export type VueCarte = "depart" | "globale" | "projet" | "personne";
export type RegroupementCarte = "aucun" | "projet" | "personne";
export type ModeEnfantsCarte = "auto" | "oui" | "non";
export type DispositionEnfants = "un_enfant" | "couloirs";
export type TailleCarte = "confortable" | "compacte";

/** Configuration normalisée : défauts appliqués, colonnes dans l'ordre du Kanban. */
export interface ConfigCarte {
  titre: string;
  vue: VueCarte;
  /** null : tous les projets. */
  projets: string[] | null;
  /** Vue par personne : les couloirs (null : selon la vue de départ). */
  membres: string[] | null;
  /** Vue par personne : le groupe (prime sur membres). */
  groupe: string | null;
  regroupement: RegroupementCarte;
  /** Colonnes affichées, toujours dans l'ordre du Kanban. */
  colonnes: Statut[];
  mode_enfants: ModeEnfantsCarte;
  /** Disposition quand un enfant agit (repli Q1, à confirmer : un_enfant). */
  disposition_enfants: DispositionEnfants;
  taille: TailleCarte;
  /** Retour automatique, en minutes (1 à 30). */
  retour_auto: number;
  /** Indicatif : nom de la vue enregistrée recopiée par l'éditeur. */
  vue_enregistree: string | null;
}

export const VUES_CARTE: readonly VueCarte[] = ["depart", "globale", "projet", "personne"];
export const REGROUPEMENTS_CARTE: readonly RegroupementCarte[] = ["aucun", "projet", "personne"];
export const MODES_ENFANTS_CARTE: readonly ModeEnfantsCarte[] = ["auto", "oui", "non"];
export const DISPOSITIONS_ENFANTS: readonly DispositionEnfants[] = ["un_enfant", "couloirs"];
export const TAILLES_CARTE: readonly TailleCarte[] = ["confortable", "compacte"];

export const TITRE_MAX = 60;
export const VUE_ENREGISTREE_MAX = 40;
export const LISTE_MAX = 50;
export const RETOUR_AUTO_MIN = 1;
export const RETOUR_AUTO_MAX = 30;

/** Identifiants du Kanban : slugs du nom (manager._slug_unique). */
export const MOTIF_IDENTIFIANT = /^[a-z0-9_-]{1,64}$/;

export const CONFIG_PAR_DEFAUT: Readonly<ConfigCarte> = Object.freeze({
  titre: "Kanban",
  vue: "depart",
  projets: null,
  membres: null,
  groupe: null,
  regroupement: "aucun",
  colonnes: [...STATUTS],
  mode_enfants: "auto",
  // Repli de la question Q1 (à confirmer) : « un enfant à la fois ».
  disposition_enfants: "un_enfant",
  taille: "confortable",
  retour_auto: 2,
  vue_enregistree: null,
});

/** Configuration proposée par le sélecteur de cartes (getStubConfig, 3.5). */
export const CONFIG_STUB = Object.freeze({
  titre: "Kanban",
  vue: "depart",
  mode_enfants: "auto",
  taille: "confortable",
  retour_auto: 2,
});

/** Clés gérées par HA, communes à toutes les cartes : acceptées sans contrôle. */
export const CLES_HA: readonly string[] = ["type", "grid_options", "layout_options", "view_layout", "visibility"];

/** Clés de la carte. */
export const CLES_CARTE: readonly (keyof ConfigCarte)[] = [
  "titre",
  "vue",
  "projets",
  "membres",
  "groupe",
  "regroupement",
  "colonnes",
  "mode_enfants",
  "disposition_enfants",
  "taille",
  "retour_auto",
  "vue_enregistree",
];

const PREFIXE = "Kanban familial : ";

/** Messages d'erreur de la configuration, montrés par HA à la place de la carte. */
interface ErreursConfig {
  prefixe: string;
  /** « a, b, c ou d » */
  ou: (valeurs: readonly string[]) => string;
  choix: (cle: string, valeurs: string) => string;
  identifiant: (cle: string, valeur: string) => string;
  liste: (cle: string, max: number) => string;
  colonnes: (statuts: string) => string;
  objet: string;
  titre: (max: number) => string;
  retour: (min: number, max: number) => string;
  vueEnregistree: (max: number) => string;
}

const derniers = (valeurs: readonly string[], mot: string): string =>
  valeurs.length < 2 ? valeurs.join("") : `${valeurs.slice(0, -1).join(", ")} ${mot} ${valeurs[valeurs.length - 1]}`;

export const ERREURS: Readonly<Record<CodeLangue, ErreursConfig>> = {
  fr: {
    prefixe: PREFIXE,
    ou: (valeurs) => derniers(valeurs, "ou"),
    choix: (cle, valeurs) => `« ${cle} » doit valoir ${valeurs}.`,
    identifiant: (cle, valeur) =>
      `« ${cle} » : identifiant invalide « ${valeur} » (lettres minuscules, chiffres, _ et -).`,
    liste: (cle, max) => `« ${cle} » est une liste de 1 à ${max} identifiants.`,
    colonnes: (statuts) => `« colonnes » doit lister au moins une colonne parmi ${statuts}, sans doublon.`,
    objet: "la configuration de la carte doit être un objet.",
    titre: (max) => `« titre » est un texte de ${max} caractères au plus.`,
    retour: (min, max) => `« retour_auto » est un nombre entier de minutes, de ${min} à ${max}.`,
    vueEnregistree: (max) => `« vue_enregistree » est un texte de 1 à ${max} caractères.`,
  },
  en: {
    prefixe: "Family Kanban: ",
    ou: (valeurs) => derniers(valeurs, "or"),
    choix: (cle, valeurs) => `“${cle}” must be ${valeurs}.`,
    identifiant: (cle, valeur) =>
      `“${cle}”: invalid identifier “${valeur}” (lowercase letters, digits, _ and -).`,
    liste: (cle, max) => `“${cle}” is a list of 1 to ${max} identifiers.`,
    colonnes: (statuts) => `“colonnes” must list at least one column among ${statuts}, with no duplicates.`,
    objet: "the card configuration must be an object.",
    titre: (max) => `“titre” is a text of at most ${max} characters.`,
    retour: (min, max) => `“retour_auto” is a whole number of minutes, from ${min} to ${max}.`,
    vueEnregistree: (max) => `“vue_enregistree” is a text of 1 to ${max} characters.`,
  },
};

/** Messages de la langue de la page (hass.language, sinon <html lang>, sinon le navigateur). */
function messages(): ErreursConfig {
  return ERREURS[langueDePage()];
}

function erreur(message: string): Error {
  return new Error(messages().prefixe + message);
}

/** « a, b, c ou d », « a, b, c or d » */
function enumeration(valeurs: readonly string[]): string {
  return messages().ou(valeurs);
}

function estObjet(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

function choix<T extends string>(brute: Record<string, unknown>, cle: string, valeurs: readonly T[], defaut: T): T {
  const v = brute[cle];
  if (v === undefined) return defaut;
  if (typeof v !== "string" || !(valeurs as readonly string[]).includes(v)) {
    throw erreur(messages().choix(cle, enumeration(valeurs)));
  }
  return v as T;
}

function identifiant(cle: string, v: unknown): string {
  if (typeof v !== "string" || !MOTIF_IDENTIFIANT.test(v)) {
    const affiche = typeof v === "string" ? v : JSON.stringify(v);
    throw erreur(messages().identifiant(cle, affiche));
  }
  return v;
}

function listeIdentifiants(brute: Record<string, unknown>, cle: string): string[] | null {
  const v = brute[cle];
  if (v === undefined || v === null) return null;
  if (!Array.isArray(v) || v.length === 0 || v.length > LISTE_MAX) {
    throw erreur(messages().liste(cle, LISTE_MAX));
  }
  const ids = v.map((x) => identifiant(cle, x));
  // Doublons retirés, ordre gardé.
  return [...new Set(ids)];
}

function colonnes(brute: Record<string, unknown>): Statut[] {
  const v = brute.colonnes;
  if (v === undefined) return [...STATUTS];
  const message = messages().colonnes(STATUTS.join(", "));
  if (!Array.isArray(v) || v.length === 0) throw erreur(message);
  const vues = new Set<string>();
  for (const s of v) {
    if (typeof s !== "string" || !(STATUTS as readonly string[]).includes(s) || vues.has(s)) {
      throw erreur(message);
    }
    vues.add(s);
  }
  // Toujours dans l'ordre du Kanban, quel que soit l'ordre écrit.
  return STATUTS.filter((s) => vues.has(s));
}

/**
 * Valide la configuration écrite par l'utilisateur (YAML ou éditeur) et
 * renvoie la configuration normalisée. Lève `Error("Kanban familial : …")`,
 * dans la langue de la page (P3-f), en nommant la clé. Aucune conversion de type ; les clés de HA
 * sont acceptées et les clés inconnues ignorées (`clesInconnues`).
 */
export function validerConfig(brute: unknown): ConfigCarte {
  if (!estObjet(brute)) throw erreur(messages().objet);
  const c = brute;
  let titre = CONFIG_PAR_DEFAUT.titre;
  if (c.titre !== undefined) {
    if (typeof c.titre !== "string" || [...c.titre].length > TITRE_MAX) {
      throw erreur(messages().titre(TITRE_MAX));
    }
    titre = c.titre;
  }
  let groupe: string | null = null;
  if (c.groupe !== undefined && c.groupe !== null) groupe = identifiant("groupe", c.groupe);
  let retour = CONFIG_PAR_DEFAUT.retour_auto;
  if (c.retour_auto !== undefined) {
    const r = c.retour_auto;
    if (typeof r !== "number" || !Number.isInteger(r) || r < RETOUR_AUTO_MIN || r > RETOUR_AUTO_MAX) {
      throw erreur(messages().retour(RETOUR_AUTO_MIN, RETOUR_AUTO_MAX));
    }
    retour = r;
  }
  let vueEnregistree: string | null = null;
  if (c.vue_enregistree !== undefined && c.vue_enregistree !== null) {
    const v = c.vue_enregistree;
    if (typeof v !== "string" || v.trim().length === 0 || [...v].length > VUE_ENREGISTREE_MAX) {
      throw erreur(messages().vueEnregistree(VUE_ENREGISTREE_MAX));
    }
    vueEnregistree = v;
  }
  return {
    titre,
    vue: choix(c, "vue", VUES_CARTE, CONFIG_PAR_DEFAUT.vue),
    projets: listeIdentifiants(c, "projets"),
    membres: listeIdentifiants(c, "membres"),
    groupe,
    regroupement: choix(c, "regroupement", REGROUPEMENTS_CARTE, CONFIG_PAR_DEFAUT.regroupement),
    colonnes: colonnes(c),
    mode_enfants: choix(c, "mode_enfants", MODES_ENFANTS_CARTE, CONFIG_PAR_DEFAUT.mode_enfants),
    disposition_enfants: choix(
      c,
      "disposition_enfants",
      DISPOSITIONS_ENFANTS,
      CONFIG_PAR_DEFAUT.disposition_enfants,
    ),
    taille: choix(c, "taille", TAILLES_CARTE, CONFIG_PAR_DEFAUT.taille),
    retour_auto: retour,
    vue_enregistree: vueEnregistree,
  };
}

/** Clés ni de la carte ni de HA (ignorées), dans l'ordre écrit. */
export function clesInconnues(brute: unknown): string[] {
  if (!estObjet(brute)) return [];
  const connues = new Set<string>([...CLES_CARTE, ...CLES_HA]);
  return Object.keys(brute).filter((k) => !connues.has(k));
}

const CLE_AVERTIES = Symbol.for("kanban-familial.cles-averties");

/**
 * Un avertissement dans la console, une seule fois par clé inconnue et par
 * page (le chargeur et le bundle, qui ont chacun leur copie de ce module,
 * partagent la liste par globalThis). Renvoie les clés averties cette fois.
 */
export function avertirClesInconnues(brute: unknown, console_: Pick<Console, "warn"> = console): string[] {
  const g = globalThis as unknown as Record<symbol, Set<string> | undefined>;
  const deja = (g[CLE_AVERTIES] ??= new Set<string>());
  const nouvelles = clesInconnues(brute).filter((k) => !deja.has(k));
  for (const k of nouvelles) {
    deja.add(k);
    console_.warn(`${PREFIXE}clé inconnue ignorée : ${k}`);
  }
  return nouvelles;
}

/** Hauteur conseillée en tableau « masonry » (unités de 50 px). */
export function tailleMasonry(c: Pick<ConfigCarte, "taille">): number {
  return c.taille === "compacte" ? 8 : 12;
}

export interface OptionsGrille {
  columns: number;
  rows: number;
  min_columns: number;
  min_rows: number;
}

/**
 * Taille conseillée dans la grille des tableaux de bord « sections » (12
 * colonnes, rangées de 56 px) : 10 rangées (632 px, la hauteur utile d'une
 * tablette de 800 px sous la barre de HA) en confortable, 8 en compacte. Pas
 * de « auto » : la carte défile à l'intérieur.
 */
export function optionsGrille(c: Pick<ConfigCarte, "taille">): OptionsGrille {
  return { columns: 12, rows: c.taille === "compacte" ? 8 : 10, min_columns: 6, min_rows: 5 };
}

/** Choix du mode enfants du socle (même modèle que l'interrupteur de P3-b). */
export function choixModeEnfants(c: Pick<ConfigCarte, "mode_enfants">): "auto" | "allume" | "eteint" {
  return c.mode_enfants === "oui" ? "allume" : c.mode_enfants === "non" ? "eteint" : "auto";
}
