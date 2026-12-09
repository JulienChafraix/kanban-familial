// CA19 à CA21, CA23, CA24 (P3-b) : tableau des enfants, cartes, « C'est moi », limite.
import { afterEach, describe, expect, it } from "vitest";
import { stylesEnfants } from "../src/theme-enfants.ts";
import { carteEnfant, monterEnfants } from "./outils/enfants.ts";
import { compte } from "./outils/etoiles.ts";
import {
  carteRecurrente,
  ENFANT_1,
  ENFANT_2,
  MOI_ENFANT,
  MOI_PARENT,
  ticket,
} from "./outils/donnees.ts";
import { bouton, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

const attente = { motif: "Médiathèque fermée", relance_le: null };

describe("tablette : sélecteur habillé et tableau des enfants (CA23, CA19)", () => {
  it("« Qui es-tu ? » plein écran : grands avatars (≥ 200 px) et nombre de tâches", async () => {
    const { racine } = await monterEnfants({ tickets: [ticket({ assignes: [ENFANT_1] })] });
    const selecteur = racine.querySelector(".qui-es-tu.habille") as HTMLElement;
    expect(selecteur).not.toBeNull();
    const boutons = tous(selecteur, ".bouton-enfant");
    expect(boutons.map(texte)).toEqual(["E1 Enfant 1 1 tâche", "E2 Enfant 2 0 tâche"]);
    const avatar = boutons[0].querySelector(".avatar") as HTMLElement;
    expect(parseInt(avatar.style.width, 10)).toBeGreaterThanOrEqual(200);
    expect(texte(racine.querySelector(".entete-enfants h1"))).toBe("Le tableau des enfants");
    expect(racine.querySelector(".panneau")?.classList.contains("mode-enfants")).toBe(true);
  });

  it("enfant choisi : sélecteur compact (radiogroup), couloirs et colonnes renommées", async () => {
    const { racine } = await monterEnfants({ enfant: ENFANT_1 });
    const compact = racine.querySelector(".qui-compact [role=radiogroup]") as HTMLElement;
    expect(compact.getAttribute("aria-labelledby")).toBe("kf-titre-qui-compact");
    expect(compact.querySelector(`[data-membre="${ENFANT_1}"]`)?.getAttribute("aria-checked")).toBe("true");
    expect(compact.querySelector(`[data-membre="${ENFANT_2}"]`)?.getAttribute("aria-checked")).toBe("false");
    expect(tous(racine, ".couloir-enfant").map((c) => c.getAttribute("data-membre"))).toEqual([ENFANT_1, ENFANT_2]);
    const colonnes = tous(racine, ".ligne-colonnes-enfants [role=columnheader]").map(texte).filter(Boolean);
    expect(colonnes).toEqual(["Mes idées", "À faire", "Je m'y mets", "0", "Bravo, fini !"]);
    expect(racine.querySelector(".couloir-enfant.choisi")?.getAttribute("data-membre")).toBe(ENFANT_1);
  });

  it("le sélecteur compact change d'enfant ; « Ce n'est pas moi » revient au sélecteur", async () => {
    const { panneau, racine, connexion } = await monterEnfants({
      enfant: ENFANT_1,
      tickets: [ticket({ id: "b", assignes: [ENFANT_2], statut: "a_faire" })],
    });
    (racine.querySelector(`.qui-compact [data-membre="${ENFANT_2}"]`) as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(texte(racine.querySelector(".qui"))).toContain("Tu es Enfant 2");
    bouton(carteEnfant(racine, "b", ENFANT_2) as HTMLElement, "Je m'y mets")?.click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toMatchObject({ type: "kanban_familial/ticket/deplacer", au_nom_de: ENFANT_2 });
    bouton(racine, "Ce n'est pas moi")?.click();
    await stabiliser(panneau);
    expect(racine.querySelector(".qui-es-tu.habille")).not.toBeNull();
    expect(racine.querySelector("kf-vue-enfants")).toBeNull();
  });

  it("« En pause » repliée sans ticket en attente ; dépliée s'il y en a un, ou au toucher", async () => {
    const replie = await monterEnfants({ enfant: ENFANT_1, tickets: [ticket({ assignes: [ENFANT_1] })] });
    const bande = replie.racine.querySelector(".deplier-pause") as HTMLButtonElement;
    expect(bande.getAttribute("aria-expanded")).toBe("false");
    expect(replie.racine.querySelectorAll(".cellule-enfant.repliee")).toHaveLength(2);
    bande.click();
    await stabiliser(replie.panneau);
    expect(replie.racine.querySelector(".deplier-pause")).toBeNull();
    expect(texte(replie.racine.querySelector(".ligne-colonnes-enfants"))).toContain("En pause");
    nettoyer();
    const { racine } = await monterEnfants({
      enfant: ENFANT_1,
      tickets: [ticket({ id: "p", assignes: [ENFANT_2], statut: "en_attente", attente })],
    });
    expect(racine.querySelector(".deplier-pause")).toBeNull();
    expect(carteEnfant(racine, "p", ENFANT_2)?.closest(".cellule-enfant")?.getAttribute("data-statut")).toBe("en_attente");
  });
});

describe("carte enfant (CA19)", () => {
  it("picto en grand, sinon l'icône du projet sur sa teinte", async () => {
    const { racine } = await monterEnfants({
      enfant: ENFANT_1,
      tickets: [
        ticket({ id: "emoji", assignes: [ENFANT_1], picto: "🐱" }),
        ticket({ id: "projet", assignes: [ENFANT_1], projet: "maison" }),
      ],
    });
    expect(texte(carteEnfant(racine, "emoji")?.querySelector(".picto-enfant"))).toBe("🐱");
    const icone = carteEnfant(racine, "projet")?.querySelector(".picto-enfant kf-icone") as HTMLElement & { icone: string };
    expect(icone.icone).toBe("mdi:home");
    expect((carteEnfant(racine, "projet")?.querySelector(".picto-enfant") as HTMLElement).style.background).toContain("color-mix");
  });

  it("étoile et « +1 étoile » sur un coup de main ; épingle sur une tâche obligatoire ; rien sur une envie", async () => {
    const { racine } = await monterEnfants({
      enfant: ENFANT_1,
      tickets: [
        ticket({ id: "coup", assignes: [ENFANT_1], nature: "coup_de_main" }),
        ticket({ id: "oblig", assignes: [ENFANT_1], nature: "obligatoire" }),
        ticket({ id: "groupe", groupe: "enfants", nature: "coup_de_main" }),
        ticket({
          id: "envie",
          statut: "idee",
          assignes: [ENFANT_1],
          nature: "obligatoire",
          envie: { membre: ENFANT_1, prix: 5, etat: "reservee" },
        }),
      ],
    });
    const coup = carteEnfant(racine, "coup") as HTMLElement;
    expect(coup.querySelector(".coin-etoile[role=img]")?.getAttribute("aria-label")).toBe("Coup de main : rapporte une étoile");
    expect(texte(coup)).not.toContain("à faire quand même");
    expect(texte(carteEnfant(racine, "oblig"))).toContain("à faire quand même");
    expect(texte(carteEnfant(racine, "groupe"))).toContain("+1 étoile");
    const envie = carteEnfant(racine, "envie") as HTMLElement;
    expect(envie.classList.contains("idee")).toBe(true);
    expect(envie.querySelector(".coin-etoile")).toBeNull();
    expect(texte(envie)).not.toContain("à faire quand même");
    expect(envie.querySelector(".prix-envie")?.getAttribute("aria-label")).toBe("Envie : 5 étoiles");
    expect(texte(envie)).toContain("Demandée : papa ou maman va dire oui");
  });

  it("étoiles en pause : ni étoile ni épingle", async () => {
    const { racine } = await monterEnfants({
      enfant: ENFANT_1,
      reglages: { etoiles_actives: false },
      tickets: [
        ticket({ id: "coup", assignes: [ENFANT_1], nature: "coup_de_main" }),
        ticket({ id: "oblig", assignes: [ENFANT_1], nature: "obligatoire" }),
      ],
    });
    expect(carteEnfant(racine, "coup")?.querySelector(".coin-etoile")).toBeNull();
    expect(texte(carteEnfant(racine, "oblig"))).not.toContain("à faire quand même");
    expect(racine.querySelector("kf-tirelire")).toBeNull();
    expect(racine.querySelector(".pastille-etoiles")).toBeNull();
  });

  it("carte récurrente : icône de répétition, sans numéro ; « avec » pour une tâche à plusieurs", async () => {
    const { racine } = await monterEnfants({
      enfant: ENFANT_1,
      tickets: [carteRecurrente(), ticket({ id: "duo", assignes: [ENFANT_1, ENFANT_2] })],
    });
    const carte = carteEnfant(racine, "carte-15") as HTMLElement;
    expect(carte.querySelector(".recurrente[role=img]")?.getAttribute("aria-label")).toBe("Tâche qui revient");
    expect(texte(carte)).not.toMatch(/n° ?15|Prochaine/);
    expect(texte(carteEnfant(racine, "duo", ENFANT_1))).toContain("avec Enfant 2");
    expect(texte(carteEnfant(racine, "duo", ENFANT_2))).toContain("avec Enfant 1");
  });

  it("pas de glisser ; boutons sur le seul couloir de l'enfant choisi, avec les bonnes commandes", async () => {
    const { panneau, racine, connexion } = await monterEnfants({
      enfant: ENFANT_1,
      tickets: [
        ticket({ id: "a", assignes: [ENFANT_1], statut: "a_faire" }),
        ticket({ id: "c", assignes: [ENFANT_1], statut: "en_cours" }),
        ticket({ id: "p", assignes: [ENFANT_1], statut: "en_attente", attente }),
        ticket({ id: "i", assignes: [ENFANT_1], statut: "idee" }),
        ticket({ id: "f", assignes: [ENFANT_1], statut: "fait", fait_le: new Date().toISOString() }),
        ticket({ id: "autre", assignes: [ENFANT_2], statut: "a_faire" }),
      ],
    });
    expect(racine.querySelectorAll("[data-glisser]")).toHaveLength(0);
    expect(texte(carteEnfant(racine, "a")?.querySelector("button"))).toBe("Je m'y mets");
    expect(texte(carteEnfant(racine, "c")?.querySelector("button"))).toBe("Fini !");
    expect(texte(carteEnfant(racine, "p")?.querySelector("button"))).toBe("Je reprends");
    expect(carteEnfant(racine, "i")?.querySelector("button")).toBeNull();
    expect(carteEnfant(racine, "f")?.querySelector("button")).toBeNull();
    expect(carteEnfant(racine, "autre")?.querySelector("button")).toBeNull();
    for (const [id, statut] of [["a", "en_cours"], ["p", "en_cours"]] as const) {
      (carteEnfant(racine, id)?.querySelector("button") as HTMLButtonElement).click();
      await stabiliser(panneau);
      expect(connexion.commandes().at(-1)).toEqual({
        type: "kanban_familial/ticket/deplacer",
        ticket_id: id,
        version: 1,
        statut,
        au_nom_de: ENFANT_1,
        mode_enfants: true,
      });
    }
    // Toucher le corps de la carte ouvre l'aperçu.
    (carteEnfant(racine, "i") as HTMLElement).click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-apercu")).not.toBeNull();
  });

  it("« Pas moi » rend au groupe une tâche prise et pas commencée", async () => {
    const { panneau, racine, connexion } = await monterEnfants({
      enfant: ENFANT_1,
      tickets: [ticket({ id: "pris", assignes: [ENFANT_1], groupe: "enfants", pris_par: ENFANT_1 })],
    });
    const pasMoi = carteEnfant(racine, "pris")?.querySelector(".pas-moi") as HTMLButtonElement;
    expect(pasMoi.getAttribute("aria-label")).toBe("Pas moi : rendre la tâche au groupe");
    pasMoi.click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toMatchObject({ type: "kanban_familial/ticket/rendre", ticket_id: "pris", au_nom_de: ENFANT_1 });
  });
});

describe("« Qui veut s'en occuper ? » et « C'est moi » (CA20)", () => {
  const groupe = () => ticket({ id: "g", titre: "Ranger les couverts", groupe: "enfants", nature: "coup_de_main" });

  it("vide : « Tout est pris, bravo ! »", async () => {
    const { racine } = await monterEnfants({ enfant: ENFANT_1 });
    expect(texte(racine.querySelector(".a-prendre-enfants"))).toContain("Tout est pris, bravo !");
  });

  it("tablette : toucher l'avatar de X choisit X puis prend au nom de X", async () => {
    const { panneau, racine, connexion } = await monterEnfants({ enfant: ENFANT_1, tickets: [groupe()] });
    const carte = carteEnfant(racine, "g") as HTMLElement;
    const avatars = tous(carte, ".preneur");
    expect(avatars.map((a) => a.getAttribute("aria-label"))).toEqual(["Enfant 1 s'en occupe", "Enfant 2 s'en occupe"]);
    avatars[1].click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/ticket/prendre",
      ticket_id: "g",
      version: 1,
      au_nom_de: ENFANT_2,
    });
    expect(texte(racine.querySelector(".qui"))).toContain("Tu es Enfant 2");
  });

  it("enfant lié : son avatar seulement, ticket/prendre", async () => {
    const { panneau, racine, connexion } = await monterEnfants({ moi: MOI_ENFANT, tickets: [groupe()] });
    const avatars = tous(carteEnfant(racine, "g") as HTMLElement, ".preneur");
    expect(avatars.map((a) => a.getAttribute("data-membre"))).toEqual([ENFANT_1]);
    avatars[0].click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({ type: "kanban_familial/ticket/prendre", ticket_id: "g", version: 1 });
  });

  it("parent : ticket/assigner à X, groupe gardé (sans au_nom_de)", async () => {
    const { panneau, racine, connexion } = await monterEnfants({ moi: MOI_PARENT, modeEnfants: "allume", tickets: [groupe()] });
    const avatar = carteEnfant(racine, "g")?.querySelector(`.preneur[data-membre="${ENFANT_2}"]`) as HTMLButtonElement;
    expect(avatar.getAttribute("aria-label")).toBe("Confier à Enfant 2");
    avatar.click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/ticket/assigner",
      ticket_id: "g",
      version: 1,
      assignes: [ENFANT_2],
      groupe: "enfants",
    });
  });
});

