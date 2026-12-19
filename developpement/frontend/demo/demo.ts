/**
 * Page de démonstration du panneau (npm run demo, http://localhost:5173/demo/).
 *
 * Paramètres d'URL :
 * - profil : parent (Claire, défaut), enfant (Léa), ecran, lecteur, admin ;
 * - theme : clair (défaut), sombre ;
 * - scenario : refus, conflit, limite (le prochain déplacement est refusé),
 *   deconnexion (coupure après 3 s, retour après 8 s), hors-ligne (coupure
 *   après 1 s, sans retour), lent (réponses après 2 s) ; P3-c : endurance
 *   (un changement toutes les 2 s, une coupure de 2 s par minute) ;
 * - vue : globale, projet, personne, mes-taches ; projet : id du projet
 *   (vacances par défaut) ; regrouper : aucun, projet, personne ;
 * - enfant : lea ou ines (écran partagé : enfant déjà choisi) ;
 * - onglet : colonne affichée sur téléphone (a_faire, en_cours…) ;
 * - ouvrir : attente (dialogue du motif), apercu, refus (déplacement refusé),
 *   menu (menu Vues) ; P1-d : erreur-fiche (le prochain enregistrement est
 *   refusé au champ motif), conflit-fiche (le ticket ouvert est modifié sur
 *   un autre écran), confirmer-supprimer, confirmer-ecarter, icones
 *   (recherche d'icônes ouverte), membre:<id>, projet:<id>, refus-membre,
 *   confirmer-ecran ; P2-a : archiver-membre:<id>, archiver-groupe:<id>
 *   (confirmation « Archiver »), refus-archivage:<id> (archivage refusé,
 *   tickets ouverts listés), archives (carte « Archivés » dépliée) ; P2-b :
 *   notifications (carte « Notifications aux parents », avec ecran=parametres) ;
 *   P3-a : recurrences (carte « Tâches récurrentes », avec ecran=parametres),
 *   apercu-recurrente (aperçu de la carte n° 15 des poubelles) ; reprise:<id>
 *   (éditeur de la fin d'une règle terminée, par exemple reprise:piano) ;
 * - route (P2-b) : /ticket/<id>, comme le lien d'une notification (route.path
 *   que HA passe au panneau) ; l'URL perd ensuite ce paramètre ;
 * - fiche (P1-d) : nouveau, ou l'id d'un ticket (lavabo, gite, cabane…) ;
 *   P3-a : recurrente-creation (chaque semaine, lundi et jeudi, à tour de
 *   rôle), recurrente-apres (2 semaines après avoir été finie, tous
 *   ensemble), recurrente-edition (carte n° 15 des poubelles) ; P3-d :
 *   recurrente-attente (carte n° 5, faite, de « Nourrir le poisson », dont la
 *   carte n° 6 attend son jour) ; P3-i : recurrente-heure (dernière carte,
 *   faite, de « Fermer les volets », dont la suivante apparaît à 17:30), et,
 *   avec recurrente-creation, a-partir-de (heure d'apparition, HH:MM) et
 *   avant (heure d'échéance, HH:MM, 20:00 par défaut) ; P3-j :
 *   recurrente-depassee (carte en retard de « Vider le compost »), et
 *   si-depassee=retirer (choisit « Elle disparaît le lendemain », en création
 *   comme sur une carte) ;
 *   defiler : repeter (la section « Répéter » de la fiche amenée à l'écran),
 *   apparition (P3-i : le choix de l'apparition et « À partir de »),
 *   depassee (P3-j : « Si elle n'est pas faite à temps ? » et la suite),
 *   resume (son encadré : résumé et prochaines dates), historique (le bas
 *   de la fiche) ;
 *   statut : colonne préremplie de fiche=nouveau (idee, a_faire…) ;
 * - ecran (P1-d) : parametres ;
 * - narrow : 1 ou 0 pour forcer la disposition (sinon : largeur ≤ 870 px,
 *   comme HA) ;
 * - P3-f : langue (fr par défaut, en, de… : profil et système HA) et
 *   reglage-langue (auto, fr, en) ; donnees (fr, en ; par défaut celles de
 *   la langue affichée, voir langue-demo.ts).
 *
 * P3-b (mode enfants, étoiles, envies) :
 * - mode : auto, allume, eteint (choix de cet écran, mémorisé comme dans le
 *   panneau ; sans ce paramètre, le choix mémorisé est gardé) ;
 * - ouvrir : idee (« J'ai une idée »), envie (« Une autre envie »), etoiles
 *   (« Mes étoiles » de l'enfant choisi, ou du premier enfant pour un
 *   parent), a-valider (« Idées à valider »), a-verifier ou a-verifier:<id>
 *   (P3-g, « À vérifier ») ; avec ecran=parametres :
 *   tirelires (carte « Tirelires »), tirelire:<id> (correction et historique
 *   ouverts), options (carte « Options ») ;
 * - etape : 2 (avec ouvrir=idee : tuile « Sortir » choisie) ;
 * - P3-h : ouvrir=envies (« Choisis une envie » de l'enfant choisi),
 *   envies:<id> (avec la confirmation de cette envie ouverte),
 *   envies-parents (écran « Envies » d'un parent), envies-ajout (le même,
 *   feuille « Ajouter une envie » ouverte) ; avec ecran=parametres :
 *   envies (section des envies proposées), envies:ajouter (formulaire
 *   ouvert), envies:<id> (formulaire de cette envie) ; envies=vide (liste
 *   vide au départ : écriture directe) ;
 * - P3-k : envies-jour (1 à 10 : envies par jour pour la famille),
 *   envies-jour-enfant=<id>:<n> (pour un enfant), envies-faites (envies déjà
 *   demandées aujourd'hui par l'enfant affiché) ;
 * - limite : atteinte (le ticket en pause de Léa passe en cours : 3/3,
 *   « En pause » repliée) ;
 * - felicitation : 1 (bulle « Bravo ! +1 étoile » dans le couloir de
 *   l'enfant choisi, rendue sans animation si le système le demande) ;
 * - prix : prix d'une envie au départ (1 à 20) ;
 * - defiler : couloirs (couloirs du tableau des enfants), tirelires (carte
 *   des Paramètres), avatars (grille des avatars de la fiche d'un membre).
 */
