// CA12 à CA14 : glisser-déposer, déplacement optimiste, refus et annulation.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Ticket } from "../src/api/types.ts";
import { appliquerSurcouches, GestionDeplacements } from "../src/etat/deplacements.ts";
import { vueGlobale, vueGroupe } from "../src/etat/vues.ts";
import { ENFANT_1, ENFANT_2, instantane, MOI_ENFANT, MOI_PARENT, ticket } from "./outils/donnees.ts";
import { PERTE_CONNEXION, PERTE_CONNEXION_BRUTE } from "./outils/fausse-connexion.ts";
import { glisserSouris, placerTableau, pointeur } from "./outils/glisser.ts";
import { carte, monterPanneau, nettoyer, stabiliser, stabiliserFaux, texte } from "./outils/monter.ts";

afterEach(() => {
  nettoyer();
  vi.useRealTimers();
});

async function tableau(tickets: Ticket[], moi = MOI_PARENT) {
  const monte = await monterPanneau({ instantane: instantane({ moi, tickets }) });
  monte.panneau["_vue"] = vueGlobale();
  await stabiliser(monte.panneau);
  const centres = placerTableau(monte.racine);
  return { ...monte, centres };
}

const colonneDe = (racine: ShadowRoot, id: string) =>
  carte(racine, id)?.closest("section")?.getAttribute("aria-label");

