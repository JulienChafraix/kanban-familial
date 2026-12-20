// CA26 (P2-a) : archiver un membre ou un groupe, carte « Archivés », entité todo.
import { afterEach, describe, expect, it } from "vitest";
import type { Groupe, Instantane, Membre, UtilisateurHA } from "../src/api/types.ts";
import type { EtatEntite } from "../src/etat/parametres.ts";
import { entiteTodoDuProjet, ticketsOuvertsGroupe, ticketsOuvertsMembre } from "../src/etat/parametres.ts";
import { depuisInstantane } from "../src/etat/tableau.ts";
import { ENFANT_1, ENFANT_2, groupes, instantane, membres, PARENT_A, ticket } from "./outils/donnees.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { bouton, monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

const STATES: Record<string, EtatEntite> = {
  "todo.kanban_maison": { attributes: { projet_id: "maison", friendly_name: "Kanban Maison" } },
  "todo.kanban_logis": { attributes: { projet_id: "quotidien" } },
  "sensor.kanban_enfant_1_a_faire": { attributes: { membre_id: ENFANT_1 } },
};

async function parametres(i: Instantane = instantane(), states: Record<string, EtatEntite> | null = STATES) {
  const connexion = new FausseConnexion();
  connexion.reponses["kanban_familial/utilisateurs"] = () => ({ utilisateurs: [] as UtilisateurHA[] });
  const monte = await monterPanneau({ connexion, instantane: i });
  if (states !== null) monte.panneau.hass = { connection: connexion, states };
  (monte.racine.querySelector("kf-entete button.roue") as HTMLButtonElement).click();
  await stabiliser(monte.panneau);
  return monte;
}

function section(racine: ParentNode, nom: string): HTMLElement {
  return racine.querySelector(`[aria-labelledby=kf-param-${nom}]`) as HTMLElement;
}

function formulaire(s: HTMLElement): HTMLElement {
  return s.querySelector(".formulaire-param") as HTMLElement;
}

function libre(archive = false, liste: string[] = [ENFANT_1]): Groupe {
  return { id: "grands", nom: "Les grands", regle_auto: null, membres: liste, archive };
}

function archiveEnfant2(): Membre[] {
  return membres().map((m) => (m.id === ENFANT_2 ? { ...m, archive: true } : m));
}

