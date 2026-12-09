// CA24 et CA15 (P3-g) : mode enfants et carte murale. Étoile en attente,
// « Papa ou maman va vérifier », « à refaire » avec le mot et l'avatar du
// parent, « +N » à côté de la tirelire et du couloir, félicitation
// d'attente, aucun bouton de validation, drapeau mode_enfants envoyé.
import { afterEach, describe, expect, it } from "vitest";
import type { Membre, Ticket } from "../src/api/types.ts";
import { ENFANT_1, ENFANT_2, instantane, membres, MOI_ECRAN, MOI_PARENT, PARENT_A, ticket } from "./outils/donnees.ts";
import { carteEnfant, monterEnfants } from "./outils/enfants.ts";
import { compte } from "./outils/etoiles.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { bouton, monterPanneau, nettoyer, stabiliser, texte } from "./outils/monter.ts";
import { monterCarte } from "./outils/monter-carte.ts";

afterEach(nettoyer);

const DEPUIS = new Date(Date.now() - 60_000).toISOString();

function soumis(): Membre[] {
  return membres().map((m) => (m.id === ENFANT_1 ? { ...m, coups_de_main_a_verifier: true } : m));
}

const attend = (champs: Partial<Ticket> = {}): Ticket =>
  ticket({
    id: "table",
    titre: "Mettre la table",
    statut: "fait",
    nature: "coup_de_main",
    assignes: [ENFANT_1],
    fait_le: DEPUIS,
    verification: { etat: "a_verifier", id: "v1", enfants: [ENFANT_1], depuis: DEPUIS },
    ...champs,
  });

const aRefaire = (mot: string | null = "Il manque les verres"): Ticket =>
  ticket({
    id: "linge",
    titre: "Ranger son linge",
    statut: "a_faire",
    nature: "coup_de_main",
    assignes: [ENFANT_1],
    verification: { etat: "refusee", par: PARENT_A, le: DEPUIS, mot },
  });

const tickets = () => [attend(), attend({ id: "verres", titre: "Ranger les verres" }), aRefaire()];

