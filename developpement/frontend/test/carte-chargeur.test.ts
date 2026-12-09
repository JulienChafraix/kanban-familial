// Lot P3-c, CA2 à CA4 : le chargeur léger et l'élément mandataire
// kanban-familial-card. Le bundle est remplacé par un faux import.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import sourceChargeur from "../src/carte/chargeur.ts?raw";
import sourceConfig from "../src/carte/config.ts?raw";
import sourceCodes from "../src/i18n/codes.ts?raw";
import {
  chargerBundle,
  ELEMENT_CARTE,
  enregistrerCarte,
  textesChargeur,
  ELEMENT_EDITEUR,
  KanbanFamilialCard,
  oublierBundle,
  TYPE_CARTE,
  urlBundle,
} from "../src/carte/chargeur.ts";

// Pas d'outil de montage du panneau ici : il importerait le vrai bundle.
const texte = (el: Element | null | undefined): string => (el?.textContent ?? "").replace(/\s+/g, " ").trim();

/** Fausse carte du bundle : retient ce que le mandataire lui transmet. */
class FausseCarte extends HTMLElement {
  configs: unknown[] = [];
  hassRecus: unknown[] = [];
  preview = false;
  setConfig(c: unknown): void {
    this.configs.push(c);
  }
  set hass(h: unknown) {
    this.hassRecus.push(h);
  }
}
class FauxEditeur extends HTMLElement {}

let importer: ReturnType<typeof vi.fn<(url: string) => Promise<unknown>>>;

beforeEach(() => {
  oublierBundle();
  importer = vi.fn(async () => {
    if (!customElements.get(ELEMENT_CARTE)) customElements.define(ELEMENT_CARTE, FausseCarte);
    if (!customElements.get(ELEMENT_EDITEUR)) customElements.define(ELEMENT_EDITEUR, FauxEditeur);
    return {};
  });
  KanbanFamilialCard.importer = importer;
  KanbanFamilialCard.urlChargeur =
    "http://maison.test/kanban_familial_static/kanban-familial-carte.js?v=111111111111&b=0123456789ab";
});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

const attendre = () => new Promise((r) => setTimeout(r, 0));

function creer(config: unknown = { type: `custom:${TYPE_CARTE}` }): KanbanFamilialCard {
  const carte = document.createElement(TYPE_CARTE) as KanbanFamilialCard;
  carte.setConfig(config);
  return carte;
}

describe("chargeur : enregistrement (CA2)", () => {
  it("définit kanban-familial-card et une seule entrée du sélecteur de cartes", () => {
    expect(customElements.get(TYPE_CARTE)).toBe(KanbanFamilialCard);
    const cartes = (window as unknown as { customCards: Record<string, unknown>[] }).customCards;
    expect(cartes.filter((c) => c.type === TYPE_CARTE)).toEqual([
      {
        type: "kanban-familial-card",
        name: "Kanban familial",
        description: "Le tableau des tâches de la famille, avec le mode enfants pour la tablette.",
        preview: false,
        documentationURL: "https://github.com/JulienChafraix/kanban-familial",
      },
    ]);
  });

  it("évalué deux fois (nouvelle URL après une mise à jour) : rien en double", async () => {
    vi.resetModules();
    const second = await import("../src/carte/chargeur.ts");
    expect(second.KanbanFamilialCard).not.toBe(KanbanFamilialCard);
    expect(customElements.get(TYPE_CARTE)).toBe(KanbanFamilialCard);
    const cartes = (window as unknown as { customCards: { type: string }[] }).customCards;
    expect(cartes.filter((c) => c.type === TYPE_CARTE)).toHaveLength(1);
  });

  it("une entrée d'une autre carte déjà présente est gardée", async () => {
    const w = window as unknown as { customCards: { type: string }[] };
    w.customCards = [{ type: "autre-carte" }];
    vi.resetModules();
    await import("../src/carte/chargeur.ts");
    expect(w.customCards.map((c) => c.type)).toEqual(["autre-carte", TYPE_CARTE]);
  });

  it("n'importe ni Lit, ni textes.ts, ni le code du Kanban", () => {
    const imports = (source: string) => [...source.matchAll(/^import .* from "(.+)";$/gm)].map((m) => m[1]);
    // P3-f : seulement les codes des langues (i18n/codes.ts, sans import), pas les dictionnaires.
    expect(imports(sourceChargeur)).toEqual(["../i18n/codes.ts", "../i18n/codes.ts", "./config.ts", "./config.ts"]);
    expect(imports(sourceConfig)).toEqual(["../api/types.ts", "../api/types.ts", "../i18n/codes.ts", "../i18n/codes.ts"]);
    expect(imports(sourceCodes)).toEqual([]);
  });

  it("URL du bundle : celle du module du panneau, v = paramètre b du chargeur", () => {
    expect(urlBundle(KanbanFamilialCard.urlChargeur)).toBe(
      "http://maison.test/kanban_familial_static/kanban-familial-panel.js?v=0123456789ab",
    );
    // Sans b (page de démonstration) : le fichier voisin, sans paramètre.
    expect(urlBundle("http://localhost:5173/src/carte/chargeur.ts")).toBe(
      "http://localhost:5173/src/carte/kanban-familial-panel.js",
    );
  });
});

