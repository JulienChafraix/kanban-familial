// Lot P3-l : « Filtrer » dans le panneau (CA1, CA2, CA11 à CA20, CA27).
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Instantane, Moi, Ticket } from "../src/api/types.ts";
import { avecFiltres } from "../src/etat/filtres.ts";
import { RAFRAICHISSEMENT_MS } from "../src/etat/temps.ts";
import type { Vue } from "../src/etat/vues.ts";
import { vueGlobale, vueGroupe, vueMesTaches, vueProjet } from "../src/etat/vues.ts";
import {
  ENFANT_1,
  instantane,
  MOI_ECRAN,
  MOI_ENFANT,
  MOI_LECTEUR,
  PARENT_A,
  PARENT_B,
  projets,
  quatreModeles,
  ticket,
} from "./outils/donnees.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { saisir } from "./outils/fiche.ts";
import { monterCarte } from "./outils/monter-carte.ts";
import { bouton, carte, monterPanneau, nettoyer, stabiliser, stabiliserFaux, texte, tous } from "./outils/monter.ts";

afterEach(() => {
  vi.useRealTimers();
  nettoyer();
});

interface Options {
  narrow?: boolean;
  moi?: Moi;
  plus?: Partial<Instantane>;
  connexion?: FausseConnexion;
}

async function monter(vue: Vue | null, tickets: Ticket[], options: Options = {}) {
  const monte = await monterPanneau({
    narrow: options.narrow,
    connexion: options.connexion,
    instantane: { ...instantane({ tickets, ...(options.moi ? { moi: options.moi } : {}) }), ...options.plus },
  });
  const { panneau, racine } = monte;
  if (vue) panneau["_vue"] = vue;
  await stabiliser(panneau);
  const filtrer = () => racine.querySelector<HTMLButtonElement>("[data-filtrer]") as HTMLButtonElement;
  const cliquer = async (b: Element | null | undefined) => {
    if (!b) throw new Error("bouton absent");
    (b as HTMLElement).click();
    await stabiliser(panneau);
  };
  const choix = (critere: string, nom: string) =>
    tous<HTMLButtonElement>(racine, `[data-critere="${critere}"] button`).find((b) => texte(b).endsWith(nom));
  return {
    ...monte,
    filtrer,
    cliquer,
    choix,
    ouvrir: () => cliquer(filtrer()),
    choisir: (critere: string, nom: string) => cliquer(choix(critere, nom)),
    criteres: () => tous(racine, "[data-critere]").map((c) => c.dataset.critere),
    puces: () => tous(racine, ".puce-active").map(texte),
    compteur: () => texte(racine.querySelector("kf-filtres .compteur")),
    montree: (id: string) => carte(racine, id) !== null,
    vue: () => panneau["_vue"] as Vue,
  };
}

const haute = (v: Vue) => avecFiltres(v, { priorites: ["haute"] });
const mien = (champs: Partial<Ticket> = {}) => ticket({ assignes: [PARENT_A], ...champs });

const COMMUNS = ["priorite", "echeance", "nature", "etiquettes"];
const VUES: [string, () => Vue, string[], string[]][] = [
  ["globale", vueGlobale, COMMUNS, ["projet", "personne", ...COMMUNS]],
  ["par projet", () => vueProjet("maison"), ["personne", ...COMMUNS], ["personne", ...COMMUNS]],
  ["par personne", () => vueGroupe("parents"), ["projet", ...COMMUNS], ["projet", ...COMMUNS]],
  ["Mes tâches", () => vueMesTaches(PARENT_A), ["projet", ...COMMUNS], ["projet", ...COMMUNS]],
];