describe("tableau des enfants (CA24)", () => {
  it("carte en attente : étoile grise et « Papa ou maman va vérifier »", async () => {
    const { racine } = await monterEnfants({ enfant: ENFANT_1, membres: soumis(), tickets: tickets() });
    const c = carteEnfant(racine, "table", ENFANT_1) as HTMLElement;
    expect(c.classList.contains("en-attente-verif")).toBe(true);
    const coin = c.querySelector(".coin-etoile.attente") as HTMLElement;
    expect(coin.getAttribute("aria-label")).toBe("Étoile en attente : un parent va vérifier");
    expect(coin.querySelector(".etoile-attente-svg")).not.toBeNull();
    expect(texte(c.querySelector(".boite-attente"))).toBe("Papa ou maman va vérifier");
    expect(c.querySelector("button")).toBeNull();
  });

  it("carte « à refaire » : badge, mot et avatar du parent, et le bouton habituel", async () => {
    const { racine } = await monterEnfants({ enfant: ENFANT_1, membres: soumis(), tickets: tickets() });
    const c = carteEnfant(racine, "linge", ENFANT_1) as HTMLElement;
    expect(c.classList.contains("a-refaire")).toBe(true);
    expect(texte(c.querySelector(".puce-enfant.a-refaire"))).toBe("à refaire");
    const mot = c.querySelector(".mot-parent") as HTMLElement;
    expect(mot.getAttribute("role")).toBe("note");
    expect(mot.getAttribute("aria-label")).toBe("Mot de Parent A : Il manque les verres");
    expect(mot.querySelector("kf-avatar")).not.toBeNull();
    expect(texte(c.querySelector(".action-enfant"))).toBe("Je m'y mets");
  });

  it("« +N » à côté de la tirelire et dans la tête du couloir ; rien à 0", async () => {
    const { racine } = await monterEnfants({ enfant: ENFANT_1, membres: soumis(), tickets: tickets() });
    const tirelire = racine.querySelector(".tirelire .pastille-attente") as HTMLElement;
    expect(texte(tirelire)).toBe("+2");
    expect(tirelire.getAttribute("aria-label")).toBe("2 étoiles en attente : papa ou maman va vérifier");
    const couloir = racine.querySelector(`.couloir-enfant[data-membre="${ENFANT_1}"] .tete-couloir-enfant .pastille-attente`);
    expect(texte(couloir)).toBe("+2");
    expect(racine.querySelector(`.couloir-enfant[data-membre="${ENFANT_2}"] .pastille-attente`)).toBeNull();
  });

  it("une seule étoile en attente : « 1 étoile en attente »", async () => {
    const { racine } = await monterEnfants({ enfant: ENFANT_1, membres: soumis(), tickets: [attend()] });
    expect(racine.querySelector(".tirelire .pastille-attente")?.getAttribute("aria-label")).toBe(
      "1 étoile en attente : papa ou maman va vérifier",
    );
  });

  it("« Fini ! » envoie mode_enfants ; l'étoile attend : « Bravo ! Papa ou maman va vérifier »", async () => {
    const enCours = ticket({ id: "c", titre: "Couverts", statut: "en_cours", nature: "coup_de_main", assignes: [ENFANT_1] });
    const monte = await monterEnfants({ enfant: ENFANT_1, membres: soumis(), tickets: [enCours] });
    (carteEnfant(monte.racine, "c")?.querySelector(".action-enfant") as HTMLButtonElement).click();
    await stabiliser(monte.panneau);
    expect(monte.connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/ticket/deplacer",
      ticket_id: "c",
      version: 1,
      statut: "fait",
      au_nom_de: ENFANT_1,
      mode_enfants: true,
    });
    const fait = attend({ id: "c", titre: "Couverts", version: 2 });
    monte.connexion.emettreChangements([{ collection: "ticket", action: "modifie", id: "c", objet: fait }]);
    monte.connexion.resoudre({ ticket: fait });
    await stabiliser(monte.panneau);
    const bulle = monte.racine.querySelector(`.couloir-enfant[data-membre="${ENFANT_1}"] .felicitation`) as HTMLElement;
    expect(texte(bulle)).toBe("Bravo ! Papa ou maman va vérifier");
    expect(bulle.classList.contains("attente")).toBe(true);
  });

  it("parent en mode enfants : mode_enfants envoyé, aucune liste ni bouton « À vérifier »", async () => {
    const enCours = ticket({ id: "c", statut: "en_cours", nature: "coup_de_main", assignes: [ENFANT_1] });
    const monte = await monterPanneau({
      instantane: { ...instantane({ moi: MOI_PARENT, membres: soumis(), tickets: [enCours, attend()] }), etoiles: { [ENFANT_1]: compte(ENFANT_1) } },
      modeEnfants: "allume",
    });
    expect(monte.racine.querySelector("kf-entete .a-verifier-entete")).toBeNull();
    (carteEnfant(monte.racine, "c", ENFANT_1)?.querySelector(".action-enfant") as HTMLButtonElement).click();
    await stabiliser(monte.panneau);
    expect(monte.connexion.commandes().at(-1)).toMatchObject({ statut: "fait", mode_enfants: true });
    expect(monte.connexion.commandes().at(-1)).not.toHaveProperty("au_nom_de");
  });

  it("hors mode enfants, un parent n'envoie pas le drapeau", async () => {
    const monte = await monterPanneau({
      instantane: instantane({ moi: MOI_PARENT, membres: soumis(), tickets: [ticket({ id: "c", statut: "en_cours", assignes: [ENFANT_1] })] }),
    });
    monte.panneau["_agir"]({ type: "deplacer", ticketId: "c", statut: "fait" });
    await stabiliser(monte.panneau);
    expect(monte.connexion.commandes().at(-1)).not.toHaveProperty("mode_enfants");
  });

  it("aucune action « verifier » n'est envoyée depuis le mode enfants", async () => {
    const monte = await monterPanneau({
      instantane: instantane({ moi: MOI_PARENT, membres: soumis(), tickets: [attend()] }),
      modeEnfants: "allume",
    });
    monte.panneau["_agir"]({ type: "verifier", ticketId: "table", decision: "valider" });
    await stabiliser(monte.panneau);
    expect(monte.connexion.commandes().filter((c) => c.type === "kanban_familial/ticket/verifier")).toEqual([]);
  });
});