describe("contrat Lovelace sans le bundle (CA4)", () => {
  it("setConfig invalide lève une Error en français, avant tout import", () => {
    const carte = document.createElement(TYPE_CARTE) as KanbanFamilialCard;
    expect(() => carte.setConfig({ vue: "tout" })).toThrow(
      "Kanban familial : « vue » doit valoir depart, globale, projet ou personne.",
    );
    expect(() => carte.setConfig({ retour_auto: "2" })).toThrow(Error);
    expect(importer).not.toHaveBeenCalled();
  });

  it("getCardSize et getGridOptions suivent la taille, sans import", () => {
    const carte = creer();
    expect(carte.getCardSize()).toBe(12);
    expect(carte.getGridOptions()).toEqual({ columns: 12, rows: 10, min_columns: 6, min_rows: 5 });
    carte.setConfig({ taille: "compacte" });
    expect(carte.getCardSize()).toBe(8);
    expect(carte.getGridOptions()).toEqual({ columns: 12, rows: 8, min_columns: 6, min_rows: 5 });
    expect(importer).not.toHaveBeenCalled();
  });

  it("une configuration invalide laisse la précédente en place", () => {
    const carte = creer({ taille: "compacte" });
    expect(() => carte.setConfig({ taille: "énorme" })).toThrow();
    expect(carte.getCardSize()).toBe(8);
  });

  it("getStubConfig : la configuration par défaut, une copie à chaque appel", () => {
    const stub = KanbanFamilialCard.getStubConfig();
    expect(stub).toEqual({ titre: "Kanban", vue: "depart", mode_enfants: "auto", taille: "confortable", retour_auto: 2 });
    stub.titre = "Autre";
    expect(KanbanFamilialCard.getStubConfig().titre).toBe("Kanban");
  });

  it("une clé inconnue : un seul avertissement dans la console", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const carte = creer({ colones: ["fait"] });
    carte.setConfig({ colones: ["fait"] });
    creer({ colones: ["fait"] });
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0][0]).toContain("colones");
  });
});

