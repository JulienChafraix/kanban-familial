/**
 * Types de l'API WebSocket de l'intégration (lot P1-b, protocole 1).
 * Les noms de champs reprennent exactement ceux du serveur.
 */

export type Statut = "idee" | "a_faire" | "en_cours" | "en_attente" | "fait";
export const STATUTS: readonly Statut[] = [
  "idee",
  "a_faire",
  "en_cours",
  "en_attente",
  "fait",
];

export type Priorite = "basse" | "normale" | "haute";
/** Nature d'une tâche (P1-d) : seul un coup de main rapporte une étoile (P3-b). */
export type Nature = "obligatoire" | "coup_de_main";
export type Role = "parent" | "enfant";
export type Profil = "parent" | "enfant" | "ecran" | "lecteur";
/** P2-b : types de notification aux parents. */
export type TypeNotification = "assignation" | "fait_enfant" | "idee" | "relance" | "verification";
export const TYPES_NOTIFICATION: readonly TypeNotification[] = [
  "assignation",
  "fait_enfant",
  "idee",
  "relance",
  // P3-g : un coup de main attend la vérification d'un parent.
  "verification",
];

export interface Echeance {
  date: string; // AAAA-MM-JJ, date locale sans fuseau
  heure: string | null; // HH:MM
}

export interface Attente {
  motif: string;
  relance_le: string | null; // AAAA-MM-JJ
  /**
   * P2-b : le travail quotidien a relancé ce ticket (géré par le serveur,
   * jamais envoyé). Absent d'un serveur plus ancien.
   */
  relance_faite?: boolean;
}

export interface Ticket {
  id: string;
  titre: string;
  description: string;
  projet: string;
  statut: Statut;
  assignes: string[];
  groupe: string | null;
  priorite: Priorite;
  echeance: Echeance | null;
  etiquettes: string[];
  attente: Attente | null;
  ordre: number;
  recurrence_id: string | null;
  occurrence: number | null;
  /** P3-e : modèle dont le ticket est né (absent ou null : aucun). */
  modele_id?: string | null;
  cree_par: string | null;
  cree_le: string;
  maj_le: string;
  fait_le: string | null;
  version: number;
  archive_le: string | null;
  pris_par: string | null;
  /** Émoji ou icône mdi:nom (P1-d) ; null : aucun. */
  picto: string | null;
  nature: Nature;
  /** P2-b : créé par une action sans utilisateur (automatisation). */
  cree_par_systeme?: boolean;
  /**
   * P3-b : envie d'un enfant (géré par l'intégration, jamais envoyé) ; null
   * ou absent : ticket ordinaire.
   */
  envie?: Envie | null;
  /** P3-d : « À votre tour » à envoyer à 8 h (géré par l'intégration, jamais envoyé). */
  annonce_differee?: boolean;
  /**
   * P3-g : vérification d'un coup de main (calculée par l'intégration, jamais
   * envoyée) ; null ou absent : rien n'attend et aucun refus en cours.
   */
  verification?: Verification | null;
  /**
   * P3-j : carte récurrente archivée sans être faite, car son jour était passé
   * (géré par l'intégration, jamais envoyé). Absent d'un serveur 1.6.0.
   */
  retiree?: boolean;
  /**
   * P3-j : jour (AAAA-MM-JJ) où une carte déjà en retard a été rouverte ; elle
   * reste ce jour-là (géré par l'intégration, jamais envoyé).
   */
  sursis_le?: string | null;
}

/**
 * P3-g : un coup de main fini par un enfant soumis attend qu'un parent le
 * vérifie (« a_verifier »), ou un parent a dit « Pas encore » (« refusee »).
 */
export type Verification =
  | {
      etat: "a_verifier";
      /** Jeton de cette attente (bouton de la notification). */
      id: string;
      /** Enfants dont l'étoile attend, dans l'ordre des assignés. */
      enfants: string[];
      /** Passage en Fait (ISO). */
      depuis: string;
    }
  | {
      etat: "refusee";
      /** Parent qui a dit « Pas encore » ; null : un administrateur non lié, une automatisation. */
      par: string | null;
      le: string;
      /** Mot du parent (200 caractères au plus) ; null : aucun. */
      mot: string | null;
    };

/** P3-g : décision d'un parent sur un coup de main à vérifier. */
export type DecisionVerification = "valider" | "pas_encore";

/** P3-g : réponse de ticket/verifier. */
export interface ResultatVerification {
  ticket: Ticket;
  /** Enfants crédités d'une étoile (vide pour « pas_encore »). */
  gagnants: string[];
}