describe("parent en mode enfants : l'aperçu, jamais la fiche (relecture, I1)", () => {
  const enCours = () =>
    ticket({ id: "c", titre: "Vider le lave-vaisselle", statut: "en_cours", nature: "coup_de_main", assignes: [ENFANT_1] });

  async function monterParent(options: { modeEnfants?: "allume" | "eteint"; connexion?: FausseConnexion } = {}) {
    return monterPanneau({
      ...(options.connexion ? { connexion: options.connexion } : {}),
      instantane: { ...instantane({ moi: MOI_PARENT, membres: soumis(), tickets: [enCours()] }), etoiles: { [ENFANT_1]: compte(ENFANT_1) } },
      modeEnfants: options.modeEnfants ?? "allume",
    });
  }

  it("toucher une carte du tableau des enfants ouvre l'aperçu, pas la fiche d'édition", async () => {
    const monte = await monterParent();
    carteEnfant(monte.racine, "c", ENFANT_1)?.click();
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector("kf-apercu")).not.toBeNull();
    expect(monte.racine.querySelector("kf-fiche")).toBeNull();
  });

  it("au clavier (Entrée) : l'aperçu aussi", async () => {
    const monte = await monterParent();
    const carte = carteEnfant(monte.racine, "c", ENFANT_1) as HTMLElement;
    carte.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector("kf-apercu")).not.toBeNull();
    expect(monte.racine.querySelector("kf-fiche")).toBeNull();
  });

  it("« Déplacer vers Fait » de l'aperçu envoie mode_enfants", async () => {
    const monte = await monterParent();
    monte.panneau._ouvrirTicket("c");
    await stabiliser(monte.panneau);
    const fait = monte.racine.querySelector('kf-apercu .deplacer-vers [data-statut="fait"]') as HTMLButtonElement;
    fait.click();
    await stabiliser(monte.panneau);
    expect(monte.connexion.commandes().at(-1)).toMatchObject({
      type: "kanban_familial/ticket/deplacer",
      statut: "fait",
      mode_enfants: true,
    });
    expect(monte.connexion.commandes().some((c) => c.type === "kanban_familial/ticket/modifier")).toBe(false);
  });

  it("le lien /ticket/<id>/modifier ouvre l'aperçu en mode enfants", async () => {
    const connexion = new FausseConnexion();
    const monte = await monterPanneau({ connexion, modeEnfants: "allume" });
    monte.panneau.route = { prefix: "/kanban-familial", path: "/ticket/c/modifier" };
    connexion.emettreInstantane(instantane({ moi: MOI_PARENT, membres: soumis(), tickets: [enCours()] }));
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector("kf-apercu")).not.toBeNull();
    expect(monte.racine.querySelector("kf-fiche")).toBeNull();
  });

  it("hors mode enfants, le même toucher ouvre toujours la fiche du parent", async () => {
    const monte = await monterParent({ modeEnfants: "eteint" });
    monte.panneau._ouvrirTicket("c");
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector("kf-fiche")).not.toBeNull();
    expect(monte.racine.querySelector("kf-apercu")).toBeNull();
  });
});

describe("carte murale (CA24, CA15)", () => {
  async function tablette(disposition: "un_enfant" | "couloirs" = "un_enfant") {
    return monterCarte({
      instantane: {
        ...instantane({ moi: MOI_ECRAN, membres: soumis(), tickets: tickets() }),
        etoiles: { [ENFANT_1]: compte(ENFANT_1), [ENFANT_2]: compte(ENFANT_2) },
      },
      enfant: ENFANT_1,
      config: { disposition_enfants: disposition },
    });
  }

  it("un enfant à la fois : « +N », étoile en attente dans « Fini », « à refaire » et le mot ; aucun bouton de validation", async () => {
    const { racine } = await tablette();
    expect(texte(racine.querySelector(".tete-un-enfant .pastille-attente"))).toBe("+2");
    const fini = racine.querySelector('.fini-un-enfant[data-ticket="table"] .coin-etoile.attente') as HTMLElement;
    expect(fini.getAttribute("aria-label")).toBe("Étoile en attente : un parent va vérifier");
    const ligne = racine.querySelector('.mes-taches-un-enfant [data-ticket="linge"]') as HTMLElement;
    expect(texte(ligne.querySelector(".puce-enfant.a-refaire"))).toBe("à refaire");
    expect(texte(ligne.querySelector(".mot-parent .bulle-mot"))).toBe("Il manque les verres");
    expect(bouton(racine, "Valider")).toBeUndefined();
    expect(bouton(racine, "Pas encore")).toBeUndefined();
    expect(racine.querySelector(".a-verifier-entete")).toBeNull();
  });

  it("couloirs : la boîte « Papa ou maman va vérifier », sans bouton de validation", async () => {
    const { racine } = await tablette("couloirs");
    expect(texte(carteEnfant(racine, "table", ENFANT_1)?.querySelector(".boite-attente"))).toBe("Papa ou maman va vérifier");
    expect(bouton(racine, "Valider")).toBeUndefined();
  });

  it("« Fini ! » sur la tablette envoie mode_enfants", async () => {
    const { carte, racine, connexion } = await monterCarte({
      moi: MOI_ECRAN,
      tickets: [ticket({ id: "c", titre: "Couverts", statut: "en_cours", nature: "coup_de_main", assignes: [ENFANT_1] })],
      enfant: ENFANT_1,
    });
    (racine.querySelector('.mes-taches-un-enfant [data-ticket="c"] .action-enfant') as HTMLButtonElement).click();
    await stabiliser(carte);
    expect(connexion.commandes().at(-1)).toMatchObject({ statut: "fait", au_nom_de: ENFANT_1, mode_enfants: true });
  });
});
