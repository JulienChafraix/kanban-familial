// P3-a, CA24 : carte « Tâches récurrentes » des Paramètres.
import { afterEach, describe, expect, it } from "vitest";
import type { ApercuRecurrence, Recurrence, Ticket } from "../src/api/types.ts";
import { carteRecurrente, ENFANT_1, ENFANT_2, instantane, MOI_ENFANT, PARENT_A, regle } from "./outils/donnees.ts";
import { enregistrer, fiche, saisir } from "./outils/fiche.ts";
import { bouton, monterPanneau, nettoyer, stabiliser, texte } from "./outils/monter.ts";

afterEach(nettoyer);

/** « Réviser le piano » : terminée (20 fois), sans carte au tableau. */
const pianoTermine = (champs: Partial<Recurrence> = {}) =>
  regle({
    id: "piano",
    regle: "FREQ=DAILY",
    fin: { type: "apres", date: null, nombre: 20 },
    modele: { ...regle().modele, titre: "Réviser le piano", heure: null, picto: "mdi:piano" },
    derniere_occurrence: 20,
    active: false,
    terminee_le: "2026-12-10T19:00:00+00:00",
    version: 21,
    ...champs,
  });

const regles = () => [
  regle(),
  regle({
    id: "draps",
    regle: "FREQ=WEEKLY;INTERVAL=2",
    base: "apres_fin",
    qui: { mode: "ensemble", membres: [ENFANT_1] },
    modele: { ...regle().modele, titre: "Changer les draps", heure: null, picto: null },
    active: false,
    version: 3,
  }),
  pianoTermine(),
];

async function parametres() {
  const monte = await monterPanneau({
    instantane: instantane({ tickets: [carteRecurrente()], recurrences: regles() }),
  });
  monte.panneau["_ouvrirParametres"]();
  await stabiliser(monte.panneau);
  const section = monte.racine.querySelector("kf-param-recurrences") as HTMLElement;
  const ligne = (id: string) => section.querySelector(`[data-regle="${id}"]`) as HTMLElement;
  const bouton = (id: string, classe: string) => ligne(id).querySelector(`button.${classe}`) as HTMLButtonElement;
  return { ...monte, section, ligne, bouton };
}

