// CA26 : vues enregistrées (user_data, repli localStorage, limite, épingles).
import { afterEach, describe, expect, it, vi } from "vitest";
import { depuisInstantane } from "../src/etat/tableau.ts";
import type { VueEnregistree } from "../src/etat/vues-enregistrees.ts";
import {
  CLE_VUES,
  creerVue,
  DELAI_LECTURE_VUES,
  ecrireDonnees,
  lireDonnees,
  MAX_VUES,
  ouvrirVue,
  StockageVues,
  verifierNouvelleVue,
  vueVisible,
} from "../src/etat/vues-enregistrees.ts";
import type { Vue } from "../src/etat/vues.ts";
import { vueGlobale } from "../src/etat/vues.ts";
import { ENFANT_1, groupes, instantane, MOI_ECRAN, PARENT_A } from "./outils/donnees.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { bouton, monterPanneau, nettoyer, stabiliser, stabiliserFaux, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

const vue = (champs: Partial<VueEnregistree> = {}): VueEnregistree => ({
  id: "v1",
  nom: "Ma vue",
  type: "globale",
  projets: ["maison"],
  membres: null,
  groupe: null,
  regroupement: "projet",
  epinglee: false,
  ...champs,
});

function memoire(): Storage {
  const donnees = new Map<string, string>();
  return {
    getItem: (k: string) => donnees.get(k) ?? null,
    setItem: (k: string, v: string) => void donnees.set(k, v),
    removeItem: (k: string) => void donnees.delete(k),
    clear: () => donnees.clear(),
    key: () => null,
    length: 0,
  } as Storage;
}

describe("lecture et validation", () => {
  it("ignore les données invalides une par une", () => {
    const vues = lireDonnees({
      version: 1,
      vues: [vue(), { ...vue({ id: "v2" }), type: "inconnu" }, null, vue({ id: "v3", nom: "" }), vue({ id: "v4" })],
    });
    expect(vues.map((v) => v.id)).toEqual(["v1", "v4"]);
    expect(lireDonnees({ version: 2, vues: [vue()] })).toEqual([]);
    expect(lireDonnees("n'importe quoi")).toEqual([]);
  });

  it("nom de 1 à 40 caractères, 20 vues au plus", () => {
    expect(verifierNouvelleVue("  ", [])).toBe("Donnez un nom à la vue.");
    expect(verifierNouvelleVue("x".repeat(41), [])).toBe("40 caractères au plus.");
    expect(verifierNouvelleVue("x".repeat(40), [])).toBeNull();
    const pleines = Array.from({ length: MAX_VUES }, (_, i) => vue({ id: `v${i}` }));
    expect(verifierNouvelleVue("encore", pleines)).toBe("20 vues au plus : supprimez-en une d'abord.");
  });

  it("créer une vue à partir de la vue actuelle (sans la recherche)", () => {
    const v = creerVue("  Courses ", { ...vueGlobale(), projets: ["maison"], recherche: "pain" });
    expect(v.nom).toBe("Courses");
    expect(v).not.toHaveProperty("recherche");
    expect(v.epinglee).toBe(false);
    expect(v.id).toBeTruthy();
  });

  it("les références disparues sont retirées à l'ouverture", () => {
    const etat = depuisInstantane(instantane());
    const ouverte = ouvrirVue(
      vue({ projets: ["maison", "disparu"], membres: ["fantome"], groupe: "inconnu" }),
      etat,
    );
    expect(ouverte.projets).toEqual(["maison"]);
    expect(ouverte.membres).toBeNull();
    expect(ouverte.groupe).toBeNull();
    expect(ouvrirVue(vue({ projets: ["disparu"] }), etat).projets).toBeNull();
  });
});

