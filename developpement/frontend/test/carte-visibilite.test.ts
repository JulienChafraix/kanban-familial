// Lot P3-c, CA17 : visibilité de la carte murale (analyse 3.11).
import { afterEach, describe, expect, it, vi } from "vitest";
import { Visibilite } from "../src/carte/visibilite.ts";
import { RAFRAICHISSEMENT_MS } from "../src/etat/temps.ts";
import { stylesCarte } from "../src/theme-carte.ts";
import { MOI_PARENT } from "./outils/donnees.ts";
import { nettoyer, stabiliserFaux } from "./outils/monter.ts";
import { monterCarte } from "./outils/monter-carte.ts";
import { FauxIntersectionObserver, installerObservateurs, pageVisible, restaurerPage } from "./outils/visibilite.ts";

afterEach(() => {
  nettoyer();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  restaurerPage();
});

async function monter() {
  vi.useFakeTimers({ shouldAdvanceTime: false });
  return monterCarte({ moi: MOI_PARENT, fauxTemps: true });
}

describe("visibilité de la carte (CA17)", () => {
  it("hors de l'écran : plus de minuterie de « maintenant », data-cachee posé", async () => {
    installerObservateurs();
    const { carte } = await monter();
    const io = FauxIntersectionObserver.instances[0];
    expect(io.cibles).toEqual([carte]);
    expect(io.options).toEqual({ threshold: 0 });
    expect(vi.getTimerCount()).toBe(1);
    io.annoncer(false);
    await stabiliserFaux(carte);
    expect(carte.hasAttribute("data-cachee")).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
    expect(carte["_intervalle"]).toBeNull();
  });

  it("de retour à l'écran : « maintenant » relu, minuterie relancée, retour automatique vérifié", async () => {
    installerObservateurs();
    const { carte } = await monter();
    const io = FauxIntersectionObserver.instances[0];
    io.annoncer(false);
    const verifier = vi.spyOn(carte.inactivite, "verifier");
    // Six heures plus tard (la nuit) : aucune minuterie n'a tourné.
    const plusTard = Date.now() + 6 * 3600_000;
    vi.setSystemTime(plusTard);
    io.annoncer(true);
    await stabiliserFaux(carte);
    expect(carte.hasAttribute("data-cachee")).toBe(false);
    expect(carte["_maintenant"].getTime()).toBe(plusTard);
    expect(vi.getTimerCount()).toBe(1);
    expect(verifier).toHaveBeenCalledTimes(1);
    // La minuterie relancée rafraîchit « maintenant » comme avant.
    vi.advanceTimersByTime(RAFRAICHISSEMENT_MS);
    expect(carte["_maintenant"].getTime()).toBe(plusTard + RAFRAICHISSEMENT_MS);
  });

  it("page cachée (écran éteint) : la même chose, par visibilitychange", async () => {
    installerObservateurs();
    const { carte } = await monter();
    pageVisible(false);
    expect(carte.hasAttribute("data-cachee")).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
    pageVisible(true);
    expect(carte.hasAttribute("data-cachee")).toBe(false);
    expect(vi.getTimerCount()).toBe(1);
  });

  it("cachée si l'une des deux l'est : page visible mais carte hors de l'écran", async () => {
    installerObservateurs();
    const { carte } = await monter();
    const io = FauxIntersectionObserver.instances[0];
    io.annoncer(false);
    pageVisible(false);
    pageVisible(true);
    expect(carte.hasAttribute("data-cachee")).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
    io.annoncer(true);
    expect(carte.hasAttribute("data-cachee")).toBe(false);
  });

  it("sans IntersectionObserver : seulement visibilitychange", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const { carte } = await monter();
    pageVisible(false);
    expect(carte.hasAttribute("data-cachee")).toBe(true);
    pageVisible(true);
    expect(carte.hasAttribute("data-cachee")).toBe(false);
  });

  it("montée alors que la page est cachée : cachée tout de suite", async () => {
    pageVisible(false, false);
    const { carte } = await monter();
    expect(carte.hasAttribute("data-cachee")).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("détachée : observateur déconnecté, écouteur retiré, attribut retiré", async () => {
    installerObservateurs();
    const retirer = vi.spyOn(document, "removeEventListener");
    const { carte } = await monter();
    pageVisible(false);
    carte.remove();
    expect(FauxIntersectionObserver.deconnexions).toBe(1);
    expect(retirer).toHaveBeenCalledWith("visibilitychange", expect.any(Function));
    expect(carte.hasAttribute("data-cachee")).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("la feuille de style met les animations en pause sous data-cachee", () => {
    const css = stylesCarte.cssText.replace(/\s+/g, " ");
    expect(css).toContain(":host([data-cachee]) *");
    expect(css).toContain("animation-play-state: paused !important");
  });

  it("Visibilite : surChangement seulement aux changements", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const vu = vi.fn();
    const v = new Visibilite(document.body, vu);
    v.demarrer();
    v.demarrer();
    expect(vu).not.toHaveBeenCalled();
    pageVisible(true);
    expect(vu).not.toHaveBeenCalled();
    pageVisible(false);
    pageVisible(false);
    expect(vu.mock.calls).toEqual([[false]]);
    v.arreter();
    pageVisible(true);
    expect(vu.mock.calls).toEqual([[false]]);
    expect(v.visible).toBe(true);
  });
});
