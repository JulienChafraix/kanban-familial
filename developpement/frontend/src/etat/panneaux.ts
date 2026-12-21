/**
 * Panneaux réduits ou ouverts (P3-m) : fonctions pures.
 *
 * Affichage seulement : rien n'est envoyé au serveur. Les choix sont mémorisés
 * par écran (navigateur ou application), dans localStorage, comme le mode
 * enfants : deux comptes du même navigateur les partagent (repli Q2). Seuls
 * des identifiants sont retenus, jamais un nom affiché.
 */
import { STATUTS } from "../api/types.ts";
import type { EtatTableau } from "./tableau.ts";
import type { TypeVue } from "./vues.ts";

/** Clé de localStorage des choix de cet écran. */
export const CLE_PANNEAUX = "kanban-familial:panneaux";
/** Au-delà, les choix les plus anciens partent. */
export const MAX_PANNEAUX = 200;
const VERSION = 1;

/** Choix faits sur cet écran, du plus ancien au plus récent (true : ouvert). */
export type ChoixPanneaux = ReadonlyMap<string, boolean>;

/** Ce que les composants reçoivent par le contexte. Absent : aucun repli. */
export interface Panneaux {
  /** Type de la vue affichée, pour les identifiants de couloir. */
  readonly vue: TypeVue;
  ouvert(id: string): boolean;
  basculer(id: string): void;
  regler(ids: readonly string[], ouvert: boolean): void;
  /** Ouverture ponctuelle, non retenue ; résolue après le rendu de la racine. */
  montrer(id: string): Promise<void>;
}

const BLOCS_PARAMETRES = [
  "membres",
  "ecrans",
  "options",
  "tirelires",
  "notifications",
  "groupes",
  "projets",
  "recurrences",
  "assistants",
  "archives",
] as const;

const FIXES: ReadonlySet<string> = new Set([
  "a-verifier",
  "a-valider",
  "envies:a-repondre",
  "envies:proposees",
  ...STATUTS.map((s) => `colonne:${s}`),
  ...BLOCS_PARAMETRES.map((b) => `param:${b}`),
]);

/** Couloir : type de vue, puis clé du couloir (vues.ts). */
const COULOIR = /^couloir:(?:globale|projet|personne):(?:sans|(membre|groupe|projet):(.+))$/;
const A_PRENDRE = /^prendre:(.+)$/;

/** Identifiant d'un couloir : distinct selon le type de vue. */
export function idCouloir(vue: TypeVue, cle: string): string {
  return `couloir:${vue}:${cle}`;
}

/** État de départ, sans choix retenu (repli Q1). */
export function depart(id: string, etroit: boolean): boolean {
  if (id === "param:archives") return false;
  if (id === "a-verifier" || id === "a-valider" || id.startsWith("param:")) return !etroit;
  return true;
}

function connu(id: string): boolean {
  return FIXES.has(id) || COULOIR.test(id) || A_PRENDRE.test(id);
}

/** Le membre, le groupe ou le projet de ce panneau existe-t-il encore (archivé compris) ? */
function existe(id: string, etat: EtatTableau): boolean {
  const groupe = A_PRENDRE.exec(id)?.[1];
  if (groupe !== undefined) return etat.groupes.has(groupe);
  const [, type, objet] = COULOIR.exec(id) ?? [];
  // « projet:? » : le couloir des tickets dont le projet est inconnu.
  if (!type || !objet || objet === "?") return true;
  if (type === "membre") return etat.membres.has(objet);
  return type === "groupe" ? etat.groupes.has(objet) : etat.projets.has(objet);
}

/** Lit les choix de cet écran ; stockage absent, refusé ou illisible : aucun choix. */
export function lirePanneaux(stockage: Storage | null): ChoixPanneaux {
  const choix = new Map<string, boolean>();
  try {
    const lu = JSON.parse(stockage?.getItem(CLE_PANNEAUX) ?? "null") as { v?: unknown; choix?: unknown } | null;
    if (lu?.v !== VERSION || typeof lu.choix !== "object" || lu.choix === null) return choix;
    for (const [id, ouvert] of Object.entries(lu.choix)) {
      if (typeof ouvert === "boolean" && connu(id)) choix.set(id, ouvert);
    }
  } catch {
    // Stockage refusé ou valeur illisible : l'état de départ.
  }
  return choix;
}

/** Mémorise les choix de cet écran (sans effet si le stockage est refusé). */
export function ecrirePanneaux(stockage: Storage | null, choix: ChoixPanneaux): void {
  try {
    stockage?.setItem(CLE_PANNEAUX, JSON.stringify({ v: VERSION, choix: Object.fromEntries(choix) }));
  } catch {
    // Stockage refusé (navigation privée) : le choix vaut pour cette page.
  }
}

/**
 * Pose des choix en fin de table, puis fait le ménage : objets disparus, et
 * les plus anciens au-delà du plafond. Les choix posés ne sont jamais retirés.
 */
export function retenir(
  choix: ChoixPanneaux,
  ids: readonly string[],
  ouvert: boolean,
  etat: EtatTableau,
): ChoixPanneaux {
  const poses = new Set(ids);
  const gardes = [...choix].filter(([id]) => !poses.has(id) && existe(id, etat));
  const place = Math.max(0, MAX_PANNEAUX - poses.size);
  return new Map([
    ...gardes.slice(Math.max(0, gardes.length - place)),
    ...[...poses].map((id) => [id, ouvert] as const),
  ]);
}

/** Blocs des Paramètres affichés : « Tirelires » et « Archivés » seulement s'ils ont un contenu. */
export function blocsParametres(etat: EtatTableau): string[] {
  const membres = [...etat.membres.values()];
  const tirelires = membres.some((m) => m.role === "enfant" || etat.etoiles.has(m.id));
  const archives = membres.some((m) => m.archive) || [...etat.groupes.values()].some((g) => g.archive);
  // P3-n : « Assistants IA », pour un parent d'un serveur 1.9.0 seulement.
  const assistants = etat.assistants !== null;
  return BLOCS_PARAMETRES.filter(
    (b) => (b !== "tirelires" || tirelires) && (b !== "archives" || archives) && (b !== "assistants" || assistants),
  ).map((b) => `param:${b}`);
}
