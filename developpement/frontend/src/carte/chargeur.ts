/**
 * Chargeur léger de la carte Lovelace (lot P3-c, analyse 3.2.3), construit
 * à part dans `kanban-familial-carte.js` (vite.chargeur.config.ts).
 *
 * L'intégration l'ajoute aux modules du frontend (`add_extra_js_url`) : il
 * est importé sur chaque page de HA. Il reste donc petit et n'importe ni
 * Lit, ni textes.ts, ni le code du Kanban (P3-f : ses quelques textes ont
 * leur propre table par langue, TEXTES_CHARGEUR). Il :
 * 1. ajoute une seule fois la carte au sélecteur de cartes (window.customCards) ;
 * 2. définit `kanban-familial-card`, un élément mandataire qui valide la
 *    configuration tout de suite (config.ts), donne sa taille conseillée, et
 *    n'importe le bundle du panneau qu'à l'affichage d'une carte ou de son
 *    éditeur ;
 * 3. importe le bundle à l'URL exacte du module du panneau, pour que le
 *    navigateur ne le charge et ne l'évalue qu'une fois.
 */
import type { CodeLangue } from "../i18n/codes.ts";
import { langueDePage } from "../i18n/codes.ts";
import type { ConfigCarte } from "./config.ts";
import { avertirClesInconnues, CONFIG_STUB, optionsGrille, tailleMasonry, validerConfig } from "./config.ts";

/** Type Lovelace : `custom:kanban-familial-card`. */
export const TYPE_CARTE = "kanban-familial-card";
/** Élément défini par le bundle : la carte elle-même (carte/kf-carte-murale.ts). */
export const ELEMENT_CARTE = "kf-carte-murale";
/** Élément défini par le bundle : l'éditeur visuel. */
export const ELEMENT_EDITEUR = "kanban-familial-card-editor";
/** Bundle du panneau, servi à côté du chargeur. */
export const FICHIER_BUNDLE = "kanban-familial-panel.js";

interface TextesChargeur {
  nom: string;
  description: string;
  chargement: string;
  echec: string;
  recharger: string;
}

/**
 * Textes du chargeur (textes.ts n'est pas importé : il est dans le bundle),
 * par langue. Celle de la page : hass.language s'il est connu, sinon
 * l'attribut lang que HA pose sur <html>. Le nom du sélecteur de cartes est
 * enregistré au chargement du module, avant toute connexion : il suit donc
 * la langue du profil, pas un réglage forcé de la famille.
 */
export const TEXTES_CHARGEUR: Readonly<Record<CodeLangue, TextesChargeur>> = {
  fr: {
    nom: "Kanban familial",
    description: "Le tableau des tâches de la famille, avec le mode enfants pour la tablette.",
    chargement: "Chargement du Kanban…",
    echec: "Le Kanban n'a pas pu se charger.",
    recharger: "Recharger la page",
  },
  en: {
    nom: "Family Kanban",
    description: "The family's task board, with kids mode for the tablet.",
    chargement: "Loading the Kanban…",
    echec: "The Kanban could not load.",
    recharger: "Reload the page",
  },
};

/** Textes du chargeur dans la langue de la page. */
export function textesChargeur(langueHA?: string | null): TextesChargeur {
  return TEXTES_CHARGEUR[langueDePage(langueHA)];
}

export const DOCUMENTATION = "https://github.com/JulienChafraix/kanban-familial";

/**
 * URL absolue du bundle, à partir de celle du chargeur : même dossier, et
 * `v` = le paramètre `b` du chargeur (l'empreinte du bundle, identique au
 * `v` du module du panneau). C'est exactement l'URL du panneau.
 */
export function urlBundle(urlChargeur: string): string {
  const b = new URL(urlChargeur).searchParams.get("b");
  return new URL(b ? `${FICHIER_BUNDLE}?v=${encodeURIComponent(b)}` : FICHIER_BUNDLE, urlChargeur).href;
}

/** Carte définie par le bundle (seuls les membres utilisés ici). */
interface CarteInterne extends HTMLElement {
  setConfig(config: unknown): void;
  hass: unknown;
  preview: boolean;
}

type Importeur = (url: string) => Promise<unknown>;

let promesseBundle: Promise<void> | null = null;

/** Importe le bundle une seule fois pour toutes les cartes et l'éditeur. */
export function chargerBundle(): Promise<void> {
  promesseBundle ??= KanbanFamilialCard.importer(urlBundle(KanbanFamilialCard.urlChargeur)).then(() => {
    if (!customElements.get(ELEMENT_CARTE)) throw new Error(`${ELEMENT_CARTE} absent du bundle`);
  });
  return promesseBundle;
}

/** Pour les tests : oublie le bundle importé (ou l'échec). */
export function oublierBundle(): void {
  promesseBundle = null;
}

