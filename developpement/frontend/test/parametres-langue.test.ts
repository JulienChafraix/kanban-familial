// Lot P3-f, CA10 (analyse 3.9) : le choix « Langue » en tête de
// Paramètres › Options, ses trois boutons, son aide et son clavier.
import { afterEach, describe, expect, it } from "vitest";
import { instantane, MOI_ECRAN, MOI_ENFANT, MOI_LECTEUR, REGLAGES } from "./outils/donnees.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

async function parametres(options: { reglage?: string; langue?: string; langueSysteme?: string } = {}) {
  const connexion = new FausseConnexion();
  connexion.reponses["kanban_familial/utilisateurs"] = () => ({ utilisateurs: [] });
  const monte = await monterPanneau({
    connexion,
    langue: options.langue,
    langueSysteme: options.langueSysteme,
    instantane: instantane({ reglages: options.reglage === undefined ? {} : { langue: options.reglage } }),
  });
  (monte.racine.querySelector("kf-entete button.roue") as HTMLButtonElement).click();
  await stabiliser(monte.panneau);
  const r = monte.racine;
  const groupe = () => r.querySelector(".options [role=radiogroup].choix-langue") as HTMLElement;
  const radios = () => tous<HTMLButtonElement>(groupe(), "[role=radio]");
  const aide = () => texte(r.querySelector("#kf-aide-langue"));
  const envois = () => connexion.commandes().filter((c) => c.type === "kanban_familial/reglages/modifier");
  return { ...monte, groupe, radios, aide, envois };
}

describe("choix « Langue » (CA10)", () => {
  it("en tête des Options : radiogroup nommé, trois radios dans l'ordre des maquettes", async () => {
    const { racine, groupe, radios } = await parametres({ reglage: "auto" });
    const options = racine.querySelector("section.options") as HTMLElement;
    expect(options.querySelector(".contenu-repliable > *")?.classList.contains("ligne-langue")).toBe(true);
    const nom = racine.querySelector(`#${groupe().getAttribute("aria-labelledby")}`);
    expect(texte(nom)).toBe("Langue");
    expect(groupe().getAttribute("aria-describedby")).toBe("kf-aide-langue");
    expect(radios().map(texte)).toEqual(["Comme Home Assistant", "Français", "English"]);
    expect(radios().map((b) => b.lang)).toEqual(["fr", "fr", "en"]);
    expect(radios().map((b) => b.getAttribute("aria-checked"))).toEqual(["true", "false", "false"]);
    expect(radios().map((b) => b.tabIndex)).toEqual([0, -1, -1]);
  });

  it("aides des trois choix, en français", async () => {
    const auto = await parametres({ reglage: "auto", langueSysteme: "fr" });
    expect(auto.aide()).toBe(
      "Panneau, carte murale et notifications. Chaque compte suit la langue de son profil Home Assistant (ici : français). " +
        "Les notifications suivent la langue du système Home Assistant (ici : français).",
    );
    nettoyer();
    const fr = await parametres({ reglage: "fr" });
    expect(fr.aide()).toBe(
      "Panneau, carte murale et notifications, en français pour toute la famille, quel que soit le profil.",
    );
    expect(fr.radios().map((b) => b.getAttribute("aria-checked"))).toEqual(["false", "true", "false"]);
  });

  it("aides en anglais ; « Same as Home Assistant » porte la langue de l'écran", async () => {
    const en = await parametres({ reglage: "en", langue: "fr" });
    expect(texte(en.racine.querySelector("#kf-lbl-langue"))).toBe("Language");
    expect(en.radios().map(texte)).toEqual(["Same as Home Assistant", "Français", "English"]);
    expect(en.radios()[0].lang).toBe("en");
    expect(en.aide()).toBe(
      "Panel, wall card and notifications, in English for the whole family, whatever the profile.",
    );
    nettoyer();
    const auto = await parametres({ reglage: "auto", langue: "en-GB", langueSysteme: "de" });
    expect(auto.aide()).toBe(
      "Panel, wall card and notifications. Each account follows the language of its Home Assistant profile (here: English). " +
        "Notifications follow the Home Assistant system language (here: English).",
    );
  });

  it("sans langue système connue : seulement la phrase du profil", async () => {
    const { aide } = await parametres({ reglage: "auto" });
    expect(aide()).toBe(
      "Panneau, carte murale et notifications. Chaque compte suit la langue de son profil Home Assistant (ici : français).",
    );
  });

  it("valeur inconnue (version future) : « Comme Home Assistant » coché", async () => {
    const { radios } = await parametres({ reglage: "de" });
    expect(radios()[0].getAttribute("aria-checked")).toBe("true");
  });

  it("clic sur English : reglages/modifier {langue: en} ; le choix coché ne renvoie rien", async () => {
    const { panneau, radios, envois } = await parametres({ reglage: "auto" });
    radios()[0].click();
    await stabiliser(panneau);
    expect(envois()).toEqual([]);
    radios()[2].click();
    await stabiliser(panneau);
    expect(envois()).toEqual([{ type: "kanban_familial/reglages/modifier", langue: "en" }]);
  });

  it("flèches : le choix voisin, avec bouclage ; un seul bouton tabulable", async () => {
    const { panneau, connexion, radios, envois } = await parametres({ reglage: "fr" });
    expect(radios().filter((b) => b.tabIndex === 0)).toHaveLength(1);
    radios()[1].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await stabiliser(panneau);
    expect(envois().at(-1)).toEqual({ type: "kanban_familial/reglages/modifier", langue: "en" });
    expect(document.activeElement === panneau).toBe(true);
    expect(panneau.shadowRoot?.activeElement).toBe(radios()[2]);
    radios()[1].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    await stabiliser(panneau);
    expect(envois().at(-1)).toEqual({ type: "kanban_familial/reglages/modifier", langue: "auto" });
    radios()[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    await stabiliser(panneau);
    expect(envois().at(-1)).toEqual({ type: "kanban_familial/reglages/modifier", langue: "en" });
    const avant = envois().length;
    radios()[0].dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await stabiliser(panneau);
    expect(envois()).toHaveLength(avant);
    // Le serveur répond : l'interface bascule, le choix suit.
    connexion.emettreChangements([
      { collection: "reglages", action: "modifie", id: null, objet: { ...REGLAGES, langue: "en" } },
    ]);
    await stabiliser(panneau);
    expect(radios().map((b) => b.getAttribute("aria-checked"))).toEqual(["false", "false", "true"]);
    expect(radios().map((b) => b.tabIndex)).toEqual([-1, -1, 0]);
  });

  it("jamais pour un enfant, la tablette ou un lecteur (pas de Paramètres)", async () => {
    for (const moi of [MOI_ENFANT, MOI_ECRAN, MOI_LECTEUR]) {
      const { racine } = await monterPanneau({ instantane: instantane({ moi }) });
      expect(racine.querySelector("kf-entete button.roue")).toBeNull();
      expect(racine.querySelector(".choix-langue")).toBeNull();
      nettoyer();
    }
  });
});
