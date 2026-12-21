/**
 * Dictionnaire français : tous les libellés du panneau, de la carte murale
 * et de son éditeur, repris des maquettes. Sa forme fait foi : les autres
 * langues (en.ts) en ont exactement les clés et les signatures (types.ts).
 */
import type { LimiteEnvies, PourModele, Statut } from "../api/types.ts";
import type { IdAvatar } from "../donnees/avatars.ts";
import type { IdEnvie } from "../donnees/envies.ts";
import type { NomMdi } from "../donnees/icones-mdi.ts";
import type { IdIdee } from "../donnees/idees.ts";
import type { IdPicto } from "../donnees/pictos.ts";
import type { CodeLangue } from "../i18n/codes.ts";

/** P3-b : « de Paul », « d'Anna » (élision devant une voyelle). */
export function de(prenom: string): string {
  return /^[aeiouyàâäéèêëîïôöùûü]/i.test(prenom) ? `d'${prenom}` : `de ${prenom}`;
}

/** P3-f : « A », « A et B », « A, B et C ». */
function enumerer(noms: readonly string[]): string {
  if (noms.length <= 1) return noms.join("");
  return `${noms.slice(0, -1).join(", ")} et ${noms[noms.length - 1]}`;
}

/** P3-f : message d'une application de modèle, mot pour mot celui de modeles.py (P3-e, 3.4.5). */
function messageApplication(m: {
  nom: string;
  pour: PourModele;
  crees: readonly string[];
  sautes: readonly string[];
  groupe: string;
  groupeCree: boolean;
}): string {
  if (m.pour === "groupe") {
    return m.groupeCree ? `« ${m.nom} » créé pour le groupe ${m.groupe}.` : `Rien de créé : le groupe ${m.groupe} l'a déjà.`;
  }
  const un = m.sautes.length === 1;
  const verbe = m.pour === "ensemble" ? (un ? "l'a déjà" : "l'ont déjà") : un ? "a déjà le sien" : "ont déjà le leur";
  const deja = m.sautes.length ? `${enumerer(m.sautes)} ${verbe}.` : "";
  if (!m.crees.length) return `Rien de créé : ${deja}`;
  const ensemble = m.pour === "ensemble" && m.crees.length > 1 ? ", ensemble" : "";
  const debut = `« ${m.nom} » créé pour ${enumerer(m.crees)}${ensemble}.`;
  return deja ? `${debut} ${deja}` : debut;
}

const toutesLesSemaines = (n: number) => (n > 1 ? `Toutes les ${n} semaines` : "Toutes les semaines");
const tousLesMois = (n: number) => (n > 1 ? `Tous les ${n} mois` : "Tous les mois");
const leJourDuMois = (n: number) => (n === -1 ? "le dernier jour" : n === 1 ? "le 1er" : `le ${n}`);

