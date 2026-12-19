/**
 * P3-a : tâches récurrentes de la page de démonstration.
 *
 * Un moteur **simplifié**, propre à la démonstration (jour, semaine, mois,
 * intervalle, jours, tour de rôle, fin) : le vrai calcul est celui de
 * l'intégration (recurrence.py, dateutil). Il ne sert qu'à faire vivre la
 * fiche, l'aperçu et les Paramètres sans Home Assistant.
 *
 * P3-d : en « le jour même » (le défaut), une date suivante plus tard
 * qu'aujourd'hui devient la date attendue de la règle (``attendue_le``) et
 * l'aperçu la montre en premier (``attendue``).
 *
 * P3-i : « Fermer les volets » apparaît chaque jour à 17:30
 * (``heure_apparition``) ; le moteur simplifié ignore l'heure pour les dates.
 *
 * P3-j : elle est réglée sur « Elle disparaît le lendemain »
 * (``si_depassee``) ; deux de ses cartes ont déjà été retirées, pas faites.
 * « Vider le compost » (option « Elle reste ») a une carte en retard de la
 * veille, pour montrer l'aide de « Modifier la règle ». Le moteur simplifié ne
 * retire une carte qu'au changement d'option ou à la reprise, jamais à minuit.
 */
import type {
  ApercuRecurrence,
  OccurrencePrevue,
  Recurrence,
  Ticket,
} from "../src/api/types.ts";
import { dateLocaleISO, heureLocale, lireDate } from "../src/etat/temps.ts";
import { CLAIRE, INES, LEA } from "./donnees-demo.ts";

const JOUR = 86_400_000;
const JOURS = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];

export function ajouterJours(iso: string, n: number): string {
  const d = lireDate(iso);
  d.setDate(d.getDate() + n);
  return dateLocaleISO(d);
}

function ajouterMois(iso: string, n: number): string {
  const d = lireDate(iso);
  const jour = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  const dernier = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(jour, dernier));
  return dateLocaleISO(d);
}

const lundi = (d: Date): number => {
  const l = new Date(d);
  l.setDate(l.getDate() - ((l.getDay() + 6) % 7));
  return l.getTime();
};

function lire(regle: string): Map<string, string> {
  return new Map(regle.split(";").map((p) => p.split("=") as [string, string]));
}

function correspond(r: Recurrence, iso: string): boolean {
  const p = lire(r.regle);
  const intervalle = Number(p.get("INTERVAL") ?? "1");
  const d = lireDate(iso);
  const debut = lireDate(r.debut);
  if (iso < r.debut) return false;
  switch (p.get("FREQ")) {
    case "DAILY":
      return Math.round((d.getTime() - debut.getTime()) / JOUR) % intervalle === 0;
    case "WEEKLY": {
      const jours = (p.get("BYDAY") ?? JOURS[(debut.getDay() + 6) % 7]).split(",");
      const semaines = Math.round((lundi(d) - lundi(debut)) / (7 * JOUR));
      return jours.includes(JOURS[(d.getDay() + 6) % 7] ?? "") && semaines % intervalle === 0;
    }
    default: {
      const voulu = Number(p.get("BYMONTHDAY") ?? debut.getDate());
      const dernier = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      const mois = (d.getFullYear() - debut.getFullYear()) * 12 + d.getMonth() - debut.getMonth();
      return (voulu === -1 ? d.getDate() === dernier : d.getDate() === voulu) && mois % intervalle === 0;
    }
  }
}

function passee(iso: string, heure: string | null, maintenant: Date): boolean {
  const aujourdhui = dateLocaleISO(maintenant);
  if (iso !== aujourdhui) return iso < aujourdhui;
  return heure !== null && heureLocale(maintenant) > heure;
}

/** Première date de la règle strictement après ``apres`` et non passée. */
function dateFixeApres(r: Recurrence, apres: string, maintenant: Date): string | null {
  let iso = ajouterJours(apres, 1);
  for (let i = 0; i < 800; i += 1, iso = ajouterJours(iso, 1)) {
    if (correspond(r, iso) && !passee(iso, r.modele.heure, maintenant)) return iso;
  }
  return null;
}

function periode(r: Recurrence, iso: string): string {
  const p = lire(r.regle);
  const n = Number(p.get("INTERVAL") ?? "1");
  if (p.get("FREQ") === "DAILY") return ajouterJours(iso, n);
  if (p.get("FREQ") === "WEEKLY") return ajouterJours(iso, 7 * n);
  return ajouterMois(iso, n);
}

