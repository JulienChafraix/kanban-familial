// P3-a, CA20 et CA23 : la section « Répéter » dans les trois situations de la fiche.
import { afterEach, describe, expect, it } from "vitest";
import type { ApercuRecurrence, Recurrence, Ticket } from "../src/api/types.ts";
import { dateLocaleISO } from "../src/etat/temps.ts";
import {
  carteRecurrente,
  ENFANT_1,
  ENFANT_2,
  instantane,
  MOI_ENFANT,
  PARENT_A,
  regle,
  ticket,
} from "./outils/donnees.ts";
import type { FausseConnexion } from "./outils/fausse-connexion.ts";
import { enregistrer, fiche, radio, saisir, tableauGlobal } from "./outils/fiche.ts";
import { bouton, carte, nettoyer, stabiliser, texte } from "./outils/monter.ts";

afterEach(nettoyer);

const APERCU: ApercuRecurrence = {
  prochaines: [
    { occurrence: 16, date: "2026-12-03", heure: "20:00", assignes: [ENFANT_2], groupe: null, estimee: false },
  ],
  terminee: false,
  carte_ouverte: "carte-15",
  nb_faites: 14,
};

function repondreApercu(connexion: FausseConnexion, apercu: ApercuRecurrence = APERCU): void {
  connexion.reponses["kanban_familial/recurrence/apercu"] = () => apercu;
}

async function ouvrirCreation(options: { moi?: typeof MOI_ENFANT } = {}) {
  const monte = await tableauGlobal(instantane({ moi: options.moi }));
  repondreApercu(monte.connexion);
  monte.panneau._ouvrirCreation(options.moi ? "idee" : "a_faire");
  await stabiliser(monte.panneau);
  return { ...monte, f: fiche(monte.racine) };
}

async function ouvrirEdition(t: Ticket, recurrences: Recurrence[] = []) {
  const monte = await tableauGlobal(instantane({ tickets: [t], recurrences }));
  repondreApercu(monte.connexion);
  (carte(monte.racine, t.id) as HTMLElement).dispatchEvent(
    new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
  );
  await stabiliser(monte.panneau);
  return { ...monte, f: fiche(monte.racine) };
}

const membre = (f: HTMLElement, id: string) =>
  f.querySelector(`kf-repeter button.puce[data-membre="${id}"]`) as HTMLButtonElement;

/** Coche exactement les jours voulus (0 = lundi). */
function jours(f: HTMLElement, voulus: number[]): void {
  for (let i = 0; i < 7; i += 1) {
    const b = f.querySelector(`kf-repeter .jour[data-jour="${i}"]`) as HTMLButtonElement;
    if ((b.getAttribute("aria-pressed") === "true") !== voulus.includes(i)) b.click();
  }
}

