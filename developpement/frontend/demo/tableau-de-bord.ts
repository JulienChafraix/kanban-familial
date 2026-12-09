/**
 * Faux tableau de bord « sections » de HA à 1280 × 800 (lot P3-c, analyse
 * section 7) : la vraie carte (kf-carte-murale), branchée sur le faux serveur
 * de la démonstration, à côté de cartes factices et statiques (météo,
 * agenda, horloge). http://localhost:5173/demo/tableau-de-bord.html
 *
 * Paramètres d'URL :
 * - profil : ecran (la tablette, défaut), parent, enfant, lecteur ;
 * - enfant : identifiant d'un enfant (lea, ines) : enfant déjà choisi ;
 * - theme : clair (défaut), sombre ;
 * - config : configuration complète de la carte (JSON encodé), ou ses
 *   raccourcis : vue, projets (liste séparée par des virgules), colonnes
 *   (a_faire,en_cours,fait), mode_enfants, disposition, taille, retour
 *   (minutes), titre ;
 * - largeur : colonnes de la carte sur 12 (6 à 12, défaut 8) ;
 * - ouvrir : apercu:<id>, idee, etoiles ;
 * - editeur : 1 (l'éditeur dans une fausse fenêtre « Modifier la carte », à
 *   côté de l'aperçu en lecture seule) ;
 * - scenario : deconnexion, hors-ligne, endurance (mesure manuelle de la
 *   mémoire : un changement toutes les 2 s, une coupure par minute) ;
 * - version : autre (bandeau « nouvelle version ») ;
 * - limite : atteinte ; felicitation : 1 (comme la page du panneau) ;
 * - P3-f : langue et reglage-langue, comme la page du panneau.
 *
 * Dans la console : mesurerCibles() liste les cibles du mode enfants de la
 * carte de moins de 48 × 48 px.
 */
import "../src/kanban-familial-panel.ts";
import type { KfCarteMurale } from "../src/carte/kf-carte-murale.ts";
import { CLE_PANNEAU } from "../src/carte/kf-carte-murale.ts";
import type { KfEditeurCarte } from "../src/carte/kf-editeur-carte.ts";
import { optionsGrille, validerConfig } from "../src/carte/config.ts";
import type { EcranEnfant } from "../src/kanban-familial-panel.ts";
import { entitesDemo, LEA, personnesDemo } from "./donnees-demo.ts";
import type { ProfilDemo, ScenarioDemo } from "./faux-serveur.ts";
import { FauxServeur, moiDemo } from "./faux-serveur.ts";
import { appliquerThemeSombre } from "./theme-demo.ts";
import { langueDemo } from "./langue-demo.ts";
import { enAnglaisSi } from "./donnees-anglais.ts";
import { resoudreLangue } from "../src/i18n/codes.ts";

const parametres = new URLSearchParams(location.search);
const profil = (parametres.get("profil") ?? "ecran") as ProfilDemo;
const scenario = (parametres.get("scenario") ?? "") as ScenarioDemo;
const ouvrir = parametres.get("ouvrir") ?? "";
if (parametres.get("theme") === "sombre") appliquerThemeSombre();

/** Configuration de la carte : config=<JSON>, ou ses raccourcis. */
function configDemandee(): Record<string, unknown> {
  const brute = parametres.get("config");
  if (brute) return { type: "custom:kanban-familial-card", ...(JSON.parse(brute) as Record<string, unknown>) };
  const c: Record<string, unknown> = { type: "custom:kanban-familial-card", titre: "Nos tâches" };
  const liste = (cle: string) => parametres.get(cle)?.split(",").filter(Boolean);
  const texte = (cle: string, vers = cle) => {
    const v = parametres.get(cle);
    if (v !== null) c[vers] = v;
  };
  texte("titre");
  texte("vue");
  texte("mode_enfants");
  texte("disposition", "disposition_enfants");
  texte("taille");
  texte("regroupement");
  if (liste("projets")) c.projets = liste("projets");
  if (liste("colonnes")) c.colonnes = liste("colonnes");
  if (parametres.get("retour")) c.retour_auto = Number(parametres.get("retour"));
  return c;
}

const config = configDemandee();
const normalisee = validerConfig(config);
const largeur = Math.min(12, Math.max(6, Number(parametres.get("largeur") ?? 8) || 8));
const rangees = optionsGrille(normalisee).rows;

const langue = langueDemo(parametres);
document.documentElement.lang = resoudreLangue(langue.reglage, langue.langue);
const serveur = new FauxServeur(profil, scenario, langue.anglais);
serveur.reglerLangue(langue.reglage);
if (parametres.get("limite") === "atteinte") serveur.limiteAtteinte("mediatheque");
const hass = {
  connection: serveur,
  user: { id: "demo", name: "Démonstration", is_admin: profil === "parent" },
  language: langue.langue,
  config: { language: langue.langue },
  states: enAnglaisSi(langue.anglais, { ...personnesDemo(), ...entitesDemo() }),
  // La version du panneau que HA tient à jour (bandeau « nouvelle version »).
  panels: { [CLE_PANNEAU]: { config: { version: parametres.get("version") === "autre" ? "autre" : "demo" } } },
};

function creerCarte(preview: boolean): KfCarteMurale {
  const carte = document.createElement("kf-carte-murale");
  carte.setConfig(config);
  carte.preview = preview;
  carte.versionModule = "demo";
  carte.hass = hass;
  return carte;
}

// ------------------------------------------------------------------
// Le tableau de bord

