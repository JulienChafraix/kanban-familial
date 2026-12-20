/**
 * P3-l : filtrer dans chaque vue (analyse, section 4). Ce qui compte comme
 * filtre dépend de la vue : le projet affiché (vue par projet) et les
 * personnes affichées (vue par personne) sont la vue elle-même, pas un
 * filtre. Fonctions pures, sans DOM ; le tri des tickets est dans vues.ts.
 */
import type { Nature, Priorite, Statut, Ticket } from "../api/types.ts";
import { textes } from "../textes.ts";
import type { EtatTableau } from "./tableau.ts";
import type { TypeVue, Vue } from "./vues.ts";
import { blocsAPrendre, filtrer, lirePersonnes, normaliser, selection, ticketsDuMembre } from "./vues.ts";

export type FiltreEcheance = "en_retard" | "aujourdhui" | "sept_jours" | "sans_date";

/** Critères ajoutés à une vue ; un critère vide est absent. */
export interface Filtres {
  /** Groupes cumulés avec d'autres choix (un seul groupe : `groupe` de la vue). */
  groupes?: string[];
  sansResponsable?: true;
  priorites?: Priorite[];
  echeances?: FiltreEcheance[];
  natures?: Nature[];
  etiquettes?: string[];
}

export interface Personnes {
  membres: string[];
  groupes: string[];
  sansResponsable: boolean;
}

export type CritereFiltre =
  | "projet"
  | "membre"
  | "groupe"
  | "sansResponsable"
  | "priorite"
  | "echeance"
  | "nature"
  | "etiquette"
  | "mot";

export interface FiltreActif {
  critere: CritereFiltre;
  /** Identifiant, valeur ou texte ; vide pour « Sans responsable ». */
  valeur: string;
}

/** Valeurs proposées, dans l'ordre des maquettes. */
export const PRIORITES: readonly Priorite[] = ["haute", "normale", "basse"];
export const ECHEANCES: readonly FiltreEcheance[] = ["en_retard", "aujourdhui", "sept_jours", "sans_date"];
export const NATURES: readonly Nature[] = ["coup_de_main", "obligatoire"];

const bascule = <T>(liste: readonly T[], valeur: T): T[] =>
  liste.includes(valeur) ? liste.filter((x) => x !== valeur) : [...liste, valeur];

/** Étiquettes sans doublon (casse et accents ignorés) : la première graphie reste. */
function etiquettesUniques(liste: readonly string[]): string[] {
  const vues = new Map<string, string>();
  for (const e of liste) {
    const cle = normaliser(e);
    if (cle && !vues.has(cle)) vues.set(cle, e);
  }
  return [...vues.values()];
}

/** Retire les vides et les doublons ; rien ne reste : undefined. */
export function normaliserFiltres(f: Filtres): Filtres | undefined {
  const resultat: Filtres = {};
  const groupes = [...new Set(f.groupes)];
  const priorites = PRIORITES.filter((p) => f.priorites?.includes(p));
  const echeances = ECHEANCES.filter((e) => f.echeances?.includes(e));
  const natures = NATURES.filter((n) => f.natures?.includes(n));
  const etiquettes = etiquettesUniques(f.etiquettes ?? []);
  if (groupes.length) resultat.groupes = groupes;
  if (f.sansResponsable) resultat.sansResponsable = true;
  if (priorites.length) resultat.priorites = priorites;
  if (echeances.length) resultat.echeances = echeances;
  if (natures.length) resultat.natures = natures;
  if (etiquettes.length) resultat.etiquettes = etiquettes;
  return Object.keys(resultat).length ? resultat : undefined;
}

/** La vue avec ces critères ; la clé `filtres` est absente s'il n'y en a pas. */
export function avecFiltres(vue: Vue, f: Filtres): Vue {
  const { filtres: _anciens, ...reste } = vue;
  const filtres = normaliserFiltres(f);
  return filtres ? { ...reste, filtres } : reste;
}

/**
 * Pose les personnes choisies. Un groupe seul va dans `groupe`, que la 1.8.1
 * sait lire ; toute autre combinaison cumule `membres` et `filtres.groupes`.
 */
export function poserPersonnes(vue: Vue, p: Personnes): Vue {
  const seul = p.groupes.length === 1 && !p.membres.length && !p.sansResponsable;
  return avecFiltres(
    {
      ...vue,
      groupe: seul ? p.groupes[0] : null,
      membres: p.membres.length ? [...p.membres] : null,
    },
    {
      ...vue.filtres,
      groupes: seul ? [] : p.groupes,
      sansResponsable: p.sansResponsable || undefined,
    },
  );
}

/** Membres des couloirs : ceux choisis et ceux des groupes choisis ; null : tous. */
export function membresAffiches(vue: Vue, etat: EtatTableau): string[] | null {
  const { membres, groupes } = lirePersonnes(vue);
  if (!membres.length && !groupes.length) return null;
  return [...new Set([...membres, ...groupes.flatMap((id) => etat.groupes.get(id)?.membres ?? [])])];
}

