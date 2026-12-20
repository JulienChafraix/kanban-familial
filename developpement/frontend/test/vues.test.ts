// CA22 à CA24, CA27 : filtres, couloirs, blocs « À prendre », faits masqués.
import { afterEach, describe, expect, it } from "vitest";
import type { Ticket } from "../src/api/types.ts";
import { acteurEffectif } from "../src/etat/droits.ts";
import { depuisInstantane } from "../src/etat/tableau.ts";
import {
  badgeEnCours,
  blocsAPrendre,
  concerne,
  couloirsParPersonne,
  couloirsParProjet,
  estMesTaches,
  filtrer,
  libelleCompteur,
  normaliser,
  statsProjet,
  ticketsOuverts,
  ticketsVisibles,
  vueGlobale,
  vueGroupe,
  vueMesTaches,
  vueProjet,
} from "../src/etat/vues.ts";
import { ENFANT_1, ENFANT_2, instantane, MOI_PARENT, PARENT_A, PARENT_B, REGLAGES, ticket } from "./outils/donnees.ts";
import { bouton, monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

const MAINTENANT = new Date("2026-11-28T12:00:00");
const ilYA = (jours: number) => new Date(MAINTENANT.getTime() - jours * 86400000).toISOString();

const etat = (tickets: Ticket[], reglages = {}) => depuisInstantane(instantane({ tickets, reglages }));
const ids = (tickets: Ticket[]) => tickets.map((t) => t.id).sort();

describe("filtres", () => {
  const a = ticket({ id: "a", projet: "maison", assignes: [PARENT_A] });
  const b = ticket({ id: "b", projet: "ecole", assignes: [ENFANT_1] });
  const groupe = ticket({ id: "g", projet: "quotidien", groupe: "enfants" });
  const ideeEnfant = ticket({ id: "i", statut: "idee", cree_par: ENFANT_2, projet: "vacances" });
  const sans = ticket({ id: "s", projet: "maison" });
  const e = etat([a, b, groupe, ideeEnfant, sans]);

  it("par projet", () => {
    expect(ids(filtrer(e, { ...vueGlobale(), projets: ["maison"] }, MAINTENANT))).toEqual(["a", "s"]);
  });

  it("par personne : assigné, ticket de groupe à prendre, idée de l'auteur", () => {
    expect(ids(filtrer(e, { ...vueGlobale(), membres: [ENFANT_1] }, MAINTENANT))).toEqual(["b", "g"]);
    expect(ids(filtrer(e, { ...vueGlobale(), membres: [ENFANT_2] }, MAINTENANT))).toEqual(["g", "i"]);
    expect(ids(filtrer(e, { ...vueGlobale(), membres: [PARENT_A, ENFANT_1] }, MAINTENANT))).toEqual([
      "a",
      "b",
      "g",
    ]);
    expect(concerne(groupe, new Set([PARENT_B]), e)).toBe(false);
  });

  it("par groupe : ses membres et les tickets du groupe, même vide", () => {
    expect(ids(filtrer(e, { ...vueGlobale(), groupe: "enfants" }, MAINTENANT))).toEqual(["b", "g", "i"]);
    const vide = depuisInstantane(
      instantane({
        tickets: [ticket({ id: "x", groupe: "vide" })],
        groupes: [{ id: "vide", nom: "Vide", regle_auto: null, membres: [], archive: false }],
      }),
    );
    expect(ids(filtrer(vide, { ...vueGlobale(), groupe: "vide" }, MAINTENANT))).toEqual(["x"]);
  });

  it("recherche sans tenir compte de la casse ni des accents", () => {
    const r = etat([
      ticket({ id: "1", titre: "Préparer l'Été" }),
      ticket({ id: "2", titre: "Autre", etiquettes: ["École"] }),
      ticket({ id: "3", titre: "Rien" }),
    ]);
    expect(ids(filtrer(r, { ...vueGlobale(), recherche: "ete" }, MAINTENANT))).toEqual(["1"]);
    expect(ids(filtrer(r, { ...vueGlobale(), recherche: "ÉTÉ" }, MAINTENANT))).toEqual(["1"]);
    expect(ids(filtrer(r, { ...vueGlobale(), recherche: "ecole" }, MAINTENANT))).toEqual(["2"]);
    expect(normaliser("  Ça Évolue ")).toBe("ca evolue");
    // La recherche ne s'applique qu'à la vue globale.
    expect(filtrer(r, { ...vueProjet(null), recherche: "ete" }, MAINTENANT)).toHaveLength(3);
  });
});

describe("faits masqués (CA27)", () => {
  const recent = ticket({ id: "r", statut: "fait", fait_le: ilYA(3) });
  const ancien = ticket({ id: "o", statut: "fait", fait_le: ilYA(20) });
  const sansDate = ticket({ id: "n", statut: "fait", fait_le: null });

  it("masque les faits de plus de N jours", () => {
    expect(ids(ticketsVisibles(etat([recent, ancien, sansDate]), MAINTENANT))).toEqual(["n", "r"]);
    expect(ids(ticketsVisibles(etat([recent, ancien], { archiver_fait_apres_jours: 2 }), MAINTENANT))).toEqual(
      [],
    );
  });

  it("garde tous les faits si archiver_fait est faux", () => {
    expect(ids(ticketsVisibles(etat([recent, ancien], { archiver_fait: false }), MAINTENANT))).toEqual([
      "o",
      "r",
    ]);
  });

  it("compteur", () => {
    expect(libelleCompteur(16, REGLAGES)).toBe("16 tickets · Fait : 14 derniers jours");
    expect(libelleCompteur(1, { ...REGLAGES, archiver_fait: false })).toBe("1 ticket · Fait : tous");
  });

  it("le masquage est recalculé toutes les 5 minutes", async () => {
    const { vi } = await import("vitest");
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const juste = ticket({ statut: "fait", fait_le: new Date(Date.now() - 14 * 86400000 + 60000).toISOString() });
      const { panneau, racine } = await monterPanneau({ instantane: instantane({ tickets: [juste] }) });
      panneau["_vue"] = vueGlobale();
      await stabiliser(panneau);
      expect(racine.querySelector(`[data-ticket="${juste.id}"]`)).not.toBeNull();
      vi.advanceTimersByTime(5 * 60 * 1000);
      await stabiliser(panneau);
      expect(racine.querySelector(`[data-ticket="${juste.id}"]`)).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("couloirs", () => {
  const deux = ticket({ id: "d", assignes: [PARENT_A, ENFANT_1], projet: "vacances" });
  const groupe = ticket({ id: "g", groupe: "enfants", projet: "vacances" });
  const ideeA = ticket({ id: "i", statut: "idee", cree_par: ENFANT_2, projet: "maison" });
  const sans = ticket({ id: "s", projet: "maison" });
  const inconnu = ticket({ id: "u", assignes: ["fantome"], projet: "inexistant" });
  const archive = ticket({ id: "z", projet: "ancien" });
  const e = depuisInstantane(
    instantane({
      tickets: [deux, groupe, ideeA, sans, inconnu, archive],
      projets: [
        ...instantane().projets,
        { id: "ancien", nom: "Ancien", icone: "mdi:archive", couleur: "#888888", archive: true, nature_par_defaut: "coup_de_main" },
      ],
    }),
  );
  const tickets = [...e.tickets.values()];

  it("par projet : vides masqués, archivé mentionné, inconnu à part", () => {
    const c = couloirsParProjet(tickets, e);
    expect(c.map((x) => x.titre)).toEqual(["Maison", "Vacances", "Ancien", "Projet inconnu"]);
    expect(c.find((x) => x.titre === "Ancien")?.archive).toBe(true);
  });

  it("par personne : deux assignés dans deux couloirs, groupe à prendre, sans responsable", () => {
    const c = couloirsParPersonne(tickets, e, { membres: null, garderVides: false, complets: true });
    const parCle = Object.fromEntries(c.map((x) => [x.cle, ids(x.tickets)]));
    expect(parCle[`membre:${PARENT_A}`]).toEqual(["d"]);
    expect(parCle[`membre:${ENFANT_1}`]).toEqual(["d"]);
    expect(parCle[`membre:${ENFANT_2}`]).toEqual(["i"]);
    expect(parCle["groupe:enfants"]).toEqual(["g"]);
    expect(c.find((x) => x.cle === "groupe:enfants")?.titre).toBe("Enfants · à prendre");
    expect(parCle["sans"]).toEqual(["s", "u", "z"]);
    expect(parCle[`membre:${PARENT_B}`]).toBeUndefined();
  });

  it("propriété : chaque ticket visible apparaît dans au moins un couloir", () => {
    for (const vue of [vueGlobale(), vueProjet("vacances"), { ...vueGlobale(), groupe: "enfants" }]) {
      const visibles = filtrer(e, vue, MAINTENANT);
      for (const couloirs of [
        couloirsParProjet(visibles, e),
        couloirsParPersonne(visibles, e, { membres: null, garderVides: false, complets: true }),
      ]) {
        const places = new Set(couloirs.flatMap((c) => c.tickets.map((t) => t.id)));
        expect([...places].sort()).toEqual(ids(visibles));
      }
    }
  });

  it("vue par personne : un couloir par membre choisi, même vide", () => {
    const c = couloirsParPersonne([], e, { membres: [PARENT_B, ENFANT_2], garderVides: true, complets: false });
    expect(c.map((x) => x.titre)).toEqual(["Parent B", "Enfant 2"]);
    expect(c.every((x) => x.tickets.length === 0)).toBe(true);
  });
});

describe("badge, statistiques, blocs", () => {
  it("badge d'en-cours d'un enfant, tous projets confondus", () => {
    const tickets = [
      ticket({ assignes: [ENFANT_1], statut: "en_cours", projet: "maison" }),
      ticket({ assignes: [ENFANT_1, ENFANT_2], statut: "en_cours", projet: "ecole" }),
    ];
    expect(badgeEnCours(etat(tickets), ENFANT_1)).toEqual({ n: 2, limite: 3, atteint: false });
    expect(badgeEnCours(etat([...tickets, ticket({ assignes: [ENFANT_1], statut: "en_cours" })]), ENFANT_1)?.atteint).toBe(true);
    expect(badgeEnCours(etat(tickets), PARENT_A)).toBeNull();
    expect(badgeEnCours(etat(tickets, { limite_en_cours_active: false }), ENFANT_1)).toBeNull();
  });

  it("statistiques d'un projet et tickets ouverts", () => {
    const tickets = [
      ticket({ projet: "vacances", statut: "idee" }),
      ticket({ projet: "vacances", statut: "a_faire" }),
      ticket({ projet: "vacances", statut: "en_attente", attente: { motif: "x", relance_le: null } }),
      ticket({ projet: "vacances", statut: "fait", fait_le: ilYA(1) }),
      ticket({ projet: "maison", statut: "en_cours" }),
    ];
    expect(statsProjet(tickets.filter((t) => t.projet === "vacances"))).toEqual({ total: 3, idees: 1, faits: 1 });
    expect(ticketsOuverts(tickets, "vacances")).toBe(2);
    expect(ticketsOuverts(tickets, "maison")).toBe(1);
  });

  it("blocs « À prendre » : groupes des membres choisis, ni idée ni fait", () => {
    const libreEnfants = ticket({ id: "e", groupe: "enfants" });
    const libreTous = ticket({ id: "t", groupe: "tout_le_monde" });
    const libreParents = ticket({ id: "p", groupe: "parents" });
    const pris = ticket({ id: "x", groupe: "enfants", assignes: [ENFANT_1], pris_par: ENFANT_1 });
    const faitG = ticket({ id: "f", groupe: "enfants", statut: "fait", fait_le: ilYA(1) });
    const e = etat([libreEnfants, libreTous, libreParents, pris, faitG]);
    const visibles = [...e.tickets.values()];
    const blocs = blocsAPrendre(e, vueMesTaches(ENFANT_1), visibles);
    expect(blocs.map((b) => [b.groupe.id, ids(b.tickets)])).toEqual([
      ["enfants", ["e"]],
      ["tout_le_monde", ["t"]],
    ]);
    expect(blocsAPrendre(e, vueGroupe("parents"), visibles).map((b) => b.groupe.id)).toEqual([
      "parents",
      "tout_le_monde",
    ]);
  });

  it("estMesTaches", () => {
    const a = acteurEffectif(MOI_PARENT, null);
    expect(estMesTaches(vueMesTaches(PARENT_A), a)).toBe(true);
    expect(estMesTaches(vueMesTaches(PARENT_B), a)).toBe(false);
    expect(estMesTaches(vueGroupe("parents"), a)).toBe(false);
  });
});

describe("vues dans le panneau", () => {
  it("vue globale : filtres, regroupement et compteur", async () => {
    const tickets = [
      ticket({ projet: "maison", assignes: [PARENT_A] }),
      ticket({ projet: "ecole", assignes: [ENFANT_1] }),
    ];
    const { panneau, racine } = await monterPanneau({ instantane: instantane({ tickets }) });
    bouton(racine, "Globale")?.click();
    await stabiliser(panneau);
    expect(texte(racine.querySelector(".compteur"))).toBe("2 tickets · Fait : 14 derniers jours");
    expect(tous(racine, ".filtres .puce").map(texte).slice(0, 4)).toEqual([
      "Quotidien",
      "Maison",
      "Vacances",
      "École",
    ]);
    // Désactiver la puce Maison retire son ticket.
    bouton(racine, "Maison")?.click();
    await stabiliser(panneau);
    expect(texte(racine.querySelector(".compteur"))).toBe("1 ticket · Fait : 14 derniers jours");
    // Groupe Enfants.
    bouton(racine, "Maison")?.click();
    await stabiliser(panneau);
    bouton(racine, "Enfants")?.click();
    await stabiliser(panneau);
    expect(texte(racine.querySelector(".compteur"))).toBe("1 ticket · Fait : 14 derniers jours");
    // Regrouper par personne : des couloirs.
    bouton(racine, "Tout le monde")?.click();
    await stabiliser(panneau);
    tous<HTMLButtonElement>(racine, ".segment button").find((b) => texte(b) === "Personne")?.click();
    await stabiliser(panneau);
    expect(tous(racine, ".couloir").map((c) => c.getAttribute("aria-label"))).toEqual(["Parent A", "Enfant 1"]);
  });

  it("vue par projet : onglets, en-tête et avancement", async () => {
    const tickets = [
      ticket({ projet: "vacances", statut: "a_faire", assignes: [PARENT_A] }),
      ticket({ projet: "vacances", statut: "fait", fait_le: new Date().toISOString(), assignes: [ENFANT_1] }),
      ticket({ projet: "vacances", statut: "idee", cree_par: ENFANT_1 }),
      ticket({ projet: "maison", statut: "en_cours" }),
    ];
    const { panneau, racine } = await monterPanneau({ instantane: instantane({ tickets }) });
    bouton(racine, "Par projet")?.click();
    await stabiliser(panneau);
    const onglets = tous(racine, ".onglets-projets [role=tab]");
    expect(onglets.map(texte)).toEqual(["Quotidien 0", "Maison 1", "Vacances 1", "École 0"]);
    onglets[2].click();
    await stabiliser(panneau);
    const entete = racine.querySelector(".entete-projet");
    expect(texte(entete)).toContain("Vacances");
    expect(texte(entete)).toContain("2 tickets · 1 idée à valider");
    expect(texte(entete)).toContain("Avancement · 1 / 2 faits");
    // Couloirs par personne par défaut.
    expect(tous(racine, ".couloir").map((c) => c.getAttribute("aria-label"))).toEqual(["Parent A", "Enfant 1"]);
    bouton(racine, "Aucun")?.click();
    await stabiliser(panneau);
    expect(racine.querySelectorAll(".couloir").length).toBe(0);
  });

  it("vue par personne : Afficher, à prendre, couloirs vides, « avec X », badge", async () => {
    const tickets = [
      ticket({ titre: "À deux", assignes: [PARENT_A, ENFANT_1] }),
      ticket({ titre: "À prendre", groupe: "enfants" }),
      ticket({ titre: "Encours", assignes: [ENFANT_1], statut: "en_cours" }),
    ];
    const { panneau, racine } = await monterPanneau({ instantane: instantane({ tickets }) });
    // Démarrage parent : « Mes tâches ».
    expect(texte(racine.querySelector(".titre-mes-taches"))).toContain("Mes tâches");
    bouton(racine, "Enfants")?.click();
    await stabiliser(panneau);
    expect(texte(racine.querySelector("kf-a-prendre h2 .titre-panneau"))).toBe("À prendre par le groupe Enfants");
    const couloirs = tous(racine, ".couloir").map((c) => c.getAttribute("aria-label"));
    expect(couloirs).toEqual(["Enfant 1", "Enfant 2"]);
    const enfant1 = racine.querySelector('.couloir[aria-label="Enfant 1"]');
    expect(texte(enfant1)).toContain("avec Parent A");
    expect(texte(enfant1?.querySelector(".badge-en-cours"))).toBe("1 en cours sur 3");
    const enfant2 = racine.querySelector('.couloir[aria-label="Enfant 2"]');
    expect(enfant2?.querySelectorAll("[data-carte]").length).toBe(0);
  });
});
