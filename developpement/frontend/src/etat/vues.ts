/**
 * Les vues (analyse, section 5) : la même vue avec deux réglages, quels
 * tickets (les filtres) et comment les ranger (le regroupement). Fonctions
 * pures, sans DOM.
 */
import type {
  Groupe,
  Membre,
  Moi,
  Projet,
  Reglages,
  Statut,
  Ticket,
} from "../api/types.ts";
import { STATUTS } from "../api/types.ts";
import { textes } from "../textes.ts";
import type { Acteur } from "./droits.ts";
import { nombreEnCours } from "./droits.ts";
import type { FiltreEcheance, Filtres, Personnes } from "./filtres.ts";
import type { EtatTableau } from "./tableau.ts";
import { trierTickets } from "./tableau.ts";
import { dateLocaleISO, ecartJours, estEnRetard, faitTropAncien } from "./temps.ts";

export type TypeVue = "globale" | "projet" | "personne";
export type Regroupement = "aucun" | "projet" | "personne";

export interface Vue {
  type: TypeVue;
  /** null = tous les projets. */
  projets: string[] | null;
  /** null = tout le monde. */
  membres: string[] | null;
  /** Groupe choisi (prime sur membres). */
  groupe: string | null;
  regroupement: Regroupement;
  /** Mot cherché (titre et étiquettes), jamais enregistré. */
  recherche: string;
  /** P3-l : autres critères ; absent s'il n'y en a aucun. */
  filtres?: Filtres;
}

export const GROUPE_TOUT_LE_MONDE = "tout_le_monde";
export const GROUPE_ENFANTS = "enfants";

export function vueGlobale(): Vue {
  return {
    type: "globale",
    projets: null,
    membres: null,
    groupe: null,
    regroupement: "aucun",
    recherche: "",
  };
}

export function vueProjet(projetId: string | null): Vue {
  return {
    type: "projet",
    projets: projetId ? [projetId] : null,
    membres: null,
    groupe: null,
    regroupement: "personne",
    recherche: "",
  };
}

export function vueMesTaches(membreId: string): Vue {
  return {
    type: "personne",
    projets: null,
    membres: [membreId],
    groupe: null,
    regroupement: "personne",
    recherche: "",
  };
}

export function vueGroupe(groupeId: string | null): Vue {
  return {
    type: "personne",
    projets: null,
    membres: null,
    groupe: groupeId,
    regroupement: "personne",
    recherche: "",
  };
}

export function estMesTaches(vue: Vue, acteur: Acteur): boolean {
  return (
    vue.type === "personne" &&
    vue.groupe === null &&
    acteur.membreId !== null &&
    vue.membres?.length === 1 &&
    vue.membres[0] === acteur.membreId
  );
}

/** Groupe Enfants : « enfants », ou le premier groupe à règle enfant. */
export function groupeEnfants(etat: EtatTableau): Groupe | null {
  return (
    etat.groupes.get(GROUPE_ENFANTS) ??
    [...etat.groupes.values()].find((g) => g.regle_auto === "enfant") ??
    null
  );
}

export type Bandeau = "sans_membre" | "lecture" | null;

/** Vue au démarrage (analyse, 5.5). */
export function vueDeDepart(moi: Moi, etat: EtatTableau): { vue: Vue; bandeau: Bandeau } {
  if (moi.profil === "ecran") {
    return { vue: vueGroupe(groupeEnfants(etat)?.id ?? null), bandeau: null };
  }
  if ((moi.profil === "parent" || moi.profil === "enfant") && moi.membre_id) {
    return { vue: vueMesTaches(moi.membre_id), bandeau: null };
  }
  if (moi.profil === "parent") return { vue: vueGlobale(), bandeau: "sans_membre" };
  return { vue: vueGlobale(), bandeau: "lecture" };
}

/** Tickets affichables : sans les faits plus anciens que le réglage (CA27). */
export function ticketsVisibles(etat: EtatTableau, maintenant: Date): Ticket[] {
  const { archiver_fait, archiver_fait_apres_jours } = etat.reglages;
  return [...etat.tickets.values()].filter(
    (t) => !faitTropAncien(t, maintenant, archiver_fait, archiver_fait_apres_jours),
  );
}