import "../src/kanban-familial-panel.ts";
import type { Statut } from "../src/api/types.ts";
import type { ActionPanneau } from "../src/composants/contexte.ts";
import type { Regroupement, Vue } from "../src/etat/vues.ts";
import { vueGlobale, vueGroupe, vueMesTaches, vueProjet } from "../src/etat/vues.ts";
import type { KanbanFamilialPanel } from "../src/kanban-familial-panel.ts";
import type { ProfilDemo, ScenarioDemo } from "./faux-serveur.ts";
import { FauxServeur, moiDemo } from "./faux-serveur.ts";
import { boutonsModelesDemo, entitesDemo, INES, LEA, personnesDemo } from "./donnees-demo.ts";
import { brouillonRecurrenceNouveau } from "../src/etat/recurrence.ts";
import { dateLocaleISO } from "../src/etat/temps.ts";
import { ecrireModeEnfants } from "../src/etat/mode-enfants.ts";
import type { EcranEnfant } from "../src/kanban-familial-panel.ts";
import { appliquerThemeSombre } from "./theme-demo.ts";
import { langueDemo } from "./langue-demo.ts";
import { enAnglaisSi } from "./donnees-anglais.ts";

const parametres = new URLSearchParams(location.search);
const profil = (parametres.get("profil") ?? "parent") as ProfilDemo;
const ouvrir = parametres.get("ouvrir") ?? "";
const scenario = (
  ouvrir === "refus" || ouvrir === "erreur-fiche" ? ouvrir : (parametres.get("scenario") ?? "")
) as ScenarioDemo;
const sombre = parametres.get("theme") === "sombre";

