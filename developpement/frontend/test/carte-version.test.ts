// Lot P3-c, CA19 (et CA4 : hass sans rendu) : bandeau « nouvelle version »
// de la carte murale, d'après hass.panels (analyse 3.13).
import { afterEach, describe, expect, it } from "vitest";
import { CLE_PANNEAU } from "../src/carte/kf-carte-murale.ts";
import { MOI_PARENT } from "./outils/donnees.ts";
import { bouton, nettoyer, stabiliser, texte } from "./outils/monter.ts";
import { monterCarte } from "./outils/monter-carte.ts";

afterEach(() => nettoyer());

const panels = (version: string) => ({ [CLE_PANNEAU]: { config: { version } } });

function bandeau(racine: ShadowRoot): Element | undefined {
  return [...racine.querySelectorAll(".bandeau")].find((b) => texte(b).includes("nouvelle version"));
}

describe("bandeau « nouvelle version » (CA19)", () => {
  it("version annoncée différente du bundle chargé : bandeau et « Recharger »", async () => {
    const { racine } = await monterCarte({ moi: MOI_PARENT, panels: panels("nouvelle"), versionModule: "ancienne" });
    const b = bandeau(racine);
    expect(texte(b)).toContain("Une nouvelle version du Kanban est disponible.");
    expect(bouton(b as Element, "Recharger")).toBeDefined();
  });

  it("même version : rien", async () => {
    const { racine } = await monterCarte({ moi: MOI_PARENT, panels: panels("essai"), versionModule: "essai" });
    expect(bandeau(racine)).toBeUndefined();
  });

  it("sans hass.panels, ou sans le panneau du Kanban : rien (repli silencieux)", async () => {
    const { racine } = await monterCarte({ moi: MOI_PARENT, versionModule: "ancienne" });
    expect(bandeau(racine)).toBeUndefined();
    nettoyer();
    const autre = await monterCarte({ moi: MOI_PARENT, panels: { autre: { config: { version: "x" } } }, versionModule: "ancienne" });
    expect(bandeau(autre.racine)).toBeUndefined();
  });

  it("mise à jour pendant que la carte est affichée : le bandeau apparaît au hass suivant", async () => {
    const { carte, racine, connexion } = await monterCarte({ moi: MOI_PARENT, panels: panels("v1"), versionModule: "v1" });
    expect(bandeau(racine)).toBeUndefined();
    carte.hass = { connection: connexion, panels: panels("v2") };
    await stabiliser(carte);
    expect(bandeau(racine)).toBeDefined();
  });

  it("hass réaffecté sans changement de connexion ni de version : aucun rendu (CA4)", async () => {
    const { carte, connexion } = await monterCarte({ moi: MOI_PARENT, panels: panels("v1"), versionModule: "v1" });
    await carte.updateComplete;
    for (let i = 0; i < 20; i += 1) {
      carte.hass = { connection: connexion, panels: panels("v1"), states: { [`sensor.s${i}`]: { state: String(i) } } } as never;
      expect(carte.isUpdatePending).toBe(false);
    }
    expect(connexion.abonnements).toHaveLength(1);
  });
});