/** La même vue sans aucun filtre : type, regroupement, projet ou personnes affichés restent. */
export function vueSansFiltres(vue: Vue): Vue {
  const { filtres: _filtres, ...reste } = vue;
  return {
    ...reste,
    projets: vue.type === "projet" ? vue.projets : null,
    ...(vue.type === "personne" ? {} : { membres: null, groupe: null }),
    recherche: "",
  };
}

/** Une valeur par filtre posé, dans l'ordre des critères. */
export function filtresActifs(vue: Vue): FiltreActif[] {
  const f = vue.filtres ?? {};
  const actifs: FiltreActif[] = [];
  const ajouter = (critere: CritereFiltre, valeurs: readonly string[] | null | undefined) => {
    for (const valeur of valeurs ?? []) actifs.push({ critere, valeur });
  };
  if (vue.type !== "projet") ajouter("projet", vue.projets);
  if (vue.type !== "personne") {
    const p = lirePersonnes(vue);
    ajouter("groupe", p.groupes);
    ajouter("membre", p.membres);
    if (p.sansResponsable) ajouter("sansResponsable", [""]);
  }
  ajouter("priorite", f.priorites);
  ajouter("echeance", f.echeances);
  ajouter("nature", f.natures);
  ajouter("etiquette", f.etiquettes);
  if (normaliser(vue.recherche)) ajouter("mot", [vue.recherche.trim()]);
  return actifs;
}

/**
 * « Tout effacer » : l'action à envoyer, ou null sans filtre actif. Le mot
 * seul passe par l'action « mot », qui ne quitte pas la vue enregistrée.
 */
export function actionEffacer(
  vue: Vue,
): { type: "vue"; vue: Vue } | { type: "mot"; recherche: string } | null {
  const actifs = filtresActifs(vue);
  if (!actifs.length) return null;
  if (actifs.every((f) => f.critere === "mot")) return { type: "mot", recherche: "" };
  return { type: "vue", vue: vueSansFiltres(vue) };
}

const cleFiltre = (f: FiltreActif) =>
  `${f.critere}:${f.critere === "etiquette" ? normaliser(f.valeur) : f.valeur}`;

/** Ce filtre est-il posé ? (étiquettes : sans tenir compte de la casse ni des accents) */
export function estActif(actifs: readonly FiltreActif[], f: FiltreActif): boolean {
  return actifs.some((a) => cleFiltre(a) === cleFiltre(f));
}

/**
 * Ajoute ou retire une valeur. La liste n'est pas réduite aux éléments
 * proposés : un projet archivé déjà choisi reste.
 */
export function basculerFiltre(vue: Vue, f: FiltreActif): Vue {
  const filtres = vue.filtres ?? {};
  switch (f.critere) {
    case "projet": {
      const projets = bascule(vue.projets ?? [], f.valeur);
      return { ...vue, projets: projets.length ? projets : null };
    }
    case "membre":
    case "groupe":
    case "sansResponsable": {
      const p = lirePersonnes(vue);
      if (f.critere === "membre") p.membres = bascule(p.membres, f.valeur);
      else if (f.critere === "groupe") p.groupes = bascule(p.groupes, f.valeur);
      else p.sansResponsable = !p.sansResponsable;
      return poserPersonnes(vue, p);
    }
    case "priorite":
      return avecFiltres(vue, { ...filtres, priorites: bascule(filtres.priorites ?? [], f.valeur as Priorite) });
    case "echeance":
      return avecFiltres(vue, { ...filtres, echeances: bascule(filtres.echeances ?? [], f.valeur as FiltreEcheance) });
    case "nature":
      return avecFiltres(vue, { ...filtres, natures: bascule(filtres.natures ?? [], f.valeur as Nature) });
    case "etiquette": {
      const actuelles = filtres.etiquettes ?? [];
      const cle = normaliser(f.valeur);
      const reste = actuelles.filter((e) => normaliser(e) !== cle);
      return avecFiltres(vue, {
        ...filtres,
        etiquettes: reste.length < actuelles.length ? reste : [...actuelles, f.valeur],
      });
    }
    case "mot":
      return { ...vue, recherche: vue.recherche.trim() === f.valeur ? "" : f.valeur };
  }
}

/** Retire une valeur ; sans effet si elle n'est pas posée. */
export function retirerFiltre(vue: Vue, f: FiltreActif): Vue {
  return estActif(filtresActifs(vue), f) ? basculerFiltre(vue, f) : vue;
}