/** P3-b : état d'une envie (étoiles réservées, débitées ou rendues). */
export type EtatEnvie = "reservee" | "debitee" | "remboursee";

/** P3-b : une envie est une idée qui coûte des étoiles à l'enfant qui la propose. */
export interface Envie {
  membre: string;
  /** Prix du jour de la proposition. */
  prix: number;
  etat: EtatEnvie;
  /**
   * P3-h : envie proposée par les parents dont elle vient (identifiant) ;
   * null ou absent : envie écrite par l'enfant. Le titre et le prix du
   * ticket restent ceux du jour de la demande.
   */
  proposee?: string | null;
}

/** P3-b : compte d'étoiles d'un enfant (calculé par le serveur). */
export interface CompteEtoiles {
  membre_id: string;
  /** Étoiles que l'enfant peut dépenser (la tirelire). */
  disponible: number;
  /** Étoiles mises de côté pour des envies en attente. */
  reserve: number;
  /** Gains et retraits depuis lundi 0 h (heure de HA). */
  semaine: number;
  /** Lundi suivant, 0 h (ISO, fuseau de HA) : passé cet instant, la semaine vaut 0. */
  semaine_fin: string;
  /** P3-k : envies demandées aujourd'hui et limite (absent : serveur d'avant 1.8.0, sans limite). */
  envies_jour?: EnviesJour;
}

/** P3-k : limite d'envies par jour : « aucune », ou un nombre. */
export type LimiteEnvies = "aucune" | number;

/** P3-k : envies demandées aujourd'hui par un enfant (calculées par le serveur). */
export interface EnviesJour {
  /** Peut dépasser la limite (abaissée, ou demande désarchivée par un parent). */
  faites: number;
  /** Limite effective : celle de l'enfant, sinon celle de la famille. */
  limite: LimiteEnvies;
  /** Prochain minuit (ISO, fuseau de HA) : passé cet instant, le compte vaut 0. */
  fin: string;
}

export type TypeMouvement =
  | "gain"
  | "retrait"
  | "reservation"
  | "debit"
  | "remboursement"
  | "correction";

export type CauseMouvement =
  | "fait"
  | "sortie_fait"
  | "nature"
  | "assignes"
  | "envie"
  | "validee"
  | "ecartee"
  | "archivee"
  | "supprimee"
  | "correction";

/** P3-b : une ligne du journal des étoiles. */
export interface MouvementEtoiles {
  id: string;
  membre: string;
  type: TypeMouvement;
  /** Effet sur le disponible (signé). */
  montant: number;
  /** Effet sur le réservé (signé). */
  reserve: number;
  ticket_id: string | null;
  /** Titre du ticket au moment du mouvement (gardé s'il est supprimé). */
  titre: string | null;
  cause: CauseMouvement;
  motif: string | null;
  /** Membre qui a fait le geste ; null pour une automatisation. */
  par: string | null;
  /** Retrait ramené à 0 (tirelire vide). */
  plancher: boolean;
  le: string;
}

export interface Membre {
  id: string;
  prenom: string;
  role: Role;
  couleur: string;
  avatar: string | null;
  person: string | null;
  utilisateur_id: string | null;
  /** P2-a : archivé, il disparaît des choix ; son historique reste. */
  archive: boolean;
  /** P2-b : types de notification que ce parent ne veut pas recevoir. */
  notifications_coupees?: TypeNotification[];
  /**
   * P3-b : avatar kawaii du catalogue (champ à part de avatar) ; null ou
   * absent : avatar actuel, sinon initiales. Un identifiant inconnu est ignoré.
   */
  avatar_kawaii?: string | null;
  /**
   * P3-g : un parent vérifie les coups de main de cet enfant avant que
   * l'étoile arrive (faux ou absent : l'étoile arrive tout de suite).
   */
  coups_de_main_a_verifier?: boolean;
  /**
   * P3-k : envies par jour de cet enfant ; « famille » : le réglage de la
   * famille. Envoyé aux parents seulement ; absent : comme la famille.
   */
  limite_envies_jour?: "famille" | LimiteEnvies;
}

export interface Groupe {
  id: string;
  nom: string;
  regle_auto: "parent" | "enfant" | "tous" | null;
  membres: string[]; // toujours calculés par le serveur (sans les archivés)
  /** P2-a : un groupe libre archivé disparaît des choix. */
  archive: boolean;
}

