// P3-a, CA20, CA21 : logique pure du formulaire « Répéter » (etat/recurrence.ts).
import { describe, expect, it } from "vitest";
import type { BrouillonRecurrence } from "../src/etat/recurrence.ts";
import {
  APPARITIONS,
  apparitionDe,
  brouillonDepuisRegle,
  brouillonRecurrenceNouveau,
  champsApercu,
  champsCreationRegle,
  choisirFrequence,
  datePrevue,
  datePuce,
  deplacerMembre,
  depuisRrule,
  differenceRegle,
  enumerer,
  erreursRegleDepuisServeur,
  heureApparitionDe,
  heureApparitionEnvoyee,
  heureEnClair,
  modeleDepuisFiche,
  modeleEdite,
  prochaineDeCarte,
  prochaineEnClair,
  regleAttend,
  resumeEnClair,
  rythmeChange,
  validerRecurrence,
  versRrule,
} from "../src/etat/recurrence.ts";
import { brouillonDepuisTicket } from "../src/etat/fiche.ts";
import { depuisInstantane } from "../src/etat/tableau.ts";
import { definirLangue } from "../src/i18n/langue.ts";
import { carteRecurrente, ENFANT_1, ENFANT_2, instantane, membres, regle } from "./outils/donnees.ts";

const etat = depuisInstantane(instantane());

function b(champs: Partial<BrouillonRecurrence> = {}): BrouillonRecurrence {
  return {
    ...brouillonRecurrenceNouveau("2026-11-30", "semaine"),
    jours: [0, 3],
    membres: [ENFANT_1, ENFANT_2],
    ...champs,
  };
}

describe("RRULE", () => {
  it.each([
    [b({ frequence: "jour" }), "FREQ=DAILY"],
    [b({ frequence: "jour", intervalle: 2 }), "FREQ=DAILY;INTERVAL=2"],
    [b(), "FREQ=WEEKLY;BYDAY=MO,TH"],
    [b({ jours: [3, 0, 6] }), "FREQ=WEEKLY;BYDAY=MO,TH,SU"],
    [b({ intervalle: 2, jours: [0] }), "FREQ=WEEKLY;INTERVAL=2;BYDAY=MO"],
    [b({ frequence: "mois", jourMois: 5 }), "FREQ=MONTHLY;BYMONTHDAY=5"],
    [b({ frequence: "mois", jourMois: -1, intervalle: 3 }), "FREQ=MONTHLY;INTERVAL=3;BYMONTHDAY=-1"],
    // Après avoir été finie : ni jours ni jour du mois.
    [b({ base: "apres_fin", intervalle: 2 }), "FREQ=WEEKLY;INTERVAL=2"],
    [b({ base: "apres_fin", frequence: "mois" }), "FREQ=MONTHLY"],
  ])("versRrule %#", (brouillon, attendu) => {
    expect(versRrule(brouillon)).toBe(attendu);
    // Aller-retour.
    const relu = depuisRrule(attendu);
    expect(versRrule({ ...brouillon, ...relu })).toBe(attendu);
  });

  it("depuisRrule lit la forme canonique du serveur (INTERVAL=1, jours dans l'ordre)", () => {
    expect(depuisRrule("FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,TH")).toEqual({
      frequence: "semaine",
      intervalle: 1,
      jours: [0, 3],
      jourMois: 1,
    });
    expect(depuisRrule("FREQ=MONTHLY;BYMONTHDAY=-1").jourMois).toBe(-1);
  });

  it("brouillon depuis une règle enregistrée", () => {
    const r = brouillonDepuisRegle(regle());
    expect(r).toMatchObject({
      frequence: "semaine",
      base: "dates_fixes",
      jours: [0, 3],
      heure: "20:00",
      mode: "tour_de_role",
      membres: [ENFANT_1, ENFANT_2],
      fin: "jamais",
    });
  });
});

/** P3-d : suffixe du mode par défaut, « le jour même ». */
const JM = " ; la carte apparaît le jour même";