describe("bundle à la demande (CA3)", () => {
  it("rien n'est importé tant qu'aucune carte n'est affichée", async () => {
    creer();
    await attendre();
    expect(importer).not.toHaveBeenCalled();
  });

  it("à l'affichage : « Chargement du Kanban… », puis la carte du bundle", async () => {
    let finir: () => void = () => undefined;
    importer.mockImplementationOnce(
      () =>
        new Promise((r) => {
          finir = () => {
            if (!customElements.get(ELEMENT_CARTE)) customElements.define(ELEMENT_CARTE, FausseCarte);
            r({});
          };
        }),
    );
    const carte = creer({ titre: "Maison" });
    const hass = { connection: {} };
    carte.hass = hass;
    carte.preview = true;
    document.body.append(carte);
    expect(texte(carte.querySelector("ha-card"))).toBe("Chargement du Kanban…");
    expect(importer).toHaveBeenCalledWith(
      "http://maison.test/kanban_familial_static/kanban-familial-panel.js?v=0123456789ab",
    );
    finir();
    await attendre();
    const interne = carte.firstElementChild as FausseCarte;
    expect(interne).toBeInstanceOf(FausseCarte);
    expect(carte.children).toHaveLength(1);
    expect(interne.configs).toEqual([{ titre: "Maison" }]);
    expect(interne.hassRecus).toEqual([hass]);
    expect(interne.preview).toBe(true);
  });

  it("une seule importation pour deux cartes et l'éditeur", async () => {
    const a = creer();
    const b = creer();
    document.body.append(a, b);
    const editeur = await KanbanFamilialCard.getConfigElement();
    await attendre();
    expect(importer).toHaveBeenCalledOnce();
    expect(a.firstElementChild).toBeInstanceOf(FausseCarte);
    expect(b.firstElementChild).toBeInstanceOf(FausseCarte);
    expect(a.firstElementChild).not.toBe(b.firstElementChild);
    expect(editeur.localName).toBe(ELEMENT_EDITEUR);
    expect(editeur).toBeInstanceOf(FauxEditeur);
  });

  it("l'éditeur seul importe le bundle", async () => {
    await KanbanFamilialCard.getConfigElement();
    expect(importer).toHaveBeenCalledOnce();
  });

  it("après le chargement, hass, configuration et preview sont transmis, sans nouveau montage", async () => {
    const carte = creer();
    document.body.append(carte);
    await attendre();
    const interne = carte.firstElementChild as FausseCarte;
    const h1 = { connection: {}, states: { a: 1 } };
    const h2 = { connection: {}, states: { a: 2 } };
    carte.hass = h1;
    carte.hass = h2;
    carte.setConfig({ vue: "globale" });
    carte.preview = true;
    expect(carte.hass).toBe(h2);
    expect(interne.hassRecus).toEqual([h1, h2]);
    expect(interne.configs).toEqual([{ type: `custom:${TYPE_CARTE}` }, { vue: "globale" }]);
    expect(interne.preview).toBe(true);
    // Détachée puis rattachée (changement de vue du tableau de bord) : la même carte.
    carte.remove();
    document.body.append(carte);
    await attendre();
    expect(carte.firstElementChild).toBe(interne);
    expect(importer).toHaveBeenCalledOnce();
  });

  it("une configuration invalide n'atteint pas la carte interne", async () => {
    const carte = creer();
    document.body.append(carte);
    await attendre();
    const interne = carte.firstElementChild as FausseCarte;
    expect(() => carte.setConfig({ colonnes: [] })).toThrow();
    expect(interne.configs).toHaveLength(1);
  });

  it("échec de l'import : message et « Recharger la page »", async () => {
    importer.mockRejectedValueOnce(new TypeError("Failed to fetch dynamically imported module"));
    const recharger = vi.fn();
    const avant = KanbanFamilialCard.recharger;
    KanbanFamilialCard.recharger = recharger;
    try {
      const carte = creer();
      document.body.append(carte);
      await attendre();
      expect(texte(carte.querySelector("ha-card p"))).toBe("Le Kanban n'a pas pu se charger.");
      const bouton = carte.querySelector("button") as HTMLButtonElement;
      expect(texte(bouton)).toBe("Recharger la page");
      bouton.click();
      expect(recharger).toHaveBeenCalledOnce();
      // Un module en échec le reste : pas de nouvel essai sans recharger la page.
      const autre = creer();
      document.body.append(autre);
      await attendre();
      expect(texte(autre.querySelector("ha-card p"))).toBe("Le Kanban n'a pas pu se charger.");
      expect(importer).toHaveBeenCalledOnce();
      await expect(KanbanFamilialCard.getConfigElement()).rejects.toThrow();
    } finally {
      KanbanFamilialCard.recharger = avant;
    }
  });

  it("chargerBundle partage une seule promesse", () => {
    expect(chargerBundle()).toBe(chargerBundle());
    expect(importer).toHaveBeenCalledOnce();
  });
});

// Lot P3-f, CA9 : le chargeur parle la langue de la page, sans les dictionnaires.
describe("chargeur en anglais (CA9)", () => {
  it("customCards : « Family Kanban » si la page est en anglais", () => {
    const w = window as unknown as { customCards: Record<string, unknown>[] };
    const avant = w.customCards;
    try {
      w.customCards = [];
      document.documentElement.lang = "en";
      enregistrerCarte();
      expect(w.customCards).toEqual([
        expect.objectContaining({
          name: "Family Kanban",
          description: "The family's task board, with kids mode for the tablet.",
        }),
      ]);
    } finally {
      w.customCards = avant;
    }
  });

  it("chargement, échec et « Reload the page » suivent hass.language", async () => {
    importer.mockRejectedValueOnce(new TypeError("Failed to fetch dynamically imported module"));
    const carte = creer();
    carte.hass = { connection: {}, language: "en" };
    document.body.append(carte);
    expect(texte(carte.querySelector("ha-card"))).toBe("Loading the Kanban…");
    await attendre();
    expect(texte(carte.querySelector("ha-card p"))).toBe("The Kanban could not load.");
    expect(texte(carte.querySelector("button"))).toBe("Reload the page");
  });

  it("textesChargeur : profil, sinon la page ; langue inconnue → anglais", () => {
    expect(textesChargeur("fr").nom).toBe("Kanban familial");
    expect(textesChargeur("de").nom).toBe("Family Kanban");
    document.documentElement.lang = "en";
    expect(textesChargeur().nom).toBe("Family Kanban");
  });

  it("erreurs de configuration en anglais si la page est en anglais", () => {
    document.documentElement.lang = "en";
    const carte = document.createElement(TYPE_CARTE) as KanbanFamilialCard;
    expect(() => carte.setConfig({ vue: "tout" })).toThrow(/^Family Kanban: /);
    expect(() => carte.setConfig({ vue: "tout" })).not.toThrow(/doit valoir/);
    expect(() => carte.setConfig({ retour_auto: "2" })).toThrow(/^Family Kanban: /);
  });
});
