// CA22 (P3-g) : la liste « À vérifier » des parents, son bouton d'en-tête,
// le bloc de « Mes tâches » et les routes /a-verifier et /a-verifier/<id>.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Membre, Ticket } from "../src/api/types.ts";
import { en } from "../src/textes/en.ts";
import { fr } from "../src/textes/fr.ts";
import { ENFANT_1, ENFANT_2, instantane, membres, MOI_ENFANT, MOI_PARENT, PARENT_A, ticket } from "./outils/donnees.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { bouton, monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(() => {
  nettoyer();
  vi.restoreAllMocks();
});

const DEPUIS = new Date(Date.now() - 5 * 60_000).toISOString();

/** Membres de test, Enfant 1 soumis à la vérification. */
function soumis(): Membre[] {
  return membres().map((m) => (m.id === ENFANT_1 ? { ...m, coups_de_main_a_verifier: true } : m));
}

const aVerifier = (champs: Partial<Ticket> = {}): Ticket =>
  ticket({
    id: "table",
    titre: "Mettre la table",
    statut: "fait",
    projet: "quotidien",
    assignes: [ENFANT_1],
    fait_le: DEPUIS,
    verification: { etat: "a_verifier", id: "v1", enfants: [ENFANT_1], depuis: DEPUIS },
    ...champs,
  });

async function monter(options: { tickets?: Ticket[]; narrow?: boolean; modeEnfants?: "allume" | "eteint" } = {}) {
  return monterPanneau({
    instantane: instantane({ moi: MOI_PARENT, membres: soumis(), tickets: options.tickets ?? [aVerifier()] }),
    narrow: options.narrow,
    modeEnfants: options.modeEnfants,
  });
}

async function ouvrir(monte: Awaited<ReturnType<typeof monter>>) {
  (monte.racine.querySelector("kf-entete .a-verifier-entete") as HTMLButtonElement).click();
  await stabiliser(monte.panneau);
  return monte.racine.querySelector("kf-coups-a-verifier") as HTMLElement;
}

const ligne = (racine: ParentNode, id: string) =>
  racine.querySelector(`kf-coups-a-verifier .ligne-verifier[data-ticket="${id}"]`) as HTMLElement;

describe("bouton « À vérifier (N) » (CA22)", () => {
  it("parent seulement, avec le nombre, masqué à 0", async () => {
    const monte = await monter({ tickets: [aVerifier(), aVerifier({ id: "linge", titre: "Ranger son linge" })] });
    const b = monte.racine.querySelector("kf-entete .a-verifier-entete") as HTMLElement;
    expect(texte(b)).toBe("À vérifier2");
    expect(b.getAttribute("aria-label")).toBe("À vérifier (2)");
    nettoyer();
    const vide = await monter({ tickets: [] });
    expect(vide.racine.querySelector("kf-entete .a-verifier-entete")).toBeNull();
    nettoyer();
    const enfant = await monterPanneau({ instantane: instantane({ moi: MOI_ENFANT, membres: soumis(), tickets: [aVerifier()] }) });
    expect(enfant.racine.querySelector("kf-entete .a-verifier-entete")).toBeNull();
  });

  it("masqué en mode enfants, comme le bloc de « Mes tâches »", async () => {
    const monte = await monter({ modeEnfants: "allume" });
    expect(monte.racine.querySelector(".mode-enfants")).not.toBeNull();
    expect(monte.racine.querySelector("kf-entete .a-verifier-entete")).toBeNull();
    expect(monte.racine.querySelector("kf-a-verifier .ligne-verifier")).toBeNull();
  });

  it("un ticket refusé ou validé ne compte pas", async () => {
    const refuse = aVerifier({
      id: "r",
      statut: "a_faire",
      fait_le: null,
      verification: { etat: "refusee", par: PARENT_A, le: DEPUIS, mot: "Encore un effort" },
    });
    const valide = aVerifier({ id: "v", verification: null });
    const monte = await monter({ tickets: [refuse, valide] });
    expect(monte.racine.querySelector("kf-entete .a-verifier-entete")).toBeNull();
  });
});

