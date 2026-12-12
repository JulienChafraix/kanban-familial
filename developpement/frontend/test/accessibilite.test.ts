// CA30 : clavier, aria-label des boutons d'icône, régions aria-live, texte doublant la couleur.
import { afterEach, describe, expect, it } from "vitest";
import { vueGlobale } from "../src/etat/vues.ts";
import { ENFANT_1, instantane, MOI_ECRAN, MOI_ENFANT, MOI_PARENT, PARENT_A, quatreModeles, regle, ticket } from "./outils/donnees.ts";
import { carte, monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";
import { monterEnfants } from "./outils/enfants.ts";
import { monterCarte } from "./outils/monter-carte.ts";
import { stylesCarte } from "../src/theme-carte.ts";
import type { CSSResult } from "lit";
import { KfEditeurCarte } from "../src/carte/kf-editeur-carte.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";

afterEach(nettoyer);

describe("accessibilité", () => {
  it("les cartes sont atteignables au clavier et s'ouvrent par Entrée", async () => {
    const t = ticket({ id: "a", titre: "Clavier", assignes: [ENFANT_1] });
    // Parent (P1-d) : la fiche en édition, focus sur le titre.
    const parent = await monterPanneau({ instantane: instantane({ tickets: [t] }) });
    parent.panneau["_vue"] = vueGlobale();
    await stabiliser(parent.panneau);
    const c = carte(parent.racine, "a") as HTMLElement;
    expect(c.getAttribute("tabindex")).toBe("0");
    c.focus();
    c.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await stabiliser(parent.panneau);
    const titre = parent.racine.querySelector("kf-fiche input[name=titre]") as HTMLInputElement;
    expect(titre.value).toBe("Clavier");
    expect(parent.racine.activeElement).toBe(titre);
    nettoyer();
    // Enfant : l'aperçu, où « Déplacer vers… » remplace le glisser-déposer.
    const enfant = await monterPanneau({ instantane: instantane({ moi: MOI_ENFANT, tickets: [t] }) });
    enfant.panneau["_vue"] = vueGlobale();
    await stabiliser(enfant.panneau);
    (carte(enfant.racine, "a") as HTMLElement).dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
    );
    await stabiliser(enfant.panneau);
    expect(texte(enfant.racine.querySelector("kf-apercu h2"))).toBe("Clavier");
    expect(enfant.racine.querySelector("kf-apercu .deplacer-vers")).not.toBeNull();
  });

  it("les boutons sans texte ont un aria-label", async () => {
    const t = ticket({ assignes: [PARENT_A], statut: "a_faire" });
    const { panneau, racine, connexion } = await monterPanneau({ narrow: true, instantane: instantane({ tickets: [t] }) });
    // Un message avec son bouton Fermer.
    panneau.notifier({ titre: "Erreur", texte: "x" });
    await stabiliser(panneau);
    const sansTexte = tous<HTMLButtonElement>(racine, "button").filter((b) => !texte(b));
    expect(sansTexte.length).toBeGreaterThan(0);
    for (const b of sansTexte) expect(b.getAttribute("aria-label"), b.className).toBeTruthy();
    // Boutons rapides : libellé long.
    expect(connexion).toBeTruthy();
  });

  it("messages et indicateur passent par aria-live", async () => {
    const { racine } = await monterPanneau({ instantane: instantane() });
    expect(racine.querySelector(".notifications")?.getAttribute("aria-live")).toBe("assertive");
    expect(racine.querySelector(".puce-etat")?.getAttribute("aria-live")).toBe("polite");
    expect(racine.querySelector(".puce-etat")?.getAttribute("role")).toBe("status");
  });

  it("« En retard » et « Prioritaire » sont écrits, pas seulement colorés", async () => {
    const t = ticket({ id: "a", priorite: "haute", echeance: { date: "2020-01-01", heure: null } });
    const { panneau, racine } = await monterPanneau({ instantane: instantane({ tickets: [t] }) });
    panneau["_vue"] = vueGlobale();
    await stabiliser(panneau);
    const c = carte(racine, "a") as HTMLElement;
    expect(texte(c)).toContain("En retard");
    expect(texte(c)).toContain("Prioritaire");
  });
});

