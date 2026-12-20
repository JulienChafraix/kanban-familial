// Lot P3-l, CA3 à CA13 et CA19 : les filtres d'une vue (pur, sans DOM).
import { describe, expect, it } from "vitest";
import type { Statut, Ticket } from "../src/api/types.ts";
import { STATUTS } from "../src/api/types.ts";
import type { FiltreActif, Filtres } from "../src/etat/filtres.ts";
import {
  avecFiltres,
  basculerFiltre,
  compterTaches,
  etiquettesProposees,
  filtresActifs,
  libelleFiltre,
  membresAffiches,
  nettoyerFiltres,
  normaliserFiltres,
  poserPersonnes,
  presence,
  retirerFiltre,
  vueSansFiltres,
} from "../src/etat/filtres.ts";
import { depuisInstantane } from "../src/etat/tableau.ts";
import type { Vue } from "../src/etat/vues.ts";
import { filtrer, lirePersonnes, vueGlobale, vueGroupe, vueMesTaches, vueProjet } from "../src/etat/vues.ts";
import { ENFANT_1, ENFANT_2, groupes, instantane, membres, PARENT_A, PARENT_B, projets, ticket } from "./outils/donnees.ts";

const MIDI = new Date(2026, 11, 20, 12, 0);
const etat = (tickets: Ticket[]) => depuisInstantane(instantane({ tickets }));
const ids = (vue: Vue, tickets: Ticket[], maintenant = MIDI) =>
  filtrer(etat(tickets), vue, maintenant)
    .map((t) => t.id)
    .sort();
const avec = (f: Filtres, vue = vueGlobale()) => avecFiltres(vue, f);
const le = (date: string, heure: string | null = null) => ({ date, heure });
const FAIT = { statut: "fait" as const, fait_le: MIDI.toISOString() };

describe("critères seuls et croisés (CA3 à CA5, CA10)", () => {
  const tickets = [
    ticket({ id: "a", projet: "maison", priorite: "haute", nature: "obligatoire" }),
    ticket({ id: "b", projet: "ecole", priorite: "haute", nature: "coup_de_main" }),
    ticket({ id: "c", projet: "maison", priorite: "basse", nature: "coup_de_main" }),
    ticket({ id: "d", projet: "vacances", priorite: "normale", nature: "coup_de_main" }),
  ];

  it("projet, priorité, nature : « ou » dans un critère", () => {
    expect(ids({ ...vueGlobale(), projets: ["maison"] }, tickets)).toEqual(["a", "c"]);
    expect(ids({ ...vueGlobale(), projets: ["maison", "ecole"] }, tickets)).toEqual(["a", "b", "c"]);
    expect(ids(avec({ priorites: ["haute"] }), tickets)).toEqual(["a", "b"]);
    expect(ids(avec({ priorites: ["haute", "basse"] }), tickets)).toEqual(["a", "b", "c"]);
    expect(ids(avec({ natures: ["coup_de_main"] }), tickets)).toEqual(["b", "c", "d"]);
  });

  it("« et » entre deux puis trois critères", () => {
    expect(ids(avec({ priorites: ["haute", "basse"], natures: ["coup_de_main"] }), tickets)).toEqual(["b", "c"]);
    const trois = avec(
      { priorites: ["haute", "basse"], natures: ["coup_de_main"] },
      { ...vueGlobale(), projets: ["maison"] },
    );
    expect(ids(trois, tickets)).toEqual(["c"]);
  });

  it("un critère vide est absent, et `filtres` aussi", () => {
    expect(normaliserFiltres({ priorites: [], etiquettes: [" "] })).toBeUndefined();
    expect(avec({ priorites: [] })).not.toHaveProperty("filtres");
    expect(normaliserFiltres({ priorites: ["basse", "haute", "basse"] })).toEqual({ priorites: ["haute", "basse"] });
  });
});

