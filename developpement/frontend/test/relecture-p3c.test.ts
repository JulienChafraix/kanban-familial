// Relecture P3-c, tour 1 : blocs « À prendre » de la vue par personne
// (projets et colonnes de la carte), disposition des écrans pleins à la
// rotation de la tablette.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Ticket } from "../src/api/types.ts";
import { vueGroupe } from "../src/etat/vues.ts";
import { ENFANT_1, instantane, MOI_ECRAN, MOI_ENFANT, MOI_PARENT, ticket } from "./outils/donnees.ts";
import { bouton, monterPanneau, nettoyer, stabiliser, tous } from "./outils/monter.ts";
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

  it("large : une autre vue choisie à la main garde les projets de la carte", async () => {
    const { carte, racine } = await monterCarte({ moi: MOI_PARENT, tickets: aPrendre(), config: CONFIG });
    bouton(racine.querySelector("kf-vue-personne") as Element, "Enfants")?.click();
    await stabiliser(carte);
    // La vue choisie (vueGroupe) n'a plus de filtre de projets : le crochet de la carte s'applique.
    expect(carte["_vue"]?.projets).toBeNull();
    expect(blocs(racine)).toEqual(["q-c", "q-p"]);
  });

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