describe("résumé en clair (3.10.3)", () => {
  const t = (champs: Partial<BrouillonRecurrence>) => resumeEnClair(b(champs), etat);

  it.each([
    [{ frequence: "jour" as const, membres: [] }, "Tous les jours"],
    [{ frequence: "jour" as const, intervalle: 2, membres: [] }, "Tous les 2 jours"],
    [{ membres: [] }, "Toutes les semaines le lundi et le jeudi"],
    [{ intervalle: 2, jours: [0], membres: [] }, "Toutes les 2 semaines le lundi"],
    [{ frequence: "mois" as const, jourMois: 5, membres: [] }, "Tous les mois le 5"],
    [{ frequence: "mois" as const, jourMois: 1, membres: [] }, "Tous les mois le 1er"],
    [{ frequence: "mois" as const, intervalle: 3, jourMois: -1, membres: [] }, "Tous les 3 mois le dernier jour"],
    [{ base: "apres_fin" as const, frequence: "jour" as const, membres: [] }, "1 jour après avoir été finie"],
    [{ base: "apres_fin" as const, intervalle: 2, membres: [] }, "2 semaines après avoir été finie"],
    [{ base: "apres_fin" as const, frequence: "mois" as const, membres: [] }, "1 mois après avoir été finie"],
    [{ membres: [], heure: "20:00" }, "Toutes les semaines le lundi et le jeudi, avant 20 h"],
    [{ membres: [], heure: "07:30" }, "Toutes les semaines le lundi et le jeudi, avant 7 h 30"],
    [{ jours: [0, 2, 4], membres: [] }, "Toutes les semaines le lundi, le mercredi et le vendredi"],
    [{ mode: "ensemble" as const }, "Toutes les semaines le lundi et le jeudi, tous ensemble : Enfant 1 et Enfant 2"],
    [{ mode: "premier" as const, groupe: "enfants" }, "Toutes les semaines le lundi et le jeudi, pour le premier du groupe Enfants qui la prend"],
    [{ membres: [], fin: "le" as const, finDate: "2027-01-31" }, "Toutes les semaines le lundi et le jeudi, jusqu'au 31 janv. 2027"],
    [{ membres: [], fin: "apres" as const, finNombre: 10 }, "Toutes les semaines le lundi et le jeudi, 10 fois"],
  ])("%#", (champs, attendu) => {
    expect(t(champs)).toBe(`${attendu}${JM}`);
  });

  it("exemple du brief (jeu neutre) : jours, rotation dans l'ordre choisi", () => {
    expect(t({})).toBe(`Toutes les semaines le lundi et le jeudi, à tour de rôle : Enfant 1, Enfant 2${JM}`);
    expect(t({ membres: [ENFANT_2, ENFANT_1] })).toBe(
      `Toutes les semaines le lundi et le jeudi, à tour de rôle : Enfant 2, Enfant 1${JM}`,
    );
  });

  it("un membre archivé porte la mention d'archive", () => {
    const liste = membres().map((m) => (m.id === ENFANT_2 ? { ...m, archive: true } : m));
    const avecArchive = depuisInstantane(instantane({ membres: liste }));
    expect(resumeEnClair(b(), avecArchive)).toBe(
      `Toutes les semaines le lundi et le jeudi, à tour de rôle : Enfant 1, Enfant 2 (archivé)${JM}`,
    );
  });

  it("une fois : rien ; outils de mise en forme", () => {
    expect(t({ frequence: "une_fois" })).toBe("");
    expect(enumerer(["A"])).toBe("A");
    expect(enumerer(["A", "B", "C"])).toBe("A, B et C");
    expect(heureEnClair("09:05")).toBe("9 h 05");
    expect(datePuce("2026-12-03")).toBe("jeu. 3 déc.");
    expect(
      prochaineEnClair(
        { occurrence: 2, date: "2026-12-03", heure: null, assignes: [ENFANT_2], groupe: null, estimee: false },
        etat,
      ),
    ).toBe("jeu. 3 déc., Enfant 2");
    expect(
      prochaineEnClair(
        { occurrence: 2, date: "2026-12-03", heure: null, assignes: [], groupe: "enfants", estimee: false },
        etat,
      ),
    ).toBe("jeu. 3 déc., le premier qui la prend");
  });
});

