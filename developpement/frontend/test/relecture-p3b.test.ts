// Relecture P3-b, tour 1 : B1 (appui maintenu), B2 (étoiles manquantes),
// mineurs 1 et 3 à 9, et M4 côté panneau.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Instantane } from "../src/api/types.ts";
import { APPUI_MAINTENU_MS, CLE_MODE_ENFANTS } from "../src/etat/mode-enfants.ts";
import { textes } from "../src/textes.ts";
import { carteEnfant, monterEnfants } from "./outils/enfants.ts";
import { compte, mouvement } from "./outils/etoiles.ts";
import {
  ENFANT_1,
  ENFANT_2,
  enviesProposees,
  instantane,
  MOI_ENFANT,
  MOI_PARENT,
  PARENT_B,
  ticket,
} from "./outils/donnees.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { enregistrer, fiche, saisir, tableauGlobal } from "./outils/fiche.ts";
import { bouton, monterPanneau, nettoyer, stabiliser, stabiliserFaux, texte, tous } from "./outils/monter.ts";

afterEach(() => {
  nettoyer();
  vi.useRealTimers();
});

function interrupteur(racine: ParentNode): HTMLButtonElement {
  return racine.querySelector<HTMLButtonElement>("kf-entete .interrupteur-enfants") as HTMLButtonElement;
}

/** Tablette, enfant choisi, minuteries simulées ; puis un appui maintenu de 2 s qui éteint. */
async function eteintParAppuiMaintenu(debut: (b: HTMLButtonElement) => void) {
  vi.useFakeTimers({ shouldAdvanceTime: false });
  const monte = await monterEnfants({ enfant: ENFANT_1, fauxTemps: true });
  debut(interrupteur(monte.racine));
  vi.advanceTimersByTime(APPUI_MAINTENU_MS + 50);
  await stabiliserFaux(monte.panneau);
  expect(localStorage.getItem(CLE_MODE_ENFANTS)).toBe("eteint");
  expect(monte.racine.querySelector("kf-vue-enfants")).toBeNull();
  return monte;
}