describe("bouton et critères (CA1, CA2)", () => {
  it.each(VUES)("%s : au bureau, un panneau ; au téléphone, une feuille", async (_nom, vue, bureau, telephone) => {
    for (const narrow of [false, true]) {
      const m = await monter(vue(), [mien({ projet: "maison", etiquettes: ["jardin"] })], { narrow });
      expect(texte(m.filtrer())).toBe("Filtrer");
      expect(m.criteres()).toEqual([]);
      await m.ouvrir();
      expect(m.criteres()).toEqual(narrow ? telephone : bureau);
      expect(m.racine.querySelector("dialog.feuille-filtres") !== null).toBe(narrow);
      expect(m.racine.querySelector(".panneau-filtres") !== null).toBe(!narrow);
      // Le mot : dans l'en-tête au bureau, dans la feuille au téléphone.
      expect(tous(m.racine, "input[type=search]")).toHaveLength(1);
      expect(m.racine.querySelector("kf-entete input[type=search]") !== null).toBe(!narrow);
      nettoyer();
    }
  });

  it("sans étiquette, le critère est absent ; un lecteur et un enfant lié filtrent aussi", async () => {
    for (const moi of [MOI_LECTEUR, MOI_ENFANT]) {
      const m = await monter(vueGlobale(), [ticket()], { moi });
      await m.ouvrir();
      expect(m.criteres()).toEqual(["priorite", "echeance", "nature"]);
      nettoyer();
    }
  });

  it("la barre globale cumule les personnes ; « Tout le monde » les retire toutes", async () => {
    const m = await monter(vueGlobale(), [ticket({ id: "libre" }), mien({ id: "a" }), ticket({ id: "e", assignes: [ENFANT_1] })]);
    const barre = m.racine.querySelector("kf-barre-filtres") as HTMLElement;
    const montrees = () => ["libre", "a", "e"].filter(m.montree);
    await m.cliquer(bouton(barre, "Enfants"));
    expect(montrees()).toEqual(["e"]);
    await m.cliquer(barre.querySelector('[aria-label="Parent A"]'));
    expect(montrees()).toEqual(["a", "e"]);
    await m.cliquer(bouton(barre, "Sans responsable"));
    expect(montrees()).toEqual(["libre", "a", "e"]);
    expect(m.puces()).toEqual(["Enfants", "Parent A", "Sans responsable"]);
    expect(bouton(barre, "Enfants")?.getAttribute("aria-pressed")).toBe("true");
    await m.cliquer(bouton(barre, "Enfants"));
    expect(montrees()).toEqual(["libre", "a"]);
    await m.cliquer(bouton(barre, "Tout le monde"));
    expect(m.vue()).toEqual(vueGlobale());
  });
});

describe("nombre, puces et compteur (CA11 à CA13)", () => {
  const tickets = () => [
    mien({ id: "h", projet: "maison", priorite: "haute" }),
    mien({ id: "n", projet: "maison" }),
    mien({ id: "b", projet: "maison", priorite: "basse" }),
  ];

  it("chaque choix s'applique tout de suite ; le bouton compte les valeurs", async () => {
    const m = await monter(vueGlobale(), tickets());
    expect(m.compteur()).toBe("3 tickets · Fait : 14 derniers jours");
    await m.ouvrir();
    await m.choisir("priorite", "Haute");
    expect(["h", "n", "b"].filter(m.montree)).toEqual(["h"]);
    expect(m.compteur()).toBe("1 tâche sur 3");
    expect(m.filtrer().getAttribute("aria-label")).toBe("Filtrer, 1 filtre actif");
    await m.choisir("priorite", "Basse");
    expect(texte(m.filtrer())).toBe("Filtrer · 2");
    expect(m.filtrer().getAttribute("aria-label")).toBe("Filtrer, 2 filtres actifs");
    expect(m.compteur()).toBe("2 tâches sur 3");
    expect(m.puces()).toEqual(["Haute", "Basse"]);
    expect(m.racine.querySelector(".puce-active")?.getAttribute("aria-label")).toBe("Retirer le filtre Haute");
  });

  it("« Tout effacer » retire tout, mot compris, sans changer ce qui est affiché", async () => {
    const depart: Vue = { ...vueProjet("maison"), regroupement: "aucun" };
    const m = await monter(depart, tickets());
    const recherche = () => m.racine.querySelector("kf-entete input[type=search]") as HTMLInputElement;
    saisir(recherche(), "ticket");
    await stabiliser(m.panneau);
    await m.ouvrir();
    await m.choisir("priorite", "Haute");
    await m.choisir("personne", "Parent A");
    expect(m.puces()).toEqual(["Parent A", "Haute", "« ticket »"]);
    await m.cliquer(m.racine.querySelector(".tout-effacer"));
    expect(m.vue()).toEqual(depart);
    expect(m.compteur()).toBe("");
    expect(recherche().value).toBe("");
  });

  it("vue par personne : les projets filtrés sont nommés à la place de « Tous les projets »", async () => {
    const m = await monter({ ...vueMesTaches(PARENT_A), projets: ["ecole"] }, tickets());
    const selecteur = texte(m.racine.querySelector("kf-vue-personne .filtres"));
    expect(selecteur).toContain("École");
    expect(selecteur).not.toContain("Tous les projets");
  });
});

