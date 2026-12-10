// P3-h après le rebase sur P3-g : les envies proposées et les coups de main
// à vérifier se croisent dans la tirelire et dans le mode enfants.
// - L'étoile en attente (« +N ») ne se dépense pas : le prix le plus bas à
//   portée se mesure au disponible réel, à côté du réservé des envies.
// - Toucher une carte en mode enfants ouvre l'aperçu (P3-g) ; les écrans
//   d'envies le ferment et ne l'ouvrent jamais.
import { afterEach, describe, expect, it } from "vitest";
import type { Membre, Ticket } from "../src/api/types.ts";
import { ENFANT_1, enviesProposees, instantane, membres, MOI_PARENT, ticket } from "./outils/donnees.ts";
import { carteEnfant, monterEnfants } from "./outils/enfants.ts";
import { compte } from "./outils/etoiles.ts";
import { monterPanneau, nettoyer, stabiliser, texte } from "./outils/monter.ts";

afterEach(nettoyer);

const DEPUIS = new Date(Date.now() - 60_000).toISOString();

function soumis(): Membre[] {
  return membres().map((m) => (m.id === ENFANT_1 ? { ...m, coups_de_main_a_verifier: true } : m));
}

/** Coup de main fait, l'étoile d'Enfant 1 attend un parent. */
const attend = (): Ticket =>
  ticket({
    id: "table",
    titre: "Mettre la table",
    statut: "fait",
    nature: "coup_de_main",
    assignes: [ENFANT_1],
    fait_le: DEPUIS,
    verification: { etat: "a_verifier", id: "v1", enfants: [ENFANT_1], depuis: DEPUIS },
  });

/** Envie d'Enfant 1 demandée, 3 étoiles mises de côté. */
const demandee = (): Ticket =>
  ticket({
    id: "demande-dessert",
    titre: "Choisir le dessert",
    statut: "idee",
    nature: "obligatoire",
    assignes: [ENFANT_1],
    envie: { membre: ENFANT_1, prix: 5, etat: "reservee", proposee: "dessert" },
  });

const enCours = (): Ticket =>
  ticket({ id: "c", titre: "Vider le lave-vaisselle", statut: "en_cours", nature: "coup_de_main", assignes: [ENFANT_1] });

describe("tirelire : étoiles en attente et envies (P3-g et P3-h)", () => {
  it("« +1 » en attente et réservé coexistent ; le prix le plus bas se mesure au disponible réel", async () => {
    const { racine, panneau } = await monterEnfants({
      enfant: ENFANT_1,
      membres: soumis(),
      tickets: [attend(), demandee()],
      enviesProposees: enviesProposees(),
      etoiles: { [ENFANT_1]: compte(ENFANT_1, { disponible: 2, reserve: 5 }) },
    });
    const tirelire = racine.querySelector("kf-tirelire") as HTMLElement;
    expect(texte(tirelire.querySelector(".pastille-attente"))).toBe("+1");
    expect(texte(tirelire.querySelector(".tirelire-reserve"))).toBe("5 mises de côté");
    // L'envie la moins chère coûte 3 : avec 2 disponibles, il en manque 1,
    // même si l'étoile en attente arrivera bientôt.
    const envie = tirelire.querySelector(".bouton-envie") as HTMLButtonElement;
    expect(envie.getAttribute("aria-label")).toBe("Proposer une envie : 3 étoiles, il en manque 1");
    expect(envie.classList.contains("manque")).toBe(true);
    expect(envie.querySelectorAll(".etoile-svg.pleine")).toHaveLength(2);
    expect(envie.querySelectorAll(".etoile-svg.manquante")).toHaveLength(1);

    envie.click();
    await stabiliser(panneau);
    const ecran = racine.querySelector("kf-choix-envie") as HTMLElement;
    expect(texte(ecran.querySelector(".solde-envies"))).toBe("2");
    expect(texte(ecran.querySelector(".reserve-envies"))).toBe("5 mises de côté");
    const histoire = ecran.querySelector('.tuile-envie[data-envie="histoire"]') as HTMLElement;
    expect(histoire.classList.contains("loin")).toBe(true);
    expect(texte(histoire.querySelector(".encore-tuile"))).toBe("encore 1");
    // L'envie déjà demandée reste « Demandée », pas « en attente » de P3-g.
    const dessert = ecran.querySelector('.tuile-envie[data-envie="dessert"]') as HTMLElement;
    expect(dessert.classList.contains("demandee")).toBe(true);
  });

  it("l'étoile validée arrive : le prix devient à portée", async () => {
    const { racine, panneau, connexion } = await monterEnfants({
      enfant: ENFANT_1,
      membres: soumis(),
      tickets: [attend()],
      enviesProposees: enviesProposees(),
      etoiles: { [ENFANT_1]: compte(ENFANT_1, { disponible: 2, reserve: 0 }) },
    });
    const valide: Ticket = { ...attend(), verification: null, version: 2 };
    connexion.emettreChangements([
      { collection: "ticket", action: "modifie", id: valide.id, objet: valide },
      { collection: "etoiles", action: "modifie", id: ENFANT_1, objet: compte(ENFANT_1, { disponible: 3, reserve: 0 }) },
    ]);
    await stabiliser(panneau);
    const tirelire = racine.querySelector("kf-tirelire") as HTMLElement;
    expect(tirelire.querySelector(".pastille-attente")).toBeNull();
    const envie = tirelire.querySelector(".bouton-envie") as HTMLButtonElement;
    expect(envie.getAttribute("aria-label")).toBe("Proposer une envie : 3 étoiles");
    expect(envie.querySelectorAll(".etoile-svg.manquante")).toHaveLength(0);
  });
});

