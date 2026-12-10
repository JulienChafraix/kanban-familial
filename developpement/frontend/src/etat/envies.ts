/**
 * Envies proposées par les parents côté panneau (lot P3-h, analyse 6.1) :
 * fonctions pures. Le serveur reste juge (prix, cible, droits) ; le panneau
 * trie, résume et prépare les champs du formulaire.
 */
import type { ChampsEnvieProposee } from "../api/envies.ts";
import type { EnvieProposee, Membre, PourEnvie, Ticket } from "../api/types.ts";
import type { IdeeEnvie } from "../donnees/envies.ts";
import { IDEES_ENVIES, titreIdeeEnvie } from "../donnees/envies.ts";
import { textes } from "../textes.ts";
import { enfantsActifs } from "./mode-enfants.ts";
import type { EtatTableau } from "./tableau.ts";

/** Bornes du serveur (const.py, P3-h). */
export const PRIX_ENVIE_PROPOSEE_MIN = 1;
export const PRIX_ENVIE_PROPOSEE_MAX = 50;
export const TITRE_ENVIE_PROPOSEE_MAX = 100;
export const ENVIES_PROPOSEES_MAX = 50;
export const ENFANTS_ENVIE_MAX = 20;

/** Prix ramené dans les bornes d'une envie proposée (1 à 50). */
export function bornerPrix(n: number): number {
  if (!Number.isFinite(n)) return PRIX_ENVIE_PROPOSEE_MIN;
  return Math.min(PRIX_ENVIE_PROPOSEE_MAX, Math.max(PRIX_ENVIE_PROPOSEE_MIN, Math.round(n)));
}

// ---------------------------------------------------------------------------
// Listes

/** Une envie active vise-t-elle cet enfant ? (même règle que le serveur) */
export function visiblePour(e: EnvieProposee, membreId: string): boolean {
  return !e.archive && (e.pour === "tous" || e.enfants.includes(membreId));
}