describe("validation locale", () => {
  it.each([
    [{ jours: [] }, "jours", "Choisis au moins un jour."],
    [{ membres: [] }, "qui", "Choisis au moins une personne."],
    [{ mode: "ensemble" as const, membres: [] }, "qui", "Choisis au moins une personne."],
    [{ mode: "premier" as const, groupe: null }, "qui", "Choisis le groupe qui pourra la prendre."],
    [{ fin: "le" as const, finDate: "" }, "fin", "Choisis la date de fin."],
    [{ fin: "apres" as const, finNombre: 0 }, "fin", "De 1 à 999 fois."],
    [{ fin: "apres" as const, finNombre: 1000 }, "fin", "De 1 à 999 fois."],
    [{ intervalle: 100 }, "rythme", "De 1 à 99."],
  ])("%#", (champs, partie, message) => {
    expect(validerRecurrence(b(champs))).toEqual({ [partie]: message });
  });

  it("une semaine après la fin n'a pas de jours ; une fois : rien à valider", () => {
    expect(validerRecurrence(b({ base: "apres_fin", jours: [] }))).toEqual({});
    expect(validerRecurrence(b({ frequence: "une_fois", membres: [] }))).toEqual({});
    expect(validerRecurrence(b({ debut: "" }), true)).toEqual({ debut: "Choisis la date de début." });
  });
});

describe("champs envoyés", () => {
  it("création : RRULE, base, début, qui, fin et modèle de la fiche", () => {
    const fiche = {
      ...brouillonDepuisTicket(carteRecurrente({ titre: " Sortir les poubelles " }), etat),
      natureTouchee: false,
    };
    const r = b({ heure: "20:00", fin: "apres", finNombre: 10 });
    expect(champsCreationRegle(r, modeleDepuisFiche(fiche, r))).toEqual({
      regle: "FREQ=WEEKLY;BYDAY=MO,TH",
      base: "dates_fixes",
      apparition: "le_jour_meme",
      debut: "2026-11-30",
      qui: { mode: "tour_de_role", membres: [ENFANT_1, ENFANT_2] },
      fin: { type: "apres", nombre: 10 },
      modele: {
        titre: "Sortir les poubelles",
        projet: "quotidien",
        description: "",
        priorite: "normale",
        etiquettes: [],
        groupe: null,
        heure: "20:00",
        picto: "🗑️",
        nature: null,
      },
    });
    // Premier : pas de membres, le groupe va au modèle.
    const premier = b({ mode: "premier", groupe: "enfants" });
    expect(champsCreationRegle(premier, modeleDepuisFiche(fiche, premier))).toMatchObject({
      qui: { mode: "premier", membres: [] },
      modele: { groupe: "enfants", heure: null },
    });
  });

  it("aperçu : brouillon de création (début) ou d'édition (règle)", () => {
    expect(champsApercu(b({ heure: "20:00" }), null)).toEqual({
      regle: "FREQ=WEEKLY;BYDAY=MO,TH",
      base: "dates_fixes",
      qui: { mode: "tour_de_role", membres: [ENFANT_1, ENFANT_2] },
      nombre: 3,
      debut: "2026-11-30",
      heure: "20:00",
    });
    expect(champsApercu(b({ mode: "premier", groupe: "enfants", fin: "le", finDate: "2027-01-31" }), "poubelles")).toEqual({
      regle: "FREQ=WEEKLY;BYDAY=MO,TH",
      base: "dates_fixes",
      qui: { mode: "premier", membres: [] },
      nombre: 3,
      recurrence_id: "poubelles",
      fin: { type: "le", date: "2027-01-31" },
      groupe: "enfants",
    });
    // Relecture P3-d : la case « Recalculer » (édition seulement).
    expect(champsApercu(b(), "poubelles", 3, true)).toMatchObject({ recurrence_id: "poubelles", recalculer: true });
    expect(champsApercu(b(), null, 3, true)).not.toHaveProperty("recalculer");
    expect(champsApercu(b(), "poubelles", 3, false)).not.toHaveProperty("recalculer");
  });

  it("differenceRegle : rien, le rythme, qui, la fin, le modèle", () => {
    const r = regle();
    const brouillon = brouillonDepuisRegle(r);
    expect(differenceRegle(r, brouillon, r.modele)).toEqual({});
    expect(rythmeChange(r, brouillon)).toBe(false);
    expect(differenceRegle(r, { ...brouillon, jours: [0] }, r.modele)).toEqual({ regle: "FREQ=WEEKLY;BYDAY=MO" });
    expect(rythmeChange(r, { ...brouillon, jours: [0] })).toBe(true);
    expect(differenceRegle(r, { ...brouillon, base: "apres_fin" }, r.modele)).toEqual({
      base: "apres_fin",
      regle: "FREQ=WEEKLY",
    });
    expect(differenceRegle(r, { ...brouillon, membres: [ENFANT_2, ENFANT_1] }, r.modele)).toEqual({
      qui: { mode: "tour_de_role", membres: [ENFANT_2, ENFANT_1] },
    });
    expect(rythmeChange(r, { ...brouillon, membres: [ENFANT_2] })).toBe(true);
    expect(differenceRegle(r, { ...brouillon, fin: "apres", finNombre: 5 }, r.modele)).toEqual({
      fin: { type: "apres", nombre: 5 },
    });
    expect(differenceRegle(r, brouillon, { ...r.modele, titre: "Sortir le bac" })).toEqual({
      modele: { ...r.modele, titre: "Sortir le bac" },
    });
  });

  it("modeleEdite : seuls les champs partagés changés dans la fiche passent au modèle", () => {
    const r = regle();
    const carte = carteRecurrente({ titre: "Sortir les poubelles (exception)", priorite: "haute" });
    const fiche = brouillonDepuisTicket(carte, etat);
    const brouillon = brouillonDepuisRegle(r);
    // Rien de changé : le modèle reste tel quel, même si la carte diffère.
    expect(modeleEdite(r.modele, carte, fiche, brouillon)).toEqual(r.modele);
    const edite = modeleEdite(r.modele, carte, { ...fiche, titre: "Sortir le bac", nature: "obligatoire" }, {
      ...brouillon,
      heure: "19:00",
    });
    expect(edite).toEqual({ ...r.modele, titre: "Sortir le bac", nature: "obligatoire", heure: "19:00" });
  });
});

