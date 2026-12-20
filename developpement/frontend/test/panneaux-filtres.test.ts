// P3-m et P3-l ensemble : panneaux réduits et filtres actifs, au bureau et au téléphone.
import { afterEach, describe, expect, it } from "vitest";
import type { Statut, Ticket } from "../src/api/types.ts";
import { STATUTS } from "../src/api/types.ts";
import { avecFiltres } from "../src/etat/filtres.ts";
import { CLE_PANNEAUX } from "../src/etat/panneaux.ts";
import type { Vue } from "../src/etat/vues.ts";
import { vueGlobale, vueMesTaches, vueProjet } from "../src/etat/vues.ts";
import { stylesFiltres } from "../src/theme-filtres.ts";
import { stylesPanneaux } from "../src/theme-panneaux.ts";
import { ENFANT_1, ENFANT_2, instantane, membres, PARENT_A, ticket } from "./outils/donnees.ts";
import { enregistrer, fiche, radio } from "./outils/fiche.ts";
import { glisserSouris, placerTableau } from "./outils/glisser.ts";
import { monterCarte } from "./outils/monter-carte.ts";
import { bouton, carte, monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

const haute = (vue: Vue) => avecFiltres(vue, { priorites: ["haute"] });
const t = (id: string, champs: Partial<Ticket> = {}) =>
  ticket({ id, titre: id, assignes: [PARENT_A], priorite: "haute", ...champs });

async function monter(
  vue: Vue,
  tickets: Ticket[],
  options: { narrow?: boolean; langue?: string } = {},
) {
  const monte = await monterPanneau({
    ...options,
    instantane: instantane({
      tickets,
      membres: membres().map((m) => (m.role === "enfant" ? { ...m, coups_de_main_a_verifier: true } : m)),
    }),
  });
  const { panneau, racine } = monte;
  const voir = async (v: Vue) => {
    panneau["_vue"] = v;
    await stabiliser(panneau);
  };
  await voir(vue);
  const replier = (id: string) => racine.querySelector(`[data-replier="${id}"]`) as HTMLButtonElement;
  const ouvert = (id: string) => replier(id).getAttribute("aria-expanded") === "true";
  const basculer = async (...ids: string[]) => {
    for (const id of ids) {
      replier(id).click();
      await stabiliser(panneau);
    }
  };
  const filtrer = () => racine.querySelector("[data-filtrer]") as HTMLButtonElement;
  const message = () => texte(racine.querySelector(".notification.info"));
  /** Glisse une carte vers le centre d'une colonne, ouverte ou réduite. */
  const glisser = async (id: string, statut: Statut) => {
    const centres = placerTableau(racine);
    const el = carte(racine, id) as HTMLElement;
    const r = el.getBoundingClientRect();
    glisserSouris(el, { x: r.left + 90, y: r.top + 30 }, centres[`:${statut}`]!);
    await stabiliser(panneau);
  };
  const repondre = async (reponse: Ticket) => {
    monte.connexion.resoudre({ ticket: reponse });
    await stabiliser(panneau);
  };
  const ouvrirFiche = async (id: string) => {
    panneau._ouvrirTicket(id);
    await stabiliser(panneau);
  };
  const fermerFiche = async () => {
    panneau["_fermerFiche"](panneau["_fiche"]!);
    await stabiliser(panneau);
  };
  return {
    ...monte, voir, replier, ouvert, basculer, filtrer, message, glisser, repondre, ouvrirFiche, fermerFiche,
  };
}

describe("le nombre d'un panneau réduit suit les filtres", () => {
  it("colonne : le même nombre qu'ouverte, celui des tickets filtrés", async () => {
    const tickets = [t("h1"), t("h2"), t("n1", { priorite: "normale" }), t("n2", { statut: "en_cours", priorite: "normale" })];
    const m = await monter(haute(vueGlobale()), tickets);
    const nombres = () => STATUTS.map((s) => texte(m.racine.querySelector(`.colonne[data-statut="${s}"] .nombre`)));
    const ouvertes = nombres();
    expect(ouvertes).toEqual(STATUTS.map((s) => (s === "a_faire" ? "2" : "0")));
    await m.basculer(...STATUTS.map((s) => `colonne:${s}`));
    expect(nombres()).toEqual(ouvertes);
    expect(m.replier("colonne:a_faire").title).toBe("Ouvrir la colonne À faire, 2 tickets");
    // Le compteur de « Filtrer » compte toujours les tâches des colonnes réduites.
    expect(texte(m.racine.querySelector("kf-filtres .compteur"))).toBe("2 tâches sur 4");
    // Sans filtre, sans rien rouvrir : tous les tickets.
    await m.voir(vueGlobale());
    expect(texte(m.replier("colonne:a_faire"))).toBe("À faire 3");
    expect(texte(m.replier("colonne:en_cours"))).toBe("En cours 1");
  });

  it("couloir : les mêmes nombres que ses cellules ouvertes", async () => {
    const e = (id: string, champs: Partial<Ticket> = {}) => t(id, { assignes: [ENFANT_1], ...champs });
    const m = await monter(haute({ ...vueProjet("maison"), regroupement: "personne" }), [
      e("h1"),
      e("h2"),
      e("n1", { priorite: "normale" }),
      e("n2", { priorite: "normale", statut: "en_cours" }),
      e("h3", { statut: "en_attente", attente: { motif: "x", depuis: "2026-01-01", relance_le: null } } as Partial<Ticket>),
    ]);
    const id = `couloir:projet:membre:${ENFANT_1}`;
    const couloir = () => m.replier(id).closest(".couloir") as HTMLElement;
    const cartes = STATUTS.map(
      (s) => tous(couloir(), `[data-zone="membre:${ENFANT_1}:${s}"] [data-carte]`).length,
    );
    expect(cartes.reduce((a, b) => a + b)).toBe(3);
    await m.basculer(id);
    expect(tous(couloir(), '.compte-couloir > [aria-hidden="true"]').map(texte)).toEqual(cartes.map((n) => String(n || "–")));
  });
});

describe("déposer dans une colonne réduite, filtres actifs", () => {
  it("sans ordre : le serveur place la carte en fin de colonne, derrière les cartes masquées", async () => {
    const m = await monter(haute(vueGlobale()), [
      t("x"),
      t("visible", { statut: "en_cours", ordre: 5 }),
      t("cachee", { statut: "en_cours", ordre: 50, priorite: "basse" }),
    ]);
    await m.basculer("colonne:en_cours");
    expect(texte(m.replier("colonne:en_cours"))).toContain("1");
    await m.glisser("x", "en_cours");
    expect(m.connexion.commandes()).toEqual([
      { type: "kanban_familial/ticket/deplacer", ticket_id: "x", version: 1, statut: "en_cours" },
    ]);
    // Réponse du serveur : après la carte masquée. Elle passe les filtres : aucun message.
    await m.repondre(t("x", { statut: "en_cours", ordre: 51, version: 2 }));
    expect(m.message()).toBe("");
    expect(m.ouvert("colonne:en_cours")).toBe(false);
    await m.basculer("colonne:en_cours");
    await m.voir(vueGlobale());
    expect(tous(m.racine, '[data-zone=":en_cours"] [data-carte]').map((c) => c.dataset.ticket)).toEqual([
      "visible", "cachee", "x",
    ]);
  });

  it("la carte ne passe plus les filtres : le message, « Tout effacer », la colonne reste réduite", async () => {
    const retard = t("x", { echeance: { date: "2020-01-01", heure: null } });
    const m = await monter(avecFiltres(vueGlobale(), { echeances: ["en_retard"] }), [retard]);
    await m.basculer("colonne:fait");
    await m.glisser("x", "fait");
    await m.repondre({ ...retard, statut: "fait", fait_le: new Date().toISOString(), version: 2 });
    expect(m.message()).toBe("Déplacé, mais masqué par les filtres Tout effacer");
    expect(texte(m.replier("colonne:fait"))).toBe("Fait 0");
    m.racine.querySelector<HTMLButtonElement>(".action-notification")?.click();
    await stabiliser(m.panneau);
    expect(texte(m.replier("colonne:fait"))).toBe("Fait 1");
    expect(m.ouvert("colonne:fait")).toBe(false);
    expect(m.racine.activeElement).toBe(m.filtrer());
  });

  it("« En attente » : le motif d'abord, puis le message si la carte est masquée", async () => {
    const m = await monter({ ...vueGlobale(), recherche: "relancer" }, [t("x", { titre: "À relancer" })]);
    await m.basculer("colonne:en_attente");
    await m.glisser("x", "en_attente");
    expect(m.racine.querySelector("kf-dialogue-attente")).not.toBeNull();
    expect(m.connexion.commandes()).toEqual([]);
    m.panneau["_validerAttente"]({ motif: "le devis", relance_le: null });
    await stabiliser(m.panneau);
    expect(m.connexion.commandes()).toHaveLength(1);
    expect(m.connexion.commandes()[0]).toMatchObject({ statut: "en_attente", ticket_id: "x" });
    expect(m.connexion.commandes()[0]).not.toHaveProperty("ordre");
    await m.repondre(t("x", { titre: "Renommé entre-temps", statut: "en_attente", version: 2 }));
    expect(m.message()).toBe("Déplacé, mais masqué par les filtres Tout effacer");
  });
});

describe("« Mes tâches » : blocs réduits et filtres", () => {
  const idee = () => ticket({ id: "idee", titre: "Cabane", statut: "idee", cree_par: ENFANT_1 });
  const coup = () =>
    ticket({
      id: "table",
      titre: "Mettre la table",
      statut: "fait",
      assignes: [ENFANT_2],
      fait_le: new Date().toISOString(),
      verification: { etat: "a_verifier", id: "v1", enfants: [ENFANT_2], depuis: "2026-12-19T10:00:00+00:00" },
    });
  const tickets = () => [
    idee(),
    coup(),
    ticket({ id: "g1", titre: "Urgent", groupe: "parents", priorite: "haute" }),
    ticket({ id: "g2", titre: "Tranquille", groupe: "parents" }),
    t("mien"),
  ];
  const suit = (a: Element, b: Element) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

  it("téléphone : « Mes tâches », « Filtrer » et les puces restent sous les blocs réduits", async () => {
    const m = await monter(haute(vueMesTaches(PARENT_A)), tickets(), { narrow: true });
    expect([m.ouvert("a-verifier"), m.ouvert("a-valider")]).toEqual([false, false]);
    const ordre = () =>
      [
        '[data-replier="a-verifier"]',
        '[data-replier="a-valider"]',
        '[data-replier="prendre:parents"]',
        ".titre-mes-taches h2",
        "[data-filtrer]",
        ".puce-active",
        ".onglets-colonnes",
      ].map((s) => m.racine.querySelector(s) as Element);
    const verifier = () => {
      const els = ordre();
      els.slice(1).forEach((el, i) => expect(suit(els[i]!, el)).toBe(true));
      // Ni le titre ni les filtres ne sont dans un contenu que le repli cache.
      expect(m.filtrer().closest(".contenu-repliable, [hidden]")).toBeNull();
    };
    verifier();
    await m.basculer("a-verifier", "a-valider", "prendre:parents");
    verifier();
  });

  it.each([true, false])("« À prendre » réduit suit les filtres ; « À vérifier » et « À valider », non (étroit : %s)", async (narrow) => {
    const m = await monter(vueMesTaches(PARENT_A), tickets(), { narrow });
    if (!narrow) await m.basculer("a-verifier", "a-valider");
    await m.basculer("prendre:parents");
    const nombre = (id: string) => texte(m.replier(id).querySelector(".nombre"));
    const nombres = () => ["a-verifier", "a-valider", "prendre:parents"].map(nombre);
    expect(nombres()).toEqual(["1", "1", "2"]);
    await m.voir(haute(vueMesTaches(PARENT_A)));
    expect(nombres()).toEqual(["1", "1", "1"]);
    expect(m.ouvert("prendre:parents")).toBe(false);
    // Plus rien à prendre avec ce filtre : le bloc disparaît, puis revient réduit.
    await m.voir(avecFiltres(vueMesTaches(PARENT_A), { priorites: ["basse"] }));
    expect(m.replier("prendre:parents")).toBeNull();
    expect([nombre("a-verifier"), nombre("a-valider")]).toEqual(["1", "1"]);
    await m.voir(vueMesTaches(PARENT_A));
    expect(m.ouvert("prendre:parents")).toBe(false);
  });

  it("pluriels des deux lots, en français et en anglais", async () => {
    for (const [langue, colonne, compteur] of [
      ["fr", "Ouvrir la colonne À faire, 1 ticket", "1 tâche sur 3"],
      ["en", "Expand the To do column, 1 task", "1 of 3 tasks"],
    ] as const) {
      const m = await monter(haute(vueGlobale()), [t("h"), t("a", { priorite: "basse" }), t("b", { priorite: "basse" })], { langue });
      await m.basculer("colonne:a_faire");
      expect(m.replier("colonne:a_faire").title).toBe(colonne);
      expect(texte(m.racine.querySelector("kf-filtres .compteur"))).toBe(compteur);
      nettoyer();
    }
  });
});

describe("les replis survivent aux filtres", () => {
  it("filtre posé, retiré, tout effacé : les mêmes panneaux réduits, la mémoire inchangée", async () => {
    const m = await monter(vueGlobale(), [t("a"), t("b", { priorite: "basse" })]);
    await m.basculer("colonne:fait", "colonne:a_faire");
    const memoire = localStorage.getItem(CLE_PANNEAUX);
    const reduites = () => tous(m.racine, ".colonne.reduite").map((c) => c.dataset.statut);
    m.filtrer().click();
    await stabiliser(m.panneau);
    const choix = m.racine.querySelector('[data-critere="priorite"] [data-valeur="haute"]') as HTMLButtonElement;
    for (const geste of [
      () => choix.click(),
      () => m.racine.querySelector<HTMLButtonElement>(".puce-active")?.click(),
      () => choix.click(),
      () => bouton(m.racine, "Tout effacer")?.click(),
    ]) {
      geste();
      await stabiliser(m.panneau);
      expect(reduites()).toEqual(["a_faire", "fait"]);
    }
    expect(m.panneau["_vue"]).toEqual(vueGlobale());
    // Réduire une colonne ne ferme ni le panneau des filtres, ni ne change la vue.
    await m.basculer("colonne:idee");
    expect(m.racine.querySelector(".panneau-filtres")).not.toBeNull();
    await m.basculer("colonne:idee");
    expect(JSON.parse(localStorage.getItem(CLE_PANNEAUX) ?? "")).toMatchObject({
      choix: (JSON.parse(memoire ?? "") as { choix: object }).choix,
    });
    expect(m.connexion.commandes()).toEqual([]);
  });
});

describe("focus à la fermeture d'une fiche", () => {
  it("la carte si elle est affichée, filtres actifs et autre colonne réduite", async () => {
    const m = await monter(haute(vueGlobale()), [t("a")]);
    await m.basculer("colonne:fait");
    await m.ouvrirFiche("a");
    await m.fermerFiche();
    expect(m.racine.activeElement).toBe(carte(m.racine, "a"));
  });

  it("colonne réduite, carte retenue par les filtres : le bouton de la colonne, pas « Filtrer »", async () => {
    const m = await monter(haute(vueGlobale()), [t("a")]);
    await m.ouvrirFiche("a");
    await m.basculer("colonne:a_faire");
    await m.fermerFiche();
    expect(m.racine.activeElement).toBe(m.replier("colonne:a_faire"));
  });

  it("colonne réduite et carte masquée : « Filtrer », ouvrir la colonne ne la montrerait pas", async () => {
    const m = await monter(haute(vueGlobale()), [t("a")]);
    await m.ouvrirFiche("a");
    await m.basculer("colonne:a_faire");
    radio(fiche(m.racine), "kf-fiche-lbl-priorite", "basse").click();
    await stabiliser(m.panneau);
    enregistrer(m.racine);
    await stabiliser(m.panneau);
    await m.repondre(t("a", { priorite: "basse", version: 2 }));
    expect(m.message()).toBe("Enregistré, mais masqué par les filtres Tout effacer");
    expect(m.racine.activeElement).toBe(m.filtrer());
  });

  it("téléphone, « À prendre » réduit entre-temps : son bouton, pas la carte cachée", async () => {
    const m = await monter(vueMesTaches(PARENT_A), [ticket({ id: "g", titre: "Arroser", groupe: "parents" })], { narrow: true });
    await m.ouvrirFiche("g");
    await m.basculer("prendre:parents");
    await m.fermerFiche();
    expect(m.racine.activeElement).toBe(m.replier("prendre:parents"));
  });
});

describe("ni filtre ni repli là où ils ne sont pas prévus", () => {
  const AUCUN = "[data-filtrer], kf-filtres .puce-active, [data-replier], .reduite, .reduit, .contenu-repliable";

  it("mode enfants : tout est affiché ; au retour, filtres et replis sont là", async () => {
    const m = await monter(haute(vueGlobale()), [t("e", { titre: "Mettre la table", assignes: [ENFANT_1], priorite: "basse" })]);
    await m.basculer("colonne:a_faire");
    m.panneau._basculerModeEnfants();
    await stabiliser(m.panneau);
    expect(m.racine.querySelector(AUCUN)).toBeNull();
    expect(m.racine.textContent).toContain("Mettre la table");
    m.panneau._basculerModeEnfants();
    await stabiliser(m.panneau);
    expect(texte(m.racine.querySelector(".puce-active"))).toBe("Haute");
    expect(m.ouvert("colonne:a_faire")).toBe(false);
  });

  it.each([false, true])("carte murale (étroite : %s) : les choix du panneau ne comptent pas", async (etroit) => {
    localStorage.setItem(CLE_PANNEAUX, JSON.stringify({ v: 1, choix: { "colonne:a_faire": false, "prendre:parents": false } }));
    const { racine } = await monterCarte({ config: { vue: "globale", mode_enfants: "non" }, tickets: [t("a")], etroit });
    expect(racine.querySelector("kf-colonne, kf-mobile")).not.toBeNull();
    expect(racine.querySelector(AUCUN)).toBeNull();
  });
});

describe("feuilles de styles", () => {
  it("les deux lots ne redéfinissent pas les mêmes classes", () => {
    const classes = (css: string) =>
      new Set(css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\{[^{}]*\}/g, " ").match(/\.[a-z][a-z0-9-]*/g));
    const panneaux = classes(stylesPanneaux.cssText);
    expect(panneaux.size).toBeGreaterThan(10);
    expect([...classes(stylesFiltres.cssText)].filter((c) => panneaux.has(c))).toEqual([]);
  });
});
