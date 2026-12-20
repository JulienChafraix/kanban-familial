// CA9 et CA28 : disposition téléphone.
import { afterEach, describe, expect, it } from "vitest";
import { vueGlobale } from "../src/etat/vues.ts";
import { ENFANT_1, ENFANT_2, instantane, MOI_ENFANT, MOI_PARENT, PARENT_A, quatreModeles, ticket } from "./outils/donnees.ts";
import { stylesModeles } from "../src/theme-modeles.ts";
import { fixerRect, pointeur } from "./outils/glisser.ts";
import { bouton, carte, monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(nettoyer);

describe("téléphone", () => {
  it("narrow : une colonne à la fois, avec des onglets", async () => {
    const tickets = [
      ticket({ assignes: [PARENT_A], statut: "a_faire", titre: "A" }),
      ticket({ assignes: [PARENT_A], statut: "en_cours", titre: "B" }),
      ticket({ assignes: [PARENT_A], statut: "en_cours", titre: "C" }),
    ];
    const { panneau, racine } = await monterPanneau({ narrow: true, instantane: instantane({ tickets }) });
    expect(racine.querySelector(".panneau.etroit")).not.toBeNull();
    expect(racine.querySelector("kf-tableau")).toBeNull();
    const onglets = tous(racine, ".onglets-colonnes [role=tab]");
    // « Mes tâches » : pas d'onglet Idées.
    expect(onglets.map(texte)).toEqual(["À faire 1", "En cours 2", "Attente 0", "Fait 0"]);
    expect(tous(racine, ".liste-mobile [data-carte]").map((c) => texte(c.querySelector(".titre")))).toEqual(["B", "C"]);
    onglets[0].click();
    await stabiliser(panneau);
    expect(tous(racine, ".liste-mobile [data-carte]").map((c) => texte(c.querySelector(".titre")))).toEqual(["A"]);
    onglets[2].click();
    await stabiliser(panneau);
    expect(texte(racine.querySelector(".liste-mobile .vide"))).toBe("Rien ici pour l'instant.");
  });

  it("« Mes tâches » d'un parent : bloc « À valider » à la place de l'onglet Idées", async () => {
    const idee = ticket({ statut: "idee", cree_par: ENFANT_1, titre: "Cabane" });
    const { racine } = await monterPanneau({ narrow: true, instantane: instantane({ tickets: [idee] }) });
    expect(texte(racine.querySelector("kf-a-valider"))).toContain("Cabane");
    // P3-m : réduit au départ, au téléphone.
    expect(racine.querySelector("kf-a-valider .contenu-repliable")?.hasAttribute("hidden")).toBe(true);
    expect(tous(racine, ".onglets-colonnes [role=tab]").map(texte)).not.toContain("Idées 1");
    expect(texte(racine.querySelector(".titre-mes-taches"))).toContain("0 en cours · 0 à faire · 0 en attente");
  });

  it("vue globale : onglet Idées présent", async () => {
    const { panneau, racine } = await monterPanneau({ narrow: true, instantane: instantane({ tickets: [ticket({ statut: "idee" })] }) });
    panneau["_vue"] = vueGlobale();
    await stabiliser(panneau);
    expect(texte(racine.querySelector(".onglets-colonnes [role=tab]"))).toBe("Idées 1");
  });

  it("« Go » et « Fini » selon les droits et la limite", async () => {
    const aFaire = ticket({ id: "a", assignes: [ENFANT_1], statut: "a_faire" });
    const enCours = ticket({ id: "b", assignes: [ENFANT_1], statut: "en_cours" });
    const autre = ticket({ id: "c", assignes: [ENFANT_2], statut: "a_faire" });
    const { panneau, racine, connexion } = await monterPanneau({
      narrow: true,
      instantane: instantane({ moi: MOI_ENFANT, tickets: [aFaire, enCours, autre] }),
    });
    // En cours : « Fini ».
    const fini = racine.querySelector(".bouton-rapide.fini") as HTMLButtonElement;
    expect(fini.getAttribute("aria-label")).toContain("Marquer comme fait");
    fini.click();
    await stabiliser(panneau);
    expect(connexion.commandes()[0]).toEqual({
      type: "kanban_familial/ticket/deplacer",
      ticket_id: "b",
      version: 1,
      statut: "fait",
    });
    connexion.rejeter({ code: "unauthorized", message: "Non." });
    await stabiliser(panneau);
    // À faire : « Go ».
    bouton(racine, "À faire")?.click();
    await stabiliser(panneau);
    const go = racine.querySelector(".bouton-rapide.go") as HTMLButtonElement;
    expect(go.getAttribute("aria-label")).toContain("Commencer");
    go.click();
    await stabiliser(panneau);
    expect(connexion.commandes()[1]).toMatchObject({ ticket_id: "a", statut: "en_cours" });
  });

  it("« Go » absent si la limite d'en-cours est atteinte ; rien sur le ticket d'un autre", async () => {
    const tickets = [
      ...Array.from({ length: 3 }, () => ticket({ assignes: [ENFANT_1], statut: "en_cours" })),
      ticket({ id: "a", assignes: [ENFANT_1], statut: "a_faire" }),
    ];
    const { panneau, racine } = await monterPanneau({
      narrow: true,
      instantane: instantane({ moi: MOI_ENFANT, tickets }),
    });
    bouton(racine, "À faire")?.click();
    await stabiliser(panneau);
    expect(carte(racine, "a")).not.toBeNull();
    expect(racine.querySelector(".bouton-rapide.go")).toBeNull();
    // Parent dans la vue globale : pas de bouton sur un ticket dont il n'est pas assigné.
    nettoyer();
    const autre = await monterPanneau({
      narrow: true,
      instantane: instantane({ moi: MOI_PARENT, tickets: [ticket({ assignes: [ENFANT_2], statut: "en_cours" })] }),
    });
    autre.panneau["_vue"] = vueGlobale();
    await stabiliser(autre.panneau);
    expect(autre.racine.querySelector(".bouton-rapide")).toBeNull();
  });

  it("dépôt sur un onglet de colonne : en fin de cette colonne", async () => {
    const t = ticket({ id: "a", assignes: [PARENT_A], statut: "en_cours" });
    const { panneau, racine, connexion } = await monterPanneau({
      narrow: true,
      instantane: instantane({ tickets: [t, ticket({ assignes: [PARENT_A], statut: "fait", fait_le: new Date().toISOString() })] }),
    });
    const onglets = tous(racine, ".onglets-colonnes [role=tab]");
    onglets.forEach((o, i) => fixerRect(o, i * 90, 0, 90, 50));
    fixerRect(racine.querySelector(".liste-mobile") as Element, 0, 60, 390, 600);
    const c = carte(racine, "a") as HTMLElement;
    fixerRect(c, 0, 70, 300, 80);
    c.dispatchEvent(pointeur("pointerdown", 50, 100));
    window.dispatchEvent(pointeur("pointermove", 60, 110));
    window.dispatchEvent(pointeur("pointermove", 3 * 90 + 45, 25));
    await stabiliser(panneau);
    expect(racine.querySelector(".onglets-colonnes .survolee")).not.toBeNull();
    window.dispatchEvent(pointeur("pointerup", 3 * 90 + 45, 25));
    await stabiliser(panneau);
    // Ordre omis : le serveur met le ticket en fin de la colonne Fait.
    expect(connexion.commandes()).toEqual([
      { type: "kanban_familial/ticket/deplacer", ticket_id: "a", version: 1, statut: "fait" },
    ]);
  });

  it("le bouton Menu émet hass-toggle-menu", async () => {
    const { panneau, racine } = await monterPanneau({ narrow: true, instantane: instantane() });
    let recu = 0;
    document.body.addEventListener("hass-toggle-menu", () => (recu += 1));
    (racine.querySelector('button[aria-label="Menu de Home Assistant"]') as HTMLButtonElement).click();
    expect(recu).toBe(1);
    expect(panneau).toBeTruthy();
  });
});

describe("liste des vues du téléphone (relecture, tour 1)", () => {
  const liste = (racine: ShadowRoot) => racine.querySelector("select.liste-vues") as HTMLSelectElement;
  const choisir = (racine: ShadowRoot, valeur: string) => {
    const select = liste(racine);
    select.value = valeur;
    select.dispatchEvent(new Event("change"));
  };

  it("la liste suit la vue réellement affichée, même après un choix de l'utilisateur", async () => {
    const { panneau, racine } = await monterPanneau({ narrow: true, instantane: instantane() });
    expect(liste(racine).value).toBe("mes-taches");
    // « Par personne » d'un parent lié ouvre « Mes tâches » : la liste le montre.
    choisir(racine, "personne");
    await stabiliser(panneau);
    expect(liste(racine).value).toBe("mes-taches");
    // Choix de l'utilisateur, puis changement de vue par le panneau.
    choisir(racine, "globale");
    await stabiliser(panneau);
    expect(liste(racine).value).toBe("globale");
    panneau["_choisirOnglet"]("projet");
    await stabiliser(panneau);
    expect(liste(racine).value).toBe("projet");
  });
});

describe("téléphone (P1-d)", () => {
  it("« + » flottant pour l'onglet courant ; la fiche passe en plein écran", async () => {
    const { panneau, racine, connexion } = await monterPanneau({ narrow: true, instantane: instantane() });
    const plus = racine.querySelector(".bouton-flottant") as HTMLButtonElement;
    expect(plus.dataset.creer).toBe("en_cours");
    expect(plus.getAttribute("aria-label")).toBe("Nouveau ticket");
    plus.click();
    await stabiliser(panneau);
    const dialogue = racine.querySelector("kf-fiche dialog") as HTMLElement;
    expect(dialogue.classList.contains("plein-ecran")).toBe(true);
    expect(dialogue.querySelector(".fiche-tete button.fermer")?.getAttribute("aria-label")).toBe("Fermer la fiche");
    expect(dialogue.querySelector(".fiche-pied button.enregistrer")).not.toBeNull();
    expect(connexion.commandes()).toEqual([]);
  });

  it("enfant : le « + » flottant propose une idée, en plein écran aussi", async () => {
    const { panneau, racine } = await monterPanneau({ narrow: true, instantane: instantane({ moi: MOI_ENFANT }) });
    const plus = racine.querySelector(".bouton-flottant") as HTMLButtonElement;
    expect(plus.dataset.creer).toBe("idee");
    expect(plus.getAttribute("aria-label")).toBe("J'ai une idée");
    plus.click();
    await stabiliser(panneau);
    const dialogue = racine.querySelector("kf-fiche dialog") as HTMLElement;
    expect(dialogue.classList.contains("plein-ecran")).toBe(true);
    expect(dialogue.classList.contains("simplifiee")).toBe(true);
  });
});

describe("modèles de tâches au téléphone (P3-e, CA25, 390 × 844)", () => {
  it("parent : paire de boutons du bas ; enfant : le « + » seul", async () => {
    const parent = await monterPanneau({ narrow: true, instantane: instantane({ modeles: quatreModeles() }) });
    const bas = parent.racine.querySelector(".boutons-bas") as HTMLElement;
    expect(tous(bas, "button").map((b) => b.className.split(" ")[0])).toEqual(["bouton-modeles", "bouton-nouveau"]);
    expect(parent.racine.querySelector(".bouton-flottant")).toBeNull();
    // « Nouveau ticket » ouvre la création comme le « + ».
    (bas.querySelector(".bouton-nouveau") as HTMLButtonElement).click();
    await stabiliser(parent.panneau);
    expect(parent.racine.querySelector("kf-fiche")).not.toBeNull();
    nettoyer();
    const enfant = await monterPanneau({
      narrow: true,
      instantane: instantane({ moi: MOI_ENFANT, modeles: [] }),
    });
    expect(enfant.racine.querySelector(".boutons-bas")).toBeNull();
    expect(enfant.racine.querySelector(".bouton-flottant")).not.toBeNull();
  });

  it("la feuille vient du bas, sous la poignée ; tient dans la hauteur, sans défilement horizontal", async () => {
    const { panneau, racine } = await monterPanneau({ narrow: true, instantane: instantane({ modeles: quatreModeles() }) });
    (racine.querySelector("[data-modeles]") as HTMLButtonElement).click();
    await stabiliser(panneau);
    const feuille = racine.querySelector("kf-menu-modeles section[role=dialog]") as HTMLElement;
    expect(feuille.classList.contains("feuille-bas")).toBe(true);
    expect(feuille.querySelector(".poignee-feuille")).not.toBeNull();
    const css = stylesModeles.cssText;
    expect(css).toMatch(/\.feuille-bas \{[^}]*left: 0;[^}]*right: 0;[^}]*bottom: 0;/);
    expect(css).toContain("max-height: calc(100dvh - 48px)");
    expect(css).toContain("overflow-wrap: anywhere");
  });

  it("cibles tactiles : boutons du bas 52 px, lignes 56 px, puces et segments 44 px", () => {
    const css = stylesModeles.cssText;
    expect(css).toContain("--kf-modele-bouton-bas: 52px");
    expect(css).toContain("--kf-modele-ligne: 56px");
    expect(css).toMatch(/\.boutons-bas button \{[^}]*min-height: var\(--kf-modele-bouton-bas\)/);
    expect((css.match(/min-height: 44px/g) ?? []).length).toBeGreaterThanOrEqual(5);
  });

  it("Paramètres › Modèles sur une colonne sous 600 px", async () => {
    const css = stylesModeles.cssText;
    expect(css).toMatch(/@media \(max-width: 600px\) \{\s*\.grille-modele \{\s*grid-template-columns: 1fr;/);
    const { panneau, racine } = await monterPanneau({ narrow: true, instantane: instantane({ modeles: quatreModeles() }) });
    panneau["_ouvrirParametres"]("modeles");
    await stabiliser(panneau);
    expect(racine.querySelector("kf-param-modeles .liste-param-modeles")).not.toBeNull();
  });
});

// 1.6.0 (constat 9 de la relecture P3-i) : l'en-tête du téléphone. La largeur
// réelle (360, 390 et 412 px) est mesurée par le bout en bout (captures.spec.ts).
describe("téléphone : en-tête", () => {
  it("avec la liste des vues, le titre n'est plus réduit à « K » : il reste pour les lecteurs d'écran ; la roue est mdi:cog", async () => {
    const { panneau, racine } = await monterPanneau({ narrow: true, instantane: instantane() });
    const h1 = racine.querySelector("kf-entete header h1") as HTMLElement;
    expect(texte(h1)).toBe("Kanban familial");
    expect(h1.classList.contains("visuellement-cache")).toBe(true);
    expect(racine.querySelector("kf-entete .liste-vues")).not.toBeNull();
    // « + » poussé à droite par un espace ; la roue finit la dernière ligne.
    expect(racine.querySelector("kf-entete header > .espace + .creer, kf-entete header > .espace ~ .creer")).not.toBeNull();
    const roue = racine.querySelector("kf-entete button.roue") as HTMLButtonElement;
    const trace = roue.querySelector("svg path") as SVGPathElement;
    expect(trace.getAttribute("fill")).toBe("currentColor");
    expect(trace.getAttribute("d")).toMatch(/^M12,15\.5A3\.5,3\.5 0 0,1 8\.5,12A3\.5,3\.5 0 0,1 12,8\.5/);
    expect(trace.getAttribute("stroke")).toBeNull();
    // Dans les Paramètres, sans liste des vues : le titre se voit.
    roue.click();
    await stabiliser(panneau);
    const titre = racine.querySelector("kf-entete header h1") as HTMLElement;
    expect(texte(titre)).toBe("Kanban familial");
    expect(titre.classList.contains("visuellement-cache")).toBe(false);
  });

  it("CSS : la roue en dernier, à droite (même marge que le menu à gauche)", async () => {
    const { stylesEnfants } = await import("../src/theme-enfants.ts");
    const css = stylesEnfants.cssText.replace(/\/\*.*?\*\//gs, "").replace(/\s+/g, " ");
    expect(css).toContain(".etroit .entete:not(.entete-enfants) .roue { order: 30; flex: none; margin-left: auto; }");
  });
});
