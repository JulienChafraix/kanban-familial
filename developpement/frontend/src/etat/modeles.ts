/**
 * Modèles de tâches côté panneau (lot P3-e, 3.10.1) : fonctions pures.
 *
 * Résumés (court pour la feuille et la liste, « en clair » pour la fiche),
 * brouillon de la fiche du modèle, différence envoyée au serveur,
 * avertissements, réordonnancement, membres proposés par « Choisir… » et
 * entité bouton de Home Assistant. Le serveur reste juge de tout.
 */
import type {
  ContenuModele,
  EcheanceModele,
  ResultatApplication,
  Membre,
  Modele,
  Nature,
  PourModele,
  Ticket,
  TypeEcheanceModele,
} from "../api/types.ts";
import { textes } from "../textes.ts";
import type { EtatEntite } from "./parametres.ts";
import type { EtatTableau } from "./tableau.ts";
import { ecartJours } from "./temps.ts";

export const NOM_MODELE_MAX = 60;
export const JOURS_MAX = 365;
export const MEMBRES_MODELE_MAX = 20;

/** Ce que la fiche du modèle édite (la forme d'un modèle, sans ses métadonnées). */
export interface BrouillonModele {
  nom: string;
  contenu: ContenuModele;
  pour: PourModele;
  membres: string[];
  echeance: EcheanceModele;
}

/** Champs envoyés par modele/creer et modele/modifier. */
export interface ChampsModele {
  nom: string;
  contenu: ContenuModele;
  pour: PourModele;
  membres: string[];
  echeance: EcheanceModele;
}

const t = () => textes.modeles;

// ---------------------------------------------------------------------------
// Listes