const sections = document.getElementById("sections") as HTMLElement;
const emplacement = document.createElement("div");
emplacement.className = "kanban";
emplacement.style.gridColumn = `span ${largeur}`;
emplacement.style.gridRow = `span ${rangees}`;
const carte = creerCarte(false);
emplacement.appendChild(carte);
sections.appendChild(emplacement);

if (largeur < 12) {
  const cote = document.createElement("div");
  cote.className = "cote";
  cote.style.gridColumn = `span ${12 - largeur}`;
  cote.style.gridRow = `span ${rangees}`;
  cote.append(carteMeteo(), carteAgenda(), carteHorloge());
  sections.appendChild(cote);
}

function element(balise: string, classe: string, texte?: string): HTMLElement {
  const el = document.createElement(balise);
  el.className = classe;
  if (texte !== undefined) el.textContent = texte;
  return el;
}

function carteMeteo(): HTMLElement {
  const c = element("section", "carte-factice meteo");
  c.setAttribute("aria-label", "Météo");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 64 48");
  svg.setAttribute("width", "64");
  svg.setAttribute("height", "48");
  svg.setAttribute("aria-hidden", "true");
  const nuage = document.createElementNS("http://www.w3.org/2000/svg", "path");
  nuage.setAttribute("d", "M18 40h30a10 10 0 0 0 0-20 14 14 0 0 0-27-3A11 11 0 0 0 18 40z");
  nuage.setAttribute("fill", "var(--secondary-text-color, #8d99a6)");
  svg.appendChild(nuage);
  const textes = element("div", "");
  textes.append(element("div", "temperature", "12 °C"), element("div", "etat", "Nuageux · Maison"));
  c.append(svg, textes);
  return c;
}

function carteAgenda(): HTMLElement {
  const c = element("section", "carte-factice agenda");
  c.append(element("h2", "", "Agenda"));
  const ul = document.createElement("ul");
  for (const [jour, quoi, heure] of [
    ["Mercredi", "Piscine", "14:00"],
    ["Jeudi", "Dentiste", "9:30"],
    ["Samedi", "Anniversaire de Mamie", "12:00"],
  ]) {
    const li = document.createElement("li");
    li.append(element("span", "", `${jour} · ${quoi}`), element("span", "heure", heure));
    ul.appendChild(li);
  }
  c.appendChild(ul);
  return c;
}

function carteHorloge(): HTMLElement {
  const c = element("section", "carte-factice horloge");
  c.setAttribute("aria-label", "Horloge");
  c.append(element("div", "heure", "17:42"), element("div", "date", "mardi 1er décembre"));
  return c;
}

// ------------------------------------------------------------------
// L'éditeur (editeur=1) : la fenêtre « Modifier la carte » de HA

if (parametres.get("editeur") === "1") {
  const fenetre = element("div", "fenetre-editeur");
  const boite = element("div", "boite");
  boite.setAttribute("role", "dialog");
  boite.setAttribute("aria-label", "Modifier la carte");
  const corps = element("div", "corps");
  const reglages = element("div", "reglages");
  const apercu = element("div", "apercu");
  const editeur = document.createElement("kanban-familial-card-editor") as KfEditeurCarte;
  editeur.setConfig(config);
  editeur.hass = hass;
  const carteApercu = creerCarte(true);
  // Comme HA : la configuration émise repart vers l'éditeur et l'aperçu.
  editeur.addEventListener("config-changed", (e) => {
    const nouvelle = (e as CustomEvent<{ config: Record<string, unknown> }>).detail.config;
    editeur.setConfig(nouvelle);
    carteApercu.setConfig(nouvelle);
  });
  reglages.appendChild(editeur);
  apercu.appendChild(carteApercu);
  corps.append(reglages, apercu);
  const pied = element("footer", "");
  pied.append(element("span", "", "Annuler"), element("span", "principal", "Enregistrer"));
  boite.append(element("header", "", "Carte Kanban familial"), corps, pied);
  fenetre.appendChild(boite);
  document.body.appendChild(fenetre);
}

// ------------------------------------------------------------------
// Captures : écran forcé, mesure des cibles

interface CarteInterne {
  _etat: unknown;
  _choisirEnfant(id: string): void;
  _ouvrirTicket(id: string): void;
  _ouvrirEcranEnfant(ecran: EcranEnfant): void;
  _feliciter(membreId: string, ticketId: string, gainsAvant: number): void;
}
const interne = carte as unknown as CarteInterne;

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
  const choisi = enfant ?? moiDemo(profil).membre_id ?? LEA;
  if (ouvrir.startsWith("apercu:")) interne._ouvrirTicket(ouvrir.slice("apercu:".length));
  if (ouvrir === "idee") interne._ouvrirEcranEnfant({ type: "idee", envie: false });
  if (ouvrir === "etoiles") interne._ouvrirEcranEnfant({ type: "etoiles", membreId: choisi });
  if (parametres.get("felicitation") === "1") interne._feliciter(choisi, "chat-matin", -1);
});

/**
 * Cibles du mode enfants de la carte (boutons, radios, liens visibles, y
 * compris le dialogue plein écran) de moins de 48 × 48 px.
 */
function mesurerCibles(): { total: number; petites: string[] } {
  const racine = carte.shadowRoot;
  const cibles = [
    ...(racine?.querySelectorAll<HTMLElement>(".mode-enfants button, .mode-enfants [role=radio], .mode-enfants a") ?? []),
  ];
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