describe("liste vide (CA14)", () => {
  it("bureau : le message au-dessus du tableau, avec « Tout effacer »", async () => {
    const m = await monter(haute(vueProjet("maison")), [mien({ id: "n", projet: "maison" })]);
    const message = m.racine.querySelector(".vide-filtres") as Element;
    expect(texte(message)).toContain("Aucune tâche ne correspond aux filtres.");
    const tableau = m.racine.querySelector("kf-tableau") as Element;
    expect(message.compareDocumentPosition(tableau)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    await m.cliquer(m.racine.querySelector(".tout-effacer"));
    expect(m.racine.querySelector(".vide-filtres")).toBeNull();
    expect(m.montree("n")).toBe(true);
  });

  it("téléphone : une colonne vidée par les filtres le dit ; une colonne vraiment vide, non", async () => {
    const m = await monter(haute(vueMesTaches(PARENT_A)), [mien({ id: "n", statut: "en_cours" })], { narrow: true });
    const mobile = () => m.racine.querySelector("kf-mobile") as HTMLElement;
    const onglet = (nom: string) => tous(mobile(), "[role=tab], [data-onglet]").find((b) => texte(b).includes(nom));
    await m.cliquer(onglet("Attente"));
    expect(texte(mobile())).not.toContain("Aucune tâche ici avec ces filtres.");
    await m.cliquer(onglet("En cours"));
    expect(texte(mobile())).toContain("Aucune tâche ici avec ces filtres.");
    const effacer = tous(mobile(), "button.lien-filtres").filter((b) => texte(b) === "Tout effacer").at(-1);
    await m.cliquer(effacer);
    expect(m.montree("n")).toBe(true);
    expect(m.racine.activeElement).toBe(m.filtrer());
  });
});

describe("feuille du téléphone (CA16)", () => {
  it("les choix s'appliquent tout de suite, « Voir N tâches » la ferme", async () => {
    const tickets = [mien({ titre: "Pain", priorite: "haute" }), mien({ titre: "Courrier" })];
    const m = await monter(vueMesTaches(PARENT_A), tickets, { narrow: true });
    await m.ouvrir();
    const voir = () => m.racine.querySelector<HTMLButtonElement>(".voir-filtres");
    expect(texte(m.racine.querySelector("dialog h2"))).toBe("Filtrer « Mes tâches »");
    expect(texte(voir())).toBe("Voir 2 tâches");
    await m.choisir("priorite", "Haute");
    expect(texte(voir())).toBe("Voir 1 tâche");
    expect(m.compteur()).toBe("1 tâche sur 2");
    saisir(m.racine.querySelector("dialog input[type=search]"), "lait");
    await stabiliser(m.panneau);
    expect(texte(voir())).toBe("Aucune tâche");
    await m.cliquer(bouton(m.racine.querySelector("dialog") as Element, "Tout effacer"));
    expect(texte(voir())).toBe("Voir 2 tâches");
    await m.cliquer(voir());
    expect(m.racine.querySelector("dialog.feuille-filtres")).toBeNull();
    expect(m.racine.activeElement).toBe(m.filtrer());
  });

  it("titre : le projet affiché, ou le nom de la vue", async () => {
    for (const [vue, nom] of [
      [vueProjet("ecole"), "École"],
      [vueGlobale(), "Globale"],
      [vueGroupe("parents"), "Par personne"],
    ] as const) {
      const m = await monter(vue, [], { narrow: true });
      await m.ouvrir();
      expect(texte(m.racine.querySelector("dialog h2"))).toBe(`Filtrer « ${nom} »`);
      nettoyer();
    }
  });
});

describe("vie des filtres (CA17)", () => {
  it("un onglet de l'en-tête les efface, même celui de la vue en cours", async () => {
    const m = await monter(haute(vueGlobale()), []);
    await m.cliquer(bouton(m.racine, "Globale"));
    expect(m.vue()).toEqual(vueGlobale());
    m.panneau["_vue"] = haute(vueGlobale());
    await stabiliser(m.panneau);
    await m.cliquer(bouton(m.racine, "Par projet"));
    expect(m.vue().type).toBe("projet");
    expect(m.vue()).not.toHaveProperty("filtres");
  });

  it("autre projet, autre personne, « Mes tâches », regroupement : gardés", async () => {
    const m = await monter(haute(vueProjet("maison")), [mien()]);
    await m.cliquer(tous(m.racine, "kf-vue-projet [role=tab]").find((b) => texte(b).startsWith("École")));
    expect(m.vue()).toEqual(haute(vueProjet("ecole")));
    await m.cliquer(bouton(m.racine.querySelector("kf-vue-projet") as Element, "Aucun"));
    expect(m.vue()).toEqual({ ...haute(vueProjet("ecole")), regroupement: "aucun" });
    const depart: Vue = { ...haute(vueMesTaches(PARENT_A)), projets: ["maison"], recherche: "pain" };
    m.panneau["_vue"] = depart;
    await stabiliser(m.panneau);
    const afficher = () => m.racine.querySelector("kf-vue-personne .filtres") as Element;
    await m.cliquer(bouton(afficher(), "Enfants"));
    expect(m.vue()).toEqual({ ...depart, membres: null, groupe: "enfants" });
    await m.cliquer(bouton(afficher(), "Parent B"));
    expect(m.vue()).toEqual({ ...depart, membres: [PARENT_B] });
    await m.cliquer(bouton(afficher(), "Mes tâches"));
    expect(m.vue()).toEqual(depart);
  });

  it("fiche, Paramètres, modèles, reconnexion et lien direct : gardés", async () => {
    const tickets = [mien({ id: "h", priorite: "haute" }), mien({ id: "cache" })];
    const filtree = haute(vueGlobale());
    const m = await monter(filtree, tickets, { plus: { modeles: quatreModeles() } });
    await m.cliquer(m.racine.querySelector("[data-modeles]"));
    expect(m.racine.querySelector("kf-menu-modeles")).not.toBeNull();
    await m.cliquer(m.racine.querySelector("[data-modeles]"));
    m.panneau["_ouvrirParametres"]();
    await stabiliser(m.panneau);
    m.panneau._ecran = "tableau";
    m.panneau._ouvrirEcranEnfant({ type: "a-valider" });
    await stabiliser(m.panneau);
    m.panneau._ecranEnfant = null;
    await stabiliser(m.panneau);
    m.connexion.declencher("disconnected");
    m.connexion.declencher("ready");
    m.connexion.emettreInstantane(instantane({ tickets }));
    await stabiliser(m.panneau);
    expect(m.vue()).toEqual(filtree);
    // Un lien direct ouvre la fiche d'un ticket même masqué.
    expect(m.montree("cache")).toBe(false);
    m.panneau._ouvrirTicket("cache");
    await stabiliser(m.panneau);
    expect(m.racine.querySelector("kf-fiche")).not.toBeNull();
    expect(m.vue()).toEqual(filtree);
    // Page rechargée : un panneau neuf n'a aucun filtre.
    nettoyer();
    const neuf = await monter(null, tickets);
    expect(neuf.puces()).toEqual([]);
  });

  it("une vue enregistrée ouverte pose les siens ; changer un filtre la quitte, pas le mot", async () => {
    const connexion = new FausseConnexion();
    connexion.reponses["frontend/get_user_data"] = () => ({
      value: {
        version: 1,
        vues: [
          {
            id: "v",
            nom: "Urgent",
            type: "globale",
            projets: null,
            membres: null,
            groupe: null,
            regroupement: "aucun",
            epinglee: true,
            filtres: { priorites: ["haute"] },
          },
        ],
      },
    });
    const m = await monter({ ...vueGlobale(), projets: ["maison"], recherche: "x" }, [], { connexion });
    const onglet = () => bouton(m.racine.querySelector(".onglets-vues") as Element, "Urgent");
    await m.cliquer(onglet());
    expect(m.vue()).toEqual(haute(vueGlobale()));
    expect(onglet()?.getAttribute("aria-current")).toBe("page");
    saisir(m.racine.querySelector("kf-entete input[type=search]"), "pain");
    await stabiliser(m.panneau);
    await m.cliquer(tous(m.racine, ".puce-active")[1]);
    expect(m.vue()).toEqual(haute(vueGlobale()));
    expect(onglet()?.getAttribute("aria-current")).toBe("page");
    await m.cliquer(tous(m.racine, ".puce-active")[0]);
    expect(onglet()?.getAttribute("aria-current")).not.toBe("page");
  });

  describe("« Tout effacer » et la vue enregistrée ouverte", () => {
    const ouverte = async (vue: Vue, narrow: boolean) => {
      const m = await monter(vue, [mien({ id: "n", statut: "en_cours" })], { narrow });
      m.panneau["_courante"] = "v";
      await stabiliser(m.panneau);
      return m;
    };

    it("feuille, aucun filtre actif : rien ne change", async () => {
      const m = await ouverte(vueGlobale(), true);
      await m.ouvrir();
      const avant = m.vue();
      await m.cliquer(bouton(m.racine.querySelector("dialog") as Element, "Tout effacer"));
      expect(m.vue()).toBe(avant);
      expect(m.panneau["_courante"]).toBe("v");
    });

    it.each([
      ["feuille", true, "dialog .tete-filtres .lien-filtres"],
      ["puces", false, ".tout-effacer"],
      ["colonne vidée", true, "kf-mobile .vide .lien-filtres"],
    ] as const)("%s, le mot seul : effacé sans quitter la vue ; avec un autre filtre, elle est quittée", async (nom, narrow, ou) => {
      const m = await ouverte({ ...vueGlobale(), recherche: "zzz" }, narrow);
      if (nom === "feuille") await m.ouvrir();
      await m.cliquer(m.racine.querySelector(ou));
      expect(m.vue()).toEqual(vueGlobale());
      expect(m.panneau["_courante"]).toBe("v");
      m.panneau["_vue"] = { ...haute(vueGlobale()), recherche: "zzz" };
      await stabiliser(m.panneau);
      await m.cliquer(m.racine.querySelector(ou));
      expect(m.vue()).toEqual(vueGlobale());
      expect(m.panneau["_courante"]).toBeNull();
    });
  });

  it("le panneau se ferme quand on change de type de vue", async () => {
    const m = await monter(vueMesTaches(PARENT_A), [], { narrow: true });
    await m.ouvrir();
    m.panneau["_vue"] = vueGlobale();
    await stabiliser(m.panneau);
    expect(m.filtrer().getAttribute("aria-expanded")).toBe("false");
  });

  it("minuit passé, la liste change au rafraîchissement (CA7)", async () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 20, 23, 58) });
    const { panneau, racine } = await monterPanneau({
      fauxTemps: true,
      instantane: instantane({ tickets: [ticket({ id: "x", echeance: { date: "2026-12-20", heure: null } })] }),
    });
    panneau["_vue"] = avecFiltres(vueGlobale(), { echeances: ["en_retard"] });
    await stabiliserFaux(panneau);
    expect(carte(racine, "x")).toBeNull();
    vi.advanceTimersByTime(RAFRAICHISSEMENT_MS);
    await stabiliserFaux(panneau);
    expect(carte(racine, "x")).not.toBeNull();
  });
});