function departager(a: EnvieProposee, b: EnvieProposee): number {
  if (a.ordre !== b.ordre) return a.ordre - b.ordre;
  if (a.cree_le !== b.cree_le) return a.cree_le < b.cree_le ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/** Ordre des parents : ordre, puis cree_le, puis id. */
export const comparerOrdre = departager;

/** Ordre de l'enfant et du téléphone : prix croissant, puis l'ordre des parents. */
export function comparerPrix(a: EnvieProposee, b: EnvieProposee): number {
  return a.prix !== b.prix ? a.prix - b.prix : departager(a, b);
}

/** Envies actives, dans l'ordre des parents (liste des Paramètres). */
export function enviesActives(etat: EtatTableau): EnvieProposee[] {
  return [...(etat.enviesProposees?.values() ?? [])].filter((e) => !e.archive).sort(comparerOrdre);
}

/** Envies actives, de la moins chère à la plus chère (écran « Envies » du parent). */
export function enviesParPrix(etat: EtatTableau): EnvieProposee[] {
  return enviesActives(etat).sort(comparerPrix);
}

/** Envies qui visent cet enfant, de la moins chère à la plus chère (« Choisis une envie »). */
export function enviesPour(etat: EtatTableau, membreId: string): EnvieProposee[] {
  return [...(etat.enviesProposees?.values() ?? [])].filter((e) => visiblePour(e, membreId)).sort(comparerPrix);
}

/** Demande en attente de cet enfant pour cette envie proposée (« Demandée »). */
export function demandeEnCours(etat: EtatTableau, membreId: string, envieId: string): Ticket | undefined {
  for (const t of etat.tickets.values()) {
    if (
      !t.archive_le &&
      t.envie?.etat === "reservee" &&
      t.envie.membre === membreId &&
      t.envie.proposee === envieId
    ) {
      return t;
    }
  }
  return undefined;
}

/**
 * Prix le plus bas accessible à cet enfant (Q9) : ses envies proposées et
 * le prix d'une envie écrite. Sert à la rangée du bouton de la tirelire.
 */
export function prixLePlusBas(etat: EtatTableau, membreId: string): number {
  return Math.min(etat.reglages.prix_envie, ...enviesPour(etat, membreId).map((e) => e.prix));
}

// ---------------------------------------------------------------------------
// Cibles et résumé

/** Enfants actifs visés par une envie (tous les enfants actifs pour « tous »). */
export function enfantsVises(e: Pick<EnvieProposee, "pour" | "enfants">, etat: EtatTableau): Membre[] {
  const actifs = enfantsActifs(etat);
  return e.pour === "tous" ? actifs : actifs.filter((m) => e.enfants.includes(m.id));
}

/** « Tous les enfants », « Enfant 1 seulement », « Enfant 1 et Enfant 2 seulement ». */
export function cibleTexte(e: Pick<EnvieProposee, "pour" | "enfants">, etat: EtatTableau): string {
  const t = textes.parametres.envies;
  if (e.pour === "tous") return t.tous;
  return t.seulement(enfantsVises(e, etat).map((m) => m.prenom));
}

/** Ce que voit chaque enfant actif : nombre d'envies et fourchette de prix. */
export interface VueEnfant {
  prenom: string;
  nombre: number;
  min: number;
  max: number;
}

export function vuesEnfants(etat: EtatTableau): VueEnfant[] {
  return enfantsActifs(etat).map((m) => {
    const prix = enviesPour(etat, m.id).map((e) => e.prix);
    return {
      prenom: m.prenom,
      nombre: prix.length,
      min: prix.length ? Math.min(...prix) : 0,
      max: prix.length ? Math.max(...prix) : 0,
    };
  });
}

/** « Enfant 1 voit 6 envies (de 2 à 12 étoiles), Enfant 2 7 (…). Enfant 3 n’en voit aucune. » */
export function resumeCibles(etat: EtatTableau): string {
  return textes.parametres.envies.resume(vuesEnfants(etat));
}

// ---------------------------------------------------------------------------
// Formulaire

/** Idées du formulaire dont le titre (langue de l'écran) n'est pas déjà dans la liste. */
export function ideesLibres(etat: EtatTableau): { libres: IdeeEnvie[]; deja: number } {
  const titres = new Set(enviesActives(etat).map((e) => e.titre.trim().toLocaleLowerCase()));
  const libres = IDEES_ENVIES.filter((i) => !titres.has(titreIdeeEnvie(i).trim().toLocaleLowerCase()));
  return { libres, deja: IDEES_ENVIES.length - libres.length };
}

/** Ce que le formulaire édite. */
export interface BrouillonEnvie {
  titre: string;
  picto: string;
  prix: number;
  pour: PourEnvie;
  /** Enfants cochés sous « Certains » (gardés même si l'on repasse à « Tous »). */
  enfants: string[];
  une_seule_fois: boolean;
}

/** Picto d'une nouvelle envie avant tout choix. */
export const PICTO_ENVIE_DEFAUT = "🎁";

/** Nouvelle envie : prix d'une envie écrite, tous les enfants (cochés sous « Certains »). */
export function brouillonNouveau(etat: EtatTableau): BrouillonEnvie {
  return {
    titre: "",
    picto: PICTO_ENVIE_DEFAUT,
    prix: bornerPrix(etat.reglages.prix_envie),
    pour: "tous",
    enfants: enfantsActifs(etat).map((m) => m.id),
    une_seule_fois: false,
  };
}

export function brouillonDepuis(e: EnvieProposee, etat: EtatTableau): BrouillonEnvie {
  return {
    titre: e.titre,
    picto: e.picto,
    prix: bornerPrix(e.prix),
    pour: e.pour,
    enfants: e.pour === "tous" ? enfantsActifs(etat).map((m) => m.id) : [...e.enfants],
    une_seule_fois: e.une_seule_fois,
  };
}

/** Enfants actifs cochés (seuls ceux-là partent au serveur). */
export function enfantsCoches(b: BrouillonEnvie, etat: EtatTableau): string[] {
  return enfantsActifs(etat)
    .map((m) => m.id)
    .filter((id) => b.enfants.includes(id));
}

/** « Certains » sans enfant coché : rien ne peut partir. */
export function sansEnfant(b: BrouillonEnvie, etat: EtatTableau): boolean {
  return b.pour === "certains" && enfantsCoches(b, etat).length === 0;
}

/** Champs envoyés par envie_proposee/creer. */
export function champsEnvie(b: BrouillonEnvie, etat: EtatTableau): ChampsEnvieProposee {
  return {
    titre: b.titre.trim().slice(0, TITRE_ENVIE_PROPOSEE_MAX),
    picto: b.picto,
    prix: bornerPrix(b.prix),
    pour: b.pour,
    enfants: b.pour === "tous" ? [] : enfantsCoches(b, etat),
    une_seule_fois: b.une_seule_fois,
  };
}

/** Champs qui diffèrent de l'envie (envie_proposee/modifier n'envoie que ceux-là). */
export function differenceEnvie(e: EnvieProposee, champs: ChampsEnvieProposee): Partial<ChampsEnvieProposee> {
  const diff: Partial<ChampsEnvieProposee> = {};
  if (champs.titre !== e.titre) diff.titre = champs.titre;
  if (champs.picto !== e.picto) diff.picto = champs.picto;
  if (champs.prix !== e.prix) diff.prix = champs.prix;
  if (champs.une_seule_fois !== e.une_seule_fois) diff.une_seule_fois = champs.une_seule_fois;
  const memeCible =
    champs.pour === e.pour &&
    champs.enfants.length === e.enfants.length &&
    champs.enfants.every((id) => e.enfants.includes(id));
  if (!memeCible) {
    diff.pour = champs.pour;
    diff.enfants = champs.enfants;
  }
  return diff;
}
