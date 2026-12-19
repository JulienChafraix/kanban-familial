// P3-k : envies par jour, côté enfant (CA17, CA22 à CA28).
import { afterEach, describe, expect, it, vi } from "vitest";
import type { EnviesJour } from "../src/api/types.ts";
import { enviesDuJour } from "../src/etat/etoiles.ts";
import { RAFRAICHISSEMENT_MS } from "../src/etat/temps.ts";
import { definirLangue } from "../src/i18n/langue.ts";
import { textes } from "../src/textes.ts";
import { ENFANT_1, enviesProposees, instantane, MOI_ECRAN, MOI_ENFANT, MOI_PARENT, ticket } from "./outils/donnees.ts";
import type { OptionsEnfants } from "./outils/enfants.ts";
import { monterEnfants } from "./outils/enfants.ts";
import { compte, enviesJour } from "./outils/etoiles.ts";
import { saisir } from "./outils/fiche.ts";
import { monterCarte } from "./outils/monter-carte.ts";
import { bouton, nettoyer, stabiliser, stabiliserFaux, texte, tous } from "./outils/monter.ts";

afterEach(() => {
  definirLangue("fr");
  nettoyer();
  vi.useRealTimers();
});

const FINI = "C'est tout pour aujourd'hui, reviens demain !";

const avecJour = (jour: EnviesJour | undefined, disponible = 9) => ({
  [ENFANT_1]: compte(ENFANT_1, { disponible, ...(jour ? { envies_jour: jour } : {}) }),
});

/** Tablette, Enfant 1 choisi, « Choisis une envie » ouverte. */
async function liste(jour: EnviesJour | undefined, disponible = 9, options: OptionsEnfants = {}) {
  const monte = await monterEnfants({
    enfant: ENFANT_1,
    enviesProposees: enviesProposees(),
    etoiles: avecJour(jour, disponible),
    ...options,
  });
  (monte.racine.querySelector("kf-tirelire .bouton-envie") as HTMLButtonElement).click();
  await stabiliser(monte.panneau);
  return monte;
}

const tuile = (racine: ParentNode, id: string) =>
  racine.querySelector(`kf-choix-envie .tuile-envie[data-envie="${id}"]`) as HTMLButtonElement;

const changerCompte = (jour: EnviesJour, disponible = 9) => [
  {
    collection: "etoiles" as const,
    action: "modifie" as const,
    id: ENFANT_1,
    objet: compte(ENFANT_1, { disponible, envies_jour: jour }),
  },
];

/** Balisage d'un élément, sans les commentaires de Lit. */
const rendu = (el: Element | null) =>
  new XMLSerializer().serializeToString(el as Element).replace(/<!--.*?-->/gs, "").replace(/\s+/g, " ");

describe("enviesDuJour (CA17, CA22)", () => {
  // Instants passés en argument : le test ne dépend pas du jour où il tourne.
  const midi = new Date("2026-12-19T12:00:00+01:00");
  const minuit = "2026-12-20T00:00:00+01:00";
  const jour = (faites: number, limite: number | "aucune") =>
    compte("e", { envies_jour: enviesJour(faites, limite, minuit) });

  it("null sans compte, sans le champ (serveur d'avant 1.8.0) et sans limite", () => {
    expect(enviesDuJour(null, midi)).toBeNull();
    expect(enviesDuJour(compte("e"), midi)).toBeNull();
    expect(enviesDuJour(jour(4, "aucune"), midi)).toBeNull();
  });

  it("sous la limite, atteinte, dépassée (jamais négatif)", () => {
    expect(enviesDuJour(jour(1, 3), midi)).toEqual({ limite: 3, faites: 1, reste: 2, fini: false });
    expect(enviesDuJour(jour(3, 3), midi)).toEqual({ limite: 3, faites: 3, reste: 0, fini: true });
    expect(enviesDuJour(jour(5, 3), midi)).toEqual({ limite: 3, faites: 5, reste: 0, fini: true });
  });

  it("passé minuit (fin), le compte vaut 0 sans nouvel événement", () => {
    const c = jour(2, 2);
    expect(enviesDuJour(c, new Date("2026-12-19T23:59:59+01:00"))?.fini).toBe(true);
    expect(enviesDuJour(c, new Date(minuit))).toEqual({ limite: 2, faites: 0, reste: 2, fini: false });
  });

  it("fin illisible : le compte du serveur est gardé", () => {
    expect(enviesDuJour(compte("e", { envies_jour: enviesJour(2, 2, "?") }), midi)?.fini).toBe(true);
  });
});