describe("limite d'en-cours (CA21)", () => {
  const plein = () => [
    ...[1, 2, 3].map((i) => ticket({ id: `c${i}`, assignes: [ENFANT_1], statut: "en_cours" })),
    ticket({ id: "a", assignes: [ENFANT_1], statut: "a_faire" }),
    ticket({ id: "p", assignes: [ENFANT_1], statut: "en_attente", attente }),
  ];

  it("à la limite : « Finis d'abord une tâche » (aria-disabled) et jauge pleine ; rien n'est envoyé", async () => {
    const { panneau, racine, connexion } = await monterEnfants({ enfant: ENFANT_1, tickets: plein() });
    for (const id of ["a", "p"]) {
      const b = carteEnfant(racine, id)?.querySelector("button") as HTMLButtonElement;
      expect(texte(b)).toBe("Finis d'abord une tâche");
      expect(b.getAttribute("aria-disabled")).toBe("true");
      b.click();
    }
    await stabiliser(panneau);
    expect(connexion.commandes()).toHaveLength(0);
    const jauge = racine.querySelector(`.couloir-enfant[data-membre="${ENFANT_1}"] .jauge`) as HTMLElement;
    expect(jauge.classList.contains("pleine")).toBe(true);
    expect(jauge.getAttribute("role")).toBe("img");
    expect(jauge.getAttribute("aria-label")).toBe("3 tâches en cours sur 3");
    expect(texte(jauge)).toBe("3/3");
  });

  it("un parent garde ses boutons", async () => {
    const { racine } = await monterEnfants({ moi: MOI_PARENT, modeEnfants: "allume", tickets: plein() });
    const b = carteEnfant(racine, "a")?.querySelector("button") as HTMLButtonElement;
    expect(texte(b)).toBe("Je m'y mets");
    expect(b.disabled).toBe(false);
    expect(b.hasAttribute("aria-disabled")).toBe(false);
  });

  it("refus limite_en_cours du serveur : message doux, sans rouge ni « erreur »", async () => {
    const { panneau, racine, connexion } = await monterEnfants({
      enfant: ENFANT_1,
      tickets: [ticket({ id: "a", assignes: [ENFANT_1], statut: "a_faire" })],
    });
    (carteEnfant(racine, "a")?.querySelector("button") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.rejeter({ code: "limite_en_cours", message: "Limite atteinte : 3 tickets en cours au maximum." });
    await stabiliser(panneau);
    const message = racine.querySelector(".notification") as HTMLElement;
    expect(message.classList.contains("douce")).toBe(true);
    expect(texte(message)).toContain("Termine d'abord une tâche");
    expect(texte(message)).not.toMatch(/erreur|Limite atteinte/i);
    expect(message.querySelector(".jauge-douce")).not.toBeNull();
  });
});

describe("étoiles à l'écran (CA24)", () => {
  it("tablette : tirelire et pastille de l'enfant choisi seulement", async () => {
    const { racine } = await monterEnfants({
      enfant: ENFANT_1,
      etoiles: {
        [ENFANT_1]: compte(ENFANT_1, { disponible: 9, reserve: 5, semaine: 4 }),
        [ENFANT_2]: compte(ENFANT_2, { disponible: 4 }),
      },
    });
    const tirelire = racine.querySelector(".tirelire") as HTMLElement;
    expect(texte(tirelire)).toContain("La tirelire d'Enfant 1");
    expect(texte(tirelire.querySelector(".tirelire-total"))).toBe("9");
    expect(texte(tirelire)).toContain("cette semaine : 4");
    expect(texte(tirelire)).toContain("5 mises de côté");
    const pastilles = tous(racine, ".pastille-etoiles");
    expect(pastilles.map((p) => p.getAttribute("data-membre"))).toEqual([ENFANT_1]);
    expect(pastilles[0].getAttribute("aria-label")).toBe("9 étoiles : voir mes étoiles");
  });

  it("manque sans texte : rangée d'étoiles pleines et grises, bouton atténué, aria-label", async () => {
    const { racine } = await monterEnfants({
      enfant: ENFANT_1,
      etoiles: { [ENFANT_1]: compte(ENFANT_1, { disponible: 3 }) },
    });
    const envie = racine.querySelector(".bouton-envie") as HTMLButtonElement;
    expect(envie.classList.contains("manque")).toBe(true);
    expect(envie.getAttribute("aria-label")).toBe("Proposer une envie : 5 étoiles, il en manque 2");
    expect(envie.querySelectorAll(".etoile-svg.pleine")).toHaveLength(3);
    expect(envie.querySelectorAll(".etoile-svg.manquante")).toHaveLength(2);
    expect(texte(racine.querySelector(".tirelire"))).toContain("Une idée, c'est gratuit");
  });

  it("semaine à 0 passé semaine_fin", async () => {
    const { racine } = await monterEnfants({
      enfant: ENFANT_1,
      etoiles: { [ENFANT_1]: compte(ENFANT_1, { semaine: 4, semaine_fin: "2020-01-06T00:00:00+01:00" }) },
    });
    expect(texte(racine.querySelector(".tirelire"))).toContain("cette semaine : 0");
  });

  it("parent : une pastille par couloir, pas de tirelire", async () => {
    const { racine } = await monterEnfants({ moi: MOI_PARENT, modeEnfants: "allume" });
    expect(tous(racine, ".pastille-etoiles").map((p) => p.getAttribute("data-membre"))).toEqual([ENFANT_1, ENFANT_2]);
    expect(racine.querySelector("kf-tirelire")).toBeNull();
  });
});

describe("cibles et téléphone (CA19)", () => {
  it("règle CSS : toute cible du mode enfants fait au moins 48 × 48 px", () => {
    const css = stylesEnfants.cssText.replace(/\s+/g, " ");
    expect(css).toMatch(/\.mode-enfants button, \.mode-enfants \[role="radio"\], \.mode-enfants a \{ min-height: 48px; min-width: 48px; \}/);
    expect(css).not.toMatch(/@import|url\(/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
  });

  it("téléphone, tablette : un seul couloir, celui de l'enfant choisi ; « En pause » absente si vide", async () => {
    const { racine } = await monterEnfants({
      enfant: ENFANT_2,
      narrow: true,
      tickets: [ticket({ assignes: [ENFANT_2], statut: "a_faire" })],
    });
    const couloirs = tous(racine, ".couloir-enfant");
    expect(couloirs.map((c) => c.getAttribute("data-membre"))).toEqual([ENFANT_2]);
    expect(tous(couloirs[0], ".colonne-etroite").map((c) => c.getAttribute("data-statut"))).toEqual([
      "idee",
      "a_faire",
      "en_cours",
      "fait",
    ]);
    // « Qui veut s'en occuper ? » avant le couloir.
    const vue = racine.querySelector("kf-vue-enfants") as HTMLElement;
    const ordre = [...vue.children].map((e) => e.className);
    expect(ordre.indexOf("a-prendre-enfants")).toBeLessThan(ordre.findIndex((c) => c.includes("couloir-enfant")));
  });

  it("téléphone d'un parent : une rangée d'avatars choisit le couloir", async () => {
    const { panneau, racine } = await monterEnfants({ moi: MOI_PARENT, modeEnfants: "allume", narrow: true });
    expect(tous(racine, ".couloir-enfant").map((c) => c.getAttribute("data-membre"))).toEqual([ENFANT_1]);
    (racine.querySelector(`.rangee-qui [data-membre="${ENFANT_2}"]`) as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(tous(racine, ".couloir-enfant").map((c) => c.getAttribute("data-membre"))).toEqual([ENFANT_2]);
  });
});
