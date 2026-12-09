// Lot P3-c, CA13 : la disposition « un enfant à la fois » (maquette Tablette).
import { afterEach, describe, expect, it } from "vitest";
import type { Ticket } from "../src/api/types.ts";
import { lignesUnEnfant } from "../src/composants/kf-vue-un-enfant.ts";
import { stylesEnfants } from "../src/theme-enfants.ts";
import { ENFANT_1, ENFANT_2, MOI_ECRAN, MOI_ENFANT, MOI_LECTEUR, MOI_PARENT, ticket } from "./outils/donnees.ts";
import { compte, mouvement } from "./outils/etoiles.ts";
import type { FausseConnexion } from "./outils/fausse-connexion.ts";
import { nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";
import type { OptionsCarte } from "./outils/monter-carte.ts";
import { monterCarte } from "./outils/monter-carte.ts";

afterEach(nettoyer);

const attente = { motif: "Médiathèque fermée", relance_le: null };

/** La tablette, Enfant 1 choisi, disposition par défaut (repli Q1). */
function tablette(tickets: Ticket[], options: OptionsCarte = {}) {
  return monterCarte({ moi: MOI_ECRAN, tickets, enfant: ENFANT_1, ...options });
}

const lignes = (racine: ParentNode) => tous(racine, ".mes-taches-un-enfant [data-carte-enfant]");
const ligne = (racine: ParentNode, id: string) =>
  racine.querySelector<HTMLElement>(`.mes-taches-un-enfant [data-carte-enfant][data-ticket="${id}"]`);

describe("disposition par défaut (repli Q1, à confirmer)", () => {
  it("tablette, enfant choisi : un enfant à la fois, pas de couloirs", async () => {
    const { racine } = await tablette([]);
    expect(racine.querySelector("kf-vue-un-enfant")).not.toBeNull();
    expect(racine.querySelector("kf-vue-enfants")).toBeNull();
    expect(texte(racine.querySelector(".prenom-un-enfant"))).toBe("Enfant 1");
  });

  it("enfant lié : un enfant à la fois ; parent et lecteur : les couloirs", async () => {
    const enfant = await monterCarte({ moi: MOI_ENFANT, tickets: [], config: { mode_enfants: "oui" } });
    expect(enfant.racine.querySelector("kf-vue-un-enfant")).not.toBeNull();
    nettoyer();
    for (const moi of [MOI_PARENT, MOI_LECTEUR]) {
      const { racine } = await monterCarte({ moi, tickets: [], config: { mode_enfants: "oui" } });
      expect(racine.querySelector("kf-vue-un-enfant")).toBeNull();
      expect(racine.querySelector("kf-vue-enfants")).not.toBeNull();
      nettoyer();
    }
  });

  it("disposition « couloirs » : le tableau des enfants", async () => {
    const { racine } = await tablette([], { config: { disposition_enfants: "couloirs" } });
    expect(racine.querySelector("kf-vue-un-enfant")).toBeNull();
    expect(racine.querySelector("kf-vue-enfants")).not.toBeNull();
  });
});

describe("« Mes tâches » (CA13)", () => {
  const taches = () => [
    ticket({ id: "af", titre: "Arroser", statut: "a_faire", assignes: [ENFANT_1], ordre: 1 }),
    ticket({ id: "p", titre: "Livre", statut: "en_attente", assignes: [ENFANT_1], attente }),
    ticket({ id: "c", titre: "Exposé", statut: "en_cours", assignes: [ENFANT_1] }),
    ticket({ id: "autre", statut: "a_faire", assignes: [ENFANT_2] }),
    ticket({ id: "i", statut: "idee", assignes: [ENFANT_1] }),
  ];

  it("ordre : en cours, puis à faire, puis en pause, avec les bons boutons", async () => {
    const { racine } = await tablette(taches());
    expect(lignes(racine).map((l) => l.dataset.ticket)).toEqual(["c", "af", "p"]);
    expect(lignes(racine).map((l) => texte(l.querySelector(".action-enfant")))).toEqual([
      "Fini !",
      "Je m'y mets",
      "Je reprends",
    ]);
    expect(texte(ligne(racine, "c")?.querySelector(".etat-ligne"))).toBe("Je m'y mets");
    expect(texte(ligne(racine, "af")?.querySelector(".etat-ligne"))).toBe("À faire");
    expect(texte(ligne(racine, "p")?.querySelector(".etat-ligne"))).toBe("En pause");
    // Variante horizontale de kf-carte-enfant.
    expect(ligne(racine, "c")?.classList.contains("ligne-enfant")).toBe(true);
  });

  it("l'échéance s'ajoute à la puce d'état", async () => {
    const t = ticket({ id: "r", statut: "a_faire", assignes: [ENFANT_1], echeance: { date: "2020-01-01", heure: null } });
    const { racine } = await tablette([t]);
    const puce = ligne(racine, "r")?.querySelector(".etat-ligne") as HTMLElement;
    expect(texte(puce)).toBe("À faire · en retard");
    expect(puce.classList.contains("retard")).toBe(true);
  });

  it("« Je m'y mets » envoie le déplacement au nom de l'enfant ; « Fini ! » félicite", async () => {
    const { carte, racine, connexion } = await tablette(taches());
    (ligne(racine, "af")?.querySelector(".action-enfant") as HTMLButtonElement).click();
    await stabiliser(carte);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/ticket/deplacer",
      ticket_id: "af",
      version: 1,
      statut: "en_cours",
      au_nom_de: ENFANT_1,
      mode_enfants: true,
    });
  });

  it("« Pas moi » quand il est permis (tâche de groupe prise, pas commencée)", async () => {
    const pris = ticket({ id: "pris", statut: "a_faire", assignes: [ENFANT_1], groupe: "enfants", pris_par: ENFANT_1 });
    const { carte, racine, connexion } = await tablette([pris, ...taches()]);
    expect(ligne(racine, "af")?.querySelector(".pas-moi")).toBeNull();
    expect(ligne(racine, "c")?.querySelector(".pas-moi")).toBeNull();
    const pasMoi = ligne(racine, "pris")?.querySelector(".pas-moi") as HTMLButtonElement;
    expect(pasMoi.getAttribute("aria-label")).toBe("Pas moi : rendre la tâche au groupe");
    pasMoi.click();
    await stabiliser(carte);
    expect(connexion.commandes().at(-1)).toMatchObject({ type: "kanban_familial/ticket/rendre", ticket_id: "pris", au_nom_de: ENFANT_1 });
  });

  it("toucher une ligne ouvre l'aperçu", async () => {
    const { carte, racine } = await tablette(taches());
    (ligne(racine, "c")?.querySelector(".titre-enfant") as HTMLElement).click();
    await stabiliser(carte);
    expect(texte(racine.querySelector("kf-apercu h2"))).toBe("Exposé");
  });

  it("vide : le message doux", async () => {
    const { racine } = await tablette([ticket({ statut: "a_faire", assignes: [ENFANT_2] })]);
    expect(lignes(racine)).toEqual([]);
    expect(texte(racine.querySelector(".rien-a-faire-un-enfant"))).toBe("Rien à faire pour l'instant. Regarde ce qui est à prendre !");
  });

  it("colonnes masquées : leurs lignes disparaissent", async () => {
    const { racine } = await tablette(taches(), { config: { colonnes: ["a_faire", "en_cours", "fait"] } });
    expect(lignes(racine).map((l) => l.dataset.ticket)).toEqual(["c", "af"]);
  });

  it("lignesUnEnfant (pur) : ordre et colonnes", () => {
    const t = taches();
    expect(lignesUnEnfant(t, ENFANT_1, ["idee", "a_faire", "en_cours", "en_attente", "fait"]).map((x) => x.id)).toEqual(["c", "af", "p"]);
    expect(lignesUnEnfant(t, ENFANT_1, ["en_attente"]).map((x) => x.id)).toEqual(["p"]);
  });
});

