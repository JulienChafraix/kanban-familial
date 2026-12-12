// P3-h : Paramètres › Options, « Envies proposées par les parents » (CA21, CA23).
import { afterEach, describe, expect, it, vi } from "vitest";
import type { EnvieProposee, Instantane, Reglages } from "../src/api/types.ts";
import { ENFANT_1, ENFANT_2, envieProposee, enviesProposees, instantane } from "./outils/donnees.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { saisir } from "./outils/fiche.ts";
import { bouton, monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(() => {
  nettoyer();
  vi.unstubAllGlobals();
});

async function parametres(
  options: { reglages?: Partial<Reglages>; envies?: EnvieProposee[] | null; etat?: Instantane } = {},
) {
  const connexion = new FausseConnexion();
  connexion.reponses["kanban_familial/utilisateurs"] = () => ({ utilisateurs: [] });
  const envies = options.envies === null ? undefined : (options.envies ?? enviesProposees());
  const monte = await monterPanneau({
    connexion,
    instantane: options.etat ?? instantane({ reglages: options.reglages, enviesProposees: envies }),
  });
  (monte.racine.querySelector("kf-entete button.roue") as HTMLButtonElement).click();
  await stabiliser(monte.panneau);
  return monte;
}

/** Commandes des envies proposées envoyées (hors lectures des Paramètres). */
const envois = (connexion: FausseConnexion) =>
  connexion.commandes().filter((c) => String(c.type).startsWith("kanban_familial/envie_proposee/"));
const section = (racine: ParentNode) => racine.querySelector("kf-param-envies .param-envies") as HTMLElement;
const ligne = (racine: ParentNode, id: string) =>
  racine.querySelector(`.ligne-param-envie[data-envie="${id}"]`) as HTMLElement;
const formulaire = (racine: ParentNode) => racine.querySelector("kf-param-envies .formulaire-envie") as HTMLFormElement;

describe("la liste (CA21)", () => {
  it("dans le bloc Étoiles, après le prix renommé : ordre des parents, cible, « une seule fois », résumé", async () => {
    const { racine } = await parametres({
      envies: [
        ...enviesProposees(),
        envieProposee({
          id: "pizza",
          titre: "Pizza maison le samedi",
          picto: "🍕",
          prix: 8,
          ordre: 3,
          pour: "certains",
          enfants: [ENFANT_2],
          une_seule_fois: true,
        }),
      ],
    });
    const prix = racine.querySelector(".prix-envie-param") as HTMLElement;
    expect(texte(prix)).toContain("Prix d'une envie écrite par un enfant");
    const s = section(racine);
    expect(texte(s.querySelector("h3"))).toBe("Envies proposées par les parents");
    expect(texte(s.querySelector(".compte-envies"))).toBe("4 envies");
    expect(tous(s, ".ligne-param-envie").map((l) => l.getAttribute("data-envie"))).toEqual([
      "dessert",
      "parc",
      "histoire",
      "pizza",
    ]);
    expect(texte(ligne(racine, "dessert").querySelector(".cible-envie"))).toBe("Tous les enfants");
    const pizza = ligne(racine, "pizza");
    expect(texte(pizza.querySelector(".cible-envie"))).toContain("Enfant 2 seulement une seule fois");
    expect(pizza.querySelectorAll(".cible-envie kf-avatar")).toHaveLength(1);
    expect(pizza.querySelector(".prix-ligne-envie")?.getAttribute("aria-label")).toBe("Prix : 8 étoiles");
    expect(texte(s.querySelector(".resume-envies"))).toBe(
      "Enfant 1 voit 3 envies (de 3 à 12 étoiles), Enfant 2 4 (de 3 à 12 étoiles). " +
        "Une envie demandée garde son titre et son prix, même si vous les changez ensuite.",
    );
  });

  it("liste vide : les enfants écrivent directement ; serveur d'avant P3-h ou étoiles en pause : pas de section", async () => {
    const vide = await parametres({ envies: [] });
    expect(texte(section(vide.racine).querySelector(".compte-envies"))).toBe("liste vide");
    expect(texte(section(vide.racine))).toContain(
      "Aucune envie proposée. Les enfants écrivent directement la leur, à 5 étoiles.",
    );
    nettoyer();
    const ancien = await parametres({ envies: null });
    expect(ancien.racine.querySelector(".prix-envie-param")).not.toBeNull();
    expect(section(ancien.racine)).toBeNull();
    nettoyer();
    const pause = await parametres({ reglages: { etoiles_actives: false } });
    expect(section(pause.racine)).toBeNull();
  });

  it("− et + : envie_proposee/modifier avec la version, bornes 1 et 50", async () => {
    const { panneau, racine, connexion } = await parametres({
      envies: [envieProposee({ prix: 1, version: 3 }), envieProposee({ id: "max", titre: "Max", prix: 50, ordre: 1 })],
    });
    const dessert = ligne(racine, "dessert");
    expect((dessert.querySelector('[aria-label="« Choisir le dessert » moins chère"]') as HTMLButtonElement).disabled).toBe(
      true,
    );
    (dessert.querySelector('[aria-label="« Choisir le dessert » plus chère"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/envie_proposee/modifier",
      envie_proposee_id: "dessert",
      version: 3,
      prix: 2,
    });
    expect((ligne(racine, "max").querySelector('[aria-label="« Max » plus chère"]') as HTMLButtonElement).disabled).toBe(
      true,
    );
    // Refus : le message du serveur, sous le titre.
    connexion.rejeter({ code: "version_conflict", message: "Modifiée entre-temps." });
    await stabiliser(panneau);
    expect(texte(section(racine).querySelector("[role=alert]"))).toBe("Modifiée entre-temps.");
  });

  it("double toucher sur + : un seul envoi tant que l'état n'a pas la version suivante (relecture 5)", async () => {
    const { panneau, racine, connexion } = await parametres({ envies: [envieProposee({ prix: 4, version: 3 })] });
    const plus = () => ligne(racine, "dessert").querySelector(".plus-cher") as HTMLButtonElement;
    const moins = () => ligne(racine, "dessert").querySelector(".moins-cher") as HTMLButtonElement;
    plus().click();
    await stabiliser(panneau);
    // Le groupe attend : − et + sont dits indisponibles, le focus reste en place.
    expect(plus().getAttribute("aria-disabled")).toBe("true");
    expect(moins().getAttribute("aria-disabled")).toBe("true");
    plus().click();
    moins().click();
    await stabiliser(panneau);
    expect(envois(connexion)).toHaveLength(1);
    // La réponse seule ne libère pas la ligne : l'état a encore la version 3.
    connexion.resoudre({ envie_proposee: envieProposee({ prix: 5, version: 4 }) });
    await stabiliser(panneau);
    plus().click();
    await stabiliser(panneau);
    expect(envois(connexion)).toHaveLength(1);
    // L'événement apporte la version 4 : la ligne se libère.
    connexion.emettreChangements([
      { collection: "envie_proposee", action: "modifie", id: "dessert", objet: envieProposee({ prix: 5, version: 4 }) },
    ]);
    await stabiliser(panneau);
    expect(plus().getAttribute("aria-disabled")).toBe("false");
    plus().click();
    await stabiliser(panneau);
    expect(envois(connexion).at(-1)).toEqual({
      type: "kanban_familial/envie_proposee/modifier",
      envie_proposee_id: "dessert",
      version: 4,
      prix: 6,
    });
    // Un refus libère aussi la ligne.
    connexion.rejeter({ code: "version_conflict", message: "Modifiée entre-temps." });
    await stabiliser(panneau);
    expect(plus().getAttribute("aria-disabled")).toBe("false");
    plus().click();
    await stabiliser(panneau);
    expect(envois(connexion)).toHaveLength(3);
  });

  it("« Retirer » puis « Annuler » : archiver, puis rétablir avec la nouvelle version", async () => {
    const { panneau, racine, connexion } = await parametres();
    bouton(ligne(racine, "parc"), "Retirer")?.click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/envie_proposee/archiver",
      envie_proposee_id: "parc",
      version: 1,
      archive: true,
    });
    const retiree = envieProposee({ id: "parc", titre: "Une sortie au parc", prix: 12, ordre: 1, archive: true, version: 2 });
    connexion.emettreChangements([{ collection: "envie_proposee", action: "modifie", id: "parc", objet: retiree }]);
    connexion.resoudre({ envie_proposee: retiree });
    await stabiliser(panneau);
    expect(ligne(racine, "parc")).toBeNull();
    const statut = section(racine).querySelector(".statut-envies") as HTMLElement;
    expect(statut.getAttribute("role")).toBe("status");
    expect(texte(statut)).toContain("« Une sortie au parc » retirée de la liste.");
    bouton(statut, "Annuler")?.click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/envie_proposee/archiver",
      envie_proposee_id: "parc",
      version: 2,
      archive: false,
    });
    connexion.resoudre({ envie_proposee: { ...retiree, archive: false, version: 3 } });
    await stabiliser(panneau);
    expect(section(racine).querySelector(".statut-envies")).toBeNull();
  });

  /** Retire le parc, puis réordonne au clavier ; rend la commande `ordonner` en attente. */
  async function retirerPuisOrdonner() {
    const monte = await parametres();
    const { panneau, racine, connexion } = monte;
    bouton(ligne(racine, "parc"), "Retirer")?.click();
    await stabiliser(panneau);
    const retiree = envieProposee({ id: "parc", titre: "Une sortie au parc", prix: 12, ordre: 1, archive: true, version: 2 });
    connexion.emettreChangements([{ collection: "envie_proposee", action: "modifie", id: "parc", objet: retiree }]);
    connexion.resoudre({ envie_proposee: retiree });
    await stabiliser(panneau);
    expect(bouton(section(racine), "Annuler")).toBeDefined();
    const poignee = ligne(racine, "dessert").querySelector(".poignee-envie") as HTMLButtonElement;
    poignee.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/envie_proposee/ordonner",
      ids: ["histoire", "dessert"],
    });
    // Pendant l'envoi, le message et son « Annuler » restent (relecture 7, second tour).
    expect(bouton(section(racine), "Annuler")).toBeDefined();
    return monte;
  }

  it("réordonner après un retrait, ordre accepté : le message et son « Annuler » disparaissent (relecture 7)", async () => {
    const { panneau, racine, connexion } = await retirerPuisOrdonner();
    connexion.resoudre({ envies_proposees: [] });
    await stabiliser(panneau);
    expect(section(racine).querySelector(".statut-envies")).toBeNull();
  });

  it("réordonner après un retrait, ordre refusé : « Annuler » reste disponible (relecture 7, second tour)", async () => {
    const { panneau, racine, connexion } = await retirerPuisOrdonner();
    connexion.rejeter({ code: "conflict", message: "La liste a changé." });
    await stabiliser(panneau);
    expect(texte(racine.querySelector("kf-param-envies .bandeau.erreur"))).toBe("La liste a changé.");
    const statut = section(racine).querySelector(".statut-envies") as HTMLElement;
    expect(texte(statut)).toContain("« Une sortie au parc » retirée de la liste.");
    bouton(statut, "Annuler")?.click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/envie_proposee/archiver",
      envie_proposee_id: "parc",
      version: 2,
      archive: false,
    });
  });

  it("réordonner au clavier : flèches sur la poignée, liste complète envoyée, annonce", async () => {
    const { panneau, racine, connexion } = await parametres();
    const poignee = ligne(racine, "dessert").querySelector(".poignee-envie") as HTMLButtonElement;
    expect(poignee.getAttribute("aria-label")).toBe("Glisser pour réordonner « Choisir le dessert »");
    poignee.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/envie_proposee/ordonner",
      ids: ["parc", "dessert", "histoire"],
    });
    expect(texte(section(racine).querySelector("[aria-live]"))).toBe("« Choisir le dessert » : 2 sur 3");
    // L'ordre envoyé s'affiche en attendant la réponse.
    expect(tous(section(racine), ".ligne-param-envie").map((l) => l.getAttribute("data-envie"))).toEqual([
      "parc",
      "dessert",
      "histoire",
    ]);
    connexion.resoudre({ envies_proposees: [] });
    await stabiliser(panneau);
    // En haut, ArrowUp ne fait rien ; une autre touche non plus.
    const avant = connexion.commandes().length;
    const premiere = tous(section(racine), ".poignee-envie")[0] as HTMLButtonElement;
    premiere.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    premiere.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await stabiliser(panneau);
    expect(connexion.commandes()).toHaveLength(avant);
  });
});

