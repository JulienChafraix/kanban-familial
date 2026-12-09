/**
 * Brouillon de la fiche ticket (P1-d, 6.3 à 6.9) : fonctions pures.
 *
 * La fiche garde un brouillon (les champs du formulaire), compare au ticket
 * tel qu'il était à l'ouverture et n'envoie que la différence, avec la
 * version d'ouverture. La nature suit une règle propre : préremplie avec
 * celle du projet tant que le parent n'y a pas touché.
 */
import type { MessageErreur } from "../api/erreurs.ts";
import { champsErreur, codeErreur, texteServeur, traduireErreur } from "../api/erreurs.ts";
import { ERR_CONNECTION_LOST } from "../api/connexion.ts";
import type { Nature, Priorite, Statut, Ticket } from "../api/types.ts";
import { textes } from "../textes.ts";
import { estPictoValide } from "./picto.ts";
import type { EtatTableau } from "./tableau.ts";
import { localeCourante } from "../i18n/langue.ts";

export const TITRE_MAX = 200;
export const MOTIF_MAX = 200;
export const DESCRIPTION_MAX = 10_000;
export const ETIQUETTES_MAX = 20;
export const ETIQUETTE_LONGUEUR_MAX = 50;

/** Champs du formulaire auxquels une erreur peut être attachée. */
export type ChampFiche =
  | "titre"
  | "description"
  | "projet"
  | "colonne"
  | "assignes"
  | "priorite"
  | "echeance"
  | "heure"
  | "etiquettes"
  | "motif"
  | "relance"
  | "picto"
  | "nature";

export interface Brouillon {
  titre: string;
  description: string;
  projet: string;
  statut: Statut;
  assignes: string[];
  groupe: string | null;
  priorite: Priorite;
  echeanceDate: string;
  echeanceHeure: string;
  etiquettes: string[];
  motif: string;
  relance: string;
  picto: string | null;
  nature: Nature;
  /** Le parent a choisi la nature lui-même (elle n'est plus recalculée). */
  natureTouchee: boolean;
}

export type ErreursFiche = Partial<Record<ChampFiche, string>>;

function natureProjet(etat: EtatTableau, projet: string): Nature {
  return etat.projets.get(projet)?.nature_par_defaut ?? "coup_de_main";
}

/** Projet prérempli : celui de la vue par projet, sinon le premier non archivé. */
export function projetParDefaut(etat: EtatTableau, projetVue: string | null): string {
  if (projetVue && etat.projets.get(projetVue) && !etat.projets.get(projetVue)?.archive) {
    return projetVue;
  }
  return [...etat.projets.values()].find((p) => !p.archive)?.id ?? "";
}

export function brouillonNouveau(etat: EtatTableau, statut: Statut, projet: string): Brouillon {
  return {
    titre: "",
    description: "",
    projet,
    statut,
    assignes: [],
    groupe: null,
    priorite: "normale",
    echeanceDate: "",
    echeanceHeure: "",
    etiquettes: [],
    motif: "",
    relance: "",
    picto: null,
    nature: natureProjet(etat, projet),
    natureTouchee: false,
  };
}

/**
 * Brouillon d'un ticket existant. Pour une idée, la nature affichée est celle
 * du projet (appliquée à la validation) ; sinon, celle du ticket, déjà
 * choisie.
 */
export function brouillonDepuisTicket(t: Ticket, etat: EtatTableau): Brouillon {
  const idee = t.statut === "idee";
  return {
    titre: t.titre,
    description: t.description,
    projet: t.projet,
    statut: t.statut,
    assignes: [...t.assignes],
    groupe: t.groupe,
    priorite: t.priorite,
    echeanceDate: t.echeance?.date ?? "",
    echeanceHeure: t.echeance?.heure ?? "",
    etiquettes: [...t.etiquettes],
    motif: t.attente?.motif ?? "",
    relance: t.attente?.relance_le ?? "",
    picto: t.picto,
    nature: idee ? natureProjet(etat, t.projet) : t.nature,
    natureTouchee: !idee,
  };
}

/** Nature affichée : celle du projet du brouillon tant qu'on n'y a pas touché. */
export function natureProposee(b: Brouillon, etat: EtatTableau): Nature {
  return b.natureTouchee ? b.nature : natureProjet(etat, b.projet);
}

