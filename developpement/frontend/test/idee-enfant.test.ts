// CA25, CA13 (P3-b) : « J'ai une idée » par pictos, et « Une autre envie ».
import { afterEach, describe, expect, it, vi } from "vitest";
import { motIdee, TUILES_IDEES } from "../src/donnees/idees.ts";
import { definirLangue } from "../src/i18n/langue.ts";
import { IDEES_ENVIES } from "../src/donnees/envies.ts";
import { estPictoValide } from "../src/etat/picto.ts";
import { DELAI_INACTIVITE_MS } from "../src/etat/ecran-partage.ts";
import { ENFANT_1, MOI_ENFANT, projets, ticket } from "./outils/donnees.ts";
import { monterEnfants } from "./outils/enfants.ts";
import { compte } from "./outils/etoiles.ts";
import { saisir } from "./outils/fiche.ts";
import { bouton, nettoyer, stabiliser, stabiliserFaux, texte, tous } from "./outils/monter.ts";

afterEach(() => {
  nettoyer();
  vi.useRealTimers();
});

function ouvrirIdee(racine: ParentNode): void {
  (racine.querySelector("kf-entete .creer") as HTMLButtonElement).click();
}

function tuile(racine: ParentNode, picto: string): HTMLButtonElement {
  return racine.querySelector(`.tuile-idee[data-picto="${picto}"]`) as HTMLButtonElement;
}