export function premiereDate(r: Recurrence, maintenant: Date): string | null {
  const aujourdhui = dateLocaleISO(maintenant);
  const depart = r.debut > aujourdhui ? r.debut : aujourdhui;
  if (r.base === "apres_fin") {
    return passee(depart, r.modele.heure, maintenant) ? ajouterJours(depart, 1) : depart;
  }
  return dateFixeApres(r, ajouterJours(depart, -1), maintenant);
}

export function dateSuivante(r: Recurrence, ancre: string, base: string, maintenant: Date): string | null {
  if (r.base === "apres_fin") {
    let iso = periode(r, base);
    while (passee(iso, r.modele.heure, maintenant)) iso = periode(r, iso);
    return iso;
  }
  const veille = ajouterJours(dateLocaleISO(maintenant), -1);
  return dateFixeApres(r, ancre > veille ? ancre : veille, maintenant);
}

export function membreSuivant(liste: string[], dernier: string | null): string | null {
  if (!liste.length) return null;
  const i = dernier ? liste.indexOf(dernier) : -1;
  return liste[(i + 1) % liste.length] ?? null;
}

export function quiDe(r: Recurrence, dernier: string | null): [string[], string | null, string | null] {
  if (r.qui.mode === "tour_de_role") {
    const m = membreSuivant(r.qui.membres, dernier);
    return [m ? [m] : [], null, m];
  }
  if (r.qui.mode === "ensemble") return [[...r.qui.membres], null, dernier];
  return [[], r.modele.groupe, dernier];
}

export function finAtteinte(r: Recurrence, numero: number, iso: string | null): boolean {
  if (!iso) return true;
  if (r.fin.type === "apres") return numero > (r.fin.nombre ?? 0);
  if (r.fin.type === "le") return iso > (r.fin.date ?? "");
  return false;
}

/** Les prochaines cartes (comme recurrence/apercu). */
export function prochaines(
  r: Recurrence,
  options: {
    premiere: boolean;
    ancre: string | null;
    dernier: string | null;
    nombre: number;
    /** P3-d : la date attendue, au rang 0. */
    attendue?: string | null;
    /** P3-j : échéance de la carte en retard qui va être retirée. */
    baseApresFin?: string | null;
  },
  maintenant = new Date(),
): OccurrencePrevue[] {
  const resultat: OccurrencePrevue[] = [];
  let numero = r.derniere_occurrence + 1;
  let precedente = options.ancre ?? dateLocaleISO(maintenant);
  let dernier = options.dernier;
  for (let rang = 0; rang < options.nombre; rang += 1) {
    const premiere = rang === 0 && options.premiere;
    const attendue = rang === 0 && options.attendue ? options.attendue : null;
    const base = rang === 0 ? (options.baseApresFin ?? dateLocaleISO(maintenant)) : precedente;
    const iso =
      attendue ?? (premiere ? premiereDate(r, maintenant) : dateSuivante(r, precedente, base, maintenant));
    if (!iso || finAtteinte(r, numero, iso)) break;
    const [assignes, groupe, nouveau] = quiDe(r, dernier);
    dernier = nouveau;
    resultat.push({
      occurrence: numero,
      date: iso,
      heure: r.modele.heure,
      assignes,
      groupe,
      estimee: !attendue && !premiere && r.base === "apres_fin",
      attendue: Boolean(attendue),
    });
    precedente = iso;
    numero += 1;
  }
  return resultat;
}

export function apercuDe(
  r: Recurrence,
  tickets: Iterable<Ticket>,
  nombre: number,
  brouillon: boolean,
): ApercuRecurrence {
  const liste = [...tickets].filter((t) => t.recurrence_id === r.id);
  const derniere = liste.find((t) => t.occurrence === r.derniere_occurrence);
  const ouverte = derniere && !derniere.archive_le && derniere.statut !== "fait" ? derniere : undefined;
  const premiere = r.derniere_occurrence === 0 && !r.attendue_le;
  const echeance = ouverte?.echeance?.date;
  const retiree = r.si_depassee === "retirer" && echeance && echeance < dateLocaleISO(new Date()) ? echeance : null;
  const suivantes = r.active
    ? prochaines(r, {
        premiere,
        ancre: r.derniere_date ?? derniere?.echeance?.date ?? null,
        dernier: r.dernier_membre,
        nombre,
        attendue: r.attendue_le ?? null,
        baseApresFin: retiree,
      })
    : [];
  return {
    prochaines: suivantes,
    terminee: !suivantes.length,
    carte_ouverte: brouillon && r.derniere_occurrence === 0 ? null : (ouverte?.id ?? null),
    nb_faites: brouillon && r.derniere_occurrence === 0 ? null : liste.filter((t) => t.fait_le).length,
    nb_retirees: brouillon && r.derniere_occurrence === 0 ? null : liste.filter((t) => t.retiree).length,
  };
}