/** Minuscules sans accents (recherche). */
export function normaliser(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

/** Le ticket concerne-t-il l'un des membres de S ? (analyse, 5.1) */
export function concerne(t: Ticket, S: ReadonlySet<string>, etat: EtatTableau): boolean {
  if (t.assignes.some((m) => S.has(m))) return true;
  if (t.assignes.length === 0) {
    if (t.groupe) {
      const groupe = etat.groupes.get(t.groupe);
      if (groupe?.membres.some((m) => S.has(m))) return true;
    }
    if (t.statut === "idee" && t.cree_par && S.has(t.cree_par)) return true;
  }
  return false;
}

/** Membres sélectionnés par la vue (null = tout le monde). */
export function selection(vue: Vue, etat: EtatTableau): string[] | null {
  if (vue.groupe) return [...(etat.groupes.get(vue.groupe)?.membres ?? [])];
  return vue.membres;
}

/** P3-l : personnes choisies par la vue (un groupe seul est dans `groupe`, qui prime). */
export function lirePersonnes(vue: Vue): Personnes {
  return {
    membres: vue.groupe ? [] : [...(vue.membres ?? [])],
    groupes: [...(vue.groupe ? [vue.groupe] : []), ...(vue.filtres?.groupes ?? [])],
    sansResponsable: vue.filtres?.sansResponsable === true,
  };
}

/** P3-l : ni assigné, ni groupe, ni idée rangée chez son auteur (couloir « Sans responsable »). */
function sansResponsable(t: Ticket, etat: EtatTableau): boolean {
  if (t.assignes.length || t.groupe) return false;
  return !(t.statut === "idee" && t.cree_par && etat.membres.has(t.cree_par));
}

function repondEcheance(t: Ticket, choix: FiltreEcheance, maintenant: Date): boolean {
  if (choix === "sans_date") return !t.echeance;
  if (!t.echeance) return false;
  if (choix === "en_retard") return estEnRetard(t, maintenant);
  const ecart = ecartJours(dateLocaleISO(maintenant), t.echeance.date);
  return choix === "aujourdhui" ? ecart === 0 : ecart >= 0 && ecart <= 7;
}

/** P3-l : projets, mot et autres critères de la vue, sans les personnes. */
export function passeCriteres(vue: Vue, maintenant: Date): (t: Ticket) => boolean {
  const projets = vue.projets ? new Set(vue.projets) : null;
  const q = normaliser(vue.recherche);
  const f = vue.filtres ?? {};
  const etiquettes = f.etiquettes ? new Set(f.etiquettes.map(normaliser)) : null;
  return (t) =>
    (!projets || projets.has(t.projet)) &&
    (!q || normaliser([t.titre, ...t.etiquettes].join(" ")).includes(q)) &&
    (!f.priorites || f.priorites.includes(t.priorite)) &&
    (!f.echeances || f.echeances.some((e) => repondEcheance(t, e, maintenant))) &&
    (!f.natures || f.natures.includes(t.nature)) &&
    (!etiquettes || t.etiquettes.some((e) => etiquettes.has(normaliser(e))));
}

/** Tickets de la vue : faits masqués, personnes, projets, recherche, critères. */
export function filtrer(etat: EtatTableau, vue: Vue, maintenant: Date): Ticket[] {
  let tickets = ticketsVisibles(etat, maintenant).filter(passeCriteres(vue, maintenant));
  const S = selection(vue, etat);
  if (vue.type !== "personne" && (vue.filtres?.groupes || vue.filtres?.sansResponsable)) {
    // P3-l : personnes cumulées, le ticket répond à l'un des choix.
    const p = lirePersonnes(vue);
    const groupes = new Set(p.groupes);
    const ensemble = new Set([...p.membres, ...p.groupes.flatMap((id) => etat.groupes.get(id)?.membres ?? [])]);
    tickets = tickets.filter(
      (t) =>
        concerne(t, ensemble, etat) ||
        (t.groupe !== null && groupes.has(t.groupe)) ||
        (p.sansResponsable && sansResponsable(t, etat)),
    );
  } else if (S) {
    const ensemble = new Set(S);
    tickets = tickets.filter(
      (t) => concerne(t, ensemble, etat) || (vue.groupe !== null && t.groupe === vue.groupe),
    );
  }
  return tickets;
}

/** Tickets rangés par colonne, triés. */
export function parStatut(tickets: readonly Ticket[]): Record<Statut, Ticket[]> {
  const resultat = Object.fromEntries(STATUTS.map((s) => [s, [] as Ticket[]])) as Record<
    Statut,
    Ticket[]
  >;
  for (const t of trierTickets(tickets)) resultat[t.statut].push(t);
  return resultat;
}

export interface Couloir {
  cle: string;
  type: "projet" | "membre" | "groupe" | "sans";
  titre: string;
  membre?: Membre;
  projet?: Projet;
  groupe?: Groupe;
  archive?: boolean;
  tickets: Ticket[];
}

/** Un couloir par projet (ordre de l'instantané) ; les couloirs vides sont masqués. */
export function couloirsParProjet(tickets: readonly Ticket[], etat: EtatTableau): Couloir[] {
  const couloirs: Couloir[] = [];
  const places = new Set<string>();
  for (const projet of etat.projets.values()) {
    const siens = tickets.filter((t) => t.projet === projet.id);
    siens.forEach((t) => places.add(t.id));
    if (siens.length === 0) continue;
    couloirs.push({
      cle: `projet:${projet.id}`,
      type: "projet",
      titre: projet.nom,
      projet,
      archive: projet.archive,
      tickets: trierTickets(siens),
    });
  }
  const reste = tickets.filter((t) => !places.has(t.id));
  if (reste.length) {
    couloirs.push({
      cle: "projet:?",
      type: "sans",
      titre: textes.carte.projetInconnu,
      tickets: trierTickets(reste),
    });
  }
  return couloirs;
}

/** Tickets du couloir d'un membre : assigné, ou idée sans assigné dont il est l'auteur. */
export function ticketsDuMembre(tickets: readonly Ticket[], membreId: string): Ticket[] {
  return tickets.filter(
    (t) =>
      t.assignes.includes(membreId) ||
      (t.statut === "idee" && t.assignes.length === 0 && t.cree_par === membreId),
  );
}

export interface OptionsCouloirsPersonne {
  /** Membres affichés (null = tous), dans l'ordre de l'instantané. */
  membres: readonly string[] | null;
  /** Garder les couloirs vides (vue par personne). */
  garderVides: boolean;
  /** Couloirs « <groupe> · à prendre » et « Sans responsable ». */
  complets: boolean;
}

/** Couloirs par personne (analyse, 5.2). */
export function couloirsParPersonne(
  tickets: readonly Ticket[],
  etat: EtatTableau,
  options: OptionsCouloirsPersonne,
): Couloir[] {
  const affiches = options.membres ? new Set(options.membres) : null;
  const couloirs: Couloir[] = [];
  const places = new Set<string>();
  for (const membre of etat.membres.values()) {
    if (affiches && !affiches.has(membre.id)) continue;
    const siens = ticketsDuMembre(tickets, membre.id);
    siens.forEach((t) => places.add(t.id));
    // P2-a : un membre archivé n'a de couloir que s'il a des tickets visibles.
    if (siens.length === 0 && (!options.garderVides || membre.archive)) continue;
    couloirs.push({
      cle: `membre:${membre.id}`,
      type: "membre",
      titre: membre.archive ? textes.archives.mention(membre.prenom) : membre.prenom,
      membre,
      tickets: trierTickets(siens),
    });
  }
  if (!options.complets) return couloirs;
  const parGroupe = new Map<string, Ticket[]>();
  for (const t of tickets) {
    if (places.has(t.id) || t.assignes.length > 0 || !t.groupe || t.statut === "idee") {
      continue;
    }
    parGroupe.set(t.groupe, [...(parGroupe.get(t.groupe) ?? []), t]);
    places.add(t.id);
  }
  const ordreGroupes = [
    ...[...etat.groupes.keys()].filter((id) => parGroupe.has(id)),
    ...[...parGroupe.keys()].filter((id) => !etat.groupes.has(id)),
  ];
  for (const id of ordreGroupes) {
    const groupe = etat.groupes.get(id);
    const nom = groupe?.nom ?? id;
    couloirs.push({
      cle: `groupe:${id}`,
      type: "groupe",
      titre: textes.personne.aPrendreCouloir(nom),
      groupe,
      tickets: trierTickets(parGroupe.get(id) ?? []),
    });
  }
  const reste = tickets.filter((t) => !places.has(t.id));
  if (reste.length) {
    couloirs.push({
      cle: "sans",
      type: "sans",
      titre: textes.personne.sansResponsable,
      tickets: trierTickets(reste),
    });
  }
  return couloirs;
}

/** Tickets à prendre d'un groupe : sans assigné, ni idée ni fait. */
export function aPrendre(tickets: readonly Ticket[], groupeId: string): Ticket[] {
  return trierTickets(
    tickets.filter(
      (t) =>
        t.groupe === groupeId &&
        t.assignes.length === 0 &&
        t.statut !== "idee" &&
        t.statut !== "fait",
    ),
  );
}

/** Blocs « À prendre par le groupe X » de la vue par personne (5.5). */
export function blocsAPrendre(
  etat: EtatTableau,
  vue: Vue,
  visibles: readonly Ticket[],
): { groupe: Groupe; tickets: Ticket[] }[] {
  const S = new Set(selection(vue, etat) ?? [...etat.membres.keys()]);
  const blocs: { groupe: Groupe; tickets: Ticket[] }[] = [];
  for (const groupe of groupesActifs(etat)) {
    const choisi = vue.groupe === groupe.id || groupe.membres.some((m) => S.has(m));
    if (!choisi) continue;
    const tickets = aPrendre(visibles, groupe.id);
    if (tickets.length) blocs.push({ groupe, tickets });
  }
  return blocs;
}

export interface BadgeEnCours {
  n: number;
  limite: number;
  atteint: boolean;
}

/** Badge « N en cours sur L » d'un enfant, si la limite est active. */
export function badgeEnCours(etat: EtatTableau, membreId: string): BadgeEnCours | null {
  const membre = etat.membres.get(membreId);
  if (!membre || membre.role !== "enfant" || !etat.reglages.limite_en_cours_active) {
    return null;
  }
  const n = nombreEnCours(etat, membreId);
  const limite = etat.reglages.limite_en_cours;
  return { n, limite, atteint: n >= limite };
}

const STATUTS_RESUME = ["en_cours", "a_faire", "en_attente"] as const;

/**
 * « 2 en cours · 1 à faire · 1 en attente » pour un membre. P3-c : seules les
 * colonnes `statuts` affichées comptent (la carte) ; toutes par défaut.
 */
export function resumeMembre(
  tickets: readonly Ticket[],
  membreId: string,
  statuts: readonly Statut[] = STATUTS,
): string {
  const siens = tickets.filter((t) => t.assignes.includes(membreId));
  return STATUTS_RESUME.filter((s) => statuts.includes(s))
    .map((s) => textes.personne.resumePartie[s](siens.filter((t) => t.statut === s).length))
    .join(" · ");
}

/**
 * Tâches d'un enfant pour « Qui es-tu ? » : à faire et en cours, assignées.
 * `tickets` : ceux à compter (la carte : ses projets, P3-c) ; tous ceux de l'état par défaut.
 */
export function nombreTaches(etat: EtatTableau, membreId: string, tickets: Iterable<Ticket> = etat.tickets.values()): number {
  let n = 0;
  for (const t of tickets) {
    if ((t.statut === "a_faire" || t.statut === "en_cours") && t.assignes.includes(membreId)) {
      n += 1;
    }
  }
  return n;
}

export interface StatsProjet {
  /** Tickets visibles hors idées (T). */
  total: number;
  idees: number;
  faits: number;
}

export function statsProjet(tickets: readonly Ticket[]): StatsProjet {
  const horsIdees = tickets.filter((t) => t.statut !== "idee");
  return {
    total: horsIdees.length,
    idees: tickets.length - horsIdees.length,
    faits: horsIdees.filter((t) => t.statut === "fait").length,
  };
}

/** Nombre de tickets ouverts d'un projet (à faire, en cours, en attente). */
export function ticketsOuverts(tickets: readonly Ticket[], projetId: string): number {
  return tickets.filter(
    (t) =>
      t.projet === projetId &&
      (t.statut === "a_faire" || t.statut === "en_cours" || t.statut === "en_attente"),
  ).length;
}

/** « 16 tickets · Fait : 14 derniers jours » */
export function libelleCompteur(n: number, reglages: Reglages): string {
  return textes.compteur(
    n,
    reglages.archiver_fait
      ? textes.faitsRecents(reglages.archiver_fait_apres_jours)
      : textes.faitsTous,
  );
}

/** Projets proposés dans les onglets et les puces : non archivés. */
export function projetsActifs(etat: EtatTableau): Projet[] {
  return [...etat.projets.values()].filter((p) => !p.archive);
}

/** Membres proposés dans les choix (P2-a) : non archivés. */
export function membresActifs(etat: EtatTableau): Membre[] {
  return [...etat.membres.values()].filter((m) => !m.archive);
}

/** Groupes proposés dans les choix (P2-a) : non archivés. */
export function groupesActifs(etat: EtatTableau): Groupe[] {
  return [...etat.groupes.values()].filter((g) => !g.archive);
}

/** Groupes proposés comme filtres : actifs, sauf « Tout le monde ». */
export function groupesFiltres(etat: EtatTableau): Groupe[] {
  return groupesActifs(etat).filter(
    (g) => g.id !== GROUPE_TOUT_LE_MONDE && g.regle_auto !== "tous",
  );
}