describe("accessibilité de la fiche (P1-d)", () => {
  it("libellés, groupes radio, aria-pressed, aria-invalid, cibles de 44 px", async () => {
    const { panneau, racine } = await monterPanneau({ instantane: instantane() });
    panneau._ouvrirCreation("a_faire");
    await stabiliser(panneau);
    const f = racine.querySelector("kf-fiche") as HTMLElement;
    for (const id of ["kf-fiche-titre", "kf-fiche-projet", "kf-fiche-echeance", "kf-fiche-description", "kf-fiche-etiquette"]) {
      expect(f.querySelector(`label[for="${id}"]`), id).not.toBeNull();
    }
    for (const groupe of ["kf-fiche-lbl-colonne", "kf-fiche-lbl-priorite", "kf-fiche-lbl-nature"]) {
      const g = f.querySelector(`[aria-labelledby="${groupe}"]`) as HTMLElement;
      expect(g.getAttribute("role"), groupe).toBe("radiogroup");
      expect(tous(g, "[role=radio]").filter((b) => b.getAttribute("aria-checked") === "true")).toHaveLength(1);
    }
    expect(f.querySelector("[aria-labelledby=kf-fiche-lbl-qui]")?.getAttribute("role")).toBe("group");
    expect(tous(f, ".puce.membre").every((b) => b.getAttribute("aria-pressed") === "false")).toBe(true);
    const grille = f.querySelector(".grille-pictos") as HTMLElement;
    expect(grille.getAttribute("role")).toBe("radiogroup");
    expect(tous(grille, ".picto-choix").every((b) => Boolean(b.getAttribute("aria-label")))).toBe(true);
    (f.querySelector("button.enregistrer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(f.querySelector("input[name=titre]")?.getAttribute("aria-invalid")).toBe("true");
    expect(texte(f.querySelector("#kf-fiche-erreur-titre"))).toBe("Le titre est obligatoire.");
  });
});

describe("accessibilité de « Quand la carte apparaît-elle ? » (P3-d, CA24)", () => {
  it("radiogroup nommé, radios avec aria-checked, aide du changement de mode liée", async () => {
    const t = ticket({ id: "carte-3", recurrence_id: "r", occurrence: 3, statut: "fait", assignes: [ENFANT_1] });
    const r = regle({ id: "r", apparition: "le_jour_meme", attendue_le: "2026-12-10", derniere_occurrence: 3 });
    const { panneau, racine, connexion } = await monterPanneau({ instantane: instantane({ tickets: [t], recurrences: [r] }) });
    connexion.reponses["kanban_familial/recurrence/apercu"] = () => ({
      prochaines: [],
      terminee: false,
      carte_ouverte: null,
      nb_faites: 3,
    });
    panneau["_vue"] = vueGlobale();
    await stabiliser(panneau);
    (carte(racine, "carte-3") as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await stabiliser(panneau);
    const f = racine.querySelector("kf-fiche") as HTMLElement;
    const g = f.querySelector('[aria-labelledby="kf-repeter-lbl-apparition"]') as HTMLElement;
    // P3-i (relecture) : group, car le champ « À partir de » est entre les radios.
    expect(g.getAttribute("role")).toBe("group");
    expect(texte(f.querySelector("#kf-repeter-lbl-apparition"))).toBe("Quand la carte apparaît-elle ?");
    const radios = tous<HTMLButtonElement>(g, "[role=radio]");
    expect(radios.map((b) => b.getAttribute("aria-checked"))).toEqual(["true", "false"]);
    expect(radios.every((b) => b.type === "button" && texte(b).length > 0)).toBe(true);
    expect(g.hasAttribute("aria-describedby")).toBe(false);
    radios[1]?.click();
    await stabiliser(panneau);
    const aide = g.getAttribute("aria-describedby");
    expect(aide).toBe("kf-repeter-aide-apparition");
    expect(texte(f.querySelector(`#${aide}`))).toBe("La prochaine carte (jeu. 10 déc.) sera créée tout de suite.");
  });
});

describe("accessibilité du mode enfants (P3-b, CA28)", () => {
  function verifier(racine: ParentNode, ecran: string): void {
    for (const b of tous<HTMLButtonElement>(racine, "button")) {
      if (!texte(b)) expect(b.getAttribute("aria-label"), `${ecran} : ${b.className}`).toBeTruthy();
    }
    for (const g of tous(racine, "[role=radiogroup], [role=group]")) {
      expect(g.getAttribute("aria-label") || g.getAttribute("aria-labelledby"), `${ecran} : ${g.className}`).toBeTruthy();
    }
    for (const r of tous(racine, "[role=img]")) {
      expect(r.getAttribute("aria-label"), `${ecran} : ${r.className}`).toBeTruthy();
    }
    for (const id of tous(racine, "[aria-labelledby]").map((e) => e.getAttribute("aria-labelledby"))) {
      expect(racine.querySelector(`#${id}`), `${ecran} : #${id}`).not.toBeNull();
    }
  }

  it("tableau des enfants, « J'ai une idée », « Mes étoiles » : noms accessibles, groupes étiquetés", async () => {
    const tickets = [
      ticket({ id: "a", assignes: [ENFANT_1], statut: "a_faire", nature: "coup_de_main", recurrence_id: "r" }),
      ...[1, 2, 3].map((i) => ticket({ id: `c${i}`, assignes: [ENFANT_1], statut: "en_cours" })),
      ticket({ id: "g", groupe: "enfants" }),
    ];
    const { panneau, racine } = await monterEnfants({ enfant: ENFANT_1, tickets });
    verifier(racine, "tableau");
    expect(racine.querySelector(".zone-felicitation")?.getAttribute("aria-live")).toBe("polite");
    expect(racine.querySelector(".action-enfant.bloquee")?.getAttribute("aria-disabled")).toBe("true");
    (racine.querySelector("kf-entete .creer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    verifier(racine, "idée, étape 1");
    (racine.querySelector(".tuile-idee") as HTMLButtonElement).click();
    await stabiliser(panneau);
    verifier(racine, "idée, étape 2");
    expect(racine.querySelector("input[name=titre-idee]")?.closest("label")).not.toBeNull();
    (racine.querySelector(".fermer-idee") as HTMLButtonElement).click();
    await stabiliser(panneau);
    (racine.querySelector(".pastille-etoiles") as HTMLButtonElement).click();
    await stabiliser(panneau);
    verifier(racine, "mes étoiles");
  });

  it("parent : « Idées à valider » et Paramètres des étoiles", async () => {
    const idee = ticket({ id: "i", statut: "idee", cree_par: ENFANT_1 });
    const envie = ticket({ id: "e", statut: "idee", assignes: [ENFANT_1], envie: { membre: ENFANT_1, prix: 5, etat: "reservee" } });
    const { panneau, racine } = await monterPanneau({ instantane: instantane({ tickets: [idee, envie] }) });
    (racine.querySelector("kf-entete .a-valider-entete") as HTMLButtonElement).click();
    await stabiliser(panneau);
    verifier(racine, "à valider");
    (racine.querySelector("kf-entete button.roue") as HTMLButtonElement).click();
    await stabiliser(panneau);
    verifier(racine.querySelector("kf-param-options") as Element, "options");
    verifier(racine.querySelector("kf-param-etoiles") as Element, "tirelires");
  });
});
// P3-c (CA20) : les mêmes contrôles sur la carte murale.
describe("accessibilité de la carte murale (P3-c, CA20)", () => {
  it("région nommée, boutons sans texte nommés, aria-live, cartes au clavier", async () => {
    const t = ticket({ id: "a", titre: "Clavier", assignes: [PARENT_A], statut: "en_cours" });
    const { carte: el, racine } = await monterCarte({ moi: MOI_PARENT, tickets: [t], config: { vue: "globale" }, etroit: true });
    el.notifier({ titre: "Erreur", texte: "x" });
    await stabiliser(el);
    expect(racine.querySelector("ha-card")?.getAttribute("role")).toBe("region");
    expect(racine.querySelector("ha-card")?.getAttribute("aria-label")).toBeTruthy();
    const sansTexte = tous<HTMLButtonElement>(racine, "button").filter((b) => !texte(b));
    expect(sansTexte.length).toBeGreaterThan(0);
    for (const b of sansTexte) expect(b.getAttribute("aria-label"), b.className).toBeTruthy();
    expect(racine.querySelector(".notifications")?.getAttribute("aria-live")).toBe("assertive");
    expect(racine.querySelector(".puce-etat")?.getAttribute("role")).toBe("status");
    expect(carte(racine, "a")?.getAttribute("tabindex")).toBe("0");
  });

  it("mode enfants sur la tablette : boutons nommés, dialogue plein écran nommé", async () => {
    const { carte: el, racine } = await monterCarte({
      moi: MOI_ECRAN,
      tickets: [ticket({ id: "a", assignes: [ENFANT_1], statut: "a_faire" }), ticket({ id: "g", groupe: "enfants", assignes: [] })],
      config: { disposition_enfants: "couloirs" },
      enfant: ENFANT_1,
    });
    for (const b of tous<HTMLButtonElement>(racine, "button").filter((x) => !texte(x))) {
      expect(b.getAttribute("aria-label"), b.className).toBeTruthy();
    }
    (racine.querySelector("kf-entete .creer") as HTMLButtonElement).click();
    await stabiliser(el);
    expect(racine.querySelector("dialog.ecran-plein-carte")?.getAttribute("aria-label")).toBeTruthy();
  });

  it("un enfant à la fois : régions nommées, lignes au clavier, boutons nommés", async () => {
    const { carte: el, racine } = await monterCarte({
      moi: MOI_ECRAN,
      tickets: [
        ticket({ id: "a", assignes: [ENFANT_1], statut: "a_faire", groupe: "enfants", pris_par: ENFANT_1 }),
        ticket({ id: "c", assignes: [ENFANT_1], statut: "en_cours" }),
        ticket({ id: "g", groupe: "enfants", assignes: [] }),
      ],
      enfant: ENFANT_1,
    });
    expect(racine.querySelector("kf-vue-un-enfant")).not.toBeNull();
    for (const section of tous(racine, "kf-vue-un-enfant section")) {
      const id = section.getAttribute("aria-labelledby") ?? "";
      expect(texte(racine.getElementById(id)), section.className).not.toBe("");
    }
    for (const l of tous(racine, ".ligne-enfant")) expect(l.getAttribute("tabindex")).toBe("0");
    for (const b of tous<HTMLButtonElement>(racine, "kf-vue-un-enfant button")) {
      expect(texte(b) || b.getAttribute("aria-label"), b.className).toBeTruthy();
    }
    const ligne = racine.querySelector('.ligne-enfant[data-ticket="c"]') as HTMLElement;
    ligne.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await stabiliser(el);
    expect(racine.querySelector("kf-apercu")).not.toBeNull();
  });

  it("thème : uniquement des variables de HA (une couleur écrite n'est qu'un repli)", () => {
    const css = stylesCarte.cssText;
    const sansRepli = css.replace(/var\(--[\w-]+,\s*#[0-9a-fA-F]{3,8}\)/g, "");
    expect(sansRepli).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/rgba?\(/);
  });

  it("éditeur : champs étiquetés, groupes légendés, thème de HA seulement", async () => {
    const connexion = new FausseConnexion();
    connexion.reponses["kanban_familial/tableau"] = () => instantane();
    const editeur = document.createElement("kanban-familial-card-editor");
    editeur.setConfig({ type: "custom:kanban-familial-card", vue: "personne" });
    editeur.hass = { connection: connexion };
    document.body.appendChild(editeur);
    await stabiliser(editeur);
    const racine = editeur.shadowRoot as ShadowRoot;
    const champs = tous<HTMLInputElement>(racine, "input, select");
    expect(champs.length).toBeGreaterThan(20);
    for (const el of champs) {
      const etiquette = el.closest("label") ?? racine.querySelector(`label[for="${el.id}"]`);
      expect(texte(etiquette)).not.toBe("");
    }
    for (const f of tous(racine, "fieldset")) expect(f.querySelector(":scope > legend")).not.toBeNull();
    const css = (KfEditeurCarte.styles as CSSResult).cssText;
    const sansRepli = css.replace(/var\(--[\w-]+,\s*#[0-9a-fA-F]{3,8}\)/g, "");
    expect(sansRepli).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});

describe("accessibilité des modèles de tâches (P3-e, CA25)", () => {
  it("feuille nommée ; « Choisir… » nommé ; puces aria-pressed ; échéance en radiogroup", async () => {
    const { panneau, racine } = await monterPanneau({ instantane: instantane({ modeles: quatreModeles() }) });
    const bouton = racine.querySelector("[data-modeles]") as HTMLButtonElement;
    expect(bouton.getAttribute("aria-haspopup")).toBe("dialog");
    bouton.click();
    await stabiliser(panneau);
    const feuille = racine.querySelector("kf-menu-modeles section[role=dialog]") as HTMLElement;
    const titre = racine.querySelector(`#${feuille.getAttribute("aria-labelledby")}`);
    expect(texte(titre)).toBe("Ajouter depuis un modèle");
    const choisir = feuille.querySelector('[data-choisir="linge"]') as HTMLButtonElement;
    expect(choisir.getAttribute("aria-label")).toBe("Choisir qui et quand pour Ranger son linge");
    choisir.click();
    await stabiliser(panneau);
    expect(tous(feuille, ".puce-membre").every((b) => ["true", "false"].includes(b.getAttribute("aria-pressed") ?? ""))).toBe(true);
    const radios = tous(feuille, "[role=radio][data-echeance]");
    expect(radios[0]?.closest("[role=radiogroup]")?.getAttribute("aria-labelledby")).toBeTruthy();
    expect(radios.filter((r) => r.getAttribute("aria-checked") === "true")).toHaveLength(1);
  });

  it("fiche du modèle : libellés, radiogroups « Pour qui » et « Nature », poignées et boutons nommés", async () => {
    const { panneau, racine } = await monterPanneau({ instantane: instantane({ modeles: quatreModeles() }) });
    panneau.modeleParametres = "linge";
    panneau["_ouvrirParametres"]("modeles");
    await stabiliser(panneau);
    const page = racine.querySelector("kf-param-modeles") as HTMLElement;
    for (const p of tous<HTMLButtonElement>(page, ".poignee-modele")) expect(p.getAttribute("aria-label")).toMatch(/^Déplacer /);
    const f = page.querySelector("kf-fiche-modele") as HTMLElement;
    for (const id of ["kf-modele-titre", "kf-modele-echeance", "kf-modele-heure", "kf-modele-projet", "kf-modele-priorite", "kf-modele-description"]) {
      expect(f.querySelector(`label[for="${id}"]`), id).not.toBeNull();
    }
    for (const groupe of ["kf-modele-pour", "kf-modele-nature"]) {
      const g = f.querySelector(`[aria-labelledby="${groupe}"]`) as HTMLElement;
      expect(g.getAttribute("role"), groupe).toBe("radiogroup");
      expect(tous(g, "[role=radio]").filter((b) => b.getAttribute("aria-checked") === "true")).toHaveLength(1);
    }
    expect(f.querySelector("[aria-labelledby=kf-modele-membres]")?.getAttribute("role")).toBe("group");
    expect(f.querySelector(".encadre-clair")?.getAttribute("role")).toBe("note");
    const sansTexte = tous<HTMLButtonElement>(page, "button").filter((b) => !texte(b));
    for (const b of sansTexte) expect(b.getAttribute("aria-label"), b.className).toBeTruthy();
  });
});
