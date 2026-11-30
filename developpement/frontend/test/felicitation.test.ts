// CA22 (P3-b) : félicitation après « Fini ! », discrète, sans son, sans animation si demandé.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Ticket } from "../src/api/types.ts";
import { DUREE_FELICITATION_MS } from "../src/composants/kf-felicitation.ts";
import { stylesEnfants } from "../src/theme-enfants.ts";
import { ENFANT_1, ENFANT_2, ticket } from "./outils/donnees.ts";
import { carteEnfant, monterEnfants } from "./outils/enfants.ts";
import { compte, mouvement } from "./outils/etoiles.ts";
import type { FausseConnexion } from "./outils/fausse-connexion.ts";
import { nettoyer, stabiliser, stabiliserFaux, texte } from "./outils/monter.ts";

afterEach(() => {
  nettoyer();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const enCours = () => ticket({ id: "table", titre: "Mettre la table", assignes: [ENFANT_1], statut: "en_cours", nature: "coup_de_main" });

/** Le serveur publie (ticket fait, puis étoiles), puis répond. */
function repondreFait(connexion: FausseConnexion, t: Ticket, gain: boolean): void {
  const fait: Ticket = { ...t, statut: "fait", version: t.version + 1, fait_le: new Date().toISOString() };
  connexion.emettreChangements([
    { collection: "ticket", action: "modifie", id: t.id, objet: fait },
    ...(gain
      ? [
          {
            collection: "etoiles" as const,
            action: "modifie" as const,
            id: ENFANT_1,
            objet: compte(ENFANT_1, { disponible: 10 }),
            mouvements: [mouvement({ ticket_id: t.id, membre: ENFANT_1 })],
          },
        ]
      : []),
  ]);
  connexion.resoudre({ ticket: fait });
}

async function finir(gain: boolean, fauxTemps = false) {
  const t = enCours();
  const monte = await monterEnfants({ enfant: ENFANT_1, tickets: [t], fauxTemps });
  const attendre = fauxTemps ? stabiliserFaux : stabiliser;
  const zone = monte.racine.querySelector(`.couloir-enfant[data-membre="${ENFANT_1}"] .zone-felicitation`) as HTMLElement;
  expect(zone.getAttribute("role")).toBe("status");
  expect(zone.getAttribute("aria-live")).toBe("polite");
  expect(texte(zone)).toBe("");
  (carteEnfant(monte.racine, "table")?.querySelector("button") as HTMLButtonElement).click();
  await attendre(monte.panneau);
  expect(monte.connexion.commandes().at(-1)).toMatchObject({ type: "kanban_familial/ticket/deplacer", statut: "fait" });
  repondreFait(monte.connexion, t, gain);
  await attendre(monte.panneau);
  return monte;
}

function bulle(racine: ParentNode, membre = ENFANT_1): HTMLElement | null {
  return racine.querySelector(`.couloir-enfant[data-membre="${membre}"] .felicitation`);
}

describe("félicitation (CA22)", () => {
  it("« Bravo ! +1 étoile » si le gain est arrivé par les événements, dans la zone aria-live", async () => {
    const { racine } = await finir(true);
    expect(texte(bulle(racine))).toBe("Bravo ! +1 étoile");
    expect(bulle(racine)?.closest("[aria-live=polite]")).not.toBeNull();
    expect(bulle(racine, ENFANT_2)).toBeNull();
  });

  it("sans gain publié (tâche obligatoire, refaite) : « Bravo, c'est fait ! »", async () => {
    const { racine } = await finir(false);
    expect(texte(bulle(racine))).toBe("Bravo, c'est fait !");
  });

  it("animée par défaut ; sous prefers-reduced-motion, aucune classe ni étoile animée", async () => {
    const animee = await finir(true);
    expect(bulle(animee.racine)?.classList.contains("animee")).toBe(true);
    expect(bulle(animee.racine)?.querySelector(".etincelles")).not.toBeNull();
    nettoyer();
    vi.stubGlobal("matchMedia", (requete: string) => ({
      matches: requete === "(prefers-reduced-motion: reduce)",
      media: requete,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    const { racine } = await finir(true);
    expect(texte(bulle(racine))).toBe("Bravo ! +1 étoile");
    expect(bulle(racine)?.classList.contains("animee")).toBe(false);
    expect(bulle(racine)?.querySelector(".etincelles")).toBeNull();
    // La feuille de style coupe aussi toute animation sous la même requête.
    const css = stylesEnfants.cssText.replace(/\s+/g, " ");
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{ \.mode-enfants \*, \.mode-enfants \*::before, \.mode-enfants \*::after \{ animation: none !important; transition: none !important; \}/);
  });

  it("aucun son : aucun AudioContext créé", async () => {
    const audio = vi.fn();
    vi.stubGlobal("AudioContext", audio);
    vi.stubGlobal("webkitAudioContext", audio);
    const { racine } = await finir(true);
    expect(bulle(racine)).not.toBeNull();
    expect(audio).not.toHaveBeenCalled();
  });

  it("disparaît au bout de 4 s", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    const { panneau, racine } = await finir(true, true);
    expect(bulle(racine)).not.toBeNull();
    vi.advanceTimersByTime(DUREE_FELICITATION_MS - 1);
    await stabiliserFaux(panneau);
    expect(bulle(racine)).not.toBeNull();
    vi.advanceTimersByTime(1);
    await stabiliserFaux(panneau);
    expect(bulle(racine)).toBeNull();
  });

  it("refusé par le serveur : pas de félicitation", async () => {
    const t = enCours();
    const { panneau, racine, connexion } = await monterEnfants({ enfant: ENFANT_1, tickets: [t] });
    (carteEnfant(racine, "table")?.querySelector("button") as HTMLButtonElement).click();
    await stabiliser(panneau);
    connexion.rejeter({ code: "version_conflict", message: "x" });
    await stabiliser(panneau);
    expect(bulle(racine)).toBeNull();
  });
});