describe("P3-l : filtres d'une vue enregistrée (CA24 à CA26)", () => {
  const COMPLETE: Vue = {
    ...vueGlobale(),
    projets: ["maison"],
    membres: [PARENT_A],
    recherche: "pain",
    filtres: {
      groupes: ["enfants"],
      sansResponsable: true,
      priorites: ["haute"],
      echeances: ["en_retard", "sept_jours"],
      natures: ["coup_de_main"],
      etiquettes: ["Jardin"],
    },
  };
  const etat = depuisInstantane(instantane());
  /** Comme user_data : un aller-retour en JSON. */
  const relire = (v: unknown) => lireDonnees(JSON.parse(JSON.stringify(ecrireDonnees([v as VueEnregistree]))))[0];

  it("tout revient à l'ouverture, sauf le mot", () => {
    const enregistree = creerVue("Complète", COMPLETE);
    expect(ouvrirVue(relire(enregistree), etat)).toEqual({ ...COMPLETE, recherche: "" });
    // Copie profonde : changer la vue affichée ne change pas la vue enregistrée.
    expect(enregistree.filtres?.priorites).not.toBe(COMPLETE.filtres?.priorites);
  });

  it("une vue de la 1.8.1 s'ouvre comme avant ; une vue nouvelle garde ses huit champs", () => {
    const ancienne = vue();
    expect(relire(ancienne)).toEqual(ancienne);
    expect(ouvrirVue(ancienne, etat)).toEqual({ ...vueGlobale(), projets: ["maison"], regroupement: "projet" });
    expect(Object.keys(creerVue("Simple", vueGlobale())).sort()).toEqual(Object.keys(ancienne).sort());
    const ecrit = ecrireDonnees([creerVue("Complète", COMPLETE)]);
    expect(ecrit.version).toBe(1);
    expect(ecrit.vues[0]).toMatchObject({ nom: "Complète", type: "globale", projets: ["maison"], membres: [PARENT_A], groupe: null, regroupement: "aucun", epinglee: false });
    expect(typeof ecrit.vues[0].id).toBe("string");
  });

  it("une valeur illisible est ignorée, sans perdre la vue ni les autres", () => {
    const lus = (filtres: unknown, champs: Partial<VueEnregistree> = {}) => relire({ ...vue(champs), filtres })?.filtres;
    for (const illisible of [null, "x", 3, [], {}, { priorites: "haute" }, { sansResponsable: "oui" }, { inconnu: [1] }]) {
      expect(lus(illisible)).toBeUndefined();
      expect(relire({ ...vue(), filtres: illisible })).toEqual(vue());
    }
    expect(
      lus({ priorites: ["haute", "urgente", 3, "haute"], echeances: ["demain"], natures: ["obligatoire", null], etiquettes: ["a", "", 1, "A"], groupes: ["enfants", {}] }),
    ).toEqual({ priorites: ["haute"], natures: ["obligatoire"], etiquettes: ["a"], groupes: ["enfants"] });
    // Vue par personne : des personnes en filtre agiraient sans être visibles.
    expect(lus({ groupes: ["enfants"], sansResponsable: true, priorites: ["basse"] }, { type: "personne" })).toEqual({ priorites: ["basse"] });
  });

  it("groupe disparu : retiré à l'ouverture ; archivé : la vue est masquée du menu", () => {
    const v = creerVue("Groupes", { ...COMPLETE, filtres: { groupes: ["enfants", "disparu"] } });
    expect(ouvrirVue(v, etat).filtres).toEqual({ groupes: ["enfants"] });
    expect(vueVisible(v, etat)).toBe(true);
    const archive = depuisInstantane(instantane({ groupes: groupes().map((g) => ({ ...g, archive: g.id === "enfants" })) }));
    expect(vueVisible(v, archive)).toBe(false);
  });
});

