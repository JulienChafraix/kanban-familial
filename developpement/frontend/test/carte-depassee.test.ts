// P3-j, CA25 à CA27 : « Si elle n'est pas faite à temps ? », le résumé, l'aide
// de la carte en retard (Q5) et « Pas faite N fois » dans l'historique.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ApercuRecurrence, Recurrence, Ticket } from "../src/api/types.ts";
import { brouillonDepuisTicket } from "../src/etat/fiche.ts";
import type { BrouillonRecurrence } from "../src/etat/recurrence.ts";
import {
  brouillonDepuisRegle,
  brouillonRecurrenceNouveau,
  carteARetirer,
  champsApercu,
  champsCreationRegle,
  datePuce,
  differenceRegle,
  erreursRegleDepuisServeur,
  modeleDepuisFiche,
  resumeEnClair,
  rythmeChange,
  siDepasseeDe,
} from "../src/etat/recurrence.ts";
import { depuisInstantane } from "../src/etat/tableau.ts";
import { dateLocaleISO } from "../src/etat/temps.ts";
import { definirLangue } from "../src/i18n/langue.ts";
import { styles } from "../src/theme.ts";
import { carteRecurrente, ENFANT_1, ENFANT_2, instantane, regle } from "./outils/donnees.ts";
import { enregistrer, fiche, radio, saisir, tableauGlobal } from "./outils/fiche.ts";
import { nettoyer, stabiliser, stabiliserFaux, texte } from "./outils/monter.ts";

afterEach(() => {
  definirLangue("fr");
  nettoyer();
});

function jour(decalage: number): string {
  const d = new Date();
  d.setDate(d.getDate() + decalage);
  return dateLocaleISO(d);
}

const LBL = "kf-repeter-lbl-depassee";
const APERCU: ApercuRecurrence = {
  prochaines: [],
  terminee: false,
  carte_ouverte: "carte-15",
  nb_faites: 14,
  nb_retirees: 0,
};

/** La carte n° 15, ouverte, dont le jour était hier. */
const enRetard = (champs: Partial<Ticket> = {}) =>
  carteRecurrente({ echeance: { date: jour(-1), heure: "20:00" }, ...champs });

async function ouvrir(t: Ticket, r: Recurrence, apercu: ApercuRecurrence = APERCU, mobile = false) {
  const monte = await tableauGlobal(instantane({ tickets: [t], recurrences: [r] }), mobile);
  monte.connexion.reponses["kanban_familial/recurrence/apercu"] = () => apercu;
  monte.panneau._ouvrirTicket(t.id);
  await stabiliser(monte.panneau);
  return { ...monte, f: fiche(monte.racine) };
}

const aide = (f: HTMLElement) => f.querySelector("#kf-repeter-aide-depassee");
function cocherRecalcul(f: HTMLElement, valeur: boolean): void {
  const c = f.querySelector("input[name=recalculer]") as HTMLInputElement;
  c.checked = valeur;
  c.dispatchEvent(new Event("change"));
}
const groupe = (f: HTMLElement) => f.querySelector(`[aria-labelledby="${LBL}"]`) as HTMLElement;

