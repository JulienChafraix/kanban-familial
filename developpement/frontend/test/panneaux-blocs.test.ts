// P3-m : blocs de « Mes tâches » et de l'écran « Envies » (CA1 à CA9, CA18, CA19, CA21).
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Moi, Ticket } from "../src/api/types.ts";
import { CLE_PANNEAUX } from "../src/etat/panneaux.ts";
import { stylesPanneaux } from "../src/theme-panneaux.ts";
import { ENFANT_1, ENFANT_2, enviesProposees, instantane, membres, MOI_PARENT, PARENT_B, ticket } from "./outils/donnees.ts";
import { monterPanneau, nettoyer, stabiliser, texte } from "./outils/monter.ts";

afterEach(() => {
  vi.restoreAllMocks();
  nettoyer();
});

const DEPUIS = "2026-12-19T10:00:00+00:00";
const idee = (champs: Partial<Ticket> = {}) =>
  ticket({ id: "idee", titre: "Cabane", statut: "idee", cree_par: ENFANT_1, ...champs });
const coup = () =>
  ticket({
    id: "table",
    titre: "Mettre la table",
    statut: "fait",
    assignes: [ENFANT_2],
    fait_le: new Date().toISOString(),
    verification: { etat: "a_verifier", id: "v1", enfants: [ENFANT_2], depuis: DEPUIS },
  });
const aPrendre = () => ticket({ id: "libre", titre: "Arroser", groupe: "parents" });

async function monter(options: { narrow?: boolean; moi?: Moi; tickets?: Ticket[]; langue?: string } = {}) {
  const monte = await monterPanneau({
    narrow: options.narrow ?? true,
    langue: options.langue,
    instantane: instantane({
      moi: options.moi,
      membres: membres().map((m) => (m.role === "enfant" ? { ...m, coups_de_main_a_verifier: true } : m)),
      tickets: options.tickets ?? [idee(), idee({ id: "idee2", titre: "Piscine" }), coup(), aPrendre()],
      enviesProposees: enviesProposees(),
    }),
  });
  const replier = (id: string) => monte.racine.querySelector(`[data-replier="${id}"]`) as HTMLButtonElement;
  const ouvert = (id: string) => replier(id).getAttribute("aria-expanded") === "true";
  const basculer = async (id: string) => {
    replier(id).click();
    await stabiliser(monte.panneau);
  };
  const contenu = (id: string) => monte.racine.getElementById(replier(id).getAttribute("aria-controls") ?? "");
  return { ...monte, replier, ouvert, basculer, contenu };
}

const memoire = () => (JSON.parse(localStorage.getItem(CLE_PANNEAUX) ?? '{"choix":{}}') as { choix: unknown }).choix;