/** Nom affiché d'un filtre (« Maison (archivé) » pour un élément archivé). */
export function libelleFiltre(f: FiltreActif, etat: EtatTableau): string {
  const nommer = (nom: string | undefined, archive: boolean | undefined) =>
    nom === undefined ? f.valeur : archive ? textes.archives.mention(nom) : nom;
  switch (f.critere) {
    case "projet": {
      const p = etat.projets.get(f.valeur);
      return nommer(p?.nom, p?.archive);
    }
    case "membre": {
      const m = etat.membres.get(f.valeur);
      return nommer(m?.prenom, m?.archive);
    }
    case "groupe": {
      const g = etat.groupes.get(f.valeur);
      return nommer(g?.nom, g?.archive);
    }
    case "sansResponsable":
      return textes.personne.sansResponsable;
    case "priorite":
      return textes.apercu.priorites[f.valeur as Priorite];
    case "echeance":
      return textes.filtrer.echeances[f.valeur as FiltreEcheance];
    case "nature":
      return textes.natures[f.valeur as Nature];
    case "etiquette":
      return f.valeur;
    case "mot":
      return textes.filtrer.motPuce(f.valeur);
  }
}

/** Étiquettes des tickets de la vue sans filtres, plus celles déjà choisies, triées. */
export function etiquettesProposees(vue: Vue, etat: EtatTableau, maintenant: Date): string[] {
  const portees = filtrer(etat, vueSansFiltres(vue), maintenant).flatMap((t) => t.etiquettes);
  return etiquettesUniques([...portees, ...(vue.filtres?.etiquettes ?? [])]).sort((a, b) =>
    normaliser(a).localeCompare(normaliser(b)),
  );
}

export interface EcranTaches {
  /** Colonnes que l'écran peut montrer. */
  statuts: readonly Statut[];
  etroit: boolean;
}

/**
 * Parmi des tickets de la vue, ceux que l'écran peut montrer, « À prendre »
 * compris. Au bureau, la vue par personne n'a ni couloir de groupe ni « Sans
 * responsable » : un ticket de groupe fait n'y est nulle part.
 */
export function tachesMontrees(
  etat: EtatTableau,
  vue: Vue,
  tickets: readonly Ticket[],
  ecran: EcranTaches,
): Ticket[] {
  const liste = tickets.filter((t) => ecran.statuts.includes(t.statut));
  if (ecran.etroit || vue.type !== "personne") return liste;
  const montrees = new Set<string>();
  for (const id of selection(vue, etat) ?? etat.membres.keys()) {
    for (const t of ticketsDuMembre(liste, id)) montrees.add(t.id);
  }
  for (const bloc of blocsAPrendre(etat, vue, liste)) for (const t of bloc.tickets) montrees.add(t.id);
  return liste.filter((t) => montrees.has(t.id));
}

export function compterTaches(
  etat: EtatTableau,
  vue: Vue,
  tickets: readonly Ticket[],
  ecran: EcranTaches,
): number {
  return tachesMontrees(etat, vue, tickets, ecran).length;
}

/** Où en est un ticket dans la vue : montré, masqué par les filtres, ou hors de la vue. */
export function presence(
  etat: EtatTableau,
  vue: Vue,
  ticketId: string,
  maintenant: Date,
  ecran: EcranTaches,
): "montre" | "masque" | "absent" {
  const dans = (v: Vue) =>
    tachesMontrees(etat, v, filtrer(etat, v, maintenant), ecran).some((t) => t.id === ticketId);
  if (dans(vue)) return "montre";
  return dans(vueSansFiltres(vue)) ? "masque" : "absent";
}

/**
 * Retire des filtres les projets, membres et groupes supprimés (les archivés
 * restent). Rend le même objet si rien ne change.
 */
export function nettoyerFiltres(vue: Vue, etat: EtatTableau): Vue {
  const connu = (f: FiltreActif) =>
    f.critere === "projet"
      ? etat.projets.has(f.valeur)
      : f.critere === "membre"
        ? etat.membres.has(f.valeur)
        : f.critere === "groupe"
          ? etat.groupes.has(f.valeur)
          : true;
  return filtresActifs(vue)
    .filter((f) => !connu(f))
    .reduce(retirerFiltre, vue);
}

/**
 * Filtres d'une vue enregistrée, lus valeur par valeur : ce qui est illisible
 * est ignoré, sans perdre le reste. Dans la vue par personne, les personnes
 * ne sont pas un filtre : elles agiraient sans être visibles.
 */
export function lireFiltres(v: unknown, type: TypeVue): Filtres | undefined {
  if (!v || typeof v !== "object") return undefined;
  const o = v as Record<string, unknown>;
  const liste = (x: unknown): string[] =>
    Array.isArray(x) ? x.filter((e): e is string => typeof e === "string" && e.trim() !== "") : [];
  const personnes = type !== "personne";
  return normaliserFiltres({
    groupes: personnes ? liste(o.groupes) : [],
    sansResponsable: personnes && o.sansResponsable === true ? true : undefined,
    priorites: liste(o.priorites) as Priorite[],
    echeances: liste(o.echeances) as FiltreEcheance[],
    natures: liste(o.natures) as Nature[],
    etiquettes: liste(o.etiquettes),
  });
}