export interface Projet {
  id: string;
  nom: string;
  icone: string;
  couleur: string;
  archive: boolean;
  /** Nature préremplie des nouveaux tickets du projet (P1-d). */
  nature_par_defaut: Nature;
}

export interface Reglages {
  boite_a_idees: boolean;
  enfants_creent_directement: boolean;
  limite_en_cours_active: boolean;
  limite_en_cours: number;
  archiver_fait: boolean;
  archiver_fait_apres_jours: number;
  /** P2-b : notifications aux parents, par type, pour toute la famille. */
  notifier_assignation: boolean;
  notifier_fait_enfant: boolean;
  notifier_idee: boolean;
  notifier_relance: boolean;
  /** P3-g : un coup de main attend la vérification (absent : serveur d'avant 1.4.0, activé). */
  notifier_verification?: boolean;
  /** P3-b : un coup de main fini par un enfant rapporte une étoile. */
  etoiles_actives: boolean;
  /** P3-b : prix d'une envie, de 1 à 20 étoiles. */
  prix_envie: number;
  /**
   * P3-f : langue de la famille : "auto" (« Comme Home Assistant »), "fr",
   * "en", ou le code d'une langue d'une version future (traité comme auto).
   * Absent : serveur d'avant 1.3.0, donc auto.
   */
  langue?: string;
  /** P3-k : envies par jour et par enfant (absent : pas de limite). */
  limite_envies_jour?: LimiteEnvies;
}

export interface Moi {
  profil: Profil;
  membre_id: string | null;
  ecran_partage: boolean;
  administration: boolean;
  /** Lecteur parce que son compte est lié à un membre archivé (P2-a, CL15). */
  membre_archive?: boolean;
}

/** P3-a : base du calcul de la carte suivante. */
export type BaseRecurrence = "dates_fixes" | "apres_fin";
/** P3-a : qui fait une tâche récurrente. */
export type ModeQui = "tour_de_role" | "ensemble" | "premier";
/** P3-a : fin d'une règle. */
export type TypeFin = "jamais" | "le" | "apres";
/** P3-d : quand naît la carte suivante (le jour prévu, ou dès que la précédente est faite). */
export type Apparition = "le_jour_meme" | "des_que_faite";

/** P3-a : modèle copié à chaque carte d'une tâche récurrente. */
export interface ModeleRecurrence {
  titre: string;
  projet: string;
  description: string;
  priorite: Priorite;
  etiquettes: string[];
  /** Groupe de « le premier qui la prend » ; null sinon. */
  groupe: string | null;
  heure: string | null; // HH:MM
  picto: string | null;
  /** null : la nature du projet au moment de la génération. */
  nature: Nature | null;
}

/** P3-j : une carte pas faite à temps reste en retard, ou disparaît le lendemain. */
export type SiDepassee = "garder" | "retirer";

/** P3-a : règle d'une tâche récurrente (RRULE RFC 5545 et réglages). */
export interface Recurrence {
  id: string;
  regle: string;
  debut: string; // AAAA-MM-JJ
  base: BaseRecurrence;
  qui: { mode: ModeQui; membres: string[] };
  fin: { type: TypeFin; date: string | null; nombre: number | null };
  modele: ModeleRecurrence;
  derniere_occurrence: number;
  /** Faux pour une règle arrêtée ou terminée. */
  active: boolean;
  cree_par: string | null;
  cree_le: string;
  maj_le: string;
  version: number;
  derniere_date: string | null;
  dernier_membre: string | null;
  /** Fin atteinte : règle « terminée » (et non « arrêtée »). */
  terminee_le: string | null;
  /** P3-d : absent d'un serveur 1.0.0 (vaut alors « le_jour_meme »). */
  apparition?: Apparition;
  /** P3-d : date de la prochaine carte, pas encore créée (AAAA-MM-JJ). */
  attendue_le?: string | null;
  /**
   * P3-i : heure (HH:MM, heure de la maison) à laquelle la carte attendue
   * apparaît, en « le jour même » ; null : à minuit. Absent d'un serveur 1.5.0.
   */
  heure_apparition?: string | null;
  /** P3-j : absent d'un serveur 1.6.0 (vaut alors « garder »). */
  si_depassee?: SiDepassee;
}

/** P3-a : une carte à venir (recurrence/apercu). */
export interface OccurrencePrevue {
  occurrence: number;
  date: string;
  heure: string | null;
  assignes: string[];
  groupe: string | null;
  /** Après avoir été finie : date supposée. */
  estimee: boolean;
  /** P3-d : la carte attendue d'une règle « le jour même », pas encore créée. */
  attendue?: boolean;
}