describe("le formulaire (CA21)", () => {
  it("ajouter avec une idée, prix +, « Certains », « Une seule fois »", async () => {
    const { panneau, racine, connexion } = await parametres();
    bouton(section(racine), "Ajouter une envie")?.click();
    await stabiliser(panneau);
    const form = formulaire(racine);
    expect(texte(form.querySelector("h3"))).toBe("Nouvelle envie");
    // Les idées déjà dans la liste sont écartées.
    expect(texte(form.querySelector(".deja-la"))).toBe("(2 autres idées sont déjà dans la liste)");
    expect(form.querySelector('[data-idee="dessert"]')).toBeNull();
    (form.querySelector('[data-idee="film"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect((form.querySelector("input[name=titre-envie]") as HTMLInputElement).value).toBe(
      "Choisir le film du vendredi",
    );
    expect(form.querySelector('[data-idee="film"]')?.getAttribute("aria-pressed")).toBe("true");
    expect(form.querySelector(".bouton-picto-envie")?.getAttribute("aria-label")).toBe("Picto 🎬 : toucher pour changer");
    const enregistrer = form.querySelector(".enregistrer-envie") as HTMLButtonElement;
    expect(texte(enregistrer)).toBe("Ajouter l'envie · 5 étoiles");
    (form.querySelector('.stepper-prix [aria-label="Plus cher"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(texte(form.querySelector(".valeur-prix"))).toBe("6 étoiles");
    (form.querySelector('[data-pour="certains"]') as HTMLButtonElement).click();
    await stabiliser(panneau);
    // Tous cochés au départ ; sans enfant, rien ne part.
    for (const id of [ENFANT_1, ENFANT_2]) {
      (form.querySelector(`.enfant-envie[data-membre="${id}"]`) as HTMLButtonElement).click();
      await stabiliser(panneau);
    }
    expect(enregistrer.disabled).toBe(true);
    expect(texte(enregistrer)).toBe("Choisissez au moins un enfant");
    (form.querySelector(`.enfant-envie[data-membre="${ENFANT_2}"]`) as HTMLButtonElement).click();
    const uneFois = form.querySelector("input[name=une-seule-fois]") as HTMLInputElement;
    uneFois.checked = true;
    uneFois.dispatchEvent(new Event("change"));
    await stabiliser(panneau);
    expect(enregistrer.disabled).toBe(false);
    enregistrer.click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/envie_proposee/creer",
      titre: "Choisir le film du vendredi",
      picto: "🎬",
      prix: 6,
      pour: "certains",
      enfants: [ENFANT_2],
      une_seule_fois: true,
    });
    expect(texte(enregistrer)).toBe("Envoi…");
    connexion.resoudre({
      envie_proposee: envieProposee({ id: "film", titre: "Choisir le film du vendredi", prix: 6, ordre: 3 }),
    });
    await stabiliser(panneau);
    expect(formulaire(racine)).toBeNull();
    expect(texte(section(racine).querySelector(".statut-envies"))).toBe("« Choisir le film du vendredi » ajoutée, à 6 étoiles.");
  });

  it("le formulaire défile sans animation sous prefers-reduced-motion (relecture 8)", async () => {
    const comportements: (ScrollBehavior | undefined)[] = [];
    const origine = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = function (options?: boolean | ScrollIntoViewOptions) {
      comportements.push(typeof options === "object" ? options.behavior : undefined);
    };
    try {
      const normal = await parametres();
      bouton(section(normal.racine), "Ajouter une envie")?.click();
      await stabiliser(normal.panneau);
      nettoyer();
      vi.stubGlobal("matchMedia", (requete: string) => ({
        matches: requete === "(prefers-reduced-motion: reduce)",
        media: requete,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }));
      const reduit = await parametres();
      bouton(section(reduit.racine), "Ajouter une envie")?.click();
      await stabiliser(reduit.panneau);
    } finally {
      HTMLElement.prototype.scrollIntoView = origine;
    }
    expect(comportements).toEqual(["smooth", "auto"]);
  });

  it("titre vide : message, rien n'est envoyé ; « Annuler » ferme", async () => {
    const { panneau, racine, connexion } = await parametres();
    bouton(section(racine), "Ajouter une envie")?.click();
    await stabiliser(panneau);
    saisir(formulaire(racine).querySelector("input[name=titre-envie]") as HTMLInputElement, "   ");
    (formulaire(racine).querySelector(".enregistrer-envie") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(texte(formulaire(racine).querySelector(".erreur-champ"))).toBe("Donnez un titre à l'envie.");
    expect(envois(connexion)).toEqual([]);
    bouton(formulaire(racine), "Annuler")?.click();
    await stabiliser(panneau);
    expect(formulaire(racine)).toBeNull();
  });

  it("choisir un autre picto par le sélecteur", async () => {
    const { panneau, racine } = await parametres();
    bouton(section(racine), "Ajouter une envie")?.click();
    await stabiliser(panneau);
    (formulaire(racine).querySelector(".bouton-picto-envie") as HTMLButtonElement).click();
    await stabiliser(panneau);
    const choix = formulaire(racine).querySelector("kf-selecteur-picto .picto-choix") as HTMLButtonElement;
    const picto = texte(choix);
    choix.click();
    await stabiliser(panneau);
    expect(formulaire(racine).querySelector("kf-selecteur-picto")).toBeNull();
    expect(formulaire(racine).querySelector(".bouton-picto-envie")?.getAttribute("aria-label")).toBe(
      `Picto ${picto} : toucher pour changer`,
    );
  });

  it("modifier : seuls les champs changés partent ; refus d'un champ sous ce champ", async () => {
    const { panneau, racine, connexion } = await parametres();
    (ligne(racine, "dessert").querySelector(".modifier-envie") as HTMLButtonElement).click();
    await stabiliser(panneau);
    const form = formulaire(racine);
    expect(texte(form.querySelector("h3"))).toBe("Modifier « Choisir le dessert »");
    expect(form.querySelector(".idees-envie")).toBeNull();
    expect(texte(form.querySelector(".enregistrer-envie"))).toBe("Enregistrer");
    expect(ligne(racine, "dessert").classList.contains("courante")).toBe(true);
    // Rien de changé : le formulaire se ferme sans rien envoyer.
    (form.querySelector(".enregistrer-envie") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(envois(connexion)).toEqual([]);
    expect(formulaire(racine)).toBeNull();
    (ligne(racine, "dessert").querySelector(".modifier-envie") as HTMLButtonElement).click();
    await stabiliser(panneau);
    saisir(formulaire(racine).querySelector("input[name=titre-envie]") as HTMLInputElement, "Choisir le dessert du dimanche");
    (formulaire(racine).querySelector(".enregistrer-envie") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toEqual({
      type: "kanban_familial/envie_proposee/modifier",
      envie_proposee_id: "dessert",
      version: 1,
      titre: "Choisir le dessert du dimanche",
    });
    connexion.rejeter({ code: "invalid_format", message: "Titre trop long.", champs: ["titre"] });
    await stabiliser(panneau);
    expect(texte(formulaire(racine).querySelector(".erreur-champ"))).toBe("Titre trop long.");
    (formulaire(racine).querySelector(".enregistrer-envie") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.resoudre({ envie_proposee: envieProposee({ titre: "Choisir le dessert du dimanche", version: 2 }) });
    await stabiliser(panneau);
    expect(texte(section(racine).querySelector(".statut-envies"))).toBe(
      "« Choisir le dessert du dimanche » enregistrée. Une demande déjà faite garde son ancien prix.",
    );
  });

  it("l'envie modifiée est retirée ailleurs : le formulaire se ferme", async () => {
    const { panneau, racine, connexion } = await parametres();
    (ligne(racine, "dessert").querySelector(".modifier-envie") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.emettreChangements([
      { collection: "envie_proposee", action: "modifie", id: "dessert", objet: envieProposee({ archive: true, version: 2 }) },
    ]);
    await stabiliser(panneau);
    expect(formulaire(racine)).toBeNull();
  });

  it("anglais : titres de la section et du formulaire", async () => {
    const { panneau, racine } = await parametres({ reglages: { langue: "en" } });
    expect(texte(section(racine).querySelector("h3"))).toBe("Wishes offered by parents");
    expect(texte(racine.querySelector(".prix-envie-param"))).toContain("Price of a wish written by a child");
    bouton(section(racine), "Add a wish")?.click();
    await stabiliser(panneau);
    expect(texte(formulaire(racine).querySelector(".enregistrer-envie"))).toBe("Add the wish · 5 stars");
  });

  it("ouverture par « envies:ajouter » (démonstration, « Gérer ») : le formulaire est ouvert", async () => {
    const connexion = new FausseConnexion();
    connexion.reponses["kanban_familial/utilisateurs"] = () => ({ utilisateurs: [] });
    const { panneau, racine } = await monterPanneau({
      connexion,
      instantane: instantane({ enviesProposees: enviesProposees() }),
    });
    (panneau as unknown as { ouvrirParametres: string }).ouvrirParametres = "envies:ajouter";
    (racine.querySelector("kf-entete button.roue") as HTMLButtonElement).click();
    await stabiliser(panneau);
    await stabiliser(panneau);
    expect(formulaire(racine)).not.toBeNull();
  });
});

// 1.6.0 (relecture P3-i) : au téléphone, une ligne d'envie ne doit plus élargir
// toutes les cartes des Paramètres. La mise en page n'est pas calculée ici :
// le bout en bout mesure la largeur réelle (captures.spec.ts, 390 px).
describe("Paramètres au téléphone : pas de débordement à droite", () => {
  it("la ligne d'une envie passe à la ligne, la colonne unique ne s'élargit plus", async () => {
    const { styles } = await import("../src/theme.ts");
    const { stylesEnvies } = await import("../src/theme-envies.ts");
    const css = styles.cssText.replace(/\s+/g, " ");
    const envies = stylesEnvies.cssText.replace(/\s+/g, " ").replace(/\/\*.*?\*\//g, "").replace(/\s+/g, " ");
    expect(css).toMatch(/\.etroit \.grille-parametres \{ (\/\*.*?\*\/ )?grid-template-columns: minmax\(0, 1fr\); \}/);
    expect(envies).toMatch(/\.ligne-param-envie \{ display: flex; flex-wrap: wrap;/);
    expect(envies).toMatch(/\.modifier-envie \{ flex: 1 1 160px; min-width: 0;/);
  });
});