describe("« J'ai une idée » (CA25)", () => {
  it("pictos valides pour le serveur ; huit tuiles et huit idées d'envies (P3-h)", () => {
    expect(TUILES_IDEES).toHaveLength(8);
    expect(IDEES_ENVIES).toHaveLength(8);
    for (const p of [...TUILES_IDEES.map((t) => t.picto), ...IDEES_ENVIES.map((e) => e.picto)]) {
      expect(estPictoValide(p), p).toBe(true);
    }
  });

  it("trois étapes ; le mot du picto sert de titre ; projet deviné ; au nom de l'enfant", async () => {
    const { panneau, racine, connexion } = await monterEnfants({ enfant: ENFANT_1 });
    const creer = racine.querySelector("kf-entete .creer") as HTMLButtonElement;
    expect(texte(creer)).toContain("J'ai une idée");
    expect(creer.classList.contains("idee-enfant")).toBe(true);
    ouvrirIdee(racine);
    await stabiliser(panneau);
    const etape = () => racine.querySelector(".etapes-idee")?.getAttribute("aria-label");
    expect(etape()).toBe("Étape 1 sur 3 : pour quoi");
    expect(tous(racine, ".tuile-idee").map(texte)).toEqual(TUILES_IDEES.map((t) => `${t.picto} ${motIdee(t)}`));
    tuile(racine, "🌳").click();
    await stabiliser(panneau);
    expect(etape()).toBe("Étape 2 sur 3 : la raconter");
    expect(texte(racine.querySelector(".apercu-idee"))).toContain("Sortir");
    expect(texte(racine.querySelector(".raconter-idee"))).toContain("Pas obligé : le picto suffit, un parent complète.");
    bouton(racine, "J'envoie")?.click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/ticket/creer",
      titre: "Sortir",
      picto: "🌳",
      projet: "quotidien",
      statut: "idee",
      assignes: [ENFANT_1],
      au_nom_de: ENFANT_1,
    });
    connexion.resoudre({ ticket: ticket({ statut: "idee", titre: "Sortir", assignes: [ENFANT_1] }) });
    await stabiliser(panneau);
    expect(etape()).toBe("Étape 3 sur 3 : c'est parti");
    expect(texte(racine.querySelector(".idee-partie"))).toContain("Ton idée est partie !");
    expect(texte(racine.querySelector(".idee-partie"))).toContain("Papa ou maman va la regarder.");
    bouton(racine, "Une autre idée")?.click();
    await stabiliser(panneau);
    expect(etape()).toBe("Étape 1 sur 3 : pour quoi");
    bouton(racine, "Fermer")?.click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-idee-enfant")).toBeNull();
    expect(racine.querySelector("kf-vue-enfants")).not.toBeNull();
  });

  it("titre écrit par un grand ; « La maison » va dans Maison ; repli si le projet est archivé", async () => {
    const { panneau, racine, connexion } = await monterEnfants({ enfant: ENFANT_1 });
    ouvrirIdee(racine);
    await stabiliser(panneau);
    tuile(racine, "🏠").click();
    await stabiliser(panneau);
    saisir(racine.querySelector("input[name=titre-idee]"), "  Repeindre la cabane  ");
    await stabiliser(panneau);
    bouton(racine, "J'envoie")?.click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toMatchObject({ titre: "Repeindre la cabane", picto: "🏠", projet: "maison" });
    nettoyer();
    // Quotidien archivé : le projet par défaut (le premier actif).
    const sansQuotidien = projets().map((p) => (p.id === "quotidien" ? { ...p, archive: true } : p));
    const monte = await monterEnfants({ enfant: ENFANT_1 });
    monte.connexion.emettreChangements(
      sansQuotidien.filter((p) => p.archive).map((p) => ({ collection: "projet" as const, action: "modifie" as const, id: p.id, objet: p })),
    );
    await stabiliser(monte.panneau);
    ouvrirIdee(monte.racine);
    await stabiliser(monte.panneau);
    tuile(monte.racine, "🎲").click();
    await stabiliser(monte.panneau);
    bouton(monte.racine, "J'envoie")?.click();
    await stabiliser(monte.panneau);
    expect(monte.connexion.commandes().at(-1)).toMatchObject({ titre: "Jouer", projet: "maison" });
  });

  it("enfant lié : sans au_nom_de", async () => {
    const { panneau, racine, connexion } = await monterEnfants({ moi: MOI_ENFANT });
    ouvrirIdee(racine);
    await stabiliser(panneau);
    tuile(racine, "🍰").click();
    await stabiliser(panneau);
    bouton(racine, "J'envoie")?.click();
    await stabiliser(panneau);
    const envoye = connexion.commandes().at(-1) as Record<string, unknown>;
    expect(envoye.type).toBe("kanban_familial/ticket/creer");
    expect("au_nom_de" in envoye).toBe(false);
  });

  it("boîte à idées fermée : pas de « J'ai une idée » (repli Q1)", async () => {
    const { racine } = await monterEnfants({ enfant: ENFANT_1, reglages: { boite_a_idees: false } });
    expect(racine.querySelector("kf-entete .creer")).toBeNull();
    expect(racine.querySelector(".bouton-envie")).toBeNull();
  });

  it("retour au sélecteur pendant le formulaire : il se ferme sans rien envoyer (CL11)", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    const { panneau, racine, connexion } = await monterEnfants({ enfant: ENFANT_1, fauxTemps: true });
    ouvrirIdee(racine);
    await stabiliserFaux(panneau);
    tuile(racine, "🎬").click();
    await stabiliserFaux(panneau);
    vi.advanceTimersByTime(DELAI_INACTIVITE_MS);
    await stabiliserFaux(panneau);
    expect(racine.querySelector("kf-idee-enfant")).toBeNull();
    expect(racine.querySelector(".qui-es-tu.habille")).not.toBeNull();
    // Le même enfant revient : le tableau, pas le formulaire.
    (racine.querySelector(`kf-qui-es-tu [data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliserFaux(panneau);
    expect(racine.querySelector("kf-idee-enfant")).toBeNull();
    expect(connexion.commandes()).toHaveLength(0);
  });
});

describe("« Une autre envie » (CA25, CA24)", () => {
  async function autreEnvie(disponible: number) {
    const monte = await monterEnfants({ enfant: ENFANT_1, etoiles: { [ENFANT_1]: compte(ENFANT_1, { disponible }) } });
    (monte.racine.querySelector(".bouton-envie") as HTMLButtonElement).click();
    await stabiliser(monte.panneau);
    bouton(monte.racine, "Une autre envie")?.click();
    await stabiliser(monte.panneau);
    return monte;
  }

  it("envoi par envie/proposer, prix montré, « Demandée » à la fin", async () => {
    const { panneau, racine, connexion } = await autreEnvie(9);
    expect(texte(racine.querySelector(".idee-enfant h1"))).toBe("Une autre envie");
    expect(texte(racine.querySelector(".tete-idee .prix-envie"))).toBe("Elle coûte 5 étoiles");
    tuile(racine, "🐾").click();
    await stabiliser(panneau);
    bouton(racine, "J'envoie")?.click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/envie/proposer",
      titre: "Un animal",
      picto: "🐾",
      projet: "quotidien",
      au_nom_de: ENFANT_1,
    });
    connexion.resoudre({ ticket: ticket({ statut: "idee" }), etoiles: compte(ENFANT_1, { disponible: 4, reserve: 5 }) });
    await stabiliser(panneau);
    expect(texte(racine.querySelector(".idee-partie"))).toContain("Ton envie est partie !");
    expect(texte(racine.querySelector(".idee-partie"))).toContain("Demandée : papa ou maman va dire oui");
  });

  it("pas assez d'étoiles : la rangée du manque remplace « J'envoie »", async () => {
    const { panneau, racine } = await autreEnvie(3);
    tuile(racine, "🐾").click();
    await stabiliser(panneau);
    expect(bouton(racine, "J'envoie")).toBeUndefined();
    const manque = racine.querySelector(".raconter-idee .manque-envie") as HTMLElement;
    expect(manque.getAttribute("role")).toBe("img");
    expect(manque.getAttribute("aria-label")).toBe("Il manque 2 étoiles");
    expect(manque.querySelectorAll(".etoile-svg.manquante")).toHaveLength(2);
  });

  it("refus etoiles_insuffisantes du serveur : le manque en étoiles", async () => {
    const { panneau, racine, connexion } = await autreEnvie(9);
    tuile(racine, "🐾").click();
    await stabiliser(panneau);
    bouton(racine, "J'envoie")?.click();
    await stabiliser(panneau);
    connexion.rejeter({ code: "etoiles_insuffisantes", message: "Il manque 4 étoiles.", manque: 4 });
    await stabiliser(panneau);
    expect(racine.querySelector(".raconter-idee .manque-envie")?.getAttribute("aria-label")).toBe("Il manque 4 étoiles");
    expect(racine.querySelector(".idee-partie")).toBeNull();
  });

  it("P3-f : le message d'erreur se retraduit si la langue change", async () => {
    const { panneau, racine, connexion } = await monterEnfants({ enfant: ENFANT_1 });
    ouvrirIdee(racine);
    await stabiliser(panneau);
    tuile(racine, "🌳").click();
    await stabiliser(panneau);
    bouton(racine, "J'envoie")?.click();
    await stabiliser(panneau);
    connexion.rejeter({ code: 3, message: "Connection lost" });
    await stabiliser(panneau);
    const alerte = () => texte(racine.querySelector("kf-idee-enfant [role=alert]"));
    expect(alerte()).toBe("L'action n'a pas été enregistrée.");
    definirLangue("en");
    await stabiliser(panneau);
    expect(alerte()).toBe("The action was not saved.");
  });
});
