// Lot P4 (couverture, analyse 3.1.3) : la confirmation dans la page et
// l'ouverture des dialogues natifs, que les tests des écrans n'exercent
// qu'en partie (jsdom n'a pas de showModal).
import { afterEach, describe, expect, it, vi } from "vitest";
import { html, render } from "lit";
import "../src/composants/kf-confirmation-inline.ts";
import type { KfConfirmationInline } from "../src/composants/kf-confirmation-inline.ts";
import { clicHorsDialogue, ouvrirDialogue } from "../src/composants/dialogue.ts";
import { stabiliser } from "./outils/monter.ts";

afterEach(() => document.body.replaceChildren());

async function confirmation(occupe = false): Promise<{
  el: KfConfirmationInline;
  confirmer: ReturnType<typeof vi.fn>;
  annuler: ReturnType<typeof vi.fn>;
}> {
  const confirmer = vi.fn();
  const annuler = vi.fn();
  const hote = document.createElement("div");
  document.body.appendChild(hote);
  render(
    html`<kf-confirmation-inline
      texte="Supprimer ce ticket ?"
      libelle="Supprimer"
      danger
      ?occupe=${occupe}
      .surConfirmer=${confirmer}
      .surAnnuler=${annuler}
    ></kf-confirmation-inline>`,
    hote,
  );
  const el = hote.querySelector("kf-confirmation-inline") as KfConfirmationInline;
  await stabiliser(el);
  return { el, confirmer, annuler };
}

describe("kf-confirmation-inline", () => {
  it("annonce le texte, met le focus sur « Annuler » et confirme", async () => {
    const { el, confirmer, annuler } = await confirmation();
    const boite = el.querySelector("[role=alertdialog]") as HTMLElement;
    const texte = el.querySelector("p") as HTMLElement;
    expect(boite.getAttribute("aria-labelledby")).toBe(texte.id);
    expect(texte.textContent).toBe("Supprimer ce ticket ?");
    expect(document.activeElement).toBe(el.querySelector("button.annuler"));
    const bouton = el.querySelector("button.confirmer") as HTMLButtonElement;
    expect(bouton.classList.contains("danger")).toBe(true);
    bouton.click();
    expect(confirmer).toHaveBeenCalledOnce();
    expect(annuler).not.toHaveBeenCalled();
  });

  it("« Annuler » et Échap annulent ; une autre touche ne fait rien", async () => {
    const { el, annuler } = await confirmation();
    (el.querySelector("button.annuler") as HTMLButtonElement).click();
    expect(annuler).toHaveBeenCalledTimes(1);
    const boite = el.querySelector("[role=alertdialog]") as HTMLElement;
    boite.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(annuler).toHaveBeenCalledTimes(1);
    const echap = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    boite.dispatchEvent(echap);
    expect(annuler).toHaveBeenCalledTimes(2);
    expect(echap.defaultPrevented).toBe(true);
  });

  it("occupée : le bouton de confirmation est désactivé", async () => {
    const { el } = await confirmation(true);
    expect((el.querySelector("button.confirmer") as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("dialogue natif", () => {
  it("showModal quand le navigateur l'a ; rien si déjà ouvert ou absent", () => {
    const dialogue = document.createElement("dialog");
    const showModal = vi.fn(() => dialogue.setAttribute("open", ""));
    Object.defineProperty(dialogue, "showModal", { value: showModal });
    ouvrirDialogue(dialogue);
    expect(showModal).toHaveBeenCalledOnce();
    ouvrirDialogue(dialogue);
    expect(showModal).toHaveBeenCalledOnce();
    expect(() => ouvrirDialogue(null)).not.toThrow();
  });

  it("repli par l'attribut open si showModal échoue", () => {
    const dialogue = document.createElement("dialog");
    Object.defineProperty(dialogue, "showModal", {
      value: () => {
        throw new Error("InvalidStateError");
      },
    });
    ouvrirDialogue(dialogue);
    expect(dialogue.hasAttribute("open")).toBe(true);
  });

  it("clic sur le fond ou dans le contenu", () => {
    const dialogue = document.createElement("dialog");
    const contenu = document.createElement("div");
    dialogue.appendChild(contenu);
    const surFond = new MouseEvent("click");
    Object.defineProperty(surFond, "target", { value: dialogue });
    const dedans = new MouseEvent("click");
    Object.defineProperty(dedans, "target", { value: contenu });
    expect(clicHorsDialogue(surFond)).toBe(true);
    expect(clicHorsDialogue(dedans)).toBe(false);
  });
});
