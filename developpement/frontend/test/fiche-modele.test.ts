// P3-e, CA27 : « Enregistrer comme modèle » depuis la fiche d'un ticket.
import { afterEach, describe, expect, it } from "vitest";
import type { Instantane, Ticket } from "../src/api/types.ts";
import { champDeLaFiche } from "../src/composants/kf-fiche-modele.ts";
import { ENFANT_1, instantane, MOI_ENFANT, modele, ticket } from "./outils/donnees.ts";
import { saisir, tableauGlobal } from "./outils/fiche.ts";
import { carte, nettoyer, stabiliser, texte } from "./outils/monter.ts";

afterEach(nettoyer);

const linge = (champs: Partial<Ticket> = {}): Ticket =>
  ticket({
    id: "t-linge",
    titre: "Ranger son linge",
    projet: "maison",
    assignes: [ENFANT_1],
    etiquettes: ["linge"],
    picto: "🧺",
    nature: "obligatoire",
    echeance: { date: "2026-12-10", heure: "19:00" },
    version: 2,
    ...champs,
  });

async function ouvrir(t: Ticket, i?: Instantane) {
  const monte = await tableauGlobal(i ?? instantane({ tickets: [t], modeles: [modele()] }));
  monte.panneau["_maintenant"] = new Date("2026-12-08T09:00:00");
  carte(monte.racine, t.id)?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  await stabiliser(monte.panneau);
  const dialogue = () => monte.racine.querySelector<HTMLElement>("kf-fiche-modele");
  const f = monte.racine.querySelector<HTMLElement>("kf-fiche") ?? monte.racine;
  return { ...monte, f, dialogue };
}

