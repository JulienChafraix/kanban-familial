// P3-n : bloc « Assistants IA » des Paramètres (CA35 à CA38).
import { afterEach, describe, expect, it, vi } from "vitest";
import type { EtatAssistants, GesteAssistant, ReglagesAssistants } from "../src/api/types.ts";
import type { KfParamAssistants } from "../src/composants/kf-param-assistants.ts";
import { lienGuide } from "../src/composants/kf-param-assistants.ts";
import { CLE_PANNEAUX, blocsParametres, depart, lirePanneaux } from "../src/etat/panneaux.ts";
import type { Changement } from "../src/api/types.ts";
import { appliquerChangements, depuisInstantane } from "../src/etat/tableau.ts";

const appliquerChangement = (e: ReturnType<typeof depuisInstantane>, c: Changement) => appliquerChangements(e, [c]);
import { definirLangue } from "../src/i18n/langue.ts";
import { en } from "../src/textes/en.ts";

const textesEn = en.parametres.assistants;
import { ENFANT_1, MOI_ENFANT, PARENT_A, PARENT_B, instantane } from "./outils/donnees.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { monterPanneau, nettoyer, stabiliser, texte, tous } from "./outils/monter.ts";

afterEach(() => {
  nettoyer();
  definirLangue("fr");
});

const ETEINT: ReglagesAssistants = {
  actif: false,
  mode: "agir",
  comptes: [],
  etoiles: false,
  declaree: false,
  version: 1,
};

const ALLUME: ReglagesAssistants = { ...ETEINT, actif: true, comptes: ["u-a", "u-b"], declaree: true, version: 2 };

function geste(n: number, champs: Partial<GesteAssistant> = {}): GesteAssistant {
  return {
    le: new Date(Date.now() - n * 60_000).toISOString(),
    membre_id: PARENT_B,
    compte: null,
    geste: "creer",
    resultat: "ok",
    code: null,
    tickets: ["t1"],
    titre: `Tâche ${n}`,
    via: { plateforme: "mcp_server", agent: null, client: "claude.ai" },
    ...champs,
  };
}

function etat(reglages: ReglagesAssistants, champs: Partial<EtatAssistants> = {}): EtatAssistants {
  return {
    reglages,
    candidats: [
      { id: "u-a", nom: "Compte A", admin: true, membre_id: PARENT_A },
      { id: "u-b", nom: "Compte B", admin: false, membre_id: PARENT_B },
      { id: "u-x", nom: "Admin", admin: true, membre_id: null },
    ],
    serveur_mcp: {
      trouve: true,
      plusieurs: false,
      tous_outils: false,
      kanban_servi: true,
      exiger_admin: false,
      lecture_seule: false,
      non_admin_refuse: false,
    },
    adresse: { url: "https://kanban.example.com/api/mcp", externe: true },
    gestes_proposes: 12,
    journal: [],
    ...champs,
  };
}

interface Options {
  reglages?: ReglagesAssistants | null;
  infos?: Partial<EtatAssistants>;
  narrow?: boolean;
  langue?: string;
  /** Section ouverte à l'arrivée ("" : aucune). */
  section?: string;
}

async function monter(options: Options = {}) {
  const connexion = new FausseConnexion();
  const reglages = options.reglages === undefined ? ALLUME : options.reglages;
  connexion.reponses["kanban_familial/utilisateurs"] = () => ({ utilisateurs: [] });
  connexion.reponses["kanban_familial/assistants/etat"] = () => etat(reglages ?? ETEINT, options.infos);
  const monte = await monterPanneau({
    connexion,
    narrow: options.narrow ?? false,
    langue: options.langue ?? "fr",
    instantane: instantane({ assistants: reglages }),
  });
  monte.panneau["_ouvrirParametres"]("", options.section ?? "assistants");
  await stabiliser(monte.panneau);
  await stabiliser(monte.panneau);
  const bloc = () => monte.racine.querySelector("kf-param-assistants") as unknown as KfParamAssistants & HTMLElement;
  return { ...monte, bloc };
}

