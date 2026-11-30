// Lot P3-c, CA10 : éditeur visuel de la carte (analyse 3.5).
import { afterEach, describe, expect, it } from "vitest";
import "../src/kanban-familial-panel.ts";
import { ELEMENT_EDITEUR } from "../src/carte/chargeur.ts";
import { KfEditeurCarte } from "../src/carte/kf-editeur-carte.ts";
import type { VueEnregistree } from "../src/etat/vues-enregistrees.ts";
import { ecrireDonnees } from "../src/etat/vues-enregistrees.ts";
import { instantane, membres, projets } from "./outils/donnees.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(() => nettoyer());

const vueEnregistree = (champs: Partial<VueEnregistree> = {}): VueEnregistree => ({
  id: "v1",
  nom: "Maison du soir",
  type: "globale",
  projets: ["maison", "quotidien"],
  membres: null,
  groupe: null,
  regroupement: "projet",
  epinglee: false,
  ...champs,
});

interface Options {
  config?: Record<string, unknown>;
  vues?: VueEnregistree[];
  /** Le Kanban ne répond pas à kanban_familial/tableau. */
  injoignable?: boolean;
  /** Un projet et un membre archivés dans la réponse. */
  archives?: boolean;
}

async function monterEditeur(options: Options = {}) {
  const connexion = new FausseConnexion();
  const liste = membres();
  const projetsListe = projets();
  if (options.archives) {
    liste.push({ ...liste[0], id: "ancien", prenom: "Ancien", archive: true });
    projetsListe.push({ ...projetsListe[0], id: "vieux", nom: "Vieux projet", archive: true });
  }
  connexion.reponses["kanban_familial/tableau"] = () => {
    if (options.injoignable) throw { code: "not_loaded", message: "absent" };
    return instantane({ membres: liste, projets: projetsListe });
  };
  connexion.reponses["frontend/get_user_data"] = () => ({ value: ecrireDonnees(options.vues ?? []) });
  const editeur = document.createElement(ELEMENT_EDITEUR) as KfEditeurCarte;
  editeur.setConfig({ type: "custom:kanban-familial-card", ...(options.config ?? {}) });
  editeur.hass = { connection: connexion };
  const evenements: CustomEvent[] = [];
  // Écouté sur le document : l'événement doit traverser l'ombre et remonter.
  const ecouter = (e: Event) => evenements.push(e as CustomEvent);
  document.addEventListener("config-changed", ecouter);
  document.body.appendChild(editeur);
  await stabiliser(editeur);
  const racine = editeur.shadowRoot as ShadowRoot;
  const derniere = () => evenements[evenements.length - 1]?.detail.config as Record<string, unknown>;
  return { editeur, racine, connexion, evenements, derniere, fin: () => document.removeEventListener("config-changed", ecouter) };
}

function champ<T extends HTMLElement = HTMLInputElement>(racine: ShadowRoot, selecteur: string): T {
  const el = racine.querySelector<T>(selecteur);
  if (!el) throw new Error(`absent : ${selecteur}`);
  return el;
}

function cocher(el: HTMLInputElement): void {
  el.click();
}

function saisir(el: HTMLInputElement, valeur: string, evenement = "input"): void {
  el.value = valeur;
  el.dispatchEvent(new Event(evenement, { bubbles: true, composed: true }));
}

function choisir(el: HTMLSelectElement, valeur: string): void {
  el.value = valeur;
  el.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
}