/** Changer de projet recalcule la nature si le parent n'y a pas touché. */
export function changerProjet(b: Brouillon, projet: string, etat: EtatTableau): Brouillon {
  return { ...b, projet, nature: b.natureTouchee ? b.nature : natureProjet(etat, projet) };
}

export function choisirNature(b: Brouillon, nature: Nature): Brouillon {
  return { ...b, nature, natureTouchee: true };
}

function echeance(b: Brouillon): { date: string; heure: string | null } | null {
  return b.echeanceDate ? { date: b.echeanceDate, heure: b.echeanceHeure || null } : null;
}

function attente(b: Brouillon): { motif: string; relance_le: string | null } {
  return { motif: b.motif.trim(), relance_le: b.relance || null };
}

const egaux = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Champs de ticket/modifier : ce qui a changé par rapport au ticket tel qu'il
 * était à l'ouverture. Objet vide : rien à envoyer.
 *
 * La nature n'est envoyée que si le parent y a touché : la valeur du projet
 * est sinon appliquée par le serveur à la sortie de « Idées ».
 */
export function difference(
  t: Ticket,
  b: Brouillon,
  options: { sansNature?: boolean } = {},
): Record<string, unknown> {
  const d: Record<string, unknown> = {};
  const titre = b.titre.trim();
  if (titre !== t.titre) d.titre = titre;
  if (b.description !== t.description) d.description = b.description;
  if (b.projet !== t.projet) d.projet = b.projet;
  if (b.statut !== t.statut) d.statut = b.statut;
  if (!egaux(b.assignes, t.assignes)) d.assignes = b.assignes;
  if (b.groupe !== t.groupe) d.groupe = b.groupe;
  if (b.priorite !== t.priorite) d.priorite = b.priorite;
  if (!egaux(echeance(b), t.echeance)) d.echeance = echeance(b);
  if (!egaux(b.etiquettes, t.etiquettes)) d.etiquettes = b.etiquettes;
  if (b.statut === "en_attente" && !egaux(attente(b), t.attente)) d.attente = attente(b);
  if (b.picto !== t.picto) d.picto = b.picto;
  if (
    !options.sansNature &&
    b.natureTouchee &&
    (b.nature !== t.nature || (t.statut === "idee" && b.statut !== "idee"))
  ) {
    d.nature = b.nature;
  }
  return d;
}

/**
 * Vrai si le brouillon diffère de son état d'ouverture (ou du dernier
 * « Recharger ») : Échap et le clic sur le fond demandent alors confirmation.
 */
export function brouillonModifie(initial: Brouillon, b: Brouillon): boolean {
  return (Object.keys(initial) as (keyof Brouillon)[]).some(
    (cle) => JSON.stringify(initial[cle]) !== JSON.stringify(b[cle]),
  );
}

/** Champs de ticket/creer : les champs renseignés seulement. */
export function champsCreation(b: Brouillon): Record<string, unknown> {
  const c: Record<string, unknown> = { titre: b.titre.trim(), projet: b.projet, statut: b.statut };
  if (b.description) c.description = b.description;
  if (b.assignes.length) c.assignes = b.assignes;
  if (b.groupe) c.groupe = b.groupe;
  if (b.priorite !== "normale") c.priorite = b.priorite;
  if (b.echeanceDate) c.echeance = echeance(b);
  if (b.etiquettes.length) c.etiquettes = b.etiquettes;
  if (b.statut === "en_attente") c.attente = attente(b);
  if (b.picto) c.picto = b.picto;
  if (b.natureTouchee) c.nature = b.nature;
  return c;
}

/**
 * Validation locale : chaque erreur sous son champ ; rien n'est envoyé. Le
 * picto n'est contrôlé que s'il a changé (pictoOrigine : celui du ticket
 * édité) : un picto déjà stocké, que le serveur a accepté, ne bloque pas
 * l'enregistrement des autres champs.
 */