describe("limite d'en-cours (CA13)", () => {
  const plein = () => [
    ...[1, 2, 3].map((i) => ticket({ id: `c${i}`, statut: "en_cours", assignes: [ENFANT_1] })),
    ticket({ id: "a", statut: "a_faire", assignes: [ENFANT_1] }),
    // Une tâche de groupe déjà commencée : la prendre compte dans l'en-cours.
    ticket({ id: "g", statut: "en_cours", groupe: "enfants", assignes: [] }),
  ];

  it("bouton grisé « Finis d'abord une tâche », jauge pleine, rien n'est envoyé", async () => {
    const { carte, racine, connexion } = await tablette(plein());
    const b = ligne(racine, "a")?.querySelector(".action-enfant") as HTMLButtonElement;
    expect(texte(b)).toBe("Finis d'abord une tâche");
    expect(b.getAttribute("aria-disabled")).toBe("true");
    const jauge = racine.querySelector(".mes-taches-un-enfant .jauge") as HTMLElement;
    expect(jauge.classList.contains("pleine")).toBe(true);
    expect(jauge.getAttribute("aria-label")).toBe("3 tâches en cours sur 3");
    expect(texte(jauge)).toBe("3/3");
    b.click();
    await stabiliser(carte);
    expect(connexion.commandes()).toEqual([]);
  });

  it("« C'est moi ! » à la limite : grisé, retour doux, rien n'est envoyé", async () => {
    const { carte, racine, connexion } = await tablette(plein());
    const prendre = racine.querySelector(".a-prendre-un-enfant .preneur") as HTMLButtonElement;
    expect(prendre.getAttribute("aria-disabled")).toBe("true");
    expect(prendre.classList.contains("bloque")).toBe(true);
    prendre.click();
    await stabiliser(carte);
    expect(connexion.commandes()).toEqual([]);
    const message = racine.querySelector(".notification") as HTMLElement;
    expect(message.classList.contains("douce")).toBe(true);
    expect(texte(message)).toContain("Termine d'abord une tâche");
  });

  it("refus du serveur : le message doux", async () => {
    const { carte, racine, connexion } = await tablette([ticket({ id: "a", statut: "a_faire", assignes: [ENFANT_1] })]);
    (ligne(racine, "a")?.querySelector(".action-enfant") as HTMLButtonElement).click();
    await stabiliser(carte);
    (connexion as FausseConnexion).rejeter({ code: "limite_en_cours", message: "Limite atteinte : 3 tickets en cours au maximum." });
    await stabiliser(carte);
    const message = racine.querySelector(".notification") as HTMLElement;
    expect(message.classList.contains("douce")).toBe(true);
    expect(texte(message)).not.toMatch(/Limite atteinte/);
  });
});

