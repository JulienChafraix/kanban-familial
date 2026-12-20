/**
 * Contexte partagé par les composants du panneau.
 *
 * La racine calcule une fois par rendu l'état affiché (surcouches comprises),
 * l'acteur et les permissions, et le transmet à chaque composant. Les
 * composants n'appellent jamais le serveur : ils remontent des actions.
 */
import type { DecisionVerification, Nature, Statut } from "../api/types.ts";
import type { Acteur } from "../etat/droits.ts";
import type { Panneaux } from "../etat/panneaux.ts";
import type { EtatTableau } from "../etat/tableau.ts";
import type { Vue } from "../etat/vues.ts";

export type ActionPanneau =
  | { type: "apercu"; ticketId: string }
  | { type: "prendre"; ticketId: string }
  | { type: "rendre"; ticketId: string }
  /** P3-b : nature choisie à la validation d'une idée (« Idées à valider »). */
  | { type: "valider"; ticketId: string; nature?: Nature }
  /** P3-b : confirme, sans la confirmation de P1-c (« Pas maintenant » d'une envie). */
  | { type: "ecarter"; ticketId: string; confirme?: boolean }
  /**
   * « Déplacer vers… », « Go », « Fini » : en fin de la colonne cible.
   * P3-b : felicitation, l'enfant du couloir à féliciter si c'est réussi.
   */
  | { type: "deplacer"; ticketId: string; statut: Statut; felicitation?: string }
  /** P3-b : « C'est moi » par avatar (prendre, ou confier pour un parent). */
  | { type: "prendre-pour"; ticketId: string; membreId: string }
  /** P3-b : sélecteur compact de la tablette (changer d'enfant). */
  | { type: "choisir-enfant"; membreId: string }
  /** P3-b : écran « Mes étoiles » d'un enfant. */
  | { type: "mes-etoiles"; membreId: string }
  /**
   * P3-h : « Choisis une envie » d'un enfant (bouton de la tirelire, ou
   * « Choisir une envie » de « Mes étoiles ») ; liste vide : l'écriture libre.
   */
  | { type: "envies"; membreId: string }
  /** P3-h : écran « Envies » d'un parent (bouton « Envies » de « À valider »). */
  | { type: "envies-parents" }
  /** « + » d'une colonne, de l'en-tête ou flottant (P1-d) : ouvre la fiche. */
  | { type: "creer"; statut: Statut }
  | { type: "vue"; vue: Vue }
  /** P3-l : mot cherché (feuille des filtres) ; ne quitte pas la vue enregistrée. */
  | { type: "mot"; recherche: string }
  /** P3-g : un parent valide un coup de main, ou dit « Pas encore » (mot facultatif). */
  | { type: "verifier"; ticketId: string; decision: DecisionVerification; mot?: string }
  /** P3-g : ouvre l'écran « À vérifier » (bloc de la vue Personne, téléphone). */
  | { type: "a-verifier"; ticketId?: string }
  /** P3-e : bouton « Modèles » (téléphone) : ouvre la feuille. */
  | { type: "modeles" }
  | { type: "onglet-mobile"; statut: Statut };

export interface EtatGlisse {
  ticketId: string;
  couloir: string;
  zonesInterdites: ReadonlySet<string>;
  cible: { zoneId: string; index: number } | null;
}

export interface Contexte {
  /** État affiché : état serveur et surcouches des déplacements en cours. */
  etat: EtatTableau;
  acteur: Acteur;
  /** Écritures permises : connecté, protocole connu, pas en lecture seule. */
  actif: boolean;
  maintenant: Date;
  /** Tickets dont une commande attend sa réponse. */
  enEnvoi: ReadonlySet<string>;
  glisse: EtatGlisse | null;
  /** Disposition téléphone. */
  etroit: boolean;
  /**
   * P3-c : aucun bouton de création (« + » des colonnes et flottant) : la
   * carte murale renvoie au panneau pour créer. Absent : comportement du panneau.
   */
  sansCreation?: boolean;
  /**
   * P3-e : bouton « Modèles » (parent, panneau, hors Paramètres, serveur
   * qui envoie les modèles). Absent : pas de bouton (carte murale, Q3).
   */
  modeles?: boolean;
  /** P3-l : bouton « Filtrer » (panneau, hors mode enfants). Absent : aucun filtre (carte murale). */
  filtrable?: boolean;
  /** P3-e : la feuille des modèles est ouverte (aria-expanded du bouton). */
  menuModeles?: boolean;
  /**
   * P3-g : le tableau des enfants est affiché (ou la carte murale) : la
   * liste « À vérifier », son bouton et ceux de la fiche sont masqués.
   */
  modeEnfants?: boolean;
  /** P3-f : langue du profil HA (hass.language), pour l'aide du choix « Langue ». */
  langueProfil?: string;
  /** P3-f : langue du système HA (hass.config.language), celle des notifications en « auto ». */
  langueSysteme?: string;
  /** P3-m : replis des panneaux. Absent (mode enfants, carte murale) : aucun bouton de repli. */
  panneaux?: Panneaux;
  action(action: ActionPanneau): void;
}
