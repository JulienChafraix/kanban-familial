// Lot P3-f, CA16 (analyse 3.7) : le panneau recompose le message d'un modèle
// dans la langue de l'écran. En français, il est identique, caractère pour
// caractère, à modeles.message_application (cas de test_modeles_calcul.py).
import { afterEach, describe, expect, it } from "vitest";
import type { Modele, PourModele, Ticket } from "../src/api/types.ts";
import { messageAnnulation, messageApplication } from "../src/etat/modeles.ts";
import { depuisInstantane } from "../src/etat/tableau.ts";
import { definirLangue } from "../src/i18n/langue.ts";
import { ENFANT_1, ENFANT_2, instantane, membres, modele, PARENT_A, quatreModeles, REGLAGES, ticket } from "./outils/donnees.ts";
import { monterPanneau, nettoyer, stabiliser, texte } from "./outils/monter.ts";

afterEach(nettoyer);

const ENFANT_3 = "enfant_3";
const liste = [
  ...membres(),
  { ...membres()[2], id: ENFANT_3, prenom: "Enfant 3" },
];
const etat = depuisInstantane(instantane({ membres: liste }));

const NOMS: Record<string, string> = { "Enfant 1": ENFANT_1, "Enfant 2": ENFANT_2, "Enfant 3": ENFANT_3 };
const id = (prenom: string) => NOMS[prenom];

/** Réponse de modele/appliquer pour « chacun » (un ticket par créé) ou « ensemble » (un ticket à plusieurs). */
function message(pour: PourModele, crees: string[], sautes: string[], nom = "Ranger son linge"): string {
  const tickets: Ticket[] =
    pour === "chacun"
      ? crees.map((p, i) => ticket({ id: `n${i}`, assignes: [id(p)] }))
      : crees.length
        ? [ticket({ id: "n0", assignes: crees.map(id) })]
        : [];
  const m: Pick<Modele, "nom" | "pour" | "contenu"> = { nom, pour, contenu: modele().contenu };
  return messageApplication(m, { tickets, membres_sautes: sautes.map(id) }, etat);
}

function messageGroupe(cree: boolean): string {
  const m = modele({ nom: "Mettre la table", pour: "groupe", contenu: { ...modele().contenu, groupe: "enfants" } });
  return messageApplication(m, { tickets: cree ? [ticket({ id: "n0", assignes: [] })] : [], membres_sautes: [] }, etat);
}

// Les cas de test_modeles_calcul.py (français) ; en anglais, les formes
// fixées par l'orchestrateur (« already has one », « Nothing created: »).
const CAS: [PourModele, string[], string[], string, string][] = [
  ["chacun", ["Enfant 1", "Enfant 2"], [], "« Ranger son linge » créé pour Enfant 1 et Enfant 2.", "“Ranger son linge” added for Enfant 1 and Enfant 2."],
  ["chacun", ["Enfant 1"], ["Enfant 2"], "« Ranger son linge » créé pour Enfant 1. Enfant 2 a déjà le sien.", "“Ranger son linge” added for Enfant 1. Enfant 2 already has one."],
  ["chacun", ["Enfant 1"], ["Enfant 2", "Enfant 3"], "« Ranger son linge » créé pour Enfant 1. Enfant 2 et Enfant 3 ont déjà le leur.", "“Ranger son linge” added for Enfant 1. Enfant 2 and Enfant 3 already have one."],
  ["chacun", [], ["Enfant 1", "Enfant 2"], "Rien de créé : Enfant 1 et Enfant 2 ont déjà le leur.", "Nothing created: Enfant 1 and Enfant 2 already have one."],
  ["chacun", [], ["Enfant 1"], "Rien de créé : Enfant 1 a déjà le sien.", "Nothing created: Enfant 1 already has one."],
  ["chacun", ["Enfant 1", "Enfant 2", "Enfant 3"], [], "« Ranger son linge » créé pour Enfant 1, Enfant 2 et Enfant 3.", "“Ranger son linge” added for Enfant 1, Enfant 2 and Enfant 3."],
  ["ensemble", ["Enfant 1", "Enfant 2"], [], "« Ranger son linge » créé pour Enfant 1 et Enfant 2, ensemble.", "“Ranger son linge” added for Enfant 1 and Enfant 2, together."],
  ["ensemble", ["Enfant 1"], [], "« Ranger son linge » créé pour Enfant 1.", "“Ranger son linge” added for Enfant 1."],
  ["ensemble", ["Enfant 2"], ["Enfant 1"], "« Ranger son linge » créé pour Enfant 2. Enfant 1 l'a déjà.", "“Ranger son linge” added for Enfant 2. Enfant 1 already has it."],
  ["ensemble", [], ["Enfant 1", "Enfant 2"], "Rien de créé : Enfant 1 et Enfant 2 l'ont déjà.", "Nothing created: Enfant 1 and Enfant 2 already have it."],
];