export function validerBrouillon(b: Brouillon, pictoOrigine: string | null = null): ErreursFiche {
  const t = textes.fiche.erreurs;
  const e: ErreursFiche = {};
  const titre = b.titre.trim();
  if (!titre) e.titre = t.titreVide;
  else if (titre.length > TITRE_MAX) e.titre = t.tropLong(TITRE_MAX);
  if (b.statut === "en_attente") {
    if (!b.motif.trim()) e.motif = t.motifVide;
    else if (b.motif.trim().length > MOTIF_MAX) e.motif = t.tropLong(MOTIF_MAX);
  }
  if (b.echeanceHeure && !b.echeanceDate) e.heure = t.heureSansDate;
  if (b.picto !== null && b.picto !== pictoOrigine && !estPictoValide(b.picto)) e.picto = t.picto;
  if (b.etiquettes.length > ETIQUETTES_MAX) e.etiquettes = t.tropEtiquettes(ETIQUETTES_MAX);
  else if (b.etiquettes.some((x) => x.length > ETIQUETTE_LONGUEUR_MAX)) {
    e.etiquettes = t.etiquetteLongue(ETIQUETTE_LONGUEUR_MAX);
  }
  if (b.description.length > DESCRIPTION_MAX) e.description = t.tropLong(DESCRIPTION_MAX);
  if (!b.projet) e.projet = t.projetVide;
  return e;
}

/** Validation du formulaire simplifié (titre, projet, picto). */
export function validerIdee(b: Brouillon): ErreursFiche {
  const toutes = validerBrouillon(b);
  const e: ErreursFiche = {};
  for (const champ of ["titre", "projet", "picto"] as const) {
    if (toutes[champ]) e[champ] = toutes[champ];
  }
  return e;
}

/** Champ du serveur -> champ du formulaire (table 6.8). */
export const CORRESPONDANCE_CHAMPS: Readonly<Record<string, ChampFiche>> = {
  titre: "titre",
  description: "description",
  projet: "projet",
  statut: "colonne",
  assignes: "assignes",
  groupe: "assignes",
  priorite: "priorite",
  echeance: "echeance",
  "echeance.date": "echeance",
  "echeance.heure": "heure",
  etiquettes: "etiquettes",
  attente: "motif",
  "attente.motif": "motif",
  "attente.relance_le": "relance",
  picto: "picto",
  nature: "nature",
};

const CODES_GLOBAUX = new Set(["unauthorized", "conflict", "limite_en_cours", "not_found"]);

/**
 * Refus du serveur : message sous chaque champ connu, sinon en tête de la
 * fiche. Les codes de droits, de conflit, de limite et d'absence vont
 * toujours en tête.
 */
export function erreursDepuisServeur(erreur: unknown): {
  champs: ErreursFiche;
  global: MessageErreur | null;
} {
  const code = codeErreur(erreur);
  if (code === ERR_CONNECTION_LOST) {
    return {
      champs: {},
      global: { titre: textes.erreurs.connexionPerdue, texte: textes.fiche.connexionPerdue },
    };
  }
  const message = texteServeur(erreur) ?? textes.erreurs.inattendue;
  const champs: ErreursFiche = {};
  let inconnu = false;
  if (!CODES_GLOBAUX.has(String(code))) {
    for (const brut of champsErreur(erreur)) {
      const champ = CORRESPONDANCE_CHAMPS[brut.replace(/\[\d+\]/g, "")];
      if (champ) champs[champ] ??= message;
      else inconnu = true;
    }
  }
  const global =
    !Object.keys(champs).length || inconnu ? traduireErreur(erreur, false) : null;
  return { champs, global };
}

/** Ordre des champs dans la fiche (focus sur le premier en erreur). */
export const ORDRE_CHAMPS: readonly ChampFiche[] = [
  "titre",
  "colonne",
  "motif",
  "relance",
  "assignes",
  "projet",
  "echeance",
  "heure",
  "priorite",
  "nature",
  "picto",
  "description",
  "etiquettes",
];

/** Étiquettes déjà utilisées sur le tableau (suggestions), triées. */
export function suggestionsEtiquettes(etat: EtatTableau): string[] {
  const toutes = new Set<string>();
  for (const t of etat.tickets.values()) for (const e of t.etiquettes) toutes.add(e);
  return [...toutes].sort((a, b) => a.localeCompare(b, localeCourante()));
}

/** Ajoute des étiquettes saisies (la virgule sépare), sans doublon. */
export function ajouterEtiquettes(liste: readonly string[], saisie: string): string[] {
  const resultat = [...liste];
  for (const morceau of saisie.split(",")) {
    const propre = morceau.trim();
    if (propre && !resultat.includes(propre)) resultat.push(propre);
  }
  return resultat;
}
