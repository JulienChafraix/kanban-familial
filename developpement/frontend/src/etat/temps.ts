/**
 * Le temps (analyse, 4.12) : dates locales, retard et formats de la langue
 * courante (P3-f : Intl avec la locale de la langue, textes au dictionnaire).
 *
 * Les échéances sont des dates locales sans fuseau (AAAA-MM-JJ), comparées
 * à la date locale du navigateur : même maison, même fuseau que HA (R10).
 */
import type { Echeance, Ticket } from "../api/types.ts";
import { localeCourante } from "../i18n/langue.ts";
import { textes } from "../textes.ts";

/** Rafraîchissement de « maintenant » (minuit, masquage des faits). */
export const RAFRAICHISSEMENT_MS = 5 * 60 * 1000;

const JOUR_MS = 24 * 60 * 60 * 1000;

const deux = (n: number) => String(n).padStart(2, "0");

/** Date locale AAAA-MM-JJ d'un instant. */
export function dateLocaleISO(d: Date): string {
  return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
}

/** Heure locale HH:MM d'un instant. */
export function heureLocale(d: Date): string {
  return `${deux(d.getHours())}:${deux(d.getMinutes())}`;
}

/** Date locale (minuit) à partir de AAAA-MM-JJ. */
export function lireDate(iso: string): Date {
  const [a, m, j] = iso.split("-").map(Number);
  return new Date(a, (m ?? 1) - 1, j ?? 1);
}

/** Nombre de jours calendaires de a à b (dates AAAA-MM-JJ). */
export function ecartJours(a: string, b: string): number {
  return Math.round((lireDate(b).getTime() - lireDate(a).getTime()) / JOUR_MS);
}

export function estEnRetard(t: Ticket, maintenant: Date): boolean {
  if (t.statut === "fait" || !t.echeance) return false;
  const aujourdhui = dateLocaleISO(maintenant);
  if (t.echeance.date < aujourdhui) return true;
  if (t.echeance.date > aujourdhui) return false;
  return t.echeance.heure !== null && t.echeance.heure < heureLocale(maintenant);
}

const FORMATS = new Map<string, Intl.DateTimeFormat>();

/** Format Intl de la langue courante, créé une fois par locale et par forme. */
export function formatDate(forme: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const locale = localeCourante();
  const cle = `${locale}|${forme}`;
  let format = FORMATS.get(cle);
  if (!format) {
    format = new Intl.DateTimeFormat(locale, options);
    FORMATS.set(cle, format);
  }
  return format;
}

const jourSemaine = () => formatDate("jour", { weekday: "long" });
const court = () => formatDate("court", { day: "numeric", month: "short" });
const long = () => formatDate("long", { day: "numeric", month: "long", year: "numeric" });

/** « 15 déc. », « 15 Dec » */
export function formaterDateCourte(iso: string): string {
  return court().format(lireDate(iso.slice(0, 10)));
}

/** Date courte d'un horodatage ISO (fait_le, cree_le), en heure locale. */
export function formaterHorodatageCourt(horodatage: string): string {
  return court().format(new Date(horodatage));
}

export function formaterHorodatageLong(horodatage: string): string {
  return long().format(new Date(horodatage));
}

/** Jour relatif : aujourd'hui, demain, hier, le nom du jour, ou « 15 déc. ». */
export function formaterJour(iso: string, maintenant: Date): string {
  const ecart = ecartJours(dateLocaleISO(maintenant), iso);
  if (ecart === 0) return textes.temps.aujourdhui;
  if (ecart === 1) return textes.temps.demain;
  if (ecart === -1) return textes.temps.hier;
  if (ecart > 1 && ecart <= 6) return jourSemaine().format(lireDate(iso));
  return formaterDateCourte(iso);
}

/** Échéance affichée : « demain à 18:00 », « samedi », « 15 déc. »… */
export function formaterEcheance(e: Echeance, maintenant: Date): string {
  const jour = formaterJour(e.date, maintenant);
  return e.heure ? textes.temps.aHeure(jour, e.heure) : jour;
}

/**
 * P2-b : la relance d'un ticket en attente est échue. Le serveur l'a
 * relancé (travail quotidien de 8 h), ou sa date est aujourd'hui ou passée.
 */
export function relanceEchue(t: Ticket, maintenant: Date): boolean {
  if (t.statut !== "en_attente" || !t.attente?.relance_le) return false;
  return Boolean(t.attente.relance_faite) || t.attente.relance_le <= dateLocaleISO(maintenant);
}

/** Un fait est-il trop ancien pour rester affiché ? (CA27) */
export function faitTropAncien(
  t: Ticket,
  maintenant: Date,
  archiver: boolean,
  jours: number,
): boolean {
  if (!archiver || t.statut !== "fait" || !t.fait_le) return false;
  // P3-g (CA13) : un coup de main à vérifier reste visible tant qu'un parent ne l'a pas vu.
  if (t.verification?.etat === "a_verifier") return false;
  const fait = new Date(t.fait_le).getTime();
  if (Number.isNaN(fait)) return false;
  return maintenant.getTime() - fait > jours * JOUR_MS;
}