describe("présence et place du bloc (CA35)", () => {
  it("parent : entre les modèles et les archives, ouvert au bureau", async () => {
    const m = await monter();
    const grille = m.racine.querySelector(".grille-parametres") as HTMLElement;
    const balises = [...grille.children].map((e) => e.tagName.toLowerCase());
    expect(balises.indexOf("kf-param-assistants")).toBe(balises.indexOf("kf-param-archives") - 1);
    expect(balises.indexOf("kf-param-assistants")).toBeGreaterThan(balises.indexOf("kf-param-recurrences"));
    const tete = m.racine.querySelector('[data-replier="param:assistants"]') as HTMLButtonElement;
    expect(tete.getAttribute("aria-expanded")).toBe("true");
    expect(texte(tete)).toContain("Assistants IA");
  });

  it("téléphone : réduit, avec son résumé", async () => {
    const m = await monter({ narrow: true, section: "" });
    const tete = m.racine.querySelector('[data-replier="param:assistants"]') as HTMLButtonElement;
    expect(tete.getAttribute("aria-expanded")).toBe("false");
    expect(texte(tete.querySelector(".resume-panneau"))).toBe("Lire et agir · 2 comptes");
  });

  it("éteint : résumé « Éteint », l'interrupteur et une phrase seulement", async () => {
    const m = await monter({ reglages: ETEINT });
    const bloc = m.bloc();
    expect(texte(m.racine.querySelector('[data-replier="param:assistants"] .resume-panneau'))).toBe("");
    expect(bloc.querySelector('[data-reglage="actif"] .interrupteur')?.getAttribute("aria-checked")).toBe("false");
    expect(bloc.querySelector(".eteint-assistants")).not.toBeNull();
    expect(bloc.querySelectorAll(".section-assistants")).toHaveLength(0);
  });

  it("serveur d'avant 1.9.0 ou non-parent : aucun bloc", async () => {
    const m = await monter({ reglages: null });
    expect(m.bloc().querySelector(".carte-param")).toBeNull();
    expect(blocsParametres(depuisInstantane(instantane()))).not.toContain("param:assistants");
    expect(blocsParametres(depuisInstantane(instantane({ assistants: ALLUME })))).toContain("param:assistants");
  });
});

describe("panneau « param:assistants » (CA35)", () => {
  it("connu, retenu, ouvert au bureau et réduit au téléphone au départ", () => {
    localStorage.setItem(CLE_PANNEAUX, JSON.stringify({ v: 1, choix: { "param:assistants": false } }));
    expect([...lirePanneaux(localStorage)]).toEqual([["param:assistants", false]]);
    expect(depart("param:assistants", false)).toBe(true);
    expect(depart("param:assistants", true)).toBe(false);
  });
});

