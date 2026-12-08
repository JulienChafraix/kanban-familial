// P3-e, CA21 : notification d'information, bouton d'action, durée, suspension.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Horloge } from "../src/api/connexion.ts";
import { DUREE_NOTIFICATION_MS } from "../src/composants/kf-notifications.ts";
import { instantane } from "./outils/donnees.ts";
import { monterPanneau, nettoyer, stabiliser, texte } from "./outils/monter.ts";

afterEach(nettoyer);

/** Horloge comptée : les minuteries ne partent que quand on le demande. */
function fausseHorloge() {
  const minuteries = new Map<number, { f: () => void; ms: number }>();
  let numero = 0;
  const horloge: Horloge = {
    setTimeout: (f: () => void, ms: number) => {
      numero += 1;
      minuteries.set(numero, { f, ms });
      return numero;
    },
    clearTimeout: (id: unknown) => {
      minuteries.delete(id as number);
    },
  } as Horloge;
  const declencher = () => {
    for (const [id, m] of [...minuteries]) {
      if (m.ms !== DUREE_NOTIFICATION_MS) continue;
      minuteries.delete(id);
      m.f();
    }
  };
  const actives = () => [...minuteries.values()].filter((m) => m.ms === DUREE_NOTIFICATION_MS).length;
  return { horloge, declencher, actives };
}

async function monter() {
  const monte = await monterPanneau({ instantane: instantane({ modeles: [] }) });
  const h = fausseHorloge();
  monte.panneau.horloge = h.horloge;
  return { ...monte, ...h };
}

describe("notification d'information", () => {
  it("région à part (role=status, polie), bouton d'action, 8 secondes", async () => {
    const { panneau, racine, declencher } = await monter();
    const faire = vi.fn();
    panneau.informer("« Ranger son linge » créé pour Enfant 1.", { libelle: "Annuler", faire });
    await stabiliser(panneau);
    const region = racine.querySelector(".notifications-info") as HTMLElement;
    expect(region.getAttribute("role")).toBe("status");
    expect(region.getAttribute("aria-live")).toBe("polite");
    expect(racine.querySelector(".notifications[role=alert] .notification")).toBeNull();
    expect(texte(region.querySelector(".texte"))).toBe("« Ranger son linge » créé pour Enfant 1.");
    expect(DUREE_NOTIFICATION_MS).toBe(8000);
    declencher();
    await stabiliser(panneau);
    expect(racine.querySelector(".notification.info")).toBeNull();
    expect(faire).not.toHaveBeenCalled();
  });

  it("l'action ferme le message puis agit ; sans action, un bouton Fermer", async () => {
    const { panneau, racine } = await monter();
    const faire = vi.fn();
    panneau.informer("A", { libelle: "Annuler", faire });
    await stabiliser(panneau);
    (racine.querySelector(".action-notification") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(faire).toHaveBeenCalledOnce();
    expect(racine.querySelector(".notification.info")).toBeNull();
    panneau.informer("B");
    await stabiliser(panneau);
    (racine.querySelector(".notification.info .bouton-icone") as HTMLButtonElement).click();
    await stabiliser(panneau);
    expect(racine.querySelector(".notification.info")).toBeNull();
  });

  it("un seul message d'information à la fois", async () => {
    const { panneau, racine } = await monter();
    panneau.informer("A");
    panneau.informer("B");
    await stabiliser(panneau);
    expect([...racine.querySelectorAll(".notification.info .texte")].map((n) => texte(n))).toEqual(["B"]);
  });

  it("suspendue au survol et au focus, puis repart pour une durée entière", async () => {
    const { panneau, racine, actives, declencher } = await monter();
    panneau.informer("A", { libelle: "Annuler", faire: () => undefined });
    await stabiliser(panneau);
    const message = racine.querySelector(".notification.info") as HTMLElement;
    expect(actives()).toBe(1);
    message.dispatchEvent(new Event("pointerenter"));
    expect(actives()).toBe(0);
    declencher();
    await stabiliser(panneau);
    expect(racine.querySelector(".notification.info")).not.toBeNull();
    message.dispatchEvent(new Event("pointerleave"));
    expect(actives()).toBe(1);
    // Une reprise de plus ne double pas la minuterie.
    message.dispatchEvent(new Event("pointerleave"));
    expect(actives()).toBe(1);
    message.dispatchEvent(new FocusEvent("focusin"));
    expect(actives()).toBe(0);
    // Le focus reste dedans : rien ne repart.
    const bouton = message.querySelector("button") as HTMLButtonElement;
    message.dispatchEvent(new FocusEvent("focusout", { relatedTarget: bouton }));
    expect(actives()).toBe(0);
    message.dispatchEvent(new FocusEvent("focusout", { relatedTarget: null }));
    expect(actives()).toBe(1);
    declencher();
    await stabiliser(panneau);
    expect(racine.querySelector(".notification.info")).toBeNull();
  });

  it("les erreurs restent dans leur région (role=alert)", async () => {
    const { panneau, racine } = await monter();
    panneau.notifier({ titre: "Erreur", texte: "Refusé" });
    panneau.informer("A");
    await stabiliser(panneau);
    expect(texte(racine.querySelector(".notifications[role=alert]"))).toContain("Refusé");
    expect(texte(racine.querySelector(".notifications-info"))).toBe("A");
  });
});