// ---------------------------------------------------------------------------
// Données : « Sortir les poubelles » (carte n° 15, déjà faite 14 fois),
// « Changer les draps » (2 semaines après), une règle arrêtée et une terminée ;
// P3-d : « Nourrir le poisson », qui attend sa carte n° 6 (la n° 5 est faite).

function horodatage(decalage: number): string {
  return new Date(Date.now() + decalage * JOUR).toISOString();
}

function regle(champs: Partial<Recurrence> & Pick<Recurrence, "id" | "regle" | "modele">): Recurrence {
  return {
    debut: ajouterJours(dateLocaleISO(new Date()), -60),
    base: "dates_fixes",
    apparition: "le_jour_meme",
    attendue_le: null,
    heure_apparition: null,
    si_depassee: "garder",
    qui: { mode: "tour_de_role", membres: [LEA, INES] },
    fin: { type: "jamais", date: null, nombre: null },
    derniere_occurrence: 0,
    active: true,
    cree_par: CLAIRE,
    cree_le: horodatage(-60),
    maj_le: horodatage(-1),
    version: 1,
    derniere_date: null,
    dernier_membre: null,
    terminee_le: null,
    ...champs,
  };
}

const modele = (titre: string, projet: string, champs: Partial<Recurrence["modele"]> = {}): Recurrence["modele"] => ({
  titre,
  projet,
  description: "",
  priorite: "normale",
  etiquettes: [],
  groupe: null,
  heure: null,
  picto: null,
  nature: null,
  ...champs,
});

function carte(r: Recurrence, numero: number, iso: string, champs: Partial<Ticket>): Ticket {
  return {
    id: `${r.id}-${numero}`,
    titre: r.modele.titre,
    description: r.modele.description,
    projet: r.modele.projet,
    statut: "a_faire",
    assignes: [],
    groupe: null,
    priorite: r.modele.priorite,
    echeance: { date: iso, heure: r.modele.heure },
    etiquettes: [...r.modele.etiquettes],
    attente: null,
    ordre: 50 + numero / 100,
    recurrence_id: r.id,
    occurrence: numero,
    cree_par: null,
    cree_le: horodatage(-3),
    maj_le: horodatage(-3),
    fait_le: null,
    version: 1,
    archive_le: null,
    pris_par: null,
    picto: r.modele.picto,
    nature: r.modele.nature ?? "coup_de_main",
    cree_par_systeme: true,
    ...champs,
  };
}