describe("glisser-déposer à la souris", () => {
  it("dépôt : surcouche optimiste, commande avec version et ordre, puis réussite", async () => {
    const a = ticket({ id: "a", statut: "a_faire", ordre: 1, version: 3 });
    const x = ticket({ id: "x", statut: "en_cours", ordre: 10 });
    const y = ticket({ id: "y", statut: "en_cours", ordre: 20 });
    const { panneau, racine, connexion, centres } = await tableau([a, x, y]);
    // Entre x (y 50-110, milieu 80) et y (milieu 160).
    const depart = { x: 90, y: 80 };
    const cible = { x: centres[":en_cours"].x, y: 120 };
    glisserSouris(carte(racine, "a") as HTMLElement, depart, cible);
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([
      { type: "kanban_familial/ticket/deplacer", ticket_id: "a", version: 3, statut: "en_cours", ordre: 15 },
    ]);
    // Surcouche : la carte est déjà dans En cours, en cours d'envoi.
    expect(colonneDe(racine, "a")).toBe("En cours");
    expect(carte(racine, "a")?.classList.contains("envoi")).toBe(true);
    connexion.resoudre({ ticket: { ...a, statut: "en_cours", ordre: 15, version: 4 } });
    await stabiliser(panneau);
    expect(colonneDe(racine, "a")).toBe("En cours");
    expect(carte(racine, "a")?.classList.contains("envoi")).toBe(false);
    expect(panneau["_etat"]?.tickets.get("a")?.version).toBe(4);
  });

  it("zone vide : ordre omis", async () => {
    const a = ticket({ id: "a", statut: "a_faire" });
    const { panneau, racine, connexion, centres } = await tableau([a]);
    glisserSouris(carte(racine, "a") as HTMLElement, { x: 290, y: 80 }, centres[":fait"]);
    await stabiliser(panneau);
    expect(connexion.commandes()[0]).toEqual({
      type: "kanban_familial/ticket/deplacer",
      ticket_id: "a",
      version: 1,
      statut: "fait",
    });
  });

  it("dépôt à la même place : aucune commande", async () => {
    const a = ticket({ id: "a", statut: "a_faire", ordre: 1 });
    const b = ticket({ id: "b", statut: "a_faire", ordre: 2 });
    const { panneau, racine, connexion } = await tableau([a, b]);
    glisserSouris(carte(racine, "a") as HTMLElement, { x: 290, y: 80 }, { x: 290, y: 60 });
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([]);
    // Réordonner après b : une commande, même statut.
    glisserSouris(carte(racine, "a") as HTMLElement, { x: 290, y: 80 }, { x: 290, y: 300 });
    await stabiliser(panneau);
    expect(connexion.commandes()[0]).toMatchObject({ statut: "a_faire", ordre: 3 });
  });

  it("Échap annule le glissement sans commande", async () => {
    const a = ticket({ id: "a", statut: "a_faire" });
    const { panneau, racine, connexion, centres } = await tableau([a]);
    const el = carte(racine, "a") as HTMLElement;
    el.dispatchEvent(pointeur("pointerdown", 290, 80));
    window.dispatchEvent(pointeur("pointermove", 320, 90));
    window.dispatchEvent(pointeur("pointermove", centres[":fait"].x, 300));
    await stabiliser(panneau);
    expect(panneau["_glisse"]?.cible?.zoneId).toBe(":fait");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    window.dispatchEvent(pointeur("pointerup", centres[":fait"].x, 300));
    await stabiliser(panneau);
    expect(panneau["_glisse"]).toBeNull();
    expect(connexion.commandes()).toEqual([]);
    expect(colonneDe(racine, "a")).toBe("À faire");
  });

  it("zone interdite (enfant vers Idées) : la carte revient sans commande", async () => {
    const a = ticket({ id: "a", statut: "a_faire", assignes: [ENFANT_1] });
    const { panneau, racine, connexion, centres } = await tableau([a], MOI_ENFANT);
    const el = carte(racine, "a") as HTMLElement;
    el.dispatchEvent(pointeur("pointerdown", 290, 80));
    window.dispatchEvent(pointeur("pointermove", 300, 100));
    await stabiliser(panneau);
    // La zone Idées est grisée pendant le glissement.
    expect(racine.querySelector('section[aria-label="Idées"]')?.classList.contains("interdite")).toBe(true);
    window.dispatchEvent(pointeur("pointermove", centres[":idee"].x, 300));
    window.dispatchEvent(pointeur("pointerup", centres[":idee"].x, 300));
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([]);
    expect(colonneDe(racine, "a")).toBe("À faire");
  });

  it("dépôt dans un autre couloir : la carte revient sans commande (CL9)", async () => {
    const a = ticket({ id: "a", statut: "a_faire", assignes: [ENFANT_1] });
    const b = ticket({ id: "b", statut: "a_faire", assignes: [ENFANT_2] });
    const monte = await monterPanneau({ instantane: instantane({ tickets: [a, b] }) });
    monte.panneau["_vue"] = vueGroupe("enfants");
    await stabiliser(monte.panneau);
    const centres = placerTableau(monte.racine);
    const zoneAutre = `membre:${ENFANT_2}:en_cours`;
    const zoneSienne = `membre:${ENFANT_1}:en_cours`;
    const el = carte(monte.racine, "a") as HTMLElement;
    const r = el.getBoundingClientRect();
    glisserSouris(el, { x: r.left + 5, y: r.top + 5 }, centres[zoneAutre]);
    await stabiliser(monte.panneau);
    expect(monte.connexion.commandes()).toEqual([]);
    glisserSouris(el, { x: r.left + 5, y: r.top + 5 }, centres[zoneSienne]);
    await stabiliser(monte.panneau);
    expect(monte.connexion.commandes()[0]).toMatchObject({ ticket_id: "a", statut: "en_cours" });
  });
});

