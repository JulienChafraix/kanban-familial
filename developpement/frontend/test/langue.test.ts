// Lot P3-f, CA6 (analyse 3.2) : la règle qui choisit la langue d'un écran,
// la langue courante de la page et la liaison vivante des textes.
import { describe, expect, it, vi } from "vitest";
import { estCodeLangue, langueDeEtiquette, langueDePage, LOCALES } from "../src/i18n/codes.ts";
import {
  CODES_LANGUES,
  definirLangue,
  DICTIONNAIRES,
  dictionnaireCourant,
  ecouterLangue,
  langueCourante,
  LANGUES,
  localeCourante,
  resoudreLangue,
} from "../src/i18n/langue.ts";
import { textes } from "../src/textes.ts";

describe("resoudreLangue (CA6)", () => {
  it.each([
    ["auto", "fr", "fr"],
    ["auto", "fr-CA", "fr"],
    ["auto", "en", "en"],
    ["auto", "en-GB", "en"],
    ["auto", "de", "en"],
    ["auto", "zh-Hans", "en"],
    ["auto", "pt_BR", "en"],
    ["auto", undefined, "fr"],
    [undefined, "en", "en"],
    [undefined, undefined, "fr"],
    ["de", "fr", "fr"],
    ["de", "en", "en"],
    ["fr", "en", "fr"],
    ["en", "fr", "en"],
    ["en", undefined, "en"],
  ] as const)("réglage %s, profil %s → %s", (reglage, profil, attendu) => {
    expect(resoudreLangue(reglage, profil)).toBe(attendu);
  });

  it("étiquettes BCP 47 : majuscules et soulignés compris ; vide → null", () => {
    expect(langueDeEtiquette("FR")).toBe("fr");
    expect(langueDeEtiquette("fr_BE")).toBe("fr");
    expect(langueDeEtiquette("EN-us")).toBe("en");
    expect(langueDeEtiquette("")).toBeNull();
    expect(langueDeEtiquette(null)).toBeNull();
    expect(estCodeLangue("fr")).toBe(true);
    expect(estCodeLangue("de")).toBe(false);
    expect(estCodeLangue(3)).toBe(false);
  });

  it("langue de la page (chargeur) : hass.language, sinon <html lang>, sinon le navigateur", () => {
    document.documentElement.lang = "en";
    expect(langueDePage()).toBe("en");
    expect(langueDePage("fr")).toBe("fr");
    document.documentElement.lang = "";
    // jsdom : navigator.language vaut en-US.
    expect(langueDePage()).toBe(resoudreLangue(undefined, navigator.language));
  });

  it("une langue = un dictionnaire, une locale et une entrée du choix", () => {
    expect([...CODES_LANGUES]).toEqual(["fr", "en"]);
    expect(Object.keys(DICTIONNAIRES)).toEqual([...CODES_LANGUES]);
    expect(Object.keys(LOCALES)).toEqual([...CODES_LANGUES]);
    expect(LANGUES.map((l) => l.code)).toEqual([...CODES_LANGUES]);
    expect(LANGUES.map((l) => l.nom)).toEqual(["Français", "English"]);
  });
});

describe("langue courante de la page", () => {
  it("français au départ (installation des tests), locale fr-FR", () => {
    expect(langueCourante()).toBe("fr");
    expect(localeCourante()).toBe("fr-FR");
    expect(dictionnaireCourant()).toBe(DICTIONNAIRES.fr);
  });

  it("definirLangue ne prévient les écouteurs que si la langue change", () => {
    const rappel = vi.fn();
    const arreter = ecouterLangue(rappel);
    definirLangue("fr");
    expect(rappel).not.toHaveBeenCalled();
    definirLangue("en");
    expect(rappel).toHaveBeenCalledTimes(1);
    expect(langueCourante()).toBe("en");
    expect(localeCourante()).toBe("en-GB");
    definirLangue("en");
    expect(rappel).toHaveBeenCalledTimes(1);
    arreter();
    definirLangue("fr");
    expect(rappel).toHaveBeenCalledTimes(1);
  });

  it("textes est une liaison vivante : le dictionnaire de la nouvelle langue", () => {
    expect(textes).toBe(DICTIONNAIRES.fr);
    expect(textes.creation.nouveauTicket).toBe("Nouveau ticket");
    definirLangue("en");
    expect(textes).toBe(DICTIONNAIRES.en);
    expect(textes.creation.nouveauTicket).toBe("New task");
    expect(textes.titre).toBe("Family Kanban");
    definirLangue("fr");
    expect(textes.titre).toBe("Kanban familial");
  });

  it("un écouteur qui se désabonne pendant l'appel ne gêne pas les autres", () => {
    const second = vi.fn();
    const arreter = ecouterLangue(() => arreter());
    const arreter2 = ecouterLangue(second);
    definirLangue("en");
    expect(second).toHaveBeenCalledTimes(1);
    arreter2();
  });
});
