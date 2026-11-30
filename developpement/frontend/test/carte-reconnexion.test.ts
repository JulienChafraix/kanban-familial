// Lot P3-c, CA16 : reconnexion silencieuse de P1-c, vérifiée dans le
// contexte d'une carte murale (analyse 3.9).
import { afterEach, describe, expect, it, vi } from "vitest";
import { DELAIS_REESSAI_MS } from "../src/api/client.ts";
import { textes } from "../src/textes.ts";
import { ENFANT_1, instantane, MOI_ECRAN, MOI_PARENT, ticket } from "./outils/donnees.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { nettoyer, stabiliserFaux, texte } from "./outils/monter.ts";
import { monterCarte } from "./outils/monter-carte.ts";

afterEach(() => {
  nettoyer();
  vi.useRealTimers();
});

const CLASSIQUE = { vue: "globale", mode_enfants: "non" };

async function monter(options: Parameters<typeof monterCarte>[0] = {}) {
  vi.useFakeTimers({ shouldAdvanceTime: false });
  return monterCarte({ moi: MOI_PARENT, config: CLASSIQUE, fauxTemps: true, ...options });
}

describe("reconnexion dans la carte (CA16)", () => {
  it("disconnected : hors ligne, écritures désactivées, surcouches annulées", async () => {
    const a = ticket({ id: "a", statut: "a_faire", assignes: [ENFANT_1] });
    // Tablette en mode enfants (configuration par défaut) : « un enfant à la fois ».
    const { carte, racine, connexion } = await monter({ moi: MOI_ECRAN, tickets: [a], enfant: ENFANT_1, config: {} });
    // Un déplacement en cours : la carte est déjà affichée en cours (surcouche).
    carte["_agir"]({ type: "deplacer", ticketId: "a", statut: "en_cours" });
    await stabiliserFaux(carte);
    expect(carte["_contexte"](carte["_etat"]!).etat.tickets.get("a")?.statut).toBe("en_cours");
    connexion.declencher("disconnected");
    await stabiliserFaux(carte);
    expect(racine.querySelector(".carte-murale")?.classList.contains("hors-ligne")).toBe(true);
    expect(texte(racine.querySelector("kf-entete .puce-etat"))).toBe(textes.etat.deconnecte);
    const ctx = carte["_contexte"](carte["_etat"]!);
    expect(ctx.actif).toBe(false);
    expect(ctx.etat.tickets.get("a")?.statut).toBe("a_faire");
    // Aucun bouton d'action actif hors ligne.
    const actions = [...racine.querySelectorAll<HTMLButtonElement>("kf-vue-un-enfant button.action-enfant")];
    expect(actions.length).toBeGreaterThan(0);
    expect(actions.every((b) => b.disabled || b.getAttribute("aria-disabled") === "true")).toBe(true);
  });

  it("ready : un nouvel abonnement, l'instantané remplace l'état, l'ancien abonnement se tait", async () => {
    const { carte, racine, connexion } = await monter({ tickets: [ticket({ id: "a", titre: "Avant" })] });
    connexion.declencher("disconnected");
    await stabiliserFaux(carte);
    connexion.declencher("ready");
    await stabiliserFaux(carte);
    expect(connexion.abonnements).toHaveLength(2);
    connexion.emettreInstantane(instantane({ moi: MOI_PARENT, tickets: [ticket({ id: "b", titre: "Après" })] }));
    await stabiliserFaux(carte);
    expect(carte["_etatClient"]).toBe("abonne");
    expect([...carte["_etat"]!.tickets.keys()]).toEqual(["b"]);
    expect(racine.querySelector(".carte-murale")?.classList.contains("hors-ligne")).toBe(false);
    // Un message tardif de l'ancien abonnement est ignoré.
    connexion.abonnements[0].rappel({
      type: "changements",
      origine: null,
      changements: [{ collection: "ticket", action: "cree", id: "z", objet: ticket({ id: "z" }) }],
    });
    await stabiliserFaux(carte);
    expect(carte["_etat"]!.tickets.has("z")).toBe(false);
  });

  it("not_loaded : « Kanban indisponible » et essais espacés (1, 2, 5 s)", async () => {
    const connexion = new FausseConnexion();
    connexion.echecsAbonnement = [{ code: "not_loaded" }, { code: "not_loaded" }, { code: "not_loaded" }];
    const { carte, racine } = await monter({ connexion });
    expect(connexion.abonnements).toHaveLength(1);
    expect(texte(racine.querySelector(".message-central"))).toBe(textes.etat.nonCharge);
    for (const [i, delai] of DELAIS_REESSAI_MS.slice(0, 3).entries()) {
      vi.advanceTimersByTime(delai - 1);
      await stabiliserFaux(carte);
      expect(connexion.abonnements).toHaveLength(i + 1);
      vi.advanceTimersByTime(1);
      await stabiliserFaux(carte);
      expect(connexion.abonnements).toHaveLength(i + 2);
    }
    // Le quatrième essai réussit : l'instantané arrive, plus de minuterie d'essai.
    connexion.emettreInstantane(instantane({ moi: MOI_PARENT }));
    await stabiliserFaux(carte);
    expect(carte["_etatClient"]).toBe("abonne");
    expect(vi.getTimerCount()).toBe(1);
  });

  it("reconnect-error : « session expirée »", async () => {
    const { carte, racine, connexion } = await monter();
    connexion.declencher("reconnect-error");
    await stabiliserFaux(carte);
    expect(carte["_etatClient"]).toBe("session_expiree");
    expect(texte(racine.querySelector("kf-entete .puce-etat"))).toContain("Session expirée");
    // Avant tout instantané, le message central le dit aussi.
    nettoyer();
    const autre = await monter({ moi: undefined });
    autre.connexion.declencher("reconnect-error");
    await stabiliserFaux(autre.carte);
    expect(texte(autre.racine.querySelector(".message-central"))).toBe(textes.etat.sessionExpiree);
  });

  it("nouvelle hass.connection : l'ancienne est désabonnée et ses écouteurs retirés", async () => {
    const { carte, connexion } = await monter();
    expect(connexion.nombreEcouteurs("ready")).toBe(1);
    const nouvelle = new FausseConnexion();
    carte.hass = { connection: nouvelle };
    await stabiliserFaux(carte);
    expect(connexion.abonnements[0].desabonner).toHaveBeenCalledTimes(1);
    for (const e of ["ready", "disconnected", "reconnect-error"] as const) {
      expect(connexion.nombreEcouteurs(e)).toBe(0);
      expect(nouvelle.nombreEcouteurs(e)).toBe(1);
    }
    expect(nouvelle.abonnements).toHaveLength(1);
    nouvelle.emettreInstantane(instantane({ moi: MOI_PARENT }));
    await stabiliserFaux(carte);
    expect(carte["_etatClient"]).toBe("abonne");
  });

  it("la même connexion réaffectée ne réabonne pas", async () => {
    const { carte, connexion } = await monter();
    for (let i = 0; i < 5; i += 1) carte.hass = { connection: connexion };
    await stabiliserFaux(carte);
    expect(connexion.abonnements).toHaveLength(1);
    expect(connexion.abonnements[0].desabonner).not.toHaveBeenCalled();
  });
});
