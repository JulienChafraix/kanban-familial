// CA29 : picto et étoile sur la carte (complète carte.test.ts).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { html, render } from "lit";
import type { Groupe, Ticket } from "../src/api/types.ts";
import type { Contexte } from "../src/composants/contexte.ts";
import "../src/composants/kf-carte.ts";
import { acteurEffectif } from "../src/etat/droits.ts";
import { afficheEtoile } from "../src/etat/etoile.ts";
import { depuisInstantane } from "../src/etat/tableau.ts";
import { ENFANT_1, groupes, instantane, membres, MOI_PARENT, PARENT_A, PARENT_B, ticket } from "./outils/donnees.ts";
import { stabiliser, texte } from "./outils/monter.ts";

const LIBRE_PARENTS: Groupe = { id: "courses", nom: "Courses", regle_auto: null, membres: [PARENT_A, PARENT_B], archive: false };

function contexte(tickets: Ticket[]): Contexte {
  const etat = depuisInstantane(instantane({ tickets, groupes: [...groupes(membres()), LIBRE_PARENTS] }));
  return {
    etat,
    acteur: acteurEffectif(MOI_PARENT, null),
    actif: true,
    maintenant: new Date(2026, 10, 29, 12, 0),
    enEnvoi: new Set(),
    glisse: null,
    etroit: false,
    action: vi.fn(),
  };
}

let hote: HTMLDivElement;
beforeEach(() => {
  hote = document.createElement("div");
  document.body.appendChild(hote);
});
afterEach(() => hote.remove());

async function rendre(t: Ticket): Promise<HTMLElement> {
  render(html`<kf-carte .ctx=${contexte([t])} .ticket=${t}></kf-carte>`, hote);
  const el = hote.querySelector("kf-carte") as HTMLElement;
  await stabiliser(el);
  return el.querySelector("[data-carte]") as HTMLElement;
}

describe("carte : picto", () => {
  it("émoji devant le titre (texte masqué aux lecteurs d'écran)", async () => {
    const c = await rendre(ticket({ titre: "Ranger", picto: "🧸" }));
    const picto = c.querySelector(".ligne-titre-carte .picto") as HTMLElement;
    expect(texte(picto)).toBe("🧸");
    expect(picto.getAttribute("aria-hidden")).toBe("true");
    expect(picto.nextElementSibling?.classList.contains("titre")).toBe(true);
  });

  it("icône mdi par kf-icone ; sans picto, l'icône du projet", async () => {
    let c = await rendre(ticket({ picto: "mdi:broom" }));
    expect((c.querySelector("kf-icone.picto") as HTMLElement & { icone: string }).icone).toBe("mdi:broom");
    c = await rendre(ticket({ picto: null, projet: "vacances" }));
    const icone = c.querySelector("kf-icone.picto-projet") as HTMLElement & { icone: string };
    expect(icone.icone).toBe("mdi:beach");
    // La pastille de couleur reste à côté du nom du projet.
    expect(c.querySelector(".ligne-projet .pastille")).not.toBeNull();
  });
});

describe("carte : étoile d'un coup de main", () => {
  const cas: [string, Partial<Ticket>, boolean][] = [
    ["enfant assigné", { assignes: [ENFANT_1] }, true],
    ["groupe Enfants", { groupe: "enfants" }, true],
    ["groupe Tout le monde", { groupe: "tout_le_monde" }, true],
    ["groupe déjà pris par un parent (CL29)", { groupe: "tout_le_monde", assignes: [PARENT_A], pris_par: PARENT_A }, true],
    ["parents seuls", { assignes: [PARENT_A] }, false],
    ["groupe Parents", { groupe: "parents" }, false],
    ["groupe libre de parents", { groupe: "courses" }, false],
    ["idée sans assigné ni groupe", { statut: "idee" }, false],
  ];
  for (const [nom, champs, attendue] of cas) {
    it(`${nom} : ${attendue ? "étoile" : "pas d'étoile"}`, async () => {
      const t = ticket({ nature: "coup_de_main", ...champs });
      expect(afficheEtoile(t, contexte([t]).etat)).toBe(attendue);
      const c = await rendre(t);
      const etoile = c.querySelector(".etoile");
      expect(Boolean(etoile)).toBe(attendue);
      if (etoile) {
        expect(etoile.getAttribute("aria-label")).toBe("Coup de main");
        expect(etoile.getAttribute("title")).toBeTruthy();
      }
    });
  }

  it("tâche obligatoire confiée à un enfant : pas d'étoile", async () => {
    const c = await rendre(ticket({ nature: "obligatoire", assignes: [ENFANT_1] }));
    expect(c.querySelector(".etoile")).toBeNull();
  });
});