describe("personnes (CA4)", () => {
  const tickets = [
    ticket({ id: "pa", assignes: [PARENT_A] }),
    ticket({ id: "pb", assignes: [PARENT_B] }),
    ticket({ id: "e1", assignes: [ENFANT_1] }),
    ticket({ id: "g", groupe: "enfants" }),
    ticket({ id: "idee", statut: "idee", cree_par: ENFANT_2 }),
    ticket({ id: "orphelin", statut: "idee", cree_par: "parti" }),
    ticket({ id: "libre" }),
  ];
  const personnes = (p: Partial<ReturnType<typeof lirePersonnes>>, vue = vueGlobale()) =>
    poserPersonnes(vue, { membres: [], groupes: [], sansResponsable: false, ...p });

  it("membre, groupe et « Sans responsable » se cumulent", () => {
    expect(ids(personnes({ membres: [PARENT_A] }), tickets)).toEqual(["pa"]);
    expect(ids(personnes({ groupes: ["enfants"] }), tickets)).toEqual(["e1", "g", "idee"]);
    expect(ids(personnes({ membres: [PARENT_A], groupes: ["enfants"] }), tickets)).toEqual(["e1", "g", "idee", "pa"]);
    expect(ids(personnes({ membres: [PARENT_A], sansResponsable: true }), tickets)).toEqual(["libre", "orphelin", "pa"]);
  });

  it("« Sans responsable » : ni ticket de groupe, ni idée d'un auteur connu", () => {
    expect(ids(personnes({ sansResponsable: true }), tickets)).toEqual(["libre", "orphelin"]);
  });

  it("un groupe seul reste dans `groupe` (lisible par la 1.8.1) ; sinon, cumul", () => {
    expect(personnes({ groupes: ["enfants"] })).toEqual({ ...vueGlobale(), groupe: "enfants" });
    const deux = personnes({ groupes: ["enfants", "parents"] });
    expect(deux).toEqual({ ...vueGlobale(), filtres: { groupes: ["enfants", "parents"] } });
    expect(lirePersonnes(deux).groupes).toEqual(["enfants", "parents"]);
    const un = basculerFiltre(deux, { critere: "groupe", valeur: "parents" });
    expect(un).toEqual({ ...vueGlobale(), groupe: "enfants" });
    expect(basculerFiltre(un, { critere: "membre", valeur: PARENT_A })).toEqual({
      ...vueGlobale(),
      membres: [PARENT_A],
      filtres: { groupes: ["enfants"] },
    });
  });

  it("couloirs : membres choisis et ceux des groupes ; tous sans choix", () => {
    const e = etat([]);
    expect(membresAffiches(vueGlobale(), e)).toBeNull();
    expect(membresAffiches(personnes({ sansResponsable: true }), e)).toBeNull();
    expect(membresAffiches(personnes({ membres: [PARENT_A, ENFANT_1], groupes: ["enfants"] }), e)).toEqual([
      PARENT_A,
      ENFANT_1,
      ENFANT_2,
    ]);
  });
});

describe("échéance (CA6, CA7)", () => {
  const tickets = [
    ticket({ id: "hier", echeance: le("2026-12-19") }),
    ticket({ id: "hier-fait", echeance: le("2026-12-19"), ...FAIT }),
    ticket({ id: "jour", echeance: le("2026-12-20") }),
    ticket({ id: "matin", echeance: le("2026-12-20", "08:00") }),
    ticket({ id: "soir", echeance: le("2026-12-20", "20:00") }),
    ticket({ id: "j7", echeance: le("2026-12-27") }),
    ticket({ id: "j8", echeance: le("2026-12-28") }),
    ticket({ id: "sans" }),
  ];

  it("en retard, aujourd'hui, 7 prochains jours (J+7 compris), sans date", () => {
    expect(ids(vueGlobale(), tickets)).toContain("hier-fait");
    expect(ids(avec({ echeances: ["en_retard"] }), tickets)).toEqual(["hier", "matin"]);
    expect(ids(avec({ echeances: ["aujourdhui"] }), tickets)).toEqual(["jour", "matin", "soir"]);
    expect(ids(avec({ echeances: ["sept_jours"] }), tickets)).toEqual(["j7", "jour", "matin", "soir"]);
    expect(ids(avec({ echeances: ["sans_date"] }), tickets)).toEqual(["sans"]);
    expect(ids(avec({ echeances: ["en_retard", "sans_date"] }), tickets)).toEqual(["hier", "matin", "sans"]);
  });

  it("à minuit, la même vue change de résultat", () => {
    const retard = avec({ echeances: ["en_retard"] });
    const t = [ticket({ id: "x", echeance: le("2026-12-20") })];
    expect(ids(retard, t, new Date(2026, 11, 20, 23, 59))).toEqual([]);
    expect(ids(retard, t, new Date(2026, 11, 21, 0, 1))).toEqual(["x"]);
  });

  it("le changement d'heure ne décale pas les 7 jours", () => {
    const t = [ticket({ id: "j7", echeance: le("2027-04-03") }), ticket({ id: "j8", echeance: le("2027-04-04") })];
    for (const heure of [0, 23]) {
      expect(ids(avec({ echeances: ["sept_jours"] }), t, new Date(2027, 2, 27, heure, 30))).toEqual(["j7"]);
    }
  });
});

