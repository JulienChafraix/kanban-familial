// CA24 : formulaire simplifié d'idée (enfant, tablette avec un enfant choisi).
import { afterEach, describe, expect, it, vi } from "vitest";
import { vueGlobale } from "../src/etat/vues.ts";
import { DUREE_SUCCES_MS } from "../src/composants/kf-fiche.ts";
import { DELAI_INACTIVITE_MS } from "../src/etat/ecran-partage.ts";
import { ENFANT_1, instantane, MOI_ECRAN, MOI_ENFANT, MOI_LECTEUR, ticket } from "./outils/donnees.ts";
import { enregistrer, fiche, radio, saisir, tableauGlobal } from "./outils/fiche.ts";
import { monterPanneau, nettoyer, stabiliser, stabiliserFaux, texte, tous } from "./outils/monter.ts";

afterEach(() => {
  nettoyer();
  vi.useRealTimers();
});

describe("formulaire simplifié d'idée", () => {
  it("enfant lié : « + » d'Idées seulement, titre, projet et picto ; statut idee sans nature", async () => {
    const { panneau, racine, connexion } = await tableauGlobal(instantane({ moi: MOI_ENFANT }));
    expect(tous<HTMLButtonElement>(racine, "kf-colonne [data-creer]").map((b) => b.dataset.creer)).toEqual(["idee"]);
    expect(texte(racine.querySelector("kf-entete button.creer"))).toContain("J'ai une idée");
    (racine.querySelector("kf-colonne [data-creer=idee]") as HTMLButtonElement).click();
    await stabiliser(panneau);
    const f = fiche(racine);
    expect(texte(f.querySelector("h2"))).toContain("J'ai une idée");
    // Ni nature, ni assignés, ni description.
    expect(f.querySelector("[aria-labelledby=kf-fiche-lbl-nature]")).toBeNull();
    expect(f.querySelector("[aria-labelledby=kf-fiche-lbl-qui]")).toBeNull();
    expect(f.querySelector("#kf-fiche-description")).toBeNull();
    saisir(f.querySelector("input[name=titre]"), "Pique-nique");
    (f.querySelector('.picto-choix[aria-label="Cadeau"]') as HTMLButtonElement).click();
    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([
      { type: "kanban_familial/ticket/creer", titre: "Pique-nique", projet: "quotidien", statut: "idee", picto: "🎁" },
    ]);
  });

  it("tablette avec un enfant choisi : au_nom_de ; message de succès puis fermeture", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { panneau, racine, connexion } = await tableauGlobal(instantane({ moi: MOI_ECRAN }));
    panneau["_choisirEnfant"](ENFANT_1);
    panneau["_vue"] = vueGlobale();
    await stabiliser(panneau);
    (racine.querySelector("kf-entete button.creer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    const f = fiche(racine);
    saisir(f.querySelector("input[name=titre]"), "Cabane");
    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([
      { type: "kanban_familial/ticket/creer", titre: "Cabane", projet: "quotidien", statut: "idee", au_nom_de: ENFANT_1 },
    ]);
    connexion.resoudre({ ticket: ticket({ statut: "idee", titre: "Cabane", cree_par: ENFANT_1 }) });
    await stabiliser(panneau);
    expect(texte(f.querySelector(".succes-idee"))).toBe("Ton idée est partie ! Un parent va la regarder.");
    vi.advanceTimersByTime(DUREE_SUCCES_MS);
    await stabiliser(panneau);
    expect(racine.querySelector("kf-fiche")).toBeNull();
  });

  it("idée fermée pendant l'envoi : ni minuterie de succès, ni fermeture de la fiche suivante (relecture tour 2, constat 2)", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { panneau, racine, connexion } = await tableauGlobal(instantane({ moi: MOI_ENFANT }));
    (racine.querySelector("kf-colonne [data-creer=idee]") as HTMLButtonElement).click();
    await stabiliser(panneau);
    const a = fiche(racine);
    saisir(a.querySelector("input[name=titre]"), "Cabane");
    enregistrer(racine);
    await stabiliser(panneau);
    (a.querySelector("button.fermer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-fiche")).toBeNull();
    (racine.querySelector("kf-colonne [data-creer=idee]") as HTMLButtonElement).click();
    await stabiliser(panneau);
    const b = fiche(racine);
    const minuteries = vi.getTimerCount();
    connexion.resoudre({ ticket: ticket({ statut: "idee", titre: "Cabane", cree_par: ENFANT_1 }) });
    await stabiliser(panneau);
    expect(vi.getTimerCount()).toBe(minuteries);
    expect(a.querySelector(".succes-idee")).toBeNull();
    vi.advanceTimersByTime(DUREE_SUCCES_MS);
    await stabiliser(panneau);
    expect(racine.querySelector("kf-fiche")).toBe(b);
  });

  it("option activée : « Je m'en occupe » envoie a_faire et assignes: [moi]", async () => {
    const { panneau, racine, connexion } = await tableauGlobal(
      instantane({ moi: MOI_ENFANT, reglages: { enfants_creent_directement: true } }),
    );
    expect(tous<HTMLButtonElement>(racine, "kf-colonne [data-creer]").map((b) => b.dataset.creer)).toEqual(["idee", "a_faire"]);
    (racine.querySelector("kf-colonne [data-creer=a_faire]") as HTMLButtonElement).click();
    await stabiliser(panneau);
    const f = fiche(racine);
    expect(texte(f.querySelector("h2"))).toContain("Nouveau ticket");
    expect(radio(f, "kf-fiche-lbl-choix", "moi").getAttribute("aria-checked")).toBe("true");
    saisir(f.querySelector("input[name=titre]"), "Ranger");
    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([
      { type: "kanban_familial/ticket/creer", titre: "Ranger", projet: "quotidien", statut: "a_faire", assignes: [ENFANT_1] },
    ]);
  });

  it("pas de « + » pour un lecteur ni pour un écran sans enfant choisi", async () => {
    for (const moi of [MOI_LECTEUR, MOI_ECRAN]) {
      const { racine } = await tableauGlobal(instantane({ moi }));
      expect(racine.querySelector("[data-creer]")).toBeNull();
      expect(racine.querySelector("kf-entete button.creer")).toBeNull();
      nettoyer();
    }
  });

  it("délai d'inactivité de la tablette : la fiche se ferme sans rien envoyer", async () => {
    vi.useFakeTimers();
    const monte = await monterPanneau({ instantane: instantane({ moi: MOI_ECRAN }), fauxTemps: true });
    monte.panneau["_choisirEnfant"](ENFANT_1);
    monte.panneau._ouvrirCreation("idee");
    await stabiliserFaux(monte.panneau);
    saisir(fiche(monte.racine).querySelector("input[name=titre]"), "Pas envoyée");
    vi.advanceTimersByTime(DELAI_INACTIVITE_MS + 10);
    await stabiliserFaux(monte.panneau);
    expect(monte.racine.querySelector("kf-fiche")).toBeNull();
    expect(monte.connexion.commandes()).toEqual([]);
  });
});