describe("glisser-déposer au doigt", () => {
  it("appui long de 300 ms, puis dépôt", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    const a = ticket({ id: "a", statut: "a_faire" });
    const monte = await monterPanneau({ instantane: instantane({ tickets: [a] }), fauxTemps: true });
    monte.panneau["_vue"] = vueGlobale();
    await stabiliserFaux(monte.panneau);
    const centres = placerTableau(monte.racine);
    const el = carte(monte.racine, "a") as HTMLElement;
    el.dispatchEvent(pointeur("pointerdown", 290, 80, { pointerType: "touch" }));
    vi.advanceTimersByTime(299);
    expect(monte.panneau["_glisse"]).toBeNull();
    vi.advanceTimersByTime(1);
    expect(monte.panneau["_glisse"]?.ticketId).toBe("a");
    // Le défilement du geste est bloqué une fois le glissement lancé.
    const toucher = new Event("touchmove", { cancelable: true, bubbles: true, composed: true });
    el.dispatchEvent(toucher);
    expect(toucher.defaultPrevented).toBe(true);
    window.dispatchEvent(pointeur("pointermove", centres[":fait"].x, 300, { pointerType: "touch" }));
    window.dispatchEvent(pointeur("pointerup", centres[":fait"].x, 300, { pointerType: "touch" }));
    await stabiliserFaux(monte.panneau);
    expect(monte.connexion.commandes()[0]).toMatchObject({ ticket_id: "a", statut: "fait" });
  });

  it("un mouvement avant 300 ms laisse défiler la page", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    const a = ticket({ id: "a", statut: "a_faire" });
    const monte = await monterPanneau({ instantane: instantane({ tickets: [a] }), fauxTemps: true });
    monte.panneau["_vue"] = vueGlobale();
    await stabiliserFaux(monte.panneau);
    placerTableau(monte.racine);
    const el = carte(monte.racine, "a") as HTMLElement;
    el.dispatchEvent(pointeur("pointerdown", 290, 80, { pointerType: "touch" }));
    window.dispatchEvent(pointeur("pointermove", 290, 120, { pointerType: "touch" }));
    const toucher = new Event("touchmove", { cancelable: true, bubbles: true, composed: true });
    el.dispatchEvent(toucher);
    expect(toucher.defaultPrevented).toBe(false);
    vi.advanceTimersByTime(400);
    expect(monte.panneau["_glisse"]).toBeNull();
    window.dispatchEvent(pointeur("pointerup", 800, 300, { pointerType: "touch" }));
    await stabiliserFaux(monte.panneau);
    expect(monte.connexion.commandes()).toEqual([]);
  });

  it("un tap ouvre la fiche (parent, P1-d)", async () => {
    const a = ticket({ id: "a", statut: "a_faire", titre: "Tap" });
    const { panneau, racine } = await tableau([a]);
    const el = carte(racine, "a") as HTMLElement;
    el.dispatchEvent(pointeur("pointerdown", 290, 80, { pointerType: "touch" }));
    window.dispatchEvent(pointeur("pointerup", 291, 81, { pointerType: "touch" }));
    await stabiliser(panneau);
    expect((racine.querySelector("kf-fiche input[name=titre]") as HTMLInputElement).value).toBe("Tap");
  });
});