describe("étiquettes et mot (CA8, CA9)", () => {
  const tickets = [
    ticket({ id: "a", projet: "maison", titre: "Tailler la haie", etiquettes: ["Jardin", "été"] }),
    ticket({ id: "b", projet: "maison", titre: "Arroser", etiquettes: ["jardin"] }),
    ticket({ id: "c", projet: "ecole", titre: "Cahier", etiquettes: ["Papiers"] }),
    ticket({ id: "d", projet: "ecole", titre: "Goûter d'été", assignes: [PARENT_A] }),
  ];

  it("proposées une fois chacune, triées ; celles de la vue sans ses filtres", () => {
    const e = etat(tickets);
    expect(etiquettesProposees(vueGlobale(), e, MIDI)).toEqual(["été", "Jardin", "Papiers"]);
    expect(etiquettesProposees(avec({ priorites: ["basse"] }), e, MIDI)).toEqual(["été", "Jardin", "Papiers"]);
    expect(etiquettesProposees(vueProjet("ecole"), e, MIDI)).toEqual(["Papiers"]);
    expect(etiquettesProposees(vueProjet("vacances"), e, MIDI)).toEqual([]);
    // Déjà choisie, plus portée : elle reste proposée, donc retirable.
    expect(etiquettesProposees(avec({ etiquettes: ["ancienne"] }, vueProjet("ecole")), e, MIDI)).toEqual([
      "ancienne",
      "Papiers",
    ]);
  });

  it("comparées sans casse ni accents", () => {
    expect(ids(avec({ etiquettes: ["JARDIN"] }), tickets)).toEqual(["a", "b"]);
    const vue = avec({ etiquettes: ["Jardin"] });
    expect(basculerFiltre(vue, { critere: "etiquette", valeur: "jardin" })).toEqual(vueGlobale());
  });

  it("le mot agit dans les trois types de vue", () => {
    const mot = { recherche: "ETE" };
    expect(ids({ ...vueGlobale(), ...mot }, tickets)).toEqual(["a", "d"]);
    expect(ids({ ...vueProjet("maison"), ...mot }, tickets)).toEqual(["a"]);
    expect(ids({ ...vueMesTaches(PARENT_A), ...mot }, tickets)).toEqual(["d"]);
  });
});

describe("filtres actifs (CA11, CA12)", () => {
  const filtres: Filtres = {
    groupes: ["enfants"],
    sansResponsable: true,
    priorites: ["haute"],
    echeances: ["en_retard"],
    natures: ["obligatoire"],
    etiquettes: ["jardin"],
  };

  it("ce qui compte dépend de la vue ; l'ordre est celui des critères", () => {
    const criteres = (v: Vue) => filtresActifs(v).map((f) => f.critere);
    const communs = ["priorite", "echeance", "nature", "etiquette", "mot"];
    const plein = { projets: ["maison"], recherche: " pain " };
    expect(criteres({ ...vueGlobale(), ...plein, membres: [PARENT_A], filtres })).toEqual([
      "projet",
      "groupe",
      "membre",
      "sansResponsable",
      ...communs,
    ]);
    expect(criteres({ ...vueProjet("maison"), ...plein, membres: [PARENT_A], filtres })).toEqual([
      "groupe",
      "membre",
      "sansResponsable",
      ...communs,
    ]);
    const { priorites, echeances, natures, etiquettes } = filtres;
    expect(
      criteres({ ...vueMesTaches(PARENT_A), ...plein, filtres: { priorites, echeances, natures, etiquettes } }),
    ).toEqual(["projet", ...communs]);
    expect(filtresActifs({ ...vueGlobale(), recherche: "  " })).toEqual([]);
  });

  it("vueSansFiltres garde le type, le regroupement, le projet ou la personne affichés", () => {
    const pose = { recherche: "x", filtres: { priorites: ["haute" as const] } };
    expect(
      vueSansFiltres({ ...vueGlobale(), ...pose, projets: ["maison"], groupe: "enfants", regroupement: "projet" }),
    ).toEqual({ ...vueGlobale(), regroupement: "projet" });
    expect(vueSansFiltres({ ...vueProjet("ecole"), ...pose, membres: [PARENT_A] })).toEqual(vueProjet("ecole"));
    expect(vueSansFiltres({ ...vueMesTaches(PARENT_A), ...pose, projets: ["ecole"] })).toEqual(vueMesTaches(PARENT_A));
    expect(vueSansFiltres({ ...vueGroupe("enfants"), ...pose })).toEqual(vueGroupe("enfants"));
  });

  it("chaque valeur s'ajoute, se lit et se retire", () => {
    const e = etat([]);
    const cas: [FiltreActif, string][] = [
      [{ critere: "projet", valeur: "maison" }, "Maison"],
      [{ critere: "membre", valeur: PARENT_A }, "Parent A"],
      [{ critere: "groupe", valeur: "enfants" }, "Enfants"],
      [{ critere: "sansResponsable", valeur: "" }, "Sans responsable"],
      [{ critere: "priorite", valeur: "haute" }, "Haute"],
      [{ critere: "echeance", valeur: "sept_jours" }, "7 prochains jours"],
      [{ critere: "nature", valeur: "coup_de_main" }, "Coup de main"],
      [{ critere: "etiquette", valeur: "jardin" }, "jardin"],
      [{ critere: "mot", valeur: "pain" }, "« pain »"],
    ];
    let vue = vueGlobale();
    for (const [f, libelle] of cas) {
      expect(libelleFiltre(f, e)).toBe(libelle);
      vue = basculerFiltre(vue, f);
      expect(filtresActifs(vue).map((x) => x.critere)).toContain(f.critere);
    }
    expect(filtresActifs(vue)).toHaveLength(cas.length);
    for (const [f] of cas) vue = retirerFiltre(vue, f);
    expect(vue).toEqual(vueGlobale());
  });
});

