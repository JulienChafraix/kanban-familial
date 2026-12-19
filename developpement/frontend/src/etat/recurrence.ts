/**
 * Formulaire « Répéter » de la fiche (lot P3-a, 3.10) : fonctions pures.
 *
 * Le brouillon décrit la règle comme le formulaire la montre (fréquence,
 * jours, qui, fin) ; il se traduit en RRULE RFC 5545 et en champs des
 * commandes recurrence/*. Les **dates** ne sont jamais calculées ici : elles
 * viennent du serveur (recurrence/apercu), seule source des dates (R2).
 */
import type { MessageErreur } from "../api/erreurs.ts";
import { champsErreur, codeErreur, texteServeur, traduireErreur } from "../api/erreurs.ts";
import { ERR_CONNECTION_LOST } from "../api/connexion.ts";
import type {
  ApercuRecurrence,
  Apparition,
  BaseRecurrence,
  ModeleRecurrence,
  ModeQui,
  OccurrencePrevue,
  Recurrence,
  SiDepassee,
  Ticket,
  TypeFin,
} from "../api/types.ts";
import { textes } from "../textes.ts";
import type { Brouillon, ErreursFiche } from "./fiche.ts";
import { brouillonNouveau, CORRESPONDANCE_CHAMPS } from "./fiche.ts";
import type { EtatTableau } from "./tableau.ts";
import { formatDate, lireDate } from "./temps.ts";

export type Frequence = "une_fois" | "jour" | "semaine" | "mois";
export const FREQUENCES: readonly Frequence[] = ["une_fois", "jour", "semaine", "mois"];
export const BASES: readonly BaseRecurrence[] = ["dates_fixes", "apres_fin"];
export const MODES: readonly ModeQui[] = ["tour_de_role", "ensemble", "premier"];
/** Quand naît la carte suivante (lot P3-d) : le jour prévu, par défaut. */
export const APPARITIONS: readonly Apparition[] = ["le_jour_meme", "des_que_faite"];
/** Que devient une carte pas faite à temps (lot P3-j) : elle reste, par défaut. */
export const SI_DEPASSEE: readonly SiDepassee[] = ["garder", "retirer"];
export const FINS: readonly TypeFin[] = ["jamais", "le", "apres"];

export const INTERVALLE_MAX = 99;
export const FOIS_MAX = 999;
/** Jour du mois proposé : 1 à 28, ou -1 (le dernier jour). */
export const JOUR_MOIS_MAX = 28;
/** Délai avant de relire l'aperçu après un changement du formulaire (ms). */
export const DELAI_APERCU_MS = 300;

const JOURS_RRULE = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"] as const;
const FREQ: Record<Exclude<Frequence, "une_fois">, string> = {
  jour: "DAILY",
  semaine: "WEEKLY",
  mois: "MONTHLY",
};

export interface BrouillonRecurrence {
  /** « Une fois » : pas de répétition. */
  frequence: Frequence;
  base: BaseRecurrence;
  /** Quand naît la carte suivante (lot P3-d). */
  apparition: Apparition;
  intervalle: number;
  /** Jours de la semaine choisis : 0 = lundi … 6 = dimanche, triés. */
  jours: number[];
  /** Jour du mois (1 à 31, ou -1 pour le dernier jour). */
  jourMois: number;
  /** Début (création, conversion) : AAAA-MM-JJ. */
  debut: string;
  /** Heure du modèle (« À faire avant ») : "" ou HH:MM. */
  heure: string;
  /**
   * P3-i : heure d'apparition (« À partir de ») : "" (minuit) ou HH:MM. Gardée
   * en « dès que faite » tant que la fiche est ouverte, mais pas envoyée.
   */
  heureApparition: string;
  /** Que devient une carte pas faite à temps (lot P3-j). */
  siDepassee: SiDepassee;
  mode: ModeQui;
  /** Ordre de la rotation (tour de rôle), membres (ensemble). */
  membres: string[];
  /** Groupe de « le premier qui la prend ». */
  groupe: string | null;
  fin: TypeFin;
  finDate: string;
  finNombre: number;
}