describe("« Mes tâches » : départ et mémoire", () => {
  it("téléphone : « À vérifier » et « À valider » réduits ; « À prendre » ouvert (CA1)", async () => {
    const m = await monter();
    expect(["a-verifier", "a-valider", "prendre:parents"].map(m.ouvert)).toEqual([false, false, true]);
    expect(m.contenu("a-valider")?.hidden).toBe(true);
    expect(m.contenu("prendre:parents")?.hidden).toBe(false);
    // Les cartes restent sous les onglets de colonnes : aucun repli de colonne.
    expect(m.racine.querySelector('[data-replier^="colonne:"]')).toBeNull();
  });

  it("bureau : tous ouverts (CA1)", async () => {
    const m = await monter({ narrow: false });
    expect(["a-verifier", "a-valider", "prendre:parents"].map(m.ouvert)).toEqual([true, true, true]);
  });

  it("le choix survit au rechargement et l'emporte dans les deux formats ; sinon, le départ du format (CA2)", async () => {
    const m = await monter();
    await m.basculer("a-valider");
    expect(m.ouvert("a-valider")).toBe(true);
    await m.basculer("prendre:parents");
    expect(memoire()).toEqual({ "a-valider": true, "prendre:parents": false });
    document.body.replaceChildren();
    const recharge = await monter();
    expect(["a-verifier", "a-valider", "prendre:parents"].map(recharge.ouvert)).toEqual([false, true, false]);
    // Même écran, plus large : « À vérifier », sans choix, prend le départ du bureau.
    recharge.panneau.narrow = false;
    await stabiliser(recharge.panneau);
    expect(["a-verifier", "a-valider", "prendre:parents"].map(recharge.ouvert)).toEqual([true, true, false]);
  });

  it("un autre compte du même navigateur retrouve les mêmes choix (CA3)", async () => {
    const m = await monter();
    await m.basculer("a-valider");
    document.body.replaceChildren();
    const autre = await monter({ moi: { ...MOI_PARENT, membre_id: PARENT_B } });
    expect(autre.ouvert("a-valider")).toBe(true);
  });

  it("stockage refusé : le choix vaut pour la page, sans erreur (CA4)", async () => {
    const m = await monter();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("refusé");
    });
    await m.basculer("a-valider");
    expect(m.ouvert("a-valider")).toBe(true);
    expect(memoire()).toEqual({});
  });

  it("rien que des identifiants dans la mémoire (CA5)", async () => {
    const m = await monter();
    for (const id of ["a-verifier", "a-valider", "prendre:parents"]) await m.basculer(id);
    const brut = localStorage.getItem(CLE_PANNEAUX) ?? "";
    for (const { prenom } of membres()) expect(brut).not.toContain(prenom);
    expect(brut).not.toContain("Cabane");
  });
});

describe("en-tête d'un bloc", () => {
  it("titre, nombre et résumé, sans doublon ; le résumé part à l'ouverture (CA6)", async () => {
    const m = await monter();
    expect(texte(m.replier("a-valider"))).toBe("À valider 2 Enfant 1");
    expect(texte(m.replier("a-verifier"))).toBe("À vérifier 1 Enfant 2");
    expect(texte(m.replier("prendre:parents"))).toBe("À prendre par le groupe Parents 1");
    await m.basculer("a-valider");
    expect(texte(m.replier("a-valider"))).toBe("À valider 2");
  });

  it("sans idée : « Rien à valider »", async () => {
    const m = await monter({ tickets: [] });
    expect(texte(m.replier("a-valider").querySelector(".resume-panneau"))).toContain("Rien à valider");
  });

  it("« Envies » reste à côté du bouton de repli, et marche bloc réduit (CA7)", async () => {
    const m = await monter();
    const envies = m.racine.querySelector("kf-a-valider .bouton-envies-parents") as HTMLButtonElement;
    expect(envies.closest("h2")).toBeNull();
    envies.click();
    await stabiliser(m.panneau);
    expect(m.racine.querySelector("kf-envies-parents")).not.toBeNull();
    expect(memoire()).toEqual({});
  });

  it("une arrivée met le nombre à jour sans rouvrir le bloc (CA8)", async () => {
    const m = await monter();
    m.connexion.emettreChangements([
      { collection: "ticket", action: "cree", id: "idee3", objet: idee({ id: "idee3", cree_par: ENFANT_2 }) },
    ]);
    await stabiliser(m.panneau);
    expect(m.ouvert("a-valider")).toBe(false);
    expect(texte(m.replier("a-valider"))).toBe("À valider 3 Enfant 1, Enfant 2");
  });

  it("le mot « Pas encore » en cours reste dans le bloc réduit (CA9)", async () => {
    const m = await monter({ narrow: false });
    (m.racine.querySelector("kf-a-verifier .pas-encore") as HTMLButtonElement).click();
    await stabiliser(m.panneau);
    const mot = m.racine.querySelector("kf-a-verifier .mot-verifier") as HTMLInputElement;
    mot.value = "Les verres aussi";
    mot.dispatchEvent(new Event("input", { bubbles: true }));
    await m.basculer("a-verifier");
    expect(m.contenu("a-verifier")?.hidden).toBe(true);
    await m.basculer("a-verifier");
    expect((m.racine.querySelector("kf-a-verifier .mot-verifier") as HTMLInputElement).value).toBe("Les verres aussi");
  });

  it("bouton seul dans le titre, contenu désigné, focus gardé (CA18)", async () => {
    const m = await monter();
    const b = m.replier("a-valider");
    expect([...(b.parentElement as HTMLElement).children]).toEqual([b]);
    expect(b.parentElement?.tagName).toBe("H2");
    expect(m.contenu("a-valider")).not.toBeNull();
    const section = b.closest("section") as HTMLElement;
    expect(texte(m.racine.getElementById(section.getAttribute("aria-labelledby") ?? ""))).toBe("À valider");
    b.focus();
    await m.basculer("a-valider");
    expect(m.racine.activeElement).toBe(m.replier("a-valider"));
    expect(m.replier("a-valider")).toBe(b);
  });

  it("rien n'est envoyé au serveur (CA21)", async () => {
    const m = await monter();
    const avant = m.connexion.envoyes.length;
    for (const id of ["a-verifier", "a-valider", "prendre:parents", "a-valider"]) await m.basculer(id);
    expect(m.connexion.envoyes).toHaveLength(avant);
  });

  it("en anglais (CA20)", async () => {
    const m = await monter({ langue: "en" });
    expect(texte(m.replier("a-valider"))).toContain("Enfant 1");
    expect(texte(m.replier("a-valider"))).not.toContain("À valider");
  });
});