describe("mode enfants : l'aperçu d'une carte et les écrans d'envies", () => {
  it("tablette : l'aperçu ouvert se ferme à « Choisis une envie », et une envie ouvre sa confirmation, pas un aperçu", async () => {
    const { racine, panneau } = await monterEnfants({
      enfant: ENFANT_1,
      membres: soumis(),
      tickets: [enCours(), attend()],
      enviesProposees: enviesProposees(),
    });
    carteEnfant(racine, "c", ENFANT_1)?.click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-apercu")).not.toBeNull();
    panneau._ouvrirEcranEnfant({ type: "envies", membreId: ENFANT_1 });
    await stabiliser(panneau);
    expect(racine.querySelector("kf-apercu")).toBeNull();
    expect(racine.querySelector("kf-choix-envie")).not.toBeNull();
    (racine.querySelector('kf-choix-envie .tuile-envie[data-envie="histoire"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-choix-envie dialog.confirmer-envie")).not.toBeNull();
    expect(racine.querySelector("kf-apercu")).toBeNull();
    expect(racine.querySelector("kf-fiche")).toBeNull();
  });

  it("parent en mode enfants : aperçu des cartes, puis « Choisis une envie » d'un enfant en lecture", async () => {
    const monte = await monterPanneau({
      instantane: {
        ...instantane({ moi: MOI_PARENT, membres: soumis(), tickets: [enCours()], enviesProposees: enviesProposees() }),
        etoiles: { [ENFANT_1]: compte(ENFANT_1) },
      },
      modeEnfants: "allume",
    });
    carteEnfant(monte.racine, "c", ENFANT_1)?.click();
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector("kf-apercu")).not.toBeNull();
    expect(monte.racine.querySelector("kf-fiche")).toBeNull();
    monte.panneau._ouvrirEcranEnfant({ type: "envies", membreId: ENFANT_1 });
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector("kf-apercu")).toBeNull();
    const ecran = monte.racine.querySelector("kf-choix-envie") as HTMLElement;
    expect(ecran).not.toBeNull();
    (ecran.querySelector('.tuile-envie[data-envie="histoire"]') as HTMLButtonElement).click();
    await stabiliser(monte.panneau);
    // Un parent voit le même écran en lecture : toucher une envie n'ouvre rien.
    expect(monte.racine.querySelector("kf-choix-envie dialog.confirmer-envie")).toBeNull();
    expect(monte.racine.querySelector("kf-apercu")).toBeNull();
    expect(monte.connexion.commandes().some((c) => c.type === "kanban_familial/envie/proposer")).toBe(false);
  });
});