describe("ce qui suit les filtres (CA18)", () => {
  const tickets = () =>
    [
      mien({ id: "h", priorite: "haute", statut: "en_cours" }),
      mien({ id: "n", statut: "en_cours" }),
      mien({ id: "af" }),
      mien({ id: "f", statut: "fait", fait_le: new Date().toISOString() }),
      ticket({ id: "g1", titre: "À prendre urgent", groupe: "parents", priorite: "haute" }),
      ticket({ id: "g2", titre: "À prendre tranquille", groupe: "parents" }),
      ticket({ id: "idee", statut: "idee", cree_par: ENFANT_1 }),
    ].map((t) => ({ ...t, projet: "maison" }));

  it("« Mes tâches » : « À prendre » suit ; « À valider » et la mention, non", async () => {
    for (const narrow of [false, true]) {
      const m = await monter(haute(vueMesTaches(PARENT_A)), tickets(), { narrow });
      const prendre = texte(m.racine.querySelector("kf-a-prendre"));
      expect(prendre).toContain("À prendre urgent");
      expect(prendre).not.toContain("À prendre tranquille");
      expect(texte(m.racine.querySelector(".titre-mes-taches"))).toContain("2 en cours · 1 à faire · 0 en attente");
      expect(m.racine.querySelector("kf-a-valider h2")).not.toBeNull();
      expect(m.compteur()).toBe("2 tâches sur 6");
      nettoyer();
    }
    // Aucun ticket à prendre ne répond : le bloc disparaît.
    const m = await monter(avecFiltres(vueMesTaches(PARENT_A), { priorites: ["basse"] }), tickets());
    expect(m.racine.querySelector("kf-a-prendre h2")).toBeNull();
  });

  it("vue par projet : avancement et onglets comptent tout, les colonnes suivent", async () => {
    const m = await monter(haute(vueProjet("maison")), tickets());
    const entete = texte(m.racine.querySelector("kf-vue-projet"));
    expect(entete).toContain("Avancement · 1 / 6 faits");
    expect(entete).toContain("6 tickets · 1 idée à valider");
    // L'onglet du projet compte ses tickets ouverts, masqués compris.
    expect(texte(m.racine.querySelector(".onglets-projets [aria-selected=true]"))).toBe("Maison 5");
    expect(["h", "n", "af", "f"].filter(m.montree)).toEqual(["h"]);
  });

  it("la limite d'en-cours compte les tickets masqués", async () => {
    const siens = ["a", "b", "c"].map((id) =>
      ticket({ id, assignes: [ENFANT_1], statut: "en_cours", priorite: id === "a" ? "haute" : "normale" }),
    );
    const m = await monter(haute(vueGroupe("enfants")), siens);
    expect(["a", "b", "c"].filter(m.montree)).toEqual(["a"]);
    expect(texte(m.racine.querySelector(".badge-en-cours"))).toBe("3 en cours sur 3");
  });
});

