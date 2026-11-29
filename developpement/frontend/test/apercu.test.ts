// CA11 : aperçu en lecture.
import { afterEach, describe, expect, it } from "vitest";
import type { Moi } from "../src/api/types.ts";
import { vueGlobale } from "../src/etat/vues.ts";
import { ENFANT_1, ENFANT_2, instantane, MOI_ENFANT, MOI_LECTEUR, MOI_PARENT, PARENT_A, ticket } from "./outils/donnees.ts";
import { bouton, carte, monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

const complet = ticket({
  id: "c",
  titre: "Réparer le lavabo",
  description: "Ligne 1\n**pas de markdown** <b>ni de HTML</b>",
  projet: "maison",
  statut: "en_attente",
  assignes: [PARENT_A, ENFANT_1],
  priorite: "haute",
  echeance: { date: "2020-01-15", heure: "18:00" },
  etiquettes: ["plomberie", "urgent"],
  attente: { motif: "Plombier le 4 déc.", relance_le: "2026-12-04" },
  cree_par: PARENT_A,
});

/**
 * Ouvre l'aperçu. Depuis P1-d, un parent ouvre la fiche en édition par un
 * clic : son aperçu (toujours disponible) est ouvert directement.
 */
async function ouvrir(moi: Moi = MOI_PARENT) {
  const monte = await monterPanneau({ instantane: instantane({ moi, tickets: [complet] }) });
  monte.panneau["_vue"] = vueGlobale();
  await stabiliser(monte.panneau);
  if (moi.profil === "parent") {
    monte.panneau["_apercu"] = "c";
  } else {
    const c = carte(monte.racine, "c") as HTMLElement;
    c.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  }
  await stabiliser(monte.panneau);
  return monte;
}

describe("aperçu", () => {
  it("Entrée ouvre l'aperçu avec tous les champs (lecteur)", async () => {
    const { racine } = await ouvrir(MOI_LECTEUR);
    const a = racine.querySelector("kf-apercu") as HTMLElement;
    expect(texte(a.querySelector("h2"))).toBe("Réparer le lavabo");
    const champs = texte(a.querySelector(".champs-apercu"));
    for (const attendu of [
      "Projet Maison",
      "Statut En attente",
      "Parent A",
      "Enfant 1",
      "Priorité Haute Prioritaire",
      "En retard",
      "à 18:00",
      "En attente Plombier le 4 déc.",
      "Relance 4 déc.",
      "plomberie",
      "urgent",
    ]) {
      expect(champs).toContain(attendu);
    }
    // P1-d : description rendue en markdown ; le HTML reste du texte.
    const description = a.querySelector(".description") as HTMLElement;
    expect(texte(description.querySelector("strong"))).toBe("pas de markdown");
    expect(texte(description)).toContain("<b>ni de HTML</b>");
    expect(description.querySelector("b")).toBeNull();
    expect(texte(a.querySelector(".nature-apercu"))).toBe("Obligatoire · choisie par un parent");
    expect(texte(a.querySelector(".historique"))).toContain("Créé par Parent A");
    // Aucun champ modifiable, aucun bouton « Modifier ».
    expect(a.querySelectorAll("input, textarea, select")).toHaveLength(0);
    expect(bouton(a, "Modifier")).toBeUndefined();
  });

  it("parent : « Déplacer vers… » propose les autres statuts et envoie la commande", async () => {
    const { panneau, racine, connexion } = await ouvrir();
    const a = racine.querySelector("kf-apercu") as HTMLElement;
    const statuts = tous(a, ".deplacer-vers button").map(texte);
    expect(statuts).toEqual(["Idées", "À faire", "En cours", "Fait"]);
    bouton(a, "Fait")?.click();
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([
      { type: "kanban_familial/ticket/deplacer", ticket_id: "c", version: 1, statut: "fait" },
    ]);
  });

  it("enfant : seules les actions permises figurent", async () => {
    const { racine } = await ouvrir(MOI_ENFANT);
    const a = racine.querySelector("kf-apercu") as HTMLElement;
    expect(tous(a, ".deplacer-vers button").map(texte)).toEqual(["À faire", "En cours", "Fait"]);
    expect(bouton(a, "Valider")).toBeUndefined();
    expect(bouton(a, "Écarter")).toBeUndefined();
  });

  it("lecteur : aucune action", async () => {
    const { racine } = await ouvrir(MOI_LECTEUR);
    const a = racine.querySelector("kf-apercu") as HTMLElement;
    expect(a.querySelector(".deplacer-vers")).toBeNull();
    expect(tous(a, "button").map(texte)).toEqual(["Fermer"]);
  });

  it("suit les changements en direct, puis se ferme si le ticket est archivé", async () => {
    const { panneau, racine, connexion } = await ouvrir();
    connexion.emettreChangements([
      { collection: "ticket", action: "modifie", id: "c", objet: { ...complet, titre: "Lavabo réparé", assignes: [ENFANT_2], version: 2 } },
    ]);
    await stabiliser(panneau);
    const a = racine.querySelector("kf-apercu") as HTMLElement;
    expect(texte(a.querySelector("h2"))).toBe("Lavabo réparé");
    expect(texte(a.querySelector(".assignes"))).toContain("Enfant 2");
    connexion.emettreChangements([
      { collection: "ticket", action: "archive", id: "c", objet: { ...complet, version: 3, archive_le: "2026-11-28T10:00:00+00:00" } },
    ]);
    await stabiliser(panneau);
    expect(racine.querySelector("kf-apercu")).toBeNull();
    expect(texte(racine.querySelector(".notification"))).toContain("Ce ticket n'est plus sur le tableau.");
  });

  it("Fermer et Échap ferment l'aperçu ; un clic ouvre une carte non déplaçable", async () => {
    const { panneau, racine } = await ouvrir(MOI_LECTEUR);
    bouton(racine.querySelector("kf-apercu") as Element, "Fermer")?.click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-apercu")).toBeNull();
    (carte(racine, "c") as HTMLElement).click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-apercu")).not.toBeNull();
    racine.querySelector("kf-apercu dialog")?.dispatchEvent(new Event("cancel", { cancelable: true }));
    await stabiliser(panneau);
    expect(racine.querySelector("kf-apercu")).toBeNull();
  });
});
