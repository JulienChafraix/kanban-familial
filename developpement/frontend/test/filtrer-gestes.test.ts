// Lot P3-l : déplacer et créer avec des filtres actifs (CA21 à CA23).
import { afterEach, describe, expect, it } from "vitest";
import type { Instantane, Statut, Ticket } from "../src/api/types.ts";
import { avecFiltres } from "../src/etat/filtres.ts";
import type { Vue } from "../src/etat/vues.ts";
import { vueGlobale, vueMesTaches } from "../src/etat/vues.ts";
import { ENFANT_1, instantane, PARENT_A, PARENT_B, quatreModeles, regle, ticket } from "./outils/donnees.ts";
import { enregistrer, fiche, radio, saisir } from "./outils/fiche.ts";
import { bouton, carte, monterPanneau, nettoyer, stabiliser, texte } from "./outils/monter.ts";

afterEach(nettoyer);

const HAUTE = { priorites: ["haute" as const] };

async function monter(vue: Vue, options: Parameters<typeof instantane>[0] = {}, narrow = false) {
  const i: Instantane = instantane(options);
  const monte = await monterPanneau({ narrow, instantane: i });
  const { panneau, racine, connexion } = monte;
  panneau["_vue"] = vue;
  await stabiliser(panneau);
  return {
    ...monte,
    message: () => texte(racine.querySelector(".notification.info")),
    deposer: async (id: string, statut: Statut, index: number, cartes: string[], onglet = false) => {
      panneau._deposer(id, {
        zone: { id: `:${statut}`, statut, couloir: "", onglet, cartes: cartes.map((c) => ({ id: c, haut: 0, bas: 0 })) },
        index,
      } as never);
      await stabiliser(panneau);
    },
    repondre: async (reponse: unknown) => {
      connexion.resoudre(reponse);
      await stabiliser(panneau);
    },
    agir: async (action: object) => {
      panneau["_agir"](action as never);
      await stabiliser(panneau);
    },
    ouvrir: async (id: string) => {
      panneau._ouvrirTicket(id);
      await stabiliser(panneau);
      return fiche(racine);
    },
  };
}

const t = (id: string, ordre: number, champs: Partial<Ticket> = {}) =>
  ticket({ id, ordre, assignes: [PARENT_A], priorite: "haute", ...champs });

describe("glisser-déposer (CA21, CA22)", () => {
  const tickets = () => [t("a", 1), t("cache", 2, { priorite: "basse" }), t("b", 3), t("x", 10, { statut: "en_cours" }), t("fin", 20, { priorite: "basse" })];

  it("entre deux cartes visibles : le milieu de leurs ordres, une seule commande", async () => {
    const m = await monter(avecFiltres(vueGlobale(), HAUTE), { tickets: tickets() });
    expect(carte(m.racine, "cache")).toBeNull();
    await m.deposer("x", "a_faire", 1, ["a", "b"]);
    expect(m.connexion.commandes()).toEqual([
      { type: "kanban_familial/ticket/deplacer", ticket_id: "x", version: 1, statut: "a_faire", ordre: 2 },
    ]);
  });

  it("après la dernière visible : son ordre + 1 ; zone visible vide : sans ordre", async () => {
    const m = await monter(avecFiltres(vueGlobale(), HAUTE), { tickets: tickets() });
    await m.deposer("x", "a_faire", 2, ["a", "b"]);
    expect(m.connexion.commandes().at(-1)).toMatchObject({ ordre: 4 });
    await m.deposer("a", "fait", 0, []);
    expect(m.connexion.commandes().at(-1)).not.toHaveProperty("ordre");
  });

  it("téléphone, onglet de sa propre colonne : après tous les tickets de la vue, masqués compris", async () => {
    const m = await monter(avecFiltres(vueMesTaches(PARENT_A), HAUTE), { tickets: tickets() }, true);
    await m.deposer("a", "a_faire", 0, [], true);
    expect(m.connexion.commandes()).toEqual([
      { type: "kanban_familial/ticket/deplacer", ticket_id: "a", version: 1, statut: "a_faire", ordre: 21 },
    ]);
  });
});