/** Parties du formulaire « Répéter » auxquelles une erreur s'attache. */
export type ChampRepeter =
  | "rythme"
  | "jours"
  | "debut"
  | "heure"
  | "heureApparition"
  | "siDepassee"
  | "qui"
  | "fin";
export type ErreursRepeter = Partial<Record<ChampRepeter, string>>;

/** Lundi = 0 … dimanche = 6, pour une date AAAA-MM-JJ. */
export function jourSemaine(iso: string): number {
  return (lireDate(iso).getDay() + 6) % 7;
}

/** Brouillon par défaut, à partir d'aujourd'hui (AAAA-MM-JJ). */
export function brouillonRecurrenceNouveau(
  aujourdhui: string,
  frequence: Frequence = "une_fois",
): BrouillonRecurrence {
  const jour = aujourdhui ? lireDate(aujourdhui).getDate() : 1;
  return {
    frequence,
    base: "dates_fixes",
    apparition: "le_jour_meme",
    intervalle: 1,
    jours: aujourdhui ? [jourSemaine(aujourdhui)] : [0],
    jourMois: Math.min(jour, JOUR_MOIS_MAX),
    debut: aujourdhui,
    heure: "",
    heureApparition: "",
    siDepassee: "garder",
    mode: "tour_de_role",
    membres: [],
    groupe: null,
    fin: "jamais",
    finDate: "",
    finNombre: 10,
  };
}

/**
 * Choisir une fréquence : depuis « Une fois », les assignés et le groupe de
 * la fiche deviennent la rotation (dans l'ordre de sélection) ou le groupe.
 */
export function choisirFrequence(
  r: BrouillonRecurrence,
  frequence: Frequence,
  fiche?: Pick<Brouillon, "assignes" | "groupe">,
): BrouillonRecurrence {
  if (r.frequence === "une_fois" && frequence !== "une_fois" && fiche) {
    const membres = [...fiche.assignes];
    const groupe = fiche.groupe;
    const mode: ModeQui = !membres.length && groupe ? "premier" : r.mode;
    return { ...r, frequence, intervalle: 1, membres, groupe: groupe ?? r.groupe, mode };
  }
  return { ...r, frequence, intervalle: frequence === r.frequence ? r.intervalle : 1 };
}

/** RRULE canonique (comme le serveur) : INTERVAL seulement au-delà de 1. */
export function versRrule(r: BrouillonRecurrence): string {
  if (r.frequence === "une_fois") return "";
  const parties = [`FREQ=${FREQ[r.frequence]}`];
  if (r.intervalle > 1) parties.push(`INTERVAL=${r.intervalle}`);
  if (r.base === "dates_fixes") {
    if (r.frequence === "semaine" && r.jours.length) {
      parties.push(`BYDAY=${[...r.jours].sort((a, b) => a - b).map((j) => JOURS_RRULE[j]).join(",")}`);
    }
    if (r.frequence === "mois") parties.push(`BYMONTHDAY=${r.jourMois}`);
  }
  return parties.join(";");
}

/** Lecture d'une RRULE (forme canonique du serveur) : fréquence, intervalle, jours. */
export function depuisRrule(
  regle: string,
): Pick<BrouillonRecurrence, "frequence" | "intervalle" | "jours" | "jourMois"> {
  const parties = new Map<string, string>();
  for (const morceau of regle.split(";")) {
    const [cle, valeur] = morceau.split("=");
    if (cle && valeur !== undefined) parties.set(cle.trim().toUpperCase(), valeur.trim().toUpperCase());
  }
  const freq = parties.get("FREQ");
  const frequence: Frequence = freq === "DAILY" ? "jour" : freq === "MONTHLY" ? "mois" : "semaine";
  const intervalle = Number(parties.get("INTERVAL") ?? "1") || 1;
  const jours = (parties.get("BYDAY") ?? "")
    .split(",")
    .map((j) => JOURS_RRULE.indexOf(j as (typeof JOURS_RRULE)[number]))
    .filter((j) => j >= 0)
    .sort((a, b) => a - b);
  const jourMois = Number((parties.get("BYMONTHDAY") ?? "").split(",")[0]) || 1;
  return { frequence, intervalle, jours, jourMois };
}