describe("outils", () => {
  it("choisir une fréquence reprend les assignés (ordre) ou le groupe de la fiche", () => {
    const une = brouillonRecurrenceNouveau("2026-11-30");
    expect(une.jours).toEqual([0]);
    expect(choisirFrequence(une, "semaine", { assignes: [ENFANT_2, ENFANT_1], groupe: null })).toMatchObject({
      frequence: "semaine",
      mode: "tour_de_role",
      membres: [ENFANT_2, ENFANT_1],
    });
    expect(choisirFrequence(une, "jour", { assignes: [], groupe: "enfants" })).toMatchObject({
      mode: "premier",
      groupe: "enfants",
    });
  });

  it("Avancer et Reculer échangent deux membres, sans sortir de la liste", () => {
    expect(deplacerMembre(["a", "b", "c"], "b", -1)).toEqual(["b", "a", "c"]);
    expect(deplacerMembre(["a", "b", "c"], "b", 1)).toEqual(["a", "c", "b"]);
    expect(deplacerMembre(["a", "b"], "a", -1)).toEqual(["a", "b"]);
  });

  it("erreurs du serveur : sous la partie fautive de « Répéter » ou du modèle", () => {
    const e = { code: "invalid_format", message: "qui.membres : choisissez au moins un membre", champs: ["qui.membres"] };
    expect(erreursRegleDepuisServeur(e)).toEqual({
      repeter: { qui: "qui.membres : choisissez au moins un membre" },
      fiche: {},
      global: null,
    });
    expect(erreursRegleDepuisServeur({ ...e, champs: ["fin.date"] }).repeter).toEqual({ fin: e.message });
    expect(erreursRegleDepuisServeur({ ...e, champs: ["regle"] }).repeter).toEqual({ rythme: e.message });
    expect(erreursRegleDepuisServeur({ ...e, champs: ["modele.titre"] }).fiche).toEqual({ titre: e.message });
    const conflit = erreursRegleDepuisServeur({ code: "conflict", message: "La fin est atteinte." });
    expect(conflit.repeter).toEqual({});
    expect(conflit.global).not.toBeNull();
  });
});

// ---------------------------------------------------------------------------
// P3-d, CA20 et CA21 : le mode d'apparition dans le brouillon et le résumé.

