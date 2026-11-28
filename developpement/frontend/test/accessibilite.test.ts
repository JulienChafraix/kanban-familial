// CA30 : clavier, aria-label des boutons d'icône, régions aria-live, texte doublant la couleur.
import { afterEach, describe, expect, it } from "vitest";
import { vueGlobale } from "../src/etat/vues.ts";
import { instantane, PARENT_A, ticket } from "./outils/donnees.ts";
import { carte, monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

describe("accessibilité", () => {
  it("les cartes sont atteignables au clavier et s'ouvrent par Entrée", async () => {
    const t = ticket({ id: "a", titre: "Clavier" });
    const { panneau, racine } = await monterPanneau({ instantane: instantane({ tickets: [t] }) });
    panneau["_vue"] = vueGlobale();
    await stabiliser(panneau);
    const c = carte(racine, "a") as HTMLElement;
    expect(c.getAttribute("tabindex")).toBe("0");
    c.focus();
    c.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await stabiliser(panneau);
    expect(texte(racine.querySelector("kf-apercu h2"))).toBe("Clavier");
    // « Déplacer vers… » remplace le glisser-déposer.
    expect(racine.querySelector("kf-apercu .deplacer-vers")).not.toBeNull();
  });

  it("les boutons sans texte ont un aria-label", async () => {
    const t = ticket({ assignes: [PARENT_A], statut: "a_faire" });
    const { panneau, racine, connexion } = await monterPanneau({ narrow: true, instantane: instantane({ tickets: [t] }) });
    // Un message avec son bouton Fermer.
    panneau.notifier({ titre: "Erreur", texte: "x" });
    await stabiliser(panneau);
    const sansTexte = tous<HTMLButtonElement>(racine, "button").filter((b) => !texte(b));
    expect(sansTexte.length).toBeGreaterThan(0);
    for (const b of sansTexte) expect(b.getAttribute("aria-label"), b.className).toBeTruthy();
    // Boutons rapides : libellé long.
    expect(connexion).toBeTruthy();
  });

  it("messages et indicateur passent par aria-live", async () => {
    const { racine } = await monterPanneau({ instantane: instantane() });
    expect(racine.querySelector(".notifications")?.getAttribute("aria-live")).toBe("assertive");
    expect(racine.querySelector(".puce-etat")?.getAttribute("aria-live")).toBe("polite");
    expect(racine.querySelector(".puce-etat")?.getAttribute("role")).toBe("status");
  });

  it("« En retard » et « Prioritaire » sont écrits, pas seulement colorés", async () => {
    const t = ticket({ id: "a", priorite: "haute", echeance: { date: "2020-01-01", heure: null } });
    const { panneau, racine } = await monterPanneau({ instantane: instantane({ tickets: [t] }) });
    panneau["_vue"] = vueGlobale();
    await stabiliser(panneau);
    const c = carte(racine, "a") as HTMLElement;
    expect(texte(c)).toContain("En retard");
    expect(texte(c)).toContain("Prioritaire");
  });
});