describe("logique pure (P3-j)", () => {
  const etat = depuisInstantane(instantane());
  const b = (champs: Partial<BrouillonRecurrence> = {}): BrouillonRecurrence => ({
    ...brouillonRecurrenceNouveau("2026-12-13", "jour"),
    membres: [ENFANT_1, ENFANT_2],
    ...champs,
  });

  it("brouillon : « garder » par défaut ; lu de la règle (absent, serveur 1.6.0 : garder)", () => {
    expect(brouillonRecurrenceNouveau("2026-12-13").siDepassee).toBe("garder");
    expect(brouillonDepuisRegle(regle({ si_depassee: "retirer" })).siDepassee).toBe("retirer");
    const { si_depassee: _s, ...ancienne } = regle({ si_depassee: "retirer" });
    expect(siDepasseeDe(ancienne)).toBe("garder");
    expect(differenceRegle(ancienne, brouillonDepuisRegle(ancienne), ancienne.modele)).toEqual({});
  });

  it("recurrence/creer et modifier : seulement si ce n'est pas la valeur en place ; l'aperçu n'en dépend pas", () => {
    const f = { ...brouillonDepuisTicket(carteRecurrente(), etat), natureTouchee: false };
    expect(champsCreationRegle(b(), modeleDepuisFiche(f, b()))).not.toHaveProperty("si_depassee");
    const retirer = b({ siDepassee: "retirer" });
    expect(champsCreationRegle(retirer, modeleDepuisFiche(f, retirer)).si_depassee).toBe("retirer");
    expect(champsApercu(retirer, null)).toEqual(champsApercu(b(), null));
    // Seulement si la carte en retard va être retirée (édition).
    expect(champsApercu(retirer, "poubelles")).not.toHaveProperty("si_depassee");
    expect(champsApercu(retirer, "poubelles", 3, false, true).si_depassee).toBe("retirer");

    for (const [avant, apres] of [["garder", "retirer"], ["retirer", "garder"]] as const) {
      const r = regle({ si_depassee: avant });
      const brouillon = { ...brouillonDepuisRegle(r), siDepassee: apres };
      expect(differenceRegle(r, brouillon, r.modele)).toEqual({ si_depassee: apres });
      // Ce n'est pas un rythme : pas de case « Recalculer ».
      expect(rythmeChange(r, brouillon)).toBe(false);
    }
  });

  it("résumé : rien avec « garder » ; une suite avec « retirer », dans les deux langues", () => {
    const r = b({ siDepassee: "retirer", heureApparition: "17:30" });
    expect(resumeEnClair(b(), etat)).not.toContain("disparaît");
    expect(resumeEnClair(r, etat)).toBe(
      "Tous les jours, à tour de rôle : Enfant 1, Enfant 2 ; la carte apparaît le jour même à 17 h 30 ; pas faite, elle disparaît le lendemain",
    );
    definirLangue("en");
    expect(resumeEnClair(r, etat)).toMatch(/at 17:30; if not done, it disappears the next day$/);
    expect(resumeEnClair(b(), etat)).not.toContain("disappears");
  });

  it("refus du serveur : le message va sous le choix", () => {
    const { repeter, global } = erreursRegleDepuisServeur({
      code: "invalid_format",
      message: "si_depassee : …",
      champs: ["si_depassee"],
    });
    expect(Object.keys(repeter)).toEqual(["siDepassee"]);
    expect(global).toBeNull();
  });

  it("carte retirée au changement d'option : en retard, règle active, sans sursis du jour", () => {
    const avec = (t: Ticket) => depuisInstantane(instantane({ tickets: [t] }));
    const aujourdhui = jour(0);
    const trouve = (t: Ticket, r = regle()) => carteARetirer(r, avec(t), aujourdhui)?.id ?? null;
    expect(trouve(enRetard())).toBe("carte-15");
    expect(trouve(enRetard({ sursis_le: jour(-1) }))).toBe("carte-15");
    expect(trouve(enRetard({ sursis_le: aujourdhui }))).toBeNull();
    expect(trouve(enRetard({ echeance: { date: aujourdhui, heure: "00:01" } }))).toBeNull();
    expect(trouve(enRetard({ echeance: null }))).toBeNull();
    expect(trouve(enRetard({ statut: "fait" }))).toBeNull();
    expect(trouve(enRetard(), regle({ active: false }))).toBeNull();
    expect(trouve(enRetard(), regle({ si_depassee: "retirer" }))).toBeNull();
  });
});