// Thème sombre : variables de HA posées sur <html>, comme le fait HA.
if (sombre) appliquerThemeSombre();

// P3-b : choix du mode enfants pour cet écran, avant le montage du panneau.
const mode = parametres.get("mode");
if (mode === "auto" || mode === "allume" || mode === "eteint") {
  ecrireModeEnfants(localStorage, mode);
}

const langue = langueDemo(parametres);
const serveur = new FauxServeur(profil, scenario, langue.anglais);
serveur.reglerLangue(langue.reglage);
if (parametres.get("limite") === "atteinte") serveur.limiteAtteinte("mediatheque");
if (parametres.get("prix")) serveur.prixEnvie(Number(parametres.get("prix")));
if (parametres.get("envies") === "vide") serveur.viderEnvies();
// P3-k : envies par jour.
const [enfantLimite, nombreLimite] = (parametres.get("envies-jour-enfant") ?? "").split(":");
serveur.limiterEnvies(
  Number(parametres.get("envies-jour")) || null,
  enfantLimite ? { id: enfantLimite, limite: Number(nombreLimite) } : null,
  Number(parametres.get("envies-faites") ?? 0),
  parametres.get("enfant") ?? moiDemo(profil).membre_id ?? LEA,
);
const panneau = document.createElement("kanban-familial-panel") as KanbanFamilialPanel;
panneau.versionModule = "demo";
panneau.panel = { config: { version: "demo" } };
const etroitForce = parametres.get("narrow");
const requete = window.matchMedia("(max-width: 870px)");
const majEtroit = () => {
  panneau.narrow = etroitForce === null ? requete.matches : etroitForce === "1";
};
majEtroit();
requete.addEventListener("change", majEtroit);
panneau.hass = {
  connection: serveur,
  user: { id: "demo", name: "Démonstration", is_admin: profil === "admin" },
  language: langue.langue,
  config: { language: langue.langue },
  states: enAnglaisSi(langue.anglais, { ...personnesDemo(), ...entitesDemo(), ...boutonsModelesDemo() }),
};
panneau.ouvrirIcones = ouvrir === "icones";
// P3-e : « Choisir… » ouvert dans la feuille ; fiche d'un modèle des Paramètres.
panneau.choisirModele = parametres.get("choisir");
panneau.modeleParametres = parametres.get("modele");
const OUVERTURES_PARAMETRES = [
  "membre:",
  "projet:",
  "archiver-membre:",
  "archiver-groupe:",
  "refus-archivage:",
  "reprise:",
  "tirelire:",
];
// P3-h : avec ecran=parametres, envies et envies:<…> visent les Paramètres.
const versParametres = parametres.get("ecran") === "parametres";
if (
  OUVERTURES_PARAMETRES.some((prefixe) => ouvrir.startsWith(prefixe)) ||
  ["refus-membre", "confirmer-ecran", "archives", "notifications", "recurrences", "tirelires", "options"].includes(ouvrir) ||
  (versParametres && (ouvrir === "envies" || ouvrir.startsWith("envies:")))
) {
  panneau.ouvrirParametres = ouvrir;
}
// P2-b : lien d'une notification. HA passe route.path au panneau ; ici, le
// « préfixe » est l'URL de la démonstration sans le paramètre route, pour que
// le retour au préfixe garde la page.
const chemin = parametres.get("route");
if (chemin) {
  const sansRoute = new URLSearchParams(parametres);
  sansRoute.delete("route");
  const prefix = `${location.pathname}${sansRoute.size ? `?${sansRoute.toString()}` : ""}`;
  panneau.route = { prefix, path: chemin };
  window.addEventListener("location-changed", () => {
    panneau.route = { prefix, path: "" };
  });
}
document.getElementById("app")?.appendChild(panneau);

/**
 * P3-b : mesure les cibles du mode enfants (boutons, radios, liens visibles)
 * et écrit dans la console celles de moins de 48 × 48 px. Appel depuis la
 * console : mesurerCibles().
 */
