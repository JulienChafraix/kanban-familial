// Relecture P3-c, tour 1 : blocs « À prendre » de la vue par personne
// (projets et colonnes de la carte), disposition des écrans pleins à la
// rotation de la tablette. Tour 2 : la carte respecte ses projets et ses
// colonnes partout (tableau après « Afficher », mention de « Mes tâches »,
// sélecteur, « Qui es-tu ? »), sans « À valider » ; le panneau ne change pas.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Ticket } from "../src/api/types.ts";
import { vueGroupe } from "../src/etat/vues.ts";
import { ENFANT_1, instantane, MOI_ECRAN, MOI_ENFANT, MOI_PARENT, PARENT_A, ticket } from "./outils/donnees.ts";
import { bouton, monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";
import { monterCarte } from "./outils/monter-carte.ts";

afterEach(() => {
  nettoyer();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Tickets non assignés du groupe Enfants, dans deux projets et trois colonnes. */
function aPrendre(): Ticket[] {
  return [
    ticket({ id: "m-a", statut: "a_faire", groupe: "enfants", assignes: [], projet: "maison" }),
    ticket({ id: "m-c", statut: "en_cours", groupe: "enfants", assignes: [], projet: "maison" }),
    ticket({ id: "q-a", statut: "a_faire", groupe: "enfants", assignes: [], projet: "quotidien" }),
    ticket({ id: "q-c", statut: "en_cours", groupe: "enfants", assignes: [], projet: "quotidien" }),
    ticket({ id: "q-p", statut: "en_attente", groupe: "enfants", assignes: [], projet: "quotidien", attente: { motif: "Pièce", relance_le: null } }),
  ];
}

const blocs = (racine: ShadowRoot) => tous(racine, "kf-a-prendre [data-carte]").map((c) => c.dataset.ticket).sort();
/** Tickets du tableau (large) ou de la liste de l'onglet courant (étroit). */
const tableau = (racine: ShadowRoot, etroit = false) =>
  tous(racine, etroit ? ".liste-mobile [data-carte]" : "kf-tableau [data-carte]").map((c) => c.dataset.ticket).sort();

const CONFIG = {
  vue: "personne",
  groupe: "enfants",
  projets: ["quotidien"],
  colonnes: ["en_cours", "en_attente", "fait"],
  mode_enfants: "non",
};

describe("« À prendre » de la vue par personne : projets et colonnes de la carte", () => {
  it("large : seuls les tickets des projets et des colonnes de la carte", async () => {
    const { racine } = await monterCarte({ moi: MOI_PARENT, tickets: aPrendre(), config: CONFIG });
    expect(racine.querySelector("kf-vue-personne")).not.toBeNull();
    expect(blocs(racine)).toEqual(["q-c", "q-p"]);
  });

  it.each([false, true])(
    "une autre vue choisie à la main (étroit : %s) : le tableau et les blocs gardent les projets de la carte",
    async (etroit) => {
      // Tour 2 : le tableau perdait les projets de la carte après « Afficher ».
      const assignes = [
        ticket({ id: "m-e", statut: "en_cours", assignes: [ENFANT_1], projet: "maison" }),
        ticket({ id: "q-e", statut: "en_cours", assignes: [ENFANT_1], projet: "quotidien" }),
      ];
      const { carte, racine } = await monterCarte({ moi: MOI_PARENT, tickets: [...aPrendre(), ...assignes], config: CONFIG, etroit });
      const hote = racine.querySelector(etroit ? "kf-mobile" : "kf-vue-personne") as Element;
      bouton(hote, "Enfants")?.click();
      await stabiliser(carte);
      expect(carte["_vue"]?.groupe).toBe("enfants");
      expect(carte["_vue"]?.projets).toEqual(["quotidien"]);
      // Le téléphone liste aussi, dans l'onglet En cours, le ticket du groupe à prendre.
      const attendu = etroit ? ["q-c", "q-e"] : ["q-e"];
      expect(tableau(racine, etroit)).toEqual(attendu);
      expect(blocs(racine)).toEqual(["q-c", "q-p"]);
      // Un membre choisi à la main : de même.
      bouton(racine.querySelector(etroit ? "kf-mobile" : "kf-vue-personne") as Element, "Enfant 1")?.click();
      await stabiliser(carte);
      expect(carte["_vue"]?.projets).toEqual(["quotidien"]);
      expect(tableau(racine, etroit)).toEqual(attendu);
    },
  );

  it("étroit : seuls les tickets des projets et des colonnes de la carte", async () => {
    const { racine } = await monterCarte({ moi: MOI_PARENT, tickets: aPrendre(), config: CONFIG, etroit: true });
    expect(racine.querySelector("kf-mobile")).not.toBeNull();
    expect(blocs(racine)).toEqual(["q-c", "q-p"]);
  });

  it("sans projets ni colonnes configurés : tous les tickets à prendre", async () => {
    const { racine } = await monterCarte({
      moi: MOI_PARENT,
      tickets: aPrendre(),
      config: { vue: "personne", groupe: "enfants", mode_enfants: "non" },
    });
    expect(blocs(racine)).toEqual(["m-a", "m-c", "q-a", "q-c", "q-p"]);
  });

  it.each([false, true])("panneau (étroit : %s) : inchangé, tous les projets et toutes les colonnes", async (narrow) => {
    const { panneau, racine } = await monterPanneau({ narrow, instantane: instantane({ moi: MOI_PARENT, tickets: aPrendre() }) });
    panneau["_vue"] = vueGroupe("enfants");
    await stabiliser(panneau);
    expect(racine.querySelector(narrow ? "kf-mobile" : "kf-vue-personne")).not.toBeNull();
    expect(blocs(racine)).toEqual(["m-a", "m-c", "q-a", "q-c", "q-p"]);
  });
});

describe("relecture P3-c, tour 2 : la carte respecte ses projets et ses colonnes partout", () => {
  const ideeMaison = () => ticket({ id: "i-m", statut: "idee", projet: "maison", cree_par: ENFANT_1 });
  const DEPART = { vue: "depart", projets: ["quotidien"], colonnes: ["en_cours"], mode_enfants: "non" };

  it.each([false, true])("« Mes tâches » d'un parent sur la carte (étroit : %s) : pas de bloc « À valider »", async (etroit) => {
    const { racine } = await monterCarte({ moi: MOI_PARENT, tickets: [ideeMaison()], config: DEPART, etroit });
    expect(racine.querySelector(etroit ? "kf-mobile" : "kf-vue-personne")).not.toBeNull();
    expect(racine.querySelector(".titre-mes-taches")).not.toBeNull();
    expect(racine.querySelector("kf-a-valider")).toBeNull();
    expect(racine.textContent).not.toContain("À valider");
  });

  it.each([false, true])("panneau (étroit : %s) : « À valider » inchangé dans « Mes tâches » d'un parent", async (narrow) => {
    const { racine } = await monterPanneau({ narrow, instantane: instantane({ moi: MOI_PARENT, tickets: [ideeMaison()] }) });
    expect(racine.querySelector(".titre-mes-taches")).not.toBeNull();
    expect(racine.querySelector("kf-a-valider")).not.toBeNull();
    expect(texte(racine.querySelector("kf-a-valider"))).toContain("Ticket");
  });

  it("vue globale : une puce de projet ramenée à « tous » reprend les projets de la carte", async () => {
    const tickets = [
      ticket({ id: "m-1", statut: "en_cours", projet: "maison" }),
      ticket({ id: "q-1", statut: "en_cours", projet: "quotidien" }),
    ];
    const { carte, racine } = await monterCarte({ moi: MOI_PARENT, tickets, config: { vue: "globale", projets: ["quotidien"], mode_enfants: "non" } });
    expect(tableau(racine)).toEqual(["q-1"]);
    bouton(racine.querySelector("kf-barre-filtres") as Element, "Quotidien")?.click();
    await stabiliser(carte);
    expect(carte["_vue"]?.projets).toEqual(["quotidien"]);
    expect(tableau(racine)).toEqual(["q-1"]);
  });

  it.each([false, true])("vue par projet (étroit : %s) : un onglet de projet choisi reste dans ceux de la carte", async (etroit) => {
    const tickets = [
      ticket({ id: "m-1", statut: "en_cours", projet: "maison" }),
      ticket({ id: "q-1", statut: "en_cours", projet: "quotidien" }),
      ticket({ id: "e-1", statut: "en_cours", projet: "ecole" }),
    ];
    const { carte, racine } = await monterCarte({
      moi: MOI_PARENT,
      tickets,
      config: { vue: "projet", projets: ["quotidien", "maison"], mode_enfants: "non" },
      etroit,
    });
    const onglets = () => tous(racine, ".onglets-projets [role=tab]").map((b) => texte(b).replace(/\s*\d+$/, ""));
    expect(onglets()).toEqual(["Quotidien", "Maison"]);
    expect(tableau(racine, etroit)).toEqual(["q-1"]);
    bouton(racine.querySelector(".onglets-projets") as Element, "Maison")?.click();
    await stabiliser(carte);
    expect(carte["_vue"]?.projets).toEqual(["maison"]);
    expect(tableau(racine, etroit)).toEqual(["m-1"]);
  });

  /** Tickets de Parent A dans deux projets et trois colonnes. */
  const siens = () => [
    ticket({ id: "q-c", statut: "en_cours", assignes: [PARENT_A], projet: "quotidien" }),
    ticket({ id: "q-a", statut: "a_faire", assignes: [PARENT_A], projet: "quotidien" }),
    ticket({ id: "m-c", statut: "en_cours", assignes: [PARENT_A], projet: "maison" }),
    ticket({ id: "q-p", statut: "en_attente", assignes: [PARENT_A], projet: "quotidien", attente: { motif: "Pièce", relance_le: null } }),
  ];

  it.each([false, true])("mention de « Mes tâches » (étroit : %s) : projets et colonnes de la carte", async (etroit) => {
    const { racine } = await monterCarte({
      moi: MOI_PARENT,
      tickets: siens(),
      config: { vue: "depart", projets: ["quotidien"], colonnes: ["a_faire", "en_cours"], mode_enfants: "non" },
      etroit,
    });
    expect(texte(racine.querySelector(".titre-mes-taches .mention"))).toBe("1 en cours · 1 à faire");
  });

  it.each([false, true])("mention de « Mes tâches » dans le panneau (étroit : %s) : inchangée", async (narrow) => {
    const { racine } = await monterPanneau({ narrow, instantane: instantane({ moi: MOI_PARENT, tickets: siens() }) });
    expect(texte(racine.querySelector(".titre-mes-taches .mention"))).toBe("2 en cours · 1 à faire · 1 en attente");
  });

  it.each([false, true])("sélecteur « Afficher » (étroit : %s) : les projets de la carte, nommés", async (etroit) => {
    const { racine } = await monterCarte({
      moi: MOI_PARENT,
      config: { vue: "personne", groupe: "enfants", projets: ["quotidien", "maison"], mode_enfants: "non" },
      etroit,
    });
    expect(texte(racine.querySelector(".filtres .compteur"))).toBe("Projets : Quotidien, Maison");
  });

  it("sélecteur « Afficher » : un seul projet ; sans projets configurés, « Tous les projets »", async () => {
    const un = await monterCarte({ moi: MOI_PARENT, config: { vue: "personne", groupe: "enfants", projets: ["ecole"], mode_enfants: "non" } });
    expect(texte(un.racine.querySelector(".filtres .compteur"))).toBe("Projet : École");
    nettoyer();
    const tous_ = await monterCarte({ moi: MOI_PARENT, config: { vue: "personne", groupe: "enfants", mode_enfants: "non" } });
    expect(texte(tous_.racine.querySelector(".filtres .compteur"))).toBe("Tous les projets");
  });

  it("sélecteur « Afficher » du panneau : « Tous les projets », inchangé", async () => {
    const { panneau, racine } = await monterPanneau({ instantane: instantane({ moi: MOI_PARENT }) });
    panneau["_vue"] = vueGroupe("enfants");
    await stabiliser(panneau);
    expect(texte(racine.querySelector(".filtres .compteur"))).toBe("Tous les projets");
  });

  const tachesEnfant = () => [
    ticket({ id: "q-1", statut: "a_faire", assignes: [ENFANT_1], projet: "quotidien" }),
    ticket({ id: "m-1", statut: "en_cours", assignes: [ENFANT_1], projet: "maison" }),
    ticket({ id: "m-2", statut: "a_faire", assignes: [ENFANT_1], projet: "maison" }),
  ];
  const tachesDe = (racine: ShadowRoot, id: string) => texte(racine.querySelector(`kf-qui-es-tu [data-membre="${id}"] .taches`));

  it("« Qui es-tu ? » de la carte : les tâches des projets de la carte", async () => {
    const { racine } = await monterCarte({ moi: MOI_ECRAN, tickets: tachesEnfant(), config: { projets: ["quotidien"], mode_enfants: "oui" } });
    expect(tachesDe(racine, ENFANT_1)).toBe("1 tâche");
  });

  it("« Qui es-tu ? » du panneau : toutes les tâches, inchangé", async () => {
    const { racine } = await monterPanneau({ instantane: instantane({ moi: MOI_ECRAN, tickets: tachesEnfant() }) });
    expect(tachesDe(racine, ENFANT_1)).toBe("3 tâches");
  });
});

/** Faux matchMedia : une requête de largeur que le test fait basculer. */
function fauxMatchMedia(etroitInitial: boolean) {
  let etroit = etroitInitial;
  const ecouteurs = new Set<() => void>();
  const ajouts = vi.fn();
  const retraits = vi.fn();
  vi.stubGlobal("matchMedia", (requete: string) => ({
    media: requete,
    get matches() {
      return requete.includes("max-width") ? etroit : false;
    },
    addEventListener: (type: string, f: () => void) => {
      ajouts(type);
      ecouteurs.add(f);
    },
    removeEventListener: (type: string, f: () => void) => {
      retraits(type);
      ecouteurs.delete(f);
    },
  }));
  return {
    ajouts,
    retraits,
    ecouteurs,
    tourner(valeur: boolean) {
      etroit = valeur;
      for (const f of [...ecouteurs]) f();
    },
  };
}

const panneauDialogue = (racine: ShadowRoot) => racine.querySelector("dialog.ecran-plein-carte > .panneau");

describe("écrans pleins : la disposition suit la rotation de la tablette", () => {
  it("ouvert en paysage, tourné en portrait puis de nouveau en paysage", async () => {
    const mq = fauxMatchMedia(false);
    const { carte, racine } = await monterCarte({ moi: MOI_ECRAN, enfant: ENFANT_1, config: { mode_enfants: "oui", disposition_enfants: "couloirs" } });
    expect(mq.ecouteurs.size).toBe(0);
    (racine.querySelector("kf-entete .creer") as HTMLButtonElement).click();
    await stabiliser(carte);
    expect(panneauDialogue(racine)?.classList.contains("etroit")).toBe(false);
    expect(mq.ecouteurs.size).toBe(1);
    mq.tourner(true);
    await stabiliser(carte);
    expect(panneauDialogue(racine)?.classList.contains("etroit")).toBe(true);
    mq.tourner(false);
    await stabiliser(carte);
    expect(panneauDialogue(racine)?.classList.contains("etroit")).toBe(false);
    // Fermé : l'écoute s'arrête.
    bouton(racine.querySelector("dialog.ecran-plein-carte") as Element, "Fermer")?.click();
    await stabiliser(carte);
    expect(racine.querySelector("dialog.ecran-plein-carte")).toBeNull();
    expect(mq.ecouteurs.size).toBe(0);
    expect(mq.ajouts).toHaveBeenCalledTimes(1);
    expect(mq.retraits).toHaveBeenCalledTimes(1);
  });

  it("démontée dialogue ouvert : l'écoute s'arrête aussi", async () => {
    const mq = fauxMatchMedia(true);
    const { carte, racine } = await monterCarte({ moi: MOI_ECRAN, enfant: ENFANT_1, config: { mode_enfants: "oui", disposition_enfants: "couloirs" } });
    (racine.querySelector("kf-entete .creer") as HTMLButtonElement).click();
    await stabiliser(carte);
    expect(panneauDialogue(racine)?.classList.contains("etroit")).toBe(true);
    expect(mq.ecouteurs.size).toBe(1);
    carte.remove();
    expect(mq.ecouteurs.size).toBe(0);
    // Sur l'écran partagé, le détachement oublie l'enfant et ferme l'écran plein.
    document.body.appendChild(carte);
    await stabiliser(carte);
    expect(racine.querySelector("dialog.ecran-plein-carte")).toBeNull();
    expect(mq.ecouteurs.size).toBe(0);
  });

  it("compte d'un enfant, rattachée l'écran plein ouvert : l'écoute reprend, une seule fois", async () => {
    const mq = fauxMatchMedia(false);
    const { carte, racine } = await monterCarte({ moi: MOI_ENFANT, config: { mode_enfants: "oui", disposition_enfants: "couloirs" } });
    (racine.querySelector("kf-entete .creer") as HTMLButtonElement).click();
    await stabiliser(carte);
    expect(mq.ecouteurs.size).toBe(1);
    carte.remove();
    expect(mq.ecouteurs.size).toBe(0);
    document.body.appendChild(carte);
    await stabiliser(carte);
    expect(racine.querySelector("dialog.ecran-plein-carte")).not.toBeNull();
    expect(mq.ecouteurs.size).toBe(1);
    expect(mq.ajouts).toHaveBeenCalledTimes(2);
    mq.tourner(true);
    await stabiliser(carte);
    expect(panneauDialogue(racine)?.classList.contains("etroit")).toBe(true);
    carte.remove();
    expect(mq.ecouteurs.size).toBe(0);
    expect(mq.retraits).toHaveBeenCalledTimes(2);
  });
});