describe("Paramètres : tâches récurrentes", () => {
  it("une ligne par règle : titre, état, résumé ; « Ouvrir la carte » pour une règle active", async () => {
    const { section, ligne } = await parametres();
    expect(texte(section.querySelector("h2 .titre-panneau"))).toBe("Tâches récurrentes");
    expect([...section.querySelectorAll("[data-regle]")].map((l) => l.getAttribute("data-regle"))).toEqual([
      "poubelles",
      "draps",
      "piano",
    ]);
    expect(texte(ligne("poubelles").querySelector(".nom-param"))).toBe("Sortir les poubelles active");
    expect(texte(ligne("poubelles").querySelector(".resume-regle"))).toBe(
      "Toutes les semaines le lundi et le jeudi, avant 20 h, à tour de rôle : Enfant 1, Enfant 2 ; la suivante apparaît dès que la précédente est faite",
    );
    expect(texte(ligne("draps").querySelector(".badge-etat"))).toBe("arrêtée");
    expect(texte(ligne("piano").querySelector(".badge-etat"))).toBe("terminée le 10 déc.");
    expect(ligne("poubelles").querySelector(".ouvrir-carte")).not.toBeNull();
    expect(ligne("draps").querySelector(".ouvrir-carte")).toBeNull();
  });

  describe("reprendre une règle terminée : éditeur de la fin (relecture, tour 2)", () => {
    const editeur = (ligne: (id: string) => HTMLElement) =>
      ligne("piano").querySelector("form.reprise-fin") as HTMLFormElement | null;
    const choix = (form: HTMLElement, valeur: string) =>
      form.querySelector(`[role=radio][data-valeur="${valeur}"]`) as HTMLButtonElement;
    const champ = (form: HTMLElement) => form.querySelector("[data-champ=reprise-fin]") as HTMLInputElement;
    const valider = (form: HTMLElement) => (form.querySelector("button.valider-reprise") as HTMLButtonElement).click();
    const recurrence = (connexion: { commandes(): Record<string, unknown>[] }) =>
      connexion.commandes().filter((c) => String(c.type).includes("/recurrence/"));

    async function ouvrir() {
      const monte = await parametres();
      monte.bouton("piano", "reprendre").click();
      await stabiliser(monte.panneau);
      await stabiliser(monte.panneau);
      return { ...monte, form: editeur(monte.ligne) as HTMLFormElement };
    }

    it("« Reprendre » ouvre l'éditeur, prérempli avec la fin atteinte ; rien n'est envoyé", async () => {
      const { form, ligne, connexion, racine } = await ouvrir();
      expect(form).not.toBeNull();
      expect(form.getAttribute("aria-label")).toBe("Reprendre « Réviser le piano »");
      expect(texte(form.querySelector(".aide"))).toBe(
        "Sa fin est atteinte : choisissez une nouvelle fin pour la reprendre.",
      );
      expect(choix(form, "apres").getAttribute("aria-checked")).toBe("true");
      expect(champ(form).value).toBe("20");
      expect(champ(form).getAttribute("aria-label")).toBe("Nombre de fois");
      expect((racine as ShadowRoot).activeElement).toBe(choix(form, "apres"));
      // L'ancienne aide, devenue fausse, a disparu.
      expect(ligne("piano").querySelector(".aide-reprendre")).toBeNull();
      expect(texte(ligne("piano"))).not.toContain("dans la fiche d'une de ses cartes");
      expect(recurrence(connexion)).toEqual([]);
    });

    it("nouvelle fin : recurrence/modifier (la fin seule, avec la version) puis recurrence/activer", async () => {
      const { form, panneau, connexion, ligne } = await ouvrir();
      saisir(champ(form), "30");
      await stabiliser(panneau);
      valider(form);
      await stabiliser(panneau);
      expect(recurrence(connexion)).toEqual([
        {
          type: "kanban_familial/recurrence/modifier",
          recurrence_id: "piano",
          version: 21,
          fin: { type: "apres", nombre: 30 },
        },
      ]);
      expect((form.querySelector("button.valider-reprise") as HTMLButtonElement).disabled).toBe(true);
      connexion.resoudre({ recurrence: pianoTermine({ fin: { type: "apres", date: null, nombre: 30 }, version: 22 }), ticket: null });
      await stabiliser(panneau);
      expect(recurrence(connexion)[1]).toEqual({
        type: "kanban_familial/recurrence/activer",
        recurrence_id: "piano",
        version: 22,
        active: true,
      });
      connexion.resoudre({ recurrence: pianoTermine({ active: true, terminee_le: null, version: 24 }), ticket: null });
      await stabiliser(panneau);
      expect(editeur(ligne)).toBeNull();
    });

    it("fin toujours atteinte : le refus s'affiche ; un nouvel essai ne renvoie pas la même fin", async () => {
      const { form, panneau, connexion, ligne } = await ouvrir();
      choix(form, "le").click();
      await stabiliser(panneau);
      saisir(champ(form), "2026-12-12");
      await stabiliser(panneau);
      valider(form);
      await stabiliser(panneau);
      expect(recurrence(connexion)[0]).toMatchObject({ fin: { type: "le", date: "2026-12-12" }, version: 21 });
      connexion.resoudre({
        recurrence: pianoTermine({ fin: { type: "le", date: "2026-12-12", nombre: null }, version: 22 }),
        ticket: null,
      });
      await stabiliser(panneau);
      connexion.rejeter({ code: "conflict", message: "La fin de cette répétition est atteinte : changez la fin d'abord." });
      await stabiliser(panneau);
      const alerte = editeur(ligne)?.querySelector(".bandeau.erreur[role=alert]");
      expect(texte(alerte)).toBe("La fin de cette répétition est atteinte : changez la fin d'abord.");
      valider(editeur(ligne) as HTMLElement);
      await stabiliser(panneau);
      expect(recurrence(connexion).slice(2)).toEqual([
        { type: "kanban_familial/recurrence/activer", recurrence_id: "piano", version: 22, active: true },
      ]);
      connexion.rejeter({ code: "conflict", message: "La fin de cette répétition est atteinte : changez la fin d'abord." });
      await stabiliser(panneau);
      choix(editeur(ligne) as HTMLElement, "jamais").click();
      await stabiliser(panneau);
      expect(champ(editeur(ligne) as HTMLElement)).toBeNull();
      valider(editeur(ligne) as HTMLElement);
      await stabiliser(panneau);
      expect(recurrence(connexion).slice(3)).toEqual([
        { type: "kanban_familial/recurrence/modifier", recurrence_id: "piano", version: 22, fin: { type: "jamais" } },
      ]);
    });

    it("contrôles de la fiche : date manquante, nombre hors bornes ; rien n'est envoyé", async () => {
      const { form, panneau, connexion, ligne, racine } = await ouvrir();
      choix(form, "le").click();
      await stabiliser(panneau);
      expect(champ(form).getAttribute("min")).toBe("2026-11-02");
      valider(form);
      await stabiliser(panneau);
      await stabiliser(panneau);
      const f = editeur(ligne) as HTMLElement;
      expect(texte(f.querySelector(".erreur-champ"))).toBe("Choisis la date de fin.");
      expect(champ(f).getAttribute("aria-invalid")).toBe("true");
      expect(champ(f).getAttribute("aria-describedby")).toBe("kf-reprise-erreur-piano");
      expect((racine as ShadowRoot).activeElement).toBe(champ(f));
      choix(f, "apres").click();
      await stabiliser(panneau);
      saisir(champ(f), "1000");
      await stabiliser(panneau);
      valider(f);
      await stabiliser(panneau);
      expect(texte(f.querySelector(".erreur-champ"))).toBe("De 1 à 999 fois.");
      saisir(champ(f), "0");
      await stabiliser(panneau);
      valider(f);
      await stabiliser(panneau);
      expect(texte(f.querySelector(".erreur-champ"))).toBe("De 1 à 999 fois.");
      expect(recurrence(connexion)).toEqual([]);
    });

    it("refus du serveur sous le champ (date hors bornes) ; conflit de version : message clair, version actuelle au nouvel essai", async () => {
      const { form, panneau, connexion, ligne } = await ouvrir();
      choix(form, "le").click();
      await stabiliser(panneau);
      saisir(champ(form), "2040-01-01");
      await stabiliser(panneau);
      valider(form);
      await stabiliser(panneau);
      connexion.rejeter({
        code: "invalid_format",
        message: "choisissez une fin entre le 30/11/2025 et le 30/11/2031",
        champs: ["fin.date"],
      });
      await stabiliser(panneau);
      let f = editeur(ligne) as HTMLElement;
      expect(texte(f.querySelector(".erreur-champ"))).toBe("choisissez une fin entre le 30/11/2025 et le 30/11/2031");
      expect(f.querySelector(".bandeau.erreur")).toBeNull();

      saisir(champ(f), "2026-12-20");
      await stabiliser(panneau);
      connexion.emettreChangements([
        { collection: "recurrence", action: "modifie", id: "piano", objet: pianoTermine({ version: 25 }) },
      ]);
      await stabiliser(panneau);
      valider(editeur(ligne) as HTMLElement);
      await stabiliser(panneau);
      expect(recurrence(connexion)[1]).toMatchObject({ version: 21 });
      connexion.rejeter({ code: "version_conflict", message: "Ce ticket a été modifié entre-temps." });
      await stabiliser(panneau);
      f = editeur(ligne) as HTMLElement;
      expect(texte(f.querySelector(".bandeau.erreur[role=alert]"))).toBe(
        "Cette répétition a changé entre-temps. Vérifiez la fin, puis réessayez.",
      );
      valider(f);
      await stabiliser(panneau);
      expect(recurrence(connexion)[2]).toEqual({
        type: "kanban_familial/recurrence/modifier",
        recurrence_id: "piano",
        version: 25,
        fin: { type: "le", date: "2026-12-20" },
      });
    });

    it("« Annuler » et Échap ferment l'éditeur et rendent le focus à « Reprendre » ; une règle arrêtée reprend directement", async () => {
      const { form, panneau, connexion, ligne, bouton, racine } = await ouvrir();
      (form.querySelector("button.annuler-reprise") as HTMLButtonElement).click();
      await stabiliser(panneau);
      await stabiliser(panneau);
      expect(editeur(ligne)).toBeNull();
      expect((racine as ShadowRoot).activeElement).toBe(bouton("piano", "reprendre"));
      bouton("piano", "reprendre").click();
      await stabiliser(panneau);
      (editeur(ligne) as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      await stabiliser(panneau);
      await stabiliser(panneau);
      expect(editeur(ligne)).toBeNull();
      expect((racine as ShadowRoot).activeElement).toBe(bouton("piano", "reprendre"));
      // « draps » est arrêtée, pas terminée : pas d'éditeur.
      bouton("draps", "reprendre").click();
      await stabiliser(panneau);
      expect(ligne("draps").querySelector("form.reprise-fin")).toBeNull();
      expect(recurrence(connexion)).toEqual([
        { type: "kanban_familial/recurrence/activer", recurrence_id: "draps", version: 3, active: true },
      ]);
    });
  });

  it("arrêter, reprendre, supprimer avec confirmation ; versions envoyées", async () => {
    const { panneau, connexion, bouton, ligne } = await parametres();
    bouton("poubelles", "arreter").click();
    await stabiliser(panneau);
    connexion.resoudre({ recurrence: regle({ active: false, version: 16 }), ticket: null });
    await stabiliser(panneau);
    bouton("draps", "reprendre").click();
    await stabiliser(panneau);
    connexion.resoudre({ recurrence: regle({ id: "draps", version: 4 }), ticket: null });
    await stabiliser(panneau);
    bouton("piano", "supprimer").click();
    await stabiliser(panneau);
    expect(texte(ligne("piano").querySelector("kf-confirmation-inline"))).toContain(
      "Supprimer la règle ? Les cartes déjà créées restent, sans la répétition.",
    );
    const recurrence = () => connexion.commandes().filter((c) => String(c.type).includes("/recurrence/"));
    expect(recurrence()).toHaveLength(2);
    (ligne("piano").querySelector("kf-confirmation-inline button.danger, kf-confirmation-inline .bouton.danger") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(recurrence()).toEqual([
      { type: "kanban_familial/recurrence/activer", recurrence_id: "poubelles", version: 15, active: false },
      { type: "kanban_familial/recurrence/activer", recurrence_id: "draps", version: 3, active: true },
      { type: "kanban_familial/recurrence/supprimer", recurrence_id: "piano", version: 21 },
    ]);
  });

  it("mise à jour par les événements ; refus affiché ; « Ouvrir la carte » ouvre la fiche", async () => {
    const { panneau, racine, connexion, section, bouton, ligne } = await parametres();
    connexion.emettreChangements([
      { collection: "recurrence", action: "modifie", id: "poubelles", objet: regle({ active: false, version: 16 }) },
      { collection: "recurrence", action: "supprime", id: "piano", objet: null },
    ]);
    await stabiliser(panneau);
    expect(texte(ligne("poubelles").querySelector(".badge-etat"))).toBe("arrêtée");
    expect(section.querySelector('[data-regle="piano"]')).toBeNull();
    bouton("draps", "reprendre").click();
    await stabiliser(panneau);
    connexion.rejeter({ code: "conflict", message: "La fin de cette répétition est atteinte : changez la fin d'abord." });
    await stabiliser(panneau);
    expect(texte(section.querySelector(".bandeau.erreur"))).toBe(
      "La fin de cette répétition est atteinte : changez la fin d'abord.",
    );
    connexion.emettreChangements([
      { collection: "recurrence", action: "modifie", id: "poubelles", objet: regle({ version: 17 }) },
    ]);
    await stabiliser(panneau);
    (ligne("poubelles").querySelector(".ouvrir-carte") as HTMLButtonElement).click();
    connexion.reponses["kanban_familial/recurrence/apercu"] = () => ({
      prochaines: [],
      terminee: false,
      carte_ouverte: "carte-15",
      nb_faites: 14,
    });
    await stabiliser(panneau);
    expect(racine.querySelector("kf-parametres")).toBeNull();
    expect((racine.querySelector("kf-fiche input[name=titre]") as HTMLInputElement).value).toBe("Sortir les poubelles");
  });
});

// ---------------------------------------------------------------------------
// P3-d, CA23 : une règle qui attend sa carte.

/** « Arroser les plantes » : sa carte n° 3 est faite, la n° 4 attend le 10 déc. */
const arroser = (champs: Partial<Recurrence> = {}) =>
  regle({
    id: "arroser",
    regle: "FREQ=WEEKLY;BYDAY=TH",
    apparition: "le_jour_meme",
    attendue_le: "2026-12-10",
    modele: { ...regle().modele, titre: "Arroser les plantes", heure: null, picto: null },
    derniere_occurrence: 3,
    version: 4,
    ...champs,
  });
const derniereArroser = (champs: Partial<Ticket> = {}) =>
  carteRecurrente({
    id: "arroser-3",
    titre: "Arroser les plantes",
    recurrence_id: "arroser",
    occurrence: 3,
    statut: "fait",
    fait_le: "2026-12-03T17:00:00+00:00",
    ...champs,
  });
const apercuArroser = (date = "2026-12-10"): ApercuRecurrence => ({
  prochaines: [{ occurrence: 4, date, heure: null, assignes: [ENFANT_2], groupe: null, estimee: false, attendue: true }],
  terminee: false,
  carte_ouverte: null,
  nb_faites: 3,
});

async function parametresAttente(
  options: { tickets?: Ticket[]; reponse?: (() => unknown) | null; arroser?: Recurrence } = {},
) {
  const monte = await monterPanneau({
    instantane: instantane({
      tickets: options.tickets ?? [carteRecurrente(), derniereArroser()],
      recurrences: [regle(), options.arroser ?? arroser()],
    }),
  });
  // null : les lectures attendent une réponse donnée par le test.
  if (options.reponse !== null) {
    monte.connexion.reponses["kanban_familial/recurrence/apercu"] = options.reponse ?? (() => apercuArroser());
  }
  monte.panneau["_ouvrirParametres"]();
  await stabiliser(monte.panneau);
  const section = monte.racine.querySelector("kf-param-recurrences") as HTMLElement;
  const ligne = (id: string) => section.querySelector(`[data-regle="${id}"]`) as HTMLElement;
  return { ...monte, section, ligne };
}

describe("Paramètres : une règle qui attend sa carte (P3-d)", () => {
  it("« Prochaine : jeu. 10 déc., Enfant 2 (apparaît ce jour-là) », lue une fois par version", async () => {
    const { panneau, connexion, ligne } = await parametresAttente();
    expect(texte(ligne("arroser").querySelector(".prochaine-regle"))).toBe(
      "Prochaine : jeu. 10 déc., Enfant 2 (apparaît ce jour-là)",
    );
    expect(texte(ligne("arroser").querySelector(".resume-regle"))).toBe(
      "Toutes les semaines le jeudi, à tour de rôle : Enfant 1, Enfant 2 ; la carte apparaît le jour même",
    );
    // La règle avec une carte ouverte : pas de ligne « Prochaine », pas de lecture.
    expect(ligne("poubelles").querySelector(".prochaine-regle")).toBeNull();
    expect(connexion.apercus()).toEqual([
      { type: "kanban_familial/recurrence/apercu", recurrence_id: "arroser", nombre: 1 },
    ]);
    // Une autre règle change : pas de nouvelle lecture.
    connexion.emettreChangements([
      { collection: "recurrence", action: "modifie", id: "poubelles", objet: regle({ version: 16 }) },
    ]);
    await stabiliser(panneau);
    expect(connexion.apercus()).toHaveLength(1);
    // La règle change : relue.
    connexion.reponses["kanban_familial/recurrence/apercu"] = () => apercuArroser("2026-12-17");
    connexion.emettreChangements([
      { collection: "recurrence", action: "modifie", id: "arroser", objet: arroser({ attendue_le: "2026-12-17", version: 5 }) },
    ]);
    await stabiliser(panneau);
    expect(connexion.apercus()).toHaveLength(2);
    expect(texte(ligne("arroser").querySelector(".prochaine-regle"))).toBe(
      "Prochaine : jeu. 17 déc., Enfant 2 (apparaît ce jour-là)",
    );
  });

  it("sans aperçu (refus) : la date attendue seule", async () => {
    const { ligne } = await parametresAttente({
      reponse: () => {
        throw { code: "unknown_error", message: "Panne" };
      },
    });
    expect(texte(ligne("arroser").querySelector(".prochaine-regle"))).toBe(
      "Prochaine : jeu. 10 déc. (apparaît ce jour-là)",
    );
  });

  it("une réponse dépassée (règle changée entre-temps) est ignorée", async () => {
    const { panneau, connexion, ligne } = await parametresAttente({ reponse: null });
    // Pendant la lecture : la date attendue seule.
    expect(texte(ligne("arroser").querySelector(".prochaine-regle"))).toBe(
      "Prochaine : jeu. 10 déc. (apparaît ce jour-là)",
    );
    connexion.emettreChangements([
      { collection: "recurrence", action: "modifie", id: "arroser", objet: arroser({ attendue_le: "2026-12-17", version: 5 }) },
    ]);
    await stabiliser(panneau);
    expect(connexion.apercus()).toHaveLength(2);
    // La lecture de la version 5 répond d'abord, puis celle de la version 4.
    const lectures = connexion.enAttente
      .map((c, i) => [c, i] as const)
      .filter(([c]) => c.message.type === "kanban_familial/recurrence/apercu")
      .map(([, i]) => i);
    expect(lectures).toHaveLength(2);
    connexion.resoudre(apercuArroser("2026-12-17"), lectures[1]);
    await stabiliser(panneau);
    connexion.resoudre(apercuArroser("2026-12-10"), lectures[0]);
    await stabiliser(panneau);
    expect(texte(ligne("arroser").querySelector(".prochaine-regle"))).toBe(
      "Prochaine : jeu. 17 déc., Enfant 2 (apparaît ce jour-là)",
    );
  });

  it("« Ouvrir la dernière carte » ouvre sa fiche ; absent si elle est archivée ou partie", async () => {
    const { panneau, racine, connexion, ligne } = await parametresAttente();
    const lien = ligne("arroser").querySelector(".ouvrir-derniere-carte") as HTMLButtonElement;
    expect(texte(lien)).toBe("Ouvrir la dernière carte");
    expect(lien.getAttribute("aria-label")).toBe("Ouvrir la dernière carte « Arroser les plantes »");
    expect(ligne("arroser").querySelectorAll(".ouvrir-carte")).toHaveLength(1);
    lien.click();
    connexion.reponses["kanban_familial/recurrence/apercu"] = () => apercuArroser();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-parametres")).toBeNull();
    expect((racine.querySelector("kf-fiche input[name=titre]") as HTMLInputElement).value).toBe("Arroser les plantes");
    nettoyer();

    const archivee = await parametresAttente({
      tickets: [carteRecurrente(), derniereArroser({ archive_le: "2026-12-05T08:00:00+00:00" })],
    });
    expect(archivee.ligne("arroser").querySelector(".ouvrir-derniere-carte")).toBeNull();
    expect(archivee.ligne("arroser").querySelector(".prochaine-regle")).not.toBeNull();
    nettoyer();

    const partie = await parametresAttente({ tickets: [carteRecurrente()] });
    expect(partie.ligne("arroser").querySelector(".ouvrir-derniere-carte")).toBeNull();
  });
});

// P3-i, CA19 : l'heure d'apparition dans la ligne « Prochaine » et le résumé.

describe("Paramètres : heure d'apparition (P3-i)", () => {
  it("« Prochaine : jeu. 10 déc. à 17:30, Enfant 2 (apparaît ce jour-là) » ; résumé avec l'heure", async () => {
    const { ligne } = await parametresAttente({ arroser: arroser({ heure_apparition: "17:30" }) });
    expect(texte(ligne("arroser").querySelector(".prochaine-regle"))).toBe(
      "Prochaine : jeu. 10 déc. à 17:30, Enfant 2 (apparaît ce jour-là)",
    );
    expect(texte(ligne("arroser").querySelector(".resume-regle"))).toBe(
      "Toutes les semaines le jeudi, à tour de rôle : Enfant 1, Enfant 2 ; la carte apparaît le jour même à 17 h 30",
    );
  });

  it("sans aperçu : la date attendue et l'heure", async () => {
    const { ligne } = await parametresAttente({
      arroser: arroser({ heure_apparition: "06:00" }),
      reponse: () => {
        throw { code: "unknown_error", message: "Panne" };
      },
    });
    expect(texte(ligne("arroser").querySelector(".prochaine-regle"))).toBe(
      "Prochaine : jeu. 10 déc. à 06:00 (apparaît ce jour-là)",
    );
  });
});

// ---------------------------------------------------------------------------
// P3-i, Q5 : une règle sans carte ouverte s'ouvre toujours (« Modifier la règle »).

describe("Paramètres : modifier une règle sans carte (P3-i, Q5)", () => {
  const lien = (ligne: HTMLElement) => ligne.querySelector("button.modifier-regle") as HTMLButtonElement | null;
  const modifications = (connexion: { commandes(): Record<string, unknown>[] }) =>
    connexion.commandes().filter((c) => c.type === "kanban_familial/recurrence/modifier");

  /** « Arroser les plantes » attend sa carte n° 1 : aucune carte au tableau. */
  async function ouvrirRegle(options: { langue?: string; arroser?: Recurrence } = {}) {
    const monte = await monterPanneau({
      langue: options.langue,
      instantane: instantane({
        tickets: [carteRecurrente()],
        recurrences: [regle(), options.arroser ?? arroser({ derniere_occurrence: 0, version: 1 })],
      }),
    });
    monte.connexion.reponses["kanban_familial/recurrence/apercu"] = () => apercuArroser();
    monte.panneau["_ouvrirParametres"]();
    await stabiliser(monte.panneau);
    const section = monte.racine.querySelector("kf-param-recurrences") as HTMLElement;
    const ligne = (id: string) => section.querySelector(`[data-regle="${id}"]`) as HTMLElement;
    return { ...monte, section, ligne };
  }

  async function ficheRegle(options: { langue?: string; arroser?: Recurrence } = {}) {
    const monte = await ouvrirRegle(options);
    (lien(monte.ligne("arroser")) as HTMLButtonElement).click();
    await stabiliser(monte.panneau);
    return { ...monte, f: fiche(monte.racine) };
  }

  it("le lien est sur chaque règle sans carte ouverte (qui attend, arrêtée, terminée), pas sur les autres", async () => {
    const { ligne, section } = await parametres();
    expect(lien(ligne("poubelles"))).toBeNull();
    for (const id of ["draps", "piano"]) {
      expect(texte(lien(ligne(id))), id).toBe("Modifier la règle");
    }
    expect(lien(ligne("draps"))?.getAttribute("aria-label")).toBe("Modifier la règle « Changer les draps »");
    nettoyer();

    const attente = await ouvrirRegle();
    const l = lien(attente.ligne("arroser")) as HTMLButtonElement;
    expect(texte(l)).toBe("Modifier la règle");
    expect(l.getAttribute("aria-label")).toBe("Modifier la règle « Arroser les plantes »");
    expect(attente.ligne("arroser").querySelector(".ouvrir-carte")).toBeNull();
    expect(section).toBeDefined();
  });

  it("la fiche de la règle s'ouvre par-dessus les Paramètres : champs du modèle et « Répéter », sans colonne ni échéance", async () => {
    const { racine, f, connexion } = await ficheRegle({
      arroser: arroser({ derniere_occurrence: 0, version: 1, heure_apparition: "17:30" }),
    });
    expect(racine.querySelector("kf-parametres")).not.toBeNull();
    expect(texte(f.querySelector("h2#kf-fiche-titre"))).toBe("· Règle de la tâche");
    expect(texte(f.querySelector(".aide-regle"))).toBe("Ces réglages valent pour les prochaines cartes de la tâche.");
    expect((f.querySelector("input[name=titre]") as HTMLInputElement).value).toBe("Arroser les plantes");
    expect(f.querySelector('[aria-labelledby="kf-fiche-lbl-colonne"]')).toBeNull();
    expect(f.querySelector("[data-champ=echeance]")).toBeNull();
    expect(f.querySelector(".cette-carte")).toBeNull();
    expect(f.querySelector("kf-repeter")).not.toBeNull();
    expect((f.querySelector("#kf-repeter-heure-apparition") as HTMLInputElement).value).toBe("17:30");
    // Ni Supprimer, ni Archiver : ce sont des gestes sur une carte.
    expect(f.querySelector(".fiche-pied .texte-erreur")).toBeNull();
    expect(texte(f.querySelector(".historique-recurrente"))).toBe(
      "Créée par Parent A le 2 nov. · Déjà faite 3 fois · Prochaine : jeu. 10 déc. à 17:30, Enfant 2 (apparaît ce jour-là)",
    );
    expect(connexion.apercus()[1]).toEqual({
      type: "kanban_familial/recurrence/apercu",
      recurrence_id: "arroser",
      nombre: 1,
    });
  });

  it("« Enregistrer » : recurrence/modifier (modèle et heure d'apparition, version de la règle) ; focus rendu au lien", async () => {
    const { panneau, racine, f, connexion } = await ficheRegle();
    saisir(f.querySelector("input[name=titre]"), "Arroser le jardin");
    saisir(f.querySelector("#kf-repeter-heure-apparition"), "18:00");
    await stabiliser(panneau);
    enregistrer(racine);
    await stabiliser(panneau);
    expect(modifications(connexion)).toEqual([
      {
        type: "kanban_familial/recurrence/modifier",
        recurrence_id: "arroser",
        version: 1,
        heure_apparition: "18:00",
        modele: { ...arroser().modele, titre: "Arroser le jardin" },
      },
    ]);
    expect(connexion.commandes().some((c) => String(c.type).includes("ticket/"))).toBe(false);
    connexion.resoudre({ recurrence: arroser({ derniere_occurrence: 0, version: 2 }), ticket: null });
    await stabiliser(panneau);
    expect(racine.querySelector("kf-fiche")).toBeNull();
    expect(racine.querySelector("kf-parametres")).not.toBeNull();
    expect((racine as ShadowRoot).activeElement?.classList.contains("modifier-regle")).toBe(true);
  });

  it("rythme changé d'une règle qui attend : la case « Recalculer » est proposée et envoyée ; sans changement, rien n'est envoyé", async () => {
    const { panneau, racine, f, connexion } = await ficheRegle();
    expect(f.querySelector("input[name=recalculer]")).toBeNull();
    enregistrer(racine);
    await stabiliser(panneau);
    expect(modifications(connexion)).toEqual([]);
    expect(racine.querySelector("kf-fiche")).toBeNull();

    (lien(racine.querySelector('[data-regle="arroser"]') as HTMLElement) as HTMLButtonElement).click();
    await stabiliser(panneau);
    const g = fiche(racine);
    (g.querySelector('kf-repeter .jour[data-jour="1"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    const caseRecalcul = g.querySelector("input[name=recalculer]") as HTMLInputElement;
    expect(caseRecalcul).not.toBeNull();
    caseRecalcul.checked = true;
    caseRecalcul.dispatchEvent(new Event("change"));
    await stabiliser(panneau);
    enregistrer(racine);
    await stabiliser(panneau);
    expect(modifications(connexion)).toEqual([
      {
        type: "kanban_familial/recurrence/modifier",
        recurrence_id: "arroser",
        version: 1,
        regle: "FREQ=WEEKLY;BYDAY=TU,TH",
        recalculer_carte_ouverte: true,
      },
    ]);
  });

  it("règle modifiée ailleurs : bandeau et « Recharger » ; règle supprimée : message, seul « Fermer » reste", async () => {
    const { panneau, f, connexion } = await ficheRegle();
    connexion.emettreChangements([
      { collection: "recurrence", action: "modifie", id: "arroser", objet: arroser({ derniere_occurrence: 0, version: 2, modele: { ...arroser().modele, titre: "Arroser (tablette)" } }) },
    ]);
    await stabiliser(panneau);
    expect(texte(f.querySelector(".conflit-fiche"))).toBe("Cette règle vient d'être modifiée sur un autre écran. Recharger");
    bouton(f, "Recharger")?.click();
    await stabiliser(panneau);
    expect((f.querySelector("input[name=titre]") as HTMLInputElement).value).toBe("Arroser (tablette)");
    expect(f.querySelector(".conflit-fiche")).toBeNull();

    connexion.emettreChangements([{ collection: "recurrence", action: "supprime", id: "arroser", objet: null }]);
    await stabiliser(panneau);
    expect(texte(f.querySelector(".bandeau.erreur"))).toBe("Cette règle n'existe plus.");
    expect(f.querySelector("button.enregistrer")).toBeNull();
    expect(texte(f.querySelector("button.annuler"))).toBe("Fermer");
  });

  it("en anglais : « Edit the rule », titre et aide de la fiche", async () => {
    const { ligne, f } = await (async () => {
      const monte = await ouvrirRegle({ langue: "en" });
      const l = lien(monte.ligne("arroser")) as HTMLButtonElement;
      expect(texte(l)).toBe("Edit the rule");
      expect(l.getAttribute("aria-label")).toBe("Edit the rule “Arroser les plantes”");
      l.click();
      await stabiliser(monte.panneau);
      return { ...monte, f: fiche(monte.racine) };
    })();
    expect(ligne("arroser")).not.toBeNull();
    expect(texte(f.querySelector("h2#kf-fiche-titre"))).toBe("· Task rule");
    expect(texte(f.querySelector(".aide-regle"))).toBe("These settings apply to the task's next cards.");
  });

  it("droits perdus pendant la fiche de la règle : elle se ferme sans rien envoyer", async () => {
    const { panneau, racine, f, connexion } = await ficheRegle();
    saisir(f.querySelector("input[name=titre]"), "Arroser");
    connexion.reponses["kanban_familial/tableau"] = () =>
      instantane({ moi: MOI_ENFANT, tickets: [carteRecurrente()], recurrences: [regle(), arroser()] });
    connexion.emettreChangements([{ collection: "membre", action: "modifie", id: PARENT_A, objet: null }]);
    await stabiliser(panneau);
    expect(racine.querySelector("kf-fiche")).toBeNull();
    expect(modifications(connexion)).toEqual([]);
  });
});