function mesurerCibles(): { total: number; petites: string[] } {
  const racine = panneau.shadowRoot;
  const cibles = [...(racine?.querySelectorAll<HTMLElement>(".mode-enfants button, .mode-enfants [role=radio], .mode-enfants a") ?? [])];
  const visibles = cibles.filter((c) => {
    const r = c.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && !c.closest(".visuellement-cache");
  });
  const petites = visibles
    .filter((c) => {
      const r = c.getBoundingClientRect();
      return r.width < 48 || r.height < 48;
    })
    .map((c) => `${c.className || c.tagName} ${Math.round(c.getBoundingClientRect().width)}×${Math.round(c.getBoundingClientRect().height)}`);
  console.info(`Cibles du mode enfants : ${visibles.length}, dont ${petites.length} sous 48 px`, petites);
  return { total: visibles.length, petites };
}
(window as unknown as { mesurerCibles: typeof mesurerCibles }).mesurerCibles = mesurerCibles;

// Accès aux réglages internes du panneau, pour forcer l'écran d'une capture.
interface PanneauInterne {
  _etat: { tickets: Map<string, unknown> } | null;
  _vue: Vue | null;
  _onglet: Statut;
  _apercu: string | null;
  _attente: { ticket: unknown; statut: Statut } | null;
  _menuVues: boolean;
  _choisirEnfant(id: string): void;
  _agir(action: ActionPanneau): void;
  _ouvrirTicket(id: string): void;
  _ouvrirCreation(statut: Statut): void;
  _ouvrirParametres(page?: "" | "modeles"): void;
  _menuModeles: boolean;
  _enregistrerCommeModele(ticket: unknown): void;
  appliquerModele(id: string): Promise<void>;
  _ouvrirEcranEnfant(ecran: EcranEnfant): void;
  _feliciter(membreId: string, ticketId: string, gainsAvant: number): void;
  renderRoot: ParentNode;
}
const interne = panneau as unknown as PanneauInterne;

function quandPret(rappel: () => void): void {
  const attente = setInterval(() => {
    if (interne._etat) {
      clearInterval(attente);
      rappel();
    }
  }, 50);
}

