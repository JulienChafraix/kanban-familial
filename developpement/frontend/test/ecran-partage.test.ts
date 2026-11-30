// CA18 : écran partagé (sélecteur, au_nom_de, délai d'inactivité).
import { afterEach, describe, expect, it, vi } from "vitest";
import { EcranPartage, DELAI_INACTIVITE_MS } from "../src/etat/ecran-partage.ts";
import { depuisInstantane } from "../src/etat/tableau.ts";
import { ENFANT_1, ENFANT_2, instantane, membres, MOI_ECRAN, PARENT_A, ticket } from "./outils/donnees.ts";
import { pointeur } from "./outils/glisser.ts";
import { bouton, carte, monterPanneau, nettoyer, stabiliserFaux, texte, tous } from "./outils/monter.ts";

afterEach(() => {
  nettoyer();
  vi.useRealTimers();
});

async function ecran(tickets = [ticket({ id: "a", assignes: [ENFANT_1], statut: "a_faire" })], liste = membres()) {
  vi.useFakeTimers({ shouldAdvanceTime: false });
  return monterPanneau({ instantane: instantane({ moi: MOI_ECRAN, tickets, membres: liste }), fauxTemps: true });
}

describe("écran partagé", () => {
  it("« Qui es-tu ? » : un bouton par enfant, avec le nombre de tâches", async () => {
    const tickets = [
      ticket({ assignes: [ENFANT_1], statut: "a_faire" }),
      ticket({ assignes: [ENFANT_1], statut: "en_cours" }),
      ticket({ assignes: [ENFANT_1], statut: "fait", fait_le: new Date().toISOString() }),
      ticket({ assignes: [ENFANT_2], statut: "en_cours" }),
    ];
    const { racine } = await ecran(tickets);
    const boutons = tous(racine, ".bouton-enfant");
    expect(boutons.map(texte)).toEqual(["E1 Enfant 1 2 tâches", "E2 Enfant 2 1 tâche"]);
    expect(texte(racine.querySelector(".note-ecran"))).toBe(
      "Écran partagé : ce que tu fais ensuite est noté à ton nom.",
    );
    // Avatar d'au moins 120 px.
    const avatar = boutons[0].querySelector(".avatar") as HTMLElement;
    expect(parseInt(avatar.style.width, 10)).toBeGreaterThanOrEqual(120);
    // Pas de tableau, pas d'onglets de vues tant que personne n'est choisi.
    expect(racine.querySelector("kf-tableau")).toBeNull();
    expect(racine.querySelector(".onglets-vues")).toBeNull();
  });

  it("choisir un enfant : « Tu es … », vue Enfants, écritures avec au_nom_de", async () => {
    const { panneau, racine, connexion } = await ecran();
    (racine.querySelector(`[data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliserFaux(panneau);
    expect(texte(racine.querySelector(".qui"))).toContain("Tu es Enfant 1");
    expect(bouton(racine, "Ce n'est pas moi")).toBeDefined();
    expect(racine.querySelectorAll(".couloir").length).toBe(2);
    // Déplacer vers… depuis l'aperçu : au_nom_de.
    (carte(racine, "a") as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await stabiliserFaux(panneau);
    bouton(racine.querySelector("kf-apercu") as Element, "En cours")?.click();
    await stabiliserFaux(panneau);
    expect(connexion.commandes()[0]).toEqual({
      type: "kanban_familial/ticket/deplacer",
      ticket_id: "a",
      version: 1,
      statut: "en_cours",
      au_nom_de: ENFANT_1,
    });
  });

  it("après 120 s sans interaction : retour au sélecteur, dialogues fermés, aucune commande", async () => {
    const { panneau, racine, connexion } = await ecran();
    (racine.querySelector(`[data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliserFaux(panneau);
    // Dialogue du motif ouvert…
    panneau["_attente"] = { ticket: panneau["_etat"]!.tickets.get("a")!, statut: "en_attente" };
    await stabiliserFaux(panneau);
    expect(racine.querySelector("kf-dialogue-attente")).not.toBeNull();
    vi.advanceTimersByTime(DELAI_INACTIVITE_MS - 1);
    await stabiliserFaux(panneau);
    expect(racine.querySelector(".qui-es-tu")).toBeNull();
    vi.advanceTimersByTime(1);
    await stabiliserFaux(panneau);
    expect(racine.querySelector(".qui-es-tu")).not.toBeNull();
    expect(racine.querySelector("kf-dialogue-attente")).toBeNull();
    expect(connexion.commandes()).toEqual([]);
  });

  it("le glissement en cours est annulé au retour au sélecteur", async () => {
    const { panneau, racine, connexion } = await ecran();
    (racine.querySelector(`[data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliserFaux(panneau);
    const c = carte(racine, "a") as HTMLElement;
    c.dispatchEvent(pointeur("pointerdown", 10, 10));
    window.dispatchEvent(pointeur("pointermove", 40, 40));
    await stabiliserFaux(panneau);
    expect(panneau["_glisse"]).not.toBeNull();
    // Le pointeur ne bouge plus (aucun événement dans le panneau) : le délai court.
    vi.advanceTimersByTime(DELAI_INACTIVITE_MS);
    await stabiliserFaux(panneau);
    expect(panneau["_glisse"]).toBeNull();
    window.dispatchEvent(pointeur("pointerup", 40, 40));
    await stabiliserFaux(panneau);
    expect(connexion.commandes()).toEqual([]);
  });

  it("une interaction relance le délai", async () => {
    const { panneau, racine } = await ecran();
    (racine.querySelector(`[data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliserFaux(panneau);
    vi.advanceTimersByTime(100_000);
    panneau.dispatchEvent(new Event("keydown"));
    vi.advanceTimersByTime(100_000);
    await stabiliserFaux(panneau);
    expect(racine.querySelector(".qui-es-tu")).toBeNull();
    vi.advanceTimersByTime(20_000);
    await stabiliserFaux(panneau);
    expect(racine.querySelector(".qui-es-tu")).not.toBeNull();
  });

  it("« Ce n'est pas moi » revient au sélecteur et retire au_nom_de", async () => {
    const { panneau, racine, connexion } = await ecran([ticket({ id: "g", groupe: "enfants" })]);
    (racine.querySelector(`[data-membre="${ENFANT_2}"]`) as HTMLButtonElement).click();
    await stabiliserFaux(panneau);
    bouton(racine, "Ce n'est pas moi")?.click();
    await stabiliserFaux(panneau);
    expect(racine.querySelector(".qui-es-tu")).not.toBeNull();
    expect(connexion.commandes()).toEqual([]);
  });

  it("l'enfant choisi est supprimé : retour au sélecteur", async () => {
    const { panneau, racine, connexion } = await ecran();
    (racine.querySelector(`[data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliserFaux(panneau);
    connexion.emettreChangements([{ collection: "membre", action: "supprime", id: ENFANT_1, objet: null }]);
    await stabiliserFaux(panneau);
    expect(racine.querySelector(".qui-es-tu")).not.toBeNull();
    expect(tous(racine, ".bouton-enfant")).toHaveLength(1);
  });

  it("sans enfant enregistré : message et tableau en lecture seule", async () => {
    const parents = membres().filter((m) => m.role === "parent");
    const { racine } = await ecran([ticket({ id: "a", assignes: [PARENT_A] })], parents);
    expect(texte(racine.querySelector(".bandeau"))).toBe(
      "Aucun enfant n'est encore enregistré. Un parent peut en ajouter dans les Paramètres.",
    );
    expect(carte(racine, "a")).not.toBeNull();
    expect(racine.querySelectorAll("[data-glisser]")).toHaveLength(0);
  });

  it("le choix n'est pas gardé d'un chargement à l'autre", async () => {
    const premier = await ecran();
    (premier.racine.querySelector(`[data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliserFaux(premier.panneau);
    nettoyer();
    const second = await monterPanneau({ instantane: instantane({ moi: MOI_ECRAN }), fauxTemps: true });
    expect(second.racine.querySelector(".qui-es-tu")).not.toBeNull();
  });

  it("EcranPartage : horloge injectable, enfant passé parent", () => {
    const rappels: (() => void)[] = [];
    const retour = vi.fn();
    const e = new EcranPartage(retour, {
      setTimeout: (f) => rappels.push(f),
      clearTimeout: () => undefined,
    });
    e.choisir(ENFANT_1);
    expect(e.enfantChoisi).toBe(ENFANT_1);
    const etat = depuisInstantane(instantane());
    e.verifier(etat);
    expect(retour).not.toHaveBeenCalled();
    const liste = membres().map((m) => (m.id === ENFANT_1 ? { ...m, role: "parent" as const } : m));
    e.verifier(depuisInstantane(instantane({ membres: liste })));
    expect(retour).toHaveBeenCalledOnce();
    expect(e.enfantChoisi).toBeNull();
    e.choisir(ENFANT_2);
    rappels.at(-1)?.();
    expect(retour).toHaveBeenCalledTimes(2);
  });

  it("EcranPartage : l'enfant choisi archivé (P2-a) ramène au sélecteur", () => {
    const retour = vi.fn();
    const e = new EcranPartage(retour, { setTimeout: () => 0, clearTimeout: () => undefined });
    e.choisir(ENFANT_1);
    const liste = membres().map((m) => (m.id === ENFANT_1 ? { ...m, archive: true } : m));
    e.verifier(depuisInstantane(instantane({ membres: liste })));
    expect(retour).toHaveBeenCalledOnce();
    expect(e.enfantChoisi).toBeNull();
  });
});

describe("écran partagé : détachement et messages (relecture, tour 1)", () => {
  it("détacher puis rattacher le panneau revient à « Qui es-tu ? », sans l'ancien au_nom_de", async () => {
    const { panneau, racine, connexion } = await ecran();
    (racine.querySelector(`[data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliserFaux(panneau);
    expect(texte(racine.querySelector(".qui"))).toContain("Tu es Enfant 1");
    panneau.remove();
    document.body.appendChild(panneau);
    await stabiliserFaux(panneau);
    connexion.emettreInstantane(
      instantane({ moi: MOI_ECRAN, tickets: [ticket({ id: "a", assignes: [ENFANT_1], statut: "a_faire" })] }),
    );
    await stabiliserFaux(panneau);
    expect(racine.querySelector(".qui-es-tu")).not.toBeNull();
    expect(racine.querySelector(".qui")).toBeNull();
    // Une écriture partie malgré tout n'emporte pas l'enfant précédent.
    panneau["_agir"]({ type: "prendre", ticketId: "a" });
    await stabiliserFaux(panneau);
    expect(connexion.commandes()).toHaveLength(1);
    expect(connexion.commandes()[0]).not.toHaveProperty("au_nom_de");
  });

  it("les messages se ferment au retour au sélecteur", async () => {
    const { panneau, racine } = await ecran();
    (racine.querySelector(`[data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliserFaux(panneau);
    panneau.notifier({ titre: "Erreur", texte: "Message de l'enfant précédent" });
    await stabiliserFaux(panneau);
    expect(racine.querySelector(".notification")).not.toBeNull();
    bouton(racine, "Ce n'est pas moi")?.click();
    await stabiliserFaux(panneau);
    expect(racine.querySelector(".qui-es-tu")).not.toBeNull();
    expect(racine.querySelector(".notification")).toBeNull();
  });

  it("détacher le panneau coupe les minuteries des messages", async () => {
    const { panneau } = await ecran();
    panneau.notifier({ titre: "Erreur", texte: "x" });
    panneau.notifier({ titre: "Erreur", texte: "y" });
    await stabiliserFaux(panneau);
    panneau.remove();
    expect(vi.getTimerCount()).toBe(0);
    expect(panneau["_notifications"]).toEqual([]);
  });
});