export const fr = {
  titre: "Kanban familial",
  colonnes: {
    idee: "Idées",
    a_faire: "À faire",
    en_cours: "En cours",
    en_attente: "En attente",
    fait: "Fait",
  } satisfies Record<Statut, string>,
  // Onglets courts du téléphone (maquette Mobile).
  colonnesCourtes: {
    idee: "Idées",
    a_faire: "À faire",
    en_cours: "En cours",
    en_attente: "Attente",
    fait: "Fait",
  } satisfies Record<Statut, string>,
  indications: { idee: "à valider" },
  vues: {
    globale: "Globale",
    projet: "Par projet",
    personne: "Par personne",
    mesTaches: "Mes tâches",
    menu: "Vues",
    choisir: "Vue affichée",
    enregistrer: "Enregistrer la vue actuelle…",
    nom: "Nom de la vue",
    valider: "Enregistrer",
    ouvrir: "Ouvrir",
    epingler: "Épingler",
    desepingler: "Désépingler",
    supprimer: "Supprimer",
    aucune: "Aucune vue enregistrée.",
    nomVide: "Donnez un nom à la vue.",
    nomLong: "40 caractères au plus.",
    tropDeVues: "20 vues au plus : supprimez-en une d'abord.",
    nonEnregistree: "Vue non enregistrée.",
    fermer: "Fermer",
  },
  filtres: {
    groupe: "Filtres",
    projets: "Projets",
    personnes: "Personnes",
    toutLeMonde: "Tout le monde",
    regrouper: "Regrouper",
    aucun: "Aucun",
    projet: "Projet",
    personne: "Personne",
    rechercher: "Rechercher un ticket",
    afficher: "Afficher",
    tousLesProjets: "Tous les projets",
    /** P3-c : sur une carte limitée à des projets, à la place de « Tous les projets ». */
    projetsDeLaCarte: (noms: readonly string[]) => `Projet${noms.length > 1 ? "s" : ""} : ${noms.join(", ")}`,
    couloirs: "Couloirs",
    parPersonne: "Par personne",
  },
  /** P3-l : filtrer dans chaque vue. */
  filtrer: {
    bouton: (n: number) => (n ? `Filtrer · ${n}` : "Filtrer"),
    boutonLu: (n: number) => (n ? `Filtrer, ${n} filtre${n > 1 ? "s" : ""} actif${n > 1 ? "s" : ""}` : "Filtrer"),
    titre: (vue: string) => `Filtrer « ${vue} »`,
    compteur: (n: number, total: number) => `${n} tâche${n > 1 ? "s" : ""} sur ${total}`,
    toutEffacer: "Tout effacer",
    voir: (n: number) => (n ? `Voir ${n} tâche${n > 1 ? "s" : ""}` : "Aucune tâche"),
    fermer: "Fermer les filtres",
    retirer: (nom: string) => `Retirer le filtre ${nom}`,
    actifs: "Filtres actifs",
    mot: "Un mot du titre ou une étiquette",
    motPuce: (mot: string) => `« ${mot} »`,
    projet: "Projet",
    personne: "Personne",
    priorite: "Priorité",
    echeance: "Échéance",
    nature: "Nature",
    etiquettes: "Étiquettes",
    echeances: {
      en_retard: "En retard",
      aujourdhui: "Aujourd'hui",
      sept_jours: "7 prochains jours",
      sans_date: "Sans date",
    },
    vide: "Aucune tâche ne correspond aux filtres.",
    videColonne: "Aucune tâche ici avec ces filtres.",
    /** Ticket qui sort des filtres après un geste (Q5). */
    masque: {
      cree: "Créé, mais masqué par les filtres",
      enregistre: "Enregistré, mais masqué par les filtres",
      deplace: "Déplacé, mais masqué par les filtres",
      fait: "C'est fait, mais le ticket est masqué par les filtres",
      modele: (n: number) => (n > 1 ? `${n} sont masqués par les filtres.` : "Masqué par les filtres."),
    },
  },
  carte: {
    prioritaire: "Prioritaire",
    enRetard: "En retard",
    aPrendre: "à prendre",
    proposeePar: (prenom: string) => `Proposée par ${prenom}`,
    ideeProposee: "Idée proposée",
    relance: (date: string) => `relance le ${date}`,
    /** P2-b : la date de relance est arrivée (travail quotidien de 8 h). */
    aRelancer: (date: string) => `à relancer depuis le ${date}`,
    faitLe: (date: string) => `fait le ${date}`,
    avec: (prenoms: string) => `avec ${prenoms}`,
    plus: (n: number) => `+${n}`,
    projetInconnu: "Projet inconnu",
    archive: "archivé",
    envoi: "Envoi…",
    ouvrir: (titre: string) => `${titre} : ouvrir l'aperçu`,
  },
  actions: {
    prendre: "Je m'en occupe",
    prendreEcran: "C'est moi !",
    rendre: "Je le rends",
    rendreEcran: "Pas moi",
    valider: "Valider",
    ecarter: "Écarter",
    go: "Go",
    goLong: "Commencer",
    fini: "Fini",
    finiLong: "Marquer comme fait",
    deplacerVers: "Déplacer vers…",
    fermer: "Fermer",
    annuler: "Annuler",
  },
  confirmation: {
    titre: "Écarter cette idée ?",
    texte: "Elle sera archivée.",
  },
  attente: {
    titre: (titre: string) => `Mettre en attente : ${titre}`,
    motif: "Motif",
    exemple: "Plombier le 4 déc.",
    relance: "Relancer le",
    valider: "Mettre en attente",
    motifObligatoire: "Le motif est obligatoire.",
  },
  apercu: {
    titre: "Aperçu du ticket",
    projet: "Projet",
    statut: "Statut",
    assignes: "Responsables",
    groupe: "Groupe",
    priorite: "Priorité",
    echeance: "Échéance",
    attente: "En attente",
    relance: "Relance",
    etiquettes: "Étiquettes",
    description: "Description",
    creePar: (prenom: string) => `Créé par ${prenom}`,
    /** P2-b : ticket créé par une action sans utilisateur. */
    creeParAutomatisation: "Créé par une automatisation",
    aRelancer: "à relancer",
    creeLe: (date: string) => `Créé le ${date}`,
    majLe: (date: string) => `Modifié le ${date}`,
    faitLe: (date: string) => `Fait le ${date}`,
    priorites: { basse: "Basse", normale: "Normale", haute: "Haute" },
    groupeAPrendre: (groupe: string) => `${groupe} · à prendre`,
    personne: "Personne",
    disparu: "Ce ticket n'est plus sur le tableau.",
  },
  personne: {
    aPrendre: (groupe: string) => `À prendre par le groupe ${groupe}`,
    aPrendreAide: "Le premier qui clique en devient responsable.",
    aValider: "À valider",
    rienAValider: "Rien à valider.",
    ideeDe: (prenom: string) =>
      /^[aeiouyàâäéèêëîïôöùûü]/i.test(prenom) ? `Idée d'${prenom}` : `Idée de ${prenom}`,
    enCours: (n: number, limite: number) => `${n} en cours sur ${limite}`,
    /** Une partie de la mention de « Mes tâches » (« 2 en cours »), jointes par « · ». */
    resumePartie: {
      en_cours: (n: number) => `${n} en cours`,
      a_faire: (n: number) => `${n} à faire`,
      en_attente: (n: number) => `${n} en attente`,
    },
    aPrendreCouloir: (groupe: string) => `${groupe} · à prendre`,
    sansResponsable: "Sans responsable",
  },
  projet: {
    onglets: "Projet affiché",
    resume: (n: number, idees: number) =>
      `${n} ticket${n > 1 ? "s" : ""} · ${idees} idée${idees > 1 ? "s" : ""} à valider`,
    avancement: "Avancement",
    faits: (f: number, t: number) => `${f} / ${t} faits`,
    aucun: "Aucun projet.",
  },
  mobile: {
    menu: "Menu de Home Assistant",
    colonnes: "Colonnes",
    vide: "Rien ici pour l'instant.",
  },
  compteur: (n: number, faits: string) =>
    `${n} ticket${n > 1 ? "s" : ""} · Fait : ${faits}`,
  faitsRecents: (jours: number) => (jours > 1 ? `${jours} derniers jours` : `${jours} dernier jour`),
  faitsTous: "tous",
  indicationFait: (jours: number) => `${jours} jour${jours > 1 ? "s" : ""}`,
  etat: {
    chargement: "Chargement du tableau…",
    deconnecte: "Connexion perdue · reconnexion…",
    indisponible: "Kanban indisponible",
    nonCharge: "Le Kanban familial n'est pas chargé dans Home Assistant.",
    sessionExpiree: "Session expirée : rechargez la page.",
  },
  bandeaux: {
    lectureSeule: "Lecture seule : votre compte n'est lié à aucun membre.",
    lectureSeuleArchive: "Lecture seule : votre membre est archivé ; un parent peut le réactiver.",
    sansMembre:
      "Vous n'êtes lié à aucun membre : « Mes tâches » n'est pas disponible.",
    nouvelleVersion: "Une nouvelle version du Kanban est disponible.",
    recharger: "Recharger",
    protocole: "Version du serveur incompatible : rechargez la page.",
  },
  ecran: {
    quiEsTu: "Qui es-tu ?",
    note: "Écran partagé : ce que tu fais ensuite est noté à ton nom.",
    taches: (n: number) => `${n} tâche${n > 1 ? "s" : ""}`,
    aucunEnfant:
      "Aucun enfant n'est encore enregistré. Un parent peut en ajouter dans les Paramètres.",
    tuEs: (prenom: string) => `Tu es ${prenom}`,
    pasMoi: "Ce n'est pas moi",
  },
  erreurs: {
    refusee: "Action refusée",
    limite: "Limite atteinte",
    conflitVersion: "Ticket modifié ailleurs",
    conflitVersionTexte:
      "Ce ticket vient d'être modifié sur un autre écran. Il a été remis à jour : recommencez si besoin.",
    impossible: "Action impossible",
    introuvable: "Introuvable",
    indisponible: "Kanban indisponible",
    connexionPerdue: "Connexion perdue",
    deplacementPerdu: "Le déplacement n'a pas été enregistré.",
    actionPerdue: "L'action n'a pas été enregistrée.",
    erreur: "Erreur",
    inattendue: "Erreur inattendue.",
    glissementAnnule: "Ce ticket vient d'être modifié sur un autre écran.",
    limiteMessage: (limite: number) =>
      `Limite atteinte : ${limite} ticket${limite > 1 ? "s" : ""} en cours au maximum.`,
    /**
     * P3-f (repli Q1) : refus du serveur dans une langue autre que la sienne.
     * En français, le message du serveur est montré tel quel.
     */
    serveur: {
      unauthorized: "Vous n'avez pas le droit de faire cela.",
      invalid_format: "Certains champs ne sont pas valides.",
      conflict: "C'est impossible pour l'instant.",
      not_found: "Introuvable : il a peut-être été supprimé.",
      limite_en_cours: "Termine d'abord une tâche : la limite d'en-cours est atteinte.",
      etoiles_insuffisantes: (n: number) => `Il manque ${n} étoile${n > 1 ? "s" : ""}.`,
      limite_envies: "C'est tout pour aujourd'hui, reviens demain !",
      autre: "C'est impossible pour l'instant.",
    },
  },
  notifications: { fermer: "Fermer le message", region: "Messages", regionInfo: "Informations" },
  /** P2-a : membres et groupes archivés encore visibles (historique). */
  archives: {
    mot: "archivé",
    mention: (nom: string) => `${nom} (archivé)`,
  },

  // ------------------------------------------------------------------
  // P3-m : panneaux réduits ou ouverts

  panneaux: {
    toutReduire: "Tout réduire",
    toutOuvrir: "Tout ouvrir",
    reduireColonne: (nom: string) => `Réduire la colonne ${nom}`,
    ouvrirColonne: (nom: string, tickets: string) => `Ouvrir la colonne ${nom}, ${tickets}`,
    reduireCouloir: (nom: string) => `Réduire le couloir ${nom}`,
    ouvrirCouloir: (nom: string) => `Ouvrir le couloir ${nom}`,
    tickets: (n: number) => (n === 0 ? "aucun ticket" : n === 1 ? "1 ticket" : `${n} tickets`),
    ecrans: (n: number) => (n === 0 ? "aucun écran" : n === 1 ? "1 écran" : `${n} écrans`),
    parents: (n: number) => (n === 0 ? "aucun parent" : n === 1 ? "1 parent" : `${n} parents`),
    regles: (n: number) => (n === 0 ? "aucune règle" : n === 1 ? "1 règle" : `${n} règles`),
    options: "Langue, limites, étoiles et envies",
    erreur: "Erreur à voir",
  },

  // ------------------------------------------------------------------
  // P1-d : fiche ticket, picto, nature, Paramètres

  natures: {
    obligatoire: "Obligatoire",
    coup_de_main: "Coup de main",
    coupDeMainEtoile: "Coup de main ★",
    choisiParUnParent: "choisie par un parent",
    etoile: "Coup de main",
    etoileTitre: "Coup de main : rapporte une étoile à l'enfant qui le finit",
  },
  creation: {
    nouveauTicket: "Nouveau ticket",
    jaiUneIdee: "J'ai une idée",
    plusColonne: (colonne: string) => `Nouveau ticket dans ${colonne}`,
    ideeColonne: "Proposer une idée",
    flottant: "Nouveau ticket",
  },
  fiche: {
    /** P3-e : action secondaire d'un parent, en édition. */
    enregistrerCommeModele: "Enregistrer comme modèle",
    titreFiche: "Ticket",
    fermer: "Fermer la fiche",
    titre: "Titre",
    titreExemple: "Réparer la fuite du lavabo",
    colonne: "Colonne",
    motif: "En attente de quoi ? (obligatoire)",
    motifExemple: "Plombier le 4 décembre",
    relance: "Relancer le",
    assignes: "Assigné à",
    ouGroupe: "ou un groupe",
    projet: "Projet",
    archive: "archivé",
    echeance: "Échéance",
    heure: "Heure",
    priorite: "Priorité",
    nature: "Nature",
    natureAide: "seul un coup de main rapporte une étoile à l'enfant qui le finit",
    natureProjet: (projet: string, nature: string) =>
      `Prérempli avec celle du projet (${projet} : ${nature.toLowerCase()}). Réservé aux parents.`,
    natureIdee: "Valeur du projet, appliquée à la validation. Réservé aux parents.",
    natureTicket: "Réservé aux parents.",
    picto: "Picto",
    pictoAide: "facultatif : à côté du titre sur les cartes, en grand en mode enfants",
    chercherIcone: "Chercher une icône",
    aucun: "Aucun",
    pictoChoisi: "Picto du ticket",
    pictoActuel: (p: string) => `Picto actuel : ${p}`,
    repeter: "Répéter",
    bientot: "bientôt",
    description: "Description",
    ecrire: "Écrire",
    apercu: "Aperçu",
    apercuVide: "Rien à afficher.",
    etiquettes: "Étiquettes",
    ajouterEtiquette: "+ Ajouter",
    nouvelleEtiquette: "Nouvelle étiquette",
    retirerEtiquette: (e: string) => `Retirer l'étiquette ${e}`,
    historique: (auteur: string | null, cree: string, maj: string, automatisation = false) =>
      `${
        auteur
          ? `Créé par ${auteur} le ${cree}`
          : automatisation
            ? `Créé par une automatisation le ${cree}`
            : `Créé le ${cree}`
      } · Modifié le ${maj}`,
    enregistrer: "Enregistrer",
    annuler: "Annuler",
    supprimer: "Supprimer",
    archiver: "Archiver",
    valider: "Valider",
    ecarter: "Écarter",
    envoi: "Envoi…",
    modifieAilleurs: "Ce ticket vient d'être modifié sur un autre écran.",
    nonEnregistre: "Vos changements n'ont pas été enregistrés.",
    recharger: "Recharger",
    votreTexte: "Votre texte (à recopier si besoin)",
    disparu: "Ce ticket n'est plus sur le tableau.",
    connexionPerdue: "Connexion perdue : le ticket n'a pas été enregistré.",
    droitsChanges: "Vos droits ont changé : la fiche s'est fermée sans rien enregistrer.",
    choixIdee: "Ce que tu proposes",
    cestUneIdee: "C'est une idée",
    jeMenOccupe: "Je m'en occupe",
    ideePartie: "Ton idée est partie ! Un parent va la regarder.",
    ticketCree: "C'est noté !",
    confirmer: {
      ecarter: "Écarter cette idée ? Elle sera archivée.",
      archiver: "Archiver ce ticket ? Il quitte le tableau et reste dans l'historique.",
      supprimer:
        "Supprimer définitivement ce ticket ? Préférez Archiver pour garder l'historique.",
      boutonEcarter: "Écarter",
      boutonArchiver: "Archiver",
      boutonSupprimer: "Supprimer définitivement",
      abandonner: "Abandonner les changements ?",
      boutonAbandonner: "Abandonner",
    },
    erreurs: {
      titreVide: "Le titre est obligatoire.",
      motifVide: "Le motif est obligatoire en attente.",
      heureSansDate: "Une heure demande une date.",
      picto: "Un seul émoji, ou une icône mdi:nom.",
      projetVide: "Choisissez un projet.",
      tropLong: (max: number) => `${max} caractères au plus.`,
      tropEtiquettes: (max: number) => `${max} étiquettes au plus.`,
      etiquetteLongue: (max: number) => `${max} caractères au plus par étiquette.`,
    },
  },
  icones: {
    titre: "Chercher une icône",
    recherche: "Rechercher (balai, dents, chien…)",
    aucune: "Aucune icône trouvée.",
    utiliser: (nom: string) => `Utiliser ${nom}`,
    picker: "Toutes les icônes de Home Assistant",
  },
  parametres: {
    entree: "Paramètres",
    titre: "Paramètres du Kanban",
    reserve: "Réservé aux parents",
    retour: "← Tableau",
    archiver: "Archiver",
    reactiver: "Réactiver",
    ouvertsAReassigner: "Tickets ouverts à réassigner ou à finir :",
    etAutres: (n: number) => `… et ${n} autre${n > 1 ? "s" : ""}`,
    archives: {
      titre: "Archivés",
      membres: "Membres",
      groupes: "Groupes",
      aide: "Un membre ou un groupe archivé n'apparaît plus dans les choix. Son historique reste.",
      reactiverNom: (nom: string) => `Réactiver ${nom}`,
    },
    refuses: "Paramètres réservés aux parents.",
    chargement: "Chargement des comptes…",
    erreurComptes: "Impossible de lire les comptes Home Assistant.",
    enregistrer: "Enregistrer",
    annuler: "Annuler",
    supprimer: "Supprimer",
    modifier: "Modifier",
    nomVide: "Le nom est obligatoire.",
    membres: {
      titre: "Membres",
      ajouter: "+ Ajouter un membre",
      nouveau: "Nouveau membre",
      prenom: "Prénom",
      prenomVide: "Le prénom est obligatoire.",
      role: "Rôle",
      parent: "Parent",
      enfant: "Enfant",
      couleur: "Couleur",
      couleurLibre: "Autre couleur",
      avatar: "Avatar",
      initiales: "Initiales",
      avatarActuel: "Avatar actuel",
      kawaii: "Avatars kawaii",
      kawaiiAide: "Le cercle prend la couleur du membre.",
      personne: "Personne Home Assistant",
      aucune: "Aucune",
      personneTexte: "person.nom (facultatif)",
      compte: "Compte Home Assistant",
      aucunCompte: "Aucun",
      sansCompte: "Pas de compte, utilise la tablette",
      enfantSansCompte: "Les enfants n'ont pas de compte : ils utilisent l'écran partagé.",
      delier: "Délier",
      lieA: (nom: string) => `Lié au compte ${nom}`,
      soiMeme: "C'est votre membre : rôle, compte et suppression sont bloqués.",
      historique: "A un historique : archivez-le plutôt.",
      historiqueAide:
        "Archivez-le plutôt : il disparaît des choix, son historique reste et vous pourrez le réactiver.",
      confirmerArchivage: (prenom: string) =>
        `Archiver ${prenom} ? Ce membre disparaît des choix et ses capteurs sont retirés. Son historique reste ; vous pourrez le réactiver.`,
      soiArchiver: "C'est votre membre : vous ne pouvez pas l'archiver.",
      confirmerSuppression: (prenom: string) => `Supprimer ${prenom} ?`,
      modifierNom: (prenom: string) => `Modifier ${prenom}`,
      /** P2-b : téléphones d'un parent pour les notifications. */
      telephones: (n: number) => `Notifications : ${n} téléphone${n > 1 ? "s" : ""}`,
      aucunTelephone: "Notifications : aucun téléphone",
      raisons: {
        ecran: "écran partagé",
        desactive: "désactivé",
        lie: "déjà lié à un membre",
        inexistant: "inexistant",
      },
    },
    groupes: {
      titre: "Groupes",
      creer: "+ Créer un groupe",
      nom: "Nom",
      membres: "Membres",
      regles: {
        parent: "automatique : rôle Parent",
        enfant: "automatique : rôle Enfant",
        tous: "automatique",
        libre: "choisis",
      },
      parDefaut: "Groupe par défaut : seul son nom se change.",
      confirmerSuppression: (nom: string) => `Supprimer le groupe ${nom} ?`,
      refusAide: "Réassignez ses tickets, ou archivez le groupe.",
      confirmerArchivage: (nom: string) =>
        `Archiver le groupe ${nom} ? Il disparaît des choix ; ses membres ne changent pas. Vous pourrez le réactiver.`,
      modifierNom: (nom: string) => `Modifier le groupe ${nom}`,
    },
    projets: {
      titre: "Projets",
      nouveau: "+ Nouveau projet",
      nom: "Nom",
      icone: "Icône",
      couleur: "Couleur",
      ouverts: (n: number) => `${n} ouvert${n > 1 ? "s" : ""}`,
      archive: "archivé",
      natureParDefaut: "Tâches par défaut",
      natureLibelle: (nom: string) => `Nature par défaut des tâches du projet ${nom}`,
      note:
        "La nature par défaut préremplit chaque nouveau ticket du projet ; un parent peut la changer ticket par ticket. Seuls les coups de main rapportent des étoiles aux enfants.",
      archiver: "Archiver",
      desarchiver: "Désarchiver",
      archiverPlutot: "Archiver ce projet",
      entite: (id: string) => `Liste Home Assistant : ${id}`,
      confirmerSuppression: (nom: string) => `Supprimer le projet ${nom} ?`,
      modifierNom: (nom: string) => `Modifier le projet ${nom}`,
    },
    options: {
      titre: "Options",
      ecrans: "Écrans partagés",
      comptesDeclares: "Comptes déclarés",
      aucunCompte: "Aucun compte disponible.",
      compteEcran: "écran partagé · droits d'un enfant",
      compteLecteur: "non administrateur · lecture seule",
      nonConforme: (raisons: string) => `non conforme : ${raisons}`,
      raisons: {
        inexistant: "inexistant",
        desactive: "désactivé",
        systeme: "compte système",
        admin: "administrateur",
        lie: "lié à un membre",
      } as Record<string, string>,
      confirmerAjout: (nom: string) =>
        `Déclarer ${nom} écran partagé ? Il aura les droits d'un enfant et agira au nom de l'enfant choisi.`,
      confirmerRetrait: (nom: string) =>
        `Retirer ${nom} des écrans partagés ? Il ne pourra plus que lire le tableau.`,
      confirmerRetraitAdmin: (nom: string) =>
        `Retirer ${nom} des écrans partagés ? Il retrouvera les droits d'un parent (administrateur Home Assistant).`,
      confirmerRetraitLie: (nom: string, membre: string) =>
        `Retirer ${nom} des écrans partagés ? Il retrouvera les droits de ${membre}.`,
      confirmer: "Confirmer",
      droits: "Droits",
      droitsTexte: "Ceux d'un enfant : proposer une idée, prendre et déplacer ses tickets.",
      quiAgit: "Qui agit",
      quiAgitTexte:
        "L'enfant qui touche son avatar (« C'est moi »). C'est son nom qui reste dans l'historique.",
      rappel:
        "Seuls les parents ont un compte Home Assistant. Tout parent gère les membres, groupes, projets et réglages, même s'il n'est pas administrateur de Home Assistant. Un administrateur non lié à un membre est traité comme un parent ; tout autre compte non lié ne peut que lire.",
      enfantsCreent: "Les enfants créent des tickets directement",
      enfantsCreentAide: "Désactivé par défaut : leurs ajouts arrivent dans Idées.",
      faitsVisibles: "Tickets faits visibles pendant",
      faitsVisiblesAide: "Puis ils passent dans l'historique.",
      faitsTousVisibles: "Les tickets faits restent visibles.",
      /** Unité après le nombre de jours (« 1 jour », « 2 jours »). */
      jours: (n: number) => (n > 1 ? "jours" : "jour"),
      limite: "Limite d'en-cours des enfants",
      limiteAide: "Pour les enfants seulement. Un parent peut la dépasser.",
      parEnfant: "par enfant",
      borne: (min: number, max: number) => `Entre ${min} et ${max}.`,
      /** P3-b : boîte à idées, étoiles, prix d'une envie. */
      boite: "Boîte à idées",
      boiteAide: "Tout le monde propose, un parent valide ou écarte.",
      etoiles: "Étoiles en mode enfants",
      etoilesAide: "Un coup de main fini rapporte une étoile. Chaque enfant ne voit que les siennes.",
      /** P3-h : renommé (nom technique prix_envie inchangé). */
      prixEnvie: "Prix d'une envie écrite par un enfant",
      prixEnvieAide:
        "Quand un enfant écrit sa propre envie (« J'ai une autre envie »). C'est l'ancien « Prix d'une envie ».",
      prixEtoiles: (n: number) => `${n} étoile${n > 1 ? "s" : ""}`,
      moinsCher: "Moins cher",
      plusCher: "Plus cher",
      /** P3-f : le choix « Langue » (maquette Parametres). */
      langue: "Langue",
      langueAuto: "Comme Home Assistant",
      langueAideAuto: (ici: string) =>
        `Panneau, carte murale et notifications. Chaque compte suit la langue de son profil Home Assistant (ici : ${ici}).`,
      /** Repli Q3 : les notifications suivent la langue du système, pas celle du profil. */
      langueAideNotifications: (ici: string) =>
        `Les notifications suivent la langue du système Home Assistant (ici : ${ici}).`,
      langueAideForcee: (langue: string) =>
        `Panneau, carte murale et notifications, en ${langue} pour toute la famille, quel que soit le profil.`,
    },
    /** P3-b : carte « Tirelires » (comptes, journal, correction). */
    tirelires: {
      titre: "Tirelires",
      aide: "Les étoiles se gagnent toutes seules. Un parent corrige un solde, avec un motif : la correction reste dans l'historique.",
      disponible: (n: number) => `${n} ★`,
      disponibleLong: (n: number) => `${n} étoile${n > 1 ? "s" : ""} à dépenser`,
      reserve: (n: number) => `${n} de côté`,
      semaine: (n: number) => `${n} cette semaine`,
      corriger: "Corriger",
      corrigerNom: (prenom: string) => `Corriger les étoiles ${de(prenom)}`,
      historique: "Historique",
      historiqueNom: (prenom: string) => `Historique des étoiles ${de(prenom)}`,
      masquer: "Masquer",
      montant: "Correction",
      moins: "Retirer une étoile",
      plus: "Ajouter une étoile",
      motif: "Motif (facultatif)",
      motifExemple: "anniversaire",
      apercu: (avant: number, apres: number) => `${avant} → ${apres}`,
      negatif: (n: number) => `Au plus −${n} : le solde ne descend pas sous zéro.`,
      nul: "Choisissez un nombre d'étoiles à ajouter ou à retirer.",
      enregistrer: "Enregistrer",
      annuler: "Annuler",
      chargement: "Lecture de l'historique…",
      aucun: "Aucun mouvement.",
      erreurJournal: "Impossible de lire l'historique.",
      archives: (n: number) => `Enfants archivés (${n})`,
      par: (qui: string) => `par ${qui}`,
      parAutomatisation: "par une automatisation",
      lignes: {
        gain: (titre: string) => `+1 · ${titre}`,
        retrait: (montant: number, raison: string, titre: string) =>
          `${montant === 0 ? "0" : `−${Math.abs(montant)}`} · ${raison}${titre ? ` · ${titre}` : ""}`,
        tirelireVide: " (tirelire vide)",
        reservation: (n: number, titre: string) => `−${n} réservée${n > 1 ? "s" : ""} · ${titre}`,
        debit: (n: number, titre: string) => `${n} prise${n > 1 ? "s" : ""} · ${titre} (envie acceptée)`,
        remboursement: (n: number, titre: string) => `+${n} rendue${n > 1 ? "s" : ""} · ${titre}`,
        correction: (montant: number, motif: string) =>
          `Correction ${montant > 0 ? "+" : "−"}${Math.abs(montant)}${motif ? ` · ${motif}` : ""}`,
      },
      raisons: {
        sortie_fait: "ressortie de Fait",
        nature: "plus un coup de main",
        assignes: "réassignée",
        autre: "retirée",
      },
    },
    /** P2-b : carte « Notifications aux parents » (maquette Paramètres). */
    notifications: {
      titre: "Notifications aux parents",
      companion: "sur l'app Companion",
      famille: "Pour toute la famille",
      parents: "Pour chaque parent",
      types: {
        assignation: {
          libelle: "Un ticket confié à un parent",
          aide: "Ou un ticket de son groupe, s'il n'est encore à personne.",
          court: "Confié",
        },
        fait_enfant: {
          libelle: "Un enfant a fini une tâche",
          aide: "Les parents sont prévenus, sauf celui qui l'a passée en Fait.",
          court: "Fini",
        },
        idee: {
          libelle: "Une idée attend d'être validée",
          aide: "Le lien ouvre l'idée : la valider ou l'écarter.",
          court: "Idée",
        },
        relance: {
          libelle: "Relance d'un ticket en attente",
          aide: "Le jour de sa date de relance, à 8 h.",
          court: "Relance",
        },
        /** P3-g : maquette ParametresValidation. */
        verification: {
          libelle: "Un coup de main attend ma vérification",
          aide: "Valider ou « Pas encore » depuis la notification.",
          court: "À vérifier",
        },
      },
      telephones: (n: number) => `${n} téléphone${n > 1 ? "s" : ""}`,
      sansLien: "sans lien vers le ticket",
      aucunTelephone:
        "Aucun téléphone trouvé : renseignez sa personne (person.*) dans sa fiche, ou liez son compte, puis installez l'app Companion.",
      chargement: "Recherche des téléphones…",
      erreurLecture: "Impossible de lire les téléphones des parents.",
      coupeFamille: "coupé pour toute la famille",
      choixDe: (prenom: string) => `Notifications de ${prenom}`,
      caseDe: (type: string, prenom: string) => `${type} : ${prenom}`,
      tester: "Envoyer un test",
      testerDe: (prenom: string) => `Envoyer un test à ${prenom}`,
      envoi: "Envoi…",
      testEnvoye: (n: number) => `Test envoyé à ${n} téléphone${n > 1 ? "s" : ""}.`,
      testErreur: (services: string) => `Échec de l'envoi : ${services}.`,
      aucunParent: "Aucun parent actif.",
    },
    /** P3-g : réglage « Coups de main à vérifier » du bloc Étoiles (maquette ParametresValidation). */
    verification: {
      titre: "Coups de main à vérifier",
      nouveau: "nouveau",
      aide: "Pour les enfants cochés, un parent vérifie la tâche avant que l'étoile arrive. Désactivé par défaut.",
      effetOui: "Un parent vérifie d'abord",
      effetNon: "L'étoile arrive tout de suite",
      enAttente: (n: number) => `${n} en attente`,
      enAttenteLong: (n: number) => `${n} tâche${n > 1 ? "s" : ""} en attente de vérification`,
      garde: (prenom: string, n: number) =>
        `${prenom} a ${n} tâche${n > 1 ? "s" : ""} en attente : ${n > 1 ? "elles restent" : "elle reste"} à vérifier. Les prochaines rapporteront l'étoile tout de suite.`,
      regle:
        "Les tâches déjà en attente restent à vérifier, même si on décoche l'enfant. Un parent qui passe lui-même la tâche dans Fait donne l'étoile tout de suite.",
      enClair: "En clair",
      clairOui: (prenoms: readonly string[]) =>
        `${enumerer(prenoms)} : l'étoile arrive quand un parent a vérifié la tâche.`,
      clairNon: (prenoms: readonly string[]) => `${enumerer(prenoms)} : l'étoile arrive dès que la tâche est finie.`,
      clairOu:
        "À vérifier sur le téléphone : la notification (Valider ou Pas encore) ou la liste « À vérifier » du panneau. « Pas encore » renvoie la carte dans À faire, sans étoile, avec un mot facultatif.",
      aucunEnfant: "Aucun enfant actif.",
    },
    /** P3-h : section « Envies proposées par les parents » (maquette ParametresEnvies). */
    envies: {
      titre: "Envies proposées par les parents",
      nombre: (n: number) => `${n} envie${n > 1 ? "s" : ""}`,
      vide: "liste vide",
      aide: "Les enfants les voient d'abord, de la moins chère à la plus chère, avant d'écrire la leur. Liste vide : ils écrivent directement leur envie. À la mise à jour, la liste reprend les quatre envies d'avant, au même prix.",
      liste: "Liste des envies proposées",
      glisser: "Glisser pour réordonner",
      poignee: (titre: string) => `Glisser pour réordonner « ${titre} »`,
      position: (titre: string, rang: number, total: number) => `« ${titre} » : ${rang} sur ${total}`,
      modifier: (titre: string) => `Modifier « ${titre} »`,
      retirer: (titre: string) => `Retirer « ${titre} »`,
      retirerCourt: "Retirer",
      prix: (n: number) => `Prix : ${n} étoile${n > 1 ? "s" : ""}`,
      moinsCher: (titre: string) => `« ${titre} » moins chère`,
      plusCher: (titre: string) => `« ${titre} » plus chère`,
      tous: "Tous les enfants",
      certains: "Certains",
      seulement: (noms: readonly string[]) => `${enumerer(noms)} seulement`,
      uneSeuleFois: "Une seule fois",
      uneSeuleFoisCourt: "une seule fois",
      uneSeuleFoisAide: "Elle sort de la liste une fois accordée. Sinon, elle reste.",
      listeVide: (n: number) =>
        `Aucune envie proposée. Les enfants écrivent directement la leur, à ${n} étoile${n > 1 ? "s" : ""}.`,
      /** « Enfant 1 voit 6 envies (de 2 à 12 étoiles), Enfant 2 7 (…). Enfant 3 n’en voit aucune. » */
      resume: (vues: readonly { prenom: string; nombre: number; min: number; max: number }[]) => {
        const etoiles = (n: number) => `${n} étoile${n > 1 ? "s" : ""}`;
        const fourchette = (v: { min: number; max: number }) =>
          v.min === v.max ? `(${etoiles(v.min)})` : `(de ${v.min} à ${etoiles(v.max)})`;
        const avec = vues.filter((v) => v.nombre > 0);
        const sans = vues.filter((v) => v.nombre === 0);
        const phrases: string[] = [];
        if (avec.length) {
          const morceaux = avec.map((v, i) =>
            i === 0
              ? `${v.prenom} voit ${v.nombre} envie${v.nombre > 1 ? "s" : ""} ${fourchette(v)}`
              : `${v.prenom} ${v.nombre} ${fourchette(v)}`,
          );
          phrases.push(`${morceaux.join(", ")}.`);
        }
        if (sans.length) {
          const noms = enumerer(sans.map((v) => v.prenom));
          phrases.push(sans.length > 1 ? `${noms} n'en voient aucune.` : `${noms} n'en voit aucune.`);
        }
        phrases.push("Une envie demandée garde son titre et son prix, même si vous les changez ensuite.");
        return phrases.join(" ");
      },
      retiree: (titre: string) => `« ${titre} » retirée de la liste.`,
      annuler: "Annuler",
      ajouter: "Ajouter une envie",
      nouvelle: "Nouvelle envie",
      idees: "Des idées en un toucher",
      ideesPrefixe: "Idées :",
      dejaLa: (n: number) =>
        n > 1 ? `(${n} autres idées sont déjà dans la liste)` : "(une autre idée est déjà dans la liste)",
      pictoLibelle: "Picto",
      picto: (picto: string) => `Picto ${picto} : toucher pour changer`,
      champTitre: "Titre (ce que voit l'enfant)",
      champTitreCourt: "Titre de l'envie",
      exemple: "Par ex. : Pizza maison le samedi",
      champPrix: "Prix (1 à 50)",
      champPrixCourt: "Prix",
      pourQui: "Pour qui",
      boutonAjouter: (n: number) => `Ajouter l'envie · ${n} étoile${n > 1 ? "s" : ""}`,
      enregistrer: "Enregistrer",
      fermer: "Annuler",
      auMoinsUn: "Choisissez au moins un enfant",
      titreObligatoire: "Donnez un titre à l'envie.",
      envoi: "Envoi…",
      ajoutee: (titre: string, n: number) => `« ${titre} » ajoutée, à ${n} étoile${n > 1 ? "s" : ""}.`,
      enregistree: (titre: string) => `« ${titre} » enregistrée. Une demande déjà faite garde son ancien prix.`,
    },
    /** P3-k : limite d'envies par jour (« aucune », ou un nombre). */
    limiteEnvies: {
      titre: "Envies par jour et par enfant",
      aide: "Compte chaque envie demandée aujourd'hui, choisie ou écrite. Une envie refusée ne compte plus. Les idées restent gratuites et sans limite.",
      aucune: "Pas de limite",
      parJour: (n: number) => `${n} par jour`,
      parEnfant: "Pour chaque enfant",
      commeFamille: (limite: LimiteEnvies) =>
        `Comme la famille (${limite === "aucune" ? "pas de limite" : `${limite} par jour`})`,
      pour: (prenom: string) => `Envies par jour pour ${prenom}`,
      enClair: "En clair",
      clair: (prenom: string, limite: LimiteEnvies) =>
        `${prenom} : ${limite === "aucune" ? "pas de limite" : `${limite} envie${limite > 1 ? "s" : ""} par jour`}`,
      bloquer: "Pour bloquer toutes les envies, fermez la boîte à idées ou mettez les étoiles en pause.",
    },
    /** P3-n : bloc « Assistants IA » (maquettes ParametresAssistants et ParametresMobile). */
    assistants: {
      titre: "Assistants IA",
      intro:
        "Demander à Claude, à Gemini ou à Assist de lister vos tâches, de les faire avancer ou d'en créer. Chaque geste passe par Home Assistant, avec les droits de votre compte.",
      autoriser: "Autoriser les assistants",
      nouveau: "nouveau",
      aideAutoriser:
        "Éteint par défaut. Éteint, aucun assistant ne voit le Kanban : ses gestes disparaissent de Home Assistant.",
      eteintExplication:
        "Allumez-le pour choisir ce que les assistants peuvent faire, qui peut s'en servir, et voir l'adresse à leur donner.",
      peuvent: "Ce qu'ils peuvent faire",
      lire: "Lire seulement",
      lireTexte: "Lister, chercher, résumer : mes tâches, celles d'un membre ou d'un projet, en retard, du jour.",
      agir: "Lire et agir",
      agirTexte:
        "En plus : créer, déplacer, terminer, prendre, réassigner, changer l'échéance, ajouter une note, archiver. L'assistant demande votre accord avant chaque changement.",
      jamais:
        "Jamais par un assistant : supprimer, vider les archives, gérer les membres, les groupes, les projets, les réglages, les étoiles, les modèles et les tâches récurrentes. Ces gestes restent dans le panneau.",
      qui: "Qui peut s'en servir",
      quiAide:
        "Chacun parle à l'assistant avec son propre compte Home Assistant, et agit avec ses droits. Un compte non coché reçoit « Les assistants ne sont pas autorisés pour votre compte ».",
      effetAgir: "Parent : lit et agit, comme dans le panneau",
      effetLire: "Parent : lit seulement",
      effetNon: "Pas d'assistant pour ce compte",
      nonConcerne: "Pas de compte Home Assistant : non concernée",
      adminSansMembre: (nom: string) => `${nom} (administrateur, sans membre)`,
      aucunCandidat: "Aucun compte de parent n'est lié à un compte Home Assistant.",
      recoit: "Ce que l'assistant reçoit",
      recoitAide:
        "L'assistant envoie ce qu'il lit au service d'IA que vous avez choisi (Anthropic, Google…). Le Kanban n'en envoie que le nécessaire.",
      etoiles: "Étoiles et envies des enfants",
      etoilesOui: "Allumé : les tirelires et les envies en attente sont lisibles par l'assistant.",
      etoilesNon:
        "Éteint par défaut : ni les tirelires ni les envies ne quittent la maison. Les autres tâches des enfants restent lisibles.",
      envoye: "Envoyé",
      envoyeTexte:
        "Les tâches que votre compte voit : titre, projet, colonne, prénoms des assignés, échéance, motif d'attente. Les noms des projets et des membres.",
      jamaisEnvoye: "Jamais envoyé",
      jamaisEnvoyeTexte:
        "Avatars, couleurs, comptes et identifiants Home Assistant, téléphones, réglages, journal des étoiles, tâches archivées de plus de 30 jours.",
      brancher: "Brancher un assistant",
      brancherAide:
        "Une fois pour toute la maison : ajoutez l'intégration « Model Context Protocol » de Home Assistant et cochez « Kanban familial ». Ensuite, chaque parent branche son assistant avec cette adresse.",
      adresse: "Adresse du serveur MCP",
      copier: "Copier",
      copiee: "Copiée",
      adresseLocale:
        "Adresse locale : elle ne marche qu'à la maison. Pour Claude ou Gemini, renseignez l'URL externe de Home Assistant (Paramètres › Système › Réseau).",
      sansAdresse: "Home Assistant ne connaît pas son adresse : renseignez-la dans Paramètres › Système › Réseau.",
      mcpOk: (n: number) =>
        `Serveur MCP de Home Assistant trouvé, API « Kanban familial » cochée : ${n} geste${n > 1 ? "s" : ""} proposé${n > 1 ? "s" : ""}`,
      mcpAbsent: "Serveur MCP de Home Assistant introuvable : ajoutez-le dans Paramètres › Système › IA.",
      mcpNonServi: "Le serveur MCP ne sert pas le Kanban : cochez « Kanban familial » dans ses options.",
      mcpTous:
        "Le serveur MCP sert tous les outils d'IA (« Expose all AI tools ») : il exige alors un compte administrateur. Pour un parent non administrateur, décochez-le et cochez « Kanban familial ».",
      mcpLectureSeule: "Le serveur MCP est en lecture seule (« Read-only ») : les gestes d'écriture n'y sont pas proposés.",
      mcpPlusieurs: "Plusieurs serveurs MCP sont configurés : gardez-en un seul.",
      nonAdmin: (noms: readonly string[]) =>
        `${enumerer(noms)} n'${noms.length > 1 ? "ont" : "a"} pas de compte administrateur : le serveur MCP ${noms.length > 1 ? "les" : "le"} refusera tant que « Require an administrator account » est coché dans ses options.`,
      clients: "Guide pas à pas",
      claude: "Claude",
      claudeTexte: "Ordinateur, web et téléphone : un connecteur personnalisé.",
      gemini: "Gemini CLI",
      geminiTexte: "Sur un ordinateur, avec un jeton d'accès.",
      assist: "Assist",
      assistTexte: "À la voix ou au clavier, dans Home Assistant.",
      /** Relit l'état du serveur MCP (réglé dans un autre onglet). */
      reverifier: "Vérifier de nouveau",
      /** Page du guide pas à pas dans cette langue. */
      guidePage: "assistants.md",
      guideLien: (client: string) => `Guide pas à pas : ${client}`,
      journal: "Derniers gestes via un assistant",
      journalMention: "les 100 derniers",
      journalVide: "Aucun geste pour l'instant.",
      journalAide:
        "Les refus y figurent aussi. Les événements kanban_familial_ticket_* portent « via un assistant », pour vos automatisations.",
      voir100: "Voir les 100",
      voirMoins: "Voir les 10 derniers",
      quiInconnu: "Sans compte",
      refuse: (motif: string) => `refusé : ${motif}`,
      gestes: {
        mes_taches: "a demandé ses tâches",
        taches: "a lu des tâches",
        chercher: "a cherché des tâches",
        tache: "a lu une tâche",
        famille: "a lu la famille et les projets",
        envies: "a lu les envies",
        creer: "a créé",
        deplacer: "a déplacé",
        prendre: "a pris",
        assigner: "a assigné",
        modifier: "a modifié",
        noter: "a ajouté une note à",
        archiver: "a archivé",
      } as Record<string, string>,
      /** Titre d'une tâche cité dans le journal. */
      cite: (titre: string) => `« ${titre} »`,
      tachesN: (n: number) => `${n} tâche${n > 1 ? "s" : ""}`,
      motifs: {
        assistant_eteint: "assistants coupés",
        assistant_compte_refuse: "compte non autorisé",
        assistant_lecture_seule: "lecture seule",
        unauthorized: "pas permis",
        not_found: "introuvable",
        version_conflict: "la tâche avait changé",
        conflict: "impossible maintenant",
        invalid_format: "demande incomplète",
      } as Record<string, string>,
      motifAutre: "refusé",
      via: {
        mcp_server: "MCP",
        conversation: "Assist",
      } as Record<string, string>,
      resumeEteint: "Éteint",
      resume: (agir: boolean, n: number) =>
        `${agir ? "Lire et agir" : "Lire seulement"} · ${n} compte${n > 1 ? "s" : ""}`,
      erreurLecture: "Impossible de lire l'état des assistants.",
      reessayer: "Réessayer",
    },
  },
  // ------------------------------------------------------------------
  // P3-e : modèles de tâches (maquettes ModelesMobile et ParametresModeles)

  modeles: {
    bouton: "Modèles",
    feuille: {
      titre: "Ajouter depuis un modèle",
      gerer: "Gérer",
      consigne: "Un toucher crée tout de suite. « Choisir… » pour changer qui ou quand.",
      fermer: "Fermer",
      choisir: "Choisir…",
      choisirAria: (nom: string) => `Choisir qui et quand pour ${nom}`,
      vide: "Aucun modèle pour l'instant.",
      creerUn: "Créer un modèle",
      envoi: "Création…",
    },
    choisir: {
      pourChacun: "Pour chacun de",
      ensemble: "Ensemble",
      pourGroupe: (groupe: string) => `Pour le groupe ${groupe}`,
      echeance: "Échéance",
      retour: "Retour",
      creerPour: (noms: string) => `Créer pour ${noms}`,
      creerGroupe: (groupe: string) => `Créer pour le groupe ${groupe}`,
      personne: "Choisissez au moins une personne",
      segments: {
        aujourd_hui: "Aujourd'hui",
        demain: "Demain",
        aucune: "Aucune",
        dans_n_jours: (n: number) => `Dans ${n} j`,
      },
    },
    annuler: "Annuler",
    depuisModele: "depuis un modèle",
    enregistre: (nom: string) => `Modèle « ${nom} » enregistré.`,
    echeances: {
      aucune: "sans échéance",
      aujourdhui: "aujourd'hui",
      demain: "demain",
      dansJours: (n: number) => (n > 1 ? `dans ${n} jours` : "dans 1 jour"),
    },
    archive: (prenom: string) => `${prenom} (archivé)`,
    personne: "personne pour l'instant",
    /** P3-f (analyse 3.7) : messages recomposés par le panneau, dans la langue de l'écran. */
    messages: {
      application: messageApplication,
      annulation: (archives: number, gardes: number) =>
        !archives
          ? "Rien à annuler : les tickets ont déjà été modifiés."
          : !gardes
            ? "Annulé."
            : gardes === 1
              ? "Annulé, sauf 1 ticket déjà modifié."
              : `Annulé, sauf ${gardes} tickets déjà modifiés.`,
    },
    court: {
      chacun: (qui: string) => `Un pour chacun : ${qui}`,
      ensemble: (qui: string) => `Tous ensemble : ${qui}`,
      groupe: (groupe: string) => `Groupe ${groupe}, le premier qui le prend`,
    },
    clair: {
      chacun: (qui: string) => `Un ticket pour chacun : ${qui}`,
      ensemble: (qui: string) => `Un seul ticket, pour ${qui} ensemble`,
      groupe: (groupe: string) => `Un ticket pour le groupe ${groupe}, pris par le premier qui dit « C'est moi »`,
      coupDeMain: "coup de main (une étoile pour chaque enfant)",
      obligatoire: "à faire quand même, sans étoile",
      pasDeSecond: "Une personne qui a encore le sien n'en reçoit pas un second.",
    },
    avertissements: {
      projet: (nom: string) => `Le projet ${nom} est archivé : ce modèle ne peut pas servir.`,
      groupe: (nom: string) => `Le groupe ${nom} est archivé : ce modèle ne peut pas servir.`,
      membre: (prenom: string) => `${prenom} est archivé : il sera ignoré.`,
      aucunMembre: "Aucun membre actif : ce modèle ne peut pas servir.",
    },
    inutilisable: {
      projet: (nom: string) => `Projet ${nom} archivé`,
      groupe: (nom: string) => `Groupe ${nom} archivé`,
      membres: "Aucun membre actif",
    },
    parametres: {
      ligne: "Modèles de tâches",
      ligneNombre: (n: number) => (n > 1 ? `${n} modèles` : n === 1 ? "1 modèle" : "aucun modèle"),
      fil: "Paramètres",
      titre: "Modèles de tâches",
      intro:
        "Des tickets préremplis qu'un parent ajoute en un toucher, depuis le bouton « Modèles » ou un bouton de tableau de bord. Ils ne créent rien tout seuls.",
      liste: "Liste des modèles",
      nouveau: "+ Nouveau modèle",
      deplacer: (nom: string) => `Déplacer ${nom}`,
      position: (nom: string, rang: number, total: number) => `${nom} : ${rang} sur ${total}`,
      archives: (n: number) => `Modèles archivés (${n})`,
      aucun: "Aucun modèle pour l'instant : « + Nouveau modèle » en crée un.",
    },
    fiche: {
      modifier: (nom: string) => `Modifier « ${nom} »`,
      nouveau: "Nouveau modèle",
      fermer: "Fermer",
      picto: "Picto",
      titre: "Titre du ticket (et nom du bouton)",
      nomDifferent: (nom: string) => `Nom actuel du bouton : « ${nom} » (il prendra le titre)`,
      pourQui: "Pour qui",
      pour: {
        chacun: { libelle: "Chacun", aide: "un ticket par personne" },
        ensemble: { libelle: "Ensemble", aide: "un ticket pour tous" },
        groupe: { libelle: "Un groupe", aide: "le premier qui le prend" },
      },
      membres: "Membres",
      groupe: "Groupe",
      echeance: "Échéance",
      echeances: {
        aujourd_hui: "Aujourd'hui",
        demain: "Demain",
        dans_n_jours: "Dans N jours",
        aucune: "Aucune",
      },
      jours: "Nombre de jours",
      heure: "Heure (facultative)",
      projet: "Projet",
      priorite: "Priorité",
      priorites: { normale: "Normale", haute: "Haute", basse: "Basse" },
      nature: "Nature",
      natures: { obligatoire: "À faire quand même", coup_de_main: "Coup de main ★" },
      description: "Description (markdown)",
      etiquettes: "Étiquettes :",
      retirerEtiquette: (e: string) => `Retirer l'étiquette ${e}`,
      enClair: "En clair",
      dansHA: "Dans Home Assistant",
      boutonHA: (entite: string, nom: string) =>
        [
          "Le bouton ",
          entite,
          ` le déclenche : un bouton de tableau de bord, une étiquette NFC ou une automatisation, ou « ${nom} » à Assist, si vous lui exposez le bouton.`,
        ] as const,
      boutonApres: "Le bouton apparaîtra dans Home Assistant après l'enregistrement.",
      boutonArchive: "Pas de bouton tant que le modèle est archivé.",
      enregistrer: "Enregistrer",
      envoi: "Envoi…",
      archiver: "Archiver",
      desarchiver: "Désarchiver",
      supprimer: "Supprimer",
      confirmerSupprimer: (nom: string) => `Supprimer « ${nom} » ? Les tickets déjà créés restent.`,
      boutonSupprimer: "Supprimer",
      note: "Modifier le modèle ne change pas les tickets déjà créés. Le supprimer non plus.",
      titreObligatoire: "Donnez un titre au ticket.",
      membresObligatoires: "Choisissez au moins un membre.",
      groupeObligatoire: "Choisissez le groupe.",
      conflit: "Ce modèle a changé entre-temps",
      recharger: "Recharger",
      quitter: "Des modifications ne sont pas enregistrées. Les abandonner ?",
      abandonner: "Abandonner",
      enregistreOk: "Modèle enregistré.",
    },
  },

  /** P3-g : coups de main à vérifier (maquettes ValidationMobile et ValidationEnfants). */
  verification: {
    bouton: "À vérifier",
    boutonNombre: (n: number) => `À vérifier (${n})`,
    titre: "À vérifier",
    nombre: (n: number) => `${n} tâche${n > 1 ? "s" : ""} à vérifier`,
    retour: "Retour",
    /** Relecture P3-g (tour 2) : la seconde phrase ne dépend ni du nombre d'enfants ni du nombre de tâches. */
    intro: (prenoms: readonly string[]) =>
      `Des coups de main finis par ${enumerer(prenoms)}. Chaque étoile arrive quand vous validez.`,
    vide: "Rien à vérifier pour l'instant.",
    /** Relecture P3-g (M4) : lien /a-verifier ouvert en mode enfants. */
    quitterModeEnfants: "Quittez le mode enfants pour vérifier.",
    note: "Une tâche que vous passez vous-même dans Fait donne l'étoile tout de suite.",
    qui: (prenoms: readonly string[], quand: string) => (quand ? `${enumerer(prenoms)} · ${quand}` : enumerer(prenoms)),
    valider: "Valider",
    pasEncore: "Pas encore",
    motPour: (prenoms: readonly string[]) => `Un mot pour ${enumerer(prenoms)} (facultatif)`,
    motExemple: "Par ex. : il manque les verres",
    aideRefus: "La carte revient dans « À faire », sans étoile. Votre mot s'affiche dessus, avec votre avatar.",
    /** Q7 : ticket mixte, l'enfant non soumis perd l'étoile déjà gagnée. */
    aideMixte: (prenoms: readonly string[]) =>
      `${enumerer(prenoms)} ${prenoms.length > 1 ? "perdent" : "perd"} aussi l'étoile déjà gagnée sur cette tâche.`,
    retourFormulaire: "Retour",
    renvoyer: "Renvoyer à faire",
    envoi: "Envoi…",
    valide: (prenoms: readonly string[], titre: string) => `+1 étoile pour ${enumerer(prenoms)} · « ${titre} »`,
    valideSansGain: (titre: string) => `« ${titre} » est validé.`,
    refuse: (titre: string, prenoms: readonly string[]) => `« ${titre} » revient dans À faire pour ${enumerer(prenoms)}.`,
    aLInstant: "à l'instant",
    ilYA: (n: number) => `il y a ${n} min`,
    /** Marque d'une carte à vérifier (toutes les vues). */
    marque: "À vérifier : l'étoile attend un parent",
    marqueCourte: "à vérifier",
    aRefaire: "à refaire",
    motDe: (prenom: string, mot: string) => `Mot de ${prenom} : ${mot}`,
    motParent: (mot: string) => `Mot d'un parent : ${mot}`,
    fiche: {
      titre: "Coup de main à vérifier",
      texte: (prenoms: readonly string[]) =>
        `${enumerer(prenoms)} ${prenoms.length > 1 ? "ont" : "a"} fini ce coup de main. L'étoile arrive quand vous validez.`,
      refuse: (prenom: string | null) => (prenom ? `« Pas encore », a dit ${prenom}.` : "« Pas encore », a dit un parent."),
    },
  },

  /** P2-b : lien d'une notification vers un ticket. */
  lien: {
    absent: "Ce ticket n'est plus sur le tableau.",
  },

  // ------------------------------------------------------------------
  // P3-a : tâches récurrentes

  recurrence: {
    ticketRecurrent: "Ticket récurrent",
    frequences: {
      une_fois: "Une fois",
      jour: "Chaque jour",
      semaine: "Chaque semaine",
      mois: "Chaque mois",
    },
    desactiveIdee: "Une idée se répète une fois validée.",
    desactiveFait: "Ce ticket est fait.",
    desactiveColonneFait: "Une carte mise dans « Fait » ne se répète pas : choisissez une autre colonne.",
    desactiveColonneIdee: "Une idée se répète une fois validée : choisissez une autre colonne.",
    elleRevient: "Elle revient",
    bases: {
      dates_fixes: "À dates fixes",
      apres_fin: "Après avoir été finie",
    },
    basesAide: {
      dates_fixes: "Les poubelles, le lundi et le jeudi",
      apres_fin: "Changer les draps, 2 semaines après",
    },
    // Quand la carte apparaît (lot P3-d, 3.9.2).
    apparition: "Quand la carte apparaît-elle ?",
    apparitions: {
      le_jour_meme: "Le jour prévu, pas avant",
      des_que_faite: "Dès que la précédente est faite",
    },
    apparitionsAide: {
      le_jour_meme: "Personne ne peut la faire en avance.",
      des_que_faite: "Elle attend au tableau jusqu'à son jour.",
    },
    changementModeAide: (date: string) => `La prochaine carte (${date}) sera créée tout de suite.`,
    premiereApparaitra: (date: string) => `La première carte apparaîtra le ${date}${date.endsWith(".") ? "" : "."}`,
    apparaitCeJourLa: "(apparaît ce jour-là)",
    resumeApparition: {
      le_jour_meme: " ; la carte apparaît le jour même",
      des_que_faite: " ; la suivante apparaît dès que la précédente est faite",
    },
    // Heure d'apparition (lot P3-i).
    aPartirDe: "À partir de",
    aPartirDeAide: "Vide : dès minuit",
    viderHeure: "Vider",
    viderHeureAria: "Vider l'heure d'apparition",
    /** « ; la carte apparaît le jour même à 17 h 30 ». */
    resumeApparitionA: (heure: string) => ` ; la carte apparaît le jour même à ${heure}`,
    premiereApparaitraAujourdhui: (heure: string) => `La première carte apparaîtra aujourd'hui à ${heure}.`,
    // Carte pas faite à temps (lot P3-j).
    siDepassee: "Si elle n'est pas faite à temps ?",
    siDepasseeChoix: {
      garder: "Elle reste, en retard",
      retirer: "Elle disparaît le lendemain",
    },
    siDepasseeAide: {
      garder: "La suivante attend qu'elle soit faite.",
      retirer: "Elle est archivée, pas faite. La suivante arrive à son jour.",
    },
    resumeRetirer: " ; pas faite, elle disparaît le lendemain",
    disparaitraTout: (date: string) => `La carte en retard (${date}) disparaîtra tout de suite.`,
    ligneRetirer: "Si elle n'est pas faite à temps, elle disparaît le lendemain et la suivante prend sa place.",
    intervalle: "Intervalle",
    tousLes: (frequence: "jour" | "semaine" | "mois") => (frequence === "semaine" ? "Toutes les" : "Tous les"),
    unite: (frequence: "jour" | "semaine" | "mois", n: number) =>
      frequence === "jour" ? (n > 1 ? "jours" : "jour") : frequence === "semaine" ? (n > 1 ? "semaines" : "semaine") : "mois",
    moins: "Moins",
    plus: "Plus",
    jours: "Les jours",
    joursCourts: ["L", "M", "M", "J", "V", "S", "D"],
    joursLongs: ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"],
    jourDuMois: "Le jour du mois",
    le: "le",
    duMois: "du mois",
    dernierJour: "dernier jour",
    commenceLe: "Commence le",
    aFaireAvant: "À faire avant",
    aFaireAvantAide: "facultatif : l'heure de l'échéance de chaque carte",
    qui: "Qui la fait à chaque fois",
    modes: {
      tour_de_role: "À tour de rôle",
      ensemble: "Tous ensemble",
      premier: "Le premier qui la prend",
    },
    membres: "Les personnes",
    groupe: "Le groupe",
    ordre: "Ordre :",
    avancer: (prenom: string) => `Avancer ${prenom}`,
    reculer: (prenom: string) => `Reculer ${prenom}`,
    sarrete: "S'arrête",
    fins: {
      jamais: "Jamais",
      le: "À une date",
      apres: "Après un nombre de fois",
    },
    dateFin: "Date de fin",
    nombreFois: "Nombre de fois",
    fois: "fois",
    resume: "Résumé et prochaines dates",
    calcul: "Calcul…",
    ligneDatesFixes: "Si elle n'est pas faite à temps, la carte reste en retard et ne se dédouble pas.",
    exempleApresFin: (date: string) =>
      `Exemple : finie aujourd'hui, elle revient le ${date}${date.endsWith(".") ? "" : "."}`,
    plusAucune: "Plus aucune carte : la fin est atteinte.",
    recalculer: "Recalculer aussi la carte ouverte",
    recalculerAide: "Sa date suit la nouvelle règle ; qui la fait aussi, si elle n'est pas commencée.",
    recalculerProchaine: "Recalculer aussi la prochaine carte",
    recalculerProchaineAide: "Elle n'est pas encore créée : sa date suit la nouvelle règle.",
    mentionPartages:
      "Les changements du titre, du picto, du projet, de la nature et de la description valent aussi pour les prochaines cartes.",
    colonneFixee: "Une tâche récurrente commence dans « À faire ».",
    cetteCarte: "Cette carte",
    cetteFois: "Cette fois",
    // Résumé en clair (3.10.3).
    tousLesJours: (n: number) => (n > 1 ? `Tous les ${n} jours` : "Tous les jours"),
    toutesLesSemaines,
    tousLesMois,
    leJourDuMois,
    /** P3-f : « Toutes les semaines le lundi et le jeudi ». */
    rythmeSemaine: (n: number, jours: readonly string[]) =>
      jours.length ? `${toutesLesSemaines(n)} ${enumerer(jours.map((j) => `le ${j}`))}` : toutesLesSemaines(n),
    /** P3-f : « Tous les mois le 1er ». */
    rythmeMois: (n: number, jour: number) => `${tousLesMois(n)} ${leJourDuMois(jour)}`,
    /** P3-f : « 20 h », « 7 h 30 ». */
    heureEnClair: (h: number, m: number) => (m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`),
    apresFinie: (n: number, frequence: "jour" | "semaine" | "mois") =>
      `${n} ${frequence === "jour" ? (n > 1 ? "jours" : "jour") : frequence === "semaine" ? (n > 1 ? "semaines" : "semaine") : "mois"} après avoir été finie`,
    avant: (heure: string) => `, avant ${heure}`,
    resumeTour: (noms: string) => `, à tour de rôle : ${noms}`,
    resumeEnsemble: (noms: string) => `, tous ensemble : ${noms}`,
    resumePremier: (groupe: string) => `, pour le premier du groupe ${groupe} qui la prend`,
    jusquau: (date: string) => `, jusqu'au ${date}`,
    nFois: (n: number) => `, ${n} fois`,
    // Validation locale.
    erreurs: {
      jours: "Choisis au moins un jour.",
      membres: "Choisis au moins une personne.",
      groupe: "Choisis le groupe qui pourra la prendre.",
      finDate: "Choisis la date de fin.",
      finNombre: "De 1 à 999 fois.",
      intervalle: "De 1 à 99.",
      debut: "Choisis la date de début.",
      heureApparition:
        "La carte apparaîtrait après son heure d'échéance : choisissez une heure plus tôt, ou videz le champ.",
    },
    // Fiche d'une carte récurrente.
    historique: (auteur: string | null, cree: string) =>
      auteur ? `Créée par ${auteur} le ${cree}` : `Créée le ${cree}`,
    dejaFaite: (n: number) => (n === 0 ? "Pas encore faite" : n === 1 ? "Déjà faite 1 fois" : `Déjà faite ${n} fois`),
    /** P3-j : cartes retirées sans être faites (jamais montré à zéro). */
    pasFaite: (n: number) => `Pas faite ${n} fois`,
    carteNumero: (n: number) => `Carte n° ${n}`,
    carteNumeroCourt: (n: number) => `carte n° ${n}`,
    prochaine: (date: string, qui: string) => (qui ? `Prochaine : ${date}, ${qui}` : `Prochaine : ${date}`),
    derniereFois: "Dernière fois",
    arretee: "Répétition arrêtée",
    termineeLe: (date: string) => `Répétition terminée le ${date}`,
    terminee: "Répétition terminée",
    creeeParLaRepetition: "Créée par la répétition",
    arreter: "Arrêter la répétition",
    reprendre: "Reprendre la répétition",
    confirmerArreter: "Arrêter ? La carte ouverte reste ; les suivantes ne seront plus créées.",
    boutonArreter: "Arrêter",
    confirmerSupprimer: (suivante: string) =>
      `Supprimer cette carte ? La suivante sera créée : ${suivante}. Pour ne plus répéter la tâche, choisissez « Arrêter la répétition ».`,
    confirmerArchiver: (suivante: string) =>
      `Archiver cette carte ? La suivante sera créée : ${suivante}. Pour ne plus répéter la tâche, choisissez « Arrêter la répétition ».`,
    confirmerSupprimerJourMeme: (suivante: string) =>
      `Supprimer cette carte ? La suivante apparaîtra le jour prévu : ${suivante}. Pour ne plus répéter la tâche, choisissez « Arrêter la répétition ».`,
    confirmerArchiverJourMeme: (suivante: string) =>
      `Archiver cette carte ? La suivante apparaîtra le jour prévu : ${suivante}. Pour ne plus répéter la tâche, choisissez « Arrêter la répétition ».`,
    lesDeux: (n: number) => (n === 2 ? "les deux" : `les ${n}`),
    premierQuiLaPrend: "le premier qui la prend",
    // Paramètres.
    titreParametres: "Tâches récurrentes",
    aucune: "Aucune tâche récurrente. Choisissez « Chaque jour », « Chaque semaine » ou « Chaque mois » dans la fiche d'un ticket.",
    etats: {
      active: "active",
      arretee: "arrêtée",
      terminee: (date: string) => `terminée le ${date}`,
    },
    arreterCourt: "Arrêter",
    reprendreCourt: "Reprendre",
    // Reprise d'une règle terminée depuis les Paramètres (relecture, tour 2).
    reprendreRegle: (titre: string) => `Reprendre « ${titre} »`,
    repriseAide: "Sa fin est atteinte : choisissez une nouvelle fin pour la reprendre.",
    repriseConflitVersion: "Cette répétition a changé entre-temps. Vérifiez la fin, puis réessayez.",
    annuler: "Annuler",
    supprimer: "Supprimer",
    confirmerSupprimerRegle: "Supprimer la règle ? Les cartes déjà créées restent, sans la répétition.",
    boutonSupprimerRegle: "Supprimer la règle",
    ouvrirCarte: "Ouvrir la carte",
    ouvrirCarteDe: (titre: string) => `Ouvrir la carte « ${titre} »`,
    ouvrirDerniereCarte: "Ouvrir la dernière carte",
    ouvrirDerniereCarteDe: (titre: string) => `Ouvrir la dernière carte « ${titre} »`,
    // P3-i (Q5) : une règle s'ouvre toujours, même sans carte au tableau.
    modifierRegle: "Modifier la règle",
    modifierRegleDe: (titre: string) => `Modifier la règle « ${titre} »`,
    titreRegle: "Règle de la tâche",
    aideRegle: "Ces réglages valent pour les prochaines cartes de la tâche.",
    regleDisparue: "Cette règle n'existe plus.",
    regleModifieeAilleurs: "Cette règle vient d'être modifiée sur un autre écran.",
  },

  // ------------------------------------------------------------------
  // P3-b : mode enfants, étoiles, envies, boîte à idées

  enfants: {
    titre: "Le tableau des enfants",
    mode: "Mode enfants",
    maintenir: "Maintenir 2 secondes pour éteindre",
    colonnes: {
      idee: "Mes idées",
      a_faire: "À faire",
      en_cours: "Je m'y mets",
      en_attente: "En pause",
      fait: "Bravo, fini !",
    } satisfies Record<Statut, string>,
    deplierPause: (n: number) => `En pause : ${n} tâche${n > 1 ? "s" : ""}. Afficher la colonne`,
    replierPause: "Replier la colonne « En pause »",
    retourAuto: "Revenir à l'automatique",
    retourAutoAide: "Le mode enfants s'allume tout seul sur la tablette et sur la vue des enfants.",
    actions: {
      commencer: "Je m'y mets",
      finir: "Fini !",
      reprendre: "Je reprends",
      pasMoi: "Pas moi",
      pasMoiLong: "Pas moi : rendre la tâche au groupe",
      bloquee: "Finis d'abord une tâche",
    },
    prendre: {
      titre: "Qui veut s'en occuper ?",
      aide: "Touche ta tête pour prendre la tâche.",
      vide: "Tout est pris, bravo !",
      cestMoi: "C'est moi :",
      sOccupe: (prenom: string) => `${prenom} s'en occupe`,
      confier: (prenom: string) => `Confier à ${prenom}`,
    },
    /** P3-c : le délai suit le retour automatique de la carte (2 minutes dans le panneau). */
    quiEsTuAide: (prenom: string, minutes = 2) =>
      `C'est ${prenom}. On revient à « personne » après ${minutes} minute${minutes > 1 ? "s" : ""} sans toucher.`,
    jauge: (n: number, limite: number) =>
      `${n} tâche${n > 1 ? "s" : ""} en cours sur ${limite}`,
    jaugeCourte: (n: number, limite: number) => `${n}/${limite}`,
    reperes: {
      etoile: "Coup de main : rapporte une étoile",
      plusUneEtoile: "+1 étoile",
      epingle: "à faire quand même",
      recurrente: "Tâche qui revient",
      demandee: "Demandée : papa ou maman va dire oui",
      prixEnvie: (n: number) => `${n} ★`,
      prixEnvieLong: (n: number) => `Envie : ${n} étoile${n > 1 ? "s" : ""}`,
      avec: (prenoms: string) => `avec ${prenoms}`,
      enRetard: "en retard",
      ceSoir: "ce soir",
    },
    limiteDouce: "Termine d'abord une tâche",
    felicitation: {
      etoile: "Bravo ! +1 étoile",
      sansEtoile: "Bravo, c'est fait !",
      /** P3-g : l'étoile attend la vérification d'un parent. */
      attente: "Bravo ! Papa ou maman va vérifier",
    },
    /** P3-g : étoile en attente et « Pas encore » (maquette ValidationEnfants). */
    verification: {
      papaMaman: "Papa ou maman va vérifier",
      etoileAttente: "Étoile en attente : un parent va vérifier",
      enAttente: (n: number) => `${n} étoile${n > 1 ? "s" : ""} en attente : papa ou maman va vérifier`,
      aRefaire: "à refaire",
      motDe: (prenom: string, mot: string) => `Mot de ${prenom} : ${mot}`,
      motParent: (mot: string) => `Mot d'un parent : ${mot}`,
    },
    etoiles: {
      pastille: (n: number) => `${n} étoile${n > 1 ? "s" : ""} : voir mes étoiles`,
      tirelire: (prenom: string) => `La tirelire ${de(prenom)}`,
      tirelireRegion: "Tirelire d'étoiles",
      etoiles: "étoiles",
      semaine: (n: number) => `cette semaine : ${n}`,
      misesDeCote: (n: number) => `${n} mise${n > 1 ? "s" : ""} de côté`,
      proposer: "Proposer une envie",
      proposerLabel: (prix: number, manque: number) =>
        `Proposer une envie : ${prix} étoile${prix > 1 ? "s" : ""}${manque ? `, il en manque ${manque}` : ""}`,
      gratuit: "Une idée, c'est gratuit",
      enPause: "Les étoiles sont en pause.",
    },
    idee: {
      titre: "J'ai une idée",
      titreEnvie: "Une autre envie",
      fermer: "Fermer",
      retour: "Retour",
      etape: (n: number, libelle: string) => `Étape ${n} sur 3 : ${libelle}`,
      etapes: ["pour quoi", "la raconter", "c'est parti"],
      pourQuoi: "C'est une idée pour…",
      pourQuoiEnvie: "C'est une envie de…",
      raconter: "Tu veux la raconter ?",
      ecrire: "Ou écris-la (un grand peut aider)",
      pasOblige: "Pas obligé : le picto suffit, un parent complète.",
      envoyer: "J'envoie",
      envoi: "Envoi…",
      partie: "Ton idée est partie !",
      partieEnvie: "Ton envie est partie !",
      regarder: "Papa ou maman va la regarder.",
      uneAutre: "Une autre idée",
      retourTableau: "Retour au tableau",
      /** P3-h : écriture ouverte depuis « Mes étoiles » (liste des envies vide). */
      retourEtoiles: "Retour à mes étoiles",
      prix: (n: number) => `Elle coûte ${n} étoile${n > 1 ? "s" : ""}`,
      manque: (n: number) => `Il manque ${n} étoile${n > 1 ? "s" : ""}`,
      fermee: "La boîte à idées est fermée.",
    },
    mesEtoiles: {
      titre: "Mes étoiles",
      titreDe: (prenom: string) => `Les étoiles ${de(prenom)}`,
      retour: "Retour",
      choisir: "Les étoiles de quel enfant ?",
      grille: (dispo: number, reserve: number) =>
        `${dispo} étoile${dispo > 1 ? "s" : ""} à dépenser${reserve ? `, ${reserve} mise${reserve > 1 ? "s" : ""} de côté` : ""}`,
      semaine: (n: number) => `Cette semaine : +${n}`,
      reserve: (n: number) => `${n} étoile${n > 1 ? "s" : ""} mise${n > 1 ? "s" : ""} de côté pour ta demande`,
      commentGagner: "Comment j'en gagne",
      regleCoup: "Un coup de main fini = 1 étoile",
      regleOblig: "Devoirs, instrument : à faire quand même, sans étoile",
      proposer: "Proposer une envie",
      /** P3-h : ouvre « Choisis une envie » (le nom choisir est déjà pris). */
      choisirEnvie: "Choisir une envie",
      choisirEnvieLabel: (prix: number, manque: number) =>
        `Choisir une envie : dès ${prix} étoile${prix > 1 ? "s" : ""}${manque ? `, il en manque ${manque}` : ""}`,
      parentSansBouton: "Seul un enfant propose une envie, depuis son écran ou la tablette.",
      insuffisantes: (n: number) => `Il manque ${n} étoile${n > 1 ? "s" : ""}.`,
    },
    aValider: {
      bouton: "À valider",
      boutonNombre: (n: number) => `À valider (${n})`,
      titre: "Idées à valider",
      retour: "Retour",
      vide: "Rien à valider.",
      ideeDe: (prenom: string) =>
        /^[aeiouyàâäéèêëîïôöùûü]/i.test(prenom) ? `Idée d'${prenom}` : `Idée de ${prenom}`,
      envieDe: (prenom: string, prix: number) =>
        `${/^[aeiouyàâäéèêëîïôöùûü]/i.test(prenom) ? `Envie d'${prenom}` : `Envie de ${prenom}`} · ${prix} étoile${prix > 1 ? "s" : ""}`,
      parAutomatisation: "Idée d'une automatisation",
      ideeProposee: "Idée proposée",
      valider: "Valider",
      ecarter: "Écarter",
      ouvrir: "Ouvrir",
      nature: "Nature à la validation",
      natureEtoile: "Coup de main ★",
      natureEpingle: "À faire quand même",
      oui: "Oui",
      pasMaintenant: "Pas maintenant",
      ouiAide: (n: number, prenom: string) =>
        `${n} étoile${n > 1 ? "s" : ""} ser${n > 1 ? "ont" : "a"} prise${n > 1 ? "s" : ""} dans la tirelire ${de(prenom)}`,
      nonAide: (n: number, prenom: string) =>
        `Les ${n} étoile${n > 1 ? "s" : ""} revien${n > 1 ? "nent" : "t"} à ${prenom}`,
      // Relecture P3-b (mineur 2) : « Pas maintenant » se confirme.
      confirmerEcart: (n: number, prenom: string, rendues: boolean) =>
        rendues
          ? `Écarter cette envie ? ${n > 1 ? `Les ${n} étoiles reviendront` : "L'étoile reviendra"} à ${prenom}.`
          : "Écarter cette envie ?",
      ouiEcarter: "Oui, écarter",
    },
    /** P3-h : « Choisis une envie » (maquette EnviesEnfant). */
    envies: {
      titre: "Choisis une envie",
      retour: "Retour",
      tirelire: "Ma tirelire",
      region: "Les envies proposées par papa et maman",
      /** Nom accessible d'une tuile : « {titre}, N étoiles[, demandée | , il en manque M] ». */
      tuile: (titre: string, n: number, demandee: boolean, manque: number) =>
        `${titre}, ${n} étoile${n > 1 ? "s" : ""}${demandee ? ", demandée" : manque > 0 ? `, il en manque ${manque}` : ""}`,
      demandee: "Demandée",
      encore: (n: number) => `encore ${n}`,
      autre: "J'ai une autre envie",
      autreAide: (n: number) => `Une envie écrite coûte ${n} étoile${n > 1 ? "s" : ""}`,
      confirmer: "Je la demande !",
      envoi: "Envoi…",
      coute: (n: number, manque: number) =>
        `Coûte ${n} étoile${n > 1 ? "s" : ""}${manque > 0 ? `, il en manque ${manque}` : ""}`,
      demande: "Demandé !",
      direOui: "Papa ou maman va dire oui.",
      misesDeCote: (n: number) => `${n} étoile${n > 1 ? "s" : ""} mise${n > 1 ? "s" : ""} de côté`,
      retourListe: "Retour à mes envies",
      aucune: "Aucune envie proposée pour l'instant.",
    },
    /** P3-k : envies par jour. */
    limite: {
      /** Nom accessible de la rangée de jetons. */
      jetons: (reste: number, limite: number) =>
        reste > 0
          ? `Encore ${reste} envie${reste > 1 ? "s" : ""} aujourd'hui, sur ${limite}`
          : "Plus d'envie aujourd'hui",
      fini: "C'est tout pour aujourd'hui, reviens demain !",
      finiCourt: "c'est tout pour aujourd'hui",
      tuile: (titre: string, n: number) => `${titre}, ${n} étoile${n > 1 ? "s" : ""}, c'est tout pour aujourd'hui`,
      proposer: "Proposer une envie : c'est tout pour aujourd'hui",
      choisir: "Choisir une envie : c'est tout pour aujourd'hui",
    },
  },
  /** P3-h : écran « Envies » d'un parent (maquette EnviesMobile). */
  enviesParents: {
    titre: "Envies",
    bouton: "Envies",
    mesTaches: "Mes tâches",
    intro: "Ce que les enfants peuvent s'offrir avec leurs étoiles.",
    aRepondre: "À répondre",
    aRepondreAria: (n: number) => (n ? `${n} envie${n > 1 ? "s" : ""} à répondre` : "aucune envie à répondre"),
    rien: "Rien à répondre pour l'instant.",
    proposees: "Envies proposées",
    gerer: "Gérer",
    triees: "Triées par prix, comme sur la tablette.",
    prixCourt: (n: number) => `${n} ★`,
    fermer: "Fermer",
    ajouterPour: (n: number, noms: readonly string[] | null) =>
      `Ajouter · ${n} étoile${n > 1 ? "s" : ""}, ${noms ? `pour ${enumerer(noms)}` : "pour tous"}`,
    ajouteeVue: (titre: string, n: number, noms: readonly string[]) =>
      `« ${titre} » ajoutée, à ${n} étoile${n > 1 ? "s" : ""}.${noms.length ? ` ${enumerer(noms)} ${noms.length > 1 ? "la voient" : "la voit"}.` : ""}`,
  },
  /** P3-c : carte Lovelace de la tablette murale (analyse, section 9). */
  carteMurale: {
    titre: "Kanban",
    ouvrirKanban: "Ouvrir le Kanban",
    modifierDansKanban: "Modifier dans le Kanban",
    apercuLectureSeule: "Aperçu : lecture seule",
    referencesIntrouvables:
      "Un projet, une personne ou un groupe de cette carte n'existe plus : vérifiez sa configuration.",
  },
  /** P3-c : éditeur visuel de la carte (analyse 3.5 et section 9). */
  editeurCarte: {
    titre: "Carte Kanban familial",
    rubriques: {
      affichage: "Affichage",
      vue: "Vue de départ",
      filtres: "Filtres",
      colonnes: "Colonnes",
      modeEnfants: "Mode enfants",
      tablette: "Tablette",
    },
    titreCarte: "Titre",
    titreAide: "Laisser vide pour une carte sans titre.",
    taille: "Taille",
    tailles: { confortable: "Confortable", compacte: "Compacte" },
    vues: {
      depart: "Comme le panneau",
      globale: "Globale",
      projet: "Par projet",
      personne: "Par personne ou groupe",
    },
    departAide: "« Mes tâches », ou le groupe Enfants sur l'écran partagé.",
    vueEnregistree: "Partir d'une vue enregistrée",
    choisirVue: "Choisir une vue…",
    aucuneVue: "Aucune vue enregistrée sur ce compte.",
    copiee: (nom: string) =>
      `Copiée de la vue « ${nom} ». Changer cette vue ensuite ne change pas la carte.`,
    projets: "Projets",
    projetsAide: "Aucun projet coché : tous les projets.",
    personnes: "Personnes",
    personnesAide: "Pour la vue par personne ; le groupe, s'il est choisi, prime.",
    groupe: "Groupe",
    aucunGroupe: "Aucun",
    regroupement: "Regroupement",
    regroupements: { aucun: "Aucun", projet: "Par projet", personne: "Par personne" },
    auMoinsUne: "Au moins une colonne.",
    modes: { auto: "Automatique", oui: "Oui", non: "Non" },
    modeAide: "Automatique : allumé sur l'écran partagé et pour la vue des enfants.",
    disposition: "Disposition",
    dispositions: { un_enfant: "Un enfant à la fois", couloirs: "Tous les enfants" },
    dispositionAide: "Quand un enfant agit. Un parent voit toujours tous les enfants.",
    retour: "Retour automatique (minutes)",
    retourAide:
      "Sans qu'on touche la carte pendant ce délai, elle revient à sa vue de départ et, sur l'écran partagé, à « Qui es-tu ? ».",
    retourInvalide: "Un nombre entier de minutes, de 1 à 30.",
    introuvable: "(introuvable)",
    cleInconnue: (cle: string) => `Clé inconnue ignorée : ${cle}`,
    chargement: "Lecture des projets et des personnes…",
    injoignable:
      "Le Kanban n'est pas joignable : les listes de projets et de personnes ne peuvent pas être lues. Le reste se règle ici, ou en YAML.",
  },
  /** P3-c : disposition « un enfant à la fois » (maquette Tablette). */
  unEnfant: {
    mesTaches: "Mes tâches",
    vide: "Rien à faire pour l'instant. Regarde ce qui est à prendre !",
    fini: "Fini :",
    ideesAttendent: (n: number) => (n > 1 ? `${n} idées attendent le oui` : `${n} idée attend le oui`),
    cestMoi: "C'est moi !",
    aide: "Sans toucher l'écran un moment, la tablette revient à « Qui es-tu ? ».",
    etats: {
      en_cours: "Je m'y mets",
      a_faire: "À faire",
      en_attente: "En pause",
    },
  },

  // ------------------------------------------------------------------
  // P3-f : langue, dates, règles de la langue

  /** Dates relatives (etat/temps.ts). */
  temps: {
    aujourdhui: "aujourd'hui",
    demain: "demain",
    hier: "hier",
    /** « demain à 18:00 » */
    aHeure: (jour: string, heure: string) => `${jour} à ${heure}`,
  },
  grammaire: {
    enumerer,
  },
  /** Cases à cocher du markdown (nom accessible). */
  markdown: {
    coche: "fait",
    nonCoche: "à faire",
  },
  /** Nom de chaque langue, écrit dans cette langue-ci (aide du choix « Langue »). */
  langues: {
    noms: { fr: "français", en: "anglais" } satisfies Record<CodeLangue, string>,
  },

  // ------------------------------------------------------------------
  // P3-f : données livrées (donnees/*.ts), par identifiant

  donnees: {
    pictos: {
      jouets: "Jouets",
      dents: "Dents",
      lit: "Lit",
      table: "Table",
      linge: "Linge",
      animal: "Animal",
      chien: "Chien",
      devoirs: "Devoirs",
      cartable: "Cartable",
      instrument: "Instrument",
      courses: "Courses",
      menage: "Ménage",
      vaisselle: "Vaisselle",
      poubelles: "Poubelles",
      douche: "Douche",
      bain: "Bain",
      habits: "Habits",
      plantes: "Plantes",
      cuisine: "Cuisine",
      voiture: "Voiture",
      sport: "Sport",
      dessin: "Dessin",
      bricolage: "Bricolage",
      appel: "Appel",
      cadeau: "Cadeau",
      vacances: "Vacances",
      medicament: "Médicament",
      dentiste: "Dentiste",
    } satisfies Record<IdPicto, string>,
    avatars: {
      renard: "Renard",
      ours: "Ours",
      chat: "Chat",
      lapin: "Lapin",
      panda: "Panda",
      grenouille: "Grenouille",
      poussin: "Poussin",
      koala: "Koala",
      chien: "Chien",
      souris: "Souris",
      pingouin: "Pingouin",
      hibou: "Hibou",
    } satisfies Record<IdAvatar, string>,
    envies: {
      histoire: "Une histoire en plus ce soir",
      dessert: "Choisir le dessert",
      film: "Choisir le film du vendredi",
      parc: "Sortie au parc avec papa ou maman",
      gouter: "Choisir le goûter",
      jeu_video: "Un quart d'heure de jeu vidéo",
      pizza: "Pizza maison le samedi",
      copine: "Inviter une copine à la maison",
    } satisfies Record<IdEnvie, string>,
    idees: {
      jouer: "Jouer",
      sortir: "Sortir",
      manger: "Manger",
      film: "Un film",
      dessiner: "Dessiner",
      animal: "Un animal",
      maison: "La maison",
      autre: "Autre chose",
    } satisfies Record<IdIdee, string>,
    /** Mots-clés de la recherche d'icônes (le nom mdi est aussi cherché). */
    icones: {
      broom: "balai ménage nettoyer",
      vacuum: "aspirateur ménage",
      "spray-bottle": "produit ménage nettoyer vitres",
      "washing-machine": "machine à laver lessive linge",
      "tumble-dryer": "sèche-linge linge",
      hanger: "cintre habits ranger",
      "tshirt-crew": "tee-shirt habits vêtements",
      "shoe-sneaker": "chaussures baskets",
      iron: "repassage fer linge",
      dishwasher: "lave-vaisselle vaisselle",
      "silverware-fork-knife": "couverts table repas",
      "silverware-clean": "vaisselle propre",
      "pot-steam": "cuisine casserole repas",
      "chef-hat": "cuisine cuisiner",
      "food-apple": "pomme fruit goûter",
      food: "repas manger",
      "bread-slice": "pain boulangerie petit-déjeuner",
      cup: "tasse boire",
      coffee: "café",
      fridge: "frigo réfrigérateur courses",
      cart: "courses chariot magasin",
      basket: "panier courses",
      shopping: "achats sac courses",
      store: "magasin commerce",
      "trash-can": "poubelle déchets",
      recycle: "recyclage tri poubelle jaune",
      "delete-empty": "vider poubelle",
      bed: "lit chambre dormir",
      "bed-king": "grand lit chambre",
      sleep: "dormir sieste",
      toothbrush: "brosse à dents dents",
      "toothbrush-electric": "brosse électrique dents",
      tooth: "dent dentiste",
      shower: "douche se laver",
      bathtub: "bain baignoire",
      "hand-wash": "lavage des mains",
      toilet: "toilettes wc pot",
      "hair-dryer": "sèche-cheveux coiffure",
      "content-cut": "ciseaux coiffeur couper",
      pill: "médicament pilule santé",
      "medical-bag": "trousse santé médecin",
      "hospital-box": "médecin santé",
      stethoscope: "médecin docteur",
      bandage: "pansement bobo",
      thermometer: "thermomètre fièvre",
      "book-open-variant": "livre lecture lire",
      "book-education": "manuel école devoirs",
      bookshelf: "bibliothèque livres",
      library: "médiathèque bibliothèque",
      school: "école classe",
      "bag-personal": "cartable sac à dos",
      pencil: "crayon écrire",
      "lead-pencil": "crayon dessin",
      notebook: "cahier devoirs",
      calculator: "calcul maths",
      abacus: "boulier compter",
      alphabetical: "alphabet lettres lecture",
      translate: "langue anglais traduction",
      flask: "sciences expérience",
      earth: "terre géographie planète",
      palette: "peinture dessin couleurs",
      brush: "pinceau peinture",
      draw: "dessin dessiner",
      "scissors-cutting": "découpage bricolage ciseaux",
      piano: "piano instrument musique",
      "guitar-acoustic": "guitare instrument musique",
      violin: "violon instrument musique",
      music: "musique chanson",
      microphone: "chant micro",
      headphones: "casque écouter",
      soccer: "football foot ballon sport",
      basketball: "basket ballon sport",
      tennis: "tennis raquette sport",
      swim: "natation piscine nager",
      bike: "vélo bicyclette",
      run: "course courir sport",
      "dance-ballroom": "danse",
      karate: "judo karaté sport",
      horse: "cheval équitation poney",
      skateboard: "skate planche",
      "gamepad-variant": "jeux vidéo console manette",
      puzzle: "puzzle jeu",
      "cards-playing": "cartes jeu de société",
      "dice-5": "dé jeu de société",
      "chess-knight": "échecs jeu",
      "toy-brick": "lego briques jouets",
      "teddy-bear": "nounours peluche jouets doudou",
      kite: "cerf-volant jouer",
      television: "télé film dessin animé",
      movie: "film cinéma",
      popcorn: "popcorn cinéma",
      cat: "chat animal",
      dog: "chien animal promener",
      "dog-side": "chien promenade",
      fish: "poisson aquarium",
      rabbit: "lapin animal",
      bird: "oiseau animal",
      paw: "patte animal nourrir",
      bone: "os chien",
      sprout: "pousse plante jardin",
      flower: "fleur jardin",
      "watering-can": "arrosoir arroser plantes",
      tree: "arbre jardin",
      leaf: "feuille ramasser jardin",
      grass: "herbe gazon pelouse",
      mower: "tondeuse tondre pelouse",
      shovel: "pelle jardin",
      hammer: "marteau bricolage",
      "hammer-wrench": "outils bricolage réparer",
      wrench: "clé réparer bricolage",
      screwdriver: "tournevis bricolage",
      "saw-blade": "scie bricolage",
      "format-paint": "peindre peinture murs",
      lightbulb: "ampoule lumière",
      "power-plug": "prise électricité",
      water: "eau",
      "water-pump": "plomberie fuite",
      "pipe-wrench": "plombier plomberie",
      home: "maison",
      "home-variant": "maison logis",
      sofa: "canapé salon",
      door: "porte",
      "window-closed": "fenêtre vitres",
      garage: "garage",
      key: "clé clés",
      car: "voiture",
      "car-wash": "laver la voiture",
      "gas-station": "essence plein carburant",
      bus: "bus transport",
      train: "train voyage",
      airplane: "avion voyage vacances",
      "bag-suitcase": "valise bagages voyage",
      beach: "plage vacances mer",
      tent: "camping tente",
      map: "carte voyage",
      passport: "passeport papiers",
      calendar: "calendrier date",
      "calendar-check": "rendez-vous agenda",
      "clock-outline": "heure horloge",
      alarm: "réveil alarme",
      bell: "cloche rappel",
      phone: "téléphone appeler appel",
      email: "courriel mail lettre",
      mailbox: "boîte aux lettres courrier",
      "file-document": "papiers document administratif",
      cash: "argent payer",
      "piggy-bank": "tirelire économies",
      "credit-card": "carte bancaire payer",
      gift: "cadeau anniversaire",
      "cake-variant": "gâteau anniversaire",
      "party-popper": "fête",
      balloon: "ballon fête",
      heart: "cœur amour",
      star: "étoile",
      "emoticon-happy": "content sourire",
      "hand-heart": "aider coup de main",
      "account-group": "famille groupe",
      "baby-face": "bébé",
      "baby-carriage": "poussette bébé",
      "human-male-child": "enfant",
      "weight-lifter": "sport musculation",
      meditation: "calme yoga",
      church: "église",
      "hospital-building": "hôpital",
      laptop: "ordinateur",
      cellphone: "portable smartphone",
      printer: "imprimante imprimer",
      camera: "photo appareil",
      umbrella: "parapluie pluie",
      "weather-sunny": "soleil beau temps",
      snowflake: "neige hiver",
      "pine-tree": "sapin noël",
      candle: "bougie",
    } satisfies Record<NomMdi, string>,
  },
} as const;
