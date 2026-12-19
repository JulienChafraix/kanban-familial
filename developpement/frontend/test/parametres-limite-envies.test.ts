// P3-k : Paramètres › Options, « Envies par jour et par enfant » (CA1, CA29, CA30).
import { afterEach, describe, expect, it } from "vitest";
import type { Membre, Reglages } from "../src/api/types.ts";
import { definirLangue } from "../src/i18n/langue.ts";
import { ENFANT_1, ENFANT_2, instantane, membres } from "./outils/donnees.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(() => {
  definirLangue("fr");
  nettoyer();
});

async function parametres(reglages: Partial<Reglages> = {}, liste: Membre[] = membres()) {
  const connexion = new FausseConnexion();
  connexion.reponses["kanban_familial/utilisateurs"] = () => ({ utilisateurs: [] });
  const monte = await monterPanneau({ connexion, instantane: instantane({ reglages, membres: liste }) });
  (monte.racine.querySelector("kf-entete button.roue") as HTMLButtonElement).click();
  await stabiliser(monte.panneau);
  return monte;
}

const bloc = (racine: ParentNode) => racine.querySelector("kf-param-limite-envies") as HTMLElement;
/** Liste de la famille (« ») ou d'un enfant. */
const choix = (racine: ParentNode, cle = "") =>
  bloc(racine).querySelector(`select[data-cle="${cle}"]`) as HTMLSelectElement;
const choisir = (liste: HTMLSelectElement, valeur: string) => {
  liste.value = valeur;
  liste.dispatchEvent(new Event("change", { bubbles: true }));
};
const avec = (id: string, limite: Membre["limite_envies_jour"]) =>
  membres().map((m) => (m.id === id ? { ...m, limite_envies_jour: limite } : m));

describe("« Envies par jour et par enfant » (CA29)", () => {
  it("après les envies proposées : textes, 11 choix pour la famille, 12 par enfant, « En clair »", async () => {
    const { racine } = await parametres({ limite_envies_jour: 2 }, avec(ENFANT_1, 1));
    const b = bloc(racine);
    expect(b.previousElementSibling?.tagName).toBe("KF-PARAM-ENVIES");
    expect(texte(b.querySelector("h3"))).toBe("Envies par jour et par enfant");
    expect(texte(b.querySelector(".aide"))).toBe(
      "Compte chaque envie demandée aujourd'hui, choisie ou écrite. Une envie refusée ne compte plus. Les idées restent gratuites et sans limite.",
    );
    expect(tous(choix(racine), "option").map(texte)).toEqual([
      "Pas de limite",
      ...Array.from({ length: 10 }, (_, i) => `${i + 1} par jour`),
    ]);
    expect(choix(racine).value).toBe("2");
    expect(choix(racine).getAttribute("aria-label")).toBe("Envies par jour et par enfant");
    const un = choix(racine, ENFANT_1);
    expect(un.getAttribute("aria-label")).toBe("Envies par jour pour Enfant 1");
    expect(un.value).toBe("1");
    expect(un.options).toHaveLength(12);
    expect(texte(un.options[0])).toBe("Comme la famille (2 par jour)");
    expect(choix(racine, ENFANT_2).value).toBe("famille");
    expect(b.querySelectorAll("kf-avatar")).toHaveLength(2);
    expect(tous(b, ".en-clair-limite p").map(texte)).toEqual([
      "Enfant 1 : 1 envie par jour",
      "Enfant 2 : 2 envies par jour",
    ]);
    expect(texte(b.querySelector(".bloquer-envies"))).toBe(
      "Pour bloquer toutes les envies, fermez la boîte à idées ou mettez les étoiles en pause.",
    );
  });

  it("par défaut et avec un serveur d'avant 1.8.0 (champs absents) : pas de limite", async () => {
    const { racine } = await parametres();
    expect(choix(racine).value).toBe("aucune");
    expect(choix(racine, ENFANT_1).value).toBe("famille");
    expect(texte(choix(racine, ENFANT_1).options[0])).toBe("Comme la famille (pas de limite)");
    expect(tous(bloc(racine), ".en-clair-limite p").map(texte)).toEqual([
      "Enfant 1 : pas de limite",
      "Enfant 2 : pas de limite",
    ]);
  });

  it("la famille envoie reglages/modifier, l'enfant membre/modifier (nombre ou texte, CA1)", async () => {
    const { panneau, racine, connexion } = await parametres({}, avec(ENFANT_1, 3));
    choisir(choix(racine), "4");
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({ type: "kanban_familial/reglages/modifier", limite_envies_jour: 4 });
    expect(choix(racine).disabled).toBe(true);
    connexion.resoudre({ reglages: {} });
    await stabiliser(panneau);
    for (const [valeur, attendu] of [["10", 10], ["aucune", "aucune"], ["famille", "famille"]] as const) {
      choisir(choix(racine, ENFANT_1), valeur);
      await stabiliser(panneau);
      expect(connexion.commandes().at(-1)).toEqual({
        type: "kanban_familial/membre/modifier",
        membre_id: ENFANT_1,
        limite_envies_jour: attendu,
      });
      connexion.resoudre({ membre: {} });
      await stabiliser(panneau);
    }
  });

  it("refus : le message, et la liste revient à la valeur du serveur", async () => {
    const { panneau, racine, connexion } = await parametres({ limite_envies_jour: 2 });
    choisir(choix(racine), "5");
    await stabiliser(panneau);
    connexion.rejeter({ code: "unauthorized", message: "Seul un parent peut le faire." });
    await stabiliser(panneau);
    expect(choix(racine).value).toBe("2");
    expect(choix(racine).disabled).toBe(false);
    expect(texte(bloc(racine).querySelector("[role=alert]"))).toContain("Seul un parent peut le faire.");
  });

  it("la valeur suit l'état : un autre écran change la famille", async () => {
    const { panneau, racine, connexion } = await parametres();
    const reglages = { ...instantane().reglages, limite_envies_jour: 1 };
    connexion.emettreChangements([{ collection: "reglages", action: "modifie", id: null, objet: reglages }]);
    await stabiliser(panneau);
    expect(choix(racine).value).toBe("1");
    expect(texte(bloc(racine).querySelector(".en-clair-limite p"))).toBe("Enfant 1 : 1 envie par jour");
  });

  it("aucun enfant : la famille seule, sans section ni « En clair »", async () => {
    const { racine } = await parametres({}, membres().filter((m) => m.role === "parent"));
    expect(tous(bloc(racine), "select")).toHaveLength(1);
    expect(bloc(racine).querySelector("h4, .limites-enfants, .en-clair-limite")).toBeNull();
  });

  it("étoiles en pause : le bloc disparaît", async () => {
    const { racine } = await parametres({ etoiles_actives: false });
    expect(bloc(racine)).toBeNull();
  });

  it("anglais (CA30)", async () => {
    const { panneau, racine } = await parametres({ limite_envies_jour: 2 }, avec(ENFANT_1, 1));
    definirLangue("en");
    await stabiliser(panneau);
    const b = bloc(racine);
    expect(texte(b.querySelector("h3"))).toBe("Wishes per day and per child");
    expect(texte(b.querySelector("h4"))).toBe("For each child");
    expect(texte(choix(racine).options[0])).toBe("No limit");
    expect(texte(choix(racine).options[1])).toBe("1 per day");
    expect(texte(choix(racine, ENFANT_1).options[0])).toBe("Same as the family (2 per day)");
    expect(tous(b, ".en-clair-limite p").map(texte)).toEqual([
      "Enfant 1: 1 wish per day",
      "Enfant 2: 2 wishes per day",
    ]);
  });
});