describe("messageApplication (CA16)", () => {
  it.each(CAS)("%s, créés %j, sautés %j", (pour, crees, sautes, francais, anglais) => {
    expect(message(pour, crees, sautes)).toBe(francais);
    definirLangue("en");
    expect(message(pour, crees, sautes)).toBe(anglais);
  });

  it("groupe : créé, puis déjà là", () => {
    expect(messageGroupe(true)).toBe("« Mettre la table » créé pour le groupe Enfants.");
    expect(messageGroupe(false)).toBe("Rien de créé : le groupe Enfants l'a déjà.");
    definirLangue("en");
    expect(messageGroupe(true)).toBe("“Mettre la table” added for the Enfants group.");
    expect(messageGroupe(false)).toBe("Nothing created: the Enfants group already has one.");
  });

  it("membre ou groupe inconnu : l'identifiant, sans planter", () => {
    const m = modele({ pour: "groupe", contenu: { ...modele().contenu, groupe: "disparu" } });
    expect(messageApplication(m, { tickets: [], membres_sautes: [] }, etat)).toBe("Rien de créé : le groupe disparu l'a déjà.");
    const c = modele({ pour: "chacun" });
    expect(messageApplication(c, { tickets: [], membres_sautes: ["fantome"] }, etat)).toBe("Rien de créé : fantome a déjà le sien.");
  });
});

describe("messageAnnulation (CA16)", () => {
  it.each([
    [2, 0, "Annulé.", "Undone."],
    [1, 1, "Annulé, sauf 1 ticket déjà modifié.", "Undone, except 1 task already changed."],
    [1, 2, "Annulé, sauf 2 tickets déjà modifiés.", "Undone, except 2 tasks already changed."],
    [0, 2, "Rien à annuler : les tickets ont déjà été modifiés.", "Nothing to undo: the tasks have already been changed."],
  ])("%i archivés, %i gardés", (archives, gardes, francais, anglais) => {
    expect(messageAnnulation(archives, gardes)).toBe(francais);
    definirLangue("en");
    expect(messageAnnulation(archives, gardes)).toBe(anglais);
  });
});

describe("le panneau affiche le message recomposé, pas r.message (CA16)", () => {
  it("en anglais, puis rebascule en direct en français", async () => {
    const monte = await monterPanneau({ langue: "en", instantane: instantane({ modeles: quatreModeles() }) });
    const { panneau, racine, connexion } = monte;
    (racine.querySelector("[data-modeles]") as HTMLButtonElement).click();
    await stabiliser(panneau);
    (racine.querySelector('kf-menu-modeles [data-modele="linge"] .appliquer-modele') as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.resoudre({
      tickets: [ticket({ id: "n1", titre: "Ranger son linge", assignes: [PARENT_A], modele_id: "linge" })],
      ticket_ids: ["n1"],
      membres_sautes: [ENFANT_1],
      tickets_existants: [],
      message: "« Ranger son linge » créé pour Parent A. Enfant 1 a déjà le sien.",
    });
    await stabiliser(panneau);
    const zone = () => racine.querySelector(".notification.info") as HTMLElement;
    expect(texte(zone().querySelector(".texte"))).toBe("“Ranger son linge” added for Parent A. Enfant 1 already has one.");
    expect(texte(zone().querySelector(".action-notification"))).toBe("Undo");
    // Le réglage passe à « fr » : le message affiché se retraduit.
    connexion.emettreChangements([
      { collection: "reglages", action: "modifie", id: null, objet: { ...REGLAGES, langue: "fr" } },
    ]);
    await stabiliser(panneau);
    expect(texte(zone().querySelector(".texte"))).toBe("« Ranger son linge » créé pour Parent A. Enfant 1 a déjà le sien.");
    expect(texte(zone().querySelector(".action-notification"))).toBe("Annuler");
    // « Annuler » : le message d'annulation suit aussi la langue.
    (zone().querySelector(".action-notification") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.resoudre({ archives: ["n1"], gardes: [], message: "Annulé." });
    await stabiliser(panneau);
    connexion.emettreChangements([
      { collection: "reglages", action: "modifie", id: null, objet: { ...REGLAGES, langue: "en" } },
    ]);
    await stabiliser(panneau);
    expect(texte(zone().querySelector(".texte"))).toBe("Undone.");
  });

  it("en anglais, identique au message du serveur (cas croisé avec test_modeles_langue.py)", async () => {
    const monte = await monterPanneau({ langue: "en", instantane: instantane({ modeles: quatreModeles() }) });
    const { panneau, racine, connexion } = monte;
    (racine.querySelector("[data-modeles]") as HTMLButtonElement).click();
    await stabiliser(panneau);
    (racine.querySelector('kf-menu-modeles [data-modele="linge"] .appliquer-modele') as HTMLButtonElement).click();
    await stabiliser(panneau);
    // Le message tel que le serveur l'écrit en anglais (test_message_identique_au_panneau).
    const duServeur = "“Ranger son linge” added for Parent A. Enfant 1 already has one.";
    connexion.resoudre({
      tickets: [ticket({ id: "n1", titre: "Ranger son linge", assignes: [PARENT_A], modele_id: "linge" })],
      ticket_ids: ["n1"],
      membres_sautes: [ENFANT_1],
      tickets_existants: [],
      message: duServeur,
    });
    await stabiliser(panneau);
    expect(texte(racine.querySelector(".notification.info .texte"))).toBe(duServeur);
  });
});