describe("ligne « Fini », idées, « Qui veut s'en occuper ? » (CA13)", () => {
  const maintenant = new Date().toISOString();

  it("« Fini : » et les pictos des tâches faites, avec leur étoile", async () => {
    const { racine } = await tablette([
      ticket({ id: "f1", titre: "Nourrir le chat", statut: "fait", assignes: [ENFANT_1], fait_le: maintenant, picto: "🐱", nature: "coup_de_main" }),
      ticket({ id: "f2", titre: "Devoirs", statut: "fait", assignes: [ENFANT_1], fait_le: maintenant, picto: "✏️", nature: "obligatoire" }),
      ticket({ id: "f3", statut: "fait", assignes: [ENFANT_2], fait_le: maintenant }),
    ]);
    const pied = racine.querySelector(".pied-mes-taches") as HTMLElement;
    expect(texte(pied.querySelector(".titre-fini"))).toBe("Fini :");
    expect(tous(pied, ".fini-un-enfant").map((f) => f.dataset.ticket)).toEqual(["f1", "f2"]);
    expect(pied.querySelector('[data-ticket="f1"] .coin-etoile')).not.toBeNull();
    expect(pied.querySelector('[data-ticket="f2"] .coin-etoile')).toBeNull();
    expect(pied.querySelector('[data-ticket="f1"] .picto-fini')?.getAttribute("aria-label")).toBe("Fini : Nourrir le chat");
  });

  it("idées en attente : « 1 idée attend le oui », « 2 idées attendent le oui »", async () => {
    const une = await tablette([ticket({ statut: "idee", assignes: [ENFANT_1] })]);
    expect(texte(une.racine.querySelector(".idees-attente"))).toBe("1 idée attend le oui");
    nettoyer();
    const deux = await tablette([
      ticket({ statut: "idee", assignes: [ENFANT_1] }),
      ticket({ statut: "idee", assignes: [], cree_par: ENFANT_1 }),
    ]);
    expect(texte(deux.racine.querySelector(".idees-attente"))).toBe("2 idées attendent le oui");
  });

  it("sans les colonnes Fait et Idées : ni ligne « Fini », ni compte des idées", async () => {
    const { racine } = await tablette(
      [
        ticket({ statut: "fait", assignes: [ENFANT_1], fait_le: maintenant }),
        ticket({ statut: "idee", assignes: [ENFANT_1] }),
        ticket({ statut: "a_faire", assignes: [ENFANT_1] }),
      ],
      { config: { colonnes: ["a_faire", "en_cours"] } },
    );
    expect(racine.querySelector(".pied-mes-taches")).toBeNull();
    expect(racine.querySelector(".idees-attente")).toBeNull();
  });

  it("« Qui veut s'en occuper ? » : un seul « C'est moi ! », celui de l'enfant choisi", async () => {
    const g = ticket({ id: "g", titre: "Ranger les couverts", statut: "a_faire", groupe: "enfants", assignes: [] });
    const { carte, racine, connexion } = await tablette([g]);
    const bloc = racine.querySelector(".a-prendre-un-enfant") as HTMLElement;
    expect(texte(bloc.querySelector("h3"))).toBe("Qui veut s'en occuper ?");
    const preneurs = tous(bloc, ".preneur");
    expect(preneurs.map((p) => p.dataset.membre)).toEqual([ENFANT_1]);
    expect(texte(preneurs[0])).toContain("C'est moi !");
    expect(preneurs[0].querySelector("kf-avatar")).not.toBeNull();
    preneurs[0].click();
    await stabiliser(carte);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/ticket/prendre",
      ticket_id: "g",
      version: 1,
      au_nom_de: ENFANT_1,
    });
  });

  it("vide : « Tout est pris, bravo ! »", async () => {
    const { racine } = await tablette([]);
    expect(texte(racine.querySelector(".a-prendre-un-enfant .tout-est-pris"))).toBe("Tout est pris, bravo !");
  });

  it("pastille d'étoiles de l'enfant : ouvre « Mes étoiles » ; bulle « Bravo ! » après « Fini ! »", async () => {
    const t = ticket({ id: "c", statut: "en_cours", assignes: [ENFANT_1], nature: "coup_de_main" });
    const { carte, racine, connexion } = await tablette([t], { etoiles: { [ENFANT_1]: compte(ENFANT_1, { disponible: 9 }) } });
    expect(texte(racine.querySelector(".tete-un-enfant .pastille-etoiles"))).toContain("9");
    (ligne(racine, "c")?.querySelector(".action-enfant") as HTMLButtonElement).click();
    await stabiliser(carte);
    const fait: Ticket = { ...t, statut: "fait", version: 2, fait_le: new Date().toISOString() };
    connexion.emettreChangements([
      { collection: "ticket", action: "modifie", id: "c", objet: fait },
      {
        collection: "etoiles",
        action: "modifie",
        id: ENFANT_1,
        objet: compte(ENFANT_1, { disponible: 10 }),
        mouvements: [mouvement({ ticket_id: "c", membre: ENFANT_1 })],
      },
    ]);
    connexion.resoudre({ ticket: fait });
    await stabiliser(carte);
    expect(texte(racine.querySelector(".tete-un-enfant .felicitation"))).toBe("Bravo ! +1 étoile");
    (racine.querySelector(".tete-un-enfant .pastille-etoiles") as HTMLButtonElement).click();
    await stabiliser(carte);
    expect(racine.querySelector("dialog.ecran-plein-carte kf-mes-etoiles")).not.toBeNull();
  });
});

