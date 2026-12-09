// Lot P3-c, CA12 : l'écran partagé (la tablette) dans la carte murale.
import { afterEach, describe, expect, it } from "vitest";
import type { Membre } from "../src/api/types.ts";
import { ENFANT_1, ENFANT_2, instantane, membres, MOI_ECRAN, ticket } from "./outils/donnees.ts";
import { bouton, carte as carteTicket, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";
import { monterCarte } from "./outils/monter-carte.ts";

afterEach(nettoyer);

const COULOIRS = { disposition_enfants: "couloirs" };

function choisir(racine: ShadowRoot, id: string): void {
  (racine.querySelector(`kf-qui-es-tu [data-membre="${id}"]`) as HTMLButtonElement).click();
}

describe("« Qui es-tu ? » dans la carte (CA12)", () => {
  it("le sélecteur s'affiche dans la carte, puis l'enfant choisi et « Ce n'est pas moi »", async () => {
    const { carte, racine } = await monterCarte({ moi: MOI_ECRAN, config: COULOIRS });
    const qui = racine.querySelector("ha-card .contenu kf-qui-es-tu");
    expect(qui).not.toBeNull();
    expect(tous(racine, ".bouton-enfant").map((b) => b.dataset.membre)).toEqual([ENFANT_1, ENFANT_2]);
    choisir(racine, ENFANT_1);
    await stabiliser(carte);
    expect(texte(racine.querySelector("kf-entete .qui"))).toContain("Tu es Enfant 1");
    bouton(racine.querySelector("kf-entete") as Element, "Ce n'est pas moi")?.click();
    await stabiliser(carte);
    expect(racine.querySelector(".qui-es-tu")).not.toBeNull();
    expect(racine.querySelector("kf-entete .qui")).toBeNull();
  });

  it("les écritures portent au_nom_de (mode classique, « Déplacer vers… »)", async () => {
    const t = ticket({ id: "a", statut: "a_faire", assignes: [ENFANT_1] });
    const { carte, racine, connexion } = await monterCarte({ moi: MOI_ECRAN, tickets: [t], config: { mode_enfants: "non" } });
    choisir(racine, ENFANT_1);
    await stabiliser(carte);
    (carteTicket(racine, "a") as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await stabiliser(carte);
    bouton(racine.querySelector("kf-apercu") as Element, "En cours")?.click();
    await stabiliser(carte);
    expect(connexion.commandes()).toEqual([
      // P3-g : la carte murale signale toujours une vue d'enfants (mode_enfants).
      { type: "kanban_familial/ticket/deplacer", ticket_id: "a", version: 1, statut: "en_cours", au_nom_de: ENFANT_1, mode_enfants: true },
    ]);
  });

  it("« Ce n'est pas moi » : au_nom_de retiré, aperçu fermé, rien n'est envoyé", async () => {
    const t = ticket({ id: "a", statut: "a_faire", assignes: [ENFANT_1] });
    const { carte, racine, connexion } = await monterCarte({ moi: MOI_ECRAN, tickets: [t], config: { mode_enfants: "non" } });
    choisir(racine, ENFANT_1);
    await stabiliser(carte);
    carte._ouvrirTicket("a");
    await stabiliser(carte);
    expect(racine.querySelector("kf-apercu")).not.toBeNull();
    bouton(racine.querySelector("kf-entete") as Element, "Ce n'est pas moi")?.click();
    await stabiliser(carte);
    expect(racine.querySelector("kf-apercu")).toBeNull();
    expect(connexion.commandes()).toEqual([]);
    // Un autre enfant : ses écritures portent son identifiant.
    choisir(racine, ENFANT_2);
    await stabiliser(carte);
    carte._ouvrirTicket("a");
    await stabiliser(carte);
    expect(racine.querySelector("kf-apercu .deplacer-vers")).toBeNull();
  });
});

describe("écrans pleins en dialogue (CA12, 3.6.3)", () => {
  it("« J'ai une idée » : un dialogue plein écran au-dessus du tableau de bord, au nom de l'enfant", async () => {
    const { carte, racine, connexion } = await monterCarte({ moi: MOI_ECRAN, config: COULOIRS, enfant: ENFANT_1 });
    const creer = racine.querySelector("kf-entete .creer") as HTMLButtonElement;
    expect(texte(creer)).toContain("J'ai une idée");
    creer.click();
    await stabiliser(carte);
    const dialogue = racine.querySelector("dialog.ecran-plein-carte") as HTMLDialogElement;
    expect(dialogue).not.toBeNull();
    expect(dialogue.open).toBe(true);
    expect(dialogue.querySelector("kf-idee-enfant")).not.toBeNull();
    // Le tableau reste derrière, dans la carte.
    expect(racine.querySelector(".contenu kf-vue-enfants")).not.toBeNull();
    (racine.querySelector('.tuile-idee[data-picto="🌳"]') as HTMLButtonElement).click();
    await stabiliser(carte);
    bouton(dialogue, "J'envoie")?.click();
    await stabiliser(carte);
    expect(connexion.commandes().at(-1)).toMatchObject({
      type: "kanban_familial/ticket/creer",
      statut: "idee",
      assignes: [ENFANT_1],
      au_nom_de: ENFANT_1,
    });
  });

  it("« Fermer » et Échap referment le dialogue", async () => {
    const { carte, racine } = await monterCarte({ moi: MOI_ECRAN, config: COULOIRS, enfant: ENFANT_1 });
    (racine.querySelector("kf-entete .creer") as HTMLButtonElement).click();
    await stabiliser(carte);
    bouton(racine.querySelector("dialog.ecran-plein-carte") as Element, "Fermer")?.click();
    await stabiliser(carte);
    expect(racine.querySelector("dialog.ecran-plein-carte")).toBeNull();
    (racine.querySelector("kf-entete .creer") as HTMLButtonElement).click();
    await stabiliser(carte);
    const annuler = new Event("cancel", { cancelable: true });
    racine.querySelector("dialog.ecran-plein-carte")?.dispatchEvent(annuler);
    await stabiliser(carte);
    expect(annuler.defaultPrevented).toBe(true);
    expect(racine.querySelector("dialog.ecran-plein-carte")).toBeNull();
  });

  it("« Mes étoiles » par la pastille, en dialogue plein écran", async () => {
    const { carte, racine } = await monterCarte({ moi: MOI_ECRAN, config: COULOIRS, enfant: ENFANT_1 });
    (racine.querySelector(`.pastille-etoiles[data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliser(carte);
    const dialogue = racine.querySelector("dialog.ecran-plein-carte") as HTMLDialogElement;
    expect(dialogue?.querySelector("kf-mes-etoiles")).not.toBeNull();
    bouton(dialogue, "Retour")?.click();
    await stabiliser(carte);
    expect(racine.querySelector("dialog.ecran-plein-carte")).toBeNull();
  });

  it("retour au sélecteur : l'écran plein se ferme sans rien envoyer", async () => {
    const { carte, racine, connexion } = await monterCarte({ moi: MOI_ECRAN, config: COULOIRS, enfant: ENFANT_1 });
    (racine.querySelector("kf-entete .creer") as HTMLButtonElement).click();
    await stabiliser(carte);
    (racine.querySelector('.tuile-idee[data-picto="🌳"]') as HTMLButtonElement).click();
    await stabiliser(carte);
    // « Ce n'est pas moi » est derrière le dialogue modal : la tablette y revient
    // aussi par le délai (le retour automatique de l'étape suivante).
    carte["_ecranPartage"].oublier();
    await stabiliser(carte);
    expect(racine.querySelector("dialog.ecran-plein-carte")).toBeNull();
    expect(racine.querySelector(".qui-es-tu")).not.toBeNull();
    choisir(racine, ENFANT_1);
    await stabiliser(carte);
    expect(racine.querySelector("dialog.ecran-plein-carte")).toBeNull();
    expect(connexion.commandes()).toEqual([]);
  });
});

describe("sans enfant actif (CA12)", () => {
  it("vue globale en lecture et bandeau de P1-c", async () => {
    const liste: Membre[] = membres().map((m) => (m.role === "enfant" ? { ...m, archive: true } : m));
    const { racine } = await monterCarte({
      instantane: instantane({ moi: MOI_ECRAN, membres: liste, tickets: [ticket({ id: "a" })] }),
    });
    expect(racine.querySelector("kf-qui-es-tu")).toBeNull();
    expect(tous(racine, ".bandeau").map(texte).join(" ")).toMatch(/enfant/i);
    expect(carteTicket(racine, "a")).not.toBeNull();
    expect(racine.querySelector(".carte-murale")?.classList.contains("mode-enfants")).toBe(false);
  });
});
