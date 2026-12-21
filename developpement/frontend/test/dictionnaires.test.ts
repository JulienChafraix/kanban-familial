// Lot P3-f, CA11 et CA15 (analyse 3.4 et 3.5) : les deux dictionnaires sont
// jumeaux (mêmes clés, mêmes types, mêmes signatures), chaque fonction donne
// un texte dans les deux langues, et l'anglais ne garde aucun français.
import { describe, expect, it } from "vitest";
import { en } from "../src/textes/en.ts";
import { fr } from "../src/textes/fr.ts";
import type { Textes } from "../src/textes/types.ts";
import { semblefrancais } from "./outils/litteraux.ts";

type Feuille = { chemin: string; valeur: unknown };

/** Toutes les feuilles (textes et fonctions), à toute profondeur. */
function feuilles(objet: unknown, chemin = ""): Feuille[] {
  if (typeof objet === "string" || typeof objet === "function") return [{ chemin, valeur: objet }];
  if (objet && typeof objet === "object") {
    return Object.entries(objet).flatMap(([cle, v]) => feuilles(v, chemin ? `${chemin}.${cle}` : cle));
  }
  return [{ chemin, valeur: objet }];
}

const FR = new Map(feuilles(fr).map((f) => [f.chemin, f.valeur]));
const EN = new Map(feuilles(en).map((f) => [f.chemin, f.valeur]));
const PRENOM = "Élève 1";

/**
 * Arguments types d'une fonction : on essaie, paramètre par paramètre, un
 * nombre, un prénom puis une liste, et on garde la première combinaison qui
 * donne un texte propre en français. Cas particuliers nommés.
 */
const CANDIDATS: readonly unknown[] = [2, PRENOM, [PRENOM, "Bob"]];
const PARTICULIERS: Record<string, unknown[]> = {
  "modeles.messages.application": [
    { nom: "Ranger", pour: "chacun", crees: [PRENOM], sautes: ["Bob"], groupe: "Enfants", groupeCree: true },
  ],
  "recurrence.tousLes": ["semaine"],
  "recurrence.unite": ["mois", 2],
  "recurrence.apresFinie": [2, "semaine"],
};

function texteDe(resultat: unknown): string | null {
  if (typeof resultat === "string") return resultat;
  if (Array.isArray(resultat) && resultat.every((x) => typeof x === "string")) return resultat.join("");
  return null;
}

