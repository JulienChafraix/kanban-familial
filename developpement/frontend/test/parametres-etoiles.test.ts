// CA27 (P3-b) : options « Boîte à idées », « Étoiles en mode enfants », « Prix d'une envie » ; carte « Tirelires ».
import { afterEach, describe, expect, it } from "vitest";
import type { Instantane, Membre, Reglages, Ticket } from "../src/api/types.ts";
import { ligneJournal } from "../src/etat/etoiles.ts";
import { ENFANT_1, ENFANT_2, instantane, membres, PARENT_A, ticket } from "./outils/donnees.ts";
import { compte, mouvement } from "./outils/etoiles.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { saisir } from "./outils/fiche.ts";
import { monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

async function parametres(options: { reglages?: Partial<Reglages>; etat?: Instantane } = {}) {
  const connexion = new FausseConnexion();
  connexion.reponses["kanban_familial/utilisateurs"] = () => ({ utilisateurs: [] });
  const base = options.etat ?? instantane({ reglages: options.reglages });
  const monte = await monterPanneau({
    connexion,
    instantane: {
      ...base,
      etoiles: base.etoiles ?? {
        [ENFANT_1]: compte(ENFANT_1, { disponible: 9, reserve: 5, semaine: 4 }),
        [ENFANT_2]: compte(ENFANT_2, { disponible: 2, semaine: 1 }),
      },
    },
  });
  (monte.racine.querySelector("kf-entete button.roue") as HTMLButtonElement).click();
  await stabiliser(monte.panneau);
  return monte;
}

function option(racine: ParentNode, cle: string): HTMLElement {
  return racine.querySelector(`.options [data-reglage="${cle}"]`) as HTMLElement;
}

describe("options des étoiles (CA27)", () => {
  it("ordre de la maquette : Boîte à idées en tête, Étoiles à la fin", async () => {
    const { racine } = await parametres();
    const cles = tous(racine, ".options .ligne-option").map((l) => l.getAttribute("data-reglage"));
    expect(cles).toEqual(["boite_a_idees", "enfants_creent_directement", "archiver_fait", "limite_en_cours_active", "etoiles_actives"]);
    expect(texte(option(racine, "boite_a_idees"))).toContain("Tout le monde propose, un parent valide ou écarte.");
    expect(texte(option(racine, "etoiles_actives"))).toContain("Un coup de main fini rapporte une étoile.");
  });

  it("les interrupteurs envoient reglages/modifier", async () => {
    const { panneau, racine, connexion } = await parametres();
    (option(racine, "boite_a_idees").querySelector("[role=switch]") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({ type: "kanban_familial/reglages/modifier", boite_a_idees: false });
    (option(racine, "etoiles_actives").querySelector("[role=switch]") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({ type: "kanban_familial/reglages/modifier", etoiles_actives: false });
  });

  it("prix d'une envie : − et +, de 1 à 20 ; caché quand les étoiles sont en pause", async () => {
    const { panneau, racine, connexion } = await parametres({ reglages: { prix_envie: 5 } });
    const prix = racine.querySelector(".prix-envie-param") as HTMLElement;
    // P3-h (CA21) : le prix des envies écrites, renommé.
    expect(texte(prix)).toContain("Prix d'une envie écrite par un enfant");
    expect(texte(prix.querySelector("output"))).toBe("5 étoiles");
    (prix.querySelector('[aria-label="Plus cher"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({ type: "kanban_familial/reglages/modifier", prix_envie: 6 });
    (prix.querySelector('[aria-label="Moins cher"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({ type: "kanban_familial/reglages/modifier", prix_envie: 4 });
    nettoyer();
    const bas = await parametres({ reglages: { prix_envie: 1 } });
    expect((bas.racine.querySelector('[aria-label="Moins cher"]') as HTMLButtonElement).disabled).toBe(true);
    nettoyer();
    const haut = await parametres({ reglages: { prix_envie: 20 } });
    expect((haut.racine.querySelector('[aria-label="Plus cher"]') as HTMLButtonElement).disabled).toBe(true);
    nettoyer();
    const pause = await parametres({ reglages: { etoiles_actives: false } });
    expect(pause.racine.querySelector(".prix-envie-param")).toBeNull();
  });
});

describe("carte « Tirelires » (CA27)", () => {
  function tirelire(racine: ParentNode, id: string): HTMLElement {
    return racine.querySelector(`kf-param-etoiles .ligne-tirelire[data-membre="${id}"]`) as HTMLElement;
  }

  it("une ligne par enfant : disponible, réservé, semaine ; archivés à part", async () => {
    const liste = [...membres(), { ...membres()[2], id: "enfant_3", prenom: "Enfant 3", archive: true }];
    const { racine } = await parametres({ etat: instantane({ membres: liste }) });
    expect(texte(racine.querySelector("#kf-param-tirelires"))).toBe("Tirelires");
    const l1 = tirelire(racine, ENFANT_1);
    expect(texte(l1)).toContain("9 étoiles à dépenser");
    expect(texte(l1)).toContain("5 de côté");
    expect(texte(l1)).toContain("4 cette semaine");
    expect(tirelire(racine, PARENT_A)).toBeNull();
    expect(texte(racine.querySelector(".tirelires-archives summary"))).toBe("Enfants archivés (1)");
    expect(racine.querySelector('.tirelires-archives [data-membre="enfant_3"]')).not.toBeNull();
  });

  it("correction : − et +, aperçu, motif, etoiles/corriger", async () => {
    const { panneau, racine, connexion } = await parametres();
    const corriger = tirelire(racine, ENFANT_1).querySelector(".corriger") as HTMLButtonElement;
    expect(corriger.getAttribute("aria-label")).toBe("Corriger les étoiles d'Enfant 1");
    corriger.click();
    await stabiliser(panneau);
    const f = racine.querySelector(`[data-correction="${ENFANT_1}"]`) as HTMLElement;
    const enregistrer = f.querySelector(".enregistrer-correction") as HTMLButtonElement;
    expect(enregistrer.disabled).toBe(true);
    (f.querySelector('[aria-label="Retirer une étoile"]') as HTMLButtonElement).click();
    (f.querySelector('[aria-label="Retirer une étoile"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(texte(f.querySelector(".apercu-correction"))).toBe("9 → 7");
    saisir(f.querySelector(".motif-correction"), "anniversaire");
    await stabiliser(panneau);
    (f.querySelector(".enregistrer-correction") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/etoiles/corriger",
      membre_id: ENFANT_1,
      montant: -2,
      motif: "anniversaire",
    });
    connexion.resoudre({ etoiles: compte(ENFANT_1, { disponible: 7 }) });
    await stabiliser(panneau);
    expect(racine.querySelector(`[data-correction="${ENFANT_1}"]`)).toBeNull();
  });

  it("solde négatif refusé localement, sans envoi ; refus du serveur affiché", async () => {
    const { panneau, racine, connexion } = await parametres();
    (tirelire(racine, ENFANT_2).querySelector(".corriger") as HTMLButtonElement).click();
    await stabiliser(panneau);
    const f = racine.querySelector(`[data-correction="${ENFANT_2}"]`) as HTMLElement;
    const montant = f.querySelector(".montant-correction") as HTMLInputElement;
    montant.value = "-3";
    montant.dispatchEvent(new Event("change"));
    await stabiliser(panneau);
    expect(texte(f.querySelector(".erreur-champ"))).toBe("Au plus −2 : le solde ne descend pas sous zéro.");
    expect((f.querySelector(".enregistrer-correction") as HTMLButtonElement).disabled).toBe(true);
    expect(connexion.commandes().filter((m) => m.type === "kanban_familial/etoiles/corriger")).toHaveLength(0);
    montant.value = "3";
    montant.dispatchEvent(new Event("change"));
    await stabiliser(panneau);
    (f.querySelector(".enregistrer-correction") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.rejeter({ code: "invalid_format", message: "Au plus −2 : le solde ne descend pas sous zéro.", champs: ["montant"] });
    await stabiliser(panneau);
    expect(texte(racine.querySelector(`[data-correction="${ENFANT_2}"] [role=alert]`))).toContain("Au plus −2");
  });

  it("« Historique » déplie les 20 derniers mouvements, en clair, avec l'auteur", async () => {
    const { panneau, racine, connexion } = await parametres();
    connexion.reponses["kanban_familial/etoiles/journal"] = () => ({
      mouvements: [
        mouvement({ id: "1", type: "correction", montant: 2, cause: "correction", motif: "anniversaire", par: PARENT_A, ticket_id: null, titre: null }),
        mouvement({ id: "2", type: "retrait", montant: 0, cause: "sortie_fait", plancher: true, par: ENFANT_1 }),
        mouvement({ id: "3", type: "reservation", montant: -5, reserve: 5, cause: "envie", titre: "Choisir le film" }),
        mouvement({ id: "4", type: "gain", par: null }),
      ],
    });
    const historique = tirelire(racine, ENFANT_1).querySelector(".historique") as HTMLButtonElement;
    expect(historique.getAttribute("aria-expanded")).toBe("false");
    historique.click();
    await stabiliser(panneau);
    expect(connexion.envoyes.at(-1)).toEqual({ type: "kanban_familial/etoiles/journal", membre_id: ENFANT_1, limite: 20 });
    const lignes = tous(racine, "kf-param-etoiles .journal-etoiles li").map((l) => texte(l));
    expect(lignes[0]).toContain("Correction +2 · anniversaire");
    expect(lignes[0]).toContain("par Parent A");
    expect(lignes[1]).toContain("0 · ressortie de Fait (tirelire vide) · Mettre la table");
    expect(lignes[2]).toContain("−5 réservées · Choisir le film");
    expect(lignes[3]).toContain("+1 · Mettre la table");
    expect(lignes[3]).toContain("par une automatisation");
    expect(tirelire(racine, ENFANT_1).querySelector(".historique")?.getAttribute("aria-expanded")).toBe("true");
  });

  it("lignes du journal : retrait, débit, remboursement", () => {
    expect(ligneJournal(mouvement({ type: "retrait", montant: -1, cause: "sortie_fait" }))).toBe("−1 · ressortie de Fait · Mettre la table");
    expect(ligneJournal(mouvement({ type: "retrait", montant: -1, cause: "nature" }))).toBe("−1 · plus un coup de main · Mettre la table");
    expect(ligneJournal(mouvement({ type: "debit", montant: 0, reserve: -5, titre: "Film" }))).toBe("5 prises · Film (envie acceptée)");
    expect(ligneJournal(mouvement({ type: "remboursement", montant: 5, reserve: -5, titre: "Film" }))).toBe("+5 rendues · Film");
    expect(ligneJournal(mouvement({ type: "correction", montant: -3, motif: null }))).toBe("Correction −3");
  });

  it("aucun enfant : pas de carte", async () => {
    const { racine } = await parametres({ etat: instantane({ membres: membres().filter((m) => m.role === "parent") }) });
    expect(racine.querySelector("kf-param-etoiles section")).toBeNull();
  });
});

describe("coups de main à vérifier (P3-g, CA25)", () => {
  const DEPUIS = new Date().toISOString();
  const soumis = (): Membre[] =>
    membres().map((m) => (m.id === ENFANT_1 ? { ...m, coups_de_main_a_verifier: true } : m));
  const attend = (id: string): Ticket =>
    ticket({
      id,
      statut: "fait",
      assignes: [ENFANT_1],
      verification: { etat: "a_verifier", id: `v-${id}`, enfants: [ENFANT_1], depuis: DEPUIS },
    });

  async function ouvrir(tickets: Ticket[] = [attend("a"), attend("b")], liste: Membre[] = soumis()) {
    return parametres({ etat: instantane({ membres: liste, tickets }) });
  }
  const caseDe = (racine: ParentNode, id: string) =>
    racine.querySelector(`kf-param-verification [data-membre="${id}"]`) as HTMLButtonElement;

  it("dans Options › Étoiles : titre, « nouveau », aide, une case par enfant avec avatar et effet", async () => {
    const { racine } = await ouvrir();
    const bloc = racine.querySelector(".options kf-param-verification") as HTMLElement;
    expect(texte(bloc.querySelector("h3"))).toBe("Coups de main à vérifier");
    expect(texte(bloc.querySelector(".tag-nouveau"))).toBe("nouveau");
    expect(texte(bloc.querySelector(".aide"))).toBe(
      "Pour les enfants cochés, un parent vérifie la tâche avant que l'étoile arrive. Désactivé par défaut.",
    );
    expect(bloc.querySelector(".cases-verification")?.getAttribute("role")).toBe("group");
    const un = caseDe(racine, ENFANT_1);
    expect(un.getAttribute("role")).toBe("checkbox");
    expect(un.getAttribute("aria-checked")).toBe("true");
    expect(un.querySelector("kf-avatar")).not.toBeNull();
    expect(texte(un.querySelector(".effet-case"))).toBe("Un parent vérifie d'abord");
    expect(texte(un.querySelector(".pastille-en-attente"))).toBe("2 en attente, 2 tâches en attente de vérification");
    const deux = caseDe(racine, ENFANT_2);
    expect(deux.getAttribute("aria-checked")).toBe("false");
    expect(texte(deux.querySelector(".effet-case"))).toBe("L'étoile arrive tout de suite");
    expect(deux.querySelector(".pastille-en-attente")).toBeNull();
    expect(texte(bloc.querySelector(".regle-verification"))).toBe(
      "Les tâches déjà en attente restent à vérifier, même si on décoche l'enfant. Un parent qui passe lui-même la tâche dans Fait donne l'étoile tout de suite.",
    );
  });

  it("encadré « En clair » : les deux règles et où vérifier", async () => {
    const { racine } = await ouvrir();
    const clair = racine.querySelector(".en-clair-verification") as HTMLElement;
    expect(clair.getAttribute("role")).toBe("note");
    expect(tous(clair, "p").map(texte)).toEqual([
      "Enfant 1 : l'étoile arrive quand un parent a vérifié la tâche.",
      "Enfant 2 : l'étoile arrive dès que la tâche est finie.",
      "À vérifier sur le téléphone : la notification (Valider ou Pas encore) ou la liste « À vérifier » du panneau. « Pas encore » renvoie la carte dans À faire, sans étoile, avec un mot facultatif.",
    ]);
  });

  it("cocher envoie membre/modifier ; la case suit l'état, pas la réponse", async () => {
    const monte = await ouvrir();
    caseDe(monte.racine, ENFANT_2).click();
    await stabiliser(monte.panneau);
    expect(monte.connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/membre/modifier",
      membre_id: ENFANT_2,
      coups_de_main_a_verifier: true,
    });
    expect(caseDe(monte.racine, ENFANT_2).disabled).toBe(true);
    monte.connexion.resoudre({ membre: {} });
    await stabiliser(monte.panneau);
    expect(caseDe(monte.racine, ENFANT_2).getAttribute("aria-checked")).toBe("false");
    expect(texte(monte.racine.querySelector(".garde-verification"))).toBe("");
    const deux = soumis().find((m) => m.id === ENFANT_2) as Membre;
    monte.connexion.emettreChangements([
      { collection: "membre", action: "modifie", id: ENFANT_2, objet: { ...deux, coups_de_main_a_verifier: true } },
    ]);
    await stabiliser(monte.panneau);
    expect(caseDe(monte.racine, ENFANT_2).getAttribute("aria-checked")).toBe("true");
  });

  it("décocher un enfant qui a des tâches en attente : le message role=status", async () => {
    const monte = await ouvrir();
    caseDe(monte.racine, ENFANT_1).click();
    await stabiliser(monte.panneau);
    expect(monte.connexion.commandes().at(-1)).toMatchObject({ membre_id: ENFANT_1, coups_de_main_a_verifier: false });
    monte.connexion.resoudre({ membre: {} });
    await stabiliser(monte.panneau);
    const garde = monte.racine.querySelector(".garde-verification") as HTMLElement;
    expect(garde.getAttribute("role")).toBe("status");
    expect(texte(garde)).toBe(
      "Enfant 1 a 2 tâches en attente : elles restent à vérifier. Les prochaines rapporteront l'étoile tout de suite.",
    );
  });

  it("une seule tâche en attente : « elle reste » ; refus du serveur : message", async () => {
    const monte = await ouvrir([attend("a")]);
    caseDe(monte.racine, ENFANT_1).click();
    await stabiliser(monte.panneau);
    monte.connexion.resoudre({ membre: {} });
    await stabiliser(monte.panneau);
    expect(texte(monte.racine.querySelector(".garde-verification"))).toBe(
      "Enfant 1 a 1 tâche en attente : elle reste à vérifier. Les prochaines rapporteront l'étoile tout de suite.",
    );
    caseDe(monte.racine, ENFANT_2).click();
    await stabiliser(monte.panneau);
    monte.connexion.rejeter({ code: "unauthorized", message: "Réservé aux parents." });
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector("kf-param-verification .erreur-champ")).not.toBeNull();
  });

  it("étoiles en pause : le bloc disparaît ; aucun enfant actif : « Aucun enfant actif. »", async () => {
    const pause = await parametres({ reglages: { etoiles_actives: false } });
    expect(pause.racine.querySelector("kf-param-verification")).toBeNull();
    nettoyer();
    const sansEnfant = await ouvrir([], membres().filter((m) => m.role === "parent"));
    expect(texte(sansEnfant.racine.querySelector("kf-param-verification"))).toContain("Aucun enfant actif.");
    expect(sansEnfant.racine.querySelector(".en-clair-verification")).toBeNull();
  });
});
