// Lot P3-f, CA7 (analyse 3.2 et 3.6) : le panneau suit la langue résolue
// (réglage, sinon profil HA) et bascule en direct, sans rechargement.
import { afterEach, describe, expect, it } from "vitest";
import type { Instantane } from "../src/api/types.ts";
import { vueGlobale } from "../src/etat/vues.ts";
import { langueCourante } from "../src/i18n/langue.ts";
import { instantane, REGLAGES, ticket } from "./outils/donnees.ts";
import { fiche } from "./outils/fiche.ts";
import { bouton, carte, monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

const PRIORITAIRE = ticket({ id: "p1", titre: "Réparer le vélo", priorite: "haute" });
const A_PRENDRE = ticket({ id: "g1", titre: "Vider le lave-vaisselle", groupe: "parents" });

async function monter(
  options: { langue?: string | null; reglage?: string; donnees?: Instantane; mesTaches?: boolean } = {},
) {
  const monte = await monterPanneau({
    langue: options.langue,
    instantane: options.donnees ?? instantane({ tickets: [PRIORITAIRE], reglages: { langue: options.reglage ?? "auto" } }),
  });
  if (!options.mesTaches) {
    monte.panneau["_vue"] = vueGlobale();
    await stabiliser(monte.panneau);
  }
  const r = monte.racine;
  const colonnes = () => tous(r, "kf-colonne h2 .titre-panneau").map(texte);
  const titre = () => texte(r.querySelector("kf-entete h1"));
  const nouveau = () => texte(r.querySelector("kf-entete button.creer")).replace(/^\+\s*/, "");
  const changerReglage = async (langue: string) => {
    monte.connexion.emettreChangements([
      { collection: "reglages", action: "modifie", id: null, objet: { ...REGLAGES, langue } },
    ]);
    await stabiliser(monte.panneau);
  };
  const changerProfil = async (language: string) => {
    monte.panneau.hass = { connection: monte.connexion, language };
    await stabiliser(monte.panneau);
  };
  return { ...monte, colonnes, titre, nouveau, changerReglage, changerProfil };
}

describe("panneau en anglais (CA7)", () => {
  it("hass.language = en, réglage auto : tout est anglais, lang=en", async () => {
    const { panneau, racine, colonnes, titre, nouveau } = await monter({ langue: "en" });
    expect(panneau.lang).toBe("en");
    expect(langueCourante()).toBe("en");
    expect(titre()).toBe("Family Kanban");
    expect(nouveau()).toBe("New task");
    expect(colonnes()).toEqual(["Ideas", "To do", "In progress", "Waiting", "Done"]);
    expect(texte(carte(racine, "p1")?.querySelector(".prioritaire"))).toBe("High priority");
  });

  it("profil allemand : anglais (repli) ; profil absent : français", async () => {
    expect((await monter({ langue: "de" })).panneau.lang).toBe("en");
    nettoyer();
    const sans = await monter({ langue: null });
    expect(sans.panneau.lang).toBe("fr");
    expect(sans.titre()).toBe("Kanban familial");
  });

  it("un changement reglages bascule en direct en-tête, colonnes, carte, fiche et dialogue ouverts", async () => {
    const m = await monter({ langue: "en" });
    const { panneau, racine } = m;
    (carte(racine, "p1") as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await stabiliser(panneau);
    const f = fiche(racine);
    expect(bouton(f, "Save")).not.toBeNull();
    bouton(f, "Delete")?.click();
    await stabiliser(panneau);
    expect(texte(f.querySelector("[role=alertdialog]"))).toContain("Delete this task for good?");

    await m.changerReglage("fr");
    expect(panneau.lang).toBe("fr");
    expect(m.titre()).toBe("Kanban familial");
    expect(m.nouveau()).toBe("Nouveau ticket");
    expect(m.colonnes()).toEqual(["Idées", "À faire", "En cours", "En attente", "Fait"]);
    expect(texte(carte(racine, "p1")?.querySelector(".prioritaire"))).toBe("Prioritaire");
    expect(bouton(fiche(racine), "Enregistrer")).not.toBeNull();
    expect(texte(fiche(racine).querySelector("[role=alertdialog]"))).toContain("Supprimer définitivement ce ticket ?");
    // Le titre saisi n'est pas traduit.
    expect((fiche(racine).querySelector("input[name=titre]") as HTMLInputElement).value).toBe("Réparer le vélo");
  });

  it("en auto, un nouvel objet hass avec une autre langue fait basculer", async () => {
    const m = await monter({ langue: "fr" });
    expect(m.nouveau()).toBe("Nouveau ticket");
    await m.changerProfil("en");
    expect(m.nouveau()).toBe("New task");
    expect(m.panneau.lang).toBe("en");
    await m.changerProfil("fr-BE");
    expect(m.nouveau()).toBe("Nouveau ticket");
  });

  it("en forcé, le profil HA ne change rien", async () => {
    const m = await monter({ langue: "fr", reglage: "en" });
    expect(m.nouveau()).toBe("New task");
    await m.changerProfil("fr");
    expect(m.nouveau()).toBe("New task");
    // Retour à auto : le profil reprend la main.
    await m.changerReglage("auto");
    expect(m.nouveau()).toBe("Nouveau ticket");
  });

  it("un message d'erreur affiché se retraduit", async () => {
    // « Mes tâches » : « Je m'en occupe » sur une tâche du groupe, refusé par le serveur.
    const m = await monter({ langue: "fr", mesTaches: true, donnees: instantane({ tickets: [A_PRENDRE] }) });
    const { panneau, racine, connexion } = m;
    bouton(racine.querySelector("kf-a-prendre") as HTMLElement, "Je m'en occupe")?.click();
    await stabiliser(panneau);
    connexion.rejeter({ code: "conflict", message: "Déjà pris par quelqu'un." });
    await stabiliser(panneau);
    const erreur = () => texte(racine.querySelector(".notification"));
    expect(erreur()).toContain("Déjà pris par quelqu'un.");
    await m.changerReglage("en");
    expect(erreur()).toContain("Action not possible");
    expect(erreur()).toContain("This can't be done right now.");
    expect(erreur()).not.toContain("Déjà pris");
  });
});