/** P3-a : réponse de recurrence/apercu. */
export interface ApercuRecurrence {
  prochaines: OccurrencePrevue[];
  /** Plus aucune carte après la carte ouverte (ou règle arrêtée, terminée). */
  terminee: boolean;
  carte_ouverte: string | null;
  /** Cartes passées en Fait, archivées comprises ; null pour un brouillon. */
  nb_faites: number | null;
  /** P3-j : cartes retirées sans être faites ; absent d'un serveur 1.6.0. */
  nb_retirees?: number | null;
}

/** P3-a : réponse des commandes recurrence/creer, modifier et activer. */
export interface ResultatRecurrence {
  recurrence: Recurrence;
  ticket: Ticket | null;
}

// ---------------------------------------------------------------------------
// P3-e : modèles de tâches

export type PourModele = "chacun" | "ensemble" | "groupe";
export type TypeEcheanceModele = "aucune" | "aujourd_hui" | "demain" | "dans_n_jours";

export interface EcheanceModele {
  type: TypeEcheanceModele;
  /** 1 à 365 pour « dans_n_jours », null sinon. */
  jours: number | null;
}

/** Contenu d'un modèle : la forme de ModeleRecurrence (titre, projet…). */
export type ContenuModele = ModeleRecurrence;

export interface Modele {
  id: string;
  nom: string;
  contenu: ContenuModele;
  pour: PourModele;
  membres: string[];
  echeance: EcheanceModele;
  ordre: number;
  archive: boolean;
  version: number;
  cree_par: string | null;
  cree_le: string;
  maj_le: string;
}

/** Réponse de modele/appliquer. */
export interface ResultatApplication {
  tickets: Ticket[];
  ticket_ids: string[];
  membres_sautes: string[];
  tickets_existants: string[];
  message: string;
}

/** Réponse de modele/annuler. */
export interface ResultatAnnulation {
  archives: string[];
  gardes: string[];
  message: string;
}

// ---------------------------------------------------------------------------
// P3-h : envies proposées par les parents

/** P3-h : à qui s'adresse une envie proposée. */
export type PourEnvie = "tous" | "certains";

/** P3-h : une envie de la liste tenue par les parents, avec son prix. */
export interface EnvieProposee {
  id: string;
  /** Titre vu par l'enfant (1 à 100 caractères), donnée de la famille. */
  titre: string;
  /** Émoji ou icône mdi:nom. */
  picto: string;
  /** Prix en étoiles, de 1 à 50. */
  prix: number;
  pour: PourEnvie;
  /** Enfants visés (« certains ») ; vide pour « tous ». */
  enfants: string[];
  /** Elle sort de la liste une fois accordée. */
  une_seule_fois: boolean;
  /** Rang choisi par les parents (départage à prix égal). */
  ordre: number;
  /** Retirée de la liste (« Retirer »). */
  archive: boolean;
  version: number;
  cree_par: string | null;
  cree_le: string;
  maj_le: string;
}

export interface Instantane {
  protocole: number;
  moi: Moi;
  reglages: Reglages;
  membres: Membre[];
  groupes: Groupe[];
  projets: Projet[];
  tickets: Ticket[];
  /** P3-a : toutes les règles (actives, arrêtées, terminées). */
  recurrences?: Recurrence[];
  /**
   * P3-b : comptes d'étoiles visibles par cet utilisateur, par membre
   * (tous les enfants pour un parent et la tablette, le sien pour un enfant).
   */
  etoiles?: Record<string, CompteEtoiles>;
  /** P3-e : modèles de tâches (liste complète pour un parent, [] sinon). */
  modeles?: Modele[];
  /**
   * P3-h : envies proposées par les parents (toutes pour un parent, les
   * actives pour l'écran partagé, celles qui le visent pour un enfant).
   * Absent : serveur d'avant 1.5.0.
   */
  envies_proposees?: EnvieProposee[];
  /**
   * P3-n : réglage « Assistants IA » (parents seulement ; null pour les
   * autres). Absent : serveur d'avant 1.9.0.
   */
  assistants?: ReglagesAssistants | null;
}

/** P3-n : « Lire seulement » ou « Lire et agir ». */
export type ModeAssistants = "lire" | "agir";