describe("formulaire (CA25, CA26)", () => {
  it("création : deux choix juste après « Quand la carte apparaît-elle ? », « Elle reste » coché ; recurrence/creer", async () => {
    const { panneau, racine, connexion } = await tableauGlobal(instantane());
    connexion.reponses["kanban_familial/recurrence/apercu"] = () => ({ ...APERCU, carte_ouverte: null });
    panneau._ouvrirCreation("a_faire");
    await stabiliser(panneau);
    const f = fiche(racine);
    saisir(f.querySelector("input[name=titre]"), "Fermer les volets");
    radio(f, "kf-fiche-lbl-repeter", "jour").click();
    await stabiliser(panneau);
    (f.querySelector(`kf-repeter button.puce[data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliser(panneau);
    const g = groupe(f);
    expect(g.getAttribute("role")).toBe("radiogroup");
    expect(g.closest(".champ-fiche")?.previousElementSibling?.querySelector("#kf-repeter-lbl-apparition")).not.toBeNull();
    expect(texte(f.querySelector(`#${LBL}`))).toBe("Si elle n'est pas faite à temps ?");
    expect([...g.querySelectorAll("[role=radio]")].map((r) => [texte(r), r.getAttribute("aria-checked")])).toEqual([
      ["Elle reste, en retard La suivante attend qu'elle soit faite.", "true"],
      ["Elle disparaît le lendemain Elle est archivée, pas faite. La suivante arrive à son jour.", "false"],
    ]);
    expect(texte(f.querySelector(".ligne-regle"))).toBe(
      "Si elle n'est pas faite à temps, la carte reste en retard et ne se dédouble pas.",
    );

    // Au clavier : de vrais boutons, atteints avec Tab, activés par Entrée ou Espace.
    const retirer = radio(f, LBL, "retirer");
    expect([retirer.tagName, retirer.type, retirer.tabIndex]).toEqual(["BUTTON", "button", 0]);
    retirer.focus();
    retirer.click();
    await stabiliser(panneau);
    expect(radio(f, LBL, "retirer").getAttribute("aria-checked")).toBe("true");
    expect(racine.activeElement).toBe(radio(f, LBL, "retirer"));
    expect(texte(f.querySelector(".resume-en-clair"))).toMatch(/ ; pas faite, elle disparaît le lendemain$/);
    expect(texte(f.querySelector(".ligne-regle"))).toBe(
      "Si elle n'est pas faite à temps, elle disparaît le lendemain et la suivante prend sa place.",
    );
    expect(aide(f)).toBeNull();
    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes()[0]).toMatchObject({
      type: "kanban_familial/recurrence/creer",
      si_depassee: "retirer",
    });
  });

  it("en anglais", async () => {
    const { panneau, f } = await ouvrir(enRetard(), regle(), { ...APERCU, nb_retirees: 1 });
    definirLangue("en");
    await stabiliser(panneau);
    radio(f, LBL, "retirer").click();
    await stabiliser(panneau);
    expect(texte(f.querySelector(`#${LBL}`))).toBe("If it isn't done in time?");
    expect([...groupe(f).querySelectorAll("[role=radio]")].map((r) => texte(r))).toEqual([
      "It stays, late The next one waits until it's done.",
      "It disappears the next day It is archived as not done. The next one comes on its day.",
    ]);
    expect(texte(aide(f))).toBe(`The late card (${datePuce(jour(-1))}) will disappear right away.`);
    expect(texte(f.querySelector(".ligne-regle"))).toBe(
      "If it isn't done in time, it disappears the next day and the next one takes its place.",
    );
    expect(texte(f.querySelector(".historique-recurrente"))).toContain("Done 14 times already · Not done once · Card no. 15");
  });

  it("téléphone : plein écran, les choix sur une colonne", async () => {
    const { f } = await ouvrir(enRetard(), regle(), APERCU, true);
    expect(f.querySelector("dialog")?.classList.contains("plein-ecran")).toBe(true);
    expect(groupe(f).classList.contains("choix-bases")).toBe(true);
    expect(styles.cssText.replace(/\s+/g, " ")).toMatch(
      /dialog\.plein-ecran \.choix-bases[^{]*\{ grid-template-columns: (minmax\(0, )?1fr\)?;/,
    );
  });

  it("refus du serveur : sous le choix, lié", async () => {
    const { panneau, racine, connexion, f } = await ouvrir(enRetard(), regle());
    radio(f, LBL, "retirer").click();
    await stabiliser(panneau);
    enregistrer(racine);
    await stabiliser(panneau);
    connexion.rejeter({ code: "invalid_format", message: "si_depassee : refusé", champs: ["si_depassee"] });
    await stabiliser(panneau);
    expect(texte(f.querySelector("#kf-repeter-erreur-siDepassee"))).toBe("si_depassee : refusé");
    expect(groupe(f).getAttribute("aria-invalid")).toBe("true");
    expect(groupe(f).getAttribute("aria-describedby")).toBe("kf-repeter-erreur-siDepassee kf-repeter-aide-depassee");
  });
});

describe("aide de la carte en retard (Q5, CA26)", () => {
  it("choisir « Elle disparaît » l'annonce ; seule l'option est envoyée", async () => {
    const { panneau, racine, connexion, f } = await ouvrir(enRetard(), regle());
    expect(aide(f)).toBeNull();
    radio(f, LBL, "retirer").click();
    await stabiliser(panneau);
    expect(texte(aide(f))).toBe(`La carte en retard (${datePuce(jour(-1))}) disparaîtra tout de suite.`);
    expect(groupe(f).getAttribute("aria-describedby")).toBe("kf-repeter-aide-depassee");
    radio(f, LBL, "garder").click();
    await stabiliser(panneau);
    expect(aide(f)).toBeNull();
    radio(f, LBL, "retirer").click();
    await stabiliser(panneau);
    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([
      { type: "kanban_familial/recurrence/modifier", recurrence_id: "poubelles", version: 15, si_depassee: "retirer" },
    ]);
  });

  it.each<[string, Ticket, Recurrence]>([
    ["option déjà choisie", enRetard(), regle({ si_depassee: "retirer" })],
    ["règle arrêtée", enRetard(), regle({ active: false })],
    ["carte du jour", enRetard({ echeance: { date: jour(0), heure: null } }), regle()],
    ["carte rouverte aujourd'hui", enRetard({ sursis_le: jour(0) }), regle()],
  ])("pas d'aide : %s", async (_nom, t, r) => {
    const { panneau, f } = await ouvrir(t, r);
    radio(f, LBL, "retirer").click();
    await stabiliser(panneau);
    expect(aide(f)).toBeNull();
  });

  it.each<[string, Recurrence, (f: HTMLElement) => void]>([
    [
      "« qui » seul change, la date reste",
      regle(),
      (f) => (f.querySelector(`kf-repeter button.puce[data-membre="${ENFANT_2}"]`) as HTMLButtonElement).click(),
    ],
    [
      "la règle attend déjà sa prochaine carte, seule recalculée",
      regle({ attendue_le: jour(3) }),
      (f) => (f.querySelector('kf-repeter .jour[data-jour="4"]') as HTMLButtonElement).click(),
    ],
  ])("l'aide reste, « Recalculer » coché : %s", async (_nom, r, changer) => {
    const { panneau, racine, connexion, f } = await ouvrir(enRetard(), r);
    radio(f, LBL, "retirer").click();
    changer(f);
    await stabiliser(panneau);
    cocherRecalcul(f, true);
    await stabiliser(panneau);
    expect(texte(aide(f))).toBe(`La carte en retard (${datePuce(jour(-1))}) disparaîtra tout de suite.`);
    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes()[0]).toMatchObject({ si_depassee: "retirer", recalculer_carte_ouverte: true });
  });

  it("pas d'aide : « Recalculer » change la date de la carte, échéance repoussée ou carte finie dans la même fiche", async () => {
    const { panneau, f } = await ouvrir(enRetard(), regle());
    radio(f, LBL, "retirer").click();
    (f.querySelector('kf-repeter .jour[data-jour="4"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(aide(f)).not.toBeNull();
    cocherRecalcul(f, true);
    await stabiliser(panneau);
    expect(aide(f)).toBeNull();
    cocherRecalcul(f, false);
    await stabiliser(panneau);
    expect(aide(f)).not.toBeNull();
    saisir(f.querySelector("[data-champ=echeance]"), jour(2));
    await stabiliser(panneau);
    expect(aide(f)).toBeNull();
    saisir(f.querySelector("[data-champ=echeance]"), jour(-1));
    await stabiliser(panneau);
    expect(aide(f)).not.toBeNull();
    radio(f, "kf-fiche-lbl-colonne", "fait").click();
    await stabiliser(panneau);
    expect(aide(f)).toBeNull();
  });

  it("carte en retard finie et « Elle disparaît » ensemble : la carte d'abord, puis l'option avec la version reçue", async () => {
    const { panneau, racine, connexion, f } = await ouvrir(enRetard(), regle());
    radio(f, LBL, "retirer").click();
    radio(f, "kf-fiche-lbl-colonne", "fait").click();
    await stabiliser(panneau);
    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes()).toHaveLength(1);
    expect(connexion.commandes()[0]).toMatchObject({ type: "kanban_familial/ticket/modifier", statut: "fait" });
    // « Fait » a fait avancer la règle : l'événement arrive avant la réponse.
    connexion.emettreChangements([
      { collection: "recurrence", action: "modifie", id: "poubelles", objet: regle({ version: 16, derniere_occurrence: 16 }) },
    ]);
    connexion.resoudre({ ticket: enRetard({ statut: "fait", version: 3 }) });
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/recurrence/modifier",
      recurrence_id: "poubelles",
      version: 16,
      si_depassee: "retirer",
    });
    connexion.resoudre({ recurrence: regle({ version: 17, si_depassee: "retirer" }), ticket: null });
    await stabiliser(panneau);
    expect(racine.querySelector("kf-fiche")).toBeNull();
  });
});

describe("aperçu d'une carte qui va être retirée (5.10)", () => {
  afterEach(() => vi.useRealTimers());

  /** Les aperçus de brouillon demandés après chaque geste (300 ms). */
  async function suivre(r: Recurrence) {
    const { panneau, connexion, f } = await ouvrir(enRetard(), r, {
      ...APERCU,
      prochaines: [
        { occurrence: 16, date: jour(0), heure: "20:00", assignes: [ENFANT_2], groupe: null, estimee: true },
      ],
    });
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const brouillons = () => connexion.apercus().filter((m) => m.regle);
    const apres = async (geste: () => void) => {
      geste();
      await stabiliserFaux(panneau);
      vi.advanceTimersByTime(300);
      await stabiliserFaux(panneau);
      return brouillons().at(-1);
    };
    return { f, apres, brouillons };
  }
  const apresFin = (champs: Partial<Recurrence> = {}) =>
    regle({ regle: "FREQ=DAILY", base: "apres_fin", si_depassee: "garder", ...champs });

  it("« Après avoir été finie » : l'option est envoyée tant que la carte est retirée", async () => {
    const { f, apres } = await suivre(apresFin());
    expect(await apres(() => radio(f, LBL, "retirer").click())).toMatchObject({ si_depassee: "retirer" });
    // La carte retirée n'est pas « finie aujourd'hui » : pas d'exemple.
    expect(f.querySelector(".exemple-apres-fin")).toBeNull();
    expect(texte(f.querySelector(".ligne-regle"))).toMatch(/la suivante prend sa place\.$/);
    // Échéance repoussée dans la même fiche : la carte reste.
    const echeance = () => f.querySelector("[data-champ=echeance]");
    expect(await apres(() => saisir(echeance(), jour(2)))).not.toHaveProperty("si_depassee");
    expect(await apres(() => saisir(echeance(), jour(-1)))).toMatchObject({ si_depassee: "retirer" });
    expect(await apres(() => radio(f, LBL, "garder").click())).not.toHaveProperty("si_depassee");
    expect(texte(f.querySelector(".exemple-apres-fin"))).toContain("finie aujourd'hui");
  });

  it("recalculée avec une nouvelle date, la carte reste : option pas envoyée", async () => {
    const { f, apres } = await suivre(apresFin());
    await apres(() => radio(f, LBL, "retirer").click());
    expect(await apres(() => (f.querySelector('[aria-label="Plus"]') as HTMLButtonElement).click())).toMatchObject({
      si_depassee: "retirer",
    });
    const coche = await apres(() => cocherRecalcul(f, true));
    expect(coche).toMatchObject({ recalculer: true });
    expect(coche).not.toHaveProperty("si_depassee");
  });

  it("dates fixes, ou serveur 1.6.0 sans l'option : jamais envoyée", async () => {
    const { si_depassee: _s, ...ancienne } = apresFin();
    for (const r of [regle({ si_depassee: "garder" }), ancienne]) {
      const { f, apres, brouillons } = await suivre(r);
      await apres(() => radio(f, LBL, "retirer").click());
      expect(aide(f)).not.toBeNull();
      expect(brouillons().length).toBeGreaterThan(0);
      for (const m of brouillons()) expect(m).not.toHaveProperty("si_depassee");
      vi.useRealTimers();
      nettoyer();
    }
  });
});

describe("historique (CA27)", () => {
  it.each([
    [0, "Déjà faite 14 fois · Carte n° 15"],
    [1, "Déjà faite 14 fois · Pas faite 1 fois · Carte n° 15"],
    [3, "Déjà faite 14 fois · Pas faite 3 fois · Carte n° 15"],
  ])("%i carte(s) retirée(s)", async (nb, attendu) => {
    const { f } = await ouvrir(enRetard(), regle(), { ...APERCU, nb_retirees: nb });
    const historique = texte(f.querySelector(".historique-recurrente"));
    expect(historique).toContain(attendu);
    if (!nb) expect(historique).not.toContain("Pas faite");
  });

  it("serveur 1.6.0, sans le décompte : rien", async () => {
    const { nb_retirees: _n, ...ancien } = APERCU;
    const { f } = await ouvrir(enRetard(), regle(), ancien);
    expect(texte(f.querySelector(".historique-recurrente"))).not.toContain("Pas faite");
  });
});