/**
 * Élément mandataire, sans Lit : il porte le contrat Lovelace et place la
 * carte du bundle comme unique enfant dès qu'elle est définie.
 */
export class KanbanFamilialCard extends HTMLElement {
  /** Import du bundle (injectable pour les tests). */
  static importer: Importeur = (url) => import(/* @vite-ignore */ url);
  /** URL de ce module (injectable pour les tests). */
  static urlChargeur: string = import.meta.url;
  /** Rechargement de la page après un échec (injectable pour les tests). */
  static recharger: () => void = () => location.reload();

  /** Configuration proposée par le sélecteur de cartes (3.5). */
  static getStubConfig(): Record<string, unknown> {
    return { ...CONFIG_STUB };
  }

  /** Éditeur visuel : attend le bundle, qui le définit. */
  static async getConfigElement(): Promise<HTMLElement> {
    await chargerBundle();
    return document.createElement(ELEMENT_EDITEUR);
  }

  private _config: ConfigCarte = validerConfig({});
  private _brute: unknown = {};
  private _hass: unknown = undefined;
  private _preview = false;
  private _interne: CarteInterne | null = null;
  private _montage = false;

  /** Valide tout de suite : HA affiche l'erreur à la place de la carte. */
  setConfig(brute: unknown): void {
    const config = validerConfig(brute);
    avertirClesInconnues(brute);
    this._config = config;
    this._brute = brute;
    this._interne?.setConfig(brute);
  }

  get hass(): unknown {
    return this._hass;
  }

  /** Réaffecté à chaque changement d'état de la maison : retenu et transmis, sans rendu. */
  set hass(hass: unknown) {
    this._hass = hass;
    if (this._interne) this._interne.hass = hass;
  }

  get preview(): boolean {
    return this._preview;
  }

  set preview(preview: boolean) {
    this._preview = Boolean(preview);
    if (this._interne) this._interne.preview = this._preview;
  }

  /** Hauteur conseillée en « masonry » (unités de 50 px). */
  getCardSize(): number {
    return tailleMasonry(this._config);
  }

  /** Taille conseillée dans la grille « sections ». */
  getGridOptions(): ReturnType<typeof optionsGrille> {
    return optionsGrille(this._config);
  }

  connectedCallback(): void {
    this.style.display = "block";
    this.style.height = "100%";
    if (this._interne || this._montage) return;
    this._montage = true;
    this._message(this._textes().chargement, false);
    chargerBundle().then(
      () => this._monter(),
      () => {
        this._montage = false;
        this._message(this._textes().echec, true);
      },
    );
  }

  private _monter(): void {
    this._montage = false;
    if (this._interne) return;
    const interne = document.createElement(ELEMENT_CARTE) as CarteInterne;
    interne.setConfig(this._brute);
    interne.preview = this._preview;
    if (this._hass !== undefined) interne.hass = this._hass;
    this._interne = interne;
    this.replaceChildren(interne);
  }

  /** Textes dans la langue du profil (hass.language), sinon de la page. */
  private _textes(): TextesChargeur {
    const langue = (this._hass as { language?: unknown } | undefined)?.language;
    return textesChargeur(typeof langue === "string" ? langue : null);
  }

  /** Carte d'attente ou d'échec (ha-card, sans Lit ni HTML brut). */
  private _message(texte: string, echec: boolean): void {
    const carte = document.createElement("ha-card");
    carte.setAttribute("role", "status");
    carte.style.cssText = "display:block;padding:16px;height:100%;box-sizing:border-box";
    const p = document.createElement("p");
    p.textContent = texte;
    p.style.margin = "0 0 12px";
    carte.append(p);
    if (echec) {
      const bouton = document.createElement("button");
      bouton.type = "button";
      bouton.textContent = this._textes().recharger;
      bouton.addEventListener("click", () => KanbanFamilialCard.recharger());
      carte.append(bouton);
    }
    this.replaceChildren(carte);
  }
}

interface EntreeCarte {
  type: string;
  name: string;
  description: string;
  preview: boolean;
  documentationURL: string;
}

/** Enregistre la carte (une seule fois, même si le module est évalué deux fois). */
export function enregistrerCarte(): void {
  const w = window as unknown as { customCards?: EntreeCarte[] };
  w.customCards ??= [];
  if (!w.customCards.some((c) => c?.type === TYPE_CARTE)) {
    const t = textesChargeur();
    w.customCards.push({
      type: TYPE_CARTE,
      name: t.nom,
      description: t.description,
      // Le sélecteur de cartes ne charge pas le bundle pour un aperçu.
      preview: false,
      documentationURL: DOCUMENTATION,
    });
  }
  if (!customElements.get(TYPE_CARTE)) customElements.define(TYPE_CARTE, KanbanFamilialCard);
}

enregistrerCarte();