/** Brouillon d'une règle enregistrée (édition d'une carte récurrente). */
export function brouillonDepuisRegle(r: Recurrence): BrouillonRecurrence {
  const rythme = depuisRrule(r.regle);
  const jours = rythme.jours.length ? rythme.jours : [jourSemaine(r.debut)];
  return {
    ...rythme,
    jours,
    jourMois: rythme.frequence === "mois" && r.base === "dates_fixes" ? rythme.jourMois : Math.min(lireDate(r.debut).getDate(), JOUR_MOIS_MAX),
    base: r.base,
    apparition: r.apparition ?? "le_jour_meme",
    debut: r.debut,
    heure: r.modele.heure ?? "",
    heureApparition: r.heure_apparition ?? "",
    siDepassee: siDepasseeDe(r),
    mode: r.qui.mode,
    membres: [...r.qui.membres],
    groupe: r.modele.groupe,
    fin: r.fin.type,
    finDate: r.fin.date ?? "",
    finNombre: r.fin.nombre ?? 10,
  };
}

/** Normalise une RRULE du serveur pour la comparer à celle du brouillon. */
export function normaliserRrule(regle: string, base: BaseRecurrence): string {
  const rythme = depuisRrule(regle);
  return versRrule({ ...brouillonRecurrenceNouveau(""), ...rythme, base });
}

function qui(r: BrouillonRecurrence): { mode: ModeQui; membres: string[] } {
  return { mode: r.mode, membres: r.mode === "premier" ? [] : [...r.membres] };
}

/** La fin seule d'un brouillon (fiche, ou reprise d'une règle terminée). */
export type BrouillonFin = Pick<BrouillonRecurrence, "fin" | "finDate" | "finNombre">;

/** Champ ``fin`` des commandes recurrence/* (sans les valeurs inutiles). */
export function champFin(r: BrouillonFin): { type: TypeFin; date?: string; nombre?: number } {
  if (r.fin === "le") return { type: "le", date: r.finDate };
  if (r.fin === "apres") return { type: "apres", nombre: r.finNombre };
  return { type: "jamais" };
}

const fin = champFin;

/** Fin d'une règle enregistrée, comme la fiche la montre. */
export function brouillonFin(regle: Recurrence): BrouillonFin {
  return { fin: regle.fin.type, finDate: regle.fin.date ?? "", finNombre: regle.fin.nombre ?? 10 };
}

/** La fin du brouillon diffère de celle de la règle enregistrée. */
export function finChangee(regle: Recurrence, r: BrouillonFin): boolean {
  return JSON.stringify(champFin(r)) !== JSON.stringify(champFin(brouillonFin(regle)));
}

/** Contrôles évidents de la fin (les mêmes dans la fiche et à la reprise). */
export function validerFin(r: BrouillonFin): string | undefined {
  const t = textes.recurrence.erreurs;
  if (r.fin === "le" && !r.finDate) return t.finDate;
  if (r.fin === "apres" && (!Number.isInteger(r.finNombre) || r.finNombre < 1 || r.finNombre > FOIS_MAX)) {
    return t.finNombre;
  }
  return undefined;
}

/**
 * La RRULE ou la base a changé : seul cas où le serveur, en recalculant, donne
 * une nouvelle date à la carte. Le début n'y change rien (et la fiche d'une
 * règle enregistrée ne le propose pas).
 */
export function datesChangent(regle: Recurrence, r: BrouillonRecurrence): boolean {
  return r.base !== regle.base || versRrule(r) !== normaliserRrule(regle.regle, regle.base);
}

