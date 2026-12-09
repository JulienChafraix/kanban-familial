// P3-e, CA22 à CA24 : logique pure des modèles de tâches (etat/modeles.ts).
import { describe, expect, it } from "vitest";
import type { Membre } from "../src/api/types.ts";
import {
  avertissements,
  brouillonDepuisModele,
  brouillonDepuisTicket,
  brouillonNouveau,
  champsModele,
  deplacer,
  difference,
  echeanceDeType,
  echeancesChoisir,
  entiteBouton,
  libelleCreerPour,
  libelleEcheance,
  membresProposes,
  modelesActifs,
  modelesArchives,
  raisonInutilisable,
  remplacements,
  resumeCourt,
  resumeEnClair,
} from "../src/etat/modeles.ts";
import { depuisInstantane } from "../src/etat/tableau.ts";
import { definirLangue } from "../src/i18n/langue.ts";
import { ENFANT_1, ENFANT_2, instantane, membres, modele, PARENT_B, projets, quatreModeles, ticket } from "./outils/donnees.ts";

const etat = (options: Parameters<typeof instantane>[0] = {}) =>
  depuisInstantane(instantane({ modeles: quatreModeles(), ...options }));

const archiver = (liste: Membre[], id: string) => liste.map((m) => (m.id === id ? { ...m, archive: true } : m));