describe("refus du serveur (CA14)", () => {
  const cas: [string, unknown, string, string][] = [
    ["unauthorized", { code: "unauthorized", message: "Un enfant ne peut déplacer que ses propres tickets." }, "Action refusée", "Un enfant ne peut déplacer que ses propres tickets."],
    ["limite_en_cours", { code: "limite_en_cours", message: "Limite atteinte : 3 tickets en cours au maximum." }, "Limite atteinte", "Limite atteinte : 3 tickets en cours au maximum."],
    ["version_conflict", { code: "version_conflict", message: "Ce ticket a été modifié entre-temps (version 4, vous aviez la 3)." }, "Ticket modifié ailleurs", "Ce ticket vient d'être modifié sur un autre écran. Il a été remis à jour : recommencez si besoin."],
    ["conflict", { code: "conflict", message: "Ce ticket a déjà été pris." }, "Action impossible", "Ce ticket a déjà été pris."],
    ["invalid_format", { code: "invalid_format", message: "Message mal formé : statut (valeur hors liste)." }, "Action refusée", "Message mal formé : statut (valeur hors liste)."],
    ["not_found", { code: "not_found", message: "ticket introuvable : a" }, "Introuvable", "ticket introuvable : a"],
    ["not_loaded", { code: "not_loaded", message: "Le Kanban familial n'est pas chargé." }, "Kanban indisponible", "Le Kanban familial n'est pas chargé dans Home Assistant."],
    ["connexion perdue (3)", PERTE_CONNEXION, "Connexion perdue", "Le déplacement n'a pas été enregistré."],
    ["connexion perdue (3 brut)", PERTE_CONNEXION_BRUTE, "Connexion perdue", "Le déplacement n'a pas été enregistré."],
    ["autre", { code: "home_assistant_error", message: "Boum" }, "Erreur", "Boum"],
    ["autre sans message", {}, "Erreur", "Erreur inattendue."],
  ];

  it.each(cas)("%s : la carte revient et un message s'affiche", async (_nom, erreur, titre, contenu) => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const a = ticket({ id: "a", statut: "a_faire" });
    const { panneau, racine, connexion, centres } = await tableau([a]);
    glisserSouris(carte(racine, "a") as HTMLElement, { x: 290, y: 80 }, centres[":en_cours"]);
    await stabiliser(panneau);
    expect(colonneDe(racine, "a")).toBe("En cours");
    connexion.rejeter(erreur);
    await stabiliser(panneau);
    expect(colonneDe(racine, "a")).toBe("À faire");
    const message = racine.querySelector(".notification");
    expect(texte(message?.querySelector("strong"))).toBe(titre);
    expect(texte(message)).toContain(contenu);
    expect(racine.querySelector(".notifications")?.getAttribute("role")).toBe("alert");
    // Aucune commande n'est relancée d'elle-même, et le message s'efface après 8 s.
    vi.advanceTimersByTime(8000);
    await stabiliser(panneau);
    expect(connexion.commandes()).toHaveLength(1);
    expect(racine.querySelector(".notification")).toBeNull();
  });

  it("la carte revient à la position de l'état serveur, qui a pu changer", async () => {
    const a = ticket({ id: "a", statut: "a_faire", version: 1 });
    const { panneau, racine, connexion, centres } = await tableau([a]);
    glisserSouris(carte(racine, "a") as HTMLElement, { x: 290, y: 80 }, centres[":en_cours"]);
    await stabiliser(panneau);
    // Un autre écran a mis le ticket en attente entre-temps.
    connexion.emettreChangements([
      { collection: "ticket", action: "modifie", id: "a", objet: { ...a, statut: "en_attente", version: 2, attente: { motif: "x", relance_le: null } } },
    ]);
    connexion.rejeter({ code: "version_conflict", message: "x" });
    await stabiliser(panneau);
    expect(colonneDe(racine, "a")).toBe("En attente");
  });

  it("le bouton Fermer retire le message", async () => {
    const a = ticket({ id: "a", statut: "a_faire" });
    const { panneau, racine, connexion, centres } = await tableau([a]);
    glisserSouris(carte(racine, "a") as HTMLElement, { x: 290, y: 80 }, centres[":en_cours"]);
    await stabiliser(panneau);
    connexion.rejeter({ code: "unauthorized", message: "Non." });
    await stabiliser(panneau);
    (racine.querySelector(".notification button") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(racine.querySelector(".notification")).toBeNull();
  });
});

