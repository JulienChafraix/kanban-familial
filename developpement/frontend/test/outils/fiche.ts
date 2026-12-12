/** Outils des tests de la fiche ticket et des Paramètres (P1-d). */
import type { Instantane, Ticket } from "../../src/api/types.ts";
import { vueGlobale } from "../../src/etat/vues.ts";
import type { Monte } from "./monter.ts";
import { monterPanneau, stabiliser } from "./monter.ts";

/** Panneau en vue globale. */
export async function tableauGlobal(instantane: Instantane, narrow = false): Promise<Monte> {
  const monte = await monterPanneau({ instantane, narrow });
  monte.panneau["_vue"] = vueGlobale();
  await stabiliser(monte.panneau);
  return monte;
}

export function fiche(racine: ParentNode): HTMLElement {
  const el = racine.querySelector<HTMLElement>("kf-fiche");
  if (!el) throw new Error("fiche absente");
  return el;
}

export function saisir(el: Element | null, valeur: string): void {
  const champ = el as HTMLInputElement;
  champ.value = valeur;
  champ.dispatchEvent(new Event("input", { bubbles: true }));
}

export function choisirOption(el: Element | null, valeur: string): void {
  const champ = el as HTMLSelectElement;
  champ.value = valeur;
  champ.dispatchEvent(new Event("change", { bubbles: true }));
}

/** Bouton radio d'un groupe (data-valeur) dans un conteneur aria-labelledby (radiogroup, ou group : P3-i). */
export function radio(racine: ParentNode, groupe: string, valeur: string): HTMLButtonElement {
  const bouton = racine.querySelector<HTMLButtonElement>(
    ["radiogroup", "group"]
      .map((role) => `[role=${role}][aria-labelledby="${groupe}"] [data-valeur="${valeur}"]`)
      .join(", "),
  );
  if (!bouton) throw new Error(`radio ${groupe} ${valeur} absent`);
  return bouton;
}

export function enregistrer(racine: ParentNode): void {
  (fiche(racine).querySelector("button.enregistrer") as HTMLButtonElement).click();
}

export function resultatTicket(t: Ticket): { ticket: Ticket } {
  return { ticket: t };
}