describe("réglages (CA2, CA7, CA35)", () => {
  it("allumer envoie la version connue", async () => {
    const m = await monter({ reglages: ETEINT });
    m.connexion.reponses["kanban_familial/assistants/modifier"] = () => ({ reglages: ALLUME });
    (m.bloc().querySelector('[data-reglage="actif"] .interrupteur') as HTMLButtonElement).click();
    await stabiliser(m.panneau);
    expect(m.connexion.envoyes.find((e) => e.type === "kanban_familial/assistants/modifier")).toMatchObject({
      version: 1,
      actif: true,
    });
  });

  it("mode, comptes et étoiles", async () => {
    const m = await monter();
    const envoyes: Record<string, unknown>[] = [];
    m.connexion.reponses["kanban_familial/assistants/modifier"] = (msg) => {
      envoyes.push(msg);
      return { reglages: ALLUME };
    };
    const bloc = m.bloc();
    const lire = bloc.querySelector('[data-mode="lire"]') as HTMLButtonElement;
    expect(lire.getAttribute("aria-checked")).toBe("false");
    lire.click();
    await stabiliser(m.panneau);
    (bloc.querySelector('[data-mode="agir"]') as HTMLButtonElement).click();
    await stabiliser(m.panneau);
    (bloc.querySelector('[data-compte="u-b"]') as HTMLButtonElement).click();
    await stabiliser(m.panneau);
    (bloc.querySelector('[data-compte="u-x"]') as HTMLButtonElement).click();
    await stabiliser(m.panneau);
    (bloc.querySelector('[data-reglage="etoiles"] .interrupteur') as HTMLButtonElement).click();
    await stabiliser(m.panneau);
    expect(envoyes.map(({ type: _t, ...reste }) => reste)).toEqual([
      { version: 2, mode: "lire" },
      { version: 2, comptes: ["u-a"] },
      { version: 2, comptes: ["u-a", "u-b", "u-x"] },
      { version: 2, etoiles: true },
    ]);
  });

  it("compte coché devenu non candidat : ignoré, la case reste utilisable", async () => {
    const m = await monter({ reglages: { ...ALLUME, comptes: ["u-a", "u-b", "u-parti"] } });
    const envoyes: Record<string, unknown>[] = [];
    m.connexion.reponses["kanban_familial/assistants/modifier"] = (msg) => {
      envoyes.push(msg);
      return { reglages: ALLUME };
    };
    const bloc = m.bloc();
    (bloc.querySelector('[data-compte="u-b"]') as HTMLButtonElement).click();
    await stabiliser(m.panneau);
    (bloc.querySelector('[data-compte="u-x"]') as HTMLButtonElement).click();
    await stabiliser(m.panneau);
    expect(envoyes.map(({ type: _t, ...reste }) => reste)).toEqual([
      { version: 2, comptes: ["u-a"] },
      { version: 2, comptes: ["u-a", "u-b", "u-x"] },
    ]);
  });

  it("cases : parents cochés, admin sans membre, enfants grisés « non concernée »", async () => {
    const m = await monter();
    const cases = tous(m.bloc(), ".case-assistants");
    expect(cases.map((c) => [texte(c.querySelector("strong")), c.getAttribute("aria-checked")])).toEqual([
      ["Parent A", "true"],
      ["Parent B", "true"],
      ["Admin (administrateur, sans membre)", "false"],
      ["Enfant 1", null],
      ["Enfant 2", null],
    ]);
    const enfant = m.bloc().querySelector(`[data-membre="${ENFANT_1}"]`);
    expect(texte(enfant)).toContain("Pas de compte Home Assistant : non concernée");
    expect(texte(cases[0])).toContain("Parent : lit et agit, comme dans le panneau");
    expect(texte(cases[2])).toContain("Pas d'assistant pour ce compte");
  });

  it("un refus du serveur s'affiche dans le bloc", async () => {
    const m = await monter();
    m.connexion.reponses["kanban_familial/assistants/modifier"] = () => {
      throw { code: "version_conflict", message: "Le réglage des assistants a été modifié." };
    };
    (m.bloc().querySelector('[data-mode="lire"]') as HTMLButtonElement).click();
    await stabiliser(m.panneau);
    await stabiliser(m.panneau);
    expect(texte(m.bloc().querySelector(".bandeau.erreur"))).toBe("Le réglage des assistants a été modifié.");
  });
});