describe("motif d'attente au dépôt (CA13)", () => {
  it("le dialogue s'ouvre ; Annuler n'envoie rien ; Valider envoie attente", async () => {
    const a = ticket({ id: "a", statut: "a_faire", titre: "Fuite" });
    const { panneau, racine, connexion, centres } = await tableau([a]);
    glisserSouris(carte(racine, "a") as HTMLElement, { x: 290, y: 80 }, centres[":en_attente"]);
    await stabiliser(panneau);
    const dialogue = racine.querySelector("kf-dialogue-attente dialog") as HTMLDialogElement;
    expect(dialogue.hasAttribute("open")).toBe(true);
    expect(texte(dialogue.querySelector("h2"))).toBe("Mettre en attente : Fuite");
    expect(connexion.commandes()).toEqual([]);
    expect(colonneDe(racine, "a")).toBe("À faire");
    // Annuler.
    (dialogue.querySelector("button[type=button]") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-dialogue-attente")).toBeNull();
    expect(connexion.commandes()).toEqual([]);
    // De nouveau, puis valider.
    glisserSouris(carte(racine, "a") as HTMLElement, { x: 290, y: 80 }, centres[":en_attente"]);
    await stabiliser(panneau);
    const d2 = racine.querySelector("kf-dialogue-attente") as HTMLElement;
    const motif = d2.querySelector("input[name=motif]") as HTMLInputElement;
    motif.value = "  Plombier le 4 déc.  ";
    motif.dispatchEvent(new Event("input"));
    const relance = d2.querySelector("input[name=relance]") as HTMLInputElement;
    relance.value = "2099-12-04";
    relance.dispatchEvent(new Event("input"));
    await stabiliser(panneau);
    d2.querySelector("form")?.dispatchEvent(new Event("submit", { cancelable: true }));
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([
      {
        type: "kanban_familial/ticket/deplacer",
        ticket_id: "a",
        version: 1,
        statut: "en_attente",
        attente: { motif: "Plombier le 4 déc.", relance_le: "2099-12-04" },
      },
    ]);
    expect(colonneDe(racine, "a")).toBe("En attente");
  });
});

describe("glissement annulé si le ticket change (CA15, CL4)", () => {
  it("version changée pendant le geste : retour et message", async () => {
    const a = ticket({ id: "a", statut: "a_faire" });
    const { panneau, racine, connexion, centres } = await tableau([a]);
    const el = carte(racine, "a") as HTMLElement;
    el.dispatchEvent(pointeur("pointerdown", 290, 80));
    window.dispatchEvent(pointeur("pointermove", 320, 100));
    await stabiliser(panneau);
    expect(panneau["_glisse"]).not.toBeNull();
    connexion.emettreChangements([
      { collection: "ticket", action: "modifie", id: "a", objet: { ...a, titre: "Renommé", version: 2 } },
    ]);
    await stabiliser(panneau);
    expect(panneau["_glisse"]).toBeNull();
    expect(texte(racine.querySelector(".notification"))).toContain(
      "Ce ticket vient d'être modifié sur un autre écran.",
    );
    window.dispatchEvent(pointeur("pointerup", centres[":fait"].x, 300));
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([]);
  });
});

describe("gestion des déplacements (unité)", () => {
  it("surcouche appliquée puis retirée, refus notifié", async () => {
    let rejeter: (e: unknown) => void = () => undefined;
    const notifier = vi.fn();
    const g = new GestionDeplacements(
      () => new Promise((_r, j) => (rejeter = j)),
      notifier,
      () => undefined,
    );
    const t = ticket({ id: "z", statut: "a_faire", ordre: 1 });
    const p = g.deplacer({ ticket: t, statut: "fait", ordre: 7 });
    expect(appliquerSurcouches(new Map([["z", t]]), g.surcouches).get("z")).toMatchObject({ statut: "fait", ordre: 7 });
    expect(g.enEnvoi.has("z")).toBe(true);
    // Un second envoi pendant le premier est refusé (CL19).
    expect(await g.deplacer({ ticket: t, statut: "en_cours" })).toBe(false);
    rejeter({ code: "unauthorized", message: "Non." });
    expect(await p).toBe(false);
    expect(g.surcouches.size).toBe(0);
    // P3-b : l'erreur brute suit le message (refus doux en mode enfants).
    expect(notifier).toHaveBeenCalledWith(
      expect.objectContaining({ titre: "Action refusée", texte: "Non." }),
      { code: "unauthorized", message: "Non." },
    );
  });
});

describe("glisser-déposer (relecture, tour 1)", () => {
  it("touchmove non passif posé sur l'hôte dès le montage, retiré au détachement ; touchstart reste passif", async () => {
    const ajouts = vi.spyOn(HTMLElement.prototype, "addEventListener");
    const retraits = vi.spyOn(HTMLElement.prototype, "removeEventListener");
    const { panneau } = await monterPanneau({ instantane: instantane() });
    const surHote = (espion: typeof ajouts, type: string) =>
      espion.mock.calls.filter(
        (appel, i) => espion.mock.contexts[i] === panneau && appel[0] === type,
      );
    const nonPassifs = (type: string) =>
      surHote(ajouts, type).filter((appel) => typeof appel[2] === "object" && appel[2]?.passive === false);
    expect(nonPassifs("touchmove")).toHaveLength(1);
    // Relecture, tour 2 : aucun touchstart non passif (inutile, et il
    // retarderait le défilement).
    expect(nonPassifs("touchstart")).toHaveLength(0);
    panneau.remove();
    const ecouteur = nonPassifs("touchmove")[0]?.[1];
    expect(surHote(retraits, "touchmove").some((appel) => appel[1] === ecouteur)).toBe(true);
    ajouts.mockRestore();
    retraits.mockRestore();
  });

  it("hors glissement, le toucher garde son défilement (aucun preventDefault)", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    const a = ticket({ id: "a", statut: "a_faire" });
    const monte = await monterPanneau({ instantane: instantane({ tickets: [a] }), fauxTemps: true });
    monte.panneau["_vue"] = vueGlobale();
    await stabiliserFaux(monte.panneau);
    placerTableau(monte.racine);
    const el = carte(monte.racine, "a") as HTMLElement;
    for (const type of ["touchstart", "touchmove"]) {
      const e = new Event(type, { cancelable: true, bubbles: true, composed: true });
      el.dispatchEvent(e);
      expect(e.defaultPrevented, type).toBe(false);
    }
    // Pendant l'appui (avant 300 ms) non plus.
    el.dispatchEvent(pointeur("pointerdown", 290, 80, { pointerType: "touch" }));
    const pendant = new Event("touchmove", { cancelable: true, bubbles: true, composed: true });
    el.dispatchEvent(pendant);
    expect(pendant.defaultPrevented).toBe(false);
    vi.advanceTimersByTime(300);
    const glisse = new Event("touchmove", { cancelable: true, bubbles: true, composed: true });
    el.dispatchEvent(glisse);
    expect(glisse.defaultPrevented).toBe(true);
    window.dispatchEvent(pointeur("pointercancel", 290, 80, { pointerType: "touch" }));
    const apres = new Event("touchmove", { cancelable: true, bubbles: true, composed: true });
    el.dispatchEvent(apres);
    expect(apres.defaultPrevented).toBe(false);
  });

  it("réordonner à la souris : le clic qui suit le dépôt n'ouvre pas l'aperçu", async () => {
    const a = ticket({ id: "a", statut: "a_faire", ordre: 1 });
    const b = ticket({ id: "b", statut: "a_faire", ordre: 2 });
    const { panneau, racine, connexion } = await tableau([a, b]);
    glisserSouris(carte(racine, "a") as HTMLElement, { x: 290, y: 80 }, { x: 290, y: 300 });
    await stabiliser(panneau);
    expect(connexion.commandes()).toHaveLength(1);
    // La carte est en cours d'envoi (plus de data-glisser) : Chromium lui envoie le click.
    const el = carte(racine, "a") as HTMLElement;
    expect(el.hasAttribute("data-glisser")).toBe(false);
    el.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true, cancelable: true }));
    await stabiliser(panneau);
    expect(racine.querySelector("kf-apercu")).toBeNull();
  });

  it("un clic simple, sans glissement, ouvre toujours la fiche (y compris juste après un dépôt)", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const a = ticket({ id: "a", statut: "a_faire", ordre: 1, titre: "Premier" });
    const b = ticket({ id: "b", statut: "a_faire", ordre: 2, titre: "Second" });
    const { panneau, racine } = await tableau([a, b]);
    glisserSouris(carte(racine, "a") as HTMLElement, { x: 290, y: 80 }, { x: 290, y: 300 });
    await stabiliser(panneau);
    // Le clic ignoré l'est pour une durée bornée.
    vi.advanceTimersByTime(1000);
    const el = carte(racine, "b") as HTMLElement;
    el.dispatchEvent(pointeur("pointerdown", 290, 140));
    window.dispatchEvent(pointeur("pointerup", 290, 140));
    el.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true, cancelable: true }));
    await stabiliser(panneau);
    // P1-d : un parent ouvre la fiche en édition.
    expect((racine.querySelector("kf-fiche input[name=titre]") as HTMLInputElement).value).toBe("Second");
  });

  it("survol : l'état du glissement ne change que si la cible change", async () => {
    const a = ticket({ id: "a", statut: "a_faire" });
    const { panneau, racine, centres } = await tableau([a]);
    const el = carte(racine, "a") as HTMLElement;
    el.dispatchEvent(pointeur("pointerdown", 290, 80));
    window.dispatchEvent(pointeur("pointermove", centres[":fait"].x, 300));
    await stabiliser(panneau);
    const avant = panneau["_glisse"];
    expect(avant?.cible?.zoneId).toBe(":fait");
    window.dispatchEvent(pointeur("pointermove", centres[":fait"].x + 2, 302));
    expect(panneau["_glisse"]).toBe(avant);
    window.dispatchEvent(pointeur("pointermove", centres[":en_cours"].x, 300));
    expect(panneau["_glisse"]).not.toBe(avant);
    expect(panneau["_glisse"]?.cible?.zoneId).toBe(":en_cours");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  });
});
