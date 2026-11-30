// CA18, CA21 : fiche en création par un parent.
import { afterEach, describe, expect, it, vi } from "vitest";
import { vueProjet } from "../src/etat/vues.ts";
import { instantane, ticket } from "./outils/donnees.ts";
import { choisirOption, enregistrer, fiche, radio, saisir, tableauGlobal } from "./outils/fiche.ts";
import { bouton, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(() => {
  nettoyer();
  vi.unstubAllGlobals();
});

describe("fiche : création", () => {
  it("« + » de chaque colonne et « Nouveau ticket » : statut et projet préremplis", async () => {
    const { panneau, racine } = await tableauGlobal(instantane());
    const plus = tous<HTMLButtonElement>(racine, "kf-colonne [data-creer]");
    expect(plus.map((b) => b.dataset.creer)).toEqual(["idee", "a_faire", "en_cours", "en_attente", "fait"]);
    plus[2].click();
    await stabiliser(panneau);
    let f = fiche(racine);
    expect(texte(f.querySelector("h2"))).toContain("Nouveau ticket");
    expect(radio(f, "kf-fiche-lbl-colonne", "en_cours").getAttribute("aria-checked")).toBe("true");
    expect((f.querySelector("#kf-fiche-projet") as HTMLSelectElement).value).toBe("quotidien");
    bouton(f, "Annuler")?.click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-fiche")).toBeNull();
    // En-tête : « Nouveau ticket » en À faire ; vue par projet : son projet.
    panneau["_vue"] = vueProjet("vacances");
    await stabiliser(panneau);
    (racine.querySelector("kf-entete button.creer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    f = fiche(racine);
    expect(radio(f, "kf-fiche-lbl-colonne", "a_faire").getAttribute("aria-checked")).toBe("true");
    expect((f.querySelector("#kf-fiche-projet") as HTMLSelectElement).value).toBe("vacances");
  });

  it("tous les champs ; « Enregistrer » envoie ticket/creer avec les champs renseignés seulement", async () => {
    const { panneau, racine, connexion } = await tableauGlobal(
      instantane({ tickets: [ticket({ etiquettes: ["jardin"] })] }),
    );
    panneau._ouvrirCreation("a_faire");
    await stabiliser(panneau);
    const f = fiche(racine);
    // P3-a : « Répéter » propose quatre choix, « Une fois » choisi.
    const choisi = f.querySelector('[aria-labelledby="kf-fiche-lbl-repeter"] [aria-checked="true"]');
    expect(choisi?.getAttribute("data-valeur")).toBe("une_fois");
    expect(f.querySelector(".section-repeter")).toBeNull();
    // Suggestions des étiquettes déjà utilisées.
    expect([...f.querySelectorAll("datalist option")].map((o) => o.getAttribute("value"))).toEqual(["jardin"]);

    saisir(f.querySelector("input[name=titre]"), "  Tondre la pelouse ");
    radio(f, "kf-fiche-lbl-colonne", "en_attente").click();
    await stabiliser(panneau);
    saisir(f.querySelector("#kf-fiche-motif"), "Tondeuse en panne");
    saisir(f.querySelector("#kf-fiche-relance"), "2026-12-10");
    (f.querySelector('[data-membre="enfant_1"]') as HTMLButtonElement).click();
    (f.querySelector('[data-groupe="enfants"]') as HTMLButtonElement).click();
    choisirOption(f.querySelector("#kf-fiche-projet"), "maison");
    saisir(f.querySelector("#kf-fiche-echeance"), "2026-12-12");
    await stabiliser(panneau);
    saisir(f.querySelector("input[type=time]"), "10:30");
    radio(f, "kf-fiche-lbl-priorite", "haute").click();
    radio(f, "kf-fiche-lbl-nature", "obligatoire").click();
    (f.querySelector('.picto-choix[aria-label="Jouets"]') as HTMLButtonElement).click();
    saisir(f.querySelector("#kf-fiche-description"), "**Vite**");
    saisir(f.querySelector("#kf-fiche-etiquette"), "jardin, dehors,");
    await stabiliser(panneau);
    expect(tous(f, ".puce-etiquette").map((e) => texte(e).replace(/\s*×$/, ""))).toEqual(["jardin", "dehors"]);
    expect(texte(f.querySelector(".picto-grand"))).toBe("🧸");
    // Onglet Aperçu : la description rendue.
    bouton(f, "Aperçu")?.click();
    await stabiliser(panneau);
    expect(texte(f.querySelector(".apercu-markdown strong"))).toBe("Vite");

    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([
      {
        type: "kanban_familial/ticket/creer",
        titre: "Tondre la pelouse",
        projet: "maison",
        statut: "en_attente",
        description: "**Vite**",
        assignes: ["enfant_1"],
        groupe: "enfants",
        priorite: "haute",
        echeance: { date: "2026-12-12", heure: "10:30" },
        etiquettes: ["jardin", "dehors"],
        attente: { motif: "Tondeuse en panne", relance_le: "2026-12-10" },
        picto: "🧸",
        nature: "obligatoire",
      },
    ]);
    // Boutons désactivés pendant l'envoi ; fermeture au succès.
    expect((f.querySelector("button.enregistrer") as HTMLButtonElement).disabled).toBe(true);
    connexion.resoudre({ ticket: ticket({ id: "nouveau", titre: "Tondre la pelouse" }) });
    await stabiliser(panneau);
    expect(racine.querySelector("kf-fiche")).toBeNull();
  });

  it("nature non touchée : non envoyée, mais la fiche montre celle du projet", async () => {
    const { panneau, racine, connexion } = await tableauGlobal(instantane());
    panneau._ouvrirCreation("a_faire");
    await stabiliser(panneau);
    const f = fiche(racine);
    expect(radio(f, "kf-fiche-lbl-nature", "coup_de_main").getAttribute("aria-checked")).toBe("true");
    expect(texte(f.querySelector(".aide-nature"))).toBe(
      "Prérempli avec celle du projet (Quotidien : coup de main). Réservé aux parents.",
    );
    choisirOption(f.querySelector("#kf-fiche-projet"), "ecole");
    await stabiliser(panneau);
    expect(radio(f, "kf-fiche-lbl-nature", "obligatoire").getAttribute("aria-checked")).toBe("true");
    saisir(f.querySelector("input[name=titre]"), "Devoirs");
    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([
      { type: "kanban_familial/ticket/creer", titre: "Devoirs", projet: "ecole", statut: "a_faire" },
    ]);
  });

  it("picto : « Aucun », recherche maison, saisie mdi:nom", async () => {
    const { panneau, racine } = await tableauGlobal(instantane());
    panneau._ouvrirCreation("a_faire");
    await stabiliser(panneau);
    const f = fiche(racine);
    (f.querySelector('.picto-choix[aria-label="Chien"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(f.querySelector('.picto-choix[aria-label="Chien"]')?.getAttribute("aria-checked")).toBe("true");
    (f.querySelector(".grille-pictos .aucun") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(f.querySelector(".picto-grand")).toBeNull();
    expect(f.querySelector(".grille-pictos .aucun")?.getAttribute("aria-checked")).toBe("true");
    // Recherche maison (pas de ha-icon-picker dans jsdom).
    (f.querySelector(".grille-pictos .chercher") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(f.querySelector("ha-icon-picker")).toBeNull();
    saisir(f.querySelector("kf-recherche-icone input"), "balai");
    await stabiliser(panneau);
    (f.querySelector('[data-icone="mdi:broom"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(panneau["_fiche"]).not.toBeNull();
    expect(texte(f.querySelector(".picto-grand"))).toBe("broom");
    // Saisie libre d'un nom mdi valide.
    (f.querySelector(".grille-pictos .chercher") as HTMLButtonElement).click();
    await stabiliser(panneau);
    saisir(f.querySelector("kf-recherche-icone input"), "mdi:robot-vacuum");
    await stabiliser(panneau);
    (f.querySelector(".icone-choix.manuel") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(texte(f.querySelector(".picto-grand"))).toBe("robot-vacuum");
  });

  it("ha-icon-picker défini : proposé en tête, écouteur posé sur l'élément", async () => {
    class FauxPicker extends HTMLElement {
      value = "";
    }
    if (!customElements.get("ha-icon-picker")) customElements.define("ha-icon-picker", FauxPicker);
    const { panneau, racine } = await tableauGlobal(instantane());
    panneau._ouvrirCreation("a_faire");
    await stabiliser(panneau);
    const f = fiche(racine);
    (f.querySelector(".grille-pictos .chercher") as HTMLButtonElement).click();
    await stabiliser(panneau);
    const picker = f.querySelector("ha-icon-picker") as HTMLElement;
    expect(picker).not.toBeNull();
    // L'événement de HA ne remonte pas (ni bubbles ni composed).
    picker.dispatchEvent(new CustomEvent("value-changed", { detail: { value: "mdi:cat" } }));
    await stabiliser(panneau);
    expect(texte(f.querySelector(".picto-grand"))).toBe("cat");
  });

  it("motif obligatoire et heure sans date : rien n'est envoyé, erreurs sous les champs", async () => {
    const { panneau, racine, connexion } = await tableauGlobal(instantane());
    panneau._ouvrirCreation("en_attente");
    await stabiliser(panneau);
    const f = fiche(racine);
    saisir(f.querySelector("input[type=time]"), "10:00");
    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([]);
    expect(texte(f.querySelector("#kf-fiche-erreur-titre"))).toBe("Le titre est obligatoire.");
    expect(texte(f.querySelector("#kf-fiche-erreur-motif"))).toBe("Le motif est obligatoire en attente.");
    expect(texte(f.querySelector("#kf-fiche-erreur-heure"))).toBe("Une heure demande une date.");
    const titre = f.querySelector("input[name=titre]") as HTMLInputElement;
    expect(titre.getAttribute("aria-invalid")).toBe("true");
    expect(titre.getAttribute("aria-describedby")).toBe("kf-fiche-erreur-titre");
    expect(racine.activeElement).toBe(titre);
  });

  it("projet archivé : absent de la liste en création", async () => {
    const projets = instantane().projets.map((p) => (p.id === "vacances" ? { ...p, archive: true } : p));
    const { panneau, racine } = await tableauGlobal(instantane({ projets }));
    panneau._ouvrirCreation("a_faire");
    await stabiliser(panneau);
    const options = [...fiche(racine).querySelectorAll("#kf-fiche-projet option")].map((o) => o.getAttribute("value"));
    expect(options).toEqual(["quotidien", "maison", "ecole"]);
  });
});