const propre = (t: string | null): t is string =>
  t !== null && t.trim() !== "" && !/undefined|NaN|\[object|null/.test(t) && !t.includes(`${PRENOM},Bob`);

function combinaisons(n: number): unknown[][] {
  if (n === 0) return [[]];
  return combinaisons(n - 1).flatMap((debut) => CANDIDATS.map((c) => [...debut, c]));
}

function arguments_(chemin: string, f: (...a: unknown[]) => unknown): unknown[] {
  if (PARTICULIERS[chemin]) return PARTICULIERS[chemin];
  for (const args of combinaisons(f.length)) {
    try {
      if (propre(texteDe(f(...args)))) return args;
    } catch {
      // combinaison suivante
    }
  }
  throw new Error(`aucun argument type pour ${chemin}`);
}

/** Chaque feuille, rendue en texte (les fonctions appelées). */
function rendus(): { chemin: string; fr: string; en: string; args: unknown[] }[] {
  return [...FR].map(([chemin, vf]) => {
    const ve = EN.get(chemin);
    if (typeof vf === "function") {
      const args = arguments_(chemin, vf as (...a: unknown[]) => unknown);
      return {
        chemin,
        args,
        fr: texteDe((vf as (...a: unknown[]) => unknown)(...args)) ?? "",
        en: texteDe((ve as (...a: unknown[]) => unknown)(...args)) ?? "",
      };
    }
    return { chemin, args: [], fr: String(vf), en: String(ve) };
  });
}

/**
 * Valeurs anglaises égales au français, avec leur raison : mots identiques
 * dans les deux langues, symboles, noms de marque.
 */
const EGALES = new Set([
  // Symboles et nombres seuls.
  "carte.plus", // « +2 »
  "enfants.jaugeCourte", // « 2/2 »
  "enfants.reperes.prixEnvie", // « 2 ★ »
  "parametres.tirelires.disponible", // « 2 ★ »
  "enviesParents.prixCourt", // « 2 ★ » (P3-h)
  "parametres.tirelires.apercu", // « 2 → 2 »
  "parametres.tirelires.lignes.gain", // « +1 · titre »
  "parametres.tirelires.lignes.retrait", // « −2 · raison · titre » (raison et titre viennent d'ailleurs)
  "recurrence.joursCourts.5", // « S » (samedi, Saturday)
  // Mots identiques dans les deux langues.
  "carteMurale.titre", // Kanban
  "apercu.description", // Description
  "fiche.description", // Description
  "modeles.fiche.description", // Description (markdown)
  "notifications.region", // Messages
  "parametres.membres.avatar", // Avatar
  "parametres.membres.parent", // Parent
  "parametres.options.titre", // Options
  "parametres.tirelires.montant", // Correction
  "parametres.tirelires.lignes.correction", // Correction +2 · motif
  "recurrence.etats.active", // active
  "panneaux.parents", // 2 parents
  "donnees.pictos.table", // Table
  "donnees.pictos.instrument", // Instrument
  "donnees.pictos.sport", // Sport
  "donnees.avatars.panda", // Panda
  "donnees.avatars.koala", // Koala
  "donnees.icones.garage", // garage
  "donnees.icones.bus", // bus transport
  "parametres.assistants.claude", // Claude (nom du produit)
  "parametres.assistants.gemini", // Gemini CLI (nom du produit)
  "parametres.assistants.assist", // Assist (nom du produit)
  "parametres.assistants.via.mcp_server", // MCP
  "parametres.assistants.via.conversation", // Assist
]);

describe("dictionnaires jumeaux (CA11)", () => {
  it("mêmes clés à toute profondeur", () => {
    expect([...EN.keys()].sort()).toEqual([...FR.keys()].sort());
    expect(FR.size).toBeGreaterThan(900);
  });

  it("mêmes types de feuilles et même nombre de paramètres", () => {
    const ecarts = [...FR].filter(([chemin, vf]) => {
      const ve = EN.get(chemin);
      if (typeof vf !== typeof ve) return true;
      return typeof vf === "function" && (vf as () => unknown).length !== (ve as () => unknown).length;
    });
    expect(ecarts.map(([c]) => c)).toEqual([]);
  });

  it("chaque fonction donne un texte non vide dans les deux langues", () => {
    const vides = rendus().filter((r) => !propre(r.fr) || !propre(r.en));
    expect(vides.map((r) => `${r.chemin}: ${JSON.stringify([r.fr, r.en])}`)).toEqual([]);
  });

  it("aucune valeur anglaise égale au français, hors liste justifiée", () => {
    const egales = rendus()
      .filter((r) => r.en === r.fr && !EGALES.has(r.chemin))
      .map((r) => `${r.chemin}: ${r.en}`);
    expect(egales).toEqual([]);
  });

  it("l'anglais ne contient ni accent français ni mot de la liste (hors prénoms)", () => {
    const francais = rendus()
      .map((r) => ({ ...r, en: r.en.replace(new RegExp(PRENOM, "gi"), "Anna") }))
      .filter((r) => semblefrancais(r.en))
      .map((r) => `${r.chemin}: ${r.en}`);
    expect(francais).toEqual([]);
  });

  it("l'anglais n'utilise pas les guillemets français", () => {
    const chevrons = rendus().filter((r) => /[«»]/.test(r.en));
    expect(chevrons.map((r) => r.chemin)).toEqual([]);
  });

  it("le type Textes est bien celui des deux objets", () => {
    const deux: Textes[] = [fr, en];
    expect(deux).toHaveLength(2);
  });
});

describe("règles de langue (CA15)", () => {
  it("pluriels : anglais n === 1, français n > 1", () => {
    const e = en.parametres.options.prixEtoiles;
    expect([e(0), e(1), e(2)]).toEqual(["0 stars", "1 star", "2 stars"]);
    const f = fr.parametres.options.prixEtoiles;
    expect([f(0), f(1), f(2)]).toEqual(["0 étoile", "1 étoile", "2 étoiles"]);
    expect(en.modeles.echeances.dansJours(1)).toBe("in 1 day");
    expect(en.modeles.echeances.dansJours(2)).toBe("in 2 days");
    expect(en.enfants.idee.manque(2)).toBe("2 more stars needed");
    expect(en.erreurs.serveur.etoiles_insuffisantes(1)).toBe("1 more star needed.");
  });

  it("résumés des panneaux réduits (P3-m) : 0, 1 et 2", () => {
    const f = fr.panneaux;
    const e = en.panneaux;
    const trois = (g: (n: number) => string) => [0, 1, 2].map(g);
    expect(trois(f.tickets)).toEqual(["aucun ticket", "1 ticket", "2 tickets"]);
    expect(trois(f.ecrans)).toEqual(["aucun écran", "1 écran", "2 écrans"]);
    expect(trois(f.parents)).toEqual(["aucun parent", "1 parent", "2 parents"]);
    expect(trois(f.regles)).toEqual(["aucune règle", "1 règle", "2 règles"]);
    expect(trois(e.tickets)).toEqual(["no tasks", "1 task", "2 tasks"]);
    expect(trois(e.ecrans)).toEqual(["no screens", "1 screen", "2 screens"]);
    expect(trois(e.parents)).toEqual(["no parents", "1 parent", "2 parents"]);
    expect(trois(e.regles)).toEqual(["no rules", "1 rule", "2 rules"]);
  });

  it("jours des tickets faits : « 1 day », « 2 days » (pas « 1 days »)", () => {
    expect([en.faitsRecents(1), en.faitsRecents(2)]).toEqual(["last 1 day", "last 2 days"]);
    expect([en.indicationFait(1), en.indicationFait(2)]).toEqual(["1 day", "2 days"]);
    expect([fr.faitsRecents(1), fr.faitsRecents(2)]).toEqual(["1 dernier jour", "2 derniers jours"]);
    expect([fr.indicationFait(1), fr.indicationFait(2)]).toEqual(["1 jour", "2 jours"]);
    // Unité du réglage « Tickets faits visibles pendant N jours ».
    const ue = en.parametres.options.jours;
    expect([ue(1), ue(2)]).toEqual(["day", "days"]);
    const uf = fr.parametres.options.jours;
    expect([uf(1), uf(2)]).toEqual(["jour", "jours"]);
  });

  it("rythmes et ordinaux", () => {
    const r = en.recurrence;
    expect([r.tousLesJours(1), r.tousLesJours(2)]).toEqual(["Every day", "Every 2 days"]);
    expect([1, 2, 3, 11, 12, 13, 21, 22, 23, 31].map(r.leJourDuMois)).toEqual([
      "the 1st", "the 2nd", "the 3rd", "the 11th", "the 12th", "the 13th", "the 21st", "the 22nd", "the 23rd", "the 31st",
    ]);
    expect(r.leJourDuMois(-1)).toBe("the last day");
    expect(r.rythmeMois(1, 22)).toBe("Every month on the 22nd");
    expect(r.rythmeSemaine(2, ["Monday", "Thursday"])).toBe("Every 2 weeks on Monday and Thursday");
    expect(r.rythmeSemaine(1, [])).toBe("Every week");
    expect(r.heureEnClair(8, 5)).toBe("08:05");
    expect(fr.recurrence.leJourDuMois(1)).toBe("le 1er");
    expect(fr.recurrence.rythmeMois(1, 22)).toBe("Tous les mois le 22");
  });

  it("possessif et énumération", () => {
    expect(en.enfants.mesEtoiles.titreDe(PRENOM)).toBe("Élève 1's stars");
    expect(en.personne.ideeDe("Bob")).toBe("Bob's idea");
    expect(fr.enfants.mesEtoiles.titreDe(PRENOM)).toBe("Les étoiles d'Élève 1");
    expect(en.grammaire.enumerer(["A", "B", "C"])).toBe("A, B and C");
    expect(en.grammaire.enumerer(["A"])).toBe("A");
    expect(en.grammaire.enumerer([])).toBe("");
    expect(fr.grammaire.enumerer(["A", "B", "C"])).toBe("A, B et C");
  });

  it("dates relatives", () => {
    expect([en.temps.aujourdhui, en.temps.demain, en.temps.hier]).toEqual(["today", "tomorrow", "yesterday"]);
    expect(en.temps.aHeure("tomorrow", "18:00")).toBe("tomorrow at 18:00");
  });
});