describe("éléments disparus ou archivés (CA19)", () => {
  it("projet archivé : puce « (archivé) », encore proposé, retirable ; supprimé : retiré", async () => {
    const m = await monter({ ...vueMesTaches(PARENT_A), projets: ["maison"] }, [mien()]);
    const emettre = async (p: Instantane["projets"]) => {
      m.connexion.emettreInstantane({ ...instantane(), projets: p });
      await stabiliser(m.panneau);
    };
    await emettre(projets().map((p) => ({ ...p, archive: p.id === "maison" })));
    expect(m.puces()).toEqual(["Maison (archivé)"]);
    await m.ouvrir();
    expect(m.choix("projet", "Maison (archivé)")?.getAttribute("aria-pressed")).toBe("true");
    await m.cliquer(m.racine.querySelector(".puce-active"));
    expect(m.vue()).toEqual(vueMesTaches(PARENT_A));
    expect(m.choix("projet", "Maison (archivé)")).toBeUndefined();
    m.panneau["_vue"] = { ...vueMesTaches(PARENT_A), projets: ["maison"] };
    await emettre(projets().filter((p) => p.id !== "maison"));
    expect(m.vue()).toEqual(vueMesTaches(PARENT_A));
  });

  it("barre globale : toucher un autre projet garde le projet archivé filtré", async () => {
    const m = await monter({ ...vueGlobale(), projets: ["maison"] }, []);
    const liste = projets().map((p) => ({ ...p, archive: p.id === "maison" }));
    m.connexion.emettreInstantane({ ...instantane(), projets: liste });
    await stabiliser(m.panneau);
    const toucher = (nom: string) => m.cliquer(bouton(m.racine.querySelector("kf-barre-filtres") as Element, nom));
    await toucher("École");
    expect([...(m.vue().projets ?? [])].sort()).toEqual(["ecole", "maison"]);
    expect(m.puces()).toContain("Maison (archivé)");
    await toucher("École");
    expect(m.vue().projets).toEqual(["maison"]);
    // Tous les projets de la barre allumés : plus de filtre, les archivés compris.
    for (const p of liste.filter((x) => !x.archive)) await toucher(p.nom);
    expect(m.vue().projets).toBeNull();
  });
});