describe("listes", () => {
  it("modelesActifs : ordre, puis création ; archivés à part", () => {
    const e = etat({
      modeles: [
        modele({ id: "b", ordre: 2 }),
        modele({ id: "a", ordre: 2, cree_le: "2026-11-01T00:00:00+00:00" }),
        modele({ id: "c", ordre: 1 }),
        modele({ id: "x", ordre: 0, archive: true }),
      ],
    });
    expect(modelesActifs(e).map((m) => m.id)).toEqual(["c", "a", "b"]);
    expect(modelesArchives(e).map((m) => m.id)).toEqual(["x"]);
    expect(modelesActifs(depuisInstantane(instantane()))).toEqual([]);
  });

  it("deplacer : bornes respectées", () => {
    expect(deplacer(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
    expect(deplacer(["a", "b", "c"], 2, 0)).toEqual(["c", "a", "b"]);
    expect(deplacer(["a", "b"], 5, 0)).toEqual(["a", "b"]);
    expect(deplacer(["a", "b"], 0, 9)).toEqual(["b", "a"]);
  });
});

describe("résumés", () => {
  it("court : les trois « pour », ★ pour un coup de main, nature nulle lue sur le projet", () => {
    const e = etat();
    const [linge, table, cartable, courses] = modelesActifs(e);
    expect(resumeCourt(linge, e)).toBe("Un pour chacun : Enfant 1, Enfant 2 · aujourd'hui 19:00 · Maison");
    expect(resumeCourt(table, e)).toBe("Groupe Enfants, le premier qui le prend · aujourd'hui · Quotidien · ★");
    // Nature nulle : celle du projet École (obligation), sans ★.
    expect(resumeCourt(cartable, e)).toBe("Un pour chacun : Enfant 1, Enfant 2 · demain · École");
    expect(resumeCourt(courses, e)).toBe("Tous ensemble : Enfant 1, Enfant 2 · aujourd'hui · Maison · ★");
  });

  it("échéances, membre archivé et personne", () => {
    expect(libelleEcheance({ type: "aucune", jours: null })).toBe("sans échéance");
    expect(libelleEcheance({ type: "dans_n_jours", jours: 3 })).toBe("dans 3 jours");
    expect(libelleEcheance({ type: "dans_n_jours", jours: 1 })).toBe("dans 1 jour");
    expect(libelleEcheance({ type: "dans_n_jours", jours: null })).toBe("dans 1 jour");
    const e = etat({ membres: archiver(membres(), ENFANT_2) });
    const m = modele({ echeance: { type: "aucune", jours: null } });
    expect(resumeCourt(m, e)).toBe("Un pour chacun : Enfant 1, Enfant 2 (archivé) · sans échéance · Maison");
    expect(resumeCourt(modele({ membres: [] }), e)).toContain("personne pour l'instant");
    expect(resumeCourt(modele({ membres: ["inconnu"], contenu: { ...m.contenu, projet: "x" } }), e)).toBe(
      "Un pour chacun : inconnu · aujourd'hui 19:00",
    );
  });

  it("en clair : chacun, ensemble, groupe, natures", () => {
    const e = etat();
    const [linge, table, , courses] = modelesActifs(e);
    expect(resumeEnClair(linge, e)).toBe(
      "Un ticket pour chacun : Enfant 1, Enfant 2 · aujourd'hui à 19:00 · Maison · à faire quand même, sans étoile. Une personne qui a encore le sien n'en reçoit pas un second.",
    );
    expect(resumeEnClair(courses, e)).toBe(
      "Un seul ticket, pour Enfant 1, Enfant 2 ensemble · aujourd'hui · Maison · coup de main (une étoile pour chaque enfant).",
    );
    expect(resumeEnClair(table, e)).toBe(
      "Un ticket pour le groupe Enfants, pris par le premier qui dit « C'est moi » · aujourd'hui · Quotidien · coup de main (une étoile pour chaque enfant).",
    );
  });
});

describe("avertissements et lignes grisées", () => {
  it("projet, groupe, membres archivés", () => {
    const liste = projets().map((p) => (p.id === "maison" ? { ...p, archive: true } : p));
    const e = etat({ projets: liste, membres: archiver(membres(), ENFANT_2) });
    const [linge, table] = modelesActifs(e);
    expect(avertissements(linge, e)).toEqual([
      "Le projet Maison est archivé : ce modèle ne peut pas servir.",
      "Enfant 2 est archivé : il sera ignoré.",
    ]);
    expect(raisonInutilisable(linge, e)).toBe("Projet Maison archivé");
    expect(avertissements(table, e)).toEqual([]);
    expect(raisonInutilisable(table, e)).toBeNull();
    const groupes = instantane().groupes.map((g) => (g.id === "enfants" ? { ...g, archive: true } : g));
    const e2 = etat({ groupes });
    expect(avertissements(modelesActifs(e2)[1], e2)).toEqual([
      "Le groupe Enfants est archivé : ce modèle ne peut pas servir.",
    ]);
    expect(raisonInutilisable(modelesActifs(e2)[1], e2)).toBe("Groupe Enfants archivé");
  });

  it("aucun membre actif", () => {
    const e = etat({ membres: archiver(archiver(membres(), ENFANT_1), ENFANT_2) });
    const linge = modelesActifs(e)[0];
    expect(avertissements(linge, e)).toContain("Aucun membre actif : ce modèle ne peut pas servir.");
    expect(raisonInutilisable(linge, e)).toBe("Aucun membre actif");
  });
});

describe("« Choisir… »", () => {
  it("membres proposés : enfants actifs et membres du modèle, cochés ceux du modèle", () => {
    const e = etat();
    const proposes = membresProposes(modele({ membres: [ENFANT_2, PARENT_B] }), e);
    expect(proposes.map((p) => [p.membre.id, p.coche])).toEqual([
      [PARENT_B, true],
      [ENFANT_1, false],
      [ENFANT_2, true],
    ]);
  });

  it("échéances proposées, remplacements, libellé", () => {
    const e = etat();
    const linge = modele();
    expect(echeancesChoisir(linge).map((x) => x.type)).toEqual(["aujourd_hui", "demain", "aucune"]);
    const dans = modele({ echeance: { type: "dans_n_jours", jours: 4 } });
    expect(echeancesChoisir(dans)[3]).toEqual({ type: "dans_n_jours", jours: 4 });
    expect(remplacements(linge, [ENFANT_1, ENFANT_2], linge.echeance)).toEqual({});
    expect(remplacements(linge, [ENFANT_1], { type: "demain", jours: null })).toEqual({
      membres: [ENFANT_1],
      echeance: { type: "demain", jours: null },
    });
    const table = modelesActifs(e)[1];
    expect(remplacements(table, [ENFANT_1], table.echeance)).toEqual({});
    expect(libelleCreerPour(linge, [ENFANT_1, ENFANT_2], e)).toBe("Créer pour Enfant 1 et Enfant 2");
    expect(libelleCreerPour(linge, [ENFANT_1], e)).toBe("Créer pour Enfant 1");
    expect(libelleCreerPour(linge, [PARENT_B, ENFANT_1, "x"], e)).toBe("Créer pour Parent B, Enfant 1 et x");
    expect(libelleCreerPour(linge, [], e)).toBe("Choisissez au moins une personne");
    expect(libelleCreerPour(table, [], e)).toBe("Créer pour le groupe Enfants");
    // P3-f : l'énumération suit la langue (« and », pas « et »).
    definirLangue("en");
    expect(libelleCreerPour(linge, [PARENT_B, ENFANT_1, ENFANT_2], e)).toBe("Add for Parent B, Enfant 1 and Enfant 2");
  });
});

describe("fiche du modèle", () => {
  it("nouveau brouillon : chacun, aujourd'hui, nature du projet", () => {
    const b = brouillonNouveau(etat());
    expect(b.pour).toBe("chacun");
    expect(b.contenu.projet).toBe("quotidien");
    expect(b.contenu.nature).toBe("coup_de_main");
    expect(b.echeance).toEqual({ type: "aujourd_hui", jours: null });
    const vide = brouillonNouveau(etat({ projets: [] }));
    expect(vide.contenu.projet).toBe("");
    expect(vide.contenu.nature).toBe("coup_de_main");
  });

  it("depuis un ticket : groupe, un ou plusieurs assignés, aucun ; échéance 0, 1, N, passée, absente", () => {
    const e = etat();
    const base = { titre: "Ranger son linge", projet: "maison", etiquettes: ["linge"], picto: "🧺" };
    const groupe = brouillonDepuisTicket(ticket({ ...base, groupe: "enfants" }), "2026-12-08", e);
    expect([groupe.pour, groupe.membres, groupe.contenu.groupe]).toEqual(["groupe", [], "enfants"]);
    expect(groupe.echeance.type).toBe("aucune");
    const deux = brouillonDepuisTicket(
      ticket({ ...base, assignes: [ENFANT_1, ENFANT_2], echeance: { date: "2026-12-08", heure: "19:00" } }),
      "2026-12-08",
      e,
    );
    expect([deux.pour, deux.membres, deux.echeance.type, deux.contenu.heure]).toEqual([
      "chacun",
      [ENFANT_1, ENFANT_2],
      "aujourd_hui",
      "19:00",
    ]);
    expect(deux.nom).toBe("Ranger son linge");
    expect(deux.contenu.etiquettes).toEqual(["linge"]);
    const aucun = brouillonDepuisTicket(ticket({ ...base, echeance: { date: "2026-12-09", heure: null } }), "2026-12-08", e);
    expect([aucun.pour, aucun.membres, aucun.echeance.type]).toEqual(["chacun", [], "demain"]);
    const n = brouillonDepuisTicket(ticket({ echeance: { date: "2026-12-12", heure: null } }), "2026-12-08", e);
    expect(n.echeance).toEqual({ type: "dans_n_jours", jours: 4 });
    const passee = brouillonDepuisTicket(ticket({ echeance: { date: "2026-12-01", heure: "08:00" } }), "2026-12-08", e);
    expect([passee.echeance.type, passee.contenu.heure]).toEqual(["aucune", null]);
    const groupeAssigne = brouillonDepuisTicket(ticket({ groupe: "enfants", assignes: [ENFANT_1] }), "2026-12-08", e);
    expect([groupeAssigne.pour, groupeAssigne.contenu.groupe]).toEqual(["chacun", null]);
  });

  it("champs envoyés : nom = titre, nature explicite, groupe et membres selon « pour »", () => {
    const e = etat();
    const cartable = modelesActifs(e)[2];
    const b = brouillonDepuisModele(cartable, e);
    expect(b.contenu.nature).toBe("obligatoire");
    const champs = champsModele({ ...b, contenu: { ...b.contenu, titre: "  Cartable " } }, e);
    expect(champs.nom).toBe("Cartable");
    expect(champs.contenu.titre).toBe("Cartable");
    expect(champs.contenu.nature).toBe("obligatoire");
    const groupe = champsModele({ ...b, pour: "groupe", contenu: { ...b.contenu, groupe: "enfants" } }, e);
    expect([groupe.membres, groupe.contenu.groupe]).toEqual([[], "enfants"]);
    const sans = champsModele(
      { ...b, contenu: { ...b.contenu, heure: "19:00", groupe: "enfants" }, echeance: { type: "aucune", jours: 3 } },
      e,
    );
    expect([sans.contenu.heure, sans.contenu.groupe, sans.echeance]).toEqual([null, null, { type: "aucune", jours: null }]);
  });

  it("différence : seulement ce qui change", () => {
    const e = etat();
    const linge = modele();
    const champs = champsModele(brouillonDepuisModele(linge, e), e);
    expect(difference(linge, champs)).toEqual({});
    const autre = { ...champs, nom: "Linge", membres: [ENFANT_1], echeance: { type: "demain" as const, jours: null } };
    expect(Object.keys(difference(linge, autre)).sort()).toEqual(["echeance", "membres", "nom"]);
    expect(Object.keys(difference(linge, { ...champs, pour: "ensemble", contenu: { ...champs.contenu, titre: "X" } })).sort()).toEqual([
      "contenu",
      "pour",
    ]);
  });

  it("échéance d'un type : le nombre de jours garde sa valeur", () => {
    expect(echeanceDeType("dans_n_jours", { type: "aucune", jours: null })).toEqual({ type: "dans_n_jours", jours: 1 });
    expect(echeanceDeType("dans_n_jours", { type: "aucune", jours: 5 })).toEqual({ type: "dans_n_jours", jours: 5 });
    expect(echeanceDeType("demain", { type: "dans_n_jours", jours: 5 })).toEqual({ type: "demain", jours: 5 });
  });
});

describe("Home Assistant", () => {
  it("entiteBouton : trouvé (renommé dans HA), absent", () => {
    const etats = {
      "button.linge_des_enfants": { attributes: { modele_id: "linge" } },
      "sensor.autre": { attributes: { modele_id: "linge" } },
      "button.autre": { attributes: {} },
    };
    expect(entiteBouton("linge", etats)).toBe("button.linge_des_enfants");
    expect(entiteBouton("table", etats)).toBeNull();
    expect(entiteBouton("linge", null)).toBeNull();
  });
});