describe("B1 : l'appui maintenu éteint, le relâchement ne rallume pas", () => {
  it("souris : pointerdown, 2 s, pointerup puis le clic natif", async () => {
    const { panneau, racine } = await eteintParAppuiMaintenu((b) => b.dispatchEvent(new Event("pointerdown")));
    interrupteur(racine).dispatchEvent(new Event("pointerup"));
    interrupteur(racine).click();
    await stabiliserFaux(panneau);
    expect(localStorage.getItem(CLE_MODE_ENFANTS)).toBe("eteint");
    expect(racine.querySelector("kf-vue-enfants")).toBeNull();
    // L'appui suivant, lui, rallume.
    interrupteur(racine).dispatchEvent(new Event("pointerdown"));
    interrupteur(racine).dispatchEvent(new Event("pointerup"));
    interrupteur(racine).click();
    await stabiliserFaux(panneau);
    expect(localStorage.getItem(CLE_MODE_ENFANTS)).toBe("allume");
  });

  it("Espace : keydown, 2 s, keyup puis le clic natif", async () => {
    const { panneau, racine } = await eteintParAppuiMaintenu((b) =>
      b.dispatchEvent(new KeyboardEvent("keydown", { key: " ", cancelable: true })),
    );
    interrupteur(racine).dispatchEvent(new KeyboardEvent("keyup", { key: " ", cancelable: true }));
    interrupteur(racine).click();
    await stabiliserFaux(panneau);
    expect(localStorage.getItem(CLE_MODE_ENFANTS)).toBe("eteint");
  });

  it("Entrée maintenue : ni le premier keydown ni ses répétitions ne cliquent", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    const { panneau, racine } = await monterEnfants({ enfant: ENFANT_1, fauxTemps: true });
    const premier = new KeyboardEvent("keydown", { key: "Enter", cancelable: true });
    interrupteur(racine).dispatchEvent(premier);
    expect(premier.defaultPrevented).toBe(true);
    vi.advanceTimersByTime(APPUI_MAINTENU_MS + 50);
    await stabiliserFaux(panneau);
    expect(localStorage.getItem(CLE_MODE_ENFANTS)).toBe("eteint");
    for (let i = 0; i < 4; i++) {
      const repetition = new KeyboardEvent("keydown", { key: "Enter", repeat: true, cancelable: true });
      interrupteur(racine).dispatchEvent(repetition);
      expect(repetition.defaultPrevented).toBe(true);
      // Un navigateur qui cliquerait quand même : le clic est ignoré.
      if (!repetition.defaultPrevented) interrupteur(racine).click();
    }
    interrupteur(racine).dispatchEvent(new KeyboardEvent("keyup", { key: "Enter" }));
    await stabiliserFaux(panneau);
    expect(localStorage.getItem(CLE_MODE_ENFANTS)).toBe("eteint");
    expect(racine.querySelector("kf-vue-enfants")).toBeNull();
  });

  it("tour 2 : pointerup sans clic, puis plus tard un clic seul (lecteur d'écran) agit", async () => {
    const { panneau, racine } = await eteintParAppuiMaintenu((b) => b.dispatchEvent(new Event("pointerdown")));
    interrupteur(racine).dispatchEvent(new Event("pointerup"));
    vi.advanceTimersByTime(1000);
    interrupteur(racine).click();
    await stabiliserFaux(panneau);
    expect(localStorage.getItem(CLE_MODE_ENFANTS)).toBe("allume");
  });

  it("tour 2 : appui long au doigt annulé (pointercancel), puis un clic seul agit", async () => {
    const { panneau, racine } = await eteintParAppuiMaintenu((b) => b.dispatchEvent(new Event("pointerdown")));
    interrupteur(racine).dispatchEvent(new Event("pointercancel"));
    vi.advanceTimersByTime(1000);
    interrupteur(racine).click();
    await stabiliserFaux(panneau);
    expect(localStorage.getItem(CLE_MODE_ENFANTS)).toBe("allume");
  });

  it("appui long au doigt : pas de menu contextuel sur l'interrupteur maintenu", async () => {
    const { racine } = await monterEnfants({ enfant: ENFANT_1 });
    const menu = new Event("contextmenu", { cancelable: true });
    interrupteur(racine).dispatchEvent(menu);
    expect(menu.defaultPrevented).toBe(true);
  });
});

describe("B2 : les étoiles manquantes ne portent jamais la classe « vide »", () => {
  const ETOILES = { [ENFANT_1]: compte(ENFANT_1, { disponible: 2, reserve: 1 }), [ENFANT_2]: compte(ENFANT_2) };

  function sansVide(racine: ParentNode, selecteur: string): void {
    const portee = racine.querySelector(selecteur) as HTMLElement;
    expect(portee).not.toBeNull();
    expect(tous(portee, ".vide")).toEqual([]);
  }

  it("tirelire, « Mes étoiles » et « Une autre envie »", async () => {
    const { panneau, racine } = await monterEnfants({ moi: MOI_ENFANT, etoiles: ETOILES, enviesProposees: enviesProposees() });
    // Tirelire : rangée du manque (2 sur 3, l'envie la moins chère).
    sansVide(racine, "kf-tirelire");
    expect(tous(racine, "kf-tirelire .rangee-etoiles .etoile-svg.manquante")).toHaveLength(1);
    // « Mes étoiles » : grille (pleines, réservée, libres) et manques des envies.
    (racine.querySelector(".pastille-etoiles") as HTMLButtonElement).click();
    await stabiliser(panneau);
    sansVide(racine, "kf-mes-etoiles");
    expect(tous(racine, "kf-mes-etoiles .case-etoile.libre").length).toBeGreaterThan(0);
    expect(tous(racine, "kf-mes-etoiles .vers-liste .etoile-svg.manquante").length).toBeGreaterThan(0);
    // P3-h : la liste des envies, puis « J'ai une autre envie » : la rangée du manque remplace « J'envoie ».
    (racine.querySelector("kf-mes-etoiles .vers-liste") as HTMLButtonElement).click();
    await stabiliser(panneau);
    sansVide(racine, "kf-choix-envie");
    expect(tous(racine, "kf-choix-envie .etoile-envie.manquante").length).toBeGreaterThan(0);
    (racine.querySelector("kf-choix-envie .autre-envie-bas") as HTMLButtonElement).click();
    await stabiliser(panneau);
    sansVide(racine, "kf-idee-enfant");
  });

  it("la règle générique .vide du thème ne vise aucun élément du mode enfants", async () => {
    const { stylesEnfants } = await import("../src/theme-enfants.ts");
    const css = String(stylesEnfants);
    expect(css).not.toMatch(/\.vide\b/);
    expect(css).toContain(".etoile-svg.manquante path");
  });
});