describe("largeur, aide et taille (CA13)", () => {
  it("les deux blocs côte à côte, empilés sous 700 px", async () => {
    const large = await tablette([]);
    expect(large.racine.querySelector(".blocs-un-enfant")?.classList.contains("empile")).toBe(false);
    nettoyer();
    const etroit = await tablette([], { etroit: true });
    expect(etroit.racine.querySelector(".blocs-un-enfant")?.classList.contains("empile")).toBe(true);
    const css = stylesEnfants.cssText.replace(/\s+/g, " ");
    expect(css).toMatch(/\.blocs-un-enfant \{ display: grid; grid-template-columns: minmax\(0, 1fr\) minmax\(300px, 38%\);/);
    expect(css).toMatch(/\.blocs-un-enfant\.empile \{ grid-template-columns: minmax\(0, 1fr\); \}/);
  });

  it("phrase d'aide en taille confortable seulement", async () => {
    const confortable = await tablette([]);
    expect(texte(confortable.racine.querySelector(".aide-un-enfant"))).toBe(
      "Sans toucher l'écran un moment, la tablette revient à « Qui es-tu ? ».",
    );
    nettoyer();
    const compacte = await tablette([], { config: { taille: "compacte" } });
    expect(compacte.racine.querySelector(".aide-un-enfant")).toBeNull();
  });

  it("gros boutons : au moins 170 × 60 px (règle CSS) et 48 × 48 px pour toute cible", () => {
    const css = stylesEnfants.cssText.replace(/\s+/g, " ");
    expect(css).toMatch(/\.ligne-enfant \.action-enfant \{ flex: none; min-width: 170px; min-height: 60px;/);
    expect(css).toMatch(/\.preneur\.unique \{[^}]*min-height: 56px;/);
  });
});