describe("ni mode enfants, ni écran partagé sans enfant, ni carte murale (CA20)", () => {
  it("mode enfants : rien n'est filtré ni affiché ; au retour, les filtres sont là", async () => {
    const m = await monter(haute(vueGlobale()), [ticket({ id: "e", titre: "Mettre la table", assignes: [ENFANT_1] })]);
    m.panneau._basculerModeEnfants();
    await stabiliser(m.panneau);
    expect(m.filtrer()).toBeNull();
    expect(m.puces()).toEqual([]);
    expect(m.racine.textContent).toContain("Mettre la table");
    m.panneau._basculerModeEnfants();
    await stabiliser(m.panneau);
    expect(m.puces()).toEqual(["Haute"]);
  });

  it("écran partagé : aucun bouton sans enfant choisi", async () => {
    const m = await monter(null, [], { moi: MOI_ECRAN });
    expect(m.filtrer()).toBeNull();
    expect(m.puces()).toEqual([]);
  });

  it.each([false, true])("écran partagé, mode enfants éteint et aucun enfant actif (étroit : %s) : pas de bouton", async (narrow) => {
    const base = instantane({ moi: MOI_ECRAN });
    const sansEnfant = base.membres.map((x) => ({ ...x, archive: x.role === "enfant" }));
    const m = await monter(null, [ticket({ id: "x", statut: "en_cours" })], { moi: MOI_ECRAN, narrow, plus: { membres: sansEnfant } });
    // Le tableau global est affiché (ni sélecteur d'enfant, ni tableau des enfants), sans filtres.
    expect(m.montree("x")).toBe(true);
    expect(m.racine.querySelector("kf-qui-es-tu, kf-vue-enfants")).toBeNull();
    expect(m.filtrer()).toBeNull();
  });

  it.each([false, true])("carte murale (étroite : %s) : ni bouton, ni puce", async (etroit) => {
    const { racine } = await monterCarte({ config: { vue: "globale", mode_enfants: "non" }, tickets: [ticket()], etroit });
    expect(racine.querySelector("kf-filtres, [data-filtrer], .puce-active, .rang-filtrer-mobile")).toBeNull();
  });

  it("carte murale : choix de personnes exclusifs, sans « Sans responsable »", async () => {
    const { carte: c, racine } = await monterCarte({
      config: { vue: "globale", mode_enfants: "non" },
      tickets: [ticket()],
    });
    const barre = racine.querySelector("kf-barre-filtres") as HTMLElement;
    expect(barre).not.toBeNull();
    expect(bouton(barre, "Sans responsable")).toBeUndefined();
    barre.querySelector<HTMLButtonElement>('[aria-label="Parent A"]')?.click();
    await stabiliser(c);
    expect(c["_vue"]).toEqual({ ...vueGlobale(), membres: [PARENT_A] });
    bouton(barre, "Enfants")?.click();
    await stabiliser(c);
    expect(c["_vue"]).toEqual({ ...vueGlobale(), groupe: "enfants" });
    bouton(barre, "Tout le monde")?.click();
    await stabiliser(c);
    expect(c["_vue"]).toEqual(vueGlobale());
  });
});