describe("liste « À vérifier » (CA22)", () => {
  it("lignes : avatar, « Enfant 1 · il y a 5 min », titre, étoile grise, projet ; intro et note", async () => {
    const monte = await monter();
    const ecran = await ouvrir(monte);
    expect(texte(ecran.querySelector("h1"))).toBe("À vérifier");
    expect(texte(ecran.querySelector(".intro-verifier"))).toBe(
      "Des coups de main finis par Enfant 1. Chaque étoile arrive quand vous validez.",
    );
    const l = ligne(monte.racine, "table");
    expect(texte(l.querySelector(".qui-verifier"))).toBe("Enfant 1 · il y a 5 min");
    expect(texte(l.querySelector(".titre-verifier"))).toBe("Mettre la table");
    expect(l.querySelector(".etoile-verifier")?.getAttribute("aria-label")).toBe("À vérifier : l'étoile attend un parent");
    expect(l.querySelector(".etoile-verifier .etoile-attente-svg")).not.toBeNull();
    expect(texte(l.querySelector(".projet-verifier"))).toBe("Quotidien");
    expect(texte(ecran.querySelector(".note-verifier"))).toBe(
      "Une tâche que vous passez vous-même dans Fait donne l'étoile tout de suite.",
    );
  });

  it("du plus récent au plus ancien ; deux enfants : les deux prénoms, « Chaque étoile arrive »", async () => {
    const ancien = new Date(Date.now() - 3 * 3600_000).toISOString();
    const monte = await monter({
      tickets: [
        aVerifier({ id: "ancien", verification: { etat: "a_verifier", id: "v0", enfants: [ENFANT_2], depuis: ancien } }),
        aVerifier(),
      ],
    });
    const ecran = await ouvrir(monte);
    expect(tous(ecran, ".ligne-verifier").map((l) => l.dataset.ticket)).toEqual(["table", "ancien"]);
    expect(texte(ecran.querySelector(".intro-verifier"))).toBe(
      "Des coups de main finis par Enfant 1 et Enfant 2. Chaque étoile arrive quand vous validez.",
    );
  });

  it("un enfant, plusieurs coups de main : l'intro ne dit pas « Son étoile » (relecture, tour 2)", async () => {
    const monte = await monter({
      tickets: [aVerifier({ id: "autre", verification: { etat: "a_verifier", id: "v0", enfants: [ENFANT_1], depuis: new Date().toISOString() } }), aVerifier()],
    });
    const ecran = await ouvrir(monte);
    expect(tous(ecran, ".ligne-verifier")).toHaveLength(2);
    expect(texte(ecran.querySelector(".intro-verifier"))).toBe(
      "Des coups de main finis par Enfant 1. Chaque étoile arrive quand vous validez.",
    );
  });

  it("intro : une seconde phrase qui ne dépend pas du nombre, en français et en anglais (relecture, M5 et tour 2)", () => {
    expect(fr.verification.intro(["Enfant 1"])).toBe("Des coups de main finis par Enfant 1. Chaque étoile arrive quand vous validez.");
    expect(fr.verification.intro(["Enfant 1", "Enfant 2"])).toBe(
      "Des coups de main finis par Enfant 1 et Enfant 2. Chaque étoile arrive quand vous validez.",
    );
    expect(en.verification.intro(["Enfant 1"])).toBe("Helping hands finished by Enfant 1. Each star arrives when you approve.");
    expect(en.verification.intro(["Enfant 1", "Enfant 2"])).toBe(
      "Helping hands finished by Enfant 1 and Enfant 2. Each star arrives when you approve.",
    );
  });

  it("Valider envoie ticket/verifier ; le toast suit la réponse", async () => {
    const monte = await monter();
    await ouvrir(monte);
    bouton(ligne(monte.racine, "table"), "Valider")?.click();
    await stabiliser(monte.panneau);
    expect(monte.connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/ticket/verifier",
      ticket_id: "table",
      version: 1,
      decision: "valider",
    });
    expect(ligne(monte.racine, "table").querySelector<HTMLButtonElement>(".valider-verif")?.disabled).toBe(true);
    monte.connexion.resoudre({ ticket: aVerifier({ version: 2, verification: null }), gagnants: [ENFANT_1] });
    await stabiliser(monte.panneau);
    expect(texte(monte.racine.querySelector(".notification.info .texte"))).toBe("+1 étoile pour Enfant 1 · « Mettre la table »");
    expect(texte(monte.racine.querySelector("kf-coups-a-verifier .vide-verifier"))).toBe("Rien à vérifier pour l'instant.");
    expect(monte.racine.querySelector("kf-entete .a-verifier-entete")).toBeNull();
  });

  it("Valider sans gagnant (étoiles en pause) : « … est validé »", async () => {
    const monte = await monter();
    await ouvrir(monte);
    bouton(ligne(monte.racine, "table"), "Valider")?.click();
    await stabiliser(monte.panneau);
    monte.connexion.resoudre({ ticket: aVerifier({ version: 2, verification: null }), gagnants: [] });
    await stabiliser(monte.panneau);
    expect(texte(monte.racine.querySelector(".notification.info .texte"))).toBe("« Mettre la table » est validé.");
  });

  it("« Pas encore » : mot facultatif, aide, Retour, puis « Renvoyer à faire »", async () => {
    const monte = await monter();
    await ouvrir(monte);
    const l = ligne(monte.racine, "table");
    bouton(l, "Pas encore")?.click();
    await stabiliser(monte.panneau);
    expect(texte(l.querySelector(".libelle-mot"))).toBe("Un mot pour Enfant 1 (facultatif)");
    const champ = l.querySelector("textarea") as HTMLTextAreaElement;
    expect(champ.placeholder).toBe("Par ex. : il manque les verres");
    expect(champ.maxLength).toBe(200);
    expect(monte.panneau.shadowRoot?.activeElement).toBe(champ);
    expect(texte(l.querySelector(".aide-refus"))).toBe(
      "La carte revient dans « À faire », sans étoile. Votre mot s'affiche dessus, avec votre avatar.",
    );
    expect(l.querySelector(".aide-mixte")).toBeNull();
    // Retour : le formulaire se referme, rien n'est envoyé.
    bouton(l, "Retour")?.click();
    await stabiliser(monte.panneau);
    expect(l.querySelector("textarea")).toBeNull();
    expect(monte.connexion.commandes().filter((c) => c.type === "kanban_familial/ticket/verifier")).toEqual([]);
    // Mot saisi, puis envoi.
    bouton(l, "Pas encore")?.click();
    await stabiliser(monte.panneau);
    const champ2 = l.querySelector("textarea") as HTMLTextAreaElement;
    champ2.value = "  il manque les verres  ";
    champ2.dispatchEvent(new Event("input"));
    await stabiliser(monte.panneau);
    bouton(l, "Renvoyer à faire")?.click();
    await stabiliser(monte.panneau);
    expect(monte.connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/ticket/verifier",
      ticket_id: "table",
      version: 1,
      decision: "pas_encore",
      mot: "il manque les verres",
    });
    expect(texte(l.querySelector(".renvoyer"))).toBe("Envoi…");
    monte.connexion.resoudre({
      ticket: aVerifier({
        version: 2,
        statut: "a_faire",
        verification: { etat: "refusee", par: PARENT_A, le: DEPUIS, mot: "il manque les verres" },
      }),
      gagnants: [],
    });
    await stabiliser(monte.panneau);
    expect(texte(monte.racine.querySelector(".notification.info .texte"))).toBe(
      "« Mettre la table » revient dans À faire pour Enfant 1.",
    );
  });

  it("« Pas encore » sans mot : le champ mot n'est pas envoyé", async () => {
    const monte = await monter();
    await ouvrir(monte);
    const l = ligne(monte.racine, "table");
    bouton(l, "Pas encore")?.click();
    await stabiliser(monte.panneau);
    (l.querySelector("form") as HTMLFormElement).dispatchEvent(new Event("submit", { cancelable: true }));
    await stabiliser(monte.panneau);
    expect(monte.connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/ticket/verifier",
      ticket_id: "table",
      version: 1,
      decision: "pas_encore",
    });
  });

  it("ticket mixte : l'aide dit que l'enfant non soumis perd aussi son étoile (Q7)", async () => {
    const monte = await monter({ tickets: [aVerifier({ assignes: [ENFANT_1, ENFANT_2] })] });
    await ouvrir(monte);
    const l = ligne(monte.racine, "table");
    bouton(l, "Pas encore")?.click();
    await stabiliser(monte.panneau);
    expect(texte(l.querySelector(".aide-mixte"))).toBe("Enfant 2 perd aussi l'étoile déjà gagnée sur cette tâche.");
  });

  it("refus du serveur : message d'erreur, pas de toast", async () => {
    const monte = await monter();
    await ouvrir(monte);
    bouton(ligne(monte.racine, "table"), "Valider")?.click();
    await stabiliser(monte.panneau);
    monte.connexion.rejeter({ code: "unauthorized", message: "Seul un parent vérifie un coup de main." });
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector(".notification.info")).toBeNull();
    expect(texte(monte.racine.querySelector("kf-notifications"))).not.toBe("");
  });

  it("état vide, et Retour referme l'écran", async () => {
    const monte = await monter();
    const ecran = await ouvrir(monte);
    monte.connexion.emettreChangements([
      { collection: "ticket", action: "modifie", id: "table", objet: aVerifier({ version: 2, verification: null }) },
    ]);
    await stabiliser(monte.panneau);
    expect(texte(ecran.querySelector(".vide-verifier"))).toBe("Rien à vérifier pour l'instant.");
    expect(ecran.querySelector(".intro-verifier")).toBeNull();
    bouton(ecran, "Retour")?.click();
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector("kf-coups-a-verifier")).toBeNull();
  });

  it("toucher le titre ouvre la fiche du ticket", async () => {
    const monte = await monter();
    await ouvrir(monte);
    (ligne(monte.racine, "table").querySelector(".titre-verifier") as HTMLButtonElement).click();
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector("kf-fiche")).not.toBeNull();
  });

  it("bloc « À vérifier » de « Mes tâches » (vue Personne) : les mêmes lignes, absent à 0", async () => {
    const monte = await monter();
    const bloc = monte.racine.querySelector("kf-a-verifier") as HTMLElement;
    expect(texte(bloc.querySelector("h2 .titre-panneau"))).toBe("À vérifier");
    expect(tous(bloc, ".ligne-verifier").map((l) => l.dataset.ticket)).toEqual(["table"]);
    expect(bouton(bloc, "Valider")).toBeDefined();
    nettoyer();
    const vide = await monter({ tickets: [] });
    expect(vide.racine.querySelector("kf-a-verifier .bloc")).toBeNull();
  });

  it("téléphone (390 × 844) : écran ouvert depuis l'en-tête", async () => {
    const monte = await monter({ narrow: true });
    const ecran = await ouvrir(monte);
    expect(monte.racine.querySelector(".panneau")?.classList.contains("etroit")).toBe(true);
    expect(tous(ecran, ".ligne-verifier")).toHaveLength(1);
  });
});