describe("stockage", () => {
  it("lit et écrit par frontend/get_user_data et set_user_data", async () => {
    const c = new FausseConnexion();
    c.reponses["frontend/get_user_data"] = () => ({ value: { version: 1, vues: [vue()] } });
    const s = new StockageVues(c, memoire());
    expect((await s.charger())?.map((v) => v.id)).toEqual(["v1"]);
    expect(c.envoyes[0]).toEqual({ type: "frontend/get_user_data", key: CLE_VUES });
    expect(await s.enregistrer([vue({ epinglee: true })])).toBe(true);
    expect(c.envoyes[1]).toEqual({
      type: "frontend/set_user_data",
      key: CLE_VUES,
      value: { version: 1, vues: [vue({ epinglee: true })] },
    });
    expect(s.local).toBe(false);
  });

  it("repli sur localStorage si la commande échoue", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const c = new FausseConnexion();
    c.reponses["frontend/get_user_data"] = () => {
      throw { code: "unknown_command", message: "inconnue" };
    };
    const local = memoire();
    local.setItem(CLE_VUES, JSON.stringify({ version: 1, vues: [vue({ id: "locale" })] }));
    const s = new StockageVues(c, local);
    expect((await s.charger())?.map((v) => v.id)).toEqual(["locale"]);
    expect(s.local).toBe(true);
    expect(await s.enregistrer([vue({ id: "nouvelle" })])).toBe(true);
    expect(JSON.parse(local.getItem(CLE_VUES) ?? "{}").vues[0].id).toBe("nouvelle");
    expect(c.envoyes.filter((m) => m.type === "frontend/set_user_data")).toHaveLength(0);
  });

  it("erreur passagère à la lecture : pas de repli local, rien n'est écrasé", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const c = new FausseConnexion();
    let echec = true;
    c.reponses["frontend/get_user_data"] = () => {
      if (echec) throw { type: "result", success: false, error: { code: 3, message: "Connection lost" } };
      return { value: { version: 1, vues: [vue({ id: "serveur" })] } };
    };
    const local = memoire();
    local.setItem(CLE_VUES, JSON.stringify({ version: 1, vues: [vue({ id: "locale" })] }));
    const s = new StockageVues(c, local);
    expect(await s.charger()).toBeNull();
    expect(s.local).toBe(false);
    expect(s.charge).toBe(false);
    // Tant que la liste n'est pas lue, on n'écrit rien (ni serveur ni localStorage).
    expect(await s.enregistrer([vue({ id: "nouvelle" })])).toBe(false);
    expect(c.envoyes.filter((m) => m.type === "frontend/set_user_data")).toHaveLength(0);
    expect(JSON.parse(local.getItem(CLE_VUES) ?? "{}").vues[0].id).toBe("locale");
    // Lecture suivante réussie.
    echec = false;
    expect((await s.charger())?.map((v) => v.id)).toEqual(["serveur"]);
    expect(s.charge).toBe(true);
    expect(await s.enregistrer([vue({ id: "nouvelle" })])).toBe(true);
  });

  it("écriture refusée : faux (« Vue non enregistrée. »)", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const c = new FausseConnexion();
    c.reponses["frontend/set_user_data"] = () => {
      throw { code: "unknown_error" };
    };
    const s = new StockageVues(c, memoire());
    await s.charger();
    expect(await s.enregistrer([vue()])).toBe(false);
  });

  it("lecture sans réponse au bout de 10 s : liste non lue, réponse tardive ignorée", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    try {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const c = new FausseConnexion();
      delete c.reponses["frontend/get_user_data"];
      const s = new StockageVues(c, memoire());
      let resultat: VueEnregistree[] | null | undefined;
      void s.charger().then((r) => (resultat = r));
      await vi.advanceTimersByTimeAsync(DELAI_LECTURE_VUES - 1);
      expect(resultat).toBeUndefined();
      await vi.advanceTimersByTimeAsync(1);
      expect(resultat).toBeNull();
      expect(s.charge).toBe(false);
      expect(s.local).toBe(false);
      expect(warn).toHaveBeenCalledWith("Kanban familial : vues non lues (délai dépassé)");
      // La réponse tardive ne rend pas la liste « lue » : aucune écriture.
      c.resoudre({ value: { version: 1, vues: [vue()] } });
      await vi.advanceTimersByTimeAsync(0);
      expect(s.charge).toBe(false);
      expect(await s.enregistrer([])).toBe(false);
      expect(c.envoyes.filter((m) => m.type === "frontend/set_user_data")).toHaveLength(0);
      // Lecture suivante qui répond : la minuterie est annulée.
      c.reponses["frontend/get_user_data"] = () => ({ value: { version: 1, vues: [vue()] } });
      expect(await s.charger()).toHaveLength(1);
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("menu Vues du panneau", () => {
  it("enregistrer, épingler, ouvrir, désépingler, supprimer", async () => {
    const { panneau, racine, connexion } = await monterPanneau({ instantane: instantane() });
    bouton(racine, "Globale")?.click();
    await stabiliser(panneau);
    // Une vue filtrée sur un projet.
    bouton(racine, "Maison")?.click();
    await stabiliser(panneau);
    bouton(racine.querySelector("kf-entete") as Element, "Vues")?.click();
    await stabiliser(panneau);
    const menu = racine.querySelector("kf-menu-vues") as HTMLElement;
    const champ = menu.querySelector("input[name=nom]") as HTMLInputElement;
    // Nom vide : refusé.
    menu.querySelector("form")?.dispatchEvent(new Event("submit", { cancelable: true }));
    await stabiliser(panneau);
    expect(texte(menu.querySelector(".erreur"))).toBe("Donnez un nom à la vue.");
    champ.value = "Sans maison";
    champ.dispatchEvent(new Event("input"));
    menu.querySelector("form")?.dispatchEvent(new Event("submit", { cancelable: true }));
    await stabiliser(panneau);
    const ecrit = connexion.envoyes.filter((m) => m.type === "frontend/set_user_data").at(-1);
    const valeur = ecrit?.value as { vues: VueEnregistree[] };
    expect(valeur.vues).toHaveLength(1);
    expect(valeur.vues[0].nom).toBe("Sans maison");
    expect(valeur.vues[0].projets).toEqual(["quotidien", "vacances", "ecole"]);
    // Épingler : un onglet de plus.
    (menu.querySelector("button.epingler") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(tous(racine, ".onglets-vues button").map(texte)).toContain("Sans maison");
    // Revenir à la vue globale, puis ouvrir la vue épinglée.
    (menu.querySelector("button.fermer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    bouton(racine, "Globale")?.click();
    await stabiliser(panneau);
    expect(texte(racine.querySelector(".compteur"))).toBeTruthy();
    bouton(racine.querySelector(".onglets-vues") as Element, "Sans maison")?.click();
    await stabiliser(panneau);
    const puceMaison = tous<HTMLButtonElement>(racine, ".filtres .puce").find((b) => texte(b) === "Maison");
    expect(puceMaison?.getAttribute("aria-pressed")).toBe("false");
    // Désépingler puis supprimer.
    bouton(racine.querySelector("kf-entete") as Element, "Vues")?.click();
    await stabiliser(panneau);
    const menu2 = racine.querySelector("kf-menu-vues") as HTMLElement;
    expect(texte(menu2.querySelector("button.epingler"))).toBe("Désépingler");
    (menu2.querySelector("button.epingler") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(tous(racine, ".onglets-vues button").map(texte)).not.toContain("Sans maison");
    (menu2.querySelector("button.supprimer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    const dernier = connexion.envoyes.filter((m) => m.type === "frontend/set_user_data").at(-1);
    expect((dernier?.value as { vues: unknown[] }).vues).toHaveLength(0);
  });

  it("vues relues au démarrage, épinglées dans les onglets", async () => {
    const connexion = new FausseConnexion();
    connexion.reponses["frontend/get_user_data"] = () => ({
      value: { version: 1, vues: [vue({ nom: "Épinglée", epinglee: true }), vue({ id: "v2", nom: "Autre" })] },
    });
    const { racine } = await monterPanneau({ connexion, instantane: instantane() });
    const onglets = tous(racine, ".onglets-vues button").map(texte);
    expect(onglets).toContain("Épinglée");
    expect(onglets).not.toContain("Autre");
  });

  it("enregistrer avant la fin de la lecture attend la liste du serveur", async () => {
    const connexion = new FausseConnexion();
    delete connexion.reponses["frontend/get_user_data"];
    const { panneau, racine } = await monterPanneau({ connexion, instantane: instantane() });
    bouton(racine.querySelector("kf-entete") as Element, "Vues")?.click();
    await stabiliser(panneau);
    const menu = racine.querySelector("kf-menu-vues") as HTMLElement;
    const champ = menu.querySelector("input[name=nom]") as HTMLInputElement;
    champ.value = "Nouvelle";
    champ.dispatchEvent(new Event("input"));
    menu.querySelector("form")?.dispatchEvent(new Event("submit", { cancelable: true }));
    await stabiliser(panneau);
    expect(connexion.envoyes.filter((m) => m.type === "frontend/set_user_data")).toHaveLength(0);
    const index = connexion.enAttente.findIndex((x) => x.message.type === "frontend/get_user_data");
    expect(index).toBeGreaterThanOrEqual(0);
    connexion.resoudre({ value: { version: 1, vues: [vue({ id: "existante", nom: "Existante" })] } }, index);
    await stabiliser(panneau);
    const ecrit = connexion.envoyes.filter((m) => m.type === "frontend/set_user_data").at(-1);
    expect((ecrit?.value as { vues: VueEnregistree[] }).vues.map((v) => v.nom)).toEqual(["Existante", "Nouvelle"]);
  });

  it("lecture en échec passager : vues relues à ready", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const connexion = new FausseConnexion();
    let echec = true;
    connexion.reponses["frontend/get_user_data"] = () => {
      if (echec) throw { code: "home_assistant_error", message: "x" };
      return { value: { version: 1, vues: [vue({ nom: "Relue", epinglee: true })] } };
    };
    const { panneau, racine } = await monterPanneau({ connexion, instantane: instantane() });
    expect(tous(racine, ".onglets-vues button").map(texte)).not.toContain("Relue");
    echec = false;
    connexion.declencher("ready");
    await stabiliser(panneau);
    expect(tous(racine, ".onglets-vues button").map(texte)).toContain("Relue");
  });

  it("enregistrer alors que la liste reste illisible : refusé, rien n'est écrasé", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const connexion = new FausseConnexion();
    connexion.reponses["frontend/get_user_data"] = () => {
      throw { code: "home_assistant_error", message: "x" };
    };
    const { panneau, racine } = await monterPanneau({ connexion, instantane: instantane() });
    bouton(racine.querySelector("kf-entete") as Element, "Vues")?.click();
    await stabiliser(panneau);
    const menu = racine.querySelector("kf-menu-vues") as HTMLElement;
    const champ = menu.querySelector("input[name=nom]") as HTMLInputElement;
    champ.value = "Nouvelle";
    champ.dispatchEvent(new Event("input"));
    menu.querySelector("form")?.dispatchEvent(new Event("submit", { cancelable: true }));
    await stabiliser(panneau);
    expect(texte(menu.querySelector(".erreur"))).toBe("Vue non enregistrée.");
    expect(connexion.envoyes.filter((m) => m.type === "frontend/set_user_data")).toHaveLength(0);
  });

  it("écriture refusée : erreur dans le menu, liste inchangée (enregistrer, épingler, supprimer)", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const connexion = new FausseConnexion();
    connexion.reponses["frontend/get_user_data"] = () => ({
      value: { version: 1, vues: [vue({ nom: "Existante" })] },
    });
    connexion.reponses["frontend/set_user_data"] = () => {
      throw { code: "home_assistant_error", message: "x" };
    };
    const { panneau, racine } = await monterPanneau({ connexion, instantane: instantane() });
    bouton(racine.querySelector("kf-entete") as Element, "Vues")?.click();
    await stabiliser(panneau);
    const menu = racine.querySelector("kf-menu-vues") as HTMLElement;
    const noms = () => tous(menu, ".liste-vues-enregistrees .nom").map(texte);
    const ecritures = () => connexion.envoyes.filter((m) => m.type === "frontend/set_user_data").length;
    // Enregistrer.
    const champ = menu.querySelector("input[name=nom]") as HTMLInputElement;
    champ.value = "Nouvelle";
    champ.dispatchEvent(new Event("input"));
    menu.querySelector("form")?.dispatchEvent(new Event("submit", { cancelable: true }));
    await stabiliser(panneau);
    expect(ecritures()).toBe(1);
    expect(texte(menu.querySelector(".erreur"))).toBe("Vue non enregistrée.");
    expect(noms()).toEqual(["Existante"]);
    expect(champ.value).toBe("Nouvelle");
    // Épingler.
    (menu.querySelector("button.epingler") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(ecritures()).toBe(2);
    expect(texte(menu.querySelector(".erreur"))).toBe("Vue non enregistrée.");
    expect(texte(menu.querySelector("button.epingler"))).toBe("Épingler");
    expect(tous(racine, ".onglets-vues button").map(texte)).not.toContain("Existante");
    // Supprimer.
    (menu.querySelector("button.supprimer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(ecritures()).toBe(3);
    expect(texte(menu.querySelector(".erreur"))).toBe("Vue non enregistrée.");
    expect(noms()).toEqual(["Existante"]);
    // Le message est dans le menu, pas derrière le dialogue.
    expect(tous(racine, "kf-notifications .notification")).toHaveLength(0);
    // L'écriture repasse : l'erreur disparaît.
    connexion.reponses["frontend/set_user_data"] = () => null;
    (menu.querySelector("button.epingler") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(menu.querySelector(".erreur")).toBeNull();
    expect(texte(menu.querySelector("button.epingler"))).toBe("Désépingler");
  });

  it("lecture sans réponse : l'enregistrement n'attend pas sans fin et n'écrit rien", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    try {
      vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const connexion = new FausseConnexion();
      delete connexion.reponses["frontend/get_user_data"];
      const { panneau, racine } = await monterPanneau({ connexion, instantane: instantane(), fauxTemps: true });
      bouton(racine.querySelector("kf-entete") as Element, "Vues")?.click();
      await stabiliserFaux(panneau);
      const menu = racine.querySelector("kf-menu-vues") as HTMLElement;
      const champ = menu.querySelector("input[name=nom]") as HTMLInputElement;
      champ.value = "Nouvelle";
      champ.dispatchEvent(new Event("input"));
      menu.querySelector("form")?.dispatchEvent(new Event("submit", { cancelable: true }));
      await stabiliserFaux(panneau);
      expect(menu.querySelector(".erreur")).toBeNull();
      // Première lecture expirée, puis la relecture lancée par l'écriture.
      await vi.advanceTimersByTimeAsync(2 * DELAI_LECTURE_VUES);
      await stabiliserFaux(panneau);
      expect(texte(menu.querySelector(".erreur"))).toBe("Vue non enregistrée.");
      expect(connexion.envoyes.filter((m) => m.type === "frontend/set_user_data")).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("le menu est absent sur l'écran partagé", async () => {
    const { panneau, racine } = await monterPanneau({ instantane: instantane({ moi: MOI_ECRAN }) });
    expect(bouton(racine, "Vues")).toBeUndefined();
    (racine.querySelector(`[data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(bouton(racine.querySelector("kf-entete") as Element, "Vues")).toBeUndefined();
    expect(PARENT_A).toBeTruthy();
  });
});
