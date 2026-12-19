/**
 * Étoiles côté panneau (P3-b, analyse 3.9.5) : fonctions pures. Le serveur
 * calcule les comptes ; le panneau ne prédit aucun gain, il lit ceux qui
 * sont publiés.
 */
import type { CompteEtoiles, MouvementEtoiles } from "../api/types.ts";
import { textes } from "../textes.ts";
import type { Acteur } from "./droits.ts";
import { projetParDefaut } from "./fiche.ts";
import type { EtatTableau } from "./tableau.ts";
import { cleGain } from "./tableau.ts";

/** Disponible affiché : jamais sous zéro (fichier modifié à la main). */
export function disponibleAffiche(compte: CompteEtoiles | null | undefined): number {
  return Math.max(0, compte?.disponible ?? 0);
}

/** Réservé affiché : jamais sous zéro. */
export function reserveAffiche(compte: CompteEtoiles | null | undefined): number {
  return Math.max(0, compte?.reserve ?? 0);
}

/**
 * Total « cette semaine » : 0 une fois passé semaine_fin (le lundi suivant,
 * 0 h), sans attendre de nouvel événement (CL13) ; jamais négatif.
 */
export function semaineAffichee(compte: CompteEtoiles | null | undefined, maintenant: Date): number {
  if (!compte) return 0;
  const fin = new Date(compte.semaine_fin).getTime();
  if (!Number.isNaN(fin) && maintenant.getTime() >= fin) return 0;
  return Math.max(0, compte.semaine);
}

/** Étoiles qui manquent pour une envie de ce prix (0 : assez). */
export function manque(compte: CompteEtoiles | null | undefined, prix: number): number {
  return Math.max(0, prix - disponibleAffiche(compte));
}

/**
 * Rangée d'étoiles d'une envie : prix étoiles, pleines pour celles que
 * l'enfant a, vides (grises) pour celles qui manquent.
 */
export function rangeeEtoiles(compte: CompteEtoiles | null | undefined, prix: number): boolean[] {
  const n = disponibleAffiche(compte);
  return Array.from({ length: Math.max(0, prix) }, (_, i) => i < n);
}

/** P3-k : les envies d'aujourd'hui, pour un enfant qui a une limite. */
export interface EnviesDuJour {
  limite: number;
  faites: number;
  /** Envies qu'il peut encore demander aujourd'hui (jamais négatif). */
  reste: number;
  /** Plus rien à demander avant demain. */
  fini: boolean;
}

/**
 * P3-k : envies d'aujourd'hui et limite ; null sans limite (l'écran est alors
 * celui d'avant). Passé minuit (fin), le compte vaut 0 sans attendre de
 * nouvel événement. Source unique des écrans de l'enfant ; le serveur reste
 * juge.
 */
export function enviesDuJour(
  compte: CompteEtoiles | null | undefined,
  maintenant: Date,
): EnviesDuJour | null {
  const jour = compte?.envies_jour;
  if (!jour || typeof jour.limite !== "number") return null;
  const fin = new Date(jour.fin).getTime();
  const passe = !Number.isNaN(fin) && maintenant.getTime() >= fin;
  const faites = passe ? 0 : Math.max(0, jour.faites);
  const reste = Math.max(0, jour.limite - faites);
  return { limite: jour.limite, faites, reste, fini: reste === 0 };
}

/** Nombre de gains reçus pour ce ticket et cet enfant depuis le chargement. */
export function nombreGains(etat: EtatTableau, ticketId: string, membreId: string): number {
  return etat.gains.get(cleGain(ticketId, membreId)) ?? 0;
}

/**
 * Compte d'un enfant affiché à cet acteur (analyse 3.9.5) : sur la tablette,
 * l'enfant choisi seulement ; un enfant lié, le sien ; un parent, tous. Rien
 * si les étoiles sont en pause, ou si le serveur ne l'a pas envoyé.
 */
export function compteVisible(
  acteur: Acteur,
  etat: EtatTableau,
  membreId: string,
): CompteEtoiles | null {
  if (etat.reglages.etoiles_actives === false) return null;
  const membre = etat.membres.get(membreId);
  if (!membre || membre.role !== "enfant") return null;
  if (acteur.profil === "parent") return etat.etoiles.get(membreId) ?? null;
  if (acteur.profil === "enfant" && acteur.membreId === membreId) {
    return etat.etoiles.get(membreId) ?? null;
  }
  return null;
}

/**
 * Projet d'une idée ou d'une envie d'enfant (3.2.3, 3.9.6) : celui voulu
 * s'il existe et n'est pas archivé, sinon le projet par défaut de la fiche.
 */
export function projetDevine(etat: EtatTableau, voulu: string): string {
  const p = etat.projets.get(voulu);
  return p && !p.archive ? voulu : projetParDefaut(etat, null);
}

/** Une ligne du journal des étoiles, en clair (Paramètres, carte « Tirelires »). */
export function ligneJournal(m: MouvementEtoiles): string {
  const l = textes.parametres.tirelires.lignes;
  const r = textes.parametres.tirelires.raisons;
  const titre = m.titre ?? "";
  switch (m.type) {
    case "gain":
      return l.gain(titre);
    case "retrait": {
      const raison =
        m.cause === "sortie_fait" || m.cause === "nature" || m.cause === "assignes" ? r[m.cause] : r.autre;
      return l.retrait(m.montant, `${raison}${m.plancher ? l.tirelireVide : ""}`, titre);
    }
    case "reservation":
      return l.reservation(Math.abs(m.reserve), titre);
    case "debit":
      return l.debit(Math.abs(m.reserve), titre);
    case "remboursement":
      return l.remboursement(Math.abs(m.montant), titre);
    case "correction":
      return l.correction(m.montant, m.motif ?? "");
  }
}

/** Auteur d'un mouvement : « par X », ou une automatisation. */
export function auteurMouvement(m: MouvementEtoiles, etat: EtatTableau): string {
  const t = textes.parametres.tirelires;
  if (!m.par) return t.parAutomatisation;
  return t.par(etat.membres.get(m.par)?.prenom ?? m.par);
}