describe("fiche : créer une tâche récurrente (3.10.2 a)", () => {
  it("quatre choix ; une fréquence ouvre la section, fixe la colonne et remplace échéance et assignés", async () => {
    const { panneau, f } = await ouvrirCreation();
    const choix = [...f.querySelectorAll('[aria-labelledby="kf-fiche-lbl-repeter"] [role=radio]')].map((b) =>
      texte(b),
    );
    expect(choix).toEqual(["Une fois", "Chaque jour", "Chaque semaine", "Chaque mois"]);
    expect(f.querySelector("#kf-fiche-echeance")).not.toBeNull();
    radio(f, "kf-fiche-lbl-repeter", "semaine").click();
    await stabiliser(panneau);
    expect(f.querySelector(".section-repeter")).not.toBeNull();
    expect(f.querySelector("#kf-fiche-echeance")).toBeNull();
    expect(f.querySelector("#kf-fiche-lbl-qui")).toBeNull();
    expect(radio(f, "kf-fiche-lbl-colonne", "a_faire").getAttribute("aria-checked")).toBe("true");
    expect(radio(f, "kf-fiche-lbl-colonne", "en_cours").disabled).toBe(true);
    expect(texte(f.querySelector(".colonne-fixee"))).toBe("Une tâche récurrente commence dans « À faire ».");
    expect((f.querySelector("#kf-repeter-debut") as HTMLInputElement).value).toBe(dateLocaleISO(new Date()));
  });

  it("« Enregistrer » envoie recurrence/creer : ordre de sélection, Avancer/Reculer, jours, heure, fin", async () => {
    const { panneau, racine, connexion, f } = await ouvrirCreation();
    saisir(f.querySelector("input[name=titre]"), "Sortir les poubelles");
    // Assignés choisis avant la fréquence : ils deviennent la rotation.
    (f.querySelector('#kf-fiche-lbl-qui ~ .groupe-puces [data-membre="enfant_2"]') as HTMLButtonElement).click();
    (f.querySelector('#kf-fiche-lbl-qui ~ .groupe-puces [data-membre="enfant_1"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    radio(f, "kf-fiche-lbl-repeter", "semaine").click();
    await stabiliser(panneau);
    expect([...f.querySelectorAll(".ordre-rotation li")].map((li) => li.getAttribute("data-membre"))).toEqual([
      ENFANT_2,
      ENFANT_1,
    ]);
    (f.querySelector('[aria-label="Reculer Enfant 1"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    jours(f, [0, 3]);
    await stabiliser(panneau);
    saisir(f.querySelector("#kf-repeter-heure"), "20:00");
    radio(f, "kf-repeter-lbl-fin", "apres").click();
    await stabiliser(panneau);
    saisir(f.querySelector('input[type=number][data-champ="repeter-fin"]'), "10");
    await stabiliser(panneau);
    expect(texte(f.querySelector(".resume-en-clair"))).toBe(
      "Toutes les semaines le lundi et le jeudi, avant 20 h, à tour de rôle : Enfant 1, Enfant 2, 10 fois",
    );
    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([
      {
        type: "kanban_familial/recurrence/creer",
        regle: "FREQ=WEEKLY;BYDAY=MO,TH",
        base: "dates_fixes",
        debut: dateLocaleISO(new Date()),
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
          picto: null,
          nature: null,
        },
      },
    ]);
    connexion.resoudre({ recurrence: regle(), ticket: carteRecurrente() });
    await stabiliser(panneau);
    expect(racine.querySelector("kf-fiche")).toBeNull();
  });

  it("intervalle (Moins, Plus), base « après avoir été finie », mois : le jour du mois", async () => {
    const { panneau, racine, connexion, f } = await ouvrirCreation();
    saisir(f.querySelector("input[name=titre]"), "Changer les draps");
    radio(f, "kf-fiche-lbl-repeter", "mois").click();
    await stabiliser(panneau);
    (f.querySelector('#kf-repeter-jour-mois') as HTMLSelectElement).value = "-1";
    f.querySelector("#kf-repeter-jour-mois")?.dispatchEvent(new Event("change"));
    (f.querySelector('[aria-label="Plus"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(texte(f.querySelector(".ligne-intervalle"))).toContain("Tous les − 2 + mois");
    expect(texte(f.querySelector(".resume-en-clair"))).toBe("Tous les 2 mois le dernier jour");
    radio(f, "kf-repeter-lbl-base", "apres_fin").click();
    radio(f, "kf-repeter-lbl-qui", "premier").click();
    await stabiliser(panneau);
    expect(f.querySelector("#kf-repeter-jour-mois")).toBeNull();
    (f.querySelector('kf-repeter button.puce[data-groupe="enfants"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes()[0]).toMatchObject({
      type: "kanban_familial/recurrence/creer",
      regle: "FREQ=MONTHLY;INTERVAL=2",
      base: "apres_fin",
      qui: { mode: "premier", membres: [] },
      modele: { groupe: "enfants" },
    });
  });

  it("erreurs locales sous la bonne partie, rien n'est envoyé", async () => {
    const { panneau, racine, connexion, f } = await ouvrirCreation();
    saisir(f.querySelector("input[name=titre]"), "Devoirs");
    radio(f, "kf-fiche-lbl-repeter", "semaine").click();
    await stabiliser(panneau);
    jours(f, []);
    await stabiliser(panneau);
    // Le résumé le dit tout de suite, sans aperçu.
    expect(texte(f.querySelector(".resume-repeter .erreur-champ"))).toBe("Choisis au moins un jour.");
    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([]);
    expect(texte(f.querySelector("#kf-repeter-erreur-jours"))).toBe("Choisis au moins un jour.");
    expect(texte(f.querySelector("#kf-repeter-erreur-qui"))).toBe("Choisis au moins une personne.");
    expect(f.querySelector(".jours-semaine")?.getAttribute("aria-invalid")).toBe("true");
    expect(racine.activeElement?.getAttribute("data-champ")).toBe("repeter-jours");
  });

  it("refus du serveur : le message va sous la partie fautive", async () => {
    const { panneau, racine, connexion, f } = await ouvrirCreation();
    saisir(f.querySelector("input[name=titre]"), "Devoirs");
    radio(f, "kf-fiche-lbl-repeter", "jour").click();
    await stabiliser(panneau);
    membre(f, ENFANT_1).click();
    radio(f, "kf-repeter-lbl-fin", "le").click();
    await stabiliser(panneau);
    saisir(f.querySelector('input[type=date][data-champ="repeter-fin"]'), "2026-01-01");
    await stabiliser(panneau);
    enregistrer(racine);
    await stabiliser(panneau);
    connexion.rejeter({ code: "invalid_format", message: "fin.date : la fin est avant la première carte", champs: ["fin.date"] });
    await stabiliser(panneau);
    expect(texte(f.querySelector("#kf-repeter-erreur-fin"))).toBe("fin.date : la fin est avant la première carte");
    expect(racine.querySelector("kf-fiche")).not.toBeNull();
  });

  it("la fiche simplifiée (enfant) n'a pas de « Répéter »", async () => {
    const { f } = await ouvrirCreation({ moi: MOI_ENFANT });
    expect(f.querySelector("kf-repeter")).toBeNull();
  });
});

describe("fiche : rendre récurrent un ticket existant (3.10.2 b)", () => {
  const vaisselle = () =>
    ticket({ id: "vaisselle", titre: "Vaisselle", projet: "maison", assignes: [ENFANT_1], version: 4 });

  it("ticket/modifier d'abord, puis recurrence/creer avec ticket_id et la version reçue", async () => {
    const { panneau, racine, connexion, f } = await ouvrirEdition(vaisselle());
    saisir(f.querySelector("input[name=titre]"), "Faire la vaisselle");
    radio(f, "kf-fiche-lbl-repeter", "jour").click();
    await stabiliser(panneau);
    expect(membre(f, ENFANT_1).getAttribute("aria-pressed")).toBe("true");
    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([
      { type: "kanban_familial/ticket/modifier", ticket_id: "vaisselle", version: 4, titre: "Faire la vaisselle" },
    ]);
    connexion.resoudre({ ticket: { ...vaisselle(), titre: "Faire la vaisselle", version: 5 } });
    await stabiliser(panneau);
    expect(connexion.commandes()[1]).toMatchObject({
      type: "kanban_familial/recurrence/creer",
      regle: "FREQ=DAILY",
      ticket_id: "vaisselle",
      version: 5,
      qui: { mode: "tour_de_role", membres: [ENFANT_1] },
      modele: { titre: "Faire la vaisselle", projet: "maison" },
    });
    // La règle échoue : la carte reste enregistrée, l'erreur s'affiche ;
    // un nouvel essai ne renvoie que la règle.
    connexion.rejeter({ code: "invalid_format", message: "qui.membres : membre inconnu", champs: ["qui.membres"] });
    await stabiliser(panneau);
    expect(texte(f.querySelector("#kf-repeter-erreur-qui"))).toBe("qui.membres : membre inconnu");
    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes().map((c) => c.type)).toEqual([
      "kanban_familial/ticket/modifier",
      "kanban_familial/recurrence/creer",
      "kanban_familial/recurrence/creer",
    ]);
    expect(connexion.commandes()[2]).toMatchObject({ ticket_id: "vaisselle", version: 5 });
  });

  it("désactivé si la colonne choisie dans la fiche est Fait ou Idées : seul ticket/modifier part", async () => {
    const { panneau, racine, connexion, f } = await ouvrirEdition(vaisselle());
    radio(f, "kf-fiche-lbl-repeter", "jour").click();
    await stabiliser(panneau);
    for (const [colonne, aide] of [
      ["idee", "Une idée se répète une fois validée : choisissez une autre colonne."],
      ["fait", "Une carte mise dans « Fait » ne se répète pas : choisissez une autre colonne."],
    ] as const) {
      radio(f, "kf-fiche-lbl-colonne", colonne).click();
      await stabiliser(panneau);
      expect(radio(f, "kf-fiche-lbl-repeter", "semaine").disabled).toBe(true);
      expect([...f.querySelectorAll("kf-repeter .aide")].map((e) => texte(e))).toContain(aide);
    }
    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([
      expect.objectContaining({ type: "kanban_familial/ticket/modifier", ticket_id: "vaisselle", statut: "fait" }),
    ]);
    connexion.resoudre({ ticket: { ...vaisselle(), statut: "fait", version: 5 } });
    await stabiliser(panneau);
    expect(connexion.commandes()).toHaveLength(1);
    expect(racine.querySelector("kf-fiche")).toBeNull();
  });

  it("désactivé sur une idée et sur un ticket fait, avec l'aide", async () => {
    for (const [statut, aide] of [
      ["idee", "Une idée se répète une fois validée."],
      ["fait", "Ce ticket est fait."],
    ] as const) {
      const { f } = await ouvrirEdition(ticket({ id: "x", statut }));
      expect(radio(f, "kf-fiche-lbl-repeter", "semaine").disabled).toBe(true);
      expect(texte(f.querySelector("kf-repeter .aide"))).toBe(aide);
      nettoyer();
    }
  });
});

describe("fiche : carte d'une tâche récurrente (3.10.2 c)", () => {
  it("en-tête, champs partagés, bloc « Cette carte », section préremplie, historique", async () => {
    const { f, connexion } = await ouvrirEdition(carteRecurrente(), [regle()]);
    expect(texte(f.querySelector("h2"))).toBe("· Ticket récurrent");
    expect(texte(f.querySelector("fieldset.cette-carte legend"))).toBe("Cette carte");
    expect(texte(f.querySelector("fieldset.cette-carte #kf-fiche-lbl-qui"))).toBe("Cette fois");
    expect(f.querySelector("fieldset.cette-carte #kf-fiche-echeance")).not.toBeNull();
    expect(radio(f, "kf-fiche-lbl-repeter", "semaine").getAttribute("aria-checked")).toBe("true");
    expect(radio(f, "kf-fiche-lbl-repeter", "une_fois").disabled).toBe(true);
    expect(f.querySelector("#kf-repeter-debut")).toBeNull();
    expect(texte(f.querySelector(".historique-recurrente"))).toBe(
      "Créée par Parent A le 2 nov. · Déjà faite 14 fois · Carte n° 15 · Prochaine : jeu. 3 déc., Enfant 2",
    );
    expect(connexion.apercus()[0]).toEqual({
      type: "kanban_familial/recurrence/apercu",
      recurrence_id: "poubelles",
      nombre: 1,
    });
    expect(texte(f.querySelector(".mention-partages"))).toContain("valent aussi pour les prochaines cartes");
    // La case n'apparaît que si le rythme ou « qui » change.
    expect(f.querySelector("input[name=recalculer]")).toBeNull();
  });

  it("« Enregistrer » : ticket/modifier puis recurrence/modifier (champs partagés et rythme)", async () => {
    const { panneau, racine, connexion, f } = await ouvrirEdition(carteRecurrente(), [regle()]);
    saisir(f.querySelector("input[name=titre]"), "Sortir le bac");
    jours(f, [1]);
    await stabiliser(panneau);
    const caseRecalcul = f.querySelector("input[name=recalculer]") as HTMLInputElement;
    expect(caseRecalcul).not.toBeNull();
    caseRecalcul.checked = true;
    caseRecalcul.dispatchEvent(new Event("change"));
    await stabiliser(panneau);
    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([
      { type: "kanban_familial/ticket/modifier", ticket_id: "carte-15", version: 2, titre: "Sortir le bac" },
    ]);
    connexion.resoudre({ ticket: carteRecurrente({ titre: "Sortir le bac", version: 3 }) });
    await stabiliser(panneau);
    expect(connexion.commandes()[1]).toEqual({
      type: "kanban_familial/recurrence/modifier",
      recurrence_id: "poubelles",
      version: 15,
      regle: "FREQ=WEEKLY;BYDAY=TU",
      modele: { ...regle().modele, titre: "Sortir le bac" },
      recalculer_carte_ouverte: true,
    });
    connexion.resoudre({ recurrence: regle({ version: 16 }), ticket: null });
    await stabiliser(panneau);
    expect(racine.querySelector("kf-fiche")).toBeNull();
  });

  it("passer la carte en Fait et changer la règle : la règle d'abord (sans recalcul), puis la carte", async () => {
    const { panneau, racine, connexion, f } = await ouvrirEdition(carteRecurrente(), [regle()]);
    jours(f, [1]);
    await stabiliser(panneau);
    const caseRecalcul = f.querySelector("input[name=recalculer]") as HTMLInputElement;
    caseRecalcul.checked = true;
    caseRecalcul.dispatchEvent(new Event("change"));
    radio(f, "kf-fiche-lbl-colonne", "fait").click();
    await stabiliser(panneau);
    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([
      { type: "kanban_familial/recurrence/modifier", recurrence_id: "poubelles", version: 15, regle: "FREQ=WEEKLY;BYDAY=TU" },
    ]);
    connexion.resoudre({ recurrence: regle({ regle: "FREQ=WEEKLY;BYDAY=TU", version: 16 }), ticket: null });
    await stabiliser(panneau);
    expect(connexion.commandes()[1]).toMatchObject({
      type: "kanban_familial/ticket/modifier",
      ticket_id: "carte-15",
      version: 2,
      statut: "fait",
    });
    // La carte échoue : la règle est déjà enregistrée, un nouvel essai ne
    // renvoie que la carte (pas de faux « modifiée ailleurs »).
    connexion.rejeter({ code: "conflict", message: "Refusé." });
    await stabiliser(panneau);
    expect(f.querySelector(".conflit-fiche")).toBeNull();
    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes().map((c) => c.type)).toEqual([
      "kanban_familial/recurrence/modifier",
      "kanban_familial/ticket/modifier",
      "kanban_familial/ticket/modifier",
    ]);
    connexion.resoudre({ ticket: carteRecurrente({ statut: "fait", version: 3 }) });
    await stabiliser(panneau);
    expect(racine.querySelector("kf-fiche")).toBeNull();
  });

  it("une ancienne carte (pas la carte ouverte) : l'historique n'annonce pas « Prochaine »", async () => {
    const ancienne = carteRecurrente({ id: "carte-14", occurrence: 14, statut: "fait", fait_le: "2026-11-27T19:00:00+00:00" });
    const { f } = await ouvrirEdition(ancienne, [regle()]);
    expect(texte(f.querySelector(".historique-recurrente"))).toBe(
      "Créée par Parent A le 2 nov. · Déjà faite 14 fois · Carte n° 14",
    );
  });

  it("une règle changée ailleurs : version_conflict, bandeau « Recharger »", async () => {
    const { panneau, racine, connexion, f } = await ouvrirEdition(carteRecurrente(), [regle()]);
    radio(f, "kf-repeter-lbl-qui", "ensemble").click();
    await stabiliser(panneau);
    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes()[0]).toMatchObject({
      type: "kanban_familial/recurrence/modifier",
      qui: { mode: "ensemble", membres: [ENFANT_1, ENFANT_2] },
    });
    connexion.rejeter({ code: "version_conflict", message: "modifiée" });
    await stabiliser(panneau);
    expect(f.querySelector(".conflit-fiche")).not.toBeNull();
    expect(bouton(f, "Recharger")).toBeDefined();
  });

  it("recalcul refusé (la carte tomberait après la fin) : le message du serveur s'affiche (tour 2, M-3)", async () => {
    const message =
      "La carte ouverte tomberait après la fin de la répétition : décochez « Recalculer aussi la carte ouverte » ou changez la fin.";
    const { panneau, racine, connexion, f } = await ouvrirEdition(carteRecurrente(), [
      regle({ fin: { type: "le", date: "2026-12-01", nombre: null } }),
    ]);
    jours(f, [4]);
    await stabiliser(panneau);
    const caseRecalcul = f.querySelector("input[name=recalculer]") as HTMLInputElement;
    caseRecalcul.checked = true;
    caseRecalcul.dispatchEvent(new Event("change"));
    await stabiliser(panneau);
    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([
      {
        type: "kanban_familial/recurrence/modifier",
        recurrence_id: "poubelles",
        version: 15,
        regle: "FREQ=WEEKLY;BYDAY=FR",
        recalculer_carte_ouverte: true,
      },
    ]);
    connexion.rejeter({ code: "conflict", message });
    await stabiliser(panneau);
    expect(racine.querySelector("kf-fiche")).not.toBeNull();
    expect(texte(f)).toContain(message);
    expect(f.querySelector(".conflit-fiche")).toBeNull();
  });

  it("« Arrêter la répétition » avec confirmation ; « Reprendre » ; terminée sans bouton", async () => {
    const { panneau, racine, connexion, f } = await ouvrirEdition(carteRecurrente(), [regle()]);
    bouton(f, "Arrêter la répétition")?.click();
    await stabiliser(panneau);
    expect(texte(f.querySelector("kf-confirmation-inline"))).toContain(
      "Arrêter ? La carte ouverte reste ; les suivantes ne seront plus créées.",
    );
    bouton(f, "Arrêter")?.click();
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([
      { type: "kanban_familial/recurrence/activer", recurrence_id: "poubelles", version: 15, active: false },
    ]);
    connexion.resoudre({ recurrence: regle({ active: false, version: 16 }), ticket: null });
    await stabiliser(panneau);
    expect(racine.querySelector("kf-fiche")).toBeNull();
    nettoyer();

    const arretee = await ouvrirEdition(carteRecurrente(), [regle({ active: false })]);
    expect(texte(arretee.f.querySelector(".historique-recurrente"))).toContain("Répétition arrêtée");
    bouton(arretee.f, "Reprendre la répétition")?.click();
    await stabiliser(arretee.panneau);
    expect(arretee.connexion.commandes()).toEqual([
      { type: "kanban_familial/recurrence/activer", recurrence_id: "poubelles", version: 15, active: true },
    ]);
    nettoyer();

    const terminee = await ouvrirEdition(carteRecurrente(), [
      regle({ active: false, terminee_le: "2026-12-10T19:00:00+00:00" }),
    ]);
    expect(texte(terminee.f.querySelector(".repetition-terminee"))).toBe("Répétition terminée le 10 déc.");
    expect(bouton(terminee.f, "Reprendre la répétition")).toBeUndefined();
  });

  it("supprimer ou archiver la carte ouverte annonce la carte suivante", async () => {
    const { panneau, f } = await ouvrirEdition(carteRecurrente(), [regle()]);
    bouton(f, "Supprimer")?.click();
    await stabiliser(panneau);
    expect(texte(f.querySelector("kf-confirmation-inline"))).toContain(
      "Supprimer cette carte ? La suivante sera créée : jeu. 3 déc., Enfant 2. Pour ne plus répéter la tâche, choisissez « Arrêter la répétition ».",
    );
    bouton(f, "Annuler")?.click();
    await stabiliser(panneau);
    bouton(f, "Archiver")?.click();
    await stabiliser(panneau);
    expect(texte(f.querySelector("kf-confirmation-inline"))).toContain("Archiver cette carte ? La suivante sera créée");
  });

  it("une carte qui n'est pas la carte ouverte garde la confirmation ordinaire", async () => {
    const ancienne = carteRecurrente({ id: "carte-14", occurrence: 14, statut: "fait", fait_le: "2026-11-27T19:00:00+00:00" });
    const { panneau, f } = await ouvrirEdition(ancienne, [regle()]);
    bouton(f, "Supprimer")?.click();
    await stabiliser(panneau);
    expect(texte(f.querySelector("kf-confirmation-inline"))).toContain("Supprimer définitivement ce ticket ?");
    expect(PARENT_A).toBeTruthy();
  });
});