/** Le rythme ou « qui » a changé par rapport à la règle enregistrée. */
export function rythmeChange(regle: Recurrence, r: BrouillonRecurrence): boolean {
  return (
    datesChangent(regle, r) ||
    JSON.stringify(qui(r)) !== JSON.stringify({ mode: regle.qui.mode, membres: regle.qui.mode === "premier" ? [] : regle.qui.membres }) ||
    (r.mode === "premier" && r.groupe !== regle.modele.groupe)
  );
}

// ---------------------------------------------------------------------------
// Modèle de ticket

/** Champs de la fiche partagés avec le modèle (3.10.2 c). */
export const CHAMPS_PARTAGES = [
  "titre",
  "picto",
  "projet",
  "nature",
  "description",
  "etiquettes",
  "priorite",
] as const;

/**
 * P3-i (Q5) : brouillon de la fiche d'une règle ouverte sans carte, depuis
 * son modèle. Une nature absente du modèle (celle du projet) reste non
 * choisie : modeleDepuisFiche la renvoie nulle si le parent n'y touche pas.
 */
export function brouillonDepuisModele(regle: Recurrence, etat: EtatTableau): Brouillon {
  const m = regle.modele;
  const b = brouillonNouveau(etat, "a_faire", m.projet);
  return {
    ...b,
    titre: m.titre,
    description: m.description,
    priorite: m.priorite,
    etiquettes: [...m.etiquettes],
    picto: m.picto,
    nature: m.nature ?? b.nature,
    natureTouchee: m.nature !== null,
  };
}

/** Modèle d'une nouvelle règle : les champs de la fiche et l'heure. */
export function modeleDepuisFiche(b: Brouillon, r: BrouillonRecurrence): ModeleRecurrence {
  return {
    titre: b.titre.trim(),
    projet: b.projet,
    description: b.description,
    priorite: b.priorite,
    etiquettes: [...b.etiquettes],
    groupe: r.mode === "premier" ? r.groupe : null,
    heure: r.heure || null,
    picto: b.picto,
    nature: b.natureTouchee ? b.nature : null,
  };
}

/**
 * Modèle d'une règle modifiée depuis la fiche d'une de ses cartes : un champ
 * partagé changé dans la fiche (par rapport à la carte à l'ouverture) passe
 * au modèle ; les autres gardent la valeur du modèle.
 */
export function modeleEdite(
  modele: ModeleRecurrence,
  origine: Ticket,
  b: Brouillon,
  r: BrouillonRecurrence,
): ModeleRecurrence {
  const titre = b.titre.trim();
  const change = (a: unknown, c: unknown) => JSON.stringify(a) !== JSON.stringify(c);
  return {
    titre: titre !== origine.titre ? titre : modele.titre,
    projet: b.projet !== origine.projet ? b.projet : modele.projet,
    description: b.description !== origine.description ? b.description : modele.description,
    priorite: b.priorite !== origine.priorite ? b.priorite : modele.priorite,
    etiquettes: change(b.etiquettes, origine.etiquettes) ? [...b.etiquettes] : [...modele.etiquettes],
    groupe: r.mode === "premier" ? r.groupe : null,
    heure: r.heure || null,
    picto: b.picto !== origine.picto ? b.picto : modele.picto,
    nature: b.nature !== origine.nature ? b.nature : modele.nature,
  };
}

/**
 * P3-i : l'heure d'apparition envoyée au serveur : seulement en « le jour
 * prévu » et si elle est saisie ; sinon null (H1 : « dès que faite » l'efface).
 */
export function heureApparitionEnvoyee(r: Pick<BrouillonRecurrence, "apparition" | "heureApparition">): string | null {
  return r.apparition === "le_jour_meme" && r.heureApparition ? r.heureApparition : null;
}