describe("quand la carte apparaît (P3-d)", () => {
  it("brouillon nouveau « le jour même » ; une règle sans le champ (serveur 1.0.0) aussi", () => {
    expect(APPARITIONS).toEqual(["le_jour_meme", "des_que_faite"]);
    expect(brouillonRecurrenceNouveau("2026-11-30", "semaine").apparition).toBe("le_jour_meme");
    expect(brouillonDepuisRegle(regle()).apparition).toBe("des_que_faite");
    const { apparition: _a, ...ancienne } = regle();
    expect(brouillonDepuisRegle(ancienne).apparition).toBe("le_jour_meme");
    expect(apparitionDe(ancienne)).toBe("le_jour_meme");
    expect(apparitionDe(regle())).toBe("des_que_faite");
  });

  it("création : apparition toujours envoyée ; édition : seulement si elle change ; le rythme l'ignore", () => {
    const fiche = { ...brouillonDepuisTicket(carteRecurrente(), etat), natureTouchee: false };
    const r = b({ apparition: "des_que_faite" });
    expect(champsCreationRegle(r, modeleDepuisFiche(fiche, r)).apparition).toBe("des_que_faite");
    const enregistree = regle();
    const meme = brouillonDepuisRegle(enregistree);
    expect(differenceRegle(enregistree, meme, enregistree.modele)).toEqual({});
    const change = { ...meme, apparition: "le_jour_meme" as const };
    expect(differenceRegle(enregistree, change, enregistree.modele)).toEqual({ apparition: "le_jour_meme" });
    expect(rythmeChange(enregistree, change)).toBe(false);
    // Règle sans le champ : « le jour même » n'est pas un changement.
    const { apparition: _a, ...ancienne } = regle();
    expect(differenceRegle(ancienne, brouillonDepuisRegle(ancienne), ancienne.modele)).toEqual({});
    // L'aperçu ne dépend pas du mode.
    expect(champsApercu(change, "poubelles")).toEqual(champsApercu(meme, "poubelles"));
  });

  it("résumé : les deux suffixes (jeu neutre)", () => {
    expect(resumeEnClair(b({ heure: "20:00" }), etat)).toBe(
      "Toutes les semaines le lundi et le jeudi, avant 20 h, à tour de rôle : Enfant 1, Enfant 2 ; la carte apparaît le jour même",
    );
    expect(resumeEnClair(b({ apparition: "des_que_faite" }), etat)).toBe(
      "Toutes les semaines le lundi et le jeudi, à tour de rôle : Enfant 1, Enfant 2 ; la suivante apparaît dès que la précédente est faite",
    );
  });

  it("regleAttend : active et date attendue", () => {
    expect(regleAttend(regle())).toBe(false);
    expect(regleAttend(regle({ attendue_le: "2026-12-10" }))).toBe(true);
    expect(regleAttend(regle({ attendue_le: "2026-12-10", active: false }))).toBe(false);
    const { attendue_le: _x, ...ancienne } = regle();
    expect(regleAttend(ancienne)).toBe(false);
  });

  it("prochaine en clair : « (apparaît ce jour-là) » pour une règle « le jour même »", () => {
    const o = { occurrence: 16, date: "2026-12-10", heure: null, assignes: [ENFANT_2], groupe: null, estimee: false };
    expect(prochaineEnClair(o, etat)).toBe("jeu. 10 déc., Enfant 2");
    expect(prochaineEnClair(o, etat, "des_que_faite")).toBe("jeu. 10 déc., Enfant 2");
    expect(prochaineEnClair(o, etat, "le_jour_meme")).toBe("jeu. 10 déc., Enfant 2 (apparaît ce jour-là)");
  });

  it("prochaineDeCarte : carte ouverte, dernière carte d'une règle qui attend, rien ailleurs", () => {
    const o = { occurrence: 16, date: "2026-12-10", heure: null, assignes: [ENFANT_2], groupe: null, estimee: false };
    const ouverte = { prochaines: [o], terminee: false, carte_ouverte: "carte-15", nb_faites: 14 };
    const attente = { prochaines: [{ ...o, attendue: true }], terminee: false, carte_ouverte: null, nb_faites: 15 };
    const jm = regle({ apparition: "le_jour_meme", attendue_le: "2026-12-10" });
    expect(prochaineDeCarte(regle(), { id: "carte-15", occurrence: 15 }, ouverte, etat)).toBe(
      "Prochaine : jeu. 10 déc., Enfant 2",
    );
    expect(prochaineDeCarte(jm, { id: "carte-15", occurrence: 15 }, attente, etat)).toBe(
      "Prochaine : jeu. 10 déc., Enfant 2 (apparaît ce jour-là)",
    );
    expect(prochaineDeCarte(jm, { id: "carte-14", occurrence: 14 }, attente, etat)).toBeNull();
    expect(prochaineDeCarte(jm, { id: "carte-15", occurrence: 15 }, null, etat)).toBeNull();
    expect(prochaineDeCarte({ ...jm, active: false }, { id: "carte-15", occurrence: 15 }, attente, etat)).toBeNull();
    // Sans « attendue », une carte qui n'est pas la carte ouverte n'a rien.
    expect(prochaineDeCarte(jm, { id: "carte-15", occurrence: 15 }, { ...ouverte, carte_ouverte: null }, etat)).toBeNull();
  });
});