describe("message « masqué par les filtres » (CA23)", () => {
  const retard = () => t("r", 1, { echeance: { date: "2020-01-01", heure: null } });
  const enRetard = (v = vueGlobale()) => avecFiltres(v, { echeances: ["en_retard"] });
  const fait = (x: Ticket): Ticket => ({ ...x, statut: "fait", fait_le: new Date().toISOString(), version: 2 });

  it("déplacé vers Fait sous « En retard » ; « Tout effacer » efface et rend le focus", async () => {
    const m = await monter(enRetard(), { tickets: [retard()] });
    await m.agir({ type: "deplacer", ticketId: "r", statut: "fait" });
    expect(m.message()).toBe("");
    await m.repondre({ ticket: fait(retard()) });
    expect(m.message()).toBe("Déplacé, mais masqué par les filtres Tout effacer");
    m.racine.querySelector<HTMLButtonElement>(".action-notification")?.click();
    await stabiliser(m.panneau);
    expect(m.panneau["_vue"]).toEqual(vueGlobale());
    expect(carte(m.racine, "r")).not.toBeNull();
    expect(m.racine.activeElement).toBe(m.racine.querySelector("[data-filtrer]"));
  });

  it("changer de vue ou de filtre ferme le message ; un autre événement le garde", async () => {
    for (const suite of [vueMesTaches(PARENT_A), avecFiltres(vueGlobale(), HAUTE)]) {
      const m = await monter(enRetard(), { tickets: [retard()] });
      await m.agir({ type: "deplacer", ticketId: "r", statut: "fait" });
      await m.repondre({ ticket: fait(retard()) });
      m.panneau.requestUpdate();
      await stabiliser(m.panneau);
      expect(m.message()).toContain("masqué par les filtres");
      await m.agir({ type: "vue", vue: suite });
      expect(m.message()).toBe("");
      expect(m.panneau["_vue"]).toEqual(suite);
      nettoyer();
    }
  });

  it("motif d'attente validé : déplacé", async () => {
    const m = await monter({ ...vueGlobale(), recherche: "relancer" }, { tickets: [t("r", 1, { titre: "À relancer" })] });
    await m.agir({ type: "deplacer", ticketId: "r", statut: "en_attente" });
    m.panneau["_validerAttente"]({ motif: "x", relance_le: null });
    await stabiliser(m.panneau);
    await m.repondre({ ticket: t("r", 1, { titre: "Renommé entre-temps", statut: "en_attente", version: 2 }) });
    expect(m.message()).toContain("Déplacé, mais masqué par les filtres");
  });

  it("aucun message : ticket encore visible, refus du serveur, sans filtre", async () => {
    const visible = await monter(avecFiltres(vueGlobale(), HAUTE), { tickets: [retard()] });
    await visible.agir({ type: "deplacer", ticketId: "r", statut: "fait" });
    await visible.repondre({ ticket: fait(retard()) });
    expect(visible.message()).toBe("");
    nettoyer();
    const refus = await monter(enRetard(), { tickets: [retard()] });
    await refus.agir({ type: "deplacer", ticketId: "r", statut: "fait" });
    refus.connexion.rejeter({ code: "version_perimee", message: "x" });
    await stabiliser(refus.panneau);
    expect(refus.message()).toBe("");
  });

  it("refus du serveur alors qu'un événement a masqué le ticket pendant l'envoi : aucun message", async () => {
    const m = await monter(avecFiltres(vueGlobale(), HAUTE), { tickets: [t("r", 1)] });
    await m.agir({ type: "deplacer", ticketId: "r", statut: "en_cours" });
    m.connexion.emettreInstantane(instantane({ tickets: [t("r", 1, { priorite: "basse", version: 2 })] }));
    await stabiliser(m.panneau);
    m.connexion.rejeter({ code: "version_perimee", message: "x" });
    await stabiliser(m.panneau);
    expect(carte(m.racine, "r")).toBeNull();
    expect(m.racine.querySelector(".notification")).not.toBeNull();
    expect(m.message()).toBe("");
  });

  it("idée validée depuis l'écran « À valider », où les filtres ne se voient pas : aucun message", async () => {
    const idee = (champs: Partial<Ticket> = {}) => ticket({ id: "i", statut: "idee", cree_par: ENFANT_1, ...champs });
    const m = await monter(avecFiltres(vueGlobale(), HAUTE), { tickets: [idee()] });
    m.panneau._ouvrirEcranEnfant({ type: "a-valider" });
    await stabiliser(m.panneau);
    expect(m.racine.querySelector("kf-idees-a-valider")).not.toBeNull();
    expect(m.racine.querySelector("[data-filtrer]")).toBeNull();
    await m.agir({ type: "valider", ticketId: "i" });
    await m.repondre({ ticket: idee({ statut: "a_faire", version: 2 }) });
    expect(m.message()).toBe("");
  });

  it("jamais en mode enfants", async () => {
    const m = await monter(enRetard(), { tickets: [retard()] });
    m.panneau._basculerModeEnfants();
    await stabiliser(m.panneau);
    await m.agir({ type: "deplacer", ticketId: "r", statut: "fait" });
    await m.repondre({ ticket: fait(retard()) });
    expect(m.message()).toBe("");
  });

  it("prendre, rendre et valider : « C'est fait, mais… »", async () => {
    const libre = ticket({ id: "g", groupe: "parents" });
    const sans = avecFiltres({ ...vueGlobale(), membres: [PARENT_B] }, {});
    for (const [type, avant, apres] of [
      ["rendre", { ...libre, assignes: [PARENT_A], pris_par: PARENT_A }, { ...libre, groupe: "enfants", version: 2 }],
      ["prendre", libre, { ...libre, assignes: [PARENT_A], pris_par: PARENT_A, version: 2 }],
      ["valider", ticket({ id: "g", statut: "idee", cree_par: PARENT_B }), ticket({ id: "g", statut: "a_faire", cree_par: PARENT_B, version: 2 })],
    ] as const) {
      const m = await monter(sans, { tickets: [avant as Ticket] });
      await m.agir({ type, ticketId: "g" });
      await m.repondre({ ticket: apres });
      expect(m.message(), type).toContain("C'est fait, mais le ticket est masqué par les filtres");
      nettoyer();
    }
  });

  async function creer(vue: Vue, champs: Partial<Ticket> = {}, tickets: Ticket[] = []) {
    const m = await monter(vue, { tickets });
    m.panneau._ouvrirCreation("a_faire");
    await stabiliser(m.panneau);
    saisir(fiche(m.racine).querySelector("input[name=titre]"), "Nouveau");
    enregistrer(m.racine);
    await stabiliser(m.panneau);
    return { ...m, nouveau: ticket({ id: "neuf", titre: "Nouveau", ...champs }) };
  }

  it("créé : le message attend la fermeture de la fiche", async () => {
    const m = await creer(avecFiltres(vueGlobale(), HAUTE));
    expect(m.message()).toBe("");
    await m.repondre({ ticket: m.nouveau });
    expect(m.racine.querySelector("kf-fiche")).toBeNull();
    expect(m.message()).toBe("Créé, mais masqué par les filtres Tout effacer");
  });

  it("créé visible, ou hors de la vue même sans filtre : aucun message", async () => {
    const visible = await creer(avecFiltres(vueGlobale(), HAUTE), { priorite: "haute" });
    await visible.repondre({ ticket: visible.nouveau });
    expect(visible.message()).toBe("");
    nettoyer();
    const ailleurs = await creer(avecFiltres(vueMesTaches(PARENT_A), HAUTE), { assignes: [PARENT_B] });
    await ailleurs.repondre({ ticket: ailleurs.nouveau });
    expect(ailleurs.message()).toBe("");
  });

  it("fiche fermée avant la réponse : le message vient à la réponse", async () => {
    const m = await creer(avecFiltres(vueGlobale(), HAUTE));
    m.panneau["_fermerFiche"](m.panneau._fiche as never);
    await stabiliser(m.panneau);
    expect(m.message()).toBe("");
    await m.repondre({ ticket: m.nouveau });
    expect(m.message()).toContain("Créé, mais masqué");
  });

  it("une autre fiche ouverte entre-temps : le message attend sa fermeture", async () => {
    const m = await creer(avecFiltres(vueGlobale(), HAUTE));
    m.panneau["_fermerFiche"](m.panneau._fiche as never);
    await stabiliser(m.panneau);
    m.panneau._ouvrirCreation("a_faire");
    await stabiliser(m.panneau);
    await m.repondre({ ticket: m.nouveau });
    expect(m.message()).toBe("");
    m.panneau["_fermerFiche"](m.panneau._fiche as never);
    await stabiliser(m.panneau);
    expect(m.message()).toContain("Créé, mais masqué");
  });

  it.each([
    ["visible", "haute", "Créé, mais masqué par les filtres Tout effacer"],
    ["masqué aussi", "basse", "Créé, mais masqué par les filtres. Enregistré, mais masqué par les filtres Tout effacer"],
  ] as const)("une autre fiche enregistrée entre-temps, son ticket %s : le premier n'est pas oublié", async (_cas, priorite, attendu) => {
    const m = await creer(avecFiltres(vueGlobale(), HAUTE), {}, [t("r", 1)]);
    m.panneau["_fermerFiche"](m.panneau._fiche as never);
    await stabiliser(m.panneau);
    const f = await m.ouvrir("r");
    await m.repondre({ ticket: m.nouveau });
    saisir(f.querySelector("input[name=titre]"), "Autre titre");
    await stabiliser(m.panneau);
    enregistrer(m.racine);
    await stabiliser(m.panneau);
    expect(m.message()).toBe("");
    await m.repondre({ ticket: t("r", 1, { titre: "Autre titre", priorite, version: 2 }) });
    expect(m.racine.querySelector("kf-fiche")).toBeNull();
    expect(m.message()).toBe(attendu);
  });

  it("enregistré : le ticket sort des filtres, focus sur « Filtrer »", async () => {
    const m = await monter(avecFiltres(vueGlobale(), HAUTE), { tickets: [t("r", 1)] });
    const f = await m.ouvrir("r");
    radio(f, "kf-fiche-lbl-priorite", "basse").click();
    await stabiliser(m.panneau);
    enregistrer(m.racine);
    await stabiliser(m.panneau);
    await m.repondre({ ticket: t("r", 1, { priorite: "basse", version: 2 }) });
    expect(m.message()).toBe("Enregistré, mais masqué par les filtres Tout effacer");
    expect(m.racine.activeElement).toBe(m.racine.querySelector("[data-filtrer]"));
  });

  it("enregistré, mais déjà masqué avant (lien direct) : aucun message", async () => {
    const m = await monter(avecFiltres(vueGlobale(), HAUTE), { tickets: [t("r", 1, { priorite: "basse" })] });
    const f = await m.ouvrir("r");
    saisir(f.querySelector("input[name=titre]"), "Autre titre");
    enregistrer(m.racine);
    await stabiliser(m.panneau);
    await m.repondre({ ticket: t("r", 1, { titre: "Autre titre", priorite: "basse", version: 2 }) });
    expect(m.message()).toBe("");
  });

  it("modification puis validation d'une idée : un seul message, « Enregistré »", async () => {
    const idee = (champs: Partial<Ticket> = {}) => ticket({ id: "i", titre: "Cabane", statut: "idee", cree_par: ENFANT_1, ...champs });
    const m = await monter({ ...vueGlobale(), recherche: "cabane" }, { tickets: [idee()] });
    const f = await m.ouvrir("i");
    saisir(f.querySelector("input[name=titre]"), "Grande hutte");
    await stabiliser(m.panneau);
    bouton(f, "Valider")?.click();
    await stabiliser(m.panneau);
    await m.repondre({ ticket: idee({ titre: "Grande hutte", version: 2 }) });
    expect(m.message()).toBe("");
    await m.repondre({ ticket: idee({ titre: "Grande hutte", statut: "a_faire", version: 3 }) });
    expect(m.message()).toContain("Enregistré, mais masqué par les filtres");
  });

  it("tâche récurrente : message si sa carte est née ; les erreurs passent à la fiche", async () => {
    const m = await monter(avecFiltres(vueGlobale(), HAUTE));
    m.panneau._ouvrirCreation("a_faire");
    await stabiliser(m.panneau);
    const demande = m.panneau._fiche as never;
    const api = m.panneau["_apiFiche"]();
    const sansCarte = api.creerRecurrence({});
    await m.repondre({ recurrence: regle(), ticket: null });
    expect(await sansCarte).toMatchObject({ ticket: null });
    const echec = api.modifierRecurrence("poubelles", 1, {});
    m.connexion.rejeter({ code: "refus", message: "x" });
    await expect(echec).rejects.toBeTruthy();
    const avecCarte = api.modifierRecurrence("poubelles", 1, {});
    await m.repondre({ recurrence: regle(), ticket: ticket({ id: "nee" }) });
    expect((await avecCarte).ticket?.id).toBe("nee");
    m.panneau["_fermerFiche"](demande);
    await stabiliser(m.panneau);
    expect(m.message()).toContain("Créé, mais masqué");
  });

  it("modèle appliqué : la phrase s'ajoute, « Annuler » reste", async () => {
    for (const [priorites, phrase] of [
      [["basse"], "2 sont masqués par les filtres."],
      [["basse", "haute"], "Masqué par les filtres."],
      [["haute", "normale"], null],
    ] as const) {
      const m = await monter(avecFiltres(vueGlobale(), { priorites: [...priorites] }), { modeles: quatreModeles() });
      const envoi = m.panneau.appliquerModele("linge");
      await stabiliser(m.panneau);
      const tickets = [ticket({ id: "m1", assignes: [ENFANT_1], priorite: "haute" }), ticket({ id: "m2" })];
      if (priorites.length === 1) tickets[0].priorite = "normale";
      await m.repondre({ tickets, ticket_ids: ["m1", "m2"], membres_sautes: [], message: "x" });
      await envoi;
      expect(texte(m.racine.querySelector(".action-notification"))).toBe("Annuler");
      if (phrase) expect(m.message()).toContain(phrase);
      else expect(m.message()).not.toContain("filtres");
      nettoyer();
    }
  });
});
