// CA21 (version, protocole), CL1 (hass réaffecté), CA20 (thème), menu de HA.
import { afterEach, describe, expect, it, vi } from "vitest";
import { definir } from "../src/definir.ts";
import { KanbanFamilialPanel, lireVersionModule } from "../src/kanban-familial-panel.ts";
import { styles } from "../src/theme.ts";
import { instantane, ticket } from "./outils/donnees.ts";
import { FausseConnexion } from "./outils/fausse-connexion.ts";
import { bouton, monterPanneau, nettoyer, stabiliser, texte } from "./outils/monter.ts";

afterEach(nettoyer);

describe("panneau", () => {
  it("bandeau « Nouvelle version » si l'empreinte diffère de panel.config.version", async () => {
    const { panneau, racine } = await monterPanneau({
      versionModule: "aaaaaaaaaaaa",
      panel: { config: { version: "bbbbbbbbbbbb" } },
      instantane: instantane(),
    });
    expect(texte(racine.querySelector(".bandeau.alerte"))).toContain(
      "Une nouvelle version du Kanban est disponible.",
    );
    expect(bouton(racine, "Recharger")).toBeDefined();
    panneau.panel = { config: { version: "aaaaaaaaaaaa" } };
    await stabiliser(panneau);
    expect(racine.querySelector(".bandeau.alerte")).toBeNull();
  });

  it("empreinte lue dans l'URL du module", () => {
    expect(lireVersionModule("http://maison.test/kanban_familial_static/kanban-familial-panel.js?v=0123456789ab")).toBe(
      "0123456789ab",
    );
    expect(lireVersionModule("http://localhost:5173/src/kanban-familial-panel.ts")).toBeNull();
    expect(lireVersionModule("pas une url")).toBeNull();
  });

  it("protocole différent de 1 : bandeau et lecture seule", async () => {
    const { racine } = await monterPanneau({
      instantane: instantane({ protocole: 2, tickets: [ticket()] }),
    });
    expect(texte(racine.querySelector(".bandeau.erreur"))).toBe(
      "Version du serveur incompatible : rechargez la page.",
    );
    expect(racine.querySelectorAll("[data-glisser]")).toHaveLength(0);
    expect(racine.querySelectorAll("kf-a-valider button[disabled]").length).toBe(0);
  });

  it("hass réaffecté 100 fois : aucun rendu ni abonnement de plus", async () => {
    const { panneau, connexion } = await monterPanneau({ instantane: instantane() });
    const rendu = vi.spyOn(panneau, "render");
    for (let i = 0; i < 100; i += 1) {
      panneau.hass = { connection: connexion, user: { id: `u${i}` } };
    }
    await stabiliser(panneau);
    expect(rendu).not.toHaveBeenCalled();
    expect(connexion.abonnements).toHaveLength(1);
    // Une nouvelle connexion relance le client.
    const autre = new FausseConnexion();
    panneau.hass = { connection: autre };
    await stabiliser(panneau);
    expect(connexion.abonnements[0].desabonner).toHaveBeenCalledOnce();
    expect(autre.abonnements).toHaveLength(1);
  });

  it("« Menu » émet hass-toggle-menu (composé)", async () => {
    const { racine } = await monterPanneau({ narrow: true, instantane: instantane() });
    const recus: Event[] = [];
    document.addEventListener("hass-toggle-menu", (e) => recus.push(e));
    (racine.querySelector('button[aria-label="Menu de Home Assistant"]') as HTMLButtonElement).click();
    expect(recus).toHaveLength(1);
    expect(recus[0].composed).toBe(true);
    expect(recus[0].bubbles).toBe(true);
  });

  it("definir ne redéfinit pas un élément existant", () => {
    expect(() => definir("kanban-familial-panel", class extends HTMLElement {})).not.toThrow();
    expect(customElements.get("kanban-familial-panel")).toBe(KanbanFamilialPanel);
  });

  it("thème : variables de HA avec repli, cibles tactiles de 44 px", () => {
    const css = styles.cssText;
    for (const variable of [
      "--primary-color",
      "--text-primary-color",
      "--primary-text-color",
      "--secondary-text-color",
      "--primary-background-color",
      "--secondary-background-color",
      "--card-background-color",
      "--ha-card-border-radius",
      "--divider-color",
      "--error-color",
      "--warning-color",
      "--success-color",
    ]) {
      expect(css).toMatch(new RegExp(`var\\(${variable}, [#0-9]`));
    }
    expect(css).not.toMatch(/@import|url\(/);
    expect(css).toContain("min-height: 44px");
  });
});