describe("brancher un assistant (CA36)", () => {
  it("serveur MCP trouvé : adresse, Copier, gestes proposés, trois liens", async () => {
    const m = await monter();
    const copier = vi.fn(() => Promise.resolve());
    m.bloc().copierTexte = copier;
    expect(texte(m.bloc().querySelector(".adresse-assistants code"))).toBe("https://kanban.example.com/api/mcp");
    expect(texte(m.bloc().querySelector(".etat-mcp.ok"))).toBe(
      "Serveur MCP de Home Assistant trouvé, API « Kanban familial » cochée : 12 gestes proposés",
    );
    (m.bloc().querySelector(".copier-adresse") as HTMLButtonElement).click();
    await stabiliser(m.panneau);
    expect(copier).toHaveBeenCalledWith("https://kanban.example.com/api/mcp");
    expect(texte(m.bloc().querySelector(".copier-adresse"))).toBe("Copiée");
    expect(tous<HTMLAnchorElement>(m.bloc(), ".clients-assistants a").map((a) => a.href)).toEqual([
      "https://github.com/JulienChafraix/kanban-familial/blob/main/docs/guide/assistants.md#claude",
      "https://github.com/JulienChafraix/kanban-familial/blob/main/docs/guide/assistants.md#gemini",
      "https://github.com/JulienChafraix/kanban-familial/blob/main/docs/guide/assistants.md#assist",
    ]);
  });

  it("copie refusée par le navigateur : le bouton reste « Copier »", async () => {
    const m = await monter();
    m.bloc().copierTexte = () => Promise.reject(new Error("non"));
    (m.bloc().querySelector(".copier-adresse") as HTMLButtonElement).click();
    await stabiliser(m.panneau);
    expect(texte(m.bloc().querySelector(".copier-adresse"))).toBe("Copier");
  });

  it("« Vérifier de nouveau » relit l'état du serveur MCP", async () => {
    const m = await monter({ infos: { serveur_mcp: { ...etat(ALLUME).serveur_mcp, trouve: false } } });
    expect(m.bloc().querySelector(".etat-mcp.ok")).toBeNull();
    m.connexion.reponses["kanban_familial/assistants/etat"] = () => etat(ALLUME);
    (m.bloc().querySelector(".reverifier") as HTMLButtonElement).click();
    await stabiliser(m.panneau);
    await stabiliser(m.panneau);
    expect(m.bloc().querySelector(".etat-mcp.ok")).not.toBeNull();
  });

  it("adresse locale, puis aucune", async () => {
    const m = await monter({ infos: { adresse: { url: "http://192.168.1.10:8123/api/mcp", externe: false } } });
    expect(m.bloc().querySelector(".adresse-locale")).not.toBeNull();
    const n = await monter({ infos: { adresse: null } });
    expect(texte(n.bloc().querySelector(".etat-mcp.alerte"))).toContain("ne connaît pas son adresse");
  });

  it("serveur MCP absent, non servi, tous les outils, plusieurs, lecture seule", async () => {
    const mcp = etat(ALLUME).serveur_mcp;
    const cas: [Partial<typeof mcp>, string][] = [
      [{ trouve: false }, "introuvable"],
      [{ kanban_servi: false }, "ne sert pas le Kanban"],
      [{ tous_outils: true }, "Expose all AI tools"],
      [{ plusieurs: true }, "Plusieurs serveurs MCP"],
      [{ lecture_seule: true }, "Read-only"],
    ];
    for (const [champs, attendu] of cas) {
      const m = await monter({ infos: { serveur_mcp: { ...mcp, ...champs } } });
      expect(tous(m.bloc(), ".etat-mcp").map((e) => texte(e)).join(" | ")).toContain(attendu);
      nettoyer();
    }
  });

  it("« Require an administrator account » : avertit pour un parent non administrateur coché", async () => {
    const mcp = { ...etat(ALLUME).serveur_mcp, exiger_admin: true };
    const m = await monter({ infos: { serveur_mcp: mcp } });
    const textes = tous(m.bloc(), ".etat-mcp").map((e) => texte(e));
    expect(textes).toContain(
      "Parent B n'a pas de compte administrateur : le serveur MCP le refusera tant que « Require an administrator account » est coché dans ses options.",
    );
  });

  it("une lecture en échec propose de réessayer", async () => {
    const m = await monter();
    m.connexion.reponses["kanban_familial/assistants/etat"] = () => {
      throw { code: "unknown_error", message: "x" };
    };
    await m.bloc().relire();
    await stabiliser(m.panneau);
    const reessayer = m.bloc().querySelector(".etat-mcp.alerte .lien") as HTMLButtonElement;
    expect(reessayer).not.toBeNull();
    m.connexion.reponses["kanban_familial/assistants/etat"] = () => etat(ALLUME);
    reessayer.click();
    await stabiliser(m.panneau);
    await stabiliser(m.panneau);
    expect(m.bloc().querySelector(".etat-mcp.alerte .lien")).toBeNull();
  });
});