function comparer(a: Modele, b: Modele): number {
  if (a.ordre !== b.ordre) return a.ordre - b.ordre;
  if (a.cree_le !== b.cree_le) return a.cree_le < b.cree_le ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/** Modèles non archivés, dans leur ordre (ordre, puis cree_le, puis id). */
export function modelesActifs(etat: EtatTableau): Modele[] {
  return [...(etat.modeles?.values() ?? [])].filter((m) => !m.archive).sort(comparer);
}

/** Modèles archivés, dans le même ordre. */
export function modelesArchives(etat: EtatTableau): Modele[] {
  return [...(etat.modeles?.values() ?? [])].filter((m) => m.archive).sort(comparer);
}

/** Déplace l'élément d'indice ``de`` à l'indice ``vers`` (bornés). */
export function deplacer<T>(liste: readonly T[], de: number, vers: number): T[] {
  const copie = [...liste];
  if (de < 0 || de >= copie.length) return copie;
  const [element] = copie.splice(de, 1);
  copie.splice(Math.max(0, Math.min(vers, copie.length)), 0, element);
  return copie;
}

// ---------------------------------------------------------------------------
// Résumés

/** « aujourd'hui », « demain », « dans 3 jours », « sans échéance ». */
export function libelleEcheance(echeance: EcheanceModele): string {
  switch (echeance.type) {
    case "aujourd_hui":
      return t().echeances.aujourdhui;
    case "demain":
      return t().echeances.demain;
    case "dans_n_jours":
      return t().echeances.dansJours(echeance.jours ?? 1);
    default:
      return t().echeances.aucune;
  }
}

/** Échéance et heure : « aujourd'hui 19:00 » (court) ou « aujourd'hui à 19:00 ». */
function quand(b: BrouillonModele, clair: boolean): string {
  const base = libelleEcheance(b.echeance);
  if (b.echeance.type === "aucune" || !b.contenu.heure) return base;
  return clair ? textes.temps.aHeure(base, b.contenu.heure) : `${base} ${b.contenu.heure}`;
}

function prenom(id: string, etat: EtatTableau): string {
  const membre = etat.membres.get(id);
  if (!membre) return id;
  return membre.archive ? t().archive(membre.prenom) : membre.prenom;
}

function personnes(b: BrouillonModele, etat: EtatTableau): string {
  return b.membres.length ? b.membres.map((id) => prenom(id, etat)).join(", ") : t().personne;
}

/** Nature effective : celle du modèle, sinon celle du projet. */
export function natureEffective(b: BrouillonModele, etat: EtatTableau): Nature {
  return b.contenu.nature ?? etat.projets.get(b.contenu.projet)?.nature_par_defaut ?? "coup_de_main";
}

function nomGroupe(b: BrouillonModele, etat: EtatTableau): string {
  return etat.groupes.get(b.contenu.groupe ?? "")?.nom ?? (b.contenu.groupe ?? "");
}

/** Résumé court (feuille, liste des Paramètres) : maquettes ModelesMobile et ParametresModeles. */
export function resumeCourt(b: BrouillonModele, etat: EtatTableau): string {
  const qui =
    b.pour === "groupe"
      ? t().court.groupe(nomGroupe(b, etat))
      : b.pour === "ensemble"
        ? t().court.ensemble(personnes(b, etat))
        : t().court.chacun(personnes(b, etat));
  const parties = [qui, quand(b, false)];
  const projet = etat.projets.get(b.contenu.projet);
  if (projet) parties.push(projet.nom);
  if (natureEffective(b, etat) === "coup_de_main") parties.push("★");
  return parties.join(" · ");
}

/** Résumé « En clair » de la fiche du modèle (brief et maquette ParametresModeles). */
export function resumeEnClair(b: BrouillonModele, etat: EtatTableau): string {
  const clair = t().clair;
  const qui =
    b.pour === "groupe"
      ? clair.groupe(nomGroupe(b, etat))
      : b.pour === "ensemble"
        ? clair.ensemble(personnes(b, etat))
        : clair.chacun(personnes(b, etat));
  const parties = [qui, quand(b, true)];
  const projet = etat.projets.get(b.contenu.projet);
  if (projet) parties.push(projet.nom);
  parties.push(natureEffective(b, etat) === "coup_de_main" ? clair.coupDeMain : clair.obligatoire);
  const phrase = `${parties.join(" · ")}.`;
  return b.pour === "chacun" ? `${phrase} ${clair.pasDeSecond}` : phrase;
}

/**
 * Avertissements d'un modèle : projet ou groupe archivé (il ne peut pas
 * servir), membres archivés (ignorés), plus aucun membre actif.
 */
export function avertissements(b: BrouillonModele, etat: EtatTableau): string[] {
  const liste: string[] = [];
  const projet = etat.projets.get(b.contenu.projet);
  if (projet?.archive) liste.push(t().avertissements.projet(projet.nom));
  if (b.pour === "groupe") {
    const groupe = etat.groupes.get(b.contenu.groupe ?? "");
    if (groupe?.archive) liste.push(t().avertissements.groupe(groupe.nom));
    return liste;
  }
  const archives = b.membres
    .map((id) => etat.membres.get(id))
    .filter((m): m is Membre => Boolean(m?.archive));
  for (const m of archives) liste.push(t().avertissements.membre(m.prenom));
  if (b.membres.length && !b.membres.some((id) => etat.membres.get(id)?.archive === false)) {
    liste.push(t().avertissements.aucunMembre);
  }
  return liste;
}

/**
 * Raison pour laquelle le modèle ne peut pas servir (ligne grisée de la
 * feuille), ou null. Le serveur reste juge.
 */
export function raisonInutilisable(m: Modele, etat: EtatTableau): string | null {
  const projet = etat.projets.get(m.contenu.projet);
  if (projet?.archive) return t().inutilisable.projet(projet.nom);
  if (m.pour === "groupe") {
    const groupe = etat.groupes.get(m.contenu.groupe ?? "");
    return groupe?.archive ? t().inutilisable.groupe(groupe.nom) : null;
  }
  return m.membres.some((id) => etat.membres.get(id)?.archive === false) ? null : t().inutilisable.membres;
}

// ---------------------------------------------------------------------------
// « Choisir… »

export interface MembrePropose {
  membre: Membre;
  coche: boolean;
}

/**
 * Puces de « Choisir… » : les enfants actifs, plus les membres actifs du
 * modèle, dans l'ordre des membres ; cochés ceux du modèle.
 */
export function membresProposes(m: Modele, etat: EtatTableau): MembrePropose[] {
  return [...etat.membres.values()]
    .filter((x) => !x.archive && (x.role === "enfant" || m.membres.includes(x.id)))
    .map((membre) => ({ membre, coche: m.membres.includes(membre.id) }));
}

/** Échéances proposées par « Choisir… » : Aujourd'hui, Demain, Aucune (+ « Dans N j »). */
export function echeancesChoisir(m: Modele): EcheanceModele[] {
  const liste: EcheanceModele[] = [
    { type: "aujourd_hui", jours: null },
    { type: "demain", jours: null },
    { type: "aucune", jours: null },
  ];
  if (m.echeance.type === "dans_n_jours") liste.push({ type: "dans_n_jours", jours: m.echeance.jours });
  return liste;
}

/** Même échéance (le nombre de jours ne compte que pour « dans N jours »). */
export function memeEcheance(a: EcheanceModele, b: EcheanceModele): boolean {
  return a.type === b.type && (a.type !== "dans_n_jours" || a.jours === b.jours);
}

/** Champs de modele/appliquer pour « Choisir… » : seulement ce qui change. */
export function remplacements(
  m: Modele,
  membres: readonly string[],
  echeance: EcheanceModele,
): { membres?: string[]; echeance?: EcheanceModele } {
  const champs: { membres?: string[]; echeance?: EcheanceModele } = {};
  // Les membres du modèle sont comparés tels quels (archivés compris) :
  // une puce décochée change la liste, ce qui est le résultat voulu.
  if (m.pour !== "groupe" && !egal(m.membres, membres)) champs.membres = [...membres];
  if (!memeEcheance(m.echeance, echeance)) champs.echeance = { ...echeance };
  return champs;
}

/** Libellé du bouton principal de « Choisir… ». */
export function libelleCreerPour(m: Modele, membres: readonly string[], etat: EtatTableau): string {
  if (m.pour === "groupe") return t().choisir.creerGroupe(nomGroupe(m, etat));
  if (!membres.length) return t().choisir.personne;
  const noms = membres.map((id) => etat.membres.get(id)?.prenom ?? id);
  const liste = noms.length < 2 ? noms.join("") : `${noms.slice(0, -1).join(", ")} et ${noms[noms.length - 1]}`;
  return t().choisir.creerPour(liste);
}

// ---------------------------------------------------------------------------
// Fiche du modèle

function contenuVide(etat: EtatTableau, projet: string): ContenuModele {
  return {
    titre: "",
    projet,
    description: "",
    priorite: "normale",
    etiquettes: [],
    groupe: null,
    heure: null,
    picto: null,
    nature: etat.projets.get(projet)?.nature_par_defaut ?? "coup_de_main",
  };
}

function premierProjet(etat: EtatTableau): string {
  return [...etat.projets.values()].find((p) => !p.archive)?.id ?? "";
}

/** Fiche vide (« + Nouveau modèle ») : chacun, aujourd'hui, nature du projet. */
export function brouillonNouveau(etat: EtatTableau): BrouillonModele {
  return {
    nom: "",
    contenu: contenuVide(etat, premierProjet(etat)),
    pour: "chacun",
    membres: [],
    echeance: { type: "aujourd_hui", jours: null },
  };
}

/** Fiche d'un modèle existant ; une nature nulle montre celle du projet. */
export function brouillonDepuisModele(m: Modele, etat: EtatTableau): BrouillonModele {
  return {
    nom: m.nom,
    contenu: { ...m.contenu, etiquettes: [...m.contenu.etiquettes], nature: natureEffective(m, etat) },
    pour: m.pour,
    membres: [...m.membres],
    echeance: { ...m.echeance },
  };
}

/**
 * « Enregistrer comme modèle » (3.10.6) : le contenu du ticket, son heure ;
 * un groupe sans assigné → groupe ; des assignés → chacun ; aucun → chacun
 * sans membre ; l'échéance relative à aujourd'hui (0, 1, N ; passée ou
 * absente : aucune).
 */
export function brouillonDepuisTicket(ticket: Ticket, aujourdhui: string, etat: EtatTableau): BrouillonModele {
  const groupe = ticket.groupe && !ticket.assignes.length ? ticket.groupe : null;
  let echeance: EcheanceModele = { type: "aucune", jours: null };
  if (ticket.echeance) {
    const ecart = ecartJours(aujourdhui, ticket.echeance.date);
    if (ecart === 0) echeance = { type: "aujourd_hui", jours: null };
    else if (ecart === 1) echeance = { type: "demain", jours: null };
    else if (ecart > 1) echeance = { type: "dans_n_jours", jours: Math.min(ecart, JOURS_MAX) };
  }
  return {
    nom: ticket.titre,
    contenu: {
      titre: ticket.titre,
      projet: ticket.projet,
      description: ticket.description,
      priorite: ticket.priorite,
      etiquettes: [...ticket.etiquettes],
      groupe,
      heure: echeance.type === "aucune" ? null : (ticket.echeance?.heure ?? null),
      picto: ticket.picto,
      nature: ticket.nature ?? etat.projets.get(ticket.projet)?.nature_par_defaut ?? "coup_de_main",
    },
    pour: groupe ? "groupe" : "chacun",
    membres: groupe ? [] : [...ticket.assignes],
    echeance,
  };
}

/**
 * Champs envoyés : le nom est le titre (un seul champ dans la fiche),
 * nature explicite, étiquettes gardées ; groupe seulement pour « groupe »,
 * membres seulement pour chacun et ensemble ; pas d'heure sans échéance.
 */
export function champsModele(b: BrouillonModele, etat: EtatTableau): ChampsModele {
  const titre = b.contenu.titre.trim();
  const groupe = b.pour === "groupe" ? b.contenu.groupe : null;
  return {
    nom: titre.slice(0, NOM_MODELE_MAX),
    contenu: {
      ...b.contenu,
      titre,
      groupe,
      heure: b.echeance.type === "aucune" ? null : b.contenu.heure || null,
      etiquettes: [...b.contenu.etiquettes],
      nature: natureEffective(b, etat),
    },
    pour: b.pour,
    membres: b.pour === "groupe" ? [] : [...b.membres],
    echeance: {
      type: b.echeance.type,
      jours: b.echeance.type === "dans_n_jours" ? b.echeance.jours : null,
    },
  };
}

function egal(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Champs qui diffèrent du modèle (modele/modifier envoie seulement ceux-là). */
export function difference(m: Modele, champs: ChampsModele): Partial<ChampsModele> {
  const diff: Partial<ChampsModele> = {};
  if (m.nom !== champs.nom) diff.nom = champs.nom;
  const contenu: ContenuModele = { ...m.contenu };
  if (!egal(contenu, champs.contenu)) diff.contenu = champs.contenu;
  if (m.pour !== champs.pour) diff.pour = champs.pour;
  if (!egal(m.membres, champs.membres)) diff.membres = champs.membres;
  if (!egal({ type: m.echeance.type, jours: m.echeance.jours ?? null }, champs.echeance)) {
    diff.echeance = champs.echeance;
  }
  return diff;
}

/** Échéance du type choisi (le nombre de jours garde sa valeur, 1 par défaut). */
export function echeanceDeType(type: TypeEcheanceModele, avant: EcheanceModele): EcheanceModele {
  return { type, jours: type === "dans_n_jours" ? (avant.jours ?? 1) : avant.jours };
}

// ---------------------------------------------------------------------------
// Home Assistant

/**
 * ``entity_id`` du bouton d'un modèle dans ``hass.states`` : l'entité
 * ``button.*`` dont l'attribut ``modele_id`` est celui du modèle (suit un
 * renommage fait dans HA), ou null.
 */
export function entiteBouton(
  modeleId: string,
  states: Readonly<Record<string, EtatEntite>> | null | undefined,
): string | null {
  if (!states) return null;
  for (const [id, etat] of Object.entries(states)) {
    if (id.startsWith("button.") && etat?.attributes?.modele_id === modeleId) return id;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Messages d'une application (lot P3-f, analyse 3.7)

/**
 * Message affiché après modele/appliquer, recomposé dans la langue de
 * l'écran (le serveur ne connaît pas la langue du profil). En français, il
 * est identique à modeles.message_application du serveur : créés et sautés
 * se lisent sur la réponse, prénoms et groupe dans l'état.
 */
export function messageApplication(
  modele: Pick<Modele, "nom" | "pour" | "contenu">,
  r: Pick<ResultatApplication, "tickets" | "membres_sautes">,
  etat: EtatTableau,
): string {
  const nom = (id: string) => etat.membres.get(id)?.prenom ?? id;
  const crees =
    modele.pour === "chacun"
      ? r.tickets.flatMap((ticket) => ticket.assignes.slice(0, 1))
      : modele.pour === "ensemble"
        ? [...(r.tickets[0]?.assignes ?? [])]
        : [];
  const groupe = modele.contenu.groupe ?? "";
  return t().messages.application({
    nom: modele.nom,
    pour: modele.pour,
    crees: crees.map(nom),
    sautes: r.membres_sautes.map(nom),
    groupe: etat.groupes.get(groupe)?.nom ?? groupe,
    groupeCree: modele.pour === "groupe" && r.tickets.length > 0,
  });
}

/** Message de « Annuler » (modele/annuler) : tickets archivés, tickets gardés. */
export function messageAnnulation(archives: number, gardes: number): string {
  return t().messages.annulation(archives, gardes);
}