describe("« Enregistrer comme modèle »", () => {
  it("un parent, en édition : le bouton ouvre la fiche du modèle préremplie, en dialogue", async () => {
    const { f, dialogue, panneau } = await ouvrir(linge());
    const bouton = f.querySelector(".enregistrer-comme-modele") as HTMLButtonElement;
    expect(texte(bouton)).toBe("Enregistrer comme modèle");
    bouton.click();
    await stabiliser(panneau);
    const d = dialogue() as HTMLElement;
    const natif = d.querySelector("dialog.dialogue-fiche-modele") as HTMLDialogElement;
    expect(natif.open).toBe(true);
    expect(natif.getAttribute("aria-labelledby")).toBe("kf-fiche-modele-titre");
    expect(texte(d.querySelector("h2"))).toBe("Nouveau modèle");
    expect((d.querySelector("#kf-modele-titre") as HTMLInputElement).value).toBe("Ranger son linge");
    expect(d.querySelector(`[data-membre="${ENFANT_1}"]`)?.getAttribute("aria-pressed")).toBe("true");
    expect((d.querySelector("#kf-modele-projet") as HTMLSelectElement).value).toBe("maison");
    expect((d.querySelector("#kf-modele-heure") as HTMLInputElement).value).toBe("19:00");
    expect(texte(d.querySelector(".etiquettes-modele"))).toContain("linge");
    expect(d.querySelector(".fermer-modele")).not.toBeNull();
  });

  it("Enregistrer : modele/creer, le dialogue se ferme, un message confirme", async () => {
    const { f, dialogue, panneau, connexion, racine } = await ouvrir(linge());
    (f.querySelector(".enregistrer-comme-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    saisir(dialogue()?.querySelector("#kf-modele-titre") ?? null, "Linge du soir");
    (dialogue()?.querySelector(".enregistrer-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    const c = connexion.commandes().filter((x) => x.type === "kanban_familial/modele/creer").at(-1) as Record<string, unknown>;
    expect(c.nom).toBe("Linge du soir");
    expect(c.pour).toBe("chacun");
    expect(c.membres).toEqual([ENFANT_1]);
    connexion.resoudre({ modele: modele({ id: "soir", nom: "Linge du soir" }) });
    await stabiliser(panneau);
    expect(dialogue()).toBeNull();
    expect(texte(racine.querySelector(".notifications-info"))).toContain("Modèle « Linge du soir » enregistré.");
  });

  it("Fermer, un clic hors du dialogue ou Échap le ferment sans rien envoyer", async () => {
    const { f, dialogue, panneau, connexion } = await ouvrir(linge());
    for (const fermer of [
      (d: HTMLElement) => (d.querySelector(".fermer-modele") as HTMLButtonElement).click(),
      (d: HTMLElement) => (d.querySelector("dialog") as HTMLElement).click(),
      (d: HTMLElement) => (d.querySelector("dialog") as HTMLElement).dispatchEvent(new Event("cancel", { cancelable: true })),
    ]) {
      (f.querySelector(".enregistrer-comme-modele") as HTMLButtonElement).click();
      await stabiliser(panneau);
      const d = dialogue() as HTMLElement;
      // Un clic dans le contenu ne ferme rien.
      (d.querySelector("h2") as HTMLElement).click();
      expect(dialogue()).not.toBeNull();
      fermer(d);
      await stabiliser(panneau);
      expect(dialogue()).toBeNull();
    }
    expect(connexion.commandes().filter((x) => x.type === "kanban_familial/modele/creer")).toEqual([]);
  });

  it("échéance : aujourd'hui, demain, dans N jours (borné), aucune ; groupe sans assigné", async () => {
    const cas: [Partial<Ticket>, string, string][] = [
      [{ echeance: { date: "2026-12-08", heure: null } }, "aujourd_hui", ""],
      [{ echeance: { date: "2026-12-09", heure: "08:00" } }, "demain", ""],
      [{ echeance: null }, "aucune", ""],
      [{ echeance: { date: "2026-12-12", heure: null } }, "dans_n_jours", "4"],
      [{ echeance: { date: "2028-06-01", heure: null } }, "dans_n_jours", "365"],
      [{ assignes: [], groupe: "enfants" }, "dans_n_jours", "groupe"],
    ];
    for (const [champs, attendu, extra] of cas) {
      const t = linge(champs);
      const { f, dialogue, panneau } = await ouvrir(t);
      (f.querySelector(".enregistrer-comme-modele") as HTMLButtonElement).click();
      await stabiliser(panneau);
      const d = dialogue() as HTMLElement;
      expect((d.querySelector("#kf-modele-echeance") as HTMLSelectElement).value).toBe(attendu);
      if (extra === "groupe") {
        expect(d.querySelector('[data-valeur="groupe"]')?.getAttribute("aria-checked")).toBe("true");
        expect((d.querySelector("#kf-modele-groupe") as HTMLSelectElement).value).toBe("enfants");
      }
      if (/^\d+$/.test(extra)) expect((d.querySelector("#kf-modele-jours") as HTMLInputElement).value).toBe(extra);
      nettoyer();
    }
  });

  it("absent pour un enfant, en création, ou sans modèles côté serveur", async () => {
    const enfant = await ouvrir(linge(), instantane({ moi: MOI_ENFANT, tickets: [linge()], modeles: [modele()] }));
    expect(enfant.f.querySelector(".enregistrer-comme-modele")).toBeNull();
    nettoyer();
    const ancien = await ouvrir(linge(), instantane({ tickets: [linge()] }));
    expect(ancien.f.querySelector(".enregistrer-comme-modele")).toBeNull();
  });
});

describe("champDeLaFiche", () => {
  it("relie les champs du serveur aux champs de la fiche", () => {
    expect(champDeLaFiche("nom")).toBe("titre");
    expect(champDeLaFiche("membres[1]")).toBe("membres");
    expect(champDeLaFiche("echeance.jours")).toBe("jours");
    expect(champDeLaFiche("contenu.groupe")).toBe("groupe");
    expect(champDeLaFiche("inconnu")).toBeNull();
  });
});
