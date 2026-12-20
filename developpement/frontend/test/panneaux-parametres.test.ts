// P3-m : blocs des Paramètres (CA1, CA7, CA9, CA14 à CA16).
import { afterEach, describe, expect, it } from "vitest";
import { CLE_PANNEAUX } from "../src/etat/panneaux.ts";
import { ENFANT_1, ENFANT_2, enviesProposees, instantane, membres, regle } from "./outils/donnees.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

const COMPTES = [{ id: "c1", nom: "Tablette", ecran: true, eligible_ecran: true, membre_id: null, raisons: [] }];

async function monter(options: { narrow?: boolean; ouvrir?: string; sansComptes?: boolean } = {}) {
  const connexion = new FausseConnexion();
  if (!options.sansComptes) connexion.reponses["kanban_familial/utilisateurs"] = () => ({ utilisateurs: COMPTES });
  const monte = await monterPanneau({
    connexion,
    narrow: options.narrow ?? true,
    instantane: instantane({
      membres: membres().map((m) => (m.id === ENFANT_2 ? { ...m, archive: true } : m)),
      recurrences: [regle()],
      enviesProposees: enviesProposees(),
    }),
  });
  const ouvrir = async (section = "") => {
    monte.panneau["_ouvrirParametres"]("", section);
    await stabiliser(monte.panneau);
  };
  await ouvrir(options.ouvrir);
  const replier = (id: string) => monte.racine.querySelector(`[data-replier="param:${id}"]`) as HTMLButtonElement;
  const ouvert = (id: string) => replier(id).getAttribute("aria-expanded") === "true";
  const basculer = async (id: string) => {
    replier(id).click();
    await stabiliser(monte.panneau);
  };
  const ouverts = () =>
    tous(monte.racine, '[data-replier^="param:"][aria-expanded="true"]').map((b) => b.dataset.replier?.slice(6));
  const tout = () => monte.racine.querySelector(".tout-replier") as HTMLButtonElement;
  const resume = (id: string) => texte(replier(id).querySelector(".resume-panneau"));
  return { ...monte, ouvrir, replier, ouvert, basculer, ouverts, tout, resume };
}

const TOUS = ["membres", "ecrans", "options", "tirelires", "notifications", "groupes", "projets", "recurrences", "archives"];

describe("départ et résumés (CA1, CA6)", () => {
  it("téléphone : tout est réduit, chaque bloc dit ce qu'il contient", async () => {
    const m = await monter();
    expect(m.ouverts()).toEqual([]);
    expect(TOUS.map((id) => `${id} : ${m.resume(id)}`)).toEqual([
      "membres : Parent A, Parent B, Enfant 1",
      "ecrans : 1 écran",
      "options : Langue, limites, étoiles et envies",
      "tirelires : Enfant 1",
      "notifications : 2 parents",
      "groupes : Parents, Enfants, Tout le monde",
      "projets : Quotidien, Maison, Vacances, École",
      "recurrences : 1 règle",
      "archives : Enfant 2",
    ]);
  });

  it("bureau : tout est ouvert, sauf « Archivés »", async () => {
    const m = await monter({ narrow: false });
    expect(m.ouverts().sort()).toEqual(TOUS.filter((id) => id !== "archives").sort());
  });
});

describe("« Tout réduire » et « Tout ouvrir » (CA14)", () => {
  it("un bloc ouvert suffit pour « Tout réduire » ; le choix est retenu", async () => {
    const m = await monter();
    expect(texte(m.tout())).toBe("Tout ouvrir");
    await m.basculer("groupes");
    expect(texte(m.tout())).toBe("Tout réduire");
    m.tout().click();
    await stabiliser(m.panneau);
    expect(m.ouverts()).toEqual([]);
    m.tout().click();
    await stabiliser(m.panneau);
    expect(m.ouverts().sort()).toEqual([...TOUS].sort());
    document.body.replaceChildren();
    expect((await monter()).ouverts()).toHaveLength(TOUS.length);
  });
});

