// Lot P3-f, CA14 et CA15 (analyse 3.4 et 3.5) : dates, rythmes et données
// livrées dans la langue courante ; en français, les sorties d'avant.
import { describe, expect, it } from "vitest";
import { AVATARS_KAWAII, libelleAvatar } from "../src/donnees/avatars.ts";
import { IDEES_ENVIES, titreIdeeEnvie } from "../src/donnees/envies.ts";
import { chercherIcones } from "../src/donnees/icones-mdi.ts";
import { motIdee, TUILES_IDEES } from "../src/donnees/idees.ts";
import { libellePicto, PICTOS } from "../src/donnees/pictos.ts";
import { datePuce, enumerer, heureEnClair, resumeRegle } from "../src/etat/recurrence.ts";
import { depuisInstantane } from "../src/etat/tableau.ts";
import {
  formaterDateCourte,
  formaterEcheance,
  formaterHorodatageLong,
} from "../src/etat/temps.ts";
import { definirLangue } from "../src/i18n/langue.ts";
import { instantane, regle } from "./outils/donnees.ts";

const MAINTENANT = new Date(2026, 10, 28, 9, 0); // samedi 28 novembre 2026
const etat = depuisInstantane(instantane());

describe("dates (CA15)", () => {
  it("anglais : « 15 Dec », jours, today, tomorrow, yesterday, « tomorrow at 18:00 »", () => {
    definirLangue("en");
    expect(formaterDateCourte("2026-12-15")).toBe("15 Dec");
    expect(formaterEcheance({ date: "2026-11-28", heure: null }, MAINTENANT)).toBe("today");
    expect(formaterEcheance({ date: "2026-11-29", heure: "18:00" }, MAINTENANT)).toBe("tomorrow at 18:00");
    expect(formaterEcheance({ date: "2026-11-27", heure: null }, MAINTENANT)).toBe("yesterday");
    expect(formaterEcheance({ date: "2026-12-03", heure: null }, MAINTENANT)).toBe("Thursday");
    expect(formaterEcheance({ date: "2026-12-05", heure: null }, MAINTENANT)).toBe("5 Dec");
    expect(formaterHorodatageLong("2026-12-15T12:00:00")).toBe("15 December 2026");
  });

  it("français : sorties inchangées", () => {
    expect(formaterDateCourte("2026-12-15")).toBe("15 déc.");
    expect(formaterEcheance({ date: "2026-11-29", heure: "18:00" }, MAINTENANT)).toBe("demain à 18:00");
    expect(formaterEcheance({ date: "2026-12-03", heure: null }, MAINTENANT)).toBe("jeudi");
    expect(formaterHorodatageLong("2026-12-15T12:00:00")).toBe("15 décembre 2026");
  });

  it("le cache des formats est par langue", () => {
    expect(formaterDateCourte("2026-12-15")).toBe("15 déc.");
    definirLangue("en");
    expect(formaterDateCourte("2026-12-15")).toBe("15 Dec");
    definirLangue("fr");
    expect(formaterDateCourte("2026-12-15")).toBe("15 déc.");
  });
});

describe("rythmes des tâches récurrentes (CA15)", () => {
  it("anglais : résumés, puces datées en en-GB", () => {
    definirLangue("en");
    expect(resumeRegle(regle(), etat)).toBe(
      "Every week on Monday and Thursday, before 20:00, taking turns: Enfant 1, Enfant 2; the next one appears as soon as the previous one is done",
    );
    expect(resumeRegle(regle({ regle: "FREQ=DAILY;INTERVAL=2", qui: { mode: "premier", membres: [] }, modele: { ...regle().modele, groupe: "enfants" } }), etat)).toContain(
      "Every 2 days",
    );
    expect(resumeRegle(regle({ regle: "FREQ=MONTHLY;BYMONTHDAY=1" }), etat)).toMatch(/^Every month on the 1st/);
    expect(resumeRegle(regle({ regle: "FREQ=MONTHLY;BYMONTHDAY=-1" }), etat)).toMatch(/^Every month on the last day/);
    expect(
      resumeRegle(regle({ fin: { type: "le", date: "2027-06-30", nombre: null }, apparition: "le_jour_meme" }), etat),
    ).toContain(", until 30 Jun 2027; the card appears on the day");
    expect(resumeRegle(regle({ fin: { type: "apres", date: null, nombre: 1 } }), etat)).toContain(", once");
    expect(datePuce("2026-12-03")).toBe("Thu 3 Dec");
    expect(heureEnClair("08:05")).toBe("08:05");
    expect(enumerer(["A", "B", "C"])).toBe("A, B and C");
  });

  it("français : inchangé", () => {
    expect(resumeRegle(regle({ regle: "FREQ=MONTHLY;BYMONTHDAY=1" }), etat)).toMatch(/^Tous les mois le 1er/);
    expect(enumerer(["A", "B", "C"])).toBe("A, B et C");
  });
});

describe("données livrées (CA14)", () => {
  it("pictos, avatars, envies et idées dans la langue courante ; emojis et identifiants inchangés", () => {
    const dents = PICTOS.find((p) => p.id === "dents");
    expect(dents && libellePicto(dents)).toBe("Dents");
    const renard = AVATARS_KAWAII[0];
    expect(libelleAvatar(renard)).toBe("Renard");
    expect(titreIdeeEnvie(IDEES_ENVIES[0])).toBe("Une histoire en plus ce soir");
    expect(motIdee(TUILES_IDEES[0])).toBe("Jouer");
    definirLangue("en");
    expect(dents && libellePicto(dents)).toBe("Teeth");
    expect(dents?.emoji).toBe("🪥");
    expect(libelleAvatar(renard)).toBe("Fox");
    expect(titreIdeeEnvie(IDEES_ENVIES[0])).toBe("An extra story tonight");
    expect(motIdee(TUILES_IDEES[0])).toBe("Play");
    expect(PICTOS).toHaveLength(28);
  });

  it("recherche d'icônes : « dishes » et « teeth » en anglais, « vaisselle » et « dents » en français", () => {
    expect(chercherIcones("vaisselle").map((i) => i.nom)).toContain("mdi:dishwasher");
    expect(chercherIcones("dents").map((i) => i.nom)).toContain("mdi:toothbrush");
    expect(chercherIcones("dishes")).toEqual([]);
    definirLangue("en");
    expect(chercherIcones("dishes").map((i) => i.nom)).toContain("mdi:dishwasher");
    expect(chercherIcones("teeth").map((i) => i.nom)).toContain("mdi:toothbrush");
    // Le nom technique de l'icône marche toujours.
    expect(chercherIcones("broom").map((i) => i.nom)).toContain("mdi:broom");
  });
});