describe("journal (CA37, CA38)", () => {
  it("10 lignes, puis les 100 ; un refus se distingue", async () => {
    const journal = [
      geste(1, { resultat: "refus", code: "assistant_compte_refuse", titre: null, tickets: [], membre_id: null, compte: "Invité" }),
      geste(2, { geste: "archiver", titre: null, tickets: ["a", "b", "c"], via: { plateforme: "conversation", agent: "conversation.x", client: null } }),
      geste(3, { geste: "famille", titre: null, tickets: [] }),
      ...Array.from({ length: 20 }, (_, i) => geste(i + 4)),
    ];
    const m = await monter({ infos: { journal } });
    const lignes = () => tous(m.bloc(), ".geste-assistant");
    expect(lignes()).toHaveLength(10);
    expect(lignes()[0].classList.contains("refus")).toBe(true);
    expect(texte(lignes()[0].querySelector(".quoi"))).toBe("refusé : compte non autorisé");
    expect(texte(lignes()[0].querySelector(".qui"))).toBe("Invité");
    expect(texte(lignes()[1].querySelector(".quoi"))).toBe("a archivé 3 tâches");
    expect(texte(lignes()[1].querySelector(".via"))).toBe("Assist");
    expect(texte(lignes()[2].querySelector(".quoi"))).toBe("a lu la famille et les projets");
    expect(texte(lignes()[3].querySelector(".quoi"))).toBe("a créé « Tâche 4 »");
    expect(texte(lignes()[3].querySelector(".qui"))).toBe("Parent B");
    expect(texte(lignes()[3].querySelector(".via"))).toBe("claude.ai");
    const voir = m.bloc().querySelector(".voir-journal") as HTMLButtonElement;
    expect(texte(voir)).toBe("Voir les 100");
    voir.click();
    await stabiliser(m.panneau);
    expect(lignes()).toHaveLength(23);
    expect(texte(voir)).toBe("Voir les 10 derniers");
  });

  it("journal vide", async () => {
    const m = await monter();
    expect(texte(m.bloc())).toContain("Aucun geste pour l'instant.");
    expect(m.bloc().querySelector(".voir-journal")).toBeNull();
  });

  it("un changement de la collection relit l'état (geste journalisé)", async () => {
    const m = await monter();
    const lectures = () => m.connexion.envoyes.filter((e) => e.type === "kanban_familial/assistants/etat").length;
    const avant = lectures();
    m.connexion.reponses["kanban_familial/assistants/etat"] = () => etat(ALLUME, { journal: [geste(0)] });
    m.connexion.emettreChangements([{ collection: "assistants", action: "modifie", id: null, objet: ALLUME }]);
    await stabiliser(m.panneau);
    await stabiliser(m.panneau);
    expect(lectures()).toBe(avant + 1);
    expect(tous(m.bloc(), ".geste-assistant")).toHaveLength(1);
  });
});

describe("état (réducteur)", () => {
  it("version plus ancienne ignorée ; non-parent : rien", () => {
    const parent = depuisInstantane(instantane({ assistants: ALLUME }));
    const ancien = appliquerChangement(parent, {
      collection: "assistants",
      action: "modifie",
      id: null,
      objet: ETEINT,
    });
    expect(ancien.assistants).toBe(parent.assistants);
    const meme = appliquerChangement(parent, { collection: "assistants", action: "modifie", id: null, objet: ALLUME });
    expect(meme.assistants).toEqual(ALLUME);
    expect(meme.assistants).not.toBe(parent.assistants);
    const enfant = depuisInstantane(instantane({ moi: MOI_ENFANT, assistants: null }));
    const apres = appliquerChangement(enfant, { collection: "assistants", action: "modifie", id: null, objet: ALLUME });
    expect(apres.assistants).toBeNull();
    expect(appliquerChangement(parent, { collection: "assistants", action: "modifie", id: null, objet: null })).toBe(
      parent,
    );
  });
});

describe("anglais (CA35, CA36)", () => {
  it("textes et liens du guide anglais", async () => {
    const m = await monter({ langue: "en" });
    const tete = m.racine.querySelector('[data-replier="param:assistants"]') as HTMLButtonElement;
    expect(texte(tete)).toContain("AI assistants");
    expect(texte(m.bloc().querySelector(".etat-mcp.ok"))).toBe(
      "Home Assistant MCP server found, \u201cKanban familial\u201d API selected: 12 actions offered",
    );
    expect(lienGuide("claude")).toBe(
      "https://github.com/JulienChafraix/kanban-familial/blob/main/docs/guide/assistants-en.md#claude",
    );
    expect(texte(m.bloc().querySelector('[data-mode="agir"] strong'))).toBe("Read and act");
    expect(textesEn.cite("Pain")).toBe("\u201cPain\u201d");
  });
});
