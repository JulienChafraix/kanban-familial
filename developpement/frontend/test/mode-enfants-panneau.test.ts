// CA18, CA23 (P3-b) : allumage du mode enfants dans le panneau, interrupteur, retour au sélecteur.
import { afterEach, describe, expect, it, vi } from "vitest";
import { DELAI_INACTIVITE_MS } from "../src/etat/ecran-partage.ts";
import { APPUI_MAINTENU_MS, CLE_MODE_ENFANTS } from "../src/etat/mode-enfants.ts";
import { ENFANT_1, MOI_ECRAN, MOI_ENFANT, MOI_PARENT, ticket } from "./outils/donnees.ts";
import { monterEnfants } from "./outils/enfants.ts";
import { bouton, nettoyer, stabiliser, stabiliserFaux, texte } from "./outils/monter.ts";

afterEach(() => {
  nettoyer();
  vi.useRealTimers();
});

function interrupteur(racine: ParentNode): HTMLButtonElement | null {
  return racine.querySelector<HTMLButtonElement>("kf-entete .interrupteur-enfants");
}

describe("allumage et mémorisation (CA18)", () => {
  it("tablette, automatique : allumé ; un appui bref ne change rien, un appui de 2 s l'éteint et le mémorise", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    const { panneau, racine } = await monterEnfants({ enfant: ENFANT_1, fauxTemps: true });
    const inter = interrupteur(racine) as HTMLButtonElement;
    expect(inter.getAttribute("role")).toBe("switch");
    expect(inter.getAttribute("aria-checked")).toBe("true");
    expect(inter.getAttribute("data-appui")).toBe("maintenu");
    expect(texte(inter)).toContain("Maintenir 2 secondes pour éteindre");
    // Appui bref : rien.
    inter.click();
    inter.dispatchEvent(new Event("pointerdown"));
    vi.advanceTimersByTime(800);
    inter.dispatchEvent(new Event("pointerup"));
    vi.advanceTimersByTime(APPUI_MAINTENU_MS);
    await stabiliserFaux(panneau);
    expect(racine.querySelector("kf-vue-enfants")).not.toBeNull();
    expect(localStorage.getItem(CLE_MODE_ENFANTS)).toBeNull();
    // Appui maintenu 2 s : éteint, mémorisé, interface de P1-c (droits inchangés).
    interrupteur(racine)?.dispatchEvent(new Event("pointerdown"));
    await stabiliserFaux(panneau);
    expect(interrupteur(racine)?.classList.contains("maintien")).toBe(true);
    vi.advanceTimersByTime(APPUI_MAINTENU_MS - 1);
    await stabiliserFaux(panneau);
    expect(racine.querySelector("kf-vue-enfants")).not.toBeNull();
    vi.advanceTimersByTime(1);
    await stabiliserFaux(panneau);
    expect(racine.querySelector("kf-vue-enfants")).toBeNull();
    expect(racine.querySelector("kf-vue-personne, kf-tableau")).not.toBeNull();
    expect(localStorage.getItem(CLE_MODE_ENFANTS)).toBe("eteint");
    expect(texte(racine.querySelector(".qui"))).toContain("Tu es Enfant 1");
    // Éteint : un appui simple (nouveau pointerdown, puis clic) le rallume.
    expect(interrupteur(racine)?.getAttribute("data-appui")).toBe("simple");
    interrupteur(racine)?.dispatchEvent(new Event("pointerdown"));
    interrupteur(racine)?.dispatchEvent(new Event("pointerup"));
    interrupteur(racine)?.click();
    await stabiliserFaux(panneau);
    expect(racine.querySelector("kf-vue-enfants")).not.toBeNull();
    expect(localStorage.getItem(CLE_MODE_ENFANTS)).toBe("allume");
  });

  it("le clavier aussi : maintenir Entrée 2 s", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    const { panneau, racine } = await monterEnfants({ enfant: ENFANT_1, fauxTemps: true });
    interrupteur(racine)?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    vi.advanceTimersByTime(APPUI_MAINTENU_MS);
    await stabiliserFaux(panneau);
    expect(localStorage.getItem(CLE_MODE_ENFANTS)).toBe("eteint");
  });

  it("le choix est relu au chargement : tablette mémorisée éteinte, sélecteur de P1-c", async () => {
    const { racine } = await monterEnfants({ modeEnfants: "eteint" });
    expect(racine.querySelector("kf-qui-es-tu .qui-es-tu")).not.toBeNull();
    expect(racine.querySelector(".qui-es-tu.habille")).toBeNull();
    expect(interrupteur(racine)?.getAttribute("aria-checked")).toBe("false");
  });

  it("parent : un appui simple allume, puis éteint ; mémorisé", async () => {
    const { panneau, racine } = await monterEnfants({ moi: MOI_PARENT, tickets: [ticket({ assignes: [ENFANT_1] })] });
    // « Mes tâches » d'un parent : éteint en automatique.
    expect(racine.querySelector("kf-vue-enfants")).toBeNull();
    const inter = interrupteur(racine) as HTMLButtonElement;
    expect(inter.getAttribute("data-appui")).toBe("simple");
    inter.click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-vue-enfants")).not.toBeNull();
    expect(localStorage.getItem(CLE_MODE_ENFANTS)).toBe("allume");
    interrupteur(racine)?.click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-vue-enfants")).toBeNull();
    expect(localStorage.getItem(CLE_MODE_ENFANTS)).toBe("eteint");
  });

  it("parent, automatique : la vue par personne sur le groupe Enfants allume le mode", async () => {
    const { panneau, racine } = await monterEnfants({ moi: MOI_PARENT });
    const puce = [...racine.querySelectorAll<HTMLButtonElement>(".groupe-puces .puce")].find((p) => texte(p) === "Enfants");
    puce?.click();
    await stabiliser(panneau);
    expect(racine.querySelector("kf-vue-enfants")).not.toBeNull();
  });

  it("enfant lié : tableau des enfants, pas d'interrupteur", async () => {
    const { racine } = await monterEnfants({ moi: MOI_ENFANT });
    expect(racine.querySelector("kf-vue-enfants")).not.toBeNull();
    expect(interrupteur(racine)).toBeNull();
  });
});

describe("retour au sélecteur (CA23)", () => {
  it("« Ce n'est pas moi » et le délai de 2 minutes reviennent au sélecteur habillé", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    const { panneau, racine, connexion } = await monterEnfants({ moi: MOI_ECRAN, enfant: ENFANT_1, fauxTemps: true });
    vi.advanceTimersByTime(DELAI_INACTIVITE_MS);
    await stabiliserFaux(panneau);
    expect(racine.querySelector(".qui-es-tu.habille")).not.toBeNull();
    (racine.querySelector(`kf-qui-es-tu [data-membre="${ENFANT_1}"]`) as HTMLButtonElement).click();
    await stabiliserFaux(panneau);
    bouton(racine, "Ce n'est pas moi")?.click();
    await stabiliserFaux(panneau);
    expect(racine.querySelector(".qui-es-tu.habille")).not.toBeNull();
    expect(connexion.commandes()).toHaveLength(0);
  });
});