/** Champs de recurrence/creer (sans ticket_id ni version). */
export function champsCreationRegle(
  r: BrouillonRecurrence,
  modele: ModeleRecurrence,
): Record<string, unknown> {
  const champs: Record<string, unknown> = {
    regle: versRrule(r),
    base: r.base,
    apparition: r.apparition,
    qui: qui(r),
    modele,
  };
  if (r.debut) champs.debut = r.debut;
  if (r.fin !== "jamais") champs.fin = fin(r);
  const heureApparition = heureApparitionEnvoyee(r);
  if (heureApparition) champs.heure_apparition = heureApparition;
  if (r.siDepassee !== "garder") champs.si_depassee = r.siDepassee;
  return champs;
}

/**
 * Champs de recurrence/modifier : ce qui a changé par rapport à la règle
 * enregistrée (``qui``, ``fin`` et ``modele`` remplacés en entier). Objet
 * vide : rien à envoyer.
 */
export function differenceRegle(
  regle: Recurrence,
  r: BrouillonRecurrence,
  modele: ModeleRecurrence,
): Record<string, unknown> {
  const d: Record<string, unknown> = {};
  const rrule = versRrule(r);
  if (r.base !== regle.base) d.base = r.base;
  if (r.apparition !== (regle.apparition ?? "le_jour_meme")) d.apparition = r.apparition;
  const heureApparition = heureApparitionEnvoyee(r);
  if (heureApparition !== (regle.heure_apparition ?? null)) d.heure_apparition = heureApparition;
  if (r.siDepassee !== siDepasseeDe(regle)) d.si_depassee = r.siDepassee;
  if (r.base !== regle.base || rrule !== normaliserRrule(regle.regle, regle.base)) d.regle = rrule;
  const nouveauQui = qui(r);
  if (JSON.stringify(nouveauQui) !== JSON.stringify({ mode: regle.qui.mode, membres: regle.qui.mode === "premier" ? [] : regle.qui.membres })) {
    d.qui = nouveauQui;
  }
  const nouvelleFin = fin(r);
  const ancienne = fin({
    ...r,
    fin: regle.fin.type,
    finDate: regle.fin.date ?? "",
    finNombre: regle.fin.nombre ?? 0,
  });
  if (JSON.stringify(nouvelleFin) !== JSON.stringify(ancienne)) d.fin = nouvelleFin;
  const normal = (m: ModeleRecurrence) =>
    JSON.stringify([m.titre, m.projet, m.description, m.priorite, m.etiquettes, m.groupe, m.heure, m.picto, m.nature]);
  if (normal(modele) !== normal(regle.modele)) d.modele = modele;
  return d;
}

/**
 * Champs de recurrence/apercu pour un brouillon : création (avec le début)
 * ou édition (avec la règle, dont le serveur reprend les ancres).
 * `recalculer` (édition, relecture P3-d) : la case « Recalculer aussi la
 * prochaine carte » est cochée ; le serveur recale la date attendue comme
 * à l'enregistrement.
 * `retirer` (édition, P3-j) : l'enregistrement retirera la carte en retard ;
 * les dates partent alors de son échéance.
 */
export function champsApercu(
  r: BrouillonRecurrence,
  recurrenceId: string | null,
  nombre = 3,
  recalculer = false,
  retirer = false,
): Record<string, unknown> {
  const champs: Record<string, unknown> = {
    regle: versRrule(r),
    base: r.base,
    qui: qui(r),
    nombre,
  };
  if (recurrenceId) {
    champs.recurrence_id = recurrenceId;
    if (recalculer) champs.recalculer = true;
    if (retirer) champs.si_depassee = "retirer";
  } else if (r.debut) champs.debut = r.debut;
  if (r.fin !== "jamais") champs.fin = fin(r);
  if (r.heure) champs.heure = r.heure;
  const heureApparition = heureApparitionEnvoyee(r);
  if (heureApparition) champs.heure_apparition = heureApparition;
  if (r.mode === "premier" && r.groupe) champs.groupe = r.groupe;
  return champs;
}

// ---------------------------------------------------------------------------
// Validation