describe("écran « Envies »", () => {
  it("les deux blocs se réduisent ; « Gérer » reste actif (CA6, CA7)", async () => {
    const m = await monter({
      tickets: [
        idee({ id: "envie", titre: "Cinéma", envie: { membre: ENFANT_2, prix: 5, etat: "reservee" } as Ticket["envie"] }),
      ],
    });
    (m.racine.querySelector(".bouton-envies-parents") as HTMLButtonElement).click();
    await stabiliser(m.panneau);
    expect(["envies:a-repondre", "envies:proposees"].map(m.ouvert)).toEqual([true, true]);
    await m.basculer("envies:a-repondre");
    await m.basculer("envies:proposees");
    expect(texte(m.replier("envies:a-repondre"))).toBe("À répondre 1 Enfant 2");
    expect(m.contenu("envies:proposees")?.hidden).toBe(true);
    const gerer = m.racine.querySelector(".gerer-envies") as HTMLButtonElement;
    expect(gerer.closest("h2")).toBeNull();
    expect(gerer.matches(".tete-repliable .lien")).toBe(true);
    gerer.click();
    await stabiliser(m.panneau);
    expect(m.racine.querySelector("kf-parametres")).not.toBeNull();
  });
});

describe("styles (CA19)", () => {
  const css = stylesPanneaux.cssText;
  it("48 px par ligne au téléphone, 58 px dans les Paramètres, 44 px pour « Tout réduire »", () => {
    expect(css).toMatch(/\.etroit \.replier \{\s*min-height: 48px;/);
    expect(css).toMatch(/\.etroit \.tete-param \.replier \{\s*min-height: 58px;/);
    expect(css).toMatch(/\.tout-replier \{[^}]*min-height: 44px;/);
  });

  it("« Gérer », à côté de la ligne de repli : 44 px au téléphone", () => {
    expect(css).toMatch(/\.etroit \.tete-repliable \.lien \{\s*min-width: 44px;\s*min-height: 44px;/);
  });

  it("le chevron ne s'anime que si la personne accepte les animations", () => {
    const [avant, apres] = css.split("@media (prefers-reduced-motion: no-preference)");
    expect(avant).not.toMatch(/transition|animation/);
    expect(apres).toContain("transition: transform");
  });
});