describe("ouvertures directes (CA15)", () => {
  it.each([
    [`membre:${ENFANT_1}`, "membres", "#kf-membre-prenom"],
    [`archiver-membre:${ENFANT_1}`, "membres", "kf-confirmation-inline"],
    ["archiver-groupe:enfants", "groupes", "#kf-groupe-nom"],
    ["projet:maison", "projets", "#kf-projet-nom"],
    ["recurrences", "recurrences", "[data-regle]"],
    ["archives", "archives", ".liste-archives"],
    ["tirelires", "tirelires", ".journal-etoiles, .ligne-param, [data-membre]"],
    ["options", "options", ".interrupteur"],
    ["envies", "options", "kf-param-envies"],
    ["envies:ajouter", "options", "kf-formulaire-envie"],
    ["notifications", "notifications", ".interrupteur"],
  ])("%s : le bloc s'ouvre, sans changer le choix retenu", async (lien, bloc, selecteur) => {
    const m = await monter({ ouvrir: lien });
    expect(m.ouverts()).toEqual([bloc]);
    const section = m.replier(bloc).closest("section") as HTMLElement;
    const cible = section.querySelector(selecteur);
    expect(cible).not.toBeNull();
    expect(cible?.closest("[hidden]")).toBeNull();
    expect(localStorage.getItem(CLE_PANNEAUX)).toBeNull();
    // Ouverture suivante des Paramètres : réduit, comme avant.
    m.panneau["_ecran"] = "tableau";
    await stabiliser(m.panneau);
    await m.ouvrir();
    expect(m.ouverts()).toEqual([]);
  });

  it("réduire un bloc montré par un lien retient ce choix", async () => {
    const m = await monter({ ouvrir: "recurrences" });
    await m.basculer("recurrences");
    expect(m.ouverts()).toEqual([]);
    expect(localStorage.getItem(CLE_PANNEAUX)).toBe('{"v":1,"choix":{"param:recurrences":false}}');
  });
});

describe("erreurs (CA16)", () => {
  it("un refus arrivé après la réduction rouvre le bloc, sans changer le choix", async () => {
    const m = await monter({ narrow: false });
    (m.racine.querySelector("section.options .interrupteur") as HTMLButtonElement).click();
    await stabiliser(m.panneau);
    await m.basculer("options");
    expect(m.ouvert("options")).toBe(false);
    m.connexion.rejeter({ code: "invalid_format", message: "Refus du serveur." });
    await stabiliser(m.panneau);
    expect(m.ouvert("options")).toBe(true);
    expect(texte(m.racine.querySelector("section.options .erreur-champ"))).toBe("Refus du serveur.");
    expect(localStorage.getItem(CLE_PANNEAUX)).toContain('"param:options":false');
  });

  it("un succès laisse le bloc réduit", async () => {
    const m = await monter({ narrow: false });
    (m.racine.querySelector("section.options .interrupteur") as HTMLButtonElement).click();
    await stabiliser(m.panneau);
    await m.basculer("options");
    m.connexion.resoudre({});
    await stabiliser(m.panneau);
    expect(m.ouvert("options")).toBe(false);
  });

  it("déclarer un écran : le refus rouvre « Écrans partagés », pas « Options »", async () => {
    const m = await monter();
    const parametres = m.racine.querySelector("kf-parametres") as HTMLElement & {
      _appelDe: (bloc: string) => (nom: string) => Promise<unknown>;
      appel: () => Promise<unknown>;
      lireComptes: () => Promise<null>;
      _relireComptes: () => Promise<unknown>;
      tester: () => Promise<unknown>;
      _testerNotification: (id: string) => Promise<unknown>;
    };
    parametres.appel = () => Promise.reject(new Error("refus"));
    await expect(parametres._appelDe("options")("ecrans/modifier")).rejects.toThrow("refus");
    await stabiliser(m.panneau);
    expect(m.ouverts()).toEqual(["ecrans"]);
    // Comptes illisibles au moment de confirmer : le même bloc.
    await m.basculer("ecrans");
    parametres.lireComptes = () => Promise.resolve(null);
    await parametres._relireComptes();
    await stabiliser(m.panneau);
    expect(m.ouverts()).toEqual(["ecrans"]);
    // Test d'une notification : échec dans la réponse, ou refus.
    parametres.tester = () => Promise.resolve({ envoyees: [], erreurs: [{ service: "notify.x", message: "panne" }] });
    await parametres._testerNotification("parent_a");
    await stabiliser(m.panneau);
    expect(m.ouvert("notifications")).toBe(true);
    await m.basculer("notifications");
    parametres.tester = () => Promise.reject(new Error("refus"));
    await expect(parametres._testerNotification("parent_a")).rejects.toThrow("refus");
    await stabiliser(m.panneau);
    expect(m.ouvert("notifications")).toBe(true);
  });

  it("lecture des comptes en échec : signalée dans le résumé, bloc toujours réduit", async () => {
    const m = await monter({ sansComptes: true });
    expect(m.resume("ecrans")).toBe("");
    for (const i of [...m.connexion.enAttente.keys()].reverse()) {
      if (m.connexion.enAttente[i]?.message.type === "kanban_familial/utilisateurs") {
        m.connexion.rejeter({ code: "unknown_error", message: "panne" }, i);
      }
    }
    await stabiliser(m.panneau);
    expect(m.resume("ecrans")).toBe("Erreur à voir");
    expect(m.ouvert("ecrans")).toBe(false);
  });
});