describe("accessibilité (CA27)", () => {
  it("bureau : aria-expanded et aria-controls ; valeurs pressées dans un groupe nommé", async () => {
    const m = await monter(vueGlobale(), []);
    const statut = m.racine.querySelector("kf-filtres [role=status]");
    expect(statut).not.toBeNull();
    expect(m.filtrer().getAttribute("aria-expanded")).toBe("false");
    await m.ouvrir();
    expect(m.filtrer().getAttribute("aria-expanded")).toBe("true");
    expect(m.racine.getElementById(m.filtrer().getAttribute("aria-controls") ?? "")).not.toBeNull();
    const groupe = m.racine.querySelector('[data-critere="priorite"]');
    expect(groupe?.getAttribute("role")).toBe("group");
    await m.choisir("priorite", "Haute");
    expect(m.choix("priorite", "Haute")?.getAttribute("aria-pressed")).toBe("true");
    expect(m.choix("priorite", "Basse")?.getAttribute("aria-pressed")).toBe("false");
    // Le même élément, présent avant le premier filtre : le changement est annoncé.
    expect(m.racine.querySelector("kf-filtres [role=status]")).toBe(statut);
  });

  it("focus : puce suivante, puis précédente, puis « Filtrer »", async () => {
    const m = await monter(avecFiltres(vueGlobale(), { priorites: ["haute", "normale", "basse"] }), []);
    const actif = () => texte(m.racine.activeElement);
    await m.cliquer(tous(m.racine, ".puce-active")[1]);
    expect(actif()).toBe("Basse");
    await m.cliquer(tous(m.racine, ".puce-active")[1]);
    expect(actif()).toBe("Haute");
    await m.cliquer(tous(m.racine, ".puce-active")[0]);
    expect(m.racine.activeElement).toBe(m.filtrer());
    m.panneau["_vue"] = haute(vueGlobale());
    await stabiliser(m.panneau);
    await m.cliquer(m.racine.querySelector(".tout-effacer"));
    expect(m.racine.activeElement).toBe(m.filtrer());
  });

  it("feuille : Échap, fond et bouton caché la ferment, focus sur « Filtrer »", async () => {
    const m = await monter(vueMesTaches(PARENT_A), [], { narrow: true });
    expect(m.filtrer().getAttribute("aria-haspopup")).toBe("dialog");
    const feuille = () => m.racine.querySelector<HTMLDialogElement>("dialog.feuille-filtres");
    const fermetures = [
      () => feuille()?.dispatchEvent(new Event("cancel", { cancelable: true })),
      () => feuille()?.click(),
      () => feuille()?.querySelector<HTMLButtonElement>(".fermer-invisible")?.click(),
    ];
    for (const fermer of fermetures) {
      await m.ouvrir();
      expect(feuille()?.contains(m.racine.activeElement)).toBe(true);
      fermer();
      await stabiliser(m.panneau);
      expect(feuille()).toBeNull();
      expect(m.racine.activeElement).toBe(m.filtrer());
    }
  });
});