export function recurrencesDemo(maintenant = new Date()): { regles: Recurrence[]; tickets: Ticket[] } {
  const poubellesBase = regle({
    id: "poubelles",
    regle: "FREQ=WEEKLY;BYDAY=MO,TH",
    modele: modele("Sortir les poubelles", "quotidien", { heure: "20:00", picto: "🗑️", description: "Le bac jaune aussi." }),
  });
  const date15 = premiereDate(poubellesBase, maintenant) ?? dateLocaleISO(maintenant);
  const poubelles: Recurrence = {
    ...poubellesBase,
    derniere_occurrence: 15,
    derniere_date: date15,
    dernier_membre: LEA,
    version: 15,
  };
  const draps = regle({
    id: "draps",
    regle: "FREQ=WEEKLY;INTERVAL=2",
    base: "apres_fin",
    qui: { mode: "ensemble", membres: [LEA, INES] },
    modele: modele("Changer les draps", "maison", { picto: "🛏️" }),
    derniere_occurrence: 3,
    derniere_date: ajouterJours(dateLocaleISO(maintenant), 5),
    version: 3,
  });
  const plantes = regle({
    id: "plantes",
    regle: "FREQ=WEEKLY;BYDAY=WE,SA",
    qui: { mode: "premier", membres: [] },
    modele: modele("Arroser les plantes", "maison", { groupe: "enfants", picto: "🪴" }),
    derniere_occurrence: 8,
    active: false,
    version: 9,
  });
  const piano = regle({
    id: "piano",
    regle: "FREQ=DAILY",
    qui: { mode: "tour_de_role", membres: [LEA] },
    fin: { type: "apres", nombre: 20, date: null },
    modele: modele("Réviser le piano", "ecole", { heure: "18:00", picto: "🎹", nature: "obligatoire" }),
    derniere_occurrence: 20,
    active: false,
    terminee_le: horodatage(-2),
    version: 21,
  });
  // P3-d : chaque semaine, le jour qui tombe dans 3 jours ; la carte n° 5
  // (il y a 4 jours, pour Inès) a été faite hier ; la n° 6 (Léa) attend son jour.
  const aujourdhui = dateLocaleISO(maintenant);
  const attendue = ajouterJours(aujourdhui, 3);
  const date5 = ajouterJours(attendue, -7);
  const poisson = regle({
    id: "poisson",
    regle: `FREQ=WEEKLY;BYDAY=${JOURS[(lireDate(attendue).getDay() + 6) % 7]}`,
    qui: { mode: "tour_de_role", membres: [LEA, INES] },
    modele: modele("Nourrir le poisson", "maison", { picto: "🐟" }),
    derniere_occurrence: 5,
    derniere_date: date5,
    dernier_membre: INES,
    attendue_le: attendue,
    version: 6,
  });
  // P3-i : tous les jours, apparition 17:30, échéance 18:00, Léa puis Inès.
  // Avant 17:30, la carte n° 8 (Léa, faite hier) attend aujourd'hui ;
  // après, la n° 8 est celle d'aujourd'hui, déjà faite, et la n° 9 attend demain.
  const avantHeure = heureLocale(maintenant) < "17:30";
  const date8 = avantHeure ? ajouterJours(aujourdhui, -1) : aujourdhui;
  const volets = regle({
    id: "volets",
    regle: "FREQ=DAILY",
    qui: { mode: "tour_de_role", membres: [LEA, INES] },
    modele: modele("Fermer les volets", "maison", { heure: "18:00", picto: "🪟" }),
    heure_apparition: "17:30",
    si_depassee: "retirer",
    derniere_occurrence: 8,
    derniere_date: date8,
    dernier_membre: LEA,
    attendue_le: ajouterJours(date8, 1),
    version: 9,
  });
  // P3-j : la carte d'hier n'est pas faite, et la suivante l'attend.
  const hier = ajouterJours(aujourdhui, -1);
  const compost = regle({
    id: "compost",
    regle: "FREQ=DAILY",
    qui: { mode: "tour_de_role", membres: [LEA, INES] },
    modele: modele("Vider le compost", "maison", { picto: "🌱" }),
    derniere_occurrence: 4,
    derniere_date: hier,
    dernier_membre: INES,
    version: 4,
  });
  const faite = new Date(maintenant.getTime() - (avantHeure ? JOUR : 0));
  faite.setHours(17, 50, 0, 0);
  const tickets: Ticket[] = [
    carte(poubelles, 15, date15, { assignes: [LEA] }),
    carte(volets, 8, date8, {
      assignes: [LEA],
      statut: "fait",
      fait_le: faite.toISOString(),
      maj_le: faite.toISOString(),
    }),
    // P3-j : deux cartes retirées le lendemain de leur jour, sans être faites.
    ...[6, 7].map((n) =>
      carte(volets, n, ajouterJours(date8, n - 8), {
        assignes: [n % 2 ? INES : LEA],
        archive_le: horodatage(n - 8),
        retiree: true,
      }),
    ),
    carte(draps, 3, draps.derniere_date as string, { assignes: [LEA, INES] }),
    carte(compost, 4, hier, { assignes: [INES] }),
    carte(poisson, 5, date5, { assignes: [INES], statut: "fait", fait_le: horodatage(-1), maj_le: horodatage(-1) }),
  ];
  // Les 14 fois où les poubelles ont déjà été sorties (archivées).
  for (let n = 1; n <= 14; n += 1) {
    tickets.push(
      carte(poubelles, n, ajouterJours(date15, -4 * (15 - n)), {
        statut: "fait",
        fait_le: horodatage(-4 * (15 - n)),
        archive_le: horodatage(-4 * (15 - n) + 1),
        assignes: [n % 2 ? LEA : INES],
      }),
    );
  }
  return { regles: [poubelles, draps, plantes, piano, poisson, volets, compost], tickets };
}