describe("éditeur visuel de la carte (CA10)", () => {
  it("défini par le bundle, à l'élément attendu par le chargeur", () => {
    expect(customElements.get(ELEMENT_EDITEUR)).toBe(KfEditeurCarte);
  });

  it("en français : les six rubriques et leurs champs", async () => {
    const { racine } = await monterEditeur({ config: { vue: "personne", mode_enfants: "auto" } });
    const rubriques = tous(racine, "form > fieldset > legend").map(texte);
    expect(rubriques).toEqual(["Affichage", "Vue de départ", "Filtres", "Colonnes", "Mode enfants", "Tablette"]);
    const libelles = tous(racine, "label").map(texte);
    for (const attendu of [
      "Titre",
      "Confortable",
      "Compacte",
      "Comme le panneau",
      "Globale",
      "Par projet",
      "Par personne ou groupe",
      "Partir d'une vue enregistrée",
      "Quotidien",
      "Parent A",
      "Groupe",
      "Idées",
      "À faire",
      "En cours",
      "En attente",
      "Fait",
      "Automatique",
      "Oui",
      "Non",
      "Un enfant à la fois",
      "Tous les enfants",
      "Retour automatique (minutes)",
    ]) {
      expect(libelles, attendu).toContain(attendu);
    }
    expect(texte(racine.querySelector("form"))).toContain("Automatique : allumé sur l'écran partagé et pour la vue des enfants.");
    expect(texte(racine.querySelector("form"))).toContain("Au moins une colonne.");
    expect(texte(racine.querySelector("form"))).toContain("« Mes tâches », ou le groupe Enfants sur l'écran partagé.");
  });

  it("lit les projets, membres et groupes actifs, et les vues enregistrées de ce compte", async () => {
    const { racine, connexion } = await monterEditeur({ archives: true, config: { vue: "personne" }, vues: [vueEnregistree()] });
    expect(connexion.envoyes.map((m) => m.type)).toEqual(["kanban_familial/tableau", "frontend/get_user_data"]);
    const projetsCoches = tous<HTMLInputElement>(racine, "input[name=projets]").map((i) => i.value);
    expect(projetsCoches).toEqual(["quotidien", "maison", "vacances", "ecole"]);
    const personnes = tous<HTMLInputElement>(racine, "input[name=membres]").map((i) => i.value);
    expect(personnes).toEqual(["parent_a", "parent_b", "enfant_1", "enfant_2"]);
    const groupes = tous<HTMLOptionElement>(racine, "#kf-ed-groupe option").map((o) => o.value);
    expect(groupes).toEqual(["", "parents", "enfants", "tout_le_monde"]);
    const vues = tous<HTMLOptionElement>(racine, "#kf-ed-vue-enregistree option").map(texte);
    expect(vues).toEqual(["Choisir une vue…", "Maison du soir"]);
  });

  it("hass réaffecté avec la même connexion : pas de nouvelle lecture", async () => {
    const { editeur, connexion } = await monterEditeur();
    const avant = connexion.envoyes.length;
    for (let i = 0; i < 5; i += 1) editeur.hass = { connection: connexion };
    await stabiliser(editeur);
    expect(connexion.envoyes).toHaveLength(avant);
  });

  it("chaque changement émet config-changed (bubbles, composed), configuration complète, clés de HA et inconnues gardées", async () => {
    const config = {
      grid_options: { columns: 9, rows: 11 },
      visibility: [{ condition: "user", users: ["x"] }],
      view_layout: { position: "main" },
      colones: ["fait"],
      titre: "Nos tâches",
    };
    const { racine, evenements, derniere } = await monterEditeur({ config });
    saisir(champ(racine, "#kf-ed-titre"), "Cuisine");
    expect(evenements).toHaveLength(1);
    const e = evenements[0];
    expect(e.bubbles).toBe(true);
    expect(e.composed).toBe(true);
    expect(derniere()).toEqual({
      type: "custom:kanban-familial-card",
      grid_options: { columns: 9, rows: 11 },
      visibility: [{ condition: "user", users: ["x"] }],
      view_layout: { position: "main" },
      colones: ["fait"],
      titre: "Cuisine",
    });
  });

  it("chaque champ change sa clé", async () => {
    const { racine, derniere, editeur } = await monterEditeur();
    cocher(champ(racine, "input[name=taille][value=compacte]"));
    expect(derniere().taille).toBe("compacte");
    cocher(champ(racine, "input[name=vue][value=globale]"));
    expect(derniere().vue).toBe("globale");
    await stabiliser(editeur);
    cocher(champ(racine, "input[name=regroupement][value=personne]"));
    expect(derniere().regroupement).toBe("personne");
    cocher(champ(racine, "input[name=projets][value=maison]"));
    cocher(champ(racine, "input[name=projets][value=quotidien]"));
    // Dans l'ordre des projets, pas dans l'ordre des clics.
    expect(derniere().projets).toEqual(["quotidien", "maison"]);
    cocher(champ(racine, "input[name=vue][value=personne]"));
    await stabiliser(editeur);
    cocher(champ(racine, "input[name=membres][value=enfant_2]"));
    expect(derniere().membres).toEqual(["enfant_2"]);
    choisir(champ<HTMLSelectElement>(racine, "#kf-ed-groupe"), "enfants");
    expect(derniere().groupe).toBe("enfants");
    cocher(champ(racine, "input[name=colonnes][value=idee]"));
    expect(derniere().colonnes).toEqual(["a_faire", "en_cours", "en_attente", "fait"]);
    cocher(champ(racine, "input[name=disposition_enfants][value=couloirs]"));
    expect(derniere().disposition_enfants).toBe("couloirs");
    cocher(champ(racine, "input[name=mode_enfants][value=non]"));
    expect(derniere().mode_enfants).toBe("non");
    saisir(champ(racine, "#kf-ed-retour"), "15", "change");
    expect(derniere().retour_auto).toBe(15);
    await stabiliser(editeur);
    // La disposition n'a pas de sens sans mode enfants.
    expect(racine.querySelector("input[name=disposition_enfants]")).toBeNull();
    expect(editeur.config.retour_auto).toBe(15);
  });

  it("une valeur par défaut est retirée, sauf celles de getStubConfig", async () => {
    const { racine, derniere, editeur } = await monterEditeur({
      config: { titre: "Kanban", vue: "globale", regroupement: "projet", taille: "compacte", colonnes: ["fait"] },
    });
    cocher(champ(racine, "input[name=regroupement][value=aucun]"));
    expect("regroupement" in derniere()).toBe(false);
    cocher(champ(racine, "input[name=taille][value=confortable]"));
    expect(derniere().taille).toBe("confortable");
    await stabiliser(editeur);
    for (const s of ["idee", "a_faire", "en_cours", "en_attente"]) cocher(champ(racine, `input[name=colonnes][value=${s}]`));
    expect("colonnes" in derniere()).toBe(false);
    cocher(champ(racine, "input[name=projets][value=maison]"));
    cocher(champ(racine, "input[name=projets][value=maison]"));
    expect("projets" in derniere()).toBe(false);
    expect(derniere().titre).toBe("Kanban");
  });

  it("une vue enregistrée choisie recopie ses réglages et son nom ; un changement à la main l'oublie", async () => {
    const vues = [vueEnregistree(), vueEnregistree({ id: "v2", nom: "Enfants", type: "personne", groupe: "enfants", projets: null, regroupement: "aucun" })];
    const { racine, derniere, editeur } = await monterEditeur({ vues, config: { colonnes: ["a_faire", "fait"] } });
    const select = champ<HTMLSelectElement>(racine, "#kf-ed-vue-enregistree");
    choisir(select, "v1");
    expect(derniere()).toEqual({
      type: "custom:kanban-familial-card",
      colonnes: ["a_faire", "fait"],
      vue: "globale",
      projets: ["maison", "quotidien"],
      regroupement: "projet",
      vue_enregistree: "Maison du soir",
    });
    expect(select.value).toBe("");
    await stabiliser(editeur);
    expect(texte(racine.querySelector("form"))).toContain(
      "Copiée de la vue « Maison du soir ». Changer cette vue ensuite ne change pas la carte.",
    );
    choisir(select, "v2");
    expect(derniere()).toMatchObject({ vue: "personne", groupe: "enfants", vue_enregistree: "Enfants" });
    expect("projets" in derniere()).toBe(false);
    expect("regroupement" in derniere()).toBe(false);
    await stabiliser(editeur);
    cocher(champ(racine, "input[name=vue][value=globale]"));
    expect("vue_enregistree" in derniere()).toBe(false);
  });

  it("sans vue enregistrée : la liste est désactivée, avec une phrase", async () => {
    const { racine } = await monterEditeur();
    expect(champ<HTMLSelectElement>(racine, "#kf-ed-vue-enregistree").disabled).toBe(true);
    expect(texte(racine.querySelector("form"))).toContain("Aucune vue enregistrée sur ce compte.");
  });

  it("la dernière colonne cochée ne se décoche pas", async () => {
    const { racine, evenements, editeur } = await monterEditeur({ config: { colonnes: ["fait"] } });
    const fait = champ(racine, "input[name=colonnes][value=fait]");
    expect(fait.getAttribute("aria-disabled")).toBe("true");
    expect(fait.getAttribute("aria-describedby")).toBe("kf-ed-colonnes-aide");
    cocher(fait);
    await stabiliser(editeur);
    expect(fait.checked).toBe(true);
    expect(evenements).toHaveLength(0);
    expect(champ(racine, "input[name=colonnes][value=idee]").getAttribute("aria-disabled")).toBe("false");
  });

  it("un identifiant introuvable reste affiché, coché, avec « (introuvable) »", async () => {
    const { racine, derniere } = await monterEditeur({
      archives: true,
      config: { vue: "personne", projets: ["vieux", "maison"], membres: ["ancien"], groupe: "disparu" },
    });
    const vieux = champ(racine, "input[name=projets][value=vieux]");
    expect(vieux.checked).toBe(true);
    expect(texte(vieux.closest("label"))).toBe("vieux (introuvable)");
    expect(texte(champ(racine, "input[name=membres][value=ancien]").closest("label"))).toBe("ancien (introuvable)");
    const groupe = champ<HTMLSelectElement>(racine, "#kf-ed-groupe");
    expect(groupe.value).toBe("disparu");
    expect(texte(groupe.selectedOptions[0])).toBe("disparu (introuvable)");
    // Cocher un autre projet ne retire pas l'introuvable en silence.
    cocher(champ(racine, "input[name=projets][value=quotidien]"));
    expect(derniere().projets).toEqual(["quotidien", "maison", "vieux"]);
  });

  it("Kanban indisponible : un message, et le reste se règle", async () => {
    const { racine, derniere } = await monterEditeur({ injoignable: true });
    expect(texte(racine.querySelector(".avertissement"))).toBe(
      "Le Kanban n'est pas joignable : les listes de projets et de personnes ne peuvent pas être lues. Le reste se règle ici, ou en YAML.",
    );
    cocher(champ(racine, "input[name=taille][value=compacte]"));
    expect(derniere().taille).toBe("compacte");
  });

  it("clés inconnues listées en haut", async () => {
    const { racine } = await monterEditeur({ config: { colones: ["fait"], titr: "x" } });
    expect(tous(racine, ".avertissement p").map(texte)).toEqual([
      "Clé inconnue ignorée : colones",
      "Clé inconnue ignorée : titr",
    ]);
  });

  it("retour automatique hors bornes : message, aria-invalid, rien d'émis", async () => {
    const { racine, evenements, editeur } = await monterEditeur();
    const retour = champ(racine, "#kf-ed-retour");
    expect(retour.min).toBe("1");
    expect(retour.max).toBe("30");
    for (const v of ["0", "31", "2.5", ""]) {
      saisir(retour, v, "change");
      await stabiliser(editeur);
      expect(retour.getAttribute("aria-invalid")).toBe("true");
      expect(texte(racine.querySelector("[role=alert]"))).toBe("Un nombre entier de minutes, de 1 à 30.");
    }
    expect(evenements).toHaveLength(0);
    saisir(retour, "30", "change");
    await stabiliser(editeur);
    expect(retour.getAttribute("aria-invalid")).toBe("false");
    expect(evenements).toHaveLength(1);
  });

  it("configuration invalide : setConfig lève (HA propose alors le YAML)", () => {
    const editeur = document.createElement(ELEMENT_EDITEUR) as KfEditeurCarte;
    expect(() => editeur.setConfig({ vue: "toutes" })).toThrow("« vue »");
  });

  it("accessibilité : chaque champ a une étiquette, chaque groupe une légende, les aides sont reliées", async () => {
    const { racine } = await monterEditeur({ config: { vue: "personne" }, vues: [vueEnregistree()] });
    for (const el of tous<HTMLInputElement | HTMLSelectElement>(racine, "input, select")) {
      const etiquette = el.closest("label") ?? (el.id ? racine.querySelector(`label[for="${el.id}"]`) : null);
      expect(texte(etiquette), `${el.localName}#${el.id}[name=${el.getAttribute("name")}]`).not.toBe("");
    }
    for (const f of tous(racine, "fieldset")) expect(texte(f.querySelector(":scope > legend"))).not.toBe("");
    for (const el of tous(racine, "[aria-describedby]")) {
      for (const id of (el.getAttribute("aria-describedby") ?? "").split(" ")) {
        expect(racine.getElementById(id), id).not.toBeNull();
      }
    }
    expect(racine.querySelector("form")?.getAttribute("aria-label")).toBe("Carte Kanban familial");
  });
});
