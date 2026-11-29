/**
 * Page de démonstration du panneau (npm run demo, http://localhost:5173/demo/).
 *
 * Paramètres d'URL :
 * - profil : parent (Claire, défaut), enfant (Léa), ecran, lecteur, admin ;
 * - theme : clair (défaut), sombre ;
 * - scenario : refus, conflit, limite (le prochain déplacement est refusé),
 *   deconnexion (coupure après 3 s, retour après 8 s), hors-ligne (coupure
 *   après 1 s, sans retour), lent (réponses après 2 s) ;
 * - vue : globale, projet, personne, mes-taches ; projet : id du projet
 *   (vacances par défaut) ; regrouper : aucun, projet, personne ;
 * - enfant : lea ou ines (écran partagé : enfant déjà choisi) ;
 * - onglet : colonne affichée sur téléphone (a_faire, en_cours…) ;
 * - ouvrir : attente (dialogue du motif), apercu, refus (déplacement refusé),
 *   menu (menu Vues) ;
 * - narrow : 1 ou 0 pour forcer la disposition (sinon : largeur ≤ 870 px,
 *   comme HA).
 */
import "../src/kanban-familial-panel.ts";
import type { Statut } from "../src/api/types.ts";
import type { ActionPanneau } from "../src/composants/contexte.ts";
import type { Regroupement, Vue } from "../src/etat/vues.ts";
import { vueGlobale, vueGroupe, vueMesTaches, vueProjet } from "../src/etat/vues.ts";
import type { KanbanFamilialPanel } from "../src/kanban-familial-panel.ts";
import type { ProfilDemo, ScenarioDemo } from "./faux-serveur.ts";
import { FauxServeur, moiDemo } from "./faux-serveur.ts";

const parametres = new URLSearchParams(location.search);
const profil = (parametres.get("profil") ?? "parent") as ProfilDemo;
const ouvrir = parametres.get("ouvrir") ?? "";
const scenario = (ouvrir === "refus" ? "refus" : (parametres.get("scenario") ?? "")) as ScenarioDemo;
const sombre = parametres.get("theme") === "sombre";

// Thème sombre : variables de HA posées sur <html>, comme le fait HA.
const THEME_SOMBRE: Record<string, string> = {
  "--primary-background-color": "#111318",
  "--secondary-background-color": "#262a33",
  "--card-background-color": "#1c1f26",
  "--primary-text-color": "#e6e8eb",
  "--secondary-text-color": "#9aa4b1",
  "--divider-color": "#343b47",
  "--primary-color": "#5b9be8",
  "--text-primary-color": "#ffffff",
  "--error-color": "#ef6b86",
  "--warning-color": "#f0a43c",
  "--success-color": "#43b97a",
};
if (sombre) {
  for (const [nom, valeur] of Object.entries(THEME_SOMBRE)) {
    document.documentElement.style.setProperty(nom, valeur);
  }
  document.documentElement.style.colorScheme = "dark";
}

const serveur = new FauxServeur(profil, scenario);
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
  language: "fr",
};
document.getElementById("app")?.appendChild(panneau);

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
});