/** P3-n : réglage « Assistants IA » (versionné). */
export interface ReglagesAssistants {
  actif: boolean;
  mode: ModeAssistants;
  /** Comptes HA autorisés (identifiants). */
  comptes: string[];
  /** Étoiles et envies des enfants lisibles par l'assistant. */
  etoiles: boolean;
  /** L'API LLM a été déclarée dans HA (elle le reste une fois éteinte). */
  declaree: boolean;
  version: number;
}

/** P3-n : compte HA qui peut être autorisé (parent lié ou admin non lié). */
export interface CandidatAssistant {
  id: string;
  nom: string;
  admin: boolean;
  membre_id: string | null;
}

/** P3-n : état du serveur MCP de HA ; null : inconnu (option absente). */
export interface ServeurMcp {
  trouve: boolean;
  plusieurs: boolean;
  tous_outils: boolean | null;
  kanban_servi: boolean | null;
  exiger_admin: boolean | null;
  lecture_seule: boolean | null;
  non_admin_refuse: boolean | null;
}

/** P3-n : une ligne du journal des gestes via un assistant. */
export interface GesteAssistant {
  le: string;
  membre_id: string | null;
  compte: string | null;
  geste: string;
  resultat: "ok" | "refus";
  code: string | null;
  tickets: string[];
  titre: string | null;
  via: { plateforme: string | null; agent: string | null; client: string | null };
}

/** P3-n : réponse de assistants/etat. */
export interface EtatAssistants {
  reglages: ReglagesAssistants;
  candidats: CandidatAssistant[];
  serveur_mcp: ServeurMcp;
  adresse: { url: string; externe: boolean } | null;
  gestes_proposes: number;
  journal: GesteAssistant[];
}

/**
 * « ecrans » (P1-d) : écrans partagés changés, sans contenu : relire moi.
 * « recurrence » (P3-a) : règles des tâches récurrentes.
 * « etoiles » (P3-b) : compte d'un enfant (id), avec les mouvements de la publication.
 * « envie_proposee » (P3-h) : une envie de la liste des parents.
 * « assistants » (P3-n) : réglage « Assistants IA », ou un geste journalisé
 * (même objet) ; parents seulement.
 */
export type Collection =
  | "ticket"
  | "membre"
  | "groupe"
  | "projet"
  | "reglages"
  | "ecrans"
  | "recurrence"
  | "etoiles"
  | "modele"
  | "envie_proposee"
  | "assistants";
export type ActionChangement =
  | "cree"
  | "modifie"
  | "supprime"
  | "archive"
  | "desarchive";

export interface Changement {
  collection: Collection;
  action: ActionChangement;
  id: string | null;
  objet: unknown;
  /** P3-b, collection etoiles : mouvements de cette publication. */
  mouvements?: MouvementEtoiles[];
}

export type EvenementAbonnement =
  | ({ type: "instantane" } & Instantane)
  | {
      type: "changements";
      origine: { membre_id: string | null; ecran_partage: boolean } | null;
      changements: Changement[];
    }
  | { type: "fin"; raison: string };

/** Erreur renvoyée par le serveur, ou par la bibliothèque (code 3). */
export interface ErreurServeur {
  code: string | number;
  message?: string;
  /** Champs fautifs (P1-d) : chemins du schéma ou champ du modèle. */
  champs?: string[];
  /** P3-b, etoiles_insuffisantes : étoiles qui manquent. */
  manque?: number;
}

/** Raison qui empêche un compte d'être un écran partagé (commande utilisateurs). */
export type RaisonCompte = "inexistant" | "desactive" | "systeme" | "admin" | "lie";

/** Compte HA vu par les Paramètres (jamais son nom de connexion). */
export interface UtilisateurHA {
  id: string;
  nom: string;
  admin: boolean;
  actif: boolean;
  ecran: boolean;
  membre_id: string | null;
  eligible_ecran: boolean;
  raisons: RaisonCompte[];
}

/** P2-b : un téléphone d'un parent (commande notifications/destinataires). */
export interface CibleNotification {
  /** notify.mobile_app_… (avec lien) ou l'entité notify de repli (sans lien). */
  service: string;
  lien: boolean;
}

/** P2-b : un parent actif, ses téléphones et ses préférences. */
export interface Destinataire {
  membre_id: string;
  cibles: CibleNotification[];
  notifications_coupees: TypeNotification[];
}

/** P2-b : réponse de notifications/tester. */
export interface ResultatTest {
  envoyees: string[];
  erreurs: { service: string; message: string }[];
}
