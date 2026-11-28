// CA10 : carte de ticket (et formats de dates).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { html, render } from "lit";
import type { Ticket } from "../src/api/types.ts";
import type { Contexte } from "../src/composants/contexte.ts";
import "../src/composants/kf-carte.ts";
import { acteurEffectif } from "../src/etat/droits.ts";
import { depuisInstantane } from "../src/etat/tableau.ts";
import { estEnRetard, formaterEcheance } from "../src/etat/temps.ts";
import { ENFANT_1, ENFANT_2, instantane, MOI_PARENT, PARENT_A, PARENT_B, ticket } from "./outils/donnees.ts";
import { stabiliser, texte } from "./outils/monter.ts";

const MAINTENANT = new Date(2026, 10, 28, 12, 0); // samedi 28 novembre 2026, 12:00

function contexte(tickets: Ticket[] = []): Contexte {
  const etat = depuisInstantane(instantane({ tickets }));
  return {
    etat,
    acteur: acteurEffectif(MOI_PARENT, null),
    actif: true,
    maintenant: MAINTENANT,
    enEnvoi: new Set(),
    glisse: null,
    etroit: false,
    action: vi.fn(),
  };
}

let hote: HTMLDivElement;

async function rendre(t: Ticket, ctx = contexte([t])): Promise<HTMLElement> {
  render(html`<kf-carte .ctx=${ctx} .ticket=${t}></kf-carte>`, hote);
  const el = hote.querySelector("kf-carte") as HTMLElement;
  await stabiliser(el);
  return el.querySelector("[data-carte]") as HTMLElement;
}

beforeEach(() => {
  hote = document.createElement("div");
  document.body.appendChild(hote);
});
afterEach(() => hote.remove());