// P3-i, CA18 et CA19 : l'heure d'apparition dans le brouillon, les champs
// envoyés, la validation, le résumé et « Prochaine ».

describe("heure d'apparition (P3-i)", () => {
  const jm = (champs: Partial<BrouillonRecurrence> = {}) => b({ apparition: "le_jour_meme", ...champs });
  const regleJm = (champs: Parameters<typeof regle>[0] = {}) =>
    regle({ apparition: "le_jour_meme", heure_apparition: "17:30", ...champs });

  it("brouillon : vide par défaut, lu de la règle (absent, serveur 1.5.0 : vide)", () => {
    expect(brouillonRecurrenceNouveau("2026-11-30").heureApparition).toBe("");
    expect(brouillonDepuisRegle(regleJm()).heureApparition).toBe("17:30");
    expect(brouillonDepuisRegle(regle({ heure_apparition: null })).heureApparition).toBe("");
    const { heure_apparition: _h, ...ancienne } = regleJm();
    expect(brouillonDepuisRegle(ancienne).heureApparition).toBe("");
  });

  it("heure envoyée : seulement « le jour prévu » et saisie", () => {
    expect(heureApparitionEnvoyee(jm({ heureApparition: "17:30" }))).toBe("17:30");
    expect(heureApparitionEnvoyee(jm())).toBeNull();
    expect(heureApparitionEnvoyee(b({ apparition: "des_que_faite", heureApparition: "17:30" }))).toBeNull();
    expect(heureApparitionDe(regleJm())).toBe("17:30");
    expect(heureApparitionDe(regleJm({ apparition: "des_que_faite" }))).toBeNull();
    expect(heureApparitionDe(regle({ apparition: "le_jour_meme" }))).toBeNull();
  });

  it("recurrence/creer : la clé seulement si elle est remplie, en « le jour même »", () => {
    const fiche = { ...brouillonDepuisTicket(carteRecurrente(), etat), natureTouchee: false };
    const avec = jm({ heureApparition: "17:30", heure: "18:00" });
    expect(champsCreationRegle(avec, modeleDepuisFiche(fiche, avec)).heure_apparition).toBe("17:30");
    const sans = jm();
    expect("heure_apparition" in champsCreationRegle(sans, modeleDepuisFiche(fiche, sans))).toBe(false);
    const dqf = b({ apparition: "des_que_faite", heureApparition: "17:30" });
    expect("heure_apparition" in champsCreationRegle(dqf, modeleDepuisFiche(fiche, dqf))).toBe(false);
  });

  it("recurrence/modifier : changement, vidage, null au passage en « dès que faite » (H1)", () => {
    const enregistree = regleJm();
    const meme = brouillonDepuisRegle(enregistree);
    expect(differenceRegle(enregistree, meme, enregistree.modele)).toEqual({});
    expect(differenceRegle(enregistree, { ...meme, heureApparition: "18:00" }, enregistree.modele)).toEqual({
      heure_apparition: "18:00",
    });
    expect(differenceRegle(enregistree, { ...meme, heureApparition: "" }, enregistree.modele)).toEqual({
      heure_apparition: null,
    });
    expect(differenceRegle(enregistree, { ...meme, apparition: "des_que_faite" }, enregistree.modele)).toEqual({
      apparition: "des_que_faite",
      heure_apparition: null,
    });
    // Une règle d'un serveur 1.5.0 (sans la clé) : rien à envoyer tant que le champ est vide.
    const { heure_apparition: _h, ...ancienne } = regle({ apparition: "le_jour_meme" });
    expect(differenceRegle(ancienne, brouillonDepuisRegle(ancienne), ancienne.modele)).toEqual({});
    // L'heure n'est pas un rythme.
    expect(rythmeChange(enregistree, { ...meme, heureApparition: "06:00" })).toBe(false);
  });

  it("recurrence/apercu : la clé seulement si elle est envoyée", () => {
    expect(champsApercu(jm({ heureApparition: "17:30" }), null).heure_apparition).toBe("17:30");
    expect("heure_apparition" in champsApercu(jm(), null)).toBe(false);
    expect("heure_apparition" in champsApercu(b({ apparition: "des_que_faite", heureApparition: "17:30" }), "x")).toBe(
      false,
    );
  });

  it("validation locale : échéance plus tôt refusée ; égalité, sans échéance ou « dès que faite » : rien", () => {
    const message =
      "La carte apparaîtrait après son heure d'échéance : choisissez une heure plus tôt, ou videz le champ.";
    expect(validerRecurrence(jm({ heure: "17:00", heureApparition: "17:30" }))).toEqual({ heureApparition: message });
    expect(validerRecurrence(jm({ heure: "17:30", heureApparition: "17:30" }))).toEqual({});
    expect(validerRecurrence(jm({ heure: "", heureApparition: "17:30" }))).toEqual({});
    expect(validerRecurrence(b({ apparition: "des_que_faite", heure: "17:00", heureApparition: "17:30" }))).toEqual({});
  });

  it("refus du serveur : heure_apparition va sous le champ", () => {
    const refus = { code: "invalid_format", message: "heure_apparition : …", champs: ["heure_apparition"] };
    const { repeter, global } = erreursRegleDepuisServeur(refus);
    expect(Object.keys(repeter)).toEqual(["heureApparition"]);
    expect(global).toBeNull();
  });

  it("résumé : « à 17 h 30 » en français, « at 17:30 » en anglais ; sans heure, comme P3-d", () => {
    const r = jm({ heure: "18:00", heureApparition: "17:30" });
    expect(resumeEnClair(r, etat)).toBe(
      "Toutes les semaines le lundi et le jeudi, avant 18 h, à tour de rôle : Enfant 1, Enfant 2 ; la carte apparaît le jour même à 17 h 30",
    );
    expect(resumeEnClair(jm(), etat)).toMatch(/ ; la carte apparaît le jour même$/);
    expect(resumeEnClair(b({ apparition: "des_que_faite", heureApparition: "17:30" }), etat)).toMatch(
      /dès que la précédente est faite$/,
    );
    definirLangue("en");
    expect(resumeEnClair(r, etat)).toMatch(/; the card appears on the day at 17:30$/);
  });

  it("date prévue et « Prochaine » avec l'heure", () => {
    expect(datePrevue("2026-12-10", "17:30")).toBe("jeu. 10 déc. à 17:30");
    expect(datePrevue("2026-12-10", null)).toBe("jeu. 10 déc.");
    const o = { occurrence: 16, date: "2026-12-10", heure: "18:00", assignes: [ENFANT_2], groupe: null, estimee: false };
    expect(prochaineEnClair(o, etat, "le_jour_meme", "17:30")).toBe(
      "jeu. 10 déc. à 17:30, Enfant 2 (apparaît ce jour-là)",
    );
    expect(prochaineEnClair(o, etat, undefined, "17:30")).toBe("jeu. 10 déc. à 17:30, Enfant 2");
    const attente = { prochaines: [{ ...o, attendue: true }], terminee: false, carte_ouverte: null, nb_faites: 15 };
    const r = regleJm({ attendue_le: "2026-12-10" });
    expect(prochaineDeCarte(r, { id: "carte-15", occurrence: 15 }, attente, etat)).toBe(
      "Prochaine : jeu. 10 déc. à 17:30, Enfant 2 (apparaît ce jour-là)",
    );
    definirLangue("en");
    expect(prochaineDeCarte(r, { id: "carte-15", occurrence: 15 }, attente, etat)).toBe(
      "Next: Thu 10 Dec at 17:30, Enfant 2 (appears that day)",
    );
  });
});