quandPret(() => {
  const enfant = parametres.get("enfant");
  if (profil === "ecran" && enfant) interne._choisirEnfant(enfant);

  const vue = parametres.get("vue");
  const regrouper = parametres.get("regrouper") as Regroupement | null;
  let choisie: Vue | null = null;
  if (vue === "globale") choisie = vueGlobale();
  else if (vue === "projet") choisie = vueProjet(parametres.get("projet") ?? "vacances");
  else if (vue === "personne") choisie = vueGroupe("enfants");
  else if (vue === "mes-taches") {
    const membre = enfant ?? moiDemo(profil).membre_id;
    if (membre) choisie = vueMesTaches(membre);
  }
  if (choisie && regrouper) choisie = { ...choisie, regroupement: regrouper };
  if (choisie) interne._vue = choisie;

  const onglet = parametres.get("onglet") as Statut | null;
  if (onglet) interne._onglet = onglet;

  const ticketDemo = profil === "enfant" || profil === "ecran" ? "fournitures" : "portail";
  if (ouvrir === "apercu") interne._apercu = "gite";
  if (ouvrir === "menu") interne._menuVues = true;
  if (ouvrir === "attente") {
    const ticket = interne._etat?.tickets.get(ticketDemo);
    if (ticket) interne._attente = { ticket, statut: "en_attente" };
  }
  if (ouvrir === "refus") {
    setTimeout(() => interne._agir({ type: "deplacer", ticketId: ticketDemo, statut: "en_cours" }), 300);
  }

  // P1-d : fiche ticket et Paramètres.
  const fiche = parametres.get("fiche");
  if (ouvrir === "apercu-recurrente") interne._apercu = "poubelles-15";
  if (fiche === "nouveau") {
    interne._ouvrirCreation((parametres.get("statut") as Statut | null) ?? "a_faire");
  } else if (fiche === "recurrente-creation" || fiche === "recurrente-apres") {
    // P3-a : fiche de création avec la section « Répéter » remplie.
    interne._ouvrirCreation("a_faire");
    setTimeout(() => {
      const el = interne.renderRoot.querySelector("kf-fiche") as
        | (HTMLElement & { _brouillon: Record<string, unknown>; _regle: unknown })
        | null;
      if (!el) return;
      const aujourdhui = dateLocaleISO(new Date());
      const apres = fiche === "recurrente-apres";
      el._brouillon = {
        ...el._brouillon,
        titre: apres ? "Changer les draps" : "Sortir les poubelles",
        projet: apres ? "maison" : "quotidien",
        picto: apres ? "🛏️" : "🗑️",
      };
      el._regle = apres
        ? {
            ...brouillonRecurrenceNouveau(aujourdhui, "semaine"),
            base: "apres_fin",
            intervalle: 2,
            mode: "ensemble",
            membres: [LEA, INES],
          }
        : {
            ...brouillonRecurrenceNouveau(aujourdhui, "semaine"),
            jours: [0, 3],
            heure: parametres.get("avant") ?? "20:00",
            heureApparition: parametres.get("a-partir-de") ?? "",
            membres: [LEA, INES],
          };
    }, 150);
  } else if (fiche === "recurrente-edition") {
    interne._ouvrirTicket("poubelles-15");
  } else if (fiche === "recurrente-attente") {
    interne._ouvrirTicket("poisson-5");
  } else if (fiche === "recurrente-heure") {
    interne._ouvrirTicket("volets-8");
  } else if (fiche === "recurrente-depassee") {
    interne._ouvrirTicket("compost-4");
  } else if (fiche) {
    interne._ouvrirTicket(fiche);
  }
  if (parametres.get("ecran") === "parametres") interne._ouvrirParametres(ouvrir === "modeles" ? "modeles" : "");

  // P3-j : « Elle disparaît le lendemain », comme au doigt.
  if (fiche && parametres.get("si-depassee") === "retirer") {
    setTimeout(() => {
      interne.renderRoot.querySelector<HTMLButtonElement>('kf-repeter .choix-base[data-valeur="retirer"]')?.click();
    }, 500);
  }

  // P3-e : modèles de tâches.
  if (parametres.get("menu") === "modeles" || parametres.get("choisir")) interne._menuModeles = true;
  const appliquer = parametres.get("appliquer");
  if (appliquer) {
    void (async () => {
      await interne.appliquerModele(appliquer);
      if (parametres.get("fois") === "2") await interne.appliquerModele(appliquer);
    })();
  }
  const depuis = parametres.get("modele-depuis");
  if (depuis) {
    interne._ouvrirTicket(depuis);
    const ticket = interne._etat?.tickets.get(depuis);
    if (ticket) setTimeout(() => interne._enregistrerCommeModele(ticket), 200);
  }

  // P3-b : écrans du mode enfants et des parents.
  const choisi = enfant ?? moiDemo(profil).membre_id ?? LEA;
  if (ouvrir === "idee" || ouvrir === "envie") {
    interne._ouvrirEcranEnfant({ type: "idee", envie: ouvrir === "envie" });
    if (parametres.get("etape") === "2") {
      setTimeout(() => {
        interne.renderRoot.querySelector<HTMLButtonElement>('.tuile-idee[data-picto="🌳"]')?.click();
      }, 150);
    }
  }
  if (ouvrir === "etoiles") interne._ouvrirEcranEnfant({ type: "etoiles", membreId: choisi });
  if (ouvrir === "a-valider") interne._ouvrirEcranEnfant({ type: "a-valider" });
  // P3-g : « À vérifier » ; « a-verifier:<id> » ouvre le formulaire « Pas encore » de ce ticket.
  if (ouvrir === "a-verifier") interne._ouvrirEcranEnfant({ type: "a-verifier" });
  if (ouvrir.startsWith("a-verifier:")) {
    interne._ouvrirEcranEnfant({ type: "a-verifier", ticketId: ouvrir.slice("a-verifier:".length) });
  }
  // P3-h : « Choisis une envie », confirmation ; écran « Envies » d'un parent.
  if (!versParametres && (ouvrir === "envies" || ouvrir.startsWith("envies:"))) {
    interne._agir({ type: "envies", membreId: choisi });
    const id = ouvrir.split(":")[1];
    if (id) {
      setTimeout(() => {
        interne.renderRoot.querySelector<HTMLButtonElement>(`kf-choix-envie .tuile-envie[data-envie="${id}"]`)?.click();
      }, 200);
    }
  }
  if (ouvrir === "envies-parents" || ouvrir === "envies-ajout") {
    interne._ouvrirEcranEnfant({ type: "envies-parents" });
    if (ouvrir === "envies-ajout") {
      setTimeout(() => {
        interne.renderRoot.querySelector<HTMLButtonElement>("kf-envies-parents .ajouter-envie-flottant")?.click();
      }, 200);
    }
  }
  if (parametres.get("felicitation") === "1") interne._feliciter(choisi, "chat-matin", -1);
  // P3-a : captures de la section « Répéter ».
  const defiler = parametres.get("defiler");
  const cibles: Record<string, [string, ScrollLogicalPosition]> = {
    repeter: ["kf-repeter", "start"],
    resume: ["kf-repeter .resume-repeter", "end"],
    historique: ["kf-fiche .historique", "end"],
    // P3-i : « Quand la carte apparaît-elle ? » et « À partir de ».
    apparition: ["kf-repeter #kf-repeter-lbl-apparition", "start"],
    // P3-j : « Si elle n'est pas faite à temps ? ».
    depassee: ["kf-repeter #kf-repeter-lbl-depassee", "start"],
    // P3-b : couloirs du tableau des enfants ; carte « Tirelires ».
    couloirs: ["kf-vue-enfants .tableau-enfants", "start"],
    tirelires: ["kf-param-etoiles", "start"],
    // P3-h : section des envies proposées.
    envies: ["kf-param-envies", "start"],
    // P3-k : envies par jour et par enfant.
    "envies-jour": ["kf-param-limite-envies", "start"],
    avatars: ["kf-choix-avatar", "center"],
    // P3-e : la première carte créée par un modèle (avec appliquer=<id>).
    crees: [".depuis-modele", "center"],
    // P3-g : « Coups de main à vérifier » d'Options › Étoiles.
    verification: ["kf-param-verification", "center"],
  };
  const cible = defiler ? cibles[defiler] : undefined;
  if (cible) {
    setTimeout(() => {
      interne.renderRoot.querySelector(cible[0])?.scrollIntoView({ block: cible[1] });
    }, 900);
  }
  const ficheEl = () => interne.renderRoot.querySelector("kf-fiche") as
    | (HTMLElement & { _confirmation: string | null; updateComplete: Promise<boolean> })
    | null;
  if (fiche && (ouvrir === "confirmer-supprimer" || ouvrir === "confirmer-ecarter")) {
    setTimeout(() => {
      const el = ficheEl();
      if (el) el._confirmation = ouvrir === "confirmer-supprimer" ? "supprimer" : "ecarter";
    }, 200);
  }
  if (fiche && fiche !== "nouveau" && ouvrir === "conflit-fiche") {
    setTimeout(() => serveur.modifierAilleurs(fiche), 400);
  }
  if (fiche && ouvrir === "erreur-fiche") {
    // Le prochain enregistrement est refusé par le serveur (champ attente.motif).
    setTimeout(() => {
      const bouton = ficheEl()?.querySelector<HTMLButtonElement>("button.enregistrer");
      const titre = ficheEl()?.querySelector<HTMLInputElement>("input[name=titre]");
      if (titre) {
        // Un changement à envoyer (édition) ou un titre (création).
        titre.value = titre.value ? `${titre.value} !` : "Réparer la fuite";
        titre.dispatchEvent(new Event("input"));
      }
      setTimeout(() => bouton?.click(), 50);
    }, 300);
  }
});
