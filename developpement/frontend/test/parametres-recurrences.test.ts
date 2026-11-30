// P3-a, CA24 : carte « Tâches récurrentes » des Paramètres.
import { afterEach, describe, expect, it } from "vitest";
import { carteRecurrente, ENFANT_1, instantane, regle } from "./outils/donnees.ts";
import { monterPanneau, nettoyer, stabiliser, texte } from "./outils/monter.ts";

afterEach(nettoyer);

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
  regle({
    id: "piano",
    regle: "FREQ=DAILY",
    modele: { ...regle().modele, titre: "Réviser le piano", heure: null, picto: "mdi:piano" },
    active: false,
    terminee_le: "2026-12-10T19:00:00+00:00",
    version: 21,
  }),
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

  it("une règle terminée : « Reprendre » accompagné de l'aide « changez d'abord la fin »", async () => {
    const { ligne, bouton } = await parametres();
    const aide = ligne("piano").querySelector(".aide-reprendre") as HTMLElement;
    expect(texte(aide)).toBe("Fin atteinte : changez d'abord la fin dans la fiche d'une de ses cartes.");
    expect(bouton("piano", "reprendre").getAttribute("aria-describedby")).toBe(aide.id);
    // Une règle seulement arrêtée n'a pas cette aide.
    expect(ligne("draps").querySelector(".aide-reprendre")).toBeNull();
    expect(bouton("draps", "reprendre").hasAttribute("aria-describedby")).toBe(false);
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