describe("compter (CA13)", () => {
  const tous: readonly Statut[] = STATUTS;
  const tickets = [
    ticket({ id: "mien", assignes: [ENFANT_1] }),
    ticket({ id: "deux", assignes: [ENFANT_1, ENFANT_2] }),
    ticket({ id: "prendre", groupe: "enfants" }),
    ticket({ id: "groupe-fait", groupe: "enfants", ...FAIT }),
    ticket({ id: "idee", statut: "idee", cree_par: ENFANT_1 }),
  ];

  it("au bureau, la vue par personne ne compte pas un ticket de groupe fait, sans couloir", () => {
    const e = etat(tickets);
    const vue = vueGroupe("enfants");
    const vus = filtrer(e, vue, MIDI);
    expect(vus).toHaveLength(5);
    expect(compterTaches(e, vue, vus, { statuts: tous, etroit: false })).toBe(4);
    expect(compterTaches(e, vue, vus, { statuts: tous, etroit: true })).toBe(5);
    expect(compterTaches(e, vueGlobale(), vus, { statuts: tous, etroit: false })).toBe(5);
  });

  it("seules les colonnes affichées comptent", () => {
    const e = etat(tickets);
    const sansIdees = STATUTS.filter((s) => s !== "idee");
    const vus = filtrer(e, vueGlobale(), MIDI);
    expect(compterTaches(e, vueGlobale(), vus, { statuts: sansIdees, etroit: true })).toBe(4);
  });

  it("présence : montré, masqué par les filtres, ou hors de la vue", () => {
    const e = etat(tickets);
    const ecran = { statuts: tous, etroit: false };
    const haute: Filtres = { priorites: ["haute"] };
    expect(presence(e, vueMesTaches(ENFANT_1), "mien", MIDI, ecran)).toBe("montre");
    expect(presence(e, avec(haute, vueMesTaches(ENFANT_1)), "mien", MIDI, ecran)).toBe("masque");
    expect(presence(e, avec(haute, vueMesTaches(PARENT_A)), "mien", MIDI, ecran)).toBe("absent");
  });
});

describe("éléments disparus ou archivés (CA19)", () => {
  const vue: Vue = {
    ...vueGlobale(),
    projets: ["maison", "ecole"],
    membres: [PARENT_A, ENFANT_1],
    filtres: { groupes: ["enfants"], etiquettes: ["perdue"] },
  };

  it("supprimé : retiré ; le même objet si rien ne change", () => {
    const e = depuisInstantane({
      ...instantane(),
      projets: projets().filter((p) => p.id !== "maison"),
      membres: membres().filter((m) => m.id !== ENFANT_1),
      groupes: groupes().filter((g) => g.id !== "enfants"),
    });
    const propre = nettoyerFiltres(vue, e);
    expect(propre).toEqual({
      ...vueGlobale(),
      projets: ["ecole"],
      membres: [PARENT_A],
      filtres: { etiquettes: ["perdue"] },
    });
    expect(nettoyerFiltres(propre, e)).toBe(propre);
    // Un critère vidé n'est plus un filtre.
    expect(nettoyerFiltres({ ...vueGlobale(), projets: ["maison"] }, e)).toEqual(vueGlobale());
    // Le projet ou la personne affichés ne sont pas des filtres.
    for (const v of [vueProjet("maison"), vueMesTaches(ENFANT_1)]) expect(nettoyerFiltres(v, e)).toBe(v);
  });

  it("archivé : gardé, et dit", () => {
    const e = depuisInstantane({
      ...instantane(),
      projets: projets().map((p) => ({ ...p, archive: p.id === "maison" })),
      membres: membres().map((m) => ({ ...m, archive: m.id === ENFANT_1 })),
      groupes: groupes().map((g) => ({ ...g, archive: g.id === "enfants" })),
    });
    expect(nettoyerFiltres(vue, e)).toBe(vue);
    expect(filtresActifs(vue).map((f) => libelleFiltre(f, e))).toEqual([
      "Maison (archivé)",
      "École",
      "Enfants (archivé)",
      "Parent A",
      "Enfant 1 (archivé)",
      "perdue",
    ]);
  });
});
