// P3-a, CA21 et CA25 : aperçu des prochaines dates (300 ms, réponse dépassée),
// accessibilité de la section « Répéter », disposition téléphone.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ApercuRecurrence } from "../src/api/types.ts";
import { ENFANT_1, ENFANT_2, instantane } from "./outils/donnees.ts";
import { fiche, radio, saisir, tableauGlobal } from "./outils/fiche.ts";
import { monterPanneau, nettoyer, stabiliser, stabiliserFaux, texte } from "./outils/monter.ts";
import { vueGlobale } from "../src/etat/vues.ts";
import { definirLangue } from "../src/i18n/langue.ts";

afterEach(() => {
  vi.useRealTimers();
  nettoyer();
});

const apercu = (dates: string[], estimee = false): ApercuRecurrence => ({
  prochaines: dates.map((date, i) => ({
    occurrence: i + 1,
    date,
    heure: null,
    assignes: [i % 2 ? ENFANT_2 : ENFANT_1],
    groupe: null,
    estimee,
  })),
  terminee: false,
  carte_ouverte: null,
  nb_faites: null,
});

async function creationFauxTemps() {
  vi.useFakeTimers({ shouldAdvanceTime: false });
  const monte = await monterPanneau({ instantane: instantane(), fauxTemps: true });
  monte.panneau["_vue"] = vueGlobale();
  monte.panneau._ouvrirCreation("a_faire");
  await stabiliserFaux(monte.panneau);
  return { ...monte, f: fiche(monte.racine) };
}