/** Contrôles évidents, avant tout appel au serveur (3.10.1). */
export function validerRecurrence(r: BrouillonRecurrence, avecDebut = false): ErreursRepeter {
  const t = textes.recurrence.erreurs;
  const e: ErreursRepeter = {};
  if (r.frequence === "une_fois") return e;
  if (!Number.isInteger(r.intervalle) || r.intervalle < 1 || r.intervalle > INTERVALLE_MAX) {
    e.rythme = t.intervalle;
  }
  if (r.frequence === "semaine" && r.base === "dates_fixes" && !r.jours.length) e.jours = t.jours;
  if (avecDebut && !r.debut) e.debut = t.debut;
  if (r.mode === "premier") {
    if (!r.groupe) e.qui = t.groupe;
  } else if (!r.membres.length) {
    e.qui = t.membres;
  }
  const erreurFin = validerFin(r);
  if (erreurFin) e.fin = erreurFin;
  // P3-i : la carte ne peut pas naître après son échéance (HH:MM se compare
  // comme une chaîne).
  const heureApparition = heureApparitionEnvoyee(r);
  if (heureApparition && r.heure && r.heure < heureApparition) e.heureApparition = t.heureApparition;
  return e;
}

/** Champ du serveur -> partie du formulaire « Répéter ». */
const CORRESPONDANCE_REGLE: Readonly<Record<string, ChampRepeter>> = {
  regle: "rythme",
  base: "rythme",
  debut: "debut",
  qui: "qui",
  "qui.mode": "qui",
  "qui.membres": "qui",
  "modele.groupe": "qui",
  groupe: "qui",
  fin: "fin",
  "fin.type": "fin",
  "fin.date": "fin",
  "fin.nombre": "fin",
  "modele.heure": "heure",
  heure: "heure",
  heure_apparition: "heureApparition",
  si_depassee: "siDepassee",
};

const CODES_GLOBAUX = new Set(["unauthorized", "conflict", "limite_en_cours", "not_found"]);

/**
 * Refus d'une commande recurrence/* : message sous la partie fautive (du
 * formulaire « Répéter » ou de la fiche, pour les champs du modèle), sinon
 * en tête de la fiche.
 */
export function erreursRegleDepuisServeur(erreur: unknown): {
  repeter: ErreursRepeter;
  fiche: ErreursFiche;
  global: MessageErreur | null;
} {
  const code = codeErreur(erreur);
  if (code === ERR_CONNECTION_LOST) {
    return {
      repeter: {},
      fiche: {},
      global: { titre: textes.erreurs.connexionPerdue, texte: textes.fiche.connexionPerdue },
    };
  }
  const message = texteServeur(erreur) ?? textes.erreurs.inattendue;
  const repeter: ErreursRepeter = {};
  const fiche: ErreursFiche = {};
  let inconnu = false;
  if (!CODES_GLOBAUX.has(String(code))) {
    for (const brut of champsErreur(erreur)) {
      const champ = brut.replace(/\[\d+\]/g, "");
      const partie = CORRESPONDANCE_REGLE[champ];
      const champFiche = champ.startsWith("modele.")
        ? CORRESPONDANCE_CHAMPS[champ.slice("modele.".length)]
        : undefined;
      if (partie) repeter[partie] ??= message;
      else if (champFiche) fiche[champFiche] ??= message;
      else inconnu = true;
    }
  }
  const aucun = !Object.keys(repeter).length && !Object.keys(fiche).length;
  return { repeter, fiche, global: aucun || inconnu ? traduireErreur(erreur, false) : null };
}

// ---------------------------------------------------------------------------
// Résumé en clair (3.10.3)

const formatFin = () => formatDate("fin", { day: "numeric", month: "short", year: "numeric" });
const formatPuce = () => formatDate("puce", { weekday: "short", day: "numeric", month: "short" });

/** « A », « A et B », « A, B et C » (règle de la langue courante). */
export function enumerer(noms: readonly string[]): string {
  return textes.grammaire.enumerer(noms);
}

function nomMembre(etat: EtatTableau, id: string): string {
  const m = etat.membres.get(id);
  if (!m) return id;
  return m.archive ? textes.archives.mention(m.prenom) : m.prenom;
}