describe("mineur 1 : « C'est une idée » seulement si la boîte à idées est ouverte", () => {
  it("boîte fermée, création directe : pas de choix, envoi en À faire assigné à l'enfant", async () => {
    const { panneau, racine, connexion } = await tableauGlobal(
      instantane({ moi: MOI_ENFANT, reglages: { enfants_creent_directement: true, boite_a_idees: false } }),
    );
    expect(tous<HTMLButtonElement>(racine, "kf-colonne [data-creer]").map((b) => b.dataset.creer)).toEqual(["a_faire"]);
    (racine.querySelector("kf-colonne [data-creer=a_faire]") as HTMLButtonElement).click();
    await stabiliser(panneau);
    const f = fiche(racine);
    expect(f.querySelector("[aria-labelledby=kf-fiche-lbl-choix]")).toBeNull();
    expect(texte(f)).not.toContain("C'est une idée");
    saisir(f.querySelector("input[name=titre]"), "Ranger");
    enregistrer(racine);
    await stabiliser(panneau);
    expect(connexion.commandes()).toEqual([
      { type: "kanban_familial/ticket/creer", titre: "Ranger", projet: "quotidien", statut: "a_faire", assignes: [ENFANT_1] },
    ]);
  });

  it("boîte ouverte : le choix reste proposé", async () => {
    const { panneau, racine } = await tableauGlobal(
      instantane({ moi: MOI_ENFANT, reglages: { enfants_creent_directement: true } }),
    );
    (racine.querySelector("kf-colonne [data-creer=a_faire]") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(fiche(racine).querySelector("[aria-labelledby=kf-fiche-lbl-choix]")).not.toBeNull();
  });
});

describe("mineur 3 : un parent garde ses vues et revient à l'automatique", () => {
  async function surLesEnfants() {
    const monte = await monterEnfants({ moi: MOI_PARENT });
    const puce = tous<HTMLButtonElement>(monte.racine, ".groupe-puces .puce").find((p) => texte(p) === "Enfants");
    puce?.click();
    await stabiliser(monte.panneau);
    expect(monte.racine.querySelector("kf-vue-enfants")).not.toBeNull();
    return monte;
  }

  it("automatique sur la vue des enfants : les onglets restent, « Globale » en sort", async () => {
    const { panneau, racine } = await surLesEnfants();
    const onglets = racine.querySelector(".entete-enfants .onglets-vues") as HTMLElement;
    expect(tous(onglets, "button").map((b) => texte(b))).toEqual(["Globale", "Par projet", "Par personne"]);
    expect(racine.querySelector("kf-entete .retour-auto")).toBeNull();
    bouton(onglets, "Globale")?.click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-vue-enfants")).toBeNull();
    expect(localStorage.getItem(CLE_MODE_ENFANTS)).toBeNull();
  });

  it("choix mémorisé : « Revenir à l'automatique » l'efface", async () => {
    const { panneau, racine } = await surLesEnfants();
    interrupteur(racine).click();
    await stabiliser(panneau);
    expect(localStorage.getItem(CLE_MODE_ENFANTS)).toBe("eteint");
    expect(racine.querySelector("kf-vue-enfants")).toBeNull();
    const retour = racine.querySelector("kf-entete .retour-auto") as HTMLButtonElement;
    expect(texte(retour)).toBe("Revenir à l'automatique");
    retour.click();
    await stabiliser(panneau);
    expect(localStorage.getItem(CLE_MODE_ENFANTS)).toBeNull();
    expect(racine.querySelector("kf-entete .retour-auto")).toBeNull();
    // Toujours sur la vue des enfants : l'automatique rallume le mode.
    expect(racine.querySelector("kf-vue-enfants")).not.toBeNull();
  });

  it("téléphone : la liste des vues dans l'en-tête des enfants ; ni la tablette ni un enfant ne l'ont", async () => {
    const parent = await monterEnfants({ moi: MOI_PARENT, modeEnfants: "allume", narrow: true });
    expect(parent.racine.querySelector(".entete-enfants select.liste-vues")).not.toBeNull();
    expect(parent.racine.querySelector("kf-entete .retour-auto")).not.toBeNull();
    nettoyer();
    const tablette = await monterEnfants({ enfant: ENFANT_1 });
    expect(tablette.racine.querySelector(".entete-enfants .onglets-vues, .entete-enfants .liste-vues")).toBeNull();
    expect(tablette.racine.querySelector("kf-entete .retour-auto")).toBeNull();
    nettoyer();
    const enfant = await monterEnfants({ moi: MOI_ENFANT });
    expect(enfant.racine.querySelector(".entete-enfants .onglets-vues, .entete-enfants .liste-vues")).toBeNull();
  });
});

describe("mineur 4 : icônes de l'interrupteur et de « À valider », noms inchangés", () => {
  /** Nom accessible simplifié : aria-label, sinon le texte hors aria-hidden. */
  function nom(el: Element): string {
    const label = el.getAttribute("aria-label");
    if (label) return label;
    const copie = el.cloneNode(true) as Element;
    copie.querySelectorAll("[aria-hidden=true]").forEach((n) => n.remove());
    return (copie.textContent ?? "").replace(/\s+/g, " ").trim();
  }

  it("téléphone d'un parent : une icône décorative dans chacun", async () => {
    const idee = ticket({ id: "i", statut: "idee", cree_par: ENFANT_1 });
    const { racine } = await monterPanneau({
      instantane: instantane({ moi: MOI_PARENT, tickets: [idee] }),
      narrow: true,
      modeEnfants: "eteint",
    });
    const inter = interrupteur(racine);
    expect(inter.querySelector(".icone-mode svg[aria-hidden=true], .icone-mode[aria-hidden=true] svg")).not.toBeNull();
    expect(nom(inter)).toBe("Mode enfants");
    const aValider = racine.querySelector("kf-entete .a-valider-entete") as HTMLElement;
    expect(aValider.querySelector(".icone-a-valider[aria-hidden=true] svg")).not.toBeNull();
    expect(nom(aValider)).toBe("À valider (1)");
  });

  it("tablette : le nom de l'interrupteur garde la consigne de l'appui maintenu", async () => {
    const { racine } = await monterEnfants({ enfant: ENFANT_1 });
    expect(nom(interrupteur(racine))).toBe("Mode enfants Maintenir 2 secondes pour éteindre");
  });
});

describe("mineur 5 : plus de texte mort dans la tirelire", () => {
  it("sans compte visible, la tirelire ne montre rien ; la chaîne a disparu", async () => {
    const { racine } = await monterEnfants({ enfant: ENFANT_1, etoiles: { [ENFANT_2]: compte(ENFANT_2) } });
    const tirelire = racine.querySelector("kf-tirelire") as HTMLElement;
    expect(tirelire.querySelector(".tirelire")).toBeNull();
    expect(texte(tirelire)).toBe("");
    expect("toucheTaTete" in textes.enfants.etoiles).toBe(false);
  });
});

describe("mineur 6 : « En pause » dépliée au toucher se replie", () => {
  it("bouton « Replier », et repli au changement d'enfant", async () => {
    const { panneau, racine } = await monterEnfants({ enfant: ENFANT_1, tickets: [ticket({ assignes: [ENFANT_1] })] });
    (racine.querySelector(".deplier-pause") as HTMLButtonElement).click();
    await stabiliser(panneau);
    const replier = racine.querySelector(".replier-pause") as HTMLButtonElement;
    expect(replier.getAttribute("aria-expanded")).toBe("true");
    expect(replier.getAttribute("aria-label")).toBe("Replier la colonne « En pause »");
    replier.click();
    await stabiliser(panneau);
    expect(racine.querySelector(".deplier-pause")).not.toBeNull();
    expect(racine.querySelector(".replier-pause")).toBeNull();
    // Dépliée de nouveau, puis un autre enfant choisi : repliée.
    (racine.querySelector(".deplier-pause") as HTMLButtonElement).click();
    await stabiliser(panneau);
    (racine.querySelector(`kf-vue-enfants kf-qui-es-tu [data-membre="${ENFANT_2}"]`) as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(racine.querySelector(".deplier-pause")).not.toBeNull();
  });

  it("avec une tâche en pause, la colonne reste ouverte, sans « Replier »", async () => {
    const attente = { motif: "Fermé", relance_le: null };
    const { racine } = await monterEnfants({
      enfant: ENFANT_1,
      tickets: [ticket({ assignes: [ENFANT_1], statut: "en_attente", attente })],
    });
    expect(racine.querySelector(".deplier-pause, .replier-pause")).toBeNull();
  });
});

describe("mineur 7 : l'historique d'une tirelire suit les événements", () => {
  it("un événement etoiles du membre relit son historique ouvert", async () => {
    const connexion = new FausseConnexion();
    connexion.reponses["kanban_familial/utilisateurs"] = () => ({ utilisateurs: [] });
    let lus = 0;
    connexion.reponses["kanban_familial/etoiles/journal"] = () => {
      lus += 1;
      return { mouvements: Array.from({ length: lus }, (_, i) => mouvement({ id: `m${i}` })) };
    };
    const base = instantane({ moi: MOI_PARENT });
    const monte = await monterPanneau({
      connexion,
      instantane: { ...base, etoiles: { [ENFANT_1]: compte(ENFANT_1), [ENFANT_2]: compte(ENFANT_2) } },
    });
    (monte.racine.querySelector("kf-entete button.roue") as HTMLButtonElement).click();
    await stabiliser(monte.panneau);
    const ligne = monte.racine.querySelector(`kf-param-etoiles .ligne-tirelire[data-membre="${ENFANT_1}"]`) as HTMLElement;
    (ligne.querySelector(".historique") as HTMLButtonElement).click();
    await stabiliser(monte.panneau);
    expect(tous(monte.racine, "kf-param-etoiles .journal-etoiles li")).toHaveLength(1);
    // Un autre membre : rien n'est relu.
    connexion.emettreChangements([
      { collection: "etoiles", action: "modifie", id: ENFANT_2, objet: compte(ENFANT_2, { disponible: 1 }) },
    ]);
    await stabiliser(monte.panneau);
    expect(lus).toBe(1);
    // Son compte : relu, l'historique montre le nouveau mouvement.
    connexion.emettreChangements([
      { collection: "etoiles", action: "modifie", id: ENFANT_1, objet: compte(ENFANT_1, { disponible: 10 }) },
    ]);
    await stabiliser(monte.panneau);
    expect(lus).toBe(2);
    expect(tous(monte.racine, "kf-param-etoiles .journal-etoiles li")).toHaveLength(2);
  });
});

describe("M4 : la carte « Tirelires » montre un enfant passé parent", () => {
  it("un parent qui a un compte publié a sa ligne et se corrige", async () => {
    const connexion = new FausseConnexion();
    connexion.reponses["kanban_familial/utilisateurs"] = () => ({ utilisateurs: [] });
    const base: Instantane = instantane({ moi: MOI_PARENT });
    const monte = await monterPanneau({
      connexion,
      instantane: { ...base, etoiles: { [ENFANT_1]: compte(ENFANT_1), [PARENT_B]: compte(PARENT_B, { disponible: 3 }) } },
    });
    (monte.racine.querySelector("kf-entete button.roue") as HTMLButtonElement).click();
    await stabiliser(monte.panneau);
    const ligne = monte.racine.querySelector(`kf-param-etoiles .ligne-tirelire[data-membre="${PARENT_B}"]`) as HTMLElement;
    expect(texte(ligne)).toContain("3 étoiles à dépenser");
    expect(ligne.querySelector(".corriger")).not.toBeNull();
  });
});

describe("mineur 8 : « C'est moi » d'un enfant à sa limite", () => {
  const taches = () => [
    ...[1, 2, 3].map((i) => ticket({ id: `c${i}`, assignes: [ENFANT_1], statut: "en_cours" })),
    ticket({ id: "g", titre: "Vider le lave-vaisselle", groupe: "enfants", statut: "en_cours" }),
  ];

  it("tablette : avatar grisé (aria-disabled) ; le toucher donne le retour doux, sans envoi", async () => {
    const { panneau, racine, connexion } = await monterEnfants({ enfant: ENFANT_1, tickets: taches() });
    const avatars = tous<HTMLButtonElement>(carteEnfant(racine, "g") as HTMLElement, ".preneur");
    expect(avatars.map((a) => [a.dataset.membre, a.getAttribute("aria-disabled")])).toEqual([
      [ENFANT_1, "true"],
      [ENFANT_2, "false"],
    ]);
    expect(avatars[0].classList.contains("bloque")).toBe(true);
    avatars[0].click();
    await stabiliser(panneau);
    expect(connexion.commandes()).toHaveLength(0);
    const message = racine.querySelector(".notification") as HTMLElement;
    expect(message.classList.contains("douce")).toBe(true);
    expect(texte(message)).toContain("Termine d'abord une tâche");
    // Un autre enfant, sous sa limite, prend la tâche.
    avatars[1].click();
    await stabiliser(panneau);
    expect(connexion.commandes().at(-1)).toMatchObject({ type: "kanban_familial/ticket/prendre", au_nom_de: ENFANT_2 });
  });

  it("parent : pas de limite, aucun avatar grisé", async () => {
    const { racine } = await monterEnfants({ moi: MOI_PARENT, modeEnfants: "allume", tickets: taches() });
    const avatars = tous(carteEnfant(racine, "g") as HTMLElement, ".preneur");
    expect(avatars.every((a) => a.getAttribute("aria-disabled") === "false")).toBe(true);
  });
});

describe("mineur 9 : changer d'enfant ferme les messages en cours", () => {
  it("sélecteur compact : les messages de l'enfant précédent disparaissent", async () => {
    const { panneau, racine } = await monterEnfants({ enfant: ENFANT_1 });
    panneau.notifier({ titre: "", texte: "Message d'Enfant 1", doux: true });
    await stabiliser(panneau);
    expect(racine.querySelector(".notification")).not.toBeNull();
    // Le même enfant : rien ne se ferme.
    (racine.querySelector(`kf-vue-enfants kf-qui-es-tu [data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(racine.querySelector(".notification")).not.toBeNull();
    (racine.querySelector(`kf-vue-enfants kf-qui-es-tu [data-membre="${ENFANT_2}"]`) as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(racine.querySelector(".notification")).toBeNull();
    expect(texte(racine.querySelector(".qui"))).toContain("Tu es Enfant 2");
  });
});