describe("aperçu des prochaines dates", () => {
  it("lu 300 ms après le dernier changement, une seule fois ; puces avec date et membre", async () => {
    const { panneau, connexion, f } = await creationFauxTemps();
    radio(f, "kf-fiche-lbl-repeter", "jour").click();
    await stabiliserFaux(panneau);
    (f.querySelector('kf-repeter button.puce[data-membre="enfant_1"]') as HTMLButtonElement).click();
    await stabiliserFaux(panneau);
    (f.querySelector('kf-repeter button.puce[data-membre="enfant_2"]') as HTMLButtonElement).click();
    await stabiliserFaux(panneau);
    vi.advanceTimersByTime(299);
    await stabiliserFaux(panneau);
    expect(connexion.apercus()).toEqual([]);
    vi.advanceTimersByTime(1);
    await stabiliserFaux(panneau);
    expect(connexion.apercus()).toHaveLength(1);
    expect(connexion.apercus()[0]).toMatchObject({
      type: "kanban_familial/recurrence/apercu",
      regle: "FREQ=DAILY",
      qui: { mode: "tour_de_role", membres: [ENFANT_1, ENFANT_2] },
      nombre: 3,
    });
    expect(connexion.apercus()[0]).not.toHaveProperty("au_nom_de");
    // Pendant le calcul, la liste est atténuée.
    expect(f.querySelector(".prochaines")?.classList.contains("calcul")).toBe(true);
    connexion.resoudre(apercu(["2026-12-03", "2026-12-04", "2026-12-05"]));
    await stabiliserFaux(panneau);
    expect([...f.querySelectorAll(".puce-date > span")].map((li) => texte(li))).toEqual([
      "jeu. 3 déc. · Enfant 1",
      "ven. 4 déc. · Enfant 2",
      "sam. 5 déc. · Enfant 1",
    ]);
    expect(f.querySelector(".prochaines")?.classList.contains("calcul")).toBe(false);
    expect(f.querySelector(".resume-repeter")?.getAttribute("aria-live")).toBe("polite");
  });

  it("une réponse dépassée est ignorée ; une fiche fermée ignore les réponses tardives", async () => {
    const { panneau, connexion, f, racine } = await creationFauxTemps();
    radio(f, "kf-fiche-lbl-repeter", "jour").click();
    await stabiliserFaux(panneau);
    (f.querySelector('kf-repeter button.puce[data-membre="enfant_1"]') as HTMLButtonElement).click();
    await stabiliserFaux(panneau);
    vi.advanceTimersByTime(300);
    await stabiliserFaux(panneau);
    (f.querySelector('[aria-label="Plus"]') as HTMLButtonElement).click();
    await stabiliserFaux(panneau);
    vi.advanceTimersByTime(300);
    await stabiliserFaux(panneau);
    expect(connexion.apercus()).toHaveLength(2);
    // La seconde répond d'abord, puis la première, en retard.
    connexion.resoudre(apercu(["2026-12-10"]), 1);
    await stabiliserFaux(panneau);
    connexion.resoudre(apercu(["2026-12-01"]), 0);
    await stabiliserFaux(panneau);
    expect([...f.querySelectorAll(".puce-date")].map((li) => li.getAttribute("data-date"))).toEqual([
      "2026-12-10",
    ]);
    // Fiche fermée pendant un calcul : la réponse ne fait rien.
    (f.querySelector('[aria-label="Plus"]') as HTMLButtonElement).click();
    await stabiliserFaux(panneau);
    vi.advanceTimersByTime(300);
    await stabiliserFaux(panneau);
    panneau["_fiche"] = null;
    await stabiliserFaux(panneau);
    expect(racine.querySelector("kf-fiche")).toBeNull();
    connexion.resoudre(apercu(["2027-01-01"]));
    await stabiliserFaux(panneau);
  });

  it("après avoir été finie : l'exemple « finie aujourd'hui, elle revient le … »", async () => {
    const { panneau, connexion, f } = await creationFauxTemps();
    radio(f, "kf-fiche-lbl-repeter", "semaine").click();
    await stabiliserFaux(panneau);
    radio(f, "kf-repeter-lbl-base", "apres_fin").click();
    (f.querySelector('kf-repeter button.puce[data-membre="enfant_1"]') as HTMLButtonElement).click();
    await stabiliserFaux(panneau);
    vi.advanceTimersByTime(300);
    await stabiliserFaux(panneau);
    connexion.resoudre(apercu(["2026-11-30", "2026-12-07", "2026-12-14"], true));
    await stabiliserFaux(panneau);
    expect(texte(f.querySelector(".exemple-apres-fin"))).toBe("Exemple : finie aujourd'hui, elle revient le lun. 7 déc.");
    expect(f.querySelector(".jours-semaine")).toBeNull();
  });

  it("P3-d : changer seulement le mode d'apparition ne relit pas l'aperçu (mêmes dates)", async () => {
    const { panneau, connexion, f } = await creationFauxTemps();
    radio(f, "kf-fiche-lbl-repeter", "jour").click();
    await stabiliserFaux(panneau);
    (f.querySelector('kf-repeter button.puce[data-membre="enfant_1"]') as HTMLButtonElement).click();
    await stabiliserFaux(panneau);
    vi.advanceTimersByTime(300);
    await stabiliserFaux(panneau);
    connexion.resoudre(apercu(["2026-12-03"]));
    await stabiliserFaux(panneau);
    radio(f, "kf-repeter-lbl-apparition", "des_que_faite").click();
    await stabiliserFaux(panneau);
    vi.advanceTimersByTime(300);
    await stabiliserFaux(panneau);
    expect(connexion.apercus()).toHaveLength(1);
    expect([...f.querySelectorAll(".puce-date")].map((li) => li.getAttribute("data-date"))).toEqual(["2026-12-03"]);
    // Un autre changement : une lecture de plus.
    (f.querySelector('[aria-label="Plus"]') as HTMLButtonElement).click();
    await stabiliserFaux(panneau);
    vi.advanceTimersByTime(300);
    await stabiliserFaux(panneau);
    expect(connexion.apercus()).toHaveLength(2);
    // Une erreur : le même brouillon se relit au changement suivant.
    connexion.rejeter({ code: "unknown_error", message: "Panne" });
    await stabiliserFaux(panneau);
    radio(f, "kf-repeter-lbl-apparition", "le_jour_meme").click();
    await stabiliserFaux(panneau);
    vi.advanceTimersByTime(300);
    await stabiliserFaux(panneau);
    expect(connexion.apercus()).toHaveLength(3);
  });

  it("erreur du serveur : sous la partie fautive, sans puces", async () => {
    const { panneau, connexion, f } = await creationFauxTemps();
    radio(f, "kf-fiche-lbl-repeter", "jour").click();
    await stabiliserFaux(panneau);
    (f.querySelector('kf-repeter button.puce[data-membre="enfant_1"]') as HTMLButtonElement).click();
    await stabiliserFaux(panneau);
    vi.advanceTimersByTime(300);
    await stabiliserFaux(panneau);
    connexion.rejeter({ code: "invalid_format", message: "fin.date : la fin ne peut pas précéder le début", champs: ["fin.date"] });
    await stabiliserFaux(panneau);
    expect(texte(f.querySelector("#kf-repeter-erreur-fin"))).toBe("fin.date : la fin ne peut pas précéder le début");
    expect(f.querySelectorAll(".puce-date")).toHaveLength(0);
  });
});

