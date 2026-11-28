// CA13 : dialogue du motif d'attente.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { html, render } from "lit";
import "../src/composants/kf-dialogue-attente.ts";
import type { KfDialogueAttente } from "../src/composants/kf-dialogue-attente.ts";
import { MOTIF_MAX } from "../src/composants/kf-dialogue-attente.ts";
import { ticket } from "./outils/donnees.ts";
import { stabiliser, texte } from "./outils/monter.ts";

let hote: HTMLDivElement;
let valider: ReturnType<typeof vi.fn>;
let annuler: ReturnType<typeof vi.fn>;

async function ouvrir(): Promise<KfDialogueAttente> {
  valider = vi.fn();
  annuler = vi.fn();
  render(
    html`<kf-dialogue-attente
      .ticket=${ticket({ titre: "Lavabo" })}
      .aujourdhui=${"2026-11-28"}
      .surValider=${valider}
      .surAnnuler=${annuler}
    ></kf-dialogue-attente>`,
    hote,
  );
  const el = hote.querySelector("kf-dialogue-attente") as KfDialogueAttente;
  await stabiliser(el);
  return el;
}

function saisir(el: HTMLElement, nom: string, valeur: string): void {
  const champ = el.querySelector(`input[name=${nom}]`) as HTMLInputElement;
  champ.value = valeur;
  champ.dispatchEvent(new Event("input"));
}

beforeEach(() => {
  hote = document.createElement("div");
  document.body.appendChild(hote);
});
afterEach(() => hote.remove());

describe("dialogue du motif d'attente", () => {
  it("s'ouvre avec le titre, le champ motif et la relance facultative", async () => {
    const el = await ouvrir();
    const dialogue = el.querySelector("dialog") as HTMLDialogElement;
    expect(dialogue.open || dialogue.hasAttribute("open")).toBe(true);
    expect(texte(el.querySelector("h2"))).toBe("Mettre en attente : Lavabo");
    const motif = el.querySelector("input[name=motif]") as HTMLInputElement;
    expect(motif.required).toBe(true);
    expect(motif.maxLength).toBe(MOTIF_MAX);
    expect(motif.placeholder).toBe("Plombier le 4 déc.");
    const relance = el.querySelector("input[name=relance]") as HTMLInputElement;
    expect(relance.type).toBe("date");
    expect(relance.min).toBe("2026-11-28");
    expect(relance.required).toBe(false);
    expect(document.activeElement === motif || el.contains(document.activeElement)).toBe(true);
  });

  it("motif obligatoire, espaces retirés", async () => {
    const el = await ouvrir();
    const bouton = el.querySelector("button[type=submit]") as HTMLButtonElement;
    expect(bouton.disabled).toBe(true);
    saisir(el, "motif", "    ");
    await stabiliser(el);
    expect(bouton.disabled).toBe(true);
    el.querySelector("form")?.dispatchEvent(new Event("submit", { cancelable: true }));
    expect(valider).not.toHaveBeenCalled();
    saisir(el, "motif", "  RDV mairie  ");
    await stabiliser(el);
    expect(bouton.disabled).toBe(false);
    el.querySelector("form")?.dispatchEvent(new Event("submit", { cancelable: true }));
    expect(valider).toHaveBeenCalledWith({ motif: "RDV mairie", relance_le: null });
  });

  it("200 caractères au plus ; relance transmise", async () => {
    const el = await ouvrir();
    saisir(el, "motif", "x".repeat(201));
    el.querySelector("form")?.dispatchEvent(new Event("submit", { cancelable: true }));
    expect(valider).not.toHaveBeenCalled();
    saisir(el, "motif", "x".repeat(200));
    saisir(el, "relance", "2026-12-04");
    el.querySelector("form")?.dispatchEvent(new Event("submit", { cancelable: true }));
    expect(valider).toHaveBeenCalledWith({ motif: "x".repeat(200), relance_le: "2026-12-04" });
  });

  it("Échap, Annuler et un clic hors du dialogue annulent", async () => {
    const el = await ouvrir();
    const dialogue = el.querySelector("dialog") as HTMLDialogElement;
    dialogue.dispatchEvent(new Event("cancel", { cancelable: true }));
    expect(annuler).toHaveBeenCalledTimes(1);
    (el.querySelector("button[type=button]") as HTMLButtonElement).click();
    expect(annuler).toHaveBeenCalledTimes(2);
    dialogue.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(annuler).toHaveBeenCalledTimes(3);
    // Un clic dans le contenu n'annule pas.
    (el.querySelector("h2") as HTMLElement).dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(annuler).toHaveBeenCalledTimes(3);
    expect(valider).not.toHaveBeenCalled();
  });
});