/** « 20 h », « 7 h 30 » (« 20:00 » en anglais). */
export function heureEnClair(heure: string): string {
  const [h, m] = heure.split(":").map(Number);
  return textes.recurrence.heureEnClair(h ?? 0, m ?? 0);
}

/** « jeu. 3 déc. » (puces de l'aperçu, notifications). */
export function datePuce(iso: string): string {
  return formatPuce().format(lireDate(iso));
}

/** P3-i : « jeu. 10 déc. à 17:30 », ou « jeu. 10 déc. » sans heure d'apparition. */
export function datePrevue(iso: string, heure?: string | null): string {
  return heure ? textes.temps.aHeure(datePuce(iso), heure) : datePuce(iso);
}

/** « Toutes les semaines le lundi et le jeudi, avant 20 h, à tour de rôle : … ». */
export function resumeEnClair(r: BrouillonRecurrence, etat: EtatTableau): string {
  const t = textes.recurrence;
  if (r.frequence === "une_fois") return "";
  const n = r.intervalle;
  let rythme: string;
  if (r.base === "apres_fin") {
    rythme = t.apresFinie(n, r.frequence);
  } else if (r.frequence === "jour") {
    rythme = t.tousLesJours(n);
  } else if (r.frequence === "semaine") {
    rythme = t.rythmeSemaine(
      n,
      [...r.jours].sort((a, b) => a - b).map((j) => t.joursLongs[j] ?? ""),
    );
  } else {
    rythme = t.rythmeMois(n, r.jourMois);
  }
  const heure = r.heure ? t.avant(heureEnClair(r.heure)) : "";
  let quiTexte = "";
  if (r.mode === "premier") {
    if (r.groupe) quiTexte = t.resumePremier(etat.groupes.get(r.groupe)?.nom ?? r.groupe);
  } else if (r.membres.length) {
    const noms = r.membres.map((id) => nomMembre(etat, id));
    quiTexte = r.mode === "tour_de_role" ? t.resumeTour(noms.join(", ")) : t.resumeEnsemble(enumerer(noms));
  }
  let finTexte = "";
  if (r.fin === "le" && r.finDate) finTexte = t.jusquau(formatFin().format(lireDate(r.finDate)));
  if (r.fin === "apres") finTexte = t.nFois(r.finNombre);
  const heureApparition = heureApparitionEnvoyee(r);
  const apparition = heureApparition
    ? t.resumeApparitionA(heureEnClair(heureApparition))
    : t.resumeApparition[r.apparition];
  const depassee = r.siDepassee === "retirer" ? t.resumeRetirer : "";
  return `${rythme}${heure}${quiTexte}${finTexte}${apparition}${depassee}`;
}

/** Brouillon d'une règle enregistrée, pour son résumé (Paramètres). */
export function resumeRegle(regle: Recurrence, etat: EtatTableau): string {
  return resumeEnClair(brouillonDepuisRegle(regle), etat);
}

/** « Enfant 2 », « Enfant 1 et Enfant 2 », « le premier qui la prend ». */
export function quiPrevu(o: OccurrencePrevue, etat: EtatTableau): string {
  if (o.assignes.length) return enumerer(o.assignes.map((id) => nomMembre(etat, id)));
  return o.groupe ? textes.recurrence.premierQuiLaPrend : "";
}

/**
 * « jeu. 3 déc., Enfant 2 » (fiche, aperçu, confirmations), suivi de
 * « (apparaît ce jour-là) » pour une règle « le jour même » (lot P3-d) ;
 * P3-i : « jeu. 3 déc. à 17:30, Enfant 2 » avec une heure d'apparition.
 */
export function prochaineEnClair(
  o: OccurrencePrevue,
  etat: EtatTableau,
  apparition?: Apparition,
  heureApparition?: string | null,
): string {
  const quiTexte = quiPrevu(o, etat);
  const date = datePrevue(o.date, heureApparition);
  const texte = quiTexte ? `${date}, ${quiTexte}` : date;
  return apparition === "le_jour_meme" ? `${texte} ${textes.recurrence.apparaitCeJourLa}` : texte;
}