describe("Paramètres : archiver un membre (CA26)", () => {
  it("« Archiver » : confirmation dans la page, puis membre/archiver ; l'événement fait foi", async () => {
    const { panneau, racine, connexion } = await parametres();
    const s = section(racine, "membres");
    (s.querySelector(`[data-membre="${ENFANT_2}"] button`) as HTMLButtonElement).click();
    await stabiliser(panneau);
    bouton(formulaire(s), "Archiver")?.click();
    await stabiliser(panneau);
    expect(texte(s.querySelector("[role=alertdialog]"))).toContain(
      "Archiver Enfant 2 ? Ce membre disparaît des choix et ses capteurs sont retirés.",
    );
    (s.querySelector("[role=alertdialog] button.confirmer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/membre/archiver",
      membre_id: ENFANT_2,
      archive: true,
    });
    connexion.resoudre({ membre: { ...membres()[3], archive: true } });
    await stabiliser(panneau);
    // Le résultat n'est pas appliqué : Enfant 2 reste listé jusqu'à l'événement.
    expect(s.querySelector(`[data-membre="${ENFANT_2}"]`)).not.toBeNull();
    connexion.emettreChangements([
      { collection: "membre", action: "archive", id: ENFANT_2, objet: { ...membres()[3], archive: true } },
    ]);
    await stabiliser(panneau);
    expect(s.querySelector(`[data-membre="${ENFANT_2}"]`)).toBeNull();
    expect(section(racine, "archives")).not.toBeNull();
  });

  it("« Archiver » désactivé sur son propre membre, avec la raison", async () => {
    const { panneau, racine } = await parametres();
    const s = section(racine, "membres");
    (s.querySelector(`[data-membre="${PARENT_A}"] button`) as HTMLButtonElement).click();
    await stabiliser(panneau);
    const archiver = formulaire(s).querySelector("button.archiver") as HTMLButtonElement;
    expect(archiver.disabled).toBe(true);
    expect(archiver.title).toBe("C'est votre membre : vous ne pouvez pas l'archiver.");
  });

  it("refus d'archivage : message du serveur et tickets ouverts listés", async () => {
    const tickets = [
      ...Array.from({ length: 6 }, (_, i) => ticket({ titre: `Tâche ${i + 1}`, assignes: [ENFANT_1] })),
      ticket({ titre: "Finie", assignes: [ENFANT_1], statut: "fait", fait_le: new Date().toISOString() }),
    ];
    const { panneau, racine, connexion } = await parametres(instantane({ tickets }));
    const s = section(racine, "membres");
    (s.querySelector(`[data-membre="${ENFANT_1}"] button`) as HTMLButtonElement).click();
    await stabiliser(panneau);
    bouton(formulaire(s), "Archiver")?.click();
    await stabiliser(panneau);
    (s.querySelector("[role=alertdialog] button.confirmer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.rejeter({
      code: "conflict",
      message: "Impossible d'archiver Enfant 1 : 6 ticket(s) ouvert(s) le concernent encore.",
    });
    await stabiliser(panneau);
    const bandeau = s.querySelector(".bandeau.erreur") as HTMLElement;
    expect(texte(bandeau)).toContain("Impossible d'archiver Enfant 1");
    expect(tous(bandeau, ".liste-ouverts li").map(texte)).toEqual([
      "Tâche 1",
      "Tâche 2",
      "Tâche 3",
      "Tâche 4",
      "Tâche 5",
      "… et 1 autre",
    ]);
  });

  it("refus de suppression : « Archiver » proposé, qui ouvre la confirmation", async () => {
    const etat = instantane({ tickets: [ticket({ assignes: [ENFANT_2], statut: "fait" })] });
    const { panneau, racine, connexion } = await parametres(etat);
    const s = section(racine, "membres");
    (s.querySelector(`[data-membre="${ENFANT_2}"] button`) as HTMLButtonElement).click();
    await stabiliser(panneau);
    bouton(formulaire(s), "Supprimer")?.click();
    await stabiliser(panneau);
    (s.querySelector("[role=alertdialog] button.confirmer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.rejeter({ code: "conflict", message: "Impossible de supprimer Enfant 2. Archivez-le plutôt." });
    await stabiliser(panneau);
    (s.querySelector(".bandeau.erreur button.proposer-archiver") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(s.querySelector("kf-confirmation-inline.confirmer-archiver")).not.toBeNull();
  });
});

describe("Paramètres : archiver un groupe (CA26)", () => {
  it("groupe libre : « Archiver » puis groupe/archiver ; groupe par défaut : pas de bouton", async () => {
    const etat = instantane({ groupes: [...groupes(), libre()] });
    const { panneau, racine, connexion } = await parametres(etat);
    const s = section(racine, "groupes");
    (s.querySelector('[data-groupe="enfants"] button') as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(formulaire(s).querySelector("button.archiver")).toBeNull();
    (s.querySelector('[data-groupe="grands"] button') as HTMLButtonElement).click();
    await stabiliser(panneau);
    bouton(formulaire(s), "Archiver")?.click();
    await stabiliser(panneau);
    expect(texte(s.querySelector("[role=alertdialog]"))).toContain("Archiver le groupe Les grands ?");
    (s.querySelector("[role=alertdialog] button.confirmer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/groupe/archiver",
      groupe_id: "grands",
      archive: true,
    });
  });

  it("refus d'archivage d'un groupe : tickets ouverts listés", async () => {
    const etat = instantane({
      groupes: [...groupes(), libre()],
      tickets: [ticket({ titre: "Bois", groupe: "grands" })],
    });
    const { panneau, racine, connexion } = await parametres(etat);
    const s = section(racine, "groupes");
    (s.querySelector('[data-groupe="grands"] button') as HTMLButtonElement).click();
    await stabiliser(panneau);
    bouton(formulaire(s), "Archiver")?.click();
    await stabiliser(panneau);
    (s.querySelector("[role=alertdialog] button.confirmer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.rejeter({ code: "conflict", message: "Impossible d'archiver le groupe Les grands." });
    await stabiliser(panneau);
    expect(tous(s, ".liste-ouverts li").map(texte)).toEqual(["Bois"]);
  });

  it("cases des membres d'un groupe : pas d'archivé", async () => {
    const liste = archiveEnfant2();
    const etat = instantane({ membres: liste, groupes: [...groupes(liste.filter((m) => !m.archive)), libre()] });
    const { panneau, racine } = await parametres(etat);
    const s = section(racine, "groupes");
    (s.querySelector('[data-groupe="grands"] button') as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(tous(formulaire(s), ".case-membre").map(texte)).not.toContain("E2Enfant 2");
    expect(texte(formulaire(s))).not.toContain("Enfant 2");
  });
});

describe("Paramètres : carte « Archivés » (CA26)", () => {
  it("absente sans archivé", async () => {
    const { racine } = await parametres();
    expect(section(racine, "archives")).toBeNull();
  });

  it("repliée, avec le nombre ; « Réactiver » envoie archive: false", async () => {
    const liste = archiveEnfant2();
    const etat = instantane({ membres: liste, groupes: [...groupes(liste), libre(true)] });
    const { panneau, racine, connexion } = await parametres(etat);
    const s = section(racine, "archives");
    expect(texte(s.querySelector(".tete-param"))).toContain("Archivés 2");
    // P3-m : réduite au départ ; le résumé nomme les archivés.
    expect(texte(s.querySelector(".resume-panneau"))).toBe("Enfant 2, Les grands");
    expect(s.querySelector(".liste-archives")?.closest("[hidden]")).not.toBeNull();
    (s.querySelector("button.replier") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(s.querySelector(".liste-archives")?.closest("[hidden]")).toBeNull();
    expect(texte(s.querySelector("[data-membre-archive]"))).toContain("Enfant 2");
    expect(texte(s.querySelector("[data-groupe-archive]"))).toContain("Les grands");
    (s.querySelector("[data-membre-archive] button.reactiver") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/membre/archiver",
      membre_id: ENFANT_2,
      archive: false,
    });
    connexion.resoudre({ membre: {} });
    await stabiliser(panneau);
    (s.querySelector("[data-groupe-archive] button.reactiver") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/groupe/archiver",
      groupe_id: "grands",
      archive: false,
    });
    // Les membres actifs ne listent pas l'archivé.
    expect(section(racine, "membres").querySelector(`[data-membre="${ENFANT_2}"]`)).toBeNull();
  });
});

describe("Paramètres : entité todo de chaque projet (CA26)", () => {
  it("affichée sur la ligne du projet, trouvée par projet_id", async () => {
    const { racine } = await parametres();
    const s = section(racine, "projets");
    expect(texte(s.querySelector('[data-projet="maison"] .entite-todo'))).toBe("todo.kanban_maison");
    expect(texte(s.querySelector('[data-projet="quotidien"] .entite-todo'))).toBe("todo.kanban_logis");
    expect(s.querySelector('[data-projet="ecole"] .entite-todo')).toBeNull();
  });

  it("absente sans hass.states", async () => {
    const { racine } = await parametres(instantane(), null);
    expect(section(racine, "projets").querySelector(".entite-todo")).toBeNull();
  });
});

describe("Paramètres : fonctions pures (P2-a)", () => {
  it("ticketsOuvertsMembre, ticketsOuvertsGroupe, entiteTodoDuProjet", () => {
    const etat = depuisInstantane(
      instantane({
        tickets: [
          ticket({ id: "a", titre: "A", assignes: [ENFANT_1], statut: "idee" }),
          ticket({ id: "b", titre: "B", assignes: [ENFANT_1], statut: "fait" }),
          ticket({ id: "c", titre: "C", groupe: "grands", statut: "en_attente" }),
        ],
      }),
    );
    expect(ticketsOuvertsMembre(etat, ENFANT_1).map((t) => t.id)).toEqual(["a"]);
    expect(ticketsOuvertsGroupe(etat, "grands").map((t) => t.id)).toEqual(["c"]);
    expect(entiteTodoDuProjet(STATES, "maison")).toBe("todo.kanban_maison");
    expect(entiteTodoDuProjet(STATES, "ecole")).toBeNull();
    expect(entiteTodoDuProjet(null, "maison")).toBeNull();
  });
});