describe("carte de ticket", () => {
  it("titre, pastille du projet et avatars (« +N » au-delà de 3)", async () => {
    const t = ticket({ titre: "Réparer", projet: "vacances", assignes: [PARENT_A, PARENT_B, ENFANT_1, ENFANT_2] });
    const c = await rendre(t);
    expect(texte(c.querySelector(".titre"))).toBe("Réparer");
    expect(texte(c.querySelector(".ligne-projet"))).toBe("Vacances");
    expect((c.querySelector(".ligne-projet .pastille") as HTMLElement).style.background).toBe("rgb(8, 145, 178)");
    expect(c.querySelectorAll(".avatars kf-avatar")).toHaveLength(3);
    expect(texte(c.querySelector(".avatars .plus"))).toBe("+1");
  });

  it("ticket de groupe non pris : « Enfants · à prendre »", async () => {
    const c = await rendre(ticket({ groupe: "enfants" }));
    expect(texte(c.querySelector(".groupe-a-prendre"))).toBe("Enfants · à prendre");
  });

  it("échéances : aujourd'hui, demain, jour, date, heure", () => {
    expect(formaterEcheance({ date: "2026-11-28", heure: null }, MAINTENANT)).toBe("aujourd'hui");
    expect(formaterEcheance({ date: "2026-11-29", heure: "18:00" }, MAINTENANT)).toBe("demain à 18:00");
    expect(formaterEcheance({ date: "2026-11-27", heure: null }, MAINTENANT)).toBe("hier");
    expect(formaterEcheance({ date: "2026-12-03", heure: null }, MAINTENANT)).toBe("jeudi");
    expect(formaterEcheance({ date: "2026-12-15", heure: null }, MAINTENANT)).toBe("15 déc.");
  });

  it("carte en retard : couleur d'erreur et texte « En retard »", async () => {
    const t = ticket({ echeance: { date: "2026-11-12", heure: null } });
    const c = await rendre(t);
    const e = c.querySelector(".echeance") as HTMLElement;
    expect(e.classList.contains("en-retard")).toBe(true);
    expect(texte(e)).toBe("En retard · 12 nov.");
    // Aujourd'hui avec une heure passée : en retard ; un fait ne l'est jamais.
    expect(estEnRetard(ticket({ echeance: { date: "2026-11-28", heure: "08:00" } }), MAINTENANT)).toBe(true);
    expect(estEnRetard(ticket({ echeance: { date: "2026-11-28", heure: "20:00" } }), MAINTENANT)).toBe(false);
    expect(estEnRetard(ticket({ statut: "fait", echeance: { date: "2026-11-01", heure: null } }), MAINTENANT)).toBe(false);
  });

  it("« Prioritaire » si la priorité est haute", async () => {
    expect(texte((await rendre(ticket({ priorite: "haute" }))).querySelector(".prioritaire"))).toBe("Prioritaire");
    expect((await rendre(ticket({ priorite: "normale" }))).querySelector(".prioritaire")).toBeNull();
  });

  it("carte en attente avec son motif et sa relance", async () => {
    const c = await rendre(
      ticket({ statut: "en_attente", attente: { motif: "Plombier le 4 déc.", relance_le: "2026-12-04" } }),
    );
    const attente = c.querySelector(".attente") as HTMLElement;
    expect(attente.querySelector("svg")).not.toBeNull();
    expect(texte(attente)).toBe("Plombier le 4 déc. · relance le 4 déc.");
  });

  it("idée : bordure en pointillé, « Proposée par », Valider et Écarter pour un parent", async () => {
    const t = ticket({ statut: "idee", cree_par: ENFANT_1 });
    const ctx = contexte([t]);
    const c = await rendre(t, ctx);
    expect(c.classList.contains("idee")).toBe(true);
    expect(texte(c.querySelector(".mention"))).toContain("Proposée par Enfant 1");
    const boutons = [...c.querySelectorAll("button")].map(texte);
    expect(boutons).toEqual(["Valider", "Écarter"]);
  });

  it("fait : « fait le … »", async () => {
    const c = await rendre(ticket({ statut: "fait", fait_le: "2026-11-20T10:00:00" }));
    expect(texte(c.querySelector(".echeance"))).toBe("fait le 20 nov.");
    expect(c.classList.contains("faite")).toBe(true);
  });

  it("un titre contenant du HTML s'affiche comme du texte", async () => {
    const c = await rendre(ticket({ titre: '<img src=x onerror="alert(1)">' }));
    expect(c.querySelector("img[src=x]")).toBeNull();
    expect(texte(c.querySelector(".titre"))).toBe('<img src=x onerror="alert(1)">');
  });

  it("projet, assigné ou groupe inconnu : aucune exception (CL15)", async () => {
    const c = await rendre(ticket({ projet: "disparu", assignes: ["fantome"] }));
    expect(texte(c.querySelector(".ligne-projet"))).toBe("Projet inconnu");
    const g = await rendre(ticket({ groupe: "inconnu" }));
    expect(texte(g.querySelector(".groupe-a-prendre"))).toBe("inconnu · à prendre");
  });

  it("avatar : image https acceptée, schéma interdit ignoré, mdi sans ha-icon en initiales", async () => {
    const t = ticket({ assignes: [PARENT_A] });
    const ctx = contexte([t]);
    const membres = new Map(ctx.etat.membres);
    membres.set(PARENT_A, { ...membres.get(PARENT_A)!, avatar: "https://exemple.test/a.png" });
    let c = await rendre(t, { ...ctx, etat: { ...ctx.etat, membres } });
    expect(c.querySelector("kf-avatar img")?.getAttribute("src")).toBe("https://exemple.test/a.png");
    membres.set(PARENT_A, { ...membres.get(PARENT_A)!, avatar: "javascript:alert(1)" });
    c = await rendre(t, { ...ctx, etat: { ...ctx.etat, membres } });
    expect(c.querySelector("kf-avatar img")).toBeNull();
    expect(texte(c.querySelector("kf-avatar"))).toBe("PA");
    membres.set(PARENT_A, { ...membres.get(PARENT_A)!, avatar: "mdi:account" });
    c = await rendre(t, { ...ctx, etat: { ...ctx.etat, membres } });
    expect(texte(c.querySelector("kf-avatar"))).toBe("PA");
  });

  it("« avec X » dans le couloir d'un membre", async () => {
    const t = ticket({ assignes: [ENFANT_1, ENFANT_2] });
    const ctx = contexte([t]);
    render(html`<kf-carte .ctx=${ctx} .ticket=${t} .membreCouloir=${ENFANT_1}></kf-carte>`, hote);
    const el = hote.querySelector("kf-carte") as HTMLElement;
    await stabiliser(el);
    expect(texte(el)).toContain("avec Enfant 2");
  });
});