describe("accessibilité et téléphone", () => {
  it("radiogroup, aria-pressed, libellés des boutons sans texte (Moins, Plus, jours, ordre)", async () => {
    const { panneau, f } = await (async () => {
      const monte = await tableauGlobal(instantane());
      monte.connexion.reponses["kanban_familial/recurrence/apercu"] = () => apercu([]);
      monte.panneau._ouvrirCreation("a_faire");
      await stabiliser(monte.panneau);
      return { ...monte, f: fiche(monte.racine) };
    })();
    radio(f, "kf-fiche-lbl-repeter", "semaine").click();
    await stabiliser(panneau);
    (f.querySelector('kf-repeter button.puce[data-membre="enfant_1"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    (f.querySelector('kf-repeter button.puce[data-membre="enfant_2"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    for (const id of [
      "kf-fiche-lbl-repeter",
      "kf-repeter-lbl-base",
      "kf-repeter-lbl-apparition",
      "kf-repeter-lbl-qui",
      "kf-repeter-lbl-fin",
    ]) {
      const groupe = f.querySelector(`[aria-labelledby="${id}"]`);
      // P3-i (relecture) : « Quand la carte apparaît-elle ? » est un group (champ entre les radios).
      expect(groupe?.getAttribute("role"), id).toBe(id === "kf-repeter-lbl-apparition" ? "group" : "radiogroup");
      expect(f.querySelector(`#${id}`), id).not.toBeNull();
      for (const b of groupe?.querySelectorAll("button:not(.vider-heure-apparition)") ?? []) {
        expect(b.getAttribute("role")).toBe("radio");
        expect(["true", "false"]).toContain(b.getAttribute("aria-checked"));
      }
    }
    const jours = [...f.querySelectorAll<HTMLButtonElement>(".jour")];
    expect(jours.map((j) => j.getAttribute("aria-label"))).toEqual([
      "lundi",
      "mardi",
      "mercredi",
      "jeudi",
      "vendredi",
      "samedi",
      "dimanche",
    ]);
    for (const j of jours) expect(["true", "false"]).toContain(j.getAttribute("aria-pressed"));
    const sansTexte = [...f.querySelectorAll<HTMLButtonElement>("kf-repeter button")].filter(
      (b) => !/[a-zà-ÿ0-9]/i.test(texte(b)),
    );
    expect(sansTexte.length).toBeGreaterThan(0);
    for (const b of sansTexte) expect(b.getAttribute("aria-label"), b.className).toBeTruthy();
    expect(f.querySelector('[aria-label="Avancer Enfant 1"]')).not.toBeNull();
    expect(f.querySelector('[aria-label="Reculer Enfant 2"]')).not.toBeNull();
  });

  it("téléphone : fiche en plein écran, section en une colonne, 7 jours sur une ligne", async () => {
    const monte = await tableauGlobal(instantane(), true);
    monte.connexion.reponses["kanban_familial/recurrence/apercu"] = () => apercu([]);
    monte.panneau._ouvrirCreation("a_faire");
    await stabiliser(monte.panneau);
    const f = fiche(monte.racine);
    radio(f, "kf-fiche-lbl-repeter", "semaine").click();
    await stabiliser(monte.panneau);
    expect(f.querySelector("dialog")?.classList.contains("plein-ecran")).toBe(true);
    expect(f.querySelectorAll(".jours-semaine .jour")).toHaveLength(7);
    // P3-d : le choix de l'apparition suit « Elle revient » (une colonne).
    expect(f.querySelector('[aria-labelledby="kf-repeter-lbl-apparition"]')?.classList.contains("choix-bases")).toBe(true);
    // Les règles de style : 7 × 36 px + 6 × 6 px = 288 px, sans retour à la ligne ;
    // sélecteurs 2 × 2 ; bases et début/heure sur une colonne.
    const { styles } = await import("../src/theme.ts");
    const css = styles.cssText.replace(/\s+/g, " ");
    expect(css).toContain(".jours-semaine { display: flex; flex-wrap: nowrap; gap: 6px; }");
    expect(css).toMatch(/\.jour \{ flex: none; width: 36px; height: 36px;/);
    expect(css).toContain("dialog.plein-ecran .segment-fiche.frequences button");
    expect(css).toMatch(/dialog\.plein-ecran \.choix-bases, dialog\.plein-ecran \.rang-fiche\.deux-egaux \{ grid-template-columns: 1fr; \}/);
  });
});

// ---------------------------------------------------------------------------
// P3-i, CA18 et CA20 : l'heure d'apparition et l'aperçu.

/** Fiche de création, horloge figée (date et minuteries) au jour et à l'heure voulus. */
async function creationA(instant: Date) {
  vi.useFakeTimers({ shouldAdvanceTime: false });
  vi.setSystemTime(instant);
  const monte = await monterPanneau({ instantane: instantane(), fauxTemps: true });
  monte.panneau["_vue"] = vueGlobale();
  monte.panneau._ouvrirCreation("a_faire");
  await stabiliserFaux(monte.panneau);
  const f = fiche(monte.racine);
  radio(f, "kf-fiche-lbl-repeter", "jour").click();
  await stabiliserFaux(monte.panneau);
  (f.querySelector('kf-repeter button.puce[data-membre="enfant_1"]') as HTMLButtonElement).click();
  await stabiliserFaux(monte.panneau);
  return { ...monte, f };
}

async function attendreApercu(panneau: HTMLElement): Promise<void> {
  await stabiliserFaux(panneau);
  vi.advanceTimersByTime(300);
  await stabiliserFaux(panneau);
}

const champHeure = (f: HTMLElement) => f.querySelector("#kf-repeter-heure-apparition") as HTMLInputElement;

describe("heure d'apparition et aperçu (P3-i)", () => {
  it("l'heure relit l'aperçu (envoyée au serveur) ; aucun appel tant que l'erreur locale existe", async () => {
    const { panneau, connexion, f } = await creationA(new Date(2026, 11, 3, 10, 0));
    await attendreApercu(panneau);
    connexion.resoudre(apercu(["2026-12-03"]));
    await stabiliserFaux(panneau);
    saisir(champHeure(f), "17:30");
    await attendreApercu(panneau);
    expect(connexion.apercus()).toHaveLength(2);
    expect(connexion.apercus()[1]).toMatchObject({ heure_apparition: "17:30" });
    connexion.resoudre(apercu(["2026-12-03"]));
    await stabiliserFaux(panneau);
    saisir(f.querySelector("#kf-repeter-heure"), "17:00");
    await attendreApercu(panneau);
    expect(connexion.apercus()).toHaveLength(2);
    expect(f.querySelectorAll(".puce-date")).toHaveLength(0);
    // Comme les autres contrôles locaux : dans l'encadré, puis sous le champ à l'enregistrement.
    expect(texte(f.querySelector(".resume-repeter .erreur-champ"))).toMatch(/^La carte apparaîtrait après son heure/);
  });

  it("erreur de l'aperçu : sous le champ « À partir de »", async () => {
    const { panneau, connexion, f } = await creationA(new Date(2026, 11, 3, 10, 0));
    saisir(champHeure(f), "17:30");
    await attendreApercu(panneau);
    connexion.rejeter({
      code: "invalid_format",
      message: "heure_apparition : la carte naîtrait après son échéance (17:00)",
      champs: ["heure_apparition"],
    });
    await stabiliserFaux(panneau);
    expect(texte(f.querySelector("#kf-repeter-erreur-heureApparition"))).toBe(
      "heure_apparition : la carte naîtrait après son échéance (17:00)",
    );
  });

  it("« La première carte apparaîtra aujourd'hui à 17:30. » si l'heure n'est pas passée ; plus tard : avec l'heure", async () => {
    const { panneau, connexion, f } = await creationA(new Date(2026, 11, 3, 10, 0));
    saisir(champHeure(f), "17:30");
    await attendreApercu(panneau);
    connexion.resoudre(apercu(["2026-12-03"]));
    await stabiliserFaux(panneau);
    expect(texte(f.querySelector(".premiere-apparaitra"))).toBe("La première carte apparaîtra aujourd'hui à 17:30.");
    // Une heure passée : la carte naît tout de suite, pas d'information.
    saisir(champHeure(f), "09:00");
    await attendreApercu(panneau);
    connexion.resoudre(apercu(["2026-12-03"]));
    await stabiliserFaux(panneau);
    expect(f.querySelector(".premiere-apparaitra")).toBeNull();
    // Une première date plus tard : la date et l'heure.
    saisir(champHeure(f), "17:45");
    await attendreApercu(panneau);
    connexion.resoudre(apercu(["2026-12-10"]));
    await stabiliserFaux(panneau);
    expect(texte(f.querySelector(".premiere-apparaitra"))).toBe("La première carte apparaîtra le jeu. 10 déc. à 17:45.");
  });

  it("puces de l'aperçu : avec l'heure d'apparition, comme « Prochaine », en français et en anglais", async () => {
    const { panneau, connexion, f } = await creationA(new Date(2026, 11, 3, 10, 0));
    saisir(champHeure(f), "17:30");
    await attendreApercu(panneau);
    connexion.resoudre(apercu(["2026-12-03", "2026-12-04"]));
    await stabiliserFaux(panneau);
    expect([...f.querySelectorAll(".puce-date > span")].map((li) => texte(li))).toEqual([
      "jeu. 3 déc. à 17:30 · Enfant 1",
      "ven. 4 déc. à 17:30 · Enfant 2",
    ]);
    definirLangue("en");
    await stabiliserFaux(panneau);
    expect(texte(f.querySelector(".puce-date > span"))).toMatch(/^Thu 3 Dec at 17:30 · /);
    definirLangue("fr");
    await stabiliserFaux(panneau);
    // Sans heure d'apparition : la date seule.
    saisir(champHeure(f), "");
    await attendreApercu(panneau);
    connexion.resoudre(apercu(["2026-12-03"]));
    await stabiliserFaux(panneau);
    expect(texte(f.querySelector(".puce-date > span"))).toBe("jeu. 3 déc. · Enfant 1");
  });

  it("téléphone : le champ sous les choix, sans décalage", async () => {
    const monte = await tableauGlobal(instantane(), true);
    monte.connexion.reponses["kanban_familial/recurrence/apercu"] = () => apercu([]);
    monte.panneau._ouvrirCreation("a_faire");
    await stabiliser(monte.panneau);
    const f = fiche(monte.racine);
    radio(f, "kf-fiche-lbl-repeter", "jour").click();
    await stabiliser(monte.panneau);
    expect(f.querySelector("dialog")?.classList.contains("plein-ecran")).toBe(true);
    // Juste sous « Le jour prévu, pas avant », avant le second choix (constat de relecture).
    expect(
      f.querySelector(
        '.choix-apparitions > [data-valeur="le_jour_meme"] + .heure-apparition + [data-valeur="des_que_faite"]',
      ),
    ).not.toBeNull();
    const { styles } = await import("../src/theme.ts");
    const css = styles.cssText.replace(/\s+/g, " ");
    expect(css).toContain("dialog.plein-ecran .heure-apparition { margin-left: 0; }");
    expect(css).toMatch(/\.ligne-heure-apparition \{ display: flex; flex-wrap: wrap;/);
    // Deux colonnes : le second choix à droite, le champ sous le premier ; une colonne : l'ordre du document.
    expect(css).toContain('.choix-apparitions > .choix-base[data-valeur="des_que_faite"] { grid-column: 2; grid-row: 1; }');
    expect(css).toContain(".choix-apparitions > .heure-apparition { grid-column: 1; }");
    expect(css).toMatch(/dialog\.plein-ecran \.choix-apparitions > \.heure-apparition \{ grid-column: auto; grid-row: auto; \}/);
    // « Vider » : une cible de 44 × 44 px au moins.
    expect(css).toContain(".lien.vider-heure-apparition { min-width: 44px; min-height: 44px;");
  });
});