describe("routes /a-verifier (CA22)", () => {
  async function avecRoute(path: string, tickets: Ticket[] = [aVerifier()]) {
    const connexion = new FausseConnexion();
    const remplacer = vi.spyOn(history, "replaceState");
    const monte = await monterPanneau({ connexion });
    monte.panneau.route = { prefix: "/kanban-familial", path };
    await stabiliser(monte.panneau);
    connexion.emettreInstantane(instantane({ moi: MOI_PARENT, membres: soumis(), tickets }));
    await stabiliser(monte.panneau);
    return { ...monte, remplacer };
  }

  it("/a-verifier ouvre la liste puis ramène l'URL au préfixe", async () => {
    const { racine, remplacer } = await avecRoute("/a-verifier");
    expect(racine.querySelector("kf-coups-a-verifier")).not.toBeNull();
    expect(racine.querySelector("kf-coups-a-verifier textarea")).toBeNull();
    expect(remplacer.mock.calls[0][2]).toBe("/kanban-familial");
  });

  it("/a-verifier/<id> ouvre le formulaire « Pas encore » de ce ticket", async () => {
    const { racine } = await avecRoute("/a-verifier/table");
    expect(racine.querySelector('kf-coups-a-verifier .ligne-verifier[data-ticket="table"] textarea')).not.toBeNull();
  });

  it("/a-verifier/<id> d'un ticket absent : la liste et le message du lien", async () => {
    const { racine } = await avecRoute("/a-verifier/disparu");
    expect(racine.querySelector("kf-coups-a-verifier")).not.toBeNull();
    expect(texte(racine.querySelector("kf-notifications"))).toContain("Ce ticket n'est plus sur le tableau.");
  });

  it("/a-verifier/<id> d'un ticket déjà vérifié : la liste, sans formulaire ni message", async () => {
    const { racine } = await avecRoute("/a-verifier/table", [aVerifier({ verification: null })]);
    expect(texte(racine.querySelector("kf-coups-a-verifier .vide-verifier"))).toBe("Rien à vérifier pour l'instant.");
    expect(texte(racine.querySelector("kf-notifications"))).toBe("");
  });

  it("identifiant mal encodé : cherché tel quel", async () => {
    const { racine } = await avecRoute("/a-verifier/%E0%A4%A");
    expect(racine.querySelector("kf-coups-a-verifier")).not.toBeNull();
  });

  it("parent en mode enfants : pas de liste, un message pour quitter le mode (relecture, M4)", async () => {
    const connexion = new FausseConnexion();
    const remplacer = vi.spyOn(history, "replaceState");
    const monte = await monterPanneau({ connexion, modeEnfants: "allume" });
    monte.panneau.route = { prefix: "/kanban-familial", path: "/a-verifier/table" };
    connexion.emettreInstantane(instantane({ moi: MOI_PARENT, membres: soumis(), tickets: [aVerifier()] }));
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector(".mode-enfants")).not.toBeNull();
    expect(monte.racine.querySelector("kf-coups-a-verifier")).toBeNull();
    expect(texte(monte.racine.querySelector("kf-notifications"))).toContain("Quittez le mode enfants pour vérifier.");
    expect(remplacer.mock.calls[0][2]).toBe("/kanban-familial");
  });

  it("parent en mode enfants, en anglais : « Leave kids mode to check. »", async () => {
    const connexion = new FausseConnexion();
    const monte = await monterPanneau({ connexion, modeEnfants: "allume", langue: "en" });
    monte.panneau.route = { prefix: "/kanban-familial", path: "/a-verifier" };
    connexion.emettreInstantane(instantane({ moi: MOI_PARENT, membres: soumis(), tickets: [aVerifier()] }));
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector("kf-coups-a-verifier")).toBeNull();
    expect(texte(monte.racine.querySelector("kf-notifications"))).toContain("Leave kids mode to check.");
  });

  it("un enfant n'ouvre pas la liste", async () => {
    const connexion = new FausseConnexion();
    const monte = await monterPanneau({ connexion });
    monte.panneau.route = { prefix: "/kanban-familial", path: "/a-verifier" };
    connexion.emettreInstantane(instantane({ moi: MOI_ENFANT, membres: soumis(), tickets: [aVerifier()] }));
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector("kf-coups-a-verifier")).toBeNull();
  });
});
