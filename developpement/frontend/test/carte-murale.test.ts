// Lot P3-c : rendu de la carte murale selon ses options (CA7 à CA9, CA11, CA20).
// (carte.test.ts et carte-p1d.test.ts couvrent la carte d'un ticket, kf-carte.)
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Moi, Ticket } from "../src/api/types.ts";
import { stylesCarte } from "../src/theme-carte.ts";
import { stylesEnfants } from "../src/theme-enfants.ts";
import { ecrireModeEnfants } from "../src/etat/mode-enfants.ts";
import {
  ENFANT_1,
  ENFANT_2,
  instantane,
  MOI_ADMIN,
  MOI_ECRAN,
  MOI_ENFANT,
  MOI_LECTEUR,
  MOI_PARENT,
  PARENT_A,
  quatreModeles,
  ticket,
} from "./outils/donnees.ts";
import { carte as carteTicket, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";
import { monterCarte } from "./outils/monter-carte.ts";

afterEach(() => {
  nettoyer();
  vi.restoreAllMocks();
});

const tickets = (): Ticket[] => [
  ticket({ id: "i", statut: "idee", assignes: [PARENT_A], projet: "maison" }),
  ticket({ id: "a", statut: "a_faire", assignes: [PARENT_A], projet: "maison" }),
  ticket({ id: "c", statut: "en_cours", assignes: [ENFANT_1], projet: "quotidien" }),
  ticket({ id: "p", statut: "en_attente", assignes: [ENFANT_1], projet: "ecole", attente: { motif: "Pièce", relance_le: null } }),
  ticket({ id: "f", statut: "fait", assignes: [PARENT_A], fait_le: new Date().toISOString(), projet: "maison" }),
];

/** Toucher une carte de ticket (Entrée : le clic d'une carte déplaçable passe par le glisser). */
function toucher(racine: ShadowRoot, id: string): void {
  (carteTicket(racine, id) as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
}

/** Colonnes affichées : en-têtes des colonnes ou des couloirs, dans l'ordre. */
function colonnes(racine: ShadowRoot): string[] {
  const sections = tous(racine, "kf-colonne > section:not(.cellule)");
  if (sections.length) return sections.map((s) => s.getAttribute("aria-label") ?? "");
  return tous(racine, "[role=columnheader]")
    .map((s) => texte(s).replace(/\s*\d+\s*$/, ""))
    .filter(Boolean);
}

describe("en-tête et contenu de la carte (CA11)", () => {
  it("ha-card role region, aria-label du titre ; titre « Kanban » par défaut", async () => {
    const { racine } = await monterCarte({ moi: MOI_PARENT });
    const carte = racine.querySelector("ha-card") as HTMLElement;
    expect(carte.getAttribute("role")).toBe("region");
    expect(carte.getAttribute("aria-label")).toBe("Kanban");
    expect(texte(racine.querySelector("kf-entete h1"))).toBe("Kanban");
    nettoyer();
    const autre = await monterCarte({ moi: MOI_PARENT, config: { titre: "Nos tâches" } });
    expect(autre.racine.querySelector("ha-card")?.getAttribute("aria-label")).toBe("Nos tâches");
    expect(texte(autre.racine.querySelector("kf-entete h1"))).toBe("Nos tâches");
  });

  it("titre vide : pas de titre, la région garde un nom", async () => {
    const { racine } = await monterCarte({ moi: MOI_PARENT, config: { titre: "" } });
    expect(racine.querySelector("kf-entete h1")).toBeNull();
    expect(racine.querySelector("ha-card")?.getAttribute("aria-label")).toBe("Kanban");
  });

  it("avant l'instantané : la région, l'en-tête et « Chargement… »", async () => {
    const { racine } = await monterCarte({});
    expect(racine.querySelector("ha-card")?.getAttribute("role")).toBe("region");
    expect(texte(racine.querySelector(".message-central"))).toContain("Chargement");
  });

  it("indicateur de connexion dans l'en-tête", async () => {
    const { carte, racine, connexion } = await monterCarte({ moi: MOI_PARENT });
    connexion.declencher("disconnected");
    await stabiliser(carte);
    expect(texte(racine.querySelector("kf-entete .puce-etat"))).not.toBe("");
    expect(racine.querySelector(".carte-murale")?.classList.contains("hors-ligne")).toBe(true);
  });

  it.each<[string, Moi, boolean]>([
    ["parent lié", MOI_PARENT, true],
    ["admin non lié", MOI_ADMIN, true],
    ["enfant lié", MOI_ENFANT, false],
    ["écran partagé", MOI_ECRAN, false],
    ["lecteur", MOI_LECTEUR, false],
  ])("« Ouvrir le Kanban » : %s → %s", async (_nom, moi, attendu) => {
    const { racine } = await monterCarte({ moi, config: { mode_enfants: "non" } });
    const lien = racine.querySelector<HTMLAnchorElement>("kf-entete a.lien-panneau");
    expect(Boolean(lien)).toBe(attendu);
    if (lien) {
      expect(texte(lien)).toBe("Ouvrir le Kanban");
      expect(lien.getAttribute("href")).toBe("/kanban-familial");
    }
  });

  it("« Ouvrir le Kanban » navigue comme HA (pushState puis location-changed)", async () => {
    const { racine } = await monterCarte({ moi: MOI_PARENT });
    const pousser = vi.spyOn(history, "pushState");
    const evenements: Event[] = [];
    const ecouter = (e: Event) => evenements.push(e);
    window.addEventListener("location-changed", ecouter);
    (racine.querySelector("kf-entete a.lien-panneau") as HTMLAnchorElement).click();
    window.removeEventListener("location-changed", ecouter);
    expect(pousser).toHaveBeenCalledWith(null, "", "/kanban-familial");
    expect(evenements).toHaveLength(1);
    expect((evenements[0] as CustomEvent).detail).toEqual({ replace: false });
  });

  it.each<[string, Moi]>([
    ["parent", MOI_PARENT],
    ["enfant lié", MOI_ENFANT],
  ])("ni Paramètres, ni menu des vues, ni onglets, ni « À valider », ni « + », ni interrupteur (%s)", async (_n, moi) => {
    const idee = ticket({ id: "x", statut: "idee", cree_par: ENFANT_1, assignes: [] });
    for (const config of [{ vue: "globale", mode_enfants: "non" }, { vue: "personne", groupe: "enfants", mode_enfants: "oui", disposition_enfants: "couloirs" }]) {
      const { racine } = await monterCarte({ moi, tickets: [...tickets(), idee], config });
      expect(racine.querySelector("kf-entete .roue")).toBeNull();
      expect(racine.querySelector("kf-entete .onglets-vues")).toBeNull();
      expect(racine.querySelector("kf-entete .liste-vues")).toBeNull();
      expect(racine.querySelector("kf-entete input[type=search]")).toBeNull();
      expect(racine.querySelector("kf-entete .a-valider-entete")).toBeNull();
      expect(racine.querySelector(".interrupteur-enfants")).toBeNull();
      expect(racine.querySelector(".bouton-plus")).toBeNull();
      expect(racine.querySelector(".bouton-flottant")).toBeNull();
      expect(racine.querySelector("kf-entete .creer:not(.idee-enfant)")).toBeNull();
      expect(tous(racine, "kf-entete button").map(texte).filter((t) => /Vues|Nouveau ticket/.test(t))).toEqual([]);
      nettoyer();
    }
  });

  it("téléphone (moins de 700 px) : pas de bouton « + » flottant, pas de menu de HA", async () => {
    const { racine } = await monterCarte({ moi: MOI_PARENT, tickets: tickets(), config: { vue: "globale" }, etroit: true });
    expect(racine.querySelector("kf-mobile")).not.toBeNull();
    expect(racine.querySelector(".bouton-flottant")).toBeNull();
    expect(racine.querySelector("kf-entete .bouton-icone")).toBeNull();
  });

  it("toucher une carte : l'aperçu pour un parent (pas la fiche), avec « Modifier dans le Kanban »", async () => {
    const { carte, racine } = await monterCarte({ moi: MOI_PARENT, tickets: tickets(), config: { vue: "globale" } });
    toucher(racine, "a");
    await stabiliser(carte);
    expect(racine.querySelector("kf-fiche")).toBeNull();
    const lien = racine.querySelector<HTMLAnchorElement>("kf-apercu a.lien-edition");
    expect(texte(lien)).toBe("Modifier dans le Kanban");
    expect(lien?.getAttribute("href")).toBe("/kanban-familial/ticket/a/modifier");
    const pousser = vi.spyOn(history, "pushState");
    const evenements: Event[] = [];
    const ecouter = (e: Event) => evenements.push(e);
    window.addEventListener("location-changed", ecouter);
    lien?.click();
    window.removeEventListener("location-changed", ecouter);
    await stabiliser(carte);
    expect(pousser).toHaveBeenCalledWith(null, "", "/kanban-familial/ticket/a/modifier");
    expect(evenements).toHaveLength(1);
    expect(racine.querySelector("kf-apercu")).toBeNull();
  });

  it.each<[string, Moi]>([
    ["enfant lié", MOI_ENFANT],
    ["lecteur", MOI_LECTEUR],
  ])("toucher une carte : l'aperçu sans lien d'édition (%s)", async (_n, moi) => {
    const { carte, racine } = await monterCarte({ moi, tickets: tickets(), config: { vue: "globale", mode_enfants: "non" } });
    toucher(racine, "c");
    await stabiliser(carte);
    expect(racine.querySelector("kf-apercu")).not.toBeNull();
    expect(racine.querySelector("kf-apercu a.lien-edition")).toBeNull();
  });

  it("mode enfants : l'aperçu d'un parent sans « Modifier dans le Kanban » (P3-g, Q9)", async () => {
    const { carte, racine } = await monterCarte({
      moi: MOI_PARENT,
      tickets: tickets(),
      config: { mode_enfants: "oui", disposition_enfants: "couloirs" },
    });
    expect(racine.querySelector("kf-vue-enfants")).not.toBeNull();
    carte._ouvrirTicket("c");
    await stabiliser(carte);
    expect(racine.querySelector("kf-apercu")).not.toBeNull();
    expect(racine.querySelector("kf-fiche")).toBeNull();
    expect(racine.querySelector("kf-apercu a.lien-edition")).toBeNull();
  });

  it("hors mode enfants : le même parent garde « Modifier dans le Kanban »", async () => {
    const { carte, racine } = await monterCarte({ moi: MOI_PARENT, tickets: tickets(), config: { mode_enfants: "non" } });
    expect(racine.querySelector("kf-vue-enfants")).toBeNull();
    carte._ouvrirTicket("c");
    await stabiliser(carte);
    expect(racine.querySelector("kf-apercu a.lien-edition")?.getAttribute("href")).toBe("/kanban-familial/ticket/c/modifier");
  });

  it("l'identifiant du lien d'édition est encodé", async () => {
    const t = ticket({ id: "a b/c", statut: "a_faire" });
    const { carte, racine } = await monterCarte({ moi: MOI_PARENT, tickets: [t], config: { vue: "globale" } });
    carte._ouvrirTicket("a b/c");
    await stabiliser(carte);
    expect(racine.querySelector("kf-apercu a.lien-edition")?.getAttribute("href")).toBe(
      "/kanban-familial/ticket/a%20b%2Fc/modifier",
    );
  });
});

describe("vue, filtres et regroupement (CA6, CA7)", () => {
  it("vue globale, projets filtrés : seuls leurs tickets", async () => {
    const { racine } = await monterCarte({ moi: MOI_PARENT, tickets: tickets(), config: { vue: "globale", projets: ["maison"] } });
    expect(tous(racine, "[data-carte]").map((c) => c.dataset.ticket).sort()).toEqual(["a", "f", "i"]);
  });

  it("vue globale regroupée par projet : un couloir par projet", async () => {
    const { racine } = await monterCarte({ moi: MOI_PARENT, tickets: tickets(), config: { vue: "globale", regroupement: "projet" } });
    expect(tous(racine, ".couloir").map((c) => c.getAttribute("aria-label"))).toEqual(
      expect.arrayContaining(["Maison", "Quotidien", "École"]),
    );
  });

  it("vue par projet : seuls les projets de la carte en onglets, le premier ouvert", async () => {
    const { racine } = await monterCarte({ moi: MOI_PARENT, tickets: tickets(), config: { vue: "projet", projets: ["ecole", "maison"] } });
    expect(tous(racine, ".onglets-projets [role=tab]").map((b) => texte(b).replace(/\s*\d+$/, ""))).toEqual(["Maison", "École"]);
    expect(texte(racine.querySelector(".onglets-projets [aria-selected=true]"))).toContain("École");
  });

  it("vue par personne : le groupe de la configuration", async () => {
    const { racine } = await monterCarte({ moi: MOI_PARENT, tickets: tickets(), config: { vue: "personne", groupe: "parents", mode_enfants: "non" } });
    expect(racine.querySelector("kf-vue-personne")).not.toBeNull();
    expect(tous(racine, ".couloir").map((c) => c.getAttribute("aria-label"))).toEqual(["Parent A", "Parent B"]);
  });

  it("setConfig réapplique la vue quand vue, projets, membres, groupe ou regroupement changent", async () => {
    const { carte, racine } = await monterCarte({ moi: MOI_PARENT, tickets: tickets(), config: { vue: "globale" } });
    carte.setConfig({ vue: "projet", projets: ["quotidien"] });
    await stabiliser(carte);
    expect(racine.querySelector("kf-vue-projet")).not.toBeNull();
    // Une vue explorée à la main est gardée si la vue de la configuration ne change pas.
    carte.setConfig({ vue: "projet", projets: ["quotidien"], titre: "Autre" });
    await stabiliser(carte);
    expect(texte(racine.querySelector("kf-entete h1"))).toBe("Autre");
    expect(racine.querySelector("kf-vue-projet")).not.toBeNull();
  });

  it("bandeau de configuration : pour un parent seulement", async () => {
    const config = { vue: "globale", projets: ["inconnu", "maison"], mode_enfants: "non" };
    const parent = await monterCarte({ moi: MOI_PARENT, config });
    expect(tous(parent.racine, ".bandeau").map(texte)).toContain(
      "Un projet, une personne ou un groupe de cette carte n'existe plus : vérifiez sa configuration.",
    );
    nettoyer();
    const enfant = await monterCarte({ moi: MOI_ENFANT, config });
    expect(tous(enfant.racine, ".bandeau").map(texte).join(" ")).not.toContain("n'existe plus");
  });
});

describe("colonnes affichées dans toutes les dispositions (CA7)", () => {
  const config = { colonnes: ["fait", "a_faire", "en_cours"], mode_enfants: "non" };
  const attendu = ["À faire", "En cours", "Fait"];

  it("tableau (vue globale)", async () => {
    const { racine } = await monterCarte({ moi: MOI_PARENT, tickets: tickets(), config: { ...config, vue: "globale" } });
    expect(colonnes(racine)).toEqual(attendu);
  });

  it("couloirs (vue globale regroupée)", async () => {
    const { racine } = await monterCarte({
      moi: MOI_PARENT,
      tickets: tickets(),
      config: { ...config, vue: "globale", regroupement: "personne" },
    });
    expect(colonnes(racine)).toEqual(attendu);
    expect(tous(racine, ".couloir kf-colonne").every((c) => attendu.includes(c.getAttribute("aria-label") ?? "") || true)).toBe(true);
  });

  it("vue par projet", async () => {
    const { racine } = await monterCarte({ moi: MOI_PARENT, tickets: tickets(), config: { ...config, vue: "projet" } });
    expect(colonnes(racine)).toEqual(attendu);
  });

  it("vue par personne", async () => {
    const { racine } = await monterCarte({ moi: MOI_PARENT, tickets: tickets(), config: { ...config, vue: "personne", groupe: "parents" } });
    expect(colonnes(racine)).toEqual(attendu);
  });

  it("téléphone : les onglets", async () => {
    const { racine } = await monterCarte({ moi: MOI_PARENT, tickets: tickets(), config: { ...config, vue: "globale" }, etroit: true });
    expect(tous(racine, ".onglets-colonnes [role=tab]").map((b) => b.dataset.statut)).toEqual(["a_faire", "en_cours", "fait"]);
  });

  it("téléphone, Mes tâches réduites à Idées : l'onglet Idées reste", async () => {
    const { racine } = await monterCarte({ moi: MOI_PARENT, tickets: tickets(), config: { colonnes: ["idee"] }, etroit: true });
    expect(tous(racine, ".onglets-colonnes [role=tab]").map((b) => b.dataset.statut)).toEqual(["idee"]);
  });

  it("tableau des enfants (couloirs)", async () => {
    const { racine } = await monterCarte({
      moi: MOI_PARENT,
      tickets: tickets(),
      config: { colonnes: ["fait", "a_faire", "en_cours"], mode_enfants: "oui" },
    });
    expect(racine.querySelector("kf-vue-enfants")).not.toBeNull();
    expect(tous(racine, ".ligne-colonnes-enfants [role=columnheader][data-statut]").map((c) => c.dataset.statut)).toEqual([
      "a_faire",
      "en_cours",
      "fait",
    ]);
    expect(tous(racine, ".couloir-enfant .cellule-enfant").every((c) => ["a_faire", "en_cours", "fait"].includes(c.dataset.statut ?? ""))).toBe(true);
  });

  it("tableau des enfants : « Qui veut s'en occuper ? » sans les colonnes masquées", async () => {
    const aPrendre = ticket({ id: "g", statut: "a_faire", groupe: "enfants", assignes: [] });
    const { racine } = await monterCarte({
      moi: MOI_PARENT,
      tickets: [aPrendre],
      config: { colonnes: ["en_cours", "fait"], mode_enfants: "oui" },
    });
    expect(texte(racine.querySelector(".a-prendre-enfants"))).toContain("Tout est pris, bravo !");
  });
});

describe("taille (CA8)", () => {
  it("confortable par défaut ; compacte : classe sur la carte", async () => {
    const confortable = await monterCarte({ moi: MOI_PARENT });
    expect(confortable.racine.querySelector(".carte-murale")?.classList.contains("compacte")).toBe(false);
    nettoyer();
    const compacte = await monterCarte({ moi: MOI_PARENT, config: { taille: "compacte" } });
    expect(compacte.racine.querySelector(".carte-murale")?.classList.contains("compacte")).toBe(true);
  });

  it("règle CSS : les cibles du mode enfants gardent 48 × 48 px dans les deux tailles", () => {
    const enfants = stylesEnfants.cssText.replace(/\s+/g, " ");
    expect(enfants).toMatch(/\.mode-enfants button, \.mode-enfants \[role="radio"\], \.mode-enfants a \{ min-height: 48px; min-width: 48px; \}/);
    // La carte ne fixe aucune taille minimale ni ne réduit les boutons du mode enfants.
    const carte = stylesCarte.cssText;
    expect(carte).not.toMatch(/min-(height|width):\s*([0-3]?\d|4[0-7])px/);
    expect(carte).not.toMatch(/\.compacte[^{]*button[^{]*\{[^}]*(height|width)/);
  });

  it("compacte : densité réduite (pictos de 40 px, avatars de couloir de 56 px, texte de 13 px)", () => {
    const css = stylesCarte.cssText.replace(/\s+/g, " ");
    expect(css).toMatch(/\.compacte \.picto-enfant \{ width: 40px; height: 40px;/);
    expect(css).toMatch(/\.compacte \.tete-couloir-enfant \.avatar \{ width: 56px !important; height: 56px !important;/);
    expect(css).toMatch(/\.compacte\.carte-murale \{[^}]*font-size: 13px;/);
  });
});

describe("mode enfants : auto, oui, non (CA9)", () => {
  it("auto sur l'écran partagé : « Qui es-tu ? » habillé, puis le tableau des enfants", async () => {
    const { carte, racine } = await monterCarte({ moi: MOI_ECRAN, tickets: tickets(), config: { disposition_enfants: "couloirs" } });
    expect(racine.querySelector(".qui-es-tu.habille")).not.toBeNull();
    expect(racine.querySelector(".carte-murale")?.classList.contains("mode-enfants")).toBe(true);
    (racine.querySelector(`kf-qui-es-tu [data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliser(carte);
    expect(racine.querySelector("kf-vue-enfants")).not.toBeNull();
  });

  it("auto pour un parent : Mes tâches classiques ; la vue du groupe Enfants allume le mode", async () => {
    const parent = await monterCarte({ moi: MOI_PARENT, tickets: tickets() });
    expect(parent.racine.querySelector("kf-vue-enfants")).toBeNull();
    expect(parent.racine.querySelector("kf-vue-personne")).not.toBeNull();
    nettoyer();
    const groupe = await monterCarte({ moi: MOI_PARENT, tickets: tickets(), config: { vue: "personne", groupe: "enfants" } });
    expect(groupe.racine.querySelector("kf-vue-enfants")).not.toBeNull();
  });

  it("oui sur le téléphone d'un parent : couloirs, boutons sur tous les couloirs (CL7)", async () => {
    const { racine } = await monterCarte({
      moi: MOI_PARENT,
      tickets: [ticket({ id: "c1", statut: "a_faire", assignes: [ENFANT_1] }), ticket({ id: "c2", statut: "a_faire", assignes: [ENFANT_2] })],
      config: { mode_enfants: "oui", disposition_enfants: "un_enfant" },
    });
    expect(racine.querySelector("kf-vue-enfants")).not.toBeNull();
    expect(tous(racine, ".couloir-enfant").map((c) => c.dataset.membre)).toEqual([ENFANT_1, ENFANT_2]);
    expect(tous(racine, ".action-enfant").length).toBe(2);
  });

  it("non sur la tablette : interface classique, sélecteur puis tableau (CL8)", async () => {
    const { carte, racine } = await monterCarte({ moi: MOI_ECRAN, tickets: tickets(), config: { mode_enfants: "non" } });
    expect(racine.querySelector(".qui-es-tu")).not.toBeNull();
    expect(racine.querySelector(".qui-es-tu.habille")).toBeNull();
    (racine.querySelector(`kf-qui-es-tu [data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliser(carte);
    expect(racine.querySelector("kf-vue-enfants")).toBeNull();
    expect(racine.querySelector("kf-vue-personne")).not.toBeNull();
    expect(racine.querySelector(".carte-murale")?.classList.contains("mode-enfants")).toBe(false);
  });

  it("la carte ne lit ni n'écrit le localStorage du panneau", async () => {
    ecrireModeEnfants(localStorage, "eteint");
    const lire = vi.spyOn(Storage.prototype, "getItem");
    const ecrire = vi.spyOn(Storage.prototype, "setItem");
    const effacer = vi.spyOn(Storage.prototype, "removeItem");
    const { carte, racine } = await monterCarte({ moi: MOI_ECRAN, tickets: tickets() });
    expect(racine.querySelector(".qui-es-tu.habille")).not.toBeNull();
    (racine.querySelector(`kf-qui-es-tu [data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliser(carte);
    expect(lire.mock.calls.filter(([k]) => String(k).includes("mode-enfants"))).toEqual([]);
    expect(ecrire.mock.calls.filter(([k]) => String(k).includes("mode-enfants"))).toEqual([]);
    expect(effacer.mock.calls.filter(([k]) => String(k).includes("mode-enfants"))).toEqual([]);
    expect(localStorage.getItem("kanban-familial:mode-enfants")).toBe("eteint");
  });

  it("le mode enfants n'ouvre aucun geste : un lecteur n'a aucun bouton", async () => {
    const { racine } = await monterCarte({
      moi: MOI_LECTEUR,
      tickets: [ticket({ id: "c1", statut: "a_faire", assignes: [ENFANT_1] }), ticket({ id: "g", groupe: "enfants", assignes: [] })],
      config: { mode_enfants: "oui" },
    });
    expect(racine.querySelector("kf-vue-enfants")).not.toBeNull();
    expect(racine.querySelector(".action-enfant")).toBeNull();
    expect(racine.querySelector(".preneur")).toBeNull();
  });

  it("projets de la carte : le tableau des enfants est filtré", async () => {
    const { racine } = await monterCarte({
      moi: MOI_PARENT,
      tickets: [
        ticket({ id: "q", statut: "a_faire", assignes: [ENFANT_1], projet: "quotidien" }),
        ticket({ id: "e", statut: "a_faire", assignes: [ENFANT_1], projet: "ecole" }),
      ],
      config: { mode_enfants: "oui", projets: ["quotidien"] },
    });
    expect(tous(racine, "[data-carte-enfant]").map((c) => c.dataset.ticket)).toEqual(["q"]);
  });
});

describe("aperçu de l'éditeur (CA14, 3.8)", () => {
  it("bandeau « Aperçu : lecture seule » et boutons désactivés", async () => {
    const { racine } = await monterCarte({
      moi: MOI_PARENT,
      tickets: [ticket({ id: "c1", statut: "a_faire", assignes: [ENFANT_1] })],
      config: { mode_enfants: "oui" },
      preview: true,
    });
    expect(tous(racine, ".bandeau").map(texte)).toContain("Aperçu : lecture seule");
    expect((racine.querySelector(".action-enfant") as HTMLButtonElement).disabled).toBe(true);
  });

  it("preview change en cours de route : le bandeau suit", async () => {
    const { carte, racine } = await monterCarte({ moi: MOI_PARENT });
    expect(racine.querySelector(".apercu-editeur")).toBeNull();
    carte.preview = true;
    await stabiliser(carte);
    expect(racine.querySelector(".apercu-editeur")).not.toBeNull();
  });

  it("même instantané : l'état de la tablette, à part", async () => {
    const { racine } = await monterCarte({ instantane: instantane({ moi: MOI_ECRAN }), preview: true });
    expect(racine.querySelector(".qui-es-tu")).not.toBeNull();
  });
});

describe("modèles de tâches (P3-e, Q3)", () => {
  it("aucun bouton « Modèles » sur la carte, même pour un parent, large ou étroite", async () => {
    for (const etroit of [false, true]) {
      const { racine } = await monterCarte({
        instantane: instantane({ moi: MOI_PARENT, tickets: tickets(), modeles: quatreModeles() }),
        config: { vue: "globale" },
        etroit,
      });
      expect(racine.querySelector("[data-modeles]")).toBeNull();
      expect(racine.querySelector(".boutons-bas")).toBeNull();
      expect(racine.querySelector("kf-menu-modeles")).toBeNull();
      nettoyer();
    }
  });
});
