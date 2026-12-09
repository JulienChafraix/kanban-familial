// P3-e, CA20 à CA22 : bouton « Modèles », feuille, un toucher, « Annuler », « Choisir… ».
import { afterEach, describe, expect, it } from "vitest";
import type { Instantane, Ticket } from "../src/api/types.ts";
import {
  ENFANT_1,
  ENFANT_2,
  instantane,
  membres,
  MOI_ADMIN,
  MOI_ECRAN,
  MOI_ENFANT,
  MOI_LECTEUR,
  modele,
  PARENT_A,
  projets,
  quatreModeles,
  ticket,
} from "./outils/donnees.ts";
import { carte, monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

async function monter(options: { narrow?: boolean; instantane?: Instantane } = {}) {
  const monte = await monterPanneau({
    narrow: options.narrow,
    instantane: options.instantane ?? instantane({ modeles: quatreModeles() }),
  });
  const r = monte.racine;
  const boutonModeles = () => r.querySelector<HTMLButtonElement>("[data-modeles]");
  const feuille = () => r.querySelector<HTMLElement>("kf-menu-modeles section[role=dialog]");
  const ouvrir = async () => {
    boutonModeles()?.click();
    await stabiliser(monte.panneau);
  };
  const ligne = (id: string) => r.querySelector<HTMLElement>(`kf-menu-modeles [data-modele="${id}"]`) as HTMLElement;
  const appliquer = () =>
    monte.connexion.commandes().filter((c) => c.type === "kanban_familial/modele/appliquer");
  return { ...monte, boutonModeles, feuille, ouvrir, ligne, appliquer };
}

const cree = (id: string, membre: string): Ticket =>
  ticket({ id, titre: "Ranger son linge", assignes: [membre], modele_id: "linge", version: 1, ordre: 100 });

describe("le bouton « Modèles »", () => {
  it("parent, tablette et ordinateur : dans l'en-tête, avant « Nouveau ticket »", async () => {
    const { racine, boutonModeles } = await monter();
    const bouton = boutonModeles();
    expect(bouton).not.toBeNull();
    expect(texte(bouton)).toBe("Modèles");
    expect(bouton?.getAttribute("aria-expanded")).toBe("false");
    const boutons = tous(racine, "kf-entete button");
    expect(boutons.indexOf(bouton as HTMLElement)).toBeLessThan(
      boutons.findIndex((b) => b.classList.contains("creer")),
    );
  });

  it("admin non lié : visible aussi", async () => {
    const { boutonModeles } = await monter({ instantane: instantane({ moi: MOI_ADMIN, modeles: quatreModeles() }) });
    expect(boutonModeles()).not.toBeNull();
  });

  it("téléphone d'un parent : la paire du bas remplace le « + » flottant", async () => {
    const { racine, boutonModeles } = await monter({ narrow: true });
    const bas = racine.querySelector(".boutons-bas");
    expect(bas).not.toBeNull();
    expect(tous(bas as Element, "button").map((b) => texte(b))).toEqual(["Modèles", "Nouveau ticket"]);
    expect(boutonModeles()?.closest(".boutons-bas")).toBe(bas);
    expect(racine.querySelector(".bouton-flottant")).toBeNull();
  });

  it.each([
    ["enfant", MOI_ENFANT],
    ["tablette", MOI_ECRAN],
    ["lecteur", MOI_LECTEUR],
  ])("absent pour un %s (téléphone et grand écran)", async (_nom, moi) => {
    for (const narrow of [false, true]) {
      const { boutonModeles, racine } = await monter({ narrow, instantane: instantane({ moi, modeles: [] }) });
      expect(boutonModeles()).toBeNull();
      expect(racine.querySelector(".boutons-bas")).toBeNull();
      nettoyer();
    }
  });

  it("absent sans modèles dans l'instantané (serveur ancien) et dans les Paramètres", async () => {
    const ancien = await monter({ instantane: instantane() });
    expect(ancien.boutonModeles()).toBeNull();
    nettoyer();
    const { panneau, boutonModeles } = await monter();
    panneau["_ouvrirParametres"]();
    await stabiliser(panneau);
    expect(boutonModeles()).toBeNull();
  });
});

describe("la feuille", () => {
  it("titre, « Gérer », consigne, lignes ordonnées avec vignette, nom, résumé et « Choisir… »", async () => {
    const { feuille, ouvrir, boutonModeles, racine } = await monter({ narrow: true });
    await ouvrir();
    const f = feuille() as HTMLElement;
    expect(f.getAttribute("aria-modal")).toBe("true");
    expect(f.classList.contains("feuille-bas")).toBe(true);
    expect(texte(racine.getElementById("titre-feuille-modeles"))).toBe("Ajouter depuis un modèle");
    expect(f.getAttribute("aria-labelledby")).toBe("titre-feuille-modeles");
    expect(racine.activeElement?.id).toBe("titre-feuille-modeles");
    expect(boutonModeles()?.getAttribute("aria-expanded")).toBe("true");
    expect(texte(f.querySelector(".gerer-modeles"))).toBe("Gérer");
    expect(texte(f.querySelector(".consigne-modeles"))).toBe(
      "Un toucher crée tout de suite. « Choisir… » pour changer qui ou quand.",
    );
    const lignes = tous(f, ".ligne-modele");
    expect(lignes.map((l) => l.dataset.modele)).toEqual(["linge", "table", "cartable", "courses"]);
    expect(texte(lignes[0].querySelector(".nom-modele"))).toBe("Ranger son linge");
    expect(texte(lignes[0].querySelector(".resume-modele"))).toBe(
      "Un pour chacun : Enfant 1, Enfant 2 · aujourd'hui 19:00 · Maison",
    );
    expect(texte(lignes[0].querySelector(".vignette-modele"))).toBe("🧺");
    expect(lignes[0].querySelector(".choisir-modele")?.getAttribute("aria-label")).toBe(
      "Choisir qui et quand pour Ranger son linge",
    );
  });

  it("grand écran : un dialogue ancré, sans poignée", async () => {
    const { feuille, ouvrir, racine } = await monter();
    await ouvrir();
    expect(feuille()?.classList.contains("dialogue-modeles")).toBe(true);
    expect(racine.querySelector(".poignee-feuille")).toBeNull();
  });

  it("le voile et Échap ferment ; le focus revient au bouton", async () => {
    const { panneau, racine, feuille, ouvrir, boutonModeles } = await monter({ narrow: true });
    await ouvrir();
    (racine.querySelector(".voile-modeles") as HTMLElement).click();
    await stabiliser(panneau);
    expect(feuille()).toBeNull();
    expect(racine.activeElement).toBe(boutonModeles());
    await ouvrir();
    feuille()?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await stabiliser(panneau);
    expect(feuille()).toBeNull();
    // Le bouton bascule : un second appui ferme.
    await ouvrir();
    await ouvrir();
    expect(feuille()).toBeNull();
  });

  it("aucun modèle : état vide et lien vers les Paramètres", async () => {
    const { panneau, racine, feuille, ouvrir } = await monter({ instantane: instantane({ modeles: [] }) });
    await ouvrir();
    expect(texte(feuille()?.querySelector(".feuille-vide p"))).toBe("Aucun modèle pour l'instant.");
    (feuille()?.querySelector(".feuille-vide button") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-param-modeles")).not.toBeNull();
    expect(feuille()).toBeNull();
  });

  it("« Gérer » ouvre Paramètres › Modèles de tâches", async () => {
    const { panneau, racine, feuille, ouvrir } = await monter();
    await ouvrir();
    (feuille()?.querySelector(".gerer-modeles") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(texte(racine.querySelector("kf-param-modeles h1"))).toBe("Modèles de tâches");
  });

  it("modèle inutilisable : grisé, avec sa raison", async () => {
    const liste = projets().map((p) => (p.id === "ecole" ? { ...p, archive: true } : p));
    const { ouvrir, ligne } = await monter({ instantane: instantane({ modeles: quatreModeles(), projets: liste }) });
    await ouvrir();
    const cartable = ligne("cartable");
    expect(cartable.classList.contains("grisee")).toBe(true);
    expect(texte(cartable.querySelector(".resume-modele"))).toBe("Projet École archivé");
    expect((cartable.querySelector(".appliquer-modele") as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("un toucher et « Annuler »", () => {
  it("un seul modele/appliquer, feuille fermée, message, cartes mises en valeur, « Annuler »", async () => {
    const { panneau, connexion, racine, feuille, ouvrir, ligne, appliquer } = await monter();
    await ouvrir();
    const bouton = ligne("linge").querySelector(".appliquer-modele") as HTMLButtonElement;
    bouton.click();
    bouton.click();
    await stabiliser(panneau);
    expect(feuille()).toBeNull();
    expect(appliquer()).toHaveLength(1);
    expect(appliquer()[0]).toMatchObject({ modele_id: "linge" });
    expect(appliquer()[0]).not.toHaveProperty("membres");
    // Un second toucher pendant l'appel ne part pas (CL1).
    await ouvrir();
    (ligne("linge").querySelector(".appliquer-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(appliquer()).toHaveLength(1);
    // « Mes tâches » de Parent A : les cartes de Parent A sont affichées.
    const tickets = [cree("n1", PARENT_A), cree("n2", ENFANT_2)];
    connexion.resoudre({
      tickets,
      ticket_ids: ["n1", "n2"],
      membres_sautes: [],
      tickets_existants: [],
      message: "message du serveur, que le panneau recompose (P3-f)",
    });
    await stabiliser(panneau);
    const region = racine.querySelector(".notifications-info") as HTMLElement;
    expect(region.getAttribute("role")).toBe("status");
    // P3-f (analyse 3.7) : le panneau recompose le message à partir des tickets créés.
    expect(texte(region.querySelector(".notification.info .texte"))).toBe(
      "« Ranger son linge » créé pour Parent A et Enfant 2.",
    );
    expect(carte(racine, "n1")?.classList.contains("depuis-modele")).toBe(true);
    expect(texte(carte(racine, "n1")?.querySelector(".pastille-modele"))).toBe("depuis un modèle");
    const annuler = region.querySelector(".action-notification") as HTMLButtonElement;
    expect(texte(annuler)).toBe("Annuler");
    annuler.click();
    await stabiliser(panneau);
    const commande = connexion.commandes().at(-1);
    expect(commande).toMatchObject({
      type: "kanban_familial/modele/annuler",
      tickets: [
        { ticket_id: "n1", version: 1 },
        { ticket_id: "n2", version: 1 },
      ],
    });
    connexion.resoudre({ archives: ["n1", "n2"], gardes: [], message: "Annulé." });
    await stabiliser(panneau);
    expect(texte(racine.querySelector(".notification.info .texte"))).toBe("Annulé.");
    expect(racine.querySelector(".notification.info .action-notification")).toBeNull();
    expect(carte(racine, "n1")?.classList.contains("depuis-modele")).toBe(false);
  });

  it("tous sautés : « Rien de créé… », sans « Annuler »", async () => {
    const { panneau, connexion, racine, ouvrir, ligne } = await monter();
    await ouvrir();
    (ligne("linge").querySelector(".appliquer-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.resoudre({
      tickets: [],
      ticket_ids: [],
      membres_sautes: [ENFANT_1, ENFANT_2],
      tickets_existants: ["x"],
      message: "Rien de créé : Enfant 1 et Enfant 2 ont déjà le leur.",
    });
    await stabiliser(panneau);
    expect(texte(racine.querySelector(".notification.info"))).toContain("Rien de créé");
    expect(racine.querySelector(".action-notification")).toBeNull();
  });

  it("la prochaine application remplace la mise en valeur ; ouvrir la feuille ferme le message", async () => {
    const { panneau, connexion, racine, ouvrir, ligne } = await monter();
    await ouvrir();
    (ligne("linge").querySelector(".appliquer-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.resoudre({ tickets: [cree("n1", PARENT_A)], ticket_ids: ["n1"], membres_sautes: [], tickets_existants: [], message: "A" });
    await stabiliser(panneau);
    await ouvrir();
    expect(racine.querySelector(".notification.info")).toBeNull();
    (ligne("courses").querySelector(".appliquer-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.resoudre({ tickets: [cree("n3", PARENT_A)], ticket_ids: ["n3"], membres_sautes: [], tickets_existants: [], message: "B" });
    await stabiliser(panneau);
    expect(carte(racine, "n1")?.classList.contains("depuis-modele")).toBe(false);
    expect(carte(racine, "n3")?.classList.contains("depuis-modele")).toBe(true);
  });

  it("une erreur s'affiche comme les autres ; « Annuler » en échec aussi", async () => {
    const { panneau, connexion, racine, ouvrir, ligne } = await monter();
    await ouvrir();
    (ligne("linge").querySelector(".appliquer-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.rejeter({ code: "conflict", message: "Le projet Maison est archivé : modifiez le modèle." });
    await stabiliser(panneau);
    expect(texte(racine.querySelector(".notifications[role=alert]"))).toContain("Le projet Maison est archivé");
    await ouvrir();
    (ligne("linge").querySelector(".appliquer-modele") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.resoudre({ tickets: [cree("n1", ENFANT_1)], ticket_ids: ["n1"], membres_sautes: [], tickets_existants: [], message: "A" });
    await stabiliser(panneau);
    (racine.querySelector(".action-notification") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.rejeter({ code: "unauthorized", message: "Seul un parent peut gérer ou déclencher un modèle de tâche." });
    await stabiliser(panneau);
    expect(texte(racine.querySelector(".notifications[role=alert]"))).toContain("Seul un parent");
  });

  it("le bouton disparaît (rôle changé) : la feuille se ferme", async () => {
    const { panneau, connexion, feuille, ouvrir } = await monter();
    await ouvrir();
    connexion.emettreInstantane(instantane({ moi: MOI_ENFANT, modeles: [] }));
    await stabiliser(panneau);
    expect(feuille()).toBeNull();
  });
});

describe("« Choisir… »", () => {
  async function choisir(id = "linge", options: { instantane?: Instantane } = {}) {
    const monte = await monter({ narrow: true, ...options });
    await monte.ouvrir();
    (monte.ligne(id).querySelector(".choisir-modele") as HTMLButtonElement).click();
    await stabiliser(monte.panneau);
    const encadre = monte.racine.querySelector(".encadre-choisir") as HTMLElement;
    return { ...monte, encadre };
  }

  it("dans la même feuille : titre, puces cochées, échéance du modèle, libellé", async () => {
    const { encadre, feuille, racine } = await choisir();
    expect(feuille()?.contains(encadre)).toBe(true);
    expect(feuille()?.querySelector(".liste-modeles")).toBeNull();
    expect(texte(encadre.querySelector(".titre-choisir"))).toBe("🧺 Ranger son linge");
    expect(racine.activeElement).toBe(encadre.querySelector(".titre-choisir"));
    expect(texte(encadre.querySelector(".intitule-choisir"))).toBe("Pour chacun de");
    const puces = tous(encadre, ".puce-membre");
    expect(puces.map((p) => [p.dataset.membre, p.getAttribute("aria-pressed")])).toEqual([
      [ENFANT_1, "true"],
      [ENFANT_2, "true"],
    ]);
    const segments = tous(encadre, "[role=radio]");
    expect(segments.map((s) => texte(s))).toEqual(["Aujourd'hui", "Demain", "Aucune"]);
    expect(segments[0].getAttribute("aria-checked")).toBe("true");
    expect(encadre.querySelector("[role=radiogroup]")?.getAttribute("aria-labelledby")).toBe("echeance-choisir");
    expect(texte(encadre.querySelector(".creer-choisi"))).toBe("Créer pour Enfant 1 et Enfant 2");
  });

  it("sans personne : « Choisissez au moins une personne », inactif", async () => {
    const { panneau, encadre, appliquer } = await choisir();
    for (const p of tous<HTMLButtonElement>(encadre, ".puce-membre")) p.click();
    await stabiliser(panneau);
    const bouton = encadre.querySelector(".creer-choisi") as HTMLButtonElement;
    expect(texte(bouton)).toBe("Choisissez au moins une personne");
    expect(bouton.getAttribute("aria-disabled")).toBe("true");
    bouton.click();
    await stabiliser(panneau);
    expect(appliquer()).toHaveLength(0);
  });

  it("envoie seulement ce qui change", async () => {
    const { panneau, encadre, appliquer, feuille } = await choisir();
    (encadre.querySelector(`[data-membre="${ENFANT_2}"]`) as HTMLButtonElement).click();
    (encadre.querySelector('[data-echeance="demain"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(texte(encadre.querySelector(".creer-choisi"))).toBe("Créer pour Enfant 1");
    (encadre.querySelector(".creer-choisi") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(appliquer()).toEqual([
      expect.objectContaining({
        modele_id: "linge",
        membres: [ENFANT_1],
        echeance: { type: "demain", jours: null },
      }),
    ]);
    expect(feuille()).toBeNull();
  });

  it("puce recochée : l'ordre des membres ; rien changé : ni membres ni échéance", async () => {
    const { panneau, encadre, appliquer } = await choisir();
    const e1 = encadre.querySelector(`[data-membre="${ENFANT_1}"]`) as HTMLButtonElement;
    e1.click();
    await stabiliser(panneau);
    e1.click();
    await stabiliser(panneau);
    (encadre.querySelector(".creer-choisi") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(appliquer()[0]).not.toHaveProperty("membres");
    expect(appliquer()[0]).not.toHaveProperty("echeance");
  });

  it("« Retour » revient à la liste sans rien créer ; le focus revient à « Choisir… »", async () => {
    const { panneau, encadre, racine, appliquer, ligne } = await choisir();
    (encadre.querySelector(".retour-choisir") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(racine.querySelector(".encadre-choisir")).toBeNull();
    expect(racine.activeElement).toBe(ligne("linge").querySelector(".choisir-modele"));
    expect(appliquer()).toHaveLength(0);
  });

  it("groupe : pas de puces, « Créer pour le groupe Enfants »", async () => {
    const { encadre } = await choisir("table");
    expect(encadre.querySelector(".puce-membre")).toBeNull();
    expect(texte(encadre.querySelector(".pour-groupe"))).toBe("Pour le groupe Enfants");
    expect(texte(encadre.querySelector(".creer-choisi"))).toBe("Créer pour le groupe Enfants");
  });

  it("« ensemble » et « dans N jours » : intitulé et segment en plus", async () => {
    const liste = [modele({ pour: "ensemble", echeance: { type: "dans_n_jours", jours: 3 } })];
    const { encadre } = await choisir("linge", { instantane: instantane({ modeles: liste, membres: membres() }) });
    expect(texte(encadre.querySelector(".intitule-choisir"))).toBe("Ensemble");
    const segments = tous(encadre, "[role=radio]");
    expect(texte(segments[3])).toBe("Dans 3 j");
    expect(segments[3].getAttribute("aria-checked")).toBe("true");
  });
});