describe("saisies et boutons d'en-tête (CA7, CA9)", () => {
  const ajouter = (m: Awaited<ReturnType<typeof monter>>, bloc: string) =>
    m.replier(bloc).closest(".tete-param")?.querySelector(".bouton.petit") as HTMLButtonElement;
  const prenom = (m: Awaited<ReturnType<typeof monter>>) =>
    m.racine.querySelector("#kf-membre-prenom") as HTMLInputElement | null;

  it("réduire puis ouvrir garde le formulaire en cours", async () => {
    const m = await monter({ ouvrir: `membre:${ENFANT_1}` });
    prenom(m)!.value = "Enfant X";
    prenom(m)!.dispatchEvent(new Event("input", { bubbles: true }));
    await m.basculer("membres");
    expect(prenom(m)!.closest("[hidden]")).not.toBeNull();
    await m.basculer("membres");
    expect(prenom(m)!.value).toBe("Enfant X");
  });

  it.each([
    ["membres", "#kf-membre-prenom"],
    ["groupes", "#kf-groupe-nom"],
    ["projets", "#kf-projet-nom"],
  ])("« + » de %s, bloc réduit : le bloc s'ouvre sur le formulaire, sans retenir le choix", async (bloc, champ) => {
    const m = await monter();
    expect(ajouter(m, bloc).closest("h2")).toBeNull();
    ajouter(m, bloc).click();
    await stabiliser(m.panneau);
    expect(m.ouverts()).toEqual([bloc]);
    expect(m.racine.querySelector(champ)?.closest("[hidden]")).toBeNull();
    expect(localStorage.getItem(CLE_PANNEAUX)).toBeNull();
  });

  it("« + Ajouter » sur un bloc réduit qui cache une saisie : elle est montrée, pas effacée", async () => {
    const m = await monter({ ouvrir: `membre:${ENFANT_1}` });
    prenom(m)!.value = "Enfant X";
    prenom(m)!.dispatchEvent(new Event("input", { bubbles: true }));
    await m.basculer("membres");
    ajouter(m, "membres").click();
    await stabiliser(m.panneau);
    expect(m.ouvert("membres")).toBe(true);
    expect(prenom(m)!.value).toBe("Enfant X");
  });
});