/** Mode d'apparition d'une règle (absent, serveur 1.0.0 : le jour même). */
export function apparitionDe(regle: Recurrence): Apparition {
  return regle.apparition ?? "le_jour_meme";
}

/** P3-j : « Si elle n'est pas faite à temps ? » (absent, serveur 1.6.0 : elle reste). */
export function siDepasseeDe(regle: Recurrence): SiDepassee {
  return regle.si_depassee ?? "garder";
}

/**
 * P3-j (Q5) : date de la carte en retard que le passage à « Elle disparaît le
 * lendemain » retirerait tout de suite, ou null : règle arrêtée, option déjà
 * choisie, pas de carte ouverte en retard, ou carte rouverte aujourd'hui (elle
 * reste jusqu'à minuit).
 */
export function carteARetirer(regle: Recurrence, etat: EtatTableau, aujourdhui: string): Ticket | null {
  if (!regle.active || siDepasseeDe(regle) === "retirer" || !aujourdhui) return null;
  const carte = carteOuverte(regle, etat);
  if (!carte?.echeance || carte.echeance.date >= aujourdhui) return null;
  return carte.sursis_le && carte.sursis_le >= aujourdhui ? null : carte;
}

/** P3-i : l'heure d'apparition d'une règle « le jour même » (absente : null). */
export function heureApparitionDe(regle: Recurrence): string | null {
  return apparitionDe(regle) === "le_jour_meme" ? (regle.heure_apparition ?? null) : null;
}

/** La règle n'a pas de carte ouverte mais une date attendue (lot P3-d). */
export function regleAttend(regle: Recurrence): boolean {
  return Boolean(regle.active && regle.attendue_le);
}

/**
 * « Prochaine : jeu. 10 déc., Enfant 2 (apparaît ce jour-là) » pour une
 * carte (fiche, aperçu) : sur la carte ouverte, ou (P3-d) sur la dernière
 * carte d'une règle qui attend sa prochaine carte. null : rien à montrer.
 */
export function prochaineDeCarte(
  regle: Recurrence,
  carte: Pick<Ticket, "id" | "occurrence">,
  apercu: ApercuRecurrence | null,
  etat: EtatTableau,
): string | null {
  const o = apercu?.prochaines[0];
  if (!regle.active || !o) return null;
  const ouverte = apercu.carte_ouverte === carte.id;
  const attendue = Boolean(o.attendue) && carte.occurrence === regle.derniere_occurrence;
  if (!ouverte && !attendue) return null;
  const t = textes.recurrence;
  const texte = t.prochaine(datePrevue(o.date, heureApparitionDe(regle)), quiPrevu(o, etat));
  return apparitionDe(regle) === "le_jour_meme" ? `${texte} ${t.apparaitCeJourLa}` : texte;
}

/** Échange de deux membres de la rotation (« Avancer », « Reculer »). */
export function deplacerMembre(membres: readonly string[], id: string, pas: -1 | 1): string[] {
  const liste = [...membres];
  const i = liste.indexOf(id);
  const j = i + pas;
  if (i < 0 || j < 0 || j >= liste.length) return liste;
  [liste[i], liste[j]] = [liste[j] as string, liste[i] as string];
  return liste;
}

/** Ajoute (en fin de rotation) ou retire un membre. */
export function basculerMembre(membres: readonly string[], id: string): string[] {
  return membres.includes(id) ? membres.filter((m) => m !== id) : [...membres, id];
}

/** La carte ouverte d'une règle : sa dernière carte, ni faite ni archivée. */
export function carteOuverte(regle: Recurrence, etat: EtatTableau): Ticket | undefined {
  for (const t of etat.tickets.values()) {
    if (t.recurrence_id === regle.id && t.occurrence === regle.derniere_occurrence && t.statut !== "fait") {
      return t;
    }
  }
  return undefined;
}
