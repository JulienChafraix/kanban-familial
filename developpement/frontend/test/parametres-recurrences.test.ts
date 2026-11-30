// P3-a, CA24 : carte « Tâches récurrentes » des Paramètres.
import { afterEach, describe, expect, it } from "vitest";
import type { Recurrence } from "../src/api/types.ts";
import { carteRecurrente, ENFANT_1, instantane, regle } from "./outils/donnees.ts";
import { saisir } from "./outils/fiche.ts";
import { monterPanneau, nettoyer, stabiliser, texte } from "./outils/monter.ts";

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
    expect(texte(section.querySelector("h2"))).toBe("Tâches récurrentes");
    expect([...section.querySelectorAll("[data-regle]")].map((l) => l.getAttribute("data-regle"))).toEqual([
      "poubelles",
      "draps",
      "piano",
    ]);
    expect(texte(ligne("poubelles").querySelector(".nom-param"))).toBe("Sortir les poubelles active");
    expect(texte(ligne("poubelles").querySelector(".resume-regle"))).toBe(
      "Toutes les semaines le lundi et le jeudi, avant 20 h, à tour de rôle : Enfant 1, Enfant 2",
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