describe("« Choisis une envie » avec une limite (CA22 à CA24, CA28)", () => {
  it("sans limite : le même écran que sans le champ, ni jetons ni région d'annonce", async () => {
    const sans = await liste(undefined);
    const avant = rendu(sans.racine.querySelector("kf-choix-envie"));
    nettoyer();
    const aucune = await liste(enviesJour(7, "aucune"));
    expect(rendu(aucune.racine.querySelector("kf-choix-envie"))).toBe(avant);
    expect(aucune.racine.querySelector(".rangee-limite, .jetons-envies, .annonce-fini, .limitee")).toBeNull();
  });

  it("sous la limite : jetons pleins puis vides, nom accessible ; tuiles et écriture comme avant", async () => {
    const { racine } = await liste(enviesJour(1, 3));
    const jetons = racine.querySelector("kf-choix-envie .jetons-envies") as HTMLElement;
    expect(jetons.getAttribute("role")).toBe("img");
    expect(jetons.getAttribute("aria-label")).toBe("Encore 2 envies aujourd'hui, sur 3");
    expect(tous(jetons, ".jeton-envie").map((j) => j.classList.contains("plein"))).toEqual([true, true, false]);
    // La région d'annonce est déjà là, vide.
    const region = racine.querySelector("kf-choix-envie .annonce-fini") as HTMLElement;
    expect(region.getAttribute("role")).toBe("status");
    expect(texte(region)).toBe("");
    expect(tuile(racine, "histoire").classList.contains("portee")).toBe(true);
    expect(tuile(racine, "parc").classList.contains("loin")).toBe(true);
    expect(racine.querySelector("kf-choix-envie .autre-envie-bas")?.hasAttribute("aria-disabled")).toBe(false);
  });

  it("noms des jetons : singulier et pluriel, français et anglais (CA30)", () => {
    const noms = () => {
      const { jetons } = textes.enfants.limite;
      return [jetons(1, 2), jetons(2, 2), jetons(0, 2)];
    };
    expect(noms()).toEqual([
      "Encore 1 envie aujourd'hui, sur 2",
      "Encore 2 envies aujourd'hui, sur 2",
      "Plus d'envie aujourd'hui",
    ]);
    definirLangue("en");
    expect(noms()).toEqual(["1 wish left today, out of 2", "2 wishes left today, out of 2", "No wishes left today"]);
  });

  it("limite atteinte : bandeau, tuiles au repos, inertes, raison dans le nom, sans « encore N »", async () => {
    const { panneau, racine, connexion } = await liste(enviesJour(2, 2), 4);
    expect(texte(racine.querySelector("kf-choix-envie .annonce-fini"))).toBe(FINI);
    expect(racine.querySelector(".jetons-envies")?.getAttribute("aria-label")).toBe("Plus d'envie aujourd'hui");
    expect(tous(racine, "kf-choix-envie .jeton-envie.plein")).toHaveLength(0);
    const dessert = tuile(racine, "dessert");
    expect(dessert.classList.contains("repos")).toBe(true);
    expect(dessert.getAttribute("aria-disabled")).toBe("true");
    expect(dessert.disabled).toBe(false);
    expect(dessert.getAttribute("aria-label")).toBe("Choisir le dessert, 5 étoiles, c'est tout pour aujourd'hui");
    // Il manque aussi des étoiles : rien ne le dit, en gagner n'y changerait rien.
    expect(
      racine.querySelector("kf-choix-envie .loin, kf-choix-envie .encore-tuile, kf-choix-envie .etoiles-tuile .manquante"),
    ).toBeNull();
    dessert.click();
    await stabiliser(panneau);
    expect(racine.querySelector("dialog.confirmer-envie")).toBeNull();
    const autre = racine.querySelector("kf-choix-envie .autre-envie-bas") as HTMLButtonElement;
    expect(autre.getAttribute("aria-disabled")).toBe("true");
    expect(autre.disabled).toBe(false);
    expect(texte(autre)).toContain("J'ai une autre envie");
    expect(texte(autre)).toContain("c'est tout pour aujourd'hui");
    autre.click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-idee-enfant")).toBeNull();
    expect(connexion.commandes()).toEqual([]);
  });

  it("« Demandée » l'emporte sur le repos ; une place libérée rend l'écran", async () => {
    const t = ticket({
      statut: "idee",
      assignes: [ENFANT_1],
      envie: { membre: ENFANT_1, prix: 5, etat: "reservee", proposee: "dessert" },
    });
    const { panneau, racine, connexion } = await liste(enviesJour(1, 1), 9, { tickets: [t] });
    expect(tuile(racine, "dessert").classList.contains("demandee")).toBe(true);
    expect(tuile(racine, "histoire").classList.contains("repos")).toBe(true);
    // « Pas maintenant » d'un parent : la place se libère, sans rechargement.
    connexion.emettreChangements(changerCompte(enviesJour(0, 1)));
    await stabiliser(panneau);
    expect(texte(racine.querySelector("kf-choix-envie .annonce-fini"))).toBe("");
    expect(tuile(racine, "histoire").classList.contains("portee")).toBe(true);
  });

  it("parent : les jetons en lecture, avec son message, sans bandeau", async () => {
    const { panneau, racine } = await monterEnfants({
      moi: MOI_PARENT,
      modeEnfants: "allume",
      enviesProposees: enviesProposees(),
      etoiles: avecJour(enviesJour(2, 2)),
    });
    (racine.querySelector(`.pastille-etoiles[data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliser(panneau);
    const vers = racine.querySelector("kf-mes-etoiles .vers-liste") as HTMLButtonElement;
    // Son bouton n'est pas au repos : il consulte.
    expect(vers.getAttribute("aria-label")).not.toContain("aujourd'hui");
    vers.click();
    await stabiliser(panneau);
    const ecran = racine.querySelector("kf-choix-envie") as HTMLElement;
    expect(ecran.querySelectorAll(".jeton-envie")).toHaveLength(2);
    expect(ecran.querySelector(".bandeau-fini, .tuile-envie.repos")).toBeNull();
    expect(texte(ecran)).toContain("Seul un enfant propose une envie");
  });

  it("boîte à idées fermée pendant la liste : son message seul, ni jetons ni bandeau", async () => {
    const { panneau, racine, connexion } = await liste(enviesJour(2, 2));
    connexion.emettreInstantane({
      ...instantane({ moi: MOI_ECRAN, reglages: { boite_a_idees: false }, enviesProposees: enviesProposees() }),
      etoiles: avecJour(enviesJour(2, 2)),
    });
    await stabiliser(panneau);
    const ecran = racine.querySelector("kf-choix-envie") as HTMLElement;
    expect(texte(ecran)).toContain("La boîte à idées est fermée.");
    expect(ecran.querySelector(".jetons-envies, .annonce-fini, .repos")).toBeNull();
  });
});

describe("écrans déjà ouverts quand la limite tombe (CA25)", () => {
  it("confirmation : le bandeau remplace « Je la demande ! », le focus reste dans le dialogue", async () => {
    const { panneau, racine, connexion } = await liste(enviesJour(0, 1));
    tuile(racine, "dessert").click();
    await stabiliser(panneau);
    const d = racine.querySelector("dialog.confirmer-envie") as HTMLDialogElement;
    expect(bouton(d, "Je la demande !")).toBeDefined();
    expect(texte(d.querySelector(".annonce-fini"))).toBe("");
    connexion.emettreChangements(changerCompte(enviesJour(1, 1)));
    await stabiliser(panneau);
    expect(texte(d.querySelector(".annonce-fini"))).toBe(FINI);
    expect(bouton(d, "Je la demande !")).toBeUndefined();
    expect(bouton(d, "Retour")).toBeDefined();
    expect(d.contains(racine.activeElement)).toBe(true);
    expect(connexion.commandes()).toEqual([]);
  });

  it("la dernière envie du jour : « Demandé ! » reste, la liste derrière est au repos", async () => {
    const { panneau, racine, connexion } = await liste(enviesJour(0, 1));
    tuile(racine, "histoire").click();
    await stabiliser(panneau);
    bouton(racine.querySelector("dialog.confirmer-envie") as HTMLElement, "Je la demande !")?.click();
    await stabiliser(panneau);
    const t = ticket({
      statut: "idee",
      assignes: [ENFANT_1],
      envie: { membre: ENFANT_1, prix: 3, etat: "reservee", proposee: "histoire" },
    });
    connexion.emettreChangements([
      { collection: "ticket", action: "cree", id: t.id, objet: t },
      ...changerCompte(enviesJour(1, 1), 6),
    ]);
    await stabiliser(panneau);
    // L'événement arrive avant la réponse : pas de bandeau pendant l'envoi.
    expect(racine.querySelector("dialog.confirmer-envie .bandeau-fini")).toBeNull();
    connexion.resoudre({ ticket: t });
    await stabiliser(panneau);
    expect(texte(racine.querySelector("dialog.confirmer-envie h2"))).toBe("Demandé !");
    expect(racine.querySelector("dialog.confirmer-envie .bandeau-fini")).toBeNull();
    expect(tuile(racine, "histoire").classList.contains("demandee")).toBe(true);
    expect(tuile(racine, "dessert").classList.contains("repos")).toBe(true);
  });

  it("refus limite_envies (deux écrans à la fois) : le message du serveur, retraduit", async () => {
    const { panneau, racine, connexion } = await liste(enviesJour(0, 1));
    tuile(racine, "dessert").click();
    await stabiliser(panneau);
    bouton(racine.querySelector("dialog.confirmer-envie") as HTMLElement, "Je la demande !")?.click();
    await stabiliser(panneau);
    connexion.rejeter({ code: "limite_envies", message: FINI });
    await stabiliser(panneau);
    expect(texte(racine.querySelector("kf-choix-envie [role=alert]"))).toBe(FINI);
    definirLangue("en");
    await stabiliser(panneau);
    expect(texte(racine.querySelector("kf-choix-envie [role=alert]"))).toBe("That's all for today, come back tomorrow!");
  });

  async function ecriture(jour: EnviesJour | undefined) {
    const monte = await monterEnfants({ enfant: ENFANT_1, enviesProposees: [], etoiles: avecJour(jour) });
    (monte.racine.querySelector("kf-tirelire .bouton-envie") as HTMLButtonElement).click();
    await stabiliser(monte.panneau);
    return monte;
  }

  it("écriture libre sans limite : le même écran que sans le champ", async () => {
    const avant = rendu((await ecriture(undefined)).racine.querySelector("kf-idee-enfant"));
    nettoyer();
    expect(rendu((await ecriture(enviesJour(3, "aucune"))).racine.querySelector("kf-idee-enfant"))).toBe(avant);
  });

  it("écriture libre, étape 1 : le bandeau remplace les tuiles (liste vide, CA26)", async () => {
    const { racine } = await ecriture(enviesJour(1, 1));
    expect(texte(racine.querySelector("kf-idee-enfant .annonce-fini"))).toBe(FINI);
    expect(racine.querySelector(".tuile-idee")).toBeNull();
  });

  it("écriture libre, étape 2 : « J'envoie » disparaît, le texte reste, et revient avec une place", async () => {
    const { panneau, racine, connexion } = await ecriture(enviesJour(0, 1));
    (racine.querySelector(".tuile-idee") as HTMLButtonElement).click();
    await stabiliser(panneau);
    saisir(racine.querySelector("input[name=titre-idee]"), "Une cabane dans le salon");
    await stabiliser(panneau);
    connexion.emettreChangements(changerCompte(enviesJour(1, 1)));
    await stabiliser(panneau);
    expect(texte(racine.querySelector("kf-idee-enfant .annonce-fini"))).toBe(FINI);
    expect(bouton(racine, "J'envoie")).toBeUndefined();
    const champ = () => racine.querySelector("input[name=titre-idee]") as HTMLInputElement;
    expect(champ().value).toBe("Une cabane dans le salon");
    connexion.emettreChangements(changerCompte(enviesJour(0, 1)));
    await stabiliser(panneau);
    expect(champ().value).toBe("Une cabane dans le salon");
    bouton(racine, "J'envoie")?.click();
    await stabiliser(panneau);
    // Étape 3 : « Ton envie est partie ! » reste, même si c'était la dernière.
    connexion.emettreChangements(changerCompte(enviesJour(1, 1), 4));
    connexion.resoudre({ ticket: ticket({ statut: "idee" }) });
    await stabiliser(panneau);
    expect(texte(racine.querySelector(".idee-partie"))).toContain("Ton envie est partie !");
    expect(racine.querySelector("kf-idee-enfant .bandeau-fini")).toBeNull();
  });

  describe("la région d'annonce reste le même élément, le focus n'est pas perdu (CA28)", () => {
    const region = (racine: ParentNode, ecran: string) => racine.querySelector(`${ecran} .annonce-fini`);

    /** Place le focus, fait tomber la limite, et vérifie que la région vide déjà là reçoit le bandeau. */
    async function tomber(monte: Awaited<ReturnType<typeof liste>>, ecran: string, focus: HTMLElement) {
      const { panneau, racine, connexion } = monte;
      focus.focus();
      expect(racine.activeElement).toBe(focus);
      const avant = region(racine, ecran);
      expect(avant).not.toBeNull();
      expect(texte(avant)).toBe("");
      connexion.emettreChangements(changerCompte(enviesJour(1, 1)));
      await stabiliser(panneau);
      expect(region(racine, ecran)).toBe(avant);
      expect(texte(avant)).toBe(FINI);
    }

    it("écriture libre, étape 1 : le focus passe des tuiles à « Fermer » ; la région reste au retour d'une place", async () => {
      const monte = await ecriture(enviesJour(0, 1));
      const { panneau, racine, connexion } = monte;
      await tomber(monte, "kf-idee-enfant", racine.querySelector(".tuile-idee") as HTMLElement);
      expect(racine.querySelector(".tuile-idee")).toBeNull();
      const fermer = racine.querySelector("kf-idee-enfant .fermer-idee");
      expect(racine.activeElement).toBe(fermer);
      const avant = region(racine, "kf-idee-enfant");
      connexion.emettreChangements(changerCompte(enviesJour(0, 1)));
      await stabiliser(panneau);
      expect(region(racine, "kf-idee-enfant")).toBe(avant);
      expect(texte(avant)).toBe("");
      expect(tous(racine, ".tuile-idee")).toHaveLength(8);
      expect(racine.activeElement).toBe(fermer);
    });

    it("écriture libre, étape 2 : le champ garde le focus ; « J'envoie » le rend à « Fermer »", async () => {
      for (const [choix, arrivee] of [
        ["input[name=titre-idee]", "input[name=titre-idee]"],
        [".envoyer-idee", ".fermer-idee"],
      ]) {
        const monte = await ecriture(enviesJour(0, 1));
        const { panneau, racine } = monte;
        (racine.querySelector(".tuile-idee") as HTMLButtonElement).click();
        await stabiliser(panneau);
        await tomber(monte, "kf-idee-enfant", racine.querySelector(`kf-idee-enfant ${choix}`) as HTMLElement);
        expect(racine.activeElement).toBe(racine.querySelector(`kf-idee-enfant ${arrivee}`));
        nettoyer();
      }
    });

    it("liste : la tuile ou « J'ai une autre envie » garde le focus, au repos", async () => {
      for (const choix of ['.tuile-envie[data-envie="dessert"]', ".autre-envie-bas"]) {
        const monte = await liste(enviesJour(0, 1));
        const element = monte.racine.querySelector(`kf-choix-envie ${choix}`) as HTMLElement;
        await tomber(monte, "kf-choix-envie", element);
        expect(monte.racine.activeElement, choix).toBe(element);
        expect(element.getAttribute("aria-disabled")).toBe("true");
        nettoyer();
      }
    });

    it("confirmation : le focus passe de « Je la demande ! » à « Retour »", async () => {
      const monte = await liste(enviesJour(0, 1));
      const { panneau, racine } = monte;
      tuile(racine, "dessert").click();
      await stabiliser(panneau);
      await tomber(monte, "dialog.confirmer-envie", racine.querySelector(".je-la-demande") as HTMLElement);
      expect(racine.activeElement).toBe(racine.querySelector("dialog.confirmer-envie .retour-confirmer"));
    });
  });

  it("une idée ordinaire n'est jamais limitée", async () => {
    const { panneau, racine } = await monterEnfants({ enfant: ENFANT_1, etoiles: avecJour(enviesJour(1, 1)) });
    (racine.querySelector("kf-entete .creer") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-idee-enfant .annonce-fini")).toBeNull();
    expect(tous(racine, ".tuile-idee")).toHaveLength(8);
  });
});

describe("tirelire et « Mes étoiles » (CA22, CA26)", () => {
  it("tirelire : lune et nom qui l'explique, bouton touchable ; rien ne change sous la limite", async () => {
    const monter = (jour?: EnviesJour) =>
      monterEnfants({ enfant: ENFANT_1, enviesProposees: enviesProposees(), etoiles: avecJour(jour) });
    const sans = rendu((await monter()).racine.querySelector("kf-tirelire"));
    nettoyer();
    expect(rendu((await monter(enviesJour(1, 2))).racine.querySelector("kf-tirelire"))).toBe(sans);
    nettoyer();
    const { panneau, racine } = await monter(enviesJour(2, 2));
    const envie = racine.querySelector("kf-tirelire .bouton-envie") as HTMLButtonElement;
    expect(envie.getAttribute("aria-label")).toBe("Proposer une envie : c'est tout pour aujourd'hui");
    expect(envie.querySelector(".lune-envie svg")).not.toBeNull();
    expect(envie.querySelector(".rangee-etoiles")).toBeNull();
    expect(envie.disabled).toBe(false);
    envie.click();
    await stabiliser(panneau);
    expect(texte(racine.querySelector("kf-choix-envie .annonce-fini"))).toBe(FINI);
  });

  it("« Mes étoiles » : la même chose", async () => {
    const { panneau, racine } = await monterEnfants({
      enfant: ENFANT_1,
      enviesProposees: enviesProposees(),
      etoiles: avecJour(enviesJour(1, 1)),
    });
    (racine.querySelector(`.pastille-etoiles[data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliser(panneau);
    const envie = racine.querySelector("kf-mes-etoiles .vers-liste") as HTMLButtonElement;
    expect(envie.getAttribute("aria-label")).toBe("Choisir une envie : c'est tout pour aujourd'hui");
    expect(envie.querySelector(".lune-envie")).not.toBeNull();
    envie.click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-choix-envie .bandeau-fini")).not.toBeNull();
  });

  it("téléphone de l'enfant (CA27)", async () => {
    const id = MOI_ENFANT.membre_id as string;
    const { panneau, racine } = await monterEnfants({
      moi: MOI_ENFANT,
      narrow: true,
      modeEnfants: "allume",
      enviesProposees: enviesProposees(),
      etoiles: { [id]: compte(id, { envies_jour: enviesJour(1, 1) }) },
    });
    (racine.querySelector("kf-tirelire .bouton-envie") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(racine.querySelector(".etroit kf-choix-envie .bandeau-fini")).not.toBeNull();
  });
});

describe("minuit sans rechargement (CA17, CA27)", () => {
  const MINUTE = 60_000;
  const id = MOI_ENFANT.membre_id as string;

  it("panneau : l'écran redevient disponible au prochain rafraîchissement", async () => {
    vi.useFakeTimers();
    const fin = new Date(Date.now() + MINUTE).toISOString();
    const { panneau, racine } = await monterEnfants({
      moi: MOI_ENFANT,
      modeEnfants: "allume",
      fauxTemps: true,
      enviesProposees: enviesProposees(),
      etoiles: { [id]: compte(id, { envies_jour: enviesJour(2, 2, fin) }) },
    });
    (racine.querySelector("kf-tirelire .bouton-envie") as HTMLButtonElement).click();
    await stabiliserFaux(panneau);
    expect(racine.querySelector("kf-choix-envie .bandeau-fini")).not.toBeNull();
    await vi.advanceTimersByTimeAsync(RAFRAICHISSEMENT_MS);
    await stabiliserFaux(panneau);
    expect(racine.querySelector("kf-choix-envie .bandeau-fini")).toBeNull();
    expect(tous(racine, "kf-choix-envie .jeton-envie.plein")).toHaveLength(2);
  });

  it("carte murale : cachée avant minuit, à jour dès qu'elle redevient visible", async () => {
    vi.useFakeTimers();
    let cachee = false;
    const espion = vi
      .spyOn(document, "visibilityState", "get")
      .mockImplementation(() => (cachee ? "hidden" : "visible"));
    const visible = (v: boolean) => {
      cachee = !v;
      document.dispatchEvent(new Event("visibilitychange"));
    };
    const fin = new Date(Date.now() + MINUTE).toISOString();
    const { carte, racine } = await monterCarte({
      fauxTemps: true,
      config: { disposition_enfants: "couloirs" },
      enfant: ENFANT_1,
      instantane: {
        ...instantane({ moi: MOI_ECRAN, enviesProposees: enviesProposees() }),
        etoiles: avecJour(enviesJour(1, 1, fin)),
      },
    });
    const lune = () => racine.querySelector("kf-tirelire .lune-envie");
    expect(lune()).not.toBeNull();
    visible(false);
    await vi.advanceTimersByTimeAsync(1.5 * MINUTE); // moins que le retour automatique
    visible(true);
    await stabiliserFaux(carte);
    expect(racine.querySelector("kf-tirelire")).not.toBeNull();
    expect(lune()).toBeNull();
    espion.mockRestore();
  });
});
